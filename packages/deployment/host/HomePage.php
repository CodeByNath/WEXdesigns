<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * HomePage — asks for the home page as a visitor would, and says what was seen. Each request has a code of its own, which the shell writes into the
 * page: so a page from a cache, or one that something else made, is never taken for the shell's.
 *
 * `right` was seen to be as it should. `wrong` was seen not to be. `unseen` could not be seen: a sign-in, a cache or no connection is in front.
 *
 * @phpstan-type Seen array{is: 'right'|'wrong'|'unseen', because: string, draws: bool, body: string, cached: bool, cut: bool}
 */
final class HomePage
{
    private const TRIES = 2;
    /** Signed in only, too many requests. */
    private const CLOSED = [401, 403, 407, 429];
    private const EMPTY  = [
        'wrong'  => 'The home page is empty: nothing that WEX can show on it is published.',
        'unseen' => 'The home page is empty, and what was on it before could not be seen.',
    ];
    private const CACHES = ['x-cache', 'cf-cache-status', 'x-litespeed-cache', 'x-proxy-cache', 'x-nginx-cache', 'x-cache-status'];

    /** With whatever theme is in use. `cached` is one that may be from earlier, `cut` one that is there but not whole. @return Seen */
    public function look(): array
    {
        $seen = $this->ask();
        if (isset($seen['is'])) {
            return $seen;
        }

        return self::isWhole($seen['body'])
            ? self::say('right', 'The home page answers.', $seen['body'], $seen['cached'])
            : self::say('wrong', 'The home page is not a whole document.', $seen['body'], $seen['cached'], true);
    }

    /** What an empty page is after a change: as it was before, if that was seen. What was not seen excuses nothing. @param Seen $before @return 'right'|'wrong'|'unseen' */
    public static function ifEmpty(array $before): string
    {
        return $before['is'] !== 'right' || $before['cached'] ? 'unseen' : ($before['draws'] ? 'wrong' : 'right');
    }

    /**
     * With the business's own theme, after something beside it changed. An error is wrong, whoever made it.
     *
     * @param Seen|null $before @param 'right'|'wrong'|'unseen' $ifEmpty @param bool $mayBeCut whether it was no whole document before, which some themes never write @return Seen
     */
    public function lookBeside(?array $before, string $ifEmpty, bool $mayBeCut): array
    {
        $seen = $this->look();
        $say  = static fn(string $is, string $because): array => ['is' => $is, 'because' => $because] + $seen;

        return match (true) {
            $seen['is'] === 'unseen' => self::closed($seen, $before),
            $seen['cut'] && $mayBeCut => $say('unseen', 'The home page is not a whole document, and was not before.'),
            $seen['is'] === 'wrong' => $seen,
            $seen['cached'] => $say('unseen', 'The home page may be an earlier one from a cache.'),
            !$seen['draws'] && $ifEmpty !== 'right' => $say($ifEmpty, $ifEmpty === 'wrong' ? 'The home page is empty, and was not before.' : self::EMPTY['unseen']),
            default => $seen,
        };
    }

    /** What closes the page now and did not before came with the change, and is wrong. @param Seen $seen @param Seen|null $before @return Seen */
    private static function closed(array $seen, ?array $before): array
    {
        return $before !== null && $before['is'] === 'right' ? ['is' => 'wrong', 'because' => "{$seen['because']} It could be seen before."] + $seen : $seen;
    }

