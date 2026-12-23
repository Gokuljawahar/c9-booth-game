# Product brief v2 — "GHOST AIM: Beat the Pros"

## 1. What the research says

**Who judges, and what happens to the winner.** Cloud9 and JetBrains staff judge. Last year's event-game winner was installed at the JetBrains booth at GDC, where hundreds played it and Cloud9 VALORANT pros (Zellsis, V1c) played fans. Judges pick something they can picture at their own booth.

**What won last year (cloud9-25.devpost.com).**
- *Junie's Arcade* (winner): three very simple games (platformer, click targets, memory match). It won on **product polish**: its own domain, a mascot and logo, designed art (Grok AI + Canva), achievement cards with QR codes, an online leaderboard (Postgres), merch prizes, and a personal story (Timor-Leste).
- *Ascend* (bonus winner): a stacking game, "Fun in 5 seconds".
- *Sky Drill* (not a winner): three aim drills with code-drawn shapes and a local leaderboard. Solid engineering, but plain visuals.

**Lesson:** at the booth, simple gameplay wins **if it looks like a finished esports product** and gives fans something to take home. Deep tech alone doesn't win (Sky Drill), and neither does a plain look (our current state).

**What a booth game must do.**
1. Understood in 5 s with no staff; one input.
2. 60–90 s per turn, so the line moves.
3. Fun to **watch**: the crowd in line is the audience.
4. Replayable: a score to beat, a leaderboard.
5. A takeaway: a shareable card or QR (brand reach for Cloud9).
6. Esports-authentic: it should feel like the pros' world, not a kids' arcade.
7. Runs offline and resets itself.

## 2. The decision: keep the ghost, change the game

Pro ghosts stay. They are our differentiator, and the record/replay engine is already built and tested. The **glider** goes: it reads as a casual mobile game and has nothing to do with what the pros do.

**New game: GHOST AIM.** Three 20-second aim drills, the core skill of the Cloud9 VALORANT pros who played at last year's booth. During each drill, **the pro's crosshair ghost moves on screen next to yours**, replaying their actual run on the exact same targets. You see the pro flick, live.

- Aim trainers exist (Aim Lab, last year's Sky Drill). Playing against recorded pro input isn't new either, so never claim "first" or "only". Our claim is narrower: **a scored duel against one person's real run, on identical targets, made for a booth and working offline.**
- It is great to watch: two crosshairs racing, one of them a pro.
- It looks like esports by default: dark UI, crosshairs, hit markers, timing numbers.
- Original names and shapes only: no Riot agents, maps, weapons or sounds.

### The three drills (each 20 s, same seed for everyone)
1. **FLICK:** one target at a time; click it. Score = speed + accuracy.
2. **TRACK:** keep the crosshair on a moving target. Score = time on target.
3. **DISCIPLINE:** red rivals and blue allies pop out; hit only the red ones. Hitting an ally costs points.

### The full booth flow
Attract (stream-intro style, ghosts flicking) → Pick your pro → 3 drills with the ghost crosshair and a live score gap → Result with a **Pilot Card** (score vs pro, rank, reaction time, accuracy, QR) → initials → leaderboard → back to attract.

## 3. Product polish (where we win)
- **Brand:** "GHOST AIM" wordmark, a ghost-crosshair logo, a consistent palette (navy #0b1220, electric blue #00aeef, white, red #ff4655 for rivals only).
- **Broadcast UI:** angled panels, an F1-style timing tower, a LIVE badge, wipe transitions, a bold condensed OFL font (Rajdhani or Barlow Condensed).
- **Pilot Card:** a designed share card, downloadable as PNG, with a QR code.
- **Second-screen leaderboard** (`board.html`) for a booth monitor.
- **Live site on Vercel**, plus an online leaderboard and ghost sync (Supabase) as a stretch.
- **Story:** the author's personal angle, written by them.

## 4. What we keep from v1
`src/sim/rng.ts`, recording/replay (`Recorder`, `Replayer`, `Run`), `storage.ts`, `ghosts.ts` (export/import), `analytics.ts`, the staff and analytics screens, all tests and patterns. The glider sim and race scene are replaced.

## 5. Honesty rules
- Demo ghosts are labelled "Sample pro" until a real competitive player records one.
- Never use a real pro's name without their consent.
- No Cloud9, Riot or JetBrains logos in game art.
