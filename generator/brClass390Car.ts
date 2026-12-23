// The Class 390 Pendolino's cars behind the nose (brClass390Nose.ts): the skirts with their raked bays
// over the bogies, the liveries' fields on the folded sides, the door joints and lamps, the roof with
// the cab shell's tail, the well behind it and the louvred equipment, the pantograph's gear, and the
// tilting bogies. Measured on the sides rectified with the cameras fitted to 390 136 at Rugeley, 390 013
// at Stoke-on-Trent and 390 005 (docs/models/uk-trains.md). Body d runs from the coach body's front
// end: the end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BAY, BODY, CANT, HEM, JOIN, markAt, word } from "./brClass390Nose.ts";

type At = (d: number) => number;
export interface Car390 { end: boolean; length: number; trucks: readonly number[] }

/** The roof's arc over crown C, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number, C: number = BODY.C): Pt => { const a = (k / BODY.arc) * (Math.PI / 2); return [BODY.S + (C - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.max(0, Math.cos(a))]; };
/** The side by height: the skirt from its edge to the body's foot, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
/** Loose painted triangles [d, y]. */
function decal(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0, s]);
}
/** A field between two edges [y, d], each a line by height, painted in the strips their points make. */
function field(m: MeshBuilder, X: At, s: number, mat: string, front: readonly Pt[], back: readonly Pt[], y0: number, y1: number, proud = 0.004): void {
  const ys = [...new Set([y0, y1, ...[...front, ...back].map((p) => p[0]).filter((y) => y > y0 + 1e-4 && y < y1 - 1e-4)])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    paint(m, X, s, mat, [[edgeAt(front, a), a], [edgeAt(back, a), a], [edgeAt(back, b), b], [edgeAt(front, b), b]], proud);
  }
}

/** A car's rear end painted from an edge back, in two tables under and over height `at`, left open at its door. */
function rearField(m: MeshBuilder, X: At, s: number, mat: string, low: readonly Pt[], top: readonly Pt[], at: number, door: Pt, L: number): void {
  const [a, b] = door, ahead: Pt[] = [[0, a], [9, a]], [y0, y1] = DOOR_Y;
  field(m, X, s, mat, low, ahead, BODY.A, at);
  field(m, X, s, mat, top, ahead, at, CANT[0]);
  field(m, X, s, mat, top, [[0, L], [9, L]], CANT[1], 3.411);
  paint(m, X, s, mat, rect(a, b, BODY.A, y0));
  paint(m, X, s, mat, rect(a, b, y1, CANT[0]));
  paint(m, X, s, mat, rect(b, L, BODY.A, CANT[0]));
  // the paint's edge at the doorway, closed
  const e = Math.sign(X(0) - X(1));
  for (const [y0, y1] of [[BODY.A, BODY.Y], [BODY.Y, CANT[0]]] as const) {
    const at = (y: number, o: number): Vec3 => [X(b), y, s * (zAt(y) + o)];
    m.facets(mat, [at(y0, -0.004), at(y1, -0.004), at(y1, 0.0045), at(y0, -0.004), at(y1, 0.0045), at(y0, 0.0045)], [e, 0, 0]);
  }
}

// ---------------------------------------------------------------------------
// layout (body d)

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const tip = (d: number): number => r4(d - JOIN);
/** Edges and points measured from the tip. */
const byTip = (t: readonly Pt[]): Pt[] => t.map(([y, d]): Pt => [y, tip(d)]);
/** n windows w wide from d0, `pitch` apart. */
const row = (d0: number, n: number, pitch: number, w: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [r4(d0 + i * pitch), r4(d0 + i * pitch + w)]);

export const DOOR_Y: Pt = [1.24, 3.2];
/** The end car's doors, behind the cab and at the inner end; the first-class car's five windows, the standard car's six. */
export const END_DOORS: readonly Pt[] = [[tip(8.36), tip(9.46)], [tip(22.94), tip(24.04)]];
export const END_WINDOWS: readonly Pt[] = row(tip(9.98), 5, 2.08, 1.32);
export const REAR_WINDOWS: readonly Pt[] = row(tip(10.41), 6, 2.07, 1.32);
/** An intermediate car: a door at each end and eight windows between them. */
export const MID_DOORS: readonly Pt[] = [[0.45, 1.55], [21.85, 22.95]];
export const MID_WINDOWS: readonly Pt[] = row(4.58, 8, 2.01, 1.28);
export const WINDOW_Y: Pt = [2.06, 2.76];

