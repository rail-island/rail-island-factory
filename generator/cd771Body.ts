// The hoods and the cab of the CD 771 (cd771.ts), measured through the solved
// cameras of three photographs (assets/cd-771/SOURCES.md, "Measured on
// photographs"): hood ends leaning out toward the top, with one tall narrow
// louvre, two lamps set in the foot and the big headlamp under the roof's
// curved visor; the hoods' grilles in their real groups between plain doors;
// the cab under a round barrel roof whose ends reach out as visors over the
// large corner windows.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { bandPieces, emblem, type Band } from "./cd163.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { faceAt, numberText, plate, span, wallAt } from "./smallDieselKit.ts";
import { DECK } from "./cd771Under.ts";

export interface Cd771BodyLook {
  number: string;
  /** The hoods' walls by height, DECK .. EAVE; every paint `x` has its seam colour `xSeam`. */
  hood: readonly Band[];
  /** The two extra lines that run round the hood ends, and whether the pale paint runs down the grille as a V. */
  lines?: { mat: string; vee: boolean };
  /** The hoods' roofs over a lower strip (the edge the dirt leaves clean), the face and soffit under the visor. */
  roof: string;
  roofEdge: string;
  head: string;
  cab: readonly Band[];
  cabRoof: string;
  /** Louvres in a paint of their own (weathered brown) instead of the wall's. */
  louvre?: string;
  /** The shutters' frames in one paint, and the last one standing open. */
  shutterFrame?: string;
  openShutter?: string;
  lampRim: string;
  handle: string;
  mark?: "cd" | "cargo";
}

/** The cab walls' x, the hood walls' half width and top, the cab walls' top. */
export const CAB_X = [3.5, 5.52] as const, HOOD_W = 0.98, EAVE = 3.85, CAB_EAVE = 3.72;
/** The hood end's face |x|: it leans out from the deck to the eave. */
export const endX = (y: number): number => 7.42 + (0.2 * (Math.min(y, EAVE) - DECK)) / (EAVE - DECK);
const R = 0.15;

/** Half sections (z, y) of the hood roof, its raised part over the radiators and the cab roof, eave first. */
export const HOOD_ROOF: Ring = [[1.0, 3.84], [1.01, 3.98], [0.95, 4.14], [0.8, 4.27], [0.5, 4.355], [0, 4.385]];
const RAISED: Ring = [[1.02, 3.845], [1.04, 4.05], [0.98, 4.3], [0.84, 4.45], [0.5, 4.52], [0, 4.535]];
export const CAB_ROOF: Ring = [[1.5, 3.7], [1.465, 3.8], [1.31, 4.02], [1.06, 4.24], [0.74, 4.43], [0.38, 4.56], [0, 4.61]];
/** How far the visors stand out past the hood's face and past the cab's walls, by section point. */
const HOOD_VISOR = [0.02, 0.1, 0.2, 0.26, 0.285, 0.29], CAB_VISOR = [0.13, 0.17, 0.24, 0.3, 0.35, 0.38, 0.39];

const mirrored = <T>(half: readonly T[], flip: (p: T) => T): T[] => [...half.map(flip), ...half.slice(0, -1).reverse()];
const whole = (half: Ring): Ring => mirrored(half, ([z, y]): [number, number] => [-z, y]);
const wholeOf = (half: readonly number[]): number[] => mirrored(half, (v) => v);

const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];

/** Strips along x between two sections, each quad facing out from (or, `inward`, toward) the axis. */
function skin(m: MeshBuilder, mat: (k: number) => string, s0: Ring, x0: (k: number) => number, s1: Ring, x1: (k: number) => number, inward = false): void {
  for (let k = 0; k + 1 < s0.length; k++) {
    const [a, b, c, d] = [s0[k]!, s0[k + 1]!, s1[k + 1]!, s1[k]!];
    const f = inward ? -1 : 1, n: Vec3 = [0, f * (b[0] - a[0]), -f * (b[1] - a[1])];
    m.facets(mat(k), quad([x0(k), a[1], a[0]], [x0(k + 1), b[1], b[0]], [x1(k + 1), c[1], c[0]], [x1(k), d[1], d[0]]), n);
  }
}

