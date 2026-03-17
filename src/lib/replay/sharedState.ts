import { appendGlucoseSample } from './glucoseHistory';
import { deriveReplayGlucoseStatus, seedBranchGlucoseState } from './glucoseReplay';
import type {
    AutoISFProfile,
    BranchGlucoseState,
    DetermineBasalData,
    ReplayCanonicalEffectiveProfileSwitchEvent,
    ReplayCanonicalEventBase,
    ReplayCanonicalFixedEvent,
    ReplayHistoryItem,
    ReplayCanonicalGlucoseEvent,
    ReplayCanonicalRunningModeEvent,
    ReplayCanonicalTempTargetEvent,
    ReplayEventReducer,
    ReplayFixedNonLoopEventEntry,
    ReplayGlucoseEventEntry,
    ReplayMealEntryV3,
    ReplayRuntimeSeed,
    ReplaySharedEffectiveProfileState,
    ReplaySharedGlucoseSample,
    ReplaySharedMealState,
    ReplaySharedProfileSwitchState,
    ReplaySharedState,
    ReplayTempTargetStateV3,
    ReplayRunningModeStateV3,
} from '../types';

function cloneMealEntry(entry: ReplayMealEntryV3): ReplayMealEntryV3 {
    return { ...entry };
}

function cloneSharedGlucoseSample(sample: ReplaySharedGlucoseSample): ReplaySharedGlucoseSample {
    return { ...sample };
}

function cloneTempTarget(target: ReplayTempTargetStateV3 | undefined): ReplayTempTargetStateV3 | undefined {
    return target ? { ...target } : undefined;
}

function cloneRunningMode(mode: ReplayRunningModeStateV3 | undefined): ReplayRunningModeStateV3 | undefined {
    return mode ? { ...mode, reasons: mode.reasons ? [...mode.reasons] : undefined } : undefined;
}

function cloneEffectiveProfile(profile: ReplaySharedEffectiveProfileState | undefined): ReplaySharedEffectiveProfileState | undefined {
    return profile ? { ...profile, profileSnapshot: { ...profile.profileSnapshot } } : undefined;
}

function cloneProfileSwitch(profileSwitch: ReplaySharedProfileSwitchState | undefined): ReplaySharedProfileSwitchState | undefined {
    return profileSwitch ? { ...profileSwitch } : undefined;
}

function cloneMealState(mealState: ReplaySharedMealState): ReplaySharedMealState {
    return {
        ...mealState,
        entries: mealState.entries.map(cloneMealEntry),
    };
}

/**
 * Seed checkpoints may come from generic event batches that only carry glucose
 * history. We still need one current glucose anchor at bootstrap time, so fall back
 * to the latest seeded sample at or before `atTime` when no glucoseStatus exists.
 */
function resolveSeedGlucoseAnchor(seed: ReplayRuntimeSeed): ReplaySharedGlucoseSample | undefined {
    if (seed.glucose.glucoseStatus) {
        return {
            time: seed.glucose.glucoseStatus.date,
            bg: seed.glucose.glucoseStatus.glucose,
            noise: seed.glucose.glucoseStatus.noise,
        };
    }

    const samplesAtOrBeforeSeed = seed.glucose.history
        .filter((sample) => sample.time <= seed.glucose.atTime)
        .sort((left, right) => left.time - right.time);
    const latest = samplesAtOrBeforeSeed.at(-1);

    return latest
        ? {
            entityId: latest.entityId,
            time: latest.time,
            bg: latest.glucose,
            noise: latest.noise,
            source: latest.source,
        }
        : undefined;
}

function upsertByEntityId<T extends { entityId?: string }>(items: readonly T[], nextItem: T): T[] {
    if (!nextItem.entityId) {
        return [...items, nextItem];
    }

    const index = items.findIndex((item) => item.entityId === nextItem.entityId);
    if (index === -1) {
        return [...items, nextItem];
    }

    const nextItems = [...items];
    nextItems[index] = nextItem;
    return nextItems;
}

function removeByEntityId<T extends { entityId?: string }>(items: readonly T[], entityId: string | undefined): T[] {
    if (!entityId) {
        return [...items];
    }

    return items.filter((item) => item.entityId !== entityId);
}

function resolveEntityRef(event: ReplayCanonicalEventBase): string | undefined {
    return event.targetEntityId ?? event.entityId;
}

