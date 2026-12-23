// The body of the CKD T 334.0 / CD 710 (cd710.ts), measured on photographs: the
// cameras of a side view, a three-quarter view and a head-on view of 710 433 and
// a sister solved together (24 points, 2.4 px rms) on the published 8.20 m frame
// (assets/cd-710/SOURCES.md, "Measurements"). Tall hoods 2 m wide under a
// bead with a rounded cover on it, a tall louvred door row; the cab 2.93 m wide, its
// window band leaning in on all four sides under a thin roof sheet whose ends
// stand out as visors with a cheek down each corner; the wide exhaust casing up
// the cab's front over the long hood.
//
// The cab is point symmetric: on the left side the door stands at the short
// hood, on the right side at the long hood, with a tall window beside the hood
// in the end wall next to each door and a small louvre at the other corner.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Band } from "./cd163.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { faceAt, numberText, span, type Table } from "./smallDieselKit.ts";

export const DECK = 1.265;
/** The hoods' end faces at the deck. */
export const HOOD_END = 4.03;
/** The cab's end walls below the windows, and its middle. */
export const CAB = [-0.58, 1.7] as const;
const MID = (CAB[0] + CAB[1]) / 2;
export const CAB_HW = 1.467, WAIST = 3.075, HEAD = 3.8;
/** The bead under the hoods' rounded cover. */
const BEAD = 2.685;
/** The yellow band round the hood ends, back to the first door seam. */
export const BAND = [1.8, 2.17] as const;
const BAND_BACK = 3.755;

const HOOD_HW: Table = [[DECK, 1.0], [BEAD, 0.97], [2.88, 0.96], [2.95, 0.93], [2.99, 0.86], [3.05, 0.46], [3.08, 0.12]];
const HOOD_IN: Table = [[DECK, 0], [BEAD, 0.06], [2.88, 0.07], [2.95, 0.1], [2.99, 0.17], [3.05, 0.3], [3.08, 0.5]];
const CAB_TABLE: Table = [[DECK, CAB_HW], [WAIST, CAB_HW], [HEAD, 1.285]];
const CAB_IN: Table = [[DECK, 0], [WAIST, 0], [HEAD, 0.2]];

/** Points of an end's plan: flat to a rounded corner of radius r. */
const roundPlan = (w: number, r: number, n: number): [number, number][] =>
  [[0, 0], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (Math.PI / 2) * (i / n); return [w - r + r * Math.sin(a), r - r * Math.cos(a)]; })];

function hood(e: number): ShellSpec {
  const cabEnd = e > 0 ? CAB[1] - 0.25 : CAB[0] + 0.25;
  const [x0, x1] = span(e * HOOD_END, cabEnd), half = (x1 - x0) / 2;
  const hw = (y: number) => lerpTable(HOOD_HW, y);
  const bands: Band[] = [[DECK, BAND[0], "red"], [BAND[0], BAND[1], "yellow"], [BAND[1], 4, "red"]];
  return {
    heights: HOOD_HW.map(([y]) => y), xc: (x0 + x1) / 2, tip: (y) => half - lerpTable(HOOD_IN, y), hw,
    endPlan: (y) => roundPlan(hw(y), Math.min(0.17, hw(y) * 0.45), 4),
    side: [[DECK, 4, "red"]], end: bands, corner: "end", roof: "red", ends: [e],
  };
}
const cabSpec = (): ShellSpec => {
  const hw = (y: number) => lerpTable(CAB_TABLE, y);
  return {
    heights: CAB_TABLE.map(([y]) => y), xc: MID, tip: (y) => (CAB[1] - CAB[0]) / 2 - lerpTable(CAB_IN, y), hw,
    endPlan: (y) => roundPlan(hw(y), 0.09, 3), side: [[DECK, 4.4, "red"]], end: [[DECK, 4.4, "red"]], corner: "side", roof: "red",
  };
};
export const cd710Shells = () => ({ long: hood(-1), short: hood(1), cab: cabSpec() });

