// The Skoda RegioPanter family of Czech Railways (CD) on the series kit (shinkansen.ts) with its own
// cab face (seriesCab.ts): the class 640 (three cars, Skoda 7Ev), the class 650 (two cars) and the
// class 660 InterPanter (Skoda 10Ev, the long-distance version: three cars 660.0, five cars 660.1).
// Aluminium cars on conventional bogies (Bo'2' each, no Jacobs bogies), 26.45 m end cars and 26.5 m
// intermediate cars over the Scharfenberg couplers, 2.82 m wide; a high floor over both bogies and the
// low floor (550 mm) between them, so every car shows the shorter, higher windows over its ends and the
// longer, lower ones in the middle. The Design Descent (Jiri Spanihel) face: the white cap whose wings
// frame a navy column holding the windscreen and the destination display, the light-blue panel with the
// CD logo and the number under it, the lamp plates in the wings, the black anti-climbers either side of
// the coupler and the yellow plough; the CD paint by Najbrt: blue sides between the white roof band and
// the navy skirt with its light-grey line, navy doors, the yellow first-class line. One single-arm
// pantograph, on one end car over its inner bogie. Matched to the photographs in assets/cd-640/,
// assets/cd-650/ and assets/cd-660/ (SOURCES.md). See docs/models/skoda-7ev.md.
// One design (`proc-vehicle-cd-640`): the class is its `variant`, each class a series of its own.
//
// Heights over the rail; d behind the face's tip on the face, in the end car's sweeps and in the
// comments, else d behind the body's front end (the face's join on an end car).

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { buildSeries, buildSeriesLod, seriesDesign, seriesParams, type SeriesLayout, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body: the cab cap reaches the crown 2.0 m behind the tip (the side-on photographs). */
const JOIN = 2.0;
/** The crown and the shoulder over the rail (4.26 m over the roof equipment). */
const C = 3.92;
const S = 3.5;
/** The coupling plane ahead of the face's tip (the Scharfenberg head). */
const REACH = 0.35;

/**
 * The face's centre line (photo-blansko-dsc00283.jpg side-on at 44.8 px/m, the Brno viaduct photograph at
 * about 17.7 px/m): the navy apron and the coupler recess almost upright under the white cap's foot (1.11 m),
 * the lamp plates and the blue panel leaning back gently, the windscreen 0.42 - 0.62 m behind the tip, the
 * navy hood over the display 0.81 m back at 3.5 m, then rounding over into the roof 2.0 m behind the tip.
 */
const PROFILE: Pt[] = [
  [0.42, 0.05], [0.7, 0.03], [1.11, 0], [1.35, 0.06], [1.61, 0.14], [2.05, 0.3], [2.31, 0.42], [2.65, 0.52],
  [3.02, 0.64], [3.51, 0.81], [3.68, 0.95], [3.8, 1.13], [3.88, 1.45], [C, JOIN],
];
/** Face heights (the head-on photo-660-103-cz-cd-zajeci-rakvice.jpg, 268 px/m from the white cap's foot to its top). */
const H = { capFoot: 1.11, panel: 1.35, mask: 2.05, glass: 2.08, glassTop: 3.28, display: [2.96, 3.16] as const, hood: 3.33, lamp: 3.47, cap: 3.71 };

const ROWS = [...new Set([...PROFILE.map(([y]) => y), 0.62, 1.08, H.panel, H.mask, H.glassTop, H.cap, 3.09])].sort((a, b) => a - b);

/** A rectangle [lat0, lat1] x [y0, y1]. */
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** The RegioPanter / InterPanter face (identical on all three classes). */
export const PANTER_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.45, reach: REACH, first: 7.2, roofFrom: 9, bulge: [[0.42, 0.06], [1.11, 0.1], [1.8, 0.15], [3.1, 0.15], [3.6, 0.1], [C, 0.05]], tolerance: 0.1, cols: [4, 2, 1, 1],
  profile: PROFILE,
  // the white wings wrap smoothly round into the sides, no hard edge at the corner: a large plan radius at the
  // windscreen and lamp heights (the face's silhouette head-on about 2.3 m wide at the lamps)
  corner: [[0.42, 0.4], [1.11, 0.5], [1.6, 0.7], [2.05, 0.8], [3.0, 0.8], [3.5, 0.72], [C, 0.5]],
  cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.05, Math.min(JOIN - d - 0.05, y < 1.2 ? 0.4 : 0.4))]),
  rows: ROWS,
  // the navy apron under the white cap; the cap white up to the roof
  bands: () => [[0, H.capFoot, "navy"], [H.capFoot, 9, "white"]],
  lodBands: [[0, H.capFoot, "navy"], [H.capFoot, 9, "white"]],
  lodGlass: { hw: 0.78, y: [H.glass, H.glassTop] },
  lodPaint: [{ lat: [-0.74, 0.74], y: [H.panel, H.mask], mat: "blueF" }, { lat: [-0.8, 0.8], y: [H.glassTop, 4.3], mat: "navy" }],
  wheelCut: { d: 1.05, y: 0.6 },
  fields: [
    // the coupler's recess between the anti-climbers
    { mat: "black", pts: box(-0.6, 0.6, 0.62, H.capFoot) },
  ],
  masks: [
    // the navy column between the white wings: from the panel's head over the windscreen and the hood to the roof,
    // narrowing to the cap over the top lamp
    { lat: [-0.84, 0.84], y: [H.mask, H.cap + 0.04], r: 0.06, mat: "navy" },
    { lat: [-0.52, 0.52], y: [H.cap - 0.1, 4.3], r: 0.05, mat: "navy" },
    // the light-blue panel under the windscreen with the CD logo and the number
    { lat: [-0.72, 0.72], y: [H.panel, H.mask + 0.02], r: 0.02, mat: "blueF" },
  ],
  // the windscreen filling the navy column from just over the blue panel to just under the top lamp's housing
  // (640 005 at Innotrans, 660 103 head-on: 2.08 - 3.28 m, its upper corners rounded; its black foot drawn as
  // glass), the destination display behind its upper part
  panes: [{ lat: [-0.8, 0.8], y: [H.glass, H.glassTop], r: 0.2 }, { lat: [-0.6, 0.6], y: [H.display[0], H.display[1]], r: 0.02, mat: "display" }],
  // the red tail markers under the lamp plates
  lamps: [[0.94, 1.22, 0.035, "lampRed"], [-0.94, 1.22, 0.035, "lampRed"]],
  pods: [
    // the black anti-climbers either side of the coupler
    ...[1, -1].map((sd) => ({ lat: sd * 1.0, y: 0.9, w: 0.46, h: 0.4, r: 0.03, proud: 0.12, depth: 0.05, mat: "black", level: true })),
    // the white lamp plates in the wings (grey-edged), the LED head lamp over the round lamp
    ...[1, -1].flatMap((sd) => [
      { lat: sd * 0.905, y: 1.85, w: 0.42, h: 0.34, r: 0.03, proud: 0.015, depth: 0.03, mat: "plate", lamps: [[0, 0.09, "lampHead"]] as const },
      { lat: sd * 0.905, y: 1.49, w: 0.42, h: 0.34, r: 0.03, proud: 0.015, depth: 0.03, mat: "plate", lamps: [[0, 0.075, "lampHead"]] as const },
    ]),
    // the top lamp's black box in the hood
    { lat: 0, y: H.lamp, w: 0.34, h: 0.28, r: 0.03, proud: 0.02, depth: 0.03, mat: "black", lamps: [[0, 0.08, "lampHead"]] as const },
  ],
  texts: [{ text: "CD", lat: 0, y: 1.79, h: 0.16, mat: "white" }],
  number: { lat: -0.42, y: 1.47, h: 0.12, mat: "white" },
  wipers: [[[0.08, 2.27], [-0.28, 2.82]]],
};

