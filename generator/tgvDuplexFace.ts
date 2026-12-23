// The TGV Duplex power car's nose (tgvDuplex.ts): one painted surface (cabNose.ts,
// through seriesCab.ts `drawCabFace`) from the coupler hatch at the tip to the full
// section behind the cab door, with the photographed features on its own skin: the
// rounded beak and the hatch's seam, the slanting lamp glasses joined by the grille,
// the flat windscreen sunk between dark cheeks over its louvred sill, the roof lamp,
// the pointed cab side window, the number's hatch, and each livery's paint - the blue
// swoosh, or the dark canopy with its carmine edge.
//
// Measured on assets/tgv-duplex/ (docs/models/recognisable-trains.md, "tgv-duplex"):
// the side at 13.96 px/m on photo-duplex-cize-bolozon-2015.jpg's original, the front on
// photo-tgv-ouigo-n767-au-prs-rouvray-par-cramos.jpg, the rest from the close views.
// `d` is metres back from the tip, `lat` metres from the centre line, the viewer's right
// positive seen from ahead; heights over the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { drawCabFace, edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** Where the nose meets the body's constant section, the crown's height, the hatch's foot. */
export const NOSE_JOIN = 6.25;
export const NOSE_FOOT = 0.58;
/** The nose's flank below the sill of the wheel opening ends here, ahead of the leading wheel. */
export const NOSE_CHIN = 2.5;
/** The sill of the wheel opening: the flank's foot behind NOSE_CHIN. */
export const NOSE_SILL = 1.0;

/** The centre line [y, d]: the hatch tucked under at the chin, nearly upright in its middle and rounded over at its top, then one long convex rise of about 38 degrees easing into the roof. */
export const NOSE_PROFILE: Pt[] = [
  [NOSE_FOOT, 0.3], [0.66, 0.14], [0.78, 0.04], [0.93, 0], [1.1, 0.01], [1.24, 0.05], [1.36, 0.125], [1.46, 0.235], [1.54, 0.36], [1.6, 0.455],
  [1.75, 0.68], [1.9, 0.88], [2.05, 1.09], [2.3, 1.42], [2.5, 1.7], [2.72, 2.04], [3.0, 2.48], [3.24, 2.9], [3.46, 3.34], [3.64, 3.75],
  [3.8, 4.18], [3.92, 4.6], [4.01, 5.03], [4.07, 5.5], [4.1, NOSE_JOIN],
];
/** The nose's half width below the body's sill: the flanks tuck in under the hatch. */
export const NOSE_TUCK: Pt[] = [[NOSE_FOOT, 1.08], [0.66, 1.19], [0.77, 1.29], [0.87, 1.345]];

/** The painted grid: columns of the face, corner, run and side a half, and its rows. */
const COLS: [number, number, number, number] = [3, 12, 3, 1];
const ROWS = [NOSE_FOOT, 0.66, 0.77, 0.87, NOSE_SILL - 0.015, NOSE_SILL, 1.1, 1.2, 1.29, 1.37, 1.45, 1.53, 1.63, 1.75, 1.9, 2.05, 2.3, 2.5, 2.72, 3.0, 3.24, 3.46, 3.64, 3.8, 3.92, 4.01, 4.07, 4.1];

/** The livery's part of the nose. */
export interface NosePaint {
  /** The main colour, and the dark foot of the flanks over the leading bogie. */
  high: string;
  foot: string;
  /** The swoosh: its colour under the white line's edge. */
  swoosh?: { low: string; line: string };
  /** The dark canopy over the windscreen, bonnet and hatch top, with the coloured edge beside it. */
  canopy?: { mat: string; edge?: string; edgeLow?: string };
  /** A disc on the flank round the cab side window. */
  disc?: string;
  /** The covered sill (a plate with bolts) of the canopy liveries, or the open louvres. */
  sill: "louvres" | "plate";
}

