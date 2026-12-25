// The Renfe 277's body (es277.ts): walls, bonnets, cabs, sides and the roof with its sunken well, drawn from
// seven photographs solved together (assets/renfe-277: 7766, 7702 five times, 277 047; common points on both
// sides, the buffers' faces and the half turn between the two ends as constraints, 1.0 - 1.7 px rms).
// Metres over the rail and from the middle:
// - the bonnet is a half ellipse in plan, 0.73 long over the whole 2.95 width, its face at 9.55 (2.5 up) and
//   9.63 (1.7 up); the shoulders fall from 3.0 at the cab to 2.7 at the corner; its top 3.47 at the screens,
//   3.39 at 8.6 and 3.32 at 9.25. The headlamp 0.52 across at 3.07, lamps in pods at 2.905 and 1.67, 0.985 out;
// - the cab front leans 0.45 a metre and is bowed 0.27; each screen from (3.55 .. 3.91) beside the middle to
//   (3.33 .. 3.74) 1.25 out, following the bonnet. Under the cab there is only the side window, 5.77 to 6.6 at
//   its head and 7.0 at its foot, 2.9 to 3.62; the one door a side opens into the machine room, 1.65 to 2.45
//   from the middle toward the far cab;
// - the walls end in arches 1.51 up over the bogies, a valance to 1.0 between them and the skirt to 0.65;
// - the roof from the gutter (3.62) to 4.21 over the cabs; between them it stops at a lip (4.04, 1.17 out) and
//   the pantographs stand in the well inside. The box between them reaches the published 4.28.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { lettering, letteringWidth } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
type P2 = readonly [number, number];

export const W = 1.475;
export const GUTTER = 3.62;
export const CROWN = 4.21;
/** The yellow line on the walls. */
export const LINE = [2.5, 2.63] as const;
/** Where the walls start round into the bonnet's face. */
const XS = 8.83;
/** The rear of the cab roofs, the ends of the well between them. */
export const WELL_X = 5.45;
export const WELL_FLOOR = 3.78;
const LIP: P2 = [1.17, 4.04];
export const WINDOW = { x0: 5.77, foot: 7.0, head: 6.6, y0: 2.9, y1: 3.6 } as const;