/** The cab side and the face's wings (endSweeps, d behind the tip). */
const CAB_SWEEPS: NonNullable<ShinkansenLivery["endSweeps"]> = [
  // the white wings wrap back onto the cab side to an edge leaning back with the face (Blansko photograph)
  { mat: "white", front: [[1.08, -9], [3.09, -9]], back: [[1.08, 0.4], [3.09, 1.05]], face: true },
  // the thin light line rising across the cab side's blue to the cab window
  { mat: "blueF", front: [[1.26, 0.4], [2.05, 1.26]], back: [[1.26, 0.47], [2.05, 1.33]], top: 2.05, face: true },
  // the cab side window: the front edge raked with the face, the rear edge upright at the cab module's seam
  { mat: "cabGlass", front: [[2.21, 0.7], [3.07, 1.05]], back: [[2.21, 0.74], [2.75, 2.1], [3.07, 2.1]], top: 3.07, face: true },
];

/** A thin field over the windows, between two d behind the body's front (a first-class line). */
const line = (d0: number, d1: number, mat: string): { mat: string; pts: Pt[] } => ({ mat, pts: [[d0, 2.95], [d1, 2.95], [d1, 3.085], [d0, 3.085]] });

/** The CD paint by Najbrt (2013 on): white roof band, blue sides, navy, light grey and navy under the windows, navy doors. */
function najbrt(number: string, o: { title: string; endFields?: Array<{ mat: string; pts: Pt[] }>; middleFields?: Array<{ mat: string; pts: Pt[] }> }): ShinkansenLivery {
  return {
    title: o.title, number,
    palette: {
      white: c("#eef0f1", 0.3), blue: c("#1f73bb", 0.35), blueF: c("#1f8fd6", 0.35), navy: c("#13285a", 0.4), grey: c("#c9cdd0", 0.4),
      plate: c("#d9dcdf", 0.4), yellow: c("#f3c300", 0.4), roofW: c("#dfe2e4", 0.5), black: c("#121416", 0.3),
      display: { color: "#1b1d1f", metallic: 0.2, roughness: 0.15, glass: true }, lettering: c("#f2f4f5", 0.4),
      equip: c("#2a3550", 0.55), equipDark: c("#1d2436", 0.6), grille: c("#3a3f48", 0.7), tank: c("#8d9196", 0.5),
    },
    // the side (photo-blansko-dsc00283.jpg, 44.8 px/m): navy skirt, the light-grey line 0.91 - 1.08 m, a navy
    // line to 1.23 m, blue to the white roof band at 3.09 m
    bands: [[0, 0.91, "navy"], [0.91, 1.08, "grey"], [1.08, 1.23, "navy"], [1.23, 3.09, "blue"], [3.09, 9, "white"]],
    lodSides: [[0, 1.08, "navy"], [1.08, 3.09, "blue"], [3.09, 9, "white"]],
    doors: [[0, 9, "navy"]], overDoors: [[2.45, 3.09, "navy"]],
    roof: "roofW", skirt: "navy",
    endSweeps: CAB_SWEEPS,
    ...(o.endFields || o.middleFields ? { sideFields: { ...(o.endFields ? { end: o.endFields } : {}), ...(o.middleFields ? { middle: o.middleFields } : {}) } } : {}),
    endLettering: [
      { text: "CD", d: 2.58 - JOIN, y: 1.52, h: 0.3, mat: "white" },
    ],
  };
}

