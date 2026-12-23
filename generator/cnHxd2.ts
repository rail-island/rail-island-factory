// China Railway's HXD2, the 10,000 kW eight-axle heavy-haul electric that CNR Datong
// built with Alstom from 2006 on the Prima platform (the SNCF BB 27000 its pattern),
// 180 units for the Daqin coal line: two identical single-cab Bo'Bo' sections coupled
// back to back by their inner ends, with a gangway between them. This is HXD2 0021 of
// that first batch as it ran in 2018: the original blue and silver, the roof's slopes
// gone slate grey. The later batches (1001-, 2001-, flat sides) are not drawn.
//
// Measured through cameras fitted together to seven photographs (assets/cr-hxd2/
// SOURCES.md; about 1 px; the fixed points are the published 38.05 m over the couplers,
// the 2.6 m wheelbase and the 2.85 m width). Lengths are given as `d`, metres behind the
// section's coupler face; `at(d)` is the section's local x.
//
// Each section is drawn in its own frame - the cab at +x, the flat inner end at -x - and
// placed twice, the rear one turned, as the two sections of one articulated vehicle hinged
// at the coupler plane between them. The Prima cab: the silver lamp panel bowed across and
// rounded over at its top into a small deck, over it the dark face raked back in one plane
// with the one-piece windscreen, up into the brow with the two lamps sunk in it; rounded
// blue corners; the shoulders leaning in at one slope from the eave to the hood's top. The
// cab is short: its door stands 2.67 m behind the coupler. The recess under the face and the
// running gear are in cnHxd2Gear.ts, the roof's equipment in cnHxd2Roof.ts.
// See docs/models/china-locos.md "The HXD2's body".

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { articulate } from "./tramKit.ts";
import { DEPOT, glyphTris, painted } from "./cnHxd1.ts";
import { KIT_PALETTE, c, kinks, lerpTable, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { HXD2_APRON, HXD2_BOGIES, HXD2_COUPLER_Y, HXD2_FACE_Y0, HXD2_GEAR_PALETTE, HXD2_HALF, HXD2_HALF_BASE, HXD2_INNER, HXD2_W, HXD2_WHEEL_R, HXD2_Y0, at, bx, hxd2Front, hxd2Underframe, rd } from "./cnHxd2Gear.ts";
import { HXD2_OUTLETS, HXD2_ROOF, hxd2Roof } from "./cnHxd2Roof.ts";
import { LOD_GLASS, lodBogie, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { fitUnit, roofPart, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];
type Pt = readonly [number, number];

/** The running number the model carries (HXD2 0021, photographed in 2018); each section adds its letter. */
export const HXD2_NUMBER = "HXD20021";
export { HXD2_HALF };

// heights (m over the rail)
const Y0 = HXD2_Y0; // the body's bottom
const BAND = 1.6; // the grey band's top along the sides
const LIP = 1.575; // the lamp panel's foot over its dark lip
const FOLD = 2.64; // the silver's top, the dark face's foot
const EAVE = 3.5; // the side wall's top
const SEAM = 3.61; // the roof panels' lower edge on the slope
const ROOF = HXD2_ROOF;
const CROWN = 4.36; // the cab hood's top
/** The cab module's rear edge on the roof: the hood's rear wall and the joint down the slope (d). */
const HOOD_REAR = 3.44;

/** The face's centre line [y, d]: the bowed lamp panel, its top rounded over into the deck, the raked face and brow. */
const TIP: Table = [[Y0, 0.54], [HXD2_FACE_Y0, 0.52], [LIP, 0.49], [2.22, 0.47], [2.38, 0.49], [2.5, 0.545], [2.59, 0.63], [FOLD, 0.73], [2.655, 0.875], [3.738, 1.468], [ROOF, 1.555], [4.27, 1.8], [CROWN, 1.86]];
/** The half width: upright to the eave, one slope up to the hood's top, the hood's rounded edge. */
const HW: Table = [[Y0, HXD2_W], [EAVE, HXD2_W], [SEAM, 1.38], [ROOF, 1.12], [4.27, 0.78], [CROWN, 0.5]];
/** The face's half width between the corners. */
const FACE: Table = [[Y0, 1.16], [FOLD, 1.16], [EAVE, 1.13], [ROOF, 1.09], [4.27, 0.76], [CROWN, 0.48]];
/** How far the lamp panel's edge lies behind its middle: bowed across below the deck, flat above it. */
const BOW: Table = [[Y0, 0.15], [2.5, 0.15], [FOLD, 0.14], [2.655, 0]];
/** Where the rounded corner reaches the side wall [y, d]. */
const CORNER: Table = [[Y0, 1.0], [2.5, 1.0], [FOLD, 1.12], [2.655, 1.17], [EAVE, 1.64], [ROOF, 1.585], [4.27, 1.82], [CROWN, 1.875]];

const tipD = (y: number): number => lerpTable(TIP, y);
const tip = (y: number): number => at(tipD(y));
const hw = (y: number): number => lerpTable(HW, y);
/** The cab end's plan at height y: [z, setback]: the bowed face to CORNER_FROM, then the rounded corner. */
function frontPlan(y: number): Pt[] {
  const w = hw(y), f = lerpTable(FACE, y), b = lerpTable(BOW, y), e = lerpTable(CORNER, y) - tipD(y);
  const out: Pt[] = [[0, 0], [f * 0.5, b * 0.25], [f, b]];
  for (const a of [30, 60, 90]) { const r = (a * Math.PI) / 180; out.push([f + (w - f) * Math.sin(r), b + (e - b) * (1 - Math.cos(r))]); }
  return out;
}
const CORNER_FROM = 2;
/** A flat end's plan: its corners chamfered. */
const rearPlan = (y: number): Pt[] => { const w = hw(y); return [[0, 0], [w - 0.08, 0], [w, 0.08]]; };

/** The heights where the profiles kink: rows of the shell and of every panel on it. */
const KINKS = kinks(TIP, HW, FACE, BOW, CORNER);

// --- paint -------------------------------------------------------------------------------------

type Band = readonly [number, number, string];
const SIDE: readonly Band[] = [[Y0, BAND, "cnGrey"], [BAND, SEAM, "cnBlue"], [SEAM, ROOF, "shoulder"], [ROOF, CROWN, "hood"]];
const CORNERS: readonly Band[] = [[Y0, HXD2_FACE_Y0, "cnGrey"], [HXD2_FACE_Y0, ROOF, "cnBlue"], [ROOF, CROWN, "hood"]];
const FACE_BANDS: readonly Band[] = [[Y0, LIP, "lip"], [LIP, FOLD, "cnSilver"], [FOLD, CROWN, "cnFace"]];
const bandAt = (bands: readonly Band[], y: number): string => (bands.find(([a, b]) => y >= a && y <= b) ?? bands[bands.length - 1]!)[2];

/** The silver trapezoid's edges on each side [d at BAND, d at SEAM]: the cab end's and the inner end's, both leaning in. */
const EDGE_CAB: Span = [5.66, 6.76];
const EDGE_INNER: Span = [17.02, 15.93];
const edgeAt = (e: Span, y: number): number => at(e[0] + ((e[1] - e[0]) * (y - BAND)) / (SEAM - BAND));
/** The trapezoid between heights a and b (one plane of the side). */
const panel = (a: number, b: number): Ring => [[edgeAt(EDGE_CAB, a), a], [edgeAt(EDGE_CAB, b), b], [edgeAt(EDGE_INNER, b), b], [edgeAt(EDGE_INNER, a), a]];
const PANELS: readonly Ring[] = [panel(BAND, EAVE), panel(EAVE, SEAM)];

const PALETTE = {
  ...KIT_PALETTE,
  ...HXD2_GEAR_PALETTE,
  cnBlue: c("#2f58a3", 0.5),
  cnSilver: c("#c3c9ce", 0.42),
  // the ribs catch the light, a shade brighter than the wall between them
  ribBlue: c("#3d68b3", 0.45),
  ribSilver: c("#d8dcdf", 0.4),
  lineBlue: c("#1d3768", 0.6),
  lineSilver: c("#7d8488", 0.6),
  cnGrey: c("#565b61", 0.65),
  cnFace: c("#4b4f51", 0.55),
  lip: c("#6d747b", 0.55),
  shoulder: c("#5a687e", 0.6),
  cnRed: c("#dc2f3a", 0.5),
  cnRedDull: c("#c23a4a", 0.5),
  cnWhite: c("#eef0f0", 0.5),
  seam: c("#3c4146", 0.65),
  hood: c("#5b5f61", 0.6),
  roof: { color: "#62686c", roughness: 0.8 },
  outlet: c("#3f4242", 0.75),
  wedgeFace: c("#716f69", 0.7),
  grille: c("#222426", 0.8),
  grilleSlat: c("#3f4345", 0.7),
  grilleBar: c("#7e8384", 0.6),
  boxBeige: c("#8f8c80", 0.7),
  insulator: c("#432825", 0.55),
  hvMetal: c("#8b9092", 0.55),
  hvLine: c("#5a4a40", 0.6),
  panArm: c("#474b4f", 0.55),
  meshBlue: c("#31476e", 0.55),
  meshHole: c("#161d28", 0.8),
  lampRim: c("#9ea3a6", 0.4),
  lampPale: c("#7b878c", 0.3),
  lampBowl: c("#f4f5ee", 0.3),
  handrail: c("#cfd3d5", 0.35),
  brass: { color: "#b8952f", metallic: 0.5, roughness: 0.4 },
  bellows: { color: "#4d5358", roughness: 0.9 },
  roomPane: { color: "#27364f", roughness: 0.6 },
  roomBlind: c("#55564f", 0.7),
  frosted: c("#a9aca3", 0.5),
};

// --- the shell ---------------------------------------------------------------------------------

type Region = "front" | "corner" | "side" | "rear";
interface RingPt { x: number; z: number; region: Region; sign: number }

/** The ring at height y with its flat end at `xr`, clockwise seen from above: front centre to -z, the -z side, the end, the +z side. */
function ringAt(y: number, xr: number): RingPt[] {
  const t = tip(y), fp = frontPlan(y), rp = rearPlan(y);
  const out: RingPt[] = [];
  const nf = fp.length - 1, nr = rp.length - 1;
  for (let i = 0; i <= nf; i++) out.push({ x: t - fp[i]![1], z: -fp[i]![0], region: i === nf ? "side" : i >= CORNER_FROM ? "corner" : "front", sign: -1 });
  for (let i = nr; i >= 1; i--) out.push({ x: xr + rp[i]![1], z: -rp[i]![0], region: "rear", sign: -1 });
  for (let i = 0; i <= nr; i++) out.push({ x: xr + rp[i]![1], z: rp[i]![0], region: i === nr ? "side" : "rear", sign: 1 });
  for (let i = nf; i >= 1; i--) out.push({ x: t - fp[i]![1], z: fp[i]![0], region: i - 1 >= CORNER_FROM ? "corner" : "front", sign: 1 });
  return out;
}
/** The machine room's ring (its end the inner end) and the hood's (its end the hood's rear wall). */
const bodyRing = (y: number): RingPt[] => ringAt(y, at(HXD2_INNER));
const hoodRing = (y: number): RingPt[] => ringAt(y, at(HOOD_REAR));

function orient(m: MeshBuilder, mat: string, t: [Vec3, Vec3, Vec3], n: Vec3): void {
  const [a, b, cc] = t;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
  const nn = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  if (nn[0]! * n[0] + nn[1]! * n[1] + nn[2]! * n[2] >= 0) m.tri(mat, a, b, cc);
  else m.tri(mat, a, cc, b);
}

/** Lofts rings between the heights `lo` and `hi` into `groups` (by where on the body); the face stays open under its lower edge. */
function loft(groups: Map<string, Array<{ mat: string; t: [Vec3, Vec3, Vec3]; n: Vec3 }>>, ring: (y: number) => RingPt[], lo: number, hi: number, rearMat: string): void {
  const hs = new Set<number>([lo, hi, ...KINKS.filter((y) => y > lo && y < hi)]);
  for (const bands of [SIDE, CORNERS, FACE_BANDS]) for (const [a, b] of bands) for (const h of [a, b]) if (h > lo && h < hi) hs.add(h);
  const heights = [...hs].sort((a, b) => a - b);
  for (let i = 1; i < heights.length; i++) {
    const [ya, yb] = [heights[i - 1]!, heights[i]!];
    const [rl, rh] = [ring(ya), ring(yb)];
    const ym = (ya + yb) / 2;
    for (let j = 0; j < rl.length; j++) {
      const k = (j + 1) % rl.length;
      const { region, sign } = rl[j]!;
      if (region === "front" && yb <= HXD2_FACE_Y0 + 1e-6) continue;
      const a: Vec3 = [rl[j]!.x, ya, rl[j]!.z], b: Vec3 = [rl[k]!.x, ya, rl[k]!.z];
      const cc: Vec3 = [rh[k]!.x, yb, rh[k]!.z], d: Vec3 = [rh[j]!.x, yb, rh[j]!.z];
      const mat = region === "rear" ? rearMat : bandAt(region === "front" ? FACE_BANDS : region === "corner" ? CORNERS : SIDE, ym);
      const where = region === "front" ? "cab face" : region === "rear" ? (rearMat === "hood" ? "hood rear" : "inner end") : region === "corner" ? `cab corner ${sign > 0 ? "right" : "left"}` : `side ${sign > 0 ? "right" : "left"}`;
      const n: Vec3 = [-(b[2] - a[2]), 0, b[0] - a[0]];
      if (!groups.has(where)) groups.set(where, []);
      groups.get(where)!.push({ mat, t: [a, b, cc], n }, { mat, t: [a, cc, d], n });
    }
  }
}

/** The section's shell: the machine room to its roof, the cab hood standing on it, each capped; the recess under the face. */
function shell(m: MeshBuilder): void {
  const groups = new Map<string, Array<{ mat: string; t: [Vec3, Vec3, Vec3]; n: Vec3 }>>();
  loft(groups, bodyRing, Y0, ROOF, "endWall");
  loft(groups, hoodRing, ROOF, CROWN, "hood");
  for (const where of [...groups.keys()].sort()) m.scope(where, () => { for (const g of groups.get(where)!) orient(m, g.mat === "endWall" ? "bellows" : g.mat, g.t, g.n); });
  m.scope("roof", () => m.cap("roof", bodyRing(ROOF).map((p) => [p.x, p.z] as [number, number]), ROOF));
  m.scope("hood roof", () => m.cap("hood", hoodRing(CROWN).map((p) => [p.x, p.z] as [number, number]), CROWN));
  const plan = frontPlan(Y0), w = hw(Y0), xa = at(HXD2_APRON + 0.05), t0 = tip(Y0);
  m.scope("floor", () => {
    const xs = t0 - plan[plan.length - 1]![1], f = plan[CORNER_FROM]![0], xi = at(HXD2_INNER);
    m.cap("gearDark", [[xi, w], [xa, w], [xa, -w], [xi, -w]], Y0, false);
    for (const s of [-1, 1]) {
      const fan: Pt[] = [[xa, w], [xs, w], ...plan.slice(CORNER_FROM, -1).map(([z, b]): Pt => [t0 - b, z]).reverse(), [xa, f]];
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < fan.length; i++) for (const q of [fan[0]!, fan[i]!, fan[i + 1]!]) pts.push([q[0], Y0, s * q[1]]);
      m.facets("gearDark", pts, [0, -1, 0]);
    }
  });
  // the recess's ceiling and its two cheeks inside the corners
  m.scope("recess", () => {
    const y1 = HXD2_FACE_Y0, f = lerpTable(FACE, Y0), b = lerpTable(BOW, Y0);
    const ring: Pt[] = [[xa, -f], [tip(y1) - b, -f], [tip(y1) - b * 0.25, -f * 0.5], [tip(y1), 0], [tip(y1) - b * 0.25, f * 0.5], [tip(y1) - b, f], [xa, f]];
    m.cap("gearDark", ring.map(([x, z]) => [x, z] as [number, number]), y1, false);
    const cheek: Ring = [[xa, Y0], [t0 - b, Y0], [tip(y1) - b, y1 + 0.004], [xa, y1 + 0.004]];
    for (const s of [-1, 1]) sweepZ(m, "cnGrey", cheek, side(s, f - 0.04, f - 0.0005));
  });
}

// --- laying things on the skin -------------------------------------------------------------------

/** The point d off side s's wall (+1 right) at x, height y. */
const onSide = (s: number): Place => (x, y, d) => [x, y, s * (hw(y) + d)];
/** The setback of the cab face behind its centre line at height y, |z| from the middle. */
function setbackAt(y: number, z: number): number {
  const plan = frontPlan(y), az = Math.abs(z);
  for (let i = 1; i < plan.length; i++) {
    const [z0, b0] = plan[i - 1]!, [z1, b1] = plan[i]!;
    if (az <= z1 + 1e-9) return z1 === z0 ? b1 : b0 + ((b1 - b0) * (az - z0)) / (z1 - z0);
  }
  return plan[plan.length - 1]![1];
}
/** The point d ahead of the cab face at z (u), height y. */
const onFace: Place = (z, y, d) => [tip(y) - setbackAt(y, z) + d, y, z];
const FACE_N: Vec3 = [1, 0, 0];
/** Columns for an item on the face: the plan's corners at every row it crosses. */
const faceCols = (y: Span): number[] =>
  [...new Set([y[0], y[1], ...KINKS.filter((h) => h > y[0] && h < y[1])].flatMap((h) => frontPlan(h).slice(0, CORNER_FROM + 1).map(([z]) => z)).flatMap((z) => [z, -z]))].sort((a, b) => a - b);
/** The point d off the rounded corner on side s, t (0 at the face's edge, 1 at the side wall) round it. */
function onCorner(s: number, t: number, y: number, d: number): Vec3 {
  const plan = frontPlan(y).slice(CORNER_FROM), n = plan.length - 1;
  const i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i;
  const p = plan[i]!, q = plan[i + 1]!;
  const [dz, db] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dz, db);
  return [tip(y) - (p[1] + db * k) + (d * dz) / l, y, s * (p[0] + dz * k + (d * db) / l)];
}