/** A roof end with its visor: soffit, lip and the face up under it; `o` the way it looks, `x` the wall. */
function visor(m: MeshBuilder, lipMat: string, headMat: string, half: Ring, reach: readonly number[], x: number, o: number, foot: number): void {
  const outer = whole(half), r = wholeOf(reach), y0 = half[0]![1];
  const inner: Ring = outer.map(([z, y]) => [z * 0.97, y0 + (y - y0) * 0.95]);
  const edge = (k: number) => x + o * r[k]!;
  m.scope("soffit", () => skin(m, () => headMat, inner, () => x, inner, edge, true));
  m.scope("lip", () => {
    for (let k = 0; k + 1 < outer.length; k++) {
      const v = (q: Ring, i: number): Vec3 => [edge(i), q[i]![1], q[i]![0]];
      m.facets(lipMat, quad(v(outer, k), v(outer, k + 1), v(inner, k + 1), v(inner, k)), [o, 0, 0]);
    }
  });
  m.scope("head", () => {
    const pts: Vec3[] = [], p = (q: readonly [number, number]): Vec3 => [x, q[1], q[0]];
    const ring: Ring = [[inner[0]![0], foot], ...inner, [inner[inner.length - 1]![0], foot]];
    for (let k = 0; k + 1 < ring.length; k++) pts.push([x, foot, 0], p(ring[k]!), p(ring[k + 1]!));
    m.facets(headMat, pts, [o, 0, 0]);
  });
}

/** Slots of a louvre in the wall's own paint, or on a weathered panel. */
function louvre(m: MeshBuilder, l: Cd771BodyLook, at: Place, n: Vec3, [u0, u1, v0, v1]: readonly [number, number, number, number], pitch = 0.055): void {
  if (l.louvre) surfacePanel(m, l.louvre, at, n, rect(u0, v0, u1, v1), -0.005, 0.012);
  const k = Math.round((v1 - v0) / pitch), p = (v1 - v0) / k, slots: Ring[] = [];
  for (let i = 0; i < k; i++) slots.push(rect(u0 + 0.015, v0 + p * (i + 0.3), u1 - 0.015, v0 + p * (i + 0.72)));
  surfaceDecal(m, "slot", at, n, slots, l.louvre ? 0.016 : 0.009);
}

/** The three wide shutters over the radiators: slats in relief, each in the paint at its height. */
function shutter(m: MeshBuilder, l: Cd771BodyLook, s: number, u0: number, u1: number, paint = l.louvre): void {
  const at = wallAt(s, HOOD_W), n: Vec3 = [0, 0, s], v0 = 2.73, v1 = 3.73, k = 13, p = (v1 - v0) / k;
  surfaceDecal(m, "slot", at, n, [rect(u0, v0, u1, v1)], 0.004);
  for (let i = 0; i < k; i++) {
    const y = v0 + p * i, mat = paint ?? bandPieces(l.hood, y + p * 0.4, y + p * 0.6)[0]![2];
    m.facets(mat, quad(at(u0 + 0.015, y + p * 0.12, 0.034), at(u1 - 0.015, y + p * 0.12, 0.034), at(u1 - 0.015, y + p * 0.95, 0.006), at(u0 + 0.015, y + p * 0.95, 0.006)), [0, 0.2, s]);
    m.facets("slot", quad(at(u0 + 0.015, y + p * 0.12, 0.034), at(u1 - 0.015, y + p * 0.12, 0.034), at(u1 - 0.015, y + p * 0.12, 0.004), at(u0 + 0.015, y + p * 0.12, 0.004)), [0, -1, 0]);
  }
  // the frame round them
  for (const [x0, x1, y0, y1] of [[u0 - 0.035, u1 + 0.035, v0 - 0.035, v0], [u0 - 0.035, u1 + 0.035, v1, v1 + 0.035], [u0 - 0.035, u0, v0, v1], [u1, u1 + 0.035, v0, v1]] as const)
    for (const [a, b, mat] of l.shutterFrame ? [[y0, y1, l.shutterFrame] as const] : bandPieces(l.hood, y0, y1)) surfaceDecal(m, mat, at, n, [rect(x0, a, x1, b)], 0.014);
}

// --- the hoods -----------------------------------------------------------------------------------

