import { determineBasal, determineBasalUseProfileUnits } from '../aaps/determineBasal';
import { calculateCanonicalReplayIob } from '../kmp/calcEngine';
import { appendReplayHistory, buildReplayHistory, getReplayHistoryItemTimestamp, mergeReplayHistorySorted, resolveBasalProfile, resolveCurrentTempFromHistory } from '../replayHistory';
import { compareLoggedAndReplayed } from './branchComparison';
import { getTimelineSliceBetween } from './timeline';
import { applyBgReplayToGlucoseStatus, branchGlucoseReplayMode, updateOriginalGlucoseState } from './glucoseReplay';
import { isMmolUnits } from '../units';
import type {
    AutoISFProfile,
    BasalRate,
    BranchGlucoseState,
    BranchValidation,
    DetermineBasalData,
    EmulationBranch,
    InsulinConfig,
    IobData,
    OverrideProfile,
    OverrideProfileConfig,
    ReplayBranchMode,
    ReplayBranchState,
    ReplayFidelity,
    ReplayFrame,
    ReplayHistoryItem,
    ReplayStateFootprint,
    ReplayTreatmentStoreCounts,
    ReplayTreatmentSummary,
    ReplayTimelineEntry,
    ReplayRuntimeSeed,
} from '../types';

type RunBranchFrameInput = {
    frame: ReplayFrame;
    frameIndex: number;
    state: ReplayBranchState;
    timeline: ReplayTimelineEntry[];
    insulinConfig: InsulinConfig;
    fidelity: ReplayFidelity;
    mode: ReplayBranchMode;
    overrideProfile?: OverrideProfile;
    glucoseStateOverride?: BranchGlucoseState;
};

type RunBranchFrameOutput = {
    state: ReplayBranchState;
    branch: EmulationBranch;
    glucoseState: BranchGlucoseState;
    rawResult: ReturnType<typeof determineBasal>;
    validation: BranchValidation;
};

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

function isTempBasalTreatment(item: ReplayHistoryItem): item is Extract<ReplayHistoryItem, { eventType: 'Temp Basal' }> {
    return 'eventType' in item && item.eventType === 'Temp Basal';
}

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

function cloneTimelineEntry(entry: ReplayTimelineEntry): ReplayTimelineEntry {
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
    };
}

export function shouldContinueOverride(previousStep: DetermineBasalData | undefined, currentStep: DetermineBasalData, overrideProfile: OverrideProfile | undefined): boolean {
    if (!previousStep || !overrideProfile) {
        return true;
    }

    for (const key in overrideProfile) {
        const typedKey = key as keyof OverrideProfileConfig;
        if (overrideProfile[typedKey] !== undefined && previousStep.profile[typedKey as keyof AutoISFProfile] !== currentStep.profile[typedKey as keyof AutoISFProfile]) {
            return false;
        }
    }

    return true;
}

function resolveReplayBasalProfile(profile: AutoISFProfile, seedBasalProfile?: BasalRate[]): BasalRate[] {
    if (seedBasalProfile && seedBasalProfile.length > 0) {
        return seedBasalProfile;
    }

    return resolveBasalProfile(profile);
}

