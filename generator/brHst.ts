// The InterCity 125 (HST), redrawn from photographs (assets/br-hst): the Class 43
// power car with its short steep wedge nose, and the Mark 3 coach. Both run on the
// series kit (shinkansen.ts); this module holds their measurements, their paint and
// everything the kit has no field for: the nose under the cab face, the louvres,
// the roof, the lettering, the underframes. d is metres behind the nose's tip on
// the power car and behind the body's end on the coach. See docs/models/uk-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { block } from "./dieselParts.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { clipY, unit, type Pt } from "./sliceLoft.ts";
import { halfSlice, sideAt, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";

type XMap = (d: number) => number;
type Livery = "swallow" | "blueGrey";

/** Where the cab face meets the body: the back of the cab's dome. */
const JOIN = 3.15;
/** The body's bottom, the paint's waistline, the cantrail (the roof's foot) and the crown. */
const BOTTOM = 1.11, WAIST = 2.04, CANT = 3.23, CROWN = 3.86;
/** The InterCity livery's stripes: red from 1.87 to 1.98, white up to 2.10. */
const RED = [1.87, 1.98] as const, WHITE_TOP = 2.1;

// ---------------------------------------------------------------------------
// Drawing on the body's skin

/**
 * A convex polygon [d, y] laid on side s of the body, `proud` off it: cut along the section's
 * own edges, so that it lies on the turned-under foot and on the roof's arc as on the side.
 */
function skin(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, pts: readonly Pt[], proud: number): void {
  const h = halfSlice(b, b.length / 2);
  for (let k = 1; k + 1 < h.length; k++) {
    const [za, ya] = h[k]!, [zb, yb] = h[k + 1]!;
    if (yb - ya < 1e-6) continue;
    const piece = clipY(pts as Pt[], ya, yb);
    if (piece.length < 3) continue;
    const l = Math.hypot(yb - ya, zb - za), n: Pt = [(yb - ya) / l, -(zb - za) / l];
    const p = piece.map(([d, y]): Vec3 => [X(d), y + n[1] * proud, s * (za + ((y - ya) / (yb - ya)) * (zb - za) + n[0] * proud)]);
    m.facets(mat, p.slice(1, -1).flatMap((q, i) => [p[0]!, q, p[i + 2]!]), [0, n[1], s * n[0]]);
  }
}
/** An edge at d from the skin out to `proud`, between two heights, facing the +d (dir 1) or -d side: it closes a strip that stands off the body. */
function skinEdge(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, d: number, y0: number, y1: number, proud: number, dir: number): void {
  const h = halfSlice(b, b.length / 2), out = grown(h, proud), at = (r: readonly Pt[], k: number, y: number): Pt => { const [p, q] = [r[k]!, r[k + 1]!], f = (y - h[k]![1]) / (h[k + 1]![1] - h[k]![1]); return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]; };
  for (let k = 1; k + 1 < h.length; k++) {
    const [lo, hi] = [Math.max(y0, h[k]![1]), Math.min(y1, h[k + 1]![1])];
    if (hi - lo < 1e-6) continue;
    const [p, q, r, t] = [at(h, k, lo), at(h, k, hi), at(out, k, hi), at(out, k, lo)].map(([z, y]): Vec3 => [X(d), y, s * z]) as [Vec3, Vec3, Vec3, Vec3];
    m.facets(mat, [p, q, r, p, r, t], [dir * Math.sign(X(1) - X(0)), 0, 0]);
  }
}
/** A strip over d0..d1 lying on the section grown by `proud`, its foot and head closed: it meets `skinEdge` at every kink of the arc. */
function shellStrip(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const h = halfSlice(b, b.length / 2), out = grown(h, proud);
  for (let k = 1; k + 1 < h.length; k++) {
    const [lo, hi] = [Math.max(y0, h[k]![1]), Math.min(y1, h[k + 1]![1])];
    if (hi - lo < 1e-6) continue;
    const on = (r: readonly Pt[], y: number): Pt => { const f = (y - h[k]![1]) / (h[k + 1]![1] - h[k]![1]), [p, q] = [r[k]!, r[k + 1]!]; return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]; };
    const P = (d: number, [z, y]: Pt): Vec3 => [X(d), y, s * z], [p, q] = [on(out, lo), on(out, hi)];
    m.facets(mat, [P(d0, p), P(d1, p), P(d1, q), P(d0, p), P(d1, q), P(d0, q)], [0, p[0] - q[0], s * (q[1] - p[1])]);
    for (const [y, end, o, dir] of [[lo, y0, p, -1], [hi, y1, q, 1]] as const) if (y === end) { const i = on(h, y); m.facets(mat, [P(d0, i), P(d1, i), P(d1, o), P(d0, i), P(d1, o), P(d0, o)], [0, dir, 0]); }
  }
}
/** A closed strip across the side at d, `w` wide and standing `proud`. */
function fin(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, d: number, w: number, y0: number, y1: number, proud: number): void {
  shellStrip(m, b, X, s, mat, d - w / 2, d + w / 2, y0, y1, proud);
  for (const e of [1, -1]) skinEdge(m, b, X, s, mat, d + (e * w) / 2, y0, y1, proud, e);
}
const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** The body's half width at height y. */
function halfAt(b: SliceBody, y: number): number {
  const h = halfSlice(b, b.length / 2);
  for (let k = 1; k + 1 < h.length; k++) if (y >= h[k]![1] && y <= h[k + 1]![1]) return h[k]![0] + ((y - h[k]![1]) / Math.max(1e-9, h[k + 1]![1] - h[k]![1])) * (h[k + 1]![0] - h[k]![0]);
  return h[1]![0];
}

/** Louvre blades over d0..d1 between two heights: each a wedge standing `out` from the skin at its foot. */
function louvres(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, n: number, out: number): void {
  for (let i = 0; i < n; i++) {
    const [ya, yb] = [y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 0.8)) / n], [za, zb] = [halfAt(b, ya), halfAt(b, yb)];
    const P = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
    const [f0, f1, t0, t1, r0, r1] = [P(d0, ya, za + out), P(d1, ya, za + out), P(d0, yb, zb + 0.004), P(d1, yb, zb + 0.004), P(d0, ya, za), P(d1, ya, za)];
    m.facets(mat, [f0, f1, t1, f0, t1, t0], [0, out, s * (yb - ya)]);
    m.facets(mat, [f0, f1, r1, f0, r1, r0], [0, -1, 0]);
    m.facets(mat, [f0, t0, r0], [X(0) - X(1), 0, 0]);
    m.facets(mat, [f1, t1, r1], [X(1) - X(0), 0, 0]);
  }
}

/** The letters' widths over a plain letter's, for lettering set as a word and not as a number. */
const NARROW: Record<string, number> = { I: 0.55, i: 0.5, t: 0.7, r: 0.75, "-": 0.7, C: 1.15, " ": 0.45, "1": 0.75 };

/** A word on side s centred at d, its foot at y, h tall, `em` a plain letter's advance, reading left to right from outside. */
function word(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, text: string, centre: number, y: number, h: number, em: number, stroke: number): void {
  const adv = (ch: string) => em * (NARROW[ch] ?? 1);
  let u = -[...text].reduce((t, ch) => t + adv(ch), 0) / 2;
  const tris: Pt[] = [];
  for (const ch of text) {
    const cell = Math.min(em, adv(ch) * 1.25);
    tris.push(...strokeText(ch, u + (adv(ch) - cell) / 2, y, h, cell, 0, false, stroke));
    u += adv(ch);
  }
  for (let i = 0; i < tris.length; i += 3) skin(m, b, X, s, mat, tris.slice(i, i + 3).map(([v, w]): Pt => [centre - s * v, w]), 0.008);
}

