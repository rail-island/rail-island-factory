// The Kometa sea-going hydrofoil (proc-vehicle-hydrofoil-ferry), drawn from the
// photographs in assets/hydrofoil-ferry/: the paint is the red, white and blue
// boat of foil-ferry.png, the shape is measured in the other seven.
//
// The class is about 35 m long. The model keeps the 34.5 m, the axes (bow +X,
// foils on y = 0) and the draftFrac of the model it replaces, so the scales are:
//   foil-ferry.png (side, foilborne, 0.9 degrees bow up)     13.2 px per model metre
//   Aegean Prince starboard side (level, telephoto)          33.0 px
//   Kometa-17 (level, from abeam of the wheelhouse)          31.9 px midships
// Along the boat (x, mean of the side views): seven saloon windows from 5.5 to
// -0.6 every 1.02 m, 0.55 x 0.65 m; a porthole at -2.7, two at -7.4 and -8.4;
// three windows from -9.85 to -11.85; the door at 8.1; the glass of the bow
// saloon from 9.9 to its round front at 15; the wheelhouse 6.2 - 10.5, its roof
// 6.8 - 9.6; the mast's foot at 4.4; engine casing -2.6 to -7.4, then the fin to
// -17. Heights over the keel midships: paint edge 1.0, deck 2.4, roof edge 4.0,
// wheelhouse roof 5.4, mast top 8.6 (here 7.6, see below).
//
// Two things are shortened to keep the model's 0.28 draftFrac and its size near
// the old one (test/referenceModels.test.ts): the mast's top (9.45 m over the
// foils, the real one about 10.5) and the span over the landing platforms
// (8.5 m, the real one 11, read off the photographs). Lettering (a sales notice) is left out.

import { LOD_GLASS, LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { lodStack } from "./lodAir.ts";
import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { measureWaterRig } from "./waterRig.ts";

type Table = ReadonlyArray<readonly [number, number]>;

const PALETTE: Record<string, MaterialSpec> = {
  hullRed: { color: "#a3202a", roughness: 0.5 },
  roofRed: { color: "#e2402f", roughness: 0.5 },
  hullWhite: { color: "#f1f2ef", roughness: 0.55 },
  bottomBlue: { color: "#1f58ad", roughness: 0.5 },
  foilBlue: { color: "#2f6fc4", metallic: 0.2, roughness: 0.45 },
  deckGrey: { color: "#a9aeac" },
  saloonGlass: { color: "#2b3842", metallic: 0.2, roughness: 0.15, glass: true },
  darkTrim: { color: "#22262a", roughness: 0.8 },
  railSteel: { color: "#d5d8d8", metallic: 0.2, roughness: 0.5 },
  raftWhite: { color: "#dfe7ea", roughness: 0.6 },
  bronze: { color: "#a5834a", metallic: 0.5, roughness: 0.4 },
};

const TOP = 9.45;
export const KOMETA_DRAFT_FRAC = 0.28;
/** The waterline afloat. */
const WATER = TOP * KOMETA_DRAFT_FRAC;

function at(t: Table, x: number): number {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [x1, y1] = t[i]!;
    if (x <= x1) {
      const [x0, y0] = t[i - 1]!;
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return t[t.length - 1]![1];
}

// --- triangles ------------------------------------------------------------------------

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mid = (pts: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k]!, 0) / pts.length) as Vec3;

/** Triangles gathered per paint, each facing `out`, drawn as one `facets` per paint and main direction. */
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
    if (!this.sets.has(key)) this.sets.set(key, { mat, hint, pts: [] });
    this.sets.get(key)!.pts.push(a, b, c);
  }
  poly(mat: string, pts: readonly Vec3[], out: Vec3): void {
    for (let i = 1; i + 1 < pts.length; i++) this.add(mat, pts[0]!, pts[i]!, pts[i + 1]!, out);
  }
  draw(m: MeshBuilder): void {
    for (const s of this.sets.values()) m.facets(s.mat, s.pts, s.hint);
  }
}

/** A closed solid through convex rings of equal length: band i in `mats[i]` (or the last), both ends capped. */
function solid(m: MeshBuilder, mats: string | readonly string[], rings: ReadonlyArray<readonly Vec3[]>, caps?: readonly [string | null, string | null]): void {
  const s = new Skin();
  const mat = (i: number): string => (typeof mats === "string" ? mats : mats[Math.min(i, mats.length - 1)]!);
  for (let i = 0; i + 1 < rings.length; i++) {
    const [a, b] = [rings[i]!, rings[i + 1]!];
    const c = mid([...a, ...b]);
    for (let k = 0; k < a.length; k++) {
      const j = (k + 1) % a.length;
      s.poly(mat(i), [a[k]!, a[j]!, b[j]!, b[k]!], sub(mid([a[k]!, a[j]!, b[j]!, b[k]!]), c));
    }
  }
  const c0 = caps ? caps[0] : mat(0), c1 = caps ? caps[1] : mat(rings.length);
  const last = rings.length - 1;
  if (c0) s.poly(c0, rings[0]!, sub(mid(rings[0]!), mid(rings[1]!)));
  if (c1) s.poly(c1, rings[last]!, sub(mid(rings[last]!), mid(rings[last - 1]!)));
  s.draw(m);
}

