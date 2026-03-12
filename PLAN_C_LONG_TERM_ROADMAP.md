## Plan C Long-Term Roadmap

### Purpose

This roadmap describes the long-term execution path for evolving the emulator into a replay-native forward simulator under Plan C.

The main objective is to make original and emulated branches both derive from explicit replay state, so differences in SMB, temp basal, IOB, activity, BG, and predicted BG all come from the same branch replay model rather than a hybrid of logged future state and patched deltas.

### Current State

The project now has an initial Plan C foundation:

1. replay-oriented types exist in `src/lib/types.ts`,
2. replay-native modules exist in `src/lib/replay/`,
3. parsed logs carry replay metadata and fidelity information in `src/lib/readaapslog.ts`,
4. the UI can display replay fidelity in `src/lib/mainView.svelte`,
5. charting renders explicit original vs emulated outputs in `src/lib/charting.ts`.

This is a strong architectural start, but replay is still only partially event-driven and glucose replay is still simplified.

### Long-Term Goal

Reach a state where:

1. imported logs can provide enough seed data to replay the timeline with high fidelity,
2. both original and emulated branches use the same replay engine,
3. future glucose-status inputs are derived from replayed BG state rather than copied from logged future values,
4. charting and prediction overlays expose branch divergence clearly,
5. users can trust longer-range counterfactual results more than they can today.

### Stage 1: Richer Schema V2 Replay Inputs

#### Goal

Support imports that include the pre-window state needed for high-fidelity replay.

#### Why We Want This

The current v1 input format gives us loop frames and some treatment data, but not enough history to reconstruct true starting state. Without replay seed history, replay starts from an approximate state and can drift immediately.

This stage improves the truthfulness of the branch starting point.

#### What This Stage Should Add

1. richer `schemaVersion: 2` support in `src/lib/readaapslog.ts`,
2. fuller `replay.seed` payloads:
   - `history`
   - `history24`
   - active temp state
   - basal schedule
   - optional future schema fields for carbs, temp targets, suspends, resumes,
3. realistic fixtures under `src/lib/fixtures/`,
4. parser tests for complete seeded replay imports,
5. more accurate fidelity classification,
6. explicit provenance, coverage, and dedupe semantics for imported replay events.

#### Architectural Impact

- strengthens `ParsedAnalysisLog`
- reduces approximation in `runReplayEmulation()`
- allows replay state to start from imported history instead of inferred defaults

#### Expected Benefit

More trustworthy IOB/activity replay, especially immediately after override start and across longer windows.

#### Important Caveats

1. `exact` replay must only be claimed when required seed inputs are both present and actually used by runtime replay.
2. seeded `currentTemp` needs explicit anchoring rules; otherwise it should downgrade fidelity rather than silently improve it.
3. `history` and `history24` overlap rules must be defined up front to avoid double-counting insulin.

### Stage 2: Fully Event-Driven Original Branch Replay

#### Goal

Make the original branch use the same replay machinery as the emulated branch.

#### Why We Want This

Right now the emulator compares two branches that are produced differently:

1. original branch is still heavily anchored by imported step snapshots,
2. emulated branch is more replay-driven.

That asymmetry makes it hard to know whether differences come from the override or from different computation paths.

#### What This Stage Should Add

1. replay original branch from canonical imported events,
2. use event history to derive original branch temp state, IOB, activity, and other replay inputs,
3. compare original replay output against imported logged result as a validation signal,
4. reduce dependence on raw step-anchored `iobData` once replay state is available,
5. introduce a deterministic canonical timeline with explicit ordering, tie-breakers, and distinction between enacted vs inferred events.

#### Architectural Impact

- expands `src/lib/replay/branch.ts`
- likely introduces a clearer branch engine split such as:
  - original branch runner
  - emulated branch runner
  - branch comparison layer
- reduces the amount of replay logic coupled directly to imported step data

#### Expected Benefit

Much better correctness and a cleaner mental model: both branches come from the same engine, so branch comparison becomes meaningful.

#### Important Caveats

1. original replay should use enacted imported treatments in exact mode; inferred events from logged recommendations belong only to approximate mode.
2. this stage should not blur into glucose-state replay; Stage 3 remains responsible for causal glucose reconstruction.
3. branch replay must become incremental, with cursor-based timeline advancement and cached active temp/history windows.

### Stage 3: Richer Glucose Replay And `glucoseStatus` Reconstruction

#### Goal

Drive later loop inputs from replayed BG state rather than mostly logged future glucose-state metadata.

#### Why We Want This

Today the replay model updates the most important BG fields, but many derived glucose-status inputs still come from the real logged future. That means later determine-basal decisions are still partially influenced by reality instead of the emulated branch.

This is the main remaining gap between a replay-assisted emulator and a true forward simulator.

#### What This Stage Should Add

