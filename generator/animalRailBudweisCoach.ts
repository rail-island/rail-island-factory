// The coach "Hannibal" of the Budweis-Linz horse railway (animalRail.ts registers it;
// docs/models/animal-drawn-vehicles.md).
//
// Measured from assets/animal-rail-budweis-coach: the side drawing (500 px wide) at 0.0181 m/px, the scale
// that makes its wheels 0.86 m; shapes and details from the coach itself and the museum's model of it:
//   wheels 0.86 m, eight spokes, axles 1.49 m apart; the frame's two beams 0.69-0.85 m up, 3.2 m long, round ends;
//   body 2.33 m long; its belly one arc (a superellipse, exponent 2.5) from the waist, 1.88 m up, down to 0.94 m;
//   the waist moulding curls up 0.09 m at both ends; roof 3.10 m, railing and hood tops 3.30 m;
//   door 0.8 m wide, its window 0.54 x 0.87 m; "II" in the door's upper third;
//   hoods: a straight edge 0.15 m off the body's end, 0.5 m deep at the foot (2.08 m up), 1.14 m at the lip, the
//   front edge a hollow curve between them; the leather apron hangs from the hood's front edge 2.45 m up, its
//   tip 2.0 m up beyond the hood's lip; under it the curved shell for the feet, 1.43 m up;
//   C-springs 0.66 m high standing on the beams' ends, open toward the body, which hangs from their tips on straps.
//
// The drawing is 5.3 m long over the aprons. The model keeps its 4.44 m (the coupling points are fixed, and the
// next vehicle stands there), so the body is 5 % shorter and the hoods are 0.17 m shallower than drawn.
// Heights are the drawing's. The wheels stand on the game's one gauge (docs/models/loading-gauge.md), not 1106 mm.
//
// Axes as animalRail.ts: metres, +X forward, +Y up, +Z right, the treads on y 0. Both ends are alike: the end
// is drawn at +x and turned about the vertical axis.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type MaterialSpec, type Ring, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { TAU } from "./characterKit.ts";
import { LOD_GLASS, lodBlock, lodPolygon, lodWheel } from "./lodKit.ts";

export const COACH_PALETTE: Record<string, MaterialSpec> = {
  glass: { color: "#26323c", metallic: 0.2, roughness: 0.15, glass: true },
  wheel: { color: "#2b2c2e", metallic: 0.2, roughness: 0.6 },
  hub: { color: "#232426", metallic: 0.2, roughness: 0.6 },
  iron: { color: "#2a2b2d", roughness: 0.7 },
  spring: { color: "#393c40", metallic: 0.2, roughness: 0.6 },
  springDark: { color: "#26282b", metallic: 0.2, roughness: 0.65 },
  strap: { color: "#2d2621", roughness: 0.7 },
  brass: { color: "#d9b13a", metallic: 0.4, roughness: 0.35 },
  gilt: { color: "#e2c03c", metallic: 0.4, roughness: 0.35 },
  coachGreen: { color: "#4b5a35", roughness: 0.5 },
  coachBlack: { color: "#24231f", roughness: 0.5 },
  beading: { color: "#151513", roughness: 0.5 },
  hoodLeather: { color: "#242326", roughness: 0.45 },
  hoodLining: { color: "#3f2d20", roughness: 0.9 },
  cushion: { color: "#3e4a2c", roughness: 0.85 },
  frameWood: { color: "#1f1e1c", roughness: 0.75 },
  frameDark: { color: "#171615", roughness: 0.8 },
  crate: { color: "#a3946b", roughness: 0.85 },
  crateBatten: { color: "#82744f", roughness: 0.85 },
  trunkDark: { color: "#3c2a1c", roughness: 0.7 },
  canvas: { color: "#8a5a45", roughness: 0.9 },
};

const R = 0.43;
export const COACH_WHEEL_D = 2 * R;
const AXLE_X = 0.745;
/** The wheel: its flange's inner face, the tread's, the outer one. */
const WHEEL_Z = [0.665, 0.6875, 0.7925] as const;

/** The body: half length and width, the belly's lowest point, the waist, the roof's edge. */
const HX = 1.11;
const HZ = 0.8;
const BELLY = 0.94;
const WAIST = 1.88;
const ROOF = 3.1;
const DOOR = 0.385;

const BEAM_X = 1.56;
const BEAM_Y = [0.69, 0.85] as const;
const BEAM_Z = [0.5, 0.64] as const;

/** The hood: its rear edge, the foot rail's height, its foot, and the hollow front edge (y, x) up to the lip. */
const HOOD_X = 1.2;
const HOOD_FOOT = 2.06;
const HOOD_TOP = 3.24;
const HOOD_FRONT: ReadonlyArray<readonly [number, number]> = [
  [2.06, 1.62], [2.22, 1.645], [2.4, 1.69], [2.58, 1.745], [2.76, 1.815], [2.92, 1.895], [3.05, 1.98], [3.15, 2.07], [HOOD_TOP, 2.165],
];

/** The pin the traces hook on (the size over couplings is twice its x). */
export const COACH_HITCH: Vec3 = [2.12, 0.69, 0];
/** Where the coachman holds the reins: on the apron's upper edge. */
export const COACH_REINS: Vec3 = [1.74, 2.37, 0];