// ---------------------------------------------------------------------------
// the skirts

/** A bay's two edges round a bogie at c: `out` the way to the car's nearer end; top and foot. */
const bayOf = (c: number, length: number): { top: Pt; low: Pt } =>
  c < length / 2 ? { top: [c - 2.05, c + BAY.top[1]], low: [c - 2.2, c + BAY.low[1]] } : { top: [c - BAY.top[1], c + 2.05], low: [c - BAY.low[1], c + 2.2] };

/** The skirts under the body, open over the bogies in bays whose edges rake, the bays' walls and the floor between them. */
function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.05, [low, top, foot] = [HEM[2]![0], BAY.y, BODY.B], bend = HEM[1]![0];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const bays = trucks.map((c) => bayOf(c, length));
  const edge = (b: { top: Pt; low: Pt }, k: 0 | 1, y: number): number => b.low[k] + ((Math.min(y, top) - low) / (top - low)) * (b.top[k] - b.low[k]);
  const strip = (mat: string, y0: number, y1: number, cut: boolean): void => {
    let from: ((y: number) => number) = () => 0;
    const spans: Array<[(y: number) => number, (y: number) => number]> = [];
    if (cut) for (const b of bays) { spans.push([from, (y) => edge(b, 0, y)]); from = (y) => edge(b, 1, y); }
    spans.push([from, () => length]);
    for (const [a, b] of spans) for (const s of [1, -1]) quad(mat, [X(a(y0)), y0, s * zAt(y0)], [X(b(y0)), y0, s * zAt(y0)], [X(b(y1)), y1, s * zAt(y1)], [X(a(y1)), y1, s * zAt(y1)], [0, -0.3, s]);
  };
  m.scope("skirts", () => {
    strip("slot", top, foot, false);
    strip("skirtG", bend, top, true);
    strip("skirtG", low, bend, true);
    // the bays: end walls across the car, the skin's thickness over the opening
    const wall = (b: { top: Pt; low: Pt }, k: 0 | 1, w: number): void => {
      const rows: Pt[] = [[foot, edge(b, k, top)], [top, edge(b, k, top)], [bend, edge(b, k, bend)], [low, edge(b, k, low)]];
      for (let i = 0; i < 3; i++) { const [p, q] = [rows[i]!, rows[i + 1]!]; quad("under", [X(p[1]), p[0], zAt(p[0])], [X(p[1]), p[0], -zAt(p[0])], [X(q[1]), q[0], -zAt(q[0])], [X(q[1]), q[0], zAt(q[0])], [w * e, -0.2, 0]); }
    };
    for (const b of bays) {
      const [a, c] = b.top;
      wall(b, 0, -1);
      wall(b, 1, 1);
      for (const s of [1, -1]) {
        quad("under", [X(a), foot, s * (zAt(foot) - T)], [X(c), foot, s * (zAt(foot) - T)], [X(c), top, s * (zAt(top) - T)], [X(a), top, s * (zAt(top) - T)], [0, 0, -s]);
        quad("under", [X(a), top, s * zAt(top)], [X(c), top, s * zAt(top)], [X(c), top, s * (zAt(top) - T)], [X(a), top, s * (zAt(top) - T)], [0, -1, 0]);
      }
    }
    // the floor between the bays, and the ends
    let from = 0;
    const z = HEM[2]![1];
    for (const b of [...bays, null]) {
      const to = b === null ? length : b.low[0];
      if (to > from) quad("under", [X(from), low, z], [X(to), low, z], [X(to), low, -z], [X(from), low, -z], [0, -1, 0]);
      if (b !== null) from = b.low[1];
    }
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let k = 0; k < 2; k++) {
      const [p, q] = [HEM[k]!, HEM[k + 1]!];
      quad("under", [X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]);
    }
  });
}

