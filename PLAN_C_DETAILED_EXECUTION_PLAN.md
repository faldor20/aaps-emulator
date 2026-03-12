# Plan C Replay-Native Forward Simulator Implementation Plan

## Purpose

This document lays out a stage-by-stage implementation plan for completing the Plan C replay-native forward simulator in this repository.

It is based on:

- `PLAN_C_DESIGN.md`
- `PLAN_C_LONG_TERM_ROADMAP.md`
- the current code in:
  - `src/lib/readaapslog.ts`
  - `src/lib/types.ts`
  - `src/lib/replay/branch.ts`
  - `src/lib/replay/glucoseReplay.ts`
  - `src/lib/replayHistory.ts`
  - `src/lib/charting.ts`
  - `src/lib/charting/prediction.ts`
  - `src/lib/mainState.ts`
  - existing Vitest coverage in `src/lib/*.test.ts`

## Current Baseline

The repo already has an initial Plan C foundation:

- replay-aware types in `src/lib/types.ts`
- replay import support in `src/lib/readaapslog.ts`
- a replay engine entrypoint in `src/lib/replay/branch.ts`
- simple glucose replay in `src/lib/replay/glucoseReplay.ts`
- replay history helpers in `src/lib/replayHistory.ts`
- explicit original vs emulated chart series in `src/lib/charting.ts`
- replay fidelity surfaced in `src/lib/mainView.svelte`

The major remaining gap is that the system is still partly snapshot-driven rather than fully replay-native.

## Cross-Stage Architectural Rules

1. **Keep one canonical replay model**
   - Imported logs should normalize into canonical replay frames + canonical replay events.
   - Both original and emulated branches should consume the same replay engine.

2. **Preserve backward compatibility**
   - Schema v1 logs must continue to import and run.
   - Missing data should downgrade fidelity, not crash import.

3. **Prefer explicit replay state over hidden patching**
   - Avoid "copy logged future fields and patch a few values".
   - Make branch state explicit: history, current temp, glucose state, IOB/activity, fidelity, validation.

4. **Make correctness observable**
   - Every new replay behavior should produce diagnostics or testable intermediate outputs.
   - Original-vs-logged comparison should become a first-class validation path.

5. **Avoid per-frame full recomputation where possible**
   - Current replay does repeated full integrations; later stages should move toward incremental state.

6. **Use one canonical classifier for fidelity and coverage**
   - Parser, replay engine, CLI tooling, and UI must not each invent their own fidelity rules.
   - Fidelity must be derived from structured coverage/completeness metadata, not ad hoc free-text checks.

7. **Keep provenance as first-class data**
   - Every imported or inferred replay event should preserve source, normalized timestamp, and enough metadata to explain dedupe/merge decisions later.

8. **Separate enacted events from inferred events**
   - Imported enacted treatments, replay checkpoints, and inferred treatments from logged results must remain distinct data classes.
   - Never silently mix inferred events into exact replay mode.

---

# Stage 1: Richer Schema-V2 Fixtures and Import Handling for Replay Seed History and Temp Basal Events

## Objective

Make schema-v2 imports rich enough to seed replay from realistic pre-window state, especially for:

- replay seed history
- 24h history
- active temp basal state
- basal schedule
- imported temp basal events around and inside the replay window

This stage improves the truthfulness of the starting state before deeper replay work.

## Concrete files/modules to create or modify

### Modify
- `src/lib/types.ts`
- `src/lib/readaapslog.ts`
- `src/lib/readaapslog.test.ts`
- `src/lib/replayHistory.ts`

### Create
- `src/lib/replay/fidelity.ts`

### Create
- `src/lib/fixtures/analysis-log.schema-v2.seeded.jsonl`
- `src/lib/fixtures/analysis-log.schema-v2.temp-basal.jsonl`
- `src/lib/fixtures/analysis-log.schema-v2.partial-seed.jsonl`
- `src/lib/fixtures/analysis-log.schema-v2.overlap.jsonl`

### Optional helper modules
- `src/lib/fixtures/replaySeedFixtures.ts`
- `src/lib/replay/importDiagnostics.ts`

## Specific functionality to implement

1. **Expand schema-v2 replay import support**
   - Accept richer `replay.seed` payloads.
   - Normalize imported `history`, `history24`, `currentTemp`, and `basalprofile`.
   - Support temp basal imports as first-class replay history items, not just ad hoc events.

