// Taipei Metro C301: the first cars of Taipei's high-capacity metro (Kawasaki with Union Rail Car, 1992-1994, in
// service on the Tamsui line from 28 March 1997), 22 trains of two three-car sets: a driving motor car 1xxx, a
// trailer 2xxx and an intermediate motor car 3xxx, whose far end is a flat masked end with lamps and a coupler.
// One design whose `unit` picks the driving motor car (the default, car 1034 as photographed before the
// refurbishment), the intermediate motor car, the trailer between them, or the train of 3 .. 6 cars, articulated:
// walk-through within a set, two sets coupled end to end. The current comes from a third rail: there is no pantograph.
//
// The bodies, sides, roofs and running gear are in taipeiC301Body.ts, the cab front in taipeiC301Face.ts, both
// with their measurements. See docs/models/taipei-c301.md.

import { MeshBuilder } from "./meshBuilder.ts";
import { resolveOfferedParams } from "./paramOffers.ts";
import type { GameProperties, ParamSpec, ParamValues, ProceduralDesign } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { METRO_CATALOG } from "./metro.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodRect, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import {
  type At, BAND, BELLOWS_WALL, BODY_LENGTH, bogieCentres, BOTTOM, type C301Car, COUPLER_Y, doorCentres, drawCar, FRONT_BAND, FRONT_COUPLER, HALF_GAP, HEIGHT, isCab, JOIN, PALETTE,
  SET_COUPLER, SHOULDER, sideZ, WHEELBASE, WHEEL_R, windowSpans, W, FOLD,
} from "./taipeiC301Body.ts";
import { drawFront, drawSetEnd, FACE_PROFILE } from "./taipeiC301Face.ts";

export { SET_COUPLER, BODY_LENGTH, BOGIE_CENTRES, bogieCentres, doorCentres, FRONT_COUPLER, HALF_GAP, HEIGHT, WHEELBASE, windowSpans, W } from "./taipeiC301Body.ts";
export type { C301Car } from "./taipeiC301Body.ts";

export type C301Unit = "endCar" | "motorCar" | "middleCar" | "train";
const CAR_OF = (unit: C301Unit): C301Car => (unit === "motorCar" ? "m2" : unit === "middleCar" ? "t" : "dm1");
export const C301_CARS = [3, 4, 5, 6];

export const TAIPEI_C301_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", motorCar: "Motor car", middleCar: "Middle car", train: "Full train" }),
  { name: "cars", title: "Cars", default: "3", when: { name: "unit", values: ["train"] }, values: C301_CARS.map((n) => ({ value: String(n), title: `${n} cars` })) },
];

/** A car's leading coupling plane ahead of its body: the front or set-end coupler's face, or half the gap to the next car. */
const frontOffset = (car: C301Car): number => (isCab(car) ? FRONT_COUPLER : car === "m2" ? SET_COUPLER : HALF_GAP);
/** Length over the coupling planes. */
export const c301Length = (car: C301Car): number => BODY_LENGTH[car] + HALF_GAP + frontOffset(car);

/** A car of a formation; `turned` faces it to the rear. */
export interface C301Place { car: C301Car; turned: boolean }
/**
 * The formations: three cars, one set as it ran on the Xinbeitou branch; six, two sets with their flat ends
 * coupled, the usual train; four and five, the same two sets without both trailers or one.
 */
export function c301Formation(n: number): C301Place[] {
  const head: C301Car[] = n >= 5 || n === 3 ? ["dm1", "t", "m2"] : ["dm1", "m2"], tail: C301Car[] = n === 3 ? [] : n === 6 ? ["m2", "t", "dm1"] : ["m2", "dm1"];
  // the flat end of an intermediate motor car looks away from its own set's cab
  return [...head.map((car): C301Place => ({ car, turned: car === "m2" })), ...tail.map((car): C301Place => ({ car, turned: car !== "m2" }))];
}
/** The numbers of the photographed set. */
const LONE_NUMBER: Record<C301Car, string> = { dm1: "1034", t: "2034", m2: "3034" };

function wholeCar(m: MeshBuilder, X: At, car: C301Car, number: string, gangway: boolean): void {
  drawCar(m, X, car, number, gangway);
  if (isCab(car)) m.scope("cab end", () => drawFront(m, X));
  if (car === "m2") m.scope("set end", () => drawSetEnd(m, X));
}

