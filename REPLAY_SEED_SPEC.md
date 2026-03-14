# Replay Seed and Replay Log Spec

This document defines the replay data we should export from AAPS so the emulator can eventually perform high-fidelity replay without needing schema churn every time we improve the simulator.

It covers both:

- the current minimum payload the emulator already understands, and
- the fuller forward-compatible payload we should design for now.

The goal is to get the export contract right once, even if the emulator adopts the fields in stages.

## Goals

The replay export should make it possible to:

- reconstruct insulin state at replay start,
- anchor active temp basal state correctly,
- replay enacted treatments forward without double-counting,
- reconstruct the glucose context needed by later loop decisions,
- preserve enough state to distinguish exact replay from approximate replay,
- support future replay of temp targets, suspends, resumes, carbs, and richer glucose-derived inputs.

## Design Principles

- One seed defines one replay segment start state.
- The seed must describe one consistent snapshot time, called `T0`.
- Top-level events after the seed must be actual enacted events, not inferred events.
- Seeded state and later event stream must not overlap ambiguously.
- Coverage must be explicit so an empty dataset is distinguishable from a missing dataset.
- The format should be forward-compatible: extra fields may be written before the emulator consumes them.

## Current Emulator Contract

The current emulator code already accepts a subset of this spec.

- accepted `replay.seed` record shape: `src/lib/readaapslog.ts:55`
- parsed seed type: `src/lib/types.ts:298`
- current fidelity classification: `src/lib/replay/fidelity.ts:7`
- current temp anchoring behavior: `src/lib/replayHistory.ts:117`
- current temp anchor validation: `src/lib/readaapslog.ts:557`
- example seeded fixture: `src/lib/fixtures/analysis-log.schema-v2.seeded.jsonl:1`

Today the importer directly understands:

- insulin `history`
- insulin `history24`
- `currentTemp`
- `basalprofile`

## Frozen Runtime Contract

The runtime replay path is now frozen around one builder: `src/lib/replay/runtimeContract.ts`.

- `buildReplayRuntimeContract(parsedLog)` is the sole authority for runtime replay eligibility.
- Runtime modes are:
  - `exact_replay_supported`
  - `validation_only_unsupported`
- Stable unsupported reason codes are:
  - `unsupported_schema_version`
  - `missing_replay_seed`
  - `missing_seed_history`
  - `missing_seed_history24`
  - `missing_seed_current_temp`
  - `missing_seed_basalprofile`
  - `seed_event_conflict`
  - `seed_contract_invalid`
- Runtime replay uses only imported canonical events plus imported v2 replay seed state.
- Logged determine-basal outputs are validation-only and never generate runtime insulin events.

## Schema Sufficiency Decision

For the frozen runtime contract implemented in this repo, the decision is `current_v2_seed_sufficient`.

- If a v2 log contains the required imported seed fields, runtime replay may execute.
- If any required seed field is absent or invalid, runtime replay must not execute.
- The correct behavior for insufficient logs is explicit `validation_only_unsupported`, not degraded replay.

This document intentionally specifies more than that, because the replay roadmap already expects more replayable state.

## Replay Segment Model

A replay export is a time-ordered stream of records for one continuous segment.

Recommended segment shape:

1. exactly one `replay.seed` record at the start,
2. zero or more enacted top-level replay events,
3. zero or more `aps.determine_basal` records,
4. optional future checkpoint records.

Within a segment, records must be written in deterministic order.

## Snapshot Time `T0`

`T0` is the snapshot time captured by the `replay.seed` record.

Rules:

- all seeded state must describe the world as of exactly `T0`
- the first `aps.determine_basal` record after the seed should use the same effective snapshot
- events strictly before `T0` belong in seed state
- events at or after `T0` belong in the top-level stream

This is the single most important consistency rule in the spec.

## Full Forward-Compatible Seed Shape

