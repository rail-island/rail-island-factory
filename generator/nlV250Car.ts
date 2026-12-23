// The Fyra V250's cars behind the nose (nlV250Nose.ts): the red, magenta, pink and white fields that
// run on from car to car, the dark window band, the door frames, the open-bayed grey skirts, the roof's
// slots, the black fairing, the pantograph's well, and the bogies. Measured on the sides rectified
// with the cameras fitted to 4806, the train at Rotterdam Centraal and the one at InnoTrans
// (assets/ns-v250/SOURCES.md): the end car within 0.1 m, the farther cars' fields within half a metre.
//
// Body d runs from the coach body's front end: the end car's JOIN behind its coupling plane, an
// intermediate car's 0.25 m behind the plane at its own end of the train (cars 5 to 7 stand turned).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY, disc, FOOT, HEM, JOIN } from "./nlV250Nose.ts";

type At = (d: number) => number;

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, k === BODY.arc ? 0 : BODY.W * BODY.lean * Math.cos(a) ** q]; };
/** Half the section from the skirt's edge to the crown. */
const SIDE: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(arcAt)];
/** Paint is laid out in [d, v]: v is the height up to the shoulder, then the way round the roof. */
const GIRTH: readonly number[] = SIDE.reduce<number[]>((out, p, i) => { out.push(p[0] <= BODY.S + 1e-6 ? p[0] : out[i - 1]! + Math.hypot(p[0] - SIDE[i - 1]![0], p[1] - SIDE[i - 1]![1])); return out; }, []);
const CROWN = GIRTH[GIRTH.length - 1]!;
/** v at height y on the roof. */
const vOf = (y: number): number => edgeAt(SIDE.map((p, i): Pt => [p[0], GIRTH[i]!]), y);

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  if (i === SIDE.length - 1) return [1, 0];
  const [a, b] = [facing(Math.max(0, i - 1)), facing(i)], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** The part of a convex polygon where its coordinate `axis` is over (up 1) or under (up -1) a limit. */
function clip(poly: readonly Pt[], axis: 0 | 1, lim: number, up: number): Pt[] {
  const q: Pt[] = [];
  poly.forEach((a, k) => {
    const b = poly[(k + 1) % poly.length]!, f = (a[axis] - lim) * up, g = (b[axis] - lim) * up, t = f / (f - g || 1);
    if (f >= -1e-9) q.push(a);
    if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  });
  return q;
}

/** A convex polygon [d, v] painted on side s, `proud` off it, cut where the section folds. */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [v0, v1] = [GIRTH[i]!, GIRTH[i + 1]!], p = clip(clip(poly, 1, v0, 1), 1, v1, -1);
    if (p.length < 3) continue;
    const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
    const at = ([d, v]: Pt): Vec3 => { const k = (v - v0) / (v1 - v0); return [X(d), y0 + (y1 - y0) * k + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)]; };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-6) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);

// ---------------------------------------------------------------------------
// layout (body d)

/** The window band's foot and head, the same on every car; the doors' plugs. */
export const SILL = 2.13, HEAD = 3.09;
export const DOOR_Y: Pt = [1.065, 3.3];
export const LENGTH = { end: 26.95 - 0.25 - JOIN, middle: 24 } as const;
const abs = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** The one passenger door a side stands right behind the cab, on the other cars at the end toward the nearer cab. */
const END_DOOR: Pt = abs(7.86, 9.0), MID_DOOR: Pt = [0.44, 1.58];
/** The band's ends; the broad panes, 2.09 m apart, dark panels between them, the pillar in a middle car's band. */
const END_BAND: Pt = abs(9.08, 25.14), MID_BAND: Pt = [1.72, 22.64];
const END_PANES: readonly Pt[] = [...[0, 1, 2, 3, 4, 5, 6].map((i) => abs(9.84 + i * 2.09, 11.24 + i * 2.09)), abs(24.47, 25.06)];
const MID_PANES: readonly Pt[] = [[1.8, 3.2], [3.86, 5.26], [5.92, 7.32], [7.98, 9.38], [10.0, 10.94], [11.5, 12.9], [13.56, 14.96], [15.62, 17.02], [17.68, 19.08], [19.74, 21.14], [21.72, 22.56]];
export const END_LAYOUT: SeriesLayout = { doors: [[END_DOOR[0], END_DOOR[1], 1]], windows: END_PANES };
export const MID_LAYOUT: SeriesLayout = { doors: [[MID_DOOR[0], MID_DOOR[1], 1]], windows: MID_PANES };
/** The same car standing the other way round. */
export const TURNED_LAYOUT: SeriesLayout = {
  doors: [[LENGTH.middle - MID_DOOR[1], LENGTH.middle - MID_DOOR[0], -1]],
  windows: MID_PANES.map((w): Pt => [LENGTH.middle - w[1], LENGTH.middle - w[0]]).sort((a, b) => a[0] - b[0]),
};
/** Where car 2's pantograph stands, over its bogie in the roof's well. */
export const PANTOGRAPH_AT = 3.1;
export const END_BOGIES: Pt = [23.25 - JOIN, 23.25 - JOIN];
export const MID_BOGIES: Pt = [3.5, 20.5];

