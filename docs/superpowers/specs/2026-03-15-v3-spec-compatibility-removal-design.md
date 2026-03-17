# V3 Spec Compatibility Removal Design

## Goal

Define how to make the written v3 contract fully v3-only by removing spec language that exists purely to ease migration from v1, v2, or older transitional implementations, and produce a migration-oriented document that maps those removals to the code cleanup the repo should perform.

## Why This Change Exists

The repo's active runtime direction is already v3-only in important areas, but the written spec set still contains migration-era allowances that can pull implementation back toward compatibility code.

The current docs still describe behaviors such as:

- compatibility aliases in `replay.seed`
- backward-compatible top-level seed fields
- v2-shaped event examples inside v3-oriented docs
- duplicate or mirrored payload guidance
- a mix of genuine v3 behaviors and transitional compatibility behavior, which makes it easy to remove the wrong things unless the cleanup classifies them explicitly

Those allowances make it harder to delete compatibility code confidently because the docs still imply that some legacy behavior remains part of the intended contract.

## Scope

This design covers three deliverables:

1. Update `ANALYSIS_LOG_V3_SPEC.md` to describe only the intended v3 contract.
2. Update `REPLAY_SEED_SPEC.md` so it no longer preserves migration-only or backward-compatible structures.
3. Add a new migration-focused document that lists every spec change made by this cleanup and explains what code/runtime/test/fixture cleanup should follow.

This work is documentation and planning only. It does not itself remove production code, but it must make the later code removal work unambiguous.

## Recommended Approach

Keep the existing authoritative spec files, but rewrite the parts that still preserve old compatibility assumptions.

This is preferable to layering more clarification text on top because the current problem is not missing explanation. The problem is that the authoritative docs still describe legacy-friendly behavior as acceptable. The updated docs should therefore remove, not merely deprecate, that behavior.

Alongside the cleaned specs, add one migration-oriented delta document. That document should be written for implementation work rather than schema readers. Its job is to answer:

- what changed in the spec
- what legacy allowance was removed
- why the removal is correct for the v3-only end state
- what code paths should now be deleted or simplified

## Planned Document Outputs

### 1. Main v3 schema cleanup

Update `ANALYSIS_LOG_V3_SPEC.md` so it becomes the clean source of truth for `analysis.log` v3.

Expected change areas:

- preserve concatenated-file stitching semantics where they are part of the intended v3 contract, including earliest-seed bootstrap and continuity checking across concatenated files
- preserve guidance that repeated `replay.seed` records may appear across concatenated physical files, with the first seed acting as the bootstrap seed for the stitched logical stream
- remove any mention of compatibility aliases inside `ReplaySeedPayloadV3`
- tighten wording around segment boundaries so the spec clearly distinguishes valid repeated-seed concatenation behavior from obsolete compatibility fields and importer-transition allowances
- keep only rules that are part of the intended permanent v3 behavior

### 2. Replay seed contract cleanup

Update `REPLAY_SEED_SPEC.md` so it stops mixing the end-state schema with transitional importer support.

Expected change areas:

- remove “current minimum payload” framing when it only describes transitional importer support
- remove backward-compatible field duplication such as top-level `history`, `history24`, `currentTemp`, and `basalprofile`
- remove guidance to mirror nested structures into compatibility aliases
- replace v2-shaped event examples with v3-shaped examples, or remove examples that are purely transitional
- remove compatibility-mirror dedupe guidance that only exists because of duplicate legacy shapes
- make an explicit keep/remove decision on `replay.checkpoint`: repeated `replay.seed` records across concatenated files remain valid v3 behavior, while `replay.checkpoint` should remain only if it is documented as a distinct future v3 feature rather than as another compatibility mirror
- keep genuine v3 replay requirements and seed semantics

### 3. Migration changes document

Add a new document dedicated to implementation cleanup planning.

Recommended structure:

- summary of the v3-only direction
- table of removed compatibility surfaces
- per-surface mapping:
  - old spec allowance
  - new rule
  - implementation implication
  - likely file areas to inspect
- verification checklist for code/test/fixture cleanup

Required migration-document coverage:

- every removed seed alias or duplicated seed field
- every removed mixed-version or `schemaVersion: 2` example in v3 docs
- explicit preservation of stitched multi-file continuity and earliest-seed bootstrap semantics as part of the normative v3 contract
- explicit classification of `replay.checkpoint` as either a kept future v3 feature or a removed non-goal, without conflating it with valid repeated-seed concatenation semantics
- follow-on cleanup needed in planning or status documents that restate runtime/spec policy, especially `ANALYSIS_LOG_V3_IMPLEMENTATION_PLAN.md` and `IMPLEMENTATION_REPORT.md` when they still reference behavior removed from the spec

This document should be written so an engineer can use it as the bridge from spec cleanup to code deletion.

## Change Classification Rules

During the spec edit pass, each questionable section should be classified using one rule:

- keep it if it describes intended permanent v3 behavior
- rewrite it if the behavior is valid but expressed in migration-era or ambiguous terms
- remove it if it exists only to preserve older schema/runtime/writer compatibility

The cleanup should prefer deletion over qualification. If a section exists only because the importer or writer was mid-migration, it should not survive in the final v3 contract.

## Migration Document Requirements

The migration document must be specific enough to drive code cleanup without rereading the entire spec diff.

At minimum it should call out required cleanup themes such as:

- replay seed alias parsing and normalization
- duplicate field support in importer/runtime types
- transitional seed canonicalization rules that exist only for old shapes
- v2 or mixed-version fixture examples used by tests or docs
- reporting or validation text that still describes compatibility modes rather than v3-only acceptance/rejection
- any code or docs that accidentally treat valid concatenated-file/repeated-seed v3 behavior as legacy compatibility and would therefore be incorrectly removed
- plan/report documents that currently preserve now-removed compatibility assumptions and must be updated to match the cleaned contract

## Risks And Decisions

### Risk: accidental removal of real v3 requirements

Some sections may look legacy-oriented but actually describe legitimate v3 behavior. The edit pass should therefore justify each removal in the migration document so later implementation work can distinguish “delete this” from “rewrite this more clearly.”

### Risk: spec drift between documents

`ANALYSIS_LOG_V3_SPEC.md` and `REPLAY_SEED_SPEC.md` currently overlap. The cleanup must ensure they agree on the same v3-only payload model and do not leave one document reintroducing removed compatibility language.

### Decision: stitched multi-file continuity remains part of the final contract

The cleaned v3 spec should continue to describe earliest-seed stitching across concatenated files when those files represent one continuous history split only by physical boundaries. That behavior is part of the intended v3 contract and must be preserved while removing older-schema compatibility surfaces.

### Decision: repeated seeds remain valid when produced by concatenated physical files

Repeated `replay.seed` records remain valid when they arise from concatenated files or physical log rollover and the first seed is used as the bootstrap seed for the stitched logical stream.

If `replay.checkpoint` remains in `REPLAY_SEED_SPEC.md`, it must be described as a distinct optional future v3 event with its own semantics, not as a replacement for or synonym of repeated-seed concatenation behavior.

### Decision: prefer strictness over transitional tolerance

If a behavior was introduced only so older logs or in-flight writer changes could still pass through the importer, the final spec should remove it even if some current code still supports it.

## Verification Strategy

The documentation work is successful when:

- both authoritative specs read as v3-only with no migration-only aliases or mirrored payloads
- no examples in the cleaned specs show `schemaVersion: 2` for v3 records
- the cleaned docs preserve concatenated-file earliest-seed stitching and repeated-seed bootstrap behavior where those are part of the intended v3 contract
- any retained `replay.checkpoint` language is clearly separated from both removed compatibility behavior and valid concatenation semantics
- the new migration document gives a concrete cleanup path from spec changes to code removal
- the later implementation plan can reference the migration document directly instead of rediscovering the compatibility surfaces by hand

## Implementation Planning Handoff

After this design is accepted, the implementation plan should create three workstreams:

1. edit and align the spec documents
2. write the migration-changes document
3. remove matching compatibility code, fixtures, and tests based on that document while preserving code that implements valid concatenation/repeated-seed v3 behavior

The plan should assume the target end state is strict rejection of obsolete shapes, not fallback handling.
