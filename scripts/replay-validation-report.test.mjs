import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const reportScriptPath = join(repoRoot, 'scripts', 'replay-validation-report.mjs');
const fixturePath = join(repoRoot, 'src', 'lib', 'fixtures', 'golden', 'multi-step-divergence.jsonl');

describe('replay-validation-report CLI', () => {
    it('reports emulated divergence when an override scenario is supplied', () => {
        const output = execFileSync(process.execPath, [
            reportScriptPath,
            '--json',
            '--override-start',
            '1710000000000',
            '--override-profile',
            '{"sens":38}',
            fixturePath,
        ], {
            cwd: repoRoot,
            encoding: 'utf8',
        });

        const report = JSON.parse(output);

        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
        expect(report.frames.some((frame) => frame.emulatedVsOriginal && frame.emulatedVsOriginal.matched === false)).toBe(true);
    });
});
