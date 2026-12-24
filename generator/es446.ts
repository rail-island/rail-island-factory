// Renfe class 446 (CAF, Macosa, MTM; 1989 - 1993): the three-car Cercanias EMU (M-R-M, Bo'Bo' + 2'2' +
// Bo'Bo', 3,000 V DC), on the series kit's cars (shinkansen.ts): the front of es446Nose.ts, the roofs,
// sides, doors and running gear of es446Car.ts, the paint and the formation here. The current Cercanias
// scheme with Renfe's purple lettering (180M; 281M, 260M, 122M and 030M alike): the crew's door in the
// white of the cab side, its window in a slanted grey field. The class 447 has nearly the same front.
// Matched to the photographs in assets/renfe-446/ (SOURCES.md). See docs/models/spain-trains.md.
//
// Published (es.wikipedia "Serie 446 de Renfe"): 75.993 m over the couplers, 2.94 m wide, 4.185 m high
// (over the resistor fairing), 166.6 t, 2,400 kW (four 300 kW motors on each motor car), 100 km/h, 240 seats.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { MaterialSpec } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BAND, BODY, draw446Nose, JOIN, LINES, SKIRT_W } from "./es446Nose.ts";
import { BOGIE, door446, DOORS, drawBogie446, FAIRING, fittings446, GAP, PANTO_D, tip } from "./es446Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/** 75.993 m over the couplers: motor cars 25.6 m, the trailer 24.8 m. */
const END_LENGTH = 25.6;
const MID_LENGTH = 24.8;
/** The coupling plane ahead of the bumper's front (the coupler's plate stands 0.05 m ahead of it). */
const REACH = 0.12;
const SET = "180";

const pane = (color: string, roughness = 0.1): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

/**
 * The front stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the front as its fitting. The distant model keeps a face of its own.
 */
const R446_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.2, reach: REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 1.2, y: [2.3, 3.12] },
  fittings: (m, n) => draw446Nose(m, (d) => n.s.e * (n.s.xTip - d), `${SET}M`),
  lodBands: [[0, 1.0, "skirtG"], [1.0, 2.3, "white"], [2.3, 9, "red"]],
  lod: {
    profile: [[B, 0.65], [1.0, 0.06], [1.27, 0.1], [2.22, 0.31], [2.3, 0.335], [3.12, 0.562], [3.5, 0.68], [C, 0.95]],
    corner: [[B, 0.25], [C, 0.25]], cornerDepth: [[B, 0.6], [C, 0.6]],
    rows: [B, 1.0, 2.3, C],
  },
};

