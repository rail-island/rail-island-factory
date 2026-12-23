// The CRH380CL's cars behind the nose (cnCrh380clNose.ts): the rounded skirts with their bogie
// openings, louvres and hatches, the dark window field, the lettering, the roof's air conditioning
// and the pantograph car's domed fairing. Places measured with the cameras fitted to
// photo-crh380cl-5601, -5603 and -5618 (docs/models/china-units-2.md): body d runs from the coach
// body's front end, the end car's 9.85 m behind its tip, an intermediate car's 0.25 m behind its
// coupling plane. The end car is 0.7 m longer than the photographs' (its length is the catalog's):
// the saloon and what stands behind it take the difference.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import { block } from "./vehicleParts.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { BODY, drawBay, drawFloor, JOIN, skirtAt, SKIRT_COLS } from "./cnCrh380clNose.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** An intermediate car's body, and the end car's behind the join. */
export const MID_BODY = 24.775 - 0.5;
/** The doors: sill, the leaf's head at the shoulder, and its kit window, inside the tall oval pane (DOOR_OVAL); the leaf's top over the shoulder, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [1.2, 3.1, 2.1, 2.73];
const DOOR_TOP = 3.52;
/** The leaf's tall oval window, 0.5 m by 0.95 m, sliding with it (from the leaf's edge). */
export const DOOR_OVAL: LeafShape = { mat: "glass", inner: true, pts: Array.from({ length: 20 }, (_, i): Pt => { const a = (i / 20) * 2 * Math.PI, f = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.9; return [0.5825 + 0.255 * f(Math.cos(a)), 2.415 + 0.475 * f(Math.sin(a))]; }) };
export const END_DOOR: Pt = tip(10.27, 11.43);
export const MID_DOORS: readonly Pt[] = [[0.42, 1.585], [MID_BODY - 1.585, MID_BODY - 0.42]];
/** The dark window field and its panes; the end car's second is the destination display. */
export const PANE_Y: Pt = [2.03, 2.79];
const FIELD_Y: Pt = [1.955, 2.835];
const END_FIELD: Pt = tip(12.45, 23.25), MID_FIELD: Pt = [4.6, 21.75];
export const END_WINDOWS: readonly Pt[] = [tip(12.55, 13.4), tip(14.9, 16.5), tip(17.1, 18.7), tip(19.3, 20.9), tip(21.55, 23.1)];
export const MID_WINDOWS: readonly Pt[] = [[4.75, 5.5], [6.05, 7.45], [8.05, 9.5], [10.35, 11.85], [13.0, 14.5], [15.4, 16.85], [17.5, 18.95], [19.6, 21.45]];
const DISPLAY: Pt = tip(13.88, 14.33);
/** The blue band along the cars. */
export const BAND: Pt = [1.77, 1.866];
export const SIDE_FIELDS = {
  end: [{ mat: "darkField", pts: box(END_FIELD, FIELD_Y) }],
  middle: [{ mat: "darkField", pts: box(MID_FIELD, FIELD_Y) }],
};
/** The pantograph's centre on its car, behind the end toward the train's end. */
export const PANTOGRAPH = 20.7;

function box([d0, d1]: Pt, [y0, y1]: Pt): Pt[] { return [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]; }

// ---------------------------------------------------------------------------
// paint on the sides

