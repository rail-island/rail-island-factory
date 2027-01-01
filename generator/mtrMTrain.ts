// The MTR M-Train, the Metro-Cammell electric units of Hong Kong's urban lines
// (1979-, refurbished 1998-2001): one design `veh-mtr-m-train` whose `unit` picks
// the car - the A car with the driving cab (a motor car, the default and the
// train's "locomotive"), the B motor car, the C motor car with the pantograph and
// the D trailer, or the whole train, articulated: `cars` (3 .. 8) cars, an A car
// at each end (the rear one turned), each car a section on its own two bogies.
// `livery` is the refurbished silver body with the black cab mask and red band,
// or the 1979 look: the original front (the same silver as the sides) with its two red
// stripes, or the Disneyland Resort Line's - offered only on the cars that line ran:
// the A car drawn as its P cab car, the C car as its Q pantograph car and the
// train as P-Q..Q-P (four cars, P-Q+Q-P, by default), with three doors a side, Mickey-head windows and their
// own blue and yellow front.
//
// Modelled from photographs (assets/mtr-m-train/) and the published figures: the
// A and P cars 22.85 m and the others 22.0 m long, 3.11 m wide (narrowed to 3.06
// m), 3.7 m high, the floor 1.1 m above the rail, SF2100 bogies of 2.5 m
// wheelbase on 850 mm wheels. The cars' bodies, sides, roofs and running gear are in
// mtrMTrainBody.ts, the three cab fronts and their bumpers in mtrMTrainFace.ts, both
// with their measurements. See docs/models/mtr-m-train.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveOfferedParams } from "./paramOffers.ts";
import { type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { centreCoupler, EMU_CATALOG, enumParam } from "./emuParts.ts";
import { diamond } from "./czElectricKit.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodRect, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import { block } from "./vehicleParts.ts";
import { drawShell, sliceCabin, type SliceDoorway } from "./sliceBody.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import {
  aircon, bodyLength, BOTTOM, CAB_JOIN, CANTRAIL_TOP, DOOR_Y, drawSide, edgeMat, FOLD, hasPantograph, innerEnd, isCab, isDisney, LEAN, MICKEY,
  mtrBogie, mtrBogies, mtrFront, mtrLayout, MTR_HEIGHT, MTR_WHEELBASE, paletteOf, profile, roofRibs, schemeOf, SEAM, SHOULDER, underframe, W, WHEEL_R, WIN,
  type MtrCar, type MtrFront, type MtrLivery,
} from "./mtrMTrainBody.ts";
import { drawFront, FACE_CORNER, FACE_PROFILE } from "./mtrMTrainFace.ts";

export { MTR_BODY, MTR_BOGIE_CENTRES, MTR_HEIGHT, MTR_SCHEMES, MTR_WHEELBASE, hasPantograph, isCab, mtrBogies, mtrFront, mtrLayout } from "./mtrMTrainBody.ts";
export type { MtrCar, MtrFront, MtrLivery, Scheme } from "./mtrMTrainBody.ts";

/** What the design builds: one car, or a whole train. */
export type MtrUnit = "aCar" | "bCar" | "cCar" | "dCar" | "train";

/** The urban train's car counts: an A car at each end and at least one C car (the pantograph) between them. */
export const MTR_CARS = [3, 4, 5, 6, 7, 8];
/** The units the Disneyland Resort Line ran: its P cab car (an A car), Q pantograph car (a C car) and its train (P-Q..Q-P, 3 .. 8 cars). */
const DRL_UNITS: MtrUnit[] = ["aCar", "cCar", "train"];
/** The urban lines' liveries. */
const URBAN_LIVERIES: MtrLivery[] = ["refurbished", "retro"];

/**
 * The car, then the livery, then the train's length. The Disneyland livery is
 * offered only on the cars that line ran (a value's `when`, design.ts): the A car,
 * the C car and the train - no B or D car. Its train comes in every length, a P
 * car at each end and Q cars between them.
 */
