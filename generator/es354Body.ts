// The body of the Renfe 354 (es354.ts): its skin, paint, windows, lettering, doors and grilles. Measured through five
// cameras solved together (three to four of them round the cab of 354 001 and its sisters, one side-on; 1.5 to 4 px) from the
// 19.92 m over the buffers, the 3.04 m width, the rail and the symmetry of the two ends (assets/renfe-354/SOURCES.md):
// - seen from above the front is three planes, not one: a flat middle 0.6 m wide with the oval window, a plane either side
//   leaning back 20 degrees with the wide windscreen, and at the corner a plane at 66 degrees with the corner window, which runs
//   back to the side 1.1 m behind the face. The five frames stand 6 to 12 cm apart round the curve, 2.06 to 2.66 m high;
// - upright from the bumper's foot (0.79 m) to the brow (2.7 m), then a dome over to a low crown at 3.26 m;
// - the cream foot of the side runs from 0.97 to 1.28 m, rises to 1.475 m under each cream bar and to 1.44 m at the cab.
//
// `cabHalf` and `sideHalf` draw the +X half, both sides; es354.ts turns them for the other half. Every place on the skin is
// (u, y): u the arc length round the plan from the face's centre line, u > 0 on the -z side, so that u always runs to the
// reader's right. Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = [number, number];
type Span = readonly [number, number];

/** The face's middle (x), half the body's width. */
export const NOSE = 9.37, HW = 1.505;
export const EAVE = 2.7, CROWN = 3.26;
/** The front seen from above: [z, distance behind the middle], the +z half. */
export const PLAN: Table = [[0, 0], [0.3, 0], [0.365, 0.006], [1.135, 0.283], [1.163, 0.3], [1.185, 0.335], [1.495, 1.03], [HW, 1.1]];
const CORNER_BACK = 1.1;
/** The dome: the middle's setback and half the width by height. */
const BROW: Table = [[EAVE, 0], [2.79, 0.02], [2.88, 0.075], [2.97, 0.19], [3.06, 0.4], [3.14, 0.68], [3.21, 1.1], [CROWN, 1.6]];
export const DOME: Table = [[EAVE, HW], [2.79, 1.49], [2.88, 1.445], [2.97, 1.365], [3.06, 1.22], [3.14, 1.0], [3.21, 0.72], [CROWN, 0.42]];
const DOME_Y = DOME.map(([y]) => y);

const tip = (y: number): number => NOSE - lerpTable(BROW, y);
export const halfWidth = (y: number): number => lerpTable(DOME, y);

/** The plan's arc lengths at its corners, at full width. */
const ARCS: readonly number[] = PLAN.reduce<number[]>((out, p, i) => {
  out.push(i === 0 ? 0 : out[i - 1]! + Math.hypot(p[0] - PLAN[i - 1]![0], p[1] - PLAN[i - 1]![1]));
  return out;
}, []);
const ARC = ARCS[ARCS.length - 1]!;
/** The arc length at which the skin stands at x (behind the flat middle). */
export function arcAtX(x: number): number {
  const back = NOSE - x;
  if (back >= CORNER_BACK) return ARC + back - CORNER_BACK;
  for (let i = 2; i < PLAN.length; i++) {
    const [b0, b1] = [PLAN[i - 1]![1], PLAN[i]![1]];
    if (back <= b1) return ARCS[i - 1]! + ((ARCS[i]! - ARCS[i - 1]!) * (back - b0)) / (b1 - b0);
  }
  return ARC;
}
/** The arc length at lateral z on the front. */
const arcAtZ = (z: number): number => {
  for (let i = 1; i < PLAN.length; i++) {
    const [z0, z1] = [PLAN[i - 1]![0], PLAN[i]![0]];
    if (z <= z1) return ARCS[i - 1]! + ((ARCS[i]! - ARCS[i - 1]!) * (z - z0)) / (z1 - z0);
  }
  return ARC;
};

/** The skin at (u, y), d off it along its normal in plan. */
export function skin(u: number, y: number, d: number): { p: Vec3; n: Vec3 } {
  const zs = u >= 0 ? -1 : 1, a = Math.abs(u), k = halfWidth(y) / HW, t = tip(y);
  let i = 1;
  while (i < ARCS.length && a > ARCS[i]! + 1e-9) i++;
  if (i === ARCS.length) return { p: [t - CORNER_BACK - (a - ARC), y, zs * (HW * k + d)], n: [0, 0, zs] };
  const [z0, b0] = PLAN[i - 1]!, [z1, b1] = PLAN[i]!;
  const f = (a - ARCS[i - 1]!) / (ARCS[i]! - ARCS[i - 1]!);
  const len = Math.hypot((z1 - z0) * k, b1 - b0);
  const nx = ((z1 - z0) * k) / len, nz = (b1 - b0) / len;
  return { p: [t - (b0 + f * (b1 - b0)) + d * nx, y, zs * ((z0 + f * (z1 - z0)) * k + d * nz)], n: [nx, 0, zs * nz] };
}
export const on: Place = (u, y, d) => skin(u, y, d).p;
const normalAt = (u: number): Vec3 => skin(u, 2, 0).n;
/** The plan's corners as column breaks. */
const BREAKS: readonly number[] = ARCS.flatMap((a) => (a > 0 ? [a, -a] : [0])).sort((a, b) => a - b);

