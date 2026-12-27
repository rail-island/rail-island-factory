// The LMS Stanier Class 5 "Black Five" (2'C h2, 1934) as the preserved 45407
// runs: British Railways lined black with the lion over the wheel on its 4000
// gallon tender. Drawn on the steam kit's running gear (steamLoco.ts,
// steamGear.ts) with a body of its own.
//
// Measured on photographs (assets/lms-black-five) through cameras fitted to the
// known axles: 45305 from its right front and 5428 from its left, both within
// about 2 px of 1280. Published: 19.40 m over the buffers, wheels 3 ft 3 1/2 in,
// 6 ft 0 in and 4 ft 3 in, engine wheelbase 6 ft 6 in + 5 ft 8 in + 7 ft 0 in +
// 8 ft 0 in, tender 7 ft 6 in + 7 ft 6 in, cylinders 28 in stroke.
//   smokebox 1.50 - 3.50 m, radius 0.85 about 2.75 m; barrel crown 3.59 m rising
//   to 3.72; firebox 7.65 - 10.12 m, crown 3.83; chimney 2.55, top feed 5.85,
//   dome 6.90; board 2.00 m high from 1.53 m back, front platform 1.31; cylinder
//   casing 2.13 - 3.05; cab 10.12 - 11.65, sill 1.20, eave 3.27; tender body
//   12.15 - 18.92, its side upright to 3.15 and turned in to 1.02 at 3.48.
// See docs/models/world-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front end), y up from the rail top.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, r: number): MaterialSpec => ({ color: hex, metallic: 0.35, roughness: r });

const PALETTE: Record<string, MaterialSpec> = {
  // blacks of different sheen: the varnished paint, the dull smokebox, the works
  paint: mat("#27292d", 0.35),
  smokebox: mat("#303236", 0.6),
  door: mat("#26282b", 0.5),
  black: mat("#1e2023", 0.65),
  frame: mat("#1b1c1f", 0.75),
  wheel: mat("#24262a", 0.55),
  platform: mat("#33363a", 0.6),
  roof: mat("#3b3e42", 0.7),
  inside: mat("#141517", 0.95),
  trim: mat("#36393e", 0.4),
  casing: mat("#3e4145", 0.6),
  strap: mat("#3a3d41", 0.5),
  fitting: metal("#3f4348", 0.5),
  beam: mat("#c9301f", 0.5),
  cream: mat("#d9d2b8", 0.5),
  redLine: mat("#b32a22", 0.5),
  figure: mat("#ece2bd", 0.5),
  white: mat("#e9e8e2", 0.5),
  crestGold: mat("#e8b41e", 0.5),
  crestRed: mat("#a3202b", 0.5),
  copper: metal("#a9633c", 0.4),
  brass: metal("#b8923f", 0.4),
  lampCase: mat("#e6e5dd", 0.5),
  steel: metal("#6d7278", 0.45),
  tyre: metal("#45484c", 0.45),
  rod: metal("#868b90", 0.4),
  headMetal: metal("#5a5d60", 0.5),
  coal: mat("#17181a", 0.9),
  coalLump: { color: "#34353a", metallic: 0.1, roughness: 0.6 },
};

const NUMBER = "45407";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const LMS_BLACK_FIVE_WORLD: { base: WorldSteam } = {
  base: { top: 3.95, coupler: "buffers", half: 1.31, title: "LMS Black Five", lead: 2, coupled: 3, trail: 0, leadD: 1.003, coupledD: 1.829, trailD: 0, boilerR: 0.93, deflectors: "none", domes: 1, belpaire: true, palette: { paint: "#27292d", wheel: "#24262a", frame: "#1b1c1f", smokebox: "#303236" }, tender: { length: 7.4, axles: 3, d: 1.295 }, number: NUMBER },
};

// --- the engine's measures ---------------------------------------------------------------------

const LEAD_D = 1.003;
const DRIVER_D = 1.829;
const LEAD = [1.55, 3.531];
const COUPLED = [5.258, 7.392, 9.83];
/** Where the engine ends and its tender begins; both together are 19.40 m. */
const END = 12.0;
const TOTAL = 19.4;

const RB = 2.0;
const FP = 1.31;
const HALF = 1.31;
/** The beam's outer face behind the buffer heads. */
const BEAM = 0.49;
/** The board: the front platform, the curve up to the sheet under the smokebox, the straight to the cab. */
const BOARD: Pt[] = [[BEAM + 0.01, FP], [1.1, FP], [1.27, 1.335], [1.39, 1.4], [1.47, 1.51], [1.505, 1.65], [1.53, RB], [10.12, RB]];
/** The valance's two edges, point by point: along the platform, up the curve, along the board, down in front of the cab. */
const VALANCE: Array<[Pt, Pt]> = [
  [[BEAM + 0.01, FP], [BEAM + 0.05, 1.17]], [[0.62, FP], [0.6, 1.21]], [[1.1, FP], [1.13, 1.21]], [[1.27, 1.335], [1.32, 1.24]], [[1.39, 1.4], [1.47, 1.33]], [[1.47, 1.51], [1.56, 1.47]],
  [[1.505, 1.65], [1.6, 1.64]], [[1.53, RB], [1.62, 1.9]], [[10.08, RB], [9.94, 1.9]], [[10.1, 1.86], [9.99, 1.84]], [[10.12, 1.62], [10.02, 1.6]], [[10.17, 1.47], [10.08, 1.42]],
  [[10.27, 1.37], [10.2, 1.29]], [[10.42, 1.31], [10.38, 1.215]], [[11.66, 1.3], [11.66, 1.2]],
];

const SMOKEBOX = { x0: 1.5, x1: 3.5, y: 2.75, r: 0.85 };
const BARREL: Array<{ x: number; y: number; r: number }> = [
  { x: SMOKEBOX.x1, y: 2.75, r: 0.835 },
  { x: 4.8, y: 2.757, r: 0.858 },
  { x: 7.36, y: 2.785, r: 0.93 },
];
const FIREBOX = [7.66, 10.13] as const;
const FIREBOX_Y = 2.785;
/** The Belpaire firebox's right half: between the wheels below, tall and square-shouldered above. */
const FIREBOX_HALF: Pt[] = [[0.5, 1.5], [0.6, 2.05], [0.88, 2.42], [0.95, 2.785], [0.95, 3.35], [0.915, 3.57], [0.79, 3.73], [0.5, 3.81], [0, 3.83]];
/** The boiler rings' angles, degrees: the firebox's four shoulder corners among them, so its square outline is not cut across. */
const RIGHT = [-72, -54, -36, -18, 0, 15, 30.7, 40.6, 50.1, 64, 78];
const ANGLES = [...RIGHT.slice(4), 90, ...RIGHT.map((a) => 180 - a).reverse(), 270, ...RIGHT.slice(0, 4).map((a) => a + 360)].map((a) => (a * Math.PI) / 180);
const N = ANGLES.length;

const CAB = [10.12, 11.65] as const;
const EAVE = 3.27;
/** The cab roof's right half, outer face: the flat slope over the eave, the arch over it. */
const ROOF: Pt[] = [[1.35, EAVE - 0.01], [0.93, 3.65], [0.68, 3.8], [0.38, 3.87], [0, 3.895]];
/** The two panes of the cab side. */
const PANES = [[10.34, 10.88], [10.95, 11.49]] as const;
const SILL = 2.55;
const HEAD = 3.2;

const CHIMNEY = { x: 2.55, top: 3.95 };
const DOME = { x: 6.92, top: 3.93 };
const FEED = 5.86;

const round = (y: number, r: number): Ring => Array.from({ length: N }, (_, i) => [r * Math.cos(ANGLES[i]!), y + r * Math.sin(ANGLES[i]!)]);

/** The barrel's centre height and radius at x. */
function barrelAt(x: number): { y: number; r: number } {
  if (x <= BARREL[0]!.x) return BARREL[0]!;
  for (let i = 1; i < BARREL.length; i++) {
    const [a, b] = [BARREL[i - 1]!, BARREL[i]!];
    if (x > b.x) continue;
    const k = (x - a.x) / (b.x - a.x);
    return { y: a.y + k * (b.y - a.y), r: a.r + k * (b.r - a.r) };
  }
  return BARREL[BARREL.length - 1]!;
}

/** The firebox's section `grow` larger, sampled at the barrel's angles so the two loft into each other. */
function belpaire(grow = 0): Ring {
  const sec = mirrored(FIREBOX_HALF);
  return Array.from({ length: N }, (_, i) => {
    const [c, s] = [Math.cos(ANGLES[i]!), Math.sin(ANGLES[i]!)];
    let best = 0;
    for (let k = 0; k < sec.length; k++) {
      const [a, b] = [sec[k]!, sec[(k + 1) % sec.length]!];
      const [ax, ay, bx, by] = [a[0], a[1] - FIREBOX_Y, b[0], b[1] - FIREBOX_Y];
      const den = c * (by - ay) - s * (bx - ax);
      if (Math.abs(den) < 1e-12) continue;
      const t = (ax * (by - ay) - ay * (bx - ax)) / den;
      const u = (ax * s - ay * c) / den;
      if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.max(best, t);
    }
    return [(best + grow) * c, FIREBOX_Y + (best + grow) * s];
  });
}

const mix = (a: Ring, b: Ring, k: number): Ring => a.map(([z, y], i) => [z + k * (b[i]![0] - z), y + k * (b[i]![1] - y)]);

// --- drawing helpers ------------------------------------------------------------------------------

/** A ring at source x lofted to one at x2 (both (z, y)). */
export function hoop(t: Steam, mt: string, x0: number, s0: Ring, x1: number, s1: Ring, caps = false): void {
  t.m.sweep(mt, "x", s0, t.X(x0), s1, t.X(x1), caps);
}

