# Air / Junie prompt sequence

Paste these one at a time into JetBrains Air (or Junie in WebStorm), with the repo `D:\c9-booth-game` open. After each one: run `npm run dev`, play it, then `npm run build`. Commit when it works. Note anything Air got wrong or right in `AI_SHOWCASE.md` (that's the bonus-prize entry).

---

## Prompt 1 — Deterministic simulation core
Read `.junie/guidelines.md` and `docs/DESIGN.md` first.

Create a pure TypeScript simulation for the game "Updraft", with no Phaser imports, in `src/sim/`:
- `rng.ts`: a small seeded PRNG (mulberry32) with `next()` and `range(min, max)`.
- `course.ts`: `generateCourse(seed)` returns a fixed-length course (about 50 s at base speed) made of cloud-wall segments (top and bottom heights) and boost gates, using only the seeded RNG.
- `sim.ts`: a `Sim` class stepped at a fixed 60 ticks per second with `step(pressed: boolean)`. The glider moves right at constant base speed; pressed = climb, released = dive, with clamped vertical velocity. Passing a gate gives a short speed boost; touching a wall causes a 60-tick stall. Track `tick`, `x`, `y`, `finished` and `finishTicks`.
- All constants in `src/sim/constants.ts`. No `Math.random()` or `Date` anywhere in `src/sim/`.

Add Vitest and a test proving that two Sims with the same seed and the same input sequence end with identical state and finishTicks.

## Prompt 2 — Recording and replay
In `src/sim/`, add `recording.ts`:
- `Recorder` captures input changes only, as `[tick, pressed]` pairs.
- A `Run` type: `{ version, seed, name, events, finishTicks, createdAt }`.
- `Replayer` feeds a `Run` back into a fresh `Sim` tick by tick.

Add a test: record a scripted run, replay it, and assert the same finishTicks and the same final position.

## Prompt 3 — Race scene
Create `src/scenes/RaceScene.ts` that drives the Sim with a fixed-timestep accumulator (render at the display rate, simulate at 60 Hz):
- Draw the course with simple original vector shapes (Phaser Graphics): soft cloud walls, glowing ring gates, a sky gradient.
- The player glider is solid; an optional ghost glider (from a `Run`) is drawn at 40% opacity with its name above it.
- Input: hold the mouse button, touch or Space to climb.
- HUD: elapsed time, and a live gap to the ghost (green when ahead, red when behind).
- 3-2-1 countdown at the start; on finish, pass the player's `Run` and the ghost's to a ResultScene.

## Prompt 4 — Booth flow
Add the scenes AttractScene, PickRivalScene and ResultScene, plus a `storage.ts` wrapper over localStorage:
- Attract: replays saved ghosts racing each other, shows "BEAT THE PROS" and a leaderboard ticker; any input goes to PickRival.
- PickRival: cards for each saved pro ghost (name, time, "fans who beat them today").
- Result: your time vs the ghost's, win/lose banner, 3-letter initials entry, today's rank. Return to Attract after 15 s idle.
- Persist the top 20 times, the pro ghosts, and a daily "fans who beat the pros" counter.

## Prompt 5 — Pro mode and sample ghosts
- A hidden staff shortcut (Shift+P on the Attract screen) opens a Pro Record mode: play a run, then name it and save it as a pro ghost.
- Add Export/Import of all ghosts as a JSON file, for moving them between booth machines.
- Ship 3 sample ghosts in `public/ghosts/*.json`, labelled "Sample pro ghost". I'll record these myself.

## Prompt 6 — Juice and polish
Add screen shake on wall hits, particle trails, gate boost flashes, simple WebAudio synth sounds (no audio files), and a finish-line celebration. Keep 60 fps on a mid-range laptop. Every asset must be original. Update `public/assets/README.md`.

---

## After each prompt (Claude does this part)
- Review the diff, run the tests and build, commit with a clear message, and push.
- Add a short entry to `AI_SHOWCASE.md`: the prompt, what Air produced, and what had to be fixed.
