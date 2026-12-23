// The four-axle tender of the BBO 214 (12.10), 6.45 m over its buffers: the riveted tank whose
// lower edges are rolled in and whose top drops to the front through a sloping piece, the narrower
// coal bunker with its door behind, ladders and long rails, and the outside axle boxes under
// inverted triangular leaf springs.
//
// Measured with cameras fitted to four photographs at once (assets/bbo-214/SOURCES.md): the tank
// 5.8 m long, 2.85 m high behind and 2.45 m in front, the slope from 2.03 to 2.46 m; the bunker
// 3.62 m long, 2.5 m wide, 3.85 m high; the axles about 1.39 m apart.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { pipe, sidePlate, tyreBack } from "./deSteam01Parts.ts";
import { PALETTE, drawGear, innerDrawGear, rivets } from "./atBbo214Parts.ts";

const END = 6.45;
const AXLES = [0.8, 2.19, 3.58, 4.97];
const TANK = [0.08, 5.8] as const;
/** The sloping piece of the tank's top, the heights before and behind it. */
const SLOPE = [2.03, 2.46] as const;
const LOW = 2.45, HIGH = 2.85;
const HALF = 1.51, FOOT = 1.25;
const BUNK = [0.1, 3.62] as const;
const B_HALF = 1.26, B_TOP = 3.85;

/** The tank's rolled lower edge, foot to side. */
const ROLL: Pt[] = [[1.25, FOOT], [1.37, FOOT + 0.02], [1.46, FOOT + 0.08], [HALF, FOOT + 0.19]];
const tankHalf = (top: number): Pt[] => [...ROLL, [HALF, top]];

function tank(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    const [lo, hi] = [mirrored(tankHalf(LOW)), mirrored(tankHalf(HIGH))];
    m.sweep("paint", "x", lo, t.X(SLOPE[0]), lo, t.X(TANK[0]), false);
    m.sweep("paint", "x", hi, t.X(SLOPE[1]), lo, t.X(SLOPE[0]), false);
    m.sweep("paint", "x", hi, t.X(TANK[1]), hi, t.X(SLOPE[1]), false);
    for (const [x, sec, e] of [[TANK[0], lo, 1], [TANK[1], hi, -1]] as const) {
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < sec.length; k++) for (const p of [sec[0]!, sec[k]!, sec[k + 1]!]) pts.push([t.X(x), p[1], p[0]]);
      m.facets("paint", pts, [e, 0, 0]);
    }
  });
  m.scope("tank edges", () => {
    for (const s of [-1, 1]) {
      // the angle along the top, following the slope; the flange where the side turns under
      const z0 = HALF - 0.03, z1 = HALF + 0.006;
      const top: Pt[] = [[TANK[0], LOW], [SLOPE[0], LOW], [SLOPE[1], HIGH], [TANK[1] + 0.006, HIGH]];
      for (let i = 0; i < 3; i++) { const [a, b] = [top[i]!, top[i + 1]!]; sidePlate(t, "edge", s, [[a[0], a[1] - 0.03], [b[0], b[1] - 0.03], [b[0], b[1] + 0.012], [a[0], a[1] + 0.012]], z0, z1); }
      t.sideBox("edge", s, TANK[0], TANK[1], FOOT + 0.185, FOOT + 0.205, HALF - 0.02, HALF + 0.007);
      const n: Vec3 = [0, 0, s], z = s * HALF;
      rivets(t, [TANK[0] + 0.05, FOOT + 0.24, z], [TANK[1] - 0.05, FOOT + 0.24, z], n, 0.12);
      rivets(t, [TANK[0] + 0.05, LOW - 0.06, z], [SLOPE[0], LOW - 0.06, z], n, 0.12);
      rivets(t, [SLOPE[0] + 0.03, LOW - 0.02, z], [SLOPE[1], HIGH - 0.07, z], n, 0.12);
      rivets(t, [SLOPE[1] + 0.1, HIGH - 0.07, z], [TANK[1] - 0.05, HIGH - 0.07, z], n, 0.12);
      // the upright joints: the double one at the slope's foot, single ones behind
      for (const [x, y] of [[TANK[0] + 0.05, LOW], [1.05, LOW], [SLOPE[0] - 0.04, LOW], [SLOPE[0] + 0.04, LOW], [2.95, HIGH], [3.65, HIGH], [4.4, HIGH], [TANK[1] - 0.05, HIGH]] as const) rivets(t, [x, FOOT + 0.32, z], [x, y - 0.14, z], n, 0.12);
      rivets(t, [3.75, 2.42, z], [TANK[1] - 0.15, 2.42, z], n, 0.12);
    }
  });
}

