// The sides, roofs and running gear of the CD 470 set (emu470.ts), from the photographs listed in
// assets/cd-470/SOURCES.md. Places along a car are source metres `x` behind the buffer faces of its +X
// end on the 24.5 m drawing (emuClassicKit.ts CarFrame), read off by a one-dimensional projective fit
// over the five equal windows and the car's two ends: the car's left side (the viewer's right of the face) from the grey and blue set,
// its right one from the green set, both in Ceska Trebova in 2010. The two sides agree within 0.15 m, and both put
// the first passenger door 0.85 m further back than the vlakosimdb drawing:
//   doors 7.25..8.75 and 16.47..17.97; windows 8.99 + i x 1.528, 1.19 wide; tall window 5.9..6.36 (right 5.67..6.35)
//   machine doors 3.82..5.43 (right 2.83..4.46) with two louvres of 17 slats; lockers x 2.41..3.0 and 1.95..3.15 (left)
//   cab door 1.2..1.94, its window 1.25..1.57; floor ramps 5.6..6.44 and 18.2..18.95
//   the cant from y 3.3 to the gutter at 3.78 ribbed from behind the cab to x 21.5, plain over the machine
//   doors, with slotted grids at 5.6 and 16.5; a dark louvre at the inner end, x 21.9..23.66

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sectionHalf, type Box, type Coach, type Pt, type Volume } from "./csdCoachParts.ts";
import { bOf, sb, type CarFrame, type PxBox } from "./emuClassicKit.ts";
import { coil } from "./cd163.ts";
import { insulator } from "./emuParts.ts";
import { sideLine, sidePaint, type SideSkin } from "./tgvFace.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** One side of a car: its coach, body, skin (d = source x) and side s. */
export interface Flank { c: Coach; v: Volume; F: CarFrame; k: SideSkin; s: number }

export function flank(c: Coach, v: Volume, F: CarFrame, s: number): Flank {
  const kinks = [...new Set(v.section.map((p) => p[1]))].sort((a, b) => a - b);
  return { c, v, F, s, k: { X: (x) => c.X(bOf(F, x)), hw: (y) => sectionHalf(v.section, y), kinks } };
}
/** A box from source x and heights to the coach builder's. */
export const bx = (F: CarFrame, x0: number, x1: number, y0: number, y1: number): Box => ({ x0: bOf(F, x1), x1: bOf(F, x0), y0, y1 });

/**
 * Horizontal slats over x0..x1 between y0 and y1: each a leaf leaning out at its foot, its underside and
 * the gap below it dark. `mat` names a slat's paint by its height.
 */
export function slats(f: Flank, x0: number, x1: number, y0: number, y1: number, n: number, fill: number, proud: number, mat: (y: number) => string, ends = true): void {
  const m = f.c.m, X = f.k.X, P = (x: number, y: number, o: number): Vec3 => [X(x), y, f.s * (f.k.hw(y) + o)];
  const pitch = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const top = y1 - i * pitch, foot = top - pitch * fill, next = top - pitch;
    m.facets(mat((top + foot) / 2), [P(x0, foot, proud), P(x1, foot, proud), P(x1, top, 0.006), P(x0, foot, proud), P(x1, top, 0.006), P(x0, top, 0.006)], [0, 0.2, f.s]);
    m.facets("louvreSlat", [P(x0, foot, proud), P(x1, foot, proud), P(x1, foot, 0.005), P(x0, foot, proud), P(x1, foot, 0.005), P(x0, foot, 0.005)], [0, -1, 0]);
    m.facets("louvreSlat", [P(x0, next, 0.005), P(x1, next, 0.005), P(x1, foot, 0.005), P(x0, next, 0.005), P(x1, foot, 0.005), P(x0, foot, 0.005)], [0, 0, f.s]);
    if (ends) for (const [x, e] of [[x0, 1], [x1, -1]] as Pt[]) m.facets(mat((top + foot) / 2), [P(x, foot, proud), P(x, top, 0.006), P(x, foot, 0.004)], [e, 0, 0]);
  }
}

/** A panel's seam. */
const outline = (f: Flank, x0: number, x1: number, y0: number, y1: number, mat = "seamGreen"): void =>
  sideLine(f.c.m, f.k, f.s, mat, [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]], 0.016, 0.0045);

