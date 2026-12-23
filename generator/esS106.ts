// The Talgo Avril, Renfe class 106, on the series kit's cars (shinkansen.ts): the nose of esS106Nose.ts,
// the sides, roofs and running gear of esS106Car.ts, the paint and the formation here. A power car
// without passengers at each end and the wide, low Talgo cars between them on single axles shared at
// the joints; the car beside a power car stands on an axle of its own under its raised roof end.
// Matched to the photographs in assets/renfe-s106/ (SOURCES.md). See docs/models/spain-trains.md.
//
// Published (fr.wikipedia, Transportrail 2021): power cars 19.37 m, cars 13.21 m (the two beside the
// power cars 14.94 m, drawn as long as the others), 8,000 kW, 329 t empty, 3.2 m wide (drawn 3.02 m
// inside the UIC gauge's 3.1 m), 330 km/h.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { AXLE_R, drawCoachAxle } from "./esS130Car.ts";
import { BODY, drawS106Nose, JOIN, NOSE_BOGIE, type NosePaint } from "./esS106Nose.ts";
import { type Beside, BOGIE, COACH, coachFittings, DOOR, DOOR_Y, drawPowerBogie, END_AXLE, PANTOGRAPHS, powerFittings, turnedSpans, WINDOW_Y, WINDOWS, WINDOWS_BOTH } from "./esS106Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (paint: NosePaint): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.9, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.62, y: [2.9, 3.62] },
  fittings: (m, n) => drawS106Nose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  // the distant model's nose: the dark foot, the cover, the black hood
  lodBands: [[0, 0.8, "dark"], [0.8, 1.85, paint.side], [1.85, 9, "hood"]],
  lod: {
    profile: [[B, 0.45], [0.95, 0], [1.85, 0.72], [2.9, 2.25], [3.62, 3.72], [C, JOIN]],
    corner: [[B, 0.85], [C, 0.9]], cornerDepth: [[B, 1.8], [0.95, 1.9], [1.85, 1.5], [2.9, 1.35], [3.62, 1.2], [C, 0.02]],
    rows: [B, 0.95, 1.85, 2.9, 3.62, C],
  },
});

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
const common: Record<string, MaterialSpec> = {
  hood: c("#202226", 0.28), glazing: c("#0f1114", 0.2), hoodSeam: c("#090a0b", 0.5), dark: c("#1f2124", 0.6), seam: c("#2a1f2c", 0.6), slot: c("#111215", 0.7), rim: c("#0c0d0f", 0.35), bolt: c("#a9abb0", 0.4), under: c("#222427", 0.85),
  screenGlass: pane("#3a4a50"), glass: pane("#1e2429", 0.1), lampPane: c("#aebac0", 0.12), lampLens: c("#aab7be", 0.12), lampBed: c("#5c666d", 0.3),
  lampHead: { color: "#f3f6fb", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#b3202a", roughness: 0.2, lamp: { role: "tail" } },
  rail: c("#b9bcc0", 0.35), wiper: c("#0b0c0d", 0.6), fairing: c("#5d6670", 0.45), roofSeam: c("#7c858e", 0.5), insulatorBrown: c("#5b3a2c", 0.5),
  bogieFrame: c("#3a3d41", 0.7), axleBox: c("#2f3235", 0.7), rubberSpring: c("#1b1d1f", 0.9), damper: c("#7b848c", 0.45), brakeDisc: c("#6b6863", 0.6), tread: c("#4a4540", 0.5),
};

/** Avlo: magenta, the dark plum nose, the turquoise, white and orange sweeps running up the cab's shoulder to the black hood, orange doors, white car roofs. */
const AVLO: ShinkansenLivery = {
  title: "Avlo", number: "106 051",
  palette: { ...common, magenta: c("#a0148a", 0.32), plum: c("#5a1450", 0.32), orange: c("#f4702a", 0.38), white: c("#f3f6f6", 0.4), turquoise: c("#4fd3dc", 0.38), edge: c("#75869a", 0.4), roofG: c("#dfe3e6", 0.45), recess: c("#5e1048", 0.5), louvre: c("#8d1f74", 0.5), louvreFrame: c("#8a1572", 0.45), lettering: c("#f0e8ef", 0.5) },
  bands: [[0, 9, "magenta"]],
  doors: [[0, 9, "orange"]], roof: "edge", skirt: "dark",
  lodSides: [[0, 9, "magenta"]],
};

/** AVE: cream white, the aubergine foot between the bogies under a grey line, the grey and aubergine name and V. */
const AVE: ShinkansenLivery = {
  title: "AVE", number: "106 064",
  palette: { ...common, hood: c("#36373d", 0.35), hoodSeam: c("#1b1c1f", 0.5), white: c("#e9e4d8", 0.32), purple: c("#6e2650", 0.4), aveGrey: c("#92959a", 0.4), edge: c("#8d939d", 0.4), roofG: c("#d5d6d4", 0.45), recess: c("#6d6a66", 0.5), louvre: c("#8f877b", 0.5), louvreFrame: c("#cfcabf", 0.45), lettering: c("#3a2d3a", 0.5), seam: c("#5c5852", 0.6) },
  bands: [[0, 9, "white"]],
  roof: "edge", skirt: "dark",
};

const AVLO_PAINT: NosePaint = { livery: "avlo", side: "magenta", unit: "51" };
const AVE_PAINT: NosePaint = { livery: "ave", side: "white", unit: "64" };

const NONE: SeriesLayout = { doors: [], windows: [] };
/** A car between two others: its door by the front end, five windows behind it. */
const MIDDLE: SeriesLayout = { doors: [[DOOR[0], DOOR[1], 1]], windows: WINDOWS };
/** The car beside a power car: equipment in place of the door. */
const BESIDE: SeriesLayout = { doors: [], windows: WINDOWS };
const BESIDE_BOTH: SeriesLayout = { doors: [], windows: WINDOWS_BOTH };
const BESIDE_REAR: SeriesLayout = { doors: [], windows: turnedSpans(WINDOWS) };

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** Half the skirt's opening round a power car's bogie and a car's axle, the series kit's rule. */
const REACH = BOGIE.half + BOGIE.r + 0.25, AXLE_REACH = AXLE_R + 0.25;
const fittings = (beside: Beside, paint: NosePaint): Fittings => (m: MeshBuilder, _b, X, car) => {
  if (car.end) powerFittings(m, X, car, REACH, paint);
  else coachFittings(m, X, car, beside, AXLE_REACH, paint);
};
/** A lone car's axles stand just inside its own ends. */
const LONE_AXLE = 0.25;

/** Where a car's number stands: from its middle, height, size. */
const CAR_NUMBER = [5.35, 1.2, 0.09] as const, BESIDE_NUMBER = [5.1, 1.2, 0.09] as const;

/** The class 106 in one livery's paint: 19.4 m power cars over the couplers and 13.21 m Talgo cars on 880 mm wheels, one pair at each joint. */
const seriesIn = (paint: NosePaint): ShinkansenSeries => ({
  endLength: 19.4, midLength: 13.21, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(paint),
  trailerSection: { S: COACH.S, C: COACH.C },
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.5, pitch: 1.875, windowCornerR: 0.1,
  // a single plug door with a tall narrow window
  door: [DOOR_Y[0], DOOR_Y[1], 1.72, 2.62], doorW: DOOR[1] - DOOR[0], doorGlassW: 0.2, doorGlassR: 0.06,
  layout: { end: NONE, middle: MIDDLE },
  // the power car has no passenger windows; its cab door without one is drawn with the nose
  endSides: { windows: [], doors: [] },
  numberAt: [1.9, 1.3, 0.09],
  endBogies: [NOSE_BOGIE - JOIN, 15.97 - JOIN], endCarBogie: { wheelbase: 2 * BOGIE.half, wheelR: BOGIE.r },
  bogieCentres: 8.0, wheelR: AXLE_R, wheelbase: 0, jacobsTrailers: END_AXLE, minCars: 3, cars: [4, 8],
  drawBogie: drawPowerBogie, drawJacobsBogie: drawCoachAxle,
  // the dark bellows close the cars' whole section, a little inside the sides
  jointShroudProfile: [[-1.38, 1.03], [1.38, 1.03], [1.34, 3.2], [1.2, 3.44], [0.8, 3.58], [-0.8, 3.58], [-1.2, 3.44], [-1.34, 3.2]],
  endPantograph: true, pantograph: "single", pantographAt: PANTOGRAPHS[0], pantographKneeForward: true,
  fittings: fittings("none", paint),
  middleCarAt: (n, k) => {
    if (n === 3) return { layout: { end: NONE, middle: BESIDE_BOTH }, fittings: fittings("both", paint), drawBogie: drawCoachAxle, numberAt: BESIDE_NUMBER };
    if (k === 1) return { layout: { end: NONE, middle: BESIDE }, fittings: fittings("front", paint), drawBogie: drawCoachAxle, numberAt: BESIDE_NUMBER };
    if (k === n - 2) return { layout: { end: NONE, middle: BESIDE_REAR }, fittings: fittings("rear", paint), drawBogie: drawCoachAxle, numberAt: BESIDE_NUMBER };
    return { numberAt: CAR_NUMBER, drawBogie: drawCoachAxle };
  },
  liveries: { avlo: AVLO, ave: AVE },
  weight: { end: 68, middle: 16 }, power: 4000, maxspeed: 330,
});

export const S106: ShinkansenSeries = seriesIn(AVLO_PAINT);
const S106_AVE: ShinkansenSeries = seriesIn(AVE_PAINT);

/** The series for one build: the livery's own nose and sides; a lone car (always one with a door) stands on its own two axles. */
export function s106Series(v?: ParamValues): ShinkansenSeries {
  const s = v?.["livery"] === "ave" ? S106_AVE : S106;
  return v?.["unit"] === "middleCar" ? { ...s, jacobsTrailers: LONE_AXLE, drawBogie: drawCoachAxle, numberAt: CAR_NUMBER } : s;
}
