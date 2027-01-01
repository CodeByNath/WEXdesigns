<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Host — what the business's own system does for a deployment (ADR 0066). It keeps the records, the credentials and the permissions; WEX asks, and
 * never reads or writes its storage. The host gives it with `add_filter('wex_deployment_host', fn () => new …)`.
 *
 * Each `store…` and `connect…` has done its work when it returns, and throws when it has not.
 */
interface Host
{
    /** What it does already, such as `wex-shell@1`. Name one only once all of it works. @return string[] */
    public function contracts(): array;

    /**
     * Why this is not a new website, in words for a person: any record, credential, connection, published template or Studio is a reason, and so is
     * not being sure. Null only when there is nothing.
     *
     * `$afterFirstTry` is true when an earlier `new` did not finish. The first Foundation and settings that it stored are then no reason, as long as
     * they are exactly as `storeFirst…` left them. Everything else still is.
     */
    public function whyNotNew(bool $afterFirstTry): ?string;

    /** The Studio release in use, or null. @return array{releaseId: string, manifestUrl: string, manifestDigest: string, contract: string}|null */
    public function studio(): ?array;

    /**
     * Uses that release from now on, or none for null. The host checks the release against its digest first, and refuses one that cannot draw what
     * is published here.
     *
     * @param array{releaseId: string, manifestUrl: string, manifestDigest: string, contract: string}|null $release
     */
    public function connectStudio(?array $release): void;

    public function hasFoundation(): bool;

    /** Saves and publishes the first Foundation with its website version, both or neither, and only where there is none. Both are exact texts. */
    public function storeFirstFoundation(string $record, string $website): void;

    public function hasSettings(): bool;

    /** Stores the first website settings, all or none, and only where there are none. @param array<string, bool> $settings by id */
    public function storeFirstSettings(array $settings): void;
}
