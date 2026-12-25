// The Skoda 65E / 66E body of the CD 150 and 151 (cd150.ts), measured on photographs with fitted cameras
// (assets/cd-150: 150 226 and 150 203 from the sides, 150 222 and 150 209 from the front), the scale from the
// locomotive's own lettering: 8.30 m between the pivots, 3.20 m wheelbase.
//
// Metres over the rail and from the middle: the wall 0.92 to the gutter at 3.55, 2.95 wide; the roof's sheets
// slope from the gutter to a flat top at 3.97, 0.93 off the centre. The end: upright at 7.95 from 1.80 to the
// crease at 2.56, set back to 7.77 at 1.5 under it, the screens' plane leaning back 0.68 a metre above it, its
// edge an arch closing at 3.87. Behind the arch a narrow facet runs from the crease up to the wall's edge at
// 6.92, and the cab roof falls from 3.97 to the arch. Screens 0.055 to 1.31 off the centre, 2.72 to 3.53 up;
// the lamp pod 0.6 by 0.29 at 3.70. Lamps at 0.82 and 1.08, 1.655 up; plate 0.96 wide.
// The grille side: two banks of two by two dark filters (2.75 to 5.52 m, 2.47 to 2.88 and 3.0 to 3.43 up) and
// the shutters under the roof's hood (2.74 to 3.51); the other side four windows, 2.75 to 3.22.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { bandAt, bandPieces, emblem, emblemWidth, splitHeights, type Band } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { faceAt, numberText, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { wordmarkAt, type Wordmark } from "./letters.ts";

export const W = 1.475, FOOT = 0.92, GUTTER = 3.55, CREASE = 2.56;
/** Where the ribbed machine room meets the smooth cab. */
export const CAB_X = 5.95;
/** The end's upright face, and the under edge of its number and lamps. */
export const NOSE_X = 7.95;
/** The door rails and the door's window, from the middle; the machine room's windows on the left (-z) side. */
export const DOOR_RAILS = [6.165, 7.029] as const;
export const DOOR_WINDOW = [6.35, 6.86, 2.62, 3.34] as const;
export const WINDOWS: ReadonlyArray<readonly [number, number]> = [[-4.735, -3.88], [-1.44, -0.575], [0.535, 1.38], [3.815, 4.65]];
export const WINDOW_Y = [2.745, 3.22] as const;
/** The filters: panes along x (mirrored to the other bank) and their two rows. */
export const FILTERS: ReadonlyArray<readonly [number, number]> = [[2.76, 4.08], [4.18, 5.52]];
/** The CD engines' two rows and the 350s' three. */
export const FILTER_ROWS: ReadonlyArray<readonly [number, number]> = [[2.465, 2.88], [3.005, 3.435]];
export const FILTER_ROWS_350: ReadonlyArray<readonly [number, number]> = [[1.87, 2.335], [2.42, 2.885], [2.97, 3.435]];
/** The hood over the machine room: half its length, and its section on the right (the shutters' wall) and the left (the grille slope). */
export const HOOD = 2.07;
const HOOD_WALL = W + 0.03;
const HOOD_TOP: Ring = [[HOOD_WALL, GUTTER], [1.22, 3.87], [1.0, 4.11], [-0.78, 4.48]];
const SLOPE: readonly [readonly [number, number], readonly [number, number]] = [[-0.8, 4.47], [-1.44, 3.62]];

export interface Cd150Paint {
  number: string;
  /** The machine room's bands from the foot to the gutter (a fourth entry: the ribs' paint). */
  bands: readonly Band[];
  /** The cabs' sides and the ends below the crease, where they differ. */
  cabBands?: readonly Band[];
  noseBands?: readonly Band[];
  /** The door's own paint, over its whole height. */
  door?: string;
  /** The field round the screens, the facet beside it and the first of the roof behind it. */
  crown: string;
  facet: string;
  dome: string;
  /** The hood's frames round the grilles on its slope. */
  hoodFrame: string;
  /** The buffer beam and the skirt. */
  skirt: string;
  /** Red plates with raised figures, or the number painted: in `ink` on the ends, white on the lower band. */
  plates: boolean;
  ink: string;
  sideEmblem: boolean;
  /** Emblem in front of the lettering near the machine room's middle, instead of on the cover by the cab. */
  emblemInField: boolean;
  /** The number also painted white on the lower band, with what stands before it; its middle, from the vehicle's. */
  bandNumber?: { prefix: string; at: readonly [number, number] };
  /** Plates on the skirt instead of the machine room. */
  skirtPlates?: boolean;
  /** The filters' banks (rows, low first) and their frame's paint. */
  filterRows: ReadonlyArray<readonly [number, number]>;
  filterFrame?: string;
  /** An air conditioner's box over each cab. */
  airCon?: boolean;
  /** Teeth of paint across the walls, each a triangle as seen from its side, and the paint of the filters under them. */
  teeth?: { mat: string; filter: string; tris: ReadonlyArray<Ring> };
  frontEmblem: boolean;
  wordmark?: Wordmark;
  /** The door rails and the ends' rails, and the treads' edges. */
  rail: string;
  tread: string;
}

// --- the shell -------------------------------------------------------------------------------

