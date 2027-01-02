// The body of the OBB 1110 (atObb1110.ts): the shell with its two vee'd, round-cornered cabs, the sides and the roof,
// measured with six cameras solved together over the photographs of 1110.505, 1110 003, 1110 023 (both sides), 1110 028
// and 1110 529 (assets/obb-1110/SOURCES.md), scaled by the published 17.86 m over the buffers. The heights lie between
// that solution and the head-on photograph of 1110 028, which puts them three centimetres higher. Metres over the rail
// and from the middle:
//
// - the face: two flat planes meeting in a fold at 8.43 and running back 15 cm a metre to round corners of 0.42 m;
//   upright to the line under the screens (2.57 - 2.635), leaning back 18 cm from there to the roof (3.60);
// - the panes 0.13 - 1.03 out and 2.72 - 3.40 high in their frames, the wipers hung over them, both sweeping the same way;
// - the roof's rim over the screens and round the corners, the dome rising to 4.12 over the machine room;
// - under the line a ledge from corner to corner on gussets, turned down at the viewer's right as a pipe; a second one at
//   the lamps' foot; the headlamps in drums 0.87 out and 2.06 high, one tail lamp, at the viewer's right;
// - the lower paint line, level at 1.53 along the side, falling in an S ahead of the door to 1.28 round the face;
// - the right side from cab 1: door 6.87 - 7.43, grille, window, grille, two windows, three grilles; the left side is
//   the same turned about;
// - the skirt's foot 1.05, ahead of the door a slanted edge down to the apron and the plough.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];

export const W = 1.49;
export const Y0 = 1.05;
export const EAVE = 3.6;
export const CROWN = 4.12;
/** The fold in the face's middle, |x|, below the screens. */
export const NOSE = 8.43;
/** How far the roof's rim stands out over the screens, and along the sides. */
export const BROW = 0.04;
const BROW_SIDE = 0.024;
const R = 0.42;
/** The planes' run back per metre out from the fold. */
const VEE = 0.15;
const T0 = Math.atan(VEE);
const CZ = W - R;
const STEPS = [0.2, 0.4, 0.6, 0.8, 1].map((t) => T0 + t * (Math.PI / 2 - T0));
/** Where the flat planes end and the corner begins, the corner's whole setback. */
export const FLAT = CZ + R * Math.sin(T0);
const BACK0 = VEE * FLAT + R * Math.cos(T0);
export const BELT = { y0: 2.57, y1: 2.635 } as const;
const UPPER: Pt = [3.49, 3.522];
/** The lower line along the side, and round the face. */
export const LOW: Pt = [1.5, 1.555];
const LOW_FACE: Pt = [1.25, 1.305];
export const SCREEN = { z0: 0.103, z1: 1.063, y0: 2.692, y1: 3.428 } as const;
export const DOOR: Pt = [6.87, 7.43];
export const LAMP = { z: 0.87, y: 2.06, r: 0.235, x: 8.43 } as const;
const TAIL = { y: 1.64, r: 0.085, x: 8.385 } as const;
export const ROW: Pt = [2.68, 3.43];
/** The right side from +x; the left side is turned about. */
export const GRILLES: ReadonlyArray<Pt> = [[5.1, 5.87], [2.76, 3.58], [-3.72, -2.79], [-4.86, -3.92], [-5.99, -5.05]];
export const WINDOWS: ReadonlyArray<Pt> = [[3.95, 4.71], [0.57, 1.56], [-1.61, -0.63]];

export const TIP: Table = [[Y0, NOSE], [BELT.y0, NOSE], [2.72, 8.4], [EAVE, 8.25], [3.66, 8.215], [3.74, 8.15], [3.82, 8.04], [3.9, 7.87], [3.98, 7.58], [4.05, 7.18], [CROWN, 6.4]];
export const HW: Table = [[Y0, W], [EAVE, W], [3.66, 1.478], [3.74, 1.435], [3.82, 1.35], [3.9, 1.19], [3.98, 0.94], [4.05, 0.64], [CROWN, 0.2]];
const tip = (y: number): number => lerpTable(TIP, y);

/** The roof's height at z out from the middle, over the machine room. */
export function roofAt(z: number): number {
  const a = Math.abs(z);
  for (let i = HW.length - 1; i > 1; i--) {
    const hi = HW[i]!, lo = HW[i - 1]!;
    if (a <= hi[1]) return hi[0];
    if (a <= lo[1]) return hi[0] + ((lo[0] - hi[0]) * (a - hi[1])) / (lo[1] - hi[1]);
  }
  return EAVE;
}

/** The front's plan at half width w: the flat plane, then round the corner. */
function plan(w: number): ReadonlyArray<readonly [number, number]> {
  const k = w / W, out: Array<readonly [number, number]> = [[0, 0], [FLAT * k, VEE * FLAT * k]];
  for (const t of STEPS) out.push([(CZ + R * Math.sin(t)) * k, (BACK0 - R * Math.cos(t)) * k]);
  return out;
}

