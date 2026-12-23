// The Talgo Avril's cars behind the nose (esS106Nose.ts). The power car: the louvres, the names, the
// roof and its pantographs, the skirt between the bogies. The Talgo cars, 0.4 m lower on single axles
// at their joints: the five windows, the door's surround, the sweeps, the equipment end and the raised
// roof of the car beside a power car. The power car's bogie. See docs/models/spain-trains.md.
//
// Measured through the nose's cameras (assets/renfe-s106/SOURCES.md): axles 4.05, 6.85, 14.57 and
// 17.37 m behind the tip, the body's end at 19.15; the first car's axle 2.55 m behind the joint, its
// windows 3.9 m; roofs 4.1 and 3.72 m. The middle cars' layout and sweeps from the side view at Tres
// Cantos. Tip d (`tip`) on the power car, a car's d from its own end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { smooth } from "./noseChart.ts";
import { AVE_GREY, AVE_PURPLE, BODY, JOIN, type NosePaint, ORANGE_LOW, ORANGE_TOP, stroke, WHITE } from "./esS106Nose.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// the two sections and paint laid on them

/** The Talgo cars' shoulder and crown. */
export const COACH = { S: 3.3, C: 3.72 } as const;
/** Where the roof's colour begins on each, over the shoulder. */
const EDGE_Y = 3.735, COACH_EDGE = 3.47;
/** A section from the skirt's foot to the crown, [y, half width], as the kit lofts it. */
const sectionOf = (S: number, C: number): Pt[] => {
  const q = 2 / BODY.roofPower, out: Pt[] = [[BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [S, BODY.W * BODY.lean]];
  for (let k = 1; k <= BODY.arc; k++) { const a = (k / BODY.arc) * (Math.PI / 2); out.push([S + (C - S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]); }
  return out;
};
const POWER = sectionOf(BODY.S, BODY.C), TRAILER = sectionOf(COACH.S, COACH.C);

/** The outward normal [y, z] of a section's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (sec: readonly Pt[], i: number): Pt => { const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (sec: readonly Pt[], i: number): Pt => {
  if (i === sec.length - 1) return [1, 0];
  const a = facing(sec, Math.max(0, i - 1)), b = facing(sec, i), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s of a section, `proud` off it, cut where the section folds. */
function paint(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < sec.length; i++) {
    const [y0, z0] = sec[i]!, [y1, z1] = sec[i + 1]!;
    let p: Pt[] = [...poly];
    for (const up of [1, -1]) {
      const lim = up > 0 ? y0 : y1, q: Pt[] = [];
      for (let k = 0; k < p.length; k++) {
        const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      }
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(sec, i), n0 = foldAt(sec, i), n1 = foldAt(sec, i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * Math.max(0, z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with its corners cut. */
const plaque = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => [[d0 + r, y0], [d1 - r, y0], [d1, y0 + r], [d1, y1 - r], [d1 - r, y1], [d0 + r, y1], [d0, y1 - r], [d0, y0 + r]];
/** The outline of a plaque, w wide. */
function outline(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, p: readonly Pt[], w: number, proud = 0.004): void {
  const d = p.map((q) => q[0]), y = p.map((q) => q[1]), c: Pt = [(Math.min(...d) + Math.max(...d)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
  const hd = Math.max(...d) - c[0], hy = Math.max(...y) - c[1], inner = p.map((q): Pt => [c[0] + ((q[0] - c[0]) * (hd - w)) / hd, c[1] + ((q[1] - c[1]) * (hy - w)) / hy]);
  p.forEach((a, k) => { const j = (k + 1) % p.length; paint(m, sec, X, s, mat, [a, p[j]!, inner[j]!, inner[k]!], proud); });
}
/** Loose painted triangles [d, y] on the flat side. */
function decal(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map((q): Vec3 => [X(q[0]), q[1], s * (edgeAt(sec, q[1]) + proud)]), [0, 0, s]);
}
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** A sweep of paint from d0 to d1 between two edges [d, y]. */
function sweep(m: MeshBuilder, sec: readonly Pt[], X: At, s: number, mat: string, top: readonly Pt[], low: readonly Pt[], d0: number, d1: number, floor: number): void {
  const all = [d0, d1, ...top.map((p) => p[0]), ...low.map((p) => p[0])].filter((d) => d >= d0 && d <= d1).sort((a, b) => a - b), ds = all.filter((d, i) => i === 0 || d - all[i - 1]! > 1e-6);
  const lo = (d: number): number => Math.max(floor, edgeAt(low, d));
  for (let i = 0; i + 1 < ds.length; i++) {
    const [a, b] = [ds[i]!, ds[i + 1]!], p: Pt[] = [[a, lo(a)]];
    p.push([b, lo(b)]);
    if (edgeAt(top, b) - lo(b) > 0.004) p.push([b, edgeAt(top, b)]);
    if (edgeAt(top, a) - lo(a) > 0.004) p.push([a, edgeAt(top, a)]);
    if (p.length > 2) paint(m, sec, X, s, mat, p, 0.005);
  }
}
/** A sweep along a smooth centre line [d, y], its width [d, w] measured across it. */
function wave(m: MeshBuilder, X: At, s: number, mat: string, line: readonly Pt[], width: readonly Pt[]): void {
  const f = smooth(line), a = line[0]![0], b = line[line.length - 1]![0], n = Math.max(6, Math.ceil((b - a) / 0.42)), top: Pt[] = [], low: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const d = a + ((b - a) * i) / n, h = 0.02, k = (f(Math.min(b, d + h)) - f(Math.max(a, d - h))) / (Math.min(b, d + h) - Math.max(a, d - h)), w = (edgeAt(width, d) / 2) * Math.sqrt(1 + k * k);
    top.push([d, f(d) + w]);
    low.push([d, f(d) - w]);
  }
  sweep(m, TRAILER, X, s, mat, top, low, a, b, 1.03);
}
const oval = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + a * Math.cos(t), v + b * Math.sin(t)]; });

// ---------------------------------------------------------------------------
// the names

/** Whether text on side s runs back along d (else toward the front). */
const runsBack = (X: At, s: number): boolean => s * Math.sign(X(0) - X(1)) < 0;
/** Lettering [u, v] on side s from d0 to d1, v over y; read left to right on both sides. */
function letters(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d0: number, d1: number, y: number): void {
  const back = runsBack(X, s);
  decal(m, POWER, X, s, mat, tris.map((q): Pt => [back ? d0 + q[0] : d1 - q[0], y + q[1]]), 0.009);
}
/** "avlo" 2.48 m long, the smile under its o. */
const AVLO_LETTERS: readonly Pt[] = [
  ...stroke(oval(0.33, 0.36, 0.26, 0.29, 14), 0.13, true), ...stroke([[0.665, 0], [0.665, 0.72]], 0.13),
  ...stroke([[0.87, 0.72], [1.12, 0.06], [1.37, 0.72]], 0.13), ...stroke([[1.59, 0], [1.59, 0.93]], 0.13), ...stroke(oval(2.12, 0.36, 0.29, 0.29, 14), 0.13, true),
];
const SMILE: readonly Pt[] = stroke(Array.from({ length: 9 }, (_, i): Pt => [1.8 + i * 0.08, -0.06 - 0.17 * Math.sin((i / 8) * Math.PI)]), 0.055);
const scaled = (t: readonly Pt[], k: number): Pt[] => t.map(([u, v]): Pt => [u * k, v * k]);

// ---------------------------------------------------------------------------
// the power car (d behind the body's front end; `tip` from a distance behind the nose's tip)

const tip = (d: number): number => Math.round((d - JOIN) * 1e4) / 1e4;
/** The two pantographs' centres: the raised one ahead. */
export const PANTOGRAPHS = [tip(13.2), tip(16.9)] as const;
/** The rear louvre's leaves [d0, d1]. */
const REAR_LOUVRE: Readonly<Record<NosePaint["livery"], readonly Pt[]>> = { avlo: [[13.75, 14.38], [14.42, 15.05]], ave: [[14.35, 15.0]] };

function louvre(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number, frame: string): void {
  paint(m, POWER, X, s, frame, rect(d0, d1, y0, y1), 0.009);
  paint(m, POWER, X, s, "slot", rect(d0 + 0.05, d1 - 0.05, y0 + 0.06, y1 - 0.05), 0.013);
  const n = 11;
  for (let k = 0; k < n; k++) { const d = d0 + 0.05 + ((d1 - d0 - 0.1) * (k + 0.5)) / n; paint(m, POWER, X, s, "louvre", rect(d - 0.014, d + 0.014, y0 + 0.06, y1 - 0.05), 0.019); }
}

function powerSide(m: MeshBuilder, X: At, s: number, L: number, p: NosePaint): void {
  const avlo = p.livery === "avlo";
  // the side's colour runs up over the shoulder to the roof's edge
  paint(m, POWER, X, s, p.side, rect(0, L, BODY.S - 0.02, EDGE_Y), 0.003);
  m.scope("paint", () => {
    const at = (t: readonly Pt[]): Pt[] => t.map(([d, y]): Pt => [tip(d), y]);
    if (avlo) {
      sweep(m, POWER, X, s, "white", at(WHITE[0]), at(WHITE[1]), 0, tip(9.7), 1.03);
      sweep(m, POWER, X, s, "orange", at(ORANGE_TOP), at(ORANGE_LOW), 0, tip(13.6), 1.03);
      // the orange's thin tail rising to a point at the car's end
      sweep(m, POWER, X, s, "orange", at([[15.6, 1.04], [16.5, 1.15], [17.26, 1.3], [18, 1.52], [18.56, 1.72], [19.02, 1.95]]), at([[15.6, 1.03], [16.4, 1.04], [17.4, 1.17], [18, 1.35], [18.6, 1.63], [19.02, 1.945]]), tip(15.6), tip(19.02), 1.03);
    } else {
      paint(m, POWER, X, s, "aveGrey", rect(0, L, 1.02, 1.1), 0.004);
      // the big V at the car's end
      const back = runsBack(X, s), [a, b] = [tip(16.25), tip(18.45)], u = (v: number): number => (back ? a + v : b - v);
      paint(m, POWER, X, s, "aveGrey", [[u(0), 3.33], [u(0.36), 3.33], [u(1.0), 2.2], [u(0.72), 2.02]], 0.005);
      paint(m, POWER, X, s, "purple", [[u(1.86), 3.33], [u(2.2), 3.33], [u(1.36), 1.52], [u(1.2), 1.88]], 0.005);
    }
  });
  m.scope("name", () => {
    if (avlo) {
      letters(m, X, s, "turquoise", AVLO_LETTERS, tip(9.78), tip(12.26), 2.1);
      letters(m, X, s, "white", SMILE, tip(9.78), tip(12.26), 2.1);
    } else {
      letters(m, X, s, "aveGrey", AVE_GREY, tip(9.52), tip(12.72), 1.87);
      letters(m, X, s, "purple", AVE_PURPLE, tip(9.52), tip(12.72), 1.87);
    }
    const k = avlo ? 0.155 : 0.18, w = RENFE_WIDTH * k, back = runsBack(X, s), d0 = avlo ? (back ? 9.78 : 12.26 - w) : back ? 9.52 : 12.72 - w;
    letters(m, X, s, avlo ? "white" : "lettering", scaled(renfeLetters(0.24, 1), k), tip(d0), tip(d0 + w), 3.0);
  });
  m.scope("louvres", () => { for (const [d0, d1] of REAR_LOUVRE[p.livery]) louvre(m, X, s, tip(d0), tip(d1), 2.08, 3.05, avlo ? "louvreFrame" : "rail"); });
  m.scope("marks", () => {
    const seam = (d0: number, d1: number, y0: number, y1: number): void => paint(m, POWER, X, s, "seam", rect(d0, d1, y0, y1), 0.0075);
    seam(0, L, 1.462, 1.47);
    seam(L - 0.36, L - 0.352, 1.47, BODY.S);
    if (avlo) {
      // the "cero CO2" badge
      letters(m, X, s, "white", [...stroke(oval(0, 0, 0.31, 0.31, 18), 0.025, true), ...strokeText("CO2", -0.19, -0.09, 0.17, 0.11, 0.03, false, 0.025)], tip(18.52), tip(18.52), 2.71);
    }
    outline(m, POWER, X, s, "seam", plaque(tip(18.4), tip(18.7), 1.12, 1.36, 0.05), 0.01, 0.0085);
  });
}

/** A small ribbed insulator standing on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const h = y1 - y0;
  m.prism("pantograph", ngon(6, 0.035, 0, x, z), y0, y1);
  for (const k of [0.3, 0.68]) {
    m.loft("insulatorBrown", ngon(6, 0.045, 0, x, z), y0 + h * (k - 0.2), ngon(6, 0.085, 0, x, z), y0 + h * (k + 0.1), false);
    m.cap("insulatorBrown", ngon(6, 0.085, 0, x, z), y0 + h * (k + 0.1), true);
  }
}

function powerRoof(m: MeshBuilder, X: At): void {
  const C = BODY.C, at = (d: number): number => X(tip(d));
  m.scope("roof seams", () => {
    for (const s of [1, -1]) {
      for (const d of [8.9, 11.1, 14.9, 18.4]) paint(m, POWER, X, s, "roofSeam", rect(tip(d) - 0.008, tip(d) + 0.008, EDGE_Y + 0.01, C), 0.007);
      // the inlets in the roof's slope
      for (const [a, b] of [[9.2, 10.8], [15.1, 16.3]] as const) {
        paint(m, POWER, X, s, "slot", rect(tip(a), tip(b), 3.8, 3.93), 0.0075);
        for (let k = 1; k < 8; k++) { const d = tip(a + ((b - a) * k) / 8); paint(m, POWER, X, s, "edge", rect(d - 0.03, d + 0.03, 3.8, 3.93), 0.011); }
      }
    }
  });
  m.scope("roof gear", () => {
    // the folded pantograph's frame and arm, the line between the two, the breaker and the cable to the cars
    for (const s of [1, -1]) block(m, "roofSeam", ...span(X(PANTOGRAPHS[1] - 1.1), X(PANTOGRAPHS[1] + 1.1)), C - 0.12, C + 0.05, ...side(s, 0.4, 0.52));
    singleArm(m, { xc: X(PANTOGRAPHS[1]), roofY: C + 0.02, baseY: C + 0.16, h: Math.sign(X(0) - X(1)), raised: false });
    const [a, b] = [PANTOGRAPHS[0] + 1.75, PANTOGRAPHS[1] - 1.75];
    m.rod("pantograph", [X(a), C + 0.24, 0.32], [X(b + 0.55), C + 0.24, 0.32], 0.022, 6);
    for (const d of [a + 0.1, b + 0.4]) post(m, X(d), 0.32, C - 0.03, C + 0.24);
    // the aerial and the low hatch ahead of them
    m.loft("roofSeam", [[at(12.0) - 0.16, -0.05], [at(12.0) - 0.16, 0.05], [at(12.0) + 0.16, 0.05], [at(12.0) + 0.16, -0.05]], C - 0.02, [[at(12.0) - 0.1, -0.015], [at(12.0) - 0.1, 0.015], [at(12.0) + 0.02, 0.015], [at(12.0) + 0.02, -0.015]], C + 0.2);
    block(m, "roofSeam", ...span(at(9.3), at(10.7)), C - 0.05, C + 0.05, -0.45, 0.45);
  });
}

/** The power car's skirt between the bogies: the side's colour down to the dark foot, its joints, the dark trough under it. */
function powerSkirts(m: MeshBuilder, X: At, L: number, trucks: readonly number[], reach: number, p: NosePaint): void {
  const b = trucks[1]! - reach, c = trucks[1]! + reach, y0 = 0.86;
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      for (const [d0, d1] of [[0, b], [c, L]] as Pt[]) paint(m, POWER, X, s, p.livery === "avlo" ? p.side : "purple", rect(d0, d1, y0, 1.0), 0.004);
      paint(m, POWER, X, s, "seam", rect(0, b, 1.0, 1.01), 0.007);
      for (const d of [1.7, 3.6]) paint(m, POWER, X, s, "seam", rect(d - 0.006, d + 0.006, BODY.B + 0.01, 1.0), 0.007);
      for (const d of [0.4, 1.3, 2.1, 3.2, 4.0, 5.0]) paint(m, POWER, X, s, "bolt", plaque(d - 0.014, d + 0.014, 0.6, 0.628, 0.006), 0.006);
      for (const d of [2.7, 2.95]) paint(m, POWER, X, s, "slot", rect(d, d + 0.12, 0.9, 0.97), 0.008);
    }
  });
  m.scope("underfloor", () => {
    const w = 1.34, lo = 0.3, u0 = tip(7.66), u1 = b - 0.03, y = BODY.B + 0.002;
    m.slab("under", [[X(u0), y, w], [X(u1), y, w], [X(u1 - 0.3), lo, w], [X(u0 + 0.3), lo, w]], [0, 0, -2 * w]);
    for (const s of [1, -1]) for (let k = 1; k < 7; k++) { const x = X(u0 + 0.3 + ((u1 - u0 - 0.6) * k) / 7); block(m, "slot", x - 0.02, x + 0.02, lo + 0.03, BODY.B - 0.02, ...side(s, w - 0.01, w + 0.02)); }
    block(m, "under", ...span(X(c + 0.03), X(L - 0.05)), 0.34, y, -1.3, 1.3);
  });
}

