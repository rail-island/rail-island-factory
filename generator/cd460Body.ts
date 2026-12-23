// The bodies of the CD 460 motor car and its class 063 trailer (emu460.ts), measured with the cab
// (cd460Face.ts holds the camera's figures). Places are d, metres behind the buffer faces (the
// trailer's from its +X coupling plane), heights over the rail; body metres b = 24.3 - d.
//   foot 0.95, eave 3.09, half width 1.41, crown 4.00; windows y 2.00..3.00, 1.26 m wide, 1.72 m apart
//   motor car: cab door d 2.00..2.60, luggage window 4.31..5.52, luggage door 6.78..7.94, door 9.70..10.49,
//   intake grille 10.88..11.49 (y 1.44..3.06), six windows 11.77..21.65, door 23.10..23.90
//   a seventh, narrow window d 21.95..22.52 only on the right side (460 004, 071, 084 against 003, 075)
//   trailer: door, narrow window, five windows, centre double door, and the same mirrored (063 353)
//   louvres in the roof over the doors beside the motor car's inner end and the trailer's +X end

import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Box, Coach, Pt, Volume } from "./csdCoachParts.ts";
import { gangwayEnd, sideEmblem } from "./emuClassicKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { wordmarkAt, type Wordmark } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";
import { CAB_JOIN_460, EAVE_460, FOOT_460, HALF_460, ROOF_460, TIP_460 } from "./cd460Face.ts";

export type Bands = Array<[number, number, string]>;

/** How a livery paints a body: its bands, the cab door's surround, the doors, and what is lettered on it. */
export interface BodyPaint {
  /** The body's bands from the foot to the crown, and the cab's to the eave. */
  body: Bands;
  cab: Bands;
  door: string;
  endDoor: string;
  /** The end walls, one colour across the bands (460 004's are blue). */
  endPaint: string;
  /** The side number: on a coloured plate, or ink alone on the sill. */
  plate?: string;
  numberMat: string;
  /** The emblem's ink and its place, d; also under the luggage window on the left side. */
  emblem?: string;
  emblemD: number;
  emblemY: number;
  /** The suburban system's round S beside the cab door on the right side. */
  suburban: boolean;
  wordmark?: { runs: Wordmark["runs"]; h: number; v: number };
  classMat: string;
}

/** A side box from d0 to d1, y0 to y1. */
export const dBox = (d0: number, d1: number, y0: number, y1: number): Box => ({ x0: 24.3 - d1, x1: 24.3 - d0, y0, y1 });
/** Where the cab door's bay ends and the livery's own bands begin. */
const BAY = 2.66;
const WIN: Pt = [2.0, 3.0];
type Span = readonly [number, number];
const MOTOR_WINDOWS: readonly Span[] = [[11.77, 13.02], [13.5, 14.76], [15.23, 16.49], [16.96, 18.22], [18.68, 19.94], [20.4, 21.65]];
const NARROW: Span = [21.95, 22.52];
const TRAILER_HALF_WINDOWS: readonly Span[] = [[3.02, 4.28], [4.72, 5.98], [6.42, 7.68], [8.12, 9.38], [9.82, 11.08]];
const mirrored = (s: Span): Span => [24.5 - s[1], 24.5 - s[0]];
const TRAILER_NARROW: Span = [1.98, 2.55];

/** Every passenger doorway, d. */
export const DOORS_460: Record<"motorCar" | "trailer", readonly Span[]> = { motorCar: [[9.7, 10.49], [23.1, 23.9]], trailer: [[0.6, 1.4], [11.5, 13.0], [23.1, 23.9]] };
const DOOR_Y: Pt = [1.2, 3.06];

