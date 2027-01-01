// The class 472 / 473 cars behind the cab face (db472Nose.ts): the double doors with their narrow windows, the
// framed windows and their bars, the cab door between two long handrails, the grille behind it, the step board,
// the marks, the roof's ventilators, the sloped equipment casing, the inner ends and the bogies with the
// current collectors' beams.
//
// Places along the cars from the photographs: the square-on 473 015 (rail cleaning car; a projective fit over
// 21 edges, 1.3 px) for the middle car, 472 001 (30 edges, 0.5 px) for the end car, scaled to the published
// lengths (assets/db-472/SOURCES.md). d is metres behind the tip on the end car, behind the body's front end
// on the middle car.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { openable, plugMove } from "./doors.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { line, oval, rect, rounded } from "./atWestbahnKissPaint.ts";
import { DB472_BODY, DB472_ROOF, frontNumber } from "./db472Nose.ts";

type At = (d: number) => number;
type Band = readonly [number, number, string];

const { W, B, C } = DB472_BODY;
/** The bodies' inner ends, from the tip and from the middle car's own front end. */
export const END_BODY = 22.84, MID_BODY = 18.54;
/** The doors' middles and the leaf's width, sill and head. */
export const DB472_END_DOORS: readonly number[] = [4.785, 9.92, 15.06, 20.195];
export const DB472_MID_DOORS: readonly number[] = [2.64, 9.27, 15.9];
export const LEAF = 0.8;
export const DOOR_Y: Pt = [1.166, 3.18];
export const LEAF_GLASS = { y: [2.0, 2.93] as Pt, w: 0.46 } as const;
/** The windows over their frames: sill, head, half width, and their middles. */
export const DB472_WINDOWS: Pt = [2.03, 2.92];
const HALF = 0.575;
const END_MIDDLES: readonly number[] = [2.946, 6.62, 8.09, 11.755, 13.225, 16.89, 18.36, 21.88];
const MID_MIDDLES: readonly number[] = [0.981, 4.43, 5.955, 7.48, 11.06, 12.585, 14.11, 17.559];
export const END_WINDOWS: readonly Pt[] = END_MIDDLES.map((c): Pt => [c - HALF, c + HALF]);
export const MID_WINDOWS: readonly Pt[] = MID_MIDDLES.map((c): Pt => [c - HALF, c + HALF]);
/** The windows that open have a bar under their upper third; on the restored 472 062 the others are one pane. */
const END_BARS: readonly number[] = [0, 3, 4, 7], MID_BARS: readonly number[] = [0, 2, 5, 7];
/** The bogies. */
export const END_BOGIES: Pt = [2.95, 19.14], MID_BOGIES: Pt = [2.95, 15.59];
/** The step board along the doors. */
const END_BOARD: Pt = [3.31, 21.89], MID_BOARD: Pt = [1.06, 17.48];
/** The blue window band's front edge on the original end car, behind the cab door and the grille. */
export const BAND_FROM = 2.25;

/** A convex polygon [d, y] flat on side s, `proud` off it. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number): void {
  tris(m, X, s, mat, p.slice(1, -1).flatMap((q, i): Pt[] => [p[0]!, q, p[i + 2]!]), proud);
}
function tris(m: MeshBuilder, X: At, s: number, mat: string, t: readonly Pt[], proud: number): void {
  m.facets(mat, t.map(([d, y]): Vec3 => [X(d), y, s * (W + proud)]), [0, 0, s]);
}
/** Text read from outside, its left end at d, `dir` the way it runs along d. */
function letter(m: MeshBuilder, X: At, s: number, dir: number, mat: string, text: string, d: number, y: number, h: number, w: number, k: number, proud = 0.005): void {
  tris(m, X, s, mat, strokeText(text, 0, 0, h, w, w * 0.25, false, h * k).map(([u, v]): Pt => [d + dir * u, y + v]), proud);
}
const width = (text: string, w: number): number => text.length * w * 1.25 - w * 0.25;
/** A box standing on side s from `a` to `b` off the side's plane. */
function on(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, a: number, b: number): void {
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, ...side(s, W + a, W + b));
}

