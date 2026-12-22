// Where a building's street doors are, for the designs that glaze them into the
// front or paint them in a material of their own (docs/models/entrances.md). The game leads steps up to a building that
// stands on a foundation wall. It reads a door drawn in the `door` material off the
// model itself; a glass door looks like the shop window beside it there, so those
// designs' doors are measured here, on the build's source tree, and written into
// the building's meta entry.
//
// Export only: no design imports this file, so a change here rebuilds no model.

import type { ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { isLeaf, type LeafNode, type PrimitiveKind, type ScopeNode } from "./sourceTree.ts";

/** One street door in the model's own frame (metres, the street at +Z): its span along X, its sill's height and its face. */
export interface Entrance {
  x0: number;
  x1: number;
  sill: number;
  z: number;
}

/** A building's street doors: its defaults', and those of every other combination of the parameters that move them. */
export interface EntranceSet {
  default: Entrance[];
  variants?: Array<{ params: ParamValues; doors: Entrance[] }>;
}

/** Which of a design's primitives are its street doors. */
export interface EntranceRule {
  /** The scope the door is drawn in, at any depth. */
  scope: string;
  /** The material and the primitive its leaf is drawn with. */
  material: string;
  kind: PrimitiveKind;
  /** `middle` where every bay is glazed alike: the middle one is the door, as on the family's houses with one. */
  pick?: "middle";
}

const SHOP: EntranceRule = { scope: "glazed entrance", material: "glass", kind: "slab" };
/** The bays of a commercial street house: its shop panels are boxes, its windows are not. */
const STOREFRONT: EntranceRule = { scope: "windows and storefront", material: "glass", kind: "box", pick: "middle" };

/** The designs whose door the game cannot read off the model, by design id. */
export const ENTRANCE_RULES: Readonly<Record<string, EntranceRule>> = {
  "comm-corner-shop": SHOP,
  "comm-balcony-house": SHOP,
  "comm-market-block": SHOP,
  "comm-terrace-house": SHOP,
  "comm-office-house": SHOP,
  "commercial-modern": STOREFRONT,
  "commercial-balcony": STOREFRONT,
  "commercial-annex": STOREFRONT,
  "commercial-shop": STOREFRONT,
  "village-modern-house": { scope: "door", material: "glass", kind: "slab" },
  "village-alpine-hut": { scope: "plank door", material: "accent", kind: "box" },
  hospital: { scope: "main entrance", material: "glass", kind: "box" },
};

const r3 = (n: number): number => Math.round(n * 1000) / 1000 + 0;

/** The street doors of one build, left to right. Throws when the rule finds none. */
export function entrancesOf(design: ProceduralDesign, rule: EntranceRule, params?: ParamValues): Entrance[] {
  const { root } = design.build(params).sourceTree(design.id, design.title);
  const middle = (root.min![2] + root.max![2]) / 2;
  const leaves: LeafNode[] = [];
  const walk = (scope: ScopeNode, inside: boolean): void => {
    for (const c of scope.children) {
      if (!isLeaf(c)) walk(c, inside || c.name === rule.scope);
      else if (inside && c.material === rule.material && c.kind === rule.kind && c.min && c.max) leaves.push(c);
    }
  };
  walk(root, false);
  const doors = leaves
    // a leaf across the front; a corner shop's second door stands in its side
    .filter((l) => l.max![2] > middle && l.max![0] - l.min![0] > l.max![2] - l.min![2])
    .map((l) => ({ x0: r3(l.min![0]), x1: r3(l.max![0]), sill: r3(l.min![1]), z: r3(l.max![2]) }))
    .sort((a, b) => a.x0 - b.x0);
  if (!doors.length) throw new Error(`${design.id}: no street door (generator/entrances.ts)`);
  return rule.pick === "middle" ? [doors[Math.floor(doors.length / 2)]!] : doors;
}

/**
 * The parameters that move a design's doors: those whose value alone changes them,
 * from the defaults. test/entrances.test.ts holds the set to other combinations.
 */
function movingParams(design: ProceduralDesign, rule: EntranceRule, at: string): ParamSpec[] {
  return (design.params ?? []).filter((p) =>
    p.values.some(({ value }) => value !== p.default && JSON.stringify(entrancesOf(design, rule, { [p.name]: value })) !== at));
}

/** A design's street doors for the export; null for one without a rule. */
export function entranceSet(design: ProceduralDesign): EntranceSet | null {
  const rule = ENTRANCE_RULES[design.id.replace(/^proc-building-/, "")];
  if (!rule) return null;
  const doors = entrancesOf(design, rule);
  let combos: ParamValues[] = [{}];
  for (const p of movingParams(design, rule, JSON.stringify(doors))) {
    combos = combos.flatMap((c) => p.values.map(({ value }) => (value === p.default ? c : { ...c, [p.name]: value })));
  }
  const variants = combos
    .filter((c) => Object.keys(c).length)
    .map((params) => ({ params, doors: entrancesOf(design, rule, params) }))
    .filter((v) => JSON.stringify(v.doors) !== JSON.stringify(doors));
  return { default: doors, ...(variants.length ? { variants } : {}) };
}
