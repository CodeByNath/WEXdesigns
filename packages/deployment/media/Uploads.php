<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Uploads — files on their way in, in parts, so that no limit of the server for one request is in the way and one that was cut off goes on where it
 * stopped. Nothing of them is in the library, or can be seen by anyone, until it is whole and was checked. One that nobody goes on with is gone
 * after a day.
 */
final class Uploads
{
    /** The most bytes of one part: under the limit that a web server commonly has for a request. */
    public const PART = 900_000;
    private const AT_ONCE = 20;
    private const KEPT    = 86400;
    private const ID      = '/^mu-[a-z2-7]{16}\z/';

    public function __construct(private readonly string $folder)
    {
    }

    /** Those that nobody went on with. @param callable(array<string, mixed>): void $forget */
    public function old(callable $forget): void
    {
        foreach (glob("{$this->folder}/uploads/mu-*.json") ?: [] as $file) {
            // Another request may have taken it away since.
            $last = @filemtime($file);
            if ($last !== false && $last < time() - self::KEPT) {
                $upload = json_decode((string) @file_get_contents($file), true);
                is_array($upload) && isset($upload['id'], $upload['asset']) ? $forget($upload) : $this->drop(basename($file, '.json'));
            }
        }
    }

    /** @param array{name: string, kind: string, size: int, folder: string|null, by: string} $about @return array<string, mixed> */
    public function start(array $about): array
    {
        if (count(glob("{$this->folder}/uploads/mu-*.json") ?: []) >= self::AT_ONCE) {
            throw new Refused(429, 'Too many files are being added at once. Wait for some of them, and try again.');
        }
        // It has its id in the library from the start, so that doing the last step twice adds it once.
        $upload = ['id' => Storage::id('mu'), 'asset' => Storage::id('md')] + $about;
        if (file_put_contents($this->path($upload['id'], 'part'), '') === false
            || file_put_contents($this->path($upload['id'], 'json'), json_encode($upload, JSON_THROW_ON_ERROR)) === false) {
            throw new \RuntimeException('The upload could not be started.');
        }

        return $upload;
    }

    /** @return array<string, mixed> with what it is about, and `received` */
    public function find(string $id, string $by): array
    {
        $text   = preg_match(self::ID, $id) === 1 ? @file_get_contents($this->path($id, 'json')) : false;
        $upload = $text === false ? null : json_decode($text, true);
        // Someone else's is as good as none.
        if (!is_array($upload) || $upload['by'] !== $by) {
            throw new Refused(404, 'This upload is no longer there. Add the file again.');
        }
        clearstatcache();

        return $upload + ['received' => (int) @filesize($this->path($id, 'part'))];
    }

    /** Adds one part at the end. A part that is there already, or that leaves a gap, is refused with where to go on. @return int bytes received */
    public function add(array $upload, int $at, string $bytes): int
    {
        $file = fopen($this->path($upload['id'], 'part'), 'c+b');
        if ($file === false || !flock($file, LOCK_EX)) {
            throw new Refused(503, 'The file could not be added. Try again.');
        }
        try {
            $there = (int) (fstat($file)['size'] ?? 0);
            $size  = strlen($bytes);
            if ($at !== $there) {
                throw new Refused(409, 'The upload goes on at another place.', ['received' => $there]);
            }
            if ($size === 0 || $size > self::PART || $there + $size > $upload['size']) {
                throw new Refused(413, 'This is more than the file was said to have.');
            }
            fseek($file, $there);
            if (fwrite($file, $bytes) !== $size || !fflush($file)) {
                // Not half a part: the next try goes on at a whole one.
                ftruncate($file, $there);
                throw new \RuntimeException('There is no room for the file.');
            }
            touch($this->path($upload['id'], 'json'));

            return $there + $size;
        } finally {
            flock($file, LOCK_UN);
            fclose($file);
        }
    }

    /** What was found out about it, kept for a last step that is cut off. @param array<string, mixed> $upload */
    public function note(array $upload): void
    {
        unset($upload['received']);
        $file = $this->path($upload['id'], 'json');
        if (file_put_contents("{$file}.making", json_encode($upload, JSON_THROW_ON_ERROR)) === false || !rename("{$file}.making", $file)) {
            throw new \RuntimeException('The upload could not be noted.');
        }
    }

    public function file(string $id): string
    {
        return $this->path($id, 'part');
    }

    /** A place for a file that comes another way. Those that were left there by one that was cut off go. */
    public function aside(): string
    {
        foreach (glob("{$this->folder}/uploads/aside-*") ?: [] as $file) {
            (int) @filemtime($file) < time() - self::KEPT && @unlink($file);
        }

        return "{$this->folder}/uploads/aside-" . bin2hex(random_bytes(8));
    }

    public function drop(string $id): void
    {
        foreach (['part', 'json'] as $ending) {
            $file = $this->path($id, $ending);
            is_file($file) && @unlink($file);
        }
    }

    private function path(string $id, string $ending): string
    {
        return preg_match(self::ID, $id) === 1 ? "{$this->folder}/uploads/{$id}.{$ending}" : throw new Refused(404, 'This upload is no longer there.');
    }
}
