import { advanceBgReplay, branchGlucoseReplayMode, deriveReplayGlucoseStatus, projectBgReplay, seedBranchGlucoseState } from './glucoseReplay';
import { classifyReplayFidelity } from './fidelity';
import { buildReplayValidationReport } from './validation';
import { buildReplaySeed } from '../replayHistory';
import { buildCanonicalReplayTimeline } from './timeline';
import { createInitialBranchState, runBranchFrame, shouldContinueOverride } from './branchRunner';
import type { BranchGlucoseState, EmulationBranch, EmulationResult, InsulinConfig, OverrideProfile, ParsedAnalysisLog, ReplayFidelity, ReplayFrame, ReplayValidationReport } from '../types';
import { convertBgToDisplayUnits } from '../units';

function resolveFidelity(parsedLog: ParsedAnalysisLog): ReplayFidelity {
    return parsedLog.fidelitySummary.coverage
        ? parsedLog.fidelitySummary
        : classifyReplayFidelity({
            schemaVersion: parsedLog.schemaVersion,
            schemaVersionsSeen: [parsedLog.schemaVersion],
            frameCount: parsedLog.frames.length,
            replaySeedRecordCount: parsedLog.replaySeed ? 1 : 0,
            importedSeedHistoryCount: parsedLog.replaySeed?.history.length ?? 0,
            importedSeedHistory24Count: parsedLog.replaySeed?.history24.length ?? 0,
            topLevelEventCount: parsedLog.events.length,
            canonicalEventCount: parsedLog.canonicalEvents.length,
            keptEventCount: parsedLog.canonicalEvents.filter((event) => event.includedInMergedHistory).length,
            duplicateEventCount: parsedLog.canonicalEvents.filter((event) => event.dedupeStatus === 'duplicate').length,
            droppedEventCount: 0,
            invalidTimestampCount: 0,
            hasReplaySeedCurrentTemp: Boolean(parsedLog.replaySeed?.currentTemp),
            currentTempState: parsedLog.replaySeed?.currentTemp ? 'complete' : 'missing',
            currentTempHasSafeAnchor: parsedLog.replaySeed?.diagnostics.currentTempHasSafeAnchor ?? true,
            hasReplaySeedBasalProfile: Boolean(parsedLog.replaySeed?.basalprofile?.length),
            basalProfileState: parsedLog.replaySeed?.basalprofile?.length ? 'complete' : 'missing',
            seedHistoryState: (parsedLog.replaySeed?.history.length ?? 0) > 0 ? 'complete' : 'missing',
            history24State: (parsedLog.replaySeed?.history24.length ?? 0) > 0 ? 'complete' : 'missing',
            tempBasalEventCount: parsedLog.canonicalEvents.filter((event) => event.includedInMergedHistory && event.kind === 'temp_basal').length,
            bolusEventCount: parsedLog.canonicalEvents.filter((event) => event.includedInMergedHistory && event.kind === 'bolus').length,
            diagnostics: parsedLog.diagnostics ?? [],
        });
}

function applyGlucoseApproximationFidelity(fidelity: ReplayFidelity, glucoseState: BranchGlucoseState): ReplayFidelity {
    if (glucoseState.approximationReasons.length === 0) {
        return fidelity;
    }

    return {
        ...fidelity,
        level: 'approximate',
        reasons: Array.from(new Set([...fidelity.reasons, ...glucoseState.approximationReasons])),
        codes: Array.from(new Set([...(fidelity.codes ?? []), 'glucose_status_approximated'])),
    };
}

function withBranchFidelity(branch: EmulationBranch, fidelity: ReplayFidelity): EmulationBranch {
    return {
        ...branch,
        replayFidelity: fidelity,
    };
}

