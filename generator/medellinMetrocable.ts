// The Medellin Metrocable's gondola cabin (Poma, Line K), drawn for `buildCabin` through the kit's
// `own` hook (cabinKit.ts, docs/models/world-cabins.md). Axes as the kit's: the rope along x at z 0,
// the door side +z, y up, the cabin's underside at y 0.
//
// Measured on the photographs in assets/medellin-metrocable/ (px/m from the 4.35 m between the
// underside and the rope, a datum the game's lines are built to; it gives the corner posts 2.47 m):
// - Line K cabin 18 (225 px/m) and 13 (203 px/m), each a corner view: solving both for the two faces
//   gives 1.88 m across the rope and 1.49 m along it at the waist, 1.12 m up.
// - Line J cabin 28, head-on (211 px/m): the end is 0.785 of its widest at the foot, 0.70 at the posts'
//   tops; pane 0.60-2.10, lip 2.11-2.26, bumpers 0.95-1.26, corner posts 0.14 wide.
// - the hanger: upright 0.45 m to the door side of the cabin's middle (0.47, 0.55, 0.57 on the three),
//   0.13-0.15 thick, a sleeve 3.06-3.46, then a curve to its foot 0.1 m from the middle; the grip's
//   springs end 0.30-0.40 m over the rope.
// The extents are symmetric about the rope (the game recentres a cabin on them): the bumpers are the
// widest points; the boarding step, which really reaches some 7 cm farther, stops level with them.

import type { CabinSpec } from "./cabinKit.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { disc } from "./cableCabins.ts";
import { cabinLod } from "./lodAir.ts";
import { lodBlock, LOD_GLASS, lodPolygon } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The heights and half sizes the cabin is drawn to, metres: the rope and the sill are the game's datums. */
export const METROCABLE = { rope: 4.35, sill: 0.4, top: 0.39, hx: 0.75, hz: 0.94, foot: 0.05, roof: 2.26, posts: 2.47 } as const;

/** Half width by height, a fraction of the widest: [height, across the rope, along it]. */
const PROFILE: ReadonlyArray<readonly [number, number, number]> = [
  [0.05, 0.785, 0.85], [0.6, 0.89, 0.92], [0.95, 0.965, 0.975], [1.06, 0.993, 0.995], [1.14, 1, 1], [1.24, 0.988, 0.99], [2.47, 0.7, 0.7],
];
/** Half length and half width of the frame at height y. */
export function metrocableHalf(y: number): [number, number] {
  let i = 0;
  while (i + 2 < PROFILE.length && y > PROFILE[i + 1]![0]) i++;
  const [a, b] = [PROFILE[i]!, PROFILE[i + 1]!];
  const t = Math.max(0, (y - a[0]) / (b[0] - a[0]));
  return [METROCABLE.hx * (a[2] + (b[2] - a[2]) * t), METROCABLE.hz * (a[1] + (b[1] - a[1]) * t)];
}

type Face = "+x" | "-x" | "+z" | "-z";
const POST = 0.14;
const PANE = -0.02; // the panes' depth behind the posts
const [STRIPE, MID, LOW, HEAD] = [0.6, 0.68, 0.76, 2.1];

/** A point of a face: `u` to the right as read from outside, height y, `out` metres proud of the frame. */
function at(f: Face, u: number, y: number, out: number): Vec3 {
  const [hx, hz] = metrocableHalf(y);
  switch (f) {
    case "+x": return [hx + out, y, -u];
    case "-x": return [-hx - out, y, u];
    case "+z": return [u, y, hz + out];
    case "-z": return [-u, y, -hz - out];
  }
}
const normal = (f: Face): Vec3 => (f === "+x" ? [1, 0, 0] : f === "-x" ? [-1, 0, 0] : f === "+z" ? [0, 0, 1] : [0, 0, -1]);
/** Half the opening between a face's corner posts at height y. */
const opening = (f: Face, y: number): number => metrocableHalf(y)[f === "+x" || f === "-x" ? 1 : 0] - POST;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mean = (r: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k]!, 0) / r.length) as unknown as Vec3;

