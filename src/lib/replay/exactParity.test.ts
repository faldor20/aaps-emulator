import { describe, expect, it } from 'vitest';

import analysisV3Log from '../../../test-data/analysis-v3.log?raw';
import partialSeedLog from '../fixtures/analysis-log.schema-v3.partial-seed.jsonl?raw';
import seededLog from '../fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import v3FoundationLog from '../fixtures/analysis-log.schema-v3.foundation.jsonl?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport } from './validation';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: true,
    insulinPeakTime: 55,
};

function buildReport(logText: string) {
    const parsed = parseLog(logText);
    const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));
    return { parsed, report };
}

/**
 * These fixtures are the S01 gatekeepers. The suite stays focused on stable
 * admission state, reason codes, and inspectable report metadata so later UI
 * work can trust the same signals without depending on brittle snapshots.
 */
describe('exact replay admission gatekeepers', () => {
    it('admits the seeded fixture as exact replay supported', () => {
        const { parsed, report } = buildReport(seededLog);

        expect(parsed.fidelitySummary.level).toBe('exact');
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replayRuntime.unsupportedReasons).toEqual([]);
        expect(report.sections.runtimeUnsupported).toEqual([]);
        expect(report.frames).toHaveLength(1);
    });

    it('downgrades partial seed coverage with stable runtime reason codes', () => {
        const { parsed, report } = buildReport(partialSeedLog);
        const reasonCodes = parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code);

        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(reasonCodes).toEqual(expect.arrayContaining([
            'missing_seed_insulin_history24h',
            'missing_seed_profile_basal_schedule',
            'insufficient_v3_coverage',
        ]));
        expect(report.summary.parityStatus).toBe('runtime_unsupported');
        expect(report.summary.firstOriginalDriftTime).toBeUndefined();
        expect(report.inspection.firstOriginalDrift.status).toBe('runtime_unsupported');
        expect(report.inspection.support.level).toBe('limited');
        expect(report.sections.runtimeUnsupported.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'runtime_replay_unsupported',
            'missing_seed_insulin_history24h',
            'missing_seed_profile_basal_schedule',
            'insufficient_v3_coverage',
        ]));
    });

    it('keeps unsupported loop families in validation-only mode with grouped notes', () => {
        const { parsed, report } = buildReport(v3FoundationLog);

        expect(parsed.fidelitySummary.level).toBe('exact');
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toEqual([
            'unsupported_v3_event_family',
        ]);
        expect(report.sections.runtimeUnsupported.map((warning) => warning.code)).toEqual([
            'runtime_replay_unsupported',
            'unsupported_v3_event_family',
        ]);
        expect(report.sections.runtimeNotes.map((warning) => warning.code)).toContain(
            'runtime_support_note_loop_families',
        );
    });

    it('exposes real-log drift metadata and grouped warnings without snapshots', () => {
        const { parsed, report } = buildReport(analysisV3Log);
        const firstDriftFrame = report.frames.find(
            (frame) => frame.originalVsLogged?.hasReference && !frame.originalVsLogged.matched,
        );

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replayRuntime.unsupportedReasons).toEqual([]);
        expect(parsed.checkpointValidations.length).toBeGreaterThan(0);
        expect(parsed.checkpointValidations.every((validation) => validation.matched)).toBe(true);
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(firstDriftFrame?.time).toBe(report.summary.firstOriginalDriftTime);
        expect(report.inspection.firstOriginalDrift.time).toBe(report.summary.firstOriginalDriftTime);
        expect(report.inspection.firstOriginalDrift.deltas).toEqual(expect.arrayContaining([
            expect.objectContaining({ field: 'currentBasal' }),
            expect.objectContaining({ field: 'duration' }),
        ]));
        expect(report.sections.runtimeNotes.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'runtime_support_note_checkpoint_meals',
            'runtime_support_note_checkpoint_temp_rounding',
            'runtime_support_note_extended_bolus',
        ]));
        expect(report.sections.originalParity.map((warning) => warning.code)).toContain(
            'large_original_drift',
        );
        expect(report.sections.checkpointContinuity).toEqual([]);
    });
});