/** Body spans [d0, d1] of a double plug door from d (d behind the tip on an end car): two 0.91 m leaves parting. */
const door = (d: number, end: boolean): Array<readonly [number, number, number]> => {
  const o = end ? JOIN : 0;
  return [[d - o, d + 0.91 - o, -1], [d + 0.91 - o, d + 1.82 - o, 1]];
};
/** Window spans given d behind the tip, on the end car's body. */
const tipSpans = (spans: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> => spans.map(([a, e]) => [a - JOIN, e - JOIN] as const);

/** The high windows over the end car's inner bogie (Blansko photograph: 1.31 m wide at a 1.75 m pitch). */
const END_HIGH_REAR: Array<readonly [number, number]> = [[20.77, 22.08], [22.52, 23.83], [24.27, 25.5]];
/** The four low windows between the doors (Blansko photograph). */
const FOUR_LOW: Array<readonly [number, number]> = [[9.39, 10.73], [11.17, 12.49], [12.96, 14.26], [14.71, 16.05]];

/**
 * The RegioPanter end car's sides (d behind the tip; the 640 006 at Blansko, side-on): the cab window,
 * one high window over the motor bogie, a low window, the first door 7.2 - 9.02 m, four low windows, the
 * second door 16.42 - 18.24 m, a narrow low window and three high windows over the inner bogie.
 */
const REGIO_END: SeriesLayout = {
  doors: [...door(7.2, true), ...door(16.42, true)],
  windows: [],
  rows: [tipSpans([[3.33, 4.63], ...END_HIGH_REAR]), tipSpans([[5.07, 6.4], ...FOUR_LOW, [19.03, 19.66]])],
};
/**
 * The 650's pantograph car with the wheelchair toilet (the Brno viaduct photograph): the toilet's blank wall
 * behind the first door, a narrow and two low windows to the second door, a wide low window behind it.
 */
const REGIO_END_WC: SeriesLayout = {
  doors: REGIO_END.doors,
  windows: [],
  rows: [tipSpans([[3.33, 4.63], ...END_HIGH_REAR]), tipSpans([[5.07, 6.4], [11.75, 12.35], [12.85, 14.15], [14.6, 15.9], [18.95, 20.3]])],
};
/** The RegioPanter intermediate car (assumed: the end car's layout without the cab, three high windows over each bogie). */
const MID_L = 26.5 - 0.5;
const REGIO_MIDDLE: SeriesLayout = {
  doors: [...door(7.2, false), ...door(16.42, false)],
  windows: [],
  rows: [[[0.45, 1.76], [2.2, 3.51], [3.95, 5.26], ...END_HIGH_REAR.map(([a, e]) => [a, Math.min(e, MID_L - 0.4)] as const)], [[6.2, 6.83], ...FOUR_LOW, [19.03, 19.66]]],
};
/**
 * The InterPanter end car (the Brno viaduct photograph of a 660.1, a side-on view of the whole set): one
 * door a side, a narrow low window ahead of it, four low windows, a narrow one and another low one behind it.
 */
const INTER_END: SeriesLayout = {
  doors: door(7.2, true),
  windows: [],
  rows: [tipSpans([[3.33, 4.63], ...END_HIGH_REAR]), tipSpans([[5.3, 5.85], ...FOUR_LOW, [16.95, 17.6], [18.1, 19.45]])],
};
/** The InterPanter intermediate car (662 / 064): three high windows, a low one, the door, five low windows, three high ones. */
const INTER_MIDDLE: SeriesLayout = {
  doors: door(7.2, false),
  windows: [],
  rows: [[[0.45, 1.76], [2.2, 3.51], [3.95, 5.26], ...END_HIGH_REAR.map(([a, e]) => [a, Math.min(e, MID_L - 0.4)] as const)], [[5.75, 6.75], ...FOUR_LOW, [16.51, 17.85]]],
};

/** The roof equipment, the coupler, the plough and the underfloor of a car. */
function panterFittings(pantographCar: "lead" | "none") {
  return (m: MeshBuilder, _b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }): void => {
    const at = (mat: string, d0: number, d1: number, y0: number, y1: number, hw: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, -hw, hw);
    /** A roof box (not aerodynamically shaped: the RegioPanter's equipment stands in plain boxes) with a grille panel on each side. */
    const roofBox = (name: string, d0: number, d1: number, h: number, hw: number, mat: string) => m.scope(name, () => {
      at(mat, d0, d1, C - 0.1, C + h, hw);
      for (const sd of [1, -1]) block(m, "grille", Math.min(X(d0 + 0.3), X(d1 - 0.3)), Math.max(X(d0 + 0.3), X(d1 - 0.3)), C + 0.04, C + h - 0.06, sd > 0 ? hw : -hw - 0.01, sd > 0 ? hw + 0.01 : -hw);
    });
    const tanks = (d0: number, d1: number) => m.scope("air reservoirs", () => { at("tank", d0, d1, C - 0.05, C + 0.2, 0.5); at("equipDark", d0 + 0.2, d0 + 0.35, C - 0.04, C + 0.24, 0.55); at("equipDark", d1 - 0.35, d1 - 0.2, C - 0.04, C + 0.24, 0.55); });
    const lead = car.end && pantographCar === "lead" && !car.rearEndCar;
    m.scope("roof equipment", () => {
      if (car.end) {
        // (photo-blansko-dsc00283.jpg) the cab's air conditioning behind the cap, the saloon's, the reservoirs,
        // the traction converter and the brake resistor; on the pantograph car the high-voltage deck round the
        // pantograph and the transformer's cooler behind it, on the other end car a second converter
        roofBox("cab air conditioning", 0.3, 2.4, 0.3, 0.75, "equip");
        roofBox("air conditioning", 2.8, 6.0, 0.33, 0.85, "equip");
        tanks(6.4, 8.4);
        roofBox("traction converter", 9.0, 14.6, 0.34, 0.9, "equipDark");
        roofBox("brake resistor", 14.9, 16.2, 0.3, 0.8, "equip");
        if (lead) {
          m.scope("high-voltage deck", () => at("equipDark", 16.4, 19.0, C - 0.1, C + 0.1, 0.75));
          roofBox("transformer cooler", 19.9, 23.2, 0.33, 0.85, "equip");
        } else {
          roofBox("auxiliary converter", 17.0, 20.5, 0.3, 0.85, "equipDark");
          roofBox("air conditioning 2", 20.9, 23.2, 0.3, 0.8, "equip");
        }
      } else {
        roofBox("air conditioning", 1.0, 4.4, 0.33, 0.85, "equip");
        tanks(4.8, 6.8);
        roofBox("traction converter", 7.4, 13.0, 0.34, 0.9, "equipDark");
        roofBox("brake resistor", 13.3, 14.6, 0.3, 0.8, "equip");
        roofBox("auxiliary converter", 15.2, 19.0, 0.3, 0.85, "equipDark");
        roofBox("air conditioning 2", 20.8, 24.6, 0.33, 0.85, "equip");
      }
    });
    if (car.end) {
      const tip = X(-JOIN), k = Math.sign(tip - X(0));
      const out = (mat: string, a: number, e: number, y0: number, y1: number, hw: number) => block(m, mat, Math.min(tip + k * a, tip + k * e), Math.max(tip + k * a, tip + k * e), y0, y1, -hw, hw);
      m.scope("coupler", () => {
        // the Scharfenberg coupler in its recess, its head on the coupling plane REACH ahead of the tip
        out("carbon", -0.35, REACH - 0.1, 0.86, 0.98, 0.1);
        out("carbon", REACH - 0.12, REACH, 0.76, 1.08, 0.2);
      });
      m.scope("plough", () => {
        // the yellow plough under the navy apron, its front just ahead of the tip
        out("yellow", -0.55, 0.06, 0.15, 0.35, 1.05);
        out("navy", -0.6, 0.0, 0.35, 0.5, 1.08);
      });
    }
    m.scope("underfloor", () => {
      // the low floor between the bogies leaves room only for flat boxes
      const y0 = 0.38, y1 = 0.5;
      if (car.end) { at("under", 5.0, 9.0, y0, y1, 1.0); at("under", 10.0, 15.5, y0, y1, 1.0); }
      else { at("under", 6.5, 11.5, y0, y1, 1.0); at("under", 12.5, 17.5, y0, y1, 1.0); }
    });
  };
}

