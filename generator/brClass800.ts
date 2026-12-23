// The Class 800 IET (Hitachi AT300, GWR and LNER Azuma) on the series kit's cars (shinkansen.ts): the
// nose of brClass800Nose.ts, the doors, underframe, roof and bogies of brClass800Car.ts, the paint and the
// formation here. Matched to the photographs in assets/br-class-800/ (SOURCES.md). Registered in
// ukUnits.ts. See docs/models/uk-trains.md.
//
// Heights over the rail, d behind the tip (the coupler cover's front, 1.0 m up). The driving cars are
// 25.85 m over the couplers, the intermediate cars 26.0 m, 2.7 m wide (Hitachi Review 63 (2014) via
// en.wikipedia); the section, the doors and the driving car's windows are measured with cameras fitted to
// the photographs, the intermediate car's windows on the side drawing (photo-gwr-class-800-0.jpg).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, type C800Paint, CROWN_RISE, drawC800Nose, JOIN } from "./brClass800Nose.ts";
import { BOGIE, carFittings, DOOR_Y, drawBogie, END_DOORS, END_WINDOWS, MID_BODY, MID_DOORS, MID_WINDOWS, tip, WINDOW_Y } from "./brClass800Car.ts";

const END_LENGTH = 25.85;
const { W, Y, S, C, lean, A, B } = BODY;
/** The Azuma alone paints a red sweep. */
const paintOf = (m: MeshBuilder): C800Paint => (m.materials()["red"] !== undefined ? "azuma" : "gwr");

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
const FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.68, y: [2.16, 3.06] },
  fittings: (m, n) => drawC800Nose(m, (d) => n.s.e * (n.s.xTip - d), paintOf(m)),
  // the distant model's nose: the blunt cover, the one rising line, yellow to the screen's foot
  lodBands: [[0, 2.02, "noseYellow"], [2.02, 9, "body"]],
  lod: {
    profile: [[0.45, 0.6], [1.0, 0], [1.5, 0.36], [2.02, 1.03], [2.95, 2.24], [3.4, 2.97], [C, JOIN]],
    corner: [[0.45, 0.8], [C, 0.9]], cornerDepth: [[0.45, 1.9], [1.0, 2.6], [1.5, 2.5], [2.02, 1.9], [2.95, 0.95], [3.4, 0.3], [C, 0.02]],
    rows: [0.45, 1.0, 1.5, 2.02, 2.95, 3.4, C],
  },
};

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.35, roughness: 0.08, glass: true });
/** The paints the nose and the fittings name, by livery. */
const palette = (body: string, extra: Record<string, MaterialSpec>): Record<string, MaterialSpec> => ({
  body: c(body, 0.3), noseYellow: c("#f2b62c", 0.4), cabMask: c("#23272a", 0.3), screenLine: c("#0e1012", 0.5), roofLampBox: c("#3a4248", 0.2),
  cabGlass: pane("#2c363d"), cabPane: pane("#27313a"), lampPane: c("#2a333a", 0.12), lampBowl: c("#aeb8c0", 0.15),
  lampHead: { color: "#f3f6fb", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#c23a48", roughness: 0.2, lamp: { role: "tail" } },
  seam: c("#17191a", 0.6), slot: c("#1b1e21", 0.6), rubber: c("#131517", 0.5), orange: c("#dd7a4a", 0.4), steel: c("#c3c8cb", 0.35), bolt: c("#8d9397", 0.5), handle: c("#cf9a3a", 0.5), yellowLabel: c("#e5d21f", 0.5),
  valance: c("#6f767b", 0.55), under: c("#24272a", 0.85), skirtG: c("#50565b", 0.6), beigeBox: c("#8a7d66", 0.6), boxGrey: c("#5d646a", 0.6), bracket: c("#dfe2e3", 0.45),
  roofCover: c("#a6acb0", 0.4), louvre: c("#24272a", 0.7), wellFloor: c("#8b9195", 0.6),
  bogieFrame: c("#3b3d3e", 0.7), axleBox: c("#484a4a", 0.65), coilSpring: c("#6a6c6b", 0.5), rubberSpring: c("#17181a", 0.9), damper: c("#5f6973", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#3f3e3b", 0.5),
  ...extra,
});

/** GWR (800 011, the Steventon photograph): dark green all over, the orange cantrail line, silver door frames and handrails. */
const GWR: ShinkansenLivery = {
  title: "GWR green", number: "800 011",
  palette: palette("#16382e", {
    winShape: c("#2b423e", 0.2), seamDark: c("#0a1512", 0.5), doorFrame: c("#c9ced0", 0.35), roofG: c("#a9aeb1", 0.45), lettering: c("#c5ccc8", 0.4), logo: c("#d8dcd6", 0.4),
  }),
  bands: [[0, 9, "body"]], roof: "roofG", skirt: "skirtG",
  // the leaves fold with the side at the belly
  doors: [[0, Y, "body"], [Y, 9, "body"]],
};

/** LNER Azuma (800 108, the Edinburgh photograph): white, the red sweep from the lamp over the cab window into the window band, the grey line arching under it, the red cover, the dark cap. */
const AZUMA: ShinkansenLivery = {
  title: "LNER Azuma", number: "800 108",
  palette: palette("#eceded", {
    red: c("#c4152b", 0.35), winBand: c("#7e1626", 0.4), bandLine: c("#5a0f1c", 0.4), grey: c("#969da1", 0.4), sideBlack: c("#14171a", 0.2), capDark: c("#33393e", 0.3), hairline: c("#8f959a", 0.5),
    doorFrame: c("#dfe2e3", 0.35), doorDark: c("#3c4145", 0.4), roofG: c("#6b7074", 0.5), lettering: c("#3a3c40"), logo: c("#f1f1ee", 0.4), nameDark: c("#4a2430", 0.4),
  }),
  bands: [[0, 9, "body"]], roof: "roofG", skirt: "skirtG",
  doors: [[0, Y, "doorDark"], [Y, 9, "doorDark"]],
};

export const C800: ShinkansenSeries = {
  endLength: END_LENGTH, midLength: 26.0, W, Y, S, C, lean, B, A, arc: BODY.arc, tiltSection: { wa: BODY.wa, wl: BODY.wl, roofPower: BODY.roofPower, foldLower: true },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: FACE, endCrown: CROWN_RISE, endCrownStep: 0.3,
  windows: [WINDOW_Y], windowW: 1.44, pitch: 1.98, windowCornerR: 0.09,
  door: [DOOR_Y[0], DOOR_Y[1], 2.02, 2.84], doorW: 0.82, doorGlassW: 0.42, doorGlassR: 0.07,
  // the crew's door is drawn with the fittings (brClass800Car.ts)
  layout: { end: { doors: END_DOORS, windows: END_WINDOWS }, middle: { doors: MID_DOORS, windows: MID_WINDOWS } },
  // the leading bogie 4.3 m behind the tip, the rear one 4.55 m from the coupling plane (Hornsey): 17 m centres
  endBogies: [tip(4.3), tip(21.3)], midBogies: [MID_BODY / 2 - 8.5, MID_BODY / 2 + 8.5],
  bogieCentres: 17.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, drawBogie,
  // the pantograph on each driving car's inner end, 3.55 m from its coupling plane (the Taunton photograph);
  // the leading one raised (the Steventon photograph), the rear one folded
  endPantograph: true, trailingLowered: true, pantographD: END_LENGTH - 3.55,
  // the number behind the crew's door, low on the side
  numberAt: [-9.25, 1.44, 0.09],
  fittings: (m, _b, X, car) => carFittings(m, X, car, paintOf(m)),
  cars: [5, 8],
  liveries: { gwr: GWR, azuma: AZUMA },
  weight: { end: 50, middle: 45 }, power: 700, maxspeed: 200,
};
