// The CD 460 (CSD EM 488.0), the Studenka electric unit of 1971-1978 for the
// Ostrava region: one design `veh-cd-460` whose `unit` picks the 460 motor car
// with its cab (default) or the intermediate trailer (CD class 063, vlakosimdb's
// "CD 060") or the full train (`train`, `cars` 2 .. 8, four by default; one unit,
// a motor car at each end and trailers between; cd460Train, emuClassicTrain.ts), and whose `livery` picks the paint and running number: the CD grey
// and blue (460 071), the vlakosimdb units 460 003 and 460 007 in the same
// paint, the CSD cream and green (460 079) and CD's current blue (460 016, read
// from a photograph).
//
// Drawn from photographs (assets/cd-460/SOURCES.md): the cab in cd460Face.ts, the bodies and their
// sides in cd460Body.ts, the running gear, casing and roof in cd460Under.ts; this module holds the
// parameters, the paint, the train and the distant model. The native vlakosimdb car stays the frame
// (F: d along the car from the buffer faces) and is compared in assets/cd-460/COMPARISON.md; five
// cars of 24.5 m over buffers and gangways make the published 122.5 m set. Every car faces +X: the
// motor car's cab is its +X end. See docs/models/czech-emus-classic.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { LOD_GLASS, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, roofPart, shiftBody, shifted, sideGlass, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import { articulateTrain, classicTrain, lodBudget, sectionSpans, TRAIN_PALETTE, type ClassicSlot } from "./emuClassicTrain.ts";
import { EMU_CATALOG, enumParam, tractionNumber } from "./emuParts.ts";
import { bOf, CLASSIC_PALETTE, type CarFrame } from "./emuClassicKit.ts";
import { body460, bodyVolumes460, innerEnd460, windows460, DOORS_460, type Bands, type BodyPaint } from "./cd460Body.ts";
import { BOX_460, buffers460, CAB_JOIN_460, cabFittings460, cabLat, cabShell460, drawgear460, EAVE_460, FOOT_460, HALF_460, lampBox460, plough460, type CabPaint } from "./cd460Face.ts";
import { CASING_460, HOOD_460, PIVOTS_460, roof460, under460 } from "./cd460Under.ts";

export type Unit460 = "motorCar" | "trailer";
export type Livery460 = "cd" | "cd003" | "cd007" | "csd" | "cdBlue";

/** The full train's lengths: two motor cars back to back up to the real five-car unit; four by default; never longer than the prototype. */
export const CD460_MIN_CARS = 2;
export const CD460_MAX_CARS = 5;
export const CD460_DEFAULT_CARS = 4;

export const CD460_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    trailer: "Trailer",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: CD460_MAX_CARS - CD460_MIN_CARS + 1 }, (_, i) => [String(i + CD460_MIN_CARS), `${i + CD460_MIN_CARS} cars`]))),
    default: String(CD460_DEFAULT_CARS),
    when: { name: "unit", values: ["train"] },
  },
  enumParam("livery", "Livery", {
    cd: "460 071",
    cd003: "460 003",
    cd007: "460 007",
    csd: "CSD",
    cdBlue: "CD 460 blue",
  }),
];

interface Paint extends BodyPaint {
  palette: Record<string, MaterialSpec>;
  face: Omit<CabPaint, "bands">;
  /** The motor car's serial; the trailer carries the same in class 063. */
  serial: string;
  /** Which of the two pantographs is raised: the inner one (rear, -X) or the cab one. */
  raised: "rear" | "front";
}

