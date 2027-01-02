// The Delhi Metro RS1's driving end (inDelhiMetro.ts), drawn on the series kit's cab face (seriesCab.ts).
// Measured with cameras fitted to three front photographs of assets/dmrc-rs1/ at once, tied to the car's
// side (door pitch 5.013 m): heights over the rail, d behind the foremost point (the lip at the door's foot),
// lateral figures from the middle. The front leans back 0.44 m from the lip to the door's head and rounds
// over into the roof; the door's foot alone curls forward to the lip over the coupler's opening; beside and below it a
// smooth skirt reaches down to 0.66 m and sweeps up round the corners to the side's sole bar.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Ring, type Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { type CabNose, NOSE_HOLE, type NoseLayer } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { fan, moved, rect, rounded } from "./jnr103Nose.ts";
import { block } from "./vehicleParts.ts";

/** The body's section: upright to the kink at the waist, leaning in above it; the roof's points to the crown. */
export const BODY = { W: 1.52, Y: 2.1, S: 3.24, TOP: 1.4, C: 4.06, B: 0.9, A: 1.0 } as const;
export const ROOF: readonly Pt[] = [[1.43, 3.36], [1.425, 3.48], [1.385, 3.62], [1.28, 3.75], [1.1, 3.86], [0.75, 3.965], [0.38, 4.035]];
/** The half width of the wall at a height. */
export const skinZ = (y: number): number => (y <= BODY.Y ? BODY.W : BODY.W - ((BODY.W - BODY.TOP) * (y - BODY.Y)) / (BODY.S - BODY.Y));

/** Where the face meets the body, and the coupling plane ahead of the lip. */
export const JOIN = 1.0;
export const REACH = 0.2;
/** The skirt's lowest edge. */
export const FOOT = 0.66;

const PROFILE: Pt[] = [
  [FOOT, 0.22], [0.78, 0.175], [0.9, 0.145], [1.05, 0.112], [1.2, 0.105], [1.35, 0.112], [1.5, 0.125], [1.8, 0.15], [2.1, 0.17], [2.42, 0.195], [2.73, 0.23], [3.08, 0.29],
  [3.34, 0.355], [3.55, 0.43], [3.66, 0.49], [3.75, 0.55], [3.86, 0.65], [3.965, 0.8], [BODY.C, JOIN],
];

/** The door's foot curls forward off the front to the lip: [height, d]. */
const CURL: readonly Pt[] = [[1.52, 0.122], [1.43, 0.108], [1.34, 0.08], [1.25, 0.042], [1.17, 0]];

/** The door in the middle: half width and head; the lip at its foot. */
export const DOOR = { hw: 0.605, head: 3.6, lip: 1.17 } as const;
/** The coupler's opening, half width at a height: its edges round away into the skirt's foot. */
const openingAt = (y: number): number => 0.6 + 0.16 * Math.pow(Math.max(0, 0.9 - y) / (0.9 - FOOT), 2);
/** The black field on the viewer's right: an upright inner edge, its head falling outward, a wide round at its lower outer corner. */
export const FIELD: readonly Pt[] = [
  [0.655, 1.58], [1.0, 1.58], [1.15, 1.605], [1.27, 1.665], [1.355, 1.77], [1.39, 1.91], [1.395, 2.1], [1.375, 2.5], [1.335, 3.0], [1.31, 3.28], [1.28, 3.36], [1.2, 3.43], [0.95, 3.51], [0.655, 3.55],
];
/** Whether a point lies in a convex polygon given counter-clockwise. */
const within = (x: number, y: number, p: readonly Pt[]): boolean => p.every((a, i) => { const b = p[(i + 1) % p.length]!; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });
const both = (p: readonly Pt[]): Pt[][] => [p.map((a): Pt => [a[0], a[1]]), p.map((a): Pt => [-a[0], a[1]])];
/** The pane, nearly as wide as the field and narrowing with it, and the destination display over it. */
const PANE: readonly Pt[] = [[0.69, 2.23], [0.72, 2.2], [1.33, 2.2], [1.355, 2.23], [1.335, 2.65], [1.305, 3.04], [1.28, 3.07], [0.72, 3.07], [0.69, 3.04]];
const DISPLAY = { lat: [0.76, 1.2], y: [3.14, 3.35], r: 0.04 } as const;
/** The lamp housing at the field's foot: a lying oval, the red tail lamp outboard, the square headlamp inboard. */
export const LAMP = { lat: 1.005, y: 1.755, w: 0.66, h: 0.28, tail: 1.2, head: 0.92 } as const;
export const EMBLEM = { y: 2.42, r: 0.3 } as const;

