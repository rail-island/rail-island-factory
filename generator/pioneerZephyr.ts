// The Burlington's Pioneer Zephyr (Budd, 1934): three shot-welded stainless
// cars on Jacobs bogies, as delivered: the single headlight, no lettering on the tail.
// Measured from the Railway Age drawing of April 1934 and photographs of 1934 and of the
// train restored to that state (assets/pioneer-zephyr/). The two round ends are hulls of
// their own (pioneerZephyrEnds.ts); the corrugated sheathing, the paints and the trucks are
// in pioneerZephyrShell.ts. Between the ends every car is the carbody kit's slice body
// (carbodyKit.ts) on one section; the coach and the observation car are drawn by the
// shared car builder (usTransit.ts drawCar). Real size on the US loading gauge.
// See docs/models/pioneer-zephyr.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { MeshBuilder as Builder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { crownDisc, sidePanel, type SliceBody } from "./sliceBody.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE, carbody, carbodyShell, endDiaphragm, type CarbodySpec, type NoseShape, type Painter } from "./carbodyKit.ts";
import { knuckleCoupler } from "./usHoodKit.ts";
import { enumParam } from "./emuParts.ts";
import { RAIL_CATALOG } from "./cd163.ts";
import { articulate } from "./tramKit.ts";
import { block, side } from "./vehicleParts.ts";
import { LOD_GLASS, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { bogieParts, fitUnit, roofPart, type UnitBody } from "./lodUnits.ts";
import { carLodBody, drawCar, truckSpec, type CarDef } from "./usTransit.ts";
import {
  COWL, FLUTES, HEAD, PAL, SEC, SHROUD, SILL,
  bellyRibs, fixedDoor, grabRail, letterPanel, roofRibs, sideSheath, zephyrTruck, type FluteGap,
} from "./pioneerZephyrShell.ts";
import { NAME, NOSE, SKIRT_FOOT, TAIL, zephyrNose, zephyrTail } from "./pioneerZephyrEnds.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

export type ZephyrCar = "powerCar" | "coach" | "observation";
export type ZephyrUnit = ZephyrCar | "train";
export const ZEPHYR_PARAMS: readonly ParamSpec[] = [enumParam("unit", "Car", { powerCar: "Power car", coach: "Coach", observation: "Observation", train: "Full train" })];

/**
 * Each car between its articulation joints (the power car from its pilot's tip,
 * the observation car to its tail's): the drawing's 13 ft 6 in to the motor
 * truck and 60 ft 8 1/2 in to the first Jacobs bogie, 57 ft 8 in between the
 * Jacobs bogies, 53 ft 7 in to the rear truck and 11 ft 5 in beyond it.
 */
export const ZEPHYR_LENGTH: Record<ZephyrCar, number> = { powerCar: 22.6, coach: 17.6, observation: 19.8 };
/** A body's end short of its joint plane. */
const GAP = 0.15;
/** The motor truck's centre from the tip and the observation car's rear truck from its joint. */
export const ZEPHYR_MOTOR_TRUCK = ft(13, 6);
const REAR_TRUCK = ft(53, 7);
/** A lone car's own truck this far inside its joint plane (in the train the Jacobs bogie stands at the joint). */
const OWN_TRUCK = 2.2;
/** The skirt's cut at a joint over the Jacobs bogie, from the body's end, and half the cut over a car's own truck. */
const JACOBS_CUT = SHROUD + 0.13;
const TRUCK_CUT = SHROUD + 0.13;
/** The skirt's cut-outs round up into arches over the trucks. */
const CUT_RADIUS = 0.45;
const EDGES = [SILL, HEAD];
/** Where the cowl over the engine room falls to the roof, and where the power car's flat skirt over the motor truck ends. */
const COWL_END: readonly [number, number] = [8.6, 10.2];
const SKIRT_END = 5.85;

const MOTOR_R = ft(0, 18);
const RIDE_R = ft(0, 15);
/** The trucks' sizes for the distant model. */
const MOTOR = truckSpec(ft(8), MOTOR_R, SEC.B + 0.23);
const RIDE = truckSpec(ft(8), RIDE_R, SEC.B + 0.23);

// ---------------------------------------------------------------------------
// The power car

/** The slice body behind the nose: d from the hull's joint (NOSE behind the tip) to the car's rear end. */
function powerBody(lone: boolean): SliceBody {
  const length = ZEPHYR_LENGTH.powerCar - NOSE - GAP;
  const cowl: NoseShape = { len: 0.001, tip: 1, power: 2, C: [[0, COWL], [COWL_END[0] - NOSE, COWL], [COWL_END[0] + 0.5 - NOSE, COWL - 0.045], [COWL_END[1] - 0.5 - NOSE, SEC.C + 0.045], [COWL_END[1] - NOSE, SEC.C]], S: [[0, SEC.S]] };
  const own = ZEPHYR_LENGTH.powerCar - OWN_TRUCK - NOSE;
  const spec: CarbodySpec = {
    length, ...SEC, cutRadius: CUT_RADIUS, front: cowl, edges: EDGES, step: 40, noseStep: 40,
    cuts: [[-0.01, SKIRT_END - NOSE], lone ? [own - TRUCK_CUT, own + TRUCK_CUT] : [length - JACOBS_CUT, length + 0.01]],
  };
  return carbody(spec);
}

const POWER_PAINT: Painter = (_d, _y, region) => (region === "bottom" ? "under" : "ss");

/** The power car facing +X, its tip at model x = tip. `lone`: its own rear truck, diaphragm and coupler. */
function drawPowerCar(m: MeshBuilder, tip: number, lone: boolean): void {
  const b = powerBody(lone);
  const L = b.length;
  const X = (d: number) => tip - NOSE - d;
  const at = (dTip: number) => dTip - NOSE; // the body's d of a distance from the tip
  m.scope("body", () => {
    m.scope("nose", () => zephyrNose(m, b, (d) => tip - d));
    m.scope("shell", () => carbodyShell(m, b, X, POWER_PAINT));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        // the crew's door, the railway post office's with the mail hook, the storage mail door
        fixedDoor(m, b, X, s, at(3.1), at(3.72), [[at(3.18), at(3.64)]], 0, true);
        fixedDoor(m, b, X, s, at(9.75), at(10.65), [[at(9.87), at(10.53)]], 0, true);
        fixedDoor(m, b, X, s, at(18.1), at(19.65), [[at(18.25), at(18.75)], [at(18.98), at(19.48)]], 0, true);
        m.scope("mail windows", () => { for (const d of [12.72, 14.15, 15.55]) mailWindow(m, b, X, s, at(d), at(d + 0.85)); });
        m.scope("mail hook", () => mailHook(m, X, s, at(10.2)));
        const mid = FLUTES[4]![0];
        const name = letterPanel(m, b, X, s, at(5.95), at(8.7), 3, 4, [{ text: "BURLINGTON", y: mid, h: 0.17, wide: 1.22 }]);
        const mail = letterPanel(m, b, X, s, at(13.55), at(16.35), 3, 4, [{ text: "UNITED STATES MAIL", y: mid + 0.047, h: 0.07, wide: 1.2 }, { text: "RAILWAY POST OFFICE", y: mid - 0.047, h: 0.07, wide: 1.15 }]);
        // the kick plates under the doors take the lowest flute's place
        const kick: FluteGap[] = [[3.1, 3.72], [9.75, 10.65], [18.1, 19.65]].map((p): FluteGap => ({ d0: at(p[0]!), d1: at(p[1]!), i0: 0, i1: 0 }));
        sideSheath(m, b, X, s, 0, L - 0.02, [name, mail, ...kick], []);
        // the plain skirt over the motor truck, a step pocket under the crew's door
        m.scope("skirt", () => {
          const [y0, y1] = [SKIRT_FOOT, SEC.A];
          const [z0, z1] = side(s, SEC.wa - 0.03, SEC.wa);
          block(m, "ss", X(at(SKIRT_END)), X(0), y0, y1, z0, z1);
          const [p0, p1] = side(s, SEC.wa - 0.01, SEC.wa + 0.006);
          block(m, "zBlack", X(at(3.62)), X(at(3.22)), 0.68, 0.81, p0, p1);
        });
        const own = ZEPHYR_LENGTH.powerCar - OWN_TRUCK;
        bellyRibs(m, X, s, at(SKIRT_END) + 0.01, lone ? at(own - TRUCK_CUT) - 0.01 : L - JACOBS_CUT - 0.01);
        // the cowl is corrugated only low on its flanks, the roof behind it to the crown
        m.scope("roof", () => {
          roofRibs(m, b, X, s, [0, ...b.stations.filter((d) => d > at(COWL_END[0]) - 0.01 && d < at(COWL_END[1]) + 0.01), L - 0.02], 0, 6);
          roofRibs(m, b, X, s, [at(COWL_END[1]), L - 0.02], 6, SEC.arc);
        });
      });
    m.scope("exhausts", () => {
      for (const d of [5.0, 5.65, 6.3, 6.95]) block(m, "ssDark", X(at(d + 0.1)), X(at(d)), COWL - 0.03, COWL + 0.13, -0.045, 0.045);
    });
  });
  m.scope("rear end", () => {
    if (!lone) return;
    endDiaphragm(m, -1, X(L), 1.15, 3.0, 0.55);
    // a car running alone shows its own tail lamps beside the gangway
    for (const s of [1, -1]) {
      const ring = (r: number): Array<[number, number]> => Array.from({ length: 10 }, (_, i): [number, number] => [s * 0.95 + r * Math.cos((i * Math.PI) / 5), 1.5 + r * Math.sin((i * Math.PI) / 5)]);
      m.sweep("ssRib", "x", ring(0.085), X(L) - 0.03, ring(0.085), X(L) + 0.01);
      m.sweep("lampRed", "x", ring(0.065), X(L) - 0.042, ring(0.065), X(L) - 0.03);
    }
    m.scope("coupler", () => knuckleCoupler(m, -1, -X(L) - 0.3, -X(L) + GAP, 0.88));
  });
  m.scope("running gear", () => {
    m.scope("motor truck", () => m.bogie(() => zephyrTruck(m, tip - ZEPHYR_MOTOR_TRUCK, MOTOR_R, false)));
    if (lone) m.scope("truck", () => m.bogie(() => zephyrTruck(m, tip - ZEPHYR_LENGTH.powerCar + OWN_TRUCK, RIDE_R, true)));
  });
}

