# Project memory

## Product intent & audience

- 2D/3D runner game (Vite + React): menu with character selection, character customization, checkpoints, finish line; falling respawns at last checkpoint.
- Audience: casual players testing in-browser via preview.

## Brand personality & voice

- Playful, casual game tone; Portuguese-language user communication.

## Visual design & UX direction

- Character customization screen; menu as entry point.
- Checkpoints and finish line as core gameplay visual elements.

## Decisions, constraints & rationale

- Dependencies require `npm install --legacy-peer-deps` (npm hits peer-dependency resolution bug otherwise).
- Fixed a syntax/typo error in checkpoint logic that broke the build; build now compiles cleanly.

## Open questions & assumptions

- No `.bolt/prompt` present yet.
- Assumed preview environment is the primary test surface; scope/platform of final release unknown.