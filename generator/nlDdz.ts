// The NS DDZ ("Dubbeldekker Zonering", also NID): the DD-AR double-deck coaches of the 1990s and their
// mDDM motor cars, rebuilt by NedTrain 2010 - 2014 into 4- and 6-car intercity units. Drawn on the series
// kit (shinkansen.ts) with the class's own cab (nlDdzFace.ts) and car sides, roof, underfloor and bogies
// (nlDdzCar.ts). The unit leads with the motor car mBk (21.39 m on three bogies, one passenger level over
// the machinery, the pantograph over its inner end) and ends with the driving trailer ABvk (26.9 m, double
// deck); between them the Bv and ABv coaches, whose lower deck lies in a well between the bogies. The blue
// follows the decks: a field round each door that turns down into the lower deck's band and up into the
// mBk's one high band, a second band over the coaches' shoulders. Two schemes: 7515 as rebuilt, and the
// DD-AR as built (7847), yellow with the grey dome and the three windscreen panes.
// Measured with cameras fitted to the photographs in assets/ns-ddz/ (SOURCES.md) and the published figures
// (nl.wikipedia "DDZ", "mDDM", "DD-AR"). Registered in nlUnits.ts. See docs/models/netherlands-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { resolveParams } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { diamond } from "./czElectricKit.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { CROWN, ROOF, SHOULDER, ddzFace } from "./nlDdzFace.ts";
import {
  ABVK_BOGIES, ABVK_DOORS, ABVK_LENGTH, ABVK_LOWER, ABVK_WELL, BELLY, COACH_BOGIES, COACH_DOORS, COACH_LENGTH, COACH_LOWER, COACH_WELL, FIELD, FLOOR, FOOT, LOWER, LOWER_BAND,
  MBK_BAND, MBK_BOGIES, MBK_DOORS, MBK_LEFT, MBK_LENGTH, MBK_RIGHT, MBK_ROW, PANTOGRAPH, UPPER_BAND, WELL, WHEEL_R, at, bodyStrips, bogie, mid, roof, sectionOf, sideOf, spansOf, underfloor,
  type Car, type DoorAt,
} from "./nlDdzCar.ts";

const COMMON: Record<string, MaterialSpec> = {
  yellow: c("#fdba12", 0.4), white: c("#f2f3f1", 0.4), black: c("#15171a", 0.4), recess: c("#17181a", 0.9), frame: c("#55544f", 0.6), rubber: c("#2a271d", 0.6), seam: c("#9a7410", 0.6), panelSeam: c("#0f2a6c", 0.5),
  skirtG: c("#3d444c", 0.65), plough: c("#3a4148", 0.7), buffer: c("#3a3c3e", 0.8), bufferStem: c("#232527", 0.8), bufferWorn: c("#55585a", 0.6), underframe: c("#2a2c2e", 0.85),
  lampPod: c("#2b2e32", 0.55), frameSilver: c("#83888b", 0.45), grilleGround: c("#111214", 0.7), grilleSlat: c("#4d5257", 0.5), screenFrame: c("#33373b", 0.6), wiper: c("#16181a", 0.6),
  coupler: c("#45484a", 0.7), couplerPlate: c("#7d8184", 0.5), couplerYellow: c("#d9b323", 0.6), hook: c("#5b4b3d", 0.8), endDoor: c("#4b5054", 0.7), hose: c("#2b2b2a", 0.8),
  rail: c("#e0a51a", 0.5), step: c("#6f7375", 0.6), wheelRim: c("#67605a", 0.6), ventY: c("#dd9d10", 0.55), mark: c("#8c2f22", 0.6), hatchDark: c("#6b5526", 0.8),
  case: c("#3f4347", 0.8), caseLight: c("#5b5f62", 0.75), caseDark: c("#2c2f32", 0.8), bogie: c("#37332f", 0.85), bogieDust: c("#544c42", 0.85), bogieDark: c("#262421", 0.85), damper: c("#77716a", 0.7),
  lampRed: { color: "#a51d1a", metallic: 0, roughness: 0.2, lamp: { role: "tail" } },
};

