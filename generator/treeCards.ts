// The trees' foliage as leaf cards (docs/models/leaf-cards.md): textured quads that take
// the place of a tree's `foliage` material over its own trunk. The tree kit's layouts have
// four kinds of foliage -- leaf clumps, needle sprays, hanging strands and fronds -- and
// each is hung with cards in its own way, from the very layout the solid levels are drawn
// from, so a card tree has the same shape for the same parameters.
//
// Plain arrays, no three.js, no `node:` imports: bundled into export/tree-cards.js
// (treeCardsExport.ts).

import { coniferPlan, isConifer } from "./conifers.ts";
import { isLeafy, leafyPlan } from "./leafyTrees.ts";
import { oakPlan } from "./oak.ts";
import { palmPlan } from "./palm.ts";
import type { ParamValues } from "./design.ts";
import { random, type BroadleafOptions, type BroadleafStyle, type Clump, type Frond, type Layout, type Spray, type Strand } from "./treeKit.ts";
import { treeOptions, type Species } from "./trees.ts";
import type { TwigName } from "./treeTwigs.ts";
import { Vec } from "./treeVec.ts";

type P3 = readonly number[];
/**
 * The twig each species' cards show, and for a crown of clumps how many cards close
 * one and how strongly its underside darkens (1: the oak's deep shade).
 */
const LOOKS: Partial<Record<Species, { twig: TwigName; cards?: number; shade?: number }>> = {
  oak: { twig: "oak", cards: 20 },
  birch: { twig: "leafy", cards: 18, shade: 0.55 },
  aspen: { twig: "leafy", cards: 18, shade: 0.55 },
  hazel: { twig: "leafy", cards: 20, shade: 0.55 },
  bush: { twig: "leafy", cards: 22, shade: 0.55 },
  orchard: { twig: "leafy", cards: 20, shade: 0.55 },
  willow: { twig: "willow", cards: 20, shade: 0.6 },
  scotspine: { twig: "pine", cards: 22 },
  pine: { twig: "pine" },
  spruce: { twig: "spruce" },
  larch: { twig: "larch" },
  autumnlarch: { twig: "larch" },
  palm: { twig: "frond" },
};

/** The species with leaves to draw as cards: every one but the dead tree. */
export const CARD_SPECIES = /* @__PURE__ */ Object.keys(LOOKS) as Species[];

