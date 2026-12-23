// The running gear's own parts of the SNCF 141 R (fr141r.ts), drawn on the turning
// units of the steam kit: the cast cylinder block in its green casing, the guides
// and valve motion's castings, the rods, the pony truck, the cast trailing truck and
// the tender's bogies. See docs/models/france-trains.md.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { hoop, lying, sheet } from "./fr241pParts.ts";
import { bar, type RodName, type SteamEngine } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

/** The axles: the pony truck's, the coupled ones 1.78 m apart, the trailing truck's (the cameras' fit over six photographs). */
export const LEAD = 2.13;
export const COUPLED = [4.83, 6.61, 8.39, 10.17];
export const TRAIL = 13.05;

/** The cylinder, 597 x 711 mm: its covers' axis at 0.87 m, the valve's at 1.52 m, from 2.55 to 3.95 m. */
export const CYL = { x0: 2.55, x1: 3.95, y: 0.87, r: 0.36 };
export const CYL_Z = 1.15;
const VALVE = 1.52;
const CASING = [2.82, 3.93] as const;

/** Two cylinders on the third coupled axle; the link hangs over the second driver from under the board. */
export const ENGINE: SteamEngine = {
  coupled: [1, 2, 3, 4], main: 3, cylinder: CYL, crank: 0.3555, phase: 1.25, valveGear: true, gap: 0.42,
  trunnion: { x: 6.55, y: 1.5, foot: 0.55 }, valve: { x: 4.42, y: VALVE },
};

/** The bulging casing's section over valve and cylinder, tucked in under it. */
const CASING_HALF: Pt[] = [[0.7, 1.86], [1.2, 1.86], [1.4, 1.79], [1.525, 1.47], [1.53, 0.98], [1.45, 0.66], [1.24, 0.47], [0.95, 0.46], [0.7, 0.55]];