const SIDE_BANDS: readonly Band[] = [[Y0, LOW[0], "skirt"], [LOW[0], EAVE, "body"], [EAVE, CROWN, "roof"]];
const END_BANDS: readonly Band[] = [[Y0, LOW_FACE[0], "skirt"], [LOW_FACE[0], EAVE, "body"], [EAVE, CROWN, "roof"]];

export function bodySpec(): ShellSpec {
  const hw = (y: number): number => lerpTable(HW, y);
  return { heights: TIP.map((q) => q[0]), tip, hw, endPlan: (y) => plan(hw(y)), side: SIDE_BANDS, end: END_BANDS, corner: "end", roof: "roof", bottom: "underframe" };
}

const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

// --- the walls unrolled from the fold round the corner and along the side -------------------------------

/** Setback behind the fold, z and the outward normal at every break of the plan. */
const WRAP: ReadonlyArray<readonly [number, number, number, number]> = [[0, 0, 1, 0], [VEE * FLAT, FLAT, Math.cos(T0), Math.sin(T0)], ...STEPS.map((t): [number, number, number, number] => [BACK0 - R * Math.cos(t), CZ + R * Math.sin(t), Math.cos(t), Math.sin(t)])];
const RUN: number[] = (() => {
  const out = [0];
  for (let i = 1; i < WRAP.length; i++) out.push(out[i - 1]! + Math.hypot(WRAP[i]![0] - WRAP[i - 1]![0], WRAP[i]![1] - WRAP[i - 1]![1]));
  return out;
})();
const CORNER_END = RUN[RUN.length - 1]!;
/** |x| where the corner has become the side. */
const SIDE_X = NOSE - BACK0;

/** How far the apron under the skirt's joint (0.94) is drawn in. */
const inset = (y: number): number => (y >= 0.94 ? 0 : (0.94 - y) * 0.2);

/** The walls of end e and side sd below the eave: u the run from the fold, v the height; no further than the middle. */
function wrap(e: number, sd: number): Place {
  return (u, v, d0) => {
    const x0 = tip(Math.min(v, EAVE)), d = d0 - inset(v);
    if (u >= CORNER_END) return [e * Math.max(0, x0 - BACK0 - (u - CORNER_END)), v, sd * (W + d)];
    let i = 1;
    while (i < RUN.length - 1 && u > RUN[i]!) i++;
    const a = WRAP[i - 1]!, b = WRAP[i]!, t = (u - RUN[i - 1]!) / (RUN[i]! - RUN[i - 1]!);
    const xa = x0 - a[0] + d * a[2], xb = x0 - b[0] + d * b[2], za = a[1] + d * a[3], zb = b[1] + d * b[3];
    return [e * (xa + t * (xb - xa)), v, sd * (za + t * (zb - za))];
  };
}
/** The run at which the unrolled wall reaches |x| on the side at height y. */
const runTo = (x: number, y: number): number => CORNER_END + tip(y) - BACK0 - x;
/** A run past the locomotive's middle, where the two ends' strips meet. */
const MIDDLE = runTo(0, Y0) + 0.05;
const between = (u0: number, u1: number): number[] => [u0, ...RUN.filter((u) => u > u0 + 1e-4 && u < u1 - 1e-4), u1];

/** A field on the unrolled wall between two curves over the run. */
function field(m: MeshBuilder, mat: string, e: number, sd: number, us: readonly number[], lo: (u: number) => number, hi: (u: number) => number, d: number): void {
  const q: Ring[] = [];
  for (let i = 1; i < us.length; i++) { const a = us[i - 1]!, b = us[i]!; q.push([[a, lo(a)], [b, lo(b)], [b, hi(b)], [a, hi(a)]]); }
  surfaceDecal(m, mat, wrap(e, sd), [e, 0, sd], q, d);
}

/** A level stripe on the unrolled wall from u0 to u1. */
const stripe = (m: MeshBuilder, mat: string, e: number, sd: number, u0: number, u1: number, y0: number, y1: number, d: number): void => field(m, mat, e, sd, between(u0, u1), () => y0, () => y1, d);

