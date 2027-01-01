// The drawing of the SNCF Corail VTU: its windows, recessed doors, step wells, roof, paint marks, end walls and the Y 32 bogie.
// What each `unit` and `livery` is, and every measurement, is in frCorail.ts; the photographs are in assets/sncf-corail-coach.
//
// The car's two ends differ ("extremite 1" and "2" are lettered on it): end 1, here at -X, has a toilet window on both
// sides, end 2, at +X, none; the +Z side carries the roof's air intake (at end 2) and the grille, the -Z side neither.
// A reader standing beside the car always has the wordmark on the left and the emblem on the right.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sideAt, sideDecal, sideLettering, surfacePoint, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { openable, plugMove } from "./doors.ts";
import { coil } from "./cd163.ts";
import { roundedOutline } from "./usTransit.ts";

type At = (d: number) => number;
type Span = readonly [number, number];
/** A painted strip of the side: from height to height. */
export type PaintBand = readonly [number, number, string];

/** The body over its end walls (26.1 m, as the UIC's 26.4 m coaches); the buffer faces stand GAP beyond it. */
export const L = 26.1;
export const GAP = 0.15;
/** Half the bogie centres, half the wheelbase, the wheel. */
export const PIVOT = 18.306 / 2;
const HALF_BASE = 1.28, WHEEL = 0.46;
export const W = 1.4125;
/** Heights: the skirt's foot, the top of its cut over the bogies, the window row, the class line over the window band, the white shoulder. */
export const FOOT = 0.73, CUT = 1.0, BAND = 1.95, EAVES = 3.16;
export const ROW: Span = [2.04, 3.1];
/** The window pitch, a window's width over its rubber, and the ten windows (d from the +X end). */
const PITCH = 1.96, WIN = 1.48;
export const WINDOWS: readonly Span[] = Array.from({ length: 10 }, (_, i): Span => { const d = L / 2 + (i - 4.5) * PITCH; return [d - WIN / 2, d + WIN / 2]; });
/** The door's opening in the side, the leaf set back in it, their heights. */
export const OPENING: Span = [1.62, 2.72], LEAF: Span = [1.73, 2.53];
export const DOOR_Y: Span = [1.2, 3.15];
const LEAF_Y: Span = [1.225, 3.05], RECESS = 0.1;
/** The toilet window of end 1, from that end. */
export const TOILET: Span = [0.69, 1.51];
/** The skirt's cut over a bogie as one sees it, and the shell's own, which runs on under the steps. */
const BAY: Span = [3.07, 5.1];
export const SHELL_CUT: Span = [1.62, 5.1], END_CUT = 0.32;

/** What differs between the photographed coaches. */
export interface CorailCar {
  kind: "corail" | "teoz";
  first: boolean;
  number: string;
  /** The side's paint at d. */
  bandsAt: (d: number) => PaintBand[];
  /** The paint of a door's leaf; empty: the side's. */
  leaf: string;
  /** The windows with a top light, from the reader's left. */
  topLights: readonly number[];
  /** The foot of the "corail" wordmark and the number's, and the number's paint. */
  wordY: number;
  numberY: number;
  numberMat: string;
}

