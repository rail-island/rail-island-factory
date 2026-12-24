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
//   gondola-cabin   y -0.10 .. 4.795, rope 4.14 (0.866), door sill 0.43 (0.109); drawn in gondolaCabin.ts
//
// The chairlift chair is a new design with no webapp reference: its rope runs
// along x through the grip at y 3.60 and its seat top is at 0.62, whatever the
// seat count or cover (CHAIR, chairliftChair.ts). Its seats run across the rope (along z), the
// riders facing -x, the way the game carries a cabin (CHAIR_TURN).
//
// The tramway car is authored ACROSS its length (long axis z, the webapp's yaw
// is 90); the gondola's rope runs along x (yaw 0). Units are metres; every
// cabin is a single mesh (no parts). See docs/models/cable-cabins.md.

import { MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CHAIR, CHAIR_TURN, CHAIRLIFT_PARAMS, chairliftChair, chairliftChairLod } from "./chairliftChair.ts";
import { gondolaCabin, gondolaCabinLod } from "./gondolaCabin.ts";
import { cablecarCabin, cablecarCabinLod } from "./ulriksbanenCabin.ts";
import { type CabinRopeFrac, type CatalogFields, type ProceduralDesign } from "./design.ts";

export { cablecarCabin, cablecarCabinLod };
export { gondolaCabin, gondolaCabinLod };
export { CHAIR, CHAIR_TURN, CHAIRLIFT_PARAMS, chairliftChair, chairliftChairLod };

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
