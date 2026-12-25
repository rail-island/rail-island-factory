// What the BOXN and the BCNA (inBoxnWagon.ts) share: the CASNUB-22 bogie, the underframe, and the
// pressed ridges, stencils and warning stripes of their sides. Read from the photographs in
// assets/ir-boxn-wagon/ (SOURCES.md). The bogie follows photo-indian-railways-bcnhl-freight-wagon.jpg:
// a deep cast side frame, rust brown, with a three-cornered hole on either side of the spring
// nest, the coils standing out of the frame, a cartridge bearing in an open jaw at each end.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { triangulate } from "./cdLogo.ts";
import { rods } from "./coachKit.ts";
import { coil, extrude, paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { US_PALETTE, knuckleCoupler } from "./usHoodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type Pt = readonly [number, number];

/** IR wagon brown (red oxide), the white stencils, the yellow plates, the red of the warning stripes. */
export const IR_WAGON_PALETTE: Record<string, MaterialSpec> = {
  ...US_PALETTE,
  wgBody: paint("#6e3326", 0.78),
  wgFrame: paint("#4a2a22", 0.85),
  /** The stanchions, ribs and tracks: the body's paint a shade darker, as they read in the photos' side light. */
  wgRib: paint("#5a281e", 0.8),
  wgRoof: paint("#7a4234", 0.85),
  /** Worn edges and pressed crests. */
  wgPanel: paint("#8d4a3b", 0.75),
  wgGap: paint("#2a1713", 0.95),
  wgInk: paint("#e8e6df"),
  wgPlate: paint("#e2b62a", 0.5),
  wgRed: paint("#b8281f", 0.5),
  casting: paint("#50352c", 0.9),
  castingEdge: paint("#694638", 0.88),
  coil: paint("#3d2b26", 0.85),
  tyre: paint("#625a57", 0.6),
  hose: paint("#1b1b1c", 0.9),
  handrail: paint("#7d6a62", 0.7),
  /** The black print of a yellow plate, seen as grey lines. */
  wgPrint: paint("#8a6c1c", 0.6),
};

/** Paint stands this far off its sheet, a second layer as much again. */
export const DECAL = 0.005;

/** A block on side s between |z| = z0 and z1. */
export function sideBlock(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, Math.min(x0, x1), Math.max(x0, x1), y0, y1, ...side(s, z0, z1));
}

/** A block at end e between |x| = x0 and x1. */
export function endBlock(m: MeshBuilder, mat: string, e: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, Math.min(e * x0, e * x1), Math.max(e * x0, e * x1), y0, y1, z0, z1);
}

/** A hat-section stanchion on side s at x: `w` half wide at its foot, its crest at |z| = z1. */
export function hatPost(m: MeshBuilder, mat: string, s: number, x: number, w: number, y0: number, y1: number, z0: number, z1: number): void {
  m.slab(mat, [[x - w, y0, s * z0], [x + w, y0, s * z0], [x + w * 0.68, y0, s * z1], [x - w * 0.68, y0, s * z1]], [0, y1 - y0, 0]);
}

