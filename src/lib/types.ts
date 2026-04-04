import type { EChartsType } from "echarts/types/dist/shared";


export type GlucoseValue = {
    timestamp: string;
    value: number;
    noise: number;
}

export type BasalRate = {
    minutes: number;
    rate: number;
}

export type AutoISFProfile = {
    max_iob: number;
    type: string;
    max_daily_basal: number;
    max_basal: number;
    min_bg: number;
    max_bg: number;
    target_bg: number;
    carb_ratio: number;
    sens: number;
    max_daily_safety_multiplier: number;
    current_basal_safety_multiplier: number;
    high_temptarget_raises_sensitivity: boolean;
    low_temptarget_lowers_sensitivity: boolean;
    sensitivity_raises_target: boolean;
    resistance_lowers_target: boolean;
    adv_target_adjustments: boolean;
    exercise_mode: boolean;
    half_basal_exercise_target: number;
    full_basal_exercise_target?: number;
    maxCOB: number;
    skip_neutral_temps: boolean;
    remainingCarbsCap: number;
    remainingCarbsFraction?: number;
    enableUAM: boolean;
    A52_risk_enable: boolean;
    SMBInterval: number;
    enableSMB_with_COB: boolean;
    enableSMB_with_temptarget: boolean;
    allowSMB_with_high_temptarget: boolean;
    enableSMB_always: boolean;
    enableSMB_after_carbs: boolean;
    maxSMBBasalMinutes: number;
    maxUAMSMBBasalMinutes: number;
    bolus_increment: number;
    carbsReqThreshold: number;
    current_basal: number;
    temptargetSet: boolean;
    autosens_max: number;
    autoISF_version: string;
    enable_autoISF: boolean;
    autoISF_max: number;
    autoISF_min: number;
    bgAccel_ISF_weight: number;
    bgBrake_ISF_weight: number;
    pp_ISF_weight: number;
    lower_ISFrange_weight: number;
    higher_ISFrange_weight: number;
    dura_ISF_weight: number;
    smb_delivery_ratio: number;
    smb_delivery_ratio_min: number;
    smb_delivery_ratio_max: number;
    smb_delivery_ratio_bg_range: number;
    smb_max_range_extension: number;
    enableSMB_EvenOn_OddOff_always: boolean;
    iob_threshold_percent: number;
    profile_percentage: number;
    out_units?: string;
    recentSteps5Minutes: number;
    recentSteps10Minutes: number;
    recentSteps15Minutes: number;
    recentSteps30Minutes: number;
    recentSteps60Minutes: number;
    activity_detection: boolean;
    phone_moved: boolean;
    activity_scale_factor: number;
    inactivity_scale_factor: number;
    ignore_inactivity_overnight: boolean;
    inactivity_idle_start: number;
    inactivity_idle_end: number;
    time_since_start: number;
    noisyCGMTargetMultiplier?: number;
    maxRaw?: number;
    basalprofile?: BasalRate[];
    dia?: number;
    insulinModel?: string;
    insulinPeakTime?: number;
    useCustomPeakTime?: boolean;
    peak?: number;
    curve?: string;
}


export type GlucoseStatus = {
    glucose: number
    noise: number
    delta: number
    short_avgdelta: number
    long_avgdelta: number
    date: number
    dura_ISF_minutes: number
    dura_ISF_average: number
    useFSL1minuteRaw: boolean
    parabola_fit_correlation: number
    parabola_fit_minutes: number
    parabola_fit_last_delta: number
    parabola_fit_next_delta: number
    parabola_fit_a0: number
    parabola_fit_a1: number
    parabola_fit_a2: number
    bg_acceleration: number
}
export type IobDataValue = {
    iob: number;
    basaliob: number;
    bolussnooze: number;
    activity: number;
    lastBolusTime: number;
    time: number;
    lastTemp?: {
        date: number;
        duration: number;
        rate: number;
    };
    iobWithZeroTemp?: IobDataValue;
}
export type IobData = IobDataValue[];

export type CurrentTemp = {
    temp: string;
    duration: number;
    rate: number;
    minutesrunning: number;
}

export type MealData = {
    carbs: number;
    mealCOB: number;
    slopeFromMaxDeviation: number;
    slopeFromMinDeviation: number;
    lastBolusTime: number;
    lastCarbTime: number;
    bwFound?: boolean;
    bwCarbs?: boolean;
}
export type AutoSensData = {
    ratio: number;
}

export type AutoISFFactors = {
    acce_ISF: number;
    bg_ISF: number;
    pp_ISF: number;
    dura_ISF: number;
    final_ISF: number;
}

export type DetermineBasalResult = {
    temp: string;
    bg?: number;
    tick: string;
    eventualBG?: number;
    targetBG?: number;
    insulinReq?: number;
    deliverAt: Date;
    sensitivityRatio?: number;
    variable_sens?: number;
    predBGs?: PredBGs;
    COB?: number;
    IOB?: number;
    reason: string;
    autoISF_msg: string;
    autoISF_factors?: AutoISFFactors;
    units?: number;
    rate?: number;
    duration?: number;
}
export type LoggedDetermineBasalOutcome = Partial<Omit<DetermineBasalResult, 'deliverAt'>> & {
    deliverAt?: number;
    timestamp?: number;
    algorithm?: string;
    variable_sens?: number;
}
export type DetermineBasalResultWithTime = DetermineBasalResult & {
    currentTime: Date;
    is_mg_dl: boolean;
    effectiveBasalRate?: number;
    effectiveBasalDuration?: number;
}

export type PredBGs = {
    IOB: number[];
    ZT: number[];
    UAM?: number[];
}
export type DetermineBasalData =
    {
        glucoseStatus: GlucoseStatus;
        iobData: IobData;
        currentTemp: CurrentTemp;
        profile: AutoISFProfile;
        mealData: MealData;
        autosensData: AutoSensData;
        reservoirData: number | undefined;
        microBolusAllowed: boolean;
        smbAlwaysAllowed: boolean;
        currentTime: number;
        flatBGsDetected: boolean;
    }

export type BolusData = {
    id: number;
    timestamp: number;
    amount: number;
    type: string;
    isBasalInsulin: boolean;
}
export type ChartData = {
     results:  EmulationResult[];
     bolusData:  BolusData[];
     chart:  EChartsType;
     is_mg_dl:  boolean;
}

export type ImportedAnalysisSource = {
    name: string;
    order: number;
    content: string;
}

export type AnalysisSchemaVersion = 3;

export type AnalysisRecordBase = {
    schemaVersion: AnalysisSchemaVersion;
    timestamp: number;
}

