// The tea clipper Cutty Sark (1869) under sail, in the paint she wears at Greenwich: the
// model behind `veh-ship-cutty-sark` (docs/models/world-ships-passenger.md). The hull kit
// cannot say her counter stern, her stem's knee or the gilding that runs round them, so this
// module draws the whole ship; `cuttySarkSpec` keeps her figures for the family (budget,
// waterline, height).
//
// Measured off the photographs in assets/ship-cutty-sark. Metres from the taffrail (u),
// heights from the keel, the water at 6.1.
//   stern, from the quarter view at sea (74.7 px/m enlarged): the taffrail 1.65 m over the white
//     knuckle and 0.4 m aft of it, the counter's underside (white) rising 1.1 m from the sternpost,
//     the post upright at 4.3, the blade on it up into the counter (the draft marks give its scale)
//   sides, June 2012 (59 px/m enlarged at the mizzen): teak cap, a thin teak moulding 0.45 m under
//     it, the white line 1.4 m under it and 0.14 m wide; the rail sweeps in one sheer, stern to stem
//   the poop's white railing starts ahead of the mizzen, 15 m from the taffrail; the forecastle's 9 m from the stem
//   masts at 0.336, 0.593 and 0.813 of the hull from the stem; lower masts white, topmasts and
//     topgallant poles varnished with white doublings, yards black, gaff, boom and bowsprit white
//   yards, tops and crosstrees as fractions of each mast off the long-lens view of 1938, the upper
//     topsail yards hoisted as in the view at sea

import type { MeshBuilder } from "./meshBuilder.ts";
import { MeshBuilder as Builder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { LOD_PALETTE } from "./lodKit.ts";
import { lodBar } from "./lodAir.ts";
import { lerpTable, shipPalette, type HullForm, type Item, type ShipSpec } from "./hullKit.ts";
import { measureWaterRig } from "./waterRig.ts";

type P2 = readonly [number, number];

const L = 64.7;
const DRAFT = 6.1;
/** Where the hull itself ends at the rail; the stem's knee carries the figurehead on to L. */
const HEAD = 63.2;
const FORM: HullForm = { fine: true, length: L, beam: 11, depth: 7.1, draft: DRAFT, bow: "clipper", stern: "cruiser", section: "keel", entry: 0.36, run: 0.3, rake: 0.07, boot: 0, stripe: 0, screws: 0 };
const LIVERY: Record<string, string> = {
  hull: "#17191c", bottom: "#b8923c", stripe: "#f1efe8", deck: "#b08d62", seam: "#7d6040", white: "#f1efe8", black: "#1a1b1e", sail: "#efe9da",
  spar: "#1d1f22", mast: "#a9682f", teak: "#7e4a27", gilt: "#d9ad3c", rope: "#2e2720", blue: "#2c5fa8", red: "#b3262b", lead: "#6f7478",
};

/** The main truck: the ship's height, which stays what it was. */
const TRUCK = 46.7539;
/** The masts: metres from the stern, the truck's height. */
const MASTS: readonly P2[] = [[43, 42.6], [26.3, TRUCK], [12.2, 35.3]];

/** Her figures on the family's spec; the masts, for the height the waterline is measured against. */
export function cuttySarkSpec(): ShipSpec {
  const items: Item[] = MASTS.map((s): Item => ({ k: "rod", a: [s[0], 7, 0], b: [s[0], s[1], 0], r: 0.3, mat: "mast", name: "mast" }));
  return { kind: "sail", hull: FORM, livery: LIVERY, items };
}

// --- the lines ----------------------------------------------------------------------------

/** The rail's height along the ship: one sheer from the taffrail to the stem. */
const RAIL: P2[] = [[0, 9.72], [5, 9.36], [12, 8.92], [20, 8.56], [30, 8.36], [38, 8.42], [46, 8.72], [53, 9.2], [58, 9.76], [HEAD, 10.55]];
/** The stern's and the stem's profiles: height, metres from the stern. */
const STERN: P2[] = [[0, 4.45], [6.55, 4.28], [6.72, 3.9], [7.15, 2.95], [7.65, 1.65], [8.02, 0.5], [8.35, 0.4], [9.72, 0]];
const STEM: P2[] = [[0, 57.4], [0.5, 58.4], [1.6, 59.2], [3.6, 60.05], [DRAFT, 60.85], [7.3, 61.35], [8.6, 62], [9.6, 62.6], [10.55, HEAD]];
/** Half-breadths by station (0 the stern, 1 the stem) at the rail, the white line, the water and below it. */
const AT_RAIL: P2[] = [[0, 3.7], [0.03, 4.32], [0.07, 4.72], [0.13, 5.03], [0.22, 5.28], [0.35, 5.42], [0.5, 5.46], [0.65, 5.38], [0.74, 5.06], [0.82, 4.4], [0.88, 3.48], [0.93, 2.38], [0.965, 1.36], [0.985, 0.72], [1, 0.2]];
const AT_LINE: P2[] = [[0, 3.35], [0.03, 4.08], [0.07, 4.58], [0.13, 5], [0.22, 5.34], [0.35, 5.49], [0.5, 5.5], [0.65, 5.4], [0.74, 4.98], [0.82, 4.12], [0.88, 3.08], [0.93, 1.98], [0.965, 1.06], [0.985, 0.55], [1, 0.17]];
const AT_WATER: P2[] = [[0, 0.15], [0.04, 1.25], [0.08, 2.45], [0.13, 3.55], [0.2, 4.55], [0.3, 5.22], [0.42, 5.44], [0.55, 5.44], [0.66, 5.02], [0.75, 4.1], [0.83, 2.9], [0.9, 1.65], [0.95, 0.82], [1, 0.15]];
const AT_36: P2[] = [[0, 0.15], [0.05, 0.55], [0.1, 1.3], [0.16, 2.4], [0.24, 3.8], [0.33, 4.75], [0.45, 5.1], [0.55, 5.05], [0.65, 4.35], [0.75, 3.05], [0.84, 1.75], [0.92, 0.78], [1, 0.15]];
const AT_16: P2[] = [[0, 0.15], [0.08, 0.4], [0.15, 1.05], [0.25, 2.45], [0.36, 3.6], [0.47, 4.05], [0.56, 3.95], [0.67, 2.95], [0.78, 1.6], [0.88, 0.68], [1, 0.15]];
const AT_05: P2[] = [[0, 0.15], [0.15, 0.3], [0.3, 1], [0.47, 1.65], [0.6, 1.35], [0.75, 0.5], [0.9, 0.2], [1, 0.15]];
const KEEL = 0.15;
/** The white line's middle under the rail. */
const LINE = 1.4;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const rail = (u: number): number => lerpTable(RAIL, u);
/** The white line's height at a station. */
const lineY = (s: number): number => rail(2 + (HEAD - 2.6) * s) - LINE;

/** The half-breadth at a station and a height. */
function breadth(s: number, y: number): number {
  const yl = lineY(s);
  const line = lerpTable(AT_LINE, s);
  if (y >= yl) return line + (lerpTable(AT_RAIL, s) - line) * clamp01((y - yl) / LINE);
  const w = lerpTable(AT_WATER, s);
  if (y >= DRAFT) {
    const t = (y - DRAFT) / (yl - DRAFT);
    // right aft the counter flares out of the sternpost's narrow top
    const counter = Math.pow(clamp01((t - 0.2) / 0.8), 0.8);
    const side = Math.pow(t, s > 0.7 ? 1.1 : 0.85);
    return w + (line - w) * (counter + (side - counter) * clamp01(s / 0.09));
  }
  const b = lerpTable(AT_36, s);
  if (y >= 3.6) return b + (w - b) * Math.pow((y - 3.6) / (DRAFT - 3.6), 0.78);
  const c = lerpTable(AT_16, s);
  if (y >= 1.6) return c + (b - c) * Math.pow((y - 1.6) / 2, 0.85);
  const d = lerpTable(AT_05, s);
  if (y >= 0.5) return d + (c - d) * ((y - 0.5) / 1.1);
  return KEEL + (d - KEEL) * (Math.max(0, y) / 0.5);
}

/** The stern is a round counter: half an ellipse in plan, its corners BULGE ahead of its middle. */
const BULGE = 2.3;
const SWEEP = Math.asin(0.94);
const ARC = 4.5;
/** How far ahead of the stern's middle the surface lies `t` (0-1) of the way round to its corner at height y. */
const bulge = (y: number, t: number): number => (BULGE * Math.pow(Math.min(1, breadth(0, y) / 3.7), 2) * (1 - Math.cos(SWEEP * t))) / (1 - Math.cos(SWEEP));
const corner = (y: number): number => lerpTable(STERN, y) + bulge(y, 1);
const along = (s: number, y: number): number => corner(y) + (lerpTable(STEM, y) - corner(y)) * s;
/** The hull's half-breadth u metres from the stern. */
const half = (u: number, y: number): number => breadth(clamp01((u - corner(y)) / (lerpTable(STEM, y) - corner(y))), y);

/** The height d metres under the rail at a station (the rail rises along the ship, the station leans with it). */
function under(s: number, d: number): number {
  let y = rail(s * L) - d;
  for (let k = 0; k < 6; k++) y = rail(along(s, y)) - d;
  return y;
}

// --- drawing helpers ------------------------------------------------------------------------

const at = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];

function face(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  m.facets(mat, [a, b, c, a, c, d], n);
}

/** A quad wound outwards as given; corners that fall together leave a triangle or nothing. */
function patch(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void {
  const same = (p: Vec3, q: Vec3): boolean => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-4;
  if (!same(a, b) && !same(b, c) && !same(a, c)) m.tri(mat, a, b, c);
  if (!same(a, c) && !same(c, d) && !same(a, d)) m.tri(mat, a, c, d);
}

/** A thin flat strip seen from both sides: a ratline, a middle rail. */
function tape(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, h: number, n: Vec3): void {
  const p = (v: Vec3, d: number): Vec3 => [v[0], v[1] + d, v[2]];
  face(m, mat, p(a, -h), p(b, -h), p(b, h), p(a, h), n);
  face(m, mat, p(a, -h), p(b, -h), p(b, h), p(a, h), [-n[0], -n[1], -n[2]]);
}

/** A thin bar or a rope. */
const bar = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n = 3): void => m.rod(mat, a, b, r, n, n > 4);

