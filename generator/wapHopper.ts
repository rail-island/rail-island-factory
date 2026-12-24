// The Wap self-discharging hopper (CSD Wap, today CD Cargo's Falls), drawn from the photographs in
// assets/wagon-wap/ (SOURCES.md): 81 54 6683 095-8 at Plzen, its sister behind it and the same type at
// Kolin, Hostivice and Ostrava. Registered by freightWagons.ts through hopperWagons.ts.
// See docs/models/freight-wagons.md.
//
// Every x below is the body's own: 0 at the centre post, which stands 0.25 m ahead of the middle of the
// buffer heads (X = x + 0.25); -x the end with the platform and ladder; y up from the rail. Lettering is
// placed at r, the reader's x: x = s * r on side s.
//
// Measured on wap-falls-plzen.jpg (about 80 px/m at the side), scaled by the painted 7.20 m between the
// pivots and the 2.00 m wheelbase; the lengths from a camera fitted
// to it (3 px), the hopper's heights and widths from the fits of the type in fallsHopper.ts:
//   hopper corners (|x|, y, |z|): rim 6.12, 3.93, 1.0; crease 6.11, 3.62, 1.36; crease 5.87, 3.19, 1.5;
//   lower crease 5.69, 2.88, 1.47; foot 5.62, 2.75, 1.36
//   hinge rail 5.79 long, 2.65..2.74 m up; hinges, gussets and welds at 1.02, 3.03 and 5.0
//   flaps 0.37..5.62, top 2.59, fold 1.21, bottom 0.87, seam at 3.03: only 0.5 m short of the hopper's ends
//   side frame of the bogie 3.2 m long and 0.56 m deep, a 0.26 m hole over the belly, caps 0.29 m across
// Kept from the vlakosimdb wagon: the axles, 7.10 m between the pivots (7.20 m painted on the wagon).
// A train is a string of these: the lettering too small to read is drawn as bars of the words' lengths.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Clip, type Pt } from "./freightWagonParts.ts";
import { BULK_LOOKS, LOAD_PALETTE, bulkLoads, loadLodPart } from "./loadKit.ts";
import { blockPart, clipShell, freightWagonLod, roofBoxPart, wagonBogies } from "./lodSteam.ts";
import { strokeText } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

/** The centre post's place ahead of the middle of the buffer heads, m. */
const OFF = 0.25;

/** The measured figures of the body, m (its own x). */
export const WAP = {
  length: 13.5, offset: OFF, pivots: [-3.45, 3.65] as const, wheelbase: 2.0,
  /** The hopper's corners from the rim down: [|x|, y, |z|]. */
  corners: [[6.12, 3.93, 1.0], [6.11, 3.62, 1.36], [5.87, 3.19, 1.5], [5.69, 2.88, 1.47], [5.62, 2.75, 1.36]] as ReadonlyArray<readonly [number, number, number]>,
  hinges: [-5.0, -3.03, -1.02, 1.02, 3.03, 5.0] as readonly number[],
  flap: { x0: 0.37, x1: 5.62, top: 2.59, fold: 1.215, bottom: 0.87, z: 1.48, foot: 1.35, seam: 3.03 },
  wall: { x: 5.78, top: 2.71, half: 1.44, foot: 0.92, sill: 1.28, apex: 2.6 },
  floor: 1.17,
  /** The load's edge under the rim: half length, half width, height; and its crown over the rim. */
  heap: { x: 5.98, half: 1.18, y: 3.6, rise: 0.56 },
} as const;

const PALETTE: Record<string, MaterialSpec> = {
  upper: { color: "#774a4a", roughness: 0.65 },
  shade: { color: "#47302f", roughness: 0.8 },
  panel: { color: "#724748", roughness: 0.65 },
  patch: { color: "#7f4146", roughness: 0.65 },
  fold: { color: "#5f3a3b", roughness: 0.7 },
  seam: { color: "#452c2d", roughness: 0.9 },
  weld: { color: "#633f40", roughness: 0.75 },
  wall: { color: "#7a4c4b", roughness: 0.7 },
  rail: { color: "#7b5152", roughness: 0.6 },
  bracket: { color: "#946e6d", roughness: 0.6 },
  platform: { color: "#474244", roughness: 0.85 },
  buffer: { color: "#474244", roughness: 0.85 },
  ladder: { color: "#5c4344", roughness: 0.7 },
  mark: { color: "#eddfc8", roughness: 0.5 },
  smallPrint: { color: "#b69a94", roughness: 0.6 },
  inside: { color: "#3a3836", roughness: 0.95 },
  saddle: { color: "#46413d", roughness: 0.95 },
  steelwork: { color: "#3a3634", roughness: 0.8 },
  bogie: { color: "#3f3c3f", roughness: 0.9 },
  bogieEdge: { color: "#524e51", roughness: 0.85 },
  bogieDark: { color: "#1c1b1d", roughness: 0.95 },
  axleCap: { color: "#4a4f56", roughness: 0.7 },
  damper: { color: "#4c5a6b", roughness: 0.7 },
  underframe: { color: "#262322", roughness: 0.95 },
  steel: { color: "#4d4848", metallic: 0.2, roughness: 0.6 },
  wheel: { color: "#2f2c2d", roughness: 0.85 },
  bufferHead: { color: "#3b3735", metallic: 0.1, roughness: 0.6 },
  hose: { color: "#191919", roughness: 0.9 },
  hook: { color: "#d8b32c", roughness: 0.6 },
  signalRed: { color: "#c22a1c", roughness: 0.5 },
  white: { color: "#eceae4", roughness: 0.6 },
  ...LOAD_PALETTE,
};

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** A point given in the body's own x. */
const V = (x: number, y: number, z: number): Vec3 => [x + OFF, y, z];

