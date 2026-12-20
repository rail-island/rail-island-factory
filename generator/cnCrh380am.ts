// The CRH380AM-0204 (the CIT500 "higher speed test train", CSR Sifang, Qingdao, December 2011;
// assets/cr-crh380am/SOURCES.md): a six-car test train on the CRH380A's body, every car motored, for
// 500 km/h. Drawn like the CRH380A (cnCrh380a.ts) - its nose a cab face whose depth is a solid of its
// own (`a380mDepth`) - with its own lead nose: a wide, flat duck-bill tip (an oblong seen head on, not
// the CRH380A's bullet), its skin flat sheet panels, a long low hood rising in a concave line to a canopy set further
// back, and the livery it carries today: silver, a dark grey window band that runs down the nose's
// flank to a point at the tip's corner with the blue stripe under it. Heights above the rail, d behind
// the tip, lat from the centre line. See docs/models/china-units-3.md, "The CRH380AM".

import type { Pt } from "./sliceLoft.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, nose } from "./seriesHelpers.ts";

/** Where the nose meets the body's own section (the published 12.0 m nose). */
const JOIN = 12.0;
/** The body: half width (3.38 m narrowed to the Shinkansen gauge's 3.3 m), belly, shoulder, crown, lean, skirt bottom and top. */
const [W, Y, S, C, LEAN, B, A] = [1.63, 1.45, 3.0, 3.7, 0.96, 0.5, 1.0];

type Tab = readonly Pt[];
const at = (t: Tab, x: number) => edgeAt(t, x);

/** The body's half width at height y below the shoulder (the kit's section: tucked in under the belly, leaning in to the shoulder). */
function sideHalf(y: number): number {
  if (y <= A) return W * (0.9 + 0.07 * Math.max(0, (y - B) / (A - B)));
  if (y <= Y) return W * (0.97 + 0.03 * ((y - A) / (Y - A)));
  return W * (1 - (1 - LEAN) * Math.min(1, (y - Y) / (S - Y)));
}