2. **Improve imported event normalization**
   - Ensure imported bolus and temp basal events are canonicalized consistently.
   - Ensure timestamps are normalized once into a canonical internal representation.
   - Deduplicate identical events when the same event appears in both seed history and top-level event stream.
   - Preserve provenance for each normalized event so later stages can explain merges and validation drift.

3. **Improve fidelity classification**
   - Move from simple "has any seed history" to reasoned classification.
   - Examples:
     - exact: required replay inputs are present and actually consumed by the runtime path
     - approximate: missing history24, partial temp state, unresolved seeded active temp, inferred defaults, or missing event coverage
   - Keep `level: 'exact' | 'approximate'`, but derive it from one shared classifier and structured coverage fields.

4. **Add realistic fixtures**
   - One fully seeded schema-v2 log
   - One partial-seed schema-v2 log
   - One fixture with overlapping temp basals
   - One fixture with in-window temp basal events and pre-window seed state

5. **Prepare for later stages**
   - Preserve enough metadata in parsed logs so Stage 2 can build a canonical event timeline without reparsing raw JSONL.
   - Preserve per-event source, ingest order, normalized time, dedupe status, and parse warnings.
   - Define whether `history` and `history24` may overlap; if overlap is allowed in source data, normalize/dedupe rules must prevent double-counting.
   - Define how seeded `currentTemp` is converted into canonical replay state or, if that cannot be done safely, downgrade fidelity.

## Suggested internal APIs / functions / types

### Types
In `src/lib/types.ts`:

- `type ReplaySeedSource = 'imported-replay-seed' | 'derived-from-log' | 'fixture'`
- `type ReplayCoverageState = 'complete' | 'partial' | 'missing' | 'unknown'`
- `type ReplayImportDiagnostics = { missing: string[]; warnings: string[]; dedupedEvents: number }`
- `type ReplayFidelityCode = 'missing_seed_history' | 'missing_history24' | 'missing_basalprofile' | 'missing_current_temp_anchor' | 'partial_temp_coverage' | 'used_inferred_events' | 'duplicate_events_detected' | 'invalid_timestamp_normalized'`
- extend parsed/log-level metadata with coverage fields for:
  - bolus history
  - temp basal history
  - current temp
  - basal profile
- extend `ReplaySeed` with:
  - `basalprofile?: BasalRate[]`
  - `source?: ReplaySeedSource`
  - required `diagnostics: ReplayImportDiagnostics`

Optional future-proofing:
- `type ReplayEventClass = 'bolus' | 'temp_basal'`
- `type ReplayEventCoverage = Record<ReplayEventClass, 'present' | 'partial' | 'missing'>`

Introduce a canonical internal replay event shape rather than branching on raw `_type` vs `eventType`.

### Functions
In `src/lib/readaapslog.ts`:

- `normalizeReplaySeed(...)`
- `normalizeReplayHistoryItem(...)`
- `normalizeTempBasalRecord(...)`
- `buildImportDiagnostics(...)`

In `src/lib/replay/fidelity.ts`:

- `classifyReplayFidelity(input: ReplayFidelityInput): ReplayFidelity`
- `buildReplayCoverage(input: ParsedAnalysisLog): ReplayCoverageSummary`

In `src/lib/replayHistory.ts`:

- `dedupeReplayHistory(history: ReplayHistoryItem[]): ReplayHistoryItem[]`
- `mergeReplayHistory(seedHistory: ReplayHistoryItem[], importedEvents: ReplayHistoryItem[]): ReplayHistoryItem[]`
- `mergeReplayHistorySorted(...)`
- `canonicalizeSeededCurrentTemp(...)`

## Test strategy

### Unit tests
Add/expand tests in:

- `src/lib/readaapslog.test.ts`
- optionally `src/lib/replayHistory.test.ts`

### Cases
1. schema-v2 fully seeded import parses as exact
2. schema-v2 partial seed parses as approximate with explicit reasons
3. temp basal event normalization preserves rate/duration/timestamp
4. duplicate events across seed + event stream are deduped
5. v1 import still parses and remains approximate
6. basalprofile fallback still works when omitted
7. same treatment duplicated across `history`, `history24`, and top-level events does not double-count
8. seeded `currentTemp` without a safe anchor downgrades fidelity
9. invalid or missing `created_at` downgrades fidelity instead of crashing import
10. conflicting schema versions or multiple `replay.seed` records are rejected or diagnosed deterministically
11. mixed timezone strings normalize consistently
12. equal timestamps preserve stable ingest ordering

