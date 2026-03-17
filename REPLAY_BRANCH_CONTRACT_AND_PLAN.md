# Replay Branch Contract And Implementation Plan

## Why this document exists

The replay system currently mixes two different responsibilities:

- validating that we can reproduce the original AAPS decisions exactly from a replay seed and frame inputs
- simulating a counterfactual future after settings change

Those two jobs must share the same upstream determine-basal logic, but they must not share mutable post-split branch state.

The main bug class we are addressing is branch cross-pollination after the replay split point. Cross-pollination can mask replay bugs, create extra SMBs, distort IOB decay, and make the graph misleading.

This document defines the branch contract and the implementation plan for enforcing it.

## Core principle

Before the split point there is one historical world.

At the split point we clone branch state once.

After the split point:

- the original branch advances only from original logged insulin treatments
- the emulated branch advances only from emulated insulin treatments
- both branches may still read the same immutable frame inputs from the log unless a user override changes those inputs for the emulated branch

If settings are unchanged after the split, the two branches should remain equal because the emulator is correct, not because one branch copied mutable state from the other.

After the split, original and emulated are peers. The architecture must not treat the emulated branch as "original plus selective resets" or "original plus copied fallback state".

## Current status

The codebase already contains some partial work related to this plan:

- replay diagnostics already expose some branch state footprint information
- charting already has helper code for an emulated SMB dataset/series
- there are already replay validation tests for original parity and some emulated behavior

However, the core branch contract is not yet enforced consistently. In particular:

- post-split mutable branch independence is not yet guaranteed
- unchanged exact replay is not yet locked to strict SMB parity
- chart rendering still does not reliably communicate the replay state on first render

The remaining work below should be read as corrective work on top of the current partial implementation, not as a greenfield design.

## Terminology

- Split point: the frame time at which we start independent branch replay.
- Original branch: the branch that reproduces the logged AAPS world using replay seed plus logged future insulin-delivery events.
- Emulated branch: the branch that starts from the same split snapshot and evolves independently.
- Exact parity mode: emulated branch uses unchanged settings and is expected to match the original branch exactly.
- Counterfactual mode: emulated branch uses changed settings and is expected to diverge only because inputs changed, not because state leaked across branches.
- Insulin-delivery events: SMB boluses and temp basal treatments.
- Fixed non-loop events: externally caused events that are not decided by determine-basal and therefore must remain identical in both branches unless the log itself differs. Examples include user-entered boluses, carbs, temp targets, profile switches, and similar non-loop therapy/context events.
- Immutable frame inputs: glucose, meal data, autosens data, profile values logged for a frame, current time, and similar frame-level observations.

## Replay branch contract

### 1. What may be shared before the split

Before the split point it is valid for both branches to read from the same imported replay contract data:

- replay seed insulin history (`replaySeed.insulin.history`)
- replay seed insulin history24 (`replaySeed.insulin.history24`)
- replay seed active temp and active extended bolus state (`replaySeed.insulin.currentTemp`, `replaySeed.insulin.activeExtendedBolus`)
- replay seed effective profile snapshot (`replaySeed.profile`)
- replay seed glucose history anchored by the latest known glucose sample at or before `T0`; `replaySeed.glucose.glucoseStatus` may be absent for generic event-batch checkpoints
- replay seed running-mode, meal, temp-target, and other immutable bootstrap context
- canonical logged replay timeline
- fixed non-loop events from the log
- immutable frame inputs

## Concrete implementation plan for optional seed glucoseStatus

1. Tighten the documented contract first.

- define `replaySeed.glucose.history` as the required glucose anchor
- define `replaySeed.glucose.glucoseStatus` as optional checkpoint metadata that is present only for authoritative `T0` snapshots such as `aps.determine_basal`
- document that generic event-batch seeds stay exact-replay-eligible when they include the latest glucose sample at or before `T0`

2. Relax the TypeScript seed model to match the producer contract.

- update `ReplayGlucoseSeedV3` in `src/lib/types.ts` so `glucoseStatus` is optional
- keep determine-basal frame input `glucoseStatus` required because APS frames still need the full input object

3. Centralize seed glucose canonicalization.