/** A smooth (monotone cubic, C1) interpolation through a table [x, v], held past its ends: no kinks for the grid to show as creases. */
function smooth(t: Tab): (x: number) => number {
  const n = t.length, xs = t.map((p) => p[0]), vs = t.map((p) => p[1]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const [a, b] = [dl[i - 1]!, dl[i]!];
    if (a * b <= 0) return 0;
    const [h0, h1] = [xs[i]! - xs[i - 1]!, xs[i + 1]! - xs[i]!];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return (x) => {
    if (x <= xs[0]!) return vs[0]!;
    if (x >= xs[n - 1]!) return vs[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h;
    const [h00, h10, h01, h11] = [2 * s ** 3 - 3 * s * s + 1, s ** 3 - 2 * s * s + s, -2 * s ** 3 + 3 * s * s, s ** 3 - s * s];
    return h00 * vs[i]! + h10 * h * m[i]! + h01 * vs[i + 1]! + h11 * h * m[i + 1]!;
  };
}

/**
 * The nose's section by d: a superellipse round its widest height (half width, top, bottom, the
 * widest height, the upper and lower powers), the tip a wide, blunt duck bill - boxy powers, its top,
 * bottom and width only flattening going back (no neck: test/cnCrh380amNose.test.ts) - drawn into the
 * body's own section over the last 4 m.
 */
const NA = smooth([[0, 0], [0.08, 0.5], [0.25, 0.74], [0.5, 0.86], [0.9, 0.94], [1.4, 0.99], [2.0, 1.04], [3.0, 1.12], [4.5, 1.24], [6.0, 1.36], [8.0, 1.49], [10.0, 1.58], [12.0, W]]);
/** The tip's height (the nose's centre there; the distant model's tip too). */
const TIP_Y = 0.98;
/** The duck bill's length: its top rises gently over the first TIP_L m, then the long nose's table takes over. */
const TIP_L = 3.0;
/** The long nose's top line from TIP_L back: a concave rise to the crown at the join. */
const NT_LONG = smooth([[3.0, 1.75], [4.0, 1.92], [5.0, 2.1], [6.0, 2.3], [7.0, 2.52], [8.0, 2.75], [9.0, 2.98], [10.0, 3.22], [11.0, 3.46], [11.6, 3.62], [12.0, C]]);
/** The duck bill's blunt front: a quarter ellipse over its first BILL_L m, so its face stands near upright. */
const BILL_L = 1.0;
const bill = (d: number) => { const u = Math.min(1, Math.max(0, d / BILL_L)); return Math.sqrt(1 - (1 - u) ** 2); };
const NT = (d: number) => (d >= TIP_L ? NT_LONG(d) : TIP_Y + 0.5 * bill(d) + 0.09 * d);
/** The bottom line: the bill's round down to its 0.36 m floor at BILL_L, level there. */
const NB = (d: number) => TIP_Y - 0.62 * bill(d);
const YC = smooth([[0, 0.98], [1.4, 0.98], [3.0, 1.08], [5.0, 1.25], [8.0, 1.4], [12.0, Y]]);
const NTE = smooth([[0, 3.2], [1.4, 3.0], [3.0, 2.5], [6.0, 2.15], [12.0, 2.0]]);
const NBE = smooth([[0, 3.4], [1.4, 3.6], [3.0, 4.0], [6.0, 5.0], [12.0, 6.0]]);
/** The canopy, by d: its crown, its half width and how far its rounded top drops to its walls. */
const HB = smooth([[6.0, 2.3], [6.4, 2.55], [7.0, 2.78], [7.6, 2.98], [8.3, 3.14], [9.1, 3.26], [10.0, 3.36], [10.9, 3.48], [11.5, 3.6], [12.0, 3.7]]);
const WB = smooth([[6.0, 0.0], [6.2, 0.45], [6.6, 0.65], [7.2, 0.78], [8.0, 0.86], [9.0, 0.92], [10.0, 0.97], [10.9, 1.06], [11.5, 1.18], [12.0, 1.3]]);
const DROP = smooth([[6.0, 0.2], [6.6, 0.32], [7.6, 0.45], [8.8, 0.52], [10.0, 0.56], [11.0, 0.6], [12.0, 0.7]]);
const CANOPY_D = 6.0;
/** The lower flank over the leading bogie: narrow below BOGIE_TOP from BOGIE_START back to BOGIE_END, flaring out to the body behind it. */
const [BOGIE_TOP, BOGIE_HW, BOGIE_START, BOGIE_END, FLARE_END] = [0.95, 0.55, 2.0, 7.25, 7.9];
/** The coupler cover's seam, d behind the tip: a thin line, the cover painted white like the nose. */
const SEAM_D = 1.0;

/** The body's own section's half width at height y. */
const bodyHalf0 = (y: number) => (y <= S ? sideHalf(y) : y < C ? W * LEAN * Math.sqrt(1 - ((y - S) / (C - S)) ** 2) : 0);

/** The superellipse section's half width at d and height y (0 off it). */
function superHalf(d: number, y: number): number {
  const [a, top, bot, yc] = [NA(d), NT(d), NB(d), YC(d)];
  const [u, n] = y >= yc ? [(y - yc) / Math.max(1e-6, top - yc), NTE(d)] : [(yc - y) / Math.max(1e-6, yc - bot), NBE(d)];
  return u >= 1 ? 0 : a * Math.pow(1 - Math.pow(u, n), 1 / n);
}

/** The nose's own half width at d and height y, without the canopy: its section, drawn into the body's toward the join. */
function noseHalf(d: number, y: number): number {
  let w = superHalf(d, y);
  if (w > 0 && d > 8) {
    const t = Math.min(1, (d - 8) / 4), s = t * t * (3 - 2 * t);
    w += (bodyHalf0(y) - w) * s;
  }
  if (y < BOGIE_TOP && d > BOGIE_START && d < FLARE_END) {
    const cut = Math.max(BOGIE_HW, superHalf(BOGIE_START, y));
    w = Math.min(w, d <= BOGIE_END ? cut : cut + (w - cut) * ((d - BOGIE_END) / (FLARE_END - BOGIE_END)));
  }
  return w;
}

/** The canopy's half width at d and height y (0 off it). */
function canopyHalf(d: number, y: number): number {
  if (d < CANOPY_D) return 0;
  const [hb, wb, dr] = [HB(d), WB(d), DROP(d)];
  const y0 = hb - dr;
  return y <= y0 ? wb : y < hb ? wb * Math.sqrt(1 - ((y - y0) / dr) ** 2) : 0;
}

/** The first d at which the half width `half` reaches lat at height y (bisection; the half width only grows toward the join). */
function sectionDepth(half: (d: number, y: number) => number, lat: number, y: number): number {
  if (half(JOIN, y) <= lat) return JOIN;
  let [a, b] = [0, JOIN];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (half(m, y) > lat) b = m; else a = m; }
  return b;
}

/**
 * The nose's skin is flat sheet panels, not a smooth round (the player's reply to draft 2: "not round,
 * many straight panels of sheet metal"): its depth is sampled on a coarse lattice of these half widths
 * and heights and each lattice cell is two flat triangles, so the nose reads as facets meeting in
 * straight creases. The canopy stays round: it is glass and its black frame, set into the panels.
 */
const PANEL_LAT = [0, 0.4, 0.76, 1.05, 1.35, W];
const PANEL_Y = [0.5, 0.72, 0.98, 1.24, 1.52, 1.85, 2.2, 2.6, 3.0, 3.35, C];
const PANEL_D = PANEL_Y.map((y) => PANEL_LAT.map((lat) => sectionDepth(noseHalf, lat, y)));

/** The panelled nose's depth at (lat, y): the lattice cell's flat triangle through it (the diagonal from its lower outer to its upper inner corner). */
function panelDepth(lat: number, y: number): number {
  const l = Math.min(Math.abs(lat), W), yy = Math.min(C, Math.max(PANEL_Y[0]!, y));
  let i = 0, j = 0;
  while (i < PANEL_LAT.length - 2 && l > PANEL_LAT[i + 1]!) i++;
  while (j < PANEL_Y.length - 2 && yy > PANEL_Y[j + 1]!) j++;
  const u = (l - PANEL_LAT[i]!) / (PANEL_LAT[i + 1]! - PANEL_LAT[i]!), v = (yy - PANEL_Y[j]!) / (PANEL_Y[j + 1]! - PANEL_Y[j]!);
  const [d00, d10, d01, d11] = [PANEL_D[j]![i]!, PANEL_D[j]![i + 1]!, PANEL_D[j + 1]![i]!, PANEL_D[j + 1]![i + 1]!];
  // u + v <= 1: the lower inner triangle, else the upper outer one
  return u + v <= 1 ? d00 + (d10 - d00) * u + (d01 - d00) * v : d11 + (d01 - d11) * (1 - u) + (d10 - d11) * (1 - v);
}

/** The surface's depth at (lat, y); cached (the grid asks each point many times). */
const DEPTH = new Map<number, Map<number, number>>();
export function a380mDepth(lat: number, y: number): number {
  let row = DEPTH.get(y);
  if (!row) DEPTH.set(y, (row = new Map()));
  let v = row.get(lat);
  if (v === undefined) { v = Math.round(Math.min(panelDepth(lat, y), sectionDepth(canopyHalf, lat, y)) * 1e5) / 1e5; row.set(lat, v); }
  return v;
}

/** The grid's rows (the shape's and the paint's heights): dense over the tip, the bogie's fender and the canopy, a row on every panel crease (PANEL_Y). */
const ROWS = [0.5, 0.6, 0.72, 0.8, 0.9, 0.95, 0.98, 1.06, 1.18, 1.24, 1.3, 1.4, 1.52, 1.64, 1.76, 1.85, 2.0, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.0, 3.1, 3.2, 3.3, 3.35, 3.4, 3.5, 3.6, 3.66, 3.7];
const PROFILE: Pt[] = ROWS.map((y): Pt => [y, a380mDepth(0, y)]);

/** The nose's own top (without the canopy) at d and lat: where the canopy's wall stands out of it. */
function noseTop(d: number, lat: number): number {
  const [a, top, yc, n] = [NA(d), NT(d), YC(d), NTE(d)];
  return lat >= a ? yc : yc + (top - yc) * Math.pow(1 - Math.pow(lat / a, n), 1 / n);
}

/** The valley where the canopy's wall meets the nose's top, by d. */
const valley = (d: number) => noseTop(d, WB(d));

/**
 * A paint's back edge [y, d] cut to the canopy: at each height no further back than where the valley
 * rises above it less `gap` (the paint on the canopy's walls only, never on the nose's top beside it).
 */
function onCanopy(back: Pt[], gap: number): Pt[] {
  const [y0, y1] = [back[0]![0], back[back.length - 1]![0]];
  return Array.from({ length: 7 }, (_, i): Pt => {
    const y = y0 + ((y1 - y0) * i) / 6;
    let dv = 12;
    for (let d = 6.4; d <= 12; d += 0.02) if (valley(d) > y - gap) { dv = d; break; }
    return [Math.round(y * 1e4) / 1e4, Math.round(Math.min(edgeAt(back, y), dv) * 1e4) / 1e4];
  });
}

/** The coupler cover's seam seen head on: a thin dark line round the panelled nose SEAM_D behind the tip, short bars [lat, y]. */
function seam(): Array<{ mat: string; pts: Pt[]; fine: number }> {
  const [a, top, bot, yc] = [NA(SEAM_D), NT(SEAM_D), NB(SEAM_D), YC(SEAM_D)];
  const [t, n] = [0.004, 40];
  // along the ray from the section's centre at angle th, the point where the panels stand SEAM_D behind the tip (or the face's bottom row)
  const reach = (th: number): number => {
    const [c, s] = [Math.cos(th), Math.sin(th)];
    const p = (r: number): Pt => [r * a * c, yc + r * (s >= 0 ? top - yc : yc - bot) * s];
    let [lo, hi] = [0, 1.5];
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, [l, y] = p(m); if (y >= PANEL_Y[0]! && panelDepth(l, y) < SEAM_D) lo = m; else hi = m; }
    return lo;
  };
  const o = (th: number, e: number): Pt => {
    const [c, s] = [Math.cos(th), Math.sin(th)], r = reach(th), h = s >= 0 ? top - yc : yc - bot;
    const len = Math.hypot(a * c, h * s) || 1;
    return [Math.round((r * a + (e * a) / len) * c * 1e4) / 1e4, Math.round((yc + (r * h + (e * h) / len) * s) * 1e4) / 1e4];
  };
  return Array.from({ length: n }, (_, i) => {
    const [p, q] = [(2 * Math.PI * i) / n, (2 * Math.PI * (i + 1)) / n];
    return { mat: "seam", pts: [o(p, -t - 0.012), o(q, -t - 0.012), o(q, t - 0.012), o(p, t - 0.012)], fine: 2 };
  });
}

