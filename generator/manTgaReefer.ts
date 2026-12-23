// The reefer semi-truck: a white MAN TGA 4x2 tractor with the high roof (manTgaCab.ts) and a white
// refrigerated box semi-trailer on three axles (docs/models/trucks.md). Metres, +X forward, +Z right;
// the drawing counts `x` from the front axle, `O` ahead of the model's origin, so the king pin stays
// where the shipped model had it.
//
// Measured on assets/reefer-semi-truck/ (SOURCES.md), the wheels as scale:
// - tractor: axles 0 and -3.6 m, tyres 1.0 m; round tank x -1.6 to -2.65 with two straps, the battery
//   and air bottles' frame ahead of it; black guard over the drive wheels;
// - trailer: box 13.55 m, 1.28 to 4.0 m, its front wall 1.53 m ahead of the king pin; axles 1.31 m
//   apart, the last 3 m ahead of the tail, under one flat black guard; spare wheels in a tube hoop
//   behind them (Chereau and Schmitz photographs); pallet box ahead of them;
// - tail (Chereau): two doors in a black frame, lock bars 0.09 m off the middle, three hinges a side,
//   red outline, marker boards, black dock strip, grey beam with rollers, lamps 0.9 m up, plate between;
// - refrigerating unit (Carrier Vector photographs): 1.86 m wide, 0.38 m deep, dark ribbed head over
//   0.55 of its height, white doors, dark foot; vents down its flanks as the GroContinental truck's.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { blockPart, levelCab, sectionBody, truckLod } from "./lodRoad.ts";
import { CAB_BACK, FLAP_BACK, manTgaCab, NOSE } from "./manTgaCab.ts";
import { lathe } from "./manTgsMixer.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, Kit, ord, truckPalette, TYRE_SIDES, type Livery, type TruckSpec } from "./truckKit.ts";
import { steeredWheels } from "./vehicleParts.ts";
import { archBand } from "./volvoFmxTipper.ts";

/** The front axle's x in the model. */
const O = 6.78;
const DRIVE = -3.6;
const TRAILER_AXLES: number[] = [-9.44, -10.75, -12.06];
const WHEEL_R = 0.5;
const STEER_TYRE: [number, number] = [0.87, 1.18];
/** The rotation point: the king pin, on the fifth wheel's top, on the centre line. */
const PIN = -3.05;
const PIVOT: Vec3 = [3.73, 1.14, 0];
/** How far from the king pin the tractor's tail reaches below the fifth wheel's top, with a margin: what hangs that low on the trailer stays outside. */
const SWING = 1.85;

/** White all over; `art` is the blue of the tank's straps and the hub caps, `tint` the visor, `canvas` the pallets. */
const LIVERY: Livery = { cab: "#f0efea", body: "#f0efea", body2: "#a9aeb4", grille: "#43464a", chassis: "#2b2c2f", art: "#3269a6", tint: "#4b4e71", canvas: "#8f6a43", load: "#e9b31c", rim: "#dcdee2" };
/** What the kit's drawing context asks for: the cab and the bodies are this module's own. */
const SPEC: TruckSpec = {
  livery: LIVERY,
  cab: { kind: "cabover", length: NOSE - CAB_BACK, width: 2.44, floor: 1.4, top: 3.52, screen: [2.15, 2.98], rake: 0.14, grille: "none", lamps: "rect", mirrors: "arm" },
  chassis: { length: 6, wheel: WHEEL_R, frame: 1.0, axles: [{ at: NOSE, steer: true }, { at: NOSE - DRIVE, drive: true }] },
  body: { kind: "reefer", from: 2.9, to: 16.5, floor: 1.28, top: 4 },
};

const X = (x: number): number => O + x;
type P2 = [number, number];
/** A box on side `s`, |z| from a to b, x from the front axle. */
function across(k: Kit, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void {
  const [z0, z1] = ord(s * a, s * b);
  k.blk(mat, X(x0), X(x1), y0, y1, z0, z1);
}
/** An arc about an axle, degrees up from ahead, in model metres. */
const arcPts = (x: number, y: number, r: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => {
  const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
  return [X(x) + r * Math.cos(a), y + r * Math.sin(a)];
});
/** A convex plate in the side plane, |z| from `za` to `zb`, on side `s`. */
function web(k: Kit, mat: string, s: number, pts: P2[], za: number, zb: number): void {
  k.slab(mat, pts.map(([x, y]): Vec3 => [X(x), y, s * zb]), [0, 0, -s * (zb - za)]);
}
/** A flat rectangle on the plane |z| = z of side `s`. */
function sideMark(k: Kit, mat: string, s: number, z: number, x0: number, x1: number, y0: number, y1: number): void {
  const P = (x: number, y: number): Vec3 => [X(x), y, s * z];
  k.m.facets(mat, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y0), P(x1, y1), P(x0, y1)], [0, 0, s]);
}
/** A cylinder along x whose ends are eased: a tank. */
function drum(k: Kit, mat: string, x0: number, x1: number, y: number, z: number, r: number, n: number, square = 0): void {
  // `square` pulls the ring towards a square with rounded corners
  const ring = (f: number): Ring => Array.from({ length: n }, (_, i): [number, number] => {
    const a = ((i + 0.5) * 2 * Math.PI) / n;
    const c = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const q = r * f * (1 + (Math.min(c, 1.25) - 1) * square);
    return [z + q * Math.cos(a), y + q * Math.sin(a)];
  });
  const e = 0.05;
  k.m.sweep(mat, "x", ring(0.88), X(x0), ring(1), X(x0 + e), true);
  k.m.sweep(mat, "x", ring(1), X(x0 + e), ring(1), X(x1 - e), false);
  k.m.sweep(mat, "x", ring(1), X(x1 - e), ring(0.88), X(x1), true);
}

