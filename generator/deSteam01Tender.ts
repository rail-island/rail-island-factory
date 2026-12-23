// The 2'2' T 32 tender of 01 118 (drawn with deSteam01.ts), 8.92 m over its buffers: the welded
// tank whose rear corners are cut down for the round water hatches, the narrower coal bunker with
// its arched openings and fire-iron rack, the tool box and ladders on the rear wall, and the cast
// side frames with coil springs beside every axle box.
//
// Measured on the DEWAG side drawing at 47.3 px/m (tank top 3.03 m, cut corners 2.69 m, tool box
// 2.14 m, coal box 3.97 m) and on 01 118's rear from above and at the water crane
// (assets/drg-01/): the bunker's back wall 1.7 m ahead of the tank's.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt, Steam } from "./steamParts.ts";
import { mirrored } from "./steamParts.ts";
import { PALETTE, drawGear, endNumber, innerDrawGear, pipe, roundLamp, sideField, sidePlate, turned, tyreBack } from "./deSteam01Parts.ts";

/** Tender axles from its front buffer heads, 1900 mm apart; its rear buffer heads. */
const AXLES = [1.25, 3.15, 5.05, 6.95];
const END = 8.92;
const TANK = [0.53, 7.72] as const;
/** Where the tank's corners are cut down, and to what height; the raised middle's half width. */
const CUT = 6.57, CUT_Y = 2.69, MID = 0.86;
const TOP = 3.03, FOOT = 1.18, HALF = 1.45;
/** The coal bunker. */
const COAL = [0.77, 6.02] as const;
const COAL_HALF = 0.97, COAL_TOP = 3.96;

const TANK_HALF: Pt[] = [[1.3, FOOT - 0.05], [HALF, FOOT + 0.05], [HALF, TOP - 0.03], [HALF - 0.03, TOP]];
const LOW_HALF: Pt[] = [[1.3, FOOT - 0.05], [HALF, FOOT + 0.05], [HALF, CUT_Y - 0.03], [HALF - 0.03, CUT_Y]];

function tank(t: Steam): void {
  const m = t.m;
  const cap = (x: number, sec: Pt[], e: number) => {
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < sec.length; k++) for (const p of [sec[0]!, sec[k]!, sec[k + 1]!]) pts.push([t.X(x), p[1], p[0]]);
    m.facets("paint", pts, [e, 0, 0]);
  };
  m.scope("tank", () => {
    t.section("paint", TANK[0], CUT, mirrored(TANK_HALF));
    // the rear bay: full width up to the hatches' platforms, its middle up to the tank's top
    t.section("paint", CUT, TANK[1], mirrored(LOW_HALF), false);
    cap(TANK[1], mirrored(LOW_HALF), -1);
    t.section("paint", CUT, TANK[1] - 0.003, mirrored([[MID, CUT_Y - 0.08], [MID, TOP - 0.004]]), false);
    cap(TANK[1] - 0.003, mirrored([[MID, CUT_Y - 0.08], [MID, TOP - 0.004]]), -1);
  });
  m.scope("tank edges", () => {
    // the angle along the tank's top and round the cut corner, catching the light
    for (const s of [-1, 1]) {
      t.sideBox("edge", s, TANK[0] + 0.01, CUT + 0.02, TOP - 0.035, TOP + 0.018, HALF - 0.022, HALF + 0.008);
      t.sideBox("edge", s, CUT - 0.015, CUT + 0.02, CUT_Y, TOP - 0.035, HALF - 0.022, HALF + 0.008);
      t.sideBox("edge", s, CUT + 0.02, TANK[1] + 0.012, CUT_Y - 0.03, CUT_Y + 0.018, HALF - 0.022, HALF + 0.008);
      // the welded sheets' joints
      for (const x of [2.35, 4.45]) t.sideBox("seam", s, x - 0.012, x + 0.012, FOOT + 0.08, TOP - 0.05, HALF - 0.01, HALF + 0.004);
      // the warning plate and the lettering block near the cab
      t.sideBox("lampRim", s, 3.02, 3.14, 2.45, 2.64, HALF - 0.01, HALF + 0.006);
      for (let i = 0; i < 6; i++) t.sideBox("lampRim", s, 1.4, 1.4 + [0.34, 0.2, 0.26, 0.42, 0.36, 0.24][i]!, 1.66 + i * 0.075, 1.69 + i * 0.075, HALF - 0.01, HALF + 0.004);
    }
  });
}

