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
    bg: number;
    tick: string;
    eventualBG: number;
    targetBG: number;
    insulinReq: number;
    deliverAt: Date;
    sensitivityRatio: number;
    variable_sens: number;
    predBGs: PredBGs;
    COB: number;
    IOB: number;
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

export type ReplayFidelity = {
    level: 'exact' | 'approximate';
    reasons: string[];
    codes?: ReplayFidelityCode[];
    coverage?: ReplayFidelityCoverage;
}

export type ReplayRuntimeMode = 'exact_replay_supported' | 'validation_only_unsupported';

export type ReplayRuntimeUnsupportedReasonCode =
    | 'unsupported_schema_version'
    | 'missing_replay_frames'
    | 'missing_replay_seed'
    | 'missing_seed_history'
    | 'missing_seed_history24'
    | 'missing_seed_current_temp'
    | 'missing_seed_basalprofile'
    | 'seed_event_conflict'
    | 'seed_contract_invalid';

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
}

export type ReplayEventBucket = 'seed.history' | 'seed.history24' | 'top_level';

export type ReplayEventSource = 'replay.seed.history' | 'replay.seed.history24' | 'treatment.bolus' | 'treatment.temp_basal';

export type ReplayEventProvenance = {
    source: ReplayEventSource;
    rawEvent: string;
    schemaVersion: number;
    line: number;
    ingestOrder: number;
    recordTimestamp?: number;
    replaySeedSource?: string;
}

export type ReplayEventDedupeStatus = 'kept' | 'duplicate';

