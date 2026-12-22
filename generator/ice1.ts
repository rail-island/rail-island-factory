// The ICE 1, Deutsche Bahn's first high-speed train (1989-1993): one design
// `proc-vehicle-ice-1` whose `unit` picks the car - the class 401 power car with its cab
// at +X (the default), an intermediate coach, or the class 804 restaurant car
// with its raised roof. The cars are drawn in ice1Cars.ts behind the nose of
// ice1Face.ts, from the photographs in assets/ice-1. `unit` `train` is the whole
// train, articulated: `cars` (3 .. 8) vehicles, a power car at each end (the rear
// one turned), coaches between them and the restaurant car in the middle from
// five cars (ice1Train). See docs/models/foreign-units.md.
//
// The builders in the lower half of this file (`powerCar`, `coach`) draw the ICE 2's
// cars only (deIce2.ts): they came from the native vlakosimdb XML and BMPs in
// assets/ice-1/native, laid from native pixel boxes, 0.1 m a pixel.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { drawIce1Coach, drawIce1Power, ICE1_LENGTH, ICE1_PALETTE, ice1CarShape } from "./ice1Cars.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { centreCoupler, EMU_CATALOG, enumParam, pantograph, slopePanel } from "./emuParts.ts";
import { bOf, roofBox, sideBox, spacedLetters, unitBogie, type PxBox, type SideMap } from "./unitParts.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, roofPart, shiftBody, skirtParts, turnBody, type UnitBody } from "./lodUnits.ts";
import { articulate } from "./tramKit.ts";
import type { LodPart, LodSections } from "./lodKit.ts";

/** One car of the ICE 1. */
export type Ice1Unit = "powerCar" | "coach" | "restaurant";
/** What the design builds: one car, or the whole train. */
export type Ice1Selection = Ice1Unit | "train";

/** The train's vehicle counts: two power cars and one to six cars between them. */
export const ICE1_MIN_CARS = 3;
export const ICE1_MAX_CARS = 8;

/**
 * The ICE 2's cars drawn on the ICE 1's builders (deIce2.ts): `ice2` paints the single traffic-red
 * stripe without the pale pink line, the coaches' stripe raised under the windows (1.62 - 1.86 m,
 * the ICE 2's photographs) and the power car's sweeping up to it from the nose's crossing, the
 * class 402's split coupler flap with its guide horn ("Greifer"), and the DB logo in the stripe.
 * Without it (the default) every car is the ICE 1's own (ice1Cars.ts).
 */
export interface Ice1Variant {
  ice2?: boolean;
}

/** The ICE 2's stripe on the coaches and the power car's sides, under the window band. */
export const ICE2_STRIPE: readonly [number, number] = [1.62, 1.86];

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

/** The power car's BMPs are 38 rows for its 3.84 m: rows are scaled by 3.84 / 3.8. */
const ICE1_K_Y = 3.84 / 3.8;

