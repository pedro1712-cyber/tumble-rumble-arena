// Dev-only hooks for scripted checks: window.__game.
import { getRuntime } from "./runtime";
import { stepGame, type Input } from "./sim/sim";
import { useGame } from "./store";

export function installDebug(): void {
  if (!import.meta.env.DEV) return;
  const rt = getRuntime();
  const idle: Input = { fwd: 0, strafe: 0, camYaw: 0, jump: false, run: false, dive: false };
  (window as unknown as { __game: unknown }).__game = {
    get state() {
      const { player, phase, raceTime } = rt.game;
      return { phase, raceTime, ui: useGame.getState().phase, player: { ...player } };
    },
    play: () => useGame.getState().play(),
    menu: () => useGame.getState().backToMenu(),
    customize: () => useGame.getState().openCustomize(),
    /** Advance the rules without drawing; the next frame shows the result. */
    sim: (seconds: number, input: Partial<Input> = {}) => {
      for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(rt.game, 1 / 60, { ...idle, ...input });
    },
    teleport: (x: number, y: number, z: number) => {
      Object.assign(rt.game.player, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: false, ground: -1 });
    },
    look: (yaw: number, pitch: number) => {
      rt.camYaw = yaw;
      rt.camPitch = pitch;
    },
  };
}
