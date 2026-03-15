# V3 Spec Compatibility Removal Migration

## Purpose

This document records the spec cleanup that makes the written v3 contract fully v3-only.

It also maps each removed compatibility surface to the code, tests, fixtures, and follow-on docs that should be simplified next so the implementation matches the cleaned contract.

## Final Contract Decisions

- Keep concatenated-file stitching as part of the permanent v3 contract.
- Keep earliest-seed bootstrap semantics: the first `replay.seed` in one continuous logical stream is the bootstrap seed.
- Keep later `replay.seed` records when they come from physical-file rollover or another continuous-history export boundary; they are continuity checkpoints, not replacement bootstrap state.
- Do not treat `replay.checkpoint` as a current v3 event. If it ever exists later, it is a separate future feature, not a compatibility shim and not a synonym for repeated seeds.
- Reject old schema/runtime compatibility surfaces instead of preserving aliases, mirrors, or duplicate top-level fields.

## Authoritative Docs Updated By This Cleanup

- `ANALYSIS_LOG_V3_SPEC.md`
- `REPLAY_SEED_SPEC.md`
- `README.md`
- `REPLAY_BRANCH_CONTRACT_AND_PLAN.md`
- `ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md`
- `IMPLEMENTATION_REPORT.md`

The first two files are the authoritative contract. The others should only restate that contract, not reintroduce compatibility wording that the authoritative specs already removed.

## Removed Compatibility Surfaces

### 1. Compatibility aliases inside `ReplaySeedPayloadV3`

Old allowance:

- the spec previously documented compatibility aliases such as top-level `history`, `history24`, `currentTemp`, and `basalprofile` alongside the nested v3 seed shape

New rule:

- the only valid v3 seed shape is the nested one under `replaySeed.profile`, `replaySeed.insulin`, `replaySeed.glucose`, `replaySeed.meals`, `replaySeed.tempTargets`, and `replaySeed.runningMode`

Implementation implication:

- remove flat internal carrier types and adapters that only exist to keep the runtime shaped like the old importer
- stop synthesizing a second parsed seed object that mirrors the nested bootstrap seed into flat alias-era fields

Primary file areas to inspect:

- `src/lib/types.ts`
- `src/lib/readaapslog.ts`
- `src/lib/analysis/shared.ts`
- `src/lib/replay/runtimeContract.ts`
- `src/lib/replay/continuity.ts`
- `src/lib/replayHistory.ts`
- `src/lib/replay/branchRunner.ts`

### 2. Backward-compatible top-level duplicated seed fields

Old allowance:

- the seed spec previously allowed or illustrated duplicated seed fields at the top level of `replaySeed` to ease migration from older importer/runtime code

New rule:

- the nested v3 fields are the only accepted schema shape
- no duplicated top-level seed mirrors belong in docs, fixtures, parser normalization, or runtime types

Implementation implication:

- delete any parser/test/fixture logic that expects both nested and mirrored top-level seed fields
- keep the nested field names themselves; only the duplicated top-level mirrors are removed

Primary file areas to inspect:

- `src/lib/readaapslog.ts`
- `src/lib/analysis/v3Parser.ts`
- `src/lib/readaapslog.test.ts`
- `src/lib/fixtures/*.jsonl`
- `README.md`

### 3. Mixed-version examples inside v3 docs

Old allowance:

- the old v3 docs still showed `schemaVersion: 2` examples and transitional event naming inside v3-oriented guidance

New rule:

- v3 docs show only `schemaVersion: 3` examples and the canonical v3 event families

Implementation implication:

- keep parser/runtime rejection of v1/v2
- remove doc/test examples that still teach mixed-version behavior as if it were valid input to the current contract

Primary file areas to inspect:

- `ANALYSIS_LOG_V3_SPEC.md`
- `REPLAY_SEED_SPEC.md`
- `README.md`
- `src/lib/readaapslog.test.ts`

### 4. Compatibility-mirror dedupe guidance

Old allowance:

