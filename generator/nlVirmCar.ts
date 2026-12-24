// The VIRM's cars behind the cab front (nlVirmNose.ts): the paint, windows and doors laid on the folded
// sides, the crew door, the roof's grilles, the steps and the bogies, measured on the photographs in
// assets/ns-virm/SOURCES.md. Two states: `original` (9585, as built: the blue band across the door
// leaves, the upper band the whole train long, sweeping down to the first door) and `modern` (the VIRMm
// 9404 and 9409, refurbished: yellow doors in blue frames, one blue field from door to door, the upper
// blue round the windows only, no small window behind the lower deck's row).
//
// d runs from the front's tip on the end car, from the body's front wall on an intermediate car; v is a
// height on the section at the full crown (the roof over the end sections is the same curve, lower).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { openable, plugMove } from "./doors.ts";
import { at, C, CAB_RISE, CAB_TOP, FLOOR, FOLD, frontHalf, JOIN, S, SECTION, skinPoint } from "./nlVirmNose.ts";

type At = (d: number) => number;
export type VirmState = "original" | "modern";

// ---------------------------------------------------------------------------
// layout (NS's side drawings, "Intercity (VIRM)", 20.85 px/m)

export const LOWER: readonly [number, number] = [1.11, 1.92];
export const UPPER: readonly [number, number] = [3.17, 3.8];
const MID: readonly [number, number] = [1.97, 2.8];
const LOWER_BAND: readonly [number, number] = [1.01, 2.02];
const MID_BAND: readonly [number, number] = [1.87, 2.88];
const UPPER_BAND: readonly [number, number] = [3.12, 3.85];
/** The door's sill, head and half width (1300 mm); the leaf's window: sill, head, width. */
export const DOOR = { y0: 1.12, y1: 3.13, half: 0.65, glass: [1.95, 2.82, 0.28] } as const;

/** One car's side: d of the doors, the window rows, the lower band and the body's end. */
interface CarSide { doors: readonly [number, number]; upper: Pt[]; lower: Pt[]; mid: Pt[]; band: readonly [number, number]; length: number }
/** The end car: the door behind the cab, the double deck, the end section with its door and window. */
export const END: CarSide = {
  doors: [3.52, 22.62],
  upper: [[6.95, 7.53], [7.91, 9.5], [9.88, 11.46], [11.85, 13.43], [13.81, 15.4], [15.78, 17.36], [17.75, 19.33]],
  lower: [[6.95, 7.53], [7.91, 9.5], [9.88, 11.46], [11.85, 13.43], [13.81, 15.4], [15.78, 17.36], [17.75, 18.32]],
  mid: [[24.36, 25.8]], band: [6.43, 20.05], length: 27.28 - 0.25 - 0.07,
};
/** An intermediate car (the first-class pantograph car of the drawing): an end section at each end. */
export const MIDDLE: CarSide = {
  doors: [3.49, 23.0],
  upper: [[6.32, 7.88], [8.45, 10.02], [10.59, 12.16], [12.73, 14.29], [14.77, 16.33], [16.71, 18.28], [18.66, 20.23]],
  lower: [[7.31, 7.88], [8.45, 10.02], [10.59, 12.16], [12.73, 14.29], [14.77, 16.33], [16.71, 18.28], [18.66, 20.23]],
  mid: [[0.85, 2.28], [25.12, 25.69]], band: [6.08, 20.47], length: 26.5,
};
/** The refurbished end car's lower row: its small rear window is panelled over. */
export const MODERN_LOWER: Pt[] = END.lower.slice(0, 6);

/** The lowered roofs over the cars' inner end sections, and the end car's crown rising behind the cab. */
export const WELLS = { C: 4.27, S, ramp: 0.45, end: 4.9, front: 4.13, rear: 4.2, step: 4.0 };
export const CAB_CROWN: Pt[] = [[0, CAB_TOP], [CAB_RISE, C]];

// ---------------------------------------------------------------------------
// shapes on the skin

/** A car's skin: where d lies in the model, whether it carries the cab front. */
interface Skin { X: At; end: boolean; length: number }

