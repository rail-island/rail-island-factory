// The CD ComfortJet (Siemens Mobility and Skoda Transportation, Viaggio Comfort platform, in service
// from June 2024): Czech Railways' twenty nine-car push-pull sets for 230 km/h - the first-class
// driving trailer Afmpz, the first-class coach Ampz, the restaurant car BRmpz with its second-class
// section, the multi-purpose coach Bbmpz, four second-class coaches Bmpz and the end coach Bdmpz with
// the bicycle room - hauled by a Vectron (CD class 384; its own design, proc-vehicle-vectron, not
// drawn here) at the Bdmpz's end. The body is the Railjet's second generation, the same car as the
// OBB Nightjet's control car (atNightjet.ts): its section, bogies and cab face shape are reused from
// there, painted in the CD scheme measured on the photographs in assets/cd-comfortjet/ (SOURCES.md) -
// the grey buffer beam with the yellow plough, the sky blue face with the dark louvre slats between
// the lamp housings, the white band with the CD emblem and the number, the navy cap round the two-pane
// windscreen, the white stripe running round the face's corners up to the cant rail, the black cab
// side field and the small raked wedge behind it, the navy swoosh low on the cab's side and the white
// wedge in it; the coaches' white lower body, the navy line under the sky blue window band, the white
// line at the cant rail (with a yellow line under it on the first-class cars) and the navy roof.
// `unit` `train` is the set the driving trailer leads (comfortJetTrain): 3 .. 8 cars.
// Registered in czModern.ts. See docs/models/cd-comfortjet.md.
//
// Heights over the rail. On the driving trailer's sides d behind the face's tip, written as `t(d)`
// where the kit takes d behind the body's front end (the face's join); on a coach d behind its body's
// front end (the kit's car: 26.0 m between its coupling gaps).

import { MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeries, buildSeriesLod, drawSeriesCar, SERIES_GAP, seriesCarLod, seriesCarPalette, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c } from "./seriesHelpers.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { block } from "./vehicleParts.ts";
import { fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { NIGHTJET } from "./atNightjet.ts";
import { CD_EMBLEM, CD_EMBLEM_ASPECT, triangulate } from "./cdLogo.ts";
import { strokeWidth } from "./strokeFont.ts";

const BASE_FACE: SeriesCabFace = NIGHTJET.cabFace!;
/** Where the face meets the body (the Nightjet control car's). */
const JOIN = BASE_FACE.dJoin;
/** A position behind the driving trailer's tip, as d behind its body's front end. */
const t = (d: number): number => d - JOIN;

/** Published figures (Siemens, Viaggio Comfort for CD): 26.85 m driving trailer, 26.50 m coaches over buffers, 2.825 m wide, 4.05 m high, bogie centres 19.0 m, 2.5 m wheelbase, 920 mm wheels. */
const DT_LENGTH = 26.85;
const COACH_LENGTH = 26.5;
const { W, S, A } = NIGHTJET;

/** The side's paint (the coach at Decin hl.n., the driving trailer at Praha-Sedlec): the white lower body, the navy line, the sky blue window band, the white line at the cant rail; a yellow line under it on the first-class cars. */
const NAVY_LINE: readonly [number, number] = [1.84, 1.98];
const YELLOW: readonly [number, number] = [3.17, 3.27];
const CANT: readonly [number, number] = [3.27, 3.42];
/** The window row (sill, head): sky blue between the sill and the navy line. */
const WIN: readonly [number, number] = [2.08, 2.86];

// ---------------------------------------------------------------------------
// The face

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [-l, y]).reverse();

/** The face's bands (80-90 009 head-on at Decin, about 162 px/m at the windscreen's foot): the grey beam, sky blue to the white band, navy over it. */
const FRONT: ShinkansenLivery["bands"] = [[0, 1.4, "beam"], [1.4, 2.06, "sky"], [2.06, 2.44, "white"], [2.44, 9, "navy"]];

