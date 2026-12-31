// The SBB RAe TEE II (1961): two driving trailers, a machine car on two A1A bogies with four diamond
// pantographs and one to three intermediate cars, on the series kit's cars (shinkansen.ts): the cab of
// sbbRaeTeeNose.ts, the sides, roofs, bellows and bogies of sbbRaeTeeCar.ts, measured on the photographs
// in assets/sbb-rae-tee/SOURCES.md. The TEE's red and cream on 1053, the RABe EC's grey on 1051.
// Used by chUnits.ts. See docs/models/switzerland-trains.md, "RAe TEE II".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { buildSeries, buildSeriesLod, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { ARC_Y, BODY, drawTeeNose, halfWidth, JOIN, REACH, type NosePaint } from "./sbbRaeTeeNose.ts";
import { COACH, coachBogie, CUFF, DOOR_Y, drawTeeDoor, END_DOOR, END_LEFT, END_NARROW, END_RIGHT, MACHINE, MACHINE_PANES, MACHINE_Y, machineBogie, MIDDLE_DOOR, MIDDLE_LEFT, MIDDLE_NARROW, MIDDLE_RIGHT, NARROW_Y, PANE_Y, teeFittings, type CarPaint } from "./sbbRaeTeeCar.ts";

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** What both liveries share: metal, rubber, lamps, running gear. */
const COMMON: Record<string, MaterialSpec> = {
  glass: pane("#2b333a"), cabGlass: pane("#33424e"),
  rubber: c("#1d1e20", 0.8), frameSilver: c("#b4b8ba", 0.3), lampRim: c("#8f9497", 0.25), chrome: c("#c9cdcf", 0.2), metal: c("#c8cac8", 0.35), alu: c("#a9afb3", 0.35), stepSilver: c("#b1b4b3", 0.45), gutter: c("#3a3632", 0.6),
  bezel: c("#53585c", 0.4), treadPlate: c("#8a7a72", 0.7), lampHead: { color: "#c3c7c4", roughness: 0.15, lamp: { role: "head" } }, lampAmber: { color: "#a9651c", roughness: 0.2, lamp: { role: "tail" } },
  boardWhite: c("#efefe9", 0.5), boardInk: c("#8b8e90", 0.6), boardRed: c("#c06a55", 0.6), plate: c("#cdc7b4", 0.5), seam: c("#3b2024", 0.7),
  recessDark: c("#0d0d0e", 0.95), couplerDark: c("#1b1c1e", 0.85), hose: c("#3a3d40", 0.8), steelPale: c("#9a9d9f", 0.45), cockYellow: c("#e0bd2a", 0.45), wiperDark: c("#26282a", 0.55), plough: c("#2d3032", 0.75),
  bellows: c("#4b4f53", 0.85), cuffSeam: c("#cfd0cc", 0.6), roofSeam: c("#70767b", 0.6), louvreDark: c("#4d443d", 0.7), louvreGrey: c("#85898b", 0.6), copper: c("#9c5a4a", 0.5), rail2: c("#a3a7a9", 0.45), insulatorDark: c("#5b3a2e", 0.45),
  under: c("#232527", 0.85), underGrey: c("#474c50", 0.75), caseDark: c("#35383b", 0.75), caseGrey: c("#646a6d", 0.65),
  bogieFrame: c("#37393b", 0.8), bogieLight: c("#54575a", 0.75), damper: c("#6d7072", 0.6), hosePale: c("#8f9294", 0.6), rubberSpring: c("#1b1c1e", 0.9), tread: c("#55524e", 0.55), wheelPlate: c("#484643", 0.7), wheelHub: c("#5d5b57", 0.6), brake: c("#2b2d2f", 0.8), motor: c("#2f3133", 0.8),
};
interface TeeLivery { livery: ShinkansenLivery; nose: NosePaint; car: CarPaint }
/** The bellows' cuffs at the joints, the line under the eaves and the paint over it up to the roof. */
const strips = (end: boolean, length: number): Array<{ d: Pt; y: Pt; mat: string }> => [
  { d: [length - CUFF, length], y: [0, 9], mat: "bellows" }, ...(end ? [] : [{ d: [0, CUFF] as Pt, y: [0, 9] as Pt, mat: "bellows" }]),
  { d: [0, length], y: [BODY.eaves[0], BODY.eaves[1]], mat: "lineHigh" }, { d: [0, length], y: [BODY.eaves[1], BODY.roof], mat: "eaves" },
];
const scheme = (title: string, number: string, palette: Record<string, MaterialSpec>, nose: NosePaint, car: CarPaint): TeeLivery => ({
  livery: { title, number, palette: { ...COMMON, ...palette }, bands: [[0, BODY.line[0], "lower"], [BODY.line[0], BODY.line[1], "lineLow"], [BODY.line[1], 9, "upper"]], doors: [[0, 9, "alu"]], roof: "roofG", skirt: "lower", bodyStrips: strips },
  nose, car,
});
const CREAM = c("#dfd0a9", 0.4), RED = c("#961a2c", 0.35);
/** photo-ffs-rae-1053-a-como-sg.jpg, photo-sbb-rae-tee-ii-silenen-erstfeld.jpg, photo-raeteeairolo.jpg, photo-ffs-rae-tee-ii-1053-satigny-150414.jpg. */
const TEE = scheme("TEE", "1053", {
  lower: RED, lineLow: RED, upper: CREAM, lineHigh: CREAM, eaves: CREAM, roofG: c("#7f868c", 0.5), jambPale: c("#d8c596", 0.5), rail: c("#a92a27", 0.45), drum: c("#a01c2c", 0.3),
  emblem: c("#e9ebea", 0.25), emblemField: RED, letterTee: c("#8a2025", 0.5), grilleShade: c("#4c0f18", 0.7),
}, { linkedRings: true, hatch: false, sideEmblem: true, sideText: "" }, { express: true, badge: false });
/** photo-zurich-eurocity-multiple-unit-ec-gottardo-com-lc1943-035-005.jpg, photo-graue-maus-in-bern.jpg, photo-ffs-rae-1051-presso-lavorgo.jpg. */
const GREY = c("#8f9290", 0.45), WHITE = c("#dedccf", 0.45), PALE = c("#a2a5a3", 0.5);
const GOTTARDO = scheme("Gottardo grey", "1051", {
  lower: GREY, lineLow: WHITE, upper: c("#45494b", 0.4), lineHigh: WHITE, eaves: PALE, roofG: PALE, jambPale: c("#5a5e60", 0.5), rail: c("#a5a8a6", 0.45), drum: c("#cf3a26", 0.4), alu: c("#7e8281", 0.45),
  emblem: c("#dcdfdd", 0.2), emblemField: c("#1d2123", 0.35), letterTee: c("#dcdfdd", 0.3), grilleShade: c("#3c3f40", 0.7), seam: c("#55585a", 0.7), badgeRed: c("#d0402c", 0.45), white: c("#ebebe5", 0.45),
}, { linkedRings: false, hatch: true, sideEmblem: false, sideText: "EuroCity" }, { express: false, badge: true });

