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

- `real-v2-analysis`: schema-v2 segment extracted from `test-data/analysis.log`
- `golden-multi-frame-exact`: `src/lib/fixtures/golden/multi-step-divergence.jsonl`
- `golden-multi-frame-override`: `src/lib/fixtures/golden/multi-step-divergence.jsonl` with override replay enabled
- `seeded-fixture`: `src/lib/fixtures/analysis-log.schema-v2.seeded.jsonl`
- `golden-seeded-exact`: `src/lib/fixtures/golden/seeded-exact.jsonl`

When replay performance changes intentionally, regenerate the baseline on the reference machine and commit the updated `test-data/replay-perf-baseline.json`.