type P2 = readonly [number, number];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** `ring` cut to the convex, anticlockwise `by`; empty where they do not meet. */
function clip(ring: Ring, by: Ring): Ring {
  let out: Ring = ring;
  for (let i = 0; i < by.length && out.length; i++) {
    const a = by[i]!, b = by[(i + 1) % by.length]!, next: Ring = [];
    const d = (p: readonly [number, number]): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    for (let k = 0; k < out.length; k++) {
      const p = out[k]!, q = out[(k + 1) % out.length]!, dp = d(p), dq = d(q);
      if (dp >= 0) next.push(p);
      if (dp * dq < 0) next.push([p[0] + ((q[0] - p[0]) * dp) / (dp - dq), p[1] + ((q[1] - p[1]) * dp) / (dp - dq)]);
    }
    out = next;
  }
  return out;
}
/** The teeth on side s in model x, anticlockwise: each side shows a viewer the same picture. */
const teethOf = (p: Cd150Paint, s: number): Ring[] => (p.teeth?.tris ?? []).map(([a, b, c]): Ring => (s > 0 ? [a!, b!, c!] : [[-c![0], c![1]], [-b![0], b![1]], [-a![0], a![1]]]));
/** The teeth over one flat polygon of side s, `d` proud of it. */
function teethOn(m: MeshBuilder, p: Cd150Paint, s: number, z: number, ring: Ring, d: number, mat?: string): void {
  if (!p.teeth) return;
  const at = wallAt(s, z), n: Vec3 = [0, 0, s];
  const cut = teethOf(p, s).map((t) => clip(ring, t)).filter((q) => q.length > 2 && Math.abs(area(q)) > 1e-4);
  if (cut.length) surfaceDecal(m, mat ?? p.teeth.mat, at, n, cut, d);
}
const area = (q: Ring): number => q.reduce((a, v, i) => { const w = q[(i + 1) % q.length]!; return a + (v[0] * w[1] - w[0] * v[1]) / 2; }, 0);
/** A level strip's stretches along the side by their paint. */
function stretches(p: Cd150Paint, s: number, mat: string, x0: number, x1: number, y: number): Array<readonly [number, number, string]> {
  if (!p.teeth) return [[x0, x1, mat]];
  const cuts: Array<readonly [number, number]> = [];
  for (const t of teethOf(p, s)) {
    const xs: number[] = [];
    for (let i = 0; i < 3; i++) { const a = t[i]!, b = t[(i + 1) % 3]!; if ((a[1] - y) * (b[1] - y) < 0) xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
    if (xs.length === 2) cuts.push([Math.max(x0, Math.min(xs[0]!, xs[1]!)), Math.min(x1, Math.max(xs[0]!, xs[1]!))]);
  }
  const out: Array<readonly [number, number, string]> = [];
  let x = x0;
  for (const [a, b] of cuts.filter(([u, v]) => v - u > 0.02).sort((u, v) => u[0] - v[0])) { if (a - x > 0.02) out.push([x, a, mat]); out.push([a, b, p.teeth.mat]); x = b; }
  if (x1 - x > 0.02) out.push([x, x1, mat]);
  return out;
}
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

/** The end's centre line: its distance from the middle by height. */
const PROFILE: P2[] = [[FOOT, 7.735], [1.24, 7.745], [1.5, 7.77], [1.8, NOSE_X], [CREASE, NOSE_X], [3.48, 7.31]];
const LEAN = 0.683, PLANE = Math.hypot(1, LEAN);
export const noseX = (y: number): number => (y <= 3.48 ? lerpTable(PROFILE, y) : 7.31 - (y - 3.48) * LEAN);
/** The end's plan at three heights, [off the centre, back from the centre line]: the face, the corner, the facet, the wall. */
const PLAN_LOW: P2[] = [[0, 0], [1.2, 0], [1.34, 0.045], [1.425, 0.125], [1.432, 0.135], [W, 0.3]];
const PLAN_SCREEN: P2[] = [[0, 0], [1.325, 0], [1.37, 0.02], [1.41, 0.085], [1.436, 0.17], [W, 0.36]];
const PLAN_TOP: P2[] = [[0, 0], [1.325, 0], [1.36, 0.02], [1.39, 0.07], [W, 0.39], [W, 0.39]];
const planAt = (y: number): P2[] => {
  const mix = (a: P2[], b: P2[], t: number): P2[] => a.map((p, i): P2 => [p[0] + (b[i]![0] - p[0]) * t, p[1] + (b[i]![1] - p[1]) * t]);
  if (y <= CREASE) return PLAN_LOW;
  if (y <= 2.66) return mix(PLAN_LOW, PLAN_SCREEN, (y - CREASE) / 0.1);
  return mix(PLAN_SCREEN, PLAN_TOP, (y - 2.66) / 0.82);
};
/** The arch over the screens: on their plane, on its rounded edge, and the cab roof's section behind it. */
const ARCH_IN: P2[] = [[1.325, 3.48], [1.31, 3.56], [1.24, 3.65], [1.12, 3.72], [0.92, 3.765], [0.58, 3.79], [0, 3.8]];
const ARCH_OUT: P2[] = [[1.39, 3.48], [1.37, 3.58], [1.295, 3.69], [1.16, 3.775], [0.95, 3.825], [0.6, 3.855], [0, 3.868]];
const ROOF_FRONT: P2[] = [[W, 3.48], [1.425, 3.615], [1.315, 3.74], [1.16, 3.825], [0.95, 3.875], [0.6, 3.9], [0, 3.91]];
const ROOF_X = 6.92;
const ROOF_BACK: P2[] = [[W, GUTTER], [1.3, 3.68], [1.13, 3.806], [0.98, 3.918], [0.93, 3.955], [0.6, 3.965], [0, 3.97]];

function end(m: MeshBuilder, e: number, p: Cd150Paint): void {
  const nose = p.noseBands ?? p.cabBands ?? p.bands, cab = p.cabBands ?? p.bands;
  const at = (z: number, y: number, back: number): Vec3 => [e * (noseX(y) - back), y, z];
  const inner: Vec3 = [e * 6.4, 2.2, 0];
  const rows = splitHeights([...nose, ...cab], FOOT, 3.48, [1.24, 1.5, 1.8, CREASE, 2.66]);
  m.scope("skin", () => {
    for (let i = 1; i < rows.length; i++) {
      const [y0, y1] = [rows[i - 1]!, rows[i]!], ym = (y0 + y1) / 2;
      const [lo, hi] = [planAt(y0), planAt(y1)];
      const front = ym > CREASE ? p.crown : bandAt(nose, ym)[2], wall = bandAt(cab, ym)[2];
      quad(m, front, at(-lo[1]![0], y0, 0), at(lo[1]![0], y0, 0), at(hi[1]![0], y1, 0), at(-hi[1]![0], y1, 0), inner);
      for (const s of [-1, 1]) {
        for (let k = 2; k < lo.length; k++) {
          const mat = k < 4 || (p.teeth && ym < CREASE) ? front : k === 4 && ym > CREASE ? p.facet : wall;
          const q = (r: P2, y: number) => at(s * r[0], y, r[1]);
          quad(m, mat, q(lo[k - 1]!, y0), q(lo[k]!, y0), q(hi[k]!, y1), q(hi[k - 1]!, y1), inner);
        }
        const [a, b] = [at(s * W, y0, lo[5]![1]), at(s * W, y1, hi[5]![1])];
        quad(m, wall, [e * CAB_X, y0, s * W], a, b, [e * CAB_X, y1, s * W], inner);
        teethOn(m, p, s, W, [[e * CAB_X, y0], [a[0], y0], [b[0], y1], [e * CAB_X, y1]], 0.003);
      }
    }
    // the wall's last strip, up to the sloping gutter
    for (const s of [-1, 1]) m.facets(bandAt(cab, 3.5)[2], [[e * CAB_X, 3.48, s * W], [e * ROOF_X, 3.48, s * W], [e * CAB_X, GUTTER, s * W]], [0, 0, s]);
  });
  m.scope("arch", () => {
    const flat: Vec3[] = [];
    const ring = [...ARCH_IN.map(([z, y]) => at(z, y, 0)), ...[...ARCH_IN].reverse().slice(1).map(([z, y]) => at(-z, y, 0))];
    for (let i = 2; i < ring.length; i++) flat.push(ring[0]!, ring[i - 1]!, ring[i]!);
    m.facets(p.crown, flat, [e, LEAN, 0]);
    for (const s of [-1, 1])
      for (let i = 1; i < ARCH_IN.length; i++) {
        const q = (k: number, t: number, back: number): Vec3 => at(s * (ARCH_IN[k]![0] + (ARCH_OUT[k]![0] - ARCH_IN[k]![0]) * t), ARCH_IN[k]![1] + (ARCH_OUT[k]![1] - ARCH_IN[k]![1]) * t, back);
        quad(m, p.crown, q(i - 1, 0, 0), q(i, 0, 0), q(i, 0.6, 0.02), q(i - 1, 0.6, 0.02), inner);
        quad(m, p.crown, q(i - 1, 0.6, 0.02), q(i, 0.6, 0.02), q(i, 1, 0.07), q(i - 1, 1, 0.07), inner);
      }
  });
  m.scope("cab roof", () => {
    for (const s of [-1, 1])
      for (let i = 1; i < ARCH_OUT.length; i++) {
        const a = (k: number): Vec3 => at(s * ARCH_OUT[k]![0], ARCH_OUT[k]![1], 0.07);
        const b = (k: number): Vec3 => [e * ROOF_X, ROOF_FRONT[k]![1], s * ROOF_FRONT[k]![0]];
        const c = (k: number): Vec3 => [e * CAB_X, ROOF_BACK[k]![1], s * ROOF_BACK[k]![0]];
        quad(m, p.dome, a(i - 1), a(i), b(i), b(i - 1), inner);
        quad(m, "roof", b(i - 1), b(i), c(i), c(i - 1), inner);
      }
  });
}

/** The machine room: its walls by their paint, the roof's sheets, the floor. */
function middle(m: MeshBuilder, p: Cd150Paint): void {
  const X = CAB_X;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      for (const [y0, y1, mat] of bandPieces(p.bands, FOOT, GUTTER)) m.facets(mat, [[-X, y0, s * W], [X, y0, s * W], [X, y1, s * W], [-X, y0, s * W], [X, y1, s * W], [-X, y1, s * W]], [0, 0, s]);
      teethOn(m, p, s, W, rect(-X, FOOT, X, 3.48), 0.003);
      for (const [mat, a, b] of [["roof", ROOF_BACK[0]!, ROOF_BACK[4]!], ["roof", ROOF_BACK[4]!, ROOF_BACK[6]!]] as const)
        m.facets(mat, [[-X, a[1], s * a[0]], [X, a[1], s * a[0]], [X, b[1], s * b[0]], [-X, a[1], s * a[0]], [X, b[1], s * b[0]], [-X, b[1], s * b[0]]], [0, 1, s * 0.4]);
      // the gutter's lip, broken by the hood
      for (const [a, b] of [[-X, -HOOD - 0.01], [HOOD + 0.01, X]] as const) block(m, bandAt(p.bands, 3.5)[2], a, b, GUTTER - 0.02, GUTTER + 0.012, ...side(s, W - 0.02, W + 0.018));
    });
  m.scope("floor", () => {
    // to the walls' and the ends' foot, all round
    const half = PLAN_LOW.map(([z, back]): readonly [number, number] => [noseX(FOOT) - back, z]);
    const ring: Vec3[] = [];
    for (const [x, z] of half) ring.push([x, FOOT, z]);
    for (const [x, z] of [...half].reverse()) ring.push([-x, FOOT, z]);
    for (const [x, z] of half) ring.push([-x, FOOT, -z]);
    for (const [x, z] of [...half].reverse()) ring.push([x, FOOT, -z]);
    const pts: Vec3[] = [];
    for (let k = 2; k < ring.length; k++) pts.push(ring[0]!, ring[k - 1]!, ring[k]!);
    m.facets("underframe", pts, [0, -1, 0]);
  });
  // three pressed grooves along each roof sheet
  m.scope("roof grooves", () => {
    const [a, b] = [ROOF_BACK[0]!, ROOF_BACK[4]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const s of [-1, 1]) {
      const at: Place = (x, t, d) => [x, a[1] + (b[1] - a[1]) * t + ((a[0] - b[0]) / l) * d, s * (a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * d)];
      const q: Ring[] = [];
      for (const [x0, x1] of [[-5.85, -2.6], [2.6, 5.85]] as const) for (const t of [0.24, 0.45, 0.66]) q.push(rect(x0, t, x1, t + 0.03));
      surfaceDecal(m, "roofSeam", at, [0, 1, s * 0.7], q, 0.004);
    }
  });
}

