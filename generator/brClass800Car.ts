// The Class 800's cars behind the nose (brClass800Nose.ts): the cab door between its long handrail
// recesses, the silver door frames, both liveries' lines and bands, the grey underframe covers, the
// louvred roof covers and the pantograph well, the bogies. See docs/models/uk-trains.md.
//
// Measured with the nose's cameras (assets/br-class-800/SOURCES.md): the doors and the windows on 800 108
// at Edinburgh, 800 106 at Hornsey, 800 003 at Kentish Town and 800 022 at Bath Spa; the bogie on the
// close-up of 800 004's; the roof on 800 003's at Taunton. Body d runs from the body's front end: a
// driving car's 3.4 m behind its tip (`tip`), an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator } from "./czElectricKit.ts";
import { BODY, type C800Paint, CAP_AT_JOIN, CROWN_RISE, JOIN, ORANGE_AT_JOIN, SWEEP_AT_JOIN } from "./brClass800Nose.ts";

type At = (d: number) => number;
interface Car { end: boolean; length: number; trucks: readonly number[] }

/** d behind the tip as the body's d. */
export const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// the section and paint laid on it

/** The roof's arc, k steps up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The underframe covers' foot and half width there. */
const FOOT: Pt = [0.45, 1.13];
const SIDE: readonly Pt[] = [FOOT, [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...Array.from({ length: BODY.arc }, (_, k): Pt => arcAt(k + 1))];

/** The outward normal [y, z] of the section's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  if (i === SIDE.length - 1) return [1, 0];
  const a = facing(Math.max(0, i - 1)), b = facing(i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** How much of its full height over the shoulder the roof has at d: a driving car's crown still rises behind the nose. */
const rise = (d: number, end: boolean): number => (end ? (edgeAt(CROWN_RISE, d) - BODY.S) / (BODY.C - BODY.S) : 1);
/** The polygon's part on one side of a line across it, `up` the side kept. */
const clip = (p: readonly Pt[], ax: 0 | 1, lim: number, up: 1 | -1): Pt[] => {
  const o: 0 | 1 = ax === 0 ? 1 : 0, q: Pt[] = [];
  for (let k = 0; k < p.length; k++) {
    const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[ax] - lim) * up, g = (b[ax] - lim) * up;
    if (f >= -1e-9) q.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) { const v = a[o] + ((b[o] - a[o]) * f) / (f - g); q.push(ax === 0 ? [lim, v] : [v, lim]); }
  }
  return q;
};
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the section folds; y runs up the side and on over the roof to the crown. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, end = false): void {
  const over = end && Math.max(...poly.map((q) => q[1])) > BODY.S, from = Math.min(...poly.map((q) => q[0])), to = Math.max(...poly.map((q) => q[0]));
  const cuts = over ? CROWN_RISE.map((q) => q[0]).filter((d) => d > from + 1e-6 && d < to - 1e-6) : [], edges = [from, ...cuts, to];
  for (let c = 0; c + 1 < edges.length; c++) {
    const piece = cuts.length ? clip(clip(poly, 0, edges[c]!, 1), 0, edges[c + 1]!, -1) : [...poly];
    for (let i = 0; i + 1 < SIDE.length; i++) {
      const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, p = clip(clip(piece, 1, y0, 1), 1, y1, -1);
      if (p.length < 3) continue;
      const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
      const at = (q: Pt): Vec3 => {
        const k = (q[1] - y0) / (y1 - y0), h = q[1] > BODY.S ? BODY.S + (q[1] - BODY.S) * rise(q[0], end) : q[1];
        return [X(q[0]), h + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
      };
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
      if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
    }
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with its corners cut. */
const plaque = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => [[d0 + r, y0], [d1 - r, y0], [d1, y0 + r], [d1, y1 - r], [d1 - r, y1], [d0 + r, y1], [d0, y1 - r], [d0, y0 + r]];
/** The outline of a plaque, w wide. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], w: number, proud = 0.004): void {
  const d = p.map((q) => q[0]), y = p.map((q) => q[1]), c: Pt = [(Math.min(...d) + Math.max(...d)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
  const hd = Math.max(...d) - c[0], hy = Math.max(...y) - c[1], inner = p.map((q): Pt => [c[0] + ((q[0] - c[0]) * (hd - w)) / hd, c[1] + ((q[1] - c[1]) * (hy - w)) / hy]);
  p.forEach((a, k) => { const j = (k + 1) % p.length; paint(m, X, s, mat, [a, p[j]!, inner[j]!, inner[k]!], proud); });
}
/** Between two lines [d, y] over the same d's. */
const strips = (m: MeshBuilder, X: At, s: number, mat: string, hi: readonly Pt[], lo: readonly Pt[], proud: number, end = false): void => {
  const ds = [...new Set([...hi, ...lo].map((q) => q[0]))].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ds.length; i++) { const a = ds[i]!, b = ds[i + 1]!; paint(m, X, s, mat, [[a, edgeAt(lo, a)], [b, edgeAt(lo, b)], [b, edgeAt(hi, b)], [a, edgeAt(hi, a)]], proud, end); }
};

// ---------------------------------------------------------------------------
// layout (body d)

const row = (d0: number, n: number, pitch: number, w: number): Pt[] => Array.from({ length: n }, (_, k): Pt => [d0 + k * pitch, d0 + k * pitch + w]);
/** An intermediate car's body between its end walls. */
export const MID_BODY = 26.0 - 0.5;
/** The passenger doors [d0, d1, the way they slide]: a driving car's behind the crew's and near its inner end, an intermediate car's near both ends. */
export const END_DOORS: ReadonlyArray<readonly [number, number, number]> = [[tip(6.46), tip(7.28), 1], [tip(22.14), tip(22.96), -1]];
export const MID_DOORS: ReadonlyArray<readonly [number, number, number]> = [[1.8, 2.62, 1], [MID_BODY - 2.62, MID_BODY - 1.8, -1]];
export const DOOR_Y: Pt = [1.12, 2.95];
/** The windows: six on a driving car, 2.07 m apart; nine on an intermediate one, 1.98 m apart. */
export const END_WINDOWS = row(tip(8.85), 6, 2.07, 1.46);
export const MID_WINDOWS = row((MID_BODY - (8 * 1.98 + 1.44)) / 2, 9, 1.98, 1.44);
export const WINDOW_Y: Pt = [2.03, 2.7];
/** The crew's door. */
export const CAB_DOOR = { d: [tip(3.77), tip(4.24)], y: [1.19, 2.95] } as const;
/** The Azuma's window band. */
const BAND_Y: Pt = [1.935, 2.76];
const ORANGE = 3.13;
/** The paint on a driving car starts this far ahead of the joint, over the nose's own edge. */
const LAP = -0.008;
/** Over the cantrail the body's paint ends and the roof's begins. */
const ROOF_EDGE = 3.4;

// ---------------------------------------------------------------------------
// the sides

/** A door's silver frame round its outline, the step, the gutter over it. */
function doorFrame(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number, w: number): void {
  outline(m, X, s, "doorFrame", plaque(d0 - w, d1 + w, y0 - w, y1 + w, 0.075), w, 0.007);
  paint(m, X, s, "slot", rect(d0 - 0.16, d1 + 0.16, 3.03, 3.046), 0.007);
}

/** The crew's door: the leaf with its window and two recessed handles, the frame, the long handrail recess at each side. */
function crewDoor(m: MeshBuilder, X: At, s: number): void {
  const [d0, d1] = CAB_DOOR.d, [y0, y1] = CAB_DOOR.y, c = (d0 + d1) / 2;
  m.scope("crew door", () => {
    doorFrame(m, X, s, d0, d1, y0, y1, 0.05);
    outline(m, X, s, "slot", plaque(d0, d1, y0, y1, 0.09), 0.014, 0.0065);
    outline(m, X, s, "rubber", plaque(c - 0.165, c + 0.165, 2.15, 2.84, 0.06), 0.02, 0.0075);
    paint(m, X, s, "cabPane", plaque(c - 0.145, c + 0.145, 2.17, 2.82, 0.045), 0.0065);
    for (const y of [1.74, 1.31]) {
      paint(m, X, s, "doorFrame", rect(c - 0.13, c + 0.13, y, y + 0.19), 0.0065);
      paint(m, X, s, "slot", rect(c - 0.02, c + 0.05, y + 0.06, y + 0.14), 0.0095);
      paint(m, X, s, "steel", rect(c - 0.09, c + 0.03, y + 0.09, y + 0.11), 0.0125);
    }
    for (const h of [d0 - 0.1, d1 + 0.1]) {
      paint(m, X, s, "doorFrame", rect(h - 0.05, h + 0.05, 1.29, 2.46), 0.0065);
      paint(m, X, s, "slot", rect(h - 0.026, h + 0.026, 1.33, 2.42), 0.0095);
      m.rod("steel", [X(h), 1.34, s * (edgeAt(SIDE, 1.34) + 0.016)], [X(h), BODY.Y, s * (edgeAt(SIDE, BODY.Y) + 0.016)], 0.013, 4);
      m.rod("steel", [X(h), BODY.Y, s * (edgeAt(SIDE, BODY.Y) + 0.016)], [X(h), 2.41, s * (edgeAt(SIDE, 2.41) + 0.016)], 0.013, 4);
    }
    for (const [a, y] of [[d1 + 0.18, 2.78], [d1 + 0.22, 1.5]] as const) paint(m, X, s, "yellowLabel", rect(a, a + 0.12, y, y + (y > 2 ? 0.17 : 0.26)), 0.006);
  });
}

/** The Azuma's paint on a side: the sweep on from the nose, the red panel behind the cab, the band between the doors, the grey line. */
function azumaSide(m: MeshBuilder, X: At, s: number, car: Car): void {
  const L = car.length;
  if (car.end) m.scope("sweep", () => {
    const top: readonly Pt[] = [[LAP, SWEEP_AT_JOIN.red[1]], [0.3, 3.0], [0.6, 2.955], [0.9, 2.895], [1.3, 2.845], [1.75, 2.8], [2.4, 2.775], [3.0, BAND_Y[1]]];
    const low: readonly Pt[] = [[LAP, SWEEP_AT_JOIN.red[0]], [0.42, 2.085], [0.82, 2.025], [1.2, 1.98], [1.75, 1.95], [3.0, BAND_Y[0]]];
    // bright to the slanting edge ahead of the door, dark behind it
    const [a, b] = [2.05, 2.5], at = (l: readonly Pt[], from: number, to: number): Pt[] => [[from, edgeAt(l, from)], ...l.filter((q) => q[0] > from && q[0] < to), [to, edgeAt(l, to)]];
    strips(m, X, s, "red", at(top, LAP, a), at(low, LAP, a), 0.004);
    paint(m, X, s, "red", [[a, edgeAt(low, a)], [b, edgeAt(top, b)], [a, edgeAt(top, a)]], 0.004);
    paint(m, X, s, "winBand", [[a, edgeAt(low, a)], [3.0, BAND_Y[0]], [3.0, BAND_Y[1]], [b, edgeAt(top, b)]], 0.004);
    strips(m, X, s, "grey", [[LAP, SWEEP_AT_JOIN.grey[1]], [0.42, 2.02], [0.82, 1.965], [1.2, 1.93], [1.75, 1.91], [3.0, 1.9]], [[LAP, SWEEP_AT_JOIN.grey[0]], [0.42, 1.925], [0.82, 1.9], [1.2, 1.885], [1.75, 1.875], [3.0, 1.87]], 0.004);
    // the dark cap ending over the crown
    const y = (z: number): number => { for (let k = 5; k < SIDE.length; k++) if (SIDE[k]![1] <= z) { const [p, q] = [SIDE[k - 1]!, SIDE[k]!]; return p[0] + ((p[1] - z) / (p[1] - q[1])) * (q[0] - p[0]); } return BODY.C; };
    strips(m, X, s, "capDark", [[LAP, BODY.C], [0.9, BODY.C]], [[LAP, y(CAP_AT_JOIN)], [0.3, y(0.76)], [0.6, y(0.6)], [0.8, y(0.35)], [0.9, BODY.C - 0.002]], 0.004, true);
  });
  const doors = car.end ? END_DOORS : MID_DOORS, a = doors[0]![1] + 0.08, b = doors[1]![0] - 0.08;
  m.scope("window band", () => {
    for (const [d0, d1] of [[a, a + 0.14], [b - 0.14, b]] as const) paint(m, X, s, "red", rect(d0, d1, ...BAND_Y), 0.003);
    paint(m, X, s, "winBand", rect(a + 0.14, b - 0.14, ...BAND_Y), 0.003);
    // the fine lines running out from the doors over the blank panels
    const w = car.end ? END_WINDOWS : MID_WINDOWS, [p, q] = [w[0]![0] - 0.08, w[w.length - 1]![1] + 0.08];
    for (let k = 0; k < 7; k++) { const y = BAND_Y[0] + 0.08 + k * 0.1; paint(m, X, s, "bandLine", rect(a + 0.14, p, y, y + 0.03), 0.005); paint(m, X, s, "bandLine", rect(q, b - 0.14, y, y + 0.03), 0.005); }
    paint(m, X, s, "grey", rect(car.end ? a : 0.05, car.end ? b : doors[0]![0] - 0.08, 1.87, 1.9), 0.004);
    if (!car.end) paint(m, X, s, "grey", rect(a, b, 1.87, 1.9), 0.004);
    paint(m, X, s, "grey", rect(doors[1]![1] + 0.08, L - 0.05, 1.87, 1.9), 0.004);
  });
}

/** A word on the side, centred at d, its foot at y, in letters of their own heights and widths [text, h, w, foot over y]. */
function word(m: MeshBuilder, X: At, s: number, mat: string, d: number, y: number, letters: ReadonlyArray<readonly [string, number, number, number]>, gap: number, stroke: number): void {
  // seen from outside the +Z side reads toward the front, the -Z side to the rear
  const dir = Math.sign(X(0) - X(1)) * s, width = letters.reduce((q, l) => q + l[2] + gap, -gap);
  let u = -width / 2;
  for (const [text, h, w, up] of letters) {
    const t = strokeText(text, u, y + up, h, w, 0, false, stroke).map((q): Pt => [d - dir * q[0], q[1]]);
    for (let i = 0; i < t.length; i += 3) paint(m, X, s, mat, [t[i]!, t[i + 1]!, t[i + 2]!], 0.007);
    u += w + gap;
  }
}

function carSide(m: MeshBuilder, X: At, s: number, car: Car, livery: C800Paint): void {
  const L = car.length, doors = car.end ? END_DOORS : MID_DOORS;
  m.scope("cantrail", () => {
    // the body's paint runs on over the shoulder to the roof's edge, the orange line along it
    paint(m, X, s, "body", rect(car.end ? LAP : 0, L, BODY.S - 0.012, ROOF_EDGE), 0.003, car.end);
    if (car.end) strips(m, X, s, "body", [[LAP, BODY.C - 0.002], [0.8, BODY.C - 0.002], [1.1, ROOF_EDGE + 0.002]], [[LAP, ROOF_EDGE], [1.1, ROOF_EDGE]], 0.003, true);
    if (car.end) { const k = rise(0, true), at = BODY.S + (ORANGE_AT_JOIN - BODY.S) / k; strips(m, X, s, "orange", [[LAP, at + 0.011], [0.9, ORANGE + 0.011], [L, ORANGE + 0.011]], [[LAP, at - 0.011], [0.9, ORANGE - 0.011], [L, ORANGE - 0.011]], 0.006, true); }
    else paint(m, X, s, "orange", rect(0, L, ORANGE - 0.011, ORANGE + 0.011), 0.006);
    paint(m, X, s, "seam", rect(car.end ? 1.1 : 0, L, ROOF_EDGE, ROOF_EDGE + 0.014), 0.006);
  });
  if (livery === "azuma") azumaSide(m, X, s, car);
  else m.scope("window line", () => {
    const w = car.end ? END_WINDOWS : MID_WINDOWS;
    paint(m, X, s, "logo", rect(w[0]![0] - 0.1, w[w.length - 1]![1] + 0.1, 1.8, 1.814), 0.004);
  });
  m.scope("door frames", () => {
    for (const [d0, d1] of doors) {
      doorFrame(m, X, s, d0, d1, DOOR_Y[0], DOOR_Y[1], 0.036);
      // the dark seal behind the leaf's edges
      outline(m, X, s, "rubber", rect(d0, d1, DOOR_Y[0], DOOR_Y[1]), 0.026, 0.0055);
      const mid = (d0 + d1) / 2 < L / 2 ? 1 : -1, b = mid > 0 ? d1 : d0, at = (a: number, w: number): Pt => span(b + mid * a, b + mid * (a + w)) as unknown as Pt;
      // the opening button, the destination display over the first window, the camera
      paint(m, X, s, "yellowLabel", rect(...at(0.09, 0.05), 1.62, 1.78), 0.006);
      paint(m, X, s, "slot", rect(...at(0.09, 0.05), 1.42, 1.6), 0.006);
      paint(m, X, s, "slot", rect(...at(1.42, 0.52), 2.83, 3.0), 0.006);
    }
  });
  if (car.end) {
    crewDoor(m, X, s);
    m.scope("name", () => {
      if (livery === "azuma") word(m, X, s, "logo", tip(5.42), 2.13, [["L", 0.4, 0.24, 0], ["N", 0.48, 0.28, -0.04], ["E", 0.4, 0.24, 0], ["R", 0.4, 0.26, 0]], 0.1, 0.055);
      else {
        // the tall W between the small G and R
        const c = tip(5.36), dir = Math.sign(X(0) - X(1)) * s, W: readonly Pt[] = [[-0.33, 2.49], [-0.17, 1.89], [0, 2.52], [0.17, 1.89], [0.33, 2.49]], t = 0.042;
        word(m, X, s, "logo", c + dir * 0.46, 2.02, [["G", 0.32, 0.25, 0]], 0, 0.065);
        word(m, X, s, "logo", c - dir * 0.46, 2.02, [["R", 0.32, 0.23, 0]], 0, 0.065);
        for (let k = 0; k < 4; k++) { const [a, b] = [W[k]!, W[k + 1]!], f = (q: Pt, w: number): Pt => [c - dir * (q[0] + w), q[1]]; paint(m, X, s, "logo", [f(a, -t), f(a, t), f(b, t), f(b, -t)], 0.007); }
      }
    });
  }
}

// ---------------------------------------------------------------------------
// the underframe

/** Half the skirt's opening round a bogie, the series kit's rule. */
const REACH = 1.3 + 0.43 + 0.25;

function underframe(m: MeshBuilder, X: At, car: Car): void {
  const a = car.trucks[0]! + REACH + 0.03, b = car.trucks[1]! - REACH - 0.03;
  m.scope("underframe", () => {
    const at = (d: number, k: 0 | 1, s: number): Vec3 => [X(d), SIDE[k]![0] + (k ? 0.03 : 0), s * SIDE[k]![1]];
    const quad = (mat: string, p: readonly [Vec3, Vec3, Vec3, Vec3], n: Vec3): void => m.facets(mat, [p[0], p[1], p[2], p[0], p[2], p[3]], n);
    for (const s of [1, -1]) quad("skirtG", [at(a, 0, s), at(b, 0, s), at(b, 1, s), at(a, 1, s)], [0, 0, s]);
    quad("under", [at(a, 0, 1), at(b, 0, 1), at(b, 0, -1), at(a, 0, -1)], [0, -1, 0]);
    for (const [d, n] of [[a, X(0) - X(1)], [b, X(1) - X(0)]] as const) quad("skirtG", [at(d, 0, 1), at(d, 1, 1), at(d, 1, -1), at(d, 0, -1)], [n, 0, 0]);
    // the grey covers between the bogies: their joints, the orange handles along the foot, the louvres in groups
    const n = 8, w = (b - a) / n;
    const groups: ReadonlyArray<Pt> = car.end ? [[a + 4.35, a + 5.1], [a + 8.6, a + 9.25], [a + 9.4, a + 10.05], [a + 10.2, a + 10.85]] : [[a + 1.1, a + 1.85], [a + 5.2, a + 6.6], [a + 9.2, a + 9.9], [a + 10.05, a + 10.75]];
    for (const s of [1, -1]) {
      for (let k = 1; k < n; k++) paint(m, X, s, "slot", rect(a + k * w - 0.006, a + k * w + 0.006, FOOT[0] + 0.01, BODY.B - 0.01));
      for (let k = 0; k < 2 * n; k++) { const d = a + (k + 0.5) * (w / 2); paint(m, X, s, "handle", rect(d - 0.055, d + 0.055, FOOT[0] + 0.03, FOOT[0] + 0.065)); }
      for (const [d0, d1] of groups) {
        const k = Math.round((d1 - d0) / 0.11);
        for (let i = 0; i < k; i++) paint(m, X, s, "slot", rect(d0 + (i * (d1 - d0)) / k, d0 + ((i + 0.62) * (d1 - d0)) / k, 0.56, 0.86));
      }
      for (const d of [a + w * 0.4, a + w * 2.5, b - w * 1.4]) paint(m, X, s, "yellowLabel", rect(d, d + 0.1, 0.8, 0.84), 0.007);
    }
    if (car.end) for (const s of [1, -1]) {
      // the equipment boxes between the valance and the leading bogie
      block(m, "beigeBox", ...span(X(tip(1.95)), X(tip(2.4))), 0.33, 0.8, ...side(s, 0.72, 1.06));
      block(m, "slot", ...span(X(tip(2.14)), X(tip(2.17))), 0.42, 0.72, ...side(s, 1.05, 1.066));
      block(m, "boxGrey", ...span(X(tip(1.86)), X(tip(2.12))), 0.68, 1.0, ...side(s, 0.8, 1.1));
    }
  });
}

// ---------------------------------------------------------------------------
// the roof

/** A curved cover along the roof, half its section [z, over the crown]: smooth silver, two rows of dark slots down each flank. */
const COVER: readonly Pt[] = [[0, 0.055], [0.34, 0.035], [0.6, -0.025], [0.78, -0.11], [0.87, -0.26]];
function cover(m: MeshBuilder, X: At, d0: number, d1: number, louvres: ReadonlyArray<Pt>): void {
  const C = BODY.C, e = Math.sign(X(0) - X(1));
  const quad = (mat: string, s: number, i: number, a: number, b: number, k0: number, k1: number, proud: number): void => {
    const [z0, y0] = COVER[i]!, [z1, y1] = COVER[i + 1]!, l = Math.hypot(z1 - z0, y1 - y0), ny = (z1 - z0) / l, nz = (y0 - y1) / l;
    const at = (d: number, k: number): Vec3 => [X(d), C + y0 + (y1 - y0) * k + ny * proud, s * (z0 + (z1 - z0) * k + nz * proud)];
    m.facets(mat, [at(a, k0), at(b, k0), at(b, k1), at(a, k0), at(b, k1), at(a, k1)], [0, ny, s * nz]);
  };
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < COVER.length; i++) quad("roofCover", s, i, d0, d1, 0, 1, 0);
    for (const [a, b] of louvres) {
      const n = Math.round((b - a) / 0.16);
      for (const [i, k0, k1] of [[1, 0.12, 0.9], [2, 0.1, 0.85]] as const) for (let k = 0; k < n; k++) quad("louvre", s, i, a + (k * (b - a)) / n, a + ((k + 0.55) * (b - a)) / n, k0, k1, 0.004);
    }
    for (const [d, n] of [[d0, e], [d1, -e]] as const) {
      const tris: Vec3[] = [];
      for (let i = 0; i + 1 < COVER.length; i++) tris.push([X(d), C - 0.26, 0], [X(d), C + COVER[i]![1], s * COVER[i]![0]], [X(d), C + COVER[i + 1]![1], s * COVER[i + 1]![0]]);
      m.facets("roofCover", tris.slice(0, -3).concat([[X(d), C - 0.26, 0], [X(d), C + COVER[3]![1], s * COVER[3]![0]], [X(d), C + COVER[4]![1], s * COVER[4]![0]]]), [n, 0, 0]);
    }
  }
}

