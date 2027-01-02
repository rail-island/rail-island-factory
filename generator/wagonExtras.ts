// The covered wagon, the Vte open wagon and the low loader: their catalog entries. Each has a module of its own.
import { WAGON_CATALOG } from './wagons.ts';
import type { ProceduralDesign } from './design.ts';
import { COVERED_WAGON_PARAMS, LEGACY_COVERED_WAGON_GAME, coveredWagon, coveredWagonLod } from './coveredWagon.ts';
import { heavyWagon, heavyWagonLod } from './uaaiLowLoader.ts';
import { vteWagon, vteWagonLod } from './vteWagon.ts';
export { coveredWagon, coveredWagonLod, heavyWagon, heavyWagonLod, vteWagon, vteWagonLod };

export const WAGON_EXTRAS:ProceduralDesign[]=[
 {id:'veh-legacy-covered-wagon',game:LEGACY_COVERED_WAGON_GAME,title:'Covered Freight Wagon',build:coveredWagon,buildLod:coveredWagonLod,params:COVERED_WAGON_PARAMS,references:'legacy-covered-wagon'},
 {id:'veh-legacy-open-wagon',game:{ weight: 15, power: 0, maxspeed: 100, accel: null },title:'Vte Open Wagon',build:vteWagon,buildLod:vteWagonLod,references:'legacy-open-wagon'},
 {id:'veh-legacy-heavy-wagon',references:'legacy-heavy-wagon',game:{ weight: 49, power: 0, maxspeed: 90, accel: null },title:'Uaaikk Low Loader',build:heavyWagon,buildLod:heavyWagonLod},
].map(d=>({...d,catalog:WAGON_CATALOG}));
