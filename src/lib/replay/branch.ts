import { advanceBgReplay, branchGlucoseReplayMode, deriveReplayGlucoseStatus, projectBgReplay, seedBranchGlucoseStateFromSeed } from './glucoseReplay';
import { buildReplayValidationReport } from './validation';
import {
    advanceTimelineFamilyCursorPastTime,
    buildCanonicalReplayTimeline,
    createReplayTimelineCursor,
    getTimelineEntriesAtTime,
    takeTimelineSliceBeforeTime,
} from './timeline';
import {
    advanceBranchStateToTime,
    applyTimelineEntriesToState,
    cloneBranchState,
    createInitialBranchState,
    findOverrideConflictFields,
    runBranchFrame,
    snapshotReplayBranchContext,
    snapshotReplayStateFootprint,
} from './branchRunner';
import { materializeProfileFromSeed } from './sharedState';
import { mergeReplayHistorySorted } from '../replayHistory';
import type { AutoISFProfile, BranchGlucoseState, EmulationBranch, EmulationResult, InsulinConfig, OverrideProfile, ParsedAnalysisLog, ReplayCounterfactualStop, ReplayExecutionMode, ReplayFidelity, ReplayFrame, ReplayRuntimeSeed, ReplayValidationReport } from '../types';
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

function buildLoggedRow(frame: ReplayFrame, fidelity: ReplayFidelity): EmulationResult {
    const loggedInsulin = {
        iob: frame.loggedResult?.IOB ?? frame.input.iobData[0]?.iob ?? 0,
        activity: frame.input.iobData[0]?.activity ?? 0,
        bgi: -((frame.input.iobData[0]?.activity ?? 0) * (frame.loggedResult?.variable_sens ?? frame.input.profile.sens) * 5),
    };
    const loggedEffectiveBasalRate = frame.input.currentTemp.duration > 0
        ? frame.input.currentTemp.rate
        : frame.input.profile.current_basal;
    const loggedEffectiveBasalDuration = frame.input.currentTemp.duration > 0
        ? frame.input.currentTemp.duration
        : 0;

    return {
        og: {
            currentTime: new Date(frame.input.currentTime),
            is_mg_dl: !isMmolUnits(frame.input.profile.out_units),
            temp: 'absolute',
            bg: frame.loggedResult?.bg ?? frame.input.glucoseStatus.glucose,
            tick: '',
            eventualBG: frame.loggedResult?.eventualBG ?? frame.input.glucoseStatus.glucose,
            targetBG: frame.loggedResult?.targetBG ?? frame.input.profile.target_bg,
            insulinReq: frame.loggedResult?.insulinReq,
            deliverAt: new Date(frame.loggedResult?.deliverAt ?? frame.input.currentTime),
            sensitivityRatio: frame.loggedResult?.sensitivityRatio,
            variable_sens: frame.loggedResult?.variable_sens ?? frame.input.profile.sens,
            predBGs: undefined,
            COB: frame.input.mealData.mealCOB,
            IOB: frame.loggedResult?.IOB ?? frame.input.iobData[0]?.iob,
            reason: frame.loggedResult?.reason ?? '',
            autoISF_msg: '',
            units: frame.loggedResult?.units,
            rate: frame.loggedResult?.rate,
            duration: frame.loggedResult?.duration,
            insulin: loggedInsulin,
            replayFidelity: fidelity,
            validation: {
                matched: false,
                hasReference: false,
                deltas: {},
                reasons: [],
            },
            glucoseStatus: frame.input.glucoseStatus,
            currentBasal: frame.input.profile.current_basal,
            effectiveBasalRate: loggedEffectiveBasalRate,
            effectiveBasalDuration: loggedEffectiveBasalDuration,
        },
        logged: {
            glucoseStatus: frame.input.glucoseStatus,
            result: frame.loggedResult,
            outUnits: frame.input.profile.out_units,
            currentTime: new Date(frame.input.currentTime),
            currentBasal: frame.input.profile.current_basal,
            effectiveBasalRate: loggedEffectiveBasalRate,
            effectiveBasalDuration: loggedEffectiveBasalDuration,
            insulin: loggedInsulin,
        },
        fidelity,
    };
}

/**
 * Mid-log replay starts are bootstrap boundaries, not fresh determine-basal replays.
 *
 * The selected frame is already a logged fact. Future replay should start from the
 * post-frame logged state at that timestamp, but the selected frame itself should stay
 * visually anchored to the imported row so the handoff into replay is exact.
 */
