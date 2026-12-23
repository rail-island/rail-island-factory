// The Siemens Vectron's cab end (vectron.ts; docs/models/vectron.md): one painted surface
// (cabNose.ts, through busFace.ts `drawFaceOn`) from the module's foot over the buffer beam up to the
// roof dome and back to the seam ahead of the cab door, with the grille's louvres, the lamp units, the
// wipers and the rails standing on it, and the crash beam, the buffers, the coupling and the plough
// below. Measured by a camera fit over five photographs (assets/vectron/SOURCES.md).
//
// `d` is metres back from the tip, `lat` metres from the centre line, the reader's right positive as
// seen from ahead of that end.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The nose's foremost point (the crease under the windscreen), |x|. */
export const TIP = 9.05;
/** The seam where the cab module meets the body, |x|. */
export const SEAM = 7.86;
/** The body's half width, the module's foot, the edge of the roof, the roof's kink and its crown. */
export const HW = 1.503;
export const FOOT = 1.4;
export const EAVE = 3.37;
/** The cross-section above the frame: [z, y] from the foot to the crown. */
export const SECTION: ReadonlyArray<readonly [number, number]> = [[HW, FOOT], [HW, EAVE], [1.33, 3.6], [1.055, 3.9], [0.75, 3.975], [0.3, 4.01]];

/** The centre line: a forward-leaning lower face up to the crease, the ledge, the raked windscreen, the dome. */
const PROFILE: Pt[] = [[FOOT, 0.085], [2.0, 0.03], [2.36, 0], [2.42, 0.02], [2.6, 0.1], [3.575, 0.49], [3.66, 0.62], [3.855, 0.87], [3.95, 1.03], [4.01, 1.17]];
const CORNER: Pt[] = [[FOOT, 0.55], [2.4, 0.55], [2.7, 0.6], [3.575, 0.5], [3.72, 0.33], [3.9, 0.25], [4.01, 0.1]];
const DEPTH: Pt[] = [[FOOT, 0.42], [2.36, 0.42], [2.6, 0.48], [3.575, 0.58], [3.72, 0.38], [3.9, 0.2], [4.01, 0.02]];
const BOW: Pt[] = [[FOOT, 0.1], [2.6, 0.1], [3.575, 0.12], [3.72, 0.06], [3.9, 0.02], [4.01, 0]];

/** The grille either side of the centre panel: its four black bars from the lamp unit in to the panel, their heights at lat 1.07 and 0.29. */
const BAR = 0.045;
const G_OUT = 1.075;
/** The centre panel's half width at height y: 0.29 m at the grille's top, 0.2 m at its foot. */
export const panelHalf = (y: number): number => 0.2 + (0.09 * (y - 1.49)) / 0.47;
/** The i-th bar's middle at lateral distance a (0 the lowest). */
export const barY = (i: number, a: number): number => {
  const t = (a - 0.29) / (G_OUT - 0.29);
  return 1.515 + i * 0.15 + t * i * 0.02;
};


/** What a livery paints on a cab end (material keys). */
export interface VectronEnd {
  /** Everything not named below. */
  base: string;
  /** Colours below an edge given over |x|, [|x|, y] with ascending |x|: the side's sweeps carried round the corner; later over earlier. */
  below: ReadonlyArray<{ mat: string; edge: readonly Pt[] }>;
  /** The centre panel's colour down to the foot, where a strip under the grille has another. */
  panel?: string;
  /** The dome between the windscreen's head and the roof. */
  dome?: string;
  /** The louvres between the black bars. */
  louvre: string;
  /** Lettering on the hatch: strokes or triangles in [lat, y]. */
  marks: ReadonlyArray<{ name: string; mat: string; tris: ReadonlyArray<readonly [number, number]>; proud?: number }>;
}

/** The hatch's outline at height y. */
const hatchHalf = (y: number): number => 1.07 + (0.05 * (y - FOOT)) / (2.36 - FOOT);

