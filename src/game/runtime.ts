// Live, per-frame game state. It lives outside React: the stepper writes it
// every frame and the views read it. React state (store.ts) only holds what
// the interface switches on.
import type { Object3D } from "three";

import { OfflineTransport, type GameTransport } from "./net/transport";
import { createGame, type AnimState, type Game } from "./sim/sim";

export type CharacterPose = { anim: AnimState; speed: number };

export type Runtime = {
  game: Game;
  transport: GameTransport;
  /** Held physical keys (KeyboardEvent.code). */
  keys: Set<string>;
  /** Right mouse button, an alternative to Ctrl for the dive. */
  mouseDive: boolean;
  camYaw: number;
  camPitch: number;
  playerObject: Object3D | null;
  pose: CharacterPose;
};

let runtime: Runtime | null = null;

export function getRuntime(): Runtime {
  runtime ??= {
    game: createGame(),
    transport: new OfflineTransport(),
    keys: new Set(),
    mouseDive: false,
    camYaw: 0,
    camPitch: -0.32,
    playerObject: null,
    pose: { anim: "idle", speed: 0 },
  };
  return runtime;
}