// ---------------------------------------------------------------------------
// the paint

/** The car in the front half of the train it is painted as: 1 the end car, 2 with the pantograph, 3 "FYRA", 4 and 5 the striped ones in the middle. */
export type CarKind = 1 | 2 | 3 | 4 | 5;
interface Field { mat: string; poly: readonly Pt[] }
const L1 = LENGTH.end, L2 = LENGTH.middle;
const FIELDS: Record<CarKind, readonly Field[]> = {
  1: [
    // the red comes up out of the window band behind the door and swings over the roof
    { mat: "red", poly: [[12.4 - JOIN, HEAD], [14.4 - JOIN, vOf(3.4)], [14.4 - JOIN, HEAD]] },
    { mat: "red", poly: [[14.4 - JOIN, HEAD], [14.4 - JOIN, vOf(3.4)], [16.6 - JOIN, vOf(3.7)], [16.6 - JOIN, HEAD]] },
    { mat: "red", poly: [[16.6 - JOIN, HEAD], [16.6 - JOIN, vOf(3.7)], [18.4 - JOIN, vOf(3.87)], [20.4 - JOIN, vOf(3.99)], [23, 5], [L1, 5], [L1, HEAD]].map((p): Pt => (p[1]! > 4.9 ? [p[0] === L1 ? L1 : 22.4 - JOIN, CROWN] : [p[0]!, p[1]!])) },
    { mat: "red", poly: rect(END_BAND[1], L1, SILL, HEAD) },
    { mat: "red", poly: [[0, SILL], [END_DOOR[0] - 0.04, SILL], [END_DOOR[0] - 0.04, 2.205], [0, 2.18]] },
    // the magenta corner low at the inner end
    { mat: "magenta", poly: [[19.75 - JOIN, FOOT], [L1, FOOT], [L1, 1.93]] },
  ],
  2: [
    // the roof is the kit's white under the red
    { mat: "red", poly: [[0, BODY.S], [10.3 + (5 * (BODY.S - HEAD)) / (CROWN - HEAD), BODY.S], [15.3, CROWN], [0, CROWN]] },
    { mat: "pink", poly: [[6.4, FOOT], [16.6, FOOT], [L2, 1.88], [L2, SILL], [15.3, SILL]] },
    { mat: "white", poly: [[16.6, FOOT], [L2, FOOT], [L2, 1.88]] },
    { mat: "pink", poly: [[10.3, HEAD], [L2, HEAD], [L2, CROWN], [15.3, CROWN]] },
    { mat: "pink", poly: rect(MID_BAND[1], L2, SILL, HEAD) },
  ],
  3: [
    { mat: "pink", poly: [[0, HEAD], [4, HEAD], [15, CROWN], [0, CROWN]] },
    { mat: "pink", poly: rect(0, MID_DOOR[0] - 0.04, SILL, HEAD) },
  ],
  4: [
    { mat: "white", poly: rect(0, MID_BAND[0], FOOT, SILL) },
    { mat: "white", poly: rect(0, MID_BAND[0], SILL, HEAD) },
    { mat: "white", poly: [[11.3, FOOT], [14.2, FOOT], [15.9, SILL], [13, SILL]] },
    { mat: "white", poly: [[12.2, HEAD], [20.6, HEAD], [22.9, CROWN], [15, CROWN]] },
    { mat: "white", poly: [[23, FOOT], [L2, FOOT], [L2, SILL], [23.3, SILL]] },
  ],
  5: [
    { mat: "white", poly: rect(0, MID_BAND[0], FOOT, SILL) },
    { mat: "white", poly: rect(0, MID_BAND[0], SILL, HEAD) },
    { mat: "white", poly: [[12.4, FOOT], [21.6, FOOT], [22.6, SILL], [13.6, SILL]] },
    { mat: "white", poly: [[11.6, HEAD], [14.2, HEAD], [11.4, CROWN], [8.6, CROWN]] },
  ],
};
/** What the kit paints a car before its fields: under the window sill, over it, the roof. */
export const GROUND: Record<CarKind, readonly [string, string, string]> = { 1: ["red", "white", "white"], 2: ["magenta", "red", "white"], 3: ["white", "white", "white"], 4: ["red", "red", "red"], 5: ["red", "red", "red"] };
/** The doors' lower and upper paint. */
export const DOOR_PAINT: Record<CarKind, readonly [string, string]> = { 1: ["red", "white"], 2: ["magenta", "red"], 3: ["white", "pink"], 4: ["white", "white"], 5: ["white", "white"] };

