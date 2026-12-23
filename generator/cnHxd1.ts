// China Railway's HXD1 (DJ4), the 9,600 kW eight-axle freight electric that CSR
// Zhuzhou built with Siemens from 2006 on the EuroSprinter ES64F4 platform: two
// identical single-cab Bo'Bo' sections coupled back to back by their inner ends,
// with a gangway between them. This is the first batch (numbers under 1000) as HXD1
// 0151 ran in 2018: the original scheme in its light blue, a silver trapezoid as high as
// the side wall holding the red "Hexie" and the number, the face dark over a silver lamp
// band. The later batches (1454, 1912: an oval top lamp, round lamps, a light roof) are
// not drawn.
//
// Measured through cameras fitted together to HXD1 0151, 0026 and 0004 (assets/cr-hxd1/
// SOURCES.md; the fixed points are the published 35.222 m over the couplers, the bogie
// centres 9.0 m and the wheelbase 2.8 m; the fit is mostly within 2 px). The body is drawn
// 2.96 m wide so that the handrails stay inside the UIC gauge's 3.1 m.
//
// Each section is drawn in its own frame - the cab at +x, the flat inner end at -x - and
// placed twice, the rear one turned, as the two sections of one articulated vehicle hinged
// at the coupler plane between them. The cab is folded sheet, not rounded: a flat face
// upright to the waist and raked back above it, beside it one facet a side that runs back to
// the body and closes to a point at the roof, over it the flat roof. The upper side leans in
// from the shoulder to the roof edge and carries the louvres. The recess under the face, the
// plough, bogies and underframe are in cnHxd1Gear.ts.
// See docs/models/china-locos.md "The HXD1's body".

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { articulate } from "./tramKit.ts";
import { KIT_PALETTE, c, kinks, lerpTable, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { HXD1_APRON_X, HXD1_BOGIES, HXD1_COUPLER_Y, HXD1_FACE_Y0, HXD1_GEAR_PALETTE, HXD1_HALF, HXD1_HALF_BASE, HXD1_INNER_X, HXD1_WHEEL_R, HXD1_Y0, hxd1Front, hxd1Underframe } from "./cnHxd1Gear.ts";
import { LOD_GLASS, lodBogie, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { fitUnit, roofPart, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];
type Pt = readonly [number, number];

/** The running number the model carries (HXD1 0151, photographed in 2018). */
export const HXD1_NUMBER = "HXD10151";
export { HXD1_HALF };

// heights (m over the rail)
const Y0 = HXD1_Y0; // the body's bottom
const BAND = 1.43; // the dark grey band's top along the sides
const SILVER_TOP = 2.14; // the lamp band's top
const WAIST = 2.28; // the face's and the facets' fold
const SHOULDER = 3.57; // the side wall's top
const ROOF = 4.06; // the roof's edge

/** The face's centre line [y, local x]: nearly upright to the waist, folded back above it, rolling over into the roof. */
const TIP: Table = [[Y0, 8.47], [BAND, 8.55], [SILVER_TOP, 8.63], [WAIST, 8.62], [2.4, 8.59], [3.52, 8.16], [3.88, 7.96], [3.99, 7.86], [ROOF, 7.72]];
/** The half width: upright sides to the shoulder, leaning in to the roof edge. */
const HW: Table = [[Y0, 1.48], [SHOULDER, 1.48], [ROOF, 1.19]];
/** The flat face's half width: its edge leans out a little toward the roof, where it meets the roof's own edge. */
const FACE: Table = [[Y0, 1.1], [WAIST, 1.1], [3.52, 1.14], [ROOF, 1.17]];
/** How far the facet beside the face runs back to the side wall: folded at the waist, closing to a point at the roof. */
const FACET: Table = [[Y0, 0.52], [BAND, 0.47], [WAIST, 0.47], [SHOULDER, 0.56], [ROOF, 0.03]];

const tip = (y: number) => lerpTable(TIP, y);
const hw = (y: number) => lerpTable(HW, y);
/** The cab end's plan at height y: [z, setback]: the face's middle and edge, the facet's rear edge. */
const frontPlan = (y: number): Pt[] => [[0, 0], [lerpTable(FACE, y), 0], [hw(y), lerpTable(FACET, y)]];
/** The inner end's plan: flat, its corners chamfered. */
const rearPlan = (y: number): Pt[] => { const w = hw(y); return [[0, 0], [w - 0.04, 0], [w, 0.04]]; };

/** The heights where the profiles kink: rows of the shell and of every panel on it. */
const KINKS = kinks(TIP, HW, FACE, FACET);

// --- paint -------------------------------------------------------------------------------------

type Band = readonly [number, number, string];
const SIDE: readonly Band[] = [[Y0, BAND, "cnGrey"], [BAND, ROOF, "cnBlue"]];
const FACE_BANDS: readonly Band[] = [[Y0, SILVER_TOP, "cnSilver"], [SILVER_TOP, ROOF, "cnFace"]];
const bandAt = (bands: readonly Band[], y: number): string => (bands.find(([a, b]) => y >= a && y <= b) ?? bands[bands.length - 1]!)[2];

/** The silver trapezoid on each side: from the grey band to the shoulder, both ends leaning in. */
const PANEL: Ring = [[3.29, BAND], [2.38, SHOULDER], [-6.17, SHOULDER], [-7.21, BAND]];

const PALETTE = {
  ...KIT_PALETTE,
  ...HXD1_GEAR_PALETTE,
  cnBlue: c("#3d7ab0", 0.5),
  cnSilver: c("#b7bdc4", 0.45),
  cnGrey: c("#59626a", 0.65),
  cnFace: c("#444a52", 0.5),
  cnSeam: c("#1d3d5e", 0.6),
  cnRed: c("#dc2f3c", 0.5),
  cnRedDull: c("#b8444e", 0.5),
  cnWhite: c("#eef0f0", 0.5),
  roof: { color: "#4b5055", roughness: 0.8 },
  roofEdge: c("#26282b", 0.8),
  roofBox: c("#34373b", 0.75),
  boxEnd: c("#5b5f63", 0.7),
  grid: c("#454851", 0.6),
  insulator: c("#43302c", 0.6),
  copper: c("#5b483c", 0.6),
  gridBar: c("#5a5e68", 0.6),
  panRed: c("#8c372d", 0.55),
  panArm: c("#33363a", 0.6),
  handrail: c("#d2d5d7", 0.35),
  railBlue: c("#24507e", 0.45),
  lampRim: c("#8e9499", 0.4),
  lensPale: c("#f7f5ea", 0.3),
  lensRed: c("#e0483f", 0.35),
  bellows: { color: "#a5a39a", roughness: 0.9 },
};

// --- the shell ---------------------------------------------------------------------------------

type Region = "front" | "corner" | "side" | "rear";
interface RingPt { x: number; z: number; region: Region; sign: number }

/** The ring at height y, clockwise seen from above: front centre to -z, the -z side, the inner end, the +z side, back to the front centre. */
function ringAt(y: number): RingPt[] {
  const t = tip(y), fp = frontPlan(y), rp = rearPlan(y);
  const out: RingPt[] = [];
  const nf = fp.length - 1, nr = rp.length - 1;
  // the edge starting at each point
  for (let i = 0; i <= nf; i++) out.push({ x: t - fp[i]![1], z: -fp[i]![0], region: i === nf ? "side" : i >= 1 ? "corner" : "front", sign: -1 });
  for (let i = nr; i >= 1; i--) out.push({ x: -HXD1_INNER_X + rp[i]![1], z: -rp[i]![0], region: "rear", sign: -1 });
  for (let i = 0; i <= nr; i++) out.push({ x: -HXD1_INNER_X + rp[i]![1], z: rp[i]![0], region: i === nr ? "side" : "rear", sign: 1 });
  for (let i = nf; i >= 1; i--) out.push({ x: t - fp[i]![1], z: fp[i]![0], region: i - 1 >= 1 ? "corner" : "front", sign: 1 });
  return out;
}

function orient(m: MeshBuilder, mat: string, t: [Vec3, Vec3, Vec3], n: Vec3): void {
  const [a, b, cc] = t;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
  const nn = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  if (nn[0]! * n[0] + nn[1]! * n[1] + nn[2]! * n[2] >= 0) m.tri(mat, a, b, cc);
  else m.tri(mat, a, cc, b);
}

/** Lofts the section's body between its rings; the crown capped, the face open under its lower edge (the recess). */
function shell(m: MeshBuilder): void {
  const hs = new Set<number>([...KINKS.filter((y) => y >= Y0 && y <= ROOF), HXD1_FACE_Y0]);
  for (const bands of [SIDE, FACE_BANDS]) for (const [a, b] of bands) for (const h of [a, b]) if (h > Y0 && h < ROOF) hs.add(h);
  const heights = [...hs].sort((a, b) => a - b);
  const groups = new Map<string, Array<{ mat: string; t: [Vec3, Vec3, Vec3]; n: Vec3 }>>();
  for (let i = 1; i < heights.length; i++) {
    const [ya, yb] = [heights[i - 1]!, heights[i]!];
    const [lo, hi] = [ringAt(ya), ringAt(yb)];
    const ym = (ya + yb) / 2;
    for (let j = 0; j < lo.length; j++) {
      const k = (j + 1) % lo.length;
      const { region, sign } = lo[j]!;
      if (region === "front" && yb <= HXD1_FACE_Y0 + 1e-6) continue;
      const a: Vec3 = [lo[j]!.x, ya, lo[j]!.z], b: Vec3 = [lo[k]!.x, ya, lo[k]!.z];
      const cc: Vec3 = [hi[k]!.x, yb, hi[k]!.z], d: Vec3 = [hi[j]!.x, yb, hi[j]!.z];
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 1e-6 && Math.hypot(cc[0] - d[0], cc[2] - d[2]) < 1e-6) continue;
      const mat = bandAt(region === "front" ? FACE_BANDS : SIDE, ym);
      const where = region === "front" ? "cab face" : region === "rear" ? "inner end" : region === "corner" ? `cab facet ${sign > 0 ? "right" : "left"}` : `side ${sign > 0 ? "right" : "left"}`;
      // the edge's outward normal, (-dz, dx) along the clockwise ring; the upper edge's where the lower one is a point
      const en: Vec3 = [-(b[2] - a[2]), 0, b[0] - a[0]];
      const n: Vec3 = Math.hypot(en[0], en[2]) > 1e-9 ? en : [-(cc[2] - d[2]), 0, cc[0] - d[0]];
      if (!groups.has(where)) groups.set(where, []);
      groups.get(where)!.push({ mat, t: [a, b, cc], n }, { mat, t: [a, cc, d], n });
    }
  }
  for (const where of [...groups.keys()].sort()) m.scope(where, () => { for (const g of groups.get(where)!) orient(m, g.mat, g.t, g.n); });
  m.scope("roof", () => {
    m.cap("roof", ringAt(ROOF).map((p) => [p.x, p.z] as [number, number]), ROOF);
    // the dark gutter along each edge
    for (const s of [-1, 1]) block(m, "roofEdge", -HXD1_INNER_X + 0.05, 7.5, ROOF - 0.03, ROOF + 0.03, ...side(s, 1.12, 1.185));
  });
  // the floor, open where the recess stands
  m.scope("floor", () => {
    const x = tip(Y0), xs = x - lerpTable(FACET, Y0), xa = HXD1_APRON_X - 0.05, w = hw(Y0), f = lerpTable(FACE, Y0);
    m.cap("gearDark", [[-HXD1_INNER_X, w], [xs, w], [xa, f], [xa, -f], [xs, -w], [-HXD1_INNER_X, -w]], Y0, false);
    for (const s of [-1, 1]) m.facets("gearDark", [[xs, Y0, s * w], [x, Y0, s * f], [xa, Y0, s * f]], [0, -1, 0]);
  });
  // the recess under the face: its ceiling and its two cheeks, behind the facets' front edges
  m.scope("recess", () => {
    const y1 = HXD1_FACE_Y0, xa = HXD1_APRON_X - 0.05;
    block(m, "gearDark", xa, tip(y1) - 0.004, y1, y1 + 0.03, -1.09, 1.09);
    const cheek: Ring = [[xa, Y0], [tip(Y0), Y0], [tip(BAND), BAND], [tip(y1), y1], [xa, y1]];
    for (const s of [-1, 1]) {
      const z = lerpTable(FACE, Y0);
      sweepZ(m, "cnGrey", cheek, side(s, z - 0.05, z));
      block(m, "cnSilver", tip(y1) - 0.05, tip(BAND) + 0.004, BAND, y1 - 0.003, ...side(s, z - 0.085, z - 0.002));
    }
  });
}
// --- laying things on the skin -------------------------------------------------------------------

/** The point d off side s's wall (+1 right) at x, height y. */
const onSide = (s: number): Place => (x, y, d) => [x, y, s * (hw(y) + d)];
/** The point d ahead of the flat cab face at z (u), height y. */
const onFace: Place = (z, y, d) => [tip(y) + d, y, z];
const FACE_N: Vec3 = [1, 0, 0];
/** The point d off the facet beside the face on side s, t of the way from the face's edge back to the side wall. */
function onFacet(s: number, t: number, y: number, d: number): Vec3 {
  const f = lerpTable(FACE, y), w = hw(y), b = lerpTable(FACET, y);
  const l = Math.hypot(b, w - f);
  return [tip(y) - b * t + (d * (w - f)) / l, y, s * (f + (w - f) * t + (d * b) / l)];
}

/** A framed window: frame and glass. */
function pane(m: MeshBuilder, at: Place, n: Vec3, u: Span, y: Span, r: number, frame: number): void {
  m.scope("frame", () => surfacePanel(m, "rubber", at, n, roundRect(u[0], u[1], y[0], y[1], r), -0.01, 0.014, [], KINKS));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u[0] + frame, u[1] - frame, y[0] + frame, y[1] - frame, Math.max(0.01, r - 0.03)), -0.005, 0.02, [], KINKS));
}

