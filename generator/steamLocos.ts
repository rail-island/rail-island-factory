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
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { csd433LodSpec, csd433Spec } from "./csd433.ts";
import { csd475LodSpec, csd475Spec } from "./csd475.ts";
import { csd456LodSpec, csd456Spec } from "./csd456.ts";
import { csd477LodSpec, csd477Spec } from "./csd477.ts";
import { csd498LodSpec, csd498Spec } from "./csd498.ts";
import { csd556LodSpec, csd556Spec } from "./csd556.ts";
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

/** Thin lining strips framing a panel on a constant-section body's side. */
function liningFrame(t: Steam, sec: Pt[], s: number, x0: number, x1: number, y0: number, y1: number, w = 0.035): void {
  t.sidePanel(sec, "lining", s, x0, x1, y1 - w, y1, 0.008, 0.01);
  t.sidePanel(sec, "lining", s, x0, x1, y0, y0 + w, 0.008, 0.01);
  t.sidePanel(sec, "lining", s, x0, x0 + w, y0 + w, y1 - w, 0.008, 0.01);
  t.sidePanel(sec, "lining", s, x1 - w, x1, y0 + w, y1 - w, 0.008, 0.01);
}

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

// --- CSD 386, streamlined ---------------------------------------------------------------
//
// A streamlined 2'C1' express locomotive and its streamlined tender (vlakosimdb
// csd_386, tender/csd_386tend): the body is three volumes of the XML -- the
// skirts to 0.2 m above the rail, the boiler casing with its round nose, the cab
// -- in green with the orange stripes of the BMP. The casing tops 4.8 m in
// vlakosimdb and is lowered to the 4.7 m envelope. Wheels at the XML's skirt
// openings 2.25, 4.55, 6.2, 8.2, 10.2 and 13.15; the skirts hide most of the
// motion. The number is illustrative.

const STRIPES_386: Array<[number, number]> = [[2.4, 2.52], [2.85, 2.9], [3.05, 3.1], [3.3, 3.35]];

function bands(y0: number, y1: number, stripes: Array<[number, number]>): Array<[number, number, string]> {
  const out: Array<[number, number, string]> = [];
  let y = y0;
  for (const [a, b] of stripes) {
    if (b <= y0 || a >= y1) continue;
    out.push([y, a, "paint"], [a, b, "lining"]);
    y = b;
  }
  out.push([y, y1, "paint"]);
  return out;
}

const PALETTE_386 = {
  paint: { color: "#3e6b3a", roughness: 0.5 },
  lining: { color: "#e0a030", roughness: 0.5 },
  wheel: { color: "#2a2a2c", roughness: 0.6 },
  frame: { color: "#2a2a2c", roughness: 0.65 },
};

