// The push-pull coach 35PPT1000 (Hyundai Precision, 1996) that runs between two E1000 power cars: a
// plug door at the very end of each side, seven windows and a lavatory's between them, the car's
// destination display over the last window, a brown roof with an air conditioner over each end, the
// TR55 bogie. Measured on the photographs of 35PPT1029 and 35PPT1008 in assets/tra-e1000/ (SOURCES.md).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { Car, type PxBox } from "./dmuKit.ts";
import { blockX } from "./emuParts.ts";
import { coil } from "./cd163.ts";
import { onSide } from "./brIc225Nose.ts";
import { strokeText } from "./strokeFont.ts";
import { decal, emblem, frameOf, letters, liveryBands, patch, sectionOf, type Side } from "./traE1000Loco.ts";

/** Published: 20,300 mm over the couplers; the end wall's distance from the coupling plane. */
export const COACH_LENGTH = 20.3;
export const COACH_WALL = 0.26;
const BODY = COACH_LENGTH - 2 * COACH_WALL;
/** The bogie centres from the lavatory end's wall, half the wheelbase, the wheel. */
const BOGIES = [2.75, BODY - 2.75] as const;
const AXLES = 1.3, WHEEL = 0.43;

export const COACH_HALF: Pt[] = [[0.8, 1.4], [0.92, 1.42], [1.1, 1.4375], [1.3, 1.4425], [2.9, 1.4425], [3.2, 1.43], [3.27, 1.42], [3.35, 1.385], [3.5, 1.265], [3.62, 1.06], [3.71, 0.78], [3.765, 0.42], [3.78, 0]];
const EAVES = 3.27;

// r: metres from the end wall at the lavatory end (the car's rear), alike on both sides
type Span = readonly [number, number];
const DOORS: readonly Span[] = [[0.15, 1.18], [18.6, 19.63]];
const DOOR_Y: Span = [0.815, 3.125];
const LAVATORY: Span = [1.5, 2.22];
const SASHES: readonly Span[] = [[3.84, 4.55], [17.31, 18.01]];
export const COACH_WINDOWS: readonly Span[] = [[4.95, 6.8], [7.18, 9.04], [9.43, 11.28], [11.68, 13.53], [13.93, 15.78], [16.18, 16.9]];
const WINDOW_Y: Span = [1.95, 2.75];
/** The coaches photographed, by their place in the train. */
const NUMBERS = ["1008", "1029", "1133"] as const;

const px = (r: Span, y: Span): PxBox => [(COACH_WALL + r[0]) * 10, (4 - y[1]) * 10, (COACH_WALL + r[1]) * 10, (4 - y[0]) * 10];