/** A convex outline with each corner rounded by its own radius. */
function rounded(poly: Ring, radii: readonly number[], n = 3): Ring {
  const out: Ring = [];
  for (let i = 0; i < poly.length; i++) {
    const q = poly[i]!, a = poly[(i + poly.length - 1) % poly.length]!, b = poly[(i + 1) % poly.length]!;
    const la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), r = radii[i]!;
    const px = q[0] + ((a[0] - q[0]) / la) * r, py = q[1] + ((a[1] - q[1]) / la) * r;
    const rx = q[0] + ((b[0] - q[0]) / lb) * r, ry = q[1] + ((b[1] - q[1]) / lb) * r;
    for (let k = 0; k <= n; k++) {
      const t = k / n, s = 1 - t;
      out.push([s * s * px + 2 * s * t * q[0] + t * t * rx, s * s * py + 2 * s * t * q[1] + t * t * ry]);
    }
  }
  return out;
}
/** An outline shrunk toward its middle by `d` on each axis. */
function shrink(poly: Ring, d: number): Ring {
  const us = poly.map((q) => q[0]), vs = poly.map((q) => q[1]);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, ku = 1 - (2 * d) / (u1 - u0), kv = 1 - (2 * d) / (v1 - v0);
  return poly.map(([u, v]): [number, number] => [cu + (u - cu) * ku, cv + (v - cv) * kv]);
}
const mirrorU = (poly: Ring, c: number): Ring => poly.map(([u, v]): [number, number] => [2 * c - u, v]).reverse();
/** The band between an outline and the same outline shrunk by `w`, as quads. */
function outline(poly: Ring, w: number): Ring[] {
  const inner = shrink(poly, w), out: Ring[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    out.push([poly[i]!, poly[j]!, inner[j]!, inner[i]!]);
  }
  return out;
}
const vline = (u: number, v0: number, v1: number, w = 0.012): Ring => rect(u - w / 2, v0, u + w / 2, v1);
const hline = (u0: number, u1: number, v: number, w = 0.012): Ring => rect(Math.min(u0, u1), v - w / 2, Math.max(u0, u1), v + w / 2);

/** A louvred door panel: pressed slats, each a small hood open below, on a dark field. */
function louvre(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number, count: number): void {
  m.scope("field", () => surfaceDecal(m, "louvreDark", at, n, [rect(u0, v0, u1, v1)], 0.003));
  m.scope("slats", () => {
    const p = (v1 - v0) / count, slope: Vec3[] = [], under: Vec3[] = [], near: Vec3[] = [], far: Vec3[] = [];
    for (let i = 0; i < count; i++) {
      const y = v0 + i * p, hi = y + p * 0.96, lo = y + p * 0.12;
      const a = at(u0, hi, 0.004), b = at(u1, hi, 0.004), c = at(u1, lo, 0.034), d = at(u0, lo, 0.034);
      slope.push(a, b, c, a, c, d);
      const e = at(u0, lo, 0.004), f = at(u1, lo, 0.004);
      under.push(d, c, f, d, f, e);
      near.push(a, d, e);
      far.push(b, f, c);
    }
    const o = at(u0, v0, 0), q = at(u1, v0, 0), along: Vec3 = [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
    m.facets("red", slope, [n[0], 0.5, n[2]]);
    m.facets("louvreDark", under, [0, -1, 0]);
    m.facets("red", far, along);
    m.facets("red", near, [-along[0], -along[1], -along[2]]);
  });
}

/**
 * A tube along a path lying in one plane with the normal `n`, mitred at every bend, its
 * ends open (they stand in what they are fixed to).
 */
export function tubePath(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3, r: number, sides = 6): void {
  const dir = (a: Vec3, b: Vec3): Vec3 => { const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rings: Vec3[][] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!, d0 = dir(pts[Math.max(0, i - 1)]!, pts[Math.max(1, i)]!), d1 = dir(pts[Math.min(i, pts.length - 2)]!, pts[Math.min(i + 1, pts.length - 1)]!);
    const a = cross(d0, n), b = cross(d1, n), k = 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // the mitre: the point the two tubes' sides share
    const t: Vec3 = [(a[0] + b[0]) / k, (a[1] + b[1]) / k, (a[2] + b[2]) / k], ring: Vec3[] = [];
    for (let j = 0; j < sides; j++) {
      const f = ((j + 0.5) / sides) * Math.PI * 2, c = Math.cos(f) * r, q = Math.sin(f) * r;
      ring.push([p[0] + c * n[0] + q * t[0], p[1] + c * n[1] + q * t[1], p[2] + c * n[2] + q * t[2]]);
    }
    rings.push(ring);
  }
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      m.quad(mat, rings[i - 1]![j]!, rings[i - 1]![k]!, rings[i]![k]!, rings[i]![j]!);
    }
}

