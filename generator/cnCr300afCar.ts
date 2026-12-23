// The CR300AF's cars behind the nose (cnCr300afNose.ts): the sides' foot and the open-bayed dark
// skirts under it, the door joints, displays, vents and louvres, the "CR" and the train's name, the
// roof's grey strips, hatches and aerials, the visor's tail, and the bogies. Measured on elevations
// rectified with the cameras fitted to CR300AF-2035, 2013 and a third unit: their windows, doors and
// marks agree within 0.1 m (docs/models/china-units-2.md). Body d runs from the coach body's front
// end, the end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BAY, BODY, HEM, JOIN, SIDES } from "./cnCr300afNose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The side by height: the skirt from its edge to the ledge, the body over it, the roof's first facets. */
const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcAt(1), arcAt(2), arcAt(3), arcAt(4), arcAt(5)];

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

// ---------------------------------------------------------------------------
// layout (body d)

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
export const DOOR_Y: Pt = [1.19, 3.36];
/** The end car: the one passenger door behind the band's point, six windows behind it, a blank band with "CR" at the rear. */
export const END_DOOR: Pt = tip(9.02, 10.02);
export const END_WINDOWS: readonly Pt[] = [0, 1, 2, 3, 4, 5].map((i) => tip(10.96 + i * 2.165, 12.33 + i * 2.165));
/** An intermediate car: a door at each end, nine windows between them, nearer the rear door. */
export const MID_DOORS: readonly Pt[] = [[0.48, 1.48], [23.67, 24.67]];
export const MID_WINDOWS: readonly Pt[] = Array.from({ length: 9 }, (_, i): Pt => [Math.round((5.2 + i * 1.96) * 1e4) / 1e4, Math.round((6.57 + i * 1.96) * 1e4) / 1e4]);

// ---------------------------------------------------------------------------
// the sides' foot and the skirts

/** The sky blue's foot, a dark joint with a pale hem under it, and the skirts, open over the bogies in bays raked forward. */
function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.05, [low, top] = [HEM[3]![0], BAY.y];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  /** A bay's front (0) or rear (1) edge at height y. */
  const edge = (c: number, k: 0 | 1, y: number): number => c + BAY.low[k] + ((Math.min(y, top) - low) / (top - low)) * (BAY.top[k] - BAY.low[k]);
  const strip = (mat: string, y0: number, y1: number, cut: boolean): void => {
    let from: ((y: number) => number) = () => 0;
    const spans: Array<[(y: number) => number, (y: number) => number]> = [];
    if (cut) for (const c of trucks) { spans.push([from, (y) => edge(c, 0, y)]); from = (y) => edge(c, 1, y); }
    spans.push([from, () => length]);
    for (const [a, b] of spans) for (const s of [1, -1]) quad(mat, [X(a(y0)), y0, s * zAt(y0)], [X(b(y0)), y0, s * zAt(y0)], [X(b(y1)), y1, s * zAt(y1)], [X(a(y1)), y1, s * zAt(y1)], [0, zAt(y0) < zAt(y1) ? -0.3 : 0, s]);
  };
  m.scope("skirts", () => {
    strip("sky", SIDES.foot, 0.985, false);
    strip("slot", 0.765, SIDES.foot, false);
    strip("ledge", 0.74, 0.765, false);
    strip("skirtG", 0.7, 0.74, false);
    strip("skirtG", top, 0.7, false);
    strip("skirtG", HEM[2]![0], top, true);
    strip("skirtG", low, HEM[2]![0], true);
    // the bays: the skin's thickness round the opening, end walls across the car, the side's inner face over it
    const wall = (dTop: number, dLow: number, w: number): void => {
      const rows: Pt[] = [[top, dTop], [HEM[2]![0], dLow + ((HEM[2]![0] - low) / (top - low)) * (dTop - dLow)], [low, dLow]];
      quad("under", [X(dTop), 0.97, zAt(0.97)], [X(dTop), 0.97, -zAt(0.97)], [X(dTop), top, -zAt(top)], [X(dTop), top, zAt(top)], [w * e, 0, 0]);
      for (let k = 0; k < 2; k++) { const [p, q] = [rows[k]!, rows[k + 1]!]; quad("under", [X(p[1]), p[0], zAt(p[0])], [X(p[1]), p[0], -zAt(p[0])], [X(q[1]), q[0], -zAt(q[0])], [X(q[1]), q[0], zAt(q[0])], [w * e, -0.2, 0]); }
    };
    for (const c of trucks) {
      const [a, b] = [edge(c, 0, top), edge(c, 1, top)];
      wall(a, edge(c, 0, low), -1);
      wall(b, edge(c, 1, low), 1);
      for (const s of [1, -1]) {
        quad("under", [X(a), 0.97, s * (zAt(0.97) - T)], [X(b), 0.97, s * (zAt(0.97) - T)], [X(b), top, s * (zAt(top) - T)], [X(a), top, s * (zAt(top) - T)], [0, 0, -s]);
        quad("under", [X(a), top, s * zAt(top)], [X(b), top, s * zAt(top)], [X(b), top, s * (zAt(top) - T)], [X(a), top, s * (zAt(top) - T)], [0, -1, 0]);
      }
    }
    // the floor between the bays, and the ends
    let from = 0;
    const z = HEM[3]![1];
    for (const c of [...trucks, null]) {
      const to = c === null ? length : edge(c, 0, low);
      if (to > from) quad("under", [X(from), low, z], [X(to), low, z], [X(to), low, -z], [X(from), low, -z], [0, -1, 0]);
      if (c !== null) from = edge(c, 1, low);
    }
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let k = 0; k < 3; k++) {
      const p: Pt = k ? HEM[k]! : [0.958, zAt(0.958)], q = HEM[k + 1]!;
      quad("under", [X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]], [w * e, 0, 0]);
    }
  });
}

