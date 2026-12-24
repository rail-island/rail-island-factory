// The Ford Transit Mk1 panel van's own shell (docs/models/world-trucks.md), drawn for the
// world truck kit in place of its generic `vanCab` (CabSpec.transitShell): the short-nosed
// petrol van of 1965 on single rear wheels, as the white GYH 194C in assets/ford-transit-mk1/
// - its sliding cab doors standing proud of the sides under their rail, the blank pressed
// sides, the bonnet lying between the wing tops, the lamps deep in rounded pods, the five
// rows of slots under the FORD panel, the fluted cheeks. The rear is the 1966 camper's. The
// surfaces are in fordTransitMk1Skin.ts; the diesel's longer nose and the long van's twin
// rear wheels are other vans and not mixed in.
//
// `u` is metres back from the bonnet's edge, 0.06 m behind the bumper's face (`ox`).

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { edgeU, ROOF_V, SIDE_U, transitSkins, type TransitSkins } from "./fordTransitMk1Skin.ts";
import { rollWheels } from "./rolling.ts";
import { axleY, fender, ord, TYRE_SIDES, type CabPlace, type CabResult, type CabSpec, type Kit, type WheelPlace } from "./truckKit.ts";
import { bothSides, decal, HOLE, layOn, paintedSkin, raisedPanel, type Field, type Pt, type Skin } from "./truckSkin.ts";

/** The bumper's face ahead of u = 0. */
const NOSE = 0.06;
const SILL = 0.345;
/** The wheel arches: the opening about the hub, and the pressed lip round it. */
const ARCH = 0.4;
/** The deck over the wheel wells. */
const DECK = 0.76;

const mirror = (pts: readonly Pt[], s: number): Pt[] => pts.map(([t, y]): Pt => [s * t, y]);
/** A convex outline with its corners cut round by `r`, three points a corner. */
function rounded(pts: readonly Pt[], r: number): Pt[] {
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length]!;
    const b = pts[(i + 1) % pts.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const [ka, kb] = [Math.min(r / la, 0.48), Math.min(r / lb, 0.48)];
    const q: Pt = [p[0] + (a[0] - p[0]) * ka, p[1] + (a[1] - p[1]) * ka];
    const s: Pt = [p[0] + (b[0] - p[0]) * kb, p[1] + (b[1] - p[1]) * kb];
    out.push(q, [(q[0] + s[0] + 1.6 * p[0]) / 3.6, (q[1] + s[1] + 1.6 * p[1]) / 3.6], s);
  });
  return out;
}
const rect = (a0: number, a1: number, b0: number, b1: number): Pt[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
/** A line `w` wide through the points of a skin, laid on it. */
function line(k: Kit, mat: string, s: Skin, pts: readonly Pt[], w = 0.01, by = 0.004): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [n0, n1] = [(-(b[1] - a[1]) / len) * (w / 2), ((b[0] - a[0]) / len) * (w / 2)];
    decal(k, mat, s, [[a[0] + n0, a[1] + n1], [b[0] + n0, b[1] + n1], [b[0] - n0, b[1] - n1], [a[0] - n0, a[1] - n1]], by);
  }
}

/** A tube through sections of as many points each, every quad turned away from the section's middle; `closed` joins the last point to the first. */
function through(k: Kit, mat: string, sections: ReadonlyArray<readonly Vec3[]>, closed = true): void {
  for (let i = 0; i + 1 < sections.length; i++) {
    const [a, b] = [sections[i]!, sections[i + 1]!];
    const all = [...a, ...b];
    const c: Vec3 = [0, 1, 2].map((n) => all.reduce((s, p) => s + p[n]!, 0) / all.length) as Vec3;
    for (let j = 0; j < (closed ? a.length : a.length - 1); j++) {
      const n = (j + 1) % a.length;
      const [p, q, r, s] = [a[j]!, a[n]!, b[n]!, b[j]!];
      const out: Vec3 = [(p[0] + q[0] + r[0] + s[0]) / 4 - c[0], (p[1] + q[1] + r[1] + s[1]) / 4 - c[1], (p[2] + q[2] + r[2] + s[2]) / 4 - c[2]];
      k.m.facets(mat, [p, q, r, p, r, s], out);
    }
  }
}
/** A flat convex face through the points, looking along `out`. */
function plane(k: Kit, mat: string, pts: readonly Vec3[], out: Vec3): void {
  const t: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
  k.m.facets(mat, t, out);
}

// ---------------------------------------------------------------------------
// letters

