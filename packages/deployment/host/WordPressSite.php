<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * WordPressSite — the part of a deployment that is the same on every WordPress: which website this is, its themes, and the note of what was
 * deployed. It changes the theme in use, one folder of its own beside the other themes, and one option. Nothing else.
 */
final class WordPressSite
{
    private const NOTE = 'wex_deployment';
    private const LOCK = 'wex_deployment';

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

    /** @return array{php: string, wordpress: string} */
    public function versions(): array
    {
        return ['php' => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION . '.' . PHP_RELEASE_VERSION, 'wordpress' => (string) get_bloginfo('version')];
    }

    /** Why the work cannot be done here at all, or null. */
    public function whyNot(): ?string
    {
        return is_multisite() ? 'This is one of several websites in one WordPress, which is not supported yet.' : null;
    }

    /** Why this is not a new WordPress, or null. */
    public function whyNotNew(): ?string
    {
        global $wpdb;
        $theme = $this->theme();
        // WordPress knows its own by name, the latest of them best: that one need not be called Twenty something.
        $own = \WP_Theme::get_core_default_theme();
        if (preg_match('/^twenty[a-z]+\z/', $theme) !== 1 && ($own === false || $own->get_stylesheet() !== $theme)) {
            return "its theme is {$theme}";
        }
        // WordPress itself makes the first three: a post, a page and a privacy page. Changed templates are kept in the same table.
        $made = $wpdb->get_var("SELECT COUNT(*) FROM {$wpdb->posts} WHERE ID > 3 AND post_type IN ('post', 'page', 'wp_template', 'wp_template_part') AND post_status <> 'auto-draft'");

        return (string) $made === '0' ? null : 'it has posts, pages or changed templates';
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
        $root  = get_theme_root();
        $place = "{$root}/{$folder}";
        if (file_exists($place)) {
            if (!Package::isSame(Package::filesIn($place), array_map([Package::class, 'digest'], $files))) {
                throw new \RuntimeException("The theme folder {$folder} is there already with other files. Nothing was written over it.");
            }

            return;
        }
        if (!wp_is_file_mod_allowed('wex_deployment')) {
            throw new \RuntimeException("This website does not let its files be changed. Put the package's shell folder there as {$folder} the way its files are deployed, then run this again.");
        }
        // WordPress does not see a theme whose folder begins with a full stop.
        $making = "{$root}/.{$folder}-" . bin2hex(random_bytes(6));
        try {
            foreach ($files as $path => $contents) {
                if (!wp_mkdir_p(dirname("{$making}/{$path}")) || file_put_contents("{$making}/{$path}", $contents) !== strlen($contents)) {
                    throw new \RuntimeException("The shell could not be written to {$root}.");
                }
            }
            if (!rename($making, $place)) {
                throw new \RuntimeException("The shell could not be put in {$place}.");
            }
        } catch (\Throwable $problem) {
            foreach (array_keys($files) as $path) {
                is_file("{$making}/{$path}") && unlink("{$making}/{$path}");
            }
            // Only an empty folder goes; the shell has no folders within it.
            is_dir($making) && rmdir($making);
            throw $problem;
        }
        wp_clean_themes_cache();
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

    /**
     * Asks for the home page as a visitor would.
     *
     * @return array{is: 'right'|'broken'|'unknown', because: string}
     */
    public function homePage(string $shellVersion): array
    {
        $answer = wp_remote_get(add_query_arg('wex-check', bin2hex(random_bytes(6)), home_url('/')), ['timeout' => 15]);
        if (is_wp_error($answer)) {
            return ['is' => 'unknown', 'because' => 'The website could not ask for its own home page: ' . $answer->get_error_message()];
        }
        $status = (int) wp_remote_retrieve_response_code($answer);
        $body   = (string) wp_remote_retrieve_body($answer);
        if ($status >= 500) {
            return ['is' => 'broken', 'because' => "The home page answers with error {$status}."];
        }
        if ($status === 200 && str_contains($body, "data-wex-shell=\"{$shellVersion}\"") && str_contains($body, '</html>')) {
            return ['is' => 'right', 'because' => 'The home page is drawn by the WEX Shell.'];
        }

        return ['is' => 'unknown', 'because' => "The home page answers {$status}, not seen to be drawn by this WEX Shell. A cache or a sign-in may be in front of it: look at it."];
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

    /** Only one deployment at a time. The database lets go by itself when this process ends, however it ends. */
    public function alone(callable $work): mixed
    {
        global $wpdb;
        $name = self::LOCK . '_' . substr($this->target()['installation'], 0, 16);
        if ((string) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 0)', $name)) !== '1') {
            throw new \RuntimeException('Another deployment is running on this website.');
        }
        try {
            return $work();
        } finally {
            $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $name));
        }
    }
}