/** Round iron along a line of points; the pieces are closed at its two ends and where it turns sharply. */
function rods(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n: number): void {
  const last = pts.length - 1;
  const sharp = (k: number): boolean => {
    if (k === 0 || k === last) return true;
    const [a, b] = [minus(pts[k]!, pts[k - 1]!), minus(pts[k + 1]!, pts[k]!)];
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.93 * Math.hypot(a[0], a[1], a[2]) * Math.hypot(b[0], b[1], b[2]);
  };
  for (let i = 0; i < last; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n, sharp(i) || sharp(i + 1));
}

function minus(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function crossed(u: Vec3, v: Vec3): Vec3 {
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

/**
 * A sheet of leather, t thick, over a grid of points: rows run across, columns along; its outer face looks
 * along (next column) x (next row). The inner face has its own material, the edges are closed
 * (`open`: but for the first and last column's, which run up to the sides something else draws).
 */
function sheet(m: MeshBuilder, outer: string, inner: string, grid: readonly Vec3[][], t: number, open = false): void {
  const rows = grid.length;
  const cols = grid[0]!.length;
  const back: Vec3[][] = [];
  for (let i = 0; i < rows; i++) {
    const row: Vec3[] = [];
    for (let j = 0; j < cols; j++) {
      const u = minus(grid[i]![Math.min(j + 1, cols - 1)]!, grid[i]![Math.max(j - 1, 0)]!);
      const v = minus(grid[Math.min(i + 1, rows - 1)]![j]!, grid[Math.max(i - 1, 0)]![j]!);
      const n = crossed(u, v);
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      const p = grid[i]![j]!;
      row.push([p[0] - (n[0] / l) * t, p[1] - (n[1] / l) * t, open && (j === 0 || j === cols - 1) ? p[2] : p[2] - (n[2] / l) * t]);
    }
    back.push(row);
  }
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => {
    m.tri(mat, a, b, c);
    m.tri(mat, a, c, d);
  };
  for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < cols; j++) {
    quad(outer, grid[i]![j]!, grid[i]![j + 1]!, grid[i + 1]![j + 1]!, grid[i + 1]![j]!);
    quad(inner, back[i]![j]!, back[i + 1]![j]!, back[i + 1]![j + 1]!, back[i]![j + 1]!);
  }
  if (!open) for (let i = 0; i + 1 < rows; i++) {
    const k = cols - 1;
    quad(outer, grid[i]![0]!, grid[i + 1]![0]!, back[i + 1]![0]!, back[i]![0]!);
    quad(outer, grid[i + 1]![k]!, grid[i]![k]!, back[i]![k]!, back[i + 1]![k]!);
  }
  for (let j = 0; j + 1 < cols; j++) {
    const k = rows - 1;
    quad(outer, grid[0]![j + 1]!, grid[0]![j]!, back[0]![j]!, back[0]![j + 1]!);
    quad(outer, grid[k]![j]!, grid[k]![j + 1]!, back[k]![j + 1]!, back[k]![j]!);
  }
}

/** A flat iron bent in the x-y plane along `pts`, from its line to t on its left hand, across z0..z1. */
function bentIron(m: MeshBuilder, mat: string, pts: ReadonlyArray<readonly [number, number]>, t: number, z0: number, z1: number): void {
  const n = pts.length;
  const left: Array<[number, number]> = pts.map((p, i): [number, number] => {
    const a = pts[Math.max(i - 1, 0)]!;
    const b = pts[Math.min(i + 1, n - 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / l) * t, p[1] + ((b[0] - a[0]) / l) * t];
  });
  // each piece: its two flat faces and its two edges; the ends closed
  const at = (p: readonly [number, number], z: number): Vec3 => [p[0], p[1], z];
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [pts[i]!, pts[i + 1]!, left[i + 1]!, left[i]!];
    const out: Vec3 = [a[0] - d[0], a[1] - d[1], 0];
    lodPolygon(m, mat, [at(a, z0), at(b, z0), at(b, z1), at(a, z1)], out);
    lodPolygon(m, mat, [at(d, z0), at(c, z0), at(c, z1), at(d, z1)], [-out[0], -out[1], 0]);
    for (const z of [z0, z1]) lodPolygon(m, mat, [at(a, z), at(b, z), at(c, z), at(d, z)], [0, 0, 2 * z - z0 - z1]);
  }
  for (const [i, k] of [[0, 1], [n - 1, n - 2]] as const) {
    const [p, q, l] = [pts[i]!, pts[k]!, left[i]!];
    lodPolygon(m, mat, [at(p, z0), at(l, z0), at(l, z1), at(p, z1)], [p[0] - q[0], p[1] - q[1], 0]);
  }
}

// ---------------------------------------------------------------------------
// running gear

