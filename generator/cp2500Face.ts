// The cab end of the CP 2500 (cp2500.ts), its own surface `skin(u, y)`, faceted in plan and lofted by height: two flat halves meeting in a shallow crease on the centre line, deep elliptic corners that carry the quarter
// windows, the window band leaning back between the sill rail and the brow, the rounded roof dome. The stripes are
// laid out along the unrolled skin (`s`, metres from the centre line round the corner and back along the side), so
// they run unbroken from the face over the corner to the cab door. Measured in docs/models/recognisable-trains.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, roundRect } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { tubeX } from "./cd163.ts";

type Pt = [number, number];

/** The face's crease on the centre line, |x|; where the face meets the body. */
export const TIP = 7.14;
const JOIN = 0.66;
export const BODY_END = TIP - JOIN;
/** The body's bottom, the sill rail, the brow's edge, the crown. */
export const Y0 = 1.26;
export const SILL = 2.92;
export const BROW = 3.745;
export const CROWN = 4.02;
/** The body's cross-section, [y, half width]. */
export const HALF: Pt[] = [[Y0, 1.5], [SILL, 1.5], [BROW, 1.475], [3.83, 1.455], [3.92, 1.37], [3.98, 1.21], [CROWN, 0.95]];
export const halfAt = (y: number): number => lerpTable(HALF, y);
/** The windscreens' and side windows' heights. */
export const PANE: readonly [number, number] = [3.02, 3.65];
/** The stripes' field, up to the sill rail. */
export const FIELD: readonly [number, number] = [1.62, SILL];

/** The plan: each half flat to FLAT, BOW behind the crease there, the corner an ellipse RZ across and RX deep. */
const RZ = 0.38;
const RX = 0.54;
const BOW = 0.1;
const FLAT = 1.5 - RZ;
const PROFILE: Pt[] = [[Y0, 0], [SILL, 0], [BROW, 0.08], [3.83, 0.09], [3.92, 0.155], [3.98, 0.29], [CROWN, 0.5]];
const CORNER: Pt[] = [[Y0, RZ], [BROW, RZ], [CROWN, 0.45]];
const DEPTH: Pt[] = [[Y0, RX], [SILL, RX], [BROW, 0.47], [3.83, 0.46], [3.92, 0.41], [3.98, 0.3], [CROWN, 0.13]];
const VEE: Pt[] = [[Y0, BOW], [BROW, BOW], [3.92, 0.08], [CROWN, 0.03]];

/** The length of the corner's ellipse from the face up to u - 1 of its quarter. */
const ARC: number[] = [0];
for (let i = 1; i <= 64; i++) {
  const at = (k: number): Pt => { const a = (k / 64) * (Math.PI / 2); return [RZ * Math.sin(a), RX * (1 - Math.cos(a))]; };
  const [p, q] = [at(i - 1), at(i)];
  ARC.push(ARC[i - 1]! + Math.hypot(q[0] - p[0], q[1] - p[1]));
}
const arcAt = (t: number): number => { const k = Math.min(63, Math.floor(t * 64)); return ARC[k]! + (t * 64 - k) * (ARC[k + 1]! - ARC[k]!); };
/** The unrolled s where the corner ends and the flat side begins, and that point's x. */
export const S_SIDE = FLAT + ARC[64]!;
export const X_SIDE = TIP - BOW - RX;

/** A plan point `off` metres off the skin at |u| <= 2 (the front end), [x, z]. */
export function planAt(u: number, off: number, hw = 1.5): Pt {
  const au = Math.abs(u), sg = u < 0 ? -1 : 1;
  const f = hw - RZ;
  if (au <= 1) { const l = Math.hypot(f, BOW); return [TIP - BOW * au + (off * f) / l, -sg * (f * au + (au === 0 ? 0 : (off * BOW) / l))]; }
  const a = ((au - 1) * Math.PI) / 2;
  const nx = Math.cos(a) / RX, nz = Math.sin(a) / RZ, l = Math.hypot(nx, nz);
  return [TIP - BOW - RX * (1 - Math.cos(a)) + (off * nx) / l, -sg * (f + RZ * Math.sin(a) + (off * nz) / l)];
}

