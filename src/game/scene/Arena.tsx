// Draws the level data from the sim. Mounted after <Stepper>, so its
// useFrame reads positions the stepper has already advanced this frame.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, type Group, type Mesh } from "three";

import { getRuntime } from "../runtime";
import type { Solid } from "../sim/level";
import { TUNING } from "../sim/sim";
import { makeCheckerTexture, makeTileTexture, repeated, TONES } from "./palette";

/** A wedge matching a ramp solid: top runs from zMin (drop0) to zMax (drop1). */
function rampGeometry(s: Solid): BufferGeometry {
  const hx = s.sx / 2;
  const hz = s.sz / 2;
  const b = -s.sy / 2;
  const t0 = s.sy / 2 - s.drop0;
  const t1 = s.sy / 2 - s.drop1;
  const P = {
    a: [-hx, b, -hz], b: [hx, b, -hz], c: [hx, b, hz], d: [-hx, b, hz],
    e: [-hx, t0, -hz], f: [hx, t0, -hz], g: [hx, t1, hz], h: [-hx, t1, hz],
  } as const;
  const quads: (keyof typeof P)[][] = [
    ["e", "h", "g", "f"], // top
    ["a", "b", "c", "d"], // bottom
    ["a", "e", "f", "b"], // back (zMin)
    ["d", "c", "g", "h"], // front (zMax)
    ["a", "d", "h", "e"], // -x side
    ["b", "f", "g", "c"], // +x side
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  for (const [q0, q1, q2, q3] of quads) {
    if (!q0 || !q1 || !q2 || !q3) continue;
    for (const key of [q0, q1, q2, q0, q2, q3]) {
      const v = P[key];
      pos.push(v[0], v[1], v[2]);
      uv.push(v[0] / 2, v[2] / 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  return g;
}

export function Arena() {
  const rt = getRuntime();
  // The level is rebuilt on every race with the same layout, so the first
  // snapshot is enough to create the meshes; positions sync by index.
  const layout = useMemo(() => rt.game.level.solids.map((s) => ({ ...s })), [rt]);
  const sweepers = useMemo(() => rt.game.level.sweepers.map((w) => ({ ...w })), [rt]);
  const tile = useMemo(() => makeTileTexture(), []);
  const checker = useMemo(() => makeCheckerTexture(), []);
  const maps = useMemo(
    () => layout.map((s) => repeated(tile, Math.max(1, s.sx / 2), Math.max(1, s.sz / 2))),
    [layout, tile],
  );
  const ramps = useMemo(
    () => layout.map((s) => (s.kind === "ramp" ? rampGeometry(s) : null)),
    [layout],
  );
  useEffect(
    () => () => {
      tile.dispose();
      checker.dispose();
      maps.forEach((m) => m.dispose());
      ramps.forEach((g) => g?.dispose());
    },
    [tile, checker, maps, ramps],
  );

  const meshes = useRef<(Mesh | null)[]>([]);
  const bars = useRef<(Group | null)[]>([]);

  useFrame(() => {
    const { solids, sweepers: live } = rt.game.level;
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      const m = meshes.current[i];
      if (!s || !m) continue;
      m.visible = s.active;
      const shake = s.fallState === "shaking" ? Math.sin(rt.game.time * 70) * 0.05 : 0;
      m.position.set(s.x + shake, s.y, s.z);
    }
    for (let i = 0; i < live.length; i++) {
      const w = live[i];
      const b = bars.current[i];
      if (w && b) b.rotation.y = -w.angle;
    }
  });

  const { finishZ, finishY } = rt.game.level;
  const barHeight = TUNING.SWEEP_HIGH - TUNING.SWEEP_LOW;

  return (
    <group>
      {layout.map((s, i) => (
        <mesh
          key={s.id}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          position={[s.x, s.y, s.z]}
          castShadow={s.motion !== null}
          receiveShadow
          {...(ramps[i] ? { geometry: ramps[i] } : {})}
        >
          {!ramps[i] && <boxGeometry args={[s.sx, s.sy, s.sz]} />}
          <meshStandardMaterial color={TONES[s.tone]} map={maps[i] ?? null} roughness={0.75} />
        </mesh>
      ))}

      {sweepers.map((w, i) => (
        <group key={w.id} position={[w.x, w.y, w.z]}>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.6, 1.2, 12]} />
            <meshStandardMaterial color={TONES.cream} roughness={0.6} />
          </mesh>
          <group
            ref={(g) => {
              bars.current[i] = g;
            }}
          >
            <mesh position={[0, TUNING.SWEEP_LOW + barHeight / 2, 0]} castShadow>
              <boxGeometry args={[w.len * 2, barHeight, TUNING.SWEEP_THICK * 2]} />
              <meshStandardMaterial color={TONES.red} roughness={0.5} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * w.len, TUNING.SWEEP_LOW + barHeight / 2, 0]}>
                <sphereGeometry args={[0.42, 10, 8]} />
                <meshStandardMaterial color={TONES.sun} roughness={0.5} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* finish gate */}
      <group position={[0, finishY, finishZ]}>
        {[-5.75, 5.75].map((x) => (
          <mesh key={x} position={[x, 2, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 4, 10]} />
            <meshStandardMaterial color={TONES.red} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[12, 1, 0.2]} />
          <meshStandardMaterial map={checker} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[11, 1]} />
          <meshStandardMaterial map={checker} roughness={0.7} />
        </mesh>
      </group>

    </group>
  );
}

/** Flags marking each checkpoint: pole with a waving cloth built in code. */
export function CheckpointFlags() {
  const { checkpoints } = getRuntime().game.level;
  return (
    <group>
      {checkpoints.slice(1).flatMap((c, i) =>
        [-1, 1].map((side) => (
          <group key={`${i}:${side}`} position={[side * 4.4, c.y, c.z]}>
            <mesh position={[0, 0.8, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.08, 1.6, 8]} />
              <meshStandardMaterial color={TONES.cream} roughness={0.6} />
            </mesh>
            <mesh position={[0.42, 1.35, 0]} castShadow>
              <boxGeometry args={[0.72, 0.44, 0.04]} />
              <meshStandardMaterial color={TONES.red} roughness={0.55} />
            </mesh>
            <mesh position={[0.24, 1.35, 0.03]}>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshStandardMaterial color={TONES.sun} roughness={0.5} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

const CLOUDS: [number, number, number, number][] = [
  [-16, -3, 8, 5], [15, 1, 20, 6], [-18, 4, 36, 7], [17, -2, 48, 5], [-15, 2, 62, 6],
  [18, 5, 76, 7], [-17, 6, 92, 6], [14, 8, 108, 5], [0, -7, 41, 6], [-6, -8, 60, 5],
  [6, 9, 122, 8], [-9, 10, 126, 6],
];

export function Clouds() {
  const puffs = useMemo(
    () =>
      CLOUDS.map(([x, y, z, s]) => ({
        x, y, z, s,
        puffs: [
          [0, 0, 0, 1],
          [0.9, -0.1, 0.2, 0.72],
          [-0.85, -0.12, -0.1, 0.66],
          [0.35, 0.32, -0.15, 0.6],
          [-0.4, 0.25, 0.3, 0.5],
        ] as [number, number, number, number][],
      })),
    [],
  );
  return (
    <group>
      {puffs.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s} rotation={[0, i * 1.3, 0]}>
          {c.puffs.map(([px, py, pz, r], k) => (
            <mesh key={k} position={[px, py, pz]}>
              <sphereGeometry args={[r, 12, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