/** The side windows of a car on side s, in reading order from the +X end. */
export function windows460(motor: boolean, s: number): Array<{ box: Box; narrow: boolean }> {
  const list: Array<readonly [Span, boolean]> = motor
    ? [[[4.31, 5.52], false], ...MOTOR_WINDOWS.map((w): [Span, boolean] => [w, false]), ...(s > 0 ? [[NARROW, true] as [Span, boolean]] : [])]
    : [[TRAILER_NARROW, true], ...TRAILER_HALF_WINDOWS.map((w): [Span, boolean] => [w, false]), ...[...TRAILER_HALF_WINDOWS].reverse().map((w): [Span, boolean] => [mirrored(w), false]), [mirrored(TRAILER_NARROW), true]];
  return list.map(([w, narrow]) => ({ box: dBox(w[0], w[1], WIN[0], WIN[1]), narrow }));
}

const SECTION: Pt[] = [[-HALF_460, FOOT_460], [HALF_460, FOOT_460], ...ROOF_460.map(([y, z]): Pt => [z, y]), ...ROOF_460.slice(0, -1).map(([y, z]): Pt => [-z, y]).reverse()];

/** The straight body, and the motor car's bay at the cab door in the cab's bands. */
export function bodyVolumes460(motor: boolean, paint: BodyPaint): { body: Volume; bay?: Volume } {
  const vol = (name: string, d0: number, d1: number, bands: Bands, endPaint?: string): Volume => ({ name, section: SECTION, plan: [[24.3 - d1, HALF_460], [24.3 - d0, HALF_460]], bands, ...(endPaint ? { endPaint } : {}) });
  if (!motor) return { body: vol("body", 0.2, 24.3, paint.body, paint.endPaint) };
  const roof = paint.body[paint.body.length - 1]!;
  const sill = paint.body[0]!;
  const cab: Bands = paint.cab.map(([a, b, mat], i): [number, number, string] => [i === 0 ? FOOT_460 : a, b, mat]);
  const lower: Bands = sill[2] === "sill" ? [[FOOT_460, sill[1], "sill"], [sill[1], cab[0]![1], cab[0]![2]], ...cab.slice(1)] : cab;
  return { body: vol("body", BAY, 24.3, paint.body, paint.endPaint), bay: vol("cab bay", CAB_JOIN_460, BAY, [...lower, [roof[0], roof[1], roof[2]]]) };
}

const GLASS = { fw: 0.05, round: 0.1, thin: true } as const;

/** One window: an alloy frame with rounded corners, dark glass and the drop light's bar. */
function sideWindow(c: Coach, v: Volume, s: number, w: { box: Box; narrow: boolean }): void {
  c.window(v, s, w.box, { ...GLASS, ...(w.narrow ? { glass: "frosted" } : {}), sash: 2.5 });
}

/** A closed door's narrow light: a rounded pane in black rubber, laid over the leaf. */
function leafLight(c: Coach, s: number, b: Box, round = 0.13): void {
  const r = Math.min(round, (b.x1 - b.x0) / 2 - 0.005);
  for (const [mat, g, out] of [["rubber", 0, 0.028], ["glass", 0.028, 0.032]] as const) {
    const q = r - g;
    const ring = ([[b.x1 - r, b.y0 + r, -1], [b.x1 - r, b.y1 - r, 0], [b.x0 + r, b.y1 - r, 1], [b.x0 + r, b.y0 + r, 2]] as Array<[number, number, number]>)
      .flatMap(([x, y, k]) => [0, 1, 2].map((i): Vec3 => [c.X(x + q * Math.cos((k + i / 2) * Math.PI / 2)), y + q * Math.sin((k + i / 2) * Math.PI / 2), s * (HALF_460 + out)]));
    c.m.scope(mat, () => c.m.facets(mat, ring.slice(1, -1).flatMap((v, i): Vec3[] => [ring[0]!, v, ring[i + 2]!]), [0, 0, s]));
  }
}

