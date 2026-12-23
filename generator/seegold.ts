// The passenger ferry: MS Seegold of 2015 (Lux-Werft, Niederkassel-Mondorf), the Lake Constance boat
// between Wallhausen and Ueberlingen, from the photographs in assets/passenger-ferry/.
// Published: 32 m long, 7.80 m in the beam, 1.10 m draught.
//
// Measured with four cameras fitted at once to 45 points (stem, strake, pillars, window corners, mast; mean
// error 0.6 px): the two photographs in assets/, and two of the operator's and the crane firm's that are not
// stored. Drawn here in the ship's own metres: x from the stern, y over the water, z to starboard:
//   strake 0.97 aft, 1.21 at the door, 1.58 at the bow; gunwale 2.0 - 2.43, a step up aft at x 8 - 11.7;
//   stem from (29.1, 0) to (32, 2.43); saloon glass 2.0 - 3.6 from x 2.1 to the front's corners at
//   (21.5, 3.77), (23.6, 3.55), (25.4, 3.05), (26.4, 1.36); upper bulwark 3.5 - 4.3 aft, 3.75 - 4.75
//   forward, its tip at x 27.8; raked pillar (17.1 - 18.5, 6.4) to (16.4 - 17.9, 4.75); windscreen corners
//   (22.4, 0.8), (22, 2.05), top 0.4 m further forward than the foot; roof 10.1 - 23.95; masthead 10.46.
// The model is the ship at 1.12, which keeps every side of the old GLB's box (39.1 x 13.3 x 8.3 m) within
// 10 %, bow at +Z, keel on y = 0. The game's draught (0.15 of the height) is 0.75 m more than the real one:
// the deep box keel the crane photograph shows takes it up, not the freeboard.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letters, wordWidth } from "./letters.ts";
import { LOD_GLASS, LOD_PALETTE, lerp, lodPolygon, type Table } from "./lodKit.ts";
import { measureWaterRig } from "./waterRig.ts";

const PALETTE: Record<string, MaterialSpec> = {
  lakeWhite: { color: "#f3f4f1", roughness: 0.55 },
  shadeWhite: { color: "#d5d9d9", roughness: 0.65 },
  strakeGreen: { color: "#3b7d60", roughness: 0.5 },
  bootRed: { color: "#a3302c", roughness: 0.6 },
  bottomDark: { color: "#3a3d42", roughness: 0.75 },
  frameDark: { color: "#262b2f", roughness: 0.5 },
  saloonGlass: { color: "#4a6373", metallic: 0.2, roughness: 0.15, glass: true },
  bridgeGlass: { color: "#2c4744", metallic: 0.2, roughness: 0.15, glass: true },
  canopyGlass: { color: "#8ea5ae", metallic: 0.1, roughness: 0.15, glass: true },
  deckGreen: { color: "#3f7358", roughness: 0.8 },
  benchWood: { color: "#6d3230", roughness: 0.7 },
  lakeSteel: { color: "#b8bcbb", metallic: 0.3, roughness: 0.4 },
  hornGrey: { color: "#64727a", metallic: 0.2, roughness: 0.5 },
  nameGold: { color: "#8d7c55", metallic: 0.2, roughness: 0.5 },
  signalGreen: { color: "#1f8a55", roughness: 0.4 },
  lampRed: { color: "#b3241f", roughness: 0.4 },
  lampAmber: { color: "#d9772b", roughness: 0.4 },
  flagBlack: { color: "#1c1c1e", roughness: 0.8 },
  flagGold: { color: "#e0b02c", roughness: 0.8 },
};

/** The game's waterline as a fraction of the height (SHIPS in ships.ts). */
export const SEEGOLD_DRAFT_FRAC = 0.15;
const SCALE = 1.12;
const TOP = 10.46;
/** The keel's depth under the water: what the game's draught asks for. */
const DEPTH = (TOP * SEEGOLD_DRAFT_FRAC) / (1 - SEEGOLD_DRAFT_FRAC);

/** The ship's (x from the stern, y over the water, z starboard) in the model's frame, bow at +Z. */
const F = ([x, y, z]: Vec3): Vec3 => [-z * SCALE, (y + DEPTH) * SCALE, (x - 16) * SCALE];
const turn = ([x, y, z]: Vec3): Vec3 => [-z, y, x];

// --- faces -----------------------------------------------------------------------------

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mid = (pts: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k]!, 0) / pts.length) as Vec3;

/** Triangles in the ship's metres, each facing `out`, drawn as one `facets` per paint and main direction. */
class Skin {
  private readonly sets = new Map<string, { mat: string; hint: Vec3; pts: Vec3[] }>();
  add(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Vec3): void {
    let n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(...n) < 1e-7) return;
    if (dot(n, out) < 0) {
      n = [-n[0], -n[1], -n[2]];
      [b, c] = [c, b];
    }
    let k = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(n[i]!) > Math.abs(n[k]!) + 1e-9) k = i;
    const hint: Vec3 = [0, 0, 0];
    hint[k] = Math.sign(n[k]!);
    const key = `${mat}|${hint.join()}`;
    if (!this.sets.has(key)) this.sets.set(key, { mat, hint: turn(hint), pts: [] });
    this.sets.get(key)!.pts.push(F(a), F(b), F(c));
  }
  poly(mat: string, pts: readonly Vec3[], out: Vec3): void {
    for (let i = 1; i + 1 < pts.length; i++) this.add(mat, pts[0]!, pts[i]!, pts[i + 1]!, out);
  }
  /** The strip between two half lines (starboard, stern to bow) of equal length, on both sides. */
  strip(mat: string, lo: readonly Vec3[], hi: readonly Vec3[], out: (p: Vec3) => Vec3): void {
    for (const s of [1, -1]) {
      const at = (p: Vec3): Vec3 => [p[0], p[1], p[2] * s];
      for (let i = 0; i + 1 < lo.length; i++) {
        const q = [lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!];
        const o = out(mid(q));
        this.poly(mat, q.map(at), at(o));
      }
    }
  }
  /** A deck (or its underside) across the ship between a half line and its mirror image. */
  across(mat: string, line: readonly Vec3[], up: number): void {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      if (b[0] - a[0] < 1e-6) continue;
      this.poly(mat, [a, b, [b[0], b[1], -b[2]], [a[0], a[1], -a[2]]], [0, up, 0]);
    }
  }
  draw(m: MeshBuilder): void {
    for (const s of this.sets.values()) m.facets(s.mat, s.pts, s.hint);
  }
}
const skin = (m: MeshBuilder, fn: (k: Skin) => void): void => {
  const k = new Skin();
  fn(k);
  k.draw(m);
};

/** A closed solid through convex rings of equal length. */
function solid(m: MeshBuilder, mat: string, rings: ReadonlyArray<readonly Vec3[]>): void {
  skin(m, (s) => {
    for (let i = 0; i + 1 < rings.length; i++) {
      const [a, b] = [rings[i]!, rings[i + 1]!];
      const c = mid([...a, ...b]);
      for (let k = 0; k < a.length; k++) {
        const j = (k + 1) % a.length;
        const q = [a[k]!, a[j]!, b[j]!, b[k]!];
        s.poly(mat, q, sub(mid(q), c));
      }
    }
    const n = rings.length - 1;
    s.poly(mat, rings[0]!, sub(mid(rings[0]!), mid(rings[1]!)));
    s.poly(mat, rings[n]!, sub(mid(rings[n]!), mid(rings[n - 1]!)));
  });
}
const box = (m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void =>
  solid(m, mat, [y0, y1].map((y): Vec3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]));