function roof(m: MeshBuilder, X: At, car: Car): void {
  const C = BODY.C, L = car.length, e = Math.sign(X(0) - X(1));
  m.scope("roof covers", () => {
    if (car.end) {
      cover(m, X, tip(5.2), tip(9.6), [[tip(5.7), tip(6.9)], [tip(7.7), tip(9.1)]]);
      cover(m, X, tip(9.72), tip(14.6), [[tip(10.2), tip(11.6)], [tip(12.6), tip(14.1)]]);
      cover(m, X, tip(14.72), tip(19.6), [[tip(15.3), tip(16.5)], [tip(17.8), tip(19.2)]]);
    } else {
      cover(m, X, 2.2, 7.0, [[2.7, 3.9], [5.1, 6.5]]);
      cover(m, X, L - 7.0, L - 2.2, [[L - 6.5, L - 5.1], [L - 3.9, L - 2.7]]);
    }
  });
  if (car.end) m.scope("pantograph well", () => {
    // its flat floor flush with the pantograph's feet, the silver fairings along both edges
    const d0 = tip(19.72), d1 = L - 0.12, a = X(d0), b = X(d1), top = C + 0.056, hw = 0.87;
    m.facets("wellFloor", [[a, top, hw - 0.05], [b, top, hw - 0.05], [b, top, 0.05 - hw], [a, top, hw - 0.05], [b, top, 0.05 - hw], [a, top, 0.05 - hw]], [0, 1, 0]);
    const foot = 1.0, yf = 3.3;
    for (const s of [1, -1]) {
      m.facets("roofCover", [[a, top + 0.045, s * (hw - 0.02)], [b, top + 0.045, s * (hw - 0.02)], [b, yf, s * foot], [a, top + 0.045, s * (hw - 0.02)], [b, yf, s * foot], [a, yf, s * foot]], [0, 0.5, s]);
      m.facets("roofCover", [[a, top + 0.045, s * (hw - 0.02)], [b, top + 0.045, s * (hw - 0.02)], [b, top, s * (hw - 0.05)], [a, top + 0.045, s * (hw - 0.02)], [b, top, s * (hw - 0.05)], [a, top, s * (hw - 0.05)]], [0, 0.5, -s]);
      for (const [x, n] of [[a, e], [b, -e]] as const) m.facets("roofCover", [[x, top, 0], [x, top + 0.045, s * (hw - 0.02)], [x, yf, s * foot], [x, top, 0], [x, yf, s * foot], [x, yf, 0]], [n, 0, 0]);
    }
    // the insulators and the switch between the pantograph and the coupling, their line down to the next car
    for (const [d, z] of [[24.35, 0.45], [24.35, -0.45], [24.9, 0.1]] as const) insulator(m, X(tip(d)), z, C + 0.05, C + 0.36);
    m.rod("pantograph", [X(tip(24.35)), C + 0.35, 0.45], [X(tip(24.35)), C + 0.35, -0.45], 0.02, 5);
    m.rod("pantograph", [X(tip(24.35)), C + 0.35, 0.1], [X(tip(24.9)), C + 0.35, 0.1], 0.02, 5);
    m.rod("rubber", [X(tip(24.9)), C + 0.35, 0.1], [X(tip(25.35)), C + 0.14, 0.1], 0.025, 5);
    block(m, "boxGrey", ...span(X(tip(24.7)), X(tip(25.15))), C + 0.05, C + 0.2, -0.62, -0.25);
  });
  else m.scope("roof line", () => {
    // the 25 kV cable along the roof past the covers, on its feet
    const from = 0.15, to = L - 0.15, z = 0.93, y = 3.5;
    m.rod("rubber", [X(from), y, z], [X(to), y, z], 0.03, 5);
    for (let k = 0; k <= 12; k++) { const x = X(from + 0.2 + ((to - from - 0.4) * k) / 12); block(m, "boxGrey", x - 0.03, x + 0.03, y - 0.17, y + 0.01, z - 0.05, z + 0.05); }
    for (const d of [8.6, 12.75, 16.9]) { block(m, "roofCover", ...span(X(d - 0.55), X(d + 0.55)), C - 0.05, C + 0.025, -0.4, 0.4); }
  });
}