/** A planar convex polygon facing along `n`, as a fan. */
function face(m: MeshBuilder, mat: string, p: Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

/** A closed plate on side s over x0..x1 and y0..y1, its outer face at |z| = z, d deep. */
function board(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number, d: number): void {
  m.slab(mat, [V(x0, y0, s * z), V(x1, y0, s * z), V(x1, y1, s * z), V(x0, y1, s * z)], [0, 0, -s * d]);
}

/** A flat plate with any simple outline: across the wagon (`axis` "x", the outline in (z, y)) or along it ("z", in (x, y)). */
function plate(m: MeshBuilder, mat: string, axis: "x" | "z", outline: Pt[], w0: number, w1: number): void {
  const at = (p: Pt, w: number): Vec3 => (axis === "x" ? V(w, p[1], p[0]) : V(p[0], p[1], w));
  const twice = outline.reduce((a, [x, y], i) => { const [u, v] = outline[(i + 1) % outline.length]!; return a + x * v - u * y; }, 0);
  const out = twice < 0 ? [...outline].reverse() : outline;
  const t = triangulate(out);
  for (const [w, n] of [[Math.max(w0, w1), 1], [Math.min(w0, w1), -1]] as const) m.facets(mat, t.map((k): Vec3 => at(out[k]!, w)), axis === "x" ? [n, 0, 0] : [0, 0, n]);
  out.forEach((p, k) => {
    const q = out[(k + 1) % out.length]!;
    const [a, b] = [q[1] - p[1], p[0] - q[0]];
    m.facets(mat, [at(p, w0), at(q, w0), at(q, w1), at(p, w0), at(q, w1), at(p, w1)], axis === "x" ? [0, b, a] : [a, b, 0]);
  });
}

/** A round bar through points given in the body's own x. */
const bar = (m: MeshBuilder, mat: string, p: Array<[number, number, number]>, r: number, n = 4): void => rods(m, mat, p.map(([x, y, z]): Vec3 => V(x, y, z)), r, n);

// --- the hopper ------------------------------------------------------------------------------

/** |x| of the sloped end sheet at height y. */
const endSheet = (y: number): number => 6.11 - 0.5632 * (3.62 - y);

/** The corners with |x| moved onto the end sheet's plane, so it is flat. */
const CORNERS = WAP.corners.map(([x, y, z], i): readonly [number, number, number] => [i === 0 ? x : endSheet(y), y, z]);
/** The inside's corners, the sheets' thickness in. */
const INNER = CORNERS.map(([x, y, z]): readonly [number, number, number] => [x - 0.035, y, z - 0.03]);

/** A folded shell of the hopper's five corners: the side sheets, and per end the rim's strip over one sloped sheet. */
function foldedSheets(m: MeshBuilder, side: string, end: string, K: ReadonlyArray<readonly [number, number, number]>, k: 1 | -1): void {
  for (const s of [-1, 1])
    for (let i = 0; i + 1 < K.length; i++) {
      const [a, b] = [K[i]!, K[i + 1]!];
      face(m, side, [V(-a[0], a[1], s * a[2]), V(a[0], a[1], s * a[2]), V(b[0], b[1], s * b[2]), V(-b[0], b[1], s * b[2])], [0, k * (b[2] - a[2]), k * s * (a[1] - b[1])]);
    }
  for (const e of [-1, 1]) {
    const P = (i: number, s: number): Vec3 => V(e * K[i]![0], K[i]![1], s * K[i]![2]);
    face(m, end, [P(0, -1), P(0, 1), P(1, 1), P(1, -1)], [k * e, 0.2 * k, 0]);
    face(m, end, [P(1, -1), P(1, 1), P(2, 1), P(3, 1), P(4, 1), P(4, -1), P(3, -1), P(2, -1)], [k * e, -0.563 * k, 0]);
  }
}

/** The outer sheets and the rim between them and the inner ones. */
function hopperSheets(m: MeshBuilder): void {
  foldedSheets(m, "upper", "wall", CORNERS, 1);
  const [o, i] = [CORNERS[0]!, INNER[0]!];
  for (const s of [-1, 1]) {
    face(m, "upper", [V(-o[0], o[1], s * o[2]), V(o[0], o[1], s * o[2]), V(i[0], o[1], s * i[2]), V(-i[0], o[1], s * i[2])], [0, 1, 0]);
    face(m, "wall", [V(s * o[0], o[1], -o[2]), V(s * o[0], o[1], o[2]), V(s * i[0], o[1], i[2]), V(s * i[0], o[1], -i[2])], [0, 1, 0]);
  }
}

/** The welds down the flare, the gussets standing on the hinge rail and the bead along the crease. */
function hopperSeams(m: MeshBuilder, s: number): void {
  const weld = (x: number, i: number) => {
    const [a, b] = [CORNERS[i]!, CORNERS[i + 1]!];
    const l = Math.hypot(b[1] - a[1], b[2] - a[2]);
    const [ny, nz] = [(0.01 * (b[2] - a[2])) / l, (s * 0.01 * (a[1] - b[1])) / l];
    const P = (u: number, c: readonly [number, number, number]): Vec3 => V(u, c[1] + ny, s * c[2] + nz);
    m.slab("weld", [P(x - 0.011, a), P(x + 0.011, a), P(x + 0.011, b), P(x - 0.011, b)], [0, -1.6 * ny, -1.6 * nz]);
  };
  WAP.hinges.forEach((x, k) => m.scope(`weld ${k + 1}`, () => {
    for (const i of Math.abs(x) === WAP.flap.seam ? [0, 1, 2] : [2]) weld(x, i);
    m.slab("upper", [V(x - 0.014, 2.87, s * 1.468), V(x - 0.014, 2.742, s * 1.495), V(x - 0.014, 2.742, s * 1.37)], [0.028, 0, 0]);
  }));
  m.scope("middle weld", () => { for (const i of [0, 1]) weld(0, i); });
  m.scope("crease bead", () => board(m, "weld", s, -5.87, 5.87, 3.178, 3.202, 1.506, 0.03));
}

/** The inside: its sheets, the walls down to the gates, the saddle between them and the box across the middle. */
function hopperInside(c: Wagon): void {
  const m = c.m;
  m.scope("sheets", () => foldedSheets(m, "inside", "inside", INNER, -1));
  const [x1, y1, z1] = INNER[4]!;
  const f = WAP.floor;
  m.scope("walls", () => {
    for (const s of [-1, 1]) face(m, "inside", [V(-x1, y1, s * z1), V(x1, y1, s * z1), V(x1, f, s * z1), V(-x1, f, s * z1)], [0, 0, -s]);
    for (const e of [-1, 1]) for (const s of [-1, 1]) m.slab("inside", [V(e * x1, y1 + 0.02, 0), V(e * x1, y1 + 0.02, s * z1), V(e * x1, f, s * z1), V(e * x1, f, s * 0.97), V(e * x1, 2.58, 0)], [e * 0.012, 0, 0]);
  });
  // the saddle over the underframe, open at both ends, and the closed gates beside it
  m.scope("saddle", () => {
    const w = WAP.wall.x - 0.03;
    for (const s of [-1, 1]) {
      m.slab("saddle", [V(-w, 2.58, 0), V(w, 2.58, 0), V(w, f, s * 0.97), V(-w, f, s * 0.97)], [0, -0.012, -s * 0.012]);
      m.slab("inside", [V(-x1, f, s * 0.97), V(x1, f, s * 0.97), V(x1, f, s * z1), V(-x1, f, s * z1)], [0, -0.02, 0]);
    }
    m.rod("saddle", V(-x1, 2.58, 0), V(x1, 2.58, 0), 0.035, 5);
  });
  m.scope("middle box", () => c.box("inside", -0.38, 0.38, f + 0.004, 2.84, -z1 + 0.002, z1 - 0.002));
  m.scope("gussets", () => {
    for (const s of [-1, 1]) for (const x of WAP.hinges) m.slab("inside", [V(x - 0.01, 3.55, s * 1.31), V(x - 0.01, 2.6, s * 1.31), V(x - 0.01, 2.78, s * 0.98)], [0.02, 0, 0]);
    for (const e of [-1, 1]) m.slab("inside", [V(e * 6.02, 3.72, -0.012), V(e * 5.6, 2.8, -0.012), V(e * 5.3, 2.75, -0.012)], [0, 0, 0.024]);
  });
}

/** The heap's surface at (x, z), the body's own x: two mounds, its edge under the rim against the leaning sheets. */
export function wapHeapHeight(x: number, z: number): number {
  const H = WAP.heap;
  const t = Math.abs(x) / H.x;
  const end = Math.min(1, (H.x - Math.abs(x)) / 0.9);
  const across = 1 - (z / H.half) ** 2;
  const mound = 0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 2;
  return H.y + end * across * (H.rise * mound + 0.015 * Math.sin(8 * x + 5 * z));
}

// --- the lower body --------------------------------------------------------------------------------

/** The centre post between the flaps: the back plate, the necked plate with its handles and bolts, its foot. */
function centrePost(m: MeshBuilder, s: number): void {
  board(m, "shade", s, -0.4, 0.4, 0.88, 2.645, 1.365, 0.03);
  const half: Pt[] = [[0.325, 2.56], [0.325, 1.56], [0.215, 1.38], [0.215, 1.11]];
  plate(m, "upper", "z", [...half, ...half.map(([x, y]): Pt => [-x, y]).reverse()], s * 1.38, s * 1.425);
  for (const y of [2.05, 1.2]) board(m, "shade", s, -0.1, 0.1, y - 0.01, y + 0.01, 1.45, 0.03);
  for (const x of [-0.17, 0.17]) board(m, "shade", s, x - 0.022, x + 0.022, 2.345, 2.385, 1.44, 0.03);
  m.slab("upper", [V(-0.3, 0.86, s * 1.42), V(0.3, 0.86, s * 1.42), V(0.33, 1.07, s * 1.42), V(-0.33, 1.07, s * 1.42)], [0, 0, -s * 0.05]);
}

/** A flap's lock at its edge x, toward d: the lever's drum inside its bright bracket. */
function lock(m: MeshBuilder, s: number, x: number, d: number): void {
  const [a, b] = [Math.min(x, x + d * 0.13), Math.max(x, x + d * 0.13)];
  board(m, "shade", s, a + 0.01, b - 0.01, 1.12, 1.48, 1.43, 0.06);
  const z = s * 1.462;
  bar(m, "bracket", [[x, 1.4, z], [x + d * 0.14, 1.39, z], [x + d * 0.14, 1.18, z], [x, 1.17, z]], 0.017);
  const ring = ngon(6, 0.05, 0, x + d * 0.065 + OFF, 1.285);
  m.sweep("steelwork", "z", ring, s * 1.42, ring, s * 1.48);
}

function lowerSide(m: MeshBuilder, s: number): void {
  const F = WAP.flap;
  for (const e of [-1, 1]) {
    const [a, b] = e > 0 ? [F.x0, F.x1] : [-F.x1, -F.x0];
    const x = e * F.seam;
    const k = e < 0 ? 1 : 2;
    m.scope(`flap ${k}`, () => {
      board(m, "panel", s, a, b, F.fold, F.top, F.z, 0.09);
      face(m, "seam", [V(x - 0.01, F.fold + 0.005, s * (F.z + 0.004)), V(x + 0.01, F.fold + 0.005, s * (F.z + 0.004)), V(x + 0.01, F.top, s * (F.z + 0.004)), V(x - 0.01, F.top, s * (F.z + 0.004))], [0, 0, s]);
    });
    // the lower sheet leaning in under the fold's lip, with the bar along its foot
    m.scope(`fold ${k}`, () => {
      m.slab("fold", [V(a, F.bottom, s * F.foot), V(b, F.bottom, s * F.foot), V(b, F.fold - 0.02, s * F.z), V(a, F.fold - 0.02, s * F.z)], [0, 0.04, -s * 0.08]);
      board(m, "fold", s, a, b, F.fold - 0.02, F.fold + 0.004, F.z + 0.008, 0.04);
      m.slab("fold", [V(a, F.bottom + 0.075, s * 1.396), V(b, F.bottom + 0.075, s * 1.396), V(b, F.bottom - 0.004, s * 1.36), V(a, F.bottom - 0.004, s * 1.36)], [0, 0.01, -s * 0.03]);
      face(m, "seam", [V(x - 0.01, F.fold - 0.022, s * (F.z + 0.003)), V(x + 0.01, F.fold - 0.022, s * (F.z + 0.003)), V(x + 0.01, F.bottom + 0.08, s * 1.402), V(x - 0.01, F.bottom + 0.08, s * 1.402)], [0, -0.4, s]);
    });
  }
  m.scope("post", () => centrePost(m, s));
  // the wall in the shadow behind the flaps, the hinge rail over them and the hinges' pairs of lugs
  m.scope("back wall", () => board(m, "shade", s, -5.61, 5.61, 0.9, 2.735, 1.345, 0.012));
  m.scope("hinge rail", () => m.slab("rail", [V(-5.79, 2.652, s * 1.5), V(5.79, 2.652, s * 1.5), V(5.79, 2.742, s * 1.5), V(-5.79, 2.742, s * 1.5)], [0, 0.02, -s * 0.16]));
  WAP.hinges.forEach((x, k) => m.scope(`hinge ${k + 1}`, () => { for (const d of [-0.05, 0.05]) board(m, "rail", s, x + d - 0.016, x + d + 0.016, F.top - 0.05, 2.66, 1.487, 0.05); }));
  m.scope("locks", () => { for (const [x, d] of [[-0.36, 1], [0.36, -1], [5.645, 1], [-5.645, -1]] as Pt[]) lock(m, s, x, d); });
}

/** The label holder on the reader's left flap, a card in it. */
function labelHolder(m: MeshBuilder, s: number): void {
  const [a, b] = [Math.min(-s * 4.75, -s * 4.39), Math.max(-s * 4.75, -s * 4.39)];
  board(m, "shade", s, a, b, 1.2, 1.5, 1.505, 0.03);
  const w = -s * 4.63;
  face(m, "white", [V(w - 0.11, 1.21, s * 1.51), V(w + 0.11, 1.23, s * 1.51), V(w + 0.11, 1.39, s * 1.51), V(w - 0.11, 1.37, s * 1.51)], [0, 0, s]);
}

// --- the ends -----------------------------------------------------------------------------------------

/** An end wall: two plates either side of the open triangle under the saddle, the corner posts, grab rails and the discharge gear behind. */
function endWall(c: Wagon, e: number): void {
  const m = c.m;
  const W = WAP.wall;
  m.scope("wall", () => {
    for (const s of [-1, 1]) {
      plate(m, "wall", "x", [[s * 0.004, W.top], [s * W.half, W.top], [s * W.half, W.sill], [s * W.foot, W.sill], [s * 0.004, W.apex]], e * (W.x - 0.03), e * W.x);
      // the flange round the opening and the corner post down to the frame's foot
      const x = e * (W.x + 0.05);
      m.slab("wall", [V(x, W.sill, s * W.foot), V(x, W.apex, s * 0.01), V(x, W.apex + 0.045, s * 0.035), V(x, W.sill, s * (W.foot + 0.035))], [-e * 0.05, 0, 0]);
      c.box("wall", e * 5.6, e * W.x, 0.93, W.sill, s * 1.2, s * W.half);
      const z = s * (W.half + 0.012);
      m.slab("wall", [V(e * 5.64, 2.66, z), V(e * 5.64, 1.0, z), V(e * 5.7, 1.0, z), V(e * W.x, 2.0, z), V(e * W.x, 2.66, z)], [0, 0, -s * 0.05]);
      bar(m, "rail", [[e * W.x, 2.43, s * 1.37], [e * 5.86, 2.43, s * 1.37], [e * 5.86, 1.42, s * 1.37], [e * W.x, 1.42, s * 1.37]], 0.018);
    }
    m.slab("wall", [V(e * (W.x + 0.03), W.top, -1.44), V(e * (W.x + 0.03), W.top, 1.44), V(e * 5.55, W.top, 1.44), V(e * 5.55, W.top, -1.44)], [0, 0.016, 0]);
  });
  m.scope("discharge gear", () => {
    const drum = ngon(8, 0.2, 0, 0.1, 1.78);
    m.sweep("steelwork", "x", drum, e * 5.1 + OFF, drum, e * 5.66 + OFF);
    m.rod("steelwork", V(e * 5.55, 1.5, -0.7), V(e * 5.55, 1.5, 0.7), 0.045, 5);
    for (const z of [-0.38, 0.42]) m.slab("steelwork", [V(e * 5.6, 1.45, z), V(e * 5.68, 1.52, z), V(e * 5.72, 1.98, z * 0.6), V(e * 5.64, 1.98, z * 0.6)], [0, 0, 0.03]);
    c.box("bogieDark", e * 5.35, e * 5.5, 1.19, 1.36, -0.85, 0.85);
  });
}

/** The platform end's own: deck, steps, hoop rail, handbrake, the brake pipework over the opening and the ladder. */
function platform(c: Wagon): void {
  const m = c.m;
  m.scope("deck", () => {
    c.box("platform", -6.47, -5.79, 1.27, 1.31, -1.3, 1.3);
    c.box("platform", -6.45, -6.33, 0.9, 1.27, -1.24, 1.24);
    for (const s of [-1, 1]) c.sideBox("platform", s, -6.45, -5.79, 0.92, 1.27, 1.245, 1.3);
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const [y, a, b] of [[0.88, -6.5, -5.82], [0.58, -6.42, -5.8]] as const) c.sideBox("platform", s, a, b, y, y + 0.035, 1.2, 1.46);
      for (const x of [-5.98, -6.28]) m.slab("platform", [V(x - 0.04, 0.9, s * 1.33), V(x + 0.04, 0.9, s * 1.33), V(x + 0.04, 0.6, s * 1.36), V(x - 0.04, 0.6, s * 1.36)], [0, 0, -s * 0.02]);
      m.slab("platform", [V(-6.47, 1.2, s * 1.34), V(-6.53, 1.2, s * 1.34), V(-6.4, 0.5, s * 1.44), V(-6.34, 0.5, s * 1.44)], [0, 0, -s * 0.025]);
    }
  });
  m.scope("railing", () => bar(m, "rail", [[-6.4, 1.29, 1.27], [-6.52, 1.5, 1.25], [-6.52, 2.19, 1.25], [-6.52, 2.27, 1.17], [-6.52, 2.27, -1.17], [-6.52, 2.19, -1.25], [-6.52, 1.5, -1.25], [-6.4, 1.29, -1.27]], 0.022, 5));
  m.scope("handbrake", () => {
    m.rod("steelwork", V(-6.58, 0.92, -1.0), V(-6.58, 2.36, -1.0), 0.028, 5);
    c.box("steelwork", -6.63, -6.53, 2.02, 2.24, -1.07, -0.93);
    m.rod("steelwork", V(-6.58, 2.36, -1.0), V(-6.58, 2.42, -0.72), 0.017, 4);
    m.rod("signalRed", V(-6.58, 2.41, -0.72), V(-6.58, 2.56, -0.72), 0.024, 5);
    c.box("steelwork", -6.62, -6.44, 1.0, 1.1, -1.05, -0.95);
  });
  m.scope("pipework", () => {
    c.box("wall", -5.98, -5.8, 2.06, 2.68, -0.2, 0.17);
    c.box("steelwork", -6.04, -5.8, 1.9, 2.06, -0.28, 0.24);
    for (const [z, y] of [[0.12, 2.02], [-0.2, 2.3]] as Pt[]) m.rod("signalRed", V(-6.0, y, z), V(-6.12, y + 0.08, z), 0.025, 5);
    bar(m, "steelwork", [[-5.95, 1.88, 0.42], [-5.86, 2.05, 0.72], [-5.72, 2.3, 0.8]], 0.022);
  });
  m.scope("ladder", () => {
    const line: Pt[] = [[-6.5, 1.31], [-6.43, 2.6], [-6.36, 3.84]];
    for (const z of [0.45, 0.87]) {
      for (let i = 0; i < 2; i++) {
        const [a, b] = [line[i]!, line[i + 1]!];
        m.slab("ladder", [V(a[0] - 0.024, a[1], z - 0.011), V(a[0] + 0.024, a[1], z - 0.011), V(b[0] + 0.024, b[1], z - 0.011), V(b[0] - 0.024, b[1], z - 0.011)], [0, 0, 0.022]);
      }
      c.box("ladder", -6.4, -6.08, 3.84, 3.9, z - 0.012, z + 0.012);
      m.slab("ladder", [V(-6.46, 1.6, z - 0.01), V(-5.79, 1.6, z - 0.01), V(-5.79, 1.65, z - 0.01), V(-6.46, 1.65, z - 0.01)], [0, 0, 0.02]);
    }
    for (let k = 0; k < 8; k++) {
      const y = 1.62 + k * 0.29;
      const x = y < 2.6 ? -6.5 + ((y - 1.31) / 1.29) * 0.07 : -6.43 + ((y - 2.6) / 1.24) * 0.07;
      c.box("ladder", x - 0.016, x + 0.016, y - 0.014, y + 0.014, 0.45, 0.87);
    }
    c.box("ladder", -6.38, -6.34, 3.85, 3.89, 0.45, 0.87);
  });
}

