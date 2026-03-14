# Analysis Log V3 Phase 1 Implementation Report

## Outcome

Phase 1 now enforces a v3-only `analysis.log` import and replay-validation path.

Completed:
- parser/import/runtime gating is schema-v3 only
- active v1/v2 compatibility code and fixtures were removed from the runtime-facing paths
- validation/reporting and replay perf tooling were rebaselined on v3 fixtures
- unsupported v3 event families remain parseable for diagnostics but block exact runtime replay

## Implemented In This Phase

- `src/lib/readaapslog.ts` rejects schema v1/v2 inputs with explicit v3-required errors
- runtime eligibility is controlled by `src/lib/replay/runtimeContract.ts` and only allows `exact_replay_supported` for the current supported v3 seed/event contract
- replay seed handling now requires the nested v3 seed shape instead of legacy alias fields
- current temp anchoring uses actual canonicalized seed state instead of hardcoded safe-anchor assumptions
- reporting/perf scripts use only v3 fixtures and no longer extract schema-v2 segments
- active sample and regression fixtures under `src/lib/fixtures/` are v3-only

## Runtime Status

- runtime modes are `exact_replay_supported` and `validation_only_unsupported`
- exact replay currently supports the implemented v3 seed plus top-level bolus/temp-basal replay path
- foundational v3 families such as fixed events, glucose events, pump enact events, and extended bolus records are imported for diagnostics and later phases, but they currently force `validation_only_unsupported`
- unsupported logs remain available for validation/reporting rather than approximate runtime replay

## Major File Areas Changed

- `src/lib/readaapslog.ts`
- `src/lib/types.ts`
- `src/lib/analysis/`
- `src/lib/replay/runtimeContract.ts`
- `src/lib/replay/validation.ts`
- `src/lib/replay/perf.ts`
- `scripts/replay-validation-report.mjs`
- `scripts/replay-perf-report.mjs`
- `scripts/replay-perf-worker.ts`
- `src/lib/fixtures/`

## Verification

Targeted replay/parser/reporting/perf coverage passes after the v3-only cleanup.

- parser rejects v1/v2 and accepts supported v3 fixtures
- validation report CLI passes on v3 fixtures
- replay perf baseline/check passes on the current v3 scenario set

## Final End State

- active import/runtime behavior is v3-only
- active fixture namespaces are v3-only
- runtime no longer attempts v2 compatibility or fallback replay behavior
- validation/reporting reflects the current v3 replay contract