/** The CSD emblem of 1991: the letters in a rounded frame, centred at x. */
export function csdEmblem(f: Flank, mat: string, x: number, y: number, h: number): void {
  const w = h * 0.95, r = h * 0.2, t = h * 0.045;
  const X = f.k.X(x), Z = f.s * (f.k.hw(y) + 0.006);
  const at = ([u, v]: Pt): Vec3 => [X + f.s * u, y + v, Z];
  const ring: Pt[] = [[w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r], [-w / 2 + r, -h / 2]];
  const inner = ring.map(([a, b]): Pt => [a * (1 - (2 * t) / w), b * (1 - (2 * t) / h)]);
  const tris: Vec3[] = [];
  ring.forEach((p, i) => { const j = (i + 1) % ring.length; tris.push(at(p), at(ring[j]!), at(inner[j]!), at(p), at(inner[j]!), at(inner[i]!)); });
  const cw = w * 0.25;
  tris.push(...strokeText("\u010cSD", -w * 0.405, -h * 0.24, h * 0.44, cw, cw * 0.12, false, h * 0.06).map((p): Vec3 => at(p)));
  f.c.m.facets(mat, tris, [0, 0, f.s]);
}

// --- the motor car's sides ----------------------------------------------------------------------

/** The passenger doors (native boxes, 0.1 m a pixel, at their photographed places) and their leaves' windows. */
export const DOORS_470: Array<[PxBox, PxBox[]]> = ([72.5, 164.7] as number[]).map((x): [PxBox, PxBox[]] => [[x, 33.8, x + 15, 55], [[x + 2, 37, x + 5.8, 48.5], [x + 9.2, 37, x + 13, 48.5]]]);
/** The window row by side (-1 the car's left, with the lockers): the tall window behind the machine room, five saloon windows, a narrow and a square one. */
export const windows470 = (s: number): PxBox[] => [
  s < 0 ? [59, 29.5, 63.6, 40] : [56.7, 29.5, 63.5, 40],
  ...Array.from({ length: 5 }, (_, i): PxBox => [89.9 + 15.28 * i, 36, 101.8 + 15.28 * i, 47]),
  [186, 28.8, 192.8, 38.6], [197, 28.8, 209, 38.6],
];

