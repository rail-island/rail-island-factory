// The parts the DRG 01's engine (deSteam01.ts) and tender (deSteam01Tender.ts) share: the
// paints of 01 118 as it runs from Koenigstein, turned bodies, bent pipes, the round electric
// lamps, the brass-figured number plates and the draw gear of the two buffer beams.
//
// Lengths are metres along the vehicle from its front buffer heads (`Steam.X` maps them), y up
// from the rail top, z across (+z the right side).

import { ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { BUFFER_Y, BUFFER_Z, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

export const DRG01_NUMBER = "01 118";

/** Black upper works, everything below the running board red: frames, wheels with their tyres, the rods' flutes. */
export const PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#2a2b2e", 0.5),
  black: mat("#1d1e20", 0.7),
  // the large flat sheets (deflectors, cylinder casings), a shade greyer in the light
  sheet: mat("#303236", 0.45),
  dark: mat("#0f1012", 0.95),
  smokebox: mat("#222327", 0.75),
  door: mat("#303136", 0.55),
  roof: mat("#2c2d30", 0.8),
  seam: mat("#3b3d42", 0.55),
  edge: mat("#4a4d52", 0.5),
  wheel: mat("#b41b20", 0.55),
  tyre: mat("#b41b20", 0.55),
  tread: { color: "#4b4a48", metallic: 0.4, roughness: 0.5 },
  // the frames behind the spokes: red in their own shadow
  frame: mat("#4d1417", 0.8),
  red: mat("#b41b20", 0.6),
  redLit: mat("#c63a34", 0.5),
  beam: mat("#b41b20", 0.6),
  rod: { color: "#7d7769", metallic: 0.35, roughness: 0.45 },
  steel: { color: "#5c5a55", metallic: 0.35, roughness: 0.5 },
  hub: { color: "#5d574c", metallic: 0.3, roughness: 0.6 },
  rail: { color: "#6b6e73", metallic: 0.3, roughness: 0.45 },
  bufferHead: { color: "#33353a", metallic: 0.25, roughness: 0.6 },
  plate: mat("#141416", 0.5),
  plateText: { color: "#dba53c", metallic: 0.35, roughness: 0.4 },
  brass: { color: "#a98a4a", metallic: 0.4, roughness: 0.4 },
  lampRim: mat("#e9dfc4", 0.5),
  yellow: mat("#e3c22e", 0.6),
  board: mat("#40352f", 0.85),
  coal: { color: "#2b2c2f", metallic: 0.1, roughness: 0.7 },
  coalLump: { color: "#46484d", metallic: 0.2, roughness: 0.45 },
};

/** A body turned about the line (z, y) along x through the stations [x, radius]; `caps` closes its first and last ring. */
export function turned(t: Steam, material: string, stations: ReadonlyArray<readonly [number, number]>, z: number, y: number, n: number, caps: [boolean, boolean] = [true, true]): void {
  const ring = (r: number): Ring => ngon(n, r, Math.PI / n, z, y);
  for (let i = 0; i + 1 < stations.length; i++) {
    const [xa, ra] = stations[i]!, [xb, rb] = stations[i + 1]!;
    if (Math.abs(xb - xa) < 1e-6) { annulus(t, material, xa, z, y, ra, rb, n, i === 0 || stations[i - 1]![0] > xa ? 1 : -1); continue; }
    t.m.sweep(material, "x", ring(ra), t.X(xa), ring(rb), t.X(xb), false);
  }
  const first = stations[0]!, last = stations[stations.length - 1]!;
  const e = Math.sign(last[0] - first[0]);
  if (caps[0]) disc(t, material, first[0], z, y, first[1], n, e);
  if (caps[1]) disc(t, material, last[0], z, y, last[1], n, -e);
}

/** A flat disc at x facing end e (+1 forward). */
export function disc(t: Steam, material: string, x: number, z: number, y: number, r: number, n: number, e: number): void {
  const ring = ngon(n, r, Math.PI / n, z, y);
  const pts: Vec3[] = [];
  for (let k = 1; k + 1 < n; k++) for (const p of [ring[0]!, ring[k]!, ring[k + 1]!]) pts.push([t.X(x), p[1], p[0]]);
  t.m.facets(material, pts, [e, 0, 0]);
}

/** A flat ring at x between two radii, facing end e. */
export function annulus(t: Steam, material: string, x: number, z: number, y: number, ra: number, rb: number, n: number, e: number): void {
  const a = ngon(n, ra, Math.PI / n, z, y), b = ngon(n, rb, Math.PI / n, z, y);
  const pts: Vec3[] = [];
  const P = (p: readonly number[]): Vec3 => [t.X(x), p[1]!, p[0]!];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    pts.push(P(a[k]!), P(a[j]!), P(b[j]!), P(a[k]!), P(b[j]!), P(b[k]!));
  }
  t.m.facets(material, pts, [e, 0, 0]);
}