/** A round bar from a to b, tapering from radius r0 to r1. */
function bar(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r0: number, r1 = r0, n = 5): void {
  const t = unit(sub(b, a));
  const u = unit(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(t, u);
  const ring = (p: Vec3, r: number): Vec3[] =>
    Array.from({ length: n }, (_, i) => {
      const w = (i / n) * 2 * Math.PI;
      return add(add(p, u, Math.cos(w) * r), v, Math.sin(w) * r);
    });
  solid(m, mat, [ring(a, r0), ring(b, r1)]);
}

/** A streamlined section in plan at height y about (x, z): chord c along x, thickness t across. */
const foilPlan = (x: number, y: number, z: number, c: number, t: number): Vec3[] =>
  ([[0.5, 0], [0.22, 0.5], [-0.25, 0.42], [-0.5, 0], [-0.25, -0.42], [0.22, -0.5]] as const).map(([u, v]) => [x + u * c, y, z + v * t]);

// --- the hull -------------------------------------------------------------------------

const KEEL: Table = [[-17.25, 3.75], [-16.2, 3.35], [-15, 3.0], [-13, 2.6], [-8, 2.2], [-3, 2.02], [3, 1.92], [8, 1.9], [10, 2.02], [12.2, 2.38], [14.3, 2.97], [15.5, 3.56], [16.6, 4.3], [17.25, 4.95]];
/** The crease: the red paint's upper edge, on the platform's level aft and sweeping up to the stem in an arch. */
const CREASE: Table = [[8, 4.3], [10, 4.3], [12, 4.34], [13.3, 4.42], [14.3, 4.55], [15.2, 4.71], [16, 4.87], [16.7, 5.02], [17.25, 5.12]];
/** The gunwale: the deck's edge over the crease, the strip between them white. */
const GUNWALE: Table = [[8, 4.3], [9, 4.45], [10, 4.62], [12, 4.9], [14, 5.06], [16, 5.18], [17.25, 5.24]];
const DECK_HALF: Table = [[-17.25, 2.0], [-16.6, 2.35], [-15.5, 2.6], [-13, 2.74], [-10, 2.8], [8, 2.8], [10, 2.72], [12, 2.52], [13.3, 2.28], [14.3, 2.01], [15.2, 1.65], [16, 1.22], [16.7, 0.75], [17.25, 0.1]];
/** The top of the blue bottom paint: a hand over the waterline, rising aft as in foil-ferry.png. */
const BLUE: Table = [[-17.25, 3.75], [-14, 3.3], [-8, 3.0], [-3, WATER + 0.18], [17.25, WATER + 0.18]];

/** Half-breadth of the hull under the crease: a V with a hard chine midships, hollow in the bow. */
function hullHalf(x: number, y: number): number {
  const [k, c] = [at(KEEL, x), at(CREASE, x)];
  const f = Math.max(0, Math.min(1, (y - k) / (c - k)));
  const chine = f < 0.3 ? 0.05 + (0.83 * f) / 0.3 : 0.88 + (0.12 * (f - 0.3)) / 0.7;
  const flare = 0.03 + 0.97 * f ** 1.9;
  const b = Math.max(0, Math.min(1, (x - 4) / 10));
  const bow = b * b * (3 - 2 * b);
  return creaseHalf(x) * (chine * (1 - bow) + flare * bow);
}
const creaseHalf = (x: number): number => at(DECK_HALF, x) - 0.2 * (at(GUNWALE, x) - at(CREASE, x));

function hull(m: MeshBuilder): void {
  const xs = [-17.25, -16.6, -15.5, -14, -13, -10, -8, -3, 1, 4, 6, 8, 9, 10, 11, 12, 12.7, 13.3, 14.3, 15.2, 16, 16.7, 17.25];
  const mats = ["bottomBlue", "bottomBlue", "bottomBlue", "hullRed", "hullRed", "hullRed", "hullRed", "hullWhite"];
  const sections = xs.map((x) => {
    const [k, c, g] = [at(KEEL, x), at(CREASE, x), at(GUNWALE, x)];
    const e = Math.max(k, Math.min(c, at(BLUE, x)));
    const ys = [k, k + (e - k) * 0.4, k + (e - k) * 0.75, e, e + (c - e) * 0.28, e + (c - e) * 0.54, e + (c - e) * 0.78, c];
    return { x, p: [...ys.map((y): [number, number] => [y, hullHalf(x, y)]), [g, at(DECK_HALF, x)] as [number, number]] };
  });
  const P = (i: number, j: number, s: number): Vec3 => [sections[i]!.x, sections[i]!.p[j]![0], s * sections[i]!.p[j]![1]];
  const top = mats.length;
  m.scope("shell", () => {
    const sk = new Skin();
    for (let i = 0; i + 1 < sections.length; i++) {
      for (const s of [1, -1]) for (let j = 0; j < top; j++) sk.poly(mats[j]!, [P(i, j, s), P(i + 1, j, s), P(i + 1, j + 1, s), P(i, j + 1, s)], j < 1 ? [0, -0.5, s] : [0, 0, s]);
      sk.poly(sections[i]!.x < 14 ? "bottomBlue" : "hullRed", [P(i, 0, -1), P(i + 1, 0, -1), P(i + 1, 0, 1), P(i, 0, 1)], [0, -1, 0]);
      sk.poly("deckGrey", [P(i, top, -1), P(i + 1, top, -1), P(i + 1, top, 1), P(i, top, 1)], [0, 1, 0]);
    }
    for (const [i, d] of [[0, -1], [sections.length - 1, 1]] as const) {
      for (let j = 0; j < top; j++) sk.poly(mats[j]!, [P(i, j, -1), P(i, j, 1), P(i, j + 1, 1), P(i, j + 1, -1)], [d, 0, 0]);
    }
    sk.draw(m);
  });
  // the rubbing strake along the deck's edge, from the landing platform to the stern
  m.scope("strake", () => {
    for (const s of [1, -1]) {
      const run = [-17.2, -16.6, -15.5, -13, -10, 5.4];
      solid(m, "hullWhite", run.map((x): Vec3[] => {
        const z = at(DECK_HALF, x);
        return [[x, 4.2, s * (z - 0.1)], [x, 4.23, s * (z + 0.09)], [x, 4.33, s * (z + 0.09)], [x, 4.36, s * (z - 0.1)]];
      }));
    }
  });
}

// --- the cabin -----------------------------------------------------------------------

/** The wall's half-breadth by height: upright to the sills, leaning in over them to the roof's edge. */
const WALL: Table = [[4.58, 1], [5.42, 0.955], [5.78, 0.875], [5.95, 0.81]];
const EDGE = 5.95;
/** The cabin's outline on the deck from the after bulkhead round to the middle of the bow; `lean` sweeps the front back. */
const OUTLINE: ReadonlyArray<{ x: number; z: number; lean: number; pane?: boolean }> = [
  { x: -15.4, z: 2.36, lean: 0 }, { x: -13, z: 2.56, lean: 0 }, { x: -10, z: 2.62, lean: 0 }, { x: -4, z: 2.64, lean: 0 }, { x: 2, z: 2.64, lean: 0 },
  { x: 7.4, z: 2.64, lean: 0 }, { x: 8.8, z: 2.61, lean: 0 }, { x: 9.9, z: 2.54, lean: 0, pane: true }, { x: 10.95, z: 2.42, lean: 0.03 },
  { x: 11.08, z: 2.4, lean: 0.04, pane: true }, { x: 12.1, z: 2.2, lean: 0.12 }, { x: 12.23, z: 2.17, lean: 0.14, pane: true }, { x: 13.2, z: 1.86, lean: 0.35 },
  { x: 13.34, z: 1.8, lean: 0.4, pane: true }, { x: 13.8, z: 1.57, lean: 0.58, pane: true }, { x: 14.2, z: 1.3, lean: 0.76 }, { x: 14.3, z: 1.22, lean: 0.8, pane: true },
  { x: 14.6, z: 0.92, lean: 0.92, pane: true }, { x: 14.8, z: 0.6, lean: 0.98 }, { x: 14.84, z: 0.5, lean: 0.99, pane: true }, { x: 14.92, z: 0, lean: 1 },
];
/** The roof's crown over its edge. */
const CROWN: Table = [[-15.4, 0.24], [10, 0.27], [12.2, 0.27]];

const wallHalf = (x: number): number => at(OUTLINE.map((o) => [o.x, o.z] as const), x);
const wallZ = (x: number, y: number): number => wallHalf(x) * at(WALL, y);
/** The roof's height at x (aft of RIDGE_END), z. */
const roofY = (x: number, z: number): number => {
  const f = Math.min(1, Math.abs(z) / (wallHalf(x) * 0.81));
  return EDGE + at(CROWN, x) * (1 - f * f);
};

/** How far the front's walls lean back at height y over the deck (`deck`), m. */
const leanBack = (o: { lean: number }, deck: number, y: number): number => (o.lean * 1.05 * (y - deck)) / (EDGE - deck);
const deckAt = (x: number): number => at(GUNWALE, x) - 0.04;
/** The foremost point of the roof's ridge: the brow's rays fan out from it. */
const RIDGE_END = 12.2;
/** The white brow's width between the roof's edge and the red paint, by the outline's `lean`; none aft of the bow saloon. */
const browWidth = (o: { x: number; lean: number }): number => 0.1 * Math.max(0, Math.min(1, (o.x - 9.9) / 2.4)) + 0.42 * o.lean;

/** Column `o` of the roof: a point a fraction f of the way out from the ridge to the edge. */
function roofPoint(o: { x: number; z: number; lean: number }, f: number): Vec3 {
  const ex = o.x - leanBack(o, deckAt(o.x), EDGE);
  const rx = Math.min(ex, RIDGE_END);
  return [rx + (ex - rx) * f, EDGE + at(CROWN, rx) * (1 - f * f), o.z * 0.81 * f];
}
const browFraction = (o: { x: number; z: number; lean: number }): number => {
  const [e, k] = [roofPoint(o, 1), roofPoint(o, 0)];
  return 1 - browWidth(o) / Math.hypot(e[0] - k[0], e[2] - k[2]);
};

/** The edge of the roof's red paint on the starboard side, from the wheelhouse's door round to the middle of the bow. */
export function roofPaintEdge(): Vec3[] {
  return OUTLINE.filter((o) => o.x >= 9.9).map((o) => roofPoint(o, browFraction(o)));
}

function cabin(m: MeshBuilder): void {
  const cols = OUTLINE.map((o) => {
    const deck = deckAt(o.x);
    const sill = Math.max(5.08, deck + 0.12);
    const ys = [deck, Math.max(deck, 4.58), sill, Math.max(sill + 0.02, 5.42), 5.78, EDGE];
    // at the front the walls lean back over a rounded brow
    const p = ys.map((y): Vec3 => [o.x - leanBack(o, deck, y), y, o.z * at(WALL, y)]);
    // the roof: its first row is the paint's edge
    const fp = browFraction(o);
    for (const f of [fp, fp * 0.7, fp * 0.35, 0]) p.push(roofPoint(o, f));
    return { ...o, p };
  });
  m.scope("shell", () => {
    const sk = new Skin();
    for (const s of [1, -1]) {
      const at3 = (i: number, j: number): Vec3 => { const q = cols[i]!.p[j]!; return [q[0], q[1], s * q[2]]; };
      for (let i = 0; i + 1 < cols.length; i++) {
        const c = cols[i]!;
        for (let j = 0; j < 9; j++) {
          const roof = j >= 5;
          const out: Vec3 = roof ? [0, 1, 0] : [Math.max(0.01, c.lean), 0, s];
          if (j === 4 && cols[i + 1]!.x === 9.9) {
            // the red band over the windows runs out along one slanting line
            sk.poly("roofRed", [at3(i, j), at3(i + 1, j + 1), at3(i, j + 1)], out);
            sk.poly("hullWhite", [at3(i, j), at3(i + 1, j), at3(i + 1, j + 1)], out);
            continue;
          }
          const mat = roof ? (j === 5 ? "hullWhite" : "roofRed") : j === 4 && c.x < 9.9 ? "roofRed" : c.pane && (j === 2 || j === 3) ? "saloonGlass" : "hullWhite";
          sk.poly(mat, [at3(i, j), at3(i + 1, j), at3(i + 1, j + 1), at3(i, j + 1)], out);
        }
      }
    }
    // the after bulkhead
    const half = cols[0]!.p;
    sk.poly("hullWhite", [...half.map((p): Vec3 => [p[0], p[1], p[2]]), ...[...half].reverse().map((p): Vec3 => [p[0], p[1], -p[2]])], [-1, 0, 0]);
    sk.draw(m);
  });

  /** An outline on the side wall, `off` metres proud of it. */
  const onWall = (s: number, pts: Table, off: number): Vec3[] => pts.map(([x, y]): Vec3 => [x, y, s * (wallZ(x, y) + off)]);
  const rounded = (x: number, y: number, w: number, h: number, r: number): Array<[number, number]> => {
    const [a, b, q] = [w / 2, h / 2, r * 0.3];
    return [[a - r, -b], [a - q, -b + q], [a, -b + r], [a, b - r], [a - q, b - q], [a - r, b], [r - a, b], [q - a, b - q], [-a, b - r], [-a, r - b], [q - a, q - b], [r - a, -b]].map(([u, v]) => [x + u!, y + v!]);
  };
  const disc = (x: number, y: number, r: number): Array<[number, number]> => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 5), y + r * Math.sin((i * Math.PI) / 5)]);
  m.scope("side windows", () => {
    const sk = new Skin();
    for (const s of [1, -1]) {
      const out: Vec3 = [0, 0, s];
      for (let i = 0; i < 7; i++) sk.poly("saloonGlass", onWall(s, rounded(5.5 - i * 1.02, 4.99, 0.58, 0.68, 0.15), 0.02), out);
      for (let i = 0; i < 3; i++) sk.poly("saloonGlass", onWall(s, rounded(-9.85 - i, 4.99, 0.56, 0.66, 0.15), 0.02), out);
      for (const x of [-2.7, -7.4, -8.4]) sk.poly("saloonGlass", onWall(s, disc(x, 5.0, 0.23), 0.02), out);
    }
    sk.draw(m);
  });
  m.scope("engine room louvre", () => {
    const sk = new Skin();
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
      const y = 4.72 + i * 0.13;
      sk.poly("darkTrim", onWall(s, [[-5.1, y], [-4.5, y], [-4.5, y + 0.07], [-5.1, y + 0.07]], 0.02), [0, 0, s]);
    }
    sk.draw(m);
  });
  // the boarding door: the open upper half dark, the closed gate with its two hoops under it
  m.scope("doors", () => {
    for (const s of [1, -1]) {
      const sk = new Skin();
      for (const [a, b] of [[4.98, 5.42], [5.42, 5.76]] as const) sk.poly("darkTrim", onWall(s, [[7.62, a], [8.55, a], [8.55, b], [7.62, b]], 0.014), [0, 0, s]);
      for (const x of [7.6, 8.08, 8.55]) sk.poly("railSteel", onWall(s, [[x - 0.02, 4.32], [x + 0.02, 4.32], [x + 0.02, 4.98], [x - 0.02, 4.98]], 0.018), [0, 0, s]);
      sk.draw(m);
      for (const x of [7.85, 8.32]) {
        const z = s * (wallZ(x, 5.1) + 0.05);
        bar(m, "railSteel", [x - 0.17, 5.17, z], [x + 0.17, 5.17, z], 0.025, 0.025, 4);
      }
    }
  });
  m.scope("after windows", () => {
    const sk = new Skin();
    const x = -15.42;
    const pane = (pts: Table) => { for (const s of [1, -1]) sk.poly("saloonGlass", pts.map(([z, y]): Vec3 => [x, y, s * z]), [-1, 0, 0]); };
    pane([[0.5, 5.12], [1.12, 5.12], [1.12, 5.78], [1.02, 5.86], [0.6, 5.93], [0.5, 5.85]]);
    pane([[1.25, 5.12], [2.08, 5.12], [2.03, 5.3], [1.85, 5.55], [1.6, 5.7], [1.25, 5.78]]);
    sk.poly("saloonGlass", [[x, 4.75, -0.33], [x, 4.75, 0.33], [x, 5.88, 0.33], [x, 5.88, -0.33]], [-1, 0, 0]);
    sk.draw(m);
  });
  // the roof runs out over the after deck as a thin arched awning with its two upswept drip horns
  m.scope("awning", () => {
    const sk = new Skin();
    const fs = [-1.04, -0.7, -0.35, 0, 0.35, 0.7, 1.04];
    const row = (x: number, dy: number): Vec3[] => fs.map((f) => [x, EDGE + 0.24 * (1 - f * f) + dy, f * 2.36 * 0.81]);
    const [a0, a1, b0, b1] = [row(-15.4, 0), row(-15.4, -0.08), row(-16.25, 0), row(-16.25, -0.08)];
    for (let i = 0; i + 1 < fs.length; i++) {
      sk.poly("roofRed", [a0[i]!, a0[i + 1]!, b0[i + 1]!, b0[i]!], [0, 1, 0]);
      sk.poly("hullWhite", [a1[i]!, a1[i + 1]!, b1[i + 1]!, b1[i]!], [0, -1, 0]);
      sk.poly("roofRed", [b0[i]!, b0[i + 1]!, b1[i + 1]!, b1[i]!], [-1, 0, 0]);
    }
    for (const [i, s] of [[0, -1], [fs.length - 1, 1]] as const) sk.poly("roofRed", [a0[i]!, b0[i]!, b1[i]!, a1[i]!], [0, 0, s]);
    sk.draw(m);
    for (const s of [1, -1]) solid(m, "roofRed", [[[-15.5, 5.86, s * 1.86], [-15.5, 5.93, s * 1.86], [-15.5, 5.9, s * 2.08]], [[-16.5, 6.03, s * 1.86], [-16.5, 6.1, s * 1.86], [-16.5, 6.14, s * 2.06]]]);
  });
  // the white bulwark round the after deck
  m.scope("after bulwark", () => {
    const xs = [-15.42, -16.1, -16.7, -17.02];
    const plan = (y: number, inset: number): Vec3[] => {
      const half = xs.map((x, i): [number, number] => [x + (i === 3 ? inset * 0.6 : 0), Math.min(2.35, at(DECK_HALF, x) - 0.1) - inset]);
      return [...half.map(([x, z]): Vec3 => [x, y, z]), ...[...half].reverse().map(([x, z]): Vec3 => [x, y, -z])];
    };
    solid(m, "hullWhite", [plan(4.28, 0), plan(4.75, 0.04), plan(4.92, 0.14)], [null, "deckGrey"]);
  });
}