function csd386Spec(): LocoSpec {
  const skirt: Pt[] = [[-1.2, 0], [1.2, 0], [1.4, 0.3], [1.5, 0.6], [1.5, 5], [-1.5, 5], [-1.5, 0.6], [-1.4, 0.3]];
  const casing: Pt[] = [[-1.1, 1.1], [1.1, 1.1], [1.1, 3.5], [1.0, 4.0], [0.6, 4.45], [0, 4.62], [-0.6, 4.45], [-1.0, 4.0], [-1.1, 3.5]];
  const cab: Pt[] = [[1.5, 1.4], [1.5, 3.9], [1.3, 4.35], [0.7, 4.62]];
  return {
    title: "CSD 386",
    palette: PALETTE_386,
    heads: [0.1, 15.1],
    beams: { y0: 0.75, y1: 1.3, length: [0.5, 0.3] },
    volumes: [
      {
        name: "skirts", sec: skirt,
        plan: [[0.3, 0.05], [0.5, 0.7], [1.0, 1.2], [1.5, 1.4], [2.0, 1.5], [14.0, 1.5]],
        top: [[0.3, 1.1], [0.6, 1.6], [1.1, 2.0], [1.9, 2.3], [14.0, 2.3]],
        bottom: [[0.3, 0.6], [0.7, 0.3], [1.2, 0.2], [14.0, 0.2]],
        bands: bands(0.2, 2.3, STRIPES_386),
      },
      {
        name: "boiler casing", sec: casing,
        plan: [[0.3, 0.05], [0.5, 0.7], [1.1, 1.0], [2.0, 1.1], [11.4, 1.1]],
        top: [[0.3, 1.1], [1.3, 4.1], [1.8, 4.45], [2.3, 4.62], [11.4, 4.62]],
        bands: bands(1.1, 4.62, STRIPES_386),
      },
    ],
    cab: {
      x0: 11.4, x1: 14.0, half: cab, roofY: 4.3,
      windows: [{ x0: 11.6, x1: 12.15, y0: 3.55, y1: 4.0 }, { x0: 12.4, x1: 12.95, y0: 3.55, y1: 4.0 }],
      front: [{ z0: 0.75, z1: 1.2, y0: 3.7, y1: 4.1 }, { z0: -1.2, z1: -0.75, y0: 3.7, y1: 4.1 }],
    },
    prisms: [
      { name: "cab overhang", x0: 14.0, x1: 14.8, half: [[1.5, 3.7], [1.5, 3.9], [1.3, 4.35], [0.7, 4.62]] },
      { name: "cab rear wall", x0: 13.95, x1: 14.7, half: [[1.3, 0.45], [1.3, 3.75]] },
    ],
    chimney: { x: 3.1, top: 4.68, r: 0.25, base: 4.5 },
    gear: {
      wheels: [
        { x: 2.25, d: 1.0, spokes: 10 },
        { x: 4.55, d: 1.0, spokes: 10 },
        { x: 6.2, d: 1.85, spokes: 18 },
        { x: 8.2, d: 1.85, spokes: 18 },
        { x: 10.2, d: 1.85, spokes: 18 },
        { x: 13.15, d: 1.1, spokes: 12 },
      ],
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 3.0, x1: 4.1, y: 1.15, r: 0.32 }, crank: 0.35, phase: -0.6 }],
      cylinderZ: 1.14,
      reference: 2,
      wheelMaterial: "wheel",
    },
    lamps: { front: [[1.1, 3.62, 0]], rear: [[14.75, 1.3, 0.7], [14.75, 1.3, -0.7]] },
    number: { text: "386.001", side: [12.8, 2.6, 1.5] },
    extras: (t) => t.m.scope("cab stripes", () => {
      for (const s of [-1, 1]) for (const [a, b] of STRIPES_386) t.sidePanel(cab.length ? [...cab, ...[...cab].reverse().map(([z, y]): Pt => [-z, y])] : [], "lining", s, 11.42, 13.98, a, b, 0.006, 0.01);
    }),
  };
}

function csd386TenderSpec(): LocoSpec {
  const skirt: Pt[] = [[-1.2, 0], [1.2, 0], [1.4, 0.3], [1.5, 0.6], [1.5, 5], [-1.5, 5], [-1.5, 0.6], [-1.4, 0.3]];
  const top: Pt[] = [[-1.5, 3.5], [1.5, 3.5], [1.5, 3.7], [1.3, 4.2], [0.7, 4.6], [-0.7, 4.6], [-1.3, 4.2], [-1.5, 3.7]];
  const stripes: Array<[number, number]> = [[2.35, 2.47], [2.6, 2.65], [2.8, 2.85], [3.05, 3.1]];
  return {
    title: "CSD 386 tender",
    palette: PALETTE_386,
    heads: [-0.3, 8.3],
    beams: { y0: 0.75, y1: 1.3, length: [0.3, 0.9] },
    volumes: [
      { name: "body", sec: skirt, plan: [[0.0, 1.5], [7.1, 1.5]], top: [[0.0, 3.5], [7.1, 3.5]], bottom: [[0.0, 0.2], [7.1, 0.2]], bands: bands(0.2, 3.5, stripes) },
      {
        name: "tank top", sec: top, plan: [[0.1, 1.5], [7.0, 1.5]],
        top: [[0.1, 4.6], [2.6, 4.6], [2.62, 4.5], [4.6, 4.5], [4.62, 4.4], [7.0, 4.2]], bands: [[3.5, 4.6, "paint"]],
      },
    ],
    gear: {
      wheels: [0.75, 2.55, 4.55, 6.55].map((x) => ({ x, d: 1.0, spokes: 0 })),
      engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel",
    },
    lamps: { front: [], rear: [[7.75, 1.3, 0.6], [7.75, 1.3, -0.6]] },
    extras: (t) => t.m.scope("rear fairing", () => {
      const q: Pt[] = [[7.0, 0.5], [7.7, 0.5], [7.8, 0.8], [7.8, 3.3], [7.0, 4.0]];
      const ring = q.map(([x, y]): [number, number] => [t.X(x), y]);
      t.m.sweep("paint", "z", ring, -0.5, ring, 0.5);
    }),
  };
}

// --- CSD M 112.0 -------------------------------------------------------------------------
//
// A two-axle steam railcar (vlakosimdb csd_m112): a small boiler 0.4..3.9 about
// y 1.7 in a low casing, a tall chimney and a second stack, an open cab
// 3.1..4.9 and a panelled van body 4.9..7.9 under one roof. One cylinder per
// side, 3.8..4.4, drives the front axle (2.05) through a main rod running
// forward; the rear axle (5.85) is a carrying axle. The number is illustrative.

