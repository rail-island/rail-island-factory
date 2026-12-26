// Every species' leaf cards by name (docs/models/leaf-cards.md): what a consumer dresses a
// full tree with -- the normals, the picture's uv and the picture that the designs' own
// geometry does not carry. The cards themselves are drawn by cardFoliage.ts.
//
// No three.js, no `node:` imports: bundled into export/tree-cards.js (treeCardsExport.ts).

import type { CardTriangles } from "./cardFoliage.ts";
import { coniferPlan, isConifer } from "./conifers.ts";
import type { ParamValues } from "./design.ts";
import { isLeafy, leafyPlan } from "./leafyTrees.ts";
import { oakPlan } from "./oak.ts";
import { palmPlan } from "./palm.ts";
import type { BroadleafOptions, BroadleafStyle, Layout } from "./treeKit.ts";
import { SPECIES, treeOptions, type Species } from "./trees.ts";
import type { TwigName } from "./treeTwigs.ts";

/** One full tree's leaf cards. */
export interface TreeCards {
  /** The picture on every card (treeTwigs.ts `twigPicture`). */
  twig: TwigName;
  /** The very triangles of the design's bare `foliage`, in its order. */
  foliage: CardTriangles;
}

/** The species with leaves to draw as cards: every one but the dead tree. */
export const CARD_SPECIES: readonly Species[] = /* @__PURE__ */ SPECIES.filter((s) => s !== "deadtree");

function planOf(species: Species, o: BroadleafOptions): { plan: Layout; style: BroadleafStyle } {
  if (species === "oak") return oakPlan(o);
  if (species === "palm") return palmPlan(o);
  if (isLeafy(species)) return leafyPlan(species, o);
  if (isConifer(species)) return coniferPlan(species, o);
  throw new Error(`no leaf cards for ${species}`);
}

/** The leaf cards of a species for its design's parameter values; null for a tree without leaves. */
export function treeCards(species: Species, values?: ParamValues): TreeCards | null {
  if (!CARD_SPECIES.includes(species)) return null;
  const o = treeOptions(species, values), { plan, style } = planOf(species, o), { twig, foliage } = style.cards!.draw(o, plan, style);
  return { twig, foliage };
}
