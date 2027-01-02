<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/** Words — what people type about an asset or a folder. Only to be read by people: nothing is ever found or stored by it. */
final class Words
{
    public const MOST = ['name' => 200, 'alt' => 500, 'note' => 2000];

    public static function name(mixed $name): string
    {
        $name = trim((string) preg_replace('/\s+/u', ' ', (string) preg_replace('~[\p{C}/\\\\<>:"|?*]+~u', ' ', is_string($name) ? $name : '')), " .");
        if ($name === '') {
            throw new Refused(400, 'Give it a name.');
        }

        return mb_substr($name, 0, self::MOST['name']);
    }

    public static function text(mixed $text, int $most): string
    {
        if (!is_string($text) || preg_match('//u', $text) !== 1 || mb_strlen($text) > $most) {
            throw new Refused(400, "This can have {$most} characters at most.");
        }

        return trim((string) preg_replace('/[^\P{C}\n]+/u', '', $text));
    }

    public static function withEnding(string $name, string $ending): string
    {
        $bare = preg_replace('/\.(?:jpe?g|png|gif|webp|avif|mp4|m4v|webm|pdf)\z/i', '', $name);

        return mb_substr($bare === '' ? 'file' : (string) $bare, 0, self::MOST['name'] - 5) . ".{$ending}";
    }

    /** WordPress works without the extension, and then only A to Z is the same as a to z. */
    public static function small(string $text): string
    {
        return function_exists('mb_strtolower') ? mb_strtolower($text) : strtolower($text);
    }
}