export interface C301Slot { car: C301Car; number: string; lo: number; hi: number; turned: boolean }
/** A train's cars front to back over their coupling planes, centred on x = 0; numbered as sets 034 and 033. */
export function c301Train(n: number): C301Slot[] {
  const places = c301Formation(n), total = places.reduce((t, p) => t + c301Length(p.car), 0), first = n === 4 ? 2 : 3;
  let hi = total / 2;
  return places.map((p, i) => {
    const lo = hi - c301Length(p.car), slot = { car: p.car, number: `${LONE_NUMBER[p.car].slice(0, 3)}${i < first ? 4 : 3}`, lo, hi, turned: p.turned };
    hi = lo;
    return slot;
  });
}
/** The coupling plane's distance from the car's body at the train's leading (or rear) side of the slot. */
const inset = (slot: C301Slot, leading: boolean): number => (leading === slot.turned ? HALF_GAP : frontOffset(slot.car));
/** The joint between the two sets' flat ends, if the train has one. */
const setJoint = (slots: readonly C301Slot[]): number => slots.findIndex((slot, i) => i + 1 < slots.length && slot.car === "m2" && slots[i + 1]!.car === "m2");

const BELLOWS: Array<[number, number]> = BELLOWS_WALL.map((p): [number, number] => [p[0], p[1]]);
/** The hoses under the couplers between two sets, which have no gangway. */
const HOSES: Array<[number, number]> = [[-0.12, 0.4], [0.12, 0.4], [0.12, 0.5], [-0.12, 0.5]];
const MAX_BEND_DEG = 10;

export function taipeiC301(params?: ParamValues): MeshBuilder {
  const p = resolveOfferedParams(TAIPEI_C301_PARAMS, params), unit = p.unit as C301Unit, m = new MeshBuilder(PALETTE);
  if (unit !== "train") {
    const car = CAR_OF(unit), len = c301Length(car);
    wholeCar(m, (d) => len / 2 - frontOffset(car) - d, car, LONE_NUMBER[car], true);
    return m;
  }
  const slots = c301Train(Number(p.cars));
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2, len = slot.hi - slot.lo;
    const draw = (): void => wholeCar(m, (d) => cx + len / 2 - frontOffset(slot.car) - d, slot.car, slot.number, false);
    return { x0: slot.lo + inset(slot, false), x1: slot.hi - inset(slot, true), draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, draw) : draw())) };
  });
  const sets = setJoint(slots);
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 5, depth: 0.05, ...(sets >= 0 ? { others: [{ joint: sets, profile: HOSES }] } : {}) }, MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

// ---------------------------------------------------------------------------
// distant view

