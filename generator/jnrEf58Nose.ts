// The cab end of the JNR EF58 (jnrEf58.ts), drawn toward +X; the other end is the same turned round.
// Measured through two cameras solved together over EF58 122 and EF58 93 (3 - 5 px off of 1,280;
// assets/jnr-ef58/SOURCES.md), metres from the middle and the rail:
//
// - two faces meet in a shallow vee, 0.2 m back for each metre out; the keel stands at 9.42 over the
//   body's foot, 9.47 at the waist (y 2.45) and leans back over the screens to 9.33 at y 3.22;
// - screens 0.10 - 1.02 m out, y 2.69 - 3.16, each under its own gutter;
// - the bright moustache: level round the corners at y 1.965 - 2.14, falling to a point on the keel at 1.49;
// - tail lamps 0.95 out at y 1.76, the one big headlamp over the brow at y 3.56.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, inRoundRect, type NoseLayer, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The body's half width, the keel's foremost point, where the nose's surface meets the plain body. */
export const HALF_WIDTH = 1.4, TIP = 9.47, JOIN = 7.57;
/** The cab's foot, the middle body's foot, the moulding over the skirt, the skirt's paint edge, the waist. */
export const FOOT = 1.18, SILL = 1.466, RIB = 1.49, SKIRT = 1.573, WAIST = 2.45;
/** The section: upright to the eaves, then the roof. */
export const SECTION: readonly Pt[] = [[FOOT, 1.4], [3.22, 1.4], [3.32, 1.365], [3.42, 1.27], [3.5, 1.1], [3.55, 0.9], [3.6, 0.5], [3.61, 0.36]];
const PROFILE: readonly Pt[] = [[FOOT, 0.05], [WAIST, 0], [3.22, 0.14], [3.32, 0.18], [3.42, 0.28], [3.5, 0.46], [3.55, 0.68], [3.6, 1.15], [3.61, 1.5]];
export const ROWS = [FOOT, SILL, SKIRT, WAIST, 3.22, 3.32, 3.42, 3.5, 3.55, 3.6, 3.61];
const VEE = 0.2;

export interface EndPaint {
  /** The running number over the moustache. */
  number: string;
  body: string;
  skirt: string;
  /** The face between moulding and waist, back to the cab window; the body's paint when absent. */
  panel?: string;
  numberMat: string;
  trim: string;
  tank: string;
}

/** The triangles on one side of the keel. */
function halfOf(t: readonly Pt[], s: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) if (s * (t[i]![0] + t[i + 1]![0] + t[i + 2]![0]) > 1e-9) out.push(t[i]!, t[i + 1]!, t[i + 2]!);
  return out;
}

const table = (t: readonly Pt[], x: number): number => {
  for (let i = 1; i < t.length; i++) if (x <= t[i]![0]) { const a = t[i - 1]!, b = t[i]!; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); }
  return t[t.length - 1]![1];
};
/** The moustache's edges by the distance from the keel. */
const UPPER: readonly Pt[] = [[0, 1.5], [0.07, 1.64], [0.14, 1.766], [0.27, 1.91], [0.45, 2.05], [0.67, 2.125], [0.9, 2.14]];
const LOWER: readonly Pt[] = [[0, 1.492], [0.07, 1.578], [0.16, 1.66], [0.27, 1.73], [0.45, 1.855], [0.67, 1.94], [0.9, 1.965]];

/** The screens' middle and half sizes. */
const PANE = { c: 0.56, y: 2.925, hx: 0.46, hy: 0.235, r: 0.11 };