/** Side g's half (g +1 the -z side) of an outline drawn for u > 0. */
const flip = (g: number, q: Ring): Ring => (g > 0 ? q : q.map(([u, v]): Pt => [-u, v]).reverse());
const spanOf = (q: Ring): Span => [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0]))];
/** A panel standing off the skin. */
export function panel(m: MeshBuilder, mat: string, q: Ring, d0: number, d1: number): void {
  const [a, b] = spanOf(q);
  surfacePanel(m, mat, on, normalAt((a + b) / 2), q, d0, d1, BREAKS, DOME_Y);
}
/** Paint on one plane of the skin. */
export function paint(m: MeshBuilder, mat: string, qs: readonly Ring[], d: number): void {
  const us = qs.flatMap((q) => [...spanOf(q)]);
  surfaceDecal(m, mat, on, normalAt((Math.min(...us) + Math.max(...us)) / 2), qs, d);
}
/** Loose triangles of lettering on the skin. */
function ink(m: MeshBuilder, mat: string, tris: ReadonlyArray<readonly [number, number]>, d: number): void {
  const us = tris.map((t) => t[0]);
  m.facets(mat, tris.map(([u, v]) => on(u, v, d)), normalAt((Math.min(...us) + Math.max(...us)) / 2));
}
/** The four thin sides of a rectangle, w thick, drawn inside it. */
const outline = (a: number, b: number, c: number, d: number, w: number): Ring[] => [rect(a, c, b, c + w), rect(a, d - w, b, d), rect(a, c + w, a + w, d - w), rect(b - w, c + w, b, d - w)];

// --- the paint ---------------------------------------------------------------------------------

/** The cream foot's lower edge (the bumper's foot in front) and its upper edge, by x. */
export const FOOT_Y: Table = [[8.1, 0.97], [8.85, 0.79], [NOSE, 0.79]];
const LOW_TOP: Table = [
  [0, 1.28], [1.52, 1.28], [1.6, 1.3], [1.68, 1.36], [1.79, 1.445], [1.87, 1.475], [5.28, 1.475], [5.36, 1.445], [5.47, 1.36], [5.55, 1.3], [5.63, 1.28],
  [7.98, 1.28], [8.08, 1.295], [8.18, 1.34], [8.3, 1.41], [8.42, 1.44], [NOSE, 1.44],
];
/** The band of the number round the cab, ending round ahead of the door, and the bar between the grilles. */
export const NUMBER_BAND: Span = [1.727, 2.055], BAR: Span = [1.76, 2.09];
export const BAND_END = 8.23, BAR_X: Span = [1.76, 5.49];
const ROUND = 0.15;

/** Half the height a rounded bar has lost at distance t from its end. */
const lost = (t: number): number => (t >= ROUND ? 0 : ROUND - Math.sqrt(Math.max(0, ROUND * ROUND - (ROUND - t) * (ROUND - t))));
const ROUND_STEPS = [0, 0.012, 0.045, 0.09, ROUND];

