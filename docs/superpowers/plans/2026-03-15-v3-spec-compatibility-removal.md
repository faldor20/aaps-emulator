# V3 Spec Compatibility Removal Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove compatibility-only v3 spec surfaces from the docs and migrate the codebase off the flat replay-seed compatibility adapter while preserving earliest-seed stitched replay semantics and repeated-seed continuity checkpoints.

**Architecture:** Keep the external schema at the nested v3 `replay.seed` shape and keep repeated later `replay.seed` records as the continuity-checkpoint mechanism for concatenated files. Delete flat parsed/runtime seed adapters, compatibility-era reason codes, and old doc wording in phases so parser, runtime, continuity, and tests converge on one v3-only model without breaking valid stitched replay behavior.

**Tech Stack:** Markdown specs, TypeScript, SvelteKit, Vitest, Kotlin calc engine, pnpm, Nix

---

## Chunk 1: Freeze The Doc Contract And Migration Map

### Task 1: Finish Active Documentation Alignment

**Files:**
- Modify: `ANALYSIS_LOG_V3_SPEC.md`
- Modify: `REPLAY_SEED_SPEC.md`
- Modify: `README.md`
- Modify: `REPLAY_BRANCH_CONTRACT_AND_PLAN.md`
- Modify: `ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md`
- Modify: `IMPLEMENTATION_REPORT.md`
- Modify: `docs/superpowers/specs/2026-03-15-v3-spec-compatibility-removal-migration.md`

- [ ] **Step 1: Run the stale-wording audit before editing**

Run:

```bash
nix develop -c rg -n "schemaVersion: 2|replay\.checkpoint|current minimum payload|fuller forward-compatible|Schema sufficiency decision|approximate runtime replay" ANALYSIS_LOG_V3_SPEC.md REPLAY_SEED_SPEC.md README.md REPLAY_BRANCH_CONTRACT_AND_PLAN.md ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md IMPLEMENTATION_REPORT.md
```

Expected: hits appear only in the follow-on docs that still need alignment; the authoritative specs should already be close to clean.

- [ ] **Step 2: Update the migration document before touching code**

Use this structure:

```md
# V3 Spec Compatibility Removal Migration
## Final Contract Decisions
## Removed Compatibility Surfaces
## Surfaces That Must Stay
## Current Code Migration Map
## Recommended Cleanup Order
## Verification Checklist
```

Required content:

- preserve earliest-seed stitching and repeated later `replay.seed` checkpoints
- remove alias fields and duplicate top-level seed mirrors
- classify `replay.checkpoint` as not part of the current v3 runtime/parser contract
- map flat internal seed adapters in `src/lib/types.ts`, `src/lib/readaapslog.ts`, `src/lib/analysis/shared.ts`, `src/lib/analysis/v3Parser.ts`, `src/lib/replay/runtimeContract.ts`, `src/lib/replay/continuity.ts`, `src/lib/replay/sharedState.ts`, `src/lib/replayHistory.ts`, and `src/lib/replay/branchRunner.ts`

- [ ] **Step 3: Align follow-on docs with the cleaned contract**

Make the follow-on docs use the same runtime language as the cleaned specs:

- exact replay support versus validation-only handling
- no schema-level compatibility mirrors
- no `replay.checkpoint` as a current v3 mechanism

- [ ] **Step 4: Re-run the audit and verify only intentional references remain**

Run:

```bash
nix develop -c rg -n "schemaVersion: 2|replay\.checkpoint|current minimum payload|fuller forward-compatible|Schema sufficiency decision|approximate runtime replay" ANALYSIS_LOG_V3_SPEC.md REPLAY_SEED_SPEC.md README.md REPLAY_BRANCH_CONTRACT_AND_PLAN.md ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md IMPLEMENTATION_REPORT.md docs/superpowers/specs/2026-03-15-v3-spec-compatibility-removal-migration.md
```

Expected: no matches, except deliberate historical wording if you decide to leave a clearly historical note in `IMPLEMENTATION_REPORT.md`.