/** A round bar from a to b, tapering from r0 to r1. */
function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r0: number, r1 = r0, n = 5): void {
  const d = sub(b, a);
  const l = Math.hypot(...d);
  const t: Vec3 = [d[0] / l, d[1] / l, d[2] / l];
  let u = cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  const lu = Math.hypot(...u);
  u = [u[0] / lu, u[1] / lu, u[2] / lu];
  const v = cross(t, u);
  const ring = (p: Vec3, r: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
    const w = (i / n) * 2 * Math.PI;
    const [c, s] = [Math.cos(w) * r, Math.sin(w) * r];
    return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s];
  });
  solid(m, mat, [ring(a, r0), ring(b, r1)]);
}
/** A body of revolution standing on (x, z): stations [y, radius]. */
const turned = (m: MeshBuilder, mat: string, x: number, z: number, st: ReadonlyArray<readonly [number, number]>, n = 10): void =>
  solid(m, mat, st.map(([y, r]) => Array.from({ length: n }, (_, i): Vec3 => {
    const w = ((i + 0.5) / n) * 2 * Math.PI;
    return [x + r * Math.cos(w), y, z + r * Math.sin(w)];
  })));
const ball = (m: MeshBuilder, mat: string, x: number, y: number, z: number, r: number, n = 10): void =>
  turned(m, mat, x, z, [-1, -0.8, -0.45, 0, 0.45, 0.8, 1].map((t) => [y + r * t, r * Math.max(0.08, Math.sqrt(1 - t * t))] as const), n);
const both = (fn: (s: number) => void): void => {
  for (const s of [1, -1]) fn(s);
};
/** A rail through points with a post under each (`foot` below it, or none). */
function rail(m: MeshBuilder, pts: readonly Vec3[], foot: ((p: Vec3) => Vec3) | null, r = 0.03): void {
  for (let i = 0; i + 1 < pts.length; i++) bar(m, "lakeSteel", pts[i]!, pts[i + 1]!, r, r, 4);
  if (foot) for (const p of pts) bar(m, "lakeSteel", foot(p), p, r * 0.8, r * 0.8, 4);
}

// --- the lines of the ship ---------------------------------------------------------------

type P2 = readonly [number, number];
/** A half plan's forward end: the half-breadth w from x0 closes to the stem at x1. */
interface Entry { x0: number; x1: number; w: number; p: number; q: number }
const entry = (e: Entry, x: number): number => {
  const u = Math.min(1, Math.max(0, (x - e.x0) / (e.x1 - e.x0)));
  return e.w * Math.pow(1 - Math.pow(u, e.p), e.q);
};
const ENTRY_U = [0, 0.09, 0.18, 0.27, 0.35, 0.43, 0.5, 0.57, 0.64, 0.7, 0.76, 0.81, 0.86, 0.9, 0.935, 0.965, 0.985, 0.996, 1];
/** A half plan (x, z), stern to bow: the transom with a rounded corner, straight side stations, the entry. */
function plan(aft: number, corner: number, side: Table, xs: readonly number[], e: Entry): P2[] {
  const w = lerp(side, aft);
  const out: P2[] = [[aft, 0], [aft, w - corner]];
  for (const a of [30, 60]) out.push([aft + corner * (1 - Math.cos((a * Math.PI) / 180)), w - corner * (1 - Math.sin((a * Math.PI) / 180))]);
  for (const x of [aft + corner, ...xs]) out.push([x, lerp(side, x)]);
  for (const u of ENTRY_U) {
    const x = e.x0 + (e.x1 - e.x0) * u;
    out.push([x, entry(e, x)]);
  }
  return out;
}
const lift = (pl: readonly P2[], y: number | ((x: number) => number)): Vec3[] => pl.map(([x, z]) => [x, typeof y === "number" ? y : y(x), z]);
/** Outward of a half line's face: away from the middle of the ship. */
const outward = (p: Vec3): Vec3 => [p[0] > 20 ? (p[0] - 20) * 0.35 : p[0] < 3 ? (p[0] - 3) * 1.2 : 0, 0, Math.max(0.05, p[2])];
const inward = (p: Vec3): Vec3 => { const o = outward(p); return [-o[0], 0, -o[2]]; };
/** The line moved `d` outwards in plan. */
function offset(line: readonly Vec3[], d: number): Vec3[] {
  return line.map((p, i): Vec3 => {
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(line.length - 1, i + 1)]!;
    if (i === 0) return [p[0] - d, p[1], 0];
    if (i === line.length - 1) return [p[0] + d, p[1], 0];
    const [tx, tz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.hypot(tx, tz);
    return [p[0] - (d * tz) / l, p[1], Math.max(0, p[2] + (d * tx) / l)];
  });
}
const mixLine = (a: readonly Vec3[], b: readonly Vec3[], t: number): Vec3[] =>
  a.map((p, i) => [0, 1, 2].map((k) => p[k]! + (b[i]![k]! - p[k]!) * t) as Vec3);

const STRAKE_Y: Table = [[0, 0.97], [10, 1.08], [21.5, 1.21], [27, 1.4], [31.3, 1.58]];
const GUNWALE_Y: Table = [[0, 2.04], [8.1, 2.1], [8.4, 2.1], [11.7, 1.97], [21.5, 2.09], [25.4, 2.21], [32, 2.45]];
const HEAD_Y: Table = [[2, 3.2], [12, 3.4], [21.5, 3.6], [26.5, 3.64]];
/** The saloon's side and the plating under it draw in towards the stern. */
const WALL: Table = [[0, 3.4], [2, 3.43], [10, 3.6], [20.5, 3.77]];
const SIDE_XS = [4, 8.1, 8.4, 11.7, 16];

const WATER = lift(plan(-0.12, 0.3, [[0, 3.65], [16, 3.65]], SIDE_XS, { x0: 17, x1: 29.11, w: 3.65, p: 1.7, q: 0.95 }), 0);
const STRAKE = lift(plan(0, 0.3, [[0, 3.8], [18, 3.84]], SIDE_XS, { x0: 18.5, x1: 31.1, w: 3.84, p: 2, q: 0.7 }), (x) => lerp(STRAKE_Y, x));
/** The plating's foot on the strake: drawn in from its edge aft, on it from the shoulder forward. */
const WALL_FOOT: Vec3[] = lift(plan(0.69, 0.3, WALL, SIDE_XS, { x0: 20.5, x1: 31, w: 3.77, p: 2, q: 0.7 }), (x) => lerp(STRAKE_Y, x) + 0.02)
  .map((p, i) => {
    const e = STRAKE[i]!;
    return e[0] > 18.4 ? [e[0], e[1], Math.min(e[2], lerp(WALL, e[0]))] : p;
  });
const GUNWALE_ENTRY: Entry = { x0: 18.5, x1: 32, w: 3.84, p: 2.6, q: 0.76 };
const GUNWALE = lift(plan(0.69, 0.3, WALL, SIDE_XS, GUNWALE_ENTRY), (x) => lerp(GUNWALE_Y, x))
  .map(([x, y, z]): Vec3 => [x, y, Math.min(z, lerp(WALL, x))]);

const FOOT_Y: Table = [[1.6, 3.5], [21, 3.74], [27.8, 3.88]];
const BULWARK_Y: Table = [[2, 4.26], [15.7, 4.7], [18, 4.76], [28, 4.7]];
const UPPER_XS = [5, 9, 13, 16.4];
const UPPER_FOOT = lift(plan(1.6, 0.25, [[1.6, 3.55], [19, 3.87]], UPPER_XS, { x0: 19.2, x1: 27.8, w: 3.87, p: 3.3, q: 0.5 }), (x) => lerp(FOOT_Y, x));
const UPPER_TOP = lift(plan(2.05, 0.25, [[2.05, 3.5], [19, 3.82]], UPPER_XS, { x0: 19.2, x1: 27.33, w: 3.82, p: 3.3, q: 0.5 }), (x) => lerp(BULWARK_Y, x));

/** The saloon's faceted front: starboard corners from the side's end to the doors. */
const FRONT: P2[] = [[21.5, 3.72], [23.6, 3.47], [25.4, 3.02], [26.4, 1.37]];
/** Where the front's plinth starts at each corner: inside the plating, down to the foredeck by the doors. */
const PLINTH = [2.03, 1.97, 1.95, 1.4];

const ROOF_Y: Table = [[10.1, 6.24], [18.5, 6.44], [22, 6.44], [23.95, 6.36]];
const ROOF_ENTRY = { x0: 19, x1: 23.95, w: 3.86, p: 2.6, q: 0.52 };
const ROOF_SIDE: Table = [[10.1, 3.6], [17.1, 3.86], [19, 3.86]];

