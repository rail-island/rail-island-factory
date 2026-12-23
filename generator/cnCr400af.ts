// The Fuxing CR400AF (CRRC Qingdao Sifang, the red-striped "Red Dolphin") on the series kit's cars
// (shinkansen.ts): the nose of cnCr400afNose.ts, the skirts, fittings, roof and bogies of
// cnCr400afCar.ts, the paint here. Measured on a line scan of the train and on photographs with
// cameras fitted to them, in assets/cr-cr400af/ (SOURCES.md); its real 3.36 m width is narrowed to
// the Shinkansen gauge. See docs/models/china-units.md, "The CR400AF's body".

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { curve } from "./noseChart.ts";
import { BODY, drawCr400afNose, HEM, JOIN, NOSE_BOGIE, SIDES, type NosePaint } from "./cnCr400afNose.ts";
import { BOGIE, carFittings, DOOR, DOOR_RIBBON, drawBogie, END_DOOR, END_WINDOWS, MID_BODY, MID_DOORS, MID_WINDOWS, PANTOGRAPH, pantographGear } from "./cnCr400afCar.ts";

type Band = readonly [number, number, string];
const { W, Y, S, C, lean, B, A } = BODY;
/** Bogie centres: both end cars' and the intermediate cars' wheels on the line scan. */
const BOGIES = 17.8;

/**
 * The smart livery's ribbon over the nose, by d behind the tip: red, orange and yellow from a point
 * low on the cheek up between the headlamp and the window band to the door, where it runs out under
 * the second ribbon that comes up over the band from the rear (cnCr400afCar.ts RIBBON). Measured on CR400AF-C-2214, laid over this nose's own folds.
 */