/** The wall from its foot to the eave, tiled exactly by the paint's edges, x >= 0. */
function wall(m: MeshBuilder): void {
  const end = arcAtX(0), bandEnd = arcAtX(BAND_END), bar: Span = [arcAtX(BAR_X[1]), arcAtX(BAR_X[0])];
  const cuts = [...ARCS, end, ...FOOT_Y.map(([x]) => x).filter((x) => x < NOSE).map(arcAtX), ...LOW_TOP.map(([x]) => x).filter((x) => x < NOSE).map(arcAtX), ...ROUND_STEPS.map((t) => bandEnd - t), ...ROUND_STEPS.flatMap((t) => [bar[0] + t, bar[1] - t])];
  const cols = cuts.sort((a, b) => a - b).filter((a, i, all) => i === 0 || a - all[i - 1]! > 1e-6);
  for (const g of [1, -1])
    m.scope(g > 0 ? "left" : "right", () => {
      const pts = new Map<string, { mat: string; n: Vec3; p: Vec3[] }>();
      for (let i = 1; i < cols.length; i++) {
        const a = [cols[i - 1]!, cols[i]!], mid = (a[0]! + a[1]!) / 2;
        const x = a.map((s) => (s < ARCS[2]! ? NOSE : skin(s, 2, 0).p[0]));
        const edges: Array<readonly [number, number, string]> = [];
        const foot = x.map((v) => lerpTable(FOOT_Y, v)), low = x.map((v) => lerpTable(LOW_TOP, v));
        edges.push([low[0]!, low[1]!, "cream"]);
        let field: Span | null = null, off: number[] = [];
        if (mid < bandEnd) { field = NUMBER_BAND; off = a.map((s) => lost(bandEnd - s)); }
        else if (mid > bar[0] && mid < bar[1]) { field = BAR; off = a.map((s) => lost(Math.min(s - bar[0], bar[1] - s))); }
        if (field) edges.push([field[0] + off[0]!, field[0] + off[1]!, "blue"], [field[1] - off[0]!, field[1] - off[1]!, "cream"]);
        edges.push([EAVE, EAVE, "blue"]);
        const n = normalAt(g * mid);
        let lo = foot;
        for (const [e0, e1, mat] of edges) {
          const key = `${mat} ${n[0].toFixed(3)}`;
          if (!pts.has(key)) pts.set(key, { mat, n, p: [] });
          const q = [on(g * a[0]!, lo[0]!, 0), on(g * a[1]!, lo[1]!, 0), on(g * a[1]!, e1, 0), on(g * a[0]!, e0, 0)] as const;
          if (e0 > lo[0]! + 1e-9 || e1 > lo[1]! + 1e-9) pts.get(key)!.p.push(q[0], q[1], q[2], q[0], q[2], q[3]);
          lo = [e0, e1];
        }
      }
      for (const v of pts.values()) m.facets(v.mat, v.p, v.n);
    });
}

/** The dome over the eave, x >= 0. */
function dome(m: MeshBuilder): void {
  for (const g of [1, -1])
    m.scope(g > 0 ? "left" : "right", () => {
      for (let r = 1; r < DOME_Y.length; r++) {
        const [y0, y1] = [DOME_Y[r - 1]!, DOME_Y[r]!], up = (halfWidth(y0) - halfWidth(y1)) / (y1 - y0);
        for (let i = 1; i <= ARCS.length; i++) {
          const a0 = g * ARCS[i - 1]!;
          const side = i === ARCS.length;
          const p0 = on(a0, y0, 0), p1 = on(a0, y1, 0);
          const q0: Vec3 = side ? [0, y0, p0[2]] : on(g * ARCS[i]!, y0, 0), q1: Vec3 = side ? [0, y1, p1[2]] : on(g * ARCS[i]!, y1, 0);
          const n = normalAt(g * (side ? ARC + 1 : (ARCS[i - 1]! + ARCS[i]!) / 2));
          m.facets("blue", [p0, q0, q1, p0, q1, p1], [n[0], up, n[2]]);
        }
      }
    });
}

/** The +X half of the skin. */
export function skinHalf(m: MeshBuilder): void {
  m.scope("walls", () => wall(m));
  m.scope("roof", () => dome(m));
}

// --- the cab -----------------------------------------------------------------------------------

/** The five frames round the front, by their lateral edges: the oval in the middle, the wide one, the corner one. */
export const PANES = { y: [2.063, 2.662], oval: [-0.256, 0.256], wide: [0.375, 1.131], corner: [1.186, 1.493] } as const;
const FRAME = 0.045;

