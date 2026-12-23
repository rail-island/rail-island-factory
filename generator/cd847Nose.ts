// The nose of the CD class 847 "RegioFox" (PESA Link II), from the coupler to the seam behind the cab:
// the navy hood in two flanks beside the black mask, which runs from the lip over the windscreen and the
// destination display up to the lamp on the roof; the sky blue panel at its foot; the ribbed grille under
// the lip between the swept lamp glasses; the white front with its shelf, the black pads and the coupler's
// recess; the white cheek with the cab side window's navy field; the navy plough with its yellow foot.
//
// Measured with cameras fitted together to ten views in nine photographs (assets/cd-847/SOURCES.md): the
// two noses at Krizanov side on, 847 030 there head on, 847 026 at Znojmo and Moravske Budejovice, 847 045
// at Lovcice and Mlade Buky, 847 042 from above, 847 069 at Bezdruzice, 847 001 at Tabor; mostly within
// 2 px of 1280 px pictures, scaled to the 44.465 m over the couplers, the track gauge and the 2.82 m body.
// d metres run back from the coupling plane, y up from the rail, z out from the centre line.
//
// The surfaces are nets of curves over common stations, as the class 844's (cd844Nose.ts): the mask's rows
// from its centre line to its edge, the hood's from its lower edge up to the mask's, the white's from its
// foot up to the hood; the paint is cut into the nets' triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { above, bars, CD_MARK, CD_STROKE, convex, curve, ellipse, line, net, paintNet, placer, star, type Field, type Row, type Tri, type View } from "./cd844Nose.ts";
import { block, side } from "./vehicleParts.ts";

type At = (d: number) => number;

/** The body behind the nose: half width, belly, shoulder (the white cant line's top), the roof deck's crown, the sides' lean, the skirts' foot, the roof arc's power (a flat deck with round edges). */
export const BODY = { W: 1.41, Y: 1.008, S: 3.03, C: 3.56, lean: 0.98, B: 0.5, roofPower: 4 } as const;
/** The seam behind the cab, where the nose ends; the hood's crest stands higher than the roof deck behind it. */
export const JOIN = 3.62;
export const CREST = 4.12;
/** The running number: 847 026-2, the unit at the Znojmo and Moravske Budejovice photographs (2025). */
export const NUMBER = "847 026-2";

// ---------------------------------------------------------------------------
// the mask and the hood: t 0 the lip strip's top, 2 the panel's head, 4 the ledge, 8 the windscreen's head,
// 9 - 10 the display, 12 the mask's rear edge, 13 the seam

/** The hood's lower edge: over the grille and the lamps, then along the white pinstripe up the cab side. */
export const EDGE: readonly Row[] = [[0, 0.755, 1.615, 0.64], [1, 0.86, 1.665, 0.88], [2, 1.035, 1.72, 1.05], [3, 1.175, 1.76, 1.15], [4, 1.3, 1.81, 1.215], [5, 1.4, 1.855, 1.25], [6, 1.5, 2.03, 1.262], [7, 1.64, 2.25, 1.272], [8, 1.84, 2.5, 1.285], [9, 1.98, 2.62, 1.293], [10, 2.33, 2.84, 1.317], [11, 2.7, 2.965, 1.345], [12, 3.05, 3.015, 1.37], [13, JOIN, BODY.S, BODY.W * BODY.lean]];
/** The hood's flank halfway up. */
const FLANK: readonly Row[] = [[0, 0.75, 1.64, 0.662], [1, 0.825, 1.75, 0.79], [2, 0.92, 1.88, 0.91], [3, 1.03, 1.97, 0.985], [4, 1.14, 2.08, 1.045], [5, 1.26, 2.22, 1.085], [6, 1.41, 2.4, 1.09], [7, 1.58, 2.61, 1.095], [8, 1.8, 2.84, 1.1], [9, 1.93, 2.96, 1.107], [10, 2.31, 3.225, 1.13], [11, 2.67, 3.41, 1.165], [12, 3.01, 3.505, 1.19], [13, JOIN, 3.6, 1.155]];
/** The mask's edge on the hood, then on up the roof. */
export const MASK_EDGE: readonly Row[] = [[0, 0.745, 1.66, 0.681], [1, 0.815, 1.83, 0.683], [2, 0.92, 2.03, 0.69], [3, 0.99, 2.16, 0.694], [4, 1.063, 2.3, 0.7], [5, 1.196, 2.5, 0.712], [6, 1.36, 2.71, 0.725], [7, 1.53, 2.91, 0.736], [8, 1.757, 3.13, 0.747], [9, 1.885, 3.24, 0.754], [10, 2.28, 3.52, 0.787], [11, 2.63, 3.72, 0.812], [12, 2.97, 3.865, 0.83], [13, JOIN, 3.95, 0.83]];
/** The centre line over the panel, the windscreen, the display and the roof. */
export const CENTRE: readonly Row[] = [[0, 0.675, 1.645, 0], [1, 0.735, 1.82, 0], [2, 0.82, 2.02, 0], [3, 0.885, 2.15, 0], [4, 0.965, 2.3, 0], [5, 1.1, 2.5, 0], [6, 1.28, 2.72, 0], [7, 1.46, 2.93, 0], [8, 1.69, 3.15, 0], [9, 1.81, 3.26, 0], [10, 2.15, 3.54, 0], [11, 2.5, 3.755, 0], [12, 2.93, 3.94, 0], [12.5, 3.25, 4.04, 0], [13, JOIN, 4.1, 0]];

