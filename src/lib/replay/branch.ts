import { advanceBgReplay, branchGlucoseReplayMode, deriveReplayGlucoseStatus, projectBgReplay, seedBranchGlucoseState } from './glucoseReplay';
import { buildReplayValidationReport } from './validation';
import { buildCanonicalReplayTimeline, getTimelineEntriesAtTime } from './timeline';
import { applyTimelineEntriesToState, cloneBranchState, createInitialBranchState, runBranchFrame, shouldContinueOverride, snapshotReplayStateFootprint } from './branchRunner';
import type { AutoISFProfile, BranchGlucoseState, EmulationBranch, EmulationResult, InsulinConfig, OverrideProfile, ParsedAnalysisLog, ReplayExecutionMode, ReplayFidelity, ReplayFrame, ReplayValidationReport } from '../types';
import { convertBgToDisplayUnits, isMmolUnits } from '../units';

/**
 * Branch-level policy knobs used by the shared replay executor.
 *
 * We keep parity and counterfactual replay on one control-flow path and vary only the
 * policy decisions that differ between the modes.
 */
type ReplayExecutionPolicy = {
    mode: ReplayExecutionMode;
    shouldApplyOverride: boolean;
    allowLoggedLoopDosingIngestion: boolean;
};

/** Upgrades fidelity when replay has to derive glucose inputs rather than trust logged ones. */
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

function hasDefinedOverrideChanges(profile: OverrideProfile | undefined): boolean {
    return Object.values(profile ?? {}).some((value) => value !== undefined);
}

/**
 * Distinguishes a present override object from a meaningful post-split input change.
 * An override can exist while still matching the logged profile exactly, which keeps
 * replay in parity mode rather than counterfactual mode.
 */
function hasProfileOverrideDifference(profile: AutoISFProfile, overrideProfile: OverrideProfile | undefined): boolean {
    if (!overrideProfile) {
        return false;
    }

    return Object.entries(overrideProfile).some(([key, value]) => value !== undefined && profile[key as keyof AutoISFProfile] !== value);
}

/**
 * Chooses between exact-parity replay and counterfactual replay based on actual input
 * divergence after the split point, not merely on the presence of an override object.
 */
function resolveReplayExecutionMode(parsedLog: ParsedAnalysisLog, splitTime: number | undefined, overrideProfile: OverrideProfile | undefined): ReplayExecutionMode {
    if (splitTime === undefined || !hasDefinedOverrideChanges(overrideProfile)) {
        return 'parity';
    }

    let previousFrame: ReplayFrame | undefined;
    let overrideEnabled = true;

    for (const frame of parsedLog.frames) {
        if (frame.input.currentTime < splitTime) {
            previousFrame = frame;
            continue;
        }

        if (overrideEnabled) {
            overrideEnabled = shouldContinueOverride(previousFrame?.input, frame.input, overrideProfile);
        }

        if (!overrideEnabled) {
            previousFrame = frame;
            continue;
        }

        if (hasProfileOverrideDifference(frame.input.profile, overrideProfile)) {
            return 'counterfactual';
        }

        previousFrame = frame;
    }

    return 'parity';
}

/** Maps the high-level replay mode onto per-frame executor policy. */
function resolveExecutionPolicy(mode: ReplayExecutionMode, overrideEnabled: boolean): ReplayExecutionPolicy {
    return {
        mode,
        shouldApplyOverride: mode === 'counterfactual' && overrideEnabled,
        allowLoggedLoopDosingIngestion: false,
    };
}

/**
 * Runs both replay branches across the imported determine-basal frames.
 *
 * Split semantics are intentionally strict:
 * - clone original state into emulated state once, immediately before the split-frame decision
 * - keep branches independent after that point
 * - do not pre-apply same-timestamp loop dosing before the frame's determine-basal call
 */
