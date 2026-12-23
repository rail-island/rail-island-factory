// The CSD Bam: a second-class trailer coach with twelve windows a side, a door at each end of the side
// where the body draws in, and rounded ends under a roof rounded down on all sides (csdBamEnd.ts).
//
// Drawn from photographs of Bam 5159, 5112 and 5110 (assets/csd-bam/SOURCES.md): one body and six cameras
// solved together (1 to 2 px rms at 1280 px). Real metres, the middle of the car at 0, y over the rail:
//   22.20 m over the buffers; half width 1.5 to |x| 8.38, 1.36 at 9.29, 1.20 at 10.01
//   windows 0.96 m wide, 1.542 m apart, y 2.06..2.88; the ventilators over them y 2.91..3.07
//   doors |x| 9.29..10.01, y 1.11..2.98, their windows 9.41..9.91; handrail 9.18, y 1.11..2.33
//   white line 1.95..2.06; the red's foot 0.94; the grey strip under it from |x| 7.50 into the apron
//   the red belly x -0.9..2.4 on both sides, down to 0.42; bogies 14.80 m apart, 2.80 m wheelbase

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach, type Box, type Opening, type Pt, type Volume } from "./csdCoachParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { BULGE, CORNER, CORNER_DEPTH, CREAM0, EAVES, FOOT, JOIN, JOIN_HALF, RED_FOOT, TIP, TUCK, WHITE0, at, bamEnd } from "./csdBamEnd.ts";
import { LOD_GLASS, lodSideBox } from "./lodKit.ts";
import { bogieParts, coachBody, fitUnit, noseEnd, sideGlass } from "./lodUnits.ts";

export const BAM_NUMBER = { number: "Bam 5159", source: "legible on photo-bam-5159-side-praha-2014.jpg and photo-calm-4-2013-luzna.jpg" } as const;

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
const PALETTE: Record<string, MaterialSpec> = {
  cream: c("#ddd6b4", 0.5),
  creamPanel: c("#d6ceab", 0.55),
  creamSeam: c("#a59c7c", 0.7),
  white: c("#e9e8dc", 0.5),
  red: c("#97132a", 0.42),
  wellRed: c("#6d0f1b", 0.7),
  roof: c("#9ba3a6", 0.6),
  roofRib: c("#7b8387", 0.7),
  apron: c("#a5aaa7", 0.55),
  seam: c("#2b2622", 0.85),
  redSeam: c("#6a0d19", 0.8),
  black: c("#1b1c1d", 0.85),
  glass: { color: "#27313a", metallic: 0.2, roughness: 0.15, glass: true },
  sashGrey: c("#90979a", 0.5),
  marking: c("#e5b63a"),
  plate: c("#d9d8c8", 0.6),
  yellow: c("#e3ae25", 0.6),
  lampRed: { color: "#a3121d", roughness: 0.25, lamp: { role: "tail" } },
  rail: { color: "#b9bdc0", metallic: 0.4, roughness: 0.35 },
  steel: { color: "#74777a", metallic: 0.3, roughness: 0.55 },
  stock: c("#a5aaac", 0.55),
  bufferBlack: c("#2b2d2f", 0.65),
  steelDark: { color: "#45484a", metallic: 0.2, roughness: 0.6 },
  hose: c("#2b2c2e", 0.9),
  bogieFrame: c("#6f7371", 0.75),
  bogieDark: c("#3c3f40", 0.8),
  axleBox: c("#7d8180", 0.7),
  spring: c("#595d5f", 0.65),
  wheel: c("#4a4643", 0.8),
  tank: c("#4d5052", 0.6),
};

/** The source frame's middle (vlakosimdb x 0.05..22.25 over the buffers). */
const C = 11.15;
const SIDE_END = TIP - JOIN;
const RED0 = 0.94;
/** The body's half width by |x|: it draws in over the doors. */
const PLAN: Pt[] = [[0, 1.5], [8.38, 1.5], [9.27, 1.363], [SIDE_END, JOIN_HALF]];
const halfAt = (x: number): number => at(PLAN, Math.abs(x));
/** A side box from real x and heights in the coach builder's x. */
const bx = (u0: number, u1: number, y0: number, y1: number): Box => ({ x0: u0 + C, x1: u1 + C, y0, y1 });

const BODY: Volume = {
  name: "body",
  section: [[-1.5, RED0], [1.5, RED0], [1.5, EAVES], [-1.5, EAVES]],
  plan: [[C - SIDE_END, JOIN_HALF], [C - 9.27, 1.363], [C - 8.38, 1.5], [C + 8.38, 1.5], [C + 9.27, 1.363], [C + SIDE_END, JOIN_HALF]],
  bands: [[RED0, WHITE0, "red"], [WHITE0, CREAM0, "white"], [CREAM0, EAVES, "cream"]],
};
const WINDOWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i): Pt => [(i - 5.5) * 1.542 - 0.48, (i - 5.5) * 1.542 + 0.48]);
const DOOR_Y: Pt = [1.095, 2.995];
const DOORS: Array<{ x: Pt; light: Pt; from: "low" | "high" }> = [{ x: [-10.018, -9.28], light: [-9.92, -9.4], from: "low" }, { x: [9.28, 10.018], light: [9.4, 9.92], from: "high" }];
const SEAM = 0.013;

