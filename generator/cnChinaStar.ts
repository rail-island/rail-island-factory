// The DJJ2 "China Star" (Zhonghua Zhixing; Zhuzhou and Datong power cars, Changchun and Sifang
// trailers, 2002): China's own 270 km/h power-car train - two Bo-Bo power cars of 4,800 kW and nine
// 25DT trailers - that set the Chinese record of 321.5 km/h on the Qinhuangdao - Shenyang line in
// November 2002, ran there in service 2005 - 2006 and is preserved (0001B and three trailers at the
// China Railway Museum, 0001A at Shenyang). Drawn on the series kit's cars (shinkansen.ts): the nose
// of cnChinaStarNose.ts, the sides, roofs, skirts and bogies of cnChinaStarCar.ts, the emblem of
// cnChinaStarMarks.ts, the paint and the formation here. Measured from the photographs and the side
// drawings in assets/cr-china-star/ (SOURCES.md; docs/models/china-units-3.md).
//
// Heights over the rail, d behind the nose's tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesDesign, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { enumParam } from "./emuParts.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawChinaStarNose, JOIN } from "./cnChinaStarNose.ts";
import { carFittings, COACH_BOGIE, COACH_DOORS, COACH_WINDOWS, DOOR_BANDS, DOOR_GLASS, DOOR_GLASS_W, DOOR_Y, drawCoachBogie, drawPowerBogie, PANTOGRAPH, POWER_BOGIE, POWER_BOGIES, RIBBON_Y, SIDE_BANDS } from "./cnChinaStarCar.ts";

/** The power car preserved at the China Railway Museum (its sister 0001A at Shenyang). */
export const NUMBER = "DJJ2 0001B";

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting, its first 0.6 m drawn up by 9 cm at the
 * tip: the photographs from the side show the bill blunter than the fitted centre line. The distant model keeps a face of its
 * own: the low flat bill, the straight hood, the windscreen and the round canopy.
 */
export const CHINA_STAR_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 7.2, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.05, y: [2.65, 3.45] },
  fittings: (m, n) => drawChinaStarNose(m, (d) => n.s.e * (n.s.xTip - (d < 0.6 ? 0.09 + d * 0.85 : d)), NUMBER),
  lod: {
    profile: [[0.3, 0.95], [0.72, 0.25], [0.95, 0.09], [1.5, 0.78], [1.89, 1.5], [2.55, 2.7], [3.6, 3.95], [BODY.C, JOIN]],
    corner: [[0.3, 0.7], [0.72, 0.9], [0.95, 0.95], [1.5, 1.0], [1.89, 1.1], [2.55, 1.0], [3.6, 0.85], [BODY.C, 0.4]],
    cornerDepth: [[0.3, 1.3], [0.72, 1.2], [0.95, 1.2], [1.5, 1.6], [1.89, 1.9], [2.55, 1.6], [3.6, 0.9], [BODY.C, 0.05]],
    rows: [0.3, 0.72, 0.95, 1.5, 1.89, 2.55, 3.6, BODY.C],
  },
  lodBands: [[0, 0.72, "teal"], [0.72, 1.89, "body"], [1.89, 9, "blue"]],
};

// ---------------------------------------------------------------------------
// The livery (as in service at Shenyang): off-white, the teal foot, the blue roof

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

const LIVERY: ShinkansenLivery = {
  title: "China Star", number: "",
  palette: {
    body: c("#edece7", 0.35), teal: c("#0d7f8a", 0.38), blue: c("#6c90d6", 0.35), roofG: c("#949a9b", 0.6), surround: c("#4b5054", 0.35), trim: c("#17191b", 0.4),
    screenGlass: pane("#2f3b3d"), cabGlass: pane("#39474a"), clearPane: pane("#3a474b"), glass: pane("#29333a", 0.1), lampLens: pane("#5b6466", 0.06), lampLight: c("#8f9593", 0.25),
    chrome: { ...c("#d5d9da", 0.18), metallic: 0.6 }, lampHead: { color: "#f7f5e8", roughness: 0.12, lamp: { role: "head" } }, lampTail: { ...c("#8c2a25", 0.2), lamp: { role: "tail" } },
    grille: c("#c9cccb", 0.6), slot: c("#25292c", 0.6), seam: c("#3b3e42", 0.55), seamSoft: c("#9aa0a2", 0.6), steel: c("#b4b9bc", 0.35), rubber: c("#191c1f", 0.7), wiperArm: c("#131517", 0.5),
    numberRed: c("#c0282d", 0.4), emblemRed: c("#e2561f", 0.4), emblemBlue: c("#2f49a8", 0.4), marking: c("#16181b", 0.4), green: c("#5aa632", 0.45), label: c("#f2f3f1", 0.45), tapRed: c("#c6281f", 0.4), plate: c("#8a7f63", 0.5),
    ribbon: c("#1b2023", 0.2), louvreDark: c("#33457f", 0.6), louvreRib: c("#7c97d6", 0.45), equipment: c("#9aa1a8", 0.5), busbar: c("#b0302a", 0.45), pantograph: c("#b0302a", 0.45), insulator: c("#5a3a30", 0.45), cable: c("#1d1f21", 0.7),
    endDoor: c("#5d666b", 0.5), under: c("#26292c", 0.85), bellows: c("#1b1d1f", 0.85), bogieFrame: c("#44494d", 0.7), axleBox: c("#565c60", 0.65), spring: c("#33373a", 0.7), damper: c("#7d8387", 0.5), wheel: c("#5f5a52", 0.6), tread: c("#4a4743", 0.5),
  },
  bands: SIDE_BANDS, doors: DOOR_BANDS, roof: "blue", skirt: "teal",
};

