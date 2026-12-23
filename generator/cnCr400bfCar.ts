// The CR400BF's cars behind the nose (cnCr400bfNose.ts): the rounded skirts with their bogie
// openings, louvres and hatches, the displays, the lettering, the roof's twin duct strips, the
// air-conditioning grille over one end and the pantograph car's fairing. Places measured on
// photo-cr400bf-b-5155 (along the end car), -5070 (the second car), -5033 (the fifth, the dining
// car), -5017 and -g-5167 (the roofs) (docs/models/china-units.md): body d runs from the coach body's
// front end, the end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { block } from "./vehicleParts.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { BODY, JOIN, skirtAt } from "./cnCr400bfHull.ts";

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const tip = (a: number, b: number): Pt => [r4(a - JOIN), r4(b - JOIN)];
/** An intermediate car's body over its ends. */
export const MID_BODY = 25.7 - 0.5;
/** The doors: sill, the leaf's head under the shoulder, its kit pane inside the tall oval (DOOR_OVAL); the leaf's top over the shoulder, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [1.2, 2.94, 2.4, 2.8];
export const DOOR_W = 1;
const DOOR_TOP = 3.5;
/** The oval window high in the leaf, half in the dark band and half over it: 0.4 m by 0.86 m. */
const OVAL = { d: 0.5, y: 2.74, rd: 0.2, ry: 0.43 } as const;
const oval = (from: number, to: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = from + ((to - from) * i) / n; return [OVAL.d + OVAL.rd * Math.cos(a), OVAL.y + OVAL.ry * Math.sin(a)]; });
const CLIP = Math.asin((DOOR[1] - 0.005 - OVAL.y) / OVAL.ry);
export const DOOR_OVAL: readonly LeafShape[] = [true, false].map((inner) => ({ mat: "glass", inner, pts: oval(Math.PI - CLIP, 2 * Math.PI + CLIP, 20) }));
export const END_DOOR: Pt = tip(11.57, 12.57);
/** The end car's saloon behind its door: a narrow window behind the CR mark, the others 2.2 m apart. */
export const END_WINDOWS: readonly Pt[] = [tip(15.64, 17.05), tip(17.88, 19.29), tip(20.17, 21.53), tip(22.42, 23.06)];

/**
 * An intermediate car's sides, from the end without the grille: the second car's (5070) with a door at
 * each end and nine windows, the dining car's (5033) with one door.
 */
const PLAIN = { doors: [[0.25, 1.25], [23.95, 24.95]] as Pt[], windows: Array.from({ length: 9 }, (_, i): Pt => [r4(2.68 + 1.96 * i), r4(4.1 + 1.96 * i)]), displays: [3.05, 18.75], louvres: [6.1, 7.35, 9, 10.2, 10.95, 12, 13.05, 14.05, 14.8, 18.7], hatch: 16.3, slot: 17.1 };
const DINING = { doors: [[0.25, 1.25]] as Pt[], windows: [[4.2, 5.6], [6.12, 7.53], [8.07, 9.48], [10.02, 11.43], [11.98, 13.39], [13.94, 15.36], [15.93, 16.61], [18.08, 19.54], [20.17, 21.6], [23.75, 24.45]] as Pt[], displays: [4.5], louvres: [6.05, 7.05, 7.8, 9.05, 10.65, 13.95, 14.75, 18.65], hatch: 16.4, slot: 17.35 };
export type MidKind = "plain" | "dining";
const midOf = (k: MidKind): typeof PLAIN => (k === "plain" ? PLAIN : DINING);
const turn = ([a, b]: Pt, turned: boolean): Pt => (turned ? [r4(MID_BODY - b), r4(MID_BODY - a)] : [a, b]);
export function midLayout(kind: MidKind, turned: boolean): SeriesLayout {
  const c = midOf(kind), doors = c.doors.map((p): [number, number, number] => { const [a, b] = turn(p, turned); return [a, b, a < MID_BODY / 2 ? 1 : -1]; });
  const windows = c.windows.map((p): [number, number] => { const [a, b] = turn(p, turned); return [a, b]; });
  return { doors: doors.sort((p, q) => p[0] - q[0]), windows: windows.sort((p, q) => p[0] - q[0]) } as SeriesLayout;
}
/** The pantograph's centre from the end without the grille: its fairing stands against that end. */
export const PANTOGRAPH = 3.35;

// ---------------------------------------------------------------------------
// paint on the sides

