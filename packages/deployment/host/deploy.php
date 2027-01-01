<?php
/**
 * Run on the server of the website, from a package in a folder outside its public files:
 *
 *   wp eval-file <package>/host/deploy.php describe
 *   wp eval-file <package>/host/deploy.php run <order.json>
 *
 * Without a namespace of its own, as WP-CLI may run the text of this file and not the file. It has no address on the web: who can run it is who can sign in to the server.
 */
if (!defined('ABSPATH') || !defined('WP_CLI') || !WP_CLI) {
    exit;
}

foreach (['Host', 'Package', 'WordPressSite', 'Deployment'] as $wexFile) {
    require_once __DIR__ . "/{$wexFile}.php";
}

(static function (array $words): void {
    try {
        $host = apply_filters('wex_deployment_host', null);
        $work = new \WEX\Deployment\Deployment(new \WEX\Deployment\Package(dirname(__DIR__)), new \WEX\Deployment\WordPressSite(), $host instanceof \WEX\Deployment\Host ? $host : null);
        if ($words === ['describe']) {
            $answer = $work->describe();
        } elseif (count($words) === 2 && $words[0] === 'run') {
            $order  = is_file($words[1]) ? json_decode((string) file_get_contents($words[1]), true) : null;
            $answer = $work->run(is_array($order) ? $order : throw new RuntimeException('The order could not be read.'));
        } else {
            throw new RuntimeException('Say describe, or run with the file of an order.');
        }
        fwrite(STDOUT, json_encode($answer, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
    } catch (Throwable $problem) {
        fwrite(STDERR, $problem->getMessage() . "\n");
        exit(1);
    }
})(array_values($args ?? []));