// --- the wheelhouse and the roof ---------------------------------------------------------

function wheelhouse(m: MeshBuilder): void {
  // half plans from aft to the middle of the windscreen: foot, sill, head
  const foot: Table = [[5.7, 1.45], [8.7, 1.75], [10.2, 1.3], [10.95, 0]];
  const sill: Table = [[6.45, 1.35], [8.9, 1.42], [9.7, 0.86], [9.98, 0]];
  const head: Table = [[6.8, 1.14], [8.65, 1.2], [9.3, 0.74], [9.52, 0]];
  const ring = (t: Table, y: (x: number, z: number) => number): Vec3[] => [
    ...t.map(([x, z]): Vec3 => [x, y(x, z), z]),
    ...[...t].reverse().slice(1).map(([x, z]): Vec3 => [x, y(x, z), -z]),
  ];
  const R = [ring(foot, (x, z) => roofY(x, z) - 0.03), ring(sill, () => 6.66), ring(head, () => 7.22)];
  const n = R[0]!.length;
  m.scope("walls", () => {
    const sk = new Skin();
    const c: Vec3 = [8, 6.4, 0];
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const back = k === n - 1;
      const [f0, f1, s0, s1, h0, h1] = [R[0]![k]!, R[0]![j]!, R[1]![k]!, R[1]![j]!, R[2]![k]!, R[2]![j]!];
      const out = sub(mid([s0, s1]), c);
      sk.poly("roofRed", [f0, f1, s1, s0], out);
      if (back) {
        sk.poly("roofRed", [s0, s1, h1, h0], out);
        continue;
      }
      // panes in their frame: the side one split in three, the windscreen's facets whole
      const B = (u: number, v: number): Vec3 => add(add(s0, sub(s1, s0), u), sub(add(h0, sub(h1, h0), u), add(s0, sub(s1, s0), u)), v);
      const side = k === 0 || k === n - 2;
      const w = Math.hypot(...sub(s1, s0));
      const cuts = side ? [0.04, 0.28, 0.31, 0.65, 0.68, 0.96] : [0.07 / w, 1 - 0.07 / w];
      const frame = side ? "roofRed" : "hullWhite";
      const us = side && k !== 0 ? cuts.map((u) => 1 - u).reverse() : cuts;
      sk.poly(frame, [B(0, 0), B(1, 0), B(1, 0.1), B(0, 0.1)], out);
      sk.poly(frame, [B(0, 0.92), B(1, 0.92), B(1, 1), B(0, 1)], out);
      const all = [0, ...us, 1];
      for (let i = 0; i + 1 < all.length; i++) sk.poly(i % 2 ? "saloonGlass" : frame, [B(all[i]!, 0.1), B(all[i + 1]!, 0.1), B(all[i + 1]!, 0.92), B(all[i]!, 0.92)], out);
    }
    sk.draw(m);
  });
  m.scope("roof", () => {
    const brim: Table = [[6.7, 1.2], [8.7, 1.28], [9.5, 0.8], [9.76, 0]];
    const top: Table = [[6.95, 0.85], [8.5, 0.9], [9.1, 0.5], [9.25, 0]];
    solid(m, "roofRed", [ring(brim, () => 7.2), ring(brim, () => 7.28), ring(top, () => 7.4)]);
  });
  m.scope("radar", () => {
    bar(m, "raftWhite", [8.55, 7.38, 0], [8.55, 7.56, 0], 0.26, 0.17, 8);
    bar(m, "raftWhite", [8.55, 7.56, 0], [8.55, 7.68, 0], 0.17, 0.12, 8);
    block(m, "raftWhite", 8.47, 8.63, 7.68, 7.79, -0.85, 0.85);
  });
  m.scope("searchlight", () => {
    bar(m, "railSteel", [9.05, 7.36, 0.55], [9.05, 7.5, 0.55], 0.03, 0.03, 4);
    bar(m, "raftWhite", [8.93, 7.58, 0.55], [9.2, 7.58, 0.55], 0.09, 0.13, 8);
  });
  m.scope("whips", () => {
    for (const s of [1, -1]) bar(m, "railSteel", [7.05, 7.35, s * 0.7], [6.85, 8.45, s * 0.7], 0.028, 0.018, 4);
  });
  // the sidelights in their boxes
  m.scope("sidelight boxes", () => {
    for (const s of [1, -1]) solid(m, "darkTrim", [6.4, 6.62].map((y): Vec3[] => [[8.0, y, s * 1.35], [8.4, y, s * 1.35], [8.4, y, s * 1.68], [8.0, y, s * 1.68]]));
  });
}