/** A pane in its light frame, which stands off the skin round it. */
function pane(m: MeshBuilder, u: Span, r: number): void {
  const [y0, y1] = PANES.y;
  const o = roundRect(u[0], u[1], y0, y1, r, 4), i = roundRect(u[0] + FRAME, u[1] - FRAME, y0 + FRAME, y1 - FRAME, r - FRAME * 0.7, 4);
  const n = normalAt((u[0] + u[1]) / 2), D = 0.02;
  const face: Vec3[] = [], uc = (u[0] + u[1]) / 2, yc = (y0 + y1) / 2;
  const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { out.push(a, b, c, a, c, d); };
  m.scope("frame", () => {
    for (let k = 0; k < o.length; k++) {
      const [a, b, c, d] = [o[k]!, o[(k + 1) % o.length]!, i[(k + 1) % i.length]!, i[k]!];
      quad(face, on(a[0], a[1], D), on(b[0], b[1], D), on(c[0], c[1], D), on(d[0], d[1], D));
      // the outer wall faces away from the pane's middle
      const walls: Vec3[] = [];
      quad(walls, on(a[0], a[1], 0), on(b[0], b[1], 0), on(b[0], b[1], D), on(a[0], a[1], D));
      const [p, q] = [on((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), on(uc, yc, 0)];
      m.facets("alu", walls, [p[0] - q[0], p[1] - q[1], p[2] - q[2]]);
    }
    m.facets("alu", face, n);
  });
  m.scope("glass", () => m.facets("glass", i.flatMap((p, k) => (k > 0 && k + 1 < i.length ? [i[0]!, p, i[k + 1]!] : [])).map((p) => on(p[0], p[1], 0.006)), n));
}

const wiper = (m: MeshBuilder, foot: Pt, knee: Pt, a: Pt, b: Pt): void => m.scope("wiper", () => {
  m.rod("rubber", on(foot[0], foot[1], 0), on(foot[0], foot[1], 0.05), 0.022, 5);
  m.rod("rubber", on(foot[0], foot[1], 0.045), on(knee[0], knee[1], 0.04), 0.012, 4);
  m.rod("rubber", on(a[0], a[1], 0.032), on(b[0], b[1], 0.032), 0.011, 4);
});

function windows(m: MeshBuilder): void {
  const wide: Span = [arcAtZ(PANES.wide[0]), arcAtZ(PANES.wide[1])], corner: Span = [arcAtZ(PANES.corner[0]), arcAtZ(PANES.corner[1])];
  const both = (g: number, s: Span): Span => (g > 0 ? s : [-s[1], -s[0]]);
  m.scope("oval", () => pane(m, PANES.oval, 0.2));
  for (const g of [-1, 1])
    m.scope(g > 0 ? "left" : "right", () => {
      m.scope("wide", () => pane(m, both(g, wide), 0.15));
      m.scope("corner", () => pane(m, both(g, corner), 0.15));
      // the drip strips over the pair
      m.scope("drip", () => { for (const s of [both(g, wide), both(g, corner)]) panel(m, "blueDark", rect(s[0], 2.678, s[1], 2.692), 0, 0.02); });
      // the left one parks across the pane's foot, the right one upright at its inner edge
      const w = both(g, wide), at = (f: number): number => w[0] + (w[1] - w[0]) * f;
      if (g > 0) wiper(m, [at(0.16), 1.99], [at(0.44), 2.12], [at(0.36), 2.1], [at(0.9), 2.23]);
      else wiper(m, [at(0.87), 1.99], [at(0.91), 2.3], [at(0.9), 2.16], [at(0.88), 2.55]);
    });
  m.scope("wiper oval", () => wiper(m, [-0.03, 2.72], [0.02, 2.52], [-0.02, 2.6], [0.07, 2.2]));
}

/** The name's blue panel from lamp to lamp stands flat across the front, proud of the planes that lean back behind it: [z, x]. */
const PLATE: Table = [[0, 9.378], [0.62, 9.374], [0.85, 9.334]];
/** A place on it, u to the reader's right. */
const onPlate = (u: number, y: number, d: number): Vec3 => [lerpTable(PLATE, Math.abs(u)) + d, y, -u];
const PLATE_Y: Span = [1.436, 1.73];

function namePlate(m: MeshBuilder): void {
  const us = [-0.85, -0.62, 0.62, 0.85], face: Vec3[] = [], top: Vec3[] = [], low: Vec3[] = [], [y0, y1] = PLATE_Y;
  const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { out.push(a, b, c, a, c, d); };
  const back = (u: number, y: number): Vec3 => [Math.abs(u) > 0.8 ? 9.14 : 9.24, y, -u];
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1]!, us[i]!];
    quad(face, onPlate(a, y0, 0), onPlate(b, y0, 0), onPlate(b, y1, 0), onPlate(a, y1, 0));
    quad(top, onPlate(a, y1, 0), onPlate(b, y1, 0), back(b, y1), back(a, y1));
    quad(low, onPlate(a, y0, 0), onPlate(b, y0, 0), back(b, y0), back(a, y0));
  }
  m.facets("blue", face, [1, 0, 0]);
  m.facets("blueLight", top, [0, 1, 0]);
  m.facets("blueDark", low, [0, -1, 0]);
}

