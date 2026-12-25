// The CRH380D's cars behind the nose (cnCrh380dNose.ts): the rounded skirts with their bogie openings
// and bronze grilles, the lettering over and behind the windows, the displays, the roof's flush
// ventilation and its aerials. Places read with the cameras fitted to photo-crh380d-1501 (the leading
// end car, its left side), photo-crh380d-1527 on the viaduct (the rear end car and the second car) and
// photo-crh380d-1515 from above (the roof at the joints): docs/models/china-units-2.md. Body d runs from
// the coach body's front end, the end car's 11.6 m behind its tip, an intermediate car's 0.25 m behind
// its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { LETTERS } from "./cnCrh3cCar.ts";
import { SWOOSH } from "./cnCrh380bCar.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor, placed } from "./cnCrh380clNose.ts";
import { BODY, drawCrh380dNose, hullAt, JOIN, patch, skirtAt } from "./cnCrh380dNose.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** The bodies: the end car's behind the join (its tip stands 0.07 m inside the coupling plane), an intermediate car's. */
export const END_BODY = 27.85 - JOIN - 0.07 - 0.25;
export const MID_BODY = 26.6 - 0.5;
/** The doors: sill, the leaf's head under the shoulder and its window in the band; the leaf's top, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [1.14, 3.1, 1.95, 2.66];
const DOOR_TOP = 3.36;
export const BAND_END = 23.77 - JOIN;

/** An end car's side: the panes ahead of its door (on the nose), the door, the windows behind it, the display over them, the name's start (its emblem ahead of it) and the skirt's grilles. */
interface EndSide { ahead: readonly Pt[]; door: Pt; windows: readonly Pt[]; display: number; name: number; grilles: readonly Pt[]; small: readonly Pt[]; joints: readonly number[] }
/** The leading end car (1501): the door close behind the cab, the name behind it. */
export const LEAD: EndSide = {
  ahead: [[7.96, 9.27], [9.69, 11.23]], door: tip(11.85, 12.98),
  windows: [tip(13.97, 15.41), tip(15.92, 17.38), tip(17.88, 19.35), tip(19.84, 21.29), tip(21.82, 23.27)],
  display: 15.2, name: 17.45,
  grilles: [[9.95, 11.2], [11.62, 12.1], [13.2, 13.98], [14.68, 15.47], [15.96, 16.74], [17.02, 17.8], [19.77, 20.29], [26.5, 27.02]],
  small: [[12.27, 12.44], [19.52, 19.69]], joints: [11.44, 12.92, 14.41, 15.86, 16.88, 17.95, 19.25],
};
/** The other end car (1527, 1514, 1515): the door farther back, the name ahead of it. */
export const REAR: EndSide = {
  ahead: [[8.4, 9.84], [10.2, 11.52]], door: tip(14.19, 15.32),
  windows: [tip(16.32, 17.74), tip(18.28, 19.7), tip(20.24, 21.66), tip(22.13, 23.55)],
  display: 17.57, name: 10.92,
  grilles: [[10.05, 11.29], [12.03, 12.51], [13.16, 13.93], [14.71, 15.48], [17.76, 18.57], [18.82, 19.59], [20.08, 20.58], [26.55, 27.07]],
  small: [[14.2, 14.36], [15.88, 16.03], [16.5, 16.62], [17.36, 17.48]], joints: [11.7, 13.03, 14.52, 16.28, 17.62, 18.7, 19.85],
};
/** An intermediate car (1527's second): a door at each end, the saloon between. */
export const MID_DOORS: readonly Pt[] = [[0.42, 1.58], [MID_BODY - 1.58, MID_BODY - 0.42]];
export const MID_WINDOWS: readonly Pt[] = Array.from({ length: 9 }, (_, i): Pt => [Math.round((5.8 + i * 1.985) * 1e4) / 1e4, Math.round((7.24 + i * 1.985) * 1e4) / 1e4]);
const MID_GRILLES: readonly Pt[] = [[0.55, 1.0], [11.05, 11.5], [12.1, 12.55], [12.85, 13.3], [13.85, 14.3], [14.85, 15.3], [15.85, 16.3], [16.9, 17.35], [17.9, 18.35], [MID_BODY - 1.0, MID_BODY - 0.55]];
const MID_SMALL: readonly Pt[] = [[6.95, 7.07], [7.4, 7.52], [8.4, 8.52]];
const MID_JOINTS: readonly number[] = [6.3, 7.75, 9.2, 10.6, 11.8, 13.57, 15.57, 17.62, 19.4];

