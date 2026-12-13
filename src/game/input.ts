// Input: handlers only record state; the stepper reads it every frame.
import { useEffect, type RefObject } from "react";

import { getRuntime, type Runtime } from "./runtime";
import type { Input } from "./sim/sim";
import { useGame } from "./store";

const GAME_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Space", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "KeyE",
]);

const MOUSE_SENSITIVITY = 0.0025;
const PITCH_MIN = -1.15;
const PITCH_MAX = 0.45;

/** Merge every input source into the one vector the rules read. */
export function readInput(rt: Runtime): Input {
  const k = rt.keys;
  const axis = (pos: boolean, neg: boolean) => (pos ? 1 : 0) - (neg ? 1 : 0);
  return {
    fwd: axis(k.has("KeyW") || k.has("ArrowUp"), k.has("KeyS") || k.has("ArrowDown")),
    strafe: axis(k.has("KeyD") || k.has("ArrowRight"), k.has("KeyA") || k.has("ArrowLeft")),
    camYaw: rt.camYaw,
    jump: k.has("Space"),
    run: k.has("ShiftLeft") || k.has("ShiftRight"),
    dive: k.has("ControlLeft") || k.has("ControlRight") || k.has("KeyE") || rt.mouseDive,
  };
}

const inRace = () => {
  const phase = useGame.getState().phase;
  return phase === "countdown" || phase === "racing";
};

export function useGameInput(surface: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const rt = getRuntime();
    const el = surface.current;
    if (!el) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (!GAME_KEYS.has(e.code)) {
        // Ctrl is the dive key, so stop Ctrl+S, Ctrl+D and friends mid-race.
        if (inRace() && e.ctrlKey) e.preventDefault();
        return;
      }
      if (inRace()) e.preventDefault();
      rt.keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      rt.keys.delete(e.code);
    };
    const clear = () => {
      rt.keys.clear();
      rt.mouseDive = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!inRace()) return;
      if (e.button === 2) rt.mouseDive = true;
      if (document.pointerLockElement !== el) {
        // Some embeds refuse pointer lock; dragging still turns the camera.
        try {
          void Promise.resolve(el.requestPointerLock()).catch(() => {});
        } catch {
          // ignore
        }
      }
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) rt.mouseDive = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      const locked = document.pointerLockElement === el;
      if (!locked && e.buttons === 0) return;
      if (!locked && !inRace() && useGame.getState().phase !== "finished") return;
      rt.camYaw -= e.movementX * MOUSE_SENSITIVITY;
      rt.camPitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, rt.camPitch - e.movementY * MOUSE_SENSITIVITY));
    };
    const onLockChange = () => {
      useGame.setState({ cameraLocked: document.pointerLockElement === el });
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    // Ctrl+W cannot be blocked by a page; ask before the tab closes mid-race.
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (useGame.getState().phase === "racing") e.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clear);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("pointerlockchange", onLockChange);
    el.addEventListener("mousedown", onMouseDown);
    el.addEventListener("mousemove", onMouseMove);
    el.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("pointerlockchange", onLockChange);
      el.removeEventListener("mousedown", onMouseDown);
      el.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("contextmenu", onContextMenu);
    };
  }, [surface]);
}
