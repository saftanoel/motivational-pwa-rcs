# Phase B: provisional design

> **Status: provisional. Nothing in this document is implemented.** It is a copy of
> §7 of the Phase A plan, kept here for reference. Product scope, milestones and
> the open decisions listed below will be reviewed separately before any work starts.
> The app as shipped uses only the `cozy:v1:*` localStorage keys described in the README.

## Phase B (provisional; design only, not implemented in Phase A)

Product scope will be reviewed separately. The desired capabilities stay on the list: **habits, routines, goals, journal, search, analytics, backup, reminders**, plus history and streaks.

- **Data model:**
  - mutable entity stores (letters, messages, categories, preferences, and later habits, routines, goals, journal entries), each with `id`, `rev` and tombstones
  - append-only activity events (`letter_opened`, `open_when_read`, `jar_drawn`, `study_logged`, `letter_written`, and later habit check-ins, routine steps, goal progress, journal events)
  - projections are derived only from events
- **Information each event needs so replays are reproducible:**
  - `eventId` (ULID), `type`, `schemaVersion`
  - `occurredAt` (UTC milliseconds) and the **IANA `timeZone`** in effect at the time
  - `deviceId` plus a monotonic per-device `seq`. The ordering key `(occurredAt, deviceId, seq)` is a placeholder until the decision below is made.
  - `entityId` plus `entityRev` where the content matters
  - the **outcome**, not the randomness (for example the chosen message ID)
  - any projection parameters that affect the result

  Replay is `fold(sorted events, initial state, params)`. Snapshots are only a cache: a full rebuild must equal the incremental result.
- **Milestones:**
  - M1 IndexedDB foundation
  - M2 Idempotent migration from `cozy:v1:*`
  - M3 Entity stores
  - M4 Event log (atomic appends, deduplication)
  - M5 Projection and replay engine
  - M6 Time layer (injected clock, explicit IANA zone, DST-aware day keys)
  - M7 Capability modules, scope to be decided: habits, routines, goals, journal, reminders
  - M8 Search, analytics (assumed on-device only, to be confirmed), backup (export/import)
  - M9 Hardening (performance, Safari/iOS eviction, end-to-end tests, docs)
- **Central challenge:** projections must be deterministic and identical whether built incrementally or rebuilt from scratch. That has to hold across migrations, timezone changes, DST and clock skew, in browser storage that can be evicted, with no server.
- **Success criteria:**
  - rebuild equals incremental for 100% of 1,000 generated logs of up to 5,000 events each
  - migration loses nothing and is idempotent (what this means for corrupt or recovery data depends on decision 2 below)
  - 0 partial events after an aborted append
  - rebuilding 10,000 events takes under 200 ms on the reference device
  - interactive offline launch in under 2 s
  - every time function takes `timeZone` as an argument
  - tests use a matrix of Europe/Bucharest, America/New_York, Asia/Kolkata, Australia/Lord_Howe, Pacific/Kiritimati and America/Santiago across DST transition dates, with expected values computed by hand for each zone. No test assumes the same wall-clock result in every zone, 24-hour days, or that local midnight exists. The suite also runs under two process `TZ` values.
- **Open design decisions** (each needs its own decision before M4 and M2; this plan doesn't settle them):
  1. **Event ordering.** The options are:
     - per-device sequence order: causal within one device, but needs a rule for merging devices
     - wall-clock `occurredAt` order: global, but exposed to clock skew and manual clock changes
     - a hybrid, such as a hybrid logical clock

     The choice affects replay determinism and the success criteria above.
  2. **Recovering corrupt migration data.** How M2 treats Phase A values that are corrupt or were preserved under `cozy:v1:recovery:*`: import, quarantine or show them to the user. This also decides what counts as a successful migration when such data exists.