const PALETTE: Record<string, MaterialSpec> = {
  white: { color: "#f4f4f2", roughness: 0.45 },
  red: { color: "#e3000f", roughness: 0.45 },
  pink: { color: "#ffbfbf", roughness: 0.5 },
  skirt: { color: "#c0c0c0", roughness: 0.6 },
  band: { color: "#5a5a5a", roughness: 0.5 },
  glass: { color: "#141414", metallic: 0.2, roughness: 0.12, glass: true },
  cabGlass: { color: "#26303a", metallic: 0.2, roughness: 0.12, glass: true },
  frame: { color: "#3a3a3a", roughness: 0.5 },
  seam: { color: "#b0b0a0", roughness: 0.7 },
  grille: { color: "#808080", roughness: 0.7 },
  slat: { color: "#5a5a5a", roughness: 0.7 },
  roofGrey: { color: "#c0c0c0", roughness: 0.6 },
  platform: { color: "#b0b0a0", roughness: 0.7 },
  lettering: { color: "#c0c0c0", roughness: 0.5 },
  lampYellow: { color: "#f2f0c8", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
  pantograph: { color: "#5a5d63", metallic: 0.2, roughness: 0.6 },
  carbon: { color: "#2b2b2b", roughness: 0.8 },
  insulator: { color: "#c8c8c0", roughness: 0.4 },
  coupler: { color: "#3a3c3f", metallic: 0.3, roughness: 0.5 },
  motor: { color: "#2e3033", roughness: 0.8 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  equipment: { color: "#3b3d40", roughness: 0.8 },
};

/** The train's published 3.02 m (the power car is given as "up to 3.07 m"; with its fittings the 3.1 m envelope holds). */
const POWER_K_Z = 3.02 / 3.0;
const COACH_K_Z = 3.02 / 3.0;
/** The XML section (alongx), its width scaled. */
const section = (kz: number, roof: Pt[]): Pt[] => {
  const half: Pt[] = [[1.0, 0], [1.3, 0.4], [1.5, 0.9], [1.5, 3.3], [1.3, 3.6], ...roof];
  const right = half.map(([z, y]): Pt => [z * kz, y]);
  return [...right.map(([z, y]): Pt => [-z, y]).reverse(), ...right].filter((p, i, a) => i === 0 || p[0] !== a[i - 1]![0] || p[1] !== a[i - 1]![1]);
};
const POWER_SECTION = section(POWER_K_Z, [[0.9, 3.8]]);
const COACH_SECTION = section(COACH_K_Z, [[0.9, 3.8]]);

/** The ICE 2 power car's body: grey skirts, white, the stripe across the nose low down (the sides are repainted over it). */
const ice2PowerBands = (): Array<[number, number, string]> => [[0.1, 0.5, "skirt"], [0.5, 1.21, "white"], [1.21, 1.52, "red"], [1.52, 3.8, "white"]];
/** The ICE 2's sides: white, the stripe under the windows (the coaches, the power car's door and its distant model). */
const ice2Bands = (top: number): Array<[number, number, string]> => [[0.1, 0.5, "skirt"], [0.5, ICE2_STRIPE[0], "white"], [ICE2_STRIPE[0], ICE2_STRIPE[1], "red"], [ICE2_STRIPE[1], top, "white"]];
/** The ICE 2's traffic red (the ICE 2's cars and its train, deIce2.ts). */
export const ICE2_PALETTE: Record<string, MaterialSpec> = { ...PALETTE, red: { color: "#ec0016", roughness: 0.45 } };

interface CarLayout {
  key: string;
  map: SideMap;
  length: number;
  section: Pt[];
  kZ: number;
}

/** Power car: the nose tip at source x 0 is +X, 20.55 m from the rear coupler face; the front logo makes the 20.56 m. */
const POWER_MAP: SideMap = { x0: 20.55, H: 3.8, kY: ICE1_K_Y };
/** Coaches: 26.4 m over the couplers, source x 0 .. 26.4. */
const COACH_MAP: SideMap = { x0: 26.4, H: 4.3 };

type Ice2Car = "powerCar" | "coach";
const LAYOUTS: Record<Ice2Car, CarLayout> = {
  powerCar: { key: "ice_loco", map: POWER_MAP, length: 20.56, section: POWER_SECTION, kZ: POWER_K_Z },
  coach: { key: "ice_car", map: COACH_MAP, length: 26.4, section: COACH_SECTION, kZ: COACH_K_Z },
};

export function ice1Length(unit: Ice1Unit): number {
  return ICE1_LENGTH[unit];
}

/** Power car bogies: 11.46 m apart (published), centred on vlakosimdb's (2.6..6.8, 15.1..19.5); 3.0 m wheelbase, 1040 mm wheels. */
const ICE2_POWER_BOGIES: [number, number] = [5.27, 16.73];
/** Coach bogies: 19.0 m apart on the 26.4 m car, 2.5 m wheelbase, 920 mm wheels. */
const ICE2_COACH_BOGIES: [number, number] = [3.7, 22.7];

/**
 * The ICE 1 for distant views (lodUnits.ts): one car (ice1CarLod), or the
 * whole train with the full model's sections and a plain bellows over each
 * joint, 100 triangles a car and 500 at most.
 */
export function ice1Lod(params?: ParamValues, variant: Ice1Variant = {}): MeshBuilder {
  const p = resolveParams(ICE1_PARAMS, params);
  const unit = p.unit as Ice1Selection;
  const ice2 = !!variant.ice2;
  const palette = ice2 ? ICE2_PALETTE : ICE1_PALETTE;
  if (unit === "train") {
    const slots = ice1Train(Number(p.cars));
    return iceTrainLod(palette, slots, (slot) => ICE1_WALLS[slot.car], (slot, k) => ice1CarLod(slot.car, ice2, { cx: (slot.lo + slot.hi) / 2, turned: slot.turned, section: k }), ice2 ? undefined : ICE1_BELLOWS_FAR);
  }
  const { body, parts } = ice1CarLod(unit, ice2);
  return fitUnit({ palette, bodies: [body], parts }, 100);
}

/**
 * A car for distant views: the ICE 1's (ice1CarShape, ice1Cars.ts) or, with `ice2`, the ICE 2's
 * drawn here: the long sloping nose with its windscreen, the bodies' sections and the red band,
 * the coaches' dark window band, the skirts between and
 * beyond the bogies, the bogies and the power car's roof hatches (no
 * pantograph). Centred on x = 0 facing +X; in a train (`place`) moved to its
 * centre cx, turned there when `turned`, in its section with its inner ends
 * hidden under the bellows and an intermediate car's bogies the first to give way.
 */
export function ice1CarLod(unit: Ice1Unit, ice2 = false, place?: { cx: number; turned: boolean; section: number }): { body: UnitBody; parts: LodPart[] } {
  // car x to model x: the car's place in a train
  const T = (x: number) => (!place ? x : place.turned ? place.cx - x : place.cx + x);
  const power = unit === "powerCar";
  const { body, running, roof, belly, half } = ice2 ? ice2CarShape(power ? "powerCar" : "coach", T) : ice1CarShape(unit, T);
  const parts: LodPart[] = [
    ...(place && !power ? running.map((q) => ({ ...q, optional: 5 })) : running),
    ...skirtParts(belly, 0.5, half, "skirt"),
    ...roof,
  ];
  if (!place) return { body, parts };
  const inner: UnitBody = { ...body, rear: { ...body.rear, hidden: true }, ...(power ? {} : { front: { ...body.front, hidden: true } }), section: place.section };
  const moved = shiftBody(inner, place.cx);
  return { body: place.turned ? turnBody(moved, place.cx) : moved, parts: parts.map((q) => ({ ...q, section: place.section })) };
}

/** What a distant car is made of: its body, its bogies and roof, its belly's lower line (placed by T) and half width. */
export interface Ice1Far { body: UnitBody; running: LodPart[]; roof: LodPart[]; belly: Pt[]; half: number }

/** An ICE 2 car for distant views (ice1CarLod), its parts placed by T. */
function ice2CarShape(unit: Ice2Car, T: (x: number) => number): Ice1Far {
  const L = LAYOUTS[unit];
  const centre = L.length / 2;
  const X = (x: number) => bOf(L.map, x) - centre;
  const power = unit === "powerCar";
  // at a distance the ICE 2 power car's stripe runs at the coaches' height (its sweep to the nose left out)
  const v = power ? powerVolume(ice2Bands(3.8)) : coachVolume();
  const rect = (b: PxBox) => { const r = sideBox(L.map, b); return { u: [r.x0 - centre, r.x1 - centre] as const, y: [r.y0, r.y1] as const, mat: LOD_GLASS }; };
  const windows = power ? [] : [rect([15, 13, 250, 22])];
  const body = coachBody([{ v, X: (b) => b - centre }], { y0: 0.5, windows, ...(power ? { frontWindows: [{ u: [-1.18, 1.18], y: [2.3, 3.32], mat: LOD_GLASS }] } : {}) });
  const bogies = power ? ICE2_POWER_BOGIES : ICE2_COACH_BOGIES;
  const running = bogieParts(bogies.map((x) => [T(X(x)), (power ? 1.5 + 0.52 : 1.25 + 0.46) + 0.2] as const), 0.5);
  return {
    body, running,
    roof: power ? [roofPart("roofGrey", T(X(14.5)), T(X(3.6)), 0.7, 0.65, 3.78, 3.84)] : [],
    belly: (v.bottom ?? []).map(([b, y]): Pt => [T(b - centre), y]), half: 1.5 * L.kZ - 0.02,
  };
}

export function ice1(params?: ParamValues, variant: Ice1Variant = {}): MeshBuilder {
  const p = resolveParams(ICE1_PARAMS, params);
  const unit = p.unit as Ice1Selection;
  const ice2 = !!variant.ice2;
  if (unit === "train") {
    const coach = new Coach({ ...(ice2 ? ICE2_PALETTE : ICE1_PALETTE), ...ICE_TRAIN_PALETTE }, 0);
    return iceArticulated(coach.m, ice1Train(Number(p.cars)), (slot) => ICE1_WALLS[slot.car], (slot) => drawIce1Car(coach.m, slot.car, ice2, true), ice2 ? undefined : ICE1_BELLOWS);
  }
  if (ice2) return unit === "powerCar" ? powerCar() : coach();
  const { m } = new Coach(ICE1_PALETTE, 0);
  drawIce1Car(m, unit, false, false);
  return m;
}

/**
 * A car of the ICE 1 (ICE 2 with `ice2`) drawn into `m`, centred on x = 0 facing
 * +X; in a train (`inTrain`) it leaves out its gangway frames, which the
 * joints' bellows replace, and keeps its couplers.
 */
export function drawIce1Car(m: MeshBuilder, unit: Ice1Unit, ice2: boolean, inTrain: boolean): void {
  if (ice2) {
    if (unit === "powerCar") powerCar(m);
    else coach(m, !inTrain);
  } else if (unit === "powerCar") drawIce1Power(m, inTrain);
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
/** The bellows over the gangway between two cars (z, y): the coaches' gangway frame. */
const ICE_BELLOWS: Array<[number, number]> = [[-0.72, 1.15], [0.72, 1.15], [0.72, 3.35], [-0.72, 3.35]];
/** The ICE 1's: a ribbed ring of nearly the bodies' own outline (photo-bordrestaurant.jpg), and a plain one from afar. */
const mirrored = (half: Array<[number, number]>): Array<[number, number]> => [...half.map(([z, y]): [number, number] => [-z, y]).reverse(), ...half];
const ICE1_BELLOWS = mirrored([[1.1, 0.42], [1.4, 0.72], [1.43, 1.0], [1.43, 1.8], [1.38, 2.6], [1.33, 3.05], [1.22, 3.32], [1.05, 3.5], [0.75, 3.63]]);
const ICE1_BELLOWS_FAR = mirrored([[1.36, 0.6], [1.2, 3.4]]);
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
export function iceTrainLod<C extends string>(palette: Record<string, MaterialSpec>, slots: readonly IceSlot<C>[], walls: (slot: IceSlot<C>) => readonly [number, number], car: (slot: IceSlot<C>, k: number) => { body: UnitBody; parts: LodPart[] }, profile = ICE_BELLOWS): MeshBuilder {
  const built = slots.map(car);
  const spans = iceSpans(slots, walls);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, ICE_HINGE_Y, 0])),
    joints: slots.slice(0, -1).map((_, i) => ({ sections: [i, i + 1] as [number, number], front: spans[i]![0], rear: spans[i + 1]![1], profile })),
    maxBendDeg: ICE_MAX_BEND_DEG,
  };
  return fitUnit({ palette, bodies: built.map((b) => b.body), parts: built.flatMap((b) => b.parts), sections }, Math.min(ICE_TRAIN_LOD, 100 * slots.length));
}

