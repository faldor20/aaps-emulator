# analysis.log v3 Spec

Status: proposed

This document defines a complete `analysis.log` v3 schema for accurate replay and emulation.

The main change from the current v2 contract is that v3 treats replay input as an explicit causal stream:

- the earliest `replay.seed` in a logical segment defines the bootstrap state
- all materially relevant post-seed events are emitted explicitly as top-level records
- `aps.determine_basal` remains a validation/checkpoint record, not treatment history

If a continuous history is complete under this spec, replay can always start from the earliest seed for that logical segment. Additional `replay.seed` records may appear at physical file boundaries and are treated as continuity checkpoints, not replacement bootstrap state.

## Goals

The v3 format must make it possible to:

- reconstruct the full AAPS state at the segment start `T0`
- replay enacted insulin delivery forward without inferring treatments from recommendations
- replay non-insulin context changes that affect loop behavior
- reproduce original AAPS behavior for unchanged replay
- support counterfactual emulation after a split point without sharing mutable state between branches
- explain mismatches between recommendation and actual pump enactment

## Non-goals

- preserve backward compatibility with older analysis schemas
- encode every internal AndroidAPS object exactly as stored in Room
- treat `aps.determine_basal.result` as authoritative enacted history

## Core Rules

1. One earliest seed bootstraps one logical segment.
2. `replay.seed.timestamp` is the segment snapshot time `T0`.
3. Seeded state describes the world strictly at or before `T0`.
4. Top-level events describe facts at or after `T0`.
5. Top-level treatment events must be actual enacted or persisted facts, not inferred recommendations.
6. `aps.determine_basal` records are validation/checkpoint records only.
7. If continuity changes materially, start a new segment and emit a new seed.
8. Later `replay.seed` records inside a stitched continuous history are allowed only as physical-file rollover checkpoints and do not replace the bootstrap seed unless continuity fails.

## Segment Model

One segment is a time-ordered stream of records:

1. one bootstrap `replay.seed`
2. zero or more top-level event records
3. zero or more `aps.determine_basal` records
4. optional later `replay.seed` records only when concatenated physical files begin with their own bootstrap snapshot but continuity still holds

Logical replay segments should be cut when replay cannot safely continue from prior assumptions, including:

- app restart
- manual export start
- pump reconnect after a gap
- CGM gap or replay-relevant data gap
- profile or insulin-config change that cannot be represented cleanly in-stream
- any case where the next frame should not inherit previous mutable replay state

Physical log files do not necessarily equal logical replay segments.

In practice, AndroidAPS may emit a `replay.seed` at the start of each physical log file even when logging simply rolled over by file size and continuity was not broken.

## Multi-segment Files And Concatenation

An `analysis.log` file may contain more than one segment concatenated together.

When concatenated files represent one continuous history split only by file boundaries, replay should prefer the earliest seed and stitch the files into one logical segment.

In that case:

- the first `replay.seed` is the bootstrap seed for the concatenated stream
- later `replay.seed` records are treated as checkpoint snapshots and diagnostics, not automatic segment boundaries
- all non-seed records remain part of one continuous logical stream unless continuity checks fail

Replay/import rules:

1. sort all records by their preserved ingest order within each source file, with source files concatenated in user-supplied order or explicit timestamp order
2. use the earliest seed as the bootstrap seed
3. ingest all later top-level events and `aps.determine_basal` frames into the same continuous replay timeline
4. treat later seeds as diagnostic checkpoints that may be used to validate continuity
5. only split into a new logical segment if continuity checks fail

Important consequence:

- one earliest seed is intended to be sufficient for a concatenated continuous history
- later seeds exist mainly because physical log files may start with a bootstrap record
- replay should warn, not silently trust continuity, when evidence suggests a real gap

Recommended file concatenation rules:

- append whole physical files, never partial files, when possible
- preserve original record order within each file
- prefer ordering files by earliest record timestamp ascending
- include `continuity.segmentId` and `continuity.previousSegmentId` whenever possible

Overlap policy:

- if two concatenated files overlap slightly because of file rollover, dedupe identical records by stable identity and ingest-order rules
- if later files contain a seed whose checkpoint state materially disagrees with replayed state at the same time, emit a continuity warning
- if there is a true overlap with contradictory causal history, mark the affected range unsupported for exact replay and recommend starting from the later file

### Continuity checks for concatenated files

Concatenated files should continue as one logical segment unless one of these checks fails:

- there is a significant timestamp gap in glucose samples, determine-basal frames, or treatment activity that exceeds configured continuity thresholds
- a later seed has `continuity.reason` indicating an actual restart or gap, such as `app_restart`, `pump_reconnect`, `data_gap`, or `insulin_config_change`
- a later seed sets `hadPriorGap = true`
- the later seed's active state at its `timestamp` materially conflicts with replayed state carried forward from the earliest seed
- record ordering is ambiguous or contradictory after dedupe

If a continuity check fails:

- exact replay should warn that the concatenated stream likely spans a real gap
- the UI/import diagnostics should recommend replaying from the later file or later seed onward
- runtime may either split at that point or mark the later range validation-only, but it must not silently continue as if continuity were guaranteed

### Role of later seeds in concatenated files

Later seeds are still useful even when earliest-seed replay is the default.

They should be used to:

- validate that stitched replay state still matches AndroidAPS checkpoint state
- detect missing top-level events between files
- detect pump-off / phone-off / logging-gap situations
- provide a safer restart point when continuity is broken

## Record Ordering

All records use epoch milliseconds in the top-level `timestamp` field.

Recommended same-timestamp order:

1. actual enacted treatment / pump / mode / target / profile-change events
2. glucose sample events
3. `aps.determine_basal`

Rationale:

- each determine-basal frame should see everything that already happened at that time
- logged recommendations should not causally create enacted events

## Common Event Conventions

Every top-level mutable-domain event should follow these conventions:

```ts
type AnalysisRecordBaseV3 = {
  schemaVersion: 3;
  event: string;
  timestamp: number;

  // Stable identity of the logical entity being changed.
  entityId?: string;

  // Used by update / cancel / invalidate actions.
  targetEntityId?: string;

  source?: string;
  note?: string;
};
```

Action semantics:

- `start`: creates a new time-bearing entity
- `update`: revises an existing entity while preserving identity
- `cancel`: ends an active entity early
- `invalidate`: marks a previously logged entity as invalid for replay
- `add`: creates a point event without duration, such as carbs or bolus

Writer guidance:

- prefer stable `entityId` values from AndroidAPS persistence if available
- use `invalidate` rather than silently rewriting history
- if a record is invalidated, replay must stop applying it from that invalidation point onward

## replay.seed

Exactly one bootstrap `replay.seed` appears at the start of a logical segment. Additional `replay.seed` records may appear later when concatenated physical files each begin with their own bootstrap snapshot.

```ts
type ReplaySeedRecordV3 = {
  schemaVersion: 3;
  event: "replay.seed";
  timestamp: number; // T0
  replaySeed: ReplaySeedPayloadV3;
};

type ReplaySeedPayloadV3 = {
  source?: string;
  timezone?: string;
  coverage: ReplayCoverageV3;
  continuity: ReplayContinuityV3;

  profile: ReplayProfileSeedV3;
  glucose: ReplayGlucoseSeedV3;
  insulin: ReplayInsulinSeedV3;
  meals: ReplayMealSeedV3;
  tempTargets: ReplayTempTargetSeedV3;
  runningMode: ReplayRunningModeSeedV3;
  sensitivity?: ReplaySensitivitySeedV3;
  activity?: ReplayActivitySeedV3;
  metadata?: ReplayMetadataSeedV3;

};
```

### Seed coverage

Coverage must be explicit so empty data is distinguishable from missing data.

```ts
type ReplayCoverageState = "complete" | "partial" | "missing";

type ReplayCoverageV3 = {
  insulinHistory: ReplayCoverageState;
  insulinHistory24h: ReplayCoverageState;
  currentTemp: ReplayCoverageState;
  extendedBolus: ReplayCoverageState;
  basalProfile: ReplayCoverageState;
  glucoseHistory: ReplayCoverageState;
  mealState: ReplayCoverageState;
  tempTargets: ReplayCoverageState;
  runningMode: ReplayCoverageState;
  sensitivityState: ReplayCoverageState;
  activityState: ReplayCoverageState;
  pumpEnactment: ReplayCoverageState;
};
```

### Seed continuity

```ts
type ReplayContinuityV3 = {
  segmentId?: string;
  previousSegmentId?: string;
  reason:
    | "export_start"
    | "manual_export"
    | "app_restart"
    | "pump_reconnect"
    | "profile_change"
    | "insulin_config_change"
    | "data_gap"
    | string;
  hadPriorGap?: boolean;
};
```

