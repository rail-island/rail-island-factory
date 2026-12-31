// The CR300BF's cars behind the nose (cnCr300bfNose.ts): the grey skirts with their bogie openings,
// louvres and panels, the tall doors, the displays, the lettering, the roof's twin duct strips, the
// air-conditioning plate over one end and the pantograph car's fairing. Places measured on 5038 (the
// end car, side-on at Jiaozuo and from above), 5020 (the roof) and the whole train of 4 June 2021 from
// above (the second, third and fourth cars) with the cameras fitted to them (docs/models/china-units-2.md):
// body d runs from the coach body's front end, the end car's JOIN behind its tip, an intermediate
// car's 0.25 m behind its coupling plane.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { block } from "./vehicleParts.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { BODY, JOIN, skirtAt } from "./cnCr300bfHull.ts";

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
const tip = (a: number, b: number): Pt => [r4(a - JOIN), r4(b - JOIN)];
/** An intermediate car's body over its ends. */
export const MID_BODY = 25.7 - 0.5;
/** The doors: sill, the leaf's head under the shoulder, its kit pane inside the tall oval (DOOR_OVAL); the leaf's top over the shoulder, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [1.2, 2.94, 2.34, 2.76];
export const DOOR_W = 1.02;
const DOOR_TOP = 3.35;
/** The oval window high in the leaf, half in the dark band and half over it: 0.53 m by 0.82 m. */
const OVAL = { d: 0.51, y: 2.63, rd: 0.255, ry: 0.41 } as const;
const oval = (from: number, to: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = from + ((to - from) * i) / n; return [OVAL.d + OVAL.rd * Math.cos(a), OVAL.y + OVAL.ry * Math.sin(a)]; });
const CLIP = Math.asin((DOOR[1] - 0.005 - OVAL.y) / OVAL.ry);
export const DOOR_OVAL: readonly LeafShape[] = [true, false].map((inner) => ({ mat: "glass", inner, pts: oval(Math.PI - CLIP, 2 * Math.PI + CLIP, 20) }));
export const END_DOOR: Pt = tip(8.72, 9.74);
/** The end car's saloon behind its door: six windows 1.966 m apart and a narrow one ahead of the CR mark. */
export const END_WINDOWS: readonly Pt[] = [...Array.from({ length: 6 }, (_, i): Pt => tip(10.66 + 1.966 * i, 12.03 + 1.966 * i)), tip(22.44, 23.03)];

/**
 * An intermediate car's sides, from its air-conditioned end: a door at each end and nine windows, or
 * the dining car's one door at the far end, its narrow windows and blank stretch (what the train's
 * photograph cuts off, from its sixth window back, follows the CR400BF's dining car).
 */
const PLAIN = { doors: [[0.34, 1.36], [23.8, 24.82]] as Pt[], windows: Array.from({ length: 9 }, (_, i): Pt => [r4(5.325 + 1.96 * i), r4(6.695 + 1.96 * i)]), displays: [5.65, 21.4], louvres: [6.35, 7.65, 8.45, 11.15, 12.05, 14.35, 15.25, 16.25, 17.45, 18.55], hatch: 9.6 };
const DINING = { doors: [[23.8, 24.82]] as Pt[], windows: [[0.62, 1.27], [8.7, 9.35], [10, 11.37], ...Array.from({ length: 5 }, (_, i): Pt => [r4(11.96 + 1.96 * i), r4(13.33 + 1.96 * i)])] as Pt[], displays: [21.4], louvres: [6.1, 10, 10.9, 12.05, 14.35, 15.25, 17.45], hatch: 9.2 };
export type MidKind = "plain" | "dining";
const midOf = (k: MidKind): typeof PLAIN => (k === "plain" ? PLAIN : DINING);
const turn = (p: Pt, turned: boolean): Pt => (turned ? [r4(MID_BODY - p[1]), r4(MID_BODY - p[0])] : p);
export function midLayout(kind: MidKind, turned: boolean): SeriesLayout {
  const c = midOf(kind), doors = c.doors.map((p): [number, number, number] => { const q = turn(p, turned); return [q[0], q[1], q[0] < MID_BODY / 2 ? 1 : -1]; });
  const windows = c.windows.map((p): [number, number] => { const q = turn(p, turned); return [q[0], q[1]]; });
  return { doors: doors.sort((p, q) => p[0] - q[0]), windows: windows.sort((p, q) => p[0] - q[0]) } as SeriesLayout;
}
/** The pantograph's centre from the air-conditioned end: its fairing stands against the other one. */
export const PANTOGRAPH = MID_BODY - 3.35;

// ---------------------------------------------------------------------------
// paint on the sides