- [ ] **Step 5: Commit the doc freeze**

```bash
git add ANALYSIS_LOG_V3_SPEC.md REPLAY_SEED_SPEC.md README.md REPLAY_BRANCH_CONTRACT_AND_PLAN.md ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md IMPLEMENTATION_REPORT.md docs/superpowers/specs/2026-03-15-v3-spec-compatibility-removal-migration.md
git commit -m "docs: freeze v3-only compatibility cleanup contract"
```

## Chunk 2: Remove The Flat Parsed Seed Adapter

### Task 2: Replace Parsed Flat Seed State With Nested v3 Seed State

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/analysis/shared.ts`
- Modify: `src/lib/readaapslog.ts`
- Modify: `src/lib/analysis/v3Parser.ts`
- Test: `src/lib/readaapslog.test.ts`

- [ ] **Step 1: Write the failing parser tests first**

Add or update tests so they assert these invariants:

```ts
expect(parsed.bootstrapSeed?.source).toBe('seed-a');
expect(parsed.bootstrapSeed?.payload.insulin.currentTemp?.rate).toBe(0.9);
expect(parsed.bootstrapSeed?.payload.profile.basalprofile).toHaveLength(1);
expect(parsed.checkpointSeeds).toHaveLength(1);
expect(parsed.checkpointSeeds[0]?.source).toBe('seed-b');
expect(parsed).not.toHaveProperty('replaySeed');
```

Use the existing repeated-seed regression in `src/lib/readaapslog.test.ts` as the starting point, and keep the semantic continuity regression in `src/lib/readaapslog.test.ts` that currently expects `continuity_conflict` plus `validation_only_unsupported` when a later repeated `replay.seed` disagrees with replayed temp state.

- [ ] **Step 2: Run the parser tests to confirm they fail for the current flat adapter**

Run:

```bash
nix develop -c pnpm exec vitest run src/lib/readaapslog.test.ts
```

Expected: FAIL because `ParsedAnalysisLog` still exposes the compatibility-era flat `replaySeed` adapter.

- [ ] **Step 3: Remove the flat parsed seed types and helper state**

Rewrite the parsed types around `ReplaySeedCheckpoint` rather than `ReplaySeed`:

```ts
export type ParsedAnalysisLog = {
  schemaVersion: 3;
  bootstrapSeed?: ReplaySeedCheckpoint;
  checkpointSeeds: ReplaySeedCheckpoint[];
  checkpointValidations: ReplayCheckpointValidation[];
  // remove replaySeed?: ReplaySeed;
};
```

Replace flat parser-only seed carriers such as `CanonicalReplaySeed` with nested helpers that keep the canonicalized insulin/profile state in v3-shaped sections instead of alias-era top-level fields.

- [ ] **Step 4: Rewrite the parser/normalizer to keep one v3-shaped source of truth**

Implementation rules:

- first `replay.seed` becomes `bootstrapSeed`
- later `replay.seed` records become `checkpointSeeds`
- parser helper functions may canonicalize nested seed state, but they must not emit a second flat compatibility object into `ParsedAnalysisLog`
- keep source provenance and continuity metadata unchanged

- [ ] **Step 5: Run parser tests again**

Run:

```bash
nix develop -c pnpm exec vitest run src/lib/readaapslog.test.ts
```

Expected: PASS for parser/import coverage, with repeated-seed continuity behavior preserved in parsed output. Runtime/continuity tests stay red until Chunk 3 removes `parsedLog.replaySeed` consumers.

- [ ] **Step 6: Commit the parser/type cleanup**

```bash
git add src/lib/types.ts src/lib/analysis/shared.ts src/lib/readaapslog.ts src/lib/analysis/v3Parser.ts src/lib/readaapslog.test.ts
git commit -m "refactor: remove flat replay seed parser adapter"
```

## Chunk 3: Rebuild Runtime And Continuity On Nested Seed Sections

### Task 3: Move Runtime Seed Construction To Nested v3 Sections

**Files:**
- Modify: `src/lib/replay/runtimeContract.ts`
- Modify: `src/lib/replay/continuity.ts`
- Modify: `src/lib/replayHistory.ts`
- Modify: `src/lib/replay/branchRunner.ts`
- Modify: `src/lib/replay/branch.ts`
- Modify: `src/lib/replay/sharedState.ts`
- Modify: `src/lib/replay/perf.ts`
- Test: `src/lib/replay/branchRunner.test.ts`
- Test: `src/lib/replay/branch.test.ts`
- Test: `src/lib/replayHistory.test.ts`
- Test: `src/lib/replay/validation.test.ts`
- Test: `src/lib/replay/perf.test.ts`

- [ ] **Step 1: Write the failing runtime-state tests first**

Add or update tests so they prove runtime code reads nested seed sections directly:

```ts
expect(contract.mode).toBe('exact_replay_supported');
expect(contract.contract.seed.profile.basalprofile.length).toBeGreaterThan(0);
expect(contract.contract.seed.insulin.currentTemp.rate).toBeGreaterThanOrEqual(0);
expect(contract.contract.checkpoints).toEqual(parsed.checkpointSeeds);
```

Make this concrete in two places:

- update `src/lib/replay/validation.test.ts` so the exact-support test asserts the runtime contract exposes nested `seed.insulin.currentTemp` and preserves `contract.checkpoints === parsed.checkpointSeeds`
- update `src/lib/replay/branchRunner.test.ts` so its local `buildSeed` helper constructs the new nested `ReplayRuntimeSeed.insulin` shape instead of flat `history`, `history24`, `currentTemp`, and `basalprofile`
- update `src/lib/replay/perf.test.ts` so the growth guard still passes after `assertBoundedReplayStateGrowth` switches from `contract.seed.history.length` to `contract.seed.insulin.history.length`

Also keep the existing checkpoint-conflict regression in `src/lib/replay/validation.test.ts`, where a later repeated `replay.seed` disagrees with replayed temp state and the later range/reporting becomes validation-only or split.

- [ ] **Step 2: Run the runtime/continuity tests to confirm the current adapter-dependent code fails**

Run:

```bash
nix develop -c pnpm exec vitest run src/lib/replay/branchRunner.test.ts src/lib/replay/branch.test.ts src/lib/replayHistory.test.ts src/lib/replay/validation.test.ts src/lib/replay/perf.test.ts
```

Expected: FAIL while runtime and continuity helpers still depend on the removed flat parsed seed adapter.

- [ ] **Step 3: Replace flat runtime seed construction with nested helpers**

Use one runtime seed shape that is still easy to consume but no longer mirrors old top-level compatibility fields:

```ts
export type ReplayRuntimeSeed = {
  checkpoint: ReplaySeedCheckpoint;
  profile: ReplayProfileSeedV3;
  glucose: ReplayGlucoseSeedV3;
  insulin: {
    history: ReplayHistoryItem[];
    history24: ReplayHistoryItem[];
    currentTemp: CurrentTemp;
    activeExtendedBolus?: ReplayActiveExtendedBolusV3;
  };
  meals: ReplayMealSeedV3;
  tempTargets: ReplayTempTargetSeedV3;
  runningMode: ReplayRunningModeSeedV3;
  source?: ReplaySeedSource;
};
```

Key rule: nested v3 field names such as `history24`, `currentTemp`, and `basalprofile` stay valid inside their v3 sections; only the flat compatibility adapter disappears.

- [ ] **Step 4: Rework continuity helpers without changing checkpoint semantics**

Preserve these behaviors while refactoring:

- later repeated `replay.seed` records remain `checkpointSeeds`
- checkpoint validation still compares replayed runtime state with later seed state
- continuity failure still creates a split or validation-only later range
- no code path merges later seeds into the bootstrap seed

- [ ] **Step 5: Run the runtime/continuity test set again**

Run:

```bash
nix develop -c pnpm exec vitest run src/lib/replay/branchRunner.test.ts src/lib/replay/branch.test.ts src/lib/replayHistory.test.ts src/lib/replay/validation.test.ts src/lib/replay/perf.test.ts
```

Expected: PASS, with stitched replay and checkpoint comparisons still working.

- [ ] **Step 6: Commit the runtime/continuity cleanup**

```bash
git add src/lib/replay/runtimeContract.ts src/lib/replay/continuity.ts src/lib/replayHistory.ts src/lib/replay/branchRunner.ts src/lib/replay/branch.ts src/lib/replay/sharedState.ts src/lib/replay/perf.ts src/lib/replay/branchRunner.test.ts src/lib/replay/branch.test.ts src/lib/replayHistory.test.ts src/lib/replay/validation.test.ts src/lib/replay/perf.test.ts src/lib/types.ts
git commit -m "refactor: move replay runtime to nested v3 seed state"
```

## Chunk 4: Replace Compatibility-era Reasons, Fixtures, And Reports

### Task 4: Rename Flat Adapter Reason Codes And Test Expectations

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/replay/fidelity.ts`
- Modify: `src/lib/replay/validation.ts`
- Modify: `src/lib/readaapslog.test.ts`
- Modify: `src/lib/replay/validation.test.ts`
- Modify: `src/lib/replay/branchRunner.test.ts`
- Modify: `src/lib/replay/branch.test.ts`
- Modify: `src/lib/replayHistory.test.ts`
- Modify: `src/lib/fixtures/analysis-log.schema-v3.seeded.jsonl`
- Modify: `src/lib/fixtures/analysis-log.schema-v3.partial-seed.jsonl`
- Modify: `src/lib/fixtures/analysis-log.schema-v3.temp-basal.jsonl`
- Modify: `src/lib/fixtures/analysis-log.schema-v3.foundation.jsonl`
- Modify: `src/lib/fixtures/analysis-log.schema-v3.determine-only.jsonl`