const BODY_M112: Pt[] = [[1.1, 1.1], [1.1, 3.1], [1.0, 3.2], [0.5, 3.3]];

function csdM112Spec(): LocoSpec {
  const body = mirrored(BODY_M112);
  return {
    title: "CSD M 112.0",
    palette: {
      paint: { color: "#232325", roughness: 0.6 },
      coach: { color: "#3d6a3a", roughness: 0.55 },
      lining: { color: "#7fa06c", roughness: 0.55 },
      roof: { color: "#7a7c7e", roughness: 0.8 },
      wheel: { color: "#3a3b3e", roughness: 0.6 },
      frame: { color: "#232325", roughness: 0.65 },
    },
    heads: [0, 8.4],
    beams: { y0: 0.75, y1: 1.15, half: 1.22, length: [0.5, 0.5] },
    boiler: { x0: 0.45, x1: 3.9, y: 1.7, r: 0.58, smokebox: 0.8 },
    chimney: { x: 0.9, top: 3.85, r: 0.18 },
    domes: [{ x: 2.3, top: 3.15, r: 0.38 }],
    prisms: [
      { name: "frame", x0: 0.5, x1: 7.9, half: [[1.2, 0.8], [1.2, 1.1]], mat: "black" },
      { name: "boiler casing", x0: 1.3, x1: 3.1, half: [[1.1, 1.1], [1.1, 1.95], [1.05, 2.0]] },
      { name: "van body", x0: 4.9, x1: 7.9, half: BODY_M112, mat: "coach" },
      { name: "roof", x0: 3.05, x1: 8.05, half: [[1.15, 3.25], [1.05, 3.35], [0.5, 3.45]], mat: "roof" },
      { name: "cab sides", x0: 3.2, x1: 4.9, half: [[1.1, 1.1], [1.1, 2.1]], mat: "coach" },
    ],
    gear: {
      wheels: [{ x: 2.05, d: 0.85, spokes: 10 }, { x: 5.85, d: 0.85, spokes: 10, outsideBoxes: true }],
      engines: [{ coupled: [0], main: 0, cylinder: { x0: 3.8, x1: 4.4, y: 0.55, r: 0.2 }, crank: 0.15, phase: -0.6 }],
      cylinderZ: 1.0,
      reference: 0,
      wheelMaterial: "wheel",
    },
    lamps: { front: [[0.55, 1.15, 0.85], [0.55, 1.15, -0.85]], rear: [[7.85, 1.15, 0.85], [7.85, 1.15, -0.85]] },
    number: { text: "M 112.001", side: [3.95, 1.45, 1.1], front: [0.38, 1.3] },
    extras: (t) => {
      const m = t.m;
      m.scope("second stack", () => t.cylY("smokebox", 1.6, 0, 2.1, 3.3, 0.16, 12));
      m.scope("cab front wall", () => {
        // the wall with its window opening above the boiler casing
        for (const s of [-1, 1]) t.sideBox("coach", s, 3.1, 3.2, 1.1, 3.28, 0.5, 1.1);
        t.box("coach", 3.1, 3.2, 1.1, 2.2, -0.5, 0.5);
        t.box("coach", 3.1, 3.2, 2.9, 3.28, -0.5, 0.5);
        t.endPanel("glass", 1, 3.1, -0.48, 0.48, 2.22, 2.88);
      });
      m.scope("van panels", () => {
        for (const s of [-1, 1]) for (const [a, b] of [[5.0, 5.9], [6.0, 6.9], [7.0, 7.8]] as const) liningFrame(t, body, s, a, b, 1.25, 2.95, 0.05);
      });
      m.scope("footboards", () => {
        for (const s of [-1, 1]) for (const [a, b] of [[0.6, 1.4], [4.5, 7.9]] as const) {
          t.sideBox("black", s, a, b, 0.42, 0.47, 1.2, 1.45);
          t.sideBox("black", s, a, b, 0.82, 0.87, 1.2, 1.4);
        }
      });
    },
  };
}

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
  return withTender(csd386Spec, csd386TenderSpec, params);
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
  return steamLocoLod(steamSpec("proc-vehicle-csd-386", params));
}
export function csdM112Lod(params?: ParamValues): MeshBuilder {
  return steamLocoLod(steamSpec("proc-vehicle-csd-m112", params));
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
    case "proc-vehicle-csd-386": return unit([csd386Spec, csd386TenderSpec]);
    case "proc-vehicle-csd-m112": return csdM112Spec();
    default: throw new Error(`no steam design ${id}`);
  }
}
