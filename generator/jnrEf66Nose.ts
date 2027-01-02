// The JNR EF66's nose (jnrEf66.ts): the two planes that meet in a keel down the middle, the
// swept windscreen with its quarter panes, the cab roof with its hood, the lamp housings, the
// grille, the plate on its wedge and what stands under the body's edge. One end is drawn
// toward +X; the other is the same end turned round.
//
// Measured by four cameras solved together over 130 points, 1.2 - 2.1 px off (EF66 27 side on and
// three-quarter, EF66 11, EF66 35; assets/jnr-ef66/SOURCES.md), metres from the middle and the rail:
//
// - the keel: body edge 8.30 at 1.25, brow 8.55 at 2.585 (the foremost line: the face leans
//   back both below and above it), windscreen foot 8.13 at 2.95, head 7.755 at 3.53;
// - in plan the brow sweeps back 0.30 m in the first metre, then rounds to the full width 0.8 m
//   behind the tip; the windscreen's pillar stands at 7.89 (foot) and 7.53 (head), 1.28 / 1.15 m out;
// - EF66 27's hood reaches 8.10, a third of a metre ahead of the windscreen's head, and runs on as
//   the gutter along the cab side at 3.49; EF66 20 was built without it: its roof ends in a lip;
// - lamp housings 0.98 - 1.35 out, 1.565 - 2.155 up; lamps at 1.158 out, 1.976 and 1.72 up;
//   grille 1.73 - 1.96; number plate 2.305 - 2.495 on a wedge 1.34 wide, its point at 2.22.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { roundRect } from "./czElectricKit.ts";
import { pipe } from "./es269Body.ts";
import { letters, wordWidth } from "./letters.ts";
import { block } from "./vehicleParts.ts";
import { drawSkin, joinSkin, paintSkin, type P2, type Piece, type SkinTri } from "./jnrEf66Skin.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The nose starts here; the body between the two noses is a plain section. */
export const JOIN = 7.1;
export const TIP = 8.55;
/** The body's edge, the crease the upper walls lean in from, the walls' top along the body and in the cab. */
export const Y0 = 1.25;
export const CREASE = 2.8;
export const WALL_TOP = 3.345;
export const CAB_TOP = 3.447;
export const HALF_WIDTH = 1.4;
/** The cab roof's rear end; behind it the roof falls to the body's. */
export const CAB_REAR = 6.62;
/** Half the length over the couplers. */
export const HALF = 9.1;

/** The half width at height y: upright to the crease, leaning in above it. */
export const sideZ = (y: number): number => (y <= CREASE ? HALF_WIDTH : HALF_WIDTH - (y - CREASE) * 0.205);

export interface NosePaint {
  number: string;
  /** The body's colour, the hood's rim, the cab roof, the plate's wedge, the skirt, the lamp housings and the panel in them. */
  body: string;
  rim: string;
  cabRoof: string;
  wedge: string;
  skirt: string;
  pod: string;
  podPanel: string;
  /** The guard round the lamps and the lower rail. */
  rail: string;
  guard: string;
  /** The side's stripe, where it runs on over the lamp housings. */
  stripe?: { mat: string; y: P2 };
  /** EF66 21 and later: the hood over the windscreens. */
  hood: boolean;
  /** Paint over the nose: convex outlines in (t, v); t as in `faceAt`, v the height (see ROWS). */
  fields: ReadonlyArray<{ mat: string; pts: readonly P2[] }>;
}

// --- flat geometry ------------------------------------------------------------------------

/** The part of the convex outline `poly` inside the convex outline `ring`. */
export function clipConvex(poly: readonly P2[], ring: readonly P2[]): P2[] {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; area += a[0] * b[1] - b[0] * a[1]; }
  const turn = area >= 0 ? 1 : -1;
  let out: P2[] = poly.map((p): P2 => [p[0], p[1]]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    const inside = (p: P2): number => turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const next: P2[] = [];
    for (let k = 0; k < out.length; k++) {
      const p = out[k]!, q = out[(k + 1) % out.length]!;
      const dp = inside(p), dq = inside(q);
      if (dp >= 0) next.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const f = dp / (dp - dq); next.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    }
    out = next;
    if (out.length < 3) return [];
  }
  return out;
}