/** A barred window of the railway post office, the letter slot's dark strip under it. */
function mailWindow(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number): void {
  sidePanel(m, b, X, s, "ssDark", d0, d1, SILL + 0.16, HEAD - 0.02, 0.008, 0.006);
  sidePanel(m, b, X, s, "glass", d0 + 0.03, d1 - 0.03, SILL + 0.19, HEAD - 0.05, 0.013, 0.004);
  for (let i = 1; i <= 4; i++) {
    const y = SILL + 0.19 + ((HEAD - SILL - 0.24) * i) / 5;
    sidePanel(m, b, X, s, "ss", d0 + 0.03, d1 - 0.03, y - 0.01, y + 0.01, 0.02, 0.004);
  }
  sidePanel(m, b, X, s, "zBlack", d0, d1, SILL + 0.05, SILL + 0.12, 0.008, 0.006);
}

/** The mail crane's catcher arm across the post office's door: a bar on two brackets, its hook hanging. */
function mailHook(m: MeshBuilder, X: (d: number) => number, s: number, d: number): void {
  const z = (off: number) => s * (SEC.W + off), y = 2.42;
  const P = (dd: number, yy: number, off: number): Vec3 => [X(d + dd), yy, z(off)];
  m.rod("under", P(-0.62, y, 0.04), P(0.62, y, 0.04), 0.022, 6);
  for (const k of [-0.5, 0.5]) m.rod("under", P(k, y, -0.03), P(k, y, 0.06), 0.02, 5);
  m.rod("under", P(-0.35, 2.1, 0.04), P(0.1, y, 0.04), 0.016, 5);
}