/** A handrail's centre stays this near the middle, so that the rail keeps inside the W6a gauge's 2.82 m. */
const RAIL_Z = 1.386;

/** A white handrail standing off side s at d, from y0 to y1, on a foot at each end. */
function handrail(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d: number, y0: number, y1: number, mat = "handrailWhite"): void {
  const z = (y: number, o: number) => s * Math.min(halfAt(b, y) + o, RAIL_Z);
  m.rod(mat, [X(d), y0, z(y0, 0.07)], [X(d), y1, z(y1, 0.07)], 0.022, 6);
  for (const y of [y0 + 0.03, y1 - 0.03]) m.rod(mat, [X(d), y, z(y, -0.01)], [X(d), y, z(y, 0.07)], 0.018, 5, false);
}

// ---------------------------------------------------------------------------
// The power car's front: the cab face from the body's bottom up, and the nose under it

/** The wedge's centre line [y, d], measured on four photographs of 43002: the crease 1.52 m up, the face raked back 43 degrees over it. */
const PROFILE: Pt[] = [[BOTTOM, 0.34], [1.3, 0.17], [1.52, 0], [2.04, 0.44], [2.46, 0.87], [3.13, 1.42], [CANT, 1.51], [3.38, 1.68], [3.48, 1.83], [3.57, 1.99], [3.66, 2.18], [3.75, 2.46], [3.82, 2.82], [3.849, 3.04], [CROWN, JOIN]];
const CORNER: Pt[] = [[BOTTOM, 0.75], [1.9, 0.75], [2.2, 0.6], [2.46, 0.44], [3.13, 0.42], [CANT, 0.48], [3.4, 0.65], [CROWN, 0.65]];
const CORNER_DEPTH: Pt[] = [[BOTTOM, 1.1], [1.9, 1.1], [2.2, 0.8], [2.46, 0.6], [2.69, 0.45], [3.06, 0.36], [CANT, 0.45], [3.4, 0.65], [3.66, 0.6], [3.75, 0.38], [3.82, 0.16], [CROWN, 0.02]];
const BULGE: Pt[] = [[BOTTOM, 0.09], [WAIST, 0.08], [2.46, 0.04], [3.13, 0.02], [3.4, 0.12], [3.75, 0.12], [3.82, 0.08], [CROWN, 0]];

/** The nose under the face: [height, half width, centre d, bow, corner radius, corner depth, back d]; its back rises as the bogie's arch. */
type ChinRow = readonly [number, number, number, number, number, number, number];
const CHIN: readonly ChinRow[] = [
  [0.53, 0.79, 0.98, 0.05, 0.34, 0.16, 1.58],
  [0.68, 0.94, 0.82, 0.06, 0.43, 0.38, 1.65],
  [0.88, 1.08, 0.6, 0.08, 0.57, 0.69, 1.82],
  [1.02, 1.18, 0.43, 0.085, 0.67, 0.93, 2.02],
];

/** The glazed lamp band across the nose, and the windscreen's rubber. */
const LAMP_BAND = { lat: 1.14, y: [1.575, 1.845] as const };
const SCREEN = { lat: 0.87, y: [2.45, 3.13] as const, r: 0.12 };
/** The cab's side window: its five corners [d, y]. */
const CAB_WINDOW: Pt[] = [[1.5, 2.2], [1.97, 2.22], [1.94, 3.08], [1.72, 3.06], [1.45, 2.69]];
const CAB_DOOR = { d: [2.31, 2.86] as const, y: [1.51, 3.17] as const, glass: [2.4, 2.78, 2.2, 3.08] as const };

/** Inside the polygon grown by g all round (a window's rubber round its glass). */
function inside(pts: readonly Pt[], x: number, y: number, g = 0): boolean {
  const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[(i + 1) % pts.length]!, l = Math.hypot(bx - ax, by - ay);
    const off = (px: number, py: number) => ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / l;
    if (off(x, y) * Math.sign(off(cx, cy)) < -g) return false;
  }
  return true;
}
const rounded = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, r: number): boolean => {
  const dx = Math.max(x0 + r - x, x - (x1 - r), 0), dy = Math.max(y0 + r - y, y - (y1 - r), 0);
  return dx * dx + dy * dy <= r * r + 1e-12;
};

/** The InterCity livery's yellow front: its back edge [y, d], from the lamp band's end down and back to the nose's foot (at BOTTOM on a column of the face's grid). */
const YELLOW_BACK: [Pt, Pt, Pt] = [[0.53, 1.12], [BOTTOM, 0.919], [RED[0], 0.64]];
const yellowBack = (y: number): number => {
  const [a, b, e] = YELLOW_BACK, [p, q] = y < b[0] ? [a, b] : [b, e];
  return p[1] + ((y - p[0]) / (q[0] - p[0])) * (q[1] - p[1]);
};

/** The cab's paint: the livery's bands all round, the dome over the cantrail line, the lamp band and the panes. */
function faceLayers(livery: Livery): NoseLayer[] {
  const band = (mat: string, y0: number, y1: number): NoseLayer => ({ mat, name: `${mat} ${y0}`, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 });
  const front = (q: NoseQuery) => Math.abs(q.u) <= 2;
  const pane = (mat: string, g: number): NoseLayer => {
    const [y0, y1] = [SCREEN.y[0] + g, SCREEN.y[1] - g];
    // a little wider at its foot
    return { mat, name: `front pane ${mat}`, where: { face: true, y: [y0, y1] }, inside: (q) => front(q) && rounded(q.lat / (1 + 0.05 * (SCREEN.y[1] - q.y)), q.y, -SCREEN.lat + g, SCREEN.lat - g, y0, y1, SCREEN.r - g * 0.6) };
  };
  const side = (mat: string, g: number): NoseLayer => ({ mat, name: `cab side ${mat}`, where: { y: [2.1, 3.15] }, inside: (q) => Math.abs(q.lat) > 1.05 && inside(CAB_WINDOW, q.d, q.y, g) });
  const [g0, g1, h0, h1] = CAB_DOOR.glass;
  const doorGlass = (mat: string, g: number): NoseLayer => ({ mat, name: `cab door ${mat}`, where: { side: true, y: [h0 - 0.05, h1 + 0.05] }, inside: (q) => q.side && rounded(q.d, q.y, g0 - g, g1 + g, h0 - g, h1 + g, 0.06 + g) });
  const yellowFront: NoseLayer = { mat: "yellow", name: "yellow front", where: { y: [0, RED[0]] }, inside: (q) => q.y <= RED[0] && q.d <= yellowBack(q.y) };
  return [
    ...(livery === "blueGrey"
      ? [band("yellow", 0, WAIST), band("blue", WAIST, CANT)]
      : [band("white", 0, RED[0]), band("red", RED[0], RED[1]), band("white", RED[1], WHITE_TOP), band("dark", WHITE_TOP, CANT), yellowFront]),
    band("dome", CANT, 9), band("cantLine", CANT - 0.022, CANT + 0.01),
    { mat: "black", name: "lamp band", where: { face: true, y: LAMP_BAND.y }, inside: (q) => front(q) && rounded(q.lat, q.y, -LAMP_BAND.lat, LAMP_BAND.lat, LAMP_BAND.y[0], LAMP_BAND.y[1], 0.13) },
    pane("rubber", 0), pane("cabGlass", 0.06), side("rubber", 0.03), side("cabGlass", 0), doorGlass("rubber", 0.03), doorGlass("cabGlass", 0),
  ];
}

