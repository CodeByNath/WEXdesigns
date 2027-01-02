<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Registry — what is in the library, in one file beside the private files, so that one folder is all there is to back up. It is written whole or not
 * at all, one change at a time, and the one before is kept as `registry.previous.json`.
 *
 * @phpstan-type Asset array{id: string, name: string, kind: string, type: string, size: int, width: int|null, height: int|null, sha256: string, folder: string|null, alt: string, note: string, public: bool, revision: int, added: string, changed: string, by: string, binned: string|null}
 * @phpstan-type Folder array{id: string, name: string, parent: string|null}
 * @phpstan-type All array{schema: string, space: string, folders: array<string, Folder>, assets: array<string, Asset>}
 */
final class Registry
{
    public const ASSET  = '/^md-[a-z2-7]{16}\z/';
    public const FOLDER = '/^mf-[a-z2-7]{16}\z/';

    /** @param string $folder the library's own @param string $space the one that this business's library has */
    public function __construct(private readonly string $folder, private readonly string $space)
    {
    }

    public function space(): string
    {
        return $this->space;
    }

    /** @return All */
    public function read(): array
    {
        $text = is_file("{$this->folder}/registry.json") ? file_get_contents("{$this->folder}/registry.json") : false;
        $all  = $text === false ? null : json_decode($text, true);
        if (!is_array($all) || ($all['schema'] ?? null) !== Storage::SCHEMA || !is_array($all['folders'] ?? null) || !is_array($all['assets'] ?? null)) {
            // Never begun again by itself: that would hide that something is lost.
            throw new Refused(503, 'The media library could not be read. Nothing was changed.');
        }
        if (($all['space'] ?? null) !== $this->space) {
            throw new Refused(503, 'The media library that is stored here belongs to another business. Nothing was read from it.');
        }

        return $all;
    }

    /**
     * Changes it, alone. What `$work` throws changes nothing.
     *
     * @template T
     * @param callable(All): array{0: All, 1: T} $work @return T
     */
    public function change(callable $work): mixed
    {
        $lock = fopen("{$this->folder}/registry.lock", 'c');
        if ($lock === false || !flock($lock, LOCK_EX)) {
            throw new Refused(503, 'The media library is busy. Try again.');
        }
        try {
            $was = $this->read();
            [$all, $answer] = $work($was);
            if ($all !== $was) {
                $this->write($all);
            }

            return $answer;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    /** @param All $all */
    private function write(array $all): void
    {
        $text   = json_encode(['folders' => (object) $all['folders'], 'assets' => (object) $all['assets']] + $all, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $making = "{$this->folder}/registry.making.json";
        $file   = fopen($making, 'wb');
        $isDone = $file !== false && fwrite($file, $text) === strlen($text) && fflush($file) && fsync($file);
        $file !== false && fclose($file);
        if (!$isDone || !copy("{$this->folder}/registry.json", "{$this->folder}/registry.previous.json") || !rename($making, "{$this->folder}/registry.json")) {
            throw new \RuntimeException('The media library could not be written. Nothing was changed.');
        }
    }
}
