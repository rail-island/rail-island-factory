// The DB 101's shell and its two cab ends (deBr101.ts). Measured with four cameras fitted together over
// the photographs (assets/db-101/SOURCES.md): 101 021, 101 104 and 101 115 three-quarter from one side,
// 101 013 from the other, scaled by the 19.1 m over the buffers, the wheels on the rail and the side-on
// 101 009 (41.05 px/m); 0.8 - 1.7 px rms, about 2 cm on the cab:
//
// - the face is one flat panel, 2.33 m wide, upright in plan from edge to edge and bent only in profile:
//   11 degrees of lean at its foot (1.33 m) growing to 31 degrees across the windscreen (2.66 - 3.41 m);
//   over the screen it rolls into the roof at 3.82 m. Nothing overhangs the screen on any photograph;
// - a crisp edge, then a nearly flat corner facet running back 0.60 m at the foot and 0.75 m at the eaves
//   to a crease on the side wall, which passes just ahead of the cab window and climbs the roof's slope;
// - below the face an open, black headstock between two corner fairings that carry on the facets
//   down to 0.66 m, each with its step opening, their front foot cut off at a slant;
// - side walls upright to 3.32 m, the slopes in to 1.22 m at 3.87 m; the cab roofs rise on from there to
//   4.08 m (0.93 m) at their rear edge, where the deck of the pantographs begins.
//
// An end is drawn at +x and turned for the other; a face's u is the reader's right.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, type Place } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the length over the buffers (19.1 m), half the body's width. */
export const HALF = 9.55;
export const W = 1.49;
/** The skirt's foot, the joint of its lower panels, the face's foot, the top of the traffic red grey band, the eaves, the slope's top, the cab roof's crest. */
export const FOOT = 0.66;
export const JOINT = 1.06;
export const CHIN = 1.33;
export const BAND = 1.43;
export const EAVES = 3.32;
export const SHOULDER = 3.87;
export const CREST = 4.08;
/** The half width at the slope's top and at the crest; where the cab roof ends, |x|. */
export const SHOULDER_W = 1.216;
export const CREST_W = 0.93;
export const CAB_X = 5.95;
/** Under the floor between the skirts: clear of the wheels. */
export const FLOOR = 1.3;
/** Where the corner facet meets the side wall below the face's foot, and the headstock's bulkhead. */
const KNEE = 8.47;
/** The half width between the corner fairings. */
const GAP_W = 1.04;

/** The face's profile [y, x]. */
export const FACE: Table = [
  [CHIN, 9.071], [1.55, 9.03], [1.85, 8.953], [2.22, 8.829], [2.42, 8.742], [2.64, 8.634], [3.43, 8.156], [3.6, 8.035], [3.74, 7.905], [3.82, 7.79],
];
/** The crease on the side wall [y, x], at the face's own heights below the screen so that the facet between them shades evenly; over the eaves it climbs the slope to the face's head. */
export const CREASE: Table = [
  [CHIN, KNEE], [BAND, 8.439], [1.55, 8.402], [1.85, 8.293], [2.22, 8.136], [2.42, 8.042], [2.64, 7.935], [3, 7.7], [EAVES, 7.44], [3.82, 7.79],
];
/** The roof in front of the crest's rise: the face's head runs back to here at the slope's top. */
const BROW: Table = [[3.82, 7.79], [3.853, 7.66], [SHOULDER, 7.5]];

/** Half the width of the side at height y. */
export const wallW = (y: number): number => (y <= EAVES ? W : W - ((W - SHOULDER_W) * (y - EAVES)) / (SHOULDER - EAVES));
/** Half the width of the flat face at height y. */
const faceW = (y: number): number => lerpTable([[CHIN, 1.165], [3.43, 1.165], [3.82, wallW(3.82)]], y);
export const faceX = (y: number): number => lerpTable(FACE, y);
export const creaseX = (y: number): number => lerpTable(CREASE, y);

const byHeight = (...t: readonly Table[]): number[] => {
  const ys = t.flatMap((r) => r.map(([y]) => y)).sort((a, b) => a - b);
  return ys.filter((y, i) => i === 0 || y - ys[i - 1]! > 1e-6);
};
/** The heights where the shell's rows lie: the same on the face, the facets and the walls. */
const ROWS = byHeight(FACE, CREASE);
/** The corner fairing's rows, and where its front edge stands as a share of the facet's run. */
const FAIRING: Table = [[FOOT, 0.36], [0.86, 0.16], [JOINT, 0.07], [CHIN, 0.045]];
const COLS: readonly number[] = [0, 0.5, 1];