const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
const SKIRT_COLS: readonly number[] = [0, 0.4, 0.8, 1.2, 1.6, 2];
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
const CUT: readonly Pt[] = [[2.08, -2.36], [1.6, -2.28], [1.3, -2.12], [1.02, -1.9], [0.82, -1.62], [0.78, -1.4], [0.78, 1.55], [0.84, 1.72], [1.0, 1.86], [1.6, 2.0], [2.08, 2.05]];
const BAY: Pt = [-2.4, 2.1];

function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[], front: boolean): void {
  m.scope("skirts", () => {
    const bays = trucks.map((c) => {
      const e = c < length / 2 ? 1 : -1, at = CUT.map(([v, d]): Pt => [v, c + e * d]);
      return { cut: e > 0 ? at : [...at].reverse(), d: (e > 0 ? [c + BAY[0], c + BAY[1]] : [c - BAY[1], c - BAY[0]]) as Pt };
    });
    const rows = [0, ...bays.flatMap((b) => b.d), length].sort((a, b) => a - b);
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "skirtG", bays.map((b): Field => ({ mat: HOLE, outline: b.cut }))), () => 0.66);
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

/** What the skirts carry: the pale line along their top, the panels' joints and latches, the brown louvres in their slanting frames, a square hatch. */
function skirtMarks(m: MeshBuilder, X: At, s: number, k: { from: number; to: number; length: number; louvres: readonly number[]; hatch: number }): void {
  paint(m, X, s, "skirtPale", rect(0, k.length, 0.934, 0.956), 0.005);
  const W = 0.66, n = Math.round((k.to - k.from) / 1.8), w = (k.to - k.from) / n;
  for (let i = 0; i <= n; i++) {
    const d = k.from + i * w;
    if (!k.louvres.some((a) => d > a - 0.12 && d < a + W + 0.12)) paint(m, X, s, "skirtSeam", rect(d - 0.006, d + 0.006, 0.31, 0.93));
    if (i < n) for (const q of [0.25, 0.75]) paint(m, X, s, "hatchSeam", rect(d + q * w - 0.014, d + q * w + 0.014, 0.83, 0.857), 0.006);
  }
  // a louvre slants with the panels, its foot toward the end car's nose
  const lean = (d: number, y: number): Pt => [d - (0.7 - y) * 0.22, y];
  for (const a of k.louvres) {
    const at = (d0: number, d1: number, y0: number, y1: number): Pt[] => [lean(a + d0, y0), lean(a + d1, y0), lean(a + d1, y1), lean(a + d0, y1)];
    paint(m, X, s, "louvre", at(0, W, 0.4, 0.7), 0.005);
    for (let i = 0; i < 8; i++) paint(m, X, s, "louvreRib", at(0.05 + i * 0.075, 0.07 + i * 0.075, 0.41, 0.69), 0.009);
  }
  paint(m, X, s, "louvreDark", rect(k.hatch, k.hatch + 0.17, 0.62, 0.75), 0.005);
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
  const d0 = 16.3 - JOIN, d1 = 18.73 - JOIN, y0 = 2.95, h = 0.4, w = 0.42, pitch = 1.0;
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
  const d0 = 24.4 - JOIN, w = 1.36, k = w / 1.27;
  m.scope("CR mark", () => { for (const q of CR) paint(m, X, s, "markWhite", q.map(([u, v]): Pt => [run ? d0 + u * k : d0 + w - u * k, 2.05 + v * 0.7]), 0.005); });
}
/** A small dark display over the band from d. */
const display = (m: MeshBuilder, X: At, s: number, d: number): void => {
  paint(m, X, s, "rubber", rect(d - 0.03, d + 0.73, 3.0, 3.26), 0.004);
  paint(m, X, s, "display", rect(d, d + 0.7, 3.03, 3.23), 0.008);
};
/** The slatted opening high on the shoulder near a car's air-conditioned end, in its pale frame. */
const vent = (m: MeshBuilder, X: At, s: number, d: number): void => {
  paint(m, X, s, "seam", rect(d - 0.1, d + 0.75, 3.47, 3.79), 0.004);
  paint(m, X, s, "roofG", rect(d - 0.085, d + 0.735, 3.485, 3.775), 0.007);
  paint(m, X, s, "louvreDark", rect(d, d + 0.65, 3.52, 3.74), 0.011);
  for (let i = 0; i < 4; i++) paint(m, X, s, "seam", rect(d, d + 0.65, 3.55 + i * 0.05, 3.566 + i * 0.05), 0.015);
};
/** The small lettering low on a car near its ends. */
const smallPrint = (m: MeshBuilder, X: At, s: number, d: number): void => {
  for (const [a, b] of [[0, 0.32], [0.42, 0.92]] as const) paint(m, X, s, "print", rect(d + a, d + b, 1.36, 1.42), 0.004);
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
      const zs = span(s * 0.17, s * 0.55), y = (z: number): number => roofY(Math.abs(z)), xs = span(X(d0), X(d1));
      block(m, "ductBlack", xs[0], xs[1], y(0.55) - 0.02, BODY.C + 0.028, zs[0], zs[1]);
      for (const z of [0.29, 0.43]) onRoof(m, X, "ductRib", d0 + 0.02, d1 - 0.02, s * z - 0.02, s * z + 0.02, BODY.C + 0.034 - y(z));
    }
  });
  fins(m, X, aerials);
}
/** The air-conditioning's flat plate over a car's end, from d0 (toward the car's middle) to d1: grey fields, two ribbed intakes, the bolted edges. */
function acPlate(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(d1 - d0), L = Math.abs(d1 - d0), at = (a: number): number => d0 + e * a, put = (mat: string, a: number, b: number, z0: number, z1: number, lift: number, rim = 0): void => { const q = span(at(a), at(b)), z = span(z0, z1); onRoof(m, X, mat, q[0], q[1], z[0], z[1], lift, rim); };
  m.scope("air conditioning", () => {
    put("seam", 0, L, -1.18, 1.18, 0.012, 0.08);
    put("roofG", 0.03, L - 0.03, -1.15, 1.15, 0.022, 0.02);
    put("duct", 0.1, 0.62, -0.86, 0.86, 0.03);
    for (const s of [1, -1]) {
      put("ductBlack", 0.78, L - 0.62, s * 0.12, s * 0.82, 0.03);
      for (let i = 0; i < 9; i++) { const a = 0.84 + (i * (L - 1.5)) / 9; put("fanRib", a, a + 0.06, s * 0.14, s * 0.8, 0.038); }
      put("duct", L - 0.52, L - 0.1, s * 0.12, s * 0.82, 0.03);
      for (let i = 0; i < 7; i++) { const a = 0.2 + (i * (L - 0.45)) / 6; put("hatchSeam", a, a + 0.05, s * 1.04, s * 1.09, 0.03); }
    }
  });
}
/** The pantograph car's fairing: a pale tray with a low curved wall round its sides, open toward the car's end; the gear beside the arm. */
function fairing(m: MeshBuilder, X0: At): void {
  // drawn from the end it stands against
  const X: At = (d) => X0(MID_BODY - d), C = MID_BODY - PANTOGRAPH, e = Math.sign(X(0) - X(1));
  type Post = readonly [number, number, number];
  // the wall's plan [d, half width], its top by d
  const WALL: readonly Post[] = [[0.7, 1.14, 0.03], [1.2, 1.15, 0.19], [1.9, 1.15, 0.27], [3, 1.13, 0.3], [4.2, 1.11, 0.3], [5.1, 1.05, 0.27], [5.9, 0.92, 0.18], [6.5, 0.68, 0.05]];
  m.scope("pantograph fairing", () => {
    onRoof(m, X, "roofG", 0.6, 6.55, -1, 1, 0.012, 0.05);
    for (const s of [1, -1]) for (let i = 0; i + 1 < WALL.length; i++) {
      const a = WALL[i]!, b = WALL[i + 1]!, T = 0.05;
      const p = (w: Post, z: number, y: number): Vec3 => [X(w[0]), y, s * z], foot = (w: Post): number => roofY(w[1] + T) - 0.02, top = (w: Post): number => roofY(w[1]) + w[2];
      m.facets("body", [p(a, a[1] + T, foot(a)), p(b, b[1] + T, foot(b)), p(b, b[1], top(b)), p(a, a[1] + T, foot(a)), p(b, b[1], top(b)), p(a, a[1], top(a))], [e * (b[1] - a[1]) * 2, 0.3, s]);
      m.facets("body", [p(a, a[1] - T, foot(a)), p(b, b[1] - T, foot(b)), p(b, b[1], top(b)), p(a, a[1] - T, foot(a)), p(b, b[1], top(b)), p(a, a[1], top(a))], [0, 0.3, -s]);
    }
  });
  m.scope("gear", () => {
    const Y = BODY.C + 0.01, post = (d: number, z: number, h: number, mat: string): void => {
      m.rod(mat, [X(d), Y - 0.06, z], [X(d), Y + h, z], 0.045, 6);
      for (let k = 0; k < 4; k++) m.rod(mat, [X(d), Y + 0.02 + (k * (h - 0.05)) / 4, z], [X(d), Y + 0.05 + (k * (h - 0.05)) / 4, z], 0.08, 8);
    };
    post(C - 1.35, 0.55, 0.3, "insulator");
    post(C - 1.35, -0.55, 0.3, "insulator");
    post(C + 1.35, 0.6, 0.28, "insulatorRed");
    post(C + 1.35, -0.6, 0.28, "insulatorRed");
    m.rod("wiperArm", [X(C - 1.35), Y + 0.31, 0.55], [X(C - 1.35), Y + 0.31, -0.55], 0.025, 5);
    m.rod("wiperArm", [X(C - 1.35), Y + 0.31, 0.55], [X(C + 1.35), Y + 0.29, 0.6], 0.022, 5);
    m.rod("wiperArm", [X(C + 1.35), Y + 0.29, 0.6], [X(C + 1.35), Y + 0.29, -0.6], 0.022, 5);
    // the breaker lying along, the cable to the end
    m.rod("ductBlack", [X(1.0), Y + 0.13, -0.5], [X(1.0), Y + 0.13, 0.35], 0.085, 8);
    m.rod("wiperArm", [X(C - 1.35), Y + 0.3, -0.55], [X(1.0), Y + 0.15, -0.45], 0.022, 5);
    m.rod("wiperArm", [X(1.0), Y + 0.13, 0.35], [X(0.15), Y + 0.06, 0.3], 0.035, 6);
  });
}