- earlier docs described dedupe or importer behavior that existed only because the same seed information could appear in both nested and mirrored compatibility shapes

New rule:

- dedupe applies only to real event overlap such as physical-file rollover overlap or repeated records with the same logical identity
- there is no schema-mirror dedupe path because there are no compatibility mirrors left in the contract

Implementation implication:

- preserve rollover overlap handling and stable-identity dedupe
- remove code/comments/tests that justify dedupe in terms of mirrored compatibility payloads

Primary file areas to inspect:

- `src/lib/analysis/v3Parser.ts`
- `src/lib/replay/continuity.ts`
- `src/lib/replay/validation.test.ts`

### 5. Transitional importer-status framing in the specs

Old allowance:

- the old docs mixed the final schema with language such as current minimum payload, exact-ish replay foundation, fuller forward-compatible shape, or eventual future requirements

New rule:

- the authoritative specs describe the final v3 contract directly
- current implementation limitations belong in implementation plans, reports, or runtime diagnostics, not in the schema contract itself

Implementation implication:

- keep implementation maturity notes only in execution/reporting docs
- do not use spec text to justify keeping compatibility code alive

Primary file areas to inspect:

- `ANALYSIS_LOG_V3_SPEC.md`
- `REPLAY_SEED_SPEC.md`
- `ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md`
- `IMPLEMENTATION_REPORT.md`

### 6. `replay.checkpoint` as a current v3 mechanism

Old allowance:

- the old seed spec mentioned `replay.checkpoint` alongside repeated-seed continuity handling, which made it easy to misread the current contract as having two checkpoint mechanisms

New rule:

- current v3 checkpoint behavior is implemented through later `replay.seed` records that appear at physical-file boundaries while continuity still holds
- `replay.checkpoint` is not part of the current parser/runtime contract

Implementation implication:

- do not add parser, type, or runtime support for `replay.checkpoint` as part of this cleanup
- preserve the current repeated-seed `bootstrapSeed` plus `checkpointSeeds` model

Primary file areas to inspect:

- `src/lib/types.ts`
- `src/lib/analysis/v3Parser.ts`
- `src/lib/replay/continuity.ts`
- `src/lib/replay/validation.test.ts`

### 7. Compatibility-era runtime wording in follow-on docs

Old allowance:

- some follow-on docs still used wording such as degraded, downgrade, schema sufficiency decision, or approximate runtime replay even after the v3 runtime contract had already moved to `exact_replay_supported` and `validation_only_unsupported`

New rule:

- top-level runtime status should be described in terms of exact replay support versus validation-only handling
- if an internal algorithm still uses approximation language for a local derivation step, keep that local meaning but do not present it as a schema/runtime fallback mode

Implementation implication:

- update user-facing/report-facing reason text and plan/report wording that still exposes the old compatibility-era mental model
- do not remove real glucose-derivation helpers solely because they use the word approximation; only remove compatibility-era top-level fallback framing

Primary file areas to inspect:

- `README.md`
- `ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md`
- `IMPLEMENTATION_REPORT.md`
- `src/lib/replay/fidelity.ts`
- `src/lib/replay/validation.ts`
- `src/lib/replay/branch.ts`

## Surfaces That Must Stay

The following are valid v3 behavior and must not be removed during cleanup:

- `bootstrapSeed` plus `checkpointSeeds` as the parsed repeated-seed model
- earliest-seed bootstrap semantics across concatenated physical files
- continuity validation against later repeated `replay.seed` checkpoints
- source-aware file provenance and logical range tracking
- nested field names such as `replaySeed.insulin.history24`, `replaySeed.insulin.currentTemp`, and `replaySeed.profile.basalprofile`

Those names may look legacy-flavored, but inside the nested v3 payload they are the current schema, not compatibility aliases.

## Current Code Migration Map

### Workstream 1: Remove the flat parsed/runtime seed adapter

Current state:

