// The head of the NS ICM "Koploper" (nlIcm.ts, assets/ns-icm/SOURCES.md), measured with cameras fitted
// jointly to seven photographs of the class (4024, 4012, 4011, 4035, 4064 and two end cars side-on; the
// residual 1.2 - 2.6 px, the wheelbase, the width and the car's length given). Heights over the rail,
// d metres behind the middle of the gangway panel (the tip), half widths from the centre line.
//
// What makes it the Koploper: the slightly bowed gangway panel, 1.6 m wide, from which the sides taper
// back over 1.5 m to the body; the yellow's foot falling from the panel's corner to a kink where the
// taper ends; the dark skirt scooped out for the coupler and swept back to a point ahead of the leading
// wheel; and the grey hood, 0.2 m upright over the yellow, then a long brow with the single headlight up
// to a wide windscreen raked 45 degrees, side panes round the corner, and the cab's roof sinking slowly
// into the car's behind the passenger door.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Where the head meets the body's own section: the kink in the yellow's foot. */
export const JOIN = 1.5;
/** The coupling plane ahead of the panel. */
export const REACH = 0.3;
/** The body's half width, shoulder, crown and side lean (nlIcm.ts). */
export const HALF_W = 1.422;
export const SHOULDER = 3.5;
export const CROWN = 4.03;
export const LEAN = 0.975;
const BELLY = 1.6;
/** The sides' paint: the yellow's foot, the blue band, the yellow line's top under the grey. */
export const FOOT = 1.05;
export const BAND = [1.93, 3.31] as const;

/** A head as the ICMm rebuild left it (a closed panel, two lamps in each housing) or as built (two leaves, one lamp unit, the jumper box). */
export interface IcmHead { original: boolean; number: string }

// ---------------------------------------------------------------------------
// a skin of matched rows, its paint laid on it facet for facet

