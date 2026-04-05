import * as calc from "@aaps/calc-engine";

import type { AutoSensData, DetermineBasalData, IobData, InsulinConfig, ReplayHistoryItem } from "../types";
import { normalizeBgUnits } from '../units';

type AutoIsfOverlayResult = import("@aaps/calc-engine").AutoIsfOverlayResult;

type CalcEngineExports = typeof calc & {
  computeAutoIsfOverlay(input: unknown): AutoIsfOverlayResult;
  computeDetermineBasal(input: unknown): Record<string, unknown>;
  calculateIobArray(input: unknown): Array<Record<string, unknown>>;
};

const engine = calc as CalcEngineExports;

export function computeAutoIsfOverlay(data: DetermineBasalData): AutoIsfOverlayResult {
  const input = {
    profile: {
      min_bg: data.profile.min_bg,
      max_bg: data.profile.max_bg,
      target_bg: data.profile.target_bg,
      sens: data.profile.sens,
      max_iob: data.profile.max_iob,
      temptargetSet: data.profile.temptargetSet,
      out_units: normalizeBgUnits(data.profile.out_units),
      enable_autoISF: data.profile.enable_autoISF,
      enableSMB_EvenOn_OddOff_always: data.profile.enableSMB_EvenOn_OddOff_always,
      iob_threshold_percent: data.profile.iob_threshold_percent,
      profile_percentage: data.profile.profile_percentage,
      high_temptarget_raises_sensitivity: data.profile.high_temptarget_raises_sensitivity,
      low_temptarget_lowers_sensitivity: data.profile.low_temptarget_lowers_sensitivity,
      sensitivity_raises_target: data.profile.sensitivity_raises_target,
      resistance_lowers_target: data.profile.resistance_lowers_target,
      exercise_mode: data.profile.exercise_mode,
      autosens_max: data.profile.autosens_max,
      half_basal_exercise_target: data.profile.half_basal_exercise_target,
      activity_detection: data.profile.activity_detection,
      recentSteps5Minutes: data.profile.recentSteps5Minutes,
      recentSteps10Minutes: data.profile.recentSteps10Minutes,
      recentSteps15Minutes: data.profile.recentSteps15Minutes,
      recentSteps30Minutes: data.profile.recentSteps30Minutes,
      recentSteps60Minutes: data.profile.recentSteps60Minutes,
      phone_moved: data.profile.phone_moved,
      time_since_start: data.profile.time_since_start,
      activity_scale_factor: data.profile.activity_scale_factor,
      inactivity_scale_factor: data.profile.inactivity_scale_factor,
      ignore_inactivity_overnight: data.profile.ignore_inactivity_overnight,
      inactivity_idle_start: data.profile.inactivity_idle_start,
      inactivity_idle_end: data.profile.inactivity_idle_end,
      autoISF_version: data.profile.autoISF_version,
      autoISF_max: data.profile.autoISF_max,
      autoISF_min: data.profile.autoISF_min,
      bgAccel_ISF_weight: data.profile.bgAccel_ISF_weight,
      bgBrake_ISF_weight: data.profile.bgBrake_ISF_weight,
      pp_ISF_weight: data.profile.pp_ISF_weight,
      lower_ISFrange_weight: data.profile.lower_ISFrange_weight,
      higher_ISFrange_weight: data.profile.higher_ISFrange_weight,
      dura_ISF_weight: data.profile.dura_ISF_weight,
      smb_delivery_ratio: data.profile.smb_delivery_ratio,
      smb_delivery_ratio_min: data.profile.smb_delivery_ratio_min,
      smb_delivery_ratio_max: data.profile.smb_delivery_ratio_max,
      smb_delivery_ratio_bg_range: data.profile.smb_delivery_ratio_bg_range,
    },
    glucose_status: {
      glucose: data.glucoseStatus.glucose,
      delta: data.glucoseStatus.delta,
      short_avgdelta: data.glucoseStatus.short_avgdelta,
      long_avgdelta: data.glucoseStatus.long_avgdelta,
      dura_ISF_minutes: data.glucoseStatus.dura_ISF_minutes,
      dura_ISF_average: data.glucoseStatus.dura_ISF_average,
      parabola_fit_correlation: data.glucoseStatus.parabola_fit_correlation,
      parabola_fit_a0: data.glucoseStatus.parabola_fit_a0,
      parabola_fit_a1: data.glucoseStatus.parabola_fit_a1,
      parabola_fit_a2: data.glucoseStatus.parabola_fit_a2,
      bg_acceleration: data.glucoseStatus.bg_acceleration,
    },
    meal_data: {
      carbs: data.mealData.carbs,
      mealCOB: data.mealData.mealCOB,
    },
    autosens_ratio: data.autosensData.ratio,
    microBolusAllowed: data.microBolusAllowed,
    current_iob: data.iobData[0]?.iob ?? 0,
    now_hour: new Date(data.currentTime).getHours(),
  } as const;

  return engine.computeAutoIsfOverlay(input as unknown);
}

