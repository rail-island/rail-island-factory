// The MAV MDmot, Ganz-MAVAG's diesel-hydraulic multiple unit of the Hungarian
// State Railways (1970-1976, built as class MDa): one design `veh-mav-mdmot`
// whose `unit` picks the car of the set - the short twin-cab baggage motor car
// MDmot (the default), the first-class trailer Ax, the second-class trailer Bx
// or the driving trailer Btx with its baggage room. A four-car set is MDmot,
// Bx, Ax, Btx (82.38 m); a six-car set adds two Bx (127.18 m).
//
// Drawn from photographs of every car (assets/mav-mdmot/SOURCES.md), measured with solved cameras
// (mdmotCab.ts); the native vlakosimdb XML and BMPs (assets/mav-mdmot/native) agree with them on the
// side layouts within a decimetre and are kept as the measured comparison (unitComparison.ts).
// Lengths over buffers are the published ones (15.52 m, 22.40 m, 22.06 m), widths 2.85 m. The motor
// car is MDmot 3038, the driving trailer Btx 039. Every car faces +X: the motor car's leading cab is
// the one away from the radiator hump, whose end couples to the coaches on the photographs of trains,
// and the driving trailer's cab is at +X. See docs/models/foreign-units.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import { Coach, sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { block, side } from "./vehicleParts.ts";
import { DMU_CATALOG, enumParam } from "./emuParts.ts";
import { coupledTrain, type CoupledJoint, type SideMap } from "./unitParts.ts";
import { LOD_GLASS, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, roofPart, shiftBody, sideGlass, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import { CAB_JOIN, DOME_JOIN, EndFrame, GUTTER, HALF_W, MOTOR_ROOF, SOLE, TRAILER_ROOF, TRAILER_SOLE, cabSpec, domeSpec, mdmotBuffers, mdmotCab, mdmotCabFoot, mdmotCoupling } from "./mdmotCab.ts";
import { WHEEL_R, ladder, mdmotBogie, motorUnderframe, stepPod, trailerUnderframe } from "./mdmotUnder.ts";

export type MdmotUnit = "motorCar" | "trailerAx" | "trailerBx" | "drivingTrailer";

/** The full train's car counts: the motor car and the driving trailer, up to the real four-car set (two trailers between them). */
export const MDMOT_MIN_CARS = 2;
export const MDMOT_MAX_CARS = 4;

export const MDMOT_PARAMS: readonly ParamSpec[] = [
  enumParam("unit", "Car", {
    motorCar: "Motor car",
    trailerAx: "Ax",
    trailerBx: "Bx",
    drivingTrailer: "Driving trailer",
    train: "Full train",
  }),
  {
    ...enumParam("cars", "Cars", Object.fromEntries(Array.from({ length: MDMOT_MAX_CARS - MDMOT_MIN_CARS + 1 }, (_, i) => [String(i + MDMOT_MIN_CARS), `${i + MDMOT_MIN_CARS} cars`]))),
    default: "4",
    when: { name: "unit", values: ["train"] },
  },
];

/** The published width 2.85 m. */
export const MDMOT_WIDTH = 2.85;

const PALETTE: Record<string, MaterialSpec> = {
  red: { color: "#c43a24", roughness: 0.5 },
  redDark: { color: "#a22c18", roughness: 0.55 },
  seamRed: { color: "#7a2214", roughness: 0.7 },
  roof: { color: "#6f7282", roughness: 0.7 },
  roofSeam: { color: "#4d505c", roughness: 0.75 },
  roofDark: { color: "#3c3e46", roughness: 0.8 },
  sill: { color: "#565865", roughness: 0.7 },
  beam: { color: "#434758", roughness: 0.75 },
  shade: { color: "#2a2c36", roughness: 0.85 },
  steel: { color: "#64605d", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#43403e", roughness: 0.7 },
  plough: { color: "#4a4e60", roughness: 0.75 },
  facePanel: { color: "#e6ad60", roughness: 0.5 },
  lampRim: { color: "#b9843f", roughness: 0.5 },
  trim: { color: "#d2a23c", roughness: 0.5 },
  rail: { color: "#dfae3e", roughness: 0.5 },
  stripe: { color: "#ecc27a", roughness: 0.5 },
  frame: { color: "#77747a", roughness: 0.5 },
  glass: { color: "#2b303c", metallic: 0.2, roughness: 0.15, glass: true },
  frosted: { color: "#8c8f94", roughness: 0.4, glass: true },
  cabGlass: { color: "#5b6475", metallic: 0.2, roughness: 0.15, glass: true },
  doorGrey: { color: "#9a9290", roughness: 0.55 },
  grille: { color: "#454650", roughness: 0.7 },
  louvre: { color: "#1f2025", roughness: 0.8 },
  plate: { color: "#17171a", roughness: 0.6 },
  black: { color: "#1b1b1e", roughness: 0.8 },
  marking: { color: "#f2f0ea", roughness: 0.5 },
  ring: { color: "#55565c", metallic: 0.2, roughness: 0.5 },
  lampWhite: { color: "#e2e5e6", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#7d1a17", roughness: 0.3, lamp: { role: "tail" } },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  bufferRim: { color: "#dcd8cc", roughness: 0.6 },
  bufferDark: { color: "#2c2d31", roughness: 0.6 },
  couplingSteel: { color: "#6b6c72", metallic: 0.2, roughness: 0.6 },
  bogieFrame: { color: "#403d3b", roughness: 0.85 },
  axleBox: { color: "#55514d", roughness: 0.7 },
  springDark: { color: "#5b5753", roughness: 0.7 },
  underframe: { color: "#2c2a29", roughness: 0.9 },
  underframeBox: { color: "#4b4744", roughness: 0.85 },
  engine: { color: "#33312f", roughness: 0.85 },
  tank: { color: "#575450", roughness: 0.8 },
};

/** A span [d0, d1] behind the front buffers' faces. */
type Span = readonly [number, number];
interface Window { d: Span; y?: Span; kind?: "frosted" | "blind" | "cab" | "narrow" }
interface Door {
  d: Span;
  /** Its leaves' windows. */
  lights: readonly Span[];
  /** The motor car's and the baggage room's red double leaves, which stay shut; else a coach's one grey leaf. */
  baggage?: boolean;
  /** Its steps: a rung ladder, or a coach's pod (the Btx's front one between wide cheeks). */
  steps: "ladder" | "pod" | "widePod";
}

interface CarLayout {
  /** Length over buffers. */
  length: number;
  /** The body's foot. */
  foot: number;
  roof: Pt[];
  /** Cab ends (+1 the +X end); the others are flat, with a gangway. */
  cabs: readonly number[];
  gangways: readonly number[];
  windows: readonly Window[];
  windowY: Span;
  /** Drop lights: the sash bar's lower edge. */
  sash?: number;
  doors: readonly Door[];
  /** Louvred openings in the side. */
  grilles: readonly Span[];
  /** The first-class car's yellow line over the windows. */
  line?: Span;
  numerals: ReadonlyArray<{ text: string; d: number }>;
  bogies: { d: readonly [number, number]; wb: number; motor: boolean };
  /** The boxes under a trailer's floor: d0, d1, foot. */
  boxes: ReadonlyArray<readonly [number, number, number]>;
}

/** vlakosimdb's heights against the photographs: its roofs and windows are 1.07 times too low (the comparison undoes it). */
export const MDMOT_K_Y = 1.07;
/** The motor car's width scale (its XML section is 2.8 m wide), for the comparison. */
export const MDMOT_K_Z = MDMOT_WIDTH / 2.8;

/** The end walls of the coaches stand 0.70 m behind the buffer faces. */
const END_WALL = 0.7;
/** The red ring round a coach's end, and where its roof reaches the crown. */
const END_RING = 0.96;

/** Ax and Bx, alike end for end: twelve windows, a door at each end. */
const trailer = (cls: string, first: boolean): CarLayout => ({
  length: 22.4,
  foot: TRAILER_SOLE,
  roof: TRAILER_ROOF,
  cabs: [],
  gangways: [1, -1],
  windows: ([[2.3, 3.2], [3.6, 4.62], [5.12, 6.16], [6.67, 7.71], [8.28, 9.32], [9.88, 10.92], [11.48, 12.52], [13.08, 14.12], [14.69, 15.73], [16.24, 17.28], [17.78, 18.8], [19.2, 20.1]] as const).map((d, i): Window => ({ d, ...(!first && i === 0 ? { kind: "frosted" } : {}) })),
  windowY: [2.0, 2.95],
  sash: 2.48,
  doors: [{ d: [1.2, 2.0], lights: [[1.36, 1.84]], steps: "pod" }, { d: [20.4, 21.2], lights: [[20.56, 21.04]], steps: "pod" }],
  grilles: [],
  ...(first ? { line: [2.06, 20.34] as Span } : {}),
  numerals: [{ text: cls, d: 3.4 }, { text: cls, d: 19.0 }],
  bogies: { d: [3.45, 18.95], wb: 2.5, motor: false },
  boxes: [[6.9, 8.5, 0.45], [9.2, 11.3, 0.4], [13.6, 14.7, 0.55]],
});

const LAYOUTS: Record<MdmotUnit, CarLayout> = {
  motorCar: {
    length: 15.52,
    foot: SOLE,
    roof: MOTOR_ROOF,
    cabs: [1, -1],
    gangways: [],
    // cab windows, and the machine room's three; the two wide ones between are blinds
    windows: [
      { d: [1.175, 1.945], kind: "cab" },
      { d: [5.12, 5.73], kind: "narrow" }, { d: [6.05, 7.16], kind: "blind" }, { d: [7.45, 8.06], kind: "narrow" }, { d: [8.38, 9.48], kind: "blind" }, { d: [9.8, 10.41], kind: "narrow" },
      { d: [13.575, 14.345], kind: "cab" },
    ],
    windowY: [2.271, 2.927],
    doors: [
      { d: [2.48, 3.67], lights: [[2.66, 2.95], [3.23, 3.53]], baggage: true, steps: "ladder" },
      { d: [11.85, 13.04], lights: [[11.99, 12.29], [12.57, 12.86]], baggage: true, steps: "ladder" },
    ],
    grilles: [],
    numerals: [],
    bogies: { d: [3.735, 11.785], wb: 2.4, motor: true },
    boxes: [],
  },
  trailerAx: trailer("1", true),
  trailerBx: trailer("2", false),
  drivingTrailer: {
    length: 22.06,
    foot: TRAILER_SOLE,
    roof: TRAILER_ROOF,
    cabs: [1],
    gangways: [-1],
    windows: [
      { d: [1.175, 2.03], kind: "cab" },
      { d: [3.98, 4.61], y: [2.23, 2.96], kind: "narrow" },
      ...[7.84, 9.505, 11.17, 12.835, 14.5, 16.165, 17.83].map((d): Window => ({ d: [d, d + 1.04] })),
      { d: [19.2, 20.05], kind: "frosted" },
    ],
    windowY: [2.0, 2.95],
    sash: 2.48,
    doors: [
      { d: [2.56, 3.72], lights: [[2.7, 3.0], [3.29, 3.59]], baggage: true, steps: "ladder" },
      { d: [6.55, 7.37], lights: [[6.72, 7.2]], steps: "widePod" },
      { d: [20.21, 21.03], lights: [[20.38, 20.86]], steps: "pod" },
    ],
    grilles: [[4.84, 5.47]],
    numerals: [{ text: "2", d: 7.6 }, { text: "2", d: 19.03 }],
    bogies: { d: [3.46, 18.96], wb: 2.5, motor: false },
    boxes: [[9.28, 11.46, 0.4], [13.8, 14.81, 0.55]],
  },
};

/** The design's cars' lengths over buffers. */
export function mdmotLength(unit: MdmotUnit): number {
  return LAYOUTS[unit].length;
}

/**
 * The native side BMP's columns for the comparison: the motor car's left end, 0.26 m off its canvas,
 * is the hump's, at -X (the photographs' leading cab is the other one).
 */
export const MDMOT_MAPS: { motorCar: SideMap } = { motorCar: { x0: -0.26, H: 4, k: -1, kY: MDMOT_K_Y } };

/** A box over d behind the front buffers and y, in the coach's source metres. */
const boxOf = (L: CarLayout, d: Span, y: Span): Box => ({ x0: L.length - d[1], x1: L.length - d[0], y0: y[0], y1: y[1] });

/** A car's body: side walls and roof between its cabs, the roof starting behind each dome; then a coach's red end rings. */
function volumesMdmot(L: CarLayout): Volume[] {
  const crown = L.roof[L.roof.length - 1]![0];
  const half: Pt[] = [[-HALF_W, L.foot], [HALF_W, L.foot], ...L.roof.map(([y, z]): Pt => [z, y])];
  const section: Pt[] = [...half, ...[...L.roof].reverse().map(([y, z]): Pt => [-z, y])];
  const front = L.cabs.includes(1), rear = L.cabs.includes(-1);
  const [x0, x1] = [rear ? CAB_JOIN : END_RING, L.length - (front ? CAB_JOIN : END_RING)];
  const shut = GUTTER + 0.001;
  // a coach's roof falls over its last half metre
  const fall: Pt[] = [[END_WALL, crown - 0.24], [0.78, crown - 0.13], [END_RING, crown - 0.035], [1.2, crown]];
  const cabTop: Pt[] = [[CAB_JOIN, shut], [DOME_JOIN - 0.001, shut], [DOME_JOIN, crown]];
  const mirror = (p: Pt[]): Pt[] => p.map(([x, y]): Pt => [L.length - x, y]).reverse();
  const inside = fall.slice(2);
  const body: Volume = {
    name: "body",
    section,
    plan: [[x0, HALF_W], [x1, HALF_W]],
    top: [...(rear ? cabTop : inside), ...mirror(front ? cabTop : inside)],
    bands: [...(L.foot === SOLE ? [[SOLE, 1.148, "sill"] as [number, number, string]] : []), [L.foot === SOLE ? 1.148 : L.foot, GUTTER, "red"], [GUTTER, crown, "roof"]],
  };
  const ring = (e: number): Volume => {
    const plan: Pt[] = [[END_WALL, 1.375], [0.76, 1.415], [0.83, HALF_W], [END_RING, HALF_W]];
    const top = fall.slice(0, 3);
    return { name: "end", section, plan: e < 0 ? plan : mirror(plan), top: e < 0 ? top : mirror(top), bands: [[L.foot, crown, "red"]] };
  };
  return [body, ...L.gangways.map(ring)];
}

/** A car of the MAV MDmot set, or the full train. */
export function mavMdmot(params?: ParamValues): MeshBuilder {
  const p = resolveParams(MDMOT_PARAMS, params);
  if (p.unit === "train") return train(Number(p.cars));
  const unit = p.unit as MdmotUnit;
  const c = new Coach(PALETTE, LAYOUTS[unit].length / 2);
  drawCar(c, unit, []);
  return c.m;
}

/** A car into the coach's builder, facing +X and centred on x = 0 of its frame; the gangway frames at the ends `covered` (+1, -1) stay under a train's bellows. */
function drawCar(c: Coach, unit: MdmotUnit, covered: readonly number[]): void {
  const L = LAYOUTS[unit];
  const m = c.m;
  const tip = L.length / 2;
  const btx = unit === "drivingTrailer";
  const volumes = volumesMdmot(L);
  const body = volumes[0]!, rings = volumes.slice(1);
  // the passenger doors open through doorways, so an open one shows the interior (doors.ts)
  body.openings = [1, -1].flatMap((s) => L.doors.filter((d) => !d.baggage).map((d) => c.doorOpening(s, boxOf(L, d.d, DOOR_Y), DOOR_SEAM)));
  m.scope("body", () => {
    c.volume(body);
    rings.forEach((v, i) => m.scope(`end ${i + 1}`, () => c.volume(v)));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(c, body, L, unit, s));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => {
    if (L.cabs.includes(e)) {
      mdmotCab(m, { e, tip, btx });
      mdmotCabFoot(m, { e, tip, btx });
    } else gangwayEnd(m, L, e, !covered.includes(e));
  });
  m.scope("buffers", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front" : "rear", () => {
      const beam = L.cabs.includes(e) ? 0.69 : 0.62;
      mdmotBuffers(m, e, tip, beam, unit === "motorCar", btx && e > 0);
      mdmotCoupling(m, e, tip, beam);
    });
  });
  m.scope("roof equipment", () => (unit === "motorCar" ? motorRoof(c, body) : trailerRoof(m, L)));
  m.scope("running gear", () => {
    const top = L.foot;
    L.bogies.d.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => mdmotBogie(c, tip - d, { wb: L.bogies.wb, motor: L.bogies.motor, top })));
    m.scope("underframe", () => {
      if (unit === "motorCar") motorUnderframe(m, top);
      else trailerUnderframe(m, top, tip - L.length + 1.0, tip - (btx ? 1.2 : 1.0), L.boxes.map(([d0, d1, y]) => [tip - d1, tip - d0, y] as const));
    });
    m.scope("steps", () => {
      for (const s of [1, -1]) for (const door of L.doors) {
        const [x0, x1] = [tip - door.d[1], tip - door.d[0]];
        if (door.steps === "ladder") ladder(m, "underframeBox", s, x0 + 0.2, x1 - 0.2, 0.45, top - 0.004, 3);
        else stepPod(m, s, x0, x1, top, door.steps === "widePod");
      }
    });
  });
}