/** A pipe through the points (source x, y, z); a thin one is three-sided and left open at its ends. */
export function pipe(t: Steam, material: string, pts: ReadonlyArray<readonly [number, number, number]>, r: number, n = 6): void {
  const P = (p: readonly [number, number, number]): Vec3 => [t.X(p[0]), p[1], p[2]];
  for (let i = 0; i + 1 < pts.length; i++) t.m.rod(material, P(pts[i]!), P(pts[i + 1]!), r, r < 0.019 ? 3 : n, r > 0.03 && (i === 0 || i + 2 === pts.length));
}

/** A convex (x, y) plate on side s from z = a out to z = b. */
export function sidePlate(t: Steam, material: string, s: number, outline: readonly Pt[], a: number, b: number): void {
  t.m.slab(material, outline.map(([x, y]): Vec3 => [t.X(x), y, s * b]), [0, 0, -s * (b - a)]);
}

/** A flat (x, y) field on side s, facing out, at z. */
export function sideField(t: Steam, material: string, s: number, outline: readonly Pt[], z: number): void {
  const P = (p: Pt): Vec3 => [t.X(p[0]), p[1], s * z];
  const pts: Vec3[] = [];
  for (let k = 1; k + 1 < outline.length; k++) pts.push(P(outline[0]!), P(outline[k]!), P(outline[k + 1]!));
  t.m.facets(material, pts, [0, 0, s]);
}

/**
 * The back of a wheel's tyre on side s, which the wheels leave out (outerFacesOnly): a still ring
 * just inside it, of `n` facets over the whole circle or over `arc` radians about its foot.
 */
export function tyreBack(t: Steam, s: number, x: number, r: number, n: number, arc = 2 * Math.PI): void {
  const P = (k: number, q: number): Vec3 => { const a = -Math.PI / 2 + arc * (k / n - 0.5); return [t.X(x) + q * Math.cos(a), r + q * Math.sin(a), s * 0.678]; };
  const pts: Vec3[] = [];
  for (let k = 0; k < n; k++) pts.push(P(k, r - 0.008), P(k + 1, r - 0.008), P(k + 1, r - 0.07), P(k, r - 0.008), P(k + 1, r - 0.07), P(k, r - 0.07));
  t.m.facets("tread", pts, [0, 0, -s]);
}

/** A round electric lamp, its cream-rimmed lens at x facing end e, its body `len` deep behind, on a foot down to `foot`. */
export function roundLamp(t: Steam, e: number, x: number, y: number, z: number, foot: number, len = 0.2): void {
  t.m.scope("lamp", () => {
    const back = x + e * len;
    turned(t, "black", [[x, 0.145], [back - e * 0.03, 0.145], [back, 0.1]], z, y, 12, [false, true]);
    annulus(t, "lampRim", x, z, y, 0.145, 0.106, 12, e);
    disc(t, "lampHead", x, z, y, 0.106, 12, e);
    // the handle on the vent, and the foot
    t.box("black", x + e * 0.06, back - e * 0.05, y + 0.12, y + 0.185, z - 0.05, z + 0.05);
    t.box("black", x + e * 0.07, back - e * 0.04, foot, y - 0.11, z - 0.055, z + 0.055);
  });
}

/** The black number plate with brass figures across an end: its face at x looking along e, the figures' foot at y. */
export function endNumber(t: Steam, e: number, x: number, y: number, h = 0.125, depth = 0.03): void {
  const w = h * 0.6, gap = h * 0.24;
  const width = strokeWidth(DRG01_NUMBER, w, gap);
  t.m.scope("number plate", () => {
    t.box("plate", x, x + e * depth, y - 0.045, y + h + 0.045, -width / 2 - 0.045, width / 2 + 0.045);
    t.m.facets("plateText", strokeText(DRG01_NUMBER, e > 0 ? width / 2 : -width / 2, y, h, w, gap, e > 0, h * 0.18).map(([u, v]): Vec3 => [t.X(x) + e * 0.004, v, u]), [e, 0, 0]);
  });
}

/** The number on side s: a black plate on the face at z, centred at x. */
export function sideNumber(t: Steam, s: number, x: number, y: number, z: number, h = 0.13): void {
  const w = h * 0.6, gap = h * 0.24;
  const width = strokeWidth(DRG01_NUMBER, w, gap);
  t.m.scope("number plate", () => {
    t.sideBox("plate", s, x - width / 2 - 0.045, x + width / 2 + 0.045, y - 0.045, y + h + 0.045, z - 0.004, z + 0.014);
    const u0 = t.X(x) + (s > 0 ? -width / 2 : width / 2);
    t.m.facets("plateText", strokeText(DRG01_NUMBER, u0, y, h, w, gap, s < 0, h * 0.18).map(([u, v]): Vec3 => [u, v, s * (z + 0.018)]), [0, 0, s]);
  });
}

/** Half the buffer beam: 2.28 m across, well inside the deflectors and the tender's tank (01 118 head-on, from the buffers' 1.75 m). */
export const BEAM_HALF = 1.14;
const BEAM_Y = [0.9, 1.31] as const;

