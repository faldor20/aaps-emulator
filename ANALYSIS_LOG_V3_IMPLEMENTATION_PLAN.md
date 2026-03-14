# analysis.log v3 Implementation Plan

Status: proposed emulator-side execution plan

This plan describes how to implement `analysis.log` v3 support in this repo while AndroidAPS adds the writer side in parallel.

The target end state is:

- v3 logs can be imported directly
- multiple physical log files can be concatenated
- the earliest seed is used as the bootstrap seed for a continuous stitched stream
- later seeds are treated as checkpoint/continuity diagnostics unless continuity fails
- replay consumes explicit post-seed domain events instead of inferring history from `aps.determine_basal.result`
- unchanged replay stays exact when the v3 log is complete

## Scope

This plan covers emulator-side work only.

It assumes AndroidAPS will implement the v3 writer defined in `ANALYSIS_LOG_V3_SPEC.md` in parallel.

## Key Decisions

- Keep the existing v2 path working while v3 lands.
- Add a dedicated v3 parser/runtime path instead of contorting the v2 importer.
- Treat concatenated physical files as one logical stream by default.
- Use the earliest seed as bootstrap for stitched replay.
- Treat later seeds as continuity checkpoints.
- Split or downgrade only when continuity checks fail.
- Keep `aps.determine_basal` validation-only.
- Treat actual top-level events as authoritative replay history.
- Model mutable event families with lifecycle/mutation semantics.

## External Contract With AndroidAPS

Before emulator implementation starts in earnest, align with AndroidAPS on these deliverables:

- stable v3 event names and payloads
- stable lifecycle values per event family
- stable entity identity fields
- sample logs for each required scenario
- whether AndroidAPS writes per-file provenance metadata
- whether AndroidAPS can emit explicit `sourceFileId` or only implicit file ordering

Required AndroidAPS sample fixtures:

- one continuous single-file v3 log
- one continuous multi-file rollover log with no real gap
- one concatenated log with a real gap / restart
- temp basal enactment success / modify / fail examples
- extended bolus start / early cancel / invalidate examples
- carbs add / update / invalidate examples
- temp target start / cancel / invalidate examples
- profile switch + effective profile switch examples
- running mode transitions including suspend/disconnect/resume

## Current Code Constraints

The current runtime is strongly v2-shaped:

- `src/lib/readaapslog.ts` merges repeated seeds and only understands bolus/temp-basal top-level events
- `src/lib/types.ts` only models replay history as bolus + temp basal
- `src/lib/replay/runtimeContract.ts` assumes exactly one usable merged seed and one flat top-level loop-dosing stream
- `src/lib/replay/timeline.ts` only builds loop-controlled dosing entries
- `src/lib/replay/branchRunner.ts` rebuilds IOB from bolus/temp-basal history only
- `src/lib/replay/branch.ts` assumes fixed non-loop events do not yet participate in runtime replay

Because of that, v3 should be implemented as a structured expansion, not as more ad hoc record handling in the current parser.

## Phase 0: Freeze The Emulator-side v3 Contract

Goal: avoid parser/runtime churn while AndroidAPS is landing the writer.

Tasks:

- Review `ANALYSIS_LOG_V3_SPEC.md` once more and freeze:
  - event names
  - lifecycle field names and values
  - minimum required payload fields
  - continuity metadata semantics
  - pump enact correlation fields
- Add a short appendix to `ANALYSIS_LOG_V3_SPEC.md` if needed with:
  - lifecycle value table per event family
  - entity identity rules
  - continuity warning thresholds to tune later
- Define which v3 fields are hard-required for `exact_replay_supported` versus only warnings.

Suggested output:

- spec freeze note in `ANALYSIS_LOG_V3_SPEC.md`
- one folder of AndroidAPS-provided v3 sample fixtures under `src/lib/fixtures/` or `test-data/`

## Phase 1: Introduce v3 Types And Parser Surface

