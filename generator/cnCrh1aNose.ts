// The CRH1A's nose (docs/models/china-units-3.md, "The CRH1A's body"), from its tip to the seam where the
// cab's shell meets the coach body: the original sets' steep, blunt face - an upright, bulging coupler cover,
// the dark panel with the lamp clusters flush in its ends, the raked windscreen and the black cap in one
// widening mask between white pillars - over a plough apron that runs back to the wheel opening.
// Measured with cameras fitted to eight photographs together (assets/cr-crh1a/SOURCES.md; 0.8 - 1.4 px off
// at 960 px). Heights over the rail, d behind the tip, z drawn 1.7 percent narrower to stay in the gauge.
//
// The surface is a chart: t the height of the centre line (0.19 m the apron's foot, 4.04 m the crown) and s
// across it, 0 the centre line, 1 the seam. The paint is a list of convex fields cut into the skin's own
// triangles, so no paint lies on paint; the wheel opening is one more field, left out.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { areaOf, between, curve, cutCell, fit, line, oval, spread, type Field } from "./atWestbahnKissPaint.ts";
import { HEXIE } from "./cnCrh3c.ts";

type At = (d: number) => number;

/** The cars' section over the skirts' seam: half width (3.328 m drawn 3.27 m), belly, gutter, crown, the seam; the side leans in below the belly. */
export const BODY = { W: 1.635, Y: 2.0, S: 3.5, C: 4.04, lean: 0.92, B: 0.93, A: 0.985, wa: 0.892, wl: 0.884, arc: 8, roofPower: 2.6 } as const;
/** The skirts under it [y, half width]. */
export const SKIRT: readonly Pt[] = [[BODY.A, BODY.W * BODY.wa], [0.6, 1.352], [0.26, 1.255]];
/** The seam between the cab's shell and the coach body, d behind the tip. */
export const JOIN = 3.28;
/** The apron's foot. */
const KEEL = 0.19;
/** The wheel opening's front edge [d, y], up from the apron's foot, and its head. */
const HEAD = 0.92;
const OPENING: readonly Pt[] = [[1.4, KEEL], [1.62, 0.45], [1.84, 0.69], [2.06, 0.87], [2.2, HEAD], [JOIN, HEAD]];