/** A closed solid through rings of equally many points (each ring convex), whichever way round they run. */
function solid(m: MeshBuilder, mat: string, input: ReadonlyArray<readonly Vec3[]>): void {
  const r0 = input[0]!;
  const n: [number, number, number] = [0, 0, 0];
  r0.forEach((p, i) => {
    const q = r0[(i + 1) % r0.length]!;
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  const d = sub(mean(input[1]!), mean(r0));
  const rings = n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0 ? input : input.map((r) => [...r].reverse());
  const k = r0.length;
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < k; j++) {
    const [a, b] = [rings[i]!, rings[i + 1]!];
    m.quad(mat, a[j]!, a[(j + 1) % k]!, b[(j + 1) % k]!, b[j]!);
  }
  const [a, b] = [rings[0]!, rings[rings.length - 1]!];
  for (let j = 1; j + 1 < k; j++) {
    m.tri(mat, a[0]!, a[j + 1]!, a[j]!);
    m.tri(mat, b[0]!, b[j]!, b[j + 1]!);
  }
}

type Edge = number | ((y: number) => number);
/** A closed strip on a face that follows its bend, from `back` to `out`; the u edges fixed or by height. */
function strip(m: MeshBuilder, mat: string, f: Face, u0: Edge, u1: Edge, y0: number, y1: number, out: number, back = -0.06): void {
  const e = (u: Edge, y: number): number => (typeof u === "number" ? u : u(y));
  const ys = [y0, ...PROFILE.map(([y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  solid(m, mat, ys.map((y) => [at(f, e(u0, y), y, out), at(f, e(u1, y), y, out), at(f, e(u1, y), y, back), at(f, e(u0, y), y, back)]));
}

/** Flat paint on a face: triangles in (u, y). */
const paint = (m: MeshBuilder, mat: string, f: Face, out: number, tris: ReadonlyArray<readonly [number, number]>): void => m.facets(mat, tris.map(([u, y]) => at(f, u, y, out)), normal(f));
/** A rectangle of paint, cut at the profile's bends so that it lies on the pane over the waist too. */
const rect = (u0: number, u1: number, y0: number, y1: number): Array<[number, number]> => {
  const ys = [y0, ...PROFILE.map(([y]) => y).filter((y) => y > y0 && y < y1), y1];
  return ys.slice(1).flatMap((b, i): Array<[number, number]> => { const a = ys[i]!; return [[u0, a], [u1, a], [u1, b], [u0, a], [u1, b], [u0, b]]; });
};
const text = (s: string, mid: number, y: number, h: number, w: number, gap: number, stroke: number): Array<[number, number]> =>
  strokeText(s, mid - (s.length * w + (s.length - 1) * gap) / 2, y, h, w, gap, false, stroke) as Array<[number, number]>;

/** The Metro's badge on an end pane: a black plate edged in white, the W on its side, the name below. */
function badge(m: MeshBuilder, f: Face): void {
  const [w, y0, y1] = [0.175, 1.08, 1.58];
  paint(m, "white", f, PANE + 0.004, rect(-w, w, y0, y1));
  paint(m, "badge", f, PANE + 0.008, [...rect(-w + 0.02, w - 0.02, y0 + 0.02, 1.216), ...rect(-w + 0.02, w - 0.02, 1.234, y1 - 0.02)]);
  // the W lying on its side: four strokes, the first and third shaded green
  const pts: ReadonlyArray<readonly [number, number]> = [[-0.12, 1.525], [0.115, 1.46], [-0.07, 1.405], [0.115, 1.35], [-0.12, 1.28]];
  for (let i = 0; i < 4; i++) {
    const [[u0, v0], [u1, v1]] = [pts[i]!, pts[i + 1]!];
    const t = 0.025;
    const bar = (lo: number, hi: number): Array<[number, number]> => {
      const [a, b, c, d]: Array<[number, number]> = [[u0, v0 + lo], [u1, v1 + lo], [u1, v1 + hi], [u0, v0 + hi]];
      return u1 > u0 ? [a!, b!, c!, a!, c!, d!] : [b!, a!, d!, b!, d!, c!];
    };
    paint(m, "white", f, PANE + 0.012 + i * 0.0006, bar(-t, t));
    if (i % 2 === 0) paint(m, "stripeGreen", f, PANE + 0.016, bar(-t, -t * 0.1));
  }
  paint(m, "white", f, PANE + 0.012, [...text("METRO", 0, 1.166, 0.036, 0.042, 0.014, 0.011), ...text("CABLE", 0, 1.114, 0.036, 0.042, 0.014, 0.011)]);
}

function endFace(m: MeshBuilder, f: "+x" | "-x"): void {
  const u1 = (y: number): number => opening(f, y) + 0.02;
  const u0 = (y: number): number => -u1(y);
  // the ribbed panel: slats over dark grooves
  strip(m, "groove", f, (y) => u0(y) + 0.006, (y) => u1(y) - 0.006, METROCABLE.foot + 0.005, STRIPE - 0.005, -0.03, -0.055);
  const edges = [0.05, 0.135, 0.225, 0.315, 0.405, 0.495, STRIPE];
  for (let i = 0; i + 1 < edges.length; i++) strip(m, "body", f, u0, u1, edges[i]! + (i ? 0.016 : 0), edges[i + 1]!, -0.008, -0.045);
  strip(m, "stripeGreen", f, u0, u1, STRIPE, MID, PANE + 0.004);
  strip(m, "stripeYellow", f, u0, u1, MID, LOW, PANE + 0.004);
  // one pane from post to post, its upper part a shade lighter over the hopper window's seam
  strip(m, "glass", f, u0, u1, LOW, 1.72, PANE);
  strip(m, "glassHigh", f, u0, u1, 1.72, HEAD, PANE);
  strip(m, "seam", f, u0, u1, 1.714, 1.726, PANE + 0.004, PANE - 0.01);
  badge(m, f);
  paint(m, "white", f, PANE + 0.004, text("18", 0.53, 1.965, 0.085, 0.055, 0.012, 0.016));
  // the head and its rain lip, leaning out over the pane
  strip(m, "body", f, u0, u1, HEAD, METROCABLE.roof, 0);
  const s = f === "+x" ? 1 : -1;
  const x = metrocableHalf(2.2)[0];
  const z = opening(f, 2.2) - 0.02;
  solid(m, "body", [-z, z].map((zz) => [[s * (x - 0.03), 2.245, zz], [s * (x + 0.075), 2.185, zz], [s * (x + 0.075), 2.16, zz], [s * (x - 0.03), 2.2, zz]] as Vec3[]));
}

/** The side away from the platform: one undivided pane down to the plain panel, two slots at its foot. */
function closedSide(m: MeshBuilder): void {
  const f: Face = "-z";
  const u1 = (y: number): number => opening(f, y) + 0.02;
  const u0 = (y: number): number => -u1(y);
  strip(m, "groove", f, (y) => u0(y) + 0.006, (y) => u1(y) - 0.006, METROCABLE.foot + 0.005, 0.3, -0.03, -0.055);
  for (const [a, b] of [[0.05, 0.12], [0.134, 0.215], [0.229, STRIPE]] as const) strip(m, "body", f, u0, u1, a, b, -0.008, -0.045);
  strip(m, "glass", f, u0, u1, STRIPE, 1.72, PANE);
  strip(m, "glassHigh", f, u0, u1, 1.72, HEAD, PANE);
  strip(m, "body", f, u0, u1, HEAD, METROCABLE.roof, 0);
}

/** The door side: two plug leaves in white frames, the upright bars of the outside rack across their panes. */
function doorSide(m: MeshBuilder): void {
  const f: Face = "+z";
  const u1 = (y: number): number => opening(f, y) + 0.02;
  strip(m, "frame", f, (y) => -u1(y), u1, METROCABLE.foot, 2.2, -0.03);
  strip(m, "body", f, (y) => -u1(y), u1, 2.2, METROCABLE.roof, 0);
  const [y0, y1] = [0.1, 2.15];
  for (const s of [-1, 1]) m.scope(s > 0 ? "right leaf" : "left leaf", () => {
    const outer = (y: number): number => opening(f, y) - 0.012;
    const leaf = (mat: string, a: Edge, b: Edge, lo: number, hi: number, out: number, back = -0.04): void => {
      const neg = (e: Edge): Edge => (typeof e === "number" ? -e : (y) => -e(y));
      if (s > 0) strip(m, mat, f, a, b, lo, hi, out, back);
      else strip(m, mat, f, neg(b), neg(a), lo, hi, out, back);
    };
    const inner = (y: number): number => outer(y) - 0.055;
    leaf("body", 0.012, 0.06, y0, y1, 0.02);
    leaf("body", inner, outer, y0, y1, 0.02);
    leaf("body", 0.06, inner, y0, 0.55, 0.012);
    leaf("body", 0.06, inner, 2.08, y1, 0.02);
    leaf("glass", 0.06, inner, 0.55, 1.72, 0.004);
    leaf("glassHigh", 0.06, inner, 1.72, 2.08, 0.004);
    m.scope("rack", () => {
      for (const t of [0.31, 0.65]) leaf("body", (y) => 0.06 + (inner(y) - 0.06) * t - 0.02, (y) => 0.06 + (inner(y) - 0.06) * t + 0.02, 0.6, 1.8, 0.033, 0.018);
      for (const y of [0.66, 1.74]) leaf("frame", 0.05, (h) => inner(h) + 0.01, y - 0.014, y + 0.014, 0.022, 0);
    });
  });
  m.scope("meeting rubber", () => strip(m, "rubber", f, -0.012, 0.012, y0, y1, 0.01, -0.04));
  m.scope("door track", () => strip(m, "frame", f, -0.5, 0.5, 2.16, 2.195, 0.03, -0.045));
}

function corners(m: MeshBuilder): void {
  m.scope("corner posts", () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid(m, "body", PROFILE.map(([y]) => {
      const [hx, hz] = metrocableHalf(y);
      const [r, d] = [0.05, 0.07];
      const pts: Array<[number, number]> = [[hx - POST, hz], ...[0, 1, 2, 3, 4].map((i): [number, number] => {
        const t = (Math.PI / 2) * (1 - i / 4);
        return [hx - r + r * Math.cos(t), hz - r + r * Math.sin(t)];
      }), [hx, hz - POST], [hx - d, hz - POST], [hx - POST, hz - d]];
      return pts.map(([x, z]): Vec3 => [sx * x, y, sz * z]);
    }));
  });
  // the black wedges over the corners at the waist, their points toward the pane's middle
  m.scope("bumpers", () => {
    const { hx, hz } = METROCABLE;
    const outline: ReadonlyArray<readonly [number, number]> = [[0.035, 0.98], [0.035, 1.23], [0, 1.262], [-0.14, 1.262], [-0.26, 1.2], [-0.315, 1.13], [-0.27, 1.065], [-0.12, 0.965], [0, 0.95]];
    const [cu, cy] = [-0.1, 1.11];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const ring = (x: number, k: number): Vec3[] => outline.map(([u, y]): Vec3 => [sx * x, cy + (y - cy) * k, sz * (hz + cu + (u - cu) * k)]);
      solid(m, "rubber", [ring(hx - 0.1, 0.98), ring(hx + 0.012, 1), ring(hx + 0.04, 0.9), ring(hx + 0.052, 0.62)]);
    }
  });
}

/** Under the floor: the dark pan, the boarding step on the door side with the sill plate over it, the guide rail opposite. */
function underside(m: MeshBuilder): void {
  const [hx, hz] = metrocableHalf(METROCABLE.foot);
  const plan = (d: number, y: number): Vec3[] => {
    const [x, z, c] = [hx - d, hz - d, 0.06];
    return [[x, y, z - c], [x - c, y, z], [-x + c, y, z], [-x, y, z - c], [-x, y, -z + c], [-x + c, y, -z], [x - c, y, -z], [x, y, -z + c]];
  };
  m.scope("pan", () => solid(m, "dark", [plan(0.05, 0), plan(0.012, 0.03), plan(0.012, 0.062)]));
  m.scope("boarding step", () => {
    const slab = (w: number, z1: number, y: number): Vec3[] => [[-w, y, 0.7], [w, y, 0.7], [w, y, z1 - 0.08], [w - 0.08, y, z1], [-w + 0.08, y, z1], [-w, y, z1 - 0.08]];
    solid(m, "frame", [slab(0.5, 0.96, 0.03), slab(0.52, 0.975, 0.045), slab(0.52, 0.975, 0.09)]);
    solid(m, "tread", [slab(0.5, 0.96, 0.088), slab(0.5, 0.96, 0.1)].map((g) => g.map(([x, y, z]): Vec3 => [x, y, Math.max(z, 0.71)])));
  });
  m.scope("sill plate", () => {
    const z = metrocableHalf(METROCABLE.sill)[1];
    block(m, "steel", -0.5, 0.5, METROCABLE.sill - 0.035, METROCABLE.sill, z - 0.02, z + 0.034);
  });
  m.scope("guide rail", () => {
    const path: Vec3[] = [[-0.6, 0.04, -0.66], [-0.6, 0.03, -0.82], [0.6, 0.03, -0.82], [0.6, 0.04, -0.66]];
    for (let i = 0; i + 1 < path.length; i++) m.rod("arm", path[i]!, path[i + 1]!, 0.017, 8);
  });
}

/** Between the posts' tops, over the roof: the suspension frame on rubber mounts, the solar panel, the cables. */
function roofGear(m: MeshBuilder): void {
  const [hx, hz] = metrocableHalf(METROCABLE.roof);
  const y = METROCABLE.roof;
  m.scope("roof", () => block(m, "roof", -hx + 0.05, hx - 0.05, y - 0.1, y - 0.015, -hz + 0.05, hz - 0.05));
  m.scope("suspension", () => {
    for (const sx of [-1, 1]) {
      const x = sx * 0.4;
      // the beam across the cabin, on a rubber mount beside each corner post, and the post's white gusset
      block(m, "gear", x - 0.045, x + 0.045, y + 0.03, y + 0.15, -0.5, 0.5);
      for (const sz of [-1, 1]) {
        disc3(m, "rubber", [x, y - 0.02, sz * 0.44], [x, y + 0.035, sz * 0.44], 0.055, 10);
        disc3(m, "gear", [x, y + 0.145, sz * 0.44], [x, y + 0.175, sz * 0.44], 0.05, 10);
        disc3(m, "rubber", [x, y + 0.17, sz * 0.44], [x, y + 0.2, sz * 0.44], 0.035, 8);
        const [px, pz] = metrocableHalf(2.4);
        solid(m, "body", [-0.012, 0.012].map((d) => ([[pz - 0.05, 2.45], [pz - 0.24, 2.45], [pz - 0.25, 2.4], [pz - 0.14, 2.37], [pz - 0.05, 2.25]] as const).map(([z, v]): Vec3 => [sx * (px - 0.07) + d, v, sz * z])));
      }
    }
    block(m, "gear", -0.45, 0.45, y + 0.045, y + 0.165, -0.08, 0.2);
    block(m, "gear", -0.13, 0.13, y + 0.02, y + 0.21, -0.16, 0.28);
    // the tie rails between the posts' tops on both sides
    for (const sz of [-1, 1]) m.rod("arm", [-0.46, 2.4, sz * 0.55], [0.46, 2.4, sz * 0.55], 0.014, 6);
    // the door gear's box and its white cylinder
    block(m, "arm", -0.3, 0.02, y - 0.02, y + 0.12, 0.34, 0.39);
    m.rod("body", [0.05, y + 0.06, -0.3], [0.33, y + 0.06, -0.3], 0.04, 10);
    block(m, "dark", -0.33, -0.16, y - 0.02, y + 0.1, -0.42, -0.24);
  });
  m.scope("solar panel", () => {
    const top = 2.6;
    block(m, "body", -0.33, 0.33, top - 0.035, top, -0.72, -0.1);
    m.facets("solar", ([[-0.31, -0.12], [0.31, -0.12], [0.31, -0.7], [-0.31, -0.12], [0.31, -0.7], [-0.31, -0.7]] as const).map(([x, z]): Vec3 => [x, top + 0.004, z]), [0, 1, 0]);
    for (const x of [-0.28, 0.28]) {
      block(m, "body", x - 0.018, x + 0.018, y - 0.02, top - 0.03, -0.17, -0.135);
      solid(m, "body", [-0.012, 0.012].map((d) => ([[-0.165, 2.4], [-0.165, 2.44], [-0.36, 2.57], [-0.4, 2.57]] as const).map(([z, v]): Vec3 => [x + d, v, z])));
      block(m, "body", x - 0.018, x + 0.018, y - 0.02, top - 0.03, -0.56, -0.53);
    }
    m.rod("frame", [0.05, top - 0.01, -0.4], [0.05, top + 0.13, -0.4], 0.006, 5);
  });
}

/** An upright or slanting cylinder between two points. */
const disc3 = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r: number, n: number): void => m.rod(mat, a, b, r, n);

/** The hanger arm's centre line across the rope [z, y] and its depth there: foot on the frame, curve, upright. */
export const METROCABLE_ARM: ReadonlyArray<readonly [z: number, y: number, depth: number]> = [
  [0.06, 2.36, 0.2], [0.14, 2.5, 0.185], [0.25, 2.65, 0.175], [0.345, 2.8, 0.17], [0.41, 2.95, 0.165], [0.445, 3.1, 0.16],
  [0.45, 3.25, 0.155], [0.45, 4.05, 0.14], [0.45, 4.27, 0.18],
];

function arm(m: MeshBuilder): void {
  m.scope("arm", () => solid(m, "arm", METROCABLE_ARM.map(([z, y, d], i) => {
    const p = METROCABLE_ARM[Math.max(0, i - 1)]!;
    const q = METROCABLE_ARM[Math.min(METROCABLE_ARM.length - 1, i + 1)]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nz, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    const [w, h, c] = [0.07, d / 2, 0.025];
    return ([[-w, -h + c], [-w, h - c], [-w + c, h], [w - c, h], [w, h - c], [w, -h + c], [w - c, -h], [-w + c, -h]] as const)
      .map(([x, o]): Vec3 => [x, y + ny * o, z + nz * o]);
  })));
  m.scope("sleeve", () => {
    // the bolted plates round the upright, their upper and lower clamps
    for (const s of [-1, 1]) block(m, "arm", s > 0 ? 0.066 : -0.09, s > 0 ? 0.09 : -0.066, 3.08, 3.46, 0.36, 0.55);
    for (const y of [3.1, 3.42]) block(m, "gear", -0.1, 0.1, y - 0.022, y + 0.022, 0.345, 0.565);
    for (const y of [3.18, 3.26, 3.34]) for (const z of [0.4, 0.51]) m.rod("gear", [-0.102, y, z], [0.102, y, z], 0.014, 6);
    solid(m, "gear", [-0.015, 0.015].map((x): Vec3[] => [[x, 3.17, 0.37], [x, 3.12, 0.37], [x, 3.15, 0.25], [x, 3.17, 0.25]]));
  });
  m.scope("door lever", () => {
    // the lever's arm and small roller over the sleeve, its rod, the bracket and the black bellows on the roof
    m.rod("gear", [0, 3.5, 0.5], [0, 3.52, 0.66], 0.018, 6);
    disc(m, "roller", "z", 0, 3.52, 0.036, 0.63, 0.69, 10);
    m.rod("arm", [0, 3.52, 0.6], [0, 2.86, 0.6], 0.013, 6);
    solid(m, "arm", [-0.03, 0.03].map((x): Vec3[] => [[x, 3.1, 0.5], [x, 2.9, 0.44], [x, 2.84, 0.57], [x, 2.84, 0.68], [x, 2.88, 0.68]]));
    for (let i = 0; i < 4; i++) {
      m.rod("rubber", [0, 2.525 + i * 0.078, 0.58], [0, 2.587 + i * 0.078, 0.58], 0.06, 12);
      m.rod("white", [0, 2.585 + i * 0.078, 0.58], [0, 2.606 + i * 0.078, 0.58], 0.046, 10);
    }
    m.rod("gear", [0, 2.23, 0.56], [0, 2.53, 0.58], 0.02, 8);
    const cable: Vec3[] = [[-0.09, 3.0, 0.45], [-0.1, 2.72, 0.37], [-0.12, 2.56, 0.24], [-0.2, 2.5, 0.2], [-0.32, 2.47, 0.32], [-0.42, 2.38, 0.46], [-0.45, 2.23, 0.52]];
    for (let i = 0; i + 1 < cable.length; i++) m.rod("frame", cable[i]!, cable[i + 1]!, 0.011, 5);
  });
}

/** The detachable grip: black casting from the arm's head to the rope, long rope guides, two leaning coil springs, the roller. */
function grip(m: MeshBuilder): void {
  const r = METROCABLE.rope;
  m.scope("head", () => {
    block(m, "arm", -0.09, 0.09, r - 0.15, r + 0.03, 0.34, 0.56);
    disc(m, "gear", "x", 0.45, r - 0.05, 0.075, -0.13, 0.13, 12);
  });
  m.scope("casting", () => {
    const sec: ReadonlyArray<readonly [number, number]> = [[-0.07, r - 0.04], [0.02, r - 0.1], [0.35, r - 0.12], [0.36, r - 0.02], [0.28, r + 0.05], [0.02, r + 0.07], [-0.07, r + 0.04]];
    solid(m, "grip", [-0.18, 0.18].map((x) => sec.map(([z, y]): Vec3 => [x, y, z])));
    const round = (x: number, h: number, w: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => [x, r + h * Math.sin((i * Math.PI) / 5), w * Math.cos((i * Math.PI) / 5)]);
    for (const s of [-1, 1]) solid(m, "grip", [round(s * 0.15, 0.052, 0.055), round(s * 0.32, 0.036, 0.042), round(s * 0.6, 0.02, 0.024)]);
    // the lever's plates and the pins at both sides
    for (const x of [-0.205, 0.205]) block(m, "grip", x - 0.022, x + 0.022, r - 0.05, r + 0.1, 0.07, 0.25);
    for (const z of [0.1, 0.22]) disc(m, "gear", "x", z, r + 0.03, 0.028, -0.25, 0.25, 8);
  });
  m.scope("guide wheels", () => {
    for (const x of [-0.12, 0.12]) disc(m, "dark", "z", x, r - 0.12, 0.055, -0.02, 0.05, 12);
  });
  m.scope("springs", () => {
    // from the casting up and out to the door side
    const [a, b]: [Vec3, Vec3] = [[0, r + 0.06, 0.1], [0, r + 0.345, 0.32]];
    const p = (t: number, x: number): Vec3 => [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (const x of [-0.085, 0.085]) {
      m.rod("gear", p(0, x), p(1, x), 0.05, 8);
      for (let i = 0; i < 6; i++) m.rod("grip", p(0.09 + i * 0.145, x), p(0.185 + i * 0.145, x), 0.076, 12);
      m.rod("grip", p(0.955, x), p(1.03, x), 0.06, 10);
    }
    m.rod("gear", [-0.14, b[1], b[2]], [0.14, b[1], b[2]], 0.025, 8);
  });
  m.scope("roller", () => {
    m.rod("gear", [0, r - 0.06, 0.54], [0, r - 0.06, 0.66], 0.035, 8);
    disc(m, "roller", "z", 0, r - 0.06, 0.05, 0.64, 0.68, 12);
    disc(m, "roller", "z", 0, r - 0.06, 0.08, 0.68, 0.74, 14);
  });
}

export function drawMetrocable(m: MeshBuilder): void {
  m.scope("body", () => {
    m.scope("ends", () => { endFace(m, "+x"); endFace(m, "-x"); });
    m.scope("closed side", () => closedSide(m));
    m.scope("doors", () => doorSide(m));
    corners(m);
    underside(m);
  });
  m.scope("roof", () => roofGear(m));
  m.scope("hanger", () => {
    arm(m);
    grip(m);
  });
}

/** The low level: the waisted body with its corner posts, the striped ends, the bent arm and the grip. */
export function drawMetrocableLod(m: MeshBuilder): void {
  const { rope, top } = METROCABLE;
  const ys = [0, STRIPE, 1.14, 2.4];
  const ring = (y: number): Vec3[] => {
    const [x, z] = metrocableHalf(y);
    const c = 0.13;
    return [[x, y, z - c], [x - c, y, z], [-x + c, y, z], [-x, y, z - c], [-x, y, -z + c], [-x + c, y, -z], [x - c, y, -z], [x, y, -z + c]];
  };
  const p = (y: number, k: number): Vec3 => ring(y)[k % 8]!;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) {
    const [a, b] = [p(ys[i]!, k), p(ys[i]!, k + 1)];
    lodPolygon(m, k % 2 === 0 || i === 0 ? "body" : LOD_GLASS, [a, b, p(ys[i + 1]!, k + 1), p(ys[i + 1]!, k)], [a[0] + b[0], 0, a[2] + b[2]]);
  }
  lodPolygon(m, "roof", ring(ys[3]!), [0, 1, 0]);
  lodPolygon(m, "dark", ring(0), [0, -1, 0]);
  for (const f of ["+x", "-x"] as const) for (const [mat, y0, y1] of [["stripeGreen", STRIPE, MID], ["stripeYellow", MID, LOW]] as const) {
    const u = opening(f, y0);
    lodPolygon(m, mat, [at(f, -u, y0, 0.012), at(f, u, y0, 0.012), at(f, u, y1, 0.012), at(f, -u, y1, 0.012)], normal(f));
  }
  // the white head under the open frame
  for (const f of ["+x", "-x", "+z", "-z"] as const) {
    const u = (y: number): number => opening(f, y);
    lodPolygon(m, "body", [at(f, -u(2.14), 2.14, 0.012), at(f, u(2.14), 2.14, 0.012), at(f, u(2.4), 2.4, 0.012), at(f, -u(2.4), 2.4, 0.012)], normal(f));
  }
  // the arm: a three-sided bar from the roof out to the door side and up to the grip
  const path: ReadonlyArray<readonly [number, number]> = [[0.08, 2.39], [0.45, 3.1], [0.45, rope - 0.1]];
  for (let i = 0; i < 2; i++) {
    const s = ([z, y]: readonly [number, number]): Vec3[] => [[-0.08, y, z - 0.08], [0.08, y, z - 0.08], [0, y, z + 0.1]];
    const [a, b] = [s(path[i]!), s(path[i + 1]!)];
    for (let k = 0; k < 3; k++) m.quad("arm", a[k]!, b[k]!, b[(k + 1) % 3]!, a[(k + 1) % 3]!);
  }
  lodBlock(m, -0.3, 0.3, rope - 0.12, rope + top, -0.06, 0.5, { side: "grip", bottom: "grip" });
}

const PALETTE: Record<string, MaterialSpec> = {
  body: { color: "#eef0ef", metallic: 0.15, roughness: 0.4 },
  roof: { color: "#b9bdbd", metallic: 0.15, roughness: 0.6 },
  groove: { color: "#5d6163", metallic: 0.1, roughness: 0.7 },
  stripeGreen: { color: "#12964a", metallic: 0.05, roughness: 0.45 },
  stripeYellow: { color: "#f3c318", metallic: 0.05, roughness: 0.45 },
  glass: { color: "#33323c", metallic: 0.3, roughness: 0.08, glass: true },
  glassHigh: { color: "#444452", metallic: 0.3, roughness: 0.08, glass: true },
  seam: { color: "#5c5d6a", metallic: 0.2, roughness: 0.4 },
  badge: { color: "#15171a", metallic: 0.05, roughness: 0.5 },
  white: { color: "#f3f4f2", metallic: 0, roughness: 0.5 },
  arm: { color: "#c3c7c8", metallic: 0.35, roughness: 0.45 },
  gear: { color: "#8f9598", metallic: 0.35, roughness: 0.5 },
  grip: { color: "#2c2f33", metallic: 0.4, roughness: 0.5 },
  roller: { color: "#dcdcd4", metallic: 0.05, roughness: 0.6 },
  tread: { color: "#9ea3a5", metallic: 0.3, roughness: 0.6 },
  solar: { color: "#2b3a55", metallic: 0.35, roughness: 0.25 },
};

/** The cabin's spec: the datums and the rope as every kit cabin states them, its drawing this module's own. */
export function metrocableSpec(): CabinSpec {
  const { rope, sill, top, hx, hz, posts } = METROCABLE;
  return {
    hx, hz, corner: 0.05, sill,
    stations: [[0, 0.1, "body"], [1.14, 0, "body"], [posts, 0.25, "body"]],
    glass: { y0: STRIPE, y1: HEAD },
    posts: { xs: [], zs: [], mat: "body" },
    doors: { x: [[-0.55, 0.55]], y1: 2.15, mat: "frame" },
    hanger: { kind: "grip", rope, top },
    palette: PALETTE,
    own: { draw: drawMetrocable, lod: (palette) => cabinLod({ palette, parts: [{ draw: drawMetrocableLod }] }) },
  };
}
