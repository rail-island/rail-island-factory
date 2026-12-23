// The Peak 2 Peak 3S gondola's cabin, Whistler Blackcomb (docs/models/world-cabins.md), drawn through
// the cabin kit's `own` hook (cabinKit.ts) on its datums: the track ropes at 5.40, the door sill at
// 0.42, the underside (the guide rail) at 0, the top at 5.945. Rope along x, the door side +z.
//
// Measured on assets/peak-2-peak: one camera a photograph and one cabin were solved together from the
// corners seen in six of them (4 to 13 cabin heights away; residuals about 1 % of the cabin). All
// lengths here are in cabin heights H, floor 0 to roof 1:
// - the shell: half length 0.575 at the floor, 0.72 at 0.42, 0.575 at the roof; half width 0.53, 0.625
//   and 0.54: all four sides are barrels, their glass from 0.31 to under the roof;
// - the arm, in the plane across the rope: up from a beam across the roof, out to 0.59 on the door
//   side at 1.6, back in to 0.40 at the carriage, where it hangs on a pin outside the sheaves;
// - the roof frame: two trusses along the rope at +-0.355, their ends on four rubber mounts;
// - the carriage: sheaves 0.077 in radius at +-0.19 and +-0.42, posts at +-0.30;
// - the ropes 2.42 over the floor. With the game's rope and sill heights that leaves H = 2.2 m and the
//   hanger drawn 5 % short.
// Only one side has doors: the arm bends out on that side and the guide rail runs under it.

import type { CabinSpec } from "./cabinKit.ts";
import { bar, disc } from "./cableCabins.ts";
import { lodBar } from "./lodAir.ts";
import { LOD_GLASS, LOD_PALETTE, lodBlock, lodPolygon } from "./lodKit.ts";
import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

type Pt = readonly [number, number];

const ROPE = 5.4;
const SILL = 0.42;
const TOP = 5.945;
/** Half the track ropes' spacing. */
const TRACK = 0.4;
const FLOOR = 0.24;
/** The cabin's height, floor to roof: the unit of the measurements. */
const H = 2.2;
const ROOF = FLOOR + H;

/** The barrel by height: 0 at the narrow floor and roof, 1 at the widest. */
const BULGE: readonly Pt[] = [[0, 0], [0.1, 0.36], [0.2, 0.65], [0.31, 0.89], [0.42, 1], [0.54, 0.98], [0.65, 0.85], [0.75, 0.67], [0.86, 0.42], [0.93, 0.22], [1, 0]];
const bulge = (h: number): number => {
  for (let i = 0; i + 1 < BULGE.length; i++) {
    const [[a, p], [b, q]] = [BULGE[i]!, BULGE[i + 1]!];
    if (h <= b) return p + ((q - p) * (h - a)) / (b - a);
  }
  return 0;
};
/** Half length and half width at h, metres. */
export const peakHalf = (h: number): [number, number] => {
  const k = bulge(h);
  return [H * (0.575 + 0.145 * k), H * ((h < 0.42 ? 0.53 : 0.54) + (h < 0.42 ? 0.095 : 0.085) * k)];
};
const yOf = (h: number): number => FLOOR + H * h;

/** The glass's foot, and the red rims round every face. */
const G = 0.31;
const HEAD = 0.975;
const RIM_X = 0.095;
const RIM_Z = 0.085;

/** How deep the flanks go that close the steps between the skin, the bars and the glass. */
const SHUT = -0.03;

type Face = "+x" | "-x" | "+z" | "-z";
const isEnd = (f: Face): boolean => f[1] === "x";
/** A point of a face: `u` cabin heights to the right as read from outside, h up, `out` metres proud of the red. */
function at(f: Face, u: number, h: number, out: number): Vec3 {
  const [hx, hz] = peakHalf(h);
  const y = yOf(h);
  const v = u * H;
  if (f === "+x") return [hx + out, y, -v];
  if (f === "-x") return [-hx - out, y, v];
  return f === "+z" ? [v, y, hz + out] : [-v, y, -hz - out];
}
const normal = (f: Face): Vec3 => (isEnd(f) ? [f === "+x" ? 1 : -1, 0, 0] : [0, 0, f === "+z" ? 1 : -1]);
/** Half a face's opening between the rims at h. */
const opening = (f: Face, h: number): number => (isEnd(f) ? peakHalf(h)[1] - RIM_Z : peakHalf(h)[0] - RIM_X) / H;

type Edge = number | ((h: number) => number);
const edge = (e: Edge, h: number): number => (typeof e === "number" ? e : e(h));

/** A strip on a face that follows its curve between two heights; with `back`, a raised one with its flanks. */
function strip(m: MeshBuilder, mat: string, f: Face, u0: Edge, u1: Edge, h0: number, h1: number, out: number, back?: number): void {
  const hs = [h0, ...BULGE.map(([h]) => h).filter((h) => h > h0 + 1e-6 && h < h1 - 1e-6), h1];
  const pts: Vec3[] = [];
  const quad = (q: readonly Vec3[]): void => { pts.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!); };
  for (let i = 0; i + 1 < hs.length; i++) {
    const [a, b] = [hs[i]!, hs[i + 1]!];
    quad([at(f, edge(u0, a), a, out), at(f, edge(u1, a), a, out), at(f, edge(u1, b), b, out), at(f, edge(u0, b), b, out)]);
  }
  m.facets(mat, pts, normal(f));
  if (back === undefined) return;
  const n = normal(f);
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) {
    pts.splice(0);
    for (let i = 0; i + 1 < hs.length; i++) {
      const [a, b] = [hs[i]!, hs[i + 1]!];
      quad([at(f, edge(u, a), a, back), at(f, edge(u, a), a, out), at(f, edge(u, b), b, out), at(f, edge(u, b), b, back)]);
    }
    m.facets(mat, pts, [n[2] * s, 0, -n[0] * s]);
  }
  for (const [h, s] of [[h0, -1], [h1, 1]] as const) {
    pts.splice(0);
    quad([at(f, edge(u0, h), h, out), at(f, edge(u1, h), h, out), at(f, edge(u1, h), h, back), at(f, edge(u0, h), h, back)]);
    m.facets(mat, pts, [0, s, 0]);
  }
}