Goal: represent v3 data cleanly without breaking the v2 code path.

### 1.1 Add new parser entrypoint

Current issue:

- `src/routes/+page.svelte` concatenates file text with `logs.join('\n')`
- `parseLog(log: string)` loses physical file boundaries and source names

Implementation:

- add a new import entrypoint in `src/lib/readaapslog.ts` or a new module such as `src/lib/analysisImport.ts`
- introduce:

```ts
type ImportedAnalysisSource = {
  name: string;
  order: number;
  content: string;
};

parseAnalysisSources(sources: ImportedAnalysisSource[]): ParsedAnalysisLog
```

- keep `parseLog(log: string)` as a compatibility wrapper for tests and single-file imports
- update `src/routes/+page.svelte` to pass the selected files as structured sources rather than pre-flattening text

### 1.2 Expand core types

Files:

- `src/lib/types.ts`

Add:

- schema v3 record types for:
  - `replay.seed`
  - `glucose.sample`
  - `treatment.bolus`
  - `treatment.temp_basal`
  - `treatment.extended_bolus`
  - `treatment.carbs`
  - `treatment.temp_target`
  - `treatment.profile_switch`
  - `treatment.effective_profile_switch`
  - `system.running_mode`
  - `pump.enact`
  - `aps.determine_basal`
- lifecycle/mutation unions per event family
- explicit source provenance:

```ts
type ReplayImportSourceRef = {
  sourceName: string;
  sourceOrder: number;
  line: number;
  ingestOrder: number;
};
```

- v3 seed/checkpoint metadata types
- checkpoint comparison result types
- continuity warning codes and diagnostics

Refactor existing types so `ReplayCanonicalEvent` becomes a wider union, split into:

- `ReplayCanonicalLoopEvent`
- `ReplayCanonicalFixedEvent`
- `ReplayCanonicalGlucoseEvent`
- `ReplayCanonicalPumpEnactEvent`
- `ReplayCanonicalCheckpointSeed`

Add explicit runtime state containers for shared non-loop facts:

- active temp target
- active running mode
- active effective profile snapshot
- active extended bolus
- meal/carb history

### 1.3 Add a v3-specific parsed representation

Avoid forcing v3 data into the v2 `ParsedAnalysisLog` shape too early.

Recommended direction:

```ts
type ParsedAnalysisLog = {
  schemaVersion: number;
  frames: ReplayFrame[];
  diagnostics: ReplayDiagnostic[];
  replaySeed?: ReplaySeed;
  canonicalEvents: ReplayCanonicalEvent[];
  continuityCheckpoints: ReplaySeedCheckpoint[];
  importSources: ReplayImportSourceSummary[];
  fidelitySummary: ReplayFidelity;
  replayRuntime: ReplayRuntimeContractResult;
};
```

Keep the old fields temporarily if needed, but plan to phase out v2-only fields like `bolusData` once consumers move to canonical events.

## Phase 2: Refactor Import Parsing Around Schema-specific Normalizers

Goal: support v2 and v3 cleanly with separate normalization logic.

Files:

- `src/lib/readaapslog.ts`
- optionally split into:
  - `src/lib/analysis/v2Parser.ts`
  - `src/lib/analysis/v3Parser.ts`
  - `src/lib/analysis/normalization.ts`

Implementation:

- keep the record-splitting logic reusable
- parse each source file separately so provenance includes source name/order
- normalize records into canonical v3-oriented event objects
- do not merge later seeds into the bootstrap seed
- store later seeds as `continuityCheckpoints`

V3 parser rules:

- first encountered v3 seed becomes bootstrap seed
- later seeds are checkpoint seeds
- top-level events are normalized into canonical event families
- canonical events preserve:
  - event family
  - lifecycle/mutation
  - stable entity id
  - timestamp
  - source provenance
  - raw schema version

Dedupe rules to implement:

- prefer stable `entityId` when present
- fall back to deterministic structural keys only when identity is absent
- dedupe only across rollover overlap, not across materially distinct updates
- invalidation events must target prior entity ids, not disappear during dedupe

Important parser output:

- `bootstrapSeed`
- `checkpointSeeds[]`
- `frames[]`
- `loopEvents[]`
- `fixedEvents[]`
- `glucoseEvents[]`
- `pumpEnactEvents[]`

## Phase 3: Add Continuity Checking For Concatenated Files

Goal: make earliest-seed stitching safe and explicit.

Files:

- new `src/lib/replay/continuity.ts`
- `src/lib/readaapslog.ts`
- `src/lib/replay/runtimeContract.ts`

Implementation:

- define continuity thresholds for:
  - frame gap
  - glucose sample gap
  - treatment gap
- inspect later checkpoint seeds for explicit gap indicators:
  - `continuity.reason`
  - `hadPriorGap`
- compare replayed state to checkpoint state at checkpoint time

Checkpoint comparisons should cover at minimum:

- active temp basal
- seeded basal profile hash / effective profile signature
- active extended bolus
- active temp target
- running mode
- meal summary if present

Add new diagnostics/warning codes, for example:

- `continuity_gap_detected`
- `checkpoint_temp_conflict`
- `checkpoint_profile_conflict`
- `checkpoint_running_mode_conflict`
- `checkpoint_extended_bolus_conflict`
- `concatenated_overlap_deduped`
- `concatenated_overlap_conflict`

Runtime policy:

- if continuity checks pass, keep one stitched logical stream
- if continuity checks warn but are not fatal, allow exact replay with warnings
- if continuity checks show contradictory causal history, downgrade the later range or split internally
- never silently continue after a hard checkpoint conflict

## Phase 4: Generalize The Runtime Contract To v3

Goal: make runtime replay consume explicit event families instead of one flat dosing stream.

Files:

- `src/lib/replay/runtimeContract.ts`
- `src/lib/types.ts`

Implementation:

- preserve the existing v2 contract builder as a dedicated code path
- add a new v3 runtime contract shape

Suggested contract:

```ts
type ReplayRuntimeContractV3 = {
  schemaVersion: 3;
  frames: ReplayFrame[];
  seed: ReplayRuntimeSeedV3;
  loopEvents: ReplayCanonicalLoopEvent[];
  fixedEvents: ReplayCanonicalFixedEvent[];
  glucoseEvents: ReplayCanonicalGlucoseEvent[];
  pumpEnactEvents: ReplayCanonicalPumpEnactEvent[];
  checkpoints: ReplaySeedCheckpoint[];
  diagnostics: ReplayDiagnostic[];
};
```

Exact replay sufficiency checks for v3:

- bootstrap seed present
- bootstrap seed includes required seed sections
- required top-level event families are supported by the importer
- no fatal continuity conflict
- event ordering deterministic after dedupe

New unsupported reason codes likely needed:

- `missing_seed_profile_snapshot`
- `missing_seed_running_mode`
- `missing_seed_extended_bolus`
- `unsupported_v3_event_family`
- `continuity_conflict`
- `missing_required_v3_event_stream`

## Phase 5: Expand Canonical History And Replay State

Goal: let replay evolve from explicit v3 events.

Files:

- `src/lib/types.ts`
- `src/lib/replayHistory.ts`
- `src/lib/replay/branchRunner.ts`

### 5.1 Extend replay history model

Current issue:

- `ReplayHistoryItem` only supports bolus and temp basal

Implementation:

- extend `ReplayHistoryItem` to include extended bolus history items
- add helpers for:
  - dedupe key generation
  - timestamp resolution
  - active extended bolus resolution
  - cancellation/invalidation application

Do not overload temp basal history to represent extended bolus.

### 5.2 Fix current-temp reconstruction bug while refactoring

Current issue:

- `resolveCurrentTempFromHistory()` picks the newest temp in the store without ignoring future temps