/** A symmetric outline [lat, y] from its right half (bottom centre round to top centre). */
const mirror = (half: Pt[]): Pt[] => [...half, ...half.slice(1, -1).reverse().map(([l, y]): Pt => [-l, y])];
/** The windscreen seen head on (photo-crh380a-2785-jox, -6068l): one wide pane with rounded corners, its top under the canopy's crown. */
const SCREEN: Pt[] = mirror([[0, 2.5], [0.42, 2.5], [0.56, 2.53], [0.63, 2.6], [0.66, 2.72], [0.66, 2.92], [0.62, 3.04], [0.52, 3.11], [0.3, 3.15], [0, 3.16]]);
/** An almond headlight on viewer's side sd, beside the canopy's foot: its inner end low and pointed, the outer end high and round. */
const lamp = (sd: number, grow: number): Pt[] =>
  ([[0.66, 2.36], [0.8, 2.27], [0.98, 2.18], [1.16, 2.11], [1.3, 2.09], [1.36, 2.13], [1.3, 2.2], [1.12, 2.28], [0.92, 2.35], [0.75, 2.4]] as Pt[]).map(([l, y]): Pt => {
    const [cl, cy] = [1.0, 2.24];
    return [sd * (cl + (l - cl) * (1 + grow)), cy + (y - cy) * (1 + grow * 3)];
  });