/** The roof sheets' ribs, each a flat strip a few millimetres off the roof. */
function roofRibs(c: Coach, d0: number, step: number, n: number): void {
  c.m.scope("roof ribs", () => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [TIP_460 - d0 - i * step - 0.014, TIP_460 - d0 - i * step + 0.014];
      for (const s of [-1, 1])
        for (let k = 0; k + 1 < ROOF_460.length; k++) {
          const [y0, z0] = ROOF_460[k]!, [y1, z1] = ROOF_460[k + 1]!;
          const [ya, yb, za, zb] = [y0 + (k ? 0.003 : 0.04), y1 + 0.003, s * (z0 + (k ? 0.003 : 0.002)), s * (z1 + (k < ROOF_460.length - 2 ? 0.003 : 0))];
          c.m.facets("roofRib", [[a, ya, za], [b, ya, za], [b, yb, zb], [a, ya, za], [b, yb, zb], [a, yb, zb]], [0, z0 - z1, s * (y1 - y0)]);
        }
    }
  });
}

/** A passenger door opening inward through its doorway, a narrow rounded light in each leaf. */
function passengerDoor(c: Coach, v: Volume, s: number, d: Span, paint: string): void {
  const b = dBox(d[0], d[1], DOOR_Y[0], DOOR_Y[1]);
  const double = d[1] - d[0] > 1.2;
  const mid = (b.x0 + b.x1) / 2;
  // a single leaf hangs on the jamb toward the car's nearer end, its light toward the other one
  const lights = double ? [mid - 0.36, mid + 0.36] : [mid + (b.x0 < 2 ? 0.13 : b.x1 > 22 ? -0.13 : 0)];
  c.door(v, s, b, paint, {
    seam: 0.025,
    opens: double ? { kind: "swing", leaves: 2 } : { kind: "swing", leaves: 1, from: mid > 12 ? "low" : "high" },
    leafWork: (clip) => {
      for (const x of lights) {
        const w = clip({ x0: x - 0.14, x1: x + 0.14, y0: 2.0, y1: 2.92 });
        if (w) c.window(v, s, w, { frame: "rubber", fw: 0.03, round: 0.13, thin: true });
      }
      const h = clip({ x0: lights[0]! - 0.03, x1: lights[0]! + 0.03, y0: 1.72, y1: 1.92 });
      if (h) c.sidePanel(v, "handrail", s, h, 0.03, 0.02);
    },
  });
}

/** Under each door the sill is cut out for the step; a handrail stands beside the opening. */
function doorway(c: Coach, v: Volume, s: number, d: Span): void {
  const b = dBox(d[0], d[1], FOOT_460, DOOR_Y[0]);
  c.sidePanel(v, "stepWell", s, { x0: b.x0 + 0.02, x1: b.x1 - 0.02, y0: FOOT_460 + 0.006, y1: DOOR_Y[0] - 0.012 }, 0.005, 0.02);
  // the rain strip over it
  c.sidePanel(v, "seam", s, { x0: b.x0 - 0.05, x1: b.x1 + 0.05, y0: 3.064, y1: 3.084 }, 0.03, 0.03);
}

/** An upright handrail on side s at body x. */
function rail(c: Coach, s: number, x: number, y0: number, y1: number): void {
  const z = s * (HALF_460 + 0.045);
  c.m.rod("handrail", [c.X(x), y0, z], [c.X(x), y1, z], 0.016, 6);
  for (const y of [y0 + 0.015, y1 - 0.015]) c.m.rod("handrail", [c.X(x), y, s * (HALF_460 - 0.01)], [c.X(x), y, z], 0.013, 4);
}

/** Flat lettering on side s, centred at body x, `out` off the skin. */
function text(c: Coach, s: number, mat: string, words: string, x: number, y: number, h: number, out: number): void {
  const w = h * 0.52, gap = h * 0.17, width = strokeWidth(words, w, gap);
  const u0 = c.X(x) + (s > 0 ? -width / 2 : width / 2);
  c.m.facets(mat, strokeText(words, u0, y, h, w, gap, s < 0, h * 0.15).map(([u, v]): Vec3 => [u, v, s * (HALF_460 + out)]), [0, 0, s]);
}