// CD's white-grey and blue of 1996 (460 071, 460 003, 460 084): blue from the eave to the windows'
// middle, white, blue under the windows, a white sill; the cab's own band stands a step higher
const CD_BODY: Bands = [[0.95, 1.25, "body"], [1.25, 1.68, "band"], [1.68, 2.49, "body"], [2.49, EAVE_460, "band"], [EAVE_460, 4.0, "roof"]];
const CD_CAB: Bands = [[0.95, 1.24, "body"], [1.24, 2.09, "band"], [2.09, EAVE_460, "body"]];
const CD_PALETTE: Record<string, MaterialSpec> = {
  band: { color: "#2b82d2", roughness: 0.45 },
  body: { color: "#d8dadb", roughness: 0.5 },
  roof: { color: "#857d76", roughness: 0.8 },
  brow: { color: "#8b8878", roughness: 0.75 },
  doorRed: { color: "#cf2f24", roughness: 0.5 },
  signWhite: { color: "#f4f5f5", roughness: 0.5 },
  signNavy: { color: "#15304f", roughness: 0.5 },
  signBlue: { color: "#3aa0cf", roughness: 0.5 },
  lampTail: { color: "#a3978c", roughness: 0.25, lamp: { role: "tail", lit: "#e0202a" } },
};
const cdPaint = (serial: string, raised: "rear" | "front", face: Partial<Omit<CabPaint, "bands">> = {}): Paint => ({
  palette: CD_PALETTE, body: CD_BODY, cab: CD_CAB, door: "doorRed", endDoor: "doorRed", endPaint: "band", plate: "plateRed", numberMat: "signWhite", emblem: "signWhite", emblemD: 19.1, emblemY: 1.465, suburban: true, classMat: "signWhite", serial, raised,
  face: { box: "body", hatch: "band", brow: "brow", plough: "body", edge: "yellow", stripes: false, step: "stepRed", rod: "signWhite", ink: "letteringDark", emblemMat: "letteringDark", emblemOnHatch: true, twinLamp: false, ...face },
});

const PAINTS: Record<Livery460, Paint> = {
  cd: cdPaint("071", "rear"),
  // 460 003 at Trinec: the emblem beside the number, a plain hatch, a plough without the yellow edge
  cd003: cdPaint("003", "rear", { edge: "body", emblemOnHatch: false, step: "ploughDark" }),
  cd007: cdPaint("007", "front"),
  // the CSD cream and green as restored on 460 079 (RETRO 460): dark sill, roof and brow, red and
  // white bars on the plough, twin lamps in the dome
  csd: {
    palette: {
      body: { color: "#e6dcb9", roughness: 0.5 },
      band: { color: "#1c7f63", roughness: 0.5 },
      sill: { color: "#45474a", roughness: 0.6 },
      roof: { color: "#6d6764", roughness: 0.8 },
      brow: { color: "#4c4c50", roughness: 0.7 },
      emblemRed: { color: "#c8372d", roughness: 0.5 },
      signWhite: { color: "#f1efe6", roughness: 0.5 },
      lampTail: { color: "#c8202c", roughness: 0.25, lamp: { role: "tail" } },
      skirt: { color: "#55575a", roughness: 0.7 },
    },
    body: [[0.95, 1.19, "sill"], [1.19, 1.9, "band"], [1.9, EAVE_460, "body"], [EAVE_460, 4.0, "roof"]],
    cab: [[0.95, 1.9, "band"], [1.9, EAVE_460, "body"]],
    door: "band",
    endDoor: "band",
    endPaint: "band",
    numberMat: "yellow",
    emblemD: 19.1,
    emblemY: 1.5,
    suburban: false,
    classMat: "letteringDark",
    serial: "079",
    raised: "rear",
    face: { box: "band", sill: [1.21, "sill"], hatch: "band", brow: "brow", plough: "signWhite", edge: "signWhite", stripes: true, step: "band", rod: "band", ink: "letteringDark", emblemMat: "emblemRed", emblemOnHatch: false, twinLamp: true },
  },
  // CD's current blue (the Najbrt scheme) on 460 016: white under a navy line, light blue to the
  // white eave line, navy brow, plough, casing and doors, a white hatch with the emblem
  cdBlue: {
    palette: {
      navy: { color: "#1f3a78", roughness: 0.5 },
      sky: { color: "#2f86d2", roughness: 0.45 },
      white: { color: "#e4e7ea", roughness: 0.5 },
      body: { color: "#e4e7ea", roughness: 0.5 },
      roof: { color: "#5f5a57", roughness: 0.8 },
      roofRib: { color: "#514c49", roughness: 0.8 },
      roofBox: { color: "#3f4146", roughness: 0.75 },
      roofPale: { color: "#56585b", roughness: 0.75 },
      skirt: { color: "#33456a", roughness: 0.65 },
      signWhite: { color: "#f4f5f5", roughness: 0.5 },
      signNavy: { color: "#15304f", roughness: 0.5 },
      signBlue: { color: "#3aa0cf", roughness: 0.5 },
      lampTail: { color: "#c8202c", roughness: 0.25, lamp: { role: "tail" } },
    },
    body: [[0.95, 1.7, "white"], [1.7, 1.86, "navy"], [1.86, 3.0, "sky"], [3.0, EAVE_460, "white"], [EAVE_460, 4.0, "roof"]],
    cab: [[0.95, 1.7, "white"], [1.7, 1.86, "navy"], [1.86, 3.03, "sky"], [3.03, EAVE_460, "white"]],
    door: "navy",
    endDoor: "navy",
    endPaint: "navy",
    numberMat: "navy",
    emblem: "navy",
    emblemD: 20.3,
    emblemY: 1.44,
    suburban: true,
    wordmark: { runs: [["\u010Cesk\u00E9 dr\u00E1hy", "navy"]], h: 0.14, v: 1.37 },
    classMat: "signWhite",
    serial: "016",
    raised: "rear",
    face: { box: "white", hatch: "white", brow: "navy", plough: "navy", edge: "yellow", stripes: false, step: "stepCream", rod: "signWhite", ink: "signWhite", emblemMat: "letteringDark", emblemOnHatch: true, twinLamp: false },
  },
};