/** The CD emblem centred at u, its foot at v: 1.6 times as wide as high on the photographs, wider than the shared outline. */
function mark(u: number, v: number, h: number, flip: boolean): Array<[number, number]> {
  const w = emblemWidth(h), k = (1.6 * h) / w;
  return emblem(flip ? w / 2 : -w / 2, v, h, flip).map(([a, b]): [number, number] => [u + a * k, b]);
}

// --- the ends' fittings ------------------------------------------------------------------------

const onScreen = (e: number): Place => (z, y, d) => [e * (noseX(y) + d / PLANE), y + (d * LEAN) / PLANE, z];

export function cd150End(m: MeshBuilder, e: 1 | -1, p: Cd150Paint): void {
  end(m, e, p);
  const plane = onScreen(e), up: Vec3 = [e, LEAN, 0], n: Vec3 = [e, 0, 0];
  const breaks = [3.48];
  m.scope("windscreen", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const [a, b] = side(s, 0.055, 1.31), [c, d] = side(s, 0.1, 1.268);
        m.scope("frame", () => surfacePanel(m, "rubber", plane, up, roundRect(a, b, 2.716, 3.527, 0.08), 0, 0.012, [], breaks));
        m.scope("glass", () => surfacePanel(m, "glass", plane, up, roundRect(c, d, 2.755, 3.488, 0.05), 0.01, 0.018, [], breaks));
      });
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      // hinged on a bolted cover under each pane, leaning outward
      const z = s * 0.78, pt = (zz: number, y: number, d: number) => plane(zz, y, d);
      surfaceDecal(m, "seam", plane, up, [rect(z - 0.2, 2.665, z + 0.2, 2.672), rect(z - 0.2, 2.585, z - 0.193, 2.665), rect(z + 0.193, 2.585, z + 0.2, 2.665)], 0.004);
      m.rod("rubber", pt(z, 2.64, 0.01), pt(z + s * 0.17, 2.98, 0.05), 0.012, 4, false);
      m.rod("rubber", pt(z + s * 0.09, 2.82, 0.03), pt(z + s * 0.27, 3.18, 0.03), 0.013, 4, false);
    }
  });
  m.scope("screen rail", () => {
    // on the pillar, by the viewer's left pane
    const z = e * 0.01, k = e * 0.03;
    m.rod(p.rail, plane(z + k, 2.86, 0), plane(z, 2.9, 0.06), 0.014, 5);
    m.rod(p.rail, plane(z, 2.9, 0.06), plane(z, 3.32, 0.06), 0.014, 5, false);
    m.rod(p.rail, plane(z, 3.32, 0.06), plane(z + k, 3.36, 0), 0.014, 5);
  });
  m.scope("lamps", () => {
    m.scope("headlight", () => pod(m, e, p.crown));
    for (const s of [-1, 1])
      for (const [i, z] of [s * 0.82, s * 1.08].entries())
        m.scope(`${s > 0 ? "right" : "left"} marker ${i}`, () => {
          // an upright lamp in a pocket of the panel leaning in under it
          boss(m, "steel", "x", ngon(12, 0.12, 0, z, 1.655), e * 7.76, e * 7.94);
          surfaceDecal(m, i === 0 ? "lampHead" : "lampTail", faceAt(e, 7.94), n, [ngon(12, 0.098, 0, z, 1.655)], 0.004);
        });
    m.scope("pockets", () => {
      const lean: Place = (z, y, d) => [e * (noseX(y) + d), y, z];
      // each pocket stops where the end's corner begins
      for (const s of [-1, 1]) surfaceDecal(m, "pocket", lean, [e, -0.5, 0], [rect(...([s * 0.68, 1.512, s * 1.195, 1.785] as const))], 0.004);
    });
  });
  m.scope("number plate", () => {
    const y = 1.655;
    if (p.plates) {
      m.scope("housing", () => surfacePanel(m, "plateRim", faceAt(e, NOSE_X), n, rect(-0.48, y - 0.1, 0.48, y + 0.1), -0.13, 0));
      surfaceDecal(m, "plate", faceAt(e, NOSE_X), n, [rect(-0.462, y - 0.082, 0.462, y + 0.082)], 0.004);
      numberText(m, "white", faceAt(e, NOSE_X), n, p.number, 0, y, 0.13, 0.009, e > 0);
    } else {
      const lean: Place = (z, yy, d) => [e * (noseX(yy) + d), yy, z];
      numberText(m, p.ink, lean, [e, -0.5, 0], p.number, 0, y, p.ink === "white" ? 0.2 : 0.15, 0.006, e > 0);
    }
  });
  if (p.frontEmblem) m.scope("emblem", () => {
    m.facets("logo", mark(0, 1.925, 0.37, e > 0).map(([z, y]): Vec3 => [e * (NOSE_X + 0.005), y, z]), n);
  });
  const wm = p.wordmark;
  if (wm?.end) m.scope("wordmark", () => {
    const { h, v, u } = wm.end!;
    for (const r of wordmarkAt(wm.runs, e > 0 ? -u : u, v, h, e > 0, wm.style, "centre")) m.facets(r.mat, r.tris.map(([z, y]): Vec3 => [e * (NOSE_X + 0.005), y, z]), n);
  });
  m.scope("handrails", () => {
    const x = NOSE_X + 0.055;
    // right across under the crease, a short one at the viewer's left, and the bent one round the corner's foot
    m.rod(p.rail, [e * x, 2.47, -1.3], [e * x, 2.47, 1.3], 0.016, 6);
    for (const z of [-1.18, 0, 1.18]) m.rod(p.rail, [e * (NOSE_X - 0.01), 2.47, z], [e * x, 2.47, z], 0.012, 4, false);
    m.rod(p.rail, [e * x, 1.965, e * 0.9], [e * x, 1.965, e * 1.24], 0.015, 6);
    for (const z of [0.93, 1.19]) m.rod(p.rail, [e * (NOSE_X - 0.01), 1.965, e * z], [e * x, 1.965, e * z], 0.012, 4, false);
    const post: Vec3[] = ([[7.81, 1.72, 1.42], [7.92, 1.72, 1.44], [7.9, 1.6, 1.45], [7.78, 1.22, 1.44], [7.66, 1.2, 1.4]] as const).map(([a, y, z]) => [e * a, y, e * z]);
    for (let i = 1; i < post.length; i++) m.rod(p.rail, post[i - 1]!, post[i]!, 0.016, 5);
  });
  m.scope("step board", () => {
    const [x0, x1] = [e * 7.7, e * 8.1].sort((a, b) => a - b) as [number, number];
    block(m, bandAt(p.noseBands ?? p.cabBands ?? p.bands, 1.45)[2], x0, x1, 1.485, 1.508, -1.2, 1.2);
  });
}

