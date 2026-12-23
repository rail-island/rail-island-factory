// The OBB class 4744 "Cityjet" (Siemens Desiro ML, 2016-), on the series kit's cars (shinkansen.ts): three
// aluminium cars on conventional bogies (Bo'Bo' + 2'2' + Bo'Bo', no Jacobs bogies), 75.152 m over the couplers.
// The regional layout: one double plug door a side on each end car and two on the middle car, four a side in all
// (the S-Bahn's 4746 has six); the long low window strip between the bogies, the shorter, higher windows over
// them. The cab is atObb4744Nose.ts, the sides, roof, skirt and bogies atObb4744Car.ts, measured on the
// photographs in assets/obb-4744/ (SOURCES.md). One pantograph, on the 4744.0 end car over its rear bogie.
// Used by atUnits.ts. See docs/models/austria-units.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCityjetNose, HIGH as RED_FOOT, JOIN, LOW as RED_LOW, MID as RED_MID, TOP } from "./atObb4744Nose.ts";
import { carBogie, DOOR_Y, END, END_DOOR, END_HIGH_PANES, END_LOW_PANES, endFittings, HALF, HIGH, LEAF_GLASS, LOW, MID, MID_BOGIES, MID_DOORS, MID_HIGH_PANES, MID_LOW_PANES, middleFittings, PANTOGRAPH, STRIPE, TRAILER_WHEEL, WHEEL } from "./atObb4744Car.ts";

/** The running number of the photographed pantograph car (photo-class-4744-desiro-emu.jpg). */
const NUMBER = "4744 036";

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
export const OBB4744_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 7.42, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.deck, JOIN]], corner: [[BODY.B, 0.5], [BODY.deck, 0.5]], rows: [BODY.B, BODY.deck],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.45, 3.2] },
  fittings: (m, n) => drawCityjetNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  lodBands: [[0, BODY.A, "skirt"], [BODY.A, 1.945, "orange"], [1.945, 2.35, "white"], [2.35, 9, "maskBlack"]],
  lod: { profile: [[BODY.B, 0.5], [1.55, 0.51], [2.35, 0.74], [3.2, 1.45], [BODY.deck, 1.95]], corner: [[BODY.B, 0.45], [BODY.deck, 0.45]], cornerDepth: [[BODY.B, 0.75], [2.35, 0.8], [BODY.deck, 0.65]], rows: [BODY.B, 1.55, 2.35, 3.2, BODY.deck] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  white: c("#eceef0", 0.35), red: c("#de2a24", 0.35), orange: c("#f3441f", 0.35), orangeLow: c("#e93a24", 0.35), redLow: c("#d42830", 0.35), frameRed: c("#e02a22", 0.35), logoRed: c("#cf1f2c", 0.4),
  skirt: c("#33353a", 0.6), band: c("#1c2125", 0.25), doorG: c("#1c1f22", 0.35), brandGrey: c("#5c6167", 0.45),
  glass: pane("#1d2327"), cabGlass: pane("#23292e"), screenGlass: pane("#2f3d47"),
  maskBlack: c("#14171a", 0.25), faceBlack: c("#262c32", 0.22), frameDark: c("#363c41", 0.4), frameBlack: c("#181c1f", 0.4), frameGrey: c("#6d757c", 0.4), displayDark: c("#23292e", 0.3), displayLit: c("#f39a34", 0.4),
  lampUnit: c("#262b30", 0.3), lampRing: c("#8d9499", 0.3), lampHead: { color: "#fbf4dc", roughness: 0.2, lamp: { role: "head" } }, lampSmall: { color: "#efe2ad", roughness: 0.25, lamp: { role: "head" } },
  signWhite: c("#f2f3f1"), signPale: c("#c9cccb", 0.6), signBlue: c("#4a5fc0", 0.45), signYellow: c("#e6b21c"), lettering: c("#c9cccb", 0.6),
  roofG: c("#5b6066", 0.65), cowlG: c("#2d343c", 0.35), equipDark: c("#393d43", 0.6), equipG: c("#5a6067", 0.6), housingTop: c("#4a5058", 0.5), latchPale: c("#9a9d95", 0.6), slotDark: c("#17191c", 0.8),
  seamDark: c("#26282b", 0.7), rubber: c("#1c1d1f", 0.85), rail: c("#c4c8ca", 0.35), steelPale: c("#a5a9ab", 0.45), endDark: c("#24272b", 0.8),
  recess: c("#17191b", 0.85), under: c("#232527", 0.85), bufferG: c("#25282b", 0.6), bufferRib: c("#3b3f43", 0.6), ploughG: c("#383b3e", 0.65), couplerDark: c("#1b1d1f", 0.8), couplerPlate: c("#6f6a62", 0.65), couplerSteel: c("#a29e95", 0.5),
  caseDark: c("#2f3235", 0.75), caseGrey: c("#54595d", 0.7), bogieFrame: c("#3d3833", 0.8), bogieLight: c("#524b44", 0.75), damper: c("#46484a", 0.6), hose: c("#8f8c84", 0.7), springDark: c("#26272a", 0.6), rubberSpring: c("#1c1c1e", 0.9), tread: c("#46423e", 0.55), wheelPlate: c("#3f3b37", 0.7),
};

