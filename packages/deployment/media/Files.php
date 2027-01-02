<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Files — where the bytes are (ADR 0067). One file for each asset, known by the asset's id and by nothing else: no name, folder or path of a
 * person is ever a part of where it is kept. `LocalFiles` keeps them on this server; another place, such as a cloud, is another class with these
 * functions, and no template or record has to change for it.
 *
 * Private is where every asset is. Public is a second copy, there only while the asset is used on the website. Each function has done its work when
 * it returns, and throws when it has not.
 */
interface Files
{
    /** Takes over the file at `$from`, a path on this server. One that is there already stays as it is. */
    public function keep(string $id, string $from): void;

    public function has(string $id): bool;

    /** Hands `$length` bytes from `$at` to `$to`, in parts. @param callable(string): void $to */
    public function read(string $id, int $at, int $length, callable $to): void;

    public function remove(string $id): void;

    /** Does all of `publish` that can fail or take long, with nothing that anyone could reach yet. @param string $name the asset's id and the ending of its type */
    public function prepare(string $id, string $name): void;

    /** At once, where it was prepared. */
    public function publish(string $id, string $name): void;

    /** Also what was only prepared. */
    public function unpublish(string $name): void;

    /** Where anyone gets the public copy. It stays the same for as long as the asset is there. */
    public function address(string $name): string;

    /** Bytes that may still be stored here, or null when that is not known. */
    public function room(): ?int;
}
