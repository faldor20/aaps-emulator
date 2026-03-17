# Android V3 Output Report

## Purpose

This report describes why the current Android-emitted `schemaVersion: 3` log does not satisfy the emulator's strict v3 contract and what must change on the Android side.

The emulator is intentionally strict here. We want importer failures to expose schema drift immediately rather than silently accepting transitional formats.

## Summary

The Android output in `test-data/analysis-v3.log` is close to the intended v3 schema, but several required fields are emitted under alternate names or omitted entirely. Those differences cause strict import failures for top-level replay streams that runtime replay requires.

Main consequences today:

- `treatment.bolus` top-level rows are dropped
- `treatment.temp_basal` top-level rows are dropped
- `glucose.sample` top-level rows are dropped
- runtime replay reports `missing_required_v3_event_stream`
- checkpoint continuity then cascades into active-temp/profile/meal conflicts because replayed state is missing imported events

## Required Fixes

### 1. `treatment.bolus` must match the published v3 shape

Spec reference: `ANALYSIS_LOG_V3_SPEC.md:600`

Required fields:

- top-level `action`
- `bolus.timestamp`
- `bolus.deliveryType`

Current Android example:

- `test-data/analysis-v3.log:2`

Current emitted shape:

```json
{
  "schemaVersion": 3,
  "event": "treatment.bolus",
  "timestamp": 1773669066460,
  "entityId": "bs:965",
  "source": "NSClient",
  "bolus": {
    "id": 965,
    "amount": 0.1,
    "type": "SMB",
    "isBasalInsulin": false
  }
}
```

Problems:

- missing top-level `action`
- missing `bolus.timestamp`
- emits `bolus.type` instead of `bolus.deliveryType`

Required output:

```json
{
  "schemaVersion": 3,
  "event": "treatment.bolus",
  "timestamp": 1773669066460,
  "action": "add",
  "entityId": "bs:965",
  "source": "NSClient",
  "bolus": {
    "timestamp": 1773669066460,
    "amount": 0.1,
    "deliveryType": "smb",
    "isBasalInsulin": false
  }
}
```

Notes:

- `deliveryType` should use the spec field name, not `type`
- prefer normalized lowercase enum values such as `smb`

### 2. `treatment.temp_basal` must use nested `startTime` and `duration`

Spec reference: `ANALYSIS_LOG_V3_SPEC.md:622`

Required fields:

- top-level `action`
- `tempBasal.startTime`
- `tempBasal.duration`

Current Android example:

- `test-data/analysis-v3.log:12`

Current emitted shape:

```json
{
  "schemaVersion": 3,
  "event": "treatment.temp_basal",
  "timestamp": 1773669721492,
  "entityId": "tb:2109",
  "source": "Pump",
  "tempBasal": {
    "id": 2109,
    "rate": 0.0,
    "durationMinutes": 30,
    "type": "NORMAL",
    "isAbsolute": true
  }
}
```

Problems:

- missing top-level `action`
- missing `tempBasal.startTime`
- emits `durationMinutes` instead of `duration`
- emits `type` instead of the spec's `tempType` if that field is intended

Required output:

```json
{
  "schemaVersion": 3,
  "event": "treatment.temp_basal",
  "timestamp": 1773669721492,
  "action": "start",
  "entityId": "tb:2109",
  "source": "Pump",
  "tempBasal": {
    "startTime": 1773669721492,
    "rate": 0.0,
    "duration": 30,
    "isAbsolute": true,
    "tempType": "NORMAL"
  }
}
```

Notes:

- cancel/update/invalidate rows also need explicit `action`
- synthetic cancel rows currently show the same problem, e.g. `test-data/analysis-v3.log:19`

### 3. `glucose.sample` must include nested `time` and use `source`

Spec reference: `ANALYSIS_LOG_V3_SPEC.md:583`

Required fields:

- top-level `action`
- `glucoseSample.time`
- `glucoseSample.source` if source metadata is exported

Current Android example:

- `test-data/analysis-v3.log:16`

Current emitted shape:

```json
{
  "schemaVersion": 3,
  "event": "glucose.sample",
  "timestamp": 1773670170717,
  "entityId": "gv:31771",
  "source": "Xdrip",
  "glucoseSample": {
    "glucose": 98.0,
    "noise": 0.0,
    "sampleSource": "Unknown"
  }
}
```

Problems:

- missing top-level `action`
- missing `glucoseSample.time`
- emits `sampleSource` instead of `source`

Required output:

```json
{
  "schemaVersion": 3,
  "event": "glucose.sample",
  "timestamp": 1773670170717,
  "action": "add",
  "entityId": "gv:31771",
  "source": "Xdrip",
  "glucoseSample": {
    "time": 1773670170717,
    "glucose": 98.0,
    "noise": 0.0,
    "source": "Unknown"
  }
}
```

## Continuity Metadata Concerns

The event-shape problems above explain the invalid import diagnostics, but the log also contains continuity metadata that deserves review.

### Segment identity reuse across rollover checkpoints

Examples:

- `test-data/analysis-v3.log:43` uses `segmentId: "segment-10"`
- `test-data/analysis-v3.log:58` again uses `segmentId: "segment-10"` with reason `physical_rollover_checkpoint`

Later the same pattern appears again:

- `test-data/analysis-v3.log:121` uses `segmentId: "segment-20"`
- `test-data/analysis-v3.log:134` again uses `segmentId: "segment-20"` with reason `physical_rollover_checkpoint`

If rollover checkpoints are intended to start a new segment, `segmentId` should advance and `previousSegmentId` should point to the prior segment. Reusing the same `segmentId` across a rollover boundary makes segment semantics ambiguous.

Recommended rule:

- every emitted checkpoint record gets a unique `segmentId`
- `previousSegmentId` always points to the immediately previous segment when continuity exists
- rollover checkpoints should not reuse the prior segment ID as the current one

## Strict Acceptance Checklist

Android output should be considered compatible only when all of the following are true:

- every `treatment.bolus` has `action`, `bolus.timestamp`, and `bolus.deliveryType`
- every `treatment.temp_basal` has `action`, `tempBasal.startTime`, and `tempBasal.duration`
- every `glucose.sample` has `action` and `glucoseSample.time`
- Android no longer emits transitional aliases like `type`, `durationMinutes`, or `sampleSource`
- continuity checkpoints use unambiguous segment IDs across rollovers

## Why We Are Staying Strict

The emulator should fail loudly when Android drifts from the published schema. Silent normalization would make parity bugs harder to diagnose and would hide contract regressions in the Android exporter.

Detailed import diagnostics are now preserved so the UI can point directly at the bad fields while keeping the parser strict.
