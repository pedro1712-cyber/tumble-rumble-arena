// The one place that advances the game each frame, in a fixed order:
// input -> rules -> events -> interface values -> player view -> camera ->
// light -> network. Mounted first inside <Canvas> so views read fresh state.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Object3D, Vector3, type DirectionalLight } from "three";

import { readInput } from "../input";
import { NET_TICK_SECONDS } from "../net/transport";
import { getRuntime } from "../runtime";
import { cameraDistance, progressOf, stepGame } from "../sim/sim";
import { useGame } from "../store";

const SIM_STEP = 1 / 90;
const CAM_DIST = 6.5;
const CAM_HEIGHT = 1.35;

export function Stepper({ onReady }: { onReady: () => void }) {
  const light = useRef<DirectionalLight>(null);
  const lightTarget = useMemo(() => new Object3D(), []);
  const s = useRef({
    target: new Vector3(0, CAM_HEIGHT, 0),
    look: new Vector3(0, CAM_HEIGHT, 0),
    tmp: new Vector3(),
    dist: CAM_DIST,
    netAcc: 0,
    uiAcc: 0,
    frames: 0,
  });

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const rt = getRuntime();
    const g = rt.game;
    const store = useGame.getState();
    const v = s.current;

    // 1. Rules, in small fixed-size steps so fast movers never tunnel.
    const input = readInput(rt);
    const n = Math.max(1, Math.ceil(dt / SIM_STEP));
    for (let i = 0; i < n; i++) stepGame(g, dt / n, input);
    const p = g.player;

    // 2. Events from the rules drive the interface.
    for (const e of g.events) {
      if (e.type === "go") useGame.setState({ phase: "racing", countdown: 0 });
      else if (e.type === "checkpoint") {
        useGame.setState({ checkpoint: e.index });
        store.recordCheckpoint();
        store.showToast("Checkpoint!");
      } else if (e.type === "respawn") {
        useGame.setState({ falls: p.falls });
        store.showToast("Caiu! De volta ao checkpoint");
      } else if (e.type === "finish") {
        // Swing round to face the winner for the victory screen.
        rt.camYaw = p.yaw + Math.PI * 0.88;
        rt.camPitch = -0.12;
        store.finish(e.time, p.falls);
      }
    }
    g.events.length = 0;

    // 3. Interface values, ten times a second (never every frame).
    v.uiAcc += dt;
    if (v.uiAcc >= 0.1) {
      v.uiAcc = 0;
      if (g.phase === "countdown") {
        const c = Math.ceil(g.countdown);
        if (c !== store.countdown) useGame.setState({ countdown: c });
      } else if (g.phase === "racing") {
        useGame.setState({ raceTime: g.raceTime, progress: progressOf(g) });
      }
    }

    // 4. Player view.
    if (rt.playerObject) {
      rt.playerObject.position.set(p.x, p.y, p.z);
      rt.playerObject.rotation.y = p.yaw;
    }
    rt.pose.anim = p.anim;
    rt.pose.speed = Math.hypot(p.vx, p.vz);

    // 5. Camera.
    const cam = state.camera;
    v.tmp.set(p.x, p.y + CAM_HEIGHT, p.z);
    if (v.target.distanceToSquared(v.tmp) > 64) v.target.copy(v.tmp);
    else v.target.lerp(v.tmp, 1 - Math.exp(-14 * dt));

    if (store.phase === "menu" || store.phase === "customize") {
      const menu = store.phase === "menu";
      const k = 1 - Math.exp(-3 * dt);
      v.tmp.set(menu ? Math.sin(state.clock.elapsedTime * 0.3) * 0.5 : 0.2, menu ? 1.9 : 1.5, menu ? -6.2 : -3.6);
      cam.position.lerp(v.tmp, k);
      v.tmp.set(menu ? 1.5 : -1.0, menu ? 1.3 : 1.05, 0);
      v.look.lerp(v.tmp, k);
      cam.lookAt(v.look);
      v.dist = CAM_DIST;
    } else {
      // Third person: behind the player, turned by the mouse, pulled in
      // whenever a platform or the floor is in the way.
      const cp = Math.cos(rt.camPitch);
      const dx = -Math.sin(rt.camYaw) * cp;
      const dy = -Math.sin(rt.camPitch);
      const dz = -Math.cos(rt.camYaw) * cp;
      const free = cameraDistance(g.level.solids, v.target.x, v.target.y, v.target.z, dx, dy, dz, CAM_DIST);
      v.dist = free < v.dist ? free : v.dist + (free - v.dist) * (1 - Math.exp(-6 * dt));
      cam.position.set(v.target.x + dx * v.dist, v.target.y + dy * v.dist, v.target.z + dz * v.dist);
      cam.lookAt(v.target);
      v.look.copy(v.target);
    }

    // 6. The shadow light follows the player so one small shadow map is enough.
    if (light.current) {
      light.current.position.set(p.x + 10, p.y + 24, p.z - 12);
      lightTarget.position.set(p.x, p.y, p.z);
      lightTarget.updateMatrixWorld();
    }

    // 7. Network tick (a no-op while offline).
    v.netAcc += dt;
    if (v.netAcc >= NET_TICK_SECONDS) {
      v.netAcc = 0;
      if (g.phase === "racing" && !document.hidden) {
        rt.transport.sendState({ id: "local", x: p.x, y: p.y, z: p.z, yaw: p.yaw, anim: p.anim });
      }
    }

    v.frames += 1;
    if (v.frames === 3) onReady();
  });

  return (
    <>
      <primitive object={lightTarget} />
      <directionalLight
        ref={light}
        target={lightTarget}
        intensity={2.4}
        color="#fff4e2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
    </>
  );
}