```ts
type ReplaySeedRecord = {
  schemaVersion: 2;
  event: "replay.seed";
  timestamp: number; // T0, epoch ms
  replaySeed: ReplaySeedPayload;
};

type ReplaySeedPayload = {
  source?: string;
  timezone?: string;

  coverage?: ReplayCoverage;
  continuity?: ReplayContinuity;

  profile?: ReplayProfileSnapshot;
  glucose?: ReplayGlucoseSeed;
  insulin?: ReplayInsulinSeed;
  meals?: ReplayMealSeed;
  tempTargets?: ReplayTempTargetSeed;
  pump?: ReplayPumpSeed;
  sensitivity?: ReplaySensitivitySeed;
  activity?: ReplayActivitySeed;
  metadata?: ReplayMetadataSeed;

  // Backward-compatible aliases for the current importer.
  history?: ReplayHistoryItem[];
  history24?: ReplayHistoryItem[];
  currentTemp?: ReplayCurrentTemp;
  basalprofile?: ReplayBasalRate[];
};

type ReplayCoverage = {
  insulinHistory: "complete" | "partial" | "missing";
  insulinHistory24h: "complete" | "partial" | "missing";
  currentTemp: "complete" | "missing";
  basalProfile: "complete" | "missing";
  glucoseHistory: "complete" | "partial" | "missing";
  mealState: "complete" | "partial" | "missing";
  tempTargets: "complete" | "partial" | "missing";
  suspendState: "complete" | "partial" | "missing";
  sensitivityState: "complete" | "partial" | "missing";
  activityState: "complete" | "partial" | "missing";
};

type ReplayContinuity = {
  segmentId?: string;
  previousSegmentId?: string;
  reason?:
    | "export_start"
    | "app_restart"
    | "pump_reconnect"
    | "profile_change"
    | "insulin_config_change"
    | "data_gap"
    | "manual_export"
    | string;
  hadPriorGap?: boolean;
};

type ReplayProfileSnapshot = {
  basalprofile: ReplayBasalRate[];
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

  // Preserve all profile knobs that can change determine-basal behavior.
  profile: Record<string, unknown>;
};

type ReplayGlucoseSeed = {
  atTime: number; // T0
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
  history?: Array<{
    time: number;
    glucose: number;
    noise?: number;
    source?: string;
  }>;
};

type ReplayInsulinSeed = {
  history: ReplayHistoryItem[];
  history24?: ReplayHistoryItem[];
  currentTemp?: ReplayCurrentTemp;
  iob?: {
    iob: number;
    basaliob?: number;
    bolussnooze?: number;
    activity?: number;
    lastBolusTime?: number;
    time: number;
  };
};

type ReplayMealSeed = {
  carbs?: number;
  mealCOB?: number;
  lastCarbTime?: number;
  lastBolusTime?: number;
  bwFound?: boolean;
  bwCarbs?: boolean;
  slopeFromMaxDeviation?: number;
  slopeFromMinDeviation?: number;
  entries?: Array<{
    time: number;
    carbs: number;
    absorptionTime?: number;
    source?: string;
  }>;
};

type ReplayTempTargetSeed = {
  active?: {
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
  };
  history?: Array<{
    startTime: number;
    endTime?: number;
    targetBottom?: number;
    targetTop?: number;
    reason?: string;
  }>;
};

type ReplayPumpSeed = {
  suspended?: boolean;
  suspendTime?: number;
  resumeTime?: number;
  suspendResumeHistory?: Array<{
    type: "suspend" | "resume";
    time: number;
    source?: string;
  }>;
  reservoir?: number;
};

type ReplaySensitivitySeed = {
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

  // Forward-looking fields for dynISF / TDD / adaptation state.
  dynamicIsf?: Record<string, unknown>;
  tdd?: Record<string, unknown>;
};

type ReplayActivitySeed = {
  recentSteps5Minutes?: number;
  recentSteps10Minutes?: number;
  recentSteps15Minutes?: number;
  recentSteps30Minutes?: number;
  recentSteps60Minutes?: number;
  phone_moved?: boolean;
  time_since_start?: number;
  activity_scale_factor?: number;
  inactivity_scale_factor?: number;
};

type ReplayMetadataSeed = {
  appVersion?: string;
  pluginVersions?: Record<string, string>;
  algorithm?: string;
  notes?: string[];
};

type ReplayBasalRate = {
  minutes: number;
  rate: number;
};

type ReplayCurrentTemp = {
  temp: "absolute";
  duration: number;       // remaining minutes at T0
  rate: number;           // U/hr
  minutesrunning: number; // elapsed minutes at T0
};

type ReplayHistoryItem =
  | {
      _type: "Bolus";
      amount: number;
      timestamp: string;
      created_at: string;
    }
  | {
      eventType: "Temp Basal";
      rate: number;
      duration: number;
      timestamp: string;
    };
```