- [ ] **Step 1: Write the failing assertions for the new reason vocabulary**

Replace alias-era assertions with coverage- or section-based assertions. Prefer names like these:

```ts
type ReplayRuntimeUnsupportedReasonCode =
  | 'missing_seed_insulin_history'
  | 'missing_seed_insulin_history24h'
  | 'missing_seed_insulin_current_temp'
  | 'missing_seed_profile_basal_schedule'
  | 'missing_seed_profile_snapshot'
  | 'missing_seed_running_mode'
  | 'missing_required_v3_event_stream'
  | 'insufficient_v3_coverage'
  | 'continuity_conflict';
```

Do not rename low-level glucose-derivation helpers unless the name is being surfaced as a top-level runtime fallback mode.

Make the first failing edits in the current partial-fixture assertions:

- `src/lib/readaapslog.test.ts` should stop expecting `missing_seed_history24` and `missing_seed_basalprofile`
- `src/lib/replay/validation.test.ts` should stop expecting `missing_seed_history24` and `missing_seed_basalprofile`
- `src/lib/replay/branchRunner.test.ts` should no longer compile against the old flat `ReplayRuntimeSeed` helper shape

- [ ] **Step 2: Run the targeted tests to confirm the old reason codes are still baked in**

Run:

```bash
nix develop -c pnpm exec vitest run src/lib/readaapslog.test.ts src/lib/replay/validation.test.ts src/lib/replay/branchRunner.test.ts src/lib/replay/branch.test.ts src/lib/replayHistory.test.ts
```