/** A field cut clear of the door's opening. */
function field(m: MeshBuilder, X: At, s: number, f: Field, door: Pt): void {
  const [a, b] = [door[0] - 0.01, door[1] + 0.01], inside = clip(clip(f.poly, 0, a, 1), 0, b, -1);
  if (inside.length < 3) return paint(m, X, s, f.mat, f.poly, 0.003);
  for (const p of [clip(f.poly, 0, a, -1), clip(f.poly, 0, b, 1), clip(inside, 1, DOOR_Y[1] + 0.01, 1)]) if (p.length > 2) paint(m, X, s, f.mat, p, 0.003);
}

// ---------------------------------------------------------------------------
// the skirts

/** A bogie's opening round its centre, at the skirt's edge and at its top; the wheels' notches over it. */
const BAY = { low: [-2.02, 2.02], top: [-1.9, 1.9], notch: [0.62, 1.95, 1.12] } as const;

function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), low = HEM[3]![0], top = HEM[0]![0];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const edge = (c: number, k: 0 | 1, y: number): number => c + BAY.low[k] + ((y - low) / (top - low)) * (BAY.top[k] - BAY.low[k]);
  m.scope("skirts", () => {
    for (let r = 0; r < 3; r++) {
      const [[y0, z0], [y1, z1]] = [HEM[r + 1]!, HEM[r]!];
      const cuts = [...trucks.map((c) => [edge(c, 0, y0), edge(c, 0, y1), edge(c, 1, y0), edge(c, 1, y1)]), [length, length, 0, 0]];
      let [f0, f1] = [0, 0];
      for (const q of cuts) {
        for (const s of [1, -1]) quad("skirtG", [X(f0), y0, s * z0], [X(q[0]!), y0, s * z0], [X(q[1]!), y1, s * z1], [X(f1), y1, s * z1], [0, -0.1, s]);
        f0 = q[2]!; f1 = q[3]!;
      }
    }
    // a lining behind the kit's lower edge, against cracks
    for (const s of [1, -1]) quad("skirtG", [X(0.01), 0.945, s * 1.405], [X(length - 0.01), 0.945, s * 1.405], [X(length - 0.01), 0.985, s * 1.408], [X(0.01), 0.985, s * 1.408], [0, 0, s]);
    /** A wall across the car at a bay's edge or a body's end. */
    const wall = (d: (y: number) => number, w: number): void => {
      for (let r = 0; r < 3; r++) { const [p, q] = [HEM[r]!, HEM[r + 1]!]; quad("under", [X(d(p[0])), p[0], p[1]], [X(d(p[0])), p[0], -p[1]], [X(d(q[0])), q[0], -q[1]], [X(d(q[0])), q[0], q[1]], [w * e, 0, 0]); }
    };
    for (const c of trucks) { wall((y) => edge(c, 0, y), -1); wall((y) => edge(c, 1, y), 1); }
    wall(() => 0, 1);
    wall(() => length, -1);
    let from = 0;
    const z = HEM[3]![1];
    for (const c of [...trucks, length + 9]) {
      const to = c > length ? length : edge(c, 0, low);
      quad("under", [X(from), low, z], [X(to), low, z], [X(to), low, -z], [X(from), low, -z], [0, -1, 0]);
      from = edge(c, 1, low);
    }
  });
}