## Required Now vs Required Eventually

## Required now for current exact-ish replay foundation

These should be treated as mandatory for a high-quality seed today:

- `insulin.history`
- `insulin.history24`
- `profile.basalprofile` or backward-compatible top-level `basalprofile`
- `insulin.currentTemp` when a temp basal is active at `T0`
- `profile.profile` snapshot including insulin and safety-related determine-basal settings
- `glucose.glucoseStatus`
- `meals` current aggregate state
- `sensitivity.autosensRatio` if autosens is active

## Required eventually for high-fidelity replay-native behavior

These are not all consumed today, but should be in the spec now because they materially affect replay:

- glucose history window
- temp target state/history
- suspend/resume state/history
- meal entry history, not just aggregates
- sensitivity/adaptation state beyond plain autosens ratio
- active override/profile-percentage context
- activity-state inputs used by autoISF/activity logic

## Why each category matters

## Profile snapshot

Determine-basal behavior depends on far more than insulin history.

At seed time we need the effective profile values in force at `T0`, especially:

- basal schedule
- target range
- ISF and CR
- DIA and insulin model
- SMB settings
- exercise / temp-target behavior flags
- autoISF settings
- profile percentage and related knobs
- activity-related settings

Recommendation:

- always write the full effective profile object under `profile.profile`
- also duplicate the most important summary fields explicitly for readability

## Insulin state

Insulin replay needs more than current IOB.

It needs the treatment history that produced current IOB so future branch decisions can diverge correctly.

That means:

- bolus history
- temp basal history
- active temp state at `T0`
- basal schedule used to interpret temps

### `insulin.history`

`insulin.history` is the recent pre-`T0` insulin history needed for immediate replay.

Recommended inclusion rule:

- include every bolus with `eventTime < T0` and `eventTime >= T0 - DIA`
- include every temp basal whose interval overlaps the active-insulin window ending at `T0`
- always include the temp basal active at `T0`, even if it started before `T0 - DIA`

Representation rules:

- temp basal `rate` must be absolute U/hr
- temp basal `duration` must be original programmed duration
- temp basal `timestamp` must be original start time
- sort newest first
- nested timestamps should be ISO-8601 UTC strings

## `insulin.history24`

`insulin.history24` contains older pre-`T0` treatment history for longer lookback and fidelity diagnostics.

Recommended bucket rule:

- `history`: events relevant to the current DIA window
- `history24`: older events in `(T0 - 24h, T0 - DIA)`

Rules:

- include only events strictly before `T0`
- do not duplicate anything already in `history`
- if there are no older events, write `[]` and mark coverage complete

## `insulin.currentTemp`

If a temp basal is active at `T0`, write both:

1. `insulin.currentTemp`
2. the matching temp basal start event in `insulin.history`

Semantics:

- `duration` = remaining minutes at `T0`
- `minutesrunning` = elapsed minutes at `T0`
- `rate` = active absolute rate at `T0`

Neutral-temp rule:

- if no temp basal is active at `T0`, `insulin.currentTemp.duration` must be `0` and `rate` should equal the scheduled/profile basal active at `T0`, not `0`
- if an imported seed still carries a duration-0 neutral temp with `rate: 0`, the importer/runtime must canonicalize it back to the scheduled/profile basal before replay uses it

