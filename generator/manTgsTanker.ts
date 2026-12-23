// The cistern semi-truck: a copper MAN TGS 18.480 4x2 tractor of the 2020 generation with a
// polished stainless tank semi-trailer on three axles (docs/models/trucks.md). Its cab is
// manTgs2020Cab.ts. Metres, +X forward, +Z right; the drawing counts `x` from the front axle,
// `O` ahead of the model's origin, so the king pin stays where the shipped model had it.
//
// Measured on assets/cistern-semi-truck/cistern-truck-1.png through the camera described in
// manTgs2020Cab.ts (the trailer at 1.31 m axle spacing, from its rims):
// - axles 0, -3.6 m; trailer -8.15, -9.46, -10.77 m; tyres 1.0 m;
// - tank barrel x -2.14 to -12.54, radius 1.12 about 2.30 m; stiffening rings every 1.235 m from
//   -4.535 back to -11.94; vapour pipes round it at -2.95 and -3.42; rail on both shoulders at 30
//   degrees; five dome boxes 3.42 to 3.66 m from x -2.9 (1.15 m long, 2 m apart), the spill rail's top 3.5;
// - hose tubes 1.48 m up from x -5.82 to -10.3; placard frames 0.40 m across at (-4.55, 2.1),
//   (-3.56, 2.1), (-6.53, 1.44), (-7.45, 1.45), (-10.65, 1.4), (-11.6, 1.4);
// - tractor skirts x -0.85 to -3.05, 0.285 to 1.03 m; mudguard top 1.10, its flap at -4.15;
// - side guard x -5.13 to -7.5, 0.445 to 0.92 m; rear cabinet x -11.5 to -13.2.
// The tail (cabinet doors, lamp bar, ladder, marker boards) follows the two rear photographs.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { blockPart, levelCab, lodTube, truckLod } from "./lodRoad.ts";
import { CAB_BACK, NOSE, manTgs2020Cab } from "./manTgs2020Cab.ts";
import { lathe } from "./manTgsMixer.ts";
import { rollWheels } from "./rolling.ts";
import { strokeText } from "./strokeFont.ts";
import { axleY, Kit, ord, truckPalette, TYRE_SIDES, type Livery, type TruckSpec } from "./truckKit.ts";
import { steeredWheels } from "./vehicleParts.ts";

/** The front axle's x in the model. */
const O = 6.2;
const DRIVE = -3.6;
const TRAILER_AXLES = [-8.15, -9.46, -10.77] as const;
const WHEEL_R = 0.508;
const STEER_TYRE: [number, number] = [0.89, 1.205];
/** The rotation point: the king pin, on the fifth wheel's top, on the centre line. */
const PIN = -3.1;
const PIVOT: Vec3 = [O + PIN, 1.15, 0];
/** How far from the king pin the tractor's tail reaches below the fifth wheel's top, with a margin: what hangs that low on the trailer stays outside. */
const SWING = 1.95;

/** Copper all over; `body` is the polished tank, `body2` its rings, `art` the blue-grey front head, `art2` the navy visor, `canvas` the number plate's blue, `load` the reflective boards. */
const LIVERY: Livery = {
  cab: "#bd7a58", body: "#cfd4da", body2: "#5a6169", bumper: "#3a3c40", grille: "#101113", chassis: "#26272a",
  art: "#8ea3b4", art2: "#141a2a", canvas: "#1c4f9c", load: "#e0a51e", rim: "#dfe1e4",
};
/** What the kit's drawing context asks for: the cab and the bodies are this module's own. */
const SPEC: TruckSpec = {
  livery: LIVERY,
  cab: { kind: "cabover", length: NOSE - CAB_BACK, width: 2.24, floor: 1.2, top: 3.28, screen: [1.96, 2.86], rake: 0.2, grille: "none", lamps: "rect", mirrors: "arm" },
  chassis: { length: 6, wheel: WHEEL_R, frame: 1.0, axles: [{ at: NOSE, steer: true }, { at: NOSE - DRIVE, drive: true }] },
  body: { kind: "tank", from: 2.4, to: 6, floor: 1.15, top: 3.66 },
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
/** A black guard over the wheel at x, its outer edge in `edge`: a sheet thickening from its hidden inner side to that edge. */
function guard(k: Kit, edge: string, x: number, y: number, ro: number, ri: number, a0: number, a1: number, n: number, s: number, za: number, zb: number): void {
  const o = arcPts(x, y, ro, a0, a1, n);
  const u = arcPts(x, y, ri, a0, a1, n);
  const P = (p: P2, z: number): Vec3 => [p[0], p[1], s * z];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [o[i]!, o[i + 1]!, u[i + 1]!, u[i]!];
    const [nx, ny] = [a[0] + b[0] - 2 * X(x), a[1] + b[1] - 2 * y];
    k.m.facets("trim", [P(a, za), P(b, za), P(b, zb), P(a, za), P(b, zb), P(a, zb)], [nx, ny, 0]);
    k.m.facets("trim", [P(a, za), P(b, za), P(c, zb), P(a, za), P(c, zb), P(d, zb)], [-nx, -ny, 0]);
    k.m.facets(edge, [P(a, zb), P(b, zb), P(c, zb), P(a, zb), P(c, zb), P(d, zb)], [0, 0, s]);
  }
  for (const i of [0, n]) k.m.facets("trim", [P(o[i]!, za), P(o[i]!, zb), P(u[i]!, zb)], [0, -1, 0]);
}
/** A convex plate in the side plane, |z| from `za` to `zb`, on side `s`. */
function web(k: Kit, mat: string, s: number, pts: ReadonlyArray<readonly [number, number]>, za: number, zb: number): void {
  k.slab(mat, pts.map(([x, y]): Vec3 => [X(x), y, s * zb]), [0, 0, -s * (zb - za)]);
}
/** A flat marking on the plane |z| = z of side `s`. */
function sideMark(k: Kit, mat: string, s: number, z: number, pts: ReadonlyArray<readonly [number, number]>): void {
  const v = pts.map(([x, y]): Vec3 => [X(x), y, s * z]);
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < v.length; i++) tris.push(v[0]!, v[i]!, v[i + 1]!);
  k.m.facets(mat, tris, [0, 0, s]);
}

