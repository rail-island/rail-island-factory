// Renfe's class 120 / 121 (CAF / Alstom 2004 - 2010; proc-vehicle-renfe-s120) on the series kit's cars
// (shinkansen.ts): the nose of esS120Nose.ts, the roofs, sides and running gear of esS120Car.ts, the
// paint and the formation here. Four-car dual-gauge, dual-voltage EMUs (MCT-MIT-MIP-MCP, every car
// motored, BRAVA gauge-changing bogies), 250 km/h on standard gauge: the class 120 in Renfe's Alvia
// scheme, the class 121 in Media Distancia's (Avant). Matched to the photographs in assets/renfe-s120/
// (SOURCES.md) and the published figures (es.wikipedia "Serie 120 de Renfe": 106.96 m over four cars,
// 2.92 m wide, 4.23 m high, 225 t, 4,000 kW, 250 km/h). See docs/models/spain-trains.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BAND, BODY, drawS120Nose, JOIN, type NoseLook, SKIRT_W, STRIPES } from "./esS120Nose.ts";
import { BOGIE, DOOR_W, DOOR_Y, drawBogie, s120Fittings, tip } from "./esS120Car.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/** The two liveries' noses: the Alvia's stripes end at the coupler's cover, the class 121's run on over it; the set's number behind the groove. */
const ALVIA: NoseLook = { top: "purple", over: false, set: "61", setY: 1.052, setH: 0.1, nameY: 1.14, word: "Alvia" };
const AVANT: NoseLook = { top: "orange", over: true, set: "20", setY: 0.96, setH: 0.066, nameY: 1.22, word: "" };

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });
/** Renfe's purple and the class 121's orange as the photographs show them. */
const PURPLE = "#86235f";
const AVANT_PURPLE = "#8c2069";
const ORANGE = "#dc5a30";

/** The distant model's shoulder and crown: its body reaches up to the grey roof's edge, its roof is the grey one. */
const FAR = { S: 3.55, C: 4.06 } as const;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const face = (look: NoseLook): SeriesCabFace => ({
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.9, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.84, y: [2.2, 3.1] },
  fittings: (m, n) => drawS120Nose(m, (d) => n.s.e * (n.s.xTip - d), look),
  // the distant model's nose: the round cover, the black face, the grey hood over it
  lodBands: [[0, 0.62, "skirtG"], [0.62, 1.78, "white"], [1.78, 3.1, "cabMask"], [3.1, 9, "hoodG"]],
  lod: {
    profile: [[B, 0.45], [0.62, 0.08], [1.1, 0.02], [1.78, 0.36], [2.2, 0.75], [3.1, 1.72], [3.75, 2.4], [FAR.C, JOIN]],
    corner: [[B, 0.8], [FAR.C, 0.9]], cornerDepth: [[B, 1.4], [1.1, 1.4], [1.78, 1.2], [2.2, 1.1], [3.1, 1.0], [3.75, 0.7], [FAR.C, 0.02]],
    rows: [B, 0.62, 1.1, 1.78, 2.2, 3.1, 3.75, FAR.C],
  },
});

