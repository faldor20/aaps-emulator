<script lang="ts">
    import { importState } from "$lib/importState";
    import {
        replayInspector,
        replayValidationSummary,
        selectReplayInspectionFromStatusCard,
    } from "$lib/mainState";
    import type {
        ReplayValidationReport,
        ReplayValidationSections,
        ReplayValidationWarning,
    } from "$lib/types";

    type ValidationSections = ReplayValidationSections;

    const orderedSectionKeys: (keyof ValidationSections)[] = [
        "runtimeUnsupported",
        "runtimeNotes",
        "importFidelity",
        "checkpointContinuity",
        "originalParity",
        "emulatedDivergence",
        "pumpEnactment",
    ];

    function formatSectionTitle(key: keyof ValidationSections): string {
        switch (key) {
            case "runtimeUnsupported":
                return "Runtime unsupported";
            case "runtimeNotes":
                return "Runtime notes";
            case "importFidelity":
                return "Import fidelity";
            case "checkpointContinuity":
                return "Checkpoint continuity";
            case "originalParity":
                return "Original parity";
            case "emulatedDivergence":
                return "Emulated divergence";
            case "pumpEnactment":
                return "Pump enactment";
        }
    }

    function parityLabel(parityStatus: string | undefined): string {
        switch (parityStatus) {
            case "runtime_unsupported":
                return "runtime unsupported";
            case "no_logged_results":
                return "no logged results";
            case "exact_parity":
                return "exact parity";
            case "drift_detected":
                return "drift detected";
            default:
                return "unknown";
        }
    }

    function emulationLabel(emulationStatus: string | undefined): string {
        switch (emulationStatus) {
            case "not_run":
                return "not run";
            case "aligned_with_original":
                return "aligned with original";
            case "diverged_from_original":
                return "diverged from original";
            case "stopped_by_override_conflict":
                return "stopped at override conflict";
            default:
                return "unknown";
        }
    }

    function warningEntries(
        sections: ValidationSections | undefined,
    ): Array<[keyof ValidationSections, ReplayValidationWarning[]]> {
        if (!sections) {
            return [];
        }

        return orderedSectionKeys
            .map(
                (key) =>
                    [key, sections[key]] as [
                        keyof ValidationSections,
                        ReplayValidationWarning[],
                    ],
            )
            .filter(([, warnings]) => warnings.length > 0);
    }

    function formatInspectionTime(timeIso: string | undefined): string {
        return timeIso
            ? new Date(timeIso).toLocaleString()
            : "No frame available";
    }

    function inspectionRowTone(status: string): string {
        switch (status) {
            case "drift_detected":
            case "diverged":
            case "stopped":
                return "border-amber-200 bg-amber-50/70";
            case "runtime_unsupported":
            case "not_run":
            case "no_logged_reference":
                return "border-slate-200 bg-slate-50";
            default:
                return "border-emerald-200 bg-emerald-50/70";
        }
    }

    function counterfactualSummaryTone(
        emulationStatus: string | undefined,
    ): string {
        switch (emulationStatus) {
            case "aligned_with_original":
                return "border-emerald-200 bg-emerald-50/70 text-emerald-900";
            case "diverged_from_original":
            case "stopped_by_override_conflict":
                return "border-amber-200 bg-amber-50/70 text-amber-900";
            default:
                return "border-slate-200 bg-slate-50 text-slate-700";
        }
    }

    /**
     * The top-level card needs one honest sentence about the counterfactual run
     * so operators do not have to infer a stop from a missing emulated branch.
     */
    function formatCounterfactualSummary(
        report: ReplayValidationReport,
    ): string {
        switch (report.summary.emulationStatus) {
            case "aligned_with_original":
                return "Counterfactual replay stayed aligned with the original branch for every inspectable frame.";
            case "diverged_from_original":
                return report.inspection.firstEmulatedDivergence.timeIso
                    ? `Counterfactual replay diverged from the original branch. First divergence frame: ${formatInspectionTime(report.inspection.firstEmulatedDivergence.timeIso)}.`
                    : "Counterfactual replay diverged from the original branch.";
            case "stopped_by_override_conflict":
                return (
                    report.summary.counterfactualStop?.message ??
                    "Counterfactual replay stopped at a logged override conflict."
                );
            case "not_run":
                return "Counterfactual emulation did not run for this replay.";
            default:
                return "Counterfactual branch status is unavailable.";
        }
    }

    const hasVisibleState = $derived($importState.kind !== "idle");
    const hasReport = $derived($replayValidationSummary !== undefined);
    const statusTone = $derived.by(() => {
        if ($importState.kind === "failure") return "failure";
        if ($importState.kind === "downgraded") return "downgraded";
        if ($importState.kind === "loading") return "loading";
        return "success";
    });
    const activeStatusCardSelection = $derived.by(() => {
        if (
            $replayInspector.kind !== "selected" &&
            $replayInspector.kind !== "unavailable"
        ) {
            return undefined;
        }

        const origin = $replayInspector.selection.origin;
        if (origin?.source !== "status-card") {
            return undefined;
        }

        return {
            key: origin.key,
            time: $replayInspector.selection.activeTimestamp,
        };
    });