// --- the tractor ------------------------------------------------------------------------------

function chassis(k: Kit): void {
  const ay = axleY(WHEEL_R);
  k.m.scope("frame", () => {
    k.pair("chassis", X(-4.45), X(1.15), 0.7, 0.98, 0.37, 0.46);
    k.blk("chassis", X(-0.75), X(1.15), 0.5, 1.08, -0.52, 0.52); // the engine, clear of the wheels at lock
    for (const x of [-2.4, -4.2]) k.blk("chassis", X(x) - 0.06, X(x) + 0.06, 0.74, 0.95, -0.38, 0.38);
    k.m.scope("fifth wheel", () => {
      for (const s of [-1, 1]) web(k, "chassis", s, [[PIN - 0.32, 0.96], [PIN + 0.32, 0.96], [PIN + 0.14, 1.09], [PIN - 0.14, 1.09]], 0.4, 0.5);
      k.blk("chassis", X(PIN - 0.5), X(PIN + 0.45), 0.97, 1.02, -0.5, 0.5);
      k.m.prism("trim", ngon(16, 0.46, Math.PI / 16, X(PIN), 0), 1.07, PIVOT[1]);
      const ramp: Ring = [[X(PIN - 0.36), 1.08], [X(PIN - 0.36), 1.145], [X(PIN - 0.62), 1.06], [X(PIN - 0.62), 1.02]];
      for (const s of [-1, 1]) k.m.sweep("trim", "z", ramp, s * 0.1, ramp, s * 0.33);
    });
  });
  k.m.scope("springs and axles", () => {
    k.blk("chassis", X(0) - 0.08, X(0) + 0.08, ay - 0.115, ay + 0.04, -0.8, 0.8);
    for (const s of [-1, 1]) {
      across(k, "chassis", s, -0.7, 0.7, 0.6, 0.68, 0.5, 0.585);
      // the drive axle's bellows and its rod
      k.cylY("rubber", X(DRIVE + 0.42), s * 0.62, 0.52, 0.86, 0.14, 8);
      across(k, "chassis", s, DRIVE - 0.55, DRIVE + 0.55, ay - 0.06, ay + 0.06, 0.53, 0.6);
    }
    k.cylZ("chassis", X(DRIVE), ay, -0.6, 0.6, 0.11, 8);
    k.cylX("chassis", X(DRIVE) - 0.3, X(DRIVE) + 0.28, ay, 0, 0.23, 10);
    k.rod("steel", [X(-0.7), 0.72, 0], [X(DRIVE + 0.25), ay + 0.05, 0], 0.055, 6);
  });
  for (const s of [-1, 1]) k.m.scope(s > 0 ? "right skirt" : "left skirt", () => {
    // the tanks behind the skirt, their black cover running into the mudguard
    across(k, "trim", s, -3.0, -0.9, 0.3, 1.0, 0.6, 1.12);
    const cover: Ring = [[s * 0.6, 0.99], [s * 1.19, 0.99], [s * 1.16, 1.06], [s * 1.02, 1.095], [s * 0.6, 1.095]];
    k.m.sweep("trim", "x", cover, X(-3.08), cover, X(-0.84));
    // the painted skirt: its upright face, the flank leaning in under the cover, the dark foot
    const shell: Ring = [[s * 1.1, 0.29], [s * 1.195, 0.29], [s * 1.225, 0.4], [s * 1.225, 0.92], [s * 1.195, 1.02], [s * 1.1, 1.02]];
    k.m.sweep("cab", "x", shell, X(-3.03), shell, X(-0.96));
    across(k, "trim", s, -3.03, -0.96, 0.235, 0.292, 1.08, 1.2);
    // its pressed lines, MAN, the two side lamps
    const fold = (a: P2, b: P2, w: number): void => sideMark(k, "body2", s, 1.229, [a, b, [b[0], b[1] + w], [a[0], a[1] + w]]);
    fold([-2.95, 0.8], [-1.72, 0.6], 0.009);
    fold([-1.72, 0.6], [-1.42, 0.42], 0.009);
    fold([-2.95, 0.34], [-1.42, 0.42], 0.007);
    fold([-3.02, 0.915], [-0.97, 0.915], 0.007);
    k.m.facets("body2", strokeText("MAN", X(s > 0 ? -2.13 : -1.68), 0.53, 0.075, 0.12, 0.045, s < 0, 0.012).map(([a, b]): Vec3 => [a, b, s * 1.23]), [0, 0, s]);
    for (const x of [-2.8, -1.15]) across(k, "marker", s, x - 0.05, x + 0.05, 0.935, 0.975, 1.19, 1.236);
    // the painted panel behind the front wheel with its two black grips
    const post: Ring = [[s * 0.95, 0.29], [s * 1.2, 0.29], [s * 1.225, 0.4], [s * 1.225, 0.99], [s * 1.2, 1.03], [s * 0.95, 1.03]];
    k.m.sweep("cab", "x", post, X(-0.92), post, X(-0.7));
    for (const [y0, y1] of [[0.64, 0.79], [0.83, 0.97]] as Array<[number, number]>) across(k, "trim", s, -1.0, -0.74, y0, y1, 1.18, 1.25);
    // the mudguard round the drive wheels, its flap
    guard(k, "trim", DRIVE, ay, 0.61, 0.57, 8, 170, 8, s, 0.56, 1.217);
    across(k, "trim", s, DRIVE - 0.62, DRIVE - 0.57, 0.16, 0.66, 0.6, 1.22);
  });
  k.m.scope("tail", () => {
    k.blk("chassis", X(-4.5), X(-4.42), 0.68, 0.98, -0.5, 0.5);
    k.blk("trim", X(-4.52), X(-4.43), 0.62, 0.78, -1.02, 1.02);
    for (const s of [-1, 1]) {
      k.endPanel("lampTail", -1, X(-4.52), ...ord(s * 0.78, s * 1.0), 0.64, 0.76, 0.01, 0.02);
      k.endPanel("lampAmber", -1, X(-4.52), ...ord(s * 0.62, s * 0.76), 0.64, 0.76, 0.01, 0.02);
    }
    // the deck plate and the coiled lines behind the cab
    k.blk("steel", X(-2.3), X(-0.95), 0.985, 1.005, -0.36, 0.36);
    k.blk("trim", X(-0.98), X(-0.86), 1.05, 2.3, -0.42, 0.42);
    for (const z of [-0.2, 0, 0.2]) {
      k.rod(z === 0 ? "canvas" : "reflector", [X(-0.98), 1.7, z], [X(-1.2), 1.32, z], 0.022, 4);
      k.rod(z === 0 ? "canvas" : "reflector", [X(-1.2), 1.33, z], [X(-0.98), 1.12, z], 0.022, 4);
    }
    k.cylY("steel", X(-0.93), 0.72, 1.05, 1.9, 0.085, 8); // the air intake's stack
  });
}