function mast(m: MeshBuilder): void {
  // raked aft 22 degrees, a streamlined post tapering to its crosstree
  const at2 = (y: number): number => 4.45 - (y - 6.1) * 0.4;
  const sec = (y: number, c: number, t: number): Vec3[] => foilPlan(at2(y), y, 0, c, t);
  m.scope("post", () => solid(m, "hullWhite", [sec(6.12, 0.62, 0.34), sec(7.6, 0.42, 0.24), sec(9.38, 0.2, 0.14)]));
  m.scope("crosstree", () => {
    bar(m, "hullWhite", [at2(9.3), 9.3, -0.8], [at2(9.3), 9.3, 0.8], 0.035, 0.035, 4);
    block(m, "hullWhite", at2(9.4) - 0.3, at2(9.4) + 0.14, 9.36, TOP, -0.07, 0.07);
  });
  m.scope("lamps", () => {
    for (const [y, d] of [[8.55, 0.32], [7.95, 0.42]] as const) {
      const x = at2(y);
      block(m, "hullWhite", x, x + d, y, y + 0.05, -0.09, 0.09);
      bar(m, "darkTrim", [x + d - 0.09, y + 0.05, 0], [x + d - 0.09, y + 0.27, 0], 0.08, 0.08, 6);
    }
  });
  m.scope("horn", () => {
    const x = at2(7.45);
    bar(m, "hullWhite", [x, 7.45, 0], [x + 0.35, 7.45, 0], 0.05, 0.06, 6);
    bar(m, "raftWhite", [x + 0.35, 7.45, 0], [x + 0.7, 7.45, 0], 0.07, 0.2, 8);
  });
  m.scope("stays", () => {
    for (const s of [1, -1]) bar(m, "railSteel", [at2(9.0), 9.0, s * 0.05], [1.9, roofY(1.9, 1.5), s * 1.5], 0.014, 0.014, 3);
  });
}

