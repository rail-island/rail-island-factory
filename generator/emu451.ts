// The CD 451 (CSD EM 475.1), the Studenka suburban electric unit of 1964 known
// as the "zabotlam" (frog mouth) for its raked, lamp-podded nose: one design
// `veh-cd-451` whose `unit` picks the 451 motor car with its cab (default) or
// the 051 intermediate trailer, or the full train (`train`, `cars` 2 .. 4, four by
// default: the 451's basic unit of a motor car at each end and two trailers;
// cd451Train, emuClassicTrain.ts).
//
// Drawn from photographs (assets/cd-451/SOURCES.md): the cab in cd451Face.ts, the bodies and their
// sides in cd451Body.ts, the running gear and roof in cd451Under.ts; this module holds the
// parameters, the paint, the train and the distant model. The native vlakosimdb cars stay the frame
// (F: source x scaled to the published 95.29 m of the four-car set, `K_X`) and the motor car is
// compared in assets/cd-451/COMPARISON.md. Every car faces +X: the motor car's cab is its +X end.
// See docs/models/czech-emus-classic.md.
//
// The `livery` picks the paint: CD's light blue and white-grey with red doors (`cd`, the default)
// or CD's current blue (`cdBlue`, the Najbrt scheme, 451 056).

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { articulateTrain, classicTrain, lodBudget, sectionSpans, TRAIN_PALETTE, type ClassicSlot } from "./emuClassicTrain.ts";
import { EMU_CATALOG, enumParam, tractionNumber } from "./emuParts.ts";
import { bogieParts, coachBody, fitUnit, roofPart, shiftBody, shifted, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { CLASSIC_PALETTE, type CarFrame } from "./emuClassicKit.ts";
import type { NoseScan } from "./cabNose.ts";
import { body451, bt, bu, innerEnd451, volumes451, windows451, type BodyPaint451 } from "./cd451Body.ts";
import { cabFittings451, cabShell451, coupler451, CROWN_451, CUT_451, EAVE_451, FOOT_451, HALF_451, K_451, LINE_CAB, LINE_LOW, LINE_SALOON, TIP_U, type CabPaint451 } from "./cd451Face.ts";
import { CANOPY_451, CANOPY_TOP, roof451, under451 } from "./cd451Under.ts";

/** The published 95.29 m of the set (two motor cars, two trailers) over the XML's 98.8 m. */
export const K_X = K_451;

export type Unit451 = "motorCar" | "trailer";
export type Livery451 = "cd" | "cdBlue";

/** The full train's lengths: two motor cars back to back up to the real four-car unit (the default); never longer than the prototype. */
export const CD451_MIN_CARS = 2;
export const CD451_MAX_CARS = 4;
/** The basic unit, the default train: motor car, two trailers, motor car. */
export const CD451_UNIT_CARS = 4;

export const CD451_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    trailer: "Trailer",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: CD451_MAX_CARS - CD451_MIN_CARS + 1 }, (_, i) => [String(i + CD451_MIN_CARS), `${i + CD451_MIN_CARS} cars`]))),
    default: String(CD451_UNIT_CARS),
    when: { name: "unit", values: ["train"] },
  },
  enumParam("livery", "Livery", {
    cd: "CD 451",
    cdBlue: "CD 451 blue",
  }),
];

/** The set the running numbers name: 451 032 (photographed at Ricany in 2007) and its trailer. */
export const NUMBERS_451: Record<Unit451, string> = { motorCar: tractionNumber("451", "032"), trailer: tractionNumber("051", "032") };

/** A livery: its colours over the base palette, the cab's and the bodies' paint, and the serial. */
interface Paint451 extends BodyPaint451 {
  palette?: Record<string, MaterialSpec>;
  cab: CabPaint451;
  serial: string;
}

