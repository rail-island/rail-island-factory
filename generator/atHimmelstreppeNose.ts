// The Himmelstreppe's head (atHimmelstreppe.ts), drawn as one faceted shell of its own instead of the cab face's grid:
// a grey shield leaning back 19 degrees and holding an octagonal windscreen with cut upper corners and a curved foot,
// a gold chamfered frame round it that turns into the body's fold, the crease under the lamps (low in the middle,
// rising to the corners), the gold chin receding below it round the coupler's opening, the roof cap with the lamp
// hood and two round vents, the two low ribbed crash boxes, the plough and the Scharfenberg coupler with its two
// electric boxes under a cover plate.
//
// Measured with the cameras of four photographs solved together from 25 points, left and right mirrored (ET 5
// at Laubenbachmuehle, ET 6 at Wienerbruck, the unit at St. Poelten and at Mariazell; assets/noevog-himmelstreppe/):
// remaining error about 0.01 m on the face. Depths checked against the whole unit side-on (91.3 px/m at 3840 px).
// The screen's corners (lat, y): 0.71 / 3.19, 1.10 / 2.75, 1.00 / 1.78, its foot 1.59 in the middle; the lamps at
// +-0.70 m, 1.28 m; the crease 1.01 m in the middle, 1.25 m at the corners; the fold 2.75 m; the roof seam 3.24 m at
// +-0.95 m; the crash boxes 0.70 - 1.07 m out, 0.35 - 0.70 m high, 0.3 m ahead of the crease; the coupler's plate
// 0.49 by 0.33 m at 0.42 m, its boxes under a plate 1.0 m wide.
//
// Coordinates: lat from the centre line (the viewer's right positive, seen from ahead), y over the rail, d behind the
// crease's middle, the vehicle's tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { add, cross, dot, mul, sub, unit, type Pt } from "./sliceLoft.ts";
import { scriptTriangles } from "./atHimmelstreppeScript.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** Half width, the side's lean, belly, fold (shoulder), crown, bottom. */
export const W = 1.325;
export const LEAN = 0.99;
export const Y = 0.42;
export const S = 2.75;
export const C = 3.5;
export const B = 0.2;
/** The roof over the fold: a flank leaning in to the seam, the fairing over it, a nearly flat top. */
export const ROOF: readonly Pt[] = [[0.95, 3.24], [0.72, 3.46]];
/** Where the head meets the body, and the coupling plane ahead of the crease. */
export const JOIN = 1.15;
export const REACH = 0.82;
/** The gold's upper edge under the windows of the high-floor section, and the grey's front edge on the cab side [y, d]. */
export const GREY_HIGH = 1.63;
const GREY_FRONT: readonly Pt[] = [[GREY_HIGH, 0.36], [S, 0.84]];

/** A table [x, value] at x, held past its ends. */
const tab = (t: readonly Pt[], x: number): number => {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1e-9, b[0] - a[0]);
  }
  return t[t.length - 1]![1];
};

/** The front's centre line above the crease [y, d], and its bow [lat, d]. */
const PROF: readonly Pt[] = [[1.01, 0], [1.3, 0.04], [1.6, 0.11], [1.8, 0.165], [2.3, 0.315], [S, 0.48], [3.24, 0.72]];
const BOW: readonly Pt[] = [[0, 0], [0.55, 0.012], [1.2, 0.05]];
/** The outlines by height [y, half width]: the crease, the front's outer edge where the corner starts to round, the shield, the rubber, the glass. */
const CREASE: readonly Pt[] = [[1.01, 0], [1.025, 0.3], [1.065, 0.58], [1.12, 0.8], [1.16, 0.92], [1.205, 1.06], [1.25, 1.19]];
const OUTER: readonly Pt[] = [[1.25, 1.19], [S, 1.2], [3.24, 0.83]];
const SHIELD: readonly Pt[] = [[1.16, 0.92], [1.74, 1.045], [S, 1.147], [3.24, 0.7]];
const RUBBER: readonly Pt[] = [[1.585, 0], [1.605, 0.3], [1.66, 0.62], [1.735, 0.86], [1.79, 0.955], [1.87, 1.0], [2.66, 1.1], [2.76, 1.105], [2.84, 1.07], [3.12, 0.8], [3.17, 0.73], [3.195, 0.64]];
const PANE: readonly Pt[] = [[1.635, 0], [1.655, 0.3], [1.71, 0.61], [1.785, 0.845], [1.835, 0.915], [1.9, 0.95], [2.66, 1.05], [2.75, 1.052], [2.81, 1.03], [3.09, 0.765], [3.125, 0.715], [3.145, 0.63]];
/** The chamfer's extra depth from the shield's edge out to the corner. */
const CHAMFER = 0.06;

