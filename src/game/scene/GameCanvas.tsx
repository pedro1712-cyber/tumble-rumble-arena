import { Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { memo, Suspense, useEffect, useMemo, useRef } from "react";
import type { Group } from "three";

import { getRuntime } from "../runtime";
import { useGame } from "../store";
import { Arena, CheckpointFlags, Clouds } from "./Arena";
import { ActiveCharacter } from "./character";
import { FOG, makeSkyTexture } from "./palette";
import { Stepper } from "./Stepper";

function LocalPlayer() {
  const rt = getRuntime();
  const group = useRef<Group>(null);
  const pose = useRef(rt.pose);
  const hoodie = useGame((s) => s.profile.hoodie);
  const pants = useGame((s) => s.profile.pants);
  useEffect(() => {
    rt.playerObject = group.current;
    return () => {
      rt.playerObject = null;
    };
  }, [rt]);
  return (
    <group ref={group} rotation={[0, Math.PI, 0]}>
      <ActiveCharacter pose={pose} look={{ hoodie, pants }} />
    </group>
  );
}

function Sky() {
  const sky = useMemo(() => makeSkyTexture(), []);
  useEffect(() => () => sky.dispose(), [sky]);
  return <primitive attach="background" object={sky} />;
}

/** Mounted once; nothing fast-changing may re-render it. */
export const GameCanvas = memo(function GameCanvas({ onReady }: { onReady: () => void }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 60, near: 0.1, far: 260, position: [0, 1.9, -6.2] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <Sky />
      <fog attach="fog" args={[FOG, 70, 230]} />
      <hemisphereLight args={["#ffffff", "#f0a8d8", 1.1]} />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
        <Lightformer intensity={1.2} color="#ffc6e2" position={[-6, 1, -2]} rotation-y={Math.PI / 2} scale={[20, 3, 1]} />
        <Lightformer intensity={1.2} color="#9fc4ff" position={[6, 1, 2]} rotation-y={-Math.PI / 2} scale={[20, 3, 1]} />
      </Environment>
      <Stepper onReady={onReady} />
      <Arena />
      <LocalPlayer />
      <Suspense fallback={null}>
        <Clouds />
      </Suspense>
      <Suspense fallback={null}>
        <CheckpointFlags />
      </Suspense>
    </Canvas>
  );
});