const mirror = (sp: Span): Span => [L - sp[1], L - sp[0]];
const both = (sp: Span): Span[] => [sp, mirror(sp)];
/** The distance d of the point e metres from the reader's left on side s. */
const read = (s: number, e: number): number => (s > 0 ? L - e : e);
const across = (X: At, d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** A convex polygon in (d, y) on the side, `off` its skin. */
function flat(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, pts: readonly Pt[], off: number): void {
  const tris: Pt[] = [];
  for (let k = 1; k + 1 < pts.length; k++) tris.push(pts[0]!, pts[k]!, pts[k + 1]!);
  sideDecal(m, b, X, s, mat, tris, off);
}
/** The same in (e, y), e from the reader's left. */
const sign = (m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, pts: readonly Pt[], off = 0.004): void =>
  flat(m, b, X, s, mat, pts.map(([e, y]): Pt => [read(s, e), y]), off);

/** Letters from e0 to e1, their foot at y, h high. */
function letters(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, text: string, e0: number, e1: number, y: number, h: number, off: number, bold: number): void {
  const w = (e1 - e0) / strokeWidth(text, 1, 0.3);
  sideDecal(m, b, X, s, mat, strokeText(text, 0, y, h, w, 0.3 * w, false, h * bold).map(([u, v]): Pt => [read(s, e0 + u), v]), off);
}

// --- windows ---------------------------------------------------------------------------------------------------------

/** What lies over the kit's rubber frames and panes: the bright inner frame of the original cars and the top lights' bars. */
export function windowFittings(m: MeshBuilder, b: SliceBody, X: At, v: CorailCar): void {
  const bar = (s: number, a: number, e: number): void => flat(m, b, X, s, "frameBright", rect(a + 0.05, e - 0.05, 2.79, 2.83), 0.016);
  for (const s of [1, -1])
    m.scope(s > 0 ? "right window frames" : "left window frames", () => {
      const ring = (a: number, e: number): void => { if (v.kind === "corail") flat(m, b, X, s, "frameBright", roundedOutline(a + 0.026, e - 0.026, ROW[0] + 0.026, ROW[1] - 0.026, 0.13), 0.009); };
      WINDOWS.forEach(([a, e], i) => {
        ring(a, e);
        if (v.topLights.indexOf(s > 0 ? 9 - i : i) >= 0) bar(s, a, e);
      });
      const [a, e] = mirror(TOILET);
      ring(a, e);
      bar(s, a, e);
    });
}

// --- doors and steps -------------------------------------------------------------------------------------------------

/** The side's point at (d, y), `off` its skin. */
const point = (b: SliceBody, X: At, s: number, d: number, y: number, off: number): Vec3 => [X(d), y, sideAt(b, d, y, s).z + s * off];

/** A door: the two-panel leaf set back between the jambs, which carry the side's paint in to it. It comes out and slides. */
export function corailDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, v: CorailCar): void {
  const k = 0.02, [a, e] = [d0 + k, d1 - k], [y0, y1] = [DOOR_Y[0] + k, DOOR_Y[1] - k];
  const front = d0 < L / 2;
  // toward the nearer end of the car the leaf stands close to its jamb, toward the middle a broad one slants in
  const [u0, u1] = front ? LEAF : mirror(LEAF);
  const quad = (mat: string, q: Vec3[], n: Vec3): void => m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  const fwd = Math.sign(X(0) - X(1));
  m.scope("doorway", () => {
    for (const [p, q, dir] of [[a, u0, -fwd], [e, u1, fwd]] as const)
      for (const [lo, hi, mat] of v.bandsAt(p < L / 2 ? (front ? d0 - 0.05 : d0) : (front ? d1 : d1 + 0.05))) {
        const [g, h] = [Math.max(lo, y0), Math.min(hi, y1)];
        if (h > g + 1e-6) quad(mat, [point(b, X, s, p, g, 0), point(b, X, s, p, h, 0), point(b, X, s, q, h, -RECESS), point(b, X, s, q, g, -RECESS)], [dir * 0.8, 0, s]);
      }
    quad("jamb", [point(b, X, s, a, y1, 0), point(b, X, s, e, y1, 0), point(b, X, s, u1, y1, -RECESS), point(b, X, s, u0, y1, -RECESS)], [0, -1, 0.1 * s]);
    quad("jamb", [point(b, X, s, u0, LEAF_Y[1] - 0.005, -RECESS - 0.012), point(b, X, s, u1, LEAF_Y[1] - 0.005, -RECESS - 0.012), point(b, X, s, u1, y1, -RECESS), point(b, X, s, u0, y1, -RECESS)], [0, 0, s]);
    quad("tread", [point(b, X, s, a, y0, 0), point(b, X, s, e, y0, 0), point(b, X, s, u1, y0, -RECESS), point(b, X, s, u0, y0, -RECESS)], [0, 1, 0]);
  });
  const dx = (X(d1) - X(d0)) * (front ? 1 : -1) * 0.95;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx, RECESS + 0.075), () => {
    const face = (mat: string, pts: readonly Pt[], off: number): void => flat(mm, b, X, s, mat, pts, -RECESS + off);
    // from the leaf's edge toward the car's end
    const at = (q: number): number => (front ? u0 + q : u1 - q);
    mm.scope("leaf", () => {
      const bands: PaintBand[] = v.leaf ? [[0, 9, v.leaf]] : v.bandsAt(front ? 2.1 : L - 2.1);
      for (const [lo, hi, mat] of bands) {
        const [g, h] = [Math.max(lo, LEAF_Y[0]), Math.min(hi, LEAF_Y[1])];
        if (h > g + 1e-6) face(mat, rect(u0, u1, g, h), 0);
      }
      const back = (d: number, y: number): Vec3 => point(b, X, s, d, y, -RECESS - 0.03);
      mm.facets("jamb", [back(u0, LEAF_Y[0]), back(u1, LEAF_Y[0]), back(u1, LEAF_Y[1]), back(u0, LEAF_Y[0]), back(u1, LEAF_Y[1]), back(u0, LEAF_Y[1])], [0, 0, -s]);
      // the hinge between the leaf's two panels
      face("seam", rect(at(0.507), at(0.516), LEAF_Y[0] + 0.01, LEAF_Y[1] - 0.01), 0.003);
      for (const y of [1.3, 2.96]) face("seam", rect(at(0.495), at(0.528), y - 0.05, y + 0.05), 0.005);
      for (const y of [1.28, 3.0]) face("seam", roundedOutline(Math.min(at(0.745), at(0.775)), Math.max(at(0.745), at(0.775)), y - 0.015, y + 0.015, 0.012), 0.003);
      // the door handle: its plate and the lever
      face("frameBright", rect(at(0.04), at(0.075), 1.74, 1.92), 0.006);
      face("frameBright", [[at(0.05), 1.86], [at(0.06), 1.89], [at(0.15), 1.94], [at(0.15), 1.915]], 0.03);
    });
    mm.scope("glass", () => {
      const [g0, g1] = [Math.min(at(0.085), at(0.415)), Math.max(at(0.085), at(0.415))];
      face("seal", roundedOutline(g0, g1, 2.12, 2.98, 0.13), 0.004);
      face("glass", roundedOutline(g0 + 0.03, g1 - 0.03, 2.15, 2.95, 0.105), 0.008);
    });
  }));
}

