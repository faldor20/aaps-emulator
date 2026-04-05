import type { AutoISFProfile, GlucoseStatus, CurrentTemp, IobData, AutoSensData, MealData, DetermineBasalResult, DetermineBasalData, PredBGs } from "../types";
import { computeDetermineBasal as computeKmpDetermineBasal } from "../kmp/calcEngine";
import { convertBgToDisplayUnits } from '../units';

type RawPredBGs = {
  IOB?: number[] | null;
  ZT?: number[] | null;
  UAM?: number[] | null;
} | null;

export type RawDetermineBasalResult = Omit<DetermineBasalResult, 'bg' | 'eventualBG' | 'targetBG' | 'insulinReq' | 'sensitivityRatio' | 'variable_sens' | 'predBGs' | 'COB' | 'IOB' | 'units' | 'rate' | 'duration'> & {
  bg?: number | null;
  eventualBG?: number | null;
  targetBG?: number | null;
  insulinReq?: number | null;
  sensitivityRatio?: number | null;
  variable_sens?: number | null;
  predBGs?: RawPredBGs;
  COB?: number | null;
  IOB?: number | null;
  units?: number | null;
  rate?: number | null;
  duration?: number | null;
};

function normalizeOptionalNumber(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function normalizePredBGs(predBGs: RawPredBGs | undefined, profile: AutoISFProfile): PredBGs | undefined {
  if (!predBGs) {
    return undefined;
  }

  const IOB = predBGs.IOB?.map((value) => convert_bg(value, profile));
  const ZT = predBGs.ZT?.map((value) => convert_bg(value, profile));
  const UAM = predBGs.UAM?.map((value) => convert_bg(value, profile));

  if (!IOB || !ZT) {
    return undefined;
  }

  return {
    IOB,
    ZT,
    ...(UAM ? { UAM } : {}),
  };
}

export function convertDetermineBasalResultToProfileUnits(result: RawDetermineBasalResult, profile: AutoISFProfile): DetermineBasalResult {
  const deliverAt = result.deliverAt instanceof Date
    ? result.deliverAt
    : new Date(result.deliverAt as unknown as number);

  return {
    temp: typeof result.temp === 'string' ? result.temp : 'absolute',
    bg: normalizeOptionalNumber(result.bg) !== undefined ? convert_bg(result.bg as number, profile) : undefined,
    tick: typeof result.tick === 'string' ? result.tick : '',
    eventualBG: normalizeOptionalNumber(result.eventualBG) !== undefined ? convert_bg(result.eventualBG as number, profile) : undefined,
    targetBG: normalizeOptionalNumber(result.targetBG) !== undefined ? convert_bg(result.targetBG as number, profile) : undefined,
    insulinReq: normalizeOptionalNumber(result.insulinReq),
    deliverAt: Number.isFinite(deliverAt.getTime()) ? deliverAt : new Date(0),
    sensitivityRatio: normalizeOptionalNumber(result.sensitivityRatio),
    variable_sens: normalizeOptionalNumber(result.variable_sens),
    predBGs: normalizePredBGs(result.predBGs, profile),
    COB: normalizeOptionalNumber(result.COB),
    IOB: normalizeOptionalNumber(result.IOB),
    reason: typeof result.reason === 'string' ? result.reason : '',
    autoISF_msg: typeof result.autoISF_msg === 'string' ? result.autoISF_msg : '',
    units: normalizeOptionalNumber(result.units),
    rate: normalizeOptionalNumber(result.rate),
    duration: normalizeOptionalNumber(result.duration),
  };
}

export function convert_bg(value:number, profile:AutoISFProfile)
{
  return convertBgToDisplayUnits(value, profile.out_units) ?? value;
}

export function determineBasalUseProfileUnits(determineBasalData: DetermineBasalData): DetermineBasalResult {
  return convertDetermineBasalResultToProfileUnits(determineBasal(determineBasalData) as unknown as RawDetermineBasalResult, determineBasalData.profile);
}

export function determineBasal(determineBasalData: DetermineBasalData): DetermineBasalResult {
  return computeKmpDetermineBasal(determineBasalData) as unknown as DetermineBasalResult;
}
