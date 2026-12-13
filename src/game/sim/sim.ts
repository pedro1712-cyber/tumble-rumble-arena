// Game rules and physics: plain TypeScript, no React or three.js.
// Conventions: +Y up, the course runs along +Z, yaw 0 faces +Z,
// forward = (sin yaw, cos yaw), screen-right at yaw 0 is -X.
import { bottomOf, createLevel, overlapsXZ, topAt, type Level, type Solid } from "./level";

/** Feel values. Change these, not the code, when tuning. */
export const TUNING = {
  WALK: 4,
  RUN: 7.5,
  ACCEL: 45,
  AIR_ACCEL: 16,
  TURN: 14,
  JUMP_V: 9.5,
  JUMP_CUT: 4,
  G_UP: 24,
  G_DOWN: 34,
  MAX_FALL: 30,
  COYOTE: 0.1,
  BUFFER: 0.12,
  DIVE_SPEED: 11,
  DIVE_UP: 5,
  DIVE_AIR_UP: 2.5,
  DIVE_COOLDOWN: 1,
  SLIDE_FRICTION: 3,
  SLIDE_TIME: 0.45,
  STUN: 0.7,
  STUN_FRICTION: 5,
  RADIUS: 0.35,
  FOOT: 0.2,
  HEIGHT: 1.7,
  STEP: 0.35,
  STICK: 0.3,
  SWEEP_THICK: 0.3,
  SWEEP_LOW: 0.25,
  SWEEP_HIGH: 0.85,
  COUNTDOWN: 3,
} as const;

export type AnimState = "idle" | "walk" | "run" | "jump" | "fall" | "dive" | "stumble" | "victory";

export type Input = {
  /** -1..1, forward is where the camera looks. */
  fwd: number;
  /** -1..1, positive is screen-right. */
  strafe: number;
  camYaw: number;
  jump: boolean;
  run: boolean;
  dive: boolean;
};

export type Player = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  ground: number;
  anim: AnimState;
  coyote: number;
  jumpBuffer: number;
  jumping: boolean;
  diving: boolean;
  slideTimer: number;
  diveCooldown: number;
  stun: number;
  hitCooldown: number;
  prevJump: boolean;
  prevDive: boolean;
  checkpoint: number;
  falls: number;
};

export type GameEvent =
  | { type: "go" }
  | { type: "jump" }
  | { type: "land" }
  | { type: "dive" }
  | { type: "hit" }
  | { type: "checkpoint"; index: number }
  | { type: "respawn" }
  | { type: "finish"; time: number };

export type RacePhase = "idle" | "countdown" | "racing" | "finished";

export type Game = {
  level: Level;
  player: Player;
  time: number;
  phase: RacePhase;
  countdown: number;
  raceTime: number;
  events: GameEvent[];
};

function createPlayer(yaw: number): Player {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    grounded: true,
    ground: 0,
    anim: "idle",
    coyote: 0,
    jumpBuffer: 0,
    jumping: false,
    diving: false,
    slideTimer: 0,
    diveCooldown: 0,
    stun: 0,
    hitCooldown: 0,
    prevJump: false,
    prevDive: false,
    checkpoint: 0,
    falls: 0,
  };
}

/** A fresh game showing the runner on the start platform, facing the menu camera. */
export function createGame(): Game {
  return {
    level: createLevel(),
    player: createPlayer(Math.PI),
    time: 0,
    phase: "idle",
    countdown: 0,
    raceTime: 0,
    events: [],
  };
}

export function resetToIdle(g: Game): void {
  g.level = createLevel();
  g.player = createPlayer(Math.PI);
  g.phase = "idle";
  g.raceTime = 0;
  g.events.length = 0;
}

export function startRace(g: Game): void {
  g.level = createLevel();
  g.player = createPlayer(0);
  g.phase = "countdown";
  g.countdown = TUNING.COUNTDOWN;
  g.raceTime = 0;
  g.events.length = 0;
}

/** 0..1 along the course. */
export function progressOf(g: Game): number {
  return Math.min(1, Math.max(0, g.player.z / g.level.finishZ));
}

const NO_INPUT: Input = { fwd: 0, strafe: 0, camYaw: 0, jump: false, run: false, dive: false };