function hatches(t: Steam): void {
  const m = t.m;
  m.scope("water hatches", () => {
    for (const s of [-1, 1]) {
      // the big oval lids on the tank's top
      const oval = (k: number) => ngon(18, 1, 0, 0, 0).map(([a, b]): [number, number] => [t.X(6.16) + a * 0.34 * k, s * 1.165 + b * 0.255 * k]);
      m.prism("seam", oval(1.05), TOP - 0.01, TOP + 0.03);
      m.prism("paint", oval(1), TOP + 0.03, TOP + 0.07);
      t.box("black", 6.1, 6.22, TOP + 0.07, TOP + 0.09, s * 1.0, s * 1.03);
      // the round hatches on the cut corners, screwed down at the rim
      const z = s * 1.165, x = 7.3;
      t.cylY("paint", x, z, CUT_Y - 0.01, CUT_Y + 0.12, 0.225, 16);
      t.cylY("seam", x, z, CUT_Y + 0.12, CUT_Y + 0.15, 0.25, 16);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        t.cylY("black", x + 0.235 * Math.cos(a), z + 0.235 * Math.sin(a), CUT_Y + 0.05, CUT_Y + 0.2, 0.025, 6);
      }
      pipe(t, "black", [[x - 0.08, CUT_Y + 0.14, z], [x - 0.08, CUT_Y + 0.2, z], [x + 0.08, CUT_Y + 0.2, z], [x + 0.08, CUT_Y + 0.14, z]], 0.012, 5);
      // the handrail along the raised middle, bent down over the rear
      pipe(t, "edge", [[6.35, TOP, s * 0.82], [6.4, TOP + 0.16, s * 0.82], [7.7, TOP + 0.16, s * 0.82], [7.82, TOP + 0.08, s * 0.8], [7.82, 2.62, s * 0.8], [7.7, 2.56, s * 0.8]], 0.018, 6);
      // the drums standing before the bunker's back wall
      t.cylY("black", 6.27, s * 0.62, TOP - 0.004, TOP + 0.5, 0.17, 14, false);
      t.cylY("edge", 6.27, s * 0.62, TOP + 0.5, TOP + 0.52, 0.185, 14);
      for (const y of [0.18, 0.34]) t.cylY("black", 6.27, s * 0.62, TOP + y, TOP + y + 0.02, 0.182, 14);
    }
  });
}

/** An arched opening's outline: `w` wide from y0 to its crown at y1. */
function arch(x: number, y0: number, y1: number, w: number): Pt[] {
  const r = w / 2;
  const out: Pt[] = [[x - r, y0], [x + r, y0]];
  for (let k = 0; k <= 6; k++) out.push([x + r * Math.cos((k * Math.PI) / 6), y1 - r + r * Math.sin((k * Math.PI) / 6)]);
  return out;
}