/** A polyline (source x, y) with extra stations where it crosses the bands' edges. */
function withEdges(pts: Pt[], bands: Array<[number, number, string]>): Pt[] {
  const out = [...pts];
  for (const [y] of bands.slice(1))
    for (let i = 0; i + 1 < pts.length; i++) {
      const [xa, ya] = pts[i]!;
      const [xb, yb] = pts[i + 1]!;
      if ((y - ya) * (y - yb) < -1e-9) out.push([xa + ((y - ya) / (yb - ya)) * (xb - xa), y]);
    }
  return out;
}

/** The ICE 2 power car's body: the nose sloping from the coupler to the roof, the skirts between and beyond the bogies. */
function powerVolume(bands: Array<[number, number, string]>): Volume {
  const L = LAYOUTS.powerCar;
  const B = (x: number) => bOf(L.map, x);
  const asc = (pts: Pt[]) => pts.map(([x, y]): Pt => [B(x), y]).sort((a, b) => a[0] - b[0]);
  const [b1, b2] = ICE2_POWER_BOGIES;
  return {
    name: "body",
    section: L.section,
    // the XML plan's rounded nose (half widths 1.1, 1.3, 1.5 at 0, 0.1, 0.3 m)
    plan: asc([[0, 1.1 * POWER_K_Z], [0.1, 1.3 * POWER_K_Z], [0.3, 1.5 * POWER_K_Z], [20.5, 1.5 * POWER_K_Z]]),
    top: asc(withEdges([[0, 1.4], [0.3, 1.8], [2.5, 3.6], [3.3, 3.8], [20.5, 3.8]], bands)),
    // the nose's undercut, the skirts down to 0.1 m and open over the bogies
    bottom: asc(withEdges([[0, 0.9], [0.4, 0.3], [0.9, 0.1], [b1 - 2.07, 0.1], [b1 - 2.02, 0.5], [b1 + 2.02, 0.5], [b1 + 2.07, 0.1], [b2 - 2.07, 0.1], [b2 - 2.02, 0.5], [b2 + 2.02, 0.5], [b2 + 2.07, 0.1], [20.5, 0.1]], bands)),
    bands,
  };
}

