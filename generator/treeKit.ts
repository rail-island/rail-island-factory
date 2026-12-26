// The tree kit every species is drawn with: a seeded layout of lofted wood and
// foliage (leaf clumps or needle sprays, hanging curtains, palm fronds), drawn at
// three levels of detail.
//
//   high    the full tree: every branch and twig, its foliage as leaf cards
//           (cardFoliage.ts) that a consumer draws with a picture of a twig
//   low     the trunk and limbs, each limb's clumps merged into one closed mass
//           the limb runs into, so nothing floats or ends in the air
//   coarse  one closed crown and a tetrahedral trunk
//
// A species supplies only its layout (where the wood runs and where the clumps
// sit) and a style (colours, side counts, how it wears its cards); docs/models/trees.md.
// No random global state or Node APIs.
import type { CardLook } from "./cardFoliage.ts";
import type { ParamSpec } from "./design.ts";
import { Geo, boxOf, fromIndexed, icosahedronGeo, type P3 } from "./treeGeo.ts";

/** The control every kit tree has: five numbered tree shapes, `1` to `5`. */
export const TREE_SEED: ParamSpec = {
  name: "seed", title: "Tree seed", default: "1", values: /* @__PURE__ */ ["1", "2", "3", "4", "5"].map((value) => ({ value, title: value })),
};

/** The levels of detail: the full tree is `high`. */
export type TreeDetail = "coarse" | "low" | "high";
export type Parts = {
  trunk: Geo[];
  foliage: Geo[];
  ribbons?: boolean;
};
type Box = ReturnType<typeof boxOf>;
export type Station = {
  at: P3;
  r: number;
};
/** Side counts at high and low detail. */
export type Sides = [high: number, low: number];
export type Limb = {
  stations: Station[];
  sides: Sides;
  phase?: number;
  // The low-detail mass (an index into `groups`) this limb runs into instead of its tip.
  mass?: number;
  // Leave the limb out at low detail (a leader through the crown carries the masses).
  skipLow?: boolean;
};
// A conifer's needle spray: the needles along a bough, `w` wide and `h` deep at each
// point, tapering to the last. Sprays of one `tier` merge into one cone at low detail.
export type Spray = {
  path: { at: P3; w: number; h: number }[];
  tone: number;
  tier: number;
};
export type Clump = {
  at: P3;
  r: number;
  // Horizontal direction away from the crown's axis (zero for a top clump), and a per-clump tone.
  out: P3;
  tone: number;
  // A flattened or stretched clump (a conifer's needle pad): per-axis scale, then a turn about Y.
  scale?: P3;
  yaw?: number;
};
// A palm frond: from `at` out along the horizontal `dir`, rising `rise` at its middle
// and dropping `droop` by its tip.
export type Frond = {
  at: P3;
  dir: P3;
  length: number;
  rise: number;
  droop: number;
  tone: number;
};
// A hanging curtain of leaves (willow): from `at`, falling `length`, drifting `reach` along `out`.
export type Strand = {
  at: P3;
  out: P3;
  length: number;
  reach: number;
  tone: number;
};
export type Layout = {
  stem: Station[];
  stemSides: Sides;
  limbs: Limb[];
  twigs: Station[][];
  clumps: Clump[];
  // The clumps each low-detail mass encloses.
  groups: number[][];
  strands?: Strand[];
  fronds?: Frond[];
  sprays?: Spray[];
  // Knobs in the bark's material (a palm's crown and coconuts), at high detail only.
  // A `tint` colours one apart from the bark (a coconut).
  knobs?: { at: P3; r: number; tint?: P3 }[];
};
export type Palette = [dark: P3, mid: P3, light: P3];
export interface BroadleafStyle {
  // Material colours (sRGB hex): vertex colours are multipliers of these.
  colors: { trunk: string; foliage: string };
  leaf: Palette;
  bark: [dark: P3, light: P3];
  // Thin dark dashes lying on the stem's faces (birch, aspen), up to `top`, each
  // reaching `length` across the faces beside its edge and `height` tall, at high detail.
  barkDashes?: { count: number; top: number; length: number; height: number; draw: typeof barkDashes };
  // Older bark at the foot of the stem: `tint` up to `from`, blending into the bark by `to`.
  barkFoot?: { tint: P3; from: number; to: number };
  // The height the shading measures from the ground (the tree's nominal top).
  top: number;
  roots?: { count: number; size: number };
  // How the full tree wears its leaf cards; absent for a tree without leaves.
  cards?: CardLook;
  // Sides of each low-detail mass (6: 24 faces, 5: 20 faces).
  massSides: number | ((group: number) => number);
  // Segments of a hanging curtain's low-detail ribbon; absent, the low level has none (a birch's short twig tips).
  strandSegments?: number;
  // Fruit hanging in the lower half of every clump of the full tree: small eight-faced solids
  // in the trunk material, coloured by their vertices.
  fruit?: { color: P3; count: number; r: number };
  // The oak's fixed coarse crown (scale and centre height before fitting); others derive it from low.
  coarseCrown?: { scale: P3; y: number };
  // The top low-detail cone peaks over the stem's own tip, so a leaning leader stays inside it.
  apexOnStem?: boolean;
  // The coarse crown: a 16-face dome (default), a square pyramid, or bare branches (dead tree).
  coarse?: "dome" | "cone" | "wood";
  // Limbs and twigs are drawn in the foliage material (a leafless tree).
  woodFoliage?: boolean;
  // Segments of a palm frond's low-detail ribbon.
  frondSegments?: number;
}
export interface BroadleafOptions {
  seed: number;
  height: number;
  width: number;
  spread: number;
  density: number;
}