export function runReplayEmulation(parsedLog: ParsedAnalysisLog, insulinConf: InsulinConfig, overrideStartTime?: number, overrideProfile?: OverrideProfile): EmulationResult[] {
    const seed = parsedLog.replaySeed ?? buildReplaySeed(parsedLog.frames[0]?.input.profile ?? parsedLog.steps[0]?.profile, parsedLog.frames[0]?.input.currentTemp ?? parsedLog.steps[0]?.currentTemp);
    const fidelity = resolveFidelity(parsedLog);
    const timeline = buildCanonicalReplayTimeline(parsedLog);
    const results: EmulationResult[] = [];
    let originalState = createInitialBranchState(seed);
    let emulatedState = createInitialBranchState(seed);
    let previousFrame: ReplayFrame | undefined;
    let overrideEnabled = Boolean(overrideStartTime);
    let emulatedGlucoseState = seedBranchGlucoseState(parsedLog.frames[0]?.input.glucoseStatus ?? parsedLog.steps[0]?.glucoseStatus, branchGlucoseReplayMode);
    let originalGlucoseSeeded = false;

    for (const [frameIndex, frame] of parsedLog.frames.entries()) {
        if (!originalGlucoseSeeded) {
            originalState = {
                ...originalState,
                glucoseState: seedBranchGlucoseState(frame.input.glucoseStatus, branchGlucoseReplayMode),
            };
            emulatedState = {
                ...emulatedState,
                glucoseState: seedBranchGlucoseState(frame.input.glucoseStatus, branchGlucoseReplayMode),
            };
            originalGlucoseSeeded = true;
        }

        const originalFrame = runBranchFrame({
            frame,
            frameIndex,
            state: originalState,
            timeline: timeline.entries,
            insulinConfig: insulinConf,
            fidelity,
            mode: 'original',
        });
        originalState = originalFrame.state;

        let emulatedBranch = undefined;
        const inOverrideRange = overrideStartTime !== undefined && frame.input.currentTime >= overrideStartTime && overrideEnabled;
        if (inOverrideRange) {
            overrideEnabled = shouldContinueOverride(previousFrame?.input, frame.input, overrideProfile);
        }

        if (inOverrideRange && overrideEnabled) {
            emulatedGlucoseState = projectBgReplay(emulatedGlucoseState, {
                time: frame.input.currentTime,
                originalBg: originalFrame.state.glucoseState.latest?.emulatedBg ?? frame.input.glucoseStatus.glucose,
            });
            emulatedGlucoseState = deriveReplayGlucoseStatus(
                emulatedGlucoseState,
                frame.input.glucoseStatus,
                (overrideProfile?.target_bg ?? frame.input.profile.target_bg),
                frame.input.currentTime,
            );
            const emulatedFrame = runBranchFrame({
                frame,
                frameIndex,
                state: emulatedState,
                timeline: timeline.entries,
                insulinConfig: insulinConf,
                fidelity,
                mode: 'emulated',
                overrideProfile,
                glucoseStateOverride: emulatedGlucoseState,
            });
            emulatedState = emulatedFrame.state;
            emulatedGlucoseState = advanceBgReplay(emulatedFrame.glucoseState, {
                time: frame.input.currentTime,
                originalBg: originalFrame.state.glucoseState.latest?.emulatedBg ?? frame.input.glucoseStatus.glucose,
                originalActivity: originalFrame.branch.insulin.activity,
                emulatedActivity: emulatedFrame.branch.insulin.activity,
                originalSensitivity: originalFrame.branch.variable_sens,
                emulatedSensitivity: emulatedFrame.branch.variable_sens,
            });
            emulatedBranch = emulatedFrame.branch;
            emulatedState = {
                ...emulatedState,
                glucoseState: emulatedGlucoseState,
            };
            emulatedBranch = withBranchFidelity(emulatedBranch, applyGlucoseApproximationFidelity(fidelity, emulatedGlucoseState));
        } else {
            emulatedState = {
                ...originalState,
                treatmentStore: [...originalState.treatmentStore],
                appliedTreatments: [...originalState.appliedTreatments],
                validation: [...originalState.validation],
                glucoseState: originalState.glucoseState,
            };
            emulatedGlucoseState = emulatedState.glucoseState;
        }

        const latestPoint = emulatedGlucoseState.latest;
        const originalFidelity = applyGlucoseApproximationFidelity(fidelity, originalFrame.glucoseState);
        const emulatedFidelity = applyGlucoseApproximationFidelity(fidelity, emulatedGlucoseState);
        const ogBranch = withBranchFidelity(originalFrame.branch, originalFidelity);
        const adjustedEmulatedBranch = emulatedBranch && latestPoint
            ? {
                ...emulatedBranch,
                bg: convertBgToDisplayUnits(latestPoint.emulatedBg, emulatedBranch.is_mg_dl ? 'mg/dL' : 'mmol/L') ?? latestPoint.emulatedBg,
            }
            : emulatedBranch;
        results.push({
            og: ogBranch,
            emulated: adjustedEmulatedBranch,
            derived: latestPoint && emulatedBranch
                ? {
                    emulatedBg: convertBgToDisplayUnits(latestPoint.emulatedBg, emulatedBranch.is_mg_dl ? 'mg/dL' : 'mmol/L') ?? latestPoint.emulatedBg,
                    bgOffset: latestPoint.bgOffset,
                    deltaBgi: latestPoint.deltaBgi,
                    activityDelta: latestPoint.activityDelta,
                }
                : undefined,
            fidelity: emulatedBranch ? emulatedFidelity : originalFidelity,
        });

        previousFrame = frame;
    }

    return results;
}

export function runReplayValidation(parsedLog: ParsedAnalysisLog, insulinConf: InsulinConfig, overrideStartTime?: number, overrideProfile?: OverrideProfile): ReplayValidationReport {
    const results = runReplayEmulation(parsedLog, insulinConf, overrideStartTime, overrideProfile);
    return buildReplayValidationReport(parsedLog, results);
}