// --- the tractor ------------------------------------------------------------------------------

function chassis(k: Kit): void {
  const ay = axleY(WHEEL_R);
  k.m.scope("frame", () => {
    k.pair("chassis", X(-4.35), X(1.15), 0.7, 0.98, 0.37, 0.46);
    k.blk("chassis", X(-0.78), X(1.2), 0.5, 1.12, -0.52, 0.52); // the engine, clear of the wheels at lock
    for (const x of [-1.5, -2.7, -4.1]) k.blk("chassis", X(x) - 0.06, X(x) + 0.06, 0.74, 0.95, -0.38, 0.38);
    k.m.scope("fifth wheel", () => {
      for (const s of [-1, 1]) web(k, "chassis", s, [[PIN - 0.32, 0.96], [PIN + 0.32, 0.96], [PIN + 0.14, 1.08], [PIN - 0.14, 1.08]], 0.4, 0.5);
      k.blk("chassis", X(PIN - 0.5), X(PIN + 0.45), 0.97, 1.02, -0.5, 0.5);
      k.m.prism("trim", ngon(16, 0.46, Math.PI / 16, X(PIN), 0), 1.06, PIVOT[1]);
      const ramp: Ring = [[X(PIN - 0.36), 1.07], [X(PIN - 0.36), 1.135], [X(PIN - 0.62), 1.05], [X(PIN - 0.62), 1.01]];
      for (const s of [-1, 1]) k.m.sweep("trim", "z", ramp, s * 0.1, ramp, s * 0.33);
    });
  });
  k.m.scope("springs and axles", () => {
    k.blk("chassis", X(0) - 0.08, X(0) + 0.08, ay - 0.115, ay + 0.04, -0.8, 0.8);
    for (const s of [-1, 1]) {
      across(k, "chassis", s, -0.7, 0.7, 0.6, 0.68, 0.5, 0.585);
      for (const e of [-0.42, 0.42]) k.cylY("rubber", X(DRIVE + e), s * 0.5, 0.52, 0.86, 0.13, 6);
      across(k, "chassis", s, DRIVE - 0.55, DRIVE + 0.55, ay - 0.06, ay + 0.06, 0.42, 0.55);
    }
    k.cylZ("chassis", X(DRIVE), ay, -0.6, 0.6, 0.11, 8);
    k.cylX("chassis", X(DRIVE) - 0.3, X(DRIVE) + 0.28, ay, 0, 0.23, 10);
    k.rod("steel", [X(-0.7), 0.72, 0], [X(DRIVE + 0.25), ay + 0.05, 0], 0.055, 6);
  });
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right tank" : "left tank", () => {
    // the round-cornered metal tank in its two blue straps, on two brackets
    const [a, b] = s > 0 ? [-2.72, -1.72] : [-2.72, -1.24];
    drum(k, "alloy", a, b, 0.715, s * 0.885, 0.335, 16, 1);
    for (const x of [a + 0.22, b - 0.22]) {
      const strap = (f: number): Ring => Array.from({ length: 16 }, (_, i): [number, number] => {
        const t = ((i + 0.5) * Math.PI) / 8;
        const q = 0.335 * f * Math.min(1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), 1.25);
        return [s * 0.885 + q * Math.cos(t), 0.715 + q * Math.sin(t)];
      });
      k.m.sweep("art", "x", strap(1.03), X(x - 0.035), strap(1.03), X(x + 0.035));
      across(k, "chassis", s, x - 0.05, x + 0.05, 0.72, 0.96, 0.45, 0.58);
    }
    k.cylZ("seam", X(b - 0.42), 0.93, ...ord(s * 1.12, s * 1.2), 0.055, 8); // the filler
    if (s > 0) {
      // the open frame with its two rungs, the batteries behind it, the silencer's end
      across(k, "chassis", s, -1.64, -1.08, 0.42, 0.98, 0.5, 1.0);
      for (const x of [-1.64, -1.1]) across(k, "trim", s, x, x + 0.04, 0.4, 1.0, 1.0, 1.2);
      for (const y of [0.42, 0.68, 0.94]) across(k, "steel", s, -1.6, -1.1, y, y + 0.035, 1.0, 1.19);
    } else {
      for (const y of [0.56, 0.84]) k.cylX("chassis", X(-1.2), X(-0.8), y, s * 0.72, 0.12, 8);
    }
    // the black guard round the drive wheels, its flap, its stay
    const [ro, ri] = [arcPts(DRIVE, ay, 0.63, 2, 172, 9), arcPts(DRIVE, ay, 0.595, 2, 172, 9)];
    archBand(k, "trim", ro, ri, s, 0.56, 1.225);
    across(k, "rubber", s, DRIVE - 0.655, DRIVE - 0.625, 0.18, 0.72, 0.62, 1.21);
    across(k, "chassis", s, DRIVE - 0.03, DRIVE + 0.03, 0.9, 1.06, 0.45, 0.57);
  });
  k.m.scope("tail", () => {
    k.blk("chassis", X(-4.4), X(-4.33), 0.68, 0.98, -0.5, 0.5);
    k.blk("trim", X(-4.42), X(-4.34), 0.62, 0.78, -1.02, 1.02);
    for (const s of [-1, 1]) {
      k.endPanel("lampTail", -1, X(-4.42), ...ord(s * 0.78, s * 1.0), 0.64, 0.76, 0.01, 0.02);
      k.endPanel("lampAmber", -1, X(-4.42), ...ord(s * 0.62, s * 0.76), 0.64, 0.76, 0.01, 0.02);
    }
    // the deck plate and the coiled lines behind the cab, the intake's stack
    k.blk("steel", X(-2.3), X(-0.95), 0.985, 1.005, -0.5, 0.5);
    k.blk("trim", X(-0.93), X(-0.8), 1.1, 2.3, -0.42, 0.42);
    for (const z of [-0.2, 0, 0.2]) {
      const mat = z === 0 ? "art" : "reflector";
      k.rod(mat, [X(-0.92), 1.75, z], [X(-0.98), 1.36, z], 0.02, 4);
      k.rod(mat, [X(-0.98), 1.37, z], [X(-0.92), 1.15, z], 0.02, 4);
    }
    k.cylY("trim", X(-0.93), -0.9, 1.0, 2.9, 0.085, 8);
  });
}