/** The ICE 2 coach's body: the skirts between and beyond the bogies. */
function coachVolume(): Volume {
  const L = LAYOUTS.coach;
  const B = (x: number) => bOf(L.map, x);
  const asc = (pts: Pt[]) => pts.map(([x, y]): Pt => [B(x), y]).sort((a, b) => a[0] - b[0]);
  const [b1, b2] = ICE2_COACH_BOGIES;
  return {
    name: "body",
    section: L.section,
    plan: asc([[0.15, 1.5 * L.kZ], [26.25, 1.5 * L.kZ]]),
    bottom: asc([[0.15, 0.1], [b1 - 1.85, 0.1], [b1 - 1.8, 0.5], [b1 + 1.8, 0.5], [b1 + 1.85, 0.1], [b2 - 1.85, 0.1], [b2 - 1.8, 0.5], [b2 + 1.8, 0.5], [b2 + 1.85, 0.1], [26.25, 0.1]]),
    bands: ice2Bands(3.8),
  };
}

/** The ICE 2 power car. */
function powerCar(into?: MeshBuilder): MeshBuilder {
  const L = LAYOUTS.powerCar;
  const c = new Coach(ICE2_PALETTE, L.length / 2, into);
  const m = c.m;
  const B = (x: number) => bOf(L.map, x);
  const box = (b: PxBox) => sideBox(L.map, b);
  const body = powerVolume(ice2PowerBands());
  m.scope("body", () => {
    c.volume(body);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("stripe", () => ice2PowerStripe(c, body, s));
        m.scope("cab window", () => c.window(body, s, box([19, 9, 23, 13]), { frame: "frame", glass: "cabGlass", fw: 0.05 }));
        m.scope("grilles", () => ([[35, 7, 48, 13], [49, 7, 62, 13], [160, 7, 173, 14], [174, 7, 187, 14]] as PxBox[]).forEach((g, i) => m.scope(`grille ${i + 1}`, () => grille(c, body, s, box(g)))));
        // the door carries the stripe at the sides' height
        m.scope("door", () => c.door({ ...body, bands: ice2Bands(3.8) }, s, box([62, 14, 71, 28]), "bands", { seam: 0.02 }));
        m.scope("logo", () => {
          // in the stripe (rows 19.9 - 21.65: 1.64 - 1.84 m)
          c.sidePanel(body, "white", s, box([178.5, 19.9, 185.5, 21.65]), 0.007, 0.004);
          c.sidePanel(body, "red", s, box([179.5, 20.2, 184.5, 21.35]), 0.01, 0.003);
        });
        m.scope("lettering", () => {
          const b = box([90, 7, 112, 20]);
          spacedLetters(c, body, s, "ICE", b, "lettering", 0.006);
        });
      });
  });
  m.scope("cab", () => {
    const X = (x: number) => c.X(B(x));
    const slope = { x0: X(0.3), y0: 1.8, x1: X(2.5), y1: 3.6 };
    const lower = { x0: X(0), y0: 1.4, x1: X(0.3), y1: 1.8 };
    const face = { x0: X(0), y0: 0.9, x1: X(0), y1: 1.4 };
    m.scope("windscreen", () => {
      slopePanel(m, "frame", 1, slope, -1.18, 1.18, 2.3, 3.32, 0.006, 0.01);
      slopePanel(m, "cabGlass", 1, slope, -1.12, 1.12, 2.36, 3.26, 0.014, 0.006);
    });
    // x_inc rows 21..22: the headlights (columns 3..10, 21..28) and the grille between them
    m.scope("lamps", () => {
      for (const [k, s] of [-1, 1].entries())
        m.scope(`lamp ${k + 1}`, () => {
          slopePanel(m, "frame", 1, lower, s * 0.55, s * 1.25, 1.52, 1.74, 0.006, 0.01);
          slopePanel(m, "lampYellow", 1, lower, s * 0.83, s * 1.17, 1.55, 1.71, 0.014, 0.006);
          slopePanel(m, "lampRed", 1, lower, s * 0.61, s * 0.77, 1.57, 1.69, 0.014, 0.006);
        });
      slopePanel(m, "frame", 1, lower, -0.4, 0.4, 1.56, 1.7, 0.008, 0.01);
      for (const y of [1.585, 1.625, 1.665]) slopePanel(m, "grille", 1, lower, -0.36, 0.36, y, y + 0.018, 0.012, 0.004);
    });
    // the class 402's coupler flap: two halves meeting down the middle, the Scharfenberg coupler's guide horn under it
    m.scope("coupler flap", () => {
      slopePanel(m, "rubber", 1, face, -0.008, 0.008, 0.9, 1.4, 0.006, 0.004);
      slopePanel(m, "rubber", 1, { x0: X(0), y0: 0.9, x1: X(0.4), y1: 0.3 }, -0.008, 0.008, 0.32, 0.9, 0.006, 0.004);
      m.scope("guide horn", () => block(m, "coupler", X(0.2), X(-0.12), 0.64, 0.72, 0.04, 0.2));
    });
  });
  m.scope("rear end", () => {
    const wall = B(20.5);
    m.scope("end door", () => c.door(body, -1, { x0: -0.35, x1: 0.35, y0: 1.2, y1: 3.0 }, "white", { end: true, seam: 0.02 }));
    m.scope("tail lamps", () => {
      for (const z of [-1.0, 1.0]) {
        const lens = ngon(10, 0.07, 0, z, 1.65);
        m.sweep("lampRed", "x", lens, c.X(wall) - 0.002, lens, c.X(wall) - 0.03);
      }
    });
    m.scope("coupler", () => centreCoupler(m, -1, c.X(wall + 0.9), c.X(0), 1.0));
  });
  m.scope("roof equipment", () => {
    const X = (x: number) => c.X(B(x));
    m.scope("hatches", () => {
      roofBox(m, "roofGrey", X(3.6), X(6.3), 3.79, 1.4, 0.05, 0.05);
      roofBox(m, "roofGrey", X(6.8), X(14.5), 3.79, 1.4, 0.05, 0.05);
    });
    m.scope("platform", () => roofBox(m, "platform", X(14.5), X(19.7), 3.79, 1.6, 0.04, 0.03));
    m.scope("pantographs", () => m.scope("pantograph", () => pantograph(m, { x: X(17.4), roof: 3.83, hinge: -1, raised: true })));
  });
  m.scope("running gear", () => {
    ICE2_POWER_BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => unitBogie(c, c.X(B(x)), { wb: 3.0, r: 0.52, motor: true, top: 0.6, frame: 1.0 })));
    m.scope("transformer", () => block(m, "equipment", c.X(B(12.6)), c.X(B(9.4)), 0.25, 0.5, -1.1, 1.1));
  });
  return m;
}