/** What the skirts carry: the flaps' seams, the leaning louvres, yellow marks along the hem. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, trucks: readonly number[], louvres: readonly number[]): void {
  const clear = (d: number): boolean => trucks.every((c) => d < c - 2.3 || d > c + 2.15);
  const n = Math.round(length / 2.1), w = length / n;
  for (let i = 1; i < n; i++) if (clear(i * w) && louvres.every((d) => Math.abs(i * w - d - 0.3) > 0.5)) paint(m, X, s, "skirtSeam", rect(i * w - 0.006, i * w + 0.006, 0.36, 0.735));
  // the louvres lean back toward the top
  for (const d of louvres) paint(m, X, s, "under", [[d, 0.4], [d + 0.36, 0.4], [d + 0.62, 0.69], [d + 0.26, 0.69]], 0.005);
  for (let i = 0; i < n; i++) paint(m, X, s, "markYellow", rect((i + 0.4) * w, (i + 0.4) * w + 0.11, 0.742, 0.763), 0.005);
}

// ---------------------------------------------------------------------------
// the sides' fittings

/** The name's three characters as strokes [u0, v0, u1, v1] in a unit square. */
const NAME: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.3, 1, 0.12, 0.78], [0.24, 0.9, 0.9, 0.9], [0.27, 0.76, 0.27, 0.42], [0.76, 0.76, 0.76, 0.42], [0.27, 0.76, 0.76, 0.76], [0.27, 0.59, 0.76, 0.59], [0.27, 0.42, 0.76, 0.42], [0.36, 0.42, 0.14, 0.18], [0.32, 0.32, 0.76, 0.32], [0.76, 0.32, 0.1, 0], [0.32, 0.26, 0.92, 0]],
  [[0.16, 0.94, 0.26, 0.68], [0.45, 1, 0.52, 0.72], [0.86, 0.96, 0.66, 0.6], [0.02, 0.48, 0.98, 0.48], [0.34, 0.34, 0.08, 0.02], [0.64, 0.34, 0.92, 0.02]],
  [[0.26, 0.96, 0.26, 0.66], [0.74, 0.96, 0.74, 0.66], [0.26, 0.96, 0.74, 0.96], [0.26, 0.66, 0.74, 0.66], [0.04, 0.5, 0.96, 0.5], [0.36, 0.5, 0.28, 0.28], [0.28, 0.28, 0.76, 0.28], [0.76, 0.28, 0.68, 0.02], [0.68, 0.02, 0.48, 0.06]],
];
const stroke = ([u0, v0, u1, v1]: readonly [number, number, number, number], t: number): Pt[] => {
  const [dx, dy] = [u1 - u0, v1 - v0], l = Math.hypot(dx, dy) || 1, [nx, ny] = [(-dy / l) * t, (dx / l) * t];
  const p: Pt[] = [[u0 - nx, v0 - ny], [u1 - nx, v1 - ny], [u1 + nx, v1 + ny], [u0 + nx, v0 + ny]];
  return [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!];
};

