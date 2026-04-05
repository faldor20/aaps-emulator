import { convertDetermineBasalResultToProfileUnits, determineBasal } from '../aaps/determineBasal';
import { calculateCanonicalReplayIob } from '../kmp/calcEngine';
import {
    appendReplayHistory,
    buildNeutralCurrentTemp,
    buildReplayHistory,
    getReplayHistoryItemTimestamp,
    mergeReplayHistorySorted,
    resolveBasalProfile,
    resolveCurrentTempFromHistory,
} from '../replayHistory';
import { compareLoggedAndReplayed } from './branchComparison';
import { advanceTimelineCursorPastTime, createReplayTimelineCursor, getTimelineEntriesAtTime, takeTimelineFamilySliceThroughTime, takeTimelineSliceBeforeTime } from './timeline';
import { applyBgReplayToGlucoseStatus, branchGlucoseReplayMode, updateOriginalGlucoseState } from './glucoseReplay';
import {
    applyHistoryItemsToSharedState,
    applyFixedTimelineEntries,
    applyGlucoseTimelineEntries,
    cloneSharedState,
    createInitialSharedState,
    deriveMealDataFromSharedState,
    deriveProfileFromSharedState,
    materializeProfileFromSeed,
    resolveActiveRunningMode,
    resolveActiveProfileSwitch,
    resolveActiveTempTarget,
    syncBranchGlucoseStateFromShared,
} from './sharedState';
import { isMmolUnits } from '../units';
import type {
    AutoISFProfile,
    BranchGlucoseState,
    BranchValidation,
    CurrentTemp,
    DetermineBasalData,
    EmulationBranch,
    InsulinConfig,
    IobData,
    OverrideProfile,
    OverrideProfileConfig,
    ReplayBranchContext,
    ReplayBranchMode,
    ReplayBranchState,
    ReplayCheckpointRuntimeSnapshot,
    ReplayFidelity,
    ReplayFrame,
    ReplayHistoryItem,
    ReplayStateFootprint,
    ReplayTreatmentStoreCounts,
    ReplayTreatmentSummary,
    ReplayTimelineEntry,
    ReplayTimeline,
    ReplayRuntimeSeed,
} from '../types';

type RunBranchFrameInput = {
    frame: ReplayFrame;
    frameIndex: number;
    state: ReplayBranchState;
    timeline: ReplayTimeline;
    insulinConfig: InsulinConfig;
    fidelity: ReplayFidelity;
    mode: ReplayBranchMode;
    overrideProfile?: OverrideProfile;
    glucoseStateOverride?: BranchGlucoseState;
    useDerivedGlucoseInput?: boolean;
};

type RunBranchFrameOutput = {
    state: ReplayBranchState;
    branch: EmulationBranch;
    glucoseState: BranchGlucoseState;
    rawResult: ReturnType<typeof determineBasal>;
    validation: BranchValidation;
    context: ReplayBranchContext;
};

/**
 * Replaces only the insulin-model settings on a logged frame input.
 * Replay stays anchored to imported frame data while still letting the user swap the
 * insulin preset used by the calculations.
 */
function applyInsulinConfig(step: DetermineBasalData, selectedInsulinConfig: InsulinConfig): DetermineBasalData {
    return {
        ...step,
        profile: {
            ...step.profile,
            ...selectedInsulinConfig,
        },
    };
}

function buildOverrideProfile(stepProfile: AutoISFProfile, overrideProfile: OverrideProfile | undefined) {
    return overrideProfile ? { ...stepProfile, ...overrideProfile } : stepProfile;
}

/** Small helper to keep replay-history branching readable. */
function isTempBasalTreatment(item: ReplayHistoryItem): item is Extract<ReplayHistoryItem, { eventType: 'Temp Basal' }> {
    return 'eventType' in item && item.eventType === 'Temp Basal';
}

/**
 * Converts a full replay history item into the compact summary shape used by replay
 * diagnostics and tests.
 */
