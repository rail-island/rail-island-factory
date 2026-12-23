// What hangs below the floor and stands on the roof of the CD 460 and its trailer (emu460.ts), from
// the photographs in assets/cd-460/SOURCES.md. Motor car: bogies 17.20 m apart (lettered on the car),
// each with a high frame beam, twin coil springs on the axle boxes' wings, a sprung plank in swing
// hangers and a damper; between them one barrel-shaped equipment casing, open only at the door's
// steps. Trailer: a pale equipment box and an air tank beside the centre door, steps hung under
// every doorway. Roof: gratings along both sides, two single-arm pantographs, the resistor hood with
// its open end toward the cab, a ribbed box, a flared duct and two low boxes behind it.
// Places are d, metres behind the buffer faces (the trailer's from its +X coupling plane).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { FOOT_460, TIP_460 } from "./cd460Face.ts";
import { block, side } from "./vehicleParts.ts";

type P3 = [number, number, number];
export const PIVOTS_460: Record<"motorCar" | "trailer", readonly [number, number]> = { motorCar: [3.9, 21.1], trailer: [3.65, 20.85] };
export const WHEELBASE_460 = 2.4, MOTOR_WHEEL_460 = 0.5, TRAILER_WHEEL_460 = 0.46;
/** The equipment casing's ends, and the resistor hood's. */
export const CASING_460: readonly [number, number] = [5.75, 18.95];
export const HOOD_460: readonly [number, number] = [8.7, 11.55];

const X = (d: number): number => TIP_460 - d;

/** A beam seen from the side, between a lower and an upper line of (x, y) at the same x, from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly [x: number, lo: number, hi: number]>, z0: number, z1: number): void {
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [[xa, la, ha], [xb, lb, hb]] = [rows[i]!, rows[i + 1]!];
    for (const [z, n] of [[z0, -1], [z1, 1]] as const) quad([xa, la, z], [xb, lb, z], [xb, hb, z], [xa, ha, z], [0, 0, n]);
    quad([xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad([xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  for (const [r, n] of [[rows[0]!, -1], [rows[rows.length - 1]!, 1]] as const) quad([r[0], r[1], z0], [r[0], r[2], z0], [r[0], r[2], z1], [r[0], r[1], z1], [n, 0, 0]);
}

/** A coil spring on side s, its round toward the outside and flat behind, where the frame hides it. */
function spring(m: MeshBuilder, x: number, s: number, y0: number, y1: number, r: number): void {
  const out = (k: number): Array<[number, number]> => [-1, -0.62, 0, 0.62, 1].map((u) => [x + u * k, s * (0.96 + Math.sqrt(1 - u * u) * k + 0.02)]);
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets("spring", [a, b, c, a, c, d], n);
  for (let i = 0; i < 5; i++) {
    const [p, q] = [out(i % 2 ? r : r * 0.78), out(i % 2 ? r * 0.78 : r)];
    const [ya, yb] = [y0 + ((y1 - y0) * i) / 5, y0 + ((y1 - y0) * (i + 1)) / 5];
    for (let k = 0; k < 4; k++) quad([p[k]![0], ya, p[k]![1]], [p[k + 1]![0], ya, p[k + 1]![1]], [q[k + 1]![0], yb, q[k + 1]![1]], [q[k]![0], yb, q[k]![1]], [k - 1.5, 0, s * 1.5]);
    quad([p[0]![0], ya, p[0]![1]], [p[4]![0], ya, p[4]![1]], [q[4]![0], yb, q[4]![1]], [q[0]![0], yb, q[0]![1]], [0, 0, -s]);
  }
}