export function stepGame(g: Game, dt: number, input: Input): void {
  g.time += dt;
  stepWorld(g, dt);
  if (g.phase === "countdown") {
    g.countdown -= dt;
    if (g.countdown <= 0) {
      g.countdown = 0;
      g.phase = "racing";
      g.events.push({ type: "go" });
    }
  }
  const racing = g.phase === "racing";
  stepPlayer(g, dt, racing ? input : NO_INPUT);
  if (g.phase === "racing") g.raceTime += dt;
}

function stepWorld(g: Game, dt: number): void {
  for (const s of g.level.solids) {
    const px = s.x;
    const py = s.y;
    const pz = s.z;
    if (s.motion) {
      const v = s.motion.amp * Math.sin(g.time * s.motion.speed + s.motion.phase);
      if (s.motion.axis === "x") s.x = s.bx + v;
      else if (s.motion.axis === "y") s.y = s.by + v;
      else s.z = s.bz + v;
    }
    if (s.falling) {
      if (s.fallState === "shaking") {
        s.fallTimer -= dt;
        if (s.fallTimer <= 0) {
          s.fallState = "falling";
          s.fallVel = 0;
        }
      } else if (s.fallState === "falling") {
        s.fallVel += 20 * dt;
        s.y -= s.fallVel * dt;
        if (s.y < s.by - 14) {
          s.fallState = "gone";
          s.active = false;
          s.fallTimer = 3;
        }
      } else if (s.fallState === "gone") {
        s.fallTimer -= dt;
        if (s.fallTimer <= 0) {
          s.fallState = "idle";
          s.active = true;
          s.y = s.by;
          s.fallVel = 0;
        }
      }
    }
    s.dx = s.x - px;
    s.dy = s.y - py;
    s.dz = s.z - pz;
    if (s.fallState === "idle" && s.falling && Math.abs(s.dy) > 1) s.dy = 0; // respawn jump
  }
  for (const w of g.level.sweepers) w.angle += w.speed * dt;
}

function blocks(s: Solid, p: Player): boolean {
  if (!s.active) return false;
  if (!overlapsXZ(s, p.x, p.z, TUNING.RADIUS)) return false;
  if (bottomOf(s) >= p.y + TUNING.HEIGHT - 0.05) return false;
  return topAt(s, p.x, p.z) > p.y + TUNING.STEP;
}

function moveAxis(g: Game, axis: "x" | "z", d: number): void {
  const p = g.player;
  const prev = p[axis];
  p[axis] = prev + d;
  for (const s of g.level.solids) {
    if (!blocks(s, p)) continue;
    if (s.kind === "ramp") {
      p[axis] = prev;
    } else {
      const c = axis === "x" ? s.x : s.z;
      const half = (axis === "x" ? s.sx : s.sz) / 2 + TUNING.RADIUS + 0.001;
      p[axis] = prev < c ? c - half : c + half;
    }
    if (axis === "x") p.vx = 0;
    else p.vz = 0;
  }
}

function respawn(g: Game): void {
  const p = g.player;
  const cp = g.level.checkpoints[p.checkpoint] ?? { x: 0, y: 0, z: 0 };
  p.x = cp.x;
  p.y = cp.y + 0.05;
  p.z = cp.z;
  p.vx = 0;
  p.vy = 0;
  p.vz = 0;
  p.yaw = 0;
  p.grounded = false;
  p.ground = -1;
  p.diving = false;
  p.jumping = false;
  p.stun = 0;
  p.falls += 1;
  g.events.push({ type: "respawn" });
}

