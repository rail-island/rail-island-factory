// The Prague fleet (docs/models/prague-fleet.md): the trams and city buses and
// trolleybuses Prague runs today that no other module models, each in its own
// module under generator/prague/ (so a change to one rebuilds only its own
// models), on the world tram kit (worldTramKit.ts) or the world bus kit
// (worldBusKit.ts). The ids are stored in the game's saved maps: never rename one.
//
// A new vehicle adds its module's spec to PRAGUE_TRAM_SPECS or PRAGUE_BUS_SPECS,
// and its module to PRAGUE_FAMILIES.

import type { ProceduralDesign } from "./design.ts";
import { tramDesign, type WorldTram } from "./worldTramShapes.ts";
import { worldBusDesign, type WorldBus } from "./worldBuses.ts";
import { SKODA_52T } from "./prague/skoda52t.ts";

/** The Prague trams, in the order the site lists them. */
export const PRAGUE_TRAM_SPECS: readonly WorldTram[] = [
  SKODA_52T,
];

/** The Prague buses and trolleybuses, in the order the site lists them. */
export const PRAGUE_BUS_SPECS: readonly WorldBus[] = [
];

/** Each vehicle's designs with the module that defines it (the build cache's key, generate.ts). */
export const PRAGUE_FAMILIES: ReadonlyArray<{ designs: ProceduralDesign[]; source: string }> = [
  { designs: [tramDesign(SKODA_52T)], source: "prague/skoda52t.ts" },
];

void tramDesign; void worldBusDesign;