/** A convex decal [u, h] on a face. */
function decal(m: MeshBuilder, mat: string, f: Face, p: readonly Pt[], out: number): void {
  const q = p.map(([u, h]) => at(f, u, h, out));
  m.facets(mat, q.slice(2).flatMap((c, i) => [q[0]!, q[i + 1]!, c]), normal(f));
}

/** Capitals on a face: from u0 to u1, h0 to h0 + size. */
function letters(m: MeshBuilder, mat: string, f: Face, text: string, u0: number, u1: number, h0: number, size: number, stroke: number, out: number): void {
  const pitch = (u1 - u0) / text.length;
  const w = pitch * 0.97;
  m.facets(mat, strokeText(text, u0, h0, size, w, pitch - w, false, stroke).map(([u, h]) => at(f, u, h, out)), normal(f));
}

/** A ribbon of varying width along [u, h, width]. */
function ribbon(m: MeshBuilder, mat: string, f: Face, p: ReadonlyArray<readonly [number, number, number]>, out: number): void {
  const e = p.map(([u, h, w], i): [Pt, Pt] => {
    const [a, b] = [p[Math.max(0, i - 1)]!, p[Math.min(p.length - 1, i + 1)]!];
    const [du, dh] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(du, dh);
    return [[u - (dh / l) * (w / 2), h + (du / l) * (w / 2)], [u + (dh / l) * (w / 2), h - (du / l) * (w / 2)]];
  });
  for (let i = 0; i + 1 < e.length; i++) decal(m, mat, f, [e[i]![0], e[i + 1]![0], e[i + 1]![1], e[i]![1]], out);
}

/** The signpost logo: a white-edged hexagon, red then black behind PEAK 2 PEAK. */
function logo(m: MeshBuilder, f: Face, c: number, h: number, half: number): void {
  const k = 0.046;
  const hex = (d: number): Pt[] => [[c - half + d * 1.35, h], [c - half + k + d * 0.45, h - k + d], [c + half - k - d * 0.45, h - k + d], [c + half - d * 1.35, h], [c + half - k - d * 0.45, h + k - d], [c - half + k + d * 0.45, h + k - d]];
  decal(m, "white", f, hex(0), 0.007);
  const [l, bl, br, r, tr, tl] = hex(0.0085) as [Pt, Pt, Pt, Pt, Pt, Pt];
  const [s0, s1]: [Pt, Pt] = [[c - 0.03, bl[1]], [c + 0.02, tr[1]]];
  decal(m, "logoRed", f, [l, bl, s0, s1, tl], 0.011);
  decal(m, "logoBlack", f, [s0, br, r, tr, s1], 0.011);
  const w = half - k - 0.004;
  for (const [t, a, b] of [["PEAK", -w, -0.24 * w], ["2", -0.12 * w, 0.09 * w], ["PEAK", 0.24 * w, w]] as const) letters(m, "white", f, t, c + a, c + b, h - 0.02, 0.04, Math.min(0.0115, w * 0.042), 0.015);
}

/** The dark swirl under the lettering. */
const SWIRL: ReadonlyArray<readonly [number, number, number]> = [
  [-0.46, 0.05, 0.012], [-0.35, 0.082, 0.026], [-0.27, 0.105, 0.05], [-0.21, 0.07, 0.066], [-0.13, 0.055, 0.036], [-0.02, 0.085, 0.036], [0.05, 0.075, 0.04], [0.13, 0.042, 0.03],
  [0.27, 0.036, 0.026], [0.4, 0.06, 0.032], [0.49, 0.105, 0.046], [0.49, 0.155, 0.04], [0.4, 0.188, 0.024], [0.24, 0.2, 0.014], [0.08, 0.196, 0.006],
];

/** The swirl's points with one more eased in between each pair (Catmull-Rom). */
const SMOOTH = SWIRL.flatMap((p, i): Array<readonly [number, number, number]> => {
  if (i + 1 >= SWIRL.length) return [p];
  const [a, c, d] = [SWIRL[Math.max(0, i - 1)]!, SWIRL[i + 1]!, SWIRL[Math.min(SWIRL.length - 1, i + 2)]!];
  const on = (k: 0 | 1 | 2): number => (9 * (p[k] + c[k]) - a[k] - d[k]) / 16;
  return [p, [on(0), on(1), on(2)]];
});

// ---------------------------------------------------------------------------
// the cabin

/** The dark pillars either side of a long side's middle pane. */
const PILLAR: Pt = [0.275, 0.385];