function carLod(car: C301Car, X: At, cx: number, turned: boolean, section: number | undefined, hidden: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const cab = isCab(car), L = BODY_LENGTH[car];
  const flat = (d: number, hide: boolean) => ({ tip: [[BOTTOM, X(d)]] as Array<readonly [number, number]>, ...(hide ? { hidden: true } : {}) });
  const set = car === "m2";
  const sides: LodBand[] = [[BOTTOM, BAND[0], "steelSide"], [BAND[0], BAND[1], "blue"], [BAND[1], SHOULDER, "steelSide"], [SHOULDER, HEIGHT, "roof"]];
  const front: LodBand[] = [[BOTTOM, FRONT_BAND[0], "cap"], [FRONT_BAND[0], FRONT_BAND[1], "blue"], [FRONT_BAND[1], 1.8, "cap"], [1.8, 3.38, "mask"], [3.38, HEIGHT, "roof"]];
  const setPaint: LodBand[] = [[BOTTOM, BAND[0], "cap"], [BAND[0], BAND[1], "blue"], [BAND[1], 1.96, "cap"], [1.96, 3.4, "mask"], [3.4, HEIGHT, "roof"]];
  const screens: LodRect[] = [{ u: [-1.34, -0.72], y: [2.03, 2.85], mat: LOD_GLASS }, { u: [0.72, 1.34], y: [2.03, 2.85], mat: LOD_GLASS }];
  const boxes = [
    ...doorCentres(car).flatMap((d) => [{ x0: X(d + 0.7), x1: X(d + 0.24), y0: 2.1, y1: 2.93 }, { x0: X(d - 0.24), x1: X(d - 0.7), y0: 2.1, y1: 2.93 }]),
    ...windowSpans(car).map(([a, b]) => ({ x0: X(b), x1: X(a), y0: 2.1, y1: 2.95 })),
  ];
  const at = (y: number): number => { let d = 0; for (const q of FACE_PROFILE) if (q[0] <= y) d = q[1]; return d; };
  let body: UnitBody = {
    y0: BOTTOM, hw: [[BOTTOM, W], [FOLD, W], [SHOULDER, sideZ(SHOULDER)], [3.3, 1.4], [HEIGHT, 0.5]], side: sides, roof: "roof",
    front: cab ? { tip: [[BOTTOM, X(0.05)], [1.67, X(0)], [3.36, X(at(3.36))], [HEIGHT, X(JOIN)]], setback: [[BOTTOM, 0.3], [SHOULDER, 0.3], [HEIGHT, 0.1]], paint: front, windows: screens }
      : set ? { tip: [[BOTTOM, X(0)]], paint: setPaint, windows: [{ u: [-0.22, 0.38], y: [2.09, 2.82], mat: LOD_GLASS }] } : flat(0, hidden.front),
    rear: flat(L, hidden.rear), windows: sideGlass(boxes, 1), ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const T = (x: number): number => (turned ? 2 * cx - x : x);
  const spots: Array<readonly [number, number, number?]> = bogieCentres(car).map((d) => (section === undefined ? [T(X(d)), WHEELBASE / 2 + WHEEL_R + 0.1] : [T(X(d)), WHEELBASE / 2 + WHEEL_R + 0.1, section]));
  return { body, parts: bogieParts(spots, BOTTOM).map((part) => (!cab && section !== undefined ? { ...part, optional: 5 } : part)) };
}

export const C301_LOD = 300;
/** The C301 for distant views: the section with its paint and window band, the raked masked front, the bogies; a train keeps its sections. */
export function taipeiC301Lod(params?: ParamValues): MeshBuilder {
  const p = resolveOfferedParams(TAIPEI_C301_PARAMS, params), unit = p.unit as C301Unit;
  if (unit !== "train") {
    const car = CAR_OF(unit), len = c301Length(car);
    const one = carLod(car, (d) => len / 2 - frontOffset(car) - d, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette: PALETTE, bodies: [one.body], parts: one.parts }, 100);
  }
  const slots = c301Train(Number(p.cars)), n = slots.length, sets = setJoint(slots);
  const built = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    // an end behind the bellows is not drawn
    return carLod(slot.car, (d) => slot.hi - frontOffset(slot.car) - d, cx, slot.turned, k, { front: slot.car === "t", rear: true });
  });
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({ sections: [i, i + 1] as [number, number], front: slot.lo + inset(slot, false), rear: slots[i + 1]!.hi - inset(slots[i + 1]!, true), profile: i === sets ? HOSES : ([[-1.25, 1.03], [1.25, 1.03], [1.25, 3.2], [0.6, 3.45], [-0.6, 3.45], [-1.25, 3.2]] as Array<[number, number]>) })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(C301_LOD, 100 * n));
}

// ---------------------------------------------------------------------------

/** 39.5 t a motor car with four 145 kW motors, 34 t a trailer; 80 km/h in service, 1 m/s2. */
const WEIGHT: Record<C301Car, number> = { dm1: 39.5, t: 34, m2: 39.5 };
const POWER: Record<C301Car, number> = { dm1: 580, t: 0, m2: 580 };
function game(): GameProperties {
  const sum = (cars: C301Place[], t: Record<C301Car, number>): number => cars.reduce((a, p) => a + t[p.car], 0);
  return {
    weight: WEIGHT.dm1, power: POWER.dm1, maxspeed: 80, accel: 1,
    variants: [{ params: { unit: "middleCar" }, weight: WEIGHT.t, power: POWER.t }, ...C301_CARS.map((n) => ({ params: { unit: "train", ...(n === 3 ? {} : { cars: String(n) }) }, weight: sum(c301Formation(n), WEIGHT), power: sum(c301Formation(n), POWER) }))],
  };
}

export const TAIPEI_C301: ProceduralDesign[] = [
  { id: "proc-vehicle-taipei-c301", title: "Taipei Metro C301", build: taipeiC301, buildLod: taipeiC301Lod, lodTriangles: C301_LOD, params: TAIPEI_C301_PARAMS, game: game(), catalog: METRO_CATALOG, loadingGauge: "us", references: "taipei-c301" },
];