/** Thin bars along polylines in a unit cell (x right, y up), scaled to w x h at (u0, v0), as (u, v) triangles; `flip` reads toward -u. */
export function glyphTris(lines: ReadonlyArray<readonly Pt[]>, u0: number, v0: number, w: number, h: number, t: number, flip: boolean): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const line of lines)
    for (let j = 1; j < line.length; j++) {
      const [ax, ay] = line[j - 1]!, [bx, by] = line[j]!;
      const p = (x: number, y: number): [number, number] => [flip ? u0 - x * w : u0 + x * w, v0 + y * h];
      const a = p(ax, ay), b = p(bx, by);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const nx = (-(b[1] - a[1]) / l) * t / 2, ny = ((b[0] - a[0]) / l) * t / 2;
      // overrun the ends by half the stroke so joints close
      const ex = ((b[0] - a[0]) / l) * t / 2, ey = ((b[1] - a[1]) / l) * t / 2;
      const q: Array<[number, number]> = [[a[0] - ex - nx, a[1] - ey - ny], [b[0] + ex - nx, b[1] + ey - ny], [b[0] + ex + nx, b[1] + ey + ny], [a[0] - ex + nx, a[1] - ey + ny]];
      for (const k of [0, 1, 2, 0, 2, 3]) out.push(q[k]!);
    }
  return out;
}

