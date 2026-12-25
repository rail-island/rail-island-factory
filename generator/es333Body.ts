// The body of the rebuilt Renfe 333 (es333.ts): its skin, paint, windows, doors, ribs, grilles and lettering. Measured
// through eight cameras solved together (333 301, 333, 352, 353, 359 and 407 three times; about 2 px) from the 22.33 m over
// the buffers, the buffer height and the two alike cabs (assets/renfe-333/SOURCES.md):
// - the body is 2.92 m wide, not the published 3.16 m, which is over the mirrors: with 3.16 m the plough would stand under
//   the rail. The side is upright to 3.5 m, then one flat facet at 50 degrees up to a roof only 1.72 m wide at 4.22 m;
// - the face: a nearly upright lower half to the crease at 2.42 m (leaning out 0.08 m), then one flat plane leaning back
//   26 degrees to the roof, the same facets cutting its upper corners. The cab narrows by 0.07 m a side over its first
//   0.68 m, folded along a line that leans like the face;
// - the windscreen is a rectangle 2.06 x 0.95 m along the slope in a black frame; the twin headlight box over it between two
//   round grilles; the hooped handrails at 2.32 m, the lamps in pairs at 1.645 m;
// - the cab side: a narrow framed window (8.95 - 9.64 m, 2.18 - 3.39 m) with a sliding lower pane, then a separate door
//   (8.05 - 8.66 m) between two dark handrail recesses, the cab joint at 7.78 m;
// - the hood: twelve louvre-like ribs (1.50 - 3.17 m), broken by a blank panel at the rear (-3.45 to -4.70 m) on both sides;
//   on the facet, from the front: a filter, the big louvre, two smooth lids, two radiator filters.
//
// `cabHalf` draws the cab at +X (es333.ts turns it for the other end), `hood` the rest. Metres, +X forward, +Y up, +Z right.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { lowerQuads, lowerWidth } from "./es252.ts";
import { block } from "./vehicleParts.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

type Pt = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];

/** The sill (and the face's foot), the crease of the face, the foot of the roof facet, the roof. */
export const SILL = 1.33, CREASE = 2.42, EAVE = 3.5, ROOF = 4.22;
/** Half the body's width; half the flat roof's. */
export const HW = 1.46, ROOF_HW = 0.86;
/** The face's plane x by height; half the body's width by height. */
const TIP: Table = [[SILL, 10.72], [CREASE, 10.8], [ROOF, 9.91]];
const HALF_W: Table = [[SILL, HW], [EAVE, HW], [3.58, 1.405], [ROOF, ROOF_HW]];
const ROWS: readonly number[] = [SILL, CREASE, EAVE, 3.58, ROOF];
/** The cab's taper: how far behind the face it starts and how much it takes a metre; the face's rounded corner [in from the side, back]. */
const FOLD = 0.68, TAPER = 0.115;
const CORNER: ReadonlyArray<Pt> = [[0.075, 0], [0.022, 0.022], [0, 0.075]];
/** The joint between cab and hood. */
export const JOINT = 7.78;

export const tip = (y: number): number => lerpTable(TIP, y);
/** Half the width at height y, `back` metres behind the face. */
export const halfAt = (y: number, back: number): number => lerpTable(HALF_W, y) - TAPER * Math.max(0, FOLD - back);

/** The paint of one engine: which material goes where, and what is written on it. */
export interface Paint333 {
  kind: "mercancias" | "talgo" | "operadora";
  number: string;
}

const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { out.push(a, b, c, a, c, d); };

// --- places on the skin --------------------------------------------------------------------------

const LOW = Math.hypot(0.08, CREASE - SILL), HIGH = Math.hypot(0.89, ROOF - CREASE);
const LOW_N: Pt = [(CREASE - SILL) / LOW, -0.08 / LOW], HIGH_N: Pt = [(ROOF - CREASE) / HIGH, 0.89 / HIGH];
/** On the face of the +X cab: u to the reader's right (toward -z), y the height, d off its plane. */
export const face: Place = (u, y, d) => {
  const n = y <= CREASE ? LOW_N : HIGH_N;
  return [tip(y) + n[0] * d, y + n[1] * d, -u];
};
/** On the upright side s of the +X cab or of the hood, d off it. */
const wall = (s: number): Place => (x, y, d) => [x, y, s * (halfAt(y, tip(y) - x) + d)];
const CANT = Math.hypot(ROOF - 3.58, 1.405 - ROOF_HW);
const CANT_N: Pt = [(1.405 - ROOF_HW) / CANT, (ROOF - 3.58) / CANT];
/** On the roof facet of side s. */
const cant = (s: number): Place => (x, y, d) => [x, y + CANT_N[0] * d, s * (halfAt(y, tip(y) - x) + CANT_N[1] * d)];

const flipFor = (s: number, q: Ring): Ring => (s > 0 ? q : [...q].reverse());
/** The convex ring between two like outlines, as quads. */
function ring(m: MeshBuilder, mat: string, at: Place, n: Vec3, o: Ring, i: Ring, d: number): void {
  const pts: Vec3[] = [];
  for (let k = 0; k < o.length; k++) {
    const j = (k + 1) % o.length;
    quad(pts, at(o[k]![0], o[k]![1], d), at(o[j]![0], o[j]![1], d), at(i[j]![0], i[j]![1], d), at(i[k]![0], i[k]![1], d));
  }
  m.facets(mat, pts, n);
}
const FRONT: Vec3 = [1, 0, 0], FRONT_UP: Vec3 = [HIGH_N[0], HIGH_N[1], 0];
const sideN = (s: number): Vec3 => [0, 0, s];
const cantN = (s: number): Vec3 => [0, CANT_N[0], s * CANT_N[1]];
const both = (m: MeshBuilder, draw: (s: number) => void): void => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => draw(s)); };