/** A round bar standing off a surface on two feet: from a to b, the feet run to `foot` away from each. */
function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, foot: Vec3, r = 0.014): void {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const n: Vec3 = [d[1] * foot[2] - d[2] * foot[1], d[2] * foot[0] - d[0] * foot[2], d[0] * foot[1] - d[1] * foot[0]], l = Math.hypot(n[0], n[1], n[2]);
  const at = (p: Vec3): Vec3 => [p[0] + foot[0], p[1] + foot[1], p[2] + foot[2]];
  tubePath(m, mat, [at(a), a, b, at(b)], [n[0] / l, n[1] / l, n[2] / l], r);
}

/** The long hood's doors: six louvres in three double doors, as x from the cab's side to the end. */
const LONG_LOUVRES: Array<[number, number]> = [[-1.27, -0.91], [-1.75, -1.39], [-2.28, -1.92], [-2.75, -2.39], [-3.27, -2.91], [-3.73, -3.37]];
const LONG_SEAMS = [-0.835, -1.33, -1.815, -1.865, -2.335, -2.81, -2.86, -3.32, -3.79];
const SHORT_LOUVRES: Array<[number, number]> = [[3.21, 3.68], [2.64, 3.11]];
const SHORT_SEAMS = [3.755, 3.16, 2.57, 2.1];

function hoodSides(m: MeshBuilder): void {
  const sh = cd710Shells();
  for (const s of [-1, 1])
    m.scope(s > 0 ? "hood right" : "hood left", () => {
      const n: Vec3 = [0, 0, s], long = onSide(sh.long, s), short = onSide(sh.short, s);
      m.scope("yellow corners", () => {
        for (const [at, e] of [[long, -1], [short, 1]] as const) {
          const [a, b] = span(e * BAND_BACK, e * (HOOD_END - 0.23));
          surfaceDecal(m, "yellow", at, n, [rect(a, BAND[0], b, BAND[1])], 0.0025);
        }
      });
      m.scope("long louvres", () => { for (const [i, [a, b]] of LONG_LOUVRES.entries()) m.scope(`louvre ${i + 1}`, () => louvre(m, long, n, a, b, 2.06, 2.56, 14)); });
      m.scope("short louvres", () => { for (const [i, [a, b]] of SHORT_LOUVRES.entries()) m.scope(`louvre ${i + 1}`, () => louvre(m, short, n, a, b, 1.64, 2.57, 24)); });
      m.scope("door seams", () => {
        surfaceDecal(m, "redSeam", long, n, [...LONG_SEAMS.map((x) => vline(x, 1.3, BEAD - 0.02)), hline(-3.79, -0.835, 1.3)], 0.0045);
        surfaceDecal(m, "redSeam", short, n, [...SHORT_SEAMS.map((x) => vline(x, 1.3, BEAD - 0.02)), hline(2.1, 3.755, 1.3)], 0.0045);
      });
      m.scope("pressed panels", () => {
        surfaceDecal(m, "redSeam", long, n, LONG_LOUVRES.flatMap(([a, b]) => outline(roundRect(a + 0.045, b - 0.045, 1.42, 1.94, 0.05, 2), 0.011)), 0.0045);
        surfaceDecal(m, "redSeam", short, n, [[1.44, 1.94], [2.05, 2.56]].flatMap(([a, b]) => outline(roundRect(2.19, 2.47, a!, b!, 0.05, 2), 0.011)), 0.0045);
      });
      m.scope("hinges", () => {
        // small butts beside the seams
        const butts = (xs: readonly number[], ys: readonly number[]) => xs.flatMap((x) => ys.map((y) => rect(x - 0.013, y - 0.05, x + 0.013, y + 0.05)));
        surfaceDecal(m, "redSeam", long, n, butts([-0.86, -1.79, -1.89, -2.785, -2.885, -3.765], [1.55, 2.0, 2.48]), 0.012);
        surfaceDecal(m, "redSeam", short, n, butts([3.73, 2.6, 2.13], [1.5, 2.0, 2.5]), 0.012);
      });
      m.scope("latches", () => {
        const hook = (at: Place, x: number) => {
          m.rod("latchRed", at(x, 2.62, 0.012), at(x + 0.02, 2.5, 0.045), 0.013, 4);
          m.rod("latchRed", at(x, 1.33, 0.012), at(x + 0.02, 1.44, 0.045), 0.013, 4);
        };
        for (const x of [-1.33, -2.335, -3.32]) hook(long, x);
        hook(short, 3.16); hook(short, 2.52);
      });
      // the grab bar along the short hood's cover
      m.scope("cover bar", () => bar(m, "red", short(2.0, 2.79, 0.045), short(3.72, 2.79, 0.045), [0, 0, -s * 0.055]));
    });
}

