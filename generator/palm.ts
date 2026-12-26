// The palm, drawn by the tree kit (treeKit.ts): a ringed trunk under a crown knob
// with coconuts and three ranks of fronds, each a midrib of
// leaflet pairs (a drooping ribbon at low detail). Five numbered seeds,
// each a growth habit of its own;
// docs/models/trees.md. No Node APIs.
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import {
  TREE_SEED, add, bearing, broadleafParts, jitterOf, mul, random,
  type BroadleafOptions, type BroadleafStyle, type Frond, type Layout, type Parts, type Station,
} from "./treeKit.ts";

export const PALM_COLORS = { trunk: "#94703a", foliage: "#4fa443" };
export const PALM_PARAMS: ParamSpec[] = [TREE_SEED];
const SEEDS = [17, 41, 109, 239, 593];
export const DEFAULT_PALM: BroadleafOptions = { seed: SEEDS[0]!, height: 1, width: 1, spread: 1, density: 1 };
export function palmOptions(p?: ParamValues): BroadleafOptions {
  return { ...DEFAULT_PALM, seed: SEEDS[Number(resolveParams(PALM_PARAMS, p).seed) - 1]! };
}

// How each of the five palms grew: a grove shows five habits, not one palm turned round.
// `lean` is the trunk tip's offset, `sway` a sideways bend at mid-height, `early` how low
// the lean starts (1 straight, 2 a curve), `lift` and `hang` scale the fronds' rise and droop.
type Habit = { height: number; lean: number; sway: number; early: number; girth: number; reach: number; lift: number; hang: number; nuts: number };
const HABITS: readonly Habit[] = [
  // the classic curve; a tall slim one with a shuttlecock crown; one leaning far out from its foot;
  { height: 9, lean: 1.5, sway: 0.1, early: 2, girth: 1, reach: 1, lift: 1, hang: 1, nuts: 4 },
  { height: 11, lean: 0.55, sway: 0.25, early: 1.6, girth: 0.86, reach: 0.86, lift: 1.4, hang: 0.72, nuts: 3 },
  { height: 8, lean: 2.7, sway: -0.45, early: 1.1, girth: 0.95, reach: 0.95, lift: 1.05, hang: 0.95, nuts: 4 },
  // a short stout one under long hanging fronds; an old one bent like an S with a heavy crown.
  { height: 6.6, lean: 0.35, sway: 0, early: 2, girth: 1.18, reach: 1.1, lift: 0.95, hang: 1.12, nuts: 4 },
  { height: 9.8, lean: 1.0, sway: 0.8, early: 1.4, girth: 0.92, reach: 0.95, lift: 0.7, hang: 1.35, nuts: 3 },
];

function palmLayout(o: BroadleafOptions): Layout {
  const rng = random(o.seed), jit = jitterOf(rng);
  const known = SEEDS.indexOf(o.seed), habit = HABITS[known >= 0 ? known : Math.abs(Math.floor(o.seed)) % HABITS.length]!;
  const a = rng() * Math.PI * 2, lean = bearing(a), across = bearing(a + Math.PI / 2), H = habit.height;
  // Nine stations: the trunk follows its habit and swells at every other ring.
  const stem: Station[] = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, out = habit.lean * Math.pow(t, habit.early), side = habit.sway * Math.sin(Math.PI * 1.5 * t);
    return { at: add(add(mul(lean, out), mul(across, side)), [0, H * t, 0]), r: (0.5 - 0.25 * t) * habit.girth * (i % 2 ? 0.92 : 1) * (i ? 1 : 1.15) };
  });
  const top = stem[8]!.at, phase = rng() * Math.PI * 2;
  const knobs: NonNullable<Layout["knobs"]> = [{ at: add(top, [0, 0.1, 0]), r: 0.4 }];
  // Ripe coconuts bunch under the crown, clear of the trunk.
  for (let k = 0; k < habit.nuts; k++)
    knobs.push({ at: add(top, add(mul(bearing(phase + k * Math.PI * 2 / habit.nuts + jit(0.35)), 0.5), [0, -0.42 + jit(0.12), 0])), r: 0.27, tint: [0.8, 0.52, 0.16] });
  // Three ranks of fronds round a golden angle: young ones spear up from the heart, grown ones
  // arch, old ones hang.
  // The shading lightens with height above the ground: `level` gives a short palm the same green.
  const fronds: Frond[] = [], level = (9 - H) * 0.05;
  for (let k = 0; k < 13; k++) {
    const dir = bearing(phase + k * 2.39996 + jit(0.12)), [length, rise, droop, y] = k < 4 ? [3.0, 1.0, -0.7, 0.3] : k < 9 ? [4.1, 1.25, 1.9, 0.25] : [3.8, 0.7, 3.1, 0.1];
    fronds.push({ at: add(top, add(mul(dir, 0.18), [0, y, 0])), dir, length: length * habit.reach * (0.9 + rng() * 0.2),
      rise: rise * habit.lift * (0.88 + rng() * 0.24), droop: droop * (droop < 0 ? habit.lift : habit.hang) * (0.88 + rng() * 0.24), tone: level + (k < 4 ? 0.06 : k < 9 ? 0 : -0.07) + jit(0.04) });
  }
  return { stem, stemSides: [6, 12, 4], limbs: [], twigs: [], clumps: [], groups: [], fronds, knobs };
}

const PALM_STYLE: BroadleafStyle = {
  colors: PALM_COLORS, top: 10,
  leaf: [[0.05, 0.24, 0.06], [0.22, 0.55, 0.18], [0.62, 0.86, 0.32]], bark: [[0.35, 0.25, 0.13], [0.72, 0.56, 0.33]],
  tufts: { high: 0, highAiry: 0, max: 0, maxAiry: 0 }, leaves: { high: 0, max: 0 }, leafLength: { high: 0, max: 0 },
  massSides: 6, fronds: { high: 11, max: 44, lowSegments: 5 },
};

/** The layout and style the palm is drawn from, for its leaf cards (treeCards.ts). */
export const palmPlan = (o: BroadleafOptions) => ({ plan: palmLayout(o), style: PALM_STYLE });
export function palmParts(detail: "max" | "high" | "low" | "coarse", options: Partial<BroadleafOptions> = {}): Parts {
  const o = { ...DEFAULT_PALM, ...options };
  if (!Number.isFinite(o.seed) || ![o.width, o.height, o.spread, o.density].every((v) => Number.isFinite(v) && v > 0))
    throw new Error("Invalid palm options");
  return broadleafParts(detail, o, palmLayout, PALM_STYLE);
}
