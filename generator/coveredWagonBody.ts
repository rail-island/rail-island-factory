// What the bodies of the covered freight wagons (coveredWagon.ts) are put together from: the
// roof sheet with its seams, riveted posts, the ventilation shutters with their forked rods,
// braces, end fittings, grated platforms and the painted signs. Closed solids but for the paint.
//
// A side is laid out in u (x = s * u on side s), as in openWagonKit.ts. Metres, +X forward,
// +Y up. See docs/models/wagons.md.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { sideRod } from "./coveredWagonGear.ts";
import { areaSign, bentRod, boxSign, hatPost, line, order, outline, sideBlock, sidePoly, sideText, smallText, table } from "./openWagonKit.ts";

/** A block at end e, x0..x1 out from the middle. */
export function endBlock(m: MeshBuilder, mat: string, e: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, ...order(e * x0, e * x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
}

/** The head of a rivet on a sheet, a small lozenge at c facing along `n` (the x or the z axis). */
export function rivet(m: MeshBuilder, mat: string, c: Vec3, n: Vec3, r = 0.017): void {
  const ax = n[0] !== 0, [x, z] = [c[0] + n[0] * 0.004, c[2] + n[2] * 0.004];
  const P = (a: number, b: number): Vec3 => (ax ? [x, c[1] + b * r, z + a * r] : [x + a * r, c[1] + b * r, z]);
  m.facets(mat, [P(1, 0), P(0, 1), P(-1, 0), P(1, 0), P(-1, 0), P(0, -1)], n);
}

/** A column of `n` rivets on side s at u, from y0 to y1. */
export function rivets(m: MeshBuilder, mat: string, s: number, z: number, u: number, y0: number, y1: number, n: number): void {
  for (let i = 0; i < n; i++) rivet(m, mat, [s * u, y0 + ((y1 - y0) * i) / (n - 1), s * z], [0, 0, s]);
}

/**
 * A roof sheet from x0 to x1 over the line (z, y) from one eave to the other, `t` thick: its
 * top, its underside over the eaves (unless `under` is false: a band lying on another sheet) and
 * its edges as one closed shell sharing every corner.
 */
export function roofSheet(m: MeshBuilder, mat: string, top: Ring, t: number, x0: number, x1: number, under = true): void {
  const in1 = top.map(([z, y]): [number, number] => [z * (1 - t / 2.2), y - t]);
  const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < top.length; i++) {
    const [a, b, c, d] = [top[i]!, top[i + 1]!, in1[i + 1]!, in1[i]!];
    const n: Vec3 = [0, Math.abs(b[0] - a[0]), ((b[1] - a[1]) * -1) * Math.sign(b[0] - a[0])];
    q([x0, a[1], a[0]], [x0, b[1], b[0]], [x1, b[1], b[0]], [x1, a[1], a[0]], n);
    if (under) q([x0, d[1], d[0]], [x0, c[1], c[0]], [x1, c[1], c[0]], [x1, d[1], d[0]], [0, -n[1], -n[2]]);
    for (const [x, g] of [[x0, -1], [x1, 1]] as const) q([x, a[1], a[0]], [x, b[1], b[0]], [x, c[1], c[0]], [x, d[1], d[0]], [g, 0, 0]);
  }
  for (const i of [0, top.length - 1]) {
    const [a, b] = [top[i]!, in1[i]!];
    const out = i === 0 ? top[0]![0] - top[1]![0] : a[0] - top[i - 1]![0];
    q([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], [0, -0.2, Math.sign(out)]);
  }
}

/** The standing seam along the roof at a corner (z, y) of its line, leaning out along (nz, ny). */
export function roofSeam(m: MeshBuilder, mat: string, z: number, y: number, nz: number, ny: number, x0: number, x1: number, h = 0.022): void {
  const l = Math.hypot(nz, ny);
  const [a, b] = [nz / l, ny / l];
  const ring: Ring = [[z - b * 0.02 - a * 0.008, y + a * 0.02 - b * 0.008], [z + a * h, y + b * h], [z + b * 0.02 - a * 0.008, y - a * 0.02 - b * 0.008]];
  m.sweep(mat, "x", ring, x0, ring, x1);
}