const HEAD_ON: readonly Pt[] = [[1.7, 1.3], [3, 1.9], [4, 2.2], [5.4, 2.56], [6.6, 2.85], [7.4, 3.1], [8.3, 3.32], [9.2, 3.45], [10.35, 3.52]];
/** The rear ribbon's orange over the front one's red, from its point down to the door. */
const REAR: readonly Pt[] = [[10.35, 3.52], [11.2, 3.46], [JOIN, 3.37]];
const R0: readonly Pt[] = [...HEAD_ON, ...REAR.slice(1)];
const R1: readonly Pt[] = [[1.7, 1.3], [3, 1.82], [4, 2.09], [5.4, 2.45], [6.6, 2.74], [7.4, 2.95], [8.3, 3.16], [9.2, 3.29], [10.4, 3.32], [11.2, 3.225], [11.75, 3.135]];
const R2: readonly Pt[] = [[1.9, 1.37], [3, 1.73], [4, 1.97], [5.4, 2.33], [6.6, 2.61], [7.4, 2.79], [8.3, 2.99], [9.2, 3.12], [10.4, 3.17], [11.2, 3.16], [11.75, 3.13]];
const R3: readonly Pt[] = [[1.9, 1.37], [3, 1.68], [4, 1.89], [5.4, 2.24], [6.6, 2.52], [7.4, 2.69], [8.3, 2.88], [9.2, 3.01], [10.4, 3.05], [11.2, 3.05], [JOIN, 3.03]];
const NOSE_RIBBON = [
  { mat: "red", top: curve(R0), low: curve([...R1, [JOIN, 3.12]]) }, { mat: "orange", top: curve([[10.35, 3.521], [11.2, 3.515], [JOIN, 3.5]]), low: curve(REAR) },
  { mat: "orange", top: curve(R1), low: curve(R2) }, { mat: "yellow", top: curve([...R2, [JOIN, 3.12]]), low: curve(R3) },
];

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (paint: NosePaint): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: 12.39, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.7, y: [2.36, 3.4] },
  fittings: (m, n) => drawCr400afNose(m, (d) => n.s.e * (n.s.xTip - d), paint),
  // the distant model's nose: the round cap, the long rise with the grey visor, the red wedge's height
  lodBands: [[0, 0.7, "skirtG"], [0.7, 1.42, "silver"], [1.42, 1.96, "red"], [1.96, 9, "gunmetal"]],
  lod: { profile: [[0.3, 1.1], [0.7, 0.1], [0.94, 0], [1.42, 0.46], [1.96, 1.57], [2.6, 3.2], [3.4, 5.36], [3.92, 7.4], [C, JOIN]], corner: [[0.3, 1.4], [0.94, 1.6], [C, 1.2]], cornerDepth: [[0.3, 4], [0.94, 5.2], [1.42, 5.4], [1.96, 5], [2.6, 4.6], [3.4, 4], [3.92, 3], [C, 0.02]], rows: [0.3, 0.7, 0.94, 1.42, 1.96, 2.6, 3.4, 3.92, C] },
});
const NOSE: NosePaint = { number: "CR400AF-2146" };
const SMART: NosePaint = { number: "CR400AF-C-2214", ribbon: NOSE_RIBBON };

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.35, roughness: 0.1, glass: true });
const SILVER: MaterialSpec = { color: "#c3c7cb", metallic: 0.35, roughness: 0.32 };
const PALETTE = {
  silver: SILVER, roofG: { color: "#bcc2c7", metallic: 0.3, roughness: 0.42 }, skirtG: { color: "#8d8f91", metallic: 0.3, roughness: 0.45 }, plough: { color: "#a4a8ac", metallic: 0.35, roughness: 0.35 },
  gunmetal: { color: "#5b5f68", metallic: 0.35, roughness: 0.28 }, white: c("#f4f4f2"), orange: c("#e8722a", 0.4),
  screenGlass: pane("#28394a"), cabGlass: pane("#161d28"), glass: pane("#15181c"), screenRim: c("#24262a", 0.4), paneRim: c("#6d7177", 0.4),
  lampLens: pane("#dbe3ea"), lampHead: { color: "#f6f9fd", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#c0565c", roughness: 0.2, lamp: { role: "tail" } }, lampBed: c("#a3aeb8", 0.25),
  seam: c("#2f3337", 0.5), seamThin: c("#80858a", 0.5), slot: c("#1b1d20", 0.55), grille: c("#303234", 0.7), display: c("#3a3a2c", 0.3), lettering: c("#1c1e21"), legend: c("#777b80", 0.5), gold: { color: "#c9982c", metallic: 0.55, roughness: 0.35 },
  wiperArm: c("#121417", 0.5), aerial: c("#5d6267", 0.5), screenPale: c("#e3e6e6", 0.45), insulator: c("#8a4a38", 0.5), bellows: c("#cfc7b4", 0.75),
  under: c("#232527", 0.85), bogieFrame: c("#686c70", 0.65), axleBox: c("#7e8387", 0.55), rubberSpring: c("#17181a", 0.9), damper: c("#9aa0a5", 0.45), brakeDisc: c("#3c3d3f", 0.6), tread: c("#5a5b5c", 0.45),
} satisfies Record<string, MaterialSpec>;

function livery(title: string, number: string, smart: boolean): ShinkansenLivery {
  const stripe: Band[] = smart ? [[SIDES.red[0], SIDES.band[0], "red"]] : [[...SIDES.red, "red"], [...SIDES.white, "white"]];
  const bands: Band[] = [[0, SIDES.red[0], "silver"], ...stripe, [...SIDES.band, "band"], [SIDES.band[1], 9, "silver"]];
  return {
    title, number,
    palette: { ...PALETTE, red: c(smart ? "#b8192b" : "#cb1c33", 0.32), band: c(smart ? "#25262b" : "#34343a", 0.25), ...(smart ? { orange: c("#e8412b", 0.35), yellow: c("#f6ab1c", 0.35) } : {}) },
    bands, roof: "roofG", skirt: "silver",
    ...(smart ? { endCarLeafShapes: DOOR_RIBBON } : {}),
    // far away the stripe and the white line stand as one
    lodSides: [[0, 0.75, "skirtG"], [0.75, SIDES.red[0], "silver"], [SIDES.red[0], SIDES.band[0], "red"], [...SIDES.band, "band"], [SIDES.band[1], 9, "silver"]],
  };
}

/** The pantographs of the third car and the third from the end (3 and 6 of eight), only the rear one raised; a shorter train's on one car. */
const slotsOf = (n: number): Array<{ k: number; lowered?: boolean }> => {
  const rear = Math.max(1, n - 3);
  return rear > 2 ? [{ k: 2, lowered: true }, { k: rear }] : [{ k: rear }];
};
const layouts = { end: { doors: [[END_DOOR[0], END_DOOR[1], -1]] as Array<[number, number, number]>, windows: END_WINDOWS }, middle: { doors: [[MID_DOORS[0]![0], MID_DOORS[0]![1], 1], [MID_DOORS[1]![0], MID_DOORS[1]![1], -1]] as Array<[number, number, number]>, windows: MID_WINDOWS } };
/** A car's fields by which end its roof grille stands over: the pantograph over the other one, its knee toward the car's middle. */
const middle = (turned: boolean, smart: boolean): Partial<ShinkansenSeries> => ({
  pantographAt: turned ? PANTOGRAPH : MID_BODY - PANTOGRAPH, pantographKneeForward: !turned,
  pantographFittings: (m, x, top) => pantographGear(m, x, top, turned ? 1 : -1),
  fittings: (m, _b, X, car) => carFittings(m, X, car, smart, { turned, pantograph: true }),
});

export const CR400AF: ShinkansenSeries = {
  // 209 m for eight cars: the end cars 27.6 m from the tip to the coupling plane, the others 25.65 m
  endLength: 27.6, midLength: 25.65, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(NOSE),
  // rounded panes in thin rims in the dark band; plug doors with an oval window
  windows: [[1.99, 2.67]], windowW: 1.42, pitch: 1.957, windowFrameMat: "paneRim", windowCornerR: 0.09,
  door: DOOR, doorW: 1.0, doorGlassW: 0.52, doorGlassR: 0.25,
  layout: layouts,
  endBogies: [NOSE_BOGIE - JOIN, NOSE_BOGIE + BOGIES - JOIN], midBogies: [3.65, 21.5], bogieCentres: BOGIES, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // the pale bellows close the whole section, just inside the sides
  jointShroudProfile: [[1.2, 0.28], [1.42, 0.5], [1.51, 0.76], [1.56, 1.0], [1.58, 1.35], [1.49, 3.25], [1.3, 3.72], [0.95, 3.93], [0.5, 4.01], [0, 4.02], [-0.5, 4.01], [-0.95, 3.93], [-1.3, 3.72], [-1.49, 3.25], [-1.58, 1.35], [-1.56, 1.0], [-1.51, 0.76], [-1.42, 0.5], [-1.2, 0.28]],
  numberAt: [2.4, 1.3, 0.07],
  pantographSlots: slotsOf, pantographSeat: C + 0.02,
  ...middle(true, false),
  middleCarAt: (n, k) => middle(k >= n / 2, false),
  liveries: {
    red: livery("Fuxing red", NOSE.number, false),
    smart: livery("Smart Fuxing", SMART.number, true),
  },
  weight: { end: 52, middle: 50 }, power: 1250, maxspeed: 350,
};

/** The smart livery's number, ribbon and gold name stand on the nose and the fittings, so its series draws its own. */
const CR400AF_SMART: ShinkansenSeries = { ...CR400AF, cabFace: face(SMART), ...middle(true, true), middleCarAt: (n, k) => middle(k >= n / 2, true) };
/** Two end cars back to back have no intermediate car: the rear one's pantograph stands clear of its aerials and grille. */
const paired = (s: ShinkansenSeries): ShinkansenSeries => ({ ...s, pantographAt: 21.6 - JOIN });
export function cr400af(params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const s = v?.livery === "smart" ? CR400AF_SMART : CR400AF;
  return buildSeries(v?.cars === "2" ? paired(s) : s, params, v);
}

/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline, so eight cars fit. */
const DISTANT: ShinkansenSeries = {
  ...CR400AF, jointShroudProfile: [[1.42, 0.4], [1.48, 3.2], [0.9, 3.92], [-0.9, 3.92], [-1.48, 3.2], [-1.42, 0.4]],
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W, roofPower: BODY.roofPower },
};
export const cr400afLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