function crown(k: Skin, d: number): number {
  const rise = (from: number, len: number): number => at([[len - WELLS.ramp, WELLS.C], [len, C]], from);
  const rear = rise(k.length - d, k.end ? WELLS.end : WELLS.rear);
  return Math.min(rear, k.end ? at(CAB_CROWN, d - JOIN) : rise(d, WELLS.front));
}
/** The skin at d for a height v on the section: [height, half width]. */
function skin(k: Skin, d: number, v: number): Pt {
  const p = skinPoint(v, crown(k, d), k.end ? 1 - (d - JOIN) / CAB_RISE : 0);
  return k.end && d < JOIN ? [p[0], Math.min(p[1], frontHalf(p[0], d))] : p;
}
const cut = (ring: readonly Pt[], axis: 0 | 1, h: number, above: boolean): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const p = above ? a[axis] - h : h - a[axis], q = above ? b[axis] - h : h - b[axis];
    if (p >= -1e-9) out.push([a[0], a[1]]);
    if ((p > 1e-9 && q < -1e-9) || (p < -1e-9 && q > 1e-9)) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
};
const slices = (polys: Pt[][], axis: 0 | 1, hs: readonly number[]): Pt[][] => {
  let rest = polys;
  const out: Pt[][] = [];
  for (const h of hs) {
    const next: Pt[][] = [];
    for (const p of rest) {
      const lo = Math.min(...p.map((q) => q[axis])), hi = Math.max(...p.map((q) => q[axis]));
      if (hi <= h + 1e-6) out.push(p);
      else if (lo >= h - 1e-6) next.push(p);
      else { out.push(cut(p, axis, h, false)); next.push(cut(p, axis, h, true)); }
    }
    rest = next;
  }
  out.push(...rest);
  return out.filter((p) => p.length > 2);
};
const BENDS = [0.61, FOLD, S, 3.8, 4.06, 4.25, 4.45, 4.6];
/** Where the skin bends along the car: round the front's corner and on the roof's ramps. */
function ribs(k: Skin): number[] {
  const out: number[] = k.end ? [1.5, 1.7, 1.95, 2.3, JOIN, JOIN + 1, JOIN + 2] : [WELLS.front - 0.45, WELLS.front - 0.3, WELLS.front - 0.15, WELLS.front];
  const r = k.length - (k.end ? WELLS.end : WELLS.rear);
  out.push(r, r + 0.15, r + 0.3, r + 0.45);
  return out;
}

/** A convex polygon [d, v] laid on side s, `proud` off the skin; `back` draws its inner face. */
function lay(m: MeshBuilder, k: Skin, s: number, mat: string, poly: readonly Pt[], proud: number, back = false): void {
  const vs = poly.map((p) => p[1]), ds = poly.map((p) => p[0]);
  const v0 = Math.min(...vs), v1 = Math.max(...vs), d0 = Math.min(...ds), d1 = Math.max(...ds);
  const parts = slices([poly.map((p): Pt => [p[0], p[1]])], 1, BENDS.filter((h) => h > v0 + 1e-6 && h < v1 - 1e-6));
  // below the shoulder the ramps change nothing
  const cuts = ribs(k).filter((d) => d > d0 + 1e-6 && d < d1 - 1e-6);
  for (const q of parts) {
    const vm = (Math.min(...q.map((p) => p[1])) + Math.max(...q.map((p) => p[1]))) / 2;
    const own = cuts.filter((d) => vm > S || (k.end && d < JOIN + 0.01));
    for (const r of own.length ? slices([q], 0, own) : [q]) {
      const dm = r.reduce((a, p) => a + p[0], 0) / r.length, lo = skin(k, dm, vm - 0.005), hi = skin(k, dm, vm + 0.005);
      const slope = (hi[1] - lo[1]) / (hi[0] - lo[0]);
      // each corner moves out along its own normal, the mean of both sides' on a bend, so that no gap opens there
      const pts = r.map((p): Vec3 => {
        const q = skin(k, p[0], p[1]), a = skin(k, p[0], p[1] - 0.004), b = skin(k, p[0], p[1] + 0.004), g = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [k.X(p[0]), q[0] + ((a[1] - b[1]) / g) * proud, s * (q[1] + ((b[0] - a[0]) / g) * proud)];
      });
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
      m.facets(mat, tris, back ? [0, slope, -s] : [0, -slope, s]);
    }
  }
}
const rect = (d0: number, d1: number, y: readonly [number, number]): Pt[] => [[d0, y[0]], [d1, y[0]], [d1, y[1]], [d0, y[1]]];
/** A rectangle with rounded corners: r at the front (d0), q at the rear (default the same). */
function rounded(d0: number, d1: number, y0: number, y1: number, r: number, q = r, n = 3): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number, number]> = [[d1 - q, y0 + q, -90, q], [d1 - q, y1 - q, 0, q], [d0 + r, y1 - r, 90, r], [d0 + r, y0 + r, 180, r]];
  for (const k of c) {
    if (k[3] < 1e-6) { out.push([k[0], k[1]]); continue; }
    for (let i = 0; i <= n; i++) { const a = ((k[2] + (90 * i) / n) * Math.PI) / 180; out.push([k[0] + k[3] * Math.cos(a), k[1] + k[3] * Math.sin(a)]); }
  }
  return out;
}
/** A line `w` wide along points on the skin. */
function line(m: MeshBuilder, k: Skin, s: number, mat: string, pts: readonly Pt[], w: number, proud: number): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    lay(m, k, s, mat, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], proud);
  }
}
/** Triangles [u, v] read from the left about (d, y) on side s. */
function read(m: MeshBuilder, k: Skin, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  const e = Math.sign(k.X(0) - k.X(1));
  for (let i = 0; i + 2 < tris.length; i += 3) lay(m, k, s, mat, [tris[i]!, tris[i + 1]!, tris[i + 2]!].map((t): Pt => [d - s * e * t[0], y + t[1]]), proud);
}
function text(m: MeshBuilder, k: Skin, s: number, mat: string, word: string, d: number, y: number, h: number, stroke = 0.17): void {
  const w = h * 0.6, gap = h * 0.16;
  read(m, k, s, mat, strokeText(word, -strokeWidth(word, w, gap) / 2, 0, h, w, gap, false, h * stroke).map((t): Pt => [t[0], t[1]]), d, y, 0.0085);
}

