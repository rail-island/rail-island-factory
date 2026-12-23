// The cable car cabins: an aerial tramway car, a small detachable gondola and a
// parametric detachable chairlift chair, modelled on the photos in
// assets/cablecar-cabin, assets/gondola-cabin and assets/chairlift.
//
// Each design reproduces the hand-authored GLB of the same name in the webapp's
// model database (rail-island-webapp db/cablecar/glb), procedurally: the same
// axes, about the same bounding box (test/referenceModels.test.ts), the same
// look. The ids are stored in the game's saved maps, so a design is never
// renamed once shipped.
//
// The webapp hangs a cabin from the rope by two fractions of the model's height
// in db/cablecar/cablecar.meta.json: ropeFrac (the sheave axis or grip) and
// boardFrac (the door sill). Both designs are drawn so those numbers stay true:
//
//   cablecar-cabin  y 0 .. 6.93, track rope 6.66 (0.960), door sill 0.25 (0.036); drawn in ulriksbanenCabin.ts
//   gondola-cabin   y -0.10 .. 4.795, rope 4.14 (0.866), door sill 0.43 (0.109)
//
// The chairlift chair is a new design with no webapp reference: its rope runs
// along x through the grip at y 3.60 and its seat top is at 0.62, whatever the
// seat count or cover (CHAIR, chairliftChair.ts). Its seats run across the rope (along z), the
// riders facing -x, the way the game carries a cabin (CHAIR_TURN).
//
// The tramway car is authored ACROSS its length (long axis z, the webapp's yaw
// is 90); the gondola's rope runs along x (yaw 0). Units are metres; every
// cabin is a single mesh (no parts). See docs/models/cable-cabins.md.

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { cabinLod, lodBar } from "./lodAir.ts";
import { lodBlock, LOD_GLASS } from "./lodKit.ts";
import { CHAIR, CHAIR_TURN, CHAIRLIFT_PARAMS, chairliftChair, chairliftChairLod } from "./chairliftChair.ts";
import { cablecarCabin, cablecarCabinLod } from "./ulriksbanenCabin.ts";
import { type CabinRopeFrac, type CatalogFields, type ProceduralDesign } from "./design.ts";

export { cablecarCabin, cablecarCabinLod };
export { CHAIR, CHAIR_TURN, CHAIRLIFT_PARAMS, chairliftChair, chairliftChairLod };

const PALETTE: Record<string, MaterialSpec> = {
  // the tramway car (the reference's colours)
  shell: { color: "#2b2e33", metallic: 0.3, roughness: 0.45 },
  glass: { color: "#0d1116", metallic: 0.35, roughness: 0.12, glass: true },
  stripe: { color: "#c8202b", metallic: 0.1, roughness: 0.35 },
  gear: { color: "#3c4046", metallic: 0.35, roughness: 0.5 },
  white: { color: "#d9dbdd", metallic: 0.3, roughness: 0.4 },
  lamp: { color: "#f2eccd", roughness: 0.3 },
  // the gondola
  red: { color: "#b81c17", metallic: 0.22, roughness: 0.32 },
  tint: { color: "#1b2429", metallic: 0.3, roughness: 0.06, glass: true },
  rubber: { color: "#2a2b2d", metallic: 0.02, roughness: 0.9 },
  steel: { color: "#b4b9bd", metallic: 0.38, roughness: 0.42 },
  trim: { color: "#191b1d", metallic: 0.15, roughness: 0.55 },
};

// ---------------------------------------------------------------------------
// helpers

const TAU = Math.PI * 2;

/** A point at angle `a` and radius `r`, in ngon()'s convention (a = 90 deg is -z). */
export function polar(a: number, r: number): [number, number] {
  return [r * Math.cos(a), -r * Math.sin(a)];
}

/** A rounded rectangle of half extents hx, hz, corner radius r, `seg` segments a corner, wound like ngon(). */
export function roundRect(hx: number, hz: number, r: number, seg: number): Ring {
  const ring: Ring = [];
  const centres: Array<[number, number]> = [[hx - r, -(hz - r)], [-(hx - r), -(hz - r)], [-(hx - r), hz - r], [hx - r, hz - r]];
  centres.forEach(([cx, cz], q) => {
    for (let i = 0; i <= seg; i++) {
      const [px, pz] = polar((q + i / seg) * (Math.PI / 2), r);
      ring.push([cx + px, cz + pz]);
    }
  });
  return ring;
}