const edge = curve(EDGE), flank = curve(FLANK), maskEdge = curve(MASK_EDGE), centre = curve(CENTRE);
/** The hood's flank at station t, v from its lower edge up to the mask's: one parabola a coordinate. */
export function hood(t: number, v: number): Vec3 {
  const a = edge(t), b = flank(t), c = maskEdge(t), k0 = (2 * v - 1) * (v - 1), k1 = 4 * v * (1 - v), k2 = v * (2 * v - 1);
  return [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
}
/** The mask and the roof over it at station t, z out from the centre line. */
function mask(t: number, z: number): Vec3 {
  const c = centre(t), e = maskEdge(t), u = z / e[2];
  return [c[0] + (e[0] - c[0]) * u * u, c[1] + (e[1] - c[1]) * u * u, z];
}
const HOOD_T: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 5.75, 6.5, 7.25, 8, 9, 10, 10.5, 11, 11.5, 12, 12.5, 13];
const HOOD_V: readonly number[] = [0, 0.18, 0.38, 0.6, 0.81, 1];
const hoodTris = (): Tri[] => net(HOOD_T, HOOD_V.length, (t, r) => hood(t, HOOD_V[r]!), true, () => "navy", false);

/** The panel's, the windscreen's and the display's half widths. */
const PANEL_Z = 0.494;
const GLASS_Z: Pt = [0.6, 0.675];
const glassZ = (t: number): number => (t <= 4 ? GLASS_Z[0] : t >= 8 ? GLASS_Z[1] + (Math.min(t, 10) - 8) * 0.026 : GLASS_Z[0] + ((GLASS_Z[1] - GLASS_Z[0]) * (t - 4)) / 4);
/** The mask's columns at station t: the centre line, the panel's edge, the glass's edge, the hood. */
const maskZ = (t: number): readonly number[] => { const g = glassZ(t), p = t <= 2 ? PANEL_Z : PANEL_Z + (g * 0.8 - PANEL_Z) * Math.min(1, (t - 2) / 2); return [0, p * 0.5, p, g, maskEdge(t)[2]]; };
const LIP = -1;
const lipPoint = (u: number): Vec3 => { const e = edge(0); return [0.665 + (e[0] - 0.665) * u * u, 1.6 + (e[1] - 1.6) * u * u, e[2] * u]; };
const maskAt = (t: number, c: number): Vec3 => (t === LIP ? lipPoint(maskZ(0)[c]! / maskZ(0)[4]!) : mask(t, maskZ(t)[c]!));
const MASK_T: readonly number[] = [LIP, ...HOOD_T];
/** The windscreen stands back behind the mask, deepest at its foot: open between these stations, up to the glass's column. */
const SCREEN_T: Pt = [4, 8];
function maskPaint(c: number, t: number): string | null {
  if (t === LIP || t >= 12) return "navy";
  if (t < 2 && c < 2) return "sky";
  if (t >= SCREEN_T[0] && t < SCREEN_T[1] && c < 3) return null;
  if (t >= 9 && t < 10 && c < 3) return "display";
  return "frameBlack";
}
const maskTris = (): Tri[] => net([0, 1, 2, 3, 4], MASK_T.length, (c, r) => maskAt(MASK_T[r]!, c), true, (c, r) => maskPaint(c, MASK_T[r]!), false);

/** The glass of the windscreen in its recess: its foot and head [d at the centre, d at its edge, y]. */
const SCREEN_FOOT = [1.22, 1.32, 2.375] as const, SCREEN_HEAD = [1.72, 1.785, 3.095] as const;
/** f 0 at its foot, 1 at its head; u 0 at the centre line, 1 at its edge. */
export function screen(f: number, u: number): Vec3 {
  const at = (k: 0 | 1 | 2): number => SCREEN_FOOT[k] + (SCREEN_HEAD[k] - SCREEN_FOOT[k]) * f;
  return [at(0) + (at(1) - at(0)) * u * u, at(2), (0.585 + 0.075 * f) * u];
}

// ---------------------------------------------------------------------------
// the white: stations 0 the centre line, 2 the recess's edge, 3 - 4 the pad, 7 the seam behind the front, 10 the slanted cut ahead of the bogie, 12 the seam