export type AnalysisRecordBaseV3 = AnalysisRecordBase & {
    schemaVersion: 3;
    entityId?: string;
    targetEntityId?: string;
    linkedPumpEnactId?: string;
    source?: string;
    note?: string;
}

export type ReplayCoverageStateV3 = 'complete' | 'partial' | 'missing';

export type ReplayCoverageV3 = {
    insulinHistory: ReplayCoverageStateV3;
    insulinHistory24h: ReplayCoverageStateV3;
    currentTemp: ReplayCoverageStateV3;
    extendedBolus: ReplayCoverageStateV3;
    basalProfile: ReplayCoverageStateV3;
    glucoseHistory: ReplayCoverageStateV3;
    mealState: ReplayCoverageStateV3;
    tempTargets: ReplayCoverageStateV3;
    runningMode: ReplayCoverageStateV3;
    sensitivityState: ReplayCoverageStateV3;
    activityState: ReplayCoverageStateV3;
    pumpEnactment: ReplayCoverageStateV3;
}

export type ReplayContinuityV3 = {
    segmentId?: string;
    previousSegmentId?: string;
    reason: 'export_start' | 'manual_export' | 'app_restart' | 'pump_reconnect' | 'profile_change' | 'insulin_config_change' | 'data_gap' | (string & {});
    hadPriorGap?: boolean;
}

export type ReplayBasalRateV3 = BasalRate;

export type ReplayCurrentTempV3 = {
    temp: 'absolute';
    duration: number;
    rate: number;
    minutesrunning: number;
    type?: string;
}

export type ReplayInsulinHistoryBolusEntryV3 = {
    kind: 'bolus';
    entityId?: string;
    timestamp: string;
    created_at: string;
    amount: number;
    deliveryType?: 'manual' | 'wizard' | 'smb' | 'normal' | (string & {});
    isBasalInsulin?: boolean;
}

export type ReplayInsulinHistoryTempBasalEntryV3 = {
    kind: 'temp_basal';
    entityId?: string;
    timestamp: string;
    rate: number;
    duration: number;
    tempType?: string;
}

export type ReplayInsulinHistoryExtendedBolusEntryV3 = {
    kind: 'extended_bolus';
    entityId?: string;
    timestamp: string;
    amount: number;
    /** Duration in minutes. The Kotlin engine expects milliseconds; conversion is applied in calcEngine. */
    duration: number;
    isEmulatingTempBasal?: boolean;
}

export type ReplayInsulinHistoryEntryV3 =
    | ReplayInsulinHistoryBolusEntryV3
    | ReplayInsulinHistoryTempBasalEntryV3
    | ReplayInsulinHistoryExtendedBolusEntryV3;

export type ReplayActiveExtendedBolusV3 = {
    entityId?: string;
    startTime: number;
    /** Duration in minutes. */
    duration: number;
    /** Remaining duration in minutes. */
    remainingDuration: number;
    amount: number;
    deliveredSoFar?: number;
    isEmulatingTempBasal?: boolean;
}

export type ReplayIobSnapshotV3 = {
    iob: number;
    basaliob?: number;
    bolussnooze?: number;
    activity?: number;
    lastBolusTime?: number;
    time: number;
}

export type ReplayProfileSeedV3 = {
    basalprofile: ReplayBasalRateV3[];
    current_basal: number;
    target_bg: number;
    min_bg: number;
    max_bg: number;
    sens: number;
    carb_ratio: number;
    dia: number;
    insulinModel?: string;
    insulinPeakTime?: number;
    useCustomPeakTime?: boolean;
    profile: Record<string, unknown>;
    activeProfileSwitch?: {
        profileSwitchId?: string;
        effectiveProfileSwitchId?: string;
        profileName?: string;
        percentage?: number;
        timeshift?: number;
        duration?: number;
        startTime?: number;
        endTime?: number;
    };
}

export type ReplayProfileSwitchSeedV3 = {
    profileSwitchId?: string;
    effectiveProfileSwitchId?: string;
    profileName?: string;
    percentage?: number;
    timeshift?: number;
    duration?: number;
    startTime?: number;
    endTime?: number;
}

export type ReplayInsulinSeedV3 = {
    history: ReplayInsulinHistoryEntryV3[];
    history24: ReplayInsulinHistoryEntryV3[];
    currentTemp: ReplayCurrentTempV3;
    activeExtendedBolus?: ReplayActiveExtendedBolusV3;
    iob?: ReplayIobSnapshotV3;
}

export type ReplayGlucoseSeedV3 = {
    atTime: number;
    glucoseStatus?: Partial<GlucoseStatus> & Pick<GlucoseStatus, 'glucose' | 'noise' | 'delta' | 'short_avgdelta' | 'long_avgdelta' | 'date'>;
    history: Array<{
        entityId?: string;
        time: number;
        glucose: number;
        noise?: number;
        source?: string;
    }>;
}

export type ReplayMealEntryV3 = {
    entityId?: string;
    time: number;
    carbs: number;
    absorptionTime?: number;
    source?: string;
}

export type ReplayMealSeedV3 = {
    carbs?: number;
    mealCOB?: number;
    lastCarbTime?: number;
    lastBolusTime?: number;
    bwFound?: boolean;
    bwCarbs?: boolean;
    slopeFromMaxDeviation?: number;
    slopeFromMinDeviation?: number;
    entries: ReplayMealEntryV3[];
}

export type ReplayTempTargetStateV3 = {
    entityId?: string;
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
}

export type ReplayTempTargetSeedV3 = {
    active?: ReplayTempTargetStateV3 | null;
    history: ReplayTempTargetStateV3[];
}

export type ReplayRunningModeStateV3 = {
    entityId?: string;
    mode: string;
    startTime: number;
    endTime?: number;
    autoForced?: boolean;
    reasons?: string[];
}

export type ReplayRunningModeSeedV3 = {
    active?: ReplayRunningModeStateV3;
}

export type ReplaySensitivitySeedV3 = Record<string, unknown>;

export type ReplayActivitySeedV3 = Record<string, unknown>;

export type ReplayMetadataSeedV3 = {
    appVersion?: string;
    pluginVersions?: Record<string, string>;
    algorithm?: string;
    notes?: string[];
}

export type ReplaySeedPayloadV3 = {
    source?: string;
    timezone?: string;
    coverage: ReplayCoverageV3;
    continuity: ReplayContinuityV3;
    profile: ReplayProfileSeedV3;
    glucose: ReplayGlucoseSeedV3;
    insulin: ReplayInsulinSeedV3;
    meals: ReplayMealSeedV3;
    tempTargets: ReplayTempTargetSeedV3;
    runningMode: ReplayRunningModeSeedV3;
    sensitivity?: ReplaySensitivitySeedV3;
    activity?: ReplayActivitySeedV3;
    metadata?: ReplayMetadataSeedV3;
}