// ---------------------------------------------------------------------------
// the sides

const NS_LINES: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[-0.24, -0.2], [-0.35, 0], [-0.2, 0.2], [-0.06, 0.2], [0.13, 0], [0.33, 0]],
  [[0.24, 0.2], [0.35, 0], [0.2, -0.2], [0.06, -0.2], [-0.13, 0], [-0.33, 0]],
];
/** The railway's mark: two arrows running into each other, 0.76 m wide. */
function mark(m: MeshBuilder, k: Skin, s: number, d: number): void {
  m.scope("railway mark", () => {
    const tris: Pt[] = [], t = 0.031;
    for (const l of NS_LINES) for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i]!, b = l[i + 1]!, q = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = ((b[0] - a[0]) / q) * t, uy = ((b[1] - a[1]) / q) * t;
      const p: Pt[] = [[a[0] - ux + uy, a[1] - uy - ux], [b[0] + ux + uy, b[1] + uy - ux], [b[0] + ux - uy, b[1] + uy + ux], [a[0] - ux - uy, a[1] - uy + ux]];
      tris.push(p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!);
    }
    read(m, k, s, "blue", tris, d, 2.64, 0.004);
  });
}

/** The end sections' and the hood's edges in the roof's grey: [d at the shoulder, d at the grey's edge along the double deck]. */
const GREY_EDGE = 4.06;
function originalPaint(m: MeshBuilder, k: Skin, s: number, c: CarSide): void {
  const f = c.doors[0], r = c.doors[1], h = DOOR.half, L = k.length - 0.01;
  m.scope("lower band", () => lay(m, k, s, "blue", rounded(c.band[0], c.band[1], LOWER_BAND[0], LOWER_BAND[1], 0.07), 0.004));
  m.scope("upper band", () => {
    if (!k.end) { lay(m, k, s, "blue", rect(0.01, L, UPPER_BAND), 0.0045); return; }
    // sweeping down to the first door
    lay(m, k, s, "blue", [[6.32, UPPER_BAND[0]], [L, UPPER_BAND[0]], [L, UPPER_BAND[1]], [5.92, UPPER_BAND[1]]], 0.0045);
    lay(m, k, s, "blue", [[f + h, MID_BAND[0]], [f + h + 0.36, MID_BAND[0]], [6.32, UPPER_BAND[0]], [5.92, UPPER_BAND[1]], [f + h, 2.86]], 0.0045);
  });
  m.scope("door bands", () => {
    if (k.end) lay(m, k, s, "blue", rounded(2.5, f - h, MID_BAND[0], MID_BAND[1], 0.09, 0), 0.0045);
    else {
      lay(m, k, s, "blue", rect(0.01, f - h, MID_BAND), 0.0045);
      lay(m, k, s, "blue", rounded(f + h, f + h + 0.46, MID_BAND[0], MID_BAND[1], 0, 0.09), 0.0045);
    }
    lay(m, k, s, "blue", rounded(r - h - 0.46, r - h, MID_BAND[0], MID_BAND[1], 0.09, 0), 0.0045);
    lay(m, k, s, "blue", rect(r + h, L, MID_BAND), 0.0045);
  });
  // the class by the doors and the windows
  const near = k.end ? 4.4 : f + h + 0.23, back = r - h - 0.23;
  for (const y of [2.6, 2.16]) { text(m, k, s, "signWhite", "2", near, y, 0.13); text(m, k, s, "signWhite", k.end ? "2" : "1", back, y, 0.13); }
  if (!k.end) line(m, k, s, "seamDark", [[12.6, 2.13], [20.4, 2.13]], 0.02, 0.003);
}
function modernPaint(m: MeshBuilder, k: Skin, s: number, c: CarSide): void {
  const f = c.doors[0], r = c.doors[1], h = DOOR.half, q = 0.1, L = k.length - 0.01, u = c.upper;
  m.scope("upper band", () => lay(m, k, s, "blue", [[u[0]![0] - 0.22, UPPER_BAND[0] - 0.02], [u[6]![1] + 0.12, UPPER_BAND[0] - 0.02], [u[6]![1] + 0.02, UPPER_BAND[1] + 0.03], [u[0]![0] - 0.5, UPPER_BAND[1] + 0.03]], 0.0045));
  m.scope("door frames", () => {
    for (const d of [f, r]) {
      lay(m, k, s, "blue", rect(d - h - q, d - h, [1.0, 3.13]), 0.0045);
      lay(m, k, s, "blue", rect(d + h, d + h + q, [1.0, 3.13]), 0.0045);
      lay(m, k, s, "blue", [[d - h - q, 3.13], [d + h + q, 3.13], [d + h + q, 3.18], [d + h + q - 0.06, 3.24], [d - h - q + 0.06, 3.24], [d - h - q, 3.18]], 0.0045);
    }
  });
  m.scope("lower field", () => {
    // from door to door under the fold, rising to the frames and tapering up to them at its foot
    const a = f + h + q, e = r - h - q;
    lay(m, k, s, "blue", [[a, 1.66], [a + 1.36, 1.0], [e - 1.45, 1.0], [e, 1.66], [e, 2.25], [a, 2.25]], 0.0045);
    lay(m, k, s, "blue", [[a, 2.25], [a + 1.38, 2.25], [a, 2.94]], 0.0045);
    lay(m, k, s, "blue", [[e, 2.25], [e, 2.94], [e - 1.2, 2.25]], 0.0045);
    lay(m, k, s, "blue", rect(r + h + q, L, [1.67, 2.93]), 0.0045);
    if (!k.end) lay(m, k, s, "blue", rect(0.01, f - h - q, [1.67, 2.93]), 0.0045);
  });
  m.scope("signs", () => {
    const dot = (d: number, y: number, g: number): Pt[] => ngon(12, g, 0, d, y).map((p): Pt => [p[0], p[1]]);
    for (const d of [f + 1.45, r - 1.57]) { lay(m, k, s, "signWhite", dot(d, 1.83, 0.095), 0.007); lay(m, k, s, "blue", dot(d, 1.83, 0.05), 0.0095); }
    // the panel over the former small window
    if (k.end) for (const p of [[17.64, 17.64], [20.05, 20.05]] as const) line(m, k, s, "seamDark", [[p[0], 1.06], [p[1], 2.1]], 0.012, 0.007);
  });
}