/** The convex (x, y) outline as a panel on side s, its face at |z| = z, `depth` thick. */
export function panel(t: Steam, mt: string, s: number, outline: readonly Pt[], z: number, depth = 0.015): void {
  t.m.slab(mt, outline.map(([x, y]): Vec3 => [t.X(x), y, s * z]), [0, 0, -s * depth]);
}

/** The convex (x, y) outline as one painted face on side s at |z| = z. */
export function sheet(t: Steam, mt: string, s: number, outline: readonly Pt[], z: number): void {
  const p = outline.map(([x, y]): Vec3 => [t.X(x), y, s * z]);
  t.m.facets(mt, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, 0, s]);
}

/** A painted line along (x, y) points on side s, `w` wide, `shift` to the left of the way it runs; mitred. */
export function line(t: Steam, mt: string, s: number, pts: readonly Pt[], z: number, w: number, o: { closed?: boolean; shift?: number } = {}): void {
  const n = pts.length;
  const { closed = false, shift = 0 } = o;
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const miter = pts.map((p, i): Pt => {
    const a = closed || i > 0 ? dir(pts[(i + n - 1) % n]!, p) : dir(p, pts[i + 1]!);
    const b = closed || i < n - 1 ? dir(p, pts[(i + 1) % n]!) : a;
    const v: Pt = [-(a[1] + b[1]), a[0] + b[0]];
    const l = Math.hypot(v[0], v[1]);
    const k = 1 / Math.max(0.4, (v[0] * -a[1] + v[1] * a[0]) / l);
    return [(v[0] / l) * k, (v[1] / l) * k];
  });
  const P = (i: number, e: number): Vec3 => { const d = shift + (e * w) / 2; return [t.X(pts[i]![0] + d * miter[i]![0]), pts[i]![1] + d * miter[i]![1], s * z]; };
  const out: Vec3[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    out.push(P(i, -1), P(j, -1), P(j, 1), P(i, -1), P(j, 1), P(i, 1));
  }
  t.m.facets(mt, out, [0, 0, s]);
}

/** A rectangle in (x, y) with its corners rounded to r, counter-clockwise. */
export function rounded(x0: number, x1: number, y0: number, y1: number, r: number, k = 2): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const) {
    for (let i = 0; i <= k; i++) { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  }
  return out;
}