// --- the full train -------------------------------------------------------------------------

/** One car of a train: its span lo..hi over the buffers (model x) and whether it is turned. */
export interface MdmotSlot {
  car: MdmotUnit;
  lo: number;
  hi: number;
  turned: boolean;
}

/**
 * The cars of a train of `n`, front first: the motor car, the trailers, the
 * driving trailer turned at the rear (its cab at -X). The trailers are Bx cars
 * and the Ax last, ahead of the driving trailer: the four-car set MDmot, Bx, Ax,
 * Btx (82.38 m); a three-car train runs with the Ax alone, a two-car train with
 * the driving trailer alone. Centred on x = 0.
 */
export function mdmotTrain(n: number): MdmotSlot[] {
  if (!Number.isInteger(n) || n < MDMOT_MIN_CARS || n > MDMOT_MAX_CARS) throw new Error(`an MDmot train of ${n} cars (the real set has ${MDMOT_MAX_CARS} at most)`);
  const middle: MdmotUnit[] = n === 2 ? [] : [...Array.from({ length: n - 3 }, (): MdmotUnit => "trailerBx"), "trailerAx"];
  const cars: MdmotUnit[] = ["motorCar", ...middle, "drivingTrailer"];
  let hi = cars.reduce((t, car) => t + LAYOUTS[car].length, 0) / 2;
  return cars.map((car, k) => {
    const slot: MdmotSlot = { car, lo: hi - LAYOUTS[car].length, hi, turned: k === n - 1 };
    hi = slot.lo;
    return slot;
  });
}