/** Strokes in a box 1 wide (to the viewer's right) and 1 tall. */
const FORD: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [rect(0, 0.24, 0, 1), rect(0.24, 1, 0.76, 1), rect(0.24, 0.86, 0.36, 0.58)],
  [rect(0, 0.2, 0.14, 0.86), rect(0.8, 1, 0.14, 0.86), [[0, 0.14], [0.14, 0], [0.86, 0], [1, 0.14], [0.8, 0.24], [0.2, 0.24]], [[0, 0.86], [0.2, 0.76], [0.8, 0.76], [1, 0.86], [0.86, 1], [0.14, 1]]],
  [rect(0, 0.22, 0, 1), [[0.22, 0.76], [0.8, 0.76], [1, 0.86], [0.88, 1], [0.22, 1]], rect(0.8, 1, 0.44, 0.86), [[0.22, 0.28], [0.88, 0.28], [1, 0.44], [0.8, 0.5], [0.22, 0.5]], [[0.7, 0], [1, 0], [0.8, 0.28], [0.52, 0.28]]],
  [rect(0, 0.22, 0, 1), [[0.22, 0], [0.86, 0], [1, 0.16], [0.8, 0.24], [0.22, 0.24]], rect(0.8, 1, 0.16, 0.84), [[0.22, 0.76], [0.8, 0.76], [1, 0.84], [0.86, 1], [0.22, 1]]],
];

/** The registration's characters in the same box, as lines a stroke wide. */
const PLATE: Record<string, ReadonlyArray<ReadonlyArray<Pt>>> = {
  G: [[[0.95, 0.8], [0.75, 1], [0.25, 1], [0.05, 0.8], [0.05, 0.2], [0.25, 0], [0.75, 0], [0.95, 0.2], [0.95, 0.48], [0.55, 0.48]]],
  Y: [[[0, 1], [0.5, 0.45], [1, 1]], [[0.5, 0.45], [0.5, 0]]],
  H: [[[0.05, 0], [0.05, 1]], [[0.95, 0], [0.95, 1]], [[0.05, 0.5], [0.95, 0.5]]],
  "1": [[[0.5, 0], [0.5, 1]]],
  "9": [[[0.1, 0], [0.7, 0], [0.95, 0.25], [0.95, 0.8], [0.75, 1], [0.25, 1], [0.05, 0.8], [0.05, 0.6], [0.25, 0.42], [0.95, 0.42]]],
  "4": [[[0.75, 0], [0.75, 1], [0, 0.28], [1, 0.28]]],
  C: [[[0.95, 0.8], [0.75, 1], [0.25, 1], [0.05, 0.8], [0.05, 0.2], [0.25, 0], [0.75, 0], [0.95, 0.2]]],
};

/** The rear badge's letters, as few strokes as they read by. */
const BADGE: Record<string, ReadonlyArray<ReadonlyArray<Pt>>> = {
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  R: [[[0, 0], [0, 1], [1, 1], [1, 0.45], [0, 0.45]], [[0.4, 0.45], [1, 0]]],
  A: [[[0, 0], [0, 1], [1, 1], [1, 0]], [[0, 0.45], [1, 0.45]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  S: [[[1, 1], [0, 1], [0, 0.5], [1, 0.5], [1, 0], [0, 0]]],
  I: [[[0.5, 0], [0.5, 1]]],
};

/** A black plate with its silver number, facing along `e` (1 ahead, -1 back). */
function plate(k: Kit, e: number, x: number, y0: number, y1: number): void {
  k.endPanel("grille", e, x, -0.262, 0.262, y0, y1, 0.012, 0.03);
  const f = x + e * 0.018;
  const [h, w, b] = [0.066, 0.045, 0.011];
  const base = (y0 + y1 - h) / 2;
  let a = -0.215;
  for (const c of "GYH 194C") {
    if (c === " ") { a += 0.035; continue; }
    const narrow = c === "1" ? 0.45 : 1;
    for (const run of PLATE[c]!) for (let i = 0; i + 1 < run.length; i++) {
      const [p, q] = [run[i]!, run[i + 1]!];
      const [ax, ay, bx, by] = [a + (narrow < 1 ? 0.5 * narrow : p[0]) * w, base + p[1] * h, a + (narrow < 1 ? 0.5 * narrow : q[0]) * w, base + q[1] * h];
      const l = Math.hypot(bx - ax, by - ay);
      const [n0, n1] = [(-(by - ay) / l) * (b / 2), ((bx - ax) / l) * (b / 2)];
      // one reads towards -z from ahead, towards +z from behind
      plane(k, "alloy", ([[ax + n0, ay + n1], [bx + n0, by + n1], [bx - n0, by - n1], [ax - n0, ay - n1]] as Pt[]).map(([s, y]): Vec3 => [f, y, -e * s]), [e, 0, 0]);
    }
    a += w * narrow + 0.014;
  }
}

// ---------------------------------------------------------------------------
// the nose

/** A head lamp's pod: a rounded square hood out of the wing, the silver bowl in it, the round lamp. */
function pod(k: Kit, X: (u: number) => number, d: number): void {
  const n = 20;
  const ring = (uc: number, yc: number, zc: number, a: number, b: number, lean: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
    const w = ((i + 0.5) * 2 * Math.PI) / n;
    const [c, s] = [Math.cos(w), Math.sin(w)];
    // a superellipse, rounder than a box and squarer than a circle
    const q = (Math.abs(c) ** 2.9 + Math.abs(s) ** 2.9) ** (-1 / 2.9);
    const [dz, dy] = [a * c * q, b * s * q];
    return [X(uc - lean * dy + 0.01 * Math.abs(dz / a)), yc + dy, d * (zc + dz)];
  });
  const round = (u: number, r: number): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => {
    const w = ((i + 0.5) * 2 * Math.PI) / n;
    return [X(u), 0.988 + r * Math.sin(w), d * (0.822 + r * Math.cos(w))];
  });
  const lip = ring(0.052, 1.002, 0.825, 0.128, 0.139, 0.17);
  const inner = ring(0.056, 1.002, 0.825, 0.114, 0.125, 0.17);
  const full = ring(0.064, 1.003, 0.825, 0.138, 0.15, 0.17);
  through(k, "cab", [full, ring(0.2, 1.031, 0.823, 0.127, 0.153, 0.05), ring(0.36, 1.035, 0.82, 0.105, 0.13, 0)]);
  const face = (mat: string, a: readonly Vec3[], b: readonly Vec3[]): void => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      k.m.facets(mat, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], [1, 0, 0]);
    }
  };
  face("cab", full, lip);
  face("cab", lip, inner);
  face("alloy", inner, round(0.108, 0.1));
  face("trim", round(0.108, 0.1), round(0.1, 0.095));
  face("chrome", round(0.1, 0.095), round(0.096, 0.087));
  face("lampHead", round(0.096, 0.087), round(0.082, 0.055));
  plane(k, "lampHead", round(0.082, 0.055), [1, 0, 0]);
}