/** Lettering on side s centred at source x, its foot at y. */
export function sideText(t: Steam, mt: string, s: number, text: string, x: number, y: number, h: number, w: number, gap: number, z: number, stroke: number): void {
  const u0 = t.X(x) - (s * strokeWidth(text, w, gap)) / 2;
  t.m.facets(mt, strokeText(text, u0, y, h, w, gap, s < 0, stroke).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

/** Lettering on an end face looking along e, centred at z, its foot at y. */
export function endText(t: Steam, mt: string, e: number, text: string, x: number, zc: number, y: number, h: number, w: number, gap: number, stroke: number): void {
  t.m.facets(mt, strokeText(text, zc + (e * strokeWidth(text, w, gap)) / 2, y, h, w, gap, e > 0, stroke).map(([u, v]): Vec3 => [t.X(x), v, u]), [e, 0, 0]);
}

/** A round pipe through model points, its rings carried along the bends; `r` one radius or one a point. */
export function pipe(m: MeshBuilder, mt: string, pts: readonly Vec3[], r: number | readonly number[], n = 8): void {
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let u: Vec3 | null = null;
  const rings = pts.map((p, i) => {
    const a = i > 0 ? unit(sub(p, pts[i - 1]!)) : unit(sub(pts[1]!, p));
    const b = i < pts.length - 1 ? unit(sub(pts[i + 1]!, p)) : a;
    const d = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    const ref: Vec3 = u ?? (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const k = ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2];
    const e = unit([ref[0] - k * d[0], ref[1] - k * d[1], ref[2] - k * d[2]]);
    u = e;
    const f = cross(d, e);
    const R = typeof r === "number" ? r : r[i]!;
    return Array.from({ length: n }, (_, j): Vec3 => {
      const q = (j / n) * Math.PI * 2;
      const [c, s] = [Math.cos(q) * R, Math.sin(q) * R];
      return [p[0] + c * e[0] + s * f[0], p[1] + c * e[1] + s * f[1], p[2] + c * e[2] + s * f[2]];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    m.quad(mt, rings[i]![j]!, rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![j]!);
  }
  const [a, b] = [rings[0]!, rings[rings.length - 1]!];
  for (let j = 1; j + 1 < n; j++) {
    m.tri(mt, a[0]!, a[j + 1]!, a[j]!);
    m.tri(mt, b[0]!, b[j]!, b[j + 1]!);
  }
}

/** A turned shape standing at source x, z: rings (radius, height) from the foot up, `len` longer along x, closed on top. */
export function turned(t: Steam, mt: string, x: number, z: number, rows: ReadonlyArray<Pt>, n = 16, len = 0): void {
  const ring = (r: number): Ring => ngon(n, r, Math.PI / n, 0, 0).map(([a, b]): [number, number] => [t.X(x) + a + (Math.sign(a) * len) / 2, z + b]);
  for (let i = 0; i + 1 < rows.length; i++) t.m.loft(mt, ring(rows[i]![0]), rows[i]![1], ring(rows[i + 1]![0]), rows[i + 1]![1], i + 2 === rows.length);
}

const interp = (pts: readonly Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    if (x <= b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/** A buffer beam at end e with its outer face at source x `face`: the red plate with cut lower corners and its rivets, buffers, hook and screw coupling. */
function beam(t: Steam, e: number, face: number, head: number): void {
  const m = t.m;
  const out = (d: number) => face - e * d;
  const D = Math.abs(face - head);
  m.scope("buffer beam", () => {
    const sec = mirrored([[1.12, 0.86], [1.16, 1.0], [1.27, 1.12], [1.27, FP - 0.004]]);
    t.section("beam", face, face + e * 0.05, sec);
    t.box("black", face + e * 0.045, face + e * 0.16, 0.92, FP - 0.006, -1.1, 1.1);
    // rivets: flat four-sided heads in two rows and over the buffers' bases
    const rivet = (z: number, y: number) => {
      const [X, X1] = [t.X(face), t.X(out(0.02))];
      const r = 0.024;
      const q: Vec3[] = [[X, y - r, z - r], [X, y - r, z + r], [X, y + r, z + r], [X, y + r, z - r]];
      m.facets("beam", q.flatMap((p, i): Vec3[] => [p, q[(i + 1) % 4]!, [X1, y, z]]), [e, 0, 0]);
    };
    for (const z of [-1.18, -1.0, -0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8, 1.0, 1.18]) rivet(z, 1.262);
    for (const z of [-0.6, -0.4, 0.4, 0.6]) for (const y of [1.15, 1.03, 0.91]) rivet(z, y);
  });
  m.scope("buffers", () => {
    const y = 1.054;
    for (const z of [-0.87, 0.87]) {
      t.box("beam", face + e * 0.01, out(0.03), y - 0.17, y + 0.17, z - 0.17, z + 0.17);
      hoop(t, "beam", out(0.025), ngon(12, 0.145, 0, z, y), out(0.3), ngon(12, 0.115, 0, z, y), true);
      t.cylX("fitting", out(0.29), out(0.45), z, y, 0.085, 8);
      const [h1, h2] = [ngon(16, 0.225, 0, z, y), ngon(16, 0.13, 0, z, y)];
      hoop(t, "headMetal", out(D - 0.045), h1, out(D - 0.018), h1, true);
      hoop(t, "headMetal", out(D - 0.018), h1, head, h2, true);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => t.X(out(d));
    t.box("black", face + e * 0.01, out(0.03), 0.95, 1.15, -0.08, 0.08);
    pipe(m, "black", [[X(0), 1.06, 0], [X(0.13), 1.04, 0], [X(0.2), 1.09, 0], [X(0.17), 1.16, 0]], 0.04, 5);
    for (const z of [-0.06, 0.06]) m.rod("black", [X(0.16), 1.08, z], [X(0.13), 0.78, z], 0.02, 4);
    m.rod("black", [X(0.13), 0.78, -0.11], [X(0.13), 0.78, 0.11], 0.03, 6);
    m.rod("black", [X(0.13), 0.8, 0], [X(0.11), 0.5, 0], 0.03, 6);
    m.rod("black", [X(0.11), 0.52, -0.13], [X(0.11), 0.52, 0.13], 0.026, 6);
  });
}

/** The vacuum brake's standpipe beside the hook and its ribbed hose bent over and down to the beam. */
export function vacuumHose(t: Steam, e: number, face: number, z: number): void {
  const X = (d: number) => t.X(face - e * d);
  t.m.scope("vacuum hose", () => {
    const s = Math.sign(z);
    t.cylX("beam", face + e * 0.02, face - e * 0.07, z, 1.2, 0.05, 6);
    pipe(t.m, "fitting", [[X(0.05), 1.18, z], [X(0.05), 1.56, z]], [0.04, 0.045], 6);
    pipe(t.m, "black", [[X(0.05), 1.55, z], [X(0.07), 1.66, z + s * 0.03], [X(0.1), 1.68, z + s * 0.1], [X(0.13), 1.6, z + s * 0.16], [X(0.14), 1.38, z + s * 0.18], [X(0.13), 1.1, z + s * 0.13], [X(0.08), 0.97, z + s * 0.03], [X(0.0), 0.95, z - s * 0.02]], 0.045, 6);
  });
}

/** An oil-pattern lamp in its white case on a lamp iron, its lens facing end e. */
export function lamp(t: Steam, e: number, x: number, y: number, z: number): void {
  const m = t.m;
  m.scope("lamp", () => {
    t.box("lampCase", x, x + e * 0.16, y, y + 0.22, z - 0.085, z + 0.085);
    t.cylY("lampCase", x + e * 0.08, z, y + 0.21, y + 0.31, 0.055, 8);
    const X = t.X(x);
    hoop(t, "fitting", x + e * 0.01, ngon(10, 0.075, 0, z, y + 0.12), x - e * 0.012, ngon(10, 0.075, 0, z, y + 0.12), true);
    const lens = ngon(10, 0.058, 0, z, y + 0.12);
    m.sweep("lampHead", "x", lens, X, lens, X + e * 0.024);
    pipe(m, "fitting", [[X - e * 0.08, y + 0.28, z - 0.05], [X - e * 0.08, y + 0.4, z - 0.03], [X - e * 0.08, y + 0.4, z + 0.03], [X - e * 0.08, y + 0.28, z + 0.05]], 0.01, 3);
    t.box("fitting", x + e * 0.162, x + e * 0.178, y - 0.005, y + 0.27, z - 0.03, z + 0.03);
  });
}

// --- the engine's body ---------------------------------------------------------------------------

/** A boiler band: its two fine red lines, none under the boiler, where the board hides them. */
function band(t: Steam, x: number, sec: (x: number, grow: number) => Ring): void {
  for (const d of [-0.05, 0.036]) {
    const [p, q] = [sec(x + d, 0.004), sec(x + d + 0.014, 0.004)];
    const [X0, X1] = [t.X(x + d), t.X(x + d + 0.014)];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const a = (ANGLES[i]! + (j ? ANGLES[j]! : Math.PI * 2)) / 2;
      if (Math.sin(a) < -0.7) continue;
      const P = (X: number, r: Ring, k: number): Vec3 => [X, r[k]![1], r[k]![0]];
      t.m.facets("redLine", [P(X0, p, i), P(X0, p, j), P(X1, q, j), P(X0, p, i), P(X1, q, j), P(X1, q, i)], [0, Math.sin(a), Math.cos(a)]);
    }
  }
}

function smokebox(t: Steam): void {
  const m = t.m;
  const { x0, x1, y, r } = SMOKEBOX;
  const X0 = t.X(x0);
  m.scope("smokebox", () => {
    hoop(t, "smokebox", x0 + 0.06, round(y, r), x1, round(y, r), true);
    // the saddle on the frames, waisted under the drum
    const saddle: Ring = [[-0.62, 1.7], [0.62, 1.7], [0.5, 1.98], [0.56, 2.22], [-0.56, 2.22], [-0.5, 1.98]];
    hoop(t, "black", 1.72, saddle.slice(0, 3).concat(saddle.slice(5)), 3.35, saddle.slice(0, 3).concat(saddle.slice(5)), true);
    hoop(t, "black", 1.72, [saddle[5]!, saddle[2]!, saddle[3]!, saddle[4]!], 3.35, [saddle[5]!, saddle[2]!, saddle[3]!, saddle[4]!], true);
    // the rivets round its two ends
    for (const x of [x0 + 0.12]) for (let i = 0; i < 22; i++) {
      const a = ((-28 + (236 * i) / 21) * Math.PI) / 180;
      const at = (d: number, w: number, h: number): Vec3 => [t.X(x) + d, y + (r + h) * Math.sin(a) + w * Math.cos(a), (r + h) * Math.cos(a) - w * Math.sin(a)];
      const q = [at(-0.014, 0, -0.004), at(0, -0.014, -0.004), at(0.014, 0, -0.004), at(0, 0.014, -0.004)];
      m.facets("smokebox", q.flatMap((p, k): Vec3[] => [p, q[(k + 1) % 4]!, at(0, 0, 0.012)]), [0, Math.sin(a), Math.cos(a)]);
    }
  });
  m.scope("smokebox door", () => {
    // the rounded front ring, the seat, the dished door
    const R: Pt[] = [[r, -0.065], [r - 0.03, -0.012], [r - 0.1, 0], [0.728, 0.001]];
    for (let i = 0; i + 1 < R.length; i++) hoop(t, "smokebox", x0 - R[i]![1], round(y, R[i]![0]), x0 - R[i + 1]![1], round(y, R[i + 1]![0]));
    const D: Pt[] = [[0.728, 0.005], [0.7, 0.035], [0.46, 0.098], [0.14, 0.128]];
    hoop(t, "door", x0 + 0.035, round(y, 0.728), x0 - 0.005, round(y, 0.728));
    for (let i = 0; i + 1 < D.length; i++) hoop(t, "door", x0 - D[i]![1], round(y, D[i]![0]), x0 - D[i + 1]![1], round(y, D[i + 1]![0]), i + 2 === D.length);
    const dish = [...D].reverse();
    const at = (z: number, dy: number, off = 0.02) => X0 + interp(dish, Math.hypot(z, dy)) + off;
    // two hinge straps on the engine's left, their eyes on the vertical pin
    for (const [dy, end] of [[0.33, 0.08], [-0.3, 0.02]] as const) {
      const zs = [-0.7, -0.52, -0.28, end];
      for (let i = 0; i + 1 < zs.length; i++) {
        const [a, b] = [zs[i]!, zs[i + 1]!];
        const [ha, hb] = [0.042 - i * 0.003, 0.039 - i * 0.003];
        m.slab("strap", [[at(a, dy), y + dy - ha, a], [at(b, dy), y + dy - hb, b], [at(b, dy), y + dy + hb, b], [at(a, dy), y + dy + ha, a]], [-0.03, 0, 0]);
      }
      t.box("strap", x0 - 0.06, x0 + 0.015, y + dy - 0.075, y + dy + 0.075, -0.81, -0.7);
    }
    m.rod("fitting", [X0 + 0.045, y - 0.42, -0.755], [X0 + 0.045, y + 0.42, -0.755], 0.02, 6);
    // the catch on the engine's right
    t.box("fitting", x0 - 0.045, x0 + 0.015, y - 0.045, y + 0.045, 0.64, 0.82);
    // the dart's boss and its two handles, one across and one down
    m.sweep("fitting", "x", ngon(12, 0.115, 0, 0, y), X0 + 0.125, ngon(12, 0.105, 0, 0, y), X0 + 0.142);
    m.rod("fitting", [X0 + 0.14, y, 0], [X0 + 0.24, y, 0], 0.032, 6);
    m.rod("steel", [X0 + 0.22, y, 0.02], [X0 + 0.22, y - 0.01, -0.32], 0.017, 6);
    m.rod("steel", [X0 + 0.19, y + 0.02, 0], [X0 + 0.19, y - 0.36, 0.09], 0.017, 6);
    // the door's handrail and the top lamp iron
    const rail = y + 0.45;
    m.rod("fitting", [X0 + 0.16, rail, -0.46], [X0 + 0.16, rail, 0.46], 0.023, 6);
    for (const z of [-0.36, 0.36]) m.rod("fitting", [X0 + 0.02, rail, z], [X0 + 0.165, rail, z], 0.024, 6);
    t.box("fitting", x0 - 0.1, x0 - 0.115, y + 0.5, y + 0.66, -0.03, 0.03);
    t.box("fitting", x0 - 0.04, x0 - 0.115, y + 0.49, y + 0.515, -0.03, 0.03);
  });
  m.scope("number plate", () => {
    // white figures in a raised rim, over the dart
    const f = x0 - 0.13;
    const yc = y + 0.225;
    t.box("fitting", f + 0.03, f - 0.012, yc - 0.092, yc + 0.092, -0.3, 0.3);
    t.box("door", f, f - 0.016, yc - 0.08, yc + 0.08, -0.288, 0.288);
    endText(t, "white", 1, NUMBER, f - 0.02, 0, yc - 0.058, 0.116, 0.07, 0.026, 0.024);
    // the shed plate 26D (Bury) and SC, self-cleaning
    const p = x0 - 0.105;
    const oval = (a: number, b: number): Ring => ngon(12, 1, 0, 0, 0).map(([u, v]) => [u * a, y - 0.505 + v * b]);
    hoop(t, "white", p + 0.05, oval(0.112, 0.082), p, oval(0.112, 0.082), true);
    hoop(t, "door", p + 0.02, oval(0.1, 0.071), p - 0.004, oval(0.1, 0.071), true);
    endText(t, "white", 1, "26", p - 0.008, 0, y - 0.502, 0.05, 0.036, 0.016, 0.012);
    endText(t, "white", 1, "D", p - 0.008, 0, y - 0.563, 0.045, 0.034, 0.016, 0.012);
    endText(t, "white", 1, "SC", p + 0.012, 0, y - 0.66, 0.05, 0.034, 0.018, 0.012);
  });
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    for (let i = 0; i + 1 < BARREL.length; i++) {
      const [a, b] = [BARREL[i]!, BARREL[i + 1]!];
      hoop(t, "paint", a.x, round(a.y, a.r), b.x, round(b.y, b.r));
    }
  });
  m.scope("firebox", () => {
    // the barrel's last ring flared out into the square shoulders, then the firebox to the cab
    const last = BARREL[BARREL.length - 1]!;
    const [a, b] = [round(last.y, last.r), belpaire()];
    const steps = [[0, 0], [0.4, 0.12], [0.72, 0.45], [0.92, 0.88], [1, 1]] as const;
    const at = (k: number) => last.x + k * (FIREBOX[0] - last.x);
    for (let i = 0; i + 1 < steps.length; i++) hoop(t, "paint", at(steps[i]![0]), mix(a, b, steps[i]![1]), at(steps[i + 1]![0]), mix(a, b, steps[i + 1]![1]));
    hoop(t, "paint", FIREBOX[0], b, FIREBOX[1], b);
    // washout plugs along the flank, inspection doors on the shoulder
    for (const s of [-1, 1]) {
      for (const x of [8.0, 8.45, 8.9, 9.35, 9.75]) sheet(t, "inside", s, ngon(6, 0.04, 0, x, 3.08) as Pt[], 0.956);
      for (const x of [8.2, 9.5]) turned(t, "black", x, s * 0.66, [[0.075, 3.72], [0.06, 3.81]], 8, 0.05);
    }
  });
  m.scope("boiler bands", () => {
    const ring = (x: number, g: number): Ring => { const b = barrelAt(x); return round(b.y, b.r + g); };
    for (const x of [3.555, 4.8, 6.2, 7.3]) band(t, x, ring);
    band(t, 10.05, (_, g) => belpaire(g));
  });
}

function mountings(t: Steam): void {
  const m = t.m;
  m.scope("chimney", () => {
    // Stanier's short chimney: a wide flared foot, a waist, a lip under the capuchon's rim
    const { x, top } = CHIMNEY;
    const crown = SMOKEBOX.y + SMOKEBOX.r;
    m.emit("smoke", [t.X(x), top, 0], 0.22);
    turned(t, "smokebox", x, 0, [[0.43, crown - 0.13], [0.35, crown - 0.02], [0.29, crown + 0.05], [0.268, crown + 0.13], [0.275, crown + 0.255], [0.345, top - 0.055], [0.345, top - 0.03], [0.285, top]], 18);
    t.cylY("coal", x, 0, top - 0.02, top + 0.003, 0.22, 12);
  });
  m.scope("dome", () => {
    const b = barrelAt(DOME.x);
    const c = b.y + b.r;
    turned(t, "trim", DOME.x, 0, [[0.44, c - 0.16], [0.36, c - 0.03], [0.32, c + 0.07], [0.29, c + 0.15], [0.2, DOME.top - 0.02], [0.08, DOME.top]], 20, 0.34);
  });
  m.scope("top feed", () => {
    // the clack box's casing on the crown ahead of the dome, an arm down each flank and the clad pipe to the board
    const b = barrelAt(FEED);
    const c = b.y + b.r;
    const sec = (w: number, h: number): Ring => [[-w - 0.05, c - 0.08], [w + 0.05, c - 0.08], [w, c + h * 0.7], [w * 0.7, c + h], [-w * 0.7, c + h], [-w, c + h * 0.7]];
    hoop(t, "trim", 5.36, sec(0.12, 0.03), 5.56, sec(0.21, 0.19), true);
    hoop(t, "trim", 5.56, sec(0.21, 0.19), 6.22, sec(0.24, 0.215), true);
    t.box("fitting", 5.62, 5.98, c + 0.17, c + 0.235, -0.12, 0.12);
    for (const s of [-1, 1]) {
      const on = (deg: number, off: number): Vec3 => { const a = (deg * Math.PI) / 180; return [t.X(6.1), b.y + (b.r + 0.008 + off) * Math.sin(a), s * (b.r + 0.008 + off) * Math.cos(a)]; };
      pipe(m, "trim", [on(80, 0.13), on(69, 0.13), on(58, 0.07), on(44, 0.035), on(12, 0.02), on(-34, 0.02)], [0.09, 0.1, 0.095, 0.07, 0.05, 0.05], 6);
      // the copper delivery pipe back along the board to the injectors
      const P = (x: number, h: number, z: number): Vec3 => [t.X(x), h, s * z];
      pipe(m, "copper", [P(6.1, 2.24, 0.78), P(6.12, 2.12, 0.9), P(6.25, 2.09, 1.0), P(7.0, 2.06, 1.06), P(9.95, 2.05, 1.06)], 0.028, 5);
    }
  });
  m.scope("safety valves", () => {
    for (const x of [8.98, 9.27]) turned(t, "black", x, 0, [[0.1, 3.8], [0.1, 3.84], [0.075, 3.85], [0.075, 3.925], [0.09, 3.945]], 8);
    turned(t, "brass", 9.85, 0.35, [[0.035, 3.78], [0.045, 3.93]], 6);
  });
  m.scope("handrails", () => {
    const y = 3.19;
    for (const s of [-1, 1]) {
      m.rod("fitting", [t.X(1.56), y, s * 0.99], [t.X(CAB[0]), y, s * 0.99], 0.021, 6);
      for (const x of [1.85, 3.15, 4.65, 6.35]) {
        const z = Math.sqrt(barrelAt(x).r ** 2 - (y - 0.04 - barrelAt(x).y) ** 2) - 0.03;
        m.rod("fitting", [t.X(x), y - 0.04, s * z], [t.X(x), y, s * 0.99], 0.02, 5);
      }
      for (const x of [8.2, 9.6]) m.rod("fitting", [t.X(x), y, s * 0.94], [t.X(x), y, s * 0.99], 0.022, 5);
    }
  });
  m.scope("steam pipes", () => {
    // straight casings out of the smokebox's flanks, down and out to the cylinders
    for (const s of [-1, 1]) {
      const ring = (x: number, z: number, a: number, b: number): Ring => Array.from({ length: 12 }, (_, i) => { const q = (i / 12) * Math.PI * 2; return [t.X(x) + a * Math.cos(q), s * z - b * Math.sin(q)] as [number, number]; });
      m.loft("casing", ring(2.6, 1.1, 0.165, 0.115), RB - 0.01, ring(2.47, 0.8, 0.16, 0.15), 2.72, false);
      m.loft("casing", ring(2.47, 0.8, 0.16, 0.15), 2.72, ring(2.45, 0.7, 0.1, 0.12), 2.86, true);
    }
  });
  m.scope("ejector pipe", () => {
    // the exhaust pipe along the driver's side, into the smokebox over the steam pipe
    pipe(m, "fitting", [[t.X(2.25), 2.72, -0.8], [t.X(2.32), 2.72, -0.97], [t.X(2.45), 2.72, -1.02], [t.X(9.6), 2.7, -1.02]], [0.05, 0.055, 0.05, 0.05], 8);
    t.box("brass", 9.6, 9.8, 2.6, 2.8, -1.09, -0.94);
    pipe(m, "fitting", [[t.X(9.72), 2.62, -1.03], [t.X(9.78), 2.35, -1.06], [t.X(9.85), RB, -1.06]], 0.035, 6);
    for (const x of [4.75, 7.6]) t.box("fitting", x, x + 0.05, 2.64, 2.78, -1.08, -0.86);
    // the reversing rod from the cab down to the board
    m.slab("steel", [[t.X(10.12), 2.46, -1.1], [t.X(10.12), 2.37, -1.1], [t.X(7.0), 1.98, -1.1], [t.X(7.0), 2.05, -1.1]], [0, 0, 0.03]);
    t.box("black", 8.85, 8.93, RB - 0.01, 2.27, -1.13, -1.06);
  });
  m.scope("board fittings", () => {
    for (const s of [-1, 1]) {
      // two sand fillers leaning out over the board, the smokebox's oil atomiser
      for (const x of [4.45, 5.5]) {
        const c = 2.785 - 0.72;
        t.sideBox("black", s, x, x + 0.34, RB - 0.01, c + 0.13, 0.82, 1.06);
        const [a, b]: Vec3[] = [[t.X(x + 0.17), 2.1, s * 0.98], [t.X(x + 0.15), 2.3, s * 1.16]];
        m.rod("black", a!, b!, 0.085, 8);
      }
      t.sideBox("fitting", s, 2.0, 2.22, RB - 0.01, 2.13, 0.98, 1.12);
      t.sideBox("brass", s, 2.05, 2.17, 2.125, 2.165, 1.02, 1.08);
    }
    // the ribbed box before the cab on the right
    {
      const s = 1;
      t.sideBox("black", s, 9.5, 10.1, RB - 0.01, 2.36, 1.0, 1.24);
      for (const y of [2.12, 2.24]) t.sideBox("fitting", s, 9.49, 10.094, y - 0.008, y + 0.008, 1.01, 1.25);
    }
    // the two mechanical lubricators on the right
    for (const x of [7.15, 7.72]) {
      t.box("black", x, x + 0.4, RB - 0.01, 2.27, 1.02, 1.22);
      t.box("fitting", x - 0.01, x + 0.41, 2.26, 2.285, 1.01, 1.23);
      const [z0, z1] = [1.21, 1.27];
      t.cylZ("fitting", x + 0.32, 2.15, z0, z1, 0.075, 8);
    }
  });
  // the frames' stretchers and ashpan between the wheels: no daylight under the boiler
  t.box("frame", 3.3, 7.5, 1.35, 1.96, -0.51, 0.51);
  t.box("frame", 7.62, 9.58, 0.5, 1.96, -0.51, 0.51);
  t.box("frame", 3.95, 4.65, 0.62, 1.36, -0.51, 0.51);
}

/** The front platform between its sloping plates, the casing over the bogie, the lined valance, steps, guard irons and the bogie's frame. */
function platform(t: Steam): void {
  const m = t.m;
  m.scope("valance", () => {
    for (const s of [-1, 1]) {
      const z = HALF - 0.004;
      for (let i = 0; i + 1 < VALANCE.length; i++) {
        const [[a, b], [c, d]] = [VALANCE[i]!, VALANCE[i + 1]!];
        const P = ([x, y]: Pt, dz = 0): Vec3 => [t.X(x), y, s * (z - dz)];
        m.facets("paint", [P(a), P(c), P(d), P(a), P(d), P(b)], [0, 0, s]);
        m.facets("black", [P(a, 0.02), P(c, 0.02), P(d, 0.02), P(a, 0.02), P(d, 0.02), P(b, 0.02)], [0, 0, -s]);
        // its lower edge, bright with the cream line
        const q = [P(b), P(d), P(d, 0.02), P(b, 0.02)];
        m.facets("paint", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [t.X(b[0] + d[0]) - t.X(a[0] + c[0]), b[1] + d[1] - a[1] - c[1], 0]);
      }
      t.sideBox("black", s, BEAM + 0.012, BEAM + 0.05, 1.17, FP - 0.004, HALF - 0.026, HALF - 0.006);
      t.sideBox("black", s, 11.62, 11.66, 1.206, 1.294, HALF - 0.026, HALF - 0.006);
      const at = (k: number): Pt[] => VALANCE.slice(1).map(([a, b]): Pt => [b[0] + k * (a[0] - b[0]), b[1] + k * (a[1] - b[1])]);
      line(t, "cream", s, at(0.12), HALF, 0.02);
      line(t, "redLine", s, at(0.52), HALF, 0.012);
    }
  });
  m.scope("front plates", () => {
    // the sloping plates that carry the smokebox, outside them the steps on the curved sheet
    for (const s of [-1, 1]) {
      const z = s > 0 ? 0.655 : -0.655;
      m.slab("smokebox", ([[1.6, RB + 0.01], [1.4, RB + 0.01], [0.66, 1.49], [0.6, 1.42], [0.57, FP - 0.01], [1.6, FP - 0.01]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, z]), [0, 0, -s * 0.025]);
      t.sideBox("fitting", s, 1.41, 1.52, 1.755, 1.77, 0.87, 1.14);
      t.sideBox("black", s, 1.495, 1.518, 1.76, 1.84, 0.87, 1.14);
      for (const d of [0.74, 1.0, 1.26]) t.sideBox("fitting", s, 1.51, 1.525, 1.93, 1.955, d - 0.012, d + 0.012);
      // the grab handle and the lamp iron beside it
      pipe(m, "fitting", [[t.X(0.72), FP, s * 0.79], [t.X(0.72), FP + 0.09, s * 0.79], [t.X(0.9), FP + 0.09, s * 0.79], [t.X(0.9), FP, s * 0.79]], 0.012, 4);
      t.sideBox("fitting", s, 0.57, 0.585, FP - 0.01, FP + 0.2, 0.68, 0.74);
    }
    t.box("fitting", 0.57, 0.585, FP - 0.01, FP + 0.2, -0.03, 0.03);
  });
  m.scope("front casing", () => {
    const sec: Ring = ([[1.95, FP - 0.02], [1.02, FP - 0.02], [1.04, 1.52], [1.08, 1.62], [1.17, 1.69], [1.32, 1.715], [1.95, 1.715]] as Pt[]).map(([x, y]) => [t.X(x), y]);
    m.sweep("platform", "z", sec, -0.628, sec, 0.628);
    for (const s of [-1, 1]) t.box("fitting", 1.01, 1.03, 1.4, 1.52, s * 0.18 - 0.02, s * 0.18 + 0.02);
  });
  m.scope("front frames", () => { for (const s of [-1, 1]) t.sideFrame("frame", s, 0.56, 1.98, 0.72, FP - 0.05, 0.522, 0.598); });
  m.scope("front steps", () => {
    for (const s of [-1, 1]) {
      t.sideBox("black", s, 0.66, 1.05, 0.434, FP - 0.05, 1.17, 1.195);
      for (const y of [0.46, 0.89]) t.sideBox("fitting", s, 0.63, 1.08, y - 0.03, y, 1.04, 1.34);
      m.rod("black", [t.X(0.85), 1.2, s * 0.6], [t.X(0.85), 0.62, s * 1.18], 0.02, 6);
    }
  });
  m.scope("guard irons", () => {
    for (const s of [-1, 1]) {
      for (const [a, b] of [[[0.72, 1.0], [0.74, 0.48]], [[0.74, 0.5], [0.83, 0.3]], [[0.83, 0.32], [0.83, 0.09]]] as const) {
        const q: Ring = [[t.X(a[0] - 0.035), a[1]], [t.X(a[0] + 0.035), a[1]], [t.X(b[0] + 0.035), b[1]], [t.X(b[0] - 0.035), b[1]]];
        m.sweep("black", "z", q, s * 0.74 - 0.03, q, s * 0.74 + 0.03);
      }
    }
    // the warning system's guard plate behind the coupling
    t.box("black", 0.62, 0.64, 0.4, 0.95, -0.27, 0.27);
    t.box("black", 0.6, 0.7, 0.34, 0.41, -0.2, 0.2);
  });
  m.scope("bogie frame", () => {
    // the plate frame inside the bogie's wheels, its springs and side bearers
    for (const s of [-1, 1]) {
      const z = s * 0.63;
      m.slab("black", ([[1.1, 0.36], [3.98, 0.36], [3.98, 0.62], [3.3, 0.7], [2.95, 0.86], [2.13, 0.86], [1.78, 0.7], [1.1, 0.62]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, z]), [0, 0, -s * 0.04]);
      t.sideBox("frame", s, 2.0, 3.08, 0.52, 0.66, 0.62, 0.8);
      t.sideBox("fitting", s, 2.12, 2.96, 0.655, 0.7, 0.63, 0.78);
    }
    t.box("frame", 2.1, 2.98, 0.45, 1.1, -0.58, 0.58);
    t.box("frame", 0.98, 1.1, 0.4, 0.8, -0.63, 0.63);
  });
  m.scope("front draw gear", () => {
    beam(t, 1, BEAM, 0);
    vacuumHose(t, 1, BEAM, 0.24);
    // the steam heating pipe under the beam
    const X = (d: number) => t.X(BEAM - d);
    pipe(m, "fitting", [[X(0.02), 0.94, -0.42], [X(0.03), 0.74, -0.42]], 0.045, 6);
    pipe(m, "black", [[X(0.03), 0.76, -0.42], [X(0.04), 0.58, -0.44], [X(0.05), 0.48, -0.56], [X(0.03), 0.45, -0.76], [X(-0.06), 0.45, -0.9]], 0.042, 6);
  });
  m.scope("lamps", () => { for (const s of [-1, 1]) lamp(t, 1, BEAM + 0.06, FP - 0.004, s * 0.98); });
}

/** The side-window cab, open at the rear, with the backhead in front. */
function cab(t: Steam): void {
  const m = t.m;
  const [x0, x1] = CAB;
  const T = 0.03;
  m.scope("cab", () => {
    m.scope("sheets", () => {
      for (const s of [-1, 1]) {
        // the lower front corner follows the valance's curve
        panel(t, "paint", s, [[x0, 1.85], [x0, 1.63], [x0 + 0.05, 1.48], [x0 + 0.15, 1.38], [x0 + 0.3, 1.305], [x1, 1.3], [x1, EAVE + 0.02], [x0, EAVE + 0.02]], HALF, T);
        m.rod("fitting", [t.X(x1 + 0.07), 1.35, s * (HALF - 0.05)], [t.X(x1 + 0.07), 2.75, s * (HALF - 0.05)], 0.017, 6);
        for (const y of [1.37, 2.73]) m.rod("fitting", [t.X(x1 - 0.02), y, s * (HALF - 0.05)], [t.X(x1 + 0.075), y, s * (HALF - 0.05)], 0.014, 5);
      }
      const front = mirrored([[HALF - T - 0.002, 1.32], [HALF - T - 0.002, EAVE + 0.01], ...ROOF.slice(1).map(([z, y]): Pt => [z - 0.01, y - 0.045])]);
      t.section("paint", x0 + 0.004, x0 + T, front);
      t.box("black", x0 + 0.05, END - 0.06, 1.31, 1.37, -(HALF - T - 0.004), HALF - T - 0.004);
    });
    m.scope("backhead", () => {
      const wall = mirrored([[HALF - T - 0.006, 1.36], [HALF - T - 0.006, EAVE], ...ROOF.slice(1).map(([z, y]): Pt => [z - 0.015, y - 0.05])]);
      t.section("inside", x0 + T - 0.01, x0 + T + 0.006, wall);
      t.section("black", x0 + T - 0.004, x0 + 0.36, mirrored([[0.6, 1.362], [0.84, 2.3], [0.84, 3.3], [0.66, 3.55], [0, 3.62]]));
      const x = x0 + 0.36;
      t.box("fitting", x - 0.01, x + 0.03, 1.75, 2.1, -0.24, 0.24);
      t.box("steel", x + 0.05, x + 0.08, 2.62, 2.67, -0.42, 0.42);
      for (const z of [0.35, -0.35]) t.m.facets("white", ngon(8, 0.07, 0, z, 3.28).map(([c, y]): Vec3 => [t.X(x + 0.012), y, c]).flatMap((q, i, o) => (i > 0 && i < 7 ? [o[0]!, q, o[i + 1]!] : [])), [-1, 0, 0]);
      for (const z of [-0.24, 0.24]) t.box("brass", x - 0.01, x + 0.05, 2.75, 3.05, z - 0.02, z + 0.02);
      for (const z of [-0.6, 0.6]) t.box("copper", x - 0.01, x + 0.03, 1.5, 3.1, z - 0.02, z + 0.02);
      for (const s of [-1, 1]) t.sideBox("inside", s, 10.8, 11.45, 1.364, 1.95, 0.88, HALF - T - 0.01);
    });
    m.scope("roof", () => {
      const skin = 0.035;
      const f = x0 - 0.05;
      for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
        const [a, b] = [ROOF[i]!, ROOF[i + 1]!];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        // the slope ends over the cab's rear edge, cut back; the arch runs on over the tender's front
        const [ra, rb] = i === 0 ? [x1 + 0.05, x1 - 0.16] : [END - 0.03, END - 0.03];
        m.slab("roof", [[t.X(f), a[1], s * a[0]], [t.X(ra), a[1], s * a[0]], [t.X(rb), b[1], s * b[0]], [t.X(f), b[1], s * b[0]]], [0, -n[1] * skin, -s * n[0] * skin]);
      }
      // the rain strips over the slope, the roof's lengthwise seam, the ventilator
      for (const s of [-1, 1]) m.slab("fitting", [[t.X(f + 0.02), 3.625, s * 0.985], [t.X(END - 0.05), 3.625, s * 0.985], [t.X(END - 0.05), 3.665, s * 0.955], [t.X(f + 0.02), 3.665, s * 0.955]], [0, -0.02, -s * 0.025]);
      t.box("fitting", 10.65, 11.25, 3.88, 3.915, -0.3, 0.3);
    });
    m.scope("windows", () => {
      for (const s of [-1, 1]) {
        for (const [a, b] of PANES) {
          panel(t, "fitting", s, rounded(a - 0.03, b + 0.03, SILL - 0.03, HEAD + 0.03, 0.06, 1), HALF + 0.008);
          panel(t, "glass", s, [[a, SILL], [b, SILL], [b, HEAD], [a, HEAD]], HALF + 0.012);
          // seen from the footplate
          m.slab("glass", ([[a, SILL], [b, SILL], [b, HEAD], [a, HEAD]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * (HALF - T - 0.006)]), [0, 0, s * 0.012]);
        }
        t.sideBox("fitting", s, PANES[0][0] - 0.05, PANES[1][1] + 0.05, SILL - 0.05, SILL - 0.03, HALF - 0.002, HALF + 0.03);
        // the tall front lights beside the firebox, their heads sloping with the roof
        const g: Pt[] = [[1.0, 2.74], [1.23, 2.74], [1.23, 3.24], [1.0, 3.45]];
        const c = [1.115, 3.05];
        m.slab("fitting", g.map(([z, y]): Vec3 => [t.X(x0) + 0.006, c[1]! + (y - c[1]!) * 1.08, s * (c[0]! + (z - c[0]!) * 1.22)]), [-0.02, 0, 0]);
        m.slab("glass", g.map(([z, y]): Vec3 => [t.X(x0) + 0.012, y, s * z]), [-0.02, 0, 0]);
      }
    });
    m.scope("lining and number", () => {
      for (const s of [-1, 1]) {
        const p = rounded(10.23, 11.54, 1.45, 2.44, 0.1);
        line(t, "cream", s, p, HALF + 0.004, 0.022, { closed: true });
        line(t, "redLine", s, p, HALF + 0.004, 0.012, { closed: true, shift: 0.035 });
        sideText(t, "figure", s, NUMBER, 10.885, 2.0, 0.2, 0.125, 0.052, HALF + 0.005, 0.038);
        sideText(t, "figure", s, "5MT", 10.885, 2.28, 0.055, 0.035, 0.016, HALF + 0.005, 0.011);
      }
    });
    m.scope("cab steps", () => {
      for (const s of [-1, 1]) {
        t.sideBox("black", s, 11.22, 11.6, 0.352, 1.25, 1.14, 1.165);
        for (const y of [0.38, 0.83]) t.sideBox("fitting", s, 11.19, 11.63, y - 0.032, y, 1.1, 1.35);
        // the injector and its pipes under the footplate
        t.sideBox("black", s, 10.45, 10.75, 0.78, 1.0, 0.95, 1.15);
        const P = (x: number, h: number, z: number): Vec3 => [t.X(x), h, s * z];
        pipe(m, "copper", [P(10.35, 1.2, 1.0), P(10.4, 0.92, 1.05), P(10.75, 0.88, 1.05), P(11.1, 0.7, 1.05), P(11.9, 0.62, 1.0)], 0.035, 5);
        pipe(m, "copper", [P(10.6, 0.8, 1.05), P(10.62, 0.5, 1.05), P(10.7, 0.32, 1.05)], 0.028, 5);
      }
      t.box("frame", 9.58, END - 0.05, 0.75, 1.32, -0.9, 0.9);
    });
  });
  m.scope("drawbar", () => t.box("frame", END - 0.06, END, 0.85, 1.05, -0.15, 0.15));
}

/** The outside cylinders over the bogie, their steam chests, the slide bars' crosshead at mid-stroke 4.06 m back. */
const CYL = [2.0, 3.32] as const;
const CASING = [2.13, 3.05] as const;

/** The slab-sided lagging round cylinder and steam chest, the chest's covers, the expansion link's bracket and the brake gear, on the engine's own turning unit. */
function dressing(m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }): void {
  const X = (x: number) => c.x1 + CYL[0] - x;
  const R = (z: number, y: number): [number, number] => [s * z, y];
  const [a, b] = CASING;
  const sec: Ring = [R(0.6, 0.86), R(1.02, 0.83), R(1.18, 0.88), R(1.27, 0.99), R(1.3, 1.13), R(1.3, 1.68), R(1.27, 1.79), R(1.18, 1.86), R(0.6, 1.86)];
  m.sweep("paint", "x", sec, X(b), sec, X(a));
  // the lined bands at its two ends
  const strip = (mt: string, x: number, w: number, off: number) => {
    const n = sec.length;
    for (let i = 1; i + 2 < n; i++) {
      const [p, q] = [sec[i]!, sec[i + 1]!];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const o: Pt = [(s * (q[1] - p[1])) / l, (-s * (q[0] - p[0])) / l];
      const P = (e: [number, number], dx: number): Vec3 => [X(x + dx), e[1] + o[1] * off, e[0] + o[0] * off];
      m.facets(mt, [P(p, 0), P(q, 0), P(q, w), P(p, 0), P(q, w), P(p, w)], [0, o[1], o[0]]);
    }
  };
  strip("redLine", a + 0.035, 0.014, 0.004);
  strip("redLine", b - 0.05, 0.014, 0.004);
  // the inspection cover on the slab side
  const cover = ngon(10, 0.1, 0, X((a + b) / 2), 1.52).map(([x, y]): Vec3 => [x, y, s * 1.304]);
  m.facets("frame", cover.slice(2).flatMap((q, i) => [cover[0]!, cover[i + 1]!, q]), [0, 0, s]);
  // the cylinder's covers: a bossed plate ahead, the gland behind
  m.sweep("smokebox", "x", ngon(12, 0.22, 0, c.z, c.y), X(CYL[0]) - 0.01, ngon(12, 0.18, 0, c.z, c.y), X(CYL[0]) + 0.05);
  m.rod("brass", [X(CYL[0]), c.y - 0.12, s * 1.16], [X(CYL[0]) + 0.09, c.y - 0.12, s * 1.16], 0.045, 6);
  const vy = c.y + c.r + 0.17;
  m.sweep("smokebox", "x", ngon(10, 0.14, 0, c.z, vy), X(1.93), ngon(10, 0.14, 0, c.z, vy), X(2.08));
  m.rod("fitting", [X(1.92), vy, c.z], [X(1.78), vy, c.z], 0.05, 6);
  m.sweep("smokebox", "x", ngon(10, 0.13, 0, c.z, vy), X(3.32), ngon(10, 0.15, 0, c.z, vy), X(3.2));
  // the drain cocks' pipes forward under the cylinder
  for (const [k, x] of [[0, 2.2], [1, 2.98]] as const) pipe(m, "copper", [[X(x), 0.86, s * 1.12], [X(x), 0.78 - k * 0.012, s * 1.13], [X(x - 0.07), 0.74 - k * 0.014, s * 1.13], [X(1.98), 0.7 - k * 0.022, s * (1.13 + k * 0.012)]], 0.013, 3);
  // the link's bracket: a slotted girder under the board with a round cover over the trunnion
  const B = (x: number, y: number, z = 1.24): Vec3 => [X(x), y, s * z];
  const T = TRUNNION;
  const plate = (mt: string, o: Pt[], z = 1.24, d = 0.03) => m.slab(mt, o.map(([x, y]) => B(x, y, z)), [0, 0, -s * d]);
  plate("strap", [[5.42, 1.89], [6.72, 1.89], [6.72, 1.86], [5.42, 1.86]]);
  plate("strap", [[5.42, 1.755], [6.72, 1.755], [6.72, 1.72], [5.42, 1.72]]);
  for (const x of [5.42, 5.76, 6.27, 6.62]) plate("strap", [[x, 1.861], [x + 0.1, 1.861], [x + 0.1, 1.754], [x, 1.754]]);
  plate("strap", [[T.x - 0.34, 1.73], [T.x + 0.34, 1.73], [T.x + 0.17, 1.66], [T.x + 0.13, 1.54], [T.x + 0.07, 1.45], [T.x - 0.07, 1.45], [T.x - 0.13, 1.54], [T.x - 0.17, 1.66]], 1.239);
  m.sweep("steel", "z", ngon(10, 0.095, 0, X(T.x), T.y), s * 1.235, ngon(10, 0.085, 0, X(T.x), T.y), s * 1.262);
  for (const x of [5.42, 6.64]) m.slab("strap", [B(x, 1.89), B(x, 1.73), B(x, 1.73, 0.62), B(x, 1.89, 0.62)], [-0.06, 0, 0]);
  // the lifting arm behind the link
  m.slab("steel", [B(T.x + 0.08, 1.62, 1.2), B(T.x + 0.08, 1.52, 1.2), B(T.x + 0.4, 1.46, 1.2), B(T.x + 0.46, 1.5, 1.2), B(T.x + 0.4, 1.56, 1.2)], [0, 0, -s * 0.03]);
  // the brake: a hanger with its block ahead of every driver, the pull rod low down
  for (const x of COUPLED) {
    const h = x - 1.02;
    m.slab("black", [[X(h - 0.03), 1.32, s * 0.78], [X(h + 0.03), 1.32, s * 0.78], [X(h + 0.03), 0.42, s * 0.78], [X(h - 0.03), 0.42, s * 0.78]], [0, 0, -s * 0.05]);
    m.slab("fitting", [[X(h + 0.0), 1.12, s * 0.8], [X(h + 0.13), 1.12, s * 0.8], [X(h + 0.085), 0.9, s * 0.8], [X(h + 0.13), 0.68, s * 0.8], [X(h), 0.68, s * 0.8]], [0, 0, -s * 0.09]);
  }
  m.rod("black", [X(COUPLED[0]! - 1.02), 0.42, s * 0.62], [X(COUPLED[2]! - 1.02), 0.42, s * 0.62], 0.022, 6);
}

const TRUNNION = { x: 6.02, y: 1.58 };

function engine(): LocoSpec {
  return {
    title: "LMS Black Five",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    runningBoard: { profile: BOARD, half: HALF - 0.026, valance: 0, mat: "platform" },
    frame: { x0: 1.98, x1: 11.9, top: RB - 0.06 },
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: LEAD_D, spokes: 10 })),
        ...COUPLED.map((x) => ({ x, d: DRIVER_D, spokes: 18 })),
      ],
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: CYL[0], x1: CYL[1], y: 1.15, r: 0.265 }, crank: 0.3556, phase: 1.2, valveGear: true, trunnion: TRUNNION }],
      leanWheels: true,
      cylinderZ: 1.03, reference: 3, wheelMaterial: "wheel", cylinderMat: "smokebox", cylinderCoverMat: "smokebox",
      cylinderDressing: dressing,
    },
    extras: (t) => {
      smokebox(t);
      boiler(t);
      mountings(t);
      platform(t);
      cab(t);
    },
  };
}