function faceOf(p: VectronEnd): BusFace {
  const layers: NoseLayer[] = p.below.map((b, i): NoseLayer => ({ mat: b.mat, name: `sweep ${i + 1}`, inside: (q) => q.y <= edgeAt(b.edge, TIP - q.d) }));
  if (p.dome) layers.push({ mat: p.dome, name: "dome", inside: (q) => q.y >= 3.575 && Math.abs(q.lat) <= 1.16 - (0.12 * (q.y - 3.575)) / 0.33 });
  const face: SeriesCabFace = {
    dJoin: TIP - SEAM, dSide: 0.62, profile: PROFILE, corner: CORNER, cornerDepth: DEPTH, bulge: BOW,
    rows: [FOOT, 2.0, 2.36, 2.42, 2.605, 2.93, 3.25, 3.575, 3.72, 3.855, 3.95, 4.01],
    cols: [3, 4, 1, 1], tolerance: 0.025, roofFrom: 9, panes: [], layers,
    fittings: (m, n) => fittings(m, n, p),
  };
  return { face, bands: [[FOOT, 9, p.base]], roof: p.dome ?? p.base };
}

/**
 * A field of paint laid `proud` off the skin, following it: between a lower and an upper edge over
 * lat, its columns at `lats` (and at the skin's own facet lines between them), its rows at the
 * heights the skin bends at.
 */
function patch(n: CabNose, mat: string, lats: readonly number[], lo: (lat: number) => number, hi: (lat: number) => number, proud: number, rows: readonly number[] = [], skirt = false): void {
  const tris: Pt[] = [];
  const at = (lat: number, k: number): Pt => {
    const [a, b] = [lo(lat), hi(lat)];
    const ys = [a, ...rows, b];
    return [lat, ys[k]!];
  };
  for (let i = 0; i + 1 < lats.length; i++)
    for (let k = 0; k <= rows.length; k++) {
      const [a, b, c, d] = [at(lats[i]!, k), at(lats[i + 1]!, k), at(lats[i + 1]!, k + 1), at(lats[i]!, k + 1)];
      if (Math.abs(b[1] - c[1]) > 1e-6) tris.push(a, b, c);
      if (Math.abs(a[1] - d[1]) > 1e-6) tris.push(a, c, d);
    }
  n.decal(mat, tris, proud);
  if (!skirt) return;
  // its edges down into the skin, so that no view from below sees under the field
  const K = rows.length + 1, last = lats.length - 1;
  const mid = off(n, lats[Math.floor(last / 2)]!, (lo(lats[0]!) + hi(lats[0]!)) / 2, 0);
  const wall = (a: Pt, b: Pt) => {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return;
    const [p, q, r, t] = [off(n, a[0], a[1], proud), off(n, b[0], b[1], proud), off(n, b[0], b[1], -0.004), off(n, a[0], a[1], -0.004)];
    n.m.facets(mat, [p, q, r, p, r, t], [0, p[1] - mid[1], p[2] - mid[2]]);
  };
  for (let i = 0; i < last; i++) wall(at(lats[i]!, 0), at(lats[i + 1]!, 0));
  for (const i of [0, last]) for (let k = 0; k < K; k++) wall(at(lats[i]!, k), at(lats[i]!, k + 1));
}
/** The lamp unit's lower and upper edge at |lat|, its frame's width taken off. */
const lampLo = (k: number) => (a: number): number => edgeAt([[1.085, 1.49 + k], [1.33, 1.49 + k], [1.4 - k / 2, 1.53 + k], [1.44 - k, 1.68]], Math.abs(a));
const lampHi = (k: number) => (a: number): number => 2.035 - k + (Math.abs(a) - 1.085) * 0.29;