export const add = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: P3): P3 => mul(a, 1 / Math.max(1e-9, Math.hypot(...a)));
export const mix = (a: P3, b: P3, t: number): P3 => add(mul(a, 1 - t), mul(b, t));
const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function random(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 0) / 4294967296;
  };
}
// A clump's half extents along the axes.
function padExtent(c: Clump, k: number): P3 {
  if (!c.scale)
    return [c.r * k, c.r * k, c.r * k];
  const a = c.yaw ?? 0, [sx, sy, sz] = c.scale;
  return [c.r * k * Math.hypot(sx * Math.cos(a), sz * Math.sin(a)), c.r * k * sy, c.r * k * Math.hypot(sx * Math.sin(a), sz * Math.cos(a))];
}
export const jitterOf = (rng: () => number) => (k: number) => (rng() - 0.5) * 2 * k;
export const bearing = (a: number): P3 => [Math.cos(a), 0, Math.sin(a)];
// A bowed branch from `start` to `end`, rising `bow` above the straight line at its middle.
export const bough = (start: P3, end: P3, r0: number, r1: number, bow: number, count = 3): Station[] =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return { at: add(mix(start, end, t), [0, bow * Math.sin(Math.PI * t), 0]), r: r0 + (r1 - r0) * t };
  });
// The limb (of `bearings`) nearest a clump's direction from `from`.
export const nearest = (at: P3, from: P3, bearings: number[]): number => {
  const a = Math.atan2(at[2] - from[2], at[0] - from[0]);
  let best = 0;
  for (let k = 1; k < bearings.length; k++)
    if (Math.cos(a - bearings[k]!) > Math.cos(a - bearings[best]!))
      best = k;
  return best;
};
export const leaning = (rng: () => number, amount: number) => {
  const a = rng() * Math.PI * 2, lean = amount * (0.6 + rng() * 0.4);
  return (t: number): P3 => mul(bearing(a), lean * t * t);
};

