// Recent Czech railway vehicles (1995 on), each in its own module measured on
// photographs and drawings (the detailed-vehicle skill). This file is their registry.
// See docs/models/czech-modern-trains.md.
import type { ProceduralDesign } from "./design.ts";
import { CD380 } from "./cd380.ts";
import { CD640_DESIGN, CD650_DESIGN, CD660_DESIGN } from "./skoda7ev.ts";
import { COMFORTJET_DESIGN } from "./cdComfortJet.ts";
import { LEO_EXPRESS_480_DESIGN } from "./leoExpress480.ts";
import { CD814_DESIGN } from "./cd814.ts";
import { CD844_DESIGN } from "./cd844.ts";
import { CD_CARGO_744_DESIGN } from "./cdCargo744.ts";
import { CD_CARGO_7537_DESIGN } from "./cdCargo7537.ts";
import { CD841_DESIGN } from "./cd841.ts";
import { CD847_DESIGN } from "./cd847.ts";
import { CD842_DESIGN } from "./cd842.ts";
import { CD_CARGO_EANOS } from "./cdCargoEanos.ts";
import { PRAGUE_M1_DESIGN } from "./pragueMetroM1.ts";
import { PRAGUE_METRO_8171M_DESIGN } from "./pragueMetro8171m.ts";
import { METRANS_SGGMRSS } from "./metransSggmrss.ts";
export { metransSggmrss, metransSggmrssLod } from "./metransSggmrss.ts";
import { CD_CARGO_HABBILLNS } from "./cdCargoHabbillns.ts";
export { cdCargoHabbillns, cdCargoHabbillnsLod } from "./cdCargoHabbillns.ts";
import { REGIOJET_ASTRA_COACH } from "./regiojetAstraCoach.ts";
export { regiojetAstraCoach, regiojetAstraCoachLod } from "./regiojetAstraCoach.ts";
export { cd380, cd380Lod } from "./cd380.ts";
export { cd841, cd841Lod } from "./cd841.ts";
export { cd847, cd847Lod } from "./cd847.ts";
export { cd842, cd842Lod } from "./cd842.ts";
export { pragueMetroM1, pragueMetroM1Lod } from "./pragueMetroM1.ts";
export { cd640, cd640Lod, cd650, cd650Lod, cd660, cd660Lod } from "./skoda7ev.ts";
export { cdComfortJet, cdComfortJetLod } from "./cdComfortJet.ts";
export { leoExpress480, leoExpress480Lod } from "./leoExpress480.ts";
export { cd814, cd814Lod } from "./cd814.ts";
export { cd844, cd844Lod } from "./cd844.ts";
export { cdCargo744, cdCargo744Lod } from "./cdCargo744.ts";
export { cdCargo7537, cdCargo7537Lod } from "./cdCargo7537.ts";
export { cdCargoEanos, cdCargoEanosLod } from "./cdCargoEanos.ts";
export { pragueMetro8171m, pragueMetro8171mLod } from "./pragueMetro8171m.ts";

export const CZ_MODERN: ProceduralDesign[] = [
  CD380,
  CD640_DESIGN, CD650_DESIGN, CD660_DESIGN,
  COMFORTJET_DESIGN,
  LEO_EXPRESS_480_DESIGN,
  CD814_DESIGN,
  CD844_DESIGN,
  CD_CARGO_744_DESIGN,
  CD_CARGO_7537_DESIGN,
  CD841_DESIGN,
  CD847_DESIGN,
  CD842_DESIGN,
  CD_CARGO_EANOS,
  PRAGUE_M1_DESIGN,
  PRAGUE_METRO_8171M_DESIGN,
  REGIOJET_ASTRA_COACH,
  METRANS_SGGMRSS,
  CD_CARGO_HABBILLNS,
];