// --- the hull --------------------------------------------------------------------------

const BOTTOM_Y: Table = [[-0.2, -0.14], [4, -0.5], [9, -0.74], [23, -0.74], [26.5, -0.55], [29.2, -0.04]];

function drawHull(m: MeshBuilder): void {
  m.scope("sides", () => skin(m, (s) => {
    const red = mixLine(WATER, STRAKE, 0.05);
    const belly = mixLine(WATER, STRAKE, 0.55).map((p): Vec3 => [p[0], p[1], p[2] * (1 + 0.012 * Math.min(1, p[2]))]);
    s.strip("bootRed", WATER, red, outward);
    s.strip("lakeWhite", red, belly, outward);
    s.strip("lakeWhite", belly, STRAKE, outward);
    s.strip("lakeWhite", WALL_FOOT, GUNWALE, outward);
  }));
  m.scope("bottom", () => skin(m, (s) => {
    const row = (dz: number, t: number): Vec3[] => WATER.map(([x, , z]) => [x, lerp(BOTTOM_Y, x) * t, z * dz]);
    const rows = [row(1, 0), row(0.985, 0.4), row(0.86, 0.72), row(0.5, 0.92), row(0, 1)];
    for (let i = 0; i + 1 < rows.length; i++) s.strip("bottomDark", rows[i + 1]!, rows[i]!, (p) => [outward(p)[0], -1, outward(p)[2] * 0.6]);
  }));
  m.scope("strake", () => skin(m, (s) => {
    // the green rubbing strake, its top a ledge out from the plating; it stops short of the stem
    const n = STRAKE.findIndex((p, i) => i > 6 && p[2] < 0.45);
    const base = STRAKE.slice(0, n);
    const out = offset(STRAKE, 0.055).slice(0, n);
    const lo = out.map((p): Vec3 => [p[0], p[1] - 0.05, p[2]]);
    const hi = out.map((p): Vec3 => [p[0], p[1] + 0.04, p[2]]);
    s.strip("strakeGreen", lo, hi, outward);
    s.strip("strakeGreen", mixLine(WATER, STRAKE, 0.9).slice(0, n), lo, () => [0, -1, 0]);
    s.strip("lakeWhite", WALL_FOOT.slice(0, n), hi, () => [0, 1, 0]);
    s.strip("lakeWhite", WALL_FOOT.slice(n - 1), STRAKE.slice(n - 1), () => [0, 1, 0]);
    const e = n - 1;
    both((k) => {
      const at = (p: Vec3): Vec3 => [p[0], p[1], p[2] * k];
      s.poly("lakeSteel", [base[e]!, lo[e]!, hi[e]!, WALL_FOOT[e]!].map(at), [1, 0, 0.3 * k]);
    });
  }));
  m.scope("box keel", () => {
    const side = (y: number, x0: number, x1: number, h: number): Vec3[] => [[x0, y, -h], [x0, y, h], [x1, y, h], [x1, y, -h]];
    solid(m, "bottomDark", [side(-DEPTH, 6.5, 25.6, 0.24), side(-0.5, 5, 26.4, 0.3)]);
    both((s) => bar(m, "frameDark", [24.6, -1.2, 0], [24.6, -1.2, 0.3 * s], 0.27, 0.27, 12));
  });
  m.scope("stern gear", () => both((s) => {
    const z = 1.55 * s;
    bar(m, "lakeSteel", [6.5, -0.62, z], [2.55, -0.86, z], 0.06, 0.06, 6);
    solid(m, "bottomDark", [[-0.2, 0.09], [-0.9, 0.05]].map(([y, h]): Vec3[] => [[3, y!, z - h!], [3, y!, z + h!], [3.4, y!, z + h!], [3.4, y!, z - h!]]));
    bar(m, "nameGold", [2.62, -0.86, z], [2.2, -0.86, z], 0.11, 0.05, 8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 2 * Math.PI + 0.4;
      const at = (r: number, d: number, x: number): Vec3 => [x, -0.86 + r * Math.sin(a + d), z + r * Math.cos(a + d)];
      solid(m, "nameGold", [2.36, 2.41].map((x) => [at(0.09, -0.5, x), at(0.4, -0.38, x + 0.05), at(0.45, 0, x), at(0.4, 0.38, x - 0.05), at(0.09, 0.5, x)]));
    }
    box(m, "bottomDark", 1.1, 1.75, -1.25, -0.2, z - 0.035, z + 0.035);
  }));
  m.scope("anchors", () => both((s) => {
    // the anchor in its recess low on the bow
    const at = (x: number, y: number, d: number): Vec3 => {
      const t = y / lerp(STRAKE_Y, x);
      const line = mixLine(WATER, STRAKE, t);
      const i = line.findIndex((p) => p[0] >= x);
      const [a, b] = [line[i - 1]!, line[i]!];
      return [x + d * 0.5, y, s * (a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]) + d)];
    };
    const pane = (x0: number, x1: number, y0: number, y1: number, d: number): Vec3[] => [at(x0, y0, d), at(x1, y0, d), at(x1 + 0.12, y1, d), at(x0 + 0.12, y1, d)];
    skin(m, (k) => {
      k.poly("lakeSteel", pane(26.3, 27.7, 0.36, 0.76, 0.02), [0.5, 0, s]);
      k.poly("shadeWhite", pane(26.35, 27.65, 0.39, 0.73, 0.03), [0.5, 0, s]);
      k.poly("frameDark", pane(26.75, 27.45, 0.42, 0.5, 0.04), [0.5, 0, s]);
    });
  }));
  m.scope("ledge fittings", () => both((s) => {
    for (const x of [4.9, 10.5, 14.3, 18.5]) {
      const [y, z] = [lerp(STRAKE_Y, x), lerp(WALL, x) + 0.09];
      box(m, "hornGrey", x - 0.11, x + 0.11, y, y + 0.36, s * z - 0.07, s * z + 0.07);
    }
    // plate seams and the discharge plate on the white side
    for (const [x, w, y0, y1] of [[13, 0.05, 1.25, 1.8], [17, 0.05, 1.3, 1.85], [6.9, 0.05, 1.2, 1.9]] as const) {
      const z = lerp(WALL, x) + 0.02;
      box(m, "shadeWhite", x - w / 2, x + w / 2, y0, y1, s * z - 0.03, s * z + 0.03);
    }
    box(m, "shadeWhite", 14.5, 15.1, 1.5, 1.78, s * 3.68 - 0.03, s * 3.68 + 0.03);
    // the dark fender post by the door, from the strake to the upper deck
    box(m, "frameDark", 21.45, 21.55, 1.3, 3.72, s * 3.86 - 0.04, s * 3.86 + 0.04);
  }));
}

// --- the main deck ------------------------------------------------------------------------

/** The panes of the side: [aft, fore] x, from the photographs of each side (the saloon's end is panelled to starboard). */
const PANES: P2[] = [[6.25, 7.95], [8.25, 9.9], [10.0, 11.45], [11.8, 13.42], [13.5, 15.15], [15.55, 17.42], [17.5, 19.4]];
const AFT_PORT: P2[] = [[3.1, 4.6], [4.75, 5.85]];