/** The cylinder block with its covers, cans and casing, the guides and the brackets of the motion. */
export function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number): number => c.x1 + CYL.x0 - x;
  const sec = (k: number): Ring => CASING_HALF.map(([z, y]): [number, number] => [s * (z * k + 1.1 * (1 - k)), y * k + 1.16 * (1 - k)]);
  m.sweep("paint", "x", sec(1), X(CASING[1]), sec(1), X(CASING[0]));
  m.sweep("black", "x", sec(0.97), X(CASING[0] + 0.02), sec(0.95), X(CASING[0] - 0.05));
  // the red lines at both ends of the casing
  for (const x of [CASING[0] + 0.04, CASING[1] - 0.065]) for (let i = 1; i + 2 < CASING_HALF.length; i++) {
    const [p, q] = [CASING_HALF[i]!, CASING_HALF[i + 1]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [oz, oy] = [(-(q[1] - p[1])) / l, (q[0] - p[0]) / l];
    const P = (z: number, y: number, dx: number): Vec3 => [X(x + dx), y + oy * 0.004, s * (z + oz * 0.004)];
    m.facets("lining", [P(p[0], p[1], 0), P(q[0], q[1], 0), P(q[0], q[1], 0.022), P(p[0], p[1], 0), P(q[0], q[1], 0.022), P(p[0], p[1], 0.022)], [0, oy, s * oz]);
  }
  const plate = (mt: string, x0: number, x1: number, y0: number, y1: number, z: number, d: number) => m.slab(mt, [[X(x0), y0, s * z], [X(x1), y0, s * z], [X(x1), y1, s * z], [X(x0), y1, s * z]], [0, 0, -s * d]);
  // the inspection door's two bars
  for (const x of [3.3, 3.44]) plate("rivet", x - 0.01, x + 0.01, 1.08, 1.36, 1.545, 0.02);
  plate("rivet", 3.27, 3.47, 1.36, 1.39, 1.548, 0.02);
  // the domed front covers of cylinder and valve, their bolted rims; the covers behind
  const drum = (mt: string, y: number, z: number, rows: readonly Pt[], n: number) => {
    for (let i = 0; i + 1 < rows.length; i++) m.sweep(mt, "x", ngon(n, rows[i]![0], Math.PI / n, s * z, y), X(rows[i]![1]), ngon(n, rows[i + 1]![0], Math.PI / n, s * z, y), X(rows[i + 1]![1]), i + 2 === rows.length);
  };
  drum("smokebox", CYL.y, 1.15, [[0.37, 2.8], [0.37, 2.56], [0.33, 2.51], [0.12, 2.47]], 16);
  drum("smokebox", VALVE, 1.17, [[0.27, 2.8], [0.27, 2.54], [0.2, 2.49]], 14);
  m.rod("steel", [X(2.5), CYL.y - 0.17, s * 1.32], [X(2.38), CYL.y - 0.17, s * 1.32], 0.045, 5);
  drum("black", CYL.y, 1.15, [[0.34, 3.92], [0.12, 4.1]], 10);
  drum("black", VALVE, 1.17, [[0.23, 3.92], [0.08, 4.1]], 8);
  // the two relief valve cans on top, joined by a bow, and their drain pipes
  for (const x of [3.05, 3.68]) {
    const can: Pt[] = [[0.07, 1.85], [0.115, 1.9], [0.115, 2.08], [0.05, 2.17]];
    for (let i = 0; i + 1 < can.length; i++) m.loft("can", ngon(8, can[i]![0], 0, X(x), s * 1.2), can[i]![1], ngon(8, can[i + 1]![0], 0, X(x), s * 1.2), can[i + 1]![1], i + 2 === can.length);
    m.rod("can", [X(x), 1.98, s * 1.3], [X(x + 0.16), 1.85, s * 1.36], 0.03, 4, false);
  }
  m.rod("can", [X(3.05), 2.17, s * 1.2], [X(3.68), 2.17, s * 1.2], 0.05, 6);
  // drain cocks
  for (const x of [2.7, 3.85]) m.rod("fitting", [X(x), 0.5, s * 1.1], [X(x), 0.34, s * 1.1], 0.034, 4);
  m.rod("fitting", [X(2.6), 0.36, s * 1.1], [X(3.95), 0.36, s * 1.1], 0.016, 3);

  // the guide: a deep ledged beam over the crosshead, carried by the cylinder and a yoke behind
  m.sweep("steel", "z", [[X(3.96), CYL.y + 0.13], [X(5.75), CYL.y + 0.13], [X(5.75), CYL.y + 0.24], [X(3.96), CYL.y + 0.24]], Math.min(s * 1.06, s * 1.24), [[X(3.96), CYL.y + 0.13], [X(5.75), CYL.y + 0.13], [X(5.75), CYL.y + 0.24], [X(3.96), CYL.y + 0.24]], Math.max(s * 1.06, s * 1.24));
  plate("rod", 3.98, 5.72, CYL.y + 0.17, CYL.y + 0.2, 1.255, 0.02);
  plate("black", 5.72, 5.9, CYL.y + 0.05, 1.98, 1.235, 0.09);
  plate("black", 5.72, 5.9, 1.55, 1.98, 1.16, 0.6);
  // the link's bracket: a long casting from the yoke back past the link, the reversing shaft's arm above it
  plate("black", 5.88, 7.25, 1.66, 1.82, 1.055, 0.07);
  plate("black", 6.45, 6.65, 1.42, 1.9, 1.075, 0.06);
  m.sweep("black", "z", [[X(5.95), 1.86], [X(6.45), 1.96], [X(6.45), 2.05], [X(5.95), 1.97]], Math.min(s * 1.12, s * 1.17), [[X(5.95), 1.86], [X(6.45), 1.96], [X(6.45), 2.05], [X(5.95), 1.97]], Math.max(s * 1.12, s * 1.17));
  m.rod("fitting", [X(5.98), 1.92, s * 0.6], [X(5.98), 1.92, s * 1.22], 0.06, 6);
  m.rod("fitting", [X(5.98), 1.92, s * 1.19], [X(5.98), 1.62, s * 1.19], 0.026, 4, false);
  // the spindle's guide behind the valve
  plate("steel", 4.12, 4.95, VALVE + 0.075, VALVE + 0.13, 1.24, 0.14);
  plate("steel", 4.12, 4.95, VALVE - 0.13, VALVE - 0.075, 1.12, 0.05);
  plate("black", 4.9, 5.75, VALVE + 0.02, VALVE + 0.14, 1.15, 0.08);
  // the brakes: a hanger and block ahead of every driver, the rods between them low down, sand pipes
  for (const x of COUPLED) {
    const h = x - 0.93;
    plate("fitting", h - 0.045, h + 0.045, 0.28, 1.2, 0.86, 0.1);
  }
  m.rod("frame", [X(COUPLED[0]! - 0.93), 0.34, s * 0.62], [X(COUPLED[3]! + 0.95), 0.34, s * 0.62], 0.03, 3, false);
}