/** A round limb from a to b, its radius going from ra to rb, closed at its far end (`caps` 2: at both, 0: open). */
function limb(m: MeshBuilder, mat: string, a: Vec3, ra: number, b: Vec3, rb: number, n = 6, caps = 1): void {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const t: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
  const ref: Vec3 = Math.abs(t[2]) > 0.99 ? [1, 0, 0] : [0, 0, 1];
  const dot = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2];
  const e: Vec3 = [ref[0] - dot * t[0], ref[1] - dot * t[1], ref[2] - dot * t[2]];
  const el = Math.hypot(e[0], e[1], e[2]);
  const f: Vec3 = [e[0] / el, e[1] / el, e[2] / el];
  const g: Vec3 = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]];
  const ring = (o: Vec3, r: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const c = Math.cos((k / n) * Math.PI * 2) * r;
      const s = Math.sin((k / n) * Math.PI * 2) * r;
      out.push([o[0] + c * f[0] + s * g[0], o[1] + c * f[1] + s * g[1], o[2] + c * f[2] + s * g[2]]);
    }
    return out;
  };
  const p = ring(a, ra);
  const q = ring(b, rb);
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    m.quad(mat, p[k]!, p[j]!, q[j]!, q[k]!);
  }
  if (caps === 0) return;
  for (let k = 1; k + 1 < n; k++) {
    m.tri(mat, q[0]!, q[k]!, q[k + 1]!);
    if (caps > 1) m.tri(mat, p[0]!, p[k + 1]!, p[k]!);
  }
}

/** An upright drum. */
function drum(m: MeshBuilder, mat: string, u: number, z: number, y0: number, y1: number, r0: number, r1: number, n = 10): void {
  const c = (k: number, r: number, y: number): Vec3 => at(u + Math.cos((k / n) * Math.PI * 2) * r, y, z + Math.sin((k / n) * Math.PI * 2) * r);
  for (let k = 0; k < n; k++) {
    const mid = ((k + 0.5) / n) * Math.PI * 2;
    face(m, mat, c(k, r0, y0), c(k + 1, r0, y0), c(k + 1, r1, y1), c(k, r1, y1), [Math.cos(mid), 0.01, Math.sin(mid)]);
    m.facets(mat, [at(u, y1, z), c(k, r1, y1), c(k + 1, r1, y1)], [0, 1, 0]);
  }
}

/** A box between two u, two z and two heights. */
const block = (m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number): void => m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1);

// --- a point on the painted skin --------------------------------------------------------------

/** The stem's knee, which carries the gilded boards on past the hull: its half-thickness. */
const KNEE: P2[] = [[60.5, 0.3], [HEAD, 0.24], [L, 0.18]];

/**
 * A point on the ship's side: `a` metres ahead of the stern's corner (from -ARC, the middle of
 * the stern, to 0 round the counter), `d` metres under the rail's line, on starboard (1) or port (-1).
 */
function skin(a: number, d: number, side: number): Vec3 {
  if (a < 0) {
    const t = 1 + a / ARC;
    const y = under(0, d);
    return [lerpTable(STERN, y) + bulge(y, t), y, side * (Math.sin(SWEEP * t) / Math.sin(SWEEP)) * breadth(0, y)];
  }
  let u = a + 2.4;
  let y = rail(u) - d;
  for (let k = 0; k < 5; k++) {
    u = corner(y) + a;
    y = rail(u) - d;
  }
  return [u, y, side * Math.max(half(u, y), u > 60.5 ? lerpTable(KNEE, u) : 0)];
}

/** The skin's point `o` metres proud of the plating, in the model's axes. */
function proud(a: number, d: number, side: number, o: number): Vec3 {
  const p = skin(a, d, side);
  const q = skin(Math.max(-ARC, a - 0.15), d, side);
  const r = skin(a + 0.15, d, side);
  const lo = skin(a, d + 0.12, side);
  const hi = skin(a, d - 0.12, side);
  const e: Vec3 = [r[0] - q[0], r[1] - q[1], r[2] - q[2]];
  const f: Vec3 = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const n: Vec3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const l = (Math.hypot(n[0], n[1], n[2]) || 1) * side;
  return at(p[0] + (n[0] / l) * o, p[1] + (n[1] / l) * o, p[2] + (n[2] / l) * o);
}

/** Which way the skin faces about a. */
const facing = (a: number, side: number): Vec3 => (a < 0 ? [-Math.cos(SWEEP * (1 + a / ARC)), 0.02, side * Math.sin(SWEEP * (1 + a / ARC))] : [a > 50 ? 0.3 : 0, 0.02, side]);