/** Whether a slot has a gangway at its end facing +X (front) or -X. */
const gangwayAt = (s: MdmotSlot, front: boolean): boolean => LAYOUTS[s.car].gangways.includes((front ? 1 : -1) * (s.turned ? -1 : 1));
/** Two cars meet with their gangways under one bellows where both have one at the joint. */
const gangwayJoint = (slots: readonly MdmotSlot[], k: number): boolean => gangwayAt(slots[k]!, false) && gangwayAt(slots[k + 1]!, true);

/** The buffers' height, where the cars hinge. */
const COUPLER_Y = 1.04;
/** Between two gangway ends the bellows spans the end walls, 0.70 m behind the buffer faces. */
const WALL = 0.7;
const GANGWAY_BELLOWS: Array<[number, number]> = [[-0.76, 1.12], [0.76, 1.12], [0.76, 3.44], [-0.76, 3.44]];
/** Where a cab is coupled, a small bellows round the screw couplings. */
const COUPLER_BELLOWS: Array<[number, number]> = [[-0.2, 0.9], [0.2, 0.9], [0.2, 1.15], [-0.2, 1.15]];
const MAX_BEND_DEG = 10;

function trainJoints(slots: readonly MdmotSlot[]): CoupledJoint[] {
  return slots.slice(0, -1).map((s, k) => {
    const g = gangwayJoint(slots, k);
    const d = g ? WALL : 0.3;
    return { front: s.lo + d, rear: s.lo - d, profile: g ? GANGWAY_BELLOWS : COUPLER_BELLOWS };
  });
}