/** The roof's half section: half width by height, a flat crown between round shoulders. */
const ROOF: Pt[] = [[EAVES, 1.5], [3.19, 1.492], [3.31, 1.45], [3.42, 1.37], [3.51, 1.24], [3.585, 1.06], [3.645, 0.83], [3.69, 0.52], [3.72, 0]];
const CROWN = 3.72;
/** Where the roof starts to round down to the end: the end's rounding is the shoulders' own. */
const DOME = TIP - 1.5;

/** The end's outline in plan from the straight side to the tip: |x|, half width. */
const OUTLINE: Pt[] = [
  [8.38, 1.5], [DOME, 1.4169], [9.27, 1.363], [SIDE_END, JOIN_HALF],
  ...[7, 6, 5, 4, 3, 2, 1, 0].map((i): Pt => { const t = (i * Math.PI) / 16; return [TIP - BULGE - CORNER_DEPTH * (1 - Math.cos(t)) - 0.02, JOIN_HALF - CORNER + CORNER * Math.sin(t)]; }),
  [TIP - 0.02, 0],
];

/** The roof over (|x|, half width) `o` of the outline at the section's point i, `out` off it. */
function roofPoint(e: number, s: number, o: Pt, i: number, out = 0): Vec3 {
  const [y, z] = ROOF[i]!;
  const k = z / 1.5 + (out * 0.8) / 1.5;
  const x = o[0] > DOME ? DOME + (o[0] - DOME) * k : o[0];
  return [e * x, y + out * (1 - z / 1.8), s * o[1] * k];
}
/** The roof outline's half width at |x|. */
function outlineHalf(x: number): number {
  for (let i = 0; i + 1 < OUTLINE.length; i++) {
    const [a, b] = [OUTLINE[i]!, OUTLINE[i + 1]!];
    if (x <= b[0]) return b[1] + ((a[1] - b[1]) * (b[0] - x)) / (b[0] - a[0]);
  }
  return OUTLINE[OUTLINE.length - 1]![1];
}
/** A flat board of outline `ring` (x, z) from y0 to y1, closed all round in either winding. */
const plank = (m: MeshBuilder, mat: string, ring: readonly Pt[], y0: number, y1: number): void => m.slab(mat, ring.map(([x, z]): Vec3 => [x, y1, z]), [0, y0 - y1, 0]);
const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, p: Vec3, q: Vec3, n: Vec3): void => m.facets(mat, [a, b, p, a, p, q], n);

function roof(m: MeshBuilder): void {
  m.scope("roof band", () => {
    for (const s of [-1, 1])
      for (let i = 0; i + 1 < ROOF.length; i++) {
        const [dy, dz] = [ROOF[i + 1]![0] - ROOF[i]![0], ROOF[i]![1] - ROOF[i + 1]![1]];
        const mid = OUTLINE[0]!;
        quad(m, "roof", roofPoint(-1, s, mid, i), roofPoint(1, s, mid, i), roofPoint(1, s, mid, i + 1), roofPoint(-1, s, mid, i + 1), [0, dz, s * dy]);
        for (const e of [-1, 1]) for (let j = 0; j + 1 < OUTLINE.length; j++) {
          const [a, b] = [OUTLINE[j]!, OUTLINE[j + 1]!];
          const l = Math.hypot(b[0] - a[0], a[1] - b[1]);
          quad(m, "roof", roofPoint(e, s, a, i), roofPoint(e, s, b, i), roofPoint(e, s, b, i + 1), roofPoint(e, s, a, i + 1), [(e * dy * (a[1] - b[1])) / l, dz, (s * dy * (b[0] - a[0])) / l]);
        }
      }
  });
  // the riveted straps over the sheets' joints
  m.scope("straps", () => {
    for (let k = -9; k <= 9; k++) {
      // straight across the car, the outermost pair where that plane cuts the rounded end
      const u = k * 1.0333, past = Math.abs(u) - DOME;
      // the strap's height and half width at one point of the roof's section
      const cut = (r: Pt): Pt => {
        if (past <= 0) return [r[0], (r[1] * halfAt(u)) / 1.5];
        if (r[1] === 0) return [3.69 + 0.03 * (1 - (past * 1.5) / ((TIP - DOME) * 0.52)), 0];
        return [r[0], (outlineHalf(DOME + (past * 1.5) / r[1]) * r[1]) / 1.5];
      };
      for (const s of [-1, 1]) for (let i = 0; i + 1 < ROOF.length; i++) {
        const [a, b] = [cut(ROOF[i]!), cut(ROOF[i + 1]!)];
        const q = (dx: number, r: Pt, out: number): Vec3 => [u + dx, r[0] + out * (1 - r[1] / 1.7), s * (r[1] + out * (r[1] / 1.5))];
        const n: Vec3 = [0, a[1] - b[1], s * (b[0] - a[0])];
        quad(m, "roofRib", q(-0.022, a, 0.006), q(0.022, a, 0.006), q(0.022, b, 0.006), q(-0.022, b, 0.006), n);
      }
    }
  });
  // the rain strip over each door and round the corner
  m.scope("rain strips", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) for (let j = 1; j < 7; j++) {
      const [a, b] = [OUTLINE[j]!, OUTLINE[j + 1]!];
      const q = (o: Pt, k: number, y: number): Vec3 => [e * (o[0] + (o[0] > 10 ? 0.02 + (k - 1) * 0.6 : 0)), y, s * o[1] * k];
      const n: Vec3 = [e * (a[1] - b[1]), 0, s * (b[0] - a[0])];
      quad(m, "creamSeam", q(a, 1.03, 3.072), q(b, 1.03, 3.072), q(b, 1.03, 3.1), q(a, 1.03, 3.1), n);
      quad(m, "creamSeam", q(a, 1.03, 3.1), q(b, 1.03, 3.1), q(b, 0.96, 3.115), q(a, 0.96, 3.115), [0, 1, 0]);
      quad(m, "creamSeam", q(a, 1.03, 3.072), q(b, 1.03, 3.072), q(b, 0.96, 3.066), q(a, 0.96, 3.066), [0, -1, 0]);
      if (j === 1) quad(m, "creamSeam", q(a, 1.03, 3.072), q(a, 1.03, 3.1), q(a, 0.96, 3.115), q(a, 0.96, 3.066), [-e, 0, 0]);
      if (j === 6) quad(m, "creamSeam", q(b, 1.03, 3.072), q(b, 1.03, 3.1), q(b, 0.96, 3.115), q(b, 0.96, 3.066), [0, 0, -s]);
    }
  });
}

