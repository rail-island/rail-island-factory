// The AVE S-100 (Renfe class 100, GEC-Alsthom 1992, the TGV Atlantique's Spanish sister) on the series
// kit (shinkansen.ts): the nose of esS100Nose.ts on the surface of esS100Shape.ts, the power car's hood,
// louvres and sides and the trailers' doors, roofs and hoods of esS100Car.ts, the bogies it shares with
// the Eurostar e300 (eurostar373Bogie.ts), the paint and the formation here. A power car at each end,
// the low trailers between them on Jacobs bogies, the end ones on a bogie of their own beside the power
// car. Matched to the photographs in assets/renfe-s100/ (SOURCES.md). See docs/models/spain-trains.md.
//
// Published figures (Renfe, Wikipedia): 200.15 m over couplers, power cars 22.13 m and 2.814 m
// wide, end trailers 21.845 m, intermediate trailers 18.70 m and 2.904 m wide, power car 4.10 m
// high (the trailers 3.42 m), bogies 3.0 m wheelbase with 920 mm wheels, the power car's 14.0 m
// apart; 392.6 t empty, 8,800 kW under 25 kV (5,400 kW under 3 kV), 300 km/h, 329 seats in 8
// trailers (M-8R-M).
//
// The state each livery shows:
//   ave   the sets as refurbished and repainted in the 2000s, photographed 2011 - 2022: white, a grey and
//         a purple line over the graphite skirt, "renfe" and the AVE bird on the bonnet. Not the delivery
//         scheme of 1992 (photo-sevilla-santa-justa-station-1992-1), which had other stripes and names.
//   avlo  no S-100 ever ran as Avlo: the paint of the S-112 in photo-avlo-51001291620 laid on this train.
//
// Heights over the rail; d behind the nose's tip (the coupler cover's front, 1.0 m up).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { BODY, JOIN } from "./esS100Shape.ts";
import { BANDS, drawS100Nose } from "./esS100Nose.ts";
import { type Beside, CREW, crewLeaf, CROWN, DOOR, DOOR_Y, END_DOORS, END_WINDOWS, PANTOGRAPH, powerFittings, s100Body, SEAT, TRAILER, TRAILER_BANDS, trailerFittings, turned, wellPantograph, WINDOW_Y, WINDOWS } from "./esS100Car.ts";
import { BOGIE, drawBogie, drawJacobsBogie, REACH } from "./eurostar373Bogie.ts";

const { W, Y, S, A, B } = BODY;

/**
 * The nose stands where the kit puts a cab face: the face itself is left open (a flat plane at the
 * join, all of it a hole) and draws the nose as its fitting. The distant model keeps a face of its own.
 */
export const S100_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, first: JOIN + 1.25, reach: 0.07, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[B, JOIN], [CROWN, JOIN]], corner: [[B, 0.5], [CROWN, 0.5]], rows: [B, CROWN],
  bands: () => [[0, 9, NOSE_HOLE]],
  panes: [], lodGlass: { hw: 0.95, y: [2.74, 3.18] },
  fittings: (m, n) => drawS100Nose(m, (d) => n.s.e * (n.s.xTip - d)),
  // the distant model's nose: the upright cover, the lamps' face, the bonnet, the grey canopy
  lodBands: [[0, 0.72, "skirtE"], [0.72, 0.85, "purple"], [0.85, 2.6, "faceBase"], [2.6, 9, "canopy"]],
  lod: {
    profile: [[B, 0.24], [0.72, 0.06], [0.85, 0.01], [1.1, 0], [1.49, 0.26], [1.83, 0.79], [2.6, 2.45], [3.18, 3.14], [3.7, 4.28], [CROWN, JOIN]],
    corner: [[B, 1.0], [CROWN, 0.9]], cornerDepth: [[B, 2.2], [1.49, 2.1], [1.83, 1.8], [2.6, 1.0], [3.18, 0.75], [3.7, 0.5], [CROWN, 0.02]],
    rows: [B, 0.72, 0.85, 1.1, 1.49, 1.83, 2.6, 3.18, 3.7, CROWN],
  },
};

const pane = (color: string, roughness = 0.08): MaterialSpec => ({ color, metallic: 0.35, roughness, glass: true });