/** A level strip standing off the walls: its top, its lip and its dark underside, from the fold back to u1. */
function shelf(m: MeshBuilder, mat: string, e: number, sd: number, u1: number, y0: number, y1: number, yTop: number, reach: (u: number) => number, sunk = 0.012): void {
  const us = between(0, u1), at = wrap(e, sd), up: Vec3[] = [], lip: Vec3[] = [], low: Vec3[] = [];
  const quad = (o: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { o.push(a, b, c, a, c, d); };
  for (let i = 1; i < us.length; i++) {
    const a = us[i - 1]!, b = us[i]!, da = reach(a), db = reach(b);
    quad(low, at(a, y0, -0.012), at(b, y0, -0.012), at(b, y0, db), at(a, y0, da));
    quad(lip, at(a, y0, da), at(b, y0, db), at(b, y1, db), at(a, y1, da));
    quad(up, at(a, y1, da), at(b, y1, db), at(b, yTop, -sunk), at(a, yTop, -sunk));
  }
  m.facets("shade", low, [0, -1, 0]);
  m.facets(mat, lip, [e, 0, sd]);
  m.facets(mat, up, [e * 0.01, 1, sd * 0.01]);
  const d = reach(u1);
  if (u1 < MIDDLE) m.facets(mat, [at(u1, y0, -0.012), at(u1, y0, d), at(u1, y1, d), at(u1, y0, -0.012), at(u1, y1, d), at(u1, yTop, -sunk)], [-e, 0, 0]);
}

/** A lug on the side s: a small box without its back, and without its underside unless `under`. */
export function nub(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, s: number, z0: number, z1: number, under = false): void {
  const a = s * z0, b = s * z1;
  m.facets(mat, [[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y0, b], [x1, y1, b], [x0, y1, b]], [0, 0, s]);
  m.facets(mat, [[x0, y1, a], [x1, y1, a], [x1, y1, b], [x0, y1, a], [x1, y1, b], [x0, y1, b]], [0, 1, 0]);
  if (under) m.facets(mat, [[x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, a], [x1, y0, b], [x0, y0, b]], [0, -1, 0]);
  for (const k of [-1, 1]) { const x = k < 0 ? x0 : x1; m.facets(mat, [[x, y0, a], [x, y0, b], [x, y1, b], [x, y0, a], [x, y1, b], [x, y1, a]], [k, 0, 0]); }
}

/** A ring of k quads between two circles about z, each at its own |x| and height. */
export function cone(m: MeshBuilder, mat: string, e: number, z: number, y0: number, r0: number, x0: number, y1: number, r1: number, x1: number, k: number): void {
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2, b = ((i + 1) / k) * Math.PI * 2, c = (a + b) / 2;
    const P = (y: number, r: number, x: number, t: number): Vec3 => [e * x, y + r * Math.sin(t), z + r * Math.cos(t)];
    const slope = (r0 - r1) / Math.max(1e-6, Math.abs(x1 - x0) + Math.abs(r0 - r1)), out = x1 >= x0 ? 1 : -1;
    m.facets(mat, [P(y0, r0, x0, a), P(y0, r0, x0, b), P(y1, r1, x1, b), P(y0, r0, x0, a), P(y1, r1, x1, b), P(y1, r1, x1, a)], [e * Math.max(0.05, slope), out * (1 - slope) * Math.sin(c), out * (1 - slope) * Math.cos(c)]);
  }
}
export const disc = (m: MeshBuilder, mat: string, e: number, z: number, y: number, r: number, x: number, k: number): void => {
  const q = ngon(k, r, 0, z, y);
  m.facets(mat, q.slice(2).flatMap((p, i): Vec3[] => [[e * x, q[0]![1], q[0]![0]], [e * x, q[i + 1]![1], q[i + 1]![0]], [e * x, p[1], p[0]]]), [e, 0, 0]);
};

// --- the paint ---------------------------------------------------------------------------------------------

/** The upper edge of the lower line over |x| along the unrolled wall: the S ahead of the door. */
const CURVE: Table = [[7.42, 1.555], [7.54, 1.548], [7.64, 1.515], [7.72, 1.46], [7.8, 1.395], [7.88, 1.345], [7.97, 1.315], [8.07, LOW_FACE[1]]];
/** |x| as if the side ran straight on round the corner. */
const flatX = (u: number): number => SIDE_X + CORNER_END - u;
const edge = (u: number): number => lerpTable(CURVE, flatX(u));
const lower = (u: number): number => {
  const k = (edge(u + 0.02) - edge(u - 0.02)) / 0.04;
  return edge(u) - 0.055 * Math.sqrt(1 + k * k);
};

function paint(m: MeshBuilder, e: number, sd: number, line: string, upper: boolean): void {
  const nodes = [...CURVE.map((q) => SIDE_X + CORNER_END - q[0]), ...RUN].sort((a, b) => a - b).filter((u, i, a) => i === 0 || u - a[i - 1]! > 1e-3);
  const first = SIDE_X + CORNER_END - CURVE[CURVE.length - 1]![0], last = SIDE_X + CORNER_END - CURVE[0]![0];
  const s = nodes.filter((u) => u >= first - 1e-4 && u <= last + 1e-4);
  const mid = (u: number): number => (edge(u) + lower(u)) / 2;
  m.scope("lower line", () => {
    // each reaches one facet over the corner's edge, where the walls below already have its colour
    field(m, "body", e, sd, s.filter((u) => u >= CORNER_END - 0.09), mid, () => LOW[0] + 0.002, 0.004);
    field(m, "skirt", e, sd, s.filter((u) => u <= CORNER_END + 0.05), () => LOW_FACE[0] - 0.002, mid, 0.004);
    field(m, line, e, sd, nodes.filter((u) => u <= last + 1e-4), lower, edge, 0.008);
    stripe(m, line, e, sd, last, MIDDLE, LOW[0], LOW[1], 0.008);
  });
  m.scope("belt", () => stripe(m, line, e, sd, 0, MIDDLE, BELT.y0, BELT.y1, 0.006));
  if (upper) m.scope("upper line", () => stripe(m, line, e, sd, 0, MIDDLE, UPPER[0], UPPER[1], 0.006));
}

