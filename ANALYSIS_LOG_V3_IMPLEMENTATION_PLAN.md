# analysis.log v3 Implementation Plan

Status: proposed emulator-side execution plan

**v1 and v2 are fully replaced by v3. There is no backwards compatibility. All v1 and v2 code, parsers, runtime paths, and types will be deleted as part of this migration. Do not preserve any v1/v2 path.**

This plan describes how to implement `analysis.log` v3 support in this repo while AndroidAPS adds the writer side in parallel.

The target end state is:

- v3 logs import directly with source-aware provenance
- multiple physical log files can be concatenated safely
- the earliest seed is used as the bootstrap seed for a continuous stitched stream when continuity holds
- later seeds are treated as checkpoint/continuity diagnostics by default
- continuity failures are represented explicitly as logical range boundaries or validation-only ranges
- replay consumes explicit post-seed domain events instead of inferring history from `aps.determine_basal.result`
- unchanged replay stays exact when the v3 log is complete and coverage is sufficient

## Scope

This plan covers emulator-side work only.

It assumes AndroidAPS will implement the writer defined in `ANALYSIS_LOG_V3_SPEC.md` in parallel.

## Key Decisions

- Delete all v1 and v2 parser, runtime, and type code — no compatibility shims.
- Replace the v2 importer wholesale with a v3 parser/runtime path.
- Treat concatenated physical files as one logical stream by default.
- Use the earliest seed as bootstrap for stitched replay.
- Treat later seeds as continuity checkpoints unless continuity checks fail.
- Split continuity handling into:
  - early import-time continuity checks
  - later semantic checkpoint validation once the runtime can represent the needed state
- Add an explicit logical segment / supported-range model early.
- Preserve source-file boundaries and provenance through import persistence and reload.
- Use schema-specific types and runtime contracts, with shared normalization helpers where appropriate.
- Use reducer/state-applicator abstractions for lifecycle handling to avoid duplicated event-family logic.
- Keep `aps.determine_basal` validation-only.
- Treat actual top-level events as authoritative replay history.
- Treat `pump.enact` as required for exact-support gating when the spec says it is required, even if it first lands as diagnostic-only runtime data.

## External Contract With AndroidAPS

Before emulator implementation starts in earnest, align with AndroidAPS on these deliverables:

- stable v3 event names and payloads
- stable lifecycle values per event family
- stable entity identity fields
- stable coverage semantics for exact replay
- sample logs for each required scenario
- whether AndroidAPS writes per-file provenance metadata
- whether AndroidAPS can emit explicit `sourceFileId` or only implicit file ordering

Required AndroidAPS sample fixtures:

- one continuous single-file v3 log
- one continuous multi-file rollover log with no real gap
- one concatenated log with a real gap / restart
- one contradictory overlap / duplicate conflict example
- temp basal enactment success / modify / fail examples
- extended bolus start / early cancel / invalidate examples
- carbs add / update / invalidate examples
- temp target start / cancel / invalidate examples
- profile switch + effective profile switch examples
- running mode transitions including suspend/disconnect/resume

## Current Code Constraints

The current runtime is strongly v2-shaped:

- `src/lib/readaapslog.ts` merges repeated seeds and only understands bolus/temp-basal top-level events
- `src/routes/+page.svelte` concatenates file text with `logs.join('\n')`
- persisted saved logs flatten imported content instead of preserving source boundaries
- `src/lib/types.ts` only models replay history as bolus + temp basal
- `src/lib/replay/runtimeContract.ts` assumes exactly one usable merged seed and one flat top-level loop-dosing stream
- `src/lib/replay/timeline.ts` only builds loop-controlled dosing entries and currently uses inefficient slice/filter access patterns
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
  - exact replay coverage requirements
  - pump enact correlation fields
- Add a short appendix to `ANALYSIS_LOG_V3_SPEC.md` if needed with:
  - lifecycle value table per event family
  - entity identity rules
  - continuity warning thresholds to tune later
  - explicit continuity failure behavior
- Define a strict exact-support matrix for v3:
  - required seed sections
  - required coverage states
  - required top-level event families
  - whether importer support alone is sufficient or actual stream presence is required
  - how `pump.enact` affects exactness versus validation-only support
- Document one replay-contract exception clearly:
  - spec-level same-timestamp ordering says enacted events precede `aps.determine_basal`
  - runtime preserves the existing post-frame application rule for same-timestamp loop-controlled events that are outcomes of that frame

Suggested output:

- spec freeze note in `ANALYSIS_LOG_V3_SPEC.md`
- one folder of AndroidAPS-provided v3 sample fixtures under `src/lib/fixtures/` or `test-data/`

## Phase 1: Define Source-aware Import, Persistence, And Logical Range Architecture

