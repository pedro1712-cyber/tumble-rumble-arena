# Project memory

## Product intent & audience

- "Dona Run": 2D/3D runner game (Vite + React) — menu with character selection, character customization, checkpoints (flag poles) and finish line; falling respawns at last checkpoint.
- Now includes a missions system: daily and permanent missions with real progress from race events (races finished, checkpoints reached, no-fall runs), visual progress bars, coin rewards claimable on completion, coin balance display, and localStorage persistence.
- Audience: casual players testing in-browser via preview.

## Brand personality & voice

- Playful, casual cartoon game tone; UI labels use uppercase (e.g., "MISSÕES", "RESGATAR", "PERSONALIZAR").
- User communicates in Portuguese.

## Visual design & UX direction

- Cartoon 3D visual identity: rounded panels with thick borders for screens; gold coin icon for currency; green bars for completed progress.
- Stylized in-code 3D assets preferred over external model files: clouds from fluffy white spheres; checkpoint flags as poles with small red flags.
- Menu shows a profile photo with graceful fallback (user initials "GD" if image fails to load).
- Menu button pattern: primary actions as labeled buttons ("MISSÕES" beside "PERSONALIZAR"); screens are phases controlled by the game store (e.g., "missions" phase).

## Decisions, constraints & rationale

- Dependencies require `npm install --legacy-peer-deps` (npm peer-dependency bug otherwise).
- No new libraries or package.json changes; implement features with existing deps.
- Avoid external 3D model/asset files: earlier external assets 404'd and blocked loading; assets rebuilt procedurally in code. Use graceful fallbacks for external images so missing assets never crash the UI.
- Prefer incremental edits over replacing whole files; preserve working gameplay, physics, camera, and arena.
- Coin/mission economy lives in the game store (`recordRace`/`recordCheckpoint` feed real event data; localStorage persistence) — reuse it, don't duplicate systems.
- Theme colors: "success" green was missing and added for mission progress bars.
- Earlier fixes: checkpoint logic syntax error resolved; build and type-check pass cleanly.

## Open questions & assumptions

- No `.bolt/prompt` present yet.
- Preview environment assumed as primary test surface; final release platform/scope unknown.
- Cause of external assets going missing (404s) unclear — may indicate instability of hosting external files in this environment.
- Key files for game systems: `src/game/store.ts` (economy/state), `src/game/scene/Stepper.tsx`, `src/game/ui/Menu.tsx`, `src/game/ui/parts.tsx`, `src/game/Game.tsx`, `src/styles.css`.