function markings(c: Coach, v: Volume, paint: BodyPaint, s: number, number: string, motor: boolean): void {
  const m = c.m;
  const emblemAt = (d: number) => sideEmblem(c, s, { x0: 24.3 - d - 0.4, x1: 24.3 - d + 0.4, y0: paint.emblemY - 0.2, y1: paint.emblemY + 0.2 }, HALF_460 - 0.003, paint.emblem!);
  if (paint.emblem) m.scope("emblem", () => emblemAt(motor ? paint.emblemD : 24.5 - 3.6));
  // the left side carries the emblem under the luggage window, the right one the suburban S
  if (motor && paint.emblem && s < 0 && !paint.wordmark) m.scope("cab emblem", () => emblemAt(4.75));
  if (motor && paint.suburban && s > 0)
    m.scope("suburban sign", () => {
      const [x, y] = [TIP_460 - 3.75, 1.45];
      const ring = (r: number, n = 14): Vec3[] => { const g = ngon(n, r, 0, x, y); return g.flatMap((p, i): Vec3[] => { const q = g[(i + 1) % n]!; return [[x, y, s * (HALF_460 + 0.004)], [p[0], p[1], s * (HALF_460 + 0.004)], [q[0], q[1], s * (HALF_460 + 0.004)]]; }); };
      m.facets("signWhite", ring(0.21), [0, 0, s]);
      m.facets("signNavy", ngon(14, 0.19, 0, x, y).flatMap((p, i, g): Vec3[] => { const q = g[(i + 1) % 14]!; return (p[0] + q[0]) / 2 < x ? [[x, y, s * (HALF_460 + 0.008)], [p[0], p[1], s * (HALF_460 + 0.008)], [q[0], q[1], s * (HALF_460 + 0.008)]] : []; }), [0, 0, s]);
      m.facets("signBlue", ngon(14, 0.19, 0, x, y).flatMap((p, i, g): Vec3[] => { const q = g[(i + 1) % 14]!; return (p[0] + q[0]) / 2 >= x ? [[x, y, s * (HALF_460 + 0.008)], [p[0], p[1], s * (HALF_460 + 0.008)], [q[0], q[1], s * (HALF_460 + 0.008)]] : []; }), [0, 0, s]);
      text(c, s, "signWhite", "S", x + c.centre, y - 0.12, 0.24, 0.012);
    });
  const wm = paint.wordmark;
  // after the emblem as the reader sees it: toward +X on the right side, toward -X on the left
  if (wm) m.scope("wordmark", () => {
    const w = 0.32 * 1.5385;
    const cx = TIP_460 - (motor ? paint.emblemD : 24.5 - 3.6);
    for (const r of wordmarkAt(wm.runs, cx + s * (w / 2 + 0.12), wm.v, wm.h, s < 0)) m.facets(r.mat, r.tris.map(([x, y]): Vec3 => [x, y, s * (HALF_460 + 0.007)]), [0, 0, s]);
  });
  m.scope("running number", () => {
    const d = motor ? 15.86 : 9.4;
    if (motor && paint.plate) {
      const y = 1.465;
      c.sidePanel(v, paint.plate, s, dBox(d - 0.4, d + 0.4, y - 0.1, y + 0.1), 0.012, 0.012);
      text(c, s, "signWhite", number, 24.3 - d, y - 0.06, 0.12, 0.017);
    } else if (motor) text(c, s, paint.numberMat, number, 24.3 - 12.4, 1.13, 0.12, 0.006);
    else text(c, s, paint.numberMat, number, 24.3 - d, 1.42, 0.11, 0.006);
  });
  m.scope("class", () => { for (const d of motor ? [11.63, 22.86] : [1.72, 22.86]) text(c, s, paint.classMat, "2", 24.3 - d, 2.7, 0.24, 0.006); });
}

/** Louvres in the roof's slope over the end door at body x. */
function roofLouvre(c: Coach, v: Volume, s: number, d0: number, d1: number): void {
  c.m.scope("roof louvre", () => {
    c.sidePanel(v, "roofVent", s, dBox(d0, d1, 3.2, 3.7), 0.012, 0.04);
    c.sidePanel(v, "stepWell", s, dBox(d0 + 0.07, d1 - 0.07, 3.25, 3.65), 0.018, 0.005);
    for (let i = 0; i < 6; i++) c.sidePanel(v, "roofRib", s, dBox(d0 + 0.08, d1 - 0.08, 3.275 + i * 0.063, 3.303 + i * 0.063), 0.026, 0.007);
  });
}