type SimpleTreatment = {
  date?: Date | string | number;
  started_at?: Date | string | number;
  created_at?: Date | string | number;
  insulin?: number;
  amount?: number;
  duration?: number;
  rate?: number;
  temp?: string;
  _type?: string;
};

type IobProfile = InsulinConfig & {
  basalprofile: { minutes: number; rate: number }[];
  min_bg?: number;
  max_bg?: number;
  target_bg?: number;
  out_units?: string;
  autosens_max?: number;
  exercise_mode?: boolean;
  half_basal_exercise_target?: number;
  temptargetSet?: boolean;
  high_temptarget_raises_sensitivity?: boolean;
  low_temptarget_lowers_sensitivity?: boolean;
};

type IobComputationOptions = {
  autosens?: AutoSensData;
  includeZeroTemp?: boolean;
  currentIOBOnly?: boolean;
};

function toTimestamp(value: Date | string | number | undefined): number {
  if (value === undefined) return 0;
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

type RawIobLike = {
  iob?: number;
  basaliob?: number;
  bolussnooze?: number;
  activity?: number;
  lastBolusTime?: number;
  time?: number;
  iobWithZeroTemp?: RawIobLike | null;
};

function mapIobValue(value: RawIobLike) {
  const zeroTemp = value.iobWithZeroTemp;
  return {
    iob: Number(value.iob ?? 0),
    basaliob: Number(value.basaliob ?? 0),
    bolussnooze: Number(value.bolussnooze ?? 0),
    activity: Number(value.activity ?? 0),
    lastBolusTime: Number(value.lastBolusTime ?? 0),
    time: Number(value.time ?? 0),
    iobWithZeroTemp: zeroTemp
      ? {
          iob: Number(zeroTemp.iob ?? 0),
          basaliob: Number(zeroTemp.basaliob ?? 0),
          bolussnooze: Number(zeroTemp.bolussnooze ?? 0),
          activity: Number(zeroTemp.activity ?? 0),
          lastBolusTime: Number(zeroTemp.lastBolusTime ?? 0),
          time: Number(zeroTemp.time ?? 0),
        }
      : undefined,
  };
}

function buildBasalProfileEntries(profile: IobProfile) {
  return profile.basalprofile.map((entry) => new engine.BasalProfileEntry(entry.minutes, entry.rate));
}

function buildIobProfile(profile: IobProfile, now: number) {
  const targetBg = profile.min_bg !== undefined && profile.max_bg !== undefined
    ? (profile.min_bg + profile.max_bg) / 2
    : (profile.target_bg ?? 100);
  const IobProfileCtor = engine.IobProfile as unknown as new (...args: any[]) => InstanceType<typeof engine.IobProfile>;

  return new IobProfileCtor(
    profile.dia,
    buildBasalProfileEntries(profile),
    profile.curve,
    profile.insulinPeakTime,
    profile.useCustomPeakTime,
    new Date(now).getTimezoneOffset() * -1,
    targetBg,
    normalizeBgUnits(profile.out_units),
    Number(profile.autosens_max ?? 1.2),
    Boolean(profile.high_temptarget_raises_sensitivity),
    Boolean(profile.low_temptarget_lowers_sensitivity),
  );
}

function buildIobAutosens(autosens?: AutoSensData) {
  return autosens ? new engine.IobAutosens(autosens.ratio) : undefined;
}

function normalizeHalfBasalExerciseTarget(value: number | undefined) {
  return value && value > 0 ? value : 160;
}

function hasNumericAmount(entry: ReplayHistoryItem | SimpleTreatment): entry is ReplayHistoryItem | (SimpleTreatment & { insulin?: number; amount?: number }) {
  return typeof (entry as { insulin?: unknown }).insulin === 'number' || typeof (entry as { amount?: unknown }).amount === 'number';
}

function hasTempBasalFields(entry: ReplayHistoryItem | SimpleTreatment): entry is ReplayHistoryItem | (SimpleTreatment & { duration: number; rate: number }) {
  return typeof (entry as { duration?: unknown }).duration === 'number' && typeof (entry as { rate?: unknown }).rate === 'number';
}

function resolveEntryTimestamp(entry: ReplayHistoryItem | SimpleTreatment): Date | string | number | undefined {
  if ('timestamp' in entry && entry.timestamp !== undefined) {
    return entry.timestamp;
  }

  const simpleEntry = entry as SimpleTreatment;
  return simpleEntry.started_at ?? simpleEntry.date ?? simpleEntry.created_at;
}

function isExtendedBolusEntry(entry: ReplayHistoryItem | SimpleTreatment): entry is import('../types').ReplayInsulinHistoryExtendedBolusEntryV3 {
  return 'kind' in entry && (entry as { kind?: unknown }).kind === 'extended_bolus';
}

function toIobBolus(entry: ReplayHistoryItem | SimpleTreatment) {
  if (isExtendedBolusEntry(entry)) {
    return undefined;
  }

  if (!hasNumericAmount(entry)) {
    return undefined;
  }

  const amount = (entry as { insulin?: number; amount?: number }).insulin ?? (entry as { insulin?: number; amount?: number }).amount ?? 0;

  return new engine.IobBolus(
    toTimestamp(resolveEntryTimestamp(entry)),
    amount,
    'NORMAL',
    true,
    false,
  );
}

function toIobExtendedBolus(entry: import('../types').ReplayInsulinHistoryExtendedBolusEntryV3) {
  return new engine.IobExtendedBolus(
    new Date(entry.timestamp).getTime(),
    entry.duration * 60 * 1000,
    entry.amount,
    true,
    entry.isEmulatingTempBasal ?? false,
  );
}

function toIobTempBasal(entry: ReplayHistoryItem | SimpleTreatment) {
  if (!hasTempBasalFields(entry)) {
    return undefined;
  }

  const duration = (entry as { duration: number }).duration;
  const rate = (entry as { rate: number }).rate;

  return new engine.IobTempBasal(
    toTimestamp(resolveEntryTimestamp(entry)),
    duration * 60 * 1000,
    rate,
    ('temp' in entry ? entry.temp : undefined) !== 'percent',
    'NORMAL',
    true,
  );
}

function buildIobInput(
  now: number,
  profile: IobProfile,
  boluses: Array<InstanceType<typeof engine.IobBolus>>,
  tempBasals: Array<InstanceType<typeof engine.IobTempBasal>>,
  extendedBoluses: Array<InstanceType<typeof engine.IobExtendedBolus>>,
  pumpFakingTempsByExtendedBoluses: boolean,
  options: IobComputationOptions,
) {
  return new engine.IobInput(
    now,
    buildIobProfile(profile, now),
    boluses,
    tempBasals,
    extendedBoluses,
    buildIobAutosens(options.autosens),
    Boolean(profile.exercise_mode),
    normalizeHalfBasalExerciseTarget(profile.half_basal_exercise_target),
    Boolean(profile.temptargetSet),
    pumpFakingTempsByExtendedBoluses,
    2,
    options.includeZeroTemp ?? true,
  );
}

function buildIobArrayInput(
  now: number,
  profile: IobProfile,
  boluses: Array<InstanceType<typeof engine.IobBolus>>,
  tempBasals: Array<InstanceType<typeof engine.IobTempBasal>>,
  extendedBoluses: Array<InstanceType<typeof engine.IobExtendedBolus>>,
  pumpFakingTempsByExtendedBoluses: boolean,
  options: IobComputationOptions,
) {
  return new engine.IobArrayInput(
    now,
    buildIobProfile(profile, now),
    boluses,
    tempBasals,
    extendedBoluses,
    buildIobAutosens(options.autosens),
    Boolean(profile.exercise_mode),
    normalizeHalfBasalExerciseTarget(profile.half_basal_exercise_target),
    Boolean(profile.temptargetSet),
    pumpFakingTempsByExtendedBoluses,
    2,
    options.includeZeroTemp ?? true,
    now,
    options.currentIOBOnly ? 5 : 240,
    5,
  );
}

function collectCanonicalIobInputs(history: ReplayHistoryItem[]) {
  const boluses: Array<InstanceType<typeof engine.IobBolus>> = [];
  const tempBasals: Array<InstanceType<typeof engine.IobTempBasal>> = [];
  const extendedBoluses: Array<InstanceType<typeof engine.IobExtendedBolus>> = [];
  // NOTE: pumpFakingTempsByExtendedBoluses is a global flag on the Kotlin engine input.
  // If the history window contains a mix of isEmulatingTempBasal:true and false entries,
  // the engine will apply the emulating-temp-basal IOB path to ALL extended boluses,
  // not just the ones flagged. This is a limitation of the Kotlin engine API.
  let pumpFakingTempsByExtendedBoluses = false;

  history.forEach((entry) => {
    if (isExtendedBolusEntry(entry)) {
      if (entry.isEmulatingTempBasal === true) {
        pumpFakingTempsByExtendedBoluses = true;
      }
      extendedBoluses.push(toIobExtendedBolus(entry));
      return;
    }

    const bolus = toIobBolus(entry);
    if (bolus) {
      boluses.push(bolus);
    }

    const tempBasal = toIobTempBasal(entry);
    if (tempBasal) {
      tempBasals.push(tempBasal);
    }
  });

  return { boluses, tempBasals, extendedBoluses, pumpFakingTempsByExtendedBoluses };
}

function buildDetermineBasalInput(data: DetermineBasalData) {
  const dia = data.profile.dia ?? 9;
  const insulinModel = data.profile.insulinModel ?? data.profile.curve ?? "rapid-acting";
  const insulinPeakTime = data.profile.insulinPeakTime ?? data.profile.peak ?? 0;
  const useCustomPeakTime = data.profile.useCustomPeakTime ?? false;
  const current = new Date(data.currentTime);

  const profile = new engine.DetermineBasalProfileInput(
    data.profile.max_iob,
    data.profile.max_daily_basal,
    data.profile.max_basal,
    data.profile.min_bg,
    data.profile.max_bg,
    data.profile.target_bg,
    data.profile.carb_ratio,
    data.profile.sens,
    data.profile.max_daily_safety_multiplier,
    data.profile.current_basal_safety_multiplier,
    data.profile.high_temptarget_raises_sensitivity,
    data.profile.low_temptarget_lowers_sensitivity,
    data.profile.sensitivity_raises_target,
    data.profile.resistance_lowers_target,
    data.profile.adv_target_adjustments,
    data.profile.exercise_mode,
    data.profile.half_basal_exercise_target,
    data.profile.maxCOB,
    data.profile.skip_neutral_temps,
    data.profile.remainingCarbsCap,
    data.profile.enableUAM,
    data.profile.A52_risk_enable,
    data.profile.SMBInterval,
    data.profile.enableSMB_with_COB,
    data.profile.enableSMB_with_temptarget,
    data.profile.allowSMB_with_high_temptarget,
    data.profile.enableSMB_always,
    data.profile.enableSMB_after_carbs,
    data.profile.maxSMBBasalMinutes,
    data.profile.maxUAMSMBBasalMinutes,
    data.profile.bolus_increment,
    data.profile.carbsReqThreshold,
    data.profile.current_basal,
    data.profile.temptargetSet,
    data.profile.autosens_max,
    normalizeBgUnits(data.profile.out_units),
    data.profile.sens,
    data.profile.autoISF_version,
    data.profile.enable_autoISF,
    data.profile.autoISF_max,
    data.profile.autoISF_min,
    data.profile.bgAccel_ISF_weight,
    data.profile.bgBrake_ISF_weight,
    data.profile.pp_ISF_weight,
    data.profile.lower_ISFrange_weight,
    data.profile.higher_ISFrange_weight,
    data.profile.dura_ISF_weight,
    data.profile.smb_delivery_ratio,
    data.profile.smb_delivery_ratio_min,
    data.profile.smb_delivery_ratio_max,
    data.profile.smb_delivery_ratio_bg_range,
    data.profile.smb_max_range_extension,
    data.profile.enableSMB_EvenOn_OddOff_always,
    data.profile.iob_threshold_percent,
    data.profile.profile_percentage,
    data.profile.activity_detection,
    data.profile.recentSteps5Minutes,
    data.profile.recentSteps10Minutes,
    data.profile.recentSteps15Minutes,
    data.profile.recentSteps30Minutes,
    data.profile.recentSteps60Minutes,
    data.profile.phone_moved,
    data.profile.time_since_start,
    data.profile.activity_scale_factor,
    data.profile.inactivity_scale_factor,
    data.profile.ignore_inactivity_overnight,
    data.profile.inactivity_idle_start,
    data.profile.inactivity_idle_end,
    dia,
    insulinModel,
    insulinPeakTime,
    useCustomPeakTime,
  );

  const glucoseStatus = new engine.DetermineBasalGlucoseStatusInput(
    data.glucoseStatus.glucose,
    data.glucoseStatus.noise,
    data.glucoseStatus.delta,
    data.glucoseStatus.short_avgdelta,
    data.glucoseStatus.long_avgdelta,
    data.glucoseStatus.date,
    data.glucoseStatus.dura_ISF_minutes,
    data.glucoseStatus.dura_ISF_average,
    data.glucoseStatus.parabola_fit_correlation,
    data.glucoseStatus.parabola_fit_a0,
    data.glucoseStatus.parabola_fit_a1,
    data.glucoseStatus.parabola_fit_a2,
    data.glucoseStatus.bg_acceleration,
  );

  const currentTemp = new engine.DetermineBasalCurrentTempInput(
    data.currentTemp.duration,
    data.currentTemp.rate,
    data.currentTemp.minutesrunning,
    data.currentTemp.temp,
  );

  const iobData = data.iobData.map((item) => {
    const zeroTemp = item.iobWithZeroTemp
      ? new engine.DetermineBasalIobZeroTempInput(
        item.iobWithZeroTemp.iob,
        item.iobWithZeroTemp.basaliob,
        item.iobWithZeroTemp.bolussnooze,
        item.iobWithZeroTemp.activity,
        item.iobWithZeroTemp.lastBolusTime,
        item.iobWithZeroTemp.time,
      )
      : undefined;

    return new engine.DetermineBasalIobValueInput(
      item.iob,
      item.basaliob,
      item.bolussnooze,
      item.activity,
      item.lastBolusTime,
      item.time,
      zeroTemp,
    );
  });

  const mealData = new engine.DetermineBasalMealDataInput(
    data.mealData.carbs,
    data.mealData.mealCOB,
    data.mealData.slopeFromMaxDeviation,
    data.mealData.slopeFromMinDeviation,
    data.mealData.lastBolusTime,
    data.mealData.lastCarbTime,
    data.mealData.bwFound ?? false,
    data.mealData.bwCarbs ?? false,
    0,
  );

  const autosensData = new engine.DetermineBasalAutosensInput(data.autosensData.ratio);

  return new engine.DetermineBasalInput(
    profile,
    glucoseStatus,
    currentTemp,
    iobData,
    mealData,
    autosensData,
    data.microBolusAllowed,
    data.currentTime,
    current.getHours(),
    current.getMinutes(),
    data.flatBGsDetected,
  );
}

export function computeDetermineBasal(data: DetermineBasalData) {
  return engine.computeDetermineBasal(buildDetermineBasalInput(data));
}

export function calculateIobArray(clock: Date | string | number, profile: IobProfile, treatments: SimpleTreatment[], currentIOBOnly: boolean): IobData {
  const now = toTimestamp(clock);
  const boluses = treatments
    .map((treatment) => toIobBolus(treatment))
    .filter((value): value is InstanceType<typeof engine.IobBolus> => value !== undefined);
  const tempBasals = treatments
    .map((treatment) => toIobTempBasal(treatment))
    .filter((value): value is InstanceType<typeof engine.IobTempBasal> => value !== undefined);

  return (engine.calculateIobArray(
    buildIobArrayInput(now, profile, boluses, tempBasals, [], false, {
      includeZeroTemp: true,
      currentIOBOnly,
    })
  ) as unknown as RawIobLike[]).map(mapIobValue);
}

export function calculateCanonicalReplayIob(
  clock: Date | string | number,
  profile: IobProfile,
  history: ReplayHistoryItem[],
  autosens?: AutoSensData,
  currentIOBOnly = false,
): IobData {
  const now = toTimestamp(clock);
  const { boluses, tempBasals, extendedBoluses, pumpFakingTempsByExtendedBoluses } = collectCanonicalIobInputs(history);
  return (engine.calculateIobArray(
    buildIobArrayInput(now, profile, boluses, tempBasals, extendedBoluses, pumpFakingTempsByExtendedBoluses, {
      autosens,
      includeZeroTemp: true,
      currentIOBOnly,
    })
  ) as unknown as RawIobLike[]).map(mapIobValue);
}