/** Everything on side s but the opening doors. */
export function motorSide(f: Flank, number: string): void {
  const { c, v, F, k, s } = f, m = c.m;
  // the driver's-side lockers stand on the car's left (-Z, on the viewer's right of the face)
  const lockers = s < 0;
  m.scope("cab paint", () => {
    // the front's yellow field runs back under the band to a slanted edge ahead of the cab door
    sidePaint(m, k, s, "yellow", [[0.672, 1.41], [0.95, 1.41], [1.158, 2.704], [0.672, 2.704]], 0.004);
    sideLine(m, k, s, "seamGreen", [[0.68, 0.92], [0.68, 1.41]], 0.012, 0.0055);
    sideLine(m, k, s, "seamYellow", [[0.68, 1.41], [0.68, 3.29]], 0.012, 0.0055);
    sideLine(m, k, s, "seamGreen", [[0.69, 3.31], [0.69, 4.09]], 0.016, 0.0055);
  });
  m.scope("cab door", () => {
    c.door(v, s, bx(F, 1.19, 1.94, 0.95, 3.2), "bands", { seam: 0.022 });
    c.window(v, s, bx(F, 1.25, 1.58, 2.33, 3.1), { frame: "rubber", fw: 0.035, round: 0.07 });
    // handrails either side of the driver's door and the step wells under it
    if (lockers) for (const x of [1.2, 1.9]) c.handrail(v, s, bOf(F, x), 1.12, 2.35);
    else c.handrail(v, s, bOf(F, 1.88), 1.12, 1.95);
    for (const [a, b] of [[0.76, 0.98], [1.28, 1.76]] as Pt[]) c.sidePanel(v, "seam", s, bx(F, a, b, 0.985, 1.09), 0.0125, 0.01);
  });
  m.scope("mirror", () => {
    const x = k.X(1.47);
    m.rod("steel", [x, 3.16, s * 1.49], [x, 3.16, s * 1.53], 0.014, 5);
    m.sweep("mirror", "z", ngon(8, 0.115, Math.PI / 8, 0, 0).map(([a, b]): Pt => [x + a * 0.75, 3.03 + b * 1.35]), s > 0 ? 1.518 : -1.548, ngon(8, 0.115, Math.PI / 8, 0, 0).map(([a, b]): Pt => [x + a * 0.75, 3.03 + b * 1.35]), s > 0 ? 1.548 : -1.518);
  });
  m.scope("lockers", () => {
    if (lockers) {
      outline(f, 2.41, 3.0, 1.75, 3.1);
      outline(f, 1.99, 3.15, 1.22, 1.69);
      for (const x of [2.32, 2.78]) c.sidePanel(v, "seam", s, bx(F, x, x + 0.045, 1.33, 1.6), 0.005, 0.01);
      outline(f, 23.02, 24.15, 1.05, 3.2);
    } else outline(f, 22.3, 23.24, 1.05, 3.12);
    const [a, b] = lockers ? [3.82, 5.43] : [2.83, 4.46];
    outline(f, a!, b!, 1.2, 3.24);
    sideLine(m, k, s, "seamGreen", [[(a! + b!) / 2, 1.2], [(a! + b!) / 2, 3.24]], 0.012, 0.0045);
    // the sill's seam along the machine room
    sideLine(m, k, s, "seamGreen", [[b!, 1.2], [5.6, 1.2]], 0.01, 0.0045);
  });
  m.scope("louvres", () => {
    const paint = (y: number): string => (y > 2.7 ? "yellow" : "green");
    m.scope("louvre 1", () => m.scope("panel", () => {
      const x = lockers ? 4.07 : 3.08;
      for (const o of [0, 0.62]) slats(f, x + o, x + o + 0.51, 1.95, 2.97, 17, 0.62, 0.02, paint);
    }));
    m.scope("louvre 2", () => m.scope("panel", () => slats(f, 21.15, lockers ? 22.15 : 21.7, 2.2, 3.12, 12, 0.6, 0.02, paint)));
  });
  m.scope("cant louvres", () => {
    const green = (): string => "darkGreen";
    const rib = (a: number, b: number): void => slats(f, a, b, 3.35, 3.755, 5, 0.8, 0.026, green, false);
    const grid = (a: number, b: number): void => slats(f, a, b, 3.36, 3.74, 5, 0.42, 0.028, green);
    const plain: Pt = lockers ? [3.72, 5.41] : [2.83, 4.44];
    rib(1.95, plain[0]);
    for (const x of plain) sideLine(m, k, s, "seamGreen", [[x, 3.31], [x, 3.76]], 0.012, 0.0045);
    const holes: Pt[] = lockers ? [[5.55, 5.95], [16.5, 17.05]] : [[8.0, 8.4], [16.5, 17.05]];
    let from = plain[1] + 0.03;
    for (const [a, b] of holes) {
      if (a - from > 0.2) rib(from, a - 0.02);
      grid(a, b);
      from = b + 0.02;
    }
    rib(from, 21.5);
    if (lockers) slats(f, 1.2, 1.74, 3.5, 3.73, 4, 0.4, 0.02, green);
  });
  m.scope("inner end louvre", () => {
    sidePaint(m, k, s, "louvreSlat", [[21.9, 3.34], [23.66, 3.34], [23.66, 3.76], [21.9, 3.76]], 0.004);
    slats(f, 21.95, 22.76, 3.36, 3.75, 6, 0.35, 0.03, () => "darkGreen");
    slats(f, 22.82, 23.61, 3.36, 3.75, 6, 0.35, 0.03, () => "darkGreen");
  });
  m.scope("gutter", () => {
    const X = k.X, r: Pt[] = [[1.385, 3.765], [1.425, 3.765], [1.425, 3.785], [1.385, 3.8]];
    const ring = r.map(([z, y]): Pt => [s * z, y]);
    m.sweep("seamGreen", "x", ring, X(24.2), ring, X(0.72));
  });
  // the underframe's dark edge below the light skirt
  m.scope("sole bar", () => sidePaint(m, k, s, "underSkirt", [[6.5, 0.31], [18.15, 0.31], [17.95, 0.5], [6.3, 0.5]], 0.004));
  m.scope("door rails", () => { for (const [d] of DOORS_470) c.sidePanel(v, "seam", s, bx(F, d[0] / 10 - 0.05, d[2] / 10 + 0.05, 2.635, 2.675), 0.02, 0.03); });
  m.scope("emblem", () => csdEmblem(f, "logoRed", lockers ? 3.42 : 5.0, 2.98, 0.42));
  m.scope("running number", () => c.numeral(v, s, number, bOf(F, 11.7), 0.63, 0.15, 0.006, "letteringDark"));
}

