// The cruise ferry: M/S Amorella of 1988 (169.4 x 27.6 m, draught 6.35 m), measured off
// the photographs in assets/cruise-ferry/. The model keeps the box and the waterline of the
// webapp's old GLB (155 x 46 x 24.4 m, the white boot-top line at y 7.6 - 8.1), so it is the
// ship at 0.915 with the beam 7 % narrower and the hull 2 m deeper in the water.
//
// Bow at +X, keel on y = 0. Measured on the starboard photograph (Bjornhuvud, 4) with a
// projective fit: x = -77.5 + 0.1417 p / (1 - 0.000137 p), p = pixels from the stern, and
// heights over the white line's foot at 0.1435 m/px / (1 - 0.000137 p); the window groups
// come out at one pitch (4.6 m) from end to end. The heights that fit gives:
//   red to 15.5; cabin rows 16.8 and 19.5, saloon row 22.1; side deck 24.0; forward deck
//   26.6; sun deck 29.9; bridge 31.9 - 34.9; the front runs from (62.5, 18.2) to (51, 31.4);
//   funnel x -35 to -17.5 at the foot, red 35.4 - 40.2, black to 43.2, pipes to 45.9;
//   lifeboats 11 m long, y 27.4 - 30.7, at x -46, -34.5 and -21.7.
//   "VIKING LINE" 5.1 m high, x -60.6 to -13.4 on both sides; "AMORELLA" 1.3 m, x 48.7 to 56.2.
// No company emblem: the photographs' lozenges are plain gold.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { LOD_GLASS, LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { block } from "./vehicleParts.ts";
import { measureWaterRig } from "./waterRig.ts";

const PALETTE: Record<string, MaterialSpec> = {
  bootBlue: { color: "#2b5f94", roughness: 0.65 },
  hullRed: { color: "#ad1f22", roughness: 0.5 },
  doorRed: { color: "#7d1a1e", roughness: 0.6 },
  whitePaint: { color: "#f1f1ee", roughness: 0.55 },
  shadeWhite: { color: "#cdd2d3", roughness: 0.6 },
  deckGreen: { color: "#4c8069", roughness: 0.8 },
  glassDark: { color: "#232b31", metallic: 0.2, roughness: 0.15, glass: true },
  mullion: { color: "#7d898e", roughness: 0.5 },
  blackTrim: { color: "#1b1e21", roughness: 0.6 },
  recessGrey: { color: "#5b6468", roughness: 0.8 },
  louvreGrey: { color: "#454b4f", roughness: 0.6 },
  lifeboatOrange: { color: "#dc5a26", roughness: 0.5 },
  steelGrey: { color: "#c3c8c9", metallic: 0.2, roughness: 0.5 },
  gold: { color: "#d9b22c", roughness: 0.5 },
  bronze: { color: "#a9813f", metallic: 0.5, roughness: 0.4 },
};

type P2 = readonly [number, number];

function lerp(table: ReadonlyArray<P2>, x: number): number {
  if (x <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i]!;
    const [x0, y0] = table[i - 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return table[table.length - 1]![1];
}

const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

/** Triangles each turned towards its own `out`, drawn as few source-tree leaves. */
class Faces {
  private readonly tris: Array<{ p: [Vec3, Vec3, Vec3]; n: Vec3 }> = [];
  tri(a: Vec3, b: Vec3, c: Vec3, out: Vec3): void {
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-7) return;
    const s = (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1) / l;
    n = [n[0] * s, n[1] * s, n[2] * s];
    this.tris.push({ p: [a, b, c], n });
  }
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void {
    this.tri(a, b, c, out);
    this.tri(a, c, d, out);
  }
  draw(m: MeshBuilder, mat: string): void {
    let rest = this.tris;
    while (rest.length) {
      const h = rest[0]!.n;
      const near = (n: Vec3): boolean => n[0] * h[0] + n[1] * h[1] + n[2] * h[2] > 0.2;
      m.facets(mat, rest.filter((t) => near(t.n)).flatMap((t) => t.p), h);
      rest = rest.filter((t) => !near(t.n));
    }
  }
}

// --- the hull's shape ------------------------------------------------------------------

/** Half the beam: the bridge wings, not the hull, fill the reference's width (12.44). */
const HB = 11.7;
const WL = 7.6;
const RED_TOP = 15.5;
/** The stem and the transom by height. */
const STEM: P2[] = [[7.6, 67.4], [10, 69.8], [13, 73.2], [15.5, 76.2], [16.5, 77.5], [17.9, 76.9]];
const TRANSOM: P2[] = [[7.6, -75.4], [12, -76.5], [15.5, -77.5], [19.2, -77.5], [24, -75.9]];
/** Where the entry starts, and the exponents that make it fine on the water and blunt at the deck. */
const ENTRY: P2[] = [[7.6, 20], [10, 32], [13, 45], [15.5, 58.2]];
const FULL_P: P2[] = [[7.6, 1.8], [15.5, 2.2]];
const FULL_Q: P2[] = [[7.6, 1], [10, 1.15], [13, 1.5], [15.5, 1.9]];

/** The hull's half-breadth forward, at x and height y >= the waterline. */
function bowHalf(x: number, y: number): number {
  const x0 = lerp(ENTRY, y);
  const u = Math.min(1, Math.max(0, (x - x0) / (lerp(STEM, y) - x0)));
  return HB * Math.pow(1 - Math.pow(u, lerp(FULL_P, y)), 1 / lerp(FULL_Q, y));
}

/** The stern's half plan: across the transom, then round the quarter; [depth forward of the transom, z]. */
const QUARTER: P2[] = [[0, 0], [0.12, 4.2], [0.45, 8], [0.95, 9.6], [1.9, 10.8], [3.2, 11.45], [5, HB]];
/** Samples of the entry, closer towards the blunt stem. */
const ENTRY_T = [0, 0.14, 0.28, 0.42, 0.55, 0.67, 0.77, 0.85, 0.915, 0.96, 0.988, 1];

/** The half outline of the hull at height y (starboard), stern to stem. */
function hullPlan(y: number): Array<[number, number]> {
  const aft = lerp(TRANSOM, y);
  const x0 = lerp(ENTRY, y);
  const stem = lerp(STEM, y);
  const out = QUARTER.map(([d, z]): [number, number] => [aft + d, z]);
  for (const f of [0.2, 0.45, 0.75]) out.push([aft + 5 + (x0 - aft - 5) * f, HB]);
  for (const t of ENTRY_T) out.push([x0 + (stem - x0) * t, bowHalf(x0 + (stem - x0) * t, y)]);
  return out;
}

/** A point `off` proud of the hull's side forward, at x, y. */
function onBow(x: number, y: number, side: number, off = 0.06): Vec3 {
  const e = 0.2;
  const dx = (bowHalf(x - e, y) - bowHalf(x + e, y)) / (2 * e);
  const l = Math.hypot(1, dx);
  return [x + (off * dx) / l, y, side * (bowHalf(x, y) + off / l)];
}

/** Where the hull's side forward is |z| from the centreline, at height y. */
function bowX(z: number, y: number): number {
  let [lo, hi] = [lerp(ENTRY, y), lerp(STEM, y)];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bowHalf(mid, y) > Math.abs(z)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The front: its foremost line's x by height (one rake from the foredeck to the bridge). */
const frontX = (y: number): number => 62.6 - (y - 18.2) * 0.872;
/** The front's plan: how far it falls back at z, a bowed face with rounded corners. */
const FRONT_Z = [0, 2.9, 5.8, 8.6, 9.9, 10.8, 11.35, 11.62, HB];
const FRONT: P2[] = FRONT_Z.map((z): P2 => {
  const c = Math.max(0, z - 8.6) / (HB - 8.6);
  return [z, 2.1 * (z / HB) ** 2 + 2.4 * (1 - Math.sqrt(1 - c * c))];
});
/** The front's decks: each oversails the one below by a small ledge. */
const STOREYS = [RED_TOP, 17.9, 20.9, 24, 26.6, 29.8, 32];
const LEDGE = 0.2;
function faceX(y: number): number {
  const k = Math.max(0, STOREYS.findIndex((s, i) => i > 0 && y <= s) - 1);
  const [a, b] = [STOREYS[k]!, STOREYS[k + 1]!];
  return frontX(a) + (frontX(b) - LEDGE - frontX(a)) * ((y - a) / (b - a));
}
const onFace = (z: number, y: number, off = 0.05): Vec3 => [faceX(y) - lerp(FRONT, Math.abs(z)) + off, y, z];

const both = (fn: (side: number) => void): void => {
  for (const s of [1, -1]) fn(s);
};

/** The strip between two half outlines of equal length, on both sides. */
function strip(f: Faces, lo: ReadonlyArray<Vec3>, hi: ReadonlyArray<Vec3>, out: (p: Vec3) => Vec3): void {
  both((s) => {
    const at = (p: Vec3): Vec3 => [p[0], p[1], p[2] * s];
    for (let i = 0; i + 1 < lo.length; i++) f.quad(at(lo[i]!), at(lo[i + 1]!), at(hi[i + 1]!), at(hi[i]!), at(out(lo[i]!)));
  });
}
/** Outward from the ship's centreline, whatever the end. */
const outward = (p: Vec3): Vec3 => [p[0] > 40 ? (p[0] - 40) * 0.4 : p[0] < -70 ? -(8 - Math.min(7, Math.max(0, (p[0] + 77.5) * 2))) : 0, 0, Math.max(0.6, p[2])];
const at = (plan: ReadonlyArray<P2>, y: number): Vec3[] => plan.map(([x, z]): Vec3 => [x, y, z]);

/** A deck over a half outline (stern to bow), both sides. */
function deck(m: MeshBuilder, mat: string, plan: ReadonlyArray<P2>, y: number): void {
  const f = new Faces();
  for (let i = 0; i + 1 < plan.length; i++) {
    const [a, b] = [plan[i]!, plan[i + 1]!];
    f.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y, -b[1]], [a[0], y, -a[1]], [0, 1, 0]);
  }
  f.draw(m, mat);
}