const outline = (d0: number, d1: number, y0: number, y1: number, t: number): Ring[] => {
  const [a, b] = [at(d1), at(d0)];
  return [rect(a, y0, b, y0 + t), rect(a, y1 - t, b, y1), rect(a, y0 + t, a + t, y1 - t), rect(b - t, y0 + t, b, y1 - t)];
};

/** The class letters small with the D lowered, the five figures and the section's letter, reading from u0 (toward -u when `flip`). */
function number(u0: number, v0: number, lh: number, fh: number, pitch: number, gap: number, letter: string, flip: boolean): Pt[] {
  const g = flip ? -1 : 1, lw = lh * 0.62, x = lw * 1.3, digits = u0 + g * (2 * x + lw * 0.75 + gap);
  return [
    ...strokeText("HX", u0, v0, lh, lw, lw * 0.3, flip),
    ...strokeText("D", u0 + g * 2 * x, v0, lh * 0.55, lw * 0.65, 0, flip),
    ...strokeText(HXD2_NUMBER.slice(3), digits, v0, fh, pitch * 0.62, pitch * 0.38, flip),
    ...(letter === "" ? [] : strokeText(letter, digits + g * 5 * pitch, v0, fh * 0.6, pitch * 0.5, 0, flip)),
  ];
}

// --- one section ---------------------------------------------------------------------------------