function createAnchoredSplitStartState(seed: ReplayRuntimeSeed, timeline: ReturnType<typeof buildCanonicalReplayTimeline>, frame: ReplayFrame) {
    let timelineCursor = takeTimelineSliceBeforeTime(
        createReplayTimelineCursor(),
        frame.timestamp,
        timeline.loopControlledEntries,
    ).cursor;

    timelineCursor = advanceTimelineFamilyCursorPastTime(
        timelineCursor,
        frame.timestamp,
        timeline,
        'fixed',
    );
    timelineCursor = advanceTimelineFamilyCursorPastTime(
        timelineCursor,
        frame.timestamp,
        timeline,
        'glucose',
    );
    timelineCursor = advanceTimelineFamilyCursorPastTime(
        timelineCursor,
        frame.timestamp,
        timeline,
        'pump_enact',
    );

    return applyTimelineEntriesToState(
        {
            ...createInitialBranchState(seed),
            timelineCursor,
            // The anchored bootstrap state represents the world immediately after the
            // selected logged frame, so same-timestamp dosing can become next-frame
            // history without replaying the selected decision itself.
            lastProcessedTime: frame.timestamp,
        },
        getTimelineEntriesAtTime(frame.timestamp, timeline),
        frame.input.profile,
        timeline,
    );
}

function buildAnchoredSplitStartRow(
    frame: ReplayFrame,
    fidelity: ReplayFidelity,
    executionMode: ReplayExecutionMode,
    anchoredState: ReturnType<typeof createInitialBranchState>,
    splitCloneCount: number,
): EmulationResult {
    const loggedRow = buildLoggedRow(frame, fidelity);
    const hasLoggedReference = frame.loggedResult !== undefined;
    const anchoredValidation = {
        matched: hasLoggedReference,
        hasReference: hasLoggedReference,
        deltas: {},
        reasons: [],
    };
    const anchoredBranch = {
        ...loggedRow.og,
        validation: anchoredValidation,
    };
    const anchoredContext = snapshotReplayBranchContext(anchoredState, frame.input);
    const anchoredFootprint = snapshotReplayStateFootprint(anchoredState);

    return {
        ...loggedRow,
        og: anchoredBranch,
        emulated: {
            ...anchoredBranch,
            validation: {
                matched: true,
                hasReference: true,
                deltas: {},
                reasons: [],
            },
        },
        derived:
            anchoredBranch.bg === undefined
                ? undefined
                : {
                    emulatedBg: anchoredBranch.bg,
                    bgOffset: 0,
                    deltaBgi: 0,
                    activityDelta: 0,
                },
        diagnostics: {
            executionMode,
            originalState: anchoredFootprint,
            emulatedState: anchoredFootprint,
            originalContext: anchoredContext,
            emulatedContext: anchoredContext,
            emulatedBranchExecuted: true,
            counterfactualStop: undefined,
            emulatedHistoryGrowthCount: 0,
            originalEffectiveBasalRate: anchoredBranch.effectiveBasalRate,
            emulatedEffectiveBasalRate: anchoredBranch.effectiveBasalRate,
            originalPostSplitLoggedLoopDosingApplicationCount: 0,
            emulatedPostSplitLoggedLoopDosingApplicationCount: 0,
            splitCloneCount,
            postSplitOriginalToEmulatedSyncCount: 0,
        },
    };
}

