import { appendGlucoseSample } from './glucoseHistory';
import { deriveReplayGlucoseStatus, seedBranchGlucoseState } from './glucoseReplay';
import type {
    AutoISFProfile,
    BranchGlucoseState,
    DetermineBasalData,
    ReplayCanonicalEventBase,
    ReplayCanonicalFixedEvent,
    ReplayHistoryItem,
    ReplayCanonicalGlucoseEvent,
    ReplayEventReducer,
    ReplayFixedNonLoopEventEntry,
    ReplayGlucoseEventEntry,
    ReplayMealEntryV3,
    ReplayProfileSeedV3,
    ReplayRuntimeSeed,
    ReplaySharedGlucoseSample,
    ReplaySharedMealState,
    ReplaySharedProfileSwitchState,
    ReplaySharedState,
    ReplayTempTargetStateV3,
    ReplayRunningModeStateV3,
} from '../types';
import { basalLookup } from '$lib/aaps/profile/basal';
import roundBasal from '$lib/aaps/round-basal.mjs';

function cloneMealEntry(entry: ReplayMealEntryV3): ReplayMealEntryV3 {
    return { ...entry };
}

function cloneSharedGlucoseSample(sample: ReplaySharedGlucoseSample): ReplaySharedGlucoseSample {
    return { ...sample };
}

/**
 * determine-basal expects the xDrip/AAPS noise code domain, not raw glucose-sized
 * numbers. Some imported fixtures duplicate the glucose reading into `noise`, which
 * would incorrectly force replay down the noisy-CGM fallback path.
 */
function normalizeReplaySensorNoise(noise: number | undefined): number | undefined {
    if (noise === undefined) {
        return undefined;
    }

    return Number.isFinite(noise) && noise >= 0 && noise <= 4
        ? noise
        : undefined;
}

function cloneTempTarget(target: ReplayTempTargetStateV3 | undefined): ReplayTempTargetStateV3 | undefined {
    return target ? { ...target } : undefined;
}

function cloneRunningMode(mode: ReplayRunningModeStateV3 | undefined): ReplayRunningModeStateV3 | undefined {
    return mode ? { ...mode, reasons: mode.reasons ? [...mode.reasons] : undefined } : undefined;
}