export type ReplaySeedRecordV3 = AnalysisRecordBase & {
    schemaVersion: 3;
    event: 'replay.seed';
    replaySeed: ReplaySeedPayloadV3;
}

export type AnalysisDetermineBasalRecordV3 = AnalysisRecordBase & {
    schemaVersion: 3;
    event: 'aps.determine_basal';
    algorithm: string;
    inputs: DetermineBasalData;
    result: Record<string, unknown>;
    linkedPumpEnactId?: string;
}

export type GlucoseSampleRecordV3 = AnalysisRecordBaseV3 & {
    event: 'glucose.sample';
    action: 'add' | 'update' | 'invalidate';
    entityId: string;
    glucoseSample: {
        time: number;
        glucose: number;
        noise?: number;
        source?: string;
    };
}

export type TreatmentBolusRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.bolus';
    action: 'add' | 'invalidate';
    entityId: string;
    bolus: {
        timestamp: number;
        amount: number;
        deliveryType: 'manual' | 'wizard' | 'smb' | 'normal' | (string & {});
        isBasalInsulin: boolean;
    };
}

export type TreatmentTempBasalRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.temp_basal';
    action: 'start' | 'update' | 'cancel' | 'invalidate';
    entityId: string;
    tempBasal: {
        startTime: number;
        rate: number;
        duration: number;
        isAbsolute: true;
        tempType?: string;
    };
}

export type TreatmentExtendedBolusRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.extended_bolus';
    action: 'start' | 'update' | 'stop' | 'cancel' | 'invalidate';
    entityId: string;
    extendedBolus: {
        startTime: number;
        amount: number;
        duration: number;
        isEmulatingTempBasal?: boolean;
    };
}

export type TreatmentCarbsRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.carbs';
    action: 'add' | 'update' | 'invalidate';
    entityId: string;
    carbs: {
        time: number;
        carbs: number;
        absorptionTime?: number;
        source?: string;
    };
}

export type TreatmentTempTargetRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.temp_target';
    action: 'start' | 'update' | 'cancel' | 'invalidate';
    entityId: string;
    tempTarget: {
        startTime: number;
        endTime?: number;
        targetBottom?: number;
        targetTop?: number;
        reason?: string;
    };
}

export type TreatmentProfileSwitchRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.profile_switch';
    action: 'start' | 'update' | 'cancel' | 'invalidate';
    entityId: string;
    profileSwitch: {
        startTime: number;
        profileName: string;
        percentage: number;
        timeshift: number;
        duration: number;
    };
}

export type TreatmentEffectiveProfileSwitchRecordV3 = AnalysisRecordBaseV3 & {
    event: 'treatment.effective_profile_switch';
    action: 'start' | 'update' | 'invalidate';
    entityId: string;
    effectiveProfileSwitch: {
        startTime: number;
        originalProfileName?: string;
        originalCustomizedName?: string;
        originalPercentage?: number;
        originalTimeshift?: number;
        originalDuration?: number;
        profileSnapshot: ReplayProfileSeedV3;
    };
}

export type SystemRunningModeRecordV3 = AnalysisRecordBaseV3 & {
    event: 'system.running_mode';
    action: 'start' | 'update' | 'invalidate';
    entityId: string;
    runningMode: {
        startTime: number;
        duration: number;
        mode: string;
        autoForced?: boolean;
        reasons?: string[];
    };
}

export type PumpEnactRecordV3 = AnalysisRecordBaseV3 & {
    event: 'pump.enact';
    action: 'attempt' | 'result' | 'invalidate';
    entityId: string;
    pumpEnact: {
        commandType: string;
        requested?: Record<string, unknown>;
        enacted?: Record<string, unknown>;
        status: 'success' | 'modified' | 'rejected' | 'failed' | 'cancelled' | 'noop';
        message?: string;
        pumpErrorCode?: string;
        linkedDetermineBasalTimestamp?: number;
        linkedTreatmentEntityId?: string;
    };
}

export type AnalysisRecordV3 =
    | ReplaySeedRecordV3
    | AnalysisDetermineBasalRecordV3
    | GlucoseSampleRecordV3
    | TreatmentBolusRecordV3
    | TreatmentTempBasalRecordV3
    | TreatmentExtendedBolusRecordV3
    | TreatmentCarbsRecordV3
    | TreatmentTempTargetRecordV3
    | TreatmentProfileSwitchRecordV3
    | TreatmentEffectiveProfileSwitchRecordV3
    | SystemRunningModeRecordV3
    | PumpEnactRecordV3;

 export type ParsedAnalysisRecord = AnalysisRecordV3;

export type ReplayImportSourceRef = {
    sourceName: string;
    sourceOrder: number;
    line?: number;
    ingestOrder?: number;
}

export type ReplayFidelity = {
    level: 'exact' | 'approximate';
    reasons: string[];
    codes?: ReplayFidelityCode[];
    coverage?: ReplayFidelityCoverage;
}

export type ReplayRuntimeMode = 'exact_replay_supported' | 'validation_only_unsupported';

export type ReplayRuntimeUnsupportedReasonCode =
    | 'missing_replay_frames'
    | 'missing_replay_seed'
    | 'missing_seed_insulin_history'
    | 'missing_seed_insulin_history24h'
    | 'missing_seed_insulin_current_temp'
    | 'missing_seed_profile_basal_schedule'
    | 'missing_seed_profile_snapshot'
    | 'missing_seed_running_mode'
    | 'missing_seed_glucose_anchor'
    | 'seed_event_conflict'
    | 'continuity_conflict'
    | 'seed_contract_invalid'
    | 'unsupported_v3_event_family'
    | 'missing_required_v3_event_stream'
    | 'insufficient_v3_coverage';

export type ReplayRuntimeUnsupportedReason = {
    code: ReplayRuntimeUnsupportedReasonCode;
    message: string;
};

export type ReplaySeedSource = 'imported-replay-seed' | 'fixture' | (string & {});

export type ReplayCoverageState = 'complete' | 'partial' | 'missing' | 'unknown';

export type ReplayFidelityCode =
    | 'missing_seed_history'
    | 'missing_history24'
    | 'missing_basal_profile'
    | 'missing_current_temp_anchor'
    | 'partial_temp_coverage'
    | 'duplicate_events_detected'
    | 'invalid_timestamp_normalized'
    | 'glucose_status_approximated';