// --- the Trenhotel's bronze wave -----------------------------------------------------------------

/** The bronze field of 333 407 from its rear to its front, (x, y): its upper and its lower edge. It leaves the face at the
 *  crease, climbs behind the door to the top of the ribs, takes in the plain band amidships and falls again to the other
 *  cab; under it the cream hills rise to 2.76 m. */
const WAVE_TOP: Table = [[-10.8, 2.42], [-9.74, 2.67], [-8.66, 2.95], [-7.78, 3.1], [-6.6, 3.27], [-4.6, 3.41], [-2.76, 3.42], [-2.45, 3.5], [3.22, 3.5], [3.28, 3.4], [4.6, 3.39], [5.7, 3.33], [6.9, 3.22], [7.78, 3.1], [8.66, 2.95], [9.74, 2.67], [10.8, 2.42]];
const WAVE_FOOT: Table = [[-10.8, 1.0], [-9.47, SILL], [-9.2, 1.52], [-8.85, 1.73], [-8.5, 1.91], [-8.03, 2.07], [-7.34, 2.21], [-6.4, 2.41], [-5.35, 2.61], [-4.4, 2.74], [-4.05, 2.68], [-3.5, 2.55], [-3, 2.42], [-2.45, 2.26], [3.1, 2.28], [3.6, 2.47], [4.09, 2.6], [4.55, 2.75], [5.45, 2.67], [6.2, 2.55], [6.83, 2.42], [7.45, 2.25], [8.03, 2.07], [8.5, 1.91], [8.85, 1.73], [9.2, 1.52], [9.47, SILL], [10.8, 1.0]];

/** Where along x0..x1 the bronze stands at height y. */
export function bronzeAt(y: number, x0: number, x1: number): Pt[] {
  const cuts: number[] = [x0, x1];
  for (const t of [WAVE_TOP, WAVE_FOOT])
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1]!, b = t[i]!;
      if ((a[1] - y) * (b[1] - y) < 0) {
        const x = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
        if (x > x0 && x < x1) cuts.push(x);
      }
    }
  cuts.sort((a, b) => a - b);
  const out: Pt[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const mid = (cuts[i - 1]! + cuts[i]!) / 2;
    if (cuts[i]! - cuts[i - 1]! < 1e-6 || y > lerpTable(WAVE_TOP, mid) || y < lerpTable(WAVE_FOOT, mid)) continue;
    const last = out.length > 0 ? out[out.length - 1]! : null;
    if (last && Math.abs(last[1] - cuts[i - 1]!) < 1e-6) out[out.length - 1] = [last[0], cuts[i]!];
    else out.push([cuts[i - 1]!, cuts[i]!]);
  }
  return out;
}

/** One strip of a side, between heights y0 and y1 and x0 and x1 (each at the foot and at the top), in its paint. */
function strip(m: MeshBuilder, p: Paint333, s: number, at: Place, y0: number, y1: number, lo: Span, hi: Span, d0: number, d1: number): void {
  const n: Vec3 = [0, (d0 - d1) / (y1 - y0), s];
  const lay = (mat: string, a: Span, b: Span): void => {
    if (a[1] - a[0] < 1e-6 && b[1] - b[0] < 1e-6) return;
    const pts: Vec3[] = [];
    quad(pts, at(a[0], y0, d0), at(a[1], y0, d0), at(b[1], y1, d1), at(b[0], y1, d1));
    m.facets(mat, pts, n);
  };
  const base = sideMat(p, (y0 + y1) / 2);
  if (p.kind !== "talgo") { lay(base, lo, hi); return; }
  let a = bronzeAt(y0 + 1e-5, lo[0], lo[1]), b = bronzeAt(y1 - 1e-5, hi[0], hi[1]);
  if (a.length !== b.length) { a = bronzeAt((y0 + y1) / 2, Math.max(lo[0], hi[0]), Math.min(lo[1], hi[1])); b = a; }
  let from: Pt = [lo[0], hi[0]];
  for (let i = 0; i < a.length; i++) {
    lay(base, [from[0], a[i]![0]], [from[1], b[i]![0]]);
    lay("bronze", a[i]!, b[i]!);
    from = [a[i]![1], b[i]![1]];
  }
  lay(base, [from[0], lo[1]], [from[1], hi[1]]);
}

/** The top of the graphite on the hood and at the foot of the cab, as Renfe Operadora paints it. */
const GRAPHITE_TOP = 3.19, FOOT_TOP = 1.54;
/** The hood's (and the Trenhotel cab's) colour at height y. */
function sideMat(p: Paint333, y: number): string {
  return p.kind === "operadora" ? (y < GRAPHITE_TOP ? "graphite" : "silver") : "body";
}
const cabMat = (p: Paint333): string => (p.kind === "mercancias" ? "cab" : "body");
const faceMat = (p: Paint333, y: number): string => (p.kind === "talgo" ? (y < CREASE ? "bronze" : "faceGrey") : cabMat(p));
/** The seams' shade on the cab's paint. */
const seamOf = (p: Paint333): string => (p.kind === "mercancias" ? "cabSeam" : "seam");

// --- the cab -------------------------------------------------------------------------------------

/** The face's half width at height y (its rounded corner starts CORNER[0][0] further in). */
const faceHalf = (y: number): number => halfAt(y, 0.075);

