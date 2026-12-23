// The OBB Nightjet of the new generation (Siemens Viaggio Next Level, in service from December 2023): a
// seven-car push-pull set - the control car Bfmpz with its seats and a cab, the multi-purpose car ABbmpvz
// (seats, a low-floor part with the bicycles and the barrier-free compartment), three couchette cars Bcmz with
// the "mini cabins" and two sleeping cars WLAmz - hauled by a Taurus or Vectron at the sleeping cars' end (not
// drawn here). The series kit (shinkansen.ts) gives the plain body, its windows and doors, unwired
// (`traction: "none"`); the Vectron-like cab is drawn by atNightjetNose.ts, the paint, roof, skirts, underframe
// and end walls by atNightjetCar.ts, the lettering by atNightjetMarks.ts, on the Railjet's surfaces
// (atRailjetSkin.ts) and bogies (atRailjetCar.ts), all measured on the photographs in
// assets/obb-nightjet/SOURCES.md. `unit` `train` is the set the control car leads (nightjetTrain).
// NIGHTJET is the older drawing of the body family on the kit's own cab face: the CD ComfortJet
// (cdComfortJet.ts) starts from it. Registered in atUnits.ts. See docs/models/austria-units.md.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { buildSeriesLod, drawSeriesCar, SERIES_GAP, seriesCarLod, seriesCarPalette, seriesParams, type ShinkansenLivery, type ShinkansenSeries } from "./shinkansen.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE } from "./cabNose.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";
import { articulate } from "./tramKit.ts";
import { fitUnit } from "./lodUnits.ts";
import type { LodSections } from "./lodKit.ts";
import { RAILJET } from "./atRailjet.ts";
import { BODY } from "./atRailjetSkin.ts";
import { BOGIE, railjetBogie } from "./atRailjetCar.ts";
import { drawNightjetNose, JOIN as CAB_JOIN, REACH } from "./atNightjetNose.ts";
import { DOOR, GREY_Y, kitLayout, nightjetEnds, nightjetFittings, RED_Y, ROWS_Y, rowsOf, type NightjetCar } from "./atNightjetCar.ts";

/** Published figures (de.wikipedia "Nightjet", "Railjet"): 26.5 m coaches over buffers; the control car as the Railjet's 26.85 m; 230 km/h. */
const DT_LENGTH = 26.85;
const COACH_LENGTH = 26.5;

// ---------------------------------------------------------------------------
// The body family's base: the kit's cab face the CD ComfortJet's series starts from

/** Where that face meets the body: the cap has rounded down to the full roof. */
const JOIN = 2.6;
/** The buffer heads ahead of the beam's front. */
const BUFFERS = 0.33;
const { C } = RAILJET;

/**
 * The face's centre line (the side-on photograph of 80-91 721 at Wien Hbf, 120 px/m): the buffer beam
 * upright to 1.38 m, the face set back 0.4 m over it and leaning slightly forward to its foremost line
 * at 2.3 m (0.31 m back), the black band and the windscreen leaning back ever more steeply to the cap
 * (3.55 m, 0.95 m back), the cap rounding over to the roof about 2.3 m behind the tip.
 */
const PROFILE: Pt[] = [
  [0.5, 0.04], [0.6, 0], [1.38, 0], [1.4, 0.38], [1.47, 0.38], [1.8, 0.35], [2.3, 0.31], [2.5, 0.33], [2.72, 0.4], [3.0, 0.5],
  [3.25, 0.66], [3.55, 0.93], [3.68, 1.12], [3.8, 1.36], [3.92, 1.62], [4.0, 1.92], [C, 2.3],
];
/** The plan's corners: tight round the beam, round blue pillars beside the lamps and the windscreen, the cap rolling into the roof. */
const CORNER: Pt[] = [[0.5, 0.15], [1.38, 0.15], [1.4, 0.3], [2.39, 0.33], [2.72, 0.4], [3.55, 0.6], [3.8, 0.7], [4.0, 0.5], [C, 0.3]];
const DEPTH_TABLE: Pt[] = [[0.5, 0.2], [1.38, 0.25], [1.4, 0.5], [2.39, 0.6], [2.72, 0.75], [3.55, 0.95], [3.8, 0.85], [4.0, 0.5], [C, 0.05]];
const edge = (pts: readonly Pt[], y: number): number => {
  if (y <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [ya, da] = pts[i - 1]!, [yb, db] = pts[i]!;
    if (y <= yb) return da + ((y - ya) / (yb - ya)) * (db - da);
  }
  return pts[pts.length - 1]![1];
};
const CORNER_DEPTH: Pt[] = PROFILE.map(([y, d]): Pt => [y, Math.max(0.05, Math.min(JOIN - d - 0.02, edge(DEPTH_TABLE, y)))]);