/** The running number a car carries: `460 071-4`, its trailer `063 071-5`. */
export function number460(livery: Livery460, unit: Unit460): string {
  return tractionNumber(unit === "motorCar" ? "460" : "063", PAINTS[livery].serial);
}

/** Which pantograph a livery raises. */
export const raised460 = (livery: Livery460): "rear" | "front" => PAINTS[livery].raised;

const PALETTE: Record<string, MaterialSpec> = {
  ...CLASSIC_PALETTE,
  frame: { color: "#a3a8ac", metallic: 0.2, roughness: 0.45 },
  frosted: { color: "#8d989d", roughness: 0.4, glass: true },
  cabGlass: { color: "#26313a", metallic: 0.2, roughness: 0.12, glass: true },
  seam: { color: "#1d1f21", roughness: 0.8 },
  seamGrey: { color: "#6f7376", roughness: 0.7 },
  stepWell: { color: "#26241f", roughness: 0.9 },
  stepBoard: { color: "#4a4640", roughness: 0.85 },
  yellowEdge: { color: "#b98a2c", roughness: 0.7 },
  yellow: { color: "#f0b90f", roughness: 0.5 },
  handrail: { color: "#a9adb0", metallic: 0.2, roughness: 0.45 },
  skirt: { color: "#8f8d86", roughness: 0.75 },
  skirtLow: { color: "#4b4741", roughness: 0.85 },
  boxGrey: { color: "#5b5a55", roughness: 0.8 },
  roofBox: { color: "#5e5e59", roughness: 0.75 },
  roofPale: { color: "#8d8b80", roughness: 0.75 },
  roofVent: { color: "#625d59", roughness: 0.8 },
  roofRib: { color: "#77706a", roughness: 0.8 },
  insulator: { color: "#6e4a38", roughness: 0.6 },
  grating: { color: "#3d3d3b", roughness: 0.85 },
  mesh: { color: "#33332f", roughness: 0.9 },
  antenna: { color: "#4b6578", roughness: 0.6 },
  grilleGap: { color: "#6b7073", roughness: 0.7 },
  lampTop: { color: "#8f999c", roughness: 0.15, lamp: { role: "head" } },
  lampDish: { color: "#6f7678", roughness: 0.3 },
  bufferPlate: { color: "#2b2c2e", roughness: 0.7 },
  couplingSteel: { color: "#3c3d3f", metallic: 0.2, roughness: 0.6 },
  beamGrey: { color: "#6c6a63", roughness: 0.8 },
  cockRed: { color: "#b03a2c", roughness: 0.6 },
  ploughDark: { color: "#303133", roughness: 0.8 },
  stripeRed: { color: "#c4392f", roughness: 0.5 },
  stepRed: { color: "#c8402c", roughness: 0.6 },
  stepCream: { color: "#c9bd84", roughness: 0.6 },
  plateRed: { color: "#a82a26", roughness: 0.5 },
  wheel: { color: "#4c443c", roughness: 0.75 },
  steel: { color: "#5d5852", metallic: 0.3, roughness: 0.5 },
  bogieFrame: { color: "#4a433c", roughness: 0.85 },
  axleBox: { color: "#625a50", roughness: 0.75 },
  spring: { color: "#6b645b", metallic: 0.1, roughness: 0.65 },
  tank: { color: "#4e4f4e", roughness: 0.75 },
  underframe: { color: "#2d2c2b", roughness: 0.85 },
};