function wheel(m: MeshBuilder, x: number, s: number): void {
  const n = 20;
  const [zf, zi, zo] = WHEEL_Z;
  // the flange no deeper than the tread: nothing below the rail head
  m.tube("wheel", "z", x, R, R, R - 0.05, ...side(s, zf, zo), n);
  m.scope("spokes", () => {
    const [z0, z1] = side(s, zi + 0.02, zi + 0.065);
    for (let k = 0; k < 8; k++) {
      const a = (TAU * k) / 8;
      const at = (r: number, h: number): [number, number] => [x + r * Math.cos(a) - h * Math.sin(a), R + r * Math.sin(a) + h * Math.cos(a)];
      const sec: Ring = [at(0.06, -0.026), at(0.385, -0.018), at(0.385, 0.018), at(0.06, 0.026)];
      m.sweep("wheel", "z", sec, z0, sec, z1);
    }
  });
  m.scope("hub", () => {
    const wide = ngon(10, 0.082, 0, x, R);
    const slim = ngon(10, 0.062, 0, x, R);
    m.sweep("hub", "z", wide, ...sweepTo(s, zf - 0.02, wide, zo - 0.005));
    m.sweep("hub", "z", s > 0 ? wide : slim, side(s, zo - 0.005, zo + 0.045)[0], s > 0 ? slim : wide, side(s, zo - 0.005, zo + 0.045)[1]);
    const nut = ngon(6, 0.03, 0, x, R);
    m.sweep("iron", "z", nut, ...sweepTo(s, zo + 0.04, nut, zo + 0.065));
  });
}

/** The last three arguments of a straight sweep along z on the side s. */
function sweepTo(s: number, z0: number, ring: Ring, z1: number): [number, Ring, number] {
  const [a, b] = side(s, z0, z1);
  return [a, ring, b];
}

function wheelset(m: MeshBuilder, name: string, x: number): void {
  m.spin(name, [x, R, 0], () => m.scope("wheelset", () => {
    const axle = ngon(8, 0.05, 0, x, R);
    m.sweep("iron", "z", axle, -0.66, axle, 0.66);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right wheel" : "left wheel", () => wheel(m, x, s));
  }));
}

/** The two beams with their round ends, the cross timbers, the axle guards with the packs over the axles. */
function frame(m: MeshBuilder): void {
  const ym = (BEAM_Y[0] + BEAM_Y[1]) / 2;
  const h = (BEAM_Y[1] - BEAM_Y[0]) / 2;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right beam" : "left beam", () => {
    const end = (e: number): Array<[number, number]> => [-60, -30, 0, 30, 60].map((d): [number, number] => {
      const a = (d * Math.PI) / 180;
      return [e * (BEAM_X - h + h * Math.cos(a)), ym + e * h * Math.sin(a)];
    });
    const sec: Ring = [[-BEAM_X + h, BEAM_Y[0]], [BEAM_X - h, BEAM_Y[0]], ...end(1), [BEAM_X - h, BEAM_Y[1]], [-BEAM_X + h, BEAM_Y[1]], ...end(-1)];
    m.sweep("frameWood", "z", sec, ...sweepTo(s, BEAM_Z[0], sec, BEAM_Z[1]));
    for (const e of [-1, 1]) block(m, "iron", ...side(e, BEAM_X - 0.2, BEAM_X - 0.13), BEAM_Y[0] - 0.012, BEAM_Y[1] + 0.012, ...side(s, BEAM_Z[0] - 0.012, BEAM_Z[1] + 0.012));
  });
  m.scope("cross timbers", () => {
    for (const x of [-1.27, 1.27]) block(m, "frameDark", x - 0.07, x + 0.07, 0.72, 0.9, -0.66, 0.66);
    for (const x of [-0.3, 0.3]) block(m, "frameDark", x - 0.05, x + 0.05, 0.71, 0.83, -BEAM_Z[0], BEAM_Z[0]);
    // the draw timber between them, end to end
    block(m, "frameDark", -1.44, 1.44, 0.65, 0.73, -0.09, 0.09);
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front axle guards" : "rear axle guards", () => {
    const x = e * AXLE_X;
    // the timber over the axle that ties the two guards, and the packs between it and the beams
    block(m, "frameDark", x - 0.09, x + 0.09, 0.51, 0.605, -0.6, 0.6);
    for (const s of [-1, 1]) {
      const z = side(s, 0.505, 0.63);
      for (let k = 0; k < 2; k++) block(m, "spring", x - 0.2 + k * 0.06, x + 0.2 - k * 0.06, 0.66 - k * 0.035, 0.688 - k * 0.035, ...z);
      block(m, "frameWood", x - 0.12, x + 0.12, 0.34, 0.52, ...z);
      for (const d of [-0.14, 0.14]) block(m, "iron", x + d - 0.018, x + d + 0.018, 0.33, 0.7, ...side(s, 0.51, 0.625));
      block(m, "iron", x - 0.158, x + 0.158, 0.315, 0.345, ...side(s, 0.512, 0.623));
    }
  });
}

/** The iron steps under the doors: a frame hung from the beam, two treads. */
function steps(m: MeshBuilder): void {
  for (const s of [-1, 1]) {
    for (const x of [-0.2, 0.2]) {
      rods(m, "iron", [[x, 0.8, s * 0.63], [x, 0.78, s * 0.8], [x, 0.56, s * 0.84], [x * 0.94, 0.3, s * 0.9]], 0.016, 4);
    }
    block(m, "frameWood", -0.215, 0.215, 0.545, 0.575, ...side(s, 0.76, 0.93));
    block(m, "frameWood", -0.205, 0.205, 0.285, 0.315, ...side(s, 0.81, 0.96));
  }
}

