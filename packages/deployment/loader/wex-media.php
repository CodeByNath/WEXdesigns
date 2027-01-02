<?php
/**
 * Plugin Name: WEX Media
 * Description: The media library of WEX Studio. Put here by the WEX installer; which version is used is noted in the website.
 *
 * It is the same for every version and does nothing but for an address with `wex-media` in it, so no problem of the library can stop the website.
 */
if (!defined('ABSPATH')) {
    exit;
}

add_action('wp_loaded', static function (): void {
    $path = $_GET['wex-media'] ?? null;
    if (!is_string($path)) {
        return;
    }
    $code = (string) get_option('wex_media_code', '');
    $to   = __DIR__ . "/wex-media/{$code}";
    try {
        if (preg_match('/^wex-media-\d+-\d+-\d+\z/', $code) !== 1 || !is_file("{$to}/Website.php")) {
            throw new RuntimeException("there is no version {$code} of it here");
        }
        foreach (glob("{$to}/*.php") as $file) {
            require_once $file;
        }
        \WEX\Media\Website::serve($path);
    } catch (Throwable $problem) {
        error_log("WEX Media: {$problem->getMessage()}");
        if (!headers_sent()) {
            http_response_code(503);
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: no-store');
        }
        echo '{"error":"This website has no media library in use."}';
    }
    exit;
});