// --- the tank ---------------------------------------------------------------------------------

const TANK_R = 1.12;
const TANK_Y = 2.3;
const TANK_X1 = -2.14;
const TANK_X0 = -12.54;
const SIDES = 24;
/** A dished end: [metres beyond the barrel, share of the radius]. */
const DISH: ReadonlyArray<readonly [number, number]> = [[0, 1], [0.12, 0.93], [0.245, 0.68], [0.315, 0.35]];
const RINGS = [-4.535, -5.77, -7.005, -8.24, -9.475, -10.71, -11.94] as const;

/** A point round the tank: x, `r` from its axis, `a` degrees up from the right (s 1) or left side. */
function round(x: number, r: number, a: number, s = 1): Vec3 {
  const f = (a * Math.PI) / 180;
  return [X(x), TANK_Y + r * Math.sin(f), s * r * Math.cos(f)];
}

/** A band of the tank between two rings [x, r], facing out, its underside from the waist down in `below`, left out under the frame below `foot` of the radius. */
function tankBand(m: MeshBuilder, mat: string, p: readonly [number, number], q: readonly [number, number], below = mat, foot = 2): void {
  for (let i = 0; i < SIDES; i++) {
    const [a, b] = [((i - 0.5) * 360) / SIDES, ((i + 0.5) * 360) / SIDES];
    const h = (((a + b) / 2) * Math.PI) / 180;
    if (-Math.sin(h) > foot) continue;
    // outwards: square to the slope between the two rings
    const ahead = p[0] >= q[0] ? 1 : -1;
    const out: Vec3 = [ahead * (q[1] - p[1]), ahead * (p[0] - q[0]) * Math.sin(h), ahead * (p[0] - q[0]) * Math.cos(h)];
    const [A, B, C, D] = [round(p[0], p[1], a), round(p[0], p[1], b), round(q[0], q[1], b), round(q[0], q[1], a)];
    m.facets(Math.sin(h) < -0.05 ? below : mat, [A, B, C, A, C, D], out);
  }
}

