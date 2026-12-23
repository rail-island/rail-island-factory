// NS's Stadler FLIRT 3 ("Sprinter Flirt", NS FLIRT; 2016 - 2017): 33 three-car units 2201 - 2233
// (mABk + B + mABk, 63.2 m) and 25 four-car units 2501 - 2525 (mABk + B + Bz + mABk, 80.7 m), the end
// cars 22.85 m to the joint, the middle cars 17.5 m, 2.82 m wide, on Jacobs bogies (Bo'(2)'(2)'Bo': the
// motor bogie under each cab), 1500 V DC, 160 km/h. On the series kit (shinkansen.ts) with a cab of its
// own (nlFlirtNose.ts) and its own sides, roof and skirts (nlFlirtCar.ts); the bogies are the FLIRT
// family's (sbbFlirtCar.ts) in NS's brown. The Sprinter scheme with the yellow front NS gave the units
// from 2023, matched to the photographs in assets/ns-flirt/ (SOURCES.md) and the published figures
// (nl.wikipedia "NS FLIRT", Stadler's data sheet cited there). See docs/models/netherlands-trains.md.

import type { MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { HALF, jointBogie, loneAxle, motorBogie } from "./sbbFlirtCar.ts";
import { BODY, drawNsFlirtNose, JOIN, NUMBER, REACH } from "./nlFlirtNose.ts";
import { DOOR_Y, END_DOORS, END_FIRST, END_LOW, END_SHORT, FIELD, FIRST, LEAF_GLASS, MIDDLE_DOORS, MIDDLE_LOW, MIDDLE_SHORT, nsCarFittings, SHORT_SILL, THIRD_LOW, WINDOW } from "./nlFlirtCar.ts";

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 9.3, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [3.9, JOIN]], corner: [[BODY.B, 0.5], [3.9, 0.5]], rows: [BODY.B, 3.9],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.88, y: [2.35, 3.7] },
  fittings: (m, n) => drawNsFlirtNose(m, (d) => n.s.e * (n.s.xTip - d)),
  lodBands: [[0, 1.47, "grey"], [1.47, 1.85, "white"], [1.85, 9, "yellow"]],
  lod: { profile: [[BODY.B, 0.15], [1.47, 0.08], [1.85, 0.08], [2.3, 0.14], [4.0, 1.6]], corner: [[BODY.B, 0.5], [3.9, 0.6]], cornerDepth: [[BODY.B, 0.5], [3.9, 0.7]], rows: [BODY.B, 1.47, 1.85, 2.3, 4.0] },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const PALETTE: Record<string, MaterialSpec> = {
  white: c("#f1f2f0"), hoodWhite: c("#d2d5d6", 0.4), blue: c("#1447b4", 0.4), yellow: c("#ffb90a", 0.45), grey: c("#3e464e", 0.55), roofBlue: c("#1e48a8", 0.45), hatchLine: c("#7d8fbb", 0.6), roofDark: c("#454b52", 0.5), roofWell: c("#474b4f", 0.8),
  glass: pane("#151b21"), cabGlass: pane("#2c363c"), cabSideGlass: pane("#26303a"), displayGlass: pane("#3b444a"),
  maskBlack: c("#14161a", 0.3), frameBlack: c("#505457", 0.5), displayPane: c("#5c646a", 0.3), displayPale: c("#7d868a", 0.4), displayFar: c("#454e53", 0.35),
  lampPod: c("#15171a", 0.3), lampRing: c("#7b8288", 0.35), lampHead: { color: "#f4f1e4", roughness: 0.2, lamp: { role: "head" } }, lampRed: { color: "#a3322f", roughness: 0.35, lamp: { role: "tail" } },
  seamDark: c("#23262a", 0.7), seamPale: c("#a4a8aa", 0.6), seamYellow: c("#c78c05", 0.5), slotDark: c("#141619", 0.8), lettering: c("#e6e8e8", 0.5),
  signRed: c("#c3262b", 0.5), signGreen: c("#2f8a5f", 0.5), signOrange: c("#d9781c", 0.5), rail: c("#77736a", 0.5), grab: c("#a59d8b", 0.45), railBlue: c("#0b2f7c", 0.5), stepDark: c("#1b1d20", 0.8),
  absorber: c("#4a5259", 0.6), pocketDark: c("#121417", 0.85), plough: c("#2b2f34", 0.7), ploughEdge: c("#1c1f22", 0.8), couplerSteel: c("#7d7f80", 0.5), couplerPlate: c("#565756", 0.6), couplerDark: c("#1d2023", 0.75), contactLid: c("#34383c", 0.6), plugYellow: c("#e0b21a", 0.5), bellows: c("#1f2124", 0.9), hoseBlack: c("#17191b", 0.85),
  louvre: c("#6b6d6e", 0.6), louvreLine: c("#55585a", 0.7), paneGrey: c("#8d9294", 0.4), insulator: c("#5a4e48", 0.5), cable: c("#191b1d", 0.8), hose: c("#6f6c67", 0.7), drumPale: c("#a39f97", 0.6),
  caseGrey: c("#5c6063", 0.7), caseDark: c("#33363a", 0.75), under: c("#232528", 0.85), endDark: c("#1c1e21", 0.8), rubber: c("#17181a", 0.9), wiper: c("#0c0d0f", 0.6),
  bogieFrame: c("#6a573f", 0.8), bogieLight: c("#4b4742", 0.75), damper: c("#5b6168", 0.55), rubberSpring: c("#1a1b1d", 0.9), tread: c("#5b5651", 0.55), wheelPlate: c("#55534f", 0.7),
};

