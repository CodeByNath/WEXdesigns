<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * KitChoice — which kit was chosen for this website, or that none was (ADR 0052). The package says it, apart from what it holds, so that a kit never
 * comes along unsaid. One that is for a single website is refused on any other, whoever allowed the order. It is asked before anything is changed, and never
 * for going back.
 */
final class KitChoice
{
    /** Why this package's kit may not come to this website, or null. @param array{installation: string} $target */
    public static function whyNot(Package $package, array $target): ?string
    {
        $manifest = $package->manifest;
        $choice   = $manifest['selection'] ?? null;
        if (!is_array($choice) || !array_key_exists('kit', $choice) || !array_key_exists('installation', $choice)) {
            return 'This package does not say which kit was chosen for the website, or that none was.';
        }
        $kit   = $manifest['kit'] ?? null;
        $named = $kit === null ? [] : [...array_column($kit['parts'], 'path'), $kit['foundation']['path'], ...array_column($kit['files'], 'path')];
        $there = array_filter(array_keys($manifest['files']), static fn(string $path): bool => str_starts_with($path, 'kit/'));
        if ($choice['kit'] !== ($kit === null ? null : ['id' => $kit['id'], 'version' => $kit['version']]) || array_diff($there, $named) !== [] || array_diff($named, $there) !== []) {
            return 'The kit in this package is not the one that was chosen.';
        }
        if ($choice['installation'] === null) {
            return null;
        }

        return $kit !== null && $choice['installation'] === $target['installation'] ? null : 'The kit in this package was approved for another website.';
    }
}