/** A window: a rounded frame and its pane, bent with the skin. */
function pane(m: MeshBuilder, k: Skin, s: number, w: readonly [number, number], y: readonly [number, number], r: number, frame = "frameGrey"): void {
  m.scope("frame", () => lay(m, k, s, frame, rounded(w[0], w[1], y[0], y[1], r), 0.008));
  m.scope("pane", () => lay(m, k, s, "glass", rounded(w[0] + 0.035, w[1] - 0.035, y[0] + 0.035, y[1] - 0.035, Math.max(0.02, r - 0.03)), 0.0125));
}
/** Slanting dark louvre panes in one frame on the roof's shoulder: spans at the foot and the head, how many. */
function louvres(m: MeshBuilder, k: Skin, s: number, foot: readonly [number, number], head: readonly [number, number], v: readonly [number, number], n: number): void {
  lay(m, k, s, "frameDark", [[foot[0], v[0]], [foot[1], v[0]], [head[1], v[1]], [head[0], v[1]]], 0.006);
  const g = 0.035, on = (t: number, u: number): Pt => { const a = foot[0] + (foot[1] - foot[0]) * t, b = head[0] + (head[1] - head[0]) * t; return [a + (b - a) * u, v[0] + (v[1] - v[0]) * u]; };
  for (let i = 0; i < n; i++) {
    const p = [on(i / n, 0.09), on((i + 1) / n, 0.09), on((i + 1) / n, 0.91), on(i / n, 0.91)];
    lay(m, k, s, "louvreDark", [[p[0]![0] + g, p[0]![1]], [p[1]![0] - g, p[1]![1]], [p[2]![0] - g, p[2]![1]], [p[3]![0] + g, p[3]![1]]], 0.012);
  }
}