/** A wheelset: as the coach kit's, without the faces inside the wheels. */
function wheelset(m: MeshBuilder, x: number, r: number): void {
  const ay = r * Math.cos(Math.PI / 24);
  const axle = ngon(8, 0.08, 0, x, ay), wheel = ngon(24, r, Math.PI / 24, x, ay), disc = ngon(12, r * 0.78, 0, x, ay), hub = ngon(12, r * 0.4, 0, x, ay);
  m.sweep("wheel", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    const [w0, w1] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, w0, wheel, w1);
    m.facets("wheel", disc.flatMap((p, i): P3[] => { const j = (i + 1) % 12; return [[p[0], p[1], s * 0.803], [disc[j]![0], disc[j]![1], s * 0.803], [hub[j]![0], hub[j]![1], s * 0.84], [p[0], p[1], s * 0.803], [hub[j]![0], hub[j]![1], s * 0.84], [hub[i]![0], hub[i]![1], s * 0.84]]; }), [0, 0, s]);
    m.facets("wheel", hub.slice(1, -1).flatMap((p, i): P3[] => [[hub[0]![0], hub[0]![1], s * 0.84], [p[0], p[1], s * 0.84], [hub[i + 2]![0], hub[i + 2]![1], s * 0.84]]), [0, 0, s]);
  }
}

/** One bogie at x on wheels of radius r. */
function bogie(c: Coach, x: number, motor: boolean): void {
  const m = c.m;
  const r = motor ? MOTOR_WHEEL_460 : TRAILER_WHEEL_460;
  const ay = r * Math.cos(Math.PI / 24), wb = WHEELBASE_460 / 2, top = FOOT_460 - 0.006;
  for (const d of [-wb, wb]) m.scope("wheelset", () => wheelset(m, x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      // the frame's beam, high over the axles and deeper toward the middle
      beam(m, "bogieFrame", [[x - wb - 0.55, 0.7, 0.86], [x - wb - 0.42, 0.72, 0.92], [x - wb + 0.42, 0.72, 0.92], [x - 0.6, 0.6, 0.92], [x + 0.6, 0.6, 0.92], [x + wb - 0.42, 0.72, 0.92], [x + wb + 0.42, 0.72, 0.92], [x + wb + 0.55, 0.7, 0.86]], ...Z(0.9, 1.1));
      for (const d of [-wb, wb]) {
        const A = x + d;
        // the axle box between its wings, each wing under a coil spring
        beam(m, "bogieFrame", [[A - 0.42, 0.36, 0.43], [A - 0.2, 0.26, 0.43], [A - 0.16, 0.24, ay + 0.17], [A + 0.16, 0.24, ay + 0.17], [A + 0.2, 0.26, 0.43], [A + 0.42, 0.36, 0.43]], ...Z(0.9, 1.1));
        const cap = ngon(8, 0.13, Math.PI / 8, A, ay), [a, b] = Z(1.09, 1.17);
        m.sweep("axleBox", "z", cap, a, cap, b);
        for (const k of [-1, 1]) spring(m, A + k * 0.3, s, 0.425, 0.73, 0.1);
      }
      // the sprung plank on two coils a side, in its hangers, with the upright damper before it
      block(m, "bogieFrame", x - 0.46, x + 0.46, 0.2, 0.3, ...Z(0.84, 1.15));
      for (const k of [-1, 1]) {
        spring(m, x + k * 0.24, s, 0.295, 0.62, 0.15);
        for (const g of [0.54, 0.66]) block(m, "bogieFrame", x + k * g - 0.025, x + k * g + 0.025, 0.18, 0.7, ...Z(1.02, 1.14));
        block(m, "bogieFrame", x + k * 0.6 - 0.1, x + k * 0.6 + 0.1, 0.17, 0.23, ...Z(1.0, 1.16));
      }
      m.rod("tank", [x + 0.06, 0.36, s * 1.19], [x + 0.06, 0.62, s * 1.19], 0.045, 6);
      m.rod("spring", [x + 0.06, 0.62, s * 1.19], [x + 0.06, 0.9, s * 1.19], 0.06, 6);
      block(m, "bogieFrame", x - 0.03, x + 0.15, 0.3, 0.38, ...Z(1.1, 1.22));
      m.rod("bogieFrame", [x - wb - 0.4, 0.2, s * 0.98], [x + wb + 0.4, 0.2, s * 0.98], 0.016, 4);
    }
    // the bolster, the plank across and the end members close the frame
    block(m, "bogieFrame", x - 0.4, x + 0.4, 0.44, top, -0.89, 0.89);
    block(m, "bogieFrame", x - 0.44, x + 0.44, 0.21, 0.29, -0.85, 0.85);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.56) - 0.05, x + k * (wb + 0.56) + 0.05, 0.66, 0.84, -1.09, 1.09);
  });
  if (motor)
    m.scope("traction motors", () => {
      for (const d of [-0.64, 0.64]) block(m, "motor", x + d - 0.24, x + d + 0.24, 0.24, 0.8, -0.6, 0.6);
    });
}