function endFace(m: MeshBuilder, f: Face, number?: string): void {
  const o = (h: number): number => opening(f, h);
  const left = (h: number): number => -o(h);
  strip(m, "body", f, left, o, 0, G, 0, SHUT);
  strip(m, "body", f, left, o, HEAD, 1, 0, SHUT);
  m.scope("window", () => {
    strip(m, "bar", f, left, o, G, G + 0.035, -0.01, SHUT);
    strip(m, "bar", f, left, o, 0.862, HEAD, -0.012, SHUT);
    for (const k of [-1, 1]) {
      const inner = k * 0.017;
      const outer = (h: number): number => k * o(h);
      const a: Edge = k > 0 ? inner : outer, b: Edge = k > 0 ? outer : inner;
      strip(m, "glass", f, a, b, G + 0.035, 0.862, -0.014);
      // the vent flap in its silver frame under the roof, the rail behind the pane
      const inset = (e: Edge, d: number) => (h: number): number => edge(e, h) + d;
      strip(m, "silver", f, inset(a, 0.008), inset(b, -0.008), 0.882, 0.966, -0.006);
      strip(m, "bar", f, inset(a, 0.02), inset(b, -0.02), 0.893, 0.957, -0.002);
      strip(m, "silver", f, inset(a, 0.02), inset(b, -0.02), 0.652, 0.659, -0.009);
    }
    strip(m, "bar", f, -0.017, 0.017, G + 0.035, HEAD, 0.002, SHUT);
  });
  m.scope("lettering", () => {
    ribbon(m, "swirl", f, SMOOTH, 0.003);
    logo(m, f, -0.235, 0.188, 0.3);
    letters(m, "white", f, "WHISTLER", -0.1, 0.19, 0.1, 0.031, 0.0078, 0.009);
    letters(m, "white", f, "BLACKCOMB", 0.2, 0.445, 0.1, 0.031, 0.005, 0.009);
    if (number) letters(m, "white", f, number, -0.57, -0.51, 0.352, 0.036, 0.0065, -0.003);
  });
}

function longSide(m: MeshBuilder, f: Face): void {
  const o = (h: number): number => opening(f, h);
  const left = (h: number): number => -o(h);
  const door = f === "+z";
  const [p0, p1] = PILLAR;
  strip(m, "body", f, left, o, 0, G, 0, SHUT);
  strip(m, "body", f, left, o, HEAD, 1, 0, SHUT);
  m.scope("windows", () => {
    for (const k of [-1, 1]) {
      const end = (h: number): number => k * o(h);
      const band = (mat: string, a: number, b: Edge, h0: number, h1: number, out: number, back?: number): void => (k > 0 ? strip(m, mat, f, a, b, h0, h1, out, back) : strip(m, mat, f, b, -a, h0, h1, out, back));
      band("glass", p1, end, G, HEAD, -0.014);
      band("bar", p0, k * p1, G, HEAD, -0.006, SHUT);
      // the joint's lit edge, the rail behind the pane
      band("silver", p1 - 0.007, k * (p1 - 0.004), G + 0.02, HEAD - 0.02, -0.003);
      band("silver", p1 + 0.012, (h) => k * (o(h) - 0.01), 0.655, 0.661, -0.009);
    }
    if (!door) {
      strip(m, "glass", f, -p0, p0, G, HEAD, -0.014);
      strip(m, "seat", f, -p0 + 0.02, p0 - 0.02, 0.46, 0.55, -0.01);
      strip(m, "silver", f, -p0 + 0.012, p0 - 0.012, 0.655, 0.661, -0.009);
      strip(m, "bar", f, -0.5, 0.48, 0.012, 0.034, 0.005);
    }
  });
  if (door) m.scope("doors", () => {
    const LIFT = 0.016; // the leaves slide outside the side
    for (const k of [-1, 1]) {
      const span = (mat: string, a: number, b: number, h0: number, h1: number, out: number, back?: number): void => strip(m, mat, f, k > 0 ? a : -b, k > 0 ? b : -a, h0, h1, out, back);
      span("body", 0.004, p0 + 0.02, 0.012, G, LIFT, -0.01);
      span("bar", 0.004, p0 + 0.02, G, HEAD, LIFT, SHUT);
      span("glass", 0.024, p0 - 0.004, G + 0.03, HEAD - 0.045, LIFT + 0.004);
      span("silver", 0.024, p0 - 0.004, 0.655, 0.661, LIFT + 0.008);
      span("silver", 0.01, 0.015, G + 0.05, 0.8, LIFT + 0.005);
    }
    // the gap between the leaves, down to the floor
    strip(m, "bar", f, -0.004, 0.004, 0, HEAD, 0.004);
    // the resort's emblem on the left leaf's pane, its name under it
    ribbon(m, "white", f, [[-0.215, 0.385, 0.004], [-0.19, 0.4, 0.009], [-0.172, 0.385, 0.012], [-0.165, 0.37, 0.004]], LIFT + 0.008);
    ribbon(m, "white", f, [[-0.172, 0.385, 0.004], [-0.145, 0.405, 0.01], [-0.112, 0.395, 0.012], [-0.115, 0.375, 0.008], [-0.15, 0.37, 0.005]], LIFT + 0.0085);
    strip(m, "white", f, -0.22, -0.1, 0.352, 0.359, LIFT + 0.008);
    // the running rail over the leaves
    strip(m, "bar", f, -0.52, 0.52, HEAD - 0.002, HEAD + 0.01, 0.024, -0.01);
  });
  m.scope("lettering", () => {
    if (!door) {
      ribbon(m, "swirl", f, SMOOTH.map(([u, h, w]) => [u * 1.12 + 0.05, h, w] as const), 0.003);
      logo(m, f, -0.31, 0.195, 0.29);
      letters(m, "white", f, "WHISTLER", -0.115, 0.17, 0.092, 0.031, 0.0078, 0.009);
      letters(m, "white", f, "BLACKCOMB", 0.18, 0.44, 0.092, 0.031, 0.005, 0.009);
      return;
    }
    // on the door side the words are split: a large WHISTLER on the right leaf, BLACKCOMB on the panel beside it
    logo(m, f, -0.448, 0.205, 0.166);
    letters(m, "white", f, "WHISTLER", 0.012, 0.284, 0.105, 0.042, 0.0088, 0.023);
    letters(m, "white", f, "BLACKCOMB", 0.31, 0.56, 0.108, 0.036, 0.006, 0.009);
  });
}