function seams(c: Coach, v: Volume, s: number, d0: number, d1: number, gaps: ReadonlyArray<Span>): void {
  // the sill's seam along the body, broken at the doorways
  let a = d0;
  for (const g of [...gaps, [d1, d1] as Span]) { if (g[0] - a > 0.1) c.sidePanel(v, "seamGrey", s, dBox(a, g[0], 1.172, 1.18), 0.003, 0.01); a = g[1]; }
}

/** The motor car's side s. */
function motorSide(c: Coach, v: Volume, bay: Volume, paint: BodyPaint, s: number, number: string): void {
  const m = c.m;
  m.scope("cab door", () => {
    const b = dBox(2.0, 2.6, 1.24, 3.07);
    c.door(bay, s, b, "bands", { seam: 0.018 });
    leafLight(c, s, dBox(2.17, 2.45, 2.26, 2.94), 0.07);
    c.sidePanel(bay, "handrail", s, dBox(2.09, 2.12, 1.86, 2.08), 0.03, 0.02);
    for (const d of [1.955, 2.645]) rail(c, s, 24.3 - d, 1.28, 2.42);
    // the sill's cut over the ladder
    c.sidePanel(bay, "stepWell", s, dBox(2.06, 2.55, FOOT_460 + 0.006, 1.2), 0.005, 0.02);
  });
  m.scope("luggage door", () => {
    c.door(v, s, dBox(6.78, 7.94, 1.18, 3.07), "bands", { seam: 0.028 });
    c.sidePanel(v, "seam", s, dBox(7.342, 7.378, 1.22, 3.04), 0.02, 0.02);
    for (const d of [6.89, 7.5]) leafLight(c, s, dBox(d, d + 0.33, 2.02, 2.93));
    for (const d of [7.24, 7.42]) c.sidePanel(v, "handrail", s, dBox(d, d + 0.06, 1.74, 1.94), 0.03, 0.02);
  });
  m.scope("doors", () => DOORS_460.motorCar.forEach((d, i) => m.scope(`door ${i + 1}`, () => passengerDoor(c, v, s, d, paint.door))));
  m.scope("doorways", () => {
    for (const d of DOORS_460.motorCar) doorway(c, v, s, d);
    rail(c, s, 24.3 - 10.62, 1.24, 2.3);
    rail(c, s, 24.3 - 22.99, 1.24, 2.3);
  });
  m.scope("grille", () => {
    m.scope("panel", () => c.sidePanel(v, "stepWell", s, dBox(10.88, 11.49, 1.44, 3.06), 0.012, 0.02));
    m.scope("bars", () => { for (let i = 0; i < 5; i++) c.sidePanel(v, "louvreSlat", s, dBox(10.95 + i * 0.11, 10.99 + i * 0.11, 1.48, 3.02), 0.02, 0.006); });
  });
  m.scope("vent", () => {
    c.sidePanel(v, "handrail", s, dBox(8.85, 9.13, 2.6, 2.86), 0.008, 0.01);
    for (let i = 0; i < 3; i++) c.sidePanel(v, "stepWell", s, dBox(8.89 + i * 0.075, 8.93 + i * 0.075, 2.63, 2.83), 0.013, 0.006);
  });
  m.scope("windows", () => windows460(true, s).forEach((w, i) => m.scope(`window ${i + 1}`, () => sideWindow(c, v, s, w))));
  m.scope("seams", () => seams(c, v, s, BAY + 0.01, 24.26, [[6.78, 7.94], ...DOORS_460.motorCar]));
  roofLouvre(c, v, s, 22.98, 23.98);
  markings(c, v, paint, s, number, true);
}