/** The CD emblem as triangles (u right, v up; height 1): each a convex decal. */
const EMBLEM_TRIS: Array<[Pt, Pt, Pt]> = CD_EMBLEM.flatMap((poly) => {
  const idx = triangulate(poly);
  const out: Array<[Pt, Pt, Pt]> = [];
  for (let i = 0; i < idx.length; i += 3) out.push([poly[idx[i]!]! as Pt, poly[idx[i + 1]!]! as Pt, poly[idx[i + 2]!]! as Pt]);
  return out;
});
/** The emblem on the face's white band, its lower left corner at (lat, y), h high. */
const faceEmblem = (lat: number, y: number, h: number): Array<{ mat: string; pts: Pt[]; fine: number }> =>
  EMBLEM_TRIS.map((tri) => ({ mat: "navyText", pts: tri.map(([u, v]): Pt => [lat + u * h, y + v * h]), fine: 1 }));

/** The lamp housing (viewer's right): the Nightjet's tall dark rectangle in the face's corner. */
const HOUSING: Pt[] = [[0.98, 1.56], [1.24, 1.56], [1.27, 1.6], [1.27, 2.06], [1.24, 2.1], [0.98, 2.1]];

/** The driving trailer's cab face: the Nightjet control car's shape in the CD paint. */
const COMFORTJET_FACE: SeriesCabFace = {
  ...BASE_FACE,
  // a coarser grid than the Nightjet's: the CD paint's extra boundaries cut it finer
  tolerance: 0.1, cols: [3, 2, 1, 1],
  // the skirt's cut over the leading bogie (3.55 m behind the tip, reach 1.96 m)
  wheelCut: { d: 3.55 - 1.96, y: A },
  rows: [0.5, 0.6, 1.38, 1.4, 1.56, 1.8, 2.06, 2.1, 2.3, 2.44, 2.5, 2.67, 2.72, 3.0, 3.25, 3.54, 3.59, 3.68, 3.8, 3.92, 4.0, NIGHTJET.C],
  lodBands: [[0, 1.4, "beam"], [1.4, 2.06, "sky"], [2.06, 2.44, "white"], [2.44, 9, "navy"]],
  // the windscreen's dark frame in the navy
  masks: [{ lat: [-1.16, 1.16], y: [2.67, 3.59], r: 0.06, mat: "cabMask" }],
  panes: [{ lat: [-1.12, -0.05], y: [2.72, 3.54], r: 0.04, mat: "screen" }, { lat: [0.05, 1.12], y: [2.72, 3.54], r: 0.04, mat: "screen" }],
  paint: [{ mat: "beam", front: [[0.5, -9], [A, -9]], back: [[0.5, 9], [A, 9]] }],
  fields: [{ mat: "lampG", pts: HOUSING }, { mat: "lampG", pts: mirror(HOUSING) }],
  decals: [
    // the louvre's four dark slats across the sky blue panel, in two groups either side of the centre
    ...[1.5, 1.65, 1.8, 1.95].flatMap((y) => [
      { mat: "slat", pts: box(-0.95, -0.17, y, y + 0.035), fine: 1 },
      { mat: "slat", pts: box(0.17, 0.95, y, y + 0.035), fine: 1 },
    ]),
    // the wiper motors' small dark boxes on the navy under the windscreen
    { mat: "lampG", pts: box(-0.55, -0.38, 2.52, 2.62), fine: 1 },
    { mat: "lampG", pts: box(0.38, 0.55, 2.52, 2.62), fine: 1 },
    // the CD emblem on the white band, beside the number
    ...faceEmblem(0.02, 2.15, 0.2),
  ],
  number: { lat: 0.48, y: 2.19, h: 0.1, mat: "navyText" },
  texts: [],
};

// ---------------------------------------------------------------------------
// The liveries

const SKY = "#1f86d4";
const NAVY = "#1f3f86";

/** The side bands of a second-class coach and of a first-class car (the yellow line under the cant rail's white). */
const BANDS: ShinkansenLivery["bands"] = [[0, NAVY_LINE[0], "white"], [NAVY_LINE[0], NAVY_LINE[1], "navy"], [NAVY_LINE[1], CANT[0], "sky"], [CANT[0], CANT[1], "white"], [CANT[1], 9, "navy"]];
const FIRST_BANDS: ShinkansenLivery["bands"] = [[0, NAVY_LINE[0], "white"], [NAVY_LINE[0], NAVY_LINE[1], "navy"], [NAVY_LINE[1], YELLOW[0], "sky"], [YELLOW[0], YELLOW[1], "yellow"], [CANT[0], CANT[1], "white"], [CANT[1], 9, "navy"]];

