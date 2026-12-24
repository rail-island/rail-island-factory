// The Rocket's measures, colours and small parts, shared by its engine
// (rocketEngine.ts, rocketBoiler.ts), its tender (rocketTender.ts) and rocket.ts.
//
// Measured on assets/rocket/photo-rocket-tyseley-2.jpg (the working replica side
// on; 158 px/m in the near wheels' plane from the 1.435 m drivers, about 142 px/m
// on the centre line): boiler front 0.37 m ahead of the driving axle and 1.8 m
// long, its middle 1.55 m up; the firebox 0.62 m long in front of the trailing
// axle, its crown at 1.6 m; the chimney 0.39 m across, standing on the smokebox
// at the boiler's middle height, its crown's tips 4.0 m over the rail.
// The rebuilt engine on photo-stephenson-s-rocket-1829-17179632266.jpg (254 px/m
// at the drivers, 225 at the boiler, 205 on the centre line): chimney 0.30 m
// across, smokebox drum 0.64 m long and flush with the boiler.
//
// Every length is in metres along the vehicle from its front end (source x,
// growing rearward), as the steam kit takes them.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { axleHeight, type SteamWheel } from "./steamGear.ts";
import type { Pt, Steam } from "./steamParts.ts";

const mat = (color: string, roughness: number, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic ? { metallic } : {}) });

/** The replicas' colours: yellow lagging, wheels and tender, black ironwork, a white chimney, copper and brass. */
export const ROCKET_PALETTE: Record<string, MaterialSpec> = {
  paint: mat("#f0c419", 0.5),
  groove: mat("#8a6a0c", 0.8),
  wheel: mat("#f0c419", 0.55),
  felloe: mat("#f0c419", 0.55),
  hubRing: mat("#1d1c1a", 0.6),
  wood: mat("#e2b514", 0.6),
  frame: mat("#1d1e20", 0.65),
  black: mat("#18181a", 0.7),
  rivet: mat("#34353a", 0.55, 0.2),
  smokebox: mat("#1c1d20", 0.7),
  tyre: mat("#2a2523", 0.5, 0.25),
  white: mat("#ece9e0", 0.6),
  copper: mat("#b8693a", 0.32, 0.5),
  brass: mat("#c79a45", 0.32, 0.5),
  band: mat("#cda75a", 0.32, 0.5),
  steel: mat("#575b60", 0.45, 0.35),
  plate: mat("#d2b468", 0.35, 0.4),
  plateText: mat("#141414", 0.7),
  deck: mat("#2c2622", 0.9),
  beam: mat("#66331b", 0.75),
  beamText: mat("#d9a92c", 0.6),
  // the crew's clothes
  coat: mat("#2f3340", 0.85),
  trousers: mat("#8a7a5e", 0.85),
  shirt: mat("#e8e4d8", 0.8),
  boots: mat("#1a1614", 0.6),
  skin: mat("#e0b48a", 0.7),
  hair: mat("#4a3020", 0.9),
  hat: mat("#141416", 0.6),
};

/** The rebuilt engine as it stands in the Science Museum: bare black iron, red-brown wooden felloes, bronze-brown pipes. */
export const REBUILT_PALETTE: Record<string, MaterialSpec> = {
  ...ROCKET_PALETTE,
  paint: mat("#2b2624", 0.5, 0.15),
  groove: mat("#1b1817", 0.7),
  wheel: mat("#2c2421", 0.6),
  felloe: mat("#573022", 0.65),
  rivet: mat("#4a433e", 0.5, 0.25),
  smokebox: mat("#231f1e", 0.5, 0.15),
  band: mat("#38312d", 0.5, 0.2),
  copper: mat("#5c4636", 0.4, 0.4),
  rod: mat("#6b625a", 0.4, 0.4),
  steel: mat("#4a4542", 0.45, 0.3),
};

/** The engine's measures (source metres). */
export const ROCKET = {
  /** Over the front crossbar and the footplate's end. */
  length: 3.75,
  /** Driving wheels 4 ft 8.5 in, trailing 2 ft 6 in, 7 ft 2 in apart. */
  driverX: 0.95,
  driverD: 1.435,
  trailX: 0.95 + 2.18,
  trailD: 0.76,
  /** The boiler: 6 ft long, 3 ft 4 in across. */
  boiler: { x0: 0.58, x1: 2.4, y: 1.55, r: 0.51 },
  /** The cylinders' ends' distances from the driving axle along their axis. */
  cylinder: { near: 1.45, far: 2.1, r: 0.13 },
  /** Half the 16.5 in stroke. */
  crank: 0.21,
  /** The cylinders' and the rods' plane. */
  cylinderZ: 0.985,
  firebox: { x0: 2.43, x1: 3.05 },
  /** The bar frame's top and the footplate's. */
  frameTop: 0.92,
  footplate: 0.96,
} as const;

