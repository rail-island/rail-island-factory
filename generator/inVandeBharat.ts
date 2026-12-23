// The Vande Bharat Express (ICF Chennai's trainset, the 2022 shape with the deep black forehead)
// on the series kit's cars (shinkansen.ts): the nose of inVandeBharatNose.ts, the paint, roof,
// underfloor and bogies of inVandeBharatCar.ts, both liveries on the one shape they are photographed
// on (assets/ir-vande-bharat/SOURCES.md). See docs/models/india-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawVandeBharatNose, JOIN, type VbLivery } from "./inVandeBharatNose.ts";
import { BOGIE, bandPanes, bogieBrackets, carFittings, drawBogie, END_BAND, END_DOORS, MID_BAND, MID_DOORS, pantographGear } from "./inVandeBharatCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const faceOf = (livery: VbLivery): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.0, y: [2.3, 3.85] },
  fittings: (m, n) => drawVandeBharatNose(m, (d) => n.s.e * (n.s.xTip - d), livery),
  // the distant model's nose: the cover, the raked black panel between the band's corners
  lodPaint: [{ lat: [-1.6, -1.0], y: [1.3, 3.85], mat: "swoosh" }, { lat: [1.0, 1.6], y: [1.3, 3.85], mat: "swoosh" }],
  lodBands: [[0, 9, "lodFace"]],
  lod: { profile: [[B, 0], [1.4, 0.05], [2.25, 0.7], [3.24, 1.93], [C, JOIN]], corner: [[B, 0.9], [2.25, 0.8], [C, 0.4]], cornerDepth: [[B, 1.2], [2.25, 1.2], [C, 0.1]], rows: [B, 1.4, 2.25, C] },
});

const glass: MaterialSpec = { color: "#2f3a42", metallic: 0.3, roughness: 0.12, glass: true };
/** Both liveries' common paints. */
const COMMON: Record<string, MaterialSpec> = {
  glass, cabGlass: { color: "#303a40", metallic: 0.3, roughness: 0.1, glass: true }, screenGlass: { color: "#6d8288", metallic: 0.35, roughness: 0.08, glass: true },
  lampGlass: { color: "#1b2127", metallic: 0.3, roughness: 0.1, glass: true },
  noseBlack: c("#1a1e24", 0.25), cabSeam: c("#59616a", 0.5), display: c("#353d46", 0.3), amber: c("#f0a23c", 0.4), domeLens: c("#93a3ad", 0.2), markerLens: c("#7f909c", 0.2), lampRing: c("#3c444b", 0.4),
  emblemRed: c("#b8262c"), emblemGold: c("#ecd9a0"), emblemDark: c("#3a3128"), wiper: c("#0f1113", 0.6), horn: c("#1d1f22", 0.5), slot: c("#15171a", 0.6), tread: c("#4a4745", 0.6), bellows: c("#6d747b", 0.7), diaphragm: c("#565c62", 0.7),
  flagOrange: c("#e8792e"), flagWhite: c("#f4f4f1"), flagGreen: c("#1f7a45"), badge: c("#eef0f1"), badgeInk: c("#20252c"), bandBlack: c("#14171b", 0.3), rail: c("#c4c8cb", 0.35),
  acUnit: c("#a9adaf", 0.55), acFrame: c("#8b8f91", 0.6), acGrille: c("#5d6265", 0.7), insulator: c("#7c3a2c", 0.5), pantograph: c("#a13a30", 0.5),
  under: c("#23262a", 0.85), bogieFrame: c("#39414c", 0.75), rubberSpring: c("#17181a", 0.9), damper: c("#4d6079", 0.6), brakeDisc: c("#8f8371", 0.6), bracket: c("#454b52", 0.7),
  caseGrey: c("#5e646a", 0.7), caseGreyLid: c("#6a7076", 0.7), casePale: c("#9fa4a8", 0.6), casePaleLid: c("#adb2b5", 0.6), caseDark: c("#2f3338", 0.8), caseDarkLid: c("#3b4046", 0.75), tank: c("#747a7f", 0.55),
};

const WHITE = "#f0f1ef", BLUE = "#24418f", ORANGE = "#ee6a2b", TAUPE = "#6f655c", DARK = "#23272f";