- add one helper near seed/runtime-seed construction that normalizes `replaySeed.glucose`
- if `glucoseStatus` exists, preserve it
- if `glucoseStatus` is absent, require at least one glucose history sample at or before `atTime` and treat the latest such sample as the seed's current glucose anchor
- fail runtime-seed construction only when both the optional status and a usable latest-history anchor are missing

4. Remove bootstrap-state assumptions that seed glucoseStatus is always present.

- update `src/lib/replay/sharedState.ts` so initial shared glucose state is built from `glucoseStatus` when available, otherwise from the latest seeded glucose sample
- keep `glucoseUseFsl1MinuteRaw` defaulted conservatively when no status snapshot exists
- make the initial shared-state ordering deterministic so the latest sample is not duplicated when the optional status matches history

5. Derive replay glucose fields only where they are actually needed.

- leave `aps.determine_basal` frame inputs unchanged; those frames already carry required `glucoseStatus`
- for replay bootstrap and checkpoint logic, derive needed glucose fields from seeded history when the seed lacks `glucoseStatus`
- avoid inventing a producer-side fake `glucoseStatus` for generic event-batch seeds just to satisfy the current importer

6. Update runtime-contract validation to check the real invariant.

- validate that exact runtime replay has a usable seeded glucose anchor, not necessarily a seeded `glucoseStatus`
- if a new reason code is needed, make it about missing seeded glucose anchor/history rather than missing seeded glucose status
- keep other exact-replay requirements unchanged unless replay code proves they are also overly strict

7. Add focused regression tests.

- parser test: bootstrap seed without `glucoseStatus` but with latest glucose in history parses successfully
- runtime-contract test: such a seed remains exact-replay-supported when other required seed sections are present
- shared-state test: bootstrap state uses latest history sample when `glucoseStatus` is absent
- negative test: seed with neither `glucoseStatus` nor a latest history anchor is rejected or downgraded cleanly

8. Optionally improve producer behavior without changing semantics.

- keep generic event-batch seeds allowed
- ensure producer always includes the latest glucose sample in `glucose.history`
- continue including `glucoseStatus` for determine-basal-derived seeds only

Before the split point there is only one branch history. No independent emulated branch history exists yet.

### 2. What must happen at the split

At the split point the system must create two logically separate branch states with equal starting values:

- `lastProcessedTime`
- `activeTemp`
- `treatmentStore`
- `appliedTreatments`
- `validation`
- glucose replay state
- any additional replay diagnostics that affect future branch execution

This is a one-time clone. After the split, neither branch may reuse mutable state objects from the other branch.

### 2a. Split-boundary semantics

The split boundary must be defined operationally so replay is deterministic.

- the split frame is the first frame whose `frame.input.currentTime >= splitTime`
- both branches must be cloned immediately before running determine-basal for that split frame
- the cloned state must include only branch history that was already established strictly before the split frame's decision
- no post-split insulin-delivery decision may be pre-applied to either branch before the split-frame determine-basal call runs
- if logged treatment timeline events have the same timestamp as the split frame, they must be treated as post-split events and handled by each branch according to its own execution policy
- the determine-basal decision on the split frame is a post-split decision for both branches

This rule ensures that the split happens at a clean decision boundary rather than in the middle of frame processing.

### 3. What must not be shared after the split

After the split, the following state must be independent per branch:

- treatment store contents
- applied treatment timeline entries
- active temp state
- glucose replay state
- generated IOB/activity snapshots
- validation history
- emitted SMBs and temp basals

The emulated branch must never reset its mutable state by copying back from the original branch after the split.

### 4. What may still be shared after the split

After the split, both branches may still read the same immutable frame inputs from the log:

- glucose status
- meal data
- autosens data
- logged profile values
- current time
- other non-treatment frame observations

This is not considered cross-pollination because it is shared observational input, not shared mutable branch state.

### 4a. Fixed non-loop event contract

Fixed non-loop events are not branch-specific loop outputs. They are exogenous facts from the log and therefore must be applied identically to both branches after the split.

Examples include:

- user-entered boluses
- carb entries
- temp targets
- profile switches
- any other therapy/context event that is not decided by determine-basal

These events must not be treated as emulated-only or original-only loop history. They are shared replay inputs and must remain aligned in both branches unless the product intentionally introduces a feature to counterfactually edit them.

Operational rule:

- loop-controlled insulin-delivery events may diverge after split
- fixed non-loop events must remain identical in both branches after split

This distinction is critical. User boluses are not something the emulator is expected to invent or suppress. They are fixed additions to both worlds.

### 5. Treatment timeline contract

The original branch must continue to ingest the logged future insulin-delivery events from the replay timeline.

The emulated branch must follow one of two modes:

#### Exact parity mode

If no emulated post-split inputs differ from the original branch inputs, the emulated branch is in exact parity mode. It must still be independent after the split, but it must reproduce the original logged behavior exactly.

That means:

- no extra emulated SMB frames
- no missing emulated SMB frames
- same SMB timestamp on every logged SMB frame
- same SMB dose on every logged SMB frame
- same temp basal command stream within replay tolerances
- same IOB trajectory within replay tolerances

In exact parity mode, the emulated branch must still generate and append its own post-split insulin-delivery history. Logged future insulin-delivery events are used only as a validation reference and must not be ingested into the emulated branch state after the split.

The branch must validate that its independently computed outputs and independently evolved post-split treatment history match the logged outputs while keeping state independent.

#### Counterfactual mode

If any emulated post-split input differs from the original branch from the split point onward, the emulated branch becomes a separate insulin-delivery world.

That means:

- after the split, the emulated branch must stop ingesting future logged insulin-delivery events
- after the split, the emulated branch must append only emulated SMB and temp basal events that it generates itself
- the original branch continues replaying the logged future timeline unchanged

This separation is required to simulate what would have happened under changed settings.

### 6. Graphing contract

The chart must reflect replay branch state rather than only fresh determine-basal commands.

- `Emulated SMB` must appear in the initial chart series and legend
- emulated SMB points must be present on first render, not only after a live chart update callback
- basal lines must represent effective active basal/temp state across time, not only newly emitted `rate` commands on the frame where they were issued

### 7. Validation contract

The replay validator must be able to answer three different questions clearly:

#### Original parity

Does the original branch reproduce the logged result?

#### Emulated exact parity

When there are no override changes, does the emulated branch match the original/logged branch exactly?

Operationally, exact parity means all of the following after the split:

- the emulated branch sees the same immutable frame inputs and the same fixed non-loop events as the original branch
- the emulated branch evolves its own mutable loop-controlled state independently
- the emitted loop-controlled insulin-delivery stream matches the logged/original stream within tolerance
- resulting IOB, active temp state, and replay outputs remain aligned within tolerance

#### Counterfactual divergence

When overrides are active, does the emulated branch diverge for reasons explained by changed inputs rather than replay corruption?

Operationally, changed inputs include any emulated post-split input that differs from the original branch, including but not limited to:

- profile overrides such as ISF, targets, SMB tuning, and other loop settings
- derived glucose replay inputs if the emulator intentionally projects a different glucose path
- any future supported counterfactual inputs that intentionally alter the emulated branch context

Fixed non-loop events are not part of this category unless the product intentionally adds support for editing them counterfactually.

## Required invariants

### Invariants for unchanged exact replay

For every frame after the split:

- emulated post-split insulin-delivery history must be generated by the emulated branch only
- fixed non-loop events must remain present in both branches exactly as logged
- if logged `units` is missing or zero, emulated `units` must also be missing or zero
- if logged `units` is positive, emulated `units` must match within tolerance
- if logged `rate` and `duration` are present, emulated `rate` and `duration` must match within tolerance
- emulated IOB must match original/logged IOB within tolerance
- emulated treatment history must not include duplicate future events sourced from the logged timeline
- effective active temp state must match original/logged state within tolerance
- if no temp basal is active, each branch must independently recompute neutral `currentTemp` from its own active profile schedule at that frame timestamp rather than reusing seed-era mutable temp state or defaulting to `rate: 0`

### Invariants for changed-settings replay

For every frame after the split:

- original treatment history must continue to match the logged world
- emulated treatment history must evolve only from seed history plus emulated post-split decisions
- emulated future treatment ingestion from logged top-level insulin events must be disabled
- fixed non-loop events must still be present in both branches exactly as logged
- divergence is allowed, but it must be attributable to changed profile inputs or changed glucose replay inputs

## Implementation plan

## Implementation rules

