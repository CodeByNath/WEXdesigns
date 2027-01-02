<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Website — the library on a WordPress website. It uses nothing of WordPress's own Media Library and makes no posts. Two things only the host knows, and
 * without an answer both are a no:
 *
 * - `wex_media_access`: who asks, and what they may do: `['who' => 'an id of the person', 'may' => ['look', 'change', 'delete']]`.
 * - `wex_media_references`: where each of these ids is used: `['md-…' => ['Header', …], …]` with every id that was asked, and an empty list for none.
 */
final class Website
{
    public static function library(): Library
    {
        $storage = Storage::ofWebsite() ?? throw new Refused(503, 'This website has no media library yet.');

        return new Library(
            new Registry($storage->private, $storage->space),
            new LocalFiles($storage->private, $storage->public, $storage->address),
            new Uploads($storage->private),
            hash('sha256', 'wex-media|' . wp_salt('auth')),
            home_url('/?wex-media=file'),
            static function (array $ids): ?array {
                $uses = apply_filters('wex_media_references', null, $ids);

                return is_array($uses) ? $uses : null;
            },
            $storage->whyNotPrivate(...),
        );
    }

    /** Answers what the loader was asked. */
    public static function serve(string $path): void
    {
        try {
            $library = self::library();
        } catch (\Throwable $no) {
            error_log("WEX Media: {$no->getMessage()}");
            Api::say(503, ['error' => $no instanceof Refused ? $no->getMessage() : 'The media library could not be opened.']);

            return;
        }
        $address = (array) parse_url(home_url());
        $origin  = "{$address['scheme']}://{$address['host']}" . (isset($address['port']) ? ":{$address['port']}" : '');
        // WordPress puts a backslash before quotes in these.
        $query = wp_unslash($_GET);
        unset($query['wex-media']);
        (new Api($library, static fn(): ?Access => Access::of(apply_filters('wex_media_access', null)), $origin))->serve($path, $query);
    }
}