/** Both cars: the inner end wall at source x 24.3, the gangway or the buffers 0.2 m beyond each end. */
const F: CarFrame = { srcEnd: 24.3, kx: 1, H: 5 };
const FACES: Record<Unit460, [number, number]> = { motorCar: [-0.2, bOf(F, 0)], trailer: [-0.2, bOf(F, 0)] };
export const length460 = (unit: Unit460): number => FACES[unit][1] - FACES[unit][0];

/** A car of the CD 460 set. */
export function cd460(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD460_PARAMS, params);
  if (p.unit === "train") return train460(p.livery as Livery460, Number(p.cars));
  return car(p.unit as Unit460, p.livery as Livery460);
}

/**
 * The cars of a train of `n`, front first (emuClassicTrain.ts): one unit, its cars
 * joined by gangways - a motor car leading, n - 2 trailers, a motor car turned (two
 * cars: the motor cars back to back). Units coupled in multiple are left to the
 * player. Each car's span over its coupling planes, the train centred on x = 0.
 */
export function cd460Train(n: number): ClassicSlot[] {
  if (n < CD460_MIN_CARS || n > CD460_MAX_CARS) throw new Error(`a CD 460 train has ${CD460_MIN_CARS} to ${CD460_MAX_CARS} cars, not ${n}`);
  return classicTrain(n, length460);
}

/** The bellows between two cars' gangways (z, y). */
const TRAIN_BELLOWS: Array<[number, number]> = [[-0.75, 1.5], [0.75, 1.5], [0.75, 3.2], [-0.75, 3.2]];
/** The gangway's face 0.2 m off the end wall; a cab end's section stops 0.15 m short of its buffers' plane. */
const GANGWAY = 0.2;
const CAB_JOINT = 0.15;
const HINGE_Y = 0.95;
const MAX_BEND_DEG = 10;

/**
 * The whole train as one articulated vehicle (emuClassicTrain.ts): each car a
 * section hinged at the coupling plane ahead of it, on its own two bogies, drawn
 * as the lone car is (without its gangway frames) and moved to its place, the
 * rear motor car turned; a bellows over each gangway.
 */
function train460(livery: Livery460, n: number): MeshBuilder {
  const slots = cd460Train(n);
  const m = new Coach({ ...PALETTE, ...PAINTS[livery].palette, ...TRAIN_PALETTE }, 0).m;
  const spans = sectionSpans(slots, GANGWAY, CAB_JOINT);
  const sections = slots.map((s, k) => {
    const cx = (s.lo + s.hi) / 2;
    const draw = () => m.moved(([x, y, z]) => [x + cx, y, z], () => car(s.car, livery, m));
    return { x0: spans[k]![0], x1: spans[k]![1], draw: () => m.scope(`car ${k + 1}`, () => (s.turned ? m.turned(cx, draw) : draw())) };
  });
  articulateTrain(m, slots, sections, HINGE_Y, TRAIN_BELLOWS, MAX_BEND_DEG);
  return m;
}