/** The section of the corner post at (sx, sz), `out` proud of the red and wrapping `wx`, `wz` round the corner. */
function postRing(h: number, sx: number, sz: number, out: number, wx: number, wz: number): Ring {
  const [hx, hz] = peakHalf(h);
  const [X, Z] = [hx + out, hz + out];
  const r = 0.045;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 3; i++) {
    const t = (i / 3) * (Math.PI / 2);
    pts.push([X - r + r * Math.cos(t), Z - r + r * Math.sin(t)]);
  }
  pts.push([hx - wx, Z], [hx - wx, hz - 0.05], [hx - 0.05, hz - wz], [X, hz - wz]);
  const ring = pts.map(([x, z]): [number, number] => [sx * x, sz * z]);
  return sx * sz > 0 ? ring.reverse() : ring;
}

function lofted(m: MeshBuilder, mat: string, rings: ReadonlyArray<readonly [number, Ring]>): void {
  m.cap(mat, rings[0]![1], rings[0]![0], false);
  for (let i = 0; i + 1 < rings.length; i++) m.loft(mat, rings[i]![1], rings[i]![0], rings[i + 1]![1], rings[i + 1]![0], i + 2 === rings.length);
}

function corner(m: MeshBuilder, sx: number, sz: number): void {
  m.scope("rim", () => lofted(m, "body", BULGE.map(([h]) => [yOf(h), postRing(h, sx, sz, 0, RIM_X, RIM_Z)] as const)));
  m.scope("bumper", () => {
    const pad: ReadonlyArray<readonly [number, number, number]> = [[0.19, 0.006, 0.05], [0.21, 0.045, 0.075], [0.25, 0.066, 0.09], [0.31, 0.07, 0.095], [0.36, 0.06, 0.088], [0.39, 0.04, 0.07], [0.405, 0.006, 0.05]];
    lofted(m, "rubber", pad.map(([h, out, w]) => [yOf(h), postRing(h, sx, sz, out, w, w)] as const));
    // its horn along the end, thinning to a point
    const f: Face = sx > 0 ? "+x" : "-x";
    const s = -sx * sz; // +1 when this corner is at the face's right
    const e = opening(f, 0.31) + 0.02;
    const sec = (d: number, h0: number, h1: number, out: number): Vec3[] => {
      const mid = (h0 + h1) / 2;
      return [at(f, s * (e - d), h0, 0.001), at(f, s * (e - d), h0 + 0.008, out), at(f, s * (e - d), mid, out * 1.15), at(f, s * (e - d), h1 - 0.004, out), at(f, s * (e - d), h1, 0.001)];
    };
    const secs = [sec(0, 0.262, 0.335, 0.056), sec(0.09, 0.283, 0.332, 0.056), sec(0.17, 0.3, 0.33, 0.046), sec(0.2, 0.308, 0.326, 0.02)];
    const c = secs.map((q) => q.reduce((t, p) => [t[0] + p[0] / 5, t[1] + p[1] / 5, t[2] + p[2] / 5] as Vec3, [0, 0, 0] as Vec3));
    for (let i = 0; i + 1 < secs.length; i++) for (let j = 0; j + 1 < 5; j++) {
      const q = [secs[i]![j]!, secs[i + 1]![j]!, secs[i + 1]![j + 1]!, secs[i]![j + 1]!];
      const n = [0, 1, 2].map((a) => q.reduce((t, p) => t + p[a]!, 0) / 4 - (c[i]![a]! + c[i + 1]![a]!) / 2) as Vec3;
      m.facets("rubber", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [sx * 0.03 + n[0], n[1], 0]);
    }
    const tip = secs[3]!;
    m.facets("rubber", [tip[0]!, tip[1]!, tip[2]!, tip[0]!, tip[2]!, tip[3]!, tip[0]!, tip[3]!, tip[4]!], [0, 0, -sz]);
  });
}

function floorAndRoof(m: MeshBuilder, glassFloor: boolean): void {
  const plane = (mat: string, x: number, z0: number, z1: number, y: number, up: 1 | -1, x0 = -x): void => m.facets(mat, [[x0, y, z0], [x, y, z0], [x, y, z1], [x0, y, z0], [x, y, z1], [x0, y, z1]], [0, up, 0]);
  const [bx, bz] = peakHalf(0);
  const [tx, tz] = peakHalf(1);
  m.scope("floor", () => {
    plane(glassFloor ? "body" : "belly", bx - 0.001, -bz + 0.001, bz - 0.001, FLOOR + 0.002, -1);
    if (glassFloor) for (const [a, b] of [[-1.12, -0.02], [0.02, 1.12]] as const) plane("floorGlass", b, -0.9, 0.9, FLOOR - 0.004, -1, a);
    else for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { // the drain holes along both edges
      const x = -1.08 + i * 0.18;
      plane("bar", x + 0.02, s * 0.98 - 0.02, s * 0.98 + 0.02, FLOOR - 0.003, -1, x - 0.02);
    }
  });
  m.scope("guide rail", () => {
    // the ladder-like rail under the door side that the station's guides hold, its ends bent up
    const [z0, z1] = [0.92, 1.06];
    for (const z of [z0, z1]) {
      block(m, "rail", -0.98, 0.98, 0, 0.045, z - 0.02, z + 0.02);
      for (const k of [-1, 1]) bar(m, "rail", [k * 0.97, 0.025, z], [k * 1.17, 0.17, z], 0.024);
    }
    for (const x of [-0.92, -0.46, 0, 0.46, 0.92]) {
      block(m, "rail", x - 0.02, x + 0.02, 0.006, 0.04, z0, z1);
      block(m, "rail", x - 0.018, x + 0.018, 0.03, FLOOR + 0.01, z0 - 0.012, z0 + 0.012);
    }
    for (const k of [-1, 1]) block(m, "rail", k * 1.16 - 0.02, k * 1.16 + 0.02, 0.15, FLOOR + 0.01, z0 - 0.02, z1 + 0.02);
  });
  m.scope("sill", () => {
    const z = peakHalf((SILL - FLOOR) / H)[1];
    block(m, "steel", -PILLAR[0] * H, PILLAR[0] * H, SILL - 0.03, SILL, z - 0.03, z + 0.05);
  });
  m.scope("roof", () => {
    plane("body", tx - 0.03, -tz + 0.03, tz - 0.03, ROOF - 0.003, 1);
    block(m, "body", -0.34, 0.34, ROOF - 0.01, ROOF + 0.045, -0.42, 0.18);
  });
}

