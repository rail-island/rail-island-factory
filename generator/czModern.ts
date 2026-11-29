// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { CD847_DESIGN } from "./cd847.ts";
export { cd847, cd847Lod } from "./cd847.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  CD847_DESIGN,
];