/** A flat convex outline drawn once, facing along n. */
export function sheet(m: MeshBuilder, mat: string, q: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < q.length; i++) pts.push(q[0]!, q[i]!, q[i + 1]!);
  m.facets(mat, pts, n);
}

/** An upright prism over a plan outline of either winding, closed above and below. */
export function solid(m: MeshBuilder, mat: string, plan: Ring, y0: number, y1: number): void {
  let area = 0;
  for (let i = 0; i < plan.length; i++) { const a = plan[i]!, b = plan[(i + 1) % plan.length]!; area += a[0] * b[1] - b[0] * a[1]; }
  const r: Ring = area < 0 ? plan : [...plan].reverse();
  m.prism(mat, r, y0, y1);
  m.cap(mat, r, y0, false);
}

const lerp = (t: Table, y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
  }
  return t[t.length - 1]![1];
};
const mirror = (p: Vec3, s: number): Vec3 => [p[0], p[1], s * p[2]];

// --- the nose's surface --------------------------------------------------------------------

/** The brow's plan, half of it: metres behind the tip and out from the middle; the last node is the join. */
const PLAN: ReadonlyArray<P2> = [[0, 0], [0.18, 0.6], [0.3, 1.0], [0.352, 1.2], [0.43, 1.3], [0.56, 1.365], [0.8, 1.4], [TIP - JOIN, 1.4]];
/** How far the face has fallen back below the brow, and how much of that each node follows. */
const LEAN: Table = [[Y0, 0.25], [1.61, 0.178], [1.987, 0.1], [2.585, 0]];
const FOLLOW = [1, 1, 1, 1, 1, 0.8, 0.4, 0];
/** The windscreens' foot and head, node by node. */
const FOOT: readonly Vec3[] = [[8.13, 2.955, 0], [8.02, 2.902, 0.62], [7.945, 2.867, 1.0], [7.892, 2.844, 1.278], [7.8, 2.834, 1.335], [7.62, 2.822, 1.368], [7.17, 2.806, 1.394], [JOIN, CREASE, 1.4]];
const HEAD: readonly Vec3[] = [[7.755, 3.527, 0], [7.645, 3.488, 0.58], [7.58, 3.46, 0.95], [7.534, 3.443, 1.152], [7.45, 3.443, 1.2], [7.33, 3.444, 1.235], [7.17, 3.446, 1.26], [JOIN, CAB_TOP, sideZ(CAB_TOP)]];
/** The shelf between the brow and the windscreens: how far back and up each row lies. */
const SHELF: ReadonlyArray<P2> = [[0.08, 0.19], [0.23, 0.43], [0.46, 0.69]];
/** Each row's height label: real heights up to the brow, the foot 2.85, the head 3.45. */
export const V_BROW = 2.585, V_FOOT = 2.85, V_HEAD = 3.45;
const PODS: P2 = [1.56, 2.16];
const LAST = PLAN.length - 1;

export const lean = (y: number): number => lerp(LEAN, y);
/** The face's x below the brow at z and height y. */
export function faceX(z: number, y: number): number {
  const a = Math.abs(z);
  for (let i = 1; i < PLAN.length; i++) {
    const p = PLAN[i - 1]!, q = PLAN[i]!;
    if (a <= q[1] + 1e-9 && q[1] > p[1]) {
      const f = (a - p[1]) / (q[1] - p[1]);
      return TIP - (p[0] + (q[0] - p[0]) * f) - lean(y) * (FOLLOW[i - 1]! + (FOLLOW[i]! - FOLLOW[i - 1]!) * f);
    }
  }
  return JOIN;
}

interface Row { v: number; pts: Vec3[] }
function noseRows(): Row[] {
  const flat = (y: number): Row => ({ v: y, pts: PLAN.map((p, j): Vec3 => [TIP - p[0] - FOLLOW[j]! * lean(y), y, p[1]]) });
  const brow = flat(V_BROW);
  const shelf = SHELF.map(([back, up]): Row => ({
    v: V_BROW + (V_FOOT - V_BROW) * up,
    pts: brow.pts.map((p, j): Vec3 => { const q = FOOT[j]!; return [p[0] + (q[0] - p[0]) * back, p[1] + (q[1] - p[1]) * up, p[2] + (q[2] - p[2]) * back]; }),
  }));
  return [flat(Y0), flat(PODS[0]), flat(PODS[1]), brow, ...shelf, { v: V_FOOT, pts: [...FOOT] }, { v: V_HEAD, pts: [...HEAD] }];
}

