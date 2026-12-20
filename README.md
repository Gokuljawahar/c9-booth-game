# Updraft — Beat the Pros

Arcade mini game for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** (Category 3: Event Mini Game).

Built with Phaser 3, TypeScript, and Vite. Developed in WebStorm with JetBrains Junie / Air.

## Requirements
- Node.js LTS (tested on Node 26) and npm
- pnpm is optional; this repo uses npm (`package-lock.json`)

## Run locally
```bash
npm install
npm run dev
```
Then open the URL Vite prints (default http://localhost:5173).

## Build
```bash
npm run build     # type-check (tsc) + production bundle into dist/
npm run preview   # serve the production build locally
```

## Deploy
- **itch.io:** upload the contents of `dist/` as an HTML5 game.
- **Vercel:** import the repo, framework preset "Vite", build command `npm run build`, output `dist`.

## Project layout
```
src/scenes/    Phaser scenes (one class per file)
src/objects/   reusable game objects
src/ui/        UI widgets
public/assets/ original assets only (see its README)
docs/          methodology notes
.junie/        Junie guidelines (committed on purpose)
```

## Licence
MIT — see [LICENSE](LICENSE).