// --- the trailer ------------------------------------------------------------------------------

const BOX_X1 = PIN + 1.53;
const BOX_X0 = BOX_X1 - 13.55;
const [BOX_Y0, BOX_Y1, BOX_HW] = [1.28, 4.0, 1.285];

function box(k: Kit): void {
  const m = k.m;
  m.scope("box", () => {
    k.blk("body", X(BOX_X0), X(BOX_X1), BOX_Y0 + 0.01, BOX_Y1 - 0.01, -BOX_HW, BOX_HW);
    // the metal rails round its foot and its roof, the front and rear posts
    for (const s of [-1, 1]) {
      const low: Ring = [[s * (BOX_HW - 0.04), BOX_Y0 - 0.02], [s * (BOX_HW + 0.014), BOX_Y0 - 0.02], [s * (BOX_HW + 0.014), BOX_Y0 + 0.085], [s * (BOX_HW - 0.04), BOX_Y0 + 0.085]];
      m.sweep("alloy", "x", low, X(BOX_X0 + 0.02), low, X(BOX_X1 - 0.02));
      const high: Ring = [[s * (BOX_HW - 0.05), BOX_Y1 - 0.085], [s * (BOX_HW + 0.012), BOX_Y1 - 0.085], [s * (BOX_HW + 0.012), BOX_Y1 - 0.03], [s * (BOX_HW - 0.02), BOX_Y1 + 0.004], [s * (BOX_HW - 0.05), BOX_Y1 + 0.004]];
      m.sweep("alloy", "x", high, X(BOX_X0 + 0.02), high, X(BOX_X1 - 0.02));
      // the front corner's rounded post
      const post: Ring = [[X(BOX_X1 - 0.09), s * (BOX_HW + 0.016)], [X(BOX_X1 - 0.02), s * (BOX_HW + 0.016)], [X(BOX_X1 + 0.012), s * (BOX_HW - 0.02)], [X(BOX_X1 + 0.012), s * (BOX_HW - 0.1)], [X(BOX_X1 - 0.09), s * (BOX_HW - 0.1)]];
      if (s < 0) post.reverse();
      m.prism("body2", post, BOX_Y0 - 0.021, BOX_Y1 + 0.006);
      m.cap("body2", post, BOX_Y0 - 0.021, false);
      // two panel joints, the amber side markers on the rail
      for (const x of [-5.9, -10.4]) sideMark(k, "body2", s, BOX_HW + 0.003, x - 0.005, x + 0.005, BOX_Y0 + 0.09, BOX_Y1 - 0.09);
      for (let i = 0; i < 5; i++) across(k, "marker", s, -2.2 - i * 2.95, -2.12 - i * 2.95, BOX_Y0 + 0.0, BOX_Y0 + 0.05, BOX_HW, BOX_HW + 0.03);
      k.endPanel("plate", 1, X(BOX_X1), ...ord(s * 1.03, s * 1.15), BOX_Y1 - 0.13, BOX_Y1 - 0.09, 0.012, 0.02);
    }
    k.blk("alloy", X(BOX_X1 - 0.03), X(BOX_X1 + 0.008), BOX_Y0 - 0.02, BOX_Y0 + 0.14, -1.185, 1.185);
    k.blk("alloy", X(BOX_X1 - 0.03), X(BOX_X1 + 0.008), BOX_Y1 - 0.075, BOX_Y1 + 0.003, -1.185, 1.185);
  });
  m.scope("ladder", () => {
    // at the front wall's left edge, up to the unit
    const [x, za, zb] = [X(BOX_X1 + 0.07), -1.2, -1.0];
    for (const z of [za, zb]) k.m.rod("alloy", [x, 1.42, z], [x, 3.1, z], 0.014, 4, false);
    for (let i = 0; i < 6; i++) k.m.rod("alloy", [x, 1.5 + i * 0.3, za], [x, 1.5 + i * 0.3, zb], 0.012, 4, false);
    for (const z of [za, zb]) for (const y of [1.43, 3.09]) k.m.rod("alloy", [x, y, z], [X(BOX_X1), y, z], 0.012, 4, false);
  });
}

