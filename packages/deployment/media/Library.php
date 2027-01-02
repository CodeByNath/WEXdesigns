<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Library — one business's media (ADR 0067). An asset is known by its id. Its name and its folder are only for people: changing them changes no
 * address and no reference.
 *
 * Every asset is private until a record that names it is published, or someone makes it public. Choosing it changes nothing. The Bin, private and deleted
 * are only for one that the host says nothing uses; not being sure is a no.
 */
final class Library
{
    public const PAGE = 60;
    /** Seconds that an address to look at a private file is good for, at least. */
    private const LOOK         = 3600;
    private const MOST_ASSETS  = 10_000;

    private string $who = '';

    /**
     * @param string $secret for addresses to look at private files @param string $looks the address of `file/`, without a slash at the end
     * @param callable(string[]): ?array<string, list<array{place: string, published: bool}>> $uses where each of these ids is used, or null when nobody can tell
     */
    public function __construct(private readonly Registry $registry, private readonly Files $files, private readonly Uploads $uploads, private readonly string $secret, private readonly string $looks, private $uses)
    {
    }

    /** One page of what fits, the newest first. @param array{folder?: string, kind?: string, words?: string, bin?: bool, sort?: string, from?: int} $with @return array<string, mixed> */
    public function find(array $with): array
    {
        $all   = $this->registry->read();
        $words = preg_split('/\s+/u', Words::small(trim($with['words'] ?? '')), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $found = array_filter($all['assets'], static function (array $asset) use ($with, $words): bool {
            if (($asset['binned'] !== null) !== ($with['bin'] ?? false) || (isset($with['kind']) && $asset['kind'] !== $with['kind'])
                || (isset($with['folder']) && $asset['folder'] !== ($with['folder'] === 'top' ? null : $with['folder']))) {
                return false;
            }
            $said = Words::small("{$asset['name']} {$asset['alt']} {$asset['note']}");
            foreach ($words as $word) {
                if (!str_contains($said, $word)) {
                    return false;
                }
            }

            return true;
        });
        $sort = $with['sort'] ?? 'new';
        uasort($found, static fn(array $one, array $other): int => match ($sort) {
            'name'  => strnatcasecmp($one['name'], $other['name']),
            'size'  => $other['size'] <=> $one['size'],
            'old'   => $one['added'] <=> $other['added'],
            default => $other['added'] <=> $one['added'],
        } ?: $one['id'] <=> $other['id']);

        return [
            'assets' => array_map($this->shown(...), array_slice(array_values($found), $with['from'] ?? 0, self::PAGE)),
            'total'  => count($found),
        ];
    }

    /** @return list<array<string, mixed>> */
    public function folders(): array
    {
        return Folders::listed($this->registry->read());
    }

    /** @return array<string, mixed> */
    public function asset(string $id): array
    {
        return $this->shown($this->registry->read()['assets'][$id] ?? throw self::gone());
    }

    /** The same library, for this person: an address to look at a private file is good for nobody else. */
    public function for(string $who): self
    {
        $own = clone $this;
        $own->who = $who;

        return $own;
    }

    /** @param array<string, mixed> $words any of `name`, `alt`, `note` and `folder` @return array<string, mixed> */
    public function change(string $id, int $revision, array $words): array
    {
        $now = [];
        foreach (Words::MOST as $part => $most) {
            if (array_key_exists($part, $words)) {
                $now[$part] = $part === 'name' ? Words::name($words[$part]) : Words::text($words[$part], $most);
            }
        }

        return $this->shown($this->registry->change(static function (array $all) use ($id, $revision, $words, $now): array {
            $asset = self::held($all, $id);
            if ($asset['revision'] !== $revision) {
                throw new Refused(409, 'Someone changed this since you opened it. Open it again, and then change it.');
            }
            if (isset($now['name'])) {
                // The ending says what the file is, so it stays.
                $now['name'] = Words::withEnding($now['name'], Types::ending($asset['type']));
            }
            if (array_key_exists('folder', $words)) {
                $now['folder'] = Folders::find($all, $words['folder']);
            }

            return self::put($all, $now + $asset);
        }));
    }

    /**
     * Out of sight for the people of this business, and back at any time. It is not the same as making it private: one that is public keeps its address
     * until it is made private or deleted for good.
     *
     * @return array<string, mixed>
     */
    public function bin(string $id): array
    {
        return $this->shown($this->unused($id, static fn(array $all): array => self::put($all, ['binned' => self::now()] + self::held($all, $id))));
    }

    /** To its folder, or to the top when that is gone. @return array<string, mixed> */
    public function restore(string $id): array
    {
        return $this->shown($this->registry->change(static function (array $all) use ($id): array {
            $asset = self::held($all, $id);

            return self::put($all, ['binned' => null, 'folder' => isset($all['folders'][$asset['folder'] ?? '']) ? $asset['folder'] : null] + $asset);
        }));
    }

    /** For good. Only from the Bin, and only when nothing uses it. */
    public function delete(string $id): void
    {
        $this->unused($id, function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            if ($asset['binned'] === null) {
                throw new Refused(409, 'Only what is in the Bin can be deleted for good.');
            }
            // First what anyone can reach. The private file goes in `settle()`, once the registry does not have it.
            $this->files->unpublish(self::publicName($asset));
            unset($all['assets'][$id]);

            return [$all, null];
        });
    }