function toTreatmentSummary(item: ReplayHistoryItem): ReplayTreatmentSummary {
    if (isTempBasalTreatment(item)) {
        return {
            type: 'temp_basal',
            timestamp: getReplayHistoryItemTimestamp(item),
            rate: item.rate,
            duration: item.duration,
        };
    }

    return {
        type: 'bolus',
        timestamp: getReplayHistoryItemTimestamp(item),
        amount: item.amount,
    };
}

function countTreatments(items: readonly ReplayHistoryItem[]): ReplayTreatmentStoreCounts {
    let bolus = 0;
    let tempBasal = 0;

    for (const item of items) {
        if (isTempBasalTreatment(item)) {
            tempBasal += 1;
        } else {
            bolus += 1;
        }
    }

    return { bolus, tempBasal };
}

function cloneHistoryItem(item: ReplayHistoryItem): ReplayHistoryItem {
    return isTempBasalTreatment(item)
        ? { ...item }
        : { ...item };
}

function cloneTimelineEntry(entry: ReplayTimeline['loopControlledEntries'][number]): ReplayTimeline['loopControlledEntries'][number] {
    return {
        ...entry,
        payload: {
            ...entry.payload,
            historyItem: cloneHistoryItem(entry.payload.historyItem),
            canonicalEvent: entry.payload.canonicalEvent,
        },
    };
}

function cloneValidation(validation: BranchValidation): BranchValidation {
    return {
        ...validation,
        deltas: { ...validation.deltas },
        reasons: [...validation.reasons],
    };
}

/**
 * Deep-clones glucose replay state because object identity after the split is part of
 * the replay contract: original and emulated must not share mutable glucose state.
 */
function cloneGlucoseState(glucoseState: BranchGlucoseState): BranchGlucoseState {
    return {
        ...glucoseState,
        samples: glucoseState.samples.map((sample) => ({ ...sample })),
        latest: glucoseState.latest ? { ...glucoseState.latest } : undefined,
        lastDerivation: glucoseState.lastDerivation
            ? {
                glucoseStatus: { ...glucoseState.lastDerivation.glucoseStatus },
                reasons: [...glucoseState.lastDerivation.reasons],
            }
            : undefined,
        approximationReasons: [...glucoseState.approximationReasons],
        lastSyncedSharedGlucoseTime: glucoseState.lastSyncedSharedGlucoseTime,
    };
}

/**
 * Lists the override-backed profile fields that changed between consecutive logged
 * frames. The caller decides whether that change should merely disable an override
 * or become an explicit counterfactual stop boundary.
 */
export function findOverrideConflictFields(
    previousStep: DetermineBasalData | undefined,
    currentStep: DetermineBasalData,
    overrideProfile: OverrideProfile | undefined,
): string[] {
    if (!previousStep || !overrideProfile) {
        return [];
    }

    const conflictingFields: string[] = [];

    for (const key in overrideProfile) {
        const typedKey = key as keyof OverrideProfileConfig;
        if (
            overrideProfile[typedKey] !== undefined
            && previousStep.profile[typedKey as keyof AutoISFProfile] !== currentStep.profile[typedKey as keyof AutoISFProfile]
        ) {
            conflictingFields.push(key);
        }
    }

    return conflictingFields;
}

/**
 * Stops applying an override once the logged profile itself changes beneath it.
 * This keeps overrides tied to a stable logged baseline rather than silently spanning
 * over unrelated profile changes in the imported log.
 */
export function shouldContinueOverride(previousStep: DetermineBasalData | undefined, currentStep: DetermineBasalData, overrideProfile: OverrideProfile | undefined): boolean {
    return findOverrideConflictFields(previousStep, currentStep, overrideProfile).length === 0;
}

function buildBranchFallbackCurrentTemp(state: ReplayBranchState, profile: AutoISFProfile, targetTime: number): CurrentTemp {
    if (state.seed.insulin.currentTemp.duration > 0) {
        return state.seed.insulin.currentTemp;
    }

    return buildNeutralCurrentTemp(profile, targetTime, state.seed.profile.basalprofile);
}

