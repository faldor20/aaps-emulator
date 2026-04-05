# Replay Performance Baseline

Phase 5 stores replay performance in `test-data/replay-perf-baseline.json` and measures the same seeded scenarios via `scripts/replay-perf-report.mjs`.

Commands:

- `corepack pnpm run perf:replay` prints a fresh baseline JSON for the current machine.
- `corepack pnpm run perf:replay:check` compares current replay/validation medians against `test-data/replay-perf-baseline.json`.

Behavior:

- The regression threshold is 20% against the committed baseline scenarios.
- If hostname, platform, arch, or Node version differ from the stored baseline machine, `perf:replay:check` exits non-zero and tells you to refresh the baseline explicitly instead of silently passing.
- The worker also enforces deterministic state-growth bounds for original/emulated treatment stores, validation arrays, and glucose sample buffers so perf checks also catch unbounded structure growth.

Current tracked scenarios:

- `seeded-exact`: `src/lib/fixtures/analysis-log.schema-v3.seeded.jsonl`
- `seeded-override`: `src/lib/fixtures/analysis-log.schema-v3.seeded.jsonl` with override replay enabled
- `temp-basal-exact`: `src/lib/fixtures/analysis-log.schema-v3.temp-basal.jsonl`
- `temp-basal-override`: `src/lib/fixtures/analysis-log.schema-v3.temp-basal.jsonl` with override replay enabled
- `partial-seed-validation-only`: `src/lib/fixtures/analysis-log.schema-v3.partial-seed.jsonl`
- `determine-only-validation-only`: `src/lib/fixtures/analysis-log.schema-v3.determine-only.jsonl`

When replay performance changes intentionally, regenerate the baseline on the reference machine and commit the updated `test-data/replay-perf-baseline.json`.