/** The FORD panel, the grille's slots, the indicators, the fluted cheeks, the bonnet's gaps. */
function nose(k: Kit, s: TransitSkins, X: (u: number) => number): void {
  const f = s.face;
  // the panel's shut line and the letters
  line(k, "seam", f, [[-0.69, 0.986], [0.69, 0.986]], 0.009);
  FORD.forEach((strokes, i) => {
    const t0 = 0.372 - i * 0.248 + 0.039;
    for (const st of strokes) raisedPanel(k, f, "chrome", st.map(([a, b]): Pt => [t0 - a * 0.078, 0.814 + b * 0.044]), 0.014, 0.018);
  });
  // fine bars in the panel
  for (const y of [0.812, 0.829, 0.846, 0.863]) line(k, "hub", f, [[-0.625, y], [0.625, y]], 0.0045, 0.003);
  // five rows of six round-ended slots
  for (let r = 0; r < 5; r++) for (const [a, b] of [[0.02, 0.212], [0.262, 0.452], [0.502, 0.692]] as const) for (const d of [-1, 1]) {
    const y = 0.7345 - r * 0.037;
    layOn(k, "grille", f, mirror([[a, y], [a + 0.006, y - 0.0105], [b - 0.006, y - 0.0105], [b, y], [b - 0.006, y + 0.0105], [a + 0.006, y + 0.0105]], d));
  }
  for (const d of [-1, 1]) {
    // the grille panel's edge beside the indicator
    line(k, "seam", f, mirror([[0.722, 0.53], [0.722, 0.86]], d), 0.008);
    pod(k, X, d);
    // the round lamp under the pod: clear over amber
    const [y, z] = [0.654, d * 0.82];
    k.cylX("chrome", X(0.17), X(0.104), y, z, 0.06, 16);
    const half = (from: number, u: number, r: number): Vec3[] => Array.from({ length: 8 }, (_, i): Vec3 => [X(u), y + 0.018 + r * Math.sin(from + (i * Math.PI) / 7), z + r * Math.cos(from + (i * Math.PI) / 7)]);
    plane(k, "lampAmber", half(Math.PI, 0.098, 0.055), [1, 0, 0]);
    plane(k, "alloy", half(0, 0.098, 0.036), [1, 0, 0]);
    // the flutes from the cheek's corner back to the arch
    for (let i = 0; i < 5; i++) {
      const top = 0.748 - i * 0.037;
      const end = 0.7 - Math.sqrt(0.487 ** 2 - (top - 0.325) ** 2) - 0.02;
      const at = (u: number, z: number, o0: number, o1: number, h: number): Vec3[] => ([[0.017, -0.004], [0.003, 0.011], [-0.017, -0.004]] as const).map(([dy, o]): Vec3 => [X(u - o0 * o * h), top + dy, d * (z + o1 * o * h)]);
      through(k, "body", [at(0.146, 0.917, 0.8, 0.6, 0.2), at(0.178, 0.94, 0.5, 0.85, 1), at(0.24, 0.948, 0, 1, 1), at(end - 0.02, 0.949, 0, 1, 1), at(end, 0.947, 0, 1, 0)], false);
    }
  }
  // under the wing's front edge, inside the pod's reach: closed down to the panel
  for (const d of [-1, 1]) {
    const [p, q] = [s.bonnet.at(d * 0.655, 0), s.bonnet.at(d * 0.71, 0)];
    plane(k, "cab", [[p[0], 0.96, p[2]], [q[0], 0.96, q[2]], q, p], [1, 0, 0]);
  }
  // the bonnet's sides and the three slots at its rear
  const b = s.bonnet;
  for (const d of [-1, 1]) {
    line(k, "seam", b, mirror([[0.615, 0], [0.615, 7.2]], d), 0.008);
    layOn(k, "trim", b, mirror([[0.355, 4.95], [0.385, 4.95], [0.385, 5.12], [0.355, 5.12]], d), 0.008);
  }
  for (const c of [-0.21, 0, 0.21]) layOn(k, "seam", b, [[c - 0.095, 6.35], [c + 0.095, 6.35], [c + 0.095, 6.52], [c - 0.095, 6.52]]);
}

