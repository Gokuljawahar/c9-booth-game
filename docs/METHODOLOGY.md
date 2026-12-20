# Methodology

## Process

## Tools and environment

## Decisions and trade-offs

- RaceScene uses a millisecond accumulator for 60 Hz simulation and interpolates
  gliders between ticks. Long background frames are capped at 250 ms. A three-second
  countdown precedes input recording. Ghost arrival positions determine the live
  time gap; ghost seed selects the shared course. ResultScene receives both runs.

- Recordings store only changes from an initially released input. Event ticks
  are zero-based and applied before the corresponding simulation step, including
  during stalls. Recorder owns the live Sim; Replayer creates a fresh seeded Sim.
  Run metadata includes a format version and caller-supplied creation timestamp
  so the simulation remains independent of wall-clock time.

- Updraft's simulation lives in src/sim/ without rendering dependencies. Seeded
  Mulberry32 course generation and fixed 60 Hz input steps support ghost replay.
- Positive y points down. Vertical steering approaches a target velocity smoothly;
  diving adds forward speed and climbing spends it. Gate chains add 0.25 to the
  multiplier up to x3; misses and wall hits reset the chain. Wall hits freeze
  movement for the following 60 ticks. Gate timestamps use the crossing tick.
- Courses span 16,000 units (50 seconds at base speed). Actual finish time depends
  on the racing line, boosts, and stalls; physics still needs playtesting in a UI.

## Testing and QA

- Browser runtime checks exercised countdown freezing, keyboard and pointer input
  state, ghost opacity, a complete race and results handoff, and FIT resizing to
  640x360. No browser console errors were captured. These checks used scene/input
  state programmatically; physical touchscreen behavior still needs device testing.

- Recording tests round-trip a scripted run through JSON and verify exact final
  state and finish ticks, as well as change-only events and released-input replay.

- Vitest covers full-run deterministic input replay, seeded course generation,
  momentum steering, and exact stall duration, including eventual completion
  when the player continually dives into walls.

## Lessons learned