/** The nose's facets in (t, v) labels: t counts PLAN's nodes, negative on the left. */
function noseFacets(l: NosePaint): Piece[] {
  const rows = noseRows(), out: Piece[] = [];
  for (const s of [-1, 1])
    for (let r = 1; r < rows.length; r++)
      for (let j = 0; j < LAST; j++) {
        const lo = rows[r - 1]!, hi = rows[r]!;
        // the lamp housings fill these cells
        if (Math.abs(lo.v - PODS[0]) < 1e-9 && j >= 2 && j <= 3) continue;
        const at = [lo.pts[j]!, lo.pts[j + 1]!, hi.pts[j + 1]!, hi.pts[j]!].map((p) => mirror(p, s));
        const uv: P2[] = [[s * j, lo.v], [s * (j + 1), lo.v], [s * (j + 1), hi.v], [s * j, hi.v]];
        for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]] as const) out.push(facet(r === rows.length - 1 ? "frameSilver" : l.body, [uv[a]!, uv[b]!, uv[c]!], [at[a]!, at[b]!, at[c]!]));
      }
  return out;
}
function facet(mat: string, uv: P2[], at: Vec3[]): Piece {
  const A = at[0]!, B = at[1]!, C = at[2]!, a = uv[0]!, b = uv[1]!, c = uv[2]!;
  const u: Vec3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w: Vec3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
  const n: Vec3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const out = n[0] * (A[0] - 5) + n[2] * A[2] >= 0 ? 1 : -1;
  const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const place = (p: P2): Vec3 => {
    const g = ((p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1])) / det;
    const h = ((b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1])) / det;
    return [A[0] + g * u[0] + h * w[0], A[1] + g * u[1] + h * w[1], A[2] + g * u[2] + h * w[2]];
  };
  return { mat, pts: uv, place, n: [n[0] * out, n[1] * out, n[2] * out] };
}

/** The whole painted nose, panes and all: one layer, its pieces sharing their vertices. */
export function noseSkin(l: NosePaint): SkinTri[] {
  let skin = noseFacets(l);
  for (const f of l.fields) skin = paintSkin(skin, f.mat, f.pts);
  const v0 = V_FOOT + 0.05, v1 = V_HEAD - 0.035;
  for (const s of [-1, 1]) {
    skin = paintSkin(skin, "cabGlass", [[s * 0.07, v0], [s * 2.84, v0], [s * 2.82, v1], [s * 0.075, v1]]);
    skin = paintSkin(skin, "cabGlass", [[s * 3.5, v0], [s * 6, v0], [s * 6, v1], [s * 3.8, v1]]);
  }
  // the body's wall has a vertex at its top on the join
  const vTop = V_FOOT + ((V_HEAD - V_FOOT) * (WALL_TOP - CREASE)) / (CAB_TOP - CREASE);
  return joinSkin(skin, [-1, 1].map((s) => ({ p: [s * LAST, vTop] as P2, at: [JOIN, WALL_TOP, s * sideZ(WALL_TOP)] as Vec3 })));
}

/** The node label t of a point z out on the face, or x along the cab side. */
export function tAtZ(z: number): number {
  const a = Math.abs(z), s = z < 0 ? -1 : 1;
  for (let i = 1; i < PLAN.length; i++) if (a <= PLAN[i]![1]) return s * (i - 1 + (a - PLAN[i - 1]![1]) / (PLAN[i]![1] - PLAN[i - 1]![1]));
  return s * LAST;
}
export function tAtX(x: number, y: number): number {
  for (let i = 1; i < PLAN.length; i++) {
    const a = TIP - PLAN[i - 1]![0] - FOLLOW[i - 1]! * lean(y), b = TIP - PLAN[i]![0] - FOLLOW[i]! * lean(y);
    if (x >= b) return i - 1 + (a - x) / (a - b);
  }
  return LAST;
}

// --- one end ---------------------------------------------------------------------------------