const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
const SKIRT_COLS: readonly number[] = [0, 0.25, 0.5, 0.8, 1.1, 1.4, 1.7, 2];
const flat = (v: number, d: number): Vec3 => { const p = skirtAt(v, JOIN); return [d, p[1], p[2]]; };
/** The skirts' section [y, half width] from the edge to the groove, then the body over it, then the roof's facets. */
const SKIRT: readonly Pt[] = SKIRT_COLS.map((v): Pt => { const p = flat(v, 0); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; }).reverse();
const SIDE: readonly Pt[] = [...SKIRT, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const a = SIDE[i]!, b = SIDE[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    if (y1 - y0 < 0.004) continue;
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const [ny, nz] = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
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
/** The roof's height z out from the middle. */
const roofY = (z: number): number => BODY.S + (BODY.C - BODY.S) * Math.max(0, 1 - (z / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);

// ---------------------------------------------------------------------------
// skirts

/** The opening round a bogie [v, d from its centre]: a long slant toward the car's middle, a short steep one toward its end. */
const CUT: readonly Pt[] = [[2.08, -2.2], [1.62, -2.12], [1.3, -1.98], [1.1, -1.78], [1.02, -1.5], [1, 1.72], [1.06, 1.88], [1.2, 1.98], [1.6, 2.02], [2.08, 2.04]];
const BAY: Pt = [-2.24, 2.08];

function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[], front: boolean): void {
  m.scope("skirts", () => {
    const bays = trucks.map((c) => {
      const e = c < length / 2 ? 1 : -1, at = CUT.map(([v, d]): Pt => [v, c + e * d]);
      return { cut: e > 0 ? at : [...at].reverse(), d: (e > 0 ? [c + BAY[0], c + BAY[1]] : [c - BAY[1], c - BAY[0]]) as Pt };
    });
    const rows = [0, ...bays.flatMap((b) => b.d), length].sort((a, b) => a - b);
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "white", bays.map((b): Field => ({ mat: HOLE, outline: b.cut }))), () => 0.66);
    for (const b of bays) drawBay(m, X, flat, rows, b.cut, b.d);
    let from = 0;
    for (const [a, b] of [...bays.map((q) => q.d), [length, length] as Pt]) { if (a > from) drawFloor(m, X, flat, [from, a]); from = b; }
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let i = 0; i + 1 < SKIRT_COLS.length; i++) {
      const a = flat(SKIRT_COLS[i]!, d), b = flat(SKIRT_COLS[i + 1]!, d), on = (p: Vec3, s: number): Vec3 => [X(d > 0 ? d - 0.004 : 0.004), Math.min(p[1], BODY.B), s * p[2]];
      if (d > 0 || front) m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}

/** What the skirts carry, its places from the end without the grille: brown louvres, the panels' joints and latches, a square hatch and a slot, the groove over them. */
function skirtMarks(m: MeshBuilder, X: At, s: number, k: { from: number; to: number; length: number; louvres: readonly number[]; hatch: number; slot: number }): void {
  paint(m, X, s, "hatchSeam", rect(0, k.length, BODY.A - 0.018, BODY.A - 0.004), 0.005);
  const W = 0.66, n = Math.round((k.to - k.from) / 1.35), w = (k.to - k.from) / n;
  for (let i = 0; i <= n; i++) {
    const d = k.from + i * w;
    if (!k.louvres.some((a) => d > a - 0.03 && d < a + W + 0.03)) paint(m, X, s, "seam", rect(d - 0.006, d + 0.006, 0.31, BODY.A - 0.02));
    if (i < n) for (const q of [0.2, 0.5, 0.8]) paint(m, X, s, "hatchSeam", rect(d + q * w - 0.014, d + q * w + 0.014, 0.905, 0.932), 0.006);
  }
  for (const a of k.louvres) {
    paint(m, X, s, "louvre", rect(a, a + W, 0.375, 0.74), 0.005);
    for (let i = 0; i < 9; i++) paint(m, X, s, "louvreRib", rect(a + 0.05 + i * 0.066, a + 0.068 + i * 0.066, 0.385, 0.73), 0.009);
  }
  paint(m, X, s, "louvreDark", rect(k.hatch, k.hatch + 0.23, 0.66, 0.77), 0.005);
  paint(m, X, s, "louvreDark", rect(k.slot, k.slot + 0.13, 0.6, 0.78), 0.005);
}

// ---------------------------------------------------------------------------
// the sides' lettering and small windows

const strokeQuad = (p: Pt, q: Pt, t: number): Pt[] => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
  return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
};
/** The three brushed characters of the name, strokes in a unit square [reading right, up]. */
const NAME: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.36, 1], [0.14, 0.78]], [[0.3, 0.88], [0.82, 0.92]], [[0.3, 0.78], [0.3, 0.46]], [[0.3, 0.76], [0.72, 0.78], [0.72, 0.46]], [[0.32, 0.62], [0.7, 0.63]], [[0.32, 0.47], [0.7, 0.48]], [[0.42, 0.44], [0.12, 0.2]], [[0.36, 0.34], [0.74, 0.36], [0.45, 0.12], [0.1, 0]], [[0.38, 0.27], [0.62, 0.1], [0.96, 0]]],
  [[[0.2, 0.86], [0.32, 0.66]], [[0.48, 0.94], [0.54, 0.7]], [[0.86, 0.95], [0.64, 0.62]], [[0.04, 0.5], [0.98, 0.54]], [[0.36, 0.36], [0.12, 0.06]], [[0.62, 0.36], [0.9, 0.06]]],
  [[[0.32, 0.96], [0.32, 0.7]], [[0.32, 0.95], [0.72, 0.96], [0.7, 0.7]], [[0.33, 0.71], [0.7, 0.72]], [[0.08, 0.54], [0.96, 0.57]], [[0.42, 0.54], [0.36, 0.36], [0.74, 0.37], [0.7, 0.1], [0.56, 0], [0.42, 0.06]]],
];
function name(m: MeshBuilder, X: At, s: number, run: boolean): void {
  const d0 = 17.6 - JOIN, d1 = 19.6 - JOIN, y0 = 3.06, h = 0.4, w = 0.4, pitch = 0.8;
  m.scope("name", () => NAME.forEach((strokes, i) => {
    const at = run ? d0 + i * pitch : d1 - w - i * pitch;
    for (const line of strokes) for (let k = 0; k + 1 < line.length; k++) paint(m, X, s, "nameInk", strokeQuad(line[k]!, line[k + 1]!, 0.036).map(([u, v]): Pt => [run ? at + u * w : at + w - u * w, y0 + v * h]), 0.005);
  }));
}
/** China Railway's white CR in the band by the car's inner end: slanting letters, the C open below into the R. */
const CR: ReadonlyArray<readonly Pt[]> = [
  [[0.27, 0.36], [0.66, 0.36], [0.63, 0.285], [0.3, 0.285]], [[0.27, 0.36], [0.3, 0.285], [0.17, 0.17], [0.06, 0.17]], [[0.06, 0.17], [0.17, 0.17], [0.135, 0.075], [0, 0.03]], [[0, 0.03], [0.135, 0.075], [0.5, 0.075], [0.47, 0], [0.03, 0]],
  [[0.71, 0.36], [0.83, 0.36], [0.68, 0], [0.56, 0]], [[0.83, 0.36], [1.19, 0.36], [1.14, 0.285], [0.8, 0.285]], [[1.19, 0.36], [1.27, 0.3], [1.15, 0.25], [1.14, 0.285]], [[1.27, 0.3], [1.22, 0.19], [1.12, 0.21], [1.15, 0.25]], [[1.22, 0.19], [1.13, 0.13], [0.735, 0.13], [0.765, 0.2], [1.12, 0.21]], [[0.93, 0.13], [1.06, 0.13], [1.24, 0], [1.08, 0]],
];
function mark(m: MeshBuilder, X: At, s: number, run: boolean): void {
  const d0 = 24.44 - JOIN, w = 1.37, k = w / 1.27;
  m.scope("CR mark", () => { for (const q of CR) paint(m, X, s, "white", q.map(([u, v]): Pt => [run ? d0 + u * k : d0 + w - u * k, 2.145 + v * 0.72]), 0.005); });
}
/** A small dark display over the band from d. */
const display = (m: MeshBuilder, X: At, s: number, d: number): void => {
  paint(m, X, s, "rubber", rect(d - 0.03, d + 0.73, 3.12, 3.38), 0.004);
  paint(m, X, s, "display", rect(d, d + 0.7, 3.15, 3.35), 0.008);
};
/** The pair of openings high on the shoulder near a car's grille end, in their pale frame. */
const vents = (m: MeshBuilder, X: At, s: number, d: number, e: number): void => {
  const at = (a: number, b: number): Pt => (e > 0 ? [d + a, d + b] : [d - b, d - a]);
  paint(m, X, s, "seam", rect(...at(-0.06, 0.94), 3.555, 3.8), 0.004);
  paint(m, X, s, "white", rect(...at(-0.045, 0.925), 3.57, 3.785), 0.007);
  paint(m, X, s, "louvreDark", rect(...at(0, 0.2), 3.59, 3.765), 0.011);
  paint(m, X, s, "louvreDark", rect(...at(0.3, 0.88), 3.59, 3.765), 0.011);
};