/** Buffers, coupling and hoses on end e: the beam's face at |x| = beam, the heads' at head. */
function drawGear(c: Wagon, e: number, beam: number, head: number): void {
  const m = c.m;
  if (e > 0)
    m.scope("buffer beam", () => {
      c.box("platform", WAP.wall.x - 0.01, beam, 0.83, 1.3, -1.26, 1.26);
      for (const s of [-1, 1]) {
        c.sideBox("platform", s, 5.66, 6.02, 0.58, 0.615, 1.2, 1.42);
        for (const x of [5.98, 5.7]) m.slab("platform", [V(x - 0.02, 0.88, s * 1.22), V(x + 0.02, 0.88, s * 1.22), V(x + 0.02, 0.6, s * 1.32), V(x - 0.02, 0.6, s * 1.32)], [0, 0, -s * 0.02]);
      }
    });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      const seg = (mat: string, r0: number, r1: number, a: number, b: number, n = 10) => m.sweep(mat, "x", ngon(n, r0, 0, z, 1.05), e * a + OFF, ngon(n, r1, 0, z, 1.05), e * b + OFF);
      c.box("platform", e * beam, e * (beam + 0.025), 0.86, 1.24, z - 0.19, z + 0.19);
      seg("buffer", 0.15, 0.14, beam + 0.02, head - 0.24);
      seg("steelwork", 0.115, 0.115, head - 0.25, head - 0.06);
      seg("bufferHead", 0.16, 0.225, head - 0.075, head - 0.03, 14);
      seg("bufferHead", 0.225, 0.2, head - 0.03, head, 14);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => e * (beam + d);
    c.box("steelwork", X(0.005), X(0.26), 0.98, 1.1, -0.05, 0.05);
    m.slab("steelwork", [V(X(0.24), 0.98, 0.03), V(X(0.36), 0.94, 0.03), V(X(0.38), 1.12, 0.03), V(X(0.24), 1.1, 0.03)], [0, 0, -0.06]);
    bar(m, "steelwork", [[X(0.28), 1.0, 0.07], [X(0.2), 0.48, 0.045], [X(0.2), 0.48, -0.045], [X(0.28), 1.0, -0.07]], 0.024);
    for (const k of [-1, 1]) {
      bar(m, "hose", [[X(0), 0.93, k * 0.4], [X(0.18), 0.84, k * 0.4], [X(0.2), 0.56, k * 0.4], [X(0.05), 0.46, k * 0.18]], 0.026);
      bar(m, "steelwork", [[X(-0.02), 0.9, k * 1.12], [X(0.08), 0.72, k * 1.12], [X(0.08), 0.72, k * 0.72], [X(-0.02), 0.9, k * 0.72]], 0.018);
    }
  });
}

