import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const SCRIPT_PATH = resolve(fileURLToPath(import.meta.url), '../replay-validation-report.mjs');
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOG_PATH = resolve(PROJECT_ROOT, 'test-data/analysis-v3.log');
const LEGACY_V2_LOG_PATH = resolve(PROJECT_ROOT, 'test-data/analysis.log');
const TEMP_BASAL_FIXTURE_PATH = resolve(PROJECT_ROOT, 'src/lib/fixtures/analysis-log.schema-v3.temp-basal.jsonl');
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
 * These integration tests exercise the public report CLI, which boots a fresh
 * vite-node worker on every invocation. Under Bun's default 5s per-test budget,
 * the multi-invocation cases can time out even when the script is healthy.
 */
const CLI_INTEGRATION_TIMEOUT_MS = 15_000;

/**
 * Run the report script through the same Node entrypoint the CLI uses.
 * A built-in process spawn keeps the regression portable across Bun and Vitest
 * without depending on package-manager-installed helpers in the outer checkout.
 */
function runReportScriptResult(args, fixturePath = LOG_PATH) {
    return spawnSync(REPORT_RUNTIME, [SCRIPT_PATH, fixturePath, ...args], {
        cwd: PROJECT_ROOT,
        encoding: 'utf8',
    });
}

function runReportScript(args, fixturePath = LOG_PATH) {
    const result = runReportScriptResult(args, fixturePath);

    if (result.status !== 0) {
        throw new Error(result.stderr || `report script exited with status ${result.status}`);
    }

    return result.stdout;
}