function noseOf(m: MeshBuilder, p: EndPaint): CabNose {
  const layers: NoseLayer[] = [];
  // the light panel takes the face and both corners, and ends where the flat side starts, ahead of the cab window
  if (p.panel) layers.push({ mat: p.panel, name: "face panel", inside: (q) => q.y >= RIB && q.y <= WAIST && Math.abs(q.u) <= 2, where: { face: true, y: [RIB, WAIST] } });
  layers.push(
    { mat: p.trim, name: "moustache", inside: (q) => { const a = Math.abs(q.lat); return q.y >= table(LOWER, a) && q.y <= table(UPPER, a) && q.d <= 1.3 + 1.25 * (q.y - 1.965); }, where: { y: [1.48, 2.15] } },
    { mat: "rubber", name: "screen rubber", inside: (q) => inRoundRect(Math.abs(q.lat), q.y, PANE.c, PANE.y, PANE.hx + 0.032, PANE.hy + 0.032, PANE.r + 0.03), where: { face: true, y: [2.6, 3.21] } },
    { mat: "glass", name: "screens", inside: (q) => inRoundRect(Math.abs(q.lat), q.y, PANE.c, PANE.y, PANE.hx, PANE.hy, PANE.r), where: { face: true, y: [2.6, 3.21] } },
  );
  return new CabNose(m, {
    e: 1, xTip: TIP, dJoin: TIP - JOIN, dSide: 0.66,
    profile: PROFILE.map((q): Pt => [q[0], q[1]]), half: SECTION.map((q): Pt => [q[0], q[1]]),
    corner: [[FOOT, 0.3], [3.22, 0.3], [3.5, 0.42], [3.61, 0.3]], cornerDepth: [[FOOT, 0.28], [3.22, 0.28], [3.5, 0.4], [3.61, 0.25]],
    reshape: (lat, _y, d) => d + VEE * lat,
    rows: ROWS, base: p.body, rowBase: (y) => (y < SKIRT ? p.skirt : p.body), layers, cols: [3, 4, 1, 1], cuts: [], tolerance: 0.012, capTop: p.body, capBottom: "under",
  });
}

const INK = { width: 0.58, weight: 0.17, gap: 0.2 };

/** Flat triangles cut along the keel, so that each half lies on its own face. */
function cutAtKeel(tris: ReadonlyArray<readonly [number, number]>): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) for (const s of [-1, 1]) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!], q: Pt[] = [];
    t.forEach((a, k) => {
      const b = t[(k + 1) % 3]!;
      if (s * a[0] >= 0) q.push([a[0], a[1]]);
      if (a[0] * b[0] < 0) q.push([0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])]);
    });
    for (let k = 1; k + 1 < q.length; k++) out.push(q[0]!, q[k]!, q[k + 1]!);
  }
  return out;
}