/** What shows below the flaps: the longitudinals, cross members, reservoir, brake cylinder, change-over plates and tow hooks. */
function underframe(c: Wagon): void {
  const m = c.m;
  m.scope("frame", () => {
    c.box("underframe", -6.3, 6.0, 0.84, 1.14, -0.17, 0.17);
    for (const s of [-1, 1]) c.sideBox("underframe", s, -5.75, 5.75, 0.78, 0.95, 1.06, 1.25);
    for (const x of [-5.4, -0.45, 0.45, 5.4]) c.box("underframe", x - 0.05, x + 0.05, 0.82, 0.96, -1.06, 1.06);
    for (const x of WAP.pivots) c.box("underframe", x - 0.24, x + 0.24, 0.86, 1.1, -1.06, 1.06);
  });
  m.scope("brake gear", () => {
    const [tank, cyl] = [ngon(10, 0.19, 0, -0.62, 0.66), ngon(10, 0.17, 0, 0.6, 0.66)];
    m.sweep("steelwork", "x", tank, -1.3 + OFF, tank, -0.3 + OFF);
    m.sweep("steelwork", "x", cyl, 0.4 + OFF, cyl, 1.0 + OFF);
    m.rod("steelwork", V(-1.85, 0.6, 0), V(2.05, 0.6, 0), 0.028, 5);
    m.rod("steelwork", V(-0.55, 0.68, -1.2), V(-0.55, 0.68, 1.2), 0.022, 5);
    for (const s of [-1, 1]) {
      // the load change-over plate with its lever, at the reader's left under the post, and the release handle
      const x = -s * 0.24;
      c.sideBox("white", s, x - 0.1, x + 0.1, 0.63, 0.82, 1.25, 1.27);
      m.slab("signalRed", [V(x - 0.07, 0.77, s * 1.285), V(x - 0.04, 0.8, s * 1.285), V(x + 0.07, 0.68, s * 1.285), V(x + 0.04, 0.655, s * 1.285)], [0, 0, -s * 0.02]);
      c.sideBox("steelwork", s, x - 0.13, x + 0.13, 0.8, 0.88, 1.2, 1.265);
      c.sideBox("steelwork", s, -x * 0.1 - 0.02, -x * 0.1 + 0.02, 0.66, 0.88, 1.2, 1.26);
    }
  });
  m.scope("tow hooks", () => {
    // right of the middle of the bogie at the reader's right
    for (const s of [-1, 1]) plate(m, "hook", "z", ([[-0.05, 0.9], [0.05, 0.9], [0.04, 0.78], [0.12, 0.8], [0.09, 0.73], [0, 0.7], [-0.09, 0.73], [-0.12, 0.8], [-0.04, 0.78]] as Pt[]).map(([x, y]): Pt => [s * 4.12 + x, y]), s * 1.27, s * 1.3);
  });
}