/**
 * "He xie" (harmony), the characters every HXD carries, as simplified strokes in a
 * unit cell: he (the grain radical and the mouth) and xie (the speech radical and
 * the "all" over the "sun"); the same strokes as the CRH3C's face (cnCrh3c.ts).
 */
export const HEXIE: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.38, 0.97], [0.08, 0.88]], [[0.04, 0.7], [0.46, 0.7]], [[0.25, 0.9], [0.25, 0.0]], [[0.24, 0.62], [0.04, 0.28]], [[0.27, 0.6], [0.44, 0.42]],
    [[0.56, 0.22], [0.56, 0.76], [0.94, 0.76], [0.94, 0.22], [0.56, 0.22]]],
  [[[0.06, 0.94], [0.16, 0.84]], [[0.02, 0.62], [0.15, 0.62], [0.15, 0.08], [0.26, 0.2]],
    [[0.4, 0.98], [0.4, 0.56], [0.6, 0.62]], [[0.4, 0.78], [0.56, 0.8]], [[0.72, 0.98], [0.72, 0.6], [0.97, 0.58]], [[0.88, 0.88], [0.74, 0.8]],
    [[0.42, 0.0], [0.42, 0.44], [0.9, 0.44], [0.9, 0.0], [0.42, 0.0]], [[0.42, 0.22], [0.9, 0.22]], [[0.68, 0.52], [0.62, 0.45]]],
];