function crewDoor(m: MeshBuilder, k: Skin, s: number, number: string, state: VirmState): void {
  m.scope("crew door", () => {
    line(m, k, s, "seamDark", [[2.23, 1.12], [2.23, 3.06], [2.17, 3.13], [1.66, 3.13], [1.6, 3.06], [1.6, 1.12], [2.23, 1.12]], 0.02, 0.008);
    m.scope("window", () => pane(m, k, s, [1.74, 2.0], [2.17, 2.87], 0.125, "rubber"));
    // the gutter over it, the handle and the lock, the rails either side
    line(m, k, s, "seamDark", [[1.52, 3.2], [2.3, 3.2]], 0.025, 0.011);
    for (const y of [1.4, 2.02]) lay(m, k, s, "seamDark", rect(1.72, 1.84, [y, y + 0.13]), 0.009);
    for (const d of [1.5, 2.33]) {
      const z = (y: number): number => s * (Math.min(at(SECTION, y), frontHalf(y, d)) + 0.004);
      m.rod("yellow", [k.X(d), 1.22, z(1.22)], [k.X(d), 2.33, z(2.33)], 0.014, 6);
    }
    const z = (p: number, q: number): [number, number] => side(s, p, q);
    // the ladder under it, down to 0.46 m: above the leading wheels' axles
    for (const d of [1.78, 2.12]) block(m, "stepGrey", Math.min(k.X(d), k.X(d + 0.035)), Math.max(k.X(d), k.X(d + 0.035)), 0.46, 1.04, ...z(1.3, 1.36));
    for (const y of [0.48, 0.74]) block(m, "stepGrey", Math.min(k.X(1.8), k.X(2.13)), Math.max(k.X(1.8), k.X(2.13)), y, y + 0.03, ...z(1.22, 1.375));
  });
  m.scope("front number", () => text(m, k, s, "lettering", number, state === "modern" ? 1.42 : 2.5, 0.985, 0.075, 0.14));
}