- `ParsedAnalysisLog` still exposes optional `replaySeed?: ReplaySeed`
- `ReplaySeed` and `ReplayRuntimeSeed` still flatten `history`, `history24`, `currentTemp`, and `basalprofile` into compatibility-era runtime shapes
- `CanonicalReplaySeed` in `src/lib/analysis/shared.ts` still exists to feed that flat shape
- `src/lib/analysis/v3Parser.ts` still feeds the flat parsed/runtime adapter even though the imported payload is already nested v3

Target state:

- parsed output carries `bootstrapSeed`, `checkpointSeeds`, `checkpointValidations`, and canonical event families
- runtime seed construction reads directly from the nested bootstrap payload plus canonicalized helper state, without a second flat compatibility seed layer

Primary file areas:

- `src/lib/types.ts`
- `src/lib/analysis/shared.ts`
- `src/lib/readaapslog.ts`
- `src/lib/analysis/v3Parser.ts`
- `src/lib/replay/runtimeContract.ts`
- `src/lib/replay/sharedState.ts`

### Workstream 2: Keep continuity checkpoints, remove flat checkpoint adapters

Current state:

- continuity behavior is already built around repeated later `replay.seed` records, which is correct
- however checkpoint comparison helpers still depend on the flat internal `replaySeed.currentTemp`, `replaySeed.basalprofile`, `replaySeed.history`, and `replaySeed.history24` adapter

Target state:

- checkpoint validation continues to compare replayed runtime state with later repeated seeds
- helpers read from nested runtime seed sections or shared normalization helpers rather than a flat compatibility adapter

Primary file areas:

- `src/lib/replay/continuity.ts`
- `src/lib/replay/runtimeContract.ts`
- `src/lib/replay/branchRunner.ts`
- `src/lib/replayHistory.ts`
- `src/lib/replay/sharedState.ts`

### Workstream 3: Remove compatibility-era reason codes and assertions

Current state:

- runtime unsupported reasons and test assertions still refer to alias-era names such as `missing_seed_history24`, `missing_seed_current_temp`, and `missing_seed_basalprofile`
- tests still assert against those old names because the runtime contract is still built around the flat seed adapter

Target state:

- runtime reason codes should describe missing nested v3 coverage or missing required seed sections, not the old flat compatibility adapter
- tests should assert against the nested v3 contract and the explicit runtime modes already used by the current runtime gate

Primary file areas:

- `src/lib/types.ts`
- `src/lib/replay/validation.ts`
- `src/lib/replay/fidelity.ts`
- `src/lib/readaapslog.test.ts`
- `src/lib/replay/validation.test.ts`
- `src/lib/replay/branchRunner.test.ts`
- `src/lib/replay/branch.test.ts`
- `src/lib/replayHistory.test.ts`

### Workstream 4: Keep only the docs that restate the cleaned contract

Current state:

- the authoritative specs are now v3-only, but follow-on docs can still drift back toward flat compatibility wording

Target state:

- all active docs that describe current runtime/spec behavior should match the cleaned contract
- historical plans can remain historical, but active docs should not teach the old compatibility model

Primary file areas:

- `README.md`
- `REPLAY_BRANCH_CONTRACT_AND_PLAN.md`
- `ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md`
- `IMPLEMENTATION_REPORT.md`

## Recommended Cleanup Order

1. Freeze the docs and this migration map.
2. Remove the flat parsed seed adapter from `ParsedAnalysisLog`, parser normalization, and runtime contract construction.
3. Rework continuity and branch seed/state helpers to read nested v3 seed sections directly while preserving repeated-seed checkpoint semantics.
4. Rename runtime unsupported reasons and tests away from the flat compatibility adapter.
5. Re-run doc/test verification and delete any remaining compatibility comments or fixture examples that no longer match the contract.

## Library Note

I checked existing schema-validation tooling before writing the plan.

- `zod` offers useful discriminated unions and strict-object parsing, but it is not currently a project dependency and this cleanup is primarily about removing an internal compatibility adapter rather than adding a new external decoding layer.
- Recommendation: do not add a new schema library for this cleanup. Keep the current parser architecture and simplify the internal model instead.

## Verification Checklist

