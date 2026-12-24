// The Eurostar e300 (Class 373, the TGV TMST) on the series kit (shinkansen.ts): the nose of
// eurostar373Nose.ts on the surface of eurostar373Shape.ts, the grilles, roofs, skirts and trailers of
// eurostar373Car.ts, the bogies of eurostar373Bogie.ts, the paint and the formation here. A power car at
// each end, the low articulated trailers between them on Jacobs bogies, the first and last on a motor
// bogie of their own beside the power car. Matched to the photographs in assets/eurostar-373/
// (SOURCES.md). See docs/models/uk-trains.md.
//
// Heights over the rail; d behind the nose's tip (the coupler hatch's front, 1.0 m up).

import type { MaterialSpec } from "./meshBuilder.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, CROWN, JOIN } from "./eurostar373Shape.ts";
import { drawE300Nose, isBlue, LINE_BLUE, LOW_YELLOW } from "./eurostar373Nose.ts";
import { CREW_DOOR, DOOR, END_DOOR, END_WINDOWS, type GrilleEnd, LINE_TRAILER, PANTOGRAPH, powerFittings, SEAT, TRAILER, TRAILER_SECTION, trailerFittings, WINDOW_Y, WINDOWS } from "./eurostar373Car.ts";
import { BOGIE, drawBogie, drawJacobsBogie } from "./eurostar373Bogie.ts";

const { W, Y, S, C, lean, A, B } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const E300_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.6, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [C, JOIN]], corner: [[B, 0.5], [C, 0.5]], rows: [B, C],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.56, y: [2.55, 3.35] },
  fittings: (m, n) => drawE300Nose(m, (d) => n.s.e * (n.s.xTip - d), isBlue(m) ? "3211" : "3104"),
  // the distant model's nose: the blunt hatch, the lamps' face, the bonnet, the dark cap
  lodBands: [[0, 1.54, "faceBase"], [1.54, 1.9, "noseBand"], [1.9, 2.4, "noseYellow"], [2.4, 9, "canopy"]],
  lod: {
    profile: [[B, 0.15], [1.05, 0], [1.54, 0.5], [1.9, 1.0], [2.4, 1.82], [3.35, 3.15], [3.7, 4.0], [C, JOIN]],
    corner: [[B, 0.7], [C, 0.9]], cornerDepth: [[B, 1.4], [1.54, 1.6], [2.4, 1.6], [3.35, 1.0], [3.7, 0.6], [C, 0.02]],
    rows: [B, 1.05, 1.54, 1.9, 2.4, 3.35, 3.7, C],
  },
};

interface E300Paint {
  base: string; skirt: string; plough: string; roof: string; roofGrey: string; canopy: string; yellow: string; grille: string; grilleRib: string; noseGrille: string;
  lampBowl: string; noseBand: string; bracket: string;
  /** The power car's and the trailers' side bands, bottom first. */
  power: Array<[number, number, string]>;
  trailer: Array<[number, number, string]>;
  extra: Record<string, string>;
}
const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