/** A ribbon along a line of (a, d) on the skin, its width going from w0 to w1. */
function ribbon(m: MeshBuilder, mat: string, pts: readonly P2[], w0: number, w1: number, side: number, o: number): void {
  const last = pts.length - 1;
  const edge = (k: number, s: number): Vec3 => {
    const p = pts[Math.max(0, k - 1)]!;
    const q = pts[Math.min(last, k + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = (w0 + ((w1 - w0) * k) / last) / 2;
    return proud(pts[k]![0] - (s * w * (q[1] - p[1])) / l, pts[k]![1] + (s * w * (q[0] - p[0])) / l, side, o);
  };
  for (let k = 0; k < last; k++) face(m, mat, edge(k, -1), edge(k + 1, -1), edge(k + 1, 1), edge(k, 1), facing((pts[k]![0] + pts[k + 1]![0]) / 2, side));
}

/** A volute: from angle a0 it winds `turn` times round (a, b), closing in from r. */
function curl(a: number, b: number, r: number, a0: number, turn: number, steps = 9): P2[] {
  const out: P2[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    out.push([a + Math.cos(a0 + turn * t * 7) * r * (1 - 0.78 * t), b + Math.sin(a0 + turn * t * 7) * r * (1 - 0.78 * t)]);
  }
  return out;
}

/** A line of (a, d) resampled `n` times between its first and last point. */
function smooth(pts: readonly P2[], n: number): P2[] {
  const out: P2[] = [];
  const a0 = pts[0]![0];
  const a1 = pts[pts.length - 1]![0];
  for (let k = 0; k <= n; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    out.push([a, lerpTable(pts, a)]);
  }
  return out;
}

// --- the hull -------------------------------------------------------------------------------

const STATIONS: readonly number[] = [0, 0.014, 0.034, 0.06, 0.09, 0.125, 0.17, 0.225, 0.29, 0.37, 0.46, 0.55, 0.63, 0.7, 0.76, 0.815, 0.86, 0.9, 0.932, 0.957, 0.976, 0.99, 1];
const ROWS = 13;
const ROW_MAT: readonly string[] = ["bottom", "bottom", "bottom", "bottom", "bottom", "hull", "hull", "hull", "hull", "stripe", "hull", "hull"];

/** A station's heights from the keel to the rail: the waterline and the white line's edges are real edges of the plating. */
function heights(s: number): number[] {
  const w = 0.07 + 0.07 * clamp01(1 - s / 0.12);
  const lo = under(s, LINE + w);
  const h = lo - DRAFT;
  return [0, 0.5, 1.6, 3.6, 4.9, DRAFT, DRAFT + h * 0.3, DRAFT + h * 0.55, DRAFT + h * 0.8, lo, under(s, LINE - w), under(s, 0.6), under(s, 0)];
}

function drawHull(m: MeshBuilder): void {
  const rows = STATIONS.map((s) => heights(s));
  const p = (i: number, j: number, side: number): Vec3 => {
    const y = rows[i]![j]!;
    return at(along(STATIONS[i]!, y), y, side * breadth(STATIONS[i]!, y));
  };
  const last = STATIONS.length - 1;
  m.scope("hull", () => {
    for (let j = 0; j + 1 < ROWS; j++) {
      const mat = ROW_MAT[j]!;
      for (let i = 0; i < last; i++) {
        // the white line ends where the trailboard's gilding takes it up
        const paint = mat === "stripe" && i >= last - 4 ? "hull" : mat;
        patch(m, paint, p(i, j, 1), p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1));
        patch(m, paint, p(i + 1, j, -1), p(i, j, -1), p(i, j + 1, -1), p(i + 1, j + 1, -1));
      }
      face(m, mat === "stripe" ? "hull" : mat, p(last, j, -1), p(last, j, 1), p(last, j + 1, 1), p(last, j + 1, -1), [1, 0, 0]);
    }
    for (let i = 0; i < last; i++) face(m, "bottom", p(i, 0, -1), p(i + 1, 0, -1), p(i + 1, 0, 1), p(i, 0, 1), [0, -1, 0]);
  });
  // the counter: round in plan, overhanging the sternpost, its underside white amidships
  m.scope("counter", () => {
    const steps = 12;
    const t = (k: number, j: number): Vec3 => {
      const y = rows[0]![j]!;
      const q = (k / steps) * 2 - 1;
      return at(lerpTable(STERN, y) + bulge(y, Math.abs(q)), y, (Math.sin(SWEEP * q) / Math.sin(SWEEP)) * breadth(0, y));
    };
    for (let j = 0; j + 1 < ROWS; j++) {
      for (let k = 0; k < steps; k++) {
        const mid = Math.abs(k + 0.5 - steps / 2);
        patch(m, j >= 6 && j <= 8 && mid < 3 ? "stripe" : ROW_MAT[j]!, t(k, j), t(k + 1, j), t(k + 1, j + 1), t(k, j + 1));
      }
    }
  });
  // the stem's knee under the bowsprit, the cutwater sweeping forward to the figurehead
  m.scope("knee of the head", () => {
    const lower: P2[] = [[60.9, 6.5], [61.75, 7.25], [62.65, 8.05], [63.5, 8.85], [64.25, 9.6], [L, 10.2]];
    const upper: P2[] = [[60.9, 8.6], [61.75, 9.2], [62.65, 9.9], [63.5, 10.1], [64.25, 10.25], [L, 10.45]];
    const v = (q: P2, side: number): Vec3 => at(q[0], q[1], side * lerpTable(KNEE, q[0]));
    for (let k = 0; k + 1 < lower.length; k++) {
      const a = lower[k]!;
      const b = lower[k + 1]!;
      const c = upper[k + 1]!;
      const d = upper[k]!;
      for (const side of [1, -1]) face(m, "hull", v(a, side), v(b, side), v(c, side), v(d, side), [0, 0, side]);
      face(m, "hull", v(a, -1), v(b, -1), v(b, 1), v(a, 1), [0.5, -1, 0]);
      face(m, "hull", v(d, -1), v(c, -1), v(c, 1), v(d, 1), [0, 1, 0]);
    }
    const e = lower.length - 1;
    face(m, "hull", v(lower[e]!, -1), v(lower[e]!, 1), v(upper[e]!, 1), v(upper[e]!, -1), [1, 0, 0]);
  });
  m.scope("rudder", () => {
    // a tall blade on the sternpost from the keel into the counter, its after edge rounding in at the head
    const blade: P2[] = [[4.3, 0.25], [2.82, 0.25], [2.74, 0.8], [2.72, 3.4], [2.8, 4.9], [3, 5.6], [3.2, DRAFT]];
    m.slab("bottom", [...blade, [4.25, DRAFT] as P2].map((q) => at(q[0], q[1], 0.16)), [0, 0, -0.32]);
    m.slab("hull", [at(4.25, DRAFT, 0.155), at(3.2, DRAFT, 0.155), at(3.42, 6.6, 0.155), at(3.45, 7.3, 0.155), at(4.25, 7.3, 0.155)], [0, 0, -0.31]);
    m.rod("bottom", at(4.28, 0.2, 0), at(4.28, DRAFT - 0.02, 0), 0.2, 8, true);
    // the pintle straps across the post
    for (const [y, aft] of [[1.15, 3.05], [2.8, 3.05], [4.45, 3.05], [5.85, 3.4]] as const) for (const side of [1, -1]) face(m, "black", at(aft, y, side * 0.19), at(5, y, side * 0.34), at(5, y + 0.16, side * 0.34), at(aft, y + 0.16, side * 0.19), [0, 0, side]);
  });
  // the draft marks at the sternpost and the stem, a tick a foot
  m.scope("draft marks", () => {
    for (const side of [1, -1]) {
      for (let k = 0; k < 8; k++) {
        const y = 4 + k * 0.305;
        for (const aft of [true, false]) {
          const u = aft ? 5.3 : lerpTable(STEM, y) - 0.75;
          const w = k % 2 ? 0.13 : 0.2;
          const q = (du: number, dy: number): Vec3 => at(u + du, y + dy, side * (half(u + du, y + dy) + 0.035));
          face(m, "white", q(-w, 0), q(w, 0), q(w, 0.13), q(-w, 0.13), [0, 0, side]);
        }
      }
    }
  });
}

/** The rail's line on the starboard side, from the stern's middle round the counter to the stem: where it stands and its outward normal in plan. */
interface EdgePoint { u: number; y: number; z: number; nu: number; nz: number }

function railLine(): EdgePoint[] {
  const pts: Vec3[] = [];
  for (let k = 0; k < 6; k++) pts.push(skin(-ARC * (1 - k / 6), 0, 1));
  for (const s of STATIONS) {
    const y = under(s, 0);
    pts.push([along(s, y), y, breadth(s, y)]);
  }
  return pts.map((p, k): EdgePoint => {
    const a = pts[Math.max(0, k - 1)]!;
    const b = pts[Math.min(pts.length - 1, k + 1)]!;
    const du = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = Math.hypot(du, dz);
    return k === 0 ? { u: p[0], y: p[1], z: p[2], nu: -1, nz: 0 } : { u: p[0], y: p[1], z: p[2], nu: -dz / l, nz: du / l };
  });
}

/** A point off the rail's line: `out` metres outwards, never across the centre line, `dy` over the rail. */
const off = (p: EdgePoint, out: number, dy: number, side: number): Vec3 => at(p.u + p.nu * out, p.y + dy, side * Math.max(0, p.z + p.nz * out));

/** A point inside the plating at the deck's edge, `drop` under the rail: the flared bow narrows below it. */
const inboard = (p: EdgePoint, inset: number, drop: number, side: number): Vec3 => {
  const u = p.u - p.nu * inset;
  const z = p.z - p.nz * inset;
  return at(u, p.y - drop, side * Math.max(0, drop > 0.5 ? Math.min(z, half(u, p.y - drop) - 0.14) : z));
};

/** The rail's line u metres from the stern, ahead of the counter's corner. */
function edgeAt(line: readonly EdgePoint[], u: number): EdgePoint {
  for (let k = 6; k + 1 < line.length; k++) {
    const a = line[k]!;
    const b = line[k + 1]!;
    if (u <= b.u) {
      const t = clamp01((u - a.u) / (b.u - a.u));
      return { u: a.u + (b.u - a.u) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, nu: a.nu + (b.nu - a.nu) * t, nz: a.nz + (b.nz - a.nz) * t };
    }
  }
  return line[line.length - 1]!;
}

/** Where the poop and the forecastle break, metres from the stern. */
const POOP = 15.2;
const FORECASTLE = 54.5;
/** The raised decks lie just under the rail, the main deck a bulwark below it. */
const RAISED = 0.14;
const WELL = 1.25;
const mainDeck = (u: number): number => rail(u) - WELL;
const highDeck = (u: number): number => rail(u) - RAISED;

function drawDecks(m: MeshBuilder, line: readonly EdgePoint[]): void {
  const IN = -0.2;
  const zone = (u0: number, u1: number): EdgePoint[] => {
    const inside = line.filter((p) => p.u > u0 + 0.05 && p.u < u1 - 0.05);
    return [...(u0 > 0 ? [edgeAt(line, u0)] : []), ...inside, edgeAt(line, u1)];
  };
  const zones = [{ pts: zone(-1, POOP), drop: RAISED, mat: "teak" }, { pts: zone(POOP, FORECASTLE), drop: WELL, mat: "white" }, { pts: zone(FORECASTLE, HEAD), drop: RAISED, mat: "teak" }];
  for (const zn of zones) {
    m.scope("deck", () => {
      for (let k = 0; k + 1 < zn.pts.length; k++) {
        const a = zn.pts[k]!;
        const b = zn.pts[k + 1]!;
        face(m, "deck", inboard(a, 0.18, zn.drop, -1), inboard(b, 0.18, zn.drop, -1), inboard(b, 0.18, zn.drop, 1), inboard(a, 0.18, zn.drop, 1), [0, 1, 0]);
      }
      // the seams between the planks
      for (let j = -4; j <= 4; j++) {
        const z = j * 1.05;
        for (let k = 0; k + 1 < zn.pts.length; k++) {
          const a = inboard(zn.pts[k]!, 0.2, zn.drop - 0.015, 1);
          const b = inboard(zn.pts[k + 1]!, 0.2, zn.drop - 0.015, 1);
          if (Math.min(a[2], b[2]) < Math.abs(z) + 0.05) continue;
          face(m, "seam", [a[0], a[1], z - 0.025], [b[0], b[1], z - 0.025], [b[0], b[1], z + 0.025], [a[0], a[1], z + 0.025], [0, 1, 0]);
        }
      }
    });
    m.scope("bulwark", () => {
      for (const side of [1, -1]) {
        for (let k = 0; k + 1 < zn.pts.length; k++) {
          const a = zn.pts[k]!;
          const b = zn.pts[k + 1]!;
          const n: Vec3 = [a.nu + b.nu, 0, side * (a.nz + b.nz)];
          // inside: the white bulwark of the well deck, the low waterway of the raised decks
          face(m, zn.mat, inboard(a, 0.2, zn.drop + 0.02, side), inboard(b, 0.2, zn.drop + 0.02, side), off(b, IN, 0.1, side), off(a, IN, 0.1, side), [-n[0], 0, -n[2]]);
          // the teak cap rail: its top, its rounded outer edge and its underside
          face(m, "teak", off(a, IN, 0.1, side), off(b, IN, 0.1, side), off(b, 0.08, 0.1, side), off(a, 0.08, 0.1, side), [0, 1, 0]);
          face(m, "teak", off(a, 0.12, -0.05, side), off(b, 0.12, -0.05, side), off(b, 0.08, 0.1, side), off(a, 0.08, 0.1, side), n);
          face(m, "teak", off(a, -0.02, -0.05, side), off(b, -0.02, -0.05, side), off(b, 0.12, -0.05, side), off(a, 0.12, -0.05, side), [0, -1, 0]);
        }
      }
    });
  }
  m.scope("breaks", () => {
    for (const [u, dir] of [[POOP, 1], [FORECASTLE, -1]] as const) {
      const e = edgeAt(line, u);
      // inside the plating at the well deck's height: the flared bow narrows below the rail
      const z = Math.min(e.z + IN, half(u, e.y - WELL) - 0.14);
      const o = u + dir * 0.02;
      face(m, "white", at(o, e.y - WELL - 0.02, -z), at(o, e.y - WELL - 0.02, z), at(o, e.y - RAISED, z), at(o, e.y - RAISED, -z), [dir, 0, 0]);
      block(m, "teak", Math.min(u - dir * 0.15, u + dir * 0.1), Math.max(u - dir * 0.15, u + dir * 0.1), -z, z, e.y - RAISED - 0.05, e.y - RAISED + 0.08);
      for (const s of [1, -1]) {
        face(m, "teak", at(o + dir * 0.03, e.y - WELL + 0.05, s * 1.1), at(o + dir * 0.03, e.y - WELL + 0.05, s * 1.8), at(o + dir * 0.03, e.y - 0.3, s * 1.8), at(o + dir * 0.03, e.y - 0.3, s * 1.1), [dir, 0, 0]);
        // the ladders up to the raised deck
        for (let k = 0; k < 4; k++) block(m, "teak", Math.min(u + dir * (0.9 - k * 0.2), u + dir * 0.12), Math.max(u + dir * (0.9 - k * 0.2), u + dir * 0.12), s * (z - 0.8) - 0.35, s * (z - 0.8) + 0.35, e.y - WELL + 0.12 + k * 0.25, e.y - WELL + 0.17 + k * 0.25);
      }
    }
  });
}

/** The white open railing round the poop and the forecastle, standing on the cap rail. */
function drawRailing(m: MeshBuilder, line: readonly EdgePoint[]): void {
  const poop: EdgePoint[] = line.slice(0, 7);
  for (let k = 1; k <= 8; k++) poop.push(edgeAt(line, line[6]!.u + ((POOP - line[6]!.u) * k) / 8));
  const bow: EdgePoint[] = [];
  for (let k = 0; k <= 5; k++) bow.push(edgeAt(line, FORECASTLE + ((61.6 - FORECASTLE) * k) / 5));
  m.scope("open railing", () => {
    for (const side of [1, -1]) {
      [poop, bow].forEach((posts, run) => {
        posts.forEach((p, k) => {
          // the post amidships at the taffrail stands once
          if (run > 0 || k > 0 || side > 0) bar(m, "white", off(p, -0.06, 0.08, side), off(p, -0.06, 1, side), 0.035);
          if (k === 0) return;
          const q = posts[k - 1]!;
          tape(m, "white", off(q, -0.06, 0.54, side), off(p, -0.06, 0.54, side), 0.022, [p.nu, 0, side * p.nz]);
          bar(m, "white", off(q, -0.06, 0.98, side), off(p, -0.06, 0.98, side), 0.032);
        });
      });
    }
  });
}

// --- the paint and the gilding ----------------------------------------------------------------

/** The thin teak moulding along the whole topside, under the cap. */
function drawMoulding(m: MeshBuilder): void {
  m.scope("moulding", () => {
    const pts: P2[] = [];
    for (let k = 0; k <= 6; k++) pts.push([-ARC + (ARC * k) / 6, 0.45]);
    // at the plating's own stations, so it lies on the flat of every strake
    for (const s of STATIONS) {
      const y = under(s, 0.45);
      if (s > 0 && s < 0.99) pts.push([s * (lerpTable(STEM, y) - corner(y)), 0.45]);
    }
    for (const side of [1, -1]) ribbon(m, "teak", pts, 0.08, 0.08, side, 0.045);
  });
}

/** The gilding round the counter: a rope moulding arched over the black panel, scrolls above it, the star amidships. */
function drawSternCarving(m: MeshBuilder): void {
  const arch: P2[] = [[-ARC, 0.98], [-2.4, 0.98], [-0.6, 1.0], [0.6, 1.06], [1.7, 1.2], [2.5, 1.34]];
  const head: P2[] = [[-ARC, 0.58], [-1.5, 0.58], [0.5, 0.62], [2, 0.74], [3.4, 0.94], [5, 1.14], [6.9, 1.27]];
  m.scope("stern carving", () => {
    for (const side of [1, -1]) {
      ribbon(m, "gilt", smooth(arch, 14), 0.13, 0.11, side, 0.07);
      ribbon(m, "gilt", smooth(head, 16), 0.05, 0.05, side, 0.05);
      // the name's board between them, as gold strokes
      for (let k = 0; k < 8; k++) {
        const a = -0.75 + k * 0.24;
        const d = lerpTable(arch, a) - 0.14;
        ribbon(m, "gilt", [[a, d], [a + (k % 2 ? 0.07 : -0.04), d - 0.15]], 0.07, 0.07, side, 0.06);
      }
      // acanthus scrolls round the stern and trailing forward down to the white line
      for (const c of [[-3.45, 0.78, 0.15, 1], [-2.75, 0.8, 0.14, -1], [-2.05, 0.78, 0.15, 1], [-1.35, 0.8, 0.14, -1], [1.35, 0.95, 0.13, 1], [2.9, 1.06, 0.15, -1], [3.7, 1.16, 0.13, 1], [4.5, 1.22, 0.11, -1]] as const) {
        ribbon(m, "gilt", curl(c[0], c[1], c[2] * 1.2, c[3] > 0 ? 2.6 : 3.7, c[3]), 0.075, 0.035, side, 0.065);
      }
      for (const a of [-3.1, -2.4, -1.7, 2.1, 3.3, 4.1, 4.95, 5.6, 6.3]) {
        const d = a < 0 ? 0.78 : lerpTable([[2, 1.02], [3.3, 1.14], [5, 1.22], [6.4, 1.29]], a);
        ribbon(m, "gilt", [[a - 0.24, d + 0.05], [a, d - 0.02], [a + 0.24, d - 0.09]], 0.13, 0.03, side, 0.055);
      }
      // the round boss where the rope ends, the pendants on the black panel
      ribbon(m, "gilt", curl(2.5, 1.14, 0.17, 0, 0.9, 8), 0.09, 0.09, side, 0.085);
      for (const a of [-2.9, -0.9]) for (let k = 0; k < 3; k++) ribbon(m, "gilt", [[a, 1.02 + k * 0.1], [a, 1.14 + k * 0.1]], 0.17 - k * 0.045, 0.06, side, 0.06);
    }
    // amidships: the star in its garter and ring, the merchant's badge with its rays under it
    const c = skin(-ARC, 0.8, 1);
    const disc = (mat: string, y: number, r: number, ry: number, o: number, n: number, star = 1): void => {
      const mid = at(lerpTable(STERN, y) - o, y, 0);
      const pts: Vec3[] = [];
      for (let k = 0; k < n; k++) {
        const e = (i: number): Vec3 => {
          const q = i % 2 ? star : 1;
          const w = (i / n) * Math.PI * 2 + Math.PI / 2;
          return at(lerpTable(STERN, y + Math.sin(w) * ry * q) - o, y + Math.sin(w) * ry * q, Math.cos(w) * r * q);
        };
        pts.push(mid, e(k), e(k + 1));
      }
      m.facets(mat, pts, [-1, 0.05, 0]);
    };
    disc("gilt", c[1], 0.42, 0.42, 0.13, 20, 0.9);
    disc("blue", c[1], 0.25, 0.25, 0.16, 12);
    disc("red", c[1], 0.17, 0.17, 0.18, 10);
    disc("gilt", c[1], 0.19, 0.19, 0.2, 10, 0.42);
    const y = under(0, 1.2);
    disc("gilt", y, 0.42, 0.17, 0.07, 16, 0.72);
    disc("blue", y, 0.27, 0.11, 0.09, 12);
    disc("gilt", y, 0.2, 0.07, 0.11, 10);
  });
}

/** The gilded trailboards from the white line to the figurehead's feet, the head rails over them and the vine along the bow. */
function drawBowCarving(m: MeshBuilder): void {
  m.scope("trailboards", () => {
    // in metres from the stern and heights, laid on the plating and the knee
    const upper: P2[] = [[57.6, 8.3], [59.3, 8.5], [60.8, 8.78], [62.2, 9.2], [63.3, 9.68], [64.35, 10.22]];
    const lower: P2[] = [[57.9, 7.72], [59.5, 7.85], [60.9, 8.05], [62.2, 8.4], [63.3, 8.94], [64.25, 9.68]];
    const rails: P2[] = [[59, 9.3], [60.5, 9.42], [62, 9.7], [63.2, 10.02], [64.2, 10.42]];
    const on = (u: number, y: number, side: number, o: number): Vec3 => at(u, y, side * (Math.max(half(u, y), lerpTable(KNEE, u)) + o));
    const strip = (mat: string, pts: readonly P2[], w0: number, w1: number, side: number, o: number): void => {
      const last = pts.length - 1;
      const edge = (k: number, s: number): Vec3 => {
        const p = pts[Math.max(0, k - 1)]!;
        const q = pts[Math.min(last, k + 1)]!;
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const w = (w0 + ((w1 - w0) * k) / last) / 2;
        return on(pts[k]![0] - (s * w * (q[1] - p[1])) / l, pts[k]![1] + (s * w * (q[0] - p[0])) / l, side, o);
      };
      for (let k = 0; k < last; k++) face(m, mat, edge(k, -1), edge(k + 1, -1), edge(k + 1, 1), edge(k, 1), [0.4, 0, side]);
    };
    for (const side of [1, -1]) {
      strip("gilt", smooth(upper, 12), 0.1, 0.13, side, 0.07);
      strip("gilt", smooth(lower, 12), 0.1, 0.13, side, 0.07);
      strip("gilt", smooth(rails, 8), 0.05, 0.06, side, 0.06);
      // the scrolls between the two borders, closing in towards the figurehead
      for (let k = 0; k < 9; k++) {
        const u = 58.3 + k * 0.66;
        const y = (lerpTable(upper, u) + lerpTable(lower, u)) / 2;
        const turn = k % 2 ? 1 : -1;
        strip("gilt", curl(u, y, 0.25 - k * 0.006, turn > 0 ? 2.4 : 3.9, turn), 0.075, 0.035, side, 0.075);
        if (k < 8) strip("gilt", [[u + 0.14, y - turn * 0.16], [u + 0.36, y + 0.06], [u + 0.56, y + turn * 0.2]], 0.05, 0.1, side, 0.065);
      }
      // the sun's blue medallion near her feet
      strip("blue", [[63.42, 9.38], [63.66, 9.52]], 0.24, 0.24, side, 0.095);
      // the slender vine between the moulding and the white line
      // two thin stems winding round each other
      for (const turn of [1, -1]) {
        const vine: P2[] = [];
        for (let k = 0; k <= 30; k++) {
          const u = 54.9 + k * 0.177;
          vine.push([u, rail(u) - 0.88 + turn * 0.1 * Math.sin((k / 30) * Math.PI * 7)]);
        }
        strip("gilt", vine, 0.04, 0.03, side, turn > 0 ? 0.05 : 0.06);
      }
    }
  });
  // Nannie, the witch of Tam o' Shanter, white under the bowsprit: her gown sweeping up off the knee,
  // her hair streaming aft, the grey mare's tail in her outstretched hand
  m.scope("figurehead", () => {
    limb(m, "white", at(63.95, 9.72, 0), 0.24, at(64.75, 10.28, 0), 0.36, 8);
    limb(m, "white", at(64.72, 10.26, 0), 0.36, at(65.35, 10.72, 0), 0.25, 8);
    limb(m, "white", at(65.33, 10.7, 0), 0.25, at(65.78, 11.02, 0), 0.31, 8);
    limb(m, "white", at(65.76, 11, 0), 0.3, at(65.95, 11.18, 0), 0.1, 8);
    limb(m, "white", at(65.98, 11.12, 0), 0.17, at(66.2, 11.42, 0), 0.16, 7, 2);
    limb(m, "white", at(66.1, 11.42, 0), 0.18, at(65.35, 11.36, 0), 0.03, 6, 2);
    for (const side of [1, -1]) {
      limb(m, "white", at(65.85, 11, side * 0.24), 0.1, at(66.35, 10.92, side * 0.34), 0.085, 6);
      limb(m, "white", at(66.32, 10.92, side * 0.34), 0.085, at(66.95, 11.12, side * 0.16), 0.06, 6);
      // the gown's gilded hem
      bar(m, "gilt", at(64.15, 10.02, side * 0.3), at(64.95, 10.28, side * 0.35), 0.035);
    }
    limb(m, "black", at(66.95, 11.16, 0.14), 0.07, at(67.02, 10.4, 0.14), 0.02, 5, 2);
  });
}

/** The catheads with their gilded stars, the stocked anchors catted under them, the hawse pipes. */
function drawAnchors(m: MeshBuilder, line: readonly EdgePoint[]): void {
  m.scope("ground tackle", () => {
    const e = edgeAt(line, 57.2);
    for (const side of [1, -1]) {
      const root: Vec3 = at(e.u - 0.3, e.y + 0.02, side * (e.z - 0.5));
      const tip: Vec3 = at(e.u + 0.5, e.y + 0.3, side * (e.z + 1.25));
      m.rod("black", root, tip, 0.24, 4, true);
      m.rod("gilt", [tip[0] + 0.005, tip[1], tip[2] + side * 0.005], [tip[0] + 0.02, tip[1] + 0.01, tip[2] + side * 0.05], 0.16, 5, true);
      // the anchor hangs from it: shank, stock along the side, arms and palms
      const z = side * (e.z + 0.95);
      const u = e.u + 0.35;
      bar(m, "black", at(u, e.y + 0.1, z), at(u, e.y - 0.35, z), 0.05);
      limb(m, "black", at(u, e.y - 0.35, z), 0.08, at(u, e.y - 2.35, z), 0.12, 6, 2);
      limb(m, "teak", at(u - 1.15, e.y - 0.62, z), 0.07, at(u + 1.15, e.y - 0.62, z), 0.07, 4, 2);
      for (const d of [1, -1]) {
        limb(m, "black", at(u, e.y - 2.3, z), 0.12, at(u + d * 0.8, e.y - 1.75, z), 0.07, 5);
        m.slab("black", [at(u + d * 0.62, e.y - 1.78, z - 0.2), at(u + d * 0.62, e.y - 1.78, z + 0.2), at(u + d * 0.9, e.y - 1.5, z)], [d * 0.05, -0.06, 0]);
      }
      // the chain to the hawse pipe
      const h = (a: number, y: number, o: number): Vec3 => at(a, y, side * (half(a, y) + o));
      bar(m, "black", at(u, e.y - 0.45, z), h(59.4, 7.35, 0.05), 0.05);
      const ring: P2[] = [];
      for (let k = 0; k < 8; k++) ring.push([59.4 + Math.cos((k / 8) * Math.PI * 2) * 0.2, 7.3 + Math.sin((k / 8) * Math.PI * 2) * 0.2]);
      ring.forEach((q, k) => {
        const r = ring[(k + 1) % 8]!;
        const inner = (v: P2): Vec3 => h(59.4 + (v[0] - 59.4) * 0.6, 7.3 + (v[1] - 7.3) * 0.6, 0.05);
        face(m, "white", h(q[0], q[1], 0.05), h(r[0], r[1], 0.05), inner(r), inner(q), [0.3, 0, side]);
      });
    }
  });
}

// --- the decks' furniture ------------------------------------------------------------------------

/** A teak deckhouse with its white roof, its windows and doors. */
function house(m: MeshBuilder, name: string, u0: number, u1: number, hw: number, h: number): void {
  const y0 = mainDeck((u0 + u1) / 2);
  const foot = Math.min(mainDeck(u0), mainDeck(u1), y0) - 0.05;
  const y1 = y0 + h;
  m.scope(name, () => {
    block(m, "white", u0 - 0.06, u1 + 0.06, -hw - 0.06, hw + 0.06, foot, y0 + 0.3);
    m.box("teak", (u0 + u1) / 2 - L / 2, 0, u1 - u0, hw * 2, y0 + 0.28, y1, 0, false);
    block(m, "white", u0 - 0.2, u1 + 0.2, -hw - 0.2, hw + 0.2, y1, y1 + 0.14);
    const n = Math.round((u1 - u0) / 1.5);
    for (const side of [1, -1]) {
      for (let k = 0; k < n; k++) {
        const u = u0 + ((u1 - u0) * (k + 0.5)) / n;
        const q = (mat: string, hu: number, a: number, b: number, o: number): void => face(m, mat, at(u - hu, a, side * (hw + o)), at(u + hu, a, side * (hw + o)), at(u + hu, b, side * (hw + o)), at(u - hu, b, side * (hw + o)), [0, 0, side]);
        if (k === 1) q("white", 0.36, y0 + 0.34, y1 - 0.2, 0.02);
        else {
          q("white", 0.4, y0 + 0.92, y1 - 0.28, 0.02);
          q("glass", 0.3, y0 + 1.02, y1 - 0.38, 0.035);
        }
      }
      for (const end of [-1, 1]) {
        const u = end < 0 ? u0 - 0.02 : u1 + 0.02;
        face(m, "white", at(u, y0 + 0.34, side * (hw * 0.45 - 0.35)), at(u, y0 + 0.34, side * (hw * 0.45 + 0.35)), at(u, y1 - 0.15, side * (hw * 0.45 + 0.35)), at(u, y1 - 0.15, side * (hw * 0.45 - 0.35)), [end, 0, 0]);
      }
    }
  });
}

/** A ship's boat, keel at y, under its canvas cover. */
function boat(m: MeshBuilder, u: number, y: number, z: number, len: number, r: number): void {
  const st: P2[] = [[-1, 0.12], [-0.72, 0.68], [-0.25, 1], [0.3, 0.97], [0.75, 0.6], [1, 0.05]];
  const p = (k: number, j: number, side: number): Vec3 => {
    const [t, w] = st[k]!;
    const lift = 0.3 * t * t;
    const row: P2 = ([[0, 0.05 + 0.22 * t * t], [0.72, 0.42 + lift * 0.6], [1, 1.05 + lift]] as const)[j]!;
    return at(u + (t * len) / 2, y + row[1] * r, z + side * row[0] * w * r);
  };
  for (let k = 0; k + 1 < st.length; k++) {
    for (const side of [1, -1]) {
      for (let j = 0; j < 2; j++) face(m, "white", p(k, j, side), p(k + 1, j, side), p(k + 1, j + 1, side), p(k, j + 1, side), [0, j === 0 ? -1 : -0.2, side]);
      const ridge = (i: number): Vec3 => at(u + (st[i]![0] * len) / 2, y + (1.25 + 0.3 * st[i]![0] * st[i]![0]) * r, z);
      face(m, "white", p(k, 2, side), p(k + 1, 2, side), ridge(k + 1), ridge(k), [0, 1, side * 0.2]);
    }
  }
}

function drawFittings(m: MeshBuilder, line: readonly EdgePoint[]): void {
  house(m, "forward deckhouse", 33.6, 41, 2.3, 2.15);
  house(m, "after deckhouse", 18, 24.2, 2.3, 2.15);
  m.scope("hatches", () => {
    for (const [u0, u1, hw] of [[28.9, 32.3, 1.7], [45.6, 48, 1.3], [16.2, 17.2, 0.8]] as const) {
      const y = mainDeck((u0 + u1) / 2);
      block(m, "teak", u0, u1, -hw, hw, y - 0.08, y + 0.5);
      block(m, "lead", u0 + 0.12, u1 - 0.12, -hw + 0.12, hw - 0.12, y + 0.45, y + 0.62);
      for (const t of [0.3, 0.7]) block(m, "black", u0 + (u1 - u0) * t - 0.05, u0 + (u1 - u0) * t + 0.05, -hw - 0.03, hw + 0.03, y + 0.4, y + 0.66);
    }
  });
  m.scope("boats", () => {
    // two lifeboats on the after house under tall curved davits, two skiffs on the forward one
    const roof = mainDeck(21.1) + 2.29;
    for (const side of [1, -1]) {
      boat(m, 21.1, roof + 0.3, side * 1.45, 7, 0.92);
      for (const du of [-1.9, 1.9]) block(m, "teak", 21.1 + du - 0.12, 21.1 + du + 0.12, side * 1.45 - 0.6, side * 1.45 + 0.6, roof - 0.02, roof + 0.44);
      for (const u of [17.5, 24.7]) {
        const e = edgeAt(line, u);
        const z = e.z - 0.42;
        const top = e.y + 3.3;
        const inb = u < 21 ? 0.25 : -0.25;
        const bend: Vec3[] = [at(u, mainDeck(u) - 0.05, side * z), at(u, top - 0.9, side * z), at(u + inb * 0.3, top - 0.25, side * (z - 0.35)), at(u + inb, top, side * (z - 1)), at(u + inb * 2, top - 0.08, side * (z - 1.75))];
        for (let k = 0; k + 1 < bend.length; k++) bar(m, "white", bend[k]!, bend[k + 1]!, 0.085 - k * 0.008, 5);
        bar(m, "rope", bend[4]!, at(u < 21 ? 18.1 : 24.1, roof + 1.45, side * 1.45), 0.03);
      }
      const fy = mainDeck(38) + 2.29;
      boat(m, 37.6, fy + 0.2, side * 1.1, 5.2, 0.78);
      for (const du of [-1.3, 1.3]) block(m, "teak", 37.6 + du - 0.1, 37.6 + du + 0.1, side * 1.1 - 0.5, side * 1.1 + 0.5, fy - 0.02, fy + 0.32);
    }
  });
  m.scope("poop fittings", () => {
    const y = (u: number): number => highDeck(u) - 0.03;
    // the saloon's skylight, the companion, the wheel before its white box, the binnacle
    block(m, "teak", 6.2, 8.9, -1, 1, y(8.9), y(7) + 0.62);
    for (const side of [1, -1]) {
      face(m, "glass", at(6.3, y(7) + 0.64, side * 1), at(8.8, y(7) + 0.64, side * 1), at(8.8, y(7) + 1.05, 0), at(6.3, y(7) + 1.05, 0), [0, 1, side]);
      for (const u of [6.25, 7.13, 8, 8.85]) bar(m, "teak", at(u, y(7) + 0.64, side), at(u, y(7) + 1.08, 0), 0.05);
    }
    for (const u of [6.24, 8.86]) m.facets("teak", [at(u, y(7) + 0.6, -1), at(u, y(7) + 0.6, 1), at(u, y(7) + 1.05, 0)], [u < 7 ? -1 : 1, 0, 0]);
    block(m, "teak", 13.5, 14.9, -0.75, 0.75, y(14.9), y(14) + 1.5);
    block(m, "white", 13.35, 15, -0.9, 0.9, y(14) + 1.5, y(14) + 1.6);
    face(m, "white", at(14.93, y(14) + 0.1, -0.35), at(14.93, y(14) + 0.1, 0.35), at(14.93, y(14) + 1.35, 0.35), at(14.93, y(14) + 1.35, -0.35), [1, 0, 0]);
    block(m, "white", 2.1, 3.3, -0.6, 0.6, y(3.3), y(2.7) + 0.95);
    m.rod("teak", at(3.3, y(2.7) + 0.75, 0), at(3.75, y(2.7) + 0.75, 0), 0.09, 6, true);
    for (let k = 0; k < 8; k++) {
      const w = (k / 8) * Math.PI * 2;
      const v = ((k + 1) / 8) * Math.PI * 2;
      const q = (a: number, r: number): Vec3 => at(3.6, y(2.7) + 0.75 + Math.sin(a) * r, Math.cos(a) * r);
      bar(m, "teak", q(w, 0.6), q(v, 0.6), 0.05, 4);
      bar(m, "teak", q(w, 0), q(w, 0.82), 0.03);
    }
    drum(m, "teak", 4.7, 0, y(4.7), y(4.7) + 0.95, 0.24, 0.2, 8);
    drum(m, "gilt", 4.7, 0, y(4.7) + 0.95, y(4.7) + 1.3, 0.22, 0.08, 8);
    for (const side of [1, -1]) for (const u of [3.9, 9.8]) for (const d of [-0.28, 0.28]) drum(m, "black", u + d, side * (half(u, highDeck(u)) - 0.75), y(u) - 0.03, y(u) + 0.5, 0.13, 0.15, 6);
  });
  m.scope("forecastle fittings", () => {
    const y = (u: number): number => highDeck(u) - 0.05;
    drum(m, "teak", 57.6, 0, y(57.6), y(57.6) + 0.85, 0.46, 0.34, 10);
    drum(m, "black", 57.6, 0, y(57.6) + 0.85, y(57.6) + 1.08, 0.6, 0.56, 10);
    for (const side of [1, -1]) {
      for (const d of [-0.3, 0.3]) drum(m, "black", 59.8 + d, side * 0.95, y(59.5), y(59.8) + 0.5, 0.13, 0.15, 6);
      limb(m, "white", at(56, y(56), side * 1.9), 0.2, at(56, y(56) + 0.75, side * 1.9), 0.2, 7, 0);
      limb(m, "white", at(55.95, y(56) + 0.72, side * 1.9), 0.21, at(56.4, y(56) + 1.05, side * 1.9), 0.36, 7);
    }
    // the ship's bell in its belfry at the break
    for (const s of [1, -1]) bar(m, "teak", at(54.9, y(54.9), s * 0.35), at(54.9, y(54.9) + 1.3, s * 0.35), 0.06, 4);
    block(m, "teak", 54.78, 55.02, -0.5, 0.5, y(54.9) + 1.3, y(54.9) + 1.42);
    drum(m, "gilt", 54.9, 0, y(54.9) + 0.85, y(54.9) + 1.28, 0.24, 0.12, 8);
  });
  m.scope("main deck fittings", () => {
    const y = mainDeck(25.5) - 0.04;
    // the galley's chimney, the pumps abaft the main mast with their flywheels, a capstan, the spare spars along the bulwarks
    drum(m, "black", 35.2, 1.55, mainDeck(35) + 2.25, mainDeck(35) + 3.3, 0.17, 0.17, 8);
    block(m, "teak", 24.9, 25.5, -0.75, 0.75, y, y + 0.9);
    for (const side of [1, -1]) {
      for (let k = 0; k < 8; k++) {
        const q = (i: number): Vec3 => at(25.2 + Math.cos((i / 8) * Math.PI * 2) * 0.6, y + 1.05 + Math.sin((i / 8) * Math.PI * 2) * 0.6, side * 0.95);
        bar(m, "black", q(k), q(k + 1), 0.05);
      }
      const z = half(36, 7.3) - 0.6;
      limb(m, "mast", at(29, mainDeck(29) + 0.2, side * z), 0.17, at(42, mainDeck(42) + 0.2, side * (z - 0.15)), 0.12, 6, 2);
      for (const u of [31, 40]) block(m, "teak", u - 0.1, u + 0.1, side * z - 0.35, side * z + 0.35, mainDeck(u) - 0.02, mainDeck(u) + 0.12);
    }
    drum(m, "teak", 50.3, 0, mainDeck(50.3) - 0.05, mainDeck(50.3) + 0.8, 0.44, 0.32, 10);
    drum(m, "black", 50.3, 0, mainDeck(50.3) + 0.8, mainDeck(50.3) + 1.02, 0.58, 0.54, 10);
  });
}

// --- the rig ----------------------------------------------------------------------------------------

interface Rig {
  u: number;
  /** The truck's height and how far aft of the heel it stands. */
  truck: number;
  rake: number;
  /** The yards from the lowest up: a fraction of the mast over the deck, the length. */
  yards: readonly P2[];
  /** The first yard that carries a square sail. */
  first: number;
  /** The top, the lower mast's cap, the crosstrees and the topmast's cap: fractions. */
  parts: readonly [number, number, number, number];
  /** The lower mast's, topmast's and topgallant pole's radii at their heels. */
  r: readonly [number, number, number];
  top: number;
  shrouds: number;
  /** The foot of the lowest sail over the deck. */
  foot: number;
}
const FORE: Rig = { u: MASTS[0]![0], truck: MASTS[0]![1], rake: 0.9, yards: [[0.275, 22.6], [0.415, 20.2], [0.565, 18], [0.725, 14.2], [0.872, 11]], first: 0, parts: [0.325, 0.445, 0.635, 0.69], r: [0.41, 0.29, 0.19], top: 2.1, shrouds: 5, foot: 3.5 };
const MAIN: Rig = { u: MASTS[1]![0], truck: MASTS[1]![1], rake: 1.2, yards: [[0.265, 23.92], [0.385, 21.3], [0.52, 18.9], [0.675, 14.9], [0.8, 11.6], [0.91, 8.8]], first: 0, parts: [0.31, 0.415, 0.59, 0.645], r: [0.44, 0.31, 0.2], top: 2.3, shrouds: 5, foot: 4.3 };
const MIZZEN: Rig = { u: MASTS[2]![0], truck: MASTS[2]![1], rake: 1.4, yards: [[0.3, 18.3], [0.455, 16.5], [0.6, 14.3], [0.755, 11], [0.885, 8.5]], first: 1, parts: [0.345, 0.475, 0.665, 0.715], r: [0.35, 0.25, 0.16], top: 1.75, shrouds: 4, foot: 0 };

/** Where a mast's axis stands at height y. */
const axis = (g: Rig, y: number): number => g.u - (g.rake * (y - mainDeck(g.u))) / (g.truck - mainDeck(g.u));
/** A mast's height at a fraction over the deck. */
const up = (g: Rig, f: number): number => mainDeck(g.u) + f * (g.truck - mainDeck(g.u));

/** A square sail from its yard's head to the clews: bellied, its foot arched clear of the stays. */
function squareSail(m: MeshBuilder, u0: number, y0: number, w0: number, u1: number, y1: number, w1: number): void {
  const deep = (w0 + w1) * 0.085;
  const rows: readonly P2[] = [[0, 0.72], [0.3, 1], [0.66, 0.78], [1, 0]];
  const p = (j: number, k: number): Vec3 => {
    const [t, b] = rows[j]!;
    const q = k / 2 - 1;
    const w = w0 + (w1 - w0) * t;
    const arch = (1 - q * q) * (1 - t) * (1 - t) * (y1 - y0) * 0.15;
    return at(u0 + (u1 - u0) * t + deep * b * (1 - 0.86 * q * q), y0 + (y1 - y0) * t + arch, q * w);
  };
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < 4; k++) face(m, "sail", p(j, k), p(j, k + 1), p(j + 1, k + 1), p(j + 1, k), [1, 0, 0]);
}