// ---------------------------------------------------------------------------
// The coach and the observation car (the car builder)

const carSpec = (length: number, cuts: ReadonlyArray<readonly [number, number]>): CarbodySpec => ({
  length, ...SEC, cuts, cutRadius: CUT_RADIUS, edges: EDGES, step: 40,
});

/** A trailer's straight body: between its joints, the observation car's up to its round end. */
const trailerLength = (c: "coach" | "observation") => ZEPHYR_LENGTH[c] - GAP - (c === "coach" ? GAP : TAIL);

/** A trailer's truck positions in its body's d: its own two (a lone car), or the observation car's rear one. */
const trailerTrucks = (c: "coach" | "observation"): number[] =>
  [OWN_TRUCK - GAP, c === "observation" ? REAR_TRUCK - GAP : trailerLength(c) - OWN_TRUCK + GAP];

const WINDOW_Y: readonly [number, number] = [SILL + 0.045, HEAD - 0.03];
const DOOR_Y: readonly [number, number] = [1.06, 2.79];
/** A leaf's paint: the flutes and the belt running on across it as bands of light and shade. */
const DOOR_BANDS: ReadonlyArray<readonly [number, number, string]> = [
  [0, FLUTES[0]![0], "ss"],
  ...FLUTES.flatMap(([y0, y1]): Array<[number, number, string]> => [[y0, y0 + (y1 - y0) * 0.36, "ssFlute"], [y0 + (y1 - y0) * 0.36, y1, "ssRib"]]),
  [FLUTES[7]![1], 9, "ss"],
];