/**
 * Rebuilds IOB from replay history rather than trusting the logged frame snapshots.
 * That is what makes replay useful as a validator for history ordering and treatment
 * ingestion bugs.
 */
function generateIobFromHistory(
    step: DetermineBasalData,
    profile: AutoISFProfile,
    currentTime: number,
    history: ReplayHistoryItem[],
): IobData {
    return calculateCanonicalReplayIob(
        new Date(currentTime),
        {
            ...profile,
            basalprofile: resolveBasalProfile(profile, step.profile.basalprofile),
            dia: profile.dia ?? step.profile.dia ?? 9,
            peak: profile.peak ?? step.profile.peak ?? step.profile.insulinPeakTime ?? 0,
            curve: profile.curve ?? step.profile.curve ?? step.profile.insulinModel ?? 'rapid-acting',
            useCustomPeakTime: profile.useCustomPeakTime ?? step.profile.useCustomPeakTime ?? false,
            insulinPeakTime: profile.insulinPeakTime ?? step.profile.insulinPeakTime ?? step.profile.peak ?? 0,
        },
        history,
        step.autosensData,
        false,
    );
}

/**
 * Normalizes determine-basal output into the richer branch result used by the UI and
 * replay diagnostics.
 *
 * `effectiveBasalRate` carries forward an active temp when the current frame did not
 * emit a fresh temp command. Without that, the chart makes ongoing temps look like they
 * disappear after the frame where they were issued.
 */
function createBranchResult(step: DetermineBasalData, result: ReturnType<typeof determineBasal>, iobData: IobData, fidelity: ReplayFidelity, validation: BranchValidation): EmulationBranch {
    const hasNewTemp = result.rate !== undefined && result.duration !== undefined && result.duration > 0;
    const hasActiveTemp = step.currentTemp.duration > 0;
    const displayResult = convertDetermineBasalResultToProfileUnits(result, step.profile);

    return {
        ...displayResult,
        currentTime: new Date(step.currentTime),
        is_mg_dl: !isMmolUnits(step.profile.out_units),
        effectiveBasalRate: hasNewTemp
            ? displayResult.rate
            : step.currentTemp.rate,
        effectiveBasalDuration: hasNewTemp
            ? displayResult.duration
            : hasActiveTemp
                ? step.currentTemp.duration
                : 0,
        insulin: {
            iob: iobData[0]?.iob ?? 0,
            activity: iobData[0]?.activity ?? 0,
            bgi: -((iobData[0]?.activity ?? 0) * (displayResult.variable_sens ?? step.profile.sens) * 5),
        },
        replayFidelity: fidelity,
        validation,
        glucoseStatus: step.glucoseStatus,
        currentBasal: step.profile.current_basal,
    };
}

/**
 * Creates one branch state from the imported runtime seed.
 * Each branch gets its own mutable containers so post-split evolution can be checked
 * for accidental cross-pollination.
 */
export function createInitialBranchState(seed: ReplayRuntimeSeed): ReplayBranchState {
    return {
        lastProcessedTime: undefined,
        timelineCursor: createReplayTimelineCursor(),
        activeTemp: seed.insulin.currentTemp,
        sharedState: createInitialSharedState(seed),
        treatmentStore: [...seed.insulin.history],
        appliedTreatments: [],
        loggedLoopDosingApplicationCount: 0,
        validation: [],
        seed,
        hasEmulatedDosingHistory: false,
        firstPostSplitEmittedTreatment: undefined,
        fixedNonLoopEventApplicationCount: 0,
        glucoseEventApplicationCount: 0,
        glucoseState: {
            samples: [],
            mode: branchGlucoseReplayMode,
            seeded: false,
            approximationReasons: [],
            lastSyncedSharedGlucoseTime: undefined,
        },
    };
}