/** The cab's side slot window and door (d), close behind the face. */
export const HXD2_CAB_SLOT: Span = [2.08, 2.35];
export const HXD2_CAB_DOOR: Span = [2.67, 3.25];
/** The ribs: 14 of them, 0.133 m apart. */
const RIB_Y0 = 1.7, RIB_PITCH = 0.133, RIBS = 14, RIB_H = 0.074;
/** The ribbed lengths of each side (d); smooth between them round the panes and doors. */
const RIBBED_LEFT: readonly Span[] = [[4.97, 13.65], [15.14, 15.78], [16.0, 18.42]];
const RIBBED_RIGHT: readonly Span[] = [[3.55, 13.42], [16.07, 17.48], [18.12, 18.46]];
/** The left side's box with two small panes, cut out of the ribs. */
const TWIN: Span = [6.64, 8.13], TWIN_Y: Span = [2.66, 3.34];

function ribs(m: MeshBuilder, sd: number): void {
  const pl = onSide(sd), n: Vec3 = [0, 0, sd];
  const lines = new Map<string, Ring[]>([["lineBlue", []], ["lineSilver", []]]);
  for (let i = 0; i < RIBS; i++) {
    const y = RIB_Y0 + i * RIB_PITCH;
    const [xc, xi] = [edgeAt(EDGE_CAB, y), edgeAt(EDGE_INNER, y)];
    const spans: Array<[number, number]> = [];
    for (const [d0, d1] of sd < 0 ? RIBBED_LEFT : RIBBED_RIGHT) {
      const cut = sd < 0 && y + RIB_H / 2 > TWIN_Y[0] - 0.02 && y - RIB_H / 2 < TWIN_Y[1] + 0.02 && d0 < TWIN[0] && d1 > TWIN[1];
      if (cut) spans.push([d0, TWIN[0] - 0.01], [TWIN[1] + 0.01, d1]);
      else spans.push([d0, d1]);
    }
    for (const [d0, d1] of spans) {
      const [a, b] = [at(d1), at(d0)];
      const cuts = [a, ...[xi, xc].filter((x) => x > a + 0.01 && x < b - 0.01), b];
      for (let j = 1; j < cuts.length; j++) {
        // a hair apart at the paint edges, so the ends do not touch
        const [x0, x1] = [cuts[j - 1]! + (j > 1 ? 0.002 : 0), cuts[j]! - (j < cuts.length - 1 ? 0.002 : 0)];
        const mid = (x0 + x1) / 2, silver = mid < xc && mid > xi;
        // a lap of sheet: its face leaning out from the wall to the lower edge
        const [ya, yb] = [y - RIB_H / 2, y + RIB_H / 2], O = 0.024;
        const p = [pl(x0, ya, O), pl(x1, ya, O), pl(x1, yb, 0), pl(x0, yb, 0), pl(x0, ya, 0), pl(x1, ya, 0)];
        const mat = silver ? "ribSilver" : "ribBlue";
        m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
        m.facets(mat, [p[0]!, p[1]!, p[5]!, p[0]!, p[5]!, p[4]!], [0, -1, 0]);
        m.facets(mat, [p[0]!, p[3]!, p[4]!], [-1, 0, 0]);
        m.facets(mat, [p[1]!, p[2]!, p[5]!], [1, 0, 0]);
        lines.get(silver ? "lineSilver" : "lineBlue")!.push(rect(x0, y - RIB_H / 2 - 0.018, x1, y - RIB_H / 2 - 0.001));
      }
    }
  }
  for (const [mat, q] of [...lines.entries()]) surfaceDecal(m, mat, pl, n, q, 0.006);
}