/** A riveted post on side s at u from y0 to y1: its flange on the sheet at |z| = z, the pressed rib out to `d`, and rivets in both flanges. */
export function rivetedPost(m: MeshBuilder, mats: readonly [string, string], s: number, u: number, y0: number, y1: number, z: number, d: number, n: number): void {
  sideBlock(m, mats[0], s, u - 0.085, u + 0.085, y0, y1, z - 0.01, z + 0.008);
  hatPost(m, mats[0], s, u, y0 - 0.002, y1 + 0.002, z + 0.004, z + d, 0.085, 0.06);
  for (const g of [-1, 1]) rivets(m, mats[1], s, z + 0.008, u + g * 0.064, y0 + 0.14 + (g > 0 ? 0.07 : 0), y1 - 0.12, n);
}

/** A flat bar from (u0, y0) to (u1, y1) on side s, `w` wide and `t` thick, out from |z| = z. */
export function strip(m: MeshBuilder, mat: string, s: number, z: number, u0: number, y0: number, u1: number, y1: number, w: number, t: number): void {
  const l = Math.hypot(u1 - u0, y1 - y0), a = (-(y1 - y0) / l) * (w / 2), b = ((u1 - u0) / l) * (w / 2);
  sidePoly(m, mat, s, [[u0 + a, y0 + b], [u0 - a, y0 - b], [u1 - a, y1 - b], [u1 + a, y1 + b]], z, t);
}

/** A brace from (u0, y0) to (u1, y1) on side s: an angle section, its flat on the sheet and its leg standing out to `d`; `twin` adds the second leg. */
export function brace(m: MeshBuilder, mat: string, s: number, z: number, u0: number, y0: number, u1: number, y1: number, d: number, twin = false): void {
  const l = Math.hypot(u1 - u0, y1 - y0);
  const k = l / Math.abs(y1 - y0); // a level cut's width over the square one
  const bar = (a: number, b: number, z0: number, z1: number) => sidePoly(m, mat, s, [[u0 + a * k, y0], [u0 + b * k, y0], [u1 + b * k, y1], [u1 + a * k, y1]], z0, z1 - z0);
  bar(-0.045, 0.045, z - 0.005, z + 0.01);
  bar(-0.045, -0.032, z + 0.004, z + d);
  if (twin) bar(0.032, 0.045, z + 0.004, z + d);
}

/**
 * A ventilation shutter on side s about u: the pressed flap with its X between y0 and y1, the angle
 * over it, its two guides running on below, and the forked rod it is pushed up by with the
 * catch and handle at its foot.
 */
export function shutter(m: MeshBuilder, mats: readonly [string, string], s: number, z: number, u: number, half: number, y0: number, y1: number, foot: number): void {
  const [mat, edge] = mats;
  m.scope("ventilation shutter", () => {
    sideBlock(m, mat, s, u - half, u + half, y0, y1, z - 0.004, z + 0.022);
    for (const g of [-1, 1]) {
      // the X pressed into it
      strip(m, edge, s, z + 0.018, u - g * (half - 0.05), y0 + 0.045, u + g * (half - 0.05), y1 - 0.045, 0.03, g > 0 ? 0.015 : 0.013);
      // the guides
      sideBlock(m, edge, s, u + g * (half + 0.035) - 0.02, u + g * (half + 0.035) + 0.02, y0 - 0.62, y1 + 0.03, z - 0.004, z + 0.04);
    }
    outline(m, mats[1], s, z + 0.022, [[u - half + 0.025, y0 + 0.03], [u + half - 0.025, y0 + 0.03], [u + half - 0.025, y1 - 0.03], [u - half + 0.025, y1 - 0.03]], 0.014);
    sideBlock(m, edge, s, u - half - 0.06, u + half + 0.06, y1 + 0.028, y1 + 0.085, z - 0.004, z + 0.056);
    sideBlock(m, edge, s, u - half + 0.004, u + half - 0.004, y0 - 0.03, y0 + 0.002, z - 0.003, z + 0.046);
    // the forked rod
    const zr = z + 0.036, fork = y0 - 0.33;
    for (const g of [-1, 1]) sideRod(m, edge, s, [[u + g * 0.26, y0 - 0.02, zr], [u, fork, zr]], 0.014, 3);
    sideRod(m, edge, s, [[u, fork + 0.005, zr], [u, foot + 0.15, zr], [u - 0.012, foot, zr + 0.03], [u + 0.035, foot - 0.03, zr + 0.05]], 0.014, 3);
    sideBlock(m, edge, s, u - 0.05, u + 0.05, foot + 0.15, foot + 0.215, z - 0.002, z + 0.03);
    sideBlock(m, edge, s, u + 0.012, u + 0.045, foot + 0.13, foot + 0.235, z + 0.02, z + 0.055);
  });
}

