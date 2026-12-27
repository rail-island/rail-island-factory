// The running gear of the Alishan Shay (alishanShay.ts): two four-wheel trucks and the geared
// drive along the right side. Three vertical cylinders turn a crankshaft that lies along the
// engine; universal joints and square slip shafts carry it to the two trucks, whose line shafts
// turn a bevel pinion behind each axle, in mesh with a ring gear on the wheel's outer face.
//
// The wheels stand on the game's 1,435 mm track, not on 762 mm: tyres |z| 0.70 to 0.81 over the
// rail heads. The ring gears, the line shaft and with it the whole engine move out by the same
// amount, to a shaft at z 0.97 (0.69 on the real engine).
//
// The "running" clip (docs/models/animation.md) is one turn of the crankshaft. The wheels turn
// PINION / RING of a turn in it, a whole number of their 38 teeth, so everything that turns with a
// wheel repeats 38 or 19 times round and the loop closes on itself.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import type { Steam } from "./steamParts.ts";
import { RUNNING_CLIP, RUNNING_SPEED } from "./steamGear.ts";
import { peg, sidePlate, stud } from "./alishanShayParts.ts";

/** The trucks' axles behind the front beam: 50 in in a truck, 24 ft 4 in over all. */
export const TRUCKS: ReadonlyArray<readonly [number, number]> = [[0.66, 1.93], [6.807, 8.077]];
/** 27 1/2 in wheels. */
export const WHEEL_R = 0.349;
/**
 * The teeth of pinion and ring gear. The ratio is worked out from the Lima catalogue, not read
 * off a drawing: 12,200 lb of tractive effort from three 8 x 10 in cylinders at 160 lb and 29 in
 * wheels needs a gearing of 2.71; 38 to 14 gives it.
 */
export const RING = 38;
export const PINION = 14;
export const SHAFT_Z = 0.97;
export const AXLE_Y = WHEEL_R * Math.cos((2 * Math.PI) / RING);
/** The three engines along the shaft, their crank throw (10 in stroke) and connecting rods. */
export const ENGINES = [3.72, 4.17, 4.62] as const;
export const THROW = 0.127;
export const ROD_L = 0.62;
/** The universal joints: front truck, crankshaft front, crankshaft rear, rear truck. */
export const JOINTS = [2.63, 3.42, 5.36, 6.36] as const;
/** The pinion behind its axle. */
const PIN = [0.19, 0.29] as const;
const SAMPLES = 24;

const TYRE = [0.7, 0.81] as const;
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
/** The clip's length: the wheels roll PINION / RING of their circumference. */
export const RUN_TIMES = Array.from({ length: SAMPLES + 1 }, (_, k) => r6(((k / SAMPLES) * (PINION / RING) * 2 * Math.PI * WHEEL_R) / RUNNING_SPEED));
const crankAt = (k: number): number => (2 * Math.PI * k) / SAMPLES;
const phase = (i: number): number => 0.5 + (i * 2 * Math.PI) / 3;

const about = (axis: "x" | "z", a: number): number[] => (axis === "x" ? [Math.sin(a / 2), 0, 0, Math.cos(a / 2)] : [0, 0, Math.sin(a / 2), Math.cos(a / 2)]);
const wheelTrack = (node: string): AnimationTrack => ({ node, path: "rotation", values: RUN_TIMES.flatMap((_, k) => about("z", -crankAt(k) * (PINION / RING))) });
/** The pinions lie behind their axles, where a wheel rolling forward rises: the shaft turns the positive way about +x. */
const shaftTrack = (node: string): AnimationTrack => ({ node, path: "rotation", values: RUN_TIMES.flatMap((_, k) => about("x", crankAt(k))) });

/** Crank i's pin at crank angle a: (y, z) from the shaft. */
export const pinAt = (i: number, a: number): [number, number] => [THROW * Math.cos(phase(i) + a), THROW * Math.sin(phase(i) + a)];
/** The crosshead's height over the shaft and the rod's swing about x at crank angle a. */
export const rodAt = (i: number, a: number): { y: number; swing: number } => {
  const [py, pz] = pinAt(i, a);
  return { y: py + Math.sqrt(ROD_L * ROD_L - pz * pz), swing: -Math.asin(pz / ROD_L) };
};