/** The brake behind the rear wheels: wooden blocks on a cross shaft, the long lever up past the hood on the right side. */
function brake(m: MeshBuilder): void {
  const x = -AXLE_X - R - 0.045;
  for (const s of [-1, 1]) {
    block(m, "frameWood", x - 0.045, x + 0.035, 0.2, 0.62, ...side(s, 0.69, 0.79));
    m.rod("iron", [x - 0.01, 0.6, s * 0.66], [x - 0.01, 0.74, s * 0.6], 0.02, 6);
  }
  m.rod("iron", [x - 0.01, 0.52, -0.7], [x - 0.01, 0.52, 0.7], 0.022, 6);
  m.scope("lever", () => {
    rods(m, "iron", [[x - 0.01, 0.42, 0.835], [-1.36, 1.2, 0.85], [-1.56, 2.0, 0.9], [-1.72, 2.68, 0.94]], 0.02, 6);
    m.rod("iron", [x - 0.01, 0.48, 0.78], [x - 0.01, 0.48, 0.855], 0.03, 8);
  });
}

// ---------------------------------------------------------------------------
// the body

/** The belly: one arc from waist to waist, rear to front, n steps. */
function belly(n: number): Array<[number, number]> {
  const p = 2 / 2.5;
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    // the two halves mirror each other exactly
    const k = Math.min(i, n - i);
    if (k === 0) return [i === 0 ? -HX : HX, WAIST];
    const a = (Math.PI * k) / n;
    const x = 2 * k === n ? 0 : HX * Math.cos(a) ** p;
    return [2 * i < n ? -x : x, WAIST - (WAIST - BELLY) * Math.sin(a) ** p];
  });
}

/** The waist moulding (x, y) over the front half: level, then curling up to the end. */
const CURL: ReadonlyArray<readonly [number, number]> = [[0.8, WAIST], [0.93, WAIST + 0.012], [1.03, WAIST + 0.043], [HX, WAIST + 0.09]];

function bodySide(m: MeshBuilder, s: number): void {
  const z = (a: number, b: number): [number, number] => side(s, HZ + a, HZ + b);
  m.scope("mouldings", () => {
    const line: Vec3[] = belly(24).map(([x, y]): Vec3 => [x, y, s * (HZ + 0.002)]);
    rods(m, "beading", line, 0.016, 4);
    for (const e of [-1, 1]) {
      for (let i = 0; i + 1 < CURL.length; i++) {
        const [a, b] = [CURL[i]!, CURL[i + 1]!];
        const f = s * (HZ + 0.004);
        // the green runs up under the curl
        const face: Vec3[] = [[e * a[0], WAIST - 0.005, f], [e * b[0], WAIST - 0.005, f], [e * b[0], b[1], f]];
        if (a[1] > WAIST) face.push([e * a[0], a[1], f]);
        m.slab("coachGreen", face, [0, 0, -s * 0.01]);
      }
      rods(m, "beading", CURL.map(([x, y]): Vec3 => [e * x, y, s * (HZ + 0.006)]), 0.02, 4);
    }
    m.rod("beading", [-0.8, WAIST, s * (HZ + 0.006)], [0.8, WAIST, s * (HZ + 0.006)], 0.02, 4);
  });
  m.scope("door", () => {
    // its joints down to the belly, the upper frame, the cornice over it
    for (const x of [-DOOR, DOOR]) {
      block(m, "beading", x - 0.011, x + 0.011, BELLY + 0.02, WAIST - 0.01, ...z(-0.01, 0.007));
      block(m, "beading", x - 0.017, x + 0.017, WAIST + 0.01, 3.05, ...z(-0.01, 0.016));
    }
    block(m, "coachBlack", -DOOR - 0.045, DOOR + 0.045, 3.045, 3.085, ...z(-0.01, 0.055));
    block(m, "beading", -DOOR - 0.02, DOOR + 0.02, 3.01, 3.045, ...z(-0.01, 0.034));
    // the window: a raised frame, the panes and the bars between them
    const [w, y0, y1] = [0.26, 2.03, 2.9];
    for (const e of [-1, 1]) {
      block(m, "coachBlack", ...side(e, w, w + 0.07), y0 - 0.075, y1 + 0.075, ...z(-0.01, 0.026));
      block(m, "beading", ...side(e, w - 0.004, w + 0.02), y0 - 0.02, y1 + 0.02, ...z(0.02, 0.034));
    }
    for (const [a, b] of [[y0 - 0.075, y0], [y1, y1 + 0.075]] as const) block(m, "coachBlack", -w - 0.01, w + 0.01, a, b, ...z(-0.015, 0.024));
    for (const [a, b] of [[y0 - 0.02, y0 + 0.004], [y1 - 0.004, y1 + 0.02]] as const) block(m, "beading", -w, w, a, b, ...z(0.02, 0.033));
    block(m, "glass", -w, w, y0, y1, ...z(-0.01, 0.006));
    block(m, "beading", -0.013, 0.013, y0, y1, ...z(0, 0.018));
    block(m, "beading", -w, w, 2.45, 2.476, ...z(0, 0.017));
    // the lock and handle on the left edge, the hinges on the right one
    const l = -s * DOOR;
    block(m, "iron", l - 0.035, l + 0.02, 1.66, 1.83, ...z(-0.02, 0.022));
    m.rod("brass", [l + s * 0.06, 1.735, s * HZ], [l + s * 0.06, 1.735, s * (HZ + 0.055)], 0.014, 6);
    m.rod("brass", [l + s * 0.045, 1.74, s * (HZ + 0.052)], [l + s * 0.19, 1.725, s * (HZ + 0.052)], 0.015, 6);
    for (const y of [1.22, 2.05, 2.72]) block(m, "iron", -l - 0.026, -l + 0.026, y, y + 0.08, ...z(-0.02, 0.03));
  });
  m.scope("class numeral", () => {
    for (const x of [-0.032, 0.032]) block(m, "gilt", x - 0.018, x + 0.018, 1.43, 1.63, ...z(-0.01, 0.007));
    for (const y of [1.412, 1.63]) block(m, "gilt", -0.082, 0.082, y, y + 0.018, ...z(-0.01, 0.007));
  });
}