/** A framed leaf on the wall: the raised frame in the wall's paint and its pane. */
function leaf(m: MeshBuilder, sd: number, mat: string, pane: string, f: Span, fy: Span, g: Span, gy: Span): void {
  const pl = onSide(sd), n: Vec3 = [0, 0, sd];
  m.scope("frame", () => {
    surfacePanel(m, mat, pl, n, rect(at(f[1]), fy[0], at(f[0]), fy[1]), -0.003, 0.02);
    surfaceDecal(m, "seam", pl, n, outline(g[0] - 0.03, g[1] + 0.03, gy[0] - 0.03, gy[1] + 0.03, 0.03), 0.023);
    surfaceDecal(m, mat === "cnBlue" ? "lineBlue" : "lineSilver", pl, n, outline(f[0] - 0.014, f[1] + 0.014, fy[0] - 0.014, fy[1] + 0.014, 0.012), 0.008);
  });
  m.scope("pane", () => surfaceDecal(m, pane, pl, n, [rect(at(g[1]), gy[0], at(g[0]), gy[1])], 0.026));
}

/** The rain strip over a door or pane. */
function strip(m: MeshBuilder, sd: number, mat: string, d0: number, d1: number, y: number): void {
  surfacePanel(m, mat, onSide(sd), [0, 0, sd], rect(at(d1), y, at(d0), y + 0.025), -0.003, 0.035);
}

/** A tall handrail beside the cab door, its top bent toward the front and into the wall. */
function rail(m: MeshBuilder, sd: number, d: number): void {
  const z = (y: number, o: number): number => sd * (hw(y) + o);
  rd(m, "handrail", [d, 1.18, z(1.18, 0.05)], [d, 2.86, z(2.86, 0.05)], 0.02, 5);
  rd(m, "handrail", [d, 2.86, z(2.86, 0.05)], [d - 0.05, 2.93, z(2.93, 0.05)], 0.02, 5);
  rd(m, "handrail", [d - 0.05, 2.93, z(2.93, 0.05)], [d - 0.13, 2.94, z(2.94, -0.01)], 0.019, 5);
  rd(m, "gear", [d, 1.2, z(1.2, 0.05)], [d, 1.2, z(1.2, -0.01)], 0.032, 5);
}