function drawMainDeck(m: MeshBuilder): void {
  const inner = offset(GUNWALE, -0.1);
  m.scope("gunwale", () => skin(m, (s) => {
    s.strip("lakeWhite", GUNWALE, inner, () => [0, 1, 0]);
    // the bulwarks' insides, round the foredeck and the afterdeck
    const deck = offset(mixLine(WALL_FOOT, GUNWALE, 0.12), -0.1);
    const fore = inner.findIndex((p) => p[0] > 20.4);
    s.strip("shadeWhite", deck.slice(fore), inner.slice(fore), inward);
    s.across("deckGreen", deck.slice(fore), 1);
    const aft = inner.filter((p) => p[0] < 4.01);
    s.strip("shadeWhite", aft.map((p): Vec3 => [p[0], 1.1, p[2]]), aft, inward);
    s.across("deckGreen", aft.map((p): Vec3 => [p[0], 1.1, p[2]]), 1);
  }));
  const wallZ = (x: number): number => lerp(WALL, x) - 0.05;
  const sill = (x: number): number => lerp(GUNWALE_Y, x) - 0.02;
  m.scope("saloon walls", () => skin(m, (k) => both((s) => {
    const xs = [2.1, 8.1, 8.4, 10, 11.7, 12, 21.5];
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = [xs[i]!, xs[i + 1]!];
      const at = (x: number, y: number): Vec3 => [x, y, s * wallZ(x)];
      k.poly("frameDark", [at(a, sill(a)), at(b, sill(b)), at(b, lerp(HEAD_Y, b)), at(a, lerp(HEAD_Y, a))], [0, 0, s]);
      k.poly("lakeWhite", [at(a, lerp(HEAD_Y, a)), at(b, lerp(HEAD_Y, b)), at(b, lerp(FOOT_Y, b) + 0.05), at(a, lerp(FOOT_Y, a) + 0.05)], [0, 0, s]);
    }
    for (let i = 0; i + 1 < FRONT.length; i++) {
      const [a, b] = [FRONT[i]!, FRONT[i + 1]!];
      const out: Vec3 = [Math.abs(b[1] - a[1]), 0, s * (b[0] - a[0])];
      const band = (mat: string, y0: P2, y1: P2): void => k.poly(mat, [[a[0], y0[0], s * a[1]], [b[0], y0[1], s * b[1]], [b[0], y1[1], s * b[1]], [a[0], y1[0], s * a[1]]], out);
      const [g0, g1] = [Math.max(PLINTH[i]!, 1.97), Math.max(PLINTH[i + 1]!, 1.97)];
      band("lakeWhite", [PLINTH[i]!, PLINTH[i + 1]!], [g0, g1]);
      band("frameDark", [g0, g1], [lerp(HEAD_Y, a[0]), lerp(HEAD_Y, b[0])]);
      k.poly("lakeWhite", [[a[0], lerp(HEAD_Y, a[0]), s * a[1]], [b[0], lerp(HEAD_Y, b[0]), s * b[1]], [b[0], lerp(FOOT_Y, b[0]) + 0.05, s * b[1]], [a[0], lerp(FOOT_Y, a[0]) + 0.05, s * a[1]]], out);
    }
    // half the front between the corners (the doors) and half the after bulkhead
    const w = FRONT[3]!;
    k.poly("frameDark", [[w[0], 1.5, 0], [w[0], 1.5, s * w[1]], [w[0], 3.64, s * w[1]], [w[0], 3.64, 0]], [1, 0, 0]);
    k.poly("lakeWhite", [[w[0], 3.64, 0], [w[0], 3.64, s * w[1]], [w[0], lerp(FOOT_Y, w[0]) + 0.05, s * w[1]], [w[0], lerp(FOOT_Y, w[0]) + 0.05, 0]], [1, 0, 0]);
    k.poly("lakeWhite", [[2.1, 1.1, 0], [2.1, 1.1, s * wallZ(2.1)], [2.1, 3.6, s * wallZ(2.1)], [2.1, 3.6, 0]], [-1, 0, 0]);
  })));
  m.scope("side windows", () => skin(m, (k) => both((s) => {
    const pane = (mat: string, x0: number, x1: number, up: number, d: number): void => {
      const at = (x: number, y: number): Vec3 => [x, y, s * (wallZ(x) + d)];
      // a pane over the sill's step breaks where the sill does
      const xs = [x0, ...[8.4, 11.7].filter((x) => x > x0 + 0.01 && x < x1 - 0.01), x1];
      for (let i = 0; i + 1 < xs.length; i++) {
        const [a, b] = [xs[i]!, xs[i + 1]!];
        k.poly(mat, [at(a, sill(a) + up), at(b, sill(b) + up), at(b, lerp(HEAD_Y, b) - 0.06), at(a, lerp(HEAD_Y, a) - 0.06)], [0, 0, s]);
      }
    };
    for (const [a, b] of PANES) pane("saloonGlass", a, b, 0.07, 0.02);
    if (s < 0) for (const [a, b] of AFT_PORT) pane("saloonGlass", a, b, 0.07, 0.02);
    else for (let x = 2.45; x < 5.8; x += 0.48) pane("bottomDark", x, x + 0.3, 0.07, 0.02);
    // the side door: a light over the door's own window
    const at = (x: number, y: number): Vec3 => [x, y, s * (wallZ(x) + 0.02)];
    k.poly("saloonGlass", [at(19.6, 3.12), at(20.95, 3.13), at(20.95, 3.5), at(19.6, 3.47)], [0, 0, s]);
    k.poly("saloonGlass", [at(19.6, sill(19.6) + 0.07), at(20.95, sill(20.95) + 0.07), at(20.95, 3.04), at(19.6, 3.03)], [0, 0, s]);
  })));
  m.scope("front windows", () => skin(m, (k) => {
    both((s) => {
      const [e, a, b, c] = FRONT as [P2, P2, P2, P2];
      const pane = (p: P2, q: P2, t0: number, t1: number): void => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n: Vec3 = [((p[1] - q[1]) / l) * 0.03, 0, ((q[0] - p[0]) / l) * 0.03];
        const at = (t: number, y: number): Vec3 => [p[0] + (q[0] - p[0]) * t + n[0], y, s * (p[1] + (q[1] - p[1]) * t + n[2])];
        k.poly("saloonGlass", [at(t0, 2.05), at(t1, 2.05), at(t1, 3.55), at(t0, 3.55)], [n[0], 0, s * n[2]]);
      };
      pane(e, a, 0.18, 0.93);
      pane(a, b, 0.07, 0.93);
      pane(b, c, 0.07, 0.87);
      // the doors' white frames and their two leaves
      const x = c[0] + 0.03;
      const [z0, z1] = [0, c[1] - 0.08];
      const face = (mat: string, d: number, y0: number, y1: number, u0: number, u1: number): void =>
        k.poly(mat, [[x + d, y0, s * u0], [x + d, y0, s * u1], [x + d, y1, s * u1], [x + d, y1, s * u0]], [1, 0, 0]);
      face("shadeWhite", 0, 1.58, 3.6, z0 + 0.012, z1);
      face("saloonGlass", 0.02, 1.8, 3.5, z0 + 0.07, z1 - 0.07);
    });
  }));
  m.scope("door handles", () => both((s) => {
    bar(m, "lakeSteel", [26.52, 2.2, s * 1.42], [26.52, 3.1, s * 1.42], 0.025, 0.025, 4);
  }));
  m.scope("after bulkhead", () => {
    box(m, "frameDark", 2.05, 2.12, 1.1, 3.15, -0.95, 0.95);
    both((s) => {
      skin(m, (k) => {
        k.poly("saloonGlass", [[2.03, 1.3, s * 0.06], [2.03, 1.3, s * 0.88], [2.03, 3.05, s * 0.88], [2.03, 3.05, s * 0.06]], [-1, 0, 0]);
        k.poly("saloonGlass", [[2.07, 1.95, s * 1.3], [2.07, 1.95, s * 2.9], [2.07, 3.05, s * 2.9], [2.07, 3.05, s * 1.3]], [-1, 0, 0]);
      });
      // the flap roof over the afterdeck and its posts
      bar(m, "lakeSteel", [0.85, 2.04, s * 2.9], [0.85, 3.12, s * 2.9], 0.035, 0.035, 5);
      box(m, "hornGrey", 1.0, 1.7, 1.1, 1.5, s * 2.2 - 0.6, s * 2.2 + 0.6);
    });
    solid(m, "lakeWhite", [0, 0.09].map((h): Vec3[] => [[0.35, 3.1 + h, -3.2], [2.15, 3.3 + h, -3.4], [2.15, 3.3 + h, 3.4], [0.35, 3.1 + h, 3.2]]));
    rail(m, [[0.75, 2.3, -3], [0.75, 2.3, -1], [0.75, 2.3, 1], [0.75, 2.3, 3]], (p) => [p[0], 2.02, p[2]], 0.025);
  });
  m.scope("foredeck", () => {
    both((s) => {
      // the rails end in a bow at the gate between them, by the twin bollards
      const on = (x: number, h: number): Vec3 => [x, lerp(GUNWALE_Y, x) + h, s * (entry(GUNWALE_ENTRY, x) - 0.06)];
      rail(m, [28.6, 29.7, 30.6, 31.25].map((x) => on(x, 0.3)), (p) => [p[0], lerp(GUNWALE_Y, p[0]) - 0.02, p[2]]);
      bar(m, "lakeSteel", on(28.35, -0.02), on(28.6, 0.3), 0.03, 0.03, 4);
      rail(m, [25.6, 26.5, 27.3].map((x) => on(x, 0.27)), (p) => [p[0], lerp(GUNWALE_Y, p[0]) - 0.02, p[2]]);
      bar(m, "lakeSteel", on(27.3, 0.27), on(27.5, -0.02), 0.03, 0.03, 4);
      for (const [x, z] of [[28.12, 2.14], [27.72, 2.34]] as const) turned(m, "lakeSteel", x, s * z, [[2, 0.12], [2.52, 0.12], [2.53, 0.145], [2.6, 0.145]], 8);
    });
    box(m, "shadeWhite", 28.9, 29.9, 1.6, 2.2, -0.5, 0.5);
    solid(m, "lakeWhite", [[2.2, 0.55, 0.52], [2.38, 0.4, 0.38]].map(([y, a, b]): Vec3[] => [[29.4 - a!, y!, -b!], [29.4 + a!, y!, -b!], [29.4 + a!, y!, b!], [29.4 - a!, y!, b!]]));
    bar(m, "lakeSteel", [31.62, 2.38, 0], [31.6, 5.26, 0], 0.045, 0.035, 6);
    turned(m, "lakeSteel", 31.6, 0, [[5.26, 0.1], [5.32, 0.1]], 8);
  });
}