/** A coach about x = 0, its lavatory at the rear; `place` its place in the train, `lone` with its gangways. */
export function drawCoach(m: MeshBuilder, place: number, lone: boolean): void {
  const car = new Car({}, frameOf(COACH_LENGTH), m);
  /** x of a distance r from the lavatory end's wall. */
  const R = (r: number): number => r - BODY / 2, side: Side = { m, X: R, half: COACH_HALF };
  const number = NUMBERS[(place - 1) % NUMBERS.length]!, k = COACH_WALL;
  const doors = DOORS.map((d) => px(d, DOOR_Y));
  // the sides reach lowest under the doors and between the bogies
  const v: Volume = {
    name: "body", section: sectionOf(COACH_HALF), plan: [[k, 1.4425], [k + BODY, 1.4425]], bands: liveryBands(0.8, "stainless", EAVES, "roofBrown"),
    bottom: [[k, 0.8], [k + 1.25, 0.8], [k + 1.27, 0.92], [k + 4.5, 0.92], [k + 4.62, 0.82], [k + BODY - 4.62, 0.82], [k + BODY - 4.5, 0.92], [k + BODY - 1.27, 0.92], [k + BODY - 1.25, 0.8], [k + BODY, 0.8]],
  };
  m.scope("body", () => {
    const body = car.volume(v, car.doorways(doors, 0.02));
    const lights = { fw: 0.035, frame: "gasket", round: 0.12, depth: 0.004 };
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("windows", () => {
        COACH_WINDOWS.forEach((w, i) => m.scope(`window ${i + 1}`, () => car.c.window(body, s, car.side(px(w, WINDOW_Y)), { fw: 0.045, frame: "gasket", round: 0.15, thin: true })));
        SASHES.forEach((w, i) => m.scope(`sash window ${i + 1}`, () => {
          car.c.window(body, s, car.side(px(w, WINDOW_Y)), { fw: 0.05, frame: "frameSilver", round: 0.14, thin: true });
          patch(side, s, "frameSilver", w[0] + 0.045, w[1] - 0.045, 2.455, 2.49, 0.014);
        }));
        m.scope("lavatory window", () => car.c.window(body, s, car.side(px(LAVATORY, WINDOW_Y)), { fw: 0.035, frame: "gasket", glass: "frosted", round: 0.14, thin: true }));
      });
      doors.forEach((d, i) => m.scope(`door ${i + 1}`, () => {
        const [a, b] = DOORS[i]!, out = i === 0 ? -1 : 1, mid = (a + b) / 2, edge = i === 0 ? a : b;
        car.c.door(body, s, car.side(d), "bands", {
          seam: 0.02, opens: { kind: "plug", leaves: 1, toward: i === 0 ? "high" : "low" },
          leafWork: (clip) => {
            const mm = car.c.m, leaf: Side = { m: mm, X: R, half: COACH_HALF };
            const w = clip(car.side(px([mid - 0.24, mid + 0.24], [1.925, 2.765])));
            if (w) mm.scope("light", () => car.c.window(body, s, w, lights));
            const panel = (mat: string, r0: number, r1: number, y0: number, y1: number, proud: number): void => { const q = clip(car.side(px([Math.min(r0, r1), Math.max(r0, r1)], [y0, y1]))); if (q) car.c.sidePanel(body, mat, s, q, proud, 0.003); };
            const h = edge - out * 0.19;
            mm.scope("handle", () => { panel("frameSilver", h - 0.1, h + 0.1, 1.53, 1.83, 0.015); panel("slot", h - 0.045, h + 0.045, 1.6, 1.76, 0.019); panel("frameSilver", h - 0.025, h + 0.025, 1.63, 1.73, 0.023); });
            mm.scope("car number", () => {
              const n = edge - out * 0.17;
              panel("plateWhite", n - 0.075, n + 0.075, 2.72, 2.86, 0.015);
              ink(leaf, s, n, 2.745, strokeText(String(place), -0.03, 0, 0.09, 0.06, 0, false, 0.014), 0.0205);
              ink(leaf, s, n, 2.51, CAR_SIGN, 0.0125);
              panel("plateWhite", mid - 0.23, mid + 0.23, 2.8, 2.86, 0.015);
            });
          },
        });
        m.scope("rubber edge", () => patch(side, s, "gasket", Math.min(edge, edge + out * 0.055), Math.max(edge, edge + out * 0.055), 0.86, 3.1, 0.022));
        m.scope("door step", () => { blockX(m, "bareSteel", R(a - 0.02), R(b + 0.02), 0.715, 0.795, s * 1.15, s * 1.47); });
        m.scope("door post", () => patch(side, s, "seamThin", (i === 0 ? b : a) - out * 0.09 - 0.005, (i === 0 ? b : a) - out * 0.09 + 0.005, 0.84, 3.26, 0.004));
      }));
      m.scope("marks", () => {
        decal(side, s, "emblemBlue", emblem(0.18), 9.78, 1.51, 0.005);
        letters(side, s, "ink", "35PPT", 9.67 - s * 0.17, 0.935, 0.06, 0.05, 0.02, 0.01, 0, 0.005);
        letters(side, s, "ink", number, 9.67 + s * 0.2, 0.93, 0.095, 0.075, 0.025, 0.016, 0, 0.005);
      });
      m.scope("side lamp", () => { patch(side, s, "frameSilver", 9.79, 9.93, 2.95, 3.15, 0.008); patch(side, s, "slot", 9.81, 9.91, 2.97, 3.05, 0.013); patch(side, s, "slot", 9.81, 9.91, 3.065, 3.13, 0.013); });
      m.scope("display", () => {
        const d: Span = s > 0 ? [14.55, 15.2] : [5.6, 6.25];
        patch(side, s, "frameSilver", d[0], d[1], 2.87, 3.2, 0.007); patch(side, s, "signGlass", d[0] + 0.035, d[1] - 0.035, 2.905, 3.165, 0.012);
        const mid = (d[0] + d[1]) / 2;
        ink(side, s, mid + s * 0.07, 2.925, strokeText("121", -0.02, 0, 0.09, 0.055, 0.02, false, 0.014), 0.0165, "signGreen");
        patch(side, s, "signRed", mid - s * 0.21 - 0.045, mid - s * 0.21 + 0.045, 2.96, 3.08, 0.0165);
        patch(side, s, "signRed", mid + s * 0.11 - 0.14, mid + s * 0.11 + 0.14, 3.06, 3.11, 0.0165);
      });
      m.scope("gutter", () => blockX(m, "stainless", R(0.02), R(BODY - 0.02), 3.235, 3.262, s * 1.42, s * 1.452));
      m.scope("panel lines", () => { for (const y of [1.905, 2.8]) for (const [a, b] of [[1.28, BODY - 1.28]] as const) patch(side, s, "orangeDeep", a, b, y - 0.006, y + 0.006, 0.0035); });
    });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => coachEnd(m, e, lone));
  m.scope("roof", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front air conditioner" : "rear air conditioner", () => airConditioner(m, e)); roofRibs(m); });
  m.scope("underframe", () => equipment(m, R));
  m.scope("running gear", () => BOGIES.forEach((r, i) => m.scope(`bogie ${i + 1}`, () => bogie(car, R(r)))));
}