// --- under water -------------------------------------------------------------------------

const KEEL: P2[] = [[-75.4, 6.5], [-68, 4.7], [-60, 2.5], [-52, 0.7], [-45, 0], [56, 0], [62, 0.5], [65.5, 2], [67.4, 4.2]];

function drawBottom(m: MeshBuilder): void {
  // each point of the waterline's outline goes down to the keel; the bilge is round
  // amidships, the run hollow aft and the entry a V forward
  const rows = [0, 0.05, 0.13, 0.25, 0.42, 0.65, 1];
  const plan: Array<[number, number]> = [];
  hullPlan(WL).forEach((p, i, all) => {
    const q = all[Math.max(0, i - 1)]!;
    // more stations along the run and the forefoot than the flat side needs
    if (p[0] - q[0] > 9) for (const x of spread(q[0], p[0], 5).slice(1, 4)) plan.push([x, lerp([[q[0], q[1]], [p[0], p[1]]], x)]);
    plan.push(p);
  });
  const shape = (x: number, t: number, h: number): number => {
    const g = Math.min(1, h / 3);
    const mid = 0.74 + 0.26 * Math.pow(1 - Math.pow(1 - g, 2.4), 0.5);
    const aft = 0.5 + 0.5 * Math.pow(t, 0.6);
    const bow = 0.16 + 0.84 * Math.pow(t, 0.7);
    const wa = lerp([[-72, 1], [-45, 0]], x);
    const wb = lerp([[22, 0], [58, 1]], x);
    return mid * (1 - wa) * (1 - wb) + aft * wa + bow * wb;
  };
  const col = plan.map(([x, z]) => rows.map((t): Vec3 => {
    const k = lerp(KEEL, x);
    const y = k + (WL - k) * t;
    return [x, y, z * shape(x, t, y - k)];
  }));
  const f = new Faces();
  for (let j = 0; j + 1 < rows.length; j++) strip(f, col.map((c) => c[j]!), col.map((c) => c[j + 1]!), (p) => [outward(p)[0], -0.3, outward(p)[2]]);
  f.draw(m, "bootBlue");
  const b = new Faces();
  for (let i = 0; i + 1 < col.length; i++) {
    const [a, c] = [col[i]![0]!, col[i + 1]![0]!];
    b.quad(a, c, [c[0], c[1], -c[2]], [a[0], a[1], -a[2]], [0, -1, 0]);
  }
  m.scope("bottom", () => b.draw(m, "bootBlue"));
}

/** A body of revolution along x about (cy, z = c0): stations [x, half-breadth, half-height]. */
function spindle(m: MeshBuilder, mat: string, c0: number, cy: number, st: ReadonlyArray<readonly [number, number, number]>, n = 10): void {
  const ring = (rz: number, ry: number): Ring => Array.from({ length: n }, (_, i): [number, number] => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    return [c0 + rz * Math.cos(a), cy + ry * Math.sin(a)];
  });
  for (let i = 0; i + 1 < st.length; i++) m.sweep(mat, "x", ring(st[i]![1], st[i]![2]), st[i]![0], ring(st[i + 1]![1], st[i + 1]![2]), st[i + 1]![0], false);
}

function ball(m: MeshBuilder, mat: string, x: number, y: number, z: number, r: number, n = 10): void {
  spindle(m, mat, z, y, spread(-Math.PI / 2, Math.PI / 2, 7).map((a) => [x + r * Math.sin(a), Math.max(0.02, r * Math.cos(a)), Math.max(0.02, r * Math.cos(a))] as const), n);
}

function drawSternGear(m: MeshBuilder): void {
  // twin screws on bossed shafts, each with its rudder; the centre skeg
  m.scope("skeg", () => m.slab("bootBlue", [[-66, 4.4, 0.35], [-46, 0.02, 0.35], [-60, 0.02, 0.35]], [0, 0, -0.7]));
  both((s) => {
    const z = s * 4.6;
    m.scope(`shaft ${s > 0 ? "starboard" : "port"}`, () => {
      spindle(m, "bootBlue", z, 2.6, [[-66.2, 0.42, 0.42], [-62, 0.6, 0.6], [-54, 0.75, 0.75], [-48, 0.2, 0.3]], 8);
      m.slab("bootBlue", [[-65.6, 2.6, z - 0.12], [-64.2, 2.6, z - 0.12], [-63.8, 5.4, z - 0.12], [-65.2, 5.4, z - 0.12]], [0, 0, 0.24]);
    });
    m.scope(`screw ${s > 0 ? "starboard" : "port"}`, () => {
      m.rod("bronze", [-67.4, 2.6, z], [-66.2, 2.6, z], 0.42, 8);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const p = (r: number, w: number, x: number): Vec3 => [x, 2.6 + r * Math.cos(a + w), z + r * Math.sin(a + w)];
        m.slab("bronze", [p(0.35, -0.2, -66.6), p(1.6, -0.35, -66.5), p(2.1, 0, -66.8), p(1.6, 0.35, -67.1), p(0.35, 0.2, -67)], [-0.12, 0, 0]);
      }
    });
    m.scope(`rudder ${s > 0 ? "starboard" : "port"}`, () => m.slab("bootBlue", [[-72, 0.5, z - 0.22], [-68.9, 0.5, z - 0.22], [-68.6, 6, z - 0.22], [-72, 6, z - 0.22]], [0, 0, 0.44]));
  });
}

// --- the shell above water ---------------------------------------------------------------

function drawHull(m: MeshBuilder): void {
  drawBottom(m);
  m.scope("bulb", () => spindle(m, "bootBlue", 0, 2.75, [
    [54, 0.5, 0.8], [60, 1.5, 1.9], [65, 1.95, 2.3], [69, 1.95, 2.25], [71.2, 1.6, 1.85], [72.4, 1, 1.15], [72.9, 0.1, 0.1],
  ], 14));
  const bands: Array<[string, number[]]> = [["whitePaint", [WL, 8.1]], ["hullRed", [8.1, 10, 12, 13.8, RED_TOP]]];
  for (const [mat, ys] of bands) {
    m.scope(mat === "hullRed" ? "red side" : "boot-top line", () => {
      const f = new Faces();
      for (let i = 0; i + 1 < ys.length; i++) strip(f, at(hullPlan(ys[i]!), ys[i]!), at(hullPlan(ys[i + 1]!), ys[i + 1]!), outward);
      f.draw(m, mat);
    });
  }
  // the white bulwark round the foredeck: flared to its knuckle, then turned in
  const bow = (y: number): Array<[number, number]> => hullPlan(y).slice(-ENTRY_T.length);
  const inner = bow(17.9).map(([x, z]): [number, number] => [x - 0.45 * ((x - 55) / 22) ** 2, Math.max(0, z - 0.35)]);
  m.scope("bulwark", () => {
    const f = new Faces();
    strip(f, at(bow(RED_TOP), RED_TOP), at(bow(16.5), 16.5), outward);
    strip(f, at(bow(16.5), 16.5), at(bow(17.9), 17.9), outward);
    strip(f, at(inner, 17.9), at(bow(17.9), 17.9), () => [0, 1, 0]);
    strip(f, at(inner, 16.9), at(inner, 17.9), (p) => [-outward(p)[0], 0, -p[2] - 0.1]);
    f.draw(m, "whitePaint");
  });
  m.scope("foredeck", () => deck(m, "deckGreen", [[58.6, 11.2], ...inner], 16.9));
}

/** The half outline of the white block at height y: the hull's stern and side, the bowed front. */
function housePlan(y: number, x: number, sternAt?: number): Array<[number, number]> {
  const aft: Array<[number, number]> = sternAt === undefined ? QUARTER.map(([d, z]) => [lerp(TRANSOM, y) + d, z]) : [[sternAt, 0], [sternAt, HB]];
  return [...aft, ...[...FRONT].reverse().map(([z, d]): [number, number] => [x - d, z])];
}