/** A point of the corner facet on the +z half of the +x end: t from the face's edge (0) to the crease (1). */
function facet(t: number, y: number): Vec3 {
  const h = Math.max(y, CHIN);
  const ax = faceX(h), az = faceW(h), bx = creaseX(h), bz = wallW(h);
  const l = Math.hypot(ax - bx, bz - az);
  const k = l < 1e-6 ? 0 : (lerpTable([[1.85, 0.03], [3.6, 0]], y) * 4 * t * (1 - t)) / l;
  return [ax + (bx - ax) * t + k * (bz - az), y, az + (bz - az) * t + k * (ax - bx)];
}

/** Puts polygons given on the +z half of the +x end, facing out along `n`, in all four corners. */
export function corners(m: MeshBuilder, mat: string, polys: ReadonlyArray<readonly Vec3[]>, n: Vec3): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front" : "rear", () => {
      for (const s of [1, -1]) {
        const tris: Vec3[] = [];
        for (const q of polys)
          for (let i = 1; i + 1 < q.length; i++)
            for (const p of [q[0]!, q[i]!, q[i + 1]!]) tris.push([e * p[0], p[1], s * p[2]]);
        m.facets(mat, tris, [e * n[0], n[1], s * n[2]]);
      }
    });
}

/** What the shell is painted with: the body, the skirt, how high the skirt's paint reaches on the walls, and the fairings' foot. */
export interface ShellPaint {
  body: string;
  skirt: string;
  /** The skirt's paint reaches this height on the walls ... */
  band: number;
  /** ... and covers the corner fairings below the joint too (else they are the body's). */
  fairing: boolean;
}