function sides(m: MeshBuilder, k: Skin, s: number, state: VirmState, number: string): void {
  const c = k.end ? END : MIDDLE, L = k.length - 0.01, r0 = k.length - (k.end ? WELLS.end : WELLS.rear);
  m.scope("roof edge", () => {
    // the sides' yellow over the shoulder: along the end sections to 3.85 m, along the double deck to the roof's grey edge
    lay(m, k, s, "yellow", [[k.end ? 4.35 : 0.01, S], [L, S], [L, UPPER_BAND[1]], [k.end ? 4.72 : 0.01, UPPER_BAND[1]]], 0.0025);
    const a = k.end ? 4.72 : WELLS.front + 0.12, b = r0 - 0.12;
    lay(m, k, s, "yellow", [[a, UPPER_BAND[1]], [b, UPPER_BAND[1]], [b - 0.5, GREY_EDGE], [k.end ? 5.0 : a + 0.5, GREY_EDGE]], 0.0025);
    // the patch between the louvres and the joint
    lay(m, k, s, "yellow", [[L - 0.85, UPPER_BAND[1]], [L, UPPER_BAND[1]], [L, 4.25], [L - 0.7, 4.25]], 0.0025);
    if (!k.end) lay(m, k, s, "yellow", [[0.01, UPPER_BAND[1]], [0.86, UPPER_BAND[1]], [0.71, 4.25], [0.01, 4.25]], 0.0025);
  });
  if (state === "original") originalPaint(m, k, s, c); else modernPaint(m, k, s, c);
  // the class figures stand over the piers beside the first window and the last
  m.scope("class", () => {
    const ds: Pt = k.end ? [7.72, 17.555] : [8.165, 18.47];
    for (const i of [0, 1] as const) {
      text(m, k, s, "signWhite", !k.end && i === 1 ? "1" : "2", ds[i], 1.6, 0.31);
      text(m, k, s, "signWhite", "2", ds[i], 3.24, 0.31);
    }
  });
  mark(m, k, s, k.end ? 16.5 : 9.6);
  m.scope("upper windows", () => { for (const w of c.upper) pane(m, k, s, [w[0]!, w[1]!], UPPER, 0.13); });
  m.scope("end section windows", () => { for (const w of c.mid) pane(m, k, s, [w[0]!, w[1]!], MID, 0.09); });
  if (k.end) {
    // the blind narrow window at the upper deck's rear, the small pane over the end section's window
    m.scope("blind window", () => { lay(m, k, s, "frameGrey", rounded(19.71, 20.43, 3.2, 3.76, 0.1), 0.008); lay(m, k, s, "louvreDark", rounded(19.75, 20.39, 3.24, 3.72, 0.07), 0.012); });
    m.scope("top light", () => pane(m, k, s, [24.68, 25.5], [2.93, 3.19], 0.05));
    crewDoor(m, k, s, number, state);
    m.scope("cab louvres", () => louvres(m, k, s, [1.74, 3.88], [1.8, 3.92], [3.77, 4.14], 3));
  }
  m.scope("louvres", () => {
    if (!k.end) louvres(m, k, s, [0.98, 3.7], [0.84, 3.62], [3.86, 4.42], 4);
    louvres(m, k, s, [r0 + 0.2, L - 0.98], [r0 + 0.3, L - 0.84], [3.86, 4.42], k.end ? 5 : 4);
  });
}

// ---------------------------------------------------------------------------
// the doors: two plug leaves sliding apart, each with one narrow rounded window

/** One leaf from d0 to d1 (behind the body's front); `i` even: the leaf nearer the car's front. */
export function door(m: MeshBuilder, b: SliceBody, XB: At, s: number, d0: number, d1: number, i: number): boolean {
  const end = b.length < 25, off = end ? JOIN : 0, k: Skin = { X: (d) => XB(d - off), end, length: b.length + off };
  // u runs from the leaf's outer edge to the leaves' meeting edge
  const front = i % 2 === 0, u = (t: number): number => (front ? d0 + off + t : d1 + off - t), w = d1 - d0, r = 0.13;
  const y0 = DOOR.y0, y1 = DOOR.y1, t = 0.022;
  const arc = (q: number): Pt[] => [0, 30, 60, 90].map((a): Pt => [u(r - q * Math.cos((a * Math.PI) / 180)), y1 - r + q * Math.sin((a * Math.PI) / 180)]);
  m.scope("outline", () => {
    const o: Pt[] = [[u(0), y0], ...arc(r), [u(w), y1]], n: Pt[] = [[u(t), y0], ...arc(r - t), [u(w), y1 - t]];
    for (let j = 0; j + 1 < o.length; j++) lay(m, k, s, "seamDark", [o[j]!, o[j + 1]!, n[j + 1]!, n[j]!], 0.0115);
    lay(m, k, s, "seamDark", [[u(t), y0], [u(w), y0], [u(w), y0 + t], [u(t), y0 + t]], 0.0115);
    const corner = arc(r);
    for (let j = 0; j + 1 < corner.length; j++) lay(m, k, s, "doorCorner", [[u(0), y1], corner[j]!, corner[j + 1]!], 0.0115);
  });
  const slide = front ? -1 : 1, dx = XB(d0 + slide * w) - XB(d0);
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      const a = Math.min(u(0.018), u(w - 0.004)), e = Math.max(u(0.018), u(w - 0.004)), lo = y0 + 0.018, hi = y1 - 0.018;
      mm.scope("leaf", () => {
        lay(mm, k, s, "yellow", rect(a, e, [lo, MID_BAND[0]]), 0.0085);
        lay(mm, k, s, "doorBand", rect(a, e, MID_BAND), 0.0085);
        lay(mm, k, s, "yellow", rect(a, e, [MID_BAND[1], hi]), 0.0085);
        lay(mm, k, s, "yellow", rect(a, e, [lo, hi]), 0.0025, true);
        lay(mm, k, s, "rubber", [[u(w - 0.02), lo], [u(w - 0.004), lo], [u(w - 0.004), hi], [u(w - 0.02), hi]], 0.0115);
      });
      const g = DOOR.glass, mid = u(w - 0.31), h = g[2] / 2;
      mm.scope("seal", () => lay(mm, k, s, "rubber", rounded(mid - h - 0.028, mid + h + 0.028, g[0] - 0.028, g[1] + 0.028, h + 0.027), 0.0115));
      mm.scope("glass", () => lay(mm, k, s, "glass", rounded(mid - h, mid + h, g[0], g[1], h - 0.001), 0.015));
    }),
  );
  m.scope("step", () => block(m, "stepGrey", Math.min(k.X(u(0)), k.X(u(w))), Math.max(k.X(u(0)), k.X(u(w))), y0 - 0.14, y0 - 0.015, ...side(s, 1.3, 1.475)));
  return true;
}

