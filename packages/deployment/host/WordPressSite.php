<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * WordPressSite — the part of a deployment that is the same on every WordPress: which website this is, its themes, and the note of what was
 * deployed. It changes the theme in use, one folder of its own beside the other themes, and one option. Nothing else; `MediaPlace` has the media library, `KitRecord` which kit came.
 */
final class WordPressSite
{
    private const NOTE = 'wex_deployment';
    private const LOCK = 'wex_deployment';
    /** What WordPress writes when it is installed: type and address. */
    private const FIRST = ['post hello-world', 'page sample-page', 'page privacy-policy'];
    /** Seconds between the first account and the first content, at most. */
    private const INSTALLING = 300;

    /** @return array{installation: string, address: string, environment: string} */
    public function target(): array
    {
        global $wpdb;
        $address = untrailingslashit(home_url());

        return [
            // Another address, folder, database or server is another website, also for a copy of this one.
            'installation' => substr(hash('sha256', implode('|', [$address, ABSPATH, DB_HOST, DB_NAME, $wpdb->prefix])), 0, 32),
            'address'      => $address,
            'environment'  => wp_get_environment_type(),
        ];
    }

    /** Whether the public is there, as far as is known: what is not said to be for trying out is live. */
    public function isLive(): bool
    {
        return !in_array(wp_get_environment_type(), ['local', 'development', 'staging'], true);
    }

    /** @return array{php: string, wordpress: string} */
    public function versions(): array
    {
        // The first of a line is called 7.2, and PHP takes 7.2 for earlier than 7.2.0.
        $wordpress = preg_replace('/^\d+\.\d+\z/', '$0.0', (string) get_bloginfo('version'));

        return ['php' => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION . '.' . PHP_RELEASE_VERSION, 'wordpress' => $wordpress];
    }

    /** Why the work cannot be done here at all, or null. */
    public function whyNot(): ?string
    {
        return is_multisite() ? 'This is one of several websites in one WordPress, which is not supported yet.' : null;
    }

    /**
     * Why this is not a new WordPress, or null. Every sign has to say that it is as WordPress made it; what cannot be read or is not known is a
     * reason too, and the website is then connected instead. A WordPress installed in another language than English is one of those.
     */
    public function whyNotNew(Host $host): ?string
    {
        global $wpdb;
        $theme = $this->theme();
        // WordPress itself keeps these two there when the theme was changed and changed back.
        $changes = array_diff_key((array) get_theme_mods(), ['custom_css_post_id' => 0, 'sidebars_widgets' => 0]);
        if ($theme !== $this->ownTheme() || array_filter($changes) !== []) {
            return "its theme, {$theme}, is not the one that WordPress comes with, or was changed";
        }
        // WordPress clears this by itself at the first thing that someone publishes.
        if ((string) get_option('fresh_site') !== '1' || get_option('show_on_front') !== 'posts') {
            return 'it was worked on';
        }
        $users = $wpdb->get_col("SELECT user_registered FROM {$wpdb->users} LIMIT 2");
        if (count((array) $users) !== 1) {
            return 'it has more than one account, or its accounts could not be read';
        }
        $installed = (int) strtotime("{$users[0]} UTC");
        $isOfThen  = static fn(string $date): bool => $installed > 0 && abs((int) strtotime("{$date} UTC") - $installed) <= self::INSTALLING;

        $posts = $wpdb->get_results("SELECT post_type, post_name, post_content, post_date_gmt, post_modified_gmt FROM {$wpdb->posts} WHERE post_status <> 'auto-draft' AND post_type <> 'oembed_cache' LIMIT 20", ARRAY_A);
        if (!is_array($posts) || $wpdb->last_error !== '') {
            return 'its posts could not be read';
        }
        foreach ($posts as $post) {
            $isMade = match ($post['post_type']) {
                // What WordPress makes by itself when a page is shown or its editor is opened.
                'wp_navigation'    => trim($post['post_content']) === '<!-- wp:page-list /-->',
                'wp_global_styles' => array_intersect_key((array) json_decode($post['post_content'], true), ['styles' => 0, 'settings' => 0]) === [],
                default            => in_array("{$post['post_type']} {$post['post_name']}", self::FIRST, true)
                    && $post['post_date_gmt'] === $post['post_modified_gmt'] && $isOfThen($post['post_date_gmt']),
            };
            if (!$isMade) {
                return "it has content of its own ({$post['post_type']})";
            }
        }
        $comments = $wpdb->get_col("SELECT comment_date_gmt FROM {$wpdb->comments} LIMIT 2");
        if (count((array) $comments) > 1 || ($comments !== [] && !$isOfThen((string) $comments[0]))) {
            return 'it has comments';
        }
        if ((int) $wpdb->get_var("SELECT COUNT(*) FROM {$wpdb->term_taxonomy} WHERE taxonomy <> 'wp_theme'") !== 1) {
            return 'it has categories, menus or tags';
        }
        $others = array_diff((array) get_option('active_plugins', []), [$this->pluginOf($host)]);
        if ($others !== []) {
            return 'another plugin is in use (' . implode(', ', $others) . ')';
        }
        // Of a plugin that was here before, for one. The host names its own, and answers for what is in them.
        $tables = $wpdb->get_col($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($wpdb->prefix) . '%'));
        $known  = array_merge(array_values($wpdb->tables('all')), (array) apply_filters('wex_deployment_host_tables', []));
        $more   = array_diff((array) $tables, $known);
        if ($tables === [] || $more !== []) {
            return $tables === [] ? 'its tables could not be read' : 'its database has tables that are not known (' . implode(', ', $more) . ')';
        }

