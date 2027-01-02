// The Prague Metro 81-71M: the Soviet 81-717/714 cars of Prague rebuilt by Skoda
// Dopravni technika (Skoda Transportation) in 1996-2011 - 465 cars, 93 five-car
// sets on lines A and B - with a new glass-fibre cab front, new windows, doors and
// interior, and the white-grey livery with its red lines. One design
// `proc-vehicle-prague-metro-81-71m` whose `unit` picks the end car (2Mt, with the
// cab: the default and the train's "locomotive"), the middle car (3Mt / 4Mt, alike
// outside) or the whole train, `cars` (3 .. 5) cars, an end car at each end (the rear
// one turned), each car a section on its own two bogies. The cars only couple (no
// gangway between them), so the train joins them by a flat cable bridge over the couplers.
//
// The shell is the 81-71's (generator/metro.ts, docs/models/trams.md): its door and
// window layout and its bogies (780 mm wheels, 2.1 m wheelbase, 12.6 m between the
// pivots) are taken from that design's drawing, scaled to the 81-71M's published
// 19.21 m over the couplers (19.398 m the end car), 2.712 m width and 3.662 m height.
// The body is lofted through vertical slices (sliceBody.ts) with the livery's paint
// edges on its side; the end car's front is a cab face (seriesCab.ts) measured on the
// photographs in assets/prague-metro-81-71m/. Current comes from the third rail
// through shoes on the bogies. See docs/models/prague-metro-81-71m.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { Coach } from "./csdCoachParts.ts";
import { resolveParams, type CatalogFields, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { coupledTrain, type CoupledJoint } from "./unitParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, sideGlass, turnBody, type UnitBody } from "./lodUnits.ts";
import { METRO_WHEEL_R, METRO_WHEELBASE } from "./metro.ts";
import { JOIN, MASK_HW, SHELL } from "./pragueMetro8171mNose.ts";
import { BODY, COUPLER_Y, drawCar, GREY, M8171_GAP, M8171_HEIGHT, M8171_LENGTH, M8171_REACH, m8171Layout, UPPER_RED, WIN, type M8171Car } from "./pragueMetro8171mCar.ts";

export { M8171_FACE, M8171_FACE_PROFILE } from "./pragueMetro8171mNose.ts";
export { kinkDrop, M8171_GAP, M8171_HEIGHT, M8171_LENGTH, M8171_REACH, m8171Layout, type M8171Car, type M8171Layout } from "./pragueMetro8171mCar.ts";

/** The game-catalog fields: rail vehicles in the metro pool, like the 81-71 (a metro has no traction field; third rail). */
export const PRAGUE_8171M_CATALOG: CatalogFields = {
  category: "Rail vehicles",
  group: "metro",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** What the design builds: one car, or a whole train. */
export type M8171Unit = "endCar" | "middleCar" | "train";

/** The train's car counts: an end car at each end, middle cars between (Prague runs five). */
export const M8171_CARS = [3, 4, 5];

export const M8171_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", { endCar: "End car 2Mt", middleCar: "Middle car", train: "Full train" }),
  {
    name: "cars",
    title: "Cars",
    default: "4",
    when: { name: "unit", values: ["train"] },
    values: M8171_CARS.map((n) => ({ value: String(n), title: `${n} cars` })),
  },
];

// --- paint --------------------------------------------------------------------------------------

const c = (color: string, roughness = 0.45, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });

export const M8171_PALETTE: Record<string, MaterialSpec> = {
  white: c("#e6e7e5", 0.4),
  grey: c("#7c8185", 0.4, 0.3),
  red: c("#c41f2a", 0.4),
  light: c("#d3d6d6", 0.4, 0.15),
  ribWhite: c("#f4f5f3", 0.4),
  ribGrey: c("#a2a7aa", 0.4, 0.3),
  ribRed: c("#d8404a", 0.4),
  // the front: the silver pillars and band, the dark hood, the emblem's panel, the lamps' panel
  silver: c("#a4a39d", 0.38, 0.3),
  silverLow: c("#97958e", 0.38, 0.3),
  hoodDark: c("#57534f", 0.42, 0.15),
  hoodShade: c("#1d1c1b", 0.8),
  facePanel: c("#4a4542", 0.42, 0.1),
  panelLip: c("#8d8883", 0.4, 0.2),
  lampPanel: c("#37332f", 0.45),
  black: c("#121314", 0.4),
  emblemWhite: c("#f1f1ee", 0.4),
  led: { color: "#ff2d22", roughness: 0.5 },
  cabGlass: { ...c("#2b3236", 0.1, 0.25), glass: true },
  displayGlass: { ...c("#1b1c1d", 0.12, 0.2), glass: true },
  lampRim: c("#8f9294", 0.35, 0.4),
  redRim: c("#5c1216", 0.45),
  wiper: c("#0e0f10", 0.6),
  mirror: c("#1b1c1e", 0.4),
  mirrorFace: c("#aab2b8", 0.15, 0.5),
  recessPlate: c("#6b6965", 0.7),
  barrel: c("#96938d", 0.5, 0.15),
  gap: c("#17181a", 0.9),
  ink: c("#26282a", 0.5),
  cockRed: c("#c8252b", 0.5),
  cockBlue: c("#2a5fae", 0.5),
  rodSteel: c("#a9a8a3", 0.4, 0.4),
  couplerSteel: c("#77716a", 0.55, 0.3),
  // the roof
  roof: c("#8a8680", 0.8),
  roofSide: c("#b3b3af", 0.6, 0.1),
  roofSkin: c("#97938c", 0.75),
  roofRib: c("#b1ada5", 0.7),
  vent: c("#2b2a29", 0.9),
  // the sides' fittings
  glass: { ...c("#27323d", 0.12, 0.2), glass: true },
  rubber: c("#1c1c1e", 0.9),
  seam: c("#151517", 0.9),
  sill: c("#3a3c3f", 0.6, 0.3),
  doorLamp: c("#d22430", 0.4),
  handrail: c("#c9cccd", 0.35, 0.5),
  frameWhite: c("#eceeed", 0.4),
  frameSilver: c("#bfc2c3", 0.35, 0.4),
  // under the floor, the cable bridge over the couplers of a train
  bellows: c("#2a2b2d", 0.9),
  under: c("#26282a", 0.85),
  underframe: c("#303336", 0.85),
  caseGrey: c("#4b4d50", 0.75),
  caseLid: c("#5b5e61", 0.7),
  bogie: c("#4f5056", 0.75),
  axleBox: c("#5f6066", 0.65, 0.15),
  spring: c("#585a60", 0.6, 0.1),
  motor: c("#2b2d30", 0.85),
  wheel: c("#303235", 0.7, 0.2),
  steel: c("#8d8f91", 0.45, 0.5),
  coupler: c("#45464a", 0.6, 0.2),
  shoe: c("#d5b51c", 0.6),
  shoeBeam: c("#c6c8c6", 0.6),
  lampHead: { ...c("#f3f5f6", 0.2), lamp: { role: "head" } },
  lampRed: { ...c("#e02430", 0.3), lamp: { role: "tail" } },
};

/** The end car's running number; a middle car's (both photographed, SOURCES.md). */
export const M8171_NUMBERS: Record<M8171Car, string> = { endCar: "3101", middleCar: "3349" };

// --- the train ----------------------------------------------------------------------------------

export interface M8171Slot {
  car: M8171Car;
  number: string;
  lo: number;
  hi: number;
  turned: boolean;
}

/** The car's +X end (tip or front wall) behind its +X coupling plane. */
const frontOffset = (car: M8171Car): number => (car === "endCar" ? M8171_REACH : M8171_GAP);

/**
 * The train of `n` (3 .. 5) cars front to back, centred on x = 0: an end car (2Mt) at
 * each end, the rear one turned, middle cars between (Prague's set 2Mt-4Mt-3Mt-4Mt-2Mt).
 * The numbers are illustrative: 3101 and 3102 the end cars, the middle cars from 3349.
 */