/** A wheel's round parts on side s about (d, AXLE_Y): a point at radius r, step k of RING, |z| = z. */
function rim(t: Steam, d: number, s: number): (r: number, k: number, z: number) => Vec3 {
  return (r, k, z) => {
    const a = -Math.PI / 2 + ((k - 1) * 2 * Math.PI) / RING;
    return [t.X(d) + r * Math.cos(a), AXLE_Y + r * Math.sin(a), s * z];
  };
}

/** A ring of facets between (ra, za) and (rb, zb) on a wheel. */
function band(t: Steam, material: string, d: number, s: number, a: readonly [number, number], b: readonly [number, number], out: number, step = 1): void {
  const P = rim(t, d, s);
  const flat = Math.abs(a[1] - b[1]) < 1e-9;
  for (let k = 0; k < RING; k += step) {
    const q = [P(a[0], k, a[1]), P(a[0], k + step, a[1]), P(b[0], k + step, b[1]), P(b[0], k, b[1])];
    const mid = P(1, k + step / 2, 0);
    const n: Vec3 = flat ? [0, 0, s * out] : [(mid[0] - t.X(d)) * out, (mid[1] - AXLE_Y) * out, s * out * (a[0] - b[0]) / Math.abs(b[1] - a[1]) * Math.sign(b[1] - a[1])];
    t.m.facets(material, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  }
}

/** A flat round face on a wheel at |z| = z, facing out (1) or in (-1): 19 corners. */
function face(t: Steam, material: string, d: number, s: number, r: number, z: number, out: number): void {
  const P = rim(t, d, s);
  const pts: Vec3[] = [];
  for (let k = 2; k + 2 < RING; k += 2) pts.push(P(r, 0, z), P(r, k, z), P(r, k + 2, z));
  t.m.facets(material, pts, [0, 0, s * out]);
}

/** The bevel ring gear on the right wheel's outer face: 38 radial teeth on a flat cone. */
function ringGear(t: Steam, d: number): void {
  const P = rim(t, d, 1);
  const [r0, z0, r1, z1] = [0.17, 0.9, 0.3, 0.86];
  const up = 0.018;
  // each tooth a ridge: one flank light, one dark, so that they count at a glance and as they turn
  const light: Vec3[] = [], dark: Vec3[] = [], ends: Vec3[] = [];
  for (let k = 0; k < RING; k++) {
    const [a, b, c] = [k, k + 0.62, k + 1];
    const [i0, i1, i2] = [P(r0, a, z0), P(r0, b, z0 + up), P(r0, c, z0)];
    const [o0, o1, o2] = [P(r1, a, z1), P(r1, b, z1 + up), P(r1, c, z1)];
    light.push(i0, o0, o1, i0, o1, i1);
    dark.push(i1, o1, o2, i1, o2, i2);
    ends.push(o0, o1, o2);
    if (k % 2 === 1) {
      const mid = P(1, k, 0);
      t.m.facets("toothRoot", ends.splice(0), [mid[0] - t.X(d), mid[1] - AXLE_Y, 0]);
    }
  }
  t.m.facets("tooth", light, [0, 0, 1]);
  t.m.facets("toothRoot", dark, [0, 0, 1]);
  band(t, "wheel", d, 1, [r1, 0.79], [r1, z1], 1, 2);
  face(t, "wheel", d, 1, r0, z0 + up, 1);
  band(t, "wheel", d, 1, [r0, z0 - 0.004], [r0, z0 + up], 1, 2);
}

function wheelset(t: Steam, name: string, d: number, tracks: AnimationTrack[]): void {
  const m = t.m;
  m.scope("wheelset", () =>
    m.spin(name, [t.X(d), AXLE_Y, 0], () => {
      t.cylZ("wheel", d, AXLE_Y, -0.71, 0.71, 0.06, 8);
      for (const s of [-1, 1]) {
        band(t, "tyre", d, s, [WHEEL_R, TYRE[0]], [WHEEL_R, TYRE[1]], 1, 2);
        band(t, "tyre", d, s, [WHEEL_R, TYRE[1]], [0.285, TYRE[1]], 1, 2);
        face(t, "wheel", d, s, WHEEL_R, TYRE[0], -1);
        if (s > 0) continue;
        // the plain left wheel: a sunk plate with 19 webs round the hub, seen through the truck frame
        band(t, "wheel", d, s, [0.285, TYRE[1]], [0.285, 0.76], -1, 2);
        band(t, "black", d, s, [0.285, 0.76], [0.1, 0.8], 1, 2);
        band(t, "wheel", d, s, [0.1, 0.8], [0.1, 0.83], 1, 2);
        face(t, "wheel", d, s, 0.1, 0.83, 1);
        const P = rim(t, d, s);
        for (let k = 0; k < RING; k += 2) m.facets("edge", [P(0.12, k + 0.6, 0.808), P(0.12, k + 1.4, 0.808), P(0.27, k + 1, 0.775)], [0, 0, s]);
      }
      m.scope("ring gear", () => ringGear(t, d));
    }));
  tracks.push(wheelTrack(name));
}

/** A length of shaft on the line shaft's axis. */
const shaft = (t: Steam, material: string, d0: number, d1: number, r: number, n = 8): void => t.cylX(material, d0, d1, SHAFT_Z, AXLE_Y, r, n);

/** A universal joint's half at `d`, its yoke reaching `len` along e. */
function yoke(t: Steam, d: number, e: number, turn: boolean): void {
  shaft(t, "shaft", d, d + e * 0.05, 0.135, 12);
  // two jaws toward the joint's cross
  for (const k of [-1, 1]) {
    const [y, z] = turn ? [AXLE_Y, SHAFT_Z + k * 0.075] : [AXLE_Y + k * 0.075, SHAFT_Z];
    t.box("steel", d - e * 0.055, d, y - (turn ? 0.045 : 0.018), y + (turn ? 0.045 : 0.018), z - (turn ? 0.018 : 0.045), z + (turn ? 0.018 : 0.045));
  }
}

/** The bevel pinion behind the axle at d. */
function pinion(t: Steam, d: number): void {
  const ratio = PINION / RING;
  const P = (k: number, r: number, x: number): Vec3 => {
    const a = (k * 2 * Math.PI) / PINION;
    return [t.X(x), AXLE_Y + r * Math.cos(a), SHAFT_Z + r * Math.sin(a)];
  };
  const [a, b] = [d + PIN[0], d + PIN[1]];
  const [ra, rb] = [PIN[0] * ratio + 0.012, PIN[1] * ratio + 0.012];
  for (let k = 0; k < PINION; k++) {
    const mid = ((k + 0.5) * 2 * Math.PI) / PINION, n: Vec3 = [0, Math.cos(mid), Math.sin(mid)];
    t.m.facets(k % 2 ? "tooth" : "toothRoot", [P(k, ra, a), P(k + 1, ra, a), P(k + 1, rb, b), P(k, ra, a), P(k + 1, rb, b), P(k, rb, b)], n);
  }
  for (const [x, r, e] of [[a, ra, 1], [b, rb, -1]] as const) {
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < PINION; k++) pts.push(P(0, r, x), P(k, r, x), P(k + 1, r, x));
    t.m.facets("tooth", pts, [e, 0, 0]);
  }
}