/** A car, centred between its coupling faces; into `train` (a train's builder) without its gangway frames. */
function car(unit: Unit460, livery: Livery460, train?: MeshBuilder): MeshBuilder {
  const paint = PAINTS[livery];
  const [rear, front] = FACES[unit];
  const c = new Coach({ ...PALETTE, ...paint.palette }, (rear + front) / 2, train);
  const m = c.m;
  const motor = unit === "motorCar";
  const number = number460(livery, unit);
  const face: CabPaint = { ...paint.face, bands: paint.cab };
  body460(c, motor, paint, number, () => {
    if (!motor) return;
    m.scope("cab", () => cabShell460(m, face));
    m.scope("lower front", () => lampBox460(m, face));
  });
  if (motor)
    m.scope("cab", () => {
      cabFittings460(m, face, number);
      m.scope("buffers", () => m.scope("buffers", () => buffers460(m)));
      m.scope("drawgear", () => drawgear460(m));
      m.scope("plough", () => plough460(m, face));
    });
  for (const e of motor ? [-1] : [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => innerEnd460(c, motor, paint, e, train !== undefined));
  under460(c, motor, DOORS_460[unit]);
  if (motor) roof460(m, paint.raised);
  return m;
}

/** The volumes the distant model is made of: the body, the cab above the lamp box, the box. */
function lodVolumes460(motor: boolean, paint: Paint): Volume[] {
  const { body } = bodyVolumes460(motor, paint);
  if (!motor) return [body];
  const at = (d: number) => bOf(F, d);
  const roof = paint.body[paint.body.length - 1]!;
  const whole: Volume = { ...body, plan: [body.plan[0]!, [at(CAB_JOIN_460), HALF_460]] };
  const upper: Volume = { name: "cab", section: body.section, plan: [[at(CAB_JOIN_460), HALF_460], [at(0.74), cabLat(0.74)]], top: [[at(CAB_JOIN_460), 4.0], [at(0.74), 3.6]], bands: [...paint.cab, [roof[0], roof[1], roof[2]]] };
  const box: Volume = { name: "lower front", section: body.section, plan: [[at(CAB_JOIN_460), HALF_460], [at(BOX_460.d), BOX_460.half]], top: [[at(CAB_JOIN_460), BOX_460.y1], [at(BOX_460.d), BOX_460.y1]], bands: [[FOOT_460, BOX_460.y1, paint.face.box]] };
  return [whole, upper, box];
}

/**
 * A car of the 460 set for distant views (lodUnits.ts): the motor car's
 * leaning cab with its windscreen and cab paint, the bodies' sections and the
 * livery's bands, the side window band, the bogies, the motor car's equipment
 * skirt and resistor box (no pantograph).
 */
export function cd460Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD460_PARAMS, params);
  const paint = PAINTS[p.livery as Livery460];
  const palette = { ...PALETTE, ...paint.palette };
  if (p.unit !== "train") {
    const { body, parts } = carLod(p.unit as Unit460, paint, 0, false);
    return fitUnit({ palette, bodies: [body], parts }, 100);
  }
  // the train: each car's distant model moved to its place (the rear motor car of
  // a unit turned), its gangway ends hidden under the bellows; 100 triangles a car, 300 at most
  // up to five cars, 500 for the longest
  const slots = cd460Train(Number(p.cars));
  const built = slots.map((s, k) => carLod(s.car, paint, (s.lo + s.hi) / 2, s.turned, k));
  const spans = sectionSpans(slots, GANGWAY, CAB_JOINT);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, HINGE_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: spans[i]![0], rear: spans[i + 1]![1], profile: TRAIN_BELLOWS })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette, bodies: built.map((c) => c.body), parts: built.flatMap((c) => c.parts), sections }, lodBudget(slots.length));
}

/**
 * One car's distant model, its centre at model x `cx`, turned about it when
 * `turned`; in a train (`section` given) its gangway ends hidden.
 */
