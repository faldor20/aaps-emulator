# V2 Kotlin Replay Plan

## Goal

Replace the current mixed replay pipeline with a v2-only, Kotlin-backed replay path that uses replay seed data as the sole runtime source of historical insulin state.

This plan intentionally drops v1 replay compatibility and removes runtime dependence on:
- inferred logged-result treatments
- legacy JS IOB/history code
- replay reconstruction from incomplete historical context

The final system should replay v2 logs exactly when the replay seed is complete, and refuse runtime replay when required seed coverage is missing.

## Product Decision

The replay system will support only schema v2 logs for production replay.

Consequences:
- schema v1 replay is not a compatibility target
- approximate replay from inferred logged treatments is not a target behavior
- replay correctness matters more than making partial logs "sort of work"
- the log format may evolve if additional seed fields are needed for exact Kotlin parity

Explicit runtime modes:
- `exact_replay_supported`: replay runs and is expected to match logged outputs within the tolerances defined in this document
- `validation_only_unsupported`: the log may still be parsed and inspected, but runtime replay does not execute because required v2 seed state is incomplete or invalid

There is no runtime `approximate` or `degraded` replay mode in the target architecture.

## End State

### Runtime ownership

TypeScript owns:
- parsing logs
- validating replay seed completeness
- branch orchestration
- applying profile overrides
- result comparison, reporting, charting, and UI state

Kotlin owns:
- determine-basal math
- replay IOB calculation
- temp basal insulin-effect math
- zero-temp branch generation used by determine-basal
- any AAPS replay-history interpretation needed to match AndroidAPS semantics

Legacy JS AAPS code is not used on the runtime replay path.

### Replay behavior

- Replay runs only when a v2 replay seed passes exact replay eligibility checks.
- Original replay uses imported replay seed state plus canonical imported events.
- Emulated replay diverges only because of override settings and engine-emitted replay events.
- Logged determine-basal outputs are validation-only; they never alter replay state.
- If replay seed coverage is incomplete, the system reports `validation_only_unsupported` explicitly instead of synthesizing dosing from logged outputs.

### Validation behavior

- Exact v2 fixtures should reproduce logged BG and IOB within the tolerances defined in this plan.
- No-settings-change emulation should stay aligned with the original replay branch.
- Validation should distinguish:
  - seed coverage problems
  - engine parity problems
  - true emulation divergence caused by override changes

## Current Gaps

1. Replay still mixes old and new architecture.
   - `src/lib/replay/branchRunner.ts` now calls Kotlin-backed replay IOB helpers, but replay semantics are not yet parity-complete.

2. Runtime replay still depends on inferred logged treatments.
   - `src/lib/replay/timeline.ts` still creates `inferred-treatment` entries for approximate replay.

3. Kotlin replay IOB does not yet fully match AndroidAPS behavior for real logs.
   - Current bridge code in `src/lib/kmp/calcEngine.ts` reconstructs replay IOB from canonical events, but real-log IOB parity still fails.

4. The calc-engine replay boundary is still emulator-defined instead of AndroidAPS-defined.
   - We currently adapt canonical history into generic calc-engine inputs instead of modeling the specific AndroidAPS replay semantics that produce exact parity.

## Architectural Direction

### Canonical replay contract

The only accepted runtime replay input should be:
- parsed v2 frames
- replay seed history
- replay seed 24h history context
- replay seed current temp
- replay seed basal profile
- canonical imported events from the log

This contract must be explicit, typed, and validated before replay begins.

Required runtime contract fields for exact replay:
- `schemaVersion === 2`
- `frames[]` with checkpoint timestamps and logged determine-basal outputs for validation
- `replaySeed.history24`
- `replaySeed.history`
- `replaySeed.currentTemp`
- `replaySeed.basalprofile`
- canonical imported treatment events emitted by the parser

Replay runtime contract builder:
- Introduce one central builder in TypeScript, conceptually:
  - `buildReplayRuntimeContract(parsedLog) -> { mode: 'exact_replay_supported', contract } | { mode: 'validation_only_unsupported', reasons }`
- This builder is the only place allowed to decide:
  - whether replay may run
  - which seed fields are mandatory
  - event ordering
  - dedupe and precedence rules
  - unsupported reason codes surfaced to validation/UI