/**
 * The driving trailer's cab side (80-90 009 at Decin, 80-90 0xx side-on at Praha-Sedlec, a projective
 * fit along the car on its doors): everything ahead of the door sky blue (the yellow line starts over
 * the window band); the navy swoosh rising from the face's lower corner into the navy line at the door,
 * the white wedge in it pointed 2.95 m behind the tip; the white stripe from the face's white band round
 * the corner and up to the cant rail; the black field round the side window and the small raked wedge
 * behind it under the cant rail.
 */
const AHEAD = 6.2;
const SWOOSH_TOP: Pt[] = [[A, -9], [1.67, -9], [1.8, 2.0], [1.9, 3.6], [NAVY_LINE[1], 5.5]];
const WEDGE: Pt[] = [[A, 5.0], [1.2, 3.7], [1.5, 2.95], [1.65, 3.4], [NAVY_LINE[0], 5.2]];
const STRIPE_FRONT: Pt[] = [[2.06, -9], [2.44, -9], [2.5, 0.8], [CANT[1], 1.3]];
const STRIPE_BACK: Pt[] = [[2.06, 1.05], [CANT[1], 1.6]];
const FIELD_FRONT: Pt[] = [[2.44, 1.2], [3.25, 1.53]];
const FIELD_BACK: Pt[] = [[2.44, 2.8], [3.25, 3.1]];

function cdLivery(number: string, bands: ShinkansenLivery["bands"]): ShinkansenLivery {
  return {
    title: "CD", number,
    palette: {
      sky: c(SKY, 0.35), navy: c(NAVY, 0.35), white: c("#eef0f0", 0.35), yellow: c("#f2c100", 0.35), plough: c("#e0b400", 0.5),
      roofG: c(NAVY, 0.5), skirtG: c("#c9cdd1", 0.4), cap: c(NAVY, 0.35),
      beam: c("#4a4c50", 0.6), under: c("#2a2c2f", 0.85), band: c("#121315", 0.25), cabMask: c("#141518", 0.25), screen: c("#2f3a43", 0.08),
      lampG: c("#1d1f22", 0.3), slat: c("#1a2c55", 0.5), display: c("#d8a84a", 0.3), navyText: c(NAVY, 0.4), skyText: c("#3a9ee6", 0.4),
      faceText: c("#f2f2f2", 0.4), lettering: c("#33415e", 0.4), steel: c("#4a4c4f", 0.5),
    },
    bands, endBands: FIRST_BANDS,
    lodSides: [[0, NAVY_LINE[0], "white"], [NAVY_LINE[0], NAVY_LINE[1], "navy"], [NAVY_LINE[1], CANT[0], "sky"], [CANT[0], 9, "navy"]],
    lodSideFields: { end: [{ d: [0.3, 5.0], bands: [[0, 1.7, "navy"], [1.7, CANT[0], "sky"], [CANT[0], 9, "navy"]] }] },
    front: FRONT,
    roof: "roofG", skirt: "skirtG", doors: [[0, 9, "navy"]],
    frontRoof: "cap", capSlope: { y: S - 0.05, d: [0, 0.15, 0.5] },
    endSweeps: [
      // ahead of the door (behind the face) sky blue; the yellow line only from the window band back
      { mat: "sky", front: [[A, JOIN], [YELLOW[1], JOIN]], back: [[A, AHEAD], [YELLOW[0] - 0.01, AHEAD], [YELLOW[0], 7.8], [YELLOW[1], 7.8]] },
      // the cab sides' sky blue over the side's white below the navy line, as far as the face reaches
      { mat: "sky", front: [[1.6, -9], [NAVY_LINE[0], -9]], back: [[1.6, JOIN + 0.05], [NAVY_LINE[0], JOIN + 0.05]] },
      { mat: "navy", front: SWOOSH_TOP, back: [[A, AHEAD], [NAVY_LINE[1], AHEAD]] },
      { mat: "white", front: WEDGE, back: [[A, AHEAD], [NAVY_LINE[0], AHEAD]] },
      // the white stripe from the face's band round the corner up to the cant rail (the face's own navy ahead of it)
      { mat: "white", face: true, front: STRIPE_FRONT, back: STRIPE_BACK },
      { mat: "cabMask", face: true, front: FIELD_FRONT, back: FIELD_BACK },
      // the small raked wedge behind the field, under the cant rail
      { mat: "cabMask", front: [[2.88, 3.3], [3.25, 3.22]], back: [[2.88, 3.42], [3.25, 4.45]] },
    ],
  };
}