// --- bogies -------------------------------------------------------------------------------------------------

/**
 * The type 26-2.8 bogie of the photographs: a deep pressed side frame with a round hole over its belly,
 * horns to either side of each axle box with the springs between them, the box's round cap under its
 * damper, and the strap below.
 */
function bogie(c: Wagon, xc: number, marks: string): void {
  const m = c.m;
  const r = WAGON_WHEEL_R, h = WAP.wheelbase / 2;
  const ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => c.wheelset(xc + dx + OFF, r));
    m.scope("frame", () => {
      for (const s of [-1, 1])
        m.scope(sideName(s), () => {
          const [z0, z1] = [s * 0.98, s * 1.07];
          const P = (e: number, p: Pt[]) => p.map(([x, y]): Pt => [xc + e * x, y]);
          for (const e of [-1, 1]) {
            // a half of the belly plate round the hole, its inner horn, then the outer horn sloping up
            plate(m, "bogie", "z", P(e, [[0, 0.3], [0.56, 0.3], [0.68, 0.25], [0.7, 0.29], [0.56, 0.38], [0.52, 0.5], [0.58, 0.64], [0.7, 0.69], [0.7, 0.79], [0, 0.79], [0, 0.745], [0.092, 0.707], [0.13, 0.615], [0.092, 0.523], [0, 0.485]]), z0, z1);
            plate(m, "bogie", "z", P(e, [[0.7, 0.69], [1.17, 0.69], [1.27, 0.55], [1.25, 0.36], [1.18, 0.28], [1.34, 0.28], [1.5, 0.52], [1.6, 0.61], [1.6, 0.79], [0.7, 0.79]]), z0, z1);
            // the arm down to the damper over the box, the stops where it hangs and at the frame's end
            plate(m, "bogieEdge", "z", P(e, [[0.4, 0.785], [0.4, 0.73], [0.88, 0.635], [1.12, 0.635], [1.5, 0.72], [1.5, 0.785]]), s * 1.075, s * 1.105);
            for (const [a, b, y] of [[0.34, 0.44, 0.66], [1.54, 1.68, 0.61]] as const) c.sideBox("bogieEdge", s, xc + e * a, xc + e * b, y, 0.775, 1.0, 1.15);
            const x = xc + e * h, X = x + OFF;
            c.sideBox("bogieEdge", s, x - 0.32, x + 0.32, 0.24, 0.28, 0.95, 1.16);
            c.sideBox("bogieDark", s, x - 0.13, x + 0.13, 0.3, 0.64, 0.86, 1.06);
            for (const d of [-0.2, 0.2]) m.prism("underframe", ngon(6, 0.05, 0, X + d, s * 1.0), 0.28, 0.69);
            m.sweep("axleCap", "z", ngon(10, 0.145, 0, X, ay), s * 1.06, ngon(10, 0.125, 0, X, ay), s * 1.17);
            m.sweep("axleCap", "z", ngon(8, 0.1, 0, X, ay), s * 1.17, ngon(8, 0.06, 0, X, ay), s * 1.2);
            c.sideBox("damper", s, x - 0.04, x + 0.04, 0.6, 0.7, 1.06, 1.15);
            c.sideBox("bogie", s, x - 0.09, x + 0.09, 0.75, 0.8, 1.07, 1.17);
          }
          // the flanges along the top and the belly
          c.sideBox("bogie", s, xc - 1.6, xc + 1.6, 0.775, 0.81, 0.93, 1.12);
          c.sideBox("bogieEdge", s, xc - 0.56, xc + 0.56, 0.275, 0.3, 0.93, 1.12);
          text(m, "mark", s, 1.075, s * xc - 0.37, 0.355, 0.06, marks, 0.5);
        });
      // the bolster lies high: daylight shows through the hole in the frames
      c.box("bogie", xc - 0.3, xc + 0.3, 0.725, 0.785, -0.96, 0.96);
      m.prism("underframe", ngon(10, 0.2, 0, xc + OFF, 0), 0.78, 0.87);
      for (const e of [-1, 1]) {
        c.box("bogie", xc + e * 1.53, xc + e * 1.6, 0.62, 0.74, -0.99, 0.99);
        // the brake beam and blocks on the wheel's inner side
        const x = xc + e * (h - r - 0.05);
        c.box("underframe", x - 0.02, x + 0.02, 0.4, 0.46, -0.66, 0.66);
        for (const s of [-1, 1]) c.sideBox("underframe", s, x - 0.028, x + 0.03, 0.32, 0.62, 0.66, 0.8);
      }
    });
  });
}