function body(m: MeshBuilder): void {
  m.scope("lower body", () => {
    const sec: Ring = belly(24);
    m.sweep("coachGreen", "z", sec, -HZ, sec, HZ);
  });
  m.scope("upper body", () => {
    block(m, "coachBlack", -HX, HX, WAIST, ROOF, -HZ, HZ);
    // the end windows onto the outside seats
    for (const e of [-1, 1]) {
      block(m, "glass", ...side(e, HX - 0.03, HX + 0.006), 2.5, 2.86, -0.36, 0.36);
      for (const y of [2.47, 2.86]) block(m, "beading", ...side(e, HX - 0.01, HX + 0.016), y, y + 0.03, -0.39, 0.39);
      for (const z of [-0.375, 0, 0.375]) block(m, "beading", ...side(e, HX - 0.01, HX + 0.015), 2.5, 2.86, z - 0.015, z + 0.015);
    }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bodySide(m, s));
  m.scope("roof", () => {
    const w = HZ + 0.025;
    const r: Ring = [[-w, ROOF - 0.012], [w, ROOF - 0.012], [w, ROOF + 0.014], [0.4, ROOF + 0.035], [-0.4, ROOF + 0.035], [-w, ROOF + 0.014]];
    m.sweep("hoodLeather", "x", r, -HX - 0.03, r, HX + 0.03);
  });
  m.scope("railing", () => {
    const [x, z] = [HX - 0.03, HZ - 0.03];
    for (const [y, q] of [[3.29, 0.012], [3.2, 0.009]] as const) {
      for (const s of [-1, 1]) {
        m.rod("iron", [-x, y, s * z], [x, y, s * z], q, 4);
        m.rod("iron", [s * x, y, -z], [s * x, y, z], q, 4);
      }
    }
    for (const s of [-1, 1]) {
      for (const px of [-x, -0.86, -0.43, 0, 0.43, 0.86, x]) m.rod("iron", [px, ROOF, s * z], [px, 3.295, s * z], 0.011, 4, false);
      for (const pz of [-0.28, 0.28]) m.rod("iron", [s * x, ROOF + 0.02, pz], [s * x, 3.295, pz], 0.011, 4, false);
    }
  });
  m.scope("luggage", () => {
    const y = ROOF + 0.025;
    for (const [a, b, z0, z1] of [[-0.98, -0.42, -0.5, 0.62], [-0.36, 0.1, -0.62, 0.52]] as const) {
      block(m, "crate", a, b, y, 3.325, z0, z1);
      for (const x of [a + 0.06, b - 0.1]) block(m, "crateBatten", x, x + 0.045, y + 0.004, 3.335, z0 - 0.012, z1 + 0.012);
    }
    block(m, "trunkDark", 0.16, 0.42, y, 3.35, -0.36, 0.3);
    const roll = ngon(10, 0.11, 0, 0.36, y + 0.1);
    m.sweep("canvas", "x", roll, 0.48, roll, 1.0);
    const girth = ngon(10, 0.116, 0, 0.36, y + 0.1);
    for (const x of [0.6, 0.86]) m.sweep("trunkDark", "x", girth, x, girth, x + 0.03);
  });
}

// ---------------------------------------------------------------------------
// one end, drawn at +x

/** The hood's half width at the height y and the fraction t from its rear edge to the front one. */
const hoodHalf = (y: number, t: number): number => {
  const up = (y - HOOD_FOOT) / (HOOD_TOP - HOOD_FOOT);
  return 0.81 + 0.035 * up + (0.02 + 0.115 * up * up) * t * t;
};

/** The hood's leather over its hoops: from one foot up, over and down to the other, the front edge hollow. */
function hood(m: MeshBuilder): void {
  const cols = 4;
  // half of the leather's rows, foot to ridge: up the side, round the corner, along the top
  const half: Array<{ y: number; x: number; f: number }> = HOOD_FRONT.map(([y, x]) => ({ y, x, f: 1 }));
  half.push({ y: HOOD_TOP + 0.03, x: 2.175, f: 0.93 }, { y: HOOD_TOP + 0.045, x: 2.175, f: 0.6 }, { y: HOOD_TOP + 0.052, x: 2.175, f: 0.25 });
  const row = (k: number, s: number): Vec3[] => {
    const h = half[k]!;
    return Array.from({ length: cols }, (_, j): Vec3 => {
      const t = j / (cols - 1);
      const x = HOOD_X + (h.x - HOOD_X) * t;
      // slack between the hoops and the slight fall of the top toward the body
      const slack = j === 0 || j === cols - 1 ? 0 : 0.012 + 0.008 * Math.sin(2.4 * k + 1.9 * j);
      const top = h.f < 1;
      const z = h.f * (hoodHalf(Math.min(h.y, HOOD_TOP), t) - (top ? 0 : slack));
      return [x, h.y - (top ? slack : 0), s * z];
    });
  };
  const grid: Vec3[][] = [];
  for (let k = 0; k < half.length; k++) grid.push(row(k, 1));
  for (let k = half.length - 1; k >= 0; k--) grid.push(row(k, -1));
  m.scope("leather", () => sheet(m, "hoodLeather", "hoodLining", grid, 0.018));
  m.scope("front edge", () => {
    const rim = grid.map((r): Vec3 => r[cols - 1]!);
    rods(m, "beading", rim, 0.017, 4);
    // the seam of the strip sewn on below
    for (const r of [grid[1]!, grid[grid.length - 2]!]) rods(m, "beading", r, 0.007, 4);
  });
  m.scope("foot rail", () => {
    for (const s of [-1, 1]) {
      block(m, "hoodLeather", HOOD_X - 0.01, 1.63, 1.95, HOOD_FOOT + 0.02, ...side(s, 0.765, 0.825));
      block(m, "beading", HOOD_X, 1.625, HOOD_FOOT + 0.02, HOOD_FOOT + 0.034, ...side(s, 0.78, 0.829));
      // the straps that hold it down, the iron arm to the body
      for (const x of [1.29, 1.52]) block(m, "strap", x, x + 0.035, 1.9, HOOD_FOOT + 0.03, ...side(s, 0.79, 0.836));
      rods(m, "iron", [[1.24, 2.0, s * 0.79], [1.13, 2.03, s * 0.79], [1.06, 1.97, s * 0.79]], 0.016, 6);
    }
  });
}

/** The outside seat in the hood, open below. */
function seat(m: MeshBuilder): void {
  block(m, "frameWood", HOOD_X, 1.62, 1.955, 2.04, -0.77, 0.77);
  block(m, "cushion", HOOD_X + 0.02, 1.6, 2.04, 2.16, -0.76, 0.76);
  block(m, "cushion", HOOD_X, HOOD_X + 0.09, 2.16, 2.66, -0.74, 0.74);
  for (const s of [-1, 1]) m.rod("iron", [HOOD_X + 0.03, 1.96, s * 0.6], [HX - 0.04, 1.5, s * 0.6], 0.018, 6);
}

/** The apron's section (x, y) from its upper edge over the tip and back under the knees to the hood's foot, and how far each point sags. */
const APRON: ReadonlyArray<readonly [number, number, number]> = [
  [1.72, 2.45, 0.13], [1.87, 2.34, 0.15], [2.04, 2.18, 0.11], [2.2, 2.0, 0.05], [2.17, 1.92, 0.06], [2.05, 1.8, 0.08],
  [1.93, 1.7, 0.08], [1.82, 1.66, 0.05], [1.73, 1.8, 0.0], [1.66, 2.02, 0.0],
];

/** The shell for the feet under the seat and the apron: a curved leather-covered board, narrower than both. */
const SHELL: Ring = [[1.62, 1.97], [1.7, 1.9], [1.95, 1.78], [1.98, 1.7], [1.87, 1.53], [1.74, 1.43], [1.66, 1.43], [1.6, 1.52], [1.575, 1.7], [1.585, 1.97]];

/** The leather apron over the riders' knees: a sagging bag from the hood's front edge to its foot, closed at the sides. */
function apron(m: MeshBuilder): void {
  const cols = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1];
  const wide = 0.81;
  const grid: Vec3[][] = APRON.map(([x, y, sag], i) => cols.map((c): Vec3 => {
    const g = 1 - c * c;
    // folds: the leather hangs in creases beside the middle
    const fold = Math.abs(c) === 0.45 ? 0.028 * Math.sin(2.1 * i) : 0;
    return [x + (i > 1 && i < 6 ? 0.015 * g : 0), y - sag * g + (sag > 0 ? fold : 0), c * wide];
  }));
  m.scope("cover", () => sheet(m, "hoodLeather", "hoodLining", grid, 0.014, true));
  m.scope("sides", () => {
    // a fan round a point pushed out by the knees; the section runs clockwise seen from +z
    const n = APRON.length;
    for (const s of [-1, 1]) for (const [d, inside] of [[0, false], [-0.014, true]] as const) {
      const c: Vec3 = [1.87, 2.03, s * (wide + 0.04 + d)];
      for (let i = 0; i < n; i++) {
        const [a, b] = [APRON[i]!, APRON[(i + 1) % n]!];
        const p: Vec3 = [a[0], a[1], s * (wide + d)];
        const q: Vec3 = [b[0], b[1], s * (wide + d)];
        const mat = inside ? "hoodLining" : "hoodLeather";
        if ((s > 0) !== inside) m.tri(mat, q, p, c);
        else m.tri(mat, p, q, c);
      }
    }
    // the leather's edge at the opening behind, toward the hood
    const [a, b] = [APRON[n - 1]!, APRON[0]!];
    for (const s of [-1, 1]) {
      const [z0, z1] = [s * wide, s * (wide - 0.014)];
      lodPolygon(m, "hoodLeather", [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [-1, 0.1, 0]);
    }
  });
  m.scope("shell", () => {
    m.sweep("frameWood", "z", SHELL, -0.53, SHELL, 0.53);
    // the bent irons that carry it, round its foot
    for (const s of [-1, 1]) bentIron(m, "iron", [[1.97, 1.69], [1.86, 1.52], [1.74, 1.42], [1.66, 1.42], [1.59, 1.52]], 0.014, ...side(s, 0.44, 0.48));
  });
  m.scope("hem", () => {
    rods(m, "beading", grid[0]!, 0.012, 4);
    // the ties it is hung by from the hood's edge
    for (const s of [-1, 1]) m.rod("strap", [1.72, 2.45, s * 0.79], [1.7, 2.48, s * 0.84], 0.014, 5);
  });
}

/** A C-spring's line (x, y) seen from +z: along the beam outward, up round the end and back to its tip over the body's shoulder. */
function springLine(r: number, from: number, to: number, n: number): Array<[number, number]> {
  const [cx, cy] = [1.345, 1.345];
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * 1.08 * Math.sin(a)];
  });
}

