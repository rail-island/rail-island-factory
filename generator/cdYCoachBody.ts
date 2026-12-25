// The body of the CD Y-family coaches (cdYCoach.ts): the East German Y-B 70 coach and its
// longer dining sister, measured on photographs (docs/models/recognisable-trains.md
// "cd-y-coach"). It draws the same `LiveryCoachSpec` as liveryCoach.ts, but with what
// tells this coach from the others: an end wall with a rounded rim under a high arched
// roof, round rubber gangway rollers with a bridge plate before double doors, big tail
// lamps and square buffer plates; alloy window frames standing round sunk glass; doors
// over a sill cut higher than the body's foot, three hanging steps; torpedo ventilators
// and Goerlitz V bogies. Source coordinates as in csdCoachParts.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Ring, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, halfWidth, lerp, px, sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import { emblem } from "./cd163.ts";
import { zsrMark, type DoorSpec, type LiveryCoachSpec, type Paint } from "./liveryCoach.ts";
import { endName, fpx, headstock, mirror, sides, sideName, type PxBox } from "./csdCoaches.ts";

/** A painted area as an outline in source metres (x, y), on both sides alike. */
export interface PaintArea {
  poly: Pt[];
  mat: string;
}
/** What hangs under the floor between the bogies: a box with doors, a ribbed battery box, or an air tank. */
export interface UnderItem {
  kind: "box" | "battery" | "tank";
  x0: number;
  x1: number;
  y0: number;
}
/** What the Y-family body adds to the shared livery spec. */
export interface YDetails {
  /** The end walls' paint, bottom up: [y0, y1, material]. */
  endBands: Array<[number, number, string]>;
  /** Outlines painted on a door leaf over its base paint (cut to the leaf). */
  areas?: PaintArea[];
  /** Painted stretches of the roof: source x0, x1, material. */
  roofBands?: Array<[number, number, string]>;
  /** The rail over each door, where it is not the roof's colour. */
  drip?: string;
  /** The class sign's frame colour. */
  signFrame?: string;
  /** The type's code under the running number; empty when the number's own line names it. */
  type: string;
  /** Curtains behind the glass: `sides` drawn to both edges, `net` over the lower half of the windows listed (from 1). */
  curtains?: { sides?: number[]; net?: number[]; mat: string };
  /** Torpedo ventilators: source x, side z of the centre. */
  torpedoes: Array<[number, number]>;
  /** Larger cowls on the crown: x0, x1. */
  cowls?: Array<[number, number]>;
  /** Louvred panels on the roof's shoulder: x0, x1, sides. */
  louvres?: Array<[number, number, number[]]>;
  /** Louvres in the side under the windows. */
  grilles?: Array<[number, number, number, number]>;
  /** Knife and fork signs: source x of the centre, foot y. */
  forks?: Array<[number, number]>;
  under: UnderItem[];
  /** The step edges' colour. */
  stepEdge: string;
  // What follows is optional: the ZSR coaches (zsrCoach.ts) use it, the CD ones leave it out.
  /** Windows without an opening upper light, by number from 1. */
  fixed?: number[];
  /** The opening light's bar as a fraction of the glass height from its foot (half without it). */
  barAt?: number;
  /** The toilets' windows are frosted below the bar only. */
  halfFrosted?: boolean;
  /** The entrance doors are one smooth leaf, without the folding leaf's hinge line. */
  oneLeaf?: boolean;
  /** How far the roof's edge is drawn in at the end wall, metres (0.1 without it, as the sides' corner). */
  crown?: number;
  /** Draws a door that does not open (a luggage door) in place of the entrance door's leaf. */
  wideDoor?: (c: Coach, body: Volume, s: number, d: DoorSpec, paint: Paint[]) => void;
  /** Draws the side's lettering in place of the number with the type under it (csdGreenCoach.ts). */
  lettering?: (c: Coach, body: Volume, s: number) => void;
  /** Draws an opening leaf's handles in place of the single door's: the leaf's box, the whole door's box. */
  leafFittings?: (c: Coach, body: Volume, s: number, leaf: Box, door: Box) => void;
  /** Draws a door leaf's light over its box, in place of the kit's framed pane. */
  doorPane?: (c: Coach, body: Volume, s: number, b: Box) => void;
  /** Steps in each corner of the window frames (3 without it). */
  corner?: number;
  /** The foot of the rail over each door, metres (3.225 without it). */
  dripY?: number;
  /** The gutter's colour, where the roof's paint does not reach down to it. */
  gutter?: string;
  /** The height the roof's seams start at, a corner of the section (the eave without it). */
  seamFrom?: number;
  /** Draws more on side s after the shared fittings (a lookout bay, a louvre). */
  sideExtras?: (c: Coach, body: Volume, s: number) => void;
}

const lampR = 0.115;
/** Where the corner's rounding begins, from the coupling plane; the end wall stands 0.2 m from it. */
const RIM = 0.32;
const WALL = 0.2;

/** The convex outline of a section up one side and over the crown, from the foot of +z round to the foot of -z. */
export const archSection = (foot: Pt[], arch: Pt[]): Pt[] => {
  const right = [...foot, ...arch];
  const left = right.filter((p) => p[0] > 1e-9).map(([z, y]): Pt => [-z, y]).reverse();
  return [...right, ...left];
};

/** Rounded-rectangle outline of `b`, counter-clockwise in (x, y), `n` steps a corner. */
export function rounded(b: Box, r: number, n = 3): Pt[] {
  const rr = Math.min(r, (b.x1 - b.x0) / 2 - 1e-4, (b.y1 - b.y0) / 2 - 1e-4);
  const c: Array<[number, number, number]> = [[b.x1 - rr, b.y0 + rr, -Math.PI / 2], [b.x1 - rr, b.y1 - rr, 0], [b.x0 + rr, b.y1 - rr, Math.PI / 2], [b.x0 + rr, b.y0 + rr, Math.PI]];
  return c.flatMap(([x, y, a0]) => Array.from({ length: n + 1 }, (_, k): Pt => {
    const a = a0 + (k / n) * (Math.PI / 2);
    return [x + rr * Math.cos(a), y + rr * Math.sin(a)];
  }));
}