function resolveStateActiveTemp(state: ReplayBranchState, profile: AutoISFProfile, targetTime: number, history: readonly ReplayHistoryItem[]): CurrentTemp {
    return resolveCurrentTempFromHistory(
        history,
        buildBranchFallbackCurrentTemp(state, profile, targetTime),
        targetTime,
    );
}

/** Compact diagnostic snapshot for first-divergence debugging. */
export function snapshotReplayStateFootprint(state: ReplayBranchState): ReplayStateFootprint {
    const latestAppliedTreatment = state.appliedTreatments[state.appliedTreatments.length - 1]?.payload.historyItem;

    return {
        treatmentStoreCount: state.treatmentStore.length,
        treatmentStoreCounts: countTreatments(state.treatmentStore),
        appliedTreatmentCount: state.appliedTreatments.length,
        loggedLoopDosingApplicationCount: state.loggedLoopDosingApplicationCount,
        latestAppliedTreatment: latestAppliedTreatment ? toTreatmentSummary(latestAppliedTreatment) : undefined,
        validationCount: state.validation.length,
        glucoseSampleCount: state.glucoseState.samples.length,
        glucoseEventApplicationCount: state.glucoseEventApplicationCount,
        activeTempRate: state.activeTemp?.rate,
        activeTempDuration: state.activeTemp?.duration,
        firstPostSplitEmittedTreatment: state.firstPostSplitEmittedTreatment,
        fixedNonLoopEventApplicationCount: state.fixedNonLoopEventApplicationCount,
    };
}

/**
 * Keeps per-frame diagnostics compact and branch-local.
 * We snapshot only the determine-basal inputs that explain drift, not the mutable
 * branch state objects themselves, so long logs do not accumulate whole-state copies.
 */
export function snapshotReplayBranchContext(state: ReplayBranchState, step: DetermineBasalData): ReplayBranchContext {
    const latestTreatment = state.treatmentStore[state.treatmentStore.length - 1];
    const latestAppliedTreatment = state.appliedTreatments[state.appliedTreatments.length - 1]?.payload.historyItem;

    return {
        activeTemp: { ...step.currentTemp },
        derivedProfile: {
            current_basal: step.profile.current_basal,
            target_bg: step.profile.target_bg,
            min_bg: step.profile.min_bg,
            max_bg: step.profile.max_bg,
            sens: step.profile.sens,
            carb_ratio: step.profile.carb_ratio,
            profile_percentage: step.profile.profile_percentage ?? 100,
            temptargetSet: step.profile.temptargetSet ?? false,
        },
        recentTreatments: {
            latestTreatment: latestTreatment ? toTreatmentSummary(latestTreatment) : undefined,
            latestAppliedTreatment: latestAppliedTreatment ? toTreatmentSummary(latestAppliedTreatment) : undefined,
            firstPostSplitEmittedTreatment: state.firstPostSplitEmittedTreatment
                ? { ...state.firstPostSplitEmittedTreatment }
                : undefined,
            hasEmulatedDosingHistory: state.hasEmulatedDosingHistory,
        },
    };
}

/**
 * Deep-clones the mutable parts of branch state at the split boundary.
 * This is one of the core replay invariants.
 */
export function cloneBranchState(state: ReplayBranchState): ReplayBranchState {
    return {
        ...state,
        timelineCursor: { ...state.timelineCursor },
        activeTemp: state.activeTemp ? { ...state.activeTemp } : undefined,
        sharedState: cloneSharedState(state.sharedState),
        treatmentStore: state.treatmentStore.map(cloneHistoryItem),
        appliedTreatments: state.appliedTreatments.map(cloneTimelineEntry),
        validation: state.validation.map(cloneValidation),
        glucoseState: cloneGlucoseState(state.glucoseState),
        firstPostSplitEmittedTreatment: state.firstPostSplitEmittedTreatment
            ? { ...state.firstPostSplitEmittedTreatment }
            : undefined,
        glucoseEventApplicationCount: state.glucoseEventApplicationCount,
    };
}