Precedence and dedupe rules for the runtime contract:
- `replaySeed.history24` is authoritative 24h context before the first replay checkpoint.
- `replaySeed.history` is authoritative immediate replay history at the first checkpoint.
- top-level canonical imported events are the authoritative event stream from the log timeline forward.
- canonical imported events that duplicate seed items by canonical dedupe key must be dropped from the runtime event stream and recorded as diagnostics.
- contradictory duplicates between seed state and canonical events make replay unsupported instead of being silently merged.
- runtime event ordering is: canonical treatments before checkpoints at the same timestamp, with deterministic ingest-order tie breaking.

### AndroidAPS parity source

The upstream behavioral source of truth for replay IOB should be AndroidAPS Kotlin logic, not the old JS `history.js` path.

The most relevant AndroidAPS sources are:
- `plugins/main/src/main/kotlin/app/aaps/plugins/main/iob/iobCobCalculator/IobCobCalculatorPlugin.kt`
- `core/objects/src/main/kotlin/app/aaps/core/objects/extensions/TemporaryBasalExtension.kt`
- `core/interfaces/src/main/kotlin/app/aaps/core/interfaces/aps/IobTotal.kt`
- `plugins/aps/src/main/kotlin/app/aaps/plugins/aps/openAPSAutoISF/DetermineBasalAutoISF.kt`

The replay calc-engine should mirror those semantics as directly as practical.

### Schema policy

If current v2 logs do not carry enough state for exact replay, extend the v2 schema instead of reintroducing runtime inference.

Because there are no external users and no backwards-compatibility requirement, schema evolution is preferred over runtime complexity.

## Tolerances and Failure Codes

### Exact replay tolerances

These are the pass/fail tolerances for seeded v2 exact replay:
- BG delta: `<= 1 mg/dL` equivalent display-normalized delta
- eventual BG delta: `<= 1 mg/dL`
- IOB delta: `<= 0.05 U`
- temp rate delta: `<= 0.05 U/hr`
- temp duration delta: `0 minutes`
- bolus units delta: `<= 0.05 U`

Unchanged emulation tolerances:
- emulated-vs-original BG delta: `<= 1 mg/dL`
- emulated-vs-original eventual BG delta: `<= 1 mg/dL`
- emulated-vs-original IOB delta: `<= 0.05 U`
- emulated-vs-original rate/units deltas must remain within the same replay tolerances above

### Unsupported reason codes

At minimum, the runtime contract builder must produce stable reason codes for:
- `unsupported_schema_version`
- `missing_replay_seed`
- `missing_seed_history`
- `missing_seed_history24`
- `missing_seed_current_temp`
- `missing_seed_basalprofile`
- `seed_event_conflict`
- `seed_contract_invalid`

These codes must be machine-checkable in tests and UI/reporting; "fail loudly" means returning stable unsupported codes, not only human-readable strings.

## Required Workstreams

### Workstream 0 - Freeze the v2 replay contract first

Objective:
- Define the exact runtime contract and determine whether the current v2 seed is sufficient before changing engine behavior.

Tasks:
- Audit the AndroidAPS replay inputs and semantics used to produce replay IOB and `iobWithZeroTemp`.
- Compare those inputs with the current v2 replay seed and parser outputs.
- Define the exact runtime contract builder, including dedupe and precedence rules.
- Decide whether the current v2 schema is sufficient or whether AndroidAPS/export changes are required.

Deliverables:
- one explicit runtime contract spec in this repo
- one implementation target for `buildReplayRuntimeContract(parsedLog)`
- explicit decision: `current_v2_seed_sufficient` or `schema_change_required`

Acceptance criteria:
- the repo has a written and implementable replay contract
- the team can answer exactly why a given v2 log is replayable or unsupported
- no Kotlin parity work proceeds against an unfrozen contract

### Workstream 1 - Define strict v2 replay eligibility

Objective:
- Make replay eligibility explicit and deterministic.

Tasks:
- Define the minimum replay seed fields required for exact replay.
- Add a validation pass that classifies logs as:
  - exact replay supported
  - validation only unsupported
- Stop silently running replay when required v2 seed fields are absent.
- Update result/reporting surfaces to distinguish unsupported replay from parse-only diagnostics.

Deliverables:
- explicit replay eligibility rules in TypeScript
- updated fidelity/coverage reporting
- documented v2 seed requirements in a plan/spec doc

Acceptance criteria:
- v2 logs with complete seed are recognized as exact-capable
- logs missing required seed fields do not fall back to inferred dosing
- UI/reporting clearly communicates exact vs validation-only-unsupported state using stable reason codes

Ownership rule:
- eligibility mode and unsupported reason codes must be derived only by `buildReplayRuntimeContract(parsedLog)`
- parser diagnostics, validation, UI, and reporting must consume that result instead of recomputing eligibility independently