/** Under and beside the doors: the recess's foot, the grab rail toward the car's end, the step well between its side boxes, the folding step. */
export function steps(m: MeshBuilder, b: SliceBody, X: At): void {
  for (const s of [1, -1]) for (const front of [true, false]) {
    const d = (q: number): number => (front ? q : L - q);
    m.scope("steps", () => {
      const box = (mat: string, p: number, q: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, ...across(X, d(p), d(q)), y0, y1, ...side(s, z0, z1));
      // the skirt goes on past the well: a narrow piece on the end's side, a box with a top of its own on the other
      const plate = (p: number, q: number): void => {
        const [x0, x1] = across(X, d(p), d(q)), lo = s * sideAt(b, 4, FOOT, 1).z, hi = s * sideAt(b, 4, CUT + 0.001, 1).z;
        m.slab("skirtG", [[x0, FOOT, lo], [x1, FOOT, lo], [x1, CUT + 0.001, hi], [x0, CUT + 0.001, hi]], [0, 0, -s * 0.2]);
      };
      plate(OPENING[0], OPENING[0] + 0.09);
      plate(2.27, BAY[0]);
      flat(m, b, X, s, "under", rect(d(OPENING[0] + 0.01), d(2.27), CUT + 0.002, 1.19), 0.003);
      flat(m, b, X, s, "boxTop", rect(d(2.27), d(OPENING[1] - 0.01), 1.1, 1.19), 0.003);
      box("under", 1.71, 2.27, 0.66, 0.995, 1.09, 1.13);
      for (const [y, z] of [[0.9, 1.4], [0.7, 1.375]] as const) {
        box("tread", 1.712, 2.268, y, y + 0.02, 1.13, z);
        box("under", 1.712, 2.268, y - 0.05, y, 1.13, z - 0.006);
      }
      // the folding step, a board as wide as the opening on two hangers
      const [x0, x1] = across(X, d(OPENING[0] - 0.02), d(OPENING[1] + 0.02));
      const board: Pt[] = s > 0 ? [[x0, 1.42], [x0 + 0.1, 1.5], [x1 - 0.1, 1.5], [x1, 1.42], [x1, 1.2], [x0, 1.2]] : [[x0, -1.2], [x1, -1.2], [x1, -1.42], [x1 - 0.1, -1.5], [x0 + 0.1, -1.5], [x0, -1.42]];
      m.prism("tread", board, 0.485, 0.525);
      m.cap("under", board, 0.485, false);
      for (const q of [1.8, 2.16]) m.rod("under", [X(d(q)), 0.69, s * 1.2], [X(d(q)), 0.515, s * 1.28], 0.018, 5);
    });
    m.scope("grab rail", () => {
      const p = d(OPENING[0] + 0.035), z = (y: number, off: number): Vec3 => point(b, X, s, p, y, off);
      m.rod("rail", z(1.4, 0.035), z(2.28, 0.035), 0.016, 6, false);
      for (const y of [1.4, 2.28]) m.rod("rail", z(y, 0.035), z(y + (y < 2 ? -0.03 : 0.03), -0.05), 0.015, 5, false);
    });
  }
  // the lintel over each opening stands a little off the roof's foot
  m.scope("lintels", () => {
    for (const s of [1, -1]) for (const [a, e] of both([OPENING[0] - 0.03, OPENING[1] + 0.06])) roofStrip(m, b, X, s, "gutter", a, e, 3.165, 3.205, 0.03);
  });
}

/** A strip along the roof's arc on side s between two heights, standing `proud` off it. */
function roofStrip(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, d0: number, d1: number, ya: number, yb: number, proud: number): void {
  const dm = (d0 + d1) / 2, pa = surfacePoint(b, dm, ya, s), pb = surfacePoint(b, dm, yb, s);
  const nz = ((pa.n[2] + pb.n[2]) / 2) * s, ny = (pa.n[1] + pb.n[1]) / 2;
  const at = (p: Pt, k: number): Pt => [s * (p[0] + nz * k), p[1] + ny * k];
  const ring: Pt[] = [at(pa.p, -0.02), at(pb.p, -0.02), at(pb.p, proud), at(pa.p, proud)];
  m.sweep(mat, "x", ring, X(d0), ring, X(d1));
}

// --- roof ------------------------------------------------------------------------------------------------------------

/** The pressed ribs' heights on the arc: two on the light shoulder, the rest on the grey, each starting a little nearer the end. */
const RIBS: readonly number[] = [3.34, 3.47, 3.61, 3.73, 3.83, 3.92, 3.99];

export function roof(m: MeshBuilder, b: SliceBody, X: At): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right roof" : "left roof", () => {
      RIBS.forEach((y, i) => {
        const from = s > 0 && i > 0 && i < 4 ? 1.56 : 1.26 - i * 0.05;
        roofStrip(m, b, X, s, i < 2 ? "shoulderRib" : "roofRib", from, L - 1.26 + i * 0.05, y - 0.014, y + 0.014, 0.016);
      });
      if (s > 0) m.scope("air intake", () => {
        // it lies across the edge of the two paints
        const [d0, d1] = [0.95, 1.47], ys: readonly number[] = [3.45, 3.55, 3.65, 3.75];
        for (let i = 0; i < 3; i++) roofStrip(m, b, X, s, i > 0 ? "louvre" : "shoulderRib", d0, d1, ys[i]!, ys[i + 1]!, 0.008);
        for (let i = 0; i < 5; i++) { const d = d0 + 0.06 + i * 0.1; for (let j = 0; j < 3; j++) roofStrip(m, b, X, s, "louvreSlat", d - 0.012, d + 0.012, ys[j]! + 0.01, ys[j + 1]! - 0.01, 0.018); }
      });
    });
  m.scope("aerials", () => {
    for (const d of [0.72, L - 0.72]) for (const s of [1, -1]) {
      const p = surfacePoint(b, d, 3.97, s), z = s * p.p[0];
      m.prism("roofRib", ngon(8, 0.05, 0, X(d), z), 3.95, 4.015);
    }
  });
}

// --- paint marks -----------------------------------------------------------------------------------------------------

