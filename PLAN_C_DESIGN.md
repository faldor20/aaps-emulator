## Plan C Replay Architecture

### Goal

Move the emulator from a delta-patched replay helper to a replay-native two-branch simulator:

1. original branch = the logged timeline replayed from imported state,
2. emulated branch = the same starting state replayed forward with override-driven decisions,
3. emulated BG = a forward replay derived from original vs emulated insulin activity and ISF.

### Why This Exists

The previous emulator mixed logged future state with emulated insulin deltas. That made it hard to reason about correctness because future IOB could diverge while future BG, current temp state, and some display values still came from the original run.

Plan C fixes that by introducing explicit replay branches and making the future emulated state depend on prior emulated decisions.

### Architecture

#### Log Model

`src/lib/readaapslog.ts`

- Parses a richer `ParsedAnalysisLog` object.
- Preserves replay frames rather than only raw step inputs.
- Carries a replay seed and a fidelity summary.

Key types in `src/lib/types.ts`:

- `ParsedAnalysisLog`
- `ReplayFrame`
- `ReplaySeed`
- `ReplayFidelity`

#### Replay Core

`src/lib/replay/branch.ts`

- Owns the forward replay loop.
- Builds the original branch for every frame.
- Builds the emulated branch only once override mode begins.
- Recomputes branch IOB from replay history instead of patching logged `iobData`.
- Resolves current temp from branch history.

Key responsibilities:

1. seed branch history,
2. compute branch IOB/activity,
3. run determine-basal,
4. append synthetic replay events,
5. emit branch results plus fidelity metadata.

#### BG Replay

`src/lib/replay/glucoseReplay.ts`

- Computes BGI from activity and sensitivity.
- Integrates the difference between original and emulated BGI over time.
- Produces:
  - `emulatedBg`
  - `bgOffset`
  - `deltaBgi`
  - `activityDelta`
- Updates emulated `glucoseStatus` for later replayed steps.

Current formula:

- `bgi = -activity * sens * 5`
- `deltaBgi = emulatedBgi - originalBgi`
- cumulative BG offset is integrated with trapezoidal stepping between frames.

#### Replay Helpers

`src/lib/replayHistory.ts`

- Still owns normalization of replayed bolus and temp-basal events.
- Now also owns:
  - replay history sorting,
  - appending replay events,
  - deriving a seed from imported steps,
  - resolving effective current temp from branch history.

#### State Orchestration

`src/lib/mainState.ts`

- Reduced to store orchestration.
- Holds the parsed log object.
- Computes `results` by calling the replay engine.
- No longer owns the replay algorithm itself.

#### Presentation Layer

`src/lib/charting.ts`

- Renders explicit original vs emulated series.
- Shows:
  - observed BG,
  - emulated BG,
  - original eventual BG,
  - emulated eventual BG,
  - original IOB,
  - emulated IOB,
  - original activity,
  - emulated activity.

`src/lib/charting/prediction.ts`

- Uses the selected branch result data directly.
- Refreshes predictions from live result state.

### Data Flow

1. `parseLog()` reads imported analysis data into replay frames.
2. `initializeAapsState()` stores the parsed log and insulin config.
3. `results` calls `runReplayEmulation()`.
4. `runReplayEmulation()`:
   - replays the original branch,
   - replays the emulated branch once override begins,
   - computes BG replay deltas,
   - emits `EmulationResult[]`.
5. Charting renders those explicit branch outputs.

### Fidelity Model

Each result carries fidelity metadata.

- `exact`
  - replay seed history is present and trusted.
- `approximate`
  - replay seed history is missing and the simulator is bootstrapping from step-local imported state plus synthetic replay events.

Current implementation is intentionally conservative and typically marks v1 logs as approximate.

### Why This Is Good

1. It removes the hidden hybrid model where future state was partly logged and partly emulated.
2. It makes original vs emulated branches explicit, which is easier to understand and debug.
3. It gives temp basal, IOB, activity, and BG replay a single architectural home.
4. It scales better to richer imported logs because the branch model is already in place.
5. It makes chart semantics clear by rendering explicit original and emulated series.

### Limitations

1. Current `analysis.log` v1 data does not contain full replay seed history, so replay fidelity is approximate.
2. BG replay currently updates core glucose fields using the integrated activity delta model, but does not reconstruct every advanced glucose-derived metric perfectly.
3. Temp basal replay is synthetic and depends on determine-basal outputs rather than full enacted pump history.
4. Original branch replay currently prioritizes internal consistency with imported step state, not perfect reproduction of every logged downstream side effect.
5. A richer log schema with explicit replay seed records would improve accuracy substantially.

### Future Improvements

1. Add schema v2 log support with explicit replay seed history.
2. Replay more event types such as temp targets, suspends, resumes, and carbs.
3. Improve glucose-status reconstruction for later replayed steps.
4. Surface fidelity badges directly in the UI.