/** One end of the locomotive, toward +X. */
export function drawNose(m: MeshBuilder, l: NosePaint): void {
  m.scope("nose", () => {
    drawSkin(m, noseSkin(l));
    // the floor under it
    for (const s of [-1, 1]) sheet(m, "underDark", [[JOIN, Y0, 0], ...PLAN.map((p, j): Vec3 => [TIP - p[0] - FOLLOW[j]! * lean(Y0), Y0, s * p[1]])], [0, -1, 0]);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      // a wiper from the sill of each pane, its blade upright across the arm's end
      const foot: Vec3 = [8.02, 2.935, s * 0.66], tip: Vec3 = [7.89, 3.2, s * 0.34];
      m.rod("wiper", foot, tip, 0.012, 4);
      m.rod("wiper", [7.965, 3.08, s * 0.33], [7.815, 3.35, s * 0.37], 0.01, 4);
      // the rail on the shelf, ahead of the panes
      m.rod(l.body, [8.2, 2.92, s * 0.02], [8.04, 2.86, s * 0.85], 0.014, 4);
    }
  });
  m.scope("cab roof", () => cabRoof(m, l));
  m.scope("lamp housings", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right housing" : "left housing", () => lampHousing(m, l, s)); });
  m.scope("grille", () => grille(m));
  m.scope("number plate", () => numberPlate(m, l));
  m.scope("rails", () => rails(m, l));
  m.scope("under the nose", () => underNose(m, l));
}

// --- the cab roof and its hood -----------------------------------------------------------------

/** The rim's lower edge with the hood, node by node, and where the cab ends. */
const HOOD: readonly Vec3[] = [[8.1, 3.53, 0], [8.0, 3.527, 0.58], [7.9, 3.518, 0.93], [7.77, 3.508, 1.1], [7.6, 3.498, 1.205], [7.42, 3.49, 1.262], [7.26, 3.487, 1.287], [JOIN, 3.485, 1.3], [CAB_REAR, 3.485, 1.3]];
/** ... and without it: a lip just clear of the windscreen's frame. */
const LIP: readonly Vec3[] = [[7.845, 3.56, 0], [7.73, 3.525, 0.6], [7.66, 3.503, 0.98], [7.6, 3.49, 1.19], [7.49, 3.487, 1.25], [7.35, 3.485, 1.28], [7.21, 3.485, 1.294], [JOIN, 3.485, 1.3], [CAB_REAR, 3.485, 1.3]];
/** The flat crown's edge. */
const CROWN: readonly Vec3[] = [[7.25, 3.868, 0], [7.25, 3.862, 0.2], [7.24, 3.855, 0.33], [7.22, 3.85, 0.4], [7.19, 3.846, 0.43], [7.16, 3.843, 0.445], [7.13, 3.84, 0.45], [JOIN, 3.84, 0.45], [CAB_REAR, 3.84, 0.45]];
/** From the rim to the crown: how far in and up. */
const DOME: ReadonlyArray<P2> = [[0, 0], [0.25, 0.4], [0.55, 0.73], [0.8, 0.92], [1, 1]];
const RIM = 0.05;
/** The roof's half section where the cab roof has fallen to the body's: rim, rim's top, then toward the middle. */
const FALLEN: ReadonlyArray<P2> = [[1.3, 3.365], [1.3, 3.395], [1.12, 3.47], [0.9, 3.555], [0.7, 3.61], [0.45, 3.64], [0, 3.645]];
/** Where the body's own roof starts. */
export const ROOF_END = 6.25;

/** How the roof, its gutter and the walls' top fall from the cab's height to the body's: x and the share fallen. */
export const ROOF_FALL: ReadonlyArray<P2> = [[CAB_REAR, 0], [6.52, 0.14], [6.38, 0.8], [ROOF_END, 1]];

/** The cab roof's half section at its rear: the same points as FALLEN. */
function rearSection(): P2[] {
  const out: P2[] = [[1.3, 3.485]];
  for (const [f, h] of DOME) out.push([1.3 - 0.015 * (1 - f) - 0.85 * f, 3.485 + RIM + (3.84 - 3.485 - RIM) * h]);
  out.push([0, 3.868]);
  return out;
}