export function buildCheckpointRuntimeSnapshot(seed: ReplayRuntimeSeed, timeline: ReplayTimeline, timestamp: number): ReplayCheckpointRuntimeSnapshot {
    const baseProfile = materializeProfileFromSeed(seed.profile);
    let state = createInitialBranchState(seed);
    state = advanceBranchStateToTime(state, timeline, timestamp, baseProfile, 'original', { level: 'exact', reasons: [] });
    state = applyTimelineEntriesToState(state, getTimelineEntriesAtTime(timestamp, timeline), baseProfile, timeline);
    state.sharedState = {
        ...state.sharedState,
        activeProfileSwitch: seed.profile.activeProfileSwitch,
    };
    const effectiveProfile = deriveProfileFromSharedState(baseProfile, state.sharedState, timestamp);

    return {
        timestamp,
        activeTemp: resolveStateActiveTemp(state, effectiveProfile, timestamp, state.treatmentStore),
        activeTempTarget: resolveActiveTempTarget(state.sharedState, timestamp),
        activeRunningMode: resolveActiveRunningMode(state.sharedState, timestamp),
        effectiveProfile,
        activeProfileSwitch: resolveActiveProfileSwitch(state.sharedState, timestamp),
        mealState: state.sharedState.mealState,
    };
}

/**
 * Applies logged loop-controlled dosing strictly before the current frame.
 * Entries at the exact frame timestamp are intentionally excluded and handled by the
 * caller after the frame so split-boundary semantics stay deterministic.
 */
export function advanceBranchStateToTime(state: ReplayBranchState, timeline: ReplayTimeline, frameTime: number, profile: AutoISFProfile, _mode: ReplayBranchMode, _fidelity: ReplayFidelity): ReplayBranchState {
    const nextState: ReplayBranchState = {
        ...state,
        timelineCursor: { ...state.timelineCursor },
        sharedState: cloneSharedState(state.sharedState),
        treatmentStore: [...state.treatmentStore],
        appliedTreatments: [...state.appliedTreatments],
        validation: [...state.validation],
    };

    const { entries: fixedEntries, cursor: fixedCursor } = takeTimelineFamilySliceThroughTime(nextState.timelineCursor, frameTime, timeline, 'fixed');
    nextState.sharedState = applyFixedTimelineEntries(nextState.sharedState, fixedEntries);
    nextState.fixedNonLoopEventApplicationCount += fixedEntries.length;
    nextState.timelineCursor = fixedCursor;

    const { entries: glucoseEntries, cursor: glucoseCursor } = takeTimelineFamilySliceThroughTime(nextState.timelineCursor, frameTime, timeline, 'glucose');
    nextState.sharedState = applyGlucoseTimelineEntries(nextState.sharedState, glucoseEntries);
    nextState.glucoseEventApplicationCount += glucoseEntries.length;
    nextState.timelineCursor = glucoseCursor;

    const { cursor: pumpCursor } = takeTimelineFamilySliceThroughTime(nextState.timelineCursor, frameTime, timeline, 'pump_enact');
    nextState.timelineCursor = pumpCursor;

    const { entries: slice, cursor } = takeTimelineSliceBeforeTime(nextState.timelineCursor, frameTime, timeline.loopControlledEntries);
    for (const entry of slice) {
        nextState.treatmentStore = appendReplayHistory(nextState.treatmentStore, [entry.payload.historyItem]);
        nextState.sharedState = applyHistoryItemsToSharedState(nextState.sharedState, [entry.payload.historyItem]);
        nextState.appliedTreatments.push(entry);
        nextState.loggedLoopDosingApplicationCount += 1;
    }

    nextState.timelineCursor = cursor;
    nextState.lastProcessedTime = frameTime;
    nextState.activeTemp = resolveStateActiveTemp(nextState, profile, frameTime, nextState.treatmentStore);
    return nextState;
}

/**
 * Applies same-timestamp timeline entries after a frame has run.
 * This two-phase application is unusual, but it prevents same-timestamp dosing from
 * being pre-applied before the determine-basal call that is supposed to create it.
 */