/** The refrigerating unit on the front wall: its rounded front in bands, ribs over the dark head, vents down the flanks. */
function unit(k: Kit): void {
  const m = k.m;
  const back = X(BOX_X1);
  const [w, d] = [0.93, 0.37];
  /** Its plan at depth and width factors, from the left rear round the front to the right rear. */
  const plan = (g: number): Ring => [[back, -w - g], [back + 0.12, -w - g], [back + 0.24, -w + 0.05 - g * 0.8], [back + 0.325 + g * 0.5, -w + 0.2 - g * 0.5], [back + d + g, -0.42], [back + d + g, 0.42], [back + 0.325 + g * 0.5, w - 0.2 + g * 0.5], [back + 0.24, w - 0.05 + g * 0.8], [back + 0.12, w + g], [back, w + g]];
  const band = (mat: string, y0: number, y1: number, g0 = 0, g1 = g0): void => {
    const [a, b] = [plan(g0), plan(g1)];
    for (let i = 0; i + 1 < a.length; i++) {
      const [p, q, r, s] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
      const out: Vec3 = [Math.abs(q[1] - p[1]) + 1e-6, 0, (q[0] - p[0]) * Math.sign(p[1] + q[1])];
      const P = (v: [number, number], y: number): Vec3 => [v[0], y, v[1]];
      m.facets(mat, [P(p, y0), P(q, y0), P(r, y1), P(p, y0), P(r, y1), P(s, y1)], out[2] === 0 ? [1, 0, 0] : [out[0], 0, Math.abs(out[2]) * Math.sign(p[1] + q[1])]);
    }
  };
  const lid = (mat: string, y: number, up: boolean, g = 0): void => {
    const r = plan(g);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < r.length; i++) tris.push([r[0]![0], y, r[0]![1]], [r[i]![0], y, r[i]![1]], [r[i + 1]![0], y, r[i + 1]![1]]);
    m.facets(mat, tris, [0, up ? 1 : -1, 0]);
  };
  m.scope("refrigerating unit", () => {
    lid("trim", 1.62, false, -0.015);
    band("trim", 1.62, 1.95, -0.015, 0);
    band("body", 1.95, 2.72);
    band("body", 2.72, 2.78, 0, -0.018);
    // the dark ribbed head
    for (let i = 0; i < 6; i++) {
      const y = 2.78 + i * 0.14;
      band(i % 2 ? "grille" : "trim", y, y + 0.14, -0.018, -0.004);
    }
    band("body", 3.62, 3.74, -0.004, -0.045);
    lid("body", 3.74, true, -0.045);
    // the doors' joints
    const x = back + d + 0.003;
    for (const z of [-0.4, 0, 0.4]) m.facets("seam", [[x, 1.96, z - 0.006], [x, 1.96, z + 0.006], [x, 2.71, z + 0.006], [x, 1.96, z - 0.006], [x, 2.71, z + 0.006], [x, 2.71, z - 0.006]], [1, 0, 0]);
    // the square vents down each flank
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) sideMark(k, "seam", s, w + 0.004, BOX_X1 + 0.02, BOX_X1 + 0.105, 2.02 + i * 0.14, 2.13 + i * 0.14);
    // the fuel line and the cable to the frame
    k.rod("trim", [back + 0.1, 1.63, -0.5], [back + 0.05, 1.27, -0.5], 0.025, 5);
    k.rod("trim", [back + 0.1, 1.63, 0.62], [back + 0.05, 1.27, 0.62], 0.035, 5);
  });
}