/** A point of the nose under the face at (u, y), u as on the face (0..1 its flat middle, 1..2 its corner, 2..3 the side back to the arch). */
function chinAt(n: CabNose, u: number, y: number): Vec3 {
  const au = Math.abs(u), sg = u < 0 ? -1 : 1, last = CHIN[CHIN.length - 1]!;
  // the seam with the face: on the face's own base columns
  const seam = (v: number): Vec3 => {
    if (v >= 2) {
      const q = n.at(sg * 2, BOTTOM);
      return [q.p[0] - n.s.e * (v - 2) * (2.4 - q.d), BOTTOM, q.p[2]];
    }
    const [cf, cc] = n.s.cols!, count = v <= 1 ? cf : cc, base = v <= 1 ? 0 : 1, i = Math.min(Math.floor((v - base) * count + 1e-9), count - 1);
    const [a, b] = [n.at(sg * (base + i / count), BOTTOM).p, n.at(sg * (base + (i + 1) / count), BOTTOM).p], t = (v - base) * count - i;
    return [a[0] + (b[0] - a[0]) * t, BOTTOM, a[2] + (b[2] - a[2]) * t];
  };
  const own = ([, hw, d0, bow, rad, dep, back]: ChinRow, yy: number): Vec3 => {
    const a = hw - rad;
    let lat = hw, d: number;
    if (au <= 1) [lat, d] = [au * a, d0 + bow * au * au];
    else if (au <= 2) { const th = ((au - 1) * Math.PI) / 2; [lat, d] = [a + rad * Math.sin(th), d0 + bow + dep * (1 - Math.cos(th))]; }
    else d = d0 + bow + dep + (au - 2) * (back - d0 - bow - dep);
    return [n.s.e * (n.s.xTip - d), yy, -n.s.e * sg * lat];
  };
  if (y >= last[0] - 1e-9) {
    const t = (y - last[0]) / (BOTTOM - last[0]), p = own(last, y), q = seam(au);
    return [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t];
  }
  let i = 0;
  while (i + 2 < CHIN.length && y > CHIN[i + 1]![0]) i++;
  const [a, b] = [CHIN[i]!, CHIN[i + 1]!], t = (y - a[0]) / (b[0] - a[0]);
  return own(a.map((v, k) => v + (b[k]! - v) * t) as unknown as ChinRow, y);
}

/** The nose's surface at (lat, y), over the seam and under it, with its outward normal. */
function noseAt(n: CabNose, lat: number, y: number): { p: Vec3; n: Vec3 } {
  if (y >= BOTTOM) { const u = n.uAt(lat, y); return { p: n.at(u, y).p, n: n.normal(u, y) }; }
  // u by bisection: the lateral position grows with u
  let [a, b] = [0, 2];
  for (let k = 0; k < 24; k++) { const v = (a + b) / 2; if (Math.abs(chinAt(n, v, y)[2]) < Math.abs(lat)) a = v; else b = v; }
  const u = ((lat < 0 ? -1 : 1) * (a + b)) / 2, h = 0.01, p = chinAt(n, u, y), q = chinAt(n, u, y - h), r = chinAt(n, u + h, y), l = chinAt(n, u - h, y);
  const [ax, ay, az] = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], [bx, by, bz] = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  let k = unit([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]);
  if (k[0] * n.s.e < 0) k = [-k[0], -k[1], -k[2]];
  return { p, n: k };
}
const noseDecal = (m: MeshBuilder, n: CabNose, mat: string, tris: readonly Pt[], proud: number): void => {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const q = [0, 1, 2].map((k) => noseAt(n, tris[i + k]![0], tris[i + k]![1]));
    m.facets(mat, q.map(({ p, n: v }): Vec3 => [p[0] + v[0] * proud, p[1] + v[1] * proud, p[2] + v[2] * proud]), q[0]!.n);
  }
};
const quad = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];

/** The nose under the cab face: its painted skin back to the bogie's arch, its underside and its dark back. */
function chin(m: MeshBuilder, n: CabNose, livery: Livery): void {
  const ys = [...CHIN.map((r) => r[0]), BOTTOM], back = 3, depthOf = (p: Vec3) => n.s.xTip - n.s.e * p[0];
  // the face's own columns (six across the flat, eight round the corner), the paint's edge on the fifth round the corner: where the row's d reaches the yellow's back
  const edge = ys.map((y) => { let [a, b] = [1, 2]; for (let k = 0; k < 24; k++) { const v = (a + b) / 2; if (depthOf(chinAt(n, v, y)) < yellowBack(y)) a = v; else b = v; } return a; });
  const cols = (i: number): number[] => [...[0, 1, 2, 3, 4, 5, 6].map((k) => k / 6), ...[1, 2, 3, 4, 5].map((k) => 1 + ((edge[i]! - 1) * k) / 5), ...[1, 2, 3].map((k) => edge[i]! + ((2 - edge[i]!) * k) / 3), back];
  m.scope("nose", () => {
    for (const sg of [1, -1])
      for (let i = 0; i + 1 < ys.length; i++) {
        const [a, b] = [cols(i), cols(i + 1)];
        for (let k = 0; k + 1 < a.length; k++) {
          if (a[k + 1]! - a[k]! < 1e-5 && b[k + 1]! - b[k]! < 1e-5) continue;
          const [p, q, r, t] = [chinAt(n, sg * a[k]!, ys[i]!), chinAt(n, sg * a[k + 1]!, ys[i]!), chinAt(n, sg * b[k + 1]!, ys[i + 1]!), chinAt(n, sg * b[k]!, ys[i + 1]!)];
          // outward: ahead, to the side and down
          m.facets(livery === "blueGrey" || k < 11 ? "yellow" : "white", [p, q, r, p, r, t], [n.s.e * (k < 13 ? 1 : 0.05), -0.4, -n.s.e * sg * (k < 6 ? 0 : 0.8)]);
        }
      }
  });
  m.scope("nose back", () => {
    for (let i = 0; i + 1 < ys.length; i++) {
      const [p, q, r, t] = [chinAt(n, -back, ys[i]!), chinAt(n, back, ys[i]!), chinAt(n, back, ys[i + 1]!), chinAt(n, -back, ys[i + 1]!)];
      m.facets("under", [p, q, r, p, r, t], [-n.s.e, 0, 0]);
    }
    const ring = [...cols(0).slice(1).reverse().map((u) => -u), ...cols(0)].map((u) => chinAt(n, u, ys[0]!));
    m.facets("under", ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!]), [0, -1, 0]);
  });
}

