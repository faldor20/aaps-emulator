# Replay Seed Spec

This document defines the recommended `schemaVersion: 2` replay seed payload for exporting logs from AAPS into the emulator's replay-native import format.

It is intended as an implementation spec for the AAPS side.

## Purpose

`replay.seed` captures the pre-window state needed to replay the loop forward from a known starting point.

The seed should make it possible to:

- reconstruct branch insulin state at the start of the imported segment,
- anchor any active temp basal at that same instant,
- interpret temp basals against the correct basal schedule,
- reduce replay drift at the beginning of the imported timeline.

## Current Emulator Contract

The current emulator code accepts the following seed structure:

- accepted record shape: `src/lib/readaapslog.ts:55`
- parsed seed type: `src/lib/types.ts:298`
- fidelity classification: `src/lib/replay/fidelity.ts:7`
- active temp anchoring: `src/lib/replayHistory.ts:117`
- current temp anchor validation: `src/lib/readaapslog.ts:557`
- example seeded fixture: `src/lib/fixtures/analysis-log.schema-v2.seeded.jsonl:1`

This document goes a bit further and defines the intended writer behavior for AAPS.

## Record Shape

```ts
type ReplaySeedRecord = {
  schemaVersion: 2;
  event: "replay.seed";
  timestamp: number; // T0, epoch ms
  replaySeed: {
    history: ReplayHistoryItem[];
    history24: ReplayHistoryItem[];
    currentTemp?: {
      temp: "absolute";
      duration: number;       // remaining minutes at T0
      rate: number;           // U/hr
      minutesrunning: number; // elapsed minutes at T0
    };
    basalprofile: Array<{
      minutes: number; // minutes from local midnight
      rate: number;    // U/hr
    }>;
    source?: string;

    // Recommended metadata for explicit completeness semantics.
    coverage?: {
      history: "complete" | "partial" | "missing";
      history24: "complete" | "partial" | "missing";
      currentTemp: "complete" | "missing";
      basalprofile: "complete" | "missing";
    };
  };
};

type ReplayHistoryItem =
  | {
      _type: "Bolus";
      amount: number;      // U
      timestamp: string;   // ISO-8601 UTC
      created_at: string;  // ISO-8601 UTC
    }
  | {
      eventType: "Temp Basal";
      rate: number;        // U/hr, absolute
      duration: number;    // minutes, original programmed duration
      timestamp: string;   // ISO-8601 UTC start time
    };
```

## Core Time Definition

- `timestamp` is the seed snapshot time, called `T0`.
- Every field in the seed payload must describe state as of exactly `T0`.
- The first `aps.determine_basal` record after the seed should use the same effective snapshot time.
- If an event occurs exactly at `T0`, it should be written as a top-level treatment event, not folded into the seed.

## Required Data

For high-fidelity replay, AAPS should write all of the following in the seed:

1. `history`
2. `history24`
3. `basalprofile`
4. `currentTemp` when a temp basal is active at `T0`

If any of those are unavailable, the import should still be written, but replay fidelity should be considered approximate.

## `history`

`history` is the pre-`T0` insulin history needed for immediate replay near the beginning of the imported segment.

### What to include

- every bolus whose effect may still matter at `T0`,
- every temp basal whose effect may still matter at `T0`,
- the temp basal active at `T0`, if any.

### Recommended inclusion rule

Use the active-insulin overlap window, not a naive event timestamp cutoff.

- Include every bolus with `eventTime < T0` and `eventTime >= T0 - DIA`.
- Include every temp basal whose interval overlaps the active-insulin window ending at `T0`.
- Always include the temp basal active at `T0`, even if it started before `T0 - DIA`.

### Temp basal representation rules

- `rate` must be absolute U/hr.
- `duration` must be the original programmed duration, not remaining duration.
- `timestamp` must be the original start time of the temp basal.

### Ordering

- Sort newest first.
- Use ISO-8601 UTC strings with `Z`.

## `history24`

`history24` contains additional older pre-`T0` treatment history for longer-horizon replay fidelity.

### Recommended bucket rule

- `history`: events relevant to the current DIA window
- `history24`: additional older events in `(T0 - 24h, T0 - DIA)`

### What to include

- older boluses and temp basals not already present in `history`,
- only events strictly before `T0`,
- up to 24 hours of lookback.

### Deduplication rules