/** A block end on a rod about p: the brasses' housing with its key bolts. */
function housing(m: MeshBuilder, s: number, p: readonly [number, number], w: number, h: number, z0: number, z1: number): void {
  const [a, b] = s > 0 ? [z0, z1] : [-z1, -z0];
  const o: Ring = [[p[0] - w, p[1] - h * 0.5], [p[0] - w * 0.5, p[1] - h], [p[0] + w * 0.5, p[1] - h], [p[0] + w, p[1] - h * 0.5], [p[0] + w, p[1] + h * 0.5], [p[0] + w * 0.5, p[1] + h], [p[0] - w * 0.5, p[1] + h], [p[0] - w, p[1] + h * 0.5]];
  m.sweep("rod", "z", o, a, o, b, false);
  const face = (mt: string, ring: Ring, z: number) => m.facets(mt, ring.slice(1, -1).flatMap((q, i): Vec3[] => [[ring[0]![0], ring[0]![1], s * z], [q[0], q[1], s * z], [ring[i + 2]![0], ring[i + 2]![1], s * z]]), [0, 0, s]);
  face("rod", o, z1);
  face("steel", ngon(6, Math.min(w, h) * 0.6, 0, p[0], p[1]), z1 + 0.003);
}

/** The motion's pieces: fluted rods with housed ends, a slotted link, a crosshead hung under its guide. */
export function rods(m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const pt = (i: number): Pt => [at[i]![0], at[i]![1]];
  /** The darker flute along a rod's outer face. */
  const flute = (a: Pt, b: Pt, wa: number, wb: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [u, v]: [Pt, Pt] = [[(b[0] - a[0]) / l, (b[1] - a[1]) / l], [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]];
    const P = (k: number, h: number): Vec3 => [a[0] + u[0] * k + v[0] * h, a[1] + u[1] * k + v[1] * h, s * (z1 + 0.002)];
    m.facets("flute", [P(0.2, -wa), P(l - 0.2, -wb), P(l - 0.2, wb), P(0.2, -wa), P(l - 0.2, wb), P(0.2, wa)], [0, 0, s]);
  };
  if (name === "coupling-rod") {
    for (let i = 0; i + 1 < at.length; i++) {
      bar(m, "rod", s, pt(i), pt(i + 1), 0.06, 0.06, z0, z1, false, true);
      flute(pt(i), pt(i + 1), 0.03, 0.03);
    }
    at.forEach((p, i) => housing(m, s, p, i === 2 ? 0.13 : 0.1, i === 2 ? 0.13 : 0.12, z0 - 0.004, z1 + 0.004));
  } else if (name === "main-rod") {
    bar(m, "rod", s, pt(0), pt(1), 0.065, 0.1, z0, z1, false, true);
    flute(pt(0), pt(1), 0.035, 0.06);
    housing(m, s, at[0]!, 0.1, 0.1, z0 - 0.004, z1 + 0.004);
    housing(m, s, at[1]!, 0.16, 0.15, z0 - 0.004, z1 + 0.004);
  } else if (name === "crosshead") {
    // the shoe between the guide's ledges, bolted cheeks hanging from it to the pin
    const p = pt(0);
    const slab = (mt: string, o: readonly Pt[], z: number, d: number) => m.slab(mt, o.map(([x, y]): Vec3 => [p[0] + x, p[1] + y, s * z]), [0, 0, -s * d]);
    slab("steel", [[-0.22, 0.02], [0.22, 0.02], [0.26, 0.12], [0.26, 0.3], [-0.26, 0.3], [-0.26, 0.12]], 1.285, 0.028);
    slab("steel", [[-0.12, -0.13], [0.12, -0.13], [0.22, 0.02], [0.22, 0.115], [-0.22, 0.115], [-0.22, 0.02]], z1 + 0.05, z1 + 0.05 - 1.03);
    for (const x of [-0.15, 0.15]) m.rod("rod", [p[0] + x, p[1] + 0.25, s * 1.28], [p[0] + x, p[1] + 0.25, s * 1.305], 0.03, 4);
    m.rod("rod", [p[0], p[1], s * (z1 + 0.04)], [p[0], p[1], s * (z1 + 0.075)], 0.055, 6);
  } else if (name === "expansion-link") {
    // two curved cheeks either side of the slot, joined at the ends
    const [T, F] = [pt(0), pt(1)];
    const h = T[1] - F[1];
    for (const e of [-1, 1]) for (const [k0, k1] of [[-0.62, 0], [0, 0.62]] as Pt[]) {
      const q = (k: number): Pt => [T[0] + e * 0.048 + 0.03 * (k * k * 2.6 - 0.5), T[1] - k * h];
      bar(m, "steel", s, q(k0), q(k1), 0.024, 0.024, z0, z1, false);
    }
    bar(m, "steel", s, [T[0] + 0.015, T[1] - 0.62 * h], F, 0.045, 0.035, z0, z1, true, true);
    m.rod("steel", [T[0], T[1], s * z0], [T[0], T[1], s * (z1 + 0.01)], 0.05, 6);
  } else if (name === "eccentric-rod") {
    bar(m, "rod", s, pt(0), pt(1), 0.035, 0.035, z0, z1, false, true);
    for (const p of at) housing(m, s, p, 0.055, 0.055, z0 - 0.004, z1 + 0.004);
  } else {
    bar(m, "rod", s, pt(0), pt(1), 0.035, 0.03, z0, z1, true, true);
  }
}