// --- paint -----------------------------------------------------------------------------------------------------

/** Lettering on side s at |z| = z from the reader's x r on, foot at y, h tall. */
function text(m: MeshBuilder, mat: string, s: number, z: number, r: number, y: number, h: number, str: string, w = 0.54, stroke = 0.15): void {
  m.facets(mat, strokeText(str, s * r, y, h, h * w, h * 0.13, s < 0, h * stroke).map(([u, v]): Vec3 => V(u, v, s * z)), [0, 0, s]);
}

/** Painted rectangles on side s: [r0, y0, r1, y1]. */
function bars(m: MeshBuilder, mat: string, s: number, z: number, rects: Array<[number, number, number, number]>): void {
  for (const [a, y0, b, y1] of rects) face(m, mat, [V(s * a, y0, s * z), V(s * b, y0, s * z), V(s * b, y1, s * z), V(s * a, y1, s * z)], [0, 0, s]);
}

/** A row of words as bars from r on, h tall, their lengths in m. */
const words = (r: number, y: number, h: number, ws: number[]): Array<[number, number, number, number]> => {
  let a = r;
  return ws.map((w) => { const q: [number, number, number, number] = [a, y, a + w, y + h]; a += w + h * 0.7; return q; });
};

/** A frame of painted lines round [r0, y0, r1, y1], t wide. */
const frame = (a: number, y0: number, b: number, y1: number, t = 0.01): Array<[number, number, number, number]> => [[a, y0, b, y0 + t], [a, y1 - t, b, y1], [a, y0 + t, a + t, y1 - t], [b - t, y0 + t, b, y1 - t]];