/** What the skirts between the bogies carry: the equipment's flaps raked as the bays are, their louvres, the pale brackets at the sill. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, trucks: readonly number[], end: boolean): void {
  const first = end ? tip(NOSE_REAR) : bayOf(trucks[0]!, length).top[1], last = bayOf(trucks[trucks.length - 1]!, length).top[0];
  const span = last - first, n = Math.round(span / 1.05), w = span / n;
  for (let i = 1; i < n; i++) {
    const d = first + i * w;
    if (i % 2) paint(m, X, s, "skirtSeam", [[d - 0.03, 0.42], [d - 0.018, 0.42], [d + 0.132, 1.04], [d + 0.12, 1.04]], 0.004);
    // the louvred panels stand together in the car's rear half (Rugeley), the plain flaps ahead of them
    if (i >= n * (end ? 0.4 : 0.3) && i <= n * 0.85) paint(m, X, s, "skirtPanel", [[d + 0.1, 0.5], [d + 0.7, 0.5], [d + 0.78, 0.9], [d + 0.18, 0.9]], 0.004);
    else paint(m, X, s, "skirtPanel", rect(d + 0.3, d + 0.62, 0.93, 0.955), 0.004);
  }
  for (const c of trucks) for (const d of bayOf(c, length).top) if (d > 0.3 && d < length - 0.3) {
    // the lifting brackets over the bays' edges
    paint(m, X, s, "skirtPanel", [[d - 0.05, 1.078], [d + 0.07, 1.078], [d + 0.06, 1.15], [d - 0.03, 1.15]], 0.006);
  }
}
/** The nose's bay ends here (tip d): the skirt behind it is the car's. */
const NOSE_REAR = 7.4;

// ---------------------------------------------------------------------------
// the liveries on the sides

export type Livery390 = "virgin" | "avanti";

/** Avanti, the end car: the navy's front edge, its end over the windows, the white end's edge with its step under the windows. */
const NAVY: readonly Pt[] = byTip([[1.11, 12.2], [1.52, 11.5], [1.84, 10.8], [2.06, 10.2], [2.5, 10.0], [2.8, 9.8], [CANT[0], 9.7]]);
const NAVY_END: readonly Pt[] = byTip([[2.69, 18.5], [2.92, 18.36], [CANT[0], 18.27]]);
const WHITE_LOW: readonly Pt[] = byTip([[1.11, 18.93], [1.43, 18.82], [1.78, 18.67], [2.03, 18.95]]);
const WHITE_TOP: readonly Pt[] = byTip([[2.03, 19.74], [2.36, 19.8], [2.7, 19.92], [2.96, 20.36], [CANT[0], 20.97], [3.42, 21.1]]);
/** Avanti, an intermediate car: the teal's front edge under and over the window band. */
const TEAL_LOW: readonly Pt[] = [[1.11, 14.85], [1.4, 14.95], [1.65, 14.95], [2.02, 14.82]];
const TEAL_TOP: readonly Pt[] = [[2.8, 14.95], [CANT[0], 15.35], [3.42, 15.55]];
const CORAL_TOP: readonly Pt[] = [[2.8, 14.0], [CANT[0], 13.1], [3.42, 12.85]];


function liverySide(m: MeshBuilder, X: At, s: number, car: Car390, livery: Livery390): void {
  const { end, length: L } = car, run = s * Math.sign(X(0) - X(1)) < 0;
  /** A word on the side, u from its left end as it reads. */
  const text = (mat: string, d0: number, w: number, y: number, tris: readonly Pt[]): void => decal(m, X, s, mat, tris.map(([u, v]): Pt => [run ? d0 + u : d0 + w - u, y + v]), 0.007);
  if (livery === "virgin") {
    // the dark panel all the windows lie in, silver doors at its ends
    const w = end ? null : MID_WINDOWS;
    const [a, b] = w ? [w[0]![0] - 0.16, w[w.length - 1]![1] + 0.16] : [END_WINDOWS[0]![0] - 0.14, REAR_WINDOWS[REAR_WINDOWS.length - 1]![1] + 0.1];
    m.scope("window panel", () => paint(m, X, s, "vPanel", [[a + 0.02, 1.99], [b - 0.02, 1.99], [b, 2.03], [b, 2.79], [b - 0.02, 2.83], [a + 0.02, 2.83], [a, 2.79], [a, 2.03]], 0.004));
    m.scope("red cantrail", () => paint(m, X, s, "vRed", rect(0, L, CANT[1], 3.411)));
  } else if (end) {
    m.scope("fields", () => {
      field(m, X, s, "avNavy", NAVY, WHITE_LOW, BODY.A, 2.03);
      field(m, X, s, "avNavy", NAVY, WHITE_TOP, 2.03, 2.7);
      field(m, X, s, "avNavy", NAVY, NAVY_END, 2.7, CANT[0]);
      rearField(m, X, s, "avWhite", WHITE_LOW, WHITE_TOP, 2.03, END_DOORS[1]!, L);
      paint(m, X, s, "avCoral", [[tip(17.5), BODY.A], [tip(18.93), BODY.A], [tip(18.82), 1.43], [tip(18.67), 1.78]], 0.0055);
    });
    m.scope("small name", () => text("avWhite", tip(14.03), 2.2, 1.585, word("AVANTI WEST COAST", 2.2, 0.12, 0.028)));
  } else {
    m.scope("fields", () => {
      const [a, b] = [2.5, MID_WINDOWS[7]![1] + 0.14];
      // the band ends at the teal's own edge behind the last window
      rearField(m, X, s, "avTeal", TEAL_LOW, [[2.02, b], [2.7999, b], [2.8, 14.95], ...TEAL_TOP.slice(1)], 2.02, MID_DOORS[1]!, L);
      field(m, X, s, "avCoral", CORAL_TOP, TEAL_TOP, 2.8, CANT[0]);
      field(m, X, s, "avCoral", CORAL_TOP, TEAL_TOP, CANT[1], 3.411);
      paint(m, X, s, "avBand", [[a + 0.03, 2.02], [b, 2.02], [b, 2.8], [a + 0.03, 2.8], [a, 2.76], [a, 2.06]]);
    });
    m.scope("mark", () => decal(m, X, s, "avCoral", markAt(20.9, 1.98, 0.75), 0.007));
    m.scope("small name", () => text("avGrey", 4.35, 2.2, 1.6, word("AVANTI WEST COAST", 2.2, 0.12, 0.024)));
  }
}