### Commands
- `pnpm vitest run src/lib/readaapslog.test.ts`
- `pnpm vitest run src/lib/replayHistory.test.ts`
- `pnpm test`

## Risks / edge cases

- duplicate imported events causing double insulin effect
- missing `created_at` on bolus-like entries
- timezone inconsistencies across concatenated logs
- temp basal overlaps or re-starts near frame boundaries
- partial schema-v2 imports being misclassified as exact
- seed history sorted incorrectly for IOB generation
- seeded active temp with no recoverable start time
- multiple `replay.seed` records in one import
- mixed schema-version records in a concatenated import

## Performance considerations

- Normalize timestamps once during import.
- Store replay history in canonical sorted form once.
- Deduplicate in a single pass after merge.
- Avoid repeatedly converting timestamp strings during replay.
- Avoid full-array resorting after every append; prefer merge of already-normalized sorted data.

## Recommended order of atomic sub-steps

1. Add richer schema-v2 fixtures.
2. Extend `ReplaySeed` / fidelity diagnostics types.
3. Refactor parser normalization into smaller helpers.
4. Introduce canonical event shape + provenance.
5. Add history merge + dedupe support.
6. Introduce shared fidelity/coverage classifier.
7. Wire seeded current temp / basal profile into actual replay state or keep fidelity approximate.
8. Add parser tests for full, partial, overlap, and v1 compatibility.
9. Verify current `runReplayEmulation()` still works unchanged against new parsed output.

---

# Stage 2: Fully Event-Driven Original Branch Replay

## Objective

Make the original branch use the same replay machinery as the emulated branch so branch comparisons are meaningful.

The target outcome is:

- original branch = replayed from canonical imported events
- emulated branch = replayed from the same seed + diverging synthetic decisions
- logged determine-basal outputs become validation targets, not the main source of branch state

## Concrete files/modules to create or modify

### Modify
- `src/lib/replay/branch.ts`
- `src/lib/replay/branch.test.ts`
- `src/lib/replayHistory.ts`
- `src/lib/types.ts`
- `src/lib/mainState.ts`

### Create
- `src/lib/replay/timeline.ts`
- `src/lib/replay/branchRunner.ts`
- `src/lib/replay/branchComparison.ts`

### Optional
- `src/lib/replay/branchRunner.test.ts`
- `src/lib/replay/timeline.test.ts`

## Specific functionality to implement

1. **Build a canonical replay timeline**
   - Combine:
     - seed history
     - imported top-level events
     - determine-basal frames
   - Treat frames as replay checkpoints, not as authoritative future-state snapshots.
   - Define deterministic ordering and tie-breakers for same-timestamp collisions.
   - Preserve distinction between enacted imported treatments and inferred treatments.

2. **Introduce one shared branch runner**
   - Given:
     - prior branch state
     - frame input
     - branch mode (`original` or `emulated`)
     - optional override profile
   - Produce:
     - timeline cursor advancement since the last checkpoint
     - current temp from branch history
     - branch IOB/activity from history
     - determine-basal output
     - synthetic replay events to append
     - validation metadata

3. **Replay the original branch from events**
   - Original branch should derive its temp state and IOB/activity from canonical history, not directly trust `frame.input.iobData`.
   - In exact mode, original branch should use enacted imported treatments only.
   - In approximate mode, inferred treatments from logged results may be used, but they must carry explicit provenance and must not be confused with enacted events.

4. **Keep logged results for validation**
   - Compare replayed original branch result against `frame.loggedResult`.
   - Track deltas like:
     - BG
     - eventualBG
     - rate
     - duration
     - units
     - variable sensitivity if available

5. **Reduce snapshot dependence**
   - Frame-local imported `iobData` should become fallback/reference input, not the primary engine state.
   - Stage 2 should explicitly keep most glucose-state fields frame-sourced; Stage 3 owns causal glucose reconstruction.

## Suggested internal APIs / functions / types

### Types
In `src/lib/types.ts`:

- `type ReplayBranchMode = 'original' | 'emulated'`
- `type ReplayTimelineEntry = { kind: 'treatment' | 'checkpoint' | 'inferred-treatment'; time: number; ingestOrder: number; source: string; dedupeKey?: string; payload: unknown }`
- `type BranchValidationDelta = { bg?: number; eventualBG?: number; rate?: number; duration?: number; units?: number }`
- `type BranchValidation = { matched: boolean; deltas: BranchValidationDelta; reasons: string[] }`
- `type BranchState = { timelineIndex: number; lastProcessedTime?: number; activeTemp?: CurrentTemp; treatmentStore: ReplayHistoryItem[]; validation: BranchValidation[] }`
- extend `EmulationBranch` with optional:
  - `validation?: BranchValidation`