const vec = (p: P3) => new Vec(p[0], p[1], p[2]);
const up = (y: number) => new Vec(0, y, 0);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** sRGB hex to linear RGB. */
const rgbOf = (hex: string): number[] => [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
const linear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const mix = (a: P3, b: P3, t: number) => a.map((v, i) => v + (b[i]! - v) * t);

type Corner = [at: Vec, normal: Vec, u: number, v: number, lit: number];

/** Card triangles as they are built: positions, crown normals, the picture's uv and the palette's light. */
class CardFoliage {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly color: number[] = [];
  constructor(private palette: readonly P3[], private base: P3) {}
  quad(a: Corner, b: Corner, c: Corner, d: Corner): void {
    for (const [p, n, u, v, l] of [a, b, c, c, b, d]) {
      this.position.push(p.x, p.y, p.z);
      this.normal.push(n.x, n.y, n.z);
      this.uv.push(u, v);
      const lit = clamp(l), [dark, mid, light] = this.palette;
      const rgb = lit < 0.6 ? mix(dark!, mid!, lit / 0.6) : mix(mid!, light!, (lit - 0.6) / 0.4);
      // vertex colours are multipliers of the material's, as in the factory's trees
      this.color.push(linear(rgb[0]!) / this.base[0]!, linear(rgb[1]!) / this.base[1]!, linear(rgb[2]!) / this.base[2]!);
    }
  }
}

/** A clump's local offset in the tree: scaled per axis, then turned about Y (the factory's padOffset). */
function padOffset(c: Clump, v: Vec): Vec {
  if (!c.scale) return v;
  return v.multiply(vec(c.scale)).applyAxisAngle(up(1), c.yaw ?? 0);
}

/** Leaf clumps: twigs growing out of each clump, half along its surface. */
function clumpCards(out: CardFoliage, seed: number, clumps: readonly Clump[], top: number, cards: number, shade: number): void {
  const mid = clumps.reduce((s, c) => s.add(vec(c.at)), new Vec()).multiplyScalar(1 / clumps.length).add(up(-1.2 * (top / 9.4)));
  clumps.forEach((c, p) => {
    const rng = random(seed * 6007 + p * 97 + 3), at = vec(c.at), spin = rng() * 6.28;
    for (let k = 0; k < cards; k++) {
      const y = 1 - (2 * (k + 0.5)) / cards, ring = Math.sqrt(1 - y * y), az = k * 2.39996 + spin;
      const d = new Vec(ring * Math.cos(az), y * 0.85 + 0.15, ring * Math.sin(az)).normalize();
      const centre = at.clone().add(padOffset(c, d.clone().multiplyScalar(c.r * (k % 3 ? 0.66 : 0.4))));
      const side = new Vec().crossVectors(d, new Vec(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize()).normalize();
      const along = side.multiplyScalar(0.85).addScaledVector(d, 0.5 + rng() * 0.4).normalize();
      const across = new Vec().crossVectors(along, d).normalize().applyAxisAngle(along, (rng() - 0.5) * 1.3);
      const half = c.r * (0.62 + rng() * 0.16), tone = c.tone + (rng() - 0.5) * 0.22;
      const crown = centre.clone().sub(mid).normalize();
      const corner = (u: number, v: number): Corner => {
        const q = centre.clone().addScaledVector(across, u * half).addScaledVector(along, v * half).addScaledVector(d, -0.18 * half * u * u);
        // a bush's low clumps reach the ground, and its cards must not enter it
        q.y = Math.max(q.y, 0.05);
        const n = q.clone().sub(at).normalize().multiplyScalar(0.55).add(crown).normalize();
        const deep = clamp(q.distanceTo(at) / (c.r * 1.15));
        return [q, n, u * 0.5 + 0.5, v * 0.5 + 0.5, -0.26 * shade + 0.42 * clamp(q.y / top) * shade + 0.26 * n.y * shade + 0.42 * deep + tone];
      };
      out.quad(corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1));
    }
  });
}

type Light = (q: Vec, u: number, v: number) => number;
type Normal = (q: Vec, across: Vec) => Vec;

/** One card folded along `pts`: two halves, both sides drooping. */
function foldedStrip(out: CardFoliage, pts: Vec[], across: Vec, widths: number[], droop: number, normal: Normal, light: Light): void {
  for (const side of [-1, 1])
    for (let i = 0; i < pts.length - 1; i++) {
      const corner = (j: number, u: number): Corner => {
        const q = pts[j]!.clone().addScaledVector(across, side * u * widths[j]!);
        q.y -= u * widths[j]! * droop;
        // the lowest boughs stay clear of the ground
        q.y = Math.max(q.y, 0.75 + 0.35 * Math.min(1, q.y / 1.5));
        const v = j / (pts.length - 1);
        return [q, normal(q, across.clone().multiplyScalar(side * u)), 0.5 + side * u * 0.5, v, light(q, u, v)];
      };
      const a = corner(i, 0), b = corner(i, 1), c = corner(i + 1, 0), d = corner(i + 1, 1);
      if (side > 0) out.quad(a, b, c, d);
      else out.quad(b, a, d, c);
    }
}

/** Out from the trunk and up: a conifer's crown shades as one cone. */
const coneNormal: Normal = (q, across) =>
  new Vec(q.x, 0, q.z).normalize().multiplyScalar(0.75).add(up(0.75)).addScaledVector(across, 0.45).normalize();
const needleLight = (top: number, tone: number): Light => (q, u, v) => 0.2 + 0.24 * clamp(q.y / top) + 0.42 * v + 0.05 * (1 - u) + tone;

/** The spruce: two layers of needles along each bough, and crossed cards at the leader. */
function boughCards(out: CardFoliage, seed: number, boughs: readonly P3[][], leader: P3, top: number): void {
  boughs.forEach((b, i) => {
    const rng = random(seed * 5003 + i * 61 + 1), s = b.map(vec), flat = new Vec(s[2]!.x - s[0]!.x, 0, s[2]!.z - s[0]!.z);
    const reach = flat.length() / 0.9, dir = flat.normalize(), across = new Vec(-dir.z, 0, dir.x), tone = (rng() - 0.5) * 0.12;
    const path = (drop: number, k: number) => [
      s[0]!.clone().add(up(0.03 * reach)),
      s[1]!.clone().add(up(0.07 * reach)).lerp(s[0]!, 1 - k),
      s[0]!.clone().addScaledVector(dir, reach * 1.09 * k).add(up(s[2]!.y - s[0]!.y - drop * reach)),
    ];
    const w = reach * 0.5 + 0.1;
    foldedStrip(out, path(0.2, 1), across, [w * 0.7, w, w * 0.85], 0.42, coneNormal, needleLight(top, tone));
    // A second, darker layer under the bough: the depth one card lacks.
    foldedStrip(out, path(0.36, 0.86).map((q) => q.add(up(-0.1 * reach))), across.clone().applyAxisAngle(dir, i % 2 ? 0.25 : -0.25),
      [w * 0.6, w * 0.8, w * 0.65], 0.7, coneNormal, needleLight(top, tone - 0.15));
  });
  const tip = vec(leader);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3 + 0.4;
    foldedStrip(out, [-1, -0.4, 0.25].map((y) => tip.clone().add(up(y))), new Vec(Math.cos(a), 0, Math.sin(a)), [0.42, 0.36, 0.2], 0.5, coneNormal, needleLight(top, 0.04));
  }
}