/** One station of a lathed or lofted shell: height, size parameter and the material of the band above it. */
export type Station = [y: number, s: number, mat: string];

/**
 * A closed shell lofted through `stations`, `ringAt(s)` giving the ring at each:
 * a band per pair of stations in the lower one's material, a bottom cap under the
 * first and a top cap over the last. Two stations at one height make a flat step
 * (a proud stripe's shoulder).
 */
export function shell(m: MeshBuilder, stations: Station[], ringAt: (s: number) => Ring): void {
  const first = stations[0]!;
  const last = stations[stations.length - 1]!;
  m.cap(first[2], ringAt(first[1]), first[0], false);
  for (let i = 0; i + 1 < stations.length; i++) {
    const [y0, s0, mat] = stations[i]!;
    const [y1, s1] = stations[i + 1]!;
    m.loft(mat, ringAt(s0), y0, ringAt(s1), y1, false);
  }
  m.cap(stations[stations.length - 2]![2], ringAt(last[1]), last[0]);
}

/** A straight n-sided bar of radius r from p to q, capped at both ends. */
export function bar(m: MeshBuilder, mat: string, p: Vec3, q: Vec3, r: number, n = 4): void {
  const d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const u: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
  // a unit vector across the bar: horizontal unless the bar is (nearly) vertical
  const ref: Vec3 = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cr = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let a = cr(u, ref);
  const la = Math.hypot(a[0], a[1], a[2]);
  a = [a[0] / la, a[1] / la, a[2] / la];
  const b = cr(u, a);
  const outline: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.PI / n + (i / n) * TAU;
    const c = Math.cos(t) * r;
    const s = Math.sin(t) * r;
    outline.push([p[0] + a[0] * c + b[0] * s, p[1] + a[1] * c + b[1] * s, p[2] + a[2] * c + b[2] * s]);
  }
  m.slab(mat, outline, d);
}