### Seed profile

The seed must contain the full effective profile in force at `T0`.

This is how replay should obtain the current profile at segment start. It should not rely on the first later frame to discover the initial profile.

AndroidAPS already has most of this in the current seed builder via the effective profile snapshot and `profile.profile` JSON.

```ts
type ReplayProfileSeedV3 = {
  basalprofile: ReplayBasalRateV3[];
  current_basal: number;
  target_bg: number;
  min_bg: number;
  max_bg: number;
  sens: number;
  carb_ratio: number;
  dia: number;
  insulinModel?: string;
  insulinPeakTime?: number;
  useCustomPeakTime?: boolean;

  // Full effective determine-basal profile snapshot.
  profile: Record<string, unknown>;

  // Optional active profile-switch context.
  activeProfileSwitch?: {
    profileSwitchId?: string;
    effectiveProfileSwitchId?: string;
    profileName?: string;
    percentage?: number;
    timeshift?: number;
    duration?: number;
    startTime?: number;
    endTime?: number;
  };
};

type ReplayBasalRateV3 = {
  minutes: number;
  rate: number;
};
```

### Seed insulin state

The seed must carry all insulin state needed to begin replay exactly at `T0`.

```ts
type ReplayInsulinSeedV3 = {
  history: ReplayInsulinHistoryEntryV3[];
  history24: ReplayInsulinHistoryEntryV3[];
  currentTemp: ReplayCurrentTempV3;
  activeExtendedBolus?: ReplayActiveExtendedBolusV3;
  iob?: ReplayIobSnapshotV3;
};

type ReplayCurrentTempV3 = {
  temp: "absolute";
  duration: number;       // remaining minutes at T0
  rate: number;           // U/hr
  minutesrunning: number; // elapsed minutes at T0
  type?: string;
};

type ReplayActiveExtendedBolusV3 = {
  entityId?: string;
  startTime: number;
  duration: number;       // original programmed duration, minutes
  remainingDuration: number;
  amount: number;         // total U for the full extended bolus
  deliveredSoFar?: number;
  isEmulatingTempBasal?: boolean;
};

type ReplayIobSnapshotV3 = {
  iob: number;
  basaliob?: number;
  bolussnooze?: number;
  activity?: number;
  lastBolusTime?: number;
  time: number;
};
```

`insulin.history` and `insulin.history24` must include pre-`T0` enacted events only.

```ts
type ReplayInsulinHistoryEntryV3 =
  | {
      kind: "bolus";
      entityId?: string;
      timestamp: string;  // ISO UTC
      created_at: string; // ISO UTC
      amount: number;
      deliveryType?: "manual" | "wizard" | "smb" | "normal" | string;
      isBasalInsulin?: boolean;
    }
  | {
      kind: "temp_basal";
      entityId?: string;
      timestamp: string; // start time, ISO UTC
      rate: number;      // absolute U/hr
      duration: number;  // original programmed minutes
      tempType?: string;
    }
  | {
      kind: "extended_bolus";
      entityId?: string;
      timestamp: string; // start time, ISO UTC
      amount: number;
      duration: number;  // original programmed minutes
      isEmulatingTempBasal?: boolean;
    };
```

Seed rules:

- include all boluses that still contribute to insulin action at `T0`
- include all temp basals whose intervals overlap the active-insulin window ending at `T0`
- include the temp basal active at `T0`
- include all extended boluses whose intervals overlap the active-insulin window ending at `T0`
- if no temp is active at `T0`, `currentTemp.duration` must be `0` and `currentTemp.rate` must equal scheduled basal, not `0`

### Seed glucose

```ts
type ReplayGlucoseSeedV3 = {
  atTime: number;
  glucoseStatus?: {
    glucose: number;
    noise: number;
    delta: number;
    short_avgdelta: number;
    long_avgdelta: number;
    date: number;
    dura_ISF_minutes?: number;
    dura_ISF_average?: number;
    useFSL1minuteRaw?: boolean;
    parabola_fit_correlation?: number;
    parabola_fit_minutes?: number;
    parabola_fit_last_delta?: number;
    parabola_fit_next_delta?: number;
    parabola_fit_a0?: number;
    parabola_fit_a1?: number;
    parabola_fit_a2?: number;
    bg_acceleration?: number;
  };
  history: Array<{
    entityId?: string;
    time: number;
    glucose: number;
    noise?: number;
    source?: string;
  }>;
};
```

