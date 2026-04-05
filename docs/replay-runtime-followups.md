# Replay Runtime Follow-ups

- Temporary emulator-side tolerance: checkpoint active-temp comparison currently allows `+/-1 minute` duration drift to absorb replay rounding artifacts.
- Preferred long-term fix: make exported checkpoint temp state and replay temp reconstruction align exactly so this tolerance can be removed.

- Temporary emulator-side tolerance: checkpoint meal continuity currently compares reconstructed timing and entry totals, but does not require exact `mealCOB` or aggregate `carbs` snapshot parity.
- Preferred long-term fix: tighten the producer/runtime contract so exported meal snapshots are complete enough for strict parity checks instead of relaxed emulator-side validation.

- These are implementation accommodations, not spec changes.