1. richer glucose-state derivation in `src/lib/replay/glucoseReplay.ts`,
2. reconstruction of more `glucoseStatus` fields over time,
3. a more principled way to derive trend, acceleration, and other downstream inputs from replayed BG series,
4. tests proving that later branch decisions respond to replayed BG state rather than copied logged inputs,
5. an explicit choice between absolute-forward replay and differential-anchored replay semantics.

#### Architectural Impact

- likely splits BG replay into:
  - BG integration,
  - glucose-status derivation,
  - branch glucose input adaptation
- moves more future-state causality into replay modules instead of leaving it in raw imported frames

#### Expected Benefit

Much better long-horizon replay fidelity and more trustworthy counterfactual SMB/temp behavior several steps after divergence.

#### Important Caveats

1. if future logged BG remains the anchor, this stage is still a differential replay model, not a full forward simulator.
2. `glucoseStatus` reconstruction must avoid passing whole future logged objects back into replay.
3. trend fields need explicit normalized units and explicit warm-up/seeding behavior.
4. both original and emulated branches should use the same glucose replay pipeline.

### Stage 4: Dual Original vs Emulated Prediction Visualization

#### Goal

Make branch differences visible and inspectable in the UI.

#### Why We Want This

The emulator is only useful if users can understand what changed. Branch-aware replay is much more valuable when users can click a point and inspect both original and emulated prediction families directly.

#### What This Stage Should Add

1. dual prediction overlays in `src/lib/charting/prediction.ts`,
2. explicit visual distinction between original and emulated IOB/ZT/UAM paths,
3. chart legends and labels that make branch provenance obvious,
4. tests for branch-aware dataset selection and prediction rendering,
5. a declarative overlay reconciliation model rather than imperative chart mutation.

#### Architectural Impact

- strengthens the display-model layer
- improves usability without changing replay correctness directly

#### Expected Benefit

Much better debugging and tuning UX. Users can see exactly how an override changes the projected trajectory.

#### Important Caveats

1. chart interaction should default to one active comparison to avoid visual overload.
2. detailed branch reasoning should live in a side panel or structured tooltip, not crowded markpoints on the plot.
3. overlay state should be per-chart instance, not shared module state.

### Stage 5: Exact/Approximate Replay Validation And Tooling

#### Goal

Make replay trust explicit and measurable.

#### Why We Want This

Even with a strong replay engine, some imported logs will still be incomplete. The emulator should say clearly what is exact, what is approximate, and where replay confidence is reduced.

#### What This Stage Should Add

1. richer fidelity diagnostics,
2. replay validation reports against imported logged results,
3. user-visible warnings for incomplete seeds or missing event classes,
4. regression fixtures that compare replay output against known golden logs,
5. stable machine-readable fidelity and validation codes.

#### Expected Benefit

Improves user trust and makes debugging replay inaccuracies much easier.

#### Important Caveats

1. validation must primarily compare logged results against the original replay branch, not a generic replay output.
2. fidelity should be based on structured coverage/completeness metadata, not the mere presence of some history.
3. tolerance policy and canonical internal units must be defined before reports are treated as meaningful.

### Why This Ordering Makes Sense

The stages are ordered to improve correctness in the most leveraged way first:

1. better data in,
2. better engine symmetry,
3. better future-state replay,
4. better visibility,
5. better trust and validation.

This ordering ensures we do not spend too much time polishing the UI before the replay engine becomes more trustworthy.

### Why We Want To Do Each Stage

#### Stage 1

Because replay quality depends on the starting state. If the seed is wrong, everything after it is less trustworthy.

#### Stage 2

Because branch comparisons only mean something if both branches are generated the same way.

#### Stage 3

Because future loop decisions depend on glucose-state features, not just insulin effect. Without this stage, long-horizon replay still leaks real-world future information.

#### Stage 4

Because the emulator must expose branch differences clearly for tuning and debugging.

#### Stage 5

Because users need to know what they can trust and why.

### Limitations And Risks

1. richer replay requires richer logs; some data may not always be available,
2. glucose replay can become complex quickly if too many derived fields are reconstructed naively,
3. the more exact replay becomes, the more important it is to keep test fixtures realistic and versioned,
4. performance must be watched as branch replay becomes more stateful and less step-local.

### Success Criteria

Plan C should be considered mature when:

1. seeded logs produce replay branches marked exact,
2. original replay closely reproduces imported logged results,
3. emulated IOB/activity/BG differences propagate causally across multiple future steps,
4. users can inspect original and emulated predictions side-by-side,
5. fidelity and limitations are clearly visible in the app.

### Recommended Immediate Focus

The next implementation focus should be:

1. Stage 1: richer schema-v2 fixtures and import handling,
2. Stage 2: fully event-driven original branch replay.

These two stages give the biggest improvement in replay correctness and make all later work more meaningful.