function bunker(t: Steam): void {
  const m = t.m;
  const [x0, x1] = COAL;
  m.scope("coal bunker", () => {
    // the bunker's walls, open at the top round the coal
    for (const s of [-1, 1]) t.sideBox("paint", s, x0, x1, TOP - 0.02, COAL_TOP, COAL_HALF - 0.04, COAL_HALF);
    t.box("paint", x1 - 0.04, x1 + 0.002, TOP - 0.02, COAL_TOP - 0.004, -COAL_HALF + 0.03, COAL_HALF - 0.03);
    // the front sheet, level with them under its stiff upper edge, and the shovelling plate's opening
    t.box("paint", x0 - 0.02, x0 + 0.03, TOP - 0.02, COAL_TOP + 0.02, -COAL_HALF + 0.02, COAL_HALF - 0.02);
    t.box("edge", x0 - 0.045, x0 + 0.05, COAL_TOP - 0.06, COAL_TOP + 0.035, -COAL_HALF - 0.01, COAL_HALF + 0.01);
    t.sideBox("dark", 1, x0 - 0.028, x0, TOP + 0.03, TOP + 0.75, -0.42, 0.42);
    for (const s of [-1, 1]) {
      t.sideBox("edge", s, x0 + 0.03, x1 + 0.01, COAL_TOP - 0.05, COAL_TOP + 0.012, COAL_HALF - 0.05, COAL_HALF + 0.022);
      // the arched openings between its ribs
      for (let i = 0; i < 5; i++) {
        const x = 5.62 - i * 0.74;
        sidePlate(t, "seam", s, arch(x, TOP + 0.004, TOP + 0.72, 0.42), COAL_HALF - 0.01, COAL_HALF + 0.012);
        sideField(t, "dark", s, arch(x, TOP + 0.02, TOP + 0.69, 0.35), COAL_HALF + 0.017);
      }
      // the boards that heighten the sides, between iron posts
      t.sideBox("board", s, x0 + 0.25, 4.6, COAL_TOP + 0.012, COAL_TOP + 0.15, COAL_HALF - 0.05, COAL_HALF - 0.015);
      for (const x of [1.1, 2.25, 3.4, 4.55]) t.sideBox("black", s, x - 0.03, x + 0.03, COAL_TOP - 0.2, COAL_TOP + 0.2, COAL_HALF - 0.012, COAL_HALF + 0.03);
      // the fire irons' rack
      for (const y of [TOP + 0.05, TOP + 0.36]) pipe(t, "edge", [[2.3, y, s * 1.1], [5.5, y, s * 1.1]], 0.018, 5);
      for (let i = 0; i <= 8; i++) pipe(t, "black", [[2.32 + i * 0.395, TOP - 0.01, s * 1.1], [2.32 + i * 0.395, TOP + 0.38, s * 1.1]], 0.012, 4);
      for (const x of [2.32, 5.48]) pipe(t, "black", [[x, TOP + 0.36, s * 1.1], [x, TOP + 0.36, s * 0.96]], 0.012, 4);
    }
    // on the back wall the covers of two hand holes
    for (const s of [-1, 1]) turned(t, "seam", [[x1 + 0.014, 0.19], [x1, 0.19]], s * 0.32, TOP + 0.36, 12, [true, false]);
    // and the white overhead-line warnings over the drums
    for (const s of [-1, 1]) t.box("lampRim", x1 - 0.01, x1 + 0.015, COAL_TOP - 0.24, COAL_TOP - 0.1, s * 0.62 - 0.035, s * 0.62 + 0.035);
  });
  m.scope("coal", () => {
    // the heap: stations along x, its crown and rim heights
    const xs = [x0 + 0.03, x0 + 0.5, 2.6, 4.2, 5.3, x1 - 0.04];
    const crown = [3.72, 4.02, 4.16, 4.14, 4.0, 3.76], rim = [3.68, 3.86, 3.9, 3.9, 3.88, 3.7];
    const w = COAL_HALF - 0.045;
    const zs = [-1, -0.72, -0.35, 0, 0.35, 0.72, 1];
    const h = (i: number, j: number): number => rim[i]! + (crown[i]! - rim[i]!) * Math.cos((zs[j]! * Math.PI) / 2) + (((i * 5 + j * 3) % 4) - 1.5) * 0.012 * (Math.abs(zs[j]!) < 1 ? 1 : 0);
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      const P = (a: number, b: number): Vec3 => [t.X(xs[a]!), h(a, b), zs[b]! * w];
      m.facets("coal", [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)], [0, 1, 0]);
    }
    for (let i = 0; i < 17; i++) for (let j = 0; j < 6; j++) {
      const u = 0.05 + ((i + ((j * 5) % 7) / 9) / 17.6) * 0.92, v = (j - 2.5) / 3 + (((i * 7 + j * 3) % 5) - 2) * 0.045;
      const x = xs[0]! + u * (xs[5]! - xs[0]!);
      let a = 0;
      while (a < 4 && xs[a + 1]! < x) a++;
      const k = (x - xs[a]!) / (xs[a + 1]! - xs[a]!);
      const at = (list: number[]) => list[a]! + (list[a + 1]! - list[a]!) * k;
      const y = at(rim) + (at(crown) - at(rim)) * Math.cos((v * Math.PI) / 2);
      const r = 0.075 + ((i * 3 + j * 5) % 4) * 0.017;
      m.spire((i + j) % 3 ? "coalLump" : "coal", ngon(4 + ((i + j) % 2), r, (i + j) * 0.7, t.X(x), v * w * 0.97), y - 0.05, y + r * 0.75);
    }
  });
}