/** A brush stroke of the painted characters: its points in the unit cell and its width as a share of the character's height. */
type Brush = readonly [ReadonlyArray<Pt>, number];
/** "He" and "xie" as they are painted on the sides and the face, in heavy strokes (traced from HXD1 0151). */
const PAINTED: ReadonlyArray<readonly Brush[]> = [
  [[[[0.5, 0.95], [0.14, 0.87]], 0.12], [[[0.06, 0.69], [0.52, 0.72]], 0.11], [[[0.33, 0.9], [0.33, 0.04]], 0.12], [[[0.31, 0.66], [0.17, 0.4], [0.04, 0.28]], 0.1],
    [[[0.36, 0.6], [0.5, 0.46]], 0.1], [[[0.65, 0.78], [0.64, 0.24]], 0.11], [[[0.65, 0.76], [0.95, 0.77], [0.93, 0.24]], 0.1], [[[0.64, 0.33], [0.93, 0.33]], 0.09]],
  [[[[0.13, 0.95], [0.24, 0.84]], 0.13], [[[0.03, 0.64], [0.21, 0.66], [0.21, 0.1], [0.35, 0.27]], 0.11], [[[0.45, 0.95], [0.45, 0.58], [0.62, 0.65]], 0.1], [[[0.46, 0.79], [0.6, 0.82]], 0.08],
    [[[0.73, 0.95], [0.74, 0.61], [0.95, 0.6], [0.98, 0.7]], 0.1], [[[0.92, 0.88], [0.75, 0.76]], 0.09], [[[0.66, 0.54], [0.56, 0.43]], 0.09],
    [[[0.46, 0.41], [0.47, 0.03]], 0.1], [[[0.46, 0.39], [0.88, 0.39], [0.87, 0.03]], 0.09], [[[0.47, 0.22], [0.87, 0.22]], 0.07], [[[0.47, 0.05], [0.87, 0.05]], 0.08]],
];
export const painted = (i: number, u0: number, v0: number, w: number, h: number, flip: boolean): Pt[] =>
  PAINTED[i]!.flatMap(([line, t]) => glyphTris([line], u0, v0, w, h, t * h, flip));

/** The class letters small with the D lowered, then the five figures, reading from u0 (toward -u when `flip`). */
function number(u0: number, v0: number, lh: number, fh: number, pitch: number, flip: boolean): Pt[] {
  const g = flip ? -1 : 1, lw = lh * 0.62;
  const x = lw * 1.3, digits = u0 + g * (2 * x + lw * 1.35);
  return [
    ...strokeText("HX", u0, v0, lh, lw, lw * 0.3, flip),
    ...strokeText("D", u0 + g * 2 * x, v0, lh * 0.55, lw * 0.65, 0, flip),
    ...strokeText(HXD1_NUMBER.slice(3), digits, v0, fh, pitch * 0.62, pitch * 0.38, flip),
  ];
}

/** "Taiju Hu duan", the Taiyuan bureau's Hudong depot under the cab's side number, in thin strokes. */
export const DEPOT: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.05, 0.68], [0.95, 0.68]], [[0.5, 0.98], [0.45, 0.5], [0.08, 0.05]], [[0.52, 0.55], [0.94, 0.05]], [[0.42, 0.2], [0.55, 0.06]]],
  [[[0.2, 0.92], [0.85, 0.92], [0.85, 0.7], [0.2, 0.7]], [[0.2, 0.92], [0.18, 0.4], [0.04, 0.02]], [[0.2, 0.52], [0.92, 0.52], [0.88, 0.05], [0.74, 0.08]], [[0.36, 0.36], [0.68, 0.36], [0.68, 0.14], [0.36, 0.14], [0.36, 0.36]]],
  [[[0.04, 0.88], [0.16, 0.78]], [[0.02, 0.6], [0.14, 0.52]], [[0.04, 0.06], [0.18, 0.34]], [[0.26, 0.72], [0.6, 0.72]], [[0.42, 0.95], [0.42, 0.45]], [[0.3, 0.45], [0.56, 0.45], [0.56, 0.1], [0.3, 0.1], [0.3, 0.45]], [[0.7, 0.05], [0.7, 0.92], [0.94, 0.92], [0.94, 0.05]], [[0.7, 0.62], [0.94, 0.62]], [[0.7, 0.36], [0.94, 0.36]]],
  [[[0.4, 0.95], [0.16, 0.84], [0.16, 0.02]], [[0.16, 0.6], [0.4, 0.6]], [[0.16, 0.38], [0.4, 0.38]], [[0.04, 0.14], [0.42, 0.22]], [[0.58, 0.92], [0.58, 0.62], [0.5, 0.52]], [[0.58, 0.92], [0.82, 0.92], [0.82, 0.6], [0.95, 0.58]], [[0.54, 0.44], [0.9, 0.44], [0.5, 0.02]], [[0.6, 0.32], [0.95, 0.02]]],
];

// --- one section ---------------------------------------------------------------------------------

/** The cab side window, the door behind it and the door's two handrails (local x). */
const CAB_WINDOW: Span = [6.85, 7.52], WINDOW_Y: Span = [2.81, 3.43];
const CAB_DOOR: Span = [6.04, 6.7], DOOR_Y: Span = [1.69, 3.46];
/** The louvre panes on the leaning shoulder, front to back; the two sides differ (left: two pairs; right: three, two pairs and a single). */
const LOUVRES_LEFT: readonly Span[] = [[4.52, 5.53], [3.48, 4.49], [-4.5, -3.5], [-5.53, -4.53]];
const LOUVRES_RIGHT: readonly Span[] = [[4.5, 5.5], [3.47, 4.47], [2.44, 3.44], [-2.08, -1.1], [-3.1, -2.11], [-4.48, -3.5], [-5.5, -4.51], [-7.0, -6.05]];
const LOUVRE_Y: Span = [3.64, 4.0];
/** The pantograph: its hinge toward the inner end, the knee toward the cab. */
const PANTO_X = -4.19, PANTO_BASE = 4.36;

/** A bent handrail standing off side s at x: its ends turned into the wall toward `e`. */
function grab(m: MeshBuilder, mat: string, s: number, x: number, y0: number, y1: number, e = 0): void {
  const z = (y: number, d: number) => s * (hw(y) + d);
  m.rod(mat, [x, y0, z(y0, 0.045)], [x, y1, z(y1, 0.045)], 0.018, 6);
  for (const y of [y0 + 0.012, y1 - 0.012]) m.rod(mat, [x, y, z(y, 0.045)], [x + e, y, z(y, -0.01)], 0.017, 5);
}