/** The corners' paint edges: the skirt's lower edge by d, rising round the corner to the sole bar. */
const HEM: readonly Pt[] = [[0, FOOT], [0.22, FOOT], [0.36, 0.69], [0.5, 0.745], [0.64, 0.825], [0.76, BODY.B], [9, BODY.B]];
function hemAt(d: number): number {
  for (let i = 1; i < HEM.length; i++) { const a = HEM[i - 1]!, b = HEM[i]!; if (d <= b[0]) return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); }
  return BODY.B;
}

/** The DMRC emblem round the origin, r its ring's outer radius: the ring, the two bars across it and the stroke that joins them. Triangles. */
export function emblem(r: number, n = 20): Pt[] {
  const out: Pt[] = [], r0 = r * 0.78;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n, e = (2 * Math.PI * (i + 1)) / n;
    const p: Pt = [r0 * Math.cos(a), r0 * Math.sin(a)], q: Pt = [r * Math.cos(a), r * Math.sin(a)], s: Pt = [r * Math.cos(e), r * Math.sin(e)], t: Pt = [r0 * Math.cos(e), r0 * Math.sin(e)];
    out.push(p, q, s, p, s, t);
  }
  const bar = (y: number): void => { const h = Math.sqrt(r0 * r0 - y * y) - 0.002; out.push(...fan(rect(-h, h, y - 0.085 * r, y + 0.085 * r))); };
  bar(0.24 * r); bar(-0.24 * r);
  out.push(...fan([[0.07 * r, 0.155 * r], [-0.27 * r, -0.155 * r], [-0.05 * r, -0.155 * r], [0.29 * r, 0.155 * r]]));
  return out;
}

/** A lying oval w wide, h high. */
function oval(w: number, h: number, k = 6): Pt[] {
  const r = h / 2, a = w / 2 - r, out: Pt[] = [];
  for (const s of [1, -1]) for (let i = 0; i <= k; i++) { const t = ((s > 0 ? -90 : 90) + (180 * i) / k) * (Math.PI / 180); out.push([s * a + r * Math.cos(t), r * Math.sin(t)]); }
  return out;
}

function lamps(m: MeshBuilder, n: CabNose): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "lamps right" : "lamps left", () => {
    const at = { lat: s * LAMP.lat, y: LAMP.y };
    const on = (mat: string, lat: number, p: Pt[], proud: number, depth: number): void => n.plate(mat, s * lat, LAMP.y, p, proud, depth, at);
    on("lampShade", LAMP.lat, oval(LAMP.w + 0.03, LAMP.h + 0.03), 0.02, 0.1);
    on("lampFrame", LAMP.lat, oval(LAMP.w, LAMP.h), 0.032, 0.1);
    const disc = (r: number): Pt[] => ngon(14, r, 0, 0, 0).map((p): Pt => [p[0], p[1]]);
    m.scope("tail lamp", () => {
      on("lampShade", LAMP.tail, disc(0.1), 0.037, 0.02);
      on("lampRed", LAMP.tail, disc(0.083), 0.046, 0.02);
    });
    m.scope("headlamp", () => {
      on("lampShade", LAMP.head, rounded(-0.135, 0.135, -0.11, 0.11, 0.035, 2), 0.037, 0.02);
      on("lampRim", LAMP.head, rounded(-0.088, 0.088, -0.078, 0.078, 0.02, 2), 0.043, 0.02);
      on("lampHead", LAMP.head, rounded(-0.076, 0.076, -0.066, 0.066, 0.016, 2), 0.049, 0.02);
    });
  });
}

/** The double-armed wipers from their pivots under the panes. */
function wipers(m: MeshBuilder, n: CabNose): void {
  const on = (lat: number, y: number, k: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * k, f.p[1] + f.n[1] * k, f.p[2] + f.n[2] * k]; };
  for (const s of [1, -1]) {
    m.rod("black", on(s * 1.07, 1.975, 0), on(s * 1.07, 1.975, 0.07), 0.035, 8);
    m.rod("wiper", on(s * 1.06, 1.975, 0.06), on(s * 0.86, 2.6, 0.065), 0.013, 4);
    m.rod("wiper", on(s * 1.1, 1.99, 0.06), on(s * 0.9, 2.64, 0.065), 0.01, 4);
    m.rod("black", on(s * 0.97, 2.25, 0.035), on(s * 0.82, 2.93, 0.035), 0.015, 4);
  }
}