const within = (t: readonly Pt[], y: number): number => (y < t[0]![0] - 1e-9 || y > t[t.length - 1]![0] + 1e-9 ? 0 : tab(t, y));

/** The front's depth above the crease. */
function front(lat: number, y: number): number {
  const l = Math.abs(lat), s = tab(SHIELD, y), o = tab(OUTER, y);
  return tab(PROF, y) + tab(BOW, l) + CHAMFER * Math.min(1, Math.max(0, (l - s) / (o - s)));
}
/** The crease's height at lat. */
const creaseY = (l: number): number => tab(CREASE.map((p): Pt => [p[1], p[0]]), l);
const CHIN = 0.28;
/** The chin's depth, receding below the crease. */
const chin = (lat: number, y: number): number => { const yc = creaseY(Math.abs(lat)); return front(lat, yc) + (yc - y) * CHIN; };
/** The body's half width at y. */
const half = (y: number): number => (y <= S ? W * (1 - ((1 - LEAN) * (y - Y)) / (S - Y)) : tab([[S, W * LEAN], [ROOF[0]![1], ROOF[0]![0]], [ROOF[1]![1], ROOF[1]![0]]], y));

/** The rounded corner at y: where the front ends, its middle, where the side starts [lat, d]. */
function corner(y: number): [Pt, Pt, Pt] {
  const f = y >= 1.25 ? tab(OUTER, y) : 1.19, d = y >= 1.25 ? front(f, y) : chin(f, y), h = half(y);
  return [[f, d], [h - 0.035, d + 0.04], [h, d + 0.13]];
}

/** The crash boxes: centre and half width, heights, the front's d. */
export const CRASH = { lat: 0.885, hw: 0.185, y: [0.35, 0.7] as const, d: -0.345 };
/** The cab end's two lamps, lat and y. */
export const LAMP: Pt = [0.7, 1.28];

