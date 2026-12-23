// The Class 390 Pendolino (Alstom, built 2001-2012 with Fiat's tilting technology) on the series kit's
// cars (shinkansen.ts): the nose of brClass390Nose.ts, the skirts, livery fields, roof and bogies of
// brClass390Car.ts, the Virgin (2002) and Avanti West Coast (2019) paint here. The body is drawn to
// the photographs' height, 3.87 m over the rail (eight cameras fitted together; the published 3.56 m is
// lower than any of them shows). Registered in ukUnits.ts. See docs/models/uk-trains.md, "The Class 390
// Pendolino", and assets/br-class-390/SOURCES.md.

import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CANT, drawClass390Nose, HEM, JOIN, markAt, NOSE_BOGIE, strokes, word, type NosePaint } from "./brClass390Nose.ts";
import { BOGIE, carFittings, CROWN, DOOR_Y, drawBogie, END_DOORS, END_WINDOWS, MID_DOORS, MID_WINDOWS, pantographGear, REAR_WINDOWS, WINDOW_Y } from "./brClass390Car.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const VIRGIN_NUMBER = "390 013", AVANTI_NUMBER = "390 136";

// ---------------------------------------------------------------------------
// the nose's paint

/** "Virgin" in its handwriting [u, y], u from the V's left arm (Stoke-on-Trent): the V's tall arm, the letters climbing behind it, the g's long tail. */
const SCRIPT: ReadonlyArray<readonly [number, readonly Pt[]]> = [
  [0.075, [[0, 2.42], [0.05, 2.16], [0.18, 1.95], [0.36, 1.82]]], [0.075, [[0.36, 1.82], [0.48, 2.2], [0.55, 2.6], [0.6, 2.99]]],
  [0.055, [[0.66, 2.24], [0.63, 1.98]]], [0.05, [[0.78, 1.99], [0.85, 2.3]]], [0.05, [[0.82, 2.2], [0.92, 2.34], [1.0, 2.32]]],
  [0.055, [[1.22, 2.42], [1.08, 2.3], [1.08, 2.12], [1.22, 2.18], [1.3, 2.42]]], [0.055, [[1.3, 2.42], [1.21, 1.95], [1.04, 1.58], [0.9, 1.36]]], [0.05, [[0.9, 1.36], [0.94, 1.66], [1.16, 1.98], [1.4, 2.16]]],
  [0.055, [[1.44, 2.5], [1.4, 2.2]]], [0.055, [[1.48, 2.63], [1.49, 2.69]]], [0.055, [[1.53, 2.24], [1.59, 2.54]]], [0.05, [[1.56, 2.4], [1.68, 2.58], [1.7, 2.34]]],
];
const VIRGIN_NOSE: NosePaint = {
  base: "vRed", yellow: "smile", sweep: { pale: "vPale", behind: "vSilver", over: "vRed" },
  lettering: (p) => {
    p.sides("vScript", 5.3, 1.72, SCRIPT.flatMap(([w, pts]) => strokes(pts, w * 1.25)));
    p.sides("lettering", 3.0, 0.42, word(VIRGIN_NUMBER, 0.42, 0.075, 0.014, 0).map(([u, v]): Pt => [u, 1.42 + v]));
    // the shield on the coupler cover, its white border and the name across it
    const shield = (k: number): Pt[] => ([[-0.135, 1.435], [0, 1.45], [0.135, 1.435], [0.118, 1.32], [0.07, 1.235], [0, 1.18], [-0.07, 1.235], [-0.118, 1.32]] as Pt[]).map(([z, y]): Pt => [z * k, 1.335 + (y - 1.335) * k]);
    const fan = (q: readonly Pt[]): Pt[] => q.slice(1, -1).flatMap((_, i): Pt[] => [q[0]!, q[i + 1]!, q[i + 2]!]);
    p.front("vPale", fan(shield(1)), 0.008);
    p.front("vRed", fan(shield(0.92)), 0.011);
    p.front("vPale", [...strokes([[-0.085, 1.37], [-0.05, 1.3], [-0.02, 1.42]], 0.014), ...strokes([[-0.02, 1.33], [0.0, 1.36], [0.02, 1.33], [0.035, 1.37], [0.05, 1.34], [0.08, 1.38]], 0.011)], 0.014);
  },
};
const AVANTI_NOSE: NosePaint = {
  base: "avTeal", yellow: "front", brow: true,
  lettering: (p) => {
    p.sides("avWhite", 4.68, 1.02, word("AVANTI", 1.0, 0.175, 0.045).map(([u, v]): Pt => [u, 1.875 + v]));
    p.sides("avWhite", 4.68, 1.88, word("WEST COAST", 1.85, 0.175, 0.03).map(([u, v]): Pt => [u, 1.62 + v]));
    p.sides("avWhite", 2.56, 0.6, word(AVANTI_NUMBER, 0.6, 0.085, 0.016, 0).map(([u, v]): Pt => [u, 1.44 + v]));
    p.both("avCoral", markAt(6.63, 1.63, 1));
    // the name and the mark on the mask
    p.front("avWhite", word("AVANTI", 0.42, 0.07, 0.018, 0.1).map(([u, v]): Pt => [u - 0.33, 1.925 + v]));
    p.front("avWhite", word("WEST COAST", 0.52, 0.06, 0.01, 0.1).map(([u, v]): Pt => [u - 0.33, 1.835 + v]));
    p.front("avWhite", strokes([[0.3, 1.99], [0.235, 1.9], [0.335, 1.85], [0.3, 1.99]], 0.014));
  },
};

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (paint: NosePaint, lodBands: SeriesCabFace["lodBands"]): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.8, y: [2.42, 3.2] },
  fittings: (m, n) => drawClass390Nose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  lodBands,
  // the distant model's nose: the upright cover, the mask's rise, the windscreen, the dome
  lod: { profile: [[HEM[2]![0], 0.9], [0.62, 0.03], [1.5, 0.06], [2.0, 0.38], [2.37, 0.7], [3.25, 1.88], [3.64, 2.7], [C, JOIN]], corner: [[HEM[2]![0], 0.75], [1.5, 0.85], [2.37, 0.85], [3.25, 0.85], [C, 0.6]], cornerDepth: [[HEM[2]![0], 1.2], [0.62, 1.4], [1.5, 1.5], [2.37, 1.9], [3.25, 2.2], [C, 0.02]], rows: [HEM[2]![0], 0.62, 1.5, 2.37, 3.25, 3.64, C] },
});