// --- the face ------------------------------------------------------------------------------------------------

/** The roof's rim, the two ledges, the pipe and the brackets round one cab; `lat` +1 is the viewer's left. */
function mouldings(m: MeshBuilder, e: number, k: BodyStyle): void {
  const corner = RUN[4]!;
  for (const lat of [1, -1]) {
    const sd = lat * e, at = wrap(e, sd);
    m.scope("roof rim", () => shelf(m, "roof", e, sd, MIDDLE, EAVE - 0.012, EAVE + 0.02, EAVE + 0.062, (u) => (u < RUN[3]! ? BROW : BROW_SIDE), 0.06));
    m.scope("ledge", () => {
      shelf(m, k.ledge, e, sd, corner, 2.478, 2.505, 2.518, () => 0.062);
      for (const u of [0.42, 1.0, corner - 0.06]) {
        const a = at(u, 2.479, 0), b = at(u, 2.479, 0.055), c = at(u, 2.4, 0), t = at(u + 0.018, 2.479, 0);
        m.slab("body", [a, b, c], [t[0] - a[0], 0, t[2] - a[2]]);
      }
      // its shadow on the wall, the face sheet's upright joint at the corner
      stripe(m, "shade", e, sd, 0, corner, 2.458, 2.48, 0.004);
      const u = RUN[2]! + 0.03;
      stripe(m, "seam", e, sd, u, u + 0.01, k.foot + 0.01, 2.46, 0.0045);
      if (lat < 0) {
        const q: Vec3[] = [at(corner - 0.02, 2.492, 0.05), at(corner + 0.05, 2.47, 0.05), at(corner + 0.07, 2.4, 0.05), at(corner + 0.07, k.foot + 0.05, 0.05), at(corner + 0.07, k.foot, 0.0)];
        for (let i = 1; i < q.length; i++) m.rod("body", q[i - 1]!, q[i]!, 0.02, 5, false);
        for (const y of [1.75, 2.1]) m.rod("body", at(corner + 0.07, y, -0.01), at(corner + 0.07, y, 0.05), 0.012, 3, false);
      }
    });
    m.scope("lower ledge", () => shelf(m, k.ledge, e, sd, lat > 0 ? RUN[3]! : corner, k.foot - 0.03, k.foot, k.foot + 0.012, () => 0.05));
  }
  m.scope("lamp irons", () => {
    const at = onEnd(bodySpec(), e), z = e * 0.155;
    for (const y of [2.43, 1.8]) {
      const q = at(z, y, 0)[0];
      block(m, "body", ...sorted(q - e * 0.02, q + e * 0.022), y - 0.06, y + 0.055, z - 0.036, z + 0.036);
      block(m, "body", ...sorted(q + e * 0.02, q + e * 0.045), y - 0.055, y + 0.03, z - 0.022, z + 0.022);
    }
  });
  m.scope("hoop on the dome", () => {
    // the grip bent over the cab's roof
    const q: Vec3[] = k.hoop.map((p): Vec3 => [e * p[0], p[1], -e * p[2]]);
    for (let i = 1; i < q.length; i++) m.rod("grip", q[i - 1]!, q[i]!, 0.014, 4, false);
  });
}

function screens(m: MeshBuilder, sp: ShellSpec, e: number, frame: string): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0], k = SCREEN;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right pane" : "left pane", () => {
    const [a, b] = sorted(s * k.z0, s * k.z1), w = 0.034;
    surfacePanel(m, frame, at, n, roundRect(a, b, k.y0, k.y1, 0.1, 4), -0.004, 0.018);
    surfaceDecal(m, "rubber", at, n, [roundRect(a + w - 0.012, b - w + 0.012, k.y0 + w - 0.012, k.y1 - w + 0.012, 0.08, 4)], 0.022);
    surfaceDecal(m, "glass", at, n, [roundRect(a + w, b - w, k.y0 + w, k.y1 - w, 0.07, 4)], 0.026);
  });
  // both wipers hang from over the panes and lean the same way
  for (const z0 of [0.64, -0.57]) m.scope("wiper", () => {
    const P = (z: number, y: number, d: number): Vec3 => at(e * z, y, d);
    const z1 = z0 - 0.325, p = P(z0, 3.455, 0);
    boss(m, "chrome", "x", ngon(6, 0.03, 0, p[2], p[1]), p[0] - e * 0.02, p[0] + e * 0.05);
    m.rod("chrome", P(z0, 3.455, 0.055), P(z1, 3.085, 0.06), 0.013, 4);
    m.rod("chrome", P(z0 - 0.05, 3.44, 0.05), P(z1 - 0.045, 3.1, 0.055), 0.007, 3, false);
    m.rod("chrome", P(z1 - 0.05, 3.09, 0.058), P(z1 + 0.01, 3.085, 0.058), 0.012, 3);
    m.rod("chrome", P(z1, 3.285, 0.038), P(z1, 2.875, 0.038), 0.011, 4);
  });
}

