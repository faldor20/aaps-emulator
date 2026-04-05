# Kotlin Replay End-State Plan

## Goal

Move replay/emulation onto a Kotlin-backed single source of truth.

TypeScript should own:
- log import
- canonical replay event normalization
- branch orchestration
- validation/reporting/UI

Kotlin should own:
- determine-basal math
- IOB reconstruction from canonical replay history
- temp basal insulin-effect math
- replay step outputs used to feed later emulation

Legacy JS AAPS algorithm code should not be on the runtime replay path.

## Desired End State

1. Replay never calls `src/lib/aaps/iob/index.js` or `src/lib/aaps/iob/history.js`.
2. Logged determine-basal outputs are validation-only, not replay inputs.
3. Kotlin engine boundaries are explicit and typed.
4. Replay IOB is rebuilt from canonical replay history, seeded basal profile, and autosens context using the Kotlin calc engine.
5. BG unit conversion happens only at import normalization and display boundaries.

## Phase Plan

### Phase 1 - Stabilize Engine Boundaries

Scope:
- Make `src/lib/kmp/calcEngine.ts` the only bridge into Kotlin for replay math.
- Stop relying on ad hoc plain-object calls where Kotlin exports typed constructors.
- Add explicit helpers for replay-history-to-Kotlin-IOB input mapping.

Acceptance criteria:
- Replay determine-basal uses typed Kotlin inputs only.
- Replay IOB uses Kotlin-backed helpers only.
- No runtime replay import path goes through legacy JS IOB wrappers.

### Phase 2 - Canonical Replay History As Engine Input

Scope:
- Treat `ReplayHistoryItem` as the canonical replay insulin event format.
- Convert canonical bolus/temp basal history into Kotlin `IobBolus` and `IobTempBasal` inputs.
- Merge `history` and `history24` deterministically before engine calls.

Acceptance criteria:
- Replay branch IOB reconstruction consumes canonical replay history directly.
- Seed basal profile is preserved when rebuilding IOB.
- Zero-temp branch data remains available in replay IOB outputs.

### Phase 3 - Remove Logged-Result Inference From Runtime Replay

Scope:
- Stop injecting inferred treatments from logged determine-basal outputs into the replay timeline.
- Keep logged determine-basal results only for validation and drift reporting.
- Preserve fidelity warnings when imported replay coverage is incomplete.

Acceptance criteria:
- Approximate replay means incomplete imported state, not synthetic dosing from logged outputs.
- Original replay branch state is derived only from canonical imported events plus emulated outputs.

### Phase 4 - Tighten Replay State Ownership

Scope:
- Ensure replay state stores only canonical history and engine-derived outputs.
- Keep current-temp derivation and replay event append behavior deterministic.
- Keep display-unit conversion out of replay math internals.

Acceptance criteria:
- Replay state transitions are explainable from canonical inputs and engine outputs.
- Unit conversion is not mixed into insulin math.

### Phase 5 - Decommission Legacy Runtime Paths

Scope:
- Remove production dependence on legacy JS IOB pipeline files.
- Leave legacy code only as temporary parity reference until Kotlin replay parity is proven.
- Delete dead runtime branches once validation confidence is sufficient.

Acceptance criteria:
- Runtime replay path is Kotlin-backed end to end for dosing math.
- Legacy JS algorithm code is no longer part of replay execution.

## Implementation Order

1. Refactor replay branch IOB generation to call Kotlin-backed canonical-history helpers.
2. Remove inferred logged treatments from replay timeline construction.
3. Keep validation comparing replay outputs against logged outputs, but never feed logged outputs back into runtime replay state.
4. Verify replay still respects seeded basal schedules and current-temp anchors.
5. Clean up any remaining runtime imports that point at legacy JS IOB code.

## Notes

- We control the log format, so the canonical replay contract should favor clarity and determinism over backwards compatibility.
- If imported replay seed coverage is incomplete, the correct outcome is degraded fidelity with warnings, not hidden reconstruction from logged determine-basal outputs.
- The long-term follow-up after this migration is a larger Kotlin replay-step API that can return IOB, determine-basal result, and emitted replay events together.
