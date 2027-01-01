// NS SGM "Sprinter" (Stadsgewestelijk Materieel, Talbot 1975-1983): the two-car SGM-II and the three-car
// SGM-III suburban units, drawn on the series kit (shinkansen.ts) with the class's own cab (nlSgmFace.ts)
// and car sides, roof, underfloor and bogies (nlSgmCar.ts). Three double doors a side on an end car with
// five and four windows between them, two on the middle car; the starting resistors in an open rack along
// the roof, one single-arm pantograph over the leading car's inner end (the aerial photograph of an
// SGM-III, 2140). Two schemes, each one photographed unit: 2873 as built, NS yellow with grey doors and a
// slate roof, and the modernised SGMm 2133 in the Sprinter scheme of 2003 - 2009, white over yellow and
// blue with the windows in blue bands, the blue cab front, the driver's air conditioning and mirrors, and
// a third door in the middle car. Measured with cameras fitted to the photographs in assets/ns-sgm/
// (SOURCES.md) and the published figures. Registered in nlUnits.ts. See docs/models/netherlands-trains.md.

import type { MaterialSpec } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BELLY, CROWN, FLOOR, ROOF, SHOULDER, sgmFace } from "./nlSgmFace.ts";
import {
  BOGIES, DOOR_W, END_DOORS, END_LENGTH, END_PANES, FIRST_W, MIDDLE_BOGIES, MIDDLE_DOORS, MIDDLE_FIFTH, MIDDLE_FIRST, MIDDLE_SECOND, MID_LENGTH, PANE_W, PANTOGRAPH,
  REVISED_DOOR, SWEEP_FIELD, WHEELBASE, WHEEL_R, WINDOW, at, bogie, endFrame, mid, roof, sideOf, underfloor,
} from "./nlSgmCar.ts";

const COMMON: Record<string, MaterialSpec> = {
  black: c("#15171a", 0.35), recess: c("#141517", 0.9), wiper: c("#2b2e31", 0.6), rail: c("#c4c8ca", 0.4), step: c("#d3d5d3", 0.6),
  couplerRed: c("#b9322d", 0.5), couplerGrey: c("#4b4d4e", 0.7), couplerPlate: c("#7f8487", 0.55), hose: c("#5d6164", 0.7),
  equipDark: c("#34373a", 0.8), grid: c("#1d1f21", 0.85), grille: c("#2e3134", 0.8), strut: c("#6f7476", 0.65), cable: c("#22252a", 0.8), insulator: c("#7a4a3c", 0.5),
  case: c("#6b5d4e", 0.85), caseDark: c("#463e36", 0.85), bogie: c("#4f463c", 0.85), bogieDust: c("#857560", 0.85), bogieDark: c("#2f2b27", 0.85), damper: c("#77716a", 0.7),
  lampRed: { color: "#b3261e", metallic: 0, roughness: 0.2, lamp: { role: "tail" } },
};

/** The scheme as built (2873 at Hoek van Holland in 1990): NS yellow, grey doors, the slate roof with paler hatches, the dark skirt. */
const SGM_YELLOW: ShinkansenLivery = {
  title: "NS yellow, grey", number: "2873",
  palette: {
    ...COMMON, yellow: c("#f6c415", 0.4), doorGrey: c("#696f78", 0.5), roofG: c("#5c6069", 0.65), roofCap: c("#5c6069", 0.65), crownG: c("#4a4d53", 0.7), hatch: c("#85878a", 0.7), skirtG: c("#3b3f45", 0.7),
    skirtEdge: c("#2c2f33", 0.75), lampPod: c("#17181a", 0.4), grilleGround: c("#17181a", 0.6), grilleSlat: c("#5b6064", 0.5), creaseLine: c("#a07d12", 0.6), seamY: c("#8e7019", 0.6), seam: c("#8a8c8b", 0.6),
    lettering: c("#17181a", 0.45), equip: c("#6d7178", 0.65), ladder: c("#4a4e52", 0.7), ventGrey: c("#9c9a90", 0.6), endRing: c("#2a2d30", 0.7),
  },
  bands: [[0, BELLY, "skirtG"], [BELLY, SHOULDER, "yellow"]],
  doors: [[0, 9, "doorGrey"]],
  roof: "roofG", skirt: "skirtG",
  bodyStrips: (_end, length) => [{ d: [0, length], y: [SHOULDER, ROOF[0]![1]], mat: "yellow" }, { d: [0, length], y: [ROOF[4]![1], 9], mat: "crownG" }, { d: [length - 0.11, length], y: [0, 9], mat: "endRing" }],
  lodSides: [[0, BELLY, "skirtG"], [BELLY, SHOULDER, "yellow"]],
};

