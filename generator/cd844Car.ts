// The RegioShark's cars behind the cab (cd844Nose.ts): the lettering, the doors' plates, the first-class
// line, the skirt's grilles, the roof's boxes and the bogies, from the photographs in
// assets/cd-844/SOURCES.md. d is the nose's: metres behind a point half a metre behind the coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { crownPane, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { bars, BODY, CD_MARK, CD_STROKE, JOIN } from "./cd844Nose.ts";

type At = (d: number) => number;

/** The end of a car's body: the joint lies 21.365 m behind d 0. */
export const CAR_END = 21.115;
/** Side paint by height: the skirt's top, the navy line at the high windows' foot, the white cant line's foot. */
export const PAINT = { skirt: 1.02, line: [1.66, 1.8], cant: 3.05 } as const;
/** The high windows over the engine, the low ones over the low floor, the high ones over the Jacobs bogie: spans, sill and head. */
export const HIGH: Pt[] = [[4.19, 4.88], [5.21, 6.56], [7.07, 8.44], [8.94, 10.25]];
export const LOW: Pt[] = [[12.95, 14.28], [14.77, 16.11], [16.62, 17.93]];
export const REAR: Pt[] = [[18.44, 19.77], [20.13, 20.78]];
export const HIGH_Y: Pt = [1.89, 2.82];
export const LOW_Y: Pt = [1.25, 2.17];
export const REAR_Y: Pt = [1.8, 2.72];
/** The one double door a side, its sill, head and the leaves' windows. */
export const DOOR: Pt = [11.06, 12.65];
export const DOOR_Y = [0.52, 2.86, 1.43, 2.61] as const;
/** The bogies: the motor bogie behind the cab, 2.1 m between its axles, wheels of 840 mm. */
export const PIVOT = 4.32;
const HALF = 1.05, R = 0.42;

// ---------------------------------------------------------------------------
// lettering

