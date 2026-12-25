// The CRH6F (CRRC Qingdao Sifang's 160 km/h "stopping" intercity unit of the Cinova family, in
// service from 2015) on the series kit's cars (shinkansen.ts): the nose of cnCrh6fNose.ts, the skirts,
// roof and small fittings of cnCrh6fCar.ts, the Jinshan Railway's paint here. Measured on the
// photographs in assets/cr-crh6f/ (SOURCES.md); see docs/models/china-units-3.md, "The CRH6F's body".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { drawCrh6fBogie } from "./cnCrh6fBogie.ts";
import { BODY, drawCrh6fNose, JOIN, NOSE_BOGIE, REAR_BOGIE } from "./cnCrh6fNose.ts";
import { carFittings, DOOR, END_DOORS, END_WINDOWS, MID_BODY, MID_BOGIES, MID_DOORS, MID_WINDOWS, PANE_Y, PANTOGRAPH } from "./cnCrh6fCar.ts";

const { W, Y, S, C, lean, B, A } = BODY;
/** The dark window band along the cars and the thin blue line under it. */
const BAND: readonly [number, number] = [1.972, 2.948];
const LINE: readonly [number, number] = [1.841, 1.909];

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: 8.0, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.85, y: [2.1, 3.5] },
  fittings: (m, n) => drawCrh6fNose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the upright cover over the skirt, one slope to the cab roof
  lodBands: [[0, 0.75, "skirtG"], [0.75, C, "white"]],
  lod: { profile: [[0.3, 0.8], [0.75, 0.1], [1.0, 0], [1.65, 0.27], [2.05, 0.55], [2.7, 1.17], [3.4, 2.15], [3.75, 3.0], [C, JOIN]], corner: [[0.3, 1.2], [1.0, 1.3], [2.7, 1.0], [C, 0.8]], cornerDepth: [[0.3, 1.8], [1.0, 2.3], [2.05, 2.0], [2.7, 1.5], [3.4, 1.0], [3.75, 0.7], [C, 0.02]], rows: [0.3, 0.75, 1.0, 1.65, 2.05, 2.7, 3.4, 3.75, C] },
};

/** The Jinshan Railway's paint (photo-crh6f-0475, -0477): white, the dark band led by blue and orange chevrons, the blue line, the swoosh, grey skirts. */
const JINSHAN: ShinkansenLivery = {
  title: "Jinshan Railway", number: "CRH6F-0475",
  palette: {
    white: c("#eff0ef"), band: c("#353e48", 0.25), blue: c("#1d5197", 0.35), orange: c("#ea7429", 0.4), roofG: c("#9da2a6", 0.5), skirtG: c("#8f9498", 0.5), fairing: c("#d3d6d8", 0.5),
    cabMask: c("#3d4147", 0.25), strip: c("#17191c", 0.25), lens: c("#78828c", 0.15), lampRed: c("#c4202a", 0.3), frameSilver: c("#c6cacd", 0.35), steel: c("#8b8f92", 0.45), seam: c("#3a3d41", 0.5),
    screen: { color: "#56646e", metallic: 0.25, roughness: 0.08, glass: true }, cabGlass: { color: "#22282d", metallic: 0.3, roughness: 0.1, glass: true }, glass: { color: "#4b5a62", metallic: 0.25, roughness: 0.1, glass: true },
    louvreDark: c("#33363a", 0.7), slat: c("#a3a8ac", 0.5), display: c("#6f757a", 0.4), insulatorRed: c("#a93327", 0.5), bellows: c("#b4b8ba", 0.7), lettering: c("#24272b"),
    under: c("#23262a", 0.85), bogieFrame: c("#55585b", 0.7), axleBox: c("#63666a", 0.65), rubberSpring: c("#17181a", 0.9), damper: c("#75797d", 0.5), brakeDisc: c("#5d5f61", 0.6), tread: c("#45433f", 0.5), wheel: c("#6a6765", 0.55),
  },
  bands: [[0, A, "skirtG"], [A, LINE[0], "white"], [LINE[0], LINE[1], "blue"], [LINE[1], BAND[0], "white"], [BAND[0], BAND[1], "band"], [BAND[1], 9, "white"]],
  roof: "roofG", skirt: "skirtG",
};

