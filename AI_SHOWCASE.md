# AI Showcase

## Tools used
- **JetBrains Air**: builds each feature from a scoped prompt (see `docs/AIR_PROMPTS.md`).
- **Junie (in WebStorm)**: small, targeted fixes.
- **WebStorm**: running, testing and debugging.
- **Claude Code**: planning, prompt drafting, code review, git, and the booth-readiness work of 23 December.

## Build log

### 2026-12-20: Prompt 1, deterministic simulation core (Air)
- **Asked for:** a pure TypeScript sim with a seeded course, fixed 60 Hz steps, momentum physics, gate multiplier, wall stalls, and a determinism test.
- **Air produced:** `src/sim/` (rng, course, sim, constants), 4 Vitest tests, `npm test` script, and an `AGENTS.md` guide. It also documented its physics decisions in `docs/METHODOLOGY.md` unprompted.
- **Review found:** after hitting a wall, the glider is clamped exactly onto the wall edge, and the `<=`/`>=` check counts that as a new hit, even when steering away. A probe run hit the top wall at tick 87, then stalled 7 more times in 10 s while diving away. Fixed by Junie (below).

### 2026-12-20: Wall-stall fix (Junie in WebStorm)
- **Asked for:** stop the repeat stall after a wall hit, plus a regression test.
- **Junie produced:** a direction-aware hit check (only moving into a wall counts), a small push-off from the wall after a stall (`WALL_SEPARATION`), and a new test (5 tests pass).
- **Verified:** before the fix, the glider re-hit the top wall about 1 s after the first stall while steering away. After the fix there are no extra hits; the next stall only happens when the player keeps diving into the floor.

### 2026-12-20: Prompt 2, recording and replay (Air)
- **Asked for:** record input changes as `[tick, pressed]` pairs, a versioned `Run` format, and a replayer, with a round-trip test.
- **Air produced:** `Recorder`, `Replayer` and the `Run` type in `src/sim/recording.ts`, with a `RUN_VERSION` check, and the clock passed in by the caller so the sim stays deterministic. 7 tests pass.
- **Review:** clean. A 50 s ghost is a few dozen events, so it is tiny to store and share.

### 2026-12-20: Prompt 3, race scene (Air)
- **Asked for:** a Phaser race scene running the sim at a fixed 60 Hz, original vector art, an optional ghost at 40% opacity, a live gap timer, and a countdown.
- **Air produced:** `RaceScene` and `ResultScene`, with smooth drawing between sim steps, long tab-pause protection, and a gap timer based on when the ghost actually reached the same distance (so it counts the ghost's stalls). It also kept the visible cloud edge in line with the collision edge.
- **Verified in the browser:** the title leads into the race; the sky, cloud walls, gates, HUD and stall indicator render correctly.

### 2026-12-20: Prompt 4, booth flow (Air)
- **Asked for:** attract, rival-pick and result screens, localStorage leaderboard, a daily "fans who beat the pros" counter, a "Today's Champ" fan ghost, and per-gate gaps for analytics.
- **Air produced:** `AttractScene`, `PickRivalScene`, an updated `ResultScene`, and `BoothStorage`, which keeps working in memory if localStorage fails. 10 tests pass.
- **Verified in the browser:** attract screen leads to Choose Your Rival, with an empty-state message; no console errors.

### 2026-12-20: Prompts 5 and 5b, pro mode, ghost sharing and booth analytics (Air)
- **Asked for:** a hidden staff recording mode, JSON export/import of ghosts, 3 sample ghost files, and a staff analytics screen (time-loss heatmap, win rate per pro, runs today).
- **Air produced:** `StaffScene`, `AnalyticsScene`, `ghosts.ts` (import/export with duplicate-free merging), `analytics.ts`, and 13 passing tests.
- **Notable:** Air refused to invent fake player recordings. It shipped the sample files as empty templates with instructions to record real runs, which keeps the demo honest.

### 2026-12-20: Prompt 6, juice and polish (Air)
- **Asked for:** speed lines, zoom-out at speed, gate whoosh, wall shake, trails, finish celebration and synth sounds, all original, keeping 60 fps.
- **Air produced:** `RaceEffects` (capped at 180 particles and 24 streaks) and `RaceSynth` (WebAudio oscillators, max 8 voices, no audio files). It also documented every asset as original in `public/assets/README.md`, and kept the HUD steady while the world shakes.

### 2026-12-20: V2-1, aim drill simulation (Air)
- **Asked for:** replace the glider sim with three deterministic 20-second drills (Flick, Track, Discipline), keeping the seeded random numbers and the record/replay pattern.
- **Air produced:** `src/sim/drills/` with the three drills and the session that runs them, plus a new run format that stores only changes in pointer position and clicks. Old glider runs are rejected.

### 2026-12-20: V2-2, drill screen and per-drill analytics (Air)
- **Asked for:** a broadcast-style drill screen with the pro's ghost crosshair, name plate and trail, a timing tower, countdowns with instructions, and mouse, touch and keyboard input.
- **Air produced:** the new `RaceScene`, `src/ui/theme.ts`, score gaps for each drill, and an analytics screen showing where fans lose the most points to each pro.
- **Design change:** Flick targets now appear on a fixed one-second beat. Before, each hit spawned the next target, so a player and a ghost could be looking at different targets. A new test checks that sessions with different inputs see the same target on every tick.
- **Trade-off:** scoring changed, so the run version and storage key were bumped. Earlier recordings must be made again.
- **Verified:** 15 tests, the type-check and the production build pass.

### 2026-12-23: Ghost Aim branding and README (Claude)
- **Asked for:** apply a prepared patch that removes the remaining Updraft wording and aircraft art from the booth screens and rewrites the README.
- **Claude did:** tested the patch separately, pushed it, then merged it with the V2-2 work and resolved four text conflicts.

### 2026-12-23: Booth readiness, duel and sound (Claude Code, not a JetBrains tool)
- **Asked for:** review the repo against a written brief, then close the gaps in priority order.
- **Review found:** Track was worth about 5% of a strong score and Discipline gave nearly everyone the same points, so the duel was often decided in the first drill. Browser storage filled after 35 to 44 scripted sessions against a ghost. The rival screen never timed out. The build used absolute paths that break when served from a subfolder.
- **Claude Code produced:** balanced scoring (run version 4), summary-only session storage, idle resets, a relative build path, the two-sided score bar, "who hit first" callouts, a real ghost replay on the intro, synthesized sound and particles adapted from Air's earlier `RaceSynth` and `RaceEffects`, and a development-only repeated-session check.
- **Left for JetBrains Air:** the second screen and the Pilot Card (prompts V2-4a and V2-4b).

## Challenges solved

## Time saved