/** What stands on the front: the lamps and the horn grille in their band, the ledge and wiper, the hatch with the set's number, the guard irons. */
function frontFittings(m: MeshBuilder, n: CabNose, livery: Livery): void {
  chin(m, n, livery);
  m.scope("lamps", () => {
    // upright round lamps behind the band's raked glazing: on the slope each is longer up the face, round from ahead
    const oval = (r: number): Pt[] => Array.from({ length: 14 }, (_, i) => [r * Math.cos((i * Math.PI) / 7), r * 1.2 * Math.sin((i * Math.PI) / 7)]);
    for (const sg of [-1, 1]) for (const [k, lat] of [0.71, 0.96].entries()) m.scope(`lamp ${sg < 0 ? k + 1 : k + 3}`, () => {
      n.plate("frameSilver", sg * lat, 1.71, oval(0.1), 0.012, 0.02);
      n.plate(k === 0 ? "lampHead" : "lampDim", sg * lat, 1.71, oval(0.087), 0.02, 0.008);
      if (k === 1) n.plate("lampRed", sg * lat, 1.71, oval(0.022), 0.026, 0.006);
    });
  });
  m.scope("horn grille", () => {
    noseDecal(m, n, "grille", quad(-0.42, 0.42, 1.565, 1.85), 0.012);
    for (let i = 0; i < 16; i++) { const x = -0.39 + (0.78 * i) / 15; noseDecal(m, n, "hornBar", quad(x - 0.009, x + 0.009, 1.58, 1.835), 0.022); }
  });
  m.scope("ledge", () => {
    for (let i = 0; i < 4; i++) { const w = 0.86, x = -w + (w * i) / 2; n.plate("rubber", x + w / 4, 2.395, [[-w / 4, -0.016], [w / 4, -0.016], [w / 4, 0.016], [-w / 4, 0.016]], 0.045, 0.06); }
  });
  m.scope("wiper", () => {
    const at = (lat: number, y: number, o: number): Vec3 => { const q = noseAt(n, lat, y); return [q.p[0] + q.n[0] * o, q.p[1] + q.n[1] * o, q.p[2] + q.n[2] * o]; };
    m.rod("rubber", at(0.02, 2.47, 0.0), at(0.02, 2.47, 0.05), 0.03, 6);
    m.rod("rubber", at(0.02, 2.47, 0.04), at(-0.44, 2.63, 0.04), 0.012, 5);
    m.rod("rubber", at(-0.16, 2.52, 0.03), at(-0.68, 2.74, 0.03), 0.009, 5);
  });
  m.scope("hatch", () => {
    const t = 0.006;
    for (const [y0, y1] of [[0.77, BOTTOM], [BOTTOM, 1.38]] as const) for (const x of [-0.5, 0.5]) noseDecal(m, n, "yellowSeam", quad(x - t, x + t, y0, y1), 0.005);
    for (const y of [0.77, 1.38]) for (let i = 0; i < 4; i++) noseDecal(m, n, "yellowSeam", quad(-0.5 + i * 0.25, -0.25 + i * 0.25, y - t, y + t), 0.005);
    n.plate("yellow", 0, 1.27, [[-0.035, -0.05], [0.035, -0.05], [0.035, 0.05], [-0.035, 0.05]], 0.03, 0.04);
  });
  // the set's number, in black across the hatch
  if (livery === "blueGrey") m.scope("set number", () => {
    const h = 0.12, w = 0.088, gap = 0.028, text = "253 001";
    noseDecal(m, n, "setNumber", strokeText(text, -(7 * w + 6 * gap) / 2, 0.975, h, w, gap, false, 0.024), 0.008);
  });
  m.scope("guard irons", () => {
    for (const sg of [-1, 1]) { const z = 0.74 * sg, x = n.s.e * (n.s.xTip - 1.42); block(m, "under", x - 0.02, x + 0.02, 0.14, 0.6, z - 0.04, z + 0.04); }
  });
}

function cabFace(livery: Livery): SeriesCabFace {
  return {
    dJoin: JOIN, profile: PROFILE, corner: CORNER, cornerDepth: CORNER_DEPTH, bulge: BULGE, cols: [6, 8, 1, 2],
    // a row at every height the paint changes at
    rows: [BOTTOM, 1.3, 1.52, 1.71, RED[0], ...(livery === "blueGrey" ? [WAIST] : [RED[1], WHITE_TOP]), 2.2, 2.46, 2.69, 3.06, CANT - 0.022, CANT + 0.01, 3.38, 3.48, 3.57, 3.66, 3.75, 3.82, 3.849, CROWN],
    bands: () => [[0, 9, livery === "blueGrey" ? "blue" : "dark"]], roofFrom: CROWN - 0.005, panes: [], reach: 0, first: JOIN + 1.4,
    layers: faceLayers(livery), fittings: (m, n) => frontFittings(m, n, livery),
    lodBands: livery === "blueGrey"
      ? [[0, WAIST, "yellow"], [WAIST, CANT, "blue"], [CANT, 9, "dome"]]
      : [[0, 1.55, "yellow"], [1.55, RED[0], "black"], [RED[0], RED[1], "red"], [RED[1], WHITE_TOP, "white"], [WHITE_TOP, CANT, "dark"], [CANT, 9, "dome"]],
    lodGlass: { hw: 0.84, y: [2.46, 3.1] },
    lod: {
      profile: [[0.6, 0.92], [BOTTOM, 0.34], [1.55, 0.03], [WAIST, 0.44], [CANT, 1.51], [3.66, 2.28], [CROWN, JOIN]], rows: [0.6, 1.55, WAIST, CANT, 3.66, CROWN],
      corner: [[0.6, 0.6], [WAIST, 0.6], [CANT, 0.5]], cornerDepth: [[0.6, 0.6], [WAIST, 0.9], [CANT, 0.5]], bulge: 0.06,
    },
  };
}

// ---------------------------------------------------------------------------
// The power car behind its cab. The body's own d starts at the cab face's join

/** The side's slanted paint edge ahead of the radiator [d, y], in both liveries. */
const SLANT: [Pt, Pt] = [[9.78, BOTTOM], [10.4, WAIST]];
const RADIATOR = { d: [10.45, 12.78] as const, y: [1.29, 2.91] as const };
const VAN_DOOR = [14.8, 16.03] as const;

/** The rubber round a door's opening and behind its leaf's edges, closing the slit between them. */
function doorSeal(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d0: number, d1: number, y0: number, y1: number): void {
  const strip = (a: number, e: number, lo: number, hi: number) => skin(m, b, X, s, "rubber", box(a, e, lo, hi), 0.0062);
  for (const [a, e] of [[d0 - 0.012, d0 + 0.026], [d1 - 0.026, d1 + 0.012]] as const) strip(a, e, y0 - 0.012, y1 + 0.012);
  for (const [a, e] of [[y0 - 0.012, y0 + 0.026], [y1 - 0.026, y1 + 0.012]] as const) strip(d0 + 0.026, d1 - 0.026, a, e);
  // the leaf hangs straight while the side under it turns in: close the wedge between them at its foot and its two edges
  const Y = b.Y(b.length / 2), wall = (y: number) => sideAt(b, b.length / 2, y, 1).z + 0.0068, lo = y0 - 0.006;
  const P = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z], [e0, e1] = [d0 - 0.006, d1 + 0.006];
  const foot = [P(e0, lo, halfAt(b, lo) - 0.01), P(e1, lo, halfAt(b, lo) - 0.01), P(e1, lo, wall(lo)), P(e0, lo, wall(lo))] as const;
  m.facets("rubber", [foot[0], foot[1], foot[2], foot[0], foot[2], foot[3]], [0, -1, 0]);
  m.facets("rubber", quad(d0 + 0.026, d1 - 0.026, lo, y0 + 0.026).map(([d, y]) => P(d, y, wall(y))), [0, 0, s]);
  for (const [d, dir] of [[e0, -1], [e1, 1]] as const) {
    m.facets("rubber", [P(d, lo, halfAt(b, lo) - 0.01), P(d, lo, wall(lo)), P(d, Y + 0.02, wall(Y + 0.02))], [dir * Math.sign(X(1) - X(0)), 0, 0]);
    // the narrow face beside and behind the leaf's edge
    const [a, e] = dir < 0 ? [d, d0 + 0.026] : [d1 - 0.026, d];
    m.facets("rubber", [P(a, lo, wall(lo)), P(e, lo, wall(lo)), P(e, Y + 0.02, wall(Y + 0.02)), P(a, lo, wall(lo)), P(e, Y + 0.02, wall(Y + 0.02)), P(a, Y + 0.02, wall(Y + 0.02))], [0, 0, s]);
  }
}