const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The skirts' section [y, half width] from the edge to the ledge. */
const SKIRT: readonly Pt[] = SKIRT_COLS.map((v): Pt => { const p = skirtAt(v, JOIN); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; }).reverse();
/** The side by height: the skirt, the body over it, the roof's facets. */
const SIDE: readonly Pt[] = [...SKIRT, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];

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
    if (y1 - y0 < 0.004) continue;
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
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => box([d0, d1], [y0, y1]);
/** The roof's height z out from the middle. */
const roofY = (z: number): number => BODY.S + (BODY.C - BODY.S) * Math.max(0, 1 - (z / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);

// ---------------------------------------------------------------------------
// skirts

/** The opening round a bogie [v, d from its centre], the side toward the car's middle round, the side toward its end a long slant. */
const CUT: readonly Pt[] = [[2.06, -2.75], [1.75, -2.5], [1.45, -2.2], [1.25, -1.9], [1.15, -1.6], [1.15, 1.7], [1.2, 1.92], [1.35, 2.1], [1.6, 2.26], [2.06, 2.45]];
const BAY: Pt = [-2.77, 2.5];
const flat = (v: number, d: number): Vec3 => { const p = skirtAt(v, JOIN); return [d, p[1], p[2]]; };

function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[]): void {
  m.scope("skirts", () => {
    const bays = trucks.map((c) => {
      // the slant stands toward the nearer end
      const e = c < length / 2 ? 1 : -1, at = CUT.map(([v, d]): Pt => [v, c + e * d]);
      return { cut: e > 0 ? at : [...at].reverse(), d: (e > 0 ? [c + BAY[0], c + BAY[1]] : [c - BAY[1], c - BAY[0]]) as Pt };
    });
    const rows = [0, ...bays.flatMap((b) => b.d), length].sort((a, b) => a - b);
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "white", bays.map((b): Field => ({ mat: HOLE, outline: b.cut }))), () => 0.62);
    for (const b of bays) drawBay(m, X, flat, rows, b.cut, b.d);
    let from = 0;
    for (const [a, b] of [...bays.map((q) => q.d), [length, length] as Pt]) { if (a > from) drawFloor(m, X, flat, [from, a]); from = b; }
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let v = 0; v < 2; v += 0.5) {
      const a = flat(v, d), b = flat(v + 0.5, d), on = (p: Vec3, s: number): Vec3 => [X(d > 0 ? d - 0.004 : 0.004), Math.min(p[1], BODY.B), s * p[2]];
      if (d > 0 || length === MID_BODY) m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}

/** What the skirts carry: the flaps' joints, three ribbed louvres, slits, a square hatch, a dark panel, the ledge's line over them. */
function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, k: { louvres: readonly Pt[]; slits: number; hatch: number; strip?: number; from: number; to: number }): void {
  paint(m, X, s, "hatchSeam", rect(0, length, 0.986, 0.998), 0.005);
  const n = Math.round((k.to - k.from) / 1.12), w = (k.to - k.from) / n;
  for (let i = 0; i <= n; i++) {
    const d = k.from + i * w;
    if (![...k.louvres, ...(k.strip === undefined ? [] : [[k.strip, k.strip + 0.54] as Pt])].some(([a, b]) => d > a - 0.02 && d < b + 0.02)) paint(m, X, s, "seam", rect(d - 0.005, d + 0.005, 0.3, 0.984));
    if (i < n) for (const q of [0.3, 0.7]) paint(m, X, s, "hatchSeam", rect(d + q * w - 0.014, d + q * w + 0.014, 0.915, 0.94), 0.006);
  }
  // a joint over each bogie and near the car's end
  for (const [a, b] of k.louvres) {
    paint(m, X, s, "louvreDark", rect(a, b, 0.35, 0.75), 0.005);
    for (let i = 1; i < 6; i++) paint(m, X, s, "seam", rect(a, b, 0.35 + i * 0.0667 - 0.01, 0.35 + i * 0.0667 + 0.01), 0.009);
  }
  for (const q of [0, 0.3, 0.6]) paint(m, X, s, "louvreDark", rect(k.slits + q, k.slits + q + 0.15, 0.36, 0.56), 0.005);
  paint(m, X, s, "louvreDark", rect(k.hatch, k.hatch + 0.27, 0.69, 0.84), 0.005);
  if (k.strip !== undefined) paint(m, X, s, "panelDark", rect(k.strip, k.strip + 0.54, 0.33, 0.82), 0.006);
}

// ---------------------------------------------------------------------------
// the sides' lettering

/** The rail emblem before the name, a ring with a foot, and the characters: strokes in a unit square, [u, v] reading left to right. */
const strokeQuad = (p: Pt, q: Pt, t: number): Pt[] => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
  return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
};
const EMBLEM: readonly Pt[] = [[0.3, 0.3], [0.08, 0.5], [0.1, 0.8], [0.35, 1], [0.65, 1], [0.9, 0.8], [0.92, 0.5], [0.7, 0.3]];

