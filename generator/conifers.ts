// The conifers -- pine, spruce, the European larch (summer and autumn) and the
// mature Scots pine -- drawn by the tree kit (treeKit.ts): seeded whorls of
// branches, each ending in a flattened needle pad (a dark core under tufts of
// narrow needles), a leader with a top pad, and stacked cones at low detail.
// Five numbered seeds per species; docs/models/trees.md. No Node APIs.
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import type { P3 } from "./treeGeo.ts";
import {
  TREE_SEED, add, bearing, bough, broadleafParts, jitterOf, leaning, mix, mul, random, sprayVolume, stationAt, unit,
  type BroadleafOptions, type BroadleafStyle, type Clump, type Layout, type Limb, type Parts, type Spray, type Station,
} from "./treeKit.ts";

export const CONIFER_SPECIES = ["pine", "spruce", "larch", "autumnlarch", "scotspine"] as const;
export type ConiferSpecies = (typeof CONIFER_SPECIES)[number];

export const CONIFER_COLORS: Record<ConiferSpecies, { trunk: string; foliage: string }> = {
  // bluish, lighter green than the spruce
  pine: { trunk: "#7a4f2a", foliage: "#3c7d60" },
  // tall narrow conifer, blue-tinged deep green
  spruce: { trunk: "#664526", foliage: "#2a6648" },
  larch: { trunk: "#7e6146", foliage: "#8fbd4f" },
  autumnlarch: { trunk: "#7e6146", foliage: "#e0a83a" },
  scotspine: { trunk: "#a86a3e", foliage: "#548a52" },
};

const SEEDS = [13, 37, 101, 223, 577];
export const DEFAULT_CONIFER: BroadleafOptions = { seed: SEEDS[0]!, height: 1, width: 1, spread: 1, density: 1 };
// The design's values, checked against its parameters (the larch's include its
// season); only the seed shapes the tree.
export function coniferOptions(p?: ParamValues, params: readonly ParamSpec[] = [TREE_SEED]): BroadleafOptions {
  return { ...DEFAULT_CONIFER, seed: SEEDS[Number(resolveParams(params, p).seed) - 1]! };
}

// Needle sprays (treeKit.ts `Spray`) follow the branch structure: a spruce's long
// drooping boughs carry side shoots and layer into a dense cone; a pine's thick
// rising branches end in chunky tufts; a larch's thin arching branches carry small
// soft puffs. Primary branches (and their tufts) come from the structural stream;
// Max's extra shoots from a stream of their own, so they never move a branch.
const up = (y: number): P3 => [0, y, 0];
const turn = (d: P3, a: number): P3 => [d[0] * Math.cos(a) - d[2] * Math.sin(a), 0, d[0] * Math.sin(a) + d[2] * Math.cos(a)];
const stemOf = (rng: () => number, H: number, foot: number, lean: number): Station[] => {
  const bend = leaning(rng, lean), ys = [0, 0.5, H * 0.3, H * 0.55, H * 0.8, H], rs = [1, 0.85, 0.7, 0.5, 0.28, 0.08];
  return ys.map((y, i) => ({ at: add(bend(y / H), up(y)), r: foot * rs[i]! }));
};
// A spray along `points`, `w` wide at its widest (profile: narrow base, full body, tip).
const spray = (points: P3[], w: number, flat: number, tone: number, tier: number, seed: number, rank: number, maxOnly = false): Spray => {
  const profile = points.length === 3 ? [0.45, 1, 0.3] : points.length === 4 ? [0.35, 1, 0.85, 0.3] : [0.12, 0.6, 1, 0.85, 0.3];
  return { path: points.map((at, i) => ({ at, w: w * profile[i]!, h: w * profile[i]! * flat })), tone, tier, seed, rank, ...(maxOnly ? { maxOnly } : {}) };
};

