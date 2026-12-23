// The CRH3A (CRRC Changchun's 250 km/h Hexie, in service since December 2017) on the series kit's
// cars (shinkansen.ts): the nose of cnCrh3aNose.ts, the skirts, fittings and bogies of cnCrh3aCar.ts,
// the paint here - white, the navy window band over a royal blue line that ends in a flag on the
// nose, the gold panel round the cab side window. Measured on the photographs of the Changchun sets
// 5238, 5244 and 5253 in assets/cr-crh3a/ (SOURCES.md); see docs/models/china-units-3.md, "The CRH3A's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCrh3aNose, HEM, JOIN, NOSE_BOGIE, SIDES } from "./cnCrh3aNose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, END_DOOR, END_WINDOWS, MID_DOORS, MID_WINDOWS, PANTOGRAPH_AT, pantographGear, REAR_WINDOWS } from "./cnCrh3aCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
const FOOT = HEM[4]![0];

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.42, 3.33] },
  fittings: (m, n) => drawCrh3aNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the skirt set back under the bulbous cover, the slope over the lamps, the windscreen, the roof; its corners set back as far as the nose narrows
  lodBands: [[0, 3.6, "body"], [3.6, 9, "roofG"]],
  lod: { profile: [[FOOT, 0.7], [1.0, 0], [1.55, 0.57], [2.42, 2.05], [3.33, 4.2], [C, JOIN]], corner: [[FOOT, 1.2], [1.0, 1.5], [2.42, 1.5], [C, 0.9]], cornerDepth: [[FOOT, 3.2], [1.0, 5], [1.55, 5], [2.42, 4], [3.33, 2.4], [C, 0.02]], rows: [FOOT, 1.0, 1.55, 2.42, 3.33, C] },
};

const LIVERY: ShinkansenLivery = {
  title: "Hexie white", number: "CRH3A-5253",
  palette: {
    // sampled from 5253 and 5238
    body: c("#eef0ef"), stripe: c("#1f48a8", 0.35), band: c("#222c44", 0.3), gold: c("#a98450", 0.35), roofG: c("#e2e4e4", 0.5), roofEdge: c("#b9bdbf", 0.5), white: c("#f6f8fa"), lettering: c("#1b2028"),
    screenGlass: { color: "#3a4753", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#1b242e", metallic: 0.35, roughness: 0.08, glass: true }, roofGlass: { color: "#39424a", metallic: 0.35, roughness: 0.1, glass: true },
    glass: { color: "#151b28", metallic: 0.35, roughness: 0.1, glass: true },
    trim: c("#111418", 0.35), paneRim: c("#10141e", 0.4), seam: c("#4a4f55", 0.5), seamSoft: c("#a9aeb1", 0.5), slot: c("#22262b", 0.5), chrome: c("#d5d9dc", 0.3),
    lampLens: { color: "#2b333a", metallic: 0.3, roughness: 0.08, glass: true }, lampRing: c("#59626a", 0.25),
    lampHead: { color: "#f4f7fb", roughness: 0.15, lamp: { role: "head" } }, lampRed: { color: "#c8202a", roughness: 0.2, lamp: { role: "tail" } },
    grille: c("#8a6440", 0.7), grilleRib: c("#5d4128", 0.7), wiperArm: c("#101214", 0.5), display: c("#4b5a3c", 0.3), bellows: c("#cfcabb", 0.7),
    under: c("#23262a", 0.85), bogieFrame: c("#575650", 0.65), axleBox: c("#6b6860", 0.6), rubberSpring: c("#17181a", 0.9), damper: c("#7c868f", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#4c4a46", 0.5), insulator: c("#a5232b", 0.5),
  },
  bands: [[0, SIDES.stripe[0], "body"], [SIDES.stripe[0], SIDES.stripe[1], "stripe"], [SIDES.stripe[1], SIDES.band[0], "body"], [SIDES.band[0], SIDES.band[1], "band"], [SIDES.band[1], 9, "body"]],
  roof: "roofG", skirt: "body",
};

export const CRH3A: ShinkansenSeries = {
  // the end car 27.75 m from the tip to the coupling plane, the others 25.65 m: eight cars 209.4 m
  endLength: 27.75, midLength: 25.65, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // rounded panes flush in the navy band; plug doors with a tall round-headed window high in the leaf
  windows: [[2.0, 2.75]], windowW: 1.27, pitch: 1.97, windowFrameMat: "paneRim", windowCornerR: 0.1,
  door: [DOOR_Y[0], DOOR_Y[1], 2.0, 2.82], doorW: 1.04, doorGlassW: 0.42, doorGlassR: 0.2,
  layout: {
    end: { doors: [[...END_DOOR, -1]], windows: END_WINDOWS },
    middle: { doors: [[...MID_DOORS[0]!, -1], [...MID_DOORS[1]!, 1]], windows: MID_WINDOWS },
  },
  // the two end cars are not alike: the rear one has a narrow pane ahead of its six windows
  rearEnd: { layout: { doors: [[...END_DOOR, -1]], windows: REAR_WINDOWS } },
  // 17.8 m bogie centres, 920 mm wheels: the leading bogie 6.1 m behind the tip
  endBogies: [NOSE_BOGIE - JOIN, 23.9 - JOIN], midBogies: [3.67, 21.47], bogieCentres: 17.8, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  fittings: (m, _b, X, car) => carFittings(m, X, { end: car.end, length: car.length, rear: car.rearEndCar === true }),
  // the second and the next-to-last car carry the pantographs, over their rear bogies
  pantographsBesideEnds: true, pantographAt: PANTOGRAPH_AT, pantographKneeForward: true, pantographFittings: pantographGear,
  // cream bellows a hand's breadth inside the bodies' outline
  jointShroudProfile: [[1.4, 1.0], [1.52, 1.2], [1.52, 2.9], [1.4, 3.3], [1.05, 3.62], [0.6, 3.75], [0, 3.79], [-0.6, 3.75], [-1.05, 3.62], [-1.4, 3.3], [-1.52, 2.9], [-1.52, 1.2], [-1.4, 1.0]],
  numberAt: [-6.75, 1.36, 0.125],
  liveries: { white: LIVERY },
  // 4M4T, 5,120 kW at the wheels, 250 km/h
  weight: { end: 52, middle: 50 }, power: 640, maxspeed: 250,
};

/** The distant model: its section goes down to the skirts' edge, over the bogies. */
const DISTANT: ShinkansenSeries = {
  ...CRH3A, B: FOOT, A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[4]![1] / W, roofPower: BODY.roofPower },
  jointShroudProfile: [[1.45, 1.0], [1.5, 2.9], [0.9, 3.7], [-0.9, 3.7], [-1.5, 2.9], [-1.45, 1.0]],
};
export const crh3aLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
