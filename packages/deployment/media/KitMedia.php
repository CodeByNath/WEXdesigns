<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * KitMedia — the files that came with a kit (ADR 0067). They are taken into the business's own library, private, each with an id of its own, and the
 * library remembers under which address the kit's templates name it. All of them or none; brought again, nothing changes. What the business did with one
 * since, its words, its folder, the Bin, stays.
 */
final class KitMedia
{
    /** How a kit names a file. It is no address of any website. */
    private const NAMED = '~^https://media\.wex\.invalid/wex-media/ms-[a-z2-7]{16}/md-[a-z2-7]{16}\.[a-z0-9]{2,4}\z~';

    public function __construct(private readonly Registry $registry, private readonly Files $files, private readonly Uploads $uploads, private readonly Careful $careful)
    {
    }

    /** What each is here. @return array<string, array<string, mixed>> assets by the kit's address */
    public function here(): array
    {
        $here = [];
        foreach ($this->registry->read()['assets'] as $asset) {
            isset($asset['from']) && $here[$asset['from']] = $asset;
        }

        return $here;
    }

    /**
     * @param list<array<string, mixed>> $wanted as the package's manifest has them @param callable(string, string): void $bring puts the file of a path in the package at a place here
     * @return int how many are new
     */
    public function bring(array $wanted, callable $bring): int
    {
        $here = $this->here();
        $new  = [];
        foreach ($wanted as $one) {
            if (!is_string($one['address'] ?? null) || preg_match(self::NAMED, $one['address']) !== 1 || !is_string($one['terms'] ?? null) || trim($one['terms']) === '') {
                throw new \RuntimeException('The kit has a file that it does not name rightly, or that it may not give away.');
            }
            if (!isset($here[$one['address']])) {
                $new[$one['address']] = ['id' => Storage::id('md'), 'at' => $this->uploads->aside()] + $one;
            } elseif (!hash_equals($here[$one['address']]['sha256'], $one['sha256'])) {
                throw new \RuntimeException("The kit's {$one['name']} is another file than the one that came before.");
            }
        }
        if ($new === []) {
            return 0;
        }
        $room = $this->files->room();
        if ($room !== null && $room < 2 * array_sum(array_column($new, 'size')) + (100 << 20)) {
            throw new \RuntimeException("There is not enough room on the server for the kit's files.");
        }
        try {
            foreach ($new as $address => $one) {
                $bring($one['path'], $one['at']);
                if (filesize($one['at']) !== $one['size'] || !hash_equals($one['sha256'], (string) hash_file('sha256', $one['at']))) {
                    throw new \RuntimeException("The kit's {$one['name']} did not arrive as it was sent.");
                }
                if ($one['size'] > Types::MOST[Types::kindOfType($one['type'])]) {
                    throw new \RuntimeException("The kit's {$one['name']} is too big for the media library.");
                }
                // Looked at as any other file that is added.
                $new[$address]['about'] = Types::of($one['at'], Types::kindOfType($one['type']));
                if ($new[$address]['about']['type'] !== $one['type']) {
                    throw new \RuntimeException("The kit's {$one['name']} is not what it is said to be.");
                }
            }

            return $this->add($new);
        } finally {
            foreach ($new as $one) {
                is_file($one['at']) && @unlink($one['at']);
            }
        }
    }

    /** @param array<string, array<string, mixed>> $new */
    private function add(array $new): int
    {
        $names = [];
        foreach ($new as $one) {
            $names[$one['id']] = Types::publicName(['id' => $one['id'], 'type' => $one['type']]);
        }

        // Noted first, so that files of one that is cut off do not stay.
        return $this->careful->adding($names, function () use ($new): int {
            // Another run may have brought them since.
            $new = array_diff_key($new, $this->here());
            foreach ($new as $one) {
                $this->files->keep($one['id'], $one['at']);
            }

            return $this->registry->change(static function (array $all) use ($new): array {
                foreach ($new as $address => $one) {
                    [$all] = Registry::put($all, [
                        'id' => $one['id'], 'name' => Words::withEnding(Words::name($one['name']), Types::ending($one['type'])), 'size' => $one['size'], 'folder' => null,
                        'alt' => Words::text($one['alt'] ?? '', Words::MOST['alt']), 'note' => Words::text("Came with the kit. {$one['terms']}", Words::MOST['note']), 'public' => false,
                        'revision' => 0, 'added' => Registry::now(), 'by' => 'wex-kit', 'binned' => null, 'sha256' => $one['sha256'], 'from' => $address,
                    ] + $one['about']);
                }

                return [$all, count($new)];
            });
        });
    }
}