export function m8171Train(n: number): M8171Slot[] {
  const cars: M8171Car[] = ["endCar", ...Array<M8171Car>(n - 2).fill("middleCar"), "endCar"];
  const total = cars.reduce((t, car) => t + M8171_LENGTH[car], 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - M8171_LENGTH[car];
    const number = car === "endCar" ? (i === 0 ? "3101" : "3102") : String(3348 + i);
    const out = { car, number, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** The flat cable bridge over the couplers between two cars (z, y), its ends against the end walls: the cars have no gangway. */
const COUPLER_COVER: Array<[number, number]> = [[-0.14, 0.99], [0.14, 0.99], [0.14, 1.07], [-0.14, 1.07]];
const MAX_BEND_DEG = 12;

function trainJoints(slots: readonly M8171Slot[]): CoupledJoint[] {
  return slots.slice(0, -1).map((s) => ({ front: s.lo + M8171_GAP, rear: s.lo - M8171_GAP, profile: COUPLER_COVER }));
}

/** The car's X(t) for a slot (unturned: the turned car is mirrored about its centre). */
const slotX = (slot: M8171Slot) => {
  const cx = (slot.lo + slot.hi) / 2;
  return (t: number) => cx + M8171_LENGTH[slot.car] / 2 - frontOffset(slot.car) - t;
};

function train(n: number): MeshBuilder {
  const slots = m8171Train(n);
  const coach = new Coach(M8171_PALETTE, 0);
  const m = coach.m;
  const draws = slots.map((slot, k) => () =>
    m.scope(`car ${k + 1}`, () => {
      const draw = () => drawCar(m, slot.car, slotX(slot), slot.number);
      if (slot.turned) m.turned((slot.lo + slot.hi) / 2, draw);
      else draw();
    }),
  );
  coupledTrain(m, draws, slots.slice(0, -1).map((s) => s.lo), COUPLER_Y, trainJoints(slots), MAX_BEND_DEG);
  return m;
}

export function pragueMetro8171m(params?: ParamValues): MeshBuilder {
  const p = resolveParams(M8171_PARAMS, params);
  const unit = p.unit as M8171Unit;
  if (unit === "train") return train(Number(p.cars));
  const coach = new Coach(M8171_PALETTE, 0);
  const L = M8171_LENGTH[unit];
  drawCar(coach.m, unit, (t) => L / 2 - frontOffset(unit) - t, M8171_NUMBERS[unit]);
  return coach.m;
}

// --- distant view ---------------------------------------------------------------------------

/** The distant model's budget: 100 triangles a car, 300 at most. */
export const M8171_LOD = 300;

/**
 * The end car's front for distant views: the face upright to 3.30 m, the dome's middle and the crown, its
 * corners set back; the white bumper, the silver band, the dark hood over the display, and the screen with
 * the dark panels under it as one dark pane. Drawn by hand rather than from the face (cabFaceLod), whose
 * rows follow every edge of the body's section and would leave the side windows no share of the 100 triangles.
 */
function lodFront(X: (t: number) => number): UnitBody["front"] {
  return {
    tip: [[SHELL.B, X(0.045)], [3.3, X(0.045)], [3.56, X(0.22)], [M8171_HEIGHT, X(JOIN)]],
    setback: [[SHELL.B, 0.34], [3.3, 0.34], [M8171_HEIGHT, 0.2]],
    paint: [[SHELL.B, 1.25, "white"], [1.25, 3.3, "silver"], [3.3, M8171_HEIGHT, "hoodDark"]],
    windows: [{ u: [-MASK_HW, MASK_HW], y: [1.46, 3.3], mat: LOD_GLASS }],
  };
}

function carLod(car: M8171Car, X: (t: number) => number, cx: number, turned: boolean, section: number | undefined, inside: { front: boolean; rear: boolean }): { body: UnitBody; parts: LodPart[] } {
  const end = car === "endCar";
  const T = (x: number) => (turned ? 2 * cx - x : x);
  const lay = m8171Layout(car);
  // the lower red line, the thin white rule and the light band left out (the upper red line runs to the shoulder): the windows first
  const side: LodBand[] = [[SHELL.B, GREY[0], "white"], [GREY[0], UPPER_RED[0], "grey"], [UPPER_RED[0], SHELL.S, "red"], [SHELL.S, M8171_HEIGHT, "roof"]];
  const hw: Array<readonly [number, number]> = [[SHELL.B, SHELL.W], [SHELL.S, SHELL.W * SHELL.lean], [M8171_HEIGHT, 0.75]];
  const flat = (t: number, hidden: boolean) => ({ tip: [[SHELL.B, X(t)]] as Array<readonly [number, number]>, ...(hidden ? { hidden: true } : {}) });
  // the end car's face takes its share of the 100 triangles: only its three large windows a side
  const boxes = lay.windows.filter(([a, b]) => !end || b - a > 1).map(([a, b]) => ({ x0: X(b), x1: X(a), y0: WIN[0], y1: WIN[1] }));
  let body: UnitBody = {
    y0: SHELL.B,
    hw,
    side,
    roof: "roof",
    front: end ? lodFront(X) : flat(0, inside.front),
    rear: flat(BODY[car], inside.rear),
    windows: sideGlass(boxes, end ? 3 : 0.6),
    ...(section !== undefined ? { section } : {}),
  };
  if (turned) body = turnBody(body, cx);
  const bogies = lay.bogies.map((t) => [T(X(t)), METRO_WHEELBASE / 2 + METRO_WHEEL_R + 0.2, ...(section !== undefined ? [section] : [])] as const);
  const parts = bogieParts(bogies as unknown as ReadonlyArray<readonly [number, number, number?]>, SHELL.B).map((part) => (!end && section !== undefined ? { ...part, optional: 5 } : part));
  return { body, parts };
}

/**
 * The 81-71M for distant views (lodUnits.ts): the body's section and paint bands, the
 * side windows, the end car's cab face (its profile, plan, paint and windscreen) and the
 * kink's lowered bands behind it, the bogies. A train keeps the full model's sections,
 * 100 triangles a car, 300 at most.
 */
export function pragueMetro8171mLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(M8171_PARAMS, params);
  const unit = p.unit as M8171Unit;
  if (unit !== "train") {
    const L = M8171_LENGTH[unit];
    const { body, parts } = carLod(unit, (t) => L / 2 - frontOffset(unit) - t, 0, false, undefined, { front: false, rear: false });
    return fitUnit({ palette: M8171_PALETTE, bodies: [body], parts }, 100);
  }
  const slots = m8171Train(Number(p.cars));
  const n = slots.length;
  const built = slots.map((slot, k) => carLod(slot.car, slotX(slot), (slot.lo + slot.hi) / 2, slot.turned, k, slot.turned ? { front: false, rear: k > 0 } : { front: k > 0, rear: k < n - 1 }));
  const joints = trainJoints(slots);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: joints.map((j, i) => ({ sections: [i, i + 1] as [number, number], front: j.front, rear: j.rear, profile: j.profile })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: M8171_PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(M8171_LOD, 100 * n));
}

// --- what the game needs ----------------------------------------------------------------------

/**
 * Every car is motored, four 110 kW motors (440 kW); 32 t the end car (2Mt), 31 t a
 * middle car; 80 km/h permitted (90 km/h design). No published acceleration.
 */
const WEIGHT: Record<M8171Car, number> = { endCar: 32, middleCar: 31 };
const POWER = 440;

function game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [{ params: { unit: "middleCar" }, weight: WEIGHT.middleCar, power: POWER }];
  for (const n of M8171_CARS) variants.push({ params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" }, weight: 2 * WEIGHT.endCar + (n - 2) * WEIGHT.middleCar, power: n * POWER });
  return { weight: WEIGHT.endCar, power: POWER, maxspeed: 80, accel: null, variants };
}

export const PRAGUE_METRO_8171M_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-prague-metro-81-71m",
  game: game(),
  title: "Prague Metro 81-71M",
  build: pragueMetro8171m,
  buildLod: pragueMetro8171mLod,
  lodTriangles: M8171_LOD,
  params: M8171_PARAMS,
  catalog: PRAGUE_8171M_CATALOG,
  references: "prague-metro-81-71m",
};