function drawHouse(m: MeshBuilder): void {
  m.scope("white block", () => {
    const f = new Faces();
    let last: Vec3[] | null = null;
    const levels: Array<[number, number]> = [];
    for (let k = 0; k < 3; k++) levels.push([STOREYS[k]!, frontX(STOREYS[k]!)], [STOREYS[k + 1]!, frontX(STOREYS[k + 1]!) - LEDGE]);
    // the transom's knuckle lies inside the second storey of the front
    levels.splice(3, 0, [19.2, faceX(19.2)]);
    for (const [y, x] of levels) {
      const now = at(housePlan(y, x), y);
      if (last) strip(f, last, now, last[0]![1] === y ? () => [0, -1, 0] : outward);
      last = now;
    }
    f.draw(m, "whitePaint");
  });
  m.scope("side deck", () => deck(m, "deckGreen", [...QUARTER.map(([d, z]): P2 => [-75.9 + d, z]), [8.5, HB]], 24));
  // forward the side stands a deck higher; the cheeks carry the front up to the bridge
  const upper = (name: string, aft0: number, aft1: number, k: number): void => m.scope(name, () => {
    const f = new Faces();
    const lo = at(housePlan(STOREYS[k]!, frontX(STOREYS[k]!), aft0), STOREYS[k]!);
    const hi = at(housePlan(STOREYS[k + 1]!, frontX(STOREYS[k + 1]!) - LEDGE, aft1), STOREYS[k + 1]!);
    strip(f, lo.slice(1), hi.slice(1), outward);
    strip(f, lo.slice(0, 2), hi.slice(0, 2), () => [-1, 0, 0]);
    // the ledge over the storey below
    strip(f, at(housePlan(STOREYS[k]!, frontX(STOREYS[k]!) - LEDGE, aft0).slice(2), STOREYS[k]!), lo.slice(2), () => [0, -1, 0]);
    f.draw(m, "whitePaint");
  });
  upper("forward cabins", 8.5, 8.5, 3);
  m.scope("forward deck", () => deck(m, "deckGreen", [[8.5, HB], [46.9, HB]], 26.6));
  upper("cheeks", 46.7, 47.6, 4);
  m.scope("wing deck", () => deck(m, "deckGreen", [[47.6, HB], ...[...FRONT].reverse().map(([z, d]): P2 => [frontX(29.8) - LEDGE - d, z])], 29.8));
  m.scope("bridge front", () => {
    const f = new Faces();
    const plan = (y: number, x: number): Vec3[] => [[44, y, 7.6], ...[7.6, 5.8, 2.9, 0].map((z): Vec3 => [x - lerp(FRONT, z) - (z > 7 ? 0.5 : 0), y, z])];
    strip(f, plan(29.8, frontX(29.8) - 1.4), plan(32, frontX(32) - 0.6), outward);
    f.draw(m, "whitePaint");
  });
  m.scope("cheek fins", () => both((s) => {
    // the wall that carries the bridge wing at the ship's side
    m.slab("whitePaint", [[47.6, 29.8, s * HB], [51.6, 29.8, s * HB], [50.4, 32.1, s * HB], [48.1, 32.1, s * HB]], [0, 0, s * -0.4]);
    pane(m, "blackTrim", s, [48.6, 50.6], [30.4, 31.2], HB + 0.03);
  }));
  m.scope("sheer line", () => both((s) => block(m, "shadeWhite", -70, 54.4, 23.86, 24.02, s > 0 ? HB - 0.1 : -HB - 0.07, s > 0 ? HB + 0.07 : -HB + 0.1)));
  m.scope("sun deck house", () => {
    m.prism("whitePaint", plan4(-50, 47, 7.7), 24, 29.9, false);
    m.cap("deckGreen", plan4(-50, 47, 7.7), 29.9);
  });
}

/** A rectangular ring, wound as MeshBuilder wants it. */
const plan4 = (x0: number, x1: number, hz: number): Ring => [[x0, hz], [x1, hz], [x1, -hz], [x0, -hz]];

/** A pane on a fore-and-aft wall at |z|. */
function pane(m: MeshBuilder, mat: string, side: number, xs: P2, ys: P2, z: number): void {
  const f = new Faces();
  f.quad([xs[0], ys[0], side * z], [xs[1], ys[0], side * z], [xs[1], ys[1], side * z], [xs[0], ys[1], side * z], [0, 0, side]);
  f.draw(m, mat);
}

// --- windows -----------------------------------------------------------------------------

/** Saloon groups are 3.5 m wide, six panes behind thin mullions; the cabins' windows are single. */
const GROUPS_FWD = [11.5, 16.1, ...spread(22.5, 45.4, 6)];
const GROUPS_AFT = spread(-65, 6, 16);

function drawWindows(m: MeshBuilder): void {
  const Z = HB + 0.04;
  const row = (name: string, xs: readonly number[], w: number, y0: number, y1: number, parts = 0, z = Z): void => m.scope(name, () => both((s) => {
    const g = new Faces();
    const b = new Faces();
    for (const x of xs) {
      const rect = (f: Faces, a: number, c: number, d: number): void => f.quad([a, y0, s * d], [c, y0, s * d], [c, y1, s * d], [a, y1, s * d], [0, 0, s]);
      rect(g, x - w / 2, x + w / 2, z);
      for (let i = 1; i < parts; i++) rect(b, x - w / 2 + (w * i) / parts - 0.06, x - w / 2 + (w * i) / parts + 0.06, z + 0.02);
    }
    g.draw(m, "glassDark");
    b.draw(m, "mullion");
  }));
  row("saloon deck", [...GROUPS_AFT, ...GROUPS_FWD], 3.5, 21.4, 22.85, 6);
  row("middle deck saloons", [...spread(-36.7, -17.6, 5), ...GROUPS_FWD], 3.5, 18.95, 20.1, 6);
  row("middle deck cabins", [...spread(-66, -40, 12), 5.2], 0.62, 19.1, 19.95);
  row("lower cabins", [...spread(-66, 46.9, 50), 53.8, 56, 58.2], 0.62, 16.4, 17.25);
  row("hull cabins", [...spread(-9, 7.5, 8), ...spread(17, 47, 14), 53.9, 56.1], 0.6, 13.85, 14.6);
  row("forward cabins", [14.2, 18.1, ...spread(22, 46, 9)].flatMap((x) => [x - 0.36, x + 0.36]), 0.56, 24.85, 25.6);
  m.scope("side door", () => both((s) => {
    for (const x of [-0.2, 1.4]) pane(m, "shadeWhite", s, [x, x + 1.5], [17.9, 20.1], Z);
  }));
  m.scope("bow ports", () => both((s) => {
    const f = new Faces();
    for (const x of [62.6, 65, 66.9, 68.6]) {
      const c = ngon(8, 0.28, 0, x, 16.35);
      for (let i = 1; i < 7; i++) f.tri(onBow(c[0]![0], c[0]![1], s), onBow(c[i]![0], c[i]![1], s), onBow(c[i + 1]![0], c[i + 1]![1], s), [0.3, 0, s]);
    }
    f.draw(m, "glassDark");
  }));
  // the front: two rows of saloon windows, two of cabin pairs, one pair row under the bridge
  const front = (name: string, y0: number, y1: number, zs: readonly number[], n: number, w: number, step: number): void => m.scope(name, () => {
    const f = new Faces();
    for (const zc of zs) {
      for (let i = 0; i < n; i++) {
        const z = zc + (i - (n - 1) / 2) * step;
        const [a, b] = [z - w / 2, z + w / 2];
        f.quad(onFace(a, y0), onFace(b, y0), onFace(b, y1), onFace(a, y1), [1, 0.3, 0]);
      }
    }
    f.draw(m, "glassDark");
  });
  const tens = spread(-9.72, 9.72, 10);
  front("front saloon", 18.75, 20.15, tens, 4, 0.31, 0.44);
  front("front upper saloon", 21.55, 23, tens, 4, 0.31, 0.44);
  const pairs = [1.35, 4, 7.7, 10].flatMap((z) => [-z, z]).sort((a, b) => a - b);
  front("front cabins", 24.75, 25.65, pairs, 2, 0.4, 0.55);
  front("front upper cabins", 27.5, 28.45, pairs, 2, 0.4, 0.55);
  m.scope("front corner saloons", () => {
    const f = new Faces();
    for (const [y0, y1] of [[18.75, 20.15], [21.55, 23]] as const) both((s) => {
      for (const z of [10.95, 11.42]) {
        const p = (d: number, y: number): Vec3 => {
          const [x, yy, zz] = onFace(z + d, y, 0.05);
          return [x, yy, s * (zz + 0.05)];
        };
        f.quad(p(-0.13, y0), p(0.13, y0), p(0.13, y1), p(-0.13, y1), [1, 0, s]);
      }
    });
    f.draw(m, "glassDark");
  });
  m.scope("bridge front cabins", () => {
    const f = new Faces();
    for (const zc of [-5.6, -2, 2, 5.6]) for (const d of [-0.3, 0.3]) {
      const p = (z: number, y: number): Vec3 => [frontX(29.8) - 1.4 + (frontX(32) - 0.6 - frontX(29.8) + 1.4) * ((y - 29.8) / 2.2) - lerp(FRONT, Math.abs(z)) + 0.05, y, z];
      f.quad(p(zc + d - 0.21, 30.4), p(zc + d + 0.21, 30.4), p(zc + d + 0.21, 31.3), p(zc + d - 0.21, 31.3), [1, 0, 0]);
    }
    f.draw(m, "glassDark");
  });
}

function drawStern(m: MeshBuilder): void {
  // across the transom: the plan is all but flat inside z 8
  const sx = (z: number, y: number, off = 0.05): Vec3 => [lerp(TRANSOM, y) + lerp(QUARTER.map(([d, w]): P2 => [w, d]), Math.abs(z)) - off, y, z];
  const quad = (f: Faces, z0: number, z1: number, y0: number, y1: number, off = 0.05): void => f.quad(sx(z0, y0, off), sx(z1, y0, off), sx(z1, y1, off), sx(z0, y1, off), [-1, 0, 0]);
  m.scope("stern doors", () => {
    const doors = new Faces();
    const ribs = new Faces();
    const gap = new Faces();
    both((s) => {
      for (const [a, b] of [[0.35, 4.2], [4.2, 7.9]] as const) for (const [y0, y1] of [[8.2, 12], [12, 15.3]] as const) quad(doors, s * a, s * b, y0, y1);
      for (const z of [1.9, 3.4, 5, 6.5]) for (const [y0, y1] of [[8.4, 12], [12, 15.1]] as const) quad(ribs, s * z - 0.1, s * z + 0.1, y0, y1, 0.09);
      quad(gap, s * 7.92, s * 8.12, 8.2, 12, 0.07);
      quad(gap, s * 7.92, s * 8.12, 12, 15.3, 0.07);
    });
    for (const y of [10.2, 13.6]) both((s) => { quad(ribs, s * 0.5, s * 4.2, y, y + 0.16, 0.12); quad(ribs, s * 4.2, s * 7.7, y, y + 0.16, 0.12); });
    quad(gap, -0.2, 0.2, 8.2, 12, 0.07);
    quad(gap, -0.2, 0.2, 12, 15.3, 0.07);
    doors.draw(m, "doorRed");
    ribs.draw(m, "hullRed");
    gap.draw(m, "blackTrim");
  });
  m.scope("stern saloon", () => {
    const f = new Faces();
    for (const zc of spread(-5.9, 5.9, 6)) for (let i = 0; i < 4; i++) quad(f, zc - 0.9 + i * 0.46, zc - 0.9 + i * 0.46 + 0.4, 21.5, 22.9);
    f.draw(m, "glassDark");
  });
  m.scope("stern cabins", () => {
    const f = new Faces();
    for (const y of [16.5, 19.3]) for (const z of spread(-9.2, 9.2, 10)) quad(f, z - 0.3, z + 0.3, y, y + 0.75);
    both((s) => {
      for (const y of [16.4, 19.15]) f.quad([-73.6, y, s * 11.44], [-73, y, s * 11.58], [-73, y + 0.8, s * 11.58], [-73.6, y + 0.8, s * 11.44], [0, 0, s]);
    });
    f.draw(m, "glassDark");
  });
  m.scope("mooring ports", () => both((s) => {
    const f = new Faces();
    const pts = [8.6, 9.6, 10.8, 11.45];
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = (z: number, y: number): Vec3 => { const q = sx(z, y, 0.06); return [q[0], q[1], s * (z + 0.06)]; };
      f.quad(p(pts[i]!, 14.1), p(pts[i + 1]!, 14.1), p(pts[i + 1]!, 15), p(pts[i]!, 15), [-1, 0, s]);
    }
    f.draw(m, "blackTrim");
  }));
}

