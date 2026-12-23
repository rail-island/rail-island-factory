// The procedural ships: a Baltic cruise ferry (drawn in cruiseFerry.ts), a Soviet Kometa
// hydrofoil (kometa.ts) and the Lake Constance boat Seegold (seegold.ts), modelled on the
// photos in assets/<folder>/ and standing in for the hand-authored GLBs of the same names in
// the webapp's model database (rail-island-webapp db/ships/glb). See docs/models/ships.md.
//
// Each design keeps its reference's axes, bow direction and bounding box,
// because the webapp's ships.meta.json entry (yaw, draftFrac) was measured off
// that model: the cruise ferry and the hydrofoil lie along +X with the bow at
// +X, the passenger ferry along +Z with the bow at +Z; all float with the keel
// (or the foils) on y = 0 and are centred on the beam. Units are metres. The ids
// are stored in the game's saved maps, so a design is never renamed once shipped.

import type { CatalogFields, ProceduralDesign } from "./design.ts";
import { hydrofoilFerry, hydrofoilFerryLod } from "./kometa.ts";
import { cruiseFerry, cruiseFerryLod } from "./cruiseFerry.ts";
import { passengerFerry, passengerFerryLod } from "./seegold.ts";

// the JS model bundles take a design's builders from this module (jsModel.ts)
export { cruiseFerry, cruiseFerryLod, passengerFerry, passengerFerryLod };

/** The catalog fields of the family (meta.json, catalog.ts); a design may override the scale. */
export const SHIP_CATALOG: CatalogFields = {
  category: "Ships",
  group: "ship",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

// the standalone JS models are built from this module's exports
export { hydrofoilFerry, hydrofoilFerryLod };

/** Every design of the family, by catalog id; `references` is the folder of its source photos under assets/. */
export const SHIPS: ProceduralDesign[] = [
  { id: "proc-vehicle-cruise-ferry", game: { weight: 220, power: 1600, maxspeed: 40, accel: 0.5, draftFrac: 0.17 }, title: "Cruise Ferry", build: cruiseFerry, buildLod: cruiseFerryLod, references: "cruise-ferry", catalog: { ...SHIP_CATALOG, yaw:180 } },
  { id: "proc-vehicle-hydrofoil-ferry", game: { weight: 30, power: 600, maxspeed: 70, accel: 1.5, draftFrac: 0.28 }, title: "Hydrofoil Ferry", build: hydrofoilFerry, buildLod: hydrofoilFerryLod, references: "hydrofoil-ferry", catalog: { ...SHIP_CATALOG, yaw:180 } },
  { id: "proc-vehicle-passenger-ferry", game: { weight: 60, power: 400, maxspeed: 28, accel: 0.9, draftFrac: 0.15 }, title: "Passenger Ferry", build: passengerFerry, buildLod: passengerFerryLod, references: "passenger-ferry", catalog: { ...SHIP_CATALOG, yaw:270 } },
];