/** A dished end from the barrel's end at x, bulging towards `e`. */
function tankHead(m: MeshBuilder, mat: string, x: number, e: number): void {
  for (let i = 0; i + 1 < DISH.length; i++) {
    const [a, b] = [DISH[i]!, DISH[i + 1]!];
    if (e > 0) tankBand(m, mat, [x + b[0], b[1] * TANK_R], [x + a[0], a[1] * TANK_R]);
    else tankBand(m, mat, [x - a[0], a[1] * TANK_R], [x - b[0], b[1] * TANK_R]);
  }
  const [d, f] = DISH[DISH.length - 1]!;
  const tris: Vec3[] = [];
  for (let i = 0; i < SIDES; i++) tris.push([X(x + e * (d + 0.02)), TANK_Y, 0], round(x + e * d, f * TANK_R, ((i - 0.5) * 360) / SIDES), round(x + e * d, f * TANK_R, ((i + 0.5) * 360) / SIDES));
  m.facets(mat, tris, [e, 0, 0]);
}

function tank(k: Kit): void {
  const m = k.m;
  m.scope("tank", () => {
    // polished: it mirrors the sky above its waist and the dark ground below it
    tankBand(m, "body", [TANK_X1, TANK_R], [TANK_X0, TANK_R], "steel");
    m.scope("front head", () => tankHead(m, "art", TANK_X1, 1));
    m.scope("rear head", () => tankHead(m, "body", TANK_X0, -1));
    m.scope("rings", () => {
      // flat straps, one-sided; the outermost two are the seams where the heads are welded on
      for (const x of [TANK_X1 - 0.03, ...RINGS, TANK_X0 + 0.03]) tankBand(m, "body2", [x + 0.024, TANK_R + 0.008], [x - 0.024, TANK_R + 0.008], "body2", 0.92);
    });
  });
  m.scope("shoulder rails", () => {
    for (const s of [-1, 1]) {
      k.rod("steel", round(-2.2, TANK_R + 0.08, 29, s), round(-12.68, TANK_R + 0.08, 29, s), 0.016, 4);
      k.rod("steel", round(-2.2, TANK_R + 0.045, 24.5, s), round(-12.62, TANK_R + 0.045, 24.5, s), 0.012, 4);
      for (const x of [-2.3, ...RINGS, -12.5]) k.m.rod("steel", round(x, TANK_R - 0.01, 24, s), round(x, TANK_R + 0.085, 29.5, s), 0.013, 3, false);
    }
  });
  m.scope("vapour pipes", () => {
    // two bright pipes round the right side from the spill rail down to the valves
    for (const [x, r, top] of [[-3.42, 0.042, 72], [-2.95, 0.03, 66]] as Array<[number, number, number]>) {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const [a, b] = [top - ((top + 36) * i) / n, top - ((top + 36) * (i + 1)) / n];
        k.m.rod("chrome", round(x, TANK_R + 0.06, a + 0.6), round(x, TANK_R + 0.06, b - 0.6), r, 5, false);
      }
      k.rod("chrome", round(x, TANK_R + 0.06, -35.5), [X(x + 0.32), 1.44, 1.0], r, 5);
      k.cylZ("steel", X(x + 0.34), 1.44, 0.9, 1.13, 0.055, 6);
    }
    k.rod("reflector", [X(-2.75), 1.51, 1.02], [X(-2.6), 1.6, 1.02], 0.014, 4);
    k.cylX("chrome", X(-3.3), X(-2.02), 1.44, 1.0, 0.045, 6);
    k.cylX("steel", X(-2.03), X(-1.96), 1.44, 1.0, 0.085, 8);
    // along the spill rail to the last dome box
    k.rod("chrome", [X(-3.42), 3.475, 0.42], [X(-3.42), 3.5, 0.57], 0.045, 6);
    k.cylX("chrome", X(-10.4), X(-3.38), 3.5, 0.565, 0.042, 6);
  });
}

/** The spill rails and the plates between them, five dome boxes with ribbed lids and clamps, the walkway behind them. */
function tankTop(k: Kit): void {
  k.m.scope("spill rails", () => {
    for (const s of [-1, 1]) {
      across(k, "steel", s, -12.35, -2.6, 3.24, 3.47, 0.47, 0.5);
      across(k, "alloy", s, -12.35, -2.6, 3.46, 3.485, 0.44, 0.53);
    }
    k.blk("hub", X(-12.34), X(-2.61), 3.39, 3.425, -0.47, 0.47);
    for (const x of [-12.345, -2.635]) k.blk("steel", X(x), X(x) + 0.03, 3.3, 3.47, -0.47, 0.47);
    k.rod("alloy", [X(-12.2), 3.5, -0.565], [X(-3.0), 3.5, -0.565], 0.03, 5);
  });
  k.m.scope("dome boxes", () => {
    for (let i = 0; i < 5; i++) {
      const x = -3.47 - i * 1.95;
      k.blk("steel", X(x - 0.56), X(x + 0.56), 3.42, 3.625, -0.4, 0.4);
      k.blk("alloy", X(x - 0.6), X(x + 0.6), 3.62, 3.655, -0.44, 0.44);
      for (const s of [-1, 1]) for (const e of [-0.4, 0.4]) sideMark(k, "hub", s, 0.445, [[x + e - 0.035, 3.61], [x + e + 0.035, 3.61], [x + e + 0.035, 3.66], [x + e - 0.035, 3.66]]);
    }
  });
}

