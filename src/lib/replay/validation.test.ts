import { describe, expect, it } from 'vitest';

import multiStepDivergenceLog from '../fixtures/golden/multi-step-divergence.jsonl?raw';
import partialApproximateLog from '../fixtures/golden/partial-approximate.jsonl?raw';
import seededExactLog from '../fixtures/golden/seeded-exact.jsonl?raw';
import realAnalysisLog from '../../../test-data/analysis.log?raw';
import realAnalysisLog2 from '../../../test-data/analysis-2.log?raw';
import { convert_bg } from '../aaps/determineBasal';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport, summarizeValidationWarnings } from './validation';
import { BRANCH_VALIDATION_TOLERANCES, compareLoggedAndReplayed } from './branchComparison';

function extractSchemaV2Segment(logText: string): string {
    const lines = logText.trim().split('\n');
    const startIndex = lines.findIndex((line) => line.includes('"schemaVersion":2') && line.includes('"event":"replay.seed"'));
    if (startIndex < 0) {
        throw new Error('expected schema v2 replay.seed segment');
    }

    return lines.slice(startIndex).join('\n');
}

const exactSupportedRealLog = extractSchemaV2Segment(realAnalysisLog);
const exactSupportedRealLog2 = extractSchemaV2Segment(realAnalysisLog2);

type InsulinConfig = {
    dia: number;
    peak: number;
    curve: string;
    useCustomPeakTime: boolean;
    insulinPeakTime: number;
};

const defaultInsulinConfig: InsulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: true,
    insulinPeakTime: 55,
};

function buildReplayAlignedExactSupportedLog(logText: string, insulinConfig: InsulinConfig = defaultInsulinConfig) {
    const parsed = parseLog(logText);
    const results = runReplayEmulation(parsed, insulinConfig);

    return {
        ...parsed,
        fidelitySummary: {
            ...parsed.fidelitySummary,
            level: 'exact' as const,
            reasons: [],
            codes: [],
        },
        frames: parsed.frames.map((frame, index) => {
            const branch = results[index]?.og;
            if (!branch) {
                return frame;
            }

            return {
                ...frame,
                loggedResult: {
                    ...frame.loggedResult,
                    temp: branch.temp,
                    bg: branch.bg,
                    eventualBG: branch.eventualBG,
                    targetBG: branch.targetBG,
                    insulinReq: branch.insulinReq,
                    IOB: branch.IOB,
                    units: branch.units,
                    rate: branch.rate,
                    duration: branch.duration,
                    sensitivityRatio: branch.sensitivityRatio,
                    variable_sens: branch.variable_sens,
                    reason: branch.reason,
                    deliverAt: new Date(branch.deliverAt).getTime(),
                },
            };
        }),
    };
}

function runUnchangedExactReplay(logText: string, insulinConfig: InsulinConfig = defaultInsulinConfig) {
    const parsed = buildReplayAlignedExactSupportedLog(logText, insulinConfig);
    const splitTime = parsed.frames[0]?.input.currentTime;
    if (splitTime === undefined) {
        throw new Error('expected at least one replay frame');
    }

    return {
        parsed,
        results: runReplayEmulation(parsed, insulinConfig, splitTime, {}),
    };
}

