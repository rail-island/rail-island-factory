// The nose of the ICE T (DB class 411/415, the OBB's 4011), from the coupler's cover to the lounge
// behind the cab: short, tall and egg-shaped, the brow rising in one curve over the compact oval
// windscreen; the tall round cover in its dark joint, split down the middle; the lamp clusters on its
// shoulders, the lounge's pointed black glass, the red stripe's slanted front, the skirt cut away in a
// slant ahead of the leading bogie. See docs/models/germany-trains.md, "ICE T".
//
// Measured with cameras fitted together to eight photographs (assets/db-ice-t/SOURCES.md): 45 points,
// most of them within 2 px. The surface's tables are fitted to 18 of those points (within 30 mm) and to
// the outline of seven photographs; the paint's edges are traced in three or four of them and agree
// within 40 mm. d metres run back from the coupling plane (the cover's front stands at 0.03), y up from
// the rail, z out from the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { edgeAt } from "./seriesCab.ts";
import { type At, areaOf, convex, type Field, line, OPEN, type Part, paintSkin, placer, size, smooth, star, type Tri, type View } from "./sbbGirunoSkin.ts";

/** The cars' section (the inner end's photograph, 368 px/m): half width at the widest height, the shoulder over the windows, the sill's foot, the skirt's ledge under it. */
export const BODY = { W: 1.429, Y: 1.48, S: 2.72, lean: 1.353 / 1.429, A: 0.98, B: 0.8, wa: 1.384 / 1.429, wl: 1.35 / 1.429 } as const;
/** The roof over the shoulder, [height, half width]. */
export const ROOF: readonly Pt[] = [[BODY.S, 1.353], [3.0, 1.303], [3.25, 1.228], [3.45, 1.14], [3.55, 1.045], [3.65, 0.92], [3.76, 0.7], [3.845, 0.42], [3.875, 0]];
/** The whole side [height, half width], from the skirt's foot over the ledge and the belly to the roof's edge. */
export const SIDE: readonly Pt[] = [[0.3, 0.95], [0.4, 1.09], [0.555, 1.24], [BODY.B, 1.35], [BODY.A, 1.384], [BODY.Y, BODY.W], ...ROOF.slice(0, 6)];
export const sideZ = (y: number): number => edgeAt(SIDE.map((p): Pt => [p[0], p[1]]), y);
/** Where the nose ends: in the lounge, where the roof has reached the cars' height. */
export const JOIN = 6.4;
/** The leading bogie's centre: its wheels stand 3.5 and 6.2 m behind the nose. */
export const NOSE_BOGIE = 4.85;
/** The stripe's and the window band's heights. */
export const STRIPE: Pt = [BODY.Y, 1.73], BAND: Pt = [1.94, BODY.S];

// ---------------------------------------------------------------------------
// the surface: d, u round the section - 0 the crown, 1 the shoulder, 2 the widest height, 3 the lower
// edge, 4 the centre line below