### Functions
In `src/lib/replay/timeline.ts`:

- `buildCanonicalReplayTimeline(parsedLog: ParsedAnalysisLog): ReplayTimeline`
- `getPreOverrideHistory(parsedLog: ParsedAnalysisLog, overrideStartTime?: number): ReplayHistoryItem[]`
- `getTimelineSliceBetween(previousTime: number | undefined, nextTime: number, timeline: ReplayTimelineEntry[]): ReplayTimelineEntry[]`

In `src/lib/replay/branchRunner.ts`:

- `runBranchFrame(input: RunBranchFrameInput): RunBranchFrameOutput`
- `advanceBranchStateToTime(state: BranchState, timeline: ReplayTimelineEntry[], frameTime: number): BranchState`
- `deriveBranchStepInput(frame: ReplayFrame, state: BranchState, mode: ReplayBranchMode, overrideProfile?: OverrideProfile): DetermineBasalData`
- `appendResultEvents(state: BranchState, result: DetermineBasalResult, frameTime: number): BranchState`

In `src/lib/replay/branchComparison.ts`:

- `compareLoggedAndReplayed(logged: LoggedDetermineBasalOutcome | undefined, replayed: DetermineBasalResult): BranchValidation`

Comparisons must be done in normalized raw units with per-field tolerances.

## Test strategy

### Unit tests
- `src/lib/replay/branch.test.ts`
- new `src/lib/replay/timeline.test.ts`
- new `src/lib/replay/branchRunner.test.ts`

### Cases
1. original branch replays without override using canonical event history
2. original branch temp state comes from replay history, not imported `currentTemp`
3. original branch IOB/activity comes from history generation
4. emulated branch and original branch share same runner path before override divergence
5. logged-vs-replayed validation deltas are emitted and stable
6. partial seed logs still run, but validation/fidelity show approximation
7. treatment event and frame checkpoint at the same timestamp resolve deterministically
8. imported event between two determine-basal frames is consumed exactly once
9. duplicate seed/top-level/inferred event does not double-count insulin
10. expired temp resolves to neutral temp state rather than stale logged temp
11. no-override original and emulated shared-runner paths remain identical

### Commands
- `pnpm vitest run src/lib/replay/branch.test.ts`
- `pnpm vitest run src/lib/replay/timeline.test.ts src/lib/replay/branchRunner.test.ts`
- `pnpm test`

## Risks / edge cases

- double counting temp basal events if imported and synthetic events overlap
- ambiguity in whether logged original pump actions should be treated as canonical history or validation only
- differences between Kotlin and JS fallback determine-basal paths creating noisy validation drift
- original branch divergence being caused by missing event classes rather than engine bugs
- frame ordering issues across concatenated logs
- implicit double counting when both enacted and inferred treatments exist
- history vs history24 window drift over long replays

## Performance considerations

- Do not rebuild the full timeline per frame.
- Precompute canonical timeline once in `runReplayEmulation()`.
- Prefer append-only branch history.
- Maintain a branch cursor and cached active temp.
- Original branch replay should be cached and reused unless parsed log or insulin config changes.
- Do not keep a static seed-only `history24`; derive windows from one canonical treatment store over time.

## Recommended order of atomic sub-steps

1. Add canonical timeline builder with deterministic tie-breakers.
2. Extract branch-state and branch-runner logic out of `branch.ts`.
3. Add branch cursor / active temp / canonical treatment store.
4. Migrate original branch to runner-based replay using enacted treatments in exact mode.
5. Keep emulated branch on same runner with override-specific profile changes.
6. Add logged-vs-replayed comparison output with normalized-unit tolerances.
7. Update top-level `runReplayEmulation()` orchestration and cache original replay.
8. Expand tests around symmetry and validation.

---

# Stage 3: Richer Glucose Replay and `glucoseStatus` Reconstruction

## Objective

Replace the current simplified BG replay with a richer branch glucose model so later determine-basal calls are influenced by replayed glucose state instead of copied future logged glucose metadata.

This is the key step from replay-assisted emulation to true forward simulation.

## Concrete files/modules to create or modify

### Modify
- `src/lib/replay/glucoseReplay.ts`
- `src/lib/replay/glucoseReplay.test.ts`
- `src/lib/replay/branch.ts`
- `src/lib/types.ts`
- `src/lib/replay/branch.test.ts`