/** The emblem of 2005: a field cut by a curve at its upper right, magenta to red, and the white letters. */
function emblem(m: MeshBuilder, b: SliceBody, X: At, s: number, e: number, y: number, w: number, h: number): void {
  const p = (u: number, t: number): Pt => [e + u * w, y + t * h];
  sign(m, b, X, s, "emblemViolet", [p(0, 0), p(0.34, 0), p(0.34, 0.965), p(0.05, 1), p(0, 1)], 0.004);
  sign(m, b, X, s, "emblemRed", [p(0.34, 0), p(0.93, 0), p(1, 0.62), p(0.84, 0.75), p(0.62, 0.88), p(0.34, 0.965)], 0.004);
  letters(m, b, X, s, "letterW", "SNCF", e + 0.07 * w, e + 0.93 * w, y + 0.17 * h, h * 0.4, 0.008, 0.2);
}

/** The bold class numeral of the Teoz, its foot at (e, y): grey with a pale rim. Points in metres from its foot's left. */
function numeral(m: MeshBuilder, b: SliceBody, X: At, s: number, first: boolean, e: number, y: number): void {
  const put = (mat: string, pts: readonly Pt[], off: number): void => sign(m, b, X, s, mat, pts.map(([u, t]): Pt => [e + u, y + t]), off);
  for (const [mat, g, off] of [["letterW", 0.022, 0.018], ["numeralG", 0, 0.022]] as const) {
    if (first) {
      put(mat, [[0.34 - g, 0], [0.66 + g, 0], [0.66 + g, 1.16 + g], [0.42 - g, 1.16 + g], [0.34 - g, 1.0]], off);
      put(mat, [[0.34 - g, 1.0], [0.34 - g, 0.72 - g], [0.14 - g, 0.72 - g], [0.14 - g, 0.92 + g]], off);
      continue;
    }
    const [cx, cy, ro, ri] = [0.43, 0.75, 0.42 + g, 0.15 - g], n = 7;
    const at = (r: number, k: number): Pt => { const a = Math.PI - (k / n) * 1.2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    for (let k = 0; k < n; k++) put(mat, [at(ri, k), at(ri, k + 1), at(ro, k + 1), at(ro, k)], off);
    put(mat, [at(ri, n), [0.0 - g, 0.29 + g], [0.44 + g, 0.29 + g], at(ro, n)], off);
    put(mat, rect(-g, 0.85 + g, 0, 0.29 + g), off);
  }
}

export function marks(m: MeshBuilder, b: SliceBody, X: At, v: CorailCar): void {
  for (const s of [1, -1])
    m.scope(s > 0 ? "right marks" : "left marks", () => {
      const put = (mat: string, e0: number, e1: number, y0: number, y1: number, off = 0.004): void => sign(m, b, X, s, mat, rect(e0, e1, y0, y1), off);
      const c = L / 2, white = "letterW";
      if (v.kind === "corail") {
        m.scope("class", () => {
          // the class board beside each door: the numeral over the seat numbers and the pictograms
          for (const e of [2.95, L - 3.24]) {
            put(v.first ? "board" : white, e, e + 0.29, 2.37, 2.98);
            if (!v.first) put("anthracite", e + 0.015, e + 0.275, 2.385, 2.965, 0.007);
            sideLettering(m, b, X, s, v.first ? "1" : "2", read(s, e + 0.145), 2.69, 0.2, white, 0.01, 0.05);
            put(white, e + 0.05, e + 0.24, 2.6, 2.635, 0.01);
            for (const q of [0.05, 0.155]) put(white, e + q, e + q + 0.085, 2.42, 2.53, 0.01);
            // the coach's number in the train, in its holder
            put("seam", e + 0.02, e + 0.22, 1.56, 1.72);
            put(white, e + 0.05, e + 0.17, 1.59, 1.65, 0.007);
          }
        });
        m.scope("wordmark", () => {
          const e = c - 4.35 * PITCH;
          letters(m, b, X, s, "bronze", "corail", e, e + 1.34, v.wordY, 0.28, 0.006, 0.15);
        });
        m.scope("emblem", () => emblem(m, b, X, s, c + 3.5 * PITCH, v.first ? 1.45 : 1.38, 0.66, v.first ? 0.36 : 0.41));
      } else {
        m.scope("class", () => { numeral(m, b, X, s, v.first, 0.2, 1.98); numeral(m, b, X, s, v.first, L - 0.2 - 0.85, 1.98); });
        m.scope("Teoz", () => {
          // the font has no small z: a capital one at the small letters' height
          const name = (e: number, w: number, y: number, h: number): void => {
            letters(m, b, X, s, "teozOrange", "T\u00e9o", e, e + 0.73 * w, y, h, 0.004, 0.17);
            letters(m, b, X, s, "teozOrange", "Z", e + 0.79 * w, e + w, y, h * 0.62, 0.004, 0.27);
          };
          const e = c - 2.3 * PITCH;
          name(e, 0.5, 1.64, 0.2);
          emblem(m, b, X, s, e + 0.62, 1.66, 0.26, 0.17);
          // the name once more by each numeral, and the class in words
          for (const q of [0.25, L - 1.0]) { put("teozOrange", q, q + 0.34, 1.86, 1.915); put("teozText", q + 0.46, q + 0.74, 1.875, 1.9); }
        });
      }
      m.scope("number", () => letters(m, b, X, s, v.numberMat, v.number, c - 0.44, c + 0.38, v.numberY, 0.085, 0.005, 0.15));
      m.scope("small print", () => {
        // the speed and brake plates, the route grid, the axle marks: white on the skirt
        const y = 0.9;
        const frame = (e: number, w: number, h: number): void => { put(white, e, e + w, y, y + h); put("skirtG", e + 0.012, e + w - 0.012, y + 0.012, y + h - 0.012, 0.006); };
        frame(c - 3.3, 0.38, 0.095);
        frame(c - 2.9, 0.19, 0.095);
        for (const q of [-3.24, -3.1, -2.83]) put(white, c + q, c + q + 0.09, y + 0.035, y + 0.06, 0.009);
        frame(c - 1.24, 0.28, 0.08);
        for (const q of [0.05, 0.18, 0.4, 0.55]) { put(white, c + q, c + q + 0.08, y + 0.01, y + 0.03); put(white, c + q, c + q + 0.06, y + 0.05, y + 0.07); }
        put("teozYellowP", c - 0.62, c - 0.5, y + 0.02, y + 0.06);
        put("teozYellowP", c - 0.1, c, y + 0.02, y + 0.06);
        frame(c + 2.0, 0.3, 0.14);
        put("skirtDark", c + 2.03, c + 2.27, y + 0.03, y + 0.11, 0.009);
        for (const e of [1.05, L - 1.3]) { put(white, e, e + 0.25, 0.92, 0.995); put("seam", e + 0.05, e + 0.07, 0.935, 0.98, 0.007); put("seam", e + 0.16, e + 0.19, 0.935, 0.98, 0.007); }
        for (const e of [0.42, L - 0.6]) put(white, e, e + 0.17, 0.85, 0.866);
      });
      m.scope("side's fittings", () => {
        // the skirt's panels: the line along their heads and the joints between them
        put("skirtDark", BAY[1] + 0.35, L - BAY[1] - 0.35, 1.005, 1.018, 0.005);
        for (const e of [BAY[1] + 0.35, 8.2, 11.0, 15.3, 18.0, L - BAY[1] - 0.35]) put("skirtDark", e - 0.006, e + 0.006, FOOT + 0.02, 1.0, 0.005);
        // two filler caps and a socket under the last window, the lock by the other door
        for (const e of [L - 4.3, L - 3.9]) put("seam", e, e + 0.035, 1.66, 1.74);
        put("seam", L - 3.4, L - 3.27, 1.64, 1.78);
        put("frameBright", L - 3.385, L - 3.33, 1.655, 1.71, 0.007);
        put("seam", 2.95, 3.05, 1.62, 1.66);
        put(v.kind === "corail" ? "plateG" : "seam", 1.02, 1.1, 1.55, 1.75);
        if (s > 0) m.scope("grille", () => {
          const [e0, e1] = [c + 0.15 * PITCH, c + 0.88 * PITCH];
          put("grilleShade", e0 + 0.02, e1 - 0.02, 1.57, 1.86);
          put("grille", e0, e1, 1.5, 1.57);
          for (let i = 0; i < 7; i++) put("grille", e0, e1, 1.582 + i * 0.041, 1.61 + i * 0.041, 0.014);
          // the opening in the skirt below the fourth window, a cable's hooks in it
          put("under", c - 1.07 * PITCH, c - 0.77 * PITCH, FOOT + 0.01, 1.0, 0.006);
          for (const q of [-1.0, -0.88]) put("plateG", c + q * PITCH - 0.03, c + q * PITCH + 0.03, 0.78, 0.95, 0.009);
        });
      });
    });
}

// --- under the floor -------------------------------------------------------------------------------------------------

export function underfloor(m: MeshBuilder): void {
  m.scope("underfloor", () => {
    // equipment cases right across the car, as they show under the skirt on both sides
    for (const [x0, x1, y] of [[-6.3, -4.3, 0.45], [-0.75, 0.3, 0.48], [0.5, 2.3, 0.45], [5.6, 7.45, 0.43]] as const) {
      block(m, "case", x0, x1, y, 0.72, -1.22, 1.22);
      for (const s of [1, -1]) for (const q of [0.2, 0.75]) block(m, "under", x0 + (x1 - x0) * q - 0.03, x0 + (x1 - x0) * q + 0.03, y - 0.03, y + 0.14, ...side(s, 1.2, 1.25));
    }
    // the light frame beside the long case, the reservoirs across and along
    for (const s of [1, -1]) { block(m, "under", 2.35, 4.4, 0.5, 0.56, ...side(s, 1.05, 1.15)); for (const x of [2.45, 3.4, 4.3]) block(m, "under", x - 0.04, x + 0.04, 0.56, 0.72, ...side(s, 1.05, 1.15)); }
    const tank = (z: number, y: number, r: number, x0: number, x1: number): void => { const q = ngon(10, r, 0, z, y); m.sweep("case", "x", q, x0, q, x1); };
    tank(0.95, 0.55, 0.17, -2.7, -2.0);
    tank(-0.95, 0.55, 0.17, -3.6, -1.4);
    tank(0, 0.56, 0.18, 2.6, 4.2);
    for (const z of [-0.5, 0.5]) block(m, "under", -7.4, 7.5, 0.66, 0.725, z - 0.05, z + 0.05);
  });
}

// --- the ends --------------------------------------------------------------------------------------------------------

/** The skirt and the corner's socket niche at both ends of both sides: the niche stands at the reader's left of each side. */
export function corners(m: MeshBuilder, b: SliceBody, X: At, v: CorailCar): void {
  for (const s of [1, -1]) for (const left of [true, false])
    m.scope("corner", () => {
      const front = left === (s < 0), d = (q: number): number => (front ? q : L - q), in0 = left ? 0.19 : 0.02;
      // the skirt's end, its lower corner cut away
      const at = (q: number, y: number): Vec3 => [X(d(q)), y, sideAt(b, 4, y, s).z * (sideAt(b, d(q), 1.5, 1).z / sideAt(b, 4, 1.5, 1).z)];
      const e = Math.max(in0, 0.1), f = CUT + 0.001;
      for (const [p, q, lo] of [[in0, e, 0.9], [e, 0.2, 0.8], [0.2, END_CUT, FOOT]] as const)
        if (q > p) m.slab("skirtG", [at(p, f), at(q, f), at(q, lo), at(p, p === in0 ? 0.96 : q === END_CUT ? 0.8 : 0.9)], [0, 0, -s * 0.03]);
      if (!left) return;
      flat(m, b, X, s, "niche", [[d(0.05), 1.0], [d(0.2), 1.0], [d(0.2), 1.62], [d(0.05), 1.62]], 0.004);
      flat(m, b, X, s, v.kind === "corail" ? "nicheLip" : "skirtDark", [[d(0.05), 1.6], [d(0.215), 1.6], [d(0.215), 1.635], [d(0.05), 1.635]], 0.02);
      // the socket of the train's electric line with its cable
      const x = X(d(0.13));
      m.rod("socket", [x, 1.36, s * 1.385], [x, 1.56, s * 1.385], 0.055, 8);
      m.rod("frameBright", [x - 0.05, 1.33, s * 1.4], [x + 0.06, 1.35, s * 1.4], 0.022, 5);
      m.rod("hose", [x, 1.32, s * 1.39], [x, 0.8, s * 1.37], 0.022, 5);
      m.rod("hose", [x, 0.8, s * 1.37], [x + (front ? -0.1 : 0.1), 0.6, s * 1.25], 0.022, 5);
    });
}

/** One end, drawn at +X: v runs to the right of a reader standing on the track before it. */
export function endWall(m: MeshBuilder, v: CorailCar): void {
  const x = L / 2;
  const at = (q: number, y: number, out: number): Vec3 => [x + out, y, -q];
  const bar = (mat: string, v0: number, v1: number, y0: number, y1: number, a: number, q: number): void => block(m, mat, x + a, x + q, y0, y1, -v1, -v0);
  const plate = (mat: string, pts: readonly Pt[], out: number): void => { const t: Vec3[] = []; for (let k = 1; k + 1 < pts.length; k++) t.push(at(pts[0]![0], pts[0]![1], out), at(pts[k]![0], pts[k]![1], out), at(pts[k + 1]![0], pts[k + 1]![1], out)); m.facets(mat, t, [1, 0, 0]); };
  const pipe = (mat: string, r: number, n: number, pts: readonly Vec3[]): void => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, at(...pts[k]!), at(...pts[k + 1]!), r, n, k === 0 || k + 2 === pts.length); };
  m.scope("gangway", () => {
    // the doorway deep between the rubbers: two sliding leaves with long oval lights over the folded bridge plate
    plate("well", rect(-0.54, 0.54, 1.3, 3.32), 0.004);
    plate(v.leaf === "doorOrange" ? "doorOrange" : "endDoor", rect(-0.4, 0.4, 1.36, 3.2), 0.008);
    plate("seam", rect(-0.006, 0.006, 1.9, 3.2), 0.011);
    for (const k of [-1, 1]) {
      plate("seal", roundedOutline(k * 0.19 - 0.13, k * 0.19 + 0.13, 2.0, 3.0, 0.12), 0.011);
      plate("glass", roundedOutline(k * 0.19 - 0.105, k * 0.19 + 0.105, 2.025, 2.975, 0.1), 0.014);
      plate("seal", rect(k * 0.035 - 0.014, k * 0.035 + 0.014, 2.42, 2.56), 0.014);
    }
    bar("bridge", -0.43, 0.43, 1.33, 1.88, 0, 0.03);
    bar("seal", -0.06, 0.06, 1.5, 1.53, 0.03, 0.045);
    bar("tread", -0.5, 0.5, 1.27, 1.31, 0, 0.1);
    // the rubber tubes: one each side, standing no further out than the buffers, and the one across their heads, its ends open
    for (const k of [-1, 1]) {
      const plan: Pt[] = [[-0.02, 0.5], [0.06, 0.49], [0.12, 0.53], [0.145, 0.6], [0.145, 0.72], [0.12, 0.8], [0.06, 0.85], [-0.02, 0.86]].map(([o, q]): Pt => [x + o!, k * q!]);
      const ring = k < 0 ? plan : plan.map((_, i) => plan[plan.length - 1 - i]!);
      m.prism("rubberRoll", ring, 1.3, 3.3);
      m.cap("seal", ring, 1.3, false);
      // the flange it is screwed to
      bar("flange", Math.min(k * 0.86, k * 0.9), Math.max(k * 0.86, k * 0.9), 1.32, 3.5, 0, 0.02);
    }
    const head = ngon(12, 0.115, Math.PI / 12, x + 0.028, 3.41);
    m.sweep("rubberRoll", "z", head, -0.88, head, 0.88);
    for (const k of [-1, 1]) { const hole = ngon(10, 0.085, 0, x + 0.03, 3.41).map(([a, q]): Vec3 => [a, q, k * 0.884]); m.facets("well", hole.slice(1, -1).flatMap((p, i) => [hole[0]!, p, hole[i + 2]!]), [0, 0, k]); }
    bar("flange", -0.86, 0.86, 3.52, 3.545, -0.01, 0.09);
  });
  m.scope("tail lamps", () => {
    for (const k of [-1, 1]) {
      const ring = (r: number): Pt[] => ngon(10, r, Math.PI / 10, k * 1.03, 2.13);
      m.sweep("lampRim", "x", ring(0.11), x - 0.01, ring(0.105), x + 0.02);
      m.sweep("lampRed", "x", ring(0.088), x + 0.02, ring(0.07), x + 0.032);
    }
  });
  m.scope("end plates", () => {
    // the overhaul grid on the left, the voltage on the right, white outlines
    const box = (v0: number, v1: number, y0: number, y1: number, rows: readonly number[], cols: readonly number[]): void => {
      for (const y of [y0, ...rows, y1]) plate("letterW", rect(v0, v1, y - 0.005, y + 0.005), 0.004);
      for (const q of [v0, ...cols, v1]) plate("letterW", rect(q - 0.005, q + 0.005, y0, y1), 0.005);
    };
    box(-1.14, -0.94, 2.36, 2.56, [2.4, 2.44, 2.48, 2.52], [-1.09, -1.03]);
    box(0.95, 1.11, 2.35, 2.43, [], []);
    m.facets("letterW", strokeText("AC", 0.965, 2.37, 0.04, 0.03, 0.01, false, 0.007).map(([q, y]) => at(q, y, 0.004)), [1, 0, 0]);
    for (const k of [-1, 1]) bar("flange", k * 1.03 - 0.035, k * 1.03 + 0.035, 1.6, 1.66, 0, 0.03);
  });
  m.scope("draw gear", () => {
    // the headstock under the wall, drawn back behind the corners
    bar("under", -1.24, 1.24, 0.76, 1.0, -0.33, -0.06);
    for (const k of [-0.875, 0.875])
      m.scope(k < 0 ? "left buffer" : "right buffer", () => {
        const tube = (mat: string, r0: number, a: number, r1: number, q: number, n: number): void => { const ring = (r: number): Pt[] => ngon(n, r, Math.PI / n, -k, 1.06); m.sweep(mat, "x", ring(r0), x + a, ring(r1), x + q); };
        tube("bufferCase", 0.15, -0.06, 0.13, 0.08, 10);
        // the broad plate head of a long coach: 650 by 400 mm, its corners cut
        const o = k < 0 ? 1 : -1;
        const shape: Pt[] = [[-0.3, 0.2], [-0.325, 0.16], [-0.325, -0.06], [-0.22, -0.2], [0.24, -0.2], [0.325, -0.1], [0.325, 0.1], [0.22, 0.2]].map(([a, h]): Pt => [-k + o * a!, 1.06 + h!]);
        m.sweep("bufferHead", "x", shape, x + 0.08, shape, x + 0.135);
        const crown = shape.map(([z, y]): Pt => [-k + (z + k) * 0.9, 1.06 + (y - 1.06) * 0.88]);
        m.sweep("bufferHead", "x", shape, x + 0.135, crown, x + GAP);
      });
    m.scope("screw coupling", () => {
      bar("bufferCase", -0.16, 0.16, 0.95, 1.16, -0.02, 0.03);
      bar("hook", -0.035, 0.035, 1.0, 1.1, 0.03, 0.12);
      bar("hook", -0.035, 0.035, 1.06, 1.2, 0.09, 0.145);
      for (const q of [-0.075, 0.075]) { pipe("hook", 0.018, 5, [[q, 1.07, 0.08], [q, 0.78, 0.1]]); pipe("hook", 0.018, 5, [[q, 0.72, 0.1], [q * 0.8, 0.44, 0.09]]); }
      bar("hook", -0.11, 0.11, 0.72, 0.79, 0.07, 0.13);
      bar("hook", -0.08, 0.08, 0.42, 0.46, 0.07, 0.11);
    });
    m.scope("hoses", () => {
      for (const q of [-0.5, -0.36, 0.36, 0.5]) pipe("hose", 0.028, 5, [[q, 1.08, -0.02], [q, 0.98, 0.1], [q * 0.97, 0.6, 0.11], [q * 0.85, 0.5, 0.05]]);
      pipe("hose", 0.02, 5, [[0.62, 0.95, 0], [0.66, 0.66, 0.08], [0.9, 0.56, 0.08], [1.1, 0.68, 0.02], [1.14, 0.9, -0.08]]);
    });
  });
}