function carLod(unit: Unit460, paint: Paint, cx: number, turned: boolean, section?: number): { body: UnitBody; parts: LodPart[] } {
  const motor = unit === "motorCar";
  const [rear, front] = FACES[unit];
  const centre = (rear + front) / 2;
  const P = (x: number) => (turned ? cx - x : cx + x);
  const X = (x: number) => P(bOf(F, x) - centre);
  const place = (v: Volume) => ({ v, X: (b: number) => b - centre });
  const windows = sideGlass(shifted(windows460(motor, 1).map((w) => w.box), centre), 0.6);
  let shell = coachBody(lodVolumes460(motor, paint).map(place), {
    y0: FOOT_460, main: 0, windows, ...(motor ? { frontWindows: [{ u: [-0.98, 0.98], y: [2.34, 3.02], mat: LOD_GLASS }] } : {}),
  });
  if (section !== undefined) {
    shell = shiftBody({ ...shell, section, rear: { ...shell.rear, hidden: true }, ...(motor ? {} : { front: { ...shell.front, hidden: true } }) }, cx);
    if (turned) shell = turnBody(shell, cx);
  }
  return {
    body: shell,
    parts: [
      // in a train a trailer's bogies give way first: from afar the body hides them
      ...bogieParts(PIVOTS_460[unit].map((d) => [X(d), 1.85, section] as const), FOOT_460).map((part) => (!motor && section !== undefined ? { ...part, optional: 5 } : part)),
      ...(motor ? [
        underPart(X(CASING_460[1]), X(CASING_460[0]), 0.25, FOOT_460, 1.35, 50, section, "skirt"),
        roofPart("roofBox", X(15.1), X(HOOD_460[0]), 0.72, 0.5, 3.85, 4.5, section),
      ] : []),
    ],
  };
}

/** A car's source mapping and the body x of its centre, for the comparison. */
export const frame460 = (unit: Unit460): { F: CarFrame; centre: number } => ({ F, centre: (FACES[unit][0] + FACES[unit][1]) / 2 });

/** Every car and livery, for the tests. */
export const CARS_460: ReadonlyArray<[Unit460, Livery460]> = (["motorCar", "trailer"] as const).flatMap((u) => (["cd", "cd003", "cd007", "csd", "cdBlue"] as const).map((l): [Unit460, Livery460] => [u, l]));

/** A train's figures: 40 t a car, 1000 kW a motor car. */
const CAR_460: Record<Unit460, { weight: number; power: number }> = { motorCar: { weight: 40, power: 1000 }, trailer: { weight: 40, power: 0 } };

/** Every train length in a livery (the default four cars named by the unit alone), its cars added up. */
const trainVariants460 = (livery: Livery460) =>
  Array.from({ length: CD460_MAX_CARS - CD460_MIN_CARS + 1 }, (_, i) => {
    const n = i + CD460_MIN_CARS;
    const cars = cd460Train(n);
    const params: ParamValues = { ...(n === CD460_DEFAULT_CARS ? {} : { cars: String(n) }), ...(livery === "cd" ? {} : { livery }), unit: "train" };
    return { params, weight: cars.reduce((t, c) => t + CAR_460[c.car].weight, 0), power: cars.reduce((t, c) => t + CAR_460[c.car].power, 0), ...(livery === "csd" ? { maxspeed: 110 } : {}) };
  });

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const CD_460_GAME: GameProperties = {
  weight: 40,
  power: 1000,
  maxspeed: 120,
  accel: null,
  variants: [
    { params: { livery: "csd" }, maxspeed: 110 },
    { params: { livery: "cd003", unit: "trailer" }, power: 0 },
    { params: { livery: "cd007", unit: "trailer" }, power: 0 },
    { params: { livery: "csd", unit: "trailer" }, power: 0, maxspeed: 110 },
    { params: { unit: "trailer" }, power: 0 },
    { params: { livery: "cdBlue", unit: "trailer" }, power: 0 },
    ...(["cd", "cd003", "cd007", "csd", "cdBlue"] as const).flatMap(trainVariants460),
  ],
};

export const EMU460_DESIGNS: ProceduralDesign[] = [{ id: "proc-vehicle-cd-460", game: CD_460_GAME, title: "CD 460", build: cd460, buildLod: cd460Lod, lodTriangles: 300, params: CD460_PARAMS, catalog: EMU_CATALOG, references: "cd-460" }];