/** One leaf of a double door in place of the kit's: its paint by height, the narrow window, the black meeting edge and the handle. */
export const doorOf = (bands: (end: boolean) => readonly Band[]) => (m: MeshBuilder, body: { length: number }, X: At, s: number, d0: number, d1: number, i: number): boolean => {
  const first = i % 2 === 0, out = first ? -1 : 1, [y0, y1] = DOOR_Y, k = 0.014, edge = first ? d1 : d0;
  const paint = bands(body.length > 20);
  m.scope("outline", () => {
    flat(m, X, s, "rubberB", rect(d0, d1, y0, y0 + k), 0.004);
    flat(m, X, s, "rubberB", rect(d0, d1, y1 - k, y1), 0.004);
    flat(m, X, s, "rubberB", first ? rect(d0, d0 + k, y0 + k, y1 - k) : rect(d1 - k, d1, y0 + k, y1 - k), 0.004);
    flat(m, X, s, "rubberB", first ? rect(d1 - k, d1, y0 + k, y1 - k) : rect(d0, d0 + k, y0 + k, y1 - k), 0.004);
  });
  openable(m, (mm, open) => mm.moved(plugMove(open, s, out * (X(d1) - X(d0))), () => {
    const a = d0 + 0.012, e = d1 - 0.012, c = (d0 + d1) / 2, w = LEAF_GLASS.w / 2, lo = y0 + 0.012, hi = y1 - 0.012;
    mm.scope("leaf", () => {
      for (const [b0, b1, mat] of paint) {
        const [p, q] = [Math.max(lo, b0), Math.min(hi, b1)];
        if (q > p + 1e-6) flat(mm, X, s, mat, rect(a, e, p, q), 0.009);
      }
      const z0 = s * (W - 0.02), z1 = s * (W + 0.009), dx = Math.sign(X(1) - X(0));
      mm.facets("lining", [[a, lo], [e, lo], [e, hi], [a, lo], [e, hi], [a, hi]].map((p): Vec3 => [X(p[0]!), p[1]!, z0]), [0, 0, -s]);
      const rim = (p: Pt, q: Pt, n: Vec3): void => mm.facets("rubberB", [[X(p[0]), p[1], z0], [X(q[0]), q[1], z0], [X(q[0]), q[1], z1], [X(p[0]), p[1], z0], [X(q[0]), q[1], z1], [X(p[0]), p[1], z1]], n);
      rim([a, lo], [e, lo], [0, -1, 0]); rim([a, hi], [e, hi], [0, 1, 0]); rim([a, lo], [a, hi], [-dx, 0, 0]); rim([e, lo], [e, hi], [dx, 0, 0]);
      // the rubber down the meeting edge
      flat(mm, X, s, "rubberB", first ? rect(e - 0.035, e, lo, hi) : rect(a, a + 0.035, lo, hi), 0.012);
    });
    mm.scope("glass", () => {
      flat(mm, X, s, "doorRim", rounded(c - w, c + w, LEAF_GLASS.y[0], LEAF_GLASS.y[1], 0.13), 0.012);
      flat(mm, X, s, "glass", rounded(c - w + 0.03, c + w - 0.03, LEAF_GLASS.y[0] + 0.03, LEAF_GLASS.y[1] - 0.03, 0.1), 0.016);
    });
    mm.scope("handle", () => {
      const h0 = first ? edge - 0.135 : edge + 0.055;
      on(mm, X, s, "chrome", h0, h0 + 0.08, 1.74, 2.06, 0.01, 0.018);
      on(mm, X, s, "lining", h0 + 0.025, h0 + 0.055, 1.82, 1.98, 0.0185, 0.024);
    });
  }));
  return true;
};