/** A flat plate of any simple outline in (x, y) between two z. */
function plateZ(m: MeshBuilder, mat: string, outline: readonly Pt[], z0: number, z1: number): void {
  const twice = outline.reduce((a, p, i) => { const q = outline[(i + 1) % outline.length]!; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  const out = twice < 0 ? [...outline].reverse() : outline;
  const t = triangulate(out);
  m.facets(mat, t.map((k): Vec3 => [out[k]![0], out[k]![1], Math.max(z0, z1)]), [0, 0, 1]);
  m.facets(mat, t.map((k): Vec3 => [out[k]![0], out[k]![1], Math.min(z0, z1)]), [0, 0, -1]);
  out.forEach((p, k) => {
    const q = out[(k + 1) % out.length]!;
    m.facets(mat, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], [q[1] - p[1], p[0] - q[0], 0]);
  });
}

/**
 * A ridge pressed out of the plane |z| = z on side s along `line` (x, y): `w` wide at the foot, `h` high,
 * its slopes and its worn crest in two paints. A closed line joins its ends; an open one is capped.
 */
export function ridge(m: MeshBuilder, slope: string, crest: string, s: number, z: number, line: readonly Pt[], w: number, h: number, closed: boolean): void {
  const n = line.length;
  const at = (i: number, off: number, d: number): Vec3 => {
    const p = line[i]!;
    const a = closed ? line[(i + n - 1) % n]! : line[Math.max(0, i - 1)]!;
    const b = closed ? line[(i + 1) % n]! : line[Math.min(n - 1, i + 1)]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    // the neighbours' directions; an open end takes its only one twice
    const ux = la > 0 ? (p[0] - a[0]) / la : (b[0] - p[0]) / lb, uy = la > 0 ? (p[1] - a[1]) / la : (b[1] - p[1]) / lb;
    const vx = lb > 0 ? (b[0] - p[0]) / lb : ux, vy = lb > 0 ? (b[1] - p[1]) / lb : uy;
    const mx = -(uy + vy), my = ux + vx;
    const k = 2 / (mx * mx + my * my);
    return [p[0] + mx * k * off, p[1] + my * k * off, s * (z + d)];
  };
  const foot = w / 2, top = w * 0.2, into = -0.004;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, k: Vec3): void => m.facets(mat, [a, b, c, a, c, d], k);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    const out: Vec3 = [0, 0, s];
    quad(slope, at(i, foot, into), at(j, foot, into), at(j, top, h), at(i, top, h), out);
    quad(crest, at(i, top, h), at(j, top, h), at(j, -top, h), at(i, -top, h), out);
    quad(slope, at(i, -top, h), at(j, -top, h), at(j, -foot, into), at(i, -foot, into), out);
  }
  if (closed) return;
  for (const [i, o] of [[0, 1], [n - 1, n - 2]] as const) {
    const p = line[i]!, q = line[o]!;
    quad(slope, at(i, foot, into), at(i, top, h), at(i, -top, h), at(i, -foot, into), [p[0] - q[0], p[1] - q[1], 0]);
  }
}