// --- the trucks ---

/** The pony truck: its frame inside the wheels, the guard irons and rail ahead. */
function pony(t: Steam): void {
  const m = t.m;
  for (const s of [-1, 1]) {
    t.sideBox("frame", s, 1.3, 3.0, 0.38, 0.62, 0.5, 0.62);
    // the guard iron, cranked down ahead of the wheel to just over the rail
    m.slab("black", ([[1.2, 0.12], [1.34, 0.12], [1.42, 0.62], [1.42, 0.78], [1.24, 0.78]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * 0.64]), [0, 0, -s * 0.06]);
    // the wheels' broad caps
    lyingZ(t, "wheel", s, LEAD, 0.45, [[0.2, 0.8], [0.15, 0.88]], 10);
  }
  t.box("frame", 1.26, 1.4, 0.4, 0.56, -0.76, 0.76);
  t.box("frame", 2.7, 3.0, 0.4, 0.6, -0.5, 0.5);
}

/** A turned shape about an axle: (radius, |z|) rows from the wheel's face outward on side s, closed outside. */
function lyingZ(t: Steam, mt: string, s: number, x: number, y: number, rows: readonly Pt[], n: number): void {
  for (let i = 0; i + 1 < rows.length; i++) {
    const [a, b] = [ngon(n, rows[i]![0], Math.PI / n, t.X(x), y), ngon(n, rows[i + 1]![0], Math.PI / n, t.X(x), y)];
    const [za, zb] = [s * rows[i]![1], s * rows[i + 1]![1]];
    if (s > 0) t.m.sweep(mt, "z", a, za, b, zb, i + 2 === rows.length);
    else t.m.sweep(mt, "z", b, zb, a, za, i + 2 === rows.length);
  }
}

