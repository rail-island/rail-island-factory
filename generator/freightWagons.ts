// The container, flat, sliding-wall and covered hopper wagons transferred from
// vlakosimdb, and (from hopperWagons.ts) the open hoppers -- seven designs:
//
//   veh-sqns-container-wagon      n_sqns, n_sqns-full#1           load: a Maersk box (goods)
//   veh-pao-flat-wagon            n_pao-full#1, n_pao-full#2      loads: steel tubes, logs, cable reels, lumber, cement
//   veh-habis-sliding-wall-wagon  n_habis_tw1, n_habis_tw2        `livery`: tw1, tw2
//   veh-hadgs-hopper-wagon        n_hadgs                         fixed
//   veh-faccs-hopper-wagon        n_faccs, viamont_faccs          `livery`: cd, viamont
//   veh-falls-hopper-wagon        n_falls, sd_falls, viamont_falls `livery`: cd, sd, viamont
//   veh-wap-hopper-wagon          n_wap-full#2                    loads: coal, iron ore, grain, stone, sand
//
// Each follows its simplemodel's XML clip shapes and the native BMPs at 0.1 m a
// pixel (assets/wagon-<name>/native/<key>/landmarks.json). Source coordinates
// are the JT7 ones: x along the wagon from 0, y up from the rail, +z the side
// the native z_dec (or the sixth colorize direction) paints; the model is
// (x - centre, y, z) with the centre midway between the buffer heads.
// See docs/models/freight-wagons.md.

import { type MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { WAGON_CATALOG } from "./wagons.ts";
import { Wagon } from "./wagonParts.ts";
import { faccsHopperWagon, fallsHopperWagon, wapHopperWagon, faccsHopperWagonLod, fallsHopperWagonLod, wapHopperWagonLod, FACCS_PARAMS, FALLS_PARAMS } from "./hopperWagons.ts";
import { HABIS_PARAMS, habisSlidingWallWagon, habisSlidingWallWagonLod } from "./habisWagon.ts";
import { paoFlatWagon, paoFlatWagonLod } from "./paoWagon.ts";
import { sqnsContainerWagon, sqnsContainerWagonLod } from "./sqnsWagon.ts";
import { hadgsHopperWagon, hadgsHopperWagonLod } from "./hadgsWagon.ts";

export { faccsHopperWagon, fallsHopperWagon, wapHopperWagon, faccsHopperWagonLod, fallsHopperWagonLod, wapHopperWagonLod } from "./hopperWagons.ts";
export { HABIS_PARAMS, habisSlidingWallWagon, habisSlidingWallWagonLod } from "./habisWagon.ts";
export { paoFlatWagon, paoFlatWagonLod } from "./paoWagon.ts";
export { SQNS_PINS, sqnsContainerWagon, sqnsContainerWagonLod } from "./sqnsWagon.ts";
export { hadgsHopperWagon, hadgsHopperWagonLod } from "./hadgsWagon.ts";

/** A wagon design: id, title, builder, parameters and its reference folder (assets/<folder>/). */
interface FreightDesign {
  id: string;
  title: string;
  folder: string;
  build: (params?: ParamValues) => MeshBuilder;
  /** Its distant model (lodSteam.ts). */
  buildLod: (params?: ParamValues) => MeshBuilder;
  params?: readonly ParamSpec[];
  /** What the game needs of it beyond its geometry (design.ts GameProperties). */
  game: GameProperties;
}

const DESIGNS: readonly FreightDesign[] = [
  { id: "proc-vehicle-sqns-container-wagon", game: { weight: 25, power: 0, maxspeed: 120, accel: null }, title: "Sqns Container Wagon", folder: "wagon-sqns", build: sqnsContainerWagon, buildLod: sqnsContainerWagonLod },
  { id: "proc-vehicle-pao-flat-wagon", game: { weight: 20, power: 0, maxspeed: 120, accel: null }, title: "Pao Flat Wagon", folder: "wagon-pao", build: paoFlatWagon, buildLod: paoFlatWagonLod },
  { id: "proc-vehicle-habis-sliding-wall-wagon", game: { weight: 50, power: 0, maxspeed: 160, accel: null }, title: "Habis Sliding-Wall Wagon", folder: "wagon-habis", build: habisSlidingWallWagon, buildLod: habisSlidingWallWagonLod, params: HABIS_PARAMS },
  { id: "proc-vehicle-hadgs-hopper-wagon", game: { weight: 25, power: 0, maxspeed: 120, accel: null }, title: "Hadgs Covered Hopper Wagon", folder: "wagon-hadgs", build: hadgsHopperWagon, buildLod: hadgsHopperWagonLod },
  { id: "proc-vehicle-faccs-hopper-wagon", game: { weight: 38, power: 0, maxspeed: 90, accel: null }, title: "Faccs Hopper Wagon", folder: "wagon-faccs", build: faccsHopperWagon, buildLod: faccsHopperWagonLod, params: FACCS_PARAMS },
  { id: "proc-vehicle-falls-hopper-wagon", game: { weight: 37, power: 0, maxspeed: 90, accel: null }, title: "Falls Hopper Wagon", folder: "wagon-falls", build: fallsHopperWagon, buildLod: fallsHopperWagonLod, params: FALLS_PARAMS },
  { id: "proc-vehicle-wap-hopper-wagon", game: { weight: 37, power: 0, maxspeed: 90, accel: null }, title: "Wap Hopper Wagon", folder: "wagon-wap", build: wapHopperWagon, buildLod: wapHopperWagonLod },
];

/** Every freight wagon design of this family, in catalog order. The ids are stored in saved maps. */
export const FREIGHT_WAGONS: readonly ProceduralDesign[] = DESIGNS.map((w) => ({
  id: w.id,
  title: w.title,
  build: w.build,
  buildLod: w.buildLod,
  game: w.game,
  catalog: WAGON_CATALOG,
  references: w.folder,
  ...(w.params ? { params: w.params } : {}),
}));