/** The two heavy C-shaped leaf springs, their clips, and the straps the body hangs on. */
function springs(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right spring" : "left spring", () => {
    const z = side(s, 0.56, 0.68);
    const thin = side(s, 0.568, 0.672);
    m.scope("leaves", () => {
      const outer = springLine(0.33, -98, 112, 12);
      const foot: Array<[number, number]> = [[0.98, 0.955], [1.12, 0.968]];
      bentIron(m, "spring", [...foot, ...outer], 0.034, ...z);
      bentIron(m, "springDark", springLine(0.296, -96, 100, 10), 0.028, ...thin);
      bentIron(m, "spring", springLine(0.268, -80, 60, 7), 0.024, ...z);
    });
    m.scope("clips", () => {
      for (const a of [-48, -8, 42]) {
        const c = (a * Math.PI) / 180;
        const [ux, uy] = [Math.cos(c), Math.sin(c)];
        const at = (r: number, h: number): [number, number] => [1.345 + r * ux - h * uy, 1.345 + 1.08 * r * uy + h * ux];
        const sec: Ring = [at(0.232, -0.028), at(0.345, -0.028), at(0.345, 0.028), at(0.232, 0.028)];
        const zz = side(s, 0.548, 0.692);
        m.sweep("iron", "z", sec, zz[0], sec, zz[1]);
      }
      // the seat of the spring on the beam, and the stirrup at the leaf's inner end
      block(m, "frameWood", 1.22, 1.45, BEAM_Y[1] - 0.01, 0.985, ...side(s, 0.545, 0.675));
      block(m, "iron", 0.955, 1.0, BEAM_Y[1] - 0.02, 1.0, ...side(s, 0.55, 0.69));
    });
    m.scope("straps", () => {
      const [tx, ty] = springLine(0.33, 112, 112, 1)[0]!;
      const zc = s * 0.62;
      m.rod("iron", [tx + 0.01, ty - 0.02, s * 0.54], [tx + 0.01, ty - 0.02, s * 0.7], 0.035, 6);
      // doubled leather down to the iron on the body's shoulder
      const [bx, by] = [0.985, 1.335];
      for (const d of [-0.022, 0.022]) m.slab("strap", [[tx + d - 0.01, ty - 0.02, zc - 0.035], [tx + d - 0.01, ty - 0.02, zc + 0.035], [bx + d, by, zc + 0.035], [bx + d, by, zc - 0.035]], [0.012, 0.01, 0]);
      m.rod("iron", [bx, by, s * 0.55], [bx, by, s * 0.69], 0.032, 6);
      m.rod("iron", [bx, by, zc], [0.84, 1.18, zc], 0.024, 6);
    });
  });
}