/** What stands on the roof abaft the mast: the engine room's casing with its two uptakes, and the long fin. */
function casing(m: MeshBuilder): void {
  const box = (mat: string, x0: number, x1: number, w0: number, w1: number, y1: number, rake0 = 0.1, rake1 = 0.1, cap = mat): void => {
    const y0 = 5.98;
    solid(m, mat, [
      [[x0, y0, -w0], [x1, y0, -w0], [x1, y0, w0], [x0, y0, w0]],
      [[x0 + rake0, y1, -w1], [x1 - rake1, y1, -w1], [x1 - rake1, y1, w1], [x0 + rake0, y1, w1]],
    ], [null, cap]);
  };
  m.scope("intake", () => {
    box("roofRed", -4.0, -2.5, 1.05, 0.95, 6.62, 0.08, 0.3);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) block(m, "darkTrim", -3.7, -2.95, 6.3 + i * 0.09, 6.34 + i * 0.09, s > 0 ? 0.95 : -1.03, s > 0 ? 1.03 : -0.95);
    for (const s of [1, -1]) {
      bar(m, "roofRed", [-2.95, 6.6, s * 0.55], [-2.95, 6.82, s * 0.55], 0.24, 0.2, 8);
      bar(m, "darkTrim", [-2.95, 6.8, s * 0.55], [-2.95, 6.85, s * 0.55], 0.21, 0.21, 8);
    }
  });
  m.scope("rails", () => { for (const s of [1, -1]) bar(m, "roofRed", [-3.9, 6.56, s * 0.9], [-5.8, 6.56, s * 0.9], 0.035, 0.035, 4); });
  m.scope("uptake", () => {
    box("roofRed", -7.5, -5.65, 1.0, 0.8, 6.78, 0.2, 0.32);
    for (const s of [1, -1]) block(m, "darkTrim", -7.15, -6.1, 6.76, 6.86, s > 0 ? 0.2 : -0.75, s > 0 ? 0.75 : -0.2);
    // the dark mouth looking aft on each side of the fin's root
    for (const s of [1, -1]) block(m, "darkTrim", -7.52, -7.4, 6.22, 6.62, s > 0 ? 0.55 : -0.85, s > 0 ? 0.85 : -0.55);
  });
  m.scope("fin", () => {
    // broad where it leaves the casing, a blade at the raked tail
    solid(m, "roofRed", [
      [[-7.3, 5.98, -0.5], [-7.3, 5.98, 0.5], [-7.3, 6.72, 0.42], [-7.3, 6.72, -0.42]],
      [[-11.5, 5.98, -0.36], [-11.5, 5.98, 0.36], [-11.5, 6.8, 0.3], [-11.5, 6.8, -0.3]],
      [[-16.15, 6.02, -0.14], [-16.15, 6.02, 0.14], [-17.05, 6.9, 0.1], [-17.05, 6.9, -0.1]],
    ]);
    bar(m, "railSteel", [-15.0, 6.84, 0], [-15.85, 7.42, 0], 0.04, 0.03, 4);
    bar(m, "railSteel", [-15.85, 7.42, -0.4], [-15.85, 7.42, 0.4], 0.025, 0.025, 4);
  });
  // the low scoop ventilators in two rows a side
  m.scope("ventilators", () => {
    for (const s of [1, -1]) for (const [x, z] of [[12.1, 0.8], [11.2, 1.45], [2.6, 1.0], [1.5, 1.55], [0.4, 1.0], [-0.7, 1.55], [-9.2, 1.3], [-11.2, 1.3], [-13.2, 1.3]] as const) {
      const y = roofY(x, z);
      const zz = (d: number): number => s * (z + d);
      solid(m, "roofRed", [
        [[x - 0.32, y - 0.03, zz(-0.16)], [x - 0.32, y - 0.03, zz(0.16)], [x - 0.32, y + 0.1, zz(0.12)], [x - 0.32, y + 0.12, zz(-0.12)]],
        [[x + 0.32, y - 0.04, zz(-0.16)], [x + 0.32, y - 0.04, zz(0.16)], [x + 0.32, y + 0.0, zz(0.12)], [x + 0.32, y + 0.02, zz(-0.12)]],
      ]);
    }
  });
}