function lettering(m: MeshBuilder, number: string, name: readonly [string, string, string]): void {
  m.scope("name panel", () => namePlate(m));
  m.scope("name", () => {
    // VIRGEN de COVADONGA, the middle word half as tall
    const big = { width: 0.5, weight: 0.17, gap: 0.13 }, h = 0.122, small = 0.07, space = 0.045;
    const w = [wordWidth(name[0], h, big), wordWidth(name[1], small, big), wordWidth(name[2], h, big)];
    let u = -(w[0]! + w[1]! + w[2]! + 2 * space) / 2;
    const tris: Pt[] = [];
    for (const [i, word] of name.entries()) {
      tris.push(...letters(word, u, 1.525, i === 1 ? small : h, false, big));
      u += w[i]! + space;
    }
    m.facets("white", tris.map(([a, b]) => onPlate(a, b, 0.004)), [1, 0, 0]);
  });
  m.scope("number", () => {
    const st = { width: 0.5, weight: 0.13, gap: 0.17 }, h = 0.112, w = wordWidth(number, h, st), line = wordWidth(number.slice(0, 7), h, st);
    ink(m, "ink", letters(number, -w / 2, 1.845, h, false, st), 0.005);
    paint(m, "ink", [rect(-w / 2, 1.812, -w / 2 + line, 1.822)], 0.005);
  });
}

/** The lamp in its square box, which looks straight ahead and so stands out of the leaning plane, and the small step under the left one. */
function lampBoxes(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const [y0, y1] = [1.448, 1.727], z = (v: number): number => s * v;
      const q: Pt[] = [[9.322, z(0.845)], [9.286, z(1.168)], [9.05, z(1.178)], [9.05, z(0.845)]];
      m.prism("blue", s < 0 ? q : [...q].reverse(), y0, y1);
      m.cap("blueDark", s < 0 ? q : [...q].reverse(), y0, false);
      // on the box's own front plane
      const k = (9.286 - 9.322) / (1.168 - 0.845), at = (zz: number, y: number, d: number): Vec3 => [9.322 + (zz - 0.845) * k + d, y, z(zz)];
      const lay = (mat: string, r: Ring, d: number): void => m.facets(mat, r.flatMap((_, i) => (i > 0 && i + 1 < r.length ? [r[0]!, r[i]!, r[i + 1]!] : [])).map(([a, b]) => at(a, b, d)), [1, 0, 0]);
      const c = 1.0065, yc = 1.587;
      lay("blueDark", rect(c - 0.148, yc - 0.126, c + 0.148, yc + 0.126), 0.004);
      lay("lampRim", roundRect(c - 0.108, c + 0.108, yc - 0.108, yc + 0.108, 0.04, 2), 0.008);
      lay("lampHead", ngon(12, 0.092, 0, c, yc), 0.012);
    });
  m.scope("step", () => m.prism("cream", [[9.29, -0.93], [9.27, -1.15], [8.95, -1.26], [8.95, -0.93]], 1.29, 1.448));
}

/** The data of the brakes in yellow lines, and the 200 km/h diamond. */
function plates(m: MeshBuilder, g: number): void {
  m.scope("data panel", () => {
    const a0 = arcAtX(8.7), a1 = arcAtX(8.225), y0 = 1.515, y1 = 1.7;
    const b0 = Math.min(g * a0, g * a1), b1 = Math.max(g * a0, g * a1);
    // the panel runs over the corner plane's end: cut there
    const parts = (r: Ring): Ring[] => {
      const cuts = [r[0]![0], ...BREAKS.filter((b) => b > r[0]![0] + 1e-6 && b < r[1]![0] - 1e-6), r[1]![0]];
      return cuts.slice(1).map((c, i) => rect(cuts[i]!, r[0]![1], c, r[2]![1]));
    };
    const lay = (mat: string, r: Ring, d: number): void => { for (const q of parts(r)) paint(m, mat, [q], d); };
    lay("ink", rect(b0, y0, b1, y1), 0.003);
    for (const q of outline(b0 + 0.004, b1 - 0.004, y0 + 0.004, y1 - 0.004, 0.009)) lay("yellow", q, 0.005);
    for (const [i, w] of [0.24, 0.27, 0.34, 0.25].entries()) {
      const y = y1 - 0.047 - i * 0.039;
      lay("yellow", rect(b0 + 0.03, y, b0 + 0.03 + w * 0.92, y + 0.018), 0.005);
      lay("yellow", rect(b1 - 0.03 - (i === 0 || i === 3 ? 0.08 : 0.025), y, b1 - 0.03, y + 0.018), 0.005);
    }
  });
  m.scope("speed diamond", () => {
    const u = g * arcAtX(8.91), y = 1.588;
    const rhomb = (r: number): Ring => [[u, y - r], [u + r, y], [u, y + r], [u - r, y]];
    paint(m, "yellow", [rhomb(0.128)], 0.003);
    // the dark lozenge with its clipped points and the figure in it
    const r = 0.106, t = 0.068;
    paint(m, "ink", [[[u - r + t, y - t], [u + r - t, y - t], [u + r, y], [u + r - t, y + t], [u - r + t, y + t], [u - r, y]]], 0.005);
    const st = { width: 0.55, weight: 0.17, gap: 0.16 }, w = wordWidth("200", 0.085, st);
    ink(m, "yellow", letters("200", u - w / 2, y - 0.042, 0.085, false, st), 0.007);
  });
}

