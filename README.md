# Ghost Aim: Beat the Pros

**The pros left. Their ghosts didn't.**

Ghost Aim is an aim game for event booths. A pro records one run, and fans play against it all weekend. The pro's crosshair moves on screen next to yours, replaying their real run on the exact same targets.

Built for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**, Category 3: Event Mini Game.

> **Status: in development.** The game is playable from start to finish. Real ghost recordings, the share card and the second screen are still to come. See [What's next](#whats-next).

## How to play

A session has three 20-second drills and takes just over a minute.

| Drill | What you do | What scores |
|---|---|---|
| **Flick** | Click one target at a time | Speed and accuracy |
| **Track** | Keep your crosshair on a moving target, no clicking | Time on target |
| **Discipline** | Click the red rivals and leave the blue allies alone | Rivals hit. Hitting an ally costs 300 points |

1. Press any key, click or touch to start.
2. Pick a rival, or play solo.
3. Play the three drills.
4. See your score against the ghost and your rank for the day, then enter your initials.

Today's best fan becomes a rival too, called "Today's Champ".

### Controls

| Screen | Controls |
|---|---|
| Drills | Mouse or touch to aim. Click, tap, Space or Enter to hit |
| Anywhere except text boxes | `F` for fullscreen, `M` to mute |
| Pick a rival | Arrow keys and Enter, `1` to `6` for a direct pick, `S` for solo, `Esc` to go back |
| Result | Type your initials, then Enter. The game returns to the intro after 15 seconds without input |

## Running a booth

Staff screens open from the intro screen:

- **`Shift+P`, pro recording:** record a pro's run, name it and save it. You can also export all ghosts to a JSON file, or import them on another computer.
- **`Shift+A`, analytics:** today's sessions and fan wins, plus each pro's fan win rate and the drill where fans lose the most points.

Every screen returns to the intro when left alone: 15 seconds during a drill or on the result, 20 on the rival screen, and 60 on staff screens. An abandoned drill isn't saved. A staff recording waiting for a name is never discarded.

Scores and ghosts are saved in the browser, so no server or account is needed. If browser storage isn't available, the game still works, but results are lost when the page closes.

The sample ghost files in `public/ghosts/` are empty templates, so **a new install has no rivals until you record one**. See the [recording steps](public/ghosts/README.md).

## How the ghosts work

- The game runs at a fixed 60 steps per second, and the targets come from a seed. The same seed and the same input always give the same result.
- A recording stores only the changes in pointer position and clicks, not video.
- When you play a ghost, the game replays those inputs on the same targets you see.
- Imported ghosts are replayed first and rejected if the score doesn't match, so a score can't be changed just by editing the file.

More detail is in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).

## Run it locally

You need a current Node.js LTS release and npm.

```bash
npm install
npm run dev
```

Open the address Vite prints, usually http://localhost:5173.

```bash
npm test          # run the tests
npm run build     # type-check and build into dist/
npm run preview   # serve the build locally
```

To publish it, upload the contents of `dist/` to itch.io as an HTML5 game. On Vercel, import the repo with the Vite preset, `npm run build` as the build command and `dist` as the output folder.

## What's next

- [x] Three drills, recording and replay
- [x] Rival selection, daily leaderboard, staff recording, ghost import and export
- [x] Drill screen: pro name plate and trail, live score gap, countdown and instructions
- [x] Ghost Aim branding on every screen
- [x] Per-drill analytics for staff
- [ ] Pilot Card: a downloadable result card with a QR code
- [ ] Second-screen leaderboard for a booth monitor
- [x] Sound and hit effects
- [ ] Real recordings for the sample ghosts

The full plan is in the [product brief](docs/PRODUCT_BRIEF.md).

## Built with JetBrains tools

- **JetBrains Air** builds each feature from a scoped prompt.
- **Junie in WebStorm** handles small, targeted fixes.
- **Claude Code**, which isn't a JetBrains tool, handles planning, review and git. It also built the scoring balance, booth-safety, duel and sound work of 23 December.

[AI_SHOWCASE.md](AI_SHOWCASE.md) logs what each tool was asked for, what it produced and what review found.

The project began as a glider racing game called Updraft. The recording and replay system carried over, and the glider was replaced with aim drills because they are closer to what esports pros do.

## Project layout

```
src/scenes/       game screens, one class per file
src/sim/          recording, replay and seeded random numbers
src/sim/drills/   the three drills and the session that runs them
src/ui/           shared visuals, sound, idle reset and keyboard controls
src/dev/          development-only repeated-session check
src/storage.ts    scores, leaderboard and saved ghosts
src/ghosts.ts     ghost import checks
public/ghosts/    sample ghost templates
docs/             product brief, method notes and prompts
```

## Fair play

- Ghosts from the developer are labelled as samples, never as a real pro.
- A real pro's name is used only with their consent.
- The game art contains no Cloud9, Riot Games or JetBrains logos.

## Licence

The code is under the [MIT licence](LICENSE). The Barlow Condensed font is under the [SIL Open Font License](public/assets/fonts/OFL.txt).