    /** Someone's own decision: anyone can see it from now on. Publishing a record that names it does it too, in `store()`. @return array<string, mixed> */
    public function publish(string $id): array
    {
        return $this->shown($this->carefully([$id], false, fn(): array => $this->registry->change(function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            if ($asset['binned'] !== null) {
                throw self::binned();
            }
            $this->files->publish($id, self::publicName($asset));

            return $asset['public'] ? [$all, $asset] : self::put($all, ['public' => true] + $asset);
        })));
    }

    /** Also from the Bin. @return array<string, mixed> */
    public function unpublish(string $id): array
    {
        return $this->shown($this->unused($id, function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            $this->files->unpublish(self::publicName($asset));

            return $asset['public'] ? self::put($all, ['public' => false] + $asset) : [$all, $asset];
        }));
    }

    /**
     * Stores a record of the host that names these files: see `Records`. Nobody can take one of them away in between. For a record that visitors see, each
     * file is public before `$write`, and what was private before is private again when nothing was published.
     *
     * @template T
     * @param array<string, string> $named the space of each, by id @param callable(): T $write @return T
     */
    public function store(array $named, bool $isPublic, callable $write): mixed
    {
        return $this->carefully($isPublic ? array_keys($named) : [], true, function () use ($named, $isPublic, $write): mixed {
            if (!$this->knowsUses()) {
                throw new Refused(503, 'This website cannot use files of the media library yet.');
            }
            $all = $this->registry->read();
            foreach ($named as $id => $space) {
                if ($space !== $this->registry->space()) {
                    // Saved it does no harm; visitors would get a picture that is not this business's, or none.
                    if ($isPublic) {
                        throw new Refused(409, 'A file here is from the media library of another website. Choose one from this library.');
                    }
                    continue;
                }
                $asset = $all['assets'][$id] ?? throw new Refused(409, 'A file here is no longer in the media library. Choose another one.');
                if ($asset['binned'] !== null) {
                    throw new Refused(409, "{$asset['name']} is in the Bin. Restore it first, or choose another one.");
                }
                $isPublic && $this->files->publish($id, self::publicName($asset));
            }
            $answer = $write();
            if ($isPublic) {
                try {
                    $this->allPublic(array_keys($named));
                } catch (\Throwable $problem) {
                    // It is published, and that is what counts: `settle()` does this part again.
                    error_log("WEX Media: {$problem->getMessage()}");
                }
            }

            return $answer;
        });
    }

    /** Whether the host stores its records through `Records`, and says where a file is used. */
    public function knowsUses(): bool
    {
        return ($this->uses)([]) !== null;
    }

    /** Ends what was cut off. Done before every change, and before looking when there is something. */
    public function settle(): void
    {
        if ($this->registry->unfinished() === []) {
            return;
        }
        $this->registry->alone(function (): void {
            $left = [];
            foreach ($this->registry->unfinished() as $id => $one) {
                try {
                    $this->end($id, $one['name'], $one['isStored']) || $left[$id] = $one;
                } catch (\Throwable $problem) {
                    error_log("WEX Media: {$problem->getMessage()}");
                    $left[$id] = $one;
                }
            }
            $this->registry->note($left);
        });
    }

    /** Makes the files what the registry says, or for a record what the host published. @return bool whether that is known */
    private function end(string $id, string $name, bool $isStored): bool
    {
        $asset = $this->registry->read()['assets'][$id] ?? null;
        if ($asset === null) {
            $this->files->unpublish($name);
            $this->files->remove($id);

            return true;
        }
        if (!$asset['public'] && $isStored) {
            $places = $this->usesOf($id);
            if ($places === null) {
                return false;
            }
            if (in_array(true, array_column($places, 'published'), true)) {
                $this->allPublic([$id]);
                $asset['public'] = true;
            }
        }
        $asset['public'] ? $this->files->publish($id, $name) : $this->files->unpublish($name);

        return true;
    }

    /**
     * Alone, with a note of what is being done to these files, so that whatever stops it is put right after it.
     *
     * @param string[] $ids
     */
    private function carefully(array $ids, bool $isStored, callable $work): mixed
    {
        return $this->registry->alone(function () use ($ids, $isStored, $work): mixed {
            $this->settle();
            $all  = $this->registry->read()['assets'];
            $left = $this->registry->unfinished();
            $note = [];
            foreach ($ids as $id) {
                if (isset($all[$id])) {
                    $note[$id] = ['name' => self::publicName($all[$id]), 'isStored' => $isStored || ($left[$id]['isStored'] ?? false)];
                }
            }
            $note === [] || $this->registry->note($note + $left);
            try {
                return $work();
            } finally {
                try {
                    $this->settle();
                } catch (\Throwable $problem) {
                    // What was done is done; this part is done again next time.
                    error_log("WEX Media: {$problem->getMessage()}");
                }
            }
        });
    }

    /** Changes one that nothing uses. The host is asked while nobody can store a record that names it. Not knowing is a no. */
    private function unused(string $id, callable $work): mixed
    {
        return $this->carefully([$id], false, function () use ($id, $work): mixed {
            $places = $this->usesOf($id);
            if ($places === null) {
                throw new Refused(409, 'It is not known where this is used, so it stays as it is.');
            }
            if ($places !== []) {
                throw self::used(array_column($places, 'place'));
            }

            return $this->registry->change($work);
        });
    }

    /** @param string[] $ids */
    private function allPublic(array $ids): void
    {
        $this->registry->change(static function (array $all) use ($ids): array {
            foreach ($ids as $id) {
                if (isset($all['assets'][$id]) && !$all['assets'][$id]['public']) {
                    [$all] = self::put($all, ['public' => true] + $all['assets'][$id]);
                }
            }

            return [$all, null];
        });
    }

    /** @return array<string, mixed> */
    public function addFolder(mixed $name, mixed $parent): array
    {
        $name = Words::name($name);

        return $this->registry->change(static fn(array $all): array => Folders::add($all, $name, $parent));
    }

    /** @param array<string, mixed> $words `name`, `parent` or both @return array<string, mixed> */
    public function changeFolder(string $id, array $words): array
    {
        return $this->registry->change(static fn(array $all): array => Folders::change($all, $id, $words));
    }

    public function deleteFolder(string $id): void
    {
        $this->registry->change(static fn(array $all): array => Folders::delete($all, $id));
    }

    /** @return array<string, mixed> */
    public function startUpload(mixed $name, mixed $size, mixed $folder, string $by): array
    {
        $name = Words::name($name);
        $kind = Types::kindOfName($name);
        if (!is_int($size) || $size < 1) {
            throw new Refused(400, 'This file is empty.');
        }
        if ($size > Types::MOST[$kind]) {
            throw new Refused(413, 'This file is too big. ' . ucfirst($kind) . 's can have ' . intdiv(Types::MOST[$kind], 1 << 20) . ' MB at most.');
        }
        $room = $this->files->room();
        // Twice, as it may be made public, and some for the website itself.
        if ($room !== null && $room < 2 * $size + (100 << 20)) {
            throw new Refused(507, 'There is not enough room on the server for this file.');
        }
        $all = $this->registry->read();
        if (count($all['assets']) >= self::MOST_ASSETS) {
            throw new Refused(409, 'The media library is full. Delete some files from the Bin first.');
        }

        $this->uploads->old($this->forget(...));

        return self::upload($this->uploads->start(['name' => $name, 'kind' => $kind, 'size' => $size, 'folder' => Folders::find($all, $folder), 'by' => $by]) + ['received' => 0]);
    }

    /** @return array<string, mixed> where it is, to go on after it was cut off */
    public function uploadOf(string $id, string $by): array
    {
        return self::upload($this->uploads->find($id, $by));
    }

    /** @return array<string, mixed> */
    public function addPart(string $id, string $by, int $at, string $bytes): array
    {
        $upload = $this->uploads->find($id, $by);

        return self::upload(['received' => $this->uploads->add($upload, $at, $bytes)] + $upload);
    }

    public function dropUpload(string $id, string $by): void
    {
        $this->forget($this->uploads->find($id, $by));
    }

    /** With the file, when that was taken over already and is not in the library. @param array<string, mixed> $upload */
    private function forget(array $upload): void
    {
        $this->registry->alone(function () use ($upload): void {
            isset($this->registry->read()['assets'][$upload['asset']]) || $this->files->remove($upload['asset']);
            $this->uploads->drop($upload['id']);
        });
    }

    /** The last step: checked, then in the library. Done twice, it is there once. @return array<string, mixed> */
    public function finishUpload(string $id, string $by): array
    {
        $upload = $this->uploads->find($id, $by);
        $asset  = $this->registry->read()['assets'][$upload['asset']] ?? null;
        if ($asset === null) {
            // One that was cut off after the file was taken over has it in the library's files already.
            $file = $this->files->has($upload['asset']) ? null : $this->uploads->file($id);
            if ($file !== null) {
                if ($upload['received'] !== $upload['size']) {
                    throw new Refused(409, 'The file is not whole yet.', ['received' => $upload['received']]);
                }
                try {
                    $upload['about'] = Types::of($file, $upload['kind']) + ['sha256' => (string) hash_file('sha256', $file)];
                } catch (Refused $no) {
                    $this->uploads->drop($id);
                    throw $no;
                }
                $this->uploads->note($upload);
            }
            $asset = $this->registry->change(function (array $all) use ($upload, $file): array {
                if (isset($all['assets'][$upload['asset']])) {
                    return [$all, $all['assets'][$upload['asset']]];
                }
                $file === null || $this->files->keep($upload['asset'], $file);
                $now   = self::now();
                $about = $upload['about'];
                $asset = [
                    'id' => $upload['asset'], 'name' => Words::withEnding($upload['name'], Types::ending($about['type'])), 'size' => $upload['size'],
                    'folder' => isset($all['folders'][$upload['folder'] ?? '']) ? $upload['folder'] : null, 'alt' => '', 'note' => '', 'public' => false,
                    'revision' => 0, 'added' => $now, 'by' => $upload['by'], 'binned' => null,
                ] + $about;

                return self::put($all, $asset);
            });
        }
        $this->uploads->drop($id);

        return $this->shown($asset);
    }

    /** A private file, for the person who was given its address a short while ago. @return array{type: string, size: int, name: string, kind: string} */
    public function look(string $id, string $until, string $seal): array
    {
        if (preg_match(Registry::ASSET, $id) !== 1 || preg_match('/^\d{10}\z/', $until) !== 1 || !hash_equals($this->seal($id, $until), $seal) || (int) $until < time()) {
            throw new Refused(403, 'This address is no longer good.');
        }
        $asset = $this->registry->read()['assets'][$id] ?? throw self::gone();

        return ['type' => $asset['type'], 'size' => $asset['size'], 'name' => $asset['name'], 'kind' => $asset['kind']];
    }

    /** @param callable(string): void $to */
    public function read(string $id, int $at, int $length, callable $to): void
    {
        $this->files->read($id, $at, $length, $to);
    }

    /** @param array<string, mixed> $asset @return array<string, mixed> as the Studio has it */
    private function shown(array $asset): array
    {
        // The same for a while, so that a browser asks for a picture once.
        $until = (string) ((intdiv(time(), self::LOOK) + 2) * self::LOOK);

        return $asset + [
            'space'   => $this->registry->space(),
            // What a record stores. Nobody gets anything there until the asset is public.
            'reference' => $this->files->address(self::publicName($asset)),
            'address' => $asset['public'] ? $this->files->address(self::publicName($asset)) : null,
            'preview' => "{$this->looks}/{$asset['id']}/{$until}/" . $this->seal($asset['id'], $until),
        ];
    }

    private function seal(string $id, string $until): string
    {
        return hash_hmac('sha256', "{$this->registry->space()}|{$id}|{$until}|{$this->who}", $this->secret);
    }

    /** @return list<array{place: string, published: bool}>|null where it is used, or null when nobody can tell */
    private function usesOf(string $id): ?array
    {
        $places = ($this->uses)([$id])[$id] ?? null;
        foreach (is_array($places) ? $places : [] as $one) {
            if (!is_array($one) || !is_string($one['place'] ?? null) || !is_bool($one['published'] ?? null)) {
                return null;
            }
        }

        // An id that was left out is not an answer.
        return is_array($places) ? array_values($places) : null;
    }

    /** @param string[] $places */
    private static function used(array $places): Refused
    {
        $more = count($places) > 3 ? ' and ' . (count($places) - 3) . ' more' : '';

        return new Refused(409, 'This is in use: ' . implode(', ', array_slice($places, 0, 3)) . "{$more}. Take it out there first.", ['uses' => $places]);
    }

    /** @param array<string, mixed> $asset */
    private static function publicName(array $asset): string
    {
        return "{$asset['id']}." . Types::ending($asset['type']);
    }

    /** @param array<string, mixed> $upload @return array<string, mixed> what the Studio needs of it */
    private static function upload(array $upload): array
    {
        return ['id' => $upload['id'], 'size' => $upload['size'], 'received' => $upload['received'], 'part' => Uploads::PART];
    }

    /** @param array<string, mixed> $all @return array<string, mixed> */
    private static function held(array $all, string $id): array
    {
        return $all['assets'][$id] ?? throw self::gone();
    }

    /** @param array<string, mixed> $all @param array<string, mixed> $asset @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    private static function put(array $all, array $asset): array
    {
        $asset = ['revision' => $asset['revision'] + 1, 'changed' => self::now()] + $asset;
        $all['assets'][$asset['id']] = $asset;

        return [$all, $asset];
    }

    private static function binned(): Refused
    {
        return new Refused(409, 'This is in the Bin. Restore it first.');
    }

    private static function gone(): Refused
    {
        return new Refused(404, 'This is no longer there.');
    }

    private static function now(): string
    {
        return gmdate('Y-m-d\TH:i:s\Z');
    }
}