/** A closed rounded rectangle's outline, three points a corner. */
export function rounded(x0: number, x1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]] as const)
    for (let q = 0; q <= 2; q++) { const a = ((a0 + q * 45) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

// --- paint -----------------------------------------------------------------------------------------

/** A flat rectangle or (n > 4) a disc on the side |z| = zw, centred on (xc, yc). */
export function sideDecal(m: MeshBuilder, mat: string, s: number, zw: number, xc: number, yc: number, w: number, h: number, n = 4): void {
  const ring: Pt[] = n === 4 ? [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    : Array.from({ length: n }, (_, i): Pt => [Math.cos((2 * Math.PI * i) / n) * w / 2, Math.sin((2 * Math.PI * i) / n) * h / 2]);
  const at = (q: Pt): Vec3 => [xc + q[0], yc + q[1], s * zw];
  const pts: Vec3[] = [];
  for (let j = 1; j + 1 < ring.length; j++) pts.push(at(ring[0]!), at(ring[j]!), at(ring[j + 1]!));
  m.facets(mat, pts, [0, 0, s]);
}

/** A yellow plate with its rows of small black print. */
export function noticePlate(m: MeshBuilder, s: number, zw: number, xc: number, yc: number, w: number, h: number, rows: number, n = 4): void {
  sideDecal(m, "wgPlate", s, zw, xc, yc, w, h, n);
  for (let i = 0; i < rows; i++) sideDecal(m, "wgPrint", s, zw + DECAL, xc, yc + h * (0.5 - (i + 0.5) / rows) * 0.8, w * (n > 4 ? 0.6 : i % 2 === 0 ? 0.8 : 0.66), h * 0.24 / rows);
}

/** A convex polygon (u, v) clipped to v - u in [a, b]. */
function clipBand(poly: Pt[], a: number, b: number): Pt[] {
  const clip = (p: Pt[], f: (q: Pt) => number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < p.length; i++) {
      const P = p[i]!, Q = p[(i + 1) % p.length]!;
      const fp = f(P), fq = f(Q);
      if (fp >= 0) out.push(P);
      if (fp * fq < 0) { const t = fp / (fp - fq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    return out;
  };
  return clip(clip(poly, (q) => q[1] - q[0] * 1.3 - a), (q) => b - q[1] + q[0] * 1.3);
}

/**
 * A warning panel w x h, white with red stripes rising to the reader's right, tiled so that no stripe
 * lies on another; `at` places (u to the reader's right, v up) from its lower left corner.
 */
export function warningPanel(m: MeshBuilder, w: number, h: number, stripes: number, at: (u: number, v: number) => Vec3, n: Vec3): void {
  const box: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const lo = -1.3 * w, step = (h + 1.3 * w) / stripes;
  for (let i = 0; i < stripes; i++) for (const [mat, a, b] of [["wgInk", 0, 0.58], ["wgRed", 0.58, 1]] as const) {
    const p = clipBand(box, lo + (i + a) * step, lo + (i + b) * step);
    const pts: Vec3[] = [];
    for (let j = 1; j + 1 < p.length; j++) pts.push(at(p[0]![0], p[0]![1]), at(p[j]![0], p[j]![1]), at(p[j + 1]![0], p[j + 1]![1]));
    if (pts.length > 0) m.facets(mat, pts, n);
  }
}

/** Latin stencils on side s centred on x, foot at y, h tall. */
export function stencil(m: MeshBuilder, s: number, zw: number, text: string, x: number, y: number, h: number, w = h * 0.52): void {
  const gap = h * 0.17;
  m.facets("wgInk", strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.17).map(([u, v]): Vec3 => [x + s * u, v, s * zw]), [0, 0, s]);
}

const stem = (x: number): readonly Pt[] => [[x, 0], [x, -1]];
const RA: readonly Pt[] = [[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]];
const VA: readonly Pt[] = [[0.52, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.52, -0.62]];
const PA: readonly Pt[] = [[0.14, 0], [0.14, -0.36], [0.28, -0.54], [0.56, -0.5]];
const TTA: readonly Pt[] = [[0.32, 0], [0.32, -0.2], [0.12, -0.34], [0.08, -0.6], [0.22, -0.84], [0.44, -0.84], [0.52, -0.7]];
/**
 * The Devanagari of the wagons, strokes in units of the letter's height: u to the right, v from -1 (the
 * foot) to 0 (the headline), vowel signs above and below.
 */
const LETTERS: Record<string, { w: number; lines: ReadonlyArray<readonly Pt[]> }> = {
  pa: { w: 0.68, lines: [stem(0.56), PA] },
  puu: { w: 0.92, lines: [stem(0.56), PA, [[0.56, -1], [0.4, -1.12], [0.46, -1.28], [0.74, -1.34]]] },
  ma: { w: 0.7, lines: [stem(0.58), [[0.2, 0], [0.2, -0.62], [0.08, -0.7], [0.16, -0.56], [0.58, -0.56]]] },
  re: { w: 0.56, lines: [RA, [[0.32, 0], [0.24, 0.17], [0.04, 0.33]]] },
  ra: { w: 0.56, lines: [RA] },
  va: { w: 0.64, lines: [stem(0.52), VA] },
  // va under the hook of the r before it
  rva: { w: 0.64, lines: [stem(0.52), VA, [[0.52, 0], [0.44, 0.2], [0.58, 0.32], [0.72, 0.24]]] },
  aa: { w: 0.32, lines: [stem(0.2)] },
  sa: { w: 0.8, lines: [stem(0.68), [[0.22, 0], [0.34, -0.13], [0.34, -0.3], [0.22, -0.43], [0.08, -0.45], [0.38, -0.97]], [[0.3, -0.45], [0.68, -0.45]]] },
  ii: { w: 0.32, lines: [stem(0.2), [[0.2, 0], [0.17, 0.22], [0.02, 0.32], [-0.17, 0.26], [-0.24, 0.08]]] },
  ha: { w: 0.6, lines: [[[0.3, 0], [0.3, -0.18], [0.12, -0.24], [0.14, -0.42], [0.42, -0.44], [0.46, -0.6], [0.24, -0.68], [0.22, -0.86], [0.44, -1.04]]] },
  na: { w: 0.66, lines: [stem(0.54), [[0.54, -0.42], [0.2, -0.42], [0.1, -0.54], [0.2, -0.64]]] },
  tta: { w: 0.62, lines: [TTA] },
  tte: { w: 0.62, lines: [TTA, [[0.34, 0], [0.26, 0.17], [0.06, 0.33]]] },
  a: { w: 0.82, lines: [stem(0.7), [[0.12, -0.12], [0.3, -0.08], [0.38, -0.24], [0.2, -0.44], [0.42, -0.6], [0.36, -0.86], [0.1, -0.88]], [[0.3, -0.48], [0.7, -0.48]]] },
};

/** The words on the wagons: Western Central Railway, Eastern (Railway), return, load, tare, tonnes. */
export const PAMARE = ["pa", "ma", "re"], PURVA = ["puu", "rva"], VAPASI = ["va", "aa", "pa", "sa", "ii"];
export const VAHAN = ["va", "ha", "na"], TEAR = ["tte", "a", "ra"], TAN = ["tta", "na"];

/** The width of a word whose letters are h tall. */
export const hindiWidth = (word: readonly string[], h: number): number => word.reduce((a, k) => a + LETTERS[k]!.w, 0) * h;

/** A word in Devanagari on side s centred on x, its foot at y, its letters h tall. */
export function hindi(m: MeshBuilder, s: number, zw: number, word: readonly string[], x: number, y: number, h: number): void {
  const pts: Vec3[] = [];
  const bar = (ax: number, ay: number, bx: number, by: number, t: number): void => {
    const l = Math.hypot(bx - ax, by - ay);
    const ex = ((bx - ax) / l) * t * 0.5, ey = ((by - ay) / l) * t * 0.5;
    const q = ([[ax - ex - ey, ay - ey + ex], [ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex]] as Pt[]).map(([u, v]): Vec3 => [x + s * u, y + h + v, s * zw]);
    pts.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  };
  const half = hindiWidth(word, h) / 2, t = h * 0.13;
  let c = -half;
  bar(c, 0, half, 0, t);
  for (const k of word) {
    const g = LETTERS[k]!;
    for (const line of g.lines) for (let i = 1; i < line.length; i++) bar(c + line[i - 1]![0] * h, line[i - 1]![1] * h, c + line[i]![0] * h, line[i]![1] * h, t);
    c += g.w * h;
  }
  m.facets("wgInk", pts, [0, 0, s]);
}

// --- the CASNUB-22 bogie ----------------------------------------------------------------------------

export const WHEEL_R = 0.5;
export const AXLE_HALF = 1.0;

/** The half side frame over the jaw: the compression member, the pedestal and its outer horn; and the column, belly and strut under it. */
const FRAME_TOP: readonly Pt[] = [[0, 0.93], [0.92, 0.93], [1.17, 0.87], [1.29, 0.78], [1.29, 0.46], [1.24, 0.41], [1.17, 0.45], [1.17, 0.64], [0.83, 0.64], [0.75, 0.78], [0, 0.78]];
const FRAME_FOOT: readonly Pt[] = [[0.31, 0.78], [0.43, 0.78], [0.5, 0.45], [0.75, 0.78], [0.83, 0.64], [0.83, 0.45], [0.76, 0.41], [0.45, 0.2], [0, 0.2], [0, 0.32], [0.31, 0.32]];

export function casnub(m: MeshBuilder, xc: number): void {
  const N = 24, r = WHEEL_R, a = AXLE_HALF;
  const ay = r * Math.cos(Math.PI / N);
  for (const dx of [-a, a])
    m.scope("wheelset", () => {
      const x = xc + dx;
      const axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("steel", "z", axle, -0.95, axle, 0.95);
      for (const s of [-1, 1]) {
        extrude(m, "tyre", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(18, r * 0.88, 0, x, ay), side(s, 0.8, 0.812));
        extrude(m, "wheel", "z", ngon(12, 0.16, 0, x, ay), side(s, 0.812, 0.9));
        m.scope("roller bearing", () => {
          sideBlock(m, "castingEdge", s, x - 0.15, x + 0.15, ay + 0.105, 0.645, 0.92, 1.12);
          extrude(m, "coil", "z", ngon(12, 0.13, 0, x, ay), side(s, 0.9, 1.11));
          extrude(m, "steel", "z", ngon(10, 0.09, 0, x, ay), side(s, 1.11, 1.14));
          extrude(m, "coil", "z", ngon(6, 0.035, 0, x, ay), side(s, 1.14, 1.155));
        });
      }
    });
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      const z0 = s * 0.94, z1 = s * 1.07;
      for (const k of [-1, 1]) {
        const P = (p: readonly Pt[]): Pt[] => p.map(([u, y]): Pt => [xc + k * u, y]);
        plateZ(m, "casting", P(FRAME_TOP), z0, z1);
        plateZ(m, "casting", P(FRAME_FOOT), z0, z1);
        // the flanges of the casting: over the pedestal, along the strut and up the column
        const strip = (a0: Pt, b0: Pt, t: number): void => {
          const l = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
          const nx = (-(b0[1] - a0[1]) / l) * t, ny = ((b0[0] - a0[0]) / l) * t;
          m.slab("castingEdge", P([a0, b0, [b0[0] + nx, b0[1] + ny], [a0[0] + nx, a0[1] + ny]]).map(([x, y]): Vec3 => [x, y, s * 1.105]), [0, 0, -s * 0.045]);
        };
        strip([0.92, 0.925], [1.17, 0.865], -0.035);
        strip([1.17, 0.865], [1.285, 0.775], -0.035);
        strip([0.45, 0.205], [0.77, 0.42], 0.035);
        sideBlock(m, "castingEdge", s, xc + k * 0.314, xc + k * 0.355, 0.33, 0.78, 1.06, 1.115);
      }
      sideBlock(m, "castingEdge", s, xc - 0.93, xc + 0.93, 0.89, 0.935, 0.92, 1.11);
      sideBlock(m, "castingEdge", s, xc - 0.45, xc + 0.45, 0.19, 0.225, 0.92, 1.12);
      m.scope("springs", () => {
        sideBlock(m, "casting", s, xc - 0.305, xc + 0.305, 0.27, 0.345, 0.8, 1.13);
        for (const d of [-0.2, 0, 0.2]) coil(m, "coil", xc + d, s * 1.03, 0.33, 0.6, 0.085, 3, 6);
        for (const d of [-0.1, 0.1]) coil(m, "coil", xc + d, s * 0.9, 0.33, 0.6, 0.085, 2, 5);
      });
    }
  });
  m.scope("bolster", () => {
    block(m, "casting", xc - 0.29, xc + 0.29, 0.6, 0.76, -1.13, 1.13);
    block(m, "casting", xc - 0.24, xc + 0.24, 0.755, 0.86, -0.72, 0.72);
    // the end's pocket between its lips
    for (const s of [-1, 1]) sideBlock(m, "wgGap", s, xc - 0.2, xc + 0.2, 0.645, 0.72, 1.12, 1.135);
  });
  m.scope("brake beams", () => {
    for (const d of [-1, 1]) {
      const x = xc + d * 0.44;
      block(m, "coil", x - 0.05, x + 0.05, 0.42, 0.52, -0.8, 0.8);
      for (const s of [-1, 1]) sideBlock(m, "coil", s, x - 0.04, x + 0.08 * d, 0.36, 0.62, 0.68, 0.79);
    }
  });
}

// --- the underframe ------------------------------------------------------------------------------------

/** The top of the floor plate over the sole bars. */
export const SIDE_Y0 = 1.0;

/** The centre sill, floor, bolsters and cross bearers; the head stocks; brake gear; hoses and uncoupling levers. */
export function underframe(m: MeshBuilder, body: number, half: number, centre: number): void {
  m.scope("underframe", () => {
    block(m, "wgFrame", -body + 0.1, body - 0.1, 0.8, SIDE_Y0 + 0.02, -0.24, 0.24);
    for (const s of [-1, 1]) {
      sideBlock(m, "wgFrame", s, -body + 0.05, body - 0.05, 0.84, SIDE_Y0 + 0.02, half - 0.16, half - 0.07);
      sideBlock(m, "wgRib", s, -body + 0.054, body - 0.054, 0.83, 0.87, half - 0.2, half - 0.02);
    }
    block(m, "wgFrame", -body + 0.05, body - 0.05, SIDE_Y0 - 0.02, SIDE_Y0 + 0.04, -half + 0.06, half - 0.06);
    for (const c of [-centre, centre]) block(m, "wgFrame", c - 0.22, c + 0.22, 0.865, SIDE_Y0, -half + 0.16, half - 0.16);
    // the cross bearers between the bogies, tapering to the sole bars
    const free = centre - AXLE_HALF - WHEEL_R - 0.1;
    const n = Math.round(free / 0.85);
    for (let i = 0; i <= 2 * n; i++) {
      const x = (free * (i - n)) / n - 0.05;
      for (const s of [-1, 1]) m.slab("wgFrame", [[x, SIDE_Y0 - 0.01, s * 0.2], [x, 0.74, s * 0.2], [x, 0.74, s * 0.5], [x, 0.86, s * (half - 0.14)], [x, SIDE_Y0 - 0.01, s * (half - 0.14)]], [0.1, 0, 0]);
    }
  });
  m.scope("head stocks", () => { for (const e of [-1, 1]) endBlock(m, "wgBody", e, body - 0.05, body + 0.09, 0.72, SIDE_Y0 + 0.08, -half + 0.04, half - 0.04); });
  m.scope("air brake", () => {
    const cyl = ngon(12, 0.18, 0, 0.62, 0.68);
    m.sweep("hose", "x", cyl, 0.15, cyl, 0.7);
    m.rod("steel", [0.7, 0.68, 0.62], [1.05, 0.68, 0.62], 0.03, 6);
    for (const [z, x0, x1] of [[-0.62, -1.45, -0.35], [-0.62, 0.2, 0.8]] as const) { const tank = ngon(12, 0.2, 0, z, 0.66); m.sweep("hose", "x", tank, x0, tank, x1); }
    const pipe = ngon(6, 0.03, 0, 0.36, 0.78);
    m.sweep("hose", "x", pipe, -body + 0.1, pipe, body - 0.1);
    m.rod("steel", [-centre + 0.6, 0.6, 0], [centre - 0.6, 0.6, 0], 0.028, 6);
    block(m, "wgFrame", 0.96, 1.04, 0.55, 0.81, -0.1, 0.7);
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => {
    const x = e * (body + 0.13);
    for (const s of [-1, 1]) {
      // the uncoupling lever bent down under the corner, in its bracket
      rods(m, "steel", [[x, 0.86, s * 0.28], [x, 0.86, s * (half - 0.1)], [x, 0.56, s * (half - 0.1)]], 0.018, 5);
      endBlock(m, "wgRib", e, body + 0.08, body + 0.16, 0.82, 0.9, Math.min(s * 1.0, s * 1.05), Math.max(s * 1.0, s * 1.05));
      rods(m, "hose", [[e * (body + 0.05), 0.8, s * 0.42], [e * (body + 0.24), 0.74, s * 0.42], [e * (body + 0.29), 0.5, s * 0.4], [e * (body + 0.24), 0.36, s * 0.34]], 0.028, 6);
    }
  });
}

export function trucksAndCouplers(m: MeshBuilder, length: number, body: number, centre: number, couplerY: number): void {
  m.scope("trucks", () => {
    m.scope("front truck", () => m.bogie(() => casnub(m, centre)));
    m.scope("rear truck", () => m.bogie(() => casnub(m, -centre)));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front coupler" : "rear coupler", () => knuckleCoupler(m, e, body + 0.09, length / 2, couplerY));
}