/** The joints, gutters and lamps round the doors, the body's own small marks. */
function doorFrames(m: MeshBuilder, X: At, s: number, car: Car390, livery: Livery390): void {
  const { end, length: L } = car;
  m.scope("door frames", () => {
    for (const [a, b] of end ? END_DOORS : MID_DOORS) {
      const [y0, y1] = DOOR_Y, inner = (a + b) / 2 < L / 2 && !(end && a < 3) ? 1 : -1;
      for (const r of [rect(a - 0.022, a, y0 - 0.01, y1), rect(b, b + 0.022, y0 - 0.01, y1), rect(a - 0.022, b + 0.022, y1, y1 + 0.022), rect(a, b, y0 - 0.02, y0)]) paint(m, X, s, "panelSeam", r, 0.012);
      // the door's button beside it, the orange lamp over it, the sill bracket under it
      const d = inner > 0 ? b + 0.2 : a - 0.2;
      paint(m, X, s, "slot", rect(d - 0.035, d + 0.035, 1.98, 2.1), 0.009);
      paint(m, X, s, "markPale", rect(d - 0.045, d + 0.045, 1.4, 1.52), 0.009);
      if (!end || a > 3) paint(m, X, s, livery === "virgin" ? "markPale" : "avWhite", rect(a - 0.075, a - 0.022, y0 - 0.01, y1), 0.0075);
    }
  });
  m.scope("small marks", () => {
    // the vent slot high on the side
    const d = end ? tip(13.6) : 13.0;
    paint(m, X, s, "slot", rect(d, d + 0.09, 3.04, 3.2), 0.009);
  });
}

// ---------------------------------------------------------------------------
// roof

/** The crown behind the cab's shell: a shallow well, then the equipment's housing rising to the roof [body d, y]. */
export const CROWN: readonly Pt[] = [[0, 3.74], [0.75, 3.74], [1.05, 3.785], [1.6, BODY.C]];
/** The arc's folds from the crown out over crown C, the height of its facets at half width z. */
const arcZ: readonly number[] = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => arcAt(k)[1]);
function roofY(z: number, C: number): number {
  for (let k = 8; k > 0; k--) { const [p, q] = [arcAt(k, C), arcAt(k - 1, C)]; if (z <= q[1]) return p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); }
  return BODY.S;
}