function lettering(m: MeshBuilder, sd: number): void {
  const at = onSide(sd), n: Vec3 = [0, 0, sd], flip = sd < 0;
  // on both sides the group reads left to right: from the cab on the left side, toward it on the right
  const g = flip ? -1 : 1, u0 = flip ? 0.74 : -4.47;
  const put = (mat: string, pts: readonly Pt[], d: number) => m.facets(mat, pts.map(([u, v]) => at(u, v, d)), n);
  put("cnRed", [...painted(0, u0, 2.01, 1.1, 0.82, flip), ...painted(1, u0 + g * 1.42, 2.01, 1.13, 0.82, flip)], 0.008);
  put("cnRedDull", number(u0 + g * 2.92, 2.01, 0.25, 0.4, 0.33, flip), 0.008);
  m.scope("cab", () => {
    const a = flip ? 7.74 : 6.88;
    put("cnRedDull", number(a, 2.52, 0.1, 0.12, 0.1, flip), 0.005);
    put("cnRed", DEPOT.flatMap((q, i) => glyphTris(q, a + g * (0.08 + i * 0.18), 2.27, 0.15, 0.14, 0.014, flip)), 0.005);
  });
  m.scope("band", () => {
    const b = flip ? 5.76 : 5.22;
    put("cnWhite", strokeText("9600", b, 1.19, 0.12, 0.07, 0.022, flip), 0.005);
    put("cnWhite", strokeText("KW", b + g * 0.39, 1.19, 0.12, 0.08, 0.022, flip), 0.005);
    surfaceDecal(m, "cnWhite", at, n, [2.95, -2.95, 4.75, -5.3].map((x) => rect(x - 0.02, 1.1, x + 0.02, 1.18)), 0.004);
  });
}

function sideItems(m: MeshBuilder, sd: number): void {
  const at = onSide(sd);
  const n: Vec3 = [0, 0, sd];
  m.scope("panel", () => surfaceDecal(m, "cnSilver", at, n, [PANEL], 0.003));
  m.scope("lettering", () => lettering(m, sd));
  m.scope("cab window", () => pane(m, at, n, CAB_WINDOW, WINDOW_Y, 0.1, 0.05));
  m.scope("cab door", () => {
    const [d0, d1] = CAB_DOOR, [y0, y1] = DOOR_Y, t = 0.014;
    surfaceDecal(m, "cnSeam", at, n, [rect(d0, y0, d1, y0 + t), rect(d0, y1 - t, d1, y1), rect(d0, y0 + t, d0 + t, y1 - t), rect(d1 - t, y0 + t, d1, y1 - t)], 0.003);
    for (const y of [2.05, 2.72]) surfacePanel(m, "handrail", at, n, rect(d1 - 0.2, y, d1 - 0.04, y + 0.035), 0, 0.03);
    m.scope("handrails", () => {
      grab(m, "handrail", sd, d1 + 0.03, 1.27, 3.07, 0.12);
      grab(m, "handrail", sd, d0 - 0.14, 1.27, 3.07, 0.12);
    });
    // the foot hole in the band under the door
    surfacePanel(m, "gearDark", at, n, roundRect(6.12, 6.58, 1.19, 1.38, 0.08), -0.01, 0.005);
    surfacePanel(m, "gearTread", at, n, rect(6.18, 1.2, 6.52, 1.225), 0, 0.02);
  });
  m.scope("lifting holes", () => { for (const x of [7.0, 4.98, -5.1, -7.05]) surfacePanel(m, "gearDark", at, n, ngon(10, 0.075, 0, x, 1.33), -0.01, 0.005); });
  m.scope("inner handrail", () => grab(m, "gear", sd, -6.62, 1.27, 2.2, 0.03));
  // the louvres: dark panes framed in black on the shoulder, fine bars across them
  m.scope("louvres", () => {
    for (const [i, [x0, x1]] of (sd < 0 ? LOUVRES_LEFT : LOUVRES_RIGHT).entries())
      m.scope(`louvre ${i + 1}`, () => {
        const [y0, y1] = LOUVRE_Y;
        surfacePanel(m, "roofEdge", at, n, rect(x0, y0, x1, y1), -0.01, 0.006);
        surfaceDecal(m, "grid", at, n, [rect(x0 + 0.035, y0 + 0.035, x1 - 0.035, y1 - 0.03)], 0.01);
        surfaceDecal(m, "gridBar", at, n, [0, 1, 2, 3, 4].map((k) => rect(x0 + 0.05, y0 + 0.07 + k * 0.057, x1 - 0.05, y0 + 0.085 + k * 0.057)), 0.014);
      });
  });
}

/** The CR emblem on the face: a ring open at the foot with the rail's section standing in it, white. */
function emblem(m: MeshBuilder, cy: number): void {
  const R = 0.142, r = 0.108, k = 14;
  const tris: Array<[number, number]> = [];
  for (let i = 0; i < k; i++) {
    const [a0, a1] = [i, i + 1].map((j) => (-52 + (284 * j) / k) * (Math.PI / 180)) as [number, number];
    const q: Array<[number, number]> = [[R * Math.cos(a0), cy + R * Math.sin(a0)], [R * Math.cos(a1), cy + R * Math.sin(a1)], [r * Math.cos(a1), cy + r * Math.sin(a1)], [r * Math.cos(a0), cy + r * Math.sin(a0)]];
    for (const j of [0, 1, 2, 0, 2, 3]) tris.push(q[j]!);
  }
  m.facets("cnWhite", tris.map(([u, v]) => onFace(u, v, 0.006)), FACE_N);
  surfaceDecal(m, "cnWhite", onFace, FACE_N, [
    [[-0.052, cy - 0.005], [0.052, cy - 0.005], [0.052, cy + 0.04], [0.03, cy + 0.062], [-0.03, cy + 0.062], [-0.052, cy + 0.04]],
    rect(-0.018, cy - 0.12, 0.018, cy - 0.005),
    [[-0.095, cy - 0.145], [0.095, cy - 0.145], [0.03, cy - 0.12], [-0.03, cy - 0.12]],
  ], 0.006);
}

