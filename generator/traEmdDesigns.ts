// The Taiwan Railway's EMD export diesels as designs: the R20 (traR20.ts) and the R100 (traR100.ts). See docs/models/tra-emd.md.

import { DIESEL_LOCO_CATALOG } from "./cd163.ts";
import type { ProceduralDesign } from "./design.ts";
import { buildR100, r100Lod } from "./traR100.ts";
import { buildR20, r20Lod } from "./traR20.ts";

export const TRA_EMD: ProceduralDesign[] = [
  {
    id: "proc-vehicle-tra-r20", title: "TRA R20", build: () => buildR20(), buildLod: () => r20Lod(), params: [],
    game: { weight: 78, power: 1063, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "tra-r20",
  },
  {
    id: "proc-vehicle-tra-r100", title: "TRA R100", build: () => buildR100(), buildLod: () => r100Lod(), params: [],
    game: { weight: 78, power: 1230, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "tra-r100",
  },
];