/** A disc (wheel) of radius r and n sides, axle along `axis`, centred at (c0, cy) in its section plane, spanning a0..a1. */
export function disc(m: MeshBuilder, mat: string, axis: "x" | "z", c0: number, cy: number, r: number, a0: number, a1: number, n: number): void {
  const s: Ring = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    s.push([c0 + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  m.sweep(mat, axis, s, a0, s, a1);
}

// ---------------------------------------------------------------------------
// the small gondola

const GON = {
  n: 36, // sides of the lathed body (a vertex every 10 degrees, on every rib)
  sill: 0.43, // door sill: top of the rubber bumper (boardFrac 0.109)
  rope: 4.14, // haul rope axis (ropeFrac 0.866 of -0.10 .. 4.795)
  door: (3 * Math.PI) / 2, // the door faces +z
};

/** The lathe profile: height, radius, material of the band above. */
const GON_PROFILE: Station[] = [
  [-0.1, 0.36, "red"], [-0.06, 0.52, "red"], [0.02, 0.62, "red"], [0.14, 0.68, "red"], [0.28, 0.72, "red"],
  [0.28, 0.8, "rubber"], [GON.sill, 0.8, "rubber"], [GON.sill, 0.78, "red"],
  [0.55, 0.86, "red"], [0.7, 0.93, "red"], [0.85, 0.98, "red"], [0.92, 1.0, "red"],
  [0.92, 1.035, "red"], [1.04, 1.035, "red"], [1.04, 1.01, "tint"],
  [1.3, 1.02, "tint"], [1.6, 1.015, "tint"], [1.9, 0.99, "tint"], [2.2, 0.945, "tint"], [2.45, 0.885, "tint"], [2.6, 0.83, "red"],
  [2.6, 0.865, "red"], [2.7, 0.865, "red"], [2.7, 0.8, "red"],
  [2.8, 0.74, "red"], [2.92, 0.64, "red"], [3.0, 0.52, "red"], [3.07, 0.32, "red"],
];

/** The body's radius at height y along the smooth outer line (the rails' steps left out). */
function gonRadius(y: number): number {
  const pts: Array<[number, number]> = [
    [0.43, 0.78], [0.55, 0.86], [0.7, 0.93], [0.85, 0.98], [1.04, 1.01], [1.3, 1.02], [1.6, 1.015], [1.9, 0.99],
    [2.2, 0.945], [2.45, 0.885], [2.6, 0.83],
  ];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [y0, r0] = pts[i]!;
    const [y1, r1] = pts[i + 1]!;
    if (y <= y1 || i + 2 === pts.length) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return pts[0]![1];
}

/**
 * A strip laid on the body at angle `a`, `w` wide and `t` proud, from y0 to y1,
 * following the body's curve: a window rib, a door edge.
 */
function gonStrip(m: MeshBuilder, mat: string, a: number, w: number, t: number, y0: number, y1: number): void {
  const ys = [y0, ...[0.55, 0.7, 0.85, 1.04, 1.3, 1.6, 1.9, 2.2, 2.45].filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
  const ring = (y: number): Ring => {
    const r = gonRadius(y);
    const da = w / 2 / r;
    return [polar(a - da, r - 0.015), polar(a - da, r + t), polar(a + da, r + t), polar(a + da, r - 0.015)];
  };
  m.cap(mat, ring(ys[0]!), ys[0]!, false);
  for (let i = 0; i + 1 < ys.length; i++) m.loft(mat, ring(ys[i]!), ys[i]!, ring(ys[i + 1]!), ys[i + 1]!, i + 2 === ys.length);
}

function gonBody(m: MeshBuilder): void {
  m.scope("shell", () => shell(m, GON_PROFILE, (r) => ngon36(r)));
  m.scope("window ribs", () => {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const doorEdge = Math.abs(a - (GON.door - Math.PI / 6)) < 1e-6 || Math.abs(a - (GON.door + Math.PI / 6)) < 1e-6;
      // the two ribs that frame the door run down to the sill
      gonStrip(m, "red", a, 0.13, 0.022, doorEdge ? GON.sill + 0.005 : 1.0, 2.64);
    }
  });
  m.scope("door", () => {
    m.scope("joint", () => gonStrip(m, "trim", GON.door, 0.035, 0.012, GON.sill + 0.005, 2.6));
    m.scope("edges", () => {
      for (const s of [-1, 1]) gonStrip(m, "trim", GON.door + s * (Math.PI / 6 - 0.085), 0.025, 0.01, GON.sill + 0.005, 1.0);
    });
    m.scope("handle", () => bar(m, "steel", [-0.2, 1.11, 1.06], [0.22, 1.11, 1.06], 0.022, 6));
  });
}

function ngon36(r: number): Ring {
  const ring: Ring = [];
  for (let i = 0; i < GON.n; i++) ring.push(polar((i / GON.n) * TAU, r));
  return ring;
}

function gonRoof(m: MeshBuilder): void {
  m.scope("vents", () => {
    for (let i = 0; i < 6; i++) {
      const [x, z] = polar(Math.PI / 6 + (i * Math.PI) / 3, 0.63);
      m.prism("trim", ngonAt(8, 0.035, x, z), 2.76, 2.88);
    }
  });
  m.scope("hanger plate", () => m.prism("steel", ngonAt(16, 0.24, 0, 0), 3.04, 3.1));
}

function ngonAt(n: number, r: number, cx: number, cz: number): Ring {
  const ring: Ring = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = polar((i / n) * TAU, r);
    ring.push([cx + x, cz + z]);
  }
  return ring;
}

/** The hanger and the detachable grip: the jaws close on the rope at GON.rope, the running wheels ride above it. */
function gonHanger(m: MeshBuilder): void {
  m.scope("arm", () => {
    m.prism("steel", ngonAt(12, 0.1, 0, 0), 3.08, 3.92);
    m.prism("trim", ngonAt(12, 0.14, 0, 0), 3.12, 3.24);
  });
  m.scope("grip", () => {
    m.scope("body", () => block(m, "trim", -0.46, 0.46, 3.9, 4.06, -0.13, 0.13));
    m.scope("jaws", () => {
      for (const s of [-1, 1]) disc(m, "steel", "x", 0, GON.rope, 0.085, s > 0 ? 0.18 : -0.42, s > 0 ? 0.42 : -0.18, 10);
    });
    m.scope("spring box", () => block(m, "steel", -0.26, 0.26, 3.98, 4.44, 0.12, 0.24));
    m.scope("carriage", () => block(m, "steel", -0.52, 0.52, 4.42, 4.5, -0.04, 0.3));
    m.scope("running wheels", () => {
      for (const x of [-0.33, 0.33]) {
        disc(m, "trim", "z", x, 4.65, 0.145, -0.02, 0.1, 14);
        disc(m, "steel", "z", x, 4.65, 0.05, 0.1, 0.16, 8);
      }
    });
  });
}

export function gondolaCabin(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => gonBody(m));
  m.scope("roof", () => gonRoof(m));
  m.scope("hanger", () => gonHanger(m));
  return m;
}

