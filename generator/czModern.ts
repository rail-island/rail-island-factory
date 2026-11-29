// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { METRANS_SGGMRSS } from "./metransSggmrss.ts";

// the game bundle imports each design's builders from this registry (its source module)
export { metransSggmrss, metransSggmrssLod } from "./metransSggmrss.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  METRANS_SGGMRSS,
];