/** The SGMm's Sprinter scheme (2133 in the Spoorwegmuseum, 2140, 2976, 2983): the blue skirt, the yellow band, white up to the blue edge of the roof. */
const SGM_SPRINTER: ShinkansenLivery = {
  title: "NS Sprinter", number: "2133",
  palette: {
    ...COMMON, white: c("#efefeb", 0.4), yellow: c("#ffc20d", 0.4), skirtBlue: c("#24519b", 0.45), skirtEdge: c("#1d3f78", 0.55), frontBlue: c("#1f4fa8", 0.35), bandBlue: c("#24508f", 0.4),
    roofEdge: c("#2a5199", 0.5), roofSide: c("#6379a6", 0.6), roofCap: c("#7d8aa9", 0.6), crownG: c("#5a5f66", 0.7), hatch: c("#454d5f", 0.7), lineBlue: c("#6d87a8", 0.5), logoBlue: c("#1d2f6b", 0.4),
    lampPod: c("#234f9f", 0.4), grilleGround: c("#5d6264", 0.6), grilleSlat: c("#dfe1e0", 0.4), creaseLine: c("#a3a5a3", 0.6), seam: c("#8f9190", 0.6), frontNo: c("#f4f4f2", 0.4),
    equip: c("#8b8f90", 0.65), ladder: c("#2c55a0", 0.6), ventBrown: c("#4c3d39", 0.7), endRing: c("#1b2766", 0.5),
  },
  bands: [[0, 1.07, "skirtBlue"], [1.07, 1.455, "yellow"], [1.455, SHOULDER, "white"]],
  doors: [[0, 9, "yellow"]],
  roof: "roofEdge", skirt: "skirtBlue",
  sideFields: { end: [{ mat: "roofEdge", pts: SWEEP_FIELD }] },
  bodyStrips: (_end, length) => [{ d: [0, length], y: [ROOF[1]![1], ROOF[4]![1]], mat: "roofSide" }, { d: [0, length], y: [ROOF[4]![1], 9], mat: "crownG" }, { d: [length - 0.11, length], y: [0, 9], mat: "endRing" }],
  lodSides: [[0, 1.07, "skirtBlue"], [1.07, 1.455, "yellow"], [1.455, SHOULDER, "white"]],
};

type Span = readonly [number, number];
const leaf = (d: number): Array<readonly [number, number, number]> => [[d, d + DOOR_W / 2, -1], [d + DOOR_W / 2, d + DOOR_W, 1]];
/** The panes' frames from their front edges. */
const panes = (to: (p: number) => number, ds: readonly number[], w: number): Span[] => ds.map((d): Span => [to(d) - 0.02, to(d + w) + 0.02]);

/** The end car (both schemes): the door behind the cab, five windows, the middle door, four windows, the door at the inner end. */
const END: SeriesLayout = { doors: END_DOORS.flatMap((d) => leaf(at(d))), windows: END_PANES.flatMap((g) => panes(at, g, PANE_W)) };
const FIRST_CLASS = MIDDLE_FIRST.flatMap((g) => panes(mid, g, FIRST_W));
/** The middle car: the wide first class windows, a door, the second class ones, a door; on the SGMm the revision's third door between the classes. */
const MID: SeriesLayout = { doors: MIDDLE_DOORS.flatMap((d) => leaf(mid(d))), windows: [...FIRST_CLASS, ...panes(mid, [MIDDLE_FIFTH, ...MIDDLE_SECOND], PANE_W)] };
const MID_M: SeriesLayout = { doors: [MIDDLE_DOORS[0]!, REVISED_DOOR, MIDDLE_DOORS[1]!].flatMap((d) => leaf(mid(d))), windows: [...FIRST_CLASS, ...panes(mid, MIDDLE_SECOND, PANE_W)] };

