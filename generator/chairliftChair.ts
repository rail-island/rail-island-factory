// The detachable chairlift chair proc-vehicle-chairlift-chair: seats 6, 4 or 8, open or
// under a closed weather bubble. See docs/models/cable-cabins.md.
//
// Measured on the photographs in assets/chairlift (the side view of an eight-seater, the front
// views of a six- and an eight-seater, the closed bubbles on two lines), at 470 px a metre of the
// model in the side view. The rope, the seat and the ground line stay at the game's datums, so the
// hanger is about a tenth shorter than the real one.
//
//   side view (y: z, + is the riders' front)  bail tube 2.05: 0, 0.98: -0.29, 0.64: -0.20, 0.47: 0.0, 0.50: 0.40
//   hanger, across the rope: 0.42 off it at the grip, 0.56 at half height, then a flat sweep back
//     to the bolt in the middle of the carrier; a box 0.13 x 0.09 m
//   carrier 0.63 of the bail's width long, 0.27 m deep in the middle, 0.16 at its ends, holes
//     either side of the bolt; the bail's corners have a radius of 0.38 m
//   bubble: 1.05 m high from the seat's edge to over the heads, 0.15 narrower a side at its top;
//     its rim runs along the seat's edge and up to the pivots, three ribs stand on it
//
// The chair is drawn with the riders facing +z and the seats side by side along x; CHAIR_TURN
// then turns it so they face the travel. The hanger stands on the riders' left, the side the
// game turns away from the line's centre, clear of the towers' sheaves.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { seeThrough, type Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { cabinLod, lodBar } from "./lodAir.ts";
import { lodBlock, lodPolygon } from "./lodKit.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";

/**
 * The chair's datums, metres: the rope runs along the model's x at `rope`, the cushions' top is
 * `seat`, the footrests stand on y 0. `pitch` is the width of a place; the bubble and the
 * safety bar turn about (`pivotY`, `pivotZ`).
 */
export const CHAIR = {
  rope: 3.6,
  seat: 0.62,
  pitch: 0.5,
  pivotY: 0.97,
  pivotZ: -0.28,
  bailY: 2.05,
  frontZ: 0.4,
  backZ: -0.2,
};

/**
 * The chair's frame to the model's: a quarter turn about y that takes the riders'
 * +z to -x, so they face the travel (the game runs a cabin with its +x along
 * -travel) and the seats line up across the rope. A rotation: faces stay wound outward.
 */
export const CHAIR_TURN = ([x, y, z]: Vec3): Vec3 => [-z, y, x];

/** The cover and seat colours of each `color` value: the photo's orange first. */
const CHAIR_COLOURS: Record<string, { cover: string; seat: string }> = {
  orange: { cover: "#f0761c", seat: "#b8501a" },
  blue: { cover: "#2f7fc8", seat: "#1f4f86" },
  red: { cover: "#d42a26", seat: "#8e1d1b" },
  yellow: { cover: "#f2c21b", seat: "#a8801a" },
  green: { cover: "#3fa651", seat: "#276b35" },
  grey: { cover: "#7d8a94", seat: "#3e454b" },
};

export const CHAIRLIFT_PARAMS: readonly ParamSpec[] = [
  {
    name: "seats", title: "Seats", default: "6",
    values: [{ value: "6", title: "Six-seater" }, { value: "4", title: "Four-seater" }, { value: "8", title: "Eight-seater" }],
  },
  {
    name: "cover", title: "Cover", default: "none",
    values: [{ value: "none", title: "Open chair" }, { value: "bubble", title: "Weather bubble" }],
  },
  {
    name: "color", title: "Colour", default: "orange",
    values: Object.keys(CHAIR_COLOURS).map((value) => ({ value, title: value[0]!.toUpperCase() + value.slice(1) })),
  },
];

const PALETTE: Record<string, MaterialSpec> = {
  steel: { color: "#aab1b6", metallic: 0.35, roughness: 0.45 },
  zinc: { color: "#8b949a", metallic: 0.3, roughness: 0.55 },
  alu: { color: "#c3c7c9", metallic: 0.3, roughness: 0.45 },
  frame: { color: "#26282b", metallic: 0.25, roughness: 0.5 },
  trim: { color: "#17191b", metallic: 0.1, roughness: 0.6 },
  gear: { color: "#4b5055", metallic: 0.15, roughness: 0.7 },
  roller: { color: "#ddd3b8", metallic: 0, roughness: 0.6 },
  spring: { color: "#2456a6", metallic: 0.2, roughness: 0.4 },
  damper: { color: "#b5452f", metallic: 0, roughness: 0.7 },
  white: { color: "#e6e8e9", metallic: 0.05, roughness: 0.5 },
  figure: { color: "#1f3f86", metallic: 0, roughness: 0.6 },
};

function palette(color: string): Record<string, MaterialSpec> {
  const c = CHAIR_COLOURS[color]!;
  return {
    ...PALETTE,
    cover: seeThrough({ color: c.cover, metallic: 0.1, roughness: 0.12, glass: true }, 0.6),
    seat: { color: c.seat, metallic: 0.02, roughness: 0.75 },
  };
}

// ---------------------------------------------------------------------------
// helpers

type P2 = readonly [number, number];
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A quad wound so its face looks along `n`. */
function facing(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  const f = cross(minus(c, a), minus(d, b));
  if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] >= 0) m.quad(mat, a, b, c, d);
  else m.quad(mat, a, d, c, b);
}

