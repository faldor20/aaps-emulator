# V2 Kotlin Replay Plan Implementation Report

## Outcome

The remaining phases of `V2_KOTLIN_REPLAY_PLAN.md` were implemented in iterative chunks using fresh implementation and review agents for each phase.

Completed:
- Phase 0-2: completed earlier in this session
- Phase 3: explicitly closed as skipped
- Phase 4: completed
- Phase 5: completed
- Phase 6: completed

## Phase Summary

### Phase 3

Status:
- skipped by plan gate

Reason:
- Phase 0 concluded `current_v2_seed_sufficient`
- therefore schema evolution work was not required for this repo’s frozen runtime contract

Repo outcome:
- explicit traceability added to `V2_KOTLIN_REPLAY_PLAN.md`

### Phase 4

Implemented:
- removed TypeScript-side replay zero-temp synthesis on the replay path
- made Kotlin the direct source of `iobWithZeroTemp`
- improved replay IOB temp-target / exercise sensitivity handling
- normalized `half_basal_exercise_target: 0` to AndroidAPS-style fallback behavior
- added Kotlin and TypeScript regression tests for replay IOB parity behavior
- rebuilt packaged calc-engine artifacts

### Phase 5

Implemented:
- rebaselined validation/reporting around exact-v2 runtime replay
- split reporting into:
  - runtime unsupported
  - import fidelity
  - original parity
  - emulated divergence
- added replay state diagnostics and bounded-growth checks
- added replay performance tooling and stored baseline
- added enforceable `perf:replay:check`
- added multi-frame exact and override perf scenarios
- improved CLI validation report structure

### Phase 6

Implemented:
- removed remaining runtime fallback and compatibility structures on the replay path
- removed dead fallback replay-seed construction
- simplified replay timeline, state, and types
- removed dead parsed replay event ambiguity
- added runtime guard for frame-less logs via stable unsupported reason
- aligned unsupported reason naming with the plan/spec
- further simplified bridge/runtime code

## Major File Areas Changed

- `src/lib/replay/runtimeContract.ts`
- `src/lib/readaapslog.ts`
- `src/lib/replay/branch.ts`
- `src/lib/replay/branchRunner.ts`
- `src/lib/replay/timeline.ts`
- `src/lib/replay/validation.ts`
- `src/lib/replay/perf.ts`
- `src/lib/kmp/calcEngine.ts`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/IobEngine.kt`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/IobModels.kt`
- related tests, perf scripts, docs, and packaged calc-engine artifacts

## Verification

Final targeted replay suite:
- 8 files
- 53 tests
- all passed

Performance baseline check:
- passed
- all tracked scenarios were within threshold

## Review and Iteration

Each major chunk was reviewed by a fresh review agent.

Issues found and fixed during iteration included:
- replay zero-temp still being synthesized in TypeScript
- `half_basal_exercise_target: 0` not normalized correctly
- performance guard initially not enforceable on non-baseline machines
- performance baseline initially too trivial
- emulated frame diagnostics overstated copied frames
- frame-less exact runtime path could fail at execution time
- unsupported reason naming drifted from plan/spec

Final review state for completed chunks:
- pass

## Areas Where Agents Struggled

- Phase 4: matching AndroidAPS caller semantics without overreaching into broader upstream behavior
- Phase 5: designing a performance guard that is actually enforceable
- Phase 6: simplifying architecture aggressively without breaking parse-only behavior

## Final End State

- runtime replay is v2-only and seed-gated
- unsupported logs are validation-only
- inferred-treatment runtime replay is removed
- replay insulin math is Kotlin-first
- `iobWithZeroTemp` comes from Kotlin on the replay path
- validation/reporting is aligned to the new architecture
- performance baseline and regression check exist
- replay architecture is materially simpler than at the start

## Final Status

- Plan phases completed: yes
- Plan sections intentionally skipped by gate: Phase 3 only
- Remaining blockers in implemented scope: none known from targeted replay/perf verification
