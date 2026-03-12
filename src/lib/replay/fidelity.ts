import type { ReplayDiagnostic, ReplayFidelity, ReplayFidelityCode, ReplayFidelityCoverage } from '../types';

type ReplayFidelityInput = ReplayFidelityCoverage & {
    diagnostics: ReplayDiagnostic[];
};

export function classifyReplayFidelity(input: ReplayFidelityInput): ReplayFidelity {
    const reasons: string[] = [];
    const codes: ReplayFidelityCode[] = [];
    const warningCount = input.diagnostics.filter((diagnostic) => diagnostic.severity === 'warning').length;

    if (input.schemaVersion <= 1) {
        reasons.push('analysis log v1 does not include replay seed history');
        codes.push('missing_seed_history', 'missing_history24');
    } else {
        if (input.seedHistoryState !== 'complete') {
            reasons.push('replay seed history is incomplete or missing');
            codes.push('missing_seed_history');
        }

        if (input.history24State !== 'complete') {
            reasons.push('history24 coverage is incomplete or missing');
            codes.push('missing_history24');
        }
    }

    if (input.basalProfileState !== 'complete') {
        reasons.push('basal profile coverage is incomplete or missing');
        codes.push('missing_basalprofile');
    }

    if (input.currentTempState === 'partial' && !input.currentTempHasSafeAnchor) {
        reasons.push('seeded currentTemp cannot be anchored safely');
        codes.push('missing_current_temp_anchor');
    }

    if (input.currentTempState === 'partial' || (input.tempBasalEventCount > 0 && input.keptEventCount < input.canonicalEventCount)) {
        reasons.push('temp basal coverage is partial');
        codes.push('partial_temp_coverage');
    }

    if (input.duplicateEventCount > 0) {
        reasons.push('duplicate replay events were deduplicated during import');
        codes.push('duplicate_events_detected');
    }

    if (input.invalidTimestampCount > 0 || input.droppedEventCount > 0) {
        reasons.push('invalid replay timestamps or events were normalized/dropped during import');
        codes.push('invalid_timestamp_normalized');
    }

    if (input.replaySeedRecordCount > 1) {
        reasons.push('multiple replay.seed records imported');
    }

    if (input.schemaVersionsSeen.length > 1) {
        reasons.push('mixed schema versions imported');
    }

    if (warningCount > 0 && reasons.length === 0) {
        reasons.push('import diagnostics include warnings that may reduce replay coverage');
    }

    const dedupedCodes = [...new Set(codes)];
    const dedupedReasons = [...new Set(reasons)];
    const level = dedupedReasons.length === 0 ? 'exact' : 'approximate';
    return { level, reasons: dedupedReasons, codes: dedupedCodes, coverage: input };
}

export function emptyReplayCoverage(): ReplayFidelityCoverage {
    return {
        schemaVersion: 1,
        schemaVersionsSeen: [],
        frameCount: 0,
        replaySeedRecordCount: 0,
        importedSeedHistoryCount: 0,
        importedSeedHistory24Count: 0,
        topLevelEventCount: 0,
        canonicalEventCount: 0,
        keptEventCount: 0,
        duplicateEventCount: 0,
        droppedEventCount: 0,
        invalidTimestampCount: 0,
        hasReplaySeedCurrentTemp: false,
        currentTempState: 'unknown',
        currentTempHasSafeAnchor: true,
        hasReplaySeedBasalProfile: false,
        basalProfileState: 'unknown',
        seedHistoryState: 'unknown',
        history24State: 'unknown',
        tempBasalEventCount: 0,
        bolusEventCount: 0,
    };
}