    /**
     * With the shell.
     *
     * @param Seen|null $before @param 'right'|'wrong'|'unseen' $ifEmpty what a page with nothing on it is: right on a new website, and wrong where there was something @return Seen
     */
    public function lookForShell(string $version, ?array $before, string $ifEmpty): array
    {
        $seen = $this->ask();
        if (isset($seen['is'])) {
            return $seen['is'] === 'unseen' ? self::closed($seen, $before) : $seen;
        }
        $body  = $seen['body'];
        $marks = preg_match_all('/<main id="content" data-wex-shell="([^"]*)"(?: data-wex-check="([0-9a-f]+)")?>/', $body, $found);
        if ($marks === 1 && $found[1][0] === $version && self::isWhole($body) && str_contains($body, '</main>')) {
            if ($found[2][0] !== $seen['code']) {
                return self::say('unseen', 'The home page is an earlier one from a cache.', $body);
            }

            return $ifEmpty !== 'right' && !self::draws($body)
                ? self::say($ifEmpty, self::EMPTY[$ifEmpty], $body)
                : self::say('right', 'The home page is drawn by the WEX Shell.', $body);
        }
        if (trim($body) !== '' && ($seen['cached'] || $body === ($before['body'] ?? null))) {
            return self::say('unseen', 'The home page is an earlier one from a cache, or something in front of the website answers.', $body);
        }

        return self::say('wrong', $marks === 1 && $found[1][0] !== $version ? "The home page is drawn by the WEX Shell {$found[1][0]}, not {$version}."
            : ($marks > 0 ? 'The home page is not a whole document.' : 'The home page is not drawn by the WEX Shell.'), $body);
    }

    /** @return Seen|array{body: string, code: string, cached: bool} the second when a page came */
    private function ask(): array
    {
        for ($try = 1; ; $try++) {
            $code   = bin2hex(random_bytes(8));
            $answer = wp_remote_get(add_query_arg('wex-check', $code, home_url('/')), ['timeout' => 15, 'redirection' => 0, 'headers' => ['Cache-Control' => 'no-cache']]);
            if (!is_wp_error($answer)) {
                break;
            }
            if ($try === self::TRIES) {
                return self::say('unseen', "The website could not ask for its own home page: {$answer->get_error_message()}.");
            }
            sleep(1);
        }
        $status = (int) wp_remote_retrieve_response_code($answer);
        $body   = (string) wp_remote_retrieve_body($answer);
        if (in_array($status, self::CLOSED, true) || ($status >= 300 && $status < 400)) {
            return self::say('unseen', "The home page answers {$status}: a sign-in or another address is in front of it.", $body);
        }
        if ($status !== 200) {
            return self::say('wrong', "The home page answers with error {$status}.", $body);
        }
        if (trim($body) === '') {
            return self::say('wrong', 'The home page answers with nothing.');
        }
        if (self::isPhpError($body)) {
            return self::say('wrong', "The home page shows an error of the website's own code.", $body);
        }
        $cached = (int) wp_remote_retrieve_header($answer, 'age') > 0;
        foreach (self::CACHES as $name) {
            $cached = $cached || preg_match('/\bhit\b/i', (string) wp_remote_retrieve_header($answer, $name)) === 1;
        }

        return ['body' => $body, 'code' => $code, 'cached' => $cached];
    }

    /** From its first line to its last: an error in between ends a page early. */
    private static function isWhole(string $body): bool
    {
        return preg_match('/^\s*<!doctype html/i', $body) === 1 && preg_match('~</body>\s*</html>\s*(?:<!--.*?-->\s*)*\z~is', $body) === 1;
    }

    /** Where PHP is set to print its errors it does so with 200. Its own mark, or its words on a page that ends there. */
    private static function isPhpError(string $body): bool
    {
        return preg_match('~<b>(?:Fatal|Parse) error</b>:  ~', $body) === 1 || (preg_match('~^(?:PHP )?(?:Fatal|Parse) error: ~m', $body) === 1 && !self::isWhole($body));
    }

    /** Whether there is anything to see or read on it. An SVG counts for what it draws: WordPress 6.1 puts some on every page that only hold filters. */
    private static function draws(string $body): bool
    {
        $inside = preg_replace(['~^.*?<body[^>]*>~is', '~<(script|style|template|noscript|defs)\b.*?</\1>~is'], '', $body) ?? 'too long to read';

        return preg_match('/<(?:img|picture|video|canvas|iframe|path|use|image|rect|circle|ellipse|line|polyline|polygon)\b/i', $inside) === 1 || trim(html_entity_decode(strip_tags($inside))) !== '';
    }

    /** @return Seen */
    private static function say(string $is, string $because, string $body = '', bool $cached = false, bool $cut = false): array
    {
        return ['is' => $is, 'because' => $because, 'draws' => $body !== '' && self::draws($body), 'body' => $body, 'cached' => $cached, 'cut' => $cut];
    }
}