export function powerFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, reach: number, p: NosePaint): void {
  powerSkirts(m, X, car.length, car.trucks, reach, p);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => powerSide(m, X, s, car.length, p));
  m.scope("roof", () => powerRoof(m, X));
}

// ---------------------------------------------------------------------------
// the Talgo cars (d behind the end wall at +X)

export const COACH_LENGTH = 13.21 - 0.5;
/** The plug door by one end, five windows behind it. */
export const DOOR: Pt = [0.96, 1.84];
export const DOOR_Y: Pt = [0.87, 3.26];
export const WINDOW_Y: Pt = [1.68, 2.6];
const PITCH = 1.875, WIDTH = 1.5;
export const WINDOWS: Pt[] = Array.from({ length: 5 }, (_, i): Pt => [3.3 + PITCH * i, 3.3 + PITCH * i + WIDTH]);
/** Window spans turned end for end. */
export const turnedSpans = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = p.length - 1; i >= 0; i--) out.push([COACH_LENGTH - p[i]![1], COACH_LENGTH - p[i]![0]]); return out; };
/** The car beside a power car: its axle and the length of its raised roof. */
export const END_AXLE = 2.35;
const RAISED = 5.3;
/** The only car between two power cars: its second equipment bay takes the place of one window, the rest stand centred. */
export const WINDOWS_BOTH: Pt[] = Array.from({ length: 4 }, (_, i): Pt => { const a = (COACH_LENGTH - 3 * PITCH - WIDTH) / 2 + PITCH * i; return [a, a + WIDTH]; });
/** Which ends of a car stand beside a power car. */
export type Beside = "front" | "rear" | "both" | "none";

