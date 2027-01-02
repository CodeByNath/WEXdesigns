<?php
/** The reference host: the least that a business's own system does for WEX. Its records are options of the stand-in. For tests only. */
use WEX\Deployment\Host;

final class ReferenceHost implements Host
{
    public function contracts(): array
    {
        $all = ['wex-studio-host@1', 'wex-website@1', 'wex-website-part@1', 'wex-website-foundation@1', 'wex-shell@1', 'wex-studio-connections@1', 'wex-website-settings@1'];

        return array_values(array_diff($all, [getenv('WEX_TEST_LACKS')]));
    }

    public function whyNotNew(bool $afterFirstTry): ?string
    {
        foreach (['studio', 'foundation', 'settings', 'header'] as $name) {
            // What `storeFirst…` left, still as it was.
            $isFirst = $afterFirstTry && get_option("host_first_{$name}", null) === get_option("host_{$name}", null);
            if (get_option("host_{$name}", null) !== null && !$isFirst) {
                return "it has a {$name}";
            }
        }

        return null;
    }

    public function studio(): ?array
    {
        // WordPress gives back an empty text for a null it stored.
        return get_option('host_studio', null) ?: null;
    }

    public function connectStudio(?array $release): void
    {
        $this->failAt('studio');
        update_option('host_studio', $release);
    }

    public function hasFoundation(): bool
    {
        return get_option('host_foundation', null) !== null;
    }

    public function storeFirstFoundation(string $record, string $website): void
    {
        $this->failAt('foundation');
        // As the storage contract has it: the version is of exactly this record.
        if ($this->hasFoundation() || json_decode($website)->record !== 'sha256-' . hash('sha256', $record)) {
            throw new RuntimeException('This Foundation cannot be stored.');
        }
        update_option('host_foundation', ['record' => $record, 'website' => $website]);
        update_option('host_first_foundation', ['record' => $record, 'website' => $website]);
    }

    public function hasSettings(): bool
    {
        return get_option('host_settings', null) !== null;
    }

    public function storeFirstSettings(array $settings): void
    {
        $this->failAt('settings');
        update_option('host_settings', $settings);
        update_option('host_first_settings', $settings);
    }

    /** WEX_TEST_FAILS names a step that fails; `<step>!` ends the process there, as a server that stops does. */
    private function failAt(string $step): void
    {
        $at = getenv('WEX_TEST_FAILS');
        if ($at === "{$step}!") {
            posix_kill(getmypid(), SIGKILL) && sleep(9);
        }
        if ($at === $step) {
            throw new RuntimeException("The host failed at {$step}.");
        }
    }
}
