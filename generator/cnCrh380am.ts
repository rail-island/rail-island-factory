// The CRH380AM-0204 (the CIT500 "higher speed test train", CSR Sifang, Qingdao, December 2011): a
// six-car test train, every car motored, for 500 km/h, on the series kit's cars (shinkansen.ts): the
// nose of cnCrh380amNose.ts, the skirts, windows, marks and bogies of cnCrh380amCar.ts, the paint here.
// Narrowed from its real 3.38 m to the Shinkansen gauge. Measured on the photographs in
// assets/cr-crh380am/ (SOURCES.md); see docs/models/china-units-3.md, "The CRH380AM". The other end's
// nose is a different one, photographed only from far away: both ends carry this one.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, drawCrh380amNose, HEM, JOIN, NOSE_BOGIE } from "./cnCrh380amNose.ts";
import { BOGIE, carFittings, carLayout, type CarLayout, DOOR_Y, drawBogie, END_CAR, LONE_CAR, pantographGear, WINDOW_Y } from "./cnCrh380amCar.ts";

const NUMBER = "CRH380AM-0204";
const { W, Y, S, C, lean, B, A } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.72, 3.4] },
  fittings: (m, n) => drawCrh380amNose(m, (d) => n.s.e * (n.s.xTip - d), NUMBER),
  // the distant model's nose: the full bullet on few rows, the dark band's wedge on its flanks
  lodBands: [[0, 0.7, "skirtG"], [0.7, 9, "white"]],
  lod: { profile: [[HEM[3]![0], 0.05], [0.7, 0.4], [1.24, 1.02], [1.82, 2.6], [2.37, 5.0], [3.17, 7.75], [3.58, 9.2], [C, JOIN]], corner: [[HEM[3]![0], 1.1], [C, 1.0]], cornerDepth: [[HEM[3]![0], 5.0], [1.24, 6.0], [2.37, 4.6], [3.17, 2.6], [3.58, 1.3], [C, 0.02]], rows: [HEM[3]![0], 0.7, 1.24, 1.82, 2.37, 3.17, 3.58, C] },
};

/** Silver, the dark grey window band, the blue stripe under it (the photographs of 2020 - 2026). */
const BLUE: readonly [number, number] = [1.73, 1.89];
const BAND: readonly [number, number] = [2.02, 2.845];
export const CRH380AM_LIVERY: ShinkansenLivery = {
  title: "Inspection silver", number: NUMBER,
  palette: {
    white: { color: "#c4c8cc", metallic: 0.55, roughness: 0.3 }, blue: c("#1e4fc2", 0.4), dark: c("#2d3238", 0.28), walkway: { color: "#a0a5a9", metallic: 0.4, roughness: 0.5 }, skirtG: { color: "#8f9498", metallic: 0.5, roughness: 0.36 },
    screenGlass: { color: "#45545c", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#53616a", metallic: 0.35, roughness: 0.08, glass: true }, glass: { color: "#53616a", metallic: 0.35, roughness: 0.1, glass: true },
    screenRim: c("#25282b", 0.5), surround: { color: "#666c71", metallic: 0.45, roughness: 0.35 }, lampTray: c("#dcdcd5", 0.5), lampHead: { color: "#a4adb0", roughness: 0.15, lamp: { role: "head" } },
    paneRim: c("#8a9095", 0.45), doorRim: c("#a4a9ad", 0.4), seam: c("#5b6167", 0.5), roofSeam: c("#94999e", 0.5), bolt: c("#4a4e52", 0.5), slot: c("#1b1d20", 0.6), grille: c("#26282a", 0.7), grilleSlat: c("#6d7276", 0.6), display: c("#8b9095", 0.3),
    wiperArm: c("#17191b", 0.5), aerial: c("#a9adb1", 0.45), mark: c("#f4f6f7", 0.5), lettering: c("#1c1f22", 0.5), bellows: c("#cdc4ae", 0.75),
    under: c("#25282b", 0.85), bogieFrame: c("#6f6a60", 0.7), axleBox: c("#8a8375", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#c3b89c", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5), insulator: c("#8d4a36", 0.5),
  },
  bands: [[0, BLUE[0], "white"], [BLUE[0], BLUE[1], "blue"], [BLUE[1], BAND[0], "white"], [BAND[0], BAND[1], "dark"], [BAND[1], 9, "white"]],
  roof: "white", skirt: "skirtG",
};

/** The pantographs of six cars on the second and the fifth, only the rear one raised (near-longmen); a short train's one on its second car. */
const panSlots = (n: number): Array<{ k: number; lowered?: boolean }> => (n > 4 ? [{ k: 1, lowered: true }, { k: n - 2 }] : [{ k: n > 3 ? n - 2 : 1 }]);

const layoutOf = (own: CarLayout): NonNullable<ShinkansenSeries["layout"]> => ({ end: { doors: END_CAR.doors.map((d): [number, number, number] => [d[0], d[1], d[2]]), windows: [] }, middle: { doors: own.doors.map((d): [number, number, number] => [d[0], d[1], d[2]]), windows: [] } });
const fittingsOf = (own: CarLayout): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => carFittings(m, X, car, car.end ? END_CAR : own);

export const CRH380AM: ShinkansenSeries = {
  // the CRH380A's cars: 26.5 m end car, 25.0 m intermediate car, 3.7 m high; six cars
  endLength: 26.5, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl }, cars: [6],
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // the windows differ from side to side: cnCrh380amCar.ts draws them; the pantographs stand over the rear bogie
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 0.64, pitch: 1.6, door: [DOOR_Y[0], DOOR_Y[1], 2.46, 3.0], doorW: 0.75, doorGlassW: 0.34, doorGlassR: 0.1,
  layout: layoutOf(LONE_CAR), middleCarAt: (n, k) => ({ layout: layoutOf(carLayout(n, k)), fittings: fittingsOf(carLayout(n, k)), pantographAt: 20.8 }),
  numberAt: [3.9, 1.44, 0.11],
  endBogies: [NOSE_BOGIE - JOIN, 23.05 - JOIN], bogieCentres: 17.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // the cream bellows close the whole section, nearly flush with the sides
  jointShroudProfile: [[1.55, 0.87], [1.6, 1.45], [1.53, 2.96], [1.4, 3.28], [1.0, 3.52], [0.5, 3.63], [0, 3.66], [-0.5, 3.63], [-1.0, 3.52], [-1.4, 3.28], [-1.53, 2.96], [-1.6, 1.45], [-1.55, 0.87]],
  pantographSlots: panSlots, pantographFittings: pantographGear,
  fittings: fittingsOf(LONE_CAR),
  liveries: { cit: CRH380AM_LIVERY },
  // 22,800 kW over six motored cars (6M0T), 500 km/h design speed (zh.wikipedia)
  weight: { end: 50, middle: 48 }, power: 3800, maxspeed: 500,
};

/** The distant model: its section goes down to the skirts' edge, over the bogies; its bellows a plain outline; the windows of both sides alike. */
const DISTANT: ShinkansenSeries = {
  ...CRH380AM, jointShroudProfile: [[1.45, 0.4], [1.5, 2.98], [0.9, 3.55], [-0.9, 3.55], [-1.5, 2.98], [-1.45, 0.4]],
  B: HEM[3]![0], A: HEM[1]![0], tiltSection: { wa: HEM[1]![1] / W, wl: HEM[3]![1] / W },
};
export const crh380amLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