/** The raised roof at a car's end beside a power car, nearly as high as that car, running out on the crown behind the first window. */
function raisedRoof(m: MeshBuilder, X: At, f: At): void {
  // [d, crown, half width at its foot]
  const rows: ReadonlyArray<readonly [number, number, number]> = [[0.02, 3.98, 1.17], [0.14, 4.06, 1.21], [1.8, 4.06, 1.21], [3.4, 4.05, 1.2], [4.2, 3.99, 1.17], [4.7, 3.91, 1.08], [5.05, 3.82, 0.92], [RAISED, 3.735, 0.62]];
  const roof = TRAILER.slice(3).map((q): Pt => [-q[1], q[0]]), foot = (z: number): number => { for (let i = 0; i + 1 < roof.length; i++) { const [z0, y0] = roof[i]!, [z1, y1] = roof[i + 1]!; if (-z <= z1) return y0 + ((y1 - y0) * (-z - z0)) / (z1 - z0); } return COACH.C; };
  const n = 6, e = Math.sign(X(f(0)) - X(f(1)));
  const at = (d: number, h: number, w: number, k: number, proud: number): Vec3 => {
    const a = (k / n) * (Math.PI / 2), y = foot(w) - 0.012, q = 2 / 2.6;
    return [X(f(d)), y + (h - y) * Math.sin(a) ** q + proud * Math.sin(a), w * Math.max(0, Math.cos(a)) ** q + proud * Math.cos(a)];
  };
  const flip = (p: Vec3, s: number): Vec3 => [p[0], p[1], s * p[2]];
  m.scope("raised roof", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) {
        const a = rows[i]!, b = rows[i + 1]!, ang = ((k + 0.5) / n) * (Math.PI / 2);
        const p = flip(at(a[0], a[1], a[2], k, 0), s), q = flip(at(b[0], b[1], b[2], k, 0), s), r = flip(at(b[0], b[1], b[2], k + 1, 0), s), t = flip(at(a[0], a[1], a[2], k + 1, 0), s);
        m.facets("fairing", [p, q, r, p, r, t], [i === 0 ? e * 0.5 : 0, Math.sin(ang), s * Math.cos(ang)]);
      }
      const end: Vec3[] = [], h = rows[0]!, mid: Vec3 = [X(f(h[0])), COACH.S, 0];
      for (let k = 0; k < n; k++) end.push(mid, flip(at(h[0], h[1], h[2], k, 0), s), flip(at(h[0], h[1], h[2], k + 1, 0), s));
      m.facets("fairing", end, [e, 0, 0]);
      // its joints and lifting eyes
      const g = (d: number, t: number, proud: number): Vec3 => flip(at(d, 4.06, 1.21, t, proud), s);
      const panel = (mat: string, d0: number, d1: number, t0: number, t1: number, proud: number): void => m.facets(mat, [g(d0, t0, proud), g(d1, t0, proud), g(d1, t1, proud), g(d0, t0, proud), g(d1, t1, proud), g(d0, t1, proud)], [0, 0.6, s]);
      for (const d of [0.9, 1.7]) for (let k = 0; k < n; k++) panel("roofSeam", d - 0.008, d + 0.008, k, k + 1, 0.004);
      for (const d of [0.4, 0.75, 1.1, 1.5]) panel("slot", d - 0.025, d + 0.025, 1.15, 1.35, 0.006);
    }
  });
}

