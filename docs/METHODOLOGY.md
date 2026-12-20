# Methodology

## Process

## Tools and environment

## Decisions and trade-offs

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
