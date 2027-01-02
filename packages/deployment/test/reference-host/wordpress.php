<?php
/**
 * A stand-in for the few WordPress functions that the WEX Shell and the installer call, over one folder (WEX_TEST_SITE). For tests only. It is
 * not WordPress: what WordPress itself does with them is not shown here.
 */
define('ABSPATH', getenv('WEX_TEST_SITE') . '/');
define('DB_HOST', 'localhost');
define('DB_NAME', 'reference');
define('ARRAY_A', 'ARRAY_A');
define('DAY_IN_SECONDS', 86400);
define('WP_CONTENT_DIR', ABSPATH . 'wp-content');
define('WPMU_PLUGIN_DIR', WP_CONTENT_DIR . '/mu-plugins');
if (getenv('WEX_TEST_PRIVATE')) {
    define('WEX_MEDIA_PRIVATE', getenv('WEX_TEST_PRIVATE'));
}

final class WP_Error
{
    public function __construct(private string $words)
    {
    }

    public function get_error_message(): string
    {
        return $this->words;
    }
}

final class WP_Theme
{
    /** WordPress 7.2's own theme, which is not called Twenty something. */
    public static function get_core_default_theme(): self|false
    {
        foreach (['ipsum', 'twentytwentyfive'] as $name) {
            if (wp_get_theme($name)->exists()) {
                return new self($name);
            }
        }

        return false;
    }

    public function __construct(private string $name)
    {
    }

    public function get_stylesheet(): string
    {
        return $this->name;
    }
}

$wpdb = new class {
    public string $prefix = 'wp_';
    public string $posts = 'wp_posts';
    public string $users = 'wp_users';
    public string $comments = 'wp_comments';
    public string $term_taxonomy = 'wp_term_taxonomy';
    public string $last_error = '';
    /** @var resource|null */
    private $lock = null;

    public function prepare(string $query, string $value): string
    {
        return str_replace('%s', "'{$value}'", $query);
    }

    public function get_var(string $query): ?string
    {
        if (str_contains($query, 'GET_LOCK')) {
            $this->lock = fopen(ABSPATH . 'lock', 'c');

            // As the database does: for so many seconds.
            for ($wait = (int) substr($query, strrpos($query, ',') + 1); !flock($this->lock, LOCK_EX | LOCK_NB); $wait--) {
                if ($wait <= 0) {
                    return '0';
                }
                sleep(1);
            }

            return '1';
        }
        if (str_contains($query, 'RELEASE_LOCK')) {
            fclose($this->lock);

            return '1';
        }

        return (string) get_option('test_terms', 1);
    }

    public function get_col(string $query): array
    {
        return match (true) {
            str_contains($query, 'wp_users')    => get_option('test_users', ['2027-01-01 00:00:00']),
            str_contains($query, 'wp_comments') => get_option('test_comments', ['2027-01-01 00:00:02']),
            default                             => array_merge(['wp_posts', 'wp_users'], get_option('test_tables', [])),
        };
    }

    /** As a new WordPress has them, and what a test adds. */
    public function get_results(string $query, string $as): ?array
    {
        $row = static fn(array $post): array => $post + ['post_type' => 'page', 'post_name' => '', 'post_content' => '', 'post_date_gmt' => '2027-01-01 00:00:02', 'post_modified_gmt' => '2027-01-01 00:00:02'];
        $own = [['post_type' => 'post', 'post_name' => 'hello-world'], ['post_name' => 'sample-page'], ['post_name' => 'privacy-policy']];

        return array_map($row, array_merge(get_option('test_first_posts', $own), get_option('test_posts', [])));
    }

    public function esc_like(string $text): string { return $text; }
    public function tables(string $which): array { return ['wp_posts', 'wp_users']; }
};

function test_options(?array $more = null): array
{
    $file = ABSPATH . 'options.json';
    if ($more !== null) {
        // One at a time and whole, as a database does.
        $lock = fopen(ABSPATH . 'options.lock', 'c');
        flock($lock, LOCK_EX);
        file_put_contents("{$file}.making", json_encode($more + test_options()));
        rename("{$file}.making", $file);
        fclose($lock);
    }

    return is_file($file) ? json_decode(file_get_contents($file), true) : [];
}
function get_option(string $name, mixed $without = false): mixed
{
    return test_options()[$name] ?? ['fresh_site' => '1', 'show_on_front' => 'posts'][$name] ?? $without;
}
function update_option(string $name, mixed $value, ?bool $autoload = null): bool
{
    test_options([$name => $value]);

    return true;
}

function wp_cache_delete(string $name, string $group): bool { return true; }
function get_theme_mods(): array { return get_option('test_mods', []); }
function plugin_basename(string $file): string { return basename(dirname($file)) . '/' . basename($file); }