/** The ends of slot k (+1 its own +X end, before turning) whose gangway is under a bellows. */
function coveredEnds(slots: readonly MdmotSlot[], k: number): number[] {
  const s = slots[k]!;
  const out: number[] = [];
  // the train's front (+X) side of the slot is the car's own +X end unless turned
  if (k > 0 && gangwayJoint(slots, k - 1)) out.push(s.turned ? -1 : 1);
  if (k < slots.length - 1 && gangwayJoint(slots, k)) out.push(s.turned ? 1 : -1);
  return out;
}

/**
 * The train as one articulated vehicle: each car a section hinged at the buffer
 * plane ahead of it on its own two bogies, a bellows between two gangway ends
 * (their gangway frames left out), a small one round the couplings where a cab
 * is coupled.
 */
function train(n: number): MeshBuilder {
  const slots = mdmotTrain(n);
  const m = new Coach({ ...PALETTE, bellows: { color: "#1c1c1e", roughness: 0.95 } }, 0).m;
  const draws = slots.map((s, k) => () =>
    m.scope(`car ${k + 1}`, () => {
      const cx = (s.lo + s.hi) / 2;
      const c = new Coach({}, LAYOUTS[s.car].length / 2, m);
      const draw = () => m.moved(([x, y, z]) => [x + cx, y, z], () => drawCar(c, s.car, coveredEnds(slots, k)));
      if (s.turned) m.turned(cx, draw);
      else draw();
    }),
  );
  coupledTrain(m, draws, slots.slice(0, -1).map((s) => s.lo), COUPLER_Y, trainJoints(slots), MAX_BEND_DEG);
  return m;
}

/** The doors' height, sill to head, and the width of the seam round a coach's. */
const DOOR_Y: Span = [1.16, 3.06];
const DOOR_SEAM = 0.022;

/** A bent handrail standing off side s at source x. */
function pipeRail(c: Coach, s: number, x: number, y0: number, y1: number): void {
  const z = s * (HALF_W + 0.065), w = s * (HALF_W - 0.01), X = c.X(x);
  c.m.rod("rail", [X, y0, z], [X, y1, z], 0.015, 6);
  for (const y of [y0 + 0.01, y1 - 0.01]) c.m.rod("rail", [X, y, w], [X, y, z], 0.015, 5, false);
}