/** A handrail on side s: a rod standing off the sheet between (u, y0) and (u, y1). */
export function handrail(m: MeshBuilder, mat: string, s: number, z: number, u: number, y0: number, y1: number, off = 0.07, r = 0.013): void {
  sideRod(m, mat, s, [[u, y0, z - 0.005], [u, y0, z + off], [u, y1, z + off], [u, y1, z - 0.005]], r, 4);
}

/** A rod standing off end e's wall at |x| = x through (y, z) points, its ends turned into the wall. */
export function endRail(m: MeshBuilder, mat: string, e: number, x: number, off: number, pts: ReadonlyArray<readonly [number, number]>, r = 0.013): void {
  const a = pts[0]!, b = pts[pts.length - 1]!;
  bentRod(m, mat, [[e * (x - 0.005), a[0], a[1]], ...pts.map(([y, z]): Vec3 => [e * (x + off), y, z]), [e * (x - 0.005), b[0], b[1]]], r, 4);
}

/** A grating from x0 to x1 and z0 to z1 (model coordinates), its top at y: a frame, `nx` bars across and `nz` along. */
export function grating(m: MeshBuilder, mats: readonly [string, string], x0: number, x1: number, z0: number, z1: number, y: number, h: number, nx: number, nz: number): void {
  const t = 0.025;
  for (const z of [z0, z1 - t]) block(m, mats[0], x0, x1, y - h, y, z, z + t);
  for (const x of [x0, x1 - t]) block(m, mats[0], x, x + t, y - h + 0.001, y - 0.001, z0 + t, z1 - t);
  for (let i = 1; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / (nx + 1);
    block(m, mats[1], x - 0.005, x + 0.005, y - 0.03, y - 0.004, z0 + t - 0.002, z1 - t + 0.002);
  }
  for (let i = 1; i <= nz; i++) {
    const z = z0 + ((z1 - z0) * i) / (nz + 1);
    block(m, mats[1], x0 + t - 0.002, x1 - t + 0.002, y - 0.027, y - 0.007, z - 0.005, z + 0.005);
  }
}

/** The lamp bracket on end e at (y, z): its plate and the red box a tail lamp hangs on. */
export function lampBracket(m: MeshBuilder, mat: string, e: number, x: number, y: number, z: number): void {
  endBlock(m, mat, e, x - 0.005, x + 0.02, y - 0.05, y + 0.05, z - 0.08, z + 0.08);
  endBlock(m, "signal", e, x + 0.015, x + 0.06, y - 0.045, y + 0.045, z - 0.055, z + 0.055);
}

// ---------------------------------------------------------------------------
// Painted signs

/** Text on end e's wall at |x| = x, read from outside: its left edge at v (across, left to right), its foot at y. */
export function endText(m: MeshBuilder, mat: string, e: number, x: number, v: number, y: number, text: string, h: number, w = h * 0.52): void {
  m.facets(mat, strokeText(text, -e * v, y, h, w, w * 0.24, e > 0, h * 0.14).map(([z, q]): Vec3 => [e * (x + 0.004), q, z]), [e, 0, 0]);
}

