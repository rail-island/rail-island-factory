// The procedurally authored vehicles: road vehicles built from the same mesh
// builder as the skyscrapers, mostly from sweeps -- a side profile pushed
// across the vehicle, a wheel pushed along its axle. See docs/models/vehicles.md.
//
// Modelled in metres: +X forward, +Y up, +Z to the vehicle's right, wheels
// standing on y = 0, centred on z = 0. The ids are stored in the game's saved
// maps, so a design is never renamed once shipped.

import type { CatalogFields, GameProperties, ProceduralDesign } from "./design.ts";
import { americanTruck, americanTruckLod } from "./americanTruck.ts";
import { CD150_PARAMS, cd150, cd150Lod } from "./cd150.ts";
import { CD230_PARAMS, cd230, cd230Lod } from "./cd230.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { CD163_PARAMS, CD263_PARAMS, cd163, cd163Lod, cd263, cd263Lod } from "./cd163Family.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { COACH_DESIGNS } from "./coachTransfers.ts";
import { WAGON_CATALOG, WAGON_DESIGNS } from "./wagons.ts";
import { COACH_LODS } from "./lodClassic.ts";

// re-exported: a design's JS bundle imports its build function from this module
export { americanTruck, americanTruckLod };
export { cd163, cd163Lod, cd263, cd263Lod };
export { cd150, cd150Lod } from "./cd150.ts";
export { cd230, cd230Lod } from "./cd230.ts";
export { csdClassicGreenCoach, csdBalm, csdBam, csdBdmtee, csdBe31, csdBi20, csdDsk } from "./csdCoaches.ts";
export { bmoCoach } from "./bmoCoach.ts";
export {
  csdClassicGreenCoachLod, csdBalmLod, csdBamLod, csdBdmteeLod, csdBe31Lod, csdBi20Lod, csdDskLod, bmoCoachLod, cdGreenWhiteCoachLod,
} from "./lodClassic.ts";
export { cdGreenWhiteCoach } from "./cdGreenWhiteCoach.ts";
export {
  nasFlatWagon, uaOpenWagon, easOpenWagon, rajHopperWagon,
  nasFlatWagonLod, uaOpenWagonLod, easOpenWagonLod, rajHopperWagonLod,
} from "./wagons.ts";
export { rahTankWagon, rahTankWagonLod } from "./rahTankWagon.ts";

/**
 * The game-catalog fields every procedural vehicle shares, written into each
 * one's entry of vehicles.meta.json (catalog.ts).
 */
export const VEHICLE_CATALOG: CatalogFields = {
  category: "Road vehicles",
  group: "truck",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_150_GAME: GameProperties = {
  weight: 84,
  power: 4000,
  maxspeed: 140,
  accel: null,
  variants: [
    { params: { livery: "cd151Cez" }, maxspeed: 160 },
    { params: { livery: "cd151" }, weight: 87, maxspeed: 160 },
    { params: { livery: "zsr350No001" }, weight: 87, maxspeed: 160 },
    { params: { livery: "zsr350No002" }, weight: 87, maxspeed: 160 },
    { params: { livery: "zsr350No003" }, weight: 87, maxspeed: 160 },
    { params: { livery: "zsr350No004" }, weight: 87, maxspeed: 160 },
    { params: { livery: "zsr350" }, weight: 87, maxspeed: 160 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_163_GAME: GameProperties = {
  weight: 85,
  power: 3480,
  maxspeed: 120,
  accel: null,
  variants: [
    { params: { livery: "cd162No022" }, maxspeed: 140 },
    { params: { livery: "cd162" }, maxspeed: 140 },
    { params: { livery: "regiojet" }, maxspeed: 140 },
    { params: { livery: "cdBlue" }, maxspeed: 140 },
    { params: { livery: "cd362No054" }, power: 3060, maxspeed: 140 },
    { params: { livery: "cd362" }, weight: 87, power: 3060, maxspeed: 140 },
    { params: { livery: "cd363No009" }, weight: 87, power: 3060 },
    { params: { livery: "cd363No037" }, weight: 87, power: 3060 },
    { params: { livery: "cd363No044" }, power: 3060 },
    { params: { livery: "cd363" }, weight: 86, power: 3060 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_230_GAME: GameProperties = {
  weight: 85,
  power: 3080,
  maxspeed: 110,
  accel: null,
  variants: [
    { params: { livery: "cd240No047" }, maxspeed: 120 },
    { params: { livery: "cd240" }, maxspeed: 120 },
    { params: { livery: "cd242" }, weight: 84, power: 2472, maxspeed: 120 },
    { params: { livery: "cd242Blue" }, weight: 84, power: 2472, maxspeed: 120 },
    { params: { livery: "cd340" }, maxspeed: 120 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_263_GAME: GameProperties = {
  weight: 85,
  power: 3060,
  maxspeed: 120,
  accel: null,
  variants: [
    { params: { livery: "cd371No002" }, weight: 86, power: 3080, maxspeed: 160 },
    { params: { livery: "cd371No005" }, weight: 84, power: 3080, maxspeed: 160 },
    { params: { livery: "cd371Blue" }, weight: 86, power: 3080, maxspeed: 160 },
    { params: { livery: "cd372" }, weight: 82 },
    { params: { livery: "db180" }, weight: 86 },
    { params: { livery: "dbAg180" }, weight: 86 },
  ],
};

/** Every procedural vehicle, by catalog id. The ids are stored in saved maps. */
// Built by a function marked pure: a model's JS bundle imports its build function
// through this module, and esbuild keeps a module-level spread or call it cannot
// prove pure with everything it reaches -- every locomotive here in a coach's bundle.
export const VEHICLES: ProceduralDesign[] = /* @__PURE__ */ (() => [
  { id: "proc-vehicle-american-truck", game: { weight: 36, power: 375, maxspeed: 90, accel: null }, title: "American Truck", build: americanTruck, buildLod: americanTruckLod, references: "american-truck" },
  { id: "proc-vehicle-cd-150", game: CD_150_GAME, title: "CD 150 / 151 / ZSR 350", build: cd150, buildLod: cd150Lod, params: CD150_PARAMS, catalog: ELECTRIC_LOCO_CATALOG, references: "cd-150" },
  { id: "proc-vehicle-cd-163", game: CD_163_GAME, title: "CD 163 / 363", build: cd163, buildLod: cd163Lod, params: CD163_PARAMS, catalog: ELECTRIC_LOCO_CATALOG, references: "cd-163" },
  { id: "proc-vehicle-cd-230", game: CD_230_GAME, title: "CD 230 / 240 / 340", build: cd230, buildLod: cd230Lod, params: CD230_PARAMS, catalog: ELECTRIC_LOCO_CATALOG, references: "cd-230" },
  { id: "proc-vehicle-cd-263", game: CD_263_GAME, title: "CD 263 / 371 / 372", build: cd263, buildLod: cd263Lod, params: CD263_PARAMS, catalog: ELECTRIC_LOCO_CATALOG, references: "cd-263" },
  ...COACH_DESIGNS.map((c): ProceduralDesign => ({ id: c.id, title: c.title, build: c.build, buildLod: COACH_LODS[c.id], game: c.game, catalog: COACH_CATALOG, references: c.folder, ...(c.params ? { params: c.params } : {}) })),
  ...WAGON_DESIGNS.map((w): ProceduralDesign => ({ id: w.id, title: w.title, build: w.build, buildLod: w.buildLod, game: w.game, catalog: WAGON_CATALOG, references: w.moreFolders ? [w.folder, ...w.moreFolders] : w.folder, ...(w.params ? { params: w.params } : {}) })),
])();