/** "CR" as the railway writes it on the band: a wide open C and an R whose leg runs out, leaning forward [u, v] in units of its height. */
const CR: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.12, 0.88, 1.6, 0.88], [0.12, 0.12, 0.12, 0.88], [0.12, 0.12, 1.35, 0.12],
  [1.98, 0, 1.98, 1], [1.98, 0.88, 3.3, 0.88], [3.3, 0.88, 3.3, 0.44], [3.3, 0.44, 2.35, 0.44], [2.6, 0.44, 3.5, 0.04],
];

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, trucks: readonly number[]): void {
  // seen from outside the +Z side reads toward the nose
  const run = s * Math.sign(X(0) - X(1)) < 0;
  m.scope("door frames", () => {
    for (const [a, b] of end ? [END_DOOR] : MID_DOORS) {
      const [y0, y1] = DOOR_Y;
      // the dark joint round the leaf, the gutter over it, the button beside it, the step's light below
      for (const r of [rect(a - 0.026, a, y0 - 0.012, y1), rect(b, b + 0.026, y0 - 0.012, y1), rect(a - 0.026, b + 0.026, y1, y1 + 0.012), rect(a, b, y0 - 0.012, y0)]) paint(m, X, s, "slot", r, 0.013);
      paint(m, X, s, "slot", rect(a - 0.08, b + 0.08, 3.47, 3.49), 0.006);
      const d = (a + b) / 2 < length / 2 ? b + 0.45 : a - 0.45, mid = (a + b) / 2;
      paint(m, X, s, "slot", rect(d - 0.05, d + 0.05, 1.5, 1.66), 0.006);
      paint(m, X, s, "slot", rect(mid - 0.08, mid + 0.08, 1.03, 1.1), 0.006);
    }
  });
  m.scope("displays", () => {
    for (const [a, b] of end ? [tip(10.85, 11.52)] : [[5.05, 5.72], [20.95, 21.62]] as Pt[]) {
      paint(m, X, s, "slot", rect(a, b, 3.0, 3.185), 0.006);
      paint(m, X, s, "display", rect(a + 0.05, b - 0.05, 3.035, 3.15), 0.01);
    }
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, trucks, end ? [12.7, 13.55, 14.4].map((d) => d - JOIN) : [5.9, 13.0, 13.75, 14.5, 15.25, 16.0, 16.75, 17.5]));
  m.scope("small marks", () => {
    for (const d of end ? [23.75 - JOIN] : [3.75, length - 3.75]) paint(m, X, s, "slot", rect(d - 0.13, d + 0.13, 0.935, 0.975), 0.005);
  });
  if (!end) return;
  // CR on the band's blank rear end, the train's name over the windows
  m.scope("wordmark", () => {
    const [d0, h] = [24.5 - JOIN, 0.235], w = 4 * h;
    const pts = CR.flatMap((q) => stroke(q, 0.12)).map(([u, v]): Pt => [(u + v * 0.35) * h * 1.35, v * h]);
    decal(m, X, s, "white", pts.map(([u, v]): Pt => [run ? d0 + u : d0 + w * 1.33 - u, 2.09 + v]), 0.008);
  });
  m.scope("name", () => {
    const [d0, w, h] = [14.88 - JOIN, 0.34, 0.36];
    NAME.forEach((glyph, i) => {
      const u = i * 0.82;
      decal(m, X, s, "lettering", glyph.flatMap((q) => stroke(q, 0.05)).map(([a, v]): Pt => [run ? d0 + u + a * w : d0 + 1.98 - u - a * w, 2.98 + v * h]), 0.012);
    });
  });
}

// ---------------------------------------------------------------------------
// roof