/** Its upper edge: the shelf's rear edge under the grille and the lamps, round them, then the hood's lower edge. */
const TOP: readonly Row[] = [[0, 0.61, 1.39, 0], [1, 0.645, 1.395, 0.32], [2, 0.735, 1.41, 0.65], [3, 0.84, 1.428, 0.78], [4, 1.01, 1.457, 0.945], [5, 1.1, 1.52, 1.095], [6, 1.175, 1.76, 1.15], [7, 1.4, 1.855, 1.25], [8, 1.84, 2.5, 1.285], [9, 2.33, 2.84, 1.317], [10, 2.7, 2.965, 1.345], [11, 3.05, 3.015, 1.37], [12, JOIN, BODY.S, BODY.W * BODY.lean]];
const CHEEK: readonly Row[] = [[0, 0.59, 1.35, 0], [1, 0.615, 1.352, 0.32], [2, 0.665, 1.36, 0.65], [3, 0.72, 1.345, 0.78], [4, 0.83, 1.35, 0.97], [5, 0.98, 1.38, 1.095], [6, 1.1, 1.48, 1.17], [7, 1.29, 1.55, 1.262], [8, 1.75, 1.9, 1.33], [9, 2.27, 2.0, 1.375], [10, 2.72, 2.05, 1.395], [11, 3.12, 2.08, 1.4], [12, JOIN, 2.1, 1.3948]];
/** The front's upper edge ahead of the shelf, the recess's head and the pads'. */
const BUMPER_TOP: readonly Row[] = [[0, 0.575, 1.3, 0], [1, 0.585, 1.3, 0.32], [2, 0.6, 1.3, 0.64], [3, 0.602, 1.18, 0.75], [4, 0.62, 1.19, 0.996], [5, 0.78, 1.21, 1.09], [6, 0.97, 1.23, 1.175], [7, 1.216, 1.25, 1.252], [8, 1.7, 1.3, 1.332], [9, 2.25, 1.32, 1.382], [10, 2.72, 1.33, 1.402], [11, 3.12, 1.33, 1.408], [12, JOIN, 1.33, 1.4055]];
/** The height of the body's belly: the white's foot over the bogie. */
const BELT: readonly Row[] = [[0, 0.545, 0.95, 0], [1, 0.555, 0.95, 0.32], [2, 0.575, 0.95, 0.64], [3, 0.59, 0.97, 0.752], [4, 0.61, 0.98, 0.992], [5, 0.76, 0.98, 1.092], [6, 0.95, 0.985, 1.178], [7, 1.205, 0.99, 1.252], [8, 1.7, 1.0, 1.325], [9, 2.25, 1.008, 1.372], [10, 2.737, 1.014, 1.392], [11, 3.12, 1.012, 1.405], [12, JOIN, BODY.Y, BODY.W]];
const BUMPER_FOOT: readonly Row[] = [[0, 0.545, 0.715, 0], [1, 0.55, 0.715, 0.32], [2, 0.565, 0.72, 0.64], [3, 0.578, 0.785, 0.753], [4, 0.6, 0.78, 0.98], [5, 0.75, 0.76, 1.085], [6, 0.945, 0.765, 1.172], [7, 1.2, 0.79, 1.247], [8, 1.7, 0.81, 1.312], [9, 2.25, 0.84, 1.352], [10, 2.662, 0.835, 1.365]];
/** The white's foot, curling in under the front. */
export const WHITE_FOOT: readonly Row[] = [[0, 0.68, 0.505, 0], [1, 0.68, 0.515, 0.32], [2, 0.69, 0.535, 0.62], [3, 0.72, 0.548, 0.78], [4, 0.84, 0.565, 0.98], [5, 0.94, 0.575, 1.08], [6, 1.04, 0.585, 1.155], [7, 1.21, 0.6, 1.235], [8, 1.7, 0.625, 1.292], [9, 2.25, 0.67, 1.318], [10, 2.604, 0.699, 1.33]];
/** The rows bottom up; the front's rounded foot between the two lowest. */
const BELLY: readonly Row[] = WHITE_FOOT.map((p, i): Row => { const q = BUMPER_FOOT[i]!, k = Math.max(0, 1 - i / 8) * 0.045; return [p[0], (p[1] + q[1]) / 2 - k, (p[2] + q[2]) / 2 - k * 0.4, (p[3] + q[3]) / 2 + (i > 2 ? k * 0.6 : 0)]; });
const LOW_ROWS = [WHITE_FOOT, BELLY, BUMPER_FOOT, BELT].map((k) => curve(k));
const HIGH_ROWS = [BELT, BUMPER_TOP, CHEEK, TOP].map((k) => curve(k));
const FRONT_T: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 6.5, 7, 7.25, 7.5, 7.75, 8, 8.5, 9, 9.5, 10];
/** The upper rows' stations: the hood's edge is shared point on point from the lamps back. */
const HIGH_T: readonly number[] = [...FRONT_T, 10.5, 11, 11.5, 12];
/** The hood's station of a station of the white from the lamps on. */
const hoodT = (t: number): number => (t <= 7 ? 3 + (t - 6) * 2 : t <= 8 ? 5 + (t - 7) * 3 : t <= 9 ? 8 + (t - 8) * 2 : t + 1);
const whiteTop = (t: number): Vec3 => (t >= 6 ? edge(hoodT(t)) : HIGH_ROWS[3]!(t));
const highAt = (t: number, r: number): Vec3 => (r === 3 ? whiteTop(t) : HIGH_ROWS[r]!(t));
const padOf = (t: number): string => (t >= 3 && t < 4 ? "pad" : "white");
const whiteTris = (): Tri[] => [
  ...net(FRONT_T, LOW_ROWS.length, (t, r) => LOW_ROWS[r]!(t), true, (t, r) => (r < 2 ? "white" : t < 2 ? null : padOf(t)), true),
  ...net(HIGH_T, HIGH_ROWS.length, highAt, true, (t, r) => (r > 0 ? "white" : t < 2 ? null : padOf(t)), true),
];
/** The lamp's glass under the hood's edge: from the grille's side round to the corner. */
const LAMP_T: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3];
const lampTris = (): Tri[] => net(LAMP_T, 3, (t, r) => {
  const a = HIGH_ROWS[3]!(2 + (t * 4) / 3), b = edge(t), f = r / 2, o = 0.02 * Math.sin(Math.PI * f) * Math.min(1, 3 - t);
  return [a[0] + (b[0] - a[0]) * f - o, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}, true, () => "lampGlass", true);

/** Up to here back a triangle takes the paint seen from ahead, from here back the paint seen from the side. */
const FRONT_END = 1.19;

/** The cab side window: raked, its lower front corner cut off. */
export const CAB_WINDOW: readonly Pt[] = [[2.515, 2.765], [2.28, 2.665], [2.05, 2.54], [1.92, 2.43], [1.885, 2.345], [1.94, 2.2], [2.03, 2.075], [2.09, 2.052], [2.53, 2.105]];
/** The cab door's window: d span, sill and head. */
export const DOOR_WINDOW = [2.865, 3.525, 2.255, 2.915] as const;
/** The white pinstripe's lower edge, from the cheek's tip into the cant line. */
const STRIPE: readonly Pt[] = [[1.475, 1.865], [1.56, 2.03], [1.655, 2.21], [1.8, 2.415], [1.96, 2.57], [2.13, 2.705], [2.3, 2.8], [2.46, 2.865], [2.63, 2.9], [2.98, 2.93], [JOIN + 0.01, 2.94]];
/** The navy field's lower edge, down from the cheek's tip into the line along the train. */
const FIELD: readonly Pt[] = [[1.475, 1.865], [1.74, 1.785], [2.0, 1.71], [2.26, 1.645], [2.63, 1.598], [2.97, 1.588], [JOIN + 0.01, 1.59]];
/** The sky blue's front edge. */
const SKY: readonly Pt[] = [[2.565, 2.96], [2.63, 2.7], [2.7, 2.46], [2.77, 2.27], [2.855, 2.095], [2.98, 1.9], [3.1, 1.79], [3.3, 1.725], [JOIN + 0.01, 1.715]];
/** The lamps seen from ahead [z, y]: the round one inside, the cluster outside. */
export const LAMP_ROUND: Pt = [0.783, 1.533];
const LAMP_CLUSTER: Pt = [0.99, 1.585];
const DIVIDER: readonly Pt[] = [[0.878, 1.675], [0.888, 1.61], [0.884, 1.54], [0.86, 1.48], [0.832, 1.43]];
const rounded = (a: number, b: number, c: number, d: number, r: number): Pt[] => [[a + r, c], [b - r, c], [b - r * 0.3, c + r * 0.3], [b, c + r], [b, d - r], [b - r * 0.3, d - r * 0.3], [b - r, d], [a + r, d], [a + r * 0.3, d - r * 0.3], [a, d - r], [a, c + r], [a + r * 0.3, c + r * 0.3]];
const rect = (a: number, b: number, c: number, d: number): Pt[] => [[a, c], [b, c], [b, d], [a, d]];

/** The paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const [w0, w1, w2, w3] = DOOR_WINDOW;
  return [
    { mat: "lampHead", parts: [convex("front", ellipse(LAMP_ROUND, [0.056, 0.056], 14))] },
    { mat: "lampTail", parts: [convex("front", ellipse(LAMP_ROUND, [0.08, 0.08], 14))] },
    { mat: "lampSmall", parts: [[-0.034, -0.03], [0.034, -0.03], [0, 0.034], [-0.062, 0.028], [0.06, 0.03], [0, -0.076]].map((q) => convex("front", ellipse([LAMP_CLUSTER[0] + q[0]!, LAMP_CLUSTER[1] + q[1]!], [0.021, 0.021], 6))) },
    { mat: "lampRing", parts: [...line("front", DIVIDER, 0.013), convex("front", ellipse(LAMP_ROUND, [0.092, 0.092], 14))] },
    { mat: "cabGlass", parts: [...star("side", rounded(w0 + 0.05, w1 - 0.05, w2 + 0.05, w3 - 0.05, 0.05), [(w0 + w1) / 2, (w2 + w3) / 2]), ...star("side", CAB_WINDOW, [2.2, 2.35])] },
    { mat: "frameBlack", parts: [...star("side", rounded(w0, w1, w2, w3, 0.08), [(w0 + w1) / 2, (w2 + w3) / 2]), ...line("side", CAB_WINDOW, 0.03, true)] },
    { mat: "seam", parts: [...line("side", [[1.392, 1.83], [1.405, 1.6], [1.412, 1.025]], 0.01), ...line("side", [[1.215, 1.02], [1.7, 1.026], [2.735, 1.032]], 0.01), ...line("side", [[1.36, 1.83], [1.285, 1.6], [1.23, 1.35], [1.208, 1.1], [1.2, 0.9], [1.206, 0.6]], 0.016)] },
    { mat: "white", parts: above(STRIPE, 3.3) },
    { mat: "sky", parts: above(SKY, 3.3) },
    { mat: "navy", parts: above(FIELD, 3.3) },
  ];
}
const skinTris = (): Tri[] => [...hoodTris(), ...maskTris(), ...whiteTris(), ...lampTris()];

// ---------------------------------------------------------------------------
// the fittings

function details(m: MeshBuilder, X: At): void {
  const on = placer(X, skinTris()), e = Math.sign(X(0) - X(1));
  /** Triangles seen from ahead [z, y], or from the side s [d, y], laid on the nets. */
  const lay = (mat: string, view: View, tris: readonly Pt[], s: number, proud: number): void => m.facets(mat, tris.map((p) => on(view, p, s, proud)), view === "front" ? [e, 0.4, 0] : [0, 0, s]);
  const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("windscreen", () => {
    // the glass stood back in the mask, the ledge at its foot and its reveals; a sun blind's edge behind it
    const p = (q: Vec3, s: number): Vec3 => [X(q[0]), q[1], s * q[2]];
    const us = [0, 0.4, 0.75, 1], fs = [0, 0.16, 0.56, 0.62, 1];
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < fs.length; i++) for (let k = 0; k + 1 < us.length; k++) {
        const a = p(screen(fs[i]!, us[k]!), s), b = p(screen(fs[i]!, us[k + 1]!), s), c = p(screen(fs[i + 1]!, us[k + 1]!), s), d = p(screen(fs[i + 1]!, us[k]!), s);
        m.facets(i === 2 ? "blind" : i === 0 ? "screenLow" : "screen", [a, b, c, a, c, d], [e, 0.6, 0]);
      }
      const cols = [0, 1, 2, 3], foot = (c: number): Vec3 => p(screen(0, maskZ(4)[c]! / maskZ(4)[3]!), s), head = (c: number): Vec3 => p(screen(1, maskZ(8)[c]! / maskZ(8)[3]!), s);
      for (const c of cols.slice(0, 3)) {
        const a = p(maskAt(4, c), s), b = p(maskAt(4, c + 1), s);
        m.facets("ledge", [a, b, foot(c + 1), a, foot(c + 1), foot(c)], [e * 0.3, 1, 0]);
        const q = p(maskAt(8, c), s), r = p(maskAt(8, c + 1), s);
        m.facets("frameBlack", [q, r, head(c + 1), q, head(c + 1), head(c)], [e * 0.6, -1, 0]);
      }
      const ts = MASK_T.filter((t) => t >= 4 && t <= 8);
      for (let i = 0; i + 1 < ts.length; i++) {
        const a = p(maskAt(ts[i]!, 3), s), b = p(maskAt(ts[i + 1]!, 3), s), f = (t: number): Vec3 => p(screen((t - 4) / 4, 1), s);
        m.facets("frameBlack", [a, b, f(ts[i + 1]!), a, f(ts[i + 1]!), f(ts[i]!)], [0.2 * e, 0, -s]);
      }
    }
  });
  m.scope("wipers", () => {
    const at = (z: number, f: number, o: number): Vec3 => { const q = screen(f, Math.abs(z) / (0.585 + 0.075 * f)); return [X(q[0] - o), q[1] + o * 0.5, e * z]; };
    for (const [root, elbow, foot, tip] of [[0.31, 0.47, 0.52, 0.6], [-0.4, -0.45, -0.47, -0.4]] as const) {
      m.rod("rubber", at(root, 0.0, 0.03), at(elbow, 0.46, 0.05), 0.012, 5);
      m.rod("rubber", at(root + 0.05, 0.0, 0.03), at(elbow + 0.02, 0.46, 0.05), 0.008, 4);
      m.rod("rubber", at(foot, 0.06, 0.022), at(tip, 0.86, 0.022), 0.013, 4);
    }
  });
  m.scope("mask panels", () => {
    // the covers' joints on the black round the number, the two flaps beside the panel
    lay("slot", "front", bars([[[-0.63, 2.262], [-0.12, 2.262]], [[0.12, 2.262], [0.63, 2.262]]], 0.016), 1, 0.007);
    lay("groove", "front", bars([[[-0.67, 2.045], [0.67, 2.045]]], 0.009), 1, 0.006);
    for (const s of [1, -1]) lay("groove", "front", bars([rect(0.535, 0.655, 1.72, 1.95).map((q): Pt => [s * q[0], q[1]])], 0.008, true), 1, 0.006);
  });
  m.scope("emblem", () => {
    // read from ahead: the viewer's left is +Z where the car looks along +X
    lay("logoWhite", "front", bars(CD_MARK, CD_STROKE).map((p): Pt => [-e * p[0] * 0.72, 1.845 + p[1] * 0.72]), 1, 0.008);
    lay("logoWhite", "front", strokeText(NUMBER, 0, 0, 0.092, 0.052, 0.0135, false, 0.02).map((t): Pt => [e * (0.285 - t[0]), 2.1 + t[1]]), 1, 0.008);
  });
  m.scope("display text", () => {
    // the photographed destination, S81 Okrisky, in the display's red dots
    const text = "S81 OKRISKY", h = 0.155, w = 0.077, g = 0.026, x0 = 0.545;
    const at = (t: Pt): Pt => [e * (x0 - t[0]), 3.3 + t[1]];
    lay("displayLit", "front", strokeText(text, 0, 0, h, w, g, false, 0.02).map(at), 1, 0.008);
    // the hook and acute accents over R, I and S
    for (const [k, p] of [[6, [[0.018, 0.2], [0.038, 0.178], [0.058, 0.2]]], [7, [[0.03, 0.176], [0.05, 0.2]]], [8, [[0.018, 0.2], [0.038, 0.178], [0.058, 0.2]]]] as ReadonlyArray<readonly [number, Pt[]]>) lay("displayLit", "front", bars([p.map((q): Pt => [k * (w + g) + q[0], q[1]])], 0.014).map(at), 1, 0.008);
  });
  m.scope("roof lamp", () => {
    // the round headlight under glass on the mask's top, over the display
    const t = 10.9, c = mask(t, 0), f = mask(t + 0.3, 0), slope = (f[1] - c[1]) / (f[0] - c[0]), k = 1 / Math.hypot(1, slope);
    const disc = (mat: string, r: number, o: number, z0: number): void => {
      const pts: Vec3[] = [], ring = ngon(16, r, 0, 0, 0);
      const at = (p: Pt): Vec3 => [X(c[0] + p[1] * k - o * slope * k), c[1] + p[1] * slope * k + o * k, e * z0 + p[0]];
      for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; pts.push(at([0, 0]), at([a[0], a[1]]), at([b[0], b[1]])); }
      m.facets(mat, pts, [e * 0.6, 1, 0]);
    };
    disc("lampRing", 0.128, 0.012, 0);
    disc("lampGlass", 0.115, 0.016, 0);
    disc("lampHead", 0.062, 0.021, 0.035);
  });
  m.scope("grille", () => {
    // under the lip between the lamps: a dark face leaning forward, five bright-edged ribs, the maker's sail
    const at = (z: number, f: number, o = 0): Vec3 => {
      const u = z / 0.645, a: Vec3 = [0.61 + 0.122 * u * u, 1.39 + 0.02 * u * u, z], l = lipPoint(z / 0.681);
      return [X(a[0] + (l[0] - a[0]) * f - o), a[1] + (l[1] - a[1]) * f, z];
    };
    const zs = [0, 0.22, 0.44, 0.645];
    const strip = (mat: string, f0: number, o0: number, f1: number, o1: number, n: Vec3): void => {
      const pts: Vec3[] = [];
      for (const s of [1, -1]) for (let i = 0; i + 1 < zs.length; i++) { const p = (z: number, f: number, o: number): Vec3 => { const q = at(z, f, o); return [q[0], q[1], s * q[2]]; }; pts.push(p(zs[i]!, f0, o0), p(zs[i + 1]!, f0, o0), p(zs[i + 1]!, f1, o1), p(zs[i]!, f0, o0), p(zs[i + 1]!, f1, o1), p(zs[i]!, f1, o1)); }
      m.facets(mat, pts, n);
    };
    strip("grilleDark", 0, 0, 1, 0, [e, 0.1, 0]);
    for (let k = 0; k < 6; k++) {
      const f = 0.09 + k * 0.145;
      strip("slat", f, 0.028, f + 0.05, 0.028, [e, 0, 0]);
      strip("grilleDark", f + 0.05, 0.028, f + 0.09, 0.0, [e * 0.3, 1, 0]);
    }
    cube("grilleDark", 0.585, 0.64, 1.455, 1.545, -0.09, 0.09);
    m.facets("lampRing", bars([[[-0.06, 1.478], [0.06, 1.478], [0.03, 1.505], [-0.02, 1.52], [-0.06, 1.522], [-0.06, 1.478]]], 0.008).map((q): Vec3 => [X(0.581), q[1], -e * q[0]]), [e, 0, 0]);
  });
  m.scope("hood seam", () => {
    // the joint across the hood's flanks from the mask to the cheek's tip
    for (const s of [1, -1]) {
      const pts: Vec3[] = [], at = (v: number, o: number): Vec3 => { const q = hood(3 + (1 - v) * 1.75 + o, v), r = 0.004; return [X(q[0] - r), q[1] + r, s * (q[2] + r)]; };
      for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; pts.push(at(a, 0), at(b, 0), at(b, 0.05), at(a, 0), at(b, 0.05), at(a, 0.05)); }
      m.facets("groove", pts, [e, 0.5, s]);
    }
  });
  m.scope("cab signs", () => {
    for (const s of [1, -1]) {
      lay("signGreen", "side", fan(rect(3.15, 3.3, 1.885, 2.035)), s, 0.005);
      lay("logoWhite", "side", [...fan(rect(3.208, 3.242, 1.905, 2.015)), ...fan(rect(3.17, 3.28, 1.943, 1.977))], s, 0.009);
      // the maker's name by the seam, the socket box and its plates low on the cheek
      lay("navy", "side", bars([[[0, 0.05], [0, 0.1], [0.12, 0.095], [0.2, 0.07], [0.235, 0.045]]], 0.007).map((p): Pt => [3.59 - p[0], 1.05 + p[1]]), s, 0.005);
      lay("navy", "side", strokeText("Pesa", 0, 0, 0.045, 0.038, 0.012, false, 0.009).map((t): Pt => [(s * e > 0 ? 3.58 : 3.39) - s * e * t[0], 1.075 + t[1]]), s, 0.005);
      lay("slot", "side", fan(rounded(2.27, 2.56, 0.745, 0.955, 0.02)), s, 0.006);
      for (const [d, y, mat] of [[2.33, 0.8, "logoWhite"], [2.41, 0.8, "logoWhite"], [2.41, 0.87, "cockYellow"], [2.5, 0.83, "underGrey"]] as const) lay(mat, "side", fan(ellipse([d, y], [0.026, 0.026], 6)), s, 0.01);
      lay("signGreen", "side", fan(rect(2.155, 2.235, 0.845, 0.885)), s, 0.006);
      lay("couplerRed", "side", fan(rect(2.06, 2.14, 0.845, 0.885)), s, 0.006);
    }
  });
}