function name(m: MeshBuilder, X: At, s: number, run: boolean): void {
  // the name reads away from the nose on the left side, toward it on the right; the emblem stands nearer the nose on both
  const d0 = 13.62 - JOIN, d1 = 15.75 - JOIN, y0 = 2.99, h = 0.37, w = 0.57, pitch = 0.78;
  const glyph = (lines: ReadonlyArray<readonly Pt[]>, at: number, mat: string, wide: number, t: number): void => {
    for (const line of lines) for (let i = 0; i + 1 < line.length; i++) paint(m, X, s, mat, strokeQuad(line[i]!, line[i + 1]!, t).map(([u, v]): Pt => [run ? at + u * wide : at + wide - u * wide, y0 + v * h]), 0.005);
  };
  m.scope("name", () => {
    HEXIE.forEach((lines, i) => glyph(lines, run ? d0 + i * pitch : d1 - w - i * pitch, "navy", w, 0.05));
    glyph([EMBLEM, [[0.5, 0.75], [0.5, 0.12]], [[0.2, 0.06], [0.8, 0.06]]], d0 - 0.65, "blue", 0.46, 0.06);
  });
}

/** The mark's bold letters as convex pieces, 0.57 m tall. */
const ringOf = (outer: readonly Pt[], inner: readonly Pt[]): Pt[][] => outer.slice(1).map((p, i): Pt[] => [outer[i]!, p, inner[i + 1]!, inner[i]!]);
const LETTERS: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  ringOf([[0.47, 0.4], [0.45, 0.49], [0.35, 0.57], [0.13, 0.57], [0, 0.44], [0, 0.13], [0.13, 0], [0.35, 0], [0.45, 0.08], [0.47, 0.17]], [[0.34, 0.4], [0.335, 0.43], [0.3, 0.46], [0.17, 0.46], [0.125, 0.41], [0.125, 0.16], [0.17, 0.11], [0.3, 0.11], [0.335, 0.14], [0.34, 0.17]]),
  [box([0, 0.125], [0, 0.57]), ...ringOf([[0.125, 0.57], [0.35, 0.57], [0.46, 0.48], [0.46, 0.34], [0.36, 0.25], [0.125, 0.25]], [[0.125, 0.47], [0.3, 0.47], [0.335, 0.44], [0.335, 0.385], [0.3, 0.35], [0.125, 0.35]]), [[0.19, 0.25], [0.33, 0.25], [0.48, 0], [0.335, 0]]],
  [box([0, 0.125], [0, 0.57]), box([0.345, 0.47], [0, 0.57]), box([0.125, 0.345], [0.235, 0.34])],
];
/** The CRH mark behind the saloon: its swoosh toward the nose, the letters behind it. */
function mark(m: MeshBuilder, X: At, s: number, run: boolean): void {
  m.scope("CRH mark", () => {
    const at = (d: number): number => d - JOIN;
    // the swoosh: three tapering blades fanning down from one head
    const blade = (pts: ReadonlyArray<readonly [number, number, number]>): void => {
      for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i]!, pts[i + 1]!]; paint(m, X, s, "blue", [[at(a[0]), a[1]], [at(b[0]), b[1]], [at(b[0] + b[2]), b[1]], [at(a[0] + a[2]), a[1]]], 0.005); }
    };
    blade([[23.93, 1.95, 0.04], [24.0, 2.2, 0.13], [24.13, 2.45, 0.19], [24.3, 2.62, 0.2], [24.46, 2.73, 0.12]]);
    blade([[24.15, 1.95, 0.04], [24.21, 2.15, 0.13], [24.36, 2.38, 0.17], [24.53, 2.55, 0.15]]);
    blade([[24.38, 2.0, 0.04], [24.43, 2.15, 0.11], [24.55, 2.3, 0.14], [24.66, 2.4, 0.14]]);
    blade([[24.7, 2.3, 0.12], [24.76, 2.43, 0.15], [24.72, 2.58, 0.16], [24.58, 2.7, 0.17]]);
    const d0 = 24.98, w = 1.67;
    LETTERS.forEach((pieces, k) => { for (const q of pieces) paint(m, X, s, "navy", q.map(([u, v]): Pt => [at(run ? d0 + k * 0.6 + u : d0 + w - k * 0.6 - u), 2.07 + v]), 0.005); });
  });
}