/** The headlamp: an oval pod standing out of the arch, two lenses in its dark mouth. */
function pod(m: MeshBuilder, e: number, paint: string): void {
  const Y = 3.7, H = 0.145, L = 0.3 - H;
  const oval = (h: number, l: number): Ring => [...Array.from({ length: 7 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (i / 6) * Math.PI; return [l + h * Math.cos(a), Y + h * Math.sin(a)]; }),
    ...Array.from({ length: 7 }, (_, i): [number, number] => { const a = Math.PI / 2 + (i / 6) * Math.PI; return [-l + h * Math.cos(a), Y + h * Math.sin(a)]; })];
  const outer = oval(H, L), mouth = oval(H - 0.016, L);
  const [xb, xf, xl] = [e * 6.98, e * 7.5, e * 7.42];
  m.scope("pod", () => {
    m.sweep(paint, "x", outer, xb, outer, xf, false);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length, [a, b, c, d] = [outer[i]!, outer[j]!, mouth[j]!, mouth[i]!];
      m.facets(paint, [[xf, a[1], a[0]], [xf, b[1], b[0]], [xf, c[1], c[0]], [xf, a[1], a[0]], [xf, c[1], c[0]], [xf, d[1], d[0]]], [e, 0, 0]);
      m.facets("pocket", [[xf, c[1], c[0]], [xf, d[1], d[0]], [xl, d[1], d[0]], [xf, c[1], c[0]], [xl, d[1], d[0]], [xl, c[1], c[0]]], [0, Y - (c[1] + d[1]) / 2, -(c[0] + d[0]) / 2]);
    }
    m.facets("pocket", mouth.slice(2).flatMap((q, i): Vec3[] => [[xl, mouth[0]![1], mouth[0]![0]], [xl, mouth[i + 1]![1], mouth[i + 1]![0]], [xl, q[1], q[0]]]), [e, 0, 0]);
  });
  m.scope("lenses", () => {
    for (const z of [-0.122, 0.122]) {
      surfaceDecal(m, "steel", faceAt(e, 7.42), [e, 0, 0], [ngon(12, 0.105, 0, z, Y)], 0.01);
      surfaceDecal(m, "lampHead", faceAt(e, 7.42), [e, 0, 0], [ngon(12, 0.09, 0, z, Y)], 0.014);
    }
  });
}