/** A corner of a tube's path, rounded over `reach` along both its sides. */
interface Bend { at: Vec3; reach?: number }
/** The path through `bends`, each rounded corner as `n` pieces. */
function bent(bends: readonly Bend[], n = 5): Vec3[] {
  const out: Vec3[] = [];
  bends.forEach((b, i) => {
    const reach = b.reach ?? 0;
    if (reach === 0 || i === 0 || i === bends.length - 1) { out.push(b.at); return; }
    const u = unit(minus(bends[i - 1]!.at, b.at));
    const v = unit(minus(bends[i + 1]!.at, b.at));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const p = reach * (1 - t) * (1 - t), q = reach * t * t;
      out.push([b.at[0] + u[0] * p + v[0] * q, b.at[1] + u[1] * p + v[1] * q, b.at[2] + u[2] * p + v[2] * q]);
    }
  });
  return out;
}

/** One bent tube of radius `r` along `path`, mitred at every point; `side` -1 mirrors it across the chair. */
function tube(m: MeshBuilder, mat: string, path: readonly Vec3[], r: number, n: number, side: number, caps: boolean): void {
  const rings: Vec3[][] = [];
  let e = cross(unit(minus(path[1]!, path[0]!)), [0, 0.3, 1]);
  path.forEach((p, i) => {
    const a = i > 0 ? unit(minus(p, path[i - 1]!)) : unit(minus(path[1]!, p));
    const b = i + 1 < path.length ? unit(minus(path[i + 1]!, p)) : a;
    const t = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    const k = e[0] * t[0] + e[1] * t[1] + e[2] * t[2];
    e = unit([e[0] - k * t[0], e[1] - k * t[1], e[2] - k * t[2]]);
    const f = cross(t, e);
    const o = e;
    rings.push(Array.from({ length: n }, (_, j): Vec3 => {
      const w = ((j + 0.5) / n) * TAU;
      const c = Math.cos(w) * r, s = Math.sin(w) * r;
      return [side * (p[0] + o[0] * c + f[0] * s), p[1] + o[1] * c + f[1] * s, p[2] + o[2] * c + f[2] * s];
    }));
  });
  for (let i = 0; i + 1 < rings.length; i++) {
    const [p, q] = [rings[i]!, rings[i + 1]!];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      if (side > 0) m.quad(mat, p[j]!, p[k]!, q[k]!, q[j]!);
      else m.quad(mat, p[k]!, p[j]!, q[j]!, q[k]!);
    }
  }
  if (!caps) return;
  for (const [ring, out] of [[rings[0]!, side < 0], [rings[rings.length - 1]!, side > 0]] as Array<[Vec3[], boolean]>) {
    for (let j = 1; j + 1 < n; j++) {
      if (out) m.tri(mat, ring[0]!, ring[j]!, ring[j + 1]!);
      else m.tri(mat, ring[0]!, ring[j + 1]!, ring[j]!);
    }
  }
}

/** A plate whose outline every point sees from `eye`: `to(p, side)` places it, `n` is its normal at side 1. */
function plate(m: MeshBuilder, mat: string, outline: readonly P2[], eye: P2, to: (p: P2, side: number) => Vec3, n: Vec3, mats: { face?: string; back?: boolean } = {}): void {
  const back: Vec3 = [-n[0], -n[1], -n[2]];
  const c1 = to(eye, 1), c0 = to(eye, 0);
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]!;
    m.facets(mats.face ?? mat, [c1, to(p, 1), to(q, 1)], n);
    if (mats.back !== false) m.facets(mat, [c0, to(p, 0), to(q, 0)], back);
    const out = minus(to([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 0), c0);
    const e = minus(to(q, 0), to(p, 0));
    let w = cross(e, n);
    if (w[0] * out[0] + w[1] * out[1] + w[2] * out[2] < 0) w = [-w[0], -w[1], -w[2]];
    facing(m, mat, to(p, 0), to(q, 0), to(q, 1), to(p, 1), w);
  });
}