/**
 * The cast trailing truck: a deep frame outside the wheels, arched over the roller
 * axle box, reaching forward low down to its pivot behind the last driver and back
 * to the brake cylinder (photo-141-r-1199-...-b.jpg).
 */
function trailing(t: Steam): void {
  const m = t.m;
  const y = 0.545;
  const pieces: Pt[][] = [
    // the arm forward to the pivot
    [[11.72, 0.36], [12.5, 0.27], [12.5, 0.74], [12.3, 0.7], [11.72, 0.56]],
    // the arch: foot, crown, foot
    [[12.5, 0.27], [12.78, 0.27], [12.78, 1.0], [12.62, 0.99], [12.5, 0.9]],
    [[12.78, 0.8], [13.32, 0.8], [13.28, 1.02], [12.86, 1.04], [12.78, 1.02]],
    [[13.32, 0.27], [13.55, 0.27], [13.55, 0.8], [13.42, 0.93], [13.32, 1.0]],
    [[12.78, 0.24], [13.32, 0.24], [13.32, 0.34], [12.78, 0.34]],
    // the tail
    [[13.55, 0.27], [13.98, 0.36], [13.98, 0.62], [13.55, 0.66]],
  ];
  for (const s of [-1, 1]) {
    const P = (z: number) => ([px, py]: Pt): Vec3 => [t.X(px), py, s * z];
    for (const p of pieces) m.slab("cast", p.map(P(1.12)), [0, 0, -s * 0.14]);
    // the rolled lips along the crown and the foot
    m.slab("castEdge", ([[12.62, 0.99], [12.86, 1.06], [13.28, 1.045], [13.42, 0.95]] as Pt[]).map(P(1.16)), [0, 0, -s * 0.2]);
    for (const [xa, ya, xb, yb] of [[11.72, 0.56, 12.3, 0.7], [11.72, 0.36, 12.5, 0.27], [12.5, 0.27, 13.55, 0.27]] as const) m.rod("castEdge", [t.X(xa), ya, s * 1.12], [t.X(xb), yb, s * 1.12], 0.025, 4, false);
    // lightening holes
    for (const [px, py, r] of [[12.25, 0.47, 0.055], [13.66, 0.46, 0.06], [12.63, 0.5, 0.05]] as const) sheet(t, "inside", P(1.123), ngon(6, r, 0, px, py) as Pt[], [0, 0, s]);
    // the roller axle box with its big round cover
    t.sideBox("black", s, TRAIL - 0.24, TRAIL + 0.24, 0.34, 0.78, 1.0, 1.15);
    lyingZ(t, "black", s, TRAIL, y, [[0.17, 1.1], [0.17, 1.2], [0.14, 1.23]], 10);
    lyingZ(t, "fitting", s, TRAIL, y, [[0.07, 1.22], [0.06, 1.24]], 6);
    // the maker's plate, the pivot's knuckle and the brake rigging behind the driver
    sheet(t, "gilt", P(1.163), [[12.98, 0.99], [13.14, 0.99], [13.14, 1.03], [12.98, 1.03]], [0, 0, s]);
    t.sideBox("black", s, 11.58, 11.86, 0.34, 0.68, 0.7, 1.1);
    m.rod("fitting", [t.X(11.72), 0.51, s * 1.0], [t.X(11.72), 0.51, s * 1.16], 0.06, 6);
    t.sideBox("fitting", s, 11.2, 11.3, 0.25, 0.95, 0.82, 0.92);
    // the brake cylinder on the tail
    t.sideBox("black", s, 13.62, 13.92, 0.62, 0.84, 0.95, 1.2);
    lying(t, "black", s * 1.05, 0.56, [[0.13, 13.7], [0.13, 13.96]], 8);
  }
  t.box("cast", 11.6, 11.85, 0.4, 0.62, -0.7, 0.7);
  t.box("cast", 13.72, 13.95, 0.4, 0.58, -1.0, 1.0);
}