const FZ = WAP.flap.z + 0.006;

/** The markings of 81 54 6683 095-8, as in the side photograph. */
function lettering(m: MeshBuilder, s: number): void {
  const [code, country, type, serial] = FREIGHT_NUMBERS.wap.number.split(" ") as [string, string, string, string];
  const mark = (rects: Array<[number, number, number, number]>, z = FZ) => bars(m, "mark", s, z, rects);
  const write = (r: number, y: number, h: number, str: string, w = 0.54) => text(m, "mark", s, FZ, r, y, h, str, w);
  m.scope("overpainted signs", () => bars(m, "patch", s, WAP.flap.z + 0.003, [[-2.55, 1.56, -1.95, 1.94], [4.57, 1.24, 4.92, 1.4]]));
  m.scope("running number", () => {
    const [r, h] = [-5.5, 0.105];
    write(r, 1.965, h, code, 0.6);
    write(r, 1.81, h, country, 0.6);
    write(r + 0.24, 1.81, h, "CZ-\u010cDC", 0.6);
    mark([[r + 0.24, 1.775, r + 0.39, 1.788]]);
    write(r, 1.65, h, `${type} ${serial}`, 0.6);
    write(r, 1.495, h, "Falls", 0.6);
    mark([[r + 0.38, 1.55, r + 0.5, 1.58]]);
  });
  m.scope("load table", () => {
    const [a, b, y] = [-3.83, -3.21, 1.83];
    mark([...frame(a, y, b, y + 0.09), ...frame(a + 0.1, y + 0.08, b, y + 0.17), ...[1, 2, 3].map((k): [number, number, number, number] => [a + 0.1 + k * 0.13, y + 0.01, a + 0.11 + k * 0.13, y + 0.16])]);
    ["A", "B", "B", "C"].forEach((t, k) => write(a + 0.145 + k * 0.13, y + 0.1, 0.05, t));
    mark([0, 1, 2, 3].map((k): [number, number, number, number] => [a + 0.13 + k * 0.13, y + 0.025, a + 0.2 + k * 0.13, y + 0.065]));
    // the second table beside the volume
    mark([...frame(-3.41, 1.62, -3.09, 1.79), [-3.4, 1.7, -3.1, 1.71], [-3.23, 1.63, -3.22, 1.78], [-3.38, 1.73, -3.26, 1.76], [-3.37, 1.645, -3.27, 1.685], [-3.19, 1.645, -3.12, 1.685], [-3.18, 1.725, -3.13, 1.765]]);
  });
  m.scope("volume", () => {
    // the box in perspective: its front, the top's far edge and the slants
    const [a, b, y] = [-3.79, -3.53, 1.64];
    mark([...frame(a, y, b, y + 0.09), [a + 0.08, y + 0.14, b + 0.08, y + 0.15], [b + 0.07, y + 0.05, b + 0.08, y + 0.14]]);
    for (const [u, v] of [[a, y + 0.085], [b - 0.01, y + 0.085], [b - 0.01, y]] as Pt[]) face(m, "mark", ([[u, v], [u + 0.013, v], [u + 0.088, v + 0.06], [u + 0.075, v + 0.06]] as Pt[]).map(([p, q]) => V(s * p, q, s * (FZ + 0.001))), [0, 0, s]);
    write(a + 0.04, y + 0.022, 0.05, "75.0");
  });
  m.scope("tare", () => {
    const [a, b, y] = [-3.78, -3.5, 1.45];
    mark([...frame(a, y, b, y + 0.17), [a + 0.01, y + 0.08, b - 0.01, y + 0.09], [a + 0.03, y + 0.105, b - 0.03, y + 0.145], [a + 0.06, y + 0.025, b - 0.06, y + 0.065], ...words(-3.38, 1.475, 0.022, [0.08, 0.05, 0.13])]);
    write(-3.8, 1.345, 0.05, "- 13.5 M -", 0.5);
  });
  m.scope("curve marks", () => {
    mark([...frame(-2.8, 1.245, -2.52, 1.355), ...frame(-2.49, 1.245, -2.21, 1.355)]);
    write(-2.74, 1.275, 0.055, "2.30");
    write(-2.46, 1.275, 0.055, "R 75M", 0.46);
    write(-0.71, 1.26, 0.045, "- 7.20 M -", 0.42);
    mark([[-3.61, 0.985, -3.53, 0.997], [-3.58, 0.96, -3.56, 0.985], [3.44, 0.985, 3.52, 0.997], [3.47, 0.96, 3.49, 0.985]].map(([a, y0, b, y1]): [number, number, number, number] => [a!, y0!, b!, y1!]), 1.445);
  });
  m.scope("emblem", () => {
    // the framed "CD Cargo" plate of the former operator, two rows of small print at its right
    mark([...frame(0.45, 1.9, 0.76, 2.07, 0.012), [0.63, 1.912, 0.64, 2.058]]);
    bars(m, "smallPrint", s, FZ, [[0.655, 1.93, 0.735, 1.955], [0.655, 1.975, 0.735, 2.0], [0.655, 2.02, 0.735, 2.04]]);
    write(0.475, 1.925, 0.095, "\u010cD", 0.55);
  });
  m.scope("warning", () => bars(m, "smallPrint", s, FZ, [
    ...words(1.09, 1.52, 0.045, [0.2, 0.32, 0.06, 0.03, 0.27]), ...words(1.09, 1.445, 0.045, [0.21, 0.03, 0.15, 0.44]),
    ...words(1.09, 1.345, 0.045, [0.2, 0.16, 0.03, 0.31]), ...words(1.09, 1.27, 0.045, [0.16, 0.36, 0.28]),
    ...words(0.45, 1.33, 0.035, [0.06, 0.05]), ...words(0.45, 1.27, 0.035, [0.05, 0.03]),
    ...frame(5.02, 1.265, 5.37, 1.335), ...words(5.045, 1.285, 0.03, [0.06, 0.09, 0.11]),
  ]));
  m.scope("post number", () => bars(m, "mark", s, 1.429, words(-0.23, 1.72, 0.032, [0.05, 0.05, 0.12, 0.12])));
  m.scope("platform number", () => bars(m, "smallPrint", s, 1.304, words(s > 0 ? -6.33 : 5.92, 1.15, 0.035, [0.05, 0.05, 0.12, 0.12])));
}