// ---------------------------------------------------------------------------
// the roof frame and the arm: plates with holes through them

/** Heights over the roof are drawn a twentieth short, to the game's rope. */
const up = (h: number): number => ROOF + H * (h - 1) * 0.947;

interface Cell { q: readonly [Pt, Pt, Pt, Pt]; hole?: readonly [number, number, number] }

/** A plate of convex cells, some with a round hole, its edge the closed `outline`: `to(p, side)` places it, `n` is its normal at side 1. */
function plate(m: MeshBuilder, mat: string, cells: readonly Cell[], outline: readonly Pt[], to: (p: Pt, side: 0 | 1) => Vec3, n: Vec3): void {
  const back: Vec3 = [-n[0], -n[1], -n[2]];
  const faces: [Pt, Pt, Pt][] = [];
  const walls: Array<[Pt, Pt, Pt]> = []; // an edge and a point it faces
  for (const { q, hole } of cells) {
    if (!hole) { faces.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); continue; }
    const [cx, cy, r] = hole;
    const angles = [...Array.from({ length: 8 }, (_, i) => (i / 8) * 2 * Math.PI), ...q.map(([x, y]) => (Math.atan2(y - cy, x - cx) + 2 * Math.PI) % (2 * Math.PI))].sort((a, b) => a - b).filter((a, i, l) => i === 0 || a - l[i - 1]! > 1e-6);
    const reach = (a: number): Pt => {
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      let t = Infinity;
      q.forEach((p, i) => {
        const s = q[(i + 1) % 4]!;
        const [ex, ey] = [s[0] - p[0], s[1] - p[1]];
        const det = dx * ey - dy * ex;
        if (Math.abs(det) < 1e-12) return;
        const [k, v] = [((p[0] - cx) * ey - (p[1] - cy) * ex) / det, ((p[0] - cx) * dy - (p[1] - cy) * dx) / det];
        if (k > 0 && v > -1e-6 && v < 1 + 1e-6) t = Math.min(t, k);
      });
      return [cx + dx * t, cy + dy * t];
    };
    angles.forEach((a, i) => {
      const b = angles[(i + 1) % angles.length]!;
      const [p, s]: [Pt, Pt] = [[cx + r * Math.cos(a), cy + r * Math.sin(a)], [cx + r * Math.cos(b), cy + r * Math.sin(b)]];
      const [P, S] = [reach(a), reach(b)];
      faces.push([p, P, S], [p, S, s]);
      walls.push([p, s, [cx, cy]]);
    });
  }
  const area = outline.reduce((t, p, i) => { const s = outline[(i + 1) % outline.length]!; return t + p[0] * s[1] - s[0] * p[1]; }, 0);
  outline.forEach((p, i) => {
    const s = outline[(i + 1) % outline.length]!;
    const k = Math.sign(area);
    walls.push([p, s, [(p[0] + s[0]) / 2 + k * (s[1] - p[1]), (p[1] + s[1]) / 2 - k * (s[0] - p[0])]]);
  });
  m.facets(mat, faces.flatMap((t) => t.map((p) => to(p, 1))), n);
  m.facets(mat, faces.flatMap((t) => t.map((p) => to(p, 0))), back);
  for (const [p, s, face] of walls) {
    const [a, b, c, d] = [to(p, 0), to(s, 0), to(s, 1), to(p, 1)];
    const [mid, g] = [to([(p[0] + s[0]) / 2, (p[1] + s[1]) / 2], 0), to(face, 0)];
    m.facets(mat, [a, b, c, a, c, d], [g[0] - mid[0], g[1] - mid[1], g[2] - mid[2]]);
  }
}

/** The arm across the rope, [z, h]: its outer edge and its inner edge, from the head down and along the roof. */
const ARM_OUT: readonly Pt[] = [[0.455, 2.36], [0.5, 2.1], [0.54, 1.9], [0.575, 1.75], [0.592, 1.6], [0.588, 1.46], [0.565, 1.33], [0.525, 1.215], [0.43, 1.03], [0.2, 1.03], [0.02, 1.03], [-0.22, 1.03], [-0.335, 1.03]];
const ARM_IN: readonly Pt[] = [[0.35, 2.36], [0.385, 2.1], [0.415, 1.92], [0.44, 1.78], [0.453, 1.64], [0.447, 1.51], [0.415, 1.395], [0.355, 1.288], [0.25, 1.198], [0.14, 1.143], [0.02, 1.112], [-0.22, 1.092], [-0.335, 1.082]];
const ARM_HOLES: ReadonlyArray<readonly [number, readonly [number, number, number]]> = [[7, [0.392, 1.153, 0.05]], [9, [0.085, 1.076, 0.021]], [10, [-0.12, 1.065, 0.021]]];
const ARM_T = 0.105;
/** Where the arm's middle line stands at height h. */
export function armAt(h: number): { inner: number; outer: number } {
  const on = (l: readonly Pt[]): number => {
    for (let i = 0; i + 1 < l.length; i++) if (h <= l[i]![1] && h >= l[i + 1]![1]) return l[i]![0] + ((l[i + 1]![0] - l[i]![0]) * (l[i]![1] - h)) / (l[i]![1] - l[i + 1]![1]);
    return l[0]![0];
  };
  return { inner: H * on(ARM_IN), outer: H * on(ARM_OUT) };
}