function cabSkin(m: MeshBuilder, p: Paint333): void {
  m.scope("face", () => {
    for (let r = 1; r < ROWS.length; r++) {
      const [y0, y1] = [ROWS[r - 1]!, ROWS[r]!], mat = faceMat(p, (y0 + y1) / 2);
      const [a, b] = [faceHalf(y0) - CORNER[0]![0], faceHalf(y1) - CORNER[0]![0]], pts: Vec3[] = [];
      quad(pts, [tip(y0), y0, a], [tip(y0), y0, -a], [tip(y1), y1, -b], [tip(y1), y1, b]);
      m.facets(mat, pts, r === 1 ? [LOW_N[0], LOW_N[1], 0] : FRONT_UP);
      for (const s of [-1, 1])
        for (let k = 1; k < CORNER.length; k++) {
          const at = (y: number, c: Pt): Vec3 => [tip(y) - c[1], y, s * (faceHalf(y) - c[0])];
          const q: Vec3[] = [], turn = k === 1 ? 0.4 : 0.9;
          quad(q, at(y0, CORNER[k - 1]!), at(y0, CORNER[k]!), at(y1, CORNER[k]!), at(y1, CORNER[k - 1]!));
          m.facets(mat, q, [1 - turn * 0.6, r > 2 ? 0.3 : 0, s * turn]);
        }
    }
  });
  m.scope("sides", () => both(m, (s) => {
    const at = wall(s);
    // the taper ahead of the fold and the straight side behind it, up to the facet's foot
    const heights = p.kind === "operadora" ? [SILL, FOOT_TOP, CREASE, EAVE] : p.kind === "talgo" ? [SILL, 1.42, 1.52, 1.62, 1.73, 1.82, 1.91, 1.99, 2.07, 2.15, CREASE, 2.545, 2.67, 2.81, 2.95, 3.1, EAVE] : [SILL, CREASE, EAVE];
    for (let r = 1; r < heights.length; r++) {
      const [y0, y1] = [heights[r - 1]!, heights[r]!];
      const cut: ReadonlyArray<readonly [Span, Span]> = [[[tip(y0) - FOLD, tip(y0) - 0.075], [tip(y1) - FOLD, tip(y1) - 0.075]], [[JOINT, tip(y0) - FOLD], [JOINT, tip(y1) - FOLD]]];
      for (const [lo, hi] of cut) {
        if (p.kind === "talgo") strip(m, p, s, at, y0, y1, lo, hi, 0, 0);
        else {
          const pts: Vec3[] = [];
          quad(pts, at(lo[0], y0, 0), at(lo[1], y0, 0), at(hi[1], y1, 0), at(hi[0], y1, 0));
          m.facets(p.kind === "operadora" && y1 <= FOOT_TOP + 1e-9 ? "graphite" : cabMat(p), pts, sideN(s));
        }
      }
    }
    // the facet over them
    for (const [y0, y1] of [[EAVE, 3.58], [3.58, ROOF]] as Pt[]) {
      const pts: Vec3[] = [], x = (y: number, b: number): Vec3 => at(tip(y) - b, y, 0), j = (y: number): Vec3 => at(JOINT, y, 0);
      quad(pts, x(y0, FOLD), x(y0, 0.075), x(y1, 0.075), x(y1, FOLD));
      quad(pts, j(y0), x(y0, FOLD), x(y1, FOLD), j(y1));
      m.facets(cabMat(p), pts, y0 === EAVE ? [0, 0.5, s] : cantN(s));
    }
  }));
  m.scope("roof", () => {
    const h = faceHalf(ROOF), x = tip(ROOF);
    const half: Vec3[] = [[JOINT, ROOF, ROOF_HW], [x - FOLD, ROOF, ROOF_HW], ...[...CORNER].reverse().map((c): Vec3 => [x - c[1], ROOF, h - c[0]])];
    const all = [...half, ...[...half].reverse().map((q): Vec3 => [q[0], q[1], -q[2]])];
    m.facets(cabMat(p), all.flatMap((q, i) => (i > 0 && i + 1 < all.length ? [all[0]!, q, all[i + 1]!] : [])), [0, 1, 0]);
  });
  m.scope("floor", () => {
    const h = faceHalf(SILL), x = tip(SILL);
    const half: Vec3[] = [[JOINT, SILL, HW], [x - FOLD, SILL, HW], ...[...CORNER].reverse().map((c): Vec3 => [x - c[1], SILL, h - c[0]])];
    const all = [...half, ...[...half].reverse().map((q): Vec3 => [q[0], q[1], -q[2]])];
    m.facets("underframe", all.flatMap((q, i) => (i > 0 && i + 1 < all.length ? [all[0]!, q, all[i + 1]!] : [])), [0, -1, 0]);
  });
}

/** The windscreen's black frame, on the face. */
export const SCREEN = { u: 1.03, y: [2.82, 3.675] as Span };
/** The lamps: their height, the headlight's and the tail lamp's place across. */
export const LAMPS = { y: 1.645, head: 1.185, tail: 0.965 } as const;

const disc = (r: number, u: number, y: number, n = 14): Ring => ngon(n, r, Math.PI / n, u, y).reverse();
/** A disc on the leaning upper face is round along its slope. */
const SLOPE = HIGH_N[0];
const onSlope = (q: Ring, y: number): Ring => q.map(([u, v]): Pt => [u, y + (v - y) * SLOPE]);