export interface Es277Paint {
  /** The number under the nose door (from 1971), or none. */
  number: string;
  /** The old number: cast figures on the face and the plates on the bonnet's sides. */
  plate: string;
  /** The old cast "RFE" beside it. */
  rfe: boolean;
  /** Renfe's emblem on the nose door. */
  emblem: boolean;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** A four-cornered facet turned to face away from `inner`. */
function quad(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, inner: Vec3): void {
  const u = sub(c, a), v = sub(d, b), o = sub(a, inner);
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const k = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
  const same = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6;
  const pts: Vec3[] = [];
  if (!same(a, b) && !same(b, c)) pts.push(a, b, c);
  if (!same(c, d) && !same(d, a)) pts.push(a, c, d);
  if (pts.length) m.facets(mat, pts, [n[0] * k, n[1] * k, n[2] * k]);
}

// --- the walls and the bonnet ------------------------------------------------------------------

/** The walls' lower edge by the distance from the middle; past the last entry the skirt's level foot. */
const FOOT: Table = [[1.65, 1.0], [2.65, 1.47], [2.9, 1.51], [7.85, 1.51], [8.25, 1.44], [8.58, 1.355], [8.9, 1.2], [9.05, 1.0], [9.14, 0.79], [9.22, 0.65]];
const footAt = (x: number): number => lerpTable(FOOT, Math.abs(x));
/** The face's centre line, leaning back as it rises. */
export const faceTip = (y: number): number => 9.61 - 0.09 * (y - 1.87);
/** The bonnet's stations off the centre, from the wall to the middle. */
const ZST: readonly number[] = [W, 1.462, 1.43, 1.37, 1.28, 1.17, 1.04, 0.9, 0.76, 0.62, 0.48, 0.35, 0.235, 0.095, 0];
const bow = (z: number): number => Math.sqrt(Math.max(0, 1 - (z / W) * (z / W)));
/** The bonnet's face at (z, y), on its facets. */
function faceX(z: number, y: number): number {
  const a = Math.min(W, Math.abs(z)), A = faceTip(y) - XS;
  let i = 1;
  while (i < ZST.length - 1 && a < ZST[i]!) i++;
  const [z0, z1] = [ZST[i - 1]!, ZST[i]!], t = (z0 - a) / (z0 - z1);
  return XS + A * (bow(z0) + (bow(z1) - bow(z0)) * t);
}
export const onFace: Place = (z, y, d) => [faceX(z, y) + d, y, z];
const FACE_BREAKS: readonly number[] = [...ZST.map((z) => -z), ...ZST.slice(0, -1).reverse()].sort((a, b) => a - b);

/** The yellow line's middle on the face by the distance off the centre; it ends at the nose door's sill. */
const VEE: Table = [[0, 1.6], [0.095, 1.745], [0.18, 1.9], [0.235, 1.96], [0.35, 2.06], [0.48, 2.17], [0.62, 2.275], [0.76, 2.345], [0.9, 2.4], [1.04, 2.45], [1.17, 2.49], [1.28, 2.52], [1.37, 2.545], [1.43, 2.56], [W, 2.565]];
const DOOR = { z: 0.21, y0: 1.87, y1: 2.75 } as const;
const VEE_HALF: Table = [[0, 0.125], [0.235, 0.1], [0.62, 0.08], [1.0, 0.07], [1.3, 0.065], [W, 0.065]];
const veeAt = (z: number): [number, number] => {
  const y = lerpTable(VEE, z), h = lerpTable(VEE_HALF, z);
  return [Math.max(DOOR.y0, y - h), Math.max(DOOR.y0, y + h)];
};

/** The bonnet's rounding over: [part of the way in to the ridge, height], at the cab, the corner and the face. */
const ROLL_CAB: P2[] = [[0, 3.0], [0.006, 3.07], [0.022, 3.13], [0.075, 3.205], [0.16, 3.28], [0.4, 3.37], [0.68, 3.44], [1, 3.47]];
const ROLL_CORNER: P2[] = [[0, 2.7], [0.01, 2.79], [0.04, 2.875], [0.095, 2.97], [0.2, 3.09], [0.42, 3.235], [0.68, 3.335], [1, 3.39]];
const ROLL_FACE: P2[] = [[0, 2.95], [0.01, 3.04], [0.03, 3.12], [0.065, 3.19], [0.13, 3.255], [0.32, 3.315], [0.6, 3.355], [1, 3.39]];
const RIDGE: Table = [[7.2, 3.47], [8.6, 3.39]];
const RIDGE_X = 8.6;
const mix = (a: P2[], b: P2[], t: number): P2[] => a.map((p, i): P2 => [p[0] + (b[i]![0] - p[0]) * t, p[1] + (b[i]![1] - p[1]) * t]);

interface Station { x: (y: number) => number; z: number; roll: P2[]; ridge: number }
const SIDE_X = [6.9, 7.2, 7.5, 7.85, 8.25, 8.58] as const;
function stations(): Station[] {
  const out: Station[] = SIDE_X.map((x) => ({ x: () => x, z: W, roll: mix(ROLL_CAB, ROLL_CORNER, Math.max(0, (x - 7.2) / (XS - 7.2))), ridge: x }));
  for (const z of ZST) {
    // from the corner's rounding to the face's by the way round the ellipse
    const t = Math.min(1, Math.max(0, (Math.acos(z / W) - 0.45) / 0.95));
    out.push({ x: (y) => XS + (faceTip(y) - XS) * bow(z), z, roll: mix(ROLL_CORNER, ROLL_FACE, t * t * (3 - 2 * t)), ridge: RIDGE_X });
  }
  return out;
}

/** One end's bonnet: the face and skirt from the walls' end round, and the top. */
function bonnet(m: MeshBuilder): void {
  const st = stations();
  const inner: Vec3 = [8.2, 2.2, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left half" : "right half", () => {
      const wall = (q: Station, y: number): Vec3 => [q.x(y), y, s * q.z];
      const up = (q: Station, k: number): Vec3 => {
        const [t, y] = q.roll[k]!, x = q.x(q.roll[0]![1]);
        if (k === q.roll.length - 1) return [q.ridge, lerpTable(RIDGE, q.ridge), 0];
        return [x + (q.ridge - x) * t, y, s * q.z * (1 - t)];
      };
      for (let j = 1; j < st.length; j++) {
        const a = st[j - 1]!, b = st[j]!;
        if (j > SIDE_X.length) {
          const foot = (q: Station) => { const x = q.x(1.2); return q.z > 1.33 ? footAt(x) : 0.65; };
          const [la, lb] = [veeAt(a.z), veeAt(b.z)];
          // the face between the skirt's foot and the line has a joint at the beam's height, so its facets stay flat
          const rows: Array<readonly [string, readonly [number, number], readonly [number, number]]> = [
            ["body", [foot(a), foot(b)], [Math.max(foot(a), 1.25), Math.max(foot(b), 1.25)]],
            ["body", [Math.max(foot(a), 1.25), Math.max(foot(b), 1.25)], [la[0], lb[0]]],
            ["line", [la[0], lb[0]], [la[1], lb[1]]],
            ["body", [la[1], lb[1]], [a.roll[0]![1], b.roll[0]![1]]],
          ];
          for (const [mat, lo, hi] of rows)
            if (hi[0] - lo[0] > 1e-6 || hi[1] - lo[1] > 1e-6) quad(m, mat, wall(a, lo[0]), wall(b, lo[1]), wall(b, hi[1]), wall(a, hi[0]), inner);
        }
        // the skirt's back where the arch leaves it open
        if (j >= SIDE_X.length && a.z > 1.29) {
          const back = (q: Station, y: number): Vec3 => { const p = wall(q, y); return [p[0] - 0.012, p[1], p[2] - s * 0.012]; };
          const foot = (q: Station) => (q.z > 1.33 ? footAt(q.x(1.2)) : 0.65);
          const [u, v] = [back(a, foot(a)), back(b, foot(b))];
          m.facets("frame", [u, v, back(b, 1.52), u, back(b, 1.52), back(a, 1.52)], [-1, 0, -s * 1.5]);
        }
        for (let k = 1; k < a.roll.length; k++) quad(m, "body", up(a, k - 1), up(b, k - 1), up(b, k), up(a, k), inner);
      }
    });
}