function normalizeMealState(mealState: ReplaySharedMealState): ReplaySharedMealState {
    const sortedEntries = [...mealState.entries].sort((left, right) => left.time - right.time);
    const totalCarbs = sortedEntries.reduce((sum, entry) => sum + entry.carbs, 0);
    const lastCarbTime = sortedEntries.at(-1)?.time;

    return {
        ...mealState,
        carbs: sortedEntries.length > 0 ? totalCarbs : mealState.carbs,
        mealCOB: sortedEntries.length > 0 ? totalCarbs : mealState.mealCOB,
        lastCarbTime: lastCarbTime ?? mealState.lastCarbTime,
        entries: sortedEntries,
    };
}

function getHistoryItemTimestamp(item: ReplayHistoryItem): number {
    if ('eventType' in item && item.eventType === 'Temp Basal') {
        return new Date(item.timestamp).getTime();
    }

    return new Date(item.timestamp).getTime();
}

function applyHistoryItemsToMealState(mealState: ReplaySharedMealState, historyItems: readonly ReplayHistoryItem[]): ReplaySharedMealState {
    let nextMealState = mealState;

    for (const item of historyItems) {
        if ('_type' in item && item._type === 'Bolus') {
            const bolusTime = getHistoryItemTimestamp(item);
            nextMealState = {
                ...nextMealState,
                lastBolusTime: nextMealState.lastBolusTime === undefined
                    ? bolusTime
                    : Math.max(nextMealState.lastBolusTime, bolusTime),
            };
        }
    }

    return nextMealState;
}

function appendSharedGlucoseSample(samples: readonly ReplaySharedGlucoseSample[], sample: ReplaySharedGlucoseSample): ReplaySharedGlucoseSample[] {
    const withoutTarget = sample.entityId
        ? samples.filter((existing) => existing.entityId !== sample.entityId)
        : [...samples];
    const retained = withoutTarget.filter((existing) => existing.time !== sample.time);
    return [...retained, sample].sort((left, right) => left.time - right.time);
}

function removeSharedGlucoseSample(samples: readonly ReplaySharedGlucoseSample[], entityId: string | undefined): ReplaySharedGlucoseSample[] {
    if (!entityId) {
        return [...samples];
    }

    return samples.filter((sample) => sample.entityId !== entityId);
}

function isTempTargetActiveAtTime(target: ReplayTempTargetStateV3 | undefined, time: number): boolean {
    return Boolean(target && target.startTime <= time && (target.endTime === undefined || time < target.endTime));
}

function isRunningModeActiveAtTime(mode: ReplayRunningModeStateV3 | undefined, time: number): boolean {
    return Boolean(mode && mode.startTime <= time && (mode.endTime === undefined || time < mode.endTime));
}

export function resolveActiveTempTarget(sharedState: ReplaySharedState, time: number): ReplayTempTargetStateV3 | undefined {
    return isTempTargetActiveAtTime(sharedState.activeTempTarget, time)
        ? sharedState.activeTempTarget
        : undefined;
}

export function resolveActiveEffectiveProfile(sharedState: ReplaySharedState, time: number): ReplaySharedEffectiveProfileState | undefined {
    const activeProfile = sharedState.activeEffectiveProfile;
    if (!activeProfile) {
        return undefined;
    }

    return activeProfile.startTime <= time ? activeProfile : undefined;
}

export function resolveActiveRunningMode(sharedState: ReplaySharedState, time: number): ReplayRunningModeStateV3 | undefined {
    return isRunningModeActiveAtTime(sharedState.activeRunningMode, time)
        ? sharedState.activeRunningMode
        : undefined;
}

function buildProfileFromSnapshot(baseProfile: AutoISFProfile, snapshot: ReplaySharedEffectiveProfileState | undefined): AutoISFProfile {
    if (!snapshot) {
        return baseProfile;
    }

    const seedProfile = snapshot.profileSnapshot;
    return {
        ...baseProfile,
        ...(seedProfile.profile as Partial<AutoISFProfile>),
        basalprofile: seedProfile.basalprofile.length > 0 ? seedProfile.basalprofile : baseProfile.basalprofile,
        current_basal: seedProfile.current_basal,
        target_bg: seedProfile.target_bg,
        min_bg: seedProfile.min_bg,
        max_bg: seedProfile.max_bg,
        sens: seedProfile.sens,
        carb_ratio: seedProfile.carb_ratio,
        dia: seedProfile.dia,
        insulinModel: seedProfile.insulinModel ?? baseProfile.insulinModel,
        insulinPeakTime: seedProfile.insulinPeakTime ?? baseProfile.insulinPeakTime,
        useCustomPeakTime: seedProfile.useCustomPeakTime ?? baseProfile.useCustomPeakTime,
    };
}

