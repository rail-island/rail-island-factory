// The SNCF Corail VTU (voiture a salles, Roger Tallon's design, 1975-89) on the coach kit (worldCoaches.ts): the A10tu
// (first class, 58 seats in 2+1) and the B11tu (second class, 88 seats in 2+2) open coaches. This module is what each
// `unit` and `livery` is, its paints, its layout for the kit and the distant model; frCorailParts.ts draws the parts.
//
// One photographed coach each (assets/sncf-corail-coach/SOURCES.md, docs/models/france-trains.md):
// - corail b11tu: 50 87 29-77 275-8 at Cerbere, the scheme of 1975: green line, orange doors, light grey nearly to the skirt
// - corail a10tu: 50 87 10-97 513-9 at Strasbourg 2009, the later Corail scheme: silver grey, no line, red doors, a taller dark skirt
// - teoz b11tu: the coach at the Gare de Lyon; teoz a10tu: the second coach of "Teoz.JPG"
//
// Measured:
// - published: 26.4 m over the buffers, 2.825 m wide, 4.05 m high, bogie centres 18.306 m, Y 32 bogies, 2.56 m wheelbase.
//   The body is 26.1 m long (ten windows and both ends fitted in three photographs: 6.6-6.7 window pitches from the middle,
//   and the bogie's place in its cut), so the buffer heads and the rubber tubes stand 0.15 m before it
// - along the side (projective fits, 6-10 mrad of a pitch rms): pitch 1.96 m, window 1.48 m over its rubber; from each end
//   a bay of 1.62 m, the door's opening to 2.72 m, its leaf 1.73 - 2.53 m, 0.1 m back; the skirt's cut 3.07 - 5.10 m
// - heights, by a camera solved on the Strasbourg photograph (wheels on the rail, crown 4.05 m): skirt 0.73 m, its cut up to
//   1.0 m, window band 1.95 - 3.16 m, windows 2.04 - 3.10 m, leaf 1.22 - 3.05 m; the dark skirt up to 1.20 m there and on the
//   Teoz, 1.05 m on the 1975 scheme (against the leaf's height); class line 3.16 - 3.30 m, light shoulder to 3.56 m
// - the end (Paris Austerlitz, 378 px/m): wall 1.15 m wide each side and the corner sweeping back 0.2 m; tubes 0.5 - 0.86 m off
//   the middle, 1.30 - 3.30 m high, the one over them at 3.41 m; lamps at 2.13 m; buffer heads 0.65 by 0.40 m at 1.06 m

import type { WorldCoach } from "./worldCoaches.ts";
import type { CarDef } from "./usTransit.ts";
import type { MaterialSpec } from "./meshBuilder.ts";
import { lodSideBox, type LodBand, type LodPart } from "./lodKit.ts";
import { paint } from "./dieselParts.ts";
import {
  BAND, CUT, DOOR_Y, EAVES, END_CUT, FOOT, GAP, L, OPENING, PIVOT, ROW, SHELL_CUT, TOILET, W, WINDOWS,
  corailDoor, corners, endWall, marks, roof, steps, underfloor, windowFittings, y32, type CorailCar, type PaintBand,
} from "./frCorailParts.ts";

const c = (hex: string, r = 0.45): MaterialSpec => paint(hex, r);

type Span = readonly [number, number];
type Strip = { d: Span; y: Span; mat: string };

/** The class line's head and the light shoulder's: corners of the roof's ten-part arc. */
const LINE = 3.3, SHOULDER = 3.57;
/** The dark skirt's top: the 1975 scheme's, every other one's. */
const LOW_EDGE = 1.05, EDGE = 1.2;
/** The Teoz's stripe over the skirt and the white line under the class field. */
const STRIPE = 1.56, FIELD = 1.82;

const NUMBERS = { corailA: "50 87 10-97 513-9", corailB: "50 87 29-77 275-8", teozA: "50 87 10-97 512-1", teozB: "50 87 21-97 195-2" };

const CORAIL_B: PaintBand[] = [[0, LOW_EDGE, "skirtG"], [LOW_EDGE, LOW_EDGE + 0.02, "silverLine"], [LOW_EDGE + 0.02, BAND - 0.02, "grey"], [BAND - 0.02, BAND, "silverLine"], [BAND, 9, "anthracite"]];
const CORAIL_A: PaintBand[] = [[0, EDGE, "skirtG"], [EDGE, BAND - 0.045, "silver"], [BAND - 0.045, BAND, "silverLine"], [BAND, 9, "anthracite"]];
const teozBands = (stripe: string, band: string): PaintBand[] => [[0, EDGE, "skirtG"], [EDGE, STRIPE, stripe], [STRIPE, FIELD, "teozGrey"], [FIELD, BAND, "teozGrey"], [BAND, BAND + 0.03, "white"], [BAND + 0.03, 9, band]];