function lettering(m: MeshBuilder, sd: number, letter: string): void {
  const pl = onSide(sd), n: Vec3 = [0, 0, sd], flip = sd < 0;
  // both sides read left to right: from the cab on the left side, toward it on the right
  const g = flip ? -1 : 1, u0 = at(flip ? 8.22 : 13.27);
  const put = (mat: string, pts: readonly Pt[], d: number): void => m.facets(mat, pts.map(([u, v]) => pl(u, v, d)), n);
  put("cnRed", [...painted(0, u0, 2.12, 1.2, 0.82, flip), ...painted(1, u0 + g * 1.36, 2.12, 1.22, 0.82, flip)], 0.022);
  put("cnRedDull", number(u0 + g * 2.84, 2.11, 0.25, 0.4, 0.275, 0.07, "", flip), 0.022);
  m.scope("cab", () => {
    const a = at(flip ? 1.24 : 2.3);
    put("cnRedDull", number(a, 2.5, 0.125, 0.125, 0.115, 0.0, letter, flip), 0.005);
    put("cnRedDull", DEPOT.flatMap((q, i) => glyphTris(q, a + g * ((flip ? 0.36 : 0.02) + i * 0.17), 2.21, 0.14, 0.13, 0.014, flip)), 0.005);
  });
  m.scope("band", () => {
    if (flip) {
      put("cnWhite", strokeText("120", at(3.5), 1.31, 0.1, 0.06, 0.02, true), 0.005);
      put("cnWhite", strokeText("km", at(3.84), 1.31, 0.1, 0.06, 0.02, true), 0.005);
      put("cnWhite", [...glyphTris([[[0, 0], [1, 1]]], at(4.0), 1.3, 0.04, 0.12, 0.014, true), ...strokeText("h", at(4.06), 1.31, 0.1, 0.06, 0.02, true)], 0.005);
    } else {
      put("cnWhite", strokeText("10", at(4.17), 1.31, 0.11, 0.065, 0.022, false), 0.005);
      put("cnWhite", strokeText("000", at(3.95), 1.31, 0.11, 0.065, 0.022, false), 0.005);
      put("cnWhite", strokeText("KW", at(3.64), 1.31, 0.11, 0.075, 0.022, false), 0.005);
    }
    // the lifting marks
    surfaceDecal(m, "cnWhite", pl, n, [3.75, 5.03, 14.2, 15.5].map((d) => rect(at(d) - 0.022, 1.16, at(d) + 0.022, 1.26)), 0.004);
    surfaceDecal(m, "cnWhite", pl, n, [ngon(10, 0.07, 0, at(14.65), 1.22), rect(at(4.65) - 0.1, 1.2, at(4.65) + 0.1, 1.25)], 0.004);
  });
}

function sideItems(m: MeshBuilder, sd: number, letter: string): void {
  const pl = onSide(sd), n: Vec3 = [0, 0, sd];
  m.scope("panel", () => surfaceDecal(m, "cnSilver", pl, n, PANELS, 0.003));
  m.scope("ribs", () => ribs(m, sd));
  m.scope("lettering", () => lettering(m, sd, letter));
  m.scope("cab window", () => {
    const [a, b] = [at(HXD2_CAB_SLOT[1]), at(HXD2_CAB_SLOT[0])];
    surfacePanel(m, "rubber", pl, n, rect(a, 2.8, b, 3.46), -0.01, 0.012);
    surfaceDecal(m, "glass", pl, n, [rect(a + 0.03, 2.84, b - 0.03, 3.42)], 0.015);
    // the mirror folded against the pane
    m.scope("mirror", () => {
      bx(m, "black", 2.12, 2.29, 2.94, 3.3, ...side(sd, HXD2_W + 0.03, HXD2_W + 0.065));
      for (const y of [2.86, 3.37]) rd(m, "black", [2.3, y, sd * HXD2_W], [2.2, y + (y > 3 ? -0.08 : 0.09), sd * (HXD2_W + 0.05)], 0.014, 5);
    });
  });
  m.scope("cab door", () => {
    const [d0, d1] = HXD2_CAB_DOOR;
    surfaceDecal(m, "lineBlue", pl, n, outline(d0, d1, 1.62, 3.42, 0.018), 0.003);
    m.scope("window", () => {
      surfacePanel(m, "rubber", pl, n, rect(at(d1 - 0.05), 2.82, at(d0 + 0.05), 3.4), -0.01, 0.01);
      surfaceDecal(m, "glass", pl, n, [rect(at(d1 - 0.09), 2.86, at(d0 + 0.09), 3.35)], 0.013);
    });
    strip(m, sd, "lineBlue", 2.5, 3.4, 3.465);
    surfacePanel(m, "rubber", pl, n, rect(at(2.86), 1.86, at(2.72), 2.06), -0.01, 0.006);
    surfacePanel(m, "handrail", pl, n, rect(at(3.14), 1.69, at(2.78), 1.73), 0, 0.02);
    // the foot hole in the band under it
    surfacePanel(m, "gearDark", pl, n, rect(at(3.2), 1.12, at(2.78), 1.43), -0.01, 0.006);
    surfacePanel(m, "gearLight", pl, n, rect(at(3.17), 1.27, at(2.81), 1.3), 0, 0.02);
    m.scope("handrails", () => { for (const d of [2.63, 3.43]) rail(m, sd, d); });
  });
  if (sd < 0) {
    m.scope("room window", () => { leaf(m, sd, "cnBlue", "roomPane", [3.58, 4.92], [1.75, 3.3], [3.78, 4.7], [1.9, 3.14]); strip(m, sd, "lineBlue", 3.55, 4.95, 3.33); });
    m.scope("twin windows", () => {
      leaf(m, sd, "cnSilver", "roomBlind", TWIN, TWIN_Y, [6.84, 7.22], [2.8, 3.2]);
      surfaceDecal(m, "seam", pl, n, [...outline(7.52, 8.0, 2.77, 3.23, 0.03), rect(at(7.43), TWIN_Y[0], at(7.415), TWIN_Y[1])], 0.023);
      surfaceDecal(m, "roomBlind", pl, n, [rect(at(7.97), 2.8, at(7.55), 3.2)], 0.026);
      strip(m, sd, "seam", 6.62, 8.3, 3.4);
    });
    m.scope("inner door", () => { leaf(m, sd, "cnSilver", "roomBlind", [13.78, 15.02], [1.76, 3.26], [13.94, 14.9], [1.88, 3.14]); strip(m, sd, "seam", 13.75, 15.05, 3.31); });
  } else {
    m.scope("inner door", () => { leaf(m, sd, "cnSilver", "roomBlind", [14.54, 15.72], [1.76, 3.26], [14.71, 15.6], [1.89, 3.12]); strip(m, sd, "seam", 14.5, 15.8, 3.31); });
    m.scope("blank panel", () => {
      surfacePanel(m, "cnSilver", pl, n, roundRect(at(14.4), at(13.58), 1.68, 3.42, 0.09), -0.003, 0.018);
      surfaceDecal(m, "seam", pl, n, outline(13.52, 14.46, 1.64, 3.45, 0.012), 0.005);
    });
    m.scope("narrow door", () => {
      surfaceDecal(m, "lineBlue", pl, n, outline(17.52, 18.08, 1.64, 3.44, 0.015), 0.003);
      leaf(m, sd, "ribBlue", "frosted", [17.55, 17.95], [2.12, 3.4], [17.6, 17.9], [2.76, 3.35]);
    });
  }
  m.scope("sign", () => { const d = sd < 0 ? 9.45 : 9.6; surfacePanel(m, "tread", pl, n, rect(at(d + 0.33), 1.78, at(d), 1.95), 0, 0.03); });
  m.scope("lifting points", () => {
    for (const d of [1.43, 7.32, 12.02, 17.42]) {
      surfaceDecal(m, "gearDark", pl, n, [ngon(12, 0.105, 0, at(d), 1.44)], 0.005);
      surfaceDecal(m, "gearLight", pl, n, [rect(at(d) - 0.05, 1.415, at(d) + 0.05, 1.465)], 0.009);
    }
    for (const [d, y] of [[0.84, 0.93], [4.27, 1.35], [15.04, 1.35], [17.95, 0.93]] as const) surfaceDecal(m, "black", pl, n, [ngon(10, 0.075, 0, at(d), y)], 0.005);
    surfacePanel(m, "gearDark", pl, n, rect(at(17.98), 1.17, at(17.8), 1.42), -0.01, 0.006);
  });
  m.scope("seams", () => {
    // the plates' joints on the band and the cab module's joint, down the slope and on the cab's corner
    surfaceDecal(m, "seam", pl, n, [...[1.056, 1.78, 5.64, 13.6, 17.12].map((d) => rect(at(d) - 0.006, d < 2 ? 1.102 : Y0 + 0.002, at(d) + 0.006, BAND - 0.002)), rect(at(3.5), BAND - 0.006, at(1.06), BAND + 0.006)], 0.003);
    surfaceDecal(m, "cnBlue", pl, n, [[[at(HOOD_REAR), SEAM], [at(lerpTable(CORNER, SEAM)), SEAM], [at(lerpTable(CORNER, ROOF - 0.002)), ROOF - 0.002], [at(HOOD_REAR), ROOF - 0.002]]], 0.003);
    surfaceDecal(m, "seam", pl, n, [HOOD_REAR, 9.65, 15.9].map((d) => rect(at(d) - 0.012, SEAM, at(d) + 0.012, ROOF - 0.002)), 0.006);
    surfacePanel(m, "seam", pl, n, rect(at(HXD2_INNER) + 0.1, SEAM - 0.008, at(HOOD_REAR), SEAM + 0.006), -0.005, 0.007);
  });
  m.scope("vent slots", () => {
    const q: Ring[] = [];
    for (let i = 0; i < 17; i++) { const x = at(3.74 + i * 0.892); q.push([[x - 0.035, 3.69], [x + 0.015, 3.69], [x + 0.055, 3.77], [x + 0.005, 3.77]]); }
    for (const d of [4.18, 8.72, 10.45, 14.9, 17.1]) q.push(ngon(8, 0.032, 0, at(d), 3.73));
    surfaceDecal(m, "gearDark", pl, n, q, 0.004);
  });
}