type Quad = readonly [P2, P2, P2, P2];
/** A flared stem from u, 0.4 wide at its ends: foot, shaft and head. */
const stem = (u: number): Quad[] => [
  [[u, 0], [u + 0.4, 0], [u + 0.33, 0.13], [u + 0.07, 0.13]],
  [[u + 0.07, 0.13], [u + 0.33, 0.13], [u + 0.33, 0.87], [u + 0.07, 0.87]],
  [[u + 0.07, 0.87], [u + 0.33, 0.87], [u + 0.4, 1], [u, 1]],
];

/**
 * The line's capitals as painted, traced off the starboard photograph in units of their height: flared
 * stems, one thick and one thin stroke in V, K and N, a beak on the arms of G, L and E. The shared
 * strokes of letters.ts have one weight and show their joints at 5 m high.
 */
function lineCapital(ch: string): { w: number; quads: Quad[] } {
  switch (ch) {
    case "V": return { w: 1.12, quads: [
      [[0, 1], [0.1, 0.92], [0.39, 0.92], [0.48, 1]], [[0.1, 0.92], [0.47, 0], [0.65, 0], [0.39, 0.92]],
      [[0.7, 1], [0.81, 0.92], [0.97, 0.92], [1.12, 1]], [[0.81, 0.92], [0.54, 0.12], [0.65, 0], [0.97, 0.92]],
    ] };
    case "I": return { w: 0.4, quads: stem(0) };
    case "K": return { w: 1.08, quads: [
      ...stem(0), [[0.31, 0.44], [0.31, 0.6], [0.62, 0.93], [0.81, 0.93]], [[0.62, 0.93], [0.81, 0.93], [0.99, 1], [0.52, 1]],
      [[0.36, 0.5], [0.74, 0], [1.08, 0], [0.55, 0.67]],
    ] };
    case "N": return { w: 1.08, quads: [
      [[0, 0], [0.33, 0], [0.24, 0.12], [0.09, 0.12]], [[0.09, 0.12], [0.24, 0.12], [0.24, 0.92], [0.09, 0.92]], [[0, 1], [0.09, 0.88], [0.24, 0.8], [0.34, 1]],
      [[0.09, 0.88], [0.34, 1], [0.97, 0], [0.76, 0]], [[0.82, 0.1], [0.97, 0], [0.97, 0.9], [0.82, 0.9]], [[0.82, 0.9], [0.97, 0.9], [1.08, 1], [0.71, 1]],
    ] };
    case "G": {
      const ring = spread(48, 312, 15).map((d): [P2, P2] => {
        const [c, s] = [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
        return [[0.53 + 0.53 * c, 0.5 + 0.52 * s], [0.55 + 0.27 * c, 0.5 + 0.42 * s]];
      });
      return { w: 1.06, quads: [
        ...ring.slice(1).map((q, i): Quad => [ring[i]![0], q[0], q[1], ring[i]![1]]),
        [[0.7, 0.84], [0.95, 0.68], [0.95, 0.97], [0.82, 0.95]], [[0.72, 0.08], [0.88, 0.05], [0.98, 0.1], [0.98, 0.38]], [[0.72, 0.08], [0.98, 0.38], [0.98, 0.4], [0.72, 0.4]],
        [[0.62, 0.48], [0.72, 0.4], [0.98, 0.4], [1.06, 0.48]],
      ] };
    }
    case "L": return { w: 0.8, quads: [...stem(0), [[0.3, 0], [0.74, 0], [0.71, 0.11], [0.3, 0.11]], [[0.48, 0.11], [0.71, 0.11], [0.8, 0.29], [0.76, 0.29]]] };
    case "E": return { w: 0.92, quads: [
      ...stem(0), [[0.3, 0], [0.85, 0], [0.82, 0.11], [0.3, 0.11]], [[0.58, 0.11], [0.82, 0.11], [0.92, 0.29], [0.88, 0.29]],
      [[0.3, 0.89], [0.82, 0.89], [0.84, 1], [0.3, 1]], [[0.58, 0.89], [0.82, 0.89], [0.86, 0.72], [0.82, 0.72]],
      [[0.3, 0.46], [0.6, 0.46], [0.6, 0.56], [0.3, 0.56]], [[0.6, 0.46], [0.67, 0.37], [0.67, 0.65], [0.6, 0.56]],
    ] };
    default: return { w: 0.42, quads: [] };
  }
}

/** A name painted on both flat sides (z = HB, as far off it as the window panes) over x0..x0 + width, from (u, v) triangles off its left foot. */
function sideName(m: MeshBuilder, mat: string, x0: number, y: number, width: number, tris: ReadonlyArray<P2>): void {
  both((s) => m.scope(s > 0 ? "starboard" : "port", () => {
    // the reader's right is +x on the starboard side and -x on the port side
    const start = s > 0 ? x0 : x0 + width;
    m.facets(mat, tris.map(([u, v]): Vec3 => [start + s * u, y + v, s * (HB + 0.04)]), [0, 0, s]);
  }));
}

function drawNames(m: MeshBuilder): void {
  m.scope("line's name", () => {
    const [h, gap] = [5.1, 0.05];
    const tris: P2[] = [];
    let u = 0;
    for (const ch of "VIKING LINE") {
      const { w, quads } = lineCapital(ch);
      for (const q of quads) for (const k of [0, 1, 2, 0, 2, 3]) tris.push([(u + q[k]![0]) * h, q[k]![1] * h]);
      u += w + gap;
    }
    sideName(m, "whitePaint", -60.6, 9.3, (u - gap) * h, tris);
  });
  m.scope("ship's name", () => {
    const [h, style] = [1.3, { width: 0.64, weight: 0.14, gap: 0.13 }];
    const t = style.weight * h;
    const tris: P2[] = [...letters("AMORELLA", 0, 0, h, false, style)];
    // short slab feet under the shared capitals' stems
    const feet: Record<string, ReadonlyArray<P2>> = { A: [[0, 0], [1, 0]], M: [[0, 0], [1, 0], [0, 1], [1, 1]], R: [[0, 0], [0, 1], [1, 0]], E: [[0, 0], [0, 1]], L: [[0, 0], [0, 1]] };
    [..."AMORELLA"].forEach((ch, i) => {
      const left = i === 0 ? 0 : wordWidth("AMORELLA".slice(0, i), h, style) + style.gap * h;
      for (const [cu, cv] of feet[ch] ?? []) {
        const u = left + t / 2 + cu * (wordWidth(ch, h, style) - t);
        const [a, b] = [u - t / 2 - 0.06, u + t / 2 + 0.06];
        const [lo, hi] = cv === 0 ? [0, 0.09] : [h - 0.09, h];
        tris.push([a, lo], [b, lo], [b, hi], [a, lo], [b, hi], [a, hi]);
      }
    });
    sideName(m, "blackTrim", 48.7, 19, wordWidth("AMORELLA", h, style), tris);
  });
}

function drawMarks(m: MeshBuilder): void {
  drawNames(m);
  m.scope("bow stripes", () => both((s) => {
    // three stripes from the badge outboard, each shorter than the one above
    const f = new Faces();
    for (const [z1, y] of [[9.4, 14.95], [8, 14.25], [6.6, 13.55]] as const) {
      const [a, b] = [bowX(z1, y), bowX(2.1, y)];
      const xs = spread(a, b, 8);
      for (let i = 0; i < 7; i++) f.quad(onBow(xs[i]! + (i === 0 ? 0.5 : 0), y, s), onBow(xs[i + 1]!, y, s), onBow(xs[i + 1]!, y + 0.32, s), onBow(xs[i]!, y + 0.32, s), [0.5, 0, s]);
    }
    f.draw(m, "whitePaint");
  }));
  const lozenge = (name: string, on: (u: number, v: number, off: number) => Vec3, r: number, out: Vec3): void => m.scope(name, () => {
    const edge = [["blackTrim", 1, 0.04], ["whitePaint", 0.93, 0.06], ["gold", 0.7, 0.08]] as const;
    for (const [mat, k, off] of edge) {
      const f = new Faces();
      f.quad(on(-r * k, 0, off), on(0, -r * k, off), on(r * k, 0, off), on(0, r * k, off), out);
      f.draw(m, mat);
    }
  });
  both((s) => lozenge(`side lozenge ${s > 0 ? "starboard" : "port"}`, (u, v, off) => [51.1 + u, 23.8 + v * 1.05, s * (HB + 0.06 + off)], 1.5, [0, 0, s]));
  m.scope("stem badge", () => {
    // a gold lozenge on a dark plate, bent round the stem
    const on = (z: number, y: number, off: number): Vec3 => [bowX(z, y) + off, y - off * 0.5, z];
    const [plate, gold] = [new Faces(), new Faces()];
    both((s) => {
      plate.quad(on(0, 13.9, 0.12), on(s * 1.7, 13.9, 0.12), on(s * 1.7, 15.2, 0.12), on(0, 15.2, 0.12), [1, -0.5, 0]);
      gold.tri(on(0, 14.05, 0.2), on(s * 1.3, 14.55, 0.2), on(0, 14.55, 0.2), [1, -0.5, 0]);
      gold.tri(on(0, 14.55, 0.2), on(s * 1.3, 14.55, 0.2), on(0, 15.05, 0.2), [1, -0.5, 0]);
    });
    plate.draw(m, "doorRed");
    gold.draw(m, "gold");
  });
  m.scope("mooring recesses", () => both((s) => {
    const f = new Faces();
    for (const [a, b, y0, y1] of [[59, 60.9, 14.1, 14.9], [60, 60.5, 13.4, 14.1], [64.4, 66, 14.1, 14.8]] as const) f.quad(onBow(a, y0, s), onBow(b, y0, s), onBow(b, y1, s), onBow(a, y1, s), [0.2, 0, s]);
    f.draw(m, "blackTrim");
  }));
  m.scope("anchors", () => both((s) => {
    const f = new Faces();
    f.quad(onBow(60.4, 9.4, s), onBow(63, 9.4, s), onBow(64.4, 11.2, s), onBow(62, 11.2, s), [0.3, -0.2, s]);
    f.draw(m, "doorRed");
    const p = (x: number, y: number): Vec3 => onBow(x, y, s, 0.22);
    m.rod("blackTrim", p(62.9, 10.9), p(62, 9.8), 0.13, 6);
    m.rod("blackTrim", p(61.3, 10.1), p(62.7, 9.6), 0.16, 6);
  }));
  m.scope("bow thrusters", () => both((s) => {
    const f = new Faces();
    for (const x of [50, 54]) {
      // the V section here: half-breadth measured on the drawn bottom
      const z = (dx: number, y: number): Vec3 => [x + dx, y, s * (bottomHalf(x + dx, y) + 0.08)];
      const c = ngon(10, 0.95, 0, 0, 2.6);
      for (let i = 1; i < 9; i++) f.tri(z(c[0]![0], c[0]![1]), z(c[i]![0], c[i]![1]), z(c[i + 1]![0], c[i + 1]![1]), [0, 0, s]);
    }
    f.draw(m, "blackTrim");
  }));
  m.scope("gangway tracks", () => both((s) => {
    for (const x of [-69, -67.9]) block(m, "shadeWhite", x, x + 0.18, 15.6, 23.85, s > 0 ? HB - 0.05 : -HB - 0.14, s > 0 ? HB + 0.14 : -HB + 0.05);
    for (const x of [-69, -67.9]) block(m, "doorRed", x, x + 0.18, 12.6, 15.45, s > 0 ? HB - 0.05 : -HB - 0.14, s > 0 ? HB + 0.14 : -HB + 0.05);
    block(m, "shadeWhite", -70, -66.9, 24.1, 24.35, s > 0 ? HB - 1.6 : -HB - 0.7, s > 0 ? HB + 0.7 : -HB + 1.6);
  }));
  m.scope("rubbing strakes", () => both((s) => {
    for (const [a, b] of [[-67, -62], [-12.6, -9.6], [12, 16]] as const) block(m, "doorRed", a, b, 11.6, 11.85, s > 0 ? HB - 0.05 : -HB - 0.12, s > 0 ? HB + 0.12 : -HB + 0.05);
  }));
}

/** The bottom's half-breadth forward, as drawBottom draws it between x 45 and 58. */
function bottomHalf(x: number, y: number): number {
  const wb = lerp([[22, 0], [58, 1]], x);
  const t = y / WL;
  const mid = 0.74 + 0.26 * Math.pow(1 - Math.pow(1 - Math.min(1, y / 3), 2.4), 0.5);
  return bowHalf(x, WL) * (mid * (1 - wb) + (0.16 + 0.84 * Math.pow(t, 0.7)) * wb);
}

// --- on deck -------------------------------------------------------------------------------

/** A railing along (x, z) points on a deck at y: two rails and posts. */
function rail(m: MeshBuilder, path: ReadonlyArray<P2>, y: number, h = 1.05, pitch = 2.6): void {
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i]!, path[i + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const f of [0.55, 1]) m.rod("whitePaint", [a[0], y + h * f, a[1]], [b[0], y + h * f, b[1]], 0.045, 4, false);
    const n = Math.max(1, Math.round(len / pitch));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      m.rod("whitePaint", [a[0] + (b[0] - a[0]) * t, y - 0.03, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t], 0.05, 4, false);
    }
  }
}