/** Paint on side s at u metres to the reader's right of the car's middle. */
const onSide = (s: number, u: number, y: number, out = 0.005): Vec3 => [s * u, y, s * (halfAt(u) + out)];
/** Lettering in the paint's yellow on side s, its middle at u. */
function letters(m: MeshBuilder, s: number, text: string, u: number, y: number, h: number, wide = 0.5): void {
  const w = h * wide, gap = h * 0.15;
  const width = strokeWidth(text, w, gap);
  m.facets("marking", strokeText(text, u - width / 2, y, h, w, gap, false, h * 0.14).map(([x, v]): Vec3 => onSide(s, x, v)), [0, 0, s]);
}
function bar(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, mat = "marking", out = 0.005): void {
  const p = (u: number, y: number): Vec3 => onSide(s, u, y, out);
  m.facets(mat, [p(u0, y0), p(u1, y0), p(u1, y1), p(u0, y0), p(u1, y1), p(u0, y1)], [0, 0, s]);
}
/** Print too small to read, a bar a word: the words' lengths in letters. */
function print(m: MeshBuilder, s: number, words: number[], u0: number, u1: number, y: number, h: number): void {
  const total = words.reduce((a, b) => a + b + 1, -1), step = (u1 - u0) / total;
  let u = u0;
  for (const w of words) { bar(m, s, u, u + w * step, y + h * 0.2, y + h * 0.8); u += (w + 1) * step; }
}
function frame(m: MeshBuilder, s: number, u0: number, u1: number, y0: number, y1: number, w = 0.007): void {
  bar(m, s, u0, u1, y0, y0 + w); bar(m, s, u0, u1, y1 - w, y1);
  bar(m, s, u0, u0 + w, y0 + w, y1 - w); bar(m, s, u1 - w, u1, y0 + w, y1 - w);
}

function lettering(k: Coach, s: number): void {
  const m = k.m;
  m.scope("running number", () => {
    k.inscription(BODY, s, C + s * (s > 0 ? 0.55 : -0.85), [{ text: "\u010cSD", y: 1.44, h: 0.17 }], 0.005);
    k.inscription(BODY, s, C - s * 8.1, [{ text: BAM_NUMBER.number, y: 1.2, h: 0.095 }], 0.005);
  });
  m.scope("second number", () => letters(m, s, BAM_NUMBER.number, 8.655, 1.195, 0.095, 0.52));
  m.scope("class marks", () => { for (const u of [-7.67, 7.63]) letters(m, s, "2", u, 1.39, 0.24, 0.62); });
  m.scope("small lettering", () => {
    for (const u of [-8.77, 8.775]) letters(m, s, "NEKURACI", u, 1.81, 0.055, 0.5);
    frame(m, s, -9.03, -8.87, 1.41, 1.51);
    letters(m, s, "30.9t", -8.95, 1.432, 0.055, 0.42);
    letters(m, s, "Br.v. 25 t", -8.89, 1.315, 0.066, 0.3);
    letters(m, s, "Sedadel 88", -8.82, 1.21, 0.07, 0.42);
    print(m, s, [4, 4, 3, 5, 1, 4, 4, 3, 5, 1, 9], -9.0, -7.32, 1.005, 0.04);
    for (const u of [-7.15, 7.15]) { bar(m, s, u - 0.03, u + 0.03, 1.07, 1.078); bar(m, s, u - 0.006, u + 0.006, 1.02, 1.07); }
    frame(m, s, -6.37, -6.18, 1.01, 1.12); letters(m, s, "100", -6.275, 1.035, 0.06, 0.45);
    frame(m, s, -5.96, -5.68, 1.01, 1.12); print(m, s, [1, 4], -5.92, -5.72, 1.04, 0.055);
    frame(m, s, -5.55, -5.25, 1.01, 1.12); print(m, s, [2, 3], -5.5, -5.3, 1.04, 0.05);
    frame(m, s, 3.98, 4.21, 0.97, 1.18);
    print(m, s, [6, 3], 2.95, 3.25, 1.0, 0.03);
    print(m, s, [5, 2, 4], 5.2, 5.65, 1.0, 0.03);
    // the lubrication scale, the voltage and the inspection boxes under the second number
    for (let i = 0; i < 12; i++) bar(m, s, 7.872 + i * 0.043, 7.89 + i * 0.043, 1.075, 1.103);
    bar(m, s, 7.86, 8.38, 1.058, 1.063);
    for (let i = 0; i <= 6; i++) bar(m, s, 7.86 + i * 0.086, 7.864 + i * 0.086, 1.005, 1.058);
    print(m, s, [2, 1], 8.49, 8.62, 1.02, 0.045);
    frame(m, s, 8.71, 9.01, 1.065, 1.12); print(m, s, [4, 8], 8.73, 8.99, 1.077, 0.03);
    print(m, s, [3, 3], 8.71, 8.86, 1.005, 0.03); frame(m, s, 8.88, 9.01, 0.99, 1.045);
  });
  // the hand brake's yellow square and the braked weight right of it, on the corner behind the buffer beam
  m.scope("brake marks", () => {
    for (const e of [-1, 1]) {
      const right = e * s > 0;
      const p = (a: number, y: number, out: number): Vec3 => [e * a, y, s * (cornerHalf(a) + out)];
      const patch = (mat: string, a: number, b: number, y0: number, y1: number, out: number): void => {
        for (const [u, v] of [[a, (a + b) / 2], [(a + b) / 2, b]] as Pt[]) m.facets(mat, [p(u, y0, out), p(v, y0, out), p(v, y1, out), p(u, y0, out), p(v, y1, out), p(u, y1, out)], [e * 0.6, 0, s]);
      };
      const a = right ? 10.036 : 10.146, b = right ? 10.146 : 10.036;
      patch("yellow", a, a + 0.084, 0.975, 1.126, 0.006);
      patch("black", a + 0.039, a + 0.045, 1.0, 1.1, 0.011);
      patch("black", a + 0.016, a + 0.068, 1.09, 1.098, 0.012);
      patch("black", a + 0.024, a + 0.06, 0.995, 1.007, 0.012);
      for (const y of [0.985, 1.088]) patch("marking", b, b + 0.084, y, y + 0.007, 0.006);
      for (const u of [b, b + 0.079]) patch("marking", u, u + 0.005, 0.992, 1.088, 0.006);
      m.facets("marking", strokeText("22t", 0, 1.012, 0.055, 0.018, 0.008, false, 0.007).map(([u, y]): Vec3 => p(right ? b + 0.009 + u : b + 0.077 - u, y, 0.008)), [e * 0.6, 0, s]);
    }
  });
}
/** The end skin's half width at |x| on its corner. */
const cornerHalf = (x: number): number => {
  const v = Math.max(0, Math.min(1, 1 - (TIP - BULGE - x) / CORNER_DEPTH));
  return JOIN_HALF - CORNER + CORNER * Math.sqrt(1 - v * v);
};