/** The British Rail double arrow round (d, y), h tall: two rails with the arrows' heads across them. */
function doubleArrow(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, d: number, y: number, h: number): void {
  // in units of h, u to the reader's right, about the middle
  const bar = 0.075, polys: Pt[][] = [
    [[-0.78, 0.2 - bar], [0.78, 0.2 - bar], [0.78, 0.2 + bar], [-0.78, 0.2 + bar]],
    [[-0.78, -0.2 - bar], [0.78, -0.2 - bar], [0.78, -0.2 + bar], [-0.78, -0.2 + bar]],
    [[-0.24, 0.5], [0.0, 0.5], [0.36, 0.2], [0.12, 0.2]],
    [[0.12, 0.2], [0.36, 0.2], [-0.12, -0.2], [-0.36, -0.2]],
    [[-0.36, -0.2], [-0.12, -0.2], [0.24, -0.5], [0.0, -0.5]],
  ];
  polys.forEach((p, i) => skin(m, b, X, s, mat, p.map(([u, v]): Pt => [d - s * u * h, y + v * h]), 0.007 + 0.0012 * Math.max(0, i - 1)));
}

/** The InterCity swallow, silver, flying toward the cab: body and tail, and its two wings. */
function swallow(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d: number, y: number): void {
  const polys: Pt[][] = [
    [[-0.34, 0.02], [-0.2, 0.09], [0.1, 0.05], [0.18, 0.0], [0.05, -0.05], [-0.18, -0.03]],
    [[0.1, 0.05], [0.56, 0.12], [0.18, 0.0]], [[0.1, -0.03], [0.18, 0.0], [0.5, -0.08]],
    [[-0.14, 0.07], [0.06, 0.06], [0.26, 0.42]], [[-0.14, -0.03], [0.05, -0.05], [0.12, -0.38]],
  ];
  polys.forEach((p, i) => skin(m, b, X, s, "silver", p.map(([u, v]): Pt => [d + u, y + v]), 0.007 + 0.001 * i));
}

/** The hoop behind the cab's dome and the cowl it leads into, the plated middle, the cooling fan's grille. */
function powerRoof(m: MeshBuilder, b: SliceBody, X: XMap): void {
  const h = halfSlice(b, 1).slice(-9), fwd = Math.sign(X(0) - X(1));
  m.scope("hoop", () => {
    const out = h.map(([z, y], i): Pt => { const a = Math.atan2((y - CANT) / 0.34, z), r = 0.012 + 0.035 * Math.sin((Math.PI / 2) * (i / (h.length - 1))); return [i === h.length - 1 ? 0 : z + r * Math.cos(a) * 0.6, y + r * Math.sin(a)]; });
    for (const s of [1, -1]) for (let i = 1; i + 1 < h.length; i++) {
      const [p, q, r, t] = [h[i]!, h[i + 1]!, out[i + 1]!, out[i]!];
      const P = (d: number, a: Pt): Vec3 => [X(d), a[1], s * a[0]];
      m.facets("roofBlack", [P(0, t), P(0.14, t), P(0.14, r), P(0, t), P(0.14, r), P(0, r)], [0, t[0] - r[0], s * (r[1] - t[1])]);
      for (const [d, e] of [[0, 1], [0.14, -1]] as const) m.facets("roofBlack", [P(d, p), P(d, q), P(d, r), P(d, p), P(d, r), P(d, t)], [e * fwd, 0, 0]);
    }
  });
  m.scope("cowl", () => {
    const ring = (k: number): Array<[number, number]> => [[-0.98, 3.55], [0.98, 3.55], [0.95, 3.66 + 0.02 * k], [0.62, 3.83 + 0.04 * k], [0.36, 3.87 + 0.05 * k], [-0.36, 3.87 + 0.05 * k], [-0.62, 3.83 + 0.04 * k], [-0.95, 3.66 + 0.02 * k]];
    m.sweep("roofBlack", "x", ring(0.5), X(3.2), ring(1), X(0.1));
    // the exhaust's mouths behind it
    const x = X(3.45);
    block(m, "exhaust", x - 0.16, x + 0.16, 3.78, 3.93, -0.2, 0.2);
    m.emit("smoke", [x, 3.93, 0], 0.09);
  });
  m.scope("roof plates", () => {
    block(m, "roofBlack", X(7.2), X(3.8), 3.75, 3.89, -0.7, 0.7);
    for (const d of [4.4, 5.1, 5.8, 6.5]) block(m, "slat", X(d + 0.03), X(d - 0.03), 3.86, 3.905, -0.66, 0.66);
    for (const s of [1, -1]) for (const d of [4.1, 4.75, 5.45, 6.15, 6.8]) block(m, "roofBlack", X(d + 0.12), X(d - 0.12), 3.66, 3.76, s > 0 ? 0.78 : -0.9, s > 0 ? 0.9 : -0.78);
  });
  m.scope("fan grille", () => {
    block(m, "roofBlack", X(9.65), X(7.35), 3.72, 3.885, -0.8, 0.8);
    block(m, "grille", X(9.55), X(7.45), 3.8, 3.9, -0.7, 0.7);
    for (let i = 1; i < 14; i++) { const z = -0.7 + i * 0.1; block(m, "slat", X(9.53), X(7.47), 3.89, 3.91, z - 0.012, z + 0.012); }
  });
}

/** Roof ribs along d0..d1: thin strips on the arc. */
function ribs(m: MeshBuilder, b: SliceBody, X: XMap, d0: number, d1: number, heights: readonly number[]): void {
  for (const s of [1, -1]) for (const y of heights) skin(m, b, X, s, "roofRib", box(d0, d1, y - 0.006, y + 0.006), 0.003);
}

