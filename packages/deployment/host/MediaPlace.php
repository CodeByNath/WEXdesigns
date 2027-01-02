<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * MediaPlace — puts the media library on the website (ADR 0067): each version in a folder of its own, a loader that is the same for all of them, and
 * one option that says which version is used. Going back is that option alone. What the business keeps in its library is made once and never deleted here.
 */
final class MediaPlace
{
    private const OPTION = 'wex_media_code';
    private const LOADER = 'wex-media.php';

    /** The version's folder, or null. */
    public function inUse(): ?string
    {
        $folder = (string) get_option(self::OPTION, '');

        return $folder === '' ? null : $folder;
    }

    /** Its files, its storage where there is none yet, and then it is used. A package without a library changes nothing. */
    public function put(Package $package): void
    {
        $media = $package->manifest['media'] ?? null;
        if ($media === null) {
            return;
        }
        $this->place($package);
        $storage = $this->storageOf($package);
        $storage::name();
        // Without a safe place it is there and closed, says what to do, and makes its folders as soon as there is one.
        $storage::whyClosed() === null && $storage::makeForWebsite();
        $this->use($media['folder']);
    }

    public function place(Package $package): void
    {
        $media = $package->manifest['media'] ?? null;
        if ($media === null) {
            return;
        }
        $site   = new WordPressSite();
        $loader = $package->text('loader/' . self::LOADER);
        $there  = WPMU_PLUGIN_DIR . '/' . self::LOADER;
        if (is_file($there) && file_get_contents($there) !== $loader) {
            throw new \RuntimeException("{$there} is there already with other contents. Nothing was written over it.");
        }
        $site->placeFolder(WPMU_PLUGIN_DIR . '/wex-media', $media['folder'], $package->folder('media'), 'media');
        if (is_file($there)) {
            return;
        }
        if (!wp_is_file_mod_allowed('wex_deployment')) {
            throw new \RuntimeException("This website does not let its files be changed. Put the package's loader/" . self::LOADER . " at {$there} the way its files are deployed, then run this again.");
        }
        // WordPress runs every .php file there, so never half of one.
        $making = "{$there}.making";
        if (file_put_contents($making, $loader) !== strlen($loader) || !rename($making, $there)) {
            throw new \RuntimeException("{$there} could not be written.");
        }
    }

    public function use(?string $folder): void
    {
        if ($folder === $this->inUse()) {
            return;
        }
        if ($folder !== null && !is_file(WPMU_PLUGIN_DIR . "/wex-media/{$folder}/Website.php")) {
            throw new \RuntimeException("The media library's {$folder} is not there.");
        }
        update_option(self::OPTION, (string) $folder, false);
        if ($this->inUse() !== $folder) {
            throw new \RuntimeException('The website did not change to the other version of the media library.');
        }
    }

    /** What to do before files can be added, or null. It is no reason to take WEX back. @return array{version: string, closed: string|null}|null */
    public function report(): ?array
    {
        $folder = $this->inUse();
        if ($folder === null || !class_exists(\WEX\Media\Storage::class, false)) {
            return $folder === null ? null : ['version' => $folder, 'closed' => null];
        }
        try {
            $closed = \WEX\Media\Storage::whyClosed();
        } catch (\Throwable $problem) {
            $closed = $problem->getMessage();
        }

        return ['version' => $folder, 'closed' => $closed];
    }

    /** From the package, as it was checked, and not from the folder. @return class-string<\WEX\Media\Storage> */
    private function storageOf(Package $package): string
    {
        if (!class_exists(\WEX\Media\Storage::class, false)) {
            eval(substr($package->text('media/Storage.php'), 5));
        }

        return \WEX\Media\Storage::class;
    }
}