Seed glucose rules:

- `glucose.history` is the required replay anchor and must include the latest known glucose sample at or before `T0`
- `glucose.glucoseStatus` is optional
- include `glucose.glucoseStatus` when the seed is built from a real `aps.determine_basal` snapshot or another authoritative `T0` glucose-status snapshot
- omit `glucose.glucoseStatus` for generic event-batch seeds when only glucose history is authoritative
- importers/runtime must derive replay-needed glucose fields from seed history when `glucose.glucoseStatus` is absent rather than treating the seed as invalid

### Seed meals

```ts
type ReplayMealSeedV3 = {
  carbs?: number;
  mealCOB?: number;
  lastCarbTime?: number;
  lastBolusTime?: number;
  bwFound?: boolean;
  bwCarbs?: boolean;
  slopeFromMaxDeviation?: number;
  slopeFromMinDeviation?: number;
  entries: Array<{
    entityId?: string;
    time: number;
    carbs: number;
    absorptionTime?: number;
    source?: string;
  }>;
};
```

### Seed temp targets

```ts
type ReplayTempTargetSeedV3 = {
  active?: {
    entityId?: string;
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
  };
  history: Array<{
    entityId?: string;
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
  }>;
};
```

### Seed running mode

```ts
type ReplayRunningModeSeedV3 = {
  active?: {
    entityId?: string;
    mode:
      | "DISABLED_LOOP"
      | "OPEN_LOOP"
      | "CLOSED_LOOP"
      | "CLOSED_LOOP_LGS"
      | "SUPER_BOLUS"
      | "DISCONNECTED_PUMP"
      | "SUSPENDED_BY_PUMP"
      | "SUSPENDED_BY_USER"
      | "SUSPENDED_BY_DST"
      | string;
    startTime: number;
    endTime?: number;
    autoForced?: boolean;
    reasons?: string[];
  };
};
```

### Seed sensitivity and activity

```ts
type ReplaySensitivitySeedV3 = {
  autosensRatio?: number;
  variableSensitivity?: number;
  profilePercentage?: number;
  activeOverride?: {
    name?: string;
    percentage?: number;
    target_bg?: number;
    startTime?: number;
    endTime?: number;
    settings?: Record<string, unknown>;
  };
  dynamicIsf?: Record<string, unknown>;
  tdd?: Record<string, unknown>;
};

type ReplayActivitySeedV3 = {
  recentSteps5Minutes?: number;
  recentSteps10Minutes?: number;
  recentSteps15Minutes?: number;
  recentSteps30Minutes?: number;
  recentSteps60Minutes?: number;
  phone_moved?: boolean;
  time_since_start?: number;
  activity_scale_factor?: number;
  inactivity_scale_factor?: number;
  ignore_inactivity_overnight?: boolean;
  inactivity_idle_start?: number;
  inactivity_idle_end?: number;
};

type ReplayMetadataSeedV3 = {
  appVersion?: string;
  pluginVersions?: Record<string, string>;
  algorithm?: string;
  notes?: string[];
};
```

## Mandatory Top-level Events

These are the minimum top-level events required for an exact continuous segment under v3.

- `aps.determine_basal`
- `glucose.sample`
- `treatment.bolus`
- `treatment.temp_basal`
- `treatment.extended_bolus`
- `treatment.carbs`
- `treatment.temp_target`
- `treatment.profile_switch`
- `treatment.effective_profile_switch`
- `system.running_mode`
- `pump.enact`

### Why these are mandatory

- temp basal: required to advance basal IOB and actual delivered basal history after `T0`
- extended bolus: required because AndroidAPS includes extended boluses in IOB calculations
- carbs: required to reconstruct meal / COB evolution forward
- temp target: required because target changes alter determine-basal behavior
- profile switches: required because profile changes can happen between decision frames
- running mode: required because suspend / disconnect / loop mode materially change dosing behavior
- pump enact: required to distinguish recommendation from actual delivered or failed command outcome

## aps.determine_basal

This remains a top-level frame/checkpoint record.

It is required for validation and for importing the exact determine-basal inputs AAPS used at each loop run.

It is not treatment history.

```ts
type AnalysisDetermineBasalRecordV3 = {
  schemaVersion: 3;
  event: "aps.determine_basal";
  timestamp: number;
  algorithm: string;
  inputs: Record<string, unknown>; // current structured determine-basal input payload
  result: Record<string, unknown>; // logged output for validation only
  linkedPumpEnactId?: string;
};
```