/** The swoosh's lower line: the top of the blue by d (its white edge stands LINE above). */
export const SWOOSH: Pt[] = [[0, 0.84], [0.35, 0.87], [0.7, 0.95], [1.0, 1.07], [1.5, 1.33], [2, 1.57], [3, 1.98], [4, 2.38], [4.6, 2.6], [5.1, 2.71], [5.6, 2.75], [NOSE_JOIN, 2.75]];
export const LINE = 0.17;
/** The canopy's edge, half width by height, and the coloured strip's width beside it. */
const CANOPY: Pt[] = [[1.0, 0.8], [1.3, 0.85], [1.6, 0.88], [1.95, 0.98], [2.35, 1.0], [2.9, 0.98], [3.4, 0.95], [3.8, 0.98], [4.1, 0.98]];
const STRIP: Pt[] = [[1.5, 0], [1.75, 0.07], [2.0, 0.1], [2.4, 0.15], [3.0, 0.2], [3.5, 0.2], [4.1, 0.16]];
/** The canopy's rear edge: the seam behind the cab side window. */
export const CAB_SEAM = 4.5;
/** The disc round the cab side window (d, y, r). */
const DISC: [number, number, number] = [4.05, 2.2, 1.24];

/** The windscreen's dark recess, its glass and the sill under it, [lat, y]. */
const RECESS: Pt[] = [[-1.0, 2.33], [1.0, 2.33], [0.7, 3.26], [-0.7, 3.26]];
const GLASS: Pt[] = [[-0.66, 2.54], [0.66, 2.54], [0.62, 3.2], [-0.62, 3.2]];
/** The cab side window's five corners (d, y): its point forward. */
const SIDE_WINDOW: Pt[] = [[3.3, 3.0], [3.38, 3.09], [3.88, 3.27], [3.99, 3.21], [4.03, 2.93], [3.96, 2.84], [3.7, 2.74], [3.6, 2.76]];
const swell = (pts: readonly Pt[], k: number): Pt[] => {
  const [cx, cy] = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  return pts.map(([x, y]): Pt => { const l = Math.hypot(x - cx, y - cy); return [cx + ((x - cx) * (l + k)) / l, cy + ((y - cy) * (l + k)) / l]; });
};
/** A lamp unit's glass on the viewer's right: upright inside, a rounded point round the corner. */
const LAMP: Pt[] = [[0.37, 1.67], [0.74, 1.66], [0.86, 1.69], [0.93, 1.75], [0.95, 1.8], [0.92, 1.85], [0.84, 1.88], [0.37, 1.89]];
const GRILLE: [number, number, number, number] = [-0.33, 0.33, 1.67, 1.89];
/** The coupler hatch's seam, a broad D: over the beak from the centre, [lat, y], then down the flank, [d, y]. */
const HATCH: Pt[] = [[0, 1.575], [0.42, 1.565], [0.74, 1.515]];
const HATCH_SIDE: Pt[] = [[0.84, 1.4], [0.94, 1.25], [0.96, 1.07], [0.93, 0.9], [0.84, 0.76], [0.7, 0.66], [0.52, 0.6]];
/** The bonnet's seam round the lamps: from over the grille, [lat, y], then down the flank to the foot, [d, y]. */
const BONNET: Pt[] = [[0, 2.29], [0.35, 2.28], [0.65, 2.24]];
const BONNET_SIDE: Pt[] = [[1.37, 2.08], [1.36, 1.9], [1.33, 1.65], [1.29, 1.35], [1.25, 1.05], [1.21, 0.8]];
/** The number's hatch on the flank (d, y), and the seams round the cab door. */
const NUMBER_HATCH: Pt[] = [[1.5, 1.1], [1.47, 1.72], [2.2, 2.27], [2.33, 2.2], [2.36, 1.12], [2.3, 1.08], [1.55, 1.07]];
export const NOSE_DOOR: [number, number, number, number] = [5.25, 6.12, 1.16, 3.24];