type Glyph = ReadonlyArray<readonly Pt[]>;
/** Round lower-case letters a unit tall to the ascender, and their widths. */
const ROUND: readonly Pt[] = [[0.24, 0], [0.08, 0.1], [0.02, 0.32], [0.08, 0.54], [0.24, 0.64], [0.4, 0.54], [0.46, 0.32], [0.4, 0.1], [0.24, 0]];
const GLYPHS: Record<string, readonly [number, Glyph]> = {
  C: [0.62, [[[0.6, 0.86], [0.46, 0.98], [0.26, 0.98], [0.08, 0.8], [0.02, 0.5], [0.08, 0.2], [0.26, 0.02], [0.46, 0.02], [0.6, 0.14]], [[0.2, 1.24], [0.34, 1.1], [0.48, 1.24]]]],
  S: [0.56, [[[0.5, 0.82], [0.4, 0.98], [0.16, 0.98], [0.04, 0.82], [0.08, 0.62], [0.42, 0.42], [0.5, 0.2], [0.4, 0.02], [0.14, 0.02], [0.02, 0.18]]]],
  R: [0.56, [[[0.06, 0], [0.06, 0.98], [0.36, 0.98], [0.5, 0.86], [0.5, 0.62], [0.36, 0.48], [0.06, 0.48]], [[0.28, 0.48], [0.54, 0]]]],
  F: [0.5, [[[0.06, 0], [0.06, 0.98], [0.5, 0.98]], [[0.06, 0.52], [0.42, 0.52]]]],
  x: [0.46, [[[0.03, 0], [0.43, 0.64]], [[0.43, 0], [0.03, 0.64]]]],
  e: [0.5, [[[0.03, 0.34], [0.45, 0.34], [0.42, 0.54], [0.24, 0.64], [0.08, 0.54], [0.02, 0.32], [0.08, 0.1], [0.26, 0], [0.43, 0.09]]]],
  "\u00e9": [0.5, [[[0.03, 0.34], [0.45, 0.34], [0.42, 0.54], [0.24, 0.64], [0.08, 0.54], [0.02, 0.32], [0.08, 0.1], [0.26, 0], [0.43, 0.09]], [[0.2, 0.8], [0.34, 0.98]]]],
  g: [0.5, [ROUND, [[0.46, 0.64], [0.46, -0.1], [0.36, -0.25], [0.1, -0.24]]]],
  i: [0.16, [[[0.08, 0], [0.08, 0.64]], [[0.08, 0.8], [0.08, 0.92]]]],
  o: [0.5, [ROUND]],
  h: [0.48, [[[0.05, 0], [0.05, 1]], [[0.05, 0.48], [0.2, 0.64], [0.36, 0.6], [0.43, 0.44], [0.43, 0]]]],
  a: [0.5, [ROUND, [[0.46, 0.64], [0.46, 0]]]],
  "\u00e1": [0.5, [ROUND, [[0.46, 0.64], [0.46, 0]], [[0.2, 0.8], [0.34, 0.98]]]],
  r: [0.32, [[[0.05, 0], [0.05, 0.64]], [[0.05, 0.42], [0.16, 0.6], [0.32, 0.62]]]],
  k: [0.46, [[[0.05, 0], [0.05, 1]], [[0.42, 0.64], [0.05, 0.26]], [[0.18, 0.4], [0.45, 0]]]],
  s: [0.42, [[[0.37, 0.54], [0.22, 0.64], [0.06, 0.56], [0.06, 0.42], [0.34, 0.26], [0.37, 0.1], [0.22, 0], [0.03, 0.09]]]],
  d: [0.5, [ROUND, [[0.46, 0], [0.46, 1]]]],
  y: [0.46, [[[0.02, 0.64], [0.24, 0]], [[0.44, 0.64], [0.18, -0.2], [0.04, -0.22]]]],
  " ": [0.26, []],
};
/** A word's strokes, its left end at u 0 and its foot at v 0, `h` tall; triangles in (u, v), and its width. */
export function word(text: string, h: number, w: number, narrow = 1): { tris: Pt[]; width: number } {
  const out: Pt[] = [];
  let u = 0;
  for (const ch of text) {
    const [adv, g] = GLYPHS[ch]!;
    out.push(...bars(g.map((p) => p.map((q): Pt => [u + q[0] * h * narrow, q[1] * h])), w));
    u += (adv + 0.13) * h * narrow;
  }
  return { tris: out, width: u - 0.13 * h * narrow };
}