function drawBridge(m: MeshBuilder): void {
  // drawn in slices across the ship: the front is bowed amidships, the wings run square out
  const W = 12.44;
  const FRONT_X: P2[] = [[0, 53.9], [3, 53.75], [6, 53.2], [8.4, 52.2], [9.6, 51.95], [W, 51.95]];
  const zs = [...FRONT_X.slice(1).reverse().map((p) => -p[0]), 0, ...FRONT_X.slice(1).map((p) => p[0])];
  const fx = (z: number): number => lerp(FRONT_X, Math.abs(z));
  const ax = (z: number): number => (Math.abs(z) < 8.4 - 1e-6 ? 45.5 : 47.6);
  // [height, how far the front stands back, how far the wing ends draw in, colour below]
  type Level = readonly [y: number, back: number, inset: number];
  const levels: Level[] = [[31.95, 1.25, 0.8], [32.5, 0.5, 0.25], [33.35, 0.4, 0.15], [34.35, 0.05, 0.05], [34.4, -0.15, 0], [34.7, -0.1, 0], [35, 1.1, 1]];
  const wall = new Faces();
  const zz = (z: number, inset: number): number => z * (1 - inset / W);
  const p = (z: number, l: Level): Vec3 => [fx(z) - l[1], l[0], zz(z, l[2])];
  for (let j = 0; j + 1 < levels.length; j++) {
    const [lo, hi] = [levels[j]!, levels[j + 1]!];
    const under = j === 3 ? -5 : 0.1;
    for (let i = 0; i + 1 < zs.length; i++) {
      wall.quad(p(zs[i]!, lo), p(zs[i + 1]!, lo), p(zs[i + 1]!, hi), p(zs[i]!, hi), [1, under, 0]);
    }
    both((s) => wall.quad([47.6, lo[0], s * zz(W, lo[2])], p(s * W, lo), p(s * W, hi), [47.6, hi[0], s * zz(W, hi[2])], [0, under, s]));
  }
  const [bot, top] = [levels[0]!, levels[levels.length - 1]!];
  for (let i = 0; i + 1 < zs.length; i++) {
    const [a, b] = [zs[i]!, zs[i + 1]!];
    const x = ax((a + b) / 2);
    wall.quad([x, bot[0], zz(a, bot[2])], [x, bot[0], zz(b, bot[2])], p(b, bot), p(a, bot), [0, -1, 0]);
    wall.quad([x, top[0], zz(a, top[2])], [x, top[0], zz(b, top[2])], p(b, top), p(a, top), [0, 1, 0]);
    for (let j = 0; j + 1 < levels.length; j++) {
      const [lo, hi] = [levels[j]!, levels[j + 1]!];
      wall.quad([x, lo[0], zz(a, lo[2])], [x, lo[0], zz(b, lo[2])], [x, hi[0], zz(b, hi[2])], [x, hi[0], zz(a, hi[2])], [-1, 0, 0]);
      // where the middle stands further aft than the wings
      if (Math.abs(Math.abs(b) - 8.4) < 1e-6 && b > 0) both((s) => {
        const z = s * 8.4;
        wall.quad([45.5, lo[0], zz(z, lo[2])], [47.6, lo[0], zz(z, lo[2])], [47.6, hi[0], zz(z, hi[2])], [45.5, hi[0], zz(z, hi[2])], [0, 0, s]);
      });
    }
  }
  m.scope("wheelhouse", () => wall.draw(m, "whitePaint"));
  m.scope("wheelhouse panes", () => {
    const f = new Faces();
    const [lo, hi] = [levels[2]!, levels[3]!];
    const at = (z: number, t: number, off = 0.05): Vec3 => {
      const [a, b] = [p(z, lo), p(z, hi)];
      return [a[0] + (b[0] - a[0]) * t + off, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    };
    // the windows keep off the corners of the plan, where a pane would cut through the wall
    for (const [a, b, n] of [[0, 3, 3], [3, 6, 3], [6, 8.4, 2], [8.4, 9.6, 1], [9.6, W, 3]] as const) {
      const w = (b - a) / n;
      for (let i = 0; i < n; i++) both((s) => {
        const [z0, z1] = [s * (a + w * i + 0.07), s * (a + w * (i + 1) - 0.07)];
        f.quad(at(z0, 0.06), at(z1, 0.06), at(z1, 0.94), at(z0, 0.94), [1, 0, 0]);
      });
    }
    // the row of low lights behind the gallery, outboard of the middle
    const low = (z: number, t: number): Vec3 => {
      const [a, b] = [p(z, levels[1]!), p(z, levels[2]!)];
      return [a[0] + (b[0] - a[0]) * t + 0.05, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    };
    for (const [a, b] of [[3.1, 4.4], [4.6, 5.9], [6.2, 7.2], [7.35, 8.3], [9.75, 11], [11.15, 12.3]] as const) {
      both((s) => f.quad(low(s * a, 0.42), low(s * b, 0.42), low(s * b, 0.86), low(s * a, 0.86), [1, 0, 0]));
    }
    both((s) => {
      const e = (x: number, y: number, l: number): Vec3 => [x, y, s * (zz(W, l) + 0.05)];
      for (const [a, b] of [[47.9, 49.7], [49.85, 51.4]] as const) f.quad(e(a, 33.42, 0.15), e(b, 33.42, 0.15), e(b, 34.28, 0.06), e(a, 34.28, 0.06), [0, 0, s]);
      for (const z of [9.1, 10.2, 11.3]) f.quad([47.55, 33.4, s * (z - 0.45)], [47.55, 33.4, s * (z + 0.45)], [47.55, 34.2, s * (z + 0.45)], [47.55, 34.2, s * (z - 0.45)], [-1, 0, 0]);
    });
    f.draw(m, "glassDark");
  });
  m.scope("wheelhouse walkway", () => {
    // the gallery under the windows, in front of the whole bridge
    const f = new Faces();
    const x = (z: number, d: number): number => fx(z) + d;
    const k = 12.3 / W;
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [zs[i]!, zs[i + 1]!];
      const [az, bz] = [a * k, b * k];
      f.quad([x(a, -0.6), 32.75, az], [x(b, -0.6), 32.75, bz], [x(b, 0.7), 32.75, bz], [x(a, 0.7), 32.75, az], [0, 1, 0]);
      f.quad([x(a, -0.6), 32.6, az], [x(b, -0.6), 32.6, bz], [x(b, 0.7), 32.6, bz], [x(a, 0.7), 32.6, az], [0, -1, 0]);
      f.quad([x(a, 0.7), 32.6, az], [x(b, 0.7), 32.6, bz], [x(b, 0.7), 32.75, bz], [x(a, 0.7), 32.75, az], [1, 0, 0]);
    }
    both((s) => f.quad([51.35, 32.6, s * 12.3], [52.65, 32.6, s * 12.3], [52.65, 32.75, s * 12.3], [51.35, 32.75, s * 12.3], [0, 0, s]));
    f.draw(m, "whitePaint");
    rail(m, zs.map((z): P2 => [x(z, 0.6), z * k * 0.99]), 32.75, 0.85, 1.6);
  });
  m.scope("house abaft the bridge", () => {
    m.prism("whitePaint", plan4(31, 46.5, 7.6), 29.9, 32.7, false);
    m.cap("deckGreen", plan4(31, 46.5, 7.6), 32.7);
    both((s) => {
      for (const x of [34, 37, 40, 43]) pane(m, "glassDark", s, [x, x + 1], [30.9, 31.7], 7.64);
      rail(m, [[31.2, s * 7.45], [45.4, s * 7.45]], 32.7);
    });
    rail(m, [[31.2, -7.45], [31.2, 7.45]], 32.7);
  });
  m.scope("wing dome", () => {
    m.rod("whitePaint", [49.6, 34.8, 10.6], [49.6, 35.6, 10.6], 0.35, 8);
    ball(m, "whitePaint", 49.6, 36.3, 10.6, 1.05, 12);
  });
  m.scope("bridge roof gear", () => {
    m.rod("whitePaint", [49.6, 34.9, -10.6], [49.6, 35.9, -10.6], 0.3, 8);
    m.rod("steelGrey", [50, 35, 3.6], [50, 37.6, 3.6], 0.07, 5);
    m.rod("steelGrey", [50, 36.8, 3], [50, 36.8, 4.2], 0.05, 4);
    m.rod("steelGrey", [49, 35, -5], [49, 37.2, -5], 0.05, 4);
  });
}

function drawMasts(m: MeshBuilder): void {
  const boxed = (x0: number, x1: number, h: number): Ring => plan4(x0, x1, h);
  m.scope("radar mast", () => {
    m.loft("whitePaint", boxed(34.2, 39.2, 1.7), 32.7, boxed(35.6, 38.2, 1), 35.7, false);
    m.loft("whitePaint", boxed(35.6, 38.2, 1), 35.7, boxed(36.6, 38.4, 0.7), 38.7, false);
    m.scope("platforms", () => {
      m.prism("whitePaint", [[34.8, 1.6], [41.7, 1.2], [41.7, -1.2], [34.8, -1.6]], 35.6, 35.85);
      m.prism("whitePaint", [[36, 1.4], [40.9, 1], [40.9, -1], [36, -1.4]], 38.6, 38.82);
      block(m, "whitePaint", 37.1, 37.5, 38.35, 38.6, -4, 4);
      m.cap("whitePaint", [[34.8, 1.6], [41.7, 1.2], [41.7, -1.2], [34.8, -1.6]], 35.6, false);
      m.cap("whitePaint", [[36, 1.4], [40.9, 1], [40.9, -1], [36, -1.4]], 38.6, false);
      both((s) => { rail(m, [[38.6, s * 1.35], [41.6, s * 1.15]], 35.85, 0.8, 1.5); rail(m, [[38.6, s * 1.05], [40.8, s * 0.95]], 38.82, 0.8, 1.5); });
    });
    m.scope("scanners", () => {
      for (const [x, y] of [[40.8, 35.85], [40, 38.82]] as const) {
        m.rod("steelGrey", [x, y, 0], [x, y + 1.2, 0], 0.28, 8);
        block(m, "louvreGrey", x - 0.2, x + 0.2, y + 1.2, y + 1.5, -2.2, 2.2);
      }
    });
    m.scope("topmast", () => {
      m.rod("whitePaint", [37.4, 38.7, 0], [37.5, 43.6, 0], 0.2, 6);
      for (const [y, w] of [[40.3, 2.6], [41.5, 1.9], [42.5, 1.1]] as const) m.rod("whitePaint", [37.5, y, -w], [37.5, y, w], 0.09, 4);
      for (const y of [40.3, 41.5]) both((s) => m.rod("steelGrey", [37.5, y, s * 1.6], [37.5, y + 0.6, s * 1.6], 0.14, 5));
    });
  });
  m.scope("lattice mast", () => {
    const [x, z] = [29.2, -5.2];
    const foot = 29.9;
    const legs: Array<[number, number]> = [[-0.55, -0.55], [0.55, -0.55], [0, 0.6]];
    const leg = (i: number, y: number): Vec3 => {
      const k = 1 - 0.7 * ((y - foot) / 9);
      return [x + legs[i]![0] * k, y, z + legs[i]![1] * k];
    };
    for (let i = 0; i < 3; i++) m.rod("steelGrey", leg(i, foot), leg(i, 38.8), 0.08, 4);
    const ys = spread(foot, 38.4, 8);
    for (let k = 0; k < 7; k++) for (let i = 0; i < 3; i++) m.rod("steelGrey", leg(i, ys[k]!), leg((i + 1) % 3, ys[k + 1]!), 0.05, 4, false);
  });
  m.scope("satcom domes", () => both((s) => {
    m.rod("whitePaint", [3.2, 29.6, s * 7], [3.2, 31.8, s * 7], 0.32, 8);
    ball(m, "whitePaint", 3.2, 32.6, s * 7, 1.05, 12);
  }));
}

function drawFunnel(m: MeshBuilder): void {
  m.scope("casing", () => {
    // the house the funnel stands in, sloped down forward and aft
    const side = (s: number): Vec3[] => [[-47, 29.9, s], [-12.6, 29.9, s], [-17.2, 32.6, s], [-35, 32.6, s], [-46.4, 31.6, s]];
    m.slab("whitePaint", side(4.6), [0, 0, -9.2]);
    both((s) => { for (const x of [-44.5, -41.5, -38.5]) pane(m, "glassDark", s, [x, x + 1.4], [30.5, 31.3], 4.64); });
  });
  const AFT: P2[] = [[32.6, -34.6], [35.4, -34.6], [43.2, -35.2]];
  const FORE: P2[] = [[32.4, -17.4], [35.4, -20], [40.2, -24.6], [43.2, -29.2]];
  const HALF: P2[] = [[32.4, 3.3], [35.4, 3], [40.2, 2.55], [43.2, 2.2]];
  // flat across the back, full at the sides, round in front
  const ring = (y: number, out = 0): Ring => {
    const [a, f, h] = [lerp(AFT, y) - out, lerp(FORE, y) + out, lerp(HALF, y) + out];
    const half: Array<[number, number]> = [[0, 0.8], [0.04, 0.94], [0.12, 1], [0.45, 1], [0.66, 0.9], [0.82, 0.68], [0.93, 0.42], [1, 0.14]];
    const pts = half.map(([t, w]): [number, number] => [a + (f - a) * t, h * w]);
    return [...pts, ...[...pts].reverse().map(([x, z]): [number, number] => [x, -z])];
  };
  const stack = (mat: string, ys: number[], top = false): void => { for (let i = 0; i + 1 < ys.length; i++) m.loft(mat, ring(ys[i]!), ys[i]!, ring(ys[i + 1]!), ys[i + 1]!, top && i + 2 === ys.length); };
  m.scope("white foot", () => stack("whitePaint", [32.4, 34, 35.4]));
  m.scope("red band", () => stack("hullRed", [35.4, 37.8, 40.2]));
  m.scope("black top", () => stack("blackTrim", [40.2, 41.7, 43.2], true));
  m.scope("ribs", () => {
    const rib = (mat: string, y: number, out: number, h: number): void => {
      m.prism(mat, ring(y, out), y, y + h);
      m.cap(mat, ring(y, out), y, false);
    };
    for (const [y, mat] of [[33.6, "shadeWhite"], [36.7, "doorRed"], [38.1, "doorRed"], [39.3, "doorRed"]] as const) rib(mat, y, 0.09, 0.12);
    for (const y of [40.6, 41.15, 41.7, 42.25, 42.8]) rib("louvreGrey", y, 0.16, 0.14);
  });
  m.scope("after grilles", () => {
    const f = new Faces();
    const x = (y: number): number => lerp(AFT, y) - 0.05;
    for (const [y0, y1, zs] of [[32.9, 34.7, [-1.75, 0, 1.75]], [36, 37.6, [-1.3, 0, 1.3]], [38.4, 39.8, [-1.2, 0, 1.2]]] as const) {
      for (const z of zs) f.quad([x(y0), y0, z - 0.42], [x(y0), y0, z + 0.42], [x(y1), y1, z + 0.42], [x(y1), y1, z - 0.42], [-1, 0, 0]);
    }
    f.draw(m, "recessGrey");
  });
  m.scope("exhaust pipes", () => {
    // two rows of pipes raked aft
    for (const [x, r] of [[-33.9, 0.5], [-32.4, 0.5], [-31, 0.34]] as const) both((s) => {
      m.rod("blackTrim", [x, 43, s * 0.85], [x - 1.5, 45.95, s * 0.85], r, 8);
    });
    both((s) => m.emit("smoke", [-35.4, 46.2, s * 0.85], 0.5));
  });
  m.scope("funnel lozenge", () => both((s) => {
    // on the flat of the side at x -27.3
    const z = (y: number, off: number): number => s * (lerp(HALF, y) + off);
    for (const [mat, k, off] of [["whitePaint", 1.85, 0.12], ["blackTrim", 1.55, 0.14], ["gold", 1.35, 0.16]] as const) {
      const f = new Faces();
      const q = (u: number, v: number): Vec3 => [-28.8 + u, 35.4 + v, z(35.4 + v, off)];
      f.quad(q(-k, 0), q(0, -k), q(k, 0), q(0, k), [0, 0, s]);
      f.draw(m, mat);
    }
  }));
}

/** A lifeboat hung in its davits: white hull, orange gunwale and canopy. */
function drawBoat(m: MeshBuilder, x: number, side: number, l: number, keel: number, h: number, z: number): void {
  const zc = side * z;
  const sec = (half: number, y0: number, y1: number, k: number): Ring => [[zc - half * k, y0], [zc + half * k, y0], [zc + half, y1], [zc - half, y1]];
  const st: Array<readonly [number, number, number]> = [[-0.5, 0.25, 0.45], [-0.4, 0.95, 0.12], [-0.24, 1.4, 0], [0.24, 1.4, 0], [0.4, 0.95, 0.12], [0.5, 0.25, 0.45]];
  const g = keel + h * 0.62;
  for (let i = 0; i + 1 < st.length; i++) {
    const [a, b] = [st[i]!, st[i + 1]!];
    const ends = i === 0 || i + 2 === st.length;
    m.sweep("whitePaint", "x", sec(a[1], keel + h * a[2], g, 0.45), x + a[0] * l, sec(b[1], keel + h * b[2], g, 0.45), x + b[0] * l, ends);
    m.sweep("lifeboatOrange", "x", sec(a[1] + 0.05, g, g + 0.35, 1), x + a[0] * l, sec(b[1] + 0.05, g, g + 0.35, 1), x + b[0] * l, true);
  }
  const roof = (w: number): Ring => [[zc - w, g + 0.3], [zc + w, g + 0.3], [zc + w * 0.65, keel + h], [zc - w * 0.65, keel + h]];
  m.sweep("lifeboatOrange", "x", roof(1), x - l * 0.38, roof(1.1), x - l * 0.2);
  m.sweep("shadeWhite", "x", roof(0.95), x - l * 0.2, roof(0.95), x + l * 0.24, false);
  m.sweep("lifeboatOrange", "x", roof(1.1), x + l * 0.24, roof(1), x + l * 0.38);
}

function drawBoatDeck(m: MeshBuilder): void {
  const zBoat = 10.6;
  for (const [i, x] of [-46.1, -34.4, -21.8].entries()) both((s) => m.scope(`lifeboat ${i + 1} ${s > 0 ? "starboard" : "port"}`, () => {
    drawBoat(m, x, s, 11, 27.6, 3.1, zBoat);
    m.scope("davits", () => {
      for (const dx of [-4.2, 4.2]) {
        // a raked post from the deck's edge, its arm over the boat, and the inboard track
        m.slab("whitePaint", [[x + dx - 0.2, 24, s * 11.1], [x + dx - 0.2, 24, s * 10.4], [x + dx - 0.2, 28, s * 9], [x + dx - 0.2, 31.1, s * 8.4], [x + dx - 0.2, 31.1, s * 9]], [0.4, 0, 0]);
        m.rod("whitePaint", [x + dx, 31, s * 8.6], [x + dx, 31.4, s * 10.7], 0.16, 5);
        m.rod("steelGrey", [x + dx, 31.4, s * 10.6], [x + dx, 29.4, s * 10.6], 0.07, 4, false);
      }
    });
  }));
  both((s) => m.scope(`rescue boat ${s > 0 ? "starboard" : "port"}`, () => {
    drawBoat(m, 35.2, s, 7, 29.6, 2.2, 10.2);
    for (const dx of [-2.4, 2.4]) {
      m.rod("whitePaint", [35.2 + dx, 26.6, s * 11], [35.2 + dx, 29.6, s * 8.7], 0.2, 5);
      m.rod("whitePaint", [35.2 + dx, 29.6, s * 8.7], [35.2 + dx, 32.2, s * 10.2], 0.16, 5);
    }
  }));
  m.scope("raft racks", () => both((s) => {
    for (const x of [11.6, 14.2, 19.5, 24.3, 28.6, 41, 43.4]) {
      block(m, "whitePaint", x, x + 1.3, 26.6, 29.3, s > 0 ? 9.3 : -10.5, s > 0 ? 10.5 : -9.3);
      for (const y of [27.35, 28.2]) block(m, "recessGrey", x - 0.05, x + 1.35, y, y + 0.12, s > 0 ? 9.2 : -10.6, s > 0 ? 10.6 : -9.2);
      m.rod("whitePaint", [x + 1.3, 29.1, s * 10], [x + 3, 27, s * 11.1], 0.13, 4);
    }
  }));
  m.scope("lounge", () => {
    // the glazed lounge that stands out over the promenade to the ship's side
    both((s) => {
      const z = s * (HB - 0.05);
      m.slab("whitePaint", [[-15.2, 26.2, z], [8.4, 26.2, z], [7.4, 29.4, z], [-13.4, 29.4, z]], [0, 0, s * -4.2]);
      const f = new Faces();
      const b = new Faces();
      const rect = (g: Faces, x0: number, x1: number, off: number): void => g.quad([x0, 27, z + s * off], [x1, 27, z + s * off], [x1, 28.5, z + s * off], [x0, 28.5, z + s * off], [0, 0, s]);
      for (const [x0, x1, n] of [[-12.8, -6.5, 6], [-6.2, -2.2, 4], [-1.9, 2.1, 4], [2.4, 6.7, 6]] as const) {
        rect(f, x0, x1, 0.04);
        for (let i = 1; i < n; i++) rect(b, x0 + ((x1 - x0) * i) / n - 0.06, x0 + ((x1 - x0) * i) / n + 0.06, 0.06);
      }
      f.draw(m, "glassDark");
      b.draw(m, "mullion");
      // the open promenade below it lies in shadow between its posts
      pane(m, "recessGrey", s, [-14, 8.45], [24.05, 26.2], 7.75);
      for (const x of [-8, 1.2]) block(m, "whitePaint", x, x + 0.25, 24, 26.2, s > 0 ? HB - 0.5 : -HB + 0.25, s > 0 ? HB - 0.25 : -HB + 0.5);
      m.scope("board", () => m.slab("whitePaint", [[-11.8, 29.4, s * 10.9], [1.8, 29.4, s * 10.9], [-0.8, 31.4, s * 10.2], [-9.2, 31.4, s * 10.2]], [0, 0, s * -0.9]));
      m.scope("board face", () => {
        const g = new Faces();
        const q = (x: number, t: number): Vec3 => [x, 29.4 + 2 * t, s * (10.96 - 0.7 * t)];
        g.quad(q(-9, 0.25), q(-1, 0.25), q(-1.6, 0.85), q(-8.4, 0.85), [0, 0, s]);
        g.draw(m, "shadeWhite");
      });
    });
  });
}

function drawAfterDeck(m: MeshBuilder): void {
  m.scope("pavilion", () => {
    // the round bar under its tent roof
    const c = -57;
    const n = 20;
    const at20 = (r: number): Ring => ngon(n, r, 0, c, 0);
    m.prism("whitePaint", at20(6.9), 24, 24.9, false);
    m.loft("glassDark", at20(6.9), 24.9, at20(7.3), 26.5, false);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      m.rod("whitePaint", [c + 6.98 * Math.cos(a), 24.8, 6.98 * Math.sin(a)], [c + 7.4 * Math.cos(a), 26.6, 7.4 * Math.sin(a)], 0.09, 4, false);
    }
    m.cap("recessGrey", at20(8.4), 26.5, false);
    m.prism("shadeWhite", at20(8.4), 26.5, 26.72, false);
    m.loft("whitePaint", at20(8.4), 26.72, at20(4.4), 27.9, false);
    m.loft("whitePaint", at20(4.4), 27.9, at20(1.7), 28.8, false);
    m.loft("shadeWhite", at20(1.7), 28.8, at20(0.9), 29.4);
  });
  m.scope("mooring houses", () => both((s) => {
    m.slab("whitePaint", [[-72, 24, s * 11.1], [-64.6, 24, s * 11.1], [-64.6, 26.2, s * 11.1], [-71.6, 26.2, s * 11.1]], [0, 0, s * -2.4]);
    m.cap("deckGreen", s > 0 ? [[-71.4, 10.95], [-64.8, 10.95], [-64.8, 8.85], [-71.4, 8.85]] : [[-71.4, -8.85], [-64.8, -8.85], [-64.8, -10.95], [-71.4, -10.95]], 26.24);
  }));
  m.scope("rails", () => {
    const stern = QUARTER.map(([d, z]): P2 => [-75.8 + d, z * 0.985]);
    const half = stern.slice(0, 5);
    rail(m, [...half.slice(1).reverse().map(([x, z]): P2 => [x, -z]), ...half], 24, 1.1, 1.8);
    both((s) => {
      rail(m, [[-64.4, s * 11.55], [-15, s * 11.55]], 24, 1.1, 2.4);
      rail(m, [[-13.5, s * 11.55], [8.4, s * 11.55]], 24, 1.1, 2.8);
      rail(m, [[8.7, s * 11.55], [46.6, s * 11.55]], 26.6, 1.1, 2.4);
      rail(m, [[-50, s * 7.6], [-13, s * 7.6]], 29.9, 1.1, 2.6);
      rail(m, [[8, s * 7.6], [30.8, s * 7.6]], 29.9, 1.1, 2.6);
      rail(m, [[51.6, s * 11.3], [51.9, s * 8]], 29.8, 1.1, 1.6);
    });
    rail(m, [[-49.9, -7.6], [-49.9, 7.6]], 29.9, 1.1, 2.6);
  });
  m.scope("ensign staff", () => m.rod("whitePaint", [-75.4, 24, 0], [-76.6, 27.4, 0], 0.07, 5));
  m.scope("sun deck fittings", () => {
    for (const x of [-8, -3, 12, 18]) for (const z of [-3, 1.5]) block(m, "whitePaint", x, x + 1.8, 29.9, 30.5, z, z + 1.1);
    block(m, "whitePaint", 24, 27, 29.9, 31.6, -2, 2);
  });
}

