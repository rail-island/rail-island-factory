// Japanese conventional-line electric units on the series kit (shinkansen.ts):
// JR East's E235 (the Yamanote line, 2015) and JNR's 103 series commuter cars
// (1963), Odakyu's Romancecar GSE (2018), Kintetsu's Hinotori (2020), the E259
// Narita Express (2009), JNR's 485 series bonnet-nosed express (1964) and the
// Hankyu 9000 series (2006). Each an end car, a middle car and a train of 3 - 8,
// with its own cab face measured from photographs. Their bodies keep their real
// 2.79 - 2.95 m width within the UIC gauge, on the game's standard-gauge
// wheelsets (docs/models/jr-kiha40.md, "Gauge").
// See docs/models/jp-emus.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenSeries } from "./shinkansen.ts";

// ---------------------------------------------------------------------------
// JR East's E235 in its own modules (jrE235.ts, jrE235Nose.ts, jrE235Car.ts)

import { E235, jrE235, jrE235Lod } from "./jrE235.ts";
export { E235, jrE235, jrE235Lod };

// ---------------------------------------------------------------------------
// Kintetsu's 80000 series "Hinotori" (2020): its own modules (kintetsuHinotori.ts, kintetsuHinotoriNose.ts, kintetsuHinotoriCar.ts)

import { HINOTORI, kintetsuHinotori, kintetsuHinotoriLod } from "./kintetsuHinotori.ts";
export { HINOTORI, kintetsuHinotori, kintetsuHinotoriLod };

// the E259 Narita Express: its own module, drawn from its photographs
import { E259, jrE259, jrE259Lod } from "./jrE259.ts";
export { E259, jrE259, jrE259Lod };

// JNR's 103 series: its own modules, drawn from its photographs
import { jnr103, jnr103Lod, S103 } from "./jnr103.ts";
export { jnr103, jnr103Lod, S103 };

// Odakyu's Romancecar GSE: its own modules, drawn from its photographs
import { GSE, odakyuGse, odakyuGseLod } from "./odakyuGse.ts";
export { GSE, odakyuGse, odakyuGseLod };

// the 485 series and its bonnet: generator/jnr485.ts
import { S485 } from "./jnr485.ts";
export { S485 };

// Hankyu's 9000 series: its own modules, drawn from its photographs
import { HANKYU9000, hankyu9000, hankyu9000Lod } from "./hankyu9000.ts";
export { HANKYU9000, hankyu9000, hankyu9000Lod };

const P = { e259: seriesParams(E259), s485: seriesParams(S485) };

export function jnr485(v?: ParamValues): MeshBuilder { return buildSeries(S485, P.s485, v); }
export function jnr485Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(S485, P.s485, v); }

export const JP_EMU_SERIES: Record<string, ShinkansenSeries> = {
  "proc-vehicle-jr-e235": E235, "proc-vehicle-jnr-103": S103, "proc-vehicle-odakyu-gse": GSE,
  "proc-vehicle-kintetsu-hinotori": HINOTORI, "proc-vehicle-jr-e259": E259, "proc-vehicle-jnr-485": S485, "proc-vehicle-hankyu-9000": HANKYU9000,
};

export const JP_EMUS: ProceduralDesign[] = [
  seriesDesign("proc-vehicle-jr-e235", "JR E235", E235, seriesParams(E235), jrE235, jrE235Lod, "jr-e235", "uic"),
  seriesDesign("proc-vehicle-jnr-103", "JNR 103 series", S103, seriesParams(S103), jnr103, jnr103Lod, "jnr-103", "uic"),
  seriesDesign("proc-vehicle-odakyu-gse", "Odakyu Romancecar GSE", GSE, seriesParams(GSE), odakyuGse, odakyuGseLod, "odakyu-gse", "uic"),
  seriesDesign("proc-vehicle-kintetsu-hinotori", "Kintetsu Hinotori", HINOTORI, seriesParams(HINOTORI), kintetsuHinotori, kintetsuHinotoriLod, "kintetsu-hinotori", "uic"),
  seriesDesign("proc-vehicle-jr-e259", "JR E259 Narita Express", E259, P.e259, jrE259, jrE259Lod, "jr-e259", "uic"),
  seriesDesign("proc-vehicle-jnr-485", "JNR 485 series", S485, P.s485, jnr485, jnr485Lod, "jnr-485", "uic"),
  seriesDesign("proc-vehicle-hankyu-9000", "Hankyu 9000 series", HANKYU9000, seriesParams(HANKYU9000), hankyu9000, hankyu9000Lod, "hankyu-9000", "uic"),
];