### Create
- `src/lib/replay/glucoseStatus.ts`
- `src/lib/replay/glucoseHistory.ts`

## Specific functionality to implement

1. **Split glucose replay into explicit layers**
   - insulin/BGI integration
   - replayed BG trajectory state
   - `glucoseStatus` derivation from replayed BG samples
   - explicitly decide whether replay is absolute-forward or differential-anchored.

2. **Track branch glucose history**
   - For each branch, maintain replayed glucose samples by time.
   - Use a rolling window to derive:
     - glucose
     - delta
     - short_avgdelta
     - long_avgdelta
     - bg_acceleration
   - Define all trend fields in normalized internal units and specify behavior for irregular frame spacing.

3. **Reconstruct more downstream glucoseStatus fields**
   - Start with:
     - `glucose`
     - `delta`
     - `short_avgdelta`
     - `long_avgdelta`
     - `bg_acceleration`
   - Then add best-effort handling for:
     - `dura_ISF_minutes`
     - `dura_ISF_average`
   - Keep parabola-fit fields conservative if the repo lacks enough information for faithful reconstruction.
   - Explicitly mark replay approximate when materially important glucose-status fields are synthesized or suppressed.

4. **Feed replayed glucoseStatus into later branch frames**
   - Later emulated frames should stop inheriting logged future glucose deltas when replay state exists.
   - The no-divergence case should still reproduce the original branch closely.
   - Both original and emulated branches must use the same glucose-history/status derivation pipeline.

5. **Make glucose replay incremental**
   - Avoid recomputing `integrateBgReplay(bgReplayInputs)` from scratch on every frame.
   - Seed glucose history explicitly at replay/override start and define warm-up behavior when the history window is underfilled.

## Suggested internal APIs / functions / types

### Types
In `src/lib/types.ts`:

- `type GlucoseSample = { time: number; bg: number }`
- `type BranchGlucoseReplayMode = 'absolute-forward' | 'differential-anchored'`
- `type BranchGlucoseState = { samples: GlucoseSample[]; latest?: BgReplayPoint; mode: BranchGlucoseReplayMode; seeded: boolean }`
- `type GlucoseStatusDerivation = { glucoseStatus: GlucoseStatus; reasons: string[] }`

### Functions
In `src/lib/replay/glucoseReplay.ts`:

- `advanceBgReplay(state: BranchGlucoseState, step: BgReplayStep): BranchGlucoseState`
- `calculateBgi(activity: number, sensitivity: number): number`
- `buildBgReplayStep(...)`
- `seedBranchGlucoseState(...)`

In `src/lib/replay/glucoseStatus.ts`:

- `deriveGlucoseStatusFromSamples(sensorMeta: Pick<GlucoseStatus, 'noise' | 'useFSL1minuteRaw'>, samples: readonly GlucoseSample[], context: { targetBg: number; time: number }): GlucoseStatus`
- `deriveDelta(samples: readonly GlucoseSample[]): number`
- `deriveAcceleration(samples: readonly GlucoseSample[]): number`
- `deriveDuraIsfFields(...)`

In `src/lib/replay/glucoseHistory.ts`:

- `appendGlucoseSample(state: BranchGlucoseState, sample: GlucoseSample, maxAgeMs?: number): BranchGlucoseState`

## Test strategy

### Unit tests
- `src/lib/replay/glucoseReplay.test.ts`
- new `src/lib/replay/glucoseStatus.test.ts`
- expanded `src/lib/replay/branch.test.ts`

### Cases
1. zero activity delta produces zero BG drift
2. persistent activity delta produces cumulative BG divergence
3. replayed glucose status updates deltas/averages/acceleration correctly
4. later emulated determine-basal steps change because replayed glucose differs
5. no-divergence original/emulated path stays aligned within tolerance
6. irregular frame spacing is handled correctly
7. override begins on first frame with underfilled warm-up window
8. replayed `glucoseStatus.date` is always reconstructed from sample time
9. duplicate or out-of-order frame timestamps are handled deterministically
10. mmol/L input path still uses canonical internal BG units correctly

### Commands
- `pnpm vitest run src/lib/replay/glucoseReplay.test.ts`
- `pnpm vitest run src/lib/replay/glucoseStatus.test.ts src/lib/replay/branch.test.ts`
- `pnpm test`

## Risks / edge cases