/** What a car's end beside a power car carries: the raised roof, the grey rounded frame, the hatches, the two louvres. */
function besideEnd(m: MeshBuilder, X: At, f: At): void {
  raisedRoof(m, X, f);
  const R = (d0: number, d1: number, y0: number, y1: number): Pt[] => rect(...span(f(d0), f(d1)), y0, y1);
  for (const s of [1, -1]) m.scope("equipment end", () => {
    const x = X(f(0)), e = Math.sign(X(f(0)) - X(f(1))), p: Pt[] = [[0, 1.4], [0.1, 1.385], [0.17, 1.33], [0.19, 1.24], [0, 1.24]];
    for (let k = 0; k + 1 < p.length; k++) {
      const a = p[k]!, b = p[k + 1]!, at = (q: Pt, y: number): Vec3 => [x + e * q[0], y, s * q[1]];
      if (k < 3) m.facets("fairing", [at(a, 0.6), at(b, 0.6), at(b, 3.4), at(a, 0.6), at(b, 3.4), at(a, 3.4)], [e * (a[1] - b[1]), 0, s * (b[0] - a[0])]);
      else m.facets("under", [at(a, 0.6), at(b, 0.6), at(b, 3.4), at(a, 0.6), at(b, 3.4), at(a, 3.4)], [0, 0, -s]);
      if (k > 0 && k < 4) for (const y of [0.6, 3.4]) m.facets("fairing", [at(p[0]!, y), at(a, y), at(b, y)], [0, y > 2 ? 1 : -1, 0]);
    }
    // the upper hatch with its louvres and latches, the lower one, the round lid
    outline(m, TRAILER, X, s, "seam", plaque(...span(f(0.1), f(1.75)), 2.02, 3.14, 0.05), 0.012, 0.0065);
    for (const [y0, y1] of [[2.68, 2.93], [2.24, 2.49]] as const) {
      paint(m, TRAILER, X, s, "louvreFrame", R(0.5, 1.4, y0, y1), 0.0085);
      for (let k = 0; k < 9; k++) paint(m, TRAILER, X, s, "slot", R(0.57 + k * 0.088, 0.615 + k * 0.088, y0 + 0.03, y1 - 0.03), 0.012);
    }
    for (const y of [3.05, 2.58]) for (const d of [0.25, 1.5]) paint(m, TRAILER, X, s, "slot", R(d, d + 0.13, y - 0.02, y + 0.02), 0.009);
    outline(m, TRAILER, X, s, "seam", plaque(...span(f(0.98), f(2.75)), 1.08, 1.86, 0.06), 0.012, 0.0065);
    outline(m, TRAILER, X, s, "seam", plaque(...span(f(0.42), f(0.72)), 1.42, 1.78, 0.05), 0.01, 0.0065);
    for (const y of [1.58, 1.35]) paint(m, TRAILER, X, s, "slot", R(2.92, 3.02, y, y + 0.05), 0.0065);
  });
}