/** The Cityjet paint: white over a blend from red over orange to red, in four flat bands, on a dark foot; black doors. */
const CITYJET: ShinkansenLivery = {
  title: "Cityjet", number: NUMBER, palette: PAINT,
  bands: [[0, BODY.A, "skirt"], [BODY.A, RED_LOW, "redLow"], [RED_LOW, RED_MID, "orangeLow"], [RED_MID, RED_FOOT, "orange"], [RED_FOOT, TOP, "red"], [TOP, 9, "white"]],
  // the distant model: the blend as one band
  lodSides: [[0, BODY.A, "skirt"], [BODY.A, TOP, "orange"], [TOP, 9, "white"]],
  doors: [[0, 9, "doorG"]], leafEdgeStripe: { w: STRIPE, mat: "white" }, roof: "roofG", skirt: "skirt",
};

type Span = [number, number];
const behind = (spans: readonly Pt[], by: number): Span[] => spans.map((w): Span => [w[0] - by, w[1] - by]);
/** A doorway of two leaves sliding apart. */
const door = (w: Pt, by: number): Array<[number, number, number]> => { const a = w[0] - by, e = w[1] - by; return [[a, (a + e) / 2, -1], [(a + e) / 2, e, 1]]; };

/** The front bogie behind the coupler's face. */
const PIVOT = 4.8;
/** The skirt's hem from the cab to the first bogie's opening, then between and behind the bogies. */
const HEM: Pt[] = [[0, 0.87], [PIVOT - JOIN - 1.5, 0.87], [PIVOT - JOIN + 1.5, BODY.B]];

const LEAD: Partial<ShinkansenSeries> = { fittings: (m, _b, X, car) => (car.end ? endFittings(m, X, car.trucks, true) : middleFittings(m, X, car.trucks)) };

export const OBB4744: ShinkansenSeries = {
  // 75.152 m over the couplers (de.wikipedia "OBB 4744"): end cars 25.18 m, the middle car 24.79 m; 2.82 m wide
  endLength: 25.18, midLength: 24.79, W: BODY.W, Y: 1.1, S: BODY.S, C: 3.56, lean: 1, B: BODY.B, A: BODY.A, arc: 2, tiltSection: { wa: 1, wl: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: OBB4744_FACE,
  windows: [[HIGH[0], HIGH[1]], [LOW[0], LOW[1]]], windowW: 1.8, pitch: 2.0, windowFrameMat: "frameBlack", windowCornerR: 0.05,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: END_DOOR[1] - END_DOOR[0], doorGlassW: LEAF_GLASS[2], doorGlassR: 0.04,
  layout: {
    end: { doors: door(END_DOOR, JOIN), windows: [], rows: [behind(END_HIGH_PANES, JOIN), behind(END_LOW_PANES, JOIN)] },
    middle: { doors: MID_DOORS.flatMap((w) => door(w, 0)), windows: [], rows: [behind(MID_HIGH_PANES, 0), behind(MID_LOW_PANES, 0)] },
  },
  numberAt: [-0.5, 0.79, 0.075],
  railcarUnderside: { Y: [[0, 1.1]], A: [[0, BODY.A]], B: HEM },
  // the end cars' bogies 16.24 m apart, 850 mm motor wheels; the middle car's trailing 760 mm ones nearer its ends
  endBogies: [PIVOT - JOIN, PIVOT - JOIN + 16.24], midBogies: [MID_BOGIES[0], MID_BOGIES[1]],
  bogieCentres: 16.24, wheelR: TRAILER_WHEEL, wheelbase: 2 * HALF, endCarBogie: { wheelbase: 2 * HALF, wheelR: WHEEL },
  drawBogie: (m, xc) => carBogie(m, xc),
  // one single-arm pantograph, on the 4744.0 end car over its rear bogie, its knee toward the joint
  endPantograph: "lead", pantographAt: PANTOGRAPH - JOIN, pantographSeat: BODY.deck, leadEnd: LEAD,
  lodRoof: { d: [2.2, 20.5], hw: 0.85, y: [3.55, 4.1], mat: "equipDark" },
  lodMiddleRoofBlocks: [{ d: [5.9, 11.3], hw: 0.8, y: [3.55, 4.12], mat: "equipDark" }],
  fittings: (m, _b, X, car) => (car.end ? endFittings(m, X, car.trucks, false) : middleFittings(m, X, car.trucks)),
  cars: [3],
  liveries: { cityjet: CITYJET },
  weight: { end: 52, middle: 41 }, power: 867, maxspeed: 160,
};
if (Math.abs(OBB4744.endLength - 0.25 - END) > 1e-6 || Math.abs(OBB4744.midLength - 0.5 - MID) > 1e-6) throw new Error("obb 4744: the bodies' ends do not match the cars' lengths");

const P = seriesParams(OBB4744);

export function obb4744(v?: ParamValues): MeshBuilder { return buildSeries(OBB4744, P, v); }
export function obb4744Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(OBB4744, P, v); }

export const OBB4744_DESIGN: ProceduralDesign = seriesDesign("proc-vehicle-obb-4744", "OBB 4744 Cityjet", OBB4744, P, obb4744, obb4744Lod, "obb-4744", "uic");