function drawForeDeck(m: MeshBuilder): void {
  const Y = 16.9;
  m.scope("foremast", () => {
    // a raked pedestal with its platform and radar
    m.slab("whitePaint", [[67.6, Y, 0.55], [70.2, Y, 0.55], [71, 19.3, 0.55], [70, 19.3, 0.55]], [0, 0, -1.1]);
    m.prism("whitePaint", plan4(69.6, 73, 1), 19.3, 19.5);
    m.cap("whitePaint", plan4(69.6, 73, 1), 19.3, false);
    rail(m, [[69.7, 0.9], [72.9, 0.9], [72.9, -0.9], [69.7, -0.9]], 19.5, 0.8, 1.6);
    m.rod("steelGrey", [71.4, 19.5, 0], [71.4, 20.9, 0], 0.25, 8);
    block(m, "louvreGrey", 71.2, 71.6, 20.9, 21.15, -2, 2);
  });
  m.scope("windlasses", () => both((s) => {
    m.rod("louvreGrey", [66.6, 17.6, s * 2.4], [66.6, 17.6, s * 4.6], 0.6, 10);
    for (const z of [2.2, 4.6]) block(m, "whitePaint", 66, 67.2, Y, 17.9, s > 0 ? z : -z - 0.25, s > 0 ? z + 0.25 : -z);
    m.rod("louvreGrey", [67.2, 17.2, s * 2.9], [71.2, 17, s * 2.9], 0.12, 4);
  }));
  m.scope("bollards", () => both((s) => {
    for (const [x, z] of [[62, 9.6], [65.4, 8.4], [72.6, 4.6]] as const) for (const d of [0, 0.9]) m.prism("steelGrey", ngon(8, 0.22, 0, x + d, s * z), Y, 17.7);
  }));
  m.scope("bow rails", () => {
    const line = [64, 68, 71, 73.5, 75.3, 76.3].map((x): P2 => [x, Math.max(0.1, bowHalf(x, 17.9) - 0.2)]);
    both((s) => rail(m, line.map(([x, z]): P2 => [x, s * z]), 17.9, 0.7, 2.2));
  });
  m.scope("vents", () => {
    m.prism("whitePaint", ngon(10, 0.8, 0, 64.2, -1.5), Y, 17.5);
    m.rod("whitePaint", [75.4, Y, 0], [75.4, 20, 0], 0.07, 5);
  });
}

