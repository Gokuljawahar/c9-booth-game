# Pro Ghost — Game Design (one page)

**Pitch:** At a booth, every fan wants to play the pros, but the pros are only there for an hour. In Pro Ghost, a pro plays one 60-second run; the game records every input and replays it as a translucent ghost that fans race all weekend. "You beat the pro's ghost by 0.4 s."

Working in-game title: **Updraft** (original name; no team, Riot or JetBrains marks in game art or text).

## Core loop (one button)
- A glider flies right automatically through a cloud canyon.
- **Hold** (mouse, touch or Space) = climb. **Release** = dive. That's the whole control scheme.
- Pass through **gates** for a short speed boost. Clip a cloud wall = 1.0 s stall (no death; every run finishes).
- Fixed course, about 45–60 s for a good player. **Score = finish time** (lower is better).
- The ghost you chose flies the same course at the same time, semi-transparent, with a live gap timer (`-0.42 s`).

## Why it is deterministic (the core tech)
- Fixed-timestep simulation at 60 ticks/s, separate from rendering.
- Course generated from a **seed** with a seeded RNG; no `Math.random()` in the sim.
- A run is stored as `{ seed, version, events: [[tick, pressed], ...], finishTicks }`.
- Replaying the events through the same sim reproduces the run exactly. A unit test checks that replay finish ticks equal recorded finish ticks.

## Screens
1. **Attract** (idle 20 s): ghosts race themselves, "Beat the pros" banner, leaderboard ticker.
2. **Pick a rival:** 3–5 pro ghosts with name, finish time and "fans who beat them today".
3. **Race:** 3-2-1, race, live gap, finish.
4. **Result:** your time vs ghost, rank today, enter 3-letter initials, QR prompt.
5. **Pro mode** (hidden key combo for booth staff): record a new pro ghost and give it a name.

## Booth features
- Runs under 90 s including menus; returns to attract after 15 s idle.
- Leaderboard and ghosts saved in `localStorage`, export/import as JSON (no server needed).
- Counter: "Fans who beat the pros today".
- Mouse, touch and keyboard; 1280×720, scales to any kiosk screen.

## Stretch goals (only if core is done by Jan 3)
- Your own best run becomes a ghost others can race ("Fan ghosts").
- "The Line Is the Lobby": queue players join from phones (realtime server).
- Optional GRID data: show the pro's real match stat on their ghost card.

## Demo honesty
The ghosts in the submission are recorded by the developer and labelled "sample pro ghost". The pitch explains that at a real booth, pros record them in a minute.

## Judging map
- **Tech:** deterministic sim, input recording and replay, seeded course, tests, built with Air/Junie.
- **Design:** complete booth flow: attract, rival pick, race, result, leaderboard.
- **Impact:** keeps the fan-vs-pro moment going all weekend, beyond the hour the pros are there; measurable with the "fans who beat the pros" count.
- **Idea:** pro-recorded ghosts as a booth format.
- **Presentation:** record a ghost live, race it, and beat it on camera.
