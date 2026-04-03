import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const SCRIPT_PATH = resolve(fileURLToPath(import.meta.url), '../replay-validation-report.mjs');
const LOG_PATH = resolve(process.cwd(), 'test-data/analysis-v3.log');
const TEMP_BASAL_FIXTURE_PATH = resolve(process.cwd(), 'src/lib/fixtures/analysis-log.schema-v3.temp-basal.jsonl');
const SECTION_KEYS = [
    'runtimeUnsupported',
    'runtimeNotes',
    'importFidelity',
    'checkpointContinuity',
    'originalParity',
    'emulatedDivergence',
    'pumpEnactment',
];

/**
 * The report script is a Node CLI. Call `node` explicitly so Bun test does not
 * recurse back into itself via `process.execPath`.
 */
const REPORT_RUNTIME = 'node';

/**
 * Run the report script through the same Node entrypoint the CLI uses.
 * A built-in process spawn keeps the regression portable across Bun and Vitest
 * without depending on package-manager-installed helpers in the outer checkout.
 */
function runReportScript(args, fixturePath = LOG_PATH) {
    const result = spawnSync(REPORT_RUNTIME, [SCRIPT_PATH, fixturePath, ...args], {
        cwd: process.cwd(),
        encoding: 'utf8',
    });

    if (result.status !== 0) {
        throw new Error(result.stderr || `report script exited with status ${result.status}`);
    }

    return result.stdout;
}

/**
 * Some host shells prepend banner lines before the JSON payload. The report itself
 * still emits valid JSON, so trim any leading preamble before parsing.
 */
function parseJsonFromCli(stdout) {
    const jsonStart = stdout.indexOf('{');
    return JSON.parse(jsonStart >= 0 ? stdout.slice(jsonStart) : stdout);
}

function buildCounterfactualStopFixtureText() {
    const lines = readFileSync(TEMP_BASAL_FIXTURE_PATH, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    const determineEvent = lines.find((line) => line.event === 'aps.determine_basal');

    if (!determineEvent) {
        throw new Error('temp-basal fixture is missing an aps.determine_basal event');
    }

    const makeFrame = (minutesLater, profilePatch = {}) => {
        const timestamp = determineEvent.timestamp + (minutesLater * 60_000);
        const glucose = determineEvent.inputs.glucoseStatus.glucose + minutesLater;

        return {
            ...determineEvent,
            timestamp,
            inputs: {
                ...determineEvent.inputs,
                currentTime: timestamp,
                glucoseStatus: {
                    ...determineEvent.inputs.glucoseStatus,
                    glucose,
                    delta: minutesLater,
                    short_avgdelta: minutesLater,
                    long_avgdelta: minutesLater,
                    date: timestamp,
                },
                profile: {
                    ...determineEvent.inputs.profile,
                    ...profilePatch,
                },
            },
        };
    };

    return [
        ...lines,
        makeFrame(5),
        makeFrame(10, { target_bg: 104 }),
        makeFrame(15, { target_bg: 104 }),
    ].map((line) => JSON.stringify(line)).join('\n');
}

function withFixtureFile(content, callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'replay-validation-report-'));
    const fixturePath = join(tempDir, 'fixture.jsonl');
    writeFileSync(fixturePath, content);

    try {
        return callback(fixturePath);
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}

describe('replay-validation-report script', () => {
    it('produces machine-readable grouped sections and first-drift metadata', () => {
        const stdout = runReportScript(['--json']);
        const report = parseJsonFromCli(stdout);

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

    it('surfaces counterfactual stop metadata in json and text output', () => {
        const fixtureText = buildCounterfactualStopFixtureText();

        withFixtureFile(fixtureText, (fixturePath) => {
            const overrideArgs = [
                '--json',
                '--override-start',
                String(JSON.parse(fixtureText.split('\n').find((line) => JSON.parse(line).event === 'aps.determine_basal')).timestamp),
                '--override-profile',
                JSON.stringify({ sens: 38, target_bg: 95 }),
            ];
            const jsonReport = parseJsonFromCli(runReportScript(overrideArgs, fixturePath));
            const textReport = runReportScript(overrideArgs.slice(1), fixturePath);

            expect(jsonReport.summary.emulationStatus).toBe('stopped_by_override_conflict');
            expect(jsonReport.summary.counterfactualStop).toMatchObject({
                status: 'stopped',
                reason: 'logged_profile_override_conflict',
                conflictingFields: ['target_bg'],
            });
            expect(jsonReport.summary.warningSectionCounts.emulatedDivergence).toBeGreaterThan(0);
            expect(jsonReport.frames.some((frame) => frame.counterfactualStop?.reason === 'logged_profile_override_conflict')).toBe(true);
            expect(textReport).toContain('emulation status: stopped_by_override_conflict');
            expect(textReport).toContain('counterfactual stop:');
            expect(textReport).toContain('stop reason: Counterfactual replay stopped because logged profile changed beneath overridden field: target_bg.');
            expect(textReport).toContain('emulated stopped (Counterfactual replay stopped because logged profile changed beneath overridden field: target_bg.)');
        });
    });

    it('produces human-readable grouped warning sections by default', () => {
        const stdout = runReportScript([]);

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