// --- the upper deck -------------------------------------------------------------------------

/** The bulwark's outside at (x, y) on the straight of the side. */
function onBulwark(x: number, y: number): number {
  const at = (l: readonly Vec3[]): Vec3 => {
    const i = l.findIndex((p, j) => j > 4 && p[0] >= x);
    const [a, b] = [l[i - 1]!, l[i]!];
    const t = (x - a[0]) / (b[0] - a[0]);
    return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const [lo, hi] = [at(UPPER_FOOT), at(UPPER_TOP)];
  return lo[2] + ((hi[2] - lo[2]) * (y - lo[1])) / (hi[1] - lo[1]);
}

function drawUpperDeck(m: MeshBuilder): void {
  const inner = offset(UPPER_TOP, -0.09);
  const floor = offset(UPPER_FOOT, -0.16).map((p): Vec3 => [p[0], p[1] + 0.15, p[2]]);
  m.scope("bulwark", () => skin(m, (s) => {
    // the deck's edge, a dark joint over it, the white bulwark leaning in to its top
    const lip = offset(UPPER_FOOT, 0.045);
    const up = (l: readonly Vec3[], h: number): Vec3[] => l.map((p): Vec3 => [p[0], p[1] + h, p[2]]);
    s.strip("lakeWhite", lip, up(lip, 0.13), outward);
    s.strip("lakeWhite", up(UPPER_FOOT, 0.13), up(lip, 0.13), () => [0, 1, 0]);
    const foot = up(UPPER_FOOT, 0.13);
    const joint = mixLine(foot, UPPER_TOP, 0.045);
    s.strip("hornGrey", foot, joint, outward);
    s.strip("lakeWhite", joint, UPPER_TOP, outward);
    s.strip("lakeWhite", inner, UPPER_TOP, () => [0, 1, 0]);
    s.strip("shadeWhite", floor, inner, inward);
    s.across("deckGreen", floor, 1);
    s.across("shadeWhite", lip, -1);
  }));
  m.scope("name", () => both((s) => {
    const [h, style] = [0.44, { width: 0.84, weight: 0.17, gap: 0.27 }];
    const w = wordWidth("SEEGOLD", h, style);
    const x0 = s > 0 ? 20.5 - w / 2 : 20.5 + w / 2;
    const tris = letters("SEEGOLD", x0, 0, h, s < 0, style);
    const base = (x: number): number => lerp(BULWARK_Y, x) - 0.62;
    skin(m, (k) => {
      const at = ([x, v]: readonly [number, number]): Vec3 => [x, base(x) + v, s * (onBulwark(x, base(x) + v) + 0.02)];
      for (let i = 0; i + 2 < tris.length; i += 3) k.add("nameGold", at(tris[i]!), at(tris[i + 1]!), at(tris[i + 2]!), [0, 0, s]);
    });
  }));
  m.scope("rails", () => {
    const top = offset(UPPER_TOP, -0.12);
    both((s) => {
      const at = (p: Vec3, h: number, d = 0): Vec3 => [p[0] - (p[0] > 24 ? d : 0), p[1] + h, s * p[2]];
      const on = (x: number): Vec3 => {
        const i = top.findIndex((p, j) => j > 4 && p[0] >= x);
        const [a, b] = [top[i - 1]!, top[i]!];
        const t = (x - a[0]) / (b[0] - a[0] || 1);
        return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      };
      const fore = [on(17.95), ...top.filter((p) => p[0] > 19.1)];
      for (let i = 0; i + 1 < fore.length; i++) bar(m, "lakeSteel", at(fore[i]!, 0.27), at(fore[i + 1]!, 0.27), 0.03, 0.03, 5);
      for (const [i, p] of fore.entries()) if (i % 2 === 0) bar(m, "lakeSteel", at(p, -0.01), at(p, 0.27), 0.024, 0.024, 4);
      const aft = [...top.filter((p) => p[0] < 2.4 && p[2] > 0), on(5), on(8), on(11), on(13.6), on(16.2)];
      bar(m, "lakeSteel", [top[0]![0], top[0]![1] + 0.22, 0], at(aft[0]!, 0.22), 0.028, 0.028, 4);
      for (let i = 0; i + 1 < aft.length; i++) bar(m, "lakeSteel", at(aft[i]!, 0.22), at(aft[i + 1]!, 0.22), 0.028, 0.028, 4);
      for (const [i, p] of aft.entries()) if (i !== 1 && i !== 2) bar(m, "lakeSteel", at(p, -0.01), at(p, 0.22), 0.024, 0.024, 4);
    });
  });
  m.scope("benches", () => {
    // slatted benches on steel feet, facing tables, as on the operator's photographs
    const bench = (x: number, z: number, w: number, face: number): void => {
      const y = lerp(FOOT_Y, x) + 0.14;
      box(m, "benchWood", x - 0.22, x + 0.22, y + 0.42, y + 0.48, z - w / 2, z + w / 2);
      for (const h of [0.6, 0.76]) box(m, "benchWood", x - face * 0.27 - 0.02, x - face * 0.27 + 0.02, y + h, y + h + 0.12, z - w / 2, z + w / 2);
      for (const u of [-0.36, 0.36]) box(m, "lakeSteel", x - 0.05, x + 0.05, y - 0.03, y + 0.42, z + u * w - 0.03, z + u * w + 0.03);
    };
    const table = (x: number, z: number, w: number): void => {
      const y = lerp(FOOT_Y, x) + 0.14;
      box(m, "shadeWhite", x - 0.33, x + 0.33, y + 0.7, y + 0.75, z - w / 2, z + w / 2);
      box(m, "lakeSteel", x - 0.05, x + 0.05, y - 0.03, y + 0.7, z - 0.05, z + 0.05);
    };
    both((s) => {
      for (const x of [4, 6.3, 8.6, 12.4, 14.8]) {
        bench(x - 0.75, s * 2, 1.7, 1);
        table(x, s * 2, 1.5);
        bench(x + 0.75, s * 2, 1.7, -1);
      }
      bench(24.2, s * 1.4, 1.9, 1);
      bench(25.6, s * 1.2, 1.7, 1);
      bench(22.6, s * 3, 0.9, 1);
    });
  });
  m.scope("ensign", () => {
    bar(m, "lakeSteel", [2.45, 3.9, 0], [1.3, 6.15, 0], 0.035, 0.03, 5);
    ["flagBlack", "lampRed", "flagGold"].forEach((mat, i) => {
      const at = (u: number, v: number): Vec3 => [1.36 + v * 0.51 + u * 0.86, 6.0 - v - u * 0.5, Math.sin(u * 5) * 0.07];
      const [v0, v1] = [i * 0.22, (i + 1) * 0.22];
      for (const [a, b] of [[0, 0.4], [0.4, 0.8], [0.8, 1.2]] as const)
        solid(m, mat, [-0.01, 0.01].map((d) => [at(a, v0), at(b, v0), at(b, v1), at(a, v1)].map((p): Vec3 => [p[0], p[1], p[2] + d])));
    });
  });
}

// --- the wheelhouse and its roof --------------------------------------------------------------

/** The wheelhouse's plan at the glass's head: aft end, side pillar, the windscreen's corners. */
const BRIDGE: P2[] = [[18.3, 2.1], [20.7, 2.25], [21.95, 2.08], [22.42, 0.8]];
const RAKE = [0, 0.12, 0.42, 0.45];

function drawWheelhouse(m: MeshBuilder): void {
  const [low, glass0, glass1, high] = [3.8, 5.32, 6.3, 6.42];
  const at = (i: number, y: number, s: number): Vec3 => {
    const t = Math.min(1, Math.max(0, (glass1 - y) / (glass1 - glass0)));
    return [BRIDGE[i]![0] - RAKE[i]! * t, y, s * (BRIDGE[i]![1] - (i > 1 ? 0.03 * t : 0))];
  };
  m.scope("walls", () => skin(m, (k) => both((s) => {
    for (let i = 0; i < 4; i++) {
      const j = i + 1;
      // the last face runs across to the other side; each side draws half
      const q = (y: number): [Vec3, Vec3] => [at(i, y, s), j < 4 ? at(j, y, s) : [at(3, y, s)[0], y, 0]];
      const out: Vec3 = i === 0 ? [0, 0, s] : i === 1 ? [0.15, 0, s] : i === 2 ? [1, 0, s * 0.4] : [1, 0, 0];
      const [a, b] = [q(low), q(glass0)];
      k.poly("lakeWhite", [a[0], a[1], b[1], b[0]], out);
      const c = q(high);
      k.poly(i === 0 ? "lakeWhite" : "frameDark", [b[0], b[1], c[1], c[0]], out);
    }
    k.poly("lakeWhite", [[18.3, low, 0], [18.3, low, s * 2.1], [18.3, high, s * 2.1], [18.3, high, 0]], [-1, 0, 0]);
  })));
  m.scope("windscreen", () => skin(m, (k) => {
    const pane = (mat: string, a0: Vec3, b0: Vec3, a1: Vec3, b1: Vec3, u0: number, u1: number, v0: number, v1: number, out: Vec3): void => {
      const l = Math.hypot(...out);
      const p = (u: number, v: number): Vec3 => [0, 1, 2].map((c) => {
        const [lo, hi] = [a0[c]! + (b0[c]! - a0[c]!) * u, a1[c]! + (b1[c]! - a1[c]!) * u];
        return lo + (hi - lo) * v + (out[c]! / l) * 0.015;
      }) as Vec3;
      k.poly(mat, [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)], out);
    };
    both((s) => {
      for (const i of [1, 2]) {
        const out: Vec3 = i === 1 ? [0.14, 0, s] : [0.94, -0.35, s * 0.35];
        pane("bridgeGlass", at(i, glass0, s), at(i + 1, glass0, s), at(i, glass1, s), at(i + 1, glass1, s), 0.05, 0.95, 0.05, 0.97, out);
      }
      // the wheelhouse door's window and the window behind it
      const w = (x0: number, x1: number, mat: string, d: number, y0: number, y1: number): void =>
        k.poly(mat, [x0, x1, x1, x0].map((x, i): Vec3 => [x, i < 2 ? y0 : y1, s * (2.1 + ((x - 18.3) / 2.4) * 0.15 + d)]), [0, 0, s]);
      w(18.45, 19.42, "frameDark", 0.015, 5.2, 6.3);
      w(18.53, 19.34, "bridgeGlass", 0.03, 5.28, 6.22);
      w(19.55, 20.5, "frameDark", 0.015, 4.0, 6.3);
      w(19.64, 20.41, "bridgeGlass", 0.03, 5.0, 6.2);
    });
    pane("bridgeGlass", at(3, glass0, -1), at(3, glass0, 1), at(3, glass1, -1), at(3, glass1, 1), 0.03, 0.97, 0.05, 0.97, [0.94, -0.35, 0]);
    // the after windows, looking over the covered deck
    both((s) => {
      k.poly("frameDark", [[18.28, 5.2, s * 0.05], [18.28, 5.2, s * 1.9], [18.28, 6.0, s * 1.9], [18.28, 6.0, s * 0.05]], [-1, 0, 0]);
      k.poly("bridgeGlass", [[18.26, 5.28, s * 0.12], [18.26, 5.28, s * 1.82], [18.26, 5.92, s * 1.82], [18.26, 5.92, s * 0.12]], [-1, 0, 0]);
    });
  }));
  m.scope("wipers", () => {
    for (const z of [-1.4, -0.1, 1.4]) bar(m, "frameDark", [22.46 - Math.max(0, Math.abs(z) - 0.8) * 0.37, 6.3, z], [22.2 - Math.max(0, Math.abs(z) - 0.8) * 0.37, 5.75, z + 0.4], 0.018, 0.018, 3);
  });
  m.scope("screens", () => both((s) => {
    // the bulkhead from the wheelhouse to the ship's side: a big window, a wall below, the vent
    const [z0, z1] = [2.1, 3.74];
    box(m, "lakeWhite", 17.96, 18.04, 3.85, 5.5, s * (z0 + z1) / 2 - (z1 - z0) / 2, s * (z0 + z1) / 2 + (z1 - z0) / 2);
    box(m, "lakeWhite", 17.96, 18.04, 6.2, 6.44, s * (z0 + z1) / 2 - (z1 - z0) / 2, s * (z0 + z1) / 2 + (z1 - z0) / 2);
    box(m, "canopyGlass", 17.985, 18.015, 5.5, 6.2, s * (z0 + z1) / 2 - (z1 - z0) / 2 + 0.08, s * (z0 + z1) / 2 + (z1 - z0) / 2 - 0.05);
    for (const z of [2.12, 3.71]) box(m, "lakeWhite", 17.96, 18.04, 5.5, 6.2, s * z - 0.03, s * z + 0.03);
    box(m, "hornGrey", 18.03, 18.07, 4.9, 5.3, s * 3.45 - 0.17, s * 3.45 + 0.17);
  }));
  m.scope("bell", () => {
    bar(m, "hornGrey", [18.6, 6.45, -2.9], [18.6, 6.22, -2.9], 0.02, 0.02, 4);
    turned(m, "flagGold", 18.6, -2.9, [[5.98, 0.13], [6.06, 0.09], [6.2, 0.07], [6.24, 0.03]], 8);
  });
}

