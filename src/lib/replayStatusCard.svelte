<script lang="ts">
    import { importState } from "$lib/importState";
    import { replayValidationSummary } from "$lib/mainState";
    import type {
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

    const hasVisibleState = $derived($importState.kind !== "idle");
    const hasReport = $derived($replayValidationSummary !== undefined);
    const statusTone = $derived.by(() => {
        if ($importState.kind === "failure") return "failure";
        if ($importState.kind === "downgraded") return "downgraded";
        if ($importState.kind === "loading") return "loading";
        return "success";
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
