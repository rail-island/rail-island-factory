// The CD 680 Pendolino, Alstom's seven-car tilting unit of the SuperCity
// service: one design `veh-cd-680` whose `unit` picks the car - the end car 681
// with its cab (default) or one of vlakosimdb's three intermediate cars, the
// 683 with its blind kitchen section, the 685 with a pantograph and the plain 686.
//
// Drawn from the photographs in assets/cd-680: the cab end in cd680Face.ts, the
// cars behind it in cd680Body.ts. This module holds the unit's parameters, the
// formation and its joints, the distant model and the game's figures. The native
// vlakosimdb drawings (assets/cd-680/native, 0.1 m a pixel, 25 m a car) gave the
// first model and are still compared (emuComparison.ts): K_X_END and K_Z are the
// scales from that 25 m, 3.0 m wide drawing to the published 27.7 m and 25.9 m
// cars, 2.8 m wide. Every car faces +X: the end car's cab is its +X end.
// See docs/models/czech-emus.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Pt } from "./csdCoachParts.ts";
import { LOD_GLASS, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, roofPart, skirtParts, turnBody, type UnitBody, type UnitEnd } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { edgeAt } from "./seriesCab.ts";
import { EMU_CATALOG, enumParam } from "./emuParts.ts";
import { body680, drawBody, LAYOUTS, lengthOf, wallInset, type PendolinoUnit } from "./cd680Body.ts";
import { CD680_CENTRE, CD680_FACE, drawCd680Face, noseDepth680, pendolinoHalf } from "./cd680Face.ts";

export { PENDOLINO_SECTION, type PendolinoUnit } from "./cd680Body.ts";
/** What the design builds: one car, or the full train. */
export type Cd680Unit = PendolinoUnit | "train";