/** The tender's measures. */
export const ROCKET_TENDER = {
  length: 3.3,
  wheelD: 0.9,
  axles: [0.8, 2.5] as const,
  barrel: { x: 2.3, y: 1.98, r: 0.53, half: 0.86 },
} as const;

/** The engine as built (Rainhill, 1829) or as rebuilt in 1830. */
export type RocketVersion = "rainhill" | "rebuilt";

/** What the two versions differ in: the cylinders' incline, the chimney (axis, tips' height, radius) and the pump's side of the cylinder. */
export const ROCKET_VERSIONS = {
  rainhill: { title: "Rainhill 1829", incline: (35 * Math.PI) / 180, chimneyX: 0.35, chimneyTop: 3.96, chimneyR: 0.18, pump: -0.3 },
  rebuilt: { title: "Rebuilt 1830", incline: (8 * Math.PI) / 180, chimneyX: 0.47, chimneyTop: 3.88, chimneyR: 0.155, pump: 0.3 },
} as const;

export type V = (typeof ROCKET_VERSIONS)[RocketVersion];

export const isRebuilt = (v: V): boolean => v.incline < 0.3;

export const DRIVER: SteamWheel = { x: ROCKET.driverX, d: ROCKET.driverD, spokes: 12 };
export const TRAILER: SteamWheel = { x: ROCKET.trailX, d: ROCKET.trailD, spokes: 10 };

/** Source (x, y) on the cylinder's axis, `t` metres out from the driving axle and `off` across it (upward). */
export function cylinderAxis(v: V, t: number, off = 0): Pt {
  const ay = axleHeight(DRIVER);
  const [c, s] = [Math.cos(v.incline), Math.sin(v.incline)];
  return [ROCKET.driverX + t * c - off * s, ay + t * s + off * c];
}

/** The feed pump's barrel: from `t0` to `t1` along the axis, `dz` outside the rods' plane. */
export const PUMP = { t0: 1.2, t1: 1.7, r: 0.055, ram: 0.5, dz: 0.1 } as const;

/** The firebox's right half section: square sides, an arched crown. */
export const FIREBOX: Pt[] = [[0.47, 0.56], [0.47, 1.26], [0.445, 1.38], [0.38, 1.49], [0.27, 1.57], [0.14, 1.61], [0, 1.62]];

/** A rod between two source points (x, y, z). */
export function rod(t: Steam, m: string, a: Vec3, b: Vec3, r: number, n = 6): void {
  t.m.rod(m, [t.X(a[0]), a[1], a[2]], [t.X(b[0]), b[1], b[2]], r, n);
}

/** A bent pipe through source points, its corners rounded by cutting each off `passes` times. */
export function pipe(t: Steam, m: string, points: Vec3[], r: number, passes = 2, n = 6): void {
  let pts = points;
  for (let k = 0; k < passes; k++) {
    const next: Vec3[] = [pts[0]!];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const at = (f: number): Vec3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      if (i > 0) next.push(at(0.25));
      if (i + 2 < pts.length) next.push(at(0.75));
    }
    next.push(pts[pts.length - 1]!);
    pts = next;
  }
  for (let i = 0; i + 1 < pts.length; i++) rod(t, m, pts[i]!, pts[i + 1]!, r, n);
}

