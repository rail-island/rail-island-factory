// North American freight cars and the San Francisco cable car: a cupola
// caboose, a 50 ft boxcar and a double-stack well car (its two containers a
// hidden load part, reaching the US double-stack gauge), and the Powell Street
// cable car. Each is drawn in its own module; here they are registered.
// See docs/models/us-freight.md.

import type { GameProperties, ProceduralDesign } from "./design.ts";
import { WAGON_CATALOG } from "./wagons.ts";
import { TRAM_CATALOG } from "./trams.ts";
import { boxcar, boxcarLod, BOXCAR_LENGTH, BOXCAR_PARAMS } from "./usBoxcar.ts";
import { caboose, cabooseLod, CABOOSE_LENGTH, CABOOSE_PARAMS } from "./usCaboose.ts";
import { wellCar, wellCarLod, WELL_LENGTH } from "./usWellCar.ts";
import { cableCar, cableCarLod, CABLE_CAR_LENGTH, CABLE_CAR_LENGTHS, CABLE_CAR_PARAMS } from "./sfCableCar.ts";

// The cupola caboose is drawn in usCaboose.ts, the San Francisco cable cars in sfCableCar.ts.
export { caboose, cabooseLod, CABOOSE_LENGTH, CABOOSE_PARAMS };
export { cableCar, cableCarLod, CABLE_CAR_LENGTH, CABLE_CAR_LENGTHS, CABLE_CAR_PARAMS };

// The 50 ft boxcar is drawn in usBoxcar.ts.
export { boxcar, boxcarLod, BOXCAR_LENGTH, BOXCAR_PARAMS };

// The double-stack well car is drawn in usWellCar.ts, its containers in usWellCarLoad.ts.
export { wellCar, wellCarLod, WELL_LENGTH };

// ---------------------------------------------------------------------------

const wagonGame = (weight: number, variants: GameProperties["variants"] = []): GameProperties => ({ weight, power: 0, maxspeed: 113, accel: null, ...(variants.length ? { variants } : {}) });

export const US_FREIGHT: ProceduralDesign[] = [
  { id: "proc-vehicle-us-caboose", title: "Cupola caboose", build: caboose, buildLod: cabooseLod, params: CABOOSE_PARAMS, finishParams: ["livery"], game: wagonGame(22), catalog: WAGON_CATALOG, loadingGauge: "us", references: "us-caboose" },
  { id: "proc-vehicle-us-boxcar", title: "50 ft boxcar", build: boxcar, buildLod: boxcarLod, params: BOXCAR_PARAMS, finishParams: ["livery"], game: wagonGame(30), catalog: WAGON_CATALOG, loadingGauge: "us", references: "us-boxcar" },
  { id: "proc-vehicle-us-well-car", title: "Double-stack well car", build: wellCar, buildLod: wellCarLod, game: wagonGame(22), catalog: WAGON_CATALOG, loadingGauge: "usDoubleStack", references: "us-well-car" },
  { id: "proc-vehicle-sf-cable-car", title: "San Francisco cable car", build: cableCar, buildLod: cableCarLod, params: CABLE_CAR_PARAMS, game: { weight: 7, power: 40, maxspeed: 15, accel: null }, catalog: { ...TRAM_CATALOG, traction: "cable" }, loadingGauge: "us", references: "sf-cable-car" },
];
