// The ICE 1, Deutsche Bahn's first high-speed train (1989-1993): one design
// `proc-vehicle-ice-1` whose `unit` picks the car - the class 401 power car with its cab
// at +X (the default), an intermediate coach, or the class 804 restaurant car
// with its raised roof. The cars are drawn in ice1Cars.ts behind the nose of
// ice1Face.ts, from the photographs in assets/ice-1. `unit` `train` is the whole
// train, articulated: `cars` (3 .. 8) vehicles, a power car at each end (the rear
// one turned), coaches between them and the restaurant car in the middle from
// five cars (ice1Train). See docs/models/foreign-units.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Pt } from "./csdCoachParts.ts";
import { drawIce1Coach, drawIce1Power, ICE1_LENGTH, ICE1_PALETTE, ice1CarShape } from "./ice1Cars.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { fitUnit, shiftBody, skirtParts, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import type { LodPart, LodSections } from "./lodKit.ts";

/** One car of the ICE 1. */
export type Ice1Unit = "powerCar" | "coach" | "restaurant";
/** What the design builds: one car, or the whole train. */
export type Ice1Selection = Ice1Unit | "train";

/** The train's vehicle counts: two power cars and one to six cars between them. */
export const ICE1_MIN_CARS = 3;
export const ICE1_MAX_CARS = 8;