export const MTR_PARAMS: readonly ParamSpec[] = [
  {
    ...enumParam("unit", "Car", {
      aCar: "Cab car A",
      bCar: "Motor car B",
      cCar: "Pantograph car C",
      dCar: "Trailer D",
      train: "Full train",
    }),
    // the Disneyland cars, once units of their own, are the A and C cars and the train in the Disneyland livery
    retired: { pCar: { unit: "aCar", livery: "disneyland" }, qCar: { unit: "cCar", livery: "disneyland" }, drlTrain: { unit: "train", livery: "disneyland", cars: "4" } },
  },
  {
    name: "livery",
    title: "Livery",
    default: "refurbished",
    values: [
      { value: "refurbished", title: "Refurbished" },
      { value: "retro", title: "Retro (1979)" },
      { value: "disneyland", title: "Disneyland", when: { name: "unit", values: DRL_UNITS } },
    ],
  },
  {
    name: "cars",
    title: "Cars",
    default: "4",
    when: { name: "unit", values: ["train"] },
    values: MTR_CARS.map((n) => ({ value: String(n), title: `${n} cars` })),
  },
];

/** Half the 0.5 m between two bodies: each inner end's coupling plane. */
export const MTR_GAP = 0.25;
/** A cab car's front coupler face ahead of its cab face. */
export const MTR_FRONT_COUPLER = 0.35;
const COUPLER_Y = 0.85;

/** Length over the coupling planes: a cab car's front coupler face to its rear plane. */
export const mtrLength = (car: MtrCar): number => bodyLength(car) + MTR_GAP + (isCab(car) ? MTR_FRONT_COUPLER : MTR_GAP);
/** The body's +X end behind the car's +X coupling plane. */
const frontOffset = (car: MtrCar): number => (isCab(car) ? MTR_FRONT_COUPLER : MTR_GAP);
/** The car drawn for a unit in a livery: the Disneyland livery's A car is the P car, its C car the Q car. */
export const mtrCarOf = (unit: Exclude<MtrUnit, "train">, livery: MtrLivery): MtrCar => (livery !== "disneyland" ? unit : unit === "aCar" ? "pCar" : "qCar");
/** The urban numbers a livery stands for; the Disneyland cars carry their own. */
const urban = (livery: MtrLivery): "refurbished" | "retro" => (livery === "retro" ? "retro" : "refurbished");

/** The running numbers of the A164 set (assets/mtr-m-train/SOURCES.md), front to rear. */
export const MTR_SET_NUMBERS = ["A169", "C169", "D602", "B456", "C456", "D619", "C164", "A164"];
/** The Disneyland train's numbers for `n` cars: P503 ahead, P504 at the rear, the Q cars from Q503 on (four: the set P503-Q503+Q504-P504). */
export const mtrDrlNumbers = (n: number): string[] => ["P503", ...Array.from({ length: n - 2 }, (_, i) => `Q${503 + i}`), "P504"];
const LONE_NUMBER: Record<"refurbished" | "retro", Record<MtrCar, string>> = {
  refurbished: { aCar: "A164", bCar: "B456", cCar: "C169", dCar: "D602", pCar: "P503", qCar: "Q503" },
  retro: { aCar: "A161", bCar: "B442", cCar: "C161", dCar: "D601", pCar: "P503", qCar: "Q503" },
};

// --- the cars -------------------------------------------------------------------------------

/** A pantograph car's pantograph near its +X end; the raised collector reaches the game's contact wire, not the MTR's own line. */
const PANTOGRAPH_D = 3.2;
export const MTR_WIRE = RAIL_COLLECTOR_TOP;

