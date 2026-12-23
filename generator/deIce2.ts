// The ICE 2 (DB class 402 power car, 805 - 807 intermediate cars, 808 driving trailer; Siemens, AEG,
// Adtranz, Duewag and LHB 1996): a half train of one power car, six coaches and a driving trailer.
// The cars are drawn in deIce2Car.ts behind the head of deIce2Nose.ts, which the power car and the
// driving trailer share, from the photographs in assets/db-ice2/ (SOURCES.md).
// `unit` `train` is the whole push-pull set, articulated: `cars` (2 .. 8) vehicles, the power car
// leading, coaches between and the driving trailer turned at the rear (dbIce2Train).
// Registered in deUnits.ts. See docs/models/germany-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { Coach } from "./csdCoachParts.ts";
import { drawIce2Car, ICE2_LENGTH, ICE2_PALETTE, ICE2_WALLS, ice2CarShape, type Ice2Unit } from "./deIce2Car.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { iceArticulated, iceCarLod, iceSlots, iceTrainLod, ICE_TRAIN_PALETTE, type IcePlace, type IceSlot } from "./ice1.ts";
import { fitUnit } from "./lodUnits.ts";

/** The train's vehicle counts: the power car and the driving trailer, alone or with up to six coaches between them. */
export const ICE2_MIN_CARS = 2;
export const ICE2_MAX_CARS = 8;

export const ICE2_PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { powerCar: "Power car", coach: "Coach", drivingTrailer: "Driving trailer", train: "Full train" }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: ICE2_MAX_CARS - ICE2_MIN_CARS + 1 }, (_, i) => [String(i + ICE2_MIN_CARS), `${i + ICE2_MIN_CARS} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
  },
];

/**
 * The vehicles of an ICE 2 of `n` (2 .. 8), front first: the power car, n - 2
 * coaches and the driving trailer turned at the rear, its cab leading the other
 * way (the push-pull half train; the power car and the driving trailer alone are
 * the shortest set that runs).
 */
export function dbIce2Train(n: number): IceSlot<Ice2Unit>[] {
  if (!Number.isInteger(n) || n < ICE2_MIN_CARS || n > ICE2_MAX_CARS) throw new Error(`ICE 2: no ${n}-car train`);
  return iceSlots<Ice2Unit>(["powerCar", ...Array.from({ length: n - 2 }, (): Ice2Unit => "coach"), "drivingTrailer"], (car) => ICE2_LENGTH[car]);
}

const walls = (slot: IceSlot<Ice2Unit>): readonly [number, number] => ICE2_WALLS[slot.car];

export function dbIce2(v?: ParamValues): MeshBuilder {
  const p = resolveParams(ICE2_PARAMS, v);
  if (p.unit === "train") {
    const m = new Coach({ ...ICE2_PALETTE, ...ICE_TRAIN_PALETTE }, 0).m;
    return iceArticulated(m, dbIce2Train(Number(p.cars)), walls, (slot) => drawIce2Car(m, slot.car, true));
  }
  const { m } = new Coach(ICE2_PALETTE, 0);
  drawIce2Car(m, p.unit as Ice2Unit);
  return m;
}
/** A car for distant views, alone or in a train; both heads keep their front and bogies there. */
const carLod = (unit: Ice2Unit, place?: IcePlace) => iceCarLod((T) => ice2CarShape(unit, T), unit !== "coach", place);
export function dbIce2Lod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(ICE2_PARAMS, v);
  if (p.unit === "train") return iceTrainLod(ICE2_PALETTE, dbIce2Train(Number(p.cars)), walls, (slot, k) => carLod(slot.car, { cx: (slot.lo + slot.hi) / 2, turned: slot.turned, section: k }));
  const { body, parts } = carLod(p.unit as Ice2Unit);
  return fitUnit({ palette: ICE2_PALETTE, bodies: [body], parts }, 100);
}

/** Each car's weight (t) and power (kW): the 402 power car, a coach, the driving trailer. */
const ICE2_CAR: Record<Ice2Unit, { weight: number; power: number }> = { powerCar: { weight: 78, power: 4800 }, coach: { weight: 53, power: 0 }, drivingTrailer: { weight: 50, power: 0 } };

const ICE2_GAME: GameProperties = {
  ...ICE2_CAR.powerCar, maxspeed: 280, accel: null,
  variants: [
    { params: { unit: "coach" }, ...ICE2_CAR.coach },
    { params: { unit: "drivingTrailer" }, ...ICE2_CAR.drivingTrailer },
    // a train: its cars added up; the default four cars named by the unit alone
    ...Array.from({ length: ICE2_MAX_CARS - ICE2_MIN_CARS + 1 }, (_, i) => {
      const slots = dbIce2Train(i + ICE2_MIN_CARS);
      const params: ParamValues = slots.length === 4 ? { unit: "train" } : { cars: String(slots.length), unit: "train" };
      return { params, weight: slots.reduce((t, s) => t + ICE2_CAR[s.car].weight, 0), power: slots.reduce((t, s) => t + ICE2_CAR[s.car].power, 0) };
    }),
  ],
};

export const ICE2_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-db-ice2", title: "ICE 2", build: dbIce2, buildLod: dbIce2Lod, lodTriangles: 500, params: ICE2_PARAMS, catalog: EMU_CATALOG, references: "db-ice2", game: ICE2_GAME,
};
