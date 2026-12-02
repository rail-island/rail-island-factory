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
import { SOR_NS18 } from "./prague/sorNs18.ts";
import { SOR_BN12 } from "./prague/sorBn12.ts";
import { SOR_NS12 } from "./prague/sorNs12.ts";
import { SOR_ICN95 } from "./prague/sorIcn95.ts";
import { SOLARIS_URBINO_10 } from "./prague/solarisUrbino10.ts";
import { SKODA_52T } from "./prague/skoda52t.ts";
import { TATRA_T3RP } from "./prague/tatraT3rp.ts";
import { SKODA_36BB } from "./prague/skoda36bb.ts";
import { SOLARIS_TROLLINO_24 } from "./prague/solarisTrollino24.ts";
import { BOZANKAYA_SNG12T } from "./prague/bozankayaSng12t.ts";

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
  SOR_NS18,
  SOR_BN12,
  SOR_NS12,
  SKODA_36BB,
  SOR_ICN95,
  SOLARIS_TROLLINO_24,
  SOLARIS_URBINO_10,
  BOZANKAYA_SNG12T,
];

/** Each vehicle's designs with the module that defines it (the build cache's key, generate.ts). */
export const PRAGUE_FAMILIES: ReadonlyArray<{ designs: ProceduralDesign[]; source: string }> = [
  { designs: [worldBusDesign(IVECO_URBANWAY)], source: "prague/ivecoUrbanway.ts" },
  { designs: [worldBusDesign(IVECO_STREETWAY)], source: "prague/ivecoStreetway.ts" },
  { designs: [worldBusDesign(SOR_NB18)], source: "prague/sorNb18.ts" },
  { designs: [worldBusDesign(SOR_NS18)], source: "prague/sorNs18.ts" },
  { designs: [worldBusDesign(SOR_BN12)], source: "prague/sorBn12.ts" },
  { designs: [worldBusDesign(SOR_NS12)], source: "prague/sorNs12.ts" },
  { designs: [worldBusDesign(SKODA_36BB)], source: "prague/skoda36bb.ts" },
  { designs: [worldBusDesign(SOR_ICN95)], source: "prague/sorIcn95.ts" },
  { designs: [worldBusDesign(SOLARIS_TROLLINO_24)], source: "prague/solarisTrollino24.ts" },
  { designs: [worldBusDesign(SOLARIS_URBINO_10)], source: "prague/solarisUrbino10.ts" },
  { designs: [tramDesign(SKODA_52T)], source: "prague/skoda52t.ts" },
  { designs: [tramDesign(TATRA_T3RP)], source: "prague/tatraT3rp.ts" },
  { designs: [worldBusDesign(BOZANKAYA_SNG12T)], source: "prague/bozankayaSng12t.ts" },
];

void tramDesign; void worldBusDesign;