/** Cards crossed round one line, for foliage that is as deep as it is wide. */
function crossedCards(out: CardFoliage, pts: Vec[], half: number, planes: number, spin: number, normal: Normal, light: Light): void {
  const axis = pts[pts.length - 1]!.clone().sub(pts[0]!).normalize();
  const side = new Vec().crossVectors(axis, Math.abs(axis.y) > 0.95 ? new Vec(1, 0, 0) : up(1)).normalize();
  for (let k = 0; k < planes; k++) {
    const across = side.clone().applyAxisAngle(axis, spin + (k * Math.PI) / planes);
    for (let i = 0; i < pts.length - 1; i++) {
      const corner = (j: number, u: number): Corner => {
        const q = pts[j]!.clone().addScaledVector(across, u * half), v = j / (pts.length - 1);
        return [q, normal(q, across.clone().multiplyScalar(u)), u * 0.5 + 0.5, v, light(q, Math.abs(u), v)];
      };
      out.quad(corner(i, -1), corner(i, 1), corner(i + 1, -1), corner(i + 1, 1));
    }
  }
}

const widthOf = (s: Spray): number => Math.max(...s.path.map((q) => q.w));

/** The pine's tufts: three crossed fans of needles each. */
function tuftCards(out: CardFoliage, seed: number, sprays: readonly Spray[], top: number): void {
  sprays.forEach((s, i) => {
    const rng = random(seed * 4001 + i * 71 + 5), a = vec(s.path[0]!.at), b = vec(s.path[s.path.length - 1]!.at), along = b.clone().sub(a);
    const pts = [a.addScaledVector(along, -0.12), b.addScaledVector(along, 0.16)];
    crossedCards(out, pts, Math.max(widthOf(s) * 1.15, along.length() * 0.42), 3, rng() * 3, coneNormal, needleLight(top, s.tone + (rng() - 0.5) * 0.1 - 0.04));
  });
}