function underframe(k: Kit): void {
  const m = k.m;
  m.scope("frame", () => {
    k.blk("chassis", X(-4.6), X(BOX_X1 - 0.05), PIVOT[1] + 0.012, BOX_Y0, -1.02, 1.02); // the king pin's plate
    m.prism("steel", ngon(8, 0.045, 0, X(PIN), 0), 1.07, 1.155);
    for (const s of [-1, 1]) {
      // the rails, deep behind the landing gear, and their lower flange
      web(k, "chassis", s, [[-4.6, 1.16], [-5.0, 0.86], [-5.0, 1.281], [-4.6, 1.281]], 0.43, 0.5);
      across(k, "chassis", s, BOX_X0 + 0.12, -5.0, 0.86, BOX_Y0, 0.43, 0.5);
      across(k, "chassis", s, BOX_X0 + 0.12, -5.02, 0.83, 0.862, 0.38, 0.55);
    }
    // the floor's bearers
    for (const x of [-5.15, -5.9, -8.8, -12.75, -13.6, -14.4]) k.blk("chassis", X(x) - 0.045, X(x) + 0.045, 1.14, BOX_Y0, -1.22, 1.22);
    for (const x of [-5.6, -8.7, -12.8, -14.6]) k.blk("chassis", X(x) - 0.05, X(x) + 0.05, 0.9, 1.1, -0.44, 0.44);
  });
  m.scope("landing gear", () => {
    const x = PIN - SWING - 0.42;
    for (const s of [-1, 1]) {
      across(k, "steel", s, x - 0.075, x + 0.075, 0.42, 1.2, 0.68, 0.82);
      across(k, "alloy", s, x - 0.055, x + 0.055, 0.2, 0.44, 0.695, 0.805);
      across(k, "chassis", s, x - 0.14, x + 0.14, 0.14, 0.2, 0.64, 0.86);
      across(k, "chassis", s, x - 0.1, x + 0.1, 0.94, 1.12, 0.49, 0.69);
      k.rod("chassis", [X(x), 0.6, s * 0.75], [X(x - 0.62), 0.98, s * 0.47], 0.03, 5);
    }
    k.rod("steel", [X(x), 0.78, -0.69], [X(x), 0.78, 0.69], 0.028, 6);
    k.rod("steel", [X(x), 0.82, 0.8], [X(x), 0.82, 1.08], 0.018, 4);
  });
  m.scope("red box", () => {
    // the extinguisher's case on each side ahead of the pallet box
    for (const s of [-1, 1]) {
      across(k, "reflector", s, -6.22, -5.86, 0.5, 1.12, 0.95, 1.17);
      sideMark(k, "trim", s, 1.174, -6.19, -5.89, 0.78, 0.8);
      across(k, "chassis", s, -6.14, -5.94, 0.95, 1.1, 0.5, 0.96);
    }
  });
  m.scope("pallet box", () => {
    // an open black crate across the frame, the pallets' edges standing in it, guard rails over them
    const [x0, x1] = [-8.72, -6.36];
    k.blk("trim", X(x0), X(x1), 0.45, 0.5, -1.2, 1.2);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const y = 0.505 + i * 0.075;
        across(k, "canvas", s, x0 + 0.06, x1 - 0.06, y, y + 0.024, 0.58, 1.14);
      }
      for (let i = 0; i < 6; i++) for (const x of [x0 + 0.12, -7.6, x1 - 0.26]) sideMark(k, "canvas", s, 1.12, x, x + 0.14, 0.528 + i * 0.075, 0.581 + i * 0.075);
      for (const x of [x0, x0 + 0.76, x1 - 0.8, x1 - 0.045]) across(k, "trim", s, x, x + 0.045, 0.45, 1.14, 1.15, 1.2);
      across(k, "trim", s, x0, x1, 1.07, 1.14, 1.14, 1.21);
      across(k, "alloy", s, x0, x1, 0.72, 0.8, 1.2, 1.225);
      across(k, "alloy", s, x0, x1, 0.46, 0.54, 1.2, 1.225);
    }
    for (const x of [x0, x1 - 0.03]) k.blk("trim", X(x), X(x + 0.03), 0.5, 1.14, -1.15, 1.15);
  });
  m.scope("air tanks", () => {
    for (const s of [-1, 1]) k.cylX("chassis", X(-13.2), X(-12.7), 0.72, s * 0.22, 0.14, 8);
  });
}

function runningGear(k: Kit): void {
  const ay = axleY(WHEEL_R);
  TRAILER_AXLES.forEach((x, i) => k.m.scope(`axle ${i + 1}`, () => {
    k.cylZ("chassis", X(x), ay, -0.82, 0.82, 0.08, 8);
    for (const s of [-1, 1]) {
      // the hanger, the trailing arm over the beam, the bellows
      web(k, "chassis", s, [[x + 0.42, 0.88], [x + 0.36, 0.5], [x + 0.5, 0.5], [x + 0.6, 0.88]], 0.42, 0.52);
      web(k, "chassis", s, [[x - 0.45, ay], [x + 0.46, ay + 0.03], [x + 0.46, ay + 0.13], [x - 0.45, ay + 0.1]], 0.43, 0.51);
      k.cylY("rubber", X(x - 0.33), s * 0.47, ay + 0.09, 0.86, 0.13, 8);
      wheel(k, X(x), ...ord(s * 0.83, s * 1.205), s, `wheel-rear-${i + 2}-${s < 0 ? "left" : "right"}`, "trailer");
    }
  }));
  // one flat guard over the three wheels, turned down at both ends, its flap
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right guard" : "left guard", () => {
    const [f, r] = [TRAILER_AXLES[0]! + 0.6, TRAILER_AXLES[2]! - 0.6];
    const o: P2[] = [[X(f + 0.06), 0.72], [X(f), 1.02], [X(f - 0.16), 1.13], [X(r + 0.16), 1.13], [X(r), 1.02], [X(r - 0.06), 0.72]];
    const u: P2[] = [[X(f + 0.025), 0.72], [X(f - 0.035), 1.0], [X(f - 0.17), 1.045], [X(r + 0.17), 1.045], [X(r + 0.035), 1.0], [X(r - 0.025), 0.72]];
    archBand(k, "trim", o, u, s, 0.8, 1.235);
    across(k, "rubber", s, r - 0.085, r - 0.06, 0.16, 1.02, 0.8, 1.22);
  });
  k.m.scope("spare wheels", () => {
    // two, lying side by side in their hoop behind the axles
    for (const s of [-1, 1]) {
      const tyre = ngon(16, 0.5, Math.PI / 16, X(-13.75), s * 0.62);
      k.m.prism("rubber", tyre, 0.531, 0.825);
      k.m.cap("rubber", tyre, 0.531, false);
    }
    for (const s of [-1, 1]) {
      const hoop: P2[] = [[-13.0, 1.18], [-13.06, 0.52], [-13.2, 0.44], [-14.3, 0.44], [-14.42, 0.52], [-14.5, 1.18]];
      for (let i = 0; i + 1 < hoop.length; i++) k.m.rod("steel", [X(hoop[i]![0]), hoop[i]![1], s * 1.16], [X(hoop[i + 1]![0]), hoop[i + 1]![1], s * 1.16], 0.028, 4, false);
      k.m.rod("steel", [X(-13.08), 0.84, s * 1.16], [X(-14.46), 0.84, s * 1.16], 0.022, 4, false);
    }
    for (const e of [-13.3, -14.2]) k.blk("steel", X(e) - 0.025, X(e) + 0.025, 0.47, 0.53, -1.16, 1.16);
  });
}