/** A hood end's corner in plan: k = 0 at the face .. 3 at the side. */
const corner = (e: number, s: number, y: number, k: number, d = 0): Vec3 => {
  const a = (k / 3) * (Math.PI / 2);
  return [e * (endX(y) - R + (R + d) * Math.cos(a)), y, s * (HOOD_W - R + (R + d) * Math.sin(a))];
};

/** Paint round a hood end between two heights: the sides from `x` (at y0 and y1), the corners, the face. */
function round(m: MeshBuilder, mat: string, e: number, y0: number, y1: number, x: readonly [number, number], d: number, face = true): void {
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "right" : "left", () => m.facets(mat, quad([x[0], y0, s * (HOOD_W + d)], corner(e, s, y0, 3, d), corner(e, s, y1, 3, d), [x[1], y1, s * (HOOD_W + d)]), [0, 0, s]));
    m.scope("corners", () => {
      for (let k = 0; k < 3; k++) {
        const a = ((k + 0.5) / 3) * (Math.PI / 2);
        m.facets(mat, quad(corner(e, s, y0, k, d), corner(e, s, y0, k + 1, d), corner(e, s, y1, k + 1, d), corner(e, s, y1, k, d)), [e * Math.cos(a), 0, s * Math.sin(a)]);
      }
    });
  }
  if (face) m.scope("face", () => m.facets(mat, quad(corner(e, -1, y0, 0, d), corner(e, 1, y0, 0, d), corner(e, 1, y1, 0, d), corner(e, -1, y1, 0, d)), [e, 0, 0]));
}

/** A round housing standing out of an end from |x| = a to b, open at its hidden back. */
function drum(m: MeshBuilder, mat: string, e: number, z: number, y: number, r0: number, r1: number, a: number, b: number, k: number): void {
  const back = ngon(k, r0, 0, z, y), front = ngon(k, r1, 0, z, y);
  if (e > 0) m.sweep(mat, "x", back, a, front, b, false); else m.sweep(mat, "x", front, -b, back, -a, false);
  surfaceDecal(m, mat, faceAt(e, b), [e, 0, 0], [front], 0);
}

function hoodEnd(m: MeshBuilder, l: Cd771BodyLook, e: number): void {
  const n: Vec3 = [e, 0, 0], at: Place = (z, y, d) => [e * (endX(y) + d), y, z];
  if (l.lines) {
    const { mat, vee } = l.lines, F = HOOD_W - R;
    m.scope("lines", () => {
      // both lines end on the side in a slant, the upper edge the longer
      const slant = [e * 6.22, e * 6.12] as const;
      m.scope("upper", () => round(m, mat, e, 3.64, 3.83, slant, 0.004));
      m.scope("lower", () => {
        round(m, mat, e, 2.68, 2.84, slant, 0.004, !vee);
        if (vee) {
          for (const s of [-1, 1]) surfaceDecal(m, mat, at, n, [[[s * F, 2.68], [s * 0.376, 2.68], [s * 0.493, 2.84], [s * F, 2.84]]], 0.004);
          surfaceDecal(m, mat, at, n, [[[0, 2.33], [0.45, 2.945], [-0.45, 2.945]]], 0.004);
        } else surfaceDecal(m, mat, at, n, [[[-0.33, 2.84], [0.33, 2.84], [0.42, 2.945], [-0.42, 2.945]]], 0.004);
      });
    });
  }
  m.scope("grille", () => louvre(m, l, at, n, [-0.185, 0.185, 2.09, 3.57], 0.05));
  m.scope("door", () => {
    // the door the louvre sits in, its handles
    for (const [y0, y1, mat] of bandPieces(l.hood, DECK + 0.06, 3.82)) surfaceDecal(m, `${mat}Seam`, at, n, [rect(-0.385, y0, -0.375, y1), rect(0.375, y0, 0.385, y1)], 0.007);
    for (const y of [1.95, 3.72]) m.rod(l.handle, at(-0.32, y - 0.06, 0.03), at(-0.32, y + 0.06, 0.03), 0.014, 5);
  });
  m.scope("lamps", () => {
    for (const z of [-0.72, 0.72]) {
      drum(m, l.hood[0]![2], e, z, 2.05, 0.15, 0.15, 7.4, 7.5, 12);
      drum(m, "trim", e, z, 2.05, 0.13, 0.13, 7.5, 7.545, 12);
      surfaceDecal(m, e > 0 ? "lampHead" : "lampRed", faceAt(e, 7.545), n, [ngon(12, 0.105, 0, z, 2.05)], 0.006);
    }
  });
  m.scope("headlight", () => {
    drum(m, l.head, e, 0, 4.1, 0.17, 0.2, 7.6, 7.78, 16);
    drum(m, l.lampRim, e, 0, 4.1, 0.215, 0.215, 7.78, 7.85, 16);
    surfaceDecal(m, "lampHead", faceAt(e, 7.85), n, [ngon(16, 0.185, 0, 0, 4.1)], 0.006);
  });
  if (l.mark) m.scope("emblem", () => {
    // by the reader's upper left corner
    const p = faceAt(e, endX(EAVE));
    if (l.mark === "cd") m.facets("white", emblem(e * 0.76, 3.92, 0.18, e > 0).map(([u, v]) => p(u, v, 0.006)), n);
    else cargoMark(m, p, n, e * 0.6, 3.88, 0.31, -e);
  });
  // the climbing irons beside one corner
  m.scope("irons", () => {
    const s = e;
    for (const y of [2.1, 2.5, 2.9, 3.3, 3.7]) {
      const x = endX(y), pts: Vec3[] = [[e * (x - 0.42), y, s * HOOD_W], [e * (x - 0.42), y, s * (HOOD_W + 0.1)], [e * (x - 0.12), y, s * (HOOD_W + 0.1)], [e * (x - 0.12), y, s * (HOOD_W - 0.01)]];
      for (let i = 1; i < pts.length; i++) m.rod(l.handle, pts[i - 1]!, pts[i]!, 0.014, 3);
    }
  });
}