/** The skirts' hatches, louvres and the doors' steps, and the wheels' notches over the openings. */
function skirtMarks(m: MeshBuilder, X: At, s: number, end: boolean, length: number, trucks: readonly number[]): void {
  const louvres = end ? [12.45 - JOIN] : [9.4, 14.2];
  const clear = (d: number): boolean => trucks.every((c) => Math.abs(d - c) > 2.3) && louvres.every((a) => d < a - 0.2 || d > a + 1.75) && d > 2;
  const n = Math.round(length / 1.6), w = length / n;
  for (let i = 1; i < n; i++) if (clear(i * w)) paint(m, X, s, "skirtSeam", rect(i * w - 0.007, i * w + 0.007, 0.38, 0.95), 0.004);
  paint(m, X, s, "skirtSeam", rect(end ? 1.6 : 5.7, end ? trucks[0]! - 2.05 : 18.3, 0.468, 0.48), 0.005);
  for (const a of louvres) for (let i = 0; i < 5; i++) paint(m, X, s, "slot", rect(a, a + 1.55, 0.6 + i * 0.05, 0.625 + i * 0.05), 0.005);
  for (const c of trucks) for (const k of [-1, 1]) {
    const [a, b, y] = BAY.notch, lo = HEM[0]![0] + 0.001;
    paint(m, X, s, "under", k > 0 ? [[c + a, lo], [c + b, lo], [c + b - 0.06, y - 0.05], [c + b - 0.2, y], [c + a + 0.15, y]] : [[c - b, lo], [c - a, lo], [c - a - 0.15, y], [c - b + 0.2, y], [c - b + 0.06, y - 0.05]], 0.007);
  }
}

// ---------------------------------------------------------------------------
// the sides

function sideFittings(m: MeshBuilder, X: At, s: number, kind: CarKind, length: number, trucks: readonly number[]): void {
  const end = kind === 1, door = end ? END_DOOR : MID_DOOR, band = end ? END_BAND : MID_BAND;
  // read from outside, d runs with the text on one side and against it on the other
  const run = s * Math.sign(X(0) - X(1)) < 0;
  m.scope("fields", () => FIELDS[kind].forEach((f) => field(m, X, s, f, door)));
  m.scope("window band", () => {
    paint(m, X, s, "bandDark", rect(band[0], band[1], SILL, HEAD), 0.0045);
    // the joints between panes and panels
    const panes = end ? END_PANES : MID_PANES;
    for (let i = 0; i + 1 < panes.length; i++) if (panes[i + 1]![0] - panes[i]![1] > 0.4) { const d = (panes[i]![1] + panes[i + 1]![0]) / 2; paint(m, X, s, "bandPanel", rect(d - 0.24, d + 0.24, SILL + 0.045, HEAD - 0.045), 0.008); }
  });
  m.scope("door frame", () => {
    const [a, b] = door, [y0, y1] = [0.8, DOOR_Y[1]], t = 0.035, r = 0.1;
    // the black joint round the leaf and its step, rounded at the corners
    const poly = (p: Pt[]): void => paint(m, X, s, "slot", p, 0.011);
    poly(rect(a - t, a + 0.012, y0 + r, y1 - r)); poly(rect(b - 0.012, b + t, y0 + r, y1 - r));
    poly(rect(a + r, b - r, y1, y1 + t)); poly(rect(a + r, b - r, y0 - t, y0));
    for (const [d, k] of [[a, 1], [b, -1]] as Pt[]) for (const [y, h] of [[y1, -1], [y0, 1]] as Pt[]) poly([[d - k * t, y + h * r], [d, y + h * r], [d + k * r, y], [d + k * r, y - h * t]]);
    paint(m, X, s, "slot", rect(a, b, 0.985, 1.0), 0.011);
    // the opening button beside the door, the step's louvres
    const q = b + 0.42;
    paint(m, X, s, "slot", rect(q - 0.1, q + 0.1, 1.63, 1.74), 0.006);
    for (let i = 0; i < 3; i++) paint(m, X, s, "skirtSeam", rect(b + 0.12, b + 0.6, 0.78 + i * 0.05, 0.8 + i * 0.05), 0.005);
    // the intermediate cars' blind panel at the other end, under a gutter like the door's
    if (!end) {
      for (const d of [22.76, 23.56]) paint(m, X, s, "seam", rect(d - 0.008, d + 0.008, FOOT + 0.01, 3.24), 0.006);
      paint(m, X, s, "slot", rect(22.72, 23.6, 3.25, 3.29), 0.006);
    }
  });
  m.scope("skirt marks", () => skirtMarks(m, X, s, end, length, trucks));
  if (kind === 3) m.scope("name", () => {
    const [d0, h, w, gap] = [12.2, 0.76, 1.4, 0.45], tris = strokeText("FYRA", 0, 0, h, w, gap, false, 0.24), all = 4 * w + 3 * gap;
    m.facets("red", tris.map(([u, v]): Vec3 => { const y = 1.2 + v; return [X(run ? d0 + u : d0 + all - u), y, s * (zAt(y) + 0.008)]; }), [0, 0, s]);
  });
}