function emblem(m: MeshBuilder, sp: ShellSpec, e: number, number: string): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0], Y = 2.05, D = 0.008;
  // drawn as the viewer sees it, u to the right; each half on its own plane of the face
  const put = (q: readonly Ring[]): void => surfaceDecal(m, "emblem", (u, v, d) => at(-e * u, v, d), n, q, D);
  m.scope("winged wheel", () => {
    const K = 18, ring: Ring[] = [];
    for (let i = 0; i < K; i++) {
      const a = Math.PI / 2 + (i / K) * Math.PI * 2, b = Math.PI / 2 + ((i + 1) / K) * Math.PI * 2, P = (r: number, t: number): [number, number] => [r * Math.cos(t), Y + r * Math.sin(t)];
      ring.push([P(0.083, a), P(0.124, a), P(0.124, b), P(0.083, b)]);
    }
    put(ring);
    for (const s of [-1, 1]) put([[[0.05, 2.163], [0.57, 2.163], [0.6, 2.208], [0.02, 2.208]], [[0.125, 2.105], [0.38, 2.105], [0.41, 2.15], [0.105, 2.15]], [[0.145, 2.05], [0.235, 2.05], [0.265, 2.092], [0.135, 2.092]], [[0.022, 2.222], [0.052, 2.222], [0.052, 2.284], [0.022, 2.284]]].map((q): Ring => q.map(([u, v]): [number, number] => [s * u!, v!])));
  });
  const word = (name: string, text: string, u: number, v: number, h: number, st: LetterStyle): void => m.scope(name, () => {
    const w = wordWidth(text, h, st);
    m.facets("emblem", letters(text, e > 0 ? w / 2 - u : u - w / 2, v, h, e > 0, st).map(([a, b]) => at(a, b, D)), n);
  });
  for (const s of [-1, 1]) word(s < 0 ? "B left" : "B right", "B", s * 0.125, 2.228, 0.13, { weight: 0.21, width: 0.82 });
  word("number", number, 0, 1.575, 0.13, { weight: 0.17, width: 0.5, gap: 0.2 });
}

function lamps(m: MeshBuilder, e: number): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right headlamp" : "left headlamp", () => {
    // the drum off the face, the black bolted ring, the chromed rim with its clips, the lens in its reflector
    const z = s * LAMP.z, y = LAMP.y, x = LAMP.x, K = 16, r = LAMP.r;
    cone(m, "body", e, z, y, r, 8.2, y, r, x - 0.012, K);
    cone(m, "ring", e, z, y, r, x - 0.012, y, r - 0.028, x, K);
    cone(m, "chrome", e, z, y, r - 0.028, x, y, 0.176, x + 0.035, K);
    cone(m, "reflector", e, z, y, 0.176, x + 0.035, y, 0.12, x + 0.008, K);
    cone(m, "lampHead", e, z, y, 0.12, x + 0.008, y, 0.055, x + 0.03, K);
    disc(m, "lampHead", e, z, y, 0.055, x + 0.03, K);
    for (const a of [90, 215, 325]) {
      const t = (a * Math.PI) / 180, c = Math.cos(t), q = Math.sin(t), P = (rr: number, k: number, xx: number): Vec3 => [e * xx, y + rr * q + k * c, z + rr * c - k * q];
      m.slab("chrome", [P(0.17, -0.022, x + 0.045), P(0.228, -0.022, x + 0.03), P(0.228, 0.022, x + 0.03), P(0.17, 0.022, x + 0.045)], [-e * 0.03, 0, 0]);
    }
  });
  m.scope("tail lamp", () => {
    const z = -e * LAMP.z, y = TAIL.y, x = TAIL.x, K = 12;
    cone(m, "body", e, z, y, TAIL.r + 0.012, 8.2, y, TAIL.r + 0.012, x - 0.02, K);
    cone(m, "chrome", e, z, y, TAIL.r + 0.012, x - 0.02, y, TAIL.r - 0.025, x, K);
    cone(m, "lampRed", e, z, y, TAIL.r - 0.025, x, y, 0.025, x + 0.012, K);
    disc(m, "lampRed", e, z, y, 0.025, x + 0.012, K);
  });
  m.scope("top light", () => {
    // its housing runs back into the dome
    const y = 3.8, x = 8.3, K = 14;
    cone(m, "roof", e, 0, 3.93, 0.05, 7.72, y, 0.142, x - 0.03, K);
    cone(m, "ring", e, 0, y, 0.142, x - 0.03, y, 0.138, x, K);
    cone(m, "chrome", e, 0, y, 0.138, x, y, 0.108, x + 0.02, K);
    cone(m, "lampHead", e, 0, y, 0.108, x + 0.02, y, 0.05, x + 0.034, K);
    disc(m, "lampHead", e, 0, y, 0.05, x + 0.034, K);
  });
}