// Spruce is built branch-first: staggered open tiers, exposed ascending wood,
// and overlapping pendulous fingers of foliage on the outer part of each bough.
// The structural stream is identical at high and Max; only fine shoots are added.
function spruceLayout(o: BroadleafOptions): Layout {
  const rng = random(o.seed), jit = jitterOf(rng), H = 10.6;
  const stem = stemOf(rng, H, 0.43, 0.13);
  const sprays: Spray[] = [], limbs: Limb[] = [];
  const phase = rng() * Math.PI * 2;
  for (let tier = 0; tier < 10; tier++) {
    const t = tier / 9, n = 3;
    for (let b = 0; b < n; b++) {
      // Offset the heights as well as the bearings: no horizontal discs or skirts.
      const y = 1.5 + (1 - Math.pow(1 - t, 1.18)) * 8.0 + b * 0.17 + jit(0.09);
      const base = stationAt(stem, y);
      const dir = bearing(phase + tier * 2.39996 + b * Math.PI * 2 / n + jit(0.16));
      const reach = (2.2 * Math.pow(1 - t, 0.85) + 0.72) * (0.88 + rng() * 0.24);
      const at = (s: number): P3 => add(base, add(mul(dir, reach * s), up(reach * (0.38 * s - 0.29 * s * s))));
      const radius = 0.115 * (1 - t * 0.78);
      limbs.push({ stations: [{ at: base, r: radius }, { at: at(0.48), r: radius * 0.58 },
        { at: at(0.9), r: radius * 0.16 }], sides: [3, 5, 3], skipLow: true });
      const tone = 0.08 + jit(0.06), seed = tier * 31 + b;
      // A ridged central pad overlaps the swept side fingers; the inner fifth
      // stays bare so the ochre trunk and branch junctions remain legible.
      sprays.push(spray([add(at(0.2), up(0.08 * reach)), add(at(0.6), up(0.12 * reach)),
        add(at(1.08), up(-0.13 * reach))], reach * 0.33, 0.5, tone, Math.floor(tier / 2), seed, 0));
      const shoots = random(o.seed * 977 + seed);
      for (let k = 0; k < 8; k++) {
        const s = [0.42, 0.42, 0.67, 0.67, 0.3, 0.3, 0.56, 0.56][k]!;
        const from = add(at(s), up((k < 4 ? 0.05 : 0.12) * reach));
        const len = reach * (0.55 - 0.2 * s) * (0.92 + shoots() * 0.16);
        const d = turn(dir, (k % 2 ? 1 : -1) * (0.62 + shoots() * 0.16));
        const end = add(from, add(mul(d, len), up(-len * 0.42)));
        sprays.push(spray([from, add(mix(from, end, 0.44), up(len * 0.15)), end],
          len * 0.54, 0.55, tone - 0.03 + (shoots() - 0.5) * 0.08,
          Math.floor(tier / 2), seed * 11 + k, 1, k >= 4));
      }
    }
  }
  const top = stem[5]!.at;
  sprays.push({ path: [{ at: add(top, up(-0.85)), w: 0.27, h: 0.27 },
    { at: add(top, up(-0.5)), w: 0.17, h: 0.17 }, { at: add(top, up(0.18)), w: 0, h: 0 }],
    tone: 0.16, tier: 4, seed: 1001, rank: 0 });
  // A skirt of three short drooping fingers closes the leader into the top tier.
  for (let k = 0; k < 3; k++) {
    const d = bearing(phase + 0.5 + k * Math.PI * 2 / 3), from = add(top, up(-0.5));
    sprays.push(spray([from, add(from, add(mul(d, 0.24), up(-0.12))), add(from, add(mul(d, 0.46), up(-0.44)))], 0.2, 0.6, 0.12, 4, 1003 + k, 1));
  }
  return { stem, stemSides: [6, 10, 4], limbs, twigs: [], clumps: [], groups: [], sprays };
}