- overfitting fake glucoseStatus fields that determine-basal relies on less than expected
- under-specified parabola-fit reconstruction
- drift exploding over long windows if integration is unstable
- mixed mg/dL vs mmol assumptions
- sparse or irregular frame intervals making delta derivation noisy
- continuing to anchor on future logged BG while calling the model forward simulation
- assuming non-insulin drivers are identical across branches without saying so

## Performance considerations

- Use rolling windows instead of reprocessing the full glucose series each frame.
- Keep only the history needed for status derivation.
- Avoid repeated array cloning in tight replay loops.
- Preserve numeric timestamps internally; convert to ISO only for chart output.
- Use time-window retention rather than count-based retention.

## Recommended order of atomic sub-steps

1. Decide and document absolute-forward vs differential-anchored replay mode.
2. Split current glucose replay into stateful pieces.
3. Add branch glucose-state type, seeding rules, and warm-up behavior.
4. Implement rolling sample accumulation with time-window retention.
5. Implement `glucoseStatus` derivation from replayed samples using explicit sensor metadata/context only.
6. Feed reconstructed glucoseStatus into both branches.
7. Add multi-frame divergence tests, including stale/future-date and irregular-spacing cases.
8. Tune tolerances and conservative fallbacks for under-specified fields.

---

# Stage 4: Dual Original vs Emulated Prediction Visualization

## Objective

Expose branch differences clearly in the UI by letting users inspect original and emulated prediction families side-by-side.

This stage is mainly presentation and debugging value, built on Stages 2 and 3.

## Concrete files/modules to create or modify

### Modify
- `src/lib/charting.ts`
- `src/lib/charting/prediction.ts`
- `src/lib/charting.test.ts`
- `src/lib/mainView.svelte`

### Create
- `src/lib/charting/prediction.test.ts`

## Specific functionality to implement

1. **Make prediction overlays branch-aware**
   - Current prediction UI effectively uses `results.map(r => r.emulated ?? r.og)`.
   - Replace that with explicit support for both branches.
   - The selection model, not ECharts state, should be the source of truth.

2. **Render paired prediction families**
   - For a selected timestamp, show:
     - original IOB prediction
     - emulated IOB prediction
     - original ZT prediction
     - emulated ZT prediction
     - original UAM prediction
     - emulated UAM prediction
   - Cap visible comparisons to avoid an unreadable chart; default to one active comparison.

3. **Make provenance visually obvious**
   - Original = solid
   - Emulated = dashed
   - Consistent branch colors across BG, eventual BG, IOB, activity, and prediction families

4. **Improve click/selection behavior**
   - Clicking a timestamp should open or toggle a branch comparison overlay, not just one branch’s prediction set.

5. **Improve chart legend and tooltips**
   - Tooltip should show branch-labeled values.
   - Prediction annotations should clarify branch and start time.
   - Keep detailed reason/autoISF comparison details off-chart in a panel or structured tooltip.

## Suggested internal APIs / functions / types

### Types
In `src/lib/charting/prediction.ts`:

- `type PredictionBranch = 'original' | 'emulated'`
- `type BranchPredictionData = { branch: PredictionBranch; iobData: PredictionData[]; ztData: PredictionData[]; uamData: PredictionData[] }`
- `type PredictionComparison = { original?: BranchPredictionData; emulated?: BranchPredictionData; startTime: Date }`

### Functions
- `getBranchPredictionData(results: readonly EmulationResult[], startTime: Date, branch: PredictionBranch): BranchPredictionData | undefined`
- `createBranchPredictionSeries(data: BranchPredictionData): EChartsOption`
- `setPredictionComparison(predictions: Predictions, chart: EChartsType, results: readonly EmulationResult[], startTime: Date): void`
- `updatePredictionComparisons(...)`
- `removePredictionComparison(...)`

Introduce a declarative reconciliation step that builds overlay datasets/series from in-memory selection state and applies them in one batched `setOption` call with explicit `replaceMerge` behavior.

In `src/lib/charting.ts`:

- `resultDataSource(...)` may optionally add fields for branch-specific tooltip use
- `buildBranchSeriesTheme(branch: PredictionBranch, family: 'IOB' | 'ZT' | 'UAM')`

Per-chart instance state should replace module-level shared overlay state, and chart setup should return cleanup hooks.

## Test strategy

### Unit tests
- `src/lib/charting.test.ts`
- new `src/lib/charting/prediction.test.ts`

