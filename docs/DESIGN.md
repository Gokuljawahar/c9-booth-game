# Pro Ghost — Game Design (one page)

**Pitch:** At a booth, every fan wants to play the pros, but the pros are only there for an hour. In Pro Ghost, a pro plays one 60-second run; the game records every input and replays it as a translucent ghost that fans race all weekend. "You beat the pro's ghost by 0.4 s."

Working in-game title: **Updraft** (original name; no team, Riot or JetBrains marks in game art or text).

## Core loop (one button)
- A glider flies right through a cloud canyon.
- **Hold** (mouse, touch or Space) = climb. **Release** = dive. That's the whole control scheme.
- Pass through **gates** for a short speed boost. Clip a cloud wall = 1.0 s stall (no death; every run finishes).

## Racing feel (must not read as a Flappy clone)
- **Momentum, not flapping:** diving builds speed, climbing spends it. Holding means a smooth climb curve, never a hop.
- **Racing line:** a faint optimal line through the gates; gate chains build a speed multiplier (x1 to x3) and a hit resets it.
- **Speed you can see:** stretch lines and a widening field of view at high speed; a sonic "whoosh" past a gate.
- **Wide canyon, few hazards:** the skill is the line you take, not surviving. No pipes.
- **Week-1 gate:** if 5 runs don't feel like racing, fix the physics before building anything else.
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

## Fan ghosts (core, not stretch)
- The day's best fan run automatically becomes a ghost ("Today's Champ") for the next people to race.
- The ghost library grows through the day: pros, then the fans who beat them.

## Booth analytics: where fans lose to the pros
- Each fan run records the gap to the ghost at every gate.
- Staff screen (Shift+A): a heatmap of the course showing where fans lose the most time to each pro, the win rate per pro, and total runs today.
- Gives Cloud9 measurable data from the booth: engagement, replays, the "fans who beat the pros" count.

## Real ghost
- Get at least one ghost from a real competitive player (a friend, or ask in the Cloud9 Discord hackathon channel) so the demo isn't developer-only.

## Stretch goals (only if core is done by Jan 3)
- "The Line Is the Lobby": queue players join from phones (realtime server).
- Optional GRID data: show the pro's real match stat on their ghost card.

## Demo honesty
The ghosts in the submission are recorded by the developer and labelled "sample pro ghost". The pitch explains that at a real booth, pros record them in a minute.

## Video hook (first 20 s)
1. Last year's winning game ran at the GDC booth; the big moment was fans playing Cloud9 pros, but the pros could only be there for a short time.
2. "The pros left. Their ghosts didn't."
3. Cut to: a pro records a run, a fan races the ghost, and beats it by 0.4 s.
Then: fan ghosts, the time-loss heatmap, how Air and Junie built it, and the "fans who beat the pros" counter.

## Judging map
- **Tech:** deterministic sim, input recording and replay, seeded course, tests, built with Air/Junie.
- **Design:** complete booth flow: attract, rival pick, race, result, leaderboard.
- **Impact:** keeps the fan-vs-pro moment going all weekend, beyond the hour the pros are there; measurable with the "fans who beat the pros" count.
- **Idea:** pro-recorded ghosts as a booth format.
- **Presentation:** record a ghost live, race it, and beat it on camera.