function rear(t: Steam): void {
  const m = t.m;
  const X = TANK[1];
  m.scope("tool box", () => {
    // across the rear wall between the ladders: a sloping lid, two doors
    const q: Pt[] = [[X - 0.02, 1.33], [X + 0.36, 1.33], [X + 0.36, 2.07], [X - 0.02, 2.14]];
    m.sweep("paint", "z", q.map(([x, y]): [number, number] => [t.X(x), y]), -0.93, q.map(([x, y]): [number, number] => [t.X(x), y]), 0.93);
    t.box("edge", X + 0.35, X + 0.375, 2.055, 2.085, -0.94, 0.94);
    for (const s of [-1, 1]) {
      for (const [a, b, y0, y1] of [[0.12, 0.62, 1.42, 1.435], [0.12, 0.62, 1.97, 1.985], [0.12, 0.135, 1.435, 1.97], [0.605, 0.62, 1.435, 1.97]] as const) t.box("seam", X + 0.36, X + 0.368, y0, y1, s * a, s * b);
      t.box("edge", X + 0.36, X + 0.385, 1.68, 1.74, s * 0.18, s * 0.21);
    }
    turned(t, "lampRim", [[X + 0.37, 0.07], [X + 0.355, 0.07]], 0, 1.78, 12, [true, false]);
    turned(t, "plate", [[X + 0.376, 0.06], [X + 0.369, 0.06]], 0, 1.78, 12, [true, false]);
  });
  m.scope("rear platform", () => {
    t.box("black", X - 0.02, 8.25, 1.25, 1.33, -1.1, 1.1);
    for (const s of [-1, 1]) t.sideBox("red", s, 7.0, 8.2, 0.96, 1.25, 0.8, 0.92);
  });
  m.scope("ladders", () => {
    for (const s of [-1, 1]) {
      const [a, b] = [1.03, 1.38];
      const xl = X + 0.13;
      pipe(t, "edge", [[X - 0.02, 2.72, s * b], [xl, 2.72, s * b], [xl, 0.42, s * b]], 0.02, 6);
      pipe(t, "black", [[X - 0.02, 2.4, s * a], [xl, 2.4, s * a], [xl, 0.42, s * a]], 0.02, 6);
      for (let i = 0; i < 8; i++) pipe(t, "edge", [[xl, 0.45 + i * 0.265, s * a], [xl, 0.45 + i * 0.265, s * b]], 0.014, 5);
      for (const z of [a, b]) t.sideBox("black", s, X - 0.01, xl, 1.3, 1.34, z - 0.015, z + 0.015);
      // the yellow overhead-line warning
      t.sideBox("yellow", s, X - 0.01, X + 0.012, 2.28, 2.45, a + 0.03, b - 0.03);
    }
  });
  endNumber(t, -1, X + 0.03, 2.5, 0.14, 0.05);
  m.scope("lamps", () => {
    roundLamp(t, -1, X + 0.2, 2.98, 0, 2.7, 0.24);
    t.box("black", X - 0.01, X + 0.16, 2.67, 2.71, -0.08, 0.08);
    for (const s of [-1, 1]) roundLamp(t, -1, 8.4, 1.7, s * 0.87, 1.36, 0.24);
    // their conduits
    for (const s of [-1, 1]) pipe(t, "black", [[X + 0.37, 1.95, s * 0.8], [X + 0.4, 1.9, s * 0.8], [X + 0.44, 1.7, s * 0.86]], 0.012, 4);
    pipe(t, "black", [[X + 0.015, 2.12, 0.86], [X + 0.015, 2.36, 0.84], [X + 0.015, 2.36, 0.1]], 0.012, 4);
  });
}