/** The RegioPanter / InterPanter body, bogies, doors and windows shared by the three classes. */
const BASE: Omit<ShinkansenSeries, "liveries" | "layout" | "weight" | "cars" | "fittings"> = {
  // 26.45 m end cars and 26.5 m intermediate cars over the couplers (the two-car 650 52.9 m, the three-car
  // 79.4 m, the five-car 660.1 132.4 m; cs.wikipedia); 2.82 m wide
  endLength: 26.45, midLength: 26.5, W: 1.41, Y: 0.75, S, C, lean: 0.985, B: 0.42, A: 0.6,
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: PANTER_FACE,
  // two rows: the high windows over the bogies (1.86 - 2.90 m) and the low-floor section's (1.26 - 2.31 m)
  windows: [[1.86, 2.9], [1.26, 2.31]], windowW: 1.32, pitch: 1.78, door: [0.55, 2.45, 1.31, 2.3], doorW: 1.82, doorGlassW: 0.6,
  // conventional bogies, the motor bogie under the cab, the trailer bogie under the inner end: 840 mm wheels,
  // 2.5 m wheelbase, about 19.5 m apart (the Brno viaduct photograph)
  endBogies: [2.8 - JOIN, 22.3 - JOIN], midBogies: [3.4, MID_L - 3.4],
  bogieCentres: 19.5, wheelR: 0.42, wheelbase: 2.5,
  // one single-arm pantograph, on the leading end car over its inner bogie, the knee toward the cab
  endPantograph: "lead", pantographAt: 19.6 - JOIN, pantographKneeForward: true,
  numberAt: [-2.4, 0.62, 0.12],
  lodRoof: { d: [JOIN + 0.3, 23.2 + JOIN], hw: 0.6, y: [C - 0.1, C + 0.33], mat: "equip" },
  lodMiddleRoofBlocks: [{ d: [1.0, 24.6], hw: 0.6, y: [C - 0.1, C + 0.33], mat: "equip" }],
  power: 680, maxspeed: 160,
};