const fittings = (modern: boolean, number: string): NonNullable<ShinkansenSeries["fittings"]> => (m, b, X, car) => {
  for (const s of [1, -1]) m.scope(s > 0 ? "right paint" : "left paint", () => sideOf(m, b, X, car.end, s, modern, number));
  m.scope("roof", () => roof(m, b, X, car.end, modern, !car.rearEndCar));
  m.scope("underfloor", () => underfloor(m, X, car.end));
  m.scope("end frames", () => { endFrame(m, b, X, -1); if (!car.end) endFrame(m, b, X, 1); });
};

const BASE = {
  // 52.2 m for two cars and 78.7 m for three over the couplers, 3.89 m high (nl.wikipedia "Stadsgewestelijk Materieel")
  endLength: END_LENGTH, midLength: MID_LENGTH, W: 1.4, Y: BELLY, S: SHOULDER, C: CROWN, lean: 1.345 / 1.4, B: FLOOR, A: 0.96,
  tiltSection: { wa: 1.379 / 1.4, wl: 1.365 / 1.4, roof: ROOF }, wholeSkirt: true, bodyStep: 3,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0] as const, lamps: [0, 0] as const,
  windows: [WINDOW], windowCornerR: 0.08, windowW: PANE_W, pitch: 1.69,
  // doors 1.34 m wide, a narrow round-ended window in each leaf
  door: [1.05, 3.16, 1.96, 2.86] as const, doorW: DOOR_W, doorGlassW: 0.3, doorGlassR: 0.12, noDoorStep: true,
  // Bo'Bo' end cars, 2'2' middle cars
  bogieCentres: 18.5, wheelR: WHEEL_R, wheelbase: WHEELBASE, endBogies: [at(BOGIES[0]), at(BOGIES[1])] as const, midBogies: [mid(MIDDLE_BOGIES[0]), mid(MIDDLE_BOGIES[1])] as const,
  drawBogie: (m, xc, car) => bogie(m, xc, car.cab), ownCabCoupler: true, ownNumbers: true,
  // one pantograph on a unit, over the leading car's inner end, its knee toward the cab
  endPantograph: "lead", pantographAt: at(PANTOGRAPH), pantographKneeForward: true, pantographSeat: CROWN + 0.05,
  rearEnd: { layout: END },
  lodRoof: { d: [7, 17], hw: 0.7, y: [CROWN - 0.1, 4.16], mat: "equipDark" },
  cars: [2, 3],
  // 106 t for two cars, 142 t for three; 8 x 160 kW, all on the end cars (nl.wikipedia)
  weight: { end: 53, middle: 36 }, power: 640, maxspeed: 125,
} satisfies Omit<ShinkansenSeries, "liveries" | "cabFace">;

/** The original SGM (the default, `yellowGrey`). */
export const SGM: ShinkansenSeries = {
  ...BASE, cabFace: sgmFace(false, SGM_YELLOW.number),
  layout: { end: END, middle: MID },
  fittings: fittings(false, SGM_YELLOW.number),
  liveries: { yellowGrey: SGM_YELLOW, sprinter: SGM_SPRINTER },
};

/** The modernised SGMm (the `sprinter` scheme). */
export const SGM_M: ShinkansenSeries = {
  ...SGM, cabFace: sgmFace(true, SGM_SPRINTER.number),
  layout: { end: END, middle: MID_M },
  fittings: fittings(true, SGM_SPRINTER.number),
};

/** The series a selection draws: the Sprinter scheme is the modernised unit. */
export const sgmSeries = (v?: { livery?: string }): ShinkansenSeries => (v?.livery === "sprinter" ? SGM_M : SGM);

/**
 * The game's figures, the series kit's with the middle car unpowered: the kit gives every car the
 * motor car's power, the SGM-III's middle car (2'2') has none (1,280 kW for two and three cars).
 */
export function sgmGame(g: GameProperties): GameProperties {
  return {
    ...g,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, power: 0 } : v.params.unit === "train" ? { ...v, power: 2 * BASE.power } : v)),
  };
}