/**
 * A trailer facing +X: `lone`, a car on its own trucks with the skirt cut over
 * them; in the train its inner ends ride on the Jacobs bogies at the joints and
 * the skirt is cut there instead.
 */
function trailerDef(c: "coach" | "observation", lone = true): CarDef {
  const L = trailerLength(c);
  const trucks = trailerTrucks(c);
  const coach = c === "coach";
  const over = (d: number): [number, number] => [d - TRUCK_CUT, Math.min(L + 0.01, d + TRUCK_CUT)];
  const cuts: Array<[number, number]> = [
    lone ? over(trucks[0]!) : [-0.01, JACOBS_CUT],
    lone || !coach ? over(trucks[1]!) : [L - JACOBS_CUT, L + 0.01],
  ];
  // the drawing's windows, from the joint plane ahead
  const j = (a: number, e: number): [number, number] => [a - GAP, e - GAP];
  const windows = coach
    ? [j(9.4, 10.12), j(11.9, 13.4), j(13.8, 15.26), j(15.76, 16.5)]
    : [j(0.96, 2.51), j(2.95, 4.46), j(4.91, 6.42), j(6.89, 8.38), j(8.85, 10.36), j(12.18, 12.85), j(14.44, 15.94)];
  const door: [number, number] = coach ? j(10.54, 11.5) : j(10.86, 11.76);
  const baggage: [number, number] = j(3.42, 4.98);
  return {
    spec: carSpec(L, cuts),
    bands: [[0, 9, "ss"]], roof: "ss", skirt: "ss", under: "under",
    windows: [{ y: WINDOW_Y, spans: windows, frame: "ssDark", cornerR: 0.09 }],
    doors: { spans: [door], y: DOOR_Y, glass: [SILL + 0.07, HEAD - 0.06], glassW: 0.27, glassPair: 0.4, glassCornerR: 0.05, noStep: true },
    doorBands: DOOR_BANDS,
    cabEnds: [], diaphragm: [1.15, 3.0],
    trucks, truck: RIDE, drawTruck: (m, xc) => zephyrTruck(m, xc, RIDE_R, true),
    coupler: "knuckle", couplerY: 0.88, gap: [GAP, coach ? GAP : 0],
    cabin: [coach ? 9.0 : 0.2, coach ? L - 0.2 : L - 0.1],
    extras: (m, b, X) => {
      for (const s of [1, -1])
        m.scope(s > 0 ? "right side" : "left side", () => {
          const mid = FLUTES[4]![0];
          const gaps: FluteGap[] = [];
          if (coach) {
            fixedDoor(m, b, X, s, baggage[0], baggage[1], [[baggage[0] + 0.12, (baggage[0] + baggage[1]) / 2 - 0.03], [(baggage[0] + baggage[1]) / 2 + 0.03, baggage[1] - 0.12]], 3, true);
            gaps.push({ d0: baggage[0], d1: baggage[1], i0: 0, i1: 0 });
            const [p0, p1] = j(5.8, 8.1);
            gaps.push(letterPanel(m, b, X, s, p0, p1, 3, 4, [{ text: "RAILWAY", y: mid + 0.047, h: 0.07, wide: 1.2 }, { text: "EXPRESS AGENCY", y: mid - 0.047, h: 0.07, wide: 1.2 }]));
          } else {
            const [n0, n1] = j(4.55, 5.95);
            gaps.push(letterPanel(m, b, X, s, n0, n1, 3, 4, [{ text: "9900", y: mid, h: 0.17, wide: 1.22 }]));
            // the train's name runs on round the lounge end, which letters it (zephyrTail)
            gaps.push(letterPanel(m, b, X, s, L + TAIL - NAME.d1, L, NAME.ribs[0], NAME.ribs[1], []));
          }
          sideSheath(m, b, X, s, 0.02, coach ? L - 0.02 : L, gaps, [door]);
          for (const d of [door[0] - 0.07, door[1] + 0.07]) grabRail(m, b, X, s, d, 1.4, 2.5);
          bellyRibs(m, X, s, cuts[0]![1] + 0.01, cuts[1]![0] - 0.01);
          // the observation car's lounge has a smooth roof from the marker lamps back
          m.scope("roof", () => roofRibs(m, b, X, s, [0.02, coach ? L - 0.02 : L - 0.22], 0, SEC.arc));
          if (!coach) m.scope("marker lamp", () => markerLamp(m, X(L + 0.62), s));
        });
      m.scope("ventilators", () => {
        for (const d of coach ? [3.2, 7.4, 13.6] : [2.4, 6.4, 10.4, 13.6]) crownDisc(m, b, X, d, 0.02, 1, "ssDark", 0.14, 0.07, 0.1, 10);
      });
      if (!coach) m.scope("lounge end", () => zephyrTail(m, b, (d) => X(L + TAIL - d)));
    },
  };
}