// --- the roofs ----------------------------------------------------------------------------------

/** The motor car's roof gear but the pantographs: the walkway, the resistor cages, the bus bar and the raised inner end. */
export function motorRoof(m: MeshBuilder, X: (x: number) => number): void {
  const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, X(x1), X(x0), y0, y1, z0, z1);
  // the inner end rises to the double-deck trailers' roof: a smooth hood over the car's own section
  m.scope("raised roof", () => {
    type S = [x: number, foot: number, edge: number, crown: number];
    const st: S[] = [[21.4, 3.99, 4.03, 4.07], [21.75, 3.87, 4.32, 4.4], [22.1, 3.79, 4.5, 4.61], [22.5, 3.79, 4.58, 4.7], [24.27, 3.79, 4.58, 4.7]];
    const ring = ([x, a, b, h]: S): Vec3[] => {
      const w = a > 3.95 ? 0.85 : a > 3.85 ? 1.24 : 1.392;
      const half: Pt[] = [[w, a], [Math.min(w - 0.03, 0.82 + (4.58 - b) * 0.25), b], [0.6, h]];
      return [...half.map(([z, y]): Vec3 => [X(x), y, z]), ...half.map(([z, y]): Vec3 => [X(x), y, -z]).reverse()];
    };
    for (let i = 0; i + 1 < st.length; i++) {
      const [p, q] = [ring(st[i]!), ring(st[i + 1]!)];
      for (let j = 0; j < 5; j++) m.facets("roofGrey", [p[j]!, p[j + 1]!, q[j + 1]!, p[j]!, q[j + 1]!, q[j]!], [1, 1, j < 2 ? 1 : j > 2 ? -1 : 0]);
    }
    const end = ring(st[st.length - 1]!);
    for (let i = 1; i + 1 < end.length; i++) m.facets("roofGrey", [end[0]!, end[i]!, end[i + 1]!], [-1, 0, 0]);
  });
  m.scope("roof plate", () => box("roofGrey", 1.6, 21.3, 4.0, 4.16, -0.5, 0.5));
  m.scope("roof box", () => {
    // two cages of brake resistors, dark behind their light frames
    for (const x of [5.55, 6.85]) {
      box("cabBlack", x + 0.03, x + 1.22, 4.085, 4.43, -0.57, 0.57);
      for (const z of [-0.585, 0.585]) {
        for (const y of [4.1, 4.42]) box("roofFrame", x, x + 1.25, y, y + 0.04, z - 0.025, z + 0.025);
        for (const o of [0, 0.4, 0.8, 1.2]) box("roofFrame", x + o, x + o + 0.05, 4.05, 4.42, z - 0.024, z + 0.024);
      }
      for (const o of [0, 1.2]) box("roofFrame", x + o, x + o + 0.05, 4.42, 4.459, -0.56, 0.56);
    }
  });
  m.scope("high voltage gear", () => {
    // the bus bar joining the pantographs, on insulators, and the main switch behind the cab's pantograph
    const xs = [4.3, 8.5, 12, 15.5, 18.9];
    for (const x of xs) insulator(m, X(x), 0.36, 4.15, 4.44, 1);
    m.rod("couplingSteel", [X(4.3), 4.45, 0.36], [X(5.3), 4.5, 0.36], 0.018, 5);
    m.rod("couplingSteel", [X(5.3), 4.5, 0.36], [X(8.5), 4.5, 0.36], 0.018, 5);
    m.rod("couplingSteel", [X(8.5), 4.5, 0.36], [X(8.7), 4.45, 0.36], 0.018, 5);
    m.rod("couplingSteel", [X(8.6), 4.45, 0.36], [X(18.9), 4.45, 0.36], 0.018, 5);
    m.rod("roofFrame", [X(4.35), 4.3, -0.2], [X(5.15), 4.3, -0.2], 0.09, 8);
    for (const x of [4.45, 5.05]) box("cabBlack", x - 0.05, x + 0.05, 4.15, 4.25, -0.28, -0.12);
    box("roofFrame", 9.6, 10.3, 4.15, 4.27, -0.4, 0.1);
    box("cabBlack", 12.4, 12.8, 4.15, 4.24, -0.35, -0.05);
  });
  m.scope("horns", () => { for (const z of [-0.42, -0.24]) { m.rod("couplingSteel", [X(0.95), 4.17, z], [X(1.35), 4.17, z], 0.045, 7); box("couplingSteel", 1.1, 1.16, 4.05, 4.15, z - 0.02, z + 0.02); } });
}