function e300Livery(title: string, number: string, p: E300Paint, doors?: Array<[number, number, string]>): ShinkansenLivery {
  return {
    title, number,
    palette: {
      faceBase: c(p.base, 0.35), skirtE: c(p.skirt, 0.65), skirtSeam: c("#15181d", 0.7), plough: c(p.plough, 0.4), roofE: c(p.roof, 0.5), roofGrey: c(p.roofGrey, 0.6), roofRib: c("#6b7076", 0.65),
      canopy: c(p.canopy, 0.22), noseYellow: c(p.yellow, 0.35), red: c("#c8453a", 0.45), noseBand: c(p.noseBand, 0.35),
      cabGlass: pane("#222d34"), cabPane: pane("#10151a"), glass: pane("#1b232b", 0.1),
      lampBowl: c(p.lampBowl, 0.12), lampRing: c("#6d747b", 0.3), lampHead: { color: "#f6f4ea", roughness: 0.12, lamp: { role: "head" } }, lampRed: c("#8c211d", 0.2),
      roofLamp: c("#8a939c", 0.15), lampRim: c("#11151b", 0.4),
      grille: c(p.grille, 0.65), grilleRib: c(p.grilleRib, 0.6), grilleFrame: c(p.extra.blue ?? "#c9ccce", 0.5), noseGrille: c(p.noseGrille, 0.45), hole: c("#0d0f12", 0.7),
      seam: c("#4a4e54", 0.6), rubber: c("#14171b", 0.6), intake: c("#1b1d20", 0.8), wiper: c("#0b0d0f", 0.5), bolt: c("#7d8288", 0.4), handrail: c("#17191d", 0.45), lettering: c("#23262c", 0.5),
      bracket: c(p.bracket, 0.5), bogieFrame: c("#33353a", 0.75), axleBox: c("#42454a", 0.7), springCore: c("#141518", 0.85), spring: c("#3a3c40", 0.6), damper: c("#26282c", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#3f3e3b", 0.5),
      ...Object.fromEntries(Object.entries(p.extra).map(([k, v]) => [k, c(v, 0.4)])),
    },
    bands: p.trailer, endBands: p.power, roof: "roofE", skirt: "skirtE",
    ...(doors ? { doors, endCarDoors: p.power } : {}),
  };
}

/** The scheme of 1994: a yellow face under the dark navy cap, white sides over a yellow foot and the navy skirt, a fine red line along the cantrail. */
const ORIGINAL: E300Paint = {
  base: "#eceded", skirt: "#262b38", plough: "#1d2740", roof: "#8592a8", roofGrey: "#8d9196", canopy: "#1f2536", yellow: "#f0ae14", grille: "#565350", grilleRib: "#76726d", noseGrille: "#e3a013",
  lampBowl: "#2a2d31", noseBand: "#f0ae14", bracket: "#e0a21c",
  power: [[0, LOW_YELLOW[0], "skirtE"], [LOW_YELLOW[0], LOW_YELLOW[1], "lowYellow"], [LOW_YELLOW[1], 3.25, "faceBase"], [3.25, 3.274, "red"], [3.274, 9, "roofE"]],
  trailer: [[0, LOW_YELLOW[0], "skirtE"], [LOW_YELLOW[0], LOW_YELLOW[1], "lowYellow"], [LOW_YELLOW[1], 2.9, "faceBase"], [2.9, 2.922, "red"], [2.922, 9, "roofE"]],
  extra: { lowYellow: "#d9a11f", navy: "#1f2740", wordmark: "#e39a2b" },
};

/** The refurbished sets' scheme of the 2011 brand: the grey nose and foot, blue over a yellow line that rises under the trailers' windows, a white stripe along the cantrail. */
const BLUE: E300Paint = {
  base: "#bcc2c9", skirt: "#8f959c", plough: "#aeb5bd", roof: "#3b4d86", roofGrey: "#66708a", canopy: "#18225c", yellow: "#f3e02a", grille: "#26356f", grilleRib: "#3a4a83", noseGrille: "#c9ced3",
  lampBowl: "#59616a", noseBand: "#bcc2c9", bracket: "#8b9198",
  power: [[0, 1.06, "skirtE"], [1.06, LINE_BLUE[0], "faceBase"], [LINE_BLUE[0], LINE_BLUE[1], "noseYellow"], [LINE_BLUE[1], 3.12, "blue"], [3.12, 3.25, "white"], [3.25, 3.274, "red"], [3.274, 9, "roofE"]],
  trailer: [[0, 1.06, "skirtE"], [1.06, 1.3, "faceBase"], [1.3, LINE_TRAILER[0], "white"], [LINE_TRAILER[0], LINE_TRAILER[1], "noseYellow"], [LINE_TRAILER[1], 2.8, "blue"], [2.8, 2.92, "white"], [2.92, 9, "roofE"]],
  extra: { blue: "#1c2a72", white: "#eef0f1" },
};

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** A power car's fittings, or a trailer's by the end that stands beside a power car. */
const fittings = (end: GrilleEnd): Fittings => (m, _b, X, car) => {
  if (car.end) powerFittings(m, X, car);
  else trailerFittings(m, X, car, end);
};
const END_LAYOUT: SeriesLayout = { doors: [[CREW_DOOR.d[0], CREW_DOOR.d[1], 1]], windows: [] };
const BESIDE: SeriesLayout = { doors: [[END_DOOR[0], END_DOOR[1], -1]], windows: END_WINDOWS };
const turned = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [TRAILER - q[1], TRAILER - q[0]]).reverse();
const BESIDE_REAR: SeriesLayout = { doors: [[TRAILER - END_DOOR[1], TRAILER - END_DOOR[0], 1]], windows: turned(END_WINDOWS) };

export const E300: ShinkansenSeries = {
  endLength: 22.15, midLength: 18.7, W, Y, S, C, lean, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: E300_FACE, endCrown: CROWN, endCrownStep: 0.5,
  // the trailers, lower than the power cars
  trailerSection: { S: TRAILER_SECTION.S, C: TRAILER_SECTION.C },
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 3.85, pitch: 4.27, windowCornerR: 0.1, door: [1.2, 2.86, 1.98, 2.62], doorW: 0.8, doorGlassW: 0.34, doorGlassR: 0.07,
  // a trailer: three wide windows, the door in line with them near one end
  layout: { end: END_LAYOUT, middle: { doors: [[DOOR[0], DOOR[1], 1]], windows: WINDOWS } },
  bogieCentres: 14.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, cars: [4, 6, 8], drawBogie, drawJacobsBogie,
  // the power cars are locomotives: bogies 14 m apart, the front one 5.1 m behind the tip, the rear one
  // 3 m from the inner end; the crew door between its handrails, the grilles behind it; their two
  // single-arm pantographs over the rear bogie, the trailing car's raised in a train
  endBogies: [5.1 - JOIN, 19.1 - JOIN],
  endSides: { windows: [], doors: [[CREW_DOOR.d[0], CREW_DOOR.d[1]]] }, endCrewDoor: CREW_DOOR.y,
  endPantograph: "trail", pantographAt: PANTOGRAPH, pantographSeat: SEAT,
  // the trailers articulated on Jacobs bogies, the end ones on their own motor bogie 3 m inside the end beside the power car
  jacobsTrailers: 3.0,
  // the dark bellows close the whole section, a little inside the sides
  jointShroudProfile: [[-1.3, 1.1], [1.3, 1.1], [1.26, 2.9], [1.02, 3.2], [0.55, 3.38], [-0.55, 3.38], [-1.02, 3.2], [-1.26, 2.9]],
  // the number low on every side, on the foot under the paint's line
  numberAt: [4.0, 1.15, 0.09],
  fittings: fittings("none"),
  middleCarAt: (n, k) => (k === 1 ? { layout: { end: END_LAYOUT, middle: BESIDE }, fittings: fittings("front") } : k === n - 2 ? { layout: { end: END_LAYOUT, middle: BESIDE_REAR }, fittings: fittings("rear") } : { fittings: fittings("none") }),
  liveries: {
    eurostar: e300Livery("Eurostar", "3104", ORIGINAL),
    eurostar2011: e300Livery("Eurostar 2011", "3211", BLUE, [[0, 9, "white"]]),
  },
  weight: { end: 68, middle: 44 }, power: 1500, maxspeed: 300,
};