/** The trailer's side s. */
function trailerSide(c: Coach, v: Volume, paint: BodyPaint, s: number, number: string): void {
  const m = c.m;
  m.scope("doors", () => DOORS_460.trailer.forEach((d, i) => m.scope(`door ${i + 1}`, () => passengerDoor(c, v, s, d, paint.door))));
  m.scope("doorways", () => {
    for (const d of DOORS_460.trailer) doorway(c, v, s, d);
    for (const d of [1.51, 11.39, 13.11, 22.99]) rail(c, s, 24.3 - d, 1.24, 2.3);
  });
  m.scope("windows", () => windows460(false, s).forEach((w, i) => m.scope(`window ${i + 1}`, () => sideWindow(c, v, s, w))));
  m.scope("seams", () => seams(c, v, s, 0.24, 24.26, DOORS_460.trailer));
  roofLouvre(c, v, s, 0.52, 1.52);
  // the lift-off roof panel's edge over the other end's doors
  m.scope("roof hatch", () => {
    for (const b of [dBox(22.6, 22.625, 3.2, 3.8), dBox(23.95, 23.975, 3.2, 3.8), dBox(22.6, 23.975, 3.17, 3.2)]) c.sidePanel(v, "roofVent", s, b, 0.014, 0.03);
  });
  markings(c, v, paint, s, number, false);
}

/** A whole body with its sides; the cab's shell is drawn by `cab` inside the same scope. */
export function body460(c: Coach, motor: boolean, paint: BodyPaint, number: string, cab: () => void): void {
  const m = c.m;
  const { body, bay } = bodyVolumes460(motor, paint);
  body.openings = [1, -1].flatMap((s) => DOORS_460[motor ? "motorCar" : "trailer"].map((d) => c.doorOpening(s, dBox(d[0], d[1], DOOR_Y[0], DOOR_Y[1]), 0.025)));
  m.scope("body", () => {
    c.volume(body);
    if (bay) c.volume(bay);
    cab();
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => (bay ? motorSide(c, body, bay, paint, s, number) : trailerSide(c, body, paint, s, number)));
    if (motor) roofRibs(c, 3.4, 1.63, 12);
    else roofRibs(c, 1.9, 1.72, 13);
    m.scope("gutter", () => {
      const [a, b] = [c.X(0), c.X(24.3 - (motor ? CAB_JOIN_460 : 0.2))];
      for (const s of [-1, 1]) block(m, "roof", a + 0.01, b - 0.004, EAVE_460 + 0.004, EAVE_460 + 0.03, ...side(s, HALF_460 - 0.03, HALF_460 + 0.014));
    });
  });
}

/** An inner end e: the door in its rubber gangway, marker lamps, coupler, and the hoses beside it. */
export function innerEnd460(c: Coach, motor: boolean, paint: BodyPaint, e: number, inTrain: boolean): void {
  const m = c.m;
  const wall = e > 0 ? 24.1 : 0;
  gangwayEnd(c, bodyVolumes460(motor, paint).body, { wall, e, face: 0.2, door: { x0: -0.6, x1: 0.6, y0: 1.6, y1: 3.1 }, doorPaint: paint.endDoor, couplerY: 0.95, markerY: 1.4, markerZ: 1.0, ...(inTrain ? { frame: false } : {}) });
  const X = (out: number) => c.X(wall) + e * out;
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const z of [0.72, 0.9]) {
      const p: Vec3[] = [[X(0.0), 1.06, s * z], [X(0.1), 1.0, s * z], [X(0.12), 0.62, s * (z - 0.04)], [X(0.02), 0.48, s * (z - 0.12)]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("rubber", p[i]!, p[i + 1]!, 0.024, 4);
    }
  });
  m.scope("grab irons", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.24;
      m.rod("handrail", [X(0.05), 1.3, z], [X(0.05), 2.4, z], 0.014, 5);
      for (const y of [1.32, 2.38]) m.rod("handrail", [X(-0.01), y, z], [X(0.05), y, z], 0.012, 4);
    }
  });
}