// Pine: an irregular, open crown above a bare trunk; few whorls of strong branches
// that rise as they reach out, the needles gathered in chunky tufts at the branch
// and side-twig tips.
function pineLayout(o: BroadleafOptions): Layout {
  const rng = random(o.seed), jit = jitterOf(rng), H = 9.2;
  const stem = stemOf(rng, H, 0.42, 0.3);
  const limbs: Limb[] = [], twigs: Station[][] = [], sprays: Spray[] = [];
  const counts = [4, 4, 4, 3, 3, 3], tiers = [0, 1, 2, 2, 3, 3];
  counts.forEach((n, w) => {
    const t = w / (counts.length - 1), y = 3.3 + (8.0 - 3.3) * (1 - Math.pow(1 - t, 1.2)) + jit(0.25), base = stationAt(stem, y);
    const phase = w * 2.4 + rng() * Math.PI;
    for (let b = 0; b < n; b++) {
      const dir = bearing(phase + (b + jit(0.45)) * Math.PI * 2 / n), reach = (2.2 * Math.pow(1 - t, 0.7) + 0.75) * (0.75 + rng() * 0.5);
      const tip = add(base, add(mul(dir, reach), up(reach * (0.25 + rng() * 0.3))));
      const branch = bough(base, tip, 0.12 * (1 - 0.45 * t), 0.04, 0.12 * reach);
      limbs.push({ stations: branch, sides: [4, 6, 3], phase: b, skipLow: true });
      const tone = jit(0.06), seed = w * 31 + b, size = 0.62 * (0.85 + rng() * 0.3) * (1 - 0.25 * t);
      // The branch's own tuft: from the outer part of the branch past its tip, turning up.
      const from = mix(branch[1]!.at, tip, 0.35), dirUp = unit(add(dir, up(0.6)));
      sprays.push(spray([from, mix(from, tip, 0.5), tip, add(tip, mul(dirUp, size * 0.9))], size, 0.5, tone, tiers[w]!, seed, 0));
      const twigRng = random(o.seed * 977 + seed);
      for (let k = 0; k < 5; k++) {
        const start = mix(branch[1]!.at, tip, [0.15, 0.45, 0.75, 0.3, 0.6][k]!), d = turn(dir, (k % 2 ? 1 : -1) * (0.7 + twigRng() * 0.5));
        const len = reach * (0.42 - 0.08 * (k % 3)) * (0.85 + twigRng() * 0.3), end = add(start, add(mul(d, len), up(len * 0.45)));
        const max = k >= 2;
        if (!max) twigs.push(bough(start, end, 0.045, 0.02, 0.05 * len));
        else limbs.push({ stations: bough(start, end, 0.045, 0.02, 0.05 * len), sides: [3, 5, 3], maxOnly: true, skipLow: true });
        const tuft = size * 0.72, out = unit(add(d, up(0.7)));
        sprays.push(spray([mix(start, end, 0.45), end, add(end, mul(out, tuft * 0.9))], tuft, 0.5, tone + (twigRng() - 0.5) * 0.06, tiers[w]!, seed * 7 + k, 1, max));
      }
    }
  });
  // A twig only Max draws is a limb (above): the twig list is what high detail draws too.
  const top = stem[5]!.at;
  sprays.push(spray([add(top, up(-1.1)), add(top, up(-0.6)), add(top, up(-0.1)), add(top, up(0.3))], 0.3, 0.9, 0.05, 3, 2, 0));
  return { stem, stemSides: [6, 10, 4], limbs, twigs, clumps: [], groups: [], sprays };
}

