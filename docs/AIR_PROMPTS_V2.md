# Air prompts v2 — GHOST AIM

Paste one at a time into JetBrains Air with `D:\c9-booth-game` open. After each, play it, then tell Claude "V2 prompt N done".

---

## V2-1: Aim drill simulation (replaces the glider)
Read `docs/PRODUCT_BRIEF.md`, `.junie/guidelines.md` and `AGENTS.md` first.

We are pivoting from the glider game to GHOST AIM, a 3-drill aim game where a pro's recorded crosshair ghost plays next to you. Keep `src/sim/rng.ts` and the Recorder/Replayer/Run pattern; replace the glider-specific sim.

Create a pure TypeScript, deterministic drill simulation in `src/sim/drills/`, with no Phaser imports, stepped at a fixed 60 Hz:
- Input per tick: `{ x, y, down }`, the pointer in a 1280×720 world (quantise to integers so replays are exact).
- `FlickDrill`: one target at a time at seeded positions. Hit = pointer press inside the radius. Score from time-to-hit and distance from centre; 20 s.
- `TrackDrill`: one target moving on a seeded smooth path that speeds up over time. Score = ticks with the pointer inside the target; 20 s.
- `DisciplineDrill`: seeded pop-ups of rival (hit it) and ally (don't) targets, each visible for a short window. Hitting a rival scores; hitting an ally costs 300 points; 20 s.
- `Session` runs the 3 drills in order with a short gap between them, and exposes per-drill stats: score, hits, misses, average reaction ms, accuracy %, time on target.
- Update `Run` to store pointer events compactly (only ticks where x, y or down change) with a new `RUN_VERSION`. Old glider runs are rejected cleanly.
- Tests: the same seed and inputs give an identical session; record → replay gives an identical score and stats; ally hits are penalised.
Remove the glider-only sim files and their tests once the new ones pass. Update `docs/METHODOLOGY.md`.

## V2-2: Broadcast design system and drill scene
- Add an OFL font (Rajdhani or Barlow Condensed) in `public/assets/fonts`, with its license recorded in `public/assets/README.md`.
- Create `src/ui/theme.ts`: palette (navy #0b1220, panel #121c2e, electric blue #00aeef, white, red #ff4655 for rivals only, ally blue #3dd6ff), font sizes, and helpers for angled panels, a LIVE badge and wipe transitions.
- `DrillScene`: renders the current drill with crisp vector targets (rings with an inner dot, hit markers, rival/ally shapes with distinct silhouettes as well as colours), the player's crosshair, and the **ghost crosshair** (translucent, with the pro's name plate and a fading trail) replaying the pro's run on the same targets.
- An F1-style timing tower on the right: drill name, time left, YOU vs the PRO score, live gap (green/red), reaction time.
- A 3-2-1 countdown with a one-line instruction before each drill. Mouse, touch and keyboard (Space or Enter to shoot as an alternative).

## V2-3: Booth flow restyle
- Restyle Attract, Pick Rival, Result, Staff and Analytics with the theme. Attract looks like a stream intro: the GHOST AIM wordmark, ghost crosshairs flicking demo targets, animated leaderboard bars, "BEAT THE PROS" and today's "fans who beat the pros".
- Pick Rival shows player cards with angled frames, the pro's best score and win rate. Full keyboard support (arrows, Enter, 1–6, Esc).
- Staff mode (Shift+P) records a pro session; analytics (Shift+A) shows the drill where fans lose the most to each pro and accuracy/reaction distributions.

## V2-4: Pilot Card and second screen
- Result screen: a designed **Pilot Card** (initials, total score vs the pro, per-drill bars, rank today, reaction ms, accuracy, a QR code linking to the live site), downloadable as PNG.
- `board.html`: a second-monitor leaderboard (today's top 10, latest run, fans who beat the pros, best reaction), updating live through the `storage` event.

## V2-5: Juice and sound
Hit markers, screen pulses on streaks, a ghost "afterimage" when the pro hits first, combo counter, original WebAudio sounds (shot, hit, ally-hit buzzer, drill-complete sting), 60 fps, and F for fullscreen and M for mute.

## V2-6 (stretch): Online leaderboard and ghost sync
Supabase: a leaderboard table and a ghosts table, behind an env config. Fall back to local storage when offline.