/** The doors' gutter, the leaf's top over the shoulder and the oval's upper part on it. */
function doorTops(m: MeshBuilder, X: At, s: number, spans: readonly Pt[]): void {
  m.scope("door tops", () => {
    for (const [a, b] of spans) {
      paint(m, X, s, "seam", rect(a - 0.1, b + 0.1, 3.395, 3.425), 0.02);
      for (const r of [rect(a, a + 0.028, DOOR[1], DOOR_TOP), rect(b - 0.028, b, DOOR[1], DOOR_TOP), rect(a + 0.028, b - 0.028, DOOR_TOP - 0.035, DOOR_TOP)]) paint(m, X, s, "rubber", r, 0.006);
      paint(m, X, s, "glass", oval(CLIP, Math.PI - CLIP, 8).map((p): Pt => [a + p[0], p[1] + 0.001]), 0.006);
    }
  });
}

export interface MidCar { kind: MidKind; turned: boolean; pantograph: boolean }
/** Everything the bodies carry besides the kit's own; an intermediate car's `mid` says which of them it is and how it stands. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number; trucks: readonly number[] }, mid: MidCar = { kind: "plain", turned: false, pantograph: true }): void {
  const L = car.length, turned = !car.end && mid.turned, X: At = turned ? (d) => X0(L - d) : X0;
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((a, b) => a - b);
  const c = midOf(mid.kind), J = JOIN;
  skirts(m, X, L, trucks, !car.end);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => skirtMarks(m, X, s, car.end
      ? { from: r4(9.58 - J), to: r4(19.8 - J), length: L, louvres: [12.75, 13.58, 14.5, 15.33, 18.04, 18.87].map((d) => r4(d - J)), hatch: r4(9.85 - J) }
      : { from: 6.12, to: 19.6, length: L, louvres: c.louvres, hatch: c.hatch }));
    doorTops(m, X, s, car.end ? [END_DOOR] : c.doors);
    m.scope("displays", () => {
      for (const d of car.end ? [r4(10.6 - J)] : c.displays) display(m, X, s, d);
      vent(m, X, s, car.end ? r4(24.95 - J) : 3.45);
      for (const d of car.end ? [r4(21.9 - J)] : [2.9, 20.7]) smallPrint(m, X, s, d);
    });
    if (!car.end) return;
    const run = s * Math.sign(X(0) - X(1)) < 0;
    name(m, X, s, run);
    mark(m, X, s, run);
  });
  m.scope("roof", () => {
    if (car.end) {
      acPlate(m, X, 23.5 - J, 26.55 - J);
      strips(m, X, 9.75 - J, 23.35 - J, [10.55, 12.5, 14.5, 16.5, 18.6, 20.6].map((d) => d - J));
      // a square aerial behind the fins; the bolted plate ahead of the strips, over the cab's rear wall
      const box = span(X(22.1 - J), X(22.35 - J));
      block(m, "aerialPale", box[0], box[1], BODY.C - 0.01, BODY.C + 0.14, -0.1, 0.1);
      onRoof(m, X, "seam", 8.32 - J, 9.6 - J, -1.0, 1.0, 0.01, 0.07);
      onRoof(m, X, "roofG", 8.35 - J, 9.57 - J, -0.97, 0.97, 0.018, 0.05);
      for (const s of [1, -1]) {
        const z = span(s * 0.16, s * 0.8);
        onRoof(m, X, "ductBlack", 8.5 - J, 9.0 - J, z[0], z[1], 0.024);
        for (let i = 0; i < 4; i++) onRoof(m, X, "fanRib", 8.55 + i * 0.115 - J, 8.6 + i * 0.115 - J, z[0] + 0.02, z[1] - 0.02, 0.03);
      }
    } else {
      acPlate(m, X, 3.35, 0.3);
      strips(m, X, 3.5, mid.pantograph ? 18.4 : 23.6, [7]);
      if (mid.pantograph) fairing(m, X);
    }
  });
}