/** The rebuilt unit's yellow with the blue bands, the blue dome, white figures (7515). */
const DDZ_PAINT: Record<string, MaterialSpec> = {
  ...COMMON, blue: c("#16409f", 0.4), roofG: c("#456079", 0.6), roofM: c("#434850", 0.65), roofRib: c("#5d7a95", 0.6), roofDark: c("#2a3947", 0.7),
  // the front's old pillars seen through the one windscreen
  pillarGlass: { color: "#0e1418", metallic: 0.25, roughness: 0.15, glass: true },
};
/** The DD-AR as built (7847 at Den Haag Laan van NOI): yellow, the grey dome, roof and doors, light blue stripes, black figures. */
const DDAR_PAINT: Record<string, MaterialSpec> = {
  ...COMMON, yellow: c("#f2a81d", 0.4), blue: c("#16409f", 0.4), domeG: c("#70777f", 0.55), roofG: c("#7d8287", 0.6), roofRib: c("#92979b", 0.6), roofDark: c("#3f4449", 0.7), doorGrey: c("#5d666f", 0.5), stripe: c("#5b97d3", 0.45),
  screenFrame: c("#3a4147", 0.55), rail: c("#e39a14", 0.5), hatchDark: c("#3f4449", 0.7),
};

/** The double-deck cars' distant bands and the mBk's. */
const DECK_LOD: ShinkansenLivery["lodSides"] = [[0, LOWER_BAND[0], "yellow"], [LOWER_BAND[0], LOWER_BAND[1], "blue"], [LOWER_BAND[1], UPPER_BAND[0], "yellow"], [UPPER_BAND[0], 9, "blue"]];
const MBK_LOD: ShinkansenLivery["lodSides"] = [[0, MBK_BAND[0], "yellow"], [MBK_BAND[0], 9, "blue"]];

const livery = (rebuilt: boolean, motor: boolean): ShinkansenLivery => ({
  title: rebuilt ? "NS yellow, blue" : "NS yellow, grey", number: rebuilt ? "7515" : "7847",
  palette: rebuilt ? DDZ_PAINT : DDAR_PAINT,
  bands: [[0, SHOULDER, "yellow"]],
  doors: rebuilt ? [[0, FIELD[0], "yellow"], [FIELD[0], FIELD[1], "blue"], [FIELD[1], 9, "yellow"]] : [[0, 9, "doorGrey"]],
  // the white half diamonds on the leaves' meeting edges, at the field's foot
  ...(rebuilt ? { leafShapes: [true, false].map((inner) => ({ mat: "white", inner, proud: 0.0105, pts: [[0.025, FIELD[0] + 0.02], [0.165, FIELD[0] + 0.175], [0.025, FIELD[0] + 0.33]] as const })) } : {}),
  roof: motor && rebuilt ? "roofM" : "roofG", skirt: "skirtG",
  bodyStrips: (end, length) => bodyStrips(end, length, rebuilt ? "blue" : "domeG"),
  lodSides: rebuilt ? (motor ? MBK_LOD : DECK_LOD) : [[0, 9, "yellow"]],
});

const leaves = (doors: readonly DoorAt[], p: (d: number) => number): Array<readonly [number, number, number]> =>
  spansOf(doors, p).flatMap(([a, e]): Array<readonly [number, number, number]> => [[a, (a + e) / 2, -1], [(a + e) / 2, e, 1]]);
const spans = (ws: ReadonlyArray<readonly [number, number]>, p: (d: number) => number): Array<readonly [number, number]> => ws.map(([a, e]): readonly [number, number] => [p(a), p(e)]);
/** The ABvk: the door behind the cab, the lower deck's eight windows, the wide door over the rear bogie. */
const ABVK_LAYOUT: SeriesLayout = { doors: leaves(ABVK_DOORS, at), windows: spans(ABVK_LOWER, at) };
/** The Bv and ABv: a wide door over each bogie, ten lower windows. */
const COACH_LAYOUT: SeriesLayout = { doors: leaves(COACH_DOORS, mid), windows: spans(COACH_LOWER, mid) };
/** The mBk: a door at each end of its one level, six windows a side a little apart. */
const MBK_LAYOUT: SeriesLayout = { doors: leaves(MBK_DOORS, at), windows: [], rows: [spans(MBK_LEFT, at), spans(MBK_RIGHT, at)], rowSides: [-1, 1] };

const fittings = (rebuilt: boolean, endCar: Car): NonNullable<ShinkansenSeries["fittings"]> => (m, b, X, car) => {
  const kind = car.end ? endCar : "coach";
  for (const s of [1, -1]) m.scope(s > 0 ? "right paint" : "left paint", () => sideOf(m, b, X, kind, s, rebuilt, b.length));
  m.scope("roof", () => roof(m, b, X, kind, rebuilt));
  m.scope("underfloor", () => underfloor(m, X, kind));
};