/** The kit's cab face left open: it draws the cab as its fitting. The distant model keeps a face of its own. */
const face = (paint: NosePaint): SeriesCabFace => ({
  // the passenger room begins at the joint, ahead of the door
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.4, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, JOIN], [BODY.C, JOIN]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.2, y: [2.03, 2.7] },
  fittings: (m, n) => drawTeeNose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  lodBands: [[0, 1.68, "lower"], [1.68, 9, "upper"]],
  lod: { profile: [[BODY.B, 0.0], [1.7, 0.0], [2.9, 0.5], [BODY.C, 2.4]], corner: [[BODY.B, 1.0], [BODY.C, 1.1]], cornerDepth: [[BODY.B, 1.2], [BODY.C, 1.3]], rows: [BODY.B, 1.7, 2.9, BODY.C] },
});

const behind = (spans: ReadonlyArray<Pt>, d: number): Pt[] => spans.map((w): Pt => [w[0] - d, w[1] - d]);
/** The door and the windows of each side: the three window rows are the right side's, the left side's and its narrow ones. */
const layout = (door: Pt, right: Pt[], left: Pt[], narrow: Pt[], d: number) => ({ doors: [[door[0] - d, door[1] - d, 1]] as Array<[number, number, number]>, windows: behind(right, d), rows: [behind(right, d), behind(left, d), behind(narrow, d)], rowSides: [1, -1, -1] });