// --- the stripes ------------------------------------------------------------------------

/** White stripes at 45 degrees ("/" from ahead), WIDE across every PITCH, one centred on the crease at the sill rail. */
export const PITCH = 0.69;
export const WIDE = 0.355;
/** The stripes start on a vertical edge on the corner at the viewer's left and run to the cab door at the right. */
export const STRIPE_START = -1.4;
/** The stripes' left edges at the sill rail, s, that show between s0 and s1. */
export function stripeEdges(s0: number, s1: number): number[] {
  const drop = FIELD[1] - FIELD[0], out: number[] = [];
  for (let k = -12; k <= 12; k++) { const a = k * PITCH - WIDE / 2; if (a + WIDE > s0 && a - drop < s1) out.push(a); }
  return out;
}
/** The stripe with edge `a` as a ring in (s, y). */
export const stripeRing = (a: number, w = WIDE): Pt[] => { const d = FIELD[1] - FIELD[0]; return [[a - d, FIELD[0]], [a - d + w, FIELD[0]], [a + w, FIELD[1]], [a, FIELD[1]]]; };

/** A quarter window round each corner, s; a windscreen on each flat half, lat. */
const QUARTER: readonly [number, number] = [1.185, 1.765];
const SCREEN: readonly [number, number] = [0.085, 1.09];

// --- the skin ---------------------------------------------------------------------------