export const inset = (b: Box, d: number): Box => ({ x0: b.x0 + d, y0: b.y0 + d, x1: b.x1 - d, y1: b.y1 - d });

/** The convex polygon `poly` cut to lo <= axis value <= hi. */
export function clip(poly: Pt[], axis: 0 | 1, lo: number, hi: number): Pt[] {
  const cut = (ring: Pt[], h: number, sign: number): Pt[] => ring.flatMap((a, i): Pt[] => {
    const b = ring[(i + 1) % ring.length]!;
    const [da, db] = [sign * (a[axis] - h), sign * (b[axis] - h)];
    const out = da >= -1e-9 ? [a] : [];
    const f = da / (da - db);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) out.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]);
    return out;
  });
  return cut(cut(poly, lo, 1), hi, -1);
}

/** The convex polygon `poly` in space cut to lo <= y <= hi. */
function clipLevel(poly: Vec3[], lo: number, hi: number): Vec3[] {
  const cut = (ring: Vec3[], h: number, sign: number): Vec3[] => ring.flatMap((a, i): Vec3[] => {
    const b = ring[(i + 1) % ring.length]!;
    const [da, db] = [sign * (a[1] - h), sign * (b[1] - h)];
    const out = da >= -1e-9 ? [a] : [];
    const f = da / (da - db);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) out.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]);
    return out;
  });
  return cut(cut(poly, lo, 1), hi, -1);
}

export const fan = (p: Vec3[]): Vec3[] => p.slice(1, -1).flatMap((_, i): Vec3[] => [p[0]!, p[i + 1]!, p[i + 2]!]);

/** The skin of volume v on side s at (x, y), `proud` off it. */
export const skin = (c: Coach, v: Volume, s: number, x: number, y: number, proud: number): Vec3 => {
  const ys = v.section.map((p) => p[1]);
  const yy = Math.min(Math.max(...ys) - 1e-6, Math.max(Math.min(...ys) + 1e-6, y));
  return [c.X(x), y, s * ((sectionHalf(v.section, yy) * lerp(v.plan, x)) / halfWidth(v) + proud)];
};

/** A one-sided painted outline on the skin, split where the plan or the section bends. */
export function decal(c: Coach, v: Volume, mat: string, s: number, poly: Pt[], proud: number): void {
  const cuts = (vals: number[], k: number): number[] => {
    const own = poly.map((p) => p[k]!);
    const [lo, hi] = [Math.min(...own), Math.max(...own)];
    return [lo, ...[...new Set(vals)].filter((q) => q > lo + 1e-6 && q < hi - 1e-6).sort((a, b) => a - b), hi];
  };
  const [xs, ys] = [cuts(v.plan.map((p) => p[0]), 0), cuts(v.section.map((p) => p[1]), 1)];
  const out: Vec3[] = [];
  for (let i = 0; i + 1 < xs.length; i++)
    for (let j = 0; j + 1 < ys.length; j++) {
      const q = clip(clip(poly, 0, xs[i]!, xs[i + 1]!), 1, ys[j]!, ys[j + 1]!);
      if (q.length > 2) out.push(...fan(q.map(([x, y]) => skin(c, v, s, x, y, proud))));
    }
  if (out.length) c.m.facets(mat, out, [0, 0, s]);
}

export const boxPoly = (b: Box): Pt[] => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];

/** A window: a rounded alloy frame standing 2 cm round glass sunk to the skin, and the bar of its opening upper light. */
function sunkWindow(c: Coach, v: Volume, s: number, b: Box, glass: string, bar: boolean, curtain?: { kind: "sides" | "net"; mat: string }, barAt?: number, foot = false, corner = 3): void {
  const m = c.m;
  const fw = 0.055;
  const outer = rounded(b, 0.13, corner);
  const inner = rounded(inset(b, fw), 0.085, corner);
  const P = (p: Pt, d: number) => skin(c, v, s, p[0], p[1], d);
  const mid: Pt = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  m.scope("frame", () => {
    outer.forEach((a, i) => {
      const j = (i + 1) % outer.length;
      const [d, ia, id] = [outer[j]!, inner[i]!, inner[j]!];
      m.facets("frame", [P(a, 0.02), P(d, 0.02), P(id, 0.02), P(a, 0.02), P(id, 0.02), P(ia, 0.02)], [0, 0, s]);
      const wall = (p: Pt, q: Pt, d0: number, sign: number) =>
        m.facets("frame", [P(p, 0.02), P(q, 0.02), P(q, d0), P(p, 0.02), P(q, d0), P(p, d0)], [sign * ((p[0] + q[0]) / 2 - mid[0]), sign * ((p[1] + q[1]) / 2 - mid[1]), 0]);
      wall(a, d, -0.002, 1);
      wall(ia, id, 0.004, -1);
    });
  });
  m.scope("glass", () => m.facets(glass, inner.flatMap((a, i) => [P(mid, 0.005), P(a, 0.005), P(inner[(i + 1) % inner.length]!, 0.005)]), [0, 0, s]));
  const g = inset(b, fw);
  coachWindow(c, s, g);
  if (curtain)
    m.scope("curtain", () => {
      const w = g.x1 - g.x0;
      const strips: Pt[][] = curtain.kind === "sides"
        ? [[[g.x0 + 0.03, g.y0 + 0.05], [g.x0 + 0.2 * w, g.y0 + 0.05], [g.x0 + 0.13 * w, g.y1 - 0.05], [g.x0 + 0.03, g.y1 - 0.05]], [[g.x1 - 0.03, g.y0 + 0.05], [g.x1 - 0.2 * w, g.y0 + 0.05], [g.x1 - 0.13 * w, g.y1 - 0.05], [g.x1 - 0.03, g.y1 - 0.05]]]
        : Array.from({ length: 7 }, (_, k): Pt[] => boxPoly({ x0: g.x0 + 0.04 + (k * (w - 0.08)) / 7, x1: g.x0 + 0.04 + ((k + 0.88) * (w - 0.08)) / 7, y0: g.y0 + 0.04, y1: (g.y0 + g.y1) / 2 - 0.02 }));
      for (const p of strips) decal(c, v, curtain.mat, s, p, 0.0065);
    });
  const by = barAt === undefined ? (g.y0 + g.y1) / 2 : g.y0 + (g.y1 - g.y0) * barAt;
  if (foot) m.scope("frosted foot", () => decal(c, v, "frosted", s, boxPoly({ x0: g.x0 + 0.02, x1: g.x1 - 0.02, y0: g.y0 + 0.03, y1: by }), 0.0065));
  if (bar) m.scope("sash", () => c.sidePanel(v, "frame", s, { x0: g.x0 - 0.01, x1: g.x1 + 0.01, y0: by - 0.005, y1: by + 0.045 }, 0.015, 0.012));
}