/** A three-cornered sail on its stay from the tack to the head, its clew sheeted aft and to port, clear of the next stay. */
function staySail(m: MeshBuilder, tack: P2, head: P2, clew: P2, belly: number, out: number): void {
  const n = 4;
  const p = (j: number, k: number): Vec3 => {
    const t = j / n;
    const q = k / 2;
    const a: P2 = [tack[0] + (head[0] - tack[0]) * t, tack[1] + (head[1] - tack[1]) * t];
    const b: P2 = [clew[0] + (head[0] - clew[0]) * t, clew[1] + (head[1] - clew[1]) * t];
    // the leech and the foot are cut hollow
    const h = 0.05 * Math.sin(Math.PI * t);
    return at(a[0] + (b[0] - a[0]) * q * (1 - h * q), a[1] + (b[1] - a[1]) * q + (j === 0 ? Math.sin(Math.PI * q) * 0.35 : 0), -out * q * (1 - t) - belly * Math.sin(Math.PI * q * 0.85) * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)));
  };
  for (let j = 0; j < n; j++) for (let k = 0; k < 2; k++) {
    if (j === n - 1) m.facets("sail", [p(j, k), p(j, k + 1), p(n, 0)], [0, 0, -1]);
    else face(m, "sail", p(j, k), p(j, k + 1), p(j + 1, k + 1), p(j + 1, k), [0, 0, -1]);
  }
}