// --- the sides -----------------------------------------------------------------------------------

type Gap = readonly [number, number, number, number];
/** The pressed ribs' heights: every 0.1346 m from just over the lower band to the gutter's strip. */
export const RIBS: readonly number[] = Array.from({ length: 13 }, (_, i) => 1.827 + i * 0.1346);

/** One pressed rib: a low ridge, shut at its ends. */
function rib(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y: number): void {
  const h = 0.034, d = 0.024;
  const P = (x: number, yy: number, o: number): Vec3 => [x, yy, s * (W + o)];
  for (const k of [-1, 1]) m.facets(mat, [P(x0, y + k * h, 0), P(x1, y + k * h, 0), P(x1, y, d), P(x0, y + k * h, 0), P(x1, y, d), P(x0, y, d)], [0, k, s]);
  for (const [x, k] of [[x0, -1], [x1, 1]] as const) m.facets(mat, [P(x, y - h, 0), P(x, y, d), P(x, y + h, 0)], [k, 0, 0]);
}

function ribs(m: MeshBuilder, s: number, p: Cd150Paint, gaps: readonly Gap[]): void {
  m.scope("ribs", () => {
    for (const y of RIBS) {
      const band = bandAt(p.bands, y), cuts = gaps.filter((g) => g[2] < y + 0.034 && g[3] > y - 0.034).sort((a, b) => a[0] - b[0]);
      let x = -5.72;
      for (const [a, b] of [...cuts, [5.72, 5.72] as const]) {
        if (a - x > 0.06) for (const [u, v, mat] of stretches(p, s, band[3] ?? band[2], x, a, y)) rib(m, mat, s, u, v, y);
        x = Math.max(x, b);
      }
    }
  });
}