function paint(n: CabNose, p: VectronEnd): void {
  const m = n.m;
  // the windscreen: one black surround, two panes either side of the pillar
  const mid = [2.93, 3.25];
  m.scope("windscreen surround", () => patch(n, "screenBlack", [-1.15, -1.09, -1.02, -0.94, -0.6, 0, 0.6, 0.94, 1.02, 1.09, 1.15], () => 2.605, () => 3.572, 0.026, mid, true));
  m.scope("panes", () => { for (const s of [-1, 1]) patch(n, "glass", [0.055, 0.6, 0.94, 1.02, 1.105].map((a) => s * a), () => 2.655, () => 3.53, 0.032, mid, true); });
  // the top headlight's glazed panel in the dome
  m.scope("top lamp panel", () => patch(n, "lampPanel", [-0.288, 0.288], () => 3.59, () => 3.85, 0.008, [3.72]));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const b = BAR / 2, L = [G_OUT + 0.012, 0.953, 0.635, 0.3];
      m.scope("grille field", () => {
        patch(n, "grilleBlack", L.map((a) => s * a), (a) => barY(0, Math.abs(a)) - b, (a) => barY(3, Math.abs(a)) + b, 0.006);
        // its slanted inner end
        const lo = barY(0, 0.3) - b, hi = barY(3, 0.3) + b, a0 = panelHalf(lo);
        n.decal("grilleBlack", [[s * 0.3, lo], [s * 0.3, hi - 0.03], [s * a0, lo]], 0.006);
      });
      if (p.panel) m.scope("centre panel", () => patch(n, p.panel!, [0, s * panelHalf(FOOT), s * panelHalf(1.5)], (a) => (Math.abs(a) <= panelHalf(FOOT) + 1e-9 ? FOOT + 0.002 : 1.5), () => 1.5, 0.004));
      const at = [1.085, 1.2, 1.3, 1.37, 1.41, 1.44];
      m.scope("lamp frame", () => patch(n, "grilleBlack", at.map((a) => s * a), lampLo(0), lampHi(0), 0.008, [1.75], true));
      m.scope("lamp case", () => patch(n, "lampCase", [1.1, 1.2, 1.3, 1.37, 1.405].map((a) => s * a), lampLo(0.035), lampHi(0.035), 0.012, [1.75]));
    });
}

/** A thin strip on the skin along a polyline in [lat, y], `w` wide. */
function strip(n: CabNose, mat: string, line: readonly Pt[], w: number, proud: number): void {
  const tris: Pt[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    const q: Pt[] = [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]];
    tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  n.decal(mat, tris, proud);
}

/** A point standing `proud` off the skin at (lat, y). */
function off(n: CabNose, lat: number, y: number, proud: number): Vec3 {
  const f = n.frameAt(lat, y);
  return [f.p[0] + f.n[0] * proud, f.p[1] + f.n[1] * proud, f.p[2] + f.n[2] * proud];
}

