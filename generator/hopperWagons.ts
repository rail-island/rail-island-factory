// The open hopper wagons transferred from vlakosimdb (listed with the other freight wagons in
// freightWagons.ts), each in its own module, drawn from photographs: the Faccs ballast hopper
// (faccsHopper.ts), the Falls coal hopper (fallsHopper.ts) and the Wap, the CSD name of the Falls
// type (wapHopper.ts). Their loads -- a heap of coal, iron ore, grain, stone or sand -- are hidden
// load parts (loadKit.ts, docs/models/loads.md). See docs/models/freight-wagons.md.

import type { MaterialSpec } from "./meshBuilder.ts";

/** A livery of a hopper: its parameter value, title, vlakosimdb folder and paints. */
export interface HopperLivery {
  value: string;
  title: string;
  source: string;
  paint: Record<string, MaterialSpec>;
}

export { FACCS_LIVERIES, FACCS_PARAMS, faccsHopperWagon, faccsHopperWagonLod } from "./faccsHopper.ts";
export { FALLS_LIVERIES, FALLS_PARAMS, fallsHopperWagon, fallsHopperWagonLod } from "./fallsHopper.ts";
export { wapHopperWagon, wapHopperWagonLod } from "./wapHopper.ts";