function rear(t: Steam): void {
  const m = t.m;
  const x = TANK[1];
  m.scope("rear wall", () => {
    const n: Vec3 = [-1, 0, 0];
    // the rivets round the wall and down its two joints
    for (const s of [-1, 1]) {
      rivets(t, [x, FOOT + 0.24, s * (HALF - 0.05)], [x, HIGH - 0.06, s * (HALF - 0.05)], n, 0.12);
      rivets(t, [x, FOOT + 0.06, s * 1.3], [x, FOOT + 0.16, s * (HALF - 0.08)], n, 0.12);
      rivets(t, [x, FOOT + 0.05, s * 0.55], [x, HIGH - 0.1, s * 0.55], n, 0.12);
      rivets(t, [x, 2.36, s * 0.65], [x, 2.36, s * 1.38], n, 0.12);
    }
    rivets(t, [x, HIGH - 0.05, -1.4], [x, HIGH - 0.05, 1.4], n, 0.12);
    rivets(t, [x, FOOT + 0.05, -1.22], [x, FOOT + 0.05, 1.22], n, 0.12);
    // the long handrail on its two brackets
    pipe(t, "rail", [[x + 0.1, 2.06, -1.05], [x + 0.1, 2.06, 1.05]], 0.02, 6);
    for (const s of [-1, 1]) {
      pipe(t, "rail", [[x + 0.1, 2.06, s * 1.05], [x + 0.1, 1.98, s * 1.08], [x - 0.01, 1.98, s * 1.08]], 0.02, 6);
      t.box("black", x - 0.005, x + 0.05, 1.9, 2.02, s * 1.04 - 0.05, s * 1.04 + 0.05);
      // the lamp irons at the foot, steps and grips up both edges
      t.box("black", x - 0.005, x + 0.16, 1.5, 1.53, s * 0.88 - 0.2, s * 0.88 + 0.16);
      sidePlate(t, "black", s, [[x, 1.5], [x + 0.14, 1.5], [x, 1.33]], 0.86, 0.88);
      for (const [y, c] of [[2.56, 1.22], [1.64, 1.24]] as const) pipe(t, "edge", [[x, y, s * (c - 0.11)], [x + 0.06, y, s * (c - 0.11)], [x + 0.06, y, s * (c + 0.11)], [x, y, s * (c + 0.11)]], 0.013, 4);
    }
    t.box("seam", x - 0.005, x + 0.012, 1.36, 1.42, -0.32, 0.32);
    pipe(t, "edge", [[x, 2.73, 0.2], [x + 0.05, 2.73, 0.2], [x + 0.05, 2.73, 0.38], [x, 2.73, 0.38]], 0.013, 4);
  });
  m.scope("water hatches", () => {
    // the long filling hatch across the tank's top and the vent block beside it
    for (const s of [-1, 1]) {
      t.sideBox("paint", s, 4.05, 5.35, HIGH - 0.01, HIGH + 0.07, 0.62, 1.2);
      t.sideBox("seam", s, 4.02, 5.38, HIGH + 0.07, HIGH + 0.095, 0.59, 1.23);
      for (const x0 of [4.3, 5.02]) t.sideBox("edge", s, x0, x0 + 0.05, HIGH + 0.095, HIGH + 0.115, 0.6, 1.22);
    }
    t.box("black", 5.42, 5.7, HIGH - 0.01, HIGH + 0.06, -0.62, -0.3);
    t.box("black", 5.47, 5.65, HIGH + 0.06, HIGH + 0.2, -0.56, -0.36);
  });
}