export function createInitialSharedState(seed: ReplayRuntimeSeed): ReplaySharedState {
    const glucoseSamples = seed.glucose.history.reduce<ReplaySharedGlucoseSample[]>((samples, sample) => {
        return appendSharedGlucoseSample(samples, {
            entityId: sample.entityId,
            time: sample.time,
            bg: sample.glucose,
            noise: sample.noise,
            source: sample.source,
        });
    }, []);
    const seedSample = resolveSeedGlucoseAnchor(seed);
    const seededGlucoseSamples = seedSample
        ? appendSharedGlucoseSample(glucoseSamples, seedSample)
        : glucoseSamples;

    return {
        activeTempTarget: seed.tempTargets.active ?? undefined,
        activeRunningMode: seed.runningMode.active,
        activeEffectiveProfile: seed.profile.activeProfileSwitch
            ? {
                entityId: seed.profile.activeProfileSwitch.effectiveProfileSwitchId,
                startTime: seed.profile.activeProfileSwitch.startTime ?? seed.glucose.atTime,
                profileSnapshot: seed.profile,
            }
            : undefined,
        activeProfileSwitch: seed.profile.activeProfileSwitch,
        mealState: {
            carbs: seed.meals.carbs,
            mealCOB: seed.meals.mealCOB,
            lastCarbTime: seed.meals.lastCarbTime,
            lastBolusTime: seed.meals.lastBolusTime,
            bwFound: seed.meals.bwFound,
            bwCarbs: seed.meals.bwCarbs,
            slopeFromMaxDeviation: seed.meals.slopeFromMaxDeviation,
            slopeFromMinDeviation: seed.meals.slopeFromMinDeviation,
            entries: (seed.meals.entries ?? []).map(cloneMealEntry),
        },
        glucoseSamples: seededGlucoseSamples,
        glucoseUseFsl1MinuteRaw: seed.glucose.glucoseStatus?.useFSL1minuteRaw ?? false,
    };
}

export function cloneSharedState(sharedState: ReplaySharedState): ReplaySharedState {
    return {
        activeTempTarget: cloneTempTarget(sharedState.activeTempTarget),
        activeRunningMode: cloneRunningMode(sharedState.activeRunningMode),
        activeEffectiveProfile: cloneEffectiveProfile(sharedState.activeEffectiveProfile),
        activeProfileSwitch: cloneProfileSwitch(sharedState.activeProfileSwitch),
        mealState: cloneMealState(sharedState.mealState),
        glucoseSamples: sharedState.glucoseSamples.map(cloneSharedGlucoseSample),
        glucoseUseFsl1MinuteRaw: sharedState.glucoseUseFsl1MinuteRaw,
    };
}

