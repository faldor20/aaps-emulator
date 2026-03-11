import * as calc from "@aaps/calc-engine";

import type { DetermineBasalData, IobData, InsulinConfig } from "../types";

type AutoIsfOverlayResult = import("@aaps/calc-engine").AutoIsfOverlayResult;

type CalcEngineExports = typeof calc & {
  computeAutoIsfOverlay(input: unknown): AutoIsfOverlayResult;
  computeDetermineBasal(input: unknown): Record<string, unknown>;
  calculateIobArray(input: unknown): Array<Record<string, unknown>>;
  calculateIobFromHistory(input: unknown): Array<Record<string, unknown>>;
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
      out_units: data.profile.out_units ?? "mg/dL",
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
  target_bg?: number;
  out_units?: string;
};

function toTimestamp(value: Date | string | number | undefined): number {
  if (value === undefined) return 0;
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

function mapIobValue(value: Record<string, unknown>) {
  const zeroTemp = value.iobWithZeroTemp as Record<string, unknown> | undefined | null;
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

export function computeDetermineBasal(data: DetermineBasalData) {
  const dia = data.profile.dia ?? 9;
  const insulinModel = data.profile.insulinModel ?? data.profile.curve ?? "rapid-acting";
  const insulinPeakTime = data.profile.insulinPeakTime ?? data.profile.peak ?? 0;
  const useCustomPeakTime = data.profile.useCustomPeakTime ?? false;
  const input = {
    profile: {
      ...data.profile,
      out_units: data.profile.out_units ?? "mg/dL",
      variable_sens: data.profile.sens,
      dia,
      insulinModel,
      insulinPeakTime,
      useCustomPeakTime,
    },
    glucose_status: data.glucoseStatus,
    currenttemp: data.currentTemp,
    iob_data_array: data.iobData.map((item) => ({
      ...item,
      iobWithZeroTemp: item.iobWithZeroTemp,
    })),
    meal_data: {
      ...data.mealData,
      bwFound: data.mealData.bwFound ?? false,
      bwCarbs: data.mealData.bwCarbs ?? false,
      usedMinCarbsImpact: 0,
    },
    autosens_data: data.autosensData,
    microBolusAllowed: data.microBolusAllowed,
    currentTime: data.currentTime,
    currentHour: new Date(data.currentTime).getHours(),
    currentMinute: new Date(data.currentTime).getMinutes(),
    flatBGsDetected: data.flatBGsDetected,
  };

  return engine.computeDetermineBasal(input);
}

export function calculateIobArray(clock: Date | string | number, profile: IobProfile, treatments: SimpleTreatment[], currentIOBOnly: boolean): IobData {
  const now = toTimestamp(clock);
  const input = {
    now,
    currentIOBOnly,
    predictionMinutes: 240,
    profile: {
      dia: profile.dia,
      insulinModel: profile.curve,
      useCustomPeakTime: profile.useCustomPeakTime,
      insulinPeakTime: profile.insulinPeakTime,
      basalprofile: profile.basalprofile,
      timezoneOffsetMinutes: new Date(now).getTimezoneOffset() * -1,
      targetBg: profile.target_bg ?? 100,
      outUnits: profile.out_units ?? "mg/dL",
    },
    boluses: treatments
      .filter((treatment) => typeof treatment.insulin === "number" || treatment._type === "Bolus")
      .map((treatment) => ({
        timestamp: toTimestamp(treatment.started_at ?? treatment.date ?? treatment.created_at),
        amount: treatment.insulin ?? treatment.amount ?? 0,
        type: "NORMAL",
        isBasalInsulin: false,
        isValid: true,
      })),
    tempBasals: treatments
      .filter((treatment) => treatment._type === "Temp Basal" || (typeof treatment.rate === "number" && typeof treatment.duration === "number"))
      .map((treatment) => ({
        timestamp: toTimestamp(treatment.started_at ?? treatment.date ?? treatment.created_at),
        duration: (treatment.duration ?? 0) * 60 * 1000,
        rate: treatment.rate ?? 0,
        isAbsolute: treatment.temp !== "percent",
        type: "NORMAL",
        isValid: true,
      })),
    extendedBoluses: [],
    pumpFakingTempsByExtendedBoluses: false,
    bolusSnoozeDivisor: 2,
    includeZeroTemp: false,
    useAutosens: false,
    autosensRatio: 1,
    exerciseMode: false,
    halfBasalExerciseTarget: 160,
    isTempTarget: false,
  };

  return engine.calculateIobArray(input).map(mapIobValue);
}

export function calculateIobFromHistory(
  clock: Date | string | number,
  profile: IobProfile,
  history: Array<Record<string, unknown>>,
  history24: Array<Record<string, unknown>> = [],
  autosens: { ratio: number } | undefined,
  currentIOBOnly: boolean,
): IobData {
  const now = toTimestamp(clock);
  const mapHistory = (entry: Record<string, unknown>) => ({
    kind: String(entry._type ?? entry.eventType ?? ""),
    timestamp: toTimestamp((entry.timestamp ?? entry.started_at ?? entry.date) as Date | string | number | undefined),
    createdAt: toTimestamp((entry.created_at ?? entry.started_at ?? entry.date) as Date | string | number | undefined),
    amount: Number(entry.amount ?? entry.insulin ?? 0),
    rate: Number(entry.rate ?? entry.absolute ?? 0),
    duration: Number(entry.duration ?? entry["duration (min)"] ?? 0),
    temp: String(entry.temp ?? "absolute"),
  });

  const input = {
    now,
    currentIOBOnly,
    predictionMinutes: 240,
    profile: {
      dia: profile.dia,
      insulinModel: profile.curve,
      useCustomPeakTime: profile.useCustomPeakTime,
      insulinPeakTime: profile.insulinPeakTime,
      basalprofile: profile.basalprofile,
      timezoneOffsetMinutes: new Date(now).getTimezoneOffset() * -1,
      targetBg: profile.target_bg ?? 100,
      outUnits: profile.out_units ?? "mg/dL",
    },
    history: history.map(mapHistory),
    history24: history24.map(mapHistory),
    pumpFakingTempsByExtendedBoluses: false,
    bolusSnoozeDivisor: 2,
    includeZeroTemp: true,
    useAutosens: Boolean(autosens),
    autosensRatio: autosens?.ratio ?? 1,
    exerciseMode: Boolean((profile as Record<string, unknown>).exercise_mode),
    halfBasalExerciseTarget: Number((profile as Record<string, unknown>).half_basal_exercise_target ?? 160),
    isTempTarget: Boolean((profile as Record<string, unknown>).temptargetSet),
  };

  return engine.calculateIobFromHistory(input).map(mapIobValue);
}
