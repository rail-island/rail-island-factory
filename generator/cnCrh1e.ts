// The CRH1E (Bombardier Sifang (Qingdao) Transportation, 2009 - 2010): China's first 16-car sleeper EMU,
// 250 km/h, the original batch CRH1-061E ... 080E (CRH1E-1061 ... 1080 since 2012) - not the later
// CRH1E "NG" (1229 ...) with the Zefiro-style nose. Drawn on the series kit (shinkansen.ts) with a nose of
// its own (cnCrh1eNose.ts) and its own skirts, windows, doors, roof and bogies (cnCrh1eCar.ts); the paint
// and the train here. Measured on the six photographs in assets/cr-crh1e/ (SOURCES.md); see
// docs/models/china-units-3.md, "The CRH1E's body".
// Published: 428.9 m for sixteen cars (end cars 28.25 m, intermediate cars 26.6 m as the CRH1A's),
// 3.328 m wide (drawn 3.256 m in the gauge), 4.04 m high; 10M6T, 11,000 kW, 250 km/h.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CRH1E_PROFILE, drawCrh1eNose, JOIN, SKIRT, STRIPE } from "./cnCrh1eNose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, END_DOORS, MID_BODY, MID_DOORS, pantographGear, STRIPE_LOW, WINDOW_Y } from "./cnCrh1eCar.ts";

export { CRH1E_PROFILE };
/** The end car (28.25 m) and an intermediate car (26.6 m) over the couplers: sixteen cars 428.9 m. */
export const CRH1E_END_LENGTH = 28.25;
const { W, Y, S, C, lean, B, A } = BODY;
/** The skirt's foot. */
const FOOT = SKIRT[2]![0];

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const CRH1E_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.72, y: [2.45, 3.4] },
  fittings: (m, n) => drawCrh1eNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the wedge on few rows, the blue frame's foot and the dark area over it
  lodBands: [[0, 1.86, "white"], [1.86, 2.0, "stripe"], [2.0, 3.7, "dark"], [3.7, 9, "white"]],
  lod: { profile: [[FOOT, 0.4], [0.85, 0], [1.45, 0.18], [1.86, 0.56], [2.0, 0.71], [3.0, 2.1], [3.7, 3.36], [C, JOIN]], corner: [[FOOT, 0.85], [2.0, 0.95], [C, 1.1]], cornerDepth: [[FOOT, 3.4], [1.45, 3.1], [2.0, 2.9], [3.0, 1.9], [3.7, 0.9], [C, 0.02]], rows: [FOOT, 0.85, 1.45, 1.86, 2.0, 3.0, 3.7, C] },
};