/** The control car's cab face on the kit, unpainted: the ComfortJet's own paint and panes go on it. */
const VIAGGIO_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 1.7, first: 6.25, roofFrom: 9, wrap: false, reach: BUFFERS,
  profile: PROFILE, corner: CORNER, cornerDepth: CORNER_DEPTH, rows: [0.5, C],
  bands: (l) => l.front ?? l.bands,
  lod: {
    profile: [[0.5, 0.04], [0.6, 0], [1.38, 0], [1.4, 0.38], [2.3, 0.31], [2.72, 0.4], [3.55, 0.93], [3.8, 1.36], [4.0, 1.92], [C, 2.3]],
    corner: [[0.5, 0.15], [1.4, 0.3], [2.39, 0.33], [3.55, 0.6], [3.8, 0.7], [C, 0.3]],
    rows: [0.5, 0.6, 1.38, 1.4, 2.0, 2.39, 2.72, 3.1, 3.55, 3.8, 4.0, C],
    cornerDepth: [[0.5, 0.2], [1.4, 0.5], [2.39, 0.6], [3.55, 0.95], [3.8, 0.85], [4.0, 0.5], [C, 0.05]],
  },
  lodGlass: { hw: 1.1, y: [2.72, 3.54] },
  panes: [],
  // the head lamp over the tail lamp in each housing
  lamps: [[1.12, 1.93, 0.11, "lampHead"], [1.12, 1.7, 0.09, "lampRed"], [-1.12, 1.93, 0.11, "lampHead"], [-1.12, 1.7, 0.09, "lampRed"]],
  roofLamp: [0, 3.72, 0.08],
  // the wipers parked at the panes' foot, rising toward the centre pillar
  wipers: [[[0.75, 2.8], [0.35, 3.3]], [[-0.3, 2.8], [-0.7, 3.3]]],
};

/** The Railjet's section, bogies and buffers with that face: the ComfortJet gives its own windows, doors, paint and fittings. */
export const NIGHTJET: ShinkansenSeries = {
  ...RAILJET,
  endLength: DT_LENGTH, midLength: COACH_LENGTH,
  cabFace: VIAGGIO_FACE, bufferGap: BUFFERS,
  windows: [[2.0, 2.86]], windowW: 1.55, pitch: 1.85,
  door: [1.02, 3.15, 2.0, 2.86], doorW: 1.0, doorGlassW: 0.5, doorGlassR: 0.1,
  cars: [3, 7], liveries: {},
  weight: { end: 60, middle: 58 }, power: 0, maxspeed: 230,
};

// ---------------------------------------------------------------------------
// The livery and the series. The kit's own cab face is left open; it serves the distant model.

const KEY = "nightjet";
/** The control car photographed head-on at Hamburg Hbf. */
const NUMBER = "80-91 713";
const glassOf = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
const lampOf = (color: string, role: "head" | "tail"): MaterialSpec => ({ color, roughness: 0.22, lamp: { role } });

