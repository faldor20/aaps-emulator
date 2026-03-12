# AAPS emulator
A very experimental and in-dev web ui for emulating autisf to assist users tune their loop.

## Input format
This emulator now imports only AndroidAPS `analysis.log` exports.

- Enable the `ANALYSIS` log option in AndroidAPS before collecting data.
- Import `analysis.log` directly, or a zip export that contains `analysis.log`.
- The importer supports JSON Lines records with `schemaVersion: 1` and `schemaVersion: 2`.
- Supported events today are `aps.determine_basal`, `treatment.bolus`, `treatment.temp_basal`, and `replay.seed`.
- `schemaVersion: 2` can include replay seed history for higher-fidelity Plan C replay.
- Legacy plain-text AndroidAPS logs are no longer supported.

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