// Larch: a light, airy cone; long thin branches dip and turn up again at the tip,
// each a slim feather of soft needles with two narrower side feathers hanging from it.
function larchLayout(o: BroadleafOptions): Layout {
  const rng = random(o.seed), jit = jitterOf(rng), H = 10.6;
  const stem = stemOf(rng, H, 0.32, 0.2);
  const limbs: Limb[] = [], sprays: Spray[] = [];
  const phase = rng() * Math.PI * 2, count = 27;
  for (let b = 0; b < count; b++) {
    // Branches walk up the stem one by one round a golden angle: no whorled discs, no bare side.
    const t = b / (count - 1), y = 2.15 + 7.6 * (1 - Math.pow(1 - t, 1.25)) + jit(0.1), base = stationAt(stem, y);
    const dir = bearing(phase + b * 2.39996 + jit(0.25)), reach = (2.0 * Math.pow(1 - t, 0.8) + 0.5) * (0.86 + rng() * 0.28);
    // The branch's line: out and down, the tip lifted.
    const at = (s: number): P3 => add(base, add(mul(dir, reach * s), up(reach * (-0.62 * s + 0.4 * s * s))));
    const r = 0.06 * (1 - 0.45 * t);
    limbs.push({ stations: [{ at: base, r }, { at: at(0.5), r: 0.02 }], sides: [3, 5, 3], phase: b, skipLow: true });
    const tone = 0.1 + jit(0.06), shoots = random(o.seed * 977 + b), w = 0.17 + 0.13 * reach;
    sprays.push(spray([at(0.16), at(0.5), at(0.8), add(at(1.06), up(0.06))], w, 0.75, tone + 0.03, Math.floor(t * 3.99), b * 11, 0));
    // Two side feathers at high detail, seven (some of them hanging twigs) at Max.
    for (let k = 0; k < 7; k++) {
      const s = [0.34, 0.56, 0.24, 0.46, 0.68, 0.38, 0.78][k]!, from = at(s), side = k % 2 ? 1 : -1;
      const len = reach * (0.86 - 0.5 * s) * (0.85 + shoots() * 0.3), d = turn(dir, side * (0.62 + shoots() * 0.3));
      const end = add(from, add(mul(d, len), up(-len * (k < 4 ? 0.5 : 0.95))));
      sprays.push(spray([from, add(mix(from, end, 0.5), up(-len * 0.1)), end], w * (k < 2 ? 1 : 0.62), 0.75, tone - 0.03 + (shoots() - 0.5) * 0.08,
        Math.floor(t * 3.99), b * 11 + k + 1, 1, k >= 2));
    }
  }
  const top = stem[5]!.at;
  sprays.push({ path: [{ at: add(top, up(-0.9)), w: 0.15, h: 0.15 }, { at: add(top, up(-0.45)), w: 0.11, h: 0.11 }, { at: add(top, up(0.2)), w: 0, h: 0 }],
    tone: 0.08, tier: 3, seed: 3, rank: 1 });
  return { stem, stemSides: [6, 10, 4], limbs, twigs: [], clumps: [], groups: [], sprays };
}
// Mature Scots pine: a tall bare crooked trunk, four boughs spreading above its
// middle, each carrying two rounded needle clumps, and a top clump -- an open, domed
// crown. The bark is grey-brown at the foot and orange above; dead stubs show below the crown.
function scotspineLayout(o: BroadleafOptions): Layout {
  const rng = random(o.seed), jit = jitterOf(rng), bend = leaning(rng, 0.5);
  const ys = [0, 0.5, 2.5, 4.8, 6.6, 8.2], rs = [0.42, 0.33, 0.28, 0.23, 0.16, 0.08];
  const stem: Station[] = ys.map((y, i) => ({ at: add(bend(y / 8.2), [i > 2 ? jit(0.25) : 0, y, i > 2 ? jit(0.25) : 0]), r: rs[i]! }));
  const flat: P3 = [1.2, 0.76, 1.2];
  const clumps: Clump[] = [{ at: add(stem[5]!.at, [0, 0.15, 0]), r: 1.15, out: [0, 0, 0], tone: 0.05, scale: flat }];
  const limbs: Limb[] = [], twigs: Station[][] = [], groups: number[][] = [[0]];
  const phase = rng() * Math.PI * 2;
  for (let k = 0; k < 4; k++) {
    const dir = bearing(phase + (k + jit(0.2)) * Math.PI / 2), y = 5.0 + k * 0.55 + jit(0.15), start = stationAt(stem, y);
    const tip = add(start, add(mul(dir, 1.9 * (0.85 + rng() * 0.3)), [0, 1.2 + jit(0.3), 0]));
    const stations = bough(start, tip, 0.17, 0.05, 0.25);
    const first = clumps.length;
    for (const [t, lift] of [[1, 0.1], [0.55, 0.55]] as const) {
      const at = add(mix(start, tip, t), [jit(0.15), lift, jit(0.15)]);
      clumps.push({ at, r: (t === 1 ? 1.06 : 1.0) * (0.9 + rng() * 0.2), out: dir, tone: jit(0.05), scale: flat, yaw: rng() * Math.PI });
      twigs.push(bough(mix(stations[1]!.at, tip, t === 1 ? 0.7 : 0.25), add(at, [0, -0.15, 0]), 0.07, 0.03, 0.1));
    }
    groups.push([first, first + 1]);
    limbs.push({ stations, sides: [5, 8, 3], phase: k, mass: groups.length - 1 });
  }
  for (let k = 0; k < 3; k++) {
    const y = 3.1 + k * 0.62 + jit(0.15), start = stationAt(stem, y), dir = bearing(phase + 0.9 + k * 2.4 + jit(0.3));
    limbs.push({ stations: bough(start, add(start, add(mul(dir, 0.55 + rng() * 0.35), up(0.12 + rng() * 0.15))), 0.06, 0.02, 0.05), sides: [3, 5, 3], phase: k, skipLow: true });
  }
  return { stem, stemSides: [6, 10, 4], limbs, twigs, clumps, groups };
}

