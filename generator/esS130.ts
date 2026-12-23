// The Renfe S-130 (Talgo 250 "Patito") on the series kit's cars (shinkansen.ts): the nose of
// esS130Nose.ts, the sides, roofs and running gear of esS130Car.ts, the paint and the formation here.
// A power car at each end and the low Talgo coaches between them on single axles shared at the joints;
// the coach beside a power car stands on an axle of its own under its raised roof end. Matched to the
// photographs in assets/renfe-s130/ (SOURCES.md). See docs/models/spain-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawS130Nose, JOIN, NOSE_BOGIE, SKIRT_W, STRIPES } from "./esS130Nose.ts";
import { AXLE_R, type Beside, BOGIE, COACH, coachFittings, DOOR, DOOR_Y, drawCoachAxle, drawPowerBogie, END_AXLE, END_WINDOWS, PANTOGRAPHS, powerFittings, turnedSpans, WINDOW_Y, WINDOWS } from "./esS130Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.9, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.7, y: [2.65, 3.45] },
  fittings: (m, n) => drawS130Nose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the round hatch, the hood, the grey cab over its crease
  lodBands: [[0, 2.26, "white"], [2.26, 9, "hoodG"]],
  lod: {
    profile: [[B, 0.3], [1.05, 0], [1.42, 0.42], [2.26, 2.17], [2.65, 2.9], [3.45, 3.85], [3.77, 4.5], [C, JOIN]],
    corner: [[B, 0.8], [C, 0.9]], cornerDepth: [[B, 2.6], [1.42, 2.6], [2.26, 1.6], [2.65, 1.5], [3.45, 1.1], [3.77, 0.6], [C, 0.02]],
    rows: [B, 1.05, 1.42, 2.26, 2.65, 3.45, 3.77, C],
  },
};

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
/** The purple of the stripes and the name. */
const PURPLE = "#74214f";

/** The scheme the S-130s carried in Alvia service from delivery (2007): white, the dark grey cab hood, light grey roofs, two purple stripes that dip toward the nose. */
export function s130Livery(number: string): ShinkansenLivery {
  return {
    title: "Alvia", number,
    palette: {
      white: c("#e9eae8", 0.32), purple: c(PURPLE, 0.35), hoodG: c("#767b80", 0.36), shroudG: c("#858a8f", 0.34), hoodSeam: c("#5d6268", 0.5), roofG: c("#b4bac0", 0.45), roofFrame: c("#9aa1a7", 0.5),
      fender: c("#e4dfcf", 0.4), pillar: c("#c3c8cc", 0.4), rail: c("#d5d8d9", 0.35), recess: c("#8f9598", 0.55), seam: c("#8b9095", 0.6), slot: c("#1b1e22", 0.6), under: c("#26292d", 0.85), ploughG: c("#6d7276", 0.6),
      cabMask: c("#15181c", 0.25), cabGlass: pane("#2a373e"), glass: pane("#1b242c", 0.1), lampPane: c("#8e9ba5", 0.15),
      lampLens: c("#55616b", 0.12), lampCore: c("#8fa0ad", 0.15), lampHead: { color: "#f3f6fb", roughness: 0.12, lamp: { role: "head" } },
      mesh: c("#6f655c", 0.75), meshBar: c("#8c8177", 0.7), post: c("#d9d6ca", 0.45), insulatorBrown: c("#5b3a2c", 0.5), cable: c("#24272a", 0.7), lettering: c("#d9c7d1"),
      bogieFrame: c("#4c5156", 0.7), axleBox: c("#3f4347", 0.7), rubberSpring: c("#1f2123", 0.9), damper: c("#666f76", 0.55), brakeDisc: c("#5f5b55", 0.6), tread: c("#4a4540", 0.5), brass: c("#6d6247", 0.5), hose: c("#5f5332", 0.7),
    },
    bands: [[0, STRIPES.lower[0], "white"], [STRIPES.lower[0], STRIPES.lower[1], "purple"], [STRIPES.lower[1], STRIPES.upper[0], "white"], [STRIPES.upper[0], STRIPES.upper[1], "purple"], [STRIPES.upper[1], 9, "white"]],
    // the coaches' white doors break the stripes
    doors: [[0, 9, "white"]],
    roof: "roofG", skirt: "white",
  };
}