/** A patch over the roof's arc: half widths z0..z1 on side s, from d[0]..d[1] at z0 to d[2]..d[3] at z1, `proud` off it. */
function onRoof(m: MeshBuilder, X: At, end: boolean, mat: string, s: number, z0: number, z1: number, d: readonly [number, number, number, number], proud: number): void {
  const zs = [z0, ...arcZ.filter((z) => z > z0 + 1e-4 && z < z1 - 1e-4), z1];
  const crown = (q: number): number => (end ? edgeAt(CROWN, q) : BODY.C);
  // off the arc along its own normal, so that patches meet over its folds
  const lean = (z: number): Pt => { const H = BODY.C - BODY.S, w = BODY.W * BODY.lean, t = Math.min(1, z / w), ny = Math.sqrt(1 - t * t) / H, nz = t / w, l = Math.hypot(ny, nz); return [(ny / l) * 1.03, (nz / l) * 1.03]; };
  for (let i = 0; i + 1 < zs.length; i++) {
    const [a, b] = [zs[i]!, zs[i + 1]!];
    const at = (z: number, r: 0 | 1): number => d[r]! + (d[r + 2]! - d[r]!) * ((z - z0) / (z1 - z0));
    const lo = Math.min(at(a, 0), at(b, 0)), hi = Math.max(at(a, 1), at(b, 1));
    // cut at the crown's own folds
    const cuts = end ? CROWN.map((p) => p[0]).filter((q) => q > lo + 1e-4 && q < hi - 1e-4) : [];
    const ds = [lo, ...cuts, hi];
    for (let j = 0; j + 1 < ds.length; j++) {
      const on = (z: number, q: number): Vec3 => { const e = Math.max(at(z, 0), Math.min(at(z, 1), q)); return [X(e), roofY(z, crown(e)) + proud * lean(z)[0], s * (z + proud * lean(z)[1])]; };
      const p = [on(a, ds[j]!), on(a, ds[j + 1]!), on(b, ds[j + 1]!), on(b, ds[j]!)] as [Vec3, Vec3, Vec3, Vec3];
      const tris: Vec3[] = [];
      if (Math.abs(p[0][0] - p[1][0]) > 1e-4) tris.push(p[0], p[1], p[2]);
      if (Math.abs(p[2][0] - p[3][0]) > 1e-4) tris.push(p[0], p[2], p[3]);
      if (tris.length) m.facets(mat, tris, [0, 1, s * 0.4]);
    }
  }
}

function roof(m: MeshBuilder, X: At, car: Car390): void {
  const { end, length: L } = car;
  const patch = (mat: string, z0: number, z1: number, d0: number, d1: number, proud = 0.005): void => { for (const s of [1, -1]) onRoof(m, X, end, mat, s, z0, z1, [d0, d1, d0, d1], proud); };
  if (end) m.scope("cab shell tail", () => {
    // the dome's shell runs back in a point on each side of the well behind it, dark under its edge
    for (const s of [1, -1]) {
      onRoof(m, X, true, "domeG", s, 0.42, 1.06, [0, 0.12, 0, 0.95], 0.004);
      onRoof(m, X, true, "slot", s, 0.42, 1.0, [0.12, 0.3, 0.87, 0.95], 0.006);
      onRoof(m, X, true, "slot", s, 0, 0.42, [0, 0.16, 0, 0.16], 0.005);
      onRoof(m, X, true, "grille", s, 0.08, 0.36, [0.32, 0.72, 0.32, 0.72], 0.005);
      onRoof(m, X, true, "roofSeam", s, 0.5, 0.52, [1.2, 4.2, 1.2, 4.2], 0.004);
    }
  });
  m.scope("roof seams", () => {
    patch("roofSeam", 0.985, 1.0, end ? 1.3 : 0.05, L - 0.05, 0.004);
    for (const d of end ? [2.2, 6.4, 10.6, 13.7] : [2.9, 6.9, 10.9, 14.4, 18, 21]) patch("roofSeam", 0.02, 0.985, d, d + 0.02, 0.0045);
  });
  m.scope("louvres", () => {
    // each side of the crown three dark intakes over a long one, and one group across the middle
    const g = end ? tip(11.9) : 12.35;
    for (const [d0, d1, z0, z1] of [[0, 0.42, 0.26, 0.74], [0.5, 0.92, 0.2, 0.8], [1.0, 1.36, 0.26, 0.74]] as const) patch("grille", z0, z1, g + d0, g + d1);
    const c = g + 2.7;
    for (let i = 0; i < 4; i++) patch("grille", 0, 0.56, c + i * 0.58, c + i * 0.58 + 0.46);
    patch("roofSeam", 0.86, 0.89, g - 0.5, g + 3.8, 0.004);
  });
  m.scope("aerials", () => {
    for (const d of end ? [L - 1.6] : [1.6]) block(m, "aerial", X(d) - 0.12, X(d) + 0.12, BODY.C - 0.03, BODY.C + 0.05, -0.05, 0.05);
  });
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: Car390, livery: Livery390): void {
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0);
  skirts(m, X, car.length, trucks);
  if (car.end) noseJoint(m, X, livery === "virgin" ? "vSilver" : "avTeal"); else endFrame(m, X, 0, 1);
  endFrame(m, X, car.length, -1);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    liverySide(m, X, s, car, livery);
    doorFrames(m, X, s, car, livery);
    m.scope("skirt marks", () => skirtMarks(m, X, s, car.length, trucks, car.end));
  });
  m.scope("roof", () => roof(m, X, car));
}