/** The torpedo ventilator: a round body lying along the roof with drawn-in ends. */
function torpedo(m: MeshBuilder, x: number, y: number, z: number, half: number, r: number): void {
  const st: Pt[] = [[-half, r * 0.45], [-half + 0.09, r], [half - 0.09, r], [half, r * 0.45]];
  const ring = (q: number): Ring => ngon(8, q, Math.PI / 8, z, y);
  for (let i = 0; i < 3; i++) m.sweep("vent", "x", ring(st[i]![1]), x + st[i]![0], ring(st[i + 1]![1]), x + st[i + 1]![0], false);
  for (const [e, q] of [[-1, st[0]!], [1, st[3]!]] as const) m.facets("vent", fan(ring(q[1]).map(([zz, yy]): Vec3 => [x + q[0], yy, zz])), [e, 0, 0]);
}

/** The Goerlitz V bogie: arched side frames, a coil spring each side of every axle box on a dished cradle, the swing plank with its springs and upright damper between. */
export function goerlitzV(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  const ay = 0.45 * Math.cos(Math.PI / 24);
  const coil = (px: number, z: number, r: number, y0: number, y1: number, n: number) => {
    const p = (y1 - y0) / n;
    m.prism("bogie", ngon(6, r * 0.6, 0, px, z), y0, y1, false);
    for (let k = 0; k < n; k++) {
      m.prism("spring", ngon(8, r, 0, px, z), y0 + (k + 0.15) * p, y0 + (k + 0.7) * p);
      m.cap("spring", ngon(8, r, 0, px, z), y0 + (k + 0.15) * p, false);
    }
  };
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, 0.45));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = side(s, 0.93, 1.06);
        for (const e of [-1, 1]) {
          const half: Pt[] = [[x + e * 1.95, 0.57], [x + e * 1.95, 0.71], [x, 0.83], [x, 0.66], [x + e * 1.5, 0.59]];
          m.sweep("bogie", "z", half, z0, half, z1);
          const ax = x + e * 1.25;
          for (const d of [-0.29, 0.29]) coil(ax + d, s * 1.0, 0.13, 0.33, 0.61, 3);
          const box = ngon(8, 0.15, Math.PI / 8, ax, ay);
          m.sweep("bogie", "z", box, s * 0.88, box, s * 1.13);
          const cap = ngon(8, 0.08, 0, ax, ay);
          m.sweep("steel", "z", cap, s * 1.13, cap, s * 1.15);
          const cradle: Pt[] = [[ax - 0.44, 0.33], [ax - 0.44, 0.28], [ax - 0.16, 0.18], [ax + 0.16, 0.18], [ax + 0.44, 0.28], [ax + 0.44, 0.33]];
          m.sweep("bogie", "z", cradle, s * 0.91, cradle, s * 1.09);
          coil(x + e * 0.22, s * 1.0, 0.16, 0.34, 0.5, 2);
          block(m, "bogie", x + e * 0.58 - 0.03, x + e * 0.58 + 0.03, 0.3, 0.66, ...side(s, 0.98, 1.1));
        }
        block(m, "bogie", x - 0.42, x + 0.42, 0.5, 0.57, ...side(s, 0.9, 1.09));
        block(m, "bogie", x - 0.68, x + 0.68, 0.22, 0.34, ...side(s, 0.89, 1.09));
        m.prism("steel", ngon(8, 0.05, 0, x, s * 1.13), 0.3, 0.86);
        m.cap("steel", ngon(8, 0.05, 0, x, s * 1.13), 0.3, false);
      }
      block(m, "bogie", x - 0.24, x + 0.24, 0.45, 0.8, -0.95, 0.95);
      for (const d of [-0.62, 0.62]) block(m, "bogie", x + d - 0.08, x + d + 0.08, 0.5, 0.62, -0.95, 0.95);
    });
  });
}