// --- the deck -------------------------------------------------------------------------

/** A liferaft in its barrel along x, on a cradle, two straps round it. */
function raft(m: MeshBuilder, x: number, z: number, floor: number): void {
  const y = floor + 0.52;
  const ring = (dx: number, r: number): Vec3[] => Array.from({ length: 10 }, (_, i) => [x + dx, y + r * Math.sin((i * Math.PI) / 5), z + r * Math.cos((i * Math.PI) / 5)]);
  solid(m, "raftWhite", [ring(-0.76, 0.2), ring(-0.66, 0.36), ring(0.66, 0.36), ring(0.76, 0.2)]);
  for (const d of [-0.3, 0.3]) solid(m, "darkTrim", [ring(d - 0.025, 0.375), ring(d + 0.025, 0.375)]);
  block(m, "railSteel", x - 0.5, x + 0.5, floor - 0.02, floor + 0.2, z - 0.2, z + 0.2);
}

/** A landing platform standing out from the deck's edge on braces, a tyre at its outer edge. */
function platform(m: MeshBuilder, s: number, plan: Table, braces: readonly number[], outer: number, tyre: number): void {
  solid(m, "hullWhite", [4.26, 4.4].map((y): Vec3[] => plan.map(([x, z]) => [x, y, s * z])), ["deckGrey", "deckGrey"]);
  for (const x of braces) {
    bar(m, "darkTrim", [x, 4.28, s * (outer - 0.3)], [x, 3.5, s * (hullHalf(x, 3.5) - 0.1)], 0.07, 0.07, 5);
    bar(m, "darkTrim", [x, 4.22, s * (outer - 0.12)], [x, 4.22, s * 2.6], 0.06, 0.06, 4);
  }
  const wheel = (z: number, r: number): Vec3[] => Array.from({ length: 10 }, (_, i) => [tyre + r * Math.cos((i * Math.PI) / 5), 4.02 + r * Math.sin((i * Math.PI) / 5), s * z]);
  solid(m, "darkTrim", [wheel(outer - 0.02, 0.3), wheel(outer + 0.07, 0.38), wheel(outer + 0.13, 0.36), wheel(outer + 0.16, 0.26)]);
}

function deckGear(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope("landing platform", () => platform(m, s, [[4.6, 2.6], [5.6, 3.75], [6.6, 4.09], [8.9, 4.09], [9.7, 3.6], [10.5, 2.5]], [6.4, 7.6, 8.9], 4.09, 7.75));
    m.scope("after platform", () => platform(m, s, [[-12.6, 2.6], [-13.3, 3.3], [-14.0, 3.62], [-15.4, 3.62], [-16.2, 3.1], [-16.5, 2.2]], [-14.0, -15.2], 3.62, -14.95));
    m.scope("liferafts", () => {
      raft(m, 9.15, s * 3.18, 4.4);
      raft(m, 6.55, s * 3.24, 4.4);
      raft(m, -14.25, s * 2.98, 4.4);
    });
    // the wedge that throws the spray clear of the forward raft
    m.scope("spray shield", () => solid(m, "hullWhite", [[[9.95, 4.38, s * 2.45], [10.35, 4.38, s * 2.45], [10.0, 4.38, s * 3.35]], [[9.95, 5.15, s * 2.38], [10.12, 5.05, s * 2.38], [9.98, 4.95, s * 3.2]]]));
    m.scope("bollards", () => {
      for (const [x, z] of [[15.75, 0.72], [-16.85, 2.02]] as const) {
        const y = at(GUNWALE, x);
        for (const d of [-0.12, 0.12]) bar(m, "darkTrim", [x + d, y - 0.02, s * z], [x + d, y + 0.24, s * z], 0.055, 0.055, 6);
        block(m, "darkTrim", x - 0.24, x + 0.24, y + 0.13, y + 0.18, s * z - 0.035, s * z + 0.035);
      }
    });
    // the pulpit: along the bow deck's edge, its after stay down to the saloon
    m.scope("bow rail", () => {
      const p = (x: number, h: number, inset = 0.12): Vec3 => [x, at(GUNWALE, x) + h, s * Math.max(0.02, at(DECK_HALF, x) - inset)];
      const r = (a: Vec3, b: Vec3, w = 0.03) => bar(m, "railSteel", a, b, w, w, 4);
      const feet = [14.6, 15.5, 16.4];
      for (const x of feet) r(p(x, -0.02), p(x, 1));
      for (let i = 0; i + 1 < feet.length; i++) for (const h of [1, 0.5]) r(p(feet[i]!, h), p(feet[i + 1]!, h));
      r(p(16.4, 1), p(16.95, -0.02));
      r(p(14.6, 1), p(13.0, 0.55, 0.06));
      r(p(13.0, 0.55, 0.06), p(12.4, -0.02, 0.06));
      if (s > 0) r([16.4, at(GUNWALE, 16.4) + 1, 0.62], [16.4, at(GUNWALE, 16.4) + 1, -0.62]);
    });
  }
  m.scope("windlass", () => {
    block(m, "deckGrey", 15.3, 15.75, 5.1, 5.27, -0.3, 0.3);
    bar(m, "railSteel", [15.52, 5.4, -0.36], [15.52, 5.4, 0.36], 0.13, 0.13, 8);
  });
  // the anchor drawn up under the stem
  m.scope("anchor", () => {
    bar(m, "darkTrim", [17.05, 5.0, 0], [16.8, 4.55, 0], 0.07, 0.05, 6);
    solid(m, "darkTrim", [[[16.74, 4.52, -0.26], [16.88, 4.52, -0.26], [16.84, 4.6, -0.28]], [[16.7, 4.45, 0], [16.92, 4.45, 0], [16.86, 4.58, 0]], [[16.74, 4.52, 0.26], [16.88, 4.52, 0.26], [16.84, 4.6, 0.28]]]);
  });
}

