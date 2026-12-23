// The Metrovagonmash 81-71 metro car: Prague's 81-717.1 / 714.1 (on standard gauge) and Budapest's
// 81-717.2 / 714.2, a head and a middle car. The places of the doors and saloon windows come from
// vlakosimdb db/train/metro/mmz (m_mmz_81-71l, m_mmz_81-71v; assets/metro-81-71/native), mapped onto
// the published 19.21 m over the couplers, 2.7 m width and 3.65 m height (tramKit.ts); all the rest
// is drawn from the photographs: the ends in metro8171Face.ts, the sides, assembly and distant model
// in metro8171Car.ts, the running gear and underframe in metro8171Under.ts. This file holds the
// parameters, the paints and the registry. A rigid car, current from a third rail through shoes on
// the bogies. See docs/models/trams.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshCore.ts";
import { resolveParams, type CatalogFields, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { Tram, type TramMap } from "./tramKit.ts";
import { CARS_8171, drawCar8171, lodCar8171 } from "./metro8171Car.ts";

/** The game-catalog fields of the metro: rail vehicles in their own pool. */
export const METRO_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "metro",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

export type MetroUnit = "headCar" | "middleCar";
export type MetroLivery = "prague" | "budapest";

export const METRO_PARAMS: readonly ParamSpec[] = [{
  name: "unit",
  title: "Unit",
  values: [
    { value: "headCar", title: "Head car" },
    { value: "middleCar", title: "Middle car" },
  ],
  default: "headCar",
}, {
  name: "livery",
  title: "Livery",
  values: [
    { value: "prague", title: "Prague" },
    { value: "budapest", title: "Budapest" },
  ],
  default: "prague",
}];

/** 780 mm wheels, 2.1 m bogie wheelbase, 12.6 m between the bogie pivots. */
export const METRO_WHEEL_R = 0.39;
export const METRO_WHEELBASE = 2.1;
export const METRO_PIVOTS = 12.6;
/** Prague's fleet numbers: the head car's off a photograph (wagon 2504); no photograph shows a legible one of a middle car, so it carries none. */
export const METRO_NUMBERS: Record<MetroUnit, string> = { headCar: "2504", middleCar: "" };

/** Both cars' drawings (20 by 6 m canvases) onto 19.21 m over the couplers, 2.7 m and 3.65 m (assets/metro-81-71/SOURCES.md). */
export const METRO_MAP: TramMap = { c: 10.0, kx: 19.21 / 20, ky: 3.65 / 3.7, kz: 2.7 / 3.0, side: 6, end: 6 };

/**
 * A livery's paint (assets/metro-81-71/PHOTOS.md): `silver` the body, `rib` the
 * side ribs, `trim` the steel moulding under the windows and the gutter, `doorRed` the door leaves,
 * `doorYellow` the band across them (none where the livery has no band), `mask`
 * the cab front, `roof` the roof.
 */
interface MetroPaint {
  palette: Record<string, MaterialSpec>;
  doorBand: boolean;
}

const COMMON: Record<string, MaterialSpec> = {
  shoe: { color: "#d5b51c", roughness: 0.6 },
  shoeBeam: { color: "#7b725d", roughness: 0.85 },
  sign: { color: "#e9ebe6", roughness: 0.4 },
  groove: { color: "#232527", roughness: 0.8 },
  stepWell: { color: "#17181a", roughness: 0.9 },
  frame: { color: "#45494e", roughness: 0.6 },
  bogie: { color: "#494e54", roughness: 0.8 },
  axleBox: { color: "#5a5f65", metallic: 0.2, roughness: 0.65 },
  spring: { color: "#5c6167", metallic: 0.1, roughness: 0.6 },
  motor: { color: "#2b2d30", roughness: 0.85 },
  wheel: { color: "#303235", metallic: 0.2, roughness: 0.7 },
  underframe: { color: "#303336", roughness: 0.85 },
  coupler: { color: "#4b4a4a", metallic: 0.2, roughness: 0.6 },
  boxGrey: { color: "#4a4e53", roughness: 0.75 },
  boxPale: { color: "#7d8286", roughness: 0.7 },
  resistor: { color: "#77746d", roughness: 0.6 },
  lampRim: { color: "#d3d6d8", metallic: 0.5, roughness: 0.3 },
  podBlack: { color: "#1c1e21", roughness: 0.6 },
  mirrorBlack: { color: "#17181a", roughness: 0.4 },
  numberRed: { color: "#c22f35", roughness: 0.5 },
  cockBlue: { color: "#2a5fae", roughness: 0.5 },
};

export const METRO_LIVERIES: Record<MetroLivery, MetroPaint> = {
  // Prague: the stainless-look silver body, red doors with a yellow band, the dark cab mask
  prague: {
    palette: {
      ...COMMON,
      silver: { color: "#b9bbc2", metallic: 0.2, roughness: 0.45 },
      skirt: { color: "#c3c5cc", metallic: 0.15, roughness: 0.45 },
      endDoor: { color: "#adb0b7", metallic: 0.2, roughness: 0.5 },
      rib: { color: "#dcdee2", metallic: 0.2, roughness: 0.4 },
      trim: { color: "#6d7074", metallic: 0.3, roughness: 0.45 },
      doorRed: { color: "#cf2a2a", roughness: 0.5 },
      doorYellow: { color: "#e5bf1d", roughness: 0.5 },
      mask: { color: "#1f2226", roughness: 0.5 },
      maskField: { color: "#25282d", roughness: 0.45 },
      maskPanel: { color: "#2b303a", roughness: 0.5 },
      maskEdge: { color: "#4a4e54", roughness: 0.4 },
      emblemWhite: { color: "#f4f5f3", roughness: 0.4 },
      frontBox: { color: "#676c73", roughness: 0.6 },
      roof: { color: "#94979a", metallic: 0.15, roughness: 0.65 },
      roofBox: { color: "#83878a", roughness: 0.7 },
    },
    doorBand: true,
  },
  // Budapest (the M3's 81-717.2 / 714.2): blue all over, roof, vents and doors too, a brown mask, dark mouldings and window frames
  budapest: {
    palette: {
      ...COMMON,
      silver: { color: "#3f82bd", roughness: 0.55 },
      skirt: { color: "#3f82bd", roughness: 0.55 },
      endDoor: { color: "#3a78ae", roughness: 0.55 },
      rib: { color: "#86b2d6", roughness: 0.5 },
      trim: { color: "#4d4544", metallic: 0.3, roughness: 0.5 },
      doorRed: { color: "#387bb6", roughness: 0.5 },
      doorYellow: { color: "#387bb6", roughness: 0.5 },
      mask: { color: "#665b59", roughness: 0.6 },
      maskField: { color: "#6d6260", roughness: 0.6 },
      maskPanel: { color: "#6b605e", roughness: 0.6 },
      maskEdge: { color: "#443b3a", roughness: 0.55 },
      emblemCast: { color: "#a8978d", roughness: 0.6 },
      frontBox: { color: "#5590c4", roughness: 0.6 },
      numeral: { color: "#c9ced0", metallic: 0.4, roughness: 0.4 },
      roof: { color: "#4680b3", roughness: 0.75 },
      roofBox: { color: "#55799a", roughness: 0.75 },
    },
    doorBand: false,
  },
};

/** Budapest's fleet numbers, each read off a photographed car (assets/metro-81-71/SOURCES.md). */
const BUDAPEST_NUMBERS: Record<MetroUnit, string> = { headCar: "343", middleCar: "3080" };

const GEAR = { pivots: METRO_PIVOTS, wheelbase: METRO_WHEELBASE, wheelR: METRO_WHEEL_R };

/** The kit with the livery's paint and the car's middle at x = 0. */
const kitOf = (unit: MetroUnit, livery: MetroLivery): Tram => {
  const [a, b] = CARS_8171[unit].couplers;
  return new Tram(METRO_LIVERIES[livery].palette, { ...METRO_MAP, c: (a + b) / 2 });
};

/** A car of the 81-71 for distant views, from the full model's own shape (metro8171Car.ts). */
export function metro8171Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(METRO_PARAMS, params);
  const unit = p.unit as MetroUnit, livery = p.livery as MetroLivery;
  return lodCar8171(METRO_LIVERIES[livery].palette, unit, kitOf(unit, livery), GEAR, livery === "prague");
}

export function metro8171(params?: ParamValues): MeshBuilder {
  const p = resolveParams(METRO_PARAMS, params);
  const unit = p.unit as MetroUnit, livery = p.livery as MetroLivery;
  const t = kitOf(unit, livery);
  const number = (livery === "prague" ? METRO_NUMBERS : BUDAPEST_NUMBERS)[unit];
  drawCar8171(t, unit, { job: livery, doorBand: METRO_LIVERIES[livery].doorBand, number }, GEAR);
  return t.m;
}

export const METRO_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-metro-81-71", game: { weight: 35, power: 300, maxspeed: 80, accel: null }, title: "Metro 81-71", build: metro8171, buildLod: metro8171Lod, params: METRO_PARAMS, catalog: METRO_CATALOG, references: "metro-81-71" },
];