/** The CD Cargo sign: a white field with the C and D as two angular blues; `o` the reader's right along u. */
function cargoMark(m: MeshBuilder, at: Place, n: Vec3, u0: number, v0: number, w: number, o: number): void {
  const h = w * 0.66, r = (a: number, b: number, c: number, d: number): Ring => {
    const [x0, x1] = span(u0 + o * a * w, u0 + o * b * w);
    return rect(x0, v0 + c * h, x1, v0 + d * h);
  };
  surfaceDecal(m, "white", at, n, [r(0, 1, 0, 1)], 0.005);
  surfaceDecal(m, "cargoNavy", at, n, [r(0.08, 0.32, 0.16, 0.84), r(0.32, 0.47, 0.62, 0.84), r(0.32, 0.47, 0.16, 0.38)], 0.009);
  surfaceDecal(m, "cargoBlue", at, n, [r(0.68, 0.92, 0.16, 0.84), r(0.53, 0.68, 0.62, 0.84), r(0.53, 0.68, 0.16, 0.38)], 0.009);
}

type Slot = readonly [number, number, number, number];
/** The grilles that both sides share; then those before the cab, three on the right side, two on the left. */
const SMALL: readonly Slot[] = [[-7.0, -6.66, 3.19, 3.61], [-6.55, -6.21, 3.19, 3.61], [1.88, 2.24, 3.2, 3.63], [2.34, 2.7, 3.2, 3.63], [6.02, 6.38, 3.22, 3.6], [5.6, 5.8, 3.22, 3.6]];
const RIGHT: readonly Slot[] = [[-0.68, -0.31, 3.2, 3.63], [-0.13, 0.36, 2.96, 3.63], [0.43, 0.92, 2.96, 3.63], [1.03, 1.52, 2.96, 3.63]];
const LEFT: readonly Slot[] = [[-0.62, -0.26, 3.2, 3.63], [0.12, 0.6, 2.96, 3.63], [0.72, 1.2, 2.96, 3.63]];
const SHUTTERS = [[-6.07, -5.39], [-5.29, -4.61], [-4.5, -3.8]] as const;