export const CD680_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    endCar: "End car",
    car683: "Car 683",
    car685: "Car 685",
    car686: "Car 686",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries([3, 4, 5, 6, 7].map((n) => [String(n), `${n} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
  },
];

/** The vlakosimdb cars are 25.0 m over their gangways: stretched to the published 27.7 m and 25.9 m. */
export const K_X_END = 27.7 / 25.0;
export const K_X_MID = 25.9 / 25.0;
/** The published width (2.8 m) over the XML's 3.0 m section. */
export const K_Z = 2.8 / 3.0;

const PALETTE: Record<string, MaterialSpec> = {
  teal: { color: "#1f7f97", roughness: 0.42 },
  tealShade: { color: "#176477", roughness: 0.6 },
  tealPale: { color: "#4f98a8", roughness: 0.5 },
  tealSeam: { color: "#114655", roughness: 0.8 },
  light: { color: "#b7b8bb", metallic: 0.15, roughness: 0.42 },
  yellow: { color: "#f5bf1b", roughness: 0.42 },
  yellowSeam: { color: "#7d6315", roughness: 0.8 },
  band: { color: "#1f2023", roughness: 0.35 },
  field: { color: "#17181b", roughness: 0.35 },
  cap: { color: "#4b4e58", roughness: 0.42 },
  capDark: { color: "#303238", roughness: 0.4 },
  capSeam: { color: "#2b2d33", roughness: 0.7 },
  roofBox: { color: "#4a4e58", roughness: 0.6 },
  coverWall: { color: "#3b3e46", roughness: 0.65 },
  coverShade: { color: "#2a2c32", roughness: 0.75 },
  slat: { color: "#666a74", roughness: 0.55 },
  slot: { color: "#121315", roughness: 0.8 },
  endWall: { color: "#a9a69f", roughness: 0.6 },
  skirtPanel: { color: "#3f6a72", roughness: 0.7 },
  glass: { color: "#24383a", metallic: 0.2, roughness: 0.12, glass: true },
  cabGlass: { color: "#323a40", metallic: 0.2, roughness: 0.1, glass: true },
  milkGlass: { color: "#6f7472", roughness: 0.4, glass: true },
  lensGlass: { color: "#7e868c", metallic: 0.2, roughness: 0.15, glass: true },
  rim: { color: "#0f1012", roughness: 0.6 },
  frame: { color: "#1a1a1a", roughness: 0.5 },
  seam: { color: "#55575a", roughness: 0.8 },
  rubber: { color: "#7f8280", roughness: 0.9 },
  lampRim: { color: "#33302a", roughness: 0.5 },
  lampBox: { color: "#6b675f", metallic: 0.3, roughness: 0.2 },
  lampRing: { color: "#a9aaa4", metallic: 0.4, roughness: 0.25 },
  lampWhite: { color: "#fbf7e6", roughness: 0.2, lamp: { role: "head" } },
  lampClear: { color: "#b9bab6", metallic: 0.2, roughness: 0.2 },
  lampRed: { color: "#9c3238", roughness: 0.3, lamp: { role: "tail" } },
  latch: { color: "#8b8d8f", metallic: 0.2, roughness: 0.5 },
  latchLight: { color: "#d2d3d2", metallic: 0.2, roughness: 0.4 },
  white: { color: "#eceeec", roughness: 0.45 },
  green: { color: "#1f7a4c", roughness: 0.6 },
  sign: { color: "#a9adab", roughness: 0.4 },
  wiper: { color: "#141517", roughness: 0.7 },
  pantograph: { color: "#5a5548", metallic: 0.2, roughness: 0.6 },
  pantographArm: { color: "#d8ab1f", roughness: 0.5 },
  carbon: { color: "#2b2b2b", roughness: 0.8 },
  insulator: { color: "#5b3a31", roughness: 0.45 },
  hose: { color: "#b98a8f", roughness: 0.6 },
  coupler: { color: "#3a3c3f", metallic: 0.3, roughness: 0.5 },
  bogie: { color: "#403d39", roughness: 0.85 },
  bogieDark: { color: "#302e2a", roughness: 0.9 },
  axleLid: { color: "#aeaca4", metallic: 0.2, roughness: 0.5 },
  spring: { color: "#66635b", roughness: 0.7 },
  damper: { color: "#858785", metallic: 0.2, roughness: 0.45 },
  motor: { color: "#25262a", roughness: 0.9 },
};

/** The end car's nose for distant views: the centre line's main turns, the plan's rounding as the corners' setback, the paint and the windscreen. */
function noseLod(tipX: number): UnitEnd {
  const ys = [CD680_FACE.sill, 1.36, 1.96, 2.97, 3.21, 3.36];
  const tip = [[0.72, tipX - 0.06] as const, ...ys.map((y) => [y, tipX - edgeAt(CD680_CENTRE, y)] as const)];
  // twice the area the rounding leaves out, over the half width
  const setback = [0.72, ...ys].map((y) => {
    const h = pendolinoHalf(y), n = 40, c = edgeAt(CD680_CENTRE, y);
    let a = 0;
    if (h < 0.05) return [y, 0] as const;
    for (let i = 0; i < n; i++) a += (Math.min(3.9, noseDepth680((h * (i + 0.5)) / n, y)) - c) / n;
    return [y, 2 * a] as const;
  });
  return {
    tip, setback, paint: [[0.72, 1.88, "light"], [1.88, 3.36, "cap"]],
    windows: [{ u: [-0.86, 0.86], y: [2.05, 2.92], mat: LOD_GLASS }, { u: [-1.1, 1.1], y: [1.47, 1.86], mat: "yellow" }],
  };
}

/**
 * A car of the Pendolino for distant views (lodUnits.ts): the tilting section,
 * the end car's raked rounded nose with its windscreen and paint, the livery's
 * bands, the window band, the skirts between and beyond the bogies, the bogies
 * and the roof covers (no pantograph).
 */
export function cd680Lod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD680_PARAMS, params);
  if (p.unit === "train") return train680Lod(Number(p.cars));
  const unit = p.unit as PendolinoUnit;
  const { body, parts } = carLod(unit, lengthOf(LAYOUTS[unit]) / 2, (x) => x, undefined);
  return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
}

/**
 * A car's distant body and parts, its body metres b at model x `b - off`, its
 * parts' x through `T` (a turned car's mirror), in `section` of a train.
 */
function carLod(unit: PendolinoUnit, off: number, T: (x: number) => number, section: number | undefined): { body: UnitBody; parts: LodPart[] } {
  const L = LAYOUTS[unit];
  const X = (d: number) => T(L.length - d - off);
  const body = body680(L);
  const shell = coachBody([{ v: body, X: (b) => b - off }], { y0: 0.8, ...(L.cab ? { front: noseLod(L.length - off) } : {}) });
  // the cab's dark roof paint ahead of the band
  if (L.cab) shell.cabs = [{ x0: L.length - CD680_FACE.join - off, x1: L.length - 2.6 - off, side: [[0.8, 1.14, "teal"], [1.14, 2.5, "light"], [2.5, 2.75, "teal"], [2.75, 3.36, "cap"]] }];
  const inSection = (q: LodPart): LodPart => (section === undefined ? q : { ...q, section });
  const parts: LodPart[] = [
    ...bogieParts(L.bogies.map((d) => [X(d), 1.85, ...(section !== undefined ? [section] : [])] as unknown as readonly [number, number, number?]), 0.8),
    ...skirtParts((body.bottom ?? []).map(([b, y]): Pt => [T(b - off), y]).sort((q, r) => q[0] - r[0]), 0.8, 1.36, "teal").map(inSection),
    ...L.covers.filter((r) => r.louvre).map((r) => roofPart("roofBox", X(r.full[1]), X(r.tip + 1.6), 0.95, 0.6, 3.25, 3.84, section)),
  ];
  return { body: shell, parts };
}

/** The distant model's budget: 100 triangles a car, 500 for the longest trains. */
export const CD680_LOD = 500;

/**
 * The full train for distant views: each car's body, skirts, bogies and roof
 * covers as a section, its joints' bellows as in the full model (no
 * pantograph); 100 triangles a car, 500 at most.
 */
function train680Lod(n: number): MeshBuilder {
  const slots = pendolinoTrain(n);
  const built = slots.map((slot, k) => {
    const L = LAYOUTS[slot.car];
    const cx = (slot.lo + slot.hi) / 2;
    const T = (x: number) => (slot.turned ? 2 * cx - x : x);
    // drawn facing +X about cx, then turned; the gangway ends stay under the bellows
    const { body, parts } = carLod(slot.car, lengthOf(L) / 2 - cx, T, k);
    const hidden: UnitBody = { ...body, rear: { ...body.rear, hidden: true }, ...(L.cab ? {} : { front: { ...body.front, hidden: true } }), section: k };
    return { body: slot.turned ? turnBody(hidden, cx) : hidden, parts };
  });
  const ends = slots.map(walls);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: ends[i]![0], rear: ends[i + 1]![1], profile: BELLOWS })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: PALETTE, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(CD680_LOD, 100 * n));
}

/** A car of the CD 680 Pendolino, or the full train (`unit` `train`, `cars` long). */
export function cd680(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CD680_PARAMS, params);
  if (p.unit === "train") return train680(Number(p.cars));
  const unit = p.unit as PendolinoUnit;
  const c = new Coach(PALETTE, lengthOf(LAYOUTS[unit]) / 2);
  drawCar(c, unit, { inTrain: false, raised: true });
  return c.m;
}

/**
 * Draws car `unit` facing +X into its coach `c` (whose `X` places it): a lone
 * car, or a car of the train, where its ends' rubber gangways are left to the
 * bellows and only the raised pantograph is the one the train collects with.
 */
function drawCar(c: Coach, unit: PendolinoUnit, o: { inTrain: boolean; raised: boolean }): void {
  const L = LAYOUTS[unit];
  if (L.cab) c.m.scope("cab", () => drawCd680Face(c.m, c.X(L.length)));
  drawBody(c, L, o);
}

// --- the full train -----------------------------------------------------------------------------

/** The train's lengths in cars, the end cars included: up to the real seven-car set. */
export const CD680_MIN_CARS = 3;
export const CD680_MAX_CARS = 7;

/**
 * The intermediate cars of a train of 3 .. 7, front to back: the prototype's
 * seven cars (683, 686, 685, 683, 686 between the end cars) the longest, never
 * more. The 685, the pantograph car the train collects with, is always there.
 * Ahead of it the 683 with its kitchen (from four cars) and then the 686 (from
 * five); behind it a 686 (from six) and the second 683 ahead of that (seven).
 */
const MIDDLE: Record<number, PendolinoUnit[]> = {
  1: ["car685"],
  2: ["car683", "car685"],
  3: ["car683", "car686", "car685"],
  4: ["car683", "car686", "car685", "car686"],
  5: ["car683", "car686", "car685", "car683", "car686"],
};

export interface PendolinoSlot {
  car: PendolinoUnit;
  /** Its span over its coupling planes (the gangway faces; the cab tip). */
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The cars of a train of `n`, front first: an end car at each end (the rear one
 * turned, its cab at -X), the intermediate cars between them (`MIDDLE`), each
 * with its span over its coupling planes, the train centred on x = 0.
 */
export function pendolinoTrain(n: number): PendolinoSlot[] {
  const middle = MIDDLE[n - 2];
  if (!middle || n < CD680_MIN_CARS || n > CD680_MAX_CARS) throw new Error(`CD 680: no train of ${n} cars`);
  const cars: PendolinoUnit[] = ["endCar", ...middle, "endCar"];
  const total = cars.reduce((t, car) => t + lengthOf(LAYOUTS[car]), 0);
  let hi = total / 2;
  return cars.map((car, i) => {
    const lo = hi - lengthOf(LAYOUTS[car]);
    const out = { car, lo, hi, turned: i === n - 1 };
    hi = lo;
    return out;
  });
}

/** A slot's body ends in model x: the end walls inside the gangway faces, the cab tip on the face. */
function walls(slot: PendolinoSlot): [number, number] {
  const L = LAYOUTS[slot.car];
  const inset = wallInset(L);
  const front = L.cab ? 0 : inset;
  // facing +X the cab (or the front gangway) is at hi; turned, it is at lo
  return slot.turned ? [slot.lo + front, slot.hi - inset] : [slot.lo + inset, slot.hi - front];
}

const COUPLER_Y = 0.65;
const MAX_BEND_DEG = 10;
/** The bellows between two cars' gangways: inside the tilting body's section. */
const BELLOWS: Array<[number, number]> = [[-1.0, 1.0], [1.0, 1.0], [1.0, 3.2], [-1.0, 3.2]];
const TRAIN_PALETTE: Record<string, MaterialSpec> = { ...PALETTE, bellows: { color: "#1f1f22", roughness: 0.95 } };

/**
 * The full train: one articulated vehicle, a section per car hinged at the
 * coupling plane ahead of it, bellows over each gap; every car on its own two
 * tilting bogies (supports of its section), the rear end car turned, only the
 * 685's pantograph raised.
 */
function train680(n: number): MeshBuilder {
  const slots = pendolinoTrain(n);
  const m = new Coach(TRAIN_PALETTE, 0).m;
  const sections = slots.map((slot, k) => {
    const cx = (slot.lo + slot.hi) / 2;
    const [x0, x1] = walls(slot);
    return {
      x0,
      x1,
      draw: () =>
        m.scope(`car ${k + 1}`, () => {
          // the car's coach: its body metres b to model x about the slot's centre
          const c = new Coach(TRAIN_PALETTE, lengthOf(LAYOUTS[slot.car]) / 2 - cx, m);
          const draw = () => drawCar(c, slot.car, { inTrain: true, raised: slot.car === "car685" });
          if (slot.turned) m.turned(cx, draw);
          else draw();
        }),
    };
  });
  articulate({ m }, sections, COUPLER_Y, { profile: BELLOWS, folds: 3, depth: 0.03 }, MAX_BEND_DEG, slots.slice(0, -1).map((s) => s.lo));
  return m;
}

/**
 * What the game needs of it beyond its geometry (design.ts GameProperties): 40 t
 * a car; the end cars and the 685 motored at 1,500 kW each, the 683 and 686
 * unpowered. A train weighs its cars and has the motored cars' power, 230 km/h.
 */
const CAR_WEIGHT = 40;
const CAR_POWER: Record<PendolinoUnit, number> = { endCar: 1500, car683: 0, car685: 1500, car686: 0 };

function cd680Game(): GameProperties {
  const variants: NonNullable<GameProperties["variants"]> = [
    { params: { unit: "car683" }, power: 0, maxspeed: 230 },
    { params: { unit: "car686" }, power: 0, maxspeed: 230 },
  ];
  for (let n = CD680_MIN_CARS; n <= CD680_MAX_CARS; n++) {
    const slots = pendolinoTrain(n);
    // the default four cars are named by the unit alone
    variants.push({
      params: { ...(n === 4 ? {} : { cars: String(n) }), unit: "train" },
      weight: CAR_WEIGHT * slots.length,
      power: slots.reduce((t, s) => t + CAR_POWER[s.car], 0),
      maxspeed: 230,
    });
  }
  return { weight: CAR_WEIGHT, power: CAR_POWER.endCar, maxspeed: 160, accel: null, variants };
}

export const EMU680_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-cd-680", game: cd680Game(), title: "CD 680 Pendolino", build: cd680, buildLod: cd680Lod, lodTriangles: CD680_LOD, params: CD680_PARAMS, catalog: EMU_CATALOG, references: "cd-680" },
];

export { LAYOUTS as PENDOLINO_LAYOUTS, lengthOf as pendolinoLength };