export function engineTruck(t: Steam, b: { x0: number }): void {
  if (b.x0 < 5) pony(t);
  else trailing(t);
}

/** The tender's axles: two bogies of 1.82 m, 4.3 m apart. */
export const T_AXLES = [1.8, 3.62, 6.15, 7.97];

/** A tender bogie: the cast side frame arched over its spring window, the roller boxes hung outside each wing. */
export function tenderTruck(t: Steam, b: { x0: number; x1: number }): void {
  const m = t.m;
  const [a0, a1] = [T_AXLES.find((x) => x > b.x0)!, T_AXLES.find((x) => x > b.x0 + 1.9)!];
  const xc = (a0 + a1) / 2;
  const y = 0.53;
  for (const s of [-1, 1]) {
    const P = ([u, v]: Pt): Vec3 => [t.X(xc + u), v, s * 1.08];
    for (const e of [-1, 1]) {
      const pieces: Pt[][] = [
        [[0, 0.84], [0.42, 0.84], [0.5, 0.95], [0, 0.98]],
        [[0.42, 0.84], [0.3, 0.7], [0.72, 0.62], [1.12, 0.62], [1.1, 0.72], [0.82, 0.8], [0.5, 0.95]],
        [[0.3, 0.7], [0.3, 0.46], [0.72, 0.44], [0.72, 0.62]],
        [[0, 0.24], [0.26, 0.24], [0.72, 0.44], [0.3, 0.46], [0.3, 0.38], [0, 0.38]],
        [[0.72, 0.44], [1.12, 0.46], [1.12, 0.62], [0.72, 0.62]],
      ];
      for (const p of pieces) m.slab("cast", p.map(([u, v]) => P([e * u, v])), [0, 0, -s * 0.12]);
      const x = e < 0 ? a0 : a1;
      // the roller axle box and its round cover
      t.sideBox("fitting", s, x - 0.13, x + 0.13, 0.36, 0.72, 1.0, 1.12);
      lyingZ(t, "fitting", s, x, y, [[0.12, 1.12], [0.12, 1.17], [0.08, 1.19]], 8);
      // the brake shoe
      t.sideBox("frame", s, x - e * 0.62 - 0.05, x - e * 0.62 + 0.05, 0.3, 0.8, 0.72, 0.82);
    }
    // the springs in the window, the bolster over them, the brake rod
    for (const u of [-0.18, 0, 0.18]) t.cylY("steel", xc + u, s * 1.03, 0.38, 0.7, 0.07, 6, false);
    t.sideBox("fitting", s, xc - 0.3, xc + 0.3, 0.7, 0.84, 0.9, 1.05);
    m.rod("steel", [t.X(xc - 0.7), 0.33, s * 1.12], [t.X(xc + 0.35), 0.33, s * 1.12], 0.025, 4);
  }
  t.box("frame", xc - 0.2, xc + 0.2, 0.42, 0.78, -0.95, 0.95);
}

/** The ash pan under the grate, and the floor closing the frames between the wheels. */
export function ashPan(t: Steam): void {
  const sec: Ring = [[-0.62, 1.3], [0.62, 1.3], [0.48, 0.72], [-0.48, 0.72]];
  hoop(t, "frame", 11.5, sec, 13.9, sec, true);
  // the kit's plate frame is open below
  t.box("frame", 2.71, 11.39, 0.46, 0.5, -0.597, 0.597);
}