/** A smooth (monotone cubic) curve through a table [x, v], held past its ends. */
function smooth(t: readonly Pt[]): (x: number) => number {
  const n = t.length, xs = t.map((p) => p[0]), vs = t.map((p) => p[1]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const [a, b] = [dl[i - 1]!, dl[i]!];
    if (a * b <= 0) return 0;
    const [h0, h1] = [xs[i]! - xs[i - 1]!, xs[i + 1]! - xs[i]!];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return (x) => {
    if (x <= xs[0]!) return vs[0]!;
    if (x >= xs[n - 1]!) return vs[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i]! + (s3 - 2 * s2 + s) * h * m[i]! + (3 * s2 - 2 * s3) * vs[i + 1]! + (s3 - s2) * h * m[i + 1]!;
  };
}

/** The centre line [y, d behind the tip]: the apron, the hollow over it, the upright cover, the panel, the windscreen, the cap. */
export const CRH1A_PROFILE: readonly Pt[] = [
  [KEEL, 0.2], [0.23, 0.165], [0.32, 0.16], [0.44, 0.175], [0.56, 0.19], [0.62, 0.17], [0.67, 0.1], [0.71, 0.055], [0.78, 0.028], [0.88, 0.006], [1.0, 0], [1.15, 0.006], [1.3, 0.03], [1.5, 0.095],
  [1.672, 0.19], [2.0, 0.385], [2.289, 0.575], [2.6, 0.79], [2.9, 1.005], [3.2, 1.23], [3.45, 1.43], [3.6, 1.575], [3.7, 1.71], [3.8, 1.875], [3.9, 2.1], [3.97, 2.37], [4.01, 2.68], [BODY.C, JOIN],
];
const FRONT = smooth(CRH1A_PROFILE);
/** The height at the seam of the line that starts at height t on the centre line. */
const SEAM_Y: readonly Pt[] = [[KEEL, KEEL], [1.0, 1.0], [1.6, 1.55], [2, 1.93], [2.5, 2.4], [3, 2.85], [3.3, 3.15], [3.5, 3.33], [3.68, BODY.S], [3.84, 3.68], [3.95, 3.86], [BODY.C, BODY.C]];
/** How far back a line has swept (0 the front, 1 the seam) by its share of the half width: the flanks, the bulging cover, the apron, and under the roof. */
const FLANK = smooth([[0, 0], [0.3, 0.004], [0.46, 0.012], [0.56, 0.025], [0.65, 0.044], [0.75, 0.088], [0.83, 0.155], [0.89, 0.245], [0.94, 0.36], [0.97, 0.47], [0.99, 0.62], [1, 1]]);
const COVERS = smooth([[0, 0], [0.3, 0.003], [0.46, 0.008], [0.56, 0.016], [0.65, 0.031], [0.75, 0.068], [0.83, 0.13], [0.89, 0.215], [0.94, 0.33], [0.97, 0.45], [0.99, 0.62], [1, 1]]);
const APRON = smooth([[0, 0], [0.3, 0.018], [0.46, 0.045], [0.56, 0.075], [0.65, 0.115], [0.75, 0.175], [0.83, 0.245], [0.89, 0.315], [0.94, 0.4], [0.97, 0.5], [0.99, 0.64], [1, 1]]);
const HIGH = smooth([[0, 0], [0.3, 0.02], [0.5, 0.046], [0.7, 0.105], [0.8, 0.17], [0.88, 0.275], [0.94, 0.4], [0.97, 0.5], [0.99, 0.65], [1, 1]]);
/** How much of the roof's rounder corner a line has by its height. */
const ROOFWARD: readonly Pt[] = [[2.0, 0], [2.9, 0.5], [3.5, 1]];

/** The coach body's section as the kit draws it: [y, half width] from the skirt's foot to the crown. */
export const SECTION: readonly Pt[] = [
  [KEEL, 1.235], [0.6, 1.352], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean],
  ...Array.from({ length: BODY.arc }, (_, i): Pt => {
    const a = ((i + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return i === BODY.arc - 1 ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];

/** The surface at (s, t): d, the height, the half width. */
function place(s: number, t: number): Vec3 {
  const d0 = FRONT(t), y1 = edgeAt(SEAM_Y, t), high = edgeAt(ROOFWARD, t);
  const low = Math.min(1, Math.max(0, (1.6 - t) / 0.5)), foot = Math.min(1, Math.max(0, (0.7 - t) / 0.08));
  return [d0 + (JOIN - d0) * ((FLANK(s) * (1 - low) + COVERS(s) * (low - foot) + APRON(s) * foot) * (1 - high) + HIGH(s) * high), t + (y1 - t) * s ** 3, edgeAt(SECTION, y1) * s];
}

/** The skin's columns (s) and rows (t): the rows end at the seam on the coach section's own corners. */
const COLUMNS: readonly number[] = [0, 0.16, 0.32, 0.46, 0.56, 0.65, 0.73, 0.8, 0.855, 0.9, 0.94, 0.97, 0.99, 1];
const ROWS: readonly number[] = (() => {
  const inner = [KEEL, 0.23, 0.32, 0.5, 0.6, 0.65, 0.71, 0.8, 0.98, 1.16, 1.33, 1.5, 1.7, 2.0, 2.27, 2.6, 2.9, 3.2, 3.42, 3.6];
  const at = (y: number): number => { let a: number = KEEL, b: number = BODY.C; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (edgeAt(SEAM_Y, m) < y) a = m; else b = m; } return (a + b) / 2; };
  const seam = SECTION.filter((p) => p[0] > 0.5 && p[0] < BODY.C - 1e-6).map((p) => at(p[0]));
  const all = [...inner.filter((t) => seam.every((q) => Math.abs(q - t) > 0.03)), ...seam, BODY.C];
  return all.sort((a, b) => a - b);
})();
const GRID: readonly (readonly Vec3[])[] = ROWS.map((t) => COLUMNS.map((s) => place(s, t)));

/** The place at (s, t) on the skin's flat facets. */
function flat(s: number, t: number): Vec3 {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < t) i++;
  while (j + 2 < COLUMNS.length && COLUMNS[j + 1]! < s) j++;
  const k = (t - ROWS[i]!) / (ROWS[i + 1]! - ROWS[i]!), u = (s - COLUMNS[j]!) / (COLUMNS[j + 1]! - COLUMNS[j]!);
  const [a, b, c, e] = [GRID[i]![j]!, GRID[i]![j + 1]!, GRID[i + 1]![j + 1]!, GRID[i + 1]![j]!];
  const f = (n: 0 | 1 | 2): number => (u >= k ? a[n] + (b[n] - a[n]) * u + (c[n] - b[n]) * k : a[n] + (c[n] - e[n]) * u + (e[n] - a[n]) * k);
  return [f(0), f(1), f(2)];
}

/** The chart place where axis `n` (0: d behind the tip, 2: z from the centre) reaches v at height y. */
function chartAt(n: 0 | 2, v: number, y: number): Pt {
  const across = (t: number): number => {
    let a = 0, b = 1;
    for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(m, t)[n] < v) a = m; else b = m; }
    return (a + b) / 2;
  };
  let a: number = KEEL, b: number = BODY.C;
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(across(m), m)[1] < y) a = m; else b = m; }
  const t = (a + b) / 2;
  return [across(t), t];
}
/** Points given head-on [z, y], and points given from the side [d, y]. */
const front = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]): Pt => (z <= 0 ? [0, chartAt(2, 1e-4, y)[1]] : chartAt(2, z, y)));
const flank = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => chartAt(0, d, y));
/** The seam's own place at height y. */
const seamAt = (y: number): Pt => { let a: number = KEEL, b: number = BODY.C; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (edgeAt(SEAM_Y, m) < y) a = m; else b = m; } return [1, (a + b) / 2]; };

