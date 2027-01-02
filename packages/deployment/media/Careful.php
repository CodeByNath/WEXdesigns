<?php

namespace WEX\Media;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Careful — keeps files, registry and the host's records the same story, whatever stops in between (ADR 0067). What is under way is noted first, and
 * the note goes once it is known how that ended.
 *
 * Nobody gets a file before it is public for good: a record that visitors see makes its files public after the host has stored it, never before. If
 * the server stops between those two, the next request ends it from what the host has stored: of the Studio, of any page, or for the file itself.
 */
final class Careful
{
    /** Seconds that a database may still need to end what it was told by a server that stopped. */
    private const DOUBT = 60;
    /** Whether the host failed to store something in this very process. What it says here may then have what was never stored in it. */
    private static bool $isUnsure = false;

    /** @param callable(string[]): ?array<string, list<array{place: string, published: bool}>> $uses where each of these ids is used, or null when nobody can tell */
    public function __construct(private readonly Registry $registry, private readonly Files $files, private $uses)
    {
    }

    /** Changes this one alone, with a note of it. */
    public function with(string $id, callable $work): mixed
    {
        return $this->registry->alone(function () use ($id, $work): mixed {
            $this->settle();
            $asset = $this->registry->read()['assets'][$id] ?? null;

            return $this->adding($asset === null ? [] : [$id => Types::publicName($asset)], $work);
        });
    }

    /** With a note of files that are changed or, when they are not in the registry at the end, go. @param array<string, string> $names the public name of each, by id */
    public function adding(array $names, callable $work): mixed
    {
        return $this->registry->alone(function () use ($names, $work): mixed {
            $names === [] || $this->registry->note($this->registry->unfinished() + array_map(static fn(string $name): array => ['name' => $name, 'isStored' => false], $names));
            try {
                return $work();
            } finally {
                // What was done is done; this part is done again next time.
                self::quietly($this->settle(...));
            }
        });
    }

    /** Changes one that nothing uses. The host is asked while nobody can store a record that names it. Not knowing is a no. */
    public function unused(string $id, callable $work): mixed
    {
        return $this->registry->alone(function () use ($id, $work): mixed {
            $this->settle();
            if ($this->registry->unfinished()[$id]['isStored'] ?? false) {
                throw new Refused(409, 'Something that has this was being stored when the server stopped. Try again in a minute.');
            }

            return $this->with($id, function () use ($id, $work): mixed {
                $places = $this->usesOf($id);
                if ($places === null) {
                    throw new Refused(409, 'It is not known where this is used, so it stays as it is.');
                }
                if ($places !== []) {
                    throw self::used(array_column($places, 'place'));
                }

                return $this->registry->change($work);
            });
        });
    }

    /**
     * The host stores a record with these files, which were checked under the same lock. For one that visitors see they are made ready in private first,
     * so that what cannot be made public stops it, and are public once `$write` is done.
     *
     * @template T
     * @param array<string, string> $names the public name of each, by id @param callable(): T $write @return T
     */
    public function storing(array $names, bool $isPublic, callable $write): mixed
    {
        $left = $this->registry->unfinished();
        $now  = array_map(static fn(string $name): array => ['name' => $name, 'isStored' => true, 'since' => time()], $names);
        // With a file that is made ready there is always a note, so that it does not stay.
        $now === [] || $this->registry->note($now + $left);
        try {
            if ($isPublic) {
                foreach ($names as $id => $name) {
                    $this->files->prepare($id, $name);
                }
            }
            $answer = $write();
        } catch (\Throwable $problem) {
            self::$isUnsure = true;
            // The host ended its work, so the next process can believe what it finds; not for one that was in doubt before.
            $now === [] || self::quietly(fn() => $this->registry->note(array_map(static fn(string $id): array => ['isOver' => !isset($left[$id])] + $now[$id], array_combine(array_keys($now), array_keys($now))) + $left));
            throw $problem;
        }
        $now === [] || self::quietly(function () use ($names, $isPublic, $left): void {
            if ($isPublic) {
                $this->release($names);
                $left = array_diff_key($left, $names);
            }
            $this->registry->note($left);
        });

        return $answer;
    }