// ---------------------------------------------------------------------------
// the distant models
//
// Each cabin's low level of detail (docs/models/lod.md) is `cabinLod` fed with the
// full model's datums: the body as plan rings in its colour bands, the glazing a
// band of the one LOD glass, under coarse blocks for the hanger, the grip and the
// running gear. Each keeps the full model's height range, so the game's ropeFrac
// and boardFrac hang it the same way.

export function gondolaCabinLod(): MeshBuilder {
  const ngon = (r: number, n: number): Array<[number, number]> => Array.from({ length: n }, (_, i) => polar(((i + 0.5) / n) * TAU, r));
  const sides = [10, 8, 6];
  return cabinLod({
    palette: PALETTE,
    body: {
      ring: (r, detail) => ngon(r, sides[detail]!),
      details: sides.length,
      // the rounded bottom and the roof dome close to points under the hanger
      stations: [[-0.1, 0], [0.28, 0.72], [0.43, 0.79], [1.04, 1.01], [2.6, 0.83], [3.07, 0]],
      bands: [[-0.1, 0.28, "red"], [0.28, GON.sill, "trim"], [GON.sill, 1.04, "red"], [1.04, 2.6, LOD_GLASS], [2.6, 3.07, "red"]],
      top: "red", bottom: "red",
    },
    parts: [{ draw: (m) => {
      lodBar(m, "steel", [0, 2.95, 0], [0, 3.92, 0], 0.12);
      // the grip, its carriage and the running wheels to their top
      lodBlock(m, -0.46, 0.46, 3.9, 4.795, -0.13, 0.3, { side: "trim", bottom: "trim" });
    } }],
  });
}

/** The catalog fields of the family (meta.json, catalog.ts); a design may override the scale. */
export const CABLE_CABIN_CATALOG: CatalogFields = {
  category: "Cable car",
  group: "cabin",
  defaultScale: 1,
  license: "CC0",
  author: "Rail Island",
  source: "Rail Island",
};

/** Every design of the family, by catalog id; `references` is the folder of its source photos under assets/. */
/** A gondola's or chair's one haul rope, through its grip (game.ropes; the model draws no rope). */
export const ONE_HAUL_ROPE: CabinRopeFrac[] = [{ kind: "haul", zFrac: 0, dyFrac: 0 }];
/**
 * The tramway car's track rope under its sheaves and its haul rope through the grip
 * beside the carriage (model x 0.72, y 6.23 of 6.93; the catalog's yaw 90 turns model +x
 * to the game's -z). It keeps "circulating" as the game's first cabin always has.
 */
const TRAMWAY_ROPES: CabinRopeFrac[] = [{ kind: "track", zFrac: 0, dyFrac: 0 }, { kind: "haul", zFrac: -0.1039, dyFrac: -0.062 }];

export const CABLE_CABINS: ProceduralDesign[] = [
  // Modelled long along Z; the game runs a cabin along X, so it is turned a quarter
  // (the old cablecar-cabin model carried the same yaw).
  { id: "proc-vehicle-cablecar-cabin", game: { weight: null, power: null, maxspeed: 30, accel: null, scale: 0.9195, ropeFrac: 0.9603, boardFrac: 0.0361, ropes: TRAMWAY_ROPES, ropeway: "circulating" }, title: "Aerial Tramway Car", build: cablecarCabin, buildLod: cablecarCabinLod, references: "cablecar-cabin", catalog: { ...CABLE_CABIN_CATALOG, yaw: 90 } },
  { id: "proc-vehicle-gondola-cabin", game: { weight: null, power: null, maxspeed: 24, accel: null, scale: 1.4448, ropeFrac: 0.866, boardFrac: 0.109, ropes: ONE_HAUL_ROPE, ropeway: "circulating" }, title: "Small Gondola", build: gondolaCabin, buildLod: gondolaCabinLod, references: "gondola-cabin", catalog: CABLE_CABIN_CATALOG },
  {
    // a detachable chair at 5 m/s; rope and boarding platform as docs/models/cable-cabins.md states them
    id: "proc-vehicle-chairlift-chair", game: { weight: null, power: null, maxspeed: 18, accel: null, ropeFrac: 0.947, boardFrac: 0.045, ropes: ONE_HAUL_ROPE, ropeway: "circulating" }, title: "Chairlift Chair", build: chairliftChair, buildLod: chairliftChairLod, params: CHAIRLIFT_PARAMS,
    finishParams: ["color"], references: "chairlift", catalog: CABLE_CABIN_CATALOG,
  },
];