/** The body: face, corner facets, walls, slopes, cab roofs, fairings and the closed underside. */
export function shell(m: MeshBuilder, p: ShellPaint): void {
  const rows = (f: (y0: number, y1: number) => Vec3[]): Vec3[][] => ROWS.slice(1).map((y, i) => f(ROWS[i]!, y));
  m.scope("face", () => corners(m, p.body, rows((a, b) => [[faceX(a), a, 0], [faceX(a), a, faceW(a)], [faceX(b), b, faceW(b)], [faceX(b), b, 0]]), [1, 0.4, 0]));
  m.scope("corner facets", () => {
    for (let c = 1; c < COLS.length; c++)
      m.scope(`course ${c}`, () => corners(m, p.body, rows((a, b) => {
        const q = [facet(COLS[c - 1]!, a), facet(COLS[c]!, a), facet(COLS[c]!, b)];
        // the facet runs out to a point at the face's head
        return b < 3.81 ? [facet(COLS[c - 1]!, b), ...q] : q;
      }), [0.5, 0.2, 1]));
  });
  m.scope("walls", () => {
    const heights = [FOOT, 0.79, JOINT, ...ROWS.filter((y) => y <= EAVES)];
    for (const [mat, lo, hi] of [[p.skirt, FOOT, p.band], [p.body, p.band, EAVES]] as const) {
      const quads: Vec3[][] = [];
      for (let i = 1; i < heights.length; i++) {
        const a = heights[i - 1]!, b = heights[i]!;
        if (a < lo - 1e-6 || b > hi + 1e-6) continue;
        quads.push([[0, a, W], [creaseX(a), a, W], [creaseX(b), b, W], [0, b, W]]);
      }
      m.scope(mat === p.skirt ? "skirt" : "upper", () => corners(m, mat, quads, [0, 0, 1]));
    }
  });
  m.scope("slopes", () => corners(m, p.body, [[
    [CAB_X, EAVES, W], [creaseX(EAVES), EAVES, W], ...ROWS.filter((y) => y > EAVES).map((y): Vec3 => [creaseX(y), y, wallW(y)]),
    ...BROW.slice(1).map(([y, x]): Vec3 => [x, y, wallW(y)]), [CAB_X, SHOULDER, SHOULDER_W],
  ]], [0, 0.5, 1]));
  m.scope("cab roof", () => {
    m.scope("brow", () => corners(m, p.body, BROW.slice(1).map(([y, x], i): Vec3[] => {
      const [a, b] = BROW[i]!;
      return [[b, a, 0], [b, a, wallW(a)], [x, y, wallW(y)], [x, y, 0]];
    }), [0.3, 1, 0]));
    m.scope("top", () => corners(m, p.body, [[[7.5, SHOULDER, 0], [7.5, SHOULDER, SHOULDER_W], [CAB_X, CREST, CREST_W], [CAB_X, CREST, 0]]], [0.1, 1, 0]));
    m.scope("flank", () => corners(m, p.body, [[[7.5, SHOULDER, SHOULDER_W], [CAB_X, SHOULDER, SHOULDER_W], [CAB_X, CREST, CREST_W]]], [0, 0.8, 0.6]));
    m.scope("rear wall", () => corners(m, "black", [[[CAB_X, SHOULDER, 0], [CAB_X, SHOULDER, SHOULDER_W], [CAB_X, CREST, CREST_W], [CAB_X, CREST, 0]]], [-1, 0, 0]));
  });
  m.scope("fairings", () => {
    const run = (y: number): number => lerpTable(FAIRING, y);
    const at = (c: number, y: number): Vec3 => facet(run(y) + (1 - run(y)) * COLS[c]!, y);
    for (const [name, mat, from, to] of [["foot", p.fairing ? p.skirt : p.body, 0, 2], ["head", p.body, 2, 3]] as const)
      m.scope(name, () => {
        for (let c = 1; c < COLS.length; c++)
          corners(m, mat, Array.from({ length: to - from }, (_, i): Vec3[] => {
            const a = FAIRING[from + i]![0], b = FAIRING[from + i + 1]![0];
            return [at(c - 1, a), at(c, a), at(c, b), at(c - 1, b)];
          }), [0.5, 0, 1]);
        // the front edge turned in to the headstock's gap
        m.scope("return", () => corners(m, mat, Array.from({ length: to - from }, (_, i): Vec3[] => {
          const a = FAIRING[from + i]![0], b = FAIRING[from + i + 1]![0], q0 = at(0, a), q1 = at(0, b);
          return [q0, q1, [q1[0] - 0.05, b, GAP_W], [q0[0] - 0.05, a, GAP_W]];
        }), [1, -0.1, 0]));
      });
    m.scope("inside", () => corners(m, "black", FAIRING.slice(1).map(([b], i): Vec3[] => {
      const a = FAIRING[i]![0];
      return [[KNEE, a, GAP_W], [at(0, a)[0] - 0.05, a, GAP_W], [at(0, b)[0] - 0.05, b, GAP_W], [KNEE, b, GAP_W]];
    }), [0, 0, -1]));
    m.scope("underside", () => corners(m, "black", [[[KNEE, FOOT, GAP_W], [at(0, FOOT)[0] - 0.05, FOOT, GAP_W], ...COLS.map((_, c) => at(c, FOOT))]], [0, -1, 0]));
  });
  m.scope("underside", () => {
    const S = W - 0.05;
    corners(m, "underframe", [[[0, FOOT, W], [KNEE, FOOT, W], [KNEE, FOOT, S], [0, FOOT, S]]], [0, -1, 0]);
    corners(m, "underframe", [[[0, FOOT, S], [KNEE - 0.05, FOOT, S], [KNEE - 0.05, FLOOR, S], [0, FLOOR, S]]], [0, 0, -1]);
    corners(m, "underframe", [[[0, FLOOR, 0], [KNEE - 0.05, FLOOR, 0], [KNEE - 0.05, FLOOR, S], [0, FLOOR, S]]], [0, -1, 0]);
    corners(m, "underframe", [[[KNEE - 0.05, FOOT, 0], [KNEE - 0.05, FOOT, S], [KNEE - 0.05, FLOOR, S], [KNEE - 0.05, FLOOR, 0]]], [-1, 0, 0]);
    corners(m, "underframe", [[[KNEE - 0.05, FOOT, 0], [KNEE, FOOT, 0], [KNEE, FOOT, S], [KNEE - 0.05, FOOT, S]]], [0, -1, 0]);
    corners(m, "black", [[[KNEE, FOOT, 0], [KNEE, FOOT, GAP_W], [KNEE, CHIN, GAP_W], [KNEE, CHIN, 0]]], [1, 0, 0]);
    // under the face, and over the fairings' tops where they stand back from it
    corners(m, "black", [[[KNEE, CHIN, 0], [faceX(CHIN), CHIN, 0], ...COLS.map((t) => facet(t, CHIN))]], [0, -1, 0]);
  });
}

/** A bent tube through `pts`, mitred at every bend (each side runs on to the plane halving the bend), its ends closed. */
export function tube(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5): void {
  const unit = (a: Vec3, b: Vec3): Vec3 => { const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l]; };
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const d0 = unit(pts[0]!, pts[1]!), up: Vec3 = Math.abs(d0[1]) < 0.8 ? [0, 1, 0] : [0, 0, 1];
  const a = unit([0, 0, 0], [d0[1] * up[2] - d0[2] * up[1], d0[2] * up[0] - d0[0] * up[2], d0[0] * up[1] - d0[1] * up[0]]);
  const b: Vec3 = [d0[1] * a[2] - d0[2] * a[1], d0[2] * a[0] - d0[0] * a[2], d0[0] * a[1] - d0[1] * a[0]];
  let ring = Array.from({ length: n }, (_, i): Vec3 => {
    const f = ((i + 0.5) / n) * Math.PI * 2, c = r * Math.cos(f), q = r * Math.sin(f), p = pts[0]!;
    return [p[0] + c * a[0] + q * b[0], p[1] + c * a[1] + q * b[1], p[2] + c * a[2] + q * b[2]];
  });
  const end = (q: readonly Vec3[], out: Vec3): void => { const f: Vec3[] = []; for (let i = 1; i + 1 < n; i++) f.push(q[0]!, q[i]!, q[i + 1]!); m.facets(mat, f, out); };
  end(ring, [-d0[0], -d0[1], -d0[2]]);
  for (let k = 1; k < pts.length; k++) {
    const d = unit(pts[k - 1]!, pts[k]!), e = k + 1 < pts.length ? unit(pts[k]!, pts[k + 1]!) : d, p = pts[k]!;
    const h: Vec3 = [d[0] + e[0], d[1] + e[1], d[2] + e[2]];
    const next = ring.map((v): Vec3 => { const s = dot([p[0] - v[0], p[1] - v[1], p[2] - v[2]], h) / dot(d, h); return [v[0] + s * d[0], v[1] + s * d[1], v[2] + s * d[2]]; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(mat, ring[i]!, ring[j]!, next[j]!, next[i]!); }
    ring = next;
    if (k === pts.length - 1) end(ring, d);
  }
}