export const CRH6F: ShinkansenSeries = {
  // 201.4 m for eight: the end cars 25.7 m from the tip to the coupling plane, the others 25.0 m; 3.3 m wide, drawn 3.24 m; 3.86 m high
  endLength: 25.7, midLength: 25.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE,
  // the round-cornered panes in the dark band; wide bi-parting plug doors with a tall narrow pane in each leaf
  windows: [[PANE_Y[0], PANE_Y[1]]], windowW: 1.38, pitch: 2.04, windowCornerR: 0.11,
  door: DOOR, doorW: 1.7, doorGlassW: 0.37, doorGlassPair: 0.79, doorGlassR: 0.15,
  layout: {
    // the end car: two windows behind the cab door's blank band, a door, three windows, a door over the rear bogie
    end: { doors: [[...END_DOORS[0]!, -1], [...END_DOORS[1]!, 1]], windows: END_WINDOWS },
    // the intermediate cars: three doors, three windows between each pair, a narrow window at each end
    middle: { doors: [[...MID_DOORS[0]!, -1], [...MID_DOORS[1]!, 1], [...MID_DOORS[2]!, 1]], windows: MID_WINDOWS },
  },
  endBogies: [NOSE_BOGIE - JOIN, REAR_BOGIE - JOIN], midBogies: MID_BOGIES,
  bogieCentres: 17.5, wheelR: 0.43, wheelbase: 2.5, drawBogie: drawCrh6fBogie, wholeSkirt: true, cars: [4, 8],
  // "CRH6F-0475" behind the cab door, on the intermediate cars under the windows toward the rear door
  endNumberAt: [-9.23, 1.375, 0.125], numberAt: [5.6, 1.375, 0.125],
  // the pale fairing round the joints, a little inside the sides
  jointShroudProfile: [[1.44, 1.0], [1.55, 1.85], [1.4, 3.3], [1.25, 3.58], [0.9, 3.76], [0.45, 3.81], [0, 3.82], [-0.45, 3.81], [-0.9, 3.76], [-1.25, 3.58], [-1.4, 3.3], [-1.55, 1.85], [-1.44, 1.0]],
  // single-arm pantographs on the third car from each end, behind its air conditioning; the front one raised
  pantographSlots: (n) => (n <= 3 ? [{ k: 1 }] : n === 4 ? [{ k: 1 }, { k: 2, lowered: true }] : n === 5 ? [{ k: 2 }] : [{ k: 2 }, { k: n - 3, lowered: true }]),
  pantographAt: PANTOGRAPH,
  fittings: (m, _b, X, car) => carFittings(m, X, car, false, true),
  middleCarAt: (n, k) => {
    const current = n <= 3 ? k === 1 : n === 4 || n === 5 ? k === 2 || (n === 4 && k === 1) : k === 2 || k === n - 3, turned = n > 3 && k >= n / 2;
    return { ...(turned ? { pantographAt: MID_BODY - PANTOGRAPH, pantographKneeForward: true } : {}), fittings: (m, _b, X, car) => carFittings(m, X, car, turned, current) };
  },
  liveries: { jinshan: JINSHAN },
  // 5,152 kW from four motor cars of eight, given as each car's share; about 380 t empty (17 t axle load)
  weight: { end: 49, middle: 47 }, power: 644, maxspeed: 160,
};

/** Two end cars back to back have no pantograph car: the rear one's stands between its air conditioning and the cable's insulators. */
const PAIR: ShinkansenSeries = { ...CRH6F, pantographAt: 16.0 };
export const crh6f = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeries(v?.cars === "2" ? PAIR : CRH6F, params, v);

/** The distant model's hood over the air conditioning, on every intermediate car. */
export const HOOD_LOD: ReadonlyArray<{ d: readonly [number, number]; hw: number; y: readonly [number, number]; mat: string }> = [{ d: [4.0, 16.9], hw: 1.05, y: [3.6, 4.08], mat: "fairing" }];
/** The distant model: its section goes down to the skirts' edge, over the bogies; its joints without bellows. */
const DISTANT: ShinkansenSeries = {
  ...CRH6F, B: 0.33, tiltSection: { wa: 0.97, wl: 0.93 }, noGangways: true,
  middleCarAt: (n) => (n <= 6 ? { lodMiddleRoofBlocks: HOOD_LOD } : undefined),
};
export const crh6fLod = (params: readonly ParamSpec[], v?: ParamValues): MeshBuilder => buildSeriesLod(DISTANT, params, v);