function coachSide(m: MeshBuilder, X: At, s: number, windows: readonly Pt[], beside: Beside, L: number, cuts: readonly Pt[], p: NosePaint): void {
  const avlo = p.livery === "avlo", door = beside === "none";
  // the side's colour up to the roof's edge and down to the dark foot
  paint(m, TRAILER, X, s, p.side, rect(0, L, COACH.S - 0.02, COACH_EDGE), 0.003);
  paint(m, TRAILER, X, s, "roofG", rect(0, L, COACH_EDGE + 0.01, COACH.C), 0.003);
  for (const [a, b] of cuts) paint(m, TRAILER, X, s, avlo ? p.side : "purple", rect(a, b, 0.87, avlo ? 1.015 : 1.0), 0.004);
  m.scope("paint", () => {
    if (avlo && door) {
      wave(m, X, s, "orange", [[2.0, 1.95], [2.9, 2.62], [4.2, 2.95], [6, 3.2], [8, 3.26], [10, 3.24], [11.9, 3.1]], [[2.0, 0.17], [6, 0.17], [9, 0.12], [11.9, 0.02]]);
      wave(m, X, s, "white", [[1.95, 1.45], [2.7, 1.96], [3.5, 2.35], [4.6, 2.66], [6.4, 2.86], [8.2, 2.88], [10, 2.76], [11.3, 2.56]], [[1.95, 0.05], [4, 0.12], [8, 0.12], [11.3, 0.02]]);
      wave(m, X, s, "white", [[9.9, 1.7], [10.7, 1.4], [11.3, 1.06]], [[9.9, 0.09], [11.3, 0.07]]);
    } else if (avlo) {
      // the first car's sweeps run back from the power car, whichever end that stands at
      const turn = beside === "rear", W = (mat: string, line: readonly Pt[], width: readonly Pt[]): void => wave(m, turn ? (d) => X(L - d) : X, s, mat, line, width);
      W("orange", [[0.02, 2.2], [0.6, 2.6], [1.4, 2.92], [2.6, 3.08], [3.8, 2.98], [5, 2.66], [6.0, 2.17], [7.2, 1.62], [8.3, 1.28], [9.4, 1.16], [10.5, 1.24], [11.6, 1.45]], [[0.02, 0.2], [8, 0.19], [11.6, 0.02]]);
      W("white", [[0.02, 1.6], [0.7, 2.05], [1.7, 2.38], [2.8, 2.44], [3.8, 2.2], [4.7, 1.68], [5.4, 1.06]], [[0.02, 0.17], [2.8, 0.17], [5.4, 0.12]]);
      W("turquoise", [[5.2, 3.38], [6, 3.1], [7, 2.86], [8.3, 2.72], [9.9, 2.72]], [[5.2, 0.1], [7, 0.13], [9.9, 0.02]]);
    } else {
      paint(m, TRAILER, X, s, "aveGrey", rect(0, L, 1.02, 1.1), 0.004);
      // the dark glazing between the windows
      for (let i = 0; i + 1 < windows.length; i++) paint(m, TRAILER, X, s, "glazing", rect(windows[i]![1] + 0.004, windows[i + 1]![0] - 0.004, WINDOW_Y[0], WINDOW_Y[1]), 0.004);
    }
  });
  m.scope("lines", () => {
    // the roof's gutter, the ends' joints
    paint(m, TRAILER, X, s, "seam", rect(0, L, COACH_EDGE, COACH_EDGE + 0.01), 0.004);
    for (const d of [L - 0.3, 0.3]) if (door || (d > 1 ? beside === "front" : beside === "rear")) paint(m, TRAILER, X, s, "seam", rect(d - 0.005, d + 0.005, BODY.A + 0.12, COACH.S), 0.0065);
  });
  if (door) m.scope("door marks", () => {
    const [a, b] = DOOR;
    outline(m, TRAILER, X, s, "seam", plaque(a - 0.04, b + 0.04, DOOR_Y[0] - 0.02, DOOR_Y[1] + 0.035, 0.05), 0.014, 0.0075);
    paint(m, TRAILER, X, s, "slot", rect(a - 0.06, b + 0.08, DOOR_Y[1] + 0.07, DOOR_Y[1] + 0.09), 0.009);
    // the display and the button ahead of the door
    paint(m, TRAILER, X, s, "slot", plaque(0.4, 0.72, 2.2, 2.42, 0.03), 0.0075);
    paint(m, TRAILER, X, s, "rail", plaque(0.52, 0.64, 1.72, 1.84, 0.035), 0.0075);
  });
}