/** What the sides carry; `dir` the way text runs along d on side s. */
function sides(m: MeshBuilder, X: At, s: number, end: boolean, dir: number, red: boolean, number: string): void {
  const wins = end ? END_WINDOWS : MID_WINDOWS, doors = end ? DB472_END_DOORS : DB472_MID_DOORS;
  m.scope("window bars", () => wins.forEach(([a, b], i) => {
    if (red || (end ? END_BARS : MID_BARS).includes(i)) on(m, X, s, "frameAl", a + 0.03, b - 0.03, 2.565, 2.612, 0.011, 0.02);
  }));
  m.scope("door heads", () => doors.forEach((d) => on(m, X, s, red ? "steelC" : "line", d - LEAF - 0.06, d + LEAF + 0.06, 3.184, 3.2, -0.01, 0.022)));
  // the small ribbed vent over each group of windows
  m.scope("vents", () => {
    for (const d of end ? [7.355, 12.49, 17.625] : [5.19, 13.35]) {
      on(m, X, s, red ? "ventPad" : "frameAl", d - 0.035, d + 0.035, 2.95, 3.17, -0.005, 0.012);
      for (let k = 0; k < 6; k++) on(m, X, s, red ? "ventRib" : "line", d - 0.03, d + 0.03, 2.965 + k * 0.034, 2.977 + k * 0.034, 0.0121, 0.016);
    }
  });
  m.scope("step board", () => {
    const [a, b] = end ? END_BOARD : MID_BOARD;
    on(m, X, s, "board", a, b, 1.075, 1.15, -0.02, 0.036);
    for (let d = a + 0.8; d < b; d += 2.57) on(m, X, s, "under", d - 0.03, d + 0.03, 1.02, 1.075, -0.005, 0.03);
  });
  m.scope("numbers", () => {
    const w = 0.052, h = 0.095, half = width(number, w) / 2;
    letter(m, X, s, dir, "ink", number, (end ? 2.85 : 0.98) - dir * half, red ? 1.18 : 1.68, h, w, 0.14);
  });
  if (red && end) m.scope("lettering", () => {
    // the round S and "Bahn Hamburg" under the first window
    const l = dir > 0 ? 2.38 : 3.5, y = 1.72;
    flat(m, X, s, "sGreen", oval([l + dir * 0.1, y + 0.045], 0.1, 0.1, 14), 0.005);
    tris(m, X, s, "dbWhite", strokeText("S", -0.05, -0.065, 0.13, 0.1, 0, false, 0.032).map(([u, v]): Pt => [l + dir * (0.1 + u), y + 0.045 + v]), 0.009);
    letter(m, X, s, dir, "dbWhite", "Bahn Hamburg", l + dir * 0.235, y, 0.09, 0.05, 0.15);
  });
  if (!end) return;
  m.scope("cab door", () => {
    const o = rounded(0.94, 1.62, 1.29, 3.15, 0.1);
    for (const p of line([...o, o[0]!], 0.014)) flat(m, X, s, "seam", p, 0.004);
    flat(m, X, s, "frameAl", rounded(1.07, 1.45, 2.14, 3.06, 0.11), 0.005);
    flat(m, X, s, "glass", rounded(1.1, 1.42, 2.17, 3.03, 0.085), 0.009);
    on(m, X, s, "chrome", 1.0, 1.03, 1.86, 2.04, 0.0, 0.03);
  });
  // the open step hanging under the cab door, ahead of the wheel
  m.scope("step", () => {
    for (const d of [0.93, 1.21]) on(m, X, s, "steelD", d - 0.014, d + 0.014, 0.56, B + 0.02, -0.09, -0.05);
    on(m, X, s, "steelD", 0.9, 1.24, 0.535, 0.56, -0.16, -0.03);
  });
  m.scope("handrails", () => {
    for (const d of [0.87, 1.71]) {
      m.rod("chrome", [X(d), 1.32, s * (W + 0.018)], [X(d), 2.6, s * (W + 0.018)], 0.016, 6);
      for (const y of [1.335, 2.585]) on(m, X, s, "chrome", d - 0.02, d + 0.02, y - 0.015, y + 0.015, -0.005, 0.016);
    }
  });
  m.scope("grille", () => {
    if (!red) {
      // painted over in the body's beige: a lid's outline
      const o = rect(1.88, 2.19, 2.02, 3.13);
      for (const p of line([...o, o[0]!], 0.01)) flat(m, X, s, "seam", p, 0.004);
      return;
    }
    flat(m, X, s, "louvre", rect(1.88, 2.19, 2.02, 3.13), 0.004);
    for (let k = 0; k < 6; k++) on(m, X, s, "louvreRib", 1.905 + k * 0.05, 1.925 + k * 0.05, 2.04, 3.11, 0.0041, 0.012);
  });
  m.scope("foot marks", () => flat(m, X, s, "grille", rect(1.0, 1.09, 0.94, 1.05), 0.004));
}

/** The blue band's front corners rounded off in beige (the original end car). */
function bandCorners(m: MeshBuilder, X: At, s: number, y: Pt): void {
  const r = 0.12, a = BAND_FROM;
  for (const [yc, k] of [[y[0], 1], [y[1], -1]] as Pt[]) {
    const arc = Array.from({ length: 5 }, (_, i): Pt => { const t = (i / 4) * (Math.PI / 2); return [a + r - r * Math.sin(t), yc + k * (r - r * Math.cos(t))]; });
    for (let i = 0; i + 1 < arc.length; i++) tris(m, X, s, "body", [[a, yc], arc[i]!, arc[i + 1]!], 0.003);
  }
}

