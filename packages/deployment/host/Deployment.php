<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Deployment — puts WEX on one website, or takes the last one back (ADR 0066).
 *
 * All that can be refused is refused before anything changes. What visitors see changes last, and a failure puts back the theme and the Studio
 * that were there. What is under way is noted first, so the next run also cleans up after one that was cut off. Running a finished one again changes
 * nothing. It deletes nothing, and writes no record but the first Foundation and settings of a new website.
 *
 * The note: `done` is the deployment in place, `before` what was there ahead of it, `running` what one under way found, `starting` is true from the
 * first try at a new website until it is done.
 */
final class Deployment
{
    private const ORDER   = 'wex-deployment-order@1';
    private const ACTIONS = ['new', 'connect', 'update', 'rollback'];

    public function __construct(private Package $package, private WordPressSite $site, private ?Host $host)
    {
    }

    /** What is here. Changes nothing. @return array<string, mixed> */
    public function describe(): array
    {
        $note = $this->site->note();

        return [
            'target'    => $this->site->target(),
            'package'   => $this->package->digest,
            'version'   => $this->package->manifest['version'],
            'theme'     => $this->site->theme(),
            'deployed'  => $note['done'] ?? null,
            'cutOff'    => isset($note['running']),
            'studio'    => $this->host?->studio(),
            'isNew'     => $this->host !== null && $this->whyNotNew($note) === null,
            'refusals'  => $this->refusals(),
        ];
    }

    /** @param array<string, mixed> $order @return array<string, mixed> */
    public function run(array $order): array
    {
        $this->checkOrder($order);
        // Going back needs only a host to go back with.
        $refusals = $order['action'] === 'rollback' && $this->host !== null ? [] : $this->refusals();
        if ($refusals !== []) {
            throw new \RuntimeException(implode(' ', $refusals));
        }

        return $this->site->alone(function () use ($order): array {
            $this->cleanUp();

            return $order['action'] === 'rollback' ? $this->rollBack($order) : $this->deploy($order);
        });
    }

    /** @param array<string, mixed> $order */
    private function checkOrder(array $order): void
    {
        $keys = array_keys($order);
        sort($keys);
        if ($keys !== ['action', 'package', 'replaces', 'schema', 'target'] || $order['schema'] !== self::ORDER || !in_array($order['action'], self::ACTIONS, true)
            || ($order['replaces'] !== null && ($order['action'] !== 'connect' || !is_string($order['replaces']) || $order['replaces'] === ''))
        ) {
            throw new \RuntimeException('This order is not one that this installer knows.');
        }
        if (!is_array($order['target']) || !Package::isSame($order['target'], $this->site->target())) {
            throw new \RuntimeException('This order is for another website. Nothing was changed.');
        }
        if ($order['package'] !== $this->package->digest) {
            throw new \RuntimeException('This order is for another package. Nothing was changed.');
        }
    }

    /** @return string[] why this package cannot be here, whatever the order */
    private function refusals(): array
    {
        $needs    = $this->package->manifest['needs'];
        $versions = $this->site->versions();
        $why      = array_filter([$this->site->whyNot()]);
        foreach (['php' => 'PHP', 'wordpress' => 'WordPress'] as $id => $name) {
            if (version_compare($versions[$id], $needs[$id], '<')) {
                $why[] = "It needs {$name} {$needs[$id]} or later; this website has {$versions[$id]}.";
            }
        }
        if ($this->package->manifest['trial'] === true && !in_array($this->site->target()['environment'], ['local', 'development'], true)) {
            $why[] = 'This package was made to try out, for a local or development website only.';
        }
        if ($this->host === null) {
            $why[] = "This website has no host for WEX: nothing answers 'wex_deployment_host'.";
        } elseif (($missing = array_diff($needs['contracts'], $this->host->contracts())) !== []) {
            $why[] = 'The host of this website does not do yet: ' . implode(', ', $missing) . '.';
        }

        return array_values($why);
    }