/** The cab door [x], its height, its window. */
export const DOOR = { x: [7.47, 8.07], y: [1.41, 2.8], win: { x: [7.58, 7.97], y: [2.09, 2.65] } } as const;

function door(m: MeshBuilder, g: number): void {
  const s = (x0: number, x1: number): Span => { const a = g * arcAtX(x0), b = g * arcAtX(x1); return a < b ? [a, b] : [b, a]; };
  const [a, b] = s(DOOR.x[0], DOOR.x[1]), [y0, y1] = DOOR.y;
  m.scope("seams", () => {
    paint(m, "blueDark", [rect(a, y0, b, y0 + 0.016), rect(a, y0 + 0.016, a + 0.014, EAVE), rect(b - 0.014, y0 + 0.016, b, EAVE)], 0.004);
    for (const q of [rect(a, EAVE, a + 0.014, y1), rect(b - 0.014, EAVE, b, y1)]) panel(m, "blueDark", q, 0, 0.004);
  });
  m.scope("hood", () => {
    panel(m, "blueDark", rect(a - 0.05, y1, b + 0.05, y1 + 0.03), 0, 0.035);
    for (const u of [a - 0.05, b + 0.02]) panel(m, "blueDark", rect(u, 2.7, u + 0.03, y1), 0, 0.03);
  });
  m.scope("window", () => {
    const [u0, u1] = s(DOOR.win.x[0], DOOR.win.x[1]), [v0, v1] = DOOR.win.y;
    paint(m, "rubber", [roundRect(u0, u1, v0, v1, 0.07, 3)], 0.004);
    m.scope("glass", () => paint(m, "glass", [roundRect(u0 + 0.03, u1 - 0.03, v0 + 0.03, v1 - 0.03, 0.045, 2)], 0.008));
    paint(m, "rubber", [rect(u0 + 0.03, v0 + 0.24, u1 - 0.03, v0 + 0.255)], 0.011);
  });
  m.scope("handle", () => {
    const u = g * arcAtX(8.0);
    paint(m, "rubber", [rect(u - 0.03, 1.86, u + 0.03, 1.96)], 0.005);
    m.rod("chrome", on(u - 0.045, 1.9, 0.025), on(u + 0.045, 1.9, 0.025), 0.011, 4);
    ink(m, "white", letters("2", g * arcAtX(7.77) - 0.018, 1.78, 0.075, false, { width: 0.6, weight: 0.16 }), 0.005);
  });
  m.scope("handrails", () => {
    for (const x of [7.4, 8.17]) {
      const u = g * arcAtX(x);
      m.rod("chrome", on(u, 1.46, 0.026), on(u, 2.46, 0.026), 0.014, 5);
      for (const y of [1.44, 2.48]) m.rod("chrome", on(u, y, 0), on(u, y + (y < 2 ? 0.02 : -0.02), 0.028), 0.013, 4);
    }
  });
  // the steps let into the cream foot and the blue skirt
  m.scope("steps", () => {
    const hole = (x0: number, x1: number, v0: number, v1: number, d: number, shade: string, floor: string): void => {
      const [u0, u1] = s(x0, x1);
      paint(m, shade, [roundRect(u0, u1, v0, v1, 0.02, 2)], d);
      paint(m, floor, [rect(u0 + 0.02, v0 + 0.006, u1 - 0.02, v0 + 0.032)], d + 0.003);
    };
    hole(7.49, 7.93, 1.07, 1.175, 0.004, "creamSeam", "cream");
    hole(7.68, 8.1, 0.735, 0.835, 0.004, "hollow", "blueDark");
  });
}

/** The mirror in front of the door, close to the corner window. */
function mirror(m: MeshBuilder, g: number): void {
  const z = -g, u = g * arcAtX(8.43);
  const q: Ring = [[8.36, 2.3], [8.41, 2.25], [8.52, 2.25], [8.56, 2.3], [8.56, 2.6], [8.52, 2.65], [8.41, 2.65], [8.36, 2.6]];
  m.sweep("mirror", "z", q, z * 1.515, q, z * 1.548);
  for (const y of [2.33, 2.57]) m.rod("mirror", on(u, y, -0.01), [8.46, y, z * 1.52], 0.012, 4);
}