function createReplayStartSeed(baseSeed: ReplayRuntimeSeed, timeline: ReturnType<typeof buildCanonicalReplayTimeline>, frame: ReplayFrame): ReplayRuntimeSeed {
    const baseProfile = materializeProfileFromSeed(baseSeed.profile);
    const bootstrappedState = advanceBranchStateToTime(
        createInitialBranchState(baseSeed),
        timeline,
        frame.timestamp,
        baseProfile,
        'original',
        { level: 'exact', reasons: [], codes: [] },
    );
    const seededProfileSnapshot = structuredClone(baseSeed.profile.profile) as Record<string, unknown>;
    const frameProfileSnapshot = structuredClone(frame.input.profile) as Record<string, unknown>;

    return {
        ...baseSeed,
        checkpoint: {
            ...baseSeed.checkpoint,
            timestamp: frame.timestamp,
            timestampIso: new Date(frame.timestamp).toISOString(),
        },
        profile: {
            ...baseSeed.profile,
            basalprofile: frame.input.profile.basalprofile ?? baseSeed.profile.basalprofile,
            current_basal: frame.input.profile.current_basal,
            target_bg: frame.input.profile.target_bg,
            min_bg: frame.input.profile.min_bg,
            max_bg: frame.input.profile.max_bg,
            sens: frame.input.profile.sens,
            carb_ratio: frame.input.profile.carb_ratio,
            dia: frame.input.profile.dia ?? baseSeed.profile.dia,
            // Determine-basal inputs do not carry seed-only metadata like timezone.
            // Merge instead of replace so replay keeps using the original profile context.
            profile: {
                ...seededProfileSnapshot,
                ...frameProfileSnapshot,
            },
            activeProfileSwitch: bootstrappedState.sharedState.activeProfileSwitch,
        },
        glucose: {
            atTime: frame.input.currentTime,
            glucoseStatus: structuredClone(frame.input.glucoseStatus),
            history: bootstrappedState.sharedState.glucoseSamples
                .filter((sample) => sample.time <= frame.input.currentTime)
                .map((sample) => ({
                    entityId: sample.entityId,
                    time: sample.time,
                    glucose: sample.bg,
                    noise: sample.noise,
                    source: sample.source,
                })),
        },
        insulin: {
            history: bootstrappedState.treatmentStore,
            history24: mergeReplayHistorySorted(baseSeed.insulin.history24, bootstrappedState.treatmentStore),
            currentTemp: structuredClone(frame.input.currentTemp),
            activeExtendedBolus: baseSeed.insulin.activeExtendedBolus,
        },
        meals: {
            ...baseSeed.meals,
            ...structuredClone(bootstrappedState.sharedState.mealState),
        },
        tempTargets: {
            ...baseSeed.tempTargets,
            active: bootstrappedState.sharedState.activeTempTarget
                ? structuredClone(bootstrappedState.sharedState.activeTempTarget)
                : undefined,
        },
        runningMode: {
            ...baseSeed.runningMode,
            active: bootstrappedState.sharedState.activeRunningMode
                ? structuredClone(bootstrappedState.sharedState.activeRunningMode)
                : undefined,
        },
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
 * Reuses one compact stop payload across diagnostics, validation, inspection, and CLI
 * output so every surface explains the same boundary with the same fields.
 */
function buildCounterfactualStop(frame: ReplayFrame, conflictingFields: readonly string[]): ReplayCounterfactualStop {
    const normalizedFields = Array.from(new Set(conflictingFields)).sort();
    const fieldLabel = normalizedFields.join(', ');
    const pluralSuffix = normalizedFields.length === 1 ? '' : 's';

    return {
        status: 'stopped',
        time: frame.input.currentTime,
        timeIso: new Date(frame.input.currentTime).toISOString(),
        reason: 'logged_profile_override_conflict',
        message: `Counterfactual emulation stopped because logged profile changed beneath overridden field${pluralSuffix}: ${fieldLabel}.`,
        conflictingFields: normalizedFields,
    };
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

        if (hasProfileOverrideDifference(frame.input.profile, overrideProfile)) {
            return 'counterfactual';
        }

        if (overrideEnabled && findOverrideConflictFields(previousFrame?.input, frame.input, overrideProfile).length > 0) {
            overrideEnabled = false;
        }

        if (!overrideEnabled) {
            previousFrame = frame;
            continue;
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
        return parsedLog.frames.map((frame) => {
            const row = buildLoggedRow(frame, fidelity);
            row.og.validation = {
                matched: false,
                hasReference: false,
                deltas: {},
                reasons: ['runtime replay unsupported'],
            };
            return row;
        });
    }

    const timeline = buildCanonicalReplayTimeline(parsedLog);
    const firstReplayIndex = overrideStartTime === undefined
        ? 0
        : Math.max(0, parsedLog.frames.findIndex((frame) => frame.input.currentTime >= overrideStartTime));
    const startFrame = parsedLog.frames[firstReplayIndex];
    const seed = startFrame
        ? createReplayStartSeed(parsedLog.replayRuntime.contract.seed, timeline, startFrame)
        : parsedLog.replayRuntime.contract.seed;
    const startFrameConflictFields = startFrame
        ? findOverrideConflictFields(parsedLog.frames[firstReplayIndex - 1]?.input, startFrame.input, overrideProfile)
        : [];
    const shouldAnchorSelectedStartFrame = overrideStartTime !== undefined
        && firstReplayIndex > 0
        && startFrame !== undefined
        && (executionMode !== 'counterfactual' || startFrameConflictFields.length === 0);
    let originalState = shouldAnchorSelectedStartFrame && startFrame
        ? createAnchoredSplitStartState(seed, timeline, startFrame)
        : createInitialBranchState(seed);
    let emulatedState = cloneBranchState(originalState);
    let originalGlucoseSeeded = false;
    let splitActivated = Boolean(startFrame);
    let splitCloneCount = startFrame ? 1 : 0;
    let postSplitOriginalToEmulatedSyncCount = 0;
    let originalPostSplitLoggedLoopDosingApplicationCount = 0;
    let emulatedPostSplitLoggedLoopDosingApplicationCount = 0;
    let counterfactualStop: ReplayCounterfactualStop | undefined;

    for (let frameIndex = 0; frameIndex < firstReplayIndex; frameIndex += 1) {
        const frame = parsedLog.frames[frameIndex];
        results.push(buildLoggedRow(frame, fidelity));
        previousFrame = frame;
    }

    if (shouldAnchorSelectedStartFrame && startFrame) {
        // A mid-log split uses the selected row as the bootstrap anchor. That keeps the
        // handoff honest for users: the chosen frame stays identical to the imported
        // log, while later frames replay from the logged post-frame state.
        results.push(
            buildAnchoredSplitStartRow(
                startFrame,
                fidelity,
                executionMode,
                originalState,
                splitCloneCount,
            ),
        );
        previousFrame = startFrame;
    }

    for (const [frameIndex, frame] of parsedLog.frames.entries()) {
        if (frameIndex < firstReplayIndex || (shouldAnchorSelectedStartFrame && frameIndex === firstReplayIndex)) {
            continue;
        }

        if (!originalGlucoseSeeded) {
            // Bootstrapping from the replay seed history preserves the pre-frame
            // glucose window determine-basal used, which is required for the first
            // replayed delta/average trend fields to be meaningful.
            originalState = {
                ...originalState,
                glucoseState: seedBranchGlucoseStateFromSeed(originalState.seed.glucose, branchGlucoseReplayMode),
            };
            emulatedState = {
                ...emulatedState,
                glucoseState: seedBranchGlucoseStateFromSeed(emulatedState.seed.glucose, branchGlucoseReplayMode),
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

        let stopAtCurrentFrame = false;
        if (splitActivated && overrideEnabled) {
            const conflictingFields = findOverrideConflictFields(previousFrame?.input, frame.input, overrideProfile);
            if (conflictingFields.length > 0) {
                overrideEnabled = false;
                if (executionMode === 'counterfactual') {
                    counterfactualStop ??= buildCounterfactualStop(frame, conflictingFields);
                    stopAtCurrentFrame = true;
                }
            }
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
            // The validation branch is anchored to the logged determine-basal input.
            // Branch-local glucose replay still updates in the background so future
            // counterfactual projections can start from the observed glucose path.
            useDerivedGlucoseInput: false,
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
        let emulatedContext: typeof originalFrame.context | undefined = undefined;
        if (splitActivated && reachedSplitFrame && !stopAtCurrentFrame && !counterfactualStop) {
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
                // Only counterfactual replay should switch determine-basal onto
                // projected glucose inputs. Unchanged parity mode stays anchored to
                // the logged glucoseStatus so branch divergence comes from actual
                // treatment/path changes, not synthetic glucose drift.
                useDerivedGlucoseInput: executionMode === 'counterfactual',
            });
            emulatedBranchExecuted = true;
            emulatedState = emulatedFrame.state;
            emulatedContext = emulatedFrame.context;
            emulatedPostSplitLoggedLoopDosingApplicationCount = emulatedState.loggedLoopDosingApplicationCount;
            emulatedState = {
                ...emulatedState,
                glucoseState: advanceBgReplay(emulatedFrame.glucoseState, {
                    time: frame.input.currentTime,
                    originalBg: originalFrame.state.sharedState.glucoseSamples.at(-1)?.bg ?? originalFrame.state.glucoseState.latest?.emulatedBg ?? frame.input.glucoseStatus.glucose,
                    originalActivity: originalFrame.branch.insulin.activity,
                    emulatedActivity: emulatedFrame.branch.insulin.activity,
                    originalSensitivity: originalFrame.branch.variable_sens ?? frame.input.profile.sens,
                    emulatedSensitivity: emulatedFrame.branch.variable_sens ?? frame.input.profile.sens,
                }),
            };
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
        const loggedEffectiveBasalRate = frame.input.currentTemp.duration > 0
            ? frame.input.currentTemp.rate
            : frame.input.profile.current_basal;
        const loggedEffectiveBasalDuration = frame.input.currentTemp.duration > 0
            ? frame.input.currentTemp.duration
            : 0;
        const loggedInsulin = {
            iob: frame.loggedResult?.IOB ?? frame.input.iobData[0]?.iob ?? 0,
            activity: frame.input.iobData[0]?.activity ?? 0,
            bgi: -((frame.input.iobData[0]?.activity ?? 0) * (frame.loggedResult?.variable_sens ?? frame.input.profile.sens) * 5),
        };

        results.push({
            og: ogBranch,
            emulated: adjustedEmulatedBranch,
            logged: {
                glucoseStatus: frame.input.glucoseStatus,
                result: frame.loggedResult,
                outUnits: frame.input.profile.out_units,
                currentTime: new Date(frame.input.currentTime),
                currentBasal: frame.input.profile.current_basal,
                effectiveBasalRate: loggedEffectiveBasalRate,
                effectiveBasalDuration: loggedEffectiveBasalDuration,
                insulin: loggedInsulin,
            },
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
                originalContext: originalFrame.context,
                emulatedContext,
                emulatedBranchExecuted,
                counterfactualStop,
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