interface S100Paint { base: string; skirt: string; plough: string; roof: string; canopy: string; hood: string; rib: string; purple: string; grey: string; panel: string; brand: string; logo: string; extra: Record<string, string> }

function s100Livery(title: string, number: string, p: S100Paint, doors?: Array<[number, number, string]>): ShinkansenLivery {
  const bands = (b: { grey: readonly [number, number]; purple: readonly [number, number] }): Array<[number, number, string]> => [
    [0, b.purple[0], "skirtE"], [b.purple[0], b.purple[1], "purple"], ...(b.grey[0] > b.purple[1] ? [[b.purple[1], b.grey[0], "faceBase"] as [number, number, string]] : []), [b.grey[0], b.grey[1], "greyLine"], [b.grey[1], 9, "faceBase"],
  ];
  return {
    title, number,
    palette: {
      faceBase: c(p.base, 0.32), skirtE: c(p.skirt, 0.65), skirtSeam: c("#17191c", 0.7), ploughG: c(p.plough, 0.55), roofE: c(p.roof, 0.5), canopy: c(p.canopy, 0.3), hood: c(p.hood, 0.45), hoodRib: c(p.rib, 0.5),
      purple: c(p.purple, 0.4), greyLine: c(p.grey, 0.45), panelGrey: c(p.panel, 0.4), noseBrand: c(p.brand, 0.4), noseLogo: c(p.logo, 0.45), birdBlue: c("#3d8fc6", 0.4), birdGold: c("#d9b23c", 0.4),
      cabGlass: pane("#222c33"), glass: pane("#1b242c", 0.1), frame: c("#aeb4b9", 0.35), roofLens: c("#9c8a6c", 0.2),
      lampBowl: c("#22262b", 0.2), lampRing: c("#c4c9cd", 0.25), lampHead: { color: "#f8f4e6", roughness: 0.12, lamp: { role: "head" } }, lampRed: { color: "#64211f", roughness: 0.2, lamp: { role: "tail" } },
      seam: c("#6a6e74", 0.6), slot: c("#121417", 0.75), rubber: c("#16191d", 0.6), under: c("#26282b", 0.85), jointDark: c("#2b2e32", 0.8), handrail: c("#b9bec3", 0.4), dome: c("#c5c9cb", 0.45),
      louvre: c("#15171a", 0.8), blade: c("#34383d", 0.6), wellDark: c("#33373b", 0.75), cableBox: c("#5a5f64", 0.6), display: c("#7b5a2c", 0.4), lettering: c("#3a3d42", 0.5),
      bracket: c("#4a4e53", 0.6), bogieFrame: c("#33353a", 0.75), axleBox: c("#42454a", 0.7), springCore: c("#141518", 0.85), spring: c("#3a3c40", 0.6), damper: c("#26282c", 0.5), brakeDisc: c("#6a655c", 0.6), tread: c("#3f3e3b", 0.5),
      ...Object.fromEntries(Object.entries(p.extra).map(([k, v]) => [k, c(v, 0.4)])),
    },
    bands: bands(TRAILER_BANDS), endBands: bands(BANDS), roof: "roofE", skirt: "skirtE",
    ...(doors ? { doors } : {}),
  };
}

/** Renfe's AVE scheme of the refurbished sets. */
const AVE: S100Paint = {
  base: "#eeefee", skirt: "#3a3d41", plough: "#5f646a", roof: "#7a8087", canopy: "#545c65", hood: "#6a7179", rib: "#868d94", purple: "#6e2455", grey: "#8a8f95", panel: "#e2e4e5", brand: "#6e2455", logo: "#7d848c", extra: {},
};
/** The Avlo paint of the S-112 (photo-avlo-51001291620): magenta, the light blue-grey roof and canopy, orange doors, the orange and turquoise swashes. */
const AVLO: S100Paint = {
  base: "#9b2789", skirt: "#4b1a46", plough: "#5a4a5e", roof: "#a9b7ca", canopy: "#a9b7ca", hood: "#a9b7ca", rib: "#c3cedb", purple: "#5f1c56", grey: "#7d1f6f", panel: "#93247f", brand: "#f6f4f6", logo: "#6fc9e8",
  extra: { orange: "#f08236", teal: "#4fc3cf", markWhite: "#f6f4f6", skyBlue: "#6fc9e8" },
};

