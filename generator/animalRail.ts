// The animal-drawn rail vehicles (docs/models/animal-drawn-vehicles.md): the cars and
// wagons registered here, each drawn in its own module, the team ahead of them the kit's (animalVehicleKit.ts,
// draftAnimals.ts). With the team `none` each is the plain trailer coupled behind.
//
//   veh-animal-rail-budweis-coach  a passenger coach of the Ceske Budejovice - Linz
//                                  horse railway (1832) after the preserved "Hannibal"
//                                  (assets/animal-rail-budweis-coach): a stagecoach
//                                  body hung on C-springs between two hooded outside
//                                  seats, drawn in animalRailBudweisCoach.ts.
//   veh-animal-rail-budweis-wagon  the same railway's open four-wheel goods wagon for
//                                  salt and timber (assets/animal-rail-budweis-wagon),
//                                  drawn in animalRailBudweisWagon.ts.
//   veh-animal-rail-mine-tub       a 600 mm gauge pit tub (assets/animal-rail-mine-tub):
//                                  a steel body with a trough-shaped bottom on a deep
//                                  plate frame, drawn in animalRailMineTub.ts.
//   veh-animal-rail-trolley        a platelayers' / estate trolley on standard gauge
//                                  (assets/animal-rail-trolley), drawn in
//                                  animalRailTrolley.ts.
//
// Axes as every rail vehicle's: metres, +X forward (the team's end), +Y up, +Z to
// the right, the vehicle centred on x 0, the treads on y 0.

import { COACH_CATALOG } from "./csdCoaches.ts";
import type { CatalogFields, ParamValues, ProceduralDesign } from "./design.ts";
import { animalVehicleDesign, buildAnimalVehicle, buildAnimalVehicleLod, type AnimalVehicleSpec } from "./animalVehicleKit.ts";
import { COACH_HITCH, COACH_PALETTE, COACH_REINS, COACH_WHEEL_D, budweisCoachBody, budweisCoachLod } from "./animalRailBudweisCoach.ts";
import { WAGON_HITCH, WAGON_PALETTE, WAGON_WHEEL_D, budweisWagonBody, budweisWagonLod } from "./animalRailBudweisWagon.ts";
import { TUB_HITCH, TUB_PALETTE, TUB_WHEEL_D, mineTubBody, mineTubLod } from "./animalRailMineTub.ts";
import { TROLLEY_HITCH, TROLLEY_PALETTE, TROLLEY_REINS, TROLLEY_WHEEL_D, trolleyBody, trolleyLod } from "./animalRailTrolley.ts";

/** The horse railway's coach: a coach drawn by its team (the Animal chip and pill). */
const ANIMAL_COACH_CATALOG: CatalogFields = { ...COACH_CATALOG, traction: "animal" };
/** Goods and works vehicles: the coaches' fields in the wagon group. */
const WAGON_CATALOG: CatalogFields = { ...ANIMAL_COACH_CATALOG, group: "wagon" };

// ---------------------------------------------------------------------------
// 1. the Budweis-Linz coach "Hannibal" (animalRailBudweisCoach.ts)

const BUDWEIS_COACH: AnimalVehicleSpec = {
  id: "veh-animal-rail-budweis-coach",
  title: "Budweis-Linz Coach",
  kind: "rail",
  catalog: ANIMAL_COACH_CATALOG,
  palette: COACH_PALETTE,
  weight: 1.8,
  maxspeed: 15,
  hitch: COACH_HITCH,
  reins: COACH_REINS,
  body: budweisCoachBody,
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: COACH_WHEEL_D }],
  lod: budweisCoachLod,
  references: "animal-rail-budweis-coach",
};

export const animalRailBudweisCoach = (p?: ParamValues) => buildAnimalVehicle(BUDWEIS_COACH, p);
export const animalRailBudweisCoachLod = (p?: ParamValues) => buildAnimalVehicleLod(BUDWEIS_COACH, p);

// ---------------------------------------------------------------------------
// 2. the Budweis-Linz goods wagon (animalRailBudweisWagon.ts)

const BUDWEIS_WAGON: AnimalVehicleSpec = {
  id: "veh-animal-rail-budweis-wagon",
  title: "Budweis-Linz Goods Wagon",
  kind: "rail",
  catalog: WAGON_CATALOG,
  palette: WAGON_PALETTE,
  weight: 1.0,
  maxspeed: 12,
  hitch: WAGON_HITCH,
  body: budweisWagonBody,
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: WAGON_WHEEL_D }],
  lod: budweisWagonLod,
  references: "animal-rail-budweis-wagon",
};

export const animalRailBudweisWagon = (p?: ParamValues) => buildAnimalVehicle(BUDWEIS_WAGON, p);
export const animalRailBudweisWagonLod = (p?: ParamValues) => buildAnimalVehicleLod(BUDWEIS_WAGON, p);

// ---------------------------------------------------------------------------
// 3. the mine tub (animalRailMineTub.ts)

const MINE_TUB: AnimalVehicleSpec = {
  id: "veh-animal-rail-mine-tub",
  title: "Mine Tub",
  kind: "rail",
  catalog: WAGON_CATALOG,
  palette: TUB_PALETTE,
  weight: 0.35,
  maxspeed: 10,
  hitch: TUB_HITCH,
  body: mineTubBody,
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: TUB_WHEEL_D }],
  lod: mineTubLod,
  references: "animal-rail-mine-tub",
};

export const animalRailMineTub = (p?: ParamValues) => buildAnimalVehicle(MINE_TUB, p);
export const animalRailMineTubLod = (p?: ParamValues) => buildAnimalVehicleLod(MINE_TUB, p);

// ---------------------------------------------------------------------------
// 4. the platelayers' trolley (animalRailTrolley.ts)

const TROLLEY: AnimalVehicleSpec = {
  id: "veh-animal-rail-trolley",
  title: "Platelayers' Trolley",
  kind: "rail",
  catalog: WAGON_CATALOG,
  palette: TROLLEY_PALETTE,
  weight: 0.45,
  maxspeed: 20,
  hitch: TROLLEY_HITCH,
  reins: TROLLEY_REINS,
  body: trolleyBody,
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: TROLLEY_WHEEL_D }],
  lod: trolleyLod,
  references: "animal-rail-trolley",
};

export const animalRailTrolley = (p?: ParamValues) => buildAnimalVehicle(TROLLEY, p);
export const animalRailTrolleyLod = (p?: ParamValues) => buildAnimalVehicleLod(TROLLEY, p);

/** The animal-drawn rail vehicles. */
export const ANIMAL_RAIL: readonly ProceduralDesign[] = [
  animalVehicleDesign(BUDWEIS_COACH, { build: animalRailBudweisCoach, buildLod: animalRailBudweisCoachLod }),
  animalVehicleDesign(BUDWEIS_WAGON, { build: animalRailBudweisWagon, buildLod: animalRailBudweisWagonLod }),
  animalVehicleDesign(MINE_TUB, { build: animalRailMineTub, buildLod: animalRailMineTubLod }),
  animalVehicleDesign(TROLLEY, { build: animalRailTrolley, buildLod: animalRailTrolleyLod }),
];