/** CD 640: three cars 640 + 642 + 641, 79.4 m, 159.5 t, 2,040 kW; the pantograph car leads with first class behind its cab. */
const CD640: ShinkansenSeries = {
  ...BASE,
  layout: { end: REGIO_END, middle: REGIO_MIDDLE },
  fittings: panterFittings("lead"),
  cars: [3],
  // the kit writes a train's one number on every car: the pantograph car's (the photographed one)
  liveries: { najbrt: najbrt("640 006-3", { title: "CD" }) },
  leadEnd: { liveries: { najbrt: najbrt("640 006-3", { title: "CD", endFields: [line(2.14 - JOIN, 7.15 - JOIN, "yellow")] }) } },
  weight: { end: 53, middle: 53.5 },
};

/** CD 650: two cars 650 + 651, 52.9 m, 106.5 t, 1,360 kW; the pantograph car with first class and the wheelchair toilet. */
const CD650: ShinkansenSeries = {
  ...BASE,
  layout: { end: REGIO_END, middle: REGIO_MIDDLE },
  fittings: panterFittings("lead"),
  cars: [2],
  liveries: { najbrt: najbrt("650 005-2", { title: "CD" }) },
  leadEnd: {
    layout: { end: REGIO_END_WC, middle: REGIO_MIDDLE },
    liveries: { najbrt: najbrt("650 005-2", { title: "CD", endFields: [line(2.14 - JOIN, 7.15 - JOIN, "yellow")] }) },
  },
  weight: { end: 53, middle: 53 },
};