/** Windows, doors, grilles, lines and markings on side s. */
function sideWork(c: Coach, v: Volume, L: CarLayout, unit: MdmotUnit, s: number): void {
  const m = c.m;
  const box = (d: Span, y: Span) => boxOf(L, d, y);
  const motor = unit === "motorCar";
  const blinds = L.windows.filter((w) => w.kind === "blind");
  m.scope("windows", () => {
    L.windows.filter((w) => w.kind !== "blind").forEach((w, i) => m.scope(`window ${i + 1}`, () => {
      const y = w.y ?? L.windowY;
      if (w.kind === "cab") {
        // two lights, the post at a third from the front
        const b = box(w.d, [2.274, 3.055]);
        const front = L.length - (w.d[0] + w.d[1]) / 2 > L.length / 2;
        const post = front ? b.x1 - (b.x1 - b.x0) * 0.36 : b.x0 + (b.x1 - b.x0) * 0.36;
        c.window(v, s, b, { frame: "rubber", glass: "cabGlass", fw: 0.02, round: 0.05, thin: true });
        m.scope("post", () => c.sidePanel(v, "frame", s, { x0: post - 0.018, x1: post + 0.018, y0: b.y0 + 0.02, y1: b.y1 - 0.02 }, 0.02, 0.018));
        return;
      }
      const narrow = w.kind === "narrow";
      c.window(v, s, box(w.d, y), {
        frame: motor ? "rubber" : "frame", fw: motor ? 0.022 : 0.032, round: 0.075, thin: true,
        ...(w.kind === "frosted" ? { glass: "frosted" } : {}), ...(!narrow && L.sash ? { sash: L.sash } : {}),
      });
    }));
  });
  if (blinds.length || L.grilles.length) m.scope("grilles", () => {
    [...blinds.map((w) => box(w.d, L.windowY)), ...L.grilles.map((d) => box(d, [2.2, 2.97]))].forEach((b, i) => m.scope(`grille ${i + 1}`, () => {
      c.roundPanel(v, "rubber", s, b, 0.06, 0.004, 0, 2, true);
      c.sidePanel(v, "grille", s, { x0: b.x0 + 0.03, x1: b.x1 - 0.03, y0: b.y0 + 0.03, y1: b.y1 - 0.03 }, 0.009, 0.004);
      // the machine room's blinds have upright slats, the baggage room's grille level ones
      const upright = blinds.length > 0, n = upright ? 11 : 9;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const [x, y] = [b.x0 + 0.03 + (b.x1 - b.x0 - 0.06) * t, b.y0 + 0.03 + (b.y1 - b.y0 - 0.06) * t];
        const q = upright ? { x0: x - 0.016, x1: x + 0.016, y0: b.y0 + 0.04, y1: b.y1 - 0.04 } : { x0: b.x0 + 0.04, x1: b.x1 - 0.04, y0: y - 0.016, y1: y + 0.016 };
        const z = s * (HALF_W + 0.012);
        m.facets("louvre", [[c.X(q.x0), q.y0, z], [c.X(q.x1), q.y0, z], [c.X(q.x1), q.y1, z], [c.X(q.x0), q.y0, z], [c.X(q.x1), q.y1, z], [c.X(q.x0), q.y1, z]], [0, 0, s]);
      }
    }));
  });
  m.scope("doors", () => L.doors.forEach((d, i) => m.scope(`door ${i + 1}`, () => (d.baggage ? doubleDoor(c, v, L, d, s) : coachDoor(c, v, L, d, s)))));
  if (motor) m.scope("roof louvres", () => {
    for (const [i, [d0, d1]] of ([[9.94, 10.78], [8.99, 9.83], [7.91, 8.7]] as const).entries()) m.scope(`louvre ${i + 1}`, () => {
      const b = box([d0, d1], [3.16, 3.7]);
      const zAt = (y: number, out: number) => s * (sectionHalf(v.section, y) + out);
      const strip = (mat: string, x0: number, x1: number, y0: number, y1: number, out: number, wall?: number) => {
        const ys = [y0, ...MOTOR_ROOF.map(([y]) => y).filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
        for (let k = 0; k + 1 < ys.length; k++) {
          const [p, q] = [ys[k]!, ys[k + 1]!].map((y) => [y, zAt(y, out)] as const) as [readonly [number, number], readonly [number, number]];
          m.facets(mat, [[x0, ...p], [x1, ...p], [x1, ...q], [x0, ...p], [x1, ...q], [x0, ...q]], [0, 0.4, s]);
          if (wall !== undefined) for (const [x, n] of [[x0, -1], [x1, 1]] as const) {
            const [pi, qi] = [zAt(p[0], wall), zAt(q[0], wall)];
            m.facets(mat, [[x, ...p], [x, ...q], [x, q[0], qi], [x, ...p], [x, q[0], qi], [x, p[0], pi]], [n, 0, 0]);
          }
          if (wall !== undefined && k === 0) m.facets(mat, [[x0, ...p], [x1, ...p], [x1, p[0], zAt(p[0], wall)], [x0, ...p], [x1, p[0], zAt(p[0], wall)], [x0, p[0], zAt(p[0], wall)]], [0, -1, 0]);
          if (wall !== undefined && k + 2 === ys.length) m.facets(mat, [[x0, ...q], [x1, ...q], [x1, q[0], zAt(q[0], wall)], [x0, ...q], [x1, q[0], zAt(q[0], wall)], [x0, q[0], zAt(q[0], wall)]], [0, 1, 0]);
        }
      };
      strip("louvre", c.X(b.x0), c.X(b.x1), b.y0, b.y1, 0.008);
      // the slats stand off the opening between the posts
      for (let k = 0; k < 5; k++) {
        const [y0, y1] = [3.225 + k * 0.098, 3.252 + k * 0.098];
        const ring: Pt[] = [[zAt(y0, 0), y0], [zAt(y0, 0.035), y0], [zAt(y1, 0.035), y1], [zAt(y1, 0), y1]];
        m.sweep("roof", "x", ring, c.X(b.x0) + 0.02, ring, c.X(b.x1) - 0.02, false);
      }
      for (const x of [c.X(b.x0), c.X(b.x1) - 0.03]) strip("roof", x, x + 0.03, 3.15, 3.71, 0.04, -0.01);
    });
  });
  if (L.line) m.scope("lines", () => c.sidePanel(v, "stripe", s, box(L.line!, [2.98, 3.05]), 0.004, 0.003));
  m.scope("gutter", () => { const [a, b] = [c.X(v.plan[0]![0]), c.X(v.plan[1]![0])]; block(m, motor ? "roofSeam" : "seamRed", a + 0.01, b - 0.01, 3.082, 3.112, ...side(s, HALF_W - 0.01, HALF_W + 0.016)); });
  m.scope("class numerals", () => L.numerals.forEach((n) => c.numeral(v, s, n.text, L.length - n.d, 2.42, 0.42, 0.006, "marking")));
  m.scope("lettering", () => {
    const mid = L.length - (motor ? 7.76 : unit === "drivingTrailer" ? 12.9 : 11.2);
    const lines = motor
      ? [{ text: "MAV", y: 1.78, h: 0.11 }, { text: "3038", y: 1.6, h: 0.11 }, { text: "MDmot", y: 1.42, h: 0.11 }]
      : unit === "drivingTrailer" ? [{ text: "MAV", y: 1.66, h: 0.1 }, { text: "50 55 27-05 039-5", y: 1.5, h: 0.1 }, { text: "Btx", y: 1.34, h: 0.1 }]
        : [{ text: "MAV", y: 1.6, h: 0.12 }];
    c.inscription(v, s, mid, lines, 0.006, "marking");
  });
  if (motor) m.scope("fittings", () => {
    // the filler's box on the sole bar and the round hatch over it
    const x = c.X(L.length - 4.88);
    block(m, "redDark", x - 0.16, x + 0.16, 1.152, 1.43, ...side(s, HALF_W - 0.01, HALF_W + 0.05));
    const cx = c.X(L.length - 6.57), z = s * (HALF_W + 0.004);
    const [o, r] = [ngon(16, 0.175, 0, cx, 1.6), ngon(16, 0.16, 0, cx, 1.6)];
    m.facets("seamRed", o.flatMap((p, i) => { const j = (i + 1) % 16; return ([p, o[j]!, r[j]!, p, r[j]!, r[i]!] as Pt[]).map(([a, b]): [number, number, number] => [a, b, z]); }), [0, 0, s]);
  });
  if (unit === "drivingTrailer") m.scope("notice", () => c.sidePanel(v, "stripe", s, box([8.05, 8.42], [1.42, 1.86]), 0.004, 0.003));
}