const NAVY = "#1d2f78";
const PALETTE: Record<string, MaterialSpec> = {
  face: c(NAVY, 0.3), navy: c(NAVY, 0.3), red: c("#e0241d", 0.35), greyD: c("#46494b", 0.4), roofG: c("#54585b", 0.5), roofBox: c("#5b5f62", 0.6), groove: c("#2a2c2e", 0.7), cap: c("#1c1e21", 0.3), gloss: c("#17191d", 0.25), band: c("#17191c", 0.25),
  glass: glassOf("#36414a"), cabGlass: glassOf("#323b44"), screenGlass: glassOf("#75828a"), lampPane: glassOf("#3c4146"), paneFrame: c("#3f4346", 0.45), paneRim: c("#303437", 0.4), frameG: c("#b9bec1", 0.4),
  louvre: c("#1a1b1e", 0.45), slatDark: c("#2b2d31", 0.4), louvreGap: c("#0c0d0e", 0.9), slat: c("#8f9391", 0.6), lampFrame: c("#15171a", 0.4), lampRim: c("#b9bec1", 0.3),
  lampHead: lampOf("#f6f1de", "head"), lampRed: lampOf("#b3261f", "tail"), lampPale: c("#dcd3bd", 0.4), display: c("#e6e4dc", 0.4), seamDark: c("#141518", 0.6),
  faceText: c("#f3f3f1", 0.4), silverText: c("#b9bec4", 0.4), outlinePale: c("#e4e7ea", 0.4), letterRed: c("#ea3226", 0.4), letterDark: c("#3a3d3f", 0.5), yellow: c("#e8bf22", 0.45), signRed: c("#d8232a", 0.45), buttonPale: c("#d8dbdc", 0.45), aerialPale: c("#cfd2d3", 0.45),
  beamDark: c("#404447", 0.6), beamPlate: c("#5c6063", 0.6), bufferPlate: c("#34373a", 0.6), bufferPale: c("#8994a0", 0.6), bufferPad: c("#4a4e52", 0.7), hook: c("#2a2c2e", 0.7), hose: c("#8c3b28", 0.6), cavity: c("#101113", 0.9), boxGrey: c("#9a9d9e", 0.6), railMat: c("#2b3d86", 0.45), rubberDark: c("#1b1c1e", 0.75), cockRed: c("#c3202a", 0.5), cockYellow: c("#e3b31c", 0.5), plough: c("#2f3235", 0.7),
  skirtG: c("#c9cccd", 0.4), skirtEnd: c("#9fa3a5", 0.5), skirtSeam: c("#7f8385", 0.6), under: c("#1f2123", 0.85), caseGrey: c("#63676a", 0.6), caseDark: c("#2e3134", 0.75),
  bogieFrame: c("#3d3f3f", 0.7), bogieLight: c("#565853", 0.65), damper: c("#7b8184", 0.5), damperPale: c("#7f919c", 0.45), caliper: c("#a5aaac", 0.4), rubberSpring: c("#1a1b1d", 0.85), steel: c("#4a4c4f", 0.5), tread: c("#6c6761", 0.45), wheelPlate: c("#3b3a38", 0.7),
  endGrey: c("#62676b", 0.55), gangway: c("#1d1e20", 0.8), gangwayRib: c("#2c2e30", 0.75),
};
/** The door leaves: the dark grey head with the car's name; the control car's grey foot is cut off by a slant. */
const LEAF: ShinkansenLivery["bands"] = [[0, GREY_Y[0], "navy"], [GREY_Y[0], GREY_Y[1], "greyD"], [GREY_Y[1], RED_Y[1], "red"], [RED_Y[1], 2.95, "navy"], [2.95, 9, "greyD"]];
const LIVERY: ShinkansenLivery = {
  title: "Nightjet", number: "", palette: PALETTE,
  bands: [[0, GREY_Y[0], "navy"], [GREY_Y[0], GREY_Y[1], "greyD"], [GREY_Y[1], RED_Y[1], "red"], [RED_Y[1], 9, "navy"]],
  doors: LEAF, endCarDoorsEach: [[[0, GREY_Y[1], "greyD"], [GREY_Y[1], RED_Y[1], "red"], [RED_Y[1], 2.95, "navy"], [2.95, 9, "greyD"]]],
  // the slant runs up from the leaf's front foot (its meeting edge is the rear one)
  leafShapes: [{ mat: "navy", inner: false, door: 0, pts: [[0.02, 1.02], [1.09, 1.02], [1.09, 1.15], [0.02, 1.77]] }],
  roof: "roofG", skirt: "navy",
  // the distant model: the red line; the control car's swoosh round the bogie
  lodSides: [[0, 1.83, "navy"], [1.83, RED_Y[1], "red"], [RED_Y[1], 9, "navy"]],
  lodSideFields: { end: [{ d: [0, 0.6], bands: [[0, 1.6, "red"], [1.6, 9, "navy"]] }, { d: [0.6, 2.6], bands: [[0, 2.1, "red"], [2.1, 9, "navy"]] }] },
};

const OPEN_FACE: SeriesCabFace = {
  dJoin: CAB_JOIN - REACH, dSide: CAB_JOIN - REACH, first: 6.42 - REACH, roofFrom: 9, cols: [1, 1, 1, 1],
  profile: [[BODY.B, CAB_JOIN - REACH], [BODY.C, CAB_JOIN - REACH]], corner: [[BODY.B, 0.5], [BODY.C, 0.5]], rows: [BODY.B, BODY.C],
  bands: () => [[0, 9, NOSE_HOLE]], panes: [], lodGlass: { hw: 1.0, y: [2.6, 3.4] },
  fittings: (m, n) => drawNightjetNose(m, (d) => n.s.xTip - (d - REACH), NUMBER),
  lodBands: [[0, 2.36, "navy"], [2.36, 9, "cap"]],
  lod: { profile: [[BODY.B, 0.1], [2.36, 0.02], [3.42, 0.5], [BODY.C, 2.2]], corner: [[BODY.B, 0.2], [2.36, 0.2], [3.42, 0.25], [BODY.C, 0.4]], cornerDepth: [[BODY.B, 0.5], [2.36, 0.45], [3.42, 0.8], [BODY.C, 0.05]], rows: [BODY.B, 2.36, 3.42, BODY.C] },
};