/** The bead: a thin ledge right round the hood where the rounded cover sits on it. */
function bead(m: MeshBuilder, e: number): void {
  const d = 0.032, w = lerpTable(HOOD_HW, BEAD) + d, tip = HOOD_END - 0.06 + d, inner = e > 0 ? CAB[1] - 0.1 : CAB[0] + 0.1;
  const plan = roundPlan(w, 0.19, 4), q: Ring = [];
  for (const [z, b] of plan) q.push([e * (tip - b), z]);
  q.push([inner, w], [inner, -w]);
  for (let i = plan.length - 1; i > 0; i--) q.push([e * (tip - plan[i]![1]), -plan[i]![0]]);
  const ring = e > 0 ? [...q].reverse() : q;
  m.prism("red", ring, BEAD - 0.012, BEAD + 0.012);
  m.cap("redSeam", ring, BEAD - 0.012, false);
}

/** A lamp at the hood's end: a drum from `back` out to `front`, its rim and the lens. */
function lamp(m: MeshBuilder, e: number, back: number, front: number, z: number, y: number, r: number, n: number, housing: string, tail: boolean): void {
  const sw = (mat: string, qa: Ring, a: number, qb: Ring, b: number, caps: boolean) => { if (e > 0) m.sweep(mat, "x", qa, a, qb, b, caps); else m.sweep(mat, "x", qb, -b, qa, -a, caps); };
  sw(housing, ngon(n, r * 0.9, 0, z, y), back, ngon(n, r * 0.94, 0, z, y), front - 0.03, false);
  sw("lampRim", ngon(n, r, 0, z, y), front - 0.035, ngon(n, r * 0.97, 0, z, y), front, true);
  const at = faceAt(e, front);
  surfaceDecal(m, "rubber", at, [e, 0, 0], [ngon(n, r * 0.8, 0, z, y)], 0.003);
  surfaceDecal(m, "lampHead", at, [e, 0, 0], [ngon(n, r * 0.74, 0, z, y)], 0.007);
  // the red filter across the foot of a low lamp
  if (tail) {
    const R = r * 0.74, q: Ring = [];
    for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.18 + (0.64 * i) / 6); q.push([z + R * Math.cos(a), y + R * Math.sin(a)]); }
    surfaceDecal(m, "lampRed", at, [e, 0, 0], [q], 0.011);
  }
}

