// The steam locomotives transferred from vlakosimdb (db/train/loco/steam): each
// a LocoSpec (steamLoco.ts) measured from the vehicle's model/index.xml clip
// polygons and its z_both.bmp side view (0.1 m a pixel), with wheel diameters
// and lengths checked against the class's published dimensions. A locomotive
// that runs with a tender is one design with a `unit` parameter: the locomotive
// (the default, the exported GLB) or its tender. See
// docs/models/steam-locomotives.md.
//
// Source x runs from the front buffer rearward; the model is +X forward, centred
// between the buffer heads.

import type { CatalogFields, GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { resolveParams } from "./design.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { csd386Far, csd386Spec } from "./csd386.ts";
import { csd433LodSpec, csd433Spec } from "./csd433.ts";
import { csd475LodSpec, csd475Spec } from "./csd475.ts";
import { csd456LodSpec, csd456Spec } from "./csd456.ts";
import { csd477LodSpec, csd477Spec } from "./csd477.ts";
import { csd498LodSpec, csd498Spec } from "./csd498.ts";
import { csd556LodSpec, csd556Spec } from "./csd556.ts";
import { csdM112LodSpec, csdM112Spec } from "./csdM112.ts";
import { csd636Engine, csd636EngineLod } from "./csd636.ts";
import { csd636TenderLod, csd636TenderSpec } from "./csd636Tender.ts";

/** The catalog fields of the steam locomotives and tenders. */
export const STEAM_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "loco",
  traction: "steam",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** A steam railcar's: a powered unit that carries passengers, filed with the units. */
export const STEAM_RAILCAR_CATALOG: CatalogFields = { ...STEAM_CATALOG, group: "unit" };

/** The `unit` parameter of a locomotive with a tender. */
export const UNIT_PARAM: ParamSpec = {
  name: "unit",
  title: "Unit",
  default: "locomotive",
  values: [
    { value: "locomotive", title: "Locomotive" },
    { value: "tender", title: "Tender" },
  ],
};

// --- CSD 433.0 -----------------------------------------------------------------
//
// Redrawn from photographs in csd433.ts: the default is 433.049 of the Luzna museum,
// "redLining" 433.001 of Brno.

export const CSD433_PARAMS: readonly ParamSpec[] = [
  {
    name: "livery",
    title: "Livery",
    default: "black",
    values: [
      { value: "black", title: "Black" },
      { value: "redLining", title: "Red lining" },
    ],
  },
];

export function csd433(params?: ParamValues): MeshBuilder {
  return buildLoco(csd433Spec(resolveParams(CSD433_PARAMS, params).livery!));
}


/** A design with a `unit` parameter: the locomotive (default) or its tender. */
function withTender(loco: () => LocoSpec, tender: () => LocoSpec, params?: ParamValues): MeshBuilder {
  return buildLoco(resolveParams([UNIT_PARAM], params).unit === "tender" ? tender() : loco());
}

// --- CSD 456.0 "Krasin" (csd456.ts) ---------------------------------------------

export function csd456(): MeshBuilder {
  return buildLoco(csd456Spec());
}

// --- CSD 477.0 "Papousek" (csd477.ts) -------------------------------------------

export function csd477(): MeshBuilder {
  return buildLoco(csd477Spec());
}

// --- CSD 475.1 "Slechticna" --------------------------------------------------------
//
// Redrawn from photographs in its own module (csd475.ts, csd475Tender.ts).

// --- CSD 498.1 "Albatros" ----------------------------------------------------------
//
// Redrawn from photographs and a dimensioned drawing in its own module (csd498.ts,
// csd498Tender.ts).

// --- CSD 556.0 "Stokr" ---------------------------------------------------------------
//
// Redrawn from photographs in its own module (csd556.ts).

// --- CSD 636 Mallet ---------------------------------------------------------------------
//
// Redrawn from the class's drawing and photographs in its own modules (csd636.ts,
// csd636Tender.ts).

// --- CSD M 112.0 -------------------------------------------------------------------------
//
// Redrawn from photographs in its own module (csdM112.ts).

// named functions: a design's JS bundle imports its builder by name
export function csd475(params?: ParamValues): MeshBuilder {
  return withTender(() => csd475Spec("locomotive"), () => csd475Spec("tender"), params);
}
export function csd498(params?: ParamValues): MeshBuilder {
  return withTender(() => csd498Spec("locomotive"), () => csd498Spec("tender"), params);
}
export function csd556(params?: ParamValues): MeshBuilder {
  return withTender(() => csd556Spec("locomotive"), () => csd556Spec("tender"), params);
}
export function csd636(params?: ParamValues): MeshBuilder {
  return withTender(csd636Engine, csd636TenderSpec, params);
}
export function csd386(params?: ParamValues): MeshBuilder {
  return withTender(() => csd386Spec("locomotive"), () => csd386Spec("tender"), params);
}

export function csdM112(): MeshBuilder {
  return buildLoco(csdM112Spec());
}

// the distant models (lodSteam.ts): one adapter reading each design's spec
export function csd433Lod(params?: ParamValues): MeshBuilder {
  return steamLocoLod(csd433LodSpec(resolveParams(CSD433_PARAMS, params).livery!));
}
export function csd456Lod(): MeshBuilder {
  return steamLocoLod(csd456LodSpec());
}
export function csd475Lod(params?: ParamValues): MeshBuilder {
  return steamLocoLod(csd475LodSpec(resolveParams([UNIT_PARAM], params).unit!));
}
export function csd477Lod(): MeshBuilder {
  return steamLocoLod(csd477LodSpec());
}
export function csd498Lod(params?: ParamValues): MeshBuilder {
  return steamLocoLod(csd498LodSpec(resolveParams([UNIT_PARAM], params).unit!));
}
export function csd556Lod(params?: ParamValues): MeshBuilder {
  return steamLocoLod(csd556LodSpec(resolveParams([UNIT_PARAM], params).unit!));
}
export function csd636Lod(params?: ParamValues): MeshBuilder {
  return steamLocoLod(resolveParams([UNIT_PARAM], params).unit === "tender" ? csd636TenderLod() : csd636EngineLod());
}
export function csd386Lod(params?: ParamValues): MeshBuilder {
  return csd386Far(resolveParams([UNIT_PARAM], params).unit!);
}
export function csdM112Lod(): MeshBuilder {
  return steamLocoLod(csdM112LodSpec());
}

/** Every steam design: id, title, builder, parameters and its reference folder. */
export interface SteamDesign {
  id: string;
  title: string;
  folder: string;
  build: (params?: ParamValues) => MeshBuilder;
  /** Its distant model (lodSteam.ts). */
  buildLod: (params?: ParamValues) => MeshBuilder;
  params?: readonly ParamSpec[];
  /** A railcar (powered, carries passengers): filed under the units, not the locomotives. */
  railcar?: boolean;
  /** What the game needs of it beyond its geometry (design.ts GameProperties). */
  game: GameProperties;
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_433_0_GAME: GameProperties = {
  weight: 55,
  power: 500,
  maxspeed: 60,
  accel: null,
  variants: [
    { params: { livery: "redLining" }, weight: 75 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_475_1_GAME: GameProperties = {
  weight: 109,
  power: 1750,
  maxspeed: 100,
  accel: null,
  variants: [
    { params: { unit: "tender" }, weight: 60, power: 0 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_498_1_GAME: GameProperties = {
  weight: 150,
  power: 1200,
  maxspeed: 120,
  accel: null,
  variants: [
    { params: { unit: "tender" }, weight: 30, power: 0 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_556_0_GAME: GameProperties = {
  weight: 125,
  power: 1500,
  maxspeed: 80,
  accel: null,
  variants: [
    { params: { unit: "tender" }, weight: 60, power: 0 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_636_GAME: GameProperties = {
  weight: 109,
  power: 2100,
  maxspeed: 60,
  accel: null,
  variants: [
    { params: { unit: "tender" }, weight: 56, power: 0 },
  ],
};

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CSD_386_GAME: GameProperties = {
  weight: 95,
  power: 1100,
  maxspeed: 110,
  accel: null,
  variants: [
    { params: { unit: "tender" }, weight: 60, power: 0 },
  ],
};

export const STEAM_DESIGNS: readonly SteamDesign[] = [
  { id: "proc-vehicle-csd-433-0", game: CSD_433_0_GAME, title: "CSD 433.0", folder: "steam-433-0", build: csd433, buildLod: csd433Lod, params: CSD433_PARAMS },
  { id: "proc-vehicle-csd-456-0", game: { weight: 110, power: 1215, maxspeed: 80, accel: null }, title: "CSD 456.0", folder: "steam-456-0", build: csd456, buildLod: csd456Lod },
  { id: "proc-vehicle-csd-475-1", game: CSD_475_1_GAME, title: "CSD 475.1", folder: "steam-475-1", build: csd475, buildLod: csd475Lod, params: [UNIT_PARAM] },
  { id: "proc-vehicle-csd-477-0", game: { weight: 129, power: 1540, maxspeed: 100, accel: null }, title: "CSD 477.0", folder: "steam-477-0", build: csd477, buildLod: csd477Lod },
  { id: "proc-vehicle-csd-498-1", game: CSD_498_1_GAME, title: "CSD 498.1", folder: "steam-498-1", build: csd498, buildLod: csd498Lod, params: [UNIT_PARAM] },
  { id: "proc-vehicle-csd-556-0", game: CSD_556_0_GAME, title: "CSD 556.0", folder: "steam-556-0", build: csd556, buildLod: csd556Lod, params: [UNIT_PARAM] },
  { id: "proc-vehicle-csd-636", game: CSD_636_GAME, title: "CSD 636 Mallet", folder: "steam-636", build: csd636, buildLod: csd636Lod, params: [UNIT_PARAM] },
  { id: "proc-vehicle-csd-386", game: CSD_386_GAME, title: "CSD 386 Streamlined", folder: "steam-386", build: csd386, buildLod: csd386Lod, params: [UNIT_PARAM] },
  { id: "proc-vehicle-csd-m112", game: { weight: 30, power: 120, maxspeed: 75, accel: null }, title: "CSD M 112.0 Steam Railcar", folder: "steam-m112", build: csdM112, buildLod: csdM112Lod, railcar: true },
];

/**
 * The steam family, registered in generate.ts beside the other vehicles: its own
 * module, so the standalone JS models of the other vehicles do not carry it.
 */
export const STEAM_LOCOS: ProceduralDesign[] = STEAM_DESIGNS.map((d) => ({
  id: d.id, title: d.title, build: d.build, buildLod: d.buildLod, game: d.game, catalog: d.railcar ? STEAM_RAILCAR_CATALOG : STEAM_CATALOG, references: d.folder, ...(d.params ? { params: d.params } : {}),
}));

/** The spec a steam design builds for the given parameters (tests and the comparison read it). */
export function steamSpec(id: string, params?: ParamValues): LocoSpec {
  const unit = (specs: [() => LocoSpec, () => LocoSpec]) => (resolveParams([UNIT_PARAM], params).unit === "tender" ? specs[1]() : specs[0]());
  switch (id) {
    case "proc-vehicle-csd-433-0": return csd433Spec(resolveParams(CSD433_PARAMS, params).livery!);
    case "proc-vehicle-csd-456-0": return csd456Spec();
    case "proc-vehicle-csd-475-1": return csd475Spec(resolveParams([UNIT_PARAM], params).unit!);
    case "proc-vehicle-csd-477-0": return csd477Spec();
    case "proc-vehicle-csd-498-1": return csd498Spec(resolveParams([UNIT_PARAM], params).unit!);
    case "proc-vehicle-csd-556-0": return csd556Spec(resolveParams([UNIT_PARAM], params).unit!);
    case "proc-vehicle-csd-636": return unit([csd636Engine, csd636TenderSpec]);
    case "proc-vehicle-csd-386": return csd386Spec(resolveParams([UNIT_PARAM], params).unit!);
    case "proc-vehicle-csd-m112": return csdM112Spec();
    default: throw new Error(`no steam design ${id}`);
  }
}