/** The red double doors of the motor car and the baggage room: hairline seams, two narrow windows, a bent rail and handles. */
function doubleDoor(c: Coach, v: Volume, L: CarLayout, d: Door, s: number): void {
  const m = c.m;
  const b = boxOf(L, d.d, DOOR_Y);
  c.door(v, s, b, "red", { seam: 0.014 });
  const mid = (b.x0 + b.x1) / 2;
  m.scope("seam", () => c.sidePanel(v, "seamRed", s, { x0: mid - 0.008, x1: mid + 0.008, y0: b.y0 + 0.014, y1: b.y1 - 0.014 }, 0.013, 0.004));
  d.lights.forEach((l, i) => m.scope(i ? `window ${i + 1}` : "window", () => {
    const w = boxOf(L, l, [2.274, 2.94]), g = 0.02;
    m.scope("frame", () => c.roundPanel(v, "rubber", s, w, 0.06, 0.014, 0, 2, true));
    m.scope("glass", () => c.roundPanel(v, "glass", s, { x0: w.x0 + g, x1: w.x1 - g, y0: w.y0 + g, y1: w.y1 - g }, 0.04, 0.018, 0, 2, true));
  }));
  m.scope("handrail", () => pipeRail(c, s, mid + 0.07, 1.3, 2.26));
  m.scope("handles", () => {
    for (const y of [1.55, 2.12]) block(m, "rail", c.X(mid) - 0.12, c.X(mid) - 0.02, y, y + 0.03, ...side(s, HALF_W + 0.008, HALF_W + 0.045));
    for (const x of [b.x0 - 0.02, b.x1 - 0.01]) for (const y of [1.3, 2.85]) block(m, "red", c.X(x), c.X(x) + 0.03, y, y + 0.09, ...side(s, HALF_W + 0.002, HALF_W + 0.025));
  });
}

/** A coach's door: one grey leaf sliding toward the car's middle, its tall window riding on it, a yellow rail on each side. */
function coachDoor(c: Coach, v: Volume, L: CarLayout, d: Door, s: number): void {
  const m = c.m;
  const b = boxOf(L, d.d, DOOR_Y);
  c.door(v, s, b, "doorGrey", {
    seam: DOOR_SEAM,
    opens: { kind: "plug", leaves: 1, toward: c.X((b.x0 + b.x1) / 2) < 0 ? "high" : "low" },
    leafWork: (clip) => {
      const w = clip(boxOf(L, d.lights[0]!, [1.98, 2.92]));
      if (w) c.m.scope("window", () => c.window(v, s, w, { frame: "rubber", fw: 0.022, round: 0.06, thin: true }));
    },
  });
  m.scope("handrails", () => { for (const x of [b.x0 - 0.07, b.x1 + 0.07]) pipeRail(c, s, x, 1.25, 2.4); });
}

/** A coach's flat end: the gangway's rubber tubes round its door, tail lamps, the headstock. */
function gangwayEnd(m: MeshBuilder, L: CarLayout, e: number, frame: boolean): void {
  const f = new EndFrame(m, e, L.length / 2);
  const W = END_WALL;
  if (frame) m.scope("gangway", () => {
    // three fat rubber tubes, and the footplate between them
    const t = (l0: number, l1: number, y0: number, y1: number) => {
      const r: Pt[] = [[l0 + 0.05, y0], [l1 - 0.05, y0], [l1, y0 + 0.05], [l1, y1 - 0.05], [l1 - 0.05, y1], [l0 + 0.05, y1], [l0, y1 - 0.05], [l0, y0 + 0.05]];
      f.bar("rubber", 0.3, W + 0.02, r);
    };
    t(0.5, 0.74, 1.16, 3.18);
    t(-0.74, -0.5, 1.16, 3.18);
    t(-0.74, 0.74, 3.185, 3.42);
    f.box("underframe", 0.3, W + 0.02, 1.13, 1.19, -0.49, 0.49);
  });
  m.scope("end door", () => {
    f.box("seamRed", W - 0.012, W + 0.03, 1.2, 3.15, -0.47, 0.47);
    f.box("doorGrey", W - 0.022, W + 0.02, 1.215, 3.135, -0.455, 0.455);
  });
  m.scope("end door window", () => {
    f.box("rubber", W - 0.028, W + 0.01, 2.0, 2.9, -0.27, 0.27);
    f.box("glass", W - 0.034, W + 0.005, 2.03, 2.87, -0.24, 0.24);
  });
  m.scope("tail lamps", () => {
    for (const l of [-1.12, 1.12]) {
      f.bar("ring", W - 0.05, W + 0.02, ngon(12, 0.085, 0, l, 1.5));
      f.bar("lampRed", W - 0.062, W - 0.04, ngon(12, 0.068, 0, l, 1.5));
    }
  });
  m.scope("end fittings", () => {
    for (const l of [-1.0, 1.0]) f.pipe("rail", [[W + 0.01, 1.3, l], [W - 0.06, 1.3, l], [W - 0.06, 2.3, l], [W + 0.01, 2.3, l]], 0.014, 5);
    f.box("beam", 0.62, 1.0, 0.8, 1.08, -1.36, 1.36);
  });
}