export function coachFittings(m: MeshBuilder, X: At, car: { length: number; trucks: readonly number[] }, beside: Beside, reach: number, p: NosePaint): void {
  const L = car.length, C = COACH.C, own = beside === "none";
  const lone = car.trucks[0]! < 1, front = beside === "front" || beside === "both" || lone ? car.trucks[0]! : -0.25, rear = beside === "rear" || beside === "both" || lone ? car.trucks[1]! : L + 0.25;
  const [a, b] = [front + reach, rear - reach];
  const cuts: Pt[] = ([[0, front - reach], [a, b], [rear + reach, L]] as Pt[]).filter((q) => q[1] - q[0] > 0.05);
  const windows = beside === "rear" ? turnedSpans(WINDOWS) : beside === "both" ? WINDOWS_BOTH : WINDOWS;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => coachSide(m, X, s, windows, beside, L, cuts, p));
  if (beside === "front" || beside === "both") m.scope("front equipment", () => besideEnd(m, X, (d) => d));
  if (beside === "rear" || beside === "both") m.scope("rear equipment", () => besideEnd(m, X, (d) => L - d));
  m.scope("underfloor", () => {
    // the low floor's dark pan between the axles
    const w = 1.32, lo = 0.3, y = BODY.B + 0.002, u0 = a + 0.05, u1 = b - 0.05;
    m.slab("under", [[X(u0), y, w], [X(u1), y, w], [X(u1 - 0.2), lo, w], [X(u0 + 0.2), lo, w]], [0, 0, -2 * w]);
    for (const s of [1, -1]) for (let k = 1; k < 6; k++) { const x = X(u0 + ((u1 - u0) * k) / 6); block(m, "slot", x - 0.05, x + 0.05, lo + 0.04, BODY.B - 0.03, ...side(s, w - 0.01, w + 0.03)); }
    for (const [q, r] of [[0.05, front - reach - 0.05], [rear + reach + 0.05, L - 0.05]] as Pt[]) if (r - q > 0.3) block(m, "under", ...span(X(q), X(r)), 0.36, y, -1.3, 1.3);
  });
  m.scope("roof", () => {
    for (const s of [1, -1]) for (const d of [2.6, 5.2, 7.7, 10.2]) if (own || (beside === "front" ? d > RAISED : beside === "rear" && d < L - RAISED)) paint(m, TRAILER, X, s, "roofSeam", rect(d - 0.008, d + 0.008, COACH_EDGE + 0.02, C), 0.006);
    // the low cover of the air conditioning
    const at = beside === "rear" ? L - 11.3 : beside === "both" ? L / 2 : 11.3;
    const ring = (h: number, z: number): Ring => [[X(at) - h, -z], [X(at) - h, z], [X(at) + h, z], [X(at) + h, -z]];
    m.loft("roofG", ring(0.95, 0.72), C - 0.09, ring(0.8, 0.58), C + 0.1);
    for (const z of [-0.3, 0, 0.3]) block(m, "roofSeam", X(at) - 0.6, X(at) + 0.6, C + 0.095, C + 0.11, z - 0.05, z + 0.05);
  });
}