Rules:

- `result.rate`, `result.duration`, and `result.units` must never be treated as enacted history by replay
- if a recommendation leads to actual delivery, the actual delivery must be emitted separately as top-level treatment events and optionally linked via `linkedPumpEnactId`

## glucose.sample

```ts
type GlucoseSampleRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "glucose.sample";
  action: "add" | "update" | "invalidate";
  entityId: string;
  glucoseSample: {
    time: number;
    glucose: number;
    noise?: number;
    source?: string;
  };
};
```

## treatment.bolus

This logs actual delivered boluses, including SMB when SMB was actually enacted.

There is no separate mandatory `treatment.smb` event. SMB is represented as a bolus with `deliveryType: "smb"`.

```ts
type TreatmentBolusRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.bolus";
  action: "add" | "invalidate";
  entityId: string;
  bolus: {
    timestamp: number;
    amount: number;
    deliveryType: "manual" | "wizard" | "smb" | "normal" | string;
    isBasalInsulin: boolean;
  };
  linkedPumpEnactId?: string;
};
```

## treatment.temp_basal

```ts
type TreatmentTempBasalRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.temp_basal";
  action: "start" | "update" | "cancel" | "invalidate";
  entityId: string;
  tempBasal: {
    startTime: number;
    rate: number;       // absolute U/hr
    duration: number;   // programmed minutes
    isAbsolute: true;
    tempType?: "NORMAL" | "EMULATED_PUMP_SUSPEND" | "PUMP_SUSPEND" | "SUPERBOLUS" | "FAKE_EXTENDED" | string;
  };
  linkedPumpEnactId?: string;
};
```

Rules:

- this event stream is the authoritative post-`T0` temp-basal history
- `cancel` means the active temp ended earlier than originally programmed
- `invalidate` means a previously logged temp must be removed from replay history

## treatment.extended_bolus

```ts
type TreatmentExtendedBolusRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.extended_bolus";
  action: "start" | "update" | "cancel" | "invalidate";
  entityId: string;
  extendedBolus: {
    startTime: number;
    amount: number;
    duration: number; // programmed minutes
    isEmulatingTempBasal?: boolean;
  };
  linkedPumpEnactId?: string;
};
```

Rules:

- this is required because AndroidAPS IOB calculations include extended boluses
- replay must distinguish a real extended bolus from a pump mode that fakes temp basals using extended boluses

## treatment.carbs

```ts
type TreatmentCarbsRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.carbs";
  action: "add" | "update" | "invalidate";
  entityId: string;
  carbs: {
    time: number;
    carbs: number;
    absorptionTime?: number;
    source?: string;
  };
};
```

## treatment.temp_target

```ts
type TreatmentTempTargetRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.temp_target";
  action: "start" | "update" | "cancel" | "invalidate";
  entityId: string;
  tempTarget: {
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
  };
};
```

## treatment.profile_switch

This logs the user-requested profile switch.

```ts
type TreatmentProfileSwitchRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.profile_switch";
  action: "start" | "update" | "cancel" | "invalidate";
  entityId: string;
  profileSwitch: {
    startTime: number;
    profileName: string;
    percentage: number;
    timeshift: number;
    duration: number;
  };
};
```

## treatment.effective_profile_switch

This logs the fully resolved effective profile that actually took effect.

Replay should prefer this event over trying to reconstruct the effective profile from a raw switch request alone.

```ts
type TreatmentEffectiveProfileSwitchRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "treatment.effective_profile_switch";
  action: "start" | "update" | "invalidate";
  entityId: string;
  effectiveProfileSwitch: {
    startTime: number;
    originalProfileName?: string;
    originalCustomizedName?: string;
    originalPercentage?: number;
    originalTimeshift?: number;
    originalDuration?: number;
    profileSnapshot: ReplayProfileSeedV3;
  };
};
```

## system.running_mode

This is the minimal replay event for loop suspend / disconnect / resume semantics.

```ts
type SystemRunningModeRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "system.running_mode";
  action: "start" | "update" | "invalidate";
  entityId: string;
  runningMode: {
    startTime: number;
    duration: number;
    mode:
      | "DISABLED_LOOP"
      | "OPEN_LOOP"
      | "CLOSED_LOOP"
      | "CLOSED_LOOP_LGS"
      | "SUPER_BOLUS"
      | "DISCONNECTED_PUMP"
      | "SUSPENDED_BY_PUMP"
      | "SUSPENDED_BY_USER"
      | "SUSPENDED_BY_DST"
      | string;
    autoForced?: boolean;
    reasons?: string[];
  };
};
```