function roof(m: MeshBuilder, X: At, end: boolean, red: boolean): void {
  // mushroom ventilators along the crown
  if (red) for (const d of end ? [5.2, 8.75, 11.2, 14.85, 18.4] : [1.8, 5.2, 9.27, 13.3, 16.7]) m.scope("roof lid", () => {
    const [x0, x1] = [X(d) - 0.27, X(d) + 0.27];
    block(m, "roofLid", x0, x1, C - 0.05, C + 0.022, -0.38, 0.38);
    block(m, "vent", x0 + 0.04, x1 - 0.04, C + 0.022, C + 0.036, -0.34, 0.34);
  });
  for (const d of red ? (end ? [1.95] : []) : end ? [1.9, 2.95, 5.2, 8.75, 11.2, 14.85, 18.4, 21.4] : [1.3, 4.0, 6.6, 9.27, 11.9, 14.5, 17.2]) m.scope("ventilator", () => {
    m.prism("vent", ngon(10, 0.11, 0, X(d), 0), C - 0.03, C + 0.05);
    m.loft("vent", ngon(12, 0.23, 0, X(d), 0), C + 0.05, ngon(12, 0.17, 0, X(d), 0), C + 0.09);
    m.facets("vent", ngon(12, 0.23, 0, X(d), 0).flatMap((p, i, a): Vec3[] => { const q = a[(i + 1) % a.length]!; return [[X(d), C + 0.05, 0], [p[0], C + 0.05, p[1]], [q[0], C + 0.05, q[1]]]; }), [0, -1, 0]);
  });
  if (!end) return;
  m.scope("aerial", () => { m.rod(red ? "dbWhite" : "under", [X(1.15), C - 0.02, 0.18], [X(1.15), C + (red ? 0.19 : 0.1), 0.18], 0.035, 8); });
  // the first batch's two ventilation hoods over the cab (472 528)
  if (red) for (const s of [1, -1]) m.scope("cab hood", () => {
    const [x0, x1] = [Math.min(X(1.35), X(2.45)), Math.max(X(1.35), X(2.45))];
    const q: Pt[] = [[s * 0.68, 3.66], [s * 1.04, 3.58], [s * 1.02, 3.73], [s * 0.68, 3.79]];
    m.sweep("roofG", "x", q, x0, q, x1);
  });
}

/** The equipment casing between the bogies, its sides sloping inward in lidded panels, and the pipes at its ends. */
function casing(m: MeshBuilder, X: At, end: boolean): void {
  const [a, b] = end ? [5.15, 17.4] : [5.05, 13.5], lean = 0.75, lo = 0.34, top = B - 0.003, z0 = 1.42, z1 = 1.08;
  const xa = X(a), xb = X(b), k = Math.sign(xb - xa);
  m.scope("casing", () => {
    // a wedge at both ends: long at the top, short at the bottom
    const upper: Pt[] = [[xa, -z0], [xb, -z0], [xb, z0], [xa, z0]], lower: Pt[] = [[xa + k * lean, -z1], [xb - k * lean, -z1], [xb - k * lean, z1], [xa + k * lean, z1]];
    const u = k > 0 ? [...upper].reverse() : upper, l = k > 0 ? [...lower].reverse() : lower;
    m.loft("casing", l, lo, u, top);
    m.facets("casing", [0, 1, 2, 0, 2, 3].map((i): Vec3 => [l[i]![0], lo, l[i]![1]]), [0, -1, 0]);
  });
  const n = end ? 9 : 6, from = a + lean + 0.12, step = (b - a - 2 * lean - 0.24) / n;
  // the skirt's edge is cut a little higher over the casing
  m.scope("skirt cut", () => { for (const s of [1, -1]) on(m, X, s, "casing", a - 0.1, b + 0.1, B - 0.002, B + 0.055, -0.01, 0.005); });
  m.scope("lids", () => {
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const hole = i === n - 2, e = (z0 - z1) / (top - lo), at = (y: number, q: number): number => s * (z1 + (y - lo) * e + q);
      const quad = (mat: string, d0: number, d1: number, y0: number, y1: number, q: number): void => m.facets(mat, [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]].map((p): Vec3 => [X(p[0]!), p[1]!, at(p[1]!, q)]), [0, -e, s]);
      const d0 = from + i * step, d1 = d0 + step;
      // a dark joint between the lids, one bay open
      quad("under", d1 - 0.012, d1 + 0.012, lo + 0.02, top - 0.03, 0.004);
      if (hole) quad("under", d0 + 0.2, d1 - 0.2, lo + 0.05, top - 0.06, 0.006);
      else quad("casingLid", d0 + 0.05, d1 - 0.05, lo + 0.05, top - 0.07, 0.004);
    }
  });
}