// ---------------------------------------------------------------------------
// Layouts and fittings

/** The driving trailer's body behind the join and a coach's. */
const DT_BODY = DT_LENGTH - SERIES_GAP - NIGHTJET.bufferGap! - JOIN;
const COACH_BODY = COACH_LENGTH - 2 * SERIES_GAP;

type Span = readonly [number, number];
type Layout = { doors: Array<readonly [number, number, number]>; windows: Span[] };
/** A row of n panes w wide and `pitch` apart, the first from d0. */
const row = (d0: number, n: number, w: number, pitch: number): Span[] => Array.from({ length: n }, (_, i) => [d0 + i * pitch, d0 + i * pitch + w] as const);
const coachDoors = (): Layout["doors"] => [[0.6, 1.6, -1], [COACH_BODY - 1.6, COACH_BODY - 0.6, 1]];

/**
 * The driving trailer Afmpz (Praha-Sedlec side-on, about 65 px/m along the side; the doors fixed at
 * the Nightjet control car's): the door 6.25 - 7.25 m behind the tip, the WC's small window ahead of
 * it, the window band from 7.95 m - a short pane, then seven 1.75 m panes 1.85 m apart to 22.05 m - and
 * the rear door at the inner end.
 */
const DT_LAYOUT: Layout = { doors: [[t(6.25), t(7.25), -1], [DT_BODY - 1.4, DT_BODY - 0.4, 1]], windows: [[t(7.95), t(9.05)], ...row(t(9.2), 7, 1.75, 1.85)] };
/** The second-class coach Bmpz (the Viaggio Comfort's, as the Railjet's: ten 1.5 m panes 1.88 m apart). */
const COACH_LAYOUT: Layout = { doors: coachDoors(), windows: row(3.75, 10, 1.5, 1.88) };
/** The first-class coach Ampz (Praha-Sedlec, about 92 px/m in the crop): the band from 2.7 m, a short pane and ten 1.75 m panes 1.85 m apart. */
const FIRST_LAYOUT: Layout = { doors: coachDoors(), windows: [[2.75, 4.05], ...row(4.15, 10, 1.75, 1.85)] };
/**
 * The restaurant car BRmpz (InnoTrans 2024, a projective fit on its body end and door): the windowless
 * catering door at its front end, the kitchen's blank wall, the restaurant's three wide panes, the bar's
 * blank stretch in the black band, two more restaurant panes and the second-class section's four.
 */
const REST_LAYOUT: Layout = {
  doors: [[0.45, 1.6, -1], [COACH_BODY - 1.6, COACH_BODY - 0.6, 1]],
  windows: [[3.1, 4.9], [5.45, 7.2], [7.75, 9.35], [11.95, 13.5], [13.65, 15.45], [16.15, 17.65], [17.9, 19.4], [19.6, 21.1], [21.3, 22.75]],
};
/** The end coach Bdmpz (Decin hl.n., a projective fit): the coaches' panes, the bicycle room's blank side from 4.4 m ahead of the rear door (the locomotive's end). */
const BIKE_LAYOUT: Layout = { doors: coachDoors(), windows: row(COACH_BODY - 4.4 - (9 * 1.88 + 1.5), 10, 1.5, 1.88) };

type Kind = "drivingTrailer" | "first" | "restaurant" | "coach" | "bike";
const LAYOUTS: Record<Kind, Layout> = { drivingTrailer: DT_LAYOUT, first: FIRST_LAYOUT, restaurant: REST_LAYOUT, coach: COACH_LAYOUT, bike: BIKE_LAYOUT };