/** The Sprinter colours of 2016 with the yellow front of 2023; 2203 photographed at Hulten in 2024. */
const SPRINTER: ShinkansenLivery = {
  title: "NS Sprinter", number: NUMBER, palette: PALETTE,
  bands: [[0, FIELD[0], "white"], [FIELD[0], FIELD[1], "blue"], [FIELD[1], 9, "white"]],
  doors: [[0, 9, "yellow"]],
  roof: "roofBlue", skirt: "grey",
};

type Span = [number, number];
const behind = (spans: readonly Pt[], d: number): Span[] => spans.map((w): Span => [+(w[0] - d).toFixed(3), +(w[1] - d).toFixed(3)]);
/** Double doors: two leaves sliding apart. */
const leaves = (doors: readonly Pt[], d: number): Array<[number, number, 1 | -1]> => {
  const out: Array<[number, number, 1 | -1]> = [];
  for (const o of behind(doors, d)) { const mid = (o[0] + o[1]) / 2; out.push([o[0], mid, -1], [mid, o[1], 1]); }
  return out;
};
const layout = (doors: readonly Pt[], low: readonly Pt[], short: readonly Pt[], first: readonly Pt[], d: number): SeriesLayout => ({ doors: leaves(doors, d), windows: [], rows: [behind(low, d), behind(short, d), behind(first, d)] });
const END = layout(END_DOORS, END_LOW, END_SHORT, END_FIRST, JOIN);
const MIDDLE = layout(MIDDLE_DOORS, MIDDLE_LOW, MIDDLE_SHORT, [], 0);
const THIRD = layout(MIDDLE_DOORS, THIRD_LOW, MIDDLE_SHORT, [], 0);

/** The NS FLIRT 3: the end car leads (motor bogie under the cab), Jacobs bogies under the joints. */
export const NS_FLIRT: ShinkansenSeries = {
  endLength: 22.85, midLength: 17.5, W: BODY.W, Y: 1.25, S: BODY.S, C: 3.62, lean: 1, B: BODY.B, A: BODY.A, arc: 2, tiltSection: { wa: 1, wl: 1, roofPower: 1 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  windows: [WINDOW, [SHORT_SILL, WINDOW[1]], FIRST], windowW: 1.35, pitch: 1.75, windowFrameMat: "frameBlack", windowCornerR: 0.1,
  door: [DOOR_Y[0], DOOR_Y[1], LEAF_GLASS[0], LEAF_GLASS[1]], doorW: 1.56, doorGlassW: LEAF_GLASS[2], doorGlassR: 0.1,
  layout: { end: END, middle: MIDDLE },
  // the vehicle's inscription is drawn on the hem by the fittings; the unit's number in the kit's place, under the first class
  numberAt: [3.2, 1.08, 0.06],
  // the motor bogie's axles at 3.68 and 6.25 m behind the absorbers, Jacobs bogies under the joints
  jacobs: true, endBogies: [4.96 - JOIN, 0], bogieCentres: 12.0, wheelR: 0.43, wheelbase: 2 * HALF, drawBogie: motorBogie, drawJacobsBogie: jointBogie, drawLoneAxle: loneAxle,
  // one single-arm pantograph over the second car's leading bogie, its knee rearwards
  onePantograph: true, pantographAt: 1.55, pantographSeat: 3.7,
  fittings: (m, _b, X, at) => nsCarFittings(m, X, at.end ? "end" : "middle", at.length, at.trucks),
  middleCarAt: (n, k) => (n >= 4 && k === 2 ? { layout: { end: END, middle: THIRD }, fittings: (m, _b, X, at) => nsCarFittings(m, X, "third", at.length, at.trucks) } : undefined),
  // the distant model's white behind the cab, the cowl and the fairings
  lodEndPatches: [{ d: [0.95, 3.6], hw: BODY.W + 0.012, y: [0.9, FIELD[1] + 0.02], mat: "white" }],
  lodRoof: { d: [2.2, 12.05], hw: 1.0, y: [3.4, 4.08], mat: "roofDark" },
  lodMiddleRoofBlocks: [{ d: [4.5, 9.95], hw: 0.9, y: [3.5, 4.12], mat: "caseGrey" }],
  cars: [3, 4],
  liveries: { sprinter: SPRINTER },
  weight: { end: 42, middle: 32 }, power: 375, maxspeed: 160,
};