// --- the apron and the plough ------------------------------------------------------------------------------

/** The apron's lower edge over the run from the fold; its rear edge slants down from the skirt behind the door. */
function apron(m: MeshBuilder, e: number, round: boolean): void {
  const level = round ? 0.24 : 0.58;
  const foot: Table = round
    ? [[RUN[2]!, level], [RUN[4]!, 0.32], [CORNER_END, 0.52], [runTo(7.72, 1), 0.7], [runTo(7.47, 1), 0.95], [runTo(7.36, 1), Y0]]
    : [[RUN[4]!, level], [CORNER_END, 0.59], [runTo(7.72, 1), 0.7], [runTo(7.47, 1), 0.95], [runTo(7.36, 1), Y0]];
  const end = runTo(7.36, 1), us = [...RUN, runTo(7.72, 1), runTo(7.47, 1), end], low = (u: number): number => lerpTable(foot, u);
  for (const s of [-1, 1]) m.scope(s > 0 ? "right apron" : "left apron", () => {
    const at = wrap(e, s), T = 0.03, out: Vec3[] = [], back: Vec3[] = [], rim: Vec3[] = [];
    const quad = (o: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3, flat: boolean): void => { o.push(a, b, c); if (!flat) o.push(a, c, d); };
    for (let i = 1; i < us.length; i++) {
      const a = us[i - 1]!, b = us[i]!, la = low(a), lb = low(b), ja = Math.max(la, 0.94), jb = Math.max(lb, 0.94), last = i === us.length - 1;
      // above the joint straight down from the walls, drawn in below it
      quad(out, at(a, Y0, 0), at(a, ja, 0), at(b, jb, 0), at(b, Y0, 0), last);
      quad(back, at(a, Y0, -T), at(a, ja, -T), at(b, jb, -T), at(b, Y0, -T), last);
      if (la < 0.94) { quad(out, at(a, 0.94, 0), at(a, la, 0), at(b, lb > 0.94 ? 0.94 : lb, 0), at(b, 0.94, 0), lb >= 0.94); quad(back, at(a, 0.94, -T), at(a, la, -T), at(b, lb > 0.94 ? 0.94 : lb, -T), at(b, 0.94, -T), lb >= 0.94); }
      rim.push(at(a, la, 0), at(b, lb, 0), at(b, lb, -T), at(a, la, 0), at(b, lb, -T), at(a, la, -T));
    }
    m.facets("skirt", out, [e, 0, s]);
    m.facets("underframe", back, [-e, 0, -s]);
    m.facets("skirt", rim, [-e * 0.2, -1, 0]);
    // the joint between the skirt and the apron
    stripe(m, "skirtSeam", e, s, 0, runTo(7.5, 1), 0.937, 0.947, 0.004);
  });
  if (round) return;
  m.scope("plough", () => {
    for (const s of [-1, 1]) {
      // a vee'd plate under the apron, its cheek bent back to the slanted edge
      const P = (x: number, y: number, z: number): Vec3 => [e * x, y, s * z];
      const a = P(8.345, 0.6, 0), b = P(8.15, 0.6, 1.33), c = P(7.72, 0.66, 1.4), f = P(8.56, 0.17, 0), g = P(8.38, 0.17, 1.21);
      m.facets("skirt", [a, b, g, a, g, f], [e, 0.2, 0]);
      m.facets("skirt", [b, c, g], [e * 0.2, 0, s]);
      m.facets("underframe", [a, b, g, a, g, f], [-e, -0.2, 0]);
      m.facets("underframe", [b, c, g], [-e * 0.2, 0, -s]);
    }
  });
}

// --- the sides ---------------------------------------------------------------------------------------------------