function fittings(m: MeshBuilder, n: CabNose, p: VectronEnd): void {
  m.scope("paint", () => paint(n, p));
  m.scope("grille louvres", () => {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const g = BAR / 2;
        const lo = (a: number) => barY(i, a) + g, hi = (a: number) => barY(i + 1, a) - g;
        const inner = (y: number) => panelHalf(y) + 0.012;
        const cols = [0, 0.5, 1];
        const at = (t: number, top: boolean): Pt => {
          const a0 = inner(top ? hi(0.29) : lo(0.29));
          const a = a0 + (G_OUT - 0.005 - a0) * t;
          return [a, top ? hi(a) : lo(a)];
        };
        const P = (q: Pt, d: number) => off(n, s * q[0], q[1], d);
        const out: Vec3 = n.normal(n.uAt(s * 0.7, 1.75), 1.75);
        const T = 0.028;
        for (let c = 0; c + 1 < cols.length; c++) {
          const [a, b, cc, d] = [at(cols[c]!, false), at(cols[c + 1]!, false), at(cols[c + 1]!, true), at(cols[c]!, true)];
          const [fa, fb, fc, fd] = [P(a, T), P(b, T), P(cc, T * 0.6), P(d, T * 0.6)];
          m.facets(p.louvre, [fa, fb, fc, fa, fc, fd], out);
          m.facets(p.louvre, [fd, fc, P(cc, -0.002), fd, P(cc, -0.002), P(d, -0.002)], [0, 1, 0]);
          m.facets(p.louvre, [fa, fb, P(b, -0.002), fa, P(b, -0.002), P(a, -0.002)], [0, -1, 0]);
        }
        const [a, d] = [at(0, false), at(0, true)];
        m.facets(p.louvre, [P(a, T), P(d, T * 0.6), P(d, -0.002), P(a, T), P(d, -0.002), P(a, -0.002)], [0, 0, n.s.e * s]);
        const [b, c] = [at(1, false), at(1, true)];
        m.facets(p.louvre, [P(b, T), P(c, T * 0.6), P(c, -0.002), P(b, T), P(c, -0.002), P(b, -0.002)], [0, 0, -n.s.e * s]);
      }
  });
  m.scope("hatch seams", () => {
    const top = 2.345;
    strip(n, "seam", [-1.12, -0.953, -0.635, -0.318, 0, 0.318, 0.635, 0.953, 1.12].map((a): Pt => [a, top]), 0.022, 0.008);
    for (const s of [-1, 1]) strip(n, "seam", [[s * hatchHalf(top), top], [s * hatchHalf(2.08), 2.08]], 0.018, 0.0085);
    for (const s of [-1, 1]) strip(n, "seam", [[s * hatchHalf(1.485), 1.485], [s * hatchHalf(1.41), 1.41]], 0.018, 0.0085);
    if (!p.panel) for (const s of [-1, 1]) strip(n, "seam", [[s * panelHalf(1.485), 1.485], [s * panelHalf(1.41), 1.41]], 0.01, 0.0085);
  });
  m.scope("lamp units", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const disc = (mat: string, lat: number, y: number, r: number, proud: number, k = 12) =>
          n.plate(mat, s * lat, y, ngon(k, r, 0, 0, 0) as Pt[], proud, 0.02);
        m.scope("main beam", () => { disc("lampRim", 1.262, 1.88, 0.135, 0.02); disc("lampHead", 1.262, 1.88, 0.08, 0.028); });
        m.scope("headlight", () => { disc("lampRim", 1.262, 1.655, 0.137, 0.02); disc("lampHead", 1.29, 1.655, 0.082, 0.028); });
        m.scope("tail lamp", () => disc("lampRed", 1.165, 1.655, 0.032, 0.028, 8));
      });
    m.scope("top headlight", () => { n.plate("rim", 0, 3.7, ngon(12, 0.085, 0, 0, 0) as Pt[], 0.012, 0.02); n.plate("lampHead", 0, 3.7, ngon(12, 0.065, 0, 0, 0) as Pt[], 0.02, 0.02); });
  });
  m.scope("rails", () => {
    for (const [a, b] of [[-1.08, -0.42], [-0.3, 0.3], [0.42, 1.08]] as const) m.rod("handrail", off(n, a, 2.5, 0.05), off(n, b, 2.5, 0.05), 0.015, 6);
    // the bent grab rails round the corner behind the lamp units
    for (const s of [-1, 1]) {
      const pts = [[1.44, 2.385, 0], [1.475, 2.375, 0.035], [1.485, 1.68, 0.035], [1.472, 1.5, 0.035], [1.44, 1.475, 0]].map(([a, y, d]) => off(n, s * a!, y!, d!));
      for (let i = 0; i + 1 < pts.length; i++) m.rod("handrail", pts[i]!, pts[i + 1]!, 0.014, 6, false);
      n.plate("screenBlack", s * 1.487, 1.965, ngon(8, 0.065, 0, 0, 0) as Pt[], 0.008, 0.02);
    }
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const base = off(n, s * 0.56, 2.47, 0.045), knee = off(n, s * 0.12, 3.12, 0.05);
      m.rod("rubber", base, knee, 0.014, 5);
      m.rod("rubber", off(n, s * 0.5, 2.47, 0.045), off(n, s * 0.1, 3.05, 0.05), 0.009, 4);
      m.rod("rubber", off(n, s * 0.12, 2.72, 0.045), off(n, s * 0.11, 3.465, 0.045), 0.018, 4);
      n.plate("rubber", s * 0.56, 2.47, [[-0.05, -0.04], [0.05, -0.04], [0.05, 0.04], [-0.05, 0.04]], 0.05, 0.06);
    }
    // the two camera boxes on the ledge
    for (const lat of [-0.36, 0.36]) n.plate("rubber", lat, 2.5, [[-0.05, -0.07], [0.05, -0.07], [0.05, 0.05], [-0.05, 0.05]], 0.08, 0.09);
  });
  p.marks.forEach((k) => m.scope(k.name, () => n.decal(k.mat, k.tris.map(([x, y]): Pt => [x, y]), k.proud ?? 0.004)));
}

/** A number or name in strokes on the hatch, its left edge at `lat`. */
export function noseText(name: string, mat: string, text: string, centre: number, y: number, h: number): { name: string; mat: string; tris: Pt[] } {
  const w = h * 0.54, gap = h * 0.14;
  return { name, mat, tris: strokeText(text, centre - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.19) };
}

/** Draws the cab end `e` (+1 cab 1 at +X). */
export function vectronFace(m: MeshBuilder, e: 1 | -1, p: VectronEnd): void {
  m.scope("nose", () => drawFaceOn(m, faceOf(p), e, e * TIP, SECTION));
  m.scope("lower end", () => lowerEnd(m, e));
}