/** The cab front's foot and head at the wall, model x. */
const CAB_FOOT = 7.0;
const cabFront = (y: number): number => 7.27 - 0.45 * (y - 3.47);
const cabEdge = (y: number): number => cabFront(y) - 0.48;

/** One wall from end to end on the +z side, painted, the bonnets' and cabs' outline at its top. */
function wall(m: MeshBuilder): void {
  const tri = (mat: string, q: ReadonlyArray<P2>) => m.facets(mat, q.slice(2).flatMap((c, i): Vec3[] => [[q[0]![0], q[0]![1], W], [q[i + 1]![0], q[i + 1]![1], W], [c[0], c[1], W]]), [0, 0, 1]);
  const xs = [0, ...FOOT.map(([x]) => x).filter((x) => x < XS), XS];
  for (const e of [-1, 1])
    for (let i = 1; i < xs.length; i++) tri("body", [[e * xs[i - 1]!, footAt(xs[i - 1]!)], [e * xs[i]!, footAt(xs[i]!)], [e * xs[i]!, LINE[0]], [e * xs[i - 1]!, LINE[0]]]);
  tri("line", rect(-XS, LINE[0], XS, LINE[1]));
  for (const e of [-1, 1]) {
    tri("body", rect(Math.min(0, e * 7.2), LINE[1], Math.max(0, e * 7.2), 3.0));
    tri("body", [[e * 7.2, LINE[1]], [e * XS, LINE[1]], [e * XS, 2.7], [e * 7.2, 3.0]]);
    tri("body", [[0, 3.0], [e * CAB_FOOT, 3.0], [e * cabEdge(GUTTER), GUTTER], [0, GUTTER]]);
  }
}

// --- the cab and the roof ------------------------------------------------------------------------

/** The roof's half width by height. */
const HW: Table = [[3.0, W], [GUTTER, W], [3.7, 1.468], [3.78, 1.445], [3.87, 1.395], [3.95, 1.31], [4.04, 1.17], [4.09, 1.04], [4.13, 0.88], [4.17, 0.65], [CROWN, 0.2]];
/** The cab front's centre line: the lean, then the brow rounding back to the crown. */
const TIP: Table = [[3.0, cabFront(3.0)], [3.95, cabFront(3.95)], [4.04, 6.97], [4.09, 6.87], [4.13, 6.74], [4.17, 6.55], [CROWN, 6.0]];
const CAB_Z = [0, 0.13, 0.4, 0.7, 1.0, 1.25] as const;
const cabBow = (z: number): number => 0.27 * (z / 1.25) * (z / 1.25);
/** The cab front's plan at height y: [z, x] from the middle to the wall. */
function cabPlan(y: number): P2[] {
  const w = lerpTable(HW, y), x = lerpTable(TIP, y), zc = Math.min(1.25, w * 0.85), k = zc / 1.25;
  const out: P2[] = CAB_Z.map((z): P2 => [z * k, x - cabBow(z * k)]);
  for (const a of [22.5, 45, 67.5, 90]) { const t = (a * Math.PI) / 180; out.push([zc + (w - zc) * Math.sin(t), x - cabBow(zc) - 0.21 * (1 - Math.cos(t))]); }
  return out;
}
const onCab: Place = (z, y, d) => {
  const x = lerpTable(TIP, y), a = Math.abs(z);
  let i = 1;
  while (i < CAB_Z.length - 1 && a > CAB_Z[i]!) i++;
  const [z0, z1] = [CAB_Z[i - 1]!, CAB_Z[i]!];
  return [x - cabBow(z0) - ((cabBow(z1) - cabBow(z0)) * (a - z0)) / (z1 - z0) + d, y, z];
};

