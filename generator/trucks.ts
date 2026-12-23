// The procedural European trucks, each in its own module: the MAN TGA with its
// reefer box semi-trailer in manTgaReefer.ts, the concrete mixer in
// manTgsMixer.ts, the MAN cistern semi-truck in manTgsTanker.ts. See
// docs/models/trucks.md.
//
// Each design reproduces the hand-authored GLB of the same name in the webapp's
// model database (rail-island-webapp db/trucks/glb/), procedurally: the same
// axes, about the same bounding box (test/referenceModels.test.ts), the same
// look, refined from the photos in assets/<name>/. Modelled in metres: +X
// forward (the nose), +Y up, the wheels standing on y = 0, centred on z = 0.
//
// The two semi-trucks are articulated: a "truck" part and a "trailer" part,
// divided at the king pin on the fifth wheel's top, which the trailer's node
// turns about (MeshBuilder.part). Every
// steered wheel is a part of its own inside the tractor's node,
// named in the rig the game turns them by (rig.ts, docs/models/vehicle-rig.md).
// The ids are stored in the game's saved maps, so a design is never renamed
// once shipped.

import type { CatalogFields, ProceduralDesign } from "./design.ts";
import { mixerTruck, mixerTruckLod } from "./manTgsMixer.ts";
export { mixerTruck, mixerTruckLod } from "./manTgsMixer.ts";
import { cisternSemiTruck, cisternSemiTruckLod } from "./manTgsTanker.ts";
export { cisternSemiTruck, cisternSemiTruckLod } from "./manTgsTanker.ts";
import { reeferSemiTruck, reeferSemiTruckLod } from "./manTgaReefer.ts";
export { reeferSemiTruck, reeferSemiTruckLod } from "./manTgaReefer.ts";

/** The catalog fields of the family (meta.json, catalog.ts); a design may override the scale. */
export const TRUCK_CATALOG: CatalogFields = {
  category: "Road vehicles",
  group: "truck",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** Every design of the family, by catalog id; `references` is the folder of its source photos under assets/. */
export const TRUCKS: ProceduralDesign[] = [
  { id: "proc-vehicle-cistern-semi-truck", game: { weight: 34, power: 330, maxspeed: 85, accel: null }, title: "Cistern Semi-Truck", build: cisternSemiTruck, buildLod: cisternSemiTruckLod, references: "cistern-semi-truck", catalog: TRUCK_CATALOG },
  { id: "proc-vehicle-mixer-truck", game: { weight: 32, power: 300, maxspeed: 80, accel: null }, title: "Concrete Mixer Truck", build: mixerTruck, buildLod: mixerTruckLod, references: "mixer-truck", catalog: TRUCK_CATALOG },
  { id: "proc-vehicle-reefer-semi-truck", game: { weight: 30, power: 330, maxspeed: 90, accel: null }, title: "Reefer Semi-Truck", build: reeferSemiTruck, buildLod: reeferSemiTruckLod, references: "reefer-semi-truck", catalog: TRUCK_CATALOG },
];
