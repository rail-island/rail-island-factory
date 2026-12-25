// The AVE S-102 "Pato" (Talgo 350) and its sister, the S-112 of Avlo's trains, on the series kit's cars
// (shinkansen.ts): the nose of esS102Nose.ts, the sides, roofs and running gear of esS102Car.ts, the
// paint and the formation here. A 20.0 m power car at each end and the low 13.14 m Talgo coaches between
// them on single axles shared at the joints; the coach beside a power car stands on an axle of its own
// under its raised roof end. Matched to the photographs in assets/renfe-s102/ (SOURCES.md). See
// docs/models/spain-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawS102Nose, JOIN, NOSE_BOGIE, type NosePaint } from "./esS102Nose.ts";
import { AXLE_R, type Beside, BOGIE, COACH, coachFittings, DOOR, DOOR_Y, drawCoachAxle, drawLoneAxle, drawPowerBogie, END_AXLE, END_DOOR, END_WINDOWS, LONE_SKIRT, PANTOGRAPH, powerFittings, ROOF_Z, tip, turned, WINDOW_Y, WINDOWS } from "./esS102Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (paint: NosePaint): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.9, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.66, y: [2.5, 3.35] },
  fittings: (m, n) => drawS102Nose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  // the distant model's nose: the long low bill, the canopy's hood over it
  lodBands: [[0, 2.1, paint.body], [2.1, 9, "hood"]],
  lod: {
    profile: [[B, 0.12], [1.04, 0], [1.3, 0.18], [2.1, 2.6], [2.5, 3.4], [3.35, 4.55], [C, 6.7]],
    corner: [[B, 0.8], [C, 0.9]], cornerDepth: [[B, 1.15], [1.3, 1.25], [2.1, 2.2], [2.5, 2.4], [3.35, 1.8], [C, 0.2]],
    rows: [B, 1.04, 1.3, 2.1, 2.5, 3.35, C],
  },
});

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
/** What both schemes share (the running numbers, 9671 91-02 002-3 and 9671 9-112 058-3, are drawn with the fittings): the glass, the lamps, the roof gear and the running gear. */
const GEAR: Record<string, MaterialSpec> = {
  aveBlue: c("#2b4a86", 0.35), aveBird: c("#5b86c4", 0.35), aveGold: c("#d6a02c", 0.35),
  slot: c("#1b1d21", 0.6), rubber: c("#17191c", 0.6), under: c("#26292d", 0.85), plough: c("#4a4e52", 0.6), rail: c("#c9cdd0", 0.35),
  screenFrame: c("#23272c", 0.25), screenGlass: pane("#2c3d45"), sideGlass: pane("#1d2a30"), glass: pane("#1a2229", 0.1), mask: c("#15181b", 0.3), rim: c("#1b1e21", 0.5),
  lampPane: c("#7d8b93", 0.15), lampBed: c("#4d5860", 0.15), lampRing: c("#b9c2c8", 0.25), lampBox: c("#c6cdd1", 0.3),
  lampHead: { color: "#f3f6fb", roughness: 0.12, lamp: { role: "head" } }, lampTail: { color: "#c0241c", roughness: 0.2, lamp: { role: "tail" } },
  intake: c("#0f1113", 0.8), shark: c("#e4e5e3", 0.4), display: c("#6f5326", 0.5), insulatorBrown: c("#6b3a30", 0.5), cable: c("#8a4a48", 0.6),
  bogieFrame: c("#53575a", 0.7), axleBox: c("#43474a", 0.7), rubberSpring: c("#1f2123", 0.9), damper: c("#8b9195", 0.5), brakeDisc: c("#6d6a66", 0.6), tread: c("#4a4540", 0.5), hose: c("#33363a", 0.7),
};

/** Renfe's AVE scheme since delivery (2005): white, a grey line over a purple stripe that dip along the bill and wrap round its lip, the blue-grey hood round the cab, grey roofs, the coaches' dark window band. */
const AVE_BANDS: ShinkansenLivery["bands"] = [[0, 0.93, "white"], [0.93, 1.14, "purple"], [1.14, 1.207, "white"], [1.207, 1.293, "stripeGrey"], [1.293, 9, "white"]];
const AVE: ShinkansenLivery = {
  title: "AVE", number: "",
  palette: {
    ...GEAR,
    white: c("#e3e1da", 0.32), purple: c("#74214f", 0.35), stripeGrey: c("#7d7f86", 0.4), hood: { color: "#5f7488", metallic: 0.3, roughness: 0.3 }, bandDark: c("#23292e", 0.2),
    roofG: c("#9aa0a4", 0.5), roofFrame: c("#868c90", 0.5), roofSeam: c("#7c8286", 0.6), seam: c("#8f8d86", 0.6), recess: c("#c4c2ba", 0.5), channel: c("#85878a", 0.5),
    shield: c("#282c30", 0.6), coachSkirt: c("#33373a", 0.6), mesh: c("#33373a", 0.8), meshBar: c("#8b8d8b", 0.6), lettering: c("#2a2c30", 0.5),
  },
  bands: AVE_BANDS,
  lodSideFields: { middle: [{ d: [1.73, 12.31], bands: [[0, 0.93, "white"], [0.93, 1.14, "purple"], [1.14, 1.513, "white"], [1.513, 2.343, "bandDark"], [2.343, 9, "white"]] }] },
  roof: "white", roofStripe: { z: ROOF_Z, mat: "roofG" }, skirt: "white",
};

