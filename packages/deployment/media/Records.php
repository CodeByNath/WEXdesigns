<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Records — how the host stores anything that may name a file of the library (ADR 0067). It gets this from `apply_filters('wex_media', null)`.
 *
 * Every save, publish and return to an earlier version goes through `store()`. So a file cannot be taken away while a record that names it is being
 * stored, and is public for exactly as long as the publishing that needs it was done.
 */
final class Records
{
    private const NAMED = '~\\\\?/wex-media\\\\?/(ms-[a-z2-7]{16})\\\\?/(md-[a-z2-7]{16})~';

    /** @param callable(): Library $library opened only when something names a file, so that no problem of it stops any other record */
    public function __construct(private $library)
    {
    }

    /**
     * Calls `$write`, which stores all of it and has ended its own transaction when it returns, or throws and has stored nothing.
     *
     * @template T
     * @param string[] $texts everything that is stored, as text @param bool $isPublic whether visitors see it from then on
     * @param callable(): T $write @return T
     * @throws Refused before `$write` was called, with words for the person
     */
    public function store(array $texts, bool $isPublic, callable $write): mixed
    {
        $named = self::named($texts);

        return $named === [] ? $write() : ($this->library)()->store($named, $isPublic, $write);
    }

    /** @param string[] $texts @return array<string, string> the space of each file that is named, by its id */
    public static function named(array $texts): array
    {
        $named = [];
        foreach ($texts as $text) {
            if (preg_match_all(self::NAMED, $text, $found, PREG_SET_ORDER) === false) {
                throw new Refused(400, 'It could not be read which files this needs.');
            }
            foreach ($found as [, $space, $id]) {
                $named[$id] = $space;
            }
        }

        return $named;
    }
}