/** The trailer's ribbed roof with its slotted grids. */
export function trailerRoof(m: MeshBuilder, X: (x: number) => number, section: Pt[]): void {
  const hw = (y: number): number => sectionHalf(section, y);
  m.scope("ribs", () => {
    for (const s of [-1, 1]) {
      for (const y of [4.27, 4.36, 4.45, 4.54]) m.facets("roofRib", rib(X, s, hw, y), [0, 0.5, s]);
    }
  });
  m.scope("grids", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[0.75, 1.65], [2.75, 3.45], [21.05, 21.75], [22.85, 23.75]] as Pt[]) {
      const P = (x: number, y: number, o: number): Vec3 => [X(x), y + o * 0.6, s * (hw(y) + o)];
      const quad = (mat: string, y0: number, y1: number, o: number): void => m.facets(mat, [P(a, y0, o), P(b, y0, o), P(b, y1, o), P(a, y0, o), P(b, y1, o), P(a, y1, o)], [0, 0.6, s]);
      quad("louvreSlat", 4.25, 4.57, 0.012);
      for (let i = 0; i < 5; i++) quad("roofGrey", 4.265 + i * 0.062, 4.291 + i * 0.062, 0.017);
    }
  });
}
function rib(X: (x: number) => number, s: number, hw: (y: number) => number, y: number): Vec3[] {
  const P = (x: number, yy: number): Vec3 => [X(x), yy + 0.004, s * (hw(yy) + 0.005)];
  const [a, b, h] = [0.35, 24.15, 0.018];
  return [P(a, y), P(b, y), P(b, y + h), P(a, y), P(b, y + h), P(a, y + h)];
}

// --- the running gear -----------------------------------------------------------------------------

/** A beam seen from the side, between a lower and an upper line at the same x, from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: Array<[x: number, lo: number, hi: number]>, z0: number, z1: number): void {
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [xa, la, ha] = rows[i]!, [xb, lb, hb] = rows[i + 1]!;
    for (const [z, n] of [[z0, -1], [z1, 1]] as Pt[]) quad([xa, la, z], [xb, lb, z], [xb, hb, z], [xa, ha, z], [0, 0, n]);
    quad([xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad([xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  for (const [r, n] of [[rows[0]!, -1], [rows[rows.length - 1]!, 1]] as Array<[[number, number, number], number]>) quad([r[0], r[1], z0], [r[0], r[2], z0], [r[0], r[2], z1], [r[0], r[1], z1], [n, 0, 0]);
}

/**
 * A bogie at Factory x, 2.4 m between axles on wheels of radius r: a side frame dropped between the
 * axles, coil springs on the axle boxes' wings, the brake cylinders' drums over the outer ends, a long
 * damper low along the outside, hangers and pipes, and a dark mass of motors and floor behind it all.
 */