function bunker(t: Steam): void {
  const m = t.m;
  const [x0, x1] = BUNK;
  m.scope("coal bunker", () => {
    for (const s of [-1, 1]) {
      // the walls, their top strip bevelled in
      t.sideBox("paint", s, x0, x1, LOW - 0.02, B_TOP - 0.12, B_HALF - 0.05, B_HALF);
      const q: Pt[] = [[s * B_HALF, B_TOP - 0.12], [s * (B_HALF - 0.05), B_TOP - 0.12], [s * (B_HALF - 0.12), B_TOP], [s * (B_HALF - 0.08), B_TOP]];
      m.sweep("sheet", "x", q, t.X(x1), q, t.X(x0));
      const n: Vec3 = [0, 0, s], z = s * B_HALF;
      rivets(t, [x0 + 0.05, B_TOP - 0.15, z], [x1 - 0.05, B_TOP - 0.15, z], n, 0.13);
      for (const x of [x0 + 0.05, 0.85, 1.75, 2.75, x1 - 0.05]) rivets(t, [x, 2.95, z], [x, B_TOP - 0.24, z], n, 0.13);
      // the slanting joints toward the rear corner
      rivets(t, [2.85, 2.98, z], [3.35, B_TOP - 0.25, z], n, 0.13);
      // the two bright rails and the ladder
      pipe(t, "rail", [[x0 + 0.02, 2.98, s * (B_HALF + 0.09)], [x1 - 0.2, 2.98, s * (B_HALF + 0.09)]], 0.019, 6);
      pipe(t, "rail", [[x0 + 0.02, B_TOP - 0.03, s * (B_HALF + 0.05)], [x1 - 0.05, B_TOP - 0.03, s * (B_HALF + 0.05)]], 0.019, 6);
      for (const x of [0.3, 1.8, 3.3]) { t.sideBox("edge", s, x, x + 0.03, 2.965, 2.995, B_HALF, B_HALF + 0.08); t.sideBox("edge", s, x, x + 0.03, B_TOP - 0.05, B_TOP - 0.02, B_HALF - 0.05, B_HALF + 0.04); }
      const P = (x: number, k: number): [number, number, number] => [x, LOW + 0.02 + k * 1.37, s * (1.43 - k * 0.08)];
      for (const x of [0.92, 1.3]) pipe(t, "edge", [P(x, 0), P(x, 1)], 0.021, 4);
      for (let i = 1; i < 6; i++) pipe(t, "edge", [P(0.92, i / 6), P(1.3, i / 6)], 0.018, 4);
      // the small sloping locker on the tank's step
      sidePlate(t, "seam", s, [[1.55, LOW], [2.0, LOW], [2.3, 2.74], [2.1, 2.74]], B_HALF + 0.002, HALF - 0.06);
    }
    // the rear wall with its door under the little hood
    t.box("paint", x1 - 0.05, x1 + 0.002, LOW - 0.02, B_TOP - 0.004, -B_HALF + 0.03, B_HALF - 0.03);
    t.box("seam", x1, x1 + 0.02, HIGH + 0.02, B_TOP - 0.22, -0.98, 0.98);
    t.box("paint", x1 + 0.01, x1 + 0.03, HIGH + 0.05, B_TOP - 0.25, -0.94, 0.94);
    t.box("black", x1, x1 + 0.3, B_TOP - 0.14, B_TOP - 0.11, -0.28, 0.28);
    t.box("edge", x1 + 0.02, x1 + 0.05, HIGH + 0.02, B_TOP - 0.12, -0.03, 0.03);
    rivets(t, [x1 + 0.002, B_TOP - 0.07, -1.1], [x1 + 0.002, B_TOP - 0.07, 1.1], [-1, 0, 0], 0.13);
    // the front wall with the shovelling plate's opening
    t.box("paint", x0 - 0.01, x0 + 0.05, LOW - 0.02, B_TOP - 0.03, -B_HALF + 0.02, B_HALF - 0.02);
    t.box("dark", x0 - 0.016, x0 + 0.01, LOW + 0.02, LOW + 0.8, -0.42, 0.42);
    t.box("edge", x0 - 0.02, x0 + 0.01, B_TOP - 0.09, B_TOP - 0.025, -1.1, 1.1);
  });
  m.scope("coal", () => {
    const xs = [x0 + 0.05, 0.7, 1.5, 2.4, 3.1, x1 - 0.05];
    const crown = [3.5, 3.72, 3.88, 3.92, 3.8, 3.55], rim = [3.45, 3.58, 3.64, 3.66, 3.6, 3.48];
    const w = B_HALF - 0.05;
    const zs = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1];
    const h = (i: number, j: number): number => rim[i]! + (crown[i]! - rim[i]!) * Math.cos((zs[j]! * Math.PI) / 2) + (((i * 5 + j * 3) % 4) - 1.5) * 0.014 * (Math.abs(zs[j]!) < 1 ? 1 : 0);
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      const P = (a: number, b: number): Vec3 => [t.X(xs[a]!), h(a, b), zs[b]! * w];
      m.facets("coal", [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)], [0, 1, 0]);
    }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
      const u = 0.05 + ((i + ((j * 5) % 7) / 9) / 12.6) * 0.92, v = (j - 3) / 3.4 + (((i * 7 + j * 3) % 5) - 2) * 0.04;
      const x = xs[0]! + u * (xs[5]! - xs[0]!);
      let a = 0;
      while (a < 4 && xs[a + 1]! < x) a++;
      const k = (x - xs[a]!) / (xs[a + 1]! - xs[a]!);
      const at = (list: number[]) => list[a]! + (list[a + 1]! - list[a]!) * k;
      const y = at(rim) + (at(crown) - at(rim)) * Math.cos((v * Math.PI) / 2);
      const r = 0.08 + ((i * 3 + j * 5) % 4) * 0.018;
      m.spire((i + j) % 3 ? "coalLump" : "coal", ngon(4 + ((i + j) % 2), r, (i + j) * 0.7, t.X(x), v * w * 0.95), y - 0.05, y + r * 0.75);
    }
  });
}