/** One Y-family coach from its livery spec and its details. */
export function buildYCoach(spec: LiveryCoachSpec, det: YDetails): MeshBuilder {
  const geo = spec.body;
  const H = geo.canvas;
  const L = geo.length;
  const c = new Coach(spec.palette, L / 2);
  const m = c.m;
  const notch = Math.max(...(geo.bottom ?? [[0, 0]]).map((p) => p[1]));
  // the body proper stops where the corner's rounding begins
  const plan: Pt[] = [[RIM, lerp(geo.plan, RIM)], ...geo.plan.filter((p) => p[0] > RIM && p[0] < L - RIM), [L - RIM, lerp(geo.plan, L - RIM)]];
  const body: Volume = { name: "body", section: geo.section, plan, ...(geo.bottom ? { bottom: geo.bottom } : {}), bands: spec.bands };
  const doorways = sides.flatMap((s) => (s > 0 ? spec.right : spec.left).doors.filter((d) => d.opens || !det.wideDoor).map((d) => c.doorOpening(s, px(d.box, H))));
  body.openings = doorways;
  const hw0 = halfWidth(body);
  const roofMat = spec.bands[spec.bands.length - 1]![2];
  // the roof's outline from the +z eave to the -z one, and its height over z
  const eave = 3.2;
  const roofLine = geo.section.filter((p) => p[1] >= eave - 1e-9).sort((a, b) => b[0] - a[0]);
  const roofY = (z: number): number => lerp([...roofLine].reverse(), z);
  /** The outline at source x, drawn in by d (the foot keeps its height). */
  const outline = (x: number, d0: number): Pt[] => {
    const k = lerp(body.plan, x) / hw0;
    const r = geo.section.map(([z, y]): Pt => [z * k, Math.max(y, notch)]);
    const n = r.length;
    return r.map(([z, y], i) => {
      const d = det.crown === undefined ? d0 : d0 * (1 + (det.crown / 0.1 - 1) * Math.min(1, Math.max(0, (y - eave) / 0.5)));
      const [p, q] = [r[(i + n - 1) % n]!, r[(i + 1) % n]!];
      if (y <= notch + 1e-9 || p[1] <= notch + 1e-9 && q[1] <= notch + 1e-9) return [z - Math.sign(z) * d, y];
      const t: Pt = [q[0] - p[0], q[1] - p[1]];
      const len = Math.hypot(...t);
      return [z - (t[1] / len) * d, y + (t[0] / len) * d];
    });
  };
  /** The roof outline's unit normals (z, y), a corner's halfway between its two sides'. */
  const roofN = roofLine.map((_, j): Pt => {
    const [a, b] = [roofLine[Math.max(0, j - 1)]!, roofLine[Math.min(roofLine.length - 1, j + 1)]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
  });
  /** One-sided paint wrapped over the roof from x0 to x1. */
  const overRoof = (mat: string, x0: number, x1: number, proud: number, from = 0) => {
    const xs = [x0, ...body.plan.map((p) => p[0]).filter((x) => x > x0 + 1e-6 && x < x1 - 1e-6), x1];
    for (let i = 0; i + 1 < xs.length; i++)
      for (let j = 0; j + 1 < roofLine.length; j++) {
        const [a, b] = [roofLine[j]!, roofLine[j + 1]!];
        if (Math.min(a[1], b[1]) < from - 1e-6) continue;
        const nn: Pt = [b[1] - a[1], a[0] - b[0]];
        const at = (x: number, k: 0 | 1, d: number): Vec3 => {
          const p = roofLine[j + k]!, n = roofN[j + k]!;
          return [c.X(x), p[1] + n[1] * d, (p[0] * lerp(body.plan, x)) / hw0 + n[0] * d];
        };
        const P = (x: number, k: 0 | 1): Vec3 => at(x, k, proud);
        m.facets(mat, [P(xs[i]!, 0), P(xs[i + 1]!, 0), P(xs[i + 1]!, 1), P(xs[i]!, 0), P(xs[i + 1]!, 1), P(xs[i]!, 1)], [0, nn[1], nn[0]]);
        // its two edges down to the skin
        const Q = (x: number, k: 0 | 1): Vec3 => at(x, k, -0.002);
        for (const [x, e] of [[x0, -1], [x1, 1]] as const) if (Math.abs(x - xs[e < 0 ? i : i + 1]!) < 1e-9) m.facets(mat, [P(x, 0), P(x, 1), Q(x, 1), P(x, 0), Q(x, 1), Q(x, 0)], [e, 0, 0]);
      }
  };

  m.scope("body", () => {
    c.volume(body);
    for (const [x0, x1, mat] of det.roofBands ?? []) m.scope("roof paint", () => overRoof(mat, x0, x1, 0.006));
    m.scope("roof seams", () => {
      for (const x of [0.2 * L, 0.8 * L]) overRoof("roofSeam", x - 0.02, x + 0.02, 0.009, det.seamFrom);
    });
    for (const s of sides)
      m.scope(sideName(s), () => {
        const sp = s > 0 ? spec.right : spec.left;
        // paint leaves the doorways open: the leaves carry their own
        const paint = (mat: string, poly: Pt[], proud: number) => {
          let rest = [poly];
          for (const d of sp.doors) {
            const b = px(d.box, H);
            rest = rest.flatMap((q) => {
              const mid = clip(q, 0, b.x0, b.x1);
              return [clip(q, 0, -1, b.x0), clip(q, 0, b.x1, L + 1), clip(mid, 1, 0, b.y0), clip(mid, 1, b.y1, 9)].filter((t) => t.length > 2 && Math.max(...t.map((k) => k[0])) - Math.min(...t.map((k) => k[0])) > 1e-6 && Math.max(...t.map((k) => k[1])) - Math.min(...t.map((k) => k[1])) > 1e-6);
            });
          }
          for (const q of rest) decal(c, body, mat, s, q, proud);
        };
        if (sp.paint?.length || det.areas?.length)
          m.scope("paint", () => {
            for (const p of sp.paint ?? []) paint(p.mat, "box" in p ? boxPoly(px(p.box, H)) : p.poly.map(([u, v]): Pt => [u / 10, H - v / 10]), 0.0012 + 0.001 * (p.layer ?? 0));
            for (const p of det.areas ?? []) paint(p.mat, p.poly, 0.0022);
          });
        sp.windows.forEach((w, i) => {
          const [bx, kind] = typeof w[0] === "number" ? [w as PxBox, "clear"] : (w as [PxBox, string]);
          const n = i + 1;
          const cur = det.curtains;
          const curtain = kind === "frosted" || !cur ? undefined : cur.net?.includes(n) ? { kind: "net" as const, mat: cur.mat } : cur.sides?.includes(n) ? { kind: "sides" as const, mat: cur.mat } : undefined;
          m.scope(`window ${n}`, () => sunkWindow(c, body, s, px(bx, H), kind === "frosted" && !det.halfFrosted ? "frosted" : "glass", !det.fixed?.includes(n), curtain, det.barAt, kind === "frosted" && det.halfFrosted, det.corner));
        });
        if (sp.seams?.length)
          m.scope("seams", () => {
            for (const sb of sp.seams!) {
              const b = px(sb, H);
              const t = 0.02;
              for (const q of [{ ...b, x1: b.x0 + t }, { ...b, x0: b.x1 - t }, { ...b, x0: b.x0 + t, x1: b.x1 - t, y0: b.y1 - t }, { ...b, x0: b.x0 + t, x1: b.x1 - t, y1: b.y0 + t }]) decal(c, body, "seam", s, boxPoly(q), 0.0045);
            }
          });
        sp.doors.forEach((d, i) =>
          m.scope(`door ${i + 1}`, () => {
            if (det.wideDoor && !d.opens) return det.wideDoor(c, body, s, d, sp.paint ?? []);
            const b = px(d.box, H);
            const near = b.x0 < L / 2 ? 1 : -1; // toward the car's middle
            const v = typeof d.paint === "string" ? body : { ...body, bands: d.paint };
            const leafPaint = (bb: Box) => {
              const list: Array<[number, number, string]> = typeof d.paint === "string" ? (d.paint === "bands" ? v.bands : [[bb.y0, bb.y1, d.paint]]) : d.paint;
              for (const [y0, y1, mat] of list) if (Math.min(y1, bb.y1) - Math.max(y0, bb.y0) > 1e-6) c.sidePanel(v, mat, s, { ...bb, y0: Math.max(y0, bb.y0), y1: Math.min(y1, bb.y1) }, 0.01, 0.0055);
              for (const a of det.areas ?? []) {
                const q = clip(clip(a.poly, 0, bb.x0, bb.x1), 1, bb.y0, bb.y1);
                if (q.length > 2) decal(c, body, a.mat, s, q, 0.0115);
              }
              // the hinge line of the folding leaf's narrow half, toward the car's end
              const hx = near > 0 ? bb.x0 + 0.27 : bb.x1 - 0.27;
              if (!det.oneLeaf) c.sidePanel(body, "seam", s, { x0: hx - 0.008, x1: hx + 0.008, y0: bb.y0 + 0.02, y1: bb.y1 - 0.02 }, 0.0135, 0.003);
              if (det.leafFittings) return det.leafFittings(c, body, s, bb, b);
              const kx = near > 0 ? bb.x1 - 0.1 : bb.x0 + 0.1;
              c.sidePanel(body, "steel", s, { x0: kx - 0.025, x1: kx + 0.025, y0: 1.72, y1: 1.92 }, 0.02, 0.009);
              c.sidePanel(body, "steel", s, { x0: kx - (near > 0 ? 0.13 : 0.02), x1: kx + (near > 0 ? 0.02 : 0.13), y0: 1.84, y1: 1.875 }, 0.05, 0.029);
            };
            c.door(v, s, b, "bands", {
              ...(d.opens ? { opens: d.opens } : {}),
              leafPaint,
              leafWork: (cut) => d.glass.forEach((g, k) => {
                const w = cut(px(g, H));
                if (w) c.m.scope(`window ${k + 1}`, () => (det.doorPane ? det.doorPane(c, body, s, w) : c.window(body, s, w, { fw: 0.045, frame: "rubber", round: 0.16 })));
              }),
            });
            m.scope("drip rail", () => c.sidePanel(body, det.drip ?? roofMat, s, { x0: b.x0 - 0.04, x1: b.x1 + 0.04, y0: det.dripY ?? 3.225, y1: (det.dripY ?? 3.225) + 0.025 }, 0.03, 0.045));
          }),
        );
        if (sp.signs?.length)
          m.scope("class marks", () => {
            for (const g of sp.signs!) {
              const b = px(g.box, H);
              const mx = (b.x0 + b.x1) / 2;
              c.numeral(body, s, g.text, mx, b.y0 + 0.17, b.y1 - b.y0 - 0.2, 0.0045, g.mat);
              const fm = det.signFrame ?? g.mat;
              const t = 0.012;
              const f = { ...b, y0: b.y0 - 0.06 };
              for (const q of [{ ...f, x1: f.x0 + t }, { ...f, x0: f.x1 - t }, { ...f, x0: f.x0 + t, x1: f.x1 - t, y0: f.y1 - t }, { ...f, x0: f.x0 + t, x1: f.x1 - t, y1: f.y0 + t }, { ...f, x0: f.x0 + t, x1: f.x1 - t, y0: b.y0 + 0.12, y1: b.y0 + 0.12 + t }]) decal(c, body, fm, s, boxPoly(q), 0.0015);
            }
          });
        m.scope("handrails", () => {
          for (const [x, y0, y1] of spec.handrails) {
            const z = s * ((sectionHalf(body.section, 1.6) * lerp(body.plan, x)) / hw0);
            const pts: Vec3[] = [[c.X(x), y0, z], [c.X(x), y0 + 0.06, z + s * 0.032], [c.X(x), y1 - 0.06, z + s * 0.032], [c.X(x), y1, z]];
            for (let k = 0; k < 3; k++) m.rod("rail", pts[k]!, pts[k + 1]!, 0.017, 6);
          }
        });
        if (sp.emblem)
          m.scope("emblem", () => {
            const b = px(sp.emblem!, H);
            if (spec.emblem!.kind === "zsr") {
              const hh = b.y1 - b.y0;
              const zw = Math.max(hh * 1.3, b.x1 - b.x0);
              m.facets(spec.emblem!.mat, zsrMark(c.X((b.x0 + b.x1) / 2 - zw / 2), b.y0, hh, zw).map(([u, vv]): Vec3 => [u, vv, s * (hw0 + 0.007)]), [0, 0, s]);
              return;
            }
            const h = Math.min(0.4, b.y1 - b.y0);
            const us = emblem(0, 0, h, false).map((q) => q[0]);
            const w = Math.max(...us) - Math.min(...us);
            const x0 = (b.x0 + b.x1) / 2 - w / 2;
            // read left to right from outside: toward +x on the +z side, toward -x on the -z side
            m.facets(spec.emblem!.mat, emblem(s > 0 ? c.X(x0) : c.X(x0 + w), (b.y0 + b.y1) / 2 - h / 2, h, s < 0).map(([u, vv]): Vec3 => [u, vv, s * (hw0 + 0.007)]), [0, 0, s]);
          });
        if (det.lettering) det.lettering(c, body, s);
        else m.scope("running number", () => {
          const x = sp.numberAt / 10;
          c.inscription(body, s, x, det.type ? [{ text: spec.number, y: spec.numberY, h: 0.1 }, { text: det.type, y: spec.numberY - 0.19, h: 0.1 }] : [{ text: spec.number, y: spec.numberY, h: 0.1 }], 0.006, spec.numberMat);
          decal(c, body, spec.numberMat, s, boxPoly({ x0: x - 0.3, x1: x + 0.3, y0: spec.numberY - 0.035, y1: spec.numberY - 0.02 }), 0.006);
        });
        for (const [x0, y0, x1, y1] of det.grilles ?? [])
          m.scope("side louvre", () => {
            decal(c, body, "louvre", s, boxPoly({ x0, y0, x1, y1 }), 0.005);
            for (let k = 0; k < 6; k++) c.sidePanel(body, "frame", s, { x0: x0 + 0.03, x1: x1 - 0.03, y0: y0 + 0.03 + (k * (y1 - y0 - 0.06)) / 6, y1: y0 + 0.03 + ((k + 0.5) * (y1 - y0 - 0.06)) / 6 }, 0.014, 0.012);
          });
        for (const [x, y] of det.forks ?? [])
          m.scope("knife and fork", () => {
            const bar = (dx: number, y0: number, y1: number, w: number) => decal(c, body, "forkSign", s, boxPoly({ x0: x + dx - w / 2, x1: x + dx + w / 2, y0: y + y0, y1: y + y1 }), 0.0045);
            for (const d of [-0.115, -0.08, -0.045]) bar(d, 0.26, 0.42, 0.018);
            bar(-0.08, 0.23, 0.26, 0.09);
            bar(-0.08, 0, 0.23, 0.028);
            bar(0.08, 0.2, 0.42, 0.06);
            bar(0.08, 0, 0.2, 0.028);
          });
        m.scope("gutter", () => c.sidePanel(body, det.gutter ?? roofMat, s, { x0: 1.62, x1: L - 1.62, y0: 3.195, y1: 3.215 }, 0.02, 0.018));
        if (det.louvres?.length)
          m.scope("roof louvre", () => {
            for (const [x0, x1, on] of det.louvres!) {
              if (!on.includes(s)) continue;
              const [y0, y1] = [3.42, roofY(0) - 0.33];
              c.sidePanel(body, "louvre", s, { x0, x1, y0, y1 }, 0.012, 0.03);
              const n = 5;
              for (let k = 0; k < n; k++) c.sidePanel(body, roofMat, s, { x0: x0 + 0.03 + (k * (x1 - x0 - 0.06)) / n, x1: x0 + 0.03 + ((k + 0.55) * (x1 - x0 - 0.06)) / n, y0: y0 + 0.02, y1: y1 - 0.02 }, 0.034, 0.026);
            }
          });
        det.sideExtras?.(c, body, s);
      });
  });

  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      /** Factory x at distance d from the coupling plane. */
      const E = (d: number) => c.X(e > 0 ? L - d : d);
      const X0 = (d: number, dd: number): [number, number] => (E(d) < E(dd) ? [E(d), E(dd)] : [E(dd), E(d)]);
      const w = e > 0 ? L - WALL : WALL;
      const head = e > 0 ? L : 0;
      const fb = (b: PxBox): Box => (e > 0 ? mirror(fpx(b, H)) : fpx(b, H));
      const rightHand = -e; // the z side on the reader's right, facing this end
      /** The end wall as a flat volume, for panels laid on it. */
      const wallV: Volume = { name: "wall", section: geo.section.map(([z, y]): Pt => [z * 0.92, y]), plan: [[WALL, hw0 * 0.92], [L - WALL, hw0 * 0.92]], bands: spec.bands };
      /** A flat patch on the wall: z0..z1 by y0..y1, `proud` off it. */
      const patch = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number, thick = 0) => {
        const [a, b] = [Math.min(z0, z1), Math.max(z0, z1)];
        if (thick) return block(m, mat, ...X0(WALL - proud, WALL - proud + thick), y0, y1, a, b);
        const x = E(WALL - proud);
        m.facets(mat, [[x, y0, a], [x, y0, b], [x, y1, b], [x, y0, a], [x, y1, b], [x, y1, a]], [e, 0, 0]);
      };
      m.scope("end wall", () => {
        const steps = [0, 30, 60, 90].map((g) => (g * Math.PI) / 180);
        const xr = e > 0 ? L - RIM : RIM;
        const rings = steps.map((a) => ({ x: E(RIM - (RIM - WALL) * Math.sin(a)), r: outline(xr, 0.1 * (1 - Math.cos(a))) }));
        const last = rings[rings.length - 1]!;
        for (const [y0, y1, mat] of det.endBands) {
          for (let k = 0; k + 1 < rings.length; k++) {
            const [A, B] = [rings[k]!, rings[k + 1]!];
            A.r.forEach((p, i) => {
              const j = (i + 1) % A.r.length;
              const q = A.r[j]!;
              if (Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9) return;
              const quad: Vec3[] = [[A.x, p[1], p[0]], [A.x, q[1], q[0]], [B.x, B.r[j]![1], B.r[j]![0]], [B.x, B.r[i]![1], B.r[i]![0]]];
              const cut = clipLevel(quad, y0, y1);
              if (cut.length > 2) m.facets(mat, fan(cut), [0.2 * e, (p[1] + q[1]) / 2 - 2.6, (p[0] + q[0]) / 2]);
            });
          }
          const face = clipLevel(last.r.map(([z, y]): Vec3 => [last.x, y, z]), y0, y1);
          if (face.length > 2) m.facets(mat, fan(face), [e, 0, 0]);
        }
      });
      m.scope("gangway", () => {
        // the rubber rollers: two upright, one across their heads, the sheet over it from the wall
        for (const z of [-1, 1]) m.prism("rubber", ngon(12, 0.108, 0, E(0.12), z * 0.785), 1.2, 3.2, false);
        for (const z of [-1, 1]) m.cap("rubber", ngon(12, 0.108, 0, E(0.12), z * 0.785), 1.2, false);
        const roll = ngon(12, 0.118, 0, E(0.128), 3.27);
        m.sweep("rubber", "z", roll, -0.93, roll, 0.93);
      });
      m.scope("gangway cover", () => {
        const sheet: Pt[] = [[E(WALL), 3.44], [E(WALL), 3.47], [E(0.1), 3.415], [E(0.1), 3.385]];
        m.sweep("rubber", "z", sheet, -0.78, sheet, 0.78);
        patch("seam", -0.78, 0.78, 3.5, 3.545, 0.025, 0.03);
        // the inner frame between rollers and door
        for (const z of [-1, 1]) block(m, "rubber", ...X0(0.09, 0.21), 1.2, 3.16, ...side(z, 0.62, 0.7));
      });
      m.scope("end door", () => {
        const b = fb(spec.end.door);
        c.door(wallV, e, b, spec.endDoor, { end: true });
        for (const [k, q] of spec.end.doorWindows.entries())
          m.scope(`window ${k + 1}`, () => {
            const wb = fb(q);
            const put = (mat: string, bb: Box, r: number, proud: number) => m.facets(mat, fan(rounded(bb, r).map(([z, y]): Vec3 => [E(WALL - proud), y, z])), [e, 0, 0]);
            m.scope("frame", () => put("rubber", wb, 0.09, 0.013));
            m.scope("glass", () => put("glass", inset(wb, 0.03), 0.07, 0.0145));
          });
        const pair = spec.end.doorWindows.length > 1;
        if (pair) patch("seam", -0.012, 0.012, b.y0 + 0.03, b.y1 - 0.03, 0.0125);
        for (const z of pair ? [-0.055, 0.055] : [rightHand * 0.3]) patch("steel", z - 0.014, z + 0.014, 2.18, 2.44, 0.045, 0.03);
      });
      m.scope("bridge plate", () => {
        block(m, "steel", ...X0(0.03, WALL), 1.17, 1.2, -0.66, 0.66);
        // folded up before the doors, its corners cut
        const p: Pt[] = [[-0.46, 1.21], [0.46, 1.21], [0.46, 1.6], [0.39, 1.69], [-0.39, 1.69], [-0.46, 1.6]];
        m.slab("plate", p.map(([z, y]): Vec3 => [E(0.09), y, z]), [-e * 0.025, 0, 0]);
      });
      m.scope("tail lamps", () => {
        for (const [k, z] of [-1, 1].entries())
          m.scope(`lamp ${k + 1}`, () => {
            const ring = ngon(12, lampR + 0.032, 0, z * 1.03, spec.end.lampY);
            m.sweep("underframe", "x", ring, E(WALL + 0.01), ring, E(WALL - 0.03));
            const lens = ngon(12, lampR, 0, z * 1.03, spec.end.lampY);
            m.sweep("lampRed", "x", lens, E(WALL - 0.03), lens, E(WALL - 0.045));
          });
      });
      m.scope("end fittings", () => {
        for (const z of [-1, 1]) patch("reflector", z * 1.03 - 0.04, z * 1.03 + 0.04, 1.76, 1.84, 0.03, 0.035);
        // the brake and revision table, as white lines on the reader's left
        const z0 = -rightHand * 1.24;
        for (let k = 0; k < 4; k++) patch("table", z0, z0 + rightHand * 0.32, 2.12 + k * 0.05, 2.135 + k * 0.05, 0.004);
        // the lead's socket in its recess at the reader's right, and the hanging lead
        const zr = rightHand * 1.21;
        patch("seam", zr - 0.055, zr + 0.055, notch + 0.02, 1.76, 0.006);
        block(m, "underframe", ...X0(0.12, WALL), 1.3, 1.5, zr - 0.045, zr + 0.045);
        const lead: Vec3[] = [[E(0.13), 1.3, zr], [E(0.13), 0.75, zr], [E(0.12), 0.5, zr - rightHand * 0.1], [E(0.12), 0.5, zr - rightHand * 0.27], [E(0.18), 0.72, zr - rightHand * 0.36]];
        for (let k = 0; k + 1 < lead.length; k++) m.rod("rubber", lead[k]!, lead[k + 1]!, 0.022, 6);
      });
      m.scope("headstock", () => headstock(c, e, w, 0.66, notch + 0.01, 1.3));
      m.scope("buffers", () => {
        for (const [i, z] of [-0.875, 0.875].entries())
          m.scope(`buffer ${i + 1}`, () => {
            // the square plate with its lower corners cut
            const plate: Ring = [[-0.29, 0.17], [-0.29, -0.1], [-0.2, -0.19], [0.2, -0.19], [0.29, -0.1], [0.29, 0.17]].map(([a, y]): Pt => [z + a!, 1.0 + y!]);
            m.sweep("plate", "x", plate, c.X(head), plate, c.X(head) - e * 0.045);
            const [plunger, stock] = [ngon(8, 0.1, 0, z, 1), ngon(10, 0.14, 0, z, 1)];
            m.sweep("steel", "x", plunger, c.X(head) - e * 0.045, plunger, c.X(head) - e * 0.13);
            m.sweep("underframe", "x", stock, c.X(head) - e * 0.13, stock, c.X(w) + e * 0.02);
          });
      });
      m.scope("coupling", () => {
        c.coupling(e, head - e * 0.02, w);
        // the screw link hanging from the hook, and two pairs of hoses with red and yellow cocks
        for (const z of [-0.06, 0.06]) m.rod("steel", [E(0.09), 0.93, z], [E(0.08), 0.52, z], 0.02, 6);
        m.rod("steel", [E(0.08), 0.52, -0.09], [E(0.08), 0.52, 0.09], 0.028, 6);
        for (const [z, mat] of [[-0.42, "yellow"], [-0.28, "lampCock"], [0.28, "lampCock"], [0.42, "yellow"]] as const) {
          block(m, mat, ...X0(0.1, 0.19), 0.72, 0.78, z - 0.03, z + 0.03);
          const hose: Vec3[] = [[E(0.13), 0.73, z], [E(0.07), 0.5, z], [E(0.08), 0.38, z * 0.85], [E(0.13), 0.42, z * 0.62], [E(0.16), 0.6, z * 0.55]];
          for (let k = 0; k + 1 < hose.length; k++) m.rod("rubber", hose[k]!, hose[k + 1]!, 0.024, 6);
        }
      });
      const entrance = e > 0 ? spec.entrances.front : spec.entrances.rear;
      m.scope("steps", () => {
        for (const s of sides) {
          // three treads stepping out under a door; one shunter's step where the end has none
          const treads: Pt[] = entrance ? [[0.86, 1.3], [0.62, 1.39], [0.37, 1.47]] : [[0.4, 1.4]];
          for (const [y, z1] of treads) {
            block(m, "underframe", ...X0(0.5, 1.36), y, y + 0.03, ...side(s, z1 - 0.26, z1 - 0.03));
            block(m, det.stepEdge, ...X0(0.5, 1.36), y - 0.005, y + 0.035, ...side(s, z1 - 0.03, z1));
          }
          const [low, z1] = treads[treads.length - 1]!;
          for (const d of [0.47, 1.36]) block(m, "underframe", ...X0(d, d + 0.03), low - 0.02, 1.0, ...side(s, 1.2, 1.25));
          for (const d of [0.47, 1.36]) block(m, "underframe", ...X0(d, d + 0.03), low - 0.02, low + 0.03, ...side(s, 1.25, z1));
        }
      });
    });
  m.scope("underframe", () => {
    block(m, "underframe", c.X(1.62), c.X(L - 1.62), 0.79, 0.9, -1.1, 1.1);
    for (const it of det.under) {
      const [a, b] = [c.X(it.x0), c.X(it.x1)];
      if (it.kind === "tank") {
        for (const z of [-0.82, 0.82]) {
          const ring = ngon(10, 0.19, 0, z, it.y0 + 0.19);
          m.sweep("equipment", "x", ring, a, ring, b);
          for (const t of [0.2, 0.8]) block(m, "underframe", a + (b - a) * t - 0.03, a + (b - a) * t + 0.03, it.y0 + 0.19, 0.8, z - 0.2, z + 0.2);
        }
        continue;
      }
      block(m, "underframe", a + 0.06, b - 0.13, it.y0 + 0.05, 0.8, -1.12, 1.12);
      const n = it.kind === "battery" ? Math.round((b - a) / 0.3) : Math.max(1, Math.round((b - a) / 0.95));
      for (const s of sides)
        for (let k = 0; k < n; k++) {
          const w = (b - a) / n;
          block(m, "equipment", a + k * w + 0.02, a + (k + 1) * w - (it.kind === "battery" ? 0.1 : 0.02), it.y0, 0.86, ...side(s, 1.06, it.kind === "battery" ? 1.26 : 1.3));
        }
    }
  });
  m.scope("running gear", () => geo.bogies.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => (spec.bogie ?? goerlitzV)(c, x))));
  m.scope("roof equipment", () => {
    m.scope("roof vents", () => {
      for (const [x, z] of det.torpedoes) torpedo(m, c.X(x), roofY(z) + 0.05, z, 0.34, 0.1);
    });
    if (det.cowls?.length)
      m.scope("roof cowls", () => {
        const y = roofY(0);
        for (const [a, b] of det.cowls!) {
          const lid = (h: number, d: number): Ring => [[-0.36 + d, y - 0.08], [0.36 - d, y - 0.08], [0.32 - d, y + h], [-0.32 + d, y + h]];
          m.sweep("vent", "x", lid(0.03, 0.06), c.X(a), lid(0.13, 0), c.X(a) + 0.12);
          m.sweep("vent", "x", lid(0.13, 0), c.X(a) + 0.12, lid(0.13, 0), c.X(b) - 0.12, false);
          m.sweep("vent", "x", lid(0.13, 0), c.X(b) - 0.12, lid(0.03, 0.06), c.X(b));
        }
      });
  });
  return m;
}