export function bogie470(c: Coach, x: number, r: number, motor: boolean): void {
  const m = c.m, wb = 1.2, ay = r * Math.cos(Math.PI / 24), top = 0.882;
  m.bogie(() => {
    for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, r));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const Z = (a: number, b: number): [number, number] => side(s, a, b);
        beam(m, "bogieFrame", [[x - 1.74, 0.62, 0.78], [x - 1.62, 0.58, 0.82], [x - 0.74, 0.58, 0.82], [x - 0.46, 0.27, 0.62], [x + 0.46, 0.27, 0.62], [x + 0.74, 0.58, 0.82], [x + 1.62, 0.58, 0.82], [x + 1.74, 0.62, 0.78]], ...Z(0.9, 1.1));
        for (const d of [-wb, wb]) {
          const X = x + d, o = Math.sign(d);
          block(m, "bogieFrame", X - 0.17, X + 0.17, ay - 0.16, ay + 0.17, ...Z(0.83, 1.12));
          const cap = ngon(8, 0.125, Math.PI / 8, X, ay), [a, b] = Z(1.115, 1.19);
          m.sweep("bogieLight", "z", cap, a, cap, b);
          block(m, "bogieFrame", X - 0.42, X + 0.42, ay - 0.22, ay - 0.13, ...Z(0.92, 1.11));
          for (const e of [-1, 1]) coil(m, "spring", X + e * 0.29, s * 1.02, ay - 0.135, 0.585, 0.095, 1, 5);
          // the brake cylinder's drum, lying along the car over the bogie's end, and the block hanger inside the wheel
          const drum = ngon(8, 0.13, Math.PI / 8, s * 1.13, 0.74);
          m.sweep("bogieLight", "x", drum, X + o * 0.12, drum, X + o * 0.5);
          block(m, "bogieFrame", X - o * (r + 0.1) - 0.05, X - o * (r + 0.1) + 0.05, 0.24, 0.7, ...Z(0.655, 0.86));
          m.rod("rubber", [X + o * 0.1, 0.86, s * 1.18], [X + o * 0.02, 0.5, s * 1.2], 0.014, 4);
        }
        // the air spring on the dropped middle, the damper, two hangers and the pipe along the frame
        m.slab("rubber", ngon(8, 0.2, 0, x, s * 0.99).map(([a, z]): Vec3 => [a, 0.61, z]), [0, 0.2, 0]);
        block(m, "bogieFrame", x - 0.36, x + 0.36, 0.8, top, ...Z(0.7, 1.2));
        m.rod("bogieLight", [x - 0.62, 0.42, s * 1.2], [x + 0.2, 0.45, s * 1.2], 0.055, 8);
        m.rod("couplingSteel", [x + 0.2, 0.45, s * 1.2], [x + 0.66, 0.465, s * 1.2], 0.032, 6);
        for (const u of [-0.66, 0.68]) block(m, "bogieFrame", x + u - 0.05, x + u + 0.05, 0.38, u < 0 ? top : 0.6, ...Z(1.1, 1.23));
        block(m, "bogieLight", x + 0.42, x + 0.53, 0.5, top, ...Z(1.1, 1.16));
        m.rod("bogieLight", [x - 1.7, 0.85, s * 1.03], [x + 1.7, 0.85, s * 1.03], 0.022, 5);
      }
      block(m, "bogieFrame", x - 0.4, x + 0.4, 0.3, top - 0.01, -0.92, 0.92);
      for (const e of [-1, 1]) block(m, "bogieFrame", x + e * 1.7 - 0.05, x + e * 1.7 + 0.05, 0.6, 0.77, -0.95, 0.95);
    });
    m.scope(motor ? "traction motors" : "brake gear", () => {
      for (const e of [-1, 1]) block(m, "motor", x + e * 0.72 - 0.31, x + e * 0.72 + 0.31, motor ? 0.2 : 0.3, 0.8, -0.6, 0.6);
      block(m, "motor", x - 1.64, x + 1.64, 0.62, 0.87, -0.63, 0.63);
    });
  });
}

/** What hangs at the ends beside the bogies: floor frames, the cab door's ladders, tanks and boxes; `at` source x. */
export function underframe(c: Coach, F: CarFrame, parts: Array<{ x0: number; x1: number; y0: number; mat: string; z: number }>): void {
  for (const p of parts) for (const s of [-1, 1]) {
    const ring: Pt[] = ([[0.35, p.y0], [p.z - 0.05, p.y0], [p.z, p.y0 + 0.05], [p.z, 0.888], [0.35, 0.888]] as Pt[]).map(([z, y]): Pt => [s * z, y]);
    c.m.sweep(p.mat, "x", ring, c.X(bOf(F, p.x1)), ring, c.X(bOf(F, p.x0)));
  }
}

/** The ladder under the cab door on side s. */
export function ladder(m: MeshBuilder, x: number, s: number): void {
  for (const d of [-0.26, 0.26]) block(m, "ploughGrey", x + d - 0.02, x + d + 0.02, 0.4, 0.895, ...side(s, 1.34, 1.4));
  for (const y of [0.4, 0.68]) block(m, "stepYellow", x - 0.24, x + 0.24, y, y + 0.03, ...side(s, 1.3, 1.45));
}
/** The native box of a trailer's or motor car's opening. */
export const nativeBox = (F: CarFrame) => (b: PxBox): Box => sb(F, b);
