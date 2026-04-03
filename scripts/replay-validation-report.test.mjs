import { describe, expect, it } from 'vitest';
import { execa } from 'execa';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const SCRIPT_PATH = resolve(fileURLToPath(import.meta.url), '../replay-validation-report.mjs');
const LOG_PATH = resolve(process.cwd(), 'test-data/analysis-v3.log');
const SECTION_KEYS = [
    'runtimeUnsupported',
    'runtimeNotes',
    'importFidelity',
    'checkpointContinuity',
    'originalParity',
    'emulatedDivergence',
    'pumpEnactment',
];

describe('replay-validation-report script', () => {
    it('produces machine-readable grouped sections and first-drift metadata', async () => {
        const { stdout } = await execa('node', [SCRIPT_PATH, LOG_PATH, '--json']);
        const report = JSON.parse(stdout);

        expect(report.fixturePath).toBe(LOG_PATH);
        expect(report.runtime.mode).toBe('exact_replay_supported');
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(typeof report.summary.firstOriginalDriftTime).toBe('number');
        expect(report.summary.firstOriginalDriftTimeIso).toBe(
            new Date(report.summary.firstOriginalDriftTime).toISOString(),
        );
        expect(report.inspection.support.level).toBe('guarded');
        expect(report.inspection.firstOriginalDrift.label).toBe('Original replay vs logged baseline');
        expect(report.inspection.firstOriginalDrift.timeIso).toBe(report.summary.firstOriginalDriftTimeIso);
        expect(report.inspection.firstOriginalDrift.explanation.comparisons.originalVsLogged.deltas).toEqual(expect.arrayContaining([
            expect.objectContaining({ field: 'currentBasal' }),
            expect.objectContaining({ field: 'duration' }),
        ]));
        expect(report.summary.unsupportedReasonCodes).toEqual([]);
        expect(Object.keys(report.summary.warningSectionCounts)).toEqual(SECTION_KEYS);
        expect(report.summary.warningSectionCounts.runtimeNotes).toBeGreaterThan(0);
        expect(report.summary.warningSectionCounts.originalParity).toBeGreaterThan(0);
        expect(report.sections.originalParity.map((warning) => warning.code)).toContain(
            'large_original_drift',
        );
    });

    it('produces human-readable grouped warning sections by default', async () => {
        const { stdout } = await execa('node', [SCRIPT_PATH, LOG_PATH]);

        expect(stdout).toContain('Replay Validation Report');
        expect(stdout).toContain(`Fixture: ${LOG_PATH}`);
        expect(stdout).toContain('Frame localization: guarded confidence');
        expect(stdout).toContain('First-drift inspection:');
        expect(stdout).toContain('Original replay vs logged baseline: drift detected');
        expect(stdout).toContain('Emulated branch vs original branch: not run');
        expect(stdout).toContain('Runtime notes:');
        expect(stdout).toContain('Original parity:');
        expect(stdout).toContain('first original drift:');
        expect(stdout).toContain('[large_original_drift]');
        expect(stdout).toContain('Per-frame drift:');
    });
});
