<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/** Refused — something that may not or cannot be done, in words for a person. Nothing was changed by it. */
final class Refused extends \RuntimeException
{
    /** @param int $status as HTTP has it @param array<string, mixed> $more for the Studio */
    public function __construct(public readonly int $status, string $words, public readonly array $more = [])
    {
        parent::__construct($words);
    }
}