function cloneProfileSeed(profile: ReplayProfileSeedV3): ReplayProfileSeedV3 {
    return {
        ...profile,
        basalprofile: profile.basalprofile.map((entry) => ({ ...entry })),
        profile: structuredClone(profile.profile),
        activeProfileSwitch: profile.activeProfileSwitch ? { ...profile.activeProfileSwitch } : undefined,
    };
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
            noise: normalizeReplaySensorNoise(seed.glucose.glucoseStatus.noise),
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
            noise: normalizeReplaySensorNoise(latest.noise),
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

export function resolveActiveProfileSwitch(sharedState: ReplaySharedState, time: number): ReplaySharedProfileSwitchState | undefined {
    const activeProfileSwitch = sharedState.activeProfileSwitch;
    if (!activeProfileSwitch) {
        return undefined;
    }

    if (activeProfileSwitch.startTime !== undefined && activeProfileSwitch.startTime > time) {
        return undefined;
    }

    if (activeProfileSwitch.endTime !== undefined && activeProfileSwitch.endTime <= time) {
        return undefined;
    }

    return activeProfileSwitch;
}

export function resolveActiveRunningMode(sharedState: ReplaySharedState, time: number): ReplayRunningModeStateV3 | undefined {
    return isRunningModeActiveAtTime(sharedState.activeRunningMode, time)
        ? sharedState.activeRunningMode
        : undefined;
}

function roundTo(value: number, places: number): number {
    const factor = 10 ** places;
    return Math.round(value * factor) / factor;
}

function truncateProfileSwitch(
    profileSwitch: ReplaySharedProfileSwitchState | undefined,
    timestamp: number,
): ReplaySharedProfileSwitchState | undefined {
    if (!profileSwitch) {
        return undefined;
    }

    return {
        ...profileSwitch,
        endTime: profileSwitch.endTime === undefined ? timestamp : Math.min(profileSwitch.endTime, timestamp),
    };
}

function isProfileSwitchActiveAtTime(profileSwitch: ReplaySharedProfileSwitchState | undefined, time: number): boolean {
    if (!profileSwitch) {
        return false;
    }

    if (profileSwitch.startTime !== undefined && profileSwitch.startTime > time) {
        return false;
    }

    if (profileSwitch.endTime !== undefined && profileSwitch.endTime <= time) {
        return false;
    }

    return true;
}

function scaleBasalProfile(profile: NonNullable<AutoISFProfile['basalprofile']>, multiplier: number): AutoISFProfile['basalprofile'] {
    return profile?.map((entry) => ({
        ...entry,
        rate: roundTo(entry.rate * multiplier, 3),
    }));
}

function normalizeImplicitBasalLimits(profile: AutoISFProfile, originalCurrentBasal: number): AutoISFProfile {
    return {
        ...profile,
        max_basal: profile.max_basal === originalCurrentBasal
            ? profile.current_basal
            : profile.max_basal,
        max_daily_basal: profile.max_daily_basal === originalCurrentBasal
            ? profile.current_basal
            : profile.max_daily_basal,
    };
}

function resolveActiveProfileSeed(sharedState: ReplaySharedState, time: number): ReplayProfileSeedV3 {
    if (sharedState.activeProfileIsTemp && !resolveActiveProfileSwitch(sharedState, time)) {
        return sharedState.lastNonTempProfile;
    }

    return sharedState.activeProfile;
}

/**
 * Replay seeds preserve profile-only metadata such as timezone that does not
 * exist on determine-basal frame inputs. Keep looking at the seed snapshot for
 * schedule selection so replay does not depend on the host machine timezone.
 */
function resolveSeedProfileTimezone(profileSeed: ReplayProfileSeedV3): string | undefined {
    const seedProfile = profileSeed.profile as {
        timezone?: unknown;
        profile?: {
            timezone?: unknown;
        };
    };

    if (typeof seedProfile.timezone === 'string') {
        return seedProfile.timezone;
    }

    return typeof seedProfile.profile?.timezone === 'string'
        ? seedProfile.profile.timezone
        : undefined;
}

export function materializeProfileFromSeed(seedProfile: ReplayProfileSeedV3, fallbackProfile?: AutoISFProfile): AutoISFProfile {
    const seedValues = seedProfile.profile as Partial<AutoISFProfile>;
    return {
        ...fallbackProfile,
        ...seedValues,
        basalprofile: seedProfile.basalprofile.length > 0 ? seedProfile.basalprofile : fallbackProfile?.basalprofile ?? [],
        current_basal: seedProfile.current_basal,
        target_bg: seedProfile.target_bg,
        min_bg: seedProfile.min_bg,
        max_bg: seedProfile.max_bg,
        sens: seedProfile.sens,
        carb_ratio: seedProfile.carb_ratio,
        dia: seedProfile.dia,
        type: seedValues.type ?? fallbackProfile?.type ?? 'current',
        max_iob: seedValues.max_iob ?? fallbackProfile?.max_iob ?? 0,
        max_daily_basal: seedValues.max_daily_basal ?? fallbackProfile?.max_daily_basal ?? seedProfile.current_basal,
        max_basal: seedValues.max_basal ?? fallbackProfile?.max_basal ?? seedProfile.current_basal,
        max_daily_safety_multiplier: seedValues.max_daily_safety_multiplier ?? fallbackProfile?.max_daily_safety_multiplier ?? 0,
        current_basal_safety_multiplier: seedValues.current_basal_safety_multiplier ?? fallbackProfile?.current_basal_safety_multiplier ?? 0,
        high_temptarget_raises_sensitivity: seedValues.high_temptarget_raises_sensitivity ?? fallbackProfile?.high_temptarget_raises_sensitivity ?? false,
        low_temptarget_lowers_sensitivity: seedValues.low_temptarget_lowers_sensitivity ?? fallbackProfile?.low_temptarget_lowers_sensitivity ?? false,
        sensitivity_raises_target: seedValues.sensitivity_raises_target ?? fallbackProfile?.sensitivity_raises_target ?? false,
        resistance_lowers_target: seedValues.resistance_lowers_target ?? fallbackProfile?.resistance_lowers_target ?? false,
        adv_target_adjustments: seedValues.adv_target_adjustments ?? fallbackProfile?.adv_target_adjustments ?? false,
        exercise_mode: seedValues.exercise_mode ?? fallbackProfile?.exercise_mode ?? false,
        half_basal_exercise_target: seedValues.half_basal_exercise_target ?? fallbackProfile?.half_basal_exercise_target ?? seedProfile.target_bg,
        maxCOB: seedValues.maxCOB ?? fallbackProfile?.maxCOB ?? 0,
        skip_neutral_temps: seedValues.skip_neutral_temps ?? fallbackProfile?.skip_neutral_temps ?? false,
        remainingCarbsCap: seedValues.remainingCarbsCap ?? fallbackProfile?.remainingCarbsCap ?? 0,
        enableUAM: seedValues.enableUAM ?? fallbackProfile?.enableUAM ?? false,
        A52_risk_enable: seedValues.A52_risk_enable ?? fallbackProfile?.A52_risk_enable ?? false,
        SMBInterval: seedValues.SMBInterval ?? fallbackProfile?.SMBInterval ?? 0,
        enableSMB_with_COB: seedValues.enableSMB_with_COB ?? fallbackProfile?.enableSMB_with_COB ?? false,
        enableSMB_with_temptarget: seedValues.enableSMB_with_temptarget ?? fallbackProfile?.enableSMB_with_temptarget ?? false,
        allowSMB_with_high_temptarget: seedValues.allowSMB_with_high_temptarget ?? fallbackProfile?.allowSMB_with_high_temptarget ?? false,
        enableSMB_always: seedValues.enableSMB_always ?? fallbackProfile?.enableSMB_always ?? false,
        enableSMB_after_carbs: seedValues.enableSMB_after_carbs ?? fallbackProfile?.enableSMB_after_carbs ?? false,
        maxSMBBasalMinutes: seedValues.maxSMBBasalMinutes ?? fallbackProfile?.maxSMBBasalMinutes ?? 0,
        maxUAMSMBBasalMinutes: seedValues.maxUAMSMBBasalMinutes ?? fallbackProfile?.maxUAMSMBBasalMinutes ?? 0,
        bolus_increment: seedValues.bolus_increment ?? fallbackProfile?.bolus_increment ?? 0.1,
        carbsReqThreshold: seedValues.carbsReqThreshold ?? fallbackProfile?.carbsReqThreshold ?? 0,
        temptargetSet: seedValues.temptargetSet ?? fallbackProfile?.temptargetSet ?? false,
        autosens_max: seedValues.autosens_max ?? fallbackProfile?.autosens_max ?? 1,
        autoISF_version: seedValues.autoISF_version ?? fallbackProfile?.autoISF_version ?? 'unknown',
        enable_autoISF: seedValues.enable_autoISF ?? fallbackProfile?.enable_autoISF ?? false,
        autoISF_max: seedValues.autoISF_max ?? fallbackProfile?.autoISF_max ?? 1,
        autoISF_min: seedValues.autoISF_min ?? fallbackProfile?.autoISF_min ?? 1,
        bgAccel_ISF_weight: seedValues.bgAccel_ISF_weight ?? fallbackProfile?.bgAccel_ISF_weight ?? 0,
        bgBrake_ISF_weight: seedValues.bgBrake_ISF_weight ?? fallbackProfile?.bgBrake_ISF_weight ?? 0,
        pp_ISF_weight: seedValues.pp_ISF_weight ?? fallbackProfile?.pp_ISF_weight ?? 0,
        lower_ISFrange_weight: seedValues.lower_ISFrange_weight ?? fallbackProfile?.lower_ISFrange_weight ?? 0,
        higher_ISFrange_weight: seedValues.higher_ISFrange_weight ?? fallbackProfile?.higher_ISFrange_weight ?? 0,
        dura_ISF_weight: seedValues.dura_ISF_weight ?? fallbackProfile?.dura_ISF_weight ?? 0,
        smb_delivery_ratio: seedValues.smb_delivery_ratio ?? fallbackProfile?.smb_delivery_ratio ?? 0,
        smb_delivery_ratio_min: seedValues.smb_delivery_ratio_min ?? fallbackProfile?.smb_delivery_ratio_min ?? 0,
        smb_delivery_ratio_max: seedValues.smb_delivery_ratio_max ?? fallbackProfile?.smb_delivery_ratio_max ?? 0,
        smb_delivery_ratio_bg_range: seedValues.smb_delivery_ratio_bg_range ?? fallbackProfile?.smb_delivery_ratio_bg_range ?? 0,
        smb_max_range_extension: seedValues.smb_max_range_extension ?? fallbackProfile?.smb_max_range_extension ?? 0,
        enableSMB_EvenOn_OddOff_always: seedValues.enableSMB_EvenOn_OddOff_always ?? fallbackProfile?.enableSMB_EvenOn_OddOff_always ?? false,
        iob_threshold_percent: seedValues.iob_threshold_percent ?? fallbackProfile?.iob_threshold_percent ?? 0,
        profile_percentage: 100,
        out_units: seedValues.out_units ?? fallbackProfile?.out_units ?? 'mg/dL',
        recentSteps5Minutes: seedValues.recentSteps5Minutes ?? fallbackProfile?.recentSteps5Minutes ?? 0,
        recentSteps10Minutes: seedValues.recentSteps10Minutes ?? fallbackProfile?.recentSteps10Minutes ?? 0,
        recentSteps15Minutes: seedValues.recentSteps15Minutes ?? fallbackProfile?.recentSteps15Minutes ?? 0,
        recentSteps30Minutes: seedValues.recentSteps30Minutes ?? fallbackProfile?.recentSteps30Minutes ?? 0,
        recentSteps60Minutes: seedValues.recentSteps60Minutes ?? fallbackProfile?.recentSteps60Minutes ?? 0,
        activity_detection: seedValues.activity_detection ?? fallbackProfile?.activity_detection ?? false,
        phone_moved: seedValues.phone_moved ?? fallbackProfile?.phone_moved ?? false,
        activity_scale_factor: seedValues.activity_scale_factor ?? fallbackProfile?.activity_scale_factor ?? 1,
        inactivity_scale_factor: seedValues.inactivity_scale_factor ?? fallbackProfile?.inactivity_scale_factor ?? 1,
        ignore_inactivity_overnight: seedValues.ignore_inactivity_overnight ?? fallbackProfile?.ignore_inactivity_overnight ?? false,
        inactivity_idle_start: seedValues.inactivity_idle_start ?? fallbackProfile?.inactivity_idle_start ?? 0,
        inactivity_idle_end: seedValues.inactivity_idle_end ?? fallbackProfile?.inactivity_idle_end ?? 0,
        time_since_start: seedValues.time_since_start ?? fallbackProfile?.time_since_start ?? 0,
        insulinModel: seedProfile.insulinModel ?? seedValues.insulinModel ?? fallbackProfile?.insulinModel,
        insulinPeakTime: seedProfile.insulinPeakTime ?? seedValues.insulinPeakTime ?? fallbackProfile?.insulinPeakTime,
        useCustomPeakTime: seedProfile.useCustomPeakTime ?? seedValues.useCustomPeakTime ?? fallbackProfile?.useCustomPeakTime,
    };
}

export function createInitialSharedState(seed: ReplayRuntimeSeed): ReplaySharedState {
    const glucoseSamples = seed.glucose.history.reduce<ReplaySharedGlucoseSample[]>((samples, sample) => {
        return appendSharedGlucoseSample(samples, {
            entityId: sample.entityId,
            time: sample.time,
            bg: sample.glucose,
            noise: normalizeReplaySensorNoise(sample.noise),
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
        activeProfile: cloneProfileSeed(seed.profile),
        lastNonTempProfile: cloneProfileSeed(seed.profile),
        activeProfileIsTemp: Boolean(seed.profile.activeProfileSwitch),
        activeProfileEventId: seed.profile.activeProfileSwitch?.effectiveProfileSwitchId,
        activeProfileSwitch: seed.profile.activeProfileSwitch ? { ...seed.profile.activeProfileSwitch } : undefined,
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
        activeProfile: cloneProfileSeed(sharedState.activeProfile),
        lastNonTempProfile: cloneProfileSeed(sharedState.lastNonTempProfile),
        activeProfileIsTemp: sharedState.activeProfileIsTemp,
        activeProfileEventId: sharedState.activeProfileEventId,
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
                        return { ...state, activeProfileSwitch: truncateProfileSwitch(state.activeProfileSwitch, event.timestamp) };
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
                    if (state.activeProfileSwitch?.effectiveProfileSwitchId === entityRef || state.activeProfileSwitch?.profileSwitchId === entityRef) {
                        const wasActiveProfile = state.activeProfileEventId === entityRef;
                        return {
                            ...state,
                            activeProfile: wasActiveProfile ? state.lastNonTempProfile : state.activeProfile,
                            activeProfileIsTemp: wasActiveProfile ? false : state.activeProfileIsTemp,
                            activeProfileEventId: wasActiveProfile ? undefined : state.activeProfileEventId,
                            activeProfileSwitch: truncateProfileSwitch(state.activeProfileSwitch, event.timestamp),
                        };
                    }
                    return state;
                }

                const nextProfile = cloneProfileSeed(event.profileSnapshot);
                const isTempProfile = isProfileSwitchActiveAtTime(state.activeProfileSwitch, event.startTime);

                return {
                    ...state,
                    activeProfile: nextProfile,
                    lastNonTempProfile: isTempProfile ? state.lastNonTempProfile : nextProfile,
                    activeProfileIsTemp: isTempProfile,
                    activeProfileEventId: event.entityId,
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
                noise: normalizeReplaySensorNoise(event.noise),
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
    const activeProfile = resolveActiveProfileSeed(sharedState, time);
    const activeProfileSwitch = resolveActiveProfileSwitch(sharedState, time);
    const profilePercentage = activeProfileSwitch?.percentage ?? 100;
    const multiplier = profilePercentage / 100;
    let nextProfile = materializeProfileFromSeed(activeProfile, baseProfile);
    const originalCurrentBasal = nextProfile.current_basal;
    nextProfile = {
        ...nextProfile,
        basalprofile: scaleBasalProfile(nextProfile.basalprofile ?? [], multiplier),
        sens: nextProfile.sens * multiplier,
        profile_percentage: profilePercentage,
    };
    const activeTempTarget = resolveActiveTempTarget(sharedState, time);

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

    const profileTimezone = resolveSeedProfileTimezone(activeProfile);
    const scheduledBasal = basalLookup(nextProfile.basalprofile ?? [], new Date(time), profileTimezone);

    // A malformed or empty basal schedule should not poison derived replay state.
    // Falling back to the seeded basal keeps replay deterministic while valid
    // schedule lookups still go through the same pump rounding AAPS applies.
    nextProfile.current_basal = scheduledBasal === undefined
        ? originalCurrentBasal
        : roundBasal(scheduledBasal, nextProfile as { model?: string });
    return normalizeImplicitBasalLimits(nextProfile, originalCurrentBasal);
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
                noise: normalizeReplaySensorNoise(nextSamples[0].noise) ?? baseline.noise,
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
            noise: normalizeReplaySensorNoise(latestSample?.noise) ?? baseline.noise,
            date: latestSample?.time ?? baseline.date,
            useFSL1minuteRaw: sharedState.glucoseUseFsl1MinuteRaw,
        }, targetBg, latestSample?.time ?? frameTime),
        lastSyncedSharedGlucoseTime: latestSample?.time ?? state.lastSyncedSharedGlucoseTime,
    };
}