Expected: FAIL while the old flat-adapter reason codes are still emitted.

- [ ] **Step 3: Update runtime/reporting code and fixtures together**

Implementation rules:

- reason codes should describe missing nested v3 sections or coverage, not old flat alias fields
- fixture payloads stay nested v3 unless a fixture exists only to demonstrate a removed compatibility mirror
- keep repeated-seed continuity fixtures and tests

- [ ] **Step 4: Run the targeted tests again**

Run:

```bash
nix develop -c pnpm exec vitest run src/lib/readaapslog.test.ts src/lib/replay/validation.test.ts src/lib/replay/branchRunner.test.ts src/lib/replay/branch.test.ts src/lib/replayHistory.test.ts
```

Expected: PASS, with no assertions left for the removed compatibility-era names.

- [ ] **Step 5: Commit the validation/reporting cleanup**

```bash
git add src/lib/types.ts src/lib/replay/fidelity.ts src/lib/replay/validation.ts src/lib/readaapslog.test.ts src/lib/replay/validation.test.ts src/lib/replay/branchRunner.test.ts src/lib/replay/branch.test.ts src/lib/replayHistory.test.ts src/lib/fixtures
git commit -m "refactor: drop compatibility-era replay reason names"
```

### Task 5: Run Full Verification And Final Doc Cleanup