/** The recess, the coupler in it, the pads' frames and the plough. */
function front(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const e = Math.sign(X(0) - X(1));
  const face = (mat: string, pts: readonly Vec3[], n: Vec3): void => m.facets(mat, pts.map((p): Vec3 => [X(p[0]), p[1], p[2]]), n);
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => face(mat, [a, b, c, a, c, d], n);
  m.scope("recess", () => {
    const back = 1.05, z = 0.64, foot = curve(BUMPER_FOOT), head = curve(BUMPER_TOP), rim = curve(BELT);
    quad("recess", [back, 0.7, -z], [back, 0.7, z], [back, 1.32, z], [back, 1.32, -z], [e, 0, 0]);
    for (const s of [1, -1]) {
      for (const t of [0, 1]) {
        const a = foot(t), b = foot(t + 1), c = head(t), d = head(t + 1), at = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
        quad("recess", at(a), at(b), [back, 0.7, s * b[2]], [back, 0.7, s * a[2]], [0, 1, 0]);
        quad("recess", at(c), at(d), [back, 1.32, s * d[2]], [back, 1.32, s * c[2]], [0, -1, 0]);
      }
      const a = foot(2), b = rim(2), c = head(2);
      // the white reveal, then the dark inside
      face("white", [[a[0], a[1], s * z], [b[0], b[1], s * z], [0.7, b[1], s * z], [a[0], a[1], s * z], [0.7, b[1], s * z], [0.7, a[1] - 0.003, s * z], [b[0], b[1], s * z], [c[0], c[1], s * z], [0.7, c[1] + 0.004, s * z], [b[0], b[1], s * z], [0.7, c[1] + 0.004, s * z], [0.7, b[1], s * z]], [0, 0, -s]);
      quad("recess", [0.7, 0.717, s * z], [back, 0.7, s * z], [back, 1.32, s * z], [0.7, 1.304, s * z], [0, 0, -s]);
    }
    // the red and the yellow cock, the pipe across, the hoses
    for (const [mat, w] of [["couplerRed", 0.43], ["cockYellow", -0.42]] as const) { cube(mat, 0.62, 0.66, 1.205, 1.245, e * w - 0.07, e * w + 0.07); m.rod("couplerSteel", [X(0.64), 1.225, e * w], [X(1.0), 1.225, e * w], 0.022, 6); }
    m.rod("couplerSteel", [X(0.8), 0.76, -0.6], [X(0.8), 0.76, 0.6], 0.025, 6);
    for (const s of [1, -1]) {
      const h: Vec3[] = [[X(1.0), 1.12, s * 0.5], [X(0.78), 0.98, s * 0.5], [X(0.55), 0.92, s * 0.42], [X(0.3), 0.96, s * 0.34]];
      for (let i = 0; i + 1 < h.length; i++) m.rod("rubber", h[i]!, h[i + 1]!, 0.024, 6);
    }
  });
  m.scope("pads", () => {
    // the pads' own thickness: black blocks a finger proud of the front, a white rim on their outer side
    for (const s of [1, -1]) {
      cube("pad", 0.565, 0.64, 0.8, 1.17, ...side(s, 0.765, 0.972));
      const p = (d: number, y: number, z: number): Vec3 => [d, y, s * z];
      quad("white", p(0.556, 0.79, 0.976), p(0.556, 1.18, 0.976), p(0.57, 1.18, 1.006), p(0.57, 0.79, 1.006), [e, 0, 0]);
      quad("white", p(0.57, 0.79, 1.006), p(0.57, 1.18, 1.006), p(0.76, 1.19, 1.085), p(0.74, 0.8, 1.075), [e * 0.5, 0, s]);
      quad("white", p(0.556, 0.79, 0.976), p(0.556, 1.18, 0.976), p(0.64, 1.18, 0.976), p(0.64, 0.79, 0.976), [0, 0, -s]);
      face("white", [p(0.556, 1.18, 0.976), p(0.57, 1.18, 1.006), p(0.76, 1.19, 1.085), p(0.556, 1.18, 0.976), p(0.76, 1.19, 1.085), p(0.66, 1.185, 0.976)], [0, 1, 0]);
      face("white", [p(0.556, 0.79, 0.976), p(0.57, 0.79, 1.006), p(0.74, 0.8, 1.075), p(0.556, 0.79, 0.976), p(0.74, 0.8, 1.075), p(0.64, 0.79, 0.976)], [0, -1, 0]);
    }
  });
  m.scope("coupler", () => {
    // the Scharfenberg head on its shank: a grey plate with the cone and the funnel, the electric contacts' silver box over it
    const zc = e * -0.02, yc = 0.99, plate: Array<[number, number]> = [[-0.24, 0.92], [-0.18, 0.86], [0.18, 0.86], [0.24, 0.92], [0.24, 1.06], [0.17, 1.12], [-0.17, 1.12], [-0.24, 1.06]].map(([z, y]): [number, number] => [zc + z!, y!]);
    m.sweep("couplerGrey", "x", plate, Math.min(X(0.05), X(0.2)), plate, Math.max(X(0.05), X(0.2)));
    const neck = ngon(8, 0.12, 0, zc, yc).map((p): [number, number] => [p[0], p[1]]);
    m.sweep("couplerDark", "x", neck, Math.min(X(0.2), X(1.04)), neck, Math.max(X(0.2), X(1.04)));
    cube("couplerDark", 0.34, 0.62, 0.86, 1.13, zc - 0.2, zc + 0.2);
    // a disc or a cone on the plate, its middle at d
    const round = (mat: string, z: number, r: number, d0: number, d: number, n: number): void => {
      const c = ngon(n, r, 0, 0, 0), pts: Vec3[] = [];
      for (let i = 0; i < c.length; i++) { const a = c[i]!, b = c[(i + 1) % c.length]!; pts.push([X(d), yc, z], [X(d0), yc + a[1], z + a[0]], [X(d0), yc + b[1], z + b[0]]); }
      m.facets(mat, pts, [e, 0, 0]);
    };
    round("couplerDark", zc + e * 0.12, 0.105, 0.046, 0.044, 12);
    round("caseGrey", zc + e * 0.12, 0.08, 0.042, 0.0, 10);
    round("slot", zc - e * 0.125, 0.105, 0.046, 0.044, 12);
    cube("couplerSteel", 0.12, 0.4, 1.13, 1.25, zc - 0.2, zc + 0.2);
    for (const z of [-0.12, 0.12]) m.facets("cockYellow", [[0, 1.15], [0.09, 1.15], [0.045, 1.225]].map((p): Vec3 => [X(0.116), p[1]!, zc + z - 0.045 + p[0]!]), [e, 0, 0]);
    cube("signBlue", 0.112, 0.12, 1.165, 1.215, zc - 0.035, zc + 0.035);
    m.rod("couplerSteel", [X(0.12), yc, zc + e * 0.24], [X(0.12), yc, zc + e * 0.32], 0.045, 7);
    // the uncoupling bar hanging from it
    m.rod("couplerDark", [X(0.08), 0.87, zc - e * 0.02], [X(0.16), 0.66, zc - e * 0.3], 0.016, 6);
  });
  m.scope("plough", () => {
    // the navy plough under the front, set back and swept round to its outer ends, the yellow foot rising there
    const row = (y0: number, y1: number, o: number): readonly Vec3[] => PLOUGH.map(([d, z], i): Vec3 => { const f = Math.max(0, (i - 3) / 3); return [d + o, y0 + (y1 - y0) * f, z]; });
    const top = row(0.64, 0.68, 0), mid = row(0.32, 0.42, 0), foot = row(0.215, 0.33, 0), back = row(0.215, 0.33, 0.07);
    const band = (mat: string, a: readonly Vec3[], b: readonly Vec3[], n: (p: Pt) => Vec3): void => {
      for (const s of [1, -1]) for (let i = 0; i + 1 < a.length; i++) { const at = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]], g = PLOUGH[i]!, h = PLOUGH[i + 1]!, k = n([h[1] - g[1], h[0] - g[0]]); quad(mat, at(a[i]!), at(a[i + 1]!), at(b[i + 1]!), at(b[i]!), [e * k[0], k[1], s * k[2]]); }
    };
    const out = (p: Pt): Vec3 => [p[0], 0, p[1]], inn = (p: Pt): Vec3 => [-p[0], 0, -p[1]], down = (): Vec3 => [0, -1, 0];
    band("navy", mid, top, out);
    band("yellow", foot, mid, out);
    band("yellow", back, foot, down);
    band("under", back, top.map((p): Vec3 => [p[0] + 0.07, p[1], p[2]]), inn);
    for (const s of [1, -1]) { const k = PLOUGH.length - 1, at = (p: Vec3, o = 0): Vec3 => [p[0] + o, p[1], s * p[2]]; quad("navy", at(top[k]!), at(top[k]!, 0.07), at(back[k]!), at(foot[k]!), [-e * 0.3, 0, s]); }
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const z = 0.13 + i * 0.25, k = PLOUGH.findIndex((p) => p[1] >= z), a = PLOUGH[k - 1]!, b = PLOUGH[k]!, d = a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); m.facets("couplerSteel", ellipse([z, 0.43], [0.015, 0.015], 4).flatMap((p, j, c): Vec3[] => { const q = c[(j + 1) % c.length]!; return [[X(d - 0.004), 0.43, s * z], [X(d - 0.004), p[1], s * p[0]], [X(d - 0.004), q[1], s * q[0]]]; }), [e, 0, 0]); }
  });
  m.scope("floor", () => {
    // no daylight under the cab: the ceiling over the plough and the first wheels, the bulkhead ahead of them, the white's own inside
    cube("under", 1.05, 1.9, 0.66, 0.7, -1.18, 1.18);
    cube("under", 1.9, 2.62, 0.73, 0.77, -1.25, 1.25);
    cube("under", 2.62, 2.72, 0.62, 1.03, -1.3, 1.3);
    cube("under", 2.72, JOIN - 0.02, 1.03, 1.07, -1.37, 1.37);
    for (const s of [1, -1]) {
      const p = (d: number, y: number, z: number): Vec3 => [d, y, s * z];
      quad("white", p(2.604, 0.699, 1.33), p(2.662, 0.835, 1.365), p(2.72, 0.835, 1.29), p(2.62, 0.699, 1.29), [-e, 0, 0]);
      quad("white", p(2.662, 0.835, 1.365), p(2.737, 1.014, 1.392), p(2.72, 1.03, 1.29), p(2.72, 0.835, 1.29), [-e, 0, 0]);
    }
  });
}
/** The plough in plan, from its middle out [d, z]. */
const PLOUGH: readonly Pt[] = [[1.5, 0], [1.51, 0.25], [1.53, 0.48], [1.57, 0.68], [1.63, 0.84], [1.71, 0.98], [1.8, 1.06]];