function underframe(t: Steam): void {
  const m = t.m;
  m.scope("underframe", () => {
    t.box("frame", 0.3, 5.86, 0.98, FOOT + 0.01, -0.95, 0.95);
    // tanks, brake gear and pipes between the wheels, dark behind the spokes
    t.box("dark", 0.35, 5.7, 0.38, 0.99, -0.62, 0.62);
    for (const s of [-1, 1]) {
      // the outside sole bar over the springs, stiffened
      t.sideBox("black", s, 0.25, 5.8, 1.1, FOOT - 0.002, 0.95, 1.22);
      for (const x of AXLES) t.sideBox("seam", s, x - 0.69 - 0.03, x - 0.69 + 0.03, 0.9, 1.12, 0.92, 1.12);
      // the brake pipe along the boxes' feet
      pipe(t, "black", [[0.5, 0.33, s * 0.95], [5.5, 0.33, s * 0.95]], 0.025, 5);
    }
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) for (const x of AXLES) {
      // the horns either side of the box
      for (const k of [-1, 1]) t.sideBox("black", s, x + k * 0.2 - 0.045, x + k * 0.2 + 0.045, 0.3, 1.1, 0.9, 0.99);
      t.sideBox("black", s, x - 0.27, x + 0.27, 0.27, 0.33, 0.9, 0.99);
      // the inverted triangle of the leaf spring: long leaves on top, the buckle at its point
      for (const [h, y0, y1, off] of [[0.42, 1.0, 1.085, 0], [0.3, 0.92, 1.0, 0.004], [0.17, 0.84, 0.92, 0.008]] as const) sidePlate(t, "seam", s, [[x - h + 0.115, y0], [x + h - 0.115, y0], [x + h, y1], [x - h, y1]], 1.0, 1.1 + off);
      t.sideBox("black", s, x - 0.045, x + 0.045, 0.7, 1.09, 1.01, 1.125);
      // the box and its big round cover
      t.sideBox("black", s, x - 0.155, x + 0.155, 0.34, 0.72, 0.88, 1.06);
      m.scope("axle box cover", () => {
        const ring = (r: number) => ngon(14, r, 0, t.X(x), 0.51);
        for (const [ra, za, rb, zb, end] of [[0.165, 1.05, 0.165, 1.09, false], [0.165, 1.09, 0.13, 1.115, true]] as const) m.sweep("edge", "z", ring(ra), s * za, ring(rb), s * zb, end);
        const pts: Vec3[] = [], q = ngon(8, 0.055, 0, t.X(x), 0.51);
        for (let k = 1; k + 1 < 8; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) pts.push([p[0], p[1], s * 1.119]);
        m.facets("black", pts, [0, 0, s]);
      });
      // the hanger with its footholds beside it
      for (const y of [0.45, 0.62, 0.8]) t.sideBox("seam", s, x + 0.42, x + 0.6, y, y + 0.022, 0.94, 1.02);
      for (const k of [0.42, 0.58]) t.sideBox("black", s, x + k, x + k + 0.02, 0.42, 1.1, 0.95, 0.99);
      tyreBack(t, s, x, 0.517, 20);
    }
  });
  m.scope("front steps", () => {
    for (const s of [-1, 1]) {
      for (const x of [0.06, 0.3]) t.sideBox("rail", s, x, x + 0.025, 0.42, 1.24, 1.3, 1.325);
      for (const y of [0.42, 0.82]) t.sideBox("steel", s, 0.02, 0.36, y, y + 0.03, 1.2, 1.47);
      t.sideBox("rail", s, 0.048, 0.072, 1.42, 2.35, 1.516, 1.54);
    }
  });
}