**Files:**
- Modify: `README.md`
- Modify: `IMPLEMENTATION_REPORT.md`
- Modify: `docs/superpowers/specs/2026-03-15-v3-spec-compatibility-removal-migration.md`
- Modify: `docs/superpowers/plans/2026-03-15-v3-spec-compatibility-removal.md`

- [ ] **Step 1: Run the full verification suite**

Run:

```bash
nix develop -c pnpm run test
nix develop -c pnpm run check
```

Expected: PASS for both commands.

- [ ] **Step 2: Run the final compatibility grep sweep**

Run:

```bash
nix develop -c rg -n "replay\.checkpoint|schemaVersion: 2|current minimum payload|fuller forward-compatible|missing_seed_history24|missing_seed_basalprofile|missing_seed_current_temp" .
nix develop -c rg -n "replaySeed\?: ReplaySeed|type CanonicalReplaySeed|parsedLog\.replaySeed" src/lib/types.ts src/lib/analysis/shared.ts src/lib/readaapslog.ts src/lib/replay/runtimeContract.ts src/lib/replay/continuity.ts
nix develop -c rg -n "\bseed\.(history|history24|currentTemp|basalprofile)\b" src/lib/replay/branchRunner.ts src/lib/replay/sharedState.ts src/lib/replay/branch.test.ts src/lib/replay/branchRunner.test.ts src/lib/replay/perf.ts
```

Then inspect `src/lib/replay/branch.test.ts` and `src/lib/replay/branchRunner.test.ts` to confirm their helper builders return nested `insulin` and `profile` sections rather than top-level `history`, `history24`, `currentTemp`, or `basalprofile` fields.

Expected: no hits in active runtime code or active v3 docs for any grep above; the two inspected test helpers should clearly build nested runtime-seed sections instead of the removed flat adapter shape.

- [ ] **Step 3: Update the migration doc with the exact files changed during execution**

Add a short completion appendix listing:

- removed compatibility surfaces
- preserved repeated-seed checkpoint surfaces
- final reason-code vocabulary
- any historical docs intentionally left untouched

- [ ] **Step 4: Commit the final verification pass**

```bash
git add README.md IMPLEMENTATION_REPORT.md docs/superpowers/specs/2026-03-15-v3-spec-compatibility-removal-migration.md docs/superpowers/plans/2026-03-15-v3-spec-compatibility-removal.md
git commit -m "docs: finalize v3 compatibility removal migration plan"
```

Execution note (2026-03-16):

- `nix develop -c pnpm run test` still fails only on the four parked Task 2 regressions in `src/lib/readaapslog.test.ts`; Task 5 intentionally does not resume that work.
- `nix develop -c pnpm run check` still fails on pre-existing workspace typecheck/module issues outside this cleanup scope.
- The final flat-adapter grep sweeps were clean in active runtime files, and `src/lib/replay/branch.test.ts` plus `src/lib/replay/branchRunner.test.ts` both use nested `profile`/`insulin` runtime-seed helpers rather than flat top-level seed fields.
- The broad compatibility grep still includes one intentional active-spec hit at `REPLAY_SEED_SPEC.md:41`, where `replay.checkpoint` is mentioned only to clarify that it is not part of the current v3 contract.

Plan executed; final execution state is recorded above.
