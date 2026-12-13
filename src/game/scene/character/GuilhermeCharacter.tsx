// Stylised stand-in for Guilherme Donatangelo: a chunky party-game body (big
// rounded head, pill eyes, stubby limbs) with his look from the reference
// photo (brown swept hair, red hoodie), animated in code.
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

import type { CharacterProps } from "./types";

const SKIN = "#f0b490";
const HAIR = "#4a2f20";
const SHOE = "#1b1722";
const DARK = "#2a1a16";

type Joints = {
  hipL: number; hipR: number; kneeL: number; kneeR: number;
  shL: number; shR: number; shZ: number; el: number;
  lean: number; pitch: number; bob: number; offY: number; headX: number;
};

const rest = (): Joints => ({
  hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shL: 0, shR: 0, shZ: 0.22, el: -0.15,
  lean: 0, pitch: 0, bob: 0, offY: 0, headX: 0,
});

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const HIP_Y = 0.48;

export function GuilhermeCharacter({ pose, look }: CharacterProps) {
  const body = useRef<Group>(null);
  const torso = useRef<Group>(null);
  const head = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const foreL = useRef<Group>(null);
  const foreR = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const shinL = useRef<Group>(null);
  const shinR = useRef<Group>(null);
  const cur = useRef<Joints>(rest());
  const stride = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const { anim, speed } = pose.current;
    const j = rest();

    if (anim === "walk" || anim === "run") {
      stride.current += dt * Math.PI * 2 * (0.9 + 0.25 * speed);
      const w = Math.min(1, Math.max(0, (speed - 4) / 3.5));
      const s = Math.sin(stride.current);
      const c = Math.cos(stride.current);
      const swing = lerp(0.55, 1.0, w);
      const knee = lerp(0.7, 1.3, w);
      const arm = lerp(0.5, 1.1, w);
      j.hipL = -swing * s - 0.1 * w;
      j.hipR = swing * s - 0.1 * w;
      j.kneeL = 0.1 + knee * Math.max(0, c);
      j.kneeR = 0.1 + knee * Math.max(0, -c);
      j.shL = arm * s;
      j.shR = -arm * s;
      j.el = lerp(-0.35, -1.5, w);
      j.lean = lerp(0.06, 0.24, w);
      j.bob = lerp(0.03, 0.07, w) * Math.abs(s);
    } else if (anim === "jump") {
      j.hipL = -0.9; j.kneeL = 1.3; j.hipR = 0.15; j.kneeR = 0.5;
      j.shL = -2.6; j.shR = -2.6; j.shZ = 0.5; j.el = -0.2; j.lean = 0.05;
    } else if (anim === "fall") {
      const f = 0.2 * Math.sin(t * 11);
      j.hipL = -0.35 + f; j.hipR = 0.3 - f; j.kneeL = 0.5; j.kneeR = 0.5;
      j.shL = -0.3; j.shR = -0.3; j.shZ = 1.9 + 0.25 * Math.sin(t * 13); j.el = -0.3; j.lean = -0.05;
    } else if (anim === "dive") {
      j.pitch = 1.45; j.offY = -0.12; j.shL = -3.0; j.shR = -3.0; j.shZ = 0.4; j.el = 0;
      j.hipL = 0.1; j.hipR = 0.1; j.kneeL = 0.15; j.kneeR = 0.15; j.headX = -0.6;
    } else if (anim === "stumble") {
      j.pitch = -0.55 + 0.2 * Math.sin(t * 20); j.offY = -0.1;
      j.shL = -0.5; j.shR = -0.5; j.shZ = 1.6 + 0.5 * Math.sin(t * 18);
      j.hipL = -0.8; j.hipR = 0.5; j.kneeL = 1.0; j.kneeR = 1.0;
    } else if (anim === "victory") {
      const b = Math.abs(Math.sin(t * 5));
      j.bob = 0.12 * b; j.shL = -0.2; j.shR = -0.2; j.shZ = 2.6 + 0.3 * Math.sin(t * 10); j.el = -0.3;
      j.hipL = 0.15 * Math.sin(t * 5); j.hipR = -j.hipL; j.kneeL = 0.3 * b; j.kneeR = 0.3 * b;
    } else {
      const breath = Math.sin(t * 1.6);
      j.shL = 0.05 * breath; j.shR = -0.05 * breath; j.lean = 0.02 * breath; j.bob = 0.012 * breath;
    }

    // Blend toward the target pose so state changes never snap.
    const k = 1 - Math.exp(-16 * dt);
    const c = cur.current;
    (Object.keys(j) as (keyof Joints)[]).forEach((key) => {
      c[key] += (j[key] - c[key]) * k;
    });

    if (body.current) {
      body.current.position.y = HIP_Y + c.bob + c.offY;
      body.current.rotation.x = c.pitch;
    }
    if (torso.current) torso.current.rotation.x = c.lean;
    if (head.current) head.current.rotation.x = c.headX - c.lean * 0.5;
    armL.current?.rotation.set(c.shL, 0, c.shZ);
    armR.current?.rotation.set(c.shR, 0, -c.shZ);
    if (foreL.current) foreL.current.rotation.x = c.el;
    if (foreR.current) foreR.current.rotation.x = c.el;
    if (legL.current) legL.current.rotation.x = c.hipL;
    if (legR.current) legR.current.rotation.x = c.hipR;
    if (shinL.current) shinL.current.rotation.x = c.kneeL;
    if (shinR.current) shinR.current.rotation.x = c.kneeR;
  });

  const hoodie = <meshStandardMaterial color={look.hoodie} roughness={0.85} />;
  const pants = <meshStandardMaterial color={look.pants} roughness={0.8} />;
  const skin = <meshStandardMaterial color={SKIN} roughness={0.75} />;
  const hair = <meshStandardMaterial color={HAIR} roughness={0.9} />;

  // Stubby arm: sleeve, short forearm and a big round fist.
  const arm = (side: 1 | -1, ref: typeof armL, fore: typeof foreL) => (
    <group ref={ref} position={[0.37 * side, 0.42, 0]}>
      <mesh position={[0, -0.1, 0]} castShadow>
        <capsuleGeometry args={[0.105, 0.1, 3, 10]} />
        {hoodie}
      </mesh>
      <group ref={fore} position={[0, -0.2, 0]}>
        <mesh position={[0, -0.06, 0]} castShadow>
          <capsuleGeometry args={[0.098, 0.04, 3, 10]} />
          {hoodie}
        </mesh>
        <mesh position={[0, -0.2, 0]} castShadow>
          <sphereGeometry args={[0.12, 12, 10]} />
          {skin}
        </mesh>
      </group>
    </group>
  );

  // Short leg with a rolled cuff and a chunky shoe.
  const leg = (side: 1 | -1, ref: typeof legL, shin: typeof shinL) => (
    <group ref={ref} position={[0.15 * side, 0, 0]}>
      <mesh position={[0, -0.1, 0]} castShadow>
        <capsuleGeometry args={[0.125, 0.06, 3, 10]} />
        {pants}
      </mesh>
      <group ref={shin} position={[0, -0.2, 0]}>
        <mesh position={[0, -0.07, 0]} castShadow>
          <capsuleGeometry args={[0.118, 0.04, 3, 10]} />
          {pants}
        </mesh>
        <mesh position={[0, -0.15, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.06, 12]} />
          {pants}
        </mesh>
        <RoundedBox args={[0.24, 0.14, 0.36]} radius={0.06} smoothness={3} position={[0, -0.21, 0.05]} castShadow>
          <meshStandardMaterial color={SHOE} roughness={0.6} />
        </RoundedBox>
      </group>
    </group>
  );

  return (
    <group scale={0.9}>
      <group ref={body} position={[0, HIP_Y, 0]}>
        <group ref={torso}>
          <RoundedBox args={[0.66, 0.62, 0.46]} radius={0.16} smoothness={4} position={[0, 0.25, 0]} castShadow>
            {hoodie}
          </RoundedBox>
          {/* hood resting behind the neck */}
          <mesh position={[0, 0.5, -0.2]} scale={[1.5, 0.75, 0.8]}>
            <sphereGeometry args={[0.16, 10, 8]} />
            {hoodie}
          </mesh>
          <group ref={head} position={[0, 0.54, 0]}>
            <RoundedBox args={[0.74, 0.62, 0.64]} radius={0.22} smoothness={5} position={[0, 0.29, 0]} castShadow>
              {skin}
            </RoundedBox>
            {/* hair: rounded cap, back of the head and a swept quiff */}
            <RoundedBox args={[0.78, 0.3, 0.68]} radius={0.14} smoothness={4} position={[0, 0.5, -0.02]}>
              {hair}
            </RoundedBox>
            <RoundedBox args={[0.78, 0.34, 0.24]} radius={0.1} smoothness={3} position={[0, 0.32, -0.23]}>
              {hair}
            </RoundedBox>
            <RoundedBox
              args={[0.52, 0.2, 0.26]}
              radius={0.09}
              smoothness={3}
              position={[0.05, 0.62, 0.24]}
              rotation={[-0.35, 0, -0.12]}
            >
              {hair}
            </RoundedBox>
            {/* tall pill eyes */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[0.13 * s, 0.24, 0.318]} scale={[1, 1, 0.35]}>
                <capsuleGeometry args={[0.024, 0.07, 3, 8]} />
                <meshStandardMaterial color={DARK} roughness={0.35} />
              </mesh>
            ))}
          </group>
          {arm(1, armL, foreL)}
          {arm(-1, armR, foreR)}
        </group>
        {leg(1, legL, shinL)}
        {leg(-1, legR, shinR)}
      </group>
    </group>
  );
}
