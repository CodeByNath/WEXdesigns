<?php

namespace WEX\Deployment;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Window — the time in which someone watches a deployment on a live website (ADR 0066). One that is unverified stays in use only for so long as the
 * command that did it is running, and is taken back when the time is over or the command is stopped. An order names who watches and until when.
 */
final class Window
{
    /** Seconds from the start of the run to the end of the window, at most. */
    private const LONGEST = 7200;

    private bool $isStopped = false;

    private function __construct(private int $until)
    {
    }

    /** From an order that was read: null, or `supervisor` and `until`. Anything else is not a window. */
    public static function isOne(mixed $window): bool
    {
        if (!is_array($window)) {
            return false;
        }
        ksort($window);

        return array_keys($window) === ['supervisor', 'until'] && is_string($window['supervisor']) && trim($window['supervisor']) !== '' && is_string($window['until'])
            && preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ\z/', $window['until']) === 1 && strtotime($window['until']) !== false;
    }

    /** @param array{supervisor: string, until: string} $window */
    public static function open(array $window): self
    {
        $until = (int) strtotime($window['until']);
        if ($until <= time()) {
            throw new \RuntimeException("The window of this order ended at {$window['until']}. Nothing was changed.");
        }
        if ($until > time() + self::LONGEST) {
            throw new \RuntimeException('The window of this order ends more than two hours from now. Nothing was changed.');
        }
        // Without these a closed connection would end this command and leave the website as it is.
        if (!function_exists('pcntl_async_signals') || !function_exists('pcntl_signal')) {
            throw new \RuntimeException('PHP on this server cannot notice that the command is stopped (it has no pcntl), so nobody can watch here. Nothing was changed.');
        }
        $opened = new self($until);
        pcntl_async_signals(true);
        foreach ([SIGHUP, SIGINT, SIGTERM] as $signal) {
            pcntl_signal($signal, static function () use ($opened): void { $opened->isStopped = true; });
        }

        return $opened;
    }

    public function until(): int
    {
        return $this->until;
    }

    /** Why it ends now, or null. @param int $until of the deployment, which a later order does not make longer */
    public function whyOver(int $until): ?string
    {
        return $this->isStopped ? 'The command was stopped before anyone confirmed it.' : (time() >= $until ? 'Nobody confirmed it in time.' : null);
    }
}