function hoodSide(m: MeshBuilder, l: Cd771BodyLook, s: number): void {
  const at = wallAt(s, HOOD_W), n: Vec3 = [0, 0, s];
  m.scope("louvres", () => { for (const q of [...SMALL, ...(s > 0 ? RIGHT : LEFT)]) m.scope("louvre", () => louvre(m, l, at, n, q)); });
  m.scope("shutters", () => { SHUTTERS.forEach(([a, b], i) => shutter(m, l, s, a, b, i === 2 ? l.openShutter ?? l.louvre : l.louvre)); });
  m.scope("doors", () => {
    const xs = [-7.09, -6.6, -6.14, -3.62, -3.15, -2.66, -2.19, -1.7, -1.22, -0.75, -0.22, 0.4, 0.97, 1.6, 1.82, 2.29, 2.76, 5.9, 6.6, 7.05];
    for (const [y0, y1, mat] of bandPieces(l.hood, DECK + 0.05, 3.8)) {
      const q = xs.map((x) => rect(x - 0.005, y0, x + 0.005, y1));
      if (y0 < 2) q.push(rect(-7.09, DECK + 0.05, -3.62, DECK + 0.06), rect(-6.14, 2.63, -3.7, 2.64), rect(-4.93, DECK + 0.06, -4.92, 2.63), rect(-3.62, DECK + 0.05, 2.76, DECK + 0.06));
      surfaceDecal(m, `${mat}Seam`, at, n, q, 0.007);
    }
  });
  m.scope("handles", () => {
    for (const [x, y] of [[-6.6, 3.75], [-5.34, 3.76], [-4.55, 3.76], [-3.05, 3.74], [-2.1, 3.74], [-1.15, 3.74], [-0.72, 3.72], [0.4, 3.72], [0.98, 3.72], [2.28, 3.72], [6.3, 3.72], [-6.55, 1.93], [-5.9, 2.52], [-5.2, 2.52], [-4.7, 2.52], [-4.0, 2.52], [-3.1, 1.95], [-2.1, 1.95], [-1.15, 1.95], [2.28, 1.95], [6.4, 1.95]] as const)
      m.rod(l.handle, at(x, y - 0.055, 0.035), at(x + 0.02, y + 0.055, 0.035), 0.014, 3);
  });
  m.scope("side box", () => {
    // the box before the cab: a sloped lid from the hood out to an upright front
    const z = 1.28, lid = bandPieces(l.hood, 2.3, 2.4)[0]![2];
    const p = (x: number, y: number, zz: number): Vec3 => [x, y, s * zz];
    const [a, b, c, d] = [-0.17, 1.78, 0.14, 1.54];
    m.facets(`${lid}Dim`, quad(p(a, 2.7, HOOD_W), p(b, 2.7, HOOD_W), p(d, 2.36, z), p(c, 2.36, z)), [0, 1, s]);
    m.facets(lid, quad(p(c, 1.88, z), p(d, 1.88, z), p(d, 2.36, z), p(c, 2.36, z)), n);
    m.facets(lid, quad(p(a, 1.88, HOOD_W), p(c, 1.88, z), p(c, 2.36, z), p(a, 2.7, HOOD_W)), [-1, 0, s]);
    m.facets(lid, quad(p(b, 1.88, HOOD_W), p(d, 1.88, z), p(d, 2.36, z), p(b, 2.7, HOOD_W)), [1, 0, s]);
    m.facets(lid, quad(p(a, 1.88, HOOD_W), p(c, 1.88, z), p(d, 1.88, z), p(b, 1.88, HOOD_W)), [0, -1, 0]);
    surfaceDecal(m, `${lid}Seam`, wallAt(s, z), n, [rect(0.835, 1.9, 0.845, 2.36)], 0.004);
  });
}

/** The hatch on the short hood's left side, by its end. */
function hatch(m: MeshBuilder, l: Cd771BodyLook): void {
  const at = wallAt(-1, HOOD_W), n: Vec3 = [0, 0, -1], [x0, x1, y0, y1] = [6.74, 7.12, 2.99, 3.3];
  const mat = bandPieces(l.hood, 3.1, 3.2)[0]![2];
  surfacePanel(m, `${mat}Seam`, at, n, rect(x0, y0, x1, y1), 0, 0.02);
  surfaceDecal(m, mat, at, n, [rect(x0 + 0.012, y0 + 0.012, x1 - 0.012, y1 - 0.012)], 0.026);
}