/** A curved cover over the shaft: a shell between r0 and r1 through the angles a0..a1 (0 = up, positive outward). */
function hood(t: Steam, material: string, d0: number, d1: number, r0: number, r1: number, a0: number, a1: number, n: number): void {
  const P = (k: number, r: number, d: number): Vec3 => {
    const a = a0 + ((a1 - a0) * k) / n;
    return [t.X(d), AXLE_Y + r * Math.cos(a), SHAFT_Z + r * Math.sin(a)];
  };
  const quad = (q: readonly Vec3[], nrm: Vec3) => t.m.facets(material, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], nrm);
  for (let k = 0; k < n; k++) {
    const a = a0 + ((a1 - a0) * (k + 0.5)) / n, u: Vec3 = [0, Math.cos(a), Math.sin(a)];
    quad([P(k, r1, d0), P(k + 1, r1, d0), P(k + 1, r1, d1), P(k, r1, d1)], u);
    quad([P(k, r0, d0), P(k + 1, r0, d0), P(k + 1, r0, d1), P(k, r0, d1)], [0, -u[1], -u[2]]);
    for (const [d, e] of [[d0, 1], [d1, -1]] as const) quad([P(k, r0, d), P(k + 1, r0, d), P(k + 1, r1, d), P(k, r1, d)], [e, 0, 0]);
  }
  for (const [k, e] of [[0, -1], [n, 1]] as const) {
    const a = a0 + ((a1 - a0) * k) / n;
    quad([P(k, r0, d0), P(k, r1, d0), P(k, r1, d1), P(k, r0, d1)], [0, -Math.sin(a) * e, Math.cos(a) * e]);
  }
}