/** The operating instructions on the platform end's sloped sheet, as at Kolin and Plzen: word-long bars. */
function endNotes(m: MeshBuilder): void {
  const P = (z: number, y: number): Vec3 => V(-endSheet(y) - 0.008, y - 0.005, z);
  const n: Vec3 = [-1, -0.6, 0];
  const row = (z: number, y: number, h: number, ws: number[]) => { for (const [a, , b] of words(z, y, h, ws)) face(m, "smallPrint", [P(a, y), P(b, y), P(b, y + h), P(a, y + h)], n); };
  row(-0.85, 3.42, 0.045, [0.24]);
  for (const [z, y, ws] of [[-1.12, 3.32, [0.28, 0.1, 0.3]], [-1.12, 3.24, [0.2, 0.26]], [-1.12, 3.16, [0.17, 0.4]], [-1.12, 3.08, [0.34, 0.2]], [0.0, 3.3, [0.2, 0.14]], [0.0, 3.22, [0.14, 0.2]], [0.0, 3.14, [0.3]], [0.95, 3.12, [0.24]], [0.95, 3.04, [0.12, 0.1]]] as Array<[number, number, number[]]>) row(z, y, 0.026, ws);
}

// --- the wagon --------------------------------------------------------------------------------------------------------

/** The Wap self-discharging hopper (vlakosimdb n_wap-full#2), its loads hidden load parts. */
export function wapHopperWagon(): MeshBuilder {
  const c = new Wagon(PALETTE, -OFF);
  const m = c.m;
  m.scope("body", () => {
    m.scope("upper", () => hopperSheets(m));
    m.scope("inside", () => hopperInside(c));
    for (const s of [1, -1]) {
      m.scope(`${sideName(s)} seams`, () => hopperSeams(m, s));
      m.scope(`${sideName(s)} flaps`, () => lowerSide(m, s));
      m.scope(`${sideName(s)} label holder`, () => labelHolder(m, s));
    }
    bulkLoads(m, [OFF, WAP.floor, 0], (mat) => m.scope("heap", () => c.heap(mat, -WAP.heap.x, WAP.heap.x, WAP.heap.half, 18, 5, wapHeapHeight)));
  });
  m.scope("underframe", () => underframe(c));
  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      endWall(c, e);
      if (e < 0) {
        platform(c);
        m.scope("notes", () => endNotes(m));
      }
      drawGear(c, e, e < 0 ? 6.45 : 6.06, WAP.length / 2 - e * OFF);
    });
  for (const s of [1, -1]) m.scope(`${sideName(s)} number`, () => lettering(m, s));
  m.scope("running gear", () => WAP.pivots.forEach((x, k) => m.scope(`bogie ${k + 1}`, () => bogie(c, x, FREIGHT_NUMBERS.wap.number))));
  return m;
}

/** The Wap from afar (lodSteam.ts): the folded hopper over the flaps, the post between them, platform, bogies and loads. */
export function wapHopperWagonLod(): MeshBuilder {
  const both = (p: ReadonlyArray<Pt>): Pt[] => [...p, ...p.map(([a, b]): Pt => [-a, b]).reverse()];
  const K = [CORNERS[0]!, CORNERS[1]!, CORNERS[2]!, [5.67, 2.75, 1.47] as const];
  const upper: Clip = { section: both(K.map(([, y, z]): Pt => [z, y])), elevation: both(K.map(([x, y]): Pt => [x, y])) };
  const F = WAP.flap;
  const lower: Clip = { section: both([[F.z, 2.75], [F.z, F.fold], [F.foot, F.bottom]]), elevation: both([[WAP.wall.x, 2.75], [WAP.wall.x, F.bottom]]) };
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE },
    shells: [{
      ...clipShell(-OFF, [lower, upper], [[F.bottom, F.fold, "fold"], [F.fold, 2.75, "panel"], [2.75, 3.93, "upper"]], { end: [[F.bottom, 3.93, "wall"]], roof: "inside" }),
      sideWindows: [{ u: [-0.37 + OFF, 0.37 + OFF] as const, y: [F.fold, 2.6] as const, mat: "shade", optional: 35 }],
    }],
    parts: [
      blockPart(-OFF, "platform", -6.45, -5.78, 0.9, 1.3, 1.3, 15),
      blockPart(-OFF, "platform", 5.78, 6.06, 0.85, 1.3, 1.26, 10),
      wagonBogies(-OFF, WAP.pivots.map((x): readonly [number, number] => [x, WAP.wheelbase]), 0.86),
      ...BULK_LOOKS.map((look) => loadLodPart(look.commodities, WAP.floor, roofBoxPart(-OFF, look.mat, -5.95, 5.95, 0.95, 0.35, 3.8, 4.1))),
    ],
  });
}