// ---------------------------------------------------------------------------
// roof

const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
/** A plate on the roof from d0 to d1 and z0 to z1, `lift` over it, on each roof facet it crosses. */
function onRoof(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, z0: number, z1: number, lift: number, rim = 0): void {
  const e = Math.sign(X(0) - X(1));
  const zs = [z0, ...[0.3, 0.5, 0.65, 0.8, 0.95, 1.1].flatMap((z) => [-z, z]).filter((z) => z > z0 + 0.01 && z < z1 - 0.01), z1].sort((a, b) => a - b);
  for (let i = 0; i + 1 < zs.length; i++) {
    const a = zs[i]!, b = zs[i + 1]!, y = (z: number): number => roofY(Math.abs(z)) + lift;
    m.facets(mat, [[X(d0), y(a), a], [X(d1), y(a), a], [X(d1), y(b), b], [X(d0), y(a), a], [X(d1), y(b), b], [X(d0), y(b), b]], [0, 1, 0]);
  }
  // a plate standing off the roof: its rim goes down into it
  if (rim) for (const [z, s] of [[z0, -1], [z1, 1]] as const) {
    const y = roofY(Math.abs(z)) + lift;
    m.facets(mat, [[X(d0), y, z], [X(d1), y, z], [X(d1), y - rim, z], [X(d0), y, z], [X(d1), y - rim, z], [X(d0), y - rim, z]], [0, 0, s]);
  }
  if (rim) for (const [d, w] of [[d0, 1], [d1, -1]] as const) for (let i = 0; i + 1 < zs.length; i++) {
    const a = zs[i]!, b = zs[i + 1]!, y = (z: number): number => roofY(Math.abs(z)) + lift;
    m.facets(mat, [[X(d), y(a), a], [X(d), y(b), b], [X(d), y(b) - rim, b], [X(d), y(a), a], [X(d), y(b) - rim, b], [X(d), y(a) - rim, a]], [w * e, 0, 0]);
  }
}
/** Aerials on the crown, each a shark's fin, its blunt back away from the car's front. */
function fins(m: MeshBuilder, X: At, aerials: readonly number[]): void {
  m.scope("aerials", () => {
    for (const d of aerials) {
      const b = BODY.C - 0.01, e = Math.sign(X(0) - X(1)), x = X(d), t = BODY.C + 0.17;
      block(m, "roofG", ...span(X(d - 0.2), X(d + 0.2)), b, BODY.C + 0.025, -0.1, 0.1);
      for (const s of [1, -1]) m.facets("aerial", [[x + e * 0.17, b + 0.02, s * 0.035], [x - e * 0.13, b + 0.02, s * 0.035], [x - e * 0.1, t, 0]], [0, 0.1, s]);
      m.facets("aerial", [[x - e * 0.13, b + 0.02, 0.035], [x - e * 0.13, b + 0.02, -0.035], [x - e * 0.1, t, 0]], [-e, 0, 0]);
    }
  });
}
/** The two black duct strips along the crown, ribbed, 0.4 m wide each, with the aerials between them. */
function strips(m: MeshBuilder, X: At, d0: number, d1: number, aerials: readonly number[]): void {
  m.scope("duct strips", () => {
    for (const s of [1, -1]) {
      const [z0, z1] = span(s * 0.16, s * 0.56), y = (z: number): number => roofY(Math.abs(z));
      block(m, "ductBlack", ...span(X(d0), X(d1)), y(0.56) - 0.02, BODY.C + 0.028, z0, z1);
      for (const z of [0.29, 0.43]) onRoof(m, X, "ductRib", d0 + 0.02, d1 - 0.02, s * z - 0.02, s * z + 0.02, BODY.C + 0.034 - y(z));
    }
  });
  fins(m, X, aerials);
}
/** The air-conditioning's flat plate over a car's end, from d0 (toward the car's middle) to d1: black intakes, the brown fan grille between ribbed ones. */
function grille(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(d1 - d0), L = Math.abs(d1 - d0), at = (a: number): number => d0 + e * a;
  m.scope("air conditioning", () => {
    onRoof(m, X, "seam", ...span(at(0), at(L)), -1, 1, 0.012, 0.05);
    onRoof(m, X, "roofG", ...span(at(0.03), at(L - 0.03)), -0.97, 0.97, 0.022, 0.02);
    for (const s of [1, -1]) onRoof(m, X, "ductBlack", ...span(at(0.16), at(0.68)), ...span(s * 0.42, s * 0.88), 0.03);
    onRoof(m, X, "fanBrown", ...span(at(0.95), at(L - 0.4)), -0.33, 0.33, 0.03);
    for (const s of [1, -1]) {
      onRoof(m, X, "seam", ...span(at(0.95), at(L - 0.4)), ...span(s * 0.38, s * 0.9), 0.03);
      for (let i = 0; i < 7; i++) onRoof(m, X, "roofG", ...span(at(1.02 + (i * (L - 1.5)) / 7), at(1.09 + (i * (L - 1.5)) / 7)), ...span(s * 0.4, s * 0.88), 0.038);
    }
    onRoof(m, X, "roofG", ...span(at(0.97), at(L - 0.42)), -0.02, 0.02, 0.038);
  });
}
/** The pantograph car's fairing: a pale tray with a low curved wall round its sides, open toward the car's end; the gear beside the arm. */
function fairing(m: MeshBuilder, X: At): void {
  const C = PANTOGRAPH, e = Math.sign(X(0) - X(1));
  // the wall's plan [d, half width], its top by d
  const WALL: ReadonlyArray<readonly [number, number, number]> = [[1.35, 1.12, 0.03], [1.75, 1.13, 0.2], [2.3, 1.12, 0.31], [3, 1.11, 0.33], [3.8, 1.1, 0.33], [4.45, 1.04, 0.3], [4.95, 0.9, 0.2], [5.25, 0.68, 0.05]];
  m.scope("pantograph fairing", () => {
    onRoof(m, X, "roofG", 1.2, 5.3, -1, 1, 0.012, 0.05);
    for (const s of [1, -1]) for (let i = 0; i + 1 < WALL.length; i++) {
      const a = WALL[i]!, b = WALL[i + 1]!, T = 0.05;
      const p = (w: readonly [number, number, number], z: number, y: number): Vec3 => [X(w[0]), y, s * z], foot = (w: readonly [number, number, number]): number => roofY(w[1] + T) - 0.02, top = (w: readonly [number, number, number]): number => roofY(w[1]) + w[2];
      m.facets("white", [p(a, a[1] + T, foot(a)), p(b, b[1] + T, foot(b)), p(b, b[1], top(b)), p(a, a[1] + T, foot(a)), p(b, b[1], top(b)), p(a, a[1], top(a))], [e * (b[1] - a[1]) * 2, 0.3, s]);
      m.facets("white", [p(a, a[1] - T, foot(a)), p(b, b[1] - T, foot(b)), p(b, b[1], top(b)), p(a, a[1] - T, foot(a)), p(b, b[1], top(b)), p(a, a[1], top(a))], [0, 0.3, -s]);
    }
    // the camera's dark pane at the wall's end
    for (const s of [1, -1]) block(m, "ductBlack", ...span(X(1.5), X(1.78)), BODY.C - 0.25, BODY.C - 0.02, ...span(s * 0.86, s * 1.02));
  });
  m.scope("gear", () => {
    const Y = BODY.C + 0.01, post = (d: number, z: number, h: number): void => {
      m.rod("insulator", [X(d), Y - 0.06, z], [X(d), Y + h, z], 0.045, 6);
      for (let k = 0; k < 4; k++) m.rod("insulator", [X(d), Y + 0.02 + (k * (h - 0.05)) / 4, z], [X(d), Y + 0.05 + (k * (h - 0.05)) / 4, z], 0.08, 8);
    };
    post(C - 1.35, 0.55, 0.3);
    post(C - 1.35, -0.55, 0.3);
    post(C + 1.3, 0.6, 0.26);
    m.rod("wiperArm", [X(C - 1.35), Y + 0.31, 0.55], [X(C - 1.35), Y + 0.31, -0.55], 0.025, 5);
    m.rod("wiperArm", [X(C - 1.35), Y + 0.31, 0.55], [X(C + 1.3), Y + 0.27, 0.6], 0.022, 5);
    // the breaker lying across, the cable over the joint
    m.rod("ductBlack", [X(1.3), Y + 0.13, -0.5], [X(1.3), Y + 0.13, 0.35], 0.085, 8);
    m.rod("wiperArm", [X(C - 1.35), Y + 0.3, -0.55], [X(1.3), Y + 0.15, -0.45], 0.022, 5);
    m.rod("wiperArm", [X(1.3), Y + 0.13, 0.35], [X(0.15), Y + 0.06, 0.3], 0.035, 6);
  });
}