function stepPlayer(g: Game, dt: number, input: Input): void {
  const p = g.player;
  const T = TUNING;
  const solids = g.level.solids;

  p.diveCooldown = Math.max(0, p.diveCooldown - dt);
  p.hitCooldown = Math.max(0, p.hitCooldown - dt);
  p.stun = Math.max(0, p.stun - dt);
  p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

  const jumpPressed = input.jump && !p.prevJump;
  const divePressed = input.dive && !p.prevDive;
  p.prevJump = input.jump;
  p.prevDive = input.dive;
  if (jumpPressed) p.jumpBuffer = T.BUFFER;

  // Camera-relative wish direction.
  const fx = Math.sin(input.camYaw);
  const fz = Math.cos(input.camYaw);
  let wx = fx * input.fwd + -fz * input.strafe;
  let wz = fz * input.fwd + fx * input.strafe;
  const wl = Math.hypot(wx, wz);
  if (wl > 1) {
    wx /= wl;
    wz /= wl;
  }
  const wish = Math.min(1, wl);
  const control = !p.diving && p.stun <= 0;

  if (control) {
    const top = input.run ? T.RUN : T.WALK;
    const tx = wx * top;
    const tz = wz * top;
    const ex = tx - p.vx;
    const ez = tz - p.vz;
    const el = Math.hypot(ex, ez);
    const step = (p.grounded ? T.ACCEL : T.AIR_ACCEL) * dt;
    if (el <= step) {
      p.vx = tx;
      p.vz = tz;
    } else {
      p.vx += (ex / el) * step;
      p.vz += (ez / el) * step;
    }
    if (wish > 0.1) {
      const target = Math.atan2(wx, wz);
      const diff = Math.atan2(Math.sin(target - p.yaw), Math.cos(target - p.yaw));
      p.yaw += diff * (1 - Math.exp(-T.TURN * dt));
    }
  } else if (p.grounded) {
    const k = Math.exp(-(p.diving ? T.SLIDE_FRICTION : T.STUN_FRICTION) * dt);
    p.vx *= k;
    p.vz *= k;
    if (p.diving) {
      p.slideTimer += dt;
      if (p.slideTimer > T.SLIDE_TIME) p.diving = false;
    }
  }

  // Jump: buffered press + coyote time, cut short on early release.
  if (control && p.jumpBuffer > 0 && p.coyote > 0) {
    p.vy = T.JUMP_V;
    p.grounded = false;
    p.ground = -1;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.jumping = true;
    g.events.push({ type: "jump" });
  }
  if (p.jumping && !input.jump && p.vy > T.JUMP_CUT) p.vy = T.JUMP_CUT;

  // Dive: a committed forward lunge, on the ground or in the air.
  if (control && divePressed && p.diveCooldown <= 0) {
    if (wish > 0.1) p.yaw = Math.atan2(wx, wz);
    p.vx = Math.sin(p.yaw) * T.DIVE_SPEED;
    p.vz = Math.cos(p.yaw) * T.DIVE_SPEED;
    p.vy = p.grounded ? T.DIVE_UP : Math.max(p.vy, T.DIVE_AIR_UP);
    p.grounded = false;
    p.ground = -1;
    p.coyote = 0;
    p.diving = true;
    p.jumping = false;
    p.slideTimer = 0;
    p.diveCooldown = T.DIVE_COOLDOWN;
    g.events.push({ type: "dive" });
  }

  if (!p.grounded) {
    p.vy -= (p.vy > 0 ? T.G_UP : T.G_DOWN) * dt;
    if (p.vy < -T.MAX_FALL) p.vy = -T.MAX_FALL;
  }

  // Ride the platform we stand on.
  const under = p.grounded ? solids[p.ground] : undefined;
  if (under && under.active) {
    p.x += under.dx;
    p.y += under.dy;
    p.z += under.dz;
    if (under.falling && under.fallState === "idle") {
      under.fallState = "shaking";
      under.fallTimer = 0.6;
    }
  }

  // Moving blocks shove the player along their travel axis.
  for (const s of solids) {
    if (!s.motion || !blocks(s, p)) continue;
    if (s.motion.axis === "x") {
      const sign = Math.sign(s.dx) || Math.sign(p.x - s.x) || 1;
      p.x = s.x + sign * (s.sx / 2 + T.RADIUS + 0.001);
      p.vx = (s.dx / dt) * 1.3;
    } else if (s.motion.axis === "z") {
      const sign = Math.sign(s.dz) || Math.sign(p.z - s.z) || 1;
      p.z = s.z + sign * (s.sz / 2 + T.RADIUS + 0.001);
      p.vz = (s.dz / dt) * 1.3;
    }
  }

  // Horizontal move, one axis at a time so the player slides along walls.
  moveAxis(g, "x", p.vx * dt);
  moveAxis(g, "z", p.vz * dt);

  // Vertical move and ground detection.
  const wasGrounded = p.grounded;
  const prevY = p.y;
  p.y += p.vy * dt;
  let ground = -Infinity;
  let groundIndex = -1;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (!s || !s.active || !overlapsXZ(s, p.x, p.z, s.kind === "ramp" ? 0 : T.FOOT)) continue;
    const t = topAt(s, p.x, p.z);
    if (t <= prevY + T.STEP + 0.001 && t > ground) {
      ground = t;
      groundIndex = i;
    }
  }
  if (p.vy <= 0 && p.y <= ground + (wasGrounded ? T.STICK : 0)) {
    p.y = ground;
    p.vy = 0;
    p.grounded = true;
    p.ground = groundIndex;
    p.jumping = false;
    if (!wasGrounded) g.events.push({ type: "land" });
  } else {
    p.grounded = false;
    p.ground = -1;
    if (p.vy > 0) {
      // Bump the head on anything above.
      for (const s of solids) {
        if (!s.active || s.kind !== "box" || !overlapsXZ(s, p.x, p.z, T.FOOT)) continue;
        const b = bottomOf(s);
        if (b >= prevY + T.HEIGHT - 0.01 && b < p.y + T.HEIGHT) {
          p.y = b - T.HEIGHT;
          p.vy = 0;
        }
      }
    }
  }
  p.coyote = p.grounded ? T.COYOTE : Math.max(0, p.coyote - dt);

  // Spinning bars knock the player away.
  if (p.hitCooldown <= 0) {
    for (const w of g.level.sweepers) {
      if (p.y > w.y + T.SWEEP_HIGH || p.y + T.HEIGHT < w.y + T.SWEEP_LOW) continue;
      const dx = Math.cos(w.angle);
      const dz = Math.sin(w.angle);
      const rx = p.x - w.x;
      const rz = p.z - w.z;
      const along = Math.max(-w.len, Math.min(w.len, rx * dx + rz * dz));
      const off = Math.hypot(rx - dx * along, rz - dz * along);
      if (off > T.RADIUS + T.SWEEP_THICK) continue;
      // Velocity of the bar at the contact point.
      let kx = -dz * along * w.speed;
      let kz = dx * along * w.speed;
      const kl = Math.hypot(kx, kz);
      if (kl < 0.01) {
        const side = Math.sign(rx * -dz + rz * dx) || 1;
        kx = -dz * side;
        kz = dx * side;
      } else {
        kx /= kl;
        kz /= kl;
      }
      const power = Math.max(7, kl * 1.4);
      p.vx = kx * power;
      p.vz = kz * power;
      p.vy = 6;
      p.grounded = false;
      p.ground = -1;
      p.coyote = 0;
      p.diving = false;
      p.jumping = false;
      p.stun = T.STUN;
      p.hitCooldown = 0.4;
      g.events.push({ type: "hit" });
      break;
    }
  }

  // Checkpoints, falling out of the arena, finish line.
  if (g.phase === "racing" || g.phase === "countdown") {
    const next = g.level.checkpoints[p.checkpoint + 1];
    if (next && p.grounded && p.z >= next.z - 0.5) {
      p.checkpoint += 1;
      g.events.push({ type: "checkpoint", index: p.checkpoint });
    }
  }
  if (p.y < g.level.killY) respawn(g);
  if (g.phase === "racing" && p.grounded && p.z >= g.level.finishZ && p.y >= g.level.finishY - 0.5) {
    g.phase = "finished";
    g.events.push({ type: "finish", time: g.raceTime });
  }

  // Animation state for the view.
  const speed = Math.hypot(p.vx, p.vz);
  if (p.stun > 0) p.anim = "stumble";
  else if (p.diving) p.anim = "dive";
  else if (!p.grounded) p.anim = p.vy > 0 ? "jump" : "fall";
  else if (g.phase === "finished") p.anim = "victory";
  else if (speed > T.WALK + 0.5) p.anim = "run";
  else if (speed > 0.3) p.anim = "walk";
  else p.anim = "idle";
}

/**
 * How far the camera may sit from the target along a direction before it
 * would enter a platform, wall or the floor.
 */
export function cameraDistance(
  solids: readonly Solid[],
  tx: number,
  ty: number,
  tz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
): number {
  const PAD = 0.25;
  for (let t = 0.5; t <= maxDist; t += 0.25) {
    const x = tx + dx * t;
    const y = ty + dy * t;
    const z = tz + dz * t;
    for (const s of solids) {
      if (!s.active || !overlapsXZ(s, x, z, PAD)) continue;
      if (y < topAt(s, x, z) + PAD && y > bottomOf(s) - PAD) return Math.max(0.6, t - 0.35);
    }
  }
  return maxDist;
}