// ---------------------------------------------------------------------------
// liveries

const SHARED: ShinkansenLivery["palette"] = {
  smile: c("#f3bd10", 0.38), cabMask: c("#1d1f22", 0.3), domeG: c("#34373b", 0.38), domeSeam: c("#24272a", 0.5), hoodSeam: c("#33363a", 0.4), cantLine: c("#e0592c", 0.4), panelSeam: c("#33383d", 0.5),
  screenGlass: { color: "#39444c", metallic: 0.35, roughness: 0.08, glass: true }, screenRim: c("#0d0e10", 0.4), cabGlass: { color: "#1c2328", metallic: 0.35, roughness: 0.08, glass: true }, cabRim: c("#0c0e10", 0.4),
  glass: { color: "#1b2126", metallic: 0.35, roughness: 0.1, glass: true }, paneRim: c("#101315", 0.35),
  lampGlass: { color: "#2b333b", metallic: 0.3, roughness: 0.08, glass: true }, lampFrame: c("#0b0c0e", 0.4), lampBowl: c("#6b757e", 0.25), roofLamp: c("#8b9196", 0.3), lampHead: { color: "#f4f7fb", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#c5161c", roughness: 0.2, lamp: { role: "tail" } },
  slot: c("#101214", 0.6), dam: c("#26272a", 0.75), skirtG: c("#55524e", 0.75), skirtSeam: c("#3f3d3a", 0.75), skirtPanel: c("#383633", 0.75), under: c("#1d1d1e", 0.85), bellows: c("#242628", 0.85), markPale: c("#c9c7c0", 0.5), wiperArm: c("#0e0f11", 0.5),
  roofSeam: c("#45484c", 0.6), grille: c("#1a1c1e", 0.7), aerial: c("#d9dbdc", 0.45),
  bogieFrame: c("#4b4742", 0.8), axleBox: c("#58534c", 0.75), spring: c("#2a2826", 0.8), damper: c("#6d675e", 0.65), brakeDisc: c("#5f5a53", 0.6), tread: c("#4c4a46", 0.5), rail: c("#8f8b83", 0.6), insulator: c("#6d4a40", 0.5),
};

/** A door leaf in one paint, bent with the side at the waist. */
const leaf = (mat: string): Array<readonly [number, number, string]> => [[0, Y, mat], [Y, 9, mat]];
/** The inner doors' lower pane under the tall one, on whichever edge the leaf closes [u from it, y]. */
const LOW_PANE = (door?: number): Array<{ mat: string; inner: boolean; pts: Pt[]; door?: number }> => [true, false].map((inner) => ({ mat: "glass", inner, pts: [[0.37, 1.97], [0.73, 1.97], [0.73, 2.3], [0.37, 2.3]] as Pt[], ...(door === undefined ? {} : { door }) }));

/**
 * Virgin Trains (2002; 390 013 at Stoke-on-Trent, 390 104 at Crewe): the red end with the yellow smile
 * under the black mask, sweeping up beside it to the roof's edge; the red's rear edge leans back behind
 * the cab window to a pale sweep; the cars silver, all the windows in one dark panel, silver doors,
 * a red cantrail and roof over the orange line.
 */
const VIRGIN: ShinkansenLivery = {
  title: "Virgin", number: VIRGIN_NUMBER,
  palette: { ...SHARED, vRed: c("#c4202b", 0.35), vSilver: c("#a4a9ae", 0.35), vPale: c("#e2e4e4", 0.4), vScript: c("#d4232f", 0.4), vPanel: c("#272c31", 0.2), roofG: c("#8d3a40", 0.55), roofSeam: c("#6b2d32", 0.6), lettering: c("#3a3e42") },
  bands: [[0, CANT[0], "vSilver"], [CANT[0], CANT[1], "cantLine"], [CANT[1], 9, "vRed"]],
  roof: "roofG", skirt: "skirtG", doors: leaf("vSilver"),
  leafShapes: LOW_PANE(1), middleLeafShapes: LOW_PANE(),
  // the distant model: the red end, the dark window panel
  lodSides: [[0, A, "skirtG"], [A, 1.99, "vSilver"], [1.99, 2.83, "vPanel"], [2.83, CANT[0], "vSilver"], [CANT[0], 9, "vRed"]],
};

/**
 * Avanti West Coast (2019; 390 136 at Rugeley, 390 155 at Euston, 390 044 at Searchlight Lane): dark
 * teal, the lower front yellow between two upright edges, the teal meeting the black mask over the
 * lamps; navy round the end car's windows, its inner end white behind a stepped edge with a coral wedge
 * at its foot; the intermediate cars white with a dark window band, their rear teal behind a coral wedge
 * at the head; dark doors on white ends, white doors on teal ones; the orange line along every cantrail.
 */
const AVANTI: ShinkansenLivery = {
  title: "Avanti", number: AVANTI_NUMBER,
  palette: { ...SHARED, avTeal: c("#17495a", 0.35), avNavy: c("#232d3b", 0.35), avWhite: c("#e6eaea", 0.4), avCoral: c("#ea5a30", 0.4), avBand: c("#1f2529", 0.2), avGrey: c("#8f979c", 0.5), domeG: c("#4a4d51", 0.45), roofG: c("#77797c", 0.6), roofSeam: c("#5b5d60", 0.6), lettering: c("#8f979c") },
  bands: [[0, CANT[0], "avWhite"], [CANT[0], CANT[1], "cantLine"], [CANT[1], 9, "avWhite"]],
  endBands: [[0, CANT[0], "avTeal"], [CANT[0], CANT[1], "cantLine"], [CANT[1], 9, "avTeal"]],
  roof: "roofG", skirt: "skirtG",
  endCarDoorsEach: [leaf("avTeal"), leaf("avBand")],
  middleDoorsEach: [leaf("avBand"), leaf("avWhite")],
  leafShapes: LOW_PANE(1), middleLeafShapes: LOW_PANE(),
  // the distant model: the end car's white inner end, the intermediate car's teal rear
  lodSideFields: {
    end: [{ d: [19.8, 24.5], bands: [[0, 9, "avWhite"]] }],
    middle: [{ d: [15.0, 23.4], bands: [[0, 9, "avTeal"]] }],
  },
  lodSides: [[0, A, "skirtG"], [A, 2.02, "avWhite"], [2.02, 2.8, "avBand"], [2.8, 9, "avWhite"]],
};

// ---------------------------------------------------------------------------
// the series

const slid = (t: readonly Pt[], ways: readonly number[]): SeriesLayout["doors"] => t.map(([a, b], i): readonly [number, number, number] => [a, b, ways[i]!]);

const BASE: ShinkansenSeries = {
  // 24.80 m end cars and 23.90 m intermediate cars over the couplers, 2.73 m wide (en.wikipedia "British
  // Rail Class 390"); widest at the waist, tucked in under it and drawn in over it to the narrow roof
  endLength: 24.8, midLength: 23.9, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0],
  endCrown: [...CROWN], endCrownStep: 0.7,
  layout: {
    end: { doors: slid(END_DOORS, [-1, -1]), windows: END_WINDOWS },
    middle: { doors: slid(MID_DOORS, [1, -1]), windows: MID_WINDOWS },
  },
  rearEnd: { layout: { doors: slid(END_DOORS, [-1, -1]), windows: REAR_WINDOWS } },
  windows: [WINDOW_Y], windowW: 1.3, pitch: 2.05, windowCornerR: 0.13, windowFrameMat: "paneRim",
  door: [DOOR_Y[0], DOOR_Y[1], 2.4, 3.03], doorW: 1.1, doorGlassW: 0.36, doorGlassR: 0.1,
  // Fiat SIG tilting bogies, 2.7 m wheelbase, 0.85 m wheels, 17 m apart
  bogieCentres: 17, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: [NOSE_BOGIE - JOIN, 21.35 - JOIN], midBogies: [3.2, 20.2], drawBogie, wholeSkirt: true,
  pantographFittings: pantographGear,
  // the dark bellows a hand's breadth inside the bodies' outline
  jointShroudProfile: [[0.95, 1.2], [1.24, 1.8], [1.02, 3.25], [0.75, 3.58], [0, 3.78], [-0.75, 3.58], [-1.02, 3.25], [-1.24, 1.8], [-0.95, 1.2]],
  numberAt: [6.5, 1.5, 0.08],
  cars: [4, 6, 8],
  liveries: { virgin: VIRGIN, avanti: AVANTI },
  weight: { end: 57, middle: 50 }, power: 850, maxspeed: 225,
};