/** A rivet or bolt head: a four-sided point standing `h` off source point `at`, on a surface with outward `normal` (model axes). */
export function stud(t: Steam, m: string, at: Vec3, normal: Vec3, r: number, h: number): void {
  const len = Math.hypot(normal[0], normal[1], normal[2]);
  const d: Vec3 = [normal[0] / len, normal[1] / len, normal[2] / len];
  // two directions across the normal
  const ref: Vec3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u: Vec3 = [ref[1] * d[2] - ref[2] * d[1], ref[2] * d[0] - ref[0] * d[2], ref[0] * d[1] - ref[1] * d[0]];
  const ul = Math.hypot(u[0], u[1], u[2]);
  const p: Vec3 = [u[0] / ul, u[1] / ul, u[2] / ul];
  const q: Vec3 = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]];
  const c: Vec3 = [t.X(at[0]), at[1], at[2]];
  // the foot sinks 2 mm into the surface
  const foot = (a: number, b: number): Vec3 => [c[0] + p[0] * a + q[0] * b - d[0] * 0.002, c[1] + p[1] * a + q[1] * b - d[1] * 0.002, c[2] + p[2] * a + q[2] * b - d[2] * 0.002];
  const tip: Vec3 = [c[0] + d[0] * h, c[1] + d[1] * h, c[2] + d[2] * h];
  const ring = [foot(r, 0), foot(0, r), foot(-r, 0), foot(0, -r)];
  for (let i = 0; i < 4; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % 4]!;
    t.m.facets(m, [a, b, tip], [a[0] + b[0] - 2 * c[0] + d[0] * r, a[1] + b[1] - 2 * c[1] + d[1] * r, a[2] + b[2] - 2 * c[2] + d[2] * r]);
  }
}

/** A ring of `n` studs on an end face at source x looking `e` (+1 forward), about (0, y), `rad` out. */
export function studRing(t: Steam, m: string, e: number, x: number, y: number, rad: number, n: number, r = 0.014): void {
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    stud(t, m, [x, y + rad * Math.sin(a), rad * Math.cos(a)], [e, 0, 0], r, 0.014);
  }
}

/** A plate along the cylinder's axis on side s: t0..t1 out from the driving axle, o0..o1 across, z0..z1 out from the centre line. */
export function axisPlate(t: Steam, v: V, m: string, s: number, t0: number, t1: number, o0: number, o1: number, z0: number, z1: number): void {
  const corner = (k: number, off: number): Vec3 => {
    const [x, y] = cylinderAxis(v, k, off);
    return [t.X(x), y, s * z1];
  };
  t.m.slab(m, [corner(t0, o0), corner(t1, o0), corner(t1, o1), corner(t0, o1)], [0, 0, -s * (z1 - z0)]);
}

/**
 * A wooden wheel on side s: the black iron tyre, a broad wooden felloe bolted
 * inside it, tapering spokes and a round hub with its black ring and brass cap.
 * The tyre has four facets a spoke and stands on a flat one, on the kit's axle height.
 * `felloeMat`: the felloe's paint, where it is not the wooden wheels' own.
 */
export function woodenWheel(m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, felloeMat = "felloe"): void {
  const big = w.d > 1.2;
  const n = 4 * w.spokes;
  const R = ay / Math.cos(Math.PI / n);
  const [tyre, felloe] = big ? [0.05, 0.075] : [0.035, 0.045];
  const rf = R - tyre;
  const ri = rf - felloe;
  const rot = -Math.PI / 2 + Math.PI / n;
  const tube = (mat: string, ro: number, r: number, z0: number, z1: number, k: number) => m.tube(mat, "z", X, ay, ro, r, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1), k, rot);
  const disc = (mat: string, r: number, z0: number, z1: number, k: number) => {
    const ring = ngon(k, r, 0, X, ay);
    m.sweep(mat, "z", ring, Math.min(s * z0, s * z1), ring, Math.max(s * z0, s * z1));
  };
  m.scope("tyre", () => tube("tyre", R, rf, 0.68, 0.815, n));
  m.scope("felloe", () => tube(felloeMat, rf + 0.004, ri, 0.7, 0.806, n));
  const hub = big ? 0.165 : w.d * 0.115;
  m.scope("hub", () => {
    disc("wheel", hub, 0.69, 0.835, 20);
    if (big) tube("hubRing", hub * 0.86, hub * 0.72, 0.834, 0.842, 20);
    disc("wheel", hub * 0.66, 0.834, 0.852, 16);
    disc(big ? "brass" : "wheel", hub * 0.36, 0.85, big ? 0.868 : 0.862, 10);
  });
  m.scope("spokes", () => {
    const [w0, w1] = big ? [0.03, 0.036] : [0.02, 0.023];
    for (let k = 0; k < w.spokes; k++) {
      const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
      const [c, q] = [Math.cos(a), Math.sin(a)];
      const at = (r: number, h: number): Vec3 => [X + r * c - h * q, ay + r * q + h * c, s * 0.798];
      m.slab("wheel", [at(hub - 0.02, -w0), at(ri + 0.01, -w1), at(ri + 0.01, w1), at(hub - 0.02, w0)], [0, 0, -s * 0.078]);
    }
  });
}