function windscreen(m: MeshBuilder, p: Paint333): void {
  const { u, y } = SCREEN;
  m.scope("windscreen", () => {
    ring(m, "mask", face, FRONT_UP, rect(-u, y[0], u, y[1]), rect(-u + 0.055, y[0] + 0.05, u - 0.055, y[1] - 0.05), 0.012);
    // the pane runs in behind the frame
    surfaceDecal(m, "glass", face, FRONT_UP, [rect(-u + 0.03, y[0] + 0.025, u - 0.03, y[1] - 0.025)], 0.004);
  });
  m.scope("wiper", () => {
    const pivot: Pt = [-0.06, 2.72], end: Pt = p.kind === "talgo" ? [0.17, 3.6] : [0.86, 3.24];
    const mid: Pt = [pivot[0] + (end[0] - pivot[0]) * 0.45, pivot[1] + (end[1] - pivot[1]) * 0.45];
    m.rod("rubber", face(pivot[0], pivot[1], 0), face(pivot[0], pivot[1], 0.06), 0.032, 6);
    m.rod("rubber", face(pivot[0], pivot[1], 0.045), face(end[0], end[1], 0.03), 0.014, 5);
    m.rod("rubber", face(mid[0] + 0.03, mid[1], 0.026), face(end[0] + 0.03, end[1], 0.026), 0.018, 5);
  });
  m.scope("wiper cover", () => ring(m, seamOf(p), face, FRONT_UP, rect(-0.24, 2.6, 0.25, 2.79), rect(-0.232, 2.608, 0.242, 2.782), 0.004));
}

function headlight(m: MeshBuilder, p: Paint333): void {
  m.scope("headlight box", () => {
    const box = p.kind === "talgo" ? "faceGrey" : cabMat(p);
    surfacePanel(m, box, face, FRONT_UP, roundRect(-0.28, 0.28, 3.88, 4.19, 0.03, 1), 0, 0.045);
    surfaceDecal(m, "mask", face, FRONT_UP, [roundRect(-0.24, 0.24, 3.912, 4.158, 0.04, 2)], 0.049);
    for (const u of [-0.1, 0.1]) {
      surfaceDecal(m, "rim", face, FRONT_UP, [onSlope(disc(0.09, u, 4.035), 4.035)], 0.053);
      surfaceDecal(m, "lampHead", face, FRONT_UP, [onSlope(disc(0.074, u, 4.035), 4.035)], 0.057);
    }
  });
  m.scope("grilles beside it", () => {
    const r = p.kind === "operadora" ? 0.187 : 0.135;
    for (const u of [-0.655, 0.655]) {
      const o = onSlope(p.kind === "operadora" ? disc(r, u, 4.03, 16) : roundRect(u - r, u + r, 4.03 - r, 4.03 + r, 0.1, 2), 4.03);
      const i = o.map(([a, b]): Pt => [u + (a - u) * 0.88, 4.03 + (b - 4.03) * 0.88]);
      ring(m, "grilleRim", face, FRONT_UP, o, i, 0.008);
      surfaceDecal(m, "grilleFace", face, FRONT_UP, [i], 0.004);
      // the mesh
      surfaceDecal(m, "grilleRim", face, FRONT_UP, [-0.6, -0.2, 0.2, 0.6].map((k) => { const h = r * 0.88 * Math.sqrt(1 - k * k * 0.9); return rect(u - h * 0.92, 4.03 + k * r * SLOPE * 0.8 - 0.006, u + h * 0.92, 4.03 + k * r * SLOPE * 0.8 + 0.006); }), 0.006);
    }
    for (const u of [-0.98, 0.98]) surfaceDecal(m, "mask", face, FRONT_UP, [rect(u - 0.035, 3.85, u + 0.035, 3.872)], 0.004);
  });
}

function lamps(m: MeshBuilder, p: Paint333): void {
  const box = p.kind === "talgo" ? "sockets" : cabMat(p);
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "right" : "left", () => {
        const a = s > 0 ? 0.855 : -1.305, b = s > 0 ? 1.305 : -0.855;
        surfacePanel(m, box, face, FRONT, rect(a, 1.54, b, 1.75), 0, 0.045);
        for (const [u, mat] of [[LAMPS.head, "lampHead"], [LAMPS.tail, "lampRed"]] as Array<[number, string]>) {
          surfaceDecal(m, "lampRing", face, FRONT, [disc(0.095, s * u, LAMPS.y)], 0.05);
          surfaceDecal(m, mat, face, FRONT, [disc(0.076, s * u, LAMPS.y, 12)], 0.055);
        }
        // the side marker outboard of the box
        const r = s > 0 ? rect(1.305, 1.67, 1.385, 1.745) : rect(-1.385, 1.67, -1.305, 1.745);
        surfacePanel(m, "reflector", face, FRONT, r, -0.03, 0.03);
      });
  });
}

