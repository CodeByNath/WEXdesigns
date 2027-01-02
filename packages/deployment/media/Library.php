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
    private readonly Careful $careful;

    /**
     * @param string $secret for addresses to look at private files @param string $looks the address of `file/`, without a slash at the end
     * @param callable(string[]): ?array<string, list<array{place: string, published: bool}>> $uses where each of these ids is used, or null when nobody can tell
     */
    public function __construct(private readonly Registry $registry, private readonly Files $files, private readonly Uploads $uploads, private readonly string $secret, private readonly string $looks, callable $uses)
    {
        $this->careful = new Careful($registry, $files, $uses);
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

            return Registry::put($all, $now + $asset);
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
        return $this->shown($this->careful->unused($id, static fn(array $all): array => Registry::put($all, ['binned' => Registry::now()] + self::held($all, $id))));
    }

    /** To its folder, or to the top when that is gone. @return array<string, mixed> */
    public function restore(string $id): array
    {
        return $this->shown($this->registry->change(static function (array $all) use ($id): array {
            $asset = self::held($all, $id);

            return Registry::put($all, ['binned' => null, 'folder' => isset($all['folders'][$asset['folder'] ?? '']) ? $asset['folder'] : null] + $asset);
        }));
    }

    /** For good. Only from the Bin, and only when nothing uses it. */
    public function delete(string $id): void
    {
        $this->careful->unused($id, function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            if ($asset['binned'] === null) {
                throw new Refused(409, 'Only what is in the Bin can be deleted for good.');
            }
            // First what anyone can reach. The private file goes in `settle()`, once the registry does not have it.
            $this->files->unpublish(Types::publicName($asset));
            unset($all['assets'][$id]);

            return [$all, null];
        });
    }

    /** Someone's own decision: anyone can see it from now on. Publishing a record that names it does it too, in `store()`. @return array<string, mixed> */
    public function publish(string $id): array
    {
        return $this->shown($this->careful->with($id, function () use ($id): array {
            $asset = self::held($this->registry->read(), $id);
            if ($asset['binned'] !== null) {
                throw self::binned();
            }
            $name = Types::publicName($asset);
            $this->files->prepare($id, $name);
            // Decided once this is written. What is then missing of it is done by `settle()`.
            $asset = $asset['public'] ? $asset : $this->registry->change(static fn(array $all): array => Registry::put($all, ['public' => true] + $asset));
            try {
                $this->files->publish($id, $name);
            } catch (\Throwable $problem) {
                error_log("WEX Media: {$problem->getMessage()}");
            }

            return $asset;
        }));
    }

    /** Also from the Bin. @return array<string, mixed> */
    public function unpublish(string $id): array
    {
        return $this->shown($this->careful->unused($id, function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            $this->files->unpublish(Types::publicName($asset));

            return $asset['public'] ? Registry::put($all, ['public' => false] + $asset) : [$all, $asset];
        }));
    }

    /**
     * Stores a record of the host that names these files: see `Records`. Nobody can take one of them away in between. For a record that visitors see, each
     * file is public once `$write` has stored it, and not a moment before.
     *
     * @template T
     * @param array<string, string> $named the space of each, by id @param callable(): T $write @return T
     */
    public function store(array $named, bool $isPublic, callable $write): mixed
    {
        return $this->registry->alone(function () use ($named, $isPublic, $write): mixed {
            $this->careful->settle();
            if (!$this->knowsUses()) {
                throw new Refused(503, 'This website cannot use files of the media library yet.');
            }
            $all   = $this->registry->read();
            $names = [];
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
                $names[$id] = Types::publicName($asset);
            }

            return $this->careful->storing($names, $isPublic, $write);
        });
    }

    /** The files that came with a kit. */
    public function kit(): KitMedia
    {
        return new KitMedia($this->registry, $this->files, $this->uploads, $this->careful);
    }

    /** What a record stores of each of them, by the address that the kit's templates have. @return array<string, string> */
    public function kitReferences(): array
    {
        return array_map(fn(array $asset): string => $this->files->address(Types::publicName($asset)), $this->kit()->here());
    }

    /** Whether the host stores its records through `Records`, and says where a file is used. */
    public function knowsUses(): bool
    {
        return $this->careful->knowsUses();
    }

    /** Ends what was cut off. Done before every change, and before looking when there is something. */
    public function settle(): void
    {
        $this->careful->settle();
    }

    /** The same with a visitor's request, which waits for nobody. */
    public function settleNow(): void
    {
        $this->careful->settleNow();
    }

    /**
     * What anyone gets at a public address where the web server found no file: one whose last step of becoming public is missing. Null for anything that
     * is not public for good, also while the record that will show it is still being stored.
     *
     * @return array{id: string, type: string, size: int, name: null, kind: string}|null
     */
    public function shared(string $name): ?array
    {
        $this->careful->settleNow();
        $asset = $this->registry->read()['assets'][explode('.', $name)[0]] ?? null;

        return $asset === null || Types::publicName($asset) !== $name || !$this->careful->isPublic($asset) ? null
            : ['id' => $asset['id'], 'type' => $asset['type'], 'size' => $asset['size'], 'name' => null, 'kind' => $asset['kind']];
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
                $now   = Registry::now();
                $about = $upload['about'];
                $asset = [
                    'id' => $upload['asset'], 'name' => Words::withEnding($upload['name'], Types::ending($about['type'])), 'size' => $upload['size'],
                    'folder' => isset($all['folders'][$upload['folder'] ?? '']) ? $upload['folder'] : null, 'alt' => '', 'note' => '', 'public' => false,
                    'revision' => 0, 'added' => $now, 'by' => $upload['by'], 'binned' => null,
                ] + $about;

                return Registry::put($all, $asset);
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
            'reference' => $this->files->address(Types::publicName($asset)),
            'address' => $asset['public'] ? $this->files->address(Types::publicName($asset)) : null,
            'preview' => "{$this->looks}/{$asset['id']}/{$until}/" . $this->seal($asset['id'], $until),
        ];
    }

    private function seal(string $id, string $until): string
    {
        return hash_hmac('sha256', "{$this->registry->space()}|{$id}|{$until}|{$this->who}", $this->secret);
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

    private static function binned(): Refused
    {
        return new Refused(409, 'This is in the Bin. Restore it first.');
    }

    private static function gone(): Refused
    {
        return new Refused(404, 'This is no longer there.');
    }
}