// ---------------------------------------------------------------------------
// roof

/** An air-conditioning unit from d0 (its round front) to d1: the sloped louvred rear part with its black grille, the raised plates on top. */
function airUnit(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(d1 - d0), L = Math.abs(d1 - d0), C = BODY.C;
  // [from the front, top, half width of the top, of its chamfer, of the foot]
  const S: ReadonlyArray<readonly [number, number, number, number, number]> = [[0, C - 0.02, 0.15, 0.25, 0.4], [0.5, C + 0.07, 0.3, 0.48, 0.68], [1.3, C + 0.17, 0.35, 0.6, 0.84], [2.4, C + 0.24, 0.37, 0.63, 0.88], [L - 1.9, C + 0.24, 0.37, 0.63, 0.88], [L - 0.5, C + 0.2, 0.36, 0.61, 0.88], [L, C - 0.03, 0.34, 0.58, 0.84]];
  const ring = (q: readonly [number, number, number, number, number]): Vec3[] => {
    const h = q[1] - C, foot = roofY(q[4]) - 0.03;
    return [[d0 + e * q[0], q[1], 0], [d0 + e * q[0], q[1] - 0.01, q[2]], [d0 + e * q[0], Math.max(roofY(q[3]) - 0.01, C + h * 0.62), q[3]], [d0 + e * q[0], foot, q[4]]];
  };
  const on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  m.scope("air unit", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < S.length; i++) {
        const a = ring(S[i]!), b = ring(S[i + 1]!);
        for (let k = 0; k < 3; k++) m.facets("roofG", [on(a[k]!, s), on(b[k]!, s), on(b[k + 1]!, s), on(a[k]!, s), on(b[k + 1]!, s), on(a[k + 1]!, s)], [0, k < 2 ? 1 : 0.4, s * k * 0.4]);
      }
      // the grille on the chamfer, the slots in the flank under it
      const g = (d: number, t: number, k: number, lift: number): Vec3 => { const a = ring([0, C + 0.23, 0.37, 0.63, 0.88]); const [p, q] = [a[k]!, a[k + 1]!]; return [X(d0 + e * d), p[1] + (q[1] - p[1]) * t + lift, s * (p[2] + (q[2] - p[2]) * t + lift)]; };
      const quad = (mat: string, da: number, db: number, k: number, ta: number, tb: number, lift: number): void => m.facets(mat, [g(da, ta, k, lift), g(db, ta, k, lift), g(db, tb, k, lift), g(da, ta, k, lift), g(db, tb, k, lift), g(da, tb, k, lift)], [0, 1, s]);
      quad("louvreDark", L - 1.85, L - 0.85, 1, 0.12, 0.9, 0.012);
      for (let i = 1; i < 4; i++) quad("seam", L - 1.85 + i * 0.25 - 0.012, L - 1.85 + i * 0.25 + 0.012, 1, 0.12, 0.9, 0.016);
      for (let i = 0; i < 6; i++) quad("louvreDark", L - 1.95 + i * 0.24, L - 1.9 + i * 0.24, 2, 0.3, 0.55, 0.012);
      block(m, "white", ...span(X(d0 + e * (L * 0.36)), X(d0 + e * (L - 2.0))), C + 0.22, C + 0.27, ...span(s * 0.08, s * 0.33));
      block(m, "white", ...span(X(d0 + e * (L - 1.7)), X(d0 + e * (L - 0.75))), C + 0.18, C + 0.255, ...span(s * 0.05, s * 0.3));
    }
  });
}
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

