# Agent guide

## Project

Browser arcade mini game for the Cloud9 x JetBrains Sky's The Limit Hackathon 2026 (Category 3: Event Mini Game). The game is Ghost Aim: three 20-second aim drills (Flick, Track, Discipline) played against the recorded crosshair of a real person on identical targets. The flow is intro, rival pick, drills, result, intro.

Target short, booth-friendly rounds of 60-90 seconds, mouse or touch controls understandable within 10 seconds, and an end screen with a score and QR code or share prompt. Keep the game smooth in a standard kiosk browser.

## Stack and layout

- Phaser 3, TypeScript, and Vite; use npm with the existing package-lock.json.
- src/main.ts creates the Phaser game, registers scenes, and configures a 1280x720 canvas with FIT scaling and centered alignment.
- src/sim/ is the deterministic 60 Hz simulation and record/replay code, with no Phaser imports. Changing scoring, targets or timing invalidates recorded ghosts: bump RUN_VERSION and do it only before real ghosts are recorded.
- src/storage.ts keeps fan sessions as summaries without input events, so a long event fits in browser storage. Do not store full recordings per session.
- src/dev/ holds development-only checks that must stay out of production builds.
- src/scenes/ contains scene classes, one class per file. Register new scenes in src/main.ts.
- Put shared drawing, sound and UI helpers in src/ui/. Unattended screens return to the intro through src/ui/idle.ts.
- public/assets/ contains static game assets. See public/assets/README.md for asset requirements.
- docs/METHODOLOGY.md and AI_SHOWCASE.md capture process and AI tooling evidence.
- Follow the existing project guidance in .junie/guidelines.md.

## Commands and validation

- npm install: install dependencies.
- npm run dev: start Vite; use the URL it prints.
- npm run build: run TypeScript checking and generate the production bundle in dist/.
- npm run preview: serve the production build locally after building.
- Run npm run build for code changes and before pushing. Run npm test for the Vitest suite. No lint script is configured.
- npm run dev, then open /?soak=20: play 20 scripted sessions through the real screens and log a report to the console.
- For gameplay or UI changes, also verify the affected flow in a browser, including pointer/touch interactions and resizing. Report checks performed and any checks that could not be completed.
- Deployments use static dist/ output for itch.io or Vercel.

## Code conventions

- Match existing TypeScript formatting: two-space indentation, single quotes, semicolons, and named exports.
- Keep scenes small; extract reusable logic into objects or helpers. Prefer shared constants over repeated magic numbers.
- Avoid any unless unavoidable and explained with a comment. Use type-only imports when appropriate for verbatimModuleSyntax.
- The Junie guidelines call for strict TypeScript; tsconfig.json does not currently enable strict. Write carefully typed code without silently changing compiler settings as part of unrelated work.
- Respect the compiler's unused-local, unused-parameter, and switch-fallthrough checks.

## Assets and repository hygiene

- Use original or clearly reusable licensed assets and record third-party sources and licenses in public/assets/README.md.
- Do not add Riot Games, Cloud9, or JetBrains trademarked art, logos, names, or sounds to game assets.
- Keep changes focused and preserve existing user work.
- Do not commit generated dist/ output, node_modules/, secrets, or local environment files.
- .idea/, .junie/, and .air/ are intentionally retained as tooling evidence; do not blanket-ignore or remove them.
- Update methodology or AI showcase notes when the work adds meaningful decisions, validation, or tooling evidence; record only work actually performed.
