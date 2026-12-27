// The Taiwan Railway's EMD export diesels as designs: the R20 (traR20.ts) and the R100 (traR100.ts). See docs/models/tra-emd.md.

import { DIESEL_LOCO_CATALOG } from "./cd163.ts";
import type { ProceduralDesign } from "./design.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { buildR100, r100Lod } from "./traR100.ts";
import { buildR20, r20Lod } from "./traR20.ts";

// The JS model imports the build functions by name from this module (generator/jsModel.ts).
export { buildR100, buildR20 };
export function traR20Lod(): MeshBuilder {
  return r20Lod();
}
export function traR100Lod(): MeshBuilder {
  return r100Lod();
}

export const TRA_EMD: ProceduralDesign[] = [
  {
    id: "proc-vehicle-tra-r20", title: "TRA R20", build: buildR20, buildLod: traR20Lod, params: [],
    game: { weight: 78, power: 1063, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "tra-r20",
  },
  {
    id: "proc-vehicle-tra-r100", title: "TRA R100", build: buildR100, buildLod: traR100Lod, params: [],
    game: { weight: 78, power: 1230, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "tra-r100",
  },
];
