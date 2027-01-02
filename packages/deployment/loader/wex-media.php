<?php
/**
 * Plugin Name: WEX Media
 * Description: The media library of WEX Studio. Put here by the WEX installer; which version is used is noted in the website.
 *
 * It is the same for every version. It does nothing but for an address with `wex-media` in it, for the host when that stores a record
 * (`apply_filters('wex_media', null)`), and with the page after a publish that was cut off, so no problem of the library can stop the website.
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
        // The installer has them from its package already.
        $name = 'WEX\\Media\\' . basename($file, '.php');
        class_exists($name, false) || interface_exists($name, false) || require_once $file;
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
    $path  = $_GET['wex-media'] ?? null;
    $asked = (string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    // The web server has no such file and asks WordPress, as it does for any address.
    $isFile = preg_match('~/wex-media/ms-[a-z2-7]{16}/md-[a-z2-7]{16}\.[a-z0-9]{2,4}\z~', $asked) === 1;
    if (!is_string($path) && !$isFile) {
        // The installer works with the version of its package.
        if (get_option('wex_media_unfinished', '') === '1' && !defined('WP_CLI')) {
            try {
                $wex_media_load();
                \WEX\Media\Website::settle();
            } catch (Throwable $problem) {
                error_log("WEX Media: {$problem->getMessage()}");
            }
        }

        return;
    }
    try {
        $wex_media_load();
        $isFile ? \WEX\Media\Website::give($asked) : \WEX\Media\Website::serve($path);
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