/** The thin irons round an end: the stays under the apron, the mounting steps on the springs and the beams' ends. */
function irons(m: MeshBuilder): void {
  for (const s of [-1, 1]) {
    rods(m, "iron", [[1.02, 1.36, s * 0.47], [1.6, 1.4, s * 0.47], [1.9, 1.485, s * 0.47]], 0.015, 4);
    rods(m, "iron", [[1.6, 1.16, s * 0.62], [1.78, 1.19, s * 0.66], [2.06, 1.29, s * 0.66]], 0.014, 4);
    rods(m, "iron", [[1.5, 0.93, s * 0.6], [1.6, 0.8, s * 0.66], [1.72, 0.775, s * 0.66], [1.98, 0.8, s * 0.66]], 0.014, 4);
  }
}

function drawGear(m: MeshBuilder): void {
  const [px, py] = COACH_HITCH;
  block(m, "frameWood", 1.42, 1.53, 0.63, 0.75, -0.6, 0.6);
  block(m, "iron", 1.5, px, py - 0.028, py + 0.028, -0.028, 0.028);
  for (const s of [-1, 1]) m.rod("iron", [1.52, 0.69, s * 0.42], [1.93, 0.69, 0], 0.018, 6);
  m.rod("iron", [px, py + 0.06, 0], [px, py - 0.06, 0], 0.022, 8);
}

