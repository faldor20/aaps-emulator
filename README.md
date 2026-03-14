# AAPS emulator
A very experimental and in-dev web ui for emulating autisf to assist users tune their loop.

## Input format
This emulator now imports only AndroidAPS `analysis.log` exports.

- Enable the `ANALYSIS` log option in AndroidAPS before collecting data.
- Import `analysis.log` directly, or a zip export that contains `analysis.log`.
- The importer still parses JSON Lines records with `schemaVersion: 1` and `schemaVersion: 2`.
- Supported events today are `aps.determine_basal`, `treatment.bolus`, `treatment.temp_basal`, and `replay.seed`.
- Only `schemaVersion: 2` with imported `replay.seed` data can execute runtime replay.
- Runtime replay is v2-only and runs only when `buildReplayRuntimeContract(parsedLog)` yields `exact_replay_supported`.
- Logs that fail the runtime contract remain parseable for diagnostics and report `validation_only_unsupported` with stable reason codes.
- Legacy plain-text AndroidAPS logs are no longer supported.

## Runtime Replay Contract

- Runtime modes are `exact_replay_supported` and `validation_only_unsupported`.
- Exact replay requires `schemaVersion: 2`, at least one determine-basal frame, imported `replay.seed`, `history`, `history24`, `currentTemp`, and `basalprofile`.
- Runtime replay never falls back to inferred treatments from logged determine-basal outputs.
- Parse-only fallback seeds are no longer constructed on the runtime path.
- Schema sufficiency decision for the current implementation is `current_v2_seed_sufficient` for the frozen runtime contract above; unsupported logs are rejected at runtime instead of approximated.
- When no temp basal is active, replay must rebuild a neutral `currentTemp` from the branch-local/profile basal schedule at the target timestamp; prefer the active frame/profile `basalprofile`, then `current_basal`, and only fall back to imported seed schedule if frame-local schedule data is missing.
- Seeded duration-0 neutral temps with a misleading zero rate must be canonicalized back to the scheduled/profile basal whenever schedule data is available, so replay never treats `rate: 0` as the neutral no-temp state.

## Sample fixture
For parser development and regression testing, see `src/lib/fixtures/analysis-log.sample.jsonl`.

## Developing
**This project uses pnpm not npm, ensure you have it installed** 
Once you've created a project and installed dependencies with `pnpm install` start a development server:

```bash
pnpm run dev

# or start the server and open the app in a new browser tab
pnpm run dev -- --open
```

## Building

To create a production version of your app:

```bash
pnpm run build
```

You can preview the production build with `pnpm run preview`.

> To deploy your app, you may need to install an [adapter](https://kit.svelte.dev/docs/adapters) for your target environment.
