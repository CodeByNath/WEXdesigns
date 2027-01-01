<?php
/**
 * WEX Shell (ADR 0066): says which file draws the page and which places it has. What goes into a place, and its CSS, is the host's to bring from
 * what is published in WEX Studio. The shell reads no template, no setting and no record.
 */
if (!defined('ABSPATH')) {
    exit;
}

add_action('after_setup_theme', static function (): void {
    add_theme_support('title-tag');
    add_theme_support('html5', ['style', 'script']);
    add_theme_support('wex-shell', [
        'contract' => 'wex-shell@1',
        'file'     => get_template_directory() . '/index.php',
        'places'   => ['header', 'main', 'footer'],
    ]);
});

// No page is offered to search engines until WEX has page templates, and with them a contract for which pages are public.
add_filter('wp_robots', 'wp_robots_no_robots');
