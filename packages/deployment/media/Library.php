<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Library — one business's media (ADR 0067). An asset is known by its id. Its name and its folder are only for people: changing them changes no
 * address and no reference.
 *
 * Every asset is private until someone uses it on the website. Putting one in the Bin takes nothing off the website. Deleting for good is only
 * done when the host says that nothing uses it; not being sure is a no.
 */
final class Library
{
    public const PAGE = 60;
    /** Seconds that an address to look at a private file is good for, at least. */
    private const LOOK         = 3600;
    private const MOST_ASSETS  = 10_000;
    private const MOST_FOLDERS = 1_000;
    private const DEEPEST      = 8;
    private const WORDS        = ['name' => 200, 'alt' => 500, 'note' => 2000];

    /**
     * @param string $secret for addresses to look at private files @param string $looks the address of `file/`, without a slash at the end
     * @param callable(string[]): ?array<string, string[]> $uses where each of these ids is used, in words, or null when nobody can tell
     * @param callable(): ?string $whyNotPrivate why no private file can be kept safe here, or null
     */
    public function __construct(private readonly Registry $registry, private readonly Files $files, private readonly Uploads $uploads, private readonly string $secret, private readonly string $looks, private $uses, private $whyNotPrivate)
    {
    }

    /** One page of what fits, the newest first. @param array{folder?: string, kind?: string, words?: string, bin?: bool, sort?: string, from?: int} $with @return array<string, mixed> */
    public function find(array $with): array
    {
        $all   = $this->registry->read();
        $words = preg_split('/\s+/u', self::small(trim($with['words'] ?? '')), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $found = array_filter($all['assets'], static function (array $asset) use ($with, $words): bool {
            if (($asset['binned'] !== null) !== ($with['bin'] ?? false) || (isset($with['kind']) && $asset['kind'] !== $with['kind'])
                || (isset($with['folder']) && $asset['folder'] !== ($with['folder'] === 'top' ? null : $with['folder']))) {
                return false;
            }
            $said = self::small("{$asset['name']} {$asset['alt']} {$asset['note']}");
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
        $all     = $this->registry->read();
        $folders = array_values($all['folders']);
        usort($folders, static fn(array $one, array $other): int => strnatcasecmp($one['name'], $other['name']));

        return $folders;
    }

    /** @return array<string, mixed> */
    public function asset(string $id): array
    {
        return $this->shown($this->registry->read()['assets'][$id] ?? throw self::gone());
    }

    /** The address on the website of one that is public, or null. */
    public function address(string $id): ?string
    {
        $asset = $this->registry->read()['assets'][$id] ?? null;

        return $asset !== null && $asset['public'] ? $this->files->address(self::publicName($asset)) : null;
    }

    /** @param array<string, mixed> $words any of `name`, `alt`, `note` and `folder` @return array<string, mixed> */
    public function change(string $id, int $revision, array $words): array
    {
        $now = [];
        foreach (self::WORDS as $part => $most) {
            if (array_key_exists($part, $words)) {
                $now[$part] = $part === 'name' ? self::name($words[$part]) : self::text($words[$part], $most);
            }
        }

        return $this->shown($this->registry->change(static function (array $all) use ($id, $revision, $words, $now): array {
            $asset = self::held($all, $id);
            if ($asset['revision'] !== $revision) {
                throw new Refused(409, 'Someone changed this since you opened it. Open it again, and then change it.');
            }
            if (isset($now['name'])) {
                // The ending says what the file is, so it stays.
                $now['name'] = self::withEnding($now['name'], Types::ending($asset['type']));
            }
            if (array_key_exists('folder', $words)) {
                $now['folder'] = self::folderIn($all, $words['folder']);
            }

            return self::put($all, $now + $asset);
        }));
    }

    /** Nothing is taken off the website by it, but one that is known to be used stays. @return array<string, mixed> */
    public function bin(string $id): array
    {
        $places = $this->usesOf($id);
        if ($places !== null && $places !== []) {
            throw self::used($places);
        }

        return $this->shown($this->registry->change(static fn(array $all): array => self::put($all, ['binned' => self::now()] + self::held($all, $id))));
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
        $this->needUnused($id);
        $this->registry->change(function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            if ($asset['binned'] === null) {
                throw new Refused(409, 'Only what is in the Bin can be deleted for good.');
            }
            // First what anyone can reach.
            $this->files->unpublish(self::publicName($asset));
            unset($all['assets'][$id]);

            return [$all, null];
        });
        $this->files->remove($id);
    }

    /** Anyone can see it from now on, at an address that stays. @return array<string, mixed> */
    public function publish(string $id): array
    {
        return $this->shown($this->registry->change(function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            if ($asset['binned'] !== null) {
                throw new Refused(409, 'This is in the Bin. Restore it first.');
            }
            $this->files->publish($id, self::publicName($asset));

            return $asset['public'] ? [$all, $asset] : self::put($all, ['public' => true] + $asset);
        }));
    }

    /** @return array<string, mixed> */
    public function unpublish(string $id): array
    {
        $this->needUnused($id);

        return $this->shown($this->registry->change(function (array $all) use ($id): array {
            $asset = self::held($all, $id);
            $this->files->unpublish(self::publicName($asset));

            return $asset['public'] ? self::put($all, ['public' => false] + $asset) : [$all, $asset];
        }));
    }

    /** @return array<string, mixed> */
    public function addFolder(mixed $name, mixed $parent): array
    {
        $name = self::name($name);

        return $this->registry->change(static function (array $all) use ($name, $parent): array {
            if (count($all['folders']) >= self::MOST_FOLDERS) {
                throw new Refused(409, 'There are too many folders.');
            }
            $folder = ['id' => Storage::id('mf'), 'name' => $name, 'parent' => self::folderIn($all, $parent)];

            return self::putFolder($all, $folder);
        });
    }

    /** @param array<string, mixed> $words `name`, `parent` or both @return array<string, mixed> */
    public function changeFolder(string $id, array $words): array
    {
        $name = array_key_exists('name', $words) ? self::name($words['name']) : null;

        return $this->registry->change(static function (array $all) use ($id, $words, $name): array {
            $folder = $all['folders'][$id] ?? throw self::gone();
            $parent = array_key_exists('parent', $words) ? self::folderIn($all, $words['parent']) : $folder['parent'];
            for ($above = $parent; $above !== null; $above = $all['folders'][$above]['parent']) {
                if ($above === $id) {
                    throw new Refused(409, 'A folder cannot be moved into itself.');
                }
            }

            return self::putFolder($all, ['name' => $name ?? $folder['name'], 'parent' => $parent] + $folder);
        });
    }

    /** Only an empty one, so that no file goes with it. */
    public function deleteFolder(string $id): void
    {
        $this->registry->change(static function (array $all) use ($id): array {
            if (!isset($all['folders'][$id])) {
                throw self::gone();
            }
            $isIn = array_filter($all['assets'], static fn(array $asset): bool => $asset['folder'] === $id && $asset['binned'] === null) !== [] || in_array($id, array_column($all['folders'], 'parent'), true);
            if ($isIn) {
                throw new Refused(409, 'This folder is not empty. Move what is in it first.');
            }
            unset($all['folders'][$id]);

            return [$all, null];
        });
    }

    /** @return array<string, mixed> */
    public function startUpload(mixed $name, mixed $size, mixed $folder, string $by): array
    {
        $name = self::name($name);
        $kind = Types::kindOfName($name);
        if (!is_int($size) || $size < 1) {
            throw new Refused(400, 'This file is empty.');
        }
        if ($size > Types::MOST[$kind]) {
            throw new Refused(413, 'This file is too big. ' . ucfirst($kind) . 's can have ' . intdiv(Types::MOST[$kind], 1 << 20) . ' MB at most.');
        }
        if (($why = ($this->whyNotPrivate)()) !== null) {
            throw new Refused(503, "No files can be added yet. {$why}");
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

        return self::upload($this->uploads->start(['name' => $name, 'kind' => $kind, 'size' => $size, 'folder' => self::folderIn($all, $folder), 'by' => $by]) + ['received' => 0]);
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
        $this->uploads->drop($this->uploads->find($id, $by)['id']);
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
                $this->files->keep($upload['asset'], $file);
            }
            $asset = $this->registry->change(static function (array $all) use ($upload): array {
                if (isset($all['assets'][$upload['asset']])) {
                    return [$all, $all['assets'][$upload['asset']]];
                }
                $now   = self::now();
                $about = $upload['about'];
                $asset = [
                    'id' => $upload['asset'], 'name' => self::withEnding($upload['name'], Types::ending($about['type'])), 'size' => $upload['size'],
                    'folder' => isset($all['folders'][$upload['folder'] ?? '']) ? $upload['folder'] : null, 'alt' => '', 'note' => '', 'public' => false,
                    'revision' => 0, 'added' => $now, 'by' => $upload['by'], 'binned' => null,
                ] + $about;

                return self::put($all, $asset);
            });
        }
        $this->uploads->drop($id);

        return $this->shown($asset);
    }

