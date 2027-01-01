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
 * @phpstan-type Seen array{is: 'right'|'wrong'|'unseen', because: string, draws: bool, body: string}
 */
final class HomePage
{
    private const TRIES = 2;
    /** Signed in only, too many requests. */
    private const CLOSED = [401, 403, 407, 429];
    private const CACHES = ['x-cache', 'cf-cache-status', 'x-litespeed-cache', 'x-proxy-cache', 'x-nginx-cache', 'x-cache-status'];

    /** With whatever theme is in use. @return Seen */
    public function look(): array
    {
        $seen = $this->ask();
        if (isset($seen['is'])) {
            return $seen;
        }

        return self::isWhole($seen['body'])
            ? self::say('right', 'The home page answers.', $seen['body'])
            : self::say('wrong', 'The home page is not a whole document.', $seen['body']);
    }

    /**
     * With the shell. What closes the page now and did not before came with the shell, and is wrong.
     *
     * @param Seen|null $before @param bool $mayBeEmpty whether a page with nothing on it is right: on a new website it is, and not where there was something @return Seen
     */
    public function lookForShell(string $version, ?array $before, bool $mayBeEmpty): array
    {
        $seen = $this->ask();
        if (isset($seen['is'])) {
            return $seen['is'] === 'unseen' && $before !== null && $before['is'] === 'right'
                ? self::say('wrong', "{$seen['because']} It could be seen before.", $seen['body']) : $seen;
        }
        $body  = $seen['body'];
        $marks = preg_match_all('/<main id="content" data-wex-shell="([^"]*)"(?: data-wex-check="([0-9a-f]+)")?>/', $body, $found);
        if ($marks === 1 && $found[1][0] === $version && self::isWhole($body) && str_contains($body, '</main>')) {
            if ($found[2][0] !== $seen['code']) {
                return self::say('unseen', 'The home page is an earlier one from a cache.', $body);
            }

            return !$mayBeEmpty && !self::draws($body)
                ? self::say('wrong', 'The home page is empty: nothing that WEX can show on it is published.', $body)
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

    /** Whether there is anything to see or read on it. */
    private static function draws(string $body): bool
    {
        $inside = preg_replace(['~^.*?<body[^>]*>~is', '~<(script|style|template|noscript)\b.*?</\1>~is'], '', $body) ?? 'too long to read';

        return preg_match('/<(?:img|svg|picture|video|canvas|iframe)\b/i', $inside) === 1 || trim(html_entity_decode(strip_tags($inside))) !== '';
    }

    /** @return Seen */
    private static function say(string $is, string $because, string $body = ''): array
    {
        return ['is' => $is, 'because' => $because, 'draws' => $body !== '' && self::draws($body), 'body' => $body];
    }
}