/** An inner end: on the red cars a window into the next car; conduits down both sides and the hanging jumper cables. */
function innerEnd(m: MeshBuilder, x: number, e: number, red: boolean): void {
  // the end wall in the body's paint (473 015 and its neighbours), a hair inside the body's outline
  const half: Pt[] = [[W - 0.004, B + 0.004], [W - 0.004, DB472_BODY.S], ...DB472_ROOF.map(([z, y]): Pt => [z - 0.004, y - 0.004])];
  const wall: Pt[] = [...half, [0, C - 0.004], ...Array.from({ length: half.length }, (_, i): Pt => { const q = half[half.length - 1 - i]!; return [-q[0], q[1]]; })];
  m.scope("end wall", () => m.sweep("endPaint", "x", wall, Math.min(x - e * 0.02, x + e * 0.006), wall, Math.max(x - e * 0.02, x + e * 0.006)));
  const box = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(x + e * a, x + e * b), Math.max(x + e * a, x + e * b), y0, y1, z0, z1);
  m.scope("inner end", () => {
    if (red) {
      box("rubberB", -0.01, 0.014, 1.9, 2.9, -0.47, 0.47);
      box("glass", -0.005, 0.02, 1.95, 2.85, -0.42, 0.42);
    }
    for (const s of [1, -1]) {
      box("endDark", -0.01, 0.07, 0.95, 3.35, ...side(s, 0.9, 1.12));
      box("box", 0, 0.1, 1.35, 1.6, ...side(s, 0.62, 0.86));
      // the cable hangs to the joint's middle
      const p = Array.from({ length: 5 }, (_, k): Vec3 => { const t = k / 4; return [x + e * (0.06 + 0.17 * t), 1.4 - 0.72 * Math.sin((t * Math.PI) / 2), s * 0.74]; });
      for (let k = 0; k + 1 < p.length; k++) m.rod("hose", p[k]!, p[k + 1]!, 0.028, 5);
    }
  });
}

/** Everything the bodies carry besides the kit's own; X takes d as in the tables above. */
export function carFittings(m: MeshBuilder, X: At, end: boolean, red: boolean, number: string, band: Pt): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    sides(m, X, s, end, -e * s, red, number);
    if (end && !red) bandCorners(m, X, s, band);
  });
  m.scope("roof equipment", () => roof(m, X, end, red));
  m.scope("underfloor", () => casing(m, X, end));
  innerEnd(m, X(end ? END_BODY : MID_BODY), -e, red);
  if (end) frontNumber(m, X, red, number);
  else innerEnd(m, X(0), e, red);
}

// ---------------------------------------------------------------------------
// the bogies, from the square-on photograph: heavy square axle boxes, the frame's side beam dropping into a deep
// trough between them, the bolster's rubber springs over it, the collector's red beam hung outside its middle

const AXLE = 1.25, R = 0.425, N = 20;
const AXLE_Y = R * Math.cos(Math.PI / N);
const wheelRing = (r: number, x: number): Pt[] => Array.from({ length: N }, (_, i): Pt => { const t = ((i + 0.5) / N) * 2 * Math.PI - Math.PI / 2; return [x + r * Math.cos(t), AXLE_Y + r * Math.sin(t)]; });