### Cases
1. branch-aware prediction data selection picks the correct branch
2. original-only rows still render safely before override begins
3. dataset IDs stay unique per branch + timestamp
4. updating results refreshes both branch overlays
5. removing one overlay cleans up all related series/datasets
6. tooltip/legend mapping remains stable
7. selected timestamp disappearing after results refresh is handled gracefully
8. missing UAM or missing emulated branch renders as unavailable, not zero
9. chart remount/unmount cleans up selections and listeners
10. open comparison still reflects replay fidelity level

### Commands
- `pnpm vitest run src/lib/charting.test.ts src/lib/charting/prediction.test.ts`
- `pnpm test`

## Risks / edge cases

- UI clutter from too many visible prediction series
- stale series leaks due to ECharts `replaceMerge` behavior
- timestamps without emulated data before override start
- labels/markpoints overlapping badly on dense charts
- users confusing "observed BG" with "original prediction path"
- cross-instance leakage from shared module-level chart state

## Performance considerations

- Render prediction overlays only for selected timestamps.
- Avoid rebuilding the full main dataset when only prediction overlays change.
- Prefer stable dataset IDs and targeted `setOption` updates.
- Build a timestamp-to-result lookup map once per result refresh.
- Reconcile overlays in one batched update rather than many imperative updates.

## Recommended order of atomic sub-steps

1. Define interaction model: one active comparison by default with explicit replacement behavior.
2. Refactor prediction module around branch-aware data selection and declarative overlay reconciliation.
3. Move overlay state to per-chart instance state and add cleanup.
4. Add unique branch-specific dataset/series IDs.
5. Update click handling to load both branches.
6. Update legend, labels, and tooltip conventions.
7. Add chart tests for overlay lifecycle, missing data, and remount behavior.
8. Add small UI polish in `mainView.svelte` for branch explanation and fidelity context.

---

# Stage 5: Replay Fidelity Validation and Tooling

## Objective

Make replay trust explicit, measurable, and easy to debug.

By this stage the simulator should not only replay better; it should also explain when and why the replay is exact or approximate.

## Concrete files/modules to create or modify

### Modify
- `src/lib/types.ts`
- `src/lib/replay/branch.ts`
- `src/lib/mainView.svelte`

### Create
- `src/lib/replay/fidelity.ts`

### Create
- `src/lib/replay/validation.ts`
- `src/lib/replay/validation.test.ts`
- `scripts/replay-validation-report.mjs`
- `src/lib/fixtures/golden/`
  - `seeded-exact.jsonl`
  - `partial-approximate.jsonl`
  - `multi-step-divergence.jsonl`

## Specific functionality to implement

1. **Add richer replay validation reports**
   - Summarize:
     - fidelity level
     - reasons
     - missing event classes
     - per-frame logged-vs-replayed drift
     - aggregate metrics
   - Validation must explicitly distinguish original replay validation from emulated-branch analysis.

2. **Define "trust" metrics**
   - Example metrics:
     - mean original-vs-logged eventualBG delta
     - max rate/duration mismatch
     - proportion of frames within tolerance
     - first frame of notable drift
   - Define per-field tolerances and a canonical internal unit policy before reporting drift.

3. **Add tooling**
   - A script that reads a saved log fixture and prints a replay validation report.
   - Optional JSON output for future CI use.

4. **Add golden regression fixtures**
   - Ensure exact seeded logs stay exact.
   - Ensure approximate logs stay approximate with known reasons.
   - Ensure branch divergence propagates causally over multiple frames.

5. **Expose validation summary in UI**
   - Keep the existing fidelity badge.
   - Add concise warnings for:
     - missing seed history
     - missing temp-basal history
     - large original-vs-logged drift
   - Store validation summary separately from per-row replay results.

## Suggested internal APIs / functions / types

### Types
In `src/lib/types.ts`:

- `type ReplayFidelityCode = 'missing_seed_history' | 'missing_history24' | 'missing_basalprofile' | 'missing_current_temp_anchor' | 'partial_temp_coverage' | 'used_inferred_events' | 'duplicate_events_detected' | 'invalid_timestamp_normalized'`
- `type ReplayValidationFrame = { time: number; logged?: LoggedDetermineBasalOutcome; original?: EmulationBranch; emulated?: EmulationBranch; loggedVsOriginal?: BranchValidationDelta; emulatedVsOriginal?: BranchValidationDelta }`
- `type ReplayValidationSummary = { withinTolerance: number; totalFrames: number; meanEventualBgDelta: number; maxEventualBgDelta: number; warnings: string[] }`
- `type ReplayValidationReport = { fidelity: ReplayFidelity; frames: ReplayValidationFrame[]; summary: ReplayValidationSummary }`