/** A chrome bumper along [u, z] points, its rounded face looking away from `from`. */
function bumperBar(k: Kit, X: (u: number) => number, path: ReadonlyArray<readonly [number, number]>, y0: number, y1: number, from: readonly [number, number]): void {
  const h = y1 - y0;
  const sections = path.map(([u, z], i): Vec3[] => {
    const [a, b] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let [n0, n1] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    if (n0 * (u - from[0]) + n1 * (z - from[1]) < 0) [n0, n1] = [-n0, -n1];
    return ([[y0 + 0.004, 0.035], [y0, 0.012], [y0 + 0.22 * h, 0], [y0 + 0.72 * h, 0], [y1, 0.016], [y1 - 0.004, 0.04]] as const).map(([y, q]): Vec3 => [X(u - n0 * q), y, z - n1 * q]);
  });
  through(k, "chrome", sections);
  const [a, b] = [sections[0]!, sections[1]!];
  plane(k, "chrome", a, [a[0]![0] - b[0]![0], 0, a[0]![2] - b[0]![2]]);
  const [c, e] = [sections[sections.length - 1]!, sections[sections.length - 2]!];
  plane(k, "chrome", c, [c[0]![0] - e[0]![0], 0, c[0]![2] - e[0]![2]]);
}

// ---------------------------------------------------------------------------
// the sides

/** The sliding cab door's outline, [u, v]: its front edge leans back over the arch and along the windscreen's pillar. */
const DOOR: readonly Pt[] = [[1.18, 0.37], [1.074, 0.615], [1.02, 0.8], [1, 1.02], [1.003, 1.3], [1.022, 1.33], [1.272, 1.785], [1.3, 1.796], [1.88, 1.796], [1.88, 0.37]];
const DOOR_GLASS = rounded([[1.092, 1.362], [1.815, 1.362], [1.815, 1.748], [1.292, 1.748]], 0.055);
const DOOR_RUBBER = rounded([[1.055, 1.34], [1.838, 1.34], [1.838, 1.77], [1.28, 1.77]], 0.07);

function sideDetail(k: Kit, s: TransitSkins, X: (u: number) => number, d: number): void {
  const f = s.side(d);
  // the door in its shadow gap, the gap wider ahead of it
  line(k, "seam", f, mirror(DOOR.slice(0, 7).map(([u, v]): Pt => [u - 0.006, v]), d), 0.016, 0.003);
  raisedPanel(k, f, "cab", mirror(DOOR, d), 0.02, 0.03, [
    { mat: "trim", pts: mirror(DOOR_RUBBER, d) },
    { mat: "glass", pts: mirror(DOOR_GLASS, d) },
    { mat: "trim", pts: mirror(rect(1.445, 1.468, 1.35, 1.76), d) },
  ]);
  // the upright pull handle near the door's front edge
  const [a, b] = [f.at(d * 1.05, 1.18), f.at(d * 1.068, 1.045)];
  k.rod("chrome", [a[0], a[1], a[2] + d * 0.044], [b[0], b[1], b[2] + d * 0.044], 0.011, 6);
  for (const p of [a, b]) k.cylZ("chrome", p[0], p[1], ...ord(p[2] + d * 0.012, p[2] + d * 0.046), 0.018, 8);
  // the rail the door slides back on, over it and on along the side
  const rail = f.at(d * 2.3, 1.785)[2];
  k.blk("cab", X(2.7), X(1.3), 1.772, 1.806, ...ord(rail - d * 0.05, rail + d * 0.058));
  // the gutter: up the windscreen's pillar and along the roof's edge
  const lip = (u: number, v: number, o: number): Vec3 => { const q = f.at(d * u, v); return [q[0], q[1], q[2] + d * o]; };
  const gutter = [lip(0.99, 1.3, 0.004), lip(1.004, 1.33, 0.006), lip(1.245, 1.79, 0.006), lip(1.3, 1.825, 0.012), lip(1.9, 1.828, 0.014), lip(4.02, 1.846, 0.014)];
  for (let i = 0; i + 1 < gutter.length; i++) k.rod("cab", gutter[i]!, gutter[i + 1]!, 0.013, 5);
  // the load space's louvres by the roof, the repeater on the wing
  for (let i = 0; i < 3; i++) layOn(k, "seam", f, mirror(rect(3.55, 3.67, 1.622 + i * 0.026, 1.633 + i * 0.026), d));
  const w = f.at(d * 0.84, 0.808);
  k.cylZ("chrome", w[0], w[1], ...ord(w[2] - d * 0.01, w[2] + d * 0.014), 0.014, 6);
  // the wing mirror on its stalk
  const foot: Vec3 = [X(0.19), 1.175, d * 0.838];
  k.rod("chrome", foot, [X(0.182), 1.33, d * 0.945], 0.009, 5);
  k.cylY("chrome", foot[0], foot[2], 1.165, 1.188, 0.02, 8);
  const [m0, m1] = ord(d * 0.892, d * 1.008);
  k.blk("chrome", X(0.194), X(0.162), 1.304, 1.388, m0, m1);
  k.endPanel("glass", -1, X(0.194), m0 + 0.008, m1 - 0.008, 1.312, 1.38, 0.006, 0.012);
}

