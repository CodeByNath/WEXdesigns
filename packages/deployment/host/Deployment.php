<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Deployment — puts WEX on one website, or takes the last one back (ADR 0066).
 *
 * Each action has its own permission, asked each time, also for a package that is here already. All that can be refused is refused before anything
 * changes. What visitors see changes last. Then the home page is looked at, and there are three ways it can end:
 *
 * - `successful`: seen to be right, and noted as done.
 * - `failed`: the theme and the Studio from before are back.
 * - `unverified`: it could not be seen. It is in use but noted as waiting, never as done, until it is seen, confirmed by a person, or taken back.
 *
 * What is under way is noted first, so the next run also cleans up after one that was cut off. It deletes nothing, and writes no record but the
 * first Foundation and settings of a new website.
 *
 * The note: `done` is the deployment in place, `before` what was there ahead of it, `running` what one under way found, `waiting` one that is
 * unverified, with its own `done` and `before`; `starting` is true from the first try at a new website until it is done.
 */
final class Deployment
{
    private const ORDER   = 'wex-deployment-order@1';
    private const ACTIONS = ['new', 'connect', 'update', 'rollback', 'confirm', 'recover'];

    public function __construct(private Package $package, private WordPressSite $site, private HomePage $page, private ?Host $host)
    {
    }

    /** What is here. Changes nothing. @return array<string, mixed> */
    public function describe(): array
    {
        $note = $this->site->note();
        $why  = $this->host === null ? 'It has no host for WEX, so this is not known' : $this->whyNotNew($note);

        return [
            'target'    => $this->site->target(),
            'package'   => $this->package->digest,
            'version'   => $this->package->manifest['version'],
            'theme'     => $this->site->theme(),
            'deployed'  => $note['done'] ?? null,
            'waiting'   => $note['waiting']['done'] ?? null,
            'cutOff'    => isset($note['running']),
            'studio'    => $this->host?->studio(),
            'isNew'     => $why === null,
            'whyNotNew' => $why,
            'refusals'  => $this->refusals('new'),
        ];
    }

