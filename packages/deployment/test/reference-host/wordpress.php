<?php
/**
 * A stand-in for the few WordPress functions that the WEX Shell and the installer call, over one folder (WEX_TEST_SITE). For tests only. It is
 * not WordPress: what WordPress itself does with them is not shown here.
 */
define('ABSPATH', getenv('WEX_TEST_SITE') . '/');
define('DB_HOST', 'localhost');
define('DB_NAME', 'reference');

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
        return wp_get_theme('ipsum')->exists() ? new self() : false;
    }

    public function get_stylesheet(): string
    {
        return 'ipsum';
    }
}

$wpdb = new class {
    public string $prefix = 'wp_';
    public string $posts = 'wp_posts';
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

            return flock($this->lock, LOCK_EX | LOCK_NB) ? '1' : '0';
        }
        if (str_contains($query, 'RELEASE_LOCK')) {
            fclose($this->lock);

            return '1';
        }

        return (string) get_option('test_posts', '0');
    }
};

function test_options(?array $options = null): array
{
    $file = ABSPATH . 'options.json';
    if ($options !== null) {
        file_put_contents($file, json_encode($options));
    }

    return is_file($file) ? json_decode(file_get_contents($file), true) : [];
}
function get_option(string $name, mixed $without = false): mixed
{
    return test_options()[$name] ?? $without;
}
function update_option(string $name, mixed $value, ?bool $autoload = null): bool
{
    test_options([$name => $value] + test_options());

    return true;
}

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
function apply_filters(string $name, mixed $value): mixed
{
    global $test_hooks;
    foreach (array_merge(...($test_hooks[$name] ?? [])) as $does) {
        $value = $does($value);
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
    $body = @file_get_contents($address, false, stream_context_create(['http' => ['ignore_errors' => true, 'timeout' => $how['timeout']]]));
    if ($body === false) {
        return new WP_Error('no answer');
    }
    preg_match('/ (\d{3})/', http_get_last_response_headers()[0], $status);

    return ['status' => (int) $status[1], 'body' => $body];
}
function wp_remote_retrieve_response_code(array $answer): int { return $answer['status']; }
function wp_remote_retrieve_body(array $answer): string { return $answer['body']; }