/** A line of paint along a centre line [d, y] of a thickness [d, t] (t 0 at a pointed end), as a sweep's front and back edges by height; `up` the line rising toward its rear, else falling. */
function line(centre: Tab, thick: Tab, up: boolean): { front: Pt[]; back: Pt[] } {
  const ds = Array.from({ length: 41 }, (_, i) => centre[0]![0] + ((centre[centre.length - 1]![0] - centre[0]![0]) * i) / 40);
  const hi = ds.map((d): Pt => [at(centre, d) + at(thick, d) / 2, d]);
  const lo = ds.map((d): Pt => [at(centre, d) - at(thick, d) / 2, d]);
  // each edge as d by height (both edges monotone in d)
  const byY = (pts: Pt[]) => [...pts].sort((p, q) => p[0] - q[0]).filter((p, i, a) => i === 0 || p[0] > a[i - 1]![0] + 1e-6).map(([y, d]): Pt => [Math.round(y * 1e4) / 1e4, Math.round(d * 1e4) / 1e4]);
  // rising rearward the upper edge is reached first going back, falling the lower one
  return up ? { front: byY(hi), back: byY(lo) } : { front: byY(lo), back: byY(hi) };
}

/**
 * The dark window band's front, its edges measured on the side view (photo-crh380am-0204-in-bengbu-
 * 20250713.jpg) and checked on -at-haikou-, -near-longmen-, -at-lianyuqiao- and the player's photographs:
 * full height (to 2.95 m) from the join forward to 11 m behind the tip - the "CRH" mark sits on it there -
 * then a wedge running down the nose's flank under the canopy's dark oval to a point 1.1 m behind the tip.
 */
