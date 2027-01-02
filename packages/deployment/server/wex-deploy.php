<?php
/**
 * wex-deploy — the one way in to a package (ADR 0066). It is NOT in the package: whoever manages the server puts this file there, once, from an
 * approved commit of WEX, outside the website's public files and outside any package.
 *
 *   wp eval-file wex-deploy.php describe <package folder> <approved digest>
 *   wp eval-file wex-deploy.php run <package folder> <order.json>
 *
 * The approved digest comes from outside the package too: said here, or in the order. Nothing of the package is run until its manifest has that
 * digest and every file is the one the manifest names, no more and no less. What is run then is what was checked, from memory: a file changed in
 * between is not read again. The files of a kit are only hashed here, and again where the library gets them.
 *
 * It ends with 0 for `successful`, 1 for `failed` and 2 for `unverified`. It has no namespace, as WP-CLI runs the text of this file. It has no
 * address on the web.
 */
if (!defined('ABSPATH') || !defined('WP_CLI') || !WP_CLI) {
    exit;
}

(static function (array $words): void {
    $digestOf = static fn(string $contents): string => 'sha384-' . base64_encode(hash('sha384', $contents, true));

    /** @return array{digest: string, manifest: array<string, mixed>, files: array<string, string>, root: string} contents by path, all of them checked */
    $check = static function (string $folder, string $approved) use ($digestOf): array {
        $root = realpath($folder);
        if ($root === false || !is_dir($root)) {
            throw new RuntimeException('There is no package in that folder.');
        }
        if (preg_match('~^sha384-[A-Za-z0-9+/]{64}\z~', $approved) !== 1) {
            throw new RuntimeException('Say which package is approved, by its digest.');
        }
        $files = $big = [];
        foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::SELF_FIRST) as $item) {
            $path = str_replace('\\', '/', substr($item->getPathname(), strlen($root) + 1));
            if ($item->isLink() || (!$item->isDir() && !$item->isFile())) {
                throw new RuntimeException("This package has something that is not a file: {$path}. Nothing of it was run.");
            }
            // Pictures and videos of a kit are never run, and too much to hold. What is used of them is checked once more where it is then.
            if ($item->isFile() && str_starts_with($path, 'kit/files/')) {
                $digest = hash_file('sha384', $item->getPathname(), true);
                $big[$path] = is_string($digest) ? 'sha384-' . base64_encode($digest) : throw new RuntimeException("{$path} of this package could not be read. Nothing of it was run.");
            } elseif ($item->isFile()) {
                $contents = file_get_contents($item->getPathname());
                $files[$path] = is_string($contents) ? $contents : throw new RuntimeException("{$path} of this package could not be read. Nothing of it was run.");
            }
        }
        $text = $files['manifest.json'] ?? throw new RuntimeException('This package has no manifest. Nothing of it was run.');
        unset($files['manifest.json']);
        // Before a word of the manifest is believed.
        if (!hash_equals($approved, $digestOf($text))) {
            throw new RuntimeException('This is not the approved package. Nothing of it was run.');
        }
        $manifest = json_decode($text, true);
        if (!is_array($manifest) || ($manifest['schema'] ?? null) !== 'wex-deployment@1' || !is_array($manifest['files'] ?? null)) {
            throw new RuntimeException('This package is not one that this wex-deploy knows. Nothing of it was run.');
        }
        $there = array_map($digestOf, $files) + $big;
        $named = $manifest['files'];
        ksort($there);
        ksort($named);
        if ($there !== $named) {
            throw new RuntimeException('The files of this package are not what its manifest says. Nothing of it was run. Get it again.');
        }

        return ['digest' => $approved, 'manifest' => $manifest, 'files' => $files, 'root' => $root];
    };

    try {
        [$does, $folder, $with] = count($words) === 3 && in_array($words[0], ['describe', 'run'], true)
            ? $words : throw new RuntimeException('Say: describe <package> <digest>, or run <package> <order.json>.');
        $order = null;
        if ($does === 'run') {
            $file  = realpath($with);
            $order = $file !== false && is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
            if (!is_array($order) || !is_string($order['package'] ?? null)) {
                throw new RuntimeException('The order could not be read.');
            }
            // A package cannot approve itself.
            if (str_starts_with($file, realpath($folder) . DIRECTORY_SEPARATOR)) {
                throw new RuntimeException('The order is in the package. It has to come from who approved it.');
            }
        }
        $package = $check($folder, $order['package'] ?? $with);
        foreach ($package['files'] as $path => $contents) {
            if (str_starts_with($path, 'host/')) {
                if (!str_ends_with($path, '.php') || !str_starts_with($contents, '<?php')) {
                    throw new RuntimeException("{$path} is not a part of an installer.");
                }
                // The bytes that were checked, and not the file again.
                eval(substr($contents, 5));
            }
        }
        $host   = apply_filters('wex_deployment_host', null);
        $work   = new \WEX\Deployment\Deployment(
            new \WEX\Deployment\Package($package['digest'], $package['manifest'], $package['files'], $package['root']),
            new \WEX\Deployment\WordPressSite(),
            new \WEX\Deployment\HomePage(),
            $host instanceof \WEX\Deployment\Host ? $host : null,
            new \WEX\Deployment\MediaPlace()
        );
        $answer = $order === null ? $work->describe() : $work->run($order);
        fwrite(STDOUT, json_encode($answer, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
    } catch (Throwable $problem) {
        fwrite(STDOUT, json_encode(['outcome' => 'failed', 'because' => $problem->getMessage()], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
        fwrite(STDERR, $problem->getMessage() . "\n");
        exit(1);
    }
    if (($answer['outcome'] ?? null) === 'unverified') {
        exit(2);
    }
})(array_values($args ?? []));