/** The ICE 2 coach. */
function coach(into?: MeshBuilder, gangways = true): MeshBuilder {
  const L = LAYOUTS.coach;
  const c = new Coach(ICE2_PALETTE, L.length / 2, into);
  const m = c.m;
  const B = (x: number) => bOf(L.map, x);
  const box = (b: PxBox) => sideBox(L.map, b);
  const body = coachVolume();
  // the plug doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => ICE2_DOORS.map(([a, b]) => c.doorOpening(s, box([a, 9, b, 36]), 0.02)));
  m.scope("body", () => {
    c.volume(body);
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => coachSide(c, body, s, box));
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const wall = e > 0 ? B(0.15) : B(26.25);
      const face = e > 0 ? L.length : 0;
      if (gangways) m.scope("gangway", () => {
        const [a, b] = [c.X(wall) - e * 0.02, c.X(face) - e * 0.01].sort((p, q) => p - q) as [number, number];
        for (const z of [-1, 1]) block(m, "rubber", a, b, 1.15, 3.35, ...side(z, 0.5, 0.72));
        block(m, "rubber", a, b, 3.15, 3.35, -0.5, 0.5);
        block(m, "rubber", a, b, 1.15, 1.3, -0.5, 0.5);
      });
      m.scope("coupler", () => centreCoupler(m, e, c.X(wall - e * 0.9), c.X(face), 0.95));
    });
  m.scope("running gear", () => {
    ICE2_COACH_BOGIES.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => unitBogie(c, c.X(B(x)), { wb: 2.5, r: 0.46, top: 0.55, air: true, frame: 1.0 })));
    m.scope("underframe", () => {
      block(m, "equipment", c.X(B(15.8)), c.X(B(10.6)), 0.2, 0.5, -1.0, 1.0);
    });
  });
  return m;
}