export function db472Bogie(m: MeshBuilder, xc: number): void {
  for (const w of [-1, 1]) {
    const x = xc + w * AXLE;
    m.scope("wheelset", () => {
      const q = ngon(8, 0.085, 0, x, AXLE_Y);
      m.sweep("wheelDisc", "z", q, -0.9, q, 0.9);
      for (const s of [1, -1]) {
        m.sweep("tread", "z", wheelRing(R, x), side(s, 0.665, 0.8)[0], wheelRing(R, x), side(s, 0.665, 0.8)[1]);
        const d = wheelRing(0.3, x);
        m.sweep("wheelDisc", "z", d, side(s, 0.8, 0.815)[0], d, side(s, 0.8, 0.815)[1]);
      }
    });
    for (const s of [1, -1]) m.scope("axle box", () => {
      const q: Pt[] = [[x - 0.19, 0.29], [x + 0.19, 0.29], [x + 0.21, 0.36], [x + 0.17, 0.58], [x - 0.17, 0.58], [x - 0.21, 0.36]];
      m.sweep("axleBox", "z", q, side(s, 0.88, 1.17)[0], q, side(s, 0.88, 1.17)[1]);
      m.rod("boxLid", [x, AXLE_Y, s * 1.17], [x, AXLE_Y, s * 1.2], 0.11, 10);
      // the rubber springs between the box and the beam over it
      for (const k of [-0.1, 0.1]) m.rod("rubberS", [x + k, 0.58, s * 1.02], [x + k, 0.645, s * 1.02], 0.075, 8);
      // the brake's hanger outboard of the wheel
      block(m, "bogieF", x + w * 0.45 - 0.03, x + w * 0.45 + 0.03, 0.27, 0.72, ...side(s, 0.7, 0.92));
      block(m, "rubberS", x + w * 0.445 - 0.045, x + w * 0.445 - 0.005 + (w > 0 ? 0 : 0.095), 0.3, 0.5, ...side(s, 0.68, 0.79));
    });
  }
  m.scope("frame", () => {
    const top = 0.77;
    for (const s of [1, -1]) {
      const [z0, z1] = side(s, 0.9, 1.1);
      // the side beam from end to end in convex pieces: thin over the boxes, deep between them
      const cells: Array<[number, number, number, number]> = [[-1.72, -0.98, 0.645, 0.645], [-0.98, -0.45, 0.645, 0.3], [-0.45, 0.45, 0.3, 0.3], [0.45, 0.98, 0.3, 0.645], [0.98, 1.72, 0.645, 0.645]];
      for (const [a, b, ya, yb] of cells) m.sweep("bogieF", "z", [[xc + a, ya], [xc + b, yb], [xc + b, top], [xc + a, top]], z0, [[xc + a, ya], [xc + b, yb], [xc + b, top], [xc + a, top]], z1);
      block(m, "bogieF", xc - 0.45, xc + 0.45, 0.27, 0.3, ...side(s, 0.86, 1.15));
      // the bolster's spring and the upright damper beside it
      m.rod("rubberS", [xc, top, s * 1.0], [xc, B + 0.03, s * 1.0], 0.22, 12);
      m.rod("damperG", [xc + 0.5, 0.42, s * 1.16], [xc + 0.5, 0.84, s * 1.16], 0.04, 7);
      m.rod("damperG", [xc - 0.72, 0.68, s * 1.16], [xc - 0.3, 0.68, s * 1.16], 0.085, 8);
    }
    block(m, "bogieF", xc - 0.28, xc + 0.28, 0.32, 0.74, -0.899, 0.899);
    for (const w of [-1, 1]) {
      block(m, "bogieF", Math.min(xc + w * 1.66, xc + w * 1.74), Math.max(xc + w * 1.66, xc + w * 1.74), 0.66, 0.76, -0.899, 0.899);
      const q = ngon(10, 0.25, 0, xc + w * 0.66, 0.45);
      m.sweep("box", "z", q, -0.55, q, 0.55);
    }
  });
  // third rail: the insulated red beam on the bogie's side and the shoe's arm reaching out to the rail's side
  for (const s of [1, -1]) m.scope("collector shoe", () => {
    block(m, "bogieF", xc - 0.2, xc + 0.2, 0.46, 0.56, ...side(s, 1.1, 1.24));
    block(m, "shoeRed", xc - 0.27, xc + 0.27, 0.43, 0.63, ...side(s, 1.24, 1.38));
    block(m, "steelC", xc - 0.07, xc + 0.02, 0.34, 0.5, ...side(s, 1.3805, 1.41));
    block(m, "steelD", xc - 0.16, xc + 0.16, 0.24, 0.3, ...side(s, 1.34, 1.52));
    m.rod("steelD", [xc - 0.06, 0.45, s * 1.37], [xc - 0.06, 0.29, s * 1.45], 0.025, 6);
    for (let k = 0; k < 4; k++) m.rod("hose", [xc + 0.27 + 0.09 * k, 0.5 - 0.11 * Math.sin((k * Math.PI) / 4), s * 1.26], [xc + 0.36 + 0.09 * k, 0.5 - 0.11 * Math.sin(((k + 1) * Math.PI) / 4), s * 1.26], 0.018, 5);
  });
}