function extras(t: Steam): void {
  tank(t);
  rear(t);
  bunker(t);
  underframe(t);
  t.m.scope("rear draw gear", () => drawGear(t, -1, END, 0.6, 1.05));
  t.m.scope("front draw gear", () => innerDrawGear(t, 1, 0));
}

/** The tender's running gear, common to both models. */
const GEAR = { wheels: AXLES.map((x) => ({ x, d: 1.034, spokes: 10 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", outerFacesOnly: true, treadMat: "tread" };

export function tender(): LocoSpec {
  return { title: "BBO 214 tender", palette: PALETTE, heads: [0, END], beams: { front: false, rear: false }, gear: GEAR, extras };
}

/** The tender as the distant model's adapter (lodSteam.ts) reads it. */
export function tenderLod(): LocoSpec {
  return {
    title: "BBO 214 tender", palette: PALETTE, heads: [0, END],
    beams: { y0: 0.6, y1: 1.26, length: [0.22, 0.6], half: 1.05 },
    frame: { x0: 0.3, x1: 5.86, top: FOOT + 0.02 },
    prisms: [
      { name: "tank front", x0: TANK[0], x1: 2.25, half: [[HALF - 0.1, FOOT], [HALF, FOOT + 0.19], [HALF, LOW]] },
      { name: "tank", x0: 2.25, x1: TANK[1], half: [[HALF - 0.1, FOOT], [HALF, FOOT + 0.19], [HALF, HIGH]] },
      { name: "coal bunker", x0: BUNK[0], x1: BUNK[1], half: [[B_HALF, LOW - 0.02], [B_HALF, B_TOP - 0.05]] },
    ],
    coal: { x0: BUNK[0] + 0.08, x1: BUNK[1] - 0.08, y: B_TOP - 0.05, half: B_HALF - 0.1, rise: 0.12 },
    gear: GEAR,
  };
}