const LIVERIES: Record<string, TeeLivery> = { tee: TEE, gottardo: GOTTARDO };
/** The series with one livery's marks on its cars and cab. */
const seriesOf = (k: string): ShinkansenSeries => {
  const own = LIVERIES[k]!;
  return {
    // de.wikipedia: 149.76 m in six cars, 125.33 m in five, so the intermediate cars 24.43 m and the driving cars 26.0 m; 2.84 m wide
    endLength: 26.0, midLength: 24.43, W: BODY.W, Y: 1.45, S: BODY.S, C: BODY.C, lean: 1, B: BODY.B, A: 0.95, arc: 2, bodyStep: 3, tiltSection: { wa: 1, wl: 1, roof: ARC_Y.map((y): Pt => [halfWidth(y), y]) },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(own.nose),
    windows: [PANE_Y, PANE_Y, NARROW_Y], windowW: 1.47, pitch: 2.08, windowCornerR: 0.11,
    door: [DOOR_Y[0], DOOR_Y[1], 1.86, 2.72], doorW: END_DOOR[1] - END_DOOR[0], noDoorStep: true, drawDoor: (m, _b, X, s, d0, d1) => drawTeeDoor(m, X, s, d0, d1),
    layout: { end: layout(END_DOOR, END_RIGHT, END_LEFT, END_NARROW, JOIN), middle: layout(MIDDLE_DOOR, MIDDLE_RIGHT, MIDDLE_LEFT, MIDDLE_NARROW, 0) },
    // bogie centres 18.3 m, the leading one 4.2 m behind the nose (the Silenen photograph)
    bogieCentres: 18.3, centredBogies: true, endBogies: [4.2 - JOIN, 4.2 - JOIN + 18.3], wheelR: COACH.r, wheelbase: 2.5, drawBogie: coachBogie,
    cars: [4, 5, 6], ownNumbers: true, ownCabCoupler: true,
    // the full-width bellows between the cars
    jointShroudProfile: [[-1.33, 0.62], [1.33, 0.62], [1.36, 0.8], [1.36, 2.9], [1.26, 3.27], [1.0, 3.62], [0.5, 3.85], [-0.5, 3.85], [-1.0, 3.62], [-1.26, 3.27], [-1.36, 2.9], [-1.36, 0.8]],
    powerCar: {
      length: 24.43, bogieCentres: 17.0, wheelR: MACHINE.r, axles: MACHINE.axles, windows: MACHINE_Y, windowCornerR: 0.14, drawBogie: machineBogie, ownRoof: true,
      layout: { doors: [], windows: MACHINE_PANES }, pantographs: [],
      // the machine car second, third in six cars
      slot: (n) => (n >= 6 ? 2 : 1), weight: 93, power: 2310,
    },
    fittings: (m, _b, X, at) => { const machine = !at.end && at.trucks[1]! - at.trucks[0]! < 17.5; teeFittings(m, X, at.end ? "end" : machine ? "machine" : "middle", at.length, at.trucks, machine ? MACHINE.reach : COACH.reach, own.car); },
    liveries: { tee: TEE.livery, gottardo: GOTTARDO.livery },
    weight: { end: 43, middle: 40 }, power: 2310, maxspeed: 160,
  };
};
export const RAE_TEE: ShinkansenSeries = seriesOf("tee");
const GREY_SERIES: ShinkansenSeries = seriesOf("gottardo");
const P = seriesParams(RAE_TEE);
const seriesFor = (v?: ParamValues): ShinkansenSeries => (v?.livery === "gottardo" ? GREY_SERIES : RAE_TEE);

export function sbbRaeTee(v?: ParamValues): MeshBuilder { return buildSeries(seriesFor(v), P, v); }
export function sbbRaeTeeLod(v?: ParamValues): MeshBuilder { return buildSeriesLod(seriesFor(v), P, v); }