/** A piece of a line of lettering: a word in its ink, or the CD emblem. */
type Piece = { text: string; h: number; mat: string } | { emblem: number; mat: string };
const pieceW = (pc: Piece): number => ("emblem" in pc ? CD_EMBLEM_ASPECT * pc.emblem : strokeWidth(pc.text, pc.h * 0.58, pc.h * 0.18));

/**
 * A line of lettering on a car's side, its pieces in reading order centred at d, their foot at y: the
 * emblem with "Ceske drahy", the two-coloured "ComfortJet". Reads left to right on both sides, as
 * sideLettering does (toward the car's front on one side, its rear on the other).
 */
function inline(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d: number, y: number, pieces: readonly Piece[], gap: number): void {
  const dir = Math.sign(X(0) - X(1));
  const total = pieces.reduce((a, pc) => a + pieceW(pc), 0) + gap * (pieces.length - 1);
  let u = -total / 2;
  for (const pc of pieces) {
    const w = pieceW(pc);
    const at = d - dir * s * (u + w / 2);
    if ("emblem" in pc) {
      const h = pc.emblem;
      const tris = EMBLEM_TRIS.flatMap((tri) => tri.map(([eu, ev]): Pt => [at - dir * s * (eu * h - w / 2), y + ev * h]));
      sideDecal(m, b, X, s, pc.mat, tris, 0.005);
    } else sideLettering(m, b, X, s, pc.text, at, y, pc.h, pc.mat, 0.005, pc.h * 0.17);
    u += w + gap;
  }
}
const WORDMARK: Piece[] = [{ text: "Comfort", h: 0.28, mat: "skyText" }, { text: "Jet", h: 0.28, mat: "navyText" }];
const CD_NAME: Piece[] = [{ emblem: 0.34, mat: "navyText" }, { text: "\u010cesk\u00e9 dr\u00e1hy", h: 0.19, mat: "navyText" }];