function underframe(t: Steam): void {
  const m = t.m;
  m.scope("underframe", () => {
    t.box("frame", 0.5, 8.2, 0.98, 1.15, -0.78, 0.78);
    // the brake gear and pipes between the wheels, a dark mass behind the spokes
    t.box("dark", 0.72, 7.5, 0.3, 0.99, -0.63, 0.63);
    for (const s of [-1, 1]) {
      t.sideBox("red", s, 0.5, 8.2, 1.04, FOOT - 0.03, 1.02, 1.1);
      pipe(t, "red", [[0.6, 1.0, s * 1.22], [7.4, 1.0, s * 1.22]], 0.02, 5);
      for (const x of [2.2, 6.0]) t.sideBox("red", s, x - 0.13, x + 0.13, 0.94, 1.03, 1.12, 1.24);
      // the brake reservoir's red end between the trucks
      const ring = (r: number) => ngon(14, r, 0, t.X(4.1), 0.62);
      const z = [0.75, 1.08, 1.15, 1.18], r = [0.17, 0.17, 0.13, 0.05];
      for (let i = 0; i < 3; i++) m.sweep("redLit", "z", ring(r[i]!), s * z[i]!, ring(r[i + 1]!), s * z[i + 1]!, i === 2);
      t.sideBox("red", s, 4.05, 4.15, 0.75, 1.05, 0.9, 0.98);
    }
  });
  m.scope("front lockers", () => {
    for (const s of [-1, 1]) t.sideBox("paint", s, 0.33, TANK[0] + 0.05, FOOT + 0.01, 2.62, 0.92, HALF - 0.05);
    t.box("black", 0.33, 0.6, 1.2, 1.26, -0.9, 0.9);
    // the steps under the front corners
    for (const s of [-1, 1]) {
      t.sideBox("red", s, 0.36, 0.4, 0.51, 1.1, 1.1, 1.3);
      for (const y of [0.5, 0.82]) t.sideBox("steel", s, 0.24, 0.42, y, y + 0.025, 1.08, 1.36);
    }
  });
}

