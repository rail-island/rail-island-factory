// The paints of the preserved 12.10 and the small parts its engine (atBbo214Engine.ts) and
// tender (atBbo214Tender.ts) share: rivet lines, painted numbers, the draw gear.
//
// Lengths are metres along the vehicle from its front buffer heads (`Steam.X` maps them), y up
// from the rail top, z across (+z the right side).

import { ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { BUFFER_Y, BUFFER_Z, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { pipe, sidePlate, turned } from "./deSteam01Parts.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

export const BBO214_NUMBER = "12.10";

/** Black all over with worn bare steel at the rails and the motion's pins; the rods red. */
export const PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#2a2c31", 0.5),
  black: mat("#1e1f23", 0.7),
  // the large flat sheets, greyer in the light
  sheet: mat("#30333a", 0.48),
  dark: mat("#0e0f11", 0.95),
  smokebox: mat("#292b30", 0.65),
  door: mat("#34373d", 0.5),
  roof: mat("#2d2f34", 0.75),
  seam: mat("#3c3f46", 0.55),
  edge: mat("#50545b", 0.5),
  rivet: mat("#7a7e86", 0.5),
  wheel: mat("#24262a", 0.6),
  tyre: { color: "#7e8081", metallic: 0.3, roughness: 0.5 },
  tread: { color: "#6b6c6c", metallic: 0.4, roughness: 0.5 },
  frame: mat("#17181b", 0.85),
  red: mat("#b0322a", 0.55),
  beam: mat("#26282c", 0.6),
  rod: { color: "#a9a8a2", metallic: 0.3, roughness: 0.45 },
  steel: { color: "#83847f", metallic: 0.35, roughness: 0.5 },
  rail: { color: "#a6a8aa", metallic: 0.35, roughness: 0.4 },
  bufferHead: { color: "#3a3c42", metallic: 0.25, roughness: 0.6 },
  plate: mat("#1a1b1d", 0.6),
  plateText: mat("#ece9df", 0.5),
  yellow: mat("#dcb21e", 0.6),
  coal: { color: "#26272a", metallic: 0.1, roughness: 0.75 },
  coalLump: { color: "#3f4146", metallic: 0.2, roughness: 0.45 },
};

/** Rivet heads as small diamonds along the line a..b on a flat face with outward normal n, about `pitch` apart, 4 mm proud. */
export function rivets(t: Steam, a: readonly [number, number, number], b: readonly [number, number, number], n: Vec3, pitch = 0.11, r = 0.013): void {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const k = Math.max(1, Math.round(L / pitch));
  // two axes in the face
  const u: Vec3 = Math.abs(n[0]) > 0.5 ? [0, 0, 1] : [1, 0, 0];
  const v: Vec3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const pts: Vec3[] = [];
  for (let i = 0; i <= k; i++) {
    const f = i / k;
    const c: Vec3 = [t.X(a[0] + (b[0] - a[0]) * f) + n[0] * 0.004, a[1] + (b[1] - a[1]) * f + n[1] * 0.004, a[2] + (b[2] - a[2]) * f + n[2] * 0.004];
    const q = (p: number, w: number): Vec3 => [c[0] + u[0] * p + v[0] * w, c[1] + u[1] * p + v[1] * w, c[2] + u[2] * p + v[2] * w];
    pts.push(q(r, 0), q(0, r), q(-r, 0), q(r, 0), q(-r, 0), q(0, -r));
  }
  t.m.facets("rivet", pts, n);
}

/** The white number painted on side s: its middle at x, its foot at y, on the face at z. */
export function sideNumber(t: Steam, s: number, x: number, y: number, z: number, h: number): void {
  const w = h * 0.5, gap = h * 0.17;
  const u0 = t.X(x) + ((s > 0 ? -1 : 1) * strokeWidth(BBO214_NUMBER, w, gap)) / 2;
  t.m.scope("number", () => t.m.facets("plateText", strokeText(BBO214_NUMBER, u0, y, h, w, gap, s < 0, h * 0.17).map(([u, v]): Vec3 => [u, v, s * (z + 0.005)]), [0, 0, s]));
}

/** The same across the smokebox door, on its flat middle at x. */
export function doorNumber(t: Steam, x: number, y: number, h: number): void {
  const w = h * 0.5, gap = h * 0.17;
  t.m.scope("number", () => t.m.facets("plateText", strokeText(BBO214_NUMBER, strokeWidth(BBO214_NUMBER, w, gap) / 2, y, h, w, gap, true, h * 0.17).map(([u, v]): Vec3 => [t.X(x) + 0.004, v, u]), [1, 0, 0]));
}

/** A flat (x, y) plate on side s from z = a out to z = b, any simple outline given as convex pieces. */
export function sidePlates(t: Steam, material: string, s: number, pieces: readonly Pt[][], a: number, b: number): void {
  for (const p of pieces) sidePlate(t, material, s, p, a, b);
}

/**
 * An outer end: the narrow deep beam plate, the buffers on their long tapered sleeves with heads
 * 0.44 m across, screw coupling, hoses and the guard irons. The heads stand at `head`, the beam
 * `len` behind them; e = +1 the engine's front, -1 the tender's rear.
 */
export function drawGear(t: Steam, e: number, head: number, len: number, half: number): void {
  const m = t.m;
  const at = (k: number): number => head + e * k;
  m.scope("buffer beam", () => {
    t.box("beam", at(len), at(len + 0.1), 0.56, 1.265, -half, half);
    t.box("edge", at(len - 0.025), at(len + 0.09), 1.24, 1.27, -half - 0.01, half + 0.01);
    for (const z of [-half + 0.05, half - 0.05]) rivets(t, [at(len), 0.62, z], [at(len), 1.18, z], [e, 0, 0], 0.14);
    rivets(t, [at(len), 0.61, -half + 0.2], [at(len), 0.61, half - 0.2], [e, 0, 0], 0.2);
  });
  m.scope("buffers", () => {
    for (const z of [-BUFFER_Z, BUFFER_Z]) {
      t.box("black", at(len - 0.04), at(len + 0.01), BUFFER_Y - 0.17, BUFFER_Y + 0.15, z - 0.17, z + 0.17);
      turned(t, "paint", [[at(0.2), 0.1], [at(0.24), 0.125], [at(len - 0.04), 0.145]], z, BUFFER_Y, 10, [true, false]);
      turned(t, "steel", [[at(0.05), 0.07], [at(0.21), 0.07]], z, BUFFER_Y, 8, [false, false]);
      turned(t, "bufferHead", [[at(0), 0.2], [at(0.015), 0.222], [at(0.055), 0.218]], z, BUFFER_Y, 16);
    }
  });
  m.scope("coupling", () => {
    t.box("black", at(len - 0.035), at(len + 0.01), BUFFER_Y - 0.15, BUFFER_Y + 0.13, -0.16, 0.16);
    t.box("seam", at(len - 0.3), at(len), BUFFER_Y - 0.06, BUFFER_Y + 0.05, -0.035, 0.035);
    t.box("seam", at(len - 0.32), at(len - 0.24), BUFFER_Y - 0.02, BUFFER_Y + 0.13, -0.035, 0.035);
    for (const z of [-0.075, 0.075]) pipe(t, "seam", [[at(len - 0.24), BUFFER_Y, z], [at(len - 0.2), 0.7, z * 0.8]], 0.022, 4);
    pipe(t, "edge", [[at(len - 0.2), 0.7, -0.12], [at(len - 0.2), 0.7, 0.12]], 0.035, 6);
    for (const z of [-0.05, 0.05]) pipe(t, "seam", [[at(len - 0.2), 0.7, z], [at(len - 0.17), 0.4, z]], 0.02, 4);
  });
  m.scope("hoses", () => {
    for (const z of [-0.42, 0.42]) {
      t.box("black", at(len - 0.08), at(len), 1.1, 1.2, z - 0.04, z + 0.04);
      pipe(t, "black", [[at(len - 0.06), 1.14, z], [at(len - 0.16), 0.9, z], [at(len - 0.14), 0.62, z * 0.97], [at(len + 0.01), 0.55, z * 0.9]], 0.032, 5);
    }
    // the shunters' grips under the buffers
    for (const s of [-1, 1]) pipe(t, "edge", [[at(len + 0.02), 0.84, s * (half - 0.02)], [at(len - 0.12), 0.8, s * (half - 0.04)], [at(len - 0.12), 0.8, s * 0.6], [at(len + 0.02), 0.84, s * 0.56]], 0.016, 4);
  });
  m.scope("guard irons", () => {
    for (const s of [-1, 1]) sidePlates(t, "black", s, [
      [[at(len + 0.08), 0.95], [at(len + 0.34), 0.95], [at(len + 0.3), 0.45], [at(len + 0.12), 0.45]],
      [[at(len + 0.12), 0.45], [at(len + 0.3), 0.45], [at(len + 0.27), 0.12], [at(len + 0.15), 0.12]],
    ], 0.66, 0.76);
  });
}

/** A round lamp under its long hood, the lens at x facing end e, on a post from `foot`. */
export function hoodedLamp(t: Steam, e: number, x: number, y: number, z: number, foot: number): void {
  const m = t.m;
  m.scope("lamp", () => {
    turned(t, "black", [[x, 0.155], [x + e * 0.19, 0.155], [x + e * 0.24, 0.1]], z, y, 12, [false, true]);
    turned(t, "seam", [[x, 0.155], [x - e * 0.002, 0.118]], z, y, 12, [false, false]);
    const lens = ngon(12, 0.12, Math.PI / 12, z, y);
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < 12; k++) for (const p of [lens[0]!, lens[k]!, lens[k + 1]!]) pts.push([t.X(x) + e * 0.003, p[1], p[0]]);
    m.facets("lampHead", pts, [e, 0, 0]);
    // the hood: a half round sheet reaching 0.16 m ahead of the lens
    const R = 0.178, n = 6;
    const P = (k: number, r: number, d: number): Vec3 => { const a = -0.25 + ((Math.PI + 0.5) * k) / n; return [t.X(x + e * d), y + r * Math.sin(a), z + r * Math.cos(a)]; };
    for (let k = 0; k < n; k++) {
      const a = -0.25 + ((Math.PI + 0.5) * (k + 0.5)) / n;
      const quad = (r: number, sign: number, material: string): void => m.facets(material, [P(k, r, -0.16), P(k + 1, r, -0.16), P(k + 1, r, 0.2), P(k, r, -0.16), P(k + 1, r, 0.2), P(k, r, 0.2)], [0, sign * Math.sin(a), sign * Math.cos(a)]);
      quad(R, 1, "black");
      quad(R - 0.012, -1, "dark");
      m.facets("edge", [P(k, R, -0.16), P(k + 1, R, -0.16), P(k + 1, R - 0.012, -0.16), P(k, R, -0.16), P(k + 1, R - 0.012, -0.16), P(k, R - 0.012, -0.16)], [e, 0, 0]);
    }
    t.box("black", x + e * 0.03, x + e * 0.17, foot, y - 0.13, z - 0.08, z + 0.08);
  });
}

/** The close coupling between engine and tender, meeting the other half at `head`. */
export function innerDrawGear(t: Steam, e: number, head: number): void {
  t.m.scope("drawbar", () => {
    const at = (k: number): number => head + e * k;
    t.box("frame", at(0.22), at(0.4), 0.7, 1.22, -0.95, 0.95);
    for (const z of [-0.42, 0.42]) turned(t, "steel", [[at(0), 0.12], [at(0.05), 0.13], [at(0.06), 0.08], [at(0.22), 0.08]], z, 1.02, 8, [true, false]);
    t.box("steel", at(0.004), at(0.22), 0.88, 0.98, -0.1, 0.1);
  });
}