// --- foils and propulsion ----------------------------------------------------------------

/** A wing across the boat: stations [z, leading edge x, chord, underside y], thin flat-bottomed sections. */
function wing(m: MeshBuilder, st: ReadonlyArray<readonly [number, number, number, number]>, t: number): void {
  const all = [...st.map(([z, x, c, y]) => [-z, x, c, y] as const).reverse(), ...st.filter(([z]) => z > 0)];
  solid(m, "foilBlue", all.map(([z, x, c, y]): Vec3[] => [[x, y + t * 0.25, z], [x - c * 0.3, y + t, z], [x - c, y + t * 0.3, z], [x - c, y, z], [x - c * 0.1, y, z]]));
}

/** A strut from the hull down to its foil, streamlined, its chord narrowing downwards. */
const strut = (m: MeshBuilder, a: Vec3, b: Vec3, c0: number, c1: number, t = 0.16): void => solid(m, "foilBlue", [foilPlan(b[0], b[1], b[2], c1, t), foilPlan(a[0], a[1], a[2], c0, t * 1.25)]);

function foils(m: MeshBuilder): void {
  m.scope("bow foil", () => {
    // the main wing, swept at its tips, and the narrow upper plane ahead of it
    wing(m, [[0, 8.35, 1.15, 0], [3.4, 8.2, 1.05, 0], [4.25, 7.8, 0.55, 0.05]], 0.15);
    wing(m, [[0, 8.75, 0.5, 1.02], [1.8, 8.75, 0.5, 0.78], [3.45, 8.65, 0.4, 0.72]], 0.09);
    for (const s of [1, -1]) {
      strut(m, [8.0, 3.2, s * 2.3], [7.7, 0.1, s * 3.55], 1.45, 0.85);
      strut(m, [8.3, 2.7, s * 1.5], [7.85, 0.1, s * 1.85], 1.05, 0.75);
      for (const [y, z, w] of [[0.76, 3.28, 0.36], [0.8, 1.76, 0.36]] as const) block(m, "foilBlue", 7.95, 8.6, y - 0.03, y + 0.12, s * z - w / 4, s * z + w / 4);
    }
    strut(m, [8.4, 2.1, 0], [8.5, 1.05, 0], 0.55, 0.45, 0.12);
  });
  // the small stabilizing plane amidships on two raked legs
  m.scope("middle foil", () => {
    wing(m, [[0, -3.65, 0.75, 1.02], [2.7, -3.75, 0.7, 1.1]], 0.11);
    for (const s of [1, -1]) strut(m, [-3.0, 2.75, s * 2.05], [-4.05, 1.12, s * 2.45], 0.8, 0.6, 0.13);
  });
  m.scope("stern foil", () => {
    wing(m, [[0, -13.3, 1.05, 0], [3.1, -13.35, 1.0, 0], [4.0, -13.75, 0.5, 0.05]], 0.15);
    for (const s of [1, -1]) {
      strut(m, [-13.7, 3.5, s * 2.05], [-13.8, 0.1, s * 3.15], 1.3, 0.85);
      strut(m, [-13.7, 2.95, s * 0.95], [-13.8, 0.1, s * 1.0], 0.75, 0.65, 0.13);
    }
  });
  m.scope("propulsion", () => {
    for (const s of [1, -1]) {
      const z = s * 1.0;
      bar(m, "railSteel", [-6.4, 2.45, z], [-14.75, 0.78, z], 0.075, 0.075, 6);
      strut(m, [-9.8, 2.6, z], [-10.0, 1.66, z], 0.7, 0.55, 0.12);
      bar(m, "foilBlue", [-13.2, 1.09, z], [-14.45, 0.84, z], 0.14, 0.12, 8);
      const hub: Vec3 = [-14.7, 0.79, z];
      bar(m, "bronze", [-14.55, 0.82, z], [-14.95, 0.74, z], 0.13, 0.05, 6);
      for (let i = 0; i < 4; i++) {
        const w = (i * Math.PI) / 2 + 0.4;
        const dir: Vec3 = [0, Math.sin(w), Math.cos(w)];
        const across: Vec3 = [0.1, Math.cos(w) * 0.2, -Math.sin(w) * 0.2];
        const [a, b] = [add(hub, dir, 0.09), add(hub, dir, 0.5)];
        m.slab("bronze", [add(a, across, 0.4), add(b, across), add(add(hub, dir, 0.6), across, 0.2), add(b, across, -0.9), add(a, across, -0.4)], [0.03, 0, 0]);
      }
      // the balanced rudder behind each screw
      strut(m, [-15.6, 3.35, z], [-15.75, 0.4, z], 0.75, 0.6, 0.12);
    }
  });
}

export function hydrofoilFerry(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("hull", () => hull(m));
  m.scope("cabin", () => cabin(m));
  m.scope("wheelhouse", () => wheelhouse(m));
  m.scope("mast", () => mast(m));
  m.scope("engine casing", () => casing(m));
  m.scope("deck gear", () => deckGear(m));
  m.scope("foils", () => foils(m));
  const water = measureWaterRig(m.positions(), WATER, "x", []);
  const width = Math.round(water.halfBeam * 500) / 1000;
  m.rig = { ...(m.rig ?? {}), water: { ...water, churn: [{ kind: "screw", at: [...water.stern], width }] } };
  return m;
}