// --- the 4000 gallon tender ------------------------------------------------------------------------

const T_END = TOTAL - END;
const T_AXLES = [13.17, 15.456, 17.742].map((x) => x - END);
const TENDER_D = 1.295;
const T_BEAM = T_END - BEAM;
const TANK = [0.15, T_BEAM + 0.01] as const;
const T_FOOT = 1.3;
/** The tank's top behind the coal, and the front corner's. */
const T_LOW = 2.79;
/** The turned-in top of the side: (half width, height) from the upright side up, and its front and rear edge at each. */
const TURN: Array<{ z: number; y: number; a: number; b: number }> = [
  { z: HALF, y: 3.15, a: 0.62, b: 5.47 }, { z: 1.285, y: 3.26, a: 0.64, b: 5.44 }, { z: 1.2, y: 3.375, a: 0.7, b: 5.36 }, { z: 1.03, y: 3.48, a: 0.78, b: 5.2 },
];
const FRONT_CURVE: Pt[] = [[0.15, T_LOW], [0.32, 2.82], [0.46, 2.9], [0.56, 3.02], [0.62, 3.15]];
const REAR_CURVE: Pt[] = [[5.47, 3.15], [5.52, 3.02], [5.61, 2.9], [5.75, 2.82], [5.95, T_LOW]];
/** The arched plates that close the coal space, right half. */
const ARCH: Pt[] = [[1.28, T_LOW - 0.02], [1.27, 3.27], [1.18, 3.39], [1.02, 3.49], [0.78, 3.63], [0.5, 3.75], [0.25, 3.8], [0, 3.815]];
/** The heap in the coal space. */
const COAL = { x0: 0.6, x1: 5.2, y: 3.2, half: 1.1, rise: 0.4 };