type Fittings = NonNullable<ShinkansenSeries["fittings"]>;
/** A power car's fittings, or a trailer's by the ends that stand beside a power car. */
const fittings = (beside: Beside): Fittings => (m, _b, X, car) => {
  if (car.end) powerFittings(m, X, car, REACH);
  else trailerFittings(m, X, car, beside, REACH);
};
const NONE: SeriesLayout = { doors: [], windows: [] };
const span3 = (p: Pt, slide: 1 | -1): [number, number, 1 | -1] => [p[0], p[1], slide];
const TURNED_DOORS = turned(END_DOORS);
/** The trailer beside a power car: a door either side of its bogie, five windows; the rear one turned end for end. */
const BESIDE: SeriesLayout = { doors: [span3(END_DOORS[0]!, 1), span3(END_DOORS[1]!, -1)], windows: END_WINDOWS };
const BESIDE_REAR: SeriesLayout = { doors: [span3(TURNED_DOORS[0]!, 1), span3(TURNED_DOORS[1]!, -1)], windows: turned(END_WINDOWS) };

export const S100: ShinkansenSeries = {
  endLength: 22.15, midLength: 18.7, W, Y, S, C: CROWN, lean: BODY.GUTTER / W, B, A,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: S100_FACE,
  // the trailers, lower than the power cars; both bodies' real sections
  trailerSection: { S: TRAILER.S, C: TRAILER.C }, reshape: s100Body,
  windows: [[WINDOW_Y[0], WINDOW_Y[1]]], windowW: 1.52, pitch: 2.0, windowCornerR: 0.1,
  door: [DOOR_Y[0], DOOR_Y[1], 1.89, 2.55], doorW: DOOR[1] - DOOR[0], doorGlassW: 0.24, doorGlassR: 0.1,
  layout: { end: NONE, middle: { doors: [span3(DOOR, 1)], windows: WINDOWS } },
  // the power car has no passenger windows; its plain crew door is a leaf of its own up to the gutter
  endSides: { windows: [], doors: [[CREW.d[0], CREW.d[1]]] }, endCrewDoor: [CREW.y[0], 2.6], drawDoor: crewLeaf,
  bogieCentres: 14.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, minCars: 3, drawBogie, drawJacobsBogie,
  // the power cars are locomotives: bogies 14 m apart, 5.1 m and 19.1 m behind the tip; the single-arm
  // pantograph over the rear bogie raised on both, standing in the hood's open well
  endBogies: [5.1 - JOIN, 19.1 - JOIN],
  endPantograph: true, pantographAt: PANTOGRAPH, pantographSeat: SEAT, drawPantograph: (m, x, _roofY, raised) => wellPantograph(m, x, raised),
  // the trailers articulated on Jacobs bogies, the end ones on their own bogie 3 m inside the end beside the power car
  jacobsTrailers: 3.0,
  jointShroudProfile: [[-1.32, 1.1], [1.32, 1.1], [1.29, 2.95], [1.12, 3.28], [0.7, 3.42], [-0.7, 3.42], [-1.12, 3.28], [-1.29, 2.95]],
  numberAt: [4.5, 1.392, 0.085],
  fittings: fittings("none"),
  middleCarAt: (n, k) => {
    if (n === 3) return { layout: { end: NONE, middle: BESIDE }, fittings: fittings("both") };
    if (k === 1) return { layout: { end: NONE, middle: BESIDE }, fittings: fittings("front") };
    if (k === n - 2) return { layout: { end: NONE, middle: BESIDE_REAR }, fittings: fittings("rear") };
    return undefined;
  },
  liveries: {
    ave: s100Livery("AVE", "100 001", AVE),
    avlo: s100Livery("Avlo", "100 017", AVLO, [[0, 9, "orange"]]),
  },
  // 392.6 t empty: two 68 t power cars and eight 32 t trailers; 8,800 kW spread over the ten vehicles
  weight: { end: 68, middle: 32 }, power: 880, maxspeed: 300,
};

const P = seriesParams(S100);
export function renfeS100(v?: ParamValues): MeshBuilder { return buildSeries(S100, P, v); }
export function renfeS100Lod(v?: ParamValues): MeshBuilder { return buildSeriesLod(S100, P, v); }
export const S100_PARAMS = P;
