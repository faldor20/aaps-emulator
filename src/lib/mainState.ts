import type {
    BolusData,
    DetermineBasalData,
    EmulationResult,
    ImportedAnalysisSource,
    InsulinConfig,
    OverrideProfile,
    ParsedAnalysisLog,
    ReplayValidationReport,
} from "./types";
import { atom, computed, type ReadableAtom } from "nanostores";
import { runReplayEmulation } from './replay/branch';
import { buildReplayValidationReport } from './replay/validation';
import { isMmolUnits } from './units';

export const importedLog = atom<boolean>(false);
/** User-overridden BG Y-axis max (mg/dL). null = auto (130% of data max). */
export const bgDisplayMax = atom<number | null>(null);
export const profileOverrideConfig = atom<OverrideProfile | undefined>(undefined);
export const overriddenStep = atom<DetermineBasalData | undefined>(undefined);
export const steps = atom<DetermineBasalData[]>([]);
export const bolusData = atom<BolusData[]>([]);
export const parsedLog = atom<ParsedAnalysisLog | undefined>(undefined);
export const originalLogContent = atom<string | undefined>(undefined);
export const importedSources = atom<ImportedAnalysisSource[]>([]);
export const is_mg_dl = atom(true);
export const insulinConfig = atom<InsulinConfig>({
    dia:9,
    peak:55,
    curve:"ultra-rapid",
    useCustomPeakTime:false,
    insulinPeakTime:55
});

import type { PredictionComparison } from './charting/prediction';
export const activePredictionComparison = atom<PredictionComparison | undefined>(undefined);


export const results: ReadableAtom<EmulationResult[]> = computed([parsedLog, overriddenStep, profileOverrideConfig, insulinConfig], (parsedLog, overriddenStep, profileOverrideConfig, selectedInsulinConfig) => {
    if (!parsedLog) {
        return [];
    }

    const defaultReplayStartTime = parsedLog.replayRuntime.mode === 'exact_replay_supported'
        ? parsedLog.frames[0]?.input.currentTime
        : undefined;
    const overrideStartTime = overriddenStep?.currentTime ?? defaultReplayStartTime;
    const effectiveOverrideProfile = profileOverrideConfig ?? {};

    return runReplayEmulation(parsedLog, selectedInsulinConfig, overrideStartTime, effectiveOverrideProfile);
});

export const replayValidationSummary: ReadableAtom<ReplayValidationReport | undefined> = computed(
    [parsedLog, results],
    (parsedLog, resultRows) => {
        if (!parsedLog) {
            return undefined;
        }

        return buildReplayValidationReport(parsedLog, resultRows);
    },
);




export function initializeAapsState(log: ParsedAnalysisLog, insulinConf: InsulinConfig, rawContent?: string) {
    importedLog.set(true);
    parsedLog.set(log);
    originalLogContent.set(rawContent);
    importedSources.set(log.importedSources ?? []);
    steps.set(log.steps);
    bolusData.set(log.bolusData);
    overriddenStep.set(undefined);
    profileOverrideConfig.set(undefined);
    is_mg_dl.set(!isMmolUnits(log.steps[0]?.profile.out_units));
    insulinConfig.set(insulinConf);
}