// ---------------------------------------------------------------------------
// the roof

function roof(m: MeshBuilder, X: At, kind: CarKind, length: number): void {
  const e = Math.sign(X(0) - X(1)), end = kind === 1;
  // a flange behind the joint, where the nose's facets stand a little inside the car's
  if (end) m.scope("nose joint", () => {
    const at = (p: Pt, q: number, s: number): Vec3 => [X(0.004), 1.9 + (p[0] - 1.9) * q, s * p[1] * q];
    for (const s of [1, -1]) for (let i = 0; i + 1 < SIDE.length; i++) {
      const [p, q] = [SIDE[i]!, SIDE[i + 1]!], [a, b, c, d] = [at(p, 0.9995, s), at(q, 0.9995, s), at(q, 0.96, s), at(p, 0.96, s)];
      m.facets("seam", [a, b, c, a, c, d], [e, 0, 0]);
    }
  });
  const slab = (mat: string, d0: number, d1: number, z: number, h: number, ramp: readonly [number, number]): void => {
    // a low fairing along the crown: flat top, sloping sides and ends
    const on = (q: number): number => { for (let k = BODY.arc; k > 0; k--) { const [p, r] = [arcAt(k), arcAt(k - 1)]; if (q <= r[1]) return p[0] + ((r[0] - p[0]) * (q - p[1])) / (r[1] - p[1]); } return BODY.S; };
    const row = (d: number, k: number): Vec3[] => [-1, -0.72, 0, 0.72, 1].map((u, j): Vec3 => [X(d), on(Math.abs(u) * z) - 0.012 + k * h * [0.12, 0.86, 1, 0.86, 0.12][j]!, u * z]);
    const rows = [row(d0, 0), row(d0 + ramp[0] * 0.45, 0.75), row(d0 + ramp[0], 1), row(d1 - ramp[1], 1), row(d1 - ramp[1] * 0.45, 0.75), row(d1, 0)];
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 4; j++) {
      const [a, b, c, d] = [rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!];
      m.facets(mat, [a, b, c, a, c, d], [0, 1, (j - 1.5) * 0.3]);
    }
    for (const u of [-1, 1]) for (let i = 0; i + 1 < rows.length; i++) {
      const [p, q] = [rows[i]![u < 0 ? 0 : 4]!, rows[i + 1]![u < 0 ? 0 : 4]!], lo = (v: Vec3): Vec3 => [v[0], v[1] - 0.12, v[2]];
      m.facets(mat, [p, q, lo(q), p, lo(q), lo(p)], [0, 0, u]);
    }
  };
  // the black fairing over the air conditioning
  m.scope("roof fairing", () => {
    if (end) slab("roofDark", 15.4 - JOIN, 23.4 - JOIN, 0.62, 0.17, [2.4, 1.6]);
    else slab("roofDark", kind === 2 ? 14 : 9, 21.6, 0.62, 0.17, [2.2, 1.8]);
  });
  if (end) m.scope("roof slots", () => {
    // four slots leaning back over the door
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      const d = 7.98 - JOIN + i * 0.3, [a, b] = [vOf(3.93), vOf(3.7)];
      paint(m, X, s, "slot", [[d, a], [d + 0.2, a], [d + 0.6, b], [d + 0.4, b]], 0.005);
    }
  });
  // the well the pantograph stands in, open to the joint, its rear edge slanting; the line's end over the end car's roof
  if (kind === 2) m.scope("roof well", () => { for (const s of [1, -1]) paint(m, X, s, "roofBlack", [[0.55, vOf(3.93)], [4.2, vOf(3.93)], [5.6, CROWN], [0.55, CROWN]], 0.0065); });
  if (end) m.scope("roof line", () => {
    const x = (d: number): number => X(d), y = BODY.C;
    for (const d of [24.1 - JOIN, 25.7 - JOIN]) insulator(m, x(d), 0, y - 0.04, y + 0.17);
    m.rod("pantograph", [x(23.2 - JOIN), y + 0.12, 0], [x(24.1 - JOIN), y + 0.18, 0], 0.022, 6);
    m.rod("pantograph", [x(24.1 - JOIN), y + 0.18, 0], [x(length - 0.25), y + 0.18, 0], 0.022, 6);
  });
}