const SIDES: Record<string, { bands: PaintBand[]; strips: Strip[] }> = {
  corailB: { bands: CORAIL_B, strips: [{ d: [0, L], y: [EAVES - 0.01, LINE], mat: "green" }, { d: [0.1, L - 0.1], y: [LINE, SHOULDER], mat: "shoulder" }] },
  corailA: { bands: CORAIL_A, strips: [{ d: [0.1, L - 0.1], y: [EAVES - 0.01, SHOULDER], mat: "shoulder" }] },
  // the film's colours change along the car, d from end 2
  teozB: {
    bands: teozBands("teozBlue", "teozBlue"),
    strips: [
      { d: [0, 5.75], y: [EAVES - 0.01, LINE], mat: "teozTeal" }, { d: [5.75, 11.6], y: [EAVES - 0.01, LINE], mat: "teozCyan" }, { d: [11.6, L], y: [EAVES - 0.01, LINE], mat: "teozBlue" },
      { d: [0, 5.75], y: [EDGE, STRIPE], mat: "teozTeal" }, { d: [5.75, 12.0], y: [EDGE, STRIPE], mat: "teozCyan" },
      { d: [0, 0.75], y: [BAND + 0.03, EAVES], mat: "teozLime" }, { d: [0, 1.62], y: [FIELD, BAND], mat: "teozLime" },
      { d: [L - 1.62, L], y: [BAND + 0.03, EAVES], mat: "teozLime" }, { d: [L - 1.62, L], y: [FIELD, BAND], mat: "teozLime" },
    ],
  },
  teozA: {
    bands: teozBands("teozYellow", "teozOchre"),
    strips: [
      { d: [0, 7.8], y: [EAVES - 0.01, LINE], mat: "teozRed" }, { d: [7.8, L], y: [EAVES - 0.01, LINE], mat: "teozYellow" },
      { d: [0, 14.0], y: [EDGE, STRIPE], mat: "teozOrange" }, { d: [14.0, 18.0], y: [EDGE, STRIPE], mat: "teozOchre" },
      { d: [0, 0.75], y: [BAND + 0.03, EAVES], mat: "teozLime" }, { d: [0, 1.62], y: [FIELD, BAND], mat: "teozLime" }, { d: [0.75, 3.35], y: [BAND + 0.03, EAVES], mat: "teozWine" },
      { d: [L - 0.69, L], y: [BAND + 0.03, EAVES], mat: "teozLime" }, { d: [L - 1.62, L], y: [FIELD, BAND], mat: "teozLime" },
    ],
  },
};

/** The side's paint at d, bottom up: the bands with the strips over them. */
function paintAt(key: string, d: number): PaintBand[] {
  const { bands, strips } = SIDES[key]!, here = strips.filter((q) => d >= q.d[0] && d <= q.d[1]);
  const ys = [...new Set([...bands.flatMap((q) => [q[0], q[1]]), ...here.flatMap((q) => [q.y[0], q.y[1]])])].sort((p, q) => p - q);
  const out: PaintBand[] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [lo, hi] = [ys[i]!, ys[i + 1]!], y = (lo + hi) / 2;
    const mat = here.find((q) => y > q.y[0] && y < q.y[1])?.mat ?? bands.find((q) => y >= q[0] && y < q[1])?.[2];
    if (mat) out.push([lo, hi, mat]);
  }
  return out;
}

const isTeoz = (c0: CarDef): boolean => c0.bands.some((q) => q[2] === "teozGrey");
const keyOf = (c0: CarDef, unit: string): string => `${isTeoz(c0) ? "teoz" : "corail"}${unit === "a10tu" ? "A" : "B"}`;

function carOf(key: string): CorailCar {
  const first = key.endsWith("A"), kind = key.startsWith("teoz") ? "teoz" : "corail", old = key === "corailB";
  return {
    kind, first, number: NUMBERS[key as keyof typeof NUMBERS], bandsAt: (d) => paintAt(key, d),
    leaf: key === "corailA" ? "doorRed" : old ? "doorOrange" : "",
    // the film's years changed which windows open
    topLights: kind === "teoz" ? [1, 9] : [0, 4, 5, 9],
    wordY: old ? 1.36 : 1.5, numberY: old ? 1.085 : 1.05, numberMat: old ? "lettering" : "letterW",
  };
}

