<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/** Sending — gives a file out through PHP, whole or in part, as a video is asked for. Who may have it was decided before. */
final class Sending
{
    /** @param array{type: string, size: int, name: string|null, kind: string} $asset @param callable(int, int, callable(string): void): void $read from a place, so many bytes, to where they go */
    public static function send(array $asset, callable $read, bool $isOnlyAsked): void
    {
        $size = $asset['size'];
        [$from, $to, $status] = [0, $size - 1, 200];
        if (preg_match('/^bytes=(\d{0,12})-(\d{0,12})\z/', $_SERVER['HTTP_RANGE'] ?? '', $range) === 1 && $range[0] !== 'bytes=-') {
            [$from, $to] = $range[1] === '' ? [max(0, $size - (int) $range[2]), $size - 1] : [(int) $range[1], $range[2] === '' ? $size - 1 : min((int) $range[2], $size - 1)];
            $status = 206;
            if ($from > $to) {
                header("Content-Range: bytes */{$size}", true, 416);

                return;
            }
            header("Content-Range: bytes {$from}-{$to}/{$size}");
        }
        http_response_code($status);
        header("Content-Type: {$asset['type']}");
        header('Content-Length: ' . ($to - $from + 1));
        header('Accept-Ranges: bytes');
        header('X-Content-Type-Options: nosniff');
        header('Content-Disposition: inline' . ($asset['name'] === null ? '' : "; filename*=UTF-8''" . rawurlencode($asset['name'])));
        if ($asset['kind'] !== 'document') {
            header("Content-Security-Policy: default-src 'none'; sandbox");
        }
        if ($isOnlyAsked) {
            return;
        }
        // A big video takes longer than a page may, and goes out as it is read.
        function_exists('set_time_limit') && set_time_limit(0);
        while (ob_get_level() > 0 && ob_end_clean()) {
        }
        $read($from, $to - $from + 1, static function (string $part): void {
            echo $part;
            flush();
        });
    }
}