function cab(m: MeshBuilder): void {
  const ys = HW.map(([y]) => y), inner: Vec3 = [6.2, 3.0, 0];
  m.scope("cab shell", () => {
    for (let i = 1; i < ys.length; i++) {
      const [y0, y1] = [ys[i - 1]!, ys[i]!], lo = cabPlan(y0), hi = cabPlan(y1);
      for (const s of [-1, 1]) {
        const at = (p: P2, y: number): Vec3 => [p[1], y, s * p[0]];
        for (let k = 1; k < lo.length; k++) quad(m, "body", at(lo[k - 1]!, y0), at(lo[k]!, y0), at(hi[k]!, y1), at(hi[k - 1]!, y1), inner);
        // back along the roof to the well's end; the wall below the gutter is the side's
        const a = lo[lo.length - 1]!, b = hi[hi.length - 1]!;
        if (y0 >= GUTTER - 1e-9) quad(m, "body", [WELL_X, y0, s * a[0]], at(a, y0), at(b, y1), [WELL_X, y1, s * b[0]], inner);
      }
    }
    const top = cabPlan(CROWN), ring: Vec3[] = [...[...top].reverse().map(([z, x]): Vec3 => [x, CROWN, z]), ...top.slice(1).map(([z, x]): Vec3 => [x, CROWN, -z]), [WELL_X, CROWN, -top[top.length - 1]![0]], [WELL_X, CROWN, top[top.length - 1]![0]]];
    m.facets("body", ring.slice(2).flatMap((c, i): Vec3[] => [ring[0]!, ring[i + 1]!, c]), [0, 1, 0]);
  });
  m.scope("well end", () => {
    // the cab roof's arch over the well
    const arch = HW.filter(([y]) => y >= LIP[1] - 1e-9), pts: Vec3[] = [];
    const ring: Vec3[] = [[WELL_X, WELL_FLOOR, -LIP[0]], ...arch.map(([y, w]): Vec3 => [WELL_X, y, -w]), ...[...arch].reverse().map(([y, w]): Vec3 => [WELL_X, y, w]), [WELL_X, WELL_FLOOR, LIP[0]]];
    for (let i = 2; i < ring.length; i++) pts.push(ring[0]!, ring[i - 1]!, ring[i]!);
    m.facets("well", pts, [-1, 0, 0]);
  });
  m.scope("roof hatches", () => { for (const s of [-1, 1]) block(m, "roofG", 5.95, 6.32, 4.1, 4.225, ...side(s, 0.48, 0.8)); });
}

/** The machine room's roof: both shoulders to the lip, the well's walls and floor. */
function roof(m: MeshBuilder): void {
  const X = WELL_X, prof = HW.filter(([y]) => y >= GUTTER - 1e-9 && y <= LIP[1] + 1e-9);
  const strip = (mat: string, y0: number, z0: number, y1: number, z1: number, n: Vec3) => m.facets(mat, [[-X, y0, z0], [X, y0, z0], [X, y1, z1], [-X, y0, z0], [X, y1, z1], [-X, y1, z1]], n);
  m.scope("roof", () => {
    for (const s of [-1, 1]) {
      for (let i = 1; i < prof.length; i++) strip("roofG", prof[i - 1]![0], s * prof[i - 1]![1], prof[i]![0], s * prof[i]![1], [0, 0.6, s]);
      strip("well", WELL_FLOOR, s * LIP[0], LIP[1], s * LIP[0], [0, 0, -s]);
      block(m, "body", -5.6, 5.6, GUTTER - 0.015, GUTTER + 0.012, ...side(s, W - 0.02, W + 0.02));
      // the sheets' joints
      const at: Place = (x, t, d) => { const i = Math.min(prof.length - 2, Math.floor(t)), f = t - i; return [x, prof[i]![0] + (prof[i + 1]![0] - prof[i]![0]) * f + d * 0.7, s * (prof[i]![1] + (prof[i + 1]![1] - prof[i]![1]) * f + d)]; };
      const seams: Ring[] = [];
      for (const x of [-2.75, 0, 2.75]) for (let i = 0; i + 1 < prof.length; i++) seams.push(rect(x - 0.01, i, x + 0.01, i + 1));
      surfaceDecal(m, "seam", at, [0, 0.6, s], seams, 0.004);
    }
    m.facets("well", [[-X, WELL_FLOOR, -LIP[0]], [X, WELL_FLOOR, -LIP[0]], [X, WELL_FLOOR, LIP[0]], [-X, WELL_FLOOR, -LIP[0]], [X, WELL_FLOOR, LIP[0]], [-X, WELL_FLOOR, LIP[0]]], [0, 1, 0]);
  });
}