/** The design's series (its parameters and figures): the Virgin nose and paint. */
export const C390: ShinkansenSeries = { ...BASE, cabFace: face(VIRGIN_NOSE, [[0, 0.62, "dam"], [0.62, 0.9, "vRed"], [0.9, 1.68, "smile"], [1.68, 3.25, "cabMask"], [3.25, 9, "domeG"]]), fittings: (m, _b, X, car) => carFittings(m, X, car, "virgin") };
/** The Avanti livery's own nose (the yellow lower front, the name on the mask) and its fields on the cars. */
export const C390_AVANTI: ShinkansenSeries = { ...BASE, cabFace: face(AVANTI_NOSE, [[0, 0.62, "dam"], [0.62, 1.68, "smile"], [1.68, 3.25, "cabMask"], [3.25, 9, "domeG"]]), fittings: (m, _b, X, car) => carFittings(m, X, car, "avanti") };

/** The distant model's series: its section goes down to the skirts' edge, over the bogies. */
export const distant390 = (s: ShinkansenSeries): ShinkansenSeries => ({
  ...s, B: HEM[2]![0], A: BODY.A, endCrown: undefined as unknown as Pt[], tiltSection: { wa: BODY.wa, wl: HEM[2]![1] / W, roofPower: BODY.roofPower },
  jointShroudProfile: [[0.95, 0.5], [1.2, 1.8], [1.0, 3.25], [0, 3.75], [-1.0, 3.25], [-1.2, 1.8], [-0.95, 0.5]],
});