// --- the cab's face --------------------------------------------------------------------------------

/** The CR emblem: a red disc standing off the panel, the ring open at its foot and the rail's section in it, white. */
function emblem(m: MeshBuilder, cy: number): void {
  const R = 0.118, r = 0.09, k = 14, D = 0.03;
  surfacePanel(m, "cnRed", onFace, FACE_N, ngon(18, 0.155, 0, 0, cy), 0, D);
  const tris: Array<[number, number]> = [];
  for (let i = 0; i < k; i++) {
    const [a0, a1] = [i, i + 1].map((j) => (-52 + (284 * j) / k) * (Math.PI / 180)) as [number, number];
    const q: Array<[number, number]> = [[R * Math.cos(a0), cy + R * Math.sin(a0)], [R * Math.cos(a1), cy + R * Math.sin(a1)], [r * Math.cos(a1), cy + r * Math.sin(a1)], [r * Math.cos(a0), cy + r * Math.sin(a0)]];
    for (const j of [0, 1, 2, 0, 2, 3]) tris.push(q[j]!);
  }
  m.facets("cnWhite", tris.map(([u, v]) => onFace(u, v, D + 0.004)), FACE_N);
  surfaceDecal(m, "cnWhite", onFace, FACE_N, [
    rect(-0.042, cy, 0.042, cy + 0.045), rect(-0.014, cy - 0.095, 0.014, cy),
    [[-0.075, cy - 0.118], [0.075, cy - 0.118], [0.024, cy - 0.095], [-0.024, cy - 0.095]],
  ], D + 0.004);
}

function lampPanel(m: MeshBuilder): void {
  const n = FACE_N;
  m.scope("panel seams", () => {
    // the hinged panel's outline and the deck's curved front edge
    const q: Ring[] = [];
    const [z, y0, y1, t] = [0.91, 1.6, 2.23, 0.01];
    for (const s of [-1, 1]) {
      for (const [a, b] of [[0, 0.58], [0.58, z]] as const) for (const y of [y0, y1]) { const [u0, u1] = side(s, a, b); q.push(rect(u0, y, u1, y + t)); }
      const [u0, u1] = side(s, z - t, z);
      q.push(rect(u0, y0 + t, u1, y1));
      for (const [a, b, ya, yb] of [[0, 0.3, 2.5, 2.512], [0.3, 0.58, 2.512, 2.545], [0.58, 0.82, 2.545, 2.6]] as const) q.push([[s * a, ya], [s * b, yb], [s * b, yb + 0.008], [s * a, ya + 0.008]]);
    }
    surfaceDecal(m, "lineSilver", onFace, n, q, 0.005);
  });
  m.scope("mesh", () => {
    // one mesh grille across the panel, its middle post showing only under the emblem
    const y: Span = [1.76, 2.13];
    surfacePanel(m, "tread", onFace, n, rect(-0.61, y[0], 0.61, y[1]), -0.004, 0.007, faceCols(y));
    surfacePanel(m, "cnSilver", onFace, n, rect(-0.045, y[0] - 0.02, 0.045, 1.95), -0.004, 0.012);
    const holes: Ring[] = [], p = 0.044, r = 0.0165;
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 13; i++)
        for (const s of [-1, 1]) {
          const u = s * (0.075 + (i + (j % 2) / 2) * 0.041), v = y[0] + 0.022 + j * p * 0.92;
          if (Math.abs(u) > 0.595 || Math.hypot(u, v - 2.04) < 0.17) continue;
          holes.push([[u - r, v], [u, v - r], [u + r, v], [u, v + r]]);
        }
    surfaceDecal(m, "grille", onFace, n, holes, 0.011);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "lamps right" : "lamps left", () => {
        // the head lamp outboard in its black ring, the tail lamp inboard on the panel, a little lower
        const disc = (mat: string, z: number, y: number, r: number, d0: number, d1: number, k = 12): void => surfacePanel(m, mat, onFace, n, ngon(k, r, 0, s * z, y), d0, d1);
        disc("rubber", 1.03, 1.86, 0.127, -0.02, 0.022);
        disc("lampRim", 1.03, 1.86, 0.1, -0.02, 0.03);
        disc("lampHead", 1.03, 1.86, 0.08, -0.02, 0.036);
        disc("rubber", 0.752, 1.77, 0.124, -0.02, 0.018);
        disc("lampRed", 0.752, 1.77, 0.085, -0.02, 0.032);
      });
  });
  m.scope("emblem", () => emblem(m, 2.04));
  m.scope("yokes", () => {
    // the two little stirrups on the lip
    for (const s of [-1, 1]) for (const [a, b] of [[[0.9, 1.5], [0.9, 1.62]], [[0.9, 1.62], [0.97, 1.6]], [[0.97, 1.6], [1.0, 1.48]]] as const) m.rod("tread", onFace(s * a[0], a[1], 0.06), onFace(s * b[0], b[1], 0.06), 0.014, 5);
    bx(m, "tread", 0.5, 0.58, 1.44, 1.472, -0.95, 0.95);
  });
}

