<?php
/** The website of the reference host, for PHP's own server: the theme in use, and the Header that the host has as published. */
require __DIR__ . '/wordpress.php';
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