/** The dark return along the arches, the floor over the bogies and the skirt's back. */
function under(m: MeshBuilder): void {
  const pts = [0, ...FOOT.map(([x]) => x).filter((x) => x < XS), XS];
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!];
        quad(m, "frame", [e * a, footAt(a), s * W], [e * b, footAt(b), s * W], [e * b, footAt(b), s * 1.1], [e * a, footAt(a), s * 1.1], [e * 5, 4, 0]);
      }
    }
  block(m, "frame", -8.8, 8.8, 1.49, 1.56, -1.4, 1.4);
  // the skirt filled behind its plate
  for (const e of [-1, 1]) {
    const q = [1.3, 1.17, 0.9, 0.62, 0.35, 0].map((z): [number, number] => [XS + (faceTip(1.5) - XS) * bow(z) - 0.01, z]);
    const ring: Ring = [...q, ...q.slice(0, -1).reverse().map(([x, z]): [number, number] => [x, -z]), [8.95, -1.3], [8.95, 1.3]].map(([x, z]): [number, number] => [e * x!, z!]);
    if (e < 0) ring.reverse();
    m.prism("frame", ring, 0.655, 1.52);
    m.cap("frame", ring, 0.655, false);
  }
  // the middle's frame behind the valance
  block(m, "frame", -1.6, 1.6, 1.0, 1.5, -1.2, 1.2);
}

export function es277Shell(m: MeshBuilder): void {
  m.scope("right wall", () => wall(m));
  m.scope("left wall", () => m.turned(0, () => wall(m)));
  roof(m);
  m.scope("underside", () => under(m));
}

// --- the ends' fittings ----------------------------------------------------------------------------

const FACE_N: Vec3 = [1, 0, 0];
const disc = (m: MeshBuilder, mat: string, x: number, z: number, y: number, r: number, n: number) => surfaceDecal(m, mat, (u, v, d) => [x + d, v, u], FACE_N, [ngon(n, r, 0, z, y)], 0);

/** The headlamp: its casing out of the bonnet's top, a slim black rim round a wide clear reflector. */
function headlamp(m: MeshBuilder): void {
  const y = 3.07, ring = (r: number) => ngon(16, r, 0, 0, y);
  m.scope("casing", () => m.sweep("body", "x", ring(0.235), 9.05, ring(0.24), 9.5, false));
  m.scope("rim", () => { m.sweep("rubber", "x", ring(0.262), 9.49, ring(0.262), 9.575, false); disc(m, "rubber", 9.575, 0, y, 0.262, 16); });
  m.scope("reflector", () => { disc(m, "reflector", 9.583, 0, y, 0.222, 16); });
  m.scope("lens", () => { disc(m, "lampHead", 9.59, 0, y, 0.196, 16); });
  m.scope("bulb", () => { disc(m, "steel", 9.596, 0, y, 0.035, 8); });
  for (const s of [-1, 1]) block(m, "rubber", 9.5, 9.56, y - 0.03, y + 0.03, ...side(s, 0.25, 0.3));
}

/** A lamp at the front of a round pod standing out of the bonnet. */
function pod(m: MeshBuilder, z: number, y: number, back: number, front: number): void {
  const ring = (r: number) => ngon(12, r, 0, z, y);
  m.sweep("body", "x", ring(0.152), back, ring(0.136), front - 0.05, false);
  disc(m, "body", front - 0.05, z, y, 0.136, 12);
  m.scope("rim", () => { boss(m, "rubber", "x", ring(0.1), front - 0.055, front); });
  m.scope("lens", () => disc(m, "lampHead", front + 0.005, z, y, 0.076, 12));
}

/** Renfe's round emblem about (0, y): the ring, the bar and the two half arrows. */
function emblem(y: number): Ring[] {
  const out: Ring[] = [], N = 16, r0 = 0.105, r1 = 0.132;
  for (let i = 0; i < N; i++) {
    const [a, b] = [(2 * Math.PI * i) / N, (2 * Math.PI * (i + 1)) / N];
    out.push([[r0 * Math.cos(a), y + r0 * Math.sin(a)], [r1 * Math.cos(a), y + r1 * Math.sin(a)], [r1 * Math.cos(b), y + r1 * Math.sin(b)], [r0 * Math.cos(b), y + r0 * Math.sin(b)]]);
  }
  out.push([[-0.1, y - 0.01], [0.1, y - 0.01], [0.1, y + 0.01], [-0.1, y + 0.01]]);
  out.push([[-0.09, y + 0.022], [0.0, y + 0.022], [0.075, y + 0.075]], [[0.09, y - 0.022], [0.0, y - 0.022], [-0.075, y - 0.075]]);
  return out;
}