function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.rod("insulator", [x, y0, z], [x, y1, z], 0.04, 6);
  const n = Math.max(1, Math.round((y1 - y0 - 0.05) / 0.055));
  for (let k = 0; k < n; k++) m.rod("insulator", [x, y0 + 0.05 + k * 0.055, z], [x, y0 + 0.075 + k * 0.055, z], 0.075, 8);
}

/** The gear round the pantograph in the well: the dark floor under it, red-brown insulators, the breaker's two grey cans, the busbars. */
export function pantographGear(m: MeshBuilder, x: number, C: number, k: number): void {
  block(m, "roofBlack", x - 1.62, x + 1.62, C - 0.09, C + 0.056, -0.87, 0.87);
  const y = C + 0.05;
  for (const [d, z] of [[1.95, 0.45], [1.95, -0.45], [-1.95, 0.4]] as Pt[]) insulator(m, x + k * d, z, C - 0.12, C + 0.2);
  for (const z of [-0.2, 0.2]) m.rod("canGrey", [x - k * 1.75, y + 0.06, z - 0.12], [x - k * 1.75, y + 0.06, z + 0.12], 0.1, 10);
  m.rod("pantograph", [x + k * 1.95, C + 0.2, 0.45], [x + k * 1.95, C + 0.2, -0.45], 0.022, 6);
  m.rod("pantograph", [x + k * 1.95, C + 0.2, 0.45], [x - k * 1.95, C + 0.2, 0.4], 0.02, 6);
  for (const z of [0.72, -0.72]) block(m, "canGrey", ...(k > 0 ? [x + 0.9, x + 1.5] : [x - 1.5, x - 0.9]) as [number, number], y - 0.02, y + 0.09, z - 0.12, z + 0.12);
}

/** Everything a car carries besides the kit's own; `turned` stands it the other way round. */
export function carFittings(m: MeshBuilder, X0: At, kind: CarKind, length: number, trucks0: readonly number[], turned: boolean): void {
  const X: At = turned ? (d) => X0(length - d) : X0;
  // the end car's leading bogie stands under the cab, in a bay of its own
  const trucks = trucks0.map((d) => (turned ? length - d : d)).filter((d) => d > 0).sort((a, b) => a - b);
  skirts(m, X, length, trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, kind, length, trucks));
  m.scope("roof", () => roof(m, X, kind, length));
  // the end walls between the cars are black
  m.scope("end walls", () => {
    const e = Math.sign(X(0) - X(1)), ring = SIDE.slice(3).map((p): Pt => [2.2 + (p[0] - 2.2) * 0.999, p[1] * 0.999]);
    for (const [d, k] of kind === 1 ? [[length, -1]] : [[0, 1], [length, -1]]) for (let i = 0; i + 1 < ring.length; i++) {
      const [p, q] = [ring[i]!, ring[i + 1]!], x = X(d!) + k! * e * 0.005, tris: Vec3[] = [[x, p[0], p[1]], [x, q[0], q[1]], [x, q[0], -q[1]]];
      if (q[1] < 1e-6) tris.pop(), tris.push([x, p[0], -p[1]]); else tris.push([x, p[0], p[1]], [x, q[0], -q[1]], [x, p[0], -p[1]]);
      m.facets("endDark", tris, [k! * e, 0, 0]);
    }
  });
}