export function applyTimelineEntriesToState(state: ReplayBranchState, entries: ReplayTimelineEntry[], profile: AutoISFProfile, timeline?: ReplayTimeline): ReplayBranchState {
    if (entries.length === 0) {
        return state;
    }

    let nextState: ReplayBranchState = {
        ...state,
        timelineCursor: { ...state.timelineCursor },
        treatmentStore: [...state.treatmentStore],
        appliedTreatments: [...state.appliedTreatments],
    };

    for (const entry of entries) {
        nextState.treatmentStore = appendReplayHistory(nextState.treatmentStore, [entry.payload.historyItem]);
        nextState.sharedState = applyHistoryItemsToSharedState(nextState.sharedState, [entry.payload.historyItem]);
        nextState.appliedTreatments.push(entry);
        nextState.loggedLoopDosingApplicationCount += 1;
    }

    const maxAppliedTime = entries.reduce<number | undefined>((latest, entry) => (
        latest === undefined || entry.time > latest ? entry.time : latest
    ), undefined);

    if (maxAppliedTime === undefined) {
        nextState.timelineCursor = state.timelineCursor;
    } else if (timeline) {
        nextState.timelineCursor = advanceTimelineCursorPastTime(state.timelineCursor, maxAppliedTime, timeline);
    } else {
        nextState.timelineCursor.nextLoopControlledEntryIndex = state.timelineCursor.nextLoopControlledEntryIndex + entries.length;
    }

    nextState.activeTemp = nextState.lastProcessedTime === undefined
        ? nextState.activeTemp
        : resolveStateActiveTemp(nextState, profile, nextState.lastProcessedTime, nextState.treatmentStore);

    return nextState;
}

/**
 * Builds the determine-basal input for one branch and one frame from branch-local state.
 * Current temp and IOB are reconstructed from replay history so branch drift shows up
 * naturally if history handling is wrong.
 */
export function deriveBranchStepInput(frame: ReplayFrame, state: ReplayBranchState, insulinConfig: InsulinConfig, mode: ReplayBranchMode, overrideProfile?: OverrideProfile, glucoseState?: BranchGlucoseState): DetermineBasalData {
    const resolvedProfile = deriveProfileFromSharedState(frame.input.profile, state.sharedState, frame.input.currentTime);
    const profile = buildOverrideProfile(resolvedProfile, mode === 'emulated' ? overrideProfile : undefined);
    const activeRunningMode = resolveActiveRunningMode(state.sharedState, frame.input.currentTime);
    const insulinHistory = mergeReplayHistorySorted(state.seed.insulin.history24, state.treatmentStore);
    const fallbackCurrentTemp = buildBranchFallbackCurrentTemp(state, profile, frame.input.currentTime);
    const currentTemp = resolveCurrentTempFromHistory(state.treatmentStore, fallbackCurrentTemp, frame.input.currentTime);
    const insulinAwareStep = applyInsulinConfig({
        ...frame.input,
        profile,
        mealData: deriveMealDataFromSharedState(frame.input.mealData, state.sharedState),
        microBolusAllowed: frame.input.microBolusAllowed
            && activeRunningMode?.mode !== 'DISCONNECTED_PUMP'
            && !activeRunningMode?.mode?.startsWith('SUSPENDED_'),
        currentTemp,
    }, insulinConfig);
    const iobData = generateIobFromHistory(
        insulinAwareStep,
        insulinAwareStep.profile,
        frame.input.currentTime,
        insulinHistory,
    );

    if (!glucoseState?.lastDerivation) {
        return {
            ...insulinAwareStep,
            iobData,
        };
    }

    return {
        ...insulinAwareStep,
        iobData,
        glucoseStatus: applyBgReplayToGlucoseStatus(insulinAwareStep.glucoseStatus, glucoseState, profile.target_bg),
    };
}

/**
 * Appends branch-emitted loop-controlled dosing into branch history.
 * This is what lets the emulated branch become its own post-split insulin world.
 */