function face(m: MeshBuilder, p: Es277Paint): void {
  m.scope("headlamp", () => headlamp(m));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left lamps" : "right lamps", () => {
      m.scope("upper lamp", () => pod(m, s * 0.985, 2.905, 9.02, 9.49));
      m.scope("lower lamp", () => pod(m, s * 0.985, 1.67, 9.3, 9.65));
      m.scope("reflector", () => surfacePanel(m, "lampRed", onFace, FACE_N, rect(s * 0.58 - 0.065, 1.55, s * 0.58 + 0.065, 1.605), -0.02, 0.045, FACE_BREAKS));
      m.scope("jumper sockets", () => {
        surfacePanel(m, "socket", onFace, FACE_N, rect(s * 0.45 - 0.16, 2.44, s * 0.45 + 0.16, 2.6), -0.02, 0.03, FACE_BREAKS);
        for (const z of [s * 0.45 - 0.08, s * 0.45 + 0.08]) {
          const x = faceX(z, 2.5) + 0.075;
          m.prism("socket", ngon(8, 0.062, 0, x, z), 2.38, 2.54, false);
          m.cap("frame", ngon(8, 0.062, 0, x, z), 2.38, false);
          m.loft("socket", ngon(8, 0.062, 0, x, z), 2.54, ngon(8, 0.03, 0, x, z), 2.585);
        }
        const z = s * 0.45 + (s > 0 ? -0.17 : 0.17);
        m.rod("body", [faceX(z, 2.4) + 0.025, 2.42, z], [faceX(z, 2.2) + 0.025, 2.2, z], 0.014, 5);
      });
      m.scope("hand rod", () => m.rod("steel", [faceX(1.14, 1.4) + 0.05, 1.22, s * 1.14], [faceX(1.14, 1.4) + 0.05, 1.62, s * 1.14], 0.014, 5));
    });
  m.scope("nose door", () => {
    const { z, y0, y1 } = DOOR, k = 0.013;
    for (const q of [rect(-z, y1 - k, z, y1), rect(-z, y0, z, y0 + k), rect(-z, y0 + k, -z + k, y1 - k), rect(z - k, y0 + k, z, y1 - k)]) surfacePanel(m, "seam", onFace, FACE_N, q, -0.004, 0.005, FACE_BREAKS);
    // hinges on the viewer's right, a bracket by the latch
    for (const y of [1.98, 2.46]) surfacePanel(m, "body", onFace, FACE_N, rect(-z - 0.07, y, -z + 0.04, y + 0.045), -0.01, 0.025, FACE_BREAKS);
    surfacePanel(m, "lampRed", onFace, FACE_N, rect(0.02, 2.5, 0.13, 2.55), -0.01, 0.04, FACE_BREAKS);
  });
  m.scope("steps", () => {
    for (const [z, y] of [[0.42, 2.8], [0.8, 2.19]] as const) block(m, "body", faceX(z, y) - 0.03, faceX(z, y) + 0.075, y, y + 0.02, z - 0.09, z + 0.09);
  });
  m.scope("lettering", () => {
    const d = 0.008, nrm = FACE_N, h = 0.165;
    const text = (mat: string, tris: Array<[number, number]>) => m.facets(mat, tris.map(([u, v]) => onFace(u, v, d)), nrm);
    if (p.rfe) {
      // "R" with a small "FE" raised over a bar, on the viewer's left
      const style = { weight: 0.15 }, u0 = 0.93, wr = wordWidth("R", h, style), hf = h * 0.52, u1 = u0 - wr - 0.03, wf = wordWidth("FE", hf, style);
      text("relief", letters("R", u0, 1.9, h, true, style));
      text("relief", letters("FE", u1, 1.9 + h - hf, hf, true, style));
      surfaceDecal(m, "relief", onFace, nrm, [rect(u1 - wf * 0.6, 1.905, u1, 1.922)], d);
    }
    const figures = (mat: string, t: string, z: number, v: number, hh: number) => {
      const w = hh * 0.52, gap = hh * 0.17;
      text(mat, lettering(t, z + letteringWidth(t, w, gap) / 2, v, hh, w, gap, true));
    };
    figures("relief", p.plate, -0.72, 1.9, h);
    if (p.number) {
      const hh = 0.1, w = hh * 0.52, half = letteringWidth(p.number, w, hh * 0.17) / 2;
      figures("line", p.number, 0, 1.59, hh);
      surfaceDecal(m, "line", onFace, nrm, [rect(-half, 1.555, -0.095, 1.568), rect(-0.095, 1.555, 0, 1.568), rect(0, 1.555, 0.095, 1.568), rect(0.095, 1.555, half, 1.568)], d);
    }
    if (p.emblem) surfaceDecal(m, "line", onFace, nrm, emblem(2.27), d);
  });
}