$test_hooks = [];
function add_filter(string $name, callable $does, int $priority = 10): bool
{
    global $test_hooks;
    $test_hooks[$name][$priority][] = $does;
    ksort($test_hooks[$name]);

    return true;
}
function add_action(string $name, callable $does, int $priority = 10): bool
{
    return add_filter($name, $does, $priority);
}
function apply_filters(string $name, mixed $value, mixed ...$more): mixed
{
    global $test_hooks;
    foreach (array_merge(...($test_hooks[$name] ?? [])) as $does) {
        $value = $does($value, ...$more);
    }

    return $value;
}
function do_action(string $name): void
{
    global $test_hooks;
    foreach (array_merge(...($test_hooks[$name] ?? [])) as $does) {
        $does();
    }
}

function site_url(string $path = ''): string { return home_url($path); }
function content_url(string $path = ''): string { return home_url("/wp-content/{$path}"); }
function wp_upload_dir(?string $time, bool $make): array { return ['basedir' => WP_CONTENT_DIR . '/uploads', 'baseurl' => home_url('/wp-content/uploads')]; }
function wp_salt(string $which): string { return 'the secret of this website ' . getenv('WEX_TEST_SITE'); }
function wp_unslash(array $values): array { return array_map('stripslashes', $values); }
function get_transient(string $name): mixed { return get_option("_transient_{$name}"); }
function set_transient(string $name, mixed $value, int $seconds): bool { return update_option("_transient_{$name}", $value); }
function home_url(string $path = ''): string { return getenv('WEX_TEST_ADDRESS') . $path; }
function untrailingslashit(string $text): string { return rtrim($text, '/'); }
function add_query_arg(string $name, string $value, string $address): string { return "{$address}?{$name}={$value}"; }
function wp_get_environment_type(): string { return getenv('WEX_TEST_ENVIRONMENT') ?: 'production'; }
function is_multisite(): bool { return false; }
function get_bloginfo(string $what): string { return ['version' => getenv('WEX_TEST_WORDPRESS') ?: '6.8', 'name' => 'Blue & <Deep>', 'charset' => 'UTF-8'][$what]; }
function bloginfo(string $what): void { echo esc_html(get_bloginfo($what)); }
function esc_html(string $text): string { return htmlspecialchars($text, ENT_QUOTES); }
function wp_json_encode(mixed $value): string { return json_encode($value); }
function wp_mkdir_p(string $folder): bool { return is_dir($folder) || mkdir($folder, 0777, true); }
function wp_is_file_mod_allowed(string $for): bool { return getenv('WEX_TEST_FILES') !== 'fixed'; }
function wp_clean_themes_cache(): void {}
function get_theme_root(): string { return ABSPATH . 'themes'; }
function get_stylesheet(): string { return get_option('stylesheet', 'twentytwentyfive'); }
function get_template_directory(): string { return get_theme_root() . '/' . get_stylesheet(); }
function switch_theme(string $folder): void { update_option('stylesheet', $folder); }
function wp_get_theme(string $folder): object
{
    return new class($folder) {
        public function __construct(private string $folder) {}
        public function exists(): bool { return is_file(get_theme_root() . "/{$this->folder}/style.css"); }
    };
}

$test_support = [];
function add_theme_support(string $name, mixed ...$more): void { $GLOBALS['test_support'][$name] = $more ?: true; }
function get_theme_support(string $name): mixed { return $GLOBALS['test_support'][$name] ?? false; }
function wp_robots_no_robots(array $robots): array { return ['noindex' => true] + $robots; }
function language_attributes(): void { echo 'lang="en-AU"'; }
function body_class(): void { echo 'class="home"'; }
function wp_body_open(): void { do_action('wp_body_open'); }
function wp_footer(): void { do_action('wp_footer'); }
function wp_head(): void
{
    if (get_theme_support('title-tag')) {
        echo '<title>', esc_html(get_bloginfo('name')), "</title>\n";
    }
    echo '<meta name="robots" content="', implode(', ', array_keys(apply_filters('wp_robots', []))), "\">\n";
    do_action('wp_head');
}

function is_wp_error(mixed $answer): bool { return $answer instanceof WP_Error; }
function wp_remote_get(string $address, array $how): array|WP_Error
{
    if (getenv('WEX_TEST_OFFLINE')) {
        return new WP_Error('no connection');
    }
    $from = @fopen($address, 'r', false, stream_context_create(['http' => ['ignore_errors' => true, 'follow_location' => 0, 'timeout' => $how['timeout']]]));
    if ($from === false) {
        return new WP_Error('no answer');
    }
    $body  = stream_get_contents($from);
    $lines = stream_get_meta_data($from)['wrapper_data'];
    preg_match('/ (\d{3})/', $lines[0], $status);

    return ['status' => (int) $status[1], 'body' => $body, 'lines' => $lines];
}
function wp_remote_retrieve_response_code(array $answer): int { return $answer['status']; }
function wp_remote_retrieve_body(array $answer): string { return $answer['body']; }
function wp_remote_retrieve_header(array $answer, string $name): string
{
    foreach ($answer['lines'] as $line) {
        if (stripos($line, "{$name}:") === 0) {
            return trim(substr($line, strlen($name) + 1));
        }
    }

    return '';
}