        return null;
    }

    /** The plugin that the host is a part of, as WordPress names it, or an empty text. */
    private function pluginOf(Host $host): string
    {
        $folder = strtok(plugin_basename((string) (new \ReflectionObject($host))->getFileName()), '/');
        foreach ((array) get_option('active_plugins', []) as $plugin) {
            if (strtok($plugin, '/') === $folder) {
                return $plugin;
            }
        }

        return '';
    }

    /** The theme that WordPress comes with, when it is there, or null. */
    public function ownTheme(): ?string
    {
        $own = \WP_Theme::get_core_default_theme();

        return $own === false ? null : $own->get_stylesheet();
    }

    /** The folder of the theme in use. */
    public function theme(): string
    {
        return (string) get_stylesheet();
    }

    public function hasTheme(string $folder): bool
    {
        return wp_get_theme($folder)->exists();
    }

    /**
     * Puts the files in a folder of their own, all at once. One that is there with the same files is left as it is; with others it is refused.
     *
     * @param array<string, string> $files contents by path
     */
    public function placeTheme(string $folder, array $files): void
    {
        $this->placeFolder(get_theme_root(), $folder, $files, 'shell');
        wp_clean_themes_cache();
    }

    /** As `placeTheme()`, in any folder of the website. @param array<string, string> $files contents by name @param string $what in the package it is */
    public function placeFolder(string $root, string $folder, array $files, string $what): void
    {
        $place = "{$root}/{$folder}";
        if (file_exists($place)) {
            if (!Package::isSame(Package::filesIn($place), array_map([Package::class, 'digest'], $files))) {
                throw new \RuntimeException("The folder {$folder} is there already with other files. Nothing was written over it.");
            }

            return;
        }
        if (!wp_is_file_mod_allowed('wex_deployment')) {
            throw new \RuntimeException("This website does not let its files be changed. Put the package's {$what} folder at {$place} the way its files are deployed, then run this again.");
        }
        // Neither WordPress nor the media library sees a folder that begins with a full stop.
        $making = "{$root}/.{$folder}-" . bin2hex(random_bytes(6));
        try {
            foreach ($files as $path => $contents) {
                if (!wp_mkdir_p(dirname("{$making}/{$path}")) || file_put_contents("{$making}/{$path}", $contents) !== strlen($contents)) {
                    throw new \RuntimeException("The {$what} could not be written to {$root}.");
                }
            }
            if (!rename($making, $place)) {
                throw new \RuntimeException("The {$what} could not be put in {$place}.");
            }
        } catch (\Throwable $problem) {
            foreach (array_keys($files) as $path) {
                is_file("{$making}/{$path}") && unlink("{$making}/{$path}");
            }
            // Only an empty folder goes; neither the shell nor the media library has folders within it.
            is_dir($making) && rmdir($making);
            throw $problem;
        }
    }

    public function useTheme(string $folder): void
    {
        if (!$this->hasTheme($folder)) {
            throw new \RuntimeException("The theme {$folder} is not there.");
        }
        switch_theme($folder);
        if ($this->theme() !== $folder) {
            throw new \RuntimeException("WordPress did not change to the theme {$folder}.");
        }
    }

    /** The note as another run may have left it since. @return array<string, mixed> */
    public function noteNow(): array
    {
        foreach (['alloptions', 'notoptions', self::NOTE] as $name) {
            wp_cache_delete($name, 'options');
        }

        return $this->note();
    }

    /** What was deployed. @return array<string, mixed> */
    public function note(): array
    {
        $note = json_decode((string) get_option(self::NOTE, ''), true);

        return is_array($note) ? $note : [];
    }

    /** @param array<string, mixed> $note */
    public function write(array $note): void
    {
        $text = (string) wp_json_encode($note);
        update_option(self::NOTE, $text, false);
        if (get_option(self::NOTE) !== $text) {
            throw new \RuntimeException('The website could not note what is being deployed.');
        }
    }

    /** Only one deployment at a time. The database lets go by itself when this process ends, however it ends. @param int $wait seconds for another to finish */
    public function alone(callable $work, int $wait = 0): mixed
    {
        global $wpdb;
        $name = self::LOCK . '_' . substr($this->target()['installation'], 0, 16);
        if ((string) $wpdb->get_var($wpdb->prepare("SELECT GET_LOCK(%s, {$wait})", $name)) !== '1') {
            throw new \RuntimeException('Another deployment is running on this website.');
        }
        try {
            // What was read before the lock may be from before another run.
            $this->noteNow();

            return $work();
        } finally {
            $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $name));
        }
    }
}