export type ReplayImportDiagnostics = {
    missing: string[];
    warnings: string[];
    dedupedEvents: number;
    invalidEvents: number;
    currentTempHasSafeAnchor?: boolean;
}

export type ReplayDiagnostic = {
    code: string;
    message: string;
    severity: 'info' | 'warning';
    line?: number;
    ingestOrder?: number;
    event?: string;
    source?: string;
    sourceName?: string;
    sourceOrder?: number;
}

export type ReplayEventBucket = 'seed.history' | 'seed.history24' | 'top_level';

export type ReplayEventSource =
    | 'replay.seed.history'
    | 'replay.seed.history24'
    | 'treatment.bolus'
    | 'treatment.temp_basal'
    | 'treatment.extended_bolus'
    | 'treatment.carbs'
    | 'treatment.temp_target'
    | 'treatment.profile_switch'
    | 'treatment.effective_profile_switch'
    | 'system.running_mode'
    | 'glucose.sample'
    | 'pump.enact'
    | 'replay.seed';

export type ReplayEventProvenance = {
    source: ReplayEventSource;
    rawEvent: string;
    schemaVersion: number;
    line: number;
    ingestOrder: number;
    sourceName: string;
    sourceOrder: number;
    recordTimestamp?: number;
    replaySeedSource?: string;
    action?: string;
    entityId?: string;
    targetEntityId?: string;
}

export type ReplayEventDedupeStatus = 'kept' | 'duplicate';

export type ReplayFidelityCoverage = {
    schemaVersion: 3;
    schemaVersionsSeen: number[];
    frameCount: number;
    replaySeedRecordCount: number;
    importedSeedHistoryCount: number;
    importedSeedHistory24Count: number;
    topLevelEventCount: number;
    canonicalEventCount: number;
    keptEventCount: number;
    duplicateEventCount: number;
    droppedEventCount: number;
    invalidTimestampCount: number;
    hasReplaySeedCurrentTemp: boolean;
    currentTempState: ReplayCoverageState;
    currentTempHasSafeAnchor: boolean;
    hasReplaySeedBasalProfile: boolean;
    basalProfileState: ReplayCoverageState;
    seedHistoryState: ReplayCoverageState;
    history24State: ReplayCoverageState;
    tempBasalEventCount: number;
    bolusEventCount: number;
}

/**
 * Internal parser seed state keeps the canonicalized bootstrap sections nested in the
 * same v3 families that the import schema uses, while still carrying the normalized
 * history/currentTemp details needed by the parser pipeline.
 */
export type CanonicalizedSeedSectionsV3 = {
    source?: ReplaySeedSource;
    insulin: {
        history: ReplayHistoryItem[];
        history24: ReplayHistoryItem[];
        canonicalHistoryEvents: ReplayCanonicalEvent[];
        canonicalHistory24Events: ReplayCanonicalEvent[];
        currentTemp?: CurrentTemp;
        currentTempHasSafeAnchor: boolean;
    };
    profile: {
        basalprofile?: BasalRate[];
    };
}

export type ReplayCanonicalFamily = 'loop' | 'fixed' | 'glucose' | 'pump_enact' | 'checkpoint_seed';

export type ReplayCanonicalLifecycle = 'active' | 'cancelled' | 'invalidated';

export type ReplayEventReducer<State, Event> = {
    apply(state: State, event: Event): State;
}

export type ReplayCanonicalEventBase = {
    family: ReplayCanonicalFamily;
    timestamp: number;
    timestampIso: string;
    provenance: ReplayEventProvenance;
    entityId?: string;
    targetEntityId?: string;
    action?: string;
}

export type ReplayFrame = {
    timestamp: number;
    algorithm?: string;
    input: DetermineBasalData;
    loggedResult?: LoggedDetermineBasalOutcome;
}

export type ReplayLogicalRange = {
    startTime?: number;
    endTime?: number;
    sourceSpan: ReplayImportSourceRef[];
}

export type ReplaySupportedRange = ReplayLogicalRange & {
    mode: ReplayRuntimeMode;
    reasons: ReplayRuntimeUnsupportedReason[];
}

export type ReplayCheckpointComparisonKind = 'active_temp' | 'profile' | 'extended_bolus' | 'running_mode' | 'temp_target' | 'meal';

export type ReplayCheckpointValidation = {
    checkpointTimestamp: number;
    checkpointSource?: ReplaySeedSource;
    checkpointSourceName: string;
    checkpointSourceOrder: number;
    matched: boolean;
    comparedKinds: ReplayCheckpointComparisonKind[];
    conflictDiagnostics: ReplayDiagnostic[];
}

export type ReplayCheckpointRuntimeSnapshot = {
    timestamp: number;
    activeTemp: CurrentTemp;
    activeTempTarget?: ReplayTempTargetStateV3;
    activeRunningMode?: ReplayRunningModeStateV3;
    effectiveProfile: AutoISFProfile;
    activeProfileSwitch?: ReplaySharedProfileSwitchState;
    mealState: ReplaySharedMealState;
}

export type ParsedAnalysisLog = {
    schemaVersion: 3;
    importedSources: ImportedAnalysisSource[];
    logicalRanges: ReplayLogicalRange[];
    supportedRanges: ReplaySupportedRange[];
    frames: ReplayFrame[];
    steps: DetermineBasalData[];
    bolusData: BolusData[];
    canonicalEvents: ReplayCanonicalEvent[];
    loopEvents: ReplayCanonicalLoopEvent[];
    fixedEvents: ReplayCanonicalFixedEvent[];
    glucoseEvents: ReplayCanonicalGlucoseEvent[];
    pumpEnactEvents: ReplayCanonicalPumpEnactEvent[];
    bootstrapSeed?: ReplaySeedCheckpoint;
    checkpointSeeds: ReplaySeedCheckpoint[];
    checkpointValidations: ReplayCheckpointValidation[];
    diagnostics: ReplayDiagnostic[];
    fidelitySummary: ReplayFidelity;
    replayRuntime: ReplayRuntimeContractResult;
}

export type ParsedAnalysisLogV3 = ParsedAnalysisLog & {
    schemaVersion: 3;
    bootstrapSeed?: ReplaySeedCheckpoint;
};

export type ReplayRuntimeSeed = {
    checkpoint: ReplaySeedCheckpoint;
    profile: ReplayProfileSeedV3;
    glucose: ReplayGlucoseSeedV3;
    insulin: {
        history: ReplayHistoryItem[];
        history24: ReplayHistoryItem[];
        currentTemp: CurrentTemp;
        activeExtendedBolus?: ReplayActiveExtendedBolusV3;
    };
    meals: ReplayMealSeedV3;
    tempTargets: ReplayTempTargetSeedV3;
    runningMode: ReplayRunningModeSeedV3;
    source?: ReplaySeedSource;
};