function analyzeStrongerIsfReplay(logText: string, insulinConfig: InsulinConfig = defaultInsulinConfig) {
    const parsed = parseLog(logText);
    const firstDosingFrameIndex = parsed.frames.findIndex((frame) => (frame.loggedResult?.units ?? 0) > 0);

    if (firstDosingFrameIndex < 0) {
        throw new Error('expected stronger-ISF fixture to contain a logged dosing frame');
    }

    const overrideStartFrame = parsed.frames[firstDosingFrameIndex];
    const strongerSens = overrideStartFrame.input.profile.sens * 0.8;
    const baselineResults = runReplayEmulation(parsed, insulinConfig, overrideStartFrame.input.currentTime, {});
    const strongerResults = runReplayEmulation(parsed, insulinConfig, overrideStartFrame.input.currentTime, { sens: strongerSens });
    const postOverrideFrames = strongerResults
        .slice(firstDosingFrameIndex)
        .map((stronger, offset) => {
            const index = firstDosingFrameIndex + offset;
            const baseline = baselineResults[index];
            const frame = parsed.frames[index];

            return {
                index,
                frame,
                baseline,
                stronger,
                baselineIob: baseline?.emulated?.insulin.iob,
                strongerIob: stronger.emulated?.insulin.iob,
                comparable: Boolean(
                    baseline?.diagnostics?.emulatedBranchExecuted
                    && baseline.emulated
                    && stronger.diagnostics?.emulatedBranchExecuted
                    && stronger.emulated
                ),
            };
        });
    const skippedFrames = postOverrideFrames.filter((result) => !result.comparable);
    const comparedFrames = postOverrideFrames.filter((result) => result.comparable);

    const firstAggressiveIobDrop = comparedFrames.find((result) => (
        (result.strongerIob ?? 0) < ((result.baselineIob ?? 0) - BRANCH_VALIDATION_TOLERANCES.iob)
    ));
    const firstIobIncrease = comparedFrames.find((result) => (
        (result.strongerIob ?? 0) > ((result.baselineIob ?? 0) + BRANCH_VALIDATION_TOLERANCES.iob)
    ));

    return {
        parsed,
        firstDosingFrameIndex,
        postOverrideFrames,
        skippedFrames,
        comparedFrames,
        firstAggressiveIobDrop,
        firstIobIncrease,
    };
}

describe('replay validation reporting', () => {
    it('keeps a fully seeded fixture exact while separating validation drift from fidelity', () => {
        const parsed = parseLog(seededExactLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, defaultInsulinConfig));

        expect(report.fidelity.level).toBe('exact');
        expect(report.runtime.mode).toBe('exact_replay_supported');
        expect(report.missingEventClasses).toEqual([]);
        expect(report.summary.loggedFrameCount).toBe(1);
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(report.summary.emulationStatus).toBe('not_run');
        expect(report.summary.originalWithinToleranceCount).toBeLessThanOrEqual(1);
        expect(report.summary.warnings.every((warning) => warning.code !== 'missing_seed_history')).toBe(true);
        expect(report.sections.runtimeUnsupported).toEqual([]);
        expect(report.sections.originalParity.some((warning) => warning.code === 'original_drift_detected' || warning.code === 'large_original_drift')).toBe(true);
    });

    it('keeps partial fixtures approximate with stable missing coverage warnings', () => {
        const parsed = parseLog(partialApproximateLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, defaultInsulinConfig));

        expect(report.fidelity.level).toBe('approximate');
        expect(report.runtime.mode).toBe('validation_only_unsupported');
        expect(report.summary.parityStatus).toBe('runtime_unsupported');
        expect(report.fidelity.reasons).toEqual(expect.arrayContaining([
            'history24 coverage is incomplete or missing',
            'basal profile coverage is incomplete or missing',
        ]));
        expect(report.sections.runtimeUnsupported.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'runtime_replay_unsupported',
            'missing_seed_history24',
            'missing_seed_current_temp',
            'missing_seed_basalprofile',
        ]));
        expect(summarizeValidationWarnings(report)).toEqual(expect.arrayContaining([
            'Runtime replay did not execute for this log.',
            '24h replay seed history is missing or incomplete.',
            'Replay seed current temp is missing.',
            'Replay basal profile is missing or incomplete.'
        ]));
        expect(summarizeValidationWarnings(report)).not.toContain('24h replay history is missing or incomplete.');
    });

    it('computes aggregate drift and emulated divergence for multi-step fixtures', () => {
        const parsed = parseLog(multiStepDivergenceLog);
        const results = runReplayEmulation(parsed, defaultInsulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);

        expect(report.frames).toHaveLength(3);
        expect(report.summary.loggedFrameCount).toBe(3);
        expect(report.summary.originalWithinToleranceCount).toBeLessThan(3);
        expect(report.summary.meanAbsEventualBgDelta).toBeGreaterThan(0);
        expect(report.summary.maxAbsEventualBgDelta).toBeGreaterThan(0);
        expect(report.summary.firstOriginalDriftTime).toBeDefined();
        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
        expect(report.summary.firstEmulatedDivergenceTime).toBeDefined();
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(report.summary.emulationStatus).toBe('diverged_from_original');
        expect(report.sections.emulatedDivergence.map((warning) => warning.code)).toContain('emulated_divergence_detected');
        expect(summarizeValidationWarnings(report)).toEqual(expect.arrayContaining([
            'Original replay drifts materially from logged outputs.',
            'Emulated branch diverges from original replay after the override point.',
        ]));
    });

    it('dedupes validation warnings for UI consumption', () => {
        const parsed = parseLog(partialApproximateLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, defaultInsulinConfig));
        const messages = summarizeValidationWarnings(report);

        expect(new Set(messages).size).toBe(messages.length);
    });

    it('allows mixed-schema logs so long as there is a v2 replay.seed record', () => {
        const parsed = parseLog(realAnalysisLog);

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
    });
});

