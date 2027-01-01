<?php
/** Stands for `wp eval-file`. */
require __DIR__ . '/wordpress.php';
define('WP_CLI', true);
$args = array_slice($argv, 2);
if (getenv('WEX_TEST_LACKS') !== 'host') {
    add_filter('wex_deployment_host', static function () {
        require_once __DIR__ . '/host.php';

        return new ReferenceHost();
    });
}
require $argv[1];