Rules:

- replay must treat running-mode changes as shared facts from the log
- suspend / disconnect state must affect whether insulin delivery can occur

## pump.enact

This records actual command outcome.

It exists because `aps.determine_basal` logs a recommendation, not whether that recommendation was successfully enacted, altered by the pump, cancelled, or failed.

```ts
type PumpEnactRecordV3 = AnalysisRecordBaseV3 & {
  schemaVersion: 3;
  event: "pump.enact";
  action: "attempt" | "result" | "invalidate";
  entityId: string;
  pumpEnact: {
    commandType:
      | "temp_basal"
      | "cancel_temp_basal"
      | "bolus"
      | "extended_bolus"
      | "cancel_extended_bolus"
      | string;
    requested?: Record<string, unknown>;
    enacted?: Record<string, unknown>;
    status: "success" | "modified" | "rejected" | "failed" | "cancelled" | "noop";
    message?: string;
    pumpErrorCode?: string;
    linkedDetermineBasalTimestamp?: number;
    linkedTreatmentEntityId?: string;
  };
};
```

Rules:

- successful enactments should also emit the corresponding treatment event
- failed or rejected commands should emit `pump.enact` even when no treatment event follows
- if the pump enacted something materially different from the recommendation, both the treatment event and the enact record should reflect that difference

## Exact Replay Requirements For v3

A segment is exact-replay-capable only if all of the following are true:

- one bootstrap `replay.seed` at the logical segment start
- complete seeded insulin history at `T0`
- complete seeded basal profile at `T0`
- safely anchored active temp at `T0`
- active extended bolus state seeded when applicable
- full effective profile snapshot seeded at `T0`
- glucose seed present at `T0`
- meal seed present at `T0`
- temp target seed present at `T0`
- running mode seed present at `T0`
- all post-`T0` enacted temp basal changes logged as top-level events
- all post-`T0` enacted extended bolus changes logged as top-level events
- all post-`T0` carb changes logged as top-level events
- all post-`T0` temp target changes logged as top-level events
- all post-`T0` effective profile changes logged as top-level events
- all post-`T0` running-mode changes logged as top-level events
- all post-`T0` relevant actual delivery outcomes logged via `pump.enact`
- `aps.determine_basal` frames present for validation and loop checkpoints

If any materially relevant category is missing, the correct result is not hidden inference from determine-basal outputs. The correct result is explicit validation-only handling or replay rejection, depending on runtime policy.

## Representation Notes

### SMB representation

- SMB is represented as `treatment.bolus` with `deliveryType: "smb"`
- do not model SMB as recommendation-only output
- if SMB was recommended but not delivered, emit `pump.enact` with a failed or rejected result and do not emit a bolus treatment event

### Profile changes

- seed carries the effective profile active at `T0`
- `treatment.profile_switch` records the user-intent switch request
- `treatment.effective_profile_switch` records the resolved profile that actually took effect
- replay should use the effective profile stream as the causal source of profile changes

### Invalidations

- invalidation is required because AndroidAPS persistence supports invalidating temp basals, carbs, temporary targets, running modes, profile switches, effective profile switches, boluses, and extended boluses
- replay should apply invalidations deterministically rather than silently ignoring them

### One seed is enough

This v3 design intentionally makes the earliest seed sufficient for a complete segment.

That works only if the top-level stream includes all later replay-relevant changes. In particular:

- later temp basal changes cannot be omitted
- later extended bolus changes cannot be omitted
- later carbs, temp targets, effective profile changes, and running-mode changes cannot be omitted

If those changes are not logged, the segment is incomplete and exact replay is impossible.

## Summary

The minimum replay-relevant v3 event set is:

- `replay.seed`
- `aps.determine_basal`
- `glucose.sample`
- `treatment.bolus`
- `treatment.temp_basal`
- `treatment.extended_bolus`
- `treatment.carbs`
- `treatment.temp_target`
- `treatment.profile_switch`
- `treatment.effective_profile_switch`
- `system.running_mode`
- `pump.enact`

With that seed + event model, one complete logical segment can be replayed from its earliest seed. Later `replay.seed` records from concatenated physical files remain continuity checkpoints only.
