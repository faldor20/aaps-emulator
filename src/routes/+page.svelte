<script lang="ts">
    import {
        createImportedAnalysisSources,
        joinImportedAnalysisSources,
        parseAnalysisImport,
    } from "$lib/analysisImport";
    import {
        ImportFlowError,
        importState,
        setImportFailure,
        setImportLoading,
        setImportOutcome,
    } from "$lib/importState";
    import {
        logDB,
        rehydrateSavedLogContent,
        type LogMetadata,
    } from "$lib/indexdb";
    import {
        importedLog,
        initializeAapsState,
        replayValidationSummary,
    } from "$lib/mainState";
    import MainView from "$lib/mainView.svelte";
    import ReplayStatusCard from "$lib/replayStatusCard.svelte";
    import StartupSettings from "$lib/startupSettings.svelte";
    import { onMount } from "svelte";
    import type {
        ImportedAnalysisSource,
        InsulinConfig,
        ParsedAnalysisLog,
    } from "$lib/types";

    // Local landing-page state stays small on purpose; replay detail lives in the
    // dedicated stores so import failures do not force us to tear down good data.
    let savedLogs: LogMetadata[] = $state([]);
    let insulinConfig = $state<InsulinConfig>({
        dia: 9,
        peak: 55,
        curve: "ultra-rapid",
        useCustomPeakTime: false,
        insulinPeakTime: 55,
    });

    const refreshLogList = async () => {
        savedLogs = (await logDB.getAllLogNames()).toReversed();
    };

    onMount(async () => {
        try {
            await logDB.initialize();
            await refreshLogList();
        } catch (error) {
            setImportFailure(
                "saved_log_reload",
                "local replay cache",
                new ImportFlowError(
                    "saved_log_load_failed",
                    "Local log storage could not be initialized.",
                    [
                        error instanceof Error
                            ? error.message
                            : "Unknown IndexedDB initialization error.",
                    ],
                ),
                false,
            );
        }
    });

    function buildSelectionLabel(files: ArrayLike<File>): string {
        const names = Array.from(files).map((file) => file.name);
        return names.length === 1 ? names[0] : `${names.length} selected files`;
    }

    /**
     * Zip expansion stays isolated so a broken archive becomes a clean import
     * failure instead of leaking partial files into the rest of the pipeline.
     */
    async function extractZipFiles(zipFile: File): Promise<File[]> {
        try {
            const JSZip = (await import("jszip")).default;
            const zip = new JSZip();
            const contents = await zip.loadAsync(zipFile);
            const extractedFiles: File[] = [];

            for (const [filename, entry] of Object.entries(contents.files)) {
                if (entry.dir) {
                    continue;
                }

                const content = await entry.async("blob");
                extractedFiles.push(new File([content], filename));
            }

            return extractedFiles;
        } catch (error) {
            throw new ImportFlowError(
                "zip_extract_failed",
                `Unable to read zip archive ${zipFile.name}.`,
                [
                    error instanceof Error
                        ? error.message
                        : "The zip archive could not be expanded.",
                ],
            );
        }
    }

    async function collectSelectedFiles(fileList: FileList): Promise<File[]> {
        const expandedFiles: File[] = [];

        for (const file of Array.from(fileList)) {
            if (file.name.toLowerCase().endsWith(".zip")) {
                expandedFiles.push(...(await extractZipFiles(file)));
                continue;
            }

            expandedFiles.push(file);
        }

        return expandedFiles;
    }

    /**
     * The import pipeline filters to analysis logs before parsing so malformed
     * selections fail early with a readable reason instead of a parser crash.
     */
    async function prepareImportedLog(fileList: FileList): Promise<{
        name: string;
        parsedData: ParsedAnalysisLog;
        sources: ImportedAnalysisSource[];
        rawContent: string;
    }> {
        const allFiles = await collectSelectedFiles(fileList);
        const analysisFiles = allFiles
            .filter((file) => file.name.toLowerCase().includes("analysis"))
            .toSorted((left, right) => left.name.localeCompare(right.name));

        if (analysisFiles.length === 0) {
            throw new ImportFlowError(
                "missing_analysis_log",
                "No analysis.log files found. Please select analysis.log files or exports containing them.",
                [
                    "The selection did not contain any file whose name includes analysis.",
                ],
            );
        }

        const sources = await createImportedAnalysisSources(analysisFiles);
        const rawContent = joinImportedAnalysisSources(sources);
        const parsedData = parseAnalysisImport(sources);
        const name =
            analysisFiles.length > 1
                ? `${analysisFiles[0].name} - ${analysisFiles[analysisFiles.length - 1].name}`
                : analysisFiles[0].name;

        return { name, parsedData, sources, rawContent };
    }

    function commitLoadedReplay(
        parsedData: ParsedAnalysisLog,
        rawContent?: string,
    ) {
        initializeAapsState(
            parsedData,
            $state.snapshot(insulinConfig),
            rawContent,
        );

        const report = replayValidationSummary.get();
        if (!report) {
            throw new ImportFlowError(
                "parse_failed",
                "Replay validation summary could not be built after loading the log.",
            );
        }

        return report;
    }

    const handleFileSelect = async (event: Event) => {
        const input = event.currentTarget;
        if (!(input instanceof HTMLInputElement)) {
            setImportFailure(
                "file_import",
                "selected files",
                new ImportFlowError(
                    "parse_failed",
                    "The file picker did not return a readable selection.",
                ),
                importedLog.get(),
            );
            return;
        }

        if (!input.files || input.files.length === 0) {
            return;
        }

        const label = buildSelectionLabel(input.files);
        setImportLoading("file_import", label);

        try {
            const prepared = await prepareImportedLog(input.files);
            await logDB.addParsedLog(
                prepared.name,
                JSON.stringify(prepared.parsedData),
                prepared.sources,
            );
            await refreshLogList();

            const report = commitLoadedReplay(
                prepared.parsedData,
                prepared.rawContent,
            );
            setImportOutcome("file_import", prepared.name, report);
        } catch (error) {
            setImportFailure("file_import", label, error, importedLog.get());
        } finally {
            // Clearing the input lets the user retry the same file without having
            // to pick a different one first.
            input.value = "";
        }
    };

    const loadSavedLog = async (name: string) => {
        setImportLoading("saved_log_reload", name);

        try {
            const log = await logDB.getLoadedLog(name);
            const parsedData =
                log.sources.length > 0
                    ? parseAnalysisImport(log.sources)
                    : rehydrateSavedLogContent(log.content);
            const rawContent =
                log.rawContent ??
                (log.sources.length > 0
                    ? joinImportedAnalysisSources(log.sources)
                    : undefined);

            const report = commitLoadedReplay(parsedData, rawContent);
            setImportOutcome("saved_log_reload", name, report);
        } catch (error) {
            setImportFailure(
                "saved_log_reload",
                name,
                error,
                importedLog.get(),
            );
        }
    };

    const keepLatestLogs = async () => {
        await logDB.keepOnlyLatest(5);
        await refreshLogList();
    };
