<?php
/** The website of the reference host, for PHP's own server: the theme in use, and the Header that the host has as published. */
require __DIR__ . '/wordpress.php';
header('Content-Type: text/html; charset=utf-8');
if (get_option('test_broken') === get_stylesheet()) {
    http_response_code(500);
    exit('The website has an error.');
}
if (get_option('test_wall')) {
    http_response_code(401);
    exit('Sign in.');
}
if (is_file(get_template_directory() . '/functions.php')) {
    require get_template_directory() . '/functions.php';
}
do_action('after_setup_theme');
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