    /** Whether anyone may have it: it is public, or a record that is stored and published names it and only the last step is missing. @param array<string, mixed> $asset */
    public function isPublic(array $asset): bool
    {
        return $asset['public'] || (($this->registry->unfinished()[$asset['id']]['isStored'] ?? false) && $this->isShown($this->usesOf($asset['id'])));
    }

    /** Ends what was cut off, as far as it is known how that ended. */
    public function settle(): void
    {
        if (self::$isUnsure || $this->registry->unfinished() === []) {
            return;
        }
        $this->registry->alone(function (): void {
            $left = [];
            foreach ($this->registry->unfinished() as $id => $one) {
                try {
                    $this->end($id, $one) || $left[$id] = $one;
                } catch (\Throwable $problem) {
                    error_log("WEX Media: {$problem->getMessage()}");
                    $left[$id] = $one;
                }
            }
            $this->registry->note($left);
        });
    }

    /** The same for a visitor's request, which never waits for someone who is changing something. */
    public function settleNow(): void
    {
        try {
            $this->registry->alone(function (): void {
                $this->settle();
                // The mark may have been left without a note.
                $this->registry->unfinished() === [] && $this->registry->note([]);
            }, 0);
        } catch (Refused) {
        }
    }

    public function knowsUses(): bool
    {
        return ($this->uses)([]) !== null;
    }

    /** Makes the files what the registry says, or for a record what the host published. @param array<string, mixed> $one @return bool whether that is known for good */
    private function end(string $id, array $one): bool
    {
        $asset = $this->registry->read()['assets'][$id] ?? null;
        if ($asset === null) {
            $this->files->unpublish($one['name']);
            $this->files->remove($id);

            return true;
        }
        $isInDoubt = $one['isStored'] && !($one['isOver'] ?? false) && ($one['since'] ?? 0) > time() - self::DOUBT;
        if (!$asset['public'] && $one['isStored']) {
            $places = $this->usesOf($id);
            if ($places === null) {
                return false;
            }
            if ($this->isShown($places)) {
                $this->release([$id => $one['name']]);

                return true;
            }
        }
        $asset['public'] ? $this->files->publish($id, $one['name']) : $this->files->unpublish($one['name']);

        return !$isInDoubt;
    }

    /** The registry first: then the files are public however this ends. @param array<string, string> $names by id */
    private function release(array $names): void
    {
        $this->registry->change(static function (array $all) use ($names): array {
            foreach ($names as $id => $name) {
                if (isset($all['assets'][$id]) && !$all['assets'][$id]['public']) {
                    [$all] = Registry::put($all, ['public' => true] + $all['assets'][$id]);
                }
            }

            return [$all, null];
        });
        foreach ($names as $id => $name) {
            $this->files->publish($id, $name);
        }
    }

    /** @return list<array{place: string, published: bool}>|null where it is used, or null when nobody can tell */
    private function usesOf(string $id): ?array
    {
        $places = ($this->uses)([$id])[$id] ?? null;
        foreach (is_array($places) ? $places : [] as $one) {
            if (!is_array($one) || !is_string($one['place'] ?? null) || !is_bool($one['published'] ?? null)) {
                return null;
            }
        }

        // An id that was left out is not an answer.
        return is_array($places) ? array_values($places) : null;
    }

    /** @param list<array{place: string, published: bool}>|null $places */
    private function isShown(?array $places): bool
    {
        return in_array(true, array_column($places ?? [], 'published'), true);
    }

    /** @param string[] $places */
    private static function used(array $places): Refused
    {
        $more = count($places) > 3 ? ' and ' . (count($places) - 3) . ' more' : '';

        return new Refused(409, 'This is in use: ' . implode(', ', array_slice($places, 0, 3)) . "{$more}. Take it out there first.", ['uses' => $places]);
    }

    private static function quietly(callable $work): void
    {
        try {
            $work();
        } catch (\Throwable $problem) {
            error_log("WEX Media: {$problem->getMessage()}");
        }
    }
}