function cabRoof(m: MeshBuilder, l: NosePaint): void {
  const low = l.hood ? HOOD : LIP, K = low.length;
  const head: Vec3[] = [...HEAD, [CAB_REAR, CAB_TOP, sideZ(CAB_TOP)]];
  const up = (p: Vec3, f: number, h: number, c: Vec3): Vec3 => [p[0] + (c[0] - p[0]) * f - (p[0] > JOIN + 1e-6 ? 0.012 * (1 - f) : 0), p[1] + RIM + (c[1] - p[1] - RIM) * h, Math.max(0, p[2] - 0.015 * (1 - f) + (c[2] - p[2]) * f)];
  for (const s of [-1, 1]) {
    for (let j = 1; j < K; j++) {
      const a = low[j - 1]!, b = low[j]!;
      const q = (p: Vec3): Vec3 => mirror(p, s);
      // the hood's dark underside, from the panes' head out to the rim
      sheet(m, "browShade", [q(head[j - 1]!), q(head[j]!), q(b), q(a)], [0, -1, 0]);
      const out: Vec3 = [b[2] - a[2], 0.05, s * (a[0] - b[0])];
      const rows = DOME.map(([f, h]): [Vec3, Vec3] => [q(up(a, f, h, CROWN[j - 1]!)), q(up(b, f, h, CROWN[j]!))]);
      sheet(m, l.rim, [q(a), q(b), rows[0]![1], rows[0]![0]], out);
      for (let k = 1; k < rows.length; k++) {
        const r0 = rows[k - 1]!, r1 = rows[k]!;
        sheet(m, l.cabRoof, [r0[0], r0[1], r1[1], r1[0]], [out[0] * 0.3, 1, out[2] * 0.3]);
      }
      const top = rows[rows.length - 1]!;
      if (j < K - 1) sheet(m, l.cabRoof, [top[0], top[1], [JOIN, 3.868, 0]], [0, 1, 0]);
      else sheet(m, l.cabRoof, [top[0], top[1], [CAB_REAR, 3.868, 0], [JOIN, 3.868, 0]], [0, 1, 0]);
    }
    // behind the door the roof and its gutter fall in an S to the body's height
    const rear = rearSection();
    const at = (x: number, f: number): Vec3[] => rear.map((p, k): Vec3 => { const z = FALLEN[k]!; return [x, p[1] + (z[1] - p[1]) * f, s * (p[0] + (z[0] - p[0]) * f)]; });
    const fall = ROOF_FALL;
    for (let i = 1; i < fall.length; i++) {
      const A = at(fall[i - 1]![0], fall[i - 1]![1]), B = at(fall[i]![0], fall[i]![1]);
      const wall = (f: P2): Vec3 => { const y = CAB_TOP + (WALL_TOP - CAB_TOP) * f[1]; return [f[0], y, s * sideZ(y)]; };
      sheet(m, l.rim, [wall(fall[i - 1]!), wall(fall[i]!), B[0]!, A[0]!], [0, -1, 0]);
      for (let k = 1; k < A.length; k++) sheet(m, k === 1 ? l.rim : l.cabRoof, [A[k - 1]!, B[k - 1]!, B[k]!, A[k]!], k === 1 ? [0, 0, s] : [0, 1, s * 0.2]);
    }
  }
}

// --- the lamps, the grille, the plate -------------------------------------------------------------