function sideOf(m: MeshBuilder, sp: ShellSpec, sd: number, k: BodyStyle): void {
  const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
  const thin = (mat: string, q: readonly Ring[], d: number): void => surfaceDecal(m, mat, at, n, q, d);
  const X = (q: Pt): [number, number] => (sd > 0 ? [q[0], q[1]] : [-q[1], -q[0]]);
  m.scope("grilles", () => {
    for (const g of GRILLES) {
      const [a, b] = X(g), [y0, y1] = ROW, w = 0.035, N = 12, h = (y1 - y0 - 2 * w) / N;
      thin("seam", [roundRect(a - w - 0.01, b + w + 0.01, y0 - w - 0.01, y1 + w + 0.01, 0.06, 2)], 0.004);
      surfacePanel(m, "body", at, n, roundRect(a - w, b + w, y0 - w, y1 + w, 0.05, 2), 0, 0.012);
      thin("louvre", [rect(a + 0.01, y0 + w - 0.02, b - 0.01, y1 - w + 0.02)], 0.016);
      // each slat a sheet leaning out at its foot
      const out: Vec3[] = [];
      for (let i = 0; i < N; i++) {
        const y = y0 + w + i * h, p = at(a + 0.015, y + 0.012, 0.034), q = at(b - 0.015, y + 0.012, 0.034), r = at(b - 0.015, y + h * 0.82, 0.018), t = at(a + 0.015, y + h * 0.82, 0.018);
        out.push(p, q, r, p, r, t);
      }
      m.facets("slat", out, [0, 0.3, sd]);
    }
  });
  m.scope("windows", () => {
    for (const g of WINDOWS) {
      const [a, b] = X(g), [y0, y1] = ROW;
      surfacePanel(m, k.sideFrame, at, n, roundRect(a, b, y0, y1, 0.085, 2), 0, 0.014);
      thin("glass", [roundRect(a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, 0.06, 2)], 0.02);
    }
  });
  m.scope("skirt", () => {
    for (const x of [-3.55, 3.55]) {
      thin("skirtSeam", [rect(x - 0.008, Y0, x + 0.008, LOW[0])], 0.004);
      for (const y of [1.13, 1.36]) nub(m, "skirt", x - 0.03, x + 0.03, y, y + 0.05, sd, W, W + 0.016);
    }
  });
  m.scope("plates", () => {
    // the builder's plate, the railway's letters and the number in the middle of the side
    const word = (text: string, v: number, h: number, st: LetterStyle): void => { const w = wordWidth(text, h, st); m.facets("emblem", letters(text, (-sd * w) / 2, v, h, sd < 0, st).map(([a, b]) => at(a, b, 0.012)), n); };
    surfacePanel(m, "ring", at, n, rect(-0.27, 2.18, 0.27, 2.48), 0, 0.012);
    thin("chrome", [2.41, 2.34, 2.245].map((y, i) => rect(-0.2 + i * 0.03, y, 0.2 - i * 0.03, y + 0.02)), 0.016);
    word("OBB", 1.985, 0.085, { weight: 0.2, width: 0.72 });
    word(k.number, 1.74, 0.11, { weight: 0.18, width: 0.52, gap: 0.2 });
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front door" : "rear door", () => {
    const Q = (q: Ring): Ring => (e > 0 ? q : q.map(([x, y]): [number, number] => [-x, y]).reverse());
    const [a, b] = DOOR, y0 = 1.72, y1 = 3.515, w = 0.014;
    thin("seam", [rect(a, LOW[1] + 0.002, a + w, y1), rect(b - w, LOW[1] + 0.002, b, y1), rect(a + w, y1 - w, b - w, y1), rect(a + w, y0, b - w, y0 + w)].map(Q), 0.0095);
    surfacePanel(m, k.sideFrame, at, n, Q(roundRect(6.94, 7.375, 2.7, 3.44, 0.07, 3)), 0, 0.02);
    thin("glass", [Q(roundRect(6.968, 7.347, 2.728, 3.412, 0.05, 3))], 0.026);
    m.scope("handle", () => {
      const h = along(e, 7.2, 7.38);
      block(m, "chrome", h[0], h[1], 1.935, 1.957, ...side(sd, W, W + 0.045));
      nub(m, "chrome", ...along(e, 7.3, 7.36), 1.87, 2.02, sd, W, W + 0.018);
    });
    m.scope("handrails", () => {
      const z = sd * (W + 0.041);
      for (const x of [6.82, 7.51]) {
        m.rod("rail", [e * x, 1.36, z], [e * x, 2.95, z], 0.016, 6, false);
        m.rod("rail", [e * x, 2.95, z], [e * x, 2.985, sd * (W - 0.01)], 0.016, 4, false);
        m.rod("rail", [e * x, 1.36, z], [e * x, 1.325, sd * (W - 0.01)], 0.016, 4, false);
        nub(m, "body", ...along(e, x - 0.025, x + 0.025), 2.95, 3.02, sd, W, W + 0.014);
      }
    });
    m.scope("step opening", () => {
      // cut in the skirt under the door, a bright tread across its foot
      thin("louvre", [Q(roundRect(6.94, 7.36, 1.265, 1.49, 0.05, 2))], 0.006);
      nub(m, "steel", ...along(e, 6.95, 7.35), 1.245, 1.285, sd, W - 0.005, W + 0.02);
    });
    m.scope("marks", () => {
      // the data table behind the door; the flash of the high voltage warning
      const q: Ring[] = [rect(6.28, 1.64, 6.29, 1.95), rect(6.28, 1.64, 6.47, 1.65)];
      for (const [y, l] of [[1.94, 0.3], [1.9, 0.24], [1.86, 0.27], [1.79, 0.2], [1.75, 0.24]] as const) q.push(rect(6.33, y, 6.33 + l, y + 0.014));
      thin("emblem", q.map(Q), 0.006);
      if (k.flash) thin("yellow", [Q([[7.6, 3.33], [7.635, 3.335], [7.625, 3.46], [7.61, 3.46]]), Q([[7.6, 3.2], [7.63, 3.31], [7.61, 3.33], [7.585, 3.315]])], 0.006);
    });
  });
}