// ---------------------------------------------------------------------------
// the sides

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
/** Half width of the upright side at height y. */
const wall = (y: number): number => (y <= BODY.Y ? BODY.W : BODY.W * (1 - ((1 - BODY.lean) * (y - BODY.Y)) / (BODY.S - BODY.Y)));

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, first: boolean): void {
  /** Triangles [d, y] laid on the side. */
  const lay = (mat: string, tris: readonly Pt[], proud = 0.004): void => m.facets(mat, tris.map((p): Vec3 => [X(p[0]), p[1], s * (wall(p[1]) + proud)]), [0, 0, s]);
  /** Triangles [u, v] read from the left, whose left end as read stands at d. */
  const read = (mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void => lay(mat, tris.map((t): Pt => [d - s * e * t[0], y + t[1]]), proud);
  /** The end of the span d0..d1 where reading begins. */
  const start = (d0: number, d1: number): number => (s * e > 0 ? d1 : d0);
  const company = (d0: number, d1: number): void => m.scope("company", () => {
    const d = start(d0, d1);
    read("navy", bars(CD_MARK.map((p) => p.map((q): Pt => [0.29 + q[0] * 1.14, 0.17 + q[1] * 1.14])), CD_STROKE * 1.1), d, 1.17);
    read("navy", word("Cesk\u00e9 dr\u00e1hy", 0.2, 0.026).tris, d - s * e * 0.74, 1.25);
  });
  const name = (d0: number, d1: number): void => m.scope("name", () => {
    const d = start(d0, d1), a = word("Regio", 0.24, 0.036, 1.2), b = word("Shark", 0.3, 0.05, 1.25);
    read("nameBlue", a.tris, d - s * e * 0.08, 1.24);
    // the fin on the R
    read("nameBlue", fan([[0.0, 0.42], [0.2, 0.235], [0.09, 0.235]]), d, 1.22, 0.007);
    read("navy", b.tris, d - s * e * (0.08 + a.width + 0.05), 1.23);
  });
  // the railway's name beside the cab on the one side, the train's on the other, at the joint the other way round
  if (s * e > 0) { name(6.36, 8.4); company(18.3, 20.45); } else { company(6.5, 8.6); name(18.46, 20.5); }
  m.scope("seam", () => {
    lay("seam", fan(rect(JOIN - 0.012, JOIN + 0.012, 1.03, BODY.S)), 0.005);
    // the service door's outline and its lock behind the seam, the joint beside the gangway
    for (const d of [20.95]) lay("seam", fan(rect(d - 0.006, d + 0.006, 1.03, BODY.S)), 0.005);
  });
  if (first) m.scope("first class", () => lay("yellow", fan(rect(4.01, 6.76, 2.95, 3.04))));
  m.scope("side display", () => {
    lay("recess", fan(rect(14.02, 15.06, 2.75, 2.95)));
    read("displayLit", fan(rect(0.12, 0.62, 0.07, 0.13)), start(14.02, 15.06), 2.75, 0.008);
  });
  m.scope("data", () => {
    for (const d of [5.0, 10.4, 19.2]) lay("navy", fan(rect(d, d + 0.32, 1.09, 1.105)));
    for (const d of [6.5, 13.4, 19.0]) lay("logoWhite", fan(rect(d, d + 0.07, 0.86, 0.9)));
    read("logoWhite", strokeText("844 003-4", 0, 0, 0.07, 0.045, 0.014, false, 0.012).map((t): Pt => [t[0], t[1]]), start(10.1, 10.9), 0.88);
  });
  m.scope("door plates", () => {
    // the class and the signs on the leaves under their windows, white-framed
    const mid = (DOOR[0] + DOOR[1]) / 2;
    for (const c of [mid - 0.38, mid + 0.38]) {
      const plate = (y0: number, y1: number, hw: number): void => {
        lay("logoWhite", fan(rect(c - hw, c + hw, y0, y1)), 0.034);
        lay("navy", fan(rect(c - hw + 0.014, c + hw - 0.014, y0 + 0.014, y1 - 0.014)), 0.037);
      };
      plate(1.13, 1.38, 0.1);
      plate(0.79, 1.04, 0.1);
      if ((c - mid) * s * e > 0) read("logoWhite", strokeText("2", 0, 0, 0.16, 0.085, 0.01, false, 0.028).map((t): Pt => [t[0], t[1]]), c + s * e * 0.043, 1.175, 0.04);
      else read("logoWhite", [...bars([[[0, 0.09], [0.03, 0.03], [0.09, 0.03], [0.1, 0.1]], [[0.03, 0.17], [0.03, 0.09], [0.08, 0.09], [0.12, 0.02]]], 0.018)], c + s * e * 0.055, 1.165, 0.04);
      read("logoWhite", bars([[[0, 0], [0.12, 0], [0.12, 0.14], [0, 0.14]]], 0.016, true), c + s * e * 0.06, 0.845, 0.04);
      read("logoWhite", fan(rect(0.045, 0.075, 0.03, 0.11)), c + s * e * 0.06, 0.845, 0.04);
    }
  });
  m.scope("skirt grille", () => {
    // the cooler's air intake in the skirt behind the motor bogie
    lay("slot", fan(rect(6.92, 9.04, 0.59, 0.9)));
    for (let k = 0; k < 6; k++) lay("navy", fan(rect(6.94, 9.02, 0.602 + k * 0.05, 0.628 + k * 0.05)), 0.009);
    for (const d of [7.62, 8.33]) lay("navy", fan(rect(d - 0.02, d + 0.02, 0.59, 0.9)), 0.012);
    for (const d of [6.2, 9.4, 13.1, 14.7, 16.3, 17.9]) lay("seam", fan(rect(d - 0.005, d + 0.005, 0.52, 0.99)));
  });
  // the navy plate at the seam slanting down behind the first axle, its pipe
  m.scope("seam bracket", () => {
    const at = (p: Pt): [number, number] => [X(p[0]), p[1]];
    const poly: Pt[] = [[3.62, 1.01], [3.98, 1.01], [3.96, 0.6], [3.9, 0.52], [3.8, 0.52]], ring = poly.map(at);
    let sum = 0;
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!; sum += a[0] * b[1] - b[0] * a[1]; });
    extrude(m, "navy", "z", sum > 0 ? ring : ring.map((_, i) => ring[ring.length - 1 - i]!), side(s, 1.355, 1.425));
  });
}