export type ReplayRuntimeSupportedLoopEvent = ReplayCanonicalBolusEvent | ReplayCanonicalTempBasalEvent;

export type ReplayRuntimeContract = {
    schemaVersion: 3;
    frames: ReplayFrame[];
    seed: ReplayRuntimeSeed;
    loopEvents: ReplayRuntimeSupportedLoopEvent[];
    fixedEvents: ReplayCanonicalFixedEvent[];
    glucoseEvents: ReplayCanonicalGlucoseEvent[];
    pumpEnactEvents: ReplayCanonicalPumpEnactEvent[];
    checkpoints: ReplaySeedCheckpoint[];
    checkpointValidations: ReplayCheckpointValidation[];
    ranges: ReplaySupportedRange[];
    diagnostics: ReplayDiagnostic[];
};

export type ReplayRuntimeContractResult =
    | {
        mode: 'exact_replay_supported';
        unsupportedReasons: [];
        contract: ReplayRuntimeContract;
    }
    | {
        mode: 'validation_only_unsupported';
        unsupportedReasons: ReplayRuntimeUnsupportedReason[];
    };

export type ReplayBolusTreatment = {
    _type: 'Bolus';
    amount: number;
    timestamp: string;
    created_at: string;
}

export type ReplayTempBasalTreatment = {
    eventType: 'Temp Basal';
    rate: number;
    duration: number;
    timestamp: string;
}

export type ReplayHistoryItem = ReplayBolusTreatment | ReplayTempBasalTreatment | ReplayInsulinHistoryExtendedBolusEntryV3;

export type ReplayCanonicalBolusEvent = {
    family: 'loop';
    kind: 'bolus';
    amount: number;
    createdAt: number;
    createdAtIso: string;
    timestamp: number;
    timestampIso: string;
    dedupeKey: string;
    bucket: ReplayEventBucket;
    dedupeStatus: ReplayEventDedupeStatus;
    includedInMergedHistory: boolean;
    lifecycle: ReplayCanonicalLifecycle;
    entityId?: string;
    targetEntityId?: string;
    action?: string;
    provenance: ReplayEventProvenance;
    historyItem: ReplayBolusTreatment;
}

export type ReplayCanonicalTempBasalEvent = {
    family: 'loop';
    kind: 'temp_basal';
    rate: number;
    duration: number;
    timestamp: number;
    timestampIso: string;
    dedupeKey: string;
    bucket: ReplayEventBucket;
    dedupeStatus: ReplayEventDedupeStatus;
    includedInMergedHistory: boolean;
    lifecycle: ReplayCanonicalLifecycle;
    entityId?: string;
    targetEntityId?: string;
    action?: string;
    provenance: ReplayEventProvenance;
    historyItem: ReplayTempBasalTreatment;
}

export type ReplayCanonicalEvent = ReplayCanonicalBolusEvent | ReplayCanonicalTempBasalEvent;

export type ReplayCanonicalExtendedBolusEvent = ReplayCanonicalEventBase & {
    family: 'loop';
    kind: 'extended_bolus';
    amount: number;
    duration: number;
    lifecycle: ReplayCanonicalLifecycle;
    isEmulatingTempBasal?: boolean;
}

export type ReplayCanonicalLoopEvent = ReplayCanonicalEvent | ReplayCanonicalExtendedBolusEvent;

export type ReplayCanonicalCarbsEvent = ReplayCanonicalEventBase & {
    family: 'fixed';
    kind: 'carbs';
    carbs: number;
    absorptionTime?: number;
    source?: string;
    lifecycle: ReplayCanonicalLifecycle;
}

export type ReplayCanonicalTempTargetEvent = ReplayCanonicalEventBase & {
    family: 'fixed';
    kind: 'temp_target';
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
    lifecycle: ReplayCanonicalLifecycle;
}

export type ReplayCanonicalProfileSwitchEvent = ReplayCanonicalEventBase & {
    family: 'fixed';
    kind: 'profile_switch';
    startTime: number;
    profileName: string;
    percentage: number;
    timeshift: number;
    duration: number;
    lifecycle: ReplayCanonicalLifecycle;
}

export type ReplayCanonicalEffectiveProfileSwitchEvent = ReplayCanonicalEventBase & {
    family: 'fixed';
    kind: 'effective_profile_switch';
    startTime: number;
    profileSnapshot: ReplayProfileSeedV3;
    lifecycle: ReplayCanonicalLifecycle;
}

export type ReplayCanonicalRunningModeEvent = ReplayCanonicalEventBase & {
    family: 'fixed';
    kind: 'running_mode';
    startTime: number;
    duration: number;
    mode: string;
    autoForced?: boolean;
    reasons?: string[];
    lifecycle: ReplayCanonicalLifecycle;
}

export type ReplayCanonicalFixedEvent =
    | ReplayCanonicalCarbsEvent
    | ReplayCanonicalTempTargetEvent
    | ReplayCanonicalProfileSwitchEvent
    | ReplayCanonicalEffectiveProfileSwitchEvent
    | ReplayCanonicalRunningModeEvent;

export type ReplayCanonicalGlucoseEvent = ReplayCanonicalEventBase & {
    family: 'glucose';
    kind: 'glucose_sample';
    action: 'add' | 'update' | 'invalidate';
    time: number;
    glucose: number;
    noise?: number;
    source?: string;
}

export type ReplayCanonicalPumpEnactEvent = ReplayCanonicalEventBase & {
    family: 'pump_enact';
    kind: 'pump_enact';
    action: 'attempt' | 'result' | 'invalidate';
    commandType: string;
    status: 'success' | 'modified' | 'rejected' | 'failed' | 'cancelled' | 'noop';
    requested?: Record<string, unknown>;
    enacted?: Record<string, unknown>;
    message?: string;
    pumpErrorCode?: string;
    linkedDetermineBasalTimestamp?: number;
    linkedTreatmentEntityId?: string;
}

export type ReplaySeedCheckpoint = ReplayCanonicalEventBase & {
    family: 'checkpoint_seed';
    kind: 'replay_seed';
    source?: ReplaySeedSource;
    payload: ReplaySeedPayloadV3;
    coverage: ReplayCoverageV3;
    continuity: ReplayContinuityV3;
    isBootstrap: boolean;
}

export type ReplayBranchMode = 'original' | 'emulated';

export type GlucoseSample = {
    time: number;
    bg: number;
}

export type BranchGlucoseReplayMode = 'absolute-forward' | 'differential-anchored';