/** The Corail on the kit: its shell, windows and cabin; the doors, ends and bogies are this coach's own. */
function corailLayout(c0: CarDef, unit: string): CarDef {
  const key = keyOf(c0, unit), v = carOf(key), { bands, strips } = SIDES[key]!;
  const teoz = v.kind === "teoz", frame = teoz ? "frameBright" : "seal", toilet: Span = [L - TOILET[1], L - TOILET[0]];
  const tail = { len: 0.2, tip: 0.82, power: 2, C: [[0, 3.8], [0.04, 3.9], [0.1, 3.97], [0.22, 4.02], [0.55, 4.045], [0.9, 4.05]] as [number, number][], S: [] };
  return {
    ...c0,
    spec: {
      length: L, W, Y: CUT + 0.02, S: EAVES, C: 4.05, lean: 0.98, arc: 10, B: FOOT, wl: 1.366, A: CUT, wa: 1.4092, foldLower: true, edges: teoz ? [FIELD] : [], step: 4.4,
      cuts: [[-1, END_CUT], SHELL_CUT, [L - SHELL_CUT[1], L - SHELL_CUT[0]], [L - END_CUT, L + 1]], front: tail, rear: tail,
    },
    bands, strips, ends: { d: 0, bands, cap: "endGrey" },
    windows: [
      { y: ROW, spans: WINDOWS, frame, cornerR: 0.16 },
      { y: ROW, spans: [toilet], frame, cornerR: 0.16, glass: "frosted" },
    ],
    doors: { spans: [OPENING, [L - OPENING[1], L - OPENING[0]]], y: DOOR_Y, glass: [2.15, 2.95], noStep: true },
    drawDoor: (m, b, X, s, d0, d1) => { corailDoor(m, b, X, s, d0, d1, v); return true; },
    // no cab: this only leaves the kit's narrow buffers out
    cabEnds: [1, -1], noCabCoupler: true, diaphragm: null, lettering: [],
    trucks: [L / 2 - PIVOT, L / 2 + PIVOT], drawTruck: (m, xc) => y32(m, xc),
    extras: (m, b, X) => {
      windowFittings(m, b, X, v);
      steps(m, b, X);
      roof(m, b, X);
      marks(m, b, X, v);
      underfloor(m);
      corners(m, b, X, v);
      m.scope("front end", () => endWall(m, v));
      m.scope("rear end", () => m.turned(0, () => endWall(m, v)));
    },
  };
}

/** The distant model: the doors' paint as plates on the side, the class line and the light shoulder as bands, the dark ends. */
function corailLod(body: Parameters<NonNullable<WorldCoach["lod"]>>[0], c0: CarDef, X: (d: number) => number): ReturnType<NonNullable<WorldCoach["lod"]>> {
  const teoz = isTeoz(c0), old = c0.bands.some((q) => q[2] === "grey"), first = c0.bands.some((q) => q[2] === "silver" || q[2] === "teozOchre");
  const mid: LodBand[] = (teoz
    ? [[FOOT, EDGE, "skirtG"], [EDGE, STRIPE, first ? "teozOrange" : "teozCyan"], [STRIPE, BAND, "teozGrey"], [BAND, LINE, first ? "teozOchre" : "teozBlue"], [LINE, 4.05, "roofG"]]
    : [[FOOT, old ? LOW_EDGE : EDGE, "skirtG"], [old ? LOW_EDGE : EDGE, BAND, old ? "grey" : "silver"], [BAND, EAVES - 0.1, "anthracite"], [EAVES - 0.1, EAVES, old ? "green" : "shoulder"], [EAVES, 4.05, "shoulder"]]) as LodBand[];
  const span = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const plate = (mat: string, d0: number, d1: number, y0: number, y1: number): LodPart => {
    const [x0, x1] = span(d0, d1);
    return { draw: (m) => m.scope("doors", () => lodSideBox(m, mat, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -W - 0.012, W + 0.012, false)) };
  };
  const parts = teoz ? [plate("teozLime", 0.25, 1.5, BAND, EAVES), plate("teozLime", L - 1.5, L - 0.25, BAND, EAVES)]
    : [plate(old ? "doorOrange" : "doorRed", 1.7, 2.55, DOOR_Y[0], 3.05), plate(old ? "doorOrange" : "doorRed", L - 2.55, L - 1.7, DOOR_Y[0], 3.05)];
  return { body: { ...body, side: mid }, bogieTop: FOOT, parts };
}