/** A tail marker on the roof's edge over the lounge windows: a housing with a red lens to the rear, a green one ahead. */
function markerLamp(m: MeshBuilder, x: number, s: number): void {
  const [z0, z1] = side(s, 1.16, 1.4);
  block(m, "ss", x - 0.17, x + 0.17, 2.86, 3.08, z0, z1);
  const c = s * 1.29;
  const lens = (r: number): Array<[number, number]> => Array.from({ length: 10 }, (_, i): [number, number] => [c + r * Math.cos((i * Math.PI) / 5), 2.97 + r * Math.sin((i * Math.PI) / 5)]);
  m.sweep("ssRib", "x", lens(0.095), x - 0.2, lens(0.095), x - 0.17);
  m.sweep("lampRed", "x", lens(0.075), x - 0.215, lens(0.075), x - 0.2);
  m.sweep("markerGreen", "x", lens(0.07), x + 0.17, lens(0.07), x + 0.185);
}

// ---------------------------------------------------------------------------
// The train

export interface ZephyrSlot { car: ZephyrCar; lo: number; hi: number }
/** The three cars front to back, each between its joint planes (the power car from its tip, the observation car to its tail), centred. */
export function zephyrTrain(): ZephyrSlot[] {
  const cars: ZephyrCar[] = ["powerCar", "coach", "observation"];
  let hi = cars.reduce((t, c) => t + ZEPHYR_LENGTH[c], 0) / 2;
  return cars.map((car) => { const lo = hi - ZEPHYR_LENGTH[car]; const out = { car, lo, hi }; hi = lo; return out; });
}

/** The joint covers: the body's section, a little inside it. */
const JOINT_PROFILE: Array<[number, number]> = [[-1.27, 1.0], [1.27, 1.0], [1.34, 1.25], [1.31, 2.8], [1.17, 3.1], [0.8, 3.33], [0, 3.42], [-0.8, 3.33], [-1.17, 3.1], [-1.31, 2.8], [-1.34, 1.25]];

