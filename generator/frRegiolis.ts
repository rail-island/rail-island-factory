// The Regiolis (Alstom Coradia Polyvalent; SNCF B 83500 / B 84500 / B 85000 bimodes, Z 51500 / Z 54500
// electrics ...; 2014 -): a low-floor articulated unit, 3, 4 or 6 cars on Jacobs bogies (the end car's
// leading motor bogie under its cab section), 2.85 m wide, 4.295 m high, 160 km/h. The 3-car set is
// 56 m, the 4-car 71.82 m: the end car 20.1 m from its coupler to the joint, the intermediate car
// 15.8 m joint to joint. On the series kit's cars (shinkansen.ts): the cab of frRegiolisNose.ts, the
// sides, roof, underfloor and bogies of frRegiolisCar.ts, measured on the photographs in
// assets/sncf-regiolis/SOURCES.md.
//
// Two schemes: `ter`, the Pays de la Loire's (B 84549, photographed at Montreuil-Bellay): silver, the
// windows in black glazed bands with sloped ends, magenta doors, the cab's flank and the bumper's
// corners cyan; `grandEst`, the Fluo Grand Est (B 83559 at Strasbourg; its cars also B 85073 and
// B 85075 at Paris-Est): white over a navy window band, blue doors, the blue sweeping from the first
// windows over the cab's flank to a point at the lamps. B 83559 is a suburban set: two doors a side in
// its end cars where B 84549 has one.
//
// Used by frUnits.ts. See docs/models/france-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { behind, below, between, BODY, drawRegiolisNose, FENDER, JOIN, REACH, rect, word, type NosePaint, type Poly } from "./frRegiolisNose.ts";
import { carFittings, DOOR, END, GAP, HIGH, jacobsBogie, jointAxle, LOW, MIDDLE, motorBogie, PANTOGRAPH, WHEEL_R, WHEELBASE, type Layout, type Scheme } from "./frRegiolisCar.ts";

/** End car 20.1 m (coupler to joint), intermediate 15.8 m: 3 cars 56.0 m, 4 cars 71.8 m (published 56 / 71.82 m). */
const END_LENGTH = 20.1;
const MID_LENGTH = 15.8;
/** The leading motor bogie behind the bumper's face. */
const LEADING = 4.95;

// ---------------------------------------------------------------------------
// the cab's paint