export function cd150Side(m: MeshBuilder, s: 1 | -1, p: Cd150Paint): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  const covers: ReadonlyArray<readonly [number, number]> = s > 0 ? [[-1.92, -0.945], [0.885, 1.88]] : [[-4.82, -3.81], [3.77, 4.74]];
  const gaps: Gap[] = covers.map(([a, b]) => [a - 0.02, b + 0.02, 1.895, 2.475]);
  const bank: readonly [number, number] = [p.filterRows[0]![0] - 0.06, 3.475];
  if (s > 0) gaps.push([-5.58, -2.7, bank[0], bank[1]], [2.7, 5.58, bank[0], bank[1]], [-HOOD - 0.01, HOOD + 0.01, 2.68, 3.6]);
  else gaps.push(...WINDOWS.map(([a, b]): Gap => [a - 0.02, b + 0.02, ...WINDOW_Y]));
  ribs(m, s, p, gaps);
  const paint = (y: number) => bandAt(p.bands, y)[2];

  if (s > 0) m.scope("machine room grilles", () => {
    for (const [i, k] of [-1, 1].entries())
      m.scope(`bank ${i + 1}`, () => {
        const ex = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [-b, -a]);
        const [x0, x1] = ex(2.71, 5.57);
        // a low frame with a ledge between its rows
        m.scope("housing", () => { for (const [y0, y1, mat] of p.filterFrame ? [[bank[0], bank[1], p.filterFrame] as const] : bandPieces(p.bands, bank[0], bank[1])) surfacePanel(m, mat, at, n, rect(x0, y0, x1, y1), 0, 0.02); });
        teethOn(m, p, s, W, rect(x0, bank[0], x1, bank[1]), 0.023);
        for (let q = 1; q < p.filterRows.length; q++) {
          const y = (p.filterRows[q - 1]![1] + p.filterRows[q]![0]) / 2, mat = p.filterFrame ?? paint(y);
          for (const [u, v, paintOf] of stretches(p, s, mat, x0 - 0.01, x1 + 0.01, y)) surfacePanel(m, paintOf, at, n, rect(u, y - 0.0125, v, y + 0.0125), 0.01, 0.045);
        }
        m.scope("filters", () => {
          for (const [y0, y1] of p.filterRows) for (const [a, b] of FILTERS) {
            const [u0, u1] = ex(a, b);
            surfaceDecal(m, "filter", at, n, [rect(u0, y0, u1, y1)], 0.026);
            teethOn(m, p, s, W, rect(u0, y0, u1, y1), 0.029, p.teeth?.filter);
            const lines: Ring[] = [];
            for (let q = 1; q < 10; q++) { const u = u0 + ((u1 - u0) * q) / 10; lines.push(rect(u - 0.006, y0 + 0.02, u + 0.006, y1 - 0.02)); }
            surfaceDecal(m, "filterLine", at, n, lines, p.teeth ? 0.032 : 0.029);
          }
        });
      });
  });
  else m.scope("machine room windows", () => {
    for (const [i, [a, b]] of WINDOWS.entries())
      m.scope(`window ${i + 1}`, () => {
        surfacePanel(m, "rubber", at, n, roundRect(a, b, WINDOW_Y[0], WINDOW_Y[1], 0.07), 0, 0.02);
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.03, b - 0.03, WINDOW_Y[0] + 0.03, WINDOW_Y[1] - 0.03, 0.045), 0.01, 0.026));
      });
  });
  m.scope("covers", () => {
    for (const [a, b] of covers) {
      surfacePanel(m, paint(2.2), at, n, rect(a, 1.9, b, 2.455), 0, 0.025);
      block(m, paint(2.2), a - 0.02, b + 0.02, 2.455, 2.475, ...side(s, W - 0.005, W + 0.045));
    }
  });
  m.scope("battery box", () => {
    const y0 = 1.065, y1 = 1.5 - (p.plates ? 0.01 : 0.012), mat = paint(1.3);
    surfacePanel(m, "seam", at, n, roundRect(-0.82, 0.82, y0, y1, 0.04), 0, 0.012);
    surfacePanel(m, mat, at, n, roundRect(-0.803, 0.803, y0 + 0.017, y1 - 0.017, 0.03), 0.005, 0.026);
    teethOn(m, p, s, W, rect(-0.79, y0 + 0.03, 0.79, y1 - 0.03), 0.029);
    for (const y of p.teeth ? [] : [1.18, 1.39]) surfacePanel(m, mat, at, n, rect(-0.72, y, 0.72, y + 0.022), 0.02, 0.04);
  });
  m.scope("number plate", () => {
    if (p.plates) {
      const y = p.skirtPlates ? 0.835 : 2.1325;
      m.scope("housing", () => surfacePanel(m, "plateRim", at, n, rect(-0.44, y - 0.1125, 0.44, y + 0.1125), 0, 0.03));
      surfaceDecal(m, "plate", at, n, [rect(-0.422, y - 0.0945, 0.422, y + 0.0945)], 0.034);
      numberText(m, "white", at, n, p.number, 0, y, 0.135, 0.039, s < 0);
    }
    if (p.bandNumber) {
      // painted on the lower band, the European number's first figures small before it
      const { prefix, at: [x, y] } = p.bandNumber;
      numberText(m, "white", at, n, p.number, s * x, y, 0.165, 0.005, s < 0);
      numberText(m, "white", at, n, prefix, s * (x - 0.695), y - 0.035, 0.095, 0.005, s < 0);
    }
  });
  if (p.sideEmblem) m.scope("emblem", () => {
    if (p.emblemInField) m.facets("logo", mark(s > 0 ? -4.875 : 3.02, 1.9, s > 0 ? 0.33 : 0.32, s < 0).map(([u, v]) => at(u, v, 0.026)), n);
    else if (p.skirtPlates) m.facets("logo", mark(s * -4.2, 1.53, 0.32, s < 0).map(([u, v]) => at(u, v, 0.006)), n);
    else {
      // on the cover behind the viewer's left cab
      m.facets("logo", mark(s > 0 ? -1.43 : 4.255, 1.97, 0.35, s < 0).map(([a, v]) => at(a, v, 0.029)), n);
    }
  });
  const wm = p.wordmark;
  if (wm?.side) m.scope("wordmark", () => {
    const { h, v, u } = wm.side!;
    const runs = u !== undefined ? wordmarkAt(wm.runs, s > 0 ? u : -u, v, h, s < 0, wm.style, "centre") : wordmarkAt(wm.runs, s > 0 ? -4.5 : 2.62, v, h, s < 0, wm.style);
    for (const r of runs) m.facets(r.mat, r.tris.map(([x, y]) => at(x, y, 0.026)), n);
  });
  m.scope("skirt", () => {
    // lowered between the bogies
    const q: Ring = [[-1.0, 0.715], [1.0, 0.715], [1.84, FOOT], [-1.84, FOOT]];
    surfacePanel(m, p.skirt, at, n, q, -0.05, 0);
    m.facets("underframe", q.length ? [[-1.0, 0.715, s * (W - 0.05)], [1.0, 0.715, s * (W - 0.05)], [1.84, FOOT, s * (W - 0.05)], [-1.0, 0.715, s * (W - 0.05)], [1.84, FOOT, s * (W - 0.05)], [-1.84, FOOT, s * (W - 0.05)]] : [], [0, 0, -s]);
    if (!p.skirtPlates) surfaceDecal(m, "plate", at, n, [rect(-0.13, 0.755, 0.13, 0.84)], 0.005);
  });
  m.scope("jacking pads", () => { for (const x of [-4.15, 4.15]) boss(m, paint(1.09), "z", ngon(10, 0.055, 0, x, 1.09), s * (W - 0.01), s * (W + 0.03)); });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      const ex = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      m.scope("door", () => {
        const [x0, x1] = ex(6.23, 6.965), [w0, w1] = ex(DOOR_WINDOW[0], DOOR_WINDOW[1]);
        surfaceDecal(m, "seam", at, n, [rect(x0, 1.665, x1, 1.683), rect(x0, 1.683, x0 + 0.016, 3.31), rect(x1 - 0.016, 1.683, x1, 3.31)], 0.004);
        surfaceDecal(m, "seam", at, n, [[[x0, 3.31], [x0 + 0.016, 3.31], [x0 + 0.13, 3.424], [x0 + 0.12, 3.44]], [[x0 + 0.13, 3.424], [x1 - 0.13, 3.424], [x1 - 0.12, 3.44], [x0 + 0.12, 3.44]], [[x1 - 0.016, 3.31], [x1, 3.31], [x1 - 0.12, 3.44], [x1 - 0.13, 3.424]]], 0.004);
        for (const [y0, y1, mat] of p.door ? [[1.7, 3.3, p.door] as const] : []) surfaceDecal(m, mat, at, n, [rect(x0 + 0.016, y0, x1 - 0.016, y1)], 0.003);
        surfaceDecal(m, "seam", at, n, [rect(x0 + 0.02, 1.935, x1 - 0.02, 1.947)], 0.0045);
        surfacePanel(m, "rubber", at, n, roundRect(w0, w1, DOOR_WINDOW[2], DOOR_WINDOW[3], 0.07), 0, 0.012);
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(w0 + 0.028, w1 - 0.028, DOOR_WINDOW[2] + 0.028, DOOR_WINDOW[3] - 0.028, 0.05), 0.008, 0.018));
        block(m, p.rail, ...ex(6.27, 6.4), 1.8, 1.825, ...side(s, W, W + 0.035));
      });
      m.scope("handrails", () => {
        for (const a of DOOR_RAILS) {
          const x = e * a, z = s * (W + 0.045);
          surfaceDecal(m, "channel", at, n, [rect(x - 0.05, 1.62, x + 0.05, 3.15)], 0.006);
          m.rod(p.rail, [x, 1.66, z], [x, 3.09, z], 0.021, 6); // even: the widest point, alike on both sides
          for (const [y, o] of [[1.66, -0.03], [3.09, 0.03]] as const) m.rod(p.rail, [x, y, z], [x, y + o, s * (W - 0.005)], 0.018, 4);
        }
      });
      m.scope("steps", () => {
        // two foot holes in the lower band
        const [x0, x1] = ex(6.41, 6.81);
        for (const y of [1.312, 1.06]) {
          surfaceDecal(m, "pocket", at, n, [roundRect(x0, x1, y, y + 0.145, 0.04)], 0.005);
          block(m, p.tread, x0 + 0.02, x1 - 0.02, y - 0.004, y + 0.018, ...side(s, W - 0.01, W + 0.022));
        }
      });
    });
}