/** The outer half of the section moved `out` off itself, its corners mitred, so that a wall closes flush on `skin` strips laid as far off. */
function grown(h: readonly Pt[], out: number): Pt[] {
  const n = h.slice(1).map((q, i): Pt => { const p = h[i]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  return h.map(([z, y], i): Pt => {
    if (z < 1e-9) return [0, y + (i === 0 ? -out : out)];
    const [a, b] = [n[i - 1] ?? n[i]!, n[i] ?? n[i - 1]!], k = out / (1 + a[0] * b[0] + a[1] * b[1]);
    return [z + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k];
  });
}

/** A black end wall over the body's own at d (dir +1 its rear end, -1 its front), its edge carried `wrap` round the sides, with two yellow warning plates. */
function endWall(m: MeshBuilder, b: SliceBody, X: XMap, d: number, dir: number, wrap: number): void {
  const h = halfSlice(b, 1), out = dir * Math.sign(X(1) - X(0)), x = X(d) + out * 0.004, h9 = grown(h, 0.009),
    ring: Pt[] = [...h9, ...h9.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])];
  m.facets("endBlack", ring.slice(1, -1).flatMap((p, i) => [ring[0]!, p, ring[i + 2]!].map(([z, y]): Vec3 => [x, y, z])), [out, 0, 0]);
  for (const s of [1, -1]) {
    shellStrip(m, b, X, s, "endBlack", Math.min(d + dir * 0.004, d - dir * wrap), Math.max(d + dir * 0.004, d - dir * wrap), 0, 9, 0.009);
    skinEdge(m, b, X, s, "endBlack", d - dir * wrap, 0, 9, 0.009, -dir);
    const z = s * 0.98;
    m.facets("plateYellow", quad(z - 0.06, z + 0.06, 2.75, 2.93).map(([a, y]): Vec3 => [x + out * 0.006, y, a]), [out, 0, 0]);
  }
}

function powerFittings(livery: Livery): NonNullable<ShinkansenSeries["fittings"]> {
  const blue = livery === "blueGrey";
  return (m, b, X, car) => {
    // d behind the nose's tip on the side
    const T: XMap = (d) => X(d - JOIN), L = car.length + JOIN;
    for (const s of [1, -1]) m.scope(s > 0 ? "right side fittings" : "left side fittings", () => {
      const paint = (mat: string, pts: readonly Pt[], proud: number) => skin(m, b, T, s, mat, pts, proud);
      const [e0, e1] = SLANT;
      m.scope("paint", () => {
        if (blue) {
          paint("yellow", [[JOIN, 1.131], [e0[0] + 0.013, 1.131], e1, [JOIN, WAIST]], 0.003);
          // the van's grey panel with its white lining, round the guard's door
          paint("grey", [[12.79, WAIST], [VAN_DOOR[0], WAIST], [VAN_DOOR[0], 3.09], [13.55, 3.09]], 0.003);
          paint("grey", box(VAN_DOOR[1], L, WAIST, 3.09), 0.003);
          for (const y of [WAIST, 3.09]) for (const [p, q] of [[y === WAIST ? 12.79 : 13.55, VAN_DOOR[0]], [VAN_DOOR[1], L]] as const) paint("white", box(p, q, y - 0.012, y + 0.012), 0.0045);
          paint("white", [[12.77, WAIST], [12.81, WAIST], [13.57, 3.09], [13.53, 3.09]], 0.006);
        } else paint("dark", [[e0[0] + 0.013, 1.131], [12.92, 1.131], [13.35, WHITE_TOP], [10.44, WHITE_TOP]], 0.003);
        paint("cantLine", box(13.05, L, CANT - 0.022, CANT + 0.01), 0.004);
      });
      m.scope("lettering", () => {
        if (blue) {
          doubleArrow(m, b, T, s, "markWhite", 4.55, 2.68, 0.64);
          word(m, b, T, s, "titling", "Inter-City 125", 7.2, 2.54, 0.4, 0.31, 0.034);
        } else {
          swallow(m, b, T, s, 4.35, 2.68);
          word(m, b, T, s, "markWhite", "INTERCITY", 7.35, 2.44, 0.48, 0.46, 0.075);
        }
      });
      m.scope("radiator", () => {
        const { d: [d0, d1], y: [y0, y1] } = RADIATOR, blade = blue ? "blueBlade" : "darkBlade";
        paint("grille", box(d0, d1, y0, y1), 0.006);
        louvres(m, b, T, s, blade, d0 + 0.04, d1 - 0.04, y0 + 0.04, y1 - 0.02, 19, 0.03);
        for (let i = 0; i <= 4; i++) { const d = d0 + ((d1 - d0) * i) / 4; fin(m, b, T, s, blade, d, 0.04, y0, y1, 0.034); }
      });
      m.scope("cantrail louvres", () => {
        paint("grille", box(3.34, 12.92, 3.25, 3.6), 0.005);
        louvres(m, b, T, s, "blade", 3.34, 12.92, 3.25, 3.6, 5, 0.045);
        for (let i = 0; i <= 6; i++) { const d = 3.34 + ((12.92 - 3.34) * i) / 6; fin(m, b, T, s, "roofBlack", d, 0.04, 3.25, 3.62, 0.05); }
        fin(m, b, T, s, "silver", 10.46, 0.06, CANT, 3.66, 0.056);
      });
      m.scope("cab door", () => {
        const [d0, d1] = CAB_DOOR.d, [y0, y1] = CAB_DOOR.y, t = 0.007, low = blue ? "yellowSeam" : "whiteSeam";
        for (const d of [d0, d1]) { paint(low, box(d - t, d + t, y0, blue ? WAIST : RED[0]), 0.004); paint("seam", box(d - t, d + t, blue ? WAIST : WHITE_TOP, y1), 0.004); }
        paint(low, box(d0, d1, y0 - t, y0 + t), 0.005);
        paint("seam", box(d0, d1, y1 - t, y1 + t), 0.005);
        paint("rubber", box(d1 - 0.14, d1 - 0.05, 1.74, 1.77), 0.02);
        for (const d of [2.2, 2.94]) handrail(m, b, T, s, d, 1.55, 2.95);
        // the drain slot over the door, and the warning label behind it
        paint("grille", box(2.35, 2.95, 3.3, 3.335), 0.006);
        paint("plateYellow", box(3.2, 3.29, 2.98, 3.16), 0.006);
      });
      m.scope("sockets", () => {
        paint("socketRed", box(1.68, 1.84, 1.37, 1.57), 0.012);
        paint("black", box(1.71, 1.81, 1.41, 1.53), 0.016);
        block(m, blue ? "yellow" : "white", T(4.18), T(3.83), 1.06, 1.18, s > 0 ? 1.2 : -1.34, s > 0 ? 1.34 : -1.2);
        paint(blue ? "yellowSeam" : "whiteSeam", box(JOIN, 9.9, 1.4, 1.41), 0.0045);
      });
      m.scope("van", () => { handrail(m, b, T, s, 14.68, 1.52, 2.94); doorSeal(m, b, T, s, ...VAN_DOOR, 1.19, 3.14); });
      m.scope("dampers", () => {
        for (const t of car.trucks) {
          const x = X(t);
          m.rod("damper", [x + 0.62, 0.74, s * 1.17], [x + 0.62, 1.09, s * 1.17], 0.055, 8);
          m.rod("damper", [x + 0.05, 1.0, s * 1.17], [x + 0.52, 1.0, s * 1.17], 0.05, 8);
          block(m, "under", x - 0.02, x + 0.06, 0.92, 1.13, s > 0 ? 1.0 : -1.24, s > 0 ? 1.24 : -1.0);
        }
      });
      m.scope("equipment", () => {
        const [z0, z1] = [s > 0 ? 1.0 : -1.23, s > 0 ? 1.23 : -1.0];
        for (const [d0, d1, y0] of [[6.35, 7.25, 0.62], [7.4, 8.65, 0.45], [8.85, 10.3, 0.42], [10.4, 11.7, 0.42]] as const) block(m, "case", T(d1), T(d0), y0, 1.13, z0, z1);
        block(m, "plateYellow", T(8.79), T(8.72), 0.42, 1.12, s > 0 ? 1.16 : -1.22, s > 0 ? 1.22 : -1.16);
        for (const [d0, d1] of [[9.0, 9.4], [9.7, 10.1], [10.6, 11.0], [11.15, 11.55]] as const) {
          block(m, "under", T(d1 + 0.05), T(d0 - 0.05), 0.5, 1.02, s > 0 ? 1.22 : -1.245, s > 0 ? 1.245 : -1.22);
          block(m, "plateYellow", T(d1), T(d0), 0.93, 0.955, s > 0 ? 1.24 : -1.252, s > 0 ? 1.252 : -1.24);
        }
      });
    });
    m.scope("roof", () => powerRoof(m, b, X));
    m.scope("van roof ribs", () => ribs(m, b, T, 13.05, L - 0.3, [3.5, 3.63, 3.81]));
    m.scope("underframe", () => {
      block(m, "case", T(11.6), T(6.4), 0.55, 1.12, -1.02, 1.02);
      // the sill plate under the cab's back
      block(m, "under", X(0.12), X(-0.1), 1.095, 1.15, -1.225, 1.225);
    });
    m.scope("end wall", () => {
      endWall(m, b, X, car.length, 1, 0.05);
      // the pipes' red cocks under the corners
      for (const s of [1, -1]) block(m, "socketRed", T(L), T(L - 0.16), 0.93, 1.09, s > 0 ? 0.86 : -1.0, s > 0 ? 1.0 : -0.86);
    });
  };
}

