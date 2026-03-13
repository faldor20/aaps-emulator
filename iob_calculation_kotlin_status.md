
I committed the current scoped progress as `4b3a8d5` with message `start Kotlin replay IOB migration`.
What that next step means:
- “Port the remaining legacy history semantics that affect replay IOB parity into the Kotlin-side bridge or engine” means the Kotlin replay IOB path still does not behave exactly like the old AAPS/JS history-driven path for some logs, even though it now runs through `src/lib/kmp/calcEngine.ts`.
- Right now we convert canonical replay history into Kotlin `IobBolus` and `IobTempBasal` inputs and call the Kotlin IOB engine, but the old JS path did more than that:
  - it interpreted raw history with extra semantics in `src/lib/aaps/iob/history.js`
  - it created synthetic future zero-temp handling
  - it carried `lastTemp`
  - it had history-shaping behavior around temp durations, cancellation, overlap trimming, and other AAPS-specific quirks
- Some of that has been approximated in the new bridge, but not all of it. That is why replay validation is still off on real logs.
In practical terms, “port the remaining semantics” likely means identifying and migrating these behaviors:
1. Temp-basal shaping semantics
- The legacy path does not treat every temp basal as a simple standalone interval.
- It adjusts overlapping temp basals, trims earlier ones when later ones start, and handles cancel-style records.
- Kotlin currently assumes the temp-basals it receives are already canonical enough.
- If the imported replay history still encodes AAPS-style edge cases, Kotlin needs either:
  - a preprocessing layer that canonicalizes them exactly like AAPS, or
  - those rules moved into the Kotlin engine itself.
2. Zero-temp branch parity
- The old JS IOB path computes both:
  - the normal branch
  - a future zero-temp branch used for `iobWithZeroTemp`
- I recreated that in the bridge, but only at a high level.
- The exact timing, duration, and interaction with current temps may still differ from the legacy behavior.
- Since determine-basal expects `iobWithZeroTemp` to be present and internally consistent, even small mismatches can change dosing.
3. Current-temp and active-temp interpretation
- The old path implicitly carried some “what temp is active right now” meaning through history processing.
- Replay currently derives active temp in TS via `src/lib/replayHistory.ts` and then separately rebuilds IOB from history.
- If Kotlin is going to be the source of truth, the interpretation of active temp, truncated temp duration, and replay anchor state needs to match exactly.
4. History window semantics
- The old flow treated `history` and `history24` with particular intent.
- The current Kotlin replay path mostly works from the canonical event set we pass it.
- If real parity depends on distinctions between immediate replay history and wider 24h context, those distinctions need to be preserved explicitly in the Kotlin-side contract.
5. AAPS-specific normalization rules
- Legacy `history.js` contains AAPS behavior, not just generic insulin math.
- Anything there that changes the effective insulin event stream before IOB calculation is part of parity-critical behavior.
- The final state should not rely on JS for that logic, so those rules either need to be:
  - reimplemented in Kotlin, or
  - expressed as a deterministic TS canonicalization layer that is intentionally dumb and fully specified.
Why parity matters before removing inferred logged-treatment replay:
- `src/lib/replay/timeline.ts` currently injects inferred treatments from logged determine-basal outputs for approximate logs.
- That is effectively a crutch: when replay seed coverage or replay semantics are incomplete, those inferred events keep the original replay closer to logged behavior.
- If we remove that too early:
  - v1 / approximate logs can collapse to zero or undercounted IOB
  - original replay can drift badly from logged outputs
  - emulated-vs-original divergence becomes noisy and less meaningful
- So “only after parity is good enough” means:
  - the Kotlin replay/history path must reproduce original replay IOB well enough from imported canonical history alone
  - then logged outputs can become validation-only, which is the architectural goal
What “good enough parity” should mean:
- On seeded real logs, original replay IOB should match logged IOB within your replay tolerances.
- Original replay validation should pass without needing inferred logged-result treatments.
- No-settings-change emulated replay should stay aligned with original replay.
- Approximate logs should show degraded fidelity warnings because coverage is incomplete, not because runtime invents missing dosing from logged outputs.
So the sequence is:
1. Finish migrating legacy replay-history semantics into Kotlin-side replay IOB behavior.
2. Prove original replay IOB parity on real logs and seeded fixtures.
3. Then remove inferred-treatment injection from `src/lib/replay/timeline.ts`.
4. After that, logged determine-basal outputs are validation only, not runtime inputs.
One important note:
- The commit only included the scoped migration files.
- There are still unrelated working tree changes present, including `.opencode/*`, `REPLAY_SEED_SPEC.md`, `src/lib/aaps/iob/history.js`, `src/lib/replay/branch.test.ts`, and `src/lib/replay/validation.test.ts`, which I intentionally did not include in this commit.
If you want, I can next make a concrete sub-plan for the parity work itself: which legacy `history.js` behaviors to port first, and how to verify each one against the real log.