/** The character for "car" beside the number: a boxed field, a bar over and one under it, a stem through all. */
const CAR_SIGN: Pt[] = (([[-0.07, 0.07, 0.148, 0.16], [-0.055, 0.055, 0.118, 0.13], [-0.055, 0.055, 0.082, 0.092], [-0.055, 0.055, 0.046, 0.058], [-0.055, -0.043, 0.058, 0.118], [0.043, 0.055, 0.058, 0.118], [-0.08, 0.08, 0.02, 0.032], [-0.006, 0.006, -0.01, 0.18]] as const)
  .flatMap(([a, b, c, d]): Pt[] => [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]]));
/** Loose triangles on side s round r, reading from the reader's left. */
const ink = (S: Side, s: number, r: number, y: number, tris: readonly Pt[], proud: number, mat = "inkBlue"): void => S.m.facets(mat, tris.map(([u, v]) => onSide(S.half, S.X(r) + s * u, y + v, s, proud)), [0, 0, s]);

/** An end wall facing e: the gangway's frame and bellows (a lone car's), the danger sign, the brake wheel, cables and coupler. */
function coachEnd(m: MeshBuilder, e: number, lone: boolean): void {
  const w = BODY / 2, B = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => blockX(m, mat, e * (w + a), e * (w + b), y0, y1, z0, z1);
  if (lone) m.scope("gangway", () => {
    for (const s of [-1, 1]) B("rubber", 0.004, COACH_WALL - 0.02, 0.98, 3.12, s * 0.5 - 0.09, s * 0.5 + 0.09);
    B("rubber", 0.004, COACH_WALL - 0.02, 2.98, 3.14, -0.41, 0.41); B("stepGrey", 0.004, COACH_WALL - 0.04, 0.97, 1.03, -0.41, 0.41);
    B("bareSteel", 0.004, 0.03, 1.03, 2.98, -0.41, 0.41); B("glass", 0.03, 0.036, 2.0, 2.75, -0.2, 0.2);
  });
  // the stainless hood that ends the brown roof
  m.scope("end hood", () => {
    const o = COACH_HALF.filter((p) => p[0] >= EAVES), ring: Array<[number, number]> = [...o.map(([y, z]): [number, number] => [z + 0.007, y + 0.008]), ...[...o].reverse().slice(1).map(([y, z]): [number, number] => [-z - 0.007, y + 0.008])];
    m.sweep("stainless", "x", ring, e > 0 ? w - 0.29 : -w - 0.004, ring, e > 0 ? w + 0.004 : -w + 0.29);
  });
  m.scope("danger sign", () => { for (const s of [-1, 1]) { B("signYellow", 0.004, 0.008, 2.95, 3.13, s * 1.12 - 0.05, s * 1.12 + 0.05); B("signRed", 0.008, 0.01, 2.98, 3.1, s * 1.12 - 0.012, s * 1.12 + 0.012); } });
  m.scope("grab irons", () => { for (const y of [1.3, 1.75, 2.2, 2.65]) m.rod("steel", [e * (w + 0.07), y, -1.2], [e * (w + 0.07), y, -0.92], 0.011, 6); });
  m.scope("brake wheel", () => { m.sweep("signRed", "x", ngon(12, 0.13, 0, 0.98, 1.62).map((p): [number, number] => [p[0], p[1]]), Math.min(e * (w + 0.06), e * (w + 0.085)), ngon(12, 0.13, 0, 0.98, 1.62).map((p): [number, number] => [p[0], p[1]]), Math.max(e * (w + 0.06), e * (w + 0.085))); m.rod("steel", [e * w, 1.62, 0.98], [e * (w + 0.1), 1.62, 0.98], 0.03, 6); });
  m.scope("sockets", () => { for (const z of [-0.84, 0.72]) { B("caseGrey", 0.004, 0.08, 1.05, 1.25, z - 0.07, z + 0.07); m.rod("hose", [e * (w + 0.06), 1.06, z], [e * (w + 0.13), 0.7, z * 0.8], 0.022, 6); m.rod("hose", [e * (w + 0.13), 0.7, z * 0.8], [e * (w + 0.22), 0.6, z * 0.6], 0.022, 6); } });
  m.scope("coupler", () => { B("couplerDark", -0.7, 0.12, 0.78, 0.94, -0.09, 0.09); B("couplerGrey", 0.08, COACH_WALL - 0.01, 0.7, 1.0, -0.16, 0.16); });
}