// --- laying things on a surface -----------------------------------------------------

/** The part of the convex outline `q` between v0 and v1. */
function slab(q: Ring, v0: number, v1: number): Ring {
  let out: Ring = q;
  for (const k of [1, -1]) {
    const src = out, lim = k > 0 ? v0 : v1;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!;
      const fa = k * (a[1] - lim), fb = k * (b[1] - lim);
      if (fa >= 0) out.push(a);
      if ((fa > 1e-9 && fb < -1e-9) || (fa < -1e-9 && fb > 1e-9)) out.push([a[0] + ((b[0] - a[0]) * fa) / (fa - fb), lim]);
    }
  }
  return out;
}

/** Paints convex outlines `d` off a surface, each cut at the surface's bends `cuts` so that it lies on every facet. */
export function lay(m: MeshBuilder, mat: string, at: Place, n: Vec3, polys: readonly Ring[], d: number, cuts: readonly number[]): void {
  const pts: Vec3[] = [];
  for (const q of polys) {
    const vs = q.map((p) => p[1]), lo = Math.min(...vs), hi = Math.max(...vs);
    const ys = [lo, ...cuts.filter((y) => y > lo + 1e-4 && y < hi - 1e-4), hi];
    for (let i = 1; i < ys.length; i++) {
      const p = slab(q, ys[i - 1]!, ys[i]!).map(([u, v]) => at(u, v, d));
      for (let j = 1; j + 1 < p.length; j++) pts.push(p[0]!, p[j]!, p[j + 1]!);
    }
  }
  m.facets(mat, pts, n);
}

/** The strip between two outlines of the same number of points. */
export const between = (a: Ring, b: Ring): Ring[] => a.map((p, i): Ring => { const j = (i + 1) % a.length; return [p, a[j]!, b[j]!, b[i]!]; });
/** A line `t` wide along the inside of a rounded rectangle. */
export const outline = (x0: number, x1: number, y0: number, y1: number, r: number, t: number, n = 3): Ring[] =>
  between(roundRect(x0, x1, y0, y1, r, n), roundRect(x0 + t, x1 - t, y0 + t, y1 - t, Math.max(r - t, 0.002), n));

/** The point d off end e's face at the reader's u, height y; the offset turns evenly from row to row. */
const onFace = (e: number): Place => (u, y, d) => {
  const h = 0.03, k = (faceX(y - h) - faceX(y + h)) / (2 * h), l = Math.hypot(1, k);
  return [e * (faceX(y) + d / l), y + (d * k) / l, -e * u];
};
const FACE_CUTS = FACE.map(([y]) => y);

export type Word = (mat: string, text: string, u: number, y: number, h: number, style: LetterStyle, d: number) => void;
export const NUMERALS: LetterStyle = { weight: 0.15, width: 0.62, gap: 0.16 };
const DB: LetterStyle = { weight: 0.2, width: 0.78, gap: 0.1 };

/** The colours of the emblem: an outer line (the red body's), the ring, the field, the letters. */
export interface Emblem { line: string; ring: string; field: string; text: string }

/** The DB emblem centred at (u, y), w by h: a thin line, a ring, the field with the two letters. */
export function emblem(m: MeshBuilder, at: Place, n: Vec3, c: Emblem, u: number, y: number, w: number, h: number, cuts: readonly number[], flip: boolean): void {
  const ring = (g: number, r: number): Ring => roundRect(u - w / 2 + g, u + w / 2 - g, y - h / 2 + g, y + h / 2 - g, r);
  const t = h * 0.05;
  m.scope("emblem", () => {
    m.scope("line", () => lay(m, c.line, at, n, [ring(0, h * 0.2)], 0.005, cuts));
    m.scope("ring", () => lay(m, c.ring, at, n, [ring(t, h * 0.16)], 0.0075, cuts));
    m.scope("field", () => lay(m, c.field, at, n, [ring(h * 0.12, h * 0.05)], 0.01, cuts));
    const k = h * 0.56, l = wordWidth("DB", k, DB), sc = (w - h * 0.34) / l;
    m.scope("letters", () => m.facets(c.text, letters("DB", 0, 0, k, flip, DB).map(([a, b]) => at(u - (flip ? -1 : 1) * (l * sc) / 2 + a * sc, y - k / 2 + b, 0.0135)), n));
  });
}

