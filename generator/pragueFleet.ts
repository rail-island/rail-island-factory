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
import { IVECO_URBANWAY } from "./prague/ivecoUrbanway.ts";
import { IVECO_STREETWAY } from "./prague/ivecoStreetway.ts";
import { SOR_NB18 } from "./prague/sorNb18.ts";
import { SKODA_52T } from "./prague/skoda52t.ts";
import { TATRA_T3RP } from "./prague/tatraT3rp.ts";
import { SOLARIS_TROLLINO_24 } from "./prague/solarisTrollino24.ts";

/** The Prague trams, in the order the site lists them. */
export const PRAGUE_TRAM_SPECS: readonly WorldTram[] = [
  TATRA_T3RP,
  SKODA_52T,
];

/** The Prague buses and trolleybuses, in the order the site lists them. */
export const PRAGUE_BUS_SPECS: readonly WorldBus[] = [
  IVECO_URBANWAY,
  IVECO_STREETWAY,
  SOR_NB18,
  SOLARIS_TROLLINO_24,
];

/** Each vehicle's designs with the module that defines it (the build cache's key, generate.ts). */
export const PRAGUE_FAMILIES: ReadonlyArray<{ designs: ProceduralDesign[]; source: string }> = [
  { designs: [worldBusDesign(IVECO_URBANWAY)], source: "prague/ivecoUrbanway.ts" },
  { designs: [worldBusDesign(IVECO_STREETWAY)], source: "prague/ivecoStreetway.ts" },
  { designs: [worldBusDesign(SOR_NB18)], source: "prague/sorNb18.ts" },
  { designs: [worldBusDesign(SOLARIS_TROLLINO_24)], source: "prague/solarisTrollino24.ts" },
  { designs: [tramDesign(SKODA_52T)], source: "prague/skoda52t.ts" },
  { designs: [tramDesign(TATRA_T3RP)], source: "prague/tatraT3rp.ts" },
];

void tramDesign; void worldBusDesign;