- Use a single shared branch executor with explicit per-mode policies rather than duplicating the branch loop for parity and counterfactual replay.
- Deep-clone branch state once at the split; avoid per-frame whole-history cloning.
- Keep replay-core correctness work separate from chart presentation work. Chart fixes are required, but they must not be used to mask replay-core drift.
- Debug data must be sufficient to find the first divergence frame without creating avoidable O(n^2) history copying or unbounded payload growth.
- Keep loop-controlled event handling and fixed non-loop event handling separate in both data modeling and replay logic.

Required abstractions:

- branch execution policy: defines how a branch ingests timeline events and whether future loop-controlled insulin-delivery events come from the logged timeline or from branch-emitted history
- branch input policy: defines which post-split inputs are original and which are intentionally overridden for the emulated branch
- split/cloning helper: defines the exact state cloned at split time and guarantees branch independence after cloning

The implementation should extend existing shared helpers where possible rather than reintroducing parallel logic paths. For charting specifically, extend the existing emulated SMB dataset/series helpers instead of creating a second chart-only pathway.

### Phase 1: tighten regression coverage

Add replay-core and chart regressions that define the desired behavior before rewriting the branch logic.

#### Replay-core regressions

In `src/lib/replay/validation.test.ts` add or strengthen tests for:

- unchanged exact replay must produce one emulated SMB per logged SMB at the same frame
- unchanged exact replay must not produce any extra emulated SMB frames
- unchanged exact replay must match logged `rate` and `duration` frame-by-frame within tolerance
- unchanged exact replay must keep emulated IOB aligned with original/logged IOB
- unchanged exact replay must preserve fixed non-loop events identically in both branches

These tests should fail if `result.emulated.units` appears on a frame where logged `units` is absent or zero.

#### Chart regressions

In `src/lib/charting.test.ts` add or strengthen tests for:

- initial chart options include an `Emulated SMB` series
- initial chart dataset for emulated SMB matches expected replay outputs
- emulated basal dataset remains populated when an active temp should continue beyond the command frame

### Phase 2: expose better diagnostics

Before rewriting branch control flow, expose the state needed to find the first divergence frame.

Add to replay diagnostics in `src/lib/types.ts` and populate in `src/lib/replay/branch.ts`:

- original effective basal rate
- emulated effective basal rate
- latest applied treatment type and timestamp for each branch
- treatment store counts split by bolus vs temp basal
- first post-split emitted treatment summary for each branch
- fixed non-loop event application counters if those events are represented in replay state

The goal is to identify the first frame where unchanged emulated replay diverges from original replay.

This minimum diagnostics set is mandatory for first-divergence analysis, not optional.

### Phase 3: separate exact parity mode from counterfactual mode

Refactor `runReplayEmulation` in `src/lib/replay/branch.ts` to make the branch mode explicit.

Suggested internal mode split:

- `parityMode = no emulated post-split inputs differ from the original branch inputs`
- `counterfactualMode = at least one emulated post-split input differs from the original branch inputs`

The implementation must not use `overrideProfile` emptiness alone as the long-term definition of mode. `overrideProfile` may be the current trigger, but the contract is defined in terms of input divergence so that future non-profile counterfactual inputs fit the same model.

Operationally, today the most likely changed inputs are profile overrides. Future supported changed inputs may include branch-specific glucose replay inputs or other intentional emulated-only context changes. The contract is written so those fit the same model without redefining replay modes.

This must not change the public API, but the branch loop should clearly choose one policy for timeline ingestion and history appending.

### Phase 4: enforce post-split independence

At split time:

- clone original branch state into emulated branch state once

After split time:

- remove any logic that copies `originalState` back into `emulatedState`
- remove any logic that resets emulated glucose state from original glucose state after the split
- ensure arrays and nested state objects are separate instances

This is the core branch independence requirement.

### Phase 5: exact parity execution policy

For exact parity mode:

- original branch advances with logged replay treatment timeline
- emulated branch advances independently using only its own post-split emitted treatments
- emulated branch must not ingest logged future insulin-delivery events after the split
- both branches must continue to receive the same fixed non-loop events from the log after the split
- computed emulated outputs and emitted treatments should be validated against the logged outputs frame-by-frame

The key rule is that unchanged replay must remain exact without any mutable state copying between branches after the split.