function rear(k: Kit): void {
  const m = k.m;
  const xr = X(BOX_X0);
  const mark = (mat: string, z0: number, z1: number, y0: number, y1: number, by: number): void =>
    m.facets(mat, [[xr - by, y0, z0], [xr - by, y0, z1], [xr - by, y1, z1], [xr - by, y0, z0], [xr - by, y1, z1], [xr - by, y1, z0]], [-1, 0, 0]);
  m.scope("doors", () => {
    // the black frame round two white doors, the red outline on them
    k.blk("trim", xr - 0.05, xr + 0.02, BOX_Y0 - 0.02, 1.42, -1.297, 1.297);
    k.blk("trim", xr - 0.05, xr + 0.02, 3.9, BOX_Y1 + 0.005, -1.297, 1.297);
    for (const s of [-1, 1]) {
      const [a, b] = ord(s * 1.2, s * 1.297);
      k.blk("trim", xr - 0.05, xr + 0.02, 1.42, 3.9, a, b);
      const [c, d] = ord(s * 0.012, s * 1.2);
      k.blk("body", xr - 0.035, xr + 0.01, 1.42, 3.9, c, d);
      const [e, f] = ord(s * 0.18, s * 1.185);
      mark("reflector", e, f, 1.435, 1.475, 0.038);
      mark("reflector", e, f, 3.845, 3.885, 0.038);
      mark("reflector", ...ord(s * 1.145, s * 1.185), 1.475, 3.845, 0.038);
      // the lock bar beside the joint, its keepers, its handle, the black grip
      k.m.rod("steel", [xr - 0.065, 1.33, s * 0.1], [xr - 0.065, 3.96, s * 0.1], 0.022, 6, false);
      for (const y of [1.36, 1.78, 3.93]) k.blk("steel", xr - 0.095, xr - 0.03, y - 0.035, y + 0.035, ...ord(s * 0.055, s * 0.145));
      k.blk("steel", xr - 0.075, xr - 0.03, 1.6, 1.72, ...ord(s * 0.15, s * 0.42));
      k.blk("chassis", xr - 0.09, xr - 0.07, 1.635, 1.685, ...ord(s * 0.2, s * 0.4));
      k.blk("seam", xr - 0.1, xr - 0.03, 2.63, 2.68, ...ord(s * 0.2, s * 0.26));
      for (const y of [1.62, 2.66, 3.7]) k.blk("steel", xr - 0.075, xr - 0.03, y - 0.05, y + 0.05, ...ord(s * 1.03, s * 1.3));
      // the marker boards, the lamps in the frame's top corners
      mark("reflector", ...ord(s * 0.95, s * 1.11), 1.72, 2.26, 0.039);
      mark("load", ...ord(s * 0.985, s * 1.075), 1.755, 2.225, 0.043);
      k.endPanel("lampTail", -1, xr - 0.05, ...ord(s * 1.06, s * 1.22), 3.93, 3.98, 0.012, 0.012);
    }
    mark("seam", -0.012, 0.012, 1.42, 3.9, 0.02);
  });
  m.scope("dock strip", () => {
    k.blk("rubber", xr - 0.075, xr + 0.06, 1.14, BOX_Y0 - 0.02, -1.28, 1.28);
    for (const s of [-1, 1]) for (const z of [0.5, 1.05]) k.endPanel("hub", -1, xr - 0.075, ...ord(s * z - 0.03, s * z + 0.03), 1.18, 1.22, 0.006, 0.006);
  });
  m.scope("lamp bar", () => {
    // the grey beam with its rubber rollers, the lamps' ends, the plate between two black buffers
    k.blk("body2", xr - 0.03, xr + 0.1, 0.98, 1.11, -1.2, 1.2);
    k.blk("body2", xr - 0.015, xr + 0.06, 0.575, 0.98, -0.6, 0.6);
    for (const s of [-1, 1]) {
      k.cylY("rubber", xr - 0.05, s * 1.19, 0.985, 1.12, 0.075, 8);
      m.cap("rubber", ngon(8, 0.075, Math.PI / 8, xr - 0.05, s * 1.19), 0.985, false);
      k.blk("trim", xr - 0.09, xr - 0.01, 0.6, 1.12, ...ord(s * 0.56, s * 0.68));
      k.blk("trim", xr - 0.04, xr + 0.06, 0.8, 0.98, ...ord(s * 0.7, s * 1.24));
      k.endPanel("lampTail", -1, xr - 0.04, ...ord(s * 0.95, s * 1.22), 0.825, 0.955, 0.02, 0.02);
      k.endPanel("lampAmber", -1, xr - 0.04, ...ord(s * 0.8, s * 0.94), 0.825, 0.955, 0.02, 0.02);
      k.endPanel("plate", -1, xr - 0.04, ...ord(s * 0.72, s * 0.79), 0.825, 0.955, 0.02, 0.02);
      web(k, "body2", s, [[BOX_X0 + 0.1, 0.52], [BOX_X0 + 0.22, 0.52], [BOX_X0 + 0.22, 1.0], [BOX_X0 + 0.0, 1.0]], 0.42, 0.52);
    }
    k.endPanel("trim", -1, xr - 0.02, -0.29, 0.29, 0.75, 0.9, 0.012, 0.012);
    k.endPanel("plate", -1, xr - 0.032, -0.26, 0.26, 0.77, 0.88, 0.005, 0.005);
    // the underrun bar, the long flap below it
    k.blk("body2", xr - 0.02, xr + 0.1, 0.46, 0.58, -1.2, 1.2);
    k.blk("rubber", xr + 0.1, xr + 0.12, 0.2, 0.52, -1.0, 1.0);
  });
}

