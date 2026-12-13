<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture (Dona Run)

- Rules and physics live in `src/game/sim/` as plain TypeScript with no React or three.js imports; the scene only draws their state. Why: rules stay unit-testable (`src/test/game-sim.test.ts`).
- Feel values are named constants in `TUNING` (`src/game/sim/sim.ts`) and the course is data in `src/game/sim/level.ts`. Why: tuning never needs code changes.
- Conventions: +Y up, course along +Z, yaw 0 faces +Z, forward = (sin yaw, cos yaw), screen-right at yaw 0 is -X. Movement is camera-relative.
- `src/game/scene/Stepper.tsx` is the only place that advances the game each frame; per-frame state lives in `src/game/runtime.ts`, UI state in the zustand store `src/game/store.ts` (updated at most ~10 Hz). Why: no React re-renders per frame.
- Character models implement `CharacterProps` (`src/game/scene/character/types.ts`) and are selected in `character/index.ts`. Why: the placeholder can be swapped for a rigged GLB in one line.
- Networking goes through `GameTransport` (`src/game/net/transport.ts`); only `OfflineTransport` exists. An online version implements the same interface over Lovable Cloud realtime (one channel per room, max 8 players, max 8 msgs/s each). Never show remote players or counts that do not come from the transport.
- Debug hooks (dev only): `window.__game` (`state`, `play()`, `menu()`, `customize()`, `sim(seconds, input)`, `teleport(x,y,z)`, `look(yaw,pitch)`); the canvas wrapper sets `data-scene-ready`.
- The game route uses `ssr: false`; CC0 model credits are in `src/assets/models/CREDITS.md`.