export type BgReplayPoint = {
    time: number;
    originalBg: number;
    emulatedBg: number;
    bgOffset: number;
    deltaBgi: number;
    activityDelta: number;
}

export type GlucoseStatusDerivation = {
    glucoseStatus: GlucoseStatus;
    reasons: string[];
}

export type BranchGlucoseState = {
    samples: GlucoseSample[];
    latest?: BgReplayPoint;
    mode: BranchGlucoseReplayMode;
    seeded: boolean;
    lastDerivation?: GlucoseStatusDerivation;
    approximationReasons: string[];
    lastSyncedSharedGlucoseTime?: number;
}

export type ReplayTimelineTreatmentPayload = {
    historyItem: ReplayHistoryItem;
    canonicalEvent?: ReplayRuntimeSupportedLoopEvent;
};

export type ReplayTimelineTreatmentEntry = {
    kind: 'loop_controlled_dosing';
    time: number;
    ingestOrder: number;
    source: string;
    dedupeKey: string;
    payload: ReplayTimelineTreatmentPayload;
};

export type ReplayFixedNonLoopEventEntry = {
    kind: 'fixed_non_loop_event';
    time: number;
    ingestOrder: number;
    source: string;
    orderKey: string;
    payload: ReplayCanonicalFixedEvent;
};

export type ReplayGlucoseEventEntry = {
    kind: 'glucose_event';
    time: number;
    ingestOrder: number;
    source: string;
    orderKey: string;
    payload: ReplayCanonicalGlucoseEvent;
};

export type ReplayPumpEnactEventEntry = {
    kind: 'pump_enact_event';
    time: number;
    ingestOrder: number;
    source: string;
    orderKey: string;
    payload: ReplayCanonicalPumpEnactEvent;
};

export type ReplayTimelineEntry = ReplayTimelineTreatmentEntry;

export type ReplayTimelineFamily = 'loop' | 'fixed' | 'glucose' | 'pump_enact';

export type ReplayTimelineFamilyEntries = {
    loop: ReplayTimelineTreatmentEntry[];
    fixed: ReplayFixedNonLoopEventEntry[];
    glucose: ReplayGlucoseEventEntry[];
    pump_enact: ReplayPumpEnactEventEntry[];
};

export type ReplayTimelineFamilyRanges = {
    loop: Map<number, ReplayTimelineTimeRange>;
    fixed: Map<number, ReplayTimelineTimeRange>;
    glucose: Map<number, ReplayTimelineTimeRange>;
    pump_enact: Map<number, ReplayTimelineTimeRange>;
};

export type ReplayTimelineTimeRange = {
    startIndex: number;
    endIndex: number;
};

export type ReplayTimelineCursor = {
    nextLoopControlledEntryIndex: number;
    nextFixedNonLoopEntryIndex: number;
    nextGlucoseEntryIndex: number;
    nextPumpEnactEntryIndex: number;
};

export type ReplayTimeline = {
    loopControlledEntries: ReplayTimelineEntry[];
    loopControlledRangesByTime: Map<number, ReplayTimelineTimeRange>;
    fixedNonLoopEntries: ReplayFixedNonLoopEventEntry[];
    fixedNonLoopRangesByTime: Map<number, ReplayTimelineTimeRange>;
    glucoseEntries: ReplayGlucoseEventEntry[];
    glucoseRangesByTime: Map<number, ReplayTimelineTimeRange>;
    pumpEnactEntries: ReplayPumpEnactEventEntry[];
    pumpEnactRangesByTime: Map<number, ReplayTimelineTimeRange>;
};

export type BranchValidationDelta = {
    bg?: number;
    eventualBG?: number;
    currentBasal?: number;
    iob?: number;
    rate?: number;
    duration?: number;
    units?: number;
    variableSens?: number;
};

export type BranchValidationTolerances = {
    bg: number;
    eventualBG: number;
    currentBasal: number;
    iob: number;
    rate: number;
    duration: number;
    units: number;
    variableSens: number;
};

export type BranchValidation = {
    matched: boolean;
    hasReference: boolean;
    deltas: BranchValidationDelta;
    reasons: string[];
};

export type ReplayEventClass = 'bolus' | 'temp_basal';

export type ReplayExecutionMode = 'parity' | 'counterfactual';

export type ReplayTreatmentSummary = {
    type: ReplayEventClass;
    timestamp: number;
    amount?: number;
    rate?: number;
    duration?: number;
};

export type ReplayTreatmentStoreCounts = {
    bolus: number;
    tempBasal: number;
};

export type ReplayValidationWarningCode =
    | 'missing_replay_frames'
    | 'missing_replay_seed'
    | 'missing_seed_insulin_history'
    | 'missing_seed_insulin_history24h'
    | 'missing_seed_insulin_current_temp'
    | 'missing_seed_profile_basal_schedule'
    | 'missing_seed_profile_snapshot'
    | 'missing_seed_running_mode'
    | 'missing_seed_glucose_anchor'
    | 'missing_basal_profile'
    | 'seed_event_conflict'
    | 'seed_contract_invalid'
    | 'unsupported_v3_event_family'
    | 'missing_required_v3_event_stream'
    | 'insufficient_v3_coverage'
    | 'continuity_conflict'
    | 'runtime_replay_unsupported'
    | 'missing_history24'
    | 'partial_temp_coverage'
    | 'missing_bolus_events'
    | 'missing_temp_basal_events'
    | 'large_original_drift'
    | 'original_drift_detected'
    | 'emulated_divergence_detected'
    | 'counterfactual_stopped'
    | 'checkpoint_temp_conflict'
    | 'checkpoint_profile_conflict'
    | 'checkpoint_extended_bolus_conflict'
    | 'checkpoint_running_mode_conflict'
    | 'checkpoint_temp_target_conflict'
    | 'checkpoint_meal_conflict'
    | 'no_logged_results';

export type ReplayValidationWarning = {
    code: ReplayValidationWarningCode | (string & {});
    message: string;
};

export type ReplayCounterfactualStopReason = 'logged_profile_override_conflict';

export type ReplayCounterfactualStop = {
    status: 'stopped';
    time: number;
    timeIso: string;
    reason: ReplayCounterfactualStopReason;
    message: string;
    conflictingFields: string[];
};

export type ReplayParityStatus = 'runtime_unsupported' | 'no_logged_results' | 'exact_parity' | 'drift_detected';

export type ReplayEmulationStatus =
    | 'not_run'
    | 'aligned_with_original'
    | 'diverged_from_original'
    | 'stopped_by_override_conflict';