function drawMast(m: MeshBuilder, line: readonly EdgePoint[], g: Rig, name: string): void {
  const deck = g.u < POOP ? highDeck(g.u) : mainDeck(g.u);
  const y = g.yards.map((q) => up(g, q[0]));
  const [top, cap, cross, head] = [up(g, g.parts[0]), up(g, g.parts[1]), up(g, g.parts[2]), up(g, g.parts[3])];
  const [r0, r1, r2] = g.r;
  // each upper spar steps ahead of the one below it at the doubling
  const ahead = (h: number): number => (h < top ? 0 : h < cross ? r0 + r1 : r0 + r1 + r2 * 0.6);
  const p = (h: number, du = 0, z = 0): Vec3 => at(axis(g, h) + du, h, z);
  const step1 = r0 * 0.8 + r1;
  const step2 = step1 + r1 * 0.75 + r2;
  m.scope(name, () => {
    limb(m, "white", p(deck - 0.1), r0, p(cap), r0 * 0.8, 10);
    limb(m, "white", p(top - 0.1, step1), r1, p(cap + 0.3, step1), r1, 8, 0);
    limb(m, "mast", p(cap + 0.3, step1), r1, p(cross, step1), r1 * 0.82, 8, 0);
    limb(m, "white", p(cross, step1), r1 * 0.84, p(head, step1), r1 * 0.78, 8);
    limb(m, "mast", p(cross - 0.1, step2), r2, p(g.truck - 0.35, step2 * 0.9), r2 * 0.45, 6);
    drum(m, "white", axis(g, g.truck) + step2 * 0.9, 0, g.truck - 0.38, g.truck, 0.13, 0.13, 6);
    // the black top with its rounded fore edge, the caps, the white crosstrees and their spreaders
    const t = axis(g, top);
    m.slab("black", [at(t - 1.5, top, -g.top), at(t - 1.5, top, g.top), at(t + 0.4, top, g.top), at(t + 1.25, top, g.top * 0.62), at(t + 1.45, top, 0), at(t + 1.25, top, -g.top * 0.62), at(t + 0.4, top, -g.top)], [0, -0.2, 0]);
    block(m, "white", axis(g, cap) - 0.45, axis(g, cap) + step1 + 0.42, -0.42, 0.42, cap - 0.02, cap + 0.24);
    const c = axis(g, cross) + step1;
    block(m, "white", c - 0.32, c + 0.55, -g.top * 0.58, g.top * 0.58, cross - 0.16, cross - 0.02);
    for (const s of [1, -1]) bar(m, "white", at(c, cross - 0.09, s * 0.3), at(c - 1.7, cross - 0.02, s * g.top * 0.95), 0.06, 4);
    block(m, "white", axis(g, head) + step1 - 0.3, axis(g, head) + step2 + 0.28, -0.28, 0.28, head - 0.02, head + 0.18);
    // the fife rail round the foot, its belaying pins
    if (g.u > POOP) {
      for (const s of [1, -1]) block(m, "teak", g.u - 0.9, g.u + 1.15, s * 1.15 - 0.1, s * 1.15 + 0.1, deck + 0.72, deck + 0.86);
      block(m, "teak", g.u + 0.95, g.u + 1.15, -1.05, 1.05, deck + 0.72, deck + 0.86);
      for (const s of [1, -1]) for (const du of [-0.8, 1.05]) bar(m, "teak", at(g.u + du, deck - 0.05, s * 1.15), at(g.u + du, deck + 0.72, s * 1.15), 0.09, 4);
    }
  });
  // the yards: tapered black spars slung ahead of the mast on their trusses, the sails hanging from them
  const sling = (i: number): number => axis(g, y[i]!) + (y[i]! < cap ? r0 * 0.9 : ahead(y[i]!) + 0.1) + 0.42;
  m.scope(`${name} yards`, () => {
    g.yards.forEach((q, i) => {
      const r = 0.1 + q[1] * 0.0075;
      for (const s of [1, -1]) limb(m, "spar", at(sling(i), y[i]!, 0), r, at(sling(i), y[i]!, (s * q[1]) / 2), r * 0.45, 6);
      bar(m, "spar", at(axis(g, y[i]!), y[i]!, 0), at(sling(i), y[i]!, 0), 0.09, 4);
    });
  });
  m.scope(`${name} sails`, () => {
    g.yards.forEach((q, i) => {
      if (i < g.first) return;
      const w1 = q[1] / 2 - 0.5;
      if (i === 0) squareSail(m, sling(0) - 0.4, deck + g.foot, w1 * 0.98, sling(0) + 0.05, y[0]! - 0.12, w1);
      else squareSail(m, sling(i - 1) + 0.1, y[i - 1]! + 0.28, g.yards[i - 1]![1] / 2 - 0.75, sling(i) + 0.05, y[i]! - 0.1, w1);
    });
  });
  m.scope(`${name} rigging`, () => {
    const rope = (a: Vec3, b: Vec3, r = 0.035): void => bar(m, "rope", a, b, r);
    // a chain plate on the side, its pair of white deadeyes over the rail; the foot of the rope
    const eye = (u: number, side: number): Vec3 => {
      const e = edgeAt(line, u);
      bar(m, "black", off(e, 0.14, 0.2, side), at(u, e.y - 1.2, side * (half(u, e.y - 1.2) + 0.03)), 0.035);
      for (const h of [0.28, 0.8]) m.rod("white", off(e, 0.06, h, side), off(e, 0.2, h, side), 0.15, 5, true);
      bar(m, "rope", off(e, 0.13, 0.28, side), off(e, 0.13, 0.8, side), 0.07);
      return off(e, 0.13, 0.85, side);
    };
    /** The rungs across a fan of shrouds, from its first rope to its last. */
    const rungs = (a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3, from: number, to: number, pitch: number): void => {
      const on = (a: Vec3, b: Vec3, h: number): Vec3 => {
        const t = (h - a[1]) / (b[1] - a[1]);
        return [a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t];
      };
      for (let h = from; h < to; h += pitch) tape(m, "rope", on(a0, a1, h), on(b0, b1, h), 0.022, [0, 0, 1]);
    };
    for (const side of [1, -1]) {
      const hounds = p(top - 0.35, 0, side * r0 * 0.7);
      const feet: Vec3[] = [];
      for (let k = 0; k < g.shrouds; k++) feet.push(eye(g.u - 0.1 - k * 0.78, side));
      for (const f of feet) rope(f, hounds, 0.042);
      rungs(feet[0]!, hounds, feet[feet.length - 1]!, hounds, feet[0]![1] + 0.35, top - 1.5, 0.72);
      // the topmast's shrouds from the top's rim, the futtocks under it, the topgallant's from the crosstrees
      const upper = p(cross - 0.2, step1, side * r1 * 0.7);
      const rim: Vec3[] = [];
      for (let k = 0; k < 3; k++) rim.push(at(axis(g, top) - 0.05 - k * 0.62, top, side * (g.top - 0.1)));
      for (const f of rim) rope(f, upper, 0.032);
      rungs(rim[0]!, upper, rim[2]!, upper, top + 0.7, cross - 1.3, 0.72);
      rope(at(axis(g, top) - 0.6, top - 0.15, side * (g.top - 0.15)), p(top - 2.2, 0, side * r0 * 0.9), 0.035);
      for (const du of [0.1, -0.5]) rope(at(axis(g, cross) + step1 + du, cross - 0.05, side * g.top * 0.54), p(y[3]! + 1, step2, side * 0.1), 0.026);
      // the backstays to the side abaft the shrouds
      const stays = [cross + 0.4, cross + 0.4, y[3]! + 1.1, y[4]! + 0.7];
      stays.forEach((h, k) => rope(eye(g.u - 0.35 - (g.shrouds + k) * 0.78, side), p(h, step1, side * 0.15), 0.03));
      // lifts and braces: each yardarm up to the mast, the lower ones aft to the rail or the mast behind
      g.yards.forEach((q, i) => {
        if (i < 2 || i === g.yards.length - 1) rope(at(sling(i), y[i]! + 0.1, (side * (q[1] - 0.6)) / 2), p(i === 0 ? cap : i === 1 ? y[1]! + 3.4 : g.truck - 0.6, step1, 0), 0.024);
      });
      const yard = g.yards[0]![1] / 2 - 0.3;
      const aft = Math.max(1.2, g.u - 14);
      rope(at(sling(0), y[0]!, side * yard), off(edgeAt(line, Math.max(3, aft)), -0.1, 0.1, side), 0.026);
    }
  });
}