/** The columns' edges by u: the flat halves, the corner's quarter, the short side run to the join. */
const COLS = [0, 1, 1.18, 1.36, 1.55, 1.76, 2, 3];
const ROWS = [Y0, FIELD[0], SILL, BROW, 3.83, 3.92, 3.98, CROWN];
/** The unrolled s of a column edge. */
const sCol = (u: number): number => (u <= 1 ? FLAT * u : u <= 2 ? FLAT + arcAt(u - 1) : S_SIDE + (u - 2) * (X_SIDE - BODY_END));
/** The skin's point at u (the viewer's right positive) and height y. */
function skin(u: number, y: number): Vec3 {
  const au = Math.abs(u), hw = halfAt(y), r = lerpTable(CORNER, y), rd = lerpTable(DEPTH, y), a = ((Math.min(2, au) - 1) * Math.PI) / 2;
  const back = lerpTable(PROFILE, y) + lerpTable(VEE, y) * Math.min(1, au);
  const end = Math.min(JOIN, back + rd);
  const [lat, d] = au <= 1 ? [(hw - r) * au, back] : au <= 2 ? [hw - r + r * Math.sin(a), Math.min(JOIN, back + rd * (1 - Math.cos(a)))] : [hw, end + (JOIN - end) * (au - 2)];
  return [TIP - d, y, u < 0 ? lat : -lat];
}
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The smooth outward normal at a column edge (the crease keeps each half's own: `sg`). */
function normalAt(u: number, y: number, sg: number): Vec3 {
  const h = 0.01, up = y + h > CROWN ? -h : h, lo = Math.abs(u) < h ? [0, sg * h] : [u - h, u + h];
  const p = skin(lo[0]!, y), q = skin(lo[1]!, y), v = skin(u, y + up), o = skin(u, y);
  const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], b = [(v[0] - o[0]) * Math.sign(up), Math.abs(v[1] - o[1]), (v[2] - o[2]) * Math.sign(up)];
  const n: Vec3 = [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
  return unit(n[0] * 1 + n[2] * Math.sign(o[2] || -sg) < 0 ? [-n[0], -n[1], -n[2]] : n);
}

/** Cuts a convex ring to lo <= p[axis] <= hi. */
function cut(q: Ring, axis: 0 | 1, lo: number, hi: number): Ring {
  let out = q;
  for (const [lim, keep] of [[lo, 1], [hi, -1]] as const) {
    const src = out;
    out = [];
    src.forEach((a, i) => {
      const b = src[(i + 1) % src.length]!;
      const [ia, ib] = [keep * (a[axis] - lim) >= -1e-9, keep * (b[axis] - lim) >= -1e-9];
      if (ia) out.push(a);
      if (ia !== ib) { const t = (lim - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    });
  }
  return out;
}

/** Lays convex (s, y) outlines `off` metres off the skin, cut at its columns and rows so that each piece lies on its facet. */
function lay(m: MeshBuilder, mat: string, polys: readonly Ring[], off: number): void {
  const pts: Vec3[] = [];
  for (const sg of [-1, 1]) for (let i = 1; i < COLS.length; i++) {
    const [ua, ub] = [COLS[i - 1]!, COLS[i]!], [sa, sb] = [sCol(ua), sCol(ub)];
    for (const p of polys) {
      const col = cut(p.map(([s, y]): Pt => [sg * s, y]), 0, sa, sb);
      if (col.length < 3) continue;
      for (let j = 1; j < ROWS.length; j++) {
        const [ya, yb] = [ROWS[j - 1]!, ROWS[j]!];
        const q = cut(col, 1, ya, yb);
        if (q.length < 3 || Math.max(...q.map((v) => v[1])) - Math.min(...q.map((v) => v[1])) < 1e-6 || Math.max(...q.map((v) => v[0])) - Math.min(...q.map((v) => v[0])) < 1e-6) continue;
        const at = (u: number, y: number): Vec3 => { const o = skin(sg * u, y); if (!off) return o; const n = normalAt(sg * u, y, sg); return [o[0] + n[0] * off, o[1] + n[1] * off, o[2] + n[2] * off]; };
        const [c0, c1, c2, c3] = [at(ua, ya), at(ub, ya), at(ub, yb), at(ua, yb)];
        const w = q.map(([s, y]): Vec3 => {
          const t = (s - sa) / (sb - sa), v = (y - ya) / (yb - ya);
          return [0, 1, 2].map((k) => (c0[k]! * (1 - t) + c1[k]! * t) * (1 - v) + (c3[k]! * (1 - t) + c2[k]! * t) * v) as Vec3;
        });
        for (let k = 1; k + 1 < w.length; k++) pts.push(w[0]!, w[k]!, w[k + 1]!);
      }
    }
  }
  if (!pts.length) return;
  // each piece turned outward on its own: the ends of the surface face apart
  for (let k = 0; k < pts.length; k += 3) {
    const t = pts.slice(k, k + 3), z = (t[0]![2] + t[1]![2] + t[2]![2]) / 3, x = (t[0]![0] + t[1]![0] + t[2]![0]) / 3;
    m.facets(mat, t, unit([Math.max(0.05, x - X_SIDE), 0.25, z * 0.35]));
  }
}

/** A flat outline standing `proud` off the face at (lat, y) on one of its flat halves, `depth` deep; [across to the viewer's right, up]. */
function stand(m: MeshBuilder, mat: string, lat: number, y: number, outline: readonly Pt[], proud: number, depth: number): void {
  const sg = Math.sign(lat), o = skin(lat / FLAT, y);
  const n: Vec3 = sg === 0 ? [1, 0, 0] : normalAt(sg * 0.5, 2.2, sg);
  const t: Vec3 = [n[2], 0, -n[0]];
  m.slab(mat, outline.map(([a, b]): Vec3 => [o[0] + n[0] * proud + t[0] * a, y + b, o[2] + n[2] * proud + t[2] * a]), [-n[0] * depth, 0, -n[2] * depth]);
}

/** The lamps, lat, y and rim radius: the headlight outside, the red lamp lower and inside. */
const HEAD = { lat: 0.86, y: 1.79, r: 0.155 };
const TAIL = { lat: 0.585, y: 1.745, r: 0.118 };

const disc = (r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/** The outline of two circles' common hull (the teardrop housing), about the first's centre, counter-clockwise. */
function teardrop(dl: number, dy: number, r0: number, r1: number): Pt[] {
  const L = Math.hypot(dl, dy), th = Math.atan2(dy, dl), g = Math.acos((r0 - r1) / L), n = 5, out: Pt[] = [];
  for (let i = 0; i <= n; i++) { const a = th + g + ((2 * Math.PI - 2 * g) * i) / n; out.push([r0 * Math.cos(a), r0 * Math.sin(a)]); }
  for (let i = 0; i <= 3; i++) { const a = th - g + (2 * g * i) / 3; out.push([dl + r1 * Math.cos(a), dy + r1 * Math.sin(a)]); }
  return out;
}

function lampUnit(m: MeshBuilder, e: number): void {
  const at: Pt = [e * HEAD.lat, HEAD.y];
  const dl = -e * (HEAD.lat - TAIL.lat), dy = TAIL.y - HEAD.y;
  m.scope("housing edge", () => stand(m, "seam", ...at, teardrop(dl, dy, HEAD.r + 0.04, TAIL.r + 0.04), 0.018, 0.03));
  m.scope("housing", () => stand(m, "lampHousing", ...at, teardrop(dl, dy, HEAD.r + 0.028, TAIL.r + 0.028), 0.035, 0.04));
  for (const [name, l, y, r, lens] of [["headlight", 0, 0, HEAD.r, "lampHead"], ["tail lamp", dl, dy, TAIL.r, "lampRed"]] as const) {
    const ring = (k: number, n: number) => disc(r * k, n).map(([a, b]): Pt => [a + l, b + y]);
    m.scope(name, () => {
      m.scope("rim", () => stand(m, "chrome", ...at, ring(1, 12), 0.075, 0.045));
      m.scope("ring", () => stand(m, "bezel", ...at, ring(0.84, 10), 0.08, 0.006));
      m.scope("lens", () => stand(m, lens, ...at, ring(0.72, 10), 0.086, 0.008));
    });
  }
}

export interface FaceLook {
  stripes: boolean;
  /** The winged emblem over the plate, the plate's heights and the number. */
  emblem: boolean;
  plate: readonly [number, number];
  number: string;
  /** The mast beside the horns (the orange locomotives'). */
  mast: boolean;
}

/** The winged CP emblem of 1956: the wings along the sill rail, the oval with C and P, the stem down to the plate. */
function emblem(m: MeshBuilder): void {
  const cy = 2.6, rx = 0.455, ry = 0.215;
  const oval = (kx: number, ky: number, u0: number): Pt[] => Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / 8; return [u0 + kx * Math.cos(a), cy + ky * Math.sin(a)]; });
  const both = (q: Ring[]): Ring[] => q.flatMap((r) => [r, r.map(([u, v]): Pt => [-u, v]).reverse()]);
  lay(m, "bronze", both([oval(rx, ry, 0)]), 0.012);
  lay(m, "bronze", both([[[0, 2.7], [0.35, 2.7], [0.46, 2.77], [0.46, 2.885], [0, 2.885]], [[0.46, 2.785], [0.6, 2.815], [0.72, 2.885], [0.46, 2.885]], [[0, 2.36], [0.125, 2.36], [0.125, 2.42], [0, 2.42]]]), 0.016);
  // the letters' grooves: a half oval beside the middle bar
  const [o, i] = [oval(rx - 0.07, ry - 0.07, 0.04), oval(rx - 0.095, ry - 0.095, 0.04)];
  lay(m, "groove", both([...o.slice(1).map((p, k): Ring => [o[k]!, p, i[k + 1]!, i[k]!]), [[0.028, 2.44], [0.045, 2.44], [0.045, 2.84], [0.028, 2.84]]]), 0.022);
}

/** Everything that stands on the face. */
function fittings(m: MeshBuilder, l: FaceLook): void {
  const box = (hx: number, hy: number): Pt[] => [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]];
  m.scope("lamp units", () => { for (const e of [-1, 1]) m.scope(e < 0 ? "left" : "right", () => lampUnit(m, e)); });
  // the hatch under the lamps and the ledge over it
  m.scope("ledge", () => stand(m, "seam", 0, 1.61, box(0.5, 0.014), 0.07, 0.14));
  m.scope("hatch", () => stand(m, "lower", 0, 1.435, box(0.33, 0.155), 0.035, 0.09));
  m.scope("lamp irons", () => { for (const e of [-1, 1]) stand(m, "bezel", e * 1.08, 2.02, box(0.025, 0.03), 0.045, 0.06); });
  m.scope("number plate", () => {
    const [a, b] = l.plate, y = (a + b) / 2, h = (b - a) / 2;
    m.scope("frame", () => stand(m, "digits", 0, y, box(0.27, h), 0.02, 0.06));
    m.scope("field", () => stand(m, "plate", 0, y, box(0.25, h - 0.02), 0.026, 0.02));
    const dh = 2 * h - 0.09, w = dh * 0.58, gap = dh * 0.2;
    const pts = strokeText(l.number, -strokeWidth(l.number, w, gap) / 2, y - dh / 2, dh, w, gap, false, dh * 0.16).map(([u, v]): Vec3 => [TIP + 0.032, v, -u]);
    m.scope("digits", () => m.facets("digits", pts, [1, 0, 0]));
  });
  if (l.emblem) m.scope("emblem", () => emblem(m));
  m.scope("wipers", () => {
    for (const e of [-1, 1]) {
      const at = (lat: number, y: number, off: number): Vec3 => { const o = skin((e * lat) / FLAT, y); return [o[0] + off, y, o[2]]; };
      m.rod("rubber", at(0.56, 3.72, -0.02), at(0.56, 3.72, 0.07), 0.032, 6);
      m.rod("rubber", at(0.56, 3.72, 0.055), at(0.74, 3.45, 0.05), 0.014, 4);
      m.rod("rubber", at(0.69, 3.52, 0.035), at(0.92, 3.17, 0.035), 0.014, 4);
    }
  });
}

/** Tubes following the skin at height y from s side to side: [x, z] of the run's points, the front end. */
export function wrapPath(off: number, hw: number, back: number): Pt[] {
  const us = [2, 1.8, 1.6, 1.4, 1.2, 1, 0];
  const right = us.map((u) => planAt(u, off, hw));
  const out: Pt[] = [[back, right[0]![1]], ...right];
  for (let i = us.length - 2; i >= 0; i--) out.push([right[i]![0], -right[i]![1]]);
  out.push([back, -right[0]![1]]);
  return out;
}

/** The lamp, horns and mast on the roof's front edge. */
function roofFront(m: MeshBuilder, l: FaceLook): void {
  const [y, r] = [3.89, 0.2];
  m.scope("roof headlight", () => {
    m.scope("drum", () => tubeX(m, "lampDrum", r, 6.72, y + 0.02, 0, 7.15, y, 0, 14));
    m.scope("rim", () => tubeX(m, "chrome", r + 0.02, 7.09, y, 0, 7.165, y, 0, 14));
    m.scope("ring", () => tubeX(m, "bezel", r * 0.88, 7.15, y, 0, 7.17, y, 0, 12));
    m.scope("lens", () => tubeX(m, "lampHead", r * 0.8, 7.16, y, 0, 7.178, y, 0, 12));
    m.scope("lugs", () => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.6; tubeX(m, "chrome", 0.022, 7.1, y + (r + 0.02) * Math.sin(a), (r + 0.02) * Math.cos(a), 7.172, y + (r + 0.02) * Math.sin(a), (r + 0.02) * Math.cos(a), 5); } });
  });
  m.scope("horns", () => {
    block(m, "roofPaint", 6.3, 6.9, 3.98, 4.12, -0.24, 0.24);
    for (const [z, h] of [[0.12, 4.215], [-0.13, 4.25]] as const) {
      tubeX(m, "chrome", 0.03, 6.45, h, z, 6.72, h, z, 6);
      m.sweep("chrome", "x", ngon(8, 0.03, 0, z, h), 6.72, ngon(8, 0.06, 0, z, h), 6.86);
      m.sweep("chrome", "x", ngon(10, 0.06, 0, z, h), 6.855, ngon(10, 0.1, 0, z, h), 6.96);
      m.scope("mouth", () => tubeX(m, "louvre", 0.075, 6.95, h, z, 6.966, h, z, 10));
      block(m, "bezel", 6.5, 6.6, 4.1, h, z - 0.02, z + 0.02);
    }
  });
  if (l.mast) m.scope("mast", () => { block(m, "bezel", 6.52, 6.66, 4.1, 4.42, -0.02, 0.07); m.prism("chrome", ngon(6, 0.028, 0, 6.59, 0.025), 4.41, 4.58); });
}

