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
    /** How many files of its kit are in the library, once they are. */
    private ?int $kit = null;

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

    /** Why the kit's files cannot be taken in here, or null. Asked before anything is changed: a kit does not arrive without them. */
    public function whyNotKit(Package $package): ?string
    {
        if (($package->manifest['kit']['files'] ?? []) === []) {
            return null;
        }
        // A template stores https addresses only. To try a website out without, its Studio says what it cannot show.
        if (!str_starts_with(wp_upload_dir(null, false)['baseurl'], 'https://') && !in_array(wp_get_environment_type(), ['local', 'development'], true)) {
            return 'Its kit has pictures, and templates can have them only from an https address. This website gives out its files without.';
        }
        $why = $this->storageOf($package)::whyClosed();

        return $why === null ? null : "Its kit has pictures, and this website has no safe place for them yet. {$why}";
    }

    /** All of them in the business's library, or none. They stay whatever is taken back later: nothing shows them until the business publishes something with them. */
    public function bringKit(Package $package): void
    {
        $files = $package->manifest['kit']['files'] ?? [];
        if ($files === []) {
            return;
        }
        $this->loadFrom($package);
        \WEX\Media\Website::library()->kit()->bring($files, $package->bring(...));
        $this->kit = count($files);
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

    /** What to do before files can be added, or null. It is no reason to take WEX back. @return array{version: string, closed: string|null, kit?: int}|null */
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

        return ['version' => $folder, 'closed' => $closed] + ($this->kit === null ? [] : ['kit' => $this->kit]);
    }

    /** The whole library, from the package too. An interface before its classes. */
    private function loadFrom(Package $package): void
    {
        if (class_exists(\WEX\Media\Library::class, false) && !class_exists(\WEX\Media\KitMedia::class, false)) {
            throw new \RuntimeException('Another version of the media library is at work in this very run. Run this again.');
        }
        $files = $package->folder('media');
        // In whatever order the server lists them.
        uasort($files, static fn(string $one, string $other): int => str_contains($other, "\ninterface ") <=> str_contains($one, "\ninterface "));
        foreach ($files as $name => $text) {
            $class = 'WEX\\Media\\' . basename($name, '.php');
            if (!class_exists($class, false) && !interface_exists($class, false)) {
                eval(substr($text, 5));
            }
        }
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