function runReportScriptFailure(args, fixturePath) {
    const result = runReportScriptResult(args, fixturePath);

    if (result.status === 0) {
        throw new Error(`expected report script to fail for ${fixturePath}`);
    }

    return result.stderr || result.stdout || `report script exited with status ${result.status}`;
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

/**
 * Split a real log into two dated files so the CLI exercises the same directory
 * path operators use locally instead of a synthetic inline import string.
 */
function splitFixtureTextIntoDatedFiles(content) {
    const lines = content.trim().split('\n');
    const pivot = Math.ceil(lines.length / 2);

    return {
        '2026-03-16.00.analysis.log': `${lines.slice(0, pivot).join('\n')}\n`,
        '2026-03-16.01.analysis.log': `${lines.slice(pivot).join('\n')}\n`,
    };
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

function withFixtureDirectory(files, callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'replay-validation-report-dir-'));

    try {
        for (const [name, content] of Object.entries(files)) {
            writeFileSync(join(tempDir, name), content);
        }
        return callback(tempDir);
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}

function pickComparableReportShape(report) {
    return {
        runtimeMode: report.runtime.mode,
        parityStatus: report.summary.parityStatus,
        emulationStatus: report.summary.emulationStatus,
        loggedFrameCount: report.summary.loggedFrameCount,
        firstOriginalDriftTime: report.summary.firstOriginalDriftTime,
        firstEmulatedDivergenceTime: report.summary.firstEmulatedDivergenceTime,
        warningSectionCounts: report.summary.warningSectionCounts,
        sections: report.sections,
        frames: report.frames,
    };
}

describe('replay-validation-report script', () => {
    it('produces machine-readable grouped sections and first-drift metadata', () => {
        const stdout = runReportScript(['--json']);
        const report = parseJsonFromCli(stdout);

        expect(report.fixturePath).toBe(LOG_PATH);
        expect(report.fixture.kind).toBe('file');
        expect(report.runtime.mode).toBe('exact_replay_supported');
        expect(report.grading.source).toBe('shared_validation_thresholds');
        expect(report.grading.runtime.band).toBe('supported');
        expect(report.grading.parity.band).toBe('out_of_band');
        expect(report.grading.emulation.band).toBe('not_run');
        expect(report.grading.overall.band).toBe('out_of_band');
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(typeof report.summary.firstOriginalDriftTime).toBe('number');
        expect(report.summary.firstOriginalDriftTimeIso).toBe(
            new Date(report.summary.firstOriginalDriftTime).toISOString(),
        );
        expect(report.inspection.support.level).toBe('guarded');
        expect(report.inspection.firstOriginalDrift.label).toBe('Replay vs logged baseline');
        expect(report.inspection.firstOriginalDrift.timeIso).toBe(report.summary.firstOriginalDriftTimeIso);
        expect(report.summary.maxAbsCurrentBasalDelta).toBe(0);
        expect(report.inspection.firstOriginalDrift.explanation.comparisons.originalVsLogged.deltas).toEqual([
            expect.objectContaining({ field: 'bg' }),
            expect.objectContaining({ field: 'eventualBG' }),
            expect.objectContaining({ field: 'iob' }),
        ]);
        expect(report.summary.unsupportedReasonCodes).toEqual([]);
        expect(Object.keys(report.summary.warningSectionCounts)).toEqual(SECTION_KEYS);
        expect(report.summary.warningSectionCounts.runtimeNotes).toBeGreaterThan(0);
        expect(report.summary.warningSectionCounts.originalParity).toBeGreaterThan(0);
        expect(report.sections.originalParity.map((warning) => warning.code)).toContain(
            'large_original_drift',
        );
    });

    it('converts legacy schema fixtures into structured validation-only unsupported reports', () => {
        const jsonReport = parseJsonFromCli(runReportScript(['--json'], LEGACY_V2_LOG_PATH));
        const textReport = runReportScript([], LEGACY_V2_LOG_PATH);

        expect(jsonReport.fixturePath).toBe(LEGACY_V2_LOG_PATH);
        expect(jsonReport.fixture.kind).toBe('file');
        expect(jsonReport.runtime.mode).toBe('validation_only_unsupported');
        expect(jsonReport.summary.parityStatus).toBe('runtime_unsupported');
        expect(jsonReport.summary.emulationStatus).toBe('not_run');
        expect(jsonReport.grading.overall.band).toBe('runtime_unsupported');
        expect(jsonReport.summary.warningSectionCounts.runtimeUnsupported).toBeGreaterThan(0);
        expect(jsonReport.sections.runtimeUnsupported).toEqual(expect.arrayContaining([
            expect.objectContaining({ code: 'runtime_replay_unsupported' }),
            expect.objectContaining({ code: 'legacy_schema_version' }),
        ]));
        expect(textReport).toContain('Runtime: validation_only_unsupported');
        expect(textReport).toContain('- replay parity: runtime_unsupported');
        expect(textReport).toContain('[legacy_schema_version] Unsupported analysis log schema version: 2. analysis.log v3 is required.');
    }, CLI_INTEGRATION_TIMEOUT_MS);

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
            expect(textReport).toContain('stop reason: Counterfactual emulation stopped because logged profile changed beneath overridden field: target_bg.');
            expect(textReport).toContain('emulation stopped (Counterfactual emulation stopped because logged profile changed beneath overridden field: target_bg.)');
        });
    }, CLI_INTEGRATION_TIMEOUT_MS);

    it('accepts ordered directory fixtures and keeps file-path report parity', () => {
        const datedFiles = splitFixtureTextIntoDatedFiles(readFileSync(LOG_PATH, 'utf8'));

        withFixtureDirectory({
            ...datedFiles,
            'fixture.json': JSON.stringify({ id: 'directory-smoke' }, null, 2),
        }, (fixturePath) => {
            const fileReport = parseJsonFromCli(runReportScript(['--json'], LOG_PATH));
            const directoryReport = parseJsonFromCli(runReportScript(['--json'], fixturePath));

            expect(directoryReport.fixturePath).toBe(fixturePath);
            expect(directoryReport.fixture.kind).toBe('directory');
            expect(fileReport.fixture.kind).toBe('file');
            expect(pickComparableReportShape(directoryReport)).toEqual(pickComparableReportShape(fileReport));
        });
    }, CLI_INTEGRATION_TIMEOUT_MS);

    it('fails loudly on empty directory fixtures', () => {
        withFixtureDirectory({
            'fixture.json': JSON.stringify({ id: 'empty-directory' }, null, 2),
        }, (fixturePath) => {
            const stderr = runReportScriptFailure(['--json'], fixturePath);

            expect(stderr).toContain('does not contain any .log or .jsonl files');
        });
    });

    it('fails loudly on mixed unsupported directory fixtures', () => {
        withFixtureDirectory({
            '2026-03-16.00.analysis.log': readFileSync(LOG_PATH, 'utf8').split('\n').slice(0, 1).join('\n'),
            'notes.txt': 'not an analysis log',
        }, (fixturePath) => {
            const stderr = runReportScriptFailure(['--json'], fixturePath);

            expect(stderr).toContain('contains unsupported entries');
            expect(stderr).toContain('notes.txt');
        });
    });

    it('produces human-readable grouped warning sections by default', () => {
        const stdout = runReportScript([]);

        expect(stdout).toContain('Replay Validation Report');
        expect(stdout).toContain(`Fixture: ${LOG_PATH}`);
        expect(stdout).toContain('Fixture kind: file');
        expect(stdout).toContain('Grade: out of band (parity out of band, emulation not run)');
        expect(stdout).toContain('Grade source: shared_validation_thresholds');
        expect(stdout).toContain('Frame localization: guarded confidence');
        expect(stdout).toContain('First-drift inspection:');
        expect(stdout).toContain('Replay vs logged baseline: drift detected');
        expect(stdout).toContain('Emulation vs replay: not run');
        expect(stdout).toContain('Runtime notes:');
        expect(stdout).toContain('Replay parity:');
        expect(stdout).toContain('first replay drift:');
        expect(stdout).toContain('[large_original_drift]');
        expect(stdout).toContain('Per-frame drift:');
    }, CLI_INTEGRATION_TIMEOUT_MS);
});