const PAINTS_451: Record<Livery451, Paint451> = {
  // blue to y 1.14, white-grey, blue from the cab windows' foot; along the saloon the upper blue
  // starts higher, over the windows, behind a slanting step (451 059, 079, 088, 093)
  cd: {
    machine: [[FOOT_451, LINE_LOW, "blue"], [LINE_LOW, LINE_CAB, "light"], [LINE_CAB, EAVE_451, "blue"]],
    saloon: [[FOOT_451, LINE_LOW, "blue"], [LINE_LOW, LINE_SALOON, "light"], [LINE_SALOON, EAVE_451, "blue"]],
    slant: "blue",
    door: "doorRed",
    louvre: "louvreBlue",
    endPaint: "endDark",
    endDoor: "endDoor",
    emblem: "letteringDark",
    suburban: false,
    number: "letteringDark",
    cab: { face: "light", low: "blue", brow: "blue", emblem: "letteringDark" },
    serial: "032",
  },
  // CD's current blue (the Najbrt scheme, 451 056 and 096): white below, navy round the screens and
  // the brow back past the cab door, light blue over a navy line at the machine room; along the
  // saloons a navy line under a light blue window band, white to the eave, navy doors and the
  // wall over them
  cdBlue: {
    palette: {
      navy: { color: "#27408a", roughness: 0.5 },
      sky: { color: "#3a8fdc", roughness: 0.5 },
      white: { color: "#e4e6e6", roughness: 0.5 },
      roof: { color: "#77787a", roughness: 0.75 },
      roofLip: { color: "#626466", roughness: 0.8 },
      canopy: { color: "#696b6e", roughness: 0.75 },
      canopyPale: { color: "#7d7f80", roughness: 0.75 },
    },
    machine: [[FOOT_451, LINE_CAB, "white"], [LINE_CAB, 2.29, "navy"], [2.29, EAVE_451, "sky"]],
    saloon: [[FOOT_451, 1.13, "white"], [1.13, 1.3, "navy"], [1.3, 2.52, "sky"], [2.52, EAVE_451, "white"]],
    door: "navy",
    overDoor: "navy",
    louvre: "louvrePale",
    endPaint: "endDark",
    endDoor: "endDoor",
    suburban: true,
    number: "letteringDark",
    cab: { face: "white", low: "white", brow: "navy", rear: { from: -1.86, line: 2.29, mat: "sky" }, emblem: "emblemBlue" },
    serial: "056",
  },
};

/** The running number a car carries in a livery: `451 032-7`, its trailer `051 032-1`. */
export function number451(livery: Livery451, unit: Unit451): string {
  return tractionNumber(unit === "motorCar" ? "451" : "051", PAINTS_451[livery].serial);
}

const paletteOf = (paint: Paint451): Record<string, MaterialSpec> => (paint.palette ? { ...PALETTE, ...paint.palette } : PALETTE);

const PALETTE: Record<string, MaterialSpec> = {
  ...CLASSIC_PALETTE,
  blue: { color: "#348edb", roughness: 0.45 },
  light: { color: "#dcdedd", roughness: 0.5 },
  roof: { color: "#8c8375", roughness: 0.8 },
  roofLip: { color: "#756d61", roughness: 0.8 },
  roofGap: { color: "#292724", roughness: 0.95 },
  canopy: { color: "#7b7367", roughness: 0.8 },
  canopyPale: { color: "#958c7d", roughness: 0.8 },
  doorRed: { color: "#cf2a20", roughness: 0.5 },
  frame: { color: "#a7acae", metallic: 0.2, roughness: 0.45 },
  glass: { color: "#39444b", metallic: 0.2, roughness: 0.15, glass: true },
  cabGlass: { color: "#5b6b76", metallic: 0.2, roughness: 0.12, glass: true },
  handrail: { color: "#9ea3a6", metallic: 0.2, roughness: 0.45 },
  louvreBlue: { color: "#2b74b8", roughness: 0.55 },
  louvrePale: { color: "#8fb2cf", roughness: 0.55 },
  louvreSlat: { color: "#55544f", roughness: 0.8 },
  louvreGap: { color: "#1c2226", roughness: 0.9 },
  seam: { color: "#23272a", roughness: 0.8 },
  opening: { color: "#17181a", roughness: 0.95 },
  stepEdge: { color: "#b99a35", roughness: 0.7 },
  tread: { color: "#8c8e8c", roughness: 0.7 },
  podBoard: { color: "#c9cac6", roughness: 0.6 },
  chrome: { color: "#b9bdbf", metallic: 0.4, roughness: 0.35 },
  reflectorRed: { color: "#c0281f", roughness: 0.4 },
  lampTail: { color: "#6b3a38", roughness: 0.25, lamp: { role: "tail", lit: "#e0202a" } },
  lampDish: { color: "#3c3b38", roughness: 0.4 },
  lampIron: { color: "#b4b3ad", roughness: 0.6 },
  mesh: { color: "#1f1e1c", roughness: 0.95 },
  couplingSteel: { color: "#35373a", metallic: 0.2, roughness: 0.6 },
  coverGrey: { color: "#4f5051", roughness: 0.8 },
  cockRed: { color: "#a93a30", roughness: 0.6 },
  guardYellow: { color: "#e5b80e", roughness: 0.6 },
  signWhite: { color: "#f1f2f2", roughness: 0.5 },
  signNavy: { color: "#17325c", roughness: 0.5 },
  signBlue: { color: "#3aa0d8", roughness: 0.5 },
  emblemBlue: { color: "#4a63ac", roughness: 0.5 },
  yellow: { color: "#e9b41c", roughness: 0.5 },
  endDark: { color: "#30353a", roughness: 0.8 },
  endDoor: { color: "#5c646a", roughness: 0.7 },
  wheel: { color: "#4a433b", roughness: 0.75 },
  steel: { color: "#6a645c", metallic: 0.3, roughness: 0.5 },
  lampClear: { color: "#cdd3d3", roughness: 0.15, lamp: { role: "head" } },
  bogieFrame: { color: "#443e37", roughness: 0.85 },
  axleBox: { color: "#544c43", roughness: 0.75 },
  spring: { color: "#575047", metallic: 0.1, roughness: 0.65 },
  tank: { color: "#4e4f4e", roughness: 0.75 },
  boxGrey: { color: "#56544e", roughness: 0.8 },
  boxDark: { color: "#3b3a37", roughness: 0.85 },
  underframe: { color: "#2c2b2a", roughness: 0.85 },
};