function faceFittings(m: MeshBuilder): void {
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const line: Pt[] = [[0.52, 2.32], [1.21, 2.32], [1.245, 2.285], [1.245, 1.84]];
      for (let i = 1; i < line.length; i++) m.rod("rail", face(s * line[i - 1]![0], line[i - 1]![1], 0.07), face(s * line[i]![0], line[i]![1], 0.07), 0.02, 6, i === 1 || i === 3);
      for (const [u, y] of [line[0]!, line[3]!, [1.12, 2.32] as Pt]) m.rod("rail", face(s * u, y, 0), face(s * u, y, 0.07), 0.016, 5, false);
    }
  });
  m.scope("sockets", () => {
    // from the reader's left: a round plug, a small box, the round plug with its hinge, a square lid
    surfacePanel(m, "sockets", face, FRONT, disc(0.08, -0.47, 2.2, 10), 0, 0.09);
    surfacePanel(m, "sockets", face, FRONT, rect(-0.31, 2.14, -0.23, 2.26), 0, 0.05);
    surfacePanel(m, "sockets", face, FRONT, disc(0.09, 0.09, 2.2, 10), 0, 0.1);
    surfacePanel(m, "socketsDark", face, FRONT, rect(0.14, 2.11, 0.21, 2.29), 0, 0.05);
    surfacePanel(m, "socketsDark", face, FRONT, rect(0.27, 2.1, 0.46, 2.29), 0, 0.035);
    surfacePanel(m, "sockets", face, FRONT, disc(0.08, 0.365, 2.195, 10), 0.035, 0.07);
  });
  m.scope("cable", () => {
    const pts = ([[-0.47, 2.18, 0.08], [-0.5, 2.0, 0.1], [-0.5, 1.8, 0.09], [-0.42, 1.62, 0.08], [-0.28, 1.53, 0.07], [-0.1, 1.51, 0.07], [0.03, 1.57, 0.08], [0.1, 1.74, 0.09], [0.12, 1.95, 0.1], [0.09, 2.18, 0.09]] as Vec3[]).map(([u, y, d]): Vec3 => face(u, y, d));
    for (let i = 1; i < pts.length; i++) m.rod("rubber", pts[i - 1]!, pts[i]!, 0.025, 5);
  });
  m.scope("cable box", () => surfacePanel(m, "mask", face, FRONT, [[-0.17, 1.345], [0.17, 1.345], [0.21, 1.46], [-0.21, 1.46]], 0, 0.11));
}

/** Loose lettering triangles laid on a place. */
function ink(m: MeshBuilder, mat: string, at: Place, n: Vec3, tris: ReadonlyArray<readonly [number, number]>, d: number): void {
  m.facets(mat, tris.map(([u, v]) => at(u, v, d)), n);
}
/** The "renfe" word with its small letters h high, its foot at v, from the reader's u. */
const renfe = (u: number, v: number, h: number, w = 0.28): Pt[] => renfeLetters(w, 0.78).map(([a, b]): Pt => [u + (a + b * 0.12) * h, v + b * h]);
/** "Mercancias" leaning as Renfe writes it, its small letters h high, starting at u, `k` times as wide as the plain letters. */
const mercancias = (u: number, v: number, h: number, k: number): Pt[] => rings(lowerQuads("Mercancias", 0, 0, h, 0.15, false)).map(([a, b]): Pt => [u + a * k + b * 0.2, v + b]);
const rings = (qs: readonly Ring[]): Pt[] => qs.flatMap((q) => q.flatMap((c, i) => (i > 0 && i + 1 < q.length ? [q[0]!, c, q[i + 1]!] : [])));

function faceMarks(m: MeshBuilder, p: Paint333): void {
  m.scope("number", () => {
    const h = p.kind === "talgo" ? 0.115 : 0.165, st = { weight: 0.15, width: 0.8, gap: 0.17 };
    const w = wordWidth(p.number, h, st), v = p.kind === "talgo" ? 1.392 : 1.352;
    const u = (p.kind === "talgo" ? 1.21 : 1.29) - w;
    if (p.kind === "talgo") surfaceDecal(m, "plateBlue", face, FRONT, [rect(u - 0.02, v - 0.022, u + w + 0.02, v + h + 0.022)], 0.005);
    ink(m, p.kind === "talgo" ? "white" : "ink", face, FRONT, letters(p.number, u, v, h, false, st), 0.009);
  });
  if (p.kind === "mercancias") {
    // the Mercancias mark: a pale blue disc cut by a yellow bar and swoosh
    m.scope("roundel", () => {
      const [u, y, r] = [0.03, 1.87, 0.23];
      const half = (a0: number, a1: number, dy: number): Ring => Array.from({ length: 8 }, (_, i): Pt => { const a = a0 + ((a1 - a0) * i) / 7; return [u + r * Math.cos(a), y + dy + r * Math.sin(a)]; });
      surfaceDecal(m, "logoCyan", face, FRONT, [half(Math.PI * 1.02, Math.PI * 1.98, -0.01), half(0.06, Math.PI * 0.62, 0.03)], 0.004);
      surfaceDecal(m, "logoBlue", face, FRONT, [[[u - 0.04, y + 0.03], [u + r * 0.96, y + 0.03], [u + r * 0.9, y + 0.075], [u - 0.02, y + 0.075]], [[u - r * 0.8, y + 0.13], [u - r * 0.5, y + 0.2], [u - r * 0.42, y + 0.17], [u - r * 0.62, y + 0.115]]], 0.006);
    });
  } else if (p.kind === "operadora") {
    m.scope("renfe", () => ink(m, "purple", face, FRONT, renfe(-0.74, 1.82, 0.147), 0.005));
    m.scope("mercancias", () => ink(m, "fadedInk", face, FRONT, mercancias(-0.16, 1.572, 0.1, 1.05), 0.005));
  } else trenDeLaFresa(m, face, FRONT, "script", -0.02, 1.66, 1);
}