/** The crash beam with its side steps, the buffer blocks, the buffers, the coupling and the plough. */
function lowerEnd(m: MeshBuilder, e: number): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, ...X(x0, x1), y0, y1, z0, z1);
  m.scope("crash beam", () => {
    box("underframe", 8.2, 8.62, 0.62, 1.385, -1.0, 1.0);
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      // the step box at the corner: its frame round two dark recesses
      box("frame", 8.27, 8.8, 0.6, 1.385, ...z(1.0, 1.36));
      for (const [y0, y1] of [[1.0, 1.24], [0.68, 0.9]] as const) {
        const [a, b] = X(8.36, 8.72);
        const zz = s * 1.364;
        m.facets("recess", [[a, y0, zz], [b, y0, zz], [b, y1, zz], [a, y0, zz], [b, y1, zz], [a, y1, zz]], [0, 0, s]);
        box("tread", 8.38, 8.7, y0 + 0.005, y0 + 0.03, ...z(1.366, 1.395));
      }
      // the buffer block with its tread plate and name bar
      box("frame", 8.6, 9.0, 0.88, 1.29, ...z(0.5, 0.999));
      box("tread", 8.55, 9.06, 1.291, 1.39, ...z(0.44, 1.28));
      m.scope("buffer", () => {
        const disc = ngon(12, 0.17, 0, s * 0.875, 1.05), stem = ngon(10, 0.1, 0, s * 0.875, 1.05);
        m.sweep("frame", "x", disc, ...pair(X(8.99, 9.2), disc));
        m.sweep("steel", "x", stem, ...pair(X(9.19, 9.44), stem));
        const zc = s * 0.875, y = 1.05;
        const head: Ring = [[zc - 0.31, y - 0.12], [zc - 0.25, y - 0.18], [zc + 0.25, y - 0.18], [zc + 0.31, y - 0.12], [zc + 0.31, y + 0.12], [zc + 0.25, y + 0.18], [zc - 0.25, y + 0.18], [zc - 0.31, y + 0.12]];
        m.scope("head", () => m.sweep("bufferPlate", "x", head, ...pair(X(9.43, 9.49), head)));
      });
    }
  });
  m.scope("coupling", () => {
    box("tread", 8.6, 8.98, 1.33, 1.375, -0.3, 0.3);
    box("underframe", 8.6, 9.2, 0.97, 1.13, -0.07, 0.07);
    box("hook", 9.12, 9.24, 0.92, 1.2, -0.05, 0.05);
    for (const z of [-0.09, 0.09]) box("hook", 9.12, 9.18, 0.6, 1.0, z - 0.018, z + 0.018);
    box("hook", 9.1, 9.2, 0.55, 0.61, -0.12, 0.12);
    // the brake hoses, their cocks red and yellow
    for (const [z, mat] of [[-0.42, "hoseRed"], [-0.32, "hoseYellow"], [0.36, "hoseRed"]] as const) {
      box(mat, 8.61, 8.75, 1.14, 1.22, z - 0.03, z + 0.03);
      m.rod("rubber", [e * 8.72, 1.13, z], [e * 8.85, 0.62, z * 0.75], 0.025, 6);
    }
  });
  m.scope("plough", () => {
    // a separate vee of two leaning plates, their point ahead, each with its foot cut away between two tabs
    const top = 0.44;
    const at = (s: number, t: number, y: number): Vec3 => {
      // the plate's plane: from the point (top 8.6, foot 8.84) back to the outer edge (8.17, 8.3)
      const k = (top - y) / (top - 0.15);
      return [e * (8.6 + 0.24 * k + (-0.39 - 0.15 * k) * t), y, s * 1.07 * t];
    };
    for (const s of [-1, 1])
      for (const [t0, t1, y] of [[0, 0.15, 0.15], [0.152, 0.6, 0.23], [0.602, 1, 0.155]] as const)
        m.slab("plough", [at(s, t0, y), at(s, t1, y), at(s, t1, top), at(s, t0, top)], [-e * 0.025, 0, 0]);
    box("underframe", 8.0, 8.17, 0.36, 0.64, -0.85, 0.85);
  });
}

/** `sweep`'s remaining arguments for one ring from a to b. */
function pair([a, b]: [number, number], ring: Ring): [number, Ring, number] {
  return [a, ring, b];
}