/** Small things of the lower front: the two round covers, the knob beside the name, the bumper's seam. */
function smallFittings(m: MeshBuilder): void {
  for (const g of [-1, 1])
    m.scope(g > 0 ? "left" : "right", () => {
      const u = g * (arcAtX(8.72));
      paint(m, "creamSeam", outline(u - 0.115, u + 0.115, 1.03, 1.25, 0.008), 0.003);
      m.scope("socket", () => {
        for (const v of [u - 0.052, u + 0.052]) {
          paint(m, "creamSeam", [ngon(8, 0.05, 0, v, 1.145)], 0.004);
          paint(m, "cream", [ngon(8, 0.04, 0, v, 1.145)], 0.007);
        }
        paint(m, "hollow", [ngon(6, 0.014, 0, u - g * 0.052, 1.145)], 0.01);
      });
      const e = arcAtX(8.63), cuts = [0, ...ARCS.filter((a) => a > 0 && a < e), e];
      m.scope("seam", () => { for (let i = 1; i < cuts.length; i++) paint(m, "creamSeam", [flip(g, rect(cuts[i - 1]!, 1.262, cuts[i]!, 1.272))], 0.003); });
    });
  m.scope("knobs", () => {
    m.rod("blueDark", onPlate(-0.73, 1.59, 0), onPlate(-0.73, 1.59, 0.045), 0.03, 6);
    m.rod("ink", on(0.36, 1.4, 0), on(0.36, 1.4, 0.04), 0.022, 6);
  });
}

/** The cab's end of the +X half. */
export function cabHalf(m: MeshBuilder, number: string, name: readonly [string, string, string]): void {
  m.scope("windows", () => windows(m));
  m.scope("lettering", () => lettering(m, number, name));
  m.scope("lamps", () => lampBoxes(m));
  m.scope("small fittings", () => smallFittings(m));
  for (const g of [-1, 1])
    m.scope(g > 0 ? "left side" : "right side", () => {
      plates(m, g);
      m.scope("door", () => door(m, g));
      m.scope("mirror", () => mirror(m, g));
    });
}

// --- the side ----------------------------------------------------------------------------------

/** The grilles' middles (x), the same behind the middle: 1.04 m apart, the two pairs in the middle 0.92 m. The lower row has the first and the last two. */
export const GRILLES = [6.65, 5.61, 4.565, 3.52, 2.48, 1.437, 0.518] as const;
export const GRILLE_HALF = 0.335;
export const UPPER: Span = [2.12, 2.63], LOWER: Span = [1.465, 1.965];

function grille(m: MeshBuilder, u: number, y: Span): void {
  const h = GRILLE_HALF, n = 9, pitch = (2 * h) / n;
  m.scope("frame", () => paint(m, "blueLight", outline(u - h - 0.03, u + h + 0.03, y[0] - 0.03, y[1] + 0.03, 0.03), 0.006));
  m.scope("gap", () => paint(m, "hollow", [rect(u - h, y[0], u + h, y[1])], 0.004));
  m.scope("bars", () => paint(m, "blue", Array.from({ length: n - 1 }, (_, i) => rect(u - h + pitch * (i + 1) - 0.024, y[0], u - h + pitch * (i + 1) + 0.024, y[1])), 0.011));
}

/** The Talgo script of 354 001, traced: strokes in metres from its lower left. */
const TALGO: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[-0.038, 0.307], [0.018, 0.362], [0.138, 0.396], [0.337, 0.441]],
  [[0.137, 0.382], [0.055, 0.218], [-0.026, 0.065]],
  [[0.192, 0.26], [0.142, 0.26], [0.088, 0.211], [0.074, 0.143], [0.125, 0.151], [0.191, 0.246], [0.175, 0.165], [0.227, 0.193]],
  [[0.363, 0.461], [0.281, 0.355], [0.23, 0.233], [0.234, 0.186], [0.277, 0.214]],
  [[0.393, 0.348], [0.344, 0.341], [0.283, 0.281], [0.277, 0.207], [0.336, 0.241], [0.392, 0.334], [0.35, 0.215], [0.277, 0.113], [0.2, 0.071]],
  [[0.49, 0.394], [0.442, 0.367], [0.413, 0.308], [0.425, 0.268], [0.483, 0.302], [0.511, 0.361], [0.49, 0.394], [0.554, 0.413]],
];
/** Lines as thin bars, each a little overrun so that they join. */
function strokes(lines: ReadonlyArray<ReadonlyArray<Pt>>, u0: number, v0: number, k: number, w: number): Pt[] {
  const out: Pt[] = [];
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const a: Pt = [u0 + line[i - 1]![0] * k, v0 + line[i - 1]![1] * k], b: Pt = [u0 + line[i]![0] * k, v0 + line[i]![1] * k];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = ((b[0] - a[0]) / l) * (w / 2), dy = ((b[1] - a[1]) / l) * (w / 2);
      const q: Pt[] = [[a[0] - dx * 0.6 + dy, a[1] - dy * 0.6 - dx], [b[0] + dx * 0.6 + dy, b[1] + dy * 0.6 - dx], [b[0] + dx * 0.6 - dy, b[1] + dy * 0.6 + dx], [a[0] - dx * 0.6 - dy, a[1] - dy * 0.6 + dx]];
      out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
  return out;
}
/** The two hooked arrows of Renfe's old mark, one the other turned. */
const HOOKS: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[-0.4, 0.5], [-0.05, 0.5], [0.28, 0.3], [0.28, 0.1], [-0.05, 0.1]], [[0.4, -0.5], [0.05, -0.5], [-0.28, -0.3], [-0.28, -0.1], [0.05, -0.1]],
];

