// The MTR Airport Express train, the Adtranz-CAF electric unit of Hong Kong's Lantau Airport
// Railway (built 1996-1997 at Beasain, in service since 1998): one design
// `proc-vehicle-mtr-airport-express` whose `unit` picks the car. The end car (the default) is the K
// luggage car - blank sides, five wide door pairs - as it leads the train on most photographs; the
// middle car is an intermediate passenger car; the train (2 .. 8 cars; the line runs eight, seven
// until 2005) has the K car in front and the E car, the same cab with windows, turned at the rear.
//
// Published figures (assets/mtr-airport-express/SOURCES.md): the end cars 24.6 m and the intermediate
// cars 22.5 m long (184.2 m for eight), 3,096 mm wide, 3.7 m high without the pantograph; 1,500 V DC
// overhead; 24 traction motors of 265 kW (6.36 MW) in six motor cars; 135 km/h in service. The cars are
// in mtrAirportExpressBody.ts, the cab bonnet in mtrAirportExpressFace.ts, both with their
// measurements. See docs/models/mtr-airport-express.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { centreCoupler, EMU_CATALOG, enumParam } from "./emuParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodRect, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import {
  AEL_GAP, AEL_PALETTE, bodyLength, bogiesOf, BAND, BELLY, carLength, CROWN, drawBody, drawBogie, drawRoof, FOOT, FOOT_W, frontOffset, innerEnd, isCab, layoutOf, LEAN,
  PANTOGRAPH_D, SEAM_W, SEAM_Y, SHOULDER, TEAL_TOP, underframe, W, WHEEL_R, WHEELBASE, type AelCar,
} from "./mtrAirportExpressBody.ts";
import { AEL_PLAN, AEL_PROFILE, drawFront, MASK } from "./mtrAirportExpressFace.ts";

export { AEL_END_LENGTH, AEL_MID_LENGTH } from "./mtrAirportExpressBody.ts";

/** The train's car counts. */
const CARS = [2, 3, 4, 5, 6, 7, 8];
const PARAMS: ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car", middleCar: "Middle car", train: "Full train" }),
  { ...enumParam("cars", "Cars", Object.fromEntries(CARS.map((n) => [String(n), `${n} cars`]))), default: "4", when: { name: "unit", values: ["train"] } },
];

/** Set 01 (photo-e101-k401): its two end cars' numbers. An intermediate car's is not legible on any photograph, so it carries a plain white mark. */
export const AEL_NUMBERS: Record<AelCar, string> = { kCar: "K401", eCar: "E101", middleCar: "" };
const COUPLER_Y = 0.6;

/** One car facing +X: X(d) is d metres behind its body's +X end (a cab's tip). */
function drawCar(coach: Coach, car: AelCar, X: (d: number) => number, gangway: boolean): void {
  const m = coach.m;
  const L = bodyLength(car);
  m.scope("body", () => drawBody(m, X, car, AEL_NUMBERS[car]));
  if (isCab(car)) m.scope("cab end", () => drawFront(m, X));
  else m.scope("front end", () => { innerEnd(m, X, 1, 0, -AEL_GAP, gangway); m.scope("coupler", () => centreCoupler(m, 1, X(0.9), X(-AEL_GAP), COUPLER_Y)); });
  m.scope("rear end", () => { innerEnd(m, X, -1, L, L + AEL_GAP, gangway); m.scope("coupler", () => centreCoupler(m, -1, X(L - 0.9), X(L + AEL_GAP), COUPLER_Y)); });
  m.scope("roof equipment", () => {
    drawRoof(m, X, car);
    // both end cars raise theirs, over the well near the inner end
    if (isCab(car)) m.scope("pantographs", () => m.scope("pantograph", () => singleArm(m, { xc: X(PANTOGRAPH_D), roofY: CROWN + 0.02, baseY: CROWN + 0.18, h: 1, raised: true })));
  });
  m.scope("running gear", () => {
    bogiesOf(car).forEach((d, i) => m.scope(`bogie ${i + 1}`, () => drawBogie(coach, X(d))));
    m.scope("underframe", () => underframe(m, X, car));
  });
}

interface Slot { car: AelCar; lo: number; hi: number; turned: boolean }