export type ReplayFidelityCoverage = {
    schemaVersion: number;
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

export type ReplaySeed = {
    history: ReplayHistoryItem[];
    history24: ReplayHistoryItem[];
    currentTemp?: CurrentTemp;
    basalprofile?: BasalRate[];
    source?: ReplaySeedSource;
    diagnostics: ReplayImportDiagnostics;
}

export type ReplayFrame = {
    timestamp: number;
    algorithm?: string;
    input: DetermineBasalData;
    loggedResult?: LoggedDetermineBasalOutcome;
}

export type ParsedAnalysisLog = {
    schemaVersion: number;
    frames: ReplayFrame[];
    steps: DetermineBasalData[];
    bolusData: BolusData[];
    canonicalEvents: ReplayCanonicalEvent[];
    diagnostics: ReplayDiagnostic[];
    replaySeed?: ReplaySeed;
    fidelitySummary: ReplayFidelity;
    replayRuntime: ReplayRuntimeContractResult;
}

export type ReplayRuntimeSeed = {
    history: ReplayHistoryItem[];
    history24: ReplayHistoryItem[];
    currentTemp: CurrentTemp;
    basalprofile: BasalRate[];
    source?: ReplaySeedSource;
};

export type ReplayRuntimeContract = {
    schemaVersion: 2;
    frames: ReplayFrame[];
    seed: ReplayRuntimeSeed;
    events: ReplayCanonicalEvent[];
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

export type ReplayHistoryItem = ReplayBolusTreatment | ReplayTempBasalTreatment;

export type ReplayCanonicalBolusEvent = {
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
    provenance: ReplayEventProvenance;
    historyItem: ReplayBolusTreatment;
}

export type ReplayCanonicalTempBasalEvent = {
    kind: 'temp_basal';
    rate: number;
    duration: number;
    timestamp: number;
    timestampIso: string;
    dedupeKey: string;
    bucket: ReplayEventBucket;
    dedupeStatus: ReplayEventDedupeStatus;
    includedInMergedHistory: boolean;
    provenance: ReplayEventProvenance;
    historyItem: ReplayTempBasalTreatment;
}

export type ReplayCanonicalEvent = ReplayCanonicalBolusEvent | ReplayCanonicalTempBasalEvent;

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
}

export type ReplayTimelineTreatmentPayload = {
    historyItem: ReplayHistoryItem;
    canonicalEvent?: ReplayCanonicalEvent;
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
    source: string;
    payload: unknown;
};

export type ReplayTimelineEntry = ReplayTimelineTreatmentEntry;

export type ReplayTimeline = {
    loopControlledEntries: ReplayTimelineEntry[];
    fixedNonLoopEntries: ReplayFixedNonLoopEventEntry[];
};

export type BranchValidationDelta = {
    bg?: number;
    eventualBG?: number;
    iob?: number;
    rate?: number;
    duration?: number;
    units?: number;
    variableSens?: number;
};

export type BranchValidationTolerances = {
    bg: number;
    eventualBG: number;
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
    | 'unsupported_schema_version'
    | 'missing_replay_frames'
    | 'missing_replay_seed'
    | 'missing_seed_history'
    | 'missing_seed_history24'
    | 'missing_seed_current_temp'
    | 'missing_seed_basalprofile'
    | 'missing_basal_profile'
    | 'seed_event_conflict'
    | 'seed_contract_invalid'
    | 'runtime_replay_unsupported'
    | 'missing_history24'
    | 'partial_temp_coverage'
    | 'missing_bolus_events'
    | 'missing_temp_basal_events'
    | 'large_original_drift'
    | 'original_drift_detected'
    | 'emulated_divergence_detected'
    | 'no_logged_results';

export type ReplayValidationWarning = {
    code: ReplayValidationWarningCode | (string & {});
    message: string;
};

export type ReplayParityStatus = 'runtime_unsupported' | 'no_logged_results' | 'exact_parity' | 'drift_detected';

export type ReplayEmulationStatus = 'not_run' | 'aligned_with_original' | 'diverged_from_original';

export type ReplayValidationSections = {
    runtimeUnsupported: ReplayValidationWarning[];
    importFidelity: ReplayValidationWarning[];
    originalParity: ReplayValidationWarning[];
    emulatedDivergence: ReplayValidationWarning[];
};

export type ReplayValidationFrame = {
    time: number;
    logged?: LoggedDetermineBasalOutcome;
    original?: EmulationBranch;
    emulated?: EmulationBranch;
    originalVsLogged?: BranchValidation;
    emulatedVsOriginal?: BranchValidation;
};

export type ReplayValidationSummary = {
    totalFrames: number;
    loggedFrameCount: number;
    originalWithinToleranceCount: number;
    originalWithinToleranceRatio: number;
    meanAbsBgDelta: number;
    meanAbsEventualBgDelta: number;
    maxAbsEventualBgDelta: number;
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
    warnings: ReplayValidationWarning[];
};

export type ReplayValidationReport = {
    fidelity: ReplayFidelity;
    runtime: ReplayRuntimeContractResult;
    tolerances: BranchValidationTolerances;
    missingEventClasses: ReplayEventClass[];
    frames: ReplayValidationFrame[];
    sections: ReplayValidationSections;
    summary: ReplayValidationSummary;
};

export type ReplayStateFootprint = {
    treatmentStoreCount: number;
    treatmentStoreCounts: ReplayTreatmentStoreCounts;
    appliedTreatmentCount: number;
    loggedLoopDosingApplicationCount: number;
    latestAppliedTreatment?: ReplayTreatmentSummary;
    validationCount: number;
    glucoseSampleCount: number;
    activeTempRate?: number;
    activeTempDuration?: number;
    firstPostSplitEmittedTreatment?: ReplayTreatmentSummary;
    fixedNonLoopEventApplicationCount: number;
};

export type ReplayResultDiagnostics = {
    executionMode?: ReplayExecutionMode;
    originalState: ReplayStateFootprint;
    emulatedState: ReplayStateFootprint;
    emulatedBranchExecuted: boolean;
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
    activeTemp?: CurrentTemp;
    treatmentStore: ReplayHistoryItem[];
    appliedTreatments: ReplayTimelineTreatmentEntry[];
    loggedLoopDosingApplicationCount: number;
    validation: BranchValidation[];
    seed: ReplayRuntimeSeed;
    hasEmulatedDosingHistory: boolean;
    glucoseState: BranchGlucoseState;
    firstPostSplitEmittedTreatment?: ReplayTreatmentSummary;
    fixedNonLoopEventApplicationCount: number;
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
}

export type EmulationResult = {
    og: EmulationBranch;
    emulated?: EmulationBranch;
    derived?: BgReplayState;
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