/** One car's mapping and its coupling faces (body metres). */
interface Car {
  F: CarFrame;
  rear: number;
  front: number;
}

const BELLOWS = 0.15;
const CARS: Record<Unit451, Car> = {
  // the nose tip at source x 0.5, the coupler face 0.55 m ahead of it; the inner wall at 24.8
  motorCar: { F: { srcEnd: 24.8, kx: K_X, H: 6 }, rear: -BELLOWS * K_X, front: K_X * 24.85 },
  trailer: { F: { srcEnd: 24.3, kx: K_X, H: 5 }, rear: -BELLOWS * K_X, front: K_X * (24.1 + BELLOWS) },
};

/** The length of a car over its coupling faces. */
export const length451 = (unit: Unit451): number => CARS[unit].front - CARS[unit].rear;

/**
 * The bogies' centres, body metres, front first: 18.20 m apart on both cars, as lettered on them, at each
 * car's scale (451 055 and its trailer: 24.60 m and 23.05 m long; the model's cars keep the native split).
 */
const PIVOTS: Record<Unit451, readonly [number, number]> = { motorCar: [bu(0), bu(18.2)], trailer: [bt(9.1), bt(-9.1)] };

/** A car of the CD 451 set. */
export function cd451(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD451_PARAMS, params);
  const livery = p.livery as Livery451;
  if (p.unit === "train") return train451(livery, Number(p.cars));
  return car(p.unit as Unit451, livery);
}

/**
 * The cars of a train of `n`, front first (emuClassicTrain.ts): one unit, its cars
 * joined by gangways - a motor car leading, n - 2 trailers, a motor car turned (two
 * cars: the motor cars back to back). Units coupled in multiple are left to the
 * player. Each car's span over its coupling planes, the train centred on x = 0.
 */
export function cd451Train(n: number): ClassicSlot[] {
  if (n < CD451_MIN_CARS || n > CD451_MAX_CARS) throw new Error(`a CD 451 train has ${CD451_MIN_CARS} to ${CD451_MAX_CARS} cars, not ${n}`);
  return classicTrain(n, length451);
}

/** The bellows between two cars' gangways (z, y). */
const TRAIN_BELLOWS: Array<[number, number]> = [[-0.7, 1.1], [0.7, 1.1], [0.7, 3.3], [-0.7, 3.3]];
/** How far a cab end's section stops short of its coupling plane. */
const CAB_JOINT = 0.15;
const HINGE_Y = 0.85;
const MAX_BEND_DEG = 10;