Implementation:

- change temp resolution to ignore temp basal entries with `timestamp > now`
- add regression tests for the earlier zero-basal bug across concatenated files

### 5.3 Expand branch state

`ReplayBranchState` should gain explicit shared-state sections such as:

- `activeTempTarget`
- `activeRunningMode`
- `activeEffectiveProfile`
- `activeExtendedBolus`
- `carbEntries`
- `sharedEventApplications`

Keep the branch independence contract:

- loop-controlled history remains branch-local after split
- fixed non-loop imported events remain shared facts applied to both branches

## Phase 6: Expand The Timeline Model

Goal: schedule all imported v3 events deterministically.

Files:

- `src/lib/replay/timeline.ts`
- `src/lib/types.ts`

Implementation:

- replace the current `loopControlledEntries`-only timeline builder with one that builds:
  - loop-controlled insulin entries
  - fixed non-loop entries
  - glucose entries
  - optional enactment/diagnostic entries

Suggested ordering at the same timestamp:

1. fixed non-loop state changes already in force
2. glucose sample events
3. determine-basal frame
4. same-timestamp logged loop-controlled enactments applied after the frame when they are the outcome of that frame

That preserves the existing split-boundary behavior while allowing non-loop state to affect the frame.

Add timeline entry types for:

- carbs
- temp target changes
- running mode changes
- effective profile changes
- extended bolus changes
- glucose samples

Pump enactment events should not drive insulin history directly, but they should remain in a side timeline for diagnostics and validation.

## Phase 7: Teach The Branch Runner To Apply Fixed Non-loop Events

Goal: make replayed state match AndroidAPS context over time.

Files:

- `src/lib/replay/branchRunner.ts`
- `src/lib/replay/branch.ts`

Implementation:

- add functions to apply fixed events into branch/shared state before a frame:
  - `applyCarbEvent(...)`
  - `applyTempTargetEvent(...)`
  - `applyRunningModeEvent(...)`
  - `applyEffectiveProfileSwitchEvent(...)`
  - `applyExtendedBolusEvent(...)`
  - `applyGlucoseSampleEvent(...)`
- preserve the current two-phase loop-dosing application at frame boundaries
- feed updated state into `deriveBranchStepInput(...)`

Important behavior changes:

- frame profile baseline should come from active effective profile state, not only `frame.input.profile`
- meal state should evolve from carb events after `T0`
- temp targets and running mode should evolve from event state rather than staying seed-only
- original branch glucose state should be seeded and advanced from explicit glucose events when available

## Phase 8: Add Extended Bolus Support To Replay IOB

Goal: align replay insulin math with AndroidAPS behavior.

Files:

- `src/lib/kmp/calcEngine.ts`
- Kotlin calc-engine files under `kmp/calc-engine/`
- `src/lib/replayHistory.ts`
- tests for replay IOB

Current issue:

- replay IOB currently rebuilds from bolus + temp basal only
- AndroidAPS includes extended boluses in IOB, and in some pump modes extended bolus is used to emulate temp basal

Implementation:

- extend the canonical replay IOB API to accept extended bolus history items
- mirror AndroidAPS extended-bolus semantics from `IobCobCalculatorPlugin`
- preserve the distinction between:
  - ordinary extended bolus
  - extended bolus emulating temp basal

This is one of the highest-risk technical areas. Do not fake it in TypeScript if Kotlin parity is required.

## Phase 9: Add Pump Enactment Diagnostics

Goal: show recommendation-versus-actual behavior without making enactment the insulin source of truth.

Files:

- `src/lib/replay/validation.ts`
- `src/lib/types.ts`
- UI/reporting modules that show replay diagnostics

Implementation:

- ingest `pump.enact` into canonical diagnostic events
- correlate enactment with:
  - nearby `aps.determine_basal`
  - emitted treatment events