const WHITE_BLUE: ShinkansenLivery = {
  // the first car of the set at Yesvantpur
  title: "White and blue", number: "IR 235557",
  palette: {
    ...COMMON, white: c(WHITE), shade: c("#d9dbda", 0.5), blue: c(BLUE), doorPale: c("#3f6fae"), swoosh: c(BLUE), lodFace: c(WHITE), roofW: c("#e3e5e5", 0.55), plate: c("#eceeec"),
    lampHead: { color: "#f2f1e6", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#c9433a", roughness: 0.25, lamp: { role: "tail" } }, lampTrim: c("#f2f3f1"), jointPale: c("#a7abad", 0.6), jointDark: c("#1c2025", 0.6),
    logo: c("#22335f"), hornPost: c("#d5d8d9"), crewFrame: c("#b9bdbf", 0.45), crewSash: c("#d5d8d9"), recess: c("#c9cccd", 0.5), ploughMid: c("#e6e8e6"), ploughSide: c(BLUE), lettering: c("#27396b"),
  },
  bands: [[0, 3.27, "white"], [3.27, 9, "blue"]], front: [[0, 9, "white"]],
  doors: [[0, 1.95, "blue"], [1.95, 3.02, "doorPale"], [3.02, 9, "blue"]],
  roof: "roofW", skirt: "shade",
  lodSides: [[0, 1.6, "white"], [1.6, 1.72, "blue"], [1.72, 3.27, "white"], [3.27, 9, "blue"]],
};

const SAFFRON_GREY: ShinkansenLivery = {
  // the first car of the set beside the line (photo-mini-vande-bharat-saffron-grey-livery.jpg)
  title: "Saffron, grey", number: "IR 241555",
  palette: {
    ...COMMON, orange: c(ORANGE), roofO: c("#c9572a", 0.55), taupe: c(TAUPE, 0.45), sideBlack: c(DARK, 0.4), sideLow: c("#1e2126", 0.5), swoosh: c(ORANGE), lodFace: c(ORANGE), plate: c("#333a44", 0.35),
    lampHead: { color: "#e9ecec", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#b9c2c8", roughness: 0.25, lamp: { role: "tail" } }, lampTrim: c("#d8d5cf"), lampEdge: c("#c4531f"), jointPale: c("#a7abad", 0.6), jointDark: c("#5c3a2a", 0.6),
    logo: c("#e8e8e4"), hornPost: c("#d9602a"), crewFrame: c("#c3c8cb", 0.4), crewSash: c("#aeb4b8"), recess: c("#1c2025", 0.6), ploughMid: c("#665f58", 0.6), ploughSide: c("#3a424b"), lettering: c("#f07a3a"),
  },
  bands: [[0, 3.27, "sideBlack"], [3.27, 9, "orange"]], front: [[0, 9, "orange"]],
  doors: [[0, 9, "orange"]],
  roof: "roofO", skirt: "sideLow",
  lodSides: [[0, 1.67, "taupe"], [1.67, 2.0, "orange"], [2.0, 3.27, "sideBlack"], [3.27, 9, "orange"]],
};

/** The series drawn in one livery (the nose and the cars' own paint take it). */
const seriesIn = (livery: VbLivery): ShinkansenSeries => ({
  // 23 m cars, 3.24 m wide, 3.92 m to the coaches' crown
  endLength: 23.0, midLength: 23.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(livery),
  // big panes in one dark band; single-leaf plug doors with a tall round-ended window
  windows: [[2.11, 2.91]], windowW: 1.8, pitch: 1.95, windowFrameMat: "slot", windowCornerR: 0.06, door: [BODY.A + 0.01, 3.26, 2.12, 2.96], doorW: 0.92, doorGlassW: 0.38, doorGlassR: 0.17,
  layout: {
    end: { doors: END_DOORS.map(([a, e], i): [number, number, -1 | 1] => [a, e, i ? 1 : -1]), windows: bandPanes(END_BAND, 1.95) },
    middle: { doors: MID_DOORS.map(([a, e], i): [number, number, -1 | 1] => [a, e, i ? 1 : -1]), windows: bandPanes(MID_BAND, 1.86) },
  },
  // over the windows by the display
  numberAt: livery === "whiteBlue" ? [-2.2, 3.05, 0.13] : [3.2, 3.05, 0.13],
  // (body d) the end car's leading bogie 4.68 m behind the tip, the others 4.05 m from the coupling planes
  endBogies: [4.68 - JOIN, 23.0 - 4.05 - JOIN], midBogies: [3.8, 22.5 - 3.8],
  bogieCentres: 14.9, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, cars: [4, 8], drawBogie, wholeSkirt: true,
  // the grey gangway closing nearly the whole section
  jointShroudProfile: [[1.42, 1.2], [1.15, 3.6], [-1.15, 3.6], [-1.42, 1.2]],
  pantographAt: 15.2, pantographFittings: pantographGear,
  fittings: (m, _b, X, car) => { carFittings(m, X, livery, car); bogieBrackets(m, X, car.trucks); },
  liveries: { whiteBlue: WHITE_BLUE, saffron: SAFFRON_GREY },
  weight: { end: 52, middle: 50 }, power: 1100, maxspeed: 180,
});

export const VANDE_BHARAT: ShinkansenSeries = seriesIn("whiteBlue");
const SAFFRON_SERIES: ShinkansenSeries = seriesIn("saffron");
const painted = (v?: ParamValues): ShinkansenSeries => (v?.livery === "saffron" ? SAFFRON_SERIES : VANDE_BHARAT);

const P = seriesParams(VANDE_BHARAT);

export function irVandeBharat(v?: ParamValues): MeshBuilder { return buildSeries(painted(v), P, v); }
export function irVandeBharatLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(painted(v), P, v); }