/** An arch: its pressed lip out of the side, its liner inside. */
function arch(k: Kit, x: number, ay: number, d: number): void {
  const n = 12;
  const lip = Array.from({ length: n + 1 }, (_, i): Vec3[] => {
    const a = (0.09 + ((Math.PI - 0.18) * i) / n);
    const p = (r: number, z: number): Vec3 => [x + r * Math.cos(a), ay + r * Math.sin(a), d * z];
    return [p(ARCH - 0.004, 0.925), p(ARCH - 0.004, 0.966), p(ARCH + 0.02, 0.972), p(ARCH + 0.055, 0.96), p(ARCH + 0.085, 0.938)];
  });
  through(k, "cab", lip, false);
  fender(k, "chassis", x, ay, ARCH + 0.004, ARCH + 0.03, 5, 175, ...ord(d * 0.6, d * 0.935));
}

// ---------------------------------------------------------------------------
// the rear

function tail(k: Kit, s: TransitSkins, X: (u: number) => number): void {
  const r = s.rear;
  // the twin doors: the gap between them, their edges, their windows in black rubber
  line(k, "seam", r, [[0, 0.44], [0, 1.815]], 0.008);
  line(k, "seam", r, [[-0.707, 1.815], [0.707, 1.815]], 0.008);
  for (const d of [-1, 1]) {
    line(k, "seam", r, [[d * 0.707, 0.44], [d * 0.707, 1.815]], 0.008);
    // the hinges on the outer edges
    for (const [y, z] of [[1.168, 0.675], [0.685, 0.675]] as const) k.blk("cab", X(s.rearU(y)) - 0.026, X(s.rearU(y)) + 0.04, y - 0.029, y + 0.029, ...ord(d * (z - 0.07), d * (z + 0.072)));
    // the tall lamp, widest in the middle: amber, a reflector's band, red, in a chrome rim
    const lamp = (e: number, u: number): Vec3[] => ([[0.768, 0.722], [0.838, 0.722], [0.848, 0.89], [0.84, 1.098], [0.766, 1.098], [0.74, 0.89]] as const).map(([z, y]): Vec3 => [X(u), y + e * Math.sign(0.9 - y), d * (z + e * Math.sign(0.8 - z))]);
    k.slab("chrome", lamp(0, 4.35), [0.09, 0, 0]);
    const lens = (mat: string, pts: readonly Pt[]): void => k.slab(mat, pts.map(([z, y]): Vec3 => [X(4.361), y, d * z]), [0.02, 0, 0]);
    lens("lampAmber", [[0.752, 0.955], [0.838, 0.955], [0.833, 1.09], [0.773, 1.09]]);
    lens("trim", [[0.749, 0.877], [0.84, 0.877], [0.838, 0.95], [0.751, 0.95]]);
    lens("lampTail", [[0.774, 0.73], [0.832, 0.73], [0.84, 0.872], [0.75, 0.872]]);
    k.endPanel("reflector", -1, X(4.322), ...ord(d * 0.745, d * 0.845), 0.553, 0.617, 0.012, 0.06);
    // the bumper's half, round the corner to the side
    bumperBar(k, X, [[4.37, d * 0.31], [4.37, d * 0.74], [4.352, d * 0.86], [4.315, d * 0.932], [4.23, d * 0.966], [4.12, d * 0.97]], 0.405, 0.525, [3.5, 0]);
    // the bumper's irons
    k.blk("chassis", X(4.35), X(4.2), 0.43, 0.49, ...ord(d * 0.42, d * 0.5));
  }
  // the handle across the gap, the plate between the bumper's halves, the tail pipe
  // TRANSIT on a fine bar, low on the right door
  const badge = (z: number, y: number): Pt => [-z, y];
  line(k, "chrome", r, [badge(0.03, 0.664), badge(0.44, 0.664)], 0.005);
  [..."TRANSIT"].forEach((c, i) => {
    for (const run of BADGE[c]!) line(k, "chrome", r, run.map(([a, b]) => badge(0.03 + i * 0.0645 + a * 0.024, 0.65 + b * 0.029)), 0.007, 0.006);
  });
  k.rod("chrome", [X(4.35), 1.156, 0.135], [X(4.347), 1.157, -0.02], 0.013, 6);
  k.cylX("chrome", X(4.347), X(4.28), 1.156, -0.04, 0.03, 10);
  plate(k, -1, X(4.335), 0.405, 0.503);
  const pipe: readonly Vec3[] = [[X(3.86), 0.33, 0.6], [X(4.27), 0.325, 0.66], [X(4.34), 0.318, 0.74], [X(4.352), 0.31, 0.83]];
  for (let i = 0; i < 3; i++) k.rod("steel", pipe[i]!, pipe[i + 1]!, 0.022, 7);
}