/** The British Railways crest of 1950: the lion over the wheel, the lettered band across it. */
export function crest(t: Steam, s: number, x: number, z: number): void {
  // drawn facing forward: u forward from the wheel's centre, v up
  const Y = 2.14;
  const at = (o: readonly Pt[]): Pt[] => o.map(([u, v]) => [x - u, Y + v]);
  const put = (mt: string, o: readonly Pt[], k: number) => sheet(t, mt, s, at(o), z + k * 0.002);
  const disc = (r: number): Pt[] => ngon(16, r, 0, 0, 0) as Pt[];
  put("white", disc(0.19), 0);
  put("crestRed", disc(0.174), 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.39;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    put("white", ([[-1, -1], [-1, 1], [1, 1], [1, -1]] as Pt[]).map(([e, f]): Pt => [0.165 * e * c - 0.006 * f * d, 0.165 * e * d + 0.006 * f * c]), 2 + i * 0.25);
  }
  put("white", [[-0.34, -0.066], [0.34, -0.066], [0.34, 0.066], [-0.34, 0.066]], 3.5);
  put("black", [[-0.322, -0.05], [0.322, -0.05], [0.322, 0.05], [-0.322, 0.05]], 4.5);
  sideText(t, "white", s, "BRITISH RAILWAYS", x, Y - 0.03, 0.06, 0.0275, 0.0115, z + 0.011, 0.0075);
  const gold: Pt[][] = [
    [[0.3, 0.066], [0.21, 0.066], [0.05, 0.215], [0.18, 0.25]], // the fore leg
    [[-0.225, 0.066], [-0.325, 0.066], [-0.3, 0.14], [-0.255, 0.24], [-0.1, 0.225]], // the hind leg
    [[0.185, 0.24], [0.05, 0.215], [-0.1, 0.22], [-0.26, 0.234], [-0.15, 0.285], [0.025, 0.305], [0.185, 0.28]],
    [[0.19, 0.27], [0.02, 0.29], [0.025, 0.44], [0.165, 0.44]], // the mane
    [[0.195, 0.425], [0.02, 0.425], [0.045, 0.465], [0.1, 0.485], [0.16, 0.47], [0.195, 0.445]], // the head
  ];
  gold.forEach((o, i) => put("crestGold", o, 6 + (i % 2) * 0.5));
  // the tail curled over its back
  line(t, "crestGold", s, at([[-0.24, 0.24], [-0.29, 0.32], [-0.275, 0.4], [-0.19, 0.453], [-0.09, 0.46], [-0.02, 0.435], [-0.05, 0.395], [-0.16, 0.345]]), z + 0.015, 0.02);
}