/** The casing's cross section, its foot lifted by k (1 whole, toward 0 a shallow end). */
const casing = (k: number, lower: boolean): Ring => {
  const T = FOOT_460 - 0.012;
  const half: Array<[number, number]> = lower ? [[1.255, 0.44], [1.13, 0.31], [0.9, 0.23]] : [[1.345, T], [1.365, 0.8], [1.34, 0.6], [1.255, 0.444]];
  const r = half.map(([z, y]): [number, number] => [z, T - (T - y) * k]);
  return [...r, ...r.map(([z, y]): [number, number] => [-z, y]).reverse()];
};

/** The barrel-shaped equipment casing from d0 to d1; `ends`: which ends curve up. */
function casingPart(m: MeshBuilder, d0: number, d1: number, ends: readonly [boolean, boolean]): void {
  const E = 0.5;
  const [a, b] = [ends[0] ? d0 + E : d0, ends[1] ? d1 - E : d1];
  for (const [lower, mat] of [[false, "skirt"], [true, "skirtLow"]] as const) {
    const full = casing(1, lower), half = casing(0.72, lower), low = casing(0.4, lower);
    m.sweep(mat, "x", full, X(b), full, X(a));
    if (ends[0]) { m.sweep(mat, "x", full, X(a), half, X(d0 + 0.2), false); m.sweep(mat, "x", half, X(d0 + 0.2), low, X(d0)); }
    if (ends[1]) { m.sweep(mat, "x", low, X(d1), half, X(d1 - 0.2)); m.sweep(mat, "x", half, X(d1 - 0.2), full, X(b), false); }
  }
}

/** Two step boards under a doorway d0..d1 on side s, hung from the sill, their edges yellow. */
function steps(m: MeshBuilder, s: number, d0: number, d1: number, hangers: boolean): void {
  const [a, b] = [X(d1), X(d0)];
  for (const [y, zi, zo] of [[0.9, 1.1, 1.4], [0.53, 1.12, 1.45]] as const) {
    block(m, "stepBoard", a, b, y, y + 0.03, ...side(s, zi, zo - 0.03));
    block(m, "yellowEdge", a, b, y - 0.006, y + 0.034, ...side(s, zo - 0.03, zo));
  }
  if (hangers) for (const x of [a + 0.06, b - 0.06]) m.rod("underframe", [x, 0.92, s * 1.2], [x, 0.54, s * 1.36], 0.018, 4);
}

/** A framed ladder on side s round d, from y0 to y1, over a dark well. */
function ladder(m: MeshBuilder, s: number, d: number, w: number, y0: number, y1: number, zi: number, zo: number, well: boolean): void {
  const x = X(d);
  if (well) block(m, "stepWell", x - w / 2 + 0.03, x + w / 2 - 0.03, y0 + 0.03, y1 - 0.006, ...side(s, zi - 0.05, zo - 0.025));
  for (const k of [-1, 1]) {
    block(m, "yellowEdge", x + k * (w / 2 - 0.02) - 0.02, x + k * (w / 2 - 0.02) + 0.02, y0, y1, ...side(s, zo - 0.03, zo));
    if (!well) block(m, "stepWell", x + k * (w / 2 - 0.02) - 0.012, x + k * (w / 2 - 0.02) + 0.012, y0, y0 + 0.05, ...side(s, zi, zo - 0.03));
  }
  for (const y of [y0, (y0 + y1) / 2 + 0.05]) {
    block(m, "yellowEdge", x - w / 2 + 0.04, x + w / 2 - 0.04, y, y + 0.035, ...side(s, zo - 0.03, zo));
    if (!well) block(m, "stepBoard", x - w / 2 + 0.04, x + w / 2 - 0.04, y, y + 0.03, ...side(s, zi, zo - 0.03));
  }
}