// ---------------------------------------------------------------------------
// the roof

function roof(m: MeshBuilder, XB: At, b: SliceBody, X: At): void {
  const span = (a: number, c: number): [number, number] => [Math.min(X(a), X(c)), Math.max(X(a), X(c))];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => { const [a, c] = span(d0, d1); block(m, mat, a, c, y0, y1, z0, z1); };
  /** A low cover with sloped edges and ends. */
  const cover = (mat: string, d0: number, d1: number, y1: number, hw: number, ends = 0.18): void => {
    const [a, c] = span(d0, d1), low = BODY.C - 0.1;
    const ring = (w: number, y: number): Ring => [[-w, low], [w, low], [w - 0.02, y - 0.03], [w - 0.1, y], [-w + 0.1, y], [-w + 0.02, y - 0.03]];
    m.sweep(mat, "x", ring(hw - 0.06, BODY.C - 0.02), a, ring(hw, y1), a + ends);
    m.sweep(mat, "x", ring(hw, y1), a + ends, ring(hw, y1), c - ends);
    m.sweep(mat, "x", ring(hw, y1), c - ends, ring(hw - 0.06, BODY.C - 0.02), c);
  };
  const L = CAR_END;
  m.scope("roof lines", () => {
    for (const s of [1, -1]) {
      // the long joint between the roof's flank and its middle, the cross joints of its panels
      crownPane(m, b, XB, s, "groove", [0.02, L - JOIN - 0.02], [1.085, 1.1], 0.005);
      for (const d of [6.75, 11.05, 14.9, 18.1]) crownPane(m, b, XB, s, "groove", [d - JOIN - 0.007, d - JOIN + 0.007], [0.0, 1.08], 0.004);
      crownPane(m, b, XB, s, "seam", [0.0, 0.024], [0.0, 1.405], 0.006);
      // the small dark panel at the roof's edge over the door
      crownPane(m, b, XB, s, "roofPanel", [11.6 - JOIN, 12.3 - JOIN], [1.3, 1.395], 0.006);
    }
  });
  m.scope("roof boxes", () => {
    // the horn's and the aerials' low box behind the seam
    cover("navy", 5.0, 7.45, BODY.C + 0.124, 0.42, 0.35);
    for (let k = 0; k < 5; k++) cube("slot", 5.6 + k * 0.26, 5.72 + k * 0.26, BODY.C + 0.11, BODY.C + 0.13, -0.28, 0.28);
    // the engine's cooler let flush into the roof ahead of the exhaust, its grille and two fans
    cube("slot", 7.85, 9.6, BODY.C - 0.03, BODY.C + 0.008, -0.42, 0.42);
    for (let k = 1; k < 8; k++) cube("roofRib", 7.85 + k * 0.218, 7.88 + k * 0.218, BODY.C, BODY.C + 0.016, -0.42, 0.42);
    // the air conditioning over the low floor, its fans and grille
    cover("navy", 12.0, 16.0, BODY.C + 0.085, 0.52, 0.6);
    for (const d of [13.0, 13.75]) { m.prism("slot", ngon(16, 0.3, 0, X(d), 0), BODY.C + 0.075, BODY.C + 0.093); m.prism("roofRib", ngon(8, 0.09, 0, X(d), 0), BODY.C + 0.093, BODY.C + 0.102); }
    for (let k = 0; k < 6; k++) cube("slot", 14.3 + k * 0.17, 14.4 + k * 0.17, BODY.C + 0.075, BODY.C + 0.092, -0.36, 0.36);
  });
}