/** The larch's feathers: one drooping card along each. */
function featherCards(out: CardFoliage, sprays: readonly Spray[], top: number): void {
  for (const s of sprays) {
    const pts = s.path.map((q) => vec(q.at)), along = pts[pts.length - 1]!.clone().sub(pts[0]!), upright = Math.hypot(along.x, along.z) < Math.abs(along.y) * 0.3;
    // an upright feather is the leader's
    if (upright) {
      crossedCards(out, [pts[0]!.addScaledVector(along, -0.1), pts[pts.length - 1]!.addScaledVector(along, 0.1)], widthOf(s) * 2.2, 3, 0.4, coneNormal, needleLight(top, s.tone));
      continue;
    }
    const w = widthOf(s) * 1.75, across = new Vec(-along.z, 0, along.x).normalize();
    pts[pts.length - 1]!.addScaledVector(along, 0.06);
    foldedStrip(out, pts, across, pts.map((_, j) => w * (j === 0 ? 0.8 : 1)), 0.55, coneNormal, needleLight(top, s.tone - 0.03));
  }
}

/** Hanging twigs: cards facing out side by side down each falling curve, uneven at the foot. */
function strandCards(out: CardFoliage, seed: number, strands: readonly Strand[], top: number, beside: number, width: number): void {
  strands.forEach((s, i) => {
    const rng = random(seed * 3001 + i * 53 + 9), o = vec(s.out), side = new Vec(-o.z, 0, o.x);
    for (let k = 0; k < beside; k++) {
      // From inside the clump, so the curtain grows out of the crown; turned a little, so no two lie in one plane.
      const shift = (k - (beside - 1) / 2) * s.length * width * 1.5, length = s.length * (0.78 + rng() * 0.34), turned = (rng() - 0.5) * 1.1;
      const across = side.clone().applyAxisAngle(up(1), turned), face = o.clone().applyAxisAngle(up(1), turned);
      const at = vec(s.at).addScaledVector(side, shift).addScaledVector(o, (rng() - 0.5) * 0.3).add(up(0.12 * s.length));
      const pts = [0, 0.3, 0.65, 1].map((t) => at.clone().addScaledVector(o, s.reach * Math.sin((t * Math.PI) / 2)).add(up(-length * 1.1 * t)));
      const tone = s.tone + (rng() - 0.5) * 0.14;
      for (let j = 0; j < pts.length - 1; j++) {
        const corner = (m: number, u: number): Corner => {
          const v = m / (pts.length - 1), q = pts[m]!.clone().addScaledVector(across, u * length * width);
          return [q, face.clone().add(up(0.4)).addScaledVector(across, u * 0.4).normalize(), u * 0.5 + 0.5, v, 0.24 + 0.4 * clamp(q.y / top) + 0.12 * v + tone];
        };
        out.quad(corner(j, -1), corner(j, 1), corner(j + 1, -1), corner(j + 1, 1));
      }
    }
  });
}

/** Fronds: one card folded down each arching midrib. */
function frondCards(out: CardFoliage, fronds: readonly Frond[], top: number): void {
  for (const f of fronds) {
    const dir = vec(f.dir), segments = 6;
    const pts = Array.from({ length: segments + 1 }, (_, i) => {
      const t = i / segments;
      return vec(f.at).addScaledVector(dir, f.length * t).add(up(f.rise * Math.sin(Math.PI * t) - f.droop * t * t));
    });
    const normal: Normal = (_q, across) => up(1).addScaledVector(dir, 0.25).addScaledVector(across, 0.35).normalize();
    foldedStrip(out, pts, new Vec(-dir.z, 0, dir.x), pts.map(() => f.length * 0.3), 0.5, normal,
      (q, u, v) => 0.26 + 0.5 * clamp(q.y / top) + 0.16 * v - 0.06 * (1 - u) + f.tone);
  }
}

/** Solid triangles that join the trunk's material: what a card cannot be. */
export interface CardSolids { position: number[]; normal: number[]; color: number[] }