/** Bogies, floor frame, casing or boxes, and every step; `doors` the doorways' spans. */
export function under460(c: Coach, motor: boolean, doors: ReadonlyArray<readonly [number, number]>): void {
  const m = c.m;
  m.scope("running gear", () => {
    PIVOTS_460[motor ? "motorCar" : "trailer"].forEach((d, i) => m.scope(`bogie ${i + 1}`, () => m.bogie(() => bogie(c, X(d), motor))));
  });
  m.scope("underframe", () => {
    const T = FOOT_460 - 0.004;
    m.scope("frame", () => {
      const [p, q] = PIVOTS_460[motor ? "motorCar" : "trailer"];
      block(m, "underframe", X(q - 1.95), X(p + 1.95), 0.78, T, -1.2, 1.2);
      block(m, "underframe", X(24.2), X(q + 1.95), 0.66, T, -1.05, 1.05);
      if (!motor) block(m, "underframe", X(p - 1.95), X(0.3), 0.66, T, -1.05, 1.05);
      // the jacking pads over the bogies
      for (const s of [-1, 1]) for (const d of [p, q]) block(m, "skirt", X(d) - 0.36, X(d) - 0.2, 0.74, T, ...side(s, 1.2, 1.36));
    });
    if (motor)
      m.scope("equipment skirt", () => {
        const [a, b] = doors[0]!;
        casingPart(m, CASING_460[0], a - 0.02, [true, false]);
        casingPart(m, b + 0.02, CASING_460[1], [false, true]);
        block(m, "stepWell", X(b + 0.02), X(a - 0.02), 0.3, T - 0.004, -1.1, 1.1);
      });
    else
      m.scope("equipment boxes", () => {
        for (const s of [-1, 1]) {
          block(m, s > 0 ? "skirt" : "boxGrey", X(9.45), X(6.2), 0.34, T - 0.004, ...side(s, 0.5, 1.32));
          for (const d of [7.0, 7.85, 8.7]) block(m, "seam", X(d) - 0.012, X(d) + 0.012, 0.36, T - 0.004, ...side(s, 1.31, 1.327));
          m.rod("tank", [X(16.0), 0.6, s * 0.98], [X(14.1), 0.6, s * 0.98], 0.24, 14);
          for (const d of [14.5, 15.6]) block(m, "underframe", X(d) - 0.03, X(d) + 0.03, 0.62, T, ...side(s, 0.72, 1.24));
          block(m, "boxGrey", X(18.2), X(16.5), 0.42, T - 0.004, ...side(s, 0.4, 1.25));
          block(m, "underframe", X(10.6), X(9.7), 0.5, T, ...side(s, 0.4, 1.18));
        }
        for (const z of [-0.2, 0.2]) m.rod("underframe", [X(18.8), 0.6, z], [X(5.6), 0.6, z], 0.03, 5);
      });
    m.scope("steps", () => {
      for (const s of [-1, 1]) {
        for (const [a, b] of doors) steps(m, s, a + 0.03, b - 0.03, !(motor && a === doors[0]![0]));
        if (motor) {
          m.scope("cab ladder", () => ladder(m, s, 2.3, 0.5, 0.4, T, 1.16, 1.34, false));
          m.scope("luggage ladder", () => ladder(m, s, 7.36, 0.46, 0.42, 0.9, 1.3, 1.4, true));
        }
      }
    });
  });
}