### Workstream 1A - Remove schema v1 as a supported replay input

Objective:
- Make the v2-only product decision enforceable in code, tests, and reporting.

Tasks:
- Reject schema v1 for runtime replay in the parser/runtime contract builder.
- Remove v1 replay-specific runtime branches.
- Update or delete v1 replay fixtures/tests that assume replay still runs.
- Ensure any remaining v1 handling is parse-only diagnostics if still needed temporarily.

Deliverables:
- runtime no longer accepts v1 logs for replay
- v1 replay-specific tests/fixtures removed or converted to explicit unsupported assertions

Acceptance criteria:
- runtime replay cannot execute on schema v1 logs
- test coverage reflects the v2-only policy

### Workstream 2 - Remove runtime inferred-treatment replay

Objective:
- Ensure logged determine-basal outputs are validation-only.

Tasks:
- Delete inferred-treatment generation from `src/lib/replay/timeline.ts`.
- Remove branch-runner logic that consumes inferred treatments.
- Remove validation and fidelity assumptions that depend on inferred-treatment counts.
- Update replay tests to reflect v2-only behavior.
- Delete types/state that only exist for inferred-treatment replay.

Deliverables:
- replay timeline containing only canonical treatments and checkpoints
- replay branch state free of inferred-treatment counters/logic
- deletion of `inferred-treatment` and `usedInferredEvents`

Acceptance criteria:
- runtime replay state is built only from imported canonical events and branch-emitted replay history
- logged outputs never change runtime branch insulin state

### Workstream 3 - Add explicit AndroidAPS/exporter dependency work

Objective:
- Treat replay-seed producer changes as a first-class dependency instead of an implicit risk.

Tasks:
- Identify whether AndroidAPS replay seed output must change for exact parity.
- If yes, define the required AndroidAPS-side changes to replay seed production/export.
- Track fixture regeneration and cross-repo validation as explicit deliverables.
- Record which work in this repo is blocked until AndroidAPS exporter changes are available.

Deliverables:
- explicit dependency decision and, if required, a change list for `/home/eli/Code/android/AndroidAPS`
- regenerated fixtures or seed samples when the producer changes

Acceptance criteria:
- this repo does not proceed on hidden assumptions about replay-seed producer behavior
- required AndroidAPS-side work is known before parity implementation begins

### Workstream 4 - Port AndroidAPS temp-basal and zero-temp semantics into the calc-engine

Objective:
- Make replay IOB semantics match AndroidAPS Kotlin for v2 logs.

Tasks:
- Compare current `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/IobEngine.kt` against AndroidAPS temp-basal behavior.
- Port the upstream handling of:
  - temp basal net insulin effect against scheduled basal
  - autosens-aware temp basal effect
  - exercise/temp-target sensitivity handling
  - zero-temp branch construction for future 240 minutes
  - `iobWithZeroTemp` propagation through IOB arrays
- Verify our Kotlin model fields line up with AndroidAPS `IobTotal` semantics.
- Remove bridge-side approximations when the engine can produce the correct values directly.

Deliverables:
- parity-oriented Kotlin IOB engine behavior
- minimized TypeScript/Kotlin replay-Iob glue code

Acceptance criteria:
- replayed IOB for seeded real v2 logs matches logged IOB within tolerance
- determine-basal no longer depends on bridge-synthesized zero-temp patches
- Kotlin is the direct source of `iobWithZeroTemp`

### Workstream 5 - Evolve the v2 replay seed if required

Objective:
- Ensure the v2 log schema contains the exact state required for AndroidAPS parity.

Tasks:
- Compare what AndroidAPS uses for replay IOB against what the current v2 replay seed records.
- Identify whether current seed history is missing any parity-critical information, such as:
  - processed temp-basal windows
  - converted extended-bolus temp-basal state
  - active temp-basal representation at frame time
  - other replay-ready insulin state AndroidAPS derives from persistence
- If needed, extend the v2 replay seed schema.
- Update import logic and replay seed spec accordingly.

Deliverables:
- explicit decision: current v2 seed is sufficient, or schema changes are required
- schema/spec updates if needed

Acceptance criteria:
- replay engine inputs can be fully derived from the v2 replay seed without logged-output inference
- no required replay state is reconstructed from ambiguous heuristics at runtime

### Workstream 6 - Collapse replay onto a single Kotlin boundary

Objective:
- Make `src/lib/kmp/calcEngine.ts` the sole replay math bridge.