</script>

{#if hasVisibleState || hasReport}
    <section class="space-y-3" aria-live="polite">
        {#if $importState.kind === "loading"}
            <div
                class="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"
            >
                <div class="font-semibold">{$importState.headline}</div>
                <div class="mt-1">{$importState.detail}</div>
            </div>
        {:else if $importState.kind === "failure"}
            <div
                class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
                <div class="font-semibold">{$importState.headline}</div>
                <div class="mt-1">{$importState.detail}</div>
                {#if $importState.details.length > 0}
                    <ul class="mt-3 list-disc space-y-1 pl-5 text-red-800">
                        {#each $importState.details as detail}
                            <li>{detail}</li>
                        {/each}
                    </ul>
                {/if}
                {#if $importState.preservedReplay}
                    <div
                        class="mt-3 rounded-lg border border-red-200 bg-white/70 px-3 py-2 text-xs text-red-800"
                    >
                        The previous replay remains loaded so the current charts
                        stay usable while you recover this import.
                    </div>
                {/if}
            </div>
        {/if}

        {#if $replayValidationSummary}
            <div
                class="rounded-xl border p-4 text-sm shadow-sm {statusTone ===
                'failure'
                    ? 'border-slate-200 bg-white'
                    : statusTone === 'downgraded'
                      ? 'border-amber-200 bg-amber-50/60'
                      : 'border-slate-200 bg-white'}"
            >
                <div
                    class="flex flex-col gap-2 md:flex-row md:items-start md:justify-between"
                >
                    <div>
                        <div class="font-semibold text-slate-900">
                            Replay status
                        </div>
                        {#if $importState.kind !== "idle" && $importState.kind !== "failure" && $importState.kind !== "loading"}
                            <div class="mt-1 text-xs text-slate-500">
                                {$importState.label}
                            </div>
                        {/if}
                    </div>
                    <div
                        class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium {statusTone ===
                        'downgraded'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-700'}"
                    >
                        {$replayValidationSummary.runtime.mode}
                    </div>
                </div>

                <div class="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                    <div
                        class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                        <div
                            class="text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                            Replay fidelity
                        </div>
                        <div class="mt-1 font-medium text-slate-900">
                            {$replayValidationSummary.fidelity.level}
                        </div>
                    </div>
                    <div
                        class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                        <div
                            class="text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                            Original parity
                        </div>
                        <div class="mt-1 font-medium text-slate-900">
                            {parityLabel(
                                $replayValidationSummary.summary.parityStatus,
                            )}
                        </div>
                    </div>
                    <div
                        class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                        <div
                            class="text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                            Emulation
                        </div>
                        <div class="mt-1 font-medium text-slate-900">
                            {emulationLabel(
                                $replayValidationSummary.summary
                                    .emulationStatus,
                            )}
                        </div>
                    </div>
                    <div
                        class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                        <div
                            class="text-xs font-medium uppercase tracking-wide text-slate-500"
                        >
                            Warnings
                        </div>
                        <div class="mt-1 font-medium text-slate-900">
                            {$replayValidationSummary.summary.warnings.length}
                        </div>
                    </div>
                </div>

                <div
                    class="mt-3 grid gap-1 text-xs text-slate-600 md:grid-cols-2"
                >
                    <div>
                        Frames with logged output: {$replayValidationSummary
                            .summary.loggedFrameCount}
                    </div>
                    <div>
                        Original within tolerance: {$replayValidationSummary
                            .summary
                            .originalWithinToleranceCount}/{$replayValidationSummary
                            .summary.loggedFrameCount}
                    </div>
                    <div>
                        Mean eventual BG drift: {$replayValidationSummary.summary.meanAbsEventualBgDelta.toFixed(
                            2,
                        )}
                    </div>
                    <div>
                        Max eventual BG drift: {$replayValidationSummary.summary.maxAbsEventualBgDelta.toFixed(
                            2,
                        )}
                    </div>
                    <div>
                        Emulated divergence frames: {$replayValidationSummary
                            .summary.emulatedDivergenceFrameCount}
                    </div>
                    {#if $replayValidationSummary.missingEventClasses.length > 0}
                        <div>
                            Missing event classes: {$replayValidationSummary.missingEventClasses.join(
                                ", ",
                            )}
                        </div>
                    {/if}
                </div>

                {#if $replayValidationSummary.fidelity.reasons.length > 0}
                    <div
                        class="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                    >
                        {$replayValidationSummary.fidelity.reasons.join("; ")}
                    </div>
                {/if}

                <div
                    class="mt-3 rounded-lg border px-3 py-2 text-xs {counterfactualSummaryTone(
                        $replayValidationSummary.summary.emulationStatus,
                    )}"
                >
                    <div class="font-medium">Counterfactual branch</div>
                    <div class="mt-1">
                        {formatCounterfactualSummary($replayValidationSummary)}
                    </div>
                </div>

                {#if $replayInspector.rows.length > 0}
                    <div
                        class="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                        <div
                            class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
                        >
                            <div>
                                <div
                                    class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                                >
                                    Replay inspection summary
                                </div>
                                <div class="mt-1 text-sm text-slate-700">
                                    Original parity and counterfactual status
                                    rows share one inspector selection.
                                </div>
                            </div>
                            <div
                                class="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white"
                            >
                                {$replayValidationSummary.inspection.support
                                    .label}
                            </div>
                        </div>

                        <div class="mt-3 grid gap-2 lg:grid-cols-2">
                            {#each $replayInspector.rows as row}
                                <div
                                    class="rounded-lg border px-3 py-3 {inspectionRowTone(
                                        row.status,
                                    )} {activeStatusCardSelection?.key ===
                                        row.key &&
                                    activeStatusCardSelection.time === row.time
                                        ? 'ring-2 ring-slate-400'
                                        : ''}"
                                >
                                    <div
                                        class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                                    >
                                        <div class="min-w-0 flex-1">
                                            <div
                                                class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                                            >
                                                {row.label}
                                            </div>
                                            <div
                                                class="mt-1 font-medium text-slate-900"
                                            >
                                                {row.statusLabel}
                                            </div>
                                            <div
                                                class="mt-1 text-xs text-slate-600"
                                            >
                                                {formatInspectionTime(
                                                    row.timeIso,
                                                )}
                                            </div>
                                            <div
                                                class="mt-2 text-xs text-slate-700"
                                            >
                                                {row.summary}
                                            </div>
                                            {#if row.reasonSummary}
                                                <div
                                                    class="mt-2 text-xs text-slate-600"
                                                >
                                                    {row.reasonSummary}
                                                </div>
                                            {/if}
                                        </div>
                                        <div
                                            class="flex shrink-0 flex-col items-start gap-2 sm:items-end"
                                        >
                                            <div
                                                class="rounded-full bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-700"
                                            >
                                                {row.supportLabel}
                                            </div>
                                            {#if row.canInspect && row.time !== undefined}
                                                <button
                                                    class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-400 hover:bg-slate-100"
                                                    onclick={() =>
                                                        selectReplayInspectionFromStatusCard(
                                                            row.key,
                                                            row.time!,
                                                        )}
                                                >
                                                    {row.inspectLabel ??
                                                        "Inspect frame"}
                                                </button>
                                            {/if}
                                        </div>
                                    </div>
                                </div>
                            {/each}
                        </div>
                    </div>
                {/if}

                {#if warningEntries($replayValidationSummary.sections).length > 0}
                    <div class="mt-4 space-y-3">
                        {#each warningEntries($replayValidationSummary.sections) as [sectionKey, sectionWarnings]}
                            <div>
                                <div
                                    class="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500"
                                >
                                    {formatSectionTitle(sectionKey)}
                                </div>
                                <div class="space-y-1">
                                    {#each sectionWarnings as warning}
                                        <div
                                            class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                                        >
                                            <div class="font-medium">
                                                {warning.code}
                                            </div>
                                            <div class="mt-0.5">
                                                {warning.message}
                                            </div>
                                        </div>
                                    {/each}
                                </div>
                            </div>
                        {/each}
                    </div>
                {/if}
            </div>
        {:else if $importState.kind === "success" || $importState.kind === "downgraded"}
            <div
                class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm"
            >
                <div class="font-semibold text-slate-900">
                    {$importState.headline}
                </div>
                <div class="mt-1">{$importState.detail}</div>
                <div
                    class="mt-3 grid gap-2 text-xs text-slate-600 md:grid-cols-3"
                >
                    <div>Runtime mode: {$importState.snapshot.runtimeMode}</div>
                    <div>
                        Parity: {parityLabel(
                            $importState.snapshot.parityStatus,
                        )}
                    </div>
                    <div>
                        Warning sections: {$importState.snapshot.warningSections
                            .length}
                    </div>
                </div>
            </div>
        {/if}
    </section>
{/if}