const START = 0.03, TIP = 0.93;
/** The centre line's top: the cover's round front, steep past the lamps, the windscreen from 2.06 to 3.4 m, the brow's round rise to the roof. */
export const TOP = smooth([[START, TIP], [0.06, 1.069], [0.12, 1.214], [0.2, 1.335], [0.28, 1.456], [0.4, 1.638], [0.6, 1.851], [0.8, 2.058], [1.1, 2.404], [1.5, 2.771], [2.0, 3.094], [2.5, 3.351], [3.0, 3.529], [3.6, 3.712], [4.3, 3.823], [5.2, 3.858], [JOIN, 3.875]]);
const BOTTOM = smooth([[START, TIP], [0.06, 0.775], [0.12, 0.69], [0.2, 0.633], [0.35, 0.549], [0.7, 0.499], [1.3, 0.474], [JOIN, 0.474]]);
export const HALF = smooth([[START, 0], [0.06, 0.198], [0.12, 0.367], [0.2, 0.528], [0.3, 0.647], [0.45, 0.78], [0.6, 0.852], [0.9, 0.978], [1.3, 1.075], [1.8, 1.193], [2.5, 1.3], [3.4, 1.404], [4.5, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[START, TIP], [0.5, 0.975], [1.5, 1.198], [2.5, 1.416], [3.8, BODY.Y], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[START, TIP], [0.25, 1.046], [0.56, 1.265], [1.0, 1.608], [1.5, 1.895], [2.2, 2.274], [3.0, 2.559], [4.0, BODY.S], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder and below the waist. */
const CREST = smooth([[START, 1.695], [0.3, 1.676], [1, 1.796], [2, 2.172], [3.2, 2.214], [4.5, 2.42], [JOIN, 2.42]]);
const BELLY = smooth([[START, 2.525], [0.3, 2.79], [2, 2.82], [JOIN, 2.88]]);
const LEAN = smooth([[START, 0.973], [1, 0.962], [2, 0.952], [3, 0.946], [JOIN, BODY.lean]]);
const ease = (d: number, a: number, b: number): number => { const t = Math.max(0, Math.min(1, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The columns of the roof's folds: u of each point of ROOF. */
const FOLD_U: readonly number[] = [1, 0.88, 0.76, 0.65, 0.56, 0.47, 0.34, 0.2, 0];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    const p: Pt = [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.max(0, Math.sin(a)) ** q], k = ease(d, 3.6, JOIN);
    if (k <= 0) return p;
    // the round nose turning into the cars' roof
    let i = 0;
    while (i + 2 < FOLD_U.length && u < FOLD_U[i + 1]!) i++;
    const r0 = ROOF[i]!, r1 = ROOF[i + 1]!, t = (FOLD_U[i]! - u) / (FOLD_U[i]! - FOLD_U[i + 1]!);
    const y = r0[0] + (r1[0] - r0[0]) * t, z = r0[1] + (r1[1] - r0[1]) * t;
    return [p[0] + (y - p[0]) * k, p[1] + (z - p[1]) * k];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const n = 2 / BELLY(d), y = WAIST(d), y0 = BOTTOM(d), k = ease(d, 3.2, JOIN), b = ((u - 2) * Math.PI) / 4;
  // round the chin to the centre line, over into the cars' straight side above the sill
  const round: Pt = [y - (y - y0) * Math.max(0, Math.sin(b)) ** n, w * Math.max(0, Math.cos(b)) ** n];
  const v = Math.min(1, u - 2), open: Pt = [y + (BODY.A - y) * v, u <= 3 ? w * (1 + (BODY.wa - 1) * v) : w * BODY.wa * (4 - u)];
  return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const p = section(u, d); return [d, p[0], p[1]]; }

const ROWS: readonly number[] = [START, 0.045, 0.07, 0.11, 0.16, 0.22, 0.29, 0.37, 0.46, 0.57, 0.7, 0.86, 1.05, 1.27, 1.52, 1.8, 2.1, 2.45, 2.8, 3.2, 3.65, 4.2, 5.0, 5.8, JOIN];
const COLUMNS: readonly number[] = [0, 0.1, 0.2, 0.34, 0.47, 0.56, 0.65, 0.76, 0.88, 1, 1.35, 1.7, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.3, 3.65, 4];

// ---------------------------------------------------------------------------
// the paint's outlines

/** An outline's half made smooth: a point between every two, on the curve through their neighbours. */
function curved(p: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    out.push(b, [(9 * (b[0] + c[0]) - a[0] - d[0]) / 16, (9 * (b[1] + c[1]) - a[1] - d[1]) / 16]);
  }
  out.push(p[p.length - 1]!);
  return out;
}
/** The windscreen's black surround and its clear glass, from above [z, d]: a wide oval, half of it, from its foot to its head. */
export const FRAME: readonly Pt[] = curved([[0, 0.81], [0.24, 0.845], [0.47, 0.935], [0.66, 1.085], [0.79, 1.29], [0.875, 1.53], [0.92, 1.82], [0.935, 2.16], [0.925, 2.45], [0.88, 2.66], [0.79, 2.755], [0.64, 2.765], [0.42, 2.72], [0.2, 2.665], [0, 2.645]]);
const PANE: readonly Pt[] = curved([[0, 0.885], [0.225, 0.915], [0.44, 0.998], [0.605, 1.14], [0.72, 1.345], [0.795, 1.59], [0.838, 1.86], [0.86, 2.17]]);
/** The glass's tinted head over it, and the line between them. */
const TINT: readonly Pt[] = [[0, 2.07], [0.28, 2.085], [0.52, 2.115], [0.74, 2.17], [0.862, 2.225], ...curved([[0.872, 2.44], [0.835, 2.61], [0.76, 2.695], [0.62, 2.715], [0.41, 2.68], [0.2, 2.63], [0, 2.61]])];
const CLEAR: readonly Pt[] = [...PANE, [0.862, 2.2], [0.74, 2.145], [0.52, 2.09], [0.28, 2.06], [0, 2.045]];
/** A lamp cluster [z, d] from above: along the cover's joint, out to its tip beside the bonnet, back over the slats. */
export const LAMP: readonly Pt[] = [[0.43, 0.365], [0.6, 0.43], [0.742, 0.515], [0.79, 0.7], [0.832, 0.93], [0.72, 0.85], [0.6, 0.755], [0.52, 0.675], [0.478, 0.585]];
/** Its lens, outside the slats. */
const LENS: readonly Pt[] = [[0.555, 0.445], [0.722, 0.535], [0.768, 0.715], [0.8, 0.885], [0.7, 0.81], [0.6, 0.73], [0.585, 0.69]];
/** The slats beside it: the divider's line and the inner rim's, foot to head. */
const SLAT_OUT: readonly Pt[] = [[0.527, 0.462], [0.561, 0.685]], SLAT_IN: readonly Pt[] = [[0.475, 0.47], [0.535, 0.665]];
/** The joint round the coupler's cover: over its top seen from ahead [z, y], down its side [d, y], under the chin from ahead. */
export const COVER_TOP: readonly Pt[] = [[0, 1.445], [0.22, 1.448], [0.42, 1.44], [0.6, 1.413], [0.73, 1.373], [0.785, 1.34]];
export const COVER_SIDE: readonly Pt[] = [[0.52, 1.375], [0.562, 1.325], [0.594, 1.24], [0.603, 1.14], [0.6, 1.0], [0.578, 0.87], [0.55, 0.76], [0.54, 0.67], [0.55, 0.595]];
const COVER_FOOT: readonly Pt[] = [[0.62, 0.592], [0.5, 0.56], [0.35, 0.537], [0, 0.525]];
/** The stripe on the nose [d, y], its front end slanted. */
export const STRIPE_LOW: readonly Pt[] = [[0.815, 1.447], [1.27, 1.476], [1.8, 1.483], [9, STRIPE[0]]], STRIPE_HIGH: readonly Pt[] = [[0.977, 1.635], [1.3, 1.662], [1.8, 1.69], [2.37, 1.716], [3.0, STRIPE[1]], [9, STRIPE[1]]];
/** The lounge's black glass [d, y]: its sill and its head, meeting in a point toward the nose. */
export const LOUNGE_LOW: readonly Pt[] = [[1.3, 1.848], [1.6, 1.872], [2.0, 1.9], [2.6, 1.927], [3.28, BAND[0]], [9, BAND[0]]];
export const LOUNGE_HIGH: readonly Pt[] = [[1.3, 1.862], [1.44, 1.95], [1.61, 2.06], [1.83, 2.183], [2.06, 2.3], [2.31, 2.405], [2.62, 2.517], [3.0, 2.615], [3.36, 2.676], [3.8, 2.712], [4.6, BAND[1]], [9, BAND[1]]];
/** Its panes between the frames [d0, d1]; the first starts at a slanted frame. */
const PANES: readonly Pt[] = [[1.84, 2.23], [2.31, 3.01], [3.09, 3.72], [4.0, 4.74], [4.86, 5.86], [5.96, 9]];
/** The cab's joint down the side [d, y] and over the roof from above [z, d]. */
const CAB_SIDE: readonly Pt[] = [[3.925, 0.98], [3.9, 1.48], [3.895, 1.94], [3.89, 2.72], [3.9, 3.16], [3.92, 3.4]], CAB_TOP: readonly Pt[] = [[1.12, 3.915], [0.95, 3.935], [0.65, 3.955], [0, 3.965]];
/** The sill's joint from the cover back to the bogie's opening, the fluted ledge under it, the skirt's upright joint [d, y]. */
const SILL: readonly Pt[] = [[0.6, 0.99], [1.1, 0.998], [1.66, 0.988], [3.02, 0.99]];
const FLUTE: readonly Pt[] = [[0.66, 0.905], [0.73, 0.942], [1.1, 0.948], [1.66, 0.935], [2.9, 0.93], [2.83, 0.835], [1.67, 0.835], [1.1, 0.85], [0.71, 0.875]];
const SKIRT_JOINT: readonly Pt[] = [[1.65, 0.94], [1.69, 0.87], [1.76, 0.71], [1.9, 0.52]];
/** The skirt's edge ahead of the leading bogie [d, y]: a slant from the chin up to the sill. */
export const CUT: readonly Pt[] = [[1.45, 0.4], [1.75, 0.47], [2.1, 0.535], [2.45, 0.625], [2.68, 0.72], [2.82, 0.83], [2.87, 0.91], [3.02, BODY.A]];
/** The marker lamp's window over the windscreen [z, d]. */
const ROOF_LAMP: readonly Pt[] = [[0, 2.755], [0.145, 2.77], [0.155, 3.52], [0, 3.51]];
/** The maker's bolts over the sill's joint. */
const BOLTS: readonly number[] = [0.7, 1.13, 1.56, 1.92, 2.45, 2.95];

const at = (t: readonly Pt[], x: number): number => edgeAt(t.map((p): Pt => [p[0], p[1]]), x);
/** What lies between two lines that run back, over [d0, d1]. */
function between(low: readonly Pt[], high: readonly Pt[], d0: number, d1: number, inset = 0): Part[] {
  const ds = [d0, ...[...low, ...high].map((p) => p[0]).filter((d) => d > d0 + 1e-4 && d < d1 - 1e-4), d1].sort((a, b) => a - b).filter((d, i, all) => i === 0 || d > all[i - 1]! + 1e-4);
  return ds.slice(1).map((b, i): Part => { const a = ds[i]!; return convex("side", [[a, at(low, a) + inset], [b, at(low, b) + inset], [b, at(high, b) - inset], [a, at(high, a) - inset]]); }).filter((p) => areaOf(p.poly) > 1e-6);
}

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const slats: Part[] = [];
  for (let i = 0; i < 6; i++) {
    const on = (l: readonly Pt[], t: number): Pt => [l[0]![0] + (l[1]![0] - l[0]![0]) * t, l[0]![1] + (l[1]![1] - l[0]![1]) * t], a = (i + 0.12) / 6, b = (i + 0.78) / 6;
    slats.push(convex("top", [on(SLAT_IN, a), on(SLAT_OUT, a), on(SLAT_OUT, b), on(SLAT_IN, b)]));
  }
  const panes = PANES.flatMap((p, i) => (i === 0 ? [convex("side", [[1.94, 1.912], [p[1], 1.925], [p[1], 2.35], [1.78, 2.14]])] : between(LOUNGE_LOW, LOUNGE_HIGH, p[0], p[1], 0.026)));
  return [
    { mat: OPEN, parts: CUT.slice(1).map((b, i): Part => { const a = CUT[i]!; return convex("side", [a, b, [b[0], -1], [a[0], -1]]); }).concat([convex("side", [[3.02, -1], [9, -1], [9, BODY.A], [3.02, BODY.A]])]) },
    { mat: "screenGlass", parts: star("top", CLEAR, [0.32, 1.7]) },
    { mat: "screenTintGlass", parts: star("top", TINT, [0.4, 2.38]) },
    { mat: "mask", parts: star("top", FRAME, [0.35, 1.8]) },
    { mat: "roofLampGlass", parts: star("top", ROOF_LAMP, [0.07, 3.1]) },
    { mat: "coverJoint", parts: [...line("front", COVER_TOP, 0.018), ...line("side", COVER_SIDE, 0.02), ...line("front", COVER_FOOT, 0.016), convex("front", [[0, 0.5], [0.006, 0.5], [0.006, 1.445], [0, 1.445]])] },
    { mat: "lampGlass", parts: star("top", LENS) },
    { mat: "slotDark", parts: slats },
    { mat: "mask", parts: line("top", LAMP, 0.014, true) },
    { mat: "lampPod", parts: star("top", LAMP, [0.62, 0.62]) },
    { mat: "stripe", parts: [convex("side", [STRIPE_LOW[0]!, [0.977, at(STRIPE_LOW, 0.977)], STRIPE_HIGH[0]!]), ...between(STRIPE_LOW, STRIPE_HIGH, 0.977, 9)] },
    { mat: "loungeGlass", parts: panes },
    { mat: "band", parts: between(LOUNGE_LOW, LOUNGE_HIGH, 1.3, 9) },
    { mat: "jointDark", parts: [...line("side", CAB_SIDE, 0.014), ...line("top", CAB_TOP, 0.014), ...line("side", SILL, 0.013)] },
    { mat: "seam", parts: [...line("top", ROOF_LAMP, 0.02), ...line("side", SKIRT_JOINT, 0.012), ...line("top", [[0.22, 3.2], [0.22, JOIN]], 0.012), ...line("top", [[0.75, 3.55], [0.75, JOIN]], 0.012), ...line("side", FLUTE.slice(5), 0.012)] },
    { mat: "flute", parts: star("side", FLUTE, [1.7, 0.885]) },
  ];
}

/** The skin's own triangles on the +Z half. */
const SKIN: readonly Tri[] = (() => {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!;
    // over the leading bogie the sides stand open below
    if (u0 >= 3 && d0 >= 3.2 - 1e-6) continue;
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  return out;
})();

/** The dark plough under the chin: [d, half width, foot]. */
const PLOUGH: ReadonlyArray<readonly [number, number, number]> = [[0.68, 0.4, 0.37], [0.95, 0.58, 0.34], [1.45, 0.68, 0.31], [2.05, 0.72, 0.29]];
/** The faceted skin's half width at height y below its widest one, on the row of facets at d. */
function rowHalf(d: number, y: number): number {
  let a = section(2, d);
  for (const u of COLUMNS) if (u > 2) { const b = section(u, d); if (b[0] <= y) return b[1] + ((a[1] - b[1]) * (y - b[0])) / Math.max(1e-9, a[0] - b[0]); if (u === 3 && d >= 3.2 - 1e-6) return b[1] + 0.003; a = b; }
  return 0.02;
}
function half(d: number, y: number): number {
  let i = 0;
  while (i + 2 < ROWS.length && d > ROWS[i + 1]!) i++;
  const p = ROWS[i]!, q = ROWS[i + 1]!, t = Math.min(1, (d - p) / (q - p));
  return rowHalf(p, y) * (1 - t) + rowHalf(q, y) * t - 0.001;
}

/** The leading bogie's opening: its ceiling, the skin closed along the skirt's slant; and the plough under the chin. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), top = BODY.A - 0.004;
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  m.scope("bogie bay", () => {
    const ds: readonly number[] = [3.02, ...ROWS.filter((d) => d > 3.02 && d < JOIN), JOIN + 0.02];
    for (let i = 0; i + 1 < ds.length; i++) {
      const a = ds[i]!, b = ds[i + 1]!, za = half(Math.min(a, JOIN), top), zb = half(Math.min(b, JOIN), top);
      quad([X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, -za], [0, -1, 0]);
    }
    for (let i = 0; i + 1 < CUT.length; i++) {
      const a = CUT[i]!, b = CUT[i + 1]!, za = half(a[0], a[1] + 0.003), zb = half(b[0], b[1]);
      quad([X(a[0]), a[1], za], [X(b[0]), b[1], zb], [X(b[0]), b[1], -zb], [X(a[0]), a[1], -za], [-e, -0.8, 0]);
    }
  });
  m.scope("plough", () => {
    const ring = PLOUGH.map((p): Vec3[] => [[X(p[0]), 0.58, p[1]], [X(p[0]), p[2], p[1] - 0.07], [X(p[0]), p[2], 0.07 - p[1]], [X(p[0]), 0.58, -p[1]]]);
    for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < 3; k++) quad(ring[i]![k]!, ring[i + 1]![k]!, ring[i + 1]![k + 1]!, ring[i]![k + 1]!, k === 1 ? [0, -1, 0] : [0, -0.3, 1 - k]);
    quad(ring[0]![0]!, ring[0]![1]!, ring[0]![2]!, ring[0]![3]!, [e, 0, 0]);
    const last = ring[ring.length - 1]!;
    quad(last[0]!, last[1]!, last[2]!, last[3]!, [-e, 0, 0]);
  });
}

/** The DB logo between the lamps, [u, v] in fractions of its width and height from its middle: the letters' bars. */
const DB_BARS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-0.36, -0.28, -0.29, 0.29], [-0.28, -0.1, -0.29, -0.18], [-0.28, -0.1, 0.18, 0.29], [-0.12, -0.04, -0.2, 0.2],
  [0.05, 0.13, -0.29, 0.29], [0.13, 0.3, -0.29, -0.18], [0.13, 0.28, -0.05, 0.05], [0.13, 0.28, 0.18, 0.29], [0.27, 0.35, -0.2, -0.03], [0.26, 0.34, 0.03, 0.2],
];

/** What stands on the skin: the lamps' lights and ribs, the logo, the bolts, the wiper, the cover's release, the lip over the bogie. */
function details(m: MeshBuilder, X: At, logo: boolean): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X, SKIN);
  const patch = (view: View, mat: string, s: number, poly: readonly Pt[], proud: number): void => {
    const p = poly.map((q) => on(view, q, s, proud)), tris: Vec3[] = [];
    for (let i = 1; i + 1 < p.length; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets(mat, tris, view === "top" ? [e * 0.6, 1, 0] : view === "side" ? [0, 0, s] : [e, 0.2, 0]);
  };
  const disc = (view: View, mat: string, s: number, c: Pt, r: number, proud: number, n = 8): void =>
    patch(view, mat, s, Array.from({ length: n }, (_, i): Pt => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)]), proud);
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      disc("top", "lampChrome", s, [0.655, 0.6], 0.062, 0.004, 12);
      disc("top", "lampHead", s, [0.655, 0.6], 0.045, 0.008, 12);
      disc("top", "lampRed", s, [0.7, 0.755], 0.03, 0.006, 8);
      // the lens's ribs
      for (let i = 0; i < 6; i++) {
        const t = 0.1 + i * 0.15, a: Pt = [0.565 + 0.05 * t, 0.46 + 0.26 * t], b: Pt = [0.722 + 0.07 * t, 0.545 + 0.3 * t];
        patch("top", "lampRib", s, [a, b, [b[0], b[1] + 0.007], [a[0], a[1] + 0.007]], 0.011);
      }
    }
    for (const z of [-0.07, 0.07]) disc("top", "lampHead", 1, [z, 2.98], 0.045, 0.006, 10);
  });
  if (logo) m.scope("logo", () => {
    const y = 1.56, w = 0.29, h = 0.155, box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0 * w, y + v0 * h], [u1 * w, y + v0 * h], [u1 * w, y + v1 * h], [u0 * w, y + v1 * h]];
    // (seen from ahead the nose's right side is on the viewer's left)
    const put = (u0: number, u1: number, v0: number, v1: number): void => patch("front", "logoRed", 1, box(-e * u0, -e * u1, v0, v1), 0.004);
    for (const b of DB_BARS) put(b[0], b[1], b[2], b[3]);
    for (const k of [-1, 1]) { put(-0.45, 0, k * 0.5, k * 0.42); put(0, 0.45, k * 0.5, k * 0.42); put(k * 0.5, k * 0.455, -0.42, 0.42); put(k * 0.5, k * 0.45, -0.42, -0.5); put(k * 0.5, k * 0.45, 0.42, 0.5); }
  });
  m.scope("bolts", () => { for (const s of [1, -1]) for (const d of BOLTS) disc("side", "bolt", s, [d, 1.043], 0.013, 0.004, 6); });
  m.scope("wiper", () => {
    const p = (z: number, d: number, h: number): Vec3 => on("top", [z, d], 1, h);
    // on the train's left: its bearing under the glass, the two rods, the blade
    m.rod("wiper", p(-0.05, 0.71, 0.0), p(-0.05, 0.71, 0.06), 0.045, 8);
    m.rod("wiper", p(-0.05, 0.71, 0.05), p(-0.42, 0.97, 0.06), 0.026, 6);
    m.rod("wiper", p(-0.42, 0.97, 0.06), p(-0.66, 1.18, 0.055), 0.016, 5);
    m.rod("wiper", p(-0.66, 1.18, 0.055), p(-0.68, 1.42, 0.05), 0.014, 5);
    m.rod("wiper", p(-0.12, 0.72, 0.03), p(-0.5, 1.02, 0.035), 0.012, 5);
    m.rod("wiper", p(-0.5, 1.0, 0.02), p(-0.6, 1.35, 0.026), 0.015, 5);
    m.rod("wiper", p(-0.6, 1.35, 0.026), p(-0.58, 1.72, 0.022), 0.015, 5);
  });
  m.scope("cover release", () => {
    // off the centre line low on the cover: a dark opening, the grey rod in it
    const o: readonly Pt[] = [[-0.018, 0.75], [-0.13, 0.735], [-0.145, 0.76], [-0.13, 0.795], [-0.018, 0.795]];
    patch("front", "slotDark", 1, o, 0.006);
    m.rod("wiper", [X(0.12), 0.785, -0.055], [X(0.009), 0.717, -0.075], 0.016, 6);
  });
  m.scope("lip", () => {
    // the bright rounded lip over the leading bogie, cut at the cab's joint
    for (const s of [1, -1]) {
      const z = side(s, 1.36, 1.424);
      block(m, "ledge", Math.min(X(3.98), X(6.06)), Math.max(X(3.98), X(6.06)), 1.0, 1.045, z[0], z[1]);
    }
  });
}

/** Draws the nose; X the place of d metres behind the coupling plane; the OBB's units wear no DB logo on it. */
export function drawIceTNose(m: MeshBuilder, X: At, logo: boolean): void {
  m.scope("nose", () => {
    m.scope("skin", () => paintSkin(m, X, SKIN, fieldsOf(), "body", { frontEnd: 0.95, topFrom: 1.3 }, WAIST));
    bay(m, X);
    details(m, X, logo);
  });
}