/** An outline given heights first, drawn level: a figure bounded by curves that run upwards. */
const turned = (q: Poly): Poly => q.map((p): Pt => [p[1], p[0]]);
/** TER Pays de la Loire: the flank cyan from the slanting seam back to the door, the light wedge over it, its foot sole-bar grey under an arc; cyan on the bumper behind its crease. */
const TER_NOSE: NosePaint = {
  flank: "cyan", number: "84549 M",
  fields: [
    { mat: "fairing", polys: between([[1.7, 3.36], [1.83, 3.33], [2.0, 3.24], [2.1, 3.2], [2.2, 3.24], [2.46, 3.29]], [[1.7, 3.9], [1.83, 3.9], [2.0, 3.9], [2.1, 3.9], [2.2, 3.9], [2.46, 3.9]]) },
    { mat: "skirtG", polys: below([[1.0, 0.5], [1.25, 0.7], [1.55, 0.87], [1.95, 0.99], [2.46, 1.05]], 0.3) },
    { mat: "stripeLight", polys: between([[1.07, 2.06], [1.52, 2.14], [1.92, 2.34]], [[1.07, 2.21], [1.52, 2.27], [1.92, 2.4]]).map(turned) },
    { mat: "yellow", polys: between([[1.07, 2.21], [1.52, 2.27], [1.92, 2.4]], [[1.07, 2.34], [1.52, 2.38], [1.92, 2.44]]).map(turned) },
    { mat: "magenta", polys: [[[2.34, 1.07], [2.46, 1.07], [2.46, 1.95], [2.44, 1.92], [2.38, 1.52]]] },
    { mat: "cyanLow", polys: below([[0.3, 1.97], [0.63, 2.08], [1.24, 2.33], [1.97, 2.59], [2.46, 2.73]], 0.3) },
  ],
  bumperFields: [{ mat: "cyan", polys: behind(FENDER, 2) }],
  marks: (lay) => {
    // the region's bow, its name, the SNCF plate
    const bow = (u: number): Poly[] => between([[1.74, u], [1.79, u + 0.035], [1.85, u + 0.05], [1.91, u + 0.035], [1.965, u - 0.01]], [[1.74, u + 0.055], [1.79, u + 0.08], [1.85, u + 0.09], [1.91, u + 0.075], [1.965, u + 0.035]]).map(turned);
    lay.bonnet("regionBlue", bow(-0.46), 0.005); lay.bonnet("lime", bow(-0.4), 0.005);
    lay.bonnet("print", word("PAYS", -0.2, 1.89, 0.07, 0.045, 0.016, 0.012), 0.005);
    lay.bonnet("print", word("LOIRE", -0.2, 1.755, 0.07, 0.04, 0.014, 0.012), 0.005);
    const plate = (u: number, y: number, w: number, h: number): Pt[][] => [[[u, y], [u + w * 0.92, y], [u + w, y + h * 0.55], [u, y + h]], [[u, y + h], [u + w, y + h * 0.55], [u + w * 0.93, y + h * 0.72], [u + w * 0.4, y + h * 1.02]]];
    lay.bonnet("sncfRed", plate(0.0, 1.76, 0.5, 0.24), 0.005);
    lay.bonnet("white", word("SNCF", 0.225, 1.805, 0.115, 0.068, 0.022, 0.02, 0.2), 0.009);
    lay.flank("sncfRed", plate(-0.29, 2.13, 0.58, 0.29), 1.93, 0.005);
    lay.flank("white", word("SNCF", -0.02, 2.19, 0.14, 0.085, 0.026, 0.022, 0.15), 1.93, 0.009);
    lay.flank("white", word("ter", 0, 1.53, 0.16, 0.075, 0.025, 0.02, 0.25), 1.72, 0.005);
  },
};
/** Fluo Grand Est: the flank white, the blue narrowing in an arc from the cab door to the lamp's rear corner, the shell's black over the white. */
const FLUO_NOSE: NosePaint = {
  flank: "noseWhite", number: "83559 L",
  fields: [
    { mat: "fairing", polys: between([[0.3, 2.28], [0.7, 2.5], [1.0, 2.68], [1.3, 2.86], [1.6, 3.02], [1.9, 3.14], [2.2, 3.22], [2.46, 3.27]], [[0.3, 3.9], [0.7, 3.9], [1.0, 3.9], [1.3, 3.9], [1.6, 3.9], [1.9, 3.9], [2.2, 3.9], [2.46, 3.9]]) },
    { mat: "blue", polys: between([[0.4, 1.7], [0.6, 1.79], [0.9, 1.9], [1.2, 1.95], [1.6, 1.99], [2.0, 2.0], [2.46, 1.97]], [[0.4, 2.02], [0.6, 2.18], [0.9, 2.38], [1.2, 2.54], [1.6, 2.72], [2.0, 2.86], [2.46, 2.95]]) },
    { mat: "skirtG", polys: below([[0.74, 0.5], [0.94, 0.72], [1.24, 0.89], [1.65, 0.99], [2.05, 1.04], [2.46, 1.055]], 0.3) },
  ],
  bumperFields: [],
  marks: (lay) => {
    lay.bonnet("plate", [rect(-0.36, 0.52, 1.735, 1.965)], 0.005);
    lay.bonnet("white", word("Grand Est", 0.08, 1.815, 0.115, 0.068, 0.02, 0.018), 0.009);
    lay.bonnet("white", [rect(-0.3, 0.46, 1.762, 1.777)], 0.009);
    lay.flank("plate", [rect(-0.28, 0.28, 1.64, 1.8)], 2.1, 0.005);
    lay.flank("white", word("Grand Est", 0, 1.7, 0.075, 0.043, 0.014, 0.012), 2.1, 0.009);
    lay.flank("sncfRed", [[[-0.21, 1.235], [0.17, 1.235], [0.21, 1.36], [0.02, 1.44], [-0.21, 1.455]]], 2.15, 0.005);
    lay.flank("white", word("SNCF", -0.02, 1.285, 0.1, 0.06, 0.018, 0.016, 0.15), 2.15, 0.009);
  },
};

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const faceOf = (scheme: Scheme): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 6.5, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.25, JOIN]], corner: [[BODY.B, 0.5], [3.25, 0.5]], rows: [BODY.B, 3.25],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.9, y: [2.4, 3.6] },
  fittings: (m, n) => drawRegiolisNose(m, (d) => n.s.e * (n.s.xTip - d), scheme === "ter" ? TER_NOSE : FLUO_NOSE),
  lodBands: [[0, 2.2, "noseWhite"], [2.2, 9, "maskBlack"]],
  lod: { profile: [[BODY.B, 0], [1.9, 0], [2.4, 0.25], [3.4, 1.3], [4.05, 2.4]], corner: [[BODY.B, 0.6], [2.4, 0.9], [4.05, 0.9]], cornerDepth: [[BODY.B, 0.9], [2.4, 1.6], [4.05, 0.6]], rows: [BODY.B, 1.9, 2.4, 3.4, 4.05] },
});