/** Rows bottom up, each of the same points [d, y, half width], front to back. */
type Rows = ReadonlyArray<ReadonlyArray<Vec3>>;
/** A point on a skin: [column, row], both running between its points. */
type At = readonly [number, number];

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Clips a convex polygon to the side of the line through a and b that holds `keep`. */
function clipTo(poly: At[], a: At, b: At, keep: At): At[] {
  const f = (p: At): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const s = Math.sign(f(keep)), out: At[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, fp = f(p) * s, fq = f(q) * s;
    if (fp >= 0) out.push(p);
    if ((fp > 0 && fq < 0) || (fp < 0 && fq > 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}

class Skin {
  readonly m: MeshBuilder;
  readonly X: (d: number) => number;
  readonly rows: Rows;
  /** The points' own normals, each its facets' mean: paint is raised along them, so it stays whole over an edge. */
  private readonly normals: Vec3[][];
  constructor(m: MeshBuilder, X: (d: number) => number, rows: Rows) {
    this.m = m; this.X = X; this.rows = rows;
    const sum = rows.map((row) => row.map((): Vec3 => [0, 0, 0]));
    const add = (r: number, i: number, n: Vec3): void => { const q = sum[r]![i]!; sum[r]![i] = [q[0] + n[0], q[1] + n[1], q[2] + n[2]]; };
    for (let r = 0; r + 1 < rows.length; r++)
      for (let i = 0; i + 1 < rows[r]!.length; i++) {
        const [a, b, c, d] = this.cell(i, r);
        if (this.size(a, b, c) > 1e-6) { const n = this.normal(a, b, c); add(r, i, n); add(r, i + 1, n); add(r + 1, i + 1, n); }
        if (this.size(a, c, d) > 1e-6) { const n = this.normal(a, c, d); add(r, i, n); add(r + 1, i + 1, n); add(r + 1, i, n); }
      }
    this.normals = sum.map((row, r) => row.map((n, i): Vec3 => {
      // on the centre line the two sides meet
      const q: Vec3 = [n[0], n[1], rows[r]![i]![2] < 1e-6 ? 0 : n[2]], l = Math.hypot(q[0], q[1], q[2]) || 1;
      return [q[0] / l, q[1] / l, q[2] / l];
    }));
  }
  private size(a: Vec3, b: Vec3, c: Vec3): number {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
  }
  /** Side s (+1 the +Z side): a triangle facing along `n`. */
  private put(mat: string, s: number, a: Vec3, b: Vec3, c: Vec3, n: Vec3): void {
    const P = (p: Vec3): Vec3 => [this.X(p[0]), p[1], s * p[2]], k = Math.sign(this.X(0) - this.X(1));
    this.m.facets(mat, [P(a), P(b), P(c)], [-k * n[0], n[1], s * n[2]]);
  }
  /** A facet's outward normal in (d, y, half width): forward, up or outward, never toward the car's middle. */
  private normal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const ref = -0.6 * n[0] + 0.35 * n[1] + 0.72 * n[2] < 0 ? -1 / l : 1 / l;
    return [n[0] * ref, n[1] * ref, n[2] * ref];
  }
  private cell(i: number, r: number): [Vec3, Vec3, Vec3, Vec3] {
    return [this.rows[r]![i]!, this.rows[r]![i + 1]!, this.rows[r + 1]![i + 1]!, this.rows[r + 1]![i]!];
  }
  /** The skin itself on both sides, in the paint of each row. */
  draw(mat: (r: number, i: number) => string): void {
    for (const s of [1, -1])
      for (let r = 0; r + 1 < this.rows.length; r++)
        for (let i = 0; i + 1 < this.rows[r]!.length; i++) {
          const [a, b, c, d] = this.cell(i, r), mt = mat(r, i);
          if (!mt) continue;
          this.put(mt, s, a, b, c, this.normal(a, b, c));
          this.put(mt, s, a, c, d, this.normal(a, c, d));
        }
  }
  /** The skin's inside, `t` within it, closed along its bottom, its front and its back edge. */
  inside(mat: string, t: number): void {
    const rows = this.rows, inn = rows.map((row) => row.map((p): Vec3 => [p[0] + t * (p[2] < 1.2 ? 1 : 0.4), p[1], Math.max(0, p[2] - t * (p[2] < 0.7 ? 0 : 1))]));
    const k = Math.sign(this.X(0) - this.X(1));
    for (const s of [1, -1]) {
      const P = (p: Vec3): Vec3 => [this.X(p[0]), p[1], s * p[2]];
      const face = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => this.m.facets(mat, [P(a), P(b), P(c), P(a), P(c), P(d)], [-k * n[0], n[1], s * n[2]]);
      for (let r = 0; r + 1 < rows.length; r++)
        for (let i = 0; i + 1 < rows[r]!.length; i++) {
          const [a, b, c, d] = [inn[r]![i]!, inn[r]![i + 1]!, inn[r + 1]![i + 1]!, inn[r + 1]![i]!], n = this.normal(a, b, c);
          face(a, b, c, d, [-n[0], -n[1], -n[2]]);
        }
      const last = rows.length - 1;
      for (let i = 0; i + 1 < rows[0]!.length; i++) {
        face(rows[0]![i]!, rows[0]![i + 1]!, inn[0]![i + 1]!, inn[0]![i]!, [0, -1, 0]);
        face(rows[last]![i]!, rows[last]![i + 1]!, inn[last]![i + 1]!, inn[last]![i]!, [0, 1, 0]);
      }
    }
  }
  /** The skin's point there. */
  at(p: At): Vec3 {
    const i = Math.min(this.rows[0]!.length - 2, Math.max(0, Math.floor(p[0]))), r = Math.min(this.rows.length - 2, Math.max(0, Math.floor(p[1])));
    const [a, b, c, d] = this.cell(i, r);
    return lerp3(lerp3(a, b, p[0] - i), lerp3(d, c, p[0] - i), p[1] - r);
  }
  /** A convex polygon laid on side s, `proud` off each facet it crosses. */
  lay(mat: string, s: number, poly: readonly At[], proud: number): void {
    const [i0, i1] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0]))], [r0, r1] = [Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[1]))];
    for (let r = Math.max(0, Math.floor(r0 + 1e-9)); r < Math.min(this.rows.length - 1, r1 - 1e-9); r++)
      for (let i = Math.max(0, Math.floor(i0 + 1e-9)); i < Math.min(this.rows[0]!.length - 1, i1 - 1e-9); i++) {
        const q = this.cell(i, r);
        for (const upper of [false, true]) {
          // the cell's two facets, split along its diagonal as `draw` splits it
          const t: At[] = upper ? [[i, r], [i + 1, r + 1], [i, r + 1]] : [[i, r], [i + 1, r], [i + 1, r + 1]];
          let p: At[] = [...poly];
          for (let k = 0; k < 3 && p.length > 2; k++) p = clipTo(p, t[k]!, t[(k + 1) % 3]!, t[(k + 2) % 3]!);
          if (p.length < 3) continue;
          if (this.size(q[0], upper ? q[2] : q[1], upper ? q[3] : q[2]) < 1e-9) continue;
          const f: [Vec3, Vec3, Vec3] = upper ? [q[0], q[2], q[3]] : [q[0], q[1], q[2]], n = this.normal(f[0], f[1], f[2]);
          const N = this.normals, g: [Vec3, Vec3, Vec3] = upper ? [N[r]![i]!, N[r + 1]![i + 1]!, N[r + 1]![i]!] : [N[r]![i]!, N[r]![i + 1]!, N[r + 1]![i + 1]!];
          const on = (w: At): Vec3 => {
            // affine in the facet's own corners, raised along their normals
            const u = w[0] - i, v = w[1] - r, k: Vec3 = upper ? [1 - v, u, v - u] : [1 - u, u - v, v];
            const e = (o: number): number => f[0][o]! * k[0] + f[1][o]! * k[1] + f[2][o]! * k[2], h = (o: number): number => g[0][o]! * k[0] + g[1][o]! * k[1] + g[2][o]! * k[2];
            const l = proud / Math.max(0.5, h(0) * n[0] + h(1) * n[1] + h(2) * n[2]);
            return [e(0) + h(0) * l, e(1) + h(1) * l, Math.max(0, e(2) + h(2) * l)];
          };
          for (let k = 1; k + 1 < p.length; k++) this.put(mat, s, on(p[0]!), on(p[k]!), on(p[k + 1]!), n);
        }
      }
  }
}

// ---------------------------------------------------------------------------
// the yellow front