/** The two broad screens under the brow, their wipers, the horns over them. */
function screens(m: MeshBuilder): void {
  const breaks = [...CAB_Z.map((z) => -z), ...CAB_Z.slice(1)].sort((a, b) => a - b);
  /** One pane's outline, inset by k; the corners rounded, the outer ones widely. */
  const pane = (s: number, k: number): Ring => {
    const c: Array<readonly [number, number, number]> = [[0.13 + k, 3.54 + k, 0.07], [1.235 - k, 3.325 + k * 1.1, 0.13], [1.235 - k, 3.755 - k, 0.17], [0.13 + k, 3.925 - k * 1.1, 0.07]];
    const out: Ring = [];
    for (let i = 0; i < 4; i++) {
      const [a, b, d] = [c[(i + 3) % 4]!, c[i]!, c[(i + 1) % 4]!], r = Math.max(0.03, b[2] - k);
      const to = (q: readonly [number, number, number]): P2 => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]); return [(q[0] - b[0]) / l, (q[1] - b[1]) / l]; };
      const [u, v] = [to(a), to(d)];
      for (let j = 0; j <= 3; j++) { const t = j / 3, A = (1 - t) * (1 - t), B = t * t; out.push([b[0] + r * (u[0] * A + v[0] * B), b[1] + r * (u[1] * A + v[1] * B)]); }
    }
    return s > 0 ? out : out.map(([z, y]): [number, number] => [-z, y]).reverse();
  };
  const n: Vec3 = [1, 0.4, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left screen" : "right screen", () => {
      m.scope("frame", () => surfacePanel(m, "rubber", onCab, n, pane(s, 0), -0.02, 0.014, breaks));
      m.scope("glass", () => surfacePanel(m, "glass", onCab, n, pane(s, 0.02), 0, 0.02, breaks));
      m.scope("wiper", () => { const a = onCab(s * 0.86, 3.78, 0.035), b = onCab(s * 0.98, 3.48, 0.035); m.rod("wiper", a, b, 0.009, 4); block(m, "wiper", a[0] - 0.04, a[0] + 0.02, a[1] - 0.02, a[1] + 0.03, a[2] - 0.02, a[2] + 0.02); });
    });
  m.scope("brow", () => {
    // the drip strip over both screens
    for (const s of [-1, 1]) {
      const zs = [0.0, 0.13, 0.4, 0.7, 1.0, 1.25], y = (z: number) => 3.975 - 0.155 * z - (z > 1.1 ? 0.06 : 0);
      for (let i = 1; i < zs.length; i++) m.rod("body", onCab(s * zs[i - 1]!, y(zs[i - 1]!), 0.008), onCab(s * zs[i]!, y(zs[i]!), 0.008), 0.014, 4, i === zs.length - 1);
    }
  });
  m.scope("horns", () => {
    for (const [z, x] of [[0.09, 7.24], [-0.09, 7.14]] as const) {
      const ring = (r: number) => ngon(8, r, 0, z, 4.13);
      m.sweep("horn", "x", ring(0.028), x - 0.3, ring(0.03), x - 0.12);
      m.sweep("horn", "x", ring(0.03), x - 0.12, ring(0.068), x);
      block(m, "horn", x - 0.28, x - 0.22, 4.0, 4.13, z - 0.02, z + 0.02);
    }
  });
}

/** One end, the +x one; the other is it turned round. */
export function es277End(m: MeshBuilder, p: Es277Paint): void {
  m.scope("bonnet", () => bonnet(m));
  m.scope("cab", () => cab(m));
  m.scope("screens", () => screens(m));
  m.scope("face", () => face(m, p));
}

// --- a side's fittings -------------------------------------------------------------------------------

const onWall: Place = (x, y, d) => [x, y, W + d];
const SIDE_N: Vec3 = [0, 0, 1];

function louvre(m: MeshBuilder, x0: number, x1: number, y0: number, y1: number, count: number): void {
  m.scope("frame", () => surfacePanel(m, "body", onWall, SIDE_N, rect(x0, y0, x1, y1), -0.01, 0.018));
  surfaceDecal(m, "louvre", onWall, SIDE_N, [rect(x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03)], 0.021);
  m.scope("slats", () => {
    const pitch = (y1 - y0 - 0.06) / count;
    // each slat leans out at its foot
    for (let i = 0; i < count; i++) {
      const y = y0 + 0.03 + i * pitch;
      const a: Vec3[] = [[x0 + 0.03, y + 0.004, W + 0.034], [x1 - 0.03, y + 0.004, W + 0.034], [x1 - 0.03, y + pitch * 0.62, W + 0.023], [x0 + 0.03, y + pitch * 0.62, W + 0.023]];
      m.facets("slat", [a[0]!, a[1]!, a[2]!, a[0]!, a[2]!, a[3]!], [0, 0.2, 1]);
    }
  });
}

