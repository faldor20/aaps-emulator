import type {
    BolusData,
    DetermineBasalData,
    EmulationResult,
    ImportedAnalysisSource,
    InsulinConfig,
    OverrideProfile,
    ParsedAnalysisLog,
    ReplayValidationReport,
} from './types';
import { atom, computed, type ReadableAtom } from 'nanostores';

import type { PredictionComparison } from './charting/prediction';
import {
    buildReplayInspectorViewModel,
    createEmptyReplayInspectionSelection,
    toggleReplayInspectionSelection,
    type ReplayInspectionSelection,
    type ReplayInspectionSummaryKey,
    type ReplayInspectorViewModel,
} from './replay/inspectionViewModel';
import { runReplayEmulation } from './replay/branch';
import { buildReplayValidationReport } from './replay/validation';
import { isMmolUnits } from './units';

export const importedLog = atom<boolean>(false);
/** User-overridden BG Y-axis max (mg/dL). null = auto (130% of data max). */
export const bgDisplayMax = atom<number | null>(null);
export const profileOverrideConfig = atom<OverrideProfile | undefined>(
    undefined,
);
export const overriddenStep = atom<DetermineBasalData | undefined>(undefined);
export const steps = atom<DetermineBasalData[]>([]);
export const bolusData = atom<BolusData[]>([]);
export const parsedLog = atom<ParsedAnalysisLog | undefined>(undefined);
export const originalLogContent = atom<string | undefined>(undefined);
export const importedSources = atom<ImportedAnalysisSource[]>([]);
export const is_mg_dl = atom(true);
export const insulinConfig = atom<InsulinConfig>({
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
});

/**
 * PredictionComparison still powers the chart overlays. The replay inspector uses
 * a separate store so first-drift selection does not inherit logged-preferred
 * values from the prediction viewer.
 */
export const activePredictionComparison = atom<
    PredictionComparison | undefined
>(undefined);

export const replayInspectionSelection = atom<ReplayInspectionSelection>(
    createEmptyReplayInspectionSelection(),
);

export const results: ReadableAtom<EmulationResult[]> = computed(
    [parsedLog, overriddenStep, profileOverrideConfig, insulinConfig],
    (
        nextParsedLog,
        nextOverriddenStep,
        nextProfileOverrideConfig,
        selectedInsulinConfig,
    ) => {
        if (!nextParsedLog) {
            return [];
        }

        const defaultReplayStartTime =
            nextParsedLog.replayRuntime.mode === 'exact_replay_supported'
                ? nextParsedLog.frames[0]?.input.currentTime
                : undefined;
        const overrideStartTime =
            nextOverriddenStep?.currentTime ?? defaultReplayStartTime;
        const effectiveOverrideProfile = nextProfileOverrideConfig ?? {};

        return runReplayEmulation(
            nextParsedLog,
            selectedInsulinConfig,
            overrideStartTime,
            effectiveOverrideProfile,
        );
    },
);

export const replayValidationSummary: ReadableAtom<
    ReplayValidationReport | undefined
> = computed([parsedLog, results], (nextParsedLog, resultRows) => {
    if (!nextParsedLog) {
        return undefined;
    }

    return buildReplayValidationReport(nextParsedLog, resultRows);
});

export const replayInspector = atom<ReplayInspectorViewModel>(
    buildReplayInspectorViewModel({
        parsedLog: undefined,
        results: [],
        report: undefined,
        selection: createEmptyReplayInspectionSelection(),
    }),
);

function currentResolvedInspection() {
    const current = replayInspector.get();

    if (current.kind === 'selected') {
        return current.selectedFrame;
    }

    if (current.kind === 'unavailable') {
        return current.preservedFrame;
    }

    return undefined;
}

/**
 * Inspector derivation is kept in one place so invalid timestamps preserve the
 * last good payload consistently across chart clicks, status-card actions, and
 * result refreshes.
 */
function refreshReplayInspector() {
    replayInspector.set(
        buildReplayInspectorViewModel({
            parsedLog: parsedLog.get(),
            results: results.get(),
            report: replayValidationSummary.get(),
            selection: replayInspectionSelection.get(),
            previousResolved: currentResolvedInspection(),
        }),
    );
}

parsedLog.listen(refreshReplayInspector);
results.listen(refreshReplayInspector);
replayValidationSummary.listen(refreshReplayInspector);
replayInspectionSelection.listen(refreshReplayInspector);
refreshReplayInspector();

export function clearReplayInspectionSelection() {
    replayInspectionSelection.set(createEmptyReplayInspectionSelection());
}

export function selectReplayInspectionFromChart(timestamp: number) {
    replayInspectionSelection.set(
        toggleReplayInspectionSelection(replayInspectionSelection.get(), {
            timestamp,
            origin: { source: 'chart' },
        }),
    );
}

export function selectReplayInspectionFromStatusCard(
    key: ReplayInspectionSummaryKey,
    timestamp: number,
) {
    replayInspectionSelection.set(
        toggleReplayInspectionSelection(replayInspectionSelection.get(), {
            timestamp,
            origin: { source: 'status-card', key },
        }),
    );
}

/**
 * Import and reload flows must clear both UI selections. Carrying a selected frame
 * across logs would make the detailed panel look valid while actually pointing at
 * a timestamp from a different replay dataset.
 */
export function resetReplaySelectionState() {
    clearReplayInspectionSelection();
    activePredictionComparison.set(undefined);
}

export function initializeAapsState(
    log: ParsedAnalysisLog,
    insulinConf: InsulinConfig,
    rawContent?: string,
) {
    resetReplaySelectionState();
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