/** The plan at the belly, [half width, d]: the bowed panel, its edge at 0.81 m, the taper to the body at 1.5 m. */
const PLAN: Pt[] = [[0, 0], [0.42, 0.028], [0.81, 0.1], [0.93, 0.185], [1.05, 0.3], [1.18, 0.475], [1.295, 0.7], [1.375, 1.0], [HALF_W, JOIN]];
const PANEL = 2;
const COLS = PLAN.length;
/** How far the front leans back over its height, on the centre line and fading to nothing at the body. */
const lean = (y: number): number => 0.034 * Math.max(0, (y - 1.3) / 2.15);
const wide = (y: number): number => (y <= BELLY ? 1 : 1 - ((1 - LEAN) * (y - BELLY)) / (SHOULDER - BELLY));
const planAt = (i: number, y: number): Vec3 => {
  const [z, d] = PLAN[i]!, k = wide(y);
  return [d + lean(y) * (1 - d / JOIN), y, z * k * (i <= PANEL ? 1 - 0.028 * Math.max(0, (y - 1.3) / 2.15) : 1)];
};
/** The yellow's foot by column: level under the panel, falling to the kink. */
const FOOT_Y = [1.32, 1.32, 1.32, 1.285, 1.24, 1.185, 1.125, 1.082, FOOT];
/** The yellow's top: level over the front, a little higher along the side. */
const TOP_Y = [3.445, 3.44, 3.435, 3.44, 3.45, 3.46, 3.475, 3.487, SHOULDER];
const FRONT: Rows = [FOOT_Y.map((y, i) => planAt(i, y)), PLAN.map((_, i) => planAt(i, BELLY)), PLAN.map((_, i) => planAt(i, BAND[1])), TOP_Y.map((y, i) => planAt(i, y))];
/** Along the plan from the centre: the length at each column. */
const RUN: number[] = PLAN.reduce<number[]>((out, p, i) => (i ? [...out, out[i - 1]! + Math.hypot(p[0] - PLAN[i - 1]![0], p[1] - PLAN[i - 1]![1])] : [0]), []);
/** The column at length u along the plan. */
const colAt = (u: number): number => { let i = 0; while (i < COLS - 2 && u > RUN[i + 1]!) i++; return i + (u - RUN[i]!) / (RUN[i + 1]! - RUN[i]!); };
const runAtD = (d: number): number => { let i = 0; while (i < COLS - 2 && d > PLAN[i + 1]![1]) i++; const [a, b] = [PLAN[i]!, PLAN[i + 1]!]; return RUN[i]! + ((d - a[1]) / (b[1] - a[1])) * (RUN[i + 1]! - RUN[i]!); };
/** The front's own point at length u along its plan and height y. */
const front = (u: number, y: number): At => {
  const i = colAt(u), k = Math.min(COLS - 2, Math.floor(i)), t = i - k;
  const ys = FRONT.map((r) => r[k]![1] + (r[k + 1]![1] - r[k]![1]) * t);
  let r = 0;
  while (r < ys.length - 2 && y > ys[r + 1]!) r++;
  return [i, r + (y - ys[r]!) / (ys[r + 1]! - ys[r]!)];
};
const rounded = (cu: number, cy: number, w: number, h: number, r: number, k = 3): Pt[] => {
  const out: Pt[] = [];
  for (const [su, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]] as const)
    for (let j = 0; j <= k; j++) { const a = ((a0 + (90 * j) / k) * Math.PI) / 180; out.push([cu + su * (w / 2 - r) + r * Math.cos(a), cy + sy * (h / 2 - r) + r * Math.sin(a)]); }
  return out;
};
const disc = (cu: number, cy: number, r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i): Pt => [cu + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)]);

function yellowFront(m: MeshBuilder, X: (d: number) => number, h: IcmHead): void {
  const f = new Skin(m, X, FRONT);
  const lay = (mat: string, s: number, pts: readonly Pt[], proud: number): void => f.lay(mat, s, pts.map(([u, y]) => front(u, y)), proud);
  const box = (mat: string, s: number, u0: number, u1: number, y0: number, y1: number, proud: number): void => lay(mat, s, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], proud);
  m.scope("skin", () => f.draw(() => "yellow"));
  const edge = RUN[PANEL]!;
  m.scope("gangway panel", () => {
    for (const s of [1, -1]) {
      box("seam", s, edge, edge + 0.017, 1.3, 3.43, 0.004);
      // the two leaves' rubber as built, the closed panel's plain front since the rebuild
      if (h.original) box("rubber", s, 0, 0.042, 1.33, 3.44, 0.008);
      box("rubber", s, 0, edge, 1.322, 1.34, 0.006);
    }
  });
  if (!h.original) m.scope("band end", () => {
    // the blue band's half round, 0.6 m deep, ending on the body
    const [y0, y1] = BAND, c = (y0 + y1) / 2, r = (y1 - y0) / 2, n = 12, u1 = RUN[COLS - 1]!;
    for (const s of [1, -1]) lay("blue", s, [[u1, y0], ...Array.from({ length: n + 1 }, (_, i): Pt => { const a = (Math.PI * i) / n; return [runAtD(JOIN - 0.02 - 0.6 * Math.sin(a)), c - r * Math.cos(a)]; }), [u1, y1]], 0.003);
  });
  m.scope("vents", () => {
    // the slatted vents high on the taper
    const u = runAtD(0.36), y = 3.05;
    for (const s of [1, -1]) {
      lay("rubber", s, rounded(u, y, 0.39, 0.27, 0.095), 0.006);
      lay("ventBack", s, rounded(u, y, 0.33, 0.21, 0.07), 0.009);
      for (let i = 0; i < 5; i++) box("slat", s, u - (i % 4 ? 0.155 : 0.125), u + (i % 4 ? 0.155 : 0.125), y - 0.084 + i * 0.038, y - 0.068 + i * 0.038, 0.013);
    }
  });
  m.scope("lamps", () => {
    const u = runAtD(0.285), y = 1.665;
    // a housing narrowing downward, its outer edge the more upright one
    const pod = (g: number): Pt[] => rounded(u, y, 0.34 - 2 * g, 0.46 - 2 * g, 0.085 - g).map(([a, b]): Pt => [u + (a - u) * (1 - 0.32 * (0.5 - (b - y) / 0.45)), b]);
    for (const s of [1, -1]) {
      lay("rubber", s, pod(0), 0.007);
      if (h.original) {
        // one glass over the headlight and the tail light
        lay("lampUnit", s, pod(0.03), 0.01);
        m.scope("headlight", () => lay("lampHead", s, rounded(u, y + 0.09, 0.19, 0.15, 0.06), 0.013));
        m.scope("tail light", () => lay("lampRed", s, disc(u - 0.01, y - 0.11, 0.045, 10), 0.013));
      } else {
        m.scope("headlight", () => { lay("chrome", s, disc(u, y + 0.082, 0.116), 0.011); lay("lampHead", s, disc(u, y + 0.082, 0.094), 0.015); });
        m.scope("tail light", () => { lay("chrome", s, disc(u - 0.012, y - 0.118, 0.086), 0.011); lay("lampRed", s, disc(u - 0.012, y - 0.118, 0.068), 0.015); });
      }
      box("rubber", s, runAtD(0.14), runAtD(0.62), 1.39, 1.462, 0.0055);
      box("ventBack", s, runAtD(0.15), runAtD(0.6), 1.398, 1.44, 0.008);
    }
  });
}

