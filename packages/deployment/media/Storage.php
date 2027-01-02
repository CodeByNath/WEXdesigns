<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Storage — the folders of one business's library, made once (ADR 0067). The installer uses this file alone, before the rest is in place. It only makes
 * what is not there: nothing in it is ever emptied, written over or deleted.
 *
 * The private folder is the whole library: `registry.json`, `files/` and `uploads/`. The public folder has copies, which can be made again from it.
 */
final class Storage
{
    public const SCHEMA = 'wex-media-registry@1';
    /** Names the library of one business for good. It is in the registry and, apart from it, in this option. */
    public const SPACE   = '/^ms-[a-z2-7]{16}\z/';
    private const OPTION = 'wex_media_space';
    private const SYMBOLS = 'abcdefghijklmnopqrstuvwxyz234567';
    /** Noted once its first registry was there: from then on a missing one is a loss, and never begun again. */
    private const MADE    = 'wex_media_made';
    private const PRIVATE = 'wex-media-private';
    /** What folders that a web server gives out are often called, and what is often in them. */
    private const WEB_NAMES = ['public_html', 'htdocs', 'httpdocs', 'html', 'www', 'web', 'webroot', 'wwwroot', 'public', 'public_ftp', 'site', 'sites'];
    private const WEB_FILES = ['.htaccess', 'index.php', 'index.html', 'index.htm', 'wp-load.php', 'wp-config.php', 'web.config'];

    private function __construct(public readonly string $space, public readonly string $private, public readonly string $public, public readonly string $address)
    {
    }

    /** An id is made once, and never from a name, a folder or a path: the same form as the ids in a template (ADR 0047). */
    public static function id(string $prefix): string
    {
        $id = "{$prefix}-";
        foreach (str_split(random_bytes(16)) as $byte) {
            $id .= self::SYMBOLS[ord($byte) % 32];
        }

        return $id;
    }

    /** The one of this WordPress website, or null when it was not made yet. */
    public static function ofWebsite(): ?self
    {
        $space = (string) get_option(self::OPTION, '');
        if ($space === '') {
            return null;
        }
        if (preg_match(self::SPACE, $space) !== 1) {
            throw new \RuntimeException('What this website noted about its media library is damaged. Nothing was changed.');
        }
        $uploads = wp_upload_dir(null, false);

        return new self($space, (self::place()[0] ?? throw new \RuntimeException((string) self::whyClosed())) . "/{$space}", "{$uploads['basedir']}/wex-media/{$space}", "{$uploads['baseurl']}/wex-media/{$space}");
    }

    /** Makes it, or whatever is missing of its folders. Only where `whyClosed()` has nothing to say. */
    public static function makeForWebsite(): self
    {
        self::name();
        $storage = self::ofWebsite() ?? throw new \RuntimeException('The website could not note its media library.');
        if (get_option(self::MADE, '') === $storage->space && !is_file("{$storage->private}/registry.json")) {
            throw new \RuntimeException("The media library of this website is not in {$storage->private}, or its registry is gone. Put it back from where it was, from a backup, or from registry.previous.json beside it. Nothing was changed.");
        }
        self::make($storage->space, $storage->private, $storage->public);
        // In the one above too, which has the folder of this one.
        self::guard(dirname($storage->private));
        get_option(self::MADE, '') === $storage->space || update_option(self::MADE, $storage->space, false);

        return $storage;
    }

    /** Its name for good, also where it has no safe place yet. */
    public static function name(): void
    {
        if (get_option(self::OPTION, '') === '') {
            update_option(self::OPTION, self::id('ms'), false);
        }
    }

    public static function make(string $space, string $private, string $public): void
    {
        foreach ([$private, "{$private}/files", "{$private}/uploads"] as $folder) {
            self::folder($folder, 0750);
        }
        self::folder($public, 0755);
        self::guard($private);
        self::first("{$public}/index.html", '');
        if (is_file("{$private}/registry.json")) {
            return;
        }
        if (is_file("{$private}/registry.previous.json") || (glob("{$private}/files/*") ?: []) !== []) {
            throw new \RuntimeException("The media library in {$private} has files but its registry is gone. Put registry.json back from a backup, or from registry.previous.json beside it. Nothing was changed.");
        }
        self::first("{$private}/registry.json", json_encode(['schema' => self::SCHEMA, 'space' => $space, 'folders' => (object) [], 'assets' => (object) []], JSON_THROW_ON_ERROR));
    }