/**
 * CD 660 InterPanter: 660.0 (three cars, 79.4 m, 154 t) and 660.1 (five cars 660 + 662 + 064 + 662 + 661,
 * 132.4 m, 242.3 t, 2,720 kW): one door a side on every car; first class in the 661 and the 662s.
 */
const CD660: ShinkansenSeries = {
  ...BASE,
  layout: { end: INTER_END, middle: INTER_MIDDLE },
  fittings: panterFittings("lead"),
  cars: [3, 5],
  // the 661 at the rear (and the 662s) carry the first-class line over their saloon; the leading 660 none
  liveries: { najbrt: najbrt("660 002-7", { title: "CD", endFields: [line(12.9 - JOIN, 16.15 - JOIN, "yellow")], middleFields: [line(9.2, 14.4, "yellow")] }) },
  leadEnd: { liveries: { najbrt: najbrt("660 002-7", { title: "CD", middleFields: [line(9.2, 14.4, "yellow")] }) } },
  weight: { end: 52, middle: 50 },
};

const P640 = seriesParams(CD640);
const P650 = seriesParams(CD650);
const P660 = seriesParams(CD660);

/** The classes as values of the one design's `variant`: each its series and the kit's own parameters. */
const TYPES = {
  cd640: { series: CD640, params: P640, title: "640 RegioPanter" },
  cd650: { series: CD650, params: P650, title: "650 RegioPanter" },
  cd660: { series: CD660, params: P660, title: "660 InterPanter" },
} as const;
type PanterType = keyof typeof TYPES;