export function runReplayEmulation(parsedLog: ParsedAnalysisLog, insulinConf: InsulinConfig, overrideStartTime?: number, overrideProfile?: OverrideProfile): EmulationResult[] {
    const fidelity = parsedLog.fidelitySummary;
    const results: EmulationResult[] = [];
    let previousFrame: ReplayFrame | undefined;
    let overrideEnabled = Boolean(overrideStartTime);
    const executionMode = resolveReplayExecutionMode(parsedLog, overrideStartTime, overrideProfile);

    if (parsedLog.replayRuntime.mode !== 'exact_replay_supported') {
        return parsedLog.frames.map((frame) => ({
            og: {
                currentTime: new Date(frame.input.currentTime),
                is_mg_dl: !isMmolUnits(frame.input.profile.out_units),
                temp: 'absolute',
                bg: frame.loggedResult?.bg ?? frame.input.glucoseStatus.glucose,
                tick: '',
                eventualBG: frame.loggedResult?.eventualBG ?? frame.input.glucoseStatus.glucose,
                targetBG: frame.loggedResult?.targetBG ?? frame.input.profile.target_bg,
                insulinReq: frame.loggedResult?.insulinReq ?? 0,
                deliverAt: new Date(frame.loggedResult?.deliverAt ?? frame.input.currentTime),
                sensitivityRatio: frame.loggedResult?.sensitivityRatio ?? 1,
                variable_sens: frame.loggedResult?.variable_sens ?? frame.input.profile.sens,
                predBGs: { IOB: [], ZT: [] },
                COB: frame.input.mealData.mealCOB,
                IOB: frame.loggedResult?.IOB ?? frame.input.iobData[0]?.iob ?? 0,
                reason: frame.loggedResult?.reason ?? '',
                autoISF_msg: '',
                units: frame.loggedResult?.units,
                rate: frame.loggedResult?.rate,
                duration: frame.loggedResult?.duration,
                insulin: {
                    iob: frame.input.iobData[0]?.iob ?? 0,
                    activity: frame.input.iobData[0]?.activity ?? 0,
                    bgi: -((frame.input.iobData[0]?.activity ?? 0) * (frame.loggedResult?.variable_sens ?? frame.input.profile.sens) * 5),
                },
                replayFidelity: fidelity,
                validation: {
                    matched: false,
                    hasReference: false,
                    deltas: {},
                    reasons: ['runtime replay unsupported'],
                },
            },
            fidelity,
        }));
    }

    const seed = parsedLog.replayRuntime.contract.seed;
    const timeline = buildCanonicalReplayTimeline(parsedLog);
    let originalState = createInitialBranchState(seed);
    let emulatedState = createInitialBranchState(seed);
    let originalGlucoseSeeded = false;
    let splitActivated = false;
    let splitCloneCount = 0;
    let postSplitOriginalToEmulatedSyncCount = 0;
    let originalPostSplitLoggedLoopDosingApplicationCount = 0;
    let emulatedPostSplitLoggedLoopDosingApplicationCount = 0;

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

        const reachedSplitFrame = overrideStartTime !== undefined && frame.input.currentTime >= overrideStartTime;
        if (!splitActivated && reachedSplitFrame) {
            // Both branches must start the split frame from the same pre-decision state.
            emulatedState = cloneBranchState(originalState);
            splitActivated = true;
            splitCloneCount += 1;
        }

        if (splitActivated && overrideEnabled) {
            overrideEnabled = shouldContinueOverride(previousFrame?.input, frame.input, overrideProfile);
        }

        const policy = resolveExecutionPolicy(executionMode, overrideEnabled);
        // Entries exactly on the frame boundary are applied after the frame so the split
        // decision is not contaminated by same-timestamp logged dosing.
        const splitFrameEntries = getTimelineEntriesAtTime(frame.timestamp, timeline);
        const emulatedStateBeforeFrame = emulatedState;

        const originalBeforeCount = originalState.loggedLoopDosingApplicationCount;
        const originalFrame = runBranchFrame({
            frame,
            frameIndex,
            state: originalState,
            timeline,
            insulinConfig: insulinConf,
            fidelity,
            mode: 'original',
        });
        originalState = originalFrame.state;
        if (splitActivated) {
            originalPostSplitLoggedLoopDosingApplicationCount += originalState.loggedLoopDosingApplicationCount - originalBeforeCount;
        }
        const originalAfterCount = originalState.loggedLoopDosingApplicationCount;
        originalState = applyTimelineEntriesToState(originalState, splitFrameEntries, frame.input.profile, timeline);
        if (splitActivated) {
            originalPostSplitLoggedLoopDosingApplicationCount += originalState.loggedLoopDosingApplicationCount - originalAfterCount;
        }

        let emulatedBranch = undefined;
        let emulatedBranchExecuted = false;
        if (splitActivated && reachedSplitFrame) {
            const glucoseStateOverride = policy.shouldApplyOverride
                ? deriveReplayGlucoseStatus(
                    projectBgReplay(emulatedState.glucoseState, {
                        time: frame.input.currentTime,
                        originalBg: originalFrame.state.sharedState.glucoseSamples.at(-1)?.bg ?? originalFrame.state.glucoseState.latest?.emulatedBg ?? frame.input.glucoseStatus.glucose,
                    }),
                    frame.input.glucoseStatus,
                    (overrideProfile?.target_bg ?? frame.input.profile.target_bg),
                    frame.input.currentTime,
                )
                : undefined;
            const emulatedFrame = runBranchFrame({
                frame,
                frameIndex,
                state: emulatedState,
                // The emulated branch should not ingest logged future loop dosing unless a
                // specific policy explicitly allows it.
                timeline: policy.allowLoggedLoopDosingIngestion
                    ? timeline
                    : { ...timeline, loopControlledEntries: [], loopControlledRangesByTime: new Map() },
                insulinConfig: insulinConf,
                fidelity,
                mode: 'emulated',
                overrideProfile: policy.shouldApplyOverride ? overrideProfile : undefined,
                glucoseStateOverride,
            });
            emulatedBranchExecuted = true;
            emulatedState = emulatedFrame.state;
            emulatedPostSplitLoggedLoopDosingApplicationCount = emulatedState.loggedLoopDosingApplicationCount;
            if (policy.shouldApplyOverride) {
                emulatedState = {
                    ...emulatedState,
                    glucoseState: advanceBgReplay(emulatedFrame.glucoseState, {
                        time: frame.input.currentTime,
                        originalBg: originalFrame.state.sharedState.glucoseSamples.at(-1)?.bg ?? originalFrame.state.glucoseState.latest?.emulatedBg ?? frame.input.glucoseStatus.glucose,
                        originalActivity: originalFrame.branch.insulin.activity,
                        emulatedActivity: emulatedFrame.branch.insulin.activity,
                        originalSensitivity: originalFrame.branch.variable_sens,
                        emulatedSensitivity: emulatedFrame.branch.variable_sens,
                    }),
                };
            }
            emulatedBranch = emulatedFrame.branch;
            emulatedBranch = withBranchFidelity(emulatedBranch, applyGlucoseApproximationFidelity(fidelity, emulatedState.glucoseState));
            if (splitActivated) {
                // Diagnostics to catch accidental post-split state aliasing.
                postSplitOriginalToEmulatedSyncCount += Number(
                    emulatedState.treatmentStore === originalState.treatmentStore
                    || emulatedState.appliedTreatments === originalState.appliedTreatments
                    || emulatedState.validation === originalState.validation
                    || emulatedState.glucoseState === originalState.glucoseState,
                );
                postSplitOriginalToEmulatedSyncCount += Number(emulatedState === originalState);
                postSplitOriginalToEmulatedSyncCount += Number(emulatedState === emulatedStateBeforeFrame && reachedSplitFrame);
            }
        }

        const latestPoint = emulatedState.glucoseState.latest;
        const originalFidelity = applyGlucoseApproximationFidelity(fidelity, originalFrame.glucoseState);
        const emulatedFidelity = applyGlucoseApproximationFidelity(fidelity, emulatedState.glucoseState);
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
            diagnostics: {
                executionMode,
                originalState: snapshotReplayStateFootprint(originalState),
                emulatedState: snapshotReplayStateFootprint(emulatedState),
                emulatedBranchExecuted,
                emulatedHistoryGrowthCount: Math.max(0, emulatedState.treatmentStore.length - originalState.treatmentStore.length),
                originalEffectiveBasalRate: ogBranch.effectiveBasalRate,
                emulatedEffectiveBasalRate: adjustedEmulatedBranch?.effectiveBasalRate,
                originalPostSplitLoggedLoopDosingApplicationCount,
                emulatedPostSplitLoggedLoopDosingApplicationCount,
                splitCloneCount,
                postSplitOriginalToEmulatedSyncCount,
            },
        });

        previousFrame = frame;
    }

    return results;
}

export function runReplayValidation(parsedLog: ParsedAnalysisLog, insulinConf: InsulinConfig, overrideStartTime?: number, overrideProfile?: OverrideProfile): ReplayValidationReport {
    const results = runReplayEmulation(parsedLog, insulinConf, overrideStartTime, overrideProfile);
    return buildReplayValidationReport(parsedLog, results);
}