const BAND = line([[1.1, 0.95], [1.8, 1.2], [3.0, 1.4], [4.2, 1.565], [5.4, 1.695], [6.5, 1.815], [7.7, 1.975], [8.9, 2.14], [10.1, 2.3], [11.0, 2.395], [13.6, 2.46]], [[1.1, 0.0], [1.8, 0.2], [3.0, 0.3], [4.2, 0.37], [5.4, 0.45], [6.5, 0.53], [7.7, 0.65], [8.9, 0.82], [10.1, 1.0], [11.0, 1.11], [13.6, 0.98]], true);
/** The blue stripe: 0.12 m under the band all along it, level 1.72 - 1.85 m on the cars, down the nose to its point 0.9 m behind the tip. */
const STRIPE = line([[0.9, 0.7], [1.1, 0.765], [1.8, 0.915], [3.0, 1.065], [4.2, 1.195], [5.4, 1.285], [6.5, 1.365], [7.7, 1.465], [8.9, 1.545], [10.1, 1.615], [13.6, 1.785]], [[0.9, 0.0], [1.1, 0.07], [1.8, 0.1], [3.0, 0.13], [4.2, 0.13], [5.4, 0.13], [6.5, 0.13], [7.7, 0.13], [8.9, 0.13], [10.1, 0.13], [13.6, 0.13]], true);