    /** @param array<string, mixed> $order @return array<string, mixed> */
    public function run(array $order): array
    {
        $this->checkOrder($order);
        $refusals = $this->refusals($order['action']);
        if ($refusals !== []) {
            throw new \RuntimeException(implode(' ', $refusals) . ' Nothing was changed.');
        }

        return $this->site->alone(function () use ($order): array {
            if ($order['action'] === 'recover') {
                return $this->recover();
            }
            $this->cleanUp();
            if ($order['action'] === 'rollback') {
                return $this->rollBack();
            }

            return isset($this->site->note()['waiting']) ? $this->settle($order) : $this->deploy($order);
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

    /** @return string[] why this package may not do that here, whatever state the website is in */
    private function refusals(string $action): array
    {
        $needs = $this->package->manifest['needs'];
        $why   = array_filter([$this->site->whyNot()]);
        if ($this->package->manifest['trial'] === true && !in_array($this->site->target()['environment'], ['local', 'development'], true)) {
            $why[] = 'This package was made to try out, for a local or development website only.';
        }
        // With a host that does not load, visitors still get their theme back.
        if ($action === 'recover') {
            return array_values($why);
        }
        if ($this->host === null) {
            $why[] = "This website has no host for WEX: nothing answers 'wex_deployment_host'.";
        }
        // What the package needs is no reason to keep it.
        if ($action === 'rollback') {
            return array_values($why);
        }
        $versions = $this->site->versions();
        foreach (['php' => 'PHP', 'wordpress' => 'WordPress'] as $id => $name) {
            if (version_compare($versions[$id], $needs[$id], '<')) {
                $why[] = "It needs {$name} {$needs[$id]} or later; this website has {$versions[$id]}.";
            }
        }
        if ($this->host !== null && ($missing = array_diff($needs['contracts'], $this->host->contracts())) !== []) {
            $why[] = 'The host of this website does not do yet: ' . implode(', ', $missing) . '.';
        }

        return array_values($why);
    }

    /** @param array<string, mixed> $note */
    private function whyNotNew(array $note): ?string
    {
        if (isset($note['done']) || isset($note['waiting'])) {
            return 'WEX is on it';
        }

        return $this->site->whyNotNew($this->host) ?? $this->host->whyNotNew($note['starting'] ?? false);
    }

    /** @param array<string, mixed> $order @return array<string, mixed> */
    private function deploy(array $order): array
    {
        $note   = $this->site->note();
        $done   = $note['done'] ?? null;
        $theme  = $this->site->theme();
        $shell  = $this->package->manifest['shell'];
        $action = $order['action'];
        // Only the very order that was done is a repeat. Any other, also with the same package, has to be allowed by itself.
        if ($done !== null && self::isOf($done, $this->package->digest, $order)) {
            return $this->again($done, $theme);
        }
        $this->refuse($order, $note, $theme);
        // The only three ways to the theme in use, each one allowed above.
        $shows = match ($action) {
            'new'     => true,
            'connect' => $order['replaces'] !== null,
            'update'  => $done['shows'],
        };

        $seen   = $this->page->look();
        $before = ['theme' => $theme, 'studio' => $this->host->studio()];
        $this->site->write(['running' => $before + ['to' => $shell['folder']], 'starting' => $action === 'new'] + $note);
        try {
            $this->site->placeTheme($shell['folder'], $this->package->shell());
            $release = $this->package->manifest['studio'];
            if (!self::isSameRelease($before['studio'], $release)) {
                $this->connect($release);
            }
            if ($action === 'new') {
                $this->start();
            }
            if ($shows) {
                $this->site->useTheme($shell['folder']);
            }
            $done = [
                'package' => $this->package->digest, 'version' => $this->package->manifest['version'], 'shell' => $shell['folder'], 'studio' => $release,
                'shows' => $shows, 'action' => $action, 'replaces' => $order['replaces'],
            ];
            // An update is not to blame for a page that was empty before it, or may have been.
            $mayBeEmpty = $action === 'new' || ($action === 'update' && !($seen['is'] === 'right' && $seen['draws']));
            $page       = $shows ? $this->page->lookForShell($shell['version'], $seen, $mayBeEmpty) : $this->page->look();
            $state      = ['done' => $done, 'before' => $before + ['done' => $note['done'] ?? null]];
            if ($shows ? $page['is'] === 'wrong' : ($seen['is'] === 'right' && $page['is'] !== 'right')) {
                throw new \RuntimeException($page['because']);
            }
            if ($shows && $page['is'] === 'unseen') {
                unset($note['running']);
                $this->site->write(['waiting' => $state + ['mayBeEmpty' => $mayBeEmpty], 'starting' => $action === 'new'] + $note);

                return $this->waiting($done, $page);
            }
            $this->site->write($state);

            return $this->report('done', 'successful', $done, $page);
        } catch (\Throwable $problem) {
            throw $this->undone($problem);
        }
    }

    /** Why this action may not be done in this state. @param array<string, mixed> $order @param array<string, mixed> $note */
    private function refuse(array $order, array $note, string $theme): void
    {
        ['action' => $action, 'replaces' => $replaces] = $order;
        $done = $note['done'] ?? null;
        $why  = null;
        if ($action === 'confirm') {
            $why = 'Nothing is waiting to be confirmed.';
        } elseif ($action === 'new' && ($reason = $this->whyNotNew($note)) !== null) {
            $why = "This is not a new website: {$reason}. " . ($done === null ? 'Connect' : 'Update') . ' it instead; that keeps what it has.';
        } elseif ($action === 'connect' && $done !== null && ($done['package'] !== $this->package->digest || $done['shows'] || $replaces === null)) {
            // Beside the theme first and then in its place, with the same package, is the one way on.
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

    /** The same order once more: a lost shell folder comes back, and nothing else changes. @param array<string, mixed> $done @return array<string, mixed> */
    private function again(array $done, string $theme): array
    {
        if ($done['shows'] && $theme !== $done['shell']) {
            throw new \RuntimeException("The theme was changed to {$theme} since. Nothing was changed: to have the shell again, choose its theme in WordPress.");
        }
        $this->site->placeTheme($done['shell'], $this->package->shell());
        $page = $done['shows'] ? $this->page->lookForShell($this->package->manifest['shell']['version'], null, true) : $this->page->look();
        if ($page['is'] === 'wrong') {
            throw new \RuntimeException("{$page['because']} This package was done here before and nothing was changed now. Use rollback or recover to go back.");
        }

        return $this->report('nothing to do', $page['is'] === 'right' ? 'successful' : 'unverified', $done, $page);
    }

    /** One that is unverified: look again, or take a person's word for it. @param array<string, mixed> $order @return array<string, mixed> */
    private function settle(array $order): array
    {
        $note = $this->site->note();
        ['done' => $done, 'before' => $before] = $note['waiting'];
        $isConfirmed = $order['action'] === 'confirm';
        if (!($isConfirmed ? $done['package'] === $this->package->digest : self::isOf($done, $this->package->digest, $order))) {
            throw new \RuntimeException("Version {$done['version']} is waiting here, unverified. Run its order again, confirm it, or roll it back first. Nothing was changed.");
        }
        $theme = $this->site->theme();
        if ($theme !== $done['shell']) {
            throw new \RuntimeException("The theme was changed to {$theme} since. Roll this package back: the theme stays. Nothing was changed.");
        }
        $this->site->placeTheme($done['shell'], $this->package->shell());
        $page = $this->page->lookForShell($this->package->manifest['shell']['version'], null, $note['waiting']['mayBeEmpty']);
        if ($page['is'] === 'wrong') {
            // No longer waiting, but under way: what was there comes back, now or with the next run.
            unset($note['waiting']);
            $this->site->write(['running' => ['theme' => $before['theme'], 'studio' => $before['studio'], 'to' => $done['shell']]] + $note);
            throw $this->undone(new \RuntimeException($page['because']));
        }
        if ($page['is'] === 'unseen' && !$isConfirmed) {
            return $this->waiting($done, $page);
        }
        $this->site->write(['done' => $done + ['seenBy' => $page['is'] === 'right' ? 'installer' : 'person'], 'before' => $before]);

        return $this->report('done', 'successful', $done, $page);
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

    /** Back by one: from what is in place, or from what is waiting. @return array<string, mixed> */
    private function rollBack(): array
    {
        $note = $this->site->note();
        ['done' => $done, 'before' => $before] = ($note['waiting'] ?? $note) + ['done' => null, 'before' => null];
        if ($done === null || $done['package'] !== $this->package->digest) {
            throw new \RuntimeException('This package is not the one in place here. Nothing was changed.');
        }
        if ($before === null) {
            throw new \RuntimeException('There is nothing noted to go back to. Nothing was changed.');
        }
        $theme = $this->site->theme();
        // Waiting and then another theme: that theme is someone's choice, and only the Studio is left to go back.
        $isShown = $done['shows'] && $theme === $done['shell'];
        if ($done['shows'] && !$isShown && !isset($note['waiting'])) {
            throw new \RuntimeException("The theme was changed to {$theme} since. Nothing was changed.");
        }
        if ($isShown && !$this->site->hasTheme($before['theme'])) {
            throw new \RuntimeException("The theme from before, {$before['theme']}, is gone. Nothing was changed. Use recover to get a theme of WordPress's own.");
        }
        $to   = $isShown ? $before['theme'] : $theme;
        $seen = $this->page->look();
        $this->site->write(['running' => ['theme' => $theme, 'studio' => $this->host->studio(), 'to' => $to, 'isBack' => true]] + $note);
        try {
            $this->putBack(['theme' => $to, 'studio' => $before['studio'], 'to' => $theme]);
            $page = $this->page->look();
            if ($seen['is'] === 'right' && $page['is'] === 'wrong') {
                throw new \RuntimeException("{$page['because']} That was with the theme and Studio from before.");
            }
            $this->site->write(array_filter(['done' => $before['done'], 'starting' => $note['starting'] ?? false]));
        } catch (\Throwable $problem) {
            throw $this->undone($problem);
        }

        return $this->wentBack('rolled back', $page, $before['done'] ?? null);
    }

    /**
     * For a website that does not work: a theme that is there, from the note alone, and the Studio from before as soon as the host can be asked. It
     * goes on where others refuse. A theme that someone chose, and that is there, stays.
     *
     * @return array<string, mixed>
     */
    private function recover(): array
    {
        $note = $this->site->note();
        $from = $note['waiting'] ?? $note;
        $done = $from['done'] ?? null;
        // A cut-off way forward is taken back. A cut-off way back is finished, so that one is not followed to where it came from.
        $running = isset($note['running']) && !isset($note['running']['isBack']) ? $note['running'] : null;
        $back    = $running ?? (isset($from['before']) ? $from['before'] + ['to' => $done['shows'] ? $done['shell'] : ''] : null);
        if ($back === null && $done === null) {
            throw new \RuntimeException('WEX noted nothing here to recover from. Nothing was changed.');
        }
        $theme = $this->site->theme();
        $shell = $back['to'] ?? $done['shell'];
        if ($theme === $shell || !$this->site->hasTheme($theme)) {
            $to = $back['theme'] ?? null;
            $to = $to !== null && $to !== $theme && $this->site->hasTheme($to) ? $to : $this->site->ownTheme();
            if ($to === null) {
                throw new \RuntimeException("There is no theme to go back to: not the one from before, and none of WordPress's own. Put one of them there and run this again.");
            }
            if ($to !== $theme) {
                $this->site->useTheme($to);
            }
        }
        $now  = $this->site->theme();
        $left = $running !== null ? array_diff_key($note, ['running' => 0]) : array_filter(['done' => $back['done'] ?? null, 'starting' => $note['starting'] ?? false]);
        if ($back !== null) {
            // The theme is right already, so for the next run only the Studio is left of this.
            $this->site->write(['running' => ['theme' => $now, 'studio' => $back['studio'], 'to' => '']] + $left);
            if ($this->host !== null) {
                try {
                    $this->cleanUp();
                } catch (\Throwable $problem) {
                    $isLeft = $problem->getMessage();
                }
            }
        }
        $page   = $this->page->look();
        $studio = isset($this->site->note()['running']) ? ($isLeft ?? 'The host did not load.') . ' The Studio from before comes back with the next run.' : null;

        return $this->wentBack('recovered', $page, $left['done'] ?? null, $studio);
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
            $page = $this->page->look();

            return new \RuntimeException("{$problem->getMessage()} The website has its theme and Studio from before." . ($page['is'] === 'wrong' ? " It does not work with them either: {$page['because']}" : ''), 0, $problem);
        } catch (\Throwable $second) {
            return new \RuntimeException("{$problem->getMessage()} PUTTING BACK FAILED TOO: {$second->getMessage()} Run this again, or recover, to put back the theme and Studio from before.", 0, $problem);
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

    /** @param array<string, mixed> $done @param array<string, mixed> $order */
    private static function isOf(array $done, string $package, array $order): bool
    {
        return $done['package'] === $package && $done['action'] === $order['action'] && $done['replaces'] === $order['replaces'];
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

    /** @param array<string, mixed> $done @param array<string, mixed> $page @return array<string, mixed> */
    private function waiting(array $done, array $page): array
    {
        return $this->report('waiting', 'unverified', $done, $page)
            + ['next' => 'It is in use but not done. Look at the website. Run the same order again to have it looked at again, or an order to confirm it, or one to roll it back.'];
    }

    /** @param array<string, mixed> $done @param array<string, mixed> $page @return array<string, mixed> */
    private function report(string $result, string $outcome, array $done, array $page): array
    {
        return [
            'outcome' => $outcome, 'result' => $result, 'version' => $done['version'], 'theme' => $this->site->theme(), 'studio' => $this->host->studio()['releaseId'] ?? null,
            'homePage' => ['is' => $page['is'], 'because' => $page['because']],
        ];
    }

    /** @param array<string, mixed> $page @param array<string, mixed>|null $done @return array<string, mixed> */
    private function wentBack(string $result, array $page, ?array $done, ?string $left = null): array
    {
        return [
            'outcome' => $page['is'] === 'right' && $left === null ? 'successful' : 'unverified', 'result' => $result, 'version' => $done['version'] ?? null,
            'theme' => $this->site->theme(), 'studio' => $this->host?->studio()['releaseId'] ?? null, 'homePage' => ['is' => $page['is'], 'because' => $page['because']],
        ] + ($left === null ? [] : ['left' => $left]);
    }
}