/** The joint's full-width bellows. */
const BELLOWS: ReadonlyArray<readonly [number, number]> = [[-1.24, 1.02], [1.24, 1.02], [1.24, 3.5], [1.1, 3.82], [0.86, 4.1], [0.4, 4.35], [-0.4, 4.35], [-0.86, 4.1], [-1.1, 3.82], [-1.24, 3.5]];

/** The series of one scheme. */
function ddzSeries(rebuilt: boolean): ShinkansenSeries {
  const face = ddzFace(rebuilt, rebuilt ? "7515" : "7847");
  const liveries = (motor: boolean) => ({ yellowBlue: livery(true, motor), yellowGrey: livery(false, motor) });
  const well = { end: [at(ABVK_WELL[0]), at(ABVK_WELL[1])] as const, middle: [mid(COACH_WELL[0]), mid(COACH_WELL[1])] as const };
  return {
    // the ABvk and the coaches; the mBk below (leadEnd)
    endLength: ABVK_LENGTH, midLength: COACH_LENGTH, W: 1.39, Y: BELLY, S: SHOULDER, C: CROWN, lean: 1.385 / 1.39, B: FLOOR, A: FOOT,
    tiltSection: { wa: 1.386 / 1.39, wl: 1.27 / 1.39, roof: ROOF, foldLower: true }, wholeSkirt: true, bodyStep: 3,
    reshape: (b, end) => sectionOf(b, end, end ? well.end : well.middle),
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face,
    windows: [LOWER], windowCornerR: 0.1, windowFrameMat: "frame", windowW: 1.26, pitch: 1.65,
    // the leaves from the balcony floor, a narrow round-ended window in each
    door: [1.17, 3.25, 2.07, 2.95], doorW: 1.9, doorGlassW: 0.25, doorGlassR: 0.12, noDoorStep: true,
    layout: { end: ABVK_LAYOUT, middle: COACH_LAYOUT },
    lowWell: { ...well, Y: WELL.Y, A: WELL.A, B: WELL.B, lodMat: "yellow" },
    endBogies: [at(ABVK_BOGIES[0]), at(ABVK_BOGIES[1])], midBogies: [mid(COACH_BOGIES[0]), mid(COACH_BOGIES[1])], bogieCentres: 20.9, wheelR: WHEEL_R, wheelbase: 2.5,
    drawBogie: (m, xc) => bogie(m, xc, 2.5, false), ownCabCoupler: true, ownNumbers: true, jointShroudProfile: BELLOWS,
    // the mBk leads and raises the pantograph
    endPantograph: "lead", cars: [4, 6],
    fittings: fittings(rebuilt, "ABvk"),
    liveries: liveries(false),
    leadEnd: {
      // the mBk (ex mDDM): 21.39 m, one passenger level over the machinery, no well
      endLength: MBK_LENGTH, windows: [MBK_ROW, MBK_ROW], windowCornerR: 0.07, windowW: 1.2, pitch: 1.65, doorW: 1.3,
      reshape: (b, end) => sectionOf(b, end, null),
      layout: { end: MBK_LAYOUT, middle: COACH_LAYOUT },
      lowWell: false,
      // Bo'Bo'Bo', 2.75 m wheelbase
      endBogies: [at(MBK_BOGIES[0]), at(MBK_BOGIES[2])], endMiddleBogies: [at(MBK_BOGIES[1])], wheelbase: 2.75, drawBogie: (m, xc) => bogie(m, xc, 2.75, true),
      // the diamond pantograph over its inner end
      pantographAt: at(PANTOGRAPH), pantographSeat: CROWN, drawPantograph: (m, x, _y, raised) => diamond(m, { xc: x, roofY: 4.52, baseY: 4.86, raised, arm: 1.42 }),
      fittings: fittings(rebuilt, "mBk"),
      liveries: liveries(true),
      lodRoof: false,
    },
    weight: { end: 64, middle: 50 }, power: 400, maxspeed: 140,
  };
}

/** The DDZ in its own blue bands (the design's series: its game figures and parameters). */
export const DDZ: ShinkansenSeries = ddzSeries(true);
/** The same cars in the DD-AR's scheme. */
export const DDAR: ShinkansenSeries = ddzSeries(false);

const PARAMS = seriesParams(DDZ);
const seriesOf = (v?: ParamValues): ShinkansenSeries => (resolveParams(PARAMS, v).livery === "yellowGrey" ? DDAR : DDZ);

export function nsDdz(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), PARAMS, v); }
export function nsDdzLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), PARAMS, v); }