/** The unit over an end: a brown hump tapering into the roof, a silver panel with a grille leaning on each side of it. */
function airConditioner(m: MeshBuilder, e: number): void {
  // u: metres from the end wall
  const x = (u: number): number => e * (BODY / 2 - u), top = 3.985;
  const sec = (k: number): Array<[number, number]> => [[-1.2, 3.42], [1.2, 3.42], [1.19 - 0.02 * k, 3.5 + 0.02 * k], [0.86, 3.7 + (top - 3.7) * k], [-0.86, 3.7 + (top - 3.7) * k], [-1.19 + 0.02 * k, 3.5 + 0.02 * k]];
  const stations: ReadonlyArray<readonly [number, number]> = [[0.3, 0], [0.55, 1], [2.87, 1], [3.75, 0]];
  const order = e > 0 ? [...stations].reverse() : stations;
  for (let i = 0; i + 1 < order.length; i++) m.sweep("roofShroud", "x", sec(order[i]![1]), x(order[i]![0]), sec(order[i + 1]![1]), x(order[i + 1]![0]), true);
  for (const s of [-1, 1]) {
    // the leaning panel, from its foot over the eaves to the hump's edge
    const P = (u: number, t: number, off: number): Vec3 => { const y0 = 3.5, z0 = 1.225, y1 = 4.0, z1 = 0.86, l = Math.hypot(y1 - y0, z0 - z1); return [x(u), y0 + (y1 - y0) * t + ((z0 - z1) / l) * off, s * (z0 + (z1 - z0) * t + ((y1 - y0) / l) * off)]; };
    const n: Vec3 = [0, 0.6, 0.8 * s];
    const tile = (mat: string, u0: number, u1: number, t0: number, t1: number, off: number): void => { const q = [P(u0, t0, off), P(u1, t0, off), P(u1, t1, off), P(u0, t1, off)]; m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n); };
    const o = [P(0.6, 0, 0.03), P(2.85, 0, 0.03), P(2.85, 1, 0.03), P(0.6, 1, 0.03)], q = [P(0.6, 0, -0.05), P(2.85, 0, -0.05), P(2.85, 1, -0.05), P(0.6, 1, -0.05)];
    m.facets("acPanel", [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], n);
    m.facets("acPanel", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -0.6, -0.8 * s]);
    for (const [i, j, d] of [[0, 1, [0, -1, s * 0.3]], [2, 3, [0, 1, 0]], [0, 3, [e, 0, 0]], [1, 2, [-e, 0, 0]]] as const) m.facets("acPanel", [o[i]!, o[j]!, q[j]!, o[i]!, q[j]!, q[i]!], [d[0], d[1], d[2]]);
    // the grille over the half toward the car's end, a hatch and a plate on the other
    tile("acGrille", 0.68, 1.82, 0.12, 0.9, 0.034);
    for (let i = 1; i < 9; i++) tile("acPanel", 0.68, 1.82, 0.12 + i * 0.0865 - 0.014, 0.12 + i * 0.0865 + 0.014, 0.038);
    tile("seamThin", 1.93, 1.942, 0.03, 0.97, 0.034);
    tile("caseGrey", 2.42, 2.58, 0.22, 0.62, 0.034); tile("acPanel", 2.435, 2.565, 0.25, 0.59, 0.038);
    blockX(m, "caseGrey", x(0.62), x(2.83), 3.445, 3.5, s * 1.14, s * 1.25);
  }
}