// ---------------------------------------------------------------------------
// the dark apron, the scooped skirt and the coupler's recess

/** The seam between the apron and the skirt. */
const seamY = (i: number): number => 0.945 + 0.03 * (PLAN[i]![1] / JOIN);
/** The recess: its edge's half width, straight down to 0.8 m, then rounding into the lip 0.34 m over the rail. */
const RECESS = 0.77;
const LIP: Pt[] = [[0, 0.345], [0.3, 0.35], [0.46, 0.385], [0.6, 0.465], [0.69, 0.575], [0.745, 0.72], [RECESS, 0.945]];
const planD = (z: number): number => { let i = 0; while (i < COLS - 2 && z > PLAN[i + 1]![0]) i++; const [a, b] = [PLAN[i]!, PLAN[i + 1]!]; return a[1] + ((z - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
/** The skirt's bottom edge, by d behind the join and by half width on the front. */
const HEM: Pt[] = [[0, 0.25], [0.1, 0.255], [0.3, 0.285], [0.475, 0.305], [0.7, 0.335], [1.0, 0.425], [JOIN, 0.6], [2.0, 0.755], [2.35, 0.875], [2.62, 0.955]];
const hem = (d: number): number => { let i = 0; while (i < HEM.length - 2 && d > HEM[i + 1]![0]) i++; const [a, b] = [HEM[i]!, HEM[i + 1]!]; return a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };

function skirt(m: MeshBuilder, X: (d: number) => number, h: IcmHead): void {
  // columns: along the lip from the middle, then out along the plan and back beside the bogie to the point
  const heads: Vec3[] = [
    ...LIP.map(([z, y]): Vec3 => [planD(z), y, z]),
    ...PLAN.slice(PANEL + 1).map(([z, d], k): Vec3 => [d, seamY(k + PANEL + 1), z]),
    ...[2.0, 2.35, 2.62].map((d): Vec3 => [d, 0.966, HALF_W - 0.006 * (d - JOIN)]),
  ];
  const feet = heads.map((p): Vec3 => [p[0] + 0.05, hem(p[0]), p[2] * 0.95]);
  // the skirt's belly stands out over its hem
  const mid = heads.map((p, i): Vec3 => { const q = feet[i]!; return [p[0] - 0.012, q[1] + (p[1] - q[1]) * 0.42, p[2] * 0.996]; });
  const low = new Skin(m, X, [feet, mid, heads]);
  m.scope("skirt", () => {
    low.draw(() => "skirtG");
    low.inside("recess", 0.035);
  });
  // the apron between the seam and the yellow's foot, open over the recess
  const cols: number[] = Array.from({ length: COLS - PANEL - 1 }, (_, k) => k + PANEL + 1);
  const edge: Vec3 = [planD(RECESS), 0.945, RECESS];
  const apronLow: Vec3[] = [edge, planAt(PANEL, 0.948), ...cols.map((i) => planAt(i, seamY(i)))], apronTop: Vec3[] = [[edge[0], 1.32, RECESS], planAt(PANEL, FOOT_Y[PANEL]!), ...cols.map((i) => planAt(i, FOOT_Y[i]!))];
  const apron = new Skin(m, X, [apronLow, apronTop]);
  m.scope("apron", () => {
    apron.draw(() => "chinG");
    // the seam's shadow under it
    for (const s of [1, -1]) apron.lay("seam", s, [[0, 0], [COLS - PANEL, 0], [COLS - PANEL, 0.05], [0, 0.045]], 0.004);
  });
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("recess", () => {
    // its side walls, the ceiling under the panel and the dark bulkhead behind the coupler
    for (const s of [1, -1]) {
      const a = X(edge[0]), b = X(0.96), z = s * RECESS;
      m.facets("recess", [[a, 0.945, z], [a, 1.32, z], [b, 1.32, z], [a, 0.945, z], [b, 1.32, z], [b, 0.945, z]], [0, 0, -s]);
      // under the front's own bow, between the panel's foot and the walls
      const lip = [0, 1, PANEL].map((i): Vec3 => { const p = planAt(i, 1.32); return [X(p[0]), 1.3205, s * Math.min(p[2], RECESS + 0.05)]; });
      const back: Vec3 = [b, 1.3205, 0], corner: Vec3 = [b, 1.3205, s * (RECESS + 0.05)];
      m.facets("recess", [lip[0]!, lip[1]!, back, lip[1]!, corner, back, lip[1]!, lip[2]!, corner], [0, -1, 0]);
    }
    cube("recess", 0.96, 1.0, 0.42, 1.34, -1.24, 1.24);
    // its floor, climbing with the skirt's hem
    for (const [d0, d1, y0, y1, hw] of [[0.1, 0.22, 0.3, 0.315, 0.62], [0.22, 0.98, 0.315, 0.46, 0.84]] as const) {
      const q: Array<[number, number]> = [[X(d0), y0 - 0.015], [X(d1), y1 - 0.015], [X(d1), y1], [X(d0), y0]];
      m.sweep("recess", "z", q, -hw, q, hw);
    }
    // and its sides below the seam
    for (const s of [1, -1]) {
      const p: Vec3[] = [[X(0.27), 0.325, s * 0.835], [X(0.97), 0.455, s * 0.835], [X(0.97), 0.95, s * 0.835], [X(0.27), 0.95, s * 0.835]];
      m.slab("recess", p, [0, 0, s * 0.01]);
    }
  });
  m.scope("floor", () => {
    // under the apron beside the recess and behind its bulkhead, up to the car's own floor
    const y = 0.935, k = Math.min(X(0.98), X(JOIN)), l = Math.max(X(0.98), X(JOIN));
    for (const s of [1, -1]) {
      const p: Vec3[] = [[X(JOIN), y, s * RECESS], [X(edge[0] + 0.006), y, s * RECESS], ...cols.map((i): Vec3 => { const q = planAt(i, y); return [X(q[0] + (i < COLS - 1 ? 0.006 : 0)), y, s * (q[2] - 0.004)]; })];
      for (let i = 1; i + 1 < p.length; i++) m.facets("recess", [p[0]!, p[i]!, p[i + 1]!], [0, -1, 0]);
    }
    m.facets("recess", [[k, y, -RECESS], [l, y, -RECESS], [l, y, RECESS], [k, y, -RECESS], [l, y, RECESS], [k, y, RECESS]], [0, -1, 0]);
  });
  m.scope("coupler", () => {
    // the Scharfenberg head: its plate with the cone and the cup, the ledge over it, an electric box on each side with a yellow flash
    cube("couplerPlate", -0.2, -0.05, 0.79, 1.13, -0.255, 0.255);
    cube("couplerGrey", -0.23, 0.02, 1.13, 1.155, -0.43, 0.43);
    for (const s of [1, -1]) {
      cube("chinG", -0.2, 0.05, 0.85, 1.125, Math.min(s * 0.265, s * 0.42), Math.max(s * 0.265, s * 0.42));
      const z = s * 0.342, x = X(-0.206), k = Math.sign(X(0) - X(1));
      m.facets("flash", ([[0.024, 0.09], [-0.028, -0.005], [0.006, 0.0], [0.028, 0.005], [-0.006, 0.0], [-0.024, -0.09]] as Pt[]).map(([u, v]): Vec3 => [x, 0.985 + v, z + u]), [k, 0, 0]);
    }
    cube("recess", 0.02, 0.9, 0.84, 1.06, -0.14, 0.14);
    const ring = (z: number, r: number, d: number): Vec3[] => ngon(12, r, 0, z, 0.975).map(([a, b]): Vec3 => [X(d), b, a]);
    m.scope("cone", () => m.slab("couplerGrey", ring(0.125, 0.1, -0.27), [X(0.08) - X(0), 0, 0]));
    m.scope("cup", () => m.slab("recess", ring(-0.125, 0.105, -0.21), [X(0.02) - X(0), 0, 0]));
    m.rod("couplerPlate", [X(-0.18), 0.79, 0], [X(-0.24), 0.56, -0.24], 0.02, 6);
  });
  if (h.original) m.scope("jumper box", () => {
    // the yellow jumper socket's box on the apron, to the viewer's right of the recess, a round cap on it
    cube("yellow", 0.14, 0.46, 0.83, 1.16, -1.16, -0.8);
    cube("yellow", 0.1, 0.4, 0.81, 0.83, -1.18, -0.79);
    const cap = (r: number, d: number): Vec3[] => ngon(14, r, 0, -0.95, 0.995).map(([a, b]): Vec3 => [X(d), b, a]);
    m.slab("yellow", cap(0.12, 0.09), [X(0.06) - X(0), 0, 0]);
    m.slab("yellow", cap(0.09, 0.065), [X(0.03) - X(0), 0, 0]);
    cube("rubber", 0.11, 0.15, 0.92, 1.06, -1.12, -1.085);
  });
  m.scope("number", () => {
    // white on the apron ahead of the kink, on both sides (4012, 4013, 4035)
    for (const s of [1, -1]) {
      const h1 = 0.115, w = 0.062, gap = 0.016, len = h.number.length * (w + gap), u0 = runAtD(0.6);
      for (let i = 0; i < h.number.length; i++) {
        const at = s > 0 ? u0 + len - (i + 1) * (w + gap) : u0 + i * (w + gap);
        const t = strokeText(h.number[i]!, 0, 0, h1, w, 0, false, 0.018);
        for (let k = 0; k + 2 < t.length; k += 3) apron.lay("signWhite", s, [t[k]!, t[k + 1]!, t[k + 2]!].map(([a, b]): At => {
          const c = colAt(at + (s > 0 ? w - a : a)) - PANEL + 1;
          return [c, 0.26 + (b / h1) * 0.42];
        }), 0.005);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// the grey hood with the cab

/** The kit's roof arc at height y (its half width), a little outside it. */
const roofZ = (y: number): number => HALF_W * LEAN * Math.sqrt(Math.max(0, 1 - ((y - SHOULDER) / (CROWN - SHOULDER)) ** 2));
const P3 = (d: number, y: number, z: number): Vec3 => [d, y, z];
/** The last row of columns: the car's own roof, 12 mm out. */
const tail = (d: number, y: number): Vec3 => P3(d, y + 0.012, roofZ(y) + 0.012);
/** The hood's rows bottom up over columns running from the front's middle round the corner and back along the side: columns 0 - 8 are the yellow front's. */
const HOOD: Rows = [
  // on the yellow line
  [...FRONT[3]!, P3(2.3, 3.5, 1.3865), P3(3.2, 3.5, 1.3865), P3(4.2, 3.5, 1.3865), P3(5.3, 3.5, 1.3865), P3(6.3, 3.5, 1.3865), P3(7.0, 3.5, 1.3865), tail(7.6, 3.5)],
  // the crease over the upright band; along the side the flank's lower curve
  [P3(0.055, 3.665, 0), P3(0.085, 3.66, 0.4), P3(0.172, 3.64, 0.755), P3(0.257, 3.647, 0.888), P3(0.372, 3.655, 1.005), P3(0.545, 3.665, 1.13), P3(0.775, 3.675, 1.235), P3(1.075, 3.688, 1.31), P3(1.56, 3.7, 1.347),
    P3(2.33, 3.71, 1.343), P3(3.21, 3.72, 1.336), P3(4.2, 3.72, 1.328), P3(5.33, 3.71, 1.316), P3(6.38, 3.705, 1.306), P3(7.15, 3.702, 1.302), tail(7.85, 3.7)],
  // the shoulder: low on the brow's middle, full at the corners
  [P3(0.52, 3.84, 0), P3(0.53, 3.84, 0.41), P3(0.57, 3.835, 0.785), P3(0.59, 3.858, 0.93), P3(0.66, 3.878, 1.05), P3(0.79, 3.89, 1.158), P3(0.98, 3.9, 1.235), P3(1.26, 3.907, 1.283), P3(1.68, 3.913, 1.3),
    P3(2.4, 3.915, 1.29), P3(3.24, 3.915, 1.27), P3(4.2, 3.905, 1.242), P3(5.36, 3.89, 1.22), P3(6.46, 3.87, 1.185), P3(7.35, 3.85, 1.15), tail(8.2, 3.83)],
  [P3(0.87, 3.967, 0), P3(0.88, 3.967, 0.425), P3(0.92, 3.958, 0.83), P3(0.98, 3.968, 0.94), P3(1.07, 3.982, 1.02), P3(1.2, 3.992, 1.08), P3(1.38, 4.0, 1.122), P3(1.6, 4.008, 1.147), P3(1.86, 4.014, 1.153),
    P3(2.5, 4.03, 1.13), P3(3.27, 4.05, 1.127), P3(4.22, 4.05, 1.11), P3(5.4, 4.03, 1.075), P3(6.58, 3.99, 1.02), P3(7.6, 3.945, 0.97), tail(8.6, 3.91)],
  // the windscreen's foot and the side panes' sill
  [P3(1.17, 4.068, 0), P3(1.18, 4.068, 0.44), P3(1.215, 4.06, 0.868), P3(1.32, 4.063, 0.885), P3(1.46, 4.07, 0.9), P3(1.6, 4.078, 0.915), P3(1.76, 4.087, 0.93), P3(1.94, 4.096, 0.945), P3(2.05, 4.1, 0.952),
    P3(2.6, 4.13, 0.972), P3(3.3, 4.168, 0.985), P3(4.25, 4.18, 0.965), P3(5.5, 4.165, 0.91), P3(6.75, 4.11, 0.84), P3(7.9, 4.035, 0.77), tail(9.0, 3.965)],
  // the windscreen's head and the cab roof's edge
  [P3(1.69, 4.565, 0), P3(1.69, 4.565, 0.3), P3(1.7, 4.558, 0.605), P3(1.77, 4.56, 0.615), P3(1.85, 4.565, 0.625), P3(1.94, 4.57, 0.632), P3(2.05, 4.576, 0.64), P3(2.16, 4.582, 0.648), P3(2.27, 4.588, 0.655),
    P3(2.68, 4.598, 0.672), P3(3.2, 4.602, 0.685), P3(4.3, 4.58, 0.69), P3(5.6, 4.49, 0.67), P3(7.0, 4.33, 0.59), P3(8.2, 4.165, 0.5), tail(9.5, 4.0)],
  [P3(1.76, 4.632, 0), P3(1.76, 4.63, 0.27), P3(1.77, 4.622, 0.53), P3(1.83, 4.624, 0.54), P3(1.9, 4.626, 0.55), P3(1.98, 4.628, 0.555), P3(2.08, 4.63, 0.56), P3(2.18, 4.632, 0.565), P3(2.29, 4.634, 0.57),
    P3(2.7, 4.638, 0.58), P3(3.2, 4.638, 0.59), P3(4.3, 4.618, 0.59), P3(5.6, 4.54, 0.55), P3(7.05, 4.39, 0.44), P3(8.35, 4.22, 0.33), tail(9.75, 4.02)],
  [P3(1.78, 4.65, 0), P3(1.78, 4.65, 0), P3(1.78, 4.65, 0), P3(1.84, 4.65, 0), P3(1.91, 4.65, 0), P3(1.99, 4.65, 0), P3(2.09, 4.65, 0), P3(2.19, 4.65, 0), P3(2.3, 4.65, 0),
    P3(2.7, 4.65, 0), P3(3.2, 4.65, 0), P3(4.3, 4.64, 0), P3(5.6, 4.57, 0), P3(7.1, 4.42, 0), P3(8.55, 4.24, 0), P3(10.0, CROWN + 0.012, 0)],
];
const SILL_ROW = 4;

/** On the hood between two of its rows: the column at d there. */
function hoodAt(d: number, r: number): At {
  const lo = Math.min(HOOD.length - 2, Math.floor(r)), t = r - lo, dAt = (i: number): number => HOOD[lo]![i]![0] * (1 - t) + HOOD[lo + 1]![i]![0] * t;
  let i = PANEL;
  while (i < HOOD[0]!.length - 2 && d > dAt(i + 1)) i++;
  // within the cell on the facet of the two that holds the point, so that an upright line stays straight
  const [a, b, c, e] = [HOOD[lo]![i]![0], HOOD[lo]![i + 1]![0], HOOD[lo + 1]![i + 1]![0], HOOD[lo + 1]![i]![0]];
  const under = (d - a - t * (c - b)) / Math.max(1e-6, b - a), over = (d - a - t * (e - a)) / Math.max(1e-6, c - e);
  return [i + (under >= t ? under : over), r];
}
/** The hood's row at height y on the flank at d. */
function hoodRow(d: number, y: number): number {
  for (let r = 0; r + 1 < HOOD.length; r++) {
    const h = (q: number): number => { const [i, rr] = hoodAt(d, q), k = Math.min(HOOD[0]!.length - 2, Math.floor(i)), lo = Math.min(HOOD.length - 2, Math.floor(rr)), u = i - k, v = rr - lo; const a = HOOD[lo]!, b = HOOD[lo + 1]!; return (a[k]![1] * (1 - u) + a[k + 1]![1] * u) * (1 - v) + (b[k]![1] * (1 - u) + b[k + 1]![1] * u) * v; };
    const [y0, y1] = [h(r), h(r + 0.999)];
    if (y <= y1) return r + Math.max(0, (y - y0) / (y1 - y0));
  }
  return HOOD.length - 1;
}

/** A grille in a frame on the hood's flank over d0..d1 and y0..y1 on side s: horizontal louvres, upright bars or a mesh. */
interface HoodGrille { s: number; d: readonly [number, number]; y: readonly [number, number]; kind: "louvres" | "bars" | "mesh" }

function hood(m: MeshBuilder, X: (d: number) => number, h: IcmHead, grilles: readonly HoodGrille[]): void {
  const f = new Skin(m, X, HOOD), S = SILL_ROW;
  m.scope("skin", () => f.draw(() => "roofG"));
  m.scope("tail", () => {
    // the hood's end lies 12 mm over the car's roof: a strip closes it, the joint's dark line
    const n = HOOD[0]!.length - 1, k = Math.sign(X(0) - X(1));
    for (const s of [1, -1]) for (let r = 0; r + 1 < HOOD.length; r++) {
      const [a, b] = [HOOD[r]![n]!, HOOD[r + 1]![n]!], P = (p: Vec3, o: number): Vec3 => [X(p[0] + o), p[1] - o * 1.2, s * Math.max(0, p[2] - o * 1.2)];
      const [p, q, u, v] = [P(a, 0), P(b, 0), P(b, 0.03), P(a, 0.03)];
      m.facets("seam", [p, q, u, p, u, v], [-k, 0.6, s * 0.6]);
    }
  });
  m.scope("gangway panel", () => {
    // its top runs into the grey band
    for (const s of [1, -1]) { f.lay("seam", s, [[PANEL, 0], [PANEL + 0.12, 0], [PANEL + 0.12, 1], [PANEL, 1]], 0.004); f.lay("seam", s, [[0, 0.93], [PANEL, 0.93], [PANEL, 1], [0, 1]], 0.004); if (h.original) f.lay("rubber", s, [[0, 0], [0.105, 0], [0.105, 1], [0, 1]], 0.008); }
  });
  const pane = (s: number, pts: ReadonlyArray<readonly [number, number]>, mat: string, proud: number): void => f.lay(mat, s, pts.map(([d, v]) => hoodAt(d, S + v)), proud);
  m.scope("windscreen", () => {
    // one pane from pillar to pillar, a black rim round it
    for (const s of [1, -1]) {
      f.lay("cabRim", s, [[0, S + 0.02], [PANEL - 0.02, S + 0.02], [PANEL - 0.02, S + 0.98], [0, S + 0.98]], 0.004);
      f.lay("cabGlass", s, [[0, S + 0.055], [1.9, S + 0.055], [1.87, S + 0.95], [0, S + 0.95]], 0.012);
    }
  });
  m.scope("side panes", () => {
    for (const s of [1, -1]) {
      // the fixed pane behind the pillar, then the framed one with its slanting slide, its rear edge raked
      pane(s, [[1.3, 0.03], [1.99, 0.03], [2.2, 0.97], [1.79, 0.97]], "cabRim", 0.004);
      pane(s, [[1.41, 0.08], [1.93, 0.08], [2.13, 0.92], [1.83, 0.92]], "cabGlass", 0.012);
      pane(s, [[2.03, 0.02], [3.3, 0.02], [3.2, 0.98], [2.24, 0.98]], "cabFrame", 0.006);
      pane(s, [[2.11, 0.1], [2.68, 0.1], [2.68, 0.9], [2.29, 0.9]], "cabGlass", 0.012);
      pane(s, [[2.75, 0.1], [3.2, 0.1], [3.13, 0.9], [2.75, 0.9]], "cabGlass", 0.012);
    }
  });
  m.scope("visor", () => {
    // the low peak over the windscreen, its ends cut back
    const plan: Pt[] = [[1.52, 0], [1.525, 0.52], [1.62, 0.64], [1.98, 0.66]];
    const top = plan.map(([d, z]): Vec3 => P3(d + 0.03, d > 1.9 ? 4.632 : 4.645 - 0.03 * z, z * 0.95)), low = plan.map(([d, z]): Vec3 => P3(d, 4.555 - 0.02 * z, z));
    const k = Math.sign(X(0) - X(1));
    for (const s of [1, -1]) {
      const P = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      for (let i = 0; i + 1 < plan.length; i++) m.facets("roofG", [low[i]!, low[i + 1]!, top[i + 1]!, low[i]!, top[i + 1]!, top[i]!].map(P), [k * (i < 2 ? 1 : 0.1), 0.2, s * (i ? 1 : 0.05)]);
      const [ct, cl] = [P3(2.0, 4.655, 0), P3(2.0, 4.55, 0)];
      for (let i = 0; i + 1 < plan.length; i++) { m.facets("roofG", [top[i]!, top[i + 1]!, ct].map(P), [0, 1, 0]); m.facets("cabRim", [low[i]!, low[i + 1]!, cl].map(P), [0, -1, 0]); }
    }
  });
  m.scope("headlight", () => {
    // the round lamp on the brow, its cowl running back to the windscreen's foot
    const y = 3.92, r = 0.088, ring = (q: number, cy: number): Array<[number, number]> => ngon(14, q, 0, 0, cy);
    m.sweep("roofG", "x", ring(r, y), X(0.47), ring(0.045, 4.035), X(1.13));
    m.sweep("chrome", "x", ring(r + 0.01, y), X(0.455), ring(r + 0.01, y), X(0.5));
    m.scope("lens", () => m.slab("lampHead", ngon(14, 0.074, 0, 0, y).map(([z, q]): Vec3 => [X(0.448), q, z]), [X(0.006) - X(0), 0, 0]));
  });
  m.scope("wiper", () => {
    // pivoting beside the headlight's cowl, parked toward the viewer's right (4012, 4035, 4024)
    const on = (z: number, v: number, o: number): Vec3 => { const i = z / (0.434 - 0.14 * v), p = f.at([Math.min(2, i), S + v]); return [X(p[0] - o * 0.7), p[1] + o * 0.7, -p[2]]; };
    m.rod("wiper", [X(1.12), 4.03, -0.04], [X(1.12), 4.12, -0.04], 0.022, 6);
    m.rod("wiper", on(0.04, 0.08, 0.035), on(0.42, 0.37, 0.045), 0.012, 5);
    m.rod("wiper", on(0.24, 0.17, 0.03), on(0.62, 0.48, 0.03), 0.014, 5);
  });
  m.scope("grilles", () => {
    for (const g of grilles) {
      const [d0, d1] = g.d, [y0, y1] = g.y, dm = (d0 + d1) / 2;
      const quad = (mat: string, a: number, b: number, c: number, e: number, proud: number): void => {
        // row by row of the hood, each in two lengths: an upright edge stays upright over the flank's curve
        const [r0, r1] = [hoodRow(dm, c), hoodRow(dm, e)], cuts: number[] = [r0];
        for (let r = Math.floor(r0) + 1; r < r1 - 1e-6; r++) cuts.push(r);
        cuts.push(r1);
        for (let i = 0; i + 1 < cuts.length; i++) for (const k of e - c > 0.2 ? [0, 1] : [0]) {
          const h = e - c > 0.2 ? 0.5 : 1, v0 = cuts[i]! + (cuts[i + 1]! - cuts[i]!) * h * k, v1 = cuts[i]! + (cuts[i + 1]! - cuts[i]!) * h * (k + 1);
          f.lay(mat, g.s, [hoodAt(a, v0), hoodAt(b, v0), hoodAt(b, v1), hoodAt(a, v1)], proud);
        }
      };
      quad("grilleFrame", d0, d1, y0, y1, 0.01);
      quad("ventBack", d0 + 0.05, d1 - 0.05, y0 + 0.04, y1 - 0.04, 0.014);
      if (g.kind === "louvres") {
        const n = Math.round((y1 - y0 - 0.08) / 0.05);
        for (let i = 0; i < n; i++) { const y = y0 + 0.055 + ((y1 - y0 - 0.09) * i) / n; quad("slat", d0 + 0.05, d1 - 0.05, y, y + 0.02, 0.022); }
        for (let i = 1; i < 3; i++) { const d = d0 + ((d1 - d0) * i) / 3; quad("grilleFrame", d - 0.01, d + 0.01, y0 + 0.04, y1 - 0.04, 0.026); }
      } else if (g.kind === "bars") { const n = Math.round((d1 - d0 - 0.1) / 0.07); for (let i = 1; i < n; i++) { const d = d0 + 0.05 + ((d1 - d0 - 0.1) * i) / n; quad("slat", d - 0.012, d + 0.012, y0 + 0.04, y1 - 0.04, 0.022); } }
      else for (let i = 1; i < 5; i++) { const d = d0 + ((d1 - d0) * i) / 5; quad("grilleFrame", d - 0.012, d + 0.012, y0 + 0.04, y1 - 0.04, 0.02); }
    }
  });
}

/**
 * The hood's grilles. Three-car units (4012, 4011, 4064): a wide louvre over the passenger door on the
 * left, one narrow slot on the right; four-car units: a mesh panel ahead of the louvre as well (Gouda),
 * and a barred, a small and a second barred one on the right (Hengelo).
 */
const GRILLES = (four: boolean): HoodGrille[] => four
  ? [{ s: -1, d: [3.42, 4.62], y: [3.51, 3.97], kind: "mesh" }, { s: -1, d: [4.68, 6.2], y: [3.53, 3.93], kind: "louvres" }, { s: 1, d: [3.7, 4.88], y: [3.505, 4.07], kind: "bars" }, { s: 1, d: [5.44, 5.74], y: [3.54, 3.97], kind: "louvres" }, { s: 1, d: [6.42, 7.08], y: [3.53, 4.13], kind: "bars" }]
  : [{ s: -1, d: [4.83, 6.35], y: [3.53, 3.92], kind: "louvres" }, { s: 1, d: [5.55, 5.83], y: [3.51, 3.98], kind: "bars" }];

/** The head on end e of a car whose tip stands at model x e * xTip. */
export function icmHead(m: MeshBuilder, e: number, xTip: number, h: IcmHead, four: boolean): void {
  const X = (d: number): number => e * (xTip - d);
  m.scope("front", () => yellowFront(m, X, h));
  m.scope("chin", () => skirt(m, X, h));
  m.scope("hood", () => hood(m, X, h, GRILLES(four)));
}

/** The cab face of a series: the head above in place of the kit's grid; the distant model keeps the kit's own from these slices. */
export const icmFace = (h: IcmHead, four: boolean): SeriesCabFace => ({
  dJoin: JOIN, dSide: 1.0, reach: REACH, first: 5.9, roofFrom: 3.45,
  own: (m, e, xTip) => icmHead(m, e, xTip, h, four),
  profile: [[0.28, 0.12], [0.95, 0], [3.66, 0.05], [4.0, 0.9], [CROWN, JOIN]], corner: [[0.28, 0.6], [3.66, 0.62], [4.0, 0.7], [CROWN, 0.7]], cornerDepth: [[0.28, 0.4], [3.66, 0.4], [4.0, 0.4], [CROWN, 0.001]],
  rows: [0.28, 1.2, 3.45, 3.66, 4.0, CROWN],
  bands: () => [[0, 1.2, "chinG"], [1.2, 3.45, "yellow"], [3.45, 9, "roofG"]],
  panes: [],
});
