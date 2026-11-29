// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { CD842_DESIGN } from "./cd842.ts";
export { cd842, cd842Lod } from "./cd842.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  CD842_DESIGN,
];