/** One car facing +X: X(d) is d metres behind its body's +X end. */
function drawCar(coach: Coach, car: MtrCar, front: MtrFront, X: (d: number) => number, gangway: boolean, number: string): void {
  const m = coach.m;
  const cab = isCab(car);
  const p = profile(car);
  const lay = mtrLayout(car);
  const L = p.length;
  // the doors' leaf boxes, the doorways into the car's cabin (doors.ts)
  const leaves: SliceDoorway[] = [1, -1].flatMap((s) => lay.doors.map(([a, b]): SliceDoorway => ({ s, d0: a + SEAM, d1: b - SEAM, y0: DOOR_Y[0], y1: DOOR_Y[1] - 0.02 })));
  m.scope("body", () => {
    m.scope("shell", () => {
      const cut = leaves.map((o): SliceDoorway => ({ s: o.s, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
      drawShell(m, p, X, (d, k) => edgeMat(car, d, k), () => [[BOTTOM, FOLD, "lower"], [FOLD, isDisney(car) ? CANTRAIL_TOP : SHOULDER, "body"], [isDisney(car) ? CANTRAIL_TOP : SHOULDER, MTR_HEIGHT, "roof"]], cut);
    });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => drawSide(m, p, X, s, car, front, lay, number));
    const panes = [1, -1].flatMap((s) => [
      ...lay.windows.map(([a, b]): SliceDoorway => ({ s, d0: a + 0.065, d1: b - 0.065, y0: WIN[0], y1: WIN[1] })),
      ...lay.mickeys.map((d): SliceDoorway => ({ s, d0: d - MICKEY.r, d1: d + MICKEY.r, y0: MICKEY.y - MICKEY.r, y1: MICKEY.y + MICKEY.r })),
    ]);
    sliceCabin(m, p, X, cab ? 1.65 : 0, L, leaves, panes);
  });
  if (cab) {
    m.scope("cab end", () => drawFront(m, X, front));
    // the Disneyland cover hides the coupler but for its head folded away under the lip
    m.scope("front coupler", () => (front === "disney" ? block(m, "coupler", X(0.5), X(0.02), 0.42, 0.505, -0.13, 0.13) : centreCoupler(m, 1, X(0.9), X(-MTR_FRONT_COUPLER), COUPLER_Y)));
  } else m.scope("front end", () => { innerEnd(m, X, 1, 0, -MTR_GAP, gangway); m.scope("coupler", () => centreCoupler(m, 1, X(0.9), X(-MTR_GAP), COUPLER_Y)); });
  m.scope("rear end", () => { innerEnd(m, X, -1, L, L + MTR_GAP, gangway); m.scope("coupler", () => centreCoupler(m, -1, X(L - 0.9), X(L + MTR_GAP), COUPLER_Y)); });
  m.scope("roof equipment", () => {
    // a deck near each end; a pantograph car's front one stands behind the pantograph
    const units = hasPantograph(car) ? [6.6, L - 2.7] : [cab ? 3.2 : 2.7, L - 2.7];
    m.scope("air conditioning", () => units.forEach((d, i) => m.scope(`unit ${i + 1}`, () => aircon(m, X, d))));
    m.scope("ribs", () => roofRibs(m, X, cab ? CAB_JOIN : 0, L, hasPantograph(car) ? [...units, PANTOGRAPH_D] : units));
    if (hasPantograph(car))
      m.scope("pantographs", () => m.scope("pantograph", () => diamond(m, { xc: X(PANTOGRAPH_D), roofY: MTR_HEIGHT - 0.03, baseY: MTR_HEIGHT + 0.22, raised: true, raisedTop: MTR_WIRE })));
  });
  m.scope("running gear", () => {
    mtrBogies(car).forEach((d, i) => m.scope(`bogie ${i + 1}`, () => mtrBogie(coach, X(d), car !== "dCar")));
    m.scope("underframe", () => underframe(m, X, car));
  });
}

// --- the trains -----------------------------------------------------------------------------

export interface MtrSlot {
  car: MtrCar;
  number: string;
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The urban train's formations, front first: the 8-car formation A-C+D+B-C+D+C-A
 * shortened from its middle - the two A cars at the ends, a C car (the
 * pantograph) behind the leading A and ahead of the trailing one.
 */
export const MTR_FORMATIONS: Record<number, MtrCar[]> = {
  3: ["aCar", "cCar", "aCar"],
  4: ["aCar", "cCar", "cCar", "aCar"],
  5: ["aCar", "cCar", "dCar", "cCar", "aCar"],
  6: ["aCar", "cCar", "dCar", "bCar", "cCar", "aCar"],
  7: ["aCar", "cCar", "dCar", "bCar", "cCar", "cCar", "aCar"],
  8: ["aCar", "cCar", "dCar", "bCar", "cCar", "dCar", "cCar", "aCar"],
};
/** The Disneyland Resort Line's train of `n` (3 .. 8) cars: a P cab car at each end, Q cars between (four: P-Q+Q-P, as it ran). */
export const mtrDrlFormation = (n: number): MtrCar[] => ["pCar", ...Array<MtrCar>(n - 2).fill("qCar"), "pCar"];

/** Cars front to back with their numbers and spans lo..hi over the coupling planes, the train centred on x = 0, the last one turned. */
function lay(cars: MtrCar[], numbers: string[]): MtrSlot[] {
  const total = cars.reduce((t, car) => t + mtrLength(car), 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - mtrLength(car);
    const out = { car, number: numbers[i]!, lo, hi, turned: i === cars.length - 1 };
    hi = lo;
    return out;
  });
}

/** The urban train of `n` (3 .. 8) cars, each car's running number from the A164 set (its cars of each letter in order). */
export function mtrTrain(n: number): MtrSlot[] {
  const cars = MTR_FORMATIONS[n]!;
  const used: Record<string, number> = {};
  const numbers = cars.map((car, i) => {
    const letter = car[0]!.toUpperCase();
    if (car === "aCar") return i === 0 ? "A169" : "A164";
    const list = MTR_SET_NUMBERS.filter((x) => x.startsWith(letter));
    const k = used[letter] ?? 0;
    used[letter] = k + 1;
    return list[k] ?? `${letter}${Number(list[list.length - 1]!.slice(1)) + k}`;
  });
  return lay(cars, numbers);
}

/** The Disneyland line's train of `n` cars (default four: P503-Q503+Q504-P504). */
export const mtrDrlTrain = (n = 4): MtrSlot[] => lay(mtrDrlFormation(n), mtrDrlNumbers(n));

/** The bellows' cross-section between two cars (z, y). */
const BELLOWS: Array<[number, number]> = [[-0.8, 1.02], [0.8, 1.02], [0.8, 3.2], [0.7, 3.3], [-0.7, 3.3], [-0.8, 3.2]];
const MAX_BEND_DEG = 10;

function train(slots: MtrSlot[], livery: MtrLivery): MeshBuilder {
  const coach = new Coach(paletteOf(schemeOf(slots[0]!.car, livery)), 0);
  const m = coach.m;
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = mtrLength(slot.car);
    const X = (d: number) => cx + len / 2 - frontOffset(slot.car) - d;
    const number = livery === "retro" && slot.car === "aCar" ? (k === 0 ? "A162" : "A161") : slot.number;
    const draw = () => drawCar(coach, slot.car, mtrFront(slot.car, livery), X, false, number);
    return {
      // a cab car's face is its own coupling plane's side; an inner end 0.25 m inside the plane
      x0: slot.lo + MTR_GAP,
      x1: slot.hi - (k === 0 ? 0 : MTR_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, draw) : draw())),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

/** A train's `cars` cars: the Disneyland line's P-Q..Q-P, or the urban formation. */
const slotsOf = (livery: MtrLivery, cars: number): MtrSlot[] => (livery === "disneyland" ? mtrDrlTrain(cars) : mtrTrain(cars));

export function mtrMTrain(params?: ParamValues): MeshBuilder {
  const p = resolveOfferedParams(MTR_PARAMS, params);
  const livery = p.livery as MtrLivery;
  const unit = p.unit as MtrUnit;
  if (unit === "train") return train(slotsOf(livery, Number(p.cars)), livery);
  const car = mtrCarOf(unit, livery);
  const coach = new Coach(paletteOf(schemeOf(car, livery)), 0);
  const len = mtrLength(car);
  drawCar(coach, car, mtrFront(car, livery), (d) => len / 2 - frontOffset(car) - d, true, LONE_NUMBER[urban(livery)][car]);
  return coach.m;
}

// --- distant view ---------------------------------------------------------------------------

/** The distant model's budget: 100 triangles a car, 300 at most. */
export const MTR_LOD = 300;

function carLod(car: MtrCar, front: MtrFront, X: (d: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const cab = isCab(car);
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const L = bodyLength(car);
  const sideBands: LodBand[] = isDisney(car) ? [[BOTTOM, FOLD, "lower"], [FOLD, SHOULDER, "body"], [SHOULDER, MTR_HEIGHT, "roof"]] : [[BOTTOM, SHOULDER, "body"], [SHOULDER, MTR_HEIGHT, "roof"]];
  const hw: Array<readonly [number, number]> = [[BOTTOM, 1.44], [FOLD, W], [SHOULDER, W * LEAN], [3.5, 1.15], [MTR_HEIGHT, 0.5]];
  const flat = (d: number, hidden: boolean) => ({ tip: [[BOTTOM, X(d)]] as Array<readonly [number, number]>, ...(hidden ? { hidden: true } : {}) });
  const lay = mtrLayout(car);
  // the doors' panes and the windows between them run together into one band from afar
  const boxes = [
    ...lay.doors.map(([a, b]) => ({ x0: X(b - 0.1), x1: X(a + 0.1), y0: WIN[0], y1: WIN[1] })),
    ...lay.windows.map(([a, b]) => ({ x0: X(b), x1: X(a), y0: WIN[0], y1: WIN[1] })),
    ...lay.mickeys.map((d) => ({ x0: X(d + MICKEY.r), x1: X(d - MICKEY.r), y0: WIN[0], y1: WIN[1] })),
  ];
  const { depth } = FACE_CORNER[front];
  const rake = FACE_PROFILE[front];
  const facePaint: LodBand[] =
    front === "original" ? [[BOTTOM, 1.31, "cap"], [1.31, 1.64, "red"], [1.64, MTR_HEIGHT, "cap"]]
    : front === "disney" ? [[BOTTOM, 1.13, "cap"], [1.13, 1.34, "yellow"], [1.34, MTR_HEIGHT, "mask"]]
    : [[BOTTOM, 1.3, "cap"], [1.3, 1.63, "red"], [1.63, 3.14, "mask"], [3.14, MTR_HEIGHT, "cap"]];
  // the windscreens, reaching the corners, either side of the door (its own window on the Disneyland front)
  const [w0, w1] = front === "original" ? [0.78, 1.29] : front === "disney" ? [0.78, 1.22] : [0.72, 1.22];
  const screens: LodRect[] = [{ u: [-w1, -w0], y: [1.93, 3.05], mat: LOD_GLASS }, { u: [w0, w1], y: [1.93, 3.05], mat: LOD_GLASS }];
  if (front === "disney") screens.push({ u: [-0.44, 0.44], y: [1.93, 3.05], mat: LOD_GLASS });
  let body: UnitBody = {
    y0: BOTTOM,
    hw,
    side: sideBands,
    roof: "roof",
    front: cab
      ? {
          tip: [[BOTTOM, X(0)], [FOLD, X(rake[2]![1])], [3.5, X(rake[6]![1])], [MTR_HEIGHT, X(0.7)]],
          setback: [[BOTTOM, depth], [MTR_HEIGHT, depth]],
          paint: facePaint,
          windows: screens,
        }
      : flat(0, inside.front),
    rear: flat(L, inside.rear),
    ...(boxes.length ? { windows: sideGlass(boxes, 1) } : {}),
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const bogies = mtrBogies(car).map((d) => [T(X(d)), MTR_WHEELBASE / 2 + WHEEL_R + 0.2, ...(section !== undefined ? [section] : [])] as const);
  const parts: LodPart[] = [
    ...bogieParts(bogies as unknown as ReadonlyArray<readonly [number, number, number?]>, BOTTOM).map((part) => (!cab && section !== undefined ? { ...part, optional: 5 } : part)),
  ];
  return { body, parts };
}

/**
 * The M-Train for distant views (lodUnits.ts): the body's section, the sides and
 * the roof, the windows; a cab car's flat face with its rounded corners, its
 * front's paint and the windscreens; the bogies (no pantograph). A train keeps the full model's sections, 100 triangles a car, 300 at most.
 */
export function mtrMTrainLod(params?: ParamValues): MeshBuilder {
  const p = resolveOfferedParams(MTR_PARAMS, params);
  const livery = p.livery as MtrLivery;
  const unit = p.unit as MtrUnit;
  if (unit !== "train") {
    const car = mtrCarOf(unit, livery);
    const len = mtrLength(car);
    const { body, parts } = carLod(car, mtrFront(car, livery), (d) => len / 2 - frontOffset(car) - d, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette: paletteOf(schemeOf(car, livery)), bodies: [body], parts }, 100);
  }
  const slots = slotsOf(livery, Number(p.cars));
  const n = slots.length;
  const built = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = mtrLength(slot.car);
    return carLod(slot.car, mtrFront(slot.car, livery), (d) => cx + len / 2 - frontOffset(slot.car) - d, cx, slot.turned, k, slot.turned ? { front: false, rear: k > 0 } : { front: k > 0, rear: k < n - 1 });
  });
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({
      sections: [i, i + 1] as [number, number],
      front: slot.lo + MTR_GAP,
      rear: slots[i + 1]!.hi - MTR_GAP,
      profile: [[-0.8, 1.02], [0.8, 1.02], [0.8, 3.3], [-0.8, 3.3]] as Array<[number, number]>,
    })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: paletteOf(schemeOf(slots[0]!.car, livery)), bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(MTR_LOD, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/**
 * A, B, C, P and Q cars are motor cars with four 85 kW traction motors (340 kW);
 * D cars are trailers. 80 km/h in service, 1.0 m/s2. The car weights are
 * estimates (the sources publish none): 37 t a cab or pantograph car, 36 t B, 27 t D.
 */
const CAR_WEIGHT: Record<MtrCar, number> = { aCar: 37, bCar: 36, cCar: 37, dCar: 27, pCar: 37, qCar: 37 };
const CAR_POWER: Record<MtrCar, number> = { aCar: 340, bCar: 340, cCar: 340, dCar: 0, pCar: 340, qCar: 340 };
const sum = (cars: MtrCar[], t: Record<MtrCar, number>) => cars.reduce((a, car) => a + t[car], 0);

function mtrGame(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [];
  for (const livery of URBAN_LIVERIES) {
    const base: ParamValues = livery === "refurbished" ? {} : { livery };
    for (const unit of ["bCar", "cCar", "dCar"] as const) variants.push({ params: { ...base, unit }, weight: CAR_WEIGHT[unit], power: CAR_POWER[unit] });
    for (const n of MTR_CARS) {
      const cars = MTR_FORMATIONS[n]!;
      variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), ...base, unit: "train" }, weight: sum(cars, CAR_WEIGHT), power: sum(cars, CAR_POWER) });
    }
  }
  // the Disneyland livery's P car is as the A car (the default's figures); its Q car and its train of every length
  variants.push({ params: { unit: "cCar", livery: "disneyland" }, weight: CAR_WEIGHT.qCar, power: CAR_POWER.qCar });
  for (const n of MTR_CARS) {
    const cars = mtrDrlFormation(n);
    variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train", livery: "disneyland" }, weight: sum(cars, CAR_WEIGHT), power: sum(cars, CAR_POWER) });
  }
  return { weight: CAR_WEIGHT.aCar, power: CAR_POWER.aCar, maxspeed: 80, accel: null, variants };
}

export const MTR_M_TRAIN_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-mtr-m-train", game: mtrGame(), title: "MTR M-Train", build: mtrMTrain, buildLod: mtrMTrainLod, lodTriangles: MTR_LOD, params: MTR_PARAMS, catalog: EMU_CATALOG, references: "mtr-m-train" },
];