/** The dark frame of an inner end, round the gangway: what shows in the joint between two cars. */
function endFrame(m: MeshBuilder, X: At, d: number, out: number): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("end frame", () => {
    const ring: Pt[] = [[BODY.B + 0.005, BODY.W * BODY.wl], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[2, 4, 6, 8].map((k) => arcAt(k))], tris: Vec3[] = [];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[y0, z0], [y1, z1]] = [ring[i]!, ring[i + 1]!];
      const at = (y: number, z: number, q: number): Vec3 => [X(d - out * 0.004), 1.9 + (y - 1.9) * (y > 1.9 ? q : 1), s * z * q];
      const [a, b, c, f] = [at(y0, z0, 1.004), at(y1, z1, 1.004), at(y1, z1, 0.62), at(y0, z0, 0.62)];
      tris.push(a, b, c, a, c, f);
      // its edges back to the body's end
      const back = (p: Vec3): Vec3 => [X(d + out * 0.004), p[1], p[2]], n: Vec3 = [0, z0 - z1, s * (y1 - y0)];
      const [g, h] = [back(at(y1, z1, 0.996)), back(at(y0, z0, 0.996))];
      m.facets("bellows", [a, b, g, a, g, h], n);
      m.facets("bellows", [f, c, back(c), f, back(c), back(f)], [0, -n[1], -n[2]]);
    }
    m.facets("bellows", tris, [out * e, 0, 0]);
  });
}

/** A flange behind the nose's joint, where its facets stand a little inside the car's. */
function noseJoint(m: MeshBuilder, X: At, mat: string): void {
  const e = Math.sign(X(0) - X(1)), C = CROWN[0]![1];
  m.scope("nose joint", () => {
    const ring: Pt[] = [...SIDE.slice(0, 6), ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => arcAt(k, C))], tris: Vec3[] = [];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[y0, z0], [y1, z1]] = [ring[i]!, ring[i + 1]!], k = 0.96, o = 1.9;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const [a, b, c, d] = [at(y0, z0, 0.9995), at(y1, z1, 0.9995), at(y1, z1, k), at(y0, z0, k)];
      tris.push(a, b, c, a, c, d);
    }
    m.facets(mat, tris, [e, 0, 0]);
    m.facets("under", tris.map(([x, y, z]): Vec3 => [x - e * 0.003, y, z]), [-e, 0, 0]);
  });
}