/** The train of `n` cars, centred on x = 0: the K car ahead, the E car turned at the rear. */
export function aelTrain(n: number): Slot[] {
  const cars: AelCar[] = ["kCar", ...Array.from({ length: n - 2 }, (): AelCar => "middleCar"), "eCar"];
  let hi = cars.reduce((t, car) => t + carLength(car), 0) / 2;
  return cars.map((car, i) => {
    const lo = hi - carLength(car);
    const out: Slot = { car, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** The bellows' cross-section between two cars (z, y). */
const BELLOWS: Array<[number, number]> = [[-1.12, 0.96], [1.12, 0.96], [1.16, 3.1], [1.0, 3.3], [-1.0, 3.3], [-1.16, 3.1]];
const MAX_BEND_DEG = 10;

export function mtrAirportExpress(v?: ParamValues): MeshBuilder {
  const p = resolveParams(PARAMS, v);
  const coach = new Coach({ ...AEL_PALETTE }, 0);
  const m = coach.m;
  if (p.unit !== "train") {
    const car: AelCar = p.unit === "middleCar" ? "middleCar" : "kCar";
    const len = carLength(car);
    drawCar(coach, car, (d) => len / 2 - frontOffset(car) - d, true);
    return m;
  }
  const slots = aelTrain(Number(p.cars));
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = carLength(slot.car);
    const X = (d: number) => cx + len / 2 - frontOffset(slot.car) - d;
    const draw = () => drawCar(coach, slot.car, X, false);
    return {
      x0: slot.lo + AEL_GAP,
      x1: slot.hi - (k === 0 ? 0 : AEL_GAP),
      draw: () => m.scope(`car ${k + 1}`, () => (slot.turned ? m.turned(cx, draw) : draw())),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND_DEG, slots.slice(0, -1).map((slot) => slot.lo));
  return m;
}

// --- distant view ---------------------------------------------------------------------------

/** The distant model's budget for the longest train. */
const LOD = 500;

function carLod(car: AelCar, X: (d: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const cab = isCab(car);
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const L = bodyLength(car);
  const lay = layoutOf(car);
  const sideBands: LodBand[] = [[FOOT, BELLY, "silver"], [BELLY, TEAL_TOP, "teal"], [TEAL_TOP, 3.43, "blue"], [3.43, CROWN, "roof"]];
  const hw: Array<readonly [number, number]> = [[FOOT, FOOT_W], [SEAM_Y, SEAM_W], [BELLY, W], [SHOULDER, W * LEAN], [3.55, 1.25], [CROWN, 0.6]];
  const flat = (d: number, hidden: boolean) => ({ tip: [[FOOT, X(d)]] as Array<readonly [number, number]>, ...(hidden ? { hidden: true } : {}) });
  const tipAt = (y: number): readonly [number, number] => { let d = 0; for (const q of AEL_PROFILE) if (q[0] <= y + 1e-9) d = q[1]; return [y, X(d)]; };
  // the panes between two doors run together into one band from afar
  const boxes = lay.band.length ? [{ x0: X(L - 0.4), x1: X(lay.band[0]![0] + 0.3), y0: BAND[0], y1: BAND[1] }] : [];
  const windows: LodRect[] = sideGlass(boxes, 1);
  // the cab's blue down to the skirt as far as the fan's middle
  if (cab) for (const y of [[FOOT, BELLY], [BELLY, TEAL_TOP]] as Array<[number, number]>) windows.push({ u: [X(4.9 + lay.fan!), X(0.4)], y, mat: "blue", optional: 150 });
  let body: UnitBody = {
    y0: FOOT, hw, side: sideBands, roof: "roof",
    front: cab
      ? {
          tip: [tipAt(FOOT), tipAt(0.9), tipAt(1.68), tipAt(SHOULDER), tipAt(3.55), [CROWN, X(1.95)]],
          setback: [[FOOT, AEL_PLAN.depth], [SHOULDER, AEL_PLAN.depth], [CROWN, 0.1]],
          paint: [[FOOT, 1.33, "blue"], [1.33, MASK[0], "red"], [MASK[0], MASK[1], "mask"], [MASK[1], CROWN, "dome"]],
          windows: [{ u: [-0.52, 0.52], y: [1.78, 3.07], mat: LOD_GLASS }],
        }
      : flat(0, inside.front),
    rear: flat(L, inside.rear),
    windows,
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const bogies = bogiesOf(car).map((d) => [T(X(d)), WHEELBASE / 2 + WHEEL_R + 0.2, ...(section !== undefined ? [section] : [])] as const);
  const parts: LodPart[] = bogieParts(bogies as unknown as ReadonlyArray<readonly [number, number, number?]>, FOOT).map((part) => (!cab && section !== undefined ? { ...part, optional: 5 } : part));
  return { body, parts };
}

/** The train for distant views (lodUnits.ts): the section, the stripes and window band, the cab's rake, mask and band, the bogies. */
export function mtrAirportExpressLod(v?: ParamValues): MeshBuilder {
  const p = resolveParams(PARAMS, v);
  if (p.unit !== "train") {
    const car: AelCar = p.unit === "middleCar" ? "middleCar" : "kCar";
    const len = carLength(car);
    const { body, parts } = carLod(car, (d) => len / 2 - frontOffset(car) - d, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette: AEL_PALETTE, bodies: [body], parts }, 100);
  }
  const slots = aelTrain(Number(p.cars));
  const n = slots.length;
  const built = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const len = carLength(slot.car);
    return carLod(slot.car, (d) => cx + len / 2 - frontOffset(slot.car) - d, cx, slot.turned, k, slot.turned ? { front: false, rear: k > 0 } : { front: k > 0, rear: k < n - 1 });
  });
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((slot, i) => ({
      sections: [i, i + 1] as [number, number], front: slot.lo + AEL_GAP, rear: slots[i + 1]!.hi - AEL_GAP,
      profile: [[-1.12, 0.96], [1.12, 0.96], [1.12, 3.3], [-1.12, 3.3]] as Array<[number, number]>,
    })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: AEL_PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(LOD, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/** Weights estimated (none published); 6.36 MW from six motor cars of eight, given as each car's share. */
const WEIGHT = { end: 46, middle: 41 };
const POWER = 795;

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [{ params: { unit: "middleCar" }, weight: WEIGHT.middle }];
  for (const n of CARS) variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: 2 * WEIGHT.end + (n - 2) * WEIGHT.middle, power: POWER * n });
  return { weight: WEIGHT.end, power: POWER, maxspeed: 135, accel: null, variants };
}

export const MTR_AIRPORT_EXPRESS_DESIGNS: ProceduralDesign[] = [
  {
    id: "proc-vehicle-mtr-airport-express", title: "MTR Airport Express", build: mtrAirportExpress, buildLod: mtrAirportExpressLod, params: PARAMS, lodTriangles: LOD,
    game: game(), catalog: EMU_CATALOG, references: "mtr-airport-express",
  },
];