function drawRoof(m: MeshBuilder): void {
  const xs = [10.1, 12, 14.5, 17.1];
  const half: P2[] = [[10.1, 0], ...xs.map((x): P2 => [x, lerp(ROOF_SIDE, x)]), ...ENTRY_U.map((u): P2 => {
    const x = ROOF_ENTRY.x0 + (ROOF_ENTRY.x1 - ROOF_ENTRY.x0) * u;
    return [x, entry(ROOF_ENTRY, x)];
  })];
  const edge = lift(half, (x) => lerp(ROOF_Y, x));
  m.scope("roof", () => skin(m, (s) => {
    const upper = offset(edge, 0.03).map((p): Vec3 => [p[0], p[1] + 0.09, p[2]]);
    const top = offset(edge, -0.05).map((p): Vec3 => [p[0], p[1] + 0.2, p[2]]);
    // the crown: the fore part swells over the wheelhouse, the canopy aft is flat
    const crown = edge.map((p): Vec3 => {
      const w = Math.min(1, Math.max(0, (p[0] - 12) / 5));
      const x = p[0] > 19 ? 19 + (p[0] - 19) * 0.76 : Math.max(p[0], 10.45);
      return [x, p[1] + 0.24 + 0.1 * w , p[2] * 0.62];
    });
    const fwd = (p: Vec3): Vec3 => [p[0] > 19 ? (p[0] - 19) * 0.6 : p[0] < 10.3 ? -3 : 0, 0, Math.max(0.05, p[2])];
    s.strip("lakeWhite", edge, upper, fwd);
    s.strip("lakeWhite", upper, top, (p) => [fwd(p)[0], 1, fwd(p)[2]]);
    s.strip("lakeWhite", top, crown, () => [0, 1, 0]);
    s.across("lakeWhite", crown, 1);
    s.across("shadeWhite", edge, -1);
  }));
  m.scope("beams", () => {
    for (const x of [11.4, 12.9, 14.4, 15.9, 17.4]) {
      const y = lerp(ROOF_Y, x);
      box(m, "shadeWhite", x - 0.05, x + 0.05, y - 0.13, y + 0.02, -3.45, 3.45);
    }
  });
  m.scope("pillars", () => both((s) => {
    // the broad white pillar leaning aft as it goes down, rounded into the roof in front
    const z = 3.79;
    const foot = 4.68;
    const front: P2[] = [[17.88, foot], [18.38, 5.95], [18.55, 6.2], [18.85, 6.36], [19.3, 6.46]];
    const back: P2[] = [[16.4, foot], [16.95, 5.95], [17.06, 6.2], [17.13, 6.36], [17.17, 6.46]];
    skin(m, (k) => {
      const at = ([x, y]: P2, d: number): Vec3 => [x, y, s * (z + d)];
      for (let i = 0; i + 1 < front.length; i++) {
        const [a, b, c, d] = [back[i]!, front[i]!, front[i + 1]!, back[i + 1]!];
        for (const e of [-0.07, 0.06]) k.poly("lakeWhite", [a, b, c, d].map((p) => at(p, e)), [0, 0, e * s]);
        k.poly("lakeWhite", [at(b, -0.07), at(b, 0.06), at(c, 0.06), at(c, -0.07)], [1, -0.5, 0]);
        k.poly("lakeWhite", [at(a, -0.07), at(a, 0.06), at(d, 0.06), at(d, -0.07)], [-1, 0.3, 0]);
      }
    });
  }));
  m.scope("canopy sides", () => both((s) => {
    const zAt = (x: number): number => lerp([[11, 3.5], [16.5, 3.72]], x);
    const foot = (x: number): number => lerp(BULWARK_Y, x) + 0.02;
    const head = (x: number): number => lerp(ROOF_Y, x) + 0.01;
    for (const x of [11.3, 13.62, 15.62]) box(m, "frameDark", x - 0.07, x + 0.07, foot(x) - 0.3, head(x), s * zAt(x) - 0.05, s * zAt(x) + 0.05);
    box(m, "frameDark", 11.25, 16.98, 6.18, 6.27, s * 3.62 - 0.13, s * 3.62 + 0.13);
    const pane = (q: ReadonlyArray<P2>): void => solid(m, "canopyGlass", [-0.012, 0.012].map((d) => q.map(([x, y]): Vec3 => [x, y, s * (zAt(x) + d)])));
    pane([[11.37, foot(11.37)], [13.55, foot(13.55)], [13.55, 6.18], [11.37, 6.18]]);
    pane([[13.69, foot(13.69)], [15.55, foot(15.55)], [15.55, 6.18], [13.69, 6.18]]);
    pane([[15.69, foot(15.69)], [16.4, foot(16.4)], [17.02, 6.18], [15.69, 6.18]]);
  }));
}

