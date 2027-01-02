<?php
/**
 * Plugin Name: WEX Media
 * Description: The media library of WEX Studio. Put here by the WEX installer; which version is used is noted in the website.
 *
 * It is the same for every version. It does nothing but for an address with `wex-media` in it, and for the host when that stores a record
 * (`apply_filters('wex_media', null)`), so no problem of the library can stop the website.
 */
if (!defined('ABSPATH')) {
    exit;
}

$wex_media_load = static function (): void {
    $code = (string) get_option('wex_media_code', '');
    $to   = __DIR__ . "/wex-media/{$code}";
    if (preg_match('/^wex-media-\d+-\d+-\d+\z/', $code) !== 1 || !is_file("{$to}/Website.php")) {
        throw new RuntimeException("there is no version {$code} of it here");
    }
    foreach (glob("{$to}/*.php") as $file) {
        require_once $file;
    }
};

add_filter('wex_media', static function (mixed $none) use ($wex_media_load): mixed {
    try {
        $wex_media_load();

        return \WEX\Media\Website::records();
    } catch (Throwable $problem) {
        error_log("WEX Media: {$problem->getMessage()}");

        return $none;
    }
});

add_action('wp_loaded', static function () use ($wex_media_load): void {
    $path = $_GET['wex-media'] ?? null;
    if (!is_string($path)) {
        return;
    }
    try {
        $wex_media_load();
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
unset($wex_media_load);