// --- the roof ------------------------------------------------------------------------------------------------------

/** A strip over the roof from side to side, d off it. */
function rib(m: MeshBuilder, mat: string, x0: number, x1: number, d: number, zs: readonly number[]): void {
  const out: Vec3[] = [], P = (x: number, z: number): Vec3 => [x, roofAt(z) + d, z];
  for (let i = 1; i < zs.length; i++) { const a = zs[i - 1]!, b = zs[i]!; out.push(P(x0, a), P(x1, a), P(x1, b), P(x0, a), P(x1, b), P(x0, b)); }
  m.facets(mat, out, [0, 1, 0]);
}
const ARCH = [-1.19, -0.94, -0.64, -0.2, 0.2, 0.64, 0.94, 1.19];

/** The hood over the middle: every side slopes into the roof. */
export const HOOD = { top: 4.39, x0: 1.1, x1: 2.12, z0: 0.78, z1: 0.98 } as const;

function roof(m: MeshBuilder, seams: readonly number[]): void {
  m.scope("gutters", () => {
    for (const s of [-1, 1]) {
      const y = roofAt(1.16), q: Ring = ([[1.135, y - 0.02], [1.175, y - 0.03], [1.185, y + 0.045], [1.145, y + 0.05]] as const).map((p): [number, number] => [s * p[0], p[1]]);
      m.sweep("roof", "x", q, -6.35, q, 6.35);
    }
  });
  m.scope("joints", () => { for (const x of seams) for (const e of [-1, 1]) rib(m, "roofSeam", ...along(e, x, x + 0.018), 0.005, ARCH); });
  m.scope("middle hood", () => {
    const h = HOOD, B = roofAt(h.z1) - 0.01;
    for (const e of [-1, 1]) m.facets("hood", [[e * h.x0, h.top, -h.z0], [e * h.x0, h.top, h.z0], [e * h.x1, B, h.z1], [e * h.x0, h.top, -h.z0], [e * h.x1, B, h.z1], [e * h.x1, B, -h.z1]], [e, 1, 0]);
    for (const s of [-1, 1]) m.facets("hood", [[-h.x0, h.top, s * h.z0], [h.x0, h.top, s * h.z0], [h.x1, B, s * h.z1], [-h.x0, h.top, s * h.z0], [h.x1, B, s * h.z1], [-h.x1, B, s * h.z1]], [0, 1, s]);
    m.facets("hood", [[-h.x0, h.top, -h.z0], [h.x0, h.top, -h.z0], [h.x0, h.top, h.z0], [-h.x0, h.top, -h.z0], [h.x0, h.top, h.z0], [-h.x0, h.top, h.z0]], [0, 1, 0]);
    for (const e of [-1, 1]) {
      // the joint of its two halves' lids, the lifting hooks
      m.facets("roofSeam", [[e * 0.36, h.top + 0.004, -h.z0], [e * 0.38, h.top + 0.004, -h.z0], [e * 0.38, h.top + 0.004, h.z0], [e * 0.36, h.top + 0.004, -h.z0], [e * 0.38, h.top + 0.004, h.z0], [e * 0.36, h.top + 0.004, h.z0]], [0, 1, 0]);
      for (const s of [-1, 1]) m.rod("hood", [e * 0.95, h.top - 0.01, s * 0.7], [e * 0.95, h.top + 0.05, s * 0.7], 0.018, 4);
    }
  });
}

/** What changes with the livery. */
export interface BodyStyle {
  number: string;
  /** The lines' paint; the thin one under the roof. */
  line: string;
  upper: boolean;
  /** The windscreens' frames, the side windows'. */
  frame: string;
  sideFrame: string;
  /** The ledges' paint, the height of the lower one. */
  ledge: string;
  foot: number;
  flash: boolean;
  /** The apron carried round to the rail, or ending over a vee'd plough. */
  round: boolean;
  /** The grip on the cab's roof: [|x|, y, z to the viewer's right]. */
  hoop: ReadonlyArray<readonly [number, number, number]>;
  /** The cross joints of the roof. */
  seams: readonly number[];
}

/** The whole body. */
export function obb1110Body(m: MeshBuilder, k: BodyStyle): void {
  const sp = bodySpec();
  m.scope("shell", () => shell(m, sp));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front face" : "rear face", () => {
    m.scope("paint", () => { for (const s of [-1, 1]) paint(m, e, s, k.line, k.upper); });
    m.scope("mouldings", () => mouldings(m, e, k));
    m.scope("screens", () => screens(m, sp, e, k.frame));
    m.scope("emblem", () => emblem(m, sp, e, k.number));
    m.scope("lamps", () => lamps(m, e));
    m.scope("apron", () => apron(m, e, k.round));
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, sp, s, k));
  m.scope("roof", () => roof(m, k.seams));
}