export function pioneerZephyr(params?: ParamValues): MeshBuilder {
  const u = resolveParams(ZEPHYR_PARAMS, params).unit as ZephyrUnit;
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...PAL });
  if (u === "powerCar") {
    drawPowerCar(m, ZEPHYR_LENGTH.powerCar / 2, true);
    return m;
  }
  if (u !== "train") {
    drawCar(m, trailerDef(u), (d) => ZEPHYR_LENGTH[u] / 2 - GAP - d, { inside: u === "observation" ? [-1] : [] });
    return m;
  }
  const slots = zephyrTrain();
  const sections = slots.map((slot, k) => ({
    x0: slot.lo + (k === slots.length - 1 ? 0 : GAP), x1: slot.hi - (k === 0 ? 0 : GAP),
    draw: () => m.scope(`car ${k + 1}`, () => {
      if (slot.car === "powerCar") drawPowerCar(m, slot.hi, false);
      // the inner ends ride on the Jacobs bogies under the joints
      // the observation car's tail has neither a gangway nor a coupler
      else drawCar(m, trailerDef(slot.car, false), (d) => slot.hi - GAP - d, { trucks: [false, slot.car === "observation"], inside: [1, -1] });
      if (k < slots.length - 1) m.scope("jacobs bogie", () => m.bogie(() => zephyrTruck(m, slot.lo, RIDE_R, true), { sections: [k, k + 1] }));
    }),
  }));
  articulate({ m }, sections, 0.88, { profile: JOINT_PROFILE, folds: 6, depth: 0.025 }, 12, slots.slice(0, -1).map((s) => s.lo));
  return m;
}

// ---------------------------------------------------------------------------
// The low level of detail

/** The distant sides: the belt, the flutes' tone up to the sill, the smooth window band and the roof. */
const FAR_SIDE: LodBand[] = [[SEC.B, SEC.A, "ss"], [SEC.A, SILL, "ssFar"], [SILL, SEC.S, "ss"], [SEC.S, SEC.C, "ss"]];
const FAR_HALF: Array<[number, number]> = [[SEC.B, SEC.wl], [SEC.A, SEC.wa], [SEC.Y, SEC.W], [SEC.S, SEC.W * SEC.lean], [SEC.C, 0.4]];

/** The power car's LOD body: the nose's profile and plan as its front end, the cowl a roof part. */
function powerLodBody(tip: number, section?: number): UnitBody {
  return {
    y0: SEC.B, hw: FAR_HALF, side: FAR_SIDE, roof: "ss",
    front: {
      tip: [[SEC.B, tip], [SEC.Y, tip - 0.38], [SILL, tip - 0.7], [HEAD, tip - 0.93], [3.2, tip - 1.15], [SEC.C, tip - 1.45]],
      setback: [[SEC.B, 1.5], [HEAD, 1.4], [SEC.C, 0.8]],
      windows: [{ u: [-1.0, 1.0], y: [SILL, HEAD], mat: LOD_GLASS }],
    },
    rear: { tip: [[SEC.B, tip - ZEPHYR_LENGTH.powerCar + GAP]] },
    windows: [],
    ...(section !== undefined ? { section } : {}),
  };
}

/** A trailer's LOD body; the observation car's straight body carried on into its round end. */
function trailerLodBody(u: "coach" | "observation", X: (d: number) => number, lone: boolean, section?: number): UnitBody {
  const base = { ...carLodBody(trailerDef(u, lone), X, section), side: FAR_SIDE };
  if (u === "coach") return base;
  const tail = X(trailerLength(u) + TAIL);
  return {
    ...base,
    rear: {
      tip: [[SEC.B, tail + 0.72], [0.8, tail], [HEAD, tail], [3.2, tail + 0.4], [SEC.C, tail + 1.7]],
      setback: [[SEC.B, 2.2], [HEAD, 2.4], [SEC.C, 1.2]],
      windows: [{ u: [-1.0, 1.0], y: [WINDOW_Y[0], WINDOW_Y[1]], mat: LOD_GLASS }],
    },
    windows: [{ u: [tail + 1.2, X(0.81)], y: [WINDOW_Y[0], WINDOW_Y[1]], mat: LOD_GLASS }],
  };
}