const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

// ---------------------------------------------------------------------------
// paint on the sides

const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
const SKIRT_COLS: readonly number[] = [0, 0.5, 1, 1.5, 2];
/** The side by height: the skirt from its edge to the ledge, the body over it, the roof's facets [y, half width]. */
const SIDE: readonly Pt[] = [...SKIRT_COLS.map((v): Pt => { const p = skirtAt(v, JOIN); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; }).reverse(), [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];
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

// ---------------------------------------------------------------------------
// skirts

/** The skirt's chart place v at height y. */
const vAt = (y: number): number => { let a = 0, b = 2; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (skirtAt(c, JOIN)[1] > y) a = c; else b = c; } return (a + b) / 2; };
/** The opening round a bogie [v, d from its centre]: a long slant toward the car's middle (d > 0), a shorter one toward its end. */
const CUT: readonly Pt[] = [[2.06, -1.97], [vAt(0.42), -1.86], [vAt(0.61), -1.64], [vAt(0.73), -1.32], [vAt(0.785), -0.98], [vAt(0.785), 1.22], [vAt(0.73), 1.55], [vAt(0.6), 1.9], [vAt(0.45), 2.18], [2.06, 2.46]];
const BAY: Pt = [-2.1, 2.6];
const flat = (v: number, d: number): Vec3 => { const p = skirtAt(v, JOIN); return [d, p[1], p[2]]; };

function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[], end: boolean): void {
  m.scope("skirts", () => {
    const bays = trucks.map((c) => {
      const e = c < length / 2 ? 1 : -1, at = CUT.map(([v, d]): Pt => [v, c + e * d]);
      return { cut: e > 0 ? at : [...at].reverse(), d: (e > 0 ? [c + BAY[0], c + BAY[1]] : [c - BAY[1], c - BAY[0]]) as Pt };
    });
    const rows = [0, ...bays.flatMap((b) => b.d), length].sort((a, b) => a - b);
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "white", bays.map((b): Field => ({ mat: HOLE, outline: b.cut }))), () => 0.62);
    for (const b of bays) drawBay(m, X, flat, rows, b.cut, b.d);
    let from = 0;
    for (const b of bays) { drawFloor(m, X, flat, [from, b.d[0]]); from = b.d[1]; }
    drawFloor(m, X, flat, [from, length]);
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let v = 0; v < 2; v += 0.5) {
      const a = flat(v, d), b = flat(v + 0.5, d), on = (p: Vec3, s: number): Vec3 => [X(d > 0 ? d - 0.004 : 0.004), Math.min(p[1], BODY.B), s * p[2]];
      if (d > 0 || !end) m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}
/** The ledge's line, the panels' joints and fasteners, the bronze grilles behind their mesh and the small slits. */
function skirtMarks(m: MeshBuilder, X: At, s: number, from: number, length: number, k: { joints: readonly number[]; grilles: readonly Pt[]; small: readonly Pt[]; bolts: Pt }): void {
  paint(m, X, s, "hatchSeam", box(from, length, 0.945, 0.957), 0.005);
  for (const d of k.joints) if (d > from) paint(m, X, s, "seam", box(d - 0.005, d + 0.005, 0.3, 0.943));
  for (let d = k.bolts[0]; d < k.bolts[1]; d += 0.52) paint(m, X, s, "hatchSeam", box(d - 0.014, d + 0.014, 0.885, 0.913), 0.006);
  for (const [a, b] of k.grilles) if (a > from) {
    paint(m, X, s, "grilleRim", box(a - 0.025, b + 0.025, 0.415, 0.835), 0.004);
    paint(m, X, s, "grille", box(a, b, 0.44, 0.81), 0.008);
    for (let i = 1; i < 5; i++) paint(m, X, s, "grilleRim", box(a, b, 0.44 + i * 0.074 - 0.004, 0.44 + i * 0.074 + 0.004), 0.011);
  }
  for (const [a, b] of k.small) paint(m, X, s, "ventDark", box(a, b, 0.58, 0.78), 0.005);
}