export function cruiseFerry(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("hull", () => {
    drawHull(m);
    drawSternGear(m);
  });
  m.scope("superstructure", () => drawHouse(m));
  m.scope("bridge", () => drawBridge(m));
  m.scope("windows", () => drawWindows(m));
  m.scope("stern", () => drawStern(m));
  m.scope("marks", () => drawMarks(m));
  m.scope("funnel", () => drawFunnel(m));
  m.scope("masts", () => drawMasts(m));
  m.scope("boat deck", () => drawBoatDeck(m));
  m.scope("after deck", () => drawAfterDeck(m));
  m.scope("fore deck", () => drawForeDeck(m));
  // the water rig: the game's waterline (draftFrac 0.17 of the height) lies on the white line
  const pos = m.positions();
  let top = 0;
  for (let i = 1; i < pos.length; i += 3) top = Math.max(top, pos[i]!);
  const water = measureWaterRig(pos, top * 0.17, "x", []);
  m.rig = { ...(m.rig ?? {}), water: { ...water, churn: [{ kind: "screw", at: [...water.stern], width: Math.round(water.halfBeam * 500) / 1000 }] } };
  return m;
}

/** The distant ferry (100 triangles): the three hull colours, the long block with its raked front, the bridge and the funnel. */
export function cruiseFerryLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...PALETTE });
  // aft corners, where the entry starts, the blunt stem
  const hull = (aft: number, x0: number, x1: number, w: number): Vec3[] => [[aft, 0, HB * 0.92], [x0, 0, HB], [x1, 0, w]];
  const band = (mat: string, y0: number, lo: Vec3[], y1: number, hi: Vec3[], transom = true): void => {
    const [l, h] = [lo.map((p): Vec3 => [p[0], y0, p[2]]), hi.map((p): Vec3 => [p[0], y1, p[2]])];
    const f = new Faces();
    strip(f, l, h, outward);
    const ends: Array<[number, number]> = transom ? [[0, -1], [2, 1]] : [[2, 1]];
    for (const [i, d] of ends) f.quad(l[i]!, h[i]!, [h[i]![0], y1, -h[i]![2]], [l[i]![0], y0, -l[i]![2]], [d, 0, 0]);
    f.draw(m, mat);
  };
  const [foot, water, red, deckEdge] = [hull(-66, 34, 66, 0), hull(-75.4, 40, 67.4, 0), hull(-77.5, 60, 75.6, 3.5), hull(-77.3, 61, 77, 4.5)];
  band("bootBlue", 0, foot, WL, water, false);
  band("hullRed", WL, water, RED_TOP, red);
  band("whitePaint", RED_TOP, red, 17.6, deckEdge);
  const fore = new Faces();
  fore.quad([61, 17.6, HB], [61, 17.6, -HB], [77, 17.6, -4.5], [77, 17.6, 4.5], [0, 1, 0]);
  fore.draw(m, "deckGreen");
  const slab = (mat: string, side: ReadonlyArray<P2>, hz: number, hidden = 0): void => {
    // a side profile across the ship; its foot (the first edge) and edge `hidden` are not drawn
    const n = side.length;
    const face = (s: number): void => lodPolygon(m, mat, side.map(([x, y]): Vec3 => [x, y, s * hz]), [0, 0, s]);
    both(face);
    const [cx, cy] = [side.reduce((t, p) => t + p[0], 0) / n, side.reduce((t, p) => t + p[1], 0) / n];
    for (let i = 1; i < n; i++) {
      if (i === hidden) continue;
      const [a, b] = [side[i]!, side[(i + 1) % n]!];
      const nx = b[1] - a[1];
      const ny = a[0] - b[0];
      const sgn = nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) > 0 ? 1 : -1;
      lodPolygon(m, mat, [[a[0], a[1], -hz], [a[0], a[1], hz], [b[0], b[1], hz], [b[0], b[1], -hz]], [nx * sgn, ny * sgn, 0]);
    }
  };
  slab("whitePaint", [[-77, 17.6], [62, 17.6], [56.6, 24], [-75.9, 24]], HB - 0.02);
  slab("whitePaint", [[8.5, 24], [56.4, 24], [51.2, 30], [10, 26.6]], HB - 0.04, 3);
  slab("whitePaint", [[-50, 24], [47, 24], [47, 29.9], [-46, 29.9]], 7.7, 1);
  m.loft("whitePaint", plan4(47.6, 51.4, 12), 30, plan4(47.6, 52.4, 12.44), 34.9);
  for (const [mat, y0, y1, f0, f1] of [["whitePaint", 29.9, 35.4, -15, -20], ["hullRed", 35.4, 40.2, -20, -24.6], ["blackTrim", 40.2, 45.9, -24.6, -31]] as const) {
    m.loft(mat, plan4(-34.8, f0, 3), y0, plan4(-35, f1, mat === "blackTrim" ? 2 : 2.6), y1, mat === "blackTrim");
  }
  both((s) => lodPolygon(m, LOD_GLASS, [[-66.7, 21.4, s * HB], [47, 21.4, s * HB], [47, 22.8, s * HB], [-66.7, 22.8, s * HB]].map(([x, y, z]): Vec3 => [x!, y!, z! + s * 0.02]), [0, 0, s]));
  return m;
}