/** The motor car's roof; `raised` the pantograph that is up. */
export function roof460(m: MeshBuilder, raised: "rear" | "front"): void {
  const across = (h: number[][]): Ring => [...h.map(([z, y]): [number, number] => [z!, y!]), ...h.map(([z, y]): [number, number] => [-z!, y!]).reverse()];
  m.scope("roof equipment", () => {
    m.scope("walkway", () => {
      const [a, b] = [X(21.95), X(2.75)];
      for (const s of [-1, 1]) {
        block(m, "grating", a, b, 3.905, 3.925, ...side(s, 0.79, 1.08));
        for (const [z0, z1] of [[0.785, 0.805], [1.075, 1.1]] as const) block(m, "roofBox", a, b, 3.89, 3.955, ...side(s, z0, z1));
        for (let i = 0; i < 18; i++) {
          const [p, q] = [a + 0.5 + i * 1.07, a + 0.55 + i * 1.07];
          m.facets("roofBox", [[p, 3.93, s * 0.806], [q, 3.93, s * 0.806], [q, 3.93, s * 1.074], [p, 3.93, s * 0.806], [q, 3.93, s * 1.074], [p, 3.93, s * 1.074]], [0, 1, 0]);
        }
        for (let i = 0; i < 10; i++) block(m, "roofBox", a + 0.4 + i * 2.02, a + 0.44 + i * 2.02, 3.62, 3.9, ...side(s, 1.04, 1.075));
      }
    });
    m.scope("resistor box", () => {
      const [a, b] = HOOD_460;
      const ring = across([[0.73, 3.8], [0.73, 4.28], [0.46, 4.52]]), open = across([[0.68, 3.82], [0.68, 4.25], [0.43, 4.47]]);
      m.sweep("roofBox", "x", ring, X(b), ring, X(a));
      m.sweep("stepWell", "x", open, X(a) - 0.05, open, X(a) + 0.004);
      for (const z of [-0.42, 0, 0.42]) block(m, "roofBox", X(a), X(a) + 0.012, 3.95, 4.24, z - 0.015, z + 0.015);
    });
    m.scope("equipment", () => {
      m.sweep("roofBox", "z", [[X(12.0), 3.9], [X(11.6), 3.9], [X(11.68), 4.5], [X(11.95), 4.5]], -0.66, [[X(12.0), 3.9], [X(11.6), 3.9], [X(11.68), 4.5], [X(11.95), 4.5]], 0.66);
      block(m, "roofPale", X(13.4), X(12.0), 3.88, 4.42, -0.6, 0.6);
      block(m, "roofBox", X(13.44), X(11.99), 4.36, 4.45, -0.64, 0.64);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) block(m, "roofBox", X(13.25) + i * 0.33, X(13.25) + 0.06 + i * 0.33, 3.9, 4.36, ...side(s, 0.59, 0.64));
      const foot = across([[0.5, 3.88], [0.56, 4.1]]), mouth = across([[0.55, 3.98], [0.66, 4.44]]);
      m.sweep("roofBox", "x", mouth, X(15.08), foot, X(13.42));
      block(m, "roofPale", X(17.0), X(15.5), 3.95, 4.24, -0.45, 0.45);
      block(m, "roofPale", X(18.4), X(17.35), 3.95, 4.22, -0.45, 0.45);
    });
    m.scope("roof line", () => { for (const [d0, d1] of [[18.3, 20.0], [11.3, 18.0], [7.1, 8.6]] as const) m.rod("insulator", [X(d1), 4.32, 0.62], [X(d0), 4.32, 0.62], 0.014, 4); });
    m.scope("pantographs", () => {
      for (const [name, d, h, up] of [["pantograph 1", 6.4, -1, raised === "front"], ["pantograph 2", 20.8, 1, raised === "rear"]] as const)
        m.scope(name, () => singleArm(m, { xc: X(d), roofY: 3.92, baseY: 4.22, h, raised: up }));
    });
    // the air-operated drives in each base
    m.scope("pantograph drives", () => { for (const d of [6.4, 20.8]) m.rod("tank", [X(d) - 0.55, 4.2, 0], [X(d) + 0.45, 4.2, 0], 0.085, 8); });
    m.scope("ladder", () => {
      for (const s of [-1, 1]) {
        const P = (d: number, t: number): P3 => [X(d), 3.32 + t * 0.6, s * (1.4 - t * t * 0.36)];
        for (const d of [7.15, 7.6]) for (let i = 0; i < 2; i++) m.rod("roofBox", P(d, i / 2), P(d, (i + 1) / 2), 0.016, 4);
        for (const t of [0.0, 0.5]) m.rod("roofBox", P(7.15, t), P(7.6, t), 0.014, 4);
      }
    });
  });
}