Free-text messages should be backed by stable machine-readable codes.

### Functions
In `src/lib/replay/validation.ts`:

- `validateOriginalReplayAgainstLogged(results: readonly EmulationResult[], frames: readonly ReplayFrame[]): ReplayValidationReport`
- `summarizeReplayValidation(frames: readonly ReplayValidationFrame[]): ReplayValidationSummary`
- `collectFidelityWarnings(parsedLog: ParsedAnalysisLog, report: ReplayValidationReport): string[]`

In `src/lib/replay/fidelity.ts`:

- `classifyReplayFidelity(...)`
- `buildReplayCoverageSummary(...)`

In `scripts/replay-validation-report.mjs`:

- `loadFixture(path)`
- `runValidation(path)`
- `printValidationReport(report)`

## Test strategy

### Unit tests
- `src/lib/replay/validation.test.ts`
- expanded `src/lib/replay/branch.test.ts`

### Regression tests
- fixture-driven golden tests against `src/lib/fixtures/golden/*`

### Cases
1. seeded exact fixture yields exact fidelity
2. partial seed fixture yields approximate fidelity with stable reasons
3. validation report computes aggregate drift metrics correctly
4. large mismatch surfaces warnings
5. CLI report prints expected sections or JSON shape
6. golden fixtures catch regressions in original replay fidelity
7. frames without `loggedResult` do not count as mismatches
8. mmol/L and mg/dL logs compare in one canonical internal unit
9. incomplete coverage does not classify as exact merely because seed history exists
10. warnings are deduped and do not spam the UI

### Commands
- `pnpm vitest run src/lib/replay/validation.test.ts src/lib/replay/branch.test.ts`
- `node scripts/replay-validation-report.mjs src/lib/fixtures/golden/seeded-exact.jsonl`
- `pnpm test`

## Risks / edge cases

- false confidence from overly loose tolerances
- brittle golden tests if determine-basal internals change
- report noise from unit conversion or rounding
- excessive warning spam in UI
- conflating missing data problems with engine bugs
- validating the wrong branch by using a generic replayed output field

## Performance considerations

- Validation should be optional or cheap in normal UI flow.
- Aggregate metrics should be computed in one pass.
- Detailed per-frame reports can be generated lazily or only in tooling mode.
- Reuse incremental replay state where possible; do not add a second expensive per-frame pass by default.

## Recommended order of atomic sub-steps

1. Define coverage/fidelity code schema and shared classifier.
2. Define original-only validation report schema.
3. Reuse Stage 2 comparison output to populate frame-level deltas.
4. Add aggregate summary generation with explicit tolerances.
5. Add CLI/tooling script.
6. Add golden fixtures and regression tests.
7. Surface concise validation warnings in the UI via a dedicated summary object/store.

---

# Recommended Execution Order Across Stages

## Stage dependency order

1. **Stage 1 first**
   - Better seed data improves everything downstream.

2. **Stage 2 second**
   - Original branch must become replay-native before branch comparisons are fully meaningful.

3. **Stage 3 third**
   - Once branch replay is symmetric, replayed glucose state can become causal for later steps.

4. **Stage 4 fourth**
   - Visualization is most valuable after replay correctness improves.

5. **Stage 5 fifth**
   - Validation and trust tooling should formalize the behavior of the more mature engine.

## Suggested milestone gates

### Gate after Stage 1
- schema-v2 seeded logs import cleanly
- replay fidelity reasons are informative
- canonical seed/event data is available to the engine

### Gate after Stage 2
- original branch uses shared replay runner
- replay-vs-logged comparison exists
- branch symmetry is established

### Gate after Stage 3
- later emulated steps are driven by replayed glucose state
- multi-step divergence is causal and test-covered

### Gate after Stage 4
- original and emulated prediction families are visible together
- click/inspection UX is branch-aware

### Gate after Stage 5
- replay trust is measurable
- regression fixtures exist
- users can see both fidelity level and validation warnings

---

# Highest-Leverage Immediate Next Work

If work starts now, the best immediate sequence is:

1. **Stage 1**
   - richer schema-v2 fixtures
   - parser/seed normalization cleanup
   - fidelity classification improvements

2. **Stage 2**
   - canonical timeline
   - shared branch runner
   - original replay validation against logged results

Those two stages unlock the biggest correctness gain and make all later visualization and validation work more meaningful.