function tenderExtras(t: Steam): void {
  const m = t.m;
  m.scope("tank", () => {
    t.box("paint", TANK[0], TANK[1], T_FOOT, T_LOW, -HALF, HALF);
    // the angle along its foot
    t.box("fitting", TANK[0] - 0.02, TANK[1] + 0.02, T_FOOT - 0.03, T_FOOT + 0.012, -(HALF + 0.022), HALF + 0.022);
  });
  m.scope("side sheets", () => {
    const T = 0.024;
    for (const s of [-1, 1]) {
      const y0 = T_LOW - 0.012;
      panel(t, "paint", s, [[0.62, y0], [5.47, y0], [5.47, 3.15], [0.62, 3.15]], HALF, T);
      // the hollow curves at the two ends, down to the tank's top
      for (const c of [FRONT_CURVE, REAR_CURVE]) for (let i = 0; i + 1 < c.length; i++) {
        const [p, q] = [c[i]!, c[i + 1]!];
        panel(t, "paint", s, [[p[0], y0], [q[0], y0], q, p].filter((e, k, all) => Math.abs(e[0] - all[(k + 1) % all.length]![0]) + Math.abs(e[1] - all[(k + 1) % all.length]![1]) > 1e-6) as Pt[], HALF, T);
      }
      // the top turned in over the coal
      for (let i = 0; i + 1 < TURN.length; i++) {
        const [p, q] = [TURN[i]!, TURN[i + 1]!];
        const l = Math.hypot(q.z - p.z, q.y - p.y);
        const n: Pt = [(q.y - p.y) / l, (p.z - q.z) / l];
        m.slab(i === 0 ? "paint" : "sheen", [[t.X(p.a), p.y, s * p.z], [t.X(p.b), p.y, s * p.z], [t.X(q.b), q.y, s * q.z], [t.X(q.a), q.y, s * q.z]], [0, -n[1] * T, -s * n[0] * T]);
      }
      m.rod("fitting", [t.X(0.78), 3.485, s * 1.03], [t.X(5.2), 3.485, s * 1.03], 0.018, 6);
      line(t, "fitting", s, FRONT_CURVE, HALF + 0.003, 0.03);
      line(t, "fitting", s, REAR_CURVE, HALF + 0.003, 0.03);
      // the grab rails at the two ends
      for (const [x, y1] of [[0.25, 2.62], [6.68, 2.5]] as const) {
        m.rod("fitting", [t.X(x), 1.55, s * (HALF + 0.05)], [t.X(x), y1, s * (HALF + 0.05)], 0.017, 6);
        for (const y of [1.57, y1 - 0.02]) m.rod("fitting", [t.X(x), y, s * (HALF - 0.01)], [t.X(x), y, s * (HALF + 0.05)], 0.015, 5);
      }
    }
  });
  m.scope("coal plates", () => {
    t.section("black", 5.3, 5.33, mirrored(ARCH));
    // the front plate behind the cab, its shovelling opening
    t.section("black", 0.44, 0.47, mirrored(ARCH.map(([z, y]): Pt => [z, y])));
    t.box("inside", 0.425, 0.445, 1.75, 3.2, -0.42, 0.42);
    t.box("inside", TANK[0] - 0.015, TANK[0] + 0.01, 1.42, 2.72, -0.45, 0.45);
    for (const s of [-1, 1]) t.sideBox("black", s, 0.02, TANK[0] + 0.01, 1.4, 2.35, 0.62, 1.16);
  });
  m.scope("tank top", () => {
    // behind the coal: the two vents, the pick-up dome, the filler's lid, the lifting eyes
    for (const s of [-1, 1]) {
      turned(t, "black", 5.62, s * 0.93, [[0.085, T_LOW - 0.01], [0.085, 3.38], [0.13, 3.395], [0.125, 3.42], [0.06, 3.47]], 10);
      t.sideBox("fitting", s, 6.7, 6.72, T_LOW - 0.01, T_LOW + 0.1, 1.06, 1.18);
    }
    turned(t, "black", 5.98, 0.12, [[0.36, T_LOW - 0.01], [0.36, 2.99], [0.32, 3.06], [0.2, 3.1]], 18);
    turned(t, "black", 6.55, -0.3, [[0.24, T_LOW - 0.01], [0.24, 2.84], [0.12, 2.875]], 16);
    pipe(m, "fitting", [[t.X(6.55), 2.86, -0.36], [t.X(6.55), 2.95, -0.34], [t.X(6.55), 2.95, -0.26], [t.X(6.55), 2.86, -0.24]], 0.012, 5);
  });
  m.scope("coal lumps", () => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
      const x = 0.86 + i * 0.49 + (j % 2) * 0.14;
      const z = (j - 2) * 0.4 + (((i * 7 + j * 3) % 5) - 2) * 0.03;
      const a = Math.abs(z) / COAL.half;
      const h = COAL.y + (a <= 0.3 ? COAL.rise : a <= 0.75 ? COAL.rise * (1 - ((a - 0.3) / 0.45) * 0.4) : COAL.rise * 0.6 * (1 - (a - 0.75) / 0.25));
      const r = 0.1 + ((i * 3 + j * 5) % 4) * 0.022;
      m.spire("coalLump", ngon(5, r, (i + j) * 0.7, t.X(x), z), h - 0.05, h + r * 0.3);
    }
  });
  m.scope("lining and crest", () => {
    // the panel follows the side's outline: low at the rear, up the curve, along under the turned-in top
    const p: Pt[] = [[0.75, 1.43], [6.42, 1.43], [6.47, 1.48], [6.47, 2.6], [6.42, 2.65], [5.9, 2.65], [5.7, 2.68], [5.54, 2.76], [5.43, 2.88], [5.37, 3.04], [5.3, 3.1], [0.82, 3.1], [0.76, 3.04], [0.7, 2.9], [0.7, 1.48]];
    for (const s of [-1, 1]) {
      line(t, "cream", s, p, HALF + 0.004, 0.022, { closed: true });
      line(t, "redLine", s, p, HALF + 0.004, 0.012, { closed: true, shift: 0.04 });
      crest(t, s, 3.5, HALF + 0.004);
    }
  });
  m.scope("outside frames", () => {
    // the tank well and stretchers between the wheels
    t.box("frame", 0.3, T_BEAM - 0.05, 0.55, T_FOOT - 0.02, -0.62, 0.62);
    t.box("frame", 0.1, T_BEAM - 0.02, 1.2, T_FOOT - 0.01, -1.0, 1.0);
    for (const s of [-1, 1]) {
      const plate = (o: Pt[]) => panel(t, "frame", s, o, 1.05, 0.035);
      const [y0, y1] = [0.46, T_FOOT - 0.025];
      // one plate with an arched opening between each pair of axles
      const open = 0.36;
      const mids = [(T_AXLES[0]! + T_AXLES[1]!) / 2, (T_AXLES[1]! + T_AXLES[2]!) / 2];
      const edges = [0.3, mids[0]! - open, mids[0]! + open, mids[1]! - open, mids[1]! + open, 6.55];
      for (let i = 0; i < 6; i += 2) plate([[edges[i]!, y0], [edges[i + 1]!, y0], [edges[i + 1]!, y1], [edges[i]!, y1]]);
      for (const c of mids) {
        plate([[c - open, y0], [c + open, y0], [c + open, 0.7], [c - open, 0.7]]);
        plate([[c - open, 0.99], [c + open, 0.99], [c + open, y1], [c - open, y1]]);
        for (const e of [-1, 1]) {
          plate([[c + e * open, 0.99], [c + e * (open - 0.2), 0.99], [c + e * (open - 0.07), 0.93], [c + e * open, 0.82]]);
        }
        t.sideBox("inside", s, c - open - 0.02, c + open + 0.02, 0.6, 1.05, 0.9, 1.0);
      }
      plate([[6.55, 0.9], [T_BEAM - 0.02, 1.0], [T_BEAM - 0.02, y1], [6.55, y1]]);
      for (const x of T_AXLES) {
        // the leaf spring under the footplate: ever shorter leaves down to the buckle, its hangers
        for (let k = 0; k < 5; k++) { const h = 0.47 - k * 0.085; t.sideBox(k % 2 ? "black" : "fitting", s, x - h, x + h, 1.15 - k * 0.042, 1.19 - k * 0.042, 1.06, 1.17 - (k % 2) * 0.006); }
        t.sideBox("fitting", s, x - 0.06, x + 0.06, 0.84, 1.22, 1.05, 1.19);
        for (const e of [-1, 1]) {
          t.sideBox("fitting", s, x + e * 0.44 - 0.025, x + e * 0.44 + 0.025, 0.93, 1.25, 1.05, 1.18);
          // the ribbed horn guides either side of the axle box
          t.sideBox("black", s, x + e * 0.3 - 0.085, x + e * 0.3 + 0.085, 0.5, 0.9, 1.04, 1.12);
          for (const y of [0.52, 0.64, 0.76]) t.sideBox("fitting", s, x + e * 0.3 - 0.095, x + e * 0.3 + 0.095, y, y + 0.022, 1.06, 1.15);
        }
        t.sideBox("black", s, x - 0.18, x + 0.18, 0.43, 0.84, 1.045, 1.23);
        t.sideBox("fitting", s, x - 0.14, x + 0.14, 0.5, 0.73, 1.22, 1.26);
        t.sideBox("fitting", s, x - 0.19, x + 0.19, 0.77, 0.8, 1.06, 1.245);
      }
      // the footsteps at the two ends
      for (const [a, b] of [[0.06, 0.44], [6.35, 6.74]] as const) {
        t.sideBox("black", s, a, b, 0.402, T_FOOT - 0.03, 1.14, 1.165);
        for (const y of [0.43, 0.86]) t.sideBox("fitting", s, a - 0.02, b + 0.02, y - 0.03, y, 1.1, 1.34);
      }
    }
    t.box("frame", 0.02, 0.31, 0.9, T_FOOT - 0.035, -1.0, 1.0);
    t.box("frame", 0, 0.06, 0.86, 1.04, -0.14, 0.14);
  });
  m.scope("rear", () => {
    beam(t, -1, T_BEAM, T_END);
    vacuumHose(t, -1, T_BEAM, -0.24);
    const x = TANK[1];
    // the steps up the tank's back, zigzag on both sides, the lamp irons and the plates
    for (const s of [-1, 1]) for (const [y, z] of [[2.42, 0.93], [2.05, 0.68], [1.68, 0.95]] as const) {
      t.sideBox("fitting", s, x - 0.01, x + 0.11, y - 0.012, y + 0.01, z - 0.16, z + 0.16);
      t.sideBox("black", s, x - 0.006, x + 0.018, y, y + 0.08, z - 0.13, z + 0.13);
    }
    for (const [y, z] of [[1.95, 0], [1.42, 0]] as const) t.box("fitting", x + 0.03, x + 0.045, y, y + 0.17, z - 0.03, z + 0.03);
    t.box("fitting", x - 0.01, x + 0.012, 2.42, 2.57, -0.1, 0.1);
    endText(t, "white", -1, "LMS", x + 0.016, 0, 2.505, 0.04, 0.032, 0.016, 0.009);
    endText(t, "white", -1, "4000", x + 0.016, 0, 2.44, 0.035, 0.026, 0.012, 0.008);
    m.rod("fitting", [t.X(x + 0.05), 1.4, -0.9], [t.X(x + 0.05), 1.4, -0.45], 0.013, 5);
    m.rod("fitting", [t.X(x + 0.05), 1.4, 0.45], [t.X(x + 0.05), 1.4, 0.9], 0.013, 5);
    // the footplate over the beam
    t.box("black", x - 0.02, x + 0.17, T_FOOT - 0.012, T_FOOT + 0.02, -1.26, 1.26);
    for (const s of [-1, 1]) {
      lamp(t, -1, x + 0.18, T_FOOT + 0.02, s * 0.72);
      for (const [a, b] of [[[6.7, 1.0], [6.68, 0.45]], [[6.68, 0.47], [6.6, 0.09]]] as const) {
        const q: Ring = [[t.X(a[0] - 0.035), a[1]], [t.X(a[0] + 0.035), a[1]], [t.X(b[0] + 0.035), b[1]], [t.X(b[0] - 0.035), b[1]]];
        m.sweep("black", "z", q, s * 0.74 - 0.03, q, s * 0.74 + 0.03);
      }
    }
  });
}