// ---------------------------------------------------------------------------
// the roof, the ends

function roof(m: MeshBuilder, k: Skin): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(k.X(d0), k.X(d1)), Math.max(k.X(d0), k.X(d1)), y0, y1, z0, z1);
  /** A low rounded housing on the lowered roof with a grille on its top. */
  const unit = (d0: number, d1: number, y: number, hw: number): void => {
    const ring: Ring = [[-hw, WELLS.C - 0.13], [hw, WELLS.C - 0.13], [hw - 0.04, y - 0.1], [hw - 0.2, y], [0.2 - hw, y], [0.04 - hw, y - 0.1]];
    m.sweep("roofE", "x", ring, Math.min(k.X(d0), k.X(d1)), ring, Math.max(k.X(d0), k.X(d1)));
    const n = Math.max(2, Math.round((d1 - d0) / 0.42));
    for (let i = 0; i < n; i++) cube("louvreDark", d0 + ((d1 - d0) * (i + 0.14)) / n, d0 + ((d1 - d0) * (i + 0.86)) / n, y - 0.02, y + 0.008, 0.26 - hw, hw - 0.26);
  };
  const r0 = k.length - (k.end ? WELLS.end : WELLS.rear);
  m.scope("roof equipment", () => {
    // the ventilation housings over the end sections; an intermediate car's front one carries the pantograph
    unit(r0 + 0.75, r0 + 2.1, 4.39, 0.62);
    if (k.end) unit(r0 + 2.5, r0 + 4.1, 4.53, 0.72); else unit(r0 + 2.45, r0 + 3.7, 4.39, 0.62);
  });
  m.scope("roof joints", () => {
    const from = k.end ? 6.1 : WELLS.front + 1.6;
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const d = from + ((r0 - 1.2 - from) * i) / 4; lay(m, k, s, "seamDark", rect(d, d + 0.02, [4.1, C - 0.001]), 0.004); }
  });
  m.scope("end fairings", () => {
    // the inner ends: a dark wall, the gangway's bellows round its door, rubber lips at the corners
    for (const d of k.end ? [k.length] : [0, k.length]) {
      const out = d === 0 ? -1 : 1;
      for (const s of [1, -1]) cube("rubber", Math.min(d - out * 0.02, d + out * 0.15), Math.max(d - out * 0.02, d + out * 0.15), 1.05, 3.45, ...side(s, 1.26, 1.34));
      const x = k.X(d + out * 0.006), rim: Pt[] = [];
      for (const v of [FLOOR + 0.01, FOLD, S, 3.8, 4.06, 4.25, 4.45, 4.6]) { const q = skin(k, d, v); rim.push([q[0], q[1] - 0.012]); }
      const wall: Vec3[] = [];
      for (let i = 0; i + 1 < rim.length; i++) { const a = rim[i]!, b = rim[i + 1]!; wall.push([x, a[0], -a[1]], [x, a[0], a[1]], [x, b[0], b[1]], [x, a[0], -a[1]], [x, b[0], b[1]], [x, b[0], -b[1]]); }
      m.facets("endDark", wall, [Math.sign(k.X(1) - k.X(0)) * out, 0, 0]);
      const near = Math.min(d, d + out * 0.195), far = Math.max(d, d + out * 0.195);
      for (const s of [1, -1]) cube("rubber", near, far, 1.13, 3.28, ...side(s, 0.56, 0.7));
      cube("rubber", near, far, 3.18, 3.28, -0.56, 0.56);
      cube("rubber", near, far, 1.13, 1.2, -0.56, 0.56);
      cube("doorGrey", Math.min(d, d + out * 0.03), Math.max(d, d + out * 0.03), 1.2, 3.18, -0.56, 0.56);
    }
  });
}