function hood(m: MeshBuilder, l: Cd771BodyLook, e: number): void {
  // the walls run a little into the cab
  const x = e > 0 ? CAB_X[1] - 0.05 : CAB_X[0] + 0.03;
  for (const [y0, y1, mat] of l.hood) m.scope(`band ${mat}`, () => round(m, mat, e, y0, y1, [x, x], 0));
  m.scope("end", () => hoodEnd(m, l, e));
  const outer = whole(HOOD_ROOF), reach = wholeOf(HOOD_VISOR), K = outer.length - 1, X = endX(EAVE);
  const mat = (k: number) => (k < 2 || k > K - 3 ? l.roofEdge : l.roof);
  m.scope("roof", () => {
    skin(m, mat, outer, () => x, outer, (k) => e * (X + reach[k]!));
    for (const s of [-1, 1]) m.facets("under", quad([x, 3.84, s * (HOOD_W - 0.01)], [x, 3.84, s * 1.0], [e * (X + 0.02), 3.84, s * 1.0], [e * (X + 0.02), 3.84, s * (HOOD_W - 0.01)]), [0, -1, 0]);
    // under the visor the face is square, the walls below it round their corners
    m.scope("eave corners", () => {
      for (const s of [-1, 1]) {
        const y = EAVE - 0.01, far: Vec3 = [e * X, y, s * 0.97], pts: Vec3[] = [];
        for (let k = 0; k < 3; k++) pts.push(far, corner(e, s, y, k), corner(e, s, y, k + 1));
        m.facets(l.head, pts, [0, -1, 0]);
      }
    });
    visor(m, l.roofEdge, l.head, HOOD_ROOF, HOOD_VISOR, e * X, e, EAVE - 0.01);
    // the joints: raised strips round the section
    const joints = e > 0 ? [5.86, 6.95] : [-6.95, 0.14, 2.86];
    const up: Ring = outer.map(([z, y], i) => [z * 1.013, i === 0 || i === K ? y : y + 0.012]);
    for (const j of joints)
      m.scope("joint", () => {
        skin(m, () => l.roofEdge, up, () => j - 0.025, up, () => j + 0.025);
        for (const s of [-1, 1]) m.facets("under", quad([j - 0.025, 3.84, s * 1.0], [j + 0.025, 3.84, s * 1.0], [j + 0.025, 3.84, s * 1.013], [j - 0.025, 3.84, s * 1.013]), [0, -1, 0]);
        for (const o of [-1, 1])
          for (let k = 0; k < K; k++) {
            const v = (q: Ring, i: number): Vec3 => [j + o * 0.025, q[i]![1], q[i]![0]];
            m.facets(l.roofEdge, quad(v(up, k), v(up, k + 1), v(outer, k + 1), v(outer, k)), [o, 0, 0]);
          }
      });
  });
}