export type ReplayValidationSections = {
    runtimeUnsupported: ReplayValidationWarning[];
    runtimeNotes: ReplayValidationWarning[];
    importFidelity: ReplayValidationWarning[];
    checkpointContinuity: ReplayValidationWarning[];
    originalParity: ReplayValidationWarning[];
    emulatedDivergence: ReplayValidationWarning[];
    pumpEnactment: ReplayValidationWarning[];
};

export type ReplayValidationFrame = {
    time: number;
    logged?: LoggedDetermineBasalOutcome;
    original?: EmulationBranch;
    emulated?: EmulationBranch;
    originalVsLogged?: BranchValidation;
    emulatedVsOriginal?: BranchValidation;
    counterfactualStop?: ReplayCounterfactualStop;
};

export type ReplayValidationSummary = {
    totalFrames: number;
    loggedFrameCount: number;
    originalWithinToleranceCount: number;
    originalWithinToleranceRatio: number;
    meanAbsBgDelta: number;
    meanAbsEventualBgDelta: number;
    maxAbsEventualBgDelta: number;
    maxAbsCurrentBasalDelta: number;
    maxAbsIobDelta: number;
    maxAbsRateDelta: number;
    maxAbsDurationDelta: number;
    maxAbsUnitsDelta: number;
    maxAbsVariableSensDelta: number;
    parityStatus: ReplayParityStatus;
    firstOriginalDriftTime?: number;
    emulationStatus: ReplayEmulationStatus;
    emulatedDivergenceFrameCount: number;
    firstEmulatedDivergenceTime?: number;
    counterfactualStop?: ReplayCounterfactualStop;
    warnings: ReplayValidationWarning[];
};

export type ReplayRuntimeGradeBand = 'supported' | 'runtime_unsupported';

export type ReplayParityGradeBand = 'exact' | 'drifted' | 'out_of_band' | 'runtime_unsupported' | 'no_logged_results';

export type ReplayEmulationGradeBand = 'not_run' | 'aligned' | 'diverged' | 'stopped';

export type ReplayOverallGradeBand = 'exact' | 'drifted' | 'out_of_band' | 'runtime_unsupported' | 'no_logged_results';

export type ReplayValidationGrading = {
    source: 'shared_validation_thresholds';
    runtime: {
        status: ReplayRuntimeContractResult['mode'];
        band: ReplayRuntimeGradeBand;
    };
    parity: {
        status: ReplayParityStatus;
        band: ReplayParityGradeBand;
    };
    emulation: {
        status: ReplayEmulationStatus;
        band: ReplayEmulationGradeBand;
    };
    overall: {
        band: ReplayOverallGradeBand;
    };
};

export type ReplayValidationReport = {
    fidelity: ReplayFidelity;
    runtime: ReplayRuntimeContractResult;
    tolerances: BranchValidationTolerances;
    missingEventClasses: ReplayEventClass[];
    frames: ReplayValidationFrame[];
    sections: ReplayValidationSections;
    summary: ReplayValidationSummary;
    grading: ReplayValidationGrading;
    inspection: ReplayInspectionModel;
};

export type ReplayStateFootprint = {
    treatmentStoreCount: number;
    treatmentStoreCounts: ReplayTreatmentStoreCounts;
    appliedTreatmentCount: number;
    loggedLoopDosingApplicationCount: number;
    latestAppliedTreatment?: ReplayTreatmentSummary;
    validationCount: number;
    glucoseSampleCount: number;
    glucoseEventApplicationCount: number;
    activeTempRate?: number;
    activeTempDuration?: number;
    firstPostSplitEmittedTreatment?: ReplayTreatmentSummary;
    fixedNonLoopEventApplicationCount: number;
};

export type ReplayBranchTempContext = Pick<CurrentTemp, 'temp' | 'rate' | 'duration' | 'minutesrunning'>;

export type ReplayBranchDerivedProfile = Pick<
    AutoISFProfile,
    'current_basal' | 'target_bg' | 'min_bg' | 'max_bg' | 'sens' | 'carb_ratio' | 'profile_percentage' | 'temptargetSet'
>;

export type ReplayRecentTreatmentContext = {
    latestTreatment?: ReplayTreatmentSummary;
    latestAppliedTreatment?: ReplayTreatmentSummary;
    firstPostSplitEmittedTreatment?: ReplayTreatmentSummary;
    hasEmulatedDosingHistory: boolean;
};

export type ReplayBranchContext = {
    activeTemp: ReplayBranchTempContext;
    derivedProfile: ReplayBranchDerivedProfile;
    recentTreatments: ReplayRecentTreatmentContext;
};

export type ReplayInspectionSupportLevel = 'high' | 'guarded' | 'limited';

export type ReplayInspectionSupport = {
    level: ReplayInspectionSupportLevel;
    label: string;
    summary: string;
    reasons: string[];
};

export type ReplayInspectionComparisonKind = 'original_vs_logged' | 'emulated_vs_original';

export type ReplayInspectionStatus =
    | 'runtime_unsupported'
    | 'no_logged_reference'
    | 'within_tolerance'
    | 'drift_detected'
    | 'not_run'
    | 'aligned'
    | 'diverged'
    | 'stopped';

export type ReplayInspectionValueSnapshot = {
    bg?: number;
    eventualBG?: number;
    currentBasal?: number;
    iob?: number;
    rate?: number;
    duration?: number;
    units?: number;
    variableSens?: number;
    effectiveBasalRate?: number;
    effectiveBasalDuration?: number;
    reason?: string;
    autoISFMessage?: string;
};

export type ReplayInspectionDeltaDetail = {
    field: keyof BranchValidationDelta;
    reference?: number;
    candidate?: number;
    delta: number;
};

export type ReplayInspectionComparison = {
    kind: ReplayInspectionComparisonKind;
    label: string;
    status: ReplayInspectionStatus;
    reasons: string[];
    deltas: ReplayInspectionDeltaDetail[];
    counterfactualStop?: ReplayCounterfactualStop;
};

export type ReplayInspectionBranchSnapshot = {
    values: ReplayInspectionValueSnapshot;
    context?: ReplayBranchContext;
};

export type ReplaySelectedFrameInspection = {
    time: number;
    timeIso: string;
    frameIndex: number;
    executionMode?: ReplayExecutionMode;
    support: ReplayInspectionSupport;
    comparisons: {
        originalVsLogged: ReplayInspectionComparison;
        emulatedVsOriginal: ReplayInspectionComparison;
    };
    branches: {
        logged?: ReplayInspectionBranchSnapshot;
        original?: ReplayInspectionBranchSnapshot;
        emulated?: ReplayInspectionBranchSnapshot;
    };
};