/**
 * An outer end: the red beam, the round buffers in red casings, the screw coupling, the brake
 * hoses in pairs with their red cocks, the steam heating pipe and the rail guards. The buffer
 * heads stand at `head`, the beam's face `len` behind them.
 */
export function drawGear(t: Steam, e: number, head: number, len = 0.65): void {
  const m = t.m;
  const at = (k: number): number => head + e * k;
  const face = at(len);
  m.scope("buffer beam", () => {
    t.box("beam", face, at(len + 0.14), BEAM_Y[0], BEAM_Y[1], -BEAM_HALF, BEAM_HALF);
    // the beam's top flange
    t.box("beam", at(len - 0.03), at(len + 0.1), BEAM_Y[1] - 0.045, BEAM_Y[1] + 0.012, -BEAM_HALF - 0.01, BEAM_HALF + 0.01);
  });
  m.scope("buffers", () => {
    for (const z of [-BUFFER_Z, BUFFER_Z]) {
      t.box("red", at(len - 0.03), at(len + 0.02), BUFFER_Y - 0.17, BUFFER_Y + 0.17, z - 0.19, z + 0.19);
      turned(t, "red", [[at(0.3), 0.125], [at(len - 0.05), 0.14]], z, BUFFER_Y, 12, [true, false]);
      turned(t, "black", [[at(0.05), 0.085], [at(0.31), 0.085]], z, BUFFER_Y, 8, [false, false]);
      turned(t, "bufferHead", [[at(0), 0.2], [at(0.02), 0.228], [at(0.06), 0.225]], z, BUFFER_Y, 16);
    }
  });
  m.scope("coupling", () => {
    t.box("red", at(len - 0.035), at(len + 0.02), BUFFER_Y - 0.13, BUFFER_Y + 0.13, -0.15, 0.15);
    t.box("black", at(len - 0.3), at(len), BUFFER_Y - 0.06, BUFFER_Y + 0.05, -0.035, 0.035);
    t.box("black", at(len - 0.32), at(len - 0.25), BUFFER_Y - 0.02, BUFFER_Y + 0.12, -0.035, 0.035);
    for (const z of [-0.075, 0.075]) pipe(t, "black", [[at(len - 0.24), BUFFER_Y, z], [at(len - 0.2), 0.72, z * 0.8]], 0.022, 4);
    pipe(t, "black", [[at(len - 0.2), 0.72, -0.11], [at(len - 0.2), 0.72, 0.11]], 0.035, 6);
    for (const z of [-0.05, 0.05]) pipe(t, "black", [[at(len - 0.2), 0.72, z], [at(len - 0.17), 0.42, z]], 0.02, 4);
  });
  m.scope("hoses", () => {
    // a pair each side of the hook, the inner ones shorter
    for (const z of [-0.6, -0.42, 0.42, 0.6]) {
      t.box("red", at(len - 0.08), at(len), 1.08, 1.17, z - 0.04, z + 0.04);
      pipe(t, "black", [[at(len - 0.06), 1.1, z], [at(len - 0.13), 0.86, z], [at(len - 0.08), 0.62, z * 0.97], [at(len + 0.02), 0.55, z * 0.92]], 0.03, 5);
    }
    // the steam heating pipe under the beam, hanging to one side
    pipe(t, "steel", [[at(len + 0.02), 0.92, 0.22 * e], [at(len - 0.05), 0.6, 0.24 * e], [at(len - 0.02), 0.4, 0.42 * e], [at(len + 0.02), 0.34, 0.66 * e]], 0.05, 6);
  });
  m.scope("shunter's rails", () => {
    for (const s of [-1, 1]) pipe(t, "red", [[at(len + 0.02), 0.92, s * 0.98], [at(len - 0.1), 0.8, s * 0.94], [at(len - 0.1), 0.8, s * 0.36], [at(len + 0.02), 0.92, s * 0.32]], 0.017, 4);
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      sidePlate(t, "red", s, [[at(len + 0.08), 0.92], [at(len + 0.3), 0.92], [at(len + 0.24), 0.5], [at(len + 0.12), 0.5]], 0.7, 0.78);
      sidePlate(t, "red", s, [[at(len + 0.12), 0.5], [at(len + 0.24), 0.5], [at(len + 0.2), 0.13], [at(len + 0.12), 0.13]], 0.71, 0.77);
    }
  });
}

/** The close coupling between engine and tender: the drag beam, two inner buffers and the drawbar, meeting the other half at `head`. */
export function innerDrawGear(t: Steam, e: number, head: number): void {
  t.m.scope("drawbar", () => {
    const at = (k: number): number => head + e * k;
    t.box("frame", at(0.3), at(0.44), 0.82, 1.24, -0.95, 0.95);
    for (const z of [-0.42, 0.42]) turned(t, "steel", [[at(0), 0.12], [at(0.05), 0.13], [at(0.06), 0.08], [at(0.3), 0.08]], z, 1.02, 8, [true, false]);
    t.box("steel", at(0.004), at(0.3), 0.9, 1.0, -0.1, 0.1);
  });
}