// ---------------------------------------------------------------------------
// The train

/** The power car 21.7 m over the couplers (published); a 25DT trailer 26.6 m (26.1 m between its end walls). */
const POWER_LENGTH = 21.7;
const COACH_LENGTH = 26.6;

/**
 * The China Star: the power car (the end car) 21.7 m over the couplers, its roof 3.95 m; no passenger
 * windows, one crew door 7.1 m behind the tip; Bo-Bo bogies 11.3 m apart (6.35 m and 17.65 m behind
 * the tip) on 1.05 m wheels (the side drawing), 3.0 m wheelbase; one single-arm pantograph (Stemmann
 * DSA380) over the rear bogie, raised on both power cars. The trailers 26.6 m: a plug door at each
 * end, one long black ribbon with ten windows, bogies 18 m apart on 0.915 m wheels.
 */
export const CHINA_STAR: ShinkansenSeries = {
  endLength: POWER_LENGTH, midLength: COACH_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: BODY.arc,
  tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true }, wholeSkirt: true,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: CHINA_STAR_FACE,
  windows: [[RIBBON_Y[0] + 0.05, RIBBON_Y[1] - 0.05]], windowW: 1.84, pitch: 1.98, windowCornerR: 0.03, door: [DOOR_Y[0], DOOR_Y[1], DOOR_GLASS[0], DOOR_GLASS[1]], doorW: 1.18, doorGlassW: DOOR_GLASS_W, doorGlassR: DOOR_GLASS_W / 2,
  layout: { end: { doors: [], windows: [] }, middle: { doors: [[...COACH_DOORS[0]!, -1], [...COACH_DOORS[1]!, 1]], windows: COACH_WINDOWS } },
  endSides: { windows: [], doors: [] },
  endBogies: [POWER_BOGIES[0] - JOIN, POWER_BOGIES[1] - JOIN], bogieCentres: 18.0, wheelR: COACH_BOGIE.r, wheelbase: 2 * COACH_BOGIE.half,
  endCarRunningGear: { wheelbase: 2 * POWER_BOGIE.half, wheelR: POWER_BOGIE.r },
  drawBogie: (m, xc, at) => (at.cab ? drawPowerBogie(m, xc) : drawCoachBogie(m, xc)),
  endPantograph: true, pantographSeat: BODY.C - 0.02, pantographAt: PANTOGRAPH,
  // black bellows close the whole section, a little inside the sides (six points: the longest distant train's 500 triangles)
  jointShroudProfile: [[-1.42, 0.35], [1.42, 0.35], [1.44, 3.15], [0.95, 3.74], [-0.95, 3.74], [-1.44, 3.15]],
  cars: [4, 5, 11],
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  liveries: { chinaStar: LIVERY },
  weight: { end: 78, middle: 48 }, power: 4800, maxspeed: 270,
};

// ---------------------------------------------------------------------------
// The design

/** The train lengths: two power cars with one to six trailers (the record run's five cars; the full set of eleven not offered). */
export const CHINA_STAR_CARS: readonly number[] = [3, 4, 5, 6, 7, 8];

/** The cars: the power car (the default, the train's locomotive), a trailer, the train. */
export const CHINA_STAR_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Power car", middleCar: "Coach", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(CHINA_STAR_CARS.map((n) => [String(n), `${n} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

export function chinaStar(v?: ParamValues): MeshBuilder {
  return buildSeries(CHINA_STAR, CHINA_STAR_PARAMS, resolveParams(CHINA_STAR_PARAMS, v));
}
export function chinaStarLod(v?: ParamValues): MeshBuilder {
  return buildSeriesLod(CHINA_STAR, CHINA_STAR_PARAMS, resolveParams(CHINA_STAR_PARAMS, v));
}

/** The game's figures: a power car 78 t and 4,800 kW, a trailer 48 t; a train adds them up, its two power cars 9,600 kW. */
function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [{ params: { unit: "middleCar" }, weight: CHINA_STAR.weight.middle, power: 0 }];
  for (const n of CHINA_STAR_CARS)
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: 2 * CHINA_STAR.weight.end + (n - 2) * CHINA_STAR.weight.middle, power: 2 * CHINA_STAR.power });
  return { weight: CHINA_STAR.weight.end, power: CHINA_STAR.power, maxspeed: 270, accel: null, variants };
}

export const CHINA_STAR_DESIGN: ProceduralDesign = {
  ...seriesDesign("proc-vehicle-cr-china-star", "DJJ2 China Star", CHINA_STAR, CHINA_STAR_PARAMS, chinaStar, chinaStarLod, "cr-china-star"),
  game: game(),
};