/** A blank placard folded in its frame: a square on its corner on the plane |z| = z. */
function placard(k: Kit, s: number, x: number, y: number, z: number): void {
  const d = 0.2;
  const ring = (r: number): P2[] => [[x - r, y], [x, y - r], [x + r, y], [x, y + r]];
  k.slab("steel", ring(d).map(([a, b]): Vec3 => [X(a), b, s * z]), [0, 0, -s * 0.02]);
  sideMark(k, "alloy", s, z + 0.004, ring(d - 0.025));
}

function underframe(k: Kit): void {
  const m = k.m;
  m.scope("king pin plate", () => {
    k.blk("chassis", X(-4.35), X(-2.35), 1.16, 1.215, -0.62, 0.62);
    m.prism("steel", ngon(8, 0.045, 0, X(PIN), 0), 1.08, 1.165);
    // the wings that carry the barrel's front on the plate
    for (const s of [-1, 1]) for (const x of [-2.45, -4.3]) k.slab("chassis", [[X(x), 1.2, s * 0.3], [X(x), 1.2, s * 0.62], [X(x), 1.5, s * 0.84], [X(x), 1.4, s * 0.58]], [0.04, 0, 0]);
    k.pair("chassis", X(-4.35), X(-2.35), 1.2, 1.34, 0.5, 0.56);
  });
  m.scope("subframe", () => {
    k.pair("chassis", X(-12.9), X(-5.15), 0.86, 1.13, 0.4, 0.5);
    k.pair("chassis", X(-12.9), X(-5.15), 1.12, 1.24, 0.34, 0.54);
    for (const x of [-5.3, -7.4, -8.8, -10.1, -12.6]) k.blk("chassis", X(x) - 0.05, X(x) + 0.05, 0.9, 1.17, -0.41, 0.41);
    // the cradles under the barrel
    for (const s of [-1, 1]) for (const x of [-5.4, -7.3, -8.8, -10.12, -12.0]) k.slab("chassis", [[X(x), 1.16, s * 0.34], [X(x), 1.16, s * 0.78], [X(x), 1.62, s * 0.96], [X(x), 1.32, s * 0.55]], [0.05, 0, 0]);
  });
  m.scope("landing gear", () => {
    const x = PIN - SWING - 0.2;
    for (const s of [-1, 1]) {
      across(k, "steel", s, x - 0.075, x + 0.075, 0.42, 1.14, 0.62, 0.76);
      across(k, "alloy", s, x - 0.055, x + 0.055, 0.2, 0.44, 0.635, 0.745);
      across(k, "chassis", s, x - 0.14, x + 0.14, 0.14, 0.2, 0.58, 0.8);
      across(k, "chassis", s, x - 0.1, x + 0.1, 0.94, 1.12, 0.48, 0.63);
      k.rod("chassis", [X(x), 0.6, s * 0.7], [X(x - 0.7), 0.98, s * 0.47], 0.03, 5);
    }
    k.rod("steel", [X(x), 0.78, -0.63], [X(x), 0.78, 0.63], 0.028, 6);
    k.rod("steel", [X(x), 0.82, 0.75], [X(x), 0.82, 1.0], 0.018, 4);
  });
  m.scope("hose tubes", () => {
    for (const s of [-1, 1]) {
      // the long one with its flared, capped mouth, a shorter one over it
      const [y, z] = [1.47, s * 1.0];
      k.cylX("chrome", X(-10.25), X(-5.95), y, z, 0.098, 8);
      k.cylX("steel", X(-5.96), X(-5.82), y, z, 0.115, 8);
      k.m.facets("hub", [1, 2, 3, 4, 5, 6].flatMap((i): Vec3[] => [0, i, i + 1].map((q): Vec3 => [X(-5.815), y + 0.088 * Math.sin((q * Math.PI) / 4), z + 0.088 * Math.cos((q * Math.PI) / 4)])), [1, 0, 0]);
      k.cylX("chrome", X(-9.3), X(-5.08), 1.68, s * 1.06, 0.062, 6);
      for (const x of [-6.3, -8.2, -10.1]) across(k, "chassis", s, x - 0.03, x + 0.03, 1.18, 1.37, 0.5, 1.08);
      // the thin heating line below, the plate box over the guard's post
      k.rod("steel", [X(-5.5), 1.27, s * 1.08], [X(-2.6), 1.36, s * 1.0], 0.025, 4);
      across(k, "steel", s, -3.86, -3.64, 1.33, 1.64, 0.9, 1.08);
    }
  });
  m.scope("placards", () => {
    for (const s of [-1, 1]) {
      for (const [x, y, z] of [[-4.5, 2.09, 1.14], [-3.7, 2.09, 1.14], [-7.42, 1.44, 1.115], [-6.52, 1.44, 1.115], [-11.6, 1.42, 1.115], [-10.75, 1.42, 1.115]] as Array<[number, number, number]>) placard(k, s, x, y, z);
    }
  });
  m.scope("side guards", () => {
    for (const s of [-1, 1]) {
      across(k, "alloy", s, -7.46, -5.28, 0.8, 0.93, 1.175, 1.215);
      across(k, "alloy", s, -7.46, -5.28, 0.445, 0.56, 1.175, 1.215);
      // the broad front post, rounded outwards
      const post: Ring = [[X(-5.32), s * 1.217], [X(-5.17), s * 1.217], [X(-5.12), s * 1.18], [X(-5.12), s * 1.1], [X(-5.32), s * 1.1]];
      if (s < 0) post.reverse();
      m.prism("alloy", post, 0.43, 0.94);
      m.cap("alloy", post, 0.43, false);
      for (const x of [-7.4, -6.45]) across(k, "steel", s, x - 0.05, x + 0.05, 0.46, 0.92, 1.14, 1.176);
      for (const x of [-7.3, -5.35]) across(k, "chassis", s, x - 0.035, x + 0.035, 0.84, 0.9, 0.49, 1.15);
      across(k, "marker", s, -5.62, -5.54, 0.97, 1.03, 1.12, 1.2);
    }
    // what stands behind them: the pump and its motor on the right, a locker on the left, the air tanks
    k.blk("steel", X(-6.35), X(-5.75), 0.5, 1.02, 0.62, 1.02);
    k.cylZ("hub", X(-6.05), 0.76, 1.01, 1.07, 0.15, 10);
    k.blk("chassis", X(-7.15), X(-6.45), 0.46, 1.0, 0.56, 0.98);
    k.blk("steel", X(-7.0), X(-5.75), 0.47, 1.06, -1.05, -0.56);
    k.blk("hub", X(-6.4), X(-6.36), 0.5, 1.03, -1.056, -1.04);
    k.cylX("chassis", X(-7.35), X(-5.6), 0.62, 0, 0.17, 8);
    k.rod("steel", [X(-5.6), 0.8, 0.8], [X(-4.75), 1.3, 0.62], 0.05, 6);
  });
}