function sideOf(k: Coach, body: Volume, s: number): void {
  const m = k.m;
  WINDOWS.forEach(([u0, u1], i) => m.scope(`window ${i + 1}`, () => // the outermost ones lie over the bend where the body starts to draw in: panels split there, not a rounded fan
    k.window(body, s, bx(u0, u1, CREAM0, 2.885), i === 0 || i === 11 ? { frame: "seam", fw: 0.014, depth: 0.01 } : { frame: "seam", fw: 0.014, thin: true, round: 0.03 })));
  m.scope("window ledges", () => {
    for (const [u0, u1] of WINDOWS) {
      const xs = Math.abs(u0 + u1) > 16 ? [u0 - 0.01, Math.sign(u0) * 8.38, u1 + 0.01] : [u0 - 0.01, u1 + 0.01];
      for (let i = 0; i + 1 < xs.length; i++) {
        const q = (x: number, y: number, out: number): Vec3 => [x, y, s * (halfAt(x) + out)];
        const [a, b] = [xs[i]!, xs[i + 1]!];
        quad(m, "creamSeam", q(a, 2.044, 0.004), q(b, 2.044, 0.004), q(b, 2.058, 0.018), q(a, 2.058, 0.018), [0, -1, s]);
        quad(m, "creamSeam", q(a, 2.058, 0.018), q(b, 2.058, 0.018), q(b, 2.066, 0.002), q(a, 2.066, 0.002), [0, 1, s * 0.5]);
      }
    }
  });
  DOORS.forEach((d, i) => m.scope(`door ${i + 1}`, () =>
    k.door(body, s, bx(d.x[0], d.x[1], ...DOOR_Y), "bands", {
      seam: SEAM,
      opens: { kind: "swing", leaves: 1, from: d.from },
      leafWork: (clip) => {
        const w = clip(bx(d.light[0], d.light[1], CREAM0, 2.885));
        if (w) m.scope("window 1", () => k.window(body, s, w, { frame: "seam", fw: 0.014, thin: true, round: 0.03 }));
      },
    })));
  m.scope("door fittings", () => {
    for (const e of [-1, 1]) {
      const z = (x: number, out: number): number => s * (halfAt(x) + out);
      // the open well under the leaf: its dark back and the grating
      bar(m, s, s * e * 9.3, s * e * 10.0, 0.945, 1.092, "wellRed", 0.004);
      // the handrail before the door, bent in at both ends
      const u = e * 9.17, out = 0.055;
      m.rod("rail", [u, 1.15, z(u, out)], [u, 2.29, z(u, out)], 0.016, 5);
      for (const [y, dy] of [[1.11, 0.04], [2.33, -0.04]] as Pt[]) m.rod("rail", [u + e * 0.03, y, z(u, -0.01)], [u, y + dy, z(u, out)], 0.016, 5);
      // lock, handle, hinges, the window's ledge and the hook over the door
      const x = e * 9.36;
      for (const y of [1.66, 1.88]) m.rod("rail", [x - 0.03, y, z(x, 0.03)], [x + 0.055, y + 0.012, z(x, 0.045)], 0.013, 4);
      m.rod("rail", [x, 1.73, z(x, 0.022)], [x, 1.95, z(x, 0.022)], 0.014, 4);
      for (const y of [1.24, 2.14, 2.79]) bar(m, s, s * e * 10.004, s * e * 10.03, y, y + 0.09, y > CREAM0 ? "creamSeam" : "redSeam", 0.014);
      m.slab("creamSeam", ([[9.38, 2.044], [9.94, 2.044], [9.94, 2.06], [9.38, 2.06]] as Pt[]).map(([a, y]): Vec3 => [e * a, y, z(a, 0.03)]), [0, 0, -s * 0.026]);
      m.rod("steelDark", [e * 9.8, 2.94, z(9.8, 0.0)], [e * 9.76, 2.94, z(9.76, 0.07)], 0.018, 4);
      // the lamp iron on the corner
      m.slab("steelDark", ([[10.09, 2.93], [10.15, 2.93], [10.15, 3.0], [10.09, 3.0]] as Pt[]).map(([a, y]): Vec3 => [e * a, y, s * 1.2]), [0, 0, -s * 0.07]);
    }
  });
  // a ventilator's box over every window, two louvres in it
  m.scope("ventilators", () => {
    for (const [u0, u1] of WINDOWS) {
      const x = (u0 + u1) / 2;
      const v = (u: number, y: number, out: number): Vec3 => [u, y, s * (halfAt(u) + out)];
      const [a, b] = [x - 0.23, x + 0.23];
      quad(m, "creamPanel", v(a, 2.925, 0.014), v(b, 2.925, 0.014), v(b, 3.055, 0.014), v(a, 3.055, 0.014), [0, 0, s]);
      quad(m, "creamSeam", v(a, 2.925, 0.014), v(b, 2.925, 0.014), v(b, 2.92, -0.002), v(a, 2.92, -0.002), [0, -1, 0]);
      quad(m, "creamSeam", v(a, 3.055, 0.014), v(b, 3.055, 0.014), v(b, 3.06, -0.002), v(a, 3.06, -0.002), [0, 1, 0]);
      for (const [u, n] of [[a, -1], [b, 1]] as Pt[]) quad(m, "creamSeam", v(u, 2.925, 0.014), v(u, 3.055, 0.014), v(u, 3.055, -0.002), v(u, 2.925, -0.002), [n, 0, 0]);
      for (const d of [-0.075, 0.075]) {
        const f = (u: number, out: number): Pt => [x + d + u, s * (halfAt(x + d + u) + out)];
        plank(m, "cream", [f(-0.055, 0.01), f(0.05, 0.01), f(0.05, 0.046)], 2.94, 3.04);
        const g = (out: number, y: number): Vec3 => [x + d + 0.051, y, s * (halfAt(x + d) + out)];
        quad(m, "seam", g(0.012, 2.945), g(0.034, 2.945), g(0.034, 3.035), g(0.012, 3.035), [1, 0, 0]);
      }
    }
  });
  lettering(k, s);
}

