import type { AutoISFProfile, GlucoseStatus, CurrentTemp, IobData, AutoSensData, MealData, DetermineBasalResult, DetermineBasalData } from "../types";
import { computeDetermineBasal as computeKmpDetermineBasal } from "../kmp/calcEngine";
import { convertBgToDisplayUnits } from '../units';

export function convert_bg(value:number, profile:AutoISFProfile)
{
    return convertBgToDisplayUnits(value, profile.out_units) ?? value;
}

export function determineBasalUseProfileUnits(determineBasalData: DetermineBasalData): DetermineBasalResult {
  let result = determineBasal(determineBasalData);
  result.bg = convert_bg(result.bg,determineBasalData.profile);
  result.eventualBG = convert_bg(result.eventualBG,determineBasalData.profile);
  result.targetBG = convert_bg(result.targetBG,determineBasalData.profile);
  if (result.predBGs){
  result.predBGs.IOB = result.predBGs?.IOB?.map(value => convert_bg(value,determineBasalData.profile));
  result.predBGs.ZT = result.predBGs?.ZT?.map(value => convert_bg(value,determineBasalData.profile));
  result.predBGs.UAM = result.predBGs?.UAM?.map(value => convert_bg(value,determineBasalData.profile));
  }
  
  
  return result;
}

export function determineBasal(determineBasalData: DetermineBasalData): DetermineBasalResult {
  return computeKmpDetermineBasal(determineBasalData) as DetermineBasalResult;
}
