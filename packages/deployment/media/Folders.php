<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/** Folders — the folders in a registry: only names for people, and never a place on the server. Each function gives back the registry as it is then. */
final class Folders
{
    private const MOST    = 1_000;
    private const DEEPEST = 8;

    /** @param array<string, mixed> $all @return list<array<string, mixed>> by name */
    public static function listed(array $all): array
    {
        $folders = array_values($all['folders']);
        usort($folders, static fn(array $one, array $other): int => strnatcasecmp($one['name'], $other['name']));

        return $folders;
    }

    /** @param array<string, mixed> $all */
    public static function find(array $all, mixed $folder): ?string
    {
        if ($folder === null) {
            return null;
        }

        return is_string($folder) && isset($all['folders'][$folder]) ? $folder : throw new Refused(404, 'This folder is no longer there.');
    }

    /** @param array<string, mixed> $all @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    public static function add(array $all, string $name, mixed $parent): array
    {
        if (count($all['folders']) >= self::MOST) {
            throw new Refused(409, 'There are too many folders.');
        }

        return self::put($all, ['id' => Storage::id('mf'), 'name' => $name, 'parent' => self::find($all, $parent)]);
    }

    /** @param array<string, mixed> $all @param array<string, mixed> $words `name`, `parent` or both @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    public static function change(array $all, string $id, array $words): array
    {
        $folder = $all['folders'][$id] ?? throw self::gone();
        $name   = array_key_exists('name', $words) ? Words::name($words['name']) : $folder['name'];
        $parent = array_key_exists('parent', $words) ? self::find($all, $words['parent']) : $folder['parent'];
        for ($above = $parent; $above !== null; $above = $all['folders'][$above]['parent']) {
            if ($above === $id) {
                throw new Refused(409, 'A folder cannot be moved into itself.');
            }
        }

        return self::put($all, ['name' => $name, 'parent' => $parent] + $folder);
    }

    /** Only an empty one, so that no file goes with it. @param array<string, mixed> $all @return array{0: array<string, mixed>, 1: null} */
    public static function delete(array $all, string $id): array
    {
        if (!isset($all['folders'][$id])) {
            throw self::gone();
        }
        $isIn = array_filter($all['assets'], static fn(array $asset): bool => $asset['folder'] === $id && $asset['binned'] === null) !== [];
        if ($isIn || in_array($id, array_column($all['folders'], 'parent'), true)) {
            throw new Refused(409, 'This folder is not empty. Move what is in it first.');
        }
        unset($all['folders'][$id]);

        return [$all, null];
    }

    /** @param array<string, mixed> $all @param array<string, mixed> $folder @return array{0: array<string, mixed>, 1: array<string, mixed>} */
    private static function put(array $all, array $folder): array
    {
        $all['folders'][$folder['id']] = $folder;
        foreach ($all['folders'] as $other) {
            if ($other['id'] !== $folder['id'] && $other['parent'] === $folder['parent'] && Words::small($other['name']) === Words::small($folder['name'])) {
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

    private static function gone(): Refused
    {
        return new Refused(404, 'This is no longer there.');
    }
}