## Glucose seed

Replay eventually needs more than the one current glucose value.

Current and future replay benefit from:

- current glucose status at `T0`
- enough recent glucose history to reconstruct deltas and derived fields

Recommendation:

- always write `glucose.glucoseStatus`
- also write `glucose.history` with the recent CGM samples used to derive it

Suggested default window:

- at least the prior 30 minutes of CGM samples
- preferably 45 to 60 minutes if available

Why:

- `delta`, `short_avgdelta`, `long_avgdelta`, and other derived values depend on recent glucose history
- replay should eventually derive future glucose-status inputs from branch glucose state rather than copying logged future values

## Meal seed

Meal state materially changes loop behavior.

At minimum, seed the current aggregate meal state at `T0`:

- `carbs`
- `mealCOB`
- `lastCarbTime`
- `lastBolusTime`
- `bwFound`
- `bwCarbs`
- deviation-related slopes if available

Recommendation:

- also write recent carb entry history as `meals.entries`

Why:

- current determine-basal behavior depends on COB and carb timing
- future replay will be more robust if it can reconstruct meal state rather than trusting one frozen aggregate

## Temp target seed

Temp targets and related override state materially affect target BG, SMB behavior, and exercise-mode semantics.

Seed should include:

- currently active temp target, if any
- recent temp-target history if available

If no temp target is active, write explicit complete coverage rather than omitting the category ambiguously.

## Pump seed

Suspend/resume state can materially affect effective insulin delivery and replay continuity.

Seed should include:

- whether the pump is currently suspended at `T0`
- suspend start time if suspended
- recent suspend/resume history if available
- reservoir if that is useful for diagnostics or matching loop context

## Sensitivity/adaptation seed

Current replay already uses autosens ratio in some paths, and future replay may want richer adaptation state.

Seed should include:

- active autosens ratio
- variable sensitivity if available
- profile percentage / active override context
- future dynISF / TDD-derived state as opaque structured fields if necessary

Recommendation:

- capture the raw values AAPS actually used at `T0`, even if some are redundant with profile snapshot

## Activity seed

Activity-derived autoISF settings can affect outcomes.

If AAPS already has the values at `T0`, seed:

- recent steps windows
- phone movement flag
- time-since-start / inactivity context
- activity and inactivity scaling factors

This prevents replay from losing a real influence on sensitivity behavior.

## Coverage rules

Coverage must be explicit.

Examples:

- if there were no temp targets active and no temp targets in the relevant history window, set `tempTargets: "complete"`
- if meal entries are unavailable but aggregate COB/carbs are present, set `mealState: "partial"`
- if glucose history is missing but current glucose status is present, set `glucoseHistory: "partial"`

Do not treat empty and missing as the same thing.

## Backward-Compatible Current Fields

Until the emulator imports nested seed categories directly, AAPS should mirror the current minimum fields at the top level inside `replaySeed`:

- `history = insulin.history`
- `history24 = insulin.history24`
- `currentTemp = insulin.currentTemp`
- `basalprofile = profile.basalprofile`

That preserves compatibility while allowing the richer structure to be logged immediately.

## Top-Level Replay Event Records

After the seed, later real events should be emitted as top-level records.

These records represent enacted history, not inferred history.

## Current top-level events already supported

### `treatment.bolus`

```ts
{
  schemaVersion: 2,
  event: "treatment.bolus",
  timestamp: number,
  bolus: {
    id: number,
    timestamp: number,
    amount: number,
    type: string,
    isBasalInsulin: boolean
  }
}
```

### `treatment.temp_basal`

```ts
{
  schemaVersion: 2,
  event: "treatment.temp_basal",
  timestamp: number,
  tempBasal: {
    rate: number,
    duration: number,
    timestamp: number
  }
}
```

## Additional top-level events we should define now

These are recommended even if the emulator consumes them later.