function powerLodParts(tip: number, lone: boolean, section?: number): LodPart[] {
  return [
    ...bogieParts([[tip - ZEPHYR_MOTOR_TRUCK, MOTOR.frameHalf, section], ...(lone ? [[tip - ZEPHYR_LENGTH.powerCar + OWN_TRUCK, RIDE.frameHalf, section] as const] : [])], SEC.B + 0.1),
    roofPart("ss", tip - COWL_END[1] + 0.4, tip - 2.0, 0.9, 0.5, SEC.C - 0.15, COWL - 0.05, section),
  ];
}

export function pioneerZephyrLod(params?: ParamValues): MeshBuilder {
  const u = resolveParams(ZEPHYR_PARAMS, params).unit as ZephyrUnit;
  const palette = { ...CARBODY_PALETTE, ...PAL };
  if (u === "powerCar") {
    const tip = ZEPHYR_LENGTH.powerCar / 2;
    return fitUnit({ palette, bodies: [powerLodBody(tip)], parts: powerLodParts(tip, true) }, 100);
  }
  if (u !== "train") {
    const c = trailerDef(u);
    const X = (d: number) => ZEPHYR_LENGTH[u] / 2 - GAP - d;
    return fitUnit({ palette, bodies: [trailerLodBody(u, X, true)], parts: bogieParts(c.trucks.map((d) => [X(d), RIDE.frameHalf] as const), SEC.B + 0.1) }, 100);
  }
  const slots = zephyrTrain();
  const bodies = slots.map((slot, k) => (slot.car === "powerCar" ? powerLodBody(slot.hi, k) : trailerLodBody(slot.car, (d) => slot.hi - GAP - d, false, k)));
  const obs = slots[2]!;
  const parts: LodPart[] = [
    ...powerLodParts(slots[0]!.hi, false, 0),
    ...slots.slice(0, -1).map((s, i) => bogieParts([[s.lo, RIDE.frameHalf, i]], SEC.B + 0.1)[0]!),
    ...bogieParts([[obs.hi - REAR_TRUCK, RIDE.frameHalf, 2]], SEC.B + 0.1),
  ];
  const sections: LodSections = {
    pivots: slots.map((_, i): [number, number, number] => (i === 0 ? [0, 0, 0] : [slots[i - 1]!.lo, 0.88, 0])),
    joints: slots.slice(0, -1).map((s, i) => ({ sections: [i, i + 1] as [number, number], front: s.lo + GAP, rear: slots[i + 1]!.hi - GAP, profile: JOINT_PROFILE })),
    maxBendDeg: 12,
  };
  return fitUnit({ palette, bodies, parts, sections }, 300);
}

// ---------------------------------------------------------------------------
// The design

/** The cars' weights (the train 208,061 lb, 94.4 t) and the Winton 201-A's 600 hp. */
const ZEPHYR_WEIGHT: Record<ZephyrCar, number> = { powerCar: 42, coach: 26, observation: 26 };
const ZEPHYR_GAME: GameProperties = {
  weight: ZEPHYR_WEIGHT.powerCar, power: 447, maxspeed: 180, accel: null,
  variants: [
    { params: { unit: "coach" }, weight: ZEPHYR_WEIGHT.coach, power: 0 },
    { params: { unit: "observation" }, weight: ZEPHYR_WEIGHT.observation, power: 0 },
    { params: { unit: "train" }, weight: ZEPHYR_WEIGHT.powerCar + ZEPHYR_WEIGHT.coach + ZEPHYR_WEIGHT.observation, power: 447 },
  ],
};

export const PIONEER_ZEPHYR: ProceduralDesign = {
  id: "proc-vehicle-pioneer-zephyr", title: "Pioneer Zephyr", build: pioneerZephyr, buildLod: pioneerZephyrLod, params: ZEPHYR_PARAMS, lodTriangles: 300,
  game: ZEPHYR_GAME, catalog: { ...RAIL_CATALOG, group: "unit", traction: "diesel" }, loadingGauge: "us", references: "pioneer-zephyr",
};