const clipLat = (poly: readonly Pt[], at: number, keepAbove: boolean): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    const ia = keepAbove ? a[0] >= at - 1e-9 : a[0] <= at + 1e-9, ib = keepAbove ? b[0] >= at - 1e-9 : b[0] <= at + 1e-9;
    if (ia) out.push(a);
    if (ia !== ib) out.push([at, a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0])]);
  }
  return out;
};
const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** The head on the vehicle's +X end (`e` 1) or -X end, its crease's middle at model x e * xTip. */
export function drawHimmelstreppeHead(m: MeshBuilder, e: number, xTip: number): void {
  const P = (lat: number, y: number, d: number): Vec3 => [e * (xTip - d), y, -e * lat];
  const core = P(0, 1.7, JOIN + 0.4);
  /** A flat polygon as a fan, facing out. */
  const face = (mat: string, pts: readonly Vec3[]): void => {
    for (let i = 1; i + 1 < pts.length; i++) {
      const a = pts[0]!, b = pts[i]!, c = pts[i + 1]!, n = cross(sub(b, a), sub(c, a));
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
      m.facets(mat, [a, b, c], dot(n, sub(a, core)) < 0 ? mul(n, -1) : n);
    }
  };
  // the rows: every height where an outline or the profile bends
  const heights = [...PROF, ...CREASE, ...OUTER, ...SHIELD, ...RUBBER, ...PANE].map((p) => p[0]);
  const rows = [...new Set(heights)].sort((a, b) => a - b);
  const outer = (y: number): number => (y <= 1.25 ? tab(CREASE, y) : tab(OUTER, y));
  const shield = (y: number): number => (y <= 1.16 ? tab(CREASE, y) : tab(SHIELD, y));
  m.scope("front", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const y0 = rows[i]!, y1 = rows[i + 1]!, ym = (y0 + y1) / 2;
      const bounds: Array<[string, (y: number) => number]> = [];
      if (ym > PANE[0]![0] && ym < 3.145) bounds.push(["cabGlass", (y) => within(PANE, y)]);
      if (ym > RUBBER[0]![0] && ym < 3.195) bounds.push(["rubber", (y) => within(RUBBER, y)]);
      bounds.push(["grey", shield], ["gold", outer]);
      for (const s of [1, -1]) {
        let inner = (_y: number): number => 0;
        for (const [mat, edge] of bounds) {
          const cell: Pt[] = [[inner(y0), y0], [edge(y0), y0], [edge(y1), y1], [inner(y1), y1]];
          for (const above of [false, true]) {
            const poly = clipLat(cell, BOW[1]![0], above);
            if (poly.length >= 3 && Math.abs(areaOf(poly)) > 1e-7) face(mat, poly.map((p) => P(s * p[0], p[1], front(p[0], p[1]))));
          }
          inner = edge;
        }
      }
    }
  });
  m.scope("chin", () => {
    // columns [lat, foot]: the opening over the coupler, its foot arched, its ends falling to the plough
    const cols: Pt[] = [[0, 0.73], [0.3, 0.755], [0.42, 0.79], [0.55, 0.44], [0.58, 0.42], [0.8, 0.42], [0.92, 0.42], [1.06, 0.42], [1.19, 0.42]];
    for (const s of [1, -1]) for (let i = 0; i + 1 < cols.length; i++) {
      const [l0, f0] = cols[i]!, [l1, f1] = cols[i + 1]!, c0 = creaseY(l0), c1 = creaseY(l1);
      const at = (l: number, f: number, cr: number, t: number): Vec3 => { const y = cr + (f - cr) * t; return P(s * l, y, chin(l, y)); };
      face("gold", [at(l0, f0, c0, 0), at(l1, f1, c1, 0), at(l1, f1, c1, 1), at(l0, f0, c0, 1)]);
    }
    // the dark space behind the opening, and the head's floor
    m.sweep("under", "x", [[-1.3, B + 0.01], [1.3, B + 0.01], [1.3, 0.86], [-1.3, 0.86]], e * (xTip - 0.62), [[-1.3, B + 0.01], [1.3, B + 0.01], [1.3, 0.86], [-1.3, 0.86]], e * (xTip - 0.58));
    // the chin's underside back to that wall
    for (const s of [1, -1]) {
      const k = corner(0.42), foot: Pt[] = [[0.58, chin(0.58, 0.42)], ...cols.slice(5, 8).map((q): Pt => [q[0], chin(q[0], 0.42)]), k[0], k[1], k[2], [k[2][0], 0.59], [0.58, 0.59]];
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < foot.length; i++) for (const q of [foot[foot.length - 1]!, foot[i - 1]!, foot[i]!]) pts.push(P(s * q[0], 0.42, q[1]));
      m.facets("under", pts, [0, -1, 0]);
      // the opening's reveal
      for (let i = 0; i < 4; i++) {
        const [l0, f0] = cols[i]!, [l1, f1] = cols[i + 1]!;
        const q = [P(s * l0, f0, chin(l0, f0)), P(s * l1, f1, chin(l1, f1)), P(s * l1, f1, 0.59), P(s * l0, f0, 0.59)];
        for (const t of [[0, 1, 2], [0, 2, 3]]) { const v = t.map((k) => q[k]!), mid = mul(add(add(v[0]!, v[1]!), v[2]!), 1 / 3); m.facets("under", v, [0, 0.4 - mid[1], -mid[2]]); }
      }
    }
    const w = half(B);
    m.facets("under", [P(-w, B, 0.57), P(w, B, 0.57), P(w, B, JOIN), P(-w, B, 0.57), P(w, B, JOIN), P(-w, B, JOIN)], [0, -1, 0]);
  });
  // the corners and the cab sides back to the body: the grey behind its slanted front edge, else gold
  const ys = [B, 0.42, 1.25, 1.3, 1.6, GREY_HIGH, 1.8, 2.3, S, 3.24];
  m.scope("sides", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < ys.length; i++) {
      const y0 = ys[i]!, y1 = ys[i + 1]!, a = corner(y0), b = corner(y1);
      for (const k of [0, 1]) if (y0 >= 0.42 - 1e-9 || k === 1)
        face("gold", [P(s * a[k]![0], y0, a[k]![1]), P(s * a[k + 1]![0], y0, a[k + 1]![1]), P(s * b[k + 1]![0], y1, b[k + 1]![1]), P(s * b[k]![0], y1, b[k]![1])]);
      const g = y0 >= GREY_HIGH - 1e-9 && y1 <= S + 1e-9;
      const strip = (mat: string, p0: number, p1: number, q0: number, q1: number): void => face(mat, [P(s * half(y0), y0, p0), P(s * half(y1), y1, p1), P(s * half(y1), y1, q1), P(s * half(y0), y0, q0)]);
      const g0 = Math.max(a[2][1], tab(GREY_FRONT, y0)), g1 = Math.max(b[2][1], tab(GREY_FRONT, y1));
      if (g) { strip("gold", a[2][1], b[2][1], g0, g1); strip("grey", g0, g1, JOIN, JOIN); }
      else strip("gold", a[2][1], b[2][1], JOIN, JOIN);
    }
  });
  m.scope("roof cap", () => {
    const k = corner(3.24), y1 = 3.36, h1 = half(y1), h2 = ROOF[1]![0];
    const base: Pt[] = [[0, front(0, 3.24)], [0.55, front(0.55, 3.24)], [0.7, front(0.7, 3.24)], k[0], k[1], k[2], [ROOF[0]![0], JOIN]];
    const lats: number[][] = [[0, 0.52, 0.62, 0.71, h1 - 0.033, h1, h1], [0, 0.5, 0.57, 0.63, h2 - 0.03, h2, h2]];
    const at = (lvl: number, i: number, s: number): Vec3 => {
      const p = base[i]!;
      if (lvl === 0) return P(s * p[0], 3.24, p[1]);
      const lat = lats[Math.min(1, lvl - 1)]![i]!;
      if (lvl === 3) return P(s * lat, C - ((C - ROOF[1]![1]) * lat) / h2, JOIN);
      return P(s * lat, lvl === 1 ? y1 : ROOF[1]![1], Math.min(JOIN, p[1] + (lvl === 1 ? 0.05 : 0.16)));
    };
    for (const s of [1, -1]) for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 6; i++) face("gold", [at(lvl, i, s), at(lvl, i + 1, s), at(lvl + 1, i + 1, s), at(lvl + 1, i, s)]);
    // the dark seam all round under the cap
    const out = (i: number, s: number, y: number): Vec3 => { const p = base[i]!, w = i >= 4 ? 0.008 : 0; return P(s * (p[0] + w - (y - 3.24) * (i >= 3 ? 1 : 0)), y, p[1] - (i < 6 ? 0.007 : 0) + (y - 3.24) * 0.45); };
    m.scope("seam", () => { for (const s of [1, -1]) for (let i = 0; i < 6; i++) face("rubber", [out(i, s, 3.227), out(i + 1, s, 3.227), out(i + 1, s, 3.253), out(i, s, 3.253)]); });
    // the lamp hood in the middle, the vents beside it, each on the cap's two lower facets
    const cap = (lat: number, y: number, proud: number): Vec3 => {
      const d = (y <= y1 ? 0.72 + ((y - 3.24) / 0.12) * 0.05 : 0.77 + ((y - y1) / 0.1) * 0.11) + (0.023 * Math.abs(lat));
      return P(lat, y + proud * 0.5, d - proud * 0.85);
    };
    const patch = (mat: string, y0: number, w0: number, yb: number, w1: number, lat: number, proud: number): void => {
      const w = (y: number): number => w0 + ((w1 - w0) * (y - y0)) / (yb - y0);
      for (const [a, b] of [[y0, y1], [y1, yb]] as const) face(mat, [cap(lat - w(a), a, proud), cap(lat + w(a), a, proud), cap(lat + w(b), b, proud), cap(lat - w(b), b, proud)]);
    };
    m.scope("hood", () => { patch("rubber", 3.258, 0.3, 3.455, 0.21, 0, 0.012); patch("hood", 3.285, 0.255, 3.435, 0.185, 0, 0.018); });
    const disc = (mat: string, lat: number, y: number, r: number, proud: number, n: number): void => {
      const n0: Vec3 = unit([e * 0.72, 0.62, 0]), up: Vec3 = [-e * n0[1], Math.abs(n0[0]), 0], q = cap(lat, y, proud);
      m.slab(mat, Array.from({ length: n }, (_, i): Vec3 => { const a = (2 * Math.PI * i) / n; return add(q, add([0, 0, -e * r * Math.cos(a)], mul(up, r * Math.sin(a)))); }), mul(n0, -0.03));
    };
    m.scope("roof lamp", () => { disc("rubber", 0, y1, 0.078, 0.034, 12); disc("lampHead", 0, y1, 0.062, 0.04, 12); });
    for (const s of [1, -1]) m.scope("vent", () => { disc("goldDark", s * 0.45, y1, 0.092, 0.02, 12); disc("vent", s * 0.45, y1, 0.074, 0.026, 12); });
  });
  // fittings standing on the front: a frame in the surface at (lat, y)
  const stand = (lat: number, y: number): { p: Vec3; n: Vec3; t: Vec3; b: Vec3 } => {
    const h = 0.05, p = P(lat, y, front(lat, y));
    const t = unit(sub(P(lat + h, y, front(lat + h, y)), P(lat - h, y, front(lat - h, y)))), b = unit(sub(P(lat, y + h, front(lat, y + h)), P(lat, y - h, front(lat, y - h))));
    const n = unit(cross(t, b));
    return { p, n: n[0] * e < 0 ? mul(n, -1) : n, t, b };
  };
  const plate = (mat: string, lat: number, y: number, pts: readonly Pt[], proud: number, deep: number): void => {
    const f = stand(lat, y);
    m.slab(mat, pts.map((q): Vec3 => add(add(f.p, mul(f.n, proud)), add(mul(f.t, q[0]), mul(f.b, q[1])))), mul(f.n, -deep));
  };
  const ring = (r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * (i + 0.5)) / n), r * Math.sin((2 * Math.PI * (i + 0.5)) / n)]);
  const decal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((p): Vec3 => P(p[0], p[1], front(p[0], p[1]) - proud)), [e, 0.3, 0]);
  m.scope("lamps", () => {
    for (const s of [-1, 1]) m.scope(s < 0 ? "lamp 1" : "lamp 2", () => {
      const [lat, y] = [s * LAMP[0], LAMP[1]];
      plate("greyDark", lat, y, ring(0.168, 16), 0.008, 0.03);
      plate("rubber", lat, y, ring(0.146, 16), 0.014, 0.03);
      plate("lampHead", lat, y, ring(0.115, 14), 0.02, 0.03);
      // the diodes; the red ones burn in the same housing, along the lens's foot
      for (let i = 0; i < 6; i++) { const a = (Math.PI * i) / 3; plate("reflector", lat, y, ring(0.021, 6).map((q): Pt => [q[0] + 0.06 * Math.cos(a), q[1] + 0.06 * Math.sin(a) + 0.012]), 0.023, 0.006); }
      plate("lampRed", lat, y, [[-0.082, -0.08], [-0.045, -0.105], [0, -0.113], [0.045, -0.105], [0.082, -0.08]], 0.024, 0.02);
    });
  });
  m.scope("name plate", () => {
    const [w, h, k] = [0.425, 0.165, 0.03], box = (g: number): Pt[] => [[-w + k, -h - g], [w - k, -h - g], [w + g, -h + k], [w + g, h - k], [w - k, h + g], [-w + k, h + g], [-w - g, h - k], [-w - g, -h + k]];
    plate("greyDark", 0, 1.245, box(0.01), 0.007, 0.05);
    plate("grey", 0, 1.245, box(0), 0.012, 0.05);
    const width = 0.75;
    decal("goldInk", scriptTriangles(width, true).map((p): Pt => [p[0] - width / 2, p[1] + 1.115]), 0.022);
  });
  m.scope("running number", () => decal("lettering", strokeText("ET5", -strokeWidth("ET5", 0.04, 0.012) / 2 - 0.09, 1.49, 0.065, 0.04, 0.012), 0.006));
  // the display: dark green behind the screen's head
  m.scope("display", () => { for (const s of [1, -1]) face("display", [[0, 2.93], [0.55, 2.93], [0.55, 3.09], [0, 3.09]].map((p) => P(s * p[0]!, p[1]!, front(p[0]!, p[1]!) - 0.004))); });
  m.scope("wipers", () => {
    const Q = (lat: number, y: number, up: number): Vec3 => P(lat, y, front(lat, y) - up);
    for (const [a, b] of [[-0.09, 0.8], [0.01, 0.87]] as const) {
      m.rod("wiper", Q(a, 1.4, 0.05), Q((a + b) / 2, 1.9, 0.06), 0.02, 6);
      m.rod("wiper", Q((a + b) / 2, 1.9, 0.06), Q(b, 2.4, 0.05), 0.017, 6);
      plate("wiper", a, 1.4, ring(0.04, 8), 0.055, 0.07);
    }
    m.rod("wiper", Q(0.79, 1.88, 0.03), Q(0.84, 2.4, 0.03), 0.02, 5);
    m.rod("wiper", Q(0.84, 2.4, 0.03), Q(0.92, 2.8, 0.03), 0.02, 5);
  });
  const rect = (z0: number, z1: number, y0: number, y1: number): Array<[number, number]> => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
  const X = (d: number): number => e * (xTip - d);
  m.scope("crash boxes", () => {
    for (const s of [1, -1]) m.scope("crash box", () => {
      const c = s * CRASH.lat, w = CRASH.hw, [y0, y1] = CRASH.y, k = 0.03, f = CRASH.d + 0.05;
      const oct = (g: number): Array<[number, number]> => [[c - w - g + k, y0 - g], [c + w + g - k, y0 - g], [c + w + g, y0 - g + k], [c + w + g, y1 + g - k], [c + w + g - k, y1 + g], [c - w - g + k, y1 + g], [c - w - g, y1 + g - k], [c - w - g, y0 - g + k]];
      m.sweep("crash", "x", oct(0.035), X(0.42), oct(0), X(f));
      // the drawn slot in its outer side
      m.slab("greyDark", [[-0.13, 0.4], [-0.09, 0.4], [-0.09, 0.62], [-0.13, 0.62]].map((q) => P(c + s * (w + 0.008 + (q[0]! + 0.295) * 0.0492), q[1]!, q[0]!)), [0, 0, e * s * 0.02]);
      // five sharp ribs across the front, bevelled at their ends
      const n = 5, p = (y1 - y0) / n;
      for (let i = 0; i < n; i++) {
        const a = y0 + i * p + 0.006, b = a + p - 0.012;
        m.sweep("crash", "x", rect(c - w + 0.006, c + w - 0.006, a, b), X(f + 0.01), rect(c - w + 0.055, c + w - 0.055, b - 0.022, b - 0.01), X(CRASH.d));
      }
      m.scope("grooves", () => block4(m, "greyDark", X(f + 0.02), X(f + 0.012 - 0.014), c, w, y0, p, n));
    });
  });
  m.scope("plough", () => {
    // the steel plate leaning forward to its foot, its lower corners cut, closed at both sides
    const at = (lat: number, t: number): Vec3 => P(lat, 0.44 - 0.33 * t, 0.36 - 0.24 * t);
    m.slab("steelDark", [at(-1.27, 0), at(1.27, 0), at(1.27, 0.6), at(1.08, 1), at(-1.08, 1), at(-1.27, 0.6)], [-e * 0.04, 0, 0]);
    for (const s of [1, -1]) m.slab("steelDark", [P(s * 1.27, 0.44, 0.38), P(s * 1.27, 0.242, 0.236), P(s * 1.27, 0.21, 0.5), P(s * 1.27, 0.44, 0.5)], [0, 0, e * s * 0.03]);
  });
  m.scope("coupler", () => {
    const y = 0.42, tip = -REACH;
    m.rod("under", P(0, y, 0.7), P(0, y, tip + 0.3), 0.1, 8);
    m.sweep("coupler", "x", rect(-0.2, 0.2, y - 0.14, y + 0.15), X(tip + 0.42), rect(-0.2, 0.2, y - 0.14, y + 0.15), X(tip + 0.1));
    // the face plate with the cone (the viewer's left) and the cup
    const pl: Array<[number, number]> = [[-0.22, y - 0.165], [0.22, y - 0.165], [0.245, y - 0.14], [0.245, y + 0.14], [0.22, y + 0.165], [-0.22, y + 0.165], [-0.245, y + 0.14], [-0.245, y - 0.14]];
    m.sweep("couplerPlate", "x", pl, X(tip + 0.11), pl, X(tip + 0.055));
    const disc = (lat: number, r: number): Array<[number, number]> => Array.from({ length: 12 }, (_, i): [number, number] => [-e * lat + r * Math.cos((Math.PI * i) / 6), y + r * Math.sin((Math.PI * i) / 6)]);
    m.sweep("couplerCone", "x", disc(-0.115, 0.1), X(tip + 0.06), disc(-0.115, 0.045), X(tip));
    m.sweep("under", "x", disc(0.115, 0.1), X(tip + 0.06), disc(0.115, 0.1), X(tip + 0.05));
    // the electric couplers' ribbed boxes either side, the cover plate over all with its yellow labels
    for (const s of [1, -1]) m.scope("electric box", () => {
      const [z0, z1] = [s * 0.365 - 0.095, s * 0.365 + 0.095];
      m.sweep("couplerBox", "x", rect(z0, z1, y - 0.17, y + 0.19), X(tip + 0.4), rect(z0, z1, y - 0.17, y + 0.19), X(tip + 0.05));
      for (let i = 0; i < 4; i++) m.sweep("under", "x", rect(z0 + 0.01, z1 - 0.01, y - 0.1 + i * 0.065, y - 0.062 + i * 0.065), X(tip + 0.06), rect(z0 + 0.02, z1 - 0.02, y - 0.09 + i * 0.065, y - 0.072 + i * 0.065), X(tip + 0.025));
      const t = (l: number, h: number): Vec3 => P(s * 0.365 + l, y + h, tip + 0.044);
      m.facets("label", [t(-0.03, -0.155), t(0.03, -0.155), t(0, -0.108)], [e, 0, 0]);
    });
    m.sweep("couplerBox", "x", rect(-0.5, 0.5, 0.632, 0.655), X(-0.36), rect(-0.5, 0.5, 0.632, 0.655), X(tip + 0.03));
    for (const s of [1, -1]) {
      const q = (l: number, d: number): Vec3 => P(s * l, 0.659, d);
      m.facets("label", [q(0.24, tip + 0.06), q(0.42, tip + 0.06), q(0.42, tip + 0.13), q(0.24, tip + 0.06), q(0.42, tip + 0.13), q(0.24, tip + 0.13)], [0, 1, 0]);
      // the air and control hoses back to the opening
      m.rod("under", P(s * 0.3, 0.52, tip + 0.38), P(s * 0.2, 0.6, 0.5), 0.03, 6);
    }
    // the lamp and the socket on the chin beside the opening
    for (const s of [1, -1]) m.sweep(s > 0 ? "socket" : "label2", "x", rect(-e * s * 0.5 - 0.035, -e * s * 0.5 + 0.035, 0.72, 0.84), X(0.2), rect(-e * s * 0.5 - 0.03, -e * s * 0.5 + 0.03, 0.725, 0.835), X(0.02));
  });
}

