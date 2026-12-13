# Project memory

## Product intent & audience

- 2D/3D runner game (Vite + React): menu with character selection, character customization, checkpoints (flag poles) and finish line; falling respawns at last checkpoint.
- Audience: casual players testing in-browser via preview.

## Brand personality & voice

- Playful, casual game tone; user communicates in Portuguese.

## Visual design & UX direction

- Stylized in-code 3D assets preferred over external model files: clouds built from fluffy white spheres; checkpoint flags as poles with small red flags — all matching the game's existing visual style.
- Menu shows a profile photo with graceful fallback (user initials "GD" if image fails to load).

## Decisions, constraints & rationale

- Dependencies require `npm install --legacy-peer-deps` (npm hits peer-dependency resolution bug otherwise).
- Avoid external 3D model/asset files: previous cloud and checkpoint flag models returned 404 and blocked the game from loading; assets were rebuilt procedurally in code for reliability.
- Add graceful fallbacks for external images (profile photo → initials) so missing assets never crash the menu.
- Earlier fixes: syntax error in checkpoint logic (build-breaking); build and type-check now pass cleanly.

## Open questions & assumptions

- No `.bolt/prompt` present yet.
- Preview environment assumed as primary test surface; final release platform/scope unknown.
- Cause of the external assets going missing (404s) unclear — may indicate instability of hosting external files in this environment.