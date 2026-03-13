import { determineBasal, determineBasalUseProfileUnits } from '../aaps/determineBasal';
import { calculateCanonicalReplayIob } from '../kmp/calcEngine';
import { appendReplayHistory, buildReplayHistory, resolveBasalProfile, resolveCurrentTempFromHistory } from '../replayHistory';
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
    ReplaySeed,
    ReplayTimelineEntry,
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
    if (history.length === 0) {
        return step.iobData;
    }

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
    return {
        ...result,
        currentTime: new Date(step.currentTime),
        is_mg_dl: !isMmolUnits(step.profile.out_units),
        insulin: {
            iob: iobData[0]?.iob ?? 0,
            activity: iobData[0]?.activity ?? 0,
            bgi: -((iobData[0]?.activity ?? 0) * result.variable_sens * 5),
        },
        replayFidelity: fidelity,
        validation,
    };
}

export function createInitialBranchState(seed: ReplaySeed): ReplayBranchState {
    return {
        timelineIndex: 0,
        lastProcessedTime: undefined,
        activeTemp: seed.currentTemp,
        treatmentStore: [],
        appliedTreatments: [],
        validation: [],
        seed,
        usedInferredEvents: 0,
        hasEmulatedDosingHistory: false,
        glucoseState: {
            samples: [],
            mode: branchGlucoseReplayMode,
            seeded: false,
            approximationReasons: [],
        },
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
        if (entry.kind === 'inferred-treatment' && (_fidelity.level === 'exact' || (_mode === 'emulated' && nextState.hasEmulatedDosingHistory))) {
            continue;
        }

        if (entry.kind === 'checkpoint') {
            continue;
        }

        nextState.treatmentStore = appendReplayHistory(nextState.treatmentStore, [entry.payload.historyItem]);
        nextState.appliedTreatments.push(entry);
        if (entry.kind === 'inferred-treatment') {
            nextState.usedInferredEvents += 1;
        }
    }

    nextState.lastProcessedTime = frameTime;
    nextState.timelineIndex = timeline.findIndex((entry) => entry.time > frameTime);
    if (nextState.timelineIndex < 0) {
        nextState.timelineIndex = timeline.length;
    }
    nextState.activeTemp = resolveCurrentTempFromHistory(nextState.treatmentStore, state.seed.currentTemp ?? { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 }, frameTime);
    return nextState;
}

export function deriveBranchStepInput(frame: ReplayFrame, state: ReplayBranchState, insulinConfig: InsulinConfig, mode: ReplayBranchMode, overrideProfile?: OverrideProfile, glucoseState?: BranchGlucoseState): DetermineBasalData {
    const profile = buildOverrideProfile(frame.input.profile, mode === 'emulated' ? overrideProfile : undefined);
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
        state.treatmentStore,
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
    let state = advanceBranchStateToTime(input.state, input.timeline, input.frame.input.currentTime, input.mode, input.fidelity);
    let glucoseState = input.glucoseStateOverride ?? state.glucoseState;
    const shouldUseDerivedGlucose = input.mode === 'original' ? glucoseState.seeded : Boolean(glucoseState.lastDerivation);

    if (input.mode === 'original' && glucoseState.seeded) {
        glucoseState = updateOriginalGlucoseState(glucoseState, input.frame.input.glucoseStatus, input.frame.input.profile.target_bg);
    }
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

    if (input.mode === 'original' && !shouldUseDerivedGlucose) {
        glucoseState = updateOriginalGlucoseState(glucoseState, input.frame.input.glucoseStatus, input.frame.input.profile.target_bg);
    }

    state = {
        ...state,
        glucoseState,
        validation: [...state.validation, validation],
    };

    if (input.mode === 'emulated') {
        const replayedHistory = buildReplayHistory(rawResult, new Date(input.frame.input.currentTime));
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