// ---------------------------------------------------------------------------
// the paint's outlines

/** A line cut into pieces of at most `step`. */
function finer(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step - 1e-6));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
/** A convex outline with its corners rounded at r, open: its last point runs on to the first. */
function round(q: readonly Pt[], r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  q.forEach((p, i) => {
    const [a, b] = [q[(i + q.length - 1) % q.length]!, q[(i + 1) % q.length]!];
    const to = (o: Pt): Pt => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]), k = Math.min(0.45, r / l); return [p[0] + (o[0] - p[0]) * k, p[1] + (o[1] - p[1]) * k]; };
    const [u, v] = [to(a), to(b)];
    for (let j = 0; j <= n; j++) { const t = j / n, w = 1 - t; out.push([w * w * u[0] + 2 * w * t * p[0] + t * t * v[0], w * w * u[1] + 2 * w * t * p[1] + t * t * v[1]]); }
  });
  return out;
}
const closed = (p: readonly Pt[]): Pt[] => [...p, p[0]!];

/** The mask's edge head-on [z, y], from the coupler cover up the pillar; past the windscreen it runs back over the cap to the seam. */
const MASK: readonly Pt[] = [[0.756, 1.5], [0.779, 1.64], [0.82, 1.95], [0.87, 2.254], [0.932, 2.7], [0.985, 3.1], [1.043, 3.55]];
const CAP_SEAM = 3.972;
/** The windscreen's pane, right half round from the centre line; the seams across the mask over and under it, the panel's foot. */
const PANE: readonly Pt[] = [[0, 2.405], [0.76, 2.405], [0.8, 2.43], [0.82, 2.49], [0.87, 2.9], [0.935, 3.34], [0.93, 3.4], [0.88, 3.43], [0, 3.45]];
const SCREEN_FOOT = 2.254, SCREEN_TOP = 3.55, PANEL_FOOT = 1.64, CAP_LINE = 3.82;
/** A lamp cluster's clear cover in the mask's corner: inner foot, outer foot, outer head, inner head. */
const LENS: readonly Pt[] = [[0.605, 1.725], [0.738, 1.725], [0.828, 2.17], [0.672, 2.17]];
/** The coupler cover's side seam, and the outer cover's: across its head, down its rear. */
const HATCH: readonly Pt[] = [[0.7, 1.488], [0.745, 1.47], [0.748, 1.4], [0.7, 1.18], [0.665, 0.95], [0.655, 0.7]];
const COVER: readonly Pt[] = [[0.98, 1.505], [1.03, 1.485], [1.05, 1.43], [1.03, 1.2], [0.985, 0.95], [0.94, 0.7]];
/** The small square cover beside the hatch, head-on. */
const FLAP: readonly Pt[] = [[0.845, 1.215], [1.04, 1.215], [1.065, 1.462], [0.872, 1.475]];
/** The cab side window [d, y]. */
const WINDOW: readonly Pt[] = [[2.25, 2.46], [2.85, 2.46], [2.97, 3.29], [2.35, 3.29]];
/** The stripe's edges [d, y] from the seam forward to its point. */
export const STRIPE: Pt = [1.8, 1.955];
const STRIPE_TOP: readonly Pt[] = [[JOIN, STRIPE[1]], [2.7, 1.952], [2.1, 1.935], [1.5, 1.895], [0.765, 1.826]];
const STRIPE_FOOT: readonly Pt[] = [[JOIN, STRIPE[0]], [2.7, 1.8], [2.1, 1.803], [1.5, 1.81], [0.765, 1.822]];