/** The pantograph car's fairing: a high smooth dome [d, top, edge, power of its section] running down into the flat tray the pantograph stands on. */
const DOME: ReadonlyArray<readonly [number, number, number, number]> = [
  [11.3, 3.87, 0.1, 2], [11.8, 3.98, 0.34, 2], [12.6, 4.12, 0.56, 2], [13.6, 4.26, 0.72, 2.1], [14.8, 4.36, 0.84, 2.2], [16.0, 4.39, 0.95, 2.3], [17.0, 4.35, 1.02, 2.5], [17.9, 4.25, 1.05, 2.8], [18.7, 4.1, 1.05, 3.6], [19.3, 3.99, 1.05, 6], [20.0, 3.96, 1.05, 9], [22.4, 3.96, 1.05, 9], [23.4, 3.96, 1.05, 9], [23.9, 3.8, 1.05, 5],
];
function dome(m: MeshBuilder, X: At): void {
  const at = (u: number, d: number): Vec3 => {
    const i = DOME.findIndex((q) => Math.abs(q[0] - d) < 1e-6), [, top, w, n] = DOME[i]!;
    const a = u * (Math.PI / 2), foot = roofY(w) - 0.015, p = 2 / n;
    return [d, foot + (top - foot) * Math.max(0, Math.cos(a)) ** p, w * Math.sin(a) ** p];
  };
  m.scope("dome", () => {
    putSkin(m, X, cutSkin({ rows: DOME.map((q) => q[0]), cols: () => [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1], at }, "white", []), () => 3.2);
    // the tray's back
    const back = [0, 0.34, 0.5, 0.66, 1].map((u) => at(u, 23.9)), e = Math.sign(X(0) - X(1));
    for (let i = 0; i + 1 < back.length; i++) { const [a, b] = [back[i]!, back[i + 1]!]; m.facets("white", [[X(23.9), a[1], a[2]], [X(23.9), a[1], -a[2]], [X(23.9), b[1], -b[2]], [X(23.9), a[1], a[2]], [X(23.9), b[1], -b[2]], [X(23.9), b[1], b[2]]], [-e, 0, 0]); }
    // the dark joint under its edge
    for (const s of [1, -1]) for (let i = 1; i + 2 < DOME.length; i++) {
      const p = [DOME[i]!, DOME[i + 1]!].map(([d, , w]): Vec3[] => [[X(d), roofY(w - 0.005) + 0.006, s * (w - 0.005)], [X(d), roofY(w + 0.022) + 0.006, s * (w + 0.022)]]);
      m.facets("hatchSeam", [p[0]![0]!, p[1]![0]!, p[1]![1]!, p[0]![0]!, p[1]![1]!, p[0]![1]!], [0, 1, s]);
    }
  });
}
/** Behind the arm: red insulators, the breaker's box, the camera's housing and the cable over the joint. */
function pantographGear(m: MeshBuilder, X: At): void {
  const T = 3.955, post = (d: number, z: number, h: number, r = 0.075): void => {
    m.rod("insulatorRed", [X(d), T, z], [X(d), T + h, z], r * 0.6, 6);
    for (let k = 0; k < 4; k++) m.rod("insulatorRed", [X(d), T + 0.05 + (k * (h - 0.08)) / 4, z], [X(d), T + 0.08 + (k * (h - 0.08)) / 4, z], r, 8);
  };
  m.scope("gear", () => {
    post(22.35, 0.5, 0.42);
    post(22.35, -0.5, 0.42);
    post(22.85, 0.35, 0.36);
    post(23.35, 0.5, 0.26);
    for (const [a, b] of [[[22.35, 0.4, 0.5], [22.85, 0.36, 0.35]], [[22.85, 0.36, 0.35], [23.35, 0.27, 0.5]], [[22.35, 0.42, 0.5], [22.35, 0.42, -0.5]], [[22.35, 0.41, 0.5], [21.4, 0.24, 0.42]]] as Array<[Vec3, Vec3]>) m.rod("wiperArm", [X(a[0]), T + a[1], a[2]], [X(b[0]), T + b[1], b[2]], 0.022, 5);
    // the housing with its window toward the pantograph
    block(m, "white", ...span(X(22.55), X(22.85)), T - 0.01, T + 0.36, -0.22, 0.12);
    const e = Math.sign(X(0) - X(1)), x = X(22.55) + e * 0.006;
    m.facets("louvreDark", [[x, T + 0.12, -0.17], [x, T + 0.12, 0.07], [x, T + 0.32, 0.07], [x, T + 0.12, -0.17], [x, T + 0.32, 0.07], [x, T + 0.32, -0.17]], [e, 0, 0]);
    // the high-voltage cable coming down to the car's end
    m.rod("insulatorRed", [X(23.3), T + 0.26, 0.05], [X(23.7), T + 0.06, 0.05], 0.06, 7);
    m.rod("wiperArm", [X(22.85), T + 0.36, 0.35], [X(23.3), T + 0.26, 0.05], 0.022, 5);
    m.rod("wiperArm", [X(23.7), T + 0.06, 0.05], [X(24.2), 3.9, 0.05], 0.035, 6);
  });
}
/** Aerials along the crown, and the small louvres over the shoulder at a car's ends. */
function roofSmalls(m: MeshBuilder, X: At, blades: readonly number[], vents: readonly number[]): void {
  m.scope("aerials", () => {
    for (const d of blades) {
      m.loft("wiperArm", ngon(6, 0.055, 0, X(d), 0), BODY.C - 0.02, ngon(6, 0.02, 0, X(d), 0), BODY.C + 0.085, true);
    }
  });
  m.scope("roof louvres", () => {
    for (const s of [1, -1]) for (const d of vents) {
      paint(m, X, s, "seam", rect(d - 0.05, d + 0.75, 3.5, 3.7), 0.006);
      paint(m, X, s, "louvreDark", rect(d, d + 0.7, 3.525, 3.675), 0.01);
    }
  });
}