/**
 * The one design's parameters: the class (`variant`), then the car (`unit`; the 650 has no middle car),
 * then the 660's train length (3 the 660.0, 5 the 660.1, 4 offered between them; the kit's rule) - only
 * on the 660, whose end and middle cars are the same at every length, so only its full train offers more.
 */
export const PANTER_PARAMS: ParamSpec[] = [
  enumParam("variant", "Variant", Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, t.title]))),
  {
    name: "unit", title: "Car", default: "endCar",
    values: [
      { value: "endCar", title: "End car" },
      { value: "middleCar", title: "Middle car", when: { name: "variant", values: ["cd640", "cd660"] } },
      { value: "train", title: "Full train" },
    ],
  },
  {
    name: "cars", title: "Cars", default: "3", when: { name: "variant", values: ["cd660"] },
    values: [
      { value: "3", title: "3 cars" },
      { value: "4", title: "4 cars", when: { name: "unit", values: ["train"] } },
      { value: "5", title: "5 cars", when: { name: "unit", values: ["train"] } },
    ],
  },
];

/** The class's series and its own kit values for a selection of the one design. */
function panterSelection(v?: ParamValues): { series: ShinkansenSeries; params: ParamSpec[]; values: ParamValues } {
  const p = resolveParams(PANTER_PARAMS, v);
  const t = TYPES[p.variant as PanterType];
  return { series: t.series, params: t.params, values: { unit: p.unit!, ...(p.cars && p.unit === "train" ? { cars: p.cars } : {}) } };
}

export function cdPanter(v?: ParamValues): MeshBuilder { const s = panterSelection(v); return buildSeries(s.series, s.params, s.values); }
export function cdPanterLod(v?: ParamValues): MeshBuilder { const s = panterSelection(v); return buildSeriesLod(s.series, s.params, s.values); }

/**
 * The game's figures of every selection: each class's own (the kit's per car and train), keyed by the one
 * design's non-default values, matched exactly (docs/models/game-properties.md).
 */
function panterGame(): GameProperties {
  const gameOf = (s: ShinkansenSeries, p: ParamSpec[]) => seriesDesign("x", "x", s, p, cdPanter, cdPanterLod, "cd-640", "uic").game!;
  const base = gameOf(CD640, P640);
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const [key, t] of Object.entries(TYPES)) {
    const g = gameOf(t.series, t.params);
    for (const o of [{ params: {} as ParamValues }, ...(g.variants ?? [])] as NonNullable<GameProperties["variants"]>) {
      const unit = o.params.unit ?? "endCar";
      const cars = key === "cd660" && unit === "train" ? (o.params.cars ?? "3") : "3";
      const sel: ParamValues = { ...(key !== "cd640" ? { variant: key } : {}), ...(unit !== "endCar" ? { unit } : {}), ...(cars !== "3" ? { cars } : {}) };
      const fig = { weight: o.weight ?? g.weight, power: o.power ?? g.power, maxspeed: o.maxspeed ?? g.maxspeed };
      const diff = Object.fromEntries(Object.entries(fig).filter(([k, val]) => val !== base[k as keyof typeof fig]));
      if (Object.keys(sel).length && Object.keys(diff).length) variants.push({ params: sel, ...diff });
    }
  }
  return { weight: base.weight, power: base.power, maxspeed: base.maxspeed, accel: base.accel, variants };
}

/** The RegioPanter family as one design: the class a parameter, its cars and trains the kit's. */
export const CD_PANTER_DESIGN: ProceduralDesign = {
  ...seriesDesign("proc-vehicle-cd-640", "CD RegioPanter / InterPanter", CD640, P640, cdPanter, cdPanterLod, "cd-640", "uic"),
  params: PANTER_PARAMS,
  game: panterGame(),
  references: ["cd-640", "cd-650", "cd-660"],
};