function lampHousing(m: MeshBuilder, l: NosePaint, s: number): void {
  const Z0 = 0.975, Z1 = 1.35, [Y1, Y2] = [1.55, 2.17];
  const front = (y: number): number => 8.15 + ((y - Y1) / (Y2 - Y1)) * 0.1;
  const outer = roundRect(Z0, Z1, Y1, Y2, 0.07, 2), inner = roundRect(Z0 + 0.035, Z1 - 0.035, Y1 + 0.025, Y2 - 0.025, 0.05, 2);
  const back = 8.085, mid: P2 = [(Z0 + Z1) / 2, (Y1 + Y2) / 2];
  const P = (p: readonly number[], x: number): Vec3 => [x, p[1]!, s * p[0]!];
  for (let i = 0; i < outer.length; i++) {
    const k = (i + 1) % outer.length, a = outer[i]!, b = outer[k]!, c = inner[i]!, d = inner[k]!;
    const n: Vec3 = [0, (a[1] + b[1]) / 2 - mid[1], s * ((a[0] + b[0]) / 2 - mid[0])];
    sheet(m, l.pod, [P(a, front(a[1])), P(b, front(b[1])), P(b, 7.85), P(a, 7.85)], n);
    sheet(m, l.pod, [P(a, front(a[1])), P(b, front(b[1])), P(d, front(d[1])), P(c, front(c[1]))], [1, 0, 0]);
    sheet(m, l.podPanel, [P(c, front(c[1])), P(d, front(d[1])), P(d, back), P(c, back)], [0, -n[1], -n[2]]);
  }
  sheet(m, l.podPanel, inner.map((p) => P(p, back)), [1, 0, 0]);
  // the body's stripe runs on over the housing's flank
  if (l.stripe) sheet(m, l.stripe.mat, [[7.86, l.stripe.y[0], s * (Z1 + 0.004)], [8.12, l.stripe.y[0], s * (Z1 + 0.004)], [8.12, l.stripe.y[1], s * (Z1 + 0.004)], [7.86, l.stripe.y[1], s * (Z1 + 0.004)]], [0, 0, s]);
  // the headlamp over the tail lamp, each in its bright ring
  const disc = (r: number, y: number): Ring => ngon(14, r, Math.PI / 14, s * 1.158, y);
  const ring = (y: number, r: number, lens: string, rl: number): void => {
    m.sweep("rim", "x", disc(r, y), back - 0.02, disc(r, y), back + 0.045, false);
    sheet(m, "rim", disc(r, y).map((p): Vec3 => [back + 0.045, p[1]!, p[0]!]), [1, 0, 0]);
    sheet(m, lens, disc(rl, y).map((p): Vec3 => [back + 0.052, p[1], p[0]]), [1, 0, 0]);
  };
  ring(1.98, 0.098, "lampHead", 0.08);
  ring(1.72, 0.098, "lampRed", 0.066);
}

function grille(m: MeshBuilder): void {
  const z1 = 0.972;
  const half = (mat: string, y0: number, y1: number, proud: number, tail: number, s: number): void => {
    // a bar along one plane of the vee, standing off the face most at the keel
    const x = (z: number, y: number, d: number): number => faceX(z, y) + d;
    const a: Vec3 = [x(0, y0, proud), y0, 0], b: Vec3 = [x(z1, y0, tail), y0, s * z1], c: Vec3 = [x(z1, y1, tail), y1, s * z1], d: Vec3 = [x(0, y1, proud), y1, 0];
    sheet(m, mat, [a, b, c, d], [1, 0, 0]);
    if (proud > 0.02) {
      sheet(m, mat, [d, c, [x(z1, y1, 0), y1, s * z1], [x(0, y1, 0), y1, 0]], [0, 1, 0]);
      sheet(m, mat, [a, b, [x(z1, y0, 0), y0, s * z1], [x(0, y0, 0), y0, 0]], [0, -1, 0]);
    }
  };
  for (const s of [-1, 1]) {
    // the dark ground ends behind the top bar: a sliver over it would shimmer
    half("grilleDark", 1.735, 1.955, 0.012, 0.012, s);
    for (let i = 0; i < 4; i++) half("chrome", 1.772 + i * 0.053, 1.8 + i * 0.053, 0.05, 0.03, s);
    half("chromeDull", 1.735, 1.752, 0.05, 0.03, s);
  }
}