// --- what lies on the face ----------------------------------------------------------

export interface FacePaint {
  body: string;
  /** The seams on the body's paint. */
  shade: string;
  digits: string;
  number: string;
  emblem: Emblem;
  /** The light bars either side of the emblem. */
  bar?: string;
}

/** The windscreen: two flat panes in one black frame, its pillar, the two wipers parked upright at the outer edges. */
function windscreen(m: MeshBuilder, e: number): void {
  const at = onFace(e), n: Vec3 = [e, 0.5, 0];
  m.scope("windscreen", () => {
    m.scope("frame", () => lay(m, "rubber", at, n, [roundRect(-1.075, 1.075, 2.655, 3.412, 0.03, 2)], 0.006, []));
    m.scope("panes", () => lay(m, "glass", at, n, [roundRect(-1.022, -0.042, 2.695, 3.372, 0.025, 2), roundRect(0.042, 1.022, 2.695, 3.372, 0.025, 2)], 0.011, []));
    // the pillar stands a little proud; the heater's terminals low on each pane
    m.scope("pillar", () => lay(m, "rubber", at, n, [rect(-0.022, 2.66, 0.022, 3.4)], 0.016, []));
    m.scope("terminals", () => lay(m, "rubber", at, n, [-1, 1].map((s) => rect(s * 0.52 - 0.07, 2.69, s * 0.52 + 0.07, 2.75)), 0.014, []));
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right wiper" : "left wiper", () => {
      const P = (u: number, y: number, d: number): Vec3 => at(s * u, y, d);
      m.rod("wiper", P(0.87, 2.6, -0.01), P(0.87, 2.6, 0.08), 0.032, 6);
      m.rod("wiper", P(0.87, 2.6, 0.065), P(0.96, 3.06, 0.05), 0.016, 5);
      m.rod("wiper", P(0.905, 2.62, 0.05), P(0.995, 3.03, 0.045), 0.009, 4);
      m.rod("wiper", P(0.935, 2.73, 0.03), P(0.985, 3.33, 0.03), 0.015, 5);
      // the washer's nozzle under the screen
      m.rod("wiper", P(0.5, 2.6, -0.01), P(0.49, 2.63, 0.05), 0.012, 4);
      m.rod("wiper", P(0.49, 2.63, 0.05), P(0.45, 2.69, 0.03), 0.009, 4);
    });
}

/** A headlamp unit: the frame let into the face, the clear pane with two lamps behind it, the grab rail round its outer end. */
function lampUnit(m: MeshBuilder, e: number, s: number, p: FacePaint): void {
  const at = onFace(e), n: Vec3 = [e, 0.25, 0];
  const r = (a: number, b: number, v0: number, v1: number): Ring => (s > 0 ? rect(a, v0, b, v1) : rect(-b, v0, -a, v1));
  const [u0, u1] = s > 0 ? [0.583, 1.125] : [-1.125, -0.583];
  m.scope("frame", () => {
    lay(m, p.shade, at, n, outline(u0, u1, 1.513, 1.815, 0.02, 0.011, 1), 0.0035, FACE_CUTS);
    lay(m, "rubber", at, n, [r(0.604, 1.086, 1.53, 1.798)], 0.006, FACE_CUTS);
  });
  m.scope("pane", () => lay(m, "lampPane", at, n, [r(0.618, 1.064, 1.543, 1.785)], 0.01, FACE_CUTS));
  m.scope("main lamp", () => {
    lay(m, "lampRim", at, n, [ngon(12, 0.082, Math.PI / 12, s * 0.765, 1.662)], 0.013, []);
    lay(m, "lampHead", at, n, [ngon(12, 0.062, Math.PI / 12, s * 0.765, 1.662)], 0.016, []);
  });
  m.scope("dipped lamp", () => {
    lay(m, "lampRim", at, n, [ngon(10, 0.07, Math.PI / 10, s * 0.95, 1.662)], 0.013, []);
    lay(m, "lampHead", at, n, [ngon(10, 0.05, Math.PI / 10, s * 0.95, 1.662)], 0.016, []);
  });
  m.scope("grab rail", () => {
    const q: Vec3[] = [at(s * 1.09, 1.805, -0.005), at(s * 1.13, 1.805, 0.06), at(s * 1.145, 1.77, 0.075), at(s * 1.145, 1.55, 0.075), at(s * 1.13, 1.515, 0.06), at(s * 1.09, 1.515, -0.005)];
    tube(m, p.body, q, 0.014);
  });
}

