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
- **Review found:** after hitting a wall, the glider is clamped exactly onto the wall edge, and the `<=`/`>=` check counts that as a new hit, even when steering away. A probe run hit the top wall at tick 87, then stalled 7 more times in 10 s while diving away. Next step: a fix through Junie.

## Challenges solved

## Time saved