/** A patch over the roof's arc: half widths z0..z1 on side s, d0..d1, `proud` off it. */
function onRoof(m: MeshBuilder, X: At, mat: string, s: number, z0: number, z1: number, d: readonly [number, number, number, number], proud: number): void {
  const zs = [z0, ...arcZ.filter((z) => z > z0 + 1e-4 && z < z1 - 1e-4), z1];
  for (let i = 0; i + 1 < zs.length; i++) {
    const [a, b] = [zs[i]!, zs[i + 1]!], k = (z: number): number => (z1 > z0 ? (z - z0) / (z1 - z0) : 0);
    const at = (z: number, r: 0 | 1): Vec3 => [X(d[r]! + (d[r + 2]! - d[r]!) * k(z)), roofY(z) + proud, s * (z + proud * 0.4)];
    m.facets(mat, [at(a, 0), at(a, 1), at(b, 1), at(a, 0), at(b, 1), at(b, 0)], [0, 1, s * 0.4]);
  }
}
/** The arc's folds from the crown out, and the height of its facets at half width z. */
const arcZ: readonly number[] = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((k) => arcAt(k)[1]);
const roofY = (z: number): number => {
  for (let k = 8; k > 0; k--) { const [p, q] = [arcAt(k), arcAt(k - 1)]; if (z <= q[1]) return p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); }
  return BODY.S;
};

function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const e = Math.sign(X(0) - X(1));
  // the end car's roof is the visor's up to its equipment, the grey running out in a point on each side
  // a flange behind the joint, where the nose's facets stand a little inside the car's
  if (end) m.scope("nose joint", () => {
    const ring: Pt[] = [...SIDE, arcAt(6), arcAt(7), arcAt(8)], tris: Vec3[] = [];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const [[y0, z0], [y1, z1]] = [ring[i]!, ring[i + 1]!], k = 0.96, o = 1.9;
      const at = (y: number, z: number, q: number): Vec3 => [X(0.004), o + (y - o) * q, s * z * q];
      const [a, b, c, d] = [at(y0, z0, 0.9995), at(y1, z1, 0.9995), at(y1, z1, k), at(y0, z0, k)];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("sky", tris, [e, 0, 0]);
  });
  if (end) m.scope("visor tail", () => {
    for (const s of [1, -1]) {
      onRoof(m, X, "gunmetal", s, 0, 0.8, [0, 0, 0.35, 0.5], 0.004);
      onRoof(m, X, "chin", s, 0.8, 1.2, [0, 0, 2.3, 0.6], 0.004);
    }
  });
  m.scope("roof strips", () => {
    // two grey walkways the length of the roof
    for (const s of [1, -1]) onRoof(m, X, "strip", s, 0.6, 0.78, end ? [3.6, length - 2.35, 3.6, length - 2.35] : [2.35, length - 2.35, 2.35, length - 2.35], 0.004);
  });
  m.scope("roof hatches", () => {
    // the end sections' panels: a dark intake each side of the crown in a pale frame, fine vents beside it
    const panels: Pt[] = end ? [[0.75, 3.2], [length - 2.1, length - 0.3]] : [[0.3, 2.1], [length - 2.1, length - 0.3]];
    for (const [a, b] of panels) for (const s of [1, -1]) {
      onRoof(m, X, "slot", s, 0.02, 1.0, [a, a + 0.03, a, a + 0.03], 0.005);
      onRoof(m, X, "slot", s, 0.02, 1.0, [b - 0.03, b, b - 0.03, b], 0.005);
      onRoof(m, X, "grille", s, 0.12, 0.55, [a + 0.35, a + 1.05, a + 0.35, a + 1.05], 0.006);
      onRoof(m, X, "strip", s, 0.12, 0.55, [a + 1.15, b - 0.15, a + 1.15, b - 0.15], 0.006);
      for (let i = 0; i < 5; i++) onRoof(m, X, "slot", s, 0.7, 0.86, [a + 0.3 + i * 0.26, a + 0.42 + i * 0.26, a + 0.3 + i * 0.26, a + 0.42 + i * 0.26], 0.0065);
    }
  });
  m.scope("vents", () => {
    for (const d of end ? [length - 2.9] : [3.25, length - 3.25]) for (const s of [1, -1]) {
      onRoof(m, X, "slot", s, 1.27, 1.42, [d - 0.45, d + 0.45, d - 0.45, d + 0.45], 0.006);
      onRoof(m, X, "grille", s, 1.295, 1.395, [d - 0.4, d + 0.4, d - 0.4, d + 0.4], 0.01);
    }
  });
  m.scope("aerials", () => {
    const C = BODY.C;
    // the end car's row of low fins along the crown (photographed on 2035)
    for (const d of end ? [4.4, 5.65, 6.9, 8.15, 9.4, 10.65, 11.9] : [length / 2]) {
      const x = X(d), fin: Ring = [[x + e * 0.17, C - 0.02], [x - e * 0.17, C - 0.02], [x - e * 0.1, C + 0.11], [x - e * 0.03, C + 0.12]];
      const ring = e > 0 ? fin.slice().reverse() : fin;
      extrude(m, "aerial", "z", ring, [-0.03, 0.03]);
      block(m, "aerial", x - 0.2, x + 0.2, C - 0.02, C + 0.012, -0.09, 0.09);
    }
  });
}