function runningGear(k: Kit): void {
  const ay = axleY(WHEEL_R);
  TRAILER_AXLES.forEach((x, i) => k.m.scope(`axle ${i + 1}`, () => {
    k.cylZ("chassis", X(x), ay, -0.82, 0.82, 0.08, 6);
    for (const s of [-1, 1]) {
      // the hanger, the trailing arm over the beam, the bellows, the brake drum
      web(k, "chassis", s, [[x + 0.42, 0.88], [x + 0.36, 0.5], [x + 0.5, 0.5], [x + 0.6, 0.88]], 0.41, 0.53);
      web(k, "chassis", s, [[x - 0.45, ay + 0.0], [x + 0.46, ay + 0.03], [x + 0.46, ay + 0.13], [x - 0.45, ay + 0.1]], 0.42, 0.52);
      k.cylY("rubber", X(x - 0.33), s * 0.47, ay + 0.09, 0.87, 0.13, 6);
      k.cylZ("chassis", X(x), ay, ...ord(s * 0.62, s * 0.84), 0.21, 6);
      // a black guard over each wheel, its bright edge, its stay
      guard(k, "alloy", x, ay, 0.615, 0.588, 4, 176, 7, s, 0.78, 1.225);
      across(k, "chassis", s, x - 0.03, x + 0.03, 1.09, 1.125, 0.5, 0.86);
      wheel(k, X(x), ...ord(s * 0.835, s * 1.205), s, `wheel-rear-${i + 2}-${s < 0 ? "left" : "right"}`, "trailer");
    }
  }));
  for (const s of [-1, 1]) across(k, "trim", s, -11.42, -11.385, 0.2, 0.62, 0.82, 1.22);
}