/** Everything the bodies carry besides the kit's own; `turned` an intermediate car standing the other way round, `air` one without the pantograph's roof. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number; trucks: readonly number[] }, turned = false, air = false): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0;
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((a, b) => a - b);
  skirts(m, X, L, trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => skirtMarks(m, X, s, L, car.end
      ? { from: 1.0, to: 10.05, louvres: [tip(14.55, 15.45), tip(15.7, 16.6), tip(16.85, 17.75)], slits: 11.4 - JOIN, hatch: 12.1 - JOIN }
      : air ? { from: 6.45, to: MID_BODY - 6.45, louvres: [[7.4, 8.3], [8.6, 9.5], [9.8, 10.7]], slits: 12.4, hatch: 12.9 } : { from: 6.45, to: MID_BODY - 6.45, louvres: [], slits: 16.0, hatch: 16.4, strip: 14.4 }));
    m.scope("gutters", () => {
      for (const [a, b] of car.end ? [END_DOOR] : MID_DOORS) {
        paint(m, X, s, "seam", rect(a - 0.06, b + 0.06, 3.555, 3.59), 0.02);
        paint(m, X, s, "white", rect(a + 0.025, b - 0.025, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
        for (const r of [rect(a, a + 0.025, DOOR[1], DOOR_TOP), rect(b - 0.025, b, DOOR[1], DOOR_TOP), rect(a + 0.025, b - 0.025, DOOR_TOP - 0.03, DOOR_TOP)]) paint(m, X, s, "rubber", r, 0.006);
      }
    });
    if (!car.end) return;
    const run = s * Math.sign(X(0) - X(1)) < 0;
    // the display's narrow pane, two lines of orange text on it
    paint(m, X, s, "display", rect(DISPLAY[0], DISPLAY[1], PANE_Y[0], PANE_Y[1]), 0.008);
    for (const [a, y] of [[0.06, 2.5], [0.24, 2.5], [0.06, 2.4], [0.2, 2.4]] as const) paint(m, X, s, "displayText", rect(DISPLAY[0] + a, DISPLAY[0] + a + 0.12, y, y + 0.055), 0.012);
    name(m, X, s, run);
    mark(m, X, s, run);
  });
  m.scope("roof", () => {
    if (car.end) {
      airUnit(m, X, 19.6 - JOIN, 27.0 - JOIN);
      roofSmalls(m, X, [10.1, 12.75, 15.35, 18.1].map((d) => d - JOIN), [24.3 - JOIN]);
    } else if (air) {
      airUnit(m, X, MID_BODY - 7.7, MID_BODY - 0.25);
      roofSmalls(m, X, [], [2.9, MID_BODY - 3.6]);
    } else {
      airUnit(m, X, 7.7, 0.25);
      dome(m, X);
      roofSmalls(m, X, [], [2.9]);
      pantographGear(m, X);
    }
  });
}