/** Where the bowsprit and the jib-boom stand: one line steeved up 16 degrees out of the bow. */
const spritY = (u: number): number => 11.02 + (u - 62.4) * 0.285;
/** The jib-boom's end: the ship's foremost point, which stays what it was. */
const TIP = 84.01;

function drawHeadGear(m: MeshBuilder): void {
  const rope = (a: Vec3, b: Vec3, r = 0.035): void => bar(m, "rope", a, b, r);
  const q = (u: number, dy = 0, z = 0): Vec3 => at(u, spritY(u) + dy, z);
  m.scope("bowsprit", () => {
    limb(m, "white", q(61.2), 0.46, q(63.4), 0.47, 10, 2);
    limb(m, "white", q(63.4), 0.47, q(71.4), 0.36, 10);
    // the heel of the jib-boom lies on the bowsprit, through the cap
    limb(m, "mast", q(67, 0.58), 0.26, q(71.9, 0.42), 0.26, 8, 2);
    limb(m, "mast", q(71.9, 0.42), 0.26, q(82.6), 0.13, 8, 0);
    limb(m, "white", q(82.6), 0.13, q(TIP), 0.08, 8);
    m.slab("white", [q(71.25, -0.45, 0.42), q(71.65, -0.45, 0.42), q(71.65, 0.78, 0.42), q(71.25, 0.78, 0.42)], [0, 0, -0.84]);
    drum(m, "white", 61.9, 0, highDeck(61.5) - 0.05, highDeck(61.5) + 0.95, 0.34, 0.34, 8);
    // the dolphin striker, its martingales to the boom and back to the bows, the bobstays to the cutwater
    const foot = q(71.9, -3.1);
    limb(m, "white", q(71.35, -0.3), 0.1, foot, 0.06, 6);
    for (const u of [76.2, 79.6, 83.3]) rope(foot, q(u), 0.035);
    rope(q(71.2, -0.3), at(62.2, 7.55, 0), 0.06);
    rope(q(68.4, -0.35), at(63, 8.3, 0), 0.06);
    for (const side of [1, -1]) {
      const on = (u: number, y: number): Vec3 => at(u, y, side * (half(u, y) + 0.03));
      rope(foot, on(59.8, 8.9), 0.035);
      rope(at(71.9, spritY(71.9) - 2.5, 0), on(59, 9.05), 0.03);
      // the bowsprit's shrouds and the whisker booms' guys
      rope(q(70.9), on(60.3, 9.6), 0.045);
      rope(q(82.8), on(57.8, 9.55), 0.028);
      rope(q(76.2), on(58.4, 9.55), 0.028);
    }
  });
  m.scope("head sails", () => {
    const mast = (f: number): P2 => [axis(FORE, up(FORE, f)) + 0.75, up(FORE, f)];
    const between = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    rope(at(mast(0.32)[0], mast(0.32)[1], 0), q(63.6, 0.5), 0.045);
    rope(at(mast(0.32)[0], mast(0.32)[1], 0), q(64.6, 0.5), 0.045);
    for (const s of [[0.63, 71.2, 0.72, 59.6, 2.4], [0.66, 76.2, 0.76, 62, 3.5], [0.75, 79.6, 0.78, 65.2, 5.4], [0.89, 83.3, 0.8, 68.6, 7.6]] as const) {
      const top = mast(s[0]);
      const foot: P2 = [s[1], spritY(s[1]) + 0.3];
      rope(at(top[0], top[1], 0), at(foot[0], foot[1], 0), 0.035);
      const tack = between(foot, top, 0.035);
      const clew: P2 = [s[3], 10.4 + s[4]];
      staySail(m, tack, between(foot, top, s[2]), clew, 0.35, 2.2);
      if (s[1] < 77) for (const side of [1, -1]) rope(at(clew[0], clew[1], -2.2), at(56.5, rail(56.5) + 0.1, side * (half(56.5, rail(56.5)) - 0.1)), 0.022);
    }
  });
}