function hoodEnds(m: MeshBuilder, number: string): void {
  const sh = cd710Shells();
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const at = onEnd(e > 0 ? sh.short : sh.long, e), n: Vec3 = [e, 0, 0];
      m.scope("top lamp", () => lamp(m, e, HOOD_END - 0.32, HOOD_END + 0.065, 0, 2.92, 0.17, 18, "red", false));
      m.scope("lamps", () => {
        for (const z of [-0.88, 0.88]) m.scope(z > 0 ? "right" : "left", () => lamp(m, e, HOOD_END - 0.2, HOOD_END + 0.075, z, 1.51, 0.12, 14, "red", true));
      });
      m.scope("door seams", () => surfaceDecal(m, "redSeam", at, n, [...[-0.485, 0, 0.485].map((z) => vline(z, 1.3, BEAD - 0.02)), hline(-0.485, 0.485, 1.3)], 0.0045));
      m.scope("pressed panels", () => {
        const rings: Ring[] = [];
        for (const s of [-1, 1]) for (const [a, b] of [[1.42, 1.94], [2.05, 2.57]] as const) {
          const [z0, z1] = side(s, 0.105, 0.385);
          for (const q of outline(roundRect(z0, z1, a, b, 0.05, 2), 0.011)) rings.push(q);
        }
        surfaceDecal(m, "redSeam", at, n, rings, 0.0035);
      });
      m.scope("hinges", () => { surfaceDecal(m, "redSeam", at, n, [-0.505, 0.505].flatMap((z) => [1.5, 2.0, 2.48].map((y) => rect(z - 0.013, y - 0.05, z + 0.013, y + 0.05))), 0.012); });
      m.scope("latches", () => {
        m.rod("latchRed", at(0.05, 2.62, 0.012), at(0.055, 2.47, 0.05), 0.013, 4);
        m.rod("latchRed", at(0.05, 1.325, 0.012), at(0.055, 1.44, 0.05), 0.013, 4);
      });
      // the two rungs up the left corner and the bars on the cover either side of the lamp
      m.scope("rungs", () => {
        for (const y of [1.735, 2.235]) bar(m, "red", at(-0.79, y, 0.07), at(-0.51, y, 0.07), [-e * 0.085, 0, 0], 0.015);
      });
      m.scope("cover bars", () => { for (const s of [-1, 1]) bar(m, "red", at(s * 0.23, 2.79, 0.055), at(s * 0.8, 2.79, 0.055), [-e * 0.075, 0, 0], 0.015); });
      m.scope("top handles", () => {
        for (const s of [-1, 1]) {
          const x = e * (HOOD_END - 0.36);
          tubePath(m, "red", [[x, 3.02, s * 0.28], [x, 3.12, s * 0.34], [x, 3.145, s * 0.42], [x, 3.125, s * 0.62], [x, 3.09, s * 0.69], [x, 2.99, s * 0.73]], [1, 0, 0], 0.016);
        }
      });
      m.scope("number", () => numberText(m, "white", at, n, number, 0, 1.58, 0.125, 0.0075, e > 0));
    });
}

/** The roof sheet's height at z: a flat arch, rolled down to the gutters. */
const ARCH: Table = [[0, 4.06], [0.45, 4.045], [0.85, 4.0], [1.1, 3.945], [1.23, 3.89], [1.335, 3.805]];
export const EAVE = 1.335, ROOF_TOP = 4.06;
/** The visors reach this far beyond the cab's end walls. */
export const VISOR = 0.2;

function cabRoof(m: MeshBuilder): void {
  const T = 0.028, zs = [...ARCH.slice(1).map(([z]) => -z).reverse(), ...ARCH.map(([z]) => z)];
  const y = (z: number) => lerpTable(ARCH, Math.abs(z));
  // the ends run out over the windows, least at the gutters: x of the sheet's end at z
  const reach = (e: number, z: number): number => {
    const w = CAB[e > 0 ? 1 : 0], a = Math.abs(z);
    return w + e * (a <= 1.1 ? VISOR : a <= 1.23 ? VISOR - 0.02 : -0.17);
  };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
  m.scope("sheet", () => {
    for (let i = 1; i < zs.length; i++) {
      const a = zs[i - 1]!, b = zs[i]!, ya = y(a), yb = y(b), nz = (a + b) / 2;
      const r0 = reach(-1, a), r1 = reach(-1, b), f0 = reach(1, a), f1 = reach(1, b);
      m.facets("roofRed", quad([r0, ya, a], [f0, ya, a], [f1, yb, b], [r1, yb, b]), [0, 1, nz * 0.5]);
      m.facets("roofUnder", quad([r0, ya - T, a], [f0, ya - T, a], [f1, yb - T, b], [r1, yb - T, b]), [0, -1, -nz * 0.5]);
      m.facets("red", quad([f0, ya - T, a], [f1, yb - T, b], [f1, yb, b], [f0, ya, a]), [1, 0, 0]);
      m.facets("red", quad([r0, ya - T, a], [r1, yb - T, b], [r1, yb, b], [r0, ya, a]), [-1, 0, 0]);
    }
  });
  // the gutters over the side windows
  m.scope("gutters", () => {
    for (const s of [-1, 1]) block(m, "red", CAB[0] + 0.12, CAB[1] - 0.12, 3.775, 3.82, ...side(s, 1.29, 1.355));
  });
  // the end walls carried up to the sheet
  m.scope("upper walls", () => {
    const w = 1.284, ring: Ring = [[-w, HEAD - 0.005]];
    ring.push([w, HEAD - 0.005]);
    for (let i = zs.length - 2; i > 0; i--) ring.push([zs[i]!, y(zs[i]!) - T - 0.003]);
    m.sweep("red", "x", ring, CAB[0] + 0.205, ring, CAB[1] - 0.205);
  });
  // a cheek at each corner: the side's skin drawn forward from the window post to the visor's tip
  m.scope("cheeks", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const w = CAB[e > 0 ? 1 : 0];
        const p: Vec3[] = [[w - e * 0.25, 3.8, s * 1.312], [w + e * 0.05, 3.848, s * 1.268], [w + e * (VISOR - 0.022), 3.876, s * 1.231], [w + e * 0.115, 3.72, s * 1.29], [w + e * 0.02, 3.55, s * 1.355], [w - e * 0.15, 3.42, s * 1.392]];
        // a fan of thin plates, for the skin twists between the post and the tip
        const out: Vec3[] = [], back: Vec3[] = [];
        const inn = (q: Vec3): Vec3 => [q[0], q[1] - 0.004, q[2] - s * 0.022];
        for (let i = 1; i + 1 < p.length; i++) { out.push(p[0]!, p[i]!, p[i + 1]!); back.push(inn(p[0]!), inn(p[i]!), inn(p[i + 1]!)); }
        m.facets("red", out, [0, 0.2, s]);
        m.facets("roofUnder", back, [0, -0.2, -s]);
        const c: Vec3 = [0, 0, 0];
        for (const q of p) { c[0] += q[0] / p.length; c[1] += q[1] / p.length; }
        for (let i = 0; i < p.length; i++) {
          const a = p[i]!, b = p[(i + 1) % p.length]!;
          m.facets("red", quad(a, b, inn(b), inn(a)), [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1], 0]);
        }
      }
  });
  m.scope("exhaust mouth", () => {
    const q = roundRect(-0.72, -0.44, -0.27, 0.27, 0.06, 2);
    m.prism("exhaust", upward(q), 4.03, 4.1);
  });
  // the hatch strip along the crown and the whistle's cone
  m.scope("roof hatch", () => m.prism("roofRed", upward(rect(0.35, -0.36, 1.15, 0.36)), 4.03, 4.085));
}
/** A ring wound to face up, whichever way it comes. */
function upward(ring: Ring): Ring {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a > 0 ? [...ring].reverse() : ring;
}