/** A coach's passenger doors, one at each end: their native x columns (rows 9..36). */
const ICE2_DOORS: ReadonlyArray<readonly [number, number]> = [[4, 13], [252, 261]];

/** The ICE 2 coach's side: the dark window band and its glass, the doors, the logo. */
function coachSide(c: Coach, v: Volume, s: number, box: (b: PxBox) => Box): void {
  const m = c.m;
  const glass = (b: PxBox) => c.sidePanel(v, "glass", s, box(b), 0.014, 0.004);
  const glassBox = (b: Box) => c.sidePanel(v, "glass", s, b, 0.014, 0.004);
  m.scope("window band", () => c.sidePanel(v, "band", s, box([15, 13, 250, 22]), 0.006, 0.02));
  m.scope("windows", () =>
    ([[23, 27], [35, 39], [45, 60], [66, 81], [87, 102], [108, 123], [129, 144], [150, 165], [171, 186], [192, 207], [213, 228], [234, 247]] as const).forEach(([a, b], i) =>
      m.scope(`window ${i + 1}`, () => glass([a, 14, b, 21])),
    ),
  );
  m.scope("doors", () =>
    ICE2_DOORS.forEach(([a, b], i) =>
      m.scope(`door ${i + 1}`, () => {
        // one plug leaf sliding toward the car's middle, its window riding on it (doors.ts)
        const d = box([a, 9, b, 36]);
        const mid = (v.plan[0]![0] + v.plan[v.plan.length - 1]![0]) / 2;
        c.door(v, s, d, "bands", {
          seam: 0.02,
          opens: { kind: "plug", leaves: 1, toward: (d.x0 + d.x1) / 2 < mid ? "high" : "low" },
          leafWork: (clip) => {
            const w = clip(box([a + 2, 12, b - 2, 23]));
            if (w) glassBox(w);
          },
        });
      }),
    ),
  );
  m.scope("logo", () => {
    // in the stripe beside the front door (rows 24.7 - 26.5: 1.65 - 1.83 m)
    c.sidePanel(v, "white", s, box([15.5, 24.7, 20.5, 26.5]), 0.006, 0.004);
    c.sidePanel(v, "red", s, box([16.3, 25.0, 19.7, 26.2]), 0.01, 0.003);
  });
}