function arm(m: MeshBuilder): void {
  m.scope("beam and arm", () => {
    const cells = ARM_OUT.slice(1).map((p, i): Cell => {
      const hole = ARM_HOLES.find(([k]) => k === i)?.[1];
      return { q: [ARM_OUT[i]!, p, ARM_IN[i + 1]!, ARM_IN[i]!], ...(hole ? { hole } : {}) };
    });
    plate(m, "arm", cells, [...ARM_OUT, ...[...ARM_IN].reverse()], ([z, h], side) => [side ? ARM_T : -ARM_T, up(h), z * H], [1, 0, 0]);
  });
  m.scope("bolts", () => {
    for (const [z, h] of [[0.5, 1.4], [0.5, 1.74]] as const) disc(m, "bar", "x", z * H, up(h), 0.045, -ARM_T - 0.012, ARM_T + 0.012, 8);
    for (const h of [1.55, 1.98]) for (const s of [-1, 1]) block(m, "arm", s * ARM_T - 0.035, s * ARM_T + 0.035, up(h) - 0.04, up(h) + 0.04, armAt(h).outer - 0.07, armAt(h).outer + 0.02);
  });
  m.scope("climbing pole", () => {
    const x = -0.27;
    const p = [2.28, 2.1, 1.92, 1.78, 1.64, 1.51, 1.42].map((h): Vec3 => [x, up(h), armAt(h).inner - 0.05]);
    for (let i = 0; i + 1 < p.length; i++) bar(m, "silver", p[i]!, p[i + 1]!, 0.021);
    for (let i = 0; i < 6; i++) { const h = 1.46 + i * 0.152; bar(m, "bar", [x, up(h), armAt(h).inner - 0.05], [-ARM_T + 0.02, up(h), armAt(h).inner + 0.04], 0.015); }
  });
  m.scope("cable", () => {
    const p: Vec3[] = [[0.13, up(2.02), 1.22], [0.17, up(1.75), 1.36], [0.24, up(1.5), 1.395], [0.4, up(1.3), 1.36], [0.6, up(1.16), 1.12], [0.72, up(1.07), 0.86]];
    for (let i = 0; i + 1 < p.length; i++) bar(m, "silver", p[i]!, p[i + 1]!, 0.011, 3);
  });
  m.scope("door lever", () => {
    bar(m, "silver", [0.02, up(2.14), 1.12], [0.3, up(2.17), 1.2], 0.04, 6);
    bar(m, "silver", [0.27, up(2.09), 1.2], [0.4, up(2.26), 1.24], 0.022);
    bar(m, "silver", [0.38, up(2.25), 1.24], [0.16, up(2.265), 1.2], 0.013);
    block(m, "silver", 0.07, 0.17, up(2.0), up(2.045), 1.04, 1.16);
  });
}

const FRAME_Z = 0.355;
function roofFrame(m: MeshBuilder): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "door side truss" : "far truss", () => {
    const right: Cell[] = [
      { q: [[0, 1.05], [0.145, 1.04], [0.145, 1.137], [0, 1.158]], hole: [0.092, 1.095, 0.026] },
      { q: [[0.145, 1.04], [0.235, 1.036], [0.235, 1.1], [0.145, 1.137]], hole: [0.187, 1.078, 0.017] },
      { q: [[0.235, 1.036], [0.36, 1.045], [0.36, 1.082], [0.235, 1.1]] },
    ];
    const flip = ([x, h]: Pt): Pt => [-x, h];
    const left = right.map(({ q, hole }): Cell => ({ q: [flip(q[0]), flip(q[1]), flip(q[2]), flip(q[3])], ...(hole ? { hole: [-hole[0], hole[1], hole[2]] as const } : {}) }));
    const low: Pt[] = [[0, 1.05], [0.145, 1.04], [0.235, 1.036], [0.36, 1.045]];
    const high: Pt[] = [[0.36, 1.082], [0.235, 1.1], [0.145, 1.137], [0, 1.158]];
    plate(m, "truss", [...right, ...left], [...low, ...high, ...[...high].reverse().slice(1).map(flip), ...[...low].reverse().slice(0, 3).map(flip)], ([x, h], side) => [x * H, up(h), s * FRAME_Z * H + (side ? 0.034 : -0.034)], [0, 0, 1]);
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.scope(`mount ${sx > 0 ? "front" : "rear"} ${sz > 0 ? "door side" : "far"}`, () => {
    const [x, z] = [sx * 0.8, sz * FRAME_Z * H];
    block(m, "bar", x - 0.13, x + 0.13, ROOF - 0.01, ROOF + 0.035, z - 0.13, z + 0.13);
    m.prism("rubber", Array.from({ length: 10 }, (_, i): [number, number] => [x + 0.115 * Math.cos((i * Math.PI) / 5), z - 0.115 * Math.sin((i * Math.PI) / 5)]), ROOF + 0.03, ROOF + 0.15);
    block(m, "truss", x - 0.12, x + 0.12, ROOF + 0.145, ROOF + 0.185, z - 0.15, z + 0.15);
    for (const k of [-1, 1]) {
      bar(m, "silver", [x, ROOF + 0.02, z + k * 0.155], [x, ROOF + 0.24, z + k * 0.155], 0.014);
      block(m, "silver", x - 0.026, x + 0.026, ROOF + 0.225, ROOF + 0.262, z + k * 0.155 - 0.026, z + k * 0.155 + 0.026);
    }
  });
}

// ---------------------------------------------------------------------------
// the carriage on the two track ropes

const WHEEL_R = 0.17;
export const PEAK_WHEELS = [-0.92, -0.42, 0.42, 0.92] as const;