Goal: make multi-file v3 import representable before parser/runtime work starts.

This phase is foundational and must happen before continuity or runtime work.

### 1.1 Preserve import source boundaries

Current issue:

- `src/routes/+page.svelte` concatenates selected file text into one string
- saved-log persistence stores flattened `rawContent`
- source provenance is lost after import

Implementation:

- add a new import entrypoint such as `src/lib/analysisImport.ts`
- introduce:

```ts
type ImportedAnalysisSource = {
  name: string;
  order: number;
  content: string;
};
```

- update UI import flow to pass structured sources rather than pre-joined text
- update saved-log persistence so imported source boundaries survive reload
- store per-source metadata needed for diagnostics and re-parsing

### 1.2 Define logical segment / supported-range model

Current issue:

- today the repo exposes one global `ParsedAnalysisLog` and one global runtime support verdict
- the spec allows split/validation-only behavior when continuity fails, but there is no data shape for it

Implementation:

- add explicit types for logical replay ranges, for example:

```ts
type ReplaySupportedRange = {
  startTime: number;
  endTime?: number;
  mode: "exact_replay_supported" | "validation_only_unsupported";
  reasons: ReplayRuntimeUnsupportedReason[];
  sourceSpan: ReplayImportSourceRef[];
};

type ReplayLogicalSegment = {
  bootstrapSeed: ReplaySeed;
  checkpointSeeds: ReplaySeedCheckpoint[];
  ranges: ReplaySupportedRange[];
};
```

- decide one concrete runtime policy for continuity failure representation:
  - split into a new logical segment, or
  - keep one segment but mark the later range validation-only
- expose this model in parsed output rather than leaving it implicit

### 1.3 Use a v3-only parsed representation

v1 and v2 types are deleted. There is no discriminated union for old schemas — only a v3 type.

Implementation:

- delete `ParsedAnalysisLogV2` and any v1/v2 type variants
- use a single `ParsedAnalysisLogV3` as the canonical parsed output type
- add schema-specific runtime contract types for v3 only

## Phase 2: Front-load Fixture-driven Import, Ordering, And Continuity Tests

Goal: lock down parser behavior before runtime refactors.

Tests to add first:

- source-aware multi-file import preserves boundaries and provenance
- file order versus timestamp order rules are deterministic
- rollover overlap dedupe works
- overlap conflict detection works
- explicit `continuity.reason` / `hadPriorGap` validation-only behavior works
- earliest-seed stitched import does not zero earlier basal incorrectly
- future temp events do not affect earlier frames

These tests should land before deep runtime changes.

## Phase 3: Introduce v3 Types, Canonical Event Families, And Shared Reducer Abstractions

Goal: represent v3 data cleanly and avoid duplication in lifecycle handling.

Files:

- `src/lib/types.ts`

Add schema v3 record types for:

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

Add explicit provenance:

```ts
type ReplayImportSourceRef = {
  sourceName: string;
  sourceOrder: number;
  line: number;
  ingestOrder: number;
};
```

Refactor canonical event modeling into schema-appropriate unions such as:

- `ReplayCanonicalLoopEvent`
- `ReplayCanonicalFixedEvent`
- `ReplayCanonicalGlucoseEvent`
- `ReplayCanonicalPumpEnactEvent`
- `ReplayCanonicalCheckpointSeed`

Add one reusable abstraction for event-family lifecycle handling, for example:

```ts
type ReplayEventReducer<State, Event> = {
  apply(state: State, event: Event): State;
};
```

Use this shared reducer/state-applicator model for:

- import-time continuity reasoning
- timeline building
- branch replay state application
- checkpoint comparison

Do not stuff non-insulin state into `ReplayHistoryItem`.

Keep insulin history separate from shared non-loop state.

## Phase 4: Replace Parsing With A v3 Schema-specific Normalizer

Goal: delete v2 parsing logic entirely and replace with a clean v3 parser.

Files:

- `src/lib/readaapslog.ts` — **delete**
- replace with:
  - `src/lib/analysis/v3Parser.ts`
  - `src/lib/analysis/normalization.ts`

Implementation:

- keep record-splitting logic reusable
- parse each source file separately so provenance includes source name/order
- normalize records into canonical event objects
- first v3 seed becomes `bootstrapSeed`
- later seeds become `checkpointSeeds`
- do not merge later seeds into the bootstrap seed
- preserve raw source provenance and schema version on each canonical event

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
- `logicalSegments[]` or `supportedRanges[]`

## Phase 5: Add Early Import-time Continuity Checks

Goal: make earliest-seed stitching safe and explicit before runtime semantic comparison exists.

Files:

- new `src/lib/replay/continuity.ts`
- `src/lib/readaapslog.ts`