/** The field left out of the skin. */
const OPEN = "";

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const f = front, g = flank;
  /** From a line to the centre line. */
  const toCentre = (p: readonly Pt[]): Pt[][] => between(p, p.map((q): Pt => [0, q[1]]));
  /** A level line across the mask at the centre height t, z out to the mask's edge there. */
  const across = (y: number, z: number, w: number): Pt[][] => line(f(spread([[0, y], [z, y]], 6)), w);
  const disc = (c: Pt, a: number, b: number): Pt[][] => fan(f(oval(c, a, b, 10)));
  const opening = g(finer(OPENING, 0.2)), last = opening[opening.length - 1]!;
  const mask = [...f(curve(MASK, 2)), ...f(curve([MASK[6]!, [1.055, 3.72], [1.03, 3.85], [0.975, 3.93]], 2)).slice(1), seamAt(CAP_SEAM)];
  const lens = (k: number, w: number): Pt => { const m = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return m(m(LENS[0]!, LENS[3]!, k), m(LENS[1]!, LENS[2]!, k), w); };
  const seam = (pts: readonly Pt[], w = 0.012): Pt[][] => line(finer(pts, 0.14), w).map(f);
  const flankSeam = (pts: readonly Pt[], w = 0.012): Pt[][] => line(finer(pts, 0.2), w).map(g);
  /** A window on the flank, corners rounded, in level strips so that its sides stay straight on the curved shell. */
  const pane = (q: readonly Pt[], k: number): Pt[][] => {
    const p = round(q, k), half = p.length / 2, right = p.slice(half / 2, half + half / 2), left = [...p.slice(half + half / 2), ...p.slice(0, half / 2)].reverse();
    return between(g(spread(right, 11)), g(spread(left, 11)));
  };
  return [
    { mat: OPEN, parts: [...between(opening, opening.map((q): Pt => [q[0], KEEL - 0.1])), [[last[0] - 1e-6, KEEL - 0.1], [1.1, KEEL - 0.1], [1.1, last[1]], [last[0] - 1e-6, last[1]]]] },
    // the lamps: the red tail lamp in the cover's upper outer corner, two white ones under it
    { mat: "lampTail", parts: fan(f(round([lens(0.72, 0.42), lens(0.72, 0.93), lens(0.95, 0.94), lens(0.95, 0.42)], 0.03, 2))) },
    { mat: "lampHead", parts: [...disc(lens(0.5, 0.52), 0.033, 0.04), ...disc(lens(0.19, 0.5), 0.04, 0.047)] },
    { mat: "lampRim", parts: [...disc(lens(0.5, 0.52), 0.045, 0.055), ...disc(lens(0.19, 0.5), 0.052, 0.061)] },
    { mat: "lampBowl", parts: fan(f(round(LENS, 0.03, 2))) },
    // the lamp panel's joints beside the lettering's, the handle's notch in the panel's foot
    { mat: "joint", parts: [...seam([[0.565, PANEL_FOOT], [0.635, SCREEN_FOOT]], 0.009), ...toCentre(f([[0.115, 1.625], [0.075, 1.685], [0, 1.685]]))] },
    { mat: "joint", parts: [...across(PANEL_FOOT, 0.779, 0.022), ...across(SCREEN_FOOT, 0.88, 0.018), ...across(SCREEN_TOP, 1.043, 0.012)] },
    { mat: "screenGlass", parts: toCentre(f([...PANE.slice(0, 1), ...finer(PANE.slice(1), 0.2)])) },
    // the cap's lamp panel
    { mat: "lampHead", parts: disc([0.125, 3.702], 0.045, 0.03) },
    { mat: "lampRim", parts: disc([0.125, 3.702], 0.066, 0.042) },
    { mat: "display", parts: toCentre(f([[0, 3.635], [0.24, 3.635], [0.25, 3.65], [0.25, 3.755], [0.24, 3.77], [0, 3.77]])) },
    { mat: "maskLine", parts: [...across(CAP_LINE, 0.97, 0.01), ...line(f([[0.27, SCREEN_TOP], [0.29, 3.7], [0.31, 3.82]]), 0.006)] },
    { mat: "panel", parts: toCentre(f([[0, PANEL_FOOT], [0.775, PANEL_FOOT], [0.817, 1.95], [0.865, SCREEN_FOOT], [0, SCREEN_FOOT]])) },
    { mat: "mask", parts: [...toCentre(mask), ...between([[0, seamAt(CAP_SEAM)[1]], [1, seamAt(CAP_SEAM)[1]]], [[0, 5], [1, 5]])] },
    // the covers' seams on the white lower nose; the dark joint over the apron, up to the wheel opening
    { mat: "joint", parts: [...seam(HATCH), ...flankSeam(COVER), ...flankSeam([[0.13, PANEL_FOOT], [0.45, 1.575], [0.98, 1.507]].map((q): Pt => q as Pt), 0.014), ...line([[0, 0.665], [0.46, 0.67], [0.65, 0.68]], 0.018), ...flankSeam([flat(0.65, 0.68).slice(0, 2) as unknown as Pt, [0.9, 0.7], [1.4, 0.7], [1.83, 0.69]], 0.018), ...toCentre(f([[0.1, 0.655], [0.1, 0.71], [0.06, 0.735], [0, 0.735]]))] },
    { mat: "seam", parts: [...line(f(finer(closed(round(FLAP, 0.02, 1)), 0.2)), 0.008), ...flankSeam([[1.32, 0.98], [1.48, 0.98], [1.46, 1.21], [1.3, 1.21], [1.32, 0.98]], 0.007)] },
    { mat: "slot", parts: fan(g([[1.345, 0.8], [1.4, 0.8], [1.39, 0.9], [1.335, 0.9]])) },
    // the seam under the body rises over the wheel opening
    { mat: "joint", parts: flankSeam(curve([[2.1, 0.885], [2.22, 0.96], [2.4, 0.987], [2.8, 0.997], [JOIN, 0.997]], 2), 0.015) },
    { mat: "cabGlass", parts: pane([[2.305, 2.51], [2.81, 2.51], [2.915, 3.24], [2.395, 3.24]], 0.1) },
    { mat: "seal", parts: pane(WINDOW, 0.13) },
    { mat: "stripe", parts: between(g(curve(STRIPE_TOP, 4)), g(curve(STRIPE_FOOT, 4))) },
  ];
}

