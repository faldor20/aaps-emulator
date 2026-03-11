## Fix Plan

### Scope

Address the correctness issues found in the emulator-specific override path, not the upstream-derived insulin activity or AutoISF formulas.

### Problems To Fix

1. The override flow does not fully recompute activity-driven effects.
   - Evidence: `src/lib/mainState.ts` contains explicit TODOs saying activity and BG impact are not calculated properly.
   - Impact: emulated comparisons can report misleading downstream behavior even when IOB deltas are correct.

2. The zero-temp branch contains a misspelled property access.
   - Evidence: `iobwitactivityhzerotemp` is referenced instead of the actual `iobwithzerotemp` object.
   - Impact: zero-temp basal IOB adjustments can become `undefined` and corrupt the emulated result.

### Implementation Plan

#### Phase 1: Stabilize the current override path

1. Fix the typo in the zero-temp merge path.
   - Replace the invalid property access with the correct nested object reference.
   - Audit nearby zero-temp property names for the same naming mistake.

2. Normalize the temporary delta object shape.
   - Use one canonical property name for the zero-temp delta object.
   - Keep the same casing as the existing upstream-style `iobWithZeroTemp` data model where possible.

3. Add focused tests around the merge logic.
   - Cover the difference object creation.
   - Cover the final merge back into `newStep.iobData`.
   - Include a zero-temp case so the typo cannot regress silently.

#### Phase 2: Fix activity/BGI handling in the emulator result

1. Decide the intended model for emulated activity.
   - Preferred approach: derive activity entirely from the recalculated emulated IOB arrays instead of partially patching the original values.
   - Avoid mixing original and recomputed activity unless there is a clear reason and a test proving equivalence.

2. Replace the current partial activity patching with a coherent calculation.
   - Recompute both original and emulated IOB/activity arrays from treatments.
   - Compute deltas once.
   - Apply those deltas consistently to `iob`, `basaliob`, `activity`, and `iobWithZeroTemp`.

3. Revisit the displayed emulated `bgi` value.
   - Confirm whether it should use `sens`, `sensitivityRatio`, or the final variable sensitivity used by determine-basal.
   - Match the same formula used by the core algorithm: `bgi = -activity * sens * 5`.
   - Preserve sign conventions so the charted value means the same thing as the algorithm output.

#### Phase 3: Verify behavior against the real algorithm

1. Add comparison tests using a known determine-basal step.
   - Start from a logged step.
   - Apply a small treatment delta.
   - Assert that emulated IOB and activity move in the expected direction.

2. Verify zero-temp predictions remain internally consistent.
   - Ensure `iobWithZeroTemp` stays defined.
   - Ensure the merged values remain numeric at every prediction tick.

3. Run the existing IOB suite plus new override-path tests.
   - Existing target: `src/lib/aaps/testscript.test.js`.
   - Add a dedicated test file for `mainState.ts` merge behavior if unit-testing the store is practical.

### Suggested Order Of Work

1. Fix the typo and naming inconsistency.
2. Add regression tests for the merge path.
3. Correct the activity recomputation model.
4. Correct the displayed BGI formula/sign if needed.
5. Validate against logged real-world steps.

### Non-Goals

1. Do not modify the core insulin activity formulas in `src/lib/aaps/iob/calculate.js` unless new evidence shows a deviation from upstream OpenAPS behavior.
2. Do not change the AutoISF `bg_off` formula in JS or Kotlin unless a separate unit-handling bug is proven in the internal data model.

### Validation Checklist

1. All values in merged `iobData` and `iobWithZeroTemp` remain numeric.
2. Emulated activity changes track treatment changes in the same direction as emulated IOB.
3. Displayed emulated BGI uses the same sign convention as determine-basal.
4. Existing IOB tests still pass.
5. New targeted regression tests pass.

### Deliverables

1. Fixed merge logic in `src/lib/mainState.ts`.
2. Regression tests for the override path.
3. Short follow-up note in this file or the PR summary describing the chosen activity/BGI model.

### Follow-up Note

The emulator override path now treats recalculated synthetic treatments as bolus-only deltas. That means the recomputed `iobWithZeroTemp` branch is mirrored from the recalculated main IOB/activity values before the delta merge, which keeps zero-temp predictions defined and numerically aligned with the override delta model.

Displayed emulated `bgi` now follows the same sign convention as determine-basal: `bgi = -activity * variable_sens * 5`, using the result field that already carries the algorithm's effective sensitivity.