/** What every Corail is made of under its paint. */
const SHARED: Record<string, MaterialSpec> = {
  frosted: { color: "#cfd6d6", metallic: 0.1, roughness: 0.35 }, frameBright: c("#c3c6c6", 0.35), seal: c("#1a1b1d", 0.75), seam: c("#2b2c2f", 0.7), jamb: c("#3b3c40", 0.6), boxTop: c("#6b6c70", 0.6),
  tread: c("#85827b", 0.7), rail: c("#b9bcbc", 0.35), gutter: c("#3a3b3f", 0.6), louvre: c("#1d1e20", 0.8), louvreSlat: c("#4f5054", 0.6), skirtDark: c("#303135", 0.7), plateG: c("#9b988e", 0.6),
  letterW: c("#eceae4", 0.5), lettering: c("#2a2c30", 0.5), board: c("#9da0a3", 0.5), emblemViolet: c("#a3195b", 0.45), emblemRed: c("#d8212f", 0.45), teozYellowP: c("#d9c23a", 0.5),
  case: c("#625c54", 0.75), under: c("#27282a", 0.85), niche: c("#4a4a4b", 0.75), nicheLip: c("#8f8d86", 0.6), socket: c("#b4b2aa", 0.5), hose: c("#1b1c1e", 0.8),
  well: c("#121315", 0.9), endDoor: c("#3c3e41", 0.6), bridge: c("#55534f", 0.65), rubberRoll: c("#26272a", 0.6), flange: c("#35363a", 0.7), lampRim: c("#2a2b2d", 0.6), bufferCase: c("#3a3a3b", 0.7), bufferHead: c("#2d2c2d", 0.6), hook: c("#57544f", 0.6),
  bogie: c("#45413c", 0.8), bogieLight: c("#5d5852", 0.75), spring: c("#39383a", 0.65), pan: c("#57534d", 0.75), damper: c("#77736b", 0.55), axleCap: c("#8b867c", 0.6), wheelRim: c("#6f6a63", 0.5), wheelDark: c("#413d39", 0.75),
};

export const SNCF_CORAIL: WorldCoach = {
  length: 26.4, W, Y: CUT + 0.02, S: EAVES, C: 4.05, B: FOOT, A: CUT, rows: [ROW], doorIn: OPENING[0], doorW: OPENING[1] - OPENING[0], door: DOOR_Y,
  bogieCentres: 18.306, wheelR: 0.46, wheelbase: 2.56, coupler: "buffers", gap: GAP, maxspeed: 200,
  types: {
    a10tu: { title: "First class", windows: 10, windowW: 1.48, number: NUMBERS.corailA, weight: 42, first: true },
    b11tu: { title: "Second class", windows: 10, windowW: 1.48, number: NUMBERS.corailB, weight: 42 },
  },
  liveries: {
    corail: {
      title: "Corail",
      palette: {
        ...SHARED, grey: c("#d8d6cb"), silver: c("#c2c3c2", 0.4), silverLine: c("#e3e5e5", 0.4), anthracite: c("#494a50", 0.45), green: c("#57b531"), shoulder: c("#dddcd4", 0.4), shoulderRib: c("#bbbab2", 0.5),
        doorOrange: c("#ea6a2c"), doorRed: c("#d03c2b"), roofG: c("#595a5f", 0.55), roofRib: c("#46474b", 0.6), skirtG: c("#4d4e53", 0.55), endGrey: c("#4a4a4f", 0.6), bronze: c("#b08a4c", 0.4), grille: c("#cfcdc2", 0.5), grilleShade: c("#7d7b73", 0.7),
      },
      bands: CORAIL_B, firstBands: CORAIL_A, roof: "roofG", skirt: "skirtG",
    },
    teoz: {
      title: "Teoz",
      palette: {
        ...SHARED, teozGrey: c("#77787a", 0.4), teozBlue: c("#2b66a8", 0.4), teozTeal: c("#0f7f78", 0.4), teozCyan: c("#1f9fb0", 0.4), teozLime: c("#8fb52f"), teozYellow: c("#ecd81f", 0.4), teozOchre: c("#d08c1c", 0.4), teozOrange: c("#dd5a1e", 0.4), teozRed: c("#dd5236", 0.4), teozWine: c("#85262c", 0.4),
        white: c("#eef0ee", 0.4), numeralG: c("#a7a8a8", 0.45), teozText: c("#27405f", 0.5), roofG: c("#aeb1b4", 0.35), roofRib: c("#85888c", 0.4), shoulderRib: c("#85888c", 0.4), skirtG: c("#6e6c69", 0.5), endGrey: c("#54565a", 0.6), grille: c("#a2a2a0", 0.45), grilleShade: c("#55565a", 0.7),
      },
      bands: teozBands("teozBlue", "teozBlue"), firstBands: teozBands("teozYellow", "teozOchre"), roof: "roofG", skirt: "skirtG",
    },
  },
  layout: (c0, unit) => corailLayout(c0, unit),
  lod: (body, c0, X) => corailLod(body, c0, X),
};
