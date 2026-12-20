# Methodology

## Process

## Tools and environment

## Decisions and trade-offs

- Updraft's simulation lives in src/sim/ without rendering dependencies. Seeded
  Mulberry32 course generation and fixed 60 Hz input steps support ghost replay.
- Positive y points down. Vertical steering approaches a target velocity smoothly;
  diving adds forward speed and climbing spends it. Gate chains add 0.25 to the
  multiplier up to x3; misses and wall hits reset the chain. Wall hits freeze
  movement for the following 60 ticks. Gate timestamps use the crossing tick.
- Courses span 16,000 units (50 seconds at base speed). Actual finish time depends
  on the racing line, boosts, and stalls; physics still needs playtesting in a UI.

## Testing and QA

- Vitest covers full-run deterministic input replay, seeded course generation,
  momentum steering, and exact stall duration, including eventual completion
  when the player continually dives into walls.

## Lessons learned
