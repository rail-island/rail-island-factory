// The 30 R tender of the SNCF 141 R 1199 (fr141r.ts), oil-fired: a riveted green
// water tank 8 m long with the rounded oil bunker rising from its front three
// quarters, on two cast bogies. Source coordinates: metres rearward from the
// tender's own front end. See docs/models/france-trains.md.

import type { Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { buffer, coupling, numberPlate, stud } from "./fr141rBody.ts";
import { hoop, line, lying, onSide, pipe, turned } from "./fr241pParts.ts";
import type { Pt, Steam } from "./steamParts.ts";

export const T_END = 9.49;
/** The tank, 1.28 - 3.06 m high; the bunker's arch to 3.95 m, dropping in a round shoulder to the water filler's deck. */
export const TANK = { x0: 0.75, x1: 8.75, foot: 1.28, top: 3.06, half: 1.46, bunker: 0.98, drop: [6.7, 7.75] as const, crown: 3.95 };
const REAR = T_END - 0.7;

/** The bunker's arched section above the tank: `k` its rise, 1 at the full height. */
function arch(k: number): Ring {
  const half: Pt[] = [[1.43, 0], [1.38, 0.24], [1.24, 0.47], [1.0, 0.68], [0.68, 0.82], [0.34, 0.875], [0, 0.89]];
  const right = half.map(([z, y]): Pt => [z, TANK.top - 0.01 + y * k]);
  return [...right, ...right.slice(0, -1).reverse().map(([z, y]): Pt => [-z, y])];
}

export function tenderBody(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    t.box("paint", TANK.x0, TANK.x1, TANK.foot, TANK.top, -TANK.half, TANK.half);
    for (const s of [-1, 1]) {
      // rivets in rows and seams down the side, the beading along the top
      for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) stud(t, "rivet", s, TANK.x0 + 0.3 + i * 0.57, TANK.foot + 0.06 + j * 0.207, TANK.half, 0.014);
      t.sideBox("paint", s, TANK.x0, TANK.x1, TANK.top - 0.05, TANK.top + 0.01, TANK.half - 0.02, TANK.half + 0.012);
      line(t, "lining", onSide(t, s, TANK.half + 0.004), [0, 0, s], [[TANK.x0 + 0.17, TANK.foot + 0.17], [TANK.x1 - 0.14, TANK.foot + 0.17], [TANK.x1 - 0.14, TANK.top - 0.13], [TANK.x0 + 0.17, TANK.top - 0.13]], 0.022, { closed: true });
      numberPlate(t, s, 2.45, 1.95, "30 R 1199", TANK.half);
    }
  });
  m.scope("oil bunker", () => {
    const xs = [0, 0.3, 0.55, 0.75, 0.9, 0.98, 1];
    const at = (u: number): number => TANK.drop[0] + u * (TANK.drop[1] - TANK.drop[0]);
    const rise = (u: number): number => Math.max(0.02, Math.sqrt(1 - u * u));
    hoop(t, "paint", TANK.bunker, arch(1), at(0), arch(1));
    for (let i = 0; i + 1 < xs.length; i++) hoop(t, "paint", at(xs[i]!), arch(rise(xs[i]!)), at(xs[i + 1]!), arch(rise(xs[i + 1]!)));
    // its black front, and the joints' strips
    const band = (x: number) => {
      const r = arch(1.009);
      for (let i = 0; i + 1 < r.length; i++) {
        const [p, q] = [r[i]!, r[i + 1]!];
        m.facets("rivet", [[t.X(x), p[1], p[0]], [t.X(x), q[1], q[0]], [t.X(x + 0.03), q[1], q[0]], [t.X(x), p[1], p[0]], [t.X(x + 0.03), q[1], q[0]], [t.X(x + 0.03), p[1], p[0]]], [0, p[1] + q[1] - 2 * TANK.top, p[0] + q[0]]);
      }
    };
    m.slab("black", arch(0.988).map(([z, y]): Vec3 => [t.X(TANK.bunker), y + 0.004, z * 0.997]), [-0.02, 0, 0]);
    for (const x of [2.6, 4.3, 6.0]) band(x);
    // the fillers, the gauge and the lifting eyes
    turned(t, "black", 2.4, 0, [[0.3, 3.9], [0.3, 4.0], [0.26, 4.03]], 12);
    turned(t, "black", 4.6, 0, [[0.2, 3.9], [0.2, 4.01], [0.1, 4.03]], 10);
    for (const x of [1.5, 5.8]) for (const s of [-1, 1]) pipe(t, "black", [[x, 3.86, s * 0.6], [x + 0.05, 3.98, s * 0.6], [x + 0.15, 3.98, s * 0.6], [x + 0.2, 3.86, s * 0.6]], 0.018, 5);
  });
  m.scope("rear deck", () => {
    // the water filler's hatch and the rails round it
    turned(t, "paint", 8.2, 0, [[0.34, 3.02], [0.34, 3.16], [0.28, 3.19]], 12);
    t.box("tread", 7.85, 8.65, 3.04, 3.075, -1.35, 1.35);
    for (const s of [-1, 1]) {
      pipe(t, "black", [[8.62, 3.05, s * 1.25], [8.62, 3.3, s * 1.25], [8.1, 3.3, s * 1.25], [8.05, 3.05, s * 1.25]], 0.016, 5);
      // the tall grab rail round the rear corner
      pipe(t, "black", [[TANK.x1 - 0.02, 2.98, s * 1.38], [TANK.x1 + 0.07, 2.92, s * 1.4], [TANK.x1 + 0.07, 1.45, s * 1.4], [TANK.x1 - 0.02, 1.38, s * 1.38]], 0.018, 5);
    }
  });
  m.scope("tank front", () => {
    // the lockers beside the firehole and the shovelling plate's floor, the hand brake's yellow wheel
    t.box("black", 0.42, TANK.x0 + 0.01, 1.3, 1.86, -1.3, 1.3);
    t.box("paint", 0.6, TANK.x0 + 0.01, 1.86, 2.9, 0.62, 1.4);
    t.box("paint", 0.6, TANK.x0 + 0.01, 1.86, 2.9, -1.4, -0.62);
    m.tube("yellow", "x", 0.95, 3.06, 0.2, 0.165, t.X(0.56), t.X(0.52), 16);
    for (let k = 0; k < 5; k++) m.rod("yellow", [t.X(0.54), 3.06, 0.95], [t.X(0.54), 3.06 + 0.18 * Math.sin((k * Math.PI * 2) / 5), 0.95 + 0.18 * Math.cos((k * Math.PI * 2) / 5)], 0.012, 4, false);
    lying(t, "black", 0.95, 3.06, [[0.035, 0.5], [0.035, 0.78]], 6);
    for (const s of [-1, 1]) {
      pipe(t, "black", [[TANK.x0 + 0.06, 3.0, s * 1.4], [0.6, 3.2, s * 1.44], [0.48, 3.12, s * 1.45], [0.48, 1.4, s * 1.45], [0.56, 1.32, s * 1.44]], 0.022, 6);
      // the stirrup steps
      for (const x of [0.38, 0.72]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.42, 1.24, 1.32, 1.42);
      for (const y of [0.45, 0.7, 0.95]) t.sideBox("tread", s, 0.38, 0.72, y, y + 0.03, 1.16, 1.42);
    }
  });
  m.scope("underframe", () => {
    for (const s of [-1, 1]) {
      // the sole bar, a channel with its brackets, and the box between the bogies
      t.sideBox("frame", s, 0.35, REAR - 0.02, 1.02, TANK.foot + 0.005, 1.28, 1.38);
      for (const y of [1.0, 1.24]) t.sideBox("black", s, 0.37, REAR - 0.03, y, y + 0.03, 1.3, 1.44);
      for (let k = 0; k < 8; k++) t.sideBox("black", s, 0.9 + k * 1.05, 0.96 + k * 1.05, 1.03, 1.24, 1.37, 1.43);
      t.sideBox("fitting", s, 4.35, 5.4, 0.28, 1.0, 0.85, 1.36);
      line(t, "bolt", onSide(t, s, 1.364), [0, 0, s], [[4.87, 0.32], [4.87, 0.96]], 0.012);
      pipe(t, "steel", [[4.8, 0.55, s * 1.36], [4.8, 0.55, s * 1.4], [4.8, 0.72, s * 1.4], [4.8, 0.72, s * 1.36]], 0.012, 4);
      // the rear steps
      for (const x of [8.35, 8.62]) t.sideBox("black", s, x - 0.02, x + 0.02, 0.45, 1.02, 1.32, 1.42);
      for (const y of [0.48, 0.75]) t.sideBox("tread", s, 8.35, 8.62, y, y + 0.03, 1.18, 1.42);
    }
    t.box("frame", 0.5, REAR - 0.02, 0.92, 1.1, -0.45, 0.45);
  });
  m.scope("rear", () => {
    t.box("beam", REAR - 0.12, REAR, 0.86, 1.26, -1.43, 1.43);
    for (const z of [-0.875, 0.875]) buffer(t, -1, REAR, T_END, z, "black");
    coupling(t, -1, REAR);
    for (const z of [-0.28, 0.28]) pipe(t, "black", [[REAR - 0.02, 1.2, z], [REAR + 0.1, 1.24, z], [REAR + 0.18, 1.12, z], [REAR + 0.18, 0.7, z], [REAR + 0.12, 0.52, z]], 0.035, 6);
    // the ladder and three lamps
    const X = TANK.x1 + 0.09;
    for (const z of [0.4, 0.75]) m.rod("black", [t.X(X), 1.32, z], [t.X(X), 3.2, z], 0.018, 5);
    for (let k = 0; k < 6; k++) m.rod("black", [t.X(X), 1.5 + k * 0.29, 0.4], [t.X(X), 1.5 + k * 0.29, 0.75], 0.014, 5);
    for (const z of [0.44, 0.71]) m.rod("black", [t.X(TANK.x1 - 0.01), 2.6, z], [t.X(X), 2.6, z], 0.014, 4);
    for (let i = 0; i < 9; i++) for (const y of [1.36, 2.2, 2.98]) {
      const z = -1.32 + i * 0.33;
      m.facets("rivet", [[t.X(TANK.x1) - 0.001, y - 0.014, z - 0.014], [t.X(TANK.x1) - 0.001, y - 0.014, z + 0.014], [t.X(TANK.x1) - 0.012, y + 0.014, z]], [-1, 0.2, 0]);
    }
  });
  m.scope("front end", () => {
    // the drawbar's pocket and the short buffers against the engine
    t.box("frame", 0.36, 0.5, 0.82, 1.27, -1.2, 1.2);
    t.box("steel", 0, 0.4, 1.01, 1.11, -0.08, 0.08);
    for (const z of [-0.6, 0.6]) t.cylX("black", 0.03, 0.38, z, 1.06, 0.12, 8);
  });
}

/** The tender's lamps: x, foot, z. */
export const T_LAMPS: Array<[number, number, number]> = [[TANK.x1 + 0.01, 1.36, 1.05], [TANK.x1 + 0.01, 1.36, -1.05], [TANK.x1 + 0.01, 2.62, 0]];