const ARCH: Pt[] = [[FOOT, 9.255], [0.47, 9.235], [0.55, 9.205], [0.66, 9.155], [0.76, 9.11], [0.81, 9.05], [RED_FOOT, 8.9]];
/** A strip of the apron beside a door between the edges xa and xb (|x| by height), with a dark lining. */
function apronStrip(m: MeshBuilder, mat: string, e: number, s: number, xa: (y: number) => number, xb: (y: number) => number, ys: number[]): void {
  const p = (x: number, y: number, t: number): Vec3 => [e * x, y, s * (halfAt(x) * at(TUCK, y) - t)];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!];
    const dz = halfAt(9.6) * (at(TUCK, y1) - at(TUCK, y0));
    const cut = (y: number): number[] => { const [a, b] = [xa(y), xb(y)]; const mid = Math.min(b, Math.max(a, 9.27)); return [a, mid, b]; };
    const [r0, r1] = [cut(y0), cut(y1)];
    for (let j = 0; j < 2; j++) {
      if (r0[j + 1]! - r0[j]! < 1e-6 && r1[j + 1]! - r1[j]! < 1e-6) continue;
      quad(m, mat, p(r0[j]!, y0, 0), p(r0[j + 1]!, y0, 0), p(r1[j + 1]!, y1, 0), p(r1[j]!, y1, 0), [e * 0.2 * (y1 - y0), -dz, s * (y1 - y0)]);
      quad(m, "underframe", p(r0[j]!, y0, 0.03), p(r0[j + 1]!, y0, 0.03), p(r1[j + 1]!, y1, 0.03), p(r1[j]!, y1, 0.03), [0, dz, -s]);
    }
    quad(m, mat, p(r0[0]!, y0, 0), p(r1[0]!, y1, 0), p(r1[0]!, y1, 0.03), p(r0[0]!, y0, 0.03), [-e, 0, 0]);
  }
  const y = ys[0]!;
  quad(m, mat, p(xa(y), y, 0), p(xb(y), y, 0), p(xb(y), y, 0.03), p(xa(y), y, 0.03), [0, -1, 0]);
}

