// Level data: plain TypeScript, no React or three.js. The course runs along +Z.

export type Tone = "pink" | "lilac" | "mint" | "sun" | "sky" | "coral" | "cream" | "red";

export type Motion = { axis: "x" | "y" | "z"; amp: number; speed: number; phase: number };

export type Solid = {
  id: string;
  kind: "box" | "ramp";
  /** Centre of the bounding box. */
  x: number;
  y: number;
  z: number;
  /** Full sizes of the bounding box. */
  sx: number;
  sy: number;
  sz: number;
  /** Top height offsets from the box top at zMin and zMax (0 for a box). */
  drop0: number;
  drop1: number;
  tone: Tone;
  motion: Motion | null;
  falling: boolean;
  // runtime
  bx: number;
  by: number;
  bz: number;
  dx: number;
  dy: number;
  dz: number;
  fallState: "idle" | "shaking" | "falling" | "gone";
  fallTimer: number;
  fallVel: number;
  active: boolean;
};

export type Sweeper = {
  id: string;
  x: number;
  /** Height of the floor the sweeper stands on. */
  y: number;
  z: number;
  /** Half length of the bar. */
  len: number;
  /** Radians per second; the sign is the spin direction. */
  speed: number;
  angle: number;
};

export type Checkpoint = { x: number; y: number; z: number };

export type Level = {
  solids: Solid[];
  sweepers: Sweeper[];
  checkpoints: Checkpoint[];
  finishZ: number;
  finishY: number;
  killY: number;
};

type BoxOpts = { motion?: Motion; falling?: boolean };

function box(
  id: string,
  tone: Tone,
  c: [number, number, number],
  s: [number, number, number],
  opts: BoxOpts = {},
): Solid {
  return {
    id,
    kind: "box",
    x: c[0],
    y: c[1],
    z: c[2],
    sx: s[0],
    sy: s[1],
    sz: s[2],
    drop0: 0,
    drop1: 0,
    tone,
    motion: opts.motion ?? null,
    falling: opts.falling ?? false,
    bx: c[0],
    by: c[1],
    bz: c[2],
    dx: 0,
    dy: 0,
    dz: 0,
    fallState: "idle",
    fallTimer: 0,
    fallVel: 0,
    active: true,
  };
}

/** A ramp whose top goes from y0 at zMin to y1 at zMax. */
function ramp(
  id: string,
  tone: Tone,
  x: number,
  width: number,
  zMin: number,
  zMax: number,
  y0: number,
  y1: number,
): Solid {
  const top = Math.max(y0, y1);
  const bottom = Math.min(y0, y1) - 1;
  const s = box(id, tone, [x, (top + bottom) / 2, (zMin + zMax) / 2], [width, top - bottom, zMax - zMin]);
  s.kind = "ramp";
  s.drop0 = top - y0;
  s.drop1 = top - y1;
  return s;
}

export function createLevel(): Level {
  const solids: Solid[] = [
    box("start", "cream", [0, -0.5, 0], [12, 1, 12]),
    ramp("ramp-1", "sun", 0, 8, 6, 14, 0, 2),
    box("spin-deck", "lilac", [0, 1.5, 25], [12, 1, 22]),
    box("mover-1", "mint", [0, 1.75, 39.5], [4, 0.5, 3], {
      motion: { axis: "x", amp: 3, speed: 1.2, phase: 0 },
    }),
    box("mover-2", "mint", [0, 1.75, 44.5], [4, 0.5, 3], {
      motion: { axis: "x", amp: 3, speed: 1.2, phase: Math.PI },
    }),
    box("rest-deck", "cream", [0, 1.5, 51], [10, 1, 6]),
  ];

  const tileX = [-3.1, 0, 3.1];
  const tileZ = [56, 59.1, 62.2, 65.3];
  tileZ.forEach((z, zi) => {
    tileX.forEach((x, xi) => {
      solids.push(
        box(`tile-${zi}-${xi}`, (zi + xi) % 2 === 0 ? "pink" : "sky", [x, 1.75, z], [2.8, 0.5, 2.8], {
          falling: true,
        }),
      );
    });
  });

  solids.push(
    box("push-deck", "lilac", [0, 1.5, 75.5], [10, 1, 17]),
    box("pusher-1", "coral", [0, 3, 73.5], [2.2, 2, 2.2], {
      motion: { axis: "x", amp: 3.9, speed: 1.5, phase: 0 },
    }),
    box("pusher-2", "coral", [0, 3, 79.5], [2.2, 2, 2.2], {
      motion: { axis: "x", amp: 3.9, speed: 1.9, phase: Math.PI },
    }),
    ramp("ramp-2", "sun", 0, 6, 84, 92, 2, 5),
    box("final-deck", "cream", [0, 4.5, 99], [12, 1, 14]),
  );

  return {
    solids,
    sweepers: [
      { id: "sweep-1", x: 0, y: 2, z: 22.5, len: 4.5, speed: 1.6, angle: 0 },
      { id: "sweep-2", x: 0, y: 2, z: 31, len: 4.5, speed: -2.1, angle: 1 },
      { id: "sweep-3", x: 0, y: 5, z: 98.5, len: 4.5, speed: 2.4, angle: 0.5 },
    ],
    checkpoints: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 2, z: 15.5 },
      { x: 0, y: 2, z: 49.5 },
      { x: 0, y: 2, z: 68.5 },
      { x: 0, y: 5, z: 93 },
    ],
    finishZ: 104.5,
    finishY: 5,
    killY: -9,
  };
}

export function bottomOf(s: Solid): number {
  return s.y - s.sy / 2;
}

/** Height of the walkable top at a world position (clamped to the footprint). */
export function topAt(s: Solid, _x: number, z: number): number {
  const top = s.y + s.sy / 2;
  if (s.kind === "box") return top;
  const t = Math.min(1, Math.max(0, (z - (s.z - s.sz / 2)) / s.sz));
  return top - (s.drop0 + (s.drop1 - s.drop0) * t);
}

export function overlapsXZ(s: Solid, x: number, z: number, r: number): boolean {
  return Math.abs(x - s.x) < s.sx / 2 + r && Math.abs(z - s.z) < s.sz / 2 + r;
}
