<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * KitRecord — which kit came to this website, and every version of its parts as it came (ADR 0052). It is the business's own copy: kept here, it needs
 * nothing of WEX, and no later kit changes it. With it can be told later what WEX changed since and what the business did. It is no template in use: those are
 * stored by the host when the business saves one, and this never reads or changes them. Files are told by the media library (`from` of each).
 */
final class KitRecord
{
    public const NAME = 'wex_kits';
    private const SCHEMA = 'wex-kits-installed@1';

    /** Why it cannot be added to, or null. Asked before anything is changed. */
    public function whyNot(Package $package): ?string
    {
        if (!isset($package->manifest['kit']) || $this->read() !== null) {
            return null;
        }

        return 'The record of the kits that came before (the option ' . self::NAME . ') cannot be read. Put it back from a backup.';
    }

    /** Adds what is not there yet. What is there is never changed, so that the first of each part stays the one it began with. */
    public function keep(Package $package): void
    {
        $kit = $package->manifest['kit'] ?? null;
        if ($kit === null) {
            return;
        }
        $all = $now = $this->read() ?? throw new \RuntimeException((string) $this->whyNot($package));
        $own = $all['kits'][$kit['id']] ?? ['versions' => [], 'parts' => [], 'foundation' => []];
        $add = static fn(array $list, string $key, array $one): array => in_array($one[$key], array_column($list, $key), true) ? $list : [...$list, $one];

        $own['versions'] = $add($own['versions'], 'version', [
            'version' => $kit['version'], 'parts' => array_column($kit['parts'], 'digest', 'id'), 'foundation' => $kit['foundation']['digest'],
            'studio' => $package->manifest['studio']['releaseId'], 'package' => $package->digest, 'at' => gmdate('Y-m-d\TH:i:s\Z'),
        ]);
        foreach ($kit['parts'] as $part) {
            // As text: PHP would give an empty object back as a list, and the digest would not be right any more.
            $own['parts'][$part['id']] = $add($own['parts'][$part['id']] ?? [], 'digest', ['digest' => $part['digest'], 'kind' => $part['kind'], 'media' => $part['media'], 'template' => $package->text($part['path'])]);
        }
        $own['foundation'] = $add($own['foundation'], 'digest', ['digest' => $kit['foundation']['digest'], 'contents' => $package->text($kit['foundation']['path'])]);

        $all['kits'][$kit['id']] = $own;
        if ($all === $now) {
            return;
        }
        $text = (string) wp_json_encode($all);
        update_option(self::NAME, $text, false);
        if (get_option(self::NAME) !== $text) {
            throw new \RuntimeException('The website could not keep the record of its kit.');
        }
    }

    /** @return array{schema: string, kits: array<string, array<string, mixed>>}|null null when it is there and cannot be read */
    private function read(): ?array
    {
        $text = get_option(self::NAME, '');
        if ($text === '' || $text === null) {
            return ['schema' => self::SCHEMA, 'kits' => []];
        }
        $all = is_string($text) ? json_decode($text, true) : null;

        return ($all['schema'] ?? null) === self::SCHEMA && is_array($all['kits'] ?? null) ? $all : null;
    }
}