    /**
     * Why the library may not be opened, or null. Private files are only ever kept outside everything that the web server gives out: a rule such as
     * `.htaccess` may stop working with any change of the server, and nobody would notice. Nothing of this is remembered, so a changed
     * website is noticed with the next request.
     */
    public static function whyClosed(): ?string
    {
        // PHP remembers for two minutes where a link leads.
        clearstatcache(true);
        [$root, $why] = self::place();
        if ($root === null) {
            return "{$why} Ask who manages the server to set WEX_MEDIA_PRIVATE to a folder that no website gives out and that this website may write to.";
        }
        $space = (string) get_option(self::OPTION, '');
        // Where they were before a place outside was asked for: not begun again somewhere else, and not left there without a word.
        if ($space !== '' && is_file(WP_CONTENT_DIR . '/' . self::PRIVATE . "/{$space}/registry.json")) {
            return 'Its private files are in wp-content, which the website gives out. Ask who manages the server to move that folder to ' . "{$root}/{$space}.";
        }
        // A link would lead somewhere that was not looked at.
        foreach ($space === '' ? [$root] : [$root, "{$root}/{$space}", "{$root}/{$space}/files", "{$root}/{$space}/uploads"] as $folder) {
            if (is_link($folder)) {
                return 'A folder of the media library is a link to another place.';
            }
            if (file_exists($folder) && (!is_dir($folder) || !is_writable($folder))) {
                return 'The website may not write to the folders of its media library.';
            }
        }

        return null;
    }

    /** @return array{0: string|null, 1: string} the folder for all private files, as it really is on the server, or why there is none */
    private static function place(): array
    {
        $isChosen = defined('WEX_MEDIA_PRIVATE');
        $top      = self::top();
        if (!$isChosen && $top === null) {
            return [null, 'It cannot be told which folder of this server the website gives out.'];
        }
        $root = self::real($isChosen ? (string) constant('WEX_MEDIA_PRIVATE') : dirname((string) $top) . '/' . self::PRIVATE);
        if ($root === null) {
            return [null, 'There is no folder outside the website that it may use.'];
        }
        foreach ([ABSPATH, WP_CONTENT_DIR, wp_upload_dir(null, false)['basedir'], $top, $_SERVER['DOCUMENT_ROOT'] ?? null] as $open) {
            if ($open === null || $open === '') {
                continue;
            }
            $open = self::real((string) $open);
            if ($open === null || self::isIn($root, $open) || self::isIn($open, $root)) {
                return [null, 'The folder for private files is not outside of what this website gives out.'];
            }
        }
        for ($above = dirname($root); ; $above = dirname($above)) {
            foreach (self::WEB_FILES as $file) {
                if (file_exists(rtrim($above, '/') . "/{$file}")) {
                    return [null, 'The folder for private files is in one that looks like a website.'];
                }
            }
            // Chosen by a person it may be called what it likes.
            if (!$isChosen && in_array(strtolower(basename($above)), self::WEB_NAMES, true)) {
                return [null, 'The folder above this website looks like one that is given out too.'];
            }
            if ($above === dirname($above)) {
                break;
            }
        }
        $there = $root;
        while (!file_exists($there)) {
            $there = dirname($there);
        }

        return is_dir($there) && is_writable($there) ? [$root, ''] : [null, 'The website may not write outside its own folder.'];
    }

    /** What the web server gives out at the address's root, or null: WordPress may be in a folder of it. */
    private static function top(): ?string
    {
        $top  = self::real(ABSPATH);
        $path = trim((string) parse_url(site_url(), PHP_URL_PATH), '/');
        if ($top === null || $path === '') {
            return $top;
        }

        return str_ends_with($top, "/{$path}") ? substr($top, 0, -strlen("/{$path}")) : null;
    }

    /** As it is on the server, with no link and no `..` in it, also when the end of it is not there yet. Null when that cannot be told. */
    private static function real(string $path): ?string
    {
        if (!str_starts_with($path, '/') || preg_match('~(?:^|/)\.\.?(?:/|\z)~', $path) === 1) {
            return null;
        }
        $end  = '';
        $path = rtrim($path, '/');
        while (($real = realpath($path === '' ? '/' : $path)) === false) {
            // A link to nowhere, or a folder that may not be looked at.
            if ($path === '' || is_link($path)) {
                return null;
            }
            $end  = '/' . basename($path) . $end;
            $path = rtrim(dirname($path), '/');
        }

        return ($real === '/' ? '' : $real) . $end ?: '/';
    }

    private static function isIn(string $path, string $folder): bool
    {
        return str_starts_with("{$path}/", "{$folder}/");
    }

    private static function folder(string $folder, int $mode): void
    {
        if (!is_dir($folder) && !mkdir($folder, $mode, true) && !is_dir($folder)) {
            throw new \RuntimeException("The folder {$folder} of the media library could not be made.");
        }
        if (!is_writable($folder)) {
            throw new \RuntimeException("The folder {$folder} of the media library cannot be written to.");
        }
    }

    private static function guard(string $folder): void
    {
        self::first("{$folder}/.htaccess", "Require all denied\n");
        self::first("{$folder}/index.php", "<?php\n");
    }

    /** Never over one that is there. */
    private static function first(string $file, string $contents): void
    {
        if (is_file($file)) {
            return;
        }
        $making = "{$file}." . bin2hex(random_bytes(6));
        if (file_put_contents($making, $contents) !== strlen($contents) || !rename($making, $file)) {
            throw new \RuntimeException("{$file} of the media library could not be written.");
        }
    }
}
