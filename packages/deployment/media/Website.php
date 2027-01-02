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
 * - `wex_media_references`: where each of these ids is used, from what is stored right now:
 *   `['contract' => 'wex-media-records@1', 'uses' => ['md-…' => [['place' => 'Header', 'published' => true], …], …]]`, with every id that was asked. The contract
 *   is the host's word that it stores every record that names a file through `Records`.
 */
final class Website
{
    public const RECORDS = 'wex-media-records@1';

    /** Opened only where its folder is safe, looked at each time: neither the registry nor any file is touched before. */
    public static function library(): Library
    {
        if (($why = Storage::whyClosed()) !== null) {
            throw new Refused(503, "The media library is closed. {$why}");
        }
        $storage = Storage::makeForWebsite();

        return new Library(
            new Registry($storage->private, $storage->space),
            new LocalFiles($storage->private, $storage->public, $storage->address),
            new Uploads($storage->private),
            hash('sha256', 'wex-media|' . wp_salt('auth')),
            home_url('/?wex-media=file'),
            static function (array $ids): ?array {
                $said = apply_filters('wex_media_references', null, $ids);

                return is_array($said) && ($said['contract'] ?? null) === self::RECORDS && is_array($said['uses'] ?? null) ? $said['uses'] : null;
            },
        );
    }

    /** For the host, whenever it stores something. */
    public static function records(): Records
    {
        return new Records(self::library(...));
    }

    /** Answers what the loader was asked. */
    public static function serve(string $path): void
    {
        try {
            // Who may not look does not hear how the server is set up.
            $access  = Access::of(apply_filters('wex_media_access', null)) ?? throw new Refused(401, 'Sign in to use the media library.');
            $library = self::library();
        } catch (Refused $no) {
            Api::say($no->status, ['error' => $no->getMessage()]);

            return;
        } catch (\Throwable $problem) {
            error_log("WEX Media: {$problem->getMessage()}");
            Api::say(503, ['error' => 'The media library could not be opened.']);

            return;
        }
        $address = (array) parse_url(home_url());
        $origin  = "{$address['scheme']}://{$address['host']}" . (isset($address['port']) ? ":{$address['port']}" : '');
        // WordPress puts a backslash before quotes in these.
        $query = wp_unslash($_GET);
        unset($query['wex-media']);
        (new Api($library, static fn(): ?Access => $access, $origin))->serve($path, $query);
    }
}