/** One kind of car on the kit; the control car is its series' end car, whose intermediate car is the seated one. */
function drawnSeries(car: NightjetCar): ShinkansenSeries {
  const middle: NightjetCar = car === "control" ? "seat" : car, end = kitLayout("control"), mid = kitLayout(middle);
  return {
    endLength: DT_LENGTH, midLength: COACH_LENGTH, W: BODY.W, Y: BODY.Y, S: BODY.S, C: BODY.C, lean: BODY.lean, B: BODY.B, A: BODY.A, arc: BODY.arc, tiltSection: { wa: 0.997, wl: 0.9947, roofPower: BODY.power },
    nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: OPEN_FACE, endCoupler: "buffers", bufferGap: REACH, couplerY: 1.05,
    windows: rowsOf(car).map((i): [number, number] => [ROWS_Y[i]![0], ROWS_Y[i]![1]]), windowW: 1.56, pitch: 1.87, windowCornerR: 0.085, windowFrameMat: "paneRim", door: DOOR, doorW: 1.11, doorGlassW: 0.48, doorGlassR: 0.1,
    layout: { end: { doors: end.doors, windows: end.rows[0]!, rows: end.rows }, middle: { doors: mid.doors, windows: mid.rows[0]!, rows: mid.rows } },
    bogieCentres: 19.0, wheelR: BOGIE.r, wheelbase: 2 * BOGIE.half, endBogies: [4.14 - CAB_JOIN, 23.14 - CAB_JOIN], drawBogie: railjetBogie, wholeSkirt: true,
    // the numbers are drawn with the marks and the cab
    traction: "none", cars: [3, 7], numberAt: [0, 1.2, 0.1],
    fittings: (m, _b, X, at) => nightjetFittings(m, (d) => X(at.end ? d - CAB_JOIN : d), at.end ? "control" : middle),
    liveries: { nightjet: LIVERY }, weight: { end: 60, middle: 58 }, power: 0, maxspeed: 230,
  };
}
const SERIES: Record<NightjetCar, ShinkansenSeries> = { control: drawnSeries("control"), seat: drawnSeries("seat"), couchette: drawnSeries("couchette"), sleeper: drawnSeries("sleeper") };

/** One car centred on x = 0, its ends `front` and `rear` standing free or against a neighbour. */
function drawNightjetCar(m: MeshBuilder, car: NightjetCar, front: boolean, rear: boolean): void {
  const end = car === "control", at = end ? DT_LENGTH / 2 : COACH_LENGTH / 2 - SERIES_GAP;
  drawSeriesCar(m, SERIES[car], KEY, { end, pantograph: false });
  nightjetEnds(m, (d) => at - d, car, front, rear);
}

// ---------------------------------------------------------------------------
// The train

export type NightjetKind = "controlCar" | "seat" | "couchette" | "sleeper";
export interface NightjetSlot { kind: NightjetKind; lo: number; hi: number }

const LENGTH: Record<NightjetKind, number> = { controlCar: DT_LENGTH, seat: COACH_LENGTH, couchette: COACH_LENGTH, sleeper: COACH_LENGTH };
export const NIGHTJET_CARS = [3, 4, 5, 6, 7];

/**
 * The cars of an n-car set (3 .. 7), front first, centred on x = 0: the control car leading, the
 * multi-purpose car (from four cars), the couchette cars and the sleeping cars at the rear, where the
 * locomotive couples. Seven cars: Bfmpz, ABbmpvz, 3 x Bcmz, 2 x WLAmz; three: control car, couchette, sleeper.
 */
export function nightjetTrain(n: number): NightjetSlot[] {
  if (!NIGHTJET_CARS.includes(n)) throw new Error(`Nightjet: no ${n}-car set`);
  const kinds: NightjetKind[] = ["controlCar"];
  if (n >= 4) kinds.push("seat");
  const sleepers = n === 7 ? 2 : 1;
  while (kinds.length < n - sleepers) kinds.push("couchette");
  while (kinds.length < n) kinds.push("sleeper");
  let hi = kinds.reduce((a, kd) => a + LENGTH[kd], 0) / 2;
  return kinds.map((kind) => {
    const lo = hi - LENGTH[kind];
    const slot: NightjetSlot = { kind, lo, hi };
    hi = lo;
    return slot;
  });
}