Tasks:
- Remove replay runtime imports that route through legacy JS IOB wrappers.
- Keep only one supported replay IOB entry point in TypeScript.
- Ensure determine-basal inputs and replay IOB inputs are built from explicit typed adapters.
- Delete dead runtime branches that were kept for compatibility.

Deliverables:
- one Kotlin replay IOB bridge
- one determine-basal bridge
- fewer duplicate conversion paths

Acceptance criteria:
- replay execution does not invoke legacy JS AAPS algorithm code
- runtime replay insulin math flows through one boundary only

### Workstream 7 - Rebaseline validation and reporting for v2-only replay

Objective:
- Make validation reflect the new architecture and failure modes.

Tasks:
- Update replay validation to assume v2 seeded replay as the mainline path.
- Add or retain reporting for:
  - BG parity
  - IOB parity
  - original-vs-logged drift
  - emulated-vs-original divergence
  - replay unsupported reason codes from the runtime contract builder
- Remove validation concepts that only existed for inferred-treatment replay.
- Narrow or delete runtime-facing fidelity/state types that only existed to represent approximate/degraded runtime replay.

Deliverables:
- validation/reporting aligned with v2-only replay
- reporting surfaces that consume runtime contract builder output instead of re-deriving support state

Acceptance criteria:
- seeded real v2 logs report exact parity or concrete drift against stable tolerances
- unchanged emulation reports no artificial divergence
- unsupported logs fail for explicit reason codes

### Workstream 8 - Add deletion and cleanup pass

Objective:
- Remove obsolete compatibility structures so the final architecture stays simple.

Tasks:
- Delete `inferred-treatment` timeline support.
- Delete `usedInferredEvents` state and related reporting.
- Delete replay runtime references to legacy JS IOB/history wrappers.
- Delete or rewrite v1 replay fixtures/tests.
- Delete approximate replay-only warnings and branches that are no longer meaningful in a v2-only system.

Deliverables:
- smaller replay type surface
- fewer dead branches and compatibility abstractions

Acceptance criteria:
- no dead compatibility structures remain on the runtime replay path
- replay code reflects one supported architecture, not multiple historical ones

## Execution Phases

### Phase 0 - Freeze the replay contract and schema dependency

Changes:
- define `buildReplayRuntimeContract(parsedLog)` and the exact replay contract rules
- determine whether current v2 seed is sufficient
- identify required AndroidAPS/exporter changes before engine parity work

Success criteria:
- replay contract is frozen
- schema sufficiency decision is explicit
- external dependencies are known

Status:
- Concluded `current_v2_seed_sufficient`; see `REPLAY_SEED_SPEC.md` Schema Sufficiency Decision and `README.md` Runtime Replay Contract.

### Phase 1 - Enforce v2-only replay policy

Changes:
- codify that v1 replay is unsupported
- add strict replay-seed eligibility checks
- remove or quarantine v1-specific replay assumptions
- add stable unsupported reason codes

Success criteria:
- runtime replay only operates on v2-capable logs
- replay reports exact or validation-only-unsupported status explicitly

### Phase 2 - Remove inferred-treatment replay

Changes:
- delete inferred-treatment generation and consumption
- update branch state and tests accordingly

Success criteria:
- logged outputs are validation-only
- runtime replay state comes only from canonical events and branch-emitted events

### Phase 3 - Evolve the v2 replay seed if required

Gate:
- This phase executes immediately after Phase 0 whenever the contract freeze concludes `schema_change_required`.
- If the contract freeze concludes `current_v2_seed_sufficient`, this phase is skipped.

Status:
- Skipped and closed because Phase 0 concluded `current_v2_seed_sufficient` for the frozen runtime contract/spec in `REPLAY_SEED_SPEC.md`.

Changes:
- extend replay seed schema if AndroidAPS parity requires richer state
- update AndroidAPS/exporter output as needed
- regenerate fixtures and update parser/spec/docs

Success criteria:
- parity implementation proceeds only against a frozen and sufficient replay contract

### Phase 4 - Achieve AndroidAPS IOB parity in Kotlin

Changes:
- port missing temp-basal, autosens, and zero-temp semantics from AndroidAPS Kotlin into `kmp/calc-engine`
- remove bridge-side approximations where parity is provided by the engine

Success criteria:
- seeded real v2 logs match logged IOB within tolerance
- determine-basal receives valid `iobWithZeroTemp` directly from the Kotlin engine

### Phase 5 - Rebaseline validation and measure performance

Changes:
- update validation/reporting to exact-v2-only behavior
- measure replay performance on the seeded real log and golden seeded fixtures
- compare against baseline captured before parity changes