// ---------------------------------------------------------------------------
// The Mark 3 coach: eight wide windows between a narrow one at each end, a slam door at each corner

const COACH_BODY = 22.5, COACH_CROWN = 3.81;
/** The passenger windows' width and pitch, the narrow lavatory windows' span from the body's end. */
const BAY = { w: 1.78, pitch: 2.18 }, LAVATORY = [1.7, 2.32] as const;
const COACH_DOOR = [0.14, 1.08] as const;
const flip = ([a, b]: readonly [number, number]): [number, number] => [COACH_BODY - b, COACH_BODY - a];
const BAYS: Array<[number, number]> = Array.from({ length: 8 }, (_, i) => { const d = COACH_BODY / 2 + (i - 3.5) * BAY.pitch; return [d - BAY.w / 2, d + BAY.w / 2]; });

function coachFittings(livery: Livery): NonNullable<ShinkansenSeries["fittings"]> {
  const blue = livery === "blueGrey";
  return (m, b, X, car) => {
    const L = car.length, [c0, c1] = [car.trucks[0]! + 2.12, car.trucks[1]! - 2.12];
    for (const s of [1, -1]) m.scope(s > 0 ? "right side fittings" : "left side fittings", () => {
      const paint = (mat: string, pts: readonly Pt[], proud: number) => skin(m, b, X, s, mat, pts, proud);
      if (blue) for (const y of [WAIST, 3.09]) paint("white", box(COACH_DOOR[1], L - COACH_DOOR[1], y - 0.012, y + 0.012), 0.004);
      if (blue) paint("cantLine", box(0.05, L - 0.05, CANT - 0.02, CANT + 0.012), 0.004);
      // the reader's left end carries the name
      if (blue) word(m, b, X, s, "markWhite", "Inter-City", s > 0 ? L - 4.35 : 4.35, 1.62, 0.27, 0.2, 0.05);
      for (const [d, k] of [[COACH_DOOR[1], 1], [L - COACH_DOOR[1], -1]] as const) {
        // beside each door its lamp and grab rail; the yellow edge of the step under it
        const lamp = d + k * 0.22, z = halfAt(b, 2.72), xs = [X(lamp - 0.07), X(lamp + 0.07)];
        block(m, "doorLamp", Math.min(...xs), Math.max(...xs), 2.64, 2.8, s > 0 ? z - 0.02 : -z - 0.035, s > 0 ? z + 0.035 : -z + 0.02);
        handrail(m, b, X, s, d + k * 0.16, 1.4, 2.0);
        const [a, e] = k > 0 ? COACH_DOOR : flip(COACH_DOOR);
        doorSeal(m, b, X, s, a, e, 1.15, 3.12);
        block(m, "plateYellow", X(e - 0.02), X(a + 0.02), 1.035, 1.075, s > 0 ? 1.24 : -1.41, s > 0 ? 1.41 : -1.24);
      }
      m.scope("underframe", () => {
        // the equipment modules' flush skirts, full length between the bogies
        const n = 6, w = (c1 - c0) / n;
        for (let i = 0; i < n; i++) {
          const [d0, d1] = [c0 + i * w + 0.02, c0 + (i + 1) * w - 0.02], mid = (d0 + d1) / 2;
          m.slab("module", [[X(d0), 0.44, s * 1.17], [X(d1), 0.44, s * 1.17], [X(d1), 1.12, s * 1.25], [X(d0), 1.12, s * 1.25]], [0, 0, -s * 0.3]);
          const face = (y: number, o: number) => s * (1.17 + (0.08 * (y - 0.44)) / 0.68 + o);
          const panel = (mat: string, a: number, e: number, y0: number, y1: number, o: number) => m.facets(mat, quad(a, e, y0, y1).map(([d, y]): Vec3 => [X(d), y, face(y, o)]), [0, 0, s]);
          if (i % 2 === 0) { panel("black", mid - 0.42, mid + 0.42, 0.58, 0.98, 0.006); for (let k = 0; k < 6; k++) panel("slat", mid - 0.4, mid + 0.4, 0.6 + k * 0.064, 0.63 + k * 0.064, 0.012); }
          else for (const a of [d0 + 0.2, mid + 0.1]) { panel("caseSeam", a, a + 0.65, 0.96, 0.975, 0.006); panel("caseSeam", a, a + 0.65, 0.55, 0.565, 0.006); panel("caseSeam", a, a + 0.012, 0.565, 0.96, 0.006); }
        }
      });
    });
    m.scope("underframe core", () => block(m, "module", X(c1), X(c0), 0.5, 1.12, -0.96, 0.96));
    m.scope("roof ribs", () => ribs(m, b, X, 0.3, L - 0.3, [3.42, 3.54, 3.62, 3.75, 3.79]));
    m.scope("roof ends", () => {
      // the ventilators' raised plates over both vestibules
      for (const d of [0.55, L - 2.65]) {
        block(m, "roofPlate", X(d + 2.1), X(d), 3.7, 3.835, -0.55, 0.55);
        for (const k of [0.5, 1.05, 1.6]) block(m, "slat", X(d + k + 0.16), X(d + k - 0.16), 3.8, 3.85, -0.4, 0.4);
      }
    });
    m.scope("end walls", () => { endWall(m, b, X, 0, -1, 0.09); endWall(m, b, X, L, 1, 0.09); });
  };
}

// ---------------------------------------------------------------------------
// The liveries and the series