/** Avlo's, on S-112 sets since 2021: purple all over under a silver hood and roof, orange, turquoise and white ribbons, the coaches' doors orange. */
const AVLO: ShinkansenLivery = {
  title: "Avlo", number: "",
  palette: {
    ...GEAR,
    violet: c("#7c1450", 0.35), orange: c("#f0562a", 0.35), turquoise: c("#4ab8ae", 0.35), white: c("#f1efee", 0.35), hood: { color: "#8c9aa6", metallic: 0.3, roughness: 0.3 },
    roofG: c("#868e94", 0.5), roofFrame: c("#747b80", 0.5), roofSeam: c("#6a7176", 0.6), seam: c("#4d0c32", 0.6), recess: c("#5e0f3d", 0.5), channel: c("#4a0f31", 0.5),
    shield: c("#2b2e32", 0.6), coachSkirt: c("#5d6468", 0.6), mesh: c("#33101f", 0.8), meshBar: c("#6d1a49", 0.6), lettering: c("#eceaea", 0.5),
  },
  bands: [[0, 9, "violet"]],
  doors: [[0, 9, "orange"]],
  roof: "violet", roofStripe: { z: ROOF_Z, mat: "roofG" }, skirt: "violet",
};
const PAINT: Record<string, NosePaint> = { ave: { livery: "ave", body: "white" }, avlo: { livery: "avlo", body: "violet" } };

const NONE: SeriesLayout = { doors: [], windows: [] };
/** A coach between two others: its door by the front end, five windows behind it. */
const MIDDLE: SeriesLayout = { doors: [[DOOR[0], DOOR[1], 1]], windows: WINDOWS };
/** The coach beside a power car: its door close to that end, four windows. */
const BESIDE: SeriesLayout = { doors: [[END_DOOR[0], END_DOOR[1], 1]], windows: END_WINDOWS };
const BESIDE_REAR: SeriesLayout = { doors: turned([END_DOOR]).map((d): readonly [number, number, number] => [d[0], d[1], 1]), windows: turned(END_WINDOWS) };
const BESIDE_BOTH: SeriesLayout = { doors: [[END_DOOR[0], END_DOOR[1], 1]], windows: END_WINDOWS };

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** Half the skirt's opening round a power car's bogie and a coach's axle, the series kit's rule. */
const REACH = BOGIE.half + BOGIE.r + 0.25, AXLE_REACH = AXLE_R + 0.25;
const fittings = (beside: Beside, paint: NosePaint): Fittings => (m: MeshBuilder, _b, X, car) => {
  if (car.end) powerFittings(m, X, car, REACH, paint);
  else coachFittings(m, X, car, beside, AXLE_REACH, paint);
};
/** A lone coach's axles stand just inside its own ends. */
const LONE_AXLE = 0.25;

/** The S-102 in one of its schemes: 20.0 m power cars (Bo'Bo', 1,040 mm wheels) and 13.14 m Talgo coaches on 880 mm wheels, one pair at each joint. */
const series = (paint: NosePaint): ShinkansenSeries => ({
  endLength: 20.0, midLength: 13.14, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wl: BODY.wl, wa: BODY.wa, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(paint),
  trailerSection: { S: COACH.S, C: COACH.C },
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.46, pitch: 1.853, windowCornerR: 0.09,
  door: [DOOR_Y[0], DOOR_Y[1], 1.56, 2.295], doorW: DOOR[1] - DOOR[0], doorGlassW: 0.38, doorGlassR: 0.12,
  layout: { end: NONE, middle: MIDDLE },
  // the power car has no passenger windows; its crew door without a window is drawn with its fittings
  endSides: { windows: [], doors: [] },
  // the power car's bogies, wheels 4.46, 7.07, 15.24 and 17.80 m behind the tip
  endBogies: [tip(NOSE_BOGIE), tip(16.52)], endCarBogie: { wheelbase: 2 * BOGIE.half, wheelR: BOGIE.r },
  bodyStep: 3.3, bogieCentres: 9.1, wheelR: AXLE_R, wheelbase: 0, jacobsTrailers: END_AXLE, minCars: 3, cars: [4, 8],
  drawBogie: drawPowerBogie, drawJacobsBogie: drawCoachAxle,
  // the dark shroud closes the coaches' whole section, a little inside the sides
  jointShroudProfile: [[-1.36, 1.0], [1.36, 1.0], [1.35, 2.94], [1.18, 3.15], [0.8, 3.27], [-0.8, 3.27], [-1.18, 3.15], [-1.35, 2.94]],
  endPantograph: true, pantograph: "single", pantographAt: PANTOGRAPH, pantographSeat: C,
  fittings: fittings("none", paint),
  middleCarAt: (n, k) => {
    if (n === 3) return { layout: { end: NONE, middle: BESIDE_BOTH }, fittings: fittings("both", paint), drawBogie: drawCoachAxle };
    if (k === 1) return { layout: { end: NONE, middle: BESIDE }, fittings: fittings("front", paint), drawBogie: drawCoachAxle };
    if (k === n - 2) return { layout: { end: NONE, middle: BESIDE_REAR }, fittings: fittings("rear", paint), drawBogie: drawCoachAxle };
    return { drawBogie: drawCoachAxle };
  },
  liveries: { ave: AVE, avlo: AVLO },
  weight: { end: 72, middle: 15 }, power: 4000, maxspeed: 330,
});
export const S102: ShinkansenSeries = series(PAINT["ave"]!);
const S102_AVLO: ShinkansenSeries = series(PAINT["avlo"]!);

/** The series for one build: its livery's nose and marks; a lone coach stands on its own two axles. */
export function s102Series(v?: ParamValues): ShinkansenSeries {
  const s = v?.["livery"] === "avlo" ? S102_AVLO : S102;
  return v?.["unit"] === "middleCar" ? { ...s, A: LONE_SKIRT.A, tiltSection: { ...s.tiltSection!, wa: LONE_SKIRT.wa }, jacobsTrailers: LONE_AXLE, drawBogie: drawLoneAxle } : s;
}