/** A painted frame on end e's wall, v0..v1 across as read from outside. */
export function endFrame(m: MeshBuilder, mat: string, e: number, x: number, v0: number, v1: number, y0: number, y1: number, t: number): void {
  const P = (v: number, y: number): Vec3 => [e * (x + 0.004), y, -e * v];
  const r = (a: number, b: number, c: number, d: number) => m.facets(mat, [P(a, c), P(b, c), P(b, d), P(a, c), P(b, d), P(a, d)], [e, 0, 0]);
  r(v0, v1, y0, y0 + t);
  r(v0, v1, y1 - t, y1);
  r(v0, v0 + t, y0 + t, y1 - t);
  r(v1 - t, v1, y0 + t, y1 - t);
}

/** The Czech capitals with a mark: the letter under it and the mark's strokes in a unit cell. */
const ACUTE: Ring = [[0.42, 1.12], [0.68, 1.3]];
const CARON: Ring = [[0.28, 1.3], [0.5, 1.12], [0.72, 1.3]];
const RING: Ring = [[0.34, 1.16], [0.66, 1.16], [0.5, 1.36], [0.34, 1.16]];
const MARKS: Record<string, Ring> = {
  "\u00c1": ACUTE, "\u00c9": ACUTE, "\u00cd": ACUTE, "\u00dd": ACUTE,
  "\u0158": CARON, "\u0160": CARON, "\u0164": CARON, "\u011a": CARON, "\u017d": CARON, "\u016e": RING,
};
/** The plain letter under each mark. */
const UNMARKED: Record<string, string> = {
  "\u00c1": "A", "\u00c9": "E", "\u00cd": "I", "\u00dd": "Y",
  "\u0158": "R", "\u0160": "S", "\u0164": "T", "\u011a": "E", "\u017d": "Z", "\u016e": "U",
};

/** The capitals with round strokes, each in few: polylines in a unit cell. */
const PLAIN_CAPS: Record<string, readonly Ring[]> = {
  O: [[[0.1, 0], [0.1, 1], [0.9, 1], [0.9, 0], [0.1, 0]]],
  D: [[[0.1, 0], [0.1, 1], [0.6, 1], [0.9, 0.7], [0.9, 0.3], [0.6, 0], [0.1, 0]]],
  U: [[[0.1, 1], [0.1, 0], [0.9, 0], [0.9, 1]]],
  P: [[[0.1, 0], [0.1, 1], [0.9, 1], [0.9, 0.48], [0.1, 0.48]]],
  R: [[[0.1, 0], [0.1, 1], [0.9, 1], [0.9, 0.48], [0.1, 0.48]], [[0.45, 0.48], [0.9, 0]]],
  S: [[[0.9, 1], [0.1, 1], [0.1, 0.52], [0.9, 0.52], [0.9, 0], [0.1, 0]]],
  J: [[[0.8, 1], [0.8, 0], [0.15, 0], [0.15, 0.2]]],
  I: [[[0.5, 0], [0.5, 1]]],
  B: [[[0.1, 0], [0.1, 1], [0.8, 1], [0.8, 0.52], [0.1, 0.52]], [[0.8, 0.52], [0.8, 0], [0.1, 0]]],
  C: [[[0.9, 1], [0.1, 1], [0.1, 0], [0.9, 0]]],
  G: [[[0.9, 1], [0.1, 1], [0.1, 0], [0.9, 0], [0.9, 0.45], [0.5, 0.45]]],
};

/** Small Czech capitals on side s, h tall and w wide, in few strokes and with their accents. */
export function czechText(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, text: string, h: number, w: number): void {
  [...text].forEach((ch, i) => {
    const mark = MARKS[ch], base = UNMARKED[ch] ?? ch, a = u + i * w * 1.24, t = h * 0.15;
    const draw = (p: Ring, k: number) => {
      for (let j = 1; j < p.length; j++) line(m, mat, s, z, a + p[j - 1]![0] * w, y + p[j - 1]![1] * h, a + p[j]![0] * w, y + p[j]![1] * h, t * k);
    };
    if (mark) draw(mark, 0.85);
    const caps = PLAIN_CAPS[base];
    if (caps) for (const p of caps) draw(p, 1);
    else if (base !== " ") sideText(m, mat, s, z, a, y, base, h, w, t);
  });
}

