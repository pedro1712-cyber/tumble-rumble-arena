import { describe, expect, it } from "vitest";

import {
  cameraDistance,
  createGame,
  startRace,
  stepGame,
  TUNING,
  type Game,
  type Input,
} from "@/game/sim/sim";

const DT = 1 / 60;
const idle: Input = { fwd: 0, strafe: 0, camYaw: 0, jump: false, run: false, dive: false };

function racingGame(): Game {
  const g = createGame();
  startRace(g);
  run(g, TUNING.COUNTDOWN + 0.1, idle);
  expect(g.phase).toBe("racing");
  return g;
}

function run(g: Game, seconds: number, input: Input): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) stepGame(g, DT, input);
}

describe("movement", () => {
  it("does not move before the countdown ends", () => {
    const g = createGame();
    startRace(g);
    run(g, 1, { ...idle, fwd: 1 });
    expect(g.player.z).toBeCloseTo(0, 3);
  });

  it("W moves where the camera looks and D moves screen-right", () => {
    const g = racingGame();
    run(g, 0.5, { ...idle, fwd: 1 });
    expect(g.player.z).toBeGreaterThan(1);
    expect(Math.abs(g.player.x)).toBeLessThan(0.01);

    const turned = racingGame();
    run(turned, 0.5, { ...idle, fwd: 1, camYaw: Math.PI / 2 });
    expect(turned.player.x).toBeGreaterThan(1);

    const strafing = racingGame();
    run(strafing, 0.5, { ...idle, strafe: 1 });
    expect(strafing.player.x).toBeLessThan(-1); // screen-right is -X when looking along +Z
  });

  it("Shift runs faster than walking", () => {
    const walk = racingGame();
    run(walk, 1, { ...idle, fwd: 1 });
    const sprint = racingGame();
    run(sprint, 1, { ...idle, fwd: 1, run: true });
    expect(Math.hypot(walk.player.vx, walk.player.vz)).toBeCloseTo(TUNING.WALK, 1);
    expect(Math.hypot(sprint.player.vx, sprint.player.vz)).toBeCloseTo(TUNING.RUN, 1);
    expect(sprint.player.z).toBeGreaterThan(walk.player.z + 2);
  });

  it("Space jumps, higher when held than when tapped, and lands again", () => {
    const peak = (hold: number) => {
      const g = racingGame();
      let top = 0;
      for (let i = 0; i < 120; i++) {
        stepGame(g, DT, { ...idle, jump: i < hold });
        top = Math.max(top, g.player.y);
      }
      expect(g.player.grounded).toBe(true);
      return top;
    };
    const full = peak(60);
    const tap = peak(2);
    expect(full).toBeGreaterThan(1.6);
    expect(full).toBeLessThan(2.2);
    expect(tap).toBeLessThan(full - 0.5);
  });

  it("Ctrl dives forward faster than running, then recovers", () => {
    const g = racingGame();
    stepGame(g, DT, { ...idle, dive: true });
    expect(g.player.anim).toBe("dive");
    expect(g.player.vz).toBeGreaterThan(TUNING.RUN);
    run(g, 2, idle);
    expect(g.player.anim).toBe("idle");
    expect(g.player.z).toBeGreaterThan(3);
  });
});

describe("arena", () => {
  it("walks up the first ramp onto the upper deck", () => {
    const g = racingGame();
    run(g, 3, { ...idle, fwd: 1, run: true });
    expect(g.player.z).toBeGreaterThan(14);
    expect(g.player.y).toBeCloseTo(2, 1);
    expect(g.player.checkpoint).toBe(1);
  });

  it("falling off the arena returns the player to the last checkpoint", () => {
    const g = racingGame();
    g.player.x = 30;
    g.player.grounded = false;
    run(g, 3, idle);
    expect(g.player.falls).toBe(1);
    expect(g.player.x).toBeCloseTo(0, 1);
    expect(g.player.grounded).toBe(true);
  });

  it("a falling tile drops after being stood on", () => {
    const g = racingGame();
    const index = g.level.solids.findIndex((s) => s.id === "tile-0-1");
    const tile = g.level.solids[index]!;
    Object.assign(g.player, { x: tile.x, y: 2, z: tile.z, grounded: true, ground: index });
    run(g, 0.3, idle);
    expect(tile.fallState).toBe("shaking");
    expect(g.player.y).toBeCloseTo(2, 2);
    run(g, 1.2, idle);
    expect(tile.y).toBeLessThan(tile.by - 1);
  });

  it("a spinning bar knocks the player away", () => {
    const g = racingGame();
    const sweeper = g.level.sweepers[0]!;
    const index = g.level.solids.findIndex((s) => s.id === "spin-deck");
    Object.assign(g.player, { x: sweeper.x + 2, y: 2, z: sweeper.z, grounded: true, ground: index });
    sweeper.angle = 0;
    stepGame(g, DT, idle);
    expect(g.player.anim).toBe("stumble");
    expect(Math.hypot(g.player.vx, g.player.vz)).toBeGreaterThan(5);
  });

  it("crossing the finish line ends the race with the race time", () => {
    const g = racingGame();
    const index = g.level.solids.findIndex((s) => s.id === "final-deck");
    Object.assign(g.player, { x: 5, y: 5, z: g.level.finishZ - 1, grounded: true, ground: index, checkpoint: 4 });
    run(g, 1, { ...idle, fwd: 1 });
    expect(g.phase).toBe("finished");
    const finish = g.events.find((e) => e.type === "finish");
    expect(finish && finish.type === "finish" ? finish.time : 0).toBeGreaterThan(0);
  });
});

describe("camera", () => {
  it("pulls in instead of going through the floor or a block", () => {
    const g = createGame();
    // Straight down from above the start platform: the floor is 1.5 below.
    expect(cameraDistance(g.level.solids, 0, 1.5, 0, 0, -1, 0, 6)).toBeLessThan(1.6);
    // Open sky behind the start platform: full distance.
    expect(cameraDistance(g.level.solids, 0, 1.5, 0, 0, 0.3, -0.95, 6)).toBe(6);
  });
});