/** The exhaust casing up the cab's wall over the long hood, its front corners rounded, leaning with the windows. */
function casing(m: MeshBuilder): void {
  const plan = (wall: number, front: number, w: number): Ring => {
    const q: Ring = [[wall, w]], r = 0.13;
    for (let i = 0; i <= 4; i++) { const a = (Math.PI / 2) * (i / 4); q.push([front + r - r * Math.sin(a), w - r + r * Math.cos(a)]); }
    for (let i = 4; i >= 0; i--) { const a = (Math.PI / 2) * (i / 4); q.push([front + r - r * Math.sin(a), -(w - r + r * Math.cos(a))]); }
    q.push([wall, -w]);
    return upward(q);
  };
  const c = CAB[0];
  m.loft("red", plan(c + 0.02, -1.02, 0.34), 3.0, plan(c + 0.19, -0.755, 0.34), 4.05, false);
  // its foot flange on the hood
  m.prism("redSeam", plan(c + 0.02, -1.045, 0.365), 3.0, 3.075);
}

/** The side windows as the left side has them, x from the door's end: sill to head. */
export const WINDOW_Y = [3.135, 3.765] as const;
const [WY0, WY1] = WINDOW_Y;
const SIDE_PANES: Ring[] = [
  [[1.355, WY0], [1.635, WY0], [1.43, WY1], [1.3, WY1]],
  [[-0.125, WY0], [1.255, WY0], [1.23, WY1], [-0.105, WY1]],
  [[-0.515, WY0], [-0.225, WY0], [-0.18, WY1], [-0.31, WY1]],
];
const SIDE_RADII = [[0.06, 0.09, 0.05, 0.05], [0.03, 0.03, 0.05, 0.05], [0.09, 0.06, 0.05, 0.05]];
/** The end windows either side of the casing and of the plain pillar at the short hood. */
export const END_WINDOW = { z: [0.12, 1.31], y: [3.135, 3.76] } as const;