/** The skirt's inner side [half width along the front]. */
const LINING: readonly number[] = [0.6, 1.0, 1.25, 1.38, 1.455];
/** The opening under the door: its dark inside, the bright lip, and the automatic coupler reaching out of it. */
function coupler(m: MeshBuilder, n: CabNose, X: (d: number) => number): void {
  const slab = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, X(d1), X(d0), y0, y1, z0, z1);
  m.scope("opening", () => {
    slab("black", 0.95, 0.985, 0.82, 1.2, -0.72, 0.72);
    slab("black", 0.135, 0.98, 1.165, 1.2, -0.64, 0.64);
    // the cheeks back from the skirt's edges
    for (const s of [1, -1]) m.slab("cheek", ([[0.22, 0.8, 0.6], [0.9, 0.8, 0.6], [0.9, 1.166, 0.6], [0.135, 1.166, 0.6]] as const).map((p): Vec3 => [X(p[0]), p[1], s * (p[2] + 0.006)]), [0, 0, s * 0.03]);
    // the skirt's dark inner side and the cab's floor over it
    for (const s of [1, -1]) {
      const at = (i: number, y0: number): Vec3 => {
        if (i < LINING.length) { const u = LINING[i]!, f = n.frameAt(s * Math.max(u, openingAt(y0) + 0.01), y0); const q = i === 0 ? 0.012 : 0.035, x = f.p[0] - f.n[0] * q; return [x, Math.max(y0, hemAt(Math.abs(X(0) - x)) + 0.003), f.p[2] - f.n[2] * q]; }
        const d = i === LINING.length ? 0.78 : 1.0;
        return [X(d), Math.max(y0, hemAt(d) + 0.004), -s * (BODY.W - 0.055)];
      };
      const top = 0.95, ys: readonly number[] = [0.675, 0.8, top], k = LINING.length + 1;
      for (let i = 0; i < k; i++) for (let j = 0; j + 1 < ys.length; j++) {
        const a = at(i, ys[j]!), b = at(i + 1, ys[j]!), c = at(i + 1, ys[j + 1]!), e = at(i, ys[j + 1]!);
        m.facets("under", [a, b, c, a, c, e], [X(1.0) - (a[0] + b[0]) / 2, 0, -(a[2] + b[2]) / 2]);
      }
      const back: Vec3 = [X(1.0), top, -s * 0.6];
      for (let i = 0; i < k; i++) m.facets("under", [back, at(i, top), at(i + 1, top)], [0, -1, 0]);
    }
  });
  m.scope("lip", () => {
    // the curled foot of the door in flat strips, its edges, the shadow under it and the plate hanging below
    const w = DOOR.hw - 0.004, V = (p: Pt, z: number): Vec3 => [X(p[1]), p[0], z], back = 0.16;
    for (let i = 0; i + 1 < CURL.length; i++) {
      const a = CURL[i]!, b = CURL[i + 1]!;
      m.facets("cab", [V(a, -w), V(a, w), V(b, w), V(a, -w), V(b, w), V(b, -w)], [1, 0, 0]);
      for (const s of [1, -1]) m.facets("cab", [V(a, s * w), V(b, s * w), V([b[0], back], s * w), V(a, s * w), V([b[0], back], s * w), V([a[0], back], s * w)], [0, 0, s]);
    }
    slab("seam", 0.006, 0.2, 1.152, 1.17, -0.598, 0.598);
    slab("cab", 0.018, 0.05, 1.07, 1.154, -0.55, 0.55);
  });
  m.scope("coupler", () => {
    const y = 0.86, disc = (r: number, cy: number, cz: number, k = 12): Ring => ngon(k, r, 0, cz, cy);
    const along = (mat: string, d0: number, d1: number, r0: number, r1: number, cy = y, cz = 0, k = 12): void => m.sweep(mat, "x", disc(r1, cy, cz, k), X(d1), disc(r0, cy, cz, k), X(d0));
    along("couplerDark", 0.2, 0.96, 0.11, 0.13);
    along("couplerGrey", 0.06, 0.2, 0.17, 0.12);
    // the head: a cast box behind the square face plate, the cone and the cup on it
    slab("couplerGrey", -0.12, 0.08, y - 0.17, y + 0.17, -0.19, 0.19);
    m.slab("couplerFace", rounded(-0.245, 0.245, y - 0.2, y + 0.2, 0.04, 2).map((p): Vec3 => [X(-0.165), p[1], p[0]]), [-0.05, 0, 0]);
    along("couplerFace", -REACH, -0.16, 0.05, 0.125, y, 0.105);
    m.facets("black", fan(ngon(12, 0.108, 0, -0.115, y).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [X(-0.169), p[1], p[0]]), [1, 0, 0]);
    m.facets("couplerDark", [...fan(rounded(-0.03, 0.03, y + 0.12, y + 0.175, 0.02, 1)), ...fan(rounded(-0.03, 0.03, y - 0.175, y - 0.12, 0.02, 1))].map((p): Vec3 => [X(-0.172), p[1], p[0]]), [1, 0, 0]);
    slab("couplerGrey", -0.15, -0.02, y - 0.1, y + 0.12, -0.285, -0.24);
    // the electric coupler's box under it, the stay and the guide horn at its sides
    slab("couplerDark", -0.14, 0.1, 0.545, 0.645, -0.2, 0.2);
    slab("couplerGrey", -0.155, -0.14, 0.555, 0.635, -0.185, 0.185);
    for (const s of [1, -1]) m.rod("couplerGrey", [X(0.02), 0.6, s * 0.14], [X(0.02), y - 0.1, s * 0.14], 0.022, 6);
    // the main reservoir's and the brake's hoses hang in a bow on both sides
    for (const s of [1, -1]) {
      const p: readonly Vec3[] = [[X(0.3), 1.05, s * 0.43], [X(0.1), 0.95, s * 0.42], [X(0.02), 0.78, s * 0.39], [X(0.05), 0.63, s * 0.34], [X(0.12), 0.6, s * 0.27]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("hose", p[i]!, p[i + 1]!, 0.022, 5);
    }
  });
}

