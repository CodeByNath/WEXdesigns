<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/** LocalFiles — the files on this server: private ones in the library's own folder, public copies where the web server gives them out. */
final class LocalFiles implements Files
{
    private const PART = 1 << 18;

    /** @param string $private folder that the web cannot reach @param string $public folder that it can @param string $address of that one, without a slash at the end */
    public function __construct(private readonly string $private, private readonly string $public, private readonly string $address)
    {
    }

    public function keep(string $id, string $from): void
    {
        $place = $this->place($id);
        if (is_file($place)) {
            return;
        }
        if (!is_dir(dirname($place)) || !@rename($from, $place)) {
            throw new \RuntimeException('The file could not be put in the library.');
        }
        chmod($place, 0640);
    }

    public function has(string $id): bool
    {
        return is_file($this->place($id));
    }

    public function read(string $id, int $at, int $length, callable $to): void
    {
        $file = @fopen($this->place($id), 'rb');
        if ($file === false || fseek($file, $at) !== 0) {
            throw new \RuntimeException('The file could not be read.');
        }
        try {
            while ($length > 0 && !feof($file)) {
                $part = fread($file, min(self::PART, $length));
                if ($part === false || $part === '') {
                    break;
                }
                $length -= strlen($part);
                $to($part);
            }
        } finally {
            fclose($file);
        }
    }

    public function remove(string $id): void
    {
        self::delete($this->place($id));
    }

    public function prepare(string $id, string $name): void
    {
        $place = $this->publicPlace($name);
        if ($this->isPublished($id, $place)) {
            return;
        }
        // Gone after a backup without the public copies.
        is_dir($this->public) || @mkdir($this->public, 0755, true);
        $ready = $this->ready($name);
        if (is_dir($place) || !is_writable($this->public) || !@copy($this->place($id), $ready) || filesize($ready) !== filesize($this->place($id)) || !@chmod($ready, 0644)) {
            throw new \RuntimeException('The file could not be made ready to be public.');
        }
    }

    public function publish(string $id, string $name): void
    {
        $place = $this->publicPlace($name);
        $ready = $this->ready($name);
        if ($this->isPublished($id, $place)) {
            self::delete($ready);

            return;
        }
        is_dir($this->public) || @mkdir($this->public, 0755, true);
        // On one disk it only changes its place, whole at once. To another one it is copied under a name of its own first.
        if (is_file($ready) && filesize($ready) === filesize($this->place($id)) && @stat($ready)['dev'] === @stat($this->public)['dev'] && @rename($ready, $place)) {
            return;
        }
        // Whole or not at all: a visitor never gets half of it.
        $making = "{$this->public}/.{$id}-" . bin2hex(random_bytes(6));
        try {
            if (!@copy($this->place($id), $making) || !@chmod($making, 0644) || !@rename($making, $place)) {
                throw new \RuntimeException('The file could not be made public.');
            }
        } finally {
            is_file($making) && unlink($making);
        }
        self::delete($ready);
    }

    public function unpublish(string $name): void
    {
        self::delete($this->publicPlace($name));
        self::delete($this->ready($name));
    }

    public function address(string $name): string
    {
        return "{$this->address}/{$name}";
    }

    public function room(): ?int
    {
        $room = disk_free_space($this->private);

        return $room === false ? null : (int) $room;
    }

    private function place(string $id): string
    {
        // Checked here too, as this is what becomes a path.
        return preg_match(Registry::ASSET, $id) === 1 ? "{$this->private}/files/{$id}" : throw new \RuntimeException('Not the id of an asset.');
    }

    private function publicPlace(string $name): string
    {
        return preg_match('/^md-[a-z2-7]{16}\.(?:' . implode('|', Types::endings()) . ')\z/', $name) === 1 ? "{$this->public}/{$name}" : throw new \RuntimeException('Not the name of a public file.');
    }

    private function isPublished(string $id, string $place): bool
    {
        clearstatcache(true, $place);

        return is_file($place) && filesize($place) === filesize($this->place($id));
    }

    /** Beside the uploads, where no address leads. */
    private function ready(string $name): string
    {
        return "{$this->private}/uploads/ready-" . basename($this->publicPlace($name));
    }

    private static function delete(string $place): void
    {
        if (is_file($place) && !@unlink($place)) {
            throw new \RuntimeException('The file could not be deleted.');
        }
    }
}