function inside(x: number, y: number, pts: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
const yRange = (pts: readonly Pt[]): [number, number] => [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];

function noseLayers(p: NosePaint): NoseLayer[] {
  const out: NoseLayer[] = [];
  const face = (mat: string, name: string, pts: readonly Pt[]) => out.push({ mat, name, where: { face: true, y: yRange(pts) }, inside: (q) => Math.abs(q.u) <= 2 && inside(q.lat, q.y, pts) });
  // a polygon on both flanks, by (d, y)
  const flank = (mat: string, name: string, pts: readonly Pt[]) => out.push({ mat, name, where: { y: yRange(pts) }, inside: (q) => Math.abs(q.lat) > 0.85 && inside(q.d, q.y, pts) });
  if (p.swoosh) {
    const { low, line } = p.swoosh;
    out.push({ mat: line, name: "swoosh line", where: { y: [NOSE_FOOT, 3.0] }, inside: (q) => q.y <= edgeAt(SWOOSH, q.d) + LINE });
    out.push({ mat: low, name: "swoosh", where: { y: [NOSE_FOOT, 2.8] }, inside: (q) => q.y <= edgeAt(SWOOSH, q.d) });
  }
  if (p.disc) out.push({ mat: p.disc, name: "disc", where: { y: [0.9, 3.5] }, inside: (q) => Math.abs(q.lat) > 0.85 && Math.hypot(q.d - DISC[0], q.y - DISC[1]) <= DISC[2] });
  // the grey foot, climbing to the wheel opening's sill
  out.push({ mat: p.foot, name: "foot", where: { y: [NOSE_FOOT, 1.1] }, inside: (q) => q.y <= edgeAt([[0.9, NOSE_FOOT - 0.01], [1.3, 0.72], [1.8, 0.88], [2.5, 1.04], [NOSE_JOIN, 1.05]], q.d) });
  if (p.canopy) {
    const back = (q: NoseQuery) => q.d <= CAB_SEAM;
    const { mat, edge, edgeLow } = p.canopy;
    if (edge) out.push({ mat: edge, name: "canopy edge", where: { y: [1.5, 4.1] }, inside: (q) => back(q) && q.y >= 1.5 && Math.abs(q.lat) <= edgeAt(CANOPY, q.y) + edgeAt(STRIP, q.y) });
    if (edgeLow) out.push({ mat: edgeLow, name: "canopy edge foot", where: { y: [1.5, 2.0] }, inside: (q) => q.y >= 1.5 && q.y <= 1.98 && Math.abs(q.lat) <= edgeAt(CANOPY, q.y) + edgeAt(STRIP, q.y) });
    // its foot a bow across the coupler hatch, a third of the way down it
    out.push({ mat, name: "canopy", where: { y: [1.1, 4.1] }, inside: (q) => back(q) && q.y >= 1.18 + 0.38 * (q.lat / 0.88) ** 2 && Math.abs(q.lat) <= edgeAt(CANOPY, q.y) });
  }
  face("screenDark", "windscreen recess", RECESS);
  face(p.sill === "plate" ? p.canopy!.mat : "louvre", "windscreen sill", [[-0.98, 2.345], [0.98, 2.345], [0.91, 2.5], [-0.91, 2.5]]);
  face("cabGlass", "windscreen glass", GLASS);
  face("screenDark", "roof lamp frame", [[-0.24, 3.4], [0.24, 3.4], [0.2, 3.6], [-0.2, 3.6]]);
  face("lampCover", "right lamp glass", LAMP);
  face("lampCover", "left lamp glass", LAMP.map(([x, y]): Pt => [-x, y]));
  face("grille", "lamp grille", [[GRILLE[0], GRILLE[2]], [GRILLE[1], GRILLE[2]], [GRILLE[1], GRILLE[3]], [GRILLE[0], GRILLE[3]]]);
  flank("rubber", "cab side window frame", swell(SIDE_WINDOW, 0.05));
  flank("cabGlass", "cab side window", SIDE_WINDOW);
  return out;
}

/** The nose's face for a livery; `fittings` draws what stands on the skin. */
export function duplexFace(p: NosePaint, fittings: (m: MeshBuilder, n: CabNose) => void): SeriesCabFace {
  return {
    dJoin: NOSE_JOIN,
    joinBack: [[NOSE_FOOT, NOSE_CHIN], [NOSE_SILL - 0.015, NOSE_CHIN], [NOSE_SILL, NOSE_JOIN], [4.1, NOSE_JOIN]],
    dSide: 4.9,
    profile: NOSE_PROFILE,
    // broad and round in plan at the beak, a flat windscreen between round cheeks above it
    corner: [[NOSE_FOOT, 1.0], [0.87, 1.24], [1.1, 1.28], [1.6, 1.16], [2.3, 0.86], [2.6, 0.76], [3.3, 0.74], [4.1, 0.7]],
    cornerDepth: [[NOSE_FOOT, 1.45], [0.9, 1.7], [1.3, 1.8], [1.75, 2.15], [2.5, 2.2], [3.24, 1.75], [3.8, 1.2], [4.01, 0.9], [4.1, 0.05]],
    bulge: [[NOSE_FOOT, 0], [1.75, 0], [2.3, 0.02], [3.3, 0.06], [4.1, 0]],
    cols: COLS, tolerance: 0.018, wrap: true,
    rows: ROWS,
    roofFrom: 9,
    panes: [],
    layers: noseLayers(p),
    fittings,
  };
}

/** The face's paint: one colour under its layers. */
export function drawDuplexNose(m: MeshBuilder, f: SeriesCabFace, p: NosePaint, xTip: number, half: Pt[]): void {
  drawCabFace(m, f, 1, xTip, half, { sides: [], face: [[0, 9, p.high]], roof: p.high, skirt: p.foot, S: 9, A: 0, number: "" });
}

// --- fittings on the skin -------------------------------------------------------------------------

/** The column of the flank's point at depth d and height y (0 .. 4), on side s (+1 the +z side). */
function flankU(n: CabNose, d: number, y: number, s: number): number {
  let [a, b] = [0, 4];
  for (let i = 0; i < 26; i++) {
    const mid = (a + b) / 2;
    if (n.at(mid, y).d < d) a = mid;
    else b = mid;
  }
  return (-s * (a + b)) / 2;
}

/** The point of the skin as drawn (flat between the grid's lines, where the true surface bows out) and its normal. */
function skin(n: CabNose, u: number, y: number): { p: Vec3; v: Vec3 } {
  const k = Math.min(3, Math.floor(Math.abs(u)));
  const c = COLS[k]!;
  const i = Math.min(c - 1, Math.floor((Math.abs(u) - k) * c));
  const sg = u < 0 ? -1 : 1;
  const [ua, ub] = [sg * (k + i / c), sg * (k + (i + 1) / c)];
  const j = Math.max(0, Math.min(ROWS.length - 2, ROWS.findIndex((v) => v > y) - 1));
  const [y0, y1] = [ROWS[j]!, ROWS[j + 1]!];
  const [s, t] = [(u - ua) / (ub - ua), (y - y0) / (y1 - y0)];
  const [a, b, d, e] = [n.at(ua, y0).p, n.at(ub, y0).p, n.at(ua, y1).p, n.at(ub, y1).p];
  const p = [0, 1, 2].map((x) => (1 - t) * ((1 - s) * a[x]! + s * b[x]!) + t * ((1 - s) * d[x]! + s * e[x]!)) as Vec3;
  return { p, v: n.normal(u, y) };
}

/** Triangles laid on the skin `proud` off it, each split until its edges are short, its points placed by `u`. */
function lay(m: MeshBuilder, n: CabNose, mat: string, tris: readonly Pt[], u: (x: number, y: number) => number, proud: number, longest: number): void {
  const point = ([x, y]: Pt): Vec3 => {
    const c = u(x, y);
    const { p, v } = skin(n, c, y);
    return [p[0] + v[0] * proud, p[1] + v[1] * proud, p[2] + v[2] * proud];
  };
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const put = (a: Pt, b: Pt, c: Pt, depth: number): void => {
    const [ab, bc, ca] = [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1])];
    const l = Math.max(ab, bc, ca);
    if (l > longest && depth < 8) {
      if (l === ab) { const q = mid(a, b); put(a, q, c, depth + 1); put(q, b, c, depth + 1); }
      else if (l === bc) { const q = mid(b, c); put(a, b, q, depth + 1); put(a, q, c, depth + 1); }
      else { const q = mid(c, a); put(a, b, q, depth + 1); put(q, b, c, depth + 1); }
      return;
    }
    const [cx, cy] = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
    const v = n.normal(u(cx, cy), cy);
    const pts = [point(a), point(b), point(c)];
    m.facets(mat, pts, v);
    // its back, seen past the nose's outline
    m.facets(mat, pts, [-v[0], -v[1], -v[2]]);
  };
  for (let i = 0; i + 2 < tris.length; i += 3) put(tris[i]!, tris[i + 1]!, tris[i + 2]!, 0);
}