function roofGear(m: MeshBuilder, l: Cd771BodyLook): void {
  m.scope("raised roof", () => {
    // over the radiators: ramped at the end, a step at the joint
    const low = whole(HOOD_ROOF), up = whole(RAISED), K = low.length - 1;
    const mat = (k: number) => (k < 2 || k > K - 3 ? l.roofEdge : l.roof);
    skin(m, mat, low, () => -6.36, up, () => -6.1);
    skin(m, mat, up, () => -6.1, up, () => -3.74);
    for (let k = 0; k < K; k++) {
      const v = (q: Ring, i: number): Vec3 => [-3.74, q[i]![1], q[i]![0]];
      m.facets(l.roofEdge, quad(v(up, k), v(up, k + 1), v(low, k + 1), v(low, k)), [1, 0, 0]);
    }
    for (const s of [-1, 1]) m.facets("under", quad([-6.1, 3.845, s * 0.99], [-6.1, 3.845, s * 1.02], [-3.74, 3.845, s * 1.02], [-3.74, 3.845, s * 0.99]), [0, -1, 0]);
  });
  m.scope("roof rails", () => {
    const run = (pts: Vec3[]) => { for (let i = 1; i < pts.length; i++) m.rod(l.roofEdge, pts[i - 1]!, pts[i]!, 0.017, 4); };
    for (const s of [-1, 1]) {
      run([[-5.95, 4.48, s * 0.7], [-5.9, 4.61, s * 0.7], [-3.95, 4.61, s * 0.7], [-3.9, 4.48, s * 0.7]]);
      run([[-3.5, 4.33, s * 0.6], [-3.45, 4.47, s * 0.6], [2.65, 4.47, s * 0.6], [2.7, 4.33, s * 0.6]]);
      for (const x of [-1.9, -0.4, 1.1]) run([[x, 4.32, s * 0.6], [x, 4.47, s * 0.6]]);
      run([[6.3, 4.33, s * 0.55], [6.35, 4.46, s * 0.55], [7.45, 4.46, s * 0.55], [7.5, 4.33, s * 0.55]]);
    }
  });
  m.scope("roof hatches", () => {
    for (const [a, b] of [[-2.9, -1.7], [-1.4, -0.3]] as const) block(m, l.roof, a, b, 4.34, 4.41, -0.36, 0.36);
    m.prism("exhaust", ngon(16, 0.34, 0, 1.55, 0), 4.36, 4.45);
    m.prism("exhaust", ngon(10, 0.1, 0, 1.55, 0), 4.45, 4.56, false);
    m.cap("slot", ngon(10, 0.1, 0, 1.55, 0), 4.56);
  });
  m.emit("smoke", [1.55, 4.56, 0], 0.1);
  m.scope("horns", () => {
    for (const [z, a, b] of [[0.3, 2.55, 3.05], [-0.3, 2.95, 2.5]] as const) {
      const y = 4.54, small = ngon(8, 0.022, 0, z, y), wide = ngon(8, 0.08, 0, z, y), c = b + Math.sign(a - b) * 0.14;
      m.sweep("horn", "x", small, Math.min(a, c), small, Math.max(a, c));
      if (b > a) m.sweep("horn", "x", small, c, wide, b); else m.sweep("horn", "x", wide, b, small, c);
      m.rod("horn", [a, 4.35, z], [a, y, z], 0.02, 5);
    }
  });
  m.scope("aerial", () => m.spire("aerial", ngon(6, 0.045, 0, 6.65, 0), 4.38, 4.6));
}

// --- the cab -------------------------------------------------------------------------------------

/** The cab wall's half width: upright to the band under the windows, then leaning in. */
const CAB_W: ReadonlyArray<readonly [number, number]> = [[DECK, 1.5], [2.88, 1.5], [CAB_EAVE, 1.435]];
export const cabHalf = (y: number): number => lerpTable(CAB_W, y);