/** The dark lines in the grooves between a crash box's ribs. */
function block4(m: MeshBuilder, mat: string, xa: number, xb: number, c: number, w: number, y0: number, p: number, n: number): void {
  const [x0, x1] = [Math.min(xa, xb), Math.max(xa, xb)];
  for (let i = 1; i < n; i++) {
    const y = y0 + i * p, s: Array<[number, number]> = [[c - w + 0.02, y - 0.005], [c + w - 0.02, y - 0.005], [c + w - 0.02, y + 0.005], [c - w + 0.02, y + 0.005]];
    m.sweep(mat, "x", s, x0, s, x1);
  }
}

/** The face as the series kit takes it: the head above in place of its grid; the profile, plan and rows are the distant model's. */
export const HIMMELSTREPPE_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 0.6, reach: REACH, roofFrom: 3.24, first: 8.63,
  profile: [[B, 0.36], [0.42, 0.24], [1.01, 0], [1.6, 0.11], [2.3, 0.315], [S, 0.48], [3.24, 0.72], [3.46, 0.98], [C, JOIN]],
  corner: [[B, 0.13], [S, 0.13], [3.24, 0.12], [C, 0.1]],
  rows: [B, 0.42, 1.01, 1.59, S, 3.19, 3.24, C],
  bands: () => [[0, 0.42, "steelDark"], [0.42, 1.1, "gold"], [1.1, 3.24, "grey"], [3.24, 9, "gold"]],
  panes: [], lodGlass: { hw: 1.02, y: [1.68, 3.12] },
  own: drawHimmelstreppeHead,
};