function drawMast(m: MeshBuilder): void {
  m.scope("cowl", () => {
    const ring = (y: number, x0: number, x1: number, w: number): Vec3[] => [[x0, y, -w], [x1, y, -w], [x1, y, w], [x0, y, w]];
    const top: Vec3[] = [[16.4, 7.12, -1.3], [20, 7.12, -1.3], [20, 7.12, 1.3], [16.4, 7.12, 1.3]];
    solid(m, "lakeWhite", [ring(6.55, 13.2, 20.5, 1.6), top]);
  });
  m.scope("mast", () => {
    const ring = (y: number, x0: number, x1: number, w: number): Vec3[] => [[x0, y, -w], [x1 - 0.12, y, -w], [x1, y, 0], [x1 - 0.12, y, w], [x0, y, w]];
    solid(m, "lakeWhite", [ring(7.05, 17.3, 18.35, 0.2), ring(8.1, 17.15, 17.85, 0.16), ring(9.5, 16.98, 17.4, 0.12)]);
    turned(m, "lakeWhite", 17.2, 0, [[9.5, 0.3], [9.57, 0.36], [9.61, 0.36]], 10);
    // the green ball of the lake's scheduled boats
    bar(m, "frameDark", [16.95, 9.6, 0], [16.95, TOP, 0], 0.025, 0.025, 5);
    ball(m, "signalGreen", 16.95, 10.03, 0, 0.31, 12);
    turned(m, "shadeWhite", 17.55, 0, [[8.72, 0.08], [8.95, 0.1], [9.05, 0.07]], 8);
    box(m, "lakeWhite", 17.3, 17.75, 8.66, 8.72, -0.1, 0.1);
  });
  m.scope("yard", () => {
    both((s) => {
      solid(m, "lakeWhite", [[0, 0.17, 0.09], [1.5, 0.09, 0.05]].map(([z, w, h]): Vec3[] => [[17.55 - w!, 8.12 - h!, s * z!], [17.55 + w!, 8.12 - h!, s * z!], [17.55 + w!, 8.12 + h!, s * z!], [17.55 - w!, 8.12 + h!, s * z!]]));
      turned(m, s > 0 ? "lampAmber" : "frameDark", 17.55, s * 0.95, [[8.18, 0.05], [8.34, 0.05]], 6);
    });
    // the exhaust pipe in its white casing behind the mast
    solid(m, "lakeWhite", [[6.6, 14.85, 15.35, 0.14], [8, 15.5, 15.72, 0.08]].map(([y, a, b, w]): Vec3[] => [[a!, y!, 0.3 - w!], [b!, y!, 0.3 - w!], [b!, y!, 0.3 + w!], [a!, y!, 0.3 + w!]]));
    bar(m, "hornGrey", [15.6, 7.95, 0.3], [15.63, 8.08, 0.3], 0.07, 0.08, 8);
  });
  m.emit("smoke", F([15.63, 8.1, 0.3]), 0.1);
  m.scope("radar", () => {
    box(m, "lakeWhite", 17.9, 19.0, 7.98, 8.06, -0.12, 0.12);
    turned(m, "lakeWhite", 18.75, 0, [[8.06, 0.2], [8.18, 0.2], [8.2, 0.4], [8.36, 0.42], [8.46, 0.34]], 12);
    // a camera dome on its own stalk before the mast
    turned(m, "lakeWhite", 19.6, 0, [[7.1, 0.06], [7.45, 0.06], [7.46, 0.22], [7.6, 0.26], [7.78, 0.22], [7.86, 0.09]], 10);
    for (const [x, z, r] of [[21.45, -1.0, 0.26], [21.5, -0.4, 0.17]] as const) {
      turned(m, "lakeWhite", x, z, [[6.62, r * 0.8], [6.95, r * 0.9], [6.97 + r * 0.5, r], [6.97 + r, r * 0.8], [6.97 + r * 1.35, r * 0.25]], 10);
    }
  });
  m.scope("horns", () => {
    for (const z of [0.72, 0.08]) {
      bar(m, "hornGrey", [21.1, 6.98, z], [21.45, 6.98, z], 0.06, 0.08, 8);
      bar(m, "hornGrey", [21.45, 6.98, z], [21.75, 6.98, z], 0.08, 0.23, 10);
      bar(m, "lakeSteel", [21.75, 6.98, z], [21.78, 6.98, z], 0.23, 0.23, 10);
      box(m, "lakeSteel", 21.25, 21.35, 6.65, 6.94, z - 0.05, z + 0.05);
    }
    bar(m, "lakeSteel", [21.2, 6.68, 1.0], [21.2, 7.52, 1.0], 0.04, 0.03, 6);
    turned(m, "lakeSteel", 21.2, 1.0, [[7.52, 0.2], [7.58, 0.27], [7.66, 0.24]], 10);
    box(m, "lakeSteel", 21.4, 21.7, 6.65, 6.85, 1.3, 1.55);
  });
  m.scope("aerials", () => {
    bar(m, "lakeSteel", [22.3, 6.65, 2.1], [21.7, 7.95, 1.85], 0.018, 0.012, 3);
    bar(m, "lakeSteel", [21, 6.7, -2.2], [20.5, 8, -2.05], 0.018, 0.012, 3);
    bar(m, "hornGrey", [17, 9.45, 0], [13.6, 6.6, 0], 0.014, 0.014, 3);
  });
  m.scope("side lamps", () => both((s) => {
    // the coloured side lamps on their brackets below the bulwark's foot
    box(m, "frameDark", 14.5, 14.85, 3.78, 3.86, s * 3.88 - 0.12, s * 3.88 + 0.12);
    box(m, s < 0 ? "lampRed" : "signalGreen", 14.58, 14.8, 3.86, 4.1, s * 3.92 - 0.07, s * 3.92 + 0.07);
  }));
}