const PLATE_X = 8.645;
function numberPlate(m: MeshBuilder, l: NosePaint): void {
  const [y0, y1, hw] = [2.3, 2.505, 0.375];
  const foot: Vec3 = [faceX(0, 2.2) - 0.004, 2.2, 0], keel: Vec3 = [faceX(0, y1), y1 + 0.004, 0];
  for (const s of [-1, 1]) {
    const tip: Vec3 = [faceX(0.68, y1) - 0.004, y1, s * 0.68], A: Vec3 = [PLATE_X, y1, s * hw], B: Vec3 = [PLATE_X, y0, s * hw];
    sheet(m, l.wedge, [keel, tip, A, [PLATE_X, y1, 0]], [0, 1, 0]);
    sheet(m, l.wedge, [tip, A, B], [0.4, -0.1, s]);
    sheet(m, l.wedge, [tip, B, foot], [0.3, -1, s * 0.5]);
    sheet(m, l.wedge, [B, [PLATE_X, y0, 0], foot], [0.3, -1, 0]);
  }
  sheet(m, l.wedge, [[PLATE_X, y0, -hw], [PLATE_X, y0, hw], [PLATE_X, y1, hw], [PLATE_X, y1, -hw]], [1, 0, 0]);
  sheet(m, "plate", [[PLATE_X + 0.005, y0 + 0.014, -hw + 0.014], [PLATE_X + 0.005, y0 + 0.014, hw - 0.014], [PLATE_X + 0.005, y1 - 0.014, hw - 0.014], [PLATE_X + 0.005, y1 - 0.014, -hw + 0.014]], [1, 0, 0]);
  const h = 0.13, style = { weight: 0.17, width: 0.6 }, w = wordWidth(l.number, h, style);
  m.facets("plateText", letters(l.number, -w / 2, y0 + 0.038, h, false, style).map(([u, v]): Vec3 => [PLATE_X + 0.011, v, -u]), [1, 0, 0]);
}

// --- rails, deck and apron ------------------------------------------------------------------------

function rails(m: MeshBuilder, l: NosePaint): void {
  for (const s of [-1, 1]) {
    // the grab rail inside each lamp housing, the step rail under it, the short ones on the cream
    pipe(m, l.rail, [[8.16, 2.015, s * 0.985], [8.27, 2.015, s * 0.92], [8.24, 1.435, s * 0.92], [8.02, 1.435, s * 1.08]], 0.016, 5);
    pipe(m, l.body, [[8.1, 1.56, s * 1.33], [8.06, 1.3, s * 1.36], [7.96, 1.3, s * 1.38]], 0.016, 5);
    pipe(m, l.rail, [[8.14, 2.215, s * 1.06], [8.185, 2.215, s * 1.05], [8.25, 2.215, s * 0.86], [8.2, 2.215, s * 0.86]], 0.011, 4);
    block(m, l.rail, faceX(0.6, 2.05) - 0.03, faceX(0.6, 2.05) + 0.02, 1.985, 2.085, s * 0.6 - 0.015, s * 0.6 + 0.015);
    // the guard over the coupler, its legs down to the hose cocks
    pipe(m, l.guard, [[8.44, 0.96, s * 1.07], [8.44, 1.37, s * 1.07], [8.46, 1.4, s * 1.0], [8.5, 1.4, s * 0.5], [8.52, 1.335, 0]], 0.018, 5);
    block(m, l.guard, 8.25, 8.5, 1.385, 1.405, s * 0.5 - 0.02, s * 0.5 + 0.02);
  }
  block(m, l.rail, faceX(0, 2.12) - 0.02, faceX(0, 2.12) + 0.03, 2.1, 2.17, -0.025, 0.025);
  // the deck plate over the coupler
  const deck: Ring = [[8.2, 0.78], [8.38, 0.78], [8.5, 0.45], [8.5, -0.45], [8.38, -0.78], [8.2, -0.78]];
  solid(m, l.body, deck, 1.26, 1.31);
}