This phase must only depend on data available from import/provenance, not on rich runtime state that is introduced later.

Checks to implement now:

- source order validation
- file-order versus timestamp-order diagnostics
- frame gap thresholds
- glucose-sample gap thresholds
- treatment-activity gap thresholds
- explicit checkpoint metadata:
  - `continuity.reason`
  - `hadPriorGap`
- overlap/dedupe conflicts
- ambiguous contradictory ordering after dedupe

Add diagnostics/warning codes, for example:

- `continuity_gap_detected`
- `source_order_timestamp_conflict`
- `concatenated_overlap_deduped`
- `concatenated_overlap_conflict`
- `checkpoint_reason_requires_split`

Runtime/range policy:

- if early continuity checks pass, keep one stitched logical stream
- if checks warn but are not fatal, keep exact support possible with warnings
- if checks fail, create a later range boundary or segment boundary explicitly
- never silently continue after a fatal continuity conflict

## Phase 6: Add Indexed Timeline / Cursor Architecture

Goal: avoid `O(frames x events)` behavior before v3 expands event volume.

Files:

- `src/lib/replay/timeline.ts`
- `src/lib/types.ts`

Current issue:

- current timeline access relies on repeated filtering/slicing
- v3 adds many more event families and can easily make this too slow

Implementation:

- introduce indexed/cursor-based traversal for ordered event streams
- pre-sort once, then advance cursors as frames progress
- support separate cursors or indexed views for:
  - loop events
  - fixed non-loop events
  - glucose events
  - pump enact diagnostic events

This phase should land before widening runtime event application.

## Phase 7: Generalize The Runtime Contract To v3 And Tie It To Coverage Semantics

Goal: make runtime replay consume explicit event families with strict exact-support gating.

Files:

- `src/lib/replay/runtimeContract.ts`
- `src/lib/types.ts`

Implementation:

- delete the v2 runtime contract builder entirely
- implement the v3 runtime contract shape as the sole path
- make exact-support checks depend on both:
  - seed `coverage`
  - actual stream presence for mandatory v3 event families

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
  ranges: ReplaySupportedRange[];
  diagnostics: ReplayDiagnostic[];
};
```

Exact replay sufficiency checks for v3 must cover:

- bootstrap seed present
- bootstrap seed includes required seed sections
- required seed coverage states are `complete` when the spec requires them
- required top-level event families are present when the spec requires them
- importer supports every required event family
- no fatal continuity conflict in the active supported range
- event ordering deterministic after dedupe
- required `pump.enact` stream present if spec freeze keeps it mandatory for exact support

New unsupported reason codes likely needed:

- `missing_seed_profile_snapshot`
- `missing_seed_running_mode`
- `missing_seed_extended_bolus`
- `unsupported_v3_event_family`
- `continuity_conflict`
- `missing_required_v3_event_stream`
- `insufficient_v3_coverage`

## Phase 8: Expand Canonical Insulin History And Replay State

Goal: let replay evolve from explicit v3 events.

Files:

- `src/lib/types.ts`
- `src/lib/replayHistory.ts`
- `src/lib/replay/branchRunner.ts`

### 8.1 Extend replay history model

Current issue:

- `ReplayHistoryItem` only supports bolus and temp basal

Implementation:

- extend insulin history to include extended bolus history items
- add helpers for:
  - dedupe key generation
  - timestamp resolution
  - active extended bolus resolution
  - cancellation/invalidation application

Do not overload temp-basal history to represent extended bolus.

### 8.2 Fix current-temp reconstruction bug while refactoring

Current issue:

- `resolveCurrentTempFromHistory()` picks the newest temp in the store without ignoring future temps

Implementation:

- change temp resolution to ignore temp basal entries with `timestamp > now`
- keep regression tests for the earlier zero-basal bug across concatenated files

### 8.3 Expand branch/shared state

`ReplayBranchState` or adjacent shared state should gain explicit sections such as:

- `activeTempTarget`
- `activeRunningMode`
- `activeEffectiveProfile`
- `activeExtendedBolus`
- `carbEntries`
- `glucoseSamples`
- `sharedEventApplications`

Keep the branch independence contract:

- loop-controlled history remains branch-local after split
- fixed non-loop imported events remain shared facts applied to both branches

## Phase 9: Expand The Timeline Model And Apply Shared Non-loop Events

Goal: schedule all imported v3 events deterministically and apply them through shared reducers.

Files:

- `src/lib/replay/timeline.ts`
- `src/lib/replay/branchRunner.ts`
- `src/lib/replay/branch.ts`

Implementation:

- replace the current loop-only timeline builder with one that schedules:
  - loop-controlled insulin entries
  - fixed non-loop entries
  - glucose entries
  - optional enactment/diagnostic entries
- preserve the current two-phase loop-dosing application at frame boundaries
- use shared reducer/state-applicator helpers rather than hand-coded per-family lifecycle logic

Runtime ordering contract:

1. fixed non-loop state changes already in force
2. glucose sample events
3. determine-basal frame
4. same-timestamp logged loop-controlled enactments applied after the frame when they are outcomes of that frame

That ordering is an explicit replay-contract exception to the broader spec wording and should be documented as such.

Important behavior changes:

- frame profile baseline should come from active effective profile state, not only `frame.input.profile`
- meal state should evolve from carb events after `T0`
- temp targets and running mode should evolve from event state rather than staying seed-only
- original branch glucose state should be seeded and advanced from explicit glucose events when available

## Phase 10: Add Semantic Checkpoint Validation

Goal: compare replayed state to later checkpoint seeds after the runtime can represent the needed state.

Files:

- `src/lib/replay/continuity.ts`
- `src/lib/replay/runtimeContract.ts`
- `src/lib/replay/branchRunner.ts`

Checkpoint comparisons should cover at minimum:

- active temp basal
- seeded basal profile hash / effective profile signature
- active extended bolus
- active temp target
- running mode
- meal summary if present

Add diagnostics/warning codes, for example:

- `checkpoint_temp_conflict`
- `checkpoint_profile_conflict`
- `checkpoint_running_mode_conflict`
- `checkpoint_extended_bolus_conflict`
- `checkpoint_meal_conflict`

Policy:

- if checkpoint comparisons agree, keep one stitched logical stream
- if they warn but are not fatal, allow exact replay with warnings
- if they show contradictory causal history, mark the later range validation-only or split internally using the explicit range model
- never silently continue after a hard checkpoint conflict

## Phase 11: Add Extended Bolus Support To Replay IOB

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

## Phase 12: Add Pump Enactment Diagnostics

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

## Phase 13: Validation And Regression Tests

Goal: make the v3 path safe to land incrementally.

### 13.1 Parser and import tests

- v3 record decoding for each event family
- lifecycle decoding and identity handling
- concatenated physical files preserve source provenance
- rollover overlap dedupe
- invalidation application ordering
- source-aware saved-log reload behavior

### 13.2 Runtime contract and range tests

- exact replay supported for a complete stitched continuous log
- warning-only continuity checkpoint from file rollover
- validation-only on explicit restart/gap checkpoint
- validation-only on contradictory checkpoint state
- exact support tied to coverage completeness and mandatory stream presence

### 13.3 Timeline/cursor tests

- cursor advancement is deterministic
- same-timestamp fixed event ordering
- same-timestamp glucose ordering
- same-timestamp loop-controlled post-frame ordering
- no `O(frames x events)` fallback behavior in critical paths

### 13.4 Replay-state tests

- temp target changes affect later frames
- effective profile changes affect later frames
- running mode suspend/disconnect affects later dosing behavior
- carb updates affect later meal state
- extended bolus changes affect IOB

### 13.5 Validation/report tests

- recommendation exists but enactment fails
- recommendation modified by pump rounding
- successful enactment with matching treatment event
- successful enactment with missing treatment event warning

### 13.6 Regression tests

- multi-file stitched import does not zero earlier basal incorrectly
- future temp events do not affect earlier frames
- earliest-seed stitched replay remains exact across rollover-only file boundaries

## Suggested Execution Order

Implement in this order to keep risk controlled:

1. freeze v3 contract and exact-support matrix
2. add source-aware import/persistence model and logical range architecture
3. front-load import/order/continuity fixture tests
4. add v3 types, canonical event families, and shared reducer abstractions
5. split parser into schema-specific normalizers
6. add early import-time continuity diagnostics
7. add indexed timeline / cursor architecture
8. generalize runtime contract for v3 and tie gating to coverage + stream presence
9. fix future-temp bug in current-temp resolution
10. expand replay state and insulin history
11. widen timeline and apply shared non-loop events
12. add semantic checkpoint validation
13. add extended bolus replay history and Kotlin calc-engine support
14. add pump enactment diagnostics
15. finish validation/regression suite and migrate fixtures

## Rollout Strategy

Recommended rollout:

- delete all v1 and v2 code (parser, runtime contract, types, persistence) before or alongside landing v3
- do not keep v1/v2 as fallback paths at any point
- land v3 import/persistence/diagnostics before enabling v3 runtime replay by default
- gate v3 runtime support behind strict exact sufficiency checks
- once AndroidAPS fixtures are stable, add parity fixtures to CI

## Definition Of Done

The emulator-side v3 work is done when:

- v3 logs import with source-aware provenance that survives persistence/reload
- concatenated physical files stitch from the earliest seed by default when continuity holds
- logical segment/range boundaries are explicit when continuity fails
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