/** The shallow ribs along the roof between the air conditioners. */
function roofRibs(m: MeshBuilder): void {
  const l = BODY / 2 - 3.8;
  for (const [y, z] of [[3.4, 1.352], [3.56, 1.17], [3.665, 0.93], [3.738, 0.62], [3.775, 0.25]] as const) for (const s of [-1, 1]) blockX(m, "roofRib", -l, l, y - 0.012, y + 0.016, s * z - 0.018, s * z + 0.018);
}

/** The gear between the bogies: a long bank of cabinets, two tanks and smaller cases, grey under a dark frame. */
function equipment(m: MeshBuilder, R: (r: number) => number): void {
  for (const s of [-1, 1]) blockX(m, "underframe", R(4.3), R(15.5), 0.68, 0.825, s * 0.95 - 0.08, s * 0.95 + 0.08);
  m.scope("cabinets", () => {
    const [a, b, y0, y1] = [11.05, 14.05, 0.2, 0.815];
    blockX(m, "caseBlue", R(a), R(b), y0, y1, -1.27, 1.27);
    for (const s of [-1, 1]) {
      const T = (mat: string, r0: number, r1: number, v0: number, v1: number, o: number): void => blockX(m, mat, R(r0), R(r1), v0, v1, s * 1.268, s * (1.27 + o));
      for (const r of [11.72, 12.4, 13.05, 13.55]) T("caseDark", r - 0.008, r + 0.008, y0 + 0.02, y1 - 0.03, 0.005);
      for (let k = 0; k < 8; k++) T("caseDark", 13.62, 13.98, 0.27 + k * 0.062, 0.295 + k * 0.062, 0.006);
      for (const [r, mat] of [[11.35, "signYellow"], [12.75, "signYellow"], [12.05, "plateWhite"]] as const) T(mat, r - 0.06, r + 0.06, 0.55, 0.67, 0.006);
      T("caseLight", a, b, y0 + 0.004, y0 + 0.05, 0.012); T("caseLight", a, b, 0.735, 0.775, 0.012);
    }
  });
  const tank = (r0: number, r1: number, y: number, z: number, r: number): void => { const ring = ngon(14, r, 0, z, y).map((p): [number, number] => [p[0], p[1]]); m.sweep("caseBlue", "x", ring, R(r0), ring, R(r1)); for (const q of [r0 + 0.25, r1 - 0.25]) blockX(m, "caseDark", R(q - 0.02), R(q + 0.02), y - r * 0.4, 0.82, z - r - 0.012, z + r + 0.012); };
  m.scope("tanks", () => { tank(9.25, 10.62, 0.58, 0.95, 0.2); tank(7.15, 8.2, 0.54, 0.9, 0.27); tank(7.2, 8.0, 0.56, -0.95, 0.24); });
  m.scope("cases", () => {
    blockX(m, "caseDark", R(9.9), R(10.5), 0.3, 0.82, -1.2, -0.5); blockX(m, "caseDark", R(8.6), R(9.15), 0.32, 0.82, -1.2, -0.4);
    blockX(m, "caseGrey", R(5.0), R(5.7), 0.45, 0.82, 0.6, 1.2); blockX(m, "caseGrey", R(14.6), R(15.1), 0.5, 0.82, 0.8, 1.2);
    blockX(m, "caseDark", R(5.8), R(6.7), 0.4, 0.82, -0.8, 0.8); blockX(m, "caseBlue", R(4.85), R(5.25), 0.5, 0.82, -1.15, -0.8);
  });
}

