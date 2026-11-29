// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { REGIOJET_ASTRA_COACH } from "./regiojetAstraCoach.ts";
export { regiojetAstraCoach, regiojetAstraCoachLod } from "./regiojetAstraCoach.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  REGIOJET_ASTRA_COACH,
];