/** The stays from mast to mast and the spanker on its white gaff and boom. */
function drawAfterGear(m: MeshBuilder): void {
  const rope = (a: Vec3, b: Vec3, r = 0.035): void => bar(m, "rope", a, b, r);
  const on = (g: Rig, f: number, du = 0.3): Vec3 => at(axis(g, up(g, f)) + du, up(g, f), 0);
  m.scope("stays", () => {
    for (const s of [1, -1]) {
      rope(on(MAIN, 0.305), at(44.3, mainDeck(44.3) + 0.1, s * 0.7), 0.045);
      rope(on(MIZZEN, 0.335), at(25.6, mainDeck(25.6) + 1.6, s * 0.3), 0.04);
    }
    rope(on(MAIN, 0.585), on(FORE, 0.33, -0.2), 0.035);
    rope(on(MAIN, 0.74), on(FORE, 0.63, 0), 0.03);
    rope(on(MAIN, 0.86), on(FORE, 0.8, 0), 0.03);
    rope(on(MAIN, 0.985), on(FORE, 0.96, 0), 0.025);
    rope(on(MIZZEN, 0.66), on(MAIN, 0.315, -0.2), 0.035);
    rope(on(MIZZEN, 0.82), on(MAIN, 0.58, 0), 0.03);
    rope(on(MIZZEN, 0.96), on(MAIN, 0.7, 0), 0.03);
  });
  m.scope("spanker", () => {
    const jaw = rail(MIZZEN.u) + 1.55;
    const throat = up(MIZZEN, 0.325);
    const um = (y: number): number => axis(MIZZEN, y) - 0.45;
    const end: P2 = [BOOM, jaw + 1.1];
    const peak: P2 = [um(throat) - 8.7, throat + 6];
    limb(m, "white", at(um(jaw), jaw, 0), 0.2, at(um(jaw) - 7, jaw + 0.55, 0), 0.22, 8, 2);
    limb(m, "white", at(um(jaw) - 7, jaw + 0.55, 0), 0.22, at(end[0], end[1], 0), 0.11, 8);
    limb(m, "white", at(um(throat), throat, 0), 0.17, at(peak[0], peak[1], 0), 0.1, 8, 2);
    // loose-footed, filled to port between the mast, the gaff and the boom's end
    const c: readonly P2[] = [[um(jaw) - 0.05, jaw + 0.45], [end[0] + 0.9, end[1] + 0.3], [peak[0] + 0.4, peak[1] - 0.45], [um(throat) - 0.05, throat - 0.25]];
    const p = (j: number, k: number): Vec3 => {
      const t = j / 3;
      const q = k / 3;
      const lo = (i: 0 | 1): number => c[0]![i] + (c[1]![i] - c[0]![i]) * q;
      const hi = (i: 0 | 1): number => c[3]![i] + (c[2]![i] - c[3]![i]) * q;
      const foot = (1 - t) * (1 - t) * Math.sin(Math.PI * q) * 0.45;
      return at(lo(0) + (hi(0) - lo(0)) * t, lo(1) + (hi(1) - lo(1)) * t + foot, -0.85 * Math.sin(Math.PI * q * 0.9) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15))));
    };
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) face(m, "sail", p(j, k), p(j, k + 1), p(j + 1, k + 1), p(j + 1, k), [0, 0, -1]);
    // topping lifts, vangs and the sheet
    rope(at(end[0] + 0.3, end[1] + 0.1, 0), at(axis(MIZZEN, up(MIZZEN, 0.46)), up(MIZZEN, 0.46), 0), 0.028);
    rope(at(peak[0] + 0.1, peak[1], 0), at(axis(MIZZEN, up(MIZZEN, 0.66)), up(MIZZEN, 0.66), 0), 0.028);
    for (const s of [1, -1]) {
      rope(at(peak[0] + 0.1, peak[1], 0), at(3.4, rail(3.4) + 0.1, s * (half(3.4, rail(3.4)) - 0.15)), 0.024);
      rope(at(1.3, jaw + 0.95, 0), at(1.3, rail(1.3) + 0.1, s * 1.4), 0.03);
    }
  });
}
/** The spanker boom's end: the ship's aftermost point, which stays what it was. */
const BOOM = -2.35;