function cabFace(m: MeshBuilder): void {
  const n = FACE_N;
  m.scope("windscreens", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "windscreen right" : "windscreen left", () => pane(m, onFace, n, side(s, 0.078, 1.075), [2.66, 3.52], 0.02, 0.055));
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const p = (z: number, y: number, d: number): Vec3 => onFace(s * z, y, d);
      // the pivot under the pane, the arm to the pane's inner edge with its long blade, the tail reaching outward
      m.rod("rubber", p(0.57, 2.46, 0), p(0.57, 2.46, 0.06), 0.035, 8);
      m.rod("rubber", p(0.57, 2.46, 0.055), p(0.3, 2.77, 0.05), 0.02, 5);
      m.rod("rubber", p(0.5, 2.56, 0.045), p(0.09, 3.05, 0.04), 0.013, 5);
      m.rod("rubber", p(0.57, 2.46, 0.055), p(0.72, 2.47, 0.05), 0.013, 5);
      m.rod("rubber", p(0.72, 2.47, 0.05), p(0.83, 2.39, 0.04), 0.011, 5);
    }
  });
  m.scope("handrails", () => {
    for (const [a, b] of [[-1.05, -0.76], [-0.37, 0.37], [0.76, 1.05]] as const) {
      m.rod("rubber", onFace(a, 2.53, 0.045), onFace(b, 2.53, 0.045), 0.016, 6);
      for (const z of [a + 0.01, b - 0.01]) m.rod("rubber", onFace(z, 2.53, 0.045), onFace(z, 2.53, -0.01), 0.015, 5);
    }
  });
  m.scope("top headlight", () => {
    const y: Span = [3.62, 3.88];
    surfacePanel(m, "rubber", onFace, n, rect(-0.27, y[0], 0.27, y[1]), -0.01, 0.018, [], KINKS);
    surfacePanel(m, "lampHead", onFace, n, rect(-0.23, y[0] + 0.03, 0.23, y[1] - 0.04), -0.005, 0.026, [], KINKS);
    for (const s of [-1, 1]) surfaceDecal(m, "lampRim", onFace, n, [ngon(10, 0.075, 0, s * 0.115, 3.745)], 0.03);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "lamps right" : "lamps left", () => {
        const y: Span = [1.66, 1.93];
        surfacePanel(m, "rubber", onFace, n, roundRect(...side(s, 0.545, 1.066), y[0] - 0.006, y[1] + 0.006, 0.03), -0.01, 0.004, [], KINKS);
        surfacePanel(m, "lampRim", onFace, n, roundRect(...side(s, 0.555, 1.056), y[0] + 0.004, y[1] - 0.004, 0.025), -0.01, 0.012, [], KINKS);
        // the tail lamp inboard, the head lamp outboard, two square glasses
        surfacePanel(m, "lampRed", onFace, n, lampRect(s, 0.585, 0.803, y[0] + 0.035, y[1] - 0.035), -0.005, 0.02);
        surfacePanel(m, "lampHead", onFace, n, lampRect(s, 0.807, 1.028, y[0] + 0.035, y[1] - 0.035), -0.005, 0.02);
        surfaceDecal(m, "lensRed", onFace, n, [ngon(12, 0.08, 0, s * 0.694, 1.795)], 0.024);
        surfaceDecal(m, "lensPale", onFace, n, [ngon(12, 0.08, 0, s * 0.918, 1.795)], 0.024);
      });
  });
  // the horn-shaped camera on the right half, over the lamps
  m.scope("camera", () => {
    const x = tip(2.17);
    block(m, "rubber", x - 0.02, x + 0.1, 2.15, 2.25, 0.56, 0.65);
    m.rod("rubber", [x + 0.08, 2.17, 0.605], [x + 0.14, 2.1, 0.58], 0.035, 6);
  });
  m.scope("emblem", () => emblem(m, 2.325));
  m.scope("lettering", () => {
    // seen from ahead the face reads from +z to -z
    m.facets("cnRed", [...painted(0, 0.29, 1.905, 0.24, 0.155, true), ...painted(1, -0.04, 1.905, 0.24, 0.155, true)].map(([u, v]) => onFace(u, v, 0.006)), n);
    m.facets("cnRedDull", number(0.335, 1.745, 0.095, 0.095, 0.092, true).map(([u, v]) => onFace(u, v, 0.006)), n);
  });
  m.scope("step bar", () => {
    const x = tip(1.62);
    block(m, "gearTread", x - 0.05, x + 0.13, 1.61, 1.645, -0.44, 0.44);
    for (const z of [-0.43, -0.15, 0.15, 0.43]) block(m, "gearTread", x - 0.05, x + 0.1, HXD1_FACE_Y0 + 0.005, 1.612, z - 0.012, z + 0.012);
    surfacePanel(m, "gear", onFace, n, rect(-0.42, HXD1_FACE_Y0 + 0.01, 0.42, 1.605), -0.01, 0.004);
  });
  m.scope("corner handrails", () => {
    for (const s of [-1, 1]) {
      const p = (y: number, d: number): Vec3 => onFacet(s, 0.55, y, d);
      m.rod("railBlue", p(1.63, 0.045), p(WAIST, 0.045), 0.017, 6);
      m.rod("railBlue", p(WAIST, 0.045), p(2.66, 0.045), 0.017, 6);
      for (const y of [1.64, 2.65]) m.rod("railBlue", p(y, 0.045), p(y, -0.01), 0.016, 5);
    }
  });
}
/** A rectangle on side s of the face between |z| = a and b. */
function lampRect(s: number, a: number, b: number, y0: number, y1: number): Ring { const [u0, u1] = side(s, a, b); return rect(u0, y0, u1, y1); }