export function appendResultEvents(state: ReplayBranchState, historyItems: ReplayHistoryItem[], profile: AutoISFProfile): ReplayBranchState {
    if (historyItems.length === 0) {
        return state;
    }

    const treatmentStore = appendReplayHistory(state.treatmentStore, historyItems);

    return {
        ...state,
        sharedState: applyHistoryItemsToSharedState(state.sharedState, historyItems),
        treatmentStore,
        activeTemp: state.lastProcessedTime === undefined
            ? state.activeTemp
            : resolveStateActiveTemp(state, profile, state.lastProcessedTime, treatmentStore),
    };
}

/**
 * Executes a single frame for a single branch.
 *
 * Responsibilities:
 * - advance branch history to the frame boundary
 * - rebuild current temp and IOB from branch-local history
 * - optionally apply replay-derived glucose inputs
 * - run determine-basal
 * - append branch-emitted loop dosing for the emulated branch
 */
export function runBranchFrame(input: RunBranchFrameInput): RunBranchFrameOutput {
    const frameProfile = input.frame.input.profile;
    let state = advanceBranchStateToTime(input.state, input.timeline, input.frame.timestamp, frameProfile, input.mode, input.fidelity);
    let glucoseState = input.glucoseStateOverride ?? state.glucoseState;
    const profileFromShared = deriveProfileFromSharedState(frameProfile, state.sharedState, input.frame.input.currentTime);

    if (state.glucoseEventApplicationCount > 0) {
        glucoseState = syncBranchGlucoseStateFromShared(
            glucoseState,
            state.sharedState,
            input.frame.input.glucoseStatus,
            profileFromShared.target_bg,
            input.frame.input.currentTime,
        );
    }

    const shouldRefreshFromCurrentFrame = input.glucoseStateOverride === undefined
        && glucoseState.seeded
        && state.glucoseEventApplicationCount === 0;

    if (shouldRefreshFromCurrentFrame) {
        glucoseState = updateOriginalGlucoseState(glucoseState, input.frame.input.glucoseStatus, input.frame.input.profile.target_bg);
    }

    const shouldUseDerivedGlucose = input.useDerivedGlucoseInput
        ?? (input.mode === 'original' ? glucoseState.seeded : Boolean(glucoseState.lastDerivation));
    const step = deriveBranchStepInput(
        input.frame,
        state,
        input.insulinConfig,
        input.mode,
        input.overrideProfile,
        shouldUseDerivedGlucose ? glucoseState : undefined,
    );
    const rawResult = determineBasal(step);
    const validation = compareLoggedAndReplayed(
        input.frame.loggedResult,
        rawResult,
        input.frame.input.profile.current_basal,
        step.profile.current_basal,
    );
    const branch = createBranchResult(step, rawResult, step.iobData, input.fidelity, validation);
    // For the original branch this is validation/debug information. For the emulated
    // branch it becomes future branch history.
    const replayedHistory = buildReplayHistory(rawResult, new Date(input.frame.input.currentTime), step.currentTemp);

    if (input.mode === 'original' && !shouldUseDerivedGlucose) {
        glucoseState = updateOriginalGlucoseState(glucoseState, input.frame.input.glucoseStatus, input.frame.input.profile.target_bg);
    }

    state = {
        ...state,
        glucoseState,
        validation: [...state.validation, validation],
        firstPostSplitEmittedTreatment: replayedHistory.length > 0
            ? state.firstPostSplitEmittedTreatment ?? toTreatmentSummary(replayedHistory[0])
            : state.firstPostSplitEmittedTreatment,
    };

    if (input.mode === 'emulated') {
        state = appendResultEvents(state, replayedHistory, step.profile);
        if (replayedHistory.length > 0) {
            state = {
                ...state,
                hasEmulatedDosingHistory: true,
            };
        }
    }

    const context = snapshotReplayBranchContext(state, step);

    return {
        state,
        branch,
        glucoseState,
        rawResult,
        validation,
        context,
    };
}