// --- the Y 32 bogie --------------------------------------------------------------------------------------------------

/** One side of the bogie, drawn at +Z round x = xc: the frame swings low under the spring and over the axles' boxes. */
function bogieSide(m: MeshBuilder, xc: number): void {
  const bar = (mat: string, a: number, q: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, xc + Math.min(a, q), xc + Math.max(a, q), y0, y1, z0, z1);
  const plate = (mat: string, k: number, pts: readonly Pt[], z0: number, z1: number): void => {
    const r = pts.map(([u, y]): Pt => [xc + k * u, y]), ring = k > 0 ? r : r.map((_, i) => r[r.length - 1 - i]!);
    m.sweep(mat, "z", ring, z0, ring, z1);
  };
  // a round face at z, and a drum out to z1 with its outer face only
  const spot = (mat: string, u: number, y: number, r: number, z: number, n: number): void => { const ring = ngon(n, r, Math.PI / n, xc + u, y).map(([a, h]): Vec3 => [a, h, z]); m.facets(mat, ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]), [0, 0, 1]); };
  const disc = (mat: string, u: number, y: number, r: number, z0: number, z1: number, n: number): void => { const ring = ngon(n, r, Math.PI / n, xc + u, y); m.sweep(mat, "z", ring, z0, ring, z1, false); spot(mat, u, y, r, z1, n); };
  m.scope("side frame", () => {
    plate("bogie", 1, [[-0.45, 0.34], [0.45, 0.34], [0.34, 0.64], [-0.34, 0.64]], 0.9, 1.1);
    for (const k of [-1, 1]) {
      plate("bogie", k, [[0.45, 0.34], [0.53, 0.36], [0.97, 0.75], [1.04, 0.9], [0.9, 0.9], [0.34, 0.64]], 0.9, 1.1);
      plate("bogie", k, [[0.97, 0.75], [1.52, 0.77], [1.6, 0.82], [1.6, 0.88], [1.04, 0.9]], 0.9, 1.1);
      // the flanges along the swan neck
      plate("bogieLight", k, [[0.45, 0.318], [0.54, 0.338], [0.985, 0.732], [0.97, 0.75], [0.53, 0.36], [0.45, 0.34]], 0.88, 1.13);
      plate("bogieLight", k, [[0.34, 0.64], [0.9, 0.9], [1.04, 0.9], [1.04, 0.922], [0.89, 0.922], [0.33, 0.662]], 0.88, 1.13);
      // the lug under it with its round hole
      plate("bogie", k, [[0.5, 0.35], [0.5, 0.2], [0.63, 0.2], [0.63, 0.45]], 0.97, 1.03);
      spot("bogieLight", k * 0.565, 0.255, 0.032, 1.034, 8);
      spot("bogieLight", k * 0.63, 0.605, 0.085, 1.104, 12);
      spot("bogieLight", k * 0.855, 0.77, 0.045, 1.104, 8);
    }
    plate("bogieLight", 1, [[-0.45, 0.318], [0.45, 0.318], [0.45, 0.34], [-0.45, 0.34]], 0.88, 1.13);
  });
  for (const k of [-1, 1])
    m.scope(k < 0 ? "axle box 1" : "axle box 2", () => {
      const u = k * HALF_BASE;
      // the radius arm from its joint on the frame out to the box
      plate("bogieLight", k, [[0.84, 0.37], [1.3, 0.37], [1.3, 0.57], [1.16, 0.58], [0.84, 0.53]], 0.95, 1.07);
      disc("bogieLight", k * 0.84, 0.45, 0.1, 0.93, 1.14, 10);
      disc("axleCap", k * 0.84, 0.45, 0.045, 1.14, 1.155, 6);
      disc("bogieLight", u, WHEEL, 0.145, 0.88, 1.1, 12);
      disc("axleCap", u, WHEEL, 0.11, 1.1, 1.18, 12);
      // the rubber and coil spring on top of it, under the frame's end
      coil(m, "spring", xc + u + k * 0.04, 1.0, 0.6, 0.78, 0.12, 2, 8);
      bar("bogieLight", u - 0.13, u + 0.17, 0.57, 0.605, 0.9, 1.1);
      // the brake caliper behind, at the wheel's inner side
      bar("bogie", k * 0.66, k * 0.8, 0.36, 0.62, 0.55, 0.78);
    });
  m.scope("secondary spring", () => {
    const Z = 1.02, round = (r: number, n: number): Pt[] => ngon(n, r, Math.PI / n, xc, Z);
    // the drum in the frame's hollow, the coil in it, the seat under the body
    m.loft("pan", round(0.26, 12), 0.345, round(0.27, 12), 0.52, false);
    m.loft("pan", round(0.3, 12), 0.52, round(0.315, 12), 0.64, false);
    m.loft("pan", round(0.315, 12), 0.64, round(0.3, 12), 0.69, false);
    m.cap("pan", round(0.3, 12), 0.69, true);
    m.cap("pan", round(0.3, 12), 0.52, false);
    m.cap("pan", round(0.26, 12), 0.345, false);
    coil(m, "spring", xc, Z, 0.69, 0.91, 0.26, 3, 12);
    m.prism("bogieLight", round(0.29, 12), 0.91, 0.995);
    m.cap("bogieLight", round(0.29, 12), 0.91, false);
  });
  m.scope("damper", () => {
    // it leans, its foot toward the spring
    m.rod("damper", [xc - 0.33, 0.39, 1.42], [xc - 0.38, 0.66, 1.42], 0.034, 8);
    m.rod("damper", [xc - 0.377, 0.64, 1.42], [xc - 0.425, 0.9, 1.42], 0.046, 8);
    bar("bogieLight", -0.39, -0.27, 0.34, 0.42, 1.1, 1.46);
    bar("bogieLight", -0.48, -0.37, 0.89, 0.99, 1.3, 1.46);
  });
}