Success criteria:
- validation surfaces exact parity and unsupported states clearly
- replay of `test-data/analysis.log` under `pnpm test -- src/lib/replay/validation.test.ts` does not regress by more than 20% compared with the baseline captured before Phase 4 on the same machine
- replay runtime shows no unbounded growth in event/state structures across frames

### Phase 6 - Final cleanup and deletion

Changes:
- remove unused legacy runtime paths
- simplify adapters and validation code

Success criteria:
- replay architecture is Kotlin-first, v2-only, and structurally simple

## File Targets

Primary TypeScript files:
- `src/lib/readaapslog.ts`
- `src/lib/replay/branch.ts`
- `src/lib/replay/branchRunner.ts`
- `src/lib/replay/timeline.ts`
- `src/lib/replay/validation.ts`
- `src/lib/replay/fidelity.ts`
- `src/lib/kmp/calcEngine.ts`
- `src/lib/types.ts`

Primary Kotlin calc-engine files:
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/IobModels.kt`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/IobEngine.kt`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/DetermineBasalModels.kt`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/DetermineBasalAutoISF.kt`
- `kmp/calc-engine/src/jsMain/kotlin/app/aaps/calc/js/Exports.kt`

Upstream AndroidAPS references:
- `/home/eli/Code/android/AndroidAPS/plugins/main/src/main/kotlin/app/aaps/plugins/main/iob/iobCobCalculator/IobCobCalculatorPlugin.kt`
- `/home/eli/Code/android/AndroidAPS/core/objects/src/main/kotlin/app/aaps/core/objects/extensions/TemporaryBasalExtension.kt`
- `/home/eli/Code/android/AndroidAPS/core/interfaces/src/main/kotlin/app/aaps/core/interfaces/aps/IobTotal.kt`
- `/home/eli/Code/android/AndroidAPS/plugins/aps/src/main/kotlin/app/aaps/plugins/aps/openAPSAutoISF/DetermineBasalAutoISF.kt`

## Verification Strategy

### Primary verification

- Seeded real v2 logs are the main parity benchmark.
- The core required checks are:
  - original replay BG matches logged BG within the BG tolerance above
  - original replay eventual BG matches logged eventual BG within tolerance
  - original replay IOB matches logged IOB within the IOB tolerance above
  - original replay rate, duration, and units match logged outputs within tolerance
  - original replay validation frames pass within configured tolerances
  - no-settings-change emulated branch stays aligned with original branch within unchanged-emulation tolerances

### Secondary verification

- Golden seeded fixtures should remain exact.
- logs without valid exact replay seed should produce explicit `validation_only_unsupported` reporting rather than inferred insulin reconstruction.
- Runtime should never hang due to legacy JS replay history processing because that code should no longer be on the replay path.

## Risks and Mitigations

### Risk: current v2 seed is still missing parity-critical state

Mitigation:
- treat schema change as acceptable and preferable
- update the replay seed builder in AndroidAPS and the parser/spec in this repo

### Risk: bridge-level approximations hide remaining Kotlin parity gaps

Mitigation:
- aggressively move parity logic into Kotlin
- keep TypeScript as structural mapping/orchestration only

### Risk: removing inferred treatments exposes weak replay coverage immediately

Mitigation:
- accept this as correct behavior
- convert hidden drift into explicit validation-only-unsupported reporting

### Risk: AndroidAPS parity logic depends on broader persistence-layer concepts

Mitigation:
- identify the minimum replay-ready state those concepts produce
- log that state directly into the v2 replay seed if reproducing the full persistence stack is unnecessary

## Out of Scope

- preserving schema v1 replay behavior
- maintaining legacy JS replay parity for its own sake
- adding compatibility shims that reconstruct missing replay state from logged determine-basal outputs
- optimizing for partial logs over deterministic exact replay

## Definition of Done

The work is complete when all of the following are true:

1. Runtime replay supports only v2 logs with valid replay seed data.
2. Replay never injects inferred treatments from logged determine-basal outputs.
3. Replay insulin math uses Kotlin only.
4. `iobWithZeroTemp` is produced by the Kotlin path and accepted by determine-basal without bridge-side patching.
5. Seeded real v2 logs reproduce logged BG, eventual BG, IOB, rate, duration, and units within tolerance.
6. Unchanged emulation shows no artificial divergence from original replay.
7. Schema v1 cannot execute runtime replay.
8. Legacy JS replay algorithm code is no longer on the runtime replay path.