    /** @param array<string, mixed> $note */
    private function whyNotNew(array $note): ?string
    {
        if (isset($note['done'])) {
            return 'WEX is on it';
        }

        // What an unfinished first try stored is no reason against the next.
        return $this->site->whyNotNew() ?? (($note['starting'] ?? false) ? null : $this->host->whyNotNew());
    }

    /** @param array<string, mixed> $order @return array<string, mixed> */
    private function deploy(array $order): array
    {
        $note   = $this->site->note();
        $done   = $note['done'] ?? null;
        $theme  = $this->site->theme();
        $shell  = $this->package->manifest['shell'];
        $action = $order['action'];

        // Without this, one that was done would be refused as no longer new, or as no update.
        $isDone = $done !== null && $done['package'] === $this->package->digest;
        if (!$isDone) {
            $this->refuse($action, $note, $theme, $order['replaces']);
        }
        $shows = $action === 'new' || ($action === 'update' && $done['shows']) || ($action === 'connect' && $order['replaces'] !== null);
        if ($isDone) {
            if ($done['shows'] && $theme !== $shell['folder']) {
                throw new \RuntimeException("The theme was changed to {$theme} since. Nothing was changed: to have the shell again, choose its theme in WordPress.");
            }
            if ($done['shows'] || !$shows) {
                return $this->report('nothing to do', $done, $done['shows']);
            }
            // Connected before, and now it may take the theme's place.
            $this->refuse('connect', [], $theme, $order['replaces']);
        }

        $before = ['theme' => $theme, 'studio' => $this->host->studio()];
        $this->site->write(['running' => $before + ['to' => $shell['folder']], 'starting' => $action === 'new'] + $note);
        try {
            $this->site->placeTheme($shell['folder'], $this->package->shell());
            $release = $this->release();
            if (!self::isSameRelease($before['studio'], $release)) {
                $this->connect($release);
            }
            if ($action === 'new') {
                $this->start();
            }
            if ($shows) {
                $this->site->useTheme($shell['folder']);
            }
            $done = ['package' => $this->package->digest, 'version' => $this->package->manifest['version'], 'shell' => $shell['folder'], 'studio' => $release, 'shows' => $shows];
            $seen = $this->report('done', $done, $shows);
            $this->site->write(['done' => $done, 'before' => $before + ['done' => $note['done'] ?? null]]);

            return $seen;
        } catch (\Throwable $problem) {
            throw $this->undone($problem);
        }
    }

    /** @param array<string, mixed> $note */
    private function refuse(string $action, array $note, string $theme, ?string $replaces): void
    {
        $done = $note['done'] ?? null;
        $why  = null;
        if ($action === 'new' && ($reason = $this->whyNotNew($note)) !== null) {
            $why = "This is not a new website: {$reason}. " . ($done === null ? 'Connect' : 'Update') . ' it instead; that keeps what it has.';
        } elseif ($action === 'connect' && $done !== null) {
            $why = 'WEX is on this website. Update it instead.';
        } elseif ($action === 'connect' && $replaces !== null && $replaces !== $theme) {
            $why = "The order lets the shell replace the theme {$replaces}, but {$theme} is in use.";
        } elseif ($action === 'update' && $done === null) {
            $why = 'WEX is not on this website yet.';
        } elseif ($action === 'update' && $done['shows'] && $theme !== $done['shell']) {
            $why = "The theme was changed to {$theme} since WEX was put here.";
        } elseif ($action === 'update' && version_compare($this->package->manifest['version'], $done['version'], '<=')) {
            $why = "This website has version {$done['version']}, which is not older than this package. To go back, use rollback.";
        }
        if ($why !== null) {
            throw new \RuntimeException("{$why} Nothing was changed.");
        }
    }

    /** What a new website starts with. What is there already stays. */
    private function start(): void
    {
        $starts = $this->package->manifest['starts'];
        if (!$this->host->hasFoundation()) {
            $this->host->storeFirstFoundation($this->package->text($starts['foundation']['record']), $this->package->text($starts['foundation']['website']));
        }
        if (!$this->host->hasSettings()) {
            $this->host->storeFirstSettings($starts['settings']);
        }
        if (!$this->host->hasFoundation() || !$this->host->hasSettings()) {
            throw new \RuntimeException('The host did not store what a new website starts with.');
        }
    }