export function y32(m: MeshBuilder, xc: number): void {
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    // on a flat of the tread
    const x = xc + k * HALF_BASE, y = WHEEL * Math.cos(Math.PI / 24), axle = ngon(8, 0.085, 0, x, y);
    m.sweep("bogie", "z", axle, -0.95, axle, 0.95, false);
    for (const s of [1, -1]) {
      const tyre = ngon(24, WHEEL, Math.PI / 24, x, y), [a, q] = side(s, 0.665, 0.8);
      m.sweep("wheelRim", "z", tyre, a, tyre, q);
      const web = ngon(14, WHEEL * 0.84, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]);
      m.facets("wheelDark", web.slice(1, -1).flatMap((p, i) => [web[0]!, p, web[i + 2]!]), [0, 0, s]);
      const brake = ngon(10, 0.31, 0, x, y), [d0, d1] = side(s, 0.24, 0.34);
      m.sweep("wheelDark", "z", brake, d0, brake, d1);
    }
  });
  m.scope("side 1", () => bogieSide(m, xc));
  m.scope("side 2", () => m.turned(xc, () => bogieSide(m, xc)));
  m.scope("cross members", () => {
    // the two tubes between the sides, the traction lever, the headstocks over the axles' outer sides
    for (const k of [-1, 1]) {
      const q = ngon(8, 0.1, Math.PI / 8, xc + k * 0.3, 0.42);
      m.sweep("bogie", "z", q, -0.92, q, 0.92);
      block(m, "bogie", xc + k * 0.55 - 0.05, xc + k * 0.55 + 0.05, 0.55, 0.68, -0.92, 0.92);
    }
    block(m, "bogie", xc - 0.3, xc + 0.3, 0.5, 0.72, -0.25, 0.25);
  });
}