// ---------------------------------------------------------------------------
// the bogie: deep welded side beams dropped between the wheels, twin coil springs over the axle boxes,
// air springs, yaw dampers along the beams, disc-braked 0.92 m wheels 2.7 m apart

export const BOGIE = { half: 1.35, r: 0.46 } as const;

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 18, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      disc(m, "tread", x, ay, r, side(s, 0.665, 0.8), N);
      disc(m, "brakeDisc", x, ay, r * 0.8, side(s, 0.8, 0.825), 12);
      disc(m, "wheel", x, ay, r * 0.42, side(s, 0.825, 0.86), 8);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[0, 0.64], [0.55, 0.66], [0.9, 0.87], [half + 0.3, 0.89], [half + 0.42, 0.82]];
      const low: Pt[] = [[0, 0.33], [0.55, 0.36], [0.92, 0.64], [half + 0.3, 0.68], [half + 0.42, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => { const out = p.map(([x, y]): [number, number] => [xc + e * x, y]); return e > 0 ? out : out.reverse(); };
        const x = xc + e * half;
        plate(m, "bogieFrame", at(top), at(low), ...side(s, 0.9, 1.1));
        m.scope("axle box", () => {
          disc(m, "axleBox", x, ay, 0.2, side(s, 0.88, 1.14), 8);
          disc(m, "steel", x, ay, 0.12, side(s, 1.14, 1.17), 8);
          // the arm from the box to the beam, and a plate behind it
          m.rod("axleBox", [x, ay - 0.02, s * 1.0], [xc + e * 0.62, 0.45, s * 1.0], 0.085, 6);
        });
        m.scope("primary suspension", () => {
          for (const dx of [-0.13, 0.13]) for (let k = 0; k < 2; k++) m.prism(k ? "springGap" : "spring", ngon(8, k ? 0.07 : 0.095, Math.PI / 8, x + dx, s * 1.02), k ? 0.62 : 0.655, k ? 0.655 : 0.69);
          m.rod("damper", [x + e * 0.27, 0.4, s * 1.15], [x + e * 0.27, 0.84, s * 1.15], 0.04, 6);
        });
        // the guard iron and the sand pipe beyond the wheel
        m.rod("bogieFrame", [x + e * 0.4, 0.74, s * 0.95], [x + e * 0.53, 0.5, s * 0.8], 0.045, 6);
        m.rod("bogieFrame", [x + e * 0.53, 0.5, s * 0.8], [x + e * 0.55, 0.16, s * 0.76], 0.045, 6);
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.62, x - 0.48] : [x + 0.48, x + 0.62]) as [number, number], 0.36, 0.62, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.75, 0.74, s * 1.17], [xc + 0.15, 0.74, s * 1.17], 0.06, 8);
        m.rod("steel", [xc + 0.15, 0.74, s * 1.17], [xc + 0.75, 0.74, s * 1.17], 0.035, 6);
        for (const dx of [-0.75, 0.75]) block(m, "bogieFrame", xc + dx - 0.06, xc + dx + 0.06, 0.56, 0.82, ...side(s, 1.08, 1.22));
      });
      m.scope("anti-roll bar", () => m.rod("steel", [xc + 0.42, 0.4, s * 1.14], [xc + 0.42, 0.9, s * 1.14], 0.03, 6));
    }
    for (const dx of [-0.35, 0.35]) block(m, "bogieFrame", xc + dx - 0.14, xc + dx + 0.14, 0.36, 0.62, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("spring", ngon(12, 0.27, 0, xc, s * 0.85), 0.62, 0.71);
      m.loft("rubberSpring", ngon(12, 0.27, 0, xc, s * 0.85), 0.71, ngon(12, 0.31, 0, xc, s * 0.85), 0.86, false);
      m.prism("spring", ngon(12, 0.31, 0, xc, s * 0.85), 0.86, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(10, 0.25, 0, xc + e * (half - 0.52), 0.5);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.5);
    }
  });
}