// --- the hood --------------------------------------------------------------------------------------

/** The cooling hood: shutters in its upright right wall, a lid rising to the ridge, four grilles on the left slope. */
export function cd150Hood(m: MeshBuilder, p: Cd150Paint): void {
  const X = HOOD, foot = 2.69;
  const outline: Ring = [[HOOD_WALL, foot], ...HOOD_TOP, SLOPE[0] as [number, number], SLOPE[1] as [number, number], [-W - 0.012, 3.49], [-W - 0.012, 3.4]];
  const strip = (mat: string, a: P2, b: P2, n: Vec3) => m.facets(mat, [[-X, a[1], a[0]], [X, a[1], a[0]], [X, b[1], b[0]], [-X, a[1], a[0]], [X, b[1], b[0]], [-X, b[1], b[0]]], n);
  m.scope("housing", () => {
    for (let i = 1; i < HOOD_TOP.length; i++) strip("cooler", HOOD_TOP[i - 1]!, HOOD_TOP[i]!, [0, 1, 0.3]);
    strip("cooler", HOOD_TOP[3]!, SLOPE[0], [0, 1, -0.3]);
    strip(p.hoodFrame, SLOPE[0], SLOPE[1], [0, 0.5, -1]);
    strip(p.hoodFrame, SLOPE[1], outline[7]!, [0, 0.2, -1]);
    strip(p.hoodFrame, outline[7]!, outline[8]!, [0, 0, -1]);
    strip(p.hoodFrame, outline[8]!, [-W + 0.01, 3.4], [0, -1, 0]);
    for (const e of [-1, 1]) {
      // the ends, above the roof and beside the wall
      const c: Vec3 = [e * X, 3.75, 0], ring = outline.slice(1);
      m.facets("cooler", ring.flatMap((a, i): Vec3[] => { const b = ring[(i + 1) % ring.length]!; return [c, [e * X, a[1], a[0]], [e * X, b[1], b[0]]]; }), [e, 0, 0]);
      m.facets(bandAt(p.bands, 3)[2], [[e * X, foot, W - 0.01], [e * X, foot, HOOD_WALL], [e * X, GUTTER, HOOD_WALL], [e * X, foot, W - 0.01], [e * X, GUTTER, HOOD_WALL], [e * X, GUTTER, W - 0.01]], [e, 0, 0]);
    }
  });
  m.scope("shutters", () => {
    for (const [y0, y1, mat] of bandPieces(p.bands, foot, GUTTER)) strip(mat, [HOOD_WALL, y0], [HOOD_WALL, y1], [0, 0, 1]);
    strip(bandAt(p.bands, foot)[2], [W - 0.01, foot], [HOOD_WALL, foot], [0, -1, 0]);
    teethOn(m, p, 1, HOOD_WALL, rect(-X, foot, X, 3.48), 0.0025);
    const at = wallAt(1, HOOD_WALL), n: Vec3 = [0, 0, 1];
    for (const k of [-1, 1])
      m.scope(k > 0 ? "right" : "left", () => {
        const [a, b] = side(k, 0.045, 1.955);
        for (let i = 0; i < 3; i++) m.scope(`panel ${i + 1}`, () => surfaceDecal(m, "louvre", at, n, [rect(a + ((b - a) * i) / 3, 2.735, a + ((b - a) * (i + 1)) / 3, 3.51)], 0.004));
        for (let i = 0; i < 7; i++) {
          // a blade in the wall's own paint leaning out over a dark gap, inside the handrails' reach: the shutters
          // stand on one side only and the body stays centred across
          const y = 2.79 + i * 0.1035, mat = bandAt(p.bands, y + 0.03)[2];
          const q = (x: number): Vec3[] => [at(x, y + 0.066, 0.006), at(x, y + 0.012, 0.03), at(x, y, 0.006)];
          for (const [u, v, paint] of stretches(p, 1, mat, a + 0.01, b - 0.01, y + 0.03)) { const [c, d] = [q(u), q(v)]; m.facets(paint, [c[0]!, d[0]!, d[1]!, c[0]!, d[1]!, c[1]!], [0, 0.6, 1]); }
          const [l, r] = [q(a + 0.01), q(b - 0.01)];
          m.facets("louvre", [l[1]!, r[1]!, r[2]!, l[1]!, r[2]!, l[2]!], [0, -1, 0.2]);
        }
        for (const t of [1 / 3, 2 / 3]) { const x = a + (b - a) * t; surfacePanel(m, "slat", at, n, rect(x - 0.012, 2.735, x + 0.012, 3.51), 0.004, 0.033); }
      });
  });
  // the lid's joints and lifting eyes
  m.scope("lid", () => {
    for (const [i, off] of [[1, 0.012], [2, 0.012]] as const) { const [z, y] = HOOD_TOP[i]!; block(m, "roofSeam", -X + 0.02, X - 0.02, y - 0.012, y + off, z - 0.012, z + 0.016); }
    block(m, "cooler", -X - 0.01, X + 0.01, 4.46, 4.5, -0.83, -0.76);
  });
  m.scope("grilles", () => {
    const [[z0, y0], [z1, y1]] = [SLOPE[1], SLOPE[0]], l = Math.hypot(z1 - z0, y1 - y0);
    const at: Place = (x, t, d) => [x, y0 + (y1 - y0) * t + ((z1 - z0) / l) * d, z0 + (z1 - z0) * t - ((y1 - y0) / l) * d];
    const n: Vec3 = [0, z1 - z0, -(y1 - y0)];
    for (let i = 0; i < 4; i++)
      m.scope(`panel ${i + 1}`, () => {
        const xc = -1.485 + i * 0.99, [a, b] = [xc - 0.42, xc + 0.42];
        surfaceDecal(m, "louvre", at, n, [rect(a, 0.15, b, 0.95)], 0.004);
        for (let k = 0; k < 7; k++) {
          const t = 0.185 + k * 0.112;
          const q = (x: number): Vec3[] => [at(x, t, 0.006), at(x, t + 0.02, 0.035), at(x, t + 0.055, 0.006)];
          const [u, v] = [q(a + 0.01), q(b - 0.01)];
          m.facets("bar", [u[0]!, v[0]!, v[1]!, u[0]!, v[1]!, u[1]!], [0, -1, -1]);
          m.facets("bar", [u[1]!, v[1]!, v[2]!, u[1]!, v[2]!, u[2]!], [0, 1, -0.6]);
          m.facets("bar", [u[0]!, u[1]!, u[2]!], [-1, 0, 0]);
          m.facets("bar", [v[0]!, v[1]!, v[2]!], [1, 0, 0]);
        }
        // the hinges at its foot
        for (const x of [a + 0.03, b - 0.03]) surfacePanel(m, p.hoodFrame, at, n, rect(x - 0.02, 0.0, x + 0.02, 0.15), 0, 0.03);
      });
  });
}

export function cd150Shell(m: MeshBuilder, p: Cd150Paint): void {
  middle(m, p);
  if (p.airCon) m.scope("air conditioners", () => {
    for (const e of [-1, 1]) {
      const [x0, x1] = side(e, 5.98, 6.88), [t0, t1] = side(e, 6.02, 6.72);
      const foot: Ring = [[x0, -0.52], [x1, -0.52], [x1, 0.52], [x0, 0.52]], top: Ring = [[t0, -0.47], [t1, -0.47], [t1, 0.47], [t0, 0.47]];
      m.loft("cooler", [...foot].reverse(), 3.88, [...top].reverse(), 4.24);
    }
  });
}