// ---------------------------------------------------------------------------
// under the floor

function underfloor(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("underfloor", () => {
    // the power pack under the high floor, the shallow pan under the low one: their undersides show below the skirt
    const pan = (d0: number, d1: number, y: number): void => {
      const ring: Ring = [[-1.12, y], [1.12, y], [1.33, y + 0.1], [1.33, BODY.B + 0.004], [-1.33, BODY.B + 0.004], [-1.33, y + 0.1]];
      m.sweep("under", "x", ring, Math.min(X(d0), X(d1)), ring, Math.max(X(d0), X(d1)));
    };
    pan(6.1, 10.7, 0.3);
    // it ends ahead of the place where a car on its own keeps its inner bogie
    pan(10.95, 17.1, 0.34);
    for (const s of [1, -1]) {
      for (const [a, c] of [[6.35, 7.5], [7.75, 9.2], [9.45, 10.5]] as const) cube("underGrey", a, c, 0.36, 0.47, ...side(s, 1.24, 1.345));
      for (const [a, c] of [[11.2, 12.5], [13.2, 14.9], [15.3, 16.9]] as const) cube("underGrey", a, c, 0.42, 0.48, ...side(s, 1.24, 1.342));
    }
    // the floor over the bogies
    cube("under", JOIN + 0.02, 6.05, 1.03, 1.07, -1.4, 1.4);
    cube("under", 17.15, CAR_END - 0.02, 1.03, 1.07, -1.4, 1.4);
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, b: SliceBody, XB: At, rear: boolean): void {
  const X: At = (d) => XB(d - JOIN), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, !rear)); });
  m.scope("roof", () => roof(m, XB, b, X));
  underfloor(m, X);
}

// ---------------------------------------------------------------------------
// the bogies

function wheelset(m: MeshBuilder, x: number): void {
  const N = 20, ay = R; // a corner of the wheel stands on the rail
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -1.0, axle, 1.0);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, R, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(16, R * 0.82, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "wheel", "z", ngon(10, 0.13, 0, x, ay), side(s, 0.818, 0.86));
    }
  });
}