const COMMON: ShinkansenLivery["palette"] = {
  black: c("#17191b", 0.6), rubber: c("#1b1d1f", 0.7), grille: c("#0f1112", 0.8), slat: c("#54585b", 0.6), hornBar: c("#44484b", 0.6), titling: c("#b4c2c8", 0.5), roofBlack: c("#26282a", 0.6), blade: c("#3a3e41", 0.45), roofRib: c("#5b5f62", 0.6),
  endBlack: c("#1d1e20", 0.7), case: c("#212325", 0.75), module: c("#3a3835", 0.8), caseSeam: c("#1f1e1c", 0.8), handrailWhite: c("#f1f1ee", 0.4), damper: c("#e9e9e4", 0.5), markWhite: c("#f1f2ee", 0.5), silver: c("#c3c8cc", 0.4),
  plateYellow: c("#e2b21c", 0.5), cantLine: c("#e8662a", 0.5), socketRed: c("#c3331f", 0.5), doorLamp: c("#d9571d", 0.4), lampDim: c("#c9cdd0", 0.25), exhaust: c("#17181a", 0.9),
  bogie: c("#222426", 0.75), spring: c("#303336", 0.7), wheel: c("#3a3735", 0.7), steel: c("#4b4846", 0.5),
  skirtG: c("#24262a", 0.75), roofG: c("#474b4e", 0.55), roofPlate: c("#3b3e41", 0.6),
};

/**
 * Rail blue and yellow as 43002 carried them at first (and carries again): the yellow under the
 * waist only, blue round the windscreen and the cab, the dome yellow over the orange cantrail line.
 */
const BLUE_GREY: ShinkansenLivery["palette"] = {
  ...COMMON, blue: c("#165061", 0.35), yellow: c("#f9a826", 0.4), dome: c("#f9a826", 0.4), grey: c("#bfc2ba", 0.45), white: c("#eeeeea", 0.45), lettering: c("#17191b", 0.6),
  blueBlade: c("#1b5869", 0.4), seam: c("#0e3340", 0.6), yellowSeam: c("#a87312", 0.6),
};
/** The InterCity livery: dark grey over a white and a red stripe carried round the nose, white below, the front alone yellow. */
const SWALLOW: ShinkansenLivery["palette"] = {
  ...COMMON, dark: c("#3b3e44", 0.4), white: c("#e6e5df", 0.45), red: c("#c2242e", 0.4), yellow: c("#efb01c", 0.4), dome: c("#e6cf8f", 0.5), lettering: c("#1f2124", 0.6),
  darkBlade: c("#34373c", 0.45), seam: c("#202226", 0.6), yellowSeam: c("#a3770f", 0.6), whiteSeam: c("#8d8d88", 0.6),
};
type Bands = ShinkansenLivery["bands"];
const STRIPES: Bands = [[0, RED[0], "white"], [RED[0], RED[1], "red"], [RED[1], WHITE_TOP, "white"], [WHITE_TOP, 9, "dark"]];
const COACH_BLUE: Bands = [[0, WAIST, "blue"], [WAIST, 3.09, "grey"], [3.09, 9, "blue"]];

const paintOf = { roof: "roofG", skirt: "skirtG" } as const;
const POWER_LIVERIES: Record<Livery, ShinkansenLivery> = {
  swallow: {
    title: "InterCity", number: "43002", palette: SWALLOW, bands: STRIPES, ...paintOf,
    lodSideFields: { end: [{ d: [10.0, 13.2], bands: [[0, 9, "dark"]] }] },
  },
  blueGrey: {
    title: "BR blue, grey", number: "W43002", palette: { ...BLUE_GREY, setNumber: BLUE_GREY.lettering!, lettering: BLUE_GREY.markWhite! }, bands: [[0, 9, "blue"]], ...paintOf, endCarDoors: [[0, WAIST, "blue"], [WAIST, 9, "grey"]],
    lodSideFields: { end: [{ d: [0, 10.1], bands: [[0, WAIST, "yellow"], [WAIST, 9, "blue"]] }, { d: [13.2, 17.6], bands: COACH_BLUE }] },
  },
};
// the coaches carry a trailer's number of their own
const COACH_LIVERIES: Record<Livery, ShinkansenLivery> = {
  swallow: { title: "InterCity", number: "42210", palette: SWALLOW, bands: STRIPES, ...paintOf },
  blueGrey: { title: "BR blue, grey", number: "42210", palette: { ...BLUE_GREY, lettering: BLUE_GREY.markWhite! }, bands: COACH_BLUE, ...paintOf },
};

const COACH_LAYOUT = { doors: [[...COACH_DOOR, 1], [...flip(COACH_DOOR), -1]] as Array<[number, number, number]>, windows: [[...LAVATORY] as [number, number], ...BAYS, flip(LAVATORY)] };

/** What the coach has of its own over the power car's series. */
const coach = (livery: Livery): Partial<ShinkansenSeries> => ({
  C: COACH_CROWN, B: 1.08, A: 1.1, windows: [[2.12, 2.8]], windowCornerR: 0.12, windowFrameMat: livery === "blueGrey" ? "frameSilver" : "rubber",
  door: [1.15, 3.12, 2.1, 2.8], doorGlassW: 0.5, doorGlassR: 0.05, wheelR: 0.46, wheelbase: 2.6, bogieCentres: 16.0, midBogies: [3.25, 19.25],
  layout: { end: { doors: [], windows: [] }, middle: COACH_LAYOUT }, numberAt: [8.2, livery === "blueGrey" ? 1.88 : 1.7, 0.08],
  liveries: COACH_LIVERIES, fittings: coachFittings(livery),
});

const series = (livery: Livery): ShinkansenSeries => ({
  endLength: 17.79, midLength: 23.0, W: 1.37, Y: 1.5, S: CANT, C: CROWN, lean: 0.95, B: BOTTOM, A: 1.13, tiltSection: { wa: 0.92, wl: 0.915 },
  nose: NO_NOSE, windscreen: [0.5, 1.5, 0.1, 0.9], lamps: [0.3, 1.7],
  windows: [[2.26, 2.86]], windowW: 0.8, pitch: 2.18, door: [1.19, 3.14, 2.26, 2.86], doorW: 1.23, doorGlassW: 0.8,
  // bogies 10.29 m apart on 1.02 m wheels, the front axle 2.62 m behind the tip
  bogieCentres: 10.29, wheelR: 0.51, wheelbase: 2.6, endBogies: [3.92 - JOIN, 14.21 - JOIN],
  // no window but the guard's: the van's door alone at the inner end (the cab's door is on the face)
  endSides: { windows: [], doors: [[VAN_DOOR[0] - JOIN, VAN_DOOR[1] - JOIN]] },
  cabFace: cabFace(livery), traction: "diesel", exhaustInFittings: true, cars: [4, 6, 8], fittings: powerFittings(livery),
  // the number: black ahead of the cab's door, or white under the van's grey panel
  numberAt: livery === "blueGrey" ? [14.02 - (17.54 + JOIN) / 2, 1.74, 0.1] : [1.88 - (17.54 + JOIN) / 2, 1.66, 0.13],
  lodRoof: { d: [3.2, 6.4], hw: 0.8, y: [3.65, 3.93], mat: "roofBlack" }, middleCarAt: () => coach(livery),
  liveries: POWER_LIVERIES, weight: { end: 70, middle: 34 }, power: 1680, maxspeed: 200,
});

export const HST: ShinkansenSeries = series("swallow");
const BLUE = series("blueGrey");

/** The series a set of parameters is built from: the livery's own cab and fittings, a lone coach on the coach's own fields. */
export function hstSeries(params: readonly ParamSpec[], v?: ParamValues): ShinkansenSeries {
  const p = resolveParams([...params], v), livery = p.livery as Livery, s = livery === "blueGrey" ? BLUE : HST;
  return p.unit === "middleCar" ? { ...s, ...coach(livery) } : s;
}
