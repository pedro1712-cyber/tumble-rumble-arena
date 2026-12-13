import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

import type { Tone } from "../sim/level";

export const TONES: Record<Tone, string> = {
  pink: "#ff7eb6",
  lilac: "#b08cff",
  mint: "#4fdcbb",
  sun: "#ffc93c",
  sky: "#5cc3ff",
  coral: "#ff7a4d",
  cream: "#fff1dc",
  red: "#f0303f",
};

export const SKY_TOP = "#86b4ff";
export const SKY_MID = "#d6b5ff";
export const SKY_BOTTOM = "#ffc6e2";
export const FOG = "#f1c3ea";

/** Soft tile pattern, multiplied by each platform's colour. */
export function makeTileTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#e9e4ee";
    g.fillRect(0, 0, 64, 64);
    g.fillRect(64, 64, 64, 64);
    g.strokeStyle = "rgba(90,60,120,0.18)";
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 125, 125);
    g.fillStyle = "rgba(255,255,255,0.9)";
    for (const [x, y] of [[32, 32], [96, 96]] as const) {
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function repeated(base: Texture, u: number, v: number): Texture {
  const t = base.clone();
  t.repeat.set(u, v);
  t.needsUpdate = true;
  return t;
}

export function makeSkyTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, SKY_TOP);
    grad.addColorStop(0.55, SKY_MID);
    grad.addColorStop(1, SKY_BOTTOM);
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function makeCheckerTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 32;
  const g = c.getContext("2d");
  if (g) {
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 16; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? "#ffffff" : "#2a1a3a";
        g.fillRect(x * 16, y * 16, 16, 16);
      }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
