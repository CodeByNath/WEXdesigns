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

    /** Seconds that one waits for another. */
    private const WAIT = 20;
    /** Whether this process is changing one now. */
    private static bool $isBusy = false;
    private bool $isMine = false;

    /**
     * @param string $folder the library's own @param string $space the one that this business's library has
     * @param (callable(bool): void)|null $mark told whether something is unfinished, for who must know it without opening the library
     */
    public function __construct(private readonly string $folder, private readonly string $space, private $mark = null)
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
     * Changes it, alone. What `$work` throws changes nothing in it.
     *
     * @template T
     * @param callable(All): array{0: All, 1: T} $work @return T
     */
    public function change(callable $work): mixed
    {
        return $this->alone(function () use ($work): mixed {
            $was = $this->read();
            [$all, $answer] = $work($was);
            if ($all !== $was) {
                $this->write($all);
            }

            return $answer;
        });
    }

    /**
     * Nobody else changes the library, and no record that names a file of it is stored, until `$work` is done.
     *
     * @template T
     * @param callable(): T $work @param int $wait seconds @return T
     */
    public function alone(callable $work, int $wait = self::WAIT): mixed
    {
        if ($this->isMine) {
            return $work();
        }
        if (self::$isBusy) {
            // Waiting for itself would never end.
            throw new \LogicException('The media library cannot be changed while a record is being stored.');
        }
        $lock = fopen("{$this->folder}/registry.lock", 'c');
        for ($until = microtime(true) + $wait; $lock !== false && !flock($lock, LOCK_EX | LOCK_NB);) {
            if (microtime(true) > $until) {
                fclose($lock);
                $lock = false;
                break;
            }
            usleep(50_000);
        }
        if ($lock === false) {
            throw new Refused(503, 'The media library is busy. Nothing was changed. Try again.');
        }
        // Someone who closes the page does not stop it in the middle.
        ignore_user_abort(true);
        self::$isBusy = $this->isMine = true;
        try {
            return $work();
        } finally {
            self::$isBusy = $this->isMine = false;
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    /** What is being made public, private, deleted or stored in a record right now, or was when the server stopped. @return array<string, array{name: string, isStored: bool, since?: int, isOver?: bool}> by id */
    public function unfinished(): array
    {
        $file = "{$this->folder}/unfinished.json";
        // Someone else may end it between looking and reading; one that is there and cannot be read is another thing.
        $text = @file_get_contents($file);
        clearstatcache(true, $file);
        $ids  = $text === false && !file_exists($file) ? [] : json_decode((string) $text, true);

        return is_array($ids) ? $ids : throw new Refused(503, 'The media library could not be read. Nothing was changed.');
    }

    /** @param array<string, array{name: string, isStored: bool, since?: int, isOver?: bool}> $ids */
    public function note(array $ids): void
    {
        $file = "{$this->folder}/unfinished.json";
        if ($ids === []) {
            is_file($file) && @unlink($file);
            $this->mark === null || ($this->mark)(false);

            return;
        }
        $this->mark === null || ($this->mark)(true);
        $this->replace($file, json_encode($ids, JSON_THROW_ON_ERROR));
    }

    /** With one asset as it is now. @param array<string, mixed> $all @param array<string, mixed> $asset @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    public static function put(array $all, array $asset): array
    {
        $asset = ['revision' => $asset['revision'] + 1, 'changed' => self::now()] + $asset;
        $all['assets'][$asset['id']] = $asset;

        return [$all, $asset];
    }

    public static function now(): string
    {
        return gmdate('Y-m-d\TH:i:s\Z');
    }

    /** @param All $all */
    private function write(array $all): void
    {
        $text   = json_encode(['folders' => (object) $all['folders'], 'assets' => (object) $all['assets']] + $all, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $this->replace("{$this->folder}/registry.previous.json", (string) file_get_contents("{$this->folder}/registry.json"));
        $this->replace("{$this->folder}/registry.json", $text);
    }

    /** Whole or not at all. */
    private function replace(string $place, string $text): void
    {
        $making = "{$place}.making";
        // PHP's own words of a failure would get into the answer; ours are thrown.
        $file   = @fopen($making, 'wb');
        $isDone = $file !== false && fwrite($file, $text) === strlen($text) && fflush($file) && fsync($file);
        $file !== false && fclose($file);
        if (!$isDone || !@rename($making, $place)) {
            throw new \RuntimeException('The media library could not be written. Nothing was changed.');
        }
    }
}