/** A cab's side window: the slider and the raked quarter light ahead of it in one frame; e: which end. */
function cabWindow(m: MeshBuilder, e: number): void {
  const q = (pts: ReadonlyArray<P2>): Ring => (e > 0 ? pts.map(([x, y]): [number, number] => [x, y]) : [...pts].reverse().map(([x, y]): [number, number] => [-x, y]));
  const { x0, foot, head, y0, y1 } = WINDOW;
  m.scope("frame", () => surfacePanel(m, "body", onWall, SIDE_N, q([[x0, y0], [foot, y0], [head, y1], [x0, y1]]), -0.01, 0.02));
  m.scope("slider", () => surfacePanel(m, "glass", onWall, SIDE_N, q([[5.85, 2.96], [6.36, 2.96], [6.36, 3.55], [5.85, 3.55]]), 0, 0.027));
  m.scope("quarter light", () => surfacePanel(m, "glass", onWall, SIDE_N, q([[6.47, 2.96], [6.9, 2.96], [6.565, 3.55], [6.47, 3.55]]), 0, 0.027));
  m.scope("sill", () => block(m, "steel", ...side(e, 5.8, 6.42), 2.925, 2.945, W, W + 0.04));
  m.scope("mirror", () => {
    // oval, on an arm ahead of the slider
    const x = e * 6.5, ring = roundRect(x - 0.075, x + 0.075, 3.08, 3.42, 0.07, 3);
    surfacePanel(m, "body", (u, v, d) => [u, v, 1.5 + d], SIDE_N, ring, 0, 0.035);
    for (const y of [3.15, 3.38]) m.rod("steel", [e * 6.57, y, W + 0.01], [x, y, 1.52], 0.011, 4);
  });
}

/** The +z side as 7766 and 7702 show it, the +x cab on the right; the other side is it turned round. */
export function es277Side(m: MeshBuilder, p: Es277Paint): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab window" : "rear cab window", () => cabWindow(m, e));
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front number plate" : "rear number plate", () => {
      const u = e * 7.8, h = 0.095, w = Math.min(h * 0.52, 0.3 / (p.plate.length * 1.33)), gap = w * 0.33;
      surfacePanel(m, "relief", onWall, SIDE_N, roundRect(u - 0.2, u + 0.2, 2.655, 2.81, 0.05, 2), -0.01, 0.014);
      surfacePanel(m, "plateDark", onWall, SIDE_N, roundRect(u - 0.185, u + 0.185, 2.67, 2.795, 0.04, 2), 0, 0.019);
      m.facets("figure", lettering(p.plate, u - letteringWidth(p.plate, w, gap) / 2, 2.7325 - h / 2, h, w, gap, false).map(([a, b]) => onWall(a, b, 0.024)), SIDE_N);
    });
  m.scope("bonnet louvre", () => louvre(m, 8.19, 8.7, 1.87, 2.42, 9));
  m.scope("wide grille", () => louvre(m, 2.16, 3.49, 2.65, 3.5, 17));
  m.scope("narrow grille", () => louvre(m, -3.45, -3.03, 2.65, 3.5, 17));
  m.scope("low grilles", () => { for (let i = 0; i < 3; i++) m.scope(`grille ${i + 1}`, () => louvre(m, -1.64 + i * 1.267, -0.385 + i * 1.267, 1.82, 2.22, 7)); });
  m.scope("red plates", () => {
    for (const [x, w] of [[-4.62, 0.37], [0.2, 0.3], [4.6, 0.27]] as const) {
      surfacePanel(m, "red", onWall, SIDE_N, rect(x - w, 2.93, x + w, 3.17), -0.01, 0.018);
      surfaceDecal(m, "relief", onWall, SIDE_N, [rect(x - w * 0.8, 3.02, x + w * 0.8, 3.08)], 0.022);
    }
  });
  m.scope("machine room door", () => {
    const [x0, x1, y0, y1] = [-2.45, -1.68, 1.4, 3.46], k = 0.016;
    for (const q of [rect(x0, y0, x1, y0 + k), rect(x0, y1 - k, x1, y1), rect(x0, y0 + k, x0 + k, y1 - k), rect(x1 - k, y0 + k, x1, y1 - k)]) surfacePanel(m, "seam", onWall, SIDE_N, q, -0.004, 0.005);
    surfacePanel(m, "steel", onWall, SIDE_N, rect(x0 + 0.06, 2.28, x0 + 0.1, 2.44), -0.005, 0.035);
    // the shade over it and the tall handrails either side
    block(m, "body", x0 + 0.02, x1 - 0.02, 3.5, 3.53, W - 0.01, W + 0.045);
    for (const x of [x0 - 0.05, x1 + 0.05]) {
      m.prism("body", ngon(6, 0.015, 0, x, W + 0.04), 1.45, 3.24);
      for (const y of [1.47, 2.34, 3.2]) block(m, "body", x - 0.012, x + 0.012, y, y + 0.024, W - 0.01, W + 0.03);
    }
  });
}