const A380M_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: 11.0, first: JOIN + 2.0, reach: 0, roofFrom: 9, cols: [6, 9, 1, 2], tolerance: 0.07,
  // the plan: the face's columns across the centre, the corners out to the body's side (the depth is a380Depth's)
  profile: PROFILE, corner: [[B, 1.0], [C, 1.0]], cornerDepth: [[B, 1.0], [C, 1.0]], rows: ROWS,
  reshape: (lat, y) => a380mDepth(lat, y),
  bands: () => [[0, 9, "white"]],
  paint: [
    // the nose's lower flank white down to its bottom ahead of the skirts, the grey skirt behind the leading bogie
    { mat: "white", front: [[B - 0.1, -9], [A, -9]], back: [[B - 0.1, FLARE_END], [A, FLARE_END]], top: A },
    { mat: "skirtG", front: [[B - 0.1, FLARE_END - 0.7], [A - 0.02, FLARE_END - 0.7]], back: [[B - 0.1, 99], [A - 0.02, 99]], top: A - 0.02 },
    // the canopy's black oval round its glass, then the side windows in it
    { mat: "cabMask", front: [[2.42, -9], [3.2, -9]], back: onCanopy([[2.42, 7.0], [2.5, 8.4], [2.6, 9.6], [2.75, 10.6], [2.95, 11.1], [3.2, 11.3]], 0), top: 3.2, lat: 1.1 },
  ],
  decals: seam(),
  fields: [
    { mat: "screenGlass", pts: SCREEN },
    { mat: "lampRim", pts: lamp(1, 0.07) }, { mat: "lampRim", pts: lamp(-1, 0.07) },
    { mat: "lampCover", pts: lamp(1, 0) }, { mat: "lampCover", pts: lamp(-1, 0) },
    { mat: "lampHead", pts: lamp(1, -0.5) }, { mat: "lampHead", pts: lamp(-1, -0.5) },
  ],
  panes: [], lodGlass: { hw: 0.62, y: [2.5, 3.12] },
  wipers: Array.from({ length: 5 }, (_, i): [Pt, Pt] => {
    const p = (t: number): Pt => [0.08 - 0.34 * t, 2.54 + 0.4 * t];
    return [p(i / 5), p((i + 1) / 5)];
  }),
  // the distant model's nose: the rounded tip, the long rising top and the canopy, on few rows
  lod: { profile: [[B, 1.1], [TIP_Y, 0], [1.7, 3.35], [2.5, 6.4], [3.25, 9.0], [C, JOIN]], corner: [[B, 1.4], [C, 1.2]], cornerDepth: [[B, 6.5], [TIP_Y, 5.5], [1.7, 5.5], [2.5, 4.5], [3.25, 3.0], [C, 0.02]], rows: [B, TIP_Y, 1.7, 2.5, 3.25, C] },
};