export const ICE1_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    powerCar: "Power car",
    coach: "Coach",
    restaurant: "Restaurant car",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: ICE1_MAX_CARS - ICE1_MIN_CARS + 1 }, (_, i) => [String(i + ICE1_MIN_CARS), `${i + ICE1_MIN_CARS} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
  },
];

export function ice1Length(unit: Ice1Unit): number {
  return ICE1_LENGTH[unit];
}

/**
 * The ICE 1 for distant views (lodUnits.ts): one car (ice1CarLod), or the
 * whole train with the full model's sections and a plain bellows over each
 * joint, 100 triangles a car and 500 at most.
 */
export function ice1Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(ICE1_PARAMS, params);
  const unit = p.unit as Ice1Selection;
  if (unit === "train") {
    const slots = ice1Train(Number(p.cars));
    return iceTrainLod(ICE1_PALETTE, slots, (slot) => ICE1_WALLS[slot.car], (slot, k) => ice1CarLod(slot.car, { cx: (slot.lo + slot.hi) / 2, turned: slot.turned, section: k }));
  }
  const { body, parts } = ice1CarLod(unit);
  return fitUnit({ palette: ICE1_PALETTE, bodies: [body], parts }, 100);
}

/** A car's place in a distant train: its centre, whether it is turned, its section. */
export interface IcePlace { cx: number; turned: boolean; section: number }
/** What a distant car is made of: its body, its bogies and roof, its belly's lower line (placed by T) and half width. */
export interface IceFar { body: UnitBody; running: LodPart[]; roof: LodPart[]; belly: Pt[]; half: number }

/** An ICE 1 car for distant views (ice1CarShape, ice1Cars.ts), alone or in a train. */
export function ice1CarLod(unit: Ice1Unit, place?: IcePlace): { body: UnitBody; parts: LodPart[] } {
  return iceCarLod((T) => ice1CarShape(unit, T), unit === "powerCar", place);
}

/**
 * A car of an ICE 1 or ICE 2 for distant views from its `shape`, its parts placed by T. Centred
 * on x = 0 facing +X; in a train (`place`) moved to its centre cx, turned there when `turned`, in
 * its section with its inner ends hidden under the bellows (all but a `head`'s front) and an
 * intermediate car's bogies the first to give way.
 */
export function iceCarLod(shape: (T: (x: number) => number) => IceFar, head: boolean, place?: IcePlace): { body: UnitBody; parts: LodPart[] } {
  // car x to model x: the car's place in a train
  const { body, running, roof, belly, half } = shape((x) => (!place ? x : place.turned ? place.cx - x : place.cx + x));
  const parts: LodPart[] = [
    ...(place && !head ? running.map((q) => ({ ...q, optional: 5 })) : running),
    ...skirtParts(belly, 0.5, half, "skirt"),
    ...roof,
  ];
  if (!place) return { body, parts };
  const inner: UnitBody = { ...body, rear: { ...body.rear, hidden: true }, ...(head ? {} : { front: { ...body.front, hidden: true } }), section: place.section };
  const moved = shiftBody(inner, place.cx);
  return { body: place.turned ? turnBody(moved, place.cx) : moved, parts: parts.map((q) => ({ ...q, section: place.section })) };
}

export function ice1(params?: ParamValues): MeshBuilder {
  const p = resolveParams(ICE1_PARAMS, params);
  const unit = p.unit as Ice1Selection;
  if (unit === "train") {
    const coach = new Coach({ ...ICE1_PALETTE, ...ICE_TRAIN_PALETTE }, 0);
    return iceArticulated(coach.m, ice1Train(Number(p.cars)), (slot) => ICE1_WALLS[slot.car], (slot) => drawIce1Car(coach.m, slot.car, true));
  }
  const { m } = new Coach(ICE1_PALETTE, 0);
  drawIce1Car(m, unit, false);
  return m;
}

/**
 * A car of the ICE 1 drawn into `m`, centred on x = 0 facing +X; in a train (`inTrain`)
 * it leaves out its gangway frames, which the joints' bellows replace, and keeps its couplers.
 */
export function drawIce1Car(m: MeshBuilder, unit: Ice1Unit, inTrain: boolean): void {
  if (unit === "powerCar") drawIce1Power(m, inTrain);
  else drawIce1Coach(m, unit, inTrain);
}

// --- the train ------------------------------------------------------------------------------

/** A vehicle of an ICE train: its kind, its span lo..hi over its coupling planes (model x) and whether it is turned. */
export interface IceSlot<C extends string> {
  car: C;
  lo: number;
  hi: number;
  turned: boolean;
}

/** Cars laid out front to back over their coupling planes, the train centred on x = 0, the last one turned. */
export function iceSlots<C extends string>(cars: readonly C[], length: (car: C) => number): IceSlot<C>[] {
  let hi = cars.reduce((t, car) => t + length(car), 0) / 2;
  return cars.map((car, i) => {
    const lo = hi - length(car);
    const out = { car, lo, hi, turned: i === cars.length - 1 };
    hi = lo;
    return out;
  });
}

/**
 * The vehicles of an ICE 1 of `n` (3 .. 8), front first: a power car at each
 * end (the rear one turned) and coaches between them, the restaurant car in the
 * middle of them from five cars (the prototype's runs it mid-train).
 */
export function ice1Train(n: number): IceSlot<Ice1Unit>[] {
  if (!Number.isInteger(n) || n < ICE1_MIN_CARS || n > ICE1_MAX_CARS) throw new Error(`ICE 1: no ${n}-car train`);
  const k = n - 2;
  const middle = Array.from({ length: k }, (_, i): Ice1Unit => (k >= 3 && i === Math.floor(k / 2) ? "restaurant" : "coach"));
  return iceSlots<Ice1Unit>(["powerCar", ...middle, "powerCar"], ice1Length);
}

/** Each car's end walls inside its front and rear coupling planes (m): the power car's rear wall, the coaches' two. */
export const ICE1_WALLS: Record<Ice1Unit, readonly [front: number, rear: number]> = { powerCar: [0, 0.05], coach: [0.15, 0.15], restaurant: [0.15, 0.15] };

/** What a train adds to its cars' materials: the black rubber bellows over each joint. */
export const ICE_TRAIN_PALETTE: Record<string, MaterialSpec> = { bellows: { color: "#1c1c1e", roughness: 0.95 } };
/** The hinge between two cars: on the coupling plane at the couplers' height. */
export const ICE_HINGE_Y = 1.0;
/** The bellows between two cars: a ribbed ring of nearly the bodies' own outline (assets/ice-1/photo-bordrestaurant.jpg), and a plain one from afar. */
const mirrored = (half: Array<[number, number]>): Array<[number, number]> => [...half.map(([z, y]): [number, number] => [-z, y]).reverse(), ...half];
const ICE_BELLOWS = mirrored([[1.1, 0.42], [1.4, 0.72], [1.43, 1.0], [1.43, 1.8], [1.38, 2.6], [1.33, 3.05], [1.22, 3.32], [1.05, 3.5], [0.75, 3.63]]);
const ICE_BELLOWS_FAR = mirrored([[1.36, 0.6], [1.2, 3.4]]);
const ICE_MAX_BEND_DEG = 10;
/** The distant model's budget for the longest trains: 100 triangles a car, 500 at most. */
export const ICE_TRAIN_LOD = 500;

/** Each section's body span: from its rear wall to its front wall (a turned car's walls swapped). */
function iceSpans<C extends string>(slots: readonly IceSlot<C>[], walls: (slot: IceSlot<C>) => readonly [number, number]): Array<[x0: number, x1: number]> {
  return slots.map((slot) => {
    const [f, r] = walls(slot);
    const [front, rear] = slot.turned ? [r, f] : [f, r];
    return [slot.lo + rear, slot.hi - front];
  });
}

/**
 * An ICE train as one articulated vehicle (articulate, tramKit.ts): each car a
 * section hinged at the coupling plane ahead of it, riding on its own two
 * bogies, a bellows over the gap between two bodies. `draw(slot)` draws a car
 * centred on x = 0 facing +X; it is moved to its place and the last car turned.
 */
export function iceArticulated<C extends string>(m: MeshBuilder, slots: readonly IceSlot<C>[], walls: (slot: IceSlot<C>) => readonly [number, number], draw: (slot: IceSlot<C>) => void, profile = ICE_BELLOWS): MeshBuilder {
  const spans = iceSpans(slots, walls);
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const placed = () => m.moved(([x, y, z]) => [x + cx, y, z], () => draw(slot));
    return { x0: spans[k]![0], x1: spans[k]![1], draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, placed) : placed())) };
  });
  articulate({ m }, sections, ICE_HINGE_Y, { profile, folds: 4, depth: 0.03 }, ICE_MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

/** An ICE train's distant model: `car(slot, k)` each car's body and parts in its place, the sections and joints of the full model. */
export function iceTrainLod<C extends string>(palette: Record<string, MaterialSpec>, slots: readonly IceSlot<C>[], walls: (slot: IceSlot<C>) => readonly [number, number], car: (slot: IceSlot<C>, k: number) => { body: UnitBody; parts: LodPart[] }, profile = ICE_BELLOWS_FAR): MeshBuilder {
  const built = slots.map(car);
  const spans = iceSpans(slots, walls);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, ICE_HINGE_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: spans[i]![0], rear: spans[i + 1]![1], profile })),
    maxBendDeg: ICE_MAX_BEND_DEG,
  };
  return fitUnit({ palette, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(ICE_TRAIN_LOD, 100 * slots.length));
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
/** Each car's weight (t) and power (kW): the design's figures for the power car, a coach and the restaurant car. */
const ICE1_CAR: Record<Ice1Unit, { weight: number; power: number }> = { powerCar: { weight: 78, power: 9600 }, coach: { weight: 53, power: 0 }, restaurant: { weight: 58, power: 0 } };

const ICE_1_GAME: GameProperties = {
  ...ICE1_CAR.powerCar,
  maxspeed: 280,
  accel: null,
  variants: [
    { params: { unit: "coach" }, ...ICE1_CAR.coach },
    { params: { unit: "restaurant" }, ...ICE1_CAR.restaurant },
    // a train: its cars added up; the default four cars named by the unit alone
    ...Array.from({ length: ICE1_MAX_CARS - ICE1_MIN_CARS + 1 }, (_, i) => {
      const slots = ice1Train(i + ICE1_MIN_CARS);
      const params: ParamValues = slots.length === 4 ? { unit: "train" } : { cars: String(slots.length), unit: "train" };
      return { params, weight: slots.reduce((t, s) => t + ICE1_CAR[s.car].weight, 0), power: slots.reduce((t, s) => t + ICE1_CAR[s.car].power, 0) };
    }),
  ],
};

export const ICE1_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-ice-1", game: ICE_1_GAME, title: "ICE 1", build: ice1, buildLod: ice1Lod, lodTriangles: ICE_TRAIN_LOD, params: ICE1_PARAMS, catalog: EMU_CATALOG, references: "ice-1" },
];
