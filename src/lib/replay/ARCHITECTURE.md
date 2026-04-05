# Replay Architecture

## Purpose

The replay system re-executes determine-basal frame by frame from imported AAPS logs.

It has two jobs:

- validate that the imported replay seed and frame inputs are sufficient to reproduce the logged AAPS behavior
- simulate a counterfactual future after a split point when the user changes settings

Those jobs share the same branch runner, but they use different execution policies.

## Mental model

Replay starts from an imported runtime contract:

- replay seed history
- replay seed history24
- replay seed current temp
- replay seed basal profile
- canonical top-level replay events
- determine-basal frames

From that contract replay builds two branches:

- `original`: reproduces the logged world
- `emulated`: starts from the same split snapshot and then evolves independently

Unchanged settings should stay aligned because the emulator is correct, not because mutable state was copied from the original branch after the split.

## Module map

- `runtimeContract.ts`
  - decides whether a parsed log is safe for runtime replay
  - narrows the parsed log into the runtime contract the branch runner trusts

- `timeline.ts`
  - turns canonical events into an ordered replay timeline
  - separates events that occur before a frame from events that occur exactly on the frame boundary

- `branchRunner.ts`
  - owns single-branch execution
  - rebuilds current temp and IOB from replay history
  - runs determine-basal
  - appends branch-emitted loop dosing for the emulated branch

- `branch.ts`
  - orchestrates original + emulated replay across all frames
  - controls split semantics, replay mode selection, and execution policy

- `glucoseReplay.ts`, `glucoseHistory.ts`, `glucoseStatus.ts`
  - maintain branch-local glucose history
  - derive replayed glucoseStatus fields
  - project branch-specific glucose paths when replay intentionally diverges

- `branchComparison.ts`, `validation.ts`
  - compare replay outputs to logged results and to each other
  - summarize parity and drift for tests and UI

- `fidelity.ts`
  - converts import diagnostics into a user-facing fidelity label

## Core data flow

1. `parseLog(...)` builds canonical replay data.
2. `buildReplayRuntimeContract(...)` decides whether runtime replay is supported.
3. `buildCanonicalReplayTimeline(...)` produces ordered loop-controlled dosing entries.
4. `createInitialBranchState(...)` creates mutable branch state from the replay seed.
5. `runReplayEmulation(...)` iterates through replay frames.
6. For each frame, `runBranchFrame(...)`:
   - advances branch history to the frame boundary
   - rebuilds current temp and IOB from branch-local history
   - optionally substitutes replay-derived glucose inputs
   - runs determine-basal
   - appends emitted loop dosing to the emulated branch state
7. `buildReplayValidationReport(...)` reduces the results into parity and divergence summaries.

## Why replay rebuilds IOB

Replay does not trust the logged IOB snapshots as its source of truth.

Instead it rebuilds IOB from replay history. That is what makes replay useful as a validator: if treatment ingestion, ordering, temp carry-forward, or split semantics are wrong, the IOB drift becomes visible instead of being silently masked.

## Split semantics

The split frame is the first frame where `frame.input.currentTime >= overrideStartTime`.

The split clone happens immediately before determine-basal runs on that frame.

That means:

- the split-frame determine-basal decision is post-split for both branches
- the cloned state contains only history established before that decision
- same-timestamp logged timeline entries are not pre-applied before the split-frame decision

To achieve that ordering replay applies timeline entries in two phases:

- entries with `previousTime < entry.time < frameTime` are applied before the frame
- entries with `entry.time === frameTime` are applied after the frame

This is unusual, but it prevents same-timestamp dosing from contaminating the decision that is supposed to produce that dosing.

## Branch independence contract

Before split both branches may read the same imported seed and immutable frame inputs.

After split the following must remain branch-local:

- treatment store
- applied treatment list
- active temp state
- glucose replay state
- IOB/activity evolution
- emitted SMB/temp basal decisions
- validation history

The code deep-clones branch state at the split so accidental post-split aliasing is detectable and testable.

## Loop-controlled vs fixed non-loop events

Replay distinguishes between:

- loop-controlled insulin-delivery events
  - SMB boluses
  - temp basals
- fixed non-loop events
  - user boluses
  - carbs
  - temp targets
  - profile switches
  - other exogenous therapy/context events

Only loop-controlled dosing may diverge after split.

Fixed non-loop events are shared facts from the log. Both branches should see them identically unless the product later adds explicit support for counterfactually editing them.

At the moment `timeline.ts` models loop-controlled dosing only. The fixed non-loop event concept already exists at the contract level, but it is intentionally kept separate so future work does not accidentally mix exogenous events into branch-local loop history.

## Replay modes

`branch.ts` chooses a replay execution mode:

- `parity`
  - no post-split emulated input differs from original inputs
  - unchanged replay should naturally match the logged/original branch
- `counterfactual`
  - some post-split emulated input differs, usually through profile overrides
  - the emulated branch is expected to diverge because its inputs changed

Mode selection is based on input divergence, not merely on the presence of an override object.

## Why there is one branch runner

Replay intentionally uses one shared branch executor with policy differences rather than two separate replay loops.

Why:

- less structural drift between original and emulated execution
- easier reasoning about what is shared vs policy-specific
- tests can focus on branch policy differences rather than duplicated control flow

The key abstractions are:

- branch execution policy
  - whether logged loop dosing is ingested
  - whether overrides are applied
- branch input policy
  - whether a frame uses original logged inputs or overridden emulated inputs
- split/cloning helper
  - how the split snapshot is created and kept independent

## Glucose replay design

The original branch is anchored to observed glucose from the log.

The emulated branch can project its own glucose path by carrying forward the difference in insulin effect between branches. Replay keeps a branch-local glucose sample history and re-derives the subset of `glucoseStatus` that determine-basal actually reads.

This is intentionally narrower than trying to reproduce every upstream sensor field exactly. The goal is to drive determine-basal with coherent branch-local glucose inputs, not to become a full CGM simulator.

## Validation design

Validation answers three distinct questions:

- does the original branch match the logged result?
- when unchanged, does the emulated branch stay aligned with the original?
- when changed, where does the emulated branch first diverge and why?

That is why replay results carry both output values and state-footprint diagnostics. The diagnostics are not meant to serialize the whole replay state; they exist so tests can locate the first divergence frame quickly.

## Charting implications

Replay emits two broad kinds of information:

- point-in-time determine-basal outputs such as `units`, `rate`, and `eventualBG`
- carried-forward branch state such as effective basal and replayed IOB

The chart must prefer branch state where continuity matters. Plotting raw `rate` alone makes an active temp basal look like it only existed on the frame where it was issued. That is why `branchRunner.ts` exposes `effectiveBasalRate`.

## Current limitations and boundaries

- runtime replay currently models canonical loop-controlled dosing entries, while fixed non-loop event handling remains a contract-level distinction that future work will wire through more explicitly
- replay fidelity and runtime support are separate concepts; a log can be replayable while still carrying approximation warnings
- diagnostics are intentionally compact to avoid O(n^2) copying and large debug payloads during long runs

## How to extend replay safely

When changing replay behavior:

1. preserve original/emulated branch independence after split
2. decide whether the new input/event is loop-controlled or fixed non-loop
3. extend the shared branch executor rather than adding a second executor
4. add or update exact-parity validation tests first
5. only then add counterfactual behavior and chart updates

If a change makes unchanged replay pass only because state was copied from original to emulated, it is hiding a replay bug rather than fixing one.