/** The grey apron under the doors with the strip leading to it, the steps, and the red belly amidships. */
function aprons(m: MeshBuilder): void {
  const redEdge = (y: number): number => at([[RED_FOOT, 9.26], [0.885, 9.17], [0.915, 9.1], [RED0, 9.0]], y);
  for (const s of [-1, 1]) for (const e of [-1, 1])
    m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
      m.scope("apron", () => {
        apronStrip(m, "apron", e, s, (y) => at(ARCH, y), () => SIDE_END, [FOOT, 0.47, 0.55, 0.66, 0.76, 0.81, RED_FOOT]);
        apronStrip(m, "apron", e, s, () => 7.5, redEdge, [RED_FOOT, 0.885, 0.915, RED0]);
        apronStrip(m, "red", e, s, redEdge, () => SIDE_END, [RED_FOOT, 0.885, 0.915, RED0]);
        bar(m, s, s * e * 9.3, s * e * 10.0, 0.9, 0.945, "wellRed", 0.004);
        bar(m, s, s * e * 9.3, s * e * 10.0, 0.868, 0.9, "black", 0.004);
      });
      m.scope("step", () => {
        const o = (x: number, z: number): Pt => [e * x, s * z];
        // the tread bows out a little; its yellow edge runs round it
        const rim: Pt[] = [o(9.03, 1.29), o(9.12, 1.45), o(9.55, 1.475), o(10.04, 1.345), o(10.07, 1.15)];
        const lip: Pt[] = [o(9.046, 1.285), o(9.132, 1.435), o(9.55, 1.459), o(10.026, 1.333), o(10.055, 1.147)];
        plank(m, "bogieDark", [o(9.09, 1.27), ...lip, o(9.98, 1.06)], 0.485, 0.522);
        for (let i = 0; i < 4; i++) plank(m, "yellow", [rim[i]!, rim[i + 1]!, lip[i + 1]!, lip[i]!], 0.478, 0.527);
        for (const x of [9.4, 9.86]) m.rod("stock", [e * x, 0.52, s * (halfAt(x) + 0.045)], [e * x, 0.69, s * (halfAt(x) - 0.01)], 0.018, 4);
      });
    });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right belly" : "left belly", () => {
    // tucked in to its foot, its -x end rounded up
    const rows: Array<[number, number, number, number]> = [[0.42, 1.12, 0.02, 2.2], [0.47, 1.25, -0.32, 2.25], [0.6, 1.4, -0.65, 2.31], [0.75, 1.47, -0.82, 2.37], [RED0, 1.495, -0.9, 2.42]];
    for (let i = 0; i + 1 < rows.length; i++) {
      const [y0, z0, a0, b0] = rows[i]!;
      const [y1, z1, a1, b1] = rows[i + 1]!;
      quad(m, "red", [a0, y0, s * z0], [b0, y0, s * z0], [b1, y1, s * z1], [a1, y1, s * z1], [0, z0 - z1, s * (y1 - y0)]);
      for (const [xa, xb, n] of [[a0, a1, -1], [b0, b1, 1]] as const) quad(m, "red", [xa, y0, s * z0], [xb, y1, s * z1], [xb, y1, 0], [xa, y0, 0], [n, -0.2, 0]);
    }
    quad(m, "underframe", [0.02, 0.42, 0], [2.2, 0.42, 0], [2.2, 0.42, s * 1.12], [0.02, 0.42, s * 1.12], [0, -1, 0]);
    // the hatch's seams and its latches
    for (const x of [0.1, 1.5]) for (let i = 1; i + 1 < rows.length; i++) {
      const [y0, z0] = rows[i]!;
      const [y1, z1] = rows[i + 1]!;
      quad(m, "redSeam", [x - 0.006, y0, s * (z0 + 0.004)], [x + 0.006, y0, s * (z0 + 0.004)], [x + 0.006, y1, s * (z1 + 0.004)], [x - 0.006, y1, s * (z1 + 0.004)], [0, 0, s]);
    }
    for (const x of [0.2, 1.2]) block(m, "steelDark", x - 0.03, x + 0.03, 0.78, 0.84, ...side(s, 1.46, 1.505));
  });
}

/** What hangs below the floor between the bogies: frame, battery boxes, brake cylinder and air tanks. */
function underfloor(m: MeshBuilder): void {
  m.scope("floor", () => { block(m, "underframe", -8.9, 8.9, 0.865, RED0 - 0.004, -1.36, 1.36); for (const e of [-1, 1]) block(m, "underframe", Math.min(e * 8.9, e * 10), Math.max(e * 8.9, e * 10), 0.865, RED0 - 0.004, -1.1, 1.1); });
  m.scope("bulkheads", () => { for (const e of [-1, 1]) block(m, "underframe", Math.min(e * 9.96, e * 10.02), Math.max(e * 9.96, e * 10.02), 0.45, 0.866, -1.08, 1.08); });
  m.scope("frame", () => {
    for (const z of [-0.62, 0.52]) block(m, "underframe", -5.5, 5.5, 0.7, 0.868, z, z + 0.1);
    for (const x of [-5.4, -3.6, -2.0, 2.8, 4.0, 5.3]) block(m, "underframe", x, x + 0.1, 0.74, 0.867, -1.34, 1.34);
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1]) {
      block(m, "tank", -4.95, -3.15, 0.46, 0.85, ...side(s, 0.75, 1.32));
      for (const x of [-4.5, -3.6]) block(m, "steelDark", x - 0.03, x + 0.03, 0.48, 0.84, ...side(s, 1.3, 1.335));
      block(m, "steelDark", -4.93, -3.17, 0.62, 0.645, ...side(s, 1.3, 1.33));
    }
  });
  m.scope("air tanks", () => { for (const [z, x0, x1] of [[0.3, 2.9, 4.5], [-0.25, 3.1, 4.3]] as const) { const r = ngon(8, 0.13, 0, z, 0.72); m.sweep("tank", "x", r, x0, r, x1); } });
  m.scope("brake cylinder", () => { const r = ngon(12, 0.17, 0, 0, 0.6); m.sweep("tank", "x", r, -2.9, r, -2.3); m.rod("steelDark", [-2.3, 0.6, 0], [-1.7, 0.6, 0], 0.03, 6); });
}