// ---------------------------------------------------------------------------
// the power car's bogie

export const BOGIE = { half: 1.4, r: 0.46 } as const;

/** The power car's bogie: the frame outside the wheels, a coil spring either side of each axle box, the thick yaw dampers end to end on their brackets, upright dampers at the bolster. */
export function drawPowerBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, N = 20, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx;
    m.sweep("steel", "z", ngon(8, 0.09, 0, x, ay), -0.95, ngon(8, 0.09, 0, x, ay), 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[0, 0.8], [0.45, 0.82], [0.8, 0.94], [half + 0.5, 0.94]], low: Pt[] = [[0, 0.42], [0.45, 0.45], [0.8, 0.77], [half + 0.5, 0.8]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const t = at(top), l = at(low), x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.93, 1.1)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.93, 1.1));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.18, Math.PI / 8, x, ay), side(s, 0.88, 1.18));
          extrude(m, "steel", "z", ngon(10, 0.11, 0, x, ay), side(s, 1.18, 1.21));
          const arm: Ring = [[x - 0.5, 0.36], [x + 0.5, 0.36], [x + 0.5, 0.46], [x + 0.16, 0.54], [x - 0.16, 0.54], [x - 0.5, 0.46]];
          extrude(m, "axleBox", "z", arm, side(s, 0.92, 1.12));
        });
        m.scope("primary suspension", () => {
          for (const q of [-0.34, 0.34]) {
            const ring = (rr: number): Ring => ngon(6, rr, 0, x + q, s * 1.03);
            for (let k = 0; k < 3; k++) m.prism("rubberSpring", ring(k % 2 ? 0.095 : 0.13), 0.455 + k * 0.115, 0.57 + k * 0.115);
          }
          // the damper beside the outer spring
          m.rod("damper", [x + e * 0.5, 0.42, s * 1.2], [x + e * 0.5, 0.88, s * 1.2], 0.045, 6);
          block(m, "bogieFrame", ...span(x + e * 0.45, x + e * 0.55), 0.82, 0.92, ...side(s, 1.09, 1.23));
          block(m, "axleBox", ...span(x + e * 0.4, x + e * 0.54), 0.37, 0.45, ...side(s, 1.1, 1.22));
        });
        // the yaw damper from the body's bracket to the frame's end
        m.rod("damper", [xc + e * 0.18, 0.88, s * 1.28], [xc + e * 0.62, 0.86, s * 1.28], 0.07, 8);
        m.rod("steel", [xc + e * 0.62, 0.86, s * 1.28], [xc + e * 0.92, 0.85, s * 1.28], 0.035, 6);
        block(m, "bogieFrame", ...span(xc + e * 0.88, xc + e * 0.95), 0.76, 0.93, ...side(s, 1.09, 1.33));
      }
      block(m, "bogieFrame", xc - 0.18, xc + 0.18, 0.78, 1.18, ...side(s, 1.14, 1.34));
      m.rod("damper", [xc + 0.3, 0.46, s * 1.18], [xc + 0.3, 0.8, s * 1.18], 0.055, 8);
      block(m, "bogieFrame", xc + 0.23, xc + 0.37, 0.42, 0.5, ...side(s, 1.09, 1.24));
      block(m, "bogieFrame", xc + 0.17, xc + 0.37, 0.78, 0.87, ...side(s, 1.09, 1.24));
      // the air springs over the frame's middle
      m.prism("rubberSpring", ngon(10, 0.27, 0, xc, s * 0.92), 0.79, 1.02);
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.16, xc + dx + 0.16, 0.5, 0.79, -0.95, 0.95);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(10, 0.25, 0, xc + e * (half - 0.58), 0.52);
      m.sweep("bogieFrame", "z", q, -0.55, q, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.28, 0, xc + e * half, ay), [0.36, 0.52]);
    }
  });
}
