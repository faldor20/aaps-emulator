# Replay Validation Real Log Design

## Goal

Make the existing replay validation CLI test use the real `test-data/analysis-v3.log` input so we verify replay works on production-shaped analysis data, not only on synthetic JSONL fixtures.

## Scope

- Update one existing integration-style test in `scripts/replay-validation-report.test.mjs`.
- Keep the small synthetic fixture tests in place for fast, targeted coverage.
- Do not migrate all replay tests to the real log in this change.

## Recommended Approach

Modify the first JSON-mode test in `scripts/replay-validation-report.test.mjs`, currently named `reports emulated divergence when an override scenario is supplied`.

That test should stop exercising the synthetic override-divergence fixture and instead become a baseline replay-support smoke test for `test-data/analysis-v3.log`.

This keeps the real CLI entrypoint under test while shifting one existing integration assertion toward production-shaped data. The second text-mode test in the file should stay synthetic and unchanged.

For this change, losing the current override-divergence assertion in that first test is acceptable. The immediate goal is to prove replay works on the real log. If override-specific real-log coverage is needed later, it can be added as a separate test.

## Test Behavior

The updated test should:

- execute `scripts/replay-validation-report.mjs` against `test-data/analysis-v3.log`
- request JSON output so assertions remain structured and stable
- pass no override flags; this is a baseline replay support test, not an emulated divergence scenario
- assert the log parses and produces a replay validation report
- assert runtime replay is supported for this log
- assert replay produced frame output, proving the worker ran real replay instead of only returning an unsupported validation shell

## Assertions

The test should prefer durable assertions over brittle full-report snapshots.

Required assertions:

- `report.runtime.mode === 'exact_replay_supported'`
- `report.frames.length > 0`
- `report.frames.some((frame) => frame.originalVsLogged?.hasReference === true)`

Optional assertions if already stable for this log:

- summary parity or emulation status fields
- presence or absence of specific warning sections

The test should avoid asserting exact frame counts or exact drift numbers unless the real log is already known to be stable enough for that level of strictness.

## Minimal Code Changes

Expected implementation should stay small:

- change the fixture path used by the existing integration test
- remove the override CLI arguments from that test
- adjust assertions so they match the real log's supported replay behavior
- only change the CLI or worker if the current path incorrectly assumes `.jsonl` fixtures in a way that blocks valid `.log` inputs

## Error Handling

If the real log reveals that the CLI currently rejects `.log` inputs or emits a different report shape than the synthetic fixture path, fix only the narrow compatibility issue needed for the existing replay validation path to handle the real file.

Treat `report.runtime.mode !== 'exact_replay_supported'` for `test-data/analysis-v3.log` as a bug in scope for this change. The implementation may fix parser or CLI wiring issues needed to reach supported replay, but it should not relax runtime support rules or add fallback behavior that masks replay failures.

## Performance And Maintainability

- Keep the real-log coverage to a single integration test so the suite stays reasonably fast.
- Preserve the synthetic fixture tests as the primary place for detailed edge-case expectations.
- Reuse the existing CLI report path instead of introducing a second real-log-only harness.

## TDD Plan

1. Update the integration test to target `test-data/analysis-v3.log` and assert supported replay.
2. Run that test and confirm it fails for the expected reason.
3. Make the minimal implementation or harness fix needed.
4. Re-run the focused test until green.
5. Run the relevant replay validation test file to ensure no regression in neighboring assertions.

## Out Of Scope

- replacing all replay fixtures with the real log
- broad replay test refactors
- snapshotting the full real-log report
- changing replay algorithms or tolerance policy unless required to make the current code handle the real log correctly