/** What the truck carries and does not turn: arch bars, axle boxes and springs, the bolster, the shaft's bearings and pinion covers. */
function truckFrame(t: Steam, axles: readonly [number, number]): void {
  const m = t.m;
  const mid = (axles[0] + axles[1]) / 2;
  const [a, b] = [axles[0] - 0.27, axles[1] + 0.27];
  m.scope("bolster", () => {
    t.box("black", mid - 0.16, mid + 0.16, 0.5, 0.76, -0.84, 0.84);
    t.box("black", mid - 0.12, mid + 0.12, 0.76, 0.86, -0.3, 0.3);
  });
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "right frame" : "left frame", () => {
      const [z0, z1] = s > 0 ? [0.94, 1.03] : [0.86, 0.95];
      t.sideBox("black", s, a, b, 0.725, 0.775, z0, z1);
      t.sideBox("black", s, a, b, 0.075, 0.12, z0, z1);
      // the braces from the top bar down to the bolster's foot
      for (const e of [-1, 1]) {
        const x = (k: number) => mid + e * k;
        const q = [[x(0.42), 0.725], [x(0.36), 0.725], [x(0.13), 0.12], [x(0.19), 0.12]] as Array<[number, number]>;
        sidePlate(t, "black", s, q, z0 + 0.015, z1 - 0.015);
      }
      t.sideBox("black", s, mid - 0.13, mid + 0.13, 0.12, 0.18, z0 - 0.01, z1 + 0.01);
      for (const k of [-0.07, 0.07]) t.cylY("edge", mid + k, s * (z0 + z1) / 2, 0.18, 0.5, 0.05, 6, false);
      t.sideBox("black", s, mid - 0.15, mid + 0.15, 0.5, 0.56, z0 - 0.02, z1 + 0.01);
      if (s < 0) {
        // the springs stand over the left boxes only
        for (const x of axles) {
          t.sideBox("sheet", s, x - 0.115, x + 0.115, 0.12, 0.5, z0 - 0.015, z1 + 0.035);
          for (const k of [-1, 1]) t.sideBox("sheet", s, x + k * 0.09 - 0.025, x + k * 0.09 + 0.025, 0.5, 0.725, z0 - 0.01, z1 + 0.03);
          t.cylY("dark", x, s * 0.92, 0.5, 0.725, 0.035, 6, false);
          for (const y of [0.54, 0.61, 0.68]) peg(t, "edge", x, s * 0.92, y - 0.017, y + 0.017, 0.058, 7);
          for (const k of [-1, 1]) stud(t, "steel", x + k * 0.05, 0.33, s * (z1 + 0.035), [0, 0, s], 0.025, 0.02);
          t.sideBox("edge", s, x - 0.09, x + 0.09, 0.2, 0.225, z1 + 0.03, z1 + 0.05);
        }
      }
    });
  }
  m.scope("shaft bearings", () => {
    for (const x of axles) {
      // the bearing in line with the axle hangs from the top bar on a tapered bracket
      t.cylX("black", x - 0.06, x + 0.06, SHAFT_Z, AXLE_Y, 0.085, 9);
      sidePlate(t, "sheet", 1, [[x - 0.05, 0.42], [x + 0.05, 0.42], [x + 0.13, 0.78], [x - 0.13, 0.78]], 0.93, 1.06);
      // the polished cover over the pinion, its strap up to the frame
      hood(t, "shaft", x + PIN[0] - 0.035, x + PIN[1] + 0.075, 0.15, 0.165, -0.45, 2.25, 7);
      t.sideBox("sheet", 1, x + 0.17, x + 0.33, 0.5, 0.74, 0.948, 1.045);
    }
  });
  m.scope("brake rigging", () => {
    for (const s of [-1, 1]) for (const x of [axles[0] - WHEEL_R - 0.045, axles[1] + WHEEL_R + 0.045]) {
      t.sideBox("black", s, x - 0.025, x + 0.025, 0.24, 0.74, 0.7, 0.79);
    }
    t.box("black", a, b, 0.7, 0.74, -0.1, 0.1);
  });
}