function cabFace(m: MeshBuilder, letter: string): void {
  const n = FACE_N;
  m.scope("lamp panel", () => lampPanel(m));
  m.scope("lettering", () => {
    // seen from ahead the face reads from +z to -z
    m.facets("cnRed", [...painted(0, 0.25, 2.275, 0.215, 0.135, true), ...painted(1, -0.02, 2.275, 0.23, 0.135, true)].map(([u, v]) => onFace(u, v, 0.008)), n);
    m.facets("cnRedDull", number(0.35, 1.635, 0.1, 0.1, 0.078, 0.19, letter, true).map(([u, v]) => onFace(u, v, 0.008)), n);
  });
  m.scope("windscreen", () => {
    const y: Span = [2.88, 3.74];
    surfacePanel(m, "rubber", onFace, n, rect(-1.01, y[0], 1.01, y[1]), -0.01, 0.014, [], KINKS);
    surfacePanel(m, "glass", onFace, n, rect(-0.95, y[0] + 0.05, 0.95, y[1] - 0.055), -0.005, 0.02, [], KINKS);
  });
  m.scope("wiper", () => {
    // one long arm from the brow's middle down to the driver's half, its blade hanging across it
    const p = (z: number, y: number, o: number): Vec3 => onFace(z, y, o);
    m.rod("black", p(0, 3.86, -0.01), p(0, 3.86, 0.11), 0.05, 8);
    m.rod("black", p(-0.03, 3.87, 0.1), p(0.17, 3.77, 0.1), 0.032, 5);
    m.rod("black", p(0.17, 3.77, 0.1), p(0.55, 3.5, 0.07), 0.018, 6);
    m.rod("black", p(0.49, 3.7, 0.05), p(0.6, 3.17, 0.05), 0.016, 5);
    m.rod("black", p(0.53, 3.52, 0.055), p(0.58, 3.47, 0.075), 0.035, 6);
  });
  m.scope("handrail", () => {
    // the long loop under the windscreen
    const z = 1.0, y0 = 2.685, y1 = 2.8, o = 0.055, r = 0.016;
    const loop: Pt[] = [[-z + 0.06, y0], [z - 0.06, y0], [z, y1 - 0.02], [-z, y1 - 0.02]];
    for (let i = 0; i < loop.length; i++) { const a = loop[i]!, b = loop[(i + 1) % loop.length]!; m.rod("black", onFace(a[0], a[1], o), onFace(b[0], b[1], o), r, 6); }
    for (const u of [-z, z]) m.rod("black", onFace(u, y1 - 0.02, o), onFace(u, y1 - 0.02, -0.01), r, 5);
  });
  m.scope("brow", () => {
    surfaceDecal(m, "seam", onFace, n, [rect(-1.08, ROOF - 0.018, 1.08, ROOF - 0.002)], 0.004);
    for (const s of [-1, 1]) surfaceDecal(m, "seam", onFace, n, [[[s * 0.44, ROOF + 0.004], [s * 0.455, ROOF + 0.004], [s * 0.455, 4.268], [s * 0.44, 4.268]]], 0.004);
    // two wide lamps behind one pane, sunk in the slope
    m.scope("headlights", () => {
      const y: Span = [4.02, 4.32];
      surfacePanel(m, "rubber", onFace, n, roundRect(-0.36, 0.36, y[0], y[1], 0.05), -0.01, 0.012, [], KINKS);
      surfacePanel(m, "lampPale", onFace, n, roundRect(-0.33, 0.33, y[0] + 0.03, y[1] - 0.03, 0.04), -0.01, 0.016, [], KINKS);
      for (const s of [-1, 1]) {
        surfacePanel(m, "lampHead", onFace, n, ngon(16, 0.118, 0, s * 0.165, 4.17), -0.01, 0.02, [], KINKS);
        surfaceDecal(m, "lampBowl", onFace, n, [ngon(10, 0.05, 0, s * 0.165, 4.15)], 0.024);
      }
    });
    // the thin cap over them
    bx(m, "hood", 1.79, 2.35, CROWN - 0.006, CROWN + 0.022, -0.49, 0.49);
  });
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.64, y = 4.0;
      bx(m, "black", 1.58, 1.68, 3.89, 3.97, z - 0.03, z + 0.03);
      const a = ngon(10, 0.03, 0, z, y), b = ngon(10, 0.075, 0, z, y);
      m.sweep("brass", "x", a, at(1.72), b, at(1.5));
      // the left one's mouth is covered
      if (s < 0) { const q = ngon(10, 0.085, 0, z, y); m.sweep("black", "x", q, at(1.505), q, at(1.48)); }
      else m.facets("black", ngon(10, 0.05, 0, z, y).flatMap((p, i, r): Vec3[] => { const q = r[(i + 1) % r.length]!; return [[at(1.497), y, z], [at(1.497), p[1], p[0]], [at(1.497), q[1], q[0]]]; }), n);
    }
  });
  m.scope("corner grilles", () => {
    // the mesh cages wrapped round the blue corners, a rim over and under each
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const y0 = 1.63, y1 = 2.02, D = 0.03, ts = [0.06, 1 / 3, 2 / 3, 0.98];
        for (let i = 1; i < ts.length; i++) {
          const t0 = ts[i - 1]!, t1 = ts[i]!;
          const nn = onCorner(s, (t0 + t1) / 2, 1.8, 1), o = onCorner(s, (t0 + t1) / 2, 1.8, 0);
          const out: Vec3 = [nn[0] - o[0], 0, nn[2] - o[2]];
          m.slab("meshBlue", [onCorner(s, t0, y0, D), onCorner(s, t1 - 0.001, y0, D), onCorner(s, t1 - 0.001, y1, D), onCorner(s, t0, y1, D)], [-out[0] * 0.05, 0, -out[2] * 0.05]);
          for (const [a, b] of [[y1, y1 + 0.03], [y0 - 0.025, y0]] as const)
            m.slab("cnBlue", [onCorner(s, t0, a, D + 0.025), onCorner(s, t1 - 0.001, a, D + 0.025), onCorner(s, t1 - 0.001, b, D + 0.025), onCorner(s, t0, b, D + 0.025)], [-out[0] * 0.07, 0, -out[2] * 0.07]);
          const holes: Vec3[] = [], r = 0.016;
          const count = i === 1 ? 2 : 3;
          for (let j = 0; j < 7; j++)
            for (let k = 0; k < count; k++) {
              const t = t0 + ((t1 - t0) * (k + 0.35 + (j % 2) * 0.35)) / count, y = y0 + 0.035 + j * 0.053, dt = ((t1 - t0) / count) * 0.24;
              const q = [onCorner(s, t - dt, y, D + 0.004), onCorner(s, t, y - r, D + 0.004), onCorner(s, t + dt, y, D + 0.004), onCorner(s, t, y + r, D + 0.004)];
              for (const e of [0, 1, 2, 0, 2, 3]) holes.push(q[e]!);
            }
          m.facets("meshHole", holes, out);
        }
      });
  });
}