/** A bogie at xc: `motor` with its gear, the sand boxes and the brakes ahead of and behind the wheels; else the joint's, with two air springs a side for each car. */
function bogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const ay = R * Math.cos(Math.PI / 20), top = 0.84;
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side beam: over the axle boxes at its ends, dropped between them
      const hi: readonly Pt[] = [[0, 0.63], [0.4, 0.63], [0.62, top], [HALF + 0.3, top]], lo: readonly Pt[] = [[HALF + 0.3, top - 0.14], [HALF - 0.28, top - 0.17], [0.5, 0.36], [0, 0.36]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]), xa = xc + k * HALF;
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.96, 1.16));
        // the axle box with its cover, its arm to the frame, the spring over it, the upright damper outside
        extrude(m, "bogieLight", "z", ngon(12, 0.17, 0, xa, ay), side(s, 0.87, 1.19));
        extrude(m, "steel", "z", ngon(12, 0.115, 0, xa, ay), side(s, 1.19, 1.225));
        const arm: Array<[number, number]> = [[xa - k * 0.08, ay - 0.11], [xa - k * 0.08, ay + 0.1], [xc + k * 0.42, 0.56], [xc + k * 0.42, 0.4]];
        extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 1.0, 1.12));
        m.prism("rubberSpring", ngon(10, 0.12, 0, xa, s * 1.06), ay + 0.13, top - 0.1, false);
        const xd = xa + k * 0.25;
        m.rod("damper", [xd, 0.42, s * 1.2], [xd, 0.8, s * 1.2], 0.045, 8);
        m.rod("damperDark", [xd, 0.6, s * 1.2], [xd, 0.93, s * 1.2], 0.055, 8);
        block(m, "bogieLight", Math.min(xa, xd + k * 0.03), Math.max(xa, xd + k * 0.03), 0.33, 0.42, ...side(s, 1.06, 1.24));
        // the brake's calliper between the wheels
        block(m, "caseDark", xa - k * 0.56 - 0.07, xa - k * 0.56 + 0.07, 0.26, 0.58, ...side(s, 0.58, 0.92));
        if (motor) m.scope("sand box", () => {
          // the grey sand boxes beyond the wheels with their covers and pipes: the front one tall under the skirt's end, the rear one low
          const a = xc + k * (k > 0 ? 1.63 : 1.5), c = xc + k * (k > 0 ? 1.98 : 1.68), y0 = k > 0 ? 0.35 : 0.44, y1 = k > 0 ? 0.95 : 0.8;
          block(m, "caseGrey", Math.min(a, c), Math.max(a, c), y0, y1, ...side(s, 0.86, 1.3));
          block(m, "bogieLight", (a + c) / 2 - 0.1, (a + c) / 2 + 0.1, y0 + 0.16, y1 - 0.14, ...side(s, 1.3, 1.318));
          block(m, "plateWhite", (a + c) / 2 - 0.04, (a + c) / 2 + 0.04, y1 - 0.12, y1 - 0.05, ...side(s, 1.3, 1.315));
          m.rod("bogieFrame", [(a + c) / 2, y0 + 0.02, s * 0.95], [xa + k * 0.47, 0.12, s * 0.75], 0.022, 6);
          block(m, "bogieFrame", Math.min(xa + k * 0.28, a + k * 0.02), Math.max(xa + k * 0.28, a + k * 0.02), top - 0.12, top, ...side(s, 0.96, 1.14));
        });
      }
      // the air springs carrying the body, the yaw damper along the beam between its brackets
      for (const x of motor ? [0] : [-0.42, 0.42]) m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(14, q, 0, xc + x, s * 1.06);
        m.loft("rubberSpring", at(0.2), 0.63, at(0.25), 0.72, false);
        m.loft("rubberSpring", at(0.25), 0.72, at(0.21), 0.83, false);
        m.prism("steel", at(0.24), 0.83, 1.035);
      });
      m.rod("damper", [xc - 0.6, 0.5, s * 1.245], [xc + 0.02, 0.5, s * 1.245], 0.055, 8);
      m.rod("steel", [xc + 0.02, 0.5, s * 1.245], [xc + 0.42, 0.5, s * 1.245], 0.03, 8);
      block(m, "bogieLight", xc + 0.38, xc + 0.5, 0.4, 0.62, ...side(s, 1.14, 1.29));
      block(m, "bogieLight", xc - 0.7, xc - 0.56, 0.44, 1.029, ...side(s, 1.14, 1.29));
      m.rod("hose", [xc + 0.62, 0.86, s * 1.18], [xc + 0.86, 0.6, s * 1.24], 0.018, 5);
      m.rod("hose", [xc - 0.62, 0.86, s * 1.18], [xc - 0.86, 0.6, s * 1.24], 0.018, 5);
    }
    for (const x of [-0.28, 0.28]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.38, 0.6, -0.96, 0.96);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (HALF + 0.25) - 0.04, xc + k * (HALF + 0.25) + 0.04, top - 0.12, top - 0.02, -0.96, 0.96);
    // the gear and the brake cylinders fill the frame, so that no daylight shows under the floor
    block(m, "caseDark", xc - 0.6, xc + 0.6, 0.56, 0.95, -0.72, 0.72);
  });
  if (motor) m.scope("final drives", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.27, 0, xc + k * (HALF - 0.1), 0.45); m.sweep("caseDark", "z", c, -0.26, c, 0.26); } });
}
/** The bogies behind the cabs, and a lone car's own at its inner end. */
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, true); }
/** The trailing Jacobs bogie under the joint. */
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, false); }