/** Everything on the cab end above the buffer beam. */
export function drawEnd(m: MeshBuilder, p: EndPaint): void {
  const nose = noseOf(m, p);
  m.scope("nose", () => nose.draw());
  const P = (lat: number, y: number, d: number): Vec3 => {
    const u = nose.uAt(lat, y), q = nose.at(u, y).p, n = nose.normal(u, y);
    return [q[0] + n[0] * d, q[1] + n[1] * d, q[2] + n[2] * d];
  };
  const run = (mat: string, r: number, d: number, pts: readonly Pt[], n = 4): void => { for (let i = 1; i < pts.length; i++) m.rod(mat, P(pts[i - 1]![0], pts[i - 1]![1], d), P(pts[i]![0], pts[i]![1], d), r, n); };
  m.scope("screen gutters", () => {
    for (const s of [-1, 1]) run(p.body, 0.02, 0.012, ([[0.045, 3.02], [0.045, 3.16], [0.12, 3.245], [0.55, 3.25], [0.97, 3.235], [1.075, 3.15], [1.085, 3.0]] as const).map(([a, y]): Pt => [s * a, y]));
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      // hung from over the screen, the blade upright
      m.rod("chrome", P(s * 0.8, 3.2, 0.035), P(s * 0.54, 2.98, 0.04), 0.011, 4);
      m.rod("chrome", P(s * 0.76, 3.2, 0.035), P(s * 0.53, 3.0, 0.045), 0.007, 4);
      m.rod("rubber", P(s * 0.54, 3.08, 0.022), P(s * 0.525, 2.79, 0.022), 0.01, 4);
      nose.plate("chrome", s * 0.79, 3.2, ngon(8, 0.028).map((q): Pt => [q[0]!, q[1]!]), 0.045, 0.05);
    }
  });
  m.scope("waist rails", () => {
    for (const s of [-1, 1]) {
      run(p.body, 0.014, 0.05, [[s * 0.2, 2.5], [s * 0.9, 2.5]]);
      for (const a of [0.22, 0.88]) m.rod(p.body, P(s * a, 2.5, -0.01), P(s * a, 2.5, 0.05), 0.01, 4, false);
    }
  });
  m.scope("headboard bracket", () => {
    m.slab(p.body, [[9.5, 2.42, -0.03], [9.5, 2.42, 0.03], [9.48, 2.58, 0.03], [9.48, 2.58, -0.03]], [-0.07, 0, 0]);
    m.slab(p.skirt, [[9.47, 1.28, -0.05], [9.47, 1.28, 0.05], [9.48, 1.5, 0.05], [9.48, 1.5, -0.05]], [-0.06, 0, 0]);
  });
  m.scope("number", () => {
    const h = 0.16, text = p.number.replace("EF", "EF "), t = cutAtKeel(letters(text, -wordWidth(text, h, INK) / 2, 2.19, h, false, INK));
    for (const s of [-1, 1]) m.scope(s < 0 ? "left half" : "right half", () => nose.decal(p.numberMat, halfOf(t, s), 0.008));
  });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      nose.plate(p.panel ?? p.body, s * 0.95, 1.765, ngon(10, 0.105).map((q): Pt => [q[0]!, q[1]!]), 0.014, 0.03);
      nose.plate(p.panel ?? p.body, s * 0.95, 1.765, ngon(10, 0.08).map((q): Pt => [q[0]!, q[1]!]), 0.034, 0.03);
      nose.plate("lampRed", s * 0.95, 1.765, ngon(10, 0.062).map((q): Pt => [q[0]!, q[1]!]), 0.046, 0.02);
    }
  });
  m.scope("moulding", () => {
    run(p.skirt, 0.014, 0.002, [-1.39, -1.3, -1.08, 0, 1.08, 1.3, 1.39].map((a): Pt => [a, RIB]), 4);
    // the tread over the coupler, broken by the keel
    for (const s of [-1, 1]) {
      const [a, b, c, d] = [P(s * 0.055, 1.44, 0), P(s * 0.68, 1.44, 0), P(s * 0.68, 1.44, 0.075), P(s * 0.055, 1.44, 0.075)];
      m.slab(p.skirt, [a, b, c, d], [0, -0.022, 0]);
      // the lamp irons at the skirt
      nose.plate(p.skirt, s * 0.96, 1.37, [[-0.035, -0.06], [0.035, -0.06], [0.035, 0.06], [-0.035, 0.06]], 0.05, 0.06);
    }
  });
  m.scope("headlamp", () => {
    const R = 0.195, y = 3.56, q = ngon(14, R, 0, 0, y), back = ngon(14, R * 0.82, 0, 0, y - 0.05), rim = ngon(14, R * 0.86, 0, 0, y);
    m.sweep(p.body, "x", back, 8.62, q, 9.05, true);
    m.sweep(p.body, "x", q, 9.05, q, 9.35, false);
    const at = (x: number, k: readonly (readonly number[])[], i: number): Vec3 => [x, k[i % 14]![1]!, k[i % 14]![0]!];
    for (let i = 0; i < 14; i++) m.facets("chrome", [at(9.35, q, i), at(9.35, q, i + 1), at(9.325, rim, i + 1), at(9.35, q, i), at(9.325, rim, i + 1), at(9.325, rim, i)], [1, 0, 0]);
    const lens: Vec3[] = [];
    for (let i = 1; i + 1 < 14; i++) lens.push(at(9.325, rim, 0), at(9.325, rim, i), at(9.325, rim, i + 1));
    m.facets("lampHead", lens, [1, 0, 0]);
  });
  m.scope("whistle", () => { m.rod("iron", [8.45, 3.4, -0.88], [8.45, 3.74, -0.88], 0.035, 7); m.rod("iron", [8.45, 3.7, -0.88], [8.45, 3.76, -0.88], 0.065, 8); });
}