- surface warnings for:
  - recommendation with no enactment
  - enactment failure
  - enacted values modified from requested values
  - treatment event missing after successful enactment

Pump enactment should remain diagnostic/validation state unless future requirements make it needed for causal runtime branching.

## Phase 10: UI And Import Workflow Changes

Goal: make the new behavior visible and understandable to the user.

Files:

- `src/routes/+page.svelte`
- any import summary / charting state modules

Implementation:

- import multiple files as structured sources, not pre-joined text
- show source file names in diagnostics when continuity issues are found
- show continuity warnings such as:
  - likely file rollover only
  - likely real gap / restart
  - checkpoint conflict at later seed
- offer a clear message when exact replay is downgraded and suggest starting from a later file if needed

Charting:

- plot effective basal from branch state as today
- later add annotations for:
  - temp target changes
  - profile switches
  - running mode changes
  - enactment failures

## Phase 11: Validation And Regression Tests

Goal: make the v3 path safe to land incrementally.

### 11.1 Parser tests

- v3 record decoding for each event family
- lifecycle decoding and identity handling
- concatenated physical files preserve source provenance
- rollover overlap dedupe
- invalidation application ordering

### 11.2 Runtime contract tests

- exact replay supported for a complete stitched continuous log
- warning-only continuity checkpoint from file rollover
- downgrade on explicit restart/gap checkpoint
- downgrade on contradictory checkpoint state

### 11.3 Timeline tests

- same-timestamp fixed event ordering
- same-timestamp glucose ordering
- same-timestamp loop-controlled post-frame ordering

### 11.4 Replay-state tests

- temp target changes affect later frames
- effective profile changes affect later frames
- running mode suspend/disconnect affects later dosing behavior
- carb updates affect later meal state
- extended bolus changes affect IOB

### 11.5 Validation/report tests

- recommendation exists but enactment fails
- recommendation modified by pump rounding
- successful enactment with matching treatment event
- successful enactment with missing treatment event warning

### 11.6 Regression tests

- multi-file stitched import does not zero earlier basal incorrectly
- future temp events do not affect earlier frames
- earliest seed stitched replay remains exact across rollover-only file boundaries

## Suggested Execution Order

Implement in this order to keep risk controlled:

1. freeze v3 contract and collect fixtures
2. add structured multi-file import entrypoint
3. add v3 types and schema-specific parser split
4. add checkpoint/continuity diagnostics
5. generalize runtime contract for v3
6. fix future-temp bug in current-temp resolution
7. expand timeline and branch state for fixed non-loop events
8. add glucose event support
9. add effective profile / running mode / temp target / carbs application
10. add extended bolus replay history and Kotlin calc-engine support
11. add pump enactment diagnostics
12. wire UI continuity/import reporting
13. add full regression suite and migrate fixtures

## Rollout Strategy

Recommended rollout:

- keep v2 runtime path untouched until v3 parser/tests are stable
- land v3 import/diagnostics before enabling v3 runtime replay by default
- gate v3 runtime support behind exact sufficiency checks
- once AndroidAPS fixtures are stable, add parity fixtures to CI

## Definition Of Done

The emulator-side v3 work is done when:

- v3 logs import with source-aware provenance
- concatenated physical files stitch from the earliest seed by default
- later seeds act as continuity checkpoints
- continuity failures are surfaced clearly
- replay consumes explicit top-level v3 events rather than inferred determine-basal outputs
- extended bolus, temp target, running mode, carbs, and effective profile changes all affect runtime replay correctly
- recommendation/enactment mismatches are visible in diagnostics
- unchanged replay passes parity on representative AndroidAPS v3 fixtures

## Follow-up Work Not Required For Initial v3 Landing

- first-class activity event stream
- richer autosens / dynISF transition events
- editing fixed non-loop events counterfactually in the UI
- advanced chart overlays for every event family

Those should remain follow-up work unless AndroidAPS exposes them as required for exact replay.
