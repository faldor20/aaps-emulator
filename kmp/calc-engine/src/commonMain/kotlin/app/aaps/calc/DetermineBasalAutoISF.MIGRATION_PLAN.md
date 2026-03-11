# DetermineBasalAutoISF Migration Plan

Source copied unchanged from:
- `~/Code/android/AndroidAPS/plugins/aps/src/main/kotlin/app/aaps/plugins/aps/openAPSAutoISF/DetermineBasalAutoISF.kt`

Goal:
- preserve upstream file structure, comments, naming, and control flow as much as possible
- make only the smallest changes required to compile and run inside `kmp/calc-engine`
- prefer vendoring/addition of missing AndroidAPS types into this repo over rewriting upstream code to different local types

Change marker convention for future edits:
- `// AAPS-EMU CHANGE: <short reason>`
- `// AAPS-EMU TODO: <follow-up needed>`

Planned minimal modifications

1. Package relocation only
- Change package from `app.aaps.plugins.aps.openAPSAutoISF` to shared package `app.aaps.calc`
- Add `// AAPS-EMU CHANGE: moved into shared calc-engine package`

2. Vendor missing AndroidAPS types first
- Prefer adding the imported AndroidAPS types to this repo so the copied file can keep its original imports and signatures.
- First-pass vendoring targets from the copied file imports:
  - `GlucoseUnit`
  - `APSResult`
  - `RT`
  - `ProfileUtil`
  - `AutosensResult`
  - `CurrentTemp`
  - `GlucoseStatus`
  - `IobTotal`
  - `MealData`
  - `OapsProfileAutoIsf`
  - `Predictions`
  - `BooleanKey`
  - `DoubleKey`
  - `Preferences`
- Prefer copying or recreating these under their original package names when possible, so `DetermineBasalAutoISF.kt` needs fewer edits.
- Add `// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type`

3. Preserve class and method body shape
- Keep class name `DetermineBasalAutoISF`
- Keep method names like `round_basal`, `calculate_expected_delta`, `enable_smb`, `setTempBasal`, `determine_basal`
- Avoid rewriting logic into new helper abstractions unless required for compilation

4. Remove DI and annotation dependencies with the smallest possible seam
- `Inject` / `Singleton` should not drive architecture in `calc-engine`
- Minimal-change preference:
  - strip only the annotations
  - keep constructor/property structure if possible
  - back injected dependencies with vendored compatibility implementations
- Add `// AAPS-EMU CHANGE: removed Android DI annotation for calc-engine portability`

5. Add compatibility implementations instead of rewriting call sites
- `ProfileUtil`
  - add a vendored/shared implementation exposing the methods used by this file
  - internally route to calc-engine formatting helpers
- `Preferences`
  - add a minimal implementation or adapter that serves only the keys read by this file
- `RT` / `APSResult`
  - add compatibility result types close to the AndroidAPS originals so the method body stays intact
- Add `// AAPS-EMU CHANGE: compatibility implementation added for calc-engine`

6. Replace only the truly non-portable internals behind vendored types
- Current upstream `Preferences` reads include:
  - activity ratio
  - steps active flag
  - steps inactive flag
- Minimal-change path:
  - keep the preference lookups in `DetermineBasalAutoISF.kt`
  - make the vendored `Preferences` implementation read from a calc-engine context/input object
- Add `// AAPS-EMU CHANGE: vendored preferences backed by calc-engine input`

7. Keep original imports and package names when that reduces edits
- Preferred default:
  - vendor compatibility types under original package paths such as:
    - `app.aaps.core.interfaces.aps.*`
    - `app.aaps.core.interfaces.profile.*`
    - `app.aaps.core.keys.*`
    - `app.aaps.core.keys.interfaces.*`
- Benefit:
  - fewer edits in copied source
  - easier future upstream diffing
- Cost:
  - more compatibility files in the repo

8. Replace unsupported time/platform helpers only where necessary
- `Instant` / `ZoneId` may still be usable in KMP depending on target support; if not, replace only that section with an injected/current-minute input
- Add `// AAPS-EMU CHANGE: platform time helper replaced for KMP compatibility`

9. Keep comments intact
- Do not remove or rewrite upstream comments unless the affected code must change
- If a block changes, place the marker comment directly above the changed line/block

10. Bridge exports after file compiles
- Once the copied file is adapted, point JS exports to this class/file directly rather than the separate reconstructed engine
- Keep wrapper glue minimal

Recommended execution order

1. Create vendored compatibility DTOs/types first
2. Create vendored compatibility implementations (`ProfileUtil`, `Preferences`, `RT`) second
3. Edit copied file only for package/annotation/platform-only seams
3. Compile
4. Fix remaining compile errors with the smallest possible localized changes
5. Switch exporter/wrapper to the copied class
6. Only then remove or deprecate `DetermineBasalEngine.kt`

Files likely to change next
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/DetermineBasalAutoISF.kt`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/core/interfaces/aps/*`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/core/interfaces/profile/*`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/core/keys/*`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/core/keys/interfaces/*`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/DetermineBasalModels.kt`
- `kmp/calc-engine/src/commonMain/kotlin/app/aaps/calc/CalcSupport.kt`
- `kmp/calc-engine/src/jsMain/kotlin/app/aaps/calc/js/Exports.kt`
- possibly small compatibility helpers under original package paths
