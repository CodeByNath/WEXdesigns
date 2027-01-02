<?php
/**
 * The media library of the WEX Studio on this computer (ADR 0067): the very library that a website gets, over a folder of the kit, for PHP's own server.
 * Only `media-server.mjs` starts it, which lets no other host through. Whoever is at this computer may do everything.
 */
define('ABSPATH', __DIR__ . '/');
foreach (glob(dirname(__DIR__, 3) . '/packages/deployment/media/*.php') as $file) {
    require_once $file;
}

use WEX\Media\{Access, Api, Library, LocalFiles, Records, Refused, Registry, Storage, Uploads};

(static function (string $kit, string $address, string $origin): void {
    $home = "{$kit}/.media";
    try {
        is_dir($home) || mkdir($home, 0755);
        $named = "{$home}/space";
        is_file($named) || file_put_contents($named, Storage::id('ms'));
        is_file("{$home}/secret") || file_put_contents("{$home}/secret", bin2hex(random_bytes(32)));
        $space = trim((string) file_get_contents($named));
        preg_match(Storage::SPACE, $space) === 1 || throw new RuntimeException('the name of its library is damaged');
        Storage::make($space, "{$home}/private/{$space}", "{$home}/public/wex-media/{$space}");
        $library = new Library(
            new Registry("{$home}/private/{$space}", $space),
            new LocalFiles("{$home}/private/{$space}", "{$home}/public/wex-media/{$space}", "{$address}/wex-media/{$space}"),
            new Uploads("{$home}/private/{$space}"),
            (string) file_get_contents("{$home}/secret"),
            "{$origin}/__wex-media?wex-media=file",
            // A kit's records are files, and a stored address has the id in it.
            static function (array $ids) use ($kit): array {
                $uses = array_fill_keys($ids, []);
                foreach (array_merge(glob("{$kit}/templates/*.json") ?: [], glob("{$kit}/*.json") ?: []) as $record) {
                    $text = (string) file_get_contents($record);
                    foreach ($ids as $id) {
                        if (str_contains($text, $id)) {
                            $isPublished = str_contains($record, '.published.');
                            $uses[$id][] = ['place' => (json_decode($text, true)['name'] ?? ucfirst(strtok(basename($record), '.'))) . ($isPublished ? ' (published)' : ' (saved)'), 'published' => $isPublished];
                        }
                    }
                }

                return $uses;
            },
        );
    } catch (Throwable $problem) {
        error_log("WEX Media: {$problem->getMessage()}");
        Api::say(503, ['error' => 'The media library of this kit could not be opened.']);

        return;
    }
    // A record of the kit that names a file, from `kit-files.mjs` alone: no page knows the key (ADR 0067).
    if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/store') {
        hash_equals((string) getenv('WEX_MEDIA_KEY'), $_SERVER['HTTP_X_WEX_KEY'] ?? '') && $_SERVER['REQUEST_METHOD'] === 'POST' || exit(http_response_code(403));
        $record = json_decode((string) file_get_contents('php://input'), true);
        try {
            (new Records(static fn(): Library => $library))->store([$record['text']], $record['isPublic'], static function () use ($record): void {
                $making = "{$record['file']}.making";
                if (file_put_contents($making, $record['text']) !== strlen($record['text']) || !rename($making, $record['file'])) {
                    throw new RuntimeException('The record could not be written.');
                }
            });
            Api::say(200, ['done' => true]);
        } catch (Refused $no) {
            Api::say($no->status, ['error' => $no->getMessage()]);
        } catch (Throwable $problem) {
            Api::say(500, ['error' => 'The record could not be stored.']);
        }

        return;
    }
    $query = $_GET;
    $path  = is_string($query['wex-media'] ?? null) ? $query['wex-media'] : '';
    unset($query['wex-media']);
    (new Api($library, static fn(): Access => Access::of(['who' => 'owner', 'may' => ['look', 'change', 'delete']]), $origin))->serve($path, $query);
})((string) getenv('WEX_KIT'), (string) getenv('WEX_MEDIA_ADDRESS'), "http://{$_SERVER['HTTP_HOST']}");
