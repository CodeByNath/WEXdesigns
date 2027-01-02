<?php
/**
 * The media library of the WEX Studio on this computer (ADR 0067): the very library that a website gets, over a folder of the kit, for PHP's own server.
 * Only `media-server.mjs` starts it, which lets no other host through. Whoever is at this computer may do everything.
 */
define('ABSPATH', __DIR__ . '/');
foreach (glob(dirname(__DIR__, 3) . '/packages/deployment/media/*.php') as $file) {
    require_once $file;
}

use WEX\Media\{Access, Api, Library, LocalFiles, Registry, Storage, Uploads};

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
                            $uses[$id][] = (json_decode($text, true)['name'] ?? ucfirst(strtok(basename($record), '.'))) . (str_contains($record, '.published.') ? ' (published)' : ' (saved)');
                        }
                    }
                }

                return $uses;
            },
            static fn(): ?string => null,
        );
    } catch (Throwable $problem) {
        error_log("WEX Media: {$problem->getMessage()}");
        Api::say(503, ['error' => 'The media library of this kit could not be opened.']);

        return;
    }
    $query = $_GET;
    $path  = is_string($query['wex-media'] ?? null) ? $query['wex-media'] : '';
    unset($query['wex-media']);
    (new Api($library, static fn(): Access => Access::of(['who' => 'owner', 'may' => ['look', 'change', 'delete']]), $origin))->serve($path, $query);
})((string) getenv('WEX_KIT'), (string) getenv('WEX_MEDIA_ADDRESS'), "http://{$_SERVER['HTTP_HOST']}");