/**
 * The ICE 2 power car's stripe on side s: the body's band painted over in white
 * from 0.9 m behind the tip, a sweep rising from it to the coaches' stripe 3.4 m behind the tip
 * (the photographs: from the coupler flap's flank up under the cab window) and the stripe on to the
 * rear end, laid on the flat side (full width from 0.3 m back, 0.9 - 3.3 m high).
 */
function ice2PowerStripe(c: Coach, v: Volume, s: number): void {
  const m = c.m;
  const B = (x: number) => bOf(POWER_MAP, x);
  const [xa, xb, end] = [0.9, 3.4, 20.5];
  c.sidePanel(v, "white", s, { x0: B(end), x1: B(xa), y0: 1.2, y1: 1.53 }, 0.003, 0.003);
  c.sidePanel(v, "red", s, { x0: B(end), x1: B(xb), y0: ICE2_STRIPE[0], y1: ICE2_STRIPE[1] }, 0.005, 0.003);
  const z = s * (1.5 * POWER_K_Z + 0.005);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const n = 8;
  const at = (i: number) => {
    const t = i / n, k = smooth(t);
    return { x: c.X(B(xa + t * (xb - xa))), lo: 1.21 + (ICE2_STRIPE[0] - 1.21) * k, hi: 1.52 + (ICE2_STRIPE[1] - 1.52) * k };
  };
  for (let i = 0; i < n; i++) {
    // body x falls toward the rear: the rear station first, as sidePanel lays its quads
    const [r, f] = [at(i + 1), at(i)];
    m.slab("red", [[r.x, r.lo, z], [f.x, f.lo, z], [f.x, f.hi, z], [r.x, r.hi, z]], [0, 0, -s * 0.003]);
  }
}

/** A grille: a frame and horizontal slats. */
function grille(c: Coach, v: Volume, s: number, b: Box): void {
  c.sidePanel(v, "grille", s, b, 0.006, 0.02);
  const n = Math.max(2, Math.round((b.y1 - b.y0) / 0.1));
  for (let i = 0; i < n; i++) {
    const y0 = b.y0 + 0.04 + ((b.y1 - b.y0 - 0.08) * i) / n;
    c.sidePanel(v, "slat", s, { x0: b.x0 + 0.04, x1: b.x1 - 0.04, y0, y1: y0 + ((b.y1 - b.y0 - 0.08) / n) * 0.5 }, 0.012, 0.006);
  }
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