    /** A private file, for someone who was given its address a short while ago. @return array{type: string, size: int, name: string, kind: string} */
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
            'address' => $asset['public'] ? $this->files->address(self::publicName($asset)) : null,
            'preview' => "{$this->looks}/{$asset['id']}/{$until}/" . $this->seal($asset['id'], $until),
        ];
    }

    private function seal(string $id, string $until): string
    {
        return hash_hmac('sha256', "{$this->registry->space()}|{$id}|{$until}", $this->secret);
    }

    /** @return string[]|null where it is used, or null when nobody can tell */
    private function usesOf(string $id): ?array
    {
        $uses = ($this->uses)([$id]);

        // An id that was left out is not an answer.
        return is_array($uses[$id] ?? null) ? array_values($uses[$id]) : null;
    }

    private function needUnused(string $id): void
    {
        $places = $this->usesOf($id);
        if ($places === null) {
            throw new Refused(409, 'It is not known where this is used, so it stays. It does no harm in the Bin.');
        }
        if ($places !== []) {
            throw self::used($places);
        }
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

    /** @param array<string, mixed> $all @param array<string, mixed> $folder @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    private static function putFolder(array $all, array $folder): array
    {
        $all['folders'][$folder['id']] = $folder;
        foreach ($all['folders'] as $other) {
            if ($other['id'] !== $folder['id'] && $other['parent'] === $folder['parent'] && self::small($other['name']) === self::small($folder['name'])) {
                throw new Refused(409, 'There is a folder with this name already.');
            }
            for ($deep = 1, $above = $other['parent']; $above !== null; $above = $all['folders'][$above]['parent']) {
                if (++$deep > self::DEEPEST) {
                    throw new Refused(409, 'Folders can be ' . self::DEEPEST . ' deep at most.');
                }
            }
        }

        return [$all, $folder];
    }

    /** @param array<string, mixed> $all */
    private static function folderIn(array $all, mixed $folder): ?string
    {
        if ($folder === null) {
            return null;
        }

        return is_string($folder) && isset($all['folders'][$folder]) ? $folder : throw new Refused(404, 'This folder is no longer there.');
    }

    /** Only to be read by people; nothing is ever found or stored by it. */
    private static function name(mixed $name): string
    {
        $name = trim((string) preg_replace('/\s+/u', ' ', (string) preg_replace('~[\p{C}/\\\\<>:"|?*]+~u', ' ', is_string($name) ? $name : '')), " .");
        if ($name === '') {
            throw new Refused(400, 'Give it a name.');
        }

        return mb_substr($name, 0, self::WORDS['name']);
    }

    /** WordPress works without the extension, and then only A to Z is the same as a to z. */
    private static function small(string $text): string
    {
        return function_exists('mb_strtolower') ? mb_strtolower($text) : strtolower($text);
    }

    private static function text(mixed $text, int $most): string
    {
        if (!is_string($text) || preg_match('//u', $text) !== 1 || mb_strlen($text) > $most) {
            throw new Refused(400, "This can have {$most} characters at most.");
        }

        return trim((string) preg_replace('/[^\P{C}\n]+/u', '', $text));
    }

    private static function withEnding(string $name, string $ending): string
    {
        $bare = preg_replace('/\.(?:jpe?g|png|gif|webp|avif|mp4|m4v|webm|pdf)\z/i', '', $name);

        return mb_substr($bare === '' ? 'file' : (string) $bare, 0, self::WORDS['name'] - 5) . ".{$ending}";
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