// --- the wheels -------------------------------------------------------------------------------

/**
 * A wheel: the tyre, and in it as a rolling part the metal rim: a steered wheel's cone with ten holes
 * round its ring of nuts and blue cap, a drive wheel's deep dish, a trailer wheel's rim with its hub
 * standing out of it.
 */
function wheel(k: Kit, x: number, z0: number, z1: number, s: number, spin: string | null, kind: "steer" | "drive" | "trailer"): void {
  const r = WHEEL_R;
  const ay = axleY(r);
  const W = z1 - z0;
  const zi = s > 0 ? z0 : z1;
  if (spin === null) {
    lathe(k, x, ay, zi, s, [{ d: 0, r: 0, mat: "rubber" }, { d: 0, r, mat: "rubber" }, { d: W, r, mat: "rubber" }, { d: W, r: 0, mat: "rubber" }], TYRE_SIDES);
    return;
  }
  lathe(k, x, ay, zi, s, [{ d: 0, r: 0, mat: "rubber" }, { d: 0, r, mat: "rubber" }, ...(kind === "steer" ? [{ d: W - 0.05, r, mat: "rubber" }, { d: W, r: 0.9 * r, mat: "rubber" }] : [{ d: W, r, mat: "rubber" }]), { d: W - 0.004, r: 0.6 * r, mat: "rubber" }], TYRE_SIDES);
  const A = (rad: number, a: number, d: number): Vec3 => [x + rad * Math.cos(a), ay + rad * Math.sin(a), zi + s * d];
  /** A dark hole across the dish between two rows, `w` half its angle. */
  const hole = (r0: number, d0: number, r1: number, d1: number, a: number, w: number): void => {
    const rm = (r0 + r1) / 2;
    const dm = (d0 + d1) / 2 + 0.002;
    k.m.facets("seam", [A(r0, a, d0), A(rm, a + w, dm), A(r1, a, d1), A(r0, a, d0), A(r1, a, d1), A(rm, a - w, dm)], [0, 0, s]);
  };
  k.m.spin(spin, [x, ay, (z0 + z1) / 2], () => {
    const rows = kind === "steer"
      ? [{ d: W - 0.01, r: 0.305, mat: "alloy" }, { d: W - 0.028, r: 0.276, mat: "rim" }, { d: W + 0.008, r: 0.19, mat: "rim" }, { d: W + 0.018, r: 0.178, mat: "rim" }, { d: W + 0.018, r: 0.095, mat: "rim" }, { d: W + 0.05, r: 0.08, mat: "art" }, { d: W + 0.05, r: 0, mat: "art" }]
      : kind === "drive"
        ? [{ d: W - 0.006, r: 0.305, mat: "alloy" }, { d: W - 0.025, r: 0.28, mat: "rim" }, { d: W - 0.16, r: 0.25, mat: "body2" }, { d: W - 0.135, r: 0.115, mat: "rim" }, { d: W - 0.03, r: 0.1, mat: "art" }, { d: W - 0.03, r: 0, mat: "art" }]
        : [{ d: W - 0.006, r: 0.305, mat: "alloy" }, { d: W - 0.065, r: 0.2, mat: "rim" }, { d: W + 0.012, r: 0.105, mat: "steel" }, { d: W + 0.02, r: 0, mat: "hub" }];
    lathe(k, x, ay, zi, s, rows, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const b = a + Math.PI / 10;
      if (kind === "steer") hole(0.268, W - 0.019, 0.202, W + 0.006, b, 0.16);
      else if (kind === "drive") hole(0.24, W - 0.152, 0.19, W - 0.143, b, 0.14);
      else hole(0.288, W - 0.0135, 0.22, W - 0.052, b, 0.15);
      if (kind !== "steer") continue;
      // the ring of nuts
      const [rn, dn, h] = [0.14, W + 0.018, 0.018];
      const foot = Array.from({ length: 3 }, (_, j): Vec3 => {
        const f = a + (j * 2 * Math.PI) / 3;
        return [x + rn * Math.cos(a) + 0.021 * Math.cos(f), ay + rn * Math.sin(a) + 0.021 * Math.sin(f), zi + s * (dn - 0.002)];
      });
      foot.forEach((v, j) => k.m.facets("hub", [v, foot[(j + 1) % 3]!, [x + rn * Math.cos(a), ay + rn * Math.sin(a), zi + s * (dn + h)]], [0, 0, s]));
    }
  });
}