function carriageSide(m: MeshBuilder, s: number): void {
  const z = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  const yc = ROPE + 0.035 + WHEEL_R;
  m.scope("sheaves", () => {
    for (const x of PEAK_WHEELS) {
      disc(m, "sheave", "z", x, yc, WHEEL_R, ...z(TRACK - 0.045, TRACK + 0.045), 16);
      disc(m, "groove", "z", x, yc, 0.118, ...z(TRACK - 0.05, TRACK + 0.05), 12);
      disc(m, "sheave", "z", x, yc, 0.088, ...z(TRACK - 0.056, TRACK + 0.056), 10);
      disc(m, "groove", "z", x, yc, 0.036, ...z(TRACK - 0.1, TRACK + 0.085), 6);
    }
  });
  m.scope("rockers", () => {
    for (const k of [-1, 1]) {
      const p: Pt[] = [[0.34, 5.54], [0.98, 5.5], [1.1, 5.44], [1.13, 5.52], [1.0, 5.65], [0.68, 5.7], [0.4, 5.66]];
      m.slab("post", p.map(([x, y]): Vec3 => [k * x, y, s * (TRACK + 0.062)]), [0, 0, s * 0.028]);
      m.slab("truss", p.map(([x, y]): Vec3 => [k * x, y, s * (TRACK - 0.062)]), [0, 0, -s * 0.03]);
      // the post between the wheels, outside them
      m.slab("post", ([[0.6, 5.3], [0.72, 5.27], [0.74, 5.82], [0.61, 5.84]] as Pt[]).map(([x, y]): Vec3 => [k * x, y, s * (TRACK + 0.1)]), [0, 0, s * 0.035]);
      block(m, "bar", k * 0.66 - 0.05, k * 0.66 + 0.05, 5.6, 5.8, ...z(0.16, TRACK - 0.09));
    }
    // the top bar over both rockers: the model's highest line
    block(m, "sheave", -0.8, 0.8, TOP - 0.075, TOP, ...z(TRACK - 0.18, TRACK - 0.1));
    for (const x of [-0.7, 0.7]) block(m, "sheave", x - 0.045, x + 0.045, 5.45, TOP - 0.07, ...z(TRACK - 0.19, TRACK - 0.12));
  });
  m.scope("grip rollers", () => {
    for (const x of [-0.125, 0.125]) {
      block(m, "bar", x - 0.045, x + 0.045, 5.43, 5.87, ...z(TRACK - 0.1, TRACK - 0.01));
      for (const y of [5.53, 5.8]) {
        disc(m, "sheave", "z", x, y, 0.085, ...z(TRACK - 0.02, TRACK + 0.09), 10);
        disc(m, "groove", "z", x, y, 0.045, ...z(TRACK - 0.015, TRACK + 0.1), 6);
      }
    }
    for (const k of [-1, 1]) bar(m, "spring", [k * 0.2, 5.8, s * (TRACK - 0.05)], [k * 0.44, 5.42, s * (TRACK - 0.12)], 0.05, 8);
  });
}

