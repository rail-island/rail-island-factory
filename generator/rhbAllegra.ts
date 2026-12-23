// The Rhaetian Railway's ABe 8/12 "Allegra" (Stadler, 2009): two motor end cars and a low-floor
// middle car, 49.5 m over the couplers, on the series kit's cars (shinkansen.ts): the cab of
// rhbAllegraNose.ts, the sides, roof, underfloor and bogies of rhbAllegraCar.ts, measured on the
// photographs in assets/rhb-allegra/SOURCES.md. Unit 3507 "Benedetg Fontana" in the plain red.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "Allegra".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { BODY, drawAllegraNose, JOIN, NUMBER } from "./rhbAllegraNose.ts";
import { carFittings, DOOR_Y, END_DOOR, FIRST_CLASS, LEAF_GLASS, MIDDLE_DOOR, MIDDLE_PANES, MOTOR, motorBogie, PANE_Y, SECOND_CLASS, TRAILER, trailerBogie } from "./rhbAllegraCar.ts";

// Published figures (the German Wikipedia article on the class): 49,500 mm over the couplers,
// 2,650 mm wide, 3,800 mm high, driving wheels 810 mm, trailing wheels 685 mm.
/** The coupler's plate ahead of the shield. */
const REACH = 0.44;

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.0, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.95, y: [1.9, 3.2] },
  fittings: (m, n) => drawAllegraNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.02, "red"], [1.02, 1.1, "stripe"], [1.1, 9, "red"]],
  lod: { profile: [[BODY.B, 0], [1.85, 0.05], [BODY.C, 0.75]], corner: [[BODY.B, 0.75], [BODY.C, 0.9]], cornerDepth: [[BODY.B, 0.9], [BODY.C, 0.5]], rows: [BODY.B, 1.85, BODY.C] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PAINT: Record<string, MaterialSpec> = {
  red: c("#cf1a26", 0.35), redLow: c("#a91320", 0.4), seamRed: c("#7f0d17", 0.6), stripe: c("#dcdcd8", 0.45), yellow: c("#f0b800"), doorWhite: c("#dfe0de", 0.4), lettering: c("#f1f1ee"),
  glass: pane("#2c353e"), cabGlass: pane("#4a5a62"), screenGlass: pane("#566a76"),
  maskBlack: c("#121418", 0.25), frameBlack: c("#15171a", 0.45), display: c("#22261f", 0.3), displayLit: c("#c9d84a", 0.4),
  roofSilver: c("#b9bdc0", 0.42), roofGrey: c("#84898d", 0.65), roofDark: c("#4a4f54", 0.7), roofPale: c("#cdccc4", 0.6), roofMesh: c("#6f7478", 0.8), roofBlue: c("#27334f", 0.5), plugPale: c("#d9d3a2", 0.6),
  seamDark: c("#26282b", 0.7), slotDark: c("#17191b", 0.8), rail: c("#c9cccd", 0.35), rubber: c("#1c1d1f", 0.85), wiper: c("#0c0d0f", 0.6), mirrorBlack: c("#17181a", 0.6), mirrorFace: c("#8fa0a8", 0.15),
  lampPod: c("#141619", 0.35), lampPlate: c("#c3c9cc", 0.4), lampRing: c("#6f777d", 0.3), lampHead: { color: "#f7f2df", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#b9b3ae", roughness: 0.25, lamp: { role: "tail" } },
  shieldEdge: c("#8b9094", 0.4), shieldWhite: c("#eeeeea", 0.4), shieldBlack: c("#17181a", 0.45), shieldBlue: c("#1f4fa0", 0.45), shieldYellow: c("#f2b51d", 0.45), plugYellow: c("#e9c21b", 0.5),
  plough: c("#666d75", 0.55), ploughEdge: c("#4b5158", 0.6), "treadPlate": c("#a3a49d", 0.5), shelf: c("#5a5f64", 0.6), couplerDark: c("#1f2124", 0.75), couplerSteel: c("#3d4145", 0.6),
  skirtGrey: c("#6f7880", 0.55), under: c("#24272a", 0.85), underGrey: c("#4c5259", 0.7), caseDark: c("#34383d", 0.75), caseGrey: c("#50565c", 0.7), insulatorRed: c("#6b3a30", 0.5),
  gangwayGrey: c("#8d9296", 0.6), bogieFrame: c("#3b4045", 0.7), bogieLight: c("#565c62", 0.6), damper: c("#80868b", 0.45), rubberSpring: c("#1a1b1d", 0.9), tread: c("#4a4745", 0.6), wheelPlate: c("#4b4d50", 0.65),
};

type Span = [number, number];
const behind = (spans: ReadonlyArray<readonly [number, number]>): Span[] => spans.map((w): Span => [w[0] - JOIN, w[1] - JOIN]);
const LEAD = { doors: [[END_DOOR[0] - JOIN, END_DOOR[1] - JOIN, 1]] as Array<[number, number, 1]>, windows: behind([...FIRST_CLASS, ...SECOND_CLASS]) };
const REAR = { doors: [[END_DOOR[0] - JOIN, END_DOOR[1] - JOIN, 1]] as Array<[number, number, 1]>, windows: behind([...FIRST_CLASS, SECOND_CLASS[0]!, SECOND_CLASS[1]!]) };
const MEET = (MIDDLE_DOOR[0] + MIDDLE_DOOR[1]) / 2;
const MIDDLE = { doors: [[MIDDLE_DOOR[0], MEET, -1], [MEET, MIDDLE_DOOR[1], 1]] as Array<[number, number, -1 | 1]>, windows: MIDDLE_PANES.map((w): Span => [w[0], w[1]]) };
const leaf = (g: readonly [number, number, number]): Pick<ShinkansenSeries, "door" | "doorGlassW" | "doorGlassR"> => ({ door: [DOOR_Y[0], DOOR_Y[1], g[0], g[1]], doorGlassW: g[2], doorGlassR: 0.09 });
/** The middle car's own: its doors' long narrow windows and the trailing bogies. */
const MIDDLE_OWN: Partial<ShinkansenSeries> = { ...leaf(LEAF_GLASS.middle), doorW: MEET - MIDDLE_DOOR[0], wheelR: TRAILER.r, drawBogie: trailerBogie, numberAt: [5.2, 0.8, 0.09] };

export const ALLEGRA: ShinkansenSeries = {
  endLength: 17.75, midLength: 14.0, W: BODY.W, Y: 0.95, S: BODY.S, C: BODY.C, lean: 1, B: BODY.B, A: 0.74, arc: 2, tiltSection: { wa: 1, wl: 1, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.8, pitch: 1.84, windowFrameMat: "frameBlack", windowCornerR: 0.07,
  ...leaf(LEAF_GLASS.end), doorW: END_DOOR[1] - END_DOOR[0],
  layout: { end: LEAD, middle: MIDDLE }, rearEnd: { layout: REAR },
  middleCarAt: () => MIDDLE_OWN,
  // the number between the cab door and the first window, 2.42 m behind the shield
  numberAt: [2.42 - JOIN - (17.75 - 0.25 - REACH - JOIN) / 2, 1.86, 0.115],
  // the bogies 10.6 m apart, the leading one close behind the plough
  bogieCentres: 10.6, endBogies: [2.5 - JOIN, 13.1 - JOIN], midBogies: [2.5, 11.0], wheelR: MOTOR.r, wheelbase: 2 * MOTOR.half, drawBogie: motorBogie, wholeSkirt: true,
  // each end car raises its own arm over the cab for the Bernina line's direct current
  cars: [3], endPantograph: true, pantographAt: 2.75 - JOIN,
  fittings: (m, _b, X, at) => carFittings(m, X, at.end ? (at.rearEndCar ? "rear" : "lead") : "middle", at.length, at.trucks),
  liveries: {
    rhb: { title: "RhB red", number: NUMBER, palette: PAINT, bands: [[0, 1.1, "redLow"], [1.1, 1.196, "stripe"], [1.196, 9, "red"]], doors: [[0, 9, "doorWhite"]], roof: "red", skirt: "redLow" },
  },
  // the distant model's silver hood and fairings
  lodRoof: { d: [1.0, 17.0], hw: 0.86, y: [3.3, 3.8], mat: "roofSilver" },
  lodMiddleRoofBlocks: [{ d: [0.1, 13.4], hw: 0.86, y: [3.3, 3.8], mat: "roofSilver" }],
  weight: { end: 37, middle: 33 }, power: 1050, maxspeed: 120,
};
/** A lone middle car, built as the series' own. */
const LONE_MIDDLE: ShinkansenSeries = { ...ALLEGRA, ...MIDDLE_OWN };
const P = seriesParams(ALLEGRA);
const seriesOf = (v?: ParamValues): ShinkansenSeries => (v?.unit === "middleCar" ? LONE_MIDDLE : ALLEGRA);

export function rhbAllegra(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), P, v); }
export function rhbAllegraLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesOf(v), P, v); }
