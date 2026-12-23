# Methodology

## Shared targets and broadcast drill screen

Flick uses one seeded target per fixed 60-tick beat. Hits resolve the player's
target without advancing RNG. A test compares target geometry/kind every tick
across input-divergent sessions. The scoring change uses Run version 3 and the
ghost-aim.booth.v3 storage key; previous local recordings remain untouched.

Results store three independent player-minus-pro drill score gaps (null for solo).
Analytics reports today's per-pro fan win rate and biggest negative average drill
score gap. The scene transforms pointer coordinates into the 1280x720 simulation
world inside an arena separate from the timing tower. Space/Enter and primary
pointer share rising-edge fire input. Three-second visual countdowns pause scoring;
both simulations consume deterministic intermissions together before each pause.

Rival diamonds and ally shields differ in shape/color. Hit markers, crosshairs,
40%-opacity ghost nameplates and a bounded 30-point trail are procedural vectors.
Theme helpers reuse the bundled OFL font and broadcast palette. Browser checks
verified keyboard shots, countdown freeze, complete results handoff and persisted
three-drill gaps. A local 180-frame sample measured median 16.8 ms, p95 18.1 ms,
about 60.4 fps; physical booth-device testing remains.

## V2-1: GHOST AIM pivot

The product brief supersedes the historical Updraft design below. The simulation
now runs Flick, Track and Discipline for 1,200 ticks each, with two 120-tick gaps:
3,840 ticks (64 seconds) total. Input is clamped to 1280x720 and rounded to integers
before both simulation and recording. No rendering, clocks or unseeded randomness
are used in src/sim/.

Flick uses rising-edge shots, seeded target positions, centre precision and elapsed
target time. Track follows a seed-phased accelerating smooth path and awards one
point per tick inside the radius, without requiring a held button. Discipline uses
seeded one-second pop-ups, 500-point rivals and a 300-point ally penalty. Held shots
do not auto-fire. Expired unhit rivals count as misses. Stats expose score, hits,
misses, average successful-hit reaction milliseconds, percentage accuracy and
on-target seconds. Track accuracy is its fraction of ticks on target; its reaction
is time to first acquisition. Other drill accuracy is hits/(hits+misses).

Run version 2 stores [tick,x,y,down] only when quantized input changes, plus score
and per-drill stats. Replays use the same Session and initial pointer (640,360,false).
Import checks replay finish ticks, score and stats. Old versions are rejected and
new local results use ghost-aim.booth.v2, leaving Updraft storage untouched.

After the new core tests passed, the glider Sim/course and glider tests were removed.
A basic pointer-driven scene keeps the app playable for this staged pivot; the
full broadcast drill rendering/countdowns are V2-2 and booth analytics restyle V2-3.
Leaderboards now compare higher scores rather than shorter times.

Validation: deterministic same-input sessions, JSON record/replay equality,
change-only integer input, ally penalties, hold suppression, flick reaction and
perfect tracking tests pass. Browser checks exercised all three drills and results
handoff with no console errors. Browser play used scripted pointer state, not a
physical touchscreen. Historical v1 measurements below do not validate v2 visuals.

## Process

## Tools and environment

## Decisions and trade-offs

- Keyboard access: Space/Up/W and primary mouse/touch hold the climb input.
  Rival selection uses arrows across six-card pages, Enter, page-local 1-6,
  S for solo and Escape for back. Results focus the native initials field;
  Enter saves and returns to selection. Key listeners and captures are cleaned up.
- The broadcast redesign uses original procedural aircraft, angled panels,
  electric-blue timing graphics, parallax cloud fields and scene wipes over navy.
  Barlow Condensed Bold is bundled locally with its complete OFL license. The race
  tower shows relative race order, live ghost gap and explicitly projected daily
  position (remaining distance at current speed); finish position uses actual ticks.
  No simulation files or physics were changed for this redesign.

- Race polish lives in presentation helpers: bounded vector particles/streaks,
  smoothed world-only zoom, wall shake, gate flashes and synthesized WebAudio cues.
  Gate/wall cues trigger on simulation events; the finish freezes simulation for a
  1.6-second confetti/arpeggio celebration before passing the unchanged run onward.
  Audio reuses Phaser's gesture-unlocked context and skips cues while suspended.

- Attract reserves Shift+P for staff recording/ghost transfer and Shift+A for
  analytics; pressing Shift alone does not leave Attract. These shortcuts hide
  staff screens in a kiosk flow; they are not authentication.
- Pro races return to a named-save screen without creating fan results. Ghost
  transfer merges pro/fan recordings with duplicate suppression; imports validate
  event ordering, supported version, and exact replay finish time before mutation.
  Imported fan ghosts do not create local leaderboard entries or analytics runs.
- Three public sample collection templates await developer recordings. Startup
  merges their contents when populated. No synthetic run is presented as human.
- Analytics uses adjacent gate-gap differences to show average section time loss,
  with sample counts and missing-data markers. Pro win rates count only races
  against that pro; ties are not fan wins. Visuals use Phaser vector primitives.

- The booth starts in AttractScene, loops saved replays and leads into rival
  selection, racing and results. Empty storage offers solo play; no sample run
  is presented as a real pro. Pro recordings can be registered with storage.savePro.
- BoothStorage persists pro runs and fan result history in a versioned localStorage
  entry. Today's top 20, champion, ranks and pro-win counter are derived from that
  history using the kiosk's local calendar date. Keeping every fan result preserves
  gate analytics beyond the leaderboard cutoff. Ties are not wins.
- Results save immediately with AAA initials, then update as initials are entered.
  Today's Champ retains the fastest fan run's inputs and seed. Per-gate gaps are
  seconds behind the rival; null denotes a gate missed by either racer or solo play.
  Unavailable/full storage falls back to the current in-memory session.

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

- Input unit tests cover climb sources, primary-pointer filtering, arrow wrapping,
  cross-page selection, empty libraries and page-local numeric picks. Browser
  checks covered Enter from intro, arrows/number picks, S solo, supported climb
  key states, initials entry and Enter save, and Escape back. The bundled font
  loaded successfully; no browser console errors were captured.
- After the broadcast redesign, 180 race frames measured median 16.7 ms,
  p95 18.1 ms and about 60.6 fps locally. Target laptop/device testing remains.

- Polish browser checks observed gate cues, finish freeze/celebration, high-speed
  zoom down to 0.91, running WebAudio and bounded effects with no console errors.
  A 120-frame browser sample measured median 16.7 ms and p95 18 ms, about 61 fps;
  this is a local smoke measurement, not verification on a mid-range laptop.

- Ghost transfer tests cover round-trip roles, deduplication, atomic rejection of
  invalid events/finish times/versions, and analytics section averages and win rates.
  Browser checks exercised both staff shortcuts, pro race completion, named save,
  and analytics with a saved pro; the pro run did not create a fan result.

- Storage tests cover reload persistence, top-20 ordering, initials, daily rollover,
  pro-only wins, champion selection, retained gate gaps and storage failures.
  Browser checks exercised keyboard entry from attract, solo selection, a full
  scripted race, native initials entry, champion creation and idle return to attract.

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