/** The reefer semi-truck: the tractor and its trailer about the king pin, two steered wheels, every outer wheel rolling. */
export function reeferSemiTruck(): MeshBuilder {
  const k = new Kit(SPEC);
  const m = k.m;
  m.part("truck", [0, 0, 0], () => {
    m.scope("cab", () => manTgaCab(k, O));
    m.scope("chassis", () => chassis(k));
    m.scope("drive wheels", () => {
      for (const s of [-1, 1]) {
        wheel(k, X(DRIVE), ...ord(s * 0.575, s * 0.87), s, null, "drive");
        wheel(k, X(DRIVE), ...ord(s * 0.915, s * 1.21), s, `wheel-rear-1-${s < 0 ? "left" : "right"}`, "drive");
      }
    });
  });
  const nodes = steeredWheels(m, "truck", O, axleY(WHEEL_R), (s, z0, z1) => wheel(k, O, z0, z1, s, `wheel-front-${s < 0 ? "left" : "right"}-spin`, "steer"), STEER_TYRE, ["wheel-front-left", "wheel-front-right"]);
  m.part("trailer", PIVOT, () => {
    box(k);
    unit(k);
    m.scope("underframe", () => underframe(k));
    m.scope("running gear", () => runningGear(k));
    m.scope("rear", () => rear(k));
  });
  m.rig = {
    steer: { axles: [{ nodes, wheelbase: -DRIVE }], maxAngleDeg: 40, track: STEER_TYRE[0] + STEER_TYRE[1] },
    sections: [{ node: "truck", pivot: [0, 0, 0] }, { node: "trailer", pivot: PIVOT }],
    maxBendDeg: 75,
  };
  const spins = ["wheel-front-left-spin", "wheel-front-right-spin"];
  for (const n of [1, 2, 3, 4]) spins.push(`wheel-rear-${n}-left`, `wheel-rear-${n}-right`);
  rollWheels(m, spins, 2 * WHEEL_R);
  return m;
}

/**
 * The reefer semi-truck from afar (lodRoad.ts truckLod): the white high-roof cab with its screen under
 * the tinted visor and the wide grille, the deflector on it, the metal tanks; the white box between its
 * metal rails with the refrigerating unit on its front wall, the frame, the pallet box and the guards.
 */
export function reeferSemiTruckLod(): MeshBuilder {
  const T = { section: 1 };
  const section: P2[] = [[-BOX_HW, BOX_Y0], [BOX_HW, BOX_Y0], [BOX_HW, BOX_Y1], [-BOX_HW, BOX_Y1]];
  const levels = [{ y: 1.36, xf: X(NOSE), hw: 1.22 }, { y: 2.15, xf: X(1.44), hw: 1.22 }, { y: 2.98, xf: X(1.32), hw: 1.18 }, { y: 3.45, xf: X(0.95), hw: 1.0 }];
  return truckLod({
    palette: truckPalette(LIVERY),
    cab: {
      body: levelCab(X(FLAP_BACK + 0.04), levels, { y: 0.4, top: 1.36, xf: X(NOSE) }, { side: [[0.4, 3.45, "cab"]], roof: "cab" }),
      windscreen: { half: 1.0, y: [2.17, 2.8] },
      sideWindows: [{ x: [X(-0.05), X(1.05)], y: [2.22, 2.82] }],
      front: [{ half: 0.7, y: [1.51, 1.89], mat: "grille" }, { half: 1.05, y: [2.82, 3.1], mat: "tint", optional: 21 }],
    },
    masses: [{
      name: "box", section: 1,
      body: sectionBody(section, X(BOX_X0) - 0.05, X(BOX_X1), { side: [[BOX_Y0, BOX_Y0 + 0.09, "alloy"], [BOX_Y0 + 0.09, BOX_Y1 - 0.07, "body"], [BOX_Y1 - 0.07, BOX_Y1, "alloy"]], roof: "body" }),
    }],
    parts: [
      blockPart("deflector", "cab", [X(-1.0), X(0.1)], [3.4, 3.87], [-0.95, 0.95]),
      blockPart("chassis", "chassis", [X(-4.4), X(-1.0)], [0.6, 1.1], [-0.55, 0.55]),
      blockPart("tanks", "alloy", [X(-2.72), X(-1.3)], [0.38, 1.05], [-1.21, 1.21]),
      blockPart("refrigerating unit", "body", [X(BOX_X1), X(BOX_X1 + 0.35)], [1.62, 3.74], [-0.9, 0.9], T),
      blockPart("underframe", "chassis", [X(BOX_X0 + 0.05), X(-1.6)], [0.85, BOX_Y0], [-0.5, 0.5], { ...T, top: false }),
      blockPart("pallet box", "trim", [X(-8.72), X(-6.36)], [0.45, 1.14], [-1.21, 1.21], { ...T, top: false }),
      blockPart("guards", "trim", [X(-12.7), X(-8.8)], [1.0, 1.13], [-1.23, 1.23], { ...T, top: false, optional: 13 }),
      blockPart("tail", "body2", [X(BOX_X0), X(BOX_X0 + 0.12)], [0.46, 1.25], [-1.2, 1.2], { ...T, top: false, optional: 14 }),
    ],
    wheels: { mat: "chassis", r: WHEEL_R, axles: [{ x: O, z: 1.2 }, { x: X(DRIVE), z: 1.225 }, ...TRAILER_AXLES.map((x) => ({ x: X(x), z: 1.24, section: 1 }))] },
    sections: { pivots: [[0, 0, 0], PIVOT], joints: [], maxBendDeg: 75 },
  }, 200);
}
