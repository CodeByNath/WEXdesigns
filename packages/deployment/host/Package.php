<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/** Package — what `wex-deploy.php` checked against the approved digest, held in memory. Nothing of it is read from its folder again. */
final class Package
{
    /** @param array<string, mixed> $manifest @param array<string, string> $files contents by path, each one named in the manifest */
    public function __construct(public readonly string $digest, public readonly array $manifest, private readonly array $files)
    {
    }

    public function text(string $path): string
    {
        return $this->files[$path] ?? throw new \RuntimeException("This package has no {$path}.");
    }

    /** The files of one of its folders, such as `shell`. @return array<string, string> contents by path in it */
    public function folder(string $name): array
    {
        $files = [];
        foreach ($this->files as $path => $contents) {
            if (str_starts_with($path, "{$name}/")) {
                $files[substr($path, strlen($name) + 1)] = $contents;
            }
        }

        return $files;
    }

    /** @return array<string, string> digest by path. A link, which could lead elsewhere, is refused */
    public static function filesIn(string $folder): array
    {
        $files = [];
        $items = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($folder, \FilesystemIterator::SKIP_DOTS));
        foreach ($items as $item) {
            $contents = $item->isLink() ? false : file_get_contents($item->getPathname());
            if ($contents === false) {
                throw new \RuntimeException("{$folder} has a link in it, or a file that could not be read.");
            }
            $files[str_replace('\\', '/', substr($item->getPathname(), strlen($folder) + 1))] = self::digest($contents);
        }

        return $files;
    }

    /** @param array<string, string> $one @param array<string, string> $other */
    public static function isSame(array $one, array $other): bool
    {
        ksort($one);
        ksort($other);

        return $one === $other;
    }

    public static function digest(string $contents): string
    {
        return 'sha384-' . base64_encode(hash('sha384', $contents, true));
    }
}