function cab(m: MeshBuilder, number: string): void {
  const sp = cabSpec();
  m.scope("shell", () => shell(m, sp));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at = onSide(sp, s), n: Vec3 = [0, 0, s];
      // the left side as measured, the right one turned about the cab's middle
      const X = (x: number) => (s < 0 ? x : 2 * MID - x);
      const own = (q: Ring): Ring => (s < 0 ? q : mirrorU(q, MID));
      for (const [i, q] of SIDE_PANES.entries())
        m.scope(`window ${i + 1}`, () => {
          m.scope("frame", () => surfacePanel(m, "rubber", at, n, own(rounded(q, SIDE_RADII[i]!)), -0.01, 0.012));
          m.scope("glass", () => surfaceDecal(m, "glass", at, n, [own(rounded(shrink(q, 0.024), SIDE_RADII[i]!.map((r) => r * 0.8)))], 0.018));
        });
      m.scope("sliding post", () => surfacePanel(m, "rubber", at, n, own([[0.53, WY0 + 0.025], [0.56, WY0 + 0.025], [0.56, WY1 - 0.025], [0.53, WY1 - 0.025]]), 0, 0.026));
      m.scope("door", () => {
        const frame = rect(1.075, 1.33, 1.655, 3.055);
        surfaceDecal(m, "rubber", at, n, outline(own(frame), 0.022), 0.004);
        m.rod("latch", [X(1.14), 2.17, s * 1.51], [X(1.27), 2.16, s * 1.51], 0.014, 5);
        m.rod("latch", [X(1.14), 2.17, s * 1.46], [X(1.14), 2.17, s * 1.51], 0.014, 5);
      });
      m.scope("door rails", () => {
        for (const x of [X(1.685), X(1.01)]) bar(m, "rail", [x, 1.34, s * 1.525], [x, 2.76, s * 1.525], [0, 0, -s * 0.07], 0.017);
      });
      m.scope("window ledge", () => bar(m, "rail", [X(0.58), 2.81, s * 1.525], [X(-0.53), 2.81, s * 1.525], [0, 0, -s * 0.07], 0.016));
      m.scope("hatch", () => {
        surfaceDecal(m, "redSeam", at, n, outline(own(rect(0.01, 1.315, 0.64, 1.88)), 0.011), 0.0045);
        surfacePanel(m, "red", at, n, own(rect(0, 1.885, 0.65, 1.905)), 0, 0.02);
      });
      m.scope("maker's plate", () => {
        surfaceDecal(m, "plate", at, n, [own(rect(0.17, 1.48, 0.48, 1.62))], 0.005);
        surfaceDecal(m, "white", at, n, [1.59, 1.55, 1.51].map((y) => own(hline(0.21, 0.4, y, 0.008))), 0.008);
      });
      m.scope("maker's badge", () => {
        const x = X(0.6);
        surfaceDecal(m, "latch", at, n, [ngon(14, 0.062, 0, x, 2.17)], 0.005);
        surfaceDecal(m, "plate", at, n, [ngon(14, 0.048, 0, x, 2.17)], 0.009);
      });
      // the CD emblem beside the ledge and the number under it, reading from outside
      m.scope("emblem", () => cdEmblem(m, at, n, X(0.79), 2.8, s));
      m.scope("number", () => numberText(m, "white", at, n, number, X(0.4), 2.49, 0.145, 0.006, s < 0));
      m.scope("inscriptions", () => surfaceDecal(m, "white", at, n, [1.9, 1.84, 1.78, 1.72, 1.66].map((y, i) => own(hline(-0.36, -0.22 - 0.03 * (i % 2), y, 0.012))), 0.005));
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front windows" : "rear windows", () => {
      const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
      const [z0, z1] = END_WINDOW.z, [y0, y1] = END_WINDOW.y;
      const q: Ring = [[z0, y0], [z1, y0], [z1 - 0.155, y1], [z0, y1]];
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right" : "left", () => {
          const own = (r: Ring): Ring => (s > 0 ? r : mirrorU(r, 0));
          m.scope("frame", () => surfacePanel(m, "rubber", at, n, own(rounded(q, [0.06, 0.08, 0.1, 0.06])), -0.01, 0.012));
          m.scope("glass", () => surfaceDecal(m, "glass", at, n, [own(rounded(shrink(q, 0.024), [0.05, 0.07, 0.085, 0.05]))], 0.018));
          m.scope("wiper", () => {
            const P = (z: number, y: number, d: number): Vec3 => at(s * z, y, d);
            m.rod("rubber", P(0.92, 3.79, 0.02), P(0.7, 3.48, 0.05), 0.012, 5);
            m.rod("rubber", P(0.84, 3.62, 0.045), P(0.6, 3.36, 0.045), 0.009, 5);
          });
        });
      // the end wall beside the hood: the driver's low window next to the door, a small louvre at the other corner
      const d = -e;
      m.scope("hood window", () => {
        const [a, b] = side(d, 1.075, 1.355);
        m.scope("frame", () => surfacePanel(m, "rubber", at, n, roundRect(a, b, 2.36, 2.99, 0.07), -0.01, 0.014));
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, [roundRect(a + 0.026, b - 0.026, 2.386, 2.964, 0.055)], 0.02));
      });
      m.scope("corner louvre", () => { const [a, b] = side(-d, 1.09, 1.34); louvre(m, at, n, a, b, 1.62, 1.84, 6); });
    });
  m.scope("roof", () => cabRoof(m));
  m.scope("exhaust casing", () => casing(m));
  m.emit("smoke", [-0.58, 4.12, 0], 0.13);
}