/** The doors' gutter, the leaf's top over the shoulder and the oval's upper half on it. */
function doorTops(m: MeshBuilder, X: At, s: number, spans: readonly Pt[]): void {
  m.scope("door tops", () => {
    for (const [a, b] of spans) {
      paint(m, X, s, "seam", rect(a - 0.1, b + 0.1, 3.555, 3.585), 0.02);
      for (const r of [rect(a, a + 0.028, DOOR[1], DOOR_TOP), rect(b - 0.028, b, DOOR[1], DOOR_TOP), rect(a + 0.028, b - 0.028, DOOR_TOP - 0.035, DOOR_TOP)]) paint(m, X, s, "rubber", r, 0.006);
      paint(m, X, s, "glass", oval(CLIP, Math.PI - CLIP, 8).map(([d, y]): Pt => [a + d, y + 0.001]), 0.006);
    }
  });
}

export interface MidCar { kind: MidKind; turned: boolean; pantograph: boolean }
/** Everything the bodies carry besides the kit's own; an intermediate car's `mid` says which of them it is and how it stands. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number; trucks: readonly number[] }, mid: MidCar = { kind: "plain", turned: true, pantograph: true }): void {
  const L = car.length, turned = !car.end && mid.turned, X: At = turned ? (d) => X0(L - d) : X0;
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((a, b) => a - b);
  const c = midOf(mid.kind);
  skirts(m, X, L, trucks, !car.end);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => skirtMarks(m, X, s, car.end
      ? { from: 0.55, to: r4(21.1 - JOIN), length: L, louvres: [12.75, 15.65, 16.65, 20.35].map((d) => r4(d - JOIN)), hatch: r4(18.45 - JOIN), slot: r4(14.9 - JOIN) }
      : { from: 6.05, to: 19.45, length: L, louvres: c.louvres, hatch: c.hatch, slot: c.slot }));
    doorTops(m, X, s, car.end ? [END_DOOR] : c.doors);
    m.scope("displays", () => {
      for (const d of car.end ? [r4(16.35 - JOIN)] : c.displays) display(m, X, s, d);
      vents(m, X, s, car.end ? r4(23.78 - JOIN) : 21.2, 1);
    });
    if (!car.end) return;
    const run = s * Math.sign(X(0) - X(1)) < 0;
    name(m, X, s, run);
    mark(m, X, s, run);
  });
  m.scope("roof", () => {
    if (car.end) {
      // the small plate ahead of the strips, the aerials
      grille(m, X, 24.35 - JOIN, 26.9 - JOIN);
      strips(m, X, 13.3 - JOIN, 24.1 - JOIN, [15.1, 17.4, 19.4, 21.8].map((d) => d - JOIN));
      onRoof(m, X, "seam", 11.3 - JOIN, 13.1 - JOIN, -0.72, 0.72, 0.01, 0.03);
      onRoof(m, X, "roofG", 11.34 - JOIN, 13.06 - JOIN, -0.68, 0.68, 0.018);
      for (const s of [1, -1]) onRoof(m, X, "ductBlack", 10.8 - JOIN, 11.15 - JOIN, ...span(s * 0.12, s * 0.68), 0.012);
      for (const s of [1, -1]) {
        onRoof(m, X, "seam", 12.2 - JOIN, 12.85 - JOIN, ...span(s * 0.14, s * 0.6), 0.023);
        onRoof(m, X, "white", 12.25 - JOIN, 12.8 - JOIN, ...span(s * 0.19, s * 0.55), 0.028);
      }
      fins(m, X, [10.62 - JOIN, 11.55 - JOIN]);
    } else {
      grille(m, X, 22.35, 24.9);
      strips(m, X, mid.pantograph ? 5.6 : 1.9, 22.1, [8.5]);
      if (mid.pantograph) fairing(m, X);
    }
  });
}