function s120Livery(title: string, number: string, avant: boolean): ShinkansenLivery {
  const { lower, upper } = STRIPES;
  const stripes: Array<readonly [number, number, string]> = [[0, lower[0], "white"], [lower[0], lower[1], "purple"], [lower[1], upper[0], "white"], [upper[0], upper[1], avant ? "orange" : "purple"], [upper[1], BAND[0], "white"], [BAND[0], BAND[1], "black"], [BAND[1], 9, "white"]];
  return {
    title, number,
    palette: {
      white: c("#edeeec", 0.32), black: c("#17191c", 0.22), purple: c(avant ? AVANT_PURPLE : PURPLE, 0.35), orange: c(ORANGE, 0.35), logo: c(avant ? AVANT_PURPLE : PURPLE, 0.4), word: c("#6a6e72", 0.5), lettering: c(avant ? "#c9aebd" : "#2a1a24", 0.5), number: c("#201a1e", 0.5),
      hoodG: c("#7e8286", 0.36), roofG: c("#8b9195", 0.5), roofSeam: c("#5c6165", 0.6), roofFrame: c("#70767a", 0.5), roofPanel: c("#74889a", 0.3), grille: c("#2f3336", 0.6), louvre: c("#7d8387", 0.5), gear: c("#33373a", 0.6), post: c("#7a3b2c", 0.5),
      // the lower mask round the headlights: black on the class 120, grey on the 121
      panel: c(avant ? "#6b7074" : "#35383b", 0.35), cabMask: c("#121417", 0.22), cabGlass: pane("#222b31"), glass: pane("#28323a", 0.1), lampPane: c("#3d464d", 0.12),
      lampLens: c("#59646c", 0.14), lampCore: c("#93a1ab", 0.15), lampHead: { color: "#f6f7f4", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#8e1f1c", roughness: 0.2, lamp: { role: "tail" } },
      gap: c("#1d2023", 0.6), seam: c("#7f8386", 0.6), bandLine: c("#5a5f63", 0.4), paneEdge: c("#2d3236", 0.4), coverSeam: c("#45494c", 0.6), lever: c("#a52a24", 0.4), slot: c("#1c1f22", 0.6), under: c("#24272a", 0.85), ploughG: c("#777c7f", 0.6),
      skirtG: c("#474b4d", 0.65), skirtDark: c("#303335", 0.75), skirtLine: c("#5f6466", 0.6), joint: c("#1b1c1e", 0.8),
      bogieFrame: c("#45494c", 0.7), axleBox: c("#3a3e41", 0.7), rubberSpring: c("#1f2123", 0.9), damper: c("#565c61", 0.55), brakeDisc: c("#5f5b55", 0.6), tread: c("#4a4540", 0.5), hose: c("#2c2a26", 0.7), boxPale: c("#a3a7a4", 0.5),
    },
    bands: stripes,
    // the black band runs on over the door; the class 121's white door breaks the stripes
    doors: avant ? [[0, BAND[0], "white"], [BAND[0], BAND[1], "black"], [BAND[1], 9, "white"]] : stripes,
    roof: "white", skirt: "skirtG",
  };
}

/** Windows 1.46 m long at 1.86 m, the short ones half a metre. */
const win = (d0: number, w = 1.46): readonly [number, number] => [+d0.toFixed(3), +(d0 + w).toFixed(3)];
const door = (d: number): readonly [number, number, number] => [+(d - DOOR_W / 2).toFixed(3), +(d + DOOR_W / 2).toFixed(3), 1];

/** The end car (measured d behind the tip): four windows and a short one behind the crew's door, the door behind the middle, a short window, four windows, a short one. */
const END_DOOR = tip(14.73);
const END_LAYOUT: SeriesLayout = {
  doors: [door(END_DOOR)],
  windows: [
    win(tip(4.35)), win(tip(6.21)), win(tip(8.07)), win(tip(9.93)), win(tip(11.75), 0.5),
    win(tip(16.7), 0.5), win(tip(17.62)), win(tip(19.48)), win(tip(21.34)), win(tip(23.2)), win(tip(25.05), 0.5),
  ],
};
/** An intermediate car, d behind the body's front end: a short window and four windows either side, the door just behind the middle. */
const MID_DOOR = 13.14;
const MID_LAYOUT: SeriesLayout = {
  doors: [door(MID_DOOR)],
  windows: [
    win(1.315, 0.5), win(2.215), win(4.075), win(5.935), win(7.795), win(9.665, 0.5),
    win(15.465, 0.5), win(16.365), win(18.225), win(20.085), win(21.945), win(23.815, 0.5),
  ],
};
/** Half the skirt's opening round a bogie, the series kit's rule. */
const REACH = BOGIE.half + BOGIE.r + 0.25;

const fittings = (word: string): NonNullable<ShinkansenSeries["fittings"]> => (m, _b, X, car) => s120Fittings(m, X, car, REACH, car.end ? END_DOOR : MID_DOOR, word);

export const S120: ShinkansenSeries = {
  // the four cars' 106.96 m over the couplers
  endLength: 27.35, midLength: 26.13, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { ...SKIRT_W, roofPower: BODY.roofPower },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: face(ALVIA),
  windows: [[2.045, 2.685]], windowW: 1.46, pitch: 1.86, windowCornerR: 0.09, windowFrameMat: "paneEdge",
  // the plug door's leaf with the narrow window in the band
  door: [DOOR_Y[0], DOOR_Y[1], 2.08, 2.66], doorW: DOOR_W, doorGlassW: 0.36, doorGlassR: 0.06,
  layout: { end: END_LAYOUT, middle: MID_LAYOUT },
  numberAt: [9.3, 1.062, 0.075],
  endBogies: [tip(5.25), tip(23.75)], midBogies: [3.315, 22.315], bogieCentres: 18.5, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half,
  drawBogie,
  // a single-arm pantograph in the well over each end car's inner end, the leading one raised
  endPantograph: true, trailingLowered: true, pantographAt: tip(22.3), pantographCover: { len: 3.0, hw: 0.82, top: [2.8, 0.74], h: 0.06, mat: "roofG" },
  // the dark bellows fill the joint between the two black fairings
  jointShroudProfile: [[-1.38, 0.5], [1.38, 0.5], [1.44, 1.0], [1.37, 3.25], [1.2, 3.58], [0.85, 3.85], [-0.85, 3.85], [-1.2, 3.58], [-1.37, 3.25], [-1.44, 1.0]],
  fittings: fittings("Alvia"),
  cars: [4],
  liveries: { alvia: s120Livery("Alvia", "120 061", false), mediaDistancia: s120Livery("Media Distancia", "121 020", true) },
  // 225 t empty over four cars, every car motored: 4,000 kW
  weight: { end: 57, middle: 55 }, power: 1000, maxspeed: 250,
};
/** The class 121 of the Avant services: the same train, its nose and names painted their own way. */
const S121: ShinkansenSeries = { ...S120, cabFace: face(AVANT), fittings: fittings("Avant") };
const seriesOf = (v?: ParamValues): ShinkansenSeries => (v?.["livery"] === "mediaDistancia" ? S121 : S120);

const S120_PARAMS = seriesParams(S120);
export function renfeS120(v?: ParamValues): MeshBuilder { return buildSeries(seriesOf(v), S120_PARAMS, v); }
export function renfeS120Lod(v?: ParamValues): MeshBuilder { 
  const s = seriesOf(v), l = s.liveries;
  return buildSeriesLod({ ...s, S: FAR.S, C: FAR.C, liveries: { alvia: { ...l["alvia"]!, roof: "roofG" }, mediaDistancia: { ...l["mediaDistancia"]!, roof: "roofG" } } }, S120_PARAMS, v);
}