/** The faded scroll of the "Tren de la Fresa Madrid-Aranjuez", which 333 407 kept from hauling that heritage train. */
function trenDeLaFresa(m: MeshBuilder, at: Place, n: Vec3, mat: string, u: number, v: number, k: number): void {
  m.scope("tren de la fresa", () => {
    const st = { weight: 0.2, width: 0.62, gap: 0.1 };
    const word = (t: string, a: number, b: number, h: number): void => ink(m, mat, at, n, letters(t, u + a * k, v + b * k, h * k, false, st), 0.005);
    word("T", -0.62, 0.02, 0.36);
    word("REN", -0.38, 0.15, 0.14);
    word("DE LA", -0.085, 0.21, 0.055);
    word("F", 0.09, 0.2, 0.3);
    word("RESA", 0.29, 0.25, 0.14);
    word("MADRID-ARANJUEZ", -0.24, 0.05, 0.045);
    // the serifs of the two tall letters
    surfaceDecal(m, mat, at, n, [[-0.6, 0.02], [0.05, 0.2]].map(([a, b]) => rect(u + a! * k, v + b! * k, u + (a! + 0.15) * k, v + (b! + 0.03) * k)), 0.0065);
    const line = (a: Pt, b: Pt, t: number): Ring => [[u + a[0] * k, v + a[1] * k], [u + b[0] * k, v + b[1] * k], [u + b[0] * k, v + (b[1] + t) * k], [u + a[0] * k, v + (a[1] + t) * k]];
    surfaceDecal(m, mat, at, n, [line([-0.36, 0.33], [0.05, 0.43], 0.008), line([0.32, 0.44], [0.62, 0.42], 0.008), line([-0.38, 0.12], [0.62, 0.13], 0.008), line([-0.36, 0.02], [0.6, 0.02], 0.008)], 0.005);
  });
}

/** The cab side: the window, the mirror ahead of it and the door between its handrails. */
export const CAB_WINDOW = { x: [8.95, 9.63] as Span, y: [2.18, 3.39] as Span, bar: 2.79 };
export const DOOR = { x: [8.05, 8.655] as Span, y: [1.6, 3.41] as Span };

function cabSide(m: MeshBuilder, p: Paint333): void {
  both(m, (s) => {
    const at = wall(s), n = sideN(s), seam = seamOf(p);
    m.scope("window", () => {
      const { x, y, bar } = CAB_WINDOW, w = 0.045;
      ring(m, "mask", at, n, flipFor(s, rect(x[0], y[0], x[1], y[1])), flipFor(s, rect(x[0] + w, y[0] + w, x[1] - w, y[1] - w)), 0.012);
      surfaceDecal(m, "mask", at, n, [rect(x[0] + w, bar - 0.025, x[1] - w, bar + 0.025)], 0.012);
      surfaceDecal(m, "glass", at, n, [rect(x[0] + 0.02, y[0] + 0.02, x[1] - 0.02, bar), rect(x[0] + 0.02, bar, x[1] - 0.02, y[1] - 0.02)], 0.004);
    });
    m.scope("door", () => {
      const { x, y } = DOOR;
      ring(m, seam, at, n, roundRect(x[0], x[1], y[0], y[1], 0.09, 3), roundRect(x[0] + 0.012, x[1] - 0.012, y[0] + 0.012, y[1] - 0.012, 0.08, 3), 0.004);
      // the lock and the handle by the front edge
      surfaceDecal(m, "mask", at, n, [rect(8.48, 2.36, 8.625, 2.58), rect(8.48, 1.79, 8.625, 2.02)], 0.005);
      surfaceDecal(m, "rim", at, n, [rect(8.51, 2.46, 8.6, 2.485), rect(8.51, 1.9, 8.6, 1.925)], 0.009);
      for (const [a, b] of [[7.9, 8.01], [8.695, 8.805]] as Pt[]) {
        surfaceDecal(m, "recess", at, n, [rect(a, 1.5, b, 3.42)], 0.005);
        m.rod("rim", at((a + b) / 2, 1.53, 0.02), at((a + b) / 2, 3.4, 0.02), 0.014, 5, false);
      }
    });
    m.scope("mirror", () => {
      const z = (d: number): number => s * (HW + d);
      const q: Ring = [[-0.045, -0.23], [0.045, -0.23], [0.075, -0.16], [0.075, 0.16], [0.045, 0.23], [-0.045, 0.23], [-0.075, 0.16], [-0.075, -0.16]].map(([a, b]): Pt => [z(0.09) + a!, 3.06 + b!]);
      m.sweep("mask", "x", q, 9.71, q, 9.765);
      for (const y of [2.8, 3.32]) {
        m.rod("mask", at(9.66, y, 0), [9.74, y, z(0.09)], 0.012, 4, false);
        m.rod("mask", [9.74, y, z(0.09)], [9.74, 3.06 + (y > 3 ? 0.2 : -0.2), z(0.09)], 0.012, 4, false);
      }
    });
    m.scope("seams", () => {
      // the taper's fold over the side, the panel under the window, the lid along the facet
      const f = (y: number): number => tip(y) - FOLD - 0.02;
      if (p.kind !== "talgo") surfaceDecal(m, seam, at, n, [[[f(2.42), 2.42], [f(2.42) + 0.01, 2.42], [f(3.36) + 0.01, 3.36], [f(3.36), 3.36]]], 0.003);
      surfaceDecal(m, seam, cant(s), cantN(s), [rect(JOINT + 0.02, 3.82, 9.82, 3.832)], 0.004);
      surfaceDecal(m, seam, at, n, [rect(9.68, 1.36, 9.69, 1.78)], 0.004);
    });
    if (p.kind === "operadora") {
      m.scope("purple line", () => {
        const [y0, y1] = [1.6, 1.8], e = (y: number): number => tip(y) - 0.08, f = (y: number): number => tip(y) - FOLD;
        surfaceDecal(m, "purple", at, n, [[[8.83, y0], [f(y0), y0], [f(y1), y1], [8.83, y1]], [[f(y0), y0], [e(y0), y0], [e(y1), y1], [f(y1), y1]]], 0.005);
      });
      m.scope("lettering", () => {
        // the reader's right is +x on the right side, -x on the left
        const word = (t: ReadonlyArray<readonly [number, number]>): Pt[] => t.map(([a, b]): Pt => [s * a, b]);
        ink(m, "ink", at, n, word(renfe(s > 0 ? 10.13 : -10.5, 2.3, 0.068)), 0.005);
        const st = { weight: 0.14, width: 0.95, gap: 0.2 }, w = wordWidth("333.333", 0.19, st);
        ink(m, "fadedInk", cant(s), cantN(s), word(letters("333.333", (s > 0 ? 8.6 : -8.6) - w / 2, 3.93, 0.19 * CANT_N[1], false, st)), 0.005);
      });
    } else if (p.kind === "mercancias") {
      m.scope("lettering", () => surfaceDecal(m, "logoBlue", at, n, [[[10.08, 2.02], [10.26, 2.16], [10.22, 2.2], [10.06, 2.09]], [[10.1, 2.2], [10.3, 2.3], [10.24, 2.38], [10.14, 2.29]], [[10.12, 1.82], [10.18, 1.84], [10.16, 2.02], [10.1, 2.0]]], 0.005));
    }
  });
}