const PIVOT = 7.4, AXLE = 1.4, WHEEL_R = 0.47;
const ay = WHEEL_R * Math.cos(Math.PI / 20);
/** One wheelset at x: the axle, two tyres and their discs, a flat of the tread down on the rail. */
function wheelset(m: MeshBuilder, x: number): void {
  const axle = ngon(6, 0.08, 0, x, ay), tread = ngon(20, WHEEL_R, Math.PI / 20, x, ay), disc = ngon(12, WHEEL_R * 0.8, 0, x, ay);
  m.sweep("steel", "z", axle, -1.02, axle, 1.02, false);
  for (const s of [-1, 1]) { const [a, b] = side(s, 0.665, 0.8); m.sweep("steel", "z", tread, a, tread, b); }
  for (const s of [-1, 1]) m.facets("wheel", disc.slice(1, -1).flatMap(([u, y], i): Vec3[] => [[disc[0]![0], disc[0]![1], s * 0.806], [u, y, s * 0.806], [disc[i + 2]![0], disc[i + 2]![1], s * 0.806]]), [0, 0, s]);
}
/** A bogie at x: long channel beams, a coil spring each side of every axle box on a saddle under it, the bolster on leaf springs hung on links. */
function bogie(k: Coach, x: number): void {
  const m = k.m;
  for (const d of [-AXLE, AXLE]) m.scope("wheelset", () => wheelset(m, x + d));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      // the channel: web, top and bottom flange, the number's plate
      block(m, "bogieFrame", x - 1.78, x + 1.78, 0.69, 0.835, ...Z(1.2, 1.245));
      block(m, "bogieFrame", x - 1.8, x + 1.8, 0.83, 0.852, ...Z(1.1, 1.32));
      block(m, "bogieFrame", x - 1.8, x + 1.8, 0.672, 0.695, ...Z(1.1, 1.32));
      m.scope("number plate", () => {
        m.facets("plate", ([[-0.2, 0.705], [0.2, 0.705], [0.2, 0.822], [-0.2, 0.705], [0.2, 0.822], [-0.2, 0.822]] as Pt[]).map(([u, y]): Vec3 => [x + u, y, s * 1.25]), [0, 0, s]);
        const text = x > 0 ? "5159a" : "5159b";
        const w = strokeWidth(text, 0.04, 0.014);
        m.facets("black", strokeText(text, -w / 2, 0.73, 0.07, 0.04, 0.014, false, 0.011).map(([u, y]): Vec3 => [x + s * u, y, s * 1.254]), [0, 0, s]);
      });
      // the damper's tube beside the outer axle box
      m.rod("axleBox", [x + Math.sign(x) * 1.07, 0.5, s * 1.29], [x + Math.sign(x) * 1.07, 0.82, s * 1.35], 0.036, 6);
      for (const d of [-AXLE, AXLE]) m.scope(d < 0 ? "axle box 1" : "axle box 2", () => {
        const X = x + d;
        for (const q of [-1, 1]) block(m, "bogieDark", X + q * 0.185 - 0.02, X + q * 0.185 + 0.02, 0.28, 0.68, ...Z(1.03, 1.24));
        block(m, "axleBox", X - 0.162, X + 0.162, ay - 0.15, ay + 0.17, ...Z(0.9, 1.21));
        const [a, b] = Z(1.2, 1.265), [c0, c1] = Z(1.26, 1.3);
        const cap = ngon(10, 0.135, 0, X, ay), hub = ngon(6, 0.06, 0, X, ay);
        m.sweep("axleBox", "z", cap, a, cap, b);
        m.sweep("bogieFrame", "z", hub, c0, hub, c1);
        // the saddle under the box and a coil spring in its cup at each end of it
        const sad: Ring = [[X - 0.4, 0.275], [X - 0.2, 0.21], [X + 0.2, 0.21], [X + 0.4, 0.275], [X + 0.4, 0.31], [X - 0.4, 0.31]];
        const [e0, e1] = Z(1.06, 1.25);
        m.sweep("bogieFrame", "z", sad, e0, sad, e1);
        for (const q of [-0.315, 0.315]) {
          m.prism("axleBox", ngon(6, 0.1, 0, X + q, s * 1.16), 0.53, 0.675);
          for (let i = 0; i < 5; i++) { const w = (j: number): Ring => ngon(6, j % 2 ? 0.095 : 0.062, 0, X + q, s * 1.16); m.loft("spring", w(i), 0.308 + i * 0.0454, w(i + 1), 0.3534 + i * 0.0454, false); }
        }
        const shoe = X - Math.sign(d) * (WHEEL_R + 0.06);
        block(m, "bogieDark", shoe - 0.05, shoe + 0.05, 0.3, 0.62, ...Z(0.66, 0.79));
      });
      m.scope("bolster suspension", () => {
        for (const q of [-1, 1]) {
          // the safety strap and the swung pair of links beside it
          block(m, "bogieFrame", x + q * 0.6 - 0.035, x + q * 0.6 + 0.035, 0.24, 0.69, ...Z(1.27, 1.295));
          block(m, "bogieFrame", x + q * 0.6 - 0.035, x + q * 0.6 + 0.035, 0.225, 0.25, ...Z(0.95, 1.295));
          for (const g of [0.74, 0.83]) m.rod("bogieFrame", [x + q * (g - 0.03), 0.66, s * 1.24], [x + q * (g + 0.04), 0.31, s * 1.24], 0.018, 4);
          m.rod("steelDark", [x + q * 0.825, 0.32, s * 0.95], [x + q * 0.825, 0.32, s * 1.28], 0.035, 6);
        }
        // the leaf spring, the longest plate on top, and its buckle under the bolster's end
        for (let i = 0; i < 4; i++) { const h = 0.68 - (3 - i) * 0.12, y = 0.335 + i * 0.047; block(m, "spring", x - h, x + h, y, y + 0.034, ...Z(1.04, 1.16)); }
        block(m, "bogieDark", x - 0.05, x + 0.05, 0.315, 0.56, ...Z(1.02, 1.18));
        block(m, "axleBox", x - 0.15, x + 0.15, 0.565, 0.668, ...Z(0.8, 1.26));
      });
    }
    // the transom and spring plank between the wheels: the photographs show no daylight through the bogie
    block(m, "bogieDark", x - 0.78, x + 0.78, 0.36, 0.71, -0.97, 0.97);
    block(m, "bogieDark", x - 0.16, x + 0.16, 0.7, 0.862, -0.85, 0.85);
    for (const q of [-1, 1]) {
      block(m, "bogieDark", x + q * 0.5 - 0.06, x + q * 0.5 + 0.06, 0.68, 0.83, -1.21, 1.21);
      block(m, "bogieDark", x + q * 1.72 - 0.04, x + q * 1.72 + 0.04, 0.7, 0.828, -1.21, 1.21);
    }
  });
}

