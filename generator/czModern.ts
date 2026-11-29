// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { CD640_DESIGN, CD650_DESIGN, CD660_DESIGN } from "./skoda7ev.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  CD640_DESIGN, CD650_DESIGN, CD660_DESIGN,
];