const { purple, red, cantrail } = LINES;
/** The current Cercanias scheme as the 180M, 281M and 260M photographs show it. */
const CERCANIAS: ShinkansenLivery = {
  title: "Cercanias", number: "446 180",
  palette: {
    white: c("#efefec", 0.38), red: c("#da2018", 0.38), purple: c("#952f82", 0.4), logo: c("#74235f", 0.4), roofG: c("#64696d", 0.6), gutter: c("#3b3f43", 0.6),
    skirtG: c("#54585a", 0.7), bumperG: c("#4a4f51", 0.6), bumperRib: c("#2c3032", 0.7), pad: c("#575c5d", 0.65), frameG: c("#4b5052", 0.65), recess: c("#141618", 0.85), panelG: c("#6c7379", 0.45),
    cabMask: c("#101214", 0.25), smoked: c("#33363b", 0.2), trim: c("#8f9598", 0.35), cabGlass: pane("#26313a"), sideGlass: pane("#222b33"), glass: pane("#282e32", 0.12), display: pane("#1d1613", 0.15),
    amber: { color: "#e0702a", roughness: 0.4 }, lampPane: c("#8d9296", 0.15), lampCore: c("#aab0b4", 0.12),
    lampHead: { color: "#f4efe2", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#a31d1a", roughness: 0.2, lamp: { role: "tail" } },
    grille: c("#d6cdb4", 0.6), rib: c("#a79e88", 0.7), strip: c("#6a7075", 0.45), gap: c("#1f2224", 0.7), seam: c("#a3a6a7", 0.5), vent: c("#444a50", 0.4), couplerPlate: c("#6d7070", 0.35), guard: c("#6f7170", 0.6), mirrorG: c("#4d5456", 0.5), mirrorFace: c("#9aa3a8", 0.15),
    fairing: c("#474d51", 0.6), louvre: c("#5d6367", 0.55), slot: c("#1e2123", 0.7), acGrey: c("#8f9ba4", 0.55), cable: c("#7d868c", 0.6), gear: c("#33373a", 0.7), under: c("#222527", 0.85), coupler: c("#3a3f41", 0.45), lever: c("#c4342a", 0.5),
    pantograph: c("#b8443c", 0.55), bogieFrame: c("#4d4a45", 0.75), axleBox: c("#3f3d39", 0.75), rubberSpring: c("#232527", 0.9), damper: c("#57544e", 0.6), wheel: c("#55504a", 0.7), tread: c("#4a4540", 0.5),
  },
  bands: [
    [0, A, "skirtG"], [A, purple[0], "white"], [purple[0], purple[1], "purple"], [purple[1], red[0], "white"], [red[0], red[1], "red"],
    [red[1], cantrail[0], "white"], [cantrail[0], cantrail[1], "red"], [cantrail[1], 9, "white"],
  ],
  doors: [[0, BAND[0], "white"], [BAND[0], BAND[1], "strip"], [BAND[1], 9, "white"]],
  roof: "roofG", skirt: "skirtG",
  // the red cap on the cab sides in the distant model
  lodSideFields: { end: [{ d: [0, 2.2], bands: [[0, A, "skirtG"], [A, 1.36, "white"], [1.36, 1.56, "purple"], [1.56, 2.3, "white"], [2.3, 9, "red"]] }] },
  // its red and purple lines as one band
  lodSides: [[0, A, "skirtG"], [A, 1.36, "white"], [1.36, 1.56, "purple"], [1.56, 9, "white"]],
};

/** Body spans [d0, d1] of the two leaves of a door centred at d. */
const door = (d: number): Array<readonly [number, number, number]> => [[+(d - DOORS.half).toFixed(4), d, -1], [d, +(d + DOORS.half).toFixed(4), 1]];
/** The glass from strip to strip, `a` its front end, `L` the body's length. */
const layout = (doors: readonly number[], a: number, L: number): SeriesLayout => {
  const past = DOORS.half + DOORS.strip, run = (p: number, q: number): readonly [number, number] => [+p.toFixed(4), +q.toFixed(4)];
  return { doors: doors.flatMap(door), windows: [run(a, doors[0]! - past), run(doors[0]! + past, doors[1]! - past), run(doors[1]! + past, doors[2]! - past), run(doors[2]! + past, L - 0.12)] };
};
const END_BODY = END_LENGTH - REACH - JOIN - GAP;
const MID_BODY = MID_LENGTH - 2 * GAP;
/** Half the skirt's opening round a bogie, the series kit's rule. */
const OPENING = BOGIE.half + BOGIE.r + 0.25;

export const R446: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: MID_LENGTH, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { ...SKIRT_W, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: R446_FACE,
  windows: [[BAND[0], BAND[1]]], windowW: 1.3, pitch: 1.6, windowFrameMat: "strip",
  door: [DOORS.y[0], DOORS.y[1], BAND[0], BAND[1]], doorW: 2 * DOORS.half, doorGlassW: 0.5, drawDoor: door446, noDoorStep: true,
  layout: { end: layout(DOORS.motor, tip(2.93), END_BODY), middle: layout(DOORS.trailer, 0.12, MID_BODY) },
  // Bo'Bo' motor cars, the trailer's 2'2' 3.75 m from the joints
  bogieCentres: 17.2, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: [tip(4.42), tip(21.73)], midBogies: [3.55, MID_BODY - 3.55], drawBogie: drawBogie446,
  // both pantographs on the trailer near its ends, their knees toward its middle, the rear one raised (the kit's)
  pantographAt: MID_BODY - PANTO_D, pantographSeat: C, pantographKneeForward: true,
  lodRoof: { d: [FAIRING[0] + 0.1, FAIRING[1] - 0.1], hw: 0.78, y: [C - 0.05, 4.185], mat: "fairing" },
  jointShroudProfile: [[-1.36, 0.6], [1.36, 0.6], [1.4, 1.1], [1.37, 3.4], [1.12, 3.62], [-1.12, 3.62], [-1.37, 3.4], [-1.4, 1.1]],
  fittings: (m: MeshBuilder, _b, X, car) => fittings446(m, X, car, OPENING, SET),
  endNumberOnly: true, numberAt: [-9.6, 1.05, 0.07],
  cars: [3],
  liveries: { cercanias: CERCANIAS },
  // 166.6 t: 59 t a motor car, 48.6 t the trailer; 1,200 kW a motor car
  weight: { end: 59, middle: 48.6 }, power: 1200, maxspeed: 100,
};

/** The game's figures, the kit's with the trailer unpowered: 2,400 kW for the unit (the kit gives every car the motor car's power). */
export function r446Game(g: GameProperties): GameProperties {
  return {
    ...g,
    variants: g.variants?.map((v) => (v.params.unit === "middleCar" ? { ...v, power: 0 } : v.params.unit === "train" ? { ...v, power: 2 * R446.power } : v)),
  };
}