- Do not duplicate an event already present in `history`.
- Do not duplicate a seeded event later as a top-level treatment event.
- If overlap cannot be avoided in source code, dedupe before writing.

### Empty vs missing

If there are genuinely no older events to include, write:

- `history24: []`
- `coverage.history24 = "complete"`

That distinguishes an intentionally empty window from missing data.

## `currentTemp`

`currentTemp` is a snapshot summary of the temp basal active at `T0`.

Only include it when a temp basal is active at `T0`.

### Required semantics

- `temp` should be `"absolute"`
- `duration` is remaining minutes at `T0`
- `minutesrunning` is elapsed minutes at `T0`
- `rate` is the active absolute U/hr rate at `T0`

### Safe anchoring rule

The current emulator treats `currentTemp` as safely anchored when one of the following is true:

- `duration <= 0`, or
- `minutesrunning > 0`, or
- there is a matching temp basal event in imported history that overlaps `T0`

### Writer recommendation

If a temp basal is active at `T0`, always do both:

1. write `currentTemp`, and
2. include the matching temp basal start event in `history`

That avoids anchor ambiguity and preserves exact replay potential.

## `basalprofile`

`basalprofile` is the complete basal schedule in effect at `T0`.

### Requirements

- include the full schedule, not just `current_basal`
- each item is `{ minutes, rate }`
- `minutes` means minutes from local midnight
- items should be sorted ascending by `minutes`
- rates are absolute U/hr

### Why it matters

The replay engine uses the basal schedule when converting temp basal history into insulin effect.

## Top-Level Events After the Seed

After the initial `replay.seed`, later real events should be written as separate top-level records.

Current supported treatment records are:

### Bolus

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

### Temp basal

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

These should represent actual enacted treatments, not inferred ones.

## Timestamp Rules

- top-level record timestamps: epoch ms
- nested replay history timestamps: ISO-8601 UTC strings
- all timestamps must be normalized consistently
- all seed contents must be generated from the same logical snapshot time `T0`

## Writer Timing Rules

## Write one full seed per segment

Write exactly one full `replay.seed` at the start of each exported log segment or file.

Recommended placement:

1. write `replay.seed`
2. then write the first `aps.determine_basal` for that segment
3. then write later treatment and loop records in time order

## When to start a new seeded segment

Start a new segment and emit a new full seed when continuity may be broken, including:

- app or loop service restart
- pump reconnect after a gap
- new export session
- basal profile or schedule change
- DIA change
- insulin model or peak-time change
- any continuity break where replay should not rely on the previous seed

## Hourly seed policy

Do not write repeated hourly full seeds into the same continuous import stream.

Reasons:

- current importer downgrades fidelity when multiple `replay.seed` records are present,
- repeated full seeds create duplication,
- a full seed is intended to define segment start state, not periodic checkpoints.

If hourly restart points are desired, use one of these approaches instead:

1. rotate to a new seeded segment hourly, or
2. add a future lightweight `replay.checkpoint` event type

## What not to include in the seed

Do not include:

- events at or after `T0`
- duplicate copies of the same treatment across `history`, `history24`, and later top-level events
- temp basal remaining duration encoded as if it were original event duration
- percent temp basals without converting them to absolute rates first

## Recommended Future Extensions

The current parser and replay engine are still evolving. For full replay-native fidelity, the roadmap also points toward supporting additional seeded or replayed state such as:

- temp targets / overrides
- suspend / resume
- carbs / meal state
- richer glucose history

Those should be added as explicit future schema fields rather than overloading the current insulin-only `history` arrays.

## Minimal Example

```json
{
  "schemaVersion": 2,
  "event": "replay.seed",
  "timestamp": 1709999940000,
  "replaySeed": {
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
    ],
    "coverage": {
      "history": "complete",
      "history24": "complete",
      "currentTemp": "complete",
      "basalprofile": "complete"
    },
    "source": "aaps"
  }
}
```

## Practical Implementation Checklist for AAPS

- capture one consistent snapshot time `T0`
- gather insulin history before `T0`
- split it into `history` and `history24`
- include the active temp basal both as `currentTemp` and as a matching history event
- export the full active basal schedule as `basalprofile`
- write exactly one full seed at segment start
- write subsequent enacted bolus and temp-basal events as top-level records
- rotate to a new seeded segment when continuity breaks