export function csdBam(): MeshBuilder {
  const k = new Coach(PALETTE, C);
  const m = k.m;
  // the four passenger doors swing inward through doorways; the end doors stay shut (doors.ts)
  const openings: Opening[] = [1, -1].flatMap((s) => DOORS.map((d) => k.doorOpening(s, bx(d.x[0], d.x[1], ...DOOR_Y), SEAM)));
  const body: Volume = { ...BODY, openings };
  m.scope("body", () => {
    k.volume(body);
    m.scope("roof", () => roof(m));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(k, body, s));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => bamEnd(m, e));
  m.scope("skirts", () => aprons(m));
  m.scope("underframe", () => underfloor(m));
  m.scope("running gear", () => { for (const [i, x] of [-PIVOT, PIVOT].entries()) m.scope(`bogie ${i + 1}`, () => m.bogie(() => bogie(k, x))); });
  return m;
}

/** The Bam for distant views (lodUnits.ts): the body with both rounded ends, its window bands, apron, belly and bogies. */
export function csdBamLod(): MeshBuilder {
  const upper = ROOF.filter((_, i) => i % 2 === 0);
  const half: Pt[] = [[RED0, 1.5], ...upper.map(([y, z]): Pt => [y, Math.max(0.02, Math.min(1.5, z))])];
  const nose = (e: number) => noseEnd(
    { e, xTip: TIP, profile: [[RED0, 0], ...upper.map(([y, z]): Pt => [y, 1.5 - Math.min(1.5, z)])], half, corner: [[RED0, 1.1], [EAVES, 1.1], [CROWN, 0.02]], cornerDepth: [[RED0, 0.75], [EAVES, 0.75], [CROWN, 0.02]], rows: [RED0, CROWN] },
    [[RED0, CREAM0, "red"], [CREAM0, EAVES, "cream"], [EAVES, CROWN, "roof"]],
    [{ u: [-0.86, 0.86], y: [2.08, 2.9], mat: LOD_GLASS }],
  );
  const whole: Volume = {
    name: "body",
    section: [...half.map(([y, z]): Pt => [z, y]), ...[...half].reverse().map(([y, z]): Pt => [-z, y])],
    plan: [[C - TIP, 1.5], [C + TIP, 1.5]],
    bands: [[RED0, CREAM0, "red"], [CREAM0, EAVES, "cream"], [EAVES, CROWN, "roof"]],
  };
  const glass = WINDOWS.map(([u0, u1]) => ({ x0: u0, x1: u1, y0: CREAM0, y1: 2.885 }));
  const body = coachBody([{ v: whole, X: (x) => x - C }], { y0: RED0, front: nose(1), rear: nose(-1), windows: sideGlass(glass, 0.8) });
  return fitUnit({
    palette: PALETTE,
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOT, 1.8], [PIVOT, 1.8]], RED0),
      ...[1, -1].map((e) => ({ optional: 40, draw: (m: MeshBuilder) => m.scope("apron", () => lodSideBox(m, "apron", e > 0 ? [[9.25, FOOT], [10.25, FOOT], [10.38, RED0], [8.9, RED0]] : [[-10.25, FOOT], [-9.25, FOOT], [-8.9, RED0], [-10.38, RED0]], -1.1, 1.1, true)) })),
      { optional: 20, draw: (m: MeshBuilder) => m.scope("belly", () => lodSideBox(m, "red", [[-0.5, FOOT], [2.1, FOOT], [2.3, RED0], [-0.8, RED0]], -1.4, 1.4, false)) },
    ],
  }, 100);
}