/** Everything the bodies carry besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0);
  skirts(m, X, car.length, trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, trucks));
  m.scope("roof", () => roof(m, X, car.end, car.length));
}

/** The pantograph car's gear beside the arm: insulators, the busbar, the breaker's box, low screens on both sides. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const post = (px: number, z: number, h: number): void => {
    m.rod("grille", [px, C - 0.1, z], [px, C + 0.05, z], 0.085, 8);
    for (let k = 0; k < 4; k++) m.rod("insulator", [px, C + 0.06 + k * 0.06, z], [px, C + 0.095 + k * 0.06, z], 0.08, 8);
    m.rod("insulator", [px, C + 0.04, z], [px, C + h, z], 0.045, 6);
  };
  for (const px of [x + 2.0, x + 3.2, x - 2.0]) post(px, 0.42, 0.32);
  post(x + 2.0, -0.42, 0.32);
  m.rod("pantograph", [x + 3.25, C + 0.33, 0.42], [x + 1.2, C + 0.33, 0.42], 0.022, 6);
  m.rod("pantograph", [x + 2.0, C + 0.33, 0.42], [x + 2.0, C + 0.33, -0.42], 0.022, 6);
  block(m, "grille", x + 2.45, x + 3.05, C - 0.1, C + 0.14, -0.7, -0.15);
}

// ---------------------------------------------------------------------------
// the bogie seen in the bays: a welded frame with drooped side beams, coil springs over the axle
// boxes, air springs, yaw dampers along the beams, disc-braked 0.92 m wheels

export const BOGIE = { half: 1.25, r: 0.46 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      extrude(m, "brakeDisc", "z", ngon(10, 0.3, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.6], [0.5, 0.62], [0.85, 0.86], [half + 0.3, 0.88], [half + 0.42, 0.8]];
      const low: Pt[] = [[0, 0.36], [0.55, 0.38], [0.9, 0.66], [half + 0.3, 0.7], [half + 0.42, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.06)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.06));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.1));
          extrude(m, "steel", "z", ngon(8, 0.11, 0, x, ay), side(s, 1.1, 1.13));
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.12], [xc + e * 0.62, 0.56], [xc + e * 0.62, 0.4]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.03));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.11, Math.PI / 8, x, s * 0.98), 0.62, 0.72);
          m.rod("damper", [x + e * 0.24, 0.42, s * 1.1], [x + e * 0.24, 0.84, s * 1.1], 0.035, 6);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.6, x - 0.48] : [x + 0.48, x + 0.6]) as [number, number], 0.4, 0.6, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.6, 0.72, s * 1.11], [xc + 0.1, 0.72, s * 1.11], 0.05, 8);
        m.rod("steel", [xc + 0.1, 0.72, s * 1.11], [xc + 0.62, 0.72, s * 1.11], 0.03, 6);
        for (const dx of [-0.6, 0.62]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, 0.56, 0.78, ...side(s, 1.05, 1.16));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.6, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, false);
      m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.6, 0.7);
      m.loft("rubberSpring", ngon(12, 0.27, 0, xc, s * 0.85), 0.7, ngon(12, 0.31, 0, xc, s * 0.85), 0.85, false);
      m.prism("spring", ngon(12, 0.31, 0, xc, s * 0.85), 0.85, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.24, 0, xc + e * (half - 0.48), 0.5);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(8, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