/** The motor car's roof: the raised hatch along its crown, the exhaust, two ventilators, the radiator's hump. */
function motorRoof(c: Coach, v: Volume): void {
  const m = c.m;
  void v;
  const slab = (mat: string, x0: number, x1: number, ring0: Pt[], ring1 = ring0) => m.sweep(mat, "x", ring0, x0, ring1, x1);
  m.scope("hatch", () => {
    slab("roof", -1.3, 2.4, [[-0.56, 3.8], [0.56, 3.8], [0.56, 4.0], [0.5, 4.045], [-0.5, 4.045], [-0.56, 4.0]]);
    slab("roofSeam", -1.29, 2.42, [[-0.6, 3.82], [0.6, 3.82], [0.6, 3.965], [-0.6, 3.965]]);
  });
  m.scope("exhaust", () => {
    const y = 4.31;
    m.prism("roofDark", ngon(12, 0.17, Math.PI / 12, 0.15, 0), 3.95, y);
    m.prism("black", ngon(12, 0.14, Math.PI / 12, 0.15, 0), y, y + 0.006);
    m.emit("smoke", [0.15, y, 0], 0.15);
  });
  m.scope("ventilators", () => {
    for (const x of [-0.45, -0.95]) {
      m.prism("roofDark", ngon(8, 0.08, 0, x, 0), 4.0, 4.16);
      m.loft("roofDark", ngon(12, 0.23, 0, x, 0), 4.15, ngon(12, 0.12, 0, x, 0), 4.21);
    }
  });
  m.scope("radiator hump", () => {
    // a low pent house: steep toward the exhaust, sloping down to the coach end
    const base = (k: number): Pt[] => [[-0.82 * k, 3.7], [0.82 * k, 3.7], [0.82 * k, 3.82], [-0.82 * k, 3.82]];
    const at = (w: number, y: number): Pt[] => [[-0.82, 3.7], [0.82, 3.7], [w, y], [-w, y]];
    slab("roof", -1.62, -1.3, at(0.5, 4.27), base(0.99));
    slab("roof", -2.75, -1.62, at(0.5, 4.24), at(0.5, 4.27));
    slab("roof", -3.7, -2.75, base(0.99), at(0.5, 4.24));
    slab("roofSeam", -2.7, -1.7, [[-0.52, 4.2], [0.52, 4.2], [0.52, 4.295], [-0.52, 4.295]]);
    slab("louvre", -2.63, -1.77, [[-0.42, 4.25], [0.42, 4.25], [0.42, 4.3], [-0.42, 4.3]]);
  });
  m.scope("seams", () => roofSeams(m, MOTOR_ROOF, [4.4, 3.4, -4.9]));
}

/** Hairline sheet joints over the roof at model x. */
function roofSeams(m: MeshBuilder, roof: Pt[], xs: readonly number[]): void {
  const half = roof.map(([y, z]): Pt => [z, y]);
  for (const x of xs) for (const s of [-1, 1]) for (let i = 0; i + 1 < half.length; i++) {
    const [[za, ya], [zb, yb]] = [half[i]!, half[i + 1]!];
    const l = Math.hypot(yb - ya, za - zb), [ny, nz] = [((za - zb) / l) * 0.003, ((yb - ya) / l) * 0.003];
    const [a, b] = [[ya + ny, s * (za + nz)], [yb + ny, s * (zb + nz)]] as const;
    m.facets("roofSeam", [[x - 0.01, a[0], a[1]], [x + 0.01, a[0], a[1]], [x + 0.01, b[0], b[1]], [x - 0.01, a[0], a[1]], [x + 0.01, b[0], b[1]], [x - 0.01, b[0], b[1]]], [0, ny, s * nz]);
  }
}

/** A coach's roof: low flat ventilators on the crown; the Btx's long hatch behind its cab. */
function trailerRoof(m: MeshBuilder, L: CarLayout): void {
  const tip = L.length / 2;
  const btx = L.cabs.length > 0;
  m.scope("ventilators", () => {
    for (const d of btx ? [8.4, 14.29, 17.61] : [4.2, 8.6, 13.8, 18.2]) {
      const x = tip - d;
      const ring = (w: number, y: number): Pt[] => [[x - 0.26, y], [x + 0.26, y], [x + 0.26, w], [x - 0.26, w]];
      const foot: Pt[] = [[x - 0.2, 3.79], [x + 0.2, 3.79], [x + 0.2, 3.93], [x - 0.2, 3.93]];
      m.sweep("roofSeam", "z", foot, -0.16, foot, 0.16);
      m.sweep("roof", "z", ring(3.965, 3.925), -0.24, ring(3.965, 3.925), 0.24);
    }
  });
  if (btx) m.scope("hatch", () => {
    const [a, b] = [tip - 5.75, tip - 2.95];
    const ring = (w: number, y0: number, y1: number): Pt[] => [[-w, y0], [w, y0], [w, y1], [-w, y1]];
    m.sweep("roofSeam", "x", ring(0.56, 3.7, 3.825), a, ring(0.56, 3.7, 3.825), b);
    m.sweep("roof", "x", ring(0.5, 3.8, 3.89), a + 0.03, ring(0.5, 3.8, 3.89), b - 0.03);
  });
  m.scope("seams", () => roofSeams(m, TRAILER_ROOF, (btx ? [6.2, 9.9, 13.1, 16.3, 19.8] : [2.9, 6.2, 9.6, 12.8, 16.2, 19.5]).map((d) => tip - d)));
}

/**
 * A car of the MDmot set for distant views (lodUnits.ts): the cab noses
 * with their domes, lamp panels and windscreens, the bodies' sections and
 * bands, the side window band, the bogies and the underframe equipment.
 */
export function mavMdmotLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(MDMOT_PARAMS, params);
  if (p.unit === "train") return trainLod(Number(p.cars));
  const { body, parts } = carLod(p.unit as MdmotUnit);
  return fitUnit({ palette: PALETTE, bodies: [body], parts }, 100);
}