// ---------------------------------------------------------------------------
// the shell

/** The Transit Mk1's whole body from its bumper to its rear doors, for the kit's van cab slot. */
export function transitMk1Shell(k: Kit, c: CabSpec, p: CabPlace, rearAxle: number | null): CabResult {
  const X = (u: number): number => p.ox - NOSE - u;
  const s = transitSkins(X(0));
  const ay = axleY(p.r);
  const arches = [p.ox - NOSE - p.wheelX, ...(rearAxle !== null ? [p.ox - NOSE - rearAxle] : [])];

  // ---- the painted surfaces
  const white = rect(-0.96, 0.96, 0.545, 0.755);
  k.m.scope("nose", () => {
    paintedSkin(k, s.face, "cab", [
      { mat: "body", pts: white },
      // open behind the lamps' bowls
      ...bothSides(HOLE, [[0.75, 0.885], [0.88, 0.885], [0.925, 0.94], [0.925, 0.995], [0.7, 0.995], [0.7, 0.93]]),
      { mat: "grille", pts: rounded([[-0.668, 0.798], [0.668, 0.798], [0.61, 0.886], [-0.61, 0.886]], 0.03) },
    ]);
    paintedSkin(k, s.bonnet, "cab", []);
    nose(k, s, X);
  });
  k.m.scope("windscreen", () => {
    paintedSkin(k, s.screen, "cab", [
      { mat: "trim", pts: rounded([[-0.925, 1.33], [0.925, 1.33], [0.945, 1.84], [0.6, 1.862], [0, 1.872], [-0.6, 1.862], [-0.945, 1.84]], 0.05) },
      { mat: "glass", pts: rounded([[-0.885, 1.35], [0.885, 1.35], [0.9, 1.815], [0.6, 1.838], [0, 1.848], [-0.6, 1.838], [-0.9, 1.815]], 0.05) },
    ]);
    // the wipers, parked towards the van's left
    for (const [t0, t1] of [[-0.12, -0.62], [0.68, 0.02]] as const) {
      const [a, m, b] = [s.screen.at(t0, 1.31), s.screen.at(t0 + (t1 - t0) * 0.6, 1.372), s.screen.at(t1, 1.368)];
      k.rod("chrome", [a[0] + 0.03, a[1] + 0.012, a[2]], [m[0] + 0.036, m[1], m[2]], 0.008, 4);
      k.rod("steel", [m[0] + 0.036, m[1], m[2]], [b[0] + 0.018, b[1], b[2]], 0.008, 4);
      k.cylX("chrome", a[0] - 0.02, a[0] + 0.036, a[1] + 0.012, a[2], 0.017, 8);
    }
  });
  const hole = (u: number): Pt[] => {
    const a0 = Math.asin((SILL - ay) / ARCH);
    const pts = Array.from({ length: 13 }, (_, i): Pt => { const a = a0 + ((Math.PI - 2 * a0) * i) / 12; return [u - ARCH * Math.cos(a), ay + ARCH * Math.sin(a)]; });
    return [...pts, [u + ARCH * Math.cos(a0), SILL - 0.01], [u - ARCH * Math.cos(a0), SILL - 0.01]];
  };
  for (const d of [-1, 1]) {
    const f = s.side(d);
    const field = (mat: string, pts: readonly Pt[]): Field => ({ mat, pts: mirror(pts, d) });
    // above the waist the side starts at the windscreen's pillar
    const ahead = f.ys.slice(1).flatMap((v, i): Field[] => {
      const v0 = f.ys[i]!;
      return v0 < 1.3 - 1e-9 ? [] : [field(HOLE, [[0, v0], [edgeU(v0), v0], [edgeU(v), v], [0, v]])];
    });
    k.m.scope("side", () => {
      paintedSkin(k, f, "cab", [
        field("body", [[SIDE_U - 0.01, 0.545], [0.32, 0.545], [0.43, 0.755], [SIDE_U - 0.01, 0.755]]),
        ...arches.map((u) => field(HOLE, hole(u))),
        field(HOLE, rect(SIDE_U - 0.01, 0.345, SILL - 0.01, 0.42)),
        ...ahead,
      ]);
      sideDetail(k, s, X, d);
      for (const u of arches) arch(k, X(u), ay, d);
    });
  }
  // the filler's dark well on the left side only
  const well: Pt[] = Array.from({ length: 10 }, (_, i): Pt => [-(3 + 0.046 * Math.cos((i * Math.PI) / 5)), 0.79 + 0.058 * Math.sin((i * Math.PI) / 5)]);
  layOn(k, "grille", s.side(-1), well, 0.005);
  k.m.scope("rear", () => {
    const pane = (a: number, b: number, v0: number, v1: number, g: number): Pt[] => rounded(rect(a, b, v0, v1), g);
    paintedSkin(k, s.rear, "cab", [
      ...bothSides("trim", pane(0.066, 0.668, 1.336, 1.768, 0.062)),
      ...bothSides("glass", pane(0.09, 0.644, 1.36, 1.744, 0.048)),
    ]);
    tail(k, s, X);
  });
  const roof: Ring = s.roof;
  k.m.cap("cab", [...roof].reverse(), ROOF_V, true);

  // ---- the front bumper and its plate
  k.m.scope("bumper", () => {
    bumperBar(k, X, [[0.27, -0.978], [0.17, -0.982], [0.1, -0.955], [0.035, -0.88], [-0.015, -0.7], [-0.045, -0.38], [-0.058, 0], [-0.045, 0.38], [-0.015, 0.7], [0.035, 0.88], [0.1, 0.955], [0.17, 0.982], [0.27, 0.978]], 0.413, 0.527, [1.2, 0]);
    plate(k, 1, X(-0.05), 0.413, 0.515);
    // the two overriders
    for (const d of [-1, 1]) through(k, "chrome", ([[0.4, -0.03, 0.014], [0.425, -0.062, 0.022], [0.51, -0.074, 0.024], [0.575, -0.062, 0.02], [0.602, -0.02, 0.012]] as const).map(([y, u, w]): Vec3[] => ([[0.02, -w], [u + 0.012, -w], [u, -0.5 * w], [u, 0.5 * w], [u + 0.012, w], [0.02, w]] as const).map(([v, z]): Vec3 => [X(v), y, d * 0.59 + z])));
    for (const d of [-1, 1]) k.blk("chassis", X(0.2), X(-0.02), 0.44, 0.5, ...ord(d * 0.42, d * 0.5));
  });

  // ---- the floor and the wells: nothing to see through
  k.m.scope("floor", () => {
    const [u1, u2] = [arches[0]!, arches[arches.length - 1]!];
    k.blk("chassis", X(u1 - ARCH - 0.02), X(0.12), 0.425, 0.54, -0.72, 0.72);
    k.blk("chassis", X(u2 - ARCH - 0.02), X(u1 + ARCH + 0.02), 0.355, 0.42, -0.915, 0.915);
    k.blk("chassis", X(4.22), X(u2 + ARCH + 0.02), 0.36, 0.42, -0.69, 0.69);
    // the body's lower edge turned in to the floor, ahead, between and behind the wheels
    const under = (pts: readonly Vec3[]): void => plane(k, "chassis", [...pts, ...[...pts].reverse().map((q): Vec3 => [q[0], q[1], -q[2]])], [0, -1, 0]);
    under(s.face.ts.filter((t) => t >= 0).map((t) => s.face.at(t, 0.42)).concat([s.side(1).at(u1 - ARCH + 0.02, 0.42)]));
    under([s.side(1).at(u1 + ARCH, SILL), s.side(1).at(1.9, SILL), s.side(1).at(u2 - ARCH, SILL)]);
    under(s.side(1).ts.filter((t) => t > 3.9).reduce((l, t) => [...l, s.side(1).at(t, SILL)], [s.side(1).at(u2 + ARCH, SILL)]));
    k.blk("chassis", X(4.2), X(0.24), DECK - 0.02, DECK, -0.9, 0.9);
    // the engine and the rear seat of the frame between the wheels
    k.blk("chassis", X(u1 + ARCH + 0.02), X(u1 - ARCH - 0.02), 0.4, DECK - 0.02, -0.46, 0.46);
    k.blk("chassis", X(u2 + ARCH + 0.02), X(u2 - ARCH - 0.02), 0.4, DECK - 0.02, -0.64, 0.64);
  });

  // ---- the low detail: the lower body round the arches, the body to the waist, the bonnet, the glasshouse
  const [front, last] = [arches[0]!, arches[arches.length - 1]!];
  k.keep("cab", X(front - ARCH), X(0.02), 0.42, 0.72, -0.948, 0.948, 25);
  k.keep("cab", X(last - ARCH), X(front + ARCH), SILL, 0.72, -0.948, 0.948, 25);
  k.keep("cab", X(4.33), X(last + ARCH), SILL, 0.72, -0.948, 0.948, 25);
  k.keep("cab", X(4.32), X(0.06), 0.72, 1.17, -0.955, 0.955);
  k.keep("cab", X(4.21), X(0.94), 1.17, c.top, -0.815, 0.815);
  k.lastShell = k.boxes.length - 1;
  k.keep("body", X(0.08), X(0.012), 0.545, 0.755, -0.7, 0.7, 40);
  k.keep("chrome", X(0.1), X(-0.058), 0.41, 0.525, -0.97, 0.97, 30);
  k.keep("chrome", X(4.37), X(4.28), 0.41, 0.525, -0.95, 0.95, 28);
  k.pane("front", [X(0.9), X(1.18)], [1.35, 1.83], [-0.74, 0.74]);
  k.pane("side", [X(1.82), X(1.18)], [1.36, 1.75], [-0.815, 0.815], 20);
  return { back: X(4.35), top: c.top, hw: 0.957, front: p.ox, steps: X(4.36), roof: X(1.6), drewOwnBody: true };
}