/** The roof guard rail over the driver's right, the horns, aerials and the hatch behind the cab. */
function cabRoof(m: MeshBuilder): void {
  m.scope("guard rail", () => {
    const z = 0.75, y = ROOF, r = 0.018;
    m.rod("black", [7.48, y + 0.6, z], [5.72, y + 0.6, z], r, 5);
    m.rod("black", [7.48, y + 0.1, z], [6.9, y + 0.1, z], r, 5);
    for (const x of [7.48, 5.72]) m.rod("black", [x, y + 0.09, z], [x, y + 0.6, z], r, 5);
    for (const x of [7.05, 6.12]) {
      m.rod("black", [x, y - 0.01, z], [x, y + 0.6, z], r, 5);
      // the little steps standing against the rail
      for (const d of [-0.1, 0.12]) m.rod("black", [x + d, y - 0.01, z - 0.12], [x + d, y + 0.36, z - 0.12], 0.014, 5);
      for (const h of [0.16, 0.35]) m.rod("black", [x - 0.1, y + h, z - 0.12], [x + 0.12, y + h, z - 0.12], 0.014, 5);
    }
  });
  m.scope("horns", () => {
    for (const z of [-0.1, 0.31]) {
      block(m, "gear", 6.62, 6.72, ROOF - 0.01, ROOF + 0.1, z - 0.05, z + 0.05);
      const a = ngon(8, 0.03, 0, z, ROOF + 0.14), b = ngon(8, 0.085, 0, z, ROOF + 0.14);
      m.sweep("brass", "x", a, 6.5, b, 6.95);
    }
  });
  m.scope("aerials", () => {
    for (const x of [6.0, 0.55, -1.34]) {
      m.prism("roofEdge", ngon(6, 0.045, 0, x, x > 5 ? -0.5 : 0), ROOF - 0.01, ROOF + (x < 0 ? 0.45 : 0.32));
      block(m, "roofEdge", x - 0.28, x + 0.28, ROOF + 0.24, ROOF + 0.265, (x > 5 ? -0.5 : 0) - 0.02, (x > 5 ? -0.5 : 0) + 0.02);
    }
  });
  m.scope("hatches", () => {
    for (const [a, b] of [[4.9, 2.9], [2.7, 0.9]] as const) block(m, "roof", b, a, ROOF - 0.01, ROOF + 0.035, -0.95, 0.95);
    for (const x of [4.6, 3.9, 3.2, 2.4, 1.8, 1.2]) for (const s of [-1, 1]) block(m, "roofEdge", x - 0.04, x + 0.04, ROOF + 0.03, ROOF + 0.07, ...side(s, 0.86, 0.94));
  });
}

/** The louvred box on the front section's left roof edge beside its folded pantograph: raked ends, the grille toward the inner end. */
function roofBox(m: MeshBuilder): void {
  const y0 = ROOF - 0.01, y1 = 4.6, lean = 0.14;
  const ring = (d: number): Ring => [[-1.7 - d, -1.17 + d * 0.3], [-3.4 + d, -1.17 + d * 0.3], [-3.4 + d, -0.3 - d * 0.3], [-1.7 - d, -0.3 - d * 0.3]];
  m.loft("roofBox", ring(0), y0, ring(lean), y1);
  m.loft("roofBox", ring(lean - 0.06), y1 - 0.01, ring(lean - 0.06), y1 + 0.025);
  m.cap("roofBox", ring(lean - 0.06), y1 - 0.01, false);
  // the grille's frame and bars on the outer face
  const at: Place = (x, y, d) => [x, y, -1.17 + ((y - y0) / (y1 - y0)) * lean * 0.3 - d];
  const n: Vec3 = [0, 0, -1];
  surfacePanel(m, "boxEnd", at, n, [[-3.33, 4.09], [-1.78, 4.09], [-1.88, 4.57], [-3.22, 4.57]], -0.01, 0.015);
  surfaceDecal(m, "roofEdge", at, n, [[[-3.28, 4.12], [-1.83, 4.12], [-1.92, 4.54], [-3.18, 4.54]]], 0.018);
  surfaceDecal(m, "roofBox", at, n, [0, 1, 2, 3, 4, 5].map((k) => rect(-3.16, 4.155 + k * 0.063, -1.94, 4.18 + k * 0.063)), 0.022);
}

/** The high voltage line from the pantograph to the inner end: posts, arrester, breaker and transformer lead. */
function highVoltage(m: MeshBuilder, first: boolean): void {
  const post = (x: number, z: number, h: number, mat: string): void => {
    m.prism(mat, ngon(8, 0.05, 0, x, z), ROOF - 0.01, ROOF + h);
    const k = Math.max(2, Math.round(h / 0.1));
    // the sheds, seen from below as well
    for (let i = 0; i < k; i++) {
      const y = ROOF + 0.04 + (i * (h - 0.06)) / k, r = ngon(8, 0.095, Math.PI / 8, x, z);
      m.prism(mat, r, y, y + 0.025);
      m.cap(mat, r, y, false);
    }
  };
  post(-5.35, 0, 0.36, "insulator");
  post(-5.35, -0.45, 0.36, "insulator");
  const y = ROOF + 0.4;
  if (first) {
    // the slanting arrester and the voltage transformer
    m.rod("panRed", [-5.75, ROOF, -0.4], [-5.95, ROOF + 0.5, -0.4], 0.07, 8);
    post(-6.2, -0.4, 0.5, "panRed");
    block(m, "roofEdge", -6.35, -5.6, ROOF - 0.01, ROOF + 0.06, -0.55, -0.25);
    // the main breaker lying between two posts
    for (const x of [-7.0, -7.75]) { post(x, -0.1, 0.3, "panRed"); post(x, -0.55, 0.45, "roofEdge"); }
    const b = ngon(10, 0.13, 0, -0.1, ROOF + 0.4);
    m.sweep("gear", "x", b, -7.85, b, -6.9);
    block(m, "roofEdge", -7.9, -6.85, ROOF - 0.01, ROOF + 0.06, -0.35, 0.15);
    m.rod("copper", [-5.35, y, -0.45], [-6.2, ROOF + 0.52, -0.4], 0.022, 6);
    m.rod("copper", [-6.2, ROOF + 0.52, -0.4], [-6.95, y, -0.1], 0.022, 6);
    m.rod("copper", [-7.8, y, -0.1], [-8.3, y, 0], 0.022, 6);
  } else {
    post(-6.6, 0, 0.36, "panRed");
    m.rod("copper", [-5.35, y, 0], [-6.6, y, 0], 0.022, 6);
    m.rod("copper", [-6.6, y, 0], [-8.3, y, 0], 0.022, 6);
  }
  post(-8.3, 0, 0.42, "insulator");
}