</script>

<div class="flex min-h-screen w-full flex-col items-center bg-slate-50">
    {#if $importedLog}
        <div class="h-full w-full flex-grow p-4 md:p-6">
            <MainView />
        </div>
    {:else}
        <div class="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-12">
            <div class="text-center">
                <h1 class="mb-3 text-3xl font-bold text-slate-800">
                    AAPS Emulator
                </h1>
                <p class="text-lg text-slate-600">
                    Select one or more <code
                        class="rounded bg-slate-200 px-1.5 py-0.5 text-sm text-slate-700"
                        >analysis.log</code
                    > files or exported zips to begin.
                </p>
            </div>

            <div
                class="flex flex-col items-center justify-center gap-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
            >
                <label
                    class="flex w-full max-w-md cursor-pointer flex-col items-center rounded-xl border border-dashed border-blue-500 bg-slate-50 px-4 py-8 uppercase tracking-wide text-blue-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
                >
                    <svg
                        class="mb-2 h-8 w-8"
                        fill="currentColor"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                    >
                        <path
                            d="M16.88 9.1A4 4 0 0 1 16 17H5a5 5 0 0 1-1-9.9V7a3 3 0 0 1 4.52-2.59A4.98 4.98 0 0 1 17 8c0 .38-.04.74-.12 1.1zM11 11h3l-4-4-4 4h3v3h2v-3z"
                        />
                    </svg>
                    <span class="text-base font-semibold leading-normal"
                        >Select Files</span
                    >
                    <input
                        type="file"
                        class="hidden"
                        onchange={handleFileSelect}
                        multiple
                    />
                </label>

                <div class="w-full max-w-sm">
                    <StartupSettings bind:insulinConfig />
                </div>
            </div>

            {#if $importState.kind !== "idle"}
                <ReplayStatusCard />
            {/if}

            {#if savedLogs.length > 0}
                <div
                    class="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                    <div
                        class="mb-4 flex items-center justify-between border-b border-slate-100 pb-4"
                    >
                        <h3 class="text-lg font-semibold text-slate-800">
                            Previously imported logs
                        </h3>
                        <button
                            class="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300"
                            onclick={keepLatestLogs}
                            title="Keep only the 5 most recent logs"
                        >
                            Keep Latest 5
                        </button>
                    </div>
                    <ul class="flex flex-col gap-2">
                        {#each savedLogs as log}
                            <li>
                                <button
                                    class="w-full rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-left text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    onclick={() => loadSavedLog(log.name)}
                                >
                                    <span class="block truncate font-medium"
                                        >{log.name}</span
                                    >
                                </button>
                            </li>
                        {/each}
                    </ul>
                </div>
            {/if}

            <div
                class="rounded-2xl border border-blue-100 bg-blue-50 p-6 text-blue-900"
            >
                <h2 class="mb-4 flex items-center gap-2 text-xl font-bold">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        class="h-5 w-5"
                    >
                        <path
                            fill-rule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
                            clip-rule="evenodd"
                        />
                    </svg>
                    Using the emulator
                </h2>
                <ul class="list-inside list-disc space-y-3 text-blue-800">
                    <li>
                        Select your <code
                            class="rounded bg-blue-100/50 px-1 py-0.5 text-sm"
                            >analysis.log</code
                        > files or log export zips.
                    </li>
                    <li>You'll then see a graph of your data.</li>
                    <li>
                        Click any data point to show the calculation and
                        predictions at that point.
                    </li>
                    <li>
                        Drag the pink line to a point; all points after that
                        will be emulated.
                    </li>
                    <li>
                        Adjust the settings in the box to see how your IOB and
                        SMB would have differed with alternate settings.
                    </li>
                </ul>
                <div
                    class="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800"
                >
                    <strong class="font-semibold text-yellow-900">Note:</strong>
                    The counterfactual branch only continues while the logged profile
                    keeps the same value for every field you changed in the override
                    editor. If any edited setting later changes in the original data,
                    the emulator stops at that frame and marks it as an override
                    conflict instead of guessing how the override should continue.
                </div>
            </div>
        </div>
    {/if}
</div>