export function carFittings(m: MeshBuilder, X: At, car: Car, livery: C800Paint): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => carSide(m, X, s, car, livery));
  underframe(m, X, car);
  m.scope("roof", () => roof(m, X, car));
}

// ---------------------------------------------------------------------------
// the bogie (the close-up of 800 004's): a cranked frame dropping between the axles, coil springs over
// round axle boxes, long trailing arms, the body's white bracket on the air springs, the horizontal
// yaw damper, the yellow step

export const BOGIE = { half: 1.3, r: 0.43 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 16, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.78, 0, x, ay), side(s, 0.8, 0.825));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.6], [0.42, 0.62], [0.95, 0.83], [half + 0.34, 0.85], [half + 0.46, 0.76]];
      const low: Pt[] = [[0, 0.3], [0.48, 0.32], [0.98, 0.64], [half + 0.34, 0.68], [half + 0.46, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]), t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.88, 1.07)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.88, 1.07));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.17, Math.PI / 8, x, ay), side(s, 0.86, 1.12));
          extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.12, 1.15));
          const arm: Ring = [[x - e * 0.05, ay - 0.1], [x - e * 0.05, ay + 0.12], [xc + e * 0.6, 0.55], [xc + e * 0.6, 0.37]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 1.0, 1.1));
        });
        m.scope("primary suspension", () => {
          m.cap("spring", ngon(8, 0.12, 0, x, s * 0.99), 0.57, false);
          m.prism("spring", ngon(8, 0.12, 0, x, s * 0.99), 0.57, 0.69);
          m.prism("coilSpring", ngon(8, 0.134, 0, x, s * 0.99), 0.62, 0.645);
          extrude(m, "coilSpring", "z", [[x - 0.05, 0.7], [x + 0.05, 0.7], [x + 0.05, 0.8], [x - 0.05, 0.8]], side(s, 1.065, 1.085));
          m.rod("axleBox", [x + e * 0.25, 0.36, s * 1.09], [x + e * 0.25, 0.8, s * 1.09], 0.035, 6);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...span(x - e * 0.58, x - e * 0.45), 0.4, 0.62, ...side(s, 0.68, 0.86));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.36, 0.42, s * 1.15], [xc + 0.2, 0.42, s * 1.15], 0.055, 8);
        m.rod("steel", [xc + 0.2, 0.42, s * 1.15], [xc + 0.52, 0.42, s * 1.15], 0.032, 6);
        for (const dx of [-0.42, 0.56]) block(m, "bogieFrame", xc + dx - 0.07, xc + dx + 0.07, 0.34, 0.52, ...side(s, 1.04, 1.2));
      });
      m.scope("body bracket", () => {
        block(m, "bracket", xc - 0.74, xc + 0.74, 0.89, 1.0, ...side(s, 0.98, 1.235));
        block(m, "slot", xc - 0.52, xc + 0.24, 0.79, 0.895, ...side(s, 1.0, 1.2));
        // the arm down to the anti-roll bar, the hanging step frame, the yellow step
        const p: Ring = [[xc + 0.5, 0.8], [xc + 0.12, 0.8], [xc + 0.36, 0.44], [xc + 0.5, 0.44]];
        extrude(m, "bogieFrame", "z", [...p].reverse(), side(s, 1.1, 1.16));
        for (const dx of [-0.2, 0.02]) block(m, "slot", xc + dx - 0.02, xc + dx + 0.02, 0.56, 0.9, ...side(s, 1.2, 1.225));
        block(m, "slot", xc - 0.215, xc + 0.035, 0.55, 0.66, ...side(s, 1.197, 1.228));
        block(m, "yellowLabel", xc - 0.18, xc, 0.61, 0.635, ...side(s, 1.226, 1.233));
        block(m, "yellowLabel", xc - 0.25, xc + 0.13, 0.2, 0.235, ...side(s, 1.06, 1.23));
        for (const dx of [-0.23, 0.11]) block(m, "bogieFrame", xc + dx - 0.015, xc + dx + 0.015, 0.22, 0.36, ...side(s, 1.05, 1.07));
      });
    }
    for (const dx of [-0.34, 0.34]) block(m, "bogieFrame", xc + dx - 0.13, xc + dx + 0.13, 0.36, 0.59, -0.93, 0.93);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.24, 0, xc + e * (half - 0.52), 0.48);
      m.sweep("bogieFrame", "z", q, -0.5, q, 0.42);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.34, 0.48]);
    }
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      const g = (q: number): Ring => ngon(10, q, 0, xc, s * 0.86);
      m.cap("rubberSpring", g(0.27), 0.59, false);
      m.prism("rubberSpring", g(0.27), 0.59, 0.66);
      m.loft("rubberSpring", g(0.27), 0.66, g(0.31), 0.78, false);
      m.prism("rubberSpring", g(0.31), 0.78, BODY.A + 0.05);
    }
  });
}
