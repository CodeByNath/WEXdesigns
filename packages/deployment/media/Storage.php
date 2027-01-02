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
    private const PRIVATE = 'wex-media-private';
    private const CHECKED = 'wex_media_is_private';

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

        return new self($space, self::root() . "/{$space}", "{$uploads['basedir']}/wex-media/{$space}", "{$uploads['baseurl']}/wex-media/{$space}");
    }

    /** Makes it, or whatever is missing of its folders. */
    public static function makeForWebsite(): self
    {
        if (get_option(self::OPTION, '') === '') {
            update_option(self::OPTION, self::id('ms'), false);
        }
        $storage = self::ofWebsite() ?? throw new \RuntimeException('The website could not note its media library.');
        self::make($storage->space, $storage->private, $storage->public);
        // In the one above too, which has the folder of this one.
        self::guard(self::root());

        return $storage;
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

    /** Why files would not be safe in the private folder, or null. It is tried out, as a server may not do what `.htaccess` says. */
    public function whyNotPrivate(): ?string
    {
        foreach ([$this->private, "{$this->private}/files", "{$this->private}/uploads", $this->public] as $folder) {
            if (!is_dir($folder) || !is_writable($folder)) {
                return 'The website may not write to the folders of its media library.';
            }
        }
        $address = match (true) {
            self::isIn($this->private, WP_CONTENT_DIR) => content_url(substr($this->private, strlen(WP_CONTENT_DIR))),
            self::isIn($this->private, rtrim(ABSPATH, '/')) => site_url(substr($this->private, strlen(rtrim(ABSPATH, '/')))),
            default => null,
        };
        if ($address === null || get_transient(self::CHECKED) === $address) {
            return null;
        }
        $help = 'Ask who manages the server to set WEX_MEDIA_PRIVATE to a folder outside the website, and to move the media library there.';
        $word = bin2hex(random_bytes(16));
        if (file_put_contents("{$this->private}/probe.txt", $word) === false) {
            return 'The folder for private files cannot be written to.';
        }
        $answer = wp_remote_get("{$address}/probe.txt?{$word}", ['timeout' => 10, 'redirection' => 3, 'sslverify' => false]);
        unlink("{$this->private}/probe.txt");
        if (is_wp_error($answer)) {
            return "It could not be checked that private files are safe here. {$help}";
        }
        if (str_contains(wp_remote_retrieve_body($answer), $word)) {
            return "This server gives private files to anyone. {$help}";
        }
        set_transient(self::CHECKED, $address, DAY_IN_SECONDS);

        return null;
    }

    private static function root(): string
    {
        return defined('WEX_MEDIA_PRIVATE') ? rtrim((string) constant('WEX_MEDIA_PRIVATE'), '/') : WP_CONTENT_DIR . '/' . self::PRIVATE;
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