/** What a wagon's number block says. */
export interface NumberBlock {
  /** Lines of a head and its rest, which starts at `tab`. */
  lines: ReadonlyArray<readonly [string, string]>;
  /** The class and the small type beside it. */
  cls: string;
  type: string;
}

/** The number block on side s: `lines` from (u, y) down by `dy`, each h tall, the class below. */
export function numberBlock(m: MeshBuilder, mat: string, s: number, z: number, u: number, y: number, dy: number, h: number, tab: number, b: NumberBlock): void {
  m.scope("running number", () => {
    const w = h * 0.46;
    b.lines.forEach(([a, rest], i) => {
      const v = y - i * dy;
      sideText(m, mat, s, z, u, v, a, h, w, h * 0.155);
      if (!rest) return;
      sideText(m, mat, s, z, u + tab, v, rest, h, w, h * 0.155);
      // the underlined country code
      if (rest.slice(0, 2) === "CZ") line(m, mat, s, z, u + tab + w * 0.1, v - h * 0.2, u + tab + w * 2.15, v - h * 0.2, h * 0.11);
    });
    const v = y - b.lines.length * dy;
    sideText(m, mat, s, z, u, v, b.cls, h, w, h * 0.155);
    smallText(m, mat, s, z, u + b.cls.length * w * 1.24 + 0.01, v + h * 0.62, b.type, h * 0.38, h * 0.2);
  });
}

/** What the load signs say: the load limits under A, B and C, the volume, the floor, the length inside, the tare and the brake weight. */
export interface LoadSigns {
  limits: readonly string[];
  volume: string;
  floor: string;
  length: string;
  tare: string;
  brake: string;
  /** Where the capacity box stands: under the limits, over them, or beside the floor area. */
  box: "under" | "over" | "beside";
}

/** The load signs in a column at u, its top at y: the limits' table, the capacity box, the floor area, the length and the tare over the brake weight. */
export function loadSigns(m: MeshBuilder, mat: string, brakeMat: string, s: number, z: number, u: number, y: number, q: LoadSigns): void {
  m.scope("load signs", () => {
    const n = q.limits.length, c = 0.15, t = 0.009;
    boxSign(m, mat, s, z, q.box === "beside" ? u + 0.45 : u, q.box === "under" ? y - 0.46 : q.box === "over" ? y - 0.2 : y - 0.47, 0.34, 0.2, q.volume);
    const a = q.box === "over" ? y - 0.27 : y;
    table(m, mat, s, z, u + 0.09, u + 0.09 + n * c, a - 0.19, a, q.limits.slice(1).map((_, i) => u + 0.09 + (i + 1) * c), [a - 0.095], t);
    outline(m, mat, s, z, [[u, a - 0.19], [u + 0.09, a - 0.19], [u + 0.09, a - 0.095], [u, a - 0.095]], t);
    czechText(m, mat, s, z, u + 0.027, a - 0.168, "S", 0.055, 0.034);
    q.limits.forEach((v, i) => {
      czechText(m, mat, s, z, u + 0.145 + i * c, a - 0.077, "ABC"[i]!, 0.06, 0.038);
      smallText(m, mat, s, z, u + 0.1 + i * c, a - 0.17, v, 0.055, 0.026);
    });
    const d = q.box === "beside" ? y + 0.25 : y;
    areaSign(m, mat, s, z, u, d - 0.6, 0.3, 0.095, q.floor);
    for (const g of [0, 0.31]) line(m, mat, s, z, u + g, d - 0.72, u + g, d - 0.65, t);
    smallText(m, mat, s, z, u + 0.025, d - 0.71, q.length, 0.055, 0.032);
    outline(m, mat, s, z, [[u, d - 0.85], [u + 0.31, d - 0.85], [u + 0.31, d - 0.765], [u, d - 0.765]], t);
    smallText(m, mat, s, z, u + 0.02, d - 0.834, q.tare, 0.055, 0.03);
    outline(m, brakeMat, s, z, [[u, d - 0.945], [u + 0.31, d - 0.945], [u + 0.31, d - 0.864], [u, d - 0.864]], t);
    smallText(m, mat, s, z, u + 0.06, d - 0.93, q.brake, 0.055, 0.034);
  });
}
