# AI Showcase

## Tools used
- **JetBrains Air**: builds each feature from a scoped prompt (see `docs/AIR_PROMPTS.md`).
- **Junie (in WebStorm)**: small, targeted fixes.
- **WebStorm**: running, testing and debugging.
- **Claude**: prompt drafting, code review, git.

## Build log

### 2026-12-20: Prompt 1, deterministic simulation core (Air)
- **Asked for:** a pure TypeScript sim with a seeded course, fixed 60 Hz steps, momentum physics, gate multiplier, wall stalls, and a determinism test.
- **Air produced:** `src/sim/` (rng, course, sim, constants), 4 Vitest tests, `npm test` script, and an `AGENTS.md` guide. It also documented its physics decisions in `docs/METHODOLOGY.md` unprompted.
- **Review found:** after hitting a wall, the glider is clamped exactly onto the wall edge, and the `<=`/`>=` check counts that as a new hit, even when steering away. A probe run hit the top wall at tick 87, then stalled 7 more times in 10 s while diving away. Fixed by Junie (below).

### 2026-12-20: Wall-stall fix (Junie in WebStorm)
- **Asked for:** stop the repeat stall after a wall hit, plus a regression test.
- **Junie produced:** a direction-aware hit check (only moving into a wall counts), a small push-off from the wall after a stall (`WALL_SEPARATION`), and a new test (5 tests pass).
- **Verified:** before the fix, the glider re-hit the top wall about 1 s after the first stall while steering away. After the fix there are no extra hits; the next stall only happens when the player keeps diving into the floor.

## Challenges solved

## Time saved