const pineBark: [P3, P3] = [[0.25, 0.15, 0.08], [0.56, 0.37, 0.21]];
// Marked pure, so another design's standalone JS can drop this table.
const STYLES: Record<ConiferSpecies, BroadleafStyle> = /* @__PURE__ */ (() => ({
  pine: {
    colors: CONIFER_COLORS.pine, top: 9.6,
    leaf: [[0.06, 0.2, 0.14], [0.2, 0.47, 0.34], [0.56, 0.75, 0.53]], bark: pineBark,
    tufts: { high: 0, highAiry: 0, max: 0, maxAiry: 0 }, leaves: { high: 0, max: 0 }, leafLength: { high: 0, max: 0 },
    massSides: 6, coarse: "cone", sprays: { volume: sprayVolume, high: [[5, 4], [5, 3]], max: [[7, 6], [6, 4]], ragged: 0.14, droop: 0.15, scallop: 0.18, under: 0.5, facet: 0.7 },
  },
  spruce: {
    colors: CONIFER_COLORS.spruce, top: 10.8,
    leaf: [[0.035, 0.18, 0.12], [0.19, 0.46, 0.16], [0.57, 0.78, 0.24]], bark: [[0.3, 0.17, 0.08], [0.62, 0.4, 0.22]],
    tufts: { high: 0, highAiry: 0, max: 0, maxAiry: 0 }, leaves: { high: 0, max: 0 }, leafLength: { high: 0, max: 0 },
    massSides: 6, coarse: "cone", sprays: { volume: sprayVolume, high: [[4, 3], [4, 3]], max: [[6, 4], [5, 4]], ragged: 0.09, droop: 0.18, scallop: 0.13, under: 0.75, facet: 0.2 }, apexOnStem: true,
  },
  larch: {
    colors: CONIFER_COLORS.larch, top: 10.8,
    leaf: [[0.16, 0.32, 0.1], [0.45, 0.66, 0.24], [0.78, 0.9, 0.46]], bark: [[0.28, 0.2, 0.13], [0.6, 0.46, 0.32]],
    tufts: { high: 0, highAiry: 0, max: 0, maxAiry: 0 }, leaves: { high: 0, max: 0 }, leafLength: { high: 0, max: 0 },
    massSides: 6, coarse: "cone", sprays: { volume: sprayVolume, high: [[4, 3], [4, 3]], max: [[6, 5], [5, 4]], ragged: 0.12, droop: 0.4, scallop: 0.15, under: 0.8, facet: 0.4 }, apexOnStem: true,
  },
  autumnlarch: {
    colors: CONIFER_COLORS.autumnlarch, top: 10.8,
    leaf: [[0.4, 0.22, 0.06], [0.84, 0.6, 0.18], [0.98, 0.86, 0.45]], bark: [[0.28, 0.2, 0.13], [0.6, 0.46, 0.32]],
    tufts: { high: 0, highAiry: 0, max: 0, maxAiry: 0 }, leaves: { high: 0, max: 0 }, leafLength: { high: 0, max: 0 },
    massSides: 6, coarse: "cone", sprays: { volume: sprayVolume, high: [[4, 3], [4, 3]], max: [[6, 5], [5, 4]], ragged: 0.12, droop: 0.4, scallop: 0.15, under: 0.8, facet: 0.4 }, apexOnStem: true,
  },
  scotspine: {
    colors: CONIFER_COLORS.scotspine, top: 9.0, leafWidth: 0.3, leafRise: [0.3, 0.4],
    leaf: [[0.05, 0.17, 0.08], [0.2, 0.42, 0.22], [0.5, 0.68, 0.36]], bark: [[0.42, 0.24, 0.13], [0.84, 0.53, 0.31]], barkFoot: { tint: [0.4, 0.33, 0.27], from: 1.6, to: 5.4 },
    tufts: { high: 15, highAiry: 15, max: 44, maxAiry: 44 }, leaves: { high: 5, max: 5 }, leafLength: { high: 0.55, max: 0.42 },
    massSides: (j) => j === 0 ? 5 : 6,
  },
}))();
const LAYOUTS: Record<ConiferSpecies, (o: BroadleafOptions) => Layout> = {
  pine: pineLayout, spruce: spruceLayout, larch: larchLayout, autumnlarch: larchLayout, scotspine: scotspineLayout,
};

export const isConifer = (species: string): species is ConiferSpecies => (CONIFER_SPECIES as readonly string[]).includes(species);
/** The layout and style a species is drawn from, for its leaf cards (treeCards.ts). */
export const coniferPlan = (species: ConiferSpecies, o: BroadleafOptions) => ({ plan: LAYOUTS[species](o), style: STYLES[species] });
export function coniferParts(species: ConiferSpecies, detail: "max" | "high" | "low" | "coarse", options: Partial<BroadleafOptions> = {}): Parts {
  const o = { ...DEFAULT_CONIFER, ...options };
  if (!Number.isFinite(o.seed) || ![o.width, o.height, o.spread, o.density].every((v) => Number.isFinite(v) && v > 0))
    throw new Error(`Invalid ${species} options`);
  return broadleafParts(detail, o, LAYOUTS[species], STYLES[species]);
}