function end(m: MeshBuilder): void {
  m.scope("hood", () => hood(m));
  m.scope("seat", () => seat(m));
  m.scope("apron", () => apron(m));
  m.scope("c springs", () => springs(m));
  m.scope("irons", () => irons(m));
  m.scope("draw gear", () => drawGear(m));
}

export function budweisCoachBody(m: MeshBuilder): void {
  m.scope("running gear", () => {
    wheelset(m, "wheelset-1", AXLE_X);
    wheelset(m, "wheelset-2", -AXLE_X);
    m.scope("frame", () => frame(m));
    m.scope("steps", () => steps(m));
    m.scope("brake", () => brake(m));
  });
  m.scope("body", () => body(m));
  m.scope("front end", () => end(m));
  m.scope("rear end", () => m.turned(0, () => end(m)));
}

export function budweisCoachLod(m: MeshBuilder): void {
  const arc = belly(8);
  for (const s of [-1, 1]) lodPolygon(m, "coachGreen", arc.map(([x, y]): Vec3 => [x, y, s * HZ]), [0, 0, s]);
  for (let i = 0; i + 1 < arc.length; i++) {
    const [a, b] = [arc[i]!, arc[i + 1]!];
    lodPolygon(m, "coachGreen", [[a[0], a[1], -HZ], [b[0], b[1], -HZ], [b[0], b[1], HZ], [a[0], a[1], HZ]], [(a[0] + b[0]) / 2, -0.4, 0]);
  }
  lodBlock(m, -HX, HX, WAIST, ROOF + 0.03, -HZ, HZ, { side: "coachBlack", top: "hoodLeather" });
  for (const s of [-1, 1]) lodPolygon(m, LOD_GLASS, [[-0.26, 2.03, s * 0.82], [0.26, 2.03, s * 0.82], [0.26, 2.9, s * 0.82], [-0.26, 2.9, s * 0.82]], [0, 0, s]);
  lodBlock(m, -0.98, 0.1, ROOF + 0.03, 3.33, -0.55, 0.55, { side: "crate" });
  for (const e of [-1, 1]) {
    // the hood: both sides under the hollow front edge, the top; the apron before it
    const front = [HOOD_FRONT[0]!, HOOD_FRONT[3]!, HOOD_FRONT[6]!, HOOD_FRONT[8]!];
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < front.length; i++) {
        const [a, b] = [front[i]!, front[i + 1]!];
        const p = (y: number, x: number, t: number): Vec3 => [e * x, y, s * hoodHalf(y, t)];
        lodPolygon(m, "hoodLeather", [p(a[0], HOOD_X, 0), p(a[0], a[1], 1), p(b[0], b[1], 1), p(b[0], HOOD_X, 0)], [0, 0, s]);
      }
      lodPolygon(m, "hoodLeather", [[e * 1.72, 2.45, s * 0.8], [e * 2.2, 2.0, s * 0.8], [e * 1.82, 1.66, s * 0.8], [e * 1.62, 2.0, s * 0.8]], [0, 0, s]);
      lodBlock(m, ...side(e, 1.33, 1.67), 0.98, 1.68, ...side(s, 0.56, 0.68), { side: "spring", top: false });
    }
    const [w0, w1] = [hoodHalf(HOOD_TOP, 0), hoodHalf(HOOD_TOP, 1)];
    lodPolygon(m, "hoodLeather", [[e * HOOD_X, HOOD_TOP, -w0], [e * 2.165, HOOD_TOP, -w1], [e * 2.165, HOOD_TOP, w1], [e * HOOD_X, HOOD_TOP, w0]], [0, 1, 0]);
    lodPolygon(m, "hoodLeather", [[e * 1.72, 2.4, -0.8], [e * 2.2, 2.0, -0.8], [e * 2.2, 2.0, 0.8], [e * 1.72, 2.4, 0.8]], [e, 1, 0]);
    lodPolygon(m, "hoodLeather", [[e * 2.2, 2.0, -0.8], [e * 1.7, 1.45, -0.8], [e * 1.7, 1.45, 0.8], [e * 2.2, 2.0, 0.8]], [e, -1, 0]);
  }
  for (const s of [-1, 1]) lodBlock(m, -BEAM_X, BEAM_X, BEAM_Y[0], BEAM_Y[1], ...side(s, BEAM_Z[0], BEAM_Z[1]), { side: "frameWood" });
  for (const x of [-AXLE_X, AXLE_X]) for (const s of [-1, 1]) lodWheel(m, "wheel", x, R, ...side(s, WHEEL_Z[0], WHEEL_Z[2]), 8);
}
