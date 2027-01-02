<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Api — the library over HTTP, `wex-media@1` (docs/integration/wex-media.md). It knows no WordPress: who asks comes from `$access`, and where it is from
 * who calls `serve()`. Reading is GET and everything else POST, as some servers let nothing else through.
 *
 * Nothing is open. `file/` needs both an address that was given to the very person who asks, and that this person may still look. Another website can never ask in a person's
 * name, as a browser does not send our header from there.
 */
final class Api
{
    public const CONTRACT = 'wex-media@1';
    private const HEADER  = 'HTTP_X_WEX_MEDIA';
    private const ID      = '(m[dfu]-[a-z2-7]{16})';

    /** @param callable(): ?Access $access @param string $origin of this website, such as https://example.com */
    public function __construct(private readonly Library $library, private $access, private readonly string $origin)
    {
    }

    /** Answers the request that PHP has, with everything that goes with it. @param array<string, mixed> $query */
    public function serve(string $path, array $query): void
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        try {
            if (preg_match('~^file/(md-[a-z2-7]{16})/(\d{10})/([0-9a-f]{64})\z~', $path, $at) === 1 && in_array($method, ['GET', 'HEAD'], true)) {
                // A picture of a page cannot send our header; its address stands for that, and another website cannot show it.
                if (!in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin', 'none'], true)) {
                    throw new Refused(403, 'This can only be looked at in the Studio of this website.');
                }
                $access = ($this->access)() ?? throw new Refused(401, 'Sign in to use the media library.');
                $access->need('look');
                $this->file($this->library->for($access->who), $at[1], $at[2], $at[3], $method === 'HEAD');

                return;
            }
            self::say(200, $this->answer($method, $path, $query));
        } catch (Refused $no) {
            self::say($no->status, ['error' => $no->getMessage()] + $no->more);
        } catch (\Throwable $problem) {
            // Its words may have a path of the server in them.
            error_log("WEX Media: {$problem->getMessage()}");
            self::say(500, ['error' => 'The media library had a problem. Nothing was lost. Try again.']);
        }
    }

    /** @param array<string, mixed> $query @return array<string, mixed> */
    private function answer(string $method, string $path, array $query): array
    {
        if (!in_array($method, ['GET', 'POST'], true)) {
            throw new Refused(405, 'This cannot be asked.');
        }
        $this->needOurs();
        $access = ($this->access)() ?? throw new Refused(401, 'Sign in to use the media library.');
        $access->need($method === 'GET' ? 'look' : 'change');

        $library = $this->library->for($access->who);
        $library->settle();

        return ($method === 'GET' ? $this->look($library, $path, $query, $access) : $this->work($library, $path, $access)) ?? throw new Refused(404, 'This is not in the media library.');
    }

    /** From the Studio on this website, and from nowhere else. */
    private function needOurs(): void
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
        if (($_SERVER[self::HEADER] ?? null) !== '1' || ($origin !== null && $origin !== $this->origin) || !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin', 'none'], true)) {
            throw new Refused(403, 'The media library can only be asked from the Studio of this website.');
        }
    }

    /** @param array<string, mixed> $query @return array<string, mixed>|null */
    private function look(Library $library, string $path, array $query, Access $access): ?array
    {
        if ($path === '') {
            return ['contract' => self::CONTRACT, 'may' => $access->all(), 'stores' => $library->knowsUses(), 'most' => Types::MOST, 'folders' => $library->folders()];
        }
        if ($path === 'assets') {
            return $library->find(self::filters($query));
        }
        if (preg_match('~^(assets|uploads)/' . self::ID . '\z~', $path, $at) === 1) {
            return $at[1] === 'assets' ? ['asset' => $library->asset($at[2])] : ['upload' => $library->uploadOf($at[2], $access->who)];
        }

        return null;
    }

    /** @return array<string, mixed>|null */
    private function work(Library $library, string $path, Access $access): ?array
    {
        if (preg_match('~^uploads/' . self::ID . '/part/(0|[1-9]\d{0,9})\z~', $path, $at) === 1) {
            return ['upload' => $library->addPart($at[1], $access->who, (int) $at[2], self::body(Uploads::PART))];
        }
        $said = self::said();
        if ($path === 'uploads') {
            return ['upload' => $library->startUpload($said['name'] ?? null, $said['size'] ?? null, $said['folder'] ?? null, $access->who)];
        }
        if ($path === 'folders') {
            return ['folder' => $library->addFolder($said['name'] ?? null, $said['parent'] ?? null)];
        }
        if (preg_match('~^(assets|folders|uploads)/' . self::ID . '(?:/([a-z]+))?\z~', $path, $at) !== 1) {
            return null;
        }
        [, $what, $id] = $at;
        $does = "{$what} " . ($at[3] ?? 'change');
        if ($does === 'assets delete') {
            $access->need('delete');
        }

        return match ($does) {
            'assets change'    => ['asset' => $library->change($id, is_int($said['revision'] ?? null) ? $said['revision'] : 0, $said)],
            'assets bin'       => ['asset' => $library->bin($id)],
            'assets restore'   => ['asset' => $library->restore($id)],
            'assets publish'   => ['asset' => $library->publish($id)],
            'assets unpublish' => ['asset' => $library->unpublish($id)],
            'assets delete'    => self::done($library->delete($id)),
            'folders change'   => ['folder' => $library->changeFolder($id, $said)],
            'folders delete'   => self::done($library->deleteFolder($id)),
            'uploads finish'   => ['asset' => $library->finishUpload($id, $access->who)],
            'uploads drop'     => self::done($library->dropUpload($id, $access->who)),
            default            => null,
        };
    }

    /** A private file to look at, whole or in part, as a video is asked for. */
    private function file(Library $library, string $id, string $until, string $seal, bool $isOnlyAsked): void
    {
        $asset = $library->look($id, $until, $seal);
        $size  = $asset['size'];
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
        // Gone from the browser with the sign-in.
        header('Cache-Control: private, no-store');
        header('Vary: Cookie');
        header('Cross-Origin-Resource-Policy: same-origin');
        header('Referrer-Policy: no-referrer');
        header('X-Robots-Tag: noindex');
        header("Content-Disposition: inline; filename*=UTF-8''" . rawurlencode($asset['name']));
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
        $library->read($id, $from, $to - $from + 1, static function (string $part): void {
            echo $part;
            flush();
        });
    }

    /** @param array<string, mixed> $query @return array<string, mixed> */
    private static function filters(array $query): array
    {
        $with = [];
        foreach (['folder' => '/^(?:top|mf-[a-z2-7]{16})\z/', 'kind' => '/^(?:image|video|document)\z/', 'sort' => '/^(?:new|old|name|size)\z/', 'from' => '/^\d{1,6}\z/', 'bin' => '/^1\z/', 'words' => '/^.{0,200}\z/us'] as $name => $form) {
            if (!isset($query[$name])) {
                continue;
            }
            if (!is_string($query[$name]) || preg_match($form, $query[$name]) !== 1) {
                throw new Refused(400, 'This cannot be looked for.');
            }
            $with[$name] = $query[$name];
        }

        return ['from' => (int) ($with['from'] ?? 0), 'bin' => isset($with['bin'])] + $with;
    }

    /** @return array<string, mixed> */
    private static function said(): array
    {
        $text = self::body(20_000);
        $said = $text === '' ? [] : json_decode($text, true, 4);

        return is_array($said) ? $said : throw new Refused(400, 'This could not be read.');
    }

    private static function body(int $most): string
    {
        $text = (string) file_get_contents('php://input', false, null, 0, $most + 1);

        return strlen($text) <= $most ? $text : throw new Refused(413, 'This is too much at once.');
    }

    /** @return array<string, mixed> */
    private static function done(mixed $nothing): array
    {
        return ['done' => true];
    }

    /** @param array<string, mixed> $answer */
    public static function say(int $status, array $answer): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        header('X-Robots-Tag: noindex');
        echo json_encode($answer, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    }
}