const NONE: SeriesLayout = { doors: [], windows: [] };
/** A coach between two others: its door by the front end, five windows behind it. */
const MIDDLE: SeriesLayout = { doors: [[DOOR[0], DOOR[1], 1]], windows: WINDOWS };
/** The coach beside a power car: three windows, no door. */
const BESIDE: SeriesLayout = { doors: [], windows: END_WINDOWS };
const BESIDE_REAR: SeriesLayout = { doors: [], windows: turnedSpans(END_WINDOWS) };

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** Half the skirt's opening round a power car's bogie and a coach's axle, the series kit's rule. */
const REACH = BOGIE.half + BOGIE.r + 0.25, AXLE_REACH = AXLE_R + 0.25;
const fittings = (beside: Beside): Fittings => (m: MeshBuilder, _b, X, car) => {
  if (car.end) powerFittings(m, X, car, REACH);
  else coachFittings(m, X, car, beside, AXLE_REACH);
};
/** A lone coach's axles stand just inside its own ends. */
const LONE_AXLE = 0.25;

/** The S-130: 20.0 m power cars (Bo'Bo', 1,040 mm wheels) and 13.14 m Talgo coaches on 880 mm wheels, one pair at each joint. */
export const S130: ShinkansenSeries = {
  endLength: 20.0, midLength: 13.14, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { ...SKIRT_W, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  trailerSection: { S: COACH.S, C: COACH.C },
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.58, pitch: 2.0, windowCornerR: 0.08,
  door: [DOOR_Y[0], DOOR_Y[1], 1.62, 2.3], doorW: DOOR[1] - DOOR[0], doorGlassW: 0.26, doorGlassR: 0.06,
  layout: { end: NONE, middle: MIDDLE },
  // the power car has no passenger windows; its crew door without a window is drawn with its fittings
  endSides: { windows: [], doors: [] },
  // the number in the lower stripe, as painted
  numberAt: [1.6, 1.055, 0.085],
  // the power car's bogies, wheels 4.29, 7.15, 14.99 and 17.86 m behind the tip
  endBogies: [NOSE_BOGIE - JOIN, 16.42 - JOIN], endCarBogie: { wheelbase: 2 * BOGIE.half, wheelR: BOGIE.r },
  bogieCentres: 9.1, wheelR: AXLE_R, wheelbase: 0, jacobsTrailers: END_AXLE, minCars: 3, cars: [4, 8],
  drawBogie: drawPowerBogie, drawJacobsBogie: drawCoachAxle,
  // the dark shroud closes the coaches' whole section, a little inside the sides
  jointShroudProfile: [[-1.36, 1.03], [1.36, 1.03], [1.34, 2.95], [1.18, 3.15], [0.8, 3.27], [-0.8, 3.27], [-1.18, 3.15], [-1.34, 2.95]],
  endPantograph: true, pantograph: "single", pantographAt: PANTOGRAPHS[0],
  fittings: fittings("none"),
  middleCarAt: (n, k) => {
    if (n === 3) return { layout: { end: NONE, middle: BESIDE }, fittings: fittings("both"), drawBogie: drawCoachAxle };
    if (k === 1) return { layout: { end: NONE, middle: BESIDE }, fittings: fittings("front"), drawBogie: drawCoachAxle };
    if (k === n - 2) return { layout: { end: NONE, middle: BESIDE_REAR }, fittings: fittings("rear"), drawBogie: drawCoachAxle };
    return { drawBogie: drawCoachAxle };
  },
  liveries: { alvia: s130Livery("130 007") },
  weight: { end: 72, middle: 18 }, power: 2400, maxspeed: 250,
};

/** The series for one build: a lone coach (always one with a door) stands on its own two axles. */
export function s130Series(v?: ParamValues): ShinkansenSeries {
  return v?.["unit"] === "middleCar" ? { ...S130, jacobsTrailers: LONE_AXLE, drawBogie: drawCoachAxle } : S130;
}