// ---------------------------------------------------------------------------
// the sides' lettering

/** The rail emblem before the name, a ring with a rail in it, and the characters: strokes in a unit square, [u, v] reading left to right. */
const strokeQuad = (p: Pt, q: Pt, t: number): Pt[] => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
  return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
};
const EMBLEM: readonly Pt[] = [[0.27, 0.22], [0.06, 0.4], [0.03, 0.66], [0.2, 0.88], [0.5, 0.96], [0.8, 0.88], [0.97, 0.66], [0.94, 0.4], [0.73, 0.22]];

function name(m: MeshBuilder, X: At, s: number, run: boolean, from: number): void {
  // the name reads away from the nose on the left side, toward it on the right; the emblem stands nearer the nose on both
  const d0 = from - JOIN, y0 = 2.83, h = 0.36, w = 0.6, pitch = 0.785, d1 = d0 + 2 * pitch + w;
  const glyph = (strokes: ReadonlyArray<readonly Pt[]>, at: number, mat: string, wide: number, t: number): void => {
    for (const line of strokes) for (let i = 0; i + 1 < line.length; i++) paint(m, X, s, mat, strokeQuad(line[i]!, line[i + 1]!, t).map(([u, v]): Pt => [run ? at + u * wide : at + wide - u * wide, y0 + v * h]), 0.007);
  };
  m.scope("name", () => {
    HEXIE.forEach((strokes, i) => glyph(strokes, run ? d0 + i * pitch : d1 - w - i * pitch, "letterBlack", w, 0.05));
    glyph([EMBLEM, [[0.5, 0.6], [0.5, 0.06]], [[0.36, 0.62], [0.64, 0.62]], [[0.16, 0.04], [0.84, 0.04]]], d0 - 0.56, "blue", 0.38, 0.07);
  });
}
/** The CRH mark behind the last window: the swoosh toward the nose, the bold letters behind it. */
function mark(m: MeshBuilder, X: At, s: number, run: boolean): void {
  m.scope("CRH mark", () => {
    for (const blade of SWOOSH) for (let i = 0; i + 1 < blade.length; i++) {
      const a = blade[i]!, b = blade[i + 1]!;
      for (const t of [[[a[0], a[1]], [b[0], b[1]], [b[2], b[3]]], [[a[0], a[1]], [b[2], b[3]], [a[2], a[3]]]] as Pt[][]) paint(m, X, s, "blue", t.map(([d, y]): Pt => [24.05 + (d - 21.75) * 1.17 - JOIN, 1.885 + (y - 1.945) * 0.99]), 0.006);
    }
    const d0 = 25.3 - JOIN, k = 1.05, w = 1.67 * k;
    LETTERS.forEach((pieces, i) => { for (const q of pieces) paint(m, X, s, "letterBlack", q.map(([u, v]): Pt => [run ? d0 + (i * 0.6 + u) * k : d0 + w - (i * 0.6 + u) * k, 2.02 + v * 0.93]), 0.006); });
  });
}
/** A destination display: its dark frame and two groups of orange text. */
function display(m: MeshBuilder, X: At, s: number, d: number): void {
  m.scope("display", () => {
    paint(m, X, s, "rubber", box(d, d + 0.82, 2.93, 3.19), 0.006);
    for (const [a, w] of [[0.1, 0.12], [0.3, 0.1], [0.44, 0.12], [0.6, 0.12]] as const) paint(m, X, s, "displayText", box(d + a, d + a + w, 3.02, 3.1), 0.012);
  });
}
/** The small ventilation grille over the shoulder line, near a car's end. */
function vent(m: MeshBuilder, X: At, s: number, d: number): void {
  paint(m, X, s, "seam", box(d - 0.04, d + 0.74, 2.9, 3.2), 0.005);
  paint(m, X, s, "grille", box(d, d + 0.7, 2.94, 3.16), 0.009);
}
/** The gutter over each door with its fasteners, and the leaf's head over the shoulder, on the roof's arc. */
function gutters(m: MeshBuilder, X: At, s: number, doors: readonly Pt[]): void {
  m.scope("gutters", () => {
    for (const [a, b] of doors) {
      paint(m, X, s, "hatchSeam", box(Math.max(a - 0.2, 0.03), b + 0.2, 3.41, 3.435), 0.02);
      paint(m, X, s, "white", box(a + 0.04, b - 0.04, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
      paint(m, X, s, "rubber", [[a, DOOR[1]], [a + 0.04, DOOR[1]], [a + 0.04, DOOR_TOP - 0.12], [a, DOOR_TOP - 0.1]], 0.006);
      paint(m, X, s, "rubber", [[b - 0.04, DOOR[1]], [b, DOOR[1]], [b, DOOR_TOP - 0.1], [b - 0.04, DOOR_TOP - 0.12]], 0.006);
      paint(m, X, s, "rubber", [[a, DOOR_TOP - 0.1], [a + 0.04, DOOR_TOP - 0.12], [a + 0.12, DOOR_TOP - 0.04], [a + 0.1, DOOR_TOP]], 0.006);
      paint(m, X, s, "rubber", [[b - 0.04, DOOR_TOP - 0.12], [b, DOOR_TOP - 0.1], [b - 0.1, DOOR_TOP], [b - 0.12, DOOR_TOP - 0.04]], 0.006);
      paint(m, X, s, "rubber", box(a + 0.1, b - 0.1, DOOR_TOP - 0.04, DOOR_TOP), 0.006);
    }
  });
}

// ---------------------------------------------------------------------------
// roof

/** The roof's facets as the kit draws them, by z. */
const ROOF: readonly Pt[] = [...[1, 2, 3, 4, 5, 6, 7].map(arcAt).map(([y, z]): Pt => [z, y]).reverse(), [BODY.W * BODY.lean, BODY.S]];
const roofY = (z: number): number => {
  const a = Math.abs(z), p = [[0, BODY.C] as Pt, ...ROOF];
  for (let i = 0; i + 1 < p.length; i++) if (a <= p[i + 1]![0]) return p[i]![1] + ((p[i + 1]![1] - p[i]![1]) * (a - p[i]![0])) / (p[i + 1]![0] - p[i]![0]);
  return BODY.S;
};
/** Flat paint on the roof between two d and two z >= 0, on both sides, cut on the roof's folds. */
function onRoof(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, z0: number, z1: number, lift = 0.006): void {
  const zs = [z0, ...ROOF.map((p) => p[0]).filter((z) => z > z0 + 0.01 && z < z1 - 0.01), z1];
  for (const s of [1, -1]) for (let i = 0; i + 1 < zs.length; i++) {
    const a = zs[i]!, b = zs[i + 1]!, at = (d: number, z: number): Vec3 => [X(d), roofY(z) + lift, s * (z + lift * 0.3)];
    m.facets(mat, [at(d0, a), at(d1, a), at(d1, b), at(d0, a), at(d1, b), at(d0, b)], [0, 1, 0]);
  }
}
/** The flush ventilation toward a joint at `joint`, `e` the way into the car: the black strips and round fans along the crown, the slatted panels either side in their pale frames. */
function ventilation(m: MeshBuilder, X: At, joint: number, e: number): void {
  const D = (a: number, b: number): [number, number] => (e > 0 ? [joint + a, joint + b] : [joint - b, joint - a]);
  m.scope("roof ventilation", () => {
    for (const [a, b] of [[0.12, 0.62], [2.55, 3.15], [3.35, 4.1]] as const) for (const z of [0.07, 0.24, 0.41]) onRoof(m, X, "ventDark", ...D(a, b), z, z + 0.11);
    for (const d of [1.12, 1.98]) {
      const n = 14, c = joint + e * d, ring = (r: number, lift: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const t = (i / n) * 2 * Math.PI, z = Math.sin(t) * r; return [X(c + Math.cos(t) * r), roofY(z) + lift, z]; });
      const disk = (mat: string, r: number, lift: number): void => { const p = ring(r, lift), o: Vec3 = [X(c), BODY.C + lift, 0]; m.facets(mat, p.flatMap((q, i) => [o, q, p[(i + 1) % n]!]), [0, 1, 0]); };
      disk("seam", 0.41, 0.006);
      disk("ventDark", 0.36, 0.012);
    }
    for (let i = 0; i < 8; i++) onRoof(m, X, "ventDark", ...D(0.75 + i * 0.2, 0.88 + i * 0.2), 0.5, 0.94);
    for (const [a, b] of [[0.64, 0.67], [2.42, 2.45], [3.3, 3.33]] as const) onRoof(m, X, "seam", ...D(a, b), 0.46, 0.99);
    onRoof(m, X, "hatchSeam", ...D(0.1, 4.2), 1.0, 1.02);
  });
}
/** The aerials' low domes along the crown. */
function aerials(m: MeshBuilder, X: At, at: readonly number[]): void {
  m.scope("aerials", () => {
    for (const d of at) {
      // the first ones stand on the nose, where the crown still rises
      const y = d < 0 ? hullAt(0, d + JOIN)[1] : BODY.C;
      m.loft("wiperArm", ngon(8, 0.12, 0, X(d), 0), y - 0.03, ngon(8, 0.095, 0, X(d), 0), y + 0.03, false);
      m.loft("wiperArm", ngon(8, 0.095, 0, X(d), 0), y + 0.03, ngon(8, 0.035, 0, X(d), 0), y + 0.075, true);
    }
  });
}

/** Everything the bodies carry besides the kit's own: `rear` a train's rear end car, `turned` an intermediate car standing the other way round. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }, number: string, turned = false): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0, own = car.rearEndCar ? REAR : LEAD;
  if (car.end) drawCrh380dNose(m, (d) => X(d - JOIN), number, own.ahead);
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((a, b) => a - b);
  skirts(m, X, L, trucks, car.end);
  const off = (p: Pt): Pt => [p[0] - JOIN, p[1] - JOIN];
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => {
      skirtMarks(m, X, s, 0, L, car.end
        ? { joints: own.joints.map((d) => d - JOIN), grilles: own.grilles.map(off), small: own.small.map(off), bolts: [0.3, 20.8 - JOIN] }
        : { joints: MID_JOINTS, grilles: MID_GRILLES, small: MID_SMALL, bolts: [6.5, 19.4] });
      if (!car.end) return;
      // the long grille stands on the nose's own surface, ahead of the join
      const on = placed((d) => X(d - JOIN), hullAt), [a, b] = own.grilles[0]!, mid = 10.2;
      for (const [p, q] of [[a, Math.max(a, mid)], [Math.max(a, mid), b]] as const) if (q > p + 0.01) {
        patch(m, on, s, "grilleRim", p - (p === a ? 0.025 : 0), q + (q === b ? 0.025 : 0), 0.415, 0.835, 0.006);
        patch(m, on, s, "grille", p, q, 0.44, 0.81, 0.01);
        for (let i = 1; i < 5; i++) patch(m, on, s, "grilleRim", p, q, 0.44 + i * 0.074 - 0.004, 0.44 + i * 0.074 + 0.004, 0.013);
      }
    });
    gutters(m, X, s, car.end ? [own.door] : MID_DOORS);
    const run = s * Math.sign(X(0) - X(1)) < 0;
    if (car.end) {
      display(m, X, s, own.display - JOIN);
      name(m, X, s, run, own.name);
      mark(m, X, s, run);
      vent(m, X, s, 25.24 - JOIN);
    } else {
      display(m, X, s, 12.6);
      vent(m, X, s, 2.2);
    }
  });
  m.scope("roof", () => {
    ventilation(m, X, L, -1);
    if (car.end) aerials(m, X, [8.5, 11.13, 13.74, 16.36, 18.92, 21.48].map((d) => d - JOIN));
    else { ventilation(m, X, 0, 1); aerials(m, X, [7.4, 10.0, 12.6]); }
  });
}