/** The numeral 6, 0.53 m high, its foot at 0: a tall bowl and the tail curling over it, thinner toward its end. */
const SIX: readonly Pt[] = ((): Pt[] => {
  const out: Pt[] = [], N = 16, ring = (a: number, k: number): Pt => [(0.14 - k * 0.056) * Math.cos(a), 0.165 + (0.165 - k * 0.042) * Math.sin(a)];
  for (let i = 0; i < N; i++) { const a = (2 * Math.PI * i) / N, e = (2 * Math.PI * (i + 1)) / N; out.push(...fan([ring(a, 1), ring(a, 0), ring(e, 0), ring(e, 1)])); }
  // the tail [outer edge, inner edge] from the bowl's left side up and over to the right
  const tail: ReadonlyArray<readonly [Pt, Pt]> = [[[-0.14, 0.165], [-0.084, 0.19]], [[-0.138, 0.25], [-0.08, 0.26]], [[-0.112, 0.345], [-0.052, 0.33]], [[-0.062, 0.435], [-0.01, 0.4]], [[0.015, 0.505], [0.045, 0.458]], [[0.1, 0.545], [0.112, 0.49]]];
  for (let i = 0; i + 1 < tail.length; i++) out.push(...fan([tail[i]![1], tail[i]![0], tail[i + 1]![0], tail[i + 1]![1]]));
  return out;
})();

/** Characters fine enough to follow the face: each triangle cut at its edges' middles. */
function finer(t: readonly Pt[]): Pt[] {
  const out: Pt[] = [], mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let i = 0; i + 2 < t.length; i += 3) { const a = t[i]!, b = t[i + 1]!, c = t[i + 2]!, p = mid(a, b), q = mid(b, c), r = mid(c, a); out.push(a, p, r, p, b, q, r, q, c, p, q, r); }
  return out;
}

function fittings(m: MeshBuilder, n: CabNose): void {
  const X = (d: number): number => n.s.e * (n.s.xTip - d);
  m.scope("seams", () => seams(n));
  lamps(m, n);
  m.scope("emblem", () => n.decal("red", finer(moved(emblem(EMBLEM.r, 24), 0, EMBLEM.y)), 0.006));
  // the number of the set's coaches
  m.scope("numeral", () => n.decal("numeral", finer(moved(SIX, -0.015, 1.515)), 0.006));
  m.scope("marker light", () => {
    n.plate("lampShade", 0, 3.73, rounded(-0.19, 0.19, -0.06, 0.06, 0.03, 2), 0.012, 0.06);
    n.plate("marker", 0, 3.73, rounded(-0.165, 0.165, -0.04, 0.04, 0.02, 2), 0.02, 0.03);
  });
  m.scope("wipers", () => wipers(m, n));
  coupler(m, n, X);
}

