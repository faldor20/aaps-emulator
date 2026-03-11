# Strict Insulin Model Port Plan

Goal:
- replace the current loose insulin peak handling in `IobEngine` with a stricter AndroidAPS-style insulin model layer
- resolve insulin type, DIA, and peak once and use that resolved config everywhere in IOB and downstream prediction code
- prefer a small compatibility resolver first, then tighten the public API later

## Why this is needed

Current gaps:
- `IobProfile` exposes `insulinModel`, `insulinPeakTime`, and `useCustomPeakTime`, but the engine mostly ignores them
- `IobEngine` currently infers peak from ad hoc string checks in `resolvePeak`
- DIA is used directly from `profile.dia` instead of a resolved/clamped insulin config
- `DetermineBasalAutoISF.kt` still hardcodes `insulinPeakTime = 90`

AndroidAPS source of truth:
- insulin enum: `~/Code/android/AndroidAPS/core/interfaces/src/main/kotlin/app/aaps/core/interfaces/insulin/Insulin.kt`
- base insulin math and DIA clamp: `~/Code/android/AndroidAPS/plugins/insulin/src/main/kotlin/app/aaps/plugins/insulin/InsulinOrefBasePlugin.kt`
- rapid preset: `~/Code/android/AndroidAPS/plugins/insulin/src/main/kotlin/app/aaps/plugins/insulin/InsulinOrefRapidActingPlugin.kt`
- ultra-rapid preset: `~/Code/android/AndroidAPS/plugins/insulin/src/main/kotlin/app/aaps/plugins/insulin/InsulinOrefUltraRapidActingPlugin.kt`
- free-peak preset/config: `~/Code/android/AndroidAPS/plugins/insulin/src/main/kotlin/app/aaps/plugins/insulin/InsulinOrefFreePeakPlugin.kt`
- Lyumjev preset: `~/Code/android/AndroidAPS/plugins/insulin/src/main/kotlin/app/aaps/plugins/insulin/InsulinLyumjevPlugin.kt`
- config object shape: `~/Code/android/AndroidAPS/core/data/src/main/kotlin/app/aaps/core/data/model/ICfg.kt`

## Port targets

### 1. Add strict internal insulin types

Create an internal enum mirroring AndroidAPS:
- `UNKNOWN`
- `OREF_RAPID_ACTING`
- `OREF_ULTRA_RAPID_ACTING`
- `OREF_FREE_PEAK`
- `OREF_LYUMJEV`

This should become the only model type used inside the calc engine.

### 2. Add a resolved insulin config object

Add an internal resolved config similar to AAPS `ICfg`.

Recommended fields:
- `type`
- `label`
- `diaHours`
- `peakMinutes`
- `insulinEndTimeMs`

Optional convenience fields:
- `sourceModelString`
- `usedCustomPeak`
- `wasDiaClamped`

The rest of the IOB engine should consume this resolved object instead of raw profile fields.

### 3. Centralize profile-to-insulin resolution

Add a single resolver that converts current profile input into the strict internal config.

Inputs to resolve from:
- `IobProfile.insulinModel`
- `IobProfile.insulinPeakTime`
- `IobProfile.useCustomPeakTime`
- `IobProfile.dia`

Resolution rules:
- rapid => peak `75`
- ultra-rapid => peak `55`
- Lyumjev => peak `45`
- free-peak => use custom peak from input/config
- unknown => fall back to rapid-acting unless a better explicit default is added

Important rule:
- model selection is profile-global, not inferred from bolus type strings

### 4. Port DIA handling behind the resolver

Replace direct `profile.dia` usage with resolved/clamped DIA.

Places to update first:
- bolus IOB path
- temp basal IOB path
- extended bolus IOB path
- zero-temp branch

Initial compatibility recommendation:
- use a fixed emulator-side minimum DIA seam first
- if needed later, port broader AndroidAPS `HardLimits.minDia()` behavior

### 5. Remove ad hoc peak guessing from `IobEngine`

Delete the current local `resolvePeak` behavior once the resolved insulin config is in place.

After the port:
- `calculateBolusContribution` should use resolved insulin config
- temp basal and extended bolus paths should use the same resolved DIA/peak source
- no IOB math should read raw insulin model strings directly

### 6. Fix downstream consumers that still hardcode peak assumptions

`DetermineBasalAutoISF.kt` currently hardcodes `insulinPeakTime = 90`.

That should be replaced with the same resolved insulin config used by `IobEngine`, otherwise:
- IOB math and prediction code can disagree
- selected insulin model parity is incomplete

## Public API migration

Recommended two-step approach:

### Step A: internal strictness first
- keep the current exported profile fields temporarily
- resolve them immediately into the strict internal insulin config
- do not let calculation code depend on raw strings anymore

### Step B: public API cleanup second
- replace `insulinModel: String` with a stricter exported enum or config object
- make free-peak explicit instead of overloading `useCustomPeakTime`
- keep string compatibility only in adapter code if needed

Since interface churn is acceptable for this repo, Step B can happen quickly after Step A is stable.

## Tests to add

Add focused parity tests for:
- rapid uses peak `75`
- ultra-rapid uses peak `55`
- Lyumjev uses peak `45`
- free-peak uses configured custom peak
- DIA below minimum is clamped
- different insulin models produce different activity/IOB curves for the same bolus
- downstream peak consumers no longer hardcode `90`

Recommended test style:
- model resolution unit tests
- small golden curve comparisons for a single bolus at fixed timestamps
- one downstream consistency test showing IOB and prediction code use the same resolved model

## Implementation order

1. Add internal insulin enum
2. Add resolved insulin config object
3. Add profile-to-config resolver
4. Switch all `IobEngine` paths to resolved DIA/peak
5. Remove local peak guessing
6. Update downstream hardcoded peak usage in `DetermineBasalAutoISF.kt`
7. Add parity tests
8. Tighten the exported API

## Non-goals for the first pass

- mixed insulin models per historical bolus
- full AndroidAPS DI/plugin architecture
- full port of AndroidAPS `HardLimits` unless required
- preserving old emulator/UI compatibility

## Recommended default decisions

- keep insulin model selection profile-global
- use a fixed minimum DIA seam first
- treat free-peak as an explicit insulin type, not just a boolean/custom-peak override
- move all compatibility handling to the input adapter layer, not the IOB core