function tail(k: Kit): void {
  const m = k.m;
  const xr = X(-13.2);
  const mark = (mat: string, z0: number, z1: number, y0: number, y1: number, by: number): void =>
    m.facets(mat, [[xr - by, y0, z0], [xr - by, y0, z1], [xr - by, y1, z1], [xr - by, y0, z0], [xr - by, y1, z1], [xr - by, y1, z0]], [-1, 0, 0]);
  m.scope("rear cabinet", () => {
    // a steel locker across the tail: its front raked under the tank, three doors behind
    const side: Ring = [[xr, 0.54], [X(-11.72), 0.54], [X(-11.55), 0.7], [X(-11.55), 0.98], [xr, 1.08]];
    m.sweep("steel", "z", side, -1.2, side, 1.2);
    for (const s of [-1, 1]) {
      sideMark(k, "alloy", s, 1.204, [[-13.14, 0.6], [-11.75, 0.6], [-11.62, 0.72], [-11.62, 0.94], [-13.14, 1.03]]);
      sideMark(k, "hub", s, 1.207, [[-12.42, 0.61], [-12.405, 0.61], [-12.405, 0.98], [-12.42, 0.98]]);
    }
    for (const z of [-0.4, 0.4]) mark("hub", z - 0.008, z + 0.008, 0.56, 1.06, 0.004);
    mark("hub", -1.18, 1.18, 1.045, 1.055, 0.004);
    for (const z of [-0.52, -0.28, 0.52]) {
      k.blk("chrome", xr - 0.03, xr, 0.74, 0.86, z - 0.025, z + 0.025);
      for (let i = 0; i < 3; i++) mark("hub", z * 1.05 - 0.09, z * 1.05 + 0.09, 0.95 + i * 0.026, 0.962 + i * 0.026, 0.006);
    }
    // the striped boards at the edges, the triangles, the plain orange plate, the number plate
    for (const s of [-1, 1]) {
      const [z0, z1] = ord(s * 1.05, s * 1.18);
      mark("reflector", z0, z1, 0.57, 1.03, 0.005);
      mark("load", z0 + 0.025, z1 - 0.025, 0.595, 1.005, 0.009);
      m.facets("reflector", [[xr - 0.006, 0.6, s * 0.74], [xr - 0.006, 0.6, s * 0.92], [xr - 0.006, 0.75, s * 0.83]], [-1, 0, 0]);
    }
    k.endPanel("marker", -1, xr, -0.2, 0.2, 0.7, 0.98, 0.014, 0.014);
    mark("seam", -0.2, 0.2, 0.832, 0.848, 0.018);
    k.blk("trim", xr - 0.02, xr, 0.58, 0.69, 0.46, 0.99);
    mark("plate", 0.47, 0.98, 0.59, 0.68, 0.024);
  });
  m.scope("lamp bar", () => {
    k.blk("steel", xr - 0.12, xr + 0.02, 0.4, 0.52, -1.22, 1.22);
    k.blk("chassis", xr + 0.01, xr + 0.3, 0.48, 0.535, -0.6, 0.6);
    k.blk("trim", xr - 0.13, xr + 0.012, 0.375, 0.402, -1.2, 1.2);
    for (const s of [-1, 1]) {
      const lamp = (mat: string, a: number, b: number): void => k.endPanel(mat, -1, xr - 0.12, ...ord(s * a, s * b), 0.415, 0.505, 0.012, 0.02);
      lamp("lampAmber", 1.07, 1.19);
      lamp("lampTail", 0.92, 1.06);
      lamp("plate", 0.85, 0.91);
      lamp("reflector", 0.74, 0.84);
      across(k, "trim", s, -13.05, -13.02, 0.2, 0.55, 0.78, 1.18);
    }
    // four marker lamps high on the head
    for (const z of [-0.3, 0.3]) k.blk("reflector", X(TANK_X0 - 0.2), X(TANK_X0 - 0.12), 3.13, 3.18, z - 0.07, z + 0.07);
  });
  m.scope("ladder", () => {
    // from the cabinet's top over the head to the walkway, a grab hoop halfway
    const [za, zb] = [0.36, 0.76];
    const rail: P2[] = [[-13.12, 1.05], [-13.12, 2.95], [-12.92, 3.5], [-12.3, 3.55]];
    for (const z of [za, zb]) for (let i = 0; i + 1 < rail.length; i++) k.m.rod("alloy", [X(rail[i]![0]), rail[i]![1], z], [X(rail[i + 1]![0]), rail[i + 1]![1], z], 0.022, 4, false);
    for (let i = 0; i < 7; i++) k.m.rod("alloy", [X(-13.12), 1.3 + i * 0.27, za], [X(-13.12), 1.3 + i * 0.27, zb], 0.018, 4, false);
    for (const z of [za - 0.05, zb + 0.05]) {
      k.m.rod("steel", [X(-13.15), 1.75, z], [X(-13.15), 2.25, z], 0.018, 4, false);
      k.m.rod("steel", [X(-13.12), 2.6, z > 0.5 ? zb : za], [X(-12.72), 2.6, z > 0.5 ? zb : za], 0.018, 4, false);
    }
    k.m.rod("steel", [X(-13.15), 2.25, za - 0.05], [X(-13.15), 2.25, zb + 0.05], 0.018, 4, false);
  });
}

// --- the wheels -------------------------------------------------------------------------------

