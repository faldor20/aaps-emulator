# Replay Seed and Replay Log Spec

This document defines the replay seed and replay event data that `analysis.log` v3 should export from AndroidAPS.

The goal is to define the final v3 contract directly, so the emulator and writer can delete older compatibility handling instead of preserving transitional shapes.

## Goals

The replay export should make it possible to:

- reconstruct insulin state at replay start
- anchor active temp basal and active extended bolus state correctly
- replay enacted treatments forward without double-counting
- reconstruct the glucose, meal, temp-target, and running-mode context needed by later loop decisions
- determine whether a segment is exact-replay-capable or validation-only
- extend replay later through explicit new v3 fields or events rather than compatibility aliases

## Design Principles

- One earliest seed bootstraps one logical replay segment.
- The seed must describe one consistent snapshot time, called `T0`.
- Top-level events after the seed must be actual enacted or persisted facts, not inferred events.
- When one continuous history spans multiple physical files, later files may begin with additional `replay.seed` records while the earliest seed remains the bootstrap seed.
- Seeded state and later event stream must not overlap ambiguously.
- Coverage must be explicit so an empty dataset is distinguishable from a missing dataset.
- The format should be extensible through explicit new v3 fields or events, not through compatibility aliases for older shapes.

## Replay Segment Model

A replay export is a time-ordered stream of records for one logical segment.

Recommended segment shape:

1. one bootstrap `replay.seed` record at the logical segment start
2. zero or more enacted top-level replay events
3. zero or more `aps.determine_basal` records
4. optional later `replay.seed` records only when concatenated physical files each begin with their own bootstrap snapshot while continuity still holds

Within a logical segment, records must be written in deterministic order. When one continuous history spans multiple physical files, later files may begin with additional `replay.seed` records that act as continuity checkpoints while the earliest seed remains the bootstrap seed.

The current v3 contract does not define a separate `replay.checkpoint` event. Repeated later `replay.seed` records at physical file boundaries are the checkpoint mechanism for concatenated-file continuity.

## Snapshot Time `T0`

`T0` is the snapshot time captured by the bootstrap `replay.seed` record.

Rules:

- all seeded state must describe the world as of exactly `T0`
- the first `aps.determine_basal` record after the bootstrap seed should use the same effective snapshot
- events strictly before `T0` belong in seed state
- events at or after `T0` belong in the top-level stream

This is the single most important consistency rule in the spec.

## Replay Seed Shape