/**
 * The whole train as one articulated vehicle (emuClassicTrain.ts): each car a
 * section hinged at the coupling plane ahead of it, on its own two bogies, drawn
 * as the lone car is (without its gangway frames) and moved to its place, the
 * rear motor car turned; a bellows over each gangway.
 */
function train451(livery: Livery451, n: number): MeshBuilder {
  const slots = cd451Train(n);
  const m = new Coach({ ...paletteOf(PAINTS_451[livery]), ...TRAIN_PALETTE }, 0).m;
  const spans = sectionSpans(slots, BELLOWS * K_X, CAB_JOINT);
  const scan: NoseScan = { memo: new Map(), scanCols: new Map() };
  const sections = slots.map((s, k) => {
    const cx = (s.lo + s.hi) / 2;
    const draw = () => m.moved(([x, y, z]) => [x + cx, y, z], () => car(s.car, livery, m, scan));
    return { x0: spans[k]![0], x1: spans[k]![1], draw: () => m.scope(`car ${k + 1}`, () => (s.turned ? m.turned(cx, draw) : draw())) };
  });
  articulateTrain(m, slots, sections, HINGE_Y, TRAIN_BELLOWS, MAX_BEND_DEG);
  return m;
}

/** A car, centred between its coupling faces; into `train` (a train's builder) without its gangway frames. */
function car(unit: Unit451, livery: Livery451, train?: MeshBuilder, scan: NoseScan = { memo: new Map(), scanCols: new Map() }): MeshBuilder {
  const paint = PAINTS_451[livery];
  const { rear, front } = CARS[unit];
  const c = new Coach(paletteOf(paint), (rear + front) / 2, train);
  const m = c.m;
  const motor = unit === "motorCar";
  const number = number451(livery, unit);
  body451(c, motor, paint, number, () => { if (motor) cabShell451(m, paint.cab, scan); });
  if (motor)
    m.scope("cab", () => {
      cabFittings451(m, paint.cab, number);
      coupler451(m);
    });
  for (const e of motor ? [-1] : [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => innerEnd451(c, motor, paint, e, train !== undefined));
  const [p, q] = PIVOTS[unit];
  under451(c, motor, [c.X(p), c.X(q)]);
  if (motor) roof451(m, c.X(q));
  return m;
}

/** The face's paint from afar. */
const lodFace = (cab: CabPaint451): LodBand[] => [...(cab.low === cab.face ? [[CUT_451, LINE_CAB, cab.face] as LodBand] : [[CUT_451, LINE_LOW, cab.low] as LodBand, [LINE_LOW, LINE_CAB, cab.face] as LodBand]), [LINE_CAB, 3.35, cab.brow], [3.35, CROWN_451, "roof"]];

/** The volumes the distant model is made of: the body, and the motor car's machine room and cab. */
function lodVolumes(motor: boolean, paint: Paint451): Volume[] {
  // from afar the red-door livery's step in the upper blue is given up for the paint of the face
  const { body, bay } = volumes451(motor, paint.slant ? { ...paint, machine: paint.saloon } : paint);
  if (!bay) return [body];
  return [{ ...body, plan: [[0, HALF_451], [bu(2.6), HALF_451]] }, { ...bay, plan: [[bu(2.6), HALF_451], [bu(TIP_U), HALF_451]] }];
}

/**
 * A car of the 451 set for distant views (lodUnits.ts): the motor car's
 * raked, rounded nose with its screens and paint, the bodies' sections and
 * bands, the side window bands, the bogies and the resistor canopy (no pantograph).
 */
export function cd451Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD451_PARAMS, params);
  const livery = p.livery as Livery451;
  const paint = PAINTS_451[livery];
  if (p.unit !== "train") {
    const { body, parts } = carLod(p.unit as Unit451, paint, 0, false);
    return fitUnit({ palette: paletteOf(paint), bodies: [body], parts }, 100);
  }
  // the train: each car's distant model moved to its place (the rear motor car of
  // a unit turned), its gangway ends hidden under the bellows; 100 triangles a car, 300 at most
  // up to five cars, 500 for the longest
  const slots = cd451Train(Number(p.cars));
  const built = slots.map((s, k) => carLod(s.car, paint, (s.lo + s.hi) / 2, s.turned, k));
  const spans = sectionSpans(slots, BELLOWS * K_X, CAB_JOINT);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, HINGE_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: spans[i]![0], rear: spans[i + 1]![1], profile: TRAIN_BELLOWS })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: paletteOf(paint), bodies: built.map((c) => c.body), parts: built.flatMap((c) => c.parts), sections }, lodBudget(slots.length));
}

