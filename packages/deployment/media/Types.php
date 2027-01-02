<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Types — what may be in the library. A file is what its bytes say, whatever its name or the browser says. SVG and HTML are not taken, as they can carry
 * scripts, and nothing that a server could run.
 */
final class Types
{
    private const MB = 1 << 20;
    /** By type: kind, ending, and the endings that a person's file may have. */
    private const ALL = [
        'image/jpeg'      => ['image', 'jpg'],
        'image/png'       => ['image', 'png'],
        'image/gif'       => ['image', 'gif'],
        'image/webp'      => ['image', 'webp'],
        'image/avif'      => ['image', 'avif'],
        'video/mp4'       => ['video', 'mp4'],
        'video/webm'      => ['video', 'webm'],
        'application/pdf' => ['document', 'pdf'],
    ];
    private const NAMES = ['image' => ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif'], 'video' => ['mp4', 'm4v', 'webm'], 'document' => ['pdf']];
    /** The most bytes of each kind. */
    public const MOST = ['image' => 25 * self::MB, 'video' => 200 * self::MB, 'document' => 25 * self::MB];
    /** The most pixels of an image: more would stop the browsers that show it. */
    private const PIXELS = 60_000_000;
    private const MP4 = ['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'dash', 'mmp4', 'MSNV'];

    /** @return string[] */
    public static function endings(): array
    {
        return array_column(self::ALL, 1);
    }

    public static function ending(string $type): string
    {
        return self::ALL[$type][1];
    }

    public static function kindOfType(string $type): string
    {
        return self::ALL[$type][0] ?? throw new Refused(400, 'This type of file cannot be in the media library.');
    }

    /** What an asset is called where anyone gets it. @param array<string, mixed> $asset */
    public static function publicName(array $asset): string
    {
        return "{$asset['id']}." . self::ending($asset['type']);
    }

    /** The kind that a file with this name can be. The ending has to be one of these, whatever is in the file. */
    public static function kindOfName(string $name): string
    {
        $ending = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        foreach (self::NAMES as $kind => $endings) {
            if (in_array($ending, $endings, true)) {
                return $kind;
            }
        }
        throw new Refused(415, 'This kind of file cannot be added. Images can be JPG, PNG, GIF, WebP or AVIF, videos MP4 or WebM, and documents PDF.');
    }

    /** What a whole file is, from its bytes. @return array{kind: string, type: string, width: int|null, height: int|null} */
    public static function of(string $path, string $kind): array
    {
        $type = self::read($path);
        if ($type === null || self::ALL[$type][0] !== $kind) {
            throw new Refused(415, "What is in this file is not the {$kind} that its name says.");
        }
        if ($kind !== 'image') {
            return ['kind' => $kind, 'type' => $type, 'width' => null, 'height' => null];
        }
        $size = @getimagesize($path);
        if ($size === false || $size[0] < 1 || $size[1] < 1 || $size['mime'] !== $type) {
            throw new Refused(415, 'This image is damaged and cannot be read.');
        }
        if ($size[0] * $size[1] > self::PIXELS) {
            throw new Refused(413, 'This image has too many pixels. Make it smaller and add it again.');
        }

        return ['kind' => $kind, 'type' => $type, 'width' => $size[0], 'height' => $size[1]];
    }

    private static function read(string $path): ?string
    {
        $start = (string) file_get_contents($path, false, null, 0, 4096);
        $brand = substr($start, 4, 4) === 'ftyp' ? substr($start, 8, 4) : null;

        return match (true) {
            str_starts_with($start, "\xFF\xD8\xFF") => 'image/jpeg',
            str_starts_with($start, "\x89PNG\r\n\x1A\n") => 'image/png',
            str_starts_with($start, 'GIF87a'), str_starts_with($start, 'GIF89a') => 'image/gif',
            str_starts_with($start, 'RIFF') && substr($start, 8, 4) === 'WEBP' => 'image/webp',
            in_array($brand, ['avif', 'avis'], true) => 'image/avif',
            in_array($brand, self::MP4, true) => 'video/mp4',
            str_starts_with($start, "\x1A\x45\xDF\xA3") && str_contains($start, 'webm') => 'video/webm',
            str_starts_with($start, '%PDF-') => 'application/pdf',
            default => null,
        };
    }
}