const SEAM = 0.014;
/** The hairlines on the front as strips whose points stand on the skin's own rows: the door's seams down to the lip, the joint over the skirt. */
function seams(n: CabNose): void {
  const ys = [1.12, ...ROWS.filter((y) => y > 1.13 && y < DOOR.head - 0.01), DOOR.head], out: Pt[] = [];
  const quad = (a: number, b: number, c: number, d: number): void => { out.push([a, c], [b, c], [b, d], [a, c], [b, d], [a, d]); };
  for (const s of [1, -1]) {
    const a = s * DOOR.hw, b = s * (DOOR.hw + SEAM);
    for (let i = 0; i + 1 < ys.length; i++) quad(a, b, ys[i]!, ys[i + 1]!);
    const us = [0.585, 0.9, 1.19, 1.28, 1.36, 1.43, 1.475, 1.505];
    for (let i = 0; i + 1 < us.length; i++) quad(s * us[i]!, s * us[i + 1]!, 1.045, 1.057);
  }
  for (let i = 0; i < 6; i++) quad(-DOOR.hw + (DOOR.hw * i) / 3, -DOOR.hw + (DOOR.hw * (i + 1)) / 3, DOOR.head, DOOR.head + SEAM);
  n.decal("seam", out, 0.004);
}
const inRow = [...PROFILE.map((p) => p[0]), 3.24, 3.36, 3.48, 3.62, 4.035, 1.58, 3.43];
const ROWS: readonly number[] = [...new Set(inRow)].sort((a, b) => a - b);

export const RS1_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.78, reach: REACH, first: 2.9, roofFrom: 3.8, tolerance: 0.018, cols: [3, 4, 1, 1],
  bulge: [[FOOT, 0.09], [1.17, 0.08], [1.5, 0.07], [3.3, 0.06], [3.7, 0.05], [BODY.C, 0]],
  profile: PROFILE,
  corner: [[FOOT, 0.3], [1.2, 0.24], [3.2, 0.24], [3.5, 0.3], [3.72, 0.4], [3.9, 0.42], [BODY.C, 0.2]],
  cornerDepth: [[FOOT, 0.42], [1.2, 0.33], [3.2, 0.32], [3.5, 0.3], [3.72, 0.26], [3.9, 0.16], [BODY.C, 0.02]],
  lowerHalf: [[FOOT, 1.47], [0.78, 1.505]],
  openBottom: true,
  rows: [...ROWS],
  bands: () => [[0, 9, "cab"]], wrap: true,
  fields: [
    ...both(FIELD).map((pts) => ({ mat: "cabMask", pts })),
  ],
  panes: [-1, 1].map((k) => ({ lat: k > 0 ? [DISPLAY.lat[0], DISPLAY.lat[1]] as const : [-DISPLAY.lat[1], -DISPLAY.lat[0]] as const, y: DISPLAY.y, r: DISPLAY.r, mat: "display" })),
  layers: [
    ...[-1, 1].map((k, i): NoseLayer => ({ mat: "cabGlass", name: `pane ${i + 3}`, where: { face: true, y: [2.2, 3.07] }, inside: (q) => within(k * q.lat, q.y, PANE) })),
    { mat: NOSE_HOLE, name: "opening", where: { face: true, y: [0, 1.15] }, inside: (q) => q.y < 1.15 && Math.abs(q.lat) < openingAt(q.y) },
    { mat: NOSE_HOLE, name: "hem", where: { y: [0, BODY.B] }, inside: (q) => q.y < hemAt(q.d) },
  ],
  fittings,
  lodBands: [[0, 1.58, "cab"], [1.58, 3.5, "cabMask"], [3.5, 9, "cab"]],
  lodGlass: { hw: 1.2, y: [2.2, 3.07] },
  lod: { profile: [[BODY.B, 0.08], [1.2, 0], [3.4, 0.36], [BODY.C, JOIN]], corner: [[BODY.B, 0.22], [BODY.C, 0.2]], cornerDepth: [[BODY.B, 0.3], [BODY.C, 0.02]], rows: [BODY.B, 1.2, 3.4, BODY.C], bulge: 0 },
};