/** The hood's tail: behind the seam it sinks from the crest to the roof deck under the first roof box. */
function tail(m: MeshBuilder, X: At): void {
  // the seam's section from the deck's edge up to the crown [y, z]
  const sec: Pt[] = [[3.36, 1.3], ...HOOD_V.slice(2, -1).map((v): Pt => { const p = hood(13, v); return [p[1], p[2]]; }), ...[4, 3, 2, 1, 0].map((c): Pt => { const p = maskAt(13, c); return [p[1], p[2]]; })];
  const deck = (z: number): number => BODY.S + (BODY.C - BODY.S) * (1 - Math.min(1, z / (BODY.W * BODY.lean)) ** 4) ** 0.25;
  const fall: ReadonlyArray<readonly [number, number]> = [[JOIN, 1], [4.0, 1.016], [4.4, 0.95], [4.75, 0.77], [5.1, 0.45], [5.5, -0.06]];
  const tris = net(fall.map((_, i) => i), sec.length, (i, r) => { const [d, f] = fall[i]!, [y, z] = sec[r]!, low = deck(z) - 0.012; return [d, r === 0 ? low - 0.04 : Math.max(low - 0.03, low + (y - low) * f), z]; }, true, () => "navy", false);
  paintNet(m, X, tris, [], 0);
}

/** The nose from the coupler to the seam behind the cab, X the place of d. */
export function drawFoxNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => paintNet(m, X, skinTris(), fieldsOf(), FRONT_END));
    m.scope("tail", () => tail(m, X));
    front(m, X);
    details(m, X);
  });
}
/** The class under the cab door's window, the first in the one car. */
export function cabClass(m: MeshBuilder, X: At, first: boolean): void {
  const on = placer(X, whiteTris()), e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.facets("logoWhite", strokeText(first ? "1" : "2", 0, 0, 0.115, 0.06, 0.01, false, 0.022).map((t): Vec3 => on("side", [3.225 - s * e * (t[0] - 0.032), 2.08 + t[1]], s, 0.006)), [0, 0, s]);
}