/** The CD emblem, two brackets and the hacek's block, 0.2 m wide about x, reading along the side. */
function cdEmblem(m: MeshBuilder, at: Place, n: Vec3, x: number, y: number, s: number): void {
  const w = 0.23, h = 0.15, t = 0.032;
  const r = (a: number, b: number, c: number, d: number): Ring => {
    const [p, q] = span(x + s * (a - w / 2), x + s * (c - w / 2));
    return rect(p, y + b, q, y + d);
  };
  surfaceDecal(m, "white", at, n, [
    r(0, h - t, 0.105, h), r(0, t, t, h - t), r(0, 0, 0.105, t),
    r(0.125, h - t, w, h), r(w - t, t, w, h - t), r(0.125, 0, w, t), r(0.125, t, 0.125 + t, h * 0.62),
    r(0.03, h + 0.018, 0.09, h + 0.036),
  ], 0.006);
}

function hoodTops(m: MeshBuilder): void {
  m.scope("engine hatch", () => m.prism("red", upward(rect(-3.0, -0.4, -1.5, 0.4)), 3.03, 3.095));
  m.scope("hatch rails", () => { for (const z of [-0.46, 0.46]) m.rod("redSeam", [-3.5, 3.07, z], [-1.4, 3.07, z], 0.014, 5); });
  m.scope("filler", () => m.prism("redSeam", ngon(10, 0.08, 0, -1.25, 0.55), 3.02, 3.09));
  m.scope("short hatch", () => m.prism("red", upward(rect(2.3, -0.4, 3.2, 0.4)), 3.03, 3.09));
  // the horns before the cab over the short hood: a pair on one pipe
  m.scope("horns", () => {
    m.rod("horn", [1.92, 3.0, -0.3], [1.92, 3.17, -0.3], 0.02, 6);
    m.rod("horn", [1.92, 3.155, -0.42], [1.92, 3.155, -0.16], 0.018, 6);
    for (const z of [-0.4, -0.18]) {
      m.sweep("horn", "x", ngon(8, 0.022, 0, z, 3.155), 1.92, ngon(8, 0.026, 0, z, 3.155), 2.14, false);
      m.sweep("horn", "x", ngon(8, 0.026, 0, z, 3.155), 2.14, ngon(8, 0.06, 0, z, 3.155), 2.24);
    }
  });
  // the whistle and its pipe beside the casing's foot
  m.scope("whistle", () => {
    m.rod("horn", [-1.0, 3.2, 0.05], [-1.22, 3.2, 0.05], 0.024, 6);
    m.rod("horn", [-1.22, 3.21, 0.05], [-1.32, 3.12, 0.05], 0.024, 6);
    m.sweep("horn", "x", ngon(8, 0.07, 0, 0.05, 3.12), -1.5, ngon(8, 0.025, 0, 0.05, 3.12), -1.32);
  });
}

export function cd710Body(m: MeshBuilder, number: string): void {
  const sh = cd710Shells();
  m.scope("long hood", () => shell(m, sh.long));
  m.scope("short hood", () => shell(m, sh.short));
  m.scope("beads", () => { for (const e of [-1, 1]) bead(m, e); });
  m.scope("hood sides", () => hoodSides(m));
  hoodEnds(m, number);
  m.scope("hood tops", () => hoodTops(m));
  m.scope("cab", () => cab(m, number));
}