/** One truck with its wheels and its length of line shaft: a turning unit. */
export function truck(t: Steam, i: number, tracks: AnimationTrack[]): void {
  const axles = TRUCKS[i]!;
  const m = t.m;
  m.bogie(() => {
    m.scope("truck frame", () => truckFrame(t, axles));
    axles.forEach((d, k) => wheelset(t, `wheelset-${2 * i + k + 1}`, d, tracks));
    const name = i === 0 ? "line-shaft-front" : "line-shaft-rear";
    const from = i === 0 ? axles[0] - 0.1 : JOINTS[3] + 0.06;
    const to = i === 0 ? JOINTS[0] - 0.06 : axles[1] + PIN[1] + 0.12;
    m.spin(name, [t.X(axles[0]), AXLE_Y, SHAFT_Z], () => {
      shaft(t, "steel", from, to, 0.042);
      for (const x of axles) pinion(t, x);
      if (i === 0) yoke(t, JOINTS[0] - 0.05, -1, false);
      else yoke(t, JOINTS[3] + 0.05, 1, false);
    });
    tracks.push(shaftTrack(name));
  });
}

/** A square slip shaft between two joints: the wide sleeve on the engine's side of its thinner shaft. */
function slipShaft(t: Steam, name: string, a: number, b: number, sleeve: number, tracks: AnimationTrack[]): void {
  const e = Math.sign(b - a);
  const sq = (material: string, d0: number, d1: number, h: number) => t.box(material, d0, d1, AXLE_Y - h, AXLE_Y + h, SHAFT_Z - h, SHAFT_Z + h);
  t.m.spin(name, [t.X((a + b) / 2), AXLE_Y, SHAFT_Z], () => {
    yoke(t, a + e * 0.05, e, true);
    yoke(t, b - e * 0.05, -e, true);
    sq("shaft", a + e * 0.1, a + e * (0.1 + sleeve), 0.078);
    sq("steel", a + e * (0.1 + sleeve), b - e * 0.1, 0.052);
    // the sleeve's bolts
    for (const k of [0.25, 0.75]) for (const s of [-1, 1]) stud(t, "steel", a + e * (0.1 + sleeve * k), AXLE_Y, SHAFT_Z + s * 0.078, [0, 0, s], 0.018, 0.014);
  });
  tracks.push(shaftTrack(name));
}