function generateIobFromHistory(
    step: DetermineBasalData,
    profile: AutoISFProfile,
    currentTime: number,
    history: ReplayHistoryItem[],
    seedBasalProfile?: BasalRate[],
): IobData {
    return calculateCanonicalReplayIob(
        new Date(currentTime),
        {
            ...profile,
            basalprofile: resolveReplayBasalProfile(profile, seedBasalProfile),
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

function createBranchResult(step: DetermineBasalData, result: ReturnType<typeof determineBasalUseProfileUnits>, iobData: IobData, fidelity: ReplayFidelity, validation: BranchValidation): EmulationBranch {
    const hasNewTemp = result.rate !== undefined && result.duration !== undefined && result.duration > 0;
    const hasActiveTemp = step.currentTemp.duration > 0;

    return {
        ...result,
        currentTime: new Date(step.currentTime),
        is_mg_dl: !isMmolUnits(step.profile.out_units),
        effectiveBasalRate: hasNewTemp
            ? result.rate
            : hasActiveTemp
                ? step.currentTemp.rate
                : step.profile.current_basal,
        effectiveBasalDuration: hasNewTemp
            ? result.duration
            : hasActiveTemp
                ? step.currentTemp.duration
                : 0,
        insulin: {
            iob: iobData[0]?.iob ?? 0,
            activity: iobData[0]?.activity ?? 0,
            bgi: -((iobData[0]?.activity ?? 0) * result.variable_sens * 5),
        },
        replayFidelity: fidelity,
        validation,
    };
}

export function createInitialBranchState(seed: ReplayRuntimeSeed): ReplayBranchState {
    return {
        lastProcessedTime: undefined,
        activeTemp: seed.currentTemp,
        treatmentStore: [...seed.history],
        appliedTreatments: [],
        loggedLoopDosingApplicationCount: 0,
        validation: [],
        seed,
        hasEmulatedDosingHistory: false,
        firstPostSplitEmittedTreatment: undefined,
        fixedNonLoopEventApplicationCount: 0,
        glucoseState: {
            samples: [],
            mode: branchGlucoseReplayMode,
            seeded: false,
            approximationReasons: [],
        },
    };
}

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
        activeTempRate: state.activeTemp?.rate,
        activeTempDuration: state.activeTemp?.duration,
        firstPostSplitEmittedTreatment: state.firstPostSplitEmittedTreatment,
        fixedNonLoopEventApplicationCount: state.fixedNonLoopEventApplicationCount,
    };
}

export function cloneBranchState(state: ReplayBranchState): ReplayBranchState {
    return {
        ...state,
        activeTemp: state.activeTemp ? { ...state.activeTemp } : undefined,
        treatmentStore: state.treatmentStore.map(cloneHistoryItem),
        appliedTreatments: state.appliedTreatments.map(cloneTimelineEntry),
        validation: state.validation.map(cloneValidation),
        glucoseState: cloneGlucoseState(state.glucoseState),
        firstPostSplitEmittedTreatment: state.firstPostSplitEmittedTreatment
            ? { ...state.firstPostSplitEmittedTreatment }
            : undefined,
    };
}

export function advanceBranchStateToTime(state: ReplayBranchState, timeline: ReplayTimelineEntry[], frameTime: number, _mode: ReplayBranchMode, _fidelity: ReplayFidelity): ReplayBranchState {
    const nextState: ReplayBranchState = {
        ...state,
        treatmentStore: [...state.treatmentStore],
        appliedTreatments: [...state.appliedTreatments],
        validation: [...state.validation],
    };

    const slice = getTimelineSliceBetween(state.lastProcessedTime, frameTime, timeline);
    for (const entry of slice) {
        nextState.treatmentStore = appendReplayHistory(nextState.treatmentStore, [entry.payload.historyItem]);
        nextState.appliedTreatments.push(entry);
        nextState.loggedLoopDosingApplicationCount += 1;
    }

    nextState.lastProcessedTime = frameTime;
    nextState.activeTemp = resolveCurrentTempFromHistory(nextState.treatmentStore, state.seed.currentTemp ?? { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 }, frameTime);
    return nextState;
}

export function applyTimelineEntriesToState(state: ReplayBranchState, entries: ReplayTimelineEntry[]): ReplayBranchState {
    if (entries.length === 0) {
        return state;
    }

    let nextState: ReplayBranchState = {
        ...state,
        treatmentStore: [...state.treatmentStore],
        appliedTreatments: [...state.appliedTreatments],
    };

    for (const entry of entries) {
        nextState.treatmentStore = appendReplayHistory(nextState.treatmentStore, [entry.payload.historyItem]);
        nextState.appliedTreatments.push(entry);
        nextState.loggedLoopDosingApplicationCount += 1;
    }

    nextState.activeTemp = nextState.lastProcessedTime === undefined
        ? nextState.activeTemp
        : resolveCurrentTempFromHistory(nextState.treatmentStore, nextState.seed.currentTemp ?? { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 }, nextState.lastProcessedTime);

    return nextState;
}

export function deriveBranchStepInput(frame: ReplayFrame, state: ReplayBranchState, insulinConfig: InsulinConfig, mode: ReplayBranchMode, overrideProfile?: OverrideProfile, glucoseState?: BranchGlucoseState): DetermineBasalData {
    const profile = buildOverrideProfile(frame.input.profile, mode === 'emulated' ? overrideProfile : undefined);
    const insulinHistory = mergeReplayHistorySorted(state.seed.history24, state.treatmentStore);
    const fallbackCurrentTemp = state.seed.currentTemp ?? {
        temp: 'absolute',
        duration: 0,
        rate: frame.input.profile.current_basal,
        minutesrunning: 0,
    };
    const currentTemp = resolveCurrentTempFromHistory(state.treatmentStore, fallbackCurrentTemp, frame.input.currentTime);
    const insulinAwareStep = applyInsulinConfig({
        ...frame.input,
        profile,
        currentTemp,
    }, insulinConfig);
    const iobData = generateIobFromHistory(
        insulinAwareStep,
        insulinAwareStep.profile,
        frame.input.currentTime,
        insulinHistory,
        state.seed.basalprofile,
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

export function appendResultEvents(state: ReplayBranchState, historyItems: ReplayHistoryItem[]): ReplayBranchState {
    if (historyItems.length === 0) {
        return state;
    }

    return {
        ...state,
        treatmentStore: appendReplayHistory(state.treatmentStore, historyItems),
        activeTemp: state.lastProcessedTime === undefined
            ? state.activeTemp
            : resolveCurrentTempFromHistory(appendReplayHistory(state.treatmentStore, historyItems), state.seed.currentTemp ?? { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 }, state.lastProcessedTime),
    };
}

export function runBranchFrame(input: RunBranchFrameInput): RunBranchFrameOutput {
    let state = advanceBranchStateToTime(input.state, input.timeline, input.frame.timestamp, input.mode, input.fidelity);
    let glucoseState = input.glucoseStateOverride ?? state.glucoseState;
    const shouldRefreshFromCurrentFrame = input.glucoseStateOverride === undefined && glucoseState.seeded;

    if (shouldRefreshFromCurrentFrame) {
        glucoseState = updateOriginalGlucoseState(glucoseState, input.frame.input.glucoseStatus, input.frame.input.profile.target_bg);
    }

    const shouldUseDerivedGlucose = input.mode === 'original' ? glucoseState.seeded : Boolean(glucoseState.lastDerivation);
    const step = deriveBranchStepInput(
        input.frame,
        state,
        input.insulinConfig,
        input.mode,
        input.overrideProfile,
        shouldUseDerivedGlucose ? glucoseState : undefined,
    );
    const rawResult = determineBasal(step);
    const displayResult = determineBasalUseProfileUnits(step);
    const validation = compareLoggedAndReplayed(input.frame.loggedResult, rawResult);
    const branch = createBranchResult(step, displayResult, step.iobData, input.fidelity, validation);
    const replayedHistory = buildReplayHistory(rawResult, new Date(input.frame.input.currentTime));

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
        state = appendResultEvents(state, replayedHistory);
        if (replayedHistory.length > 0) {
            state = {
                ...state,
                hasEmulatedDosingHistory: true,
            };
        }
    }

    return {
        state,
        branch,
        glucoseState,
        rawResult,
        validation,
    };
}