```ts
type ReplaySeedRecordV3 = {
  schemaVersion: 3;
  event: "replay.seed";
  timestamp: number; // T0, epoch ms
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
  profile: Record<string, unknown>;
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

type ReplayInsulinSeedV3 = {
  history: ReplayInsulinHistoryEntryV3[];
  history24: ReplayInsulinHistoryEntryV3[];
  currentTemp: ReplayCurrentTempV3;
  activeExtendedBolus?: ReplayActiveExtendedBolusV3;
  iob?: ReplayIobSnapshotV3;
};

type ReplayCurrentTempV3 = {
  temp: "absolute";
  duration: number;
  rate: number;
  minutesrunning: number;
  type?: string;
};

type ReplayActiveExtendedBolusV3 = {
  entityId?: string;
  startTime: number;
  duration: number;
  remainingDuration: number;
  amount: number;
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

type ReplayInsulinHistoryEntryV3 =
  | {
      kind: "bolus";
      entityId?: string;
      timestamp: string;
      created_at: string;
      amount: number;
      deliveryType?: "manual" | "wizard" | "smb" | "normal" | string;
      isBasalInsulin?: boolean;
    }
  | {
      kind: "temp_basal";
      entityId?: string;
      timestamp: string;
      rate: number;
      duration: number;
      tempType?: string;
    }
  | {
      kind: "extended_bolus";
      entityId?: string;
      timestamp: string;
      amount: number;
      duration: number;
      isEmulatingTempBasal?: boolean;
    };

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

## Seed Coverage Expectations

These categories must be complete for a segment to be exact-replay-capable:

- `insulin.history`
- `insulin.history24`
- `insulin.currentTemp`
- `profile.basalprofile`
- `profile.profile` and related effective-profile values
- `glucose.glucoseStatus`
- `glucose.history`
- `meals` current aggregate state and `meals.entries`
- `tempTargets`
- `runningMode`
- `pump.enact` stream coverage for post-seed command outcomes

When `insulin.activeExtendedBolus` exists at `T0`, it must also be present and complete.

Optional-but-replay-relevant categories such as sensitivity, overrides, dynISF, TDD, and activity inputs should be exported whenever AndroidAPS used them at `T0`.

## Why Each Seed Category Matters

### Profile snapshot

Determine-basal behavior depends on far more than insulin history.

At seed time the export needs the effective profile values in force at `T0`, including:

- basal schedule
- target range
- ISF and CR
- DIA and insulin model
- SMB and safety settings
- exercise, override, and autoISF settings

Recommendation:

- always write the full effective profile object under `profile.profile`
- keep the key summary fields explicitly inside `profile`

### Insulin state

Insulin replay needs the treatment history that produced current IOB so future branch decisions can diverge correctly.

That means:

- bolus history
- temp basal history
- active temp state at `T0`
- extended bolus history and active extended bolus state at `T0`
- basal schedule used to interpret temps

`insulin.history` is the recent pre-`T0` insulin history needed for immediate replay.

Recommended inclusion rule:

- include every bolus with `eventTime < T0` and `eventTime >= T0 - DIA`
- include every temp basal whose interval overlaps the active-insulin window ending at `T0`
- include every extended bolus whose interval overlaps the active-insulin window ending at `T0`
- always include the temp basal active at `T0`

Representation rules:

- temp basal `rate` must be absolute U/hr
- temp basal `duration` must be original programmed duration
- temp basal `timestamp` must be original start time
- extended bolus `amount` and `duration` must reflect the original programmed command
- nested timestamps should be ISO-8601 UTC strings

`insulin.history24` contains older pre-`T0` treatment history for longer lookback and fidelity diagnostics.

Bucket rule:

- `history`: events relevant to the current DIA window
- `history24`: older events in `(T0 - 24h, T0 - DIA)`

Rules:

- include only events strictly before `T0`
- do not duplicate anything already in `history`
- if there are no older events, write `[]` and mark coverage complete

If a temp basal is active at `T0`, write both:

1. `insulin.currentTemp`
2. the matching temp basal start event in `insulin.history`

Semantics:

- `duration` = remaining minutes at `T0`
- `minutesrunning` = elapsed minutes at `T0`
- `rate` = active absolute rate at `T0`

Neutral-temp rule:

- if no temp basal is active at `T0`, `insulin.currentTemp.duration` must be `0` and `rate` should equal the scheduled/profile basal active at `T0`, not `0`
- importer/runtime must canonicalize a misleading duration-0 neutral temp with `rate: 0` back to the scheduled/profile basal before replay uses it

### Glucose seed

The glucose seed is a replay checkpoint, not necessarily a determine-basal frame.

Generic event-batch seeds are valid even when no `aps.determine_basal` snapshot exists at `T0`.
Because of that, the seed must always carry a usable glucose anchor, but it does not always need a full `glucoseStatus` snapshot.

Recommendation:

- always write `glucose.history` with recent CGM samples
- always include the latest known glucose sample at or before `T0` in that history
- write `glucose.glucoseStatus` when the seed was built from a real determine-basal snapshot or another authoritative `T0` glucose-status snapshot
- omit `glucose.glucoseStatus` when the seed was built from a generic event batch and only glucose history is authoritative

Consumer/importer rules:

- treat `glucose.history` plus its latest sample as the required replay anchor
- treat `glucose.glucoseStatus` as optional snapshot data
- if `glucose.glucoseStatus` is absent, derive replay-needed glucose fields from `glucose.history` and the latest sample rather than rejecting the seed
- do not copy a stale earlier frame's `glucoseStatus` onto a generic event-batch seed just to fill the field

Suggested default window:

- at least the prior 30 minutes of CGM samples
- preferably 45 to 60 minutes if available

### Meal seed

Meal state materially changes loop behavior.

At minimum, seed the current aggregate meal state at `T0`:

- `carbs`
- `mealCOB`
- `lastCarbTime`
- `lastBolusTime`
- `bwFound`
- `bwCarbs`
- deviation-related slopes if available

Also write recent carb entry history as `meals.entries`.

### Temp target seed

Temp targets and override state materially affect target BG and SMB behavior.

Seed should include:

- currently active temp target, if any
- recent temp-target history

### Running mode seed

Loop mode, pump suspension, and disconnected-pump state materially affect whether insulin delivery can occur.

Seed should include the active running mode at `T0`, including suspend/disconnect metadata when present.

### Sensitivity and activity seed

Autosens, overrides, dynISF inputs, and activity-derived settings can affect outcomes.

If AndroidAPS used them at `T0`, seed the exact values it used rather than a derived approximation.

## Coverage Rules

Coverage must be explicit.

Examples:

- if there were no temp targets active and no temp targets in the relevant history window, set `tempTargets: "complete"`
- if meal entries are unavailable but aggregate COB/carbs are present, set `mealState: "partial"`
- if glucose history is missing but current glucose status is present, set `glucoseHistory: "partial"`
- if glucose history contains the latest sample at or before `T0` but `glucose.glucoseStatus` is absent because the seed came from a generic event batch, `glucoseHistory` may still be `"complete"`
- if no extended bolus is active and no relevant extended bolus history exists, set `extendedBolus: "complete"`

Do not treat empty and missing as the same thing.

## Top-Level Replay Event Records

After the seed, later real events should be emitted as top-level records.

These records represent enacted or persisted facts, not inferred history. Canonical event names and payload definitions live in `ANALYSIS_LOG_V3_SPEC.md`.

The v3 contract pairs `replay.seed` with these top-level event families:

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
- `aps.determine_basal` as a validation/checkpoint record only

## Deterministic Ordering Rules

When multiple records have the same timestamp, write them in a stable order.

Recommended order at equal timestamps:

1. enacted treatment / pump / mode / target / profile-change events
2. glucose samples
3. `aps.determine_basal`

Rationale:

- the loop decision at a time should see the events that have already happened at that time
- `aps.determine_basal` is observational and validation-only, not causally prior

## Timestamp and Format Rules

- top-level record timestamps: epoch ms
- nested treatment history timestamps: ISO-8601 UTC strings
- glucose sample history may use epoch ms for compactness
- all timestamps must be normalized consistently
- all seeded state must come from one logical snapshot at `T0`

## Dedupe Rules

The same enacted event must not appear in more than one place.

Rules:

- do not duplicate the same treatment in `insulin.history` and `insulin.history24`
- do not duplicate a seeded treatment later as a top-level event
- do not mirror nested seed state into duplicate convenience fields

Recommended implementation approach:

- build one canonical internal event model in AndroidAPS
- derive the written v3 payload directly from that canonical model

## Exact Replay Requirements

Replay is exact-replay-capable only when all materially relevant state is present and the runtime actually uses it.

At minimum that means:

- complete insulin history coverage
- complete basal schedule coverage
- safely anchored active temp if one exists
- active extended bolus state seeded when one exists
- current glucose status and recent glucose history available
- required meal / COB state available
- required temp target / override state available
- required running-mode state available
- required sensitivity/activity state available whenever the algorithm used it
- no continuity gap across the segment start
- required post-seed event families present for the range being replayed

If those are not all true, the export is still valuable, but runtime must treat the affected range as validation-only rather than approximating hidden replay behavior.

## Segment Boundaries and Repeated Seed Policy

Write one bootstrap `replay.seed` at the start of each logical segment.

If one continuous history is split across multiple physical files, later files may also begin with `replay.seed` records. In that case:

- the earliest seed remains the bootstrap seed for stitched replay
- later seeds are continuity checkpoints and diagnostics
- a later seed only starts a new logical segment when continuity metadata or checkpoint validation says the earlier stream cannot continue safely

Start a new seeded segment when continuity may have changed materially, including:

- app or loop service restart
- new export session
- pump reconnect after a gap
- missing pump or CGM data gap
- profile or basal schedule change that cannot be represented cleanly in-stream
- DIA change
- insulin model or insulin peak change
- plugin/config change that affects determine-basal behavior
- any case where the next decision should not be replayed from the previous segment's assumptions

Do not emit repeated full `replay.seed` records arbitrarily inside one continuous stream.

Repeated seeds are valid when they come from physical file rollover or another export boundary that preserves one continuous history. In those cases, keep the earliest seed as bootstrap and treat later seeds as continuity checkpoints.

## What Not To Encode Loosely

Avoid underspecified or lossy export practices such as:

- writing only current IOB without treatment history
- writing only `current_basal` without full basal schedule
- writing only a current temp summary without the matching temp start event
- writing current meal aggregates without any indication of whether meal history is complete
- writing events inside a plain DIA timestamp cutoff when their effect overlaps from before the cutoff
- mixing pre-`T0` and post-`T0` state into the seed

## Recommended Writer Strategy In AndroidAPS

At segment start:

1. capture one consistent snapshot time `T0`
2. compute the full effective profile snapshot at `T0`
3. gather pre-`T0` insulin history and split it into `history` and `history24`
4. gather active temp and active extended bolus state at `T0`
5. gather recent glucose sample history and ensure it includes the latest known sample at or before `T0`; include current glucose status only when an authoritative snapshot exists at `T0`
6. gather current meal aggregate state and recent carb-entry history
7. gather current temp target / override state and recent history
8. gather current running-mode state
9. gather autosens, dynISF, and activity inputs actually used by the algorithm at `T0`
10. mark coverage explicitly for every category
11. write the bootstrap `replay.seed`
12. continue with enacted event records and `aps.determine_basal` records

## Minimal v3 Example

This example shows the intended nested v3 seed shape without compatibility mirrors.

```json
{
  "schemaVersion": 3,
  "event": "replay.seed",
  "timestamp": 1709999940000,
  "replaySeed": {
    "source": "aaps",
    "coverage": {
      "insulinHistory": "complete",
      "insulinHistory24h": "complete",
      "currentTemp": "complete",
      "extendedBolus": "complete",
      "basalProfile": "complete",
      "glucoseHistory": "complete",
      "mealState": "partial",
      "tempTargets": "complete",
      "runningMode": "complete",
      "sensitivityState": "complete",
      "activityState": "complete",
      "pumpEnactment": "complete"
    },
    "continuity": {
      "reason": "export_start"
    },
    "profile": {
      "basalprofile": [
        { "minutes": 0, "rate": 0.85 },
        { "minutes": 360, "rate": 0.9 },
        { "minutes": 1080, "rate": 0.95 }
      ],
      "current_basal": 0.85,
      "target_bg": 100,
      "min_bg": 90,
      "max_bg": 110,
      "sens": 45,
      "carb_ratio": 9,
      "dia": 9,
      "insulinModel": "rapid-acting",
      "profile": {
        "enableSMB_with_COB": true,
        "enable_autoISF": true,
        "exercise_mode": false,
        "temptargetSet": false
      }
    },
    "glucose": {
      "atTime": 1709999940000,
      "glucoseStatus": {
        "glucose": 136,
        "noise": 1,
        "delta": 3,
        "short_avgdelta": 2.5,
        "long_avgdelta": 2.0,
        "date": 1709999940000
      },
      "history": [
        { "time": 1709999640000, "glucose": 133 },
        { "time": 1709999340000, "glucose": 131 }
      ]
    },
    "insulin": {
      "history": [
        {
          "kind": "temp_basal",
          "rate": 1.1,
          "duration": 30,
          "timestamp": "2024-03-09T15:40:00.000Z"
        },
        {
          "kind": "bolus",
          "amount": 1.2,
          "timestamp": "2024-03-09T15:30:00.000Z",
          "created_at": "2024-03-09T15:30:00.000Z"
        }
      ],
      "history24": [
        {
          "kind": "bolus",
          "amount": 3.1,
          "timestamp": "2024-03-09T08:15:00.000Z",
          "created_at": "2024-03-09T08:15:00.000Z"
        }
      ],
      "currentTemp": {
        "temp": "absolute",
        "duration": 10,
        "rate": 1.1,
        "minutesrunning": 20
      }
    },
    "meals": {
      "carbs": 42,
      "mealCOB": 18,
      "lastCarbTime": 1709997600000,
      "lastBolusTime": 1709998200000,
      "entries": []
    },
    "tempTargets": {
      "history": []
    },
    "runningMode": {
      "active": {
        "mode": "CLOSED_LOOP",
        "startTime": 1709996400000
      }
    },
    "sensitivity": {
      "autosensRatio": 1.0,
      "profilePercentage": 100
    },
    "activity": {
      "recentSteps5Minutes": 0,
      "recentSteps10Minutes": 0,
      "recentSteps15Minutes": 0,
      "recentSteps30Minutes": 0,
      "recentSteps60Minutes": 0,
      "phone_moved": false,
      "time_since_start": 120
    }
  }
}
```

Generic event-batch seeds may omit `glucose.glucoseStatus` when they do not come from a determine-basal snapshot.
In that case, `glucose.history` must still contain the latest known glucose sample at or before `T0` so importers can derive replay-needed fields.

```json
{
  "schemaVersion": 3,
  "event": "replay.seed",
  "timestamp": 1709999940000,
  "replaySeed": {
    "coverage": {
      "insulinHistory": "complete",
      "insulinHistory24h": "complete",
      "currentTemp": "complete",
      "extendedBolus": "missing",
      "basalProfile": "complete",
      "glucoseHistory": "complete",
      "mealState": "partial",
      "tempTargets": "complete",
      "runningMode": "complete",
      "sensitivityState": "missing",
      "activityState": "missing",
      "pumpEnactment": "missing"
    },
    "continuity": {
      "reason": "export_start"
    },
    "profile": {
      "basalprofile": [
        { "minutes": 0, "rate": 0.85 }
      ],
      "current_basal": 0.85,
      "target_bg": 100,
      "min_bg": 90,
      "max_bg": 110,
      "sens": 45,
      "carb_ratio": 9,
      "dia": 9,
      "profile": {
        "temptargetSet": false
      }
    },
    "glucose": {
      "atTime": 1709999940000,
      "history": [
        { "time": 1709999340000, "glucose": 131 },
        { "time": 1709999640000, "glucose": 133 },
        { "time": 1709999940000, "glucose": 136, "noise": 1 }
      ]
    },
    "insulin": {
      "history": [],
      "history24": [],
      "currentTemp": {
        "temp": "absolute",
        "duration": 0,
        "rate": 0.85,
        "minutesrunning": 0
      }
    },
    "meals": {
      "entries": []
    },
    "tempTargets": {
      "history": []
    },
    "runningMode": {
      "active": {
        "mode": "CLOSED_LOOP",
        "startTime": 1709999940000
      }
    }
  }
}
```

## Practical Checklist For AndroidAPS Implementation

- capture one consistent `T0`
- serialize the full effective profile state in force at `T0`
- serialize insulin history with exact pre/post-`T0` separation
- include active temp both as current state and as historical start event
- include active extended bolus state when applicable
- serialize recent glucose history, not just one glucose value
- ensure glucose history includes the latest known glucose sample at or before `T0`
- only serialize `glucose.glucoseStatus` when it comes from an authoritative `T0` snapshot such as `aps.determine_basal`
- serialize current meal state and recent carb-entry history
- serialize active temp target / override state
- serialize active running-mode state
- serialize autosens / adaptation / activity inputs actually in force
- mark coverage explicitly for every category
- emit one bootstrap seed per logical segment
- allow later repeated seeds only for physical-file rollover or another continuous-history export boundary
- emit later enacted events as top-level records
- use new logical segments, not arbitrary repeated seeds, when continuity changes