function cabRoof(m: MeshBuilder, p: Paint333): void {
  m.scope("cab roof", () => {
    // the lamp's wire deck, the horn box, the aerial
    const y = ROOF;
    block(m, "grilleRim", 9.55, 9.86, y, y + 0.025, -0.3, 0.3);
    block(m, cabMat(p), 9.5, 9.76, y, y + 0.055, -0.62, -0.42);
    m.rod("mask", [9.45, y, 0.12], [9.45, y + 0.16, 0.12], 0.016, 5);
    block(m, "roofGrey", 8.1, 9.2, y, y + 0.04, -0.55, 0.55);
  });
}

/** The cab at +X, whole. */
export function cabHalf(m: MeshBuilder, p: Paint333): void {
  m.scope("skin", () => cabSkin(m, p));
  windscreen(m, p);
  headlight(m, p);
  lamps(m, p);
  faceFittings(m);
  m.scope("lettering", () => faceMarks(m, p));
  cabSide(m, p);
  cabRoof(m, p);
}

// --- the hood ------------------------------------------------------------------------------------

/** The ribbed panels' foot and top, the number of ribs, how far a rib stands out; the panels' ends (the blank one lies between). */
export const RIBS = { y: [1.5, 3.17] as Span, n: 12, out: 0.034, spans: [[-7.6, -4.7], [-3.45, 7.6]] as ReadonlyArray<Span> };
const STEP = (RIBS.y[1] - RIBS.y[0]) / RIBS.n, LEDGE = 0.02;

function hoodSkin(m: MeshBuilder, p: Paint333): void {
  both(m, (s) => {
    const at: Place = (x, y, d) => [x, y, s * (HW + d)];
    const flat = (y0: number, y1: number, x0: number, x1: number): void => strip(m, p, s, at, y0, y1, [x0, x1], [x0, x1], 0, 0);
    m.scope("plain", () => {
      flat(SILL, RIBS.y[0], -JOINT, JOINT);
      // over the ribs: the plain band, cut at the edges of its paint
      const top = p.kind === "talgo" ? [RIBS.y[1], 3.22, 3.27, 3.33, 3.39, 3.42, EAVE] : p.kind === "operadora" ? [RIBS.y[1], GRAPHITE_TOP, EAVE] : [RIBS.y[1], EAVE];
      for (let i = 1; i < top.length; i++) flat(top[i - 1]!, top[i]!, -JOINT, JOINT);
      const posts: ReadonlyArray<Span> = [[-JOINT, -7.6], [-4.7, -3.45], [7.6, JOINT]];
      for (const [a, b] of posts)
        if (p.kind === "talgo") for (let i = 0; i < RIBS.n; i++) flat(RIBS.y[0] + i * STEP, RIBS.y[0] + (i + 1) * STEP, a, b);
        else flat(RIBS.y[0], RIBS.y[1], a, b);
    });
    m.scope("ribs", () => {
      const ends: Vec3[][] = [[], []];
      for (const [a, b] of RIBS.spans)
        for (let i = 0; i < RIBS.n; i++) {
          // a louvre: the blade leaning out as it rises, then the bright ledge back to the wall
          const y0 = RIBS.y[0] + i * STEP, y1 = y0 + STEP - LEDGE, y2 = y0 + STEP;
          strip(m, p, s, at, y0, y1, [a, b], [a, b], 0, RIBS.out);
          strip(m, p, s, at, y1, y2, [a, b], [a, b], RIBS.out, 0);
          ends[0]!.push(at(a, y0, 0), at(a, y1, RIBS.out), at(a, y2, 0));
          ends[1]!.push(at(b, y0, 0), at(b, y1, RIBS.out), at(b, y2, 0));
        }
      m.facets("ribShade", ends[0]!, [-1, 0, 0]);
      m.facets("ribShade", ends[1]!, [1, 0, 0]);
    });
    m.scope("blank panel", () => {
      // the raised cover with its two grooves
      surfaceDecal(m, "ribShade", at, sideN(s), [rect(-4.36, 1.62, -4.335, 3.12), rect(-3.815, 1.62, -3.79, 3.12)], 0.005);
    });
    m.scope("joints", () => {
      for (const x of [-JOINT, JOINT]) {
        surfaceDecal(m, "groove", at, sideN(s), [rect(x - 0.014, SILL + 0.02, x + 0.014, EAVE)], 0.006);
        surfaceDecal(m, "groove", cant(s), cantN(s), [rect(x - 0.014, 3.58, x + 0.014, ROOF - 0.01)], 0.006);
      }
    });
    m.scope("facet", () => {
      const pts: Vec3[] = [], low: Vec3[] = [];
      quad(low, [-JOINT, EAVE, s * HW], [JOINT, EAVE, s * HW], [JOINT, 3.58, s * 1.405], [-JOINT, 3.58, s * 1.405]);
      quad(pts, [-JOINT, 3.58, s * 1.405], [JOINT, 3.58, s * 1.405], [JOINT, ROOF, s * ROOF_HW], [-JOINT, ROOF, s * ROOF_HW]);
      m.facets(sideMat(p, EAVE), low, [0, 0.5, s]);
      m.facets("cantGrey", pts, cantN(s));
    });
  });
  m.scope("roof", () => m.facets("roofGrey", [[-JOINT, ROOF, -ROOF_HW], [JOINT, ROOF, -ROOF_HW], [JOINT, ROOF, ROOF_HW], [-JOINT, ROOF, -ROOF_HW], [JOINT, ROOF, ROOF_HW], [-JOINT, ROOF, ROOF_HW]], [0, 1, 0]));
  m.scope("floor", () => m.facets("underframe", [[-JOINT, SILL, -HW], [JOINT, SILL, -HW], [JOINT, SILL, HW], [-JOINT, SILL, -HW], [JOINT, SILL, HW], [-JOINT, SILL, HW]], [0, -1, 0]));
}