    /** @param array<string, mixed> $order @return array<string, mixed> */
    private function rollBack(array $order): array
    {
        $note   = $this->site->note();
        $done   = $note['done'] ?? null;
        $before = $note['before'] ?? null;
        if ($done === null || $done['package'] !== $this->package->digest) {
            throw new \RuntimeException('This package is not the one in place here. Nothing was changed.');
        }
        if ($before === null) {
            throw new \RuntimeException('There is nothing noted to go back to. Nothing was changed.');
        }
        $theme = $this->site->theme();
        if ($done['shows'] && $theme !== $done['shell']) {
            throw new \RuntimeException("The theme was changed to {$theme} since. Nothing was changed.");
        }
        if (!$this->site->hasTheme($before['theme'])) {
            throw new \RuntimeException("The theme from before, {$before['theme']}, is gone. Nothing was changed.");
        }
        $now = ['theme' => $theme, 'studio' => $this->host->studio()];
        $this->site->write(['running' => $now + ['to' => $before['theme']]] + $note);
        try {
            $this->putBack($before + ['to' => $theme]);
            $this->site->write(array_filter(['done' => $before['done']]));
        } catch (\Throwable $problem) {
            throw $this->undone($problem);
        }

        return ['result' => 'rolled back', 'theme' => $before['theme'], 'studio' => $before['studio']['releaseId'] ?? null, 'version' => $before['done']['version'] ?? null];
    }

    /** After a run that was cut off. */
    private function cleanUp(): void
    {
        $note = $this->site->note();
        if (isset($note['running'])) {
            $this->putBack($note['running']);
            unset($note['running']);
            $this->site->write($note);
        }
    }

    /** Puts back what this run found, and says so. What could not be put back stays noted for the next run. */
    private function undone(\Throwable $problem): \RuntimeException
    {
        try {
            $this->cleanUp();

            return new \RuntimeException("{$problem->getMessage()} The website has its theme and Studio from before.", 0, $problem);
        } catch (\Throwable $second) {
            return new \RuntimeException("{$problem->getMessage()} PUTTING BACK FAILED TOO: {$second->getMessage()} Run this again to put back the theme and Studio from before.", 0, $problem);
        }
    }

    /** `to` is the theme it goes back from: one that someone chose since is theirs, and stays. @param array{theme: string, studio: array<string, string>|null, to: string} $before */
    private function putBack(array $before): void
    {
        // What visitors see first, whatever the Studio then says.
        if ($this->site->theme() === $before['to'] && $before['to'] !== $before['theme']) {
            $this->site->useTheme($before['theme']);
        }
        if (!self::isSameRelease($this->host->studio(), $before['studio'])) {
            $this->connect($before['studio']);
        }
    }

    /** @param array<string, string>|null $one @param array<string, string>|null $other */
    private static function isSameRelease(?array $one, ?array $other): bool
    {
        return $one === null || $other === null ? $one === $other : Package::isSame($one, $other);
    }

    /** @param array<string, string>|null $release */
    private function connect(?array $release): void
    {
        $this->host->connectStudio($release);
        if (!self::isSameRelease($this->host->studio(), $release)) {
            throw new \RuntimeException('The host did not change to the Studio release.');
        }
    }

    /** @return array{releaseId: string, manifestUrl: string, manifestDigest: string, contract: string} */
    private function release(): array
    {
        return $this->package->manifest['studio'];
    }

    /** @param array<string, mixed> $done @return array<string, mixed> */
    private function report(string $result, array $done, bool $shows): array
    {
        $page = $shows ? $this->site->homePage($this->package->manifest['shell']['version']) : ['is' => 'unknown', 'because' => 'The shell is beside the theme in use and draws nothing yet.'];
        if ($page['is'] === 'broken') {
            throw new \RuntimeException($page['because']);
        }

        return ['result' => $result, 'version' => $done['version'], 'theme' => $this->site->theme(), 'studio' => $this->host->studio()['releaseId'] ?? null, 'homePage' => $page];
    }
}