/**
 * A wheel: the tyre, and in it as a rolling part the polished rim: a steered wheel's cone with ten
 * oval holes round its proud ring of nuts, a drive wheel's deep bright dish, a trailer wheel's rim
 * with its hub standing out of it.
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
      ? [{ d: W - 0.01, r: 0.31, mat: "alloy" }, { d: W - 0.028, r: 0.28, mat: "chrome" }, { d: W + 0.008, r: 0.192, mat: "rim" }, { d: W + 0.018, r: 0.18, mat: "chrome" }, { d: W + 0.018, r: 0.1, mat: "rim" }, { d: W - 0.04, r: 0.09, mat: "hub" }, { d: W - 0.04, r: 0, mat: "seam" }]
      : kind === "drive"
        ? [{ d: W - 0.006, r: 0.312, mat: "alloy" }, { d: W - 0.025, r: 0.285, mat: "chrome" }, { d: W - 0.16, r: 0.255, mat: "alloy" }, { d: W - 0.135, r: 0.115, mat: "rim" }, { d: W - 0.05, r: 0.1, mat: "hub" }, { d: W - 0.05, r: 0, mat: "hub" }]
        : [{ d: W - 0.006, r: 0.312, mat: "alloy" }, { d: W - 0.065, r: 0.2, mat: "rim" }, { d: W + 0.012, r: 0.105, mat: "steel" }, { d: W + 0.02, r: 0, mat: "rim" }];
    lathe(k, x, ay, zi, s, rows, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const b = a + Math.PI / 10;
      if (kind === "steer") hole(0.274, W - 0.019, 0.204, W + 0.006, b, 0.16);
      else if (kind === "drive") hole(0.243, W - 0.152, 0.19, W - 0.143, b, 0.14);
      if (kind === "drive") continue;
      // the ring of nuts
      const [rn, dn, h] = kind === "steer" ? [0.142, W + 0.018, 0.018] : [0.165, W - 0.037, 0.05];
      const foot = Array.from({ length: 3 }, (_, j): Vec3 => {
        const f = a + (j * 2 * Math.PI) / 3;
        return [x + rn * Math.cos(a) + 0.021 * Math.cos(f), ay + rn * Math.sin(a) + 0.021 * Math.sin(f), zi + s * (dn - 0.002)];
      });
      foot.forEach((v, j) => k.m.facets(kind === "steer" ? "hub" : "chrome", [v, foot[(j + 1) % 3]!, [x + rn * Math.cos(a), ay + rn * Math.sin(a), zi + s * (dn + h)]], [0, 0, s]));
    }
  });
}

/** The cistern semi-truck: the tractor and its trailer about the king pin, two steered wheels, every outer wheel rolling. */
export function cisternSemiTruck(): MeshBuilder {
  const k = new Kit(SPEC);
  const m = k.m;
  m.part("truck", [0, 0, 0], () => {
    m.scope("cab", () => manTgs2020Cab(k, O));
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
    tank(k);
    m.scope("top", () => tankTop(k));
    m.scope("underframe", () => underframe(k));
    m.scope("running gear", () => runningGear(k));
    m.scope("rear", () => tail(k));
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
 * The cistern semi-truck from afar (lodRoad.ts truckLod): the raked copper cab with its screen under
 * the dark visor and the black grille, the skirts; the bright tank with its blue-grey front head, the
 * dome boxes, the subframe, the guards and the rear cabinet.
 */
export function cisternSemiTruckLod(): MeshBuilder {
  const T = { section: 1 };
  const levels = [{ y: 1.12, xf: X(NOSE), hw: 1.12 }, { y: 1.9, xf: X(1.42), hw: 1.12 }, { y: 3.05, xf: X(1.08), hw: 1.02 }, { y: 3.26, xf: X(0.75), hw: 0.86 }];
  return truckLod({
    palette: truckPalette(LIVERY),
    cab: {
      body: levelCab(X(CAB_BACK), levels, { y: 0.28, top: 1.12, xf: X(1.46) }, { side: [[0.28, 3.26, "cab"]], roof: "cab" }),
      windscreen: { half: 0.92, y: [1.92, 2.7] },
      sideWindows: [{ x: [X(-0.1), X(1.05)], y: [2.1, 2.67] }],
      front: [{ half: 0.95, y: [2.72, 2.95], mat: "art2", optional: 21 }, { half: 0.66, y: [0.75, 1.58], mat: "grille" }],
    },
    parts: [
      blockPart("chassis", "chassis", [X(-4.5), X(-0.8)], [0.5, 1.09], [-1.0, 1.0]),
      blockPart("skirts", "cab", [X(-3.05), X(-0.79)], [0.29, 1.03], [-1.22, 1.22]),
      { ...T, draw: (m) => m.scope("tank", () => lodTube(m, "body", [[X(TANK_X1), TANK_R, TANK_Y], [X(TANK_X0), TANK_R, TANK_Y]], 8, ["cone", "cone"], 0.33)) },
      blockPart("dome boxes", "steel", [X(-12.2), X(-2.9)], [3.3, 3.62], [-0.42, 0.42], { ...T, optional: 16 }),
      blockPart("subframe", "chassis", [X(-11.6), X(-5.3)], [0.86, 1.3], [-0.6, 0.6], T),
      blockPart("side guards", "alloy", [X(-7.46), X(-5.15)], [0.45, 0.93], [-1.21, 1.21], { ...T, optional: 13 }),
      blockPart("rear cabinet", "steel", [X(-13.2), X(-11.6)], [0.42, 1.05], [-1.2, 1.2], T),
    ],
    wheels: { mat: "chassis", r: WHEEL_R, axles: [{ x: O, z: 1.24 }, { x: X(DRIVE), z: 1.25 }, ...TRAILER_AXLES.map((x) => ({ x: X(x), z: 1.24, section: 1 }))] },
    sections: { pivots: [[0, 0, 0], PIVOT], joints: [], maxBendDeg: 75 },
  }, 200);
}