// ---------------------------------------------------------------------------
// the liveries

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** What both schemes share: glass, lamps, the dark parts, the roof's and the running gear's greys. */
const SHARED: Record<string, MaterialSpec> = {
  glass: pane("#20262c"), cabGlass: pane("#20262c"), screenGlass: pane("#1d242b"), domeGlass: pane("#39444d"),
  maskBlack: c("#14171a", 0.25), frameBlack: c("#15171a", 0.45), rubber: c("#1c1d1f", 0.85), screenTint: c("#2f3942", 0.3), blindBar: c("#7e8488", 0.5), wiper: c("#0c0d0f", 0.6),
  alstomPanel: c("#3b4046", 0.4), roundel: c("#c3c9cd", 0.3), lampHousing: c("#1d2023", 0.25), lampRing: c("#5f666c", 0.35), lampBowl: c("#a9b0b5", 0.25),
  lampHead: { color: "#f7f4e8", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#a98a88", roughness: 0.25, lamp: { role: "tail" } },
  seamDark: c("#25282b", 0.7), slotDark: c("#191b1d", 0.8), recessDark: c("#121315", 0.9), white: c("#f0f1f1", 0.45), print: c("#24282d"), lettering: c("#e4e5e4", 0.5), sncfRed: c("#b0193c", 0.45),
  plugGreen: c("#2f8a3f", 0.6), handrail: c("#a7abad", 0.35), cabDoor: c("#d3d5d5", 0.45), stepPlate: c("#75797a", 0.7), header: c("#c9cbca", 0.5), displayLit: c("#e08a1c", 0.5),
  couplerSteel: c("#5d5f55", 0.6), couplerDark: c("#1e2022", 0.75), couplerPale: c("#b4b8b9", 0.4), plateYellow: c("#e3b51f", 0.5), plateBlue: c("#2a5fb4", 0.5), hose: c("#17181a", 0.8), hoseRed: c("#c22a22", 0.5),
  cockRed: c("#b3322b", 0.6), warnYellow: c("#e3b51f", 0.5), cabInside: c("#2b2f33", 0.85), cabSeat: c("#24272b", 0.9),
  roofG: c("#5d6163", 0.75), roofE: c("#8b8f8f", 0.6), roofCase: c("#5b5f60", 0.6), casePlate: c("#7b7f7c", 0.55), roofPipe: c("#8e9294", 0.5), insulator: c("#6b3a30", 0.5), pantograph: c("#4a4e52", 0.5), jointGrey: c("#6f7272", 0.6),
  under: c("#232528", 0.85), caseDark: c("#33373a", 0.75), caseGrey: c("#4d5255", 0.7), plough: c("#2f2f2e", 0.75), damper: c("#777a78", 0.5),
  bogieFrame: c("#45433f", 0.75), bogieLight: c("#5c5852", 0.7), rubberSpring: c("#1a1b1d", 0.9), spring: c("#6b6862", 0.6), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4a47", 0.65), wheel: c("#3e3d3b", 0.65),
};

const TER: ShinkansenLivery = {
  title: "TER", number: "B 84549",
  palette: {
    ...SHARED,
    noseWhite: c("#d3d4d2", 0.35), bumperCheek: c("#c2c3c1", 0.4), cap: c("#4a4c4e", 0.45), trim: c("#56595b", 0.4), fairing: c("#cfd2d3", 0.4), jamb: c("#d3d5d5", 0.4),
    silver: c("#b4b5b3", 0.35), sideSlope: c("#c6c9ca", 0.35), cyan: c("#0f9fe6", 0.4), cyanLow: c("#0c8dd0", 0.4), magenta: c("#8a1c4c", 0.45), yellow: c("#cfd62c", 0.5), stripeLight: c("#b9bcbc", 0.45), lime: c("#cfd62c", 0.5), louvre: c("#26292b", 0.8), regionBlue: c("#1c6fae", 0.5),
    glazing: c("#2e2f2d", 0.3), skirtG: c("#6c6a66", 0.6), seamSide: c("#7c7e7d", 0.6),
  },
  bands: [[0, 0.82, "skirtG"], [0.82, 9, "silver"]],
  doors: [[0, 9, "magenta"]],
  roof: "roofG", skirt: "skirtG",
  lodSides: [[0, 0.82, "skirtG"], [0.82, LOW[0], "silver"], [LOW[0], 2.76, "glazing"], [2.76, 9, "silver"]],
  lodSideFields: { end: [{ d: [0.6, 2.9], bands: [[0, 9, "cyan"]] }] },
};

const GRAND_EST: ShinkansenLivery = {
  title: "Grand Est", number: "B 83559",
  palette: {
    ...SHARED,
    noseWhite: c("#e3e4e3", 0.35), bumperCheek: c("#cfd1d1", 0.4), cap: c("#4b545c", 0.35), trim: c("#a4abb0", 0.35), fairing: c("#1b2028", 0.3), jamb: c("#d5d7d6", 0.4),
    sideWhite: c("#dfe0de", 0.35), sideSlope: c("#d3d5d5", 0.35), blue: c("#1a6fb5", 0.4), doorBlue: c("#1a6cb4", 0.4), plate: c("#1c6cb0", 0.45), lettersBlue: c("#1d4f96", 0.5), lightBlue: c("#6db3d8", 0.45), lime: c("#b3c32c", 0.5), yellow: c("#e0a92a", 0.5),
    louvre: c("#565d63", 0.7), navy: c("#1c2530", 0.3), skirtG: c("#56554f", 0.6), seamSide: c("#8a8d8d", 0.6),
  },
  bands: [[0, 0.82, "skirtG"], [0.82, 9, "sideWhite"]],
  doors: [[0, 0.82, "doorBlue"], [0.82, 1.62, "lime"], [1.62, 9, "doorBlue"]],
  endCarDoors: [[0, 0.82, "doorBlue"], [0.82, 1.62, "lightBlue"], [1.62, 9, "doorBlue"]],
  roof: "roofG", skirt: "skirtG",
  lodSides: [[0, 0.82, "skirtG"], [0.82, LOW[0], "sideWhite"], [LOW[0], 2.48, "navy"], [2.48, 9, "sideWhite"]],
  lodSideFields: { end: [{ d: [0.6, 6.0], bands: [[0, 0.82, "skirtG"], [0.82, 2.0, "sideWhite"], [2.0, 9, "blue"]] }] },
};

// ---------------------------------------------------------------------------
// the series

const spans = (list: readonly Pt[], from: number): Array<[number, number]> => list.map((w): [number, number] => [w[0] - from, w[1] - from]);
/** A car's layout on its body: each doorway two leaves sliding apart. */
const layoutOf = (l: Layout, from: number): SeriesLayout => ({
  doors: l.doors.flatMap((d): Array<[number, number, number]> => { const a = d[0] - from, b = d[1] - from, mid = (a + b) / 2; return [[a, mid, -1], [mid, b, 1]]; }),
  windows: [], rows: [spans(l.low, from), spans(l.high, from)],
});

const MIDDLE_OWN: Partial<ShinkansenSeries> = { numberAt: [14.75 - MID_LENGTH / 2, 0.89, 0.105] };
/** The end car's leading motor bogie leads (under the cab section), Jacobs bogies stand under the joints. */
const seriesOf = (scheme: Scheme): ShinkansenSeries => ({
  endLength: END_LENGTH, midLength: MID_LENGTH, W: BODY.W, Y: 0.95, S: BODY.S, C: 3.22, lean: 1, B: BODY.B, A: BODY.A, arc: 2, tiltSection: { wa: 1, wl: 1, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: faceOf(scheme),
  windows: [LOW, HIGH], windowW: 1.35, pitch: 1.55, windowCornerR: 0.1, windowFrameMat: "frameBlack",
  door: [DOOR[0], DOOR[1], DOOR[2], DOOR[3]], doorW: 1.455, doorGlassW: 0.33, doorGlassR: 0.12,
  layout: { end: layoutOf(scheme === "ter" ? END.ter : END.grandEst, JOIN), middle: layoutOf(MIDDLE, GAP) },
  // the number on the sole bar, behind the cab door and over an intermediate car's rear bogie
  numberAt: [3.87 - JOIN - (END_LENGTH - GAP - REACH - JOIN) / 2, 0.89, 0.105],
  jacobs: true, endBogies: [LEADING - JOIN, 0], bogieCentres: 12.0, wheelR: WHEEL_R, wheelbase: WHEELBASE,
  drawBogie: motorBogie, drawJacobsBogie: jacobsBogie, drawLoneAxle: jointAxle,
  onePantograph: true, pantographAt: PANTOGRAPH - GAP,
  // the car behind the leading one carries the pantograph; the others have a roof and stripes of their own
  middleCarAt: (_n, k) => (k === 1 ? MIDDLE_OWN : { ...MIDDLE_OWN, fittings: (m, _b, X, at) => carFittings(m, X, "middle", scheme, at.length, at.trucks) }),
  fittings: (m, _b, X, at) => carFittings(m, X, at.end ? "end" : "pantograph", scheme, at.length, at.trucks),
  cars: [3, 4, 6],
  liveries: { ter: TER, grandEst: GRAND_EST },
  weight: { end: 45, middle: 35 }, power: 450, maxspeed: 160,
});
/** The set with one door a side in every car (B 84549), and the suburban one (B 83559). */
export const REGIOLIS_SERIES: ShinkansenSeries = seriesOf("ter");
const SUBURBAN: ShinkansenSeries = seriesOf("grandEst");
const PARAMS = seriesParams(REGIOLIS_SERIES);
/** The series a choice is built from; a lone middle car, built as the series' own, takes the middle cars' fields. */
const built = (v?: ParamValues): ShinkansenSeries => {
  const s = v?.livery === "grandEst" ? SUBURBAN : REGIOLIS_SERIES;
  return v?.unit === "middleCar" ? { ...s, ...MIDDLE_OWN } : s;
};

export function sncfRegiolis(v?: ParamValues): MeshBuilder { return buildSeries(built(v), PARAMS, v); }
/** The distant model: the sides up to the fairings' foot, the fairings and the dome closing over them in one roof. */
const farOf = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, S: 3.28, C: 4.05,
  liveries: { ter: { ...TER, roof: "fairing" }, grandEst: { ...GRAND_EST, roof: "fairing" } },
});
export function sncfRegiolisLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(farOf(built(v)), PARAMS, v); }

export const REGIOLIS_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-sncf-regiolis", "Regiolis", REGIOLIS_SERIES, PARAMS, sncfRegiolis, sncfRegiolisLod, "sncf-regiolis", "uic");
