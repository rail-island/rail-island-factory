// The nose of the SBB's RABe 501 "Giruno", from the coupler's cover to behind the cab door: one even
// slope from the windscreen to the tall round cover, the red front with its two slanted lamps, the black
// mask dipping over the ventilation slots, the even red band running up beside the windscreen on to the
// roof's edge, the cab's side window and door. See docs/models/switzerland-trains.md, "Giruno".
//
// Measured with cameras fitted together to seven photographs (assets/sbb-giruno/SOURCES.md): 30 points,
// most of them within 2 px of 1280 px pictures. The surface's tables are fitted to 19 of those points
// (within 25 mm) and to the outline of four photographs; the paint's edges are traced in three and agree
// within 20 mm. d metres run back from the coupling plane (the cover's front stands at 0.05), y up from
// the rail, z out from the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { edgeAt } from "./seriesCab.ts";
import { ARROWS } from "./sbbIcnNose.ts";
import { type At, beyond, convex, type Field, line, OPEN, type Part, paintSkin, placer, size, smooth, star, type Tri, type View } from "./sbbGirunoSkin.ts";

/** The cars' section: half width, the widest height at the window band's foot, the roof slope's foot, the white side's foot, the skirt's foot. */
export const BODY = { W: 1.45, Y: 1.68, S: 3.32, lean: 0.969, A: 1.08, B: 0.42, wa: 0.952, wl: 0.897 } as const;
/** The roof over the sides, [height, half width]: the white slope, the red stripe between the third and the fourth point, the dark roof. */
export const ROOF: readonly Pt[] = [[BODY.S, BODY.W * BODY.lean], [3.46, 1.35], [3.6, 1.245], [3.8, 1.08], [4.0, 0.86], [4.13, 0.58], [4.2, 0]];
/** Where the nose ends: between the cab door and the window band. */
export const JOIN = 6.2;
/** The leading bogie's centre: its wheels stand 4.51 and 7.19 m behind the nose. */
export const NOSE_BOGIE = 5.85;
/** The body's half width on its flat sides at height y. */
export const sideZ = (y: number): number => edgeAt([[BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean]], y);

// ---------------------------------------------------------------------------
// the surface: d, u round the section - 0 the crown, 1 the shoulder, 2 the widest height, 3 the lower
// edge, 4 the centre line below

