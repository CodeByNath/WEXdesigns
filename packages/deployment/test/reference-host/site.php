<?php
/** The website of the reference host, for PHP's own server: the theme in use, and the Header that the host has as published. */
require __DIR__ . '/wordpress.php';
// Files, as the web server in front of WordPress gives them out: not where a `.htaccess` above says no, if it is one that reads those.
$asked = realpath(ABSPATH . ltrim(rawurldecode((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)), '/'));
if ($asked !== false && is_file($asked) && str_starts_with($asked, realpath(WP_CONTENT_DIR) . '/')) {
    for ($above = dirname($asked); strlen($above) > strlen(realpath(ABSPATH)); $above = dirname($above)) {
        if (is_file("{$above}/.htaccess") && !get_option('test_no_htaccess')) {
            http_response_code(403);
            exit('Forbidden');
        }
    }
    header('Content-Type: ' . (['webp' => 'image/webp', 'png' => 'image/png', 'pdf' => 'application/pdf'][pathinfo($asked, PATHINFO_EXTENSION)] ?? 'text/plain'));
    readfile($asked);
    exit;
}
// The host's two answers for the media library: who signed in, as a test says it, and where something is used.
add_filter('wex_media_access', static function (): ?array {
    $who = $_COOKIE['who'] ?? '';
    return ['owner' => ['who' => 'owner', 'may' => ['look', 'change', 'delete']], 'editor' => ['who' => 'editor', 'may' => ['look', 'change']], 'guest' => ['who' => 'guest', 'may' => ['look']]][$who] ?? null;
});
add_filter('wex_media_references', static function ($none, array $ids): ?array {
    $pages = get_option('test_pages', null);
    if ($pages === null) {
        return null;
    }
    // What this very request wrote and did not end, as a database shows it to the one who did.
    $pages = ($GLOBALS['test_open'] ?? []) + $pages;
    $uses = array_fill_keys($ids, []);
    foreach ($ids as $id) {
        foreach ($pages as $name => $text) {
            if (str_contains($text, $id)) {
                $uses[$id][] = ['place' => $name, 'published' => !str_ends_with($name, '(saved)')];
            }
        }
    }
    return ['contract' => get_option('test_contract', 'wex-media-records@1'), 'uses' => $uses];
});
// How a host stores a record (`?store`), and what may go wrong with that: `before` and `after` it is stored, as an error or, with `!`, as a server that stops.
add_action('wp_loaded', static function (): void {
    if (!isset($_GET['store'])) {
        return;
    }
    ['name' => $name, 'text' => $text] = $said = json_decode(file_get_contents('php://input'), true) + ['fails' => ''];
    $fail = static function (string $at) use ($said): void {
        $said['fails'] === "{$at}!" && posix_kill(getmypid(), SIGKILL) && sleep(9);
        $said['fails'] === $at && throw new RuntimeException('The database had an error.');
    };
    try {
        $media = apply_filters('wex_media', null);
        $media === null && str_contains($text, '/wex-media/ms-') && throw new RuntimeException('There is no library.');
        $write = static function () use ($name, $text, $fail, $said): void {
            file_put_contents(ABSPATH . 'storing', '1');
            usleep(1000 * ($said['slow'] ?? 0));
            $said['fails'] === 'open' && $GLOBALS['test_open'] = [$name => $text];
            $fail('open');
            $fail('before');
            update_option('test_pages', [$name => $text] + get_option('test_pages', []));
            $fail('after');
        };
        $media === null ? $write() : $media->store([$text], !str_ends_with($name, '(saved)'), $write);
        echo '{"done":true}';
    } catch (Throwable $problem) {
        http_response_code($problem instanceof WEX\Media\Refused ? $problem->status : 500);
        echo json_encode(['error' => $problem->getMessage()]);
    }
    exit;
}, 20);
foreach (glob(WPMU_PLUGIN_DIR . '/*.php') ?: [] as $plugin) {
    require $plugin;
}
do_action('wp_loaded');
header('Content-Type: text/html; charset=utf-8');
/** What a test has in front of the website or wrong with it: always, or only with the theme it names. */
$is = static fn(string $what): bool => in_array(get_option("test_{$what}"), [true, get_stylesheet()], true);
if ($is('broken') || (get_option('test_studio_breaks') && get_option('host_studio', null) !== null)) {
    http_response_code(500);
    exit('The website has an error.');
}
if ($is('printed')) {
    exit("<!DOCTYPE html><html><body>Diving<br />\n<b>Fatal error</b>:  Uncaught Error: boom in functions.php:1");
}
if ($is('wall')) {
    http_response_code(401);
    exit('Sign in.');
}
if ($is('moved')) {
    header('Location: /sign-in', true, 302);
    exit;
}
if ($is('empty')) {
    exit;
}
if ($is('other')) {
    exit('<!DOCTYPE html><html><body>Something else</body></html>');
}
// A cache that does not look at the code in the address.
if (get_option('test_cache')) {
    header('X-Cache: HIT');
    exit(get_option('test_cache'));
}
if ($is('cut')) {
    add_action('wex_shell_place_main', static function (): void { exit('An error ended this page.'); });
}
if (is_file(get_template_directory() . '/functions.php')) {
    require get_template_directory() . '/functions.php';
}
do_action('after_setup_theme');
// As WordPress 6.1 does on every page.
add_action('wp_body_open', static function (): void {
    echo '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 0 0" width="0" height="0" style="visibility: hidden;"><defs><filter id="a"><feColorMatrix values="0" /></filter></defs></svg>';
});
$file  = get_template_directory() . '/index.php';
$shell = get_theme_support('wex-shell')[0] ?? null;
if ($shell !== null && $shell['contract'] === 'wex-shell@1' && $shell['file'] === $file) {
    $header = get_option('host_header', null);
    if ($header !== null && in_array('header', $shell['places'], true)) {
        add_action('wp_head', static function () use ($header): void { echo "<style>{$header['css']}</style>\n"; }, PHP_INT_MAX);
        add_action('wex_shell_place_header', static function () use ($header): void { echo $header['html'], "\n"; });
    }
    add_filter('wex_shell_shows_title', static fn(): bool => get_option('host_settings', null)['page-title'] ?? false);
}
require $file;