/** The TR55 bogie at x: a frame low between the wheels and high over the axle boxes, each on a trailing arm under rubber springs, an air spring in the middle. */
function bogie(car: Car, x: number): void {
  const m = car.m, r = WHEEL, ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-AXLES, AXLES]) m.scope("wheelset", () => car.c.wheelset(x + dx, r));
    for (const s of [-1, 1]) {
      const Z = (z0: number, z1: number): [number, number] => (s > 0 ? [z0, z1] : [-z1, -z0]);
      const plate = (mat: string, p: Array<[number, number]>, z0: number, z1: number): void => { const z = Z(z0, z1); m.sweep(mat, "z", p, z[0], p, z[1]); };
      m.scope("frame", () => {
        plate("bogieBlue", [[x - 0.66, 0.5], [x + 0.66, 0.5], [x + 0.74, 0.72], [x - 0.74, 0.72]], 0.9, 1.12);
        for (const e of [-1, 1]) {
          plate("bogieBlue", [[x + e * 0.66, 0.5], [x + e * 0.78, 0.5], [x + e * 1.1, 0.72], [x + e * 1.1, 0.86], [x + e * 1.0, 0.885], [x + e * 0.74, 0.72]], 0.9, 1.12);
          plate("bogieBlue", [[x + e * 1.1, 0.75], [x + e * 1.6, 0.76], [x + e * 1.6, 0.86], [x + e * 1.1, 0.86]], 0.9, 1.12);
        }
        blockX(m, "caseLight", x - 0.4, x - 0.1, 0.57, 0.62, ...Z(1.12, 1.124));
      });
      m.scope("axle boxes", () => {
        for (const e of [-1, 1]) {
          const c = x + e * AXLES;
          plate("bogieBlue", [[c - e * 0.62, 0.44], [c - e * 0.6, 0.55], [c - e * 0.1, 0.6], [c + e * 0.16, 0.56], [c + e * 0.42, 0.33], [c + e * 0.38, 0.29], [c + e * 0.1, 0.27], [c - e * 0.15, 0.36]], 0.94, 1.08);
          const cap = ngon(14, 0.135, 0, c, ay).map((p): [number, number] => [p[0], p[1]]), z = Z(1.07, 1.17);
          m.sweep("caseBlue", "z", cap, z[0], cap, z[1]);
          const face = ngon(10, 0.09, 0, c, ay).map((p): [number, number] => [p[0], p[1]]), f = Z(1.168, 1.19);
          m.sweep("caseLight", "z", face, f[0], face, f[1]);
          for (const d of [-0.11, 0.11]) coil(m, "rubber", c + d, s * 1.01, 0.58, 0.77, 0.085, 2, 8);
          blockX(m, "bogieBlue", c - 0.21, c + 0.21, 0.545, 0.585, ...Z(0.93, 1.09));
        }
      });
      m.scope("air spring", () => { const ring = ngon(14, 0.27, 0, x, s * 0.92); m.prism("rubber", ring, 0.7, 0.86); m.cap("rubber", ring, 0.7, false); blockX(m, "bogieBlue", x - 0.36, x + 0.36, 0.855, 0.915, ...Z(0.62, 1.2)); });
      m.scope("dampers", () => {
        m.rod("caseLight", [x - 0.62, 0.4, s * 1.1], [x - 0.2, 0.4, s * 1.1], 0.04, 8);
        blockX(m, "caseGrey", x - 0.86, x - 0.7, 0.72, 0.93, ...Z(1.12, 1.24));
      });
      m.scope("brakes", () => { for (const e of [-1, 1]) blockX(m, "caseDark", x + e * 0.72 - 0.12, x + e * 0.72 + 0.12, 0.28, 0.5, ...Z(0.55, 0.85)); });
    }
    m.scope("bolster", () => { blockX(m, "bogieBlue", x - 0.3, x + 0.3, 0.45, 0.7, -0.9, 0.9); });
  });
}