const fixedEventReducer: ReplayEventReducer<ReplaySharedState, ReplayCanonicalFixedEvent> = {
    apply(state, event) {
        switch (event.kind) {
            case 'carbs': {
                if (event.lifecycle === 'invalidated') {
                    return {
                        ...state,
                        mealState: normalizeMealState({
                            ...state.mealState,
                            entries: removeByEntityId(state.mealState.entries, resolveEntityRef(event)),
                        }),
                    };
                }

                const entry: ReplayMealEntryV3 = {
                    entityId: event.entityId,
                    time: event.timestamp,
                    carbs: event.carbs,
                    absorptionTime: event.absorptionTime,
                    source: event.source,
                };

                return {
                    ...state,
                    mealState: normalizeMealState({
                        ...state.mealState,
                        entries: upsertByEntityId(state.mealState.entries, entry),
                    }),
                };
            }
            case 'temp_target': {
                if (event.lifecycle !== 'active') {
                    const entityRef = resolveEntityRef(event);
                    if (state.activeTempTarget?.entityId && state.activeTempTarget.entityId === entityRef) {
                        return { ...state, activeTempTarget: undefined };
                    }
                    return state;
                }

                const nextTarget: ReplayTempTargetStateV3 = {
                    entityId: event.entityId,
                    startTime: event.startTime,
                    endTime: event.endTime,
                    targetBottom: event.targetBottom,
                    targetTop: event.targetTop,
                    reason: event.reason,
                };

                return { ...state, activeTempTarget: nextTarget };
            }
            case 'profile_switch': {
                if (event.lifecycle !== 'active') {
                    const entityRef = resolveEntityRef(event);
                    if (state.activeProfileSwitch?.profileSwitchId === entityRef || state.activeProfileSwitch?.effectiveProfileSwitchId === entityRef) {
                        return { ...state, activeProfileSwitch: undefined };
                    }
                    return state;
                }

                return {
                    ...state,
                    activeProfileSwitch: {
                        ...state.activeProfileSwitch,
                        profileSwitchId: event.entityId,
                        profileName: event.profileName,
                        percentage: event.percentage,
                        timeshift: event.timeshift,
                        duration: event.duration,
                        startTime: event.startTime,
                        endTime: event.startTime + (event.duration * 60000),
                    },
                };
            }
            case 'effective_profile_switch': {
                if (event.lifecycle !== 'active') {
                    const entityRef = resolveEntityRef(event);
                    if (state.activeEffectiveProfile?.entityId === entityRef) {
                        return { ...state, activeEffectiveProfile: undefined };
                    }
                    return state;
                }

                return {
                    ...state,
                    activeEffectiveProfile: {
                        entityId: event.entityId,
                        startTime: event.startTime,
                        profileSnapshot: event.profileSnapshot,
                    },
                    activeProfileSwitch: {
                        ...state.activeProfileSwitch,
                        effectiveProfileSwitchId: event.entityId,
                        startTime: event.startTime,
                    },
                };
            }
            case 'running_mode': {
                if (event.lifecycle !== 'active') {
                    const entityRef = resolveEntityRef(event);
                    if (state.activeRunningMode?.entityId === entityRef) {
                        return { ...state, activeRunningMode: undefined };
                    }
                    return state;
                }

                return {
                    ...state,
                    activeRunningMode: {
                        entityId: event.entityId,
                        mode: event.mode,
                        startTime: event.startTime,
                        endTime: event.startTime + (event.duration * 60000),
                        autoForced: event.autoForced,
                        reasons: event.reasons ? [...event.reasons] : undefined,
                    },
                };
            }
        }
    },
};

const glucoseEventReducer: ReplayEventReducer<ReplaySharedState, ReplayCanonicalGlucoseEvent> = {
    apply(state, event) {
        if (event.action === 'invalidate') {
            return {
                ...state,
                glucoseSamples: removeSharedGlucoseSample(state.glucoseSamples, resolveEntityRef(event)),
            };
        }

        return {
            ...state,
            glucoseSamples: appendSharedGlucoseSample(state.glucoseSamples, {
                entityId: event.entityId,
                time: event.time,
                bg: event.glucose,
                noise: event.noise,
                source: event.source,
            }),
        };
    },
};

export function applyFixedEvent(sharedState: ReplaySharedState, event: ReplayCanonicalFixedEvent): ReplaySharedState {
    return fixedEventReducer.apply(sharedState, event);
}

export function applyGlucoseEvent(sharedState: ReplaySharedState, event: ReplayCanonicalGlucoseEvent): ReplaySharedState {
    return glucoseEventReducer.apply(sharedState, event);
}

export function applyFixedTimelineEntries(sharedState: ReplaySharedState, entries: readonly ReplayFixedNonLoopEventEntry[]): ReplaySharedState {
    let nextState = sharedState;
    for (const entry of entries) {
        nextState = applyFixedEvent(nextState, entry.payload);
    }
    return nextState;
}

export function applyGlucoseTimelineEntries(sharedState: ReplaySharedState, entries: readonly ReplayGlucoseEventEntry[]): ReplaySharedState {
    let nextState = sharedState;
    for (const entry of entries) {
        nextState = applyGlucoseEvent(nextState, entry.payload);
    }
    return nextState;
}