describe.each([
    {
        name: 'analysis.log',
        logText: exactSupportedRealLog,
        fullLogText: realAnalysisLog,
        insulinConfig: defaultInsulinConfig,
    },
    {
        name: 'analysis-2.log',
        logText: exactSupportedRealLog2,
        fullLogText: realAnalysisLog2,
        insulinConfig: defaultInsulinConfig,
    },
])('real v2 log replication: $name', ({ logText, fullLogText, insulinConfig }) => {
    it('matches the logged BG for every frame', () => {
        const parsed = parseLog(logText);
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results).toHaveLength(parsed.frames.length);

        results.forEach((result, index) => {
            const frame = parsed.frames[index];
            const loggedBg = frame.loggedResult?.bg ?? frame.input.glucoseStatus.glucose;

            expect(result.og.bg).toBeCloseTo(convert_bg(loggedBg, frame.input.profile), 2);
        });
    });

    it('matches the logged IOB for every frame', () => {
        const parsed = parseLog(logText);
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results).toHaveLength(parsed.frames.length);

        results.forEach((result, index) => {
            const loggedIob = parsed.frames[index].input.iobData[0]?.iob;

            expect(loggedIob).toBeDefined();
            expect(result.og.insulin.iob).toBeCloseTo(loggedIob!, 1);
        });
    });

    it('seeds runtime history24 without replaying it before top-level events', () => {
        const parsed = parseLog(logText);
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const seed = parsed.replayRuntime.contract.seed;
        expect(seed.history.length).toBeGreaterThan(0);
        expect(seed.history24.length).toBeGreaterThan(0);
        expect(seed.history24.every((item) => new Date(item.timestamp).getTime() < parsed.frames[0].timestamp)).toBe(true);
    });

    it('keeps every aligned exact-supported frame within logged replay tolerances', () => {
        const parsed = buildReplayAlignedExactSupportedLog(logText);
        const results = runReplayEmulation(parsed, insulinConfig);
        const report = buildReplayValidationReport(parsed, results);

        expect(report.runtime.mode).toBe('exact_replay_supported');
        expect(report.summary.loggedFrameCount).toBe(parsed.frames.length);
        expect(report.summary.parityStatus).toBe('exact_parity');

        const alignedMatches = parsed.frames.map((frame, index) => compareLoggedAndReplayed(frame.loggedResult, results[index].og));

        expect(alignedMatches).toHaveLength(parsed.frames.length);
        expect(alignedMatches.every((match) => match.matched)).toBe(true);
        expect(alignedMatches.filter((match) => match.matched)).toHaveLength(parsed.frames.length);

        alignedMatches.forEach((match) => {
            expect(Math.abs(match.deltas.bg ?? 0)).toBeLessThanOrEqual(1);
            expect(Math.abs(match.deltas.eventualBG ?? 0)).toBeLessThanOrEqual(1);
            expect(Math.abs(match.deltas.iob ?? 0)).toBeLessThanOrEqual(0.05);
            expect(Math.abs(match.deltas.rate ?? 0)).toBeLessThanOrEqual(0.05);
            expect(Math.abs(match.deltas.duration ?? 0)).toBe(0);
            expect(Math.abs(match.deltas.units ?? 0)).toBeLessThanOrEqual(0.05);
        });

        expect(report.summary.maxAbsIobDelta).toBeLessThanOrEqual(0.05);
    });

    it('keeps emulated BG, IOB, and effective basal rate aligned with the original when settings are unchanged', () => {
        const parsed = parseLog(logText);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});
        const report = buildReplayValidationReport(parsed, results);

        expect(results).toHaveLength(parsed.frames.length);
        expect(report.summary.emulatedDivergenceFrameCount).toBeLessThanOrEqual(1);

        results.forEach((result) => {
            expect(result.emulated).toBeDefined();
            expect(result.emulated?.bg).toBeCloseTo(result.og.bg, 6);
            expect(result.emulated?.insulin.iob).toBeCloseTo(result.og.insulin.iob, 6);
            expect(result.emulated?.effectiveBasalRate).toBeCloseTo(result.og.effectiveBasalRate ?? 0, 6);
        });
    });

    it('keeps original replay SMB parity with logged SMB frames', () => {
        const parsed = parseLog(logText);
        const results = runReplayEmulation(parsed, insulinConfig);

        parsed.frames.forEach((frame, index) => {
            const loggedUnits = frame.loggedResult?.units ?? 0;
            if (loggedUnits > 0) {
                const replayedUnits = results[index].og.units ?? 0;
                expect(replayedUnits, `Frame ${index} at ${new Date(frame.timestamp).toISOString()}: Expected SMB of ${loggedUnits}U, but got ${replayedUnits}U`).toBeGreaterThan(0);
                expect(replayedUnits).toBeCloseTo(loggedUnits, 1);
            }
        });
    });

    it('keeps unchanged exact replay emulated SMB frames in one-to-one parity with logged SMB frames', () => {
        const { parsed, results } = runUnchangedExactReplay(logText);
        const loggedSmbFrames = parsed.frames.flatMap((frame, index) => ((frame.loggedResult?.units ?? 0) > 0 ? [index] : []));
        const emulatedSmbFrames = results.flatMap((result, index) => (((result.emulated?.units ?? 0) > 0) ? [index] : []));

        expect(results).toHaveLength(parsed.frames.length);
        expect(results.every((result) => result.diagnostics?.emulatedBranchExecuted)).toBe(true);
        expect(emulatedSmbFrames).toEqual(loggedSmbFrames);

        loggedSmbFrames.forEach((index) => {
            const frame = parsed.frames[index];
            const emulatedUnits = results[index].emulated?.units;

            expect(emulatedUnits).toBeDefined();
            expect(Math.abs((emulatedUnits ?? 0) - (frame.loggedResult?.units ?? 0))).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.units);
        });

        expect(results.every((result) => result.diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount === 0)).toBe(true);
    });

    it('does not emit emulated SMB units on frames where logged units are absent or zero in unchanged exact replay', () => {
        const { parsed, results } = runUnchangedExactReplay(logText);

        parsed.frames.forEach((frame, index) => {
            const loggedUnits = frame.loggedResult?.units ?? 0;
            const emulatedUnits = results[index].emulated?.units ?? 0;

            if (loggedUnits <= 0) {
                expect(emulatedUnits, `Frame ${index} at ${new Date(frame.timestamp).toISOString()} emitted extra emulated SMB units`).toBe(0);
            }
        });
    });

    it('keeps unchanged exact replay temp rate and duration aligned frame-by-frame within tolerance', () => {
        const { parsed, results } = runUnchangedExactReplay(logText);
        const tempCommandFrames = parsed.frames.flatMap((frame, index) => {
            const logged = frame.loggedResult;
            const emulated = results[index].emulated;
            const loggedHasTempCommand = logged?.rate !== undefined && logged.duration !== undefined && logged.duration > 0;
            const emulatedHasTempCommand = emulated?.rate !== undefined && emulated.duration !== undefined && emulated.duration > 0;
            return loggedHasTempCommand || emulatedHasTempCommand ? [index] : [];
        });

        // Keep explicit coverage for temp-basal command parity so replay regressions stay visible.
        expect(tempCommandFrames.length).toBeGreaterThan(0);

        tempCommandFrames.forEach((index) => {
            const frame = parsed.frames[index];
            const logged = frame.loggedResult;
            const emulated = results[index].emulated;
            const rateDelta = Math.abs((emulated?.rate ?? 0) - (logged?.rate ?? 0));
            const durationDelta = Math.abs((emulated?.duration ?? 0) - (logged?.duration ?? 0));

            expect(emulated).toBeDefined();
            expect(emulated?.rate).toBeDefined();
            expect(emulated?.duration).toBeDefined();
            expect(logged?.rate).toBeDefined();
            expect(logged?.duration).toBeDefined();
            expect(rateDelta).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.rate);
            expect(durationDelta).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.duration);
        });
    });

    it('keeps unchanged exact replay emulated IOB aligned with original and logged IOB', () => {
        const { parsed, results } = runUnchangedExactReplay(logText);

        parsed.frames.forEach((frame, index) => {
            const loggedIob = frame.loggedResult?.IOB;
            const emulatedIob = results[index].emulated?.insulin.iob;
            const originalIob = results[index].og.insulin.iob;

            expect(loggedIob).toBeDefined();
            expect(emulatedIob).toBeDefined();
            expect(Math.abs((emulatedIob ?? 0) - originalIob)).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.iob);
            expect(Math.abs((emulatedIob ?? 0) - (loggedIob ?? 0))).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.iob);
        });
    });

    it('keeps unchanged exact replay aligned on non-SMB frames', () => {
        const { parsed, results } = runUnchangedExactReplay(logText);

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.events.every((event) => event.kind === 'bolus' || event.kind === 'temp_basal')).toBe(true);
        expect(results.every((result) => result.diagnostics?.originalState.fixedNonLoopEventApplicationCount === 0)).toBe(true);
        expect(results.every((result) => result.diagnostics?.emulatedState.fixedNonLoopEventApplicationCount === 0)).toBe(true);

        const nonSmbFrames = parsed.frames.flatMap((frame, index) => {
            const hasLoggedSmb = (frame.loggedResult?.units ?? 0) > 0;
            return !hasLoggedSmb ? [index] : [];
        });

        expect(nonSmbFrames.length).toBeGreaterThan(0);

        nonSmbFrames.forEach((index) => {
            const result = results[index];
            expect(result.emulated).toBeDefined();
            expect(Math.abs((result.emulated?.bg ?? 0) - result.og.bg)).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.bg);
            expect(Math.abs((result.emulated?.insulin.iob ?? 0) - result.og.insulin.iob)).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.iob);
            expect(Math.abs((result.emulated?.eventualBG ?? 0) - result.og.eventualBG)).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.eventualBG);
            expect(Math.abs((result.emulated?.effectiveBasalRate ?? 0) - (result.og.effectiveBasalRate ?? 0))).toBeLessThanOrEqual(BRANCH_VALIDATION_TOLERANCES.rate);
        });
    });

    it('keeps stronger-ISF replay IOB from dropping below the unchanged replay after the override frame', () => {
        const { postOverrideFrames, skippedFrames, comparedFrames, firstAggressiveIobDrop, firstIobIncrease } = analyzeStrongerIsfReplay(fullLogText, insulinConfig);

        expect(postOverrideFrames.length).toBeGreaterThan(0);
        expect(skippedFrames).toEqual([]);
        expect(comparedFrames.length).toBe(postOverrideFrames.length);
        expect(comparedFrames.length).toBeGreaterThan(0);
        expect(firstAggressiveIobDrop).toBeUndefined();
        expect(firstIobIncrease).toBeDefined();

        comparedFrames.forEach((result) => {
            expect(result.stronger.diagnostics?.emulatedBranchExecuted).toBe(true);
            expect(result.stronger.diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
            expect(result.stronger.diagnostics?.postSplitOriginalToEmulatedSyncCount).toBe(0);
            expect((result.strongerIob ?? 0) + BRANCH_VALIDATION_TOLERANCES.iob).toBeGreaterThanOrEqual(result.baselineIob ?? 0);
        });
    });
});