/** Silver, the dark grey band and the blue stripe (the photographs of 2020 - 2026); the material names are the CRH380A's. */
const SILVER = "#c4c8cc";
export const CRH380AM_LIVERY: ShinkansenLivery = {
  title: "Inspection silver", number: "CRH380AM-0204",
  palette: {
    white: { color: SILVER, metallic: 0.55, roughness: 0.3 }, blue: c("#1e4fc2", 0.4), dark: c("#3a3f45", 0.3), roofG: { color: "#b9bdc1", metallic: 0.5, roughness: 0.4 }, skirtG: c("#8f969c", 0.6),
    cabMask: { color: "#16191c", metallic: 0.3, roughness: 0.15, glass: true }, seam: c("#6b7177", 0.5), lampCover: { color: "#d3d8dc", metallic: 0.3, roughness: 0.12, glass: true }, lampRim: c("#5d646a", 0.35),
    screenGlass: { color: "#34444f", metallic: 0.4, roughness: 0.08, glass: true }, mark: c("#f4f6f7", 0.5),
  },
  // the white "CRH" mark on the band just ahead of the crew door (photo-...-in-bengbu-..., -at-lianyuqiao-)
  endLettering: [{ text: "CRH", d: -0.95, y: 2.3, h: 0.38, mat: "mark" }],
  // silver, the blue stripe, a silver gap and the dark window band up to the shoulder
  bands: [[0, 1.72, "white"], [1.72, 1.85, "blue"], [1.85, 1.97, "white"], [1.97, 2.95, "dark"], [2.95, 9, "white"]],
  doors: [[0, 1.72, "white"], [1.72, 1.85, "blue"], [1.85, 9, "white"]],
  roof: "roofG", skirt: "skirtG",
  endSweeps: [
    // silver over the bands ahead of the nose's join, then the band's wedge and the stripe down the nose
    { mat: "white", front: [[A, -9], [S, -9]], back: [[A, 13.45], [S, 13.45]], face: false },
    { mat: "dark", ...BAND, face: true },
    { mat: "blue", ...STRIPE, face: true },
  ],
};

/** The pantographs: two on six cars, on the second and fourth, only the rear one raised (photo-crh380am-0204-near-longmen-...). */
const panSlots = (n: number): Array<{ k: number; lowered?: boolean }> => {
  const rear = Math.max(1, n - 3), front = rear - 2;
  return front >= 1 ? [{ k: front, lowered: true }, { k: rear }] : [{ k: rear }];
};

/**
 * The end car's layout (d behind the body's front at the join), measured on the side view
 * photo-crh380am-0204-in-bengbu-20250713.jpg (42 px/m) and the player's own photographs: an inspection
 * car's few windows - the crew door just behind the nose's join, the "CRH" mark ahead of it on the band,
 * then four small windows 1.6 m apart and a blank band to the inner end.
 */
const END_DOOR: readonly [number, number, number] = [0.3, 1.25, -1];
const END_WINDOWS = Array.from({ length: 4 }, (_, i): [number, number] => [4.1 + 1.58 * i, 4.7 + 1.58 * i]);
/** The intermediate cars: one door at the inner end, a group of six small windows mid car (photo-...-near-longmen-...). */
const MID_DOOR: readonly [number, number, number] = [23.1, 24.05, 1];
const MID_WINDOWS = Array.from({ length: 6 }, (_, i): [number, number] => [8.2 + 1.58 * i, 8.8 + 1.58 * i]);

export const CRH380AM: ShinkansenSeries = {
  // the CRH380A's cars: 26.5 m end car (12.0 m of nose), 25.0 m intermediate car, 3.7 m high; six cars
  endLength: 26.5, midLength: 25.0, W, Y, S, C, lean: LEAN, B, A, cars: [6],
  nose: nose(0.1, 1, 2, [[0, C]], [[0, S]], [[0, 1.3]], [[0, 1.1]], [[0, 1.0]]), windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: A380M_FACE,
  windows: [[2.12, 2.78]], windowW: 0.8, pitch: 1.04, door: [1.3, 3.1, 2.3, 2.85], doorW: 0.95, doorGlassW: 0.26,
  layout: {
    end: { doors: [END_DOOR], windows: END_WINDOWS },
    middle: { doors: [MID_DOOR], windows: MID_WINDOWS },
  },
  numberAt: [-6.75, 1.42, 0.11],
  endBogies: [5.35 - JOIN, 22.85 - JOIN], bogieCentres: 17.5, wheelR: 0.43, wheelbase: 2.5,
  pantographSlots: panSlots,
  liveries: { cit: CRH380AM_LIVERY },
  // 22,800 kW over six motored cars (6M0T), 500 km/h design speed (zh.wikipedia)
  weight: { end: 50, middle: 48 }, power: 3800, maxspeed: 500,
};