/** What the roof facet carries: x from the front to the rear. */
export const FACET = { filter: [5.55, 7.35] as Span, louvre: [3.25, 5.2] as Span, lids: [[-0.33, 1.45], [-2.15, -0.37]] as ReadonlyArray<Span>, coolers: [[-5.03, -2.88], [-7.42, -5.13]] as ReadonlyArray<Span> };

function facetFittings(m: MeshBuilder): void {
  both(m, (s) => {
    const at = cant(s), n = cantN(s);
    const mesh = (name: string, [a, b]: Span, y0: number, y1: number, pitch: number): void => m.scope(name, () => {
      ring(m, "cantEdge", at, n, rect(a, y0, b, y1), rect(a + 0.04, y0 + 0.025, b - 0.04, y1 - 0.025), 0.012);
      surfaceDecal(m, "grilleDark", at, n, [rect(a + 0.04, y0 + 0.025, b - 0.04, y1 - 0.025)], 0.005);
      const slats: Ring[] = [], k = Math.round((b - a - 0.08) / pitch);
      for (let i = 1; i < k; i++) { const x = a + 0.04 + ((b - a - 0.08) * i) / k; slats.push(rect(x - 0.012, y0 + 0.025, x + 0.012, y1 - 0.025)); }
      surfaceDecal(m, "grilleSlat", at, n, slats, 0.009);
    });
    mesh("filter", FACET.filter, 3.68, 4.02, 0.14);
    FACET.coolers.forEach((c, i) => mesh(`cooler ${i + 1}`, c, 3.65, 4.16, 0.14));
    m.scope("louvre", () => {
      const [a, b] = FACET.louvre;
      ring(m, "cantEdge", at, n, rect(a - 0.05, 3.63, b + 0.05, 4.2), rect(a, 3.69, b, 4.14), 0.03);
      surfaceDecal(m, "grilleDark", at, n, [rect(a, 3.69, b, 4.14)], 0.005);
      // four blades across the opening
      for (let i = 0; i < 4; i++) {
        const y = 3.725 + i * 0.115;
        surfacePanel(m, "cantGrey", at, n, rect(a, y, b, y + 0.024), 0.006, 0.034);
      }
      surfaceDecal(m, "cantGrey", at, n, [0.33, 0.67].map((k) => rect(a + (b - a) * k - 0.008, 3.69, a + (b - a) * k + 0.008, 4.14)), 0.036);
    });
    m.scope("lids", () => {
      for (const [a, b] of FACET.lids) surfacePanel(m, "cantGrey", at, n, rect(a, 3.78, b, 4.19), 0, 0.03);
      surfaceDecal(m, "groove", at, n, [rect(-2.17, 3.755, 1.47, 3.775)], 0.005);
    });
    m.scope("seams", () => surfaceDecal(m, "groove", at, n, [5.38, 3.05, -2.62].map((x) => rect(x - 0.007, 3.585, x + 0.007, ROOF - 0.01)), 0.004));
  });
}

function hoodMarks(m: MeshBuilder, p: Paint333): void {
  if (p.kind === "mercancias") return;
  m.scope("hood lettering", () => {
    both(m, (s) => {
      // the reader's right is +x on the right side, -x on the left; the word stands left of the middle for the reader
      const at: Place = (u, y, d) => [s * u, y, s * (HW + RIBS.out + d)];
      if (p.kind === "operadora") {
        ink(m, "body", at, sideN(s), renfe(-1.2 - (RENFE_WIDTH * 0.43) / 2, 2.5, 0.43), 0.004);
        ink(m, "body", at, sideN(s), mercancias(-0.55, 1.86, 0.21, 2.2 / lowerWidth("Mercancias", 0.21)), 0.004);
      } else trenDeLaFresa(m, at, sideN(s), "scriptFaded", 0.2, 2.66, 1.5);
    });
  });
}

/** The hood between the cabs: ribbed sides, roof facets and their grilles, lettering. */
export function hood(m: MeshBuilder, p: Paint333): void {
  m.scope("hood skin", () => hoodSkin(m, p));
  m.scope("facet fittings", () => facetFittings(m));
  hoodMarks(m, p);
}