// ---------------------------------------------------------------------------
// the wheels

const spinName = (steer: boolean, side: number): string => `wheel-${steer ? "front" : "rear-1"}-${side < 0 ? "left" : "right"}${steer ? "-spin" : ""}`;

/** The painted steel wheel in its tyre, rolling: a stepped rim with four slots round the domed cap in `cap`. */
export function transitWheel(cap: string): (k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace) => void {
  return (k, x, r, z0, z1, at) => {
    const ay = axleY(r);
    const f = at.side;
    const w = z1 - z0;
    const zi = f > 0 ? z0 : z1;
    const n = TYRE_SIDES;
    const on = (rr: number, i: number, d: number): Vec3 => {
      const a = ((i + 0.5) * 2 * Math.PI) / n;
      return [x + rr * Math.cos(a), ay + rr * Math.sin(a), zi + f * d];
    };
    // rings from (depth, radius) to the next, wound to look outwards from the wheel
    const turned = (mat: string, rows: ReadonlyArray<readonly [number, number]>): void => {
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) {
        const [[d0, r0], [d1, r1]] = [rows[j]!, rows[j + 1]!];
        const [a, b, c, e] = [on(r0, i, d0), on(r0, i + 1, d0), on(r1, i + 1, d1), on(r1, i, d1)];
        const q = f > 0 ? [a, b, c, e] : [b, a, e, c];
        if (r0 > 0) k.m.tri(mat, q[0]!, q[1]!, r1 > 0 ? q[2]! : on(0, 0, d1));
        if (r1 > 0) k.m.tri(mat, q[0]!, q[2]!, q[3]!);
      }
    };
    turned("rubber", [[0, 0], [0, 0.93 * r], [0.02, r], [w - 0.03, r], [w - 0.004, 0.93 * r], [w, 0.8 * r], [w - 0.008, 0.64 * r]]);
    k.m.spin(spinName(at.steer, at.side), [x, ay, (z0 + z1) / 2], () => {
      turned("rim", [[w - 0.02, 0.665 * r], [w + 0.003, 0.645 * r], [w - 0.012, 0.6 * r], [w - 0.03, 0.55 * r], [w - 0.022, 0.46 * r], [w - 0.018, 0.4 * r]]);
      turned(cap, [[w - 0.024, 0.45 * r], [w - 0.004, 0.44 * r], [w + 0.006, 0.36 * r], [w + 0.02, 0.17 * r], [w + 0.024, 0]]);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const q = (rr: number, da: number, d: number): Vec3 => [x + rr * r * Math.cos(a + da), ay + rr * r * Math.sin(a + da), zi + f * d];
        k.m.facets("seam", [q(0.485, -0.16, w - 0.016), q(0.485, 0.16, w - 0.016), q(0.535, 0.14, w - 0.02), q(0.485, -0.16, w - 0.016), q(0.535, 0.14, w - 0.02), q(0.535, -0.14, w - 0.02)], [0, 0, f]);
      }
    });
  };
}

/** Adds the rolling clip to a built Transit whose wheels transitWheel drew. */
export function rollTransit(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [spinName(true, -1), spinName(true, 1), spinName(false, -1), spinName(false, 1)], 2 * r);
  return m;
}