If unchanged replay fails parity under this contract, that is a replay-core bug that must be fixed rather than worked around by letting the emulated branch consume logged future insulin-delivery history.

### Phase 6: counterfactual execution policy

For changed settings:

- original branch keeps the logged future treatment timeline
- emulated branch stops ingesting future logged insulin-delivery events at the split
- emulated branch appends only its own generated SMB and temp basal history after the split
- both branches continue to receive the same fixed non-loop events from the log unless explicit support is added for counterfactually editing those events

This is the correct model for simulation.

### Phase 7: replay-core acceptance gate

Before moving on to chart polish or further counterfactual debugging, replay-core acceptance must pass:

- unchanged exact replay has strict SMB parity
- unchanged exact replay has stable IOB parity
- no post-split mutable state copying occurs
- no logged future insulin-delivery events enter the emulated branch after split

Only after this gate passes should chart work be considered complete.

## Visualization follow-up work

Visualization tasks are follow-up work after replay-core acceptance. They are important for user trust, but they are not part of the branch contract itself.

### Phase 8: fix chart initialization and legend behavior

In `src/lib/charting.ts`:

- move `Emulated SMB` dataset construction into `main_chart_options`
- keep the same dataset id and series id in both initial render and live update path
- ensure `Emulated SMB` is included in the legend from the first render

This fixes the current issue where the user does not see emulated SMB in the graph or legend even when replay results contain emulated SMB outputs.

### Phase 9: fix basal graph semantics

Current basal graphing uses raw `result.rate`, which only reflects a newly issued command on a frame and not the effective active temp carried across later frames.

Instead:

- expose effective basal rate from replay state diagnostics for each branch
- chart the effective rate series for original and emulated branches

This should fix the current issue where emulated basal is only visible for the first couple of steps.

### Phase 10: revisit changed-settings IOB divergence

Only after unchanged parity is exact should we revisit the stronger-ISF test.

Then:

- rerun the stronger-ISF IOB regression
- compare original and emulated branch state frame-by-frame starting at the override frame
- identify the first frame where emulated IOB drops too aggressively

Likely causes to inspect:

- missing emulated insulin-delivery history
- duplicated or out-of-order replay history
- incorrect active temp carry-forward
- incorrect timeline cutoff at split
- glucose replay changes causing different determine-basal recommendations earlier than expected
- accidental omission or misapplication of fixed non-loop events that should remain identical in both branches

## File-level implementation targets

- `src/lib/replay/branch.ts`
  - make branch mode explicit
  - enforce post-split independence
  - stop original-to-emulated mutable state copying after split
  - codify split-boundary semantics
  - keep fixed non-loop event handling explicit and shared across both branches

- `src/lib/replay/branchRunner.ts`
  - keep branch frame execution pure and branch-local
  - expose any missing branch diagnostics needed for parity debugging

- `src/lib/types.ts`
  - extend replay diagnostics for effective basal and branch-state debugging

- `src/lib/charting.ts`
  - include emulated SMB in initial datasets and legend
  - graph effective basal instead of only command basal

- `src/lib/replay/validation.test.ts`
  - lock down exact replay parity invariants

- `src/lib/charting.test.ts`
  - lock down initial legend/series visibility and SMB graph parity

## Performance and maintainability notes

- Keep branch execution policy explicit rather than encoded through scattered booleans.
- Prefer a small number of clear execution modes over many local conditionals.
- Keep replay state immutable at branch boundaries to make drift debugging easier.
- Do not add chart-only hacks to hide replay-core drift; fix replay-core first, then graph the correct state.
- Regressions should focus on first divergence frame and exact event parity so failures are easy to diagnose.
- Avoid re-implementing the branch loop twice; keep one executor and inject policy.

## Definition of done

The work is complete when all of the following are true:

- unchanged exact replay produces the same SMB frames, timestamps, and doses as the logged data
- unchanged exact replay keeps emulated IOB aligned with original/logged IOB within tolerance
- no mutable original branch state is copied back into the emulated branch after the split
- changed-settings replay uses only emulated future insulin-delivery history after the split
- `Emulated SMB` is visible in the chart and legend on first render
- emulated basal remains visible across frames while a temp basal is still active
- stronger-ISF divergence can be debugged from a trusted unchanged baseline