/** The black band, the door frames, the lettering and the underfloor box of one kind of car. */
function fittings(kind: Kind) {
  return (m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void => {
    const k: Kind = car.end ? "drivingTrailer" : kind;
    const lay = LAYOUTS[k];
    const w = lay.windows;
    const len = car.end ? DT_BODY : car.length;
    const sides = [1, -1];
    m.scope("window band", () => { for (const sd of sides) sidePanel(m, b, X, sd, "band", w[0]![0] - 0.1, w[w.length - 1]![1] + 0.1, WIN[0] - 0.05, WIN[1] + 0.05, 0.003, 0.003); });
    if (k === "drivingTrailer") m.scope("wc window", () => { for (const sd of sides) sidePanel(m, b, X, sd, "cabMask", t(4.65), t(5.25), 2.36, 2.72, 0.004, 0.03); });
    // each door's dark frame in the body
    m.scope("door frames", () => {
      const [y0, y1] = [COMFORTJET.door[0], COMFORTJET.door[1]], e = 0.035;
      for (const sd of sides) for (const [d0, d1] of lay.doors) {
        sidePanel(m, b, X, sd, "cabMask", d0 - e, d0, y0, y1 + e, 0.004, 0.003);
        sidePanel(m, b, X, sd, "cabMask", d1, d1 + e, y0, y1 + e, 0.004, 0.003);
        sidePanel(m, b, X, sd, "cabMask", d0, d1, y1, y1 + e, 0.004, 0.003);
      }
    });
    // the restaurant's catering door has no window: its leaf's glass painted over
    if (k === "restaurant") m.scope("catering door", () => {
      const [d0, d1] = lay.doors[0]!;
      for (const sd of sides) sidePanel(m, b, X, sd, "navy", d0 + 0.05, d1 - 0.05, COMFORTJET.door[2] - 0.05, COMFORTJET.door[3] + 0.05, 0.03, 0.005);
    });
    // the emblem with "Ceske drahy" and the "ComfortJet" wordmark on the white lower body
    m.scope("lettering", () => {
      for (const sd of sides) {
        // the driving trailer's wordmark behind its door, the name toward its rear (Praha-Sedlec); a coach's name behind its front door, the wordmark toward its rear
        const [name, mark] = k === "drivingTrailer" ? [t(20.4), t(10.0)] : [5.6, len - 6.0];
        inline(m, b, X, sd, name, 1.38, CD_NAME, 0.12);
        inline(m, b, X, sd, mark, 1.4, WORDMARK, 0.05);
      }
    });
    m.scope("underfloor", () => {
      const [t0, t1] = [Math.min(car.trucks[0]!, car.trucks[1]!), Math.max(car.trucks[0]!, car.trucks[1]!)];
      const [x0, x1] = [X(t0 + 2.0), X(t1 - 2.0)];
      block(m, "under", Math.min(x0, x1), Math.max(x0, x1), 0.62, A - 0.02, -W * 0.8, W * 0.8);
    });
  };
}

/** The driving trailer and the second-class coach: the Nightjet's section, bogies and doors with the CD paint. */
export const COMFORTJET: ShinkansenSeries = {
  ...NIGHTJET,
  endLength: DT_LENGTH, midLength: COACH_LENGTH,
  cabFace: COMFORTJET_FACE,
  windows: [WIN], windowW: 1.5, pitch: 1.88,
  // the plug door: the leaf's narrow window rounded at both ends (the Bdmpz at Decin)
  door: [1.02, 3.15, 1.65, 2.87], doorW: 1.0, doorGlassW: 0.32, doorGlassR: 0.16,
  layout: { end: DT_LAYOUT, middle: COACH_LAYOUT },
  cars: [4, 8],
  // the bogies 19.0 m apart, the leading one 3.55 m behind the tip (Praha-Sedlec, on the doors), a little ahead of the Nightjet control car's
  endBogies: [t(3.55), t(3.55) + 19.0],
  numberAt: [t(10.0) - DT_BODY / 2, 1.18, 0.08],
  fittings: fittings("coach"),
  liveries: { cd: cdLivery("80-90 009-2", BANDS) },
  weight: { end: 54, middle: 49.5 }, power: 0, maxspeed: 230,
};
const FIRST: ShinkansenSeries = { ...COMFORTJET, layout: { end: DT_LAYOUT, middle: FIRST_LAYOUT }, fittings: fittings("first"), liveries: { cd: cdLivery("19-90 009-4", FIRST_BANDS) } };
const REST: ShinkansenSeries = { ...COMFORTJET, layout: { end: DT_LAYOUT, middle: REST_LAYOUT }, fittings: fittings("restaurant"), liveries: { cd: cdLivery("85-90 009-1", BANDS) } };
const COACH: ShinkansenSeries = { ...COMFORTJET, liveries: { cd: cdLivery("20-90 313-1", BANDS) } };
const BIKE: ShinkansenSeries = { ...COMFORTJET, layout: { end: DT_LAYOUT, middle: BIKE_LAYOUT }, fittings: fittings("bike"), liveries: { cd: cdLivery("20-90 009-6", BANDS) } };

// ---------------------------------------------------------------------------
// The train

export interface ComfortJetSlot { kind: Kind; lo: number; hi: number }
const LENGTH: Record<Kind, number> = { drivingTrailer: DT_LENGTH, first: COACH_LENGTH, restaurant: COACH_LENGTH, coach: COACH_LENGTH, bike: COACH_LENGTH };
export const COMFORTJET_CARS = [3, 4, 5, 6, 7, 8];

/**
 * The cars of an n-car set (3 .. 8), front first, centred on x = 0: the driving trailer leading, the
 * first-class coach (from four cars), the restaurant car, second-class coaches and the end coach with
 * the bicycle room at the rear, where the locomotive couples. The real set has nine cars (Afmpz, Ampz,
 * BRmpz, Bbmpz, 4 x Bmpz, Bdmpz); the multi-purpose Bbmpz is drawn as a coach.
 */
export function comfortJetTrain(n: number): ComfortJetSlot[] {
  if (!COMFORTJET_CARS.includes(n)) throw new Error(`ComfortJet: no ${n}-car set`);
  const kinds: Kind[] = ["drivingTrailer"];
  if (n >= 4) kinds.push("first");
  kinds.push("restaurant");
  while (kinds.length < n - 1) kinds.push("coach");
  kinds.push("bike");
  let hi = kinds.reduce((a, kd) => a + LENGTH[kd], 0) / 2;
  return kinds.map((kind) => {
    const lo = hi - LENGTH[kind];
    const slot: ComfortJetSlot = { kind, lo, hi };
    hi = lo;
    return slot;
  });
}

const SERIES: Record<Kind, ShinkansenSeries> = { drivingTrailer: COMFORTJET, first: FIRST, restaurant: REST, coach: COACH, bike: BIKE };
const BELLOWS: Array<[number, number]> = [[-0.8, 0.6], [0.8, 0.6], [0.8, 3.2], [-0.8, 3.2]];
const MAX_BEND = 10;
const KEY = "cd";

const trainPalette = () => Object.assign({}, ...Object.values(SERIES).map((s) => seriesCarPalette(s, KEY)));

function drawTrain(n: number): MeshBuilder {
  const m = new MeshBuilder(trainPalette());
  const slots = comfortJetTrain(n);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const end = slot.kind === "drivingTrailer";
    const inside = end ? [-1] : k === slots.length - 1 ? [1] : [1, -1];
    return {
      x0: slot.lo + SERIES_GAP, x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => m.moved(([x, y, z]) => [x + cx, y, z], () => drawSeriesCar(m, SERIES[slot.kind], KEY, { end, pantograph: false, inside }))),
    };
  });
  articulate({ m }, sections, COMFORTJET.couplerY!, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

function trainLod(n: number): MeshBuilder {
  const slots = comfortJetTrain(n);
  const built = slots.map((slot, k) => seriesCarLod(SERIES[slot.kind], KEY, { end: slot.kind === "drivingTrailer", pantograph: false, cx: (slot.lo + slot.hi) / 2, turned: false, section: k }));
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COMFORTJET.couplerY!, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: BELLOWS })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette: trainPalette(), bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