/** The face of end e: windscreen, lamps, hatches, marker lamps, bars, emblem and number. */
export function face(m: MeshBuilder, e: number, p: FacePaint): void {
  const at = onFace(e), n: Vec3 = [e, 0.35, 0];
  windscreen(m, e);
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "right headlamps" : "left headlamps", () => lampUnit(m, e, s, p));
    m.scope(s > 0 ? "right hatch" : "left hatch", () => {
      const [a, b] = s > 0 ? [0.69, 1.065] : [-1.065, -0.69];
      lay(m, p.shade, at, n, outline(a, b, 2.408, 2.63, 0.012, 0.009, 1), 0.004, FACE_CUTS);
      // the step bar over the hatch's foot
      const y = 2.455, l = at(s * 0.72, y, 0.05), r = at(s * 0.99, y, 0.05);
      m.rod(p.body, l, r, 0.013, 5);
      for (const u of [0.72, 0.99]) m.rod(p.body, at(s * u, y, -0.01), at(s * u, y, 0.06), 0.012, 4);
    });
    m.scope(s > 0 ? "right marker" : "left marker", () => {
      // a little box standing off the face, the red lens on its front
      const q = (u: number, v: number, d: number): Vec3 => at(s * 0.365 + u, 2.505 + v, d);
      const box: Ring = [[-0.055, -0.07], [0.055, -0.07], [0.055, 0.07], [-0.055, 0.07]];
      const inset: Ring = box.map(([u, v]): [number, number] => [u * 0.94, v * 0.94]);
      box.forEach(([u, v], i) => {
        const [u1, v1] = box[(i + 1) % 4]!, [a, b] = inset[i]!, [a1, b1] = inset[(i + 1) % 4]!;
        const w0 = q(u, v, 0), w1 = q(u1, v1, 0), w2 = q(a1, b1, 0.085), w3 = q(a, b, 0.085);
        m.facets(p.body, [w0, w1, w2, w0, w2, w3], [0.01 * e, v + v1, -e * (u + u1)]);
      });
      const f = inset.map(([u, v]) => q(u, v, 0.085));
      m.facets("rubber", [f[0]!, f[1]!, f[2]!, f[0]!, f[2]!, f[3]!], n);
      m.scope("lens", () => lay(m, "lampRed", (u, v, d) => q(u, v, 0.085 + d), n, [rect(-0.042, -0.055, 0.042, 0.055)], 0.004, []));
    });
  }
  m.scope("top lamp", () => {
    lay(m, p.shade, at, n, outline(-0.168, 0.168, 2.37, 2.628, 0.015, 0.011, 1), 0.004, FACE_CUTS);
    lay(m, "rubber", at, n, [rect(-0.13, 2.395, 0.13, 2.612)], 0.006, FACE_CUTS);
    lay(m, "lampPane", at, n, [rect(-0.113, 2.412, 0.113, 2.597)], 0.01, FACE_CUTS);
    lay(m, "lampHead", at, n, [ngon(12, 0.068, Math.PI / 12, -0.03, 2.505)], 0.014, FACE_CUTS);
  });
  if (p.bar !== undefined) m.scope("bars", () => lay(m, p.bar!, at, n, [rect(0.267, 1.922, 1.085, 2.22), rect(-1.085, 1.922, -0.267, 2.22)], 0.005, FACE_CUTS));
  emblem(m, at, n, p.emblem, 0, 2.07, p.bar !== undefined ? 0.45 : 0.44, 0.3, FACE_CUTS, false);
  m.scope("number", () => {
    const h = 0.118, w = wordWidth(p.number, h, NUMERALS);
    m.facets(p.digits, letters(p.number, 0.01 - w / 2, 1.573, h, false, NUMERALS).map(([u, y]) => at(u, y, 0.007)), n);
  });
}