### `treatment.carb`

```ts
{
  schemaVersion: 2,
  event: "treatment.carb",
  timestamp: number,
  carb: {
    carbs: number,
    absorptionTime?: number,
    enteredBy?: string,
    timestamp: number
  }
}
```

### `treatment.temp_target`

```ts
{
  schemaVersion: 2,
  event: "treatment.temp_target",
  timestamp: number,
  tempTarget: {
    startTime: number,
    endTime?: number,
    targetBottom?: number,
    targetTop?: number,
    reason?: string
  }
}
```

### `pump.suspend`

```ts
{
  schemaVersion: 2,
  event: "pump.suspend",
  timestamp: number,
  suspend: {
    timestamp: number,
    reason?: string
  }
}
```

### `pump.resume`

```ts
{
  schemaVersion: 2,
  event: "pump.resume",
  timestamp: number,
  resume: {
    timestamp: number,
    reason?: string
  }
}
```

### `glucose.sample`

```ts
{
  schemaVersion: 2,
  event: "glucose.sample",
  timestamp: number,
  glucose: {
    timestamp: number,
    glucose: number,
    noise?: number,
    source?: string
  }
}
```

### `profile.change`

```ts
{
  schemaVersion: 2,
  event: "profile.change",
  timestamp: number,
  profileSnapshot: ReplayProfileSnapshot
}
```

### `replay.checkpoint`

Future lightweight checkpoint event for long-running continuous logs.

```ts
{
  schemaVersion: 2,
  event: "replay.checkpoint",
  timestamp: number,
  checkpoint: {
    profile?: ReplayProfileSnapshot,
    glucose?: ReplayGlucoseSeed,
    insulin?: Omit<ReplayInsulinSeed, "history24">,
    meals?: ReplayMealSeed,
    tempTargets?: ReplayTempTargetSeed,
    pump?: ReplayPumpSeed,
    sensitivity?: ReplaySensitivitySeed,
    activity?: ReplayActivitySeed,
    coverage?: ReplayCoverage
  }
}
```

`replay.checkpoint` is not a replacement for `replay.seed`. It is a future optimization for long continuous logs.

## Deterministic Ordering Rules

When multiple records have the same timestamp, write them in a stable order.

Recommended order at equal timestamps:

1. enacted treatment / pump / target / carb events
2. profile change events
3. glucose samples
4. `aps.determine_basal`
5. replay checkpoint events

Rationale:

- the loop decision at a time should see the events that have already happened at that time
- checkpoints should be observational, not causally prior

## Timestamp and Format Rules

- top-level record timestamps: epoch ms
- nested treatment history timestamps: ISO-8601 UTC strings
- glucose sample history may use epoch ms for compactness
- all timestamps must be normalized consistently
- all seeded state must come from one logical snapshot at `T0`

## Dedupe Rules

The same enacted event must not appear in more than one place unless explicitly intended as a compatibility mirror.

Rules:

- do not duplicate the same treatment in `insulin.history` and `insulin.history24`
- do not duplicate a seeded treatment later as a top-level event
- do not duplicate an event in both rich nested fields and current compatibility aliases unless the aliases are direct mirrors of the same canonical data

Recommended implementation approach:

- build one canonical internal event model in AAPS
- derive both the rich seed payload and backward-compatible aliases from that canonical model

## Exact Replay Requirements

Replay can only be considered exact when all materially relevant state is present and the runtime actually uses it.

At minimum that means:

- complete insulin history coverage
- complete basal schedule coverage
- safely anchored active temp if one exists
- current glucose status available
- required meal / COB state available
- required temp target / override state available
- required sensitivity state available
- no continuity gap across the segment start

If those are not all true, the export is still valuable, but fidelity should be considered approximate.

## Segment Boundaries and When to Emit a New Seed

Write exactly one full `replay.seed` at the start of each segment or file.

Start a new seeded segment when continuity may have changed materially, including:

- app or loop service restart
- new export session
- pump reconnect after a gap
- missing pump or CGM data gap
- profile or basal schedule change
- DIA change
- insulin model or insulin peak change
- plugin/config change that affects determine-basal behavior
- any case where the next decision should not be replayed from the previous segment's assumptions

## Hourly policy

Do not emit repeated hourly full `replay.seed` records into one continuous stream.

If hourly restart points are desired:

1. rotate to a new segment hourly, or
2. later add `replay.checkpoint`

## What Not To Encode Loosely

Avoid underspecified or lossy export practices such as:

- writing only current IOB without treatment history
- writing only `current_basal` without full basal schedule
- writing only a current temp summary without the matching temp start event
- writing current meal aggregates without any indication of whether meal history is complete
- writing events inside a plain DIA timestamp cutoff when their effect overlaps from before the cutoff
- mixing pre-`T0` and post-`T0` state into the seed

## Recommended Writer Strategy in AAPS

At segment start:

1. capture one consistent snapshot time `T0`
2. compute the full effective profile snapshot at `T0`
3. gather pre-`T0` insulin history and split it into `history` and `history24`
4. gather current glucose status and recent glucose sample history
5. gather current meal aggregate state and recent carb-entry history
6. gather current temp target / override state and recent history
7. gather pump suspend/resume state/history
8. gather autosens/dynISF/activity inputs actually used by the algorithm at `T0`
9. mark coverage explicitly for every category
10. write `replay.seed`
11. then continue with enacted event records and `aps.determine_basal` records

## Minimal Compatible Example

This example is compatible with the current importer while also carrying richer future fields.

```json
{
  "schemaVersion": 2,
  "event": "replay.seed",
  "timestamp": 1709999940000,
  "replaySeed": {
    "source": "aaps",
    "coverage": {
      "insulinHistory": "complete",
      "insulinHistory24h": "complete",
      "currentTemp": "complete",
      "basalProfile": "complete",
      "glucoseHistory": "complete",
      "mealState": "partial",
      "tempTargets": "complete",
      "suspendState": "complete",
      "sensitivityState": "complete",
      "activityState": "complete"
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
          "eventType": "Temp Basal",
          "rate": 1.1,
          "duration": 30,
          "timestamp": "2024-03-09T15:40:00.000Z"
        },
        {
          "_type": "Bolus",
          "amount": 1.2,
          "timestamp": "2024-03-09T15:30:00.000Z",
          "created_at": "2024-03-09T15:30:00.000Z"
        }
      ],
      "history24": [
        {
          "_type": "Bolus",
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
      "lastBolusTime": 1709998200000
    },
    "tempTargets": {},
    "pump": {
      "suspended": false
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
    },

    "history": [
      {
        "eventType": "Temp Basal",
        "rate": 1.1,
        "duration": 30,
        "timestamp": "2024-03-09T15:40:00.000Z"
      },
      {
        "_type": "Bolus",
        "amount": 1.2,
        "timestamp": "2024-03-09T15:30:00.000Z",
        "created_at": "2024-03-09T15:30:00.000Z"
      }
    ],
    "history24": [
      {
        "_type": "Bolus",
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
    },
    "basalprofile": [
      { "minutes": 0, "rate": 0.85 },
      { "minutes": 360, "rate": 0.9 },
      { "minutes": 1080, "rate": 0.95 }
    ]
  }
}
```

## Practical Checklist for AAPS Implementation

- capture one consistent `T0`
- serialize the full effective profile state in force at `T0`
- serialize insulin history with exact pre/post-`T0` separation
- include active temp both as current state and as historical start event
- serialize recent glucose history, not just one glucose value
- serialize current meal state and, if possible, carb-entry history
- serialize active temp target / override state
- serialize pump suspend/resume state
- serialize autosens / adaptation / activity inputs actually in force
- mark coverage explicitly for every category
- emit one full seed per segment
- emit later enacted events as top-level records
- use new segments, not repeated full seeds, when continuity changes