- authoritative specs contain no compatibility aliases, mirrored seed fields, or `schemaVersion: 2` examples
- follow-on docs describe runtime status as exact replay support versus validation-only handling
- `ParsedAnalysisLog` no longer exposes a flat compatibility-era `replaySeed` adapter
- `src/lib/analysis/shared.ts` no longer keeps `CanonicalReplaySeed` as a flat compatibility carrier
- runtime seed/state helpers no longer require flat `history`, `history24`, `currentTemp`, or `basalprofile` fields outside the nested v3 seed structure
- `src/lib/replay/runtimeContract.ts` and `src/lib/replay/continuity.ts` no longer read `parsedLog.replaySeed` to build runtime checkpoint state
- repeated later `replay.seed` records still import as `checkpointSeeds` and still drive continuity validation
- tests and fixtures no longer assert compatibility-era reason codes or duplicate top-level seed fields

## Done Criteria

This migration is done when an engineer can read the cleaned specs plus this document and remove compatibility-only code without rediscovering which old surfaces were real v3 behavior and which ones were migration scaffolding.

## Completion Appendix

### Files changed during execution

- `README.md`
- `IMPLEMENTATION_REPORT.md`
- `src/lib/types.ts`
- `src/lib/analysis/shared.ts`
- `src/lib/analysis/v3Parser.ts`
- `src/lib/readaapslog.ts`
- `src/lib/readaapslog.test.ts`
- `src/lib/replay/runtimeContract.ts`
- `src/lib/replay/continuity.ts`
- `src/lib/replay/branchRunner.ts`
- `src/lib/replay/branchRunner.test.ts`
- `src/lib/replay/branch.test.ts`
- `src/lib/replay/validation.ts`
- `src/lib/replay/validation.test.ts`
- `src/lib/replay/perf.ts`
- `src/lib/replay/perf.test.ts`
- `src/lib/replayHistory.ts`

### Removed compatibility surfaces

- flat parsed `replaySeed` adapter exposure from `ParsedAnalysisLog`
- flat canonical seed helper shape used only to mirror nested v3 seed data into top-level runtime fields
- runtime/reporting reason names tied to flat adapter fields such as `missing_seed_history24`, `missing_seed_current_temp`, and `missing_seed_basalprofile`
- doc wording that treated schema-v2 examples, duplicate seed mirrors, or relaxed replay framing as part of the active v3 contract

### Preserved repeated-seed checkpoint surfaces

- `bootstrapSeed` remains the first-seen seed in the logical stream
- `checkpointSeeds` remains the repeated later-seed continuity surface
- `checkpointValidations` remains the semantic comparison/reporting surface for later repeated seeds
- repeated later `replay.seed` records still act as continuity checkpoints for concatenated exports; no later seed is merged back into bootstrap state
- `REPLAY_SEED_SPEC.md` intentionally keeps one active-spec mention of `replay.checkpoint` only to say that it is not part of the current v3 contract and that repeated later `replay.seed` records are the real checkpoint mechanism

### Active top-level runtime/reporting reason-code vocabulary

- unchanged general/runtime gate reasons: `missing_replay_frames`, `missing_replay_seed`, `seed_event_conflict`, `seed_contract_invalid`, `unsupported_v3_event_family`
- nested-v3 seed/runtime reasons introduced by this cleanup: `missing_seed_insulin_history`, `missing_seed_insulin_history24h`, `missing_seed_insulin_current_temp`, `missing_seed_profile_basal_schedule`, `missing_seed_profile_snapshot`, `missing_seed_running_mode`, `missing_required_v3_event_stream`, `insufficient_v3_coverage`, `continuity_conflict`

### Historical docs intentionally left untouched

- `V2_KOTLIN_REPLAY_PLAN.md` still contains old compatibility-era reason names as historical planning context
- `PLAN_C_LONG_TERM_ROADMAP.md` still references `schemaVersion: 2` as historical roadmap context
- this plan file intentionally keeps the literal grep commands and legacy terms required to describe the cleanup work and verification procedure