/** The fairings' step openings and plates, the seam over them. */
export function fairingFittings(m: MeshBuilder, e: number, shade: string): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right fairing" : "left fairing", () => {
      const n: Vec3 = [0.5 * e, 0, s];
      // u runs along the facet from the face's edge (0) to the crease (1), on the mesh's two flat courses;
      // the offset stands square to the whole facet, so both courses' parts meet
      const at: Place = (u, y, d) => {
        const k = u <= COLS[1]! ? 0 : 1, a = facet(COLS[k]!, y), b = facet(COLS[k + 1]!, y), f = (u - COLS[k]!) / (COLS[k + 1]! - COLS[k]!);
        const p = facet(0, y), q = facet(1, y), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz);
        return [e * (a[0] + (b[0] - a[0]) * f + (d * dz) / l), y, s * (a[2] + (b[2] - a[2]) * f - (d * dx) / l)];
      };
      const strip = (t0: number, t1: number, y0: number, y1: number, r: number, mat: string, d: number): void => {
        // cut at the facet's courses
        const q = roundRect(t0, t1, y0, y1, r, 2);
        const us = [t0, COLS[1]!, t1];
        const turn = (w: Ring): Ring => w.map(([u, v]): [number, number] => [v, u]);
        for (let i = 1; i < us.length; i++) {
          const part = turn(slab(turn(q), us[i - 1]!, us[i]!));
          lay(m, mat, at, n, [part], d, [0.86, JOINT]);
        }
        // its rear edges, closed: seen from behind along the bulging facet they stand against the sky
        const f = facet(0.4, y0), g = facet(0.6, y0), back: Vec3[] = [];
        q.forEach(([u, y], i) => {
          const [u1, v1] = q[(i + 1) % q.length]!;
          if (v1 - y < 1e-4) return;
          const k = [at(u, y, 0), at(u1, v1, 0), at(u1, v1, d), at(u, y, d)] as const;
          back.push(k[0], k[1], k[2], k[0], k[2], k[3]);
        });
        m.facets(mat, back, [e * (g[0] - f[0]), 0, s * (g[2] - f[2])]);
      };
      m.scope("step", () => {
        strip(0.175, 0.69, 0.878, 1.068, 0.06, shade, 0.003);
        strip(0.19, 0.675, 0.892, 1.054, 0.05, "hole", 0.0055);
        strip(0.215, 0.65, 0.915, 0.937, 0.005, "steel", 0.008);
      });
      m.scope("plate", () => strip(0.3, 0.72, 1.16, 1.265, 0.005, "label", 0.004));
      m.scope("warning", () => {
        const p: Vec3[] = [at(0.38, 0.69, 0.006), at(0.3, 0.69, 0.006), at(0.34, 0.76, 0.006)];
        m.facets("warning", p, n);
      });
      m.scope("seam", () => strip(0.06, 0.985, CHIN - 0.013, CHIN - 0.001, 0.001, "groove", 0.003));
    });
}

// --- under the face ------------------------------------------------------------------

const BUFFER_Y = 1.045;