/** The pantograph car's gear beside the arm: insulators, the busbar, the breaker. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("grille", [px, C - 0.12, z], [px, C + 0.02, z], 0.08, 8);
    for (let k = 0; k < 3; k++) m.rod("insulator", [px, C + 0.03 + k * 0.055, z], [px, C + 0.06 + k * 0.055, z], 0.075, 8);
    m.rod("insulator", [px, C + 0.01, z], [px, C + h, z], 0.04, 6);
  };
  for (const px of [x + 1.9, x + 3.1, x - 1.9]) post(px, 0.4, 0.25);
  post(x + 1.9, -0.4, 0.25);
  m.rod("pantograph", [x + 3.15, C + 0.25, 0.4], [x + 1.2, C + 0.25, 0.4], 0.02, 6);
  m.rod("pantograph", [x + 1.9, C + 0.25, 0.4], [x + 1.9, C + 0.25, -0.4], 0.02, 6);
  block(m, "grille", x + 2.3, x + 2.95, C - 0.12, C + 0.1, -0.65, -0.1);
}

// ---------------------------------------------------------------------------
// the tilting bogie seen in the bays (Rugeley, 390 005): the axle boxes' tall housings each side of the
// tilting bolster's stepped bracket under the sill, coil springs in the housings, the vertical dampers
// at the outer ends and the long yaw damper low across the middle; 0.85 m wheels, 2.7 m apart

export const BOGIE = { half: 1.35, r: 0.425 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side beam: level over the axles, stepped down between them
      const top: Pt[] = [[0, 0.62], [0.42, 0.64], [0.62, 0.79], [half + 0.36, 0.79], [half + 0.46, 0.72]];
      const low: Pt[] = [[0, 0.44], [0.44, 0.46], [0.66, 0.56], [half + 0.36, 0.56], [half + 0.46, 0.6]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        const span = (a: number, b: number): [number, number] => (e > 0 ? [xc + a, xc + b] : [xc - b, xc - a]);
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.88, 1.04)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.88, 1.04));
        m.scope("housing", () => {
          // the open box over the axle: its lid, its cheeks, the dark inside
          block(m, "bogieFrame", ...span(0.6, half + 0.4), 0.795, 0.835, ...side(s, 0.86, 1.13));
          block(m, "bogieFrame", ...span(0.68, 1.02), 0.6, 0.794, ...side(s, 1.045, 1.1));
          block(m, "axleBox", ...span(half + 0.3, half + 0.4), 0.34, 0.794, ...side(s, 1.045, 1.12));
        });
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.86, 1.08));
          extrude(m, "damper", "z", ngon(8, 0.12, 0, x, ay), side(s, 1.08, 1.115));
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.1], [xc + e * 0.68, 0.6], [xc + e * 0.68, 0.44]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.06));
        });
        m.scope("primary suspension", () => {
          const sx = xc + e * (half - 0.16), at2 = (y0: number, y1: number, q: number, mat: string): void => { const g = ngon(6, q, 0, sx, s * 1.1); m.cap(mat, g, y0, false); m.prism(mat, g, y0, y1); };
          for (let k = 0; k < 3; k++) at2(0.566 + k * 0.075, 0.566 + k * 0.075 + 0.045, 0.1, "damper");
          at2(0.5, 0.794, 0.065, "spring");
          m.rod("damper", [x + e * 0.2, 0.36, s * 1.16], [x + e * 0.2, 0.62, s * 1.16], 0.048, 6);
          m.rod("axleBox", [x + e * 0.2, 0.62, s * 1.16], [x + e * 0.2, 0.8, s * 1.16], 0.03, 6);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...span(half - 0.62, half - 0.5), 0.36, 0.56, ...side(s, 0.68, 0.88));
      }
      m.scope("bolster bracket", () => {
        // the tilting bolster's end: the plate under the sill, the step under it, the bracket tapering to the frame
        block(m, "rail", xc - 1.12, xc + 0.6, 1.035, 1.062, ...side(s, 0.9, 1.13));
        block(m, "bogieFrame", xc - 0.7, xc + 0.16, 0.94, 1.034, ...side(s, 0.8, 1.1));
        const b: Ring = [[xc - 0.44, 0.5], [xc - 0.06, 0.62], [xc + 0.1, 0.939], [xc - 0.64, 0.939]];
        extrude(m, "bogieFrame", "z", b, side(s, 0.82, 1.075));
      });
      m.scope("yaw damper", () => {
        m.rod("damper", [xc + 0.3, 0.34, s * 1.12], [xc - 0.62, 0.38, s * 1.12], 0.07, 8);
        m.rod("axleBox", [xc - 0.62, 0.38, s * 1.12], [xc - 1.0, 0.4, s * 1.12], 0.04, 6);
        block(m, "axleBox", xc + 0.3, xc + 0.42, 0.26, 0.56, ...side(s, 1.0, 1.17));
        block(m, "axleBox", xc - 1.1, xc - 0.98, 0.3, 0.6, ...side(s, 1.0, 1.17));
        m.rod("damper", [xc + 0.44, 0.5, s * 1.13], [xc - 0.3, 0.55, s * 1.13], 0.05, 6);
      });
    }
    for (const dx of [-0.36, 0.36]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.42, 0.61, -0.93, 0.93);
    block(m, "bogieFrame", xc - 0.2, xc + 0.2, 0.7, 1.0, -0.79, 0.79);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) for (const dx of [-0.42, 0.42]) {
      m.cap("spring", ngon(8, 0.13, 0, xc + dx, s * 0.62), 0.6, false);
      m.prism("spring", ngon(8, 0.13, 0, xc + dx, s * 0.62), 0.6, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.22, 0, xc + e * (half - 0.45), 0.5);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.25, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