// --- the distant model ------------------------------------------------------------------

export function hydrofoilFerryLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  const ring = (pts: Table): Array<[number, number]> => [...pts.map(([x, z]): [number, number] => [x, z]), ...[...pts].reverse().filter(([, z]) => z > 0).map(([x, z]): [number, number] => [x, -z])];
  m.scope("hull", () => {
    // the bow ring climbs with the sheer, so the rings are drawn by hand
    const rows: Array<{ y: (x: number) => number; p: Table }> = [
      { y: (x) => (x < -10 ? 3.0 : 2.0), p: [[-14.5, 1.2], [6, 0.9], [11.5, 0]] },
      { y: (x) => (x < -10 ? 3.35 : WATER + 0.18), p: [[-15.6, 2.0], [7, 2.4], [13.8, 0]] },
      { y: (x) => (x > 12 ? 5.18 : 4.3), p: [[-17.25, 2.2], [9, 2.8], [17.25, 0]] },
    ];
    const R = rows.map((r) => ring(r.p).map(([x, z]): Vec3 => [x, r.y(x), z]));
    for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) {
      const [a, b] = [R[i]!, R[i + 1]!];
      const j = (k + 1) % 5;
      const q = [a[k]!, a[j]!, b[j]!, b[k]!];
      if (i || j) lodPolygon(m, i ? "hullRed" : "bottomBlue", q, sub(mid(q), [0, 3.4, 0]));
    }
    // the cabin covers the rest of the deck
    lodPolygon(m, "deckGrey", R[2]!.slice(1, 4), [0, 1, 0]);
  });
  m.scope("cabin", () => {
    const [d0, d1]: [Table, Table] = [[[-17.2, 2.18], [9, 2.6], [14.7, 0.75]], [[-15.6, 2.1], [8.7, 2.3], [13.7, 0.7]]];
    const foot = ring(d0).map(([x, z]): Vec3 => [x, x > 12 ? 4.9 : 4.28, z]);
    const brow = ring(d1).map(([x, z]): Vec3 => [x, 5.8, z]);
    for (let k = 0; k < 6; k++) {
      const q = [foot[k]!, foot[(k + 1) % 6]!, brow[(k + 1) % 6]!, brow[k]!];
      lodPolygon(m, "hullWhite", q, sub(mid(q), [0, 4.5, 0]));
    }
    lodStack(m, [[5.8, ring(d1)], [6.18, ring([[-15.6, 1.0], [8.7, 1.1], [12.6, 0.3]])]], ["roofRed"], "roofRed");
    // the windows as bands a few centimetres off the leaning walls: panel k of the wall, u along it, v up it
    const wall = (k: number, u0: number, u1: number, v0: number, v1: number): void => {
      for (const s of k === 2 ? [1] : [1, -1]) {
        const p = (u: number, v: number): Vec3 => {
          const q = add(add(foot[k]!, sub(foot[k + 1]!, foot[k]!), u), sub(add(brow[k]!, sub(brow[k + 1]!, brow[k]!), u), add(foot[k]!, sub(foot[k + 1]!, foot[k]!), u)), v);
          return k === 2 ? [q[0] + 0.05, q[1], q[2]] : [q[0] + (k === 1 ? 0.02 : 0), q[1], s * (q[2] + 0.05)];
        };
        lodPolygon(m, LOD_GLASS, [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)], [k === 2 ? 1 : 0.2, 0, k === 2 ? 0 : s]);
      }
    };
    wall(0, 0.64, 0.88, 0.28, 0.66);
    wall(1, 0.12, 0.93, 0.42, 0.9);
    wall(2, 0.08, 0.92, 0.35, 0.9);
  });
  m.scope("wheelhouse", () => {
    const at4 = (y: number, t: Table): Vec3[] => ring(t).map(([x, z]): Vec3 => [x, y, z]);
    const R = [at4(6.1, [[5.8, 1.5], [10.6, 1.3]]), at4(6.66, [[6.4, 1.38], [9.85, 1.1]]), at4(7.34, [[6.8, 1.2], [9.5, 0.95]])];
    // its back stands against the mast and the roof: one face down to the roof
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) {
      const q = [R[i]![k]!, R[i]![k + 1]!, R[i + 1]![k + 1]!, R[i + 1]![k]!];
      lodPolygon(m, i ? LOD_GLASS : "roofRed", q, sub(mid(q), [8, 6.4, 0]));
    }
    lodPolygon(m, "roofRed", [R[0]![0]!, R[0]![3]!, R[2]![3]!, R[2]![0]!], [-1, 0, 0]);
    lodPolygon(m, "roofRed", R[2]!, [0, 1, 0]);
  });
  m.scope("mast", () => { for (const s of [1, -1]) lodPolygon(m, "hullWhite", [[4.2, 6.1, s * 0.05], [4.7, 6.1, s * 0.05], [3.3, TOP, s * 0.05], [2.95, TOP, s * 0.05]], [0, 0, s]); });
  m.scope("fin", () => {
    const p: Table = [[-5.6, 6.1], [-6, 6.78], [-17.05, 6.9], [-16.15, 6.1]];
    for (const s of [1, -1]) lodPolygon(m, "roofRed", p.map(([x, y]): Vec3 => [x, y, s * 0.3]), [0, 0, s]);
  });
  m.scope("platforms", () => {
    for (const s of [1, -1]) {
      lodPolygon(m, "hullWhite", [[4.6, 4.42, s * 2.5], [7.8, 4.42, s * 4.25], [10.5, 4.42, s * 2.4]], [0, 1, 0]);
    }
  });
  m.scope("foils", () => {
    for (const [x0, x1, span, zs, top] of [[7.15, 8.35, 4.25, 3.45, 3.1], [-14.35, -13.3, 4.0, 3.05, 3.7]] as const) {
      lodPolygon(m, "foilBlue", [[x0, 0, -span], [x1, 0, -span], [x1, 0, span], [x0, 0, span]], [0, 1, 0]);
      for (const s of [1, -1]) for (const n of [1, -1]) {
        const z = (v: number): number => s * v + n * 0.06;
        // the outer face whole; the inner one, half hidden under the hull, comes to a point there
        const foot: Vec3[] = [[x0 + 0.1, 0.02, z(zs)], [x1 - 0.1, 0.02, z(zs)]];
        lodPolygon(m, "foilBlue", [...foot, ...(n === s ? [[x1, top, z(2.0)], [x0 - 0.2, top, z(2.0)]] as Vec3[] : [[x1 - 0.5, top, z(2.0)] as Vec3])], [0, 0, n]);
      }
    }
  });
  return m;
}