/**
 * One car's distant model, its centre at model x `cx`, turned about it when
 * `turned`; in a train (`section` given) its gangway ends hidden.
 */
function carLod(unit: Unit451, paint: Paint451, cx: number, turned: boolean, section?: number): { body: UnitBody; parts: LodPart[] } {
  const { rear, front } = CARS[unit];
  const motor = unit === "motorCar";
  const centre = (front + rear) / 2;
  const P = (b: number) => (turned ? cx - b + centre : cx + b - centre);
  const place = (v: Volume) => ({ v, X: (b: number) => b - centre });
  const windows = sideGlass(shifted(windows451(motor).map((w) => w.box), centre), 0.6);
  let shell = coachBody(lodVolumes(motor, paint).map(place), {
    y0: CUT_451, main: 0, windows, ...(motor ? { front: { tip: [[CUT_451, bu(TIP_U) - centre], [CROWN_451, bu(TIP_U) - 0.62 - centre]] }, frontPaint: lodFace(paint.cab), frontWindows: [{ u: [-1.0, 1.0], y: [2.28, 3.04], mat: LOD_GLASS }] } : {}),
  });
  if (section !== undefined) {
    shell = shiftBody({ ...shell, section, rear: { ...shell.rear, hidden: true }, ...(motor ? {} : { front: { ...shell.front, hidden: true } }) }, cx);
    if (turned) shell = turnBody(shell, cx);
  }
  const bogies = bogieParts(PIVOTS[unit].map((b) => [P(b), motor ? 1.95 : 1.85, section] as const), CUT_451);
  return {
    body: shell,
    parts: [
      // in a train a trailer's bogies give way first: from afar the body hides them
      ...bogies.map((part) => (!motor && section !== undefined ? { ...part, optional: 5 } : part)),
      ...(motor ? [roofPart("canopy", P(bu(CANOPY_451[1])), P(bu(CANOPY_451[0])), 1.03, 0.7, 3.63, CANOPY_TOP, section)] : []),
    ],
  };
}

/** Every car, for the tests. */
export const CARS_451: readonly Unit451[] = ["motorCar", "trailer"];

/** A car's empty weight (t) and power (kW): 59 t and 660 kW the motor car, 40 t the trailer. */
const CAR_451: Record<Unit451, { weight: number; power: number }> = { motorCar: { weight: 59, power: 660 }, trailer: { weight: 40, power: 0 } };

/** What the game needs of it beyond its geometry (design.ts GameProperties): a train adds its cars up. */
const CD_451_GAME: GameProperties = {
  weight: CAR_451.motorCar.weight,
  power: CAR_451.motorCar.power,
  maxspeed: 100,
  accel: null,
  variants: (["cd", "cdBlue"] as const).flatMap((livery) => {
    const lp: ParamValues = livery === "cd" ? {} : { livery };
    return [
      { params: { unit: "trailer", ...lp }, weight: CAR_451.trailer.weight, power: 0 },
      ...Array.from({ length: CD451_MAX_CARS - CD451_MIN_CARS + 1 }, (_, i) => {
        const n = i + CD451_MIN_CARS;
        const cars = cd451Train(n);
        // the default four cars are named by the unit alone
        const params: ParamValues = { ...(n === CD451_UNIT_CARS ? {} : { cars: String(n) }), unit: "train", ...lp };
        return { params, weight: cars.reduce((t, c) => t + CAR_451[c.car].weight, 0), power: cars.reduce((t, c) => t + CAR_451[c.car].power, 0) };
      }),
    ];
  }),
};

export const EMU451_DESIGNS: ProceduralDesign[] = [{ id: "proc-vehicle-cd-451", game: CD_451_GAME, title: "CD 451 Zabotlam", build: cd451, buildLod: cd451Lod, lodTriangles: 300, params: CD451_PARAMS, catalog: EMU_CATALOG, references: "cd-451" }];

/** A car's source mapping and the body x of its centre, for the comparison. */
export const frame451 = (unit: Unit451): { F: CarFrame; centre: number } => ({ F: CARS[unit].F, centre: (CARS[unit].front + CARS[unit].rear) / 2 });