/** The CRH livery as the original sets ran it (CRH1E-1061, Wuxi 2019): white, the dark window band, the royal blue stripe under it with a paler lower edge. */
const LIVERY: ShinkansenLivery = {
  title: "CRH blue stripe", number: "CRH1E-1061",
  palette: {
    white: c("#e3e6e6", 0.35), stripe: c("#1c44ae", 0.35), blue: c("#1d55c4", 0.35), stripePale: c("#6f77b4", 0.4), skirtG: c("#d3d5d3", 0.5), deck: c("#7e8385", 0.6), roofSeam: c("#5f6466", 0.6), fairing: c("#cfd1cf", 0.5),
    dark: c("#262932", 0.25), band: c("#15181d", 0.3), screenRim: c("#15171d", 0.3), screenLine: c("#40464f", 0.4), display: c("#2a2f36", 0.35),
    glass: { color: "#28303a", metallic: 0.35, roughness: 0.1, glass: true }, screenGlass: { color: "#33404b", metallic: 0.35, roughness: 0.08, glass: true }, cabGlass: { color: "#46535f", metallic: 0.35, roughness: 0.08, glass: true },
    paneRim: c("#1d2024", 0.4), seal: c("#1e2124", 0.55), seam: c("#70767a", 0.5), slot: c("#1b1d20", 0.6), louvre: c("#6b4a33", 0.7), bolt: c("#4a4e52", 0.5),
    lampFrame: c("#aeb2b4", 0.35), lampBowl: c("#3b4147", 0.3), lampRim: c("#868d92", 0.3), lampHead: { color: "#c6cac5", roughness: 0.15, lamp: { role: "head" } }, lampTail: { color: "#c5281f", roughness: 0.25, lamp: { role: "tail" } },
    wiperArm: c("#17191b", 0.5), joint: c("#33373a", 0.5), mark: c("#f4f6f7", 0.5), lettering: c("#1a1f33", 0.5), bellows: c("#4a3b33", 0.8),
    under: c("#25282b", 0.85), bogieFrame: c("#49453e", 0.7), axleBox: c("#5f594f", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#7b7467", 0.5), brakeDisc: c("#5d5850", 0.6), tread: c("#45433f", 0.5), insulator: c("#dcdcd4", 0.45), busbar: c("#8f4a3c", 0.5),
  },
  bands: [[0, STRIPE_LOW[0], "white"], [STRIPE_LOW[0], STRIPE_LOW[1], "stripePale"], [STRIPE_LOW[1], STRIPE[1], "stripe"], [STRIPE[1], WINDOW_Y[0], "white"], [WINDOW_Y[0], WINDOW_Y[1], "band"], [WINDOW_Y[1], 9, "white"]],
  roof: "white", skirt: "skirtG",
};

const doorsOf = (doors: typeof END_DOORS): Array<[number, number, number]> => doors.map((d): [number, number, number] => [d[0], d[1], d[2]]);

export const CRH1E: ShinkansenSeries = {
  endLength: CRH1E_END_LENGTH, midLength: 26.6, cars: [4, 8], W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  cabFace: CRH1E_FACE, nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0],
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.94, pitch: 1.97, door: [DOOR_Y[0], DOOR_Y[1], 2.38, WINDOW_Y[1] - 0.05], doorW: 1.0, doorGlassW: 0.36, doorGlassR: 0.08,
  layout: { end: { doors: doorsOf(END_DOORS), windows: [] }, middle: { doors: doorsOf(MID_DOORS), windows: [] } },
  // 19.0 m bogie centres on every car
  bogieCentres: 19.0, endBogies: [5.25 - JOIN, 24.25 - JOIN], midBogies: [3.55, MID_BODY - 3.55], wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie, wholeSkirt: true,
  // brown bellows close the whole section, nearly flush with the sides
  jointShroudProfile: [[1.5, 0.92], [1.57, 1.75], [1.52, 3.36], [1.44, 3.62], [1.24, 3.78], [0.8, 3.92], [0, 3.97], [-0.8, 3.92], [-1.24, 3.78], [-1.44, 3.62], [-1.52, 3.36], [-1.57, 1.75], [-1.5, 0.92]],
  // the pantographs on the Tp cars next to the end cars (cars 2 and 15 of sixteen; zh.wikipedia), near the
  // car's front end (Wuxi); one collects current, the rear one raised, the other folded
  endPantograph: false, trailingLowered: false, pantographsBesideEnds: true, pantographAt: 3.0,
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : [{ k: 1, lowered: true }, { k: n - 2 }]),
  pantographFittings: pantographGear,
  numberAt: [-10.93, 1.36, 0.13],
  liveries: { crh: LIVERY },
  fittings: (m, _b, X, car) => carFittings(m, X, car),
  // 16 cars about 890 t; 11,000 kW from ten motor cars of sixteen, given as each car's share
  weight: { end: 57, middle: 55 }, power: 687.5, maxspeed: 250,
};

/** The distant model: its section goes down to the skirts' foot, over the bogies; the bellows a plain outline; the window band the livery's. */
const DISTANT: ShinkansenSeries = {
  ...CRH1E, jointShroudProfile: [[1.45, 0.5], [1.5, 3.4], [0.9, 3.9], [-0.9, 3.9], [-1.5, 3.4], [-1.45, 0.5]],
  B: FOOT, A: SKIRT[1]![0], tiltSection: { wa: SKIRT[1]![1] / W, wl: SKIRT[2]![1] / W, roofPower: BODY.roofPower },
};
export const crh1eLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
