<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/** Package — the folder this file came in, used only when every file in it is exactly what its manifest says. */
final class Package
{
    private const SCHEMA = 'wex-deployment@1';
    private const FILE   = 'manifest.json';

    public string $digest;
    /** @var array<string, mixed> */
    public array $manifest;
    private string $folder;

    public function __construct(string $folder)
    {
        $this->folder = rtrim($folder, '/');
        $text         = self::read("{$this->folder}/" . self::FILE);
        $manifest     = json_decode($text, true);
        $this->digest = self::digest($text);
        if (!is_array($manifest) || ($manifest['schema'] ?? null) !== self::SCHEMA || !is_array($manifest['files'] ?? null)) {
            throw new \RuntimeException('This package is not one that this installer knows.');
        }
        $this->manifest = $manifest;
        $there          = self::filesIn($this->folder);
        unset($there[self::FILE]);
        if (!self::isSame($there, $manifest['files'])) {
            throw new \RuntimeException('The files of this package are not what its manifest says. Get it again.');
        }
    }

    public function text(string $path): string
    {
        if (!isset($this->manifest['files'][$path])) {
            throw new \RuntimeException("This package has no {$path}.");
        }

        return self::read("{$this->folder}/{$path}");
    }

    /** The shell's files. @return array<string, string> contents by path */
    public function shell(): array
    {
        $files = [];
        foreach (array_keys($this->manifest['files']) as $path) {
            if (str_starts_with($path, 'shell/')) {
                $files[substr($path, 6)] = $this->text($path);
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
            if ($item->isLink()) {
                throw new \RuntimeException("{$folder} has a link in it.");
            }
            $files[str_replace('\\', '/', substr($item->getPathname(), strlen($folder) + 1))] = self::digest(self::read($item->getPathname()));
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

    private static function read(string $path): string
    {
        $contents = is_file($path) ? file_get_contents($path) : false;

        return $contents === false ? throw new \RuntimeException("{$path} could not be read.") : $contents;
    }
}