/** A car's distant body and parts, facing +X, centred on x = 0. */
function carLod(unit: MdmotUnit): { body: UnitBody; parts: LodPart[] } {
  const L = LAYOUTS[unit];
  const tip = L.length / 2;
  const motor = unit === "motorCar";
  const volumes = volumesMdmot(L);
  const body = volumes[0]!, rings = volumes.slice(1);
  const crown = L.roof[L.roof.length - 1]![0];
  const place = (v: Volume) => ({ v, X: (b: number) => b - tip });
  const span = (d: Span, y: Span) => ({ x0: tip - d[1], x1: tip - d[0], y0: y[0], y1: y[1] });
  // the motor car's window row as one level band; the coaches' windows and door lights
  const glass = motor
    ? [...L.windows.filter((w) => w.kind !== "cab").map((w) => span(w.d, L.windowY)), ...L.windows.filter((w) => w.kind === "cab").map((w) => span(w.d, [2.27, 3.05]))]
    : L.windows.map((w) => span(w.d, w.kind === "cab" ? [2.27, 3.05] : L.windowY));
  const nose = (e: number) => {
    const s = { e, tip, btx: !motor };
    const [cab, dome] = [cabSpec(s), domeSpec(s)];
    const coarse = dome.profile.filter((_, i) => i > 0 && (i % 3 === 0 || i === dome.profile.length - 1));
    return noseEnd(
      { e, xTip: tip, profile: [[L.foot, 0.72], [2.24, 0.72], [GUTTER, 0.85], ...coarse], half: [[L.foot, HALF_W], ...L.roof], corner: [[L.foot, 0.11], [GUTTER, 0.12], [3.6, 0.6], [crown, 0.02]], bulge: 0.24, rows: [cab.rows[0]!, crown] },
      [[L.foot, 1.277, "red"], [1.277, 1.908, "facePanel"], [1.908, GUTTER, "red"], [GUTTER, crown, "roof"]],
      [{ u: [-1.3, 1.3], y: [2.28, 3.07], mat: LOD_GLASS }],
    );
  };
  const vols = [body, ...rings].map((v): Volume => ({ ...v, top: undefined }));
  const shell = coachBody(vols.map(place), {
    y0: L.foot, main: 0, windows: sideGlass(glass, 0.7),
    ...(L.cabs.includes(1) ? { front: nose(1) } : {}), ...(L.cabs.includes(-1) ? { rear: nose(-1) } : {}),
  });
  delete shell.cabs;
  return {
    body: shell,
    parts: [
      ...bogieParts(L.bogies.d.map((d) => [tip - d, L.bogies.wb / 2 + WHEEL_R + 0.1] as const), L.foot),
      motor ? underPart(-2.1, 2.2, 0.4, L.foot, 1.25) : underPart(tip - L.boxes[L.boxes.length - 1]![1], tip - L.boxes[0]![0], 0.45, L.foot, 1.2),
      // the motor car's radiator hump, and the headlights' boxes on the domes
      ...(motor ? [{ ...roofPart("roof", -3.6, -1.35, 0.8, 0.45, 3.75, 4.25), optional: undefined }] : []),
    ],
  };
}

/** The distant model's budget: 100 triangles a car, 500 for the longest trains. */
export const MDMOT_LOD = 500;

/**
 * The train for distant views: each car's distant model moved to its place
 * (the driving trailer turned) as its own section, the gangway ends under a
 * bellows left open, the joints as in the full model; 100 triangles a car, 500
 * at most, the trailers' bogies given up first.
 */
function trainLod(n: number): MeshBuilder {
  const slots = mdmotTrain(n);
  const bodies: UnitBody[] = [];
  const parts: LodPart[] = [];
  slots.forEach((s, k) => {
    const one = carLod(s.car);
    const cx = (s.lo + s.hi) / 2;
    let b = shiftBody(one.body, cx);
    if (s.turned) b = turnBody(b, cx);
    const hideFront = k > 0 && gangwayJoint(slots, k - 1);
    const hideRear = k < n - 1 && gangwayJoint(slots, k);
    bodies.push({ ...b, section: k, front: { ...b.front, ...(hideFront ? { hidden: true } : {}) }, rear: { ...b.rear, ...(hideRear ? { hidden: true } : {}) } });
    const place = (draw: (m: MeshBuilder) => void) => (m: MeshBuilder) => {
      const at = () => m.moved(([x, y, z]) => [x + cx, y, z], () => draw(m));
      return s.turned ? m.turned(cx, at) : at();
    };
    const middle = k > 0 && k < n - 1;
    one.parts.forEach((part, i) => parts.push({ ...part, section: k, draw: place(part.draw), ...(middle && i < 2 ? { optional: 5 } : {}) }));
  });
  const joints = trainJoints(slots);
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, COUPLER_Y, 0])),
    joints: joints.map((j, i) => ({ sections: [i, i + 1] as [number, number], front: j.front, rear: j.rear, profile: j.profile })),
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({ palette: PALETTE, bodies, parts, sections }, Math.min(MDMOT_LOD, 100 * n));
}

/** What the game needs of it beyond its geometry (design.ts GameProperties). */
const MAV_MDMOT_GAME: GameProperties = {
  weight: 41,
  power: 590,
  maxspeed: 100,
  accel: null,
  variants: [
    { params: { unit: "trailerAx" }, power: 0 },
    { params: { unit: "trailerBx" }, power: 0 },
    { params: { unit: "drivingTrailer" }, power: 100 },
    // the full trains: every car the design's 41 t, the motor car's 590 kW
    ...Array.from({ length: MDMOT_MAX_CARS - MDMOT_MIN_CARS + 1 }, (_, i) => {
      const n = i + MDMOT_MIN_CARS;
      const params: ParamValues = n === 4 ? { unit: "train" } : { cars: String(n), unit: "train" };
      return { params, weight: 41 * mdmotTrain(n).length, power: 590 * mdmotTrain(n).filter((s) => s.car === "motorCar").length };
    }),
  ],
};

export const MDMOT_DESIGNS: ProceduralDesign[] = [
  { id: "proc-vehicle-mav-mdmot", game: MAV_MDMOT_GAME, title: "MAV MDmot", build: mavMdmot, buildLod: mavMdmotLod, lodTriangles: MDMOT_LOD, params: MDMOT_PARAMS, catalog: DMU_CATALOG, references: "mav-mdmot" },
];

export { LAYOUTS as MDMOT_LAYOUTS };