export function deriveProfileFromSharedState(baseProfile: AutoISFProfile, sharedState: ReplaySharedState, time: number): AutoISFProfile {
    let nextProfile = buildProfileFromSnapshot(baseProfile, sharedState.activeEffectiveProfile);
    const activeTempTarget = isTempTargetActiveAtTime(sharedState.activeTempTarget, time)
        ? sharedState.activeTempTarget
        : undefined;

    if (activeTempTarget) {
        const targetBottom = activeTempTarget.targetBottom ?? nextProfile.min_bg;
        const targetTop = activeTempTarget.targetTop ?? nextProfile.max_bg;
        nextProfile = {
            ...nextProfile,
            min_bg: targetBottom,
            max_bg: targetTop,
            target_bg: (targetBottom + targetTop) / 2,
            temptargetSet: true,
        };
    } else {
        nextProfile = {
            ...nextProfile,
            temptargetSet: false,
        };
    }

    return nextProfile;
}

export function deriveMealDataFromSharedState(frameInput: DetermineBasalData['mealData'], sharedState: ReplaySharedState): DetermineBasalData['mealData'] {
    return {
        ...frameInput,
        carbs: sharedState.mealState.carbs ?? frameInput.carbs,
        mealCOB: sharedState.mealState.mealCOB ?? frameInput.mealCOB,
        lastCarbTime: sharedState.mealState.lastCarbTime ?? frameInput.lastCarbTime,
        lastBolusTime: sharedState.mealState.lastBolusTime ?? frameInput.lastBolusTime,
        bwFound: sharedState.mealState.bwFound ?? frameInput.bwFound,
        bwCarbs: sharedState.mealState.bwCarbs ?? frameInput.bwCarbs,
        slopeFromMaxDeviation: sharedState.mealState.slopeFromMaxDeviation ?? frameInput.slopeFromMaxDeviation,
        slopeFromMinDeviation: sharedState.mealState.slopeFromMinDeviation ?? frameInput.slopeFromMinDeviation,
    };
}

export function applyHistoryItemsToSharedState(sharedState: ReplaySharedState, historyItems: readonly ReplayHistoryItem[]): ReplaySharedState {
    if (historyItems.length === 0) {
        return sharedState;
    }

    return {
        ...sharedState,
        mealState: applyHistoryItemsToMealState(sharedState.mealState, historyItems),
    };
}

export function syncBranchGlucoseStateFromShared(
    state: BranchGlucoseState,
    sharedState: ReplaySharedState,
    baseline: DetermineBasalData['glucoseStatus'],
    targetBg: number,
    frameTime: number,
): BranchGlucoseState {
    const nextSamples = sharedState.glucoseSamples.filter((sample) => {
        if (sample.time > frameTime) {
            return false;
        }

        if (state.lastSyncedSharedGlucoseTime === undefined) {
            return true;
        }

        return sample.time > state.lastSyncedSharedGlucoseTime;
    });

    if (nextSamples.length === 0) {
        return state;
    }

    let nextState = state.seeded
        ? {
            ...state,
            approximationReasons: [...state.approximationReasons],
        }
        : {
            ...seedBranchGlucoseState({
                ...baseline,
                glucose: nextSamples[0].bg,
                noise: nextSamples[0].noise ?? baseline.noise,
                date: nextSamples[0].time,
                useFSL1minuteRaw: sharedState.glucoseUseFsl1MinuteRaw,
            }, state.mode),
            approximationReasons: [],
        };

    const appendStartIndex = state.seeded ? 0 : 1;
    for (let index = appendStartIndex; index < nextSamples.length; index += 1) {
        const sample = nextSamples[index];
        nextState = appendGlucoseSample(nextState, { time: sample.time, bg: sample.bg });
    }

    const latestSample = nextSamples.at(-1);

    return {
        ...deriveReplayGlucoseStatus(nextState, {
            ...baseline,
            glucose: latestSample?.bg ?? baseline.glucose,
            noise: latestSample?.noise ?? baseline.noise,
            date: latestSample?.time ?? baseline.date,
            useFSL1minuteRaw: sharedState.glucoseUseFsl1MinuteRaw,
        }, targetBg, latestSample?.time ?? frameTime),
        lastSyncedSharedGlucoseTime: latestSample?.time ?? state.lastSyncedSharedGlucoseTime,
    };
}