function cab(m: MeshBuilder, l: Cd771BodyLook): void {
  const [xa, xb] = CAB_X;
  const pieces = [[DECK, 2.88], [2.88, CAB_EAVE]].flatMap(([a, b]) => bandPieces(l.cab, a!, b!));
  const top = l.cab[l.cab.length - 1]![2];
  m.scope("body", () => {
    for (const [y0, y1, mat] of pieces) {
      for (const s of [-1, 1]) m.facets(mat, quad([xa, y0, s * cabHalf(y0)], [xb, y0, s * cabHalf(y0)], [xb, y1, s * cabHalf(y1)], [xa, y1, s * cabHalf(y1)]), [0, 0, s]);
      for (const [x, o] of [[xa, -1], [xb, 1]] as const) m.facets(mat, quad([x, y0, -cabHalf(y0)], [x, y0, cabHalf(y0)], [x, y1, cabHalf(y1)], [x, y1, -cabHalf(y1)]), [o, 0, 0]);
    }
  });
  m.scope("roof", () => {
    const outer = whole(CAB_ROOF), reach = wholeOf(CAB_VISOR);
    skin(m, () => l.cabRoof, outer, (k) => xa - reach[k]!, outer, (k) => xb + reach[k]!);
    for (const s of [-1, 1]) m.facets(top, quad([xa - 0.13, 3.7, s * 1.42], [xb + 0.13, 3.7, s * 1.42], [xb + 0.13, 3.7, s * 1.5], [xa - 0.13, 3.7, s * 1.5]), [0, -1, 0]);
    for (const [x, o] of [[xa, -1], [xb, 1]] as const) m.scope(o > 0 ? "front visor" : "rear visor", () => visor(m, l.cabRoof, top, CAB_ROOF, CAB_VISOR, x, o, CAB_EAVE - 0.02));
  });
  m.scope("side windows", () => {
    for (const s of [-1, 1]) {
      const at: Place = (x, y, d) => [x, y, s * (cabHalf(y) + d)], n: Vec3 = [0, 0, s];
      for (const [a, b] of [[3.69, 4.17], [4.83, 5.31]] as const) {
        m.scope("frame", () => surfacePanel(m, "paneRim", at, n, roundRect(a, b, 2.89, 3.67, 0.08, 2), -0.01, 0.01));
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.022, b - 0.022, 2.912, 3.648, 0.062, 2), -0.005, 0.016));
      }
      // the sliding middle panes in their dark rails, a wind deflector at each side
      m.scope("middle", () => {
        surfacePanel(m, "rubberRim", at, n, rect(4.225, 2.89, 4.775, 3.68), -0.01, 0.008);
        surfaceDecal(m, "glass", at, n, [rect(4.25, 2.915, 4.488, 3.65), rect(4.512, 2.915, 4.75, 3.65)], 0.013);
        for (const x of [4.215, 4.785]) surfacePanel(m, "rubberRim", at, n, rect(x - 0.014, 2.86, x + 0.014, 3.68), 0, 0.04);
      });
    }
  });
  m.scope("end windows", () => {
    for (const [x, o] of [[xa, -1], [xb, 1]] as const)
      for (const s of [-1, 1])
        // named as seen from ahead of that end
        m.scope(`${o > 0 ? "front" : "rear"} ${s * o > 0 ? "left" : "right"}`, () => {
          const at: Place = (u, v, d) => [x + o * d, v, s * u], n: Vec3 = [o, 0, 0];
          const pane = (i: number): Ring => [[1.03 + i, 3.0 + i], [1.09, 2.94 + i], [1.35, 2.94 + i], [1.41 - i, 3.0 + i], [1.375 - i, 3.68 - i], [1.315, 3.74 - i], [1.09, 3.74 - i], [1.03 + i, 3.68 - i]];
          m.scope("frame", () => surfacePanel(m, "paneRim", at, n, pane(0), -0.01, 0.01));
          m.scope("glass", () => surfacePanel(m, "glass", at, n, pane(0.022), -0.005, 0.016));
          m.rod("rubberRim", at(1.2, 3.74, 0.03), at(1.13, 3.3, 0.026), 0.009, 4);
        });
  });
  m.scope("end doors", () => {
    for (const [x, o] of [[xa, -1], [xb, 1]] as const) {
      const at: Place = (u, v, d) => [x + o * d, v, u], n: Vec3 = [o, 0, 0];
      for (const [y0, y1, mat] of bandPieces(l.cab, DECK + 0.08, 2.88))
        surfaceDecal(m, `${mat}Seam`, at, n, [-1, 1].map((s) => rect(s * 1.455 - 0.005, y0, s * 1.455 + 0.005, y1)), 0.004);
      for (const s of [-1, 1]) m.rod(l.handle, at(s * 1.1, 2.3, 0.04), at(s * 1.1, 2.75, 0.04), 0.014, 5);
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right plate" : "left plate", () => {
      const at = wallAt(s, 1.5), n: Vec3 = [0, 0, s], u = 4.5;
      plate(m, "plateRim", at, n, u - 0.4, u + 0.4, 2.255, 2.465, 0.014);
      plate(m, "plate", at, n, u - 0.385, u + 0.385, 2.27, 2.45, 0.02);
      numberText(m, "white", at, n, l.number, u, 2.36, 0.125, 0.024, s < 0);
      if (l.mark === "cd") m.facets("white", emblem(u - s * 0.13, 2.53, 0.2, s < 0).map(([a, b]) => at(a, b, 0.006)), n);
      if (l.mark === "cargo") cargoMark(m, at, n, u - s * 0.15, 2.54, 0.3, s);
    });
}

export function cd771Body(m: MeshBuilder, l: Cd771BodyLook): void {
  m.scope("short hood", () => hood(m, l, 1));
  m.scope("long hood", () => hood(m, l, -1));
  m.scope("hatch", () => hatch(m, l));
  m.scope("roof gear", () => roofGear(m, l));
  for (const s of [-1, 1]) m.scope(s > 0 ? "hood right" : "hood left", () => hoodSide(m, l, s));
  m.scope("cab", () => cab(m, l));
  m.scope("grab rails", () => {
    // a bar along the cab's foot on both sides
    for (const s of [-1, 1]) block(m, "under", CAB_X[0], CAB_X[1], DECK, DECK + 0.03, ...side(s, 1.49, 1.512));
  });
}