function sideOf(m: MeshBuilder, g: number): void {
  const at = (x: number): number => g * arcAtX(x);
  m.scope("upper grilles", () => { for (const [i, x] of GRILLES.entries()) m.scope(`grille ${i + 1}`, () => grille(m, at(x), UPPER)); });
  m.scope("lower grilles", () => { for (const x of [GRILLES[0], GRILLES[5], GRILLES[6]]) m.scope("grille", () => grille(m, at(x), LOWER)); });
  m.scope("bar's eyes", () => paint(m, "hollow", [BAR_X[0] + 0.13, BAR_X[1] - 0.13].map((x) => ngon(8, 1, 0, 0, 0).map(([a, b]): Pt => [at(x) + a * 0.045, 1.925 + b * 0.085])), 0.003));
  m.scope("hatch", () => {
    // the panel with the script, let into the bar's end
    const a = Math.min(at(5.3), at(6.12)), b = Math.max(at(5.3), at(6.12));
    paint(m, "blueDark", [rect(a, 1.408, b, 1.416), rect(a, 2.04, b, 2.048), rect(at(5.3) - 0.004, 1.416, at(5.3) + 0.004, 2.04)], 0.004);
  });
  m.scope("Talgo", () => ink(m, "white", strokes(TALGO, (g > 0 ? at(6.08) : at(5.53)) + 0.02, 1.52, 1, 0.026), 0.008));
  m.scope("Krauss-Maffei", () => {
    // small capitals after a taller K and M
    const st = { width: 0.79, weight: 0.19, gap: 0.12 }, big = 0.14, small = 0.108, v = 1.055;
    let u = g > 0 ? at(7.4) : at(6.27);
    const tris: Pt[] = [];
    for (const [word, h, after] of [["K", big, 0.016], ["RAUSS", small, 0.03], ["M", big, 0.018], ["AFFEI", small, 0]] as Array<[string, number, number]>) {
      tris.push(...letters(word, u, v, h, false, st));
      u += wordWidth(word, h, st) + after;
    }
    ink(m, "ink", tris, 0.005);
  });
  m.scope("marks", () => {
    ink(m, "gold", strokes(HOOKS, at(6.04), 1.125, 0.12, 0.018), 0.005);
    // the filler's box, the weight table and the small lettering along the foot
    paint(m, "creamSeam", outline(at(2.98) - 0.12, at(2.98) + 0.12, 1.1, 1.29, 0.01), 0.004);
    paint(m, "hollow", [ngon(8, 0.035, 0, at(2.98), 1.2)], 0.005);
    paint(m, "creamSeam", outline(at(4.86) - 0.23, at(4.86) + 0.23, 1.31, 1.455, 0.008), 0.004);
    paint(m, "ink", [-0.16, -0.06, 0.05, 0.15].map((d, i) => rect(at(4.86) + d - 0.035, 1.35 + (i % 2) * 0.04, at(4.86) + d + 0.035, 1.37 + (i % 2) * 0.04)), 0.005);
    paint(m, "ink", [[5.35, 0.08], [4.35, 0.05], [3.75, 0.07]].map(([x, w]) => rect(at(x!) - w!, 1.1, at(x!) + w!, 1.125)), 0.005);
  });
}

/** The +X half of both sides. */
export function sideHalf(m: MeshBuilder, number: string): void {
  for (const g of [-1, 1])
    m.scope(g > 0 ? "left side" : "right side", () => {
      sideOf(m, g);
      // the number in small figures by the middle of the foot, once a side
      if (g > 0) return;
      m.scope("number", () => { const st = { width: 0.52, weight: 0.15, gap: 0.16 }; ink(m, "ink", letters(number, -arcAtX(0.62), 1.19, 0.075, false, st), 0.005); });
    });
}
