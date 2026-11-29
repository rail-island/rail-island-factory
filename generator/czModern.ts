// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { PRAGUE_M1_DESIGN } from "./pragueMetroM1.ts";
export { pragueMetroM1, pragueMetroM1Lod } from "./pragueMetroM1.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  PRAGUE_M1_DESIGN,
];