/** All a car carries besides the kit's own body. */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, bodyLength: number, state: VirmState, number: string): void {
  const off = end ? JOIN : 0, k: Skin = { X: (d) => XB(d - off), end, length: bodyLength + off };
  m.scope("sides", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sides(m, k, s, state, number)); });
  m.scope("roof", () => roof(m, k));
}

// ---------------------------------------------------------------------------
// the bogies: 2.5 m between the axles, 920 mm wheels, outside frames with the yaw damper low across them

const HALF = 1.25, RADIUS = 0.46;
export function bogie(m: MeshBuilder, xc: number): void {
  const N = 18, ay = RADIUS * Math.cos(Math.PI / N), top = 0.84;
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * HALF, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, RADIUS, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "bogieLight", "z", ngon(14, RADIUS * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "bogieFrame", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.818, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded beam, dropped between the axles, in one outline
      const hi: readonly Pt[] = [[0, 0.6], [0.42, 0.6], [0.68, top], [HALF + 0.42, top]], lo: readonly Pt[] = [[HALF + 0.42, top - 0.17], [HALF - 0.24, top - 0.23], [0.52, 0.27], [0, 0.27]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.12));
        const x = xc + k * HALF;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(10, 0.18, 0, x, ay), side(s, 0.862, 1.15));
          extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.15, 1.2));
          const arm: Array<[number, number]> = [[x - k * 0.1, ay - 0.1], [x - k * 0.1, ay + 0.1], [x - k * 0.72, 0.5], [x - k * 0.72, 0.35]];
          extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.92, 1.08));
          m.prism("rubberSpring", ngon(10, 0.13, 0, x, s * 1.0), ay + 0.13, top - 0.17, false);
          m.rod("damper", [x + k * 0.27, 0.32, s * 1.17], [x + k * 0.27, top - 0.02, s * 1.17], 0.04, 8);
          block(m, "bogieLight", Math.min(x, x + k * 0.31), Math.max(x, x + k * 0.31), 0.28, 0.37, ...side(s, 1.0, 1.21));
        });
        block(m, "under", xc + k * (HALF - 0.58) - 0.08, xc + k * (HALF - 0.58) + 0.08, 0.3, 0.62, ...side(s, 0.56, 0.89));
      }
      // the yaw damper between its brackets, the air spring over the beam, the rail brake
      m.rod("damper", [xc - 0.66, 0.5, s * 1.22], [xc + 0.06, 0.5, s * 1.22], 0.06, 10);
      m.rod("bogieLight", [xc + 0.06, 0.5, s * 1.22], [xc + 0.42, 0.5, s * 1.22], 0.032, 8);
      block(m, "bogieLight", xc + 0.38, xc + 0.5, 0.36, 0.66, ...side(s, 1.1, 1.28));
      block(m, "bogieLight", xc - 0.74, xc - 0.62, 0.42, FLOOR - 0.012, ...side(s, 1.1, 1.28));
      const ring = (q: number): Ring => ngon(12, q, 0, xc, s * 1.0);
      m.loft("rubberSpring", ring(0.25), 0.6, ring(0.3), 0.72, false);
      m.loft("rubberSpring", ring(0.3), 0.72, ring(0.26), 0.83, false);
      m.prism("bogieLight", ring(0.29), 0.83, FLOOR - 0.006);
      block(m, "bogieLight", xc - 0.55, xc + 0.55, 0.08, 0.19, ...side(s, 0.68, 0.8));
      for (const q of [-0.46, 0.4]) block(m, "bogieFrame", xc + q, xc + q + 0.06, 0.19, 0.3, ...side(s, 0.7, 0.94));
    }
    // the motors and gear fill the frame
    block(m, "under", xc - 0.8, xc + 0.8, 0.56, 0.94, -0.72, 0.72);
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.3, 0.55, -0.9, 0.9);
    for (const k of [-1, 1]) {
      block(m, "bogieFrame", xc + k * (HALF + 0.36) - 0.04, xc + k * (HALF + 0.36) + 0.04, top - 0.15, top - 0.02, -0.9, 0.9);
      const c = ngon(10, 0.24, 0, xc + k * (HALF - 0.46), 0.48);
      m.sweep("under", "z", c, -0.52, c, 0.52);
    }
  });
}