// ---------------------------------------------------------------------------
// the skin

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function skin(m: MeshBuilder, X: At): void {
  // cut on a larger scale than the chart's own: beside the seam a hair of s is a hand's breadth of the side
  const K = 10, large = (p: readonly Pt[]): Pt[] => p.map(([s, t]): Pt => [s * K, t * K]);
  const fields = fit(fieldsOf().map((f): Field => ({ mat: f.mat, parts: f.parts.map(large) }))), found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const [s0, s1, t0, t1] = [COLUMNS[j]!, COLUMNS[j + 1]!, ROWS[i]!, ROWS[i + 1]!];
    const [a, b, c, e]: [Pt, Pt, Pt, Pt] = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
    const [ga, gb, gc, ge] = [GRID[i]![j]!, GRID[i]![j + 1]!, GRID[i + 1]![j + 1]!, GRID[i + 1]![j]!];
    for (const lower of [true, false]) {
      const t: readonly Pt[] = large(lower ? [a, b, c] : [a, c, e]), P: readonly Vec3[] = lower ? [ga, gb, gc] : [ga, gc, ge], area = areaOf(t);
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0]!, q, t[2]!]) / area, k2 = areaOf([t[0]!, t[1]!, q]) / area, k0 = 1 - k1 - k2;
        const v = (n: 0 | 1 | 2): number => P[0]![n] * k0 + P[1]![n] * k1 + P[2]![n] * k2;
        return [v(0), v(1), v(2)];
      };
      cutCell(t, fields, "white", (mat, poly) => {
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 1e-6) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) if (mat !== OPEN) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [p, q, r] = [list[i]!, list[i + 1]!, list[i + 2]!];
      const [a, b, c]: [Vec3, Vec3, Vec3] = [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(r[0]), r[1], s * r[2]]];
      const n = cross(sub(b, a), sub(c, a));
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(JOIN), (a[1] + b[1] + c[1]) / 3 - 1.4, (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

// ---------------------------------------------------------------------------
// under the nose

/** The apron's floor, and the wheel box: the shell's edge turned in round the opening, its ceiling over the leading wheels. */
function underside(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045;
  /** A level or slanting strip across the nose between two places [d, y, half width]. */
  const strip = (a: Vec3, b: Vec3, n: Vec3): void => {
    const [p, q, r, u]: [Vec3, Vec3, Vec3, Vec3] = [[X(a[0]), a[1], a[2]], [X(b[0]), b[1], b[2]], [X(b[0]), b[1], -b[2]], [X(a[0]), a[1], -a[2]]];
    if (a[2] > 1e-6) m.facets("under", [p, q, r, p, r, u], n); else m.facets("under", [p, q, r], n);
  };
  m.scope("apron floor", () => {
    const foot: Vec3[] = [];
    for (const s of COLUMNS) { const p = flat(s, KEEL); if (p[0] < 1.39) foot.push(p); }
    foot.push(flat(flank([[1.4, KEEL + 1e-4]])[0]![0], KEEL));
    for (let i = 0; i + 1 < foot.length; i++) strip(foot[i]!, foot[i + 1]!, [0, -1, 0]);
  });
  m.scope("wheel box", () => {
    const rim = finer(OPENING, 0.4).map(([d, y]): Vec3 => { const [u, v] = chartAt(0, Math.min(d, JOIN - 1e-3), y + 1e-4); return [d, y, flat(u, v)[2]]; });
    const up = (p: Vec3): Vec3 => [p[0], p[1] + 0.1 * Math.min(1, (p[1] - KEEL) / 0.4), p[2] - T];
    for (let k = 0; k + 1 < rim.length; k++) {
      const [p, q] = [rim[k]!, rim[k + 1]!], [u, v] = [up(p), up(q)], n: Vec3 = [-e * (q[1] - p[1]), -(q[0] - p[0]), 0];
      for (const s of [1, -1]) {
        const on = (r: Vec3, t: number): Vec3 => [X(r[0]), r[1], s * (r[2] - t)];
        m.facets("under", [on(p, 0), on(q, 0), on(q, T), on(p, 0), on(q, T), on(p, T)], n);
        // the shell's inner face up to the ceiling
        const tris: Vec3[] = [on(p, T), on(q, T), on(v, 0)];
        if (u[1] - p[1] > 1e-6) tris.push(on(p, T), on(v, 0), on(u, 0));
        m.facets("under", tris, [0, 0, -s]);
      }
      strip(u, v, n);
    }
  });
  // the coupler cover's draw handle hanging in the joint over the apron
  m.scope("handle", () => { m.rod("slot", [X(0.075), 0.7, 0], [X(0.03), 0.64, 0], 0.02, 6); m.rod("slot", [X(0.03), 0.64, 0], [X(0.05), 0.53, 0], 0.014, 6); });
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** A place `proud` off the surface at (u, t) on side s. */
function off(X: At, [u, t]: Pt, s: number, proud: number): Vec3 {
  const h = 0.01, p = flat(u, t), [a, b, c, f] = [place(Math.max(0, u - h), t), place(Math.min(1, u + h), t), place(u, Math.max(KEEL, t - h)), place(u, Math.min(BODY.C, t + h))];
  const n = cross(sub(b, a), sub(f, c)), l = Math.hypot(n[0], n[1], n[2]) || 1, k = (dot(n, [p[0] - JOIN, p[1] - 1.4, p[2]]) < 0 ? -1 : 1) / l;
  return [X(p[0] + n[0] * k * proud), p[1] + n[1] * k * proud, s * (p[2] + n[2] * k * proud)];
}

/** The bold letters CRH as triangles [u, v] in a line 1 high. */
function boldCrh(): Pt[] {
  const out: Pt[] = [], t = 0.23;
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt): void => { out.push(a, b, c, a, c, d); };
  const arc = (cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number, w: number): void => {
    const at = (i: number, k: number): Pt => { const a = (a0 + ((a1 - a0) * i) / n) * Math.PI; return [cu + (ru - k) * Math.cos(a), cv + (rv - k) * Math.sin(a)]; };
    for (let i = 0; i < n; i++) quad(at(i, 0), at(i + 1, 0), at(i + 1, w), at(i, w));
  };
  arc(0.46, 0.5, 0.46, 0.5, 0.3, 1.7, 8, t);
  quad([0.94, 0], [1.17, 0], [1.17, 1], [0.94, 1]);
  quad([1.17, 0.82], [1.36, 0.82], [1.36, 1], [1.17, 1]);
  quad([1.17, 0.4], [1.36, 0.4], [1.36, 0.58], [1.17, 0.58]);
  arc(1.36, 0.7, 0.3, 0.3, -0.5, 0.5, 5, 0.18);
  quad([1.3, 0.4], [1.5, 0.0], [1.76, 0.0], [1.52, 0.44]);
  quad([1.86, 0], [2.09, 0], [2.09, 1], [1.86, 1]);
  quad([2.43, 0], [2.66, 0], [2.66, 1], [2.43, 1]);
  quad([2.09, 0.39], [2.43, 0.39], [2.43, 0.61], [2.09, 0.61]);
  return out;
}
/** The swirl beside them, in the letters' own measure: a hook and four sickles falling away over it, each by its outer and inner edge. */
const SWIRL: ReadonlyArray<readonly [readonly Pt[], readonly Pt[]]> = [
  [[[3.5, 1.03], [3.69, 1.09], [4.0, 1.06], [4.2, 0.875], [4.16, 0.625], [3.875, 0.48], [3.39, 0.48]], [[3.53, 1.02], [3.72, 1.03], [3.94, 0.956], [4.02, 0.83], [3.99, 0.706], [3.78, 0.644], [3.36, 0.67]]],
  [[[4.05, 1.044], [4.34, 0.906], [4.56, 0.656], [4.53, 0.344], [4.31, 0.06], [3.94, -0.144]], [[4.06, 1.02], [4.28, 0.844], [4.34, 0.625], [4.28, 0.406], [4.09, 0.19], [3.7, 0.06]]],
  [[[3.94, 1.17], [4.375, 0.98], [4.72, 0.72], [4.86, 0.406], [4.78, 0.0], [4.575, -0.406]], [[3.95, 1.15], [4.34, 0.95], [4.56, 0.69], [4.675, 0.406], [4.59, 0.03], [4.28, -0.33]]],
  [[[4.06, 1.16], [4.53, 0.97], [4.875, 0.656], [5.075, 0.28], [5.075, -0.094], [5.0, -0.356]], [[4.075, 1.14], [4.5, 0.92], [4.78, 0.625], [4.925, 0.28], [4.925, -0.03], [4.825, -0.394]]],
  [[[4.44, 1.06], [4.875, 0.75], [5.125, 0.406], [5.25, 0.094], [5.225, -0.17]], [[4.45, 1.04], [4.84, 0.725], [5.07, 0.375], [5.175, 0.094], [5.18, -0.156]]],
];

/** The strokes of "Hexie hao", its middle at u = 0 reading along +u, as quads [u, v]: characters h high, w wide, `pitch` apart, strokes 2t wide. */
export function hexieStrokes(h: number, w: number, pitch: number, t: number): Pt[][] {
  const out: Pt[][] = [];
  HEXIE.forEach((glyph, i) => { for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) {
    const p = (q: Pt): Pt => [(i - 1) * pitch + (q[0] - 0.5) * w, q[1] * h], [a, b] = [p(stroke[k]!), p(stroke[k + 1]!)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t];
    out.push([[a[0] - ux * 0.6 + uy, a[1] - uy * 0.6 - ux], [b[0] + ux * 0.6 + uy, b[1] + uy * 0.6 - ux], [b[0] + ux * 0.6 - uy, b[1] + uy * 0.6 + ux], [a[0] - ux * 0.6 - uy, a[1] - uy * 0.6 + ux]]);
  } });
  return out;
}

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** A place head-on: x to the viewer's left. */
  const top = (x: number, y: number, proud: number): Vec3 => off(X, front([[Math.abs(x), y]])[0]!, x * e < 0 ? -1 : 1, proud);
  m.scope("panel lettering", () => {
    const tris: Vec3[] = [];
    for (const q of hexieStrokes(0.215, 0.27, 0.315, 0.0125)) { const c = q.map(([u, v]): Vec3 => top(-u, 1.855 + v, 0.006)); tris.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!); }
    m.facets("mark", tris, [e, 0.6, 0]);
  });
  m.scope("panel bolts", () => { for (const x of [1, -1]) for (const [z, y] of [[0.53, 2.17], [0.49, 1.73]] as Pt[]) m.rod("bolt", top(x * z, y, 0), top(x * z, y, 0.008), 0.014, 6); });
  // the single wiper: its arm from the screen's foot up to the viewer's left, the blade along the pane's edge
  m.scope("wiper", () => {
    m.rod("wiperArm", top(0.03, 2.3, 0), top(0.03, 2.3, 0.06), 0.045, 8);
    for (const o of [-0.022, 0.022]) for (const [a, b] of [[[0.03 + o, 2.3], [0.35 + o, 2.56]], [[0.35 + o, 2.56], [0.69 + o, 2.83]]] as Array<[Pt, Pt]>) m.rod("wiperArm", top(a[0], a[1], 0.065), top(b[0], b[1], 0.06), 0.011, 6);
    for (const [a, b] of [[[0.655, 2.44], [0.7, 2.72]], [[0.7, 2.72], [0.735, 2.98]], [[0.735, 2.98], [0.765, 3.2]]] as Array<[Pt, Pt]>) m.rod("wiperArm", top(a[0], a[1], 0.025), top(b[0], b[1], 0.025), 0.017, 6);
    m.rod("wiperArm", top(0.69, 2.83, 0.065), top(0.715, 2.83, 0.02), 0.016, 6);
  });
  m.scope("cover bolts", () => { for (const x of [1, -1]) for (const [z, y] of [[0.885, 1.25], [1.01, 1.25], [0.905, 1.435], [1.03, 1.425]] as Pt[]) m.rod("slot", top(x * z, y, 0), top(x * z, y, 0.006), 0.011, 5); });
  // the railway's mark under the cab window: the swirl leads the letters toward the nose on both sides
  m.scope("CRH mark", () => {
    for (const s of [1, -1]) {
      const run = s * e > 0, d0 = 2.95, y0 = 2.125, w = 0.235, h = 0.262;
      const put = (mat: string, pts: readonly Pt[]): void => m.facets(mat, flank(pts).map((q) => off(X, q, s, 0.006)), [0, 0, s]);
      put("lettering", boldCrh().map(([u, v]): Pt => [run ? d0 - u * 1.117 * w : d0 - (2.97 - u * 1.117) * w, y0 + v * h]));
      put("stripe", SWIRL.flatMap(([a, b]) => between(curve(a, 2), curve(b, 2)).flat()).map(([u, v]): Pt => [d0 - u * w, y0 + v * h]));
    }
  });
}

/** The nose from its tip to the seam, X the place of d behind the tip. */
export function drawCrh1aNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    underside(m, X);
    details(m, X);
  });
}