/** The skin with its paint and panes. */
function face(m: MeshBuilder, l: FaceLook): void {
  const L = S_SIDE + X_SIDE - BODY_END;
  const all = (y0: number, y1: number): Ring[] => [[[-L, y0], [L, y0], [L, y1], [-L, y1]]];
  m.scope("lower band", () => lay(m, "lower", all(Y0, FIELD[0]), 0));
  m.scope("field", () => {
    if (!l.stripes) return lay(m, "body", all(...FIELD), 0);
    // the field shared out between the stripes and the orange between them: no paint lies on paint
    const field = (q: Ring): Ring => cut(q, 0, STRIPE_START, L);
    const edges = stripeEdges(STRIPE_START, L);
    m.scope("stripes", () => lay(m, "stripe", edges.map((a) => field(stripeRing(a))).filter((q) => q.length >= 3), 0));
    m.scope("ground", () => {
      lay(m, "body", [[[-L, FIELD[0]], [STRIPE_START, FIELD[0]], [STRIPE_START, FIELD[1]], [-L, FIELD[1]]]], 0);
      lay(m, "body", [edges[0]! - PITCH, ...edges].map((a) => field(stripeRing(a + WIDE, PITCH - WIDE))).filter((q) => q.length >= 3), 0);
    });
  });
  m.scope("window band", () => lay(m, "cabBand", all(SILL, BROW), 0));
  m.scope("dome", () => lay(m, "roofPaint", all(BROW, CROWN), 0));
  m.scope("crown", () => {
    const ring = [...COLS.slice(1).reverse().map((u) => -u), ...COLS].map((u) => skin(u, CROWN));
    for (let i = 1; i + 1 < ring.length; i++) m.facets("roofPaint", [ring[0]!, ring[i]!, ring[i + 1]!], [0, 1, 0]);
  });
  const panes = (g: number): Ring[] => [-1, 1].flatMap((e) => [SCREEN, QUARTER].map(([a, b], i) => {
    const r = (i ? 0.09 : 0.1) + g;
    return e < 0 ? roundRect(-b - g, -a + g, PANE[0] - g, PANE[1] + g, r, 2) : roundRect(a - g, b + g, PANE[0] - g, PANE[1] + g, r, 2);
  }));
  m.scope("window rubbers", () => lay(m, "rubber", panes(0.03), 0.01));
  m.scope("panes", () => lay(m, "glass", panes(0), 0.016));
}

/** Draws the cab end at +x. */
export function drawFront(m: MeshBuilder, l: FaceLook): void {
  m.scope("face", () => { face(m, l); fittings(m, l); });
  m.scope("roof front", () => roofFront(m, l));
}