/** A disc of radius `r` on an axle along x or z, centred at (c, y) across it. */
function disc(m: MeshBuilder, mat: string, axis: "x" | "z", c: number, y: number, r: number, a0: number, a1: number, n: number): void {
  const ring = Array.from({ length: n }, (_, i): [number, number] => [c + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
  m.sweep(mat, axis, ring, a0, ring, a1);
}

// ---------------------------------------------------------------------------
// the seat bench

/** The backrests' line, bottom to top. */
const BACK = { y0: 0.63, z0: -0.17, y1: 1.27, z1: -0.31 };
const BACK_LEN = Math.hypot(BACK.y1 - BACK.y0, BACK.z1 - BACK.z0);
/** Up the back and out of it toward the riders, as (y, z). */
const UP: P2 = [(BACK.y1 - BACK.y0) / BACK_LEN, (BACK.z1 - BACK.z0) / BACK_LEN];
const backAt = (x: number, s: number, d: number): Vec3 => [x, BACK.y0 + UP[0] * s - UP[1] * d, BACK.z0 + UP[1] * s + UP[0] * d];

/** Half a backrest's outline: across it and up it, foot to headrest. */
const REST: readonly P2[] = [[0.19, 0.0], [0.215, 0.12], [0.215, 0.36], [0.185, 0.43], [0.11, 0.5], [0.09, 0.56], [0.082, 0.655]];

function bench(m: MeshBuilder, seats: number): void {
  const hw = (seats * CHAIR.pitch) / 2;
  const place = (i: number): number => -hw + CHAIR.pitch * (i + 0.5);
  const { seat } = CHAIR;
  m.scope("base", () => {
    // the aluminium section under the cushions, its lip along the front, and the panel behind
    const s: Array<[number, number]> = [[-0.2, 0.455], [0.33, 0.455], [0.375, 0.48], [0.375, 0.535], [-0.2, 0.555]];
    m.sweep("alu", "x", s, -hw - 0.02, s, hw + 0.02);
    block(m, "frame", -hw, hw, 0.53, 0.575, -0.17, 0.34); // the dark tray seen between the cushions
    for (const x of [-hw * 0.55, hw * 0.55]) block(m, "frame", x - 0.05, x + 0.05, 0.415, 0.46, -0.16, 0.3);
  });
  m.scope("back", () => {
    const sheet = (mat: string, w: number, s0: number, s1: number, d: number, t: number): void =>
      m.slab(mat, [backAt(-w, s0, d), backAt(w, s0, d), backAt(w, s1, d), backAt(-w, s1, d)], minus(backAt(0, 0, t), backAt(0, 0, 0)));
    sheet("frame", hw + 0.012, -0.1, 0.6, -0.02, 0.02);
    sheet("alu", hw + 0.02, -0.2, 0.3, -0.042, 0.021);
    for (const s of [0.05, 0.3, 0.58]) m.rod("frame", backAt(-hw - 0.015, s, -0.045), backAt(hw + 0.015, s, -0.045), 0.019, 6);
  });
  m.scope("cushions", () => {
    // the seats roll over their front edge
    const roll: Array<[number, number]> = [[-0.19, 0.535], [0.34, 0.505], [0.39, 0.51], [0.425, 0.55], [0.415, 0.6], [0.37, seat], [0.24, seat], [0.05, 0.595], [-0.16, 0.6], [-0.19, 0.59]];
    const a = CHAIR.pitch / 2 - 0.012;
    for (let i = 0; i < seats; i++) m.sweep("seat", "x", roll, place(i) - a, roll, place(i) + a);
    // the straps between the places
    for (let i = 1; i < seats; i++) {
      const x = -hw + CHAIR.pitch * i;
      m.slab("trim", [[x - 0.018, 0.6, 0.41], [x - 0.018, 0.6, 0.24], [x - 0.018, 0.655, 0.27], [x - 0.018, 0.69, 0.33], [x - 0.018, 0.655, 0.385]], [0.036, 0, 0]);
    }
  });
  m.scope("backrests", () => {
    const outline: P2[] = [...REST, ...[...REST].reverse().map(([x, s]): P2 => [-x, s])];
    const n: Vec3 = [0, -UP[1], UP[0]];
    // the dark middle between the two wings, a flat panel just proud of the cushion
    const panel: P2[] = [[0.085, 0.03], [0.075, 0.2], [0.125, 0.36], [0.1, 0.42], [0.055, 0.5], [0.05, 0.62]];
    for (let i = 0; i < seats; i++) {
      const cx = place(i);
      plate(m, "seat", outline, [0, 0.3], ([x, s], side) => backAt(cx + x, s, side * 0.065 + (side ? 0 : 0.002)), n, { back: false });
      const p = [...panel, ...[...panel].reverse().map(([x, s]): P2 => [-x, s])];
      plate(m, "gear", p, [0, 0.3], ([x, s], side) => backAt(cx + x, s, 0.055 + side * 0.018), n, { back: false });
    }
  });
}

// ---------------------------------------------------------------------------
// the bail, its side panels and the safety bar

/** The bail's right half in its own frame: the top run, the round corner, down behind the back and forward under the seat. */
function bailPath(hw: number): Vec3[] {
  const y = CHAIR.bailY;
  return bent([
    { at: [0, y, 0] },
    { at: [hw + 0.02, y, 0], reach: 0.38 },
    { at: [hw + 0.17, 0.99, -0.31], reach: 0.14 },
    { at: [hw + 0.13, 0.47, -0.17], reach: 0.3 },
    { at: [hw + 0.12, 0.5, 0.36] },
  ], 6);
}

function sides(m: MeshBuilder, hw: number): void {
  const x0 = hw + 0.03, x1 = hw + 0.085;
  for (const s of [-1, 1]) {
    m.scope("bail", () => tube(m, "frame", bailPath(hw), 0.036, 10, s, false));
    m.scope("side panel", () => {
      // the moulded end of the bench: up to the pivot behind, along as an armrest, down over the seat's front
      const at = ([z, y]: P2, side: number): Vec3 => [s * (side ? x1 : x0), y, z];
      const n: Vec3 = [s, 0, 0];
      plate(m, "trim", [[-0.1, 0.455], [0.1, 0.44], [0.1, 0.8], [-0.1, 0.87], [-0.18, 0.98], [-0.21, 1.12], [-0.33, 1.12], [-0.32, 0.8], [-0.23, 0.57]], [-0.17, 0.78], at, n);
      plate(m, "trim", [[0.1, 0.44], [0.37, 0.44], [0.44, 0.5], [0.44, 0.6], [0.32, 0.775], [0.1, 0.8]], [0.25, 0.6], at, n);
      // the bail's foot is bolted to it
      for (const [z, y] of [[0.33, 0.5], [0.0, 0.535]] as P2[]) disc(m, "zinc", "x", z, y, 0.02, s * (hw + 0.08), s * (hw + 0.17), 6);
      disc(m, "zinc", "x", CHAIR.pivotZ, CHAIR.pivotY, 0.045, s * (hw + 0.02), s * (hw + 0.1), 10);
    });
  }
}

/** The safety bar down over the laps, a footrest hanging from it before each place. */
function safetyBar(m: MeshBuilder, seats: number, hw: number): void {
  const by = 0.87, bz = 0.46;
  const half = bent([{ at: [0, by, bz] }, { at: [hw - 0.01, by, bz], reach: 0.24 }, { at: [hw - 0.01, CHAIR.pivotY, CHAIR.pivotZ + 0.01] }], 5);
  for (const s of [-1, 1]) tube(m, "frame", half, 0.022, 8, s, true);
  m.scope("footrests", () => {
    for (let i = 0; i < seats; i++) {
      const x = -hw + CHAIR.pitch * (i + 0.5);
      tube(m, "frame", bent([{ at: [x, by, bz] }, { at: [x, 0.42, 0.53], reach: 0.1 }, { at: [x, 0.04, 0.4] }], 3), 0.017, 6, 1, true);
      // the wedge the skis or boots rest on
      m.slab("gear", [[x - 0.03, 0.05, 0.32], [x + 0.03, 0.05, 0.32], [x + 0.12, 0.05, 0.46], [x + 0.12, 0.05, 0.5], [x - 0.12, 0.05, 0.5], [x - 0.12, 0.05, 0.46]], [0, -0.05, 0]);
    }
  });
}

// ---------------------------------------------------------------------------
// the bubble

/** The bubble's outline from the side, (z, y): from behind the heads over the front to the seat's edge. */
const HOOD: readonly P2[] = [
  [-0.4, 1.46], [-0.33, 1.55], [-0.2, 1.605], [0, 1.625], [0.18, 1.6], [0.34, 1.525], [0.47, 1.41], [0.57, 1.26], [0.635, 1.09], [0.66, 0.92], [0.655, 0.75], [0.635, 0.57],
];
/** The bubble's half width beyond the seats at height y. */
const hoodOut = (y: number): number => 0.115 - 0.15 * Math.max(0, Math.min(1, (y - 0.6) / 1.0)) ** 1.4;
/** The bubble's ends: how far from the pivot (0..1) and how much of the rounding's depth is left. */
const HOOD_END: readonly P2[] = (() => {
  const out: Array<[number, number]> = [];
  for (let k = 0; k <= 5; k++) {
    const a = (k / 5) * (Math.PI / 2);
    out.push([0.82 + 0.18 * Math.cos(a), 0.16 * (1 - Math.sin(a))]);
  }
  out.push([0.12, 0]);
  return out;
})();

/** A point of the bubble: `i` along HOOD, `k` along HOOD_END (-1 the middle), `d` inside the surface. */
function hoodPoint(hw: number, i: number, k: number, d: number): Vec3 {
  const [z, y] = HOOD[i]!;
  const [f, inset] = k < 0 ? [1, 0.16] : HOOD_END[k]!;
  const pz = CHAIR.pivotZ, py = CHAIR.pivotY;
  const l = Math.hypot(z - pz, y - py);
  const g = f * (1 - d / l);
  const wall = lerp(0.105, hoodOut(y), Math.min(1, f / 0.82));
  return [k < 0 ? 0 : hw + wall - inset - (f < 0.99 ? d : 0), py + (y - py) * g, pz + (z - pz) * g];
}

function hood(m: MeshBuilder, hw: number): void {
  const last = HOOD.length - 1;
  m.scope("shell", () => {
    for (const s of [-1, 1]) {
      const at = (i: number, k: number, d: number): Vec3 => {
        const p = hoodPoint(hw, i, k, d);
        return [s * p[0], p[1], p[2]];
      };
      const T = 0.02;
      for (let k = -1; k + 1 < HOOD_END.length; k++) {
        for (let i = 0; i < last; i++) {
          const [a, b, c, d] = [at(i, k, 0), at(i, k + 1, 0), at(i + 1, k + 1, 0), at(i + 1, k, 0)];
          const n: Vec3 = [k < 0 ? 0 : s * (k + 0.5) * 0.35, (a[1] + c[1]) / 2 - CHAIR.pivotY, (a[2] + c[2]) / 2 - CHAIR.pivotZ];
          if (k + 2 === HOOD_END.length) { n[0] = s; n[1] = 0; n[2] = 0; }
          facing(m, "cover", a, b, c, d, n);
          facing(m, "cover", at(i, k, T), at(i, k + 1, T), at(i + 1, k + 1, T), at(i + 1, k, T), [-n[0], -n[1], -n[2]]);
        }
        for (const [i, n] of [[0, [0, 0.3, -1]], [last, [0, -1, -0.3]]] as Array<[number, Vec3]>) facing(m, "cover", at(i, k, 0), at(i, k + 1, 0), at(i, k + 1, T), at(i, k, T), n);
      }
    }
  });
  m.scope("rim", () => {
    // the dark tube along the seat's edge, its ends rising to the pivots
    const path: Vec3[] = [];
    for (let k = -1; k < HOOD_END.length; k++) {
      const p = hoodPoint(hw, last, k, 0);
      path.push([p[0] + (k + 1 === HOOD_END.length ? 0.006 : 0), p[1] - 0.016, p[2]]);
    }
    for (const s of [-1, 1]) tube(m, "trim", path, 0.026, 8, s, true);
  });
  m.scope("ribs", () => {
    const xs = hw > 1.8 ? [-0.72, -0.24, 0.24, 0.72] : hw > 1.2 ? [-0.62, 0, 0.62] : [-0.42, 0.42];
    for (const f of xs) {
      const x = f * (hw - 0.05);
      // proud of the shell from the rim to the riders' chests, thinning to a point
      for (let i = last; i > last - 4; i--) {
        const foot = hoodPoint(hw, i, -1, 0);
        const a: Vec3 = [foot[0], foot[1] - (i === last ? 0.012 : 0), foot[2]]; // the lowest piece stands in the rim
        const b = hoodPoint(hw, i - 1, -1, 0);
        const h = (j: number): number => 0.05 - 0.009 * j;
        const o = (p: Vec3, r: number): Vec3 => {
          const u = unit([0, p[1] - CHAIR.pivotY, p[2] - CHAIR.pivotZ]);
          return [x - 0.02, p[1] + u[1] * r, p[2] + u[2] * r];
        };
        m.slab("trim", [o(a, -0.004), o(b, -0.004), o(b, h(last - i + 1)), o(a, h(last - i))], [0.04, 0, 0]);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// the carrier, the hanger and the grip

/** Half the carrier's length for a chair `hw` wide each side of its middle. */
const carrierHalf = (hw: number): number => 0.63 * (hw + 0.17);
/** The carrier's lower edge, its depth in the middle and at its ends. */
const CARRIER = { y: 2.11, mid: 0.27, end: 0.155, z: 0.075, t: 0.022 };

function carrier(m: MeshBuilder, hw: number): void {
  const L = carrierHalf(hw);
  const { y, mid, end, z, t } = CARRIER;
  const flat = 0.16; // the top is level over the bolt
  const top = (x: number): number => y + mid - (mid - end) * Math.max(0, (Math.abs(x) - flat) / (L - flat)) ** 1.25;
  // the holes: an oval beside the bolt, smaller ones toward the end
  const holes: Array<[x: number, rx: number, ry: number]> = L > 1.2
    ? [[0.42, 0.1, 0.062], [0.72, 0.085, 0.05], [1.0, 0.055, 0.036]] : L > 0.9
      ? [[0.42, 0.09, 0.058], [0.72, 0.055, 0.036]] : [[0.4, 0.075, 0.05]];
  const xs = [0, flat];
  for (const [x, rx] of holes) xs.push(x - rx - 0.05, x + rx + 0.05);
  xs.push(L);
  m.scope("plates", () => {
    for (const f of [-1, 1]) {
      const at = (x: number, h: number, inner: boolean): Vec3 => [x, h, f * (inner ? z - t : z)];
      for (const s of [-1, 1]) {
        for (let i = 0; i + 1 < xs.length; i++) {
          const [a, b] = [xs[i]!, xs[i + 1]!];
          const hole = holes.find(([x]) => x > a && x < b);
          for (const inner of [false, true]) {
            const n: Vec3 = [0, 0, inner ? -f : f];
            if (!hole) { facing(m, "steel", at(s * a, y, inner), at(s * b, y, inner), at(s * b, top(b), inner), at(s * a, top(a), inner), n); continue; }
            const [hx, rx, ry] = hole;
            const hy = y + (top(hx) - y) * 0.46;
            const corners: P2[] = [[b, hy], [b, top(b)], [hx, (top(a) * (b - hx) + top(b) * (hx - a)) / (b - a)], [a, top(a)], [a, hy], [a, y], [hx, y], [b, y]];
            const box = corners.flatMap((p, k): P2[] => [p, [(p[0] + corners[(k + 1) % 8]![0]) / 2, (p[1] + corners[(k + 1) % 8]![1]) / 2]]);
            const rim = box.map((_, k): P2 => [hx + rx * Math.cos((k / 16) * TAU), hy + ry * Math.sin((k / 16) * TAU)]);
            for (let k = 0; k < 16; k++) {
              const j = (k + 1) % 16;
              facing(m, "steel", at(s * box[k]![0], box[k]![1], inner), at(s * box[j]![0], box[j]![1], inner), at(s * rim[j]![0], rim[j]![1], inner), at(s * rim[k]![0], rim[k]![1], inner), n);
              if (inner) {
                const w = ((k + 0.5) / 16) * TAU;
                facing(m, "zinc", at(s * rim[k]![0], rim[k]![1], false), at(s * rim[j]![0], rim[j]![1], false), at(s * rim[j]![0], rim[j]![1], true), at(s * rim[k]![0], rim[k]![1], true), [-s * Math.cos(w), -Math.sin(w), 0]);
              }
            }
          }
          facing(m, "steel", at(s * a, top(a), false), at(s * b, top(b), false), at(s * b, top(b), true), at(s * a, top(a), true), [0, 1, 0]);
          facing(m, "steel", at(s * a, y, false), at(s * b, y, false), at(s * b, y, true), at(s * a, y, true), [0, -1, 0]);
        }
        facing(m, "steel", at(s * L, y, false), at(s * L, top(L), false), at(s * L, top(L), true), at(s * L, y, true), [s, 0, 0]);
      }
    }
    // the web between them along the bottom
    block(m, "zinc", -L + 0.02, L - 0.02, y + 0.004, y + 0.02, -z + t - 0.002, z - t + 0.002);
  });
  m.scope("bolts", () => {
    const by = y + mid * 0.62;
    disc(m, "zinc", "z", 0, by, 0.062, -z - 0.012, z + 0.012, 12);
    disc(m, "frame", "z", 0, by, 0.036, -z - 0.03, z + 0.03, 8);
    for (const x of [-L + 0.18, L - 0.18]) for (const h of [0.035, 0.1]) disc(m, "zinc", "z", x, y + h, 0.013, -z - 0.01, z + 0.01, 6);
  });
  m.scope("clamps", () => {
    // at each end a pale plate folded over the carrier holds the bail on a rubber block
    for (const s of [-1, 1]) {
      const x = s * (L - 0.045);
      for (const f of [-1, 1]) block(m, "alu", x - 0.055, x + 0.055, CHAIR.bailY - 0.055, top(L - 0.045) + 0.035, f * 0.1 - 0.012, f * 0.1 + 0.012);
      block(m, "alu", x - 0.053, x + 0.053, top(L - 0.045) + 0.008, top(L - 0.045) + 0.03, -0.095, 0.095);
      block(m, "damper", x - 0.05, x + 0.05, CHAIR.bailY - 0.085, CHAIR.bailY - 0.02, -0.095, 0.095);
      // the bracket the bail is bolted to, inboard
      block(m, "zinc", x - s * 0.2 - 0.09, x - s * 0.2 + 0.09, CHAIR.bailY - 0.01, y + 0.002, -0.055, 0.055);
    }
  });
  m.scope("number", () => {
    const px = -0.23, h = 0.075, w = wordWidth("77", h);
    const py = y + 0.075;
    for (const f of [-1, 1]) {
      block(m, "white", px - 0.055, px + 0.055, py - 0.025, py + h + 0.025, Math.min(f * (z - 0.002), f * (z + 0.007)), Math.max(f * (z - 0.002), f * (z + 0.007)));
      const t = letters("77", f > 0 ? px - w / 2 : px + w / 2, py, h, f < 0);
      m.facets("figure", t.map(([u, v]): Vec3 => [u, v, f * (z + 0.011)]), [0, 0, f]);
    }
  });
}

/** The hanger's middle line across the rope: (x, y), from the grip out to the riders' left and in to the bolt. */
const HANGER: readonly P2[] = [
  [0.4, 3.62], [0.435, 3.4], [0.485, 3.14], [0.535, 2.88], [0.548, 2.76], [0.535, 2.65], [0.49, 2.55], [0.42, 2.465], [0.33, 2.4], [0.22, 2.345], [0.11, 2.305], [0, 2.275],
];

function hanger(m: MeshBuilder): void {
  m.scope("arm", () => {
    // a box section bent flat, 0.13 across and 0.09 along the rope; its foot lies between the carrier's plates
    const half = (i: number): number => (i < 8 ? 0.066 : 0.066 - (i - 7) * 0.007);
    const edge = (i: number, o: number): P2 => {
      const [a, b] = [HANGER[Math.max(0, i - 1)]!, HANGER[Math.min(HANGER.length - 1, i + 1)]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [HANGER[i]![0] + ((b[1] - a[1]) / l) * o * half(i), HANGER[i]![1] - ((b[0] - a[0]) / l) * o * half(i)];
    };
    const T = 0.046;
    const at = (i: number, o: number, f: number): Vec3 => { const [x, y] = edge(i, o); return [x, y, f * T]; };
    for (let i = 0; i + 1 < HANGER.length; i++) {
      for (const f of [-1, 1]) facing(m, "zinc", at(i, -1, f), at(i, 1, f), at(i + 1, 1, f), at(i + 1, -1, f), [0, 0, f]);
      for (const o of [-1, 1]) {
        const [a, b] = [at(i, o, 1), at(i, -o, 1)];
        facing(m, "zinc", at(i, o, -1), at(i, o, 1), at(i + 1, o, 1), at(i + 1, o, -1), minus(a, b));
      }
    }
    const e = HANGER.length - 1;
    facing(m, "zinc", at(0, -1, -1), at(0, 1, -1), at(0, 1, 1), at(0, -1, 1), [0, 1, 0]);
    facing(m, "zinc", at(e, -1, -1), at(e, 1, -1), at(e, 1, 1), at(e, -1, 1), [-1, 0, 0]);
    // the screws of its two halves
    for (const [x, y] of [[0.44, 3.33], [0.463, 3.21], [0.505, 3.03], [0.53, 2.62], [0.47, 2.53]] as P2[]) disc(m, "alu", "z", x, y, 0.014, -T - 0.008, T + 0.008, 6);
  });
  m.scope("lever", () => {
    // the lever a station's rail works, and the rod down to the bar and the bubble
    block(m, "gear", 0.41, 0.6, 2.93, 3.0, -0.066, -0.03);
    m.rod("gear", [0.42, 2.965, -0.055], [0.25, 2.99, -0.055], 0.014, 6);
    disc(m, "roller", "z", 0.25, 2.99, 0.032, -0.08, -0.03, 8);
    m.slab("gear", [[0.585, 2.93, -0.06], [0.66, 3.05, -0.06], [0.69, 3.04, -0.06], [0.62, 2.93, -0.06]], [0, 0, 0.03]);
    m.rod("trim", [0.4, 2.95, -0.095], [0.36, 2.07, -0.095], 0.008, 5);
    m.rod("trim", [0.44, 2.95, -0.095], [0.38, 2.95, -0.095], 0.012, 5);
    m.rod("trim", [0.42, 2.95, -0.1], [0.42, 2.95, -0.045], 0.014, 6);
  });
}

/** The detachable grip, in the model's frame: the rope along x at z 0, the hanger's head at z 0.4. */
function grip(m: MeshBuilder): void {
  const r = CHAIR.rope;
  m.scope("jaws", () => {
    for (const s of [-1, 1]) disc(m, "steel", "x", 0, r, 0.062, s > 0 ? 0.07 : -0.3, s > 0 ? 0.3 : -0.07, 10);
    // the moving jaw closes on the rope from the outside, under and over it
    m.sweep("alu", "x", [[-0.085, r - 0.05], [0.09, r - 0.09], [0.09, r + 0.09], [-0.085, r + 0.05]], -0.068, [[-0.085, r - 0.05], [0.09, r - 0.09], [0.09, r + 0.09], [-0.085, r + 0.05]], 0.068);
  });
  m.scope("body", () => {
    const s0: Array<[number, number]> = [[0.05, r - 0.1], [0.24, r - 0.12], [0.335, r - 0.09], [0.335, r + 0.075], [0.2, r + 0.1], [0.05, r + 0.075]];
    m.sweep("steel", "x", s0, -0.11, s0, 0.11);
    // the two lugs that close round the jaws' shafts
    for (const s of [-1, 1]) block(m, "zinc", Math.min(s * 0.13, s * 0.23), Math.max(s * 0.13, s * 0.23), r - 0.075, r + 0.07, 0.045, 0.2);
    block(m, "steel", -0.24, 0.24, r - 0.045, r + 0.03, 0.1, 0.17);
    // the fork over the hanger's head
    for (const s of [-1, 1]) block(m, "steel", Math.min(s * 0.05, s * 0.085), Math.max(s * 0.05, s * 0.085), r - 0.1, r + 0.07, 0.33, 0.48);
    disc(m, "spring", "x", 0.41, r - 0.02, 0.035, -0.1, 0.1, 8);
  });
  m.scope("springs", () => {
    // the pair of closing springs stands beside the hanger's head
    for (const s of [-1, 1]) {
      const x = s * 0.155, z = 0.33;
      disc4(m, "gear", x, z, 0.06, r - 0.14, r - 0.115);
      disc4(m, "gear", x, z, 0.036, r - 0.115, r + 0.15);
      for (let k = 0; k < 6; k++) disc4(m, "spring", x, z, 0.056, r - 0.108 + k * 0.042, r - 0.084 + k * 0.042);
      disc4(m, "gear", x, z, 0.06, r + 0.145, r + 0.17);
      block(m, "zinc", x - 0.035, x + 0.035, r - 0.165, r - 0.138, 0.19, 0.36);
      block(m, "zinc", x - 0.035, x + 0.035, r - 0.165, r - 0.07, 0.165, 0.2);
    }
  });
  m.scope("rollers", () => {
    // two running rollers over the rope's line, two beside it, and the guide roller out beyond the hanger
    for (const x of [-0.29, 0.29]) {
      disc(m, "roller", "z", x, r + 0.13, 0.07, 0.1, 0.155, 12);
      disc(m, "zinc", "z", x, r + 0.13, 0.026, 0.09, 0.165, 6);
      m.slab("zinc", [[x - 0.03, r + 0.15, 0.17], [x + 0.03, r + 0.15, 0.17], [x + (x < 0 ? 0.1 : 0.0), r - 0.03, 0.17], [x - (x < 0 ? 0.0 : 0.1), r - 0.03, 0.17]], [0, 0, 0.025]);
    }
    m.rod("gear", [0, r + 0.0, 0.46], [0, r + 0.0, 0.7], 0.026, 8);
    disc(m, "roller", "z", 0, r, 0.062, 0.69, 0.745, 12);
    disc(m, "zinc", "z", 0, r, 0.022, 0.68, 0.757, 6);
  });
}

/** An upright eight-sided disc about (x, z). */
function disc4(m: MeshBuilder, mat: string, x: number, z: number, r: number, y0: number, y1: number): void {
  m.prism(mat, Array.from({ length: 8 }, (_, i): [number, number] => [x + r * Math.cos((i / 8) * TAU), z - r * Math.sin((i / 8) * TAU)]), y0, y1);
  m.cap(mat, Array.from({ length: 8 }, (_, i): [number, number] => [x + r * Math.cos((i / 8) * TAU), z - r * Math.sin((i / 8) * TAU)]), y0, false);
}

export function chairliftChair(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CHAIRLIFT_PARAMS, params);
  const seats = Number(p.seats);
  const hw = (seats * CHAIR.pitch) / 2;
  const m = new MeshBuilder(palette(p.color!));
  m.scope("body", () => m.moved(CHAIR_TURN, () => {
    m.scope("seat", () => bench(m, seats));
    m.scope("side frames", () => sides(m, hw));
    m.scope("safety bar", () => safetyBar(m, seats, hw));
    if (p.cover === "bubble") m.scope("bubble", () => hood(m, hw));
  }));
  m.scope("hanger", () => {
    m.moved(CHAIR_TURN, () => {
      m.scope("carrier", () => carrier(m, hw));
      hanger(m);
    });
    m.scope("grip", () => grip(m));
  });
  return m;
}

/** The distant chair: the bench, the bail, the deep carrier, the bent hanger and the bubble. */
export function chairliftChairLod(params?: ParamValues): MeshBuilder {
  const p = resolveParams(CHAIRLIFT_PARAMS, params);
  const hw = (Number(p.seats) * CHAIR.pitch) / 2;
  const colours = CHAIR_COLOURS[p.color!]!;
  const bubble = p.cover === "bubble";
  const L = carrierHalf(hw);
  const y = CHAIR.bailY;
  return cabinLod({
    palette: {
      ...PALETTE,
      cover: { color: colours.cover, metallic: 0.1, roughness: 0.3 },
      seat: { color: colours.seat, metallic: 0.02, roughness: 0.75 },
    },
    parts: [
      { draw: (m) => m.moved(CHAIR_TURN, () => {
        // the bench: under the bubble only its base shows
        lodBlock(m, -hw - 0.05, hw + 0.05, 0.45, CHAIR.seat, -0.2, 0.42, bubble ? { side: "alu", top: false } : { side: "seat", bottom: "alu" });
        const back = (s: number, d: number, x: number): Vec3 => backAt(x, s, d);
        for (const [mat, d, n] of [["frame", -0.03, -1], ["seat", 0.05, 1]] as Array<[string, number, number]>) {
          if (bubble && n > 0) continue;
          lodPolygon(m, mat, [back(-0.02, d, -hw), back(-0.02, d, hw), back(0.62, d, hw), back(0.62, d, -hw)], [0, 0, n]);
        }
        // the bail with its corners cut, the carrier over it
        for (const s of [-1, 1]) {
          lodBar(m, "frame", [s * (hw + 0.17), 1.0, -0.29], [s * (hw + 0.02), 1.85, -0.05], 0.045, 3);
          lodBar(m, "frame", [s * (hw + 0.14), 0.5, -0.05], [s * (hw + 0.17), 1.03, -0.3], 0.045, 3);
          lodBar(m, "frame", [s * (hw + 0.03), 1.8, -0.05], [s * L, y, 0], 0.045, 3);
        }
        const c = CARRIER;
        for (const f of [-1, 1]) lodPolygon(m, "steel", [[-L, y - 0.05, f * c.z], [L, y - 0.05, f * c.z], [L, c.y + c.end, f * c.z], [0, c.y + c.mid, f * c.z], [-L, c.y + c.end, f * c.z]], [0, 0, f]);
        // the hanger: down on the riders' left and in to the carrier
        lodBar(m, "zinc", [0.42, 3.5, 0], [0.55, 2.7, 0], 0.08, 3);
        lodBar(m, "zinc", [0.55, 2.76, 0], [0.12, 2.3, 0], 0.08, 3);
      }) },
      { draw: (m) => lodBlock(m, -0.33, 0.33, CHAIR.rope - 0.12, CHAIR.rope + 0.2, -0.08, 0.47, { side: "zinc", bottom: "zinc" }) },
      // the footrests, down to the ground line
      { draw: (m) => m.moved(CHAIR_TURN, () => {
        for (const f of [-0.5, 0.5]) for (const n of [-1, 1]) lodPolygon(m, "frame", [[f * hw - 0.03, 0.5, 0.5], [f * hw + 0.03, 0.5, 0.5], [f * hw + 0.1, 0, 0.45], [f * hw - 0.1, 0, 0.45]], [0, 0, n]);
      }) },
      { optional: 1, draw: (m) => m.moved(CHAIR_TURN, () => {
        if (!bubble) lodBar(m, "frame", [-hw, 0.87, 0.46], [hw, 0.87, 0.46], 0.035, 3);
      }) },
      ...(bubble ? [{ draw: (m: MeshBuilder) => m.moved(CHAIR_TURN, () => {
        const pts = [0, 3, 6, 9, 11].map((i) => HOOD[i]!);
        const x = (q: P2): number => hw + hoodOut(q[1]) - 0.03;
        for (let i = 0; i + 1 < pts.length; i++) {
          const [a, b] = [pts[i]!, pts[i + 1]!];
          lodPolygon(m, "cover", [[-x(a), a[1], a[0]], [x(a), a[1], a[0]], [x(b), b[1], b[0]], [-x(b), b[1], b[0]]], [0, (a[1] + b[1]) / 2 - CHAIR.pivotY, (a[0] + b[0]) / 2 - CHAIR.pivotZ]);
        }
        for (const s of [-1, 1]) lodPolygon(m, "cover", [[s * (hw + 0.08), CHAIR.pivotY, CHAIR.pivotZ], ...pts.map((q): Vec3 => [s * x(q), q[1], q[0]])], [s, 0, 0]);
      }) }] : []),
    ],
  });
}