// --- the builds -------------------------------------------------------------------------------------

export function cuttySark(): MeshBuilder {
  const m = new Builder(shipPalette(LIVERY));
  const line = railLine();
  drawHull(m);
  drawDecks(m, line);
  drawRailing(m, line);
  drawMoulding(m);
  drawSternCarving(m);
  drawBowCarving(m);
  drawAnchors(m, line);
  drawFittings(m, line);
  drawMast(m, line, FORE, "fore mast");
  drawMast(m, line, MAIN, "main mast");
  drawMast(m, line, MIZZEN, "mizzen mast");
  drawHeadGear(m);
  drawAfterGear(m);
  m.rig = { water: measureWaterRig(m.positions(), DRAFT, "x", []) };
  return m;
}

/** The ship from afar: the black hull and its white line over the yellow metal, the counter, three pyramids of sail. */
export function cuttySarkLod(): MeshBuilder {
  const m = new Builder({ ...LOD_PALETTE, ...shipPalette(LIVERY) });
  const ss = [0, 0.2, 0.62, 0.84, 1];
  const level = (s: number, j: number): number => (j === 0 ? 0 : j === 1 ? DRAFT : under(s, 0));
  const pt = (i: number, j: number, side: number): Vec3 => {
    const s = ss[i]!;
    const y = level(s, j);
    return at(j === 2 && i === 0 ? 0.35 : along(s, y), y, i === ss.length - 1 ? 0 : side * breadth(s, j === 0 ? 1.1 : y));
  };
  m.scope("hull", () => {
    for (let i = 0; i + 1 < ss.length; i++) {
      for (let j = 0; j < 2; j++) {
        const mat = j ? "hull" : "bottom";
        patch(m, mat, pt(i, j, 1), pt(i + 1, j, 1), pt(i + 1, j + 1, 1), pt(i, j + 1, 1));
        patch(m, mat, pt(i + 1, j, -1), pt(i, j, -1), pt(i, j + 1, -1), pt(i + 1, j + 1, -1));
      }
      patch(m, "deck", pt(i, 2, 1), pt(i + 1, 2, 1), pt(i + 1, 2, -1), pt(i, 2, -1));
    }
    for (let j = 0; j < 2; j++) patch(m, j ? "hull" : "bottom", pt(0, j, -1), pt(0, j, 1), pt(0, j + 1, 1), pt(0, j + 1, -1));
  });
  m.scope("white line", () => {
    for (const side of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        const p = (k: number, d: number): Vec3 => {
          const a = pt(k, 1, side);
          const b = pt(k, 2, side);
          const t = 1 - d / (b[1] - a[1]);
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + side * (k ? 0.3 : 0.08)];
        };
        face(m, "stripe", p(i, 1.6), p(i + 1, 1.6), p(i + 1, 1.2), p(i, 1.2), [0, 0, side]);
      }
    }
  });
  [FORE, MAIN, MIZZEN].forEach((g, i) => m.scope(`mast ${i + 1}`, () => {
    lodBar(m, "white", at(g.u, rail(g.u) - 0.5, 0), at(axis(g, g.truck), g.truck - 0.05, 0), 0.32, 3);
    const n = g.yards.length - 1;
    const cut = 2;
    const sheet = (a: number, ya: number, b: number): void => {
      const yb = up(g, g.yards[b]![0]);
      const wa = g.yards[a]![1] / 2 - 0.3;
      const wb = g.yards[b]![1] / 2;
      const lean = 0.9;
      m.facets("sail", [at(axis(g, ya) + lean, ya, -wa), at(axis(g, ya) + lean, ya, wa), at(axis(g, yb) + lean, yb, wb), at(axis(g, ya) + lean, ya, -wa), at(axis(g, yb) + lean, yb, wb), at(axis(g, yb) + lean, yb, -wb)], [1, 0, 0]);
    };
    sheet(0, g.first ? up(g, g.yards[0]![0]) : mainDeck(g.u) + g.foot, cut);
    sheet(cut, up(g, g.yards[cut]![0]), n);
  }));
  m.scope("fore and aft sails", () => {
    const h = up(FORE, 0.78);
    m.facets("sail", [at(82.5, spritY(82.5) + 0.3, 0), at(axis(FORE, h) + 1.2, h, 0), at(60.5, 12.6, 0)], [0, 0, 1]);
    const t = up(MIZZEN, 0.325);
    const y = rail(MIZZEN.u) + 1.9;
    m.facets("sail", [at(11.4, y, 0), at(BOOM + 0.8, y + 1, 0), at(2.8, t + 5.6, 0), at(11.4, y, 0), at(2.8, t + 5.6, 0), at(10.9, t, 0)], [0, 0, 1]);
  });
  m.scope("bowsprit", () => lodBar(m, "white", at(62, spritY(62), 0), at(TIP, spritY(TIP), 0), 0.34, 3));
  return m;
}