const START = 0.05, TIP = 1.0;
/** The centre line's top: the cover's round front, then one slope of 38 degrees to the windscreen's head, the roof's curve. */
export const TOP = smooth([[START, TIP], [0.08, 1.2], [0.14, 1.373], [0.25, 1.562], [0.4, 1.735], [0.64, 1.945], [1.0, 2.248], [1.4, 2.54], [1.9, 2.88], [2.5, 3.255], [3.1, 3.6], [3.8, 3.93], [4.6, 4.13], [5.4, 4.19], [JOIN, 4.2]]);
const BOTTOM = smooth([[START, TIP], [0.08, 0.79], [0.14, 0.66], [0.25, 0.56], [0.45, 0.505], [0.8, 0.497], [1.4, 0.53], [JOIN, 0.53]]);
export const HALF = smooth([[START, 0], [0.08, 0.313], [0.14, 0.545], [0.25, 0.725], [0.4, 0.835], [0.56, 0.925], [0.8, 1.045], [1.2, 1.192], [1.85, 1.33], [2.7, 1.425], [3.8, 1.462], [4.6, 1.455], [JOIN, BODY.W]]);
const WAIST = smooth([[START, TIP], [0.5, 1.02], [1.5, 1.252], [2.5, 1.491], [3.8, 1.623], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[START, TIP], [0.25, 1.204], [0.56, 1.462], [1.0, 1.853], [1.5, 2.209], [2.2, 2.6], [3.0, 2.938], [4.0, 3.186], [5.0, 3.294], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder and below the waist. */
const CREST = smooth([[START, 2.2], [0.3, 2.99], [2, 3], [3.2, 2.8], [4.5, 2.6], [JOIN, 2.6]]);
const BELLY = smooth([[START, 2.2], [0.3, 2.85], [1, 3], [2, 3.2], [JOIN, 3.4]]);
const LEAN = smooth([[START, 0.973], [1, 0.962], [2, 0.95], [3, 0.953], [4, 0.962], [JOIN, BODY.lean]]);
const ease = (d: number, a: number, b: number): number => { const t = Math.max(0, Math.min(1, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The columns of the roof's folds: u of each point of ROOF. */
const FOLD_U: readonly number[] = [1, 0.88, 0.76, 0.6, 0.42, 0.25, 0];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    const p: Pt = [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q], k = ease(d, 3.9, JOIN);
    if (k <= 0) return p;
    // the round nose turning into the cars' folded roof
    let i = 0;
    while (i + 2 < FOLD_U.length && u < FOLD_U[i + 1]!) i++;
    const r0 = ROOF[i]!, r1 = ROOF[i + 1]!, t = (FOLD_U[i]! - u) / (FOLD_U[i]! - FOLD_U[i + 1]!);
    const y = r0[0] + (r1[0] - r0[0]) * t, z = r0[1] + (r1[1] - r0[1]) * t;
    return [p[0] + (y - p[0]) * k, p[1] + (z - p[1]) * k];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const n = 2 / BELLY(d), y = WAIST(d), y0 = BOTTOM(d), k = ease(d, 0.9, 3.0), b = ((u - 2) * Math.PI) / 4;
  // round the chin to the centre line at the front, straight down the sides to the skirt's foot behind it
  const round: Pt = [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
  const v = Math.min(1, u - 2), open: Pt = [y + (BODY.B - y) * v, u <= 3 ? w * (1 + (BODY.wl - 1) * v) : w * BODY.wl * (4 - u)];
  return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

/** Where the dark skirt under the cab ends ahead of the leading bogie. */
const SKIRT_END = 3.5;
const ROWS: readonly number[] = [START, 0.06, 0.08, 0.11, 0.15, 0.2, 0.26, 0.33, 0.42, 0.53, 0.66, 0.82, 1.0, 1.2, 1.45, 1.7, 2.0, 2.35, 2.75, 3.1, SKIRT_END, 4.1, 4.9, JOIN];
const COLUMNS: readonly number[] = [0, 0.13, 0.25, 0.34, 0.42, 0.51, 0.6, 0.68, 0.76, 0.88, 1, 1.4, 1.75, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.3, 4];

// ---------------------------------------------------------------------------
// the paint's outlines

/** The cap's lower edge on the cover, seen from ahead [z, y]: flat in the middle, rising to the corners. */
export const CAP: readonly Pt[] = [[0, 1.265], [0.25, 1.27], [0.43, 1.292], [0.53, 1.325], [0.64, 1.39], [0.77, 1.51], [0.86, 1.625], [0.9, 1.69]];
/** The red's lower edge behind it [d, y], one line past the lamp and the cab window on to the stripe along the roof. */
export const RED_LOW: readonly Pt[] = [[0.53, 1.63], [0.65, 1.71], [0.79, 1.8], [1.0, 1.96], [1.27, 2.165], [1.52, 2.33], [1.85, 2.53], [2.15, 2.72], [2.5, 2.94], [2.85, 3.16], [3.28, 3.365], [3.73, 3.49], [4.3, 3.565], [5.0, 3.592], [9, 3.6]];
/** The mask's and the dark roof's edge inside the red band, from above [z, d]. */
export const MASK: readonly Pt[] = [[0, 1.15], [0.2, 1.152], [0.45, 1.215], [0.66, 1.32], [0.86, 1.46], [0.95, 1.66], [1.02, 2.0], [1.05, 2.4], [1.08, 2.94], [1.115, 3.35], [1.15, 3.7], [1.145, 4.3], [1.11, 5.2], [ROOF[3]![1], JOIN]];
/** The windscreen's frame and its clear glass, from above [z, d]. */
export const FRAME: readonly Pt[] = [[0, 1.5], [0.39, 1.555], [0.7, 1.645], [0.885, 1.76], [0.95, 2.1], [0.98, 2.45], [0.98, 2.85], [0.94, 3.3], [0.85, 3.29], [0.6, 3.245], [0, 3.2]];
const PANE: readonly Pt[] = [[0, 1.65], [0.3, 1.665], [0.6, 1.725], [0.82, 1.85], [0.865, 2.15], [0.885, 2.5], [0.88, 2.85], [0.85, 3.13], [0.55, 3.1], [0, 3.06]];
/** Where the black mask gives way to the dark blue roof. */
const SCREEN_TOP = 3.33;
/** A lamp [z, d] from above: a slanted parallelogram beside the bonnet, its long sides rising toward the windscreen's corner. */
export const LAMP: readonly Pt[] = [[1.14, 1.32], [1.125, 1.335], [1.09, 1.315], [0.83, 1.12], [0.795, 1.05], [0.63, 0.65], [0.635, 0.615], [0.67, 0.6], [0.91, 0.69], [0.95, 0.74]];
/** Its two fields of lights: white over red. */
const HEAD: readonly Pt[] = [[1.05, 1.1], [0.895, 0.98], [0.835, 0.81], [0.995, 0.91]], TAIL: readonly Pt[] = [[0.965, 0.86], [0.82, 0.775], [0.785, 0.68], [0.915, 0.75]];
/** The bonnet's slotted hatch [z, d], half of it, and the bonnet's own joint out to the mask's corner. */
const HATCH: readonly Pt[] = [[0.285, 1.175], [0.18, 0.76], [0, 0.755]], BONNET: readonly Pt[] = [[0.83, 1.44], [0.71, 0.945], [0.57, 0.56]];
/** The joint round the cover: over it from above [z, d], down its side [d, y]. */
const COVER_TOP: readonly Pt[] = [[0, 0.525], [0.34, 0.53], [0.56, 0.548], [0.7, 0.562], [0.79, 0.565], [0.845, 0.552], [0.875, 0.53]], COVER_SIDE: readonly Pt[] = [[0.533, 1.56], [0.525, 1.3], [0.505, 0.98], [0.51, 0.79], [0.58, 0.65], [0.7, 0.53], [0.74, 0.4]];
/** The curved joint behind the lamps: over the red band [z, d], down the white side [d, y]. */
const FLANK_TOP: readonly Pt[] = [[0.86, 1.46], [1.01, 1.49], [1.12, 1.5], [1.195, 1.52]], FLANK_SIDE: readonly Pt[] = [[1.52, 2.33], [1.62, 2.1], [1.7, 1.9], [1.76, 1.7], [1.81, 1.45], [1.84, 1.19], [1.97, 0.91], [2.0, 0.8]];
/** The joint along the nose's lower edge, up to the cab door's slanting one [d, y]; round the cover seen from ahead [z, y]. */
const LOW_SIDE: readonly Pt[] = [[0.505, 0.793], [0.77, 0.85], [1.08, 0.95], [1.43, 1.06], [1.84, 1.185], [2.7, 1.34], [3.8, 1.43]], LOW_FRONT: readonly Pt[] = [[0, 0.75], [0.47, 0.765], [0.71, 0.78], [0.89, 0.793]];
const CAB_JOINT: readonly Pt[] = [[3.52, 1.08], [3.8, 1.43], [3.93, 1.67], [4.08, 2.13], [4.28, 2.6], [4.45, 3.0], [4.545, 3.34], [4.47, 3.58]];
/** The white's foot over the dark skirt [d, y], falling to the chin. */
export const FOOT: readonly Pt[] = [[1.3, 0.3], [1.42, 0.53], [1.57, 0.7], [1.97, 0.9], [2.36, 0.985], [2.9, 1.045], [3.6, 1.07], [4.4, BODY.A], [9, BODY.A]];
/** The cab's side window [d, y], narrower at its foot. */
export const CAB_WINDOW: readonly Pt[] = [[4.21, 3.185], [4.255, 3.13], [4.08, 2.68], [4.02, 2.63], [3.49, 2.625], [3.44, 2.68], [3.4, 3.05], [3.44, 3.105]];
const CAB_PANE: readonly Pt[] = [[4.17, 3.135], [4.185, 3.1], [4.03, 2.71], [3.99, 2.68], [3.52, 2.675], [3.495, 2.71], [3.46, 3.02], [3.485, 3.06]];
/** The hatch behind the curved joint [d, y]. */
const SIDE_HATCH: readonly Pt[] = [[2.74, 1.35], [3.01, 1.84], [3.75, 1.895], [3.81, 1.86], [3.61, 1.43]];
/** The cab door's leaf [d, y]; its handrails stand at either side of it. */
export const CAB_DOOR = { d: [4.95, 5.82], y: [1.28, 2.66] } as const;
const CAB_LEAF: readonly Pt[] = [[5.06, 3.1], [5.09, 1.13], [5.7, 1.13], [5.7, 3.1]];
const ROOF_LAMP: readonly Pt[] = [[0, 3.42], [0.15, 3.43], [0.21, 4.05], [0, 4.05]];
const EMBLEM_Y = 1.96;
/** The bolts of the front's panels, seen from the side [d, y]. */
const BOLTS: readonly Pt[] = [[1.53, 2.13], [1.665, 1.72], [1.755, 1.25], [0.64, 1.61], [0.615, 1.25], [0.6, 0.89]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const rect = (z0: number, z1: number, d0: number, d1: number): Part => convex("top", [[z0, d0], [z1, d0], [z1, d1], [z0, d1]]);
  const under = (table: readonly Pt[], limit: number): Part[] => table.slice(1).map((b, i): Part => { const a = table[i]!; return convex("top", [[0, a[1]], a, b, [0, b[1]]].map((q): Pt => [q[0]!, Math.min(q[1]!, limit)])); }).filter((q) => new Set(q.poly.map((p) => p[1])).size > 1);
  const slots: Part[] = [];
  for (let i = 0; i < 5; i++) { const d = 0.81 + i * 0.036; slots.push(rect(0, 0.052, d, d + 0.017)); if (i > 0) slots.push(rect(0.082 + i * 0.006, 0.152 + i * 0.011, d, d + 0.017)); }
  return [
    { mat: OPEN, parts: [convex("side", [[SKIRT_END, -1], [9, -1], [9, BODY.A], [4.4, BODY.A], [3.6, 1.07], [SKIRT_END, 1.067]])] },
    { mat: "screenGlass", parts: star("top", PANE, [0.4, 2.4]) },
    { mat: "maskSeam", parts: [...line("top", FRAME, 0.018), ...line("top", [[0.31, 1.545], [0.288, 1.195]], 0.012)] },
    { mat: "roofLampGlass", parts: star("top", ROOF_LAMP, [0.09, 3.75]) },
    { mat: "slotDark", parts: slots },
    { mat: "mask", parts: under(MASK, SCREEN_TOP) },
    { mat: "roofCap", parts: under(MASK, 99) },
    { mat: "chrome", parts: ARROWS.map((p) => convex("front", p.map((q): Pt => [q[0] * 0.7, q[1] * 0.52 + EMBLEM_Y]))) },
    { mat: "lampPod", parts: star("top", LAMP, [0.88, 0.95]) },
    { mat: "coverJoint", parts: [...line("top", COVER_TOP, 0.02), ...line("side", COVER_SIDE, 0.022)] },
    { mat: "lampRim", parts: line("top", LAMP, 0.028, true) },
    { mat: "redSeam", parts: [...line("top", HATCH, 0.009), ...line("top", BONNET, 0.009), ...line("top", FLANK_TOP, 0.012)] },
    { mat: "red", parts: [...beyond(RED_LOW, 9), ...CAP.slice(1).map((b, i): Part => { const a = CAP[i]!; return convex("front", [a, b, [b[0], 1.72], [a[0], 1.72]]); }), convex("front", [[0, 1.72], [0.9, 1.72], [0.9, 2.2], [0, 2.2]])] },
    { mat: "seam", parts: [...line("side", FLANK_SIDE, 0.012), ...line("side", LOW_SIDE, 0.013), ...line("front", LOW_FRONT, 0.013), ...line("side", CAB_JOINT, 0.014)] },
    { mat: "seamPale", parts: [...line("side", SIDE_HATCH, 0.012, true), ...line("side", CAB_LEAF, 0.012)] },
    { mat: "cabPaneGlass", parts: star("side", CAB_PANE) },
    { mat: "frameBlack", parts: star("side", CAB_WINDOW) },
    { mat: "skirt", parts: FOOT.slice(1).map((b, i): Part => { const a = FOOT[i]!; return convex("side", [a, b, [b[0], -1], [a[0], -1]]); }) },
  ];
}

/** The skin's own triangles on the +Z half. */
const SKIN: readonly Tri[] = (() => {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!;
    // over the leading bogie the sides stand open below
    if (u0 >= 3 && d0 >= SKIRT_END - 1e-6) continue;
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  return out;
})();

/** The black plough under the chin: [d, half width, foot]. */
const PLOUGH: ReadonlyArray<readonly [number, number, number]> = [[0.78, 0.5, 0.33], [1.15, 0.78, 0.23], [1.8, 1.0, 0.22], [2.6, 1.14, 0.22], [3.42, 1.2, 0.24]];

/** The leading bogie's bay under the cab: its ceiling, the wall closing the skirt ahead of it; and the plough under the chin. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), top = BODY.A - 0.004;
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  /** The skin's half width at (d, y) below its widest height. */
  const half = (d: number, y: number): number => { for (let u = 2; u < 3; u += 0.002) { const p = section(u, d); if (p[0] <= y) return p[1] - 0.003; } return section(3, d)[1] - 0.003; };
  m.scope("bogie bay", () => {
    const ds = [SKIRT_END, 4.4, JOIN + 0.02];
    for (let i = 0; i + 1 < ds.length; i++) {
      const [a, b] = [ds[i]!, ds[i + 1]!], za = half(Math.min(a, JOIN), top), zb = half(Math.min(b, JOIN), top);
      quad([X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, -za], [0, -1, 0]);
    }
    const x = X(SKIRT_END), y0 = BODY.B + 0.002, z0 = half(SKIRT_END, y0), z1 = half(SKIRT_END, top);
    quad([x, y0, z0], [x, top, z1], [x, top, -z1], [x, y0, -z0], [-e, 0, 0]);
  });
  m.scope("plough", () => {
    // [d, half width at its top, foot]: under the chin and back to the bogie, its sides drawn in to the foot
    const at = PLOUGH.map(([d, z, y]): Vec3[] => [[X(d), 0.62, z], [X(d), y, z - 0.09], [X(d), y, 0.09 - z], [X(d), 0.62, -z]]);
    for (let i = 0; i + 1 < at.length; i++) for (let k = 0; k < 3; k++) quad(at[i]![k]!, at[i + 1]![k]!, at[i + 1]![k + 1]!, at[i]![k + 1]!, k === 1 ? [0, -1, 0] : [0, -0.3, 1 - k]);
    quad(at[0]![0]!, at[0]![1]!, at[0]![2]!, at[0]![3]!, [e, 0, 0]);
    const last = at[at.length - 1]!;
    quad(last[0]!, last[1]!, last[2]!, last[3]!, [-e, 0, 0]);
  });
}

/** What stands on the skin: the lamps' lights, the bolts, the wiper, the coupler's opening, the cab door's rails, the camera, the maker's name. */
function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X, SKIN);
  const normal = (view: View, s: number): Vec3 => (view === "top" ? [e * 0.6, 1, 0] : view === "side" ? [0, 0, s] : [e, 0.2, 0]);
  const patch = (view: View, mat: string, s: number, poly: readonly Pt[], proud: number): void => {
    const at = poly.map((p) => on(view, p, s, proud)), tris: Vec3[] = [];
    for (let i = 1; i + 1 < at.length; i++) tris.push(at[0]!, at[i]!, at[i + 1]!);
    m.facets(mat, tris, normal(view, s));
  };
  const disc = (view: View, mat: string, s: number, c: Pt, r: number, proud: number, n = 6): void =>
    patch(view, mat, s, Array.from({ length: n }, (_, i): Pt => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)]), proud);
  m.scope("headlights", () => {
    for (const s of [1, -1]) for (const [mat, quad, nu, nv] of [["lampHead", HEAD, 6, 5], ["lampRed", TAIL, 5, 3]] as const) {
      for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
        const u = (i + 0.5) / nu, v = (k + 0.5) / nv, [a, b, c, d] = [quad[0]!, quad[1]!, quad[2]!, quad[3]!];
        const at = (j: 0 | 1): number => (a[j] * (1 - u) + b[j] * u) * (1 - v) + (d[j] * (1 - u) + c[j] * u) * v;
        disc("top", mat, s, [at(0), at(1)], 0.0125, 0.006, 5);
      }
    }
    for (const s of [1, -1]) for (const d of [3.56, 3.66]) disc("top", "lampHead", s, [0.06, d], 0.025, 0.006, 6);
  });
  m.scope("bolts", () => {
    for (const s of [1, -1]) {
      for (const c of BOLTS) disc("side", "bolt", s, c, 0.017, 0.004);
      disc("top", "chrome", s, [0.78, 1.585], 0.017, 0.005); disc("top", "chrome", s, [0.165, 0.795], 0.013, 0.005);
      for (const t of [0.2, 0.4, 0.6, 0.8]) disc("top", "bolt", s, [0.89 + 0.045 * t, 1.8 + 1.3 * t], 0.009, 0.004, 4);
    }
  });
  m.scope("wiper", () => {
    const at = (z: number, d: number, h: number): Vec3 => on("top", [z, d], 1, h);
    // the arm's bearing in the mask, its two rods, the blade over the glass
    m.rod("wiper", at(-0.08, 1.45, 0.005), at(-0.08, 1.45, 0.075), 0.055, 8);
    m.rod("wiper", at(-0.07, 1.46, 0.06), at(-0.42, 2.0, 0.07), 0.016, 5);
    m.rod("wiper", at(-0.42, 2.0, 0.07), at(-0.72, 2.4, 0.05), 0.014, 5);
    m.rod("wiper", at(-0.13, 1.44, 0.05), at(-0.74, 2.32, 0.05), 0.011, 5);
    m.rod("wiper", at(-0.55, 1.95, 0.025), at(-0.74, 2.4, 0.026), 0.014, 4);
    m.rod("wiper", at(-0.74, 2.4, 0.026), at(-0.75, 2.88, 0.025), 0.014, 4);
  });
  m.scope("coupler opening", () => {
    // off the centre line on the lower joint: a dark arch with the grey hook of the cover's release in it
    const arch: Pt[] = [[-0.195, 0.755], [-0.065, 0.755], [-0.065, 0.84], [-0.085, 0.872], [-0.13, 0.885], [-0.175, 0.872], [-0.195, 0.84]];
    // in small pieces, for the cover curves strongly here
    const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const split = (a: Pt, b: Pt, c: Pt, n: number): void => {
      if (n === 0) { patch("front", "slotDark", 1, [a, b, c], 0.008); return; }
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      split(a, ab, ca, n - 1); split(ab, b, bc, n - 1); split(ca, bc, c, n - 1); split(ab, bc, ca, n - 1);
    };
    for (let i = 0; i < arch.length; i++) split([-0.13, 0.81], arch[i]!, arch[(i + 1) % arch.length]!, 1);
    const x = X(0.075);
    m.rod("wiper", [x - e * 0.02, 0.83, -0.12], [X(0.026), 0.76, -0.075], 0.021, 6);
  });
  m.scope("cab door", () => {
    for (const s of [1, -1]) {
      for (const d of CAB_DOOR.d) {
        const [y0, y1] = CAB_DOOR.y;
        for (const [a, b] of [[y0 - 0.04, BODY.Y], [BODY.Y, 2.2], [2.2, y1 + 0.04]] as const) patch("side", "seam", s, [[d - 0.03, a], [d + 0.03, a], [d + 0.03, b], [d - 0.03, b]], 0.003);
        m.rod("chrome", on("side", [d, y0], s, 0.03), on("side", [d, BODY.Y], s, 0.03), 0.014, 5);
        m.rod("chrome", on("side", [d, BODY.Y], s, 0.03), on("side", [d, y1], s, 0.03), 0.014, 5);
      }
      patch("side", "frameDark", s, [[5.46, 1.78], [5.68, 1.78], [5.68, 1.93], [5.46, 1.93]], 0.004);
      patch("side", "chrome", s, [[5.49, 1.84], [5.65, 1.84], [5.65, 1.865], [5.49, 1.865]], 0.008);
      patch("side", "frameDark", s, [[5.3, 1.36], [5.56, 1.36], [5.56, 1.39], [5.3, 1.39]], 0.004);
      m.rod("gutter", on("side", [4.72, 3.155], s, 0.006), on("side", [5.92, 3.155], s, 0.006), 0.012, 4);
    }
  });
  m.scope("camera", () => {
    for (const s of [1, -1]) {
      const a = on("side", [4.64, 3.08], s, -0.01), b = on("side", [4.64, 3.08], s, 0.09);
      m.rod("chrome", a, b, 0.04, 8);
      m.rod("frameDark", [b[0] - e * 0.02, b[1], b[2] - s * 0.035], [b[0] + e * 0.075, b[1], b[2] - s * 0.035], 0.036, 8);
    }
  });
  m.scope("maker", () => {
    const [d0, d1] = [4.12, 4.7], text = "STADLER", pitch = (d1 - d0) / text.length;
    for (const s of [1, -1]) m.facets("letterBlack", strokeText(text, 0, 1.36, 0.068, pitch * 0.74, pitch * 0.26, false, 0.013).map((q): Vec3 => on("side", [s * e > 0 ? d1 - q[0]! : d0 + q[0]!, q[1]!], s, 0.004)), [0, 0, s]);
  });
}

/** Draws the nose; X the place of d metres behind the coupling plane. */
export function drawGirunoNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => paintSkin(m, X, SKIN, fieldsOf(), "white", { frontEnd: 0.95, topFrom: 1.25 }, WAIST));
    bay(m, X);
    details(m, X);
  });
}