/** The crankshaft, the slip shafts and the three rods and crossheads: parts of the body. */
export function drive(t: Steam, tracks: AnimationTrack[]): void {
  const m = t.m;
  m.scope("crankshaft", () => {
    m.spin("crankshaft", [t.X(ENGINES[1]), AXLE_Y, SHAFT_Z], () => {
      const W = 0.055, G = 0.07;
      let from = JOINTS[1] + 0.06;
      ENGINES.forEach((d, i) => {
        shaft(t, "steel", from, d - G, 0.05, 6);
        const [py, pz] = pinAt(i, 0);
        const u = [py / THROW, pz / THROW] as const, v = [-u[1], u[0]] as const;
        const P = (a: number, b: number, x: number): Vec3 => [t.X(x), AXLE_Y + u[0] * a + v[0] * b, SHAFT_Z + u[1] * a + v[1] * b];
        for (const x of [d - G, d + G - W]) m.slab("shaft", [P(-0.08, -0.05, x), P(0.175, -0.05, x), P(0.175, 0.05, x), P(-0.08, 0.05, x)], [-W, 0, 0]);
        t.cylX("steel", d - G + W, d + G - W, SHAFT_Z + pz, AXLE_Y + py, 0.045, 8, false);
        // the pair of eccentrics that drives this engine's link motion
        for (const k of [0, 1]) {
          const a = phase(i) + (k ? 1.9 : -1.9);
          t.cylX(k ? "black" : "steel", d + 0.12 + k * 0.05, d + 0.16 + k * 0.05, SHAFT_Z + 0.028 * Math.sin(a), AXLE_Y + 0.028 * Math.cos(a), 0.088, 9);
        }
        from = d + G;
      });
      shaft(t, "steel", from, JOINTS[2] - 0.06, 0.05);
      yoke(t, JOINTS[1] + 0.05, 1, false);
      yoke(t, JOINTS[2] - 0.05, -1, false);
    });
    tracks.push(shaftTrack("crankshaft"));
  });
  m.scope("slip shafts", () => {
    slipShaft(t, "slip-shaft-front", JOINTS[1], JOINTS[0], 0.36, tracks);
    slipShaft(t, "slip-shaft-rear", JOINTS[2], JOINTS[3], 0.42, tracks);
  });
  ENGINES.forEach((d, i) => {
    const at = rodAt(i, 0), y = AXLE_Y + at.y;
    m.scope("connecting rod", () => {
      const name = `connecting-rod-${i + 1}`;
      m.spin(name, [t.X(d), y, SHAFT_Z], () => {
        const u = [-Math.cos(at.swing), -Math.sin(at.swing)] as const, v = [-u[1], u[0]] as const;
        const P = (a: number, b: number, x: number): Vec3 => [t.X(x), y + u[0] * a + v[0] * b, SHAFT_Z + u[1] * a + v[1] * b];
        const bar = (material: string, a0: number, a1: number, h0: number, h1: number, w: number) => m.slab(material, [P(a0, -h0, d - w), P(a1, -h1, d - w), P(a1, h1, d - w), P(a0, h0, d - w)], [-2 * w, 0, 0]);
        bar("steel", 0.03, ROD_L - 0.07, 0.022, 0.035, 0.018);
        // the big end, painted red
        bar("red", ROD_L - 0.075, ROD_L + 0.065, 0.055, 0.055, 0.0145);
        for (const k of [-1, 1]) bar("steel", ROD_L + 0.065, ROD_L + 0.08, 0.014, 0.014, 0.012 + k * 0.001);
      });
      tracks.push(
        { node: name, path: "translation", values: RUN_TIMES.flatMap((_, k) => [r6(t.X(d)), r6(AXLE_Y + rodAt(i, crankAt(k)).y), SHAFT_Z]) },
        { node: name, path: "rotation", values: RUN_TIMES.flatMap((_, k) => about("x", rodAt(i, crankAt(k)).swing - at.swing)) },
      );
    });
    m.scope("crosshead", () => {
      const name = `crosshead-${i + 1}`;
      m.spin(name, [t.X(d), y, SHAFT_Z], () => {
        t.box("steel", d - 0.05, d + 0.05, y - 0.055, y + 0.055, SHAFT_Z - 0.075, SHAFT_Z + 0.075);
        t.cylY("steel", d, SHAFT_Z, y + 0.05, y + 0.62, 0.018, 6, false);
      });
      tracks.push({ node: name, path: "translation", values: RUN_TIMES.flatMap((_, k) => [r6(t.X(d)), r6(AXLE_Y + rodAt(i, crankAt(k)).y), SHAFT_Z]) });
    });
  });
}

/** The clip over the tracks the trucks and the drive gave. */
export function run(m: MeshBuilder, tracks: AnimationTrack[]): void {
  m.animate({ name: RUNNING_CLIP, times: RUN_TIMES, tracks, drive: { drive: "distance", speed: RUNNING_SPEED } });
}
