<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/** Access — who asks, and what the host lets that person do. Without one nobody gets in. */
final class Access
{
    /** See the library; add, change and bin; delete for good. */
    private const KNOWN = ['look', 'change', 'delete'];

    /** @param string[] $may */
    private function __construct(public readonly string $who, private readonly array $may)
    {
    }

    /** From what the host answers: `['who' => …, 'may' => [...]]`. Anything else is nobody. */
    public static function of(mixed $answer): ?self
    {
        if (!is_array($answer) || !is_string($answer['who'] ?? null) || $answer['who'] === '' || !is_array($answer['may'] ?? null)) {
            return null;
        }

        return new self($answer['who'], array_values(array_intersect(self::KNOWN, $answer['may'])));
    }

    /** @return string[] */
    public function all(): array
    {
        return $this->may;
    }

    public function may(string $what): bool
    {
        return in_array($what, $this->may, true);
    }

    public function need(string $what): void
    {
        if (!$this->may($what)) {
            throw new Refused(403, 'You are not allowed to do this. Ask an administrator of this website.');
        }
    }
}