/** A line of width w along a polyline, as triangles, its joints mitred. */
function ribbon(pts: readonly Pt[], w: number, closed = false): Pt[] {
  const n = pts.length;
  const side = pts.map((p, i): Pt => {
    const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const dir = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; };
    const [u, v] = [!closed && i === 0 ? dir(p, b) : dir(a, p), !closed && i === n - 1 ? dir(a, p) : dir(p, b)];
    const t: Pt = [u[0] + v[0], u[1] + v[1]];
    const l = Math.hypot(...t) || 1;
    const k = w / 2 / Math.max(0.5, (t[0] * u[0] + t[1] * u[1]) / l);
    return [(-t[1] / l) * k, (t[0] / l) * k];
  });
  const out: Pt[] = [];
  for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
    const j = (i + 1) % n;
    const [p, q, a, b] = [pts[i]!, pts[j]!, side[i]!, side[j]!];
    const c: Pt[] = [[p[0] + a[0], p[1] + a[1]], [q[0] + b[0], q[1] + b[1]], [q[0] - b[0], q[1] - b[1]], [p[0] - a[0], p[1] - a[1]]];
    out.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!);
  }
  return out;
}

/** A smooth curve through points (Catmull-Rom), `k` pieces between each two. */
function smooth(pts: readonly Pt[], k: number): Pt[] {
  const out: Pt[] = [pts[0]!];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [b, c] = [pts[i]!, pts[i + 1]!];
    // the first point lies on the centre line: the curve runs on mirrored
    const a: Pt = i > 0 ? pts[i - 1]! : [2 * b[0] - c[0], c[1]];
    const d = pts[i + 2] ?? c;
    for (let j = 1; j <= k; j++) {
      const t = j / k;
      const f = (x: 0 | 1): number => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}

/** A seam on both halves of the nose as one smooth line of width w: over the face from the centre [lat, y], then down the flank [d, y]. */
function seam(m: MeshBuilder, n: CabNose, face: readonly Pt[], side: readonly Pt[], w: number): void {
  // smoothed by its lateral place on the face, by its depth down the flank: the skin's own columns are uneven
  const us = [...face.map(([x, y]) => n.uAt(x, y)), ...side.map(([d, y]) => flankU(n, d, y, -1))];
  const at = [...face, ...side].map(([, y], i) => ({ ...n.at(us[i]!, y), y }));
  const [lats, depths] = [smooth(at.map((q): Pt => [q.lat, q.y]), 5), smooth(at.map((q): Pt => [q.d, q.y]), 5)];
  const on = lats.map(([x, y], i) => skin(n, x < 0.8 ? n.uAt(x, y) : flankU(n, depths[i]![0], y, -1), y));
  const rail = on.map(({ p, v }, i) => {
    const [a, b] = [on[Math.max(0, i - 1)]!.p, on[Math.min(on.length - 1, i + 1)]!.p];
    const t: Vec3 = i === 0 ? [0, 0, -1] : [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const x: Vec3 = [v[1] * t[2] - v[2] * t[1], v[2] * t[0] - v[0] * t[2], v[0] * t[1] - v[1] * t[0]];
    const l = Math.hypot(...x) || 1;
    const at = (k: number): Vec3 => [0, 1, 2].map((q) => p[q]! + v[q]! * 0.01 + (x[q]! * k) / l) as Vec3;
    return { a: at(w / 2), b: at(-w / 2), v };
  });
  for (const s of [1, -1]) {
    const f = (p: Vec3): Vec3 => [p[0], p[1], p[2] * s];
    for (let i = 0; i + 1 < rail.length; i++) {
      const [p, q] = [rail[i]!, rail[i + 1]!];
      const tris = [p.a, q.a, q.b, p.a, q.b, p.b].map(f);
      const v = f(p.v);
      m.facets("seam", tris, v);
      m.facets("seam", tris, [-v[0], -v[1], -v[2]]);
    }
  }
}

const fan = (pts: readonly Pt[]): Pt[] => pts.slice(1, -1).flatMap((_, i): Pt[] => [pts[0]!, pts[i + 1]!, pts[i + 2]!]);

/** The SNCF tile of 2005: its left edge a curve, wider at the top right, w wide about (x, y). */
const tile = (w: number, h: number): Pt[] => [[-0.46 * w, -0.5 * h], [0.5 * w, -0.5 * h], [0.5 * w, 0.4 * h], [0.1 * w, 0.5 * h], [-0.5 * w, 0.5 * h], [-0.42 * w, 0.1 * h]];

/** Tools for the liveries' lettering on a flank: centred at d, reading left to right from outside. */
export interface FlankPen {
  s: number;
  text(t: string, d: number, y: number, h: number, mat: string, stroke?: number): void;
  tile(d: number, y: number, w: number, h: number): void;
}

/** What stands on every nose, and the livery's lettering drawn by `letter` on each flank. */
export function noseFittings(p: NosePaint, number: string, numberMat: string, letter: (pen: FlankPen) => void): (m: MeshBuilder, n: CabNose) => void {
  return (m, n) => {
    const onFace = (mat: string, tris: readonly Pt[], proud = 0.006, longest = 0.2) => lay(m, n, mat, tris, (x, y) => n.uAt(x, y), proud, longest);
    m.scope("hatch seams", () => {
      seam(m, n, HATCH, HATCH_SIDE, 0.022);
      seam(m, n, BONNET, BONNET_SIDE, 0.016);
      onFace("seam", ribbon([[0, 0.76], [0, 1.57]], 0.014), 0.008, 0.12);
    });
    m.scope("coupler opening", () => onFace("rubber", fan([[-0.13, 0.62], [0.13, 0.62], [0.11, 0.76], [-0.11, 0.76]]), 0.01, 0.07));
    m.scope("lamps", () => {
      for (const s of [1, -1])
        m.scope(s > 0 ? "left lamps" : "right lamps", () => {
          m.scope("headlamp", () => n.plate("lampWhite", s * 0.74, 1.775, disc(0.09), 0.014, 0.02));
          m.scope("tail lamp", () => n.plate("lampRed", s * 0.53, 1.775, disc(0.064), 0.012, 0.02));
        });
      m.scope("roof lamp", () => onFace("lampWhite", fan([[-0.2, 3.43], [0.2, 3.43], [0.17, 3.57], [-0.17, 3.57]]), 0.008));
    });
    m.scope("grille slats", () => {
      const mat = p.canopy ? "screenDark" : "slat";
      for (let i = 0; i < 9; i++) {
        const x = GRILLE[0] + 0.05 + (i * (GRILLE[1] - GRILLE[0] - 0.1)) / 8;
        onFace(mat, ribbon([[x, GRILLE[2] + 0.015], [x, GRILLE[3] - 0.015]], 0.03), 0.01, 0.4);
      }
    });
    m.scope("windscreen fittings", () => {
      if (p.sill === "louvres")
        for (const x of [-0.6, -0.2, 0.2, 0.6]) onFace("frame", ribbon([[x * 1.02, 2.35], [x, 2.49]], 0.022), 0.012, 0.3);
      else for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) onFace("rubber", ribbon([[x - 0.02, 2.42], [x + 0.02, 2.42]], 0.035), 0.008, 0.3);
      // the pane's frame, and the one big wiper parked across its lower corner
      onFace("frame", ribbon(GLASS, 0.022, true), 0.008, 0.25);
      onFace("rubber", ribbon([[0.36, 2.52], [-0.1, 2.66], [-0.36, 2.86], [-0.42, 3.05]], 0.028), 0.02, 0.25);
    });
    if (p.canopy)
      m.scope("nose emblem", () => {
        const at = (pts: readonly Pt[], y: number): Pt[] => pts.map(([a, b]): Pt => [a, b + y]);
        onFace("logo", at(fan(tile(0.42, 0.14)), 2.1), 0.008);
        onFace("white", strokeText("SNCF", -strokeWidth("SNCF", 0.06, 0.018) / 2, 2.063, 0.075, 0.06, 0.018, false, 0.016), 0.014);
      });
    // the plate over the leading bogie, out to the skin all along the opening
    m.scope("wheel arch", () => {
      const ds = [NOSE_CHIN, 3.2, 4.0, 4.9, NOSE_JOIN];
      const at = (d: number, s: number): [number, number] => { const p = n.at(flankU(n, d, NOSE_SILL + 0.001, s), NOSE_SILL + 0.001).p; return [p[0], p[2]]; };
      const plan = [...ds.map((d) => at(d, 1)), ...ds.slice().reverse().map((d) => at(d, -1))].reverse();
      m.loft("under", plan, NOSE_SILL - 0.03, plan, NOSE_SILL, true);
      m.cap("under", plan, NOSE_SILL - 0.03, false);
      // and the wall ahead of its wheels, from flank to flank
      const ys = [NOSE_FOOT + 0.01, ...ROWS.filter((y) => y > NOSE_FOOT && y < NOSE_SILL - 0.02), NOSE_SILL - 0.016];
      const edge = (u: number, y: number): Vec3 => { const p = n.at(u, y).p; return [p[0] + 0.01, y + (y > 0.95 ? 0.01 : 0), p[2] - 0.002 * Math.sign(p[2])]; };
      const wall = [...ys.map((y) => edge(4, y)), ...ys.slice().reverse().map((y) => edge(-4, y))];
      m.slab("under", wall, [0.05, 0, 0]);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right flank" : "left flank", () => {
        const on = (mat: string, tris: readonly Pt[], proud = 0.006, longest = 0.3) => lay(m, n, mat, tris, (d, y) => flankU(n, d, y, s), proud, longest);
        const write = (t: string, d: number, y: number, h: number, mat: string, stroke = h * 0.14, longest = 0.3): void => {
          const [w, gap] = [h * 0.58, h * 0.18];
          on(mat, strokeText(t, -strokeWidth(t, w, gap) / 2, y, h, w, gap, false, stroke).map(([u, v]): Pt => [d - s * u, v]), 0.014, longest);
        };
        m.scope("number hatch", () => {
          on("seam", ribbon(NUMBER_HATCH, 0.014, true));
          write(number, 1.99, 1.19, 0.26, numberMat, 0.036, 0.16);
          on("seam", ribbon([[2.55, 1.2], [2.78, 1.2], [2.78, 1.52], [2.55, 1.52]], 0.012, true));
        });
        m.scope("cab seam", () => on("seam", ribbon([[CAB_SEAM, 1.06], [CAB_SEAM, 2.0], [CAB_SEAM, 3.0], [CAB_SEAM, 3.5], [CAB_SEAM, 3.72], [CAB_SEAM, 3.84]], 0.022)));
        m.scope("cab door", () => {
          const [a, b, y0, y1] = NOSE_DOOR;
          on("seam", ribbon([[a, y0], [b, y0], [b, y1], [a, y1]], 0.02, true));
          on("seam", ribbon([[a + 0.09, 2.98], [b - 0.09, 2.98]], 0.03));
          // the step under it and the handrails beside it
          on("frame", fan([[a + 0.25, y0 + 0.02], [b - 0.25, y0 + 0.02], [b - 0.25, y0 + 0.24], [a + 0.25, y0 + 0.24]]), 0.012);
          for (const d of [a - 0.09, b + 0.02]) on("rubber", ribbon([[d, 1.4], [d, 2.62]], 0.035), 0.02, 0.8);
        });
        letter({ s, text: (t, d, y, h, mat, stroke) => write(t, d, y, h, mat, stroke), tile: (d, y, w, h) => {
          on("logo", fan(tile(w, h)).map(([x, v]): Pt => [d - s * x, y + v]), 0.01);
          write("SNCF", d - s * 0.03 * w, y - 0.17 * h, h * 0.34, "white", h * 0.055);
        } });
      });
  };
}

const disc = (r: number): Pt[] => Array.from({ length: 14 }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / 14), r * Math.sin((2 * Math.PI * i) / 14)]);