/** The headstock of end e: the beam, the buffers under their treads, the coupling, the hoses, the plough, the steps. */
export function headstock(m: MeshBuilder, e: number): void {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("beam", () => {
    block(m, "beam", ...x(8.46, 8.96), 0.8, 1.27, -1.03, 1.03);
    block(m, "beamLight", ...x(8.95, 9.02), 0.86, 1.22, -0.36, 0.36);
    for (const z of [-0.3, 0.3]) block(m, "beam", ...x(9.01, 9.05), 0.88, 1.2, z - 0.03, z + 0.03);
    block(m, "beam", ...x(8.5, 8.9), 0.55, 0.805, -0.5, 0.5);
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      m.scope("buffer", () => {
        const round = (mat: string, r: number, a: number, b: number, k: number) => {
          const q = ngon(k, r, 0, s * 0.9, BUFFER_Y);
          m.sweep(mat, "x", q, x(a, b)[0], q, x(a, b)[1]);
        };
        block(m, "beam", ...x(8.95, 8.99), BUFFER_Y - 0.2, BUFFER_Y + 0.2, ...z(0.69, 1.03));
        round("casing", 0.155, 8.98, 9.25, 12);
        round("casing", 0.17, 9.06, 9.1, 12);
        round("plunger", 0.12, 9.25, 9.47, 12);
        const rim = HALF - 0.004, head = roundRect(s > 0 ? 0.6 : -1.2, s > 0 ? 1.2 : -0.6, BUFFER_Y - 0.175, BUFFER_Y + 0.175, 0.045, 2);
        m.scope("head", () => m.sweep("bufferHead", "x", head, x(9.47, rim)[0], head, x(9.47, rim)[1]));
        // the grease in the middle of the plate
        m.scope("rub", () => lay(m, "rub", (u, y, d) => [e * d, y, u], [e, 0, 0], [roundRect(s * 0.9 - 0.13, s * 0.9 + 0.13, BUFFER_Y - 0.1, BUFFER_Y + 0.1, 0.05, 2)], HALF, []));
      });
      m.scope("tread", () => {
        block(m, "treadPlate", ...x(8.9, 9.34), 1.225, 1.25, ...z(0.66, 1.15));
        for (const a of [8.95, 9.07, 9.19]) block(m, "beamLight", ...x(a, a + 0.05), 1.249, 1.258, ...z(0.7, 1.11));
        for (const w of [0.72, 1.05]) block(m, "beam", ...x(8.95, 9.28), 1.18, 1.226, ...z(w, w + 0.03));
      });
      m.scope("hoses", () => {
        for (const [w, r, lo] of [[0.34, 9.36, 0.42], [0.47, 9.42, 0.34], [0.6, 9.34, 0.38]] as const) {
          const p: Vec3[] = [[9.0, 0.95, w], [r - 0.14, 0.98, w], [r - 0.01, 0.86, w + 0.01], [r, lo + 0.16, w + 0.02], [r - 0.1, lo + 0.02, w], [r - 0.22, lo, w - 0.04], [8.95, lo + 0.22, w - 0.08]];
          tube(m, "hose", p.map(([a, y, b]): Vec3 => [e * a, y, s * b]), 0.024);
          block(m, "casing", ...x(9.06, 9.12), 0.97, 1.05, ...z(w - 0.014, w + 0.014));
        }
      });
      m.scope("jumper", () => {
        block(m, "casing", ...x(8.93, 9.1), 0.72, 0.86, ...z(0.74, 0.9));
        tube(m, "hose", [[e * 9.06, 0.75, s * 0.82], [e * 9.14, 0.5, s * 0.84], [e * 8.9, 0.45, s * 0.86]], 0.026);
      });
      m.scope("step", () => {
        // the bracket under the fairing with its tread (101 104)
        for (const a of [8.5, 8.8]) block(m, "beamLight", ...x(a, a + 0.035), 0.44, FOOT + 0.14, ...z(1.0, 1.05));
        block(m, "treadPlate", ...x(8.48, 8.86), 0.42, 0.45, ...z(0.98, 1.24));
        block(m, "steel", ...x(8.84, 8.865), 0.405, 0.46, ...z(0.98, 1.24));
        block(m, "beamLight", ...x(8.48, 8.52), 0.445, FOOT - 0.002, ...z(1.16, 1.2));
      });
      m.scope("plough", () => {
        // a flat blade each side of the coupling, swept back to the outside
        const P: ReadonlyArray<readonly [number, number]> = [[9.06, 0.14], [9.03, 0.62], [8.74, 1.24]];
        for (const d of [0, 1]) {
          const tris: Vec3[] = [];
          for (let i = 1; i < P.length; i++) {
            const [x0, z0] = P[i - 1]!, [x1, z1] = P[i]!, o = -0.03 * d;
            const a: Vec3 = [e * (x0 + o), 0.17, s * z0], b: Vec3 = [e * (x1 + o), 0.17, s * z1], c: Vec3 = [e * (x1 + o - 0.06), 0.47, s * z1], f: Vec3 = [e * (x0 + o - 0.06), 0.47, s * z0];
            tris.push(a, b, c, a, c, f);
          }
          m.facets(d === 0 ? "plough" : "underframe", tris, d === 0 ? [e, 0, 0.3 * s] : [-e, 0, -0.3 * s]);
        }
        for (const k of [0, 1]) {
          const y = k === 0 ? 0.17 : 0.47, tris: Vec3[] = [];
          for (let i = 1; i < P.length; i++) {
            const o = -0.06 * k, a = P[i - 1]!, b = P[i]!;
            const q: Vec3[] = [[e * (a[0] + o), y, s * a[1]], [e * (b[0] + o), y, s * b[1]], [e * (b[0] + o - 0.03), y, s * b[1]], [e * (a[0] + o - 0.03), y, s * a[1]]];
            tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
          }
          m.facets("plough", tris, [0, k === 0 ? -1 : 1, 0]);
        }
        for (const k of [0, 2]) {
          const [a, w] = P[k]!;
          m.facets("plough", [[e * a, 0.17, s * w], [e * (a - 0.06), 0.47, s * w], [e * (a - 0.09), 0.47, s * w], [e * a, 0.17, s * w], [e * (a - 0.09), 0.47, s * w], [e * (a - 0.03), 0.17, s * w]], [0, 0, k === 0 ? -s : s]);
        }
        for (const w of [0.3, 0.66]) block(m, "beam", ...x(8.84, 8.95), 0.36, 0.82, ...z(w, w + 0.06));
      });
    });
  m.scope("coupling", () => {
    block(m, "drawgear", ...x(9.02, 9.3), 0.98, 1.1, -0.07, 0.07);
    block(m, "drawgear", ...x(9.29, 9.4), 0.94, 1.03, -0.05, 0.05);
    block(m, "drawgear", ...x(9.38, 9.44), 0.96, 1.16, -0.05, 0.05);
    for (const w of [-0.1, 0.1]) m.rod("drawgear", [e * 9.26, 1.04, w], [e * 9.31, 0.64, w * 0.9], 0.024, 6);
    m.rod("drawgear", [e * 9.31, 0.66, -0.16], [e * 9.31, 0.66, 0.16], 0.036, 6);
    m.rod("drawgear", [e * 9.31, 0.66, 0], [e * 9.29, 0.36, 0], 0.03, 6);
    block(m, "drawgear", ...x(9.25, 9.33), 0.32, 0.4, -0.08, 0.08);
  });
}