/** A fruit tree's fruit, where the solid levels hang it (treeKit.ts). */
function fruitSolids(o: BroadleafOptions, clumps: readonly Clump[], style: BroadleafStyle, trunk: P3): CardSolids {
  const out: CardSolids = { position: [], normal: [], color: [] }, fruit = style.fruit;
  if (!fruit) return out;
  const faces: P3[][] = [];
  for (const y of [1, -1])
    for (let k = 0; k < 4; k++) {
      const a = [Math.round(Math.cos((k * Math.PI) / 2)), 0, Math.round(Math.sin((k * Math.PI) / 2))], k1 = k + 1;
      const b = [Math.round(Math.cos((k1 * Math.PI) / 2)), 0, Math.round(Math.sin((k1 * Math.PI) / 2))];
      faces.push(y > 0 ? [[0, 1, 0], b, a] : [[0, -1, 0], a, b]);
    }
  clumps.forEach((c, p) => {
    const rng = random(o.seed * 4421 + p * 97 + 5), spin = rng() * Math.PI * 2;
    for (let i = 0; i < fruit.high; i++) {
      const a = spin + (i * Math.PI * 2) / fruit.high + (rng() - 0.5) * 0.6, y = -0.35 + rng() * 0.75, ring = Math.sqrt(1 - y * y);
      const at = vec(c.at).add(new Vec(Math.cos(a) * ring, y, Math.sin(a) * ring).multiplyScalar(c.r * 0.92));
      for (const face of faces)
        for (const corner of face) {
          const n = vec(corner).applyAxisAngle(up(1), a), q = at.clone().addScaledVector(n, fruit.r);
          out.position.push(q.x, q.y, q.z);
          out.normal.push(n.x, n.y, n.z);
          const l = 0.8 + 0.2 * clamp(0.5 + corner[1]! / 2);
          out.color.push(linear(fruit.color[0]! * l) / trunk[0]!, linear(fruit.color[1]! * l) / trunk[1]!, linear(fruit.color[2]! * l) / trunk[2]!);
        }
    }
  });
  return out;
}

/** One tree's foliage as cards. */
export interface TreeCards {
  /** The picture on every card (treeTwigs.ts `twigPicture`). */
  twig: TwigName;
  /** What replaces the `foliage` material: x, y, z / normal / uv / linear multiplier of its colour, per corner. */
  foliage: { position: number[]; normal: number[]; uv: number[]; color: number[] };
  /** What joins the `trunk` material (the orchard tree's apples); empty for most species. */
  solids: CardSolids;
}

function planOf(species: Species, o: BroadleafOptions): { plan: Layout; style: BroadleafStyle } {
  if (species === "oak") return oakPlan(o);
  if (species === "palm") return palmPlan(o);
  if (isLeafy(species)) return leafyPlan(species, o);
  if (isConifer(species)) return coniferPlan(species, o);
  throw new Error(`no leaf cards for ${species}`);
}

/** The leaf cards of a species for its design's parameter values; null for a tree without leaves. */
export function treeCards(species: Species, values?: ParamValues): TreeCards | null {
  const look = LOOKS[species];
  if (!look) return null;
  const o = treeOptions(species, values), { plan, style } = planOf(species, o), top = style.top;
  const out = new CardFoliage(style.leaf, rgbOf(style.colors.foliage));
  // an airy crown has fewer cards, as it has fewer tufts
  if (plan.clumps.length) clumpCards(out, o.seed, plan.clumps, top, Math.round(look.cards! * Math.min(1, o.density)), look.shade ?? 1);
  // the spruce's cards follow its boughs, the other conifers' their sprays
  if (look.twig === "spruce") boughCards(out, o.seed, plan.limbs.map((l) => l.stations.map((s) => s.at)), plan.stem[5]!.at, top);
  const sprays = (plan.sprays ?? []).filter((s) => !s.maxOnly);
  if (look.twig === "pine") tuftCards(out, o.seed, sprays, top);
  if (look.twig === "larch") featherCards(out, sprays, top);
  if (plan.strands) strandCards(out, o.seed, plan.strands, top, look.twig === "willow" ? 2 : 1, look.twig === "willow" ? 0.12 : 0.2);
  if (plan.fronds) frondCards(out, plan.fronds, top);
  const solids = fruitSolids(o, plan.clumps, style, rgbOf(style.colors.trunk));
  // the options' height and width stretch the finished tree, as they do the solid one
  for (const { position } of [out, solids])
    for (let i = 0; i < position.length; i++) position[i]! *= i % 3 === 1 ? o.height : o.width;
  return { twig: look.twig, foliage: { position: out.position, normal: out.normal, uv: out.uv, color: out.color }, solids };
}