/** The point on a polyline of stations at height `y` (clamped to its ends). */
export function stationAt(stations: Station[], y: number): P3 {
  const i = stations.findIndex((s) => s.at[1] >= y);
  if (i < 0)
    return stations[stations.length - 1]!.at;
  if (i === 0)
    return stations[0]!.at;
  const a = stations[i - 1]!.at, b = stations[i]!.at;
  return mix(a, b, (y - a[1]) / (b[1] - a[1]));
}
// One continuous loft per limb: no visible end caps at bent branch elbows.
function limb(stations: Station[], sides: number, phase = 0): Geo {
  const points: P3[] = [], indices: number[] = [];
  stations.forEach(({ at, r }, i) => {
    const axis = unit(sub(stations[Math.min(i + 1, stations.length - 1)]!.at, stations[Math.max(0, i - 1)]!.at));
    const u = unit(cross([0, 0, 1], axis)), v = cross(axis, u);
    for (let k = 0; k < sides; k++) {
      const a = k * Math.PI * 2 / sides + phase;
      const radius = r * (1 + 0.1 * Math.sin(k * 2.3 + i * 0.65));
      const point = add(at, add(mul(u, radius * Math.cos(a)), mul(v, radius * Math.sin(a))));
      if (i === 0 && at[1] === 0)
        point[1] = 0;
      points.push(point);
    }
  });
  for (let i = 0; i < stations.length - 1; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k, b = i * sides + (k + 1) % sides, c = a + sides, d = b + sides;
      indices.push(a, b, c, b, d, c);
    }
  const top = (stations.length - 1) * sides;
  for (let k = 1; k < sides - 1; k++)
    indices.push(0, k + 1, k, top, top + k, top + k + 1);
  return fromIndexed(points, indices);
}
// Short dark lens-shaped dashes, each wrapped round one edge of the stem and lifted a
// hair off the bark so nothing is coplanar: two triangles, one on either face.
export function barkDashes(stem: Station[], sides: number, seed: number, count: number, d: { top: number; length: number; height: number }): Geo {
  const rng = random(seed * 613 + 7), pos: number[] = [], g = limb(stem, sides);
  for (let i = 0; i < count; i++) {
    // Even heights with a jitter and a golden-angle walk round the stem: scattered, never stacked.
    const y = 0.35 + (i + 0.2 + rng() * 0.6) / count * (d.top - 0.35), k = Math.floor(i * sides * 0.618 + rng()) % sides;
    const s = Math.max(0, stem.findIndex((st) => st.at[1] > y) - 1);
    // A point `u` across the loft's face k between stations s and s + 1, and the face's normal.
    const face = (f: number) => {
      const o = (s * sides + f % sides) * 6, at = (j: number): P3 => [g.x(o + j), g.y(o + j), g.z(o + j)];
      const a = at(0), b = at(1), c = at(2), e = at(4), t = clamp((y - a[1]) / (c[1] - a[1]));
      return { n: unit(cross(sub(b, a), sub(c, a))), on: (u: number) => mix(mix(a, c, t), mix(b, e, t), u), up: unit(sub(e, b)) };
    };
    const A = face(k), B = face(k + 1), ridge = mul(unit(add(A.n, B.n)), 0.022);
    const h = d.height * (0.7 + rng() * 0.6) / 2, edge = add(A.on(1), ridge);
    const T = add(edge, mul(A.up, h)), F = add(edge, mul(A.up, -h));
    const out = (p: P3, q: P3, w: P3, n: P3) => {
      const c = cross(sub(q, p), sub(w, p));
      pos.push(...p, ...(c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0 ? [...q, ...w] : [...w, ...q]));
    };
    out(add(A.on(1 - d.length * (0.6 + rng() * 0.4)), mul(A.n, 0.018)), F, T, A.n);
    out(add(B.on(d.length * (0.6 + rng() * 0.4)), mul(B.n, 0.018)), F, T, B.n);
  }
  return new Geo(pos);
}
// Closed crown mass for the low-detail model: a solid with two rings of `sides`
// corners, 4 * sides faces, rounded enough to read as foliage rather than a gem.
function leafVolume(rx: number, ry: number, rz: number, spin: number, sides = 6): Geo {
  const points: P3[] = [[0, ry, 0], [0, -ry * 0.8, 0]], indices: number[] = [];
  for (const [y, r, off] of [[0.5, 0.88, 0], [-0.3, 1, 0.5]] as const)
    for (let k = 0; k < sides; k++) {
      const a = (k + off) * Math.PI * 2 / sides + spin;
      points.push([Math.cos(a) * rx * r, y * ry, Math.sin(a) * rz * r]);
    }
  for (let k = 0; k < sides; k++) {
    const u = 2 + k, u1 = 2 + (k + 1) % sides, l = 2 + sides + k, l1 = 2 + sides + (k + 1) % sides;
    indices.push(0, u1, u, u, u1, l, u1, l1, l, 1, l, l1);
  }
  return fromIndexed(points, indices);
}
// Four faces from `from` to `to`: the coarse level's trunk and bare branches. A
// trunk's base triangle lies flat, so a leaning trunk still stands on the ground.
function tetraBranch(from: P3, to: P3, radius: number, flat = false): Geo {
  const axis = flat ? [0, 1, 0] as P3 : unit(sub(to, from)), u = unit(cross(Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], axis)), v = cross(axis, u);
  const ring = [0, 1, 2].map((k) => add(from, add(mul(u, radius * Math.cos(k * Math.PI * 2 / 3)), mul(v, radius * Math.sin(k * Math.PI * 2 / 3)))));
  return fromIndexed([...ring, to], [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3]);
}
// The far levels have no station near the foot, so a short dark foot would grey the whole
// trunk: there the tint weakens with how little of the trunk it covers.
function farBark(style: BroadleafStyle): BroadleafStyle {
  const f = style.barkFoot;
  return f ? { ...style, barkFoot: { tint: f.tint, from: Math.min(1, f.to / 5) - 1, to: Math.min(1, f.to / 5) } } : style;
}
// Two edge lines joined as a strip of triangles (low-detail curtains and fronds).
function ribbonOf(left: P3[], right: P3[]): Geo {
  const pos: number[] = [];
  for (let k = 0; k < left.length - 1; k++) {
    pos.push(...left[k]!, ...right[k]!, ...left[k + 1]!);
    if (k < left.length - 2)
      pos.push(...right[k]!, ...right[k + 1]!, ...left[k + 1]!);
  }
  return new Geo(pos);
}
const linear = (x: number) => x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
const rgbOf = (hex: string): P3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as P3;
// Per-corner colours. Foliage light comes from height, from the direction the
// leaves face (`facing`, the outward direction of their tuft) and from how far
// they stand out of the crown (`exposure`), with the face normal adding facets.
function shade(style: BroadleafStyle, g: Geo, foliage: boolean, tone: number, top: number, facing?: P3, exposure = 0): void {
  g.col = [];
  const base = rgbOf(foliage ? style.colors.foliage : style.colors.trunk);
  const [dark, mid, light] = style.leaf;
  for (let i = 0; i < g.count; i += 3) {
    const a: P3 = [g.x(i), g.y(i), g.z(i)], b: P3 = [g.x(i + 1), g.y(i + 1), g.z(i + 1)], c: P3 = [g.x(i + 2), g.y(i + 2), g.z(i + 2)];
    const n = unit(cross(sub(b, a), sub(c, a)));
    for (let k = 0; k < 3; k++) {
      const h = clamp(g.y(i + k) / top);
      let rgb: P3;
      if (foliage) {
        const up = facing ? 0.75 * facing[1] + 0.25 * n[1] : n[1];
        const lit = clamp(0.06 + 0.5 * h + 0.3 * up + 0.05 * n[0] + 0.16 * exposure + tone + 0.12 * clamp((h - 0.7) / 0.25));
        rgb = lit < 0.6 ? mix(dark, mid, lit / 0.6) : mix(mid, light, (lit - 0.6) / 0.4);
      } else
        rgb = mix(style.bark[0], style.bark[1], clamp(0.3 + 0.28 * h + 0.22 * n[0] + 0.1 * n[2] + 0.12 * n[1] + tone));
      if (!foliage && style.barkFoot) {
        const f = style.barkFoot;
        rgb = mix(mul(f.tint, 0.75 + 0.35 * clamp(0.5 + 0.4 * n[0])), rgb, clamp((g.y(i + k) - f.from) / (f.to - f.from)));
      }
      g.col.push(...rgb.map((v, j) => linear(v) / linear(base[j]!)));
    }
  }
}
function rawTree(detail: "high" | "low", o: BroadleafOptions, plan: Layout, style: BroadleafStyle): Parts {
  const high = detail === "high";
  const top = style.top;
  const sides = ([hi, lo]: Sides) => high ? hi : lo;
  const stations = (s: Station[]) => high ? s : [s[0]!, s[s.length - 1]!];
  const stemSides = sides(plan.stemSides);
  const trunk = [limb(high ? plan.stem : [plan.stem[0]!, plan.stem[Math.floor(plan.stem.length / 2)]!, plan.stem[plan.stem.length - 1]!], stemSides)];
  // Low detail merges clumps into the layout's masses and runs each limb that
  // serves one into its centre, so no branch ends in the air and no clump floats.
  const masses = high ? [] : plan.groups.map((m) => {
    const lo: P3 = [Infinity, Infinity, Infinity], hi: P3 = [-Infinity, -Infinity, -Infinity];
    for (const i of m) {
      const c = plan.clumps[i]!, e = padExtent(c, 0.8);
      for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a]!, c.at[a]! - e[a]!);
        hi[a] = Math.max(hi[a]!, c.at[a]! + e[a]!);
      }
    }
    return { members: m, at: mix(lo, hi, 0.5), half: mul(sub(hi, lo), 0.5) };
  });
  plan.limbs.forEach((l) => {
    if (!high && l.skipLow)
      return;
    const mass = l.mass === undefined ? undefined : masses[l.mass];
    const path = mass ? [l.stations[0]!, { at: mass.at, r: 0.06 }] : stations(l.stations);
    trunk.push(limb(path, sides(l.sides), l.phase ?? 0));
  });
  if (high)
    plan.twigs.forEach((s) => {
      trunk.push(limb([s[0]!, s[s.length - 1]!], 3));
    });
  const woodEnd = trunk.length;
  if (high)
    (plan.knobs ?? []).forEach((k, i) => {
      trunk.push(icosahedronGeo(k.r, 0).scale(1, 0.9, 1).rotateY(i * 1.3).translate(...k.at));
    });
  // Root buttresses: a ridge from the trunk down to a tip on the ground, open
  // underneath (never seen) so nothing lies in the ground plane.
  if (high && style.roots) {
    const roots = style.roots.count, phase = o.seed % 7, k = style.roots.size;
    for (let i = 0; i < roots; i++) {
      const a = (i + 0.2 * Math.sin(i * 2.7 + phase)) * Math.PI * 2 / roots + phase;
      const at = (r: number, y: number, da = 0): P3 => [Math.cos(a + da) * r * k, y * k, Math.sin(a + da) * r * k];
      const reach = 1.05 + 0.15 * Math.sin(i * 1.9 + phase);
      const T = at(0.3, 1.1), P = at(reach, 0), L = at(0.5, 0, 0.42), R = at(0.5, 0, -0.42);
      trunk.push(fromIndexed([T, P, L, R], [0, 1, 2, 0, 3, 1]));
    }
  }
  const dashes = high && style.barkDashes
    ? style.barkDashes.draw(plan.stem, stemSides, o.seed, style.barkDashes.count, style.barkDashes) : undefined;
  const foliage: Geo[] = [];
  // The simpler foliage of the low level; the full tree's is its cards (fullTree).
  // Hanging curtains: a ribbon down each falling curve.
  if (!high && style.strandSegments)
    for (const s of plan.strands ?? []) {
      const point = (t: number): P3 => add(s.at, add(mul(s.out, s.reach * Math.sin(t * Math.PI / 2)), [0, -s.length * t, 0]));
      const side = unit(cross([0, 1, 0], s.out)), segments = style.strandSegments, left: P3[] = [], right: P3[] = [];
      for (let k = 0; k <= segments; k++) {
        const t = k / segments, w = 0.22 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85)) * (s.length / 3);
        left.push(add(point(t), mul(side, -w)));
        right.push(add(point(t), mul(side, w)));
      }
      const ribbon = ribbonOf(left, right);
      shade(style, ribbon, true, s.tone, top, unit(add(s.out, [0, 0.4, 0])), 0.5);
      foliage.push(ribbon);
    }
  if (!high && plan.sprays?.length) {
    // One cone per tier, from the tier's lowest needles up into the tier above (the
    // top tier up to the leader), so the stacked cones close into one crown.
    const tiers = [...new Set(plan.sprays.map((s) => s.tier))].sort((a, b) => a - b);
    const boxes = tiers.map((tier) => {
      const lo: P3 = [Infinity, Infinity, Infinity], hi: P3 = [-Infinity, -Infinity, -Infinity];
      for (const s of plan.sprays!)
        if (s.tier === tier)
          for (const p of s.path)
            for (let a = 0; a < 3; a++) {
              const e = a === 1 ? p.h : p.w;
              lo[a] = Math.min(lo[a]!, p.at[a]! - e);
              hi[a] = Math.max(hi[a]!, p.at[a]! + e);
            }
      return { lo, hi };
    });
    boxes.forEach(({ lo, hi }, j) => {
      const next = boxes[j + 1];
      const apex = next ? Math.max(hi[1]!, next.lo[1]! + (next.hi[1]! - next.lo[1]!) * 0.6) : Math.max(hi[1]!, plan.stem[plan.stem.length - 1]!.at[1]);
      const n = typeof style.massSides === "number" ? style.massSides : style.massSides(j);
      const centre = mix(lo, hi, 0.5), tip = !next && style.apexOnStem ? plan.stem[plan.stem.length - 1]!.at : centre, points: P3[] = [[tip[0], apex, tip[2]], [centre[0], lo[1], centre[2]]], indices: number[] = [];
      const ring = lo[1] + (hi[1] - lo[1]) * 0.3;
      for (let k = 0; k < n; k++) {
        const a = k * Math.PI * 2 / n + j * 0.7;
        points.push([centre[0] + Math.cos(a) * (hi[0] - lo[0]) / 2, ring, centre[2] + Math.sin(a) * (hi[2] - lo[2]) / 2]);
      }
      for (let k = 0; k < n; k++)
        indices.push(0, 2 + (k + 1) % n, 2 + k, 1, 2 + k, 2 + (k + 1) % n);
      const cone = fromIndexed(points, indices);
      shade(style, cone, true, 0, top, [0, 0.3, 0], 0.5);
      foliage.push(cone);
    });
  }
  // Palm fronds: a ribbon down each arching midrib.
  if (!high)
    for (const f of plan.fronds ?? []) {
      const point = (t: number): P3 => add(f.at, add(mul(f.dir, f.length * t), [0, f.rise * Math.sin(Math.PI * t) - f.droop * t * t, 0]));
      const side = unit(cross([0, 1, 0], f.dir)), segments = style.frondSegments!, left: P3[] = [], right: P3[] = [];
      for (let k = 0; k <= segments; k++) {
        const t = k / segments, w = f.length * 0.17 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88));
        left.push(add(point(t), add(mul(side, -w), [0, -w * 0.35, 0])));
        right.push(add(point(t), add(mul(side, w), [0, -w * 0.35, 0])));
      }
      const ribbon = ribbonOf(left, right);
      shade(style, ribbon, true, f.tone, top, [0, 1, 0], 0.6);
      foliage.push(ribbon);
    }
  masses.forEach((m, j) => {
    const lead = plan.clumps[m.members[0]!]!;
    const out = m.members.length > 1 ? 0.6 : Math.hypot(lead.out[0], lead.out[2]) > 0 ? 0.5 : 0.8;
    const n = typeof style.massSides === "number" ? style.massSides : style.massSides(j);
    const mass = leafVolume(m.half[0] * 1.12, m.half[1] * 1.06, m.half[2] * 1.12, j * 0.7, n).translate(...m.at);
    shade(style, mass, true, lead.tone, top, [0, 0.3, 0], out);
    foliage.push(mass);
  });
  const barked = high ? style : farBark(style);
  trunk.forEach((g) => shade(barked, g, false, 0, top));
  if (high)
    (plan.knobs ?? []).forEach((b, i) => {
      if (!b.tint)
        return;
      const g = trunk[woodEnd + i]!, base = rgbOf(style.colors.trunk), tint = b.tint;
      g.col = Array.from({ length: g.count }, (_, v) => tint.map((x, j) =>
        linear(x * (0.72 + 0.28 * clamp(0.5 + (g.y(v) / o.height - b.at[1]) / b.r / 2))) / linear(base[j]!))).flat();
    });
  if (dashes) {
    const base = rgbOf(style.colors.trunk);
    dashes.col = Array.from({ length: dashes.count }, () => [0.13, 0.12, 0.11].map((v, j) => linear(v) / linear(base[j]!))).flat();
    trunk.push(dashes);
  }
  // A leafless tree carries its limbs and twigs in the foliage material.
  if (style.woodFoliage)
    foliage.push(...trunk.splice(1, woodEnd - 1));
  for (const g of [...trunk, ...foliage])
    g.scale(o.width, o.height, o.width);
  // Single-layer curtains and fronds are drawn double-sided.
  const ribbons = !high && ((!!plan.strands?.length && !!style.strandSegments) || !!plan.fronds?.length);
  return { trunk, foliage, ...(ribbons ? { ribbons: true } : {}) };
}
const geoOf = ({ position, color }: { position: number[]; color: number[] }): Geo => {
  const g = new Geo(position);
  g.col = color;
  return g;
};
// The full tree: its wood under its leaf cards (its fruit joins the wood's material), and
// `outline`, the box the simpler levels are fitted to -- of the leaves one sees, not of
// the cards' empty corners.
function fullTree(o: BroadleafOptions, plan: Layout, style: BroadleafStyle): { parts: Parts; outline: Box } {
  const wood = rawTree("high", o, plan, style);
  if (!style.cards)
    return { parts: wood, outline: boxOf([...wood.trunk, ...wood.foliage]) };
  const { foliage, solids } = style.cards.draw(o, plan, style), cards = geoOf(foliage);
  const fruit = solids.position.length ? [geoOf(solids)] : [];
  return {
    parts: { trunk: [...wood.trunk, ...fruit], foliage: [cards], ribbons: true },
    outline: boxOf([...wood.trunk, ...fruit, new Geo(filledPart(foliage.position, style.cards.filled))]),
  };
}
// Every card (two triangles, six corners) drawn in about its middle to `k` of its size.
function filledPart(p: number[], k: number): number[] {
  const out: number[] = [];
  for (let q = 0; q < p.length; q += 18)
    for (let i = 0; i < 18; i++) {
      const a = i % 3, mid = (p[q + a]! + p[q + 3 + a]! + p[q + 6 + a]! + p[q + 15 + a]!) / 4;
      out.push(mid + (p[q + i]! - mid) * k);
    }
  return out;
}
// Fit a simplified silhouette to exact extents; all transforms are around the foot,
// and colours have already been painted in tree space.
function fit(parts: Parts, want: Box): Parts {
  const have = boxOf([...parts.trunk, ...parts.foliage]);
  for (const g of [...parts.trunk, ...parts.foliage])
    g.map((x, y, z) => {
      const p: P3 = [x, y, z];
      return p.map((v, k) => k === 1 ? v * want.max[k]! / have.max[k]!
        : v * (v < 0 ? want.min[k]! / have.min[k]! : want.max[k]! / have.max[k]!)) as P3;
    });
  return parts;
}
/** One tree at one level: low fitted to the full tree's outline, coarse to low's exact bounds. */
export function broadleafParts(detail: TreeDetail, o: BroadleafOptions, layout: (o: BroadleafOptions) => Layout, style: BroadleafStyle): Parts {
  const { parts: high, outline } = fullTree(o, layout(o), style);
  if (detail === "high")
    return high;
  const low = fit(rawTree("low", o, layout(o), style), outline);
  if (detail === "low")
    return low;
  const f = boxOf(low.foliage), stem = boxOf([low.trunk[0]!]);
  const centre: P3 = [(f.max[0] + f.min[0]) / 2, 0, (f.max[2] + f.min[2]) / 2];
  const r = Math.max(0.08, (stem.max[0] - stem.min[0]) / 2);
  const foot = (y: number) => tetraBranch([0, 0, 0], [centre[0], y, centre[2]], r, true);
  if (style.coarse === "wood") {
    // A leafless tree: the trunk and its first three limbs as bare spikes.
    const plan = layout(o), scale = (p: P3): P3 => [p[0] * o.width, p[1] * o.height, p[2] * o.width];
    const wood = tetraBranch([0, 0, 0], scale(plan.stem[plan.stem.length - 1]!.at), r, true);
    const branches = plan.limbs.slice(0, 3).map((l) => tetraBranch(scale(l.stations[0]!.at), scale(l.stations[l.stations.length - 1]!.at), 0.09));
    const coarse = fit({ trunk: [wood], foliage: branches }, boxOf([...low.trunk, ...low.foliage]));
    const topY = boxOf([...coarse.trunk, ...coarse.foliage]).max[1];
    for (const g of [wood, ...branches])
      shade(style, g, false, 0, topY);
    return coarse;
  }
  let crown: Geo, wood: Geo;
  if (style.coarse === "cone") {
    // A square pyramid over the low foliage's box: six closed faces.
    crown = fromIndexed([[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 1, 2, 3, 1, 3, 4]);
    crown.scale((f.max[0] - f.min[0]) / 2, f.max[1] - f.min[1], (f.max[2] - f.min[2]) / 2).translate(centre[0], f.min[1], centre[2]);
    wood = foot(f.min[1] + (f.max[1] - f.min[1]) * 0.3);
  } else {
    // Subdivide the four diamond edges into an eight-sided crown: 16 closed faces.
    const points: P3[] = [[0, 1, 0], [0, -0.65, 0]], indices: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      points.push([Math.cos(a), 0, Math.sin(a)]);
    }
    for (let i = 0; i < 8; i++) {
      const a = 2 + i, b = 2 + (i + 1) % 8;
      indices.push(0, b, a, 1, a, b);
    }
    crown = fromIndexed(points, indices);
    if (style.coarseCrown) {
      crown.scale(...style.coarseCrown.scale).translate(0, style.coarseCrown.y, 0);
      wood = fromIndexed([[0, 0, 0.6], [-0.52, 0, -0.3], [0.52, 0, -0.3], [0, 5, 0]], [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0]);
    } else {
      // The crown spans the low foliage's own box; the trunk rises into its middle.
      const half: P3 = [(f.max[0] - f.min[0]) / 2, (f.max[1] - f.min[1]) / 1.65, (f.max[2] - f.min[2]) / 2];
      crown.scale(...half).translate(centre[0], f.min[1] + half[1] * 0.65, centre[2]);
      const y = f.min[1] + half[1] * 0.65;
      wood = fromIndexed([[0, 0, r], [-r * 0.87, 0, -r / 2], [r * 0.87, 0, -r / 2], [centre[0], y, centre[2]]],
        [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0]);
    }
  }
  const coarse = fit({ trunk: [wood], foliage: [crown] }, boxOf([...low.trunk, ...low.foliage]));
  shade(farBark(style), wood, false, 0, boxOf(coarse.foliage).max[1]);
  shade(style, crown, true, 0, boxOf(coarse.foliage).max[1]);
  return coarse;
}