const carIn = (kind: NightjetKind): NightjetCar => (kind === "controlCar" ? "control" : kind);
/** The gangways close the section inside the sides, dark between the cars. */
const HOOD: Array<[number, number]> = [[-1.3, 0.75], [1.3, 0.75], [1.3, 3.2], [1.13, 3.68], [0.85, 3.88], [-0.85, 3.88], [-1.13, 3.68], [-1.3, 3.2]];
const MAX_BEND = 10;

const trainPalette = (): Record<string, MaterialSpec> => { const out: Record<string, MaterialSpec> = {}; for (const k of ["control", "seat", "couchette", "sleeper"] as NightjetCar[]) Object.assign(out, seriesCarPalette(SERIES[k], KEY)); return out; };

function drawTrain(n: number): MeshBuilder {
  const m = new MeshBuilder(trainPalette());
  const slots = nightjetTrain(n);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    return {
      x0: slot.lo + SERIES_GAP, x1: slot.hi - (k === 0 ? 0 : SERIES_GAP),
      // the control car's buffers at the front, the last sleeping car's gangway free at the rear (the locomotive's end)
      draw: () => m.scope(`car ${k + 1}`, () => m.moved(([x, y, z]) => [x + cx, y, z], () => drawNightjetCar(m, carIn(slot.kind), false, k === slots.length - 1))),
    };
  });
  articulate({ m }, sections, 1.05, { profile: HOOD, folds: 4, depth: 0.03 }, MAX_BEND, slots.slice(0, -1).map((x) => x.lo));
  return m;
}

function trainLod(n: number): MeshBuilder {
  const slots = nightjetTrain(n);
  const built = slots.map((slot, k) => seriesCarLod(SERIES[carIn(slot.kind)], KEY, { end: slot.kind === "controlCar", cx: (slot.lo + slot.hi) / 2, turned: false, section: k }));
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, 1.05, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + SERIES_GAP, rear: slots[i + 1]!.hi - SERIES_GAP, profile: HOOD })),
    maxBendDeg: MAX_BEND,
  };
  return fitUnit({ palette: trainPalette(), bodies: built.map((x) => x.body), parts: built.flatMap((x) => x.parts), sections }, Math.min(500, 100 * n));
}

// ---------------------------------------------------------------------------
// The design

export const NIGHTJET_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "Driving trailer", middleCar: "Coach", couchette: "Couchette car", sleeper: "Sleeping car", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(NIGHTJET_CARS.map((k) => [String(k), `${k} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

const carOf = (unit: string): NightjetCar => (unit === "couchette" ? "couchette" : unit === "sleeper" ? "sleeper" : unit === "middleCar" ? "seat" : "control");
/** The kit's parameters a lone car's distant model is built with. */
const KIT_PARAMS = seriesParams(SERIES.control);

export function obbNightjet(v?: ParamValues): MeshBuilder {
  const p = resolveParams(NIGHTJET_PARAMS, v);
  if (p.unit === "train") return drawTrain(Number(p.cars));
  const car = carOf(p.unit!), m = new MeshBuilder(seriesCarPalette(SERIES[car], KEY));
  drawNightjetCar(m, car, true, true);
  return m;
}

export function obbNightjetLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(NIGHTJET_PARAMS, v);
  if (p.unit === "train") return trainLod(Number(p.cars));
  const car = carOf(p.unit!);
  return buildSeriesLod(SERIES[car], KIT_PARAMS, { unit: car === "control" ? "endCar" : "middleCar" });
}

/** Weights (t): the couchette car 57 (its plate), the others estimated on the Railjet's. */
const WEIGHT: Record<NightjetKind, number> = { controlCar: 60, seat: 58, couchette: 57, sleeper: 59 };

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "middleCar" }, weight: WEIGHT.seat, power: 0 },
    { params: { unit: "couchette" }, weight: WEIGHT.couchette, power: 0 },
    { params: { unit: "sleeper" }, weight: WEIGHT.sleeper, power: 0 },
  ];
  for (const n of NIGHTJET_CARS)
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: nightjetTrain(n).reduce((a, s) => a + WEIGHT[s.kind], 0), power: 0 });
  return { weight: WEIGHT.controlCar, power: 0, maxspeed: 230, accel: null, variants };
}

export const NIGHTJET_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-nightjet", title: "OBB Nightjet", build: obbNightjet, buildLod: obbNightjetLod, params: NIGHTJET_PARAMS,
  lodTriangles: 500, game: game(), catalog: COACH_CATALOG, references: "obb-nightjet",
};