function underNose(m: MeshBuilder, l: NosePaint): void {
  // the apron: a flat middle, swept wings, raked rear edges; a dark back inside
  const top: readonly Vec3[] = [[8.3, Y0, 0], [8.3, Y0, 0.5], [8.12, Y0, 0.95], [7.9, Y0, 1.33], [7.22, Y0, 1.36]];
  const low: readonly Vec3[] = [[8.4, 0.52, 0], [8.4, 0.52, 0.5], [8.24, 0.52, 0.93], [8.03, 0.52, 1.27], [7.74, 0.52, 1.3]];
  m.scope("apron", () => {
    for (const s of [-1, 1])
      for (let i = 1; i < top.length; i++) {
        const q = [top[i - 1]!, top[i]!, low[i]!, low[i - 1]!].map((p) => mirror(p, s));
        const n: Vec3 = i < 4 ? [1, 0, s * 0.5] : [0, 0, s];
        sheet(m, l.skirt, q, n);
        const back = q.map((p): Vec3 => [p[0] - 0.02 * n[0], p[1], p[2] - 0.02 * n[2]]);
        sheet(m, "underDark", back, [-n[0], 0, -n[2]]);
        sheet(m, l.skirt, [q[2]!, q[3]!, back[3]!, back[2]!], [0, -1, 0]);
        if (i === 4) sheet(m, l.skirt, [q[1]!, q[2]!, back[2]!, back[1]!], [-1, 0, 0]);
      }
  });
  m.scope("coupler housing", () => {
    // the box round the coupler, its mouth a dark recess
    block(m, l.skirt, 8.2, 8.44, 1.05, Y0 - 0.002, -0.5, 0.5);
    for (const s of [-1, 1]) {
      const z: [number, number] = s > 0 ? [0.34, 0.5] : [-0.5, -0.34];
      block(m, l.skirt, 8.2, 8.46, 0.56, 1.049, z[0], z[1]);
      // the cock boxes and a rung on the wings
      block(m, l.skirt, 8.18, 8.34, 1.04, 1.22, s * 0.8 - 0.1, s * 0.8 + 0.1);
      m.rod(l.skirt, [8.32, 0.86, s * 0.66], [8.25, 0.86, s * 0.9], 0.012, 4);
    }
    block(m, l.skirt, 8.2, 8.46, 0.54, 0.7, -0.339, 0.339);
    sheet(m, "recess", [[8.412, 0.7, -0.34], [8.412, 0.7, 0.34], [8.412, 1.05, 0.34], [8.412, 1.05, -0.34]], [1, 0, 0]);
  });
  m.scope("coupler", () => {
    const y = 0.88;
    block(m, "knuckle", 8.3, 8.7, y - 0.11, y + 0.11, -0.11, 0.11);
    block(m, "knuckle", 8.62, 8.84, y - 0.17, y + 0.17, -0.2, 0.2);
    // the head: the fixed guard arm on one side, the knuckle on the other
    solid(m, "knuckle", [[8.82, 0.03], [8.82, -0.2], [9.04, -0.22], [HALF, -0.12], [8.95, 0.03]], y - 0.14, y + 0.14);
    solid(m, "knuckle", [[8.82, 0.2], [8.82, 0.031], [8.95, 0.031], [HALF, 0.07], [9.05, 0.2]], y - 0.1, y + 0.1);
    // the uncoupling lever from the guard
    m.rod("hose", [8.72, 1.05, 0.08], [8.52, 1.33, 0.28], 0.012, 4);
  });
  m.scope("hoses", () => {
    // the main hose hangs across the apron on one side, a short loop on the other
    pipe(m, "gearPale", [[8.24, 0.98, 0.95], [8.42, 0.98, 0.9]], 0.03, 6);
    pipe(m, "hose", [[8.41, 0.98, 0.9], [8.5, 0.93, 0.83], [8.53, 0.7, 0.66], [8.56, 0.47, 0.46], [8.53, 0.41, 0.36]], 0.032, 6);
    pipe(m, "gearPale", [[8.27, 0.74, -0.84], [8.52, 0.74, -0.8]], 0.03, 6);
    pipe(m, "hose", [[8.51, 0.74, -0.8], [8.62, 0.7, -0.77], [8.64, 0.57, -0.66], [8.58, 0.47, -0.45], [8.53, 0.5, -0.3]], 0.032, 6);
  });
  m.scope("plough", () => {
    for (const s of [-1, 1]) {
      m.slab("plough", [[8.47, 0.5, 0], [8.24, 0.5, s * 1.3], [8.36, 0.14, s * 1.02], [8.56, 0.12, 0]], [-0.06, 0, 0]);
      block(m, "underDark", 8.0, 8.2, 0.44, 0.52, s > 0 ? 0 : -1.2, s > 0 ? 1.2 : 0);
      // the shunter's step on each corner
      block(m, "underDark", 8.22, 8.48, 0.4, 0.435, s > 0 ? 0.92 : -1.26, s > 0 ? 1.26 : -0.92);
    }
  });
  // the draft gear and frame ends behind the apron
  m.scope("frame end", () => block(m, "underDark", 7.3, 8.18, 0.72, Y0 - 0.004, -0.8, 0.8));
}