export const COMFORTJET_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Driving trailer", firstClass: "First class", restaurant: "Restaurant car", middleCar: "Coach", bikeCar: "Bicycle coach", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(COMFORTJET_CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

const KIT_PARAMS = seriesParams(COMFORTJET);
const LONE: Record<string, Kind> = { endCar: "drivingTrailer", firstClass: "first", restaurant: "restaurant", middleCar: "coach", bikeCar: "bike" };
const lone = (unit: string): { s: ShinkansenSeries; v: ParamValues } => {
  const kind = LONE[unit]!;
  return { s: SERIES[kind], v: { unit: kind === "drivingTrailer" ? "endCar" : "middleCar" } };
};

export function cdComfortJet(v?: ParamValues): MeshBuilder {
  const p = resolveParams(COMFORTJET_PARAMS, v);
  if (p.unit === "train") return drawTrain(Number(p.cars));
  const { s, v: values } = lone(p.unit!);
  return buildSeries(s, KIT_PARAMS, values);
}

export function cdComfortJetLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(COMFORTJET_PARAMS, v);
  if (p.unit === "train") return trainLod(Number(p.cars));
  const { s, v: values } = lone(p.unit!);
  return buildSeriesLod(s, KIT_PARAMS, values);
}

/** Weights (t, tare; Siemens' Viaggio Comfort sheet for CD): the driving trailer 54, the restaurant car 51, a coach 49.5. */
const WEIGHT: Record<Kind, number> = { drivingTrailer: 54, first: 50, restaurant: 51, coach: 49.5, bike: 49 };

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "firstClass" }, weight: WEIGHT.first, power: 0 },
    { params: { unit: "restaurant" }, weight: WEIGHT.restaurant, power: 0 },
    { params: { unit: "middleCar" }, weight: WEIGHT.coach, power: 0 },
    { params: { unit: "bikeCar" }, weight: WEIGHT.bike, power: 0 },
  ];
  for (const n of COMFORTJET_CARS)
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: comfortJetTrain(n).reduce((a, s) => a + WEIGHT[s.kind], 0), power: 0 });
  return { weight: WEIGHT.drivingTrailer, power: 0, maxspeed: 230, accel: null, variants };
}

export const COMFORTJET_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-comfortjet", title: "CD ComfortJet", build: cdComfortJet, buildLod: cdComfortJetLod, params: COMFORTJET_PARAMS,
  lodTriangles: 500, game: game(), catalog: COACH_CATALOG, references: "cd-comfortjet",
};