/** One cast side frame pair of a truck over its axles, 1.9 m apart: the belly between them, coil springs beside each axle box. */
function truckFrame(t: Steam, b: { x0: number; x1: number; y: number }): void {
  const axles = [b.x0 + 0.65, b.x1 - 0.65];
  const c = (b.x0 + b.x1) / 2;
  const [za, zb] = [0.98, 1.04];
  t.m.scope("truck frame", () => {
    for (const s of [-1, 1]) {
      const plate = (x: number, pts: Pt[]) => sidePlate(t, "red", s, pts.map(([u, y]): Pt => [x + u, y]), za, zb);
      const hole = (x: number, half: number, y0: number, y1: number) => sideField(t, "dark", s, [[x - half, y0 + 0.05], [x - half + 0.05, y0], [x + half - 0.05, y0], [x + half, y0 + 0.05], [x + half, y1 - 0.05], [x + half - 0.05, y1], [x - half + 0.05, y1], [x - half, y1 - 0.05]], zb + 0.005);
      plate(c, [[-0.69, 0.9], [0.69, 0.9], [0.69, 0.48], [0.42, 0.28], [0.24, 0.21], [-0.24, 0.21], [-0.42, 0.28], [-0.69, 0.48]]);
      // the belly's flange, standing out
      for (const [a, d] of [[-0.42, -0.24], [-0.24, 0.24], [0.24, 0.42]] as const) {
        const y = (u: number): number => (Math.abs(u) > 0.3 ? 0.28 : 0.21);
        sidePlate(t, "red", s, [[c + a, y(a) - 0.012], [c + d, y(d) - 0.012], [c + d, y(d) + 0.03], [c + a, y(a) + 0.03]], zb - 0.01, zb + 0.06);
      }
      hole(c, 0.19, 0.32, 0.75);
      for (const u of [-0.4, 0.4]) hole(c + u, 0.13, 0.5, 0.75);
      for (const x of axles) {
        const out = Math.sign(x - c);
        // the outer horn and the bridge over the axle box
        plate(x, [[out * 0.26, 0.9], [out * 0.62, 0.8], [out * 0.62, 0.48], [out * 0.26, 0.48]]);
        plate(x, [[-0.26, 0.74], [-0.26, 0.9], [0.26, 0.9], [0.26, 0.74]]);
        // the equalizer's raised arch
        sidePlate(t, "redLit", s, [[x - 0.23, 0.84], [x - 0.15, 0.96], [x + 0.15, 0.96], [x + 0.23, 0.84], [x + 0.17, 0.8], [x - 0.17, 0.8]], zb - 0.01, zb + 0.045);
        for (const k of [-1, 1]) sidePlate(t, "redLit", s, [[x + k * 0.23, 0.84], [x + k * 0.17, 0.8], [x + k * 0.27, 0.62], [x + k * 0.34, 0.64]], zb - 0.01, zb + 0.045);
        // the axle box and its round cover
        t.sideBox("red", s, x - 0.15, x + 0.15, 0.3, 0.74, 0.9, zb + 0.03);
        t.cylZ("redLit", x, 0.51, s * (zb + 0.02), s * (zb + 0.1), 0.115, 12);
        tyreBack(t, s, x, 0.5, 20);
        // the coil springs under their seats
        for (const k of [-1, 1]) {
          t.sideBox("red", s, x + k * 0.31 - 0.12, x + k * 0.31 + 0.12, 0.44, 0.5, zb - 0.01, zb + 0.13);
          t.cylY("dark", x + k * 0.31, s * (zb + 0.03), 0.2, 0.45, 0.05, 6, false);
          for (const y of [0.2, 0.275, 0.35]) t.m.prism("red", ngon(9, 0.092, k * 0.3, t.X(x + k * 0.31), s * (zb + 0.03)), y, y + 0.045);
        }
      }
    }
    // the cross bearer under the pivot
    t.box("frame", c - 0.3, c + 0.3, 0.42, 0.95, -0.9, 0.9);
  });
}

function extras(t: Steam): void {
  tank(t);
  hatches(t);
  bunker(t);
  rear(t);
  underframe(t);
  t.m.scope("rear draw gear", () => drawGear(t, -1, END));
  t.m.scope("front draw gear", () => innerDrawGear(t, 1, 0));
}

/** The tender's running gear and trucks, common to both models. */
const GEAR = {
  bogies: [{ x0: AXLES[0]! - 0.65, x1: AXLES[1]! + 0.65, y: 0.6 }, { x0: AXLES[2]! - 0.65, x1: AXLES[3]! + 0.65, y: 0.6 }],
  gear: { wheels: AXLES.map((x) => ({ x, d: 1.0, spokes: 10 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", outerFacesOnly: true, treadMat: "tread" },
};

export function tender(): LocoSpec {
  return {
    title: "DRG 01 tender", palette: PALETTE, heads: [0, END],
    beams: { front: false, rear: false },
    ...GEAR, ownTruckFrames: true, drawOnTruckFrame: truckFrame,
    extras,
  };
}

/** The tender as the distant model's adapter (lodSteam.ts) reads it. */
export function tenderLod(): LocoSpec {
  return {
    title: "DRG 01 tender", palette: PALETTE, heads: [0, END],
    beams: { y0: 0.8, y1: 1.28, length: [0.3, 0.65], half: 1.14 },
    frame: { x0: 0.47, x1: 8.1, top: 1.13 },
    prisms: [
      { name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, FOOT - 0.05], [HALF, TOP - 0.08], [HALF - 0.14, TOP]] },
      { name: "coal box", x0: COAL[0], x1: COAL[1], half: [[COAL_HALF, TOP - 0.02], [COAL_HALF, COAL_TOP]] },
    ],
    coal: { x0: COAL[0] + 0.08, x1: COAL[1] - 0.08, y: COAL_TOP - 0.02, half: COAL_HALF - 0.08, rise: 0.2 },
    ...GEAR,
  };
}

