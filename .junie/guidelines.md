# Junie Guidelines — Booth Game

## Project goal
A fast, booth-friendly arcade mini game for the Cloud9 x JetBrains Sky's The Limit Hackathon 2026 (Category 3: Event Mini Game).

- Rounds last 60–90 seconds.
- Simple controls usable by a stranger in under 10 seconds (mouse or touch only).
- End screen shows the final score and a QR code / share prompt.
- Must run smoothly in a standard browser at a booth kiosk setting.

## Tech stack
- Phaser 3 (pinned to the 3.x line)
- TypeScript in strict mode
- Vite for dev server and build
- Deploy target: itch.io (static build) and/or Vercel

## Code style
- TypeScript `strict` mode. No `any` unless unavoidable and commented.
- One class per scene file, in `src/scenes/`. Reusable game objects go in `src/objects/`, UI widgets in `src/ui/`.
- Keep scenes small; move logic into objects/helpers.
- Use named exports. Keep constants in one place rather than magic numbers.

## Asset rule: original assets only
- All art, audio, fonts, names, and text must be original or clearly licensed for reuse.
- Never use Riot Games, Cloud9, or JetBrains trademarked art, logos, names, or sounds.
- Record the source and license of every third-party asset in `public/assets/README.md`.

## Workflow
- Run `npm run dev` to develop, `npm run build` before every push.
- Keep `.idea`, `.junie`, and `.air` committed: they are evidence of how JetBrains tools were used.