function carriage(m: MeshBuilder): void {
  m.scope("head", () => {
    // the dark body between and under the two track ropes, the haul rope's grips in it
    const p: Pt[] = [[-0.7, 5.18], [-0.62, 5.1], [0.62, 5.1], [0.7, 5.18], [0.7, 5.34], [-0.7, 5.34]];
    m.slab("bar", p.map(([x, y]): Vec3 => [x, y, 0.42]), [0, 0, -0.84]);
    block(m, "bar", -0.7, 0.7, 5.33, 5.6, -0.27, 0.27);
    for (const k of [-1, 1]) {
      block(m, "truss", k * 0.84 - 0.12, k * 0.84 + 0.12, 5.12, 5.2, -0.13, 0.13);
      disc(m, "sheave", "z", k * 0.88, 5.225, 0.06, -0.05, 0.05, 10);
    }
    for (const s of [-1, 1]) {
      disc(m, "truss", "x", s * 0.24, 5.105, 0.055, -0.4, 0.4, 6);
      block(m, "truss", -0.3, 0.3, 5.16, 5.27, Math.min(s * 0.41, s * 0.45), Math.max(s * 0.41, s * 0.45));
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "door side running gear" : "far running gear", () => carriageSide(m, s));
  m.scope("pivot", () => {
    // the arm hangs on a pin outside the sheaves: its collar, the pivot plate and the toothed hub
    block(m, "bar", -0.17, 0.17, 5.06, 5.3, 0.4, 0.86);
    const collar: Pt[] = [[-0.12, 4.88], [0.12, 4.88], [0.19, 5.0], [0.19, 5.2], [-0.19, 5.2], [-0.19, 5.0]];
    m.slab("bar", collar.map(([x, y]): Vec3 => [x, y, 0.72]), [0, 0, 0.33]);
    const p: Pt[] = [[-0.22, 5.12], [0.22, 5.12], [0.25, 5.2], [0.25, 5.6], [0.17, 5.68], [-0.17, 5.68], [-0.25, 5.6], [-0.25, 5.2]];
    m.slab("arm", p.map(([x, y]): Vec3 => [x, y, 0.66]), [0, 0, 0.27]);
    disc(m, "silver", "z", 0, 5.39, 0.15, 0.92, 0.985, 12);
    disc(m, "bar", "z", 0, 5.39, 0.07, 0.98, 1.0, 10);
  });
}

function draw(m: MeshBuilder, glassFloor: boolean): void {
  m.scope("body", () => {
    // cabin 18 is a photographed red one; the silver cabins' numbers are not legible in any photograph
    m.scope("front end", () => endFace(m, "+x", glassFloor ? undefined : "18"));
    m.scope("rear end", () => endFace(m, "-x"));
    m.scope("door side", () => longSide(m, "+z"));
    m.scope("far side", () => longSide(m, "-z"));
    for (const sx of [1, -1]) for (const sz of [1, -1]) m.scope(`corner ${sx > 0 ? "front" : "rear"} ${sz > 0 ? "door side" : "far"}`, () => corner(m, sx, sz));
    floorAndRoof(m, glassFloor);
  });
  m.scope("roof frame", () => roofFrame(m));
  m.scope("hanger", () => {
    m.scope("arm", () => arm(m));
    m.scope("carriage", () => carriage(m));
  });
}

/** The distant model: the barrel in red with its glass, the bent arm on its frame, the carriage. */
function lod(palette: Record<string, MaterialSpec>): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette });
  const ring = (h: number, out = 0): Vec3[] => { const [x, z] = peakHalf(h); return [[x + out, yOf(h), z + out], [x + out, yOf(h), -z - out], [-x - out, yOf(h), -z - out], [-x - out, yOf(h), z + out]]; };
  const N: Vec3[] = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]];
  m.scope("body", () => {
    const hs = [0, 0.42, 0.7, 1];
    for (let i = 0; i + 1 < hs.length; i++) for (let k = 0; k < 4; k++) {
      const [a, b] = [ring(hs[i]!), ring(hs[i + 1]!)];
      lodPolygon(m, "body", [a[k]!, a[(k + 1) % 4]!, b[(k + 1) % 4]!, b[k]!], N[k]!);
    }
    lodPolygon(m, "body", ring(1), [0, 1, 0]);
    lodPolygon(m, "body", ring(0), [0, -1, 0]);
    // the guide rail under the door side, a flat strip seen from both sides
    for (const k of [-1, 1]) lodPolygon(m, "rail", [[-0.98, 0, 1], [0.98, 0, 1], [1.17, FLOOR, 1], [-1.17, FLOOR, 1]], [0, 0, k]);
    // the glass inside the red rims
    const inset = (p: Vec3, q: Vec3, t: number): Vec3 => [p[0] + (q[0] - p[0]) * t, p[1], p[2] + (q[2] - p[2]) * t];
    for (const [h0, h1] of [[0.42, 0.7], [0.7, 0.96]] as const) for (let k = 0; k < 4; k++) {
      const flat = (h: number): Vec3[] => { const [i, j] = h < 0.7 ? [0.42, 0.7] : [0.7, 1]; const t = (h - i!) / (j! - i!); const [a, b] = [ring(i!, 0.025), ring(j!, 0.025)]; return a.map((p, n) => p.map((v, d) => v + (b[n]![d]! - v) * t) as Vec3); };
      const [a, b] = [flat(h0), flat(h1)];
      const j = (k + 1) % 4;
      lodPolygon(m, LOD_GLASS, [inset(a[k]!, a[j]!, 0.04), inset(a[j]!, a[k]!, 0.04), inset(b[j]!, b[k]!, 0.04), inset(b[k]!, b[j]!, 0.04)], N[k]!);
    }
  });
  m.scope("hanger", () => {
    const w = 0.13;
    const p: Vec3[] = [[0, ROOF + 0.12, -0.78], [0, ROOF + 0.12, 0.7], [0, up(1.45), 1.13], [0, up(1.75), 1.11], [0, 5.3, 0.86]];
    for (let i = 0; i + 1 < p.length; i++) lodBar(m, "arm", p[i]!, p[i + 1]!, w, i % 3 === 0 ? 3 : 4);
    lodBlock(m, -0.74, 0.74, 5.04, 5.4, -0.42, 0.9, { side: "bar", bottom: "bar" });
    lodBlock(m, -1.05, 1.05, 5.4, TOP - 0.02, -0.47, 0.47, { side: "sheave" });
  });
  return m;
}

const paint = (color: string, metallic: number, roughness: number): MaterialSpec => ({ color, metallic, roughness });

/** The cabin's spec: its datums and ropes as every kit cabin states them, its drawing this module's own. */
export function peak2PeakCabinSpec(glassFloor: boolean): CabinSpec {
  const [hx, hz] = peakHalf(0.42);
  return {
    hx, hz, corner: 0.05, sill: SILL,
    stations: [[FLOOR, 0.3, "body"], [ROOF, 0.3, "body"]],
    glass: { y0: yOf(G), y1: yOf(HEAD) },
    posts: { xs: [], zs: [], mat: "bar" },
    doors: { x: [[-PILLAR[0] * H, PILLAR[0] * H]], y1: yOf(HEAD), mat: "bar" },
    hanger: { kind: "carriage", rope: ROPE, track: TRACK, length: 2.2, sheaves: 4, arm: { w: 0.21, d: 0.25, top: 0.21 } },
    palette: {
      body: glassFloor ? paint("#aeb2b5", 0.45, 0.3) : paint("#c8141b", 0.2, 0.32),
      belly: paint("#8f1217", 0.1, 0.6),
      swirl: glassFloor ? paint("#a1a5a8", 0.4, 0.35) : paint("#970b12", 0.2, 0.35),
      logoRed: paint("#c8141b", 0.1, 0.4),
      logoBlack: paint("#141416", 0.1, 0.4),
      white: paint("#f4f4f2", 0.02, 0.5),
      seat: paint("#5c1318", 0.2, 0.2),
      bar: paint("#17181b", 0.2, 0.4),
      glass: { color: "#1c2732", metallic: 0.3, roughness: 0.06, glass: true },
      floorGlass: { color: "#33424c", metallic: 0.3, roughness: 0.08, glass: true },
      arm: paint("#454952", 0.35, 0.42),
      truss: paint("#2b2e33", 0.35, 0.45),
      rail: paint("#565b61", 0.4, 0.45),
      silver: paint("#b9bec2", 0.45, 0.35),
      sheave: paint("#c3c7ca", 0.35, 0.42),
      post: paint("#8f9498", 0.35, 0.45),
      groove: paint("#6b7075", 0.3, 0.5),
      spring: paint("#1d2a55", 0.2, 0.4),
    },
    own: { draw: (m) => draw(m, glassFloor), lod },
  };
}