function tender(): LocoSpec {
  return {
    title: "LMS Black Five tender",
    palette: { ...PALETTE, sheen: mat("#4a4d52", 0.4) },
    heads: [0, T_END],
    beams: { front: false, rear: false },
    coal: COAL,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: TENDER_D, spokes: 12 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: tenderExtras,
  };
}

/** The Black Five's engine or tender spec, by the `unit` parameter's value. */
export function lmsBlackFiveSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/** The spec its distant model is drawn from: the same outline in the kit's own shapes. */
export function lmsBlackFiveLodSpec(unit: string): LocoSpec {
  const s = lmsBlackFiveSpec(unit);
  if (unit === "tender") {
    return {
      ...s,
      beams: { front: false, y0: 0.86, y1: FP, length: [0.3, BEAM], half: 1.27 },
      frame: { x0: 0.1, x1: T_BEAM - 0.1, top: T_FOOT - 0.01 },
      prisms: [
        { name: "tank", x0: TANK[0], x1: TANK[1], half: [[HALF, T_FOOT], [HALF, T_LOW]] },
        { name: "side sheets", x0: 0.6, x1: 5.45, half: [[HALF, T_LOW], [HALF, 3.2], [1.03, 3.48]] },
        { name: "coal plate", x0: 5.2, x1: 5.33, half: [[1.0, 3.45], [0.5, 3.75], [0, 3.8]] },
      ],
      coal: { ...COAL, y: 3.48, half: 1.0, rise: 0.2 },
    };
  }
  return {
    ...s,
    beams: { rear: false, y0: 0.86, y1: FP, length: [BEAM, 0.3], half: 1.27 },
    boiler: { x0: SMOKEBOX.x0, x1: FIREBOX[0], y: 2.765, r: 0.86, smokebox: SMOKEBOX.x1 - SMOKEBOX.x0 },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.29 },
    domes: [{ x: DOME.x, top: DOME.top, r: 0.29 }],
    runningBoard: { profile: [[BEAM, FP], [1.3, FP], [1.53, RB], [CAB[0], RB]], half: HALF, valance: 0.1 },
    frame: { x0: 0.62, x1: 11.8, top: 1.2 },
    prisms: [{ name: "firebox", x0: FIREBOX[0], x1: CAB[0], half: [[0.9, RB], [0.95, 3.4], [0.6, 3.81]] }],
    cab: { x0: CAB[0], x1: CAB[1], half: [[HALF, 1.28], [HALF, EAVE], [0.9, 3.7]], roofY: EAVE, windows: [{ x0: PANES[0][0], x1: PANES[1][1], y0: SILL, y1: HEAD }] },
    gear: { ...s.gear, engines: [] },
  };
}
