# Project memory

## Product intent & audience

- "Dona Run": 2D/3D runner game (Vite + React) — menu with character selection, customization, checkpoints (flag poles), finish line; falling respawns at last checkpoint.
- Missions system exists: daily/permanent missions fed by real race events (`recordRace`/`recordCheckpoint`), progress bars, claimable coin rewards, localStorage persistence.
- Roadmap (user's explicit plan): next add 5 Brazilian themed levels (Favela → Praia → Centro → Carnaval → Festa Junina) with progressive difficulty, unlock-by-completion, level-select screen with previews; then a full coin shop (moletons, calças, acessórios, efeitos visuais, emotes) where equipped items have real in-game visual effects. New characters and real multiplayer are explicitly deferred to later phases; no bots/fake players.
- Audience: casual players testing in-browser via preview.

## Brand personality & voice

- Playful, casual cartoon game tone; uppercase UI labels ("MISSÕES", "RESGATAR", "PERSONALIZAR").
- User communicates in Portuguese; answer/report in Portuguese.

## Visual design & UX direction

- Cartoon 3D identity: rounded panels with thick borders; gold coin icon for currency; green bars for completed progress.
- Stylized in-code 3D assets preferred: clouds from fluffy white spheres; checkpoint flags as poles with small red flags. User explicitly requires procedural geometry/materials for new levels/shop — no external model or image URLs.
- Menu pattern: primary actions as labeled buttons; screens are phases controlled by the game store (e.g., "missions" phase) — level-select and shop should follow this phase pattern.
- Profile photo has graceful fallback (initials "GD" if image fails).

## Decisions, constraints & rationale

- Dependencies require `npm install --legacy-peer-deps`.
- Hard constraints from user: no new libraries, no package.json changes, no external unstable image links, prefer incremental edits (never replace whole files), preserve working physics/camera/controls/gameplay, don't duplicate existing systems.
- Avoid external 3D assets (earlier 404s blocked loading); use graceful fallbacks so missing assets never crash the UI.
- Coin/mission economy lives in `src/game/store.ts` — reuse for shop and level progression; localStorage persistence must not erase existing coins/purchases/progress.
- Shop rules: prices in coins, no duplicates, no negative balance, preview before buy, equip/unequip, no real-money purchases.
- Levels are generated from a single level-data file that the arena renders from — new Brazilian levels fit this structure well (from completed code analysis).
- Theme colors: "success" green was added for mission progress bars.
- Build and type-check pass cleanly; checkpoint logic syntax error previously fixed.

## Open questions & assumptions

- No `.bolt/prompt` present yet.
- Preview environment is the primary test surface; final release platform unknown.
- Previous session ran out of free tokens: level/shop code analysis done, but none of the new features were implemented yet — next session should start coding (levels first, then shop, then integration) reusing the level-data/arena pattern.
- Cause of external assets 404ing unclear — assume external hosting unstable in this environment.
- Key files: `src/game/store.ts`, `src/game/scene/Stepper.tsx`, `src/game/ui/Menu.tsx`, `src/game/ui/parts.tsx`, `src/game/Game.tsx`, `src/styles.css`.