/** One section in its own frame: cab at +x, centred on its couplers. `letter`: B the front section, A the rear one. */
function drawSection(m: MeshBuilder, raised: boolean, letter: string): void {
  m.scope("body", () => m.scope("shell", () => shell(m)));
  m.scope("sides", () => { for (const sd of [-1, 1]) m.scope(sd > 0 ? "right side" : "left side", () => sideItems(m, sd, letter)); });
  m.scope("cab", () => { cabFace(m, letter); hxd2Front(m); });
  m.scope("underframe", () => hxd2Underframe(m));
  m.scope("roof equipment", () => hxd2Roof(m, raised));
}

/** The gangway's cover between the sections (z, y): the body's own section, a little smaller, dark grey. */
const BELLOWS: Array<[number, number]> = [[-1.34, 1.2], [1.34, 1.2], [1.34, 3.48], [1.05, 3.82], [-1.05, 3.82], [-1.34, 3.48]];
const MAX_BEND_DEG = 8;
/** Half the gap between the sections' inner ends. */
const GAP = 2 * HXD2_HALF - HXD2_INNER;

/** The HXD2: the front section on x > 0, the rear one turned on x < 0, hinged at the coupler plane x = 0. */
export function crHxd2(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const h = HXD2_HALF;
  articulate({ m }, [
    { x0: GAP, x1: 2 * h, draw: () => m.scope("section 1", () => m.moved(([x, y, z]) => [x + h, y, z], () => drawSection(m, false, "B"))) },
    { x0: -2 * h, x1: -GAP, draw: () => m.scope("section 2", () => m.turned(0, () => m.moved(([x, y, z]) => [x + h, y, z], () => drawSection(m, true, "A")))) },
  ], HXD2_COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND_DEG, [0]);
  return m;
}

// --- the distant model ---------------------------------------------------------------------------

const lodBands = (bands: readonly Band[]): LodBand[] => bands.filter(([a]) => a < ROOF).map(([a, b, mat]) => [a, Math.min(b, ROOF), mat] as const);

function sectionLod(): UnitBody {
  const rows = [Y0, 2.5, 2.66, EAVE, ROOF];
  return {
    y0: Y0, hw: [[Y0, HXD2_W], [EAVE, HXD2_W], [ROOF, 1.12]], side: lodBands(SIDE), roof: "roof",
    front: {
      tip: rows.map((y) => [y, tip(y)] as const), setback: rows.map((y) => [y, lerpTable(CORNER, y) - tipD(y)] as const),
      paint: [[Y0, HXD2_FACE_Y0, "apron"], [HXD2_FACE_Y0, FOLD, "cnSilver"], [FOLD, ROOF, "cnFace"]],
      windows: [{ u: [-0.95, 0.95], y: [2.93, 3.69], mat: LOD_GLASS }],
    },
    rear: { tip: [[Y0, at(HXD2_INNER)]] },
    // the silver trapezoid as a band between its edges' mid points
    cabs: [{ x0: edgeAt(EDGE_INNER, 2.55), x1: edgeAt(EDGE_CAB, 2.55), side: [[Y0, BAND, "cnGrey"], [BAND, SEAM, "cnSilver"], [SEAM, ROOF, "shoulder"]] }],
  };
}

/** The section's parts besides its body, placed by `X` (local x to model x). */
function sectionParts(section: number, X: (x: number) => number): LodPart[] {
  const sec = { section };
  return [
    ...HXD2_BOGIES.map((d): LodPart => ({ ...sec, draw: (m) => m.scope("running gear", () => lodBogie(m, X(at(d)), HXD2_HALF_BASE + HXD2_WHEEL_R + 0.1, 0.95)) })),
    underPart(X(at(0.75)), X(at(2.0)), 0.1, Y0, 1.3, 60, section, "apron"),
    underPart(X(at(7.6)), X(at(12.6)), 0.42, Y0, 1.3, 50, section, "gearDark"),
    roofPart("hood", X(at(HOOD_REAR)), X(at(1.43)), 1.1, 0.72, ROOF - 0.01, CROWN, section),
    roofPart("outlet", X(at(HXD2_OUTLETS[1]![1][1])), X(at(HXD2_OUTLETS[0]![1][0])), 1.08, 0.5, ROOF - 0.01, 4.62, section),
  ];
}

export function crHxd2Lod(): MeshBuilder {
  const h = HXD2_HALF;
  const body = shiftBody(sectionLod(), h);
  const sections: LodSections = {
    pivots: [[0, 0, 0], [0, HXD2_COUPLER_Y, 0]],
    joints: [{ sections: [0, 1], front: GAP, rear: -GAP, profile: BELLOWS }],
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({
    palette: { ...PALETTE },
    bodies: [{ ...body, section: 0 }, { ...turnBody(body, 0), section: 1 }],
    parts: [...sectionParts(0, (x) => x + h), ...sectionParts(1, (x) => -(x + h))],
    sections,
  }, 200);
}