function roof(m: MeshBuilder, first: boolean): void {
  cabRoof(m);
  // the rear section's pantograph is raised, as on every photograph with the front section's roof box
  m.scope("pantograph", () => {
    singleArm(m, { xc: PANTO_X, roofY: ROOF, baseY: PANTO_BASE, h: -1, raised: !first, armMat: "panArm" });
    // the red base beams and the lifting drive's drum
    for (const z of [-0.45, 0.45]) block(m, "panRed", PANTO_X - 0.95, PANTO_X + 0.75, PANTO_BASE - 0.05, PANTO_BASE - 0.004, z - 0.05, z + 0.05);
    const drum = ngon(12, 0.17, 0, PANTO_X - 0.98, PANTO_BASE + 0.17);
    m.sweep("roofBox", "z", drum, -0.2, drum, 0.2);
    block(m, "panRed", PANTO_X - 1.12, PANTO_X - 0.5, PANTO_BASE - 0.045, PANTO_BASE + 0.02, -0.16, 0.16);
  });
  m.scope("high voltage line", () => highVoltage(m, first));
  if (first) m.scope("roof box", () => roofBox(m));
}

/** One section in its own frame: cab at +x, centred on its couplers. `first`: the front one (roof box, folded pantograph). */
function drawSection(m: MeshBuilder, first: boolean): void {
  m.scope("body", () => m.scope("shell", () => shell(m)));
  m.scope("sides", () => { for (const sd of [-1, 1]) m.scope(sd > 0 ? "right side" : "left side", () => sideItems(m, sd)); });
  m.scope("cab", () => { cabFace(m); hxd1Front(m); });
  m.scope("underframe", () => hxd1Underframe(m));
  m.scope("roof equipment", () => roof(m, first));
}

/** The gangway's cover between the sections (z, y): the body's own section, a pale grey. */
const BELLOWS: Array<[number, number]> = [[-1.42, 1.12], [1.42, 1.12], [1.42, 3.54], [1.15, 4.0], [-1.15, 4.0], [-1.42, 3.54]];
const MAX_BEND_DEG = 8;

/** The HXD1: the front section on x > 0, the rear one turned on x < 0, hinged at the coupler plane x = 0. */
export function crHxd1(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const h = HXD1_HALF, xi = HXD1_INNER_X;
  articulate({ m }, [
    { x0: h - xi, x1: 2 * h, draw: () => m.scope("section 1", () => m.moved(([x, y, z]) => [x + h, y, z], () => drawSection(m, true))) },
    { x0: -2 * h, x1: -(h - xi), draw: () => m.scope("section 2", () => m.turned(0, () => m.moved(([x, y, z]) => [x + h, y, z], () => drawSection(m, false)))) },
  ], HXD1_COUPLER_Y, { profile: BELLOWS, folds: 2, depth: 0.03 }, MAX_BEND_DEG, [0]);
  return m;
}

// --- the distant model ---------------------------------------------------------------------------

const lodBands = (bands: readonly Band[]): LodBand[] => bands.map(([a, b, mat]) => [a, b, mat] as const);

function sectionLod(): UnitBody {
  const rows = [Y0, WAIST, 3.52, ROOF];
  return {
    y0: Y0, hw: HW, side: lodBands(SIDE), roof: "roof",
    front: {
      tip: rows.map((y) => [y, tip(y)] as const), setback: rows.map((y) => [y, lerpTable(FACET, y)] as const),
      paint: [[Y0, BAND, "gear"], [BAND, SILVER_TOP, "cnSilver"], [SILVER_TOP, ROOF, "cnFace"]],
      windows: [{ u: [-1.075, 1.075], y: [2.66, 3.52], mat: LOD_GLASS }],
    },
    rear: { tip: [[Y0, -HXD1_INNER_X]] },
    // the silver trapezoid as a band between its ends' mid points
    cabs: [{ x0: -6.69, x1: 2.84, side: [[Y0, BAND, "cnGrey"], [BAND, SHOULDER, "cnSilver"], [SHOULDER, ROOF, "cnBlue"]] }],
  };
}

/** The section's parts besides its body, placed by `X` (local x to model x). */
function sectionParts(section: number, X: (x: number) => number): LodPart[] {
  const sec = { section };
  return [
    ...HXD1_BOGIES.map((xc): LodPart => ({ ...sec, draw: (m) => m.scope("running gear", () => lodBogie(m, X(xc), HXD1_HALF_BASE + HXD1_WHEEL_R + 0.5, 0.95)) })),
    underPart(X(8.45), X(7.4), 0.15, Y0, 1.35, 60, section, "gear"),
    underPart(X(-1.75), X(1.75), 0.42, Y0, 1.38, 50, section, "transformer"),
    ...(section === 0 ? [roofPart("roofBox", X(-3.4), X(-1.7), 1.1, 1.0, ROOF - 0.01, 4.6, section)] : []),
  ];
}

export function crHxd1Lod(): MeshBuilder {
  const h = HXD1_HALF, xi = HXD1_INNER_X;
  const body = shiftBody(sectionLod(), h);
  const sections: LodSections = {
    pivots: [[0, 0, 0], [0, HXD1_COUPLER_Y, 0]],
    joints: [{ sections: [0, 1], front: h - xi, rear: -(h - xi), profile: BELLOWS }],
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({
    palette: PALETTE,
    bodies: [{ ...body, section: 0 }, { ...turnBody(body, 0), section: 1 }],
    parts: [...sectionParts(0, (x) => x + h), ...sectionParts(1, (x) => -(x + h))],
    sections,
  }, 200);
}