export function passengerFerry(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("hull", () => drawHull(m));
  m.scope("main deck", () => drawMainDeck(m));
  m.scope("upper deck", () => drawUpperDeck(m));
  m.scope("wheelhouse", () => drawWheelhouse(m));
  m.scope("canopy", () => drawRoof(m));
  m.scope("mast and fittings", () => drawMast(m));
  const at = (z: number): Vec3 => { const p = F([-0.1, 0, z]); return [p[0], p[1], p[2]].map((v) => Math.round(v * 1000) / 1000) as Vec3; };
  m.rig = { ...(m.rig ?? {}), water: measureWaterRig(m.positions(), DEPTH * SCALE, "z", [-1.55, 1.55].map((z) => ({ kind: "screw" as const, at: at(z), width: 1.2 }))) };
  return m;
}

// --- the distant ferry -------------------------------------------------------------------------

/** The far model: the hull's lines at a few stations, the glass band, the bulwark, the pillared roof and the mast. */
export function passengerFerryLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  const face = (mat: string, pts: readonly Vec3[], out: Vec3): void => lodPolygon(m, mat, pts.map(F), turn(out));
  /** Bands between half lines [(x, z)...] at heights, both sides, the foremost point on the centreline. */
  const stack = (rows: ReadonlyArray<readonly [number, readonly P2[]]>, mats: readonly string[], top: string): void => {
    for (let r = 0; r + 1 < rows.length; r++) {
      const [[y0, a], [y1, b]] = [rows[r]!, rows[r + 1]!];
      both((s) => {
        for (let i = 0; i + 1 < a.length; i++) {
          const q: Vec3[] = [[a[i]![0], y0, s * a[i]![1]], [a[i + 1]![0], y0, s * a[i + 1]![1]], [b[i + 1]![0], y1, s * b[i + 1]![1]], [b[i]![0], y1, s * b[i]![1]]];
          const o: Vec3 = [a[i]![1] - a[i + 1]![1], 0, s * (a[i + 1]![0] - a[i]![0])];
          // a raked bow's strip is not flat: two triangles
          if (i + 2 < a.length) face(mats[r]!, q, o);
          else for (const t of [[0, 1, 2], [0, 2, 3]]) face(mats[r]!, t.map((k) => q[k]!), o);
        }
      });
      face(mats[r]!, [[a[0]![0], y0, -a[0]![1]], [a[0]![0], y0, a[0]![1]], [b[0]![0], y1, b[0]![1]], [b[0]![0], y1, -b[0]![1]]], [-1, 0, 0]);
    }
    const [y, l] = rows[rows.length - 1]!;
    face(top, [...l.map(([x, z]): Vec3 => [x, y, z]), ...l.slice(0, -1).reverse().map(([x, z]): Vec3 => [x, y, -z])], [0, 1, 0]);
  };
  m.scope("hull", () => stack([[-DEPTH, [[0, 3], [20, 3], [27, 0]]], [0.05, [[0, 3.7], [20, 3.4], [29.1, 0]]], [2.08, [[0, 3.75], [21.5, 3.75], [32, 0]]]], ["bottomDark", "lakeWhite"], "deckGreen"));
  m.scope("saloon", () => {
    const l: P2[] = [[2.1, 3.55], [22, 3.6], [26.4, 1.4]];
    both((s) => {
      face(LOD_GLASS, [[l[0]![0], 2.08, s * 3.55], [22, 2.08, s * 3.6], [22, 3.6, s * 3.6], [l[0]![0], 3.6, s * 3.55]], [0, 0, s]);
      face(LOD_GLASS, [[22, 2.08, s * 3.6], [26.4, 2.08, s * 1.4], [26.4, 3.6, s * 1.4], [22, 3.6, s * 3.6]], [1, 0, s]);
    });
    face(LOD_GLASS, [[26.4, 2.08, -1.4], [26.4, 2.08, 1.4], [26.4, 3.6, 1.4], [26.4, 3.6, -1.4]], [1, 0, 0]);
    face("lakeWhite", [[2.1, 2.08, -3.55], [2.1, 2.08, 3.55], [2.1, 3.6, 3.55], [2.1, 3.6, -3.55]], [-1, 0, 0]);
  });
  m.scope("upper deck", () => {
    const l = (tip: number, w: number): P2[] => [[1.8, w], [22, w], [26.3, w * 0.72], [tip, 0]];
    stack([[3.6, l(28, 3.85)], [4.68, l(27.6, 3.78)]], ["lakeWhite"], "deckGreen");
    face("shadeWhite", [...l(28, 3.85).map(([x, z]): Vec3 => [x, 3.6, z]), ...l(28, 3.85).slice(0, -1).reverse().map(([x, z]): Vec3 => [x, 3.6, -z])], [0, -1, 0]);
  });
  m.scope("wheelhouse", () => both((s) => {
    face(LOD_GLASS, [[18.3, 4.68, s * 2.2], [21.6, 4.68, s * 2.2], [22, 6.35, s * 2.2], [18.3, 6.35, s * 2.2]], [0, 0, s]);
    face(LOD_GLASS, [[11.3, 4.68, s * 3.6], [16.4, 4.68, s * 3.68], [17.1, 6.35, s * 3.68], [11.3, 6.35, s * 3.6]], [0, 0, s]);
    face("lakeWhite", [[16.4, 4.68, s * 3.7], [17.9, 4.68, s * 3.7], [18.6, 6.35, s * 3.7], [17.1, 6.35, s * 3.7]], [0, 0, s]);
  }));
  face(LOD_GLASS, [[21.6, 4.68, -2.2], [21.6, 4.68, 2.2], [22, 6.35, 2.2], [22, 6.35, -2.2]], [1, 0, 0]);
  m.scope("roof", () => {
    const l: P2[] = [[10.1, 3.7], [21, 3.8], [24.6, 0]];
    stack([[6.35, l], [6.7, l]], ["lakeWhite"], "lakeWhite");
    face("shadeWhite", [...l.map(([x, z]): Vec3 => [x, 6.35, z]), ...l.slice(0, -1).reverse().map(([x, z]): Vec3 => [x, 6.35, -z])], [0, -1, 0]);
  });
  m.scope("mast", () => {
    const p = [[17.1, -0.25], [18.2, 0], [17.1, 0.25]] as const;
    for (let i = 0; i < 3; i++) {
      const [a, b] = [p[i]!, p[(i + 1) % 3]!];
      face(i < 3 ? "lakeWhite" : "", [[a[0], 6.7, a[1]], [b[0], 6.7, b[1]], [17, TOP, 0]], [(a[0] + b[0]) / 2 - 17.4, 0, (a[1] + b[1]) / 2]);
    }
  });
  return m;
}