export type ReplayInspectionEventSummary = {
    kind: ReplayInspectionComparisonKind;
    label: string;
    status: ReplayInspectionStatus;
    time?: number;
    timeIso?: string;
    frameIndex?: number;
    support: ReplayInspectionSupport;
    reasons: string[];
    deltas: ReplayInspectionDeltaDetail[];
    counterfactualStop?: ReplayCounterfactualStop;
    explanation?: ReplaySelectedFrameInspection;
};

export type ReplayInspectionModel = {
    support: ReplayInspectionSupport;
    firstOriginalDrift: ReplayInspectionEventSummary;
    firstEmulatedDivergence: ReplayInspectionEventSummary;
};

export type ReplaySharedGlucoseSample = {
    entityId?: string;
    time: number;
    bg: number;
    noise?: number;
    source?: string;
}

export type ReplaySharedProfileSwitchState = ReplayProfileSwitchSeedV3;

export type ReplaySharedMealState = {
    carbs?: number;
    mealCOB?: number;
    lastCarbTime?: number;
    lastBolusTime?: number;
    bwFound?: boolean;
    bwCarbs?: boolean;
    slopeFromMaxDeviation?: number;
    slopeFromMinDeviation?: number;
    entries: ReplayMealEntryV3[];
}

export type ReplaySharedState = {
    activeTempTarget?: ReplayTempTargetStateV3;
    activeRunningMode?: ReplayRunningModeStateV3;
    activeProfile: ReplayProfileSeedV3;
    lastNonTempProfile: ReplayProfileSeedV3;
    activeProfileIsTemp: boolean;
    activeProfileEventId?: string;
    activeProfileSwitch?: ReplaySharedProfileSwitchState;
    mealState: ReplaySharedMealState;
    glucoseSamples: ReplaySharedGlucoseSample[];
    glucoseUseFsl1MinuteRaw: boolean;
}

export type ReplayResultDiagnostics = {
    executionMode?: ReplayExecutionMode;
    originalState: ReplayStateFootprint;
    emulatedState: ReplayStateFootprint;
    originalContext: ReplayBranchContext;
    emulatedContext?: ReplayBranchContext;
    emulatedBranchExecuted: boolean;
    counterfactualStop?: ReplayCounterfactualStop;
    emulatedHistoryGrowthCount: number;
    originalEffectiveBasalRate?: number;
    emulatedEffectiveBasalRate?: number;
    originalPostSplitLoggedLoopDosingApplicationCount: number;
    emulatedPostSplitLoggedLoopDosingApplicationCount: number;
    splitCloneCount: number;
    postSplitOriginalToEmulatedSyncCount: number;
};

export type ReplayBranchState = {
    lastProcessedTime?: number;
    timelineCursor: ReplayTimelineCursor;
    activeTemp?: CurrentTemp;
    sharedState: ReplaySharedState;
    treatmentStore: ReplayHistoryItem[];
    appliedTreatments: ReplayTimelineTreatmentEntry[];
    loggedLoopDosingApplicationCount: number;
    validation: BranchValidation[];
    seed: ReplayRuntimeSeed;
    hasEmulatedDosingHistory: boolean;
    glucoseState: BranchGlucoseState;
    firstPostSplitEmittedTreatment?: ReplayTreatmentSummary;
    fixedNonLoopEventApplicationCount: number;
    glucoseEventApplicationCount: number;
};

export type InsulinSnapshot = {
    iob: number;
    activity: number;
    bgi: number;
}

export type BgReplayState = {
    emulatedBg: number;
    bgOffset: number;
    deltaBgi: number;
    activityDelta: number;
}

export type EmulationBranch = DetermineBasalResultWithTime & {
    insulin: InsulinSnapshot;
    replayFidelity: ReplayFidelity;
    validation?: BranchValidation;
    glucoseStatus?: GlucoseStatus;
    currentBasal?: number;
}

export type EmulationResult = {
    og: EmulationBranch;
    emulated?: EmulationBranch;
    derived?: BgReplayState;
    logged?: {
        glucoseStatus: GlucoseStatus;
        result?: LoggedDetermineBasalOutcome;
        outUnits?: string;
        currentTime: Date;
        /** Logged/frame current basal from the imported determine-basal input. */
        currentBasal: number;
        /** Logged effective basal after applying the imported current temp snapshot. */
        effectiveBasalRate: number;
        effectiveBasalDuration: number;
        /** Logged insulin state from the imported determine-basal input/result pair. */
        insulin: InsulinSnapshot;
    };
    fidelity: ReplayFidelity;
    diagnostics?: ReplayResultDiagnostics;
}

   //We don't want to override anything accidentally so we only override the values we expose for editing.
   export type OverrideProfileConfig={
    target_bg:number;
    bgAccel_ISF_weight:number;
    bgBrake_ISF_weight: number;
    pp_ISF_weight:number;
    lower_ISFrange_weight:number;
    higher_ISFrange_weight:number;
    dura_ISF_weight:number;
    smb_delivery_ratio:number;
    smb_delivery_ratio_min:number;
    smb_delivery_ratio_max:number;
    smb_delivery_ratio_bg_range:number;
    smb_max_range_extension:number;
    autoISF_max:number;
    autoISF_min:number;
    iob_threshold_percent:number;
    sens:number;
}
export type OverrideProfile=Partial<OverrideProfileConfig>

export function overrideProfileInit(profile:AutoISFProfile):OverrideProfileConfig{
    return {
  
        bgAccel_ISF_weight:profile.bgAccel_ISF_weight,
        bgBrake_ISF_weight: profile.bgBrake_ISF_weight,
        pp_ISF_weight:profile.pp_ISF_weight,
        lower_ISFrange_weight:profile.lower_ISFrange_weight,
        higher_ISFrange_weight:profile.higher_ISFrange_weight,
        dura_ISF_weight:profile.dura_ISF_weight,
        smb_delivery_ratio:profile.smb_delivery_ratio,
        smb_delivery_ratio_min:profile.smb_delivery_ratio_min,
        smb_delivery_ratio_max:profile.smb_delivery_ratio_max,
        smb_delivery_ratio_bg_range:profile.smb_delivery_ratio_bg_range,
        smb_max_range_extension:profile.smb_max_range_extension,
        autoISF_max:profile.autoISF_max,
        autoISF_min:profile.autoISF_min,
        iob_threshold_percent:profile.iob_threshold_percent,
        target_bg:profile.target_bg,
        sens:profile.sens,
    }
}

export type InsulinConfig = {
    dia:number;
    peak:number;
    curve:string;
    useCustomPeakTime:boolean;
    insulinPeakTime:number;
}
export type Preset = "lyumjev" | "ultra-rapid/fiasp" | "rapid/novolog/humalog" | "custom";
