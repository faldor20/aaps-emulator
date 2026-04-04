#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);
const ROOT_MARKERS = [
    'package.json',
    'README.md',
    join('scripts', 'replay-validation-report.mjs'),
    'test-data',
];
const USAGE = 'Usage: node scripts/run-rooted-vitest.mjs <test-file> [...test-file] [-- <extra vitest args>]';

/**
 * The wrapper resolves the physical worktree root before invoking Vitest so
 * package-script runs stay pinned to the active checkout instead of whichever
 * sibling repo pnpm or the shell happened to resolve first.
 */
function resolveInvocationDir() {
    const rawStartDir = process.env.INIT_CWD && process.env.INIT_CWD.length > 0
        ? process.env.INIT_CWD
        : process.cwd();

    try {
        return realpathSync(rawStartDir);
    } catch (error) {
        throw new Error(`Could not resolve invocation directory ${JSON.stringify(rawStartDir)}: ${error instanceof Error ? error.message : String(error)}`);
    }
}

function looksLikeProjectRoot(candidateDir) {
    return ROOT_MARKERS.every((marker) => existsSync(join(candidateDir, marker)));
}

function resolveProjectRoot(startDir) {
    let candidateDir = startDir;

    while (true) {
        if (looksLikeProjectRoot(candidateDir)) {
            return candidateDir;
        }

        const parentDir = resolve(candidateDir, '..');
        if (parentDir === candidateDir) {
            break;
        }
        candidateDir = parentDir;
    }

    throw new Error(
        `Could not resolve the aaps-emulator repo root from ${JSON.stringify(startDir)}. `
        + `Expected markers: ${ROOT_MARKERS.join(', ')}`,
    );
}

function isPathInside(rootDir, candidatePath) {
    const relativePath = relative(rootDir, candidatePath);
    return relativePath === '' || (!relativePath.startsWith(`..${sep}`) && relativePath !== '..' && !isAbsolute(relativePath));
}

function parseArgs(argv) {
    const separatorIndex = argv.indexOf('--');
    const testArgs = separatorIndex >= 0 ? argv.slice(0, separatorIndex) : argv;
    const extraVitestArgs = separatorIndex >= 0 ? argv.slice(separatorIndex + 1) : [];

    if (testArgs.length === 0) {
        throw new Error(`${USAGE}\nResolved root must be known before Vitest is started.`);
    }

    return {
        testArgs,
        extraVitestArgs,
    };
}

/**
 * Convert every test path to an absolute physical path up front so any bad
 * inputs fail before Vitest boots and potentially discovers tests in another
 * checkout.
 */
function resolveTestFiles(rootDir, testArgs) {
    return testArgs.map((testArg) => {
        const candidatePath = isAbsolute(testArg) ? testArg : resolve(rootDir, testArg);
        let resolvedPath;

        try {
            resolvedPath = realpathSync(candidatePath);
        } catch (error) {
            throw new Error(`Test path could not be resolved from root ${JSON.stringify(rootDir)}: ${JSON.stringify(testArg)} (${error instanceof Error ? error.message : String(error)})`);
        }

        if (!isPathInside(rootDir, resolvedPath)) {
            throw new Error(`Test path escapes the resolved root ${JSON.stringify(rootDir)}: ${JSON.stringify(resolvedPath)}`);
        }

        const stats = statSync(resolvedPath);
        if (!stats.isFile()) {
            throw new Error(`Test path is not a file under root ${JSON.stringify(rootDir)}: ${JSON.stringify(resolvedPath)}`);
        }

        return resolvedPath;
    });
}

function resolveVitestEntrypoint(rootDir) {
    try {
        return require.resolve('vitest/vitest.mjs', { paths: [rootDir] });
    } catch (error) {
        throw new Error(`Could not resolve Vitest from ${JSON.stringify(rootDir)}: ${error instanceof Error ? error.message : String(error)}`);
    }
}

function main() {
    const invocationDir = resolveInvocationDir();
    const rootDir = resolveProjectRoot(invocationDir);
    const { testArgs, extraVitestArgs } = parseArgs(process.argv.slice(2));
    const testFiles = resolveTestFiles(rootDir, testArgs);
    const vitestEntrypoint = resolveVitestEntrypoint(rootDir);

    // Print the resolved root every run so any workflow failure makes it obvious
    // which physical checkout the helper chose.
    console.error(`[run-rooted-vitest] root=${rootDir}`);
    console.error(`[run-rooted-vitest] tests=${testFiles.map((testFile) => basename(testFile)).join(', ')}`);

    const result = spawnSync(
        process.execPath,
        [vitestEntrypoint, 'run', '--root', rootDir, ...extraVitestArgs, ...testFiles],
        {
            cwd: rootDir,
            stdio: 'inherit',
            env: {
                ...process.env,
                INIT_CWD: rootDir,
            },
        },
    );

    if (result.error) {
        throw result.error;
    }

    if (result.signal) {
        throw new Error(`Vitest exited from signal ${result.signal}.`);
    }

    process.exit(result.status ?? 1);
}

try {
    main();
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
