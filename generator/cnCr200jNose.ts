// The two noses of the CR200J, from the tip to the joint ahead of the machine room (or the saloon):
// the slab-sided first version of the green sets (CR200J-A: FXD1-J0009 and J0010, 2019) with its
// graphite chin, slanted glazed lamp clusters and visor; and the drum-bodied third version of the
// white sets (CR200J-C: FXD3-J0271 and FXD1-J0280, 2023), rounder and shorter, its deep green front
// running up beside the windscreen. See docs/models/china-units.md, "The CR200J's body".
//
// Measured with cameras fitted together to the photographs in assets/cr-cr200j/ (SOURCES.md): the
// green version on five of them (48 points), the white one on two (42 points), mostly within 2 px of
// 1280 px pictures, scaled on the 2.8 m wheelbase and the width. The paint's edges were followed on
// the fitted surface in at least two photographs each and agree within 5 cm. d metres run back from
// the tip, y up from the rail, z out from the centre line.
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import { facetMisses } from "./facetMiss.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";

type At = (d: number) => number;
export type Version = "A" | "C";

/** Where both noses end: the roof's joint ahead of the louvres. */
export const JOIN = 6.15;
/** The body's lower edge (measured 1.04 m on the coaches, 1.13 m on the power car). */
export const FOOT = 1.08;
/** The nose's crown at the joint; the power car's roof is 4.33 m, the coaches' 4.43 m high. */
export const JOIN_TOP = 4.315;

/** The bodies' section behind the nose: half width, the widest height, the shoulder, the lower fold and foot with their half widths, the shoulder's lean. */
export interface Section { W: number; Y: number; S: number; A: number; B: number; wa: number; wl: number; lean: number; roofPower: number; arc: number }
/** The slab body is 3.105 m wide; the drum body, really 3.36 m, is narrowed to 3.24 m so that its handrails stay in the 3.3 m gauge. */
export const SECTION: Record<Version, Section> = {
  A: { W: 1.5525, Y: 1.6, S: 3.68, A: 1.18, B: FOOT, wa: 1.5405, wl: 1.5325, lean: 0.995, roofPower: 2.4, arc: 8 },
  C: { W: 1.62, Y: 2.05, S: 3.68, A: 1.26, B: FOOT, wa: 1.51, wl: 1.475, lean: 0.965, roofPower: 2.4, arc: 8 },
};

/** A smooth (monotone cubic) curve through a table [x, v], held past its ends. */
function smooth(t: readonly Pt[]): (x: number) => number {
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
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i]! + (s3 - 2 * s2 + s) * h * m[i]! + (3 * s2 - 2 * s3) * vs[i + 1]! + (s3 - s2) * h * m[i + 1]!;
  };
}

// ---------------------------------------------------------------------------
// the surface: d behind the tip, u round the section - 0 the crown, 1 the shoulder, 2 the widest
// height, 3 the lower edge, 4 the centre line below

interface Form {
  top: readonly Pt[]; bottom: readonly Pt[]; half: readonly Pt[]; waist: readonly Pt[]; shoulder: readonly Pt[]; crest: readonly Pt[]; belly: readonly Pt[]; lean: readonly Pt[];
  /** The flanks' open lower edge by d, rising over the leading bogie, and the front wall of its bay. */
  edge: readonly Pt[]; bay: number;
  /** How far the flank draws in below the widest height: [metres below it, inset]; its first fold is the body's. */
  tuck: readonly Pt[];
}
const FORM: Record<Version, Form> = {
  A: {
    top: [[0, 1.02], [0.012, 1.13], [0.045, 1.23], [0.1, 1.33], [0.2, 1.42], [0.33, 1.5], [0.74, 1.7], [1.2, 2.03], [1.6, 2.35], [2, 2.75], [2.6, 3.2], [3.15, 3.52], [3.7, 3.79], [4.2, 3.995], [4.7, 4.14], [5.25, 4.25], [JOIN, JOIN_TOP]],
    bottom: [[0, 1.02], [0.012, 0.88], [0.045, 0.76], [0.12, 0.65], [0.25, 0.56], [0.45, 0.49], [0.8, 0.43], [1.5, 0.42], [JOIN, 0.42]],
    half: [[0, 0], [0.012, 0.24], [0.045, 0.42], [0.12, 0.59], [0.25, 0.74], [0.4, 0.84], [0.65, 0.95], [1.05, 1.1], [1.4, 1.22], [1.85, 1.35], [2.35, 1.44], [3, 1.505], [3.7, 1.545], [4.4, 1.5525], [JOIN, 1.5525]],
    waist: [[0, 1.02], [0.5, 1.1], [2, 1.4], [4, 1.6], [JOIN, 1.6]],
    shoulder: [[0, 1.02], [0.25, 1.12], [0.7, 1.3], [1.3, 1.5], [1.9, 1.8], [2.5, 2.2], [3, 2.6], [3.9, 3.1], [4.9, 3.52], [5.8, 3.68], [JOIN, 3.68]],
    crest: [[0, 2.6], [0.4, 4], [1, 4], [2, 3], [4, 2.6], [JOIN, 2.4]],
    belly: [[0, 2.6], [1, 3], [JOIN, 3]], lean: [[0, 1], [2, 0.99], [JOIN, 0.995]],
    edge: [[0, 0.42], [4.6, 0.44], [4.9, 0.6], [5.2, 0.8], [5.5, 0.96], [5.8, 1.05], [JOIN, FOOT]], bay: 4.6,
    tuck: [[0, 0], [0.42, 0.012], [0.52, 0.02], [1.2, 0.12]],
  },
  C: {
    top: [[0, 0.87], [0.012, 1], [0.045, 1.12], [0.11, 1.24], [0.2, 1.35], [0.31, 1.46], [0.43, 1.56], [0.7, 1.735], [0.98, 1.905], [1.46, 2.18], [1.9, 2.52], [2.4, 2.88], [2.9, 3.18], [3.4, 3.44], [3.9, 3.67], [4.35, 3.86], [4.9, 4.05], [5.5, 4.21], [JOIN, JOIN_TOP]],
    bottom: [[0, 0.87], [0.012, 0.8], [0.045, 0.74], [0.1, 0.68], [0.2, 0.59], [0.38, 0.48], [0.7, 0.43], [1.2, 0.42], [JOIN, 0.42]],
    half: [[0, 0], [0.012, 0.243], [0.045, 0.407], [0.11, 0.563], [0.2, 0.679], [0.35, 0.786], [0.6, 0.892], [1, 1.038], [1.5, 1.213], [2, 1.358], [2.5, 1.455], [3.1, 1.533], [3.8, 1.581], [4.6, 1.615], [5.4, 1.62], [JOIN, 1.62]],
    waist: [[0, 0.87], [0.4, 1], [1, 1.2], [2, 1.6], [3, 1.9], [4.5, 2.05], [JOIN, 2.05]],
    shoulder: [[0, 0.87], [0.25, 1.12], [0.6, 1.35], [1.2, 1.65], [1.8, 2], [2.4, 2.35], [3, 2.7], [3.9, 3.1], [4.9, 3.5], [5.6, 3.65], [JOIN, 3.68]],
    crest: [[0, 2.4], [0.4, 3.2], [1, 3], [2, 2.7], [4, 2.5], [JOIN, 2.4]],
    belly: [[0, 2.4], [1, 2.8], [2, 3], [JOIN, 3]], lean: [[0, 1], [2, 0.98], [4.5, 0.965], [JOIN, 0.965]],
    edge: [[0, 0.42], [3.1, 0.43], [3.4, 0.52], [3.7, 0.84], [4, 1.01], [4.3, 1.07], [4.6, FOOT], [JOIN, FOOT]], bay: 3.4,
    tuck: [[0, 0], [0.79, 0.11], [0.97, 0.145], [1.65, 0.32]],
  },
};

const ROWS: readonly number[] = [0, 0.012, 0.045, 0.1, 0.17, 0.25, 0.33, 0.43, 0.56, 0.7, 0.86, 1.03, 1.22, 1.42, 1.65, 1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4, 4.3, 4.6, 4.9, 5.2, 5.5, 5.8, JOIN];
const COLUMNS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.35, 1.7, 2, 2.17, 2.35, 2.55, 2.77, 3, 3.33, 3.66, 4];
/** Behind this d paint is seen from the side, ahead of it from ahead. */
const FRONT = 0.33;

type Skin = (u: number, d: number) => Pt;
/** A version's surface at (u, d): the height and the half width. */
function surface(f: Form): Skin {
  const TOP = smooth(f.top), BOTTOM = smooth(f.bottom), HALF = smooth(f.half), WAIST = smooth(f.waist), SHOULDER = smooth(f.shoulder), CREST = smooth(f.crest), BELLY = smooth(f.belly), LEAN = smooth(f.lean), EDGE = smooth(f.edge);
  const fold = f.tuck[1]![0];
  return (u, d) => {
    const w = HALF(d), lean = LEAN(d);
    if (u <= 1) {
      const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
      return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
    }
    if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
    const n = 2 / BELLY(d), y = WAIST(d), y0 = BOTTOM(d);
    // round the belly to the centre line at the front; down the flank to its open edge behind it
    const t = Math.max(0, Math.min(1, (d - 1.1) / 1.3)), k = t * t * (3 - 2 * t);
    const b = ((u <= 3 ? (u - 2) * 0.62 : 0.62 + 0.38 * (u - 3)) * Math.PI) / 2;
    const round: Pt = [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
    const v = Math.min(1, u - 2), e = EDGE(d), yk = Math.max(y - fold, e + 0.02), yv = v <= 0.35 ? y + ((yk - y) * v) / 0.35 : yk + ((e - yk) * (v - 0.35)) / 0.65;
    const zv = w - edgeAt(f.tuck, y - yv), open: Pt = [yv, u <= 3 ? zv : zv * (4 - u)];
    return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
  };
}
/** A version's skin, for the checks: [d, y, z] at (u, d). */
export function nosePoint(v: Version, u: number, d: number): Vec3 { const p = surface(FORM[v])(u, d); return [d, p[0], p[1]]; }

// ---------------------------------------------------------------------------
// the paint's outlines

/** What a field is seen from: the side [d, y], above [z, d] or ahead [z, y]. */
type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
interface Part { view: View; poly: Pt[] }
interface Field { mat: string; parts: Part[] }
/** Paint on the sides that runs on over the body behind the joint: convex pieces [d, y], the first field over the later ones. */
export interface SidePaint { mat: string; pieces: Pt[][] }

/** The pieces between two lines that run back, cut at every place either bends. */
function strip(lo: readonly Pt[], hi: readonly Pt[]): Pt[][] {
  const from = Math.max(lo[0]![0], hi[0]![0]), to = Math.min(lo[lo.length - 1]![0], hi[hi.length - 1]![0]);
  const ds = [...lo.map((p) => p[0]), ...hi.map((p) => p[0])].filter((d) => d >= from && d <= to).sort((a, b) => a - b), at: number[] = [];
  for (const d of ds) if (!at.length || d - at[at.length - 1]! > 1e-6) at.push(d);
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const a = at[i]!, b = at[i + 1]!, p: Pt[] = [[a, edgeAt(lo, a)], [b, edgeAt(lo, b)]];
    if (edgeAt(hi, b) - edgeAt(lo, b) > 1e-4) p.push([b, edgeAt(hi, b)]);
    if (edgeAt(hi, a) - edgeAt(lo, a) > 1e-4) p.push([a, edgeAt(hi, a)]);
    if (p.length > 2) out.push(p);
  }
  return out;
}

/** Every car's lines: the dark (or deep green) window band and the yellow (or red) line under it. */
export const BAND: Pt = [2.05, 3.09];
export const LINE: Pt = [1.78, 1.93];
/** Far enough back for the longest end car. */
const BACK = 40;

/** The green sets' hook: the yellow line's point under the cab window, its upper leg curving back up to a thin tip over the window band's arched front. */
export const HOOK = { point: [3.18, 1.624] as Pt, notch: [4.79, 1.994] as Pt, tip: [7.92, 3.105] as Pt };
const HOOK_TOP: readonly Pt[] = [HOOK.point, [3.98, 1.898], [4.57, 2.127], [5.16, 2.35], [5.76, 2.574], [6.28, 2.762], [6.8, 2.914], [7.39, 3.04], HOOK.tip];
const HOOK_INNER: readonly Pt[] = [HOOK.notch, [5.24, 2.206], [5.76, 2.442], [6.2, 2.631], [6.65, 2.795], [7.31, 2.989], HOOK.tip];
const YELLOW_LOW: readonly Pt[] = [HOOK.point, [3.98, 1.647], [4.79, 1.665], [5.9, 1.687], [7, 1.72], [8.5, 1.765], [9.6, LINE[0]], [BACK, LINE[0]]];
const YELLOW_TOP: readonly Pt[] = [HOOK.notch, [6.64, 1.975], [9.6, LINE[1]], [BACK, LINE[1]]];
/** The window band's front: an arch down to a point behind the hook. */
export const ARCH: readonly Pt[] = [[5.46, 2.095], [5.9, 2.309], [6.5, 2.533], [7.09, 2.733], [7.69, 2.897], [8.28, 3.005], [8.88, 3.07], [9.62, BAND[1]], [BACK, BAND[1]]];
const ARCH_FOOT: readonly Pt[] = [[5.46, 2.09], [7.4, 2.075], [9.6, BAND[0]], [BACK, BAND[0]]];

/** The white sets' two waves: the upper a crescent of its own, the lower running on into the red line. */
export const WAVE_TOP: readonly Pt[] = [[2.46, 1.91], [2.84, 2.09], [3.27, 2.23], [3.8, 2.35], [4.26, 2.4], [4.74, 2.41], [5.24, 2.38], [5.75, 2.32], [6.19, 2.23], [6.5, 2.14]];
const WAVE_FOOT: readonly Pt[] = [[2.46, 1.905], [2.83, 2.04], [3.27, 2.165], [3.72, 2.25], [4.18, 2.3], [4.74, 2.32], [5.33, 2.29], [5.92, 2.23], [6.5, 2.135]];
export const LOW_WAVE: readonly Pt[] = [[4.04, 2.17], [4.42, 2.23], [4.91, 2.25], [5.41, 2.225], [6.01, 2.155], [6.63, 2.06], [7.26, 1.98], [7.91, 1.94], [8.6, LINE[1]], [BACK, LINE[1]]];
const LOW_WAVE_FOOT: readonly Pt[] = [[4.04, 2.165], [4.5, 2.17], [4.91, 2.15], [5.41, 2.11], [5.93, 2.045], [6.54, 1.95], [7.26, 1.85], [7.91, 1.8], [8.6, LINE[0]], [BACK, LINE[0]]];
/** The green round the cab's side window, and the window band's front behind the white slash. */
const CAB_GREEN: readonly Pt[] = [[2.72, 2.29], [2.92, 2.44], [3.44, 2.72], [4.05, 3.04], [4.7, 3.3], [5.07, 3.41], [5.37, 3.45], [5.71, 3.45], [6.05, 3.43], [6.49, 3.38], [6.9, 3.29]];
const CAB_GREEN_FOOT: readonly Pt[] = [[2.72, 2.27], [2.88, 2.24], [3.27, 2.35], [3.73, 2.48], [4.27, 2.6], [4.75, 2.66], [5.25, 2.68], [5.59, 2.66], [6.9, 3.285]];
const BAND_FRONT: readonly Pt[] = [[5.72, 2.64], [7.08, 3.27], [7.47, 3.24], [7.93, 3.19], [8.7, 3.13], [9.6, BAND[1]], [BACK, BAND[1]]];
const BAND_FOOT: readonly Pt[] = [[5.72, 2.63], [6.45, 2.48], [7.16, 2.3], [7.71, 2.17], [8.5, 2.08], [9.2, BAND[0]], [BACK, BAND[0]]];
/** The low green line rising in an arch over the leading bogie, wrapped round the front. */
export const LOW_GREEN: readonly Pt[] = [[FRONT, 0.94], [0.6, 0.98], [1.2, 1.08], [1.78, 1.21], [2.3, 1.35], [2.91, 1.47], [3.35, 1.56], [3.81, 1.61], [4.2, 1.62], [4.52, 1.6], [4.94, 1.55], [5.45, 1.47], [5.98, 1.39], [6.53, 1.32], [7.07, 1.285], [8, 1.265], [8.01, 1.26]];
const LOW_GREEN_FOOT: readonly Pt[] = [[FRONT, 0.76], [0.65, 0.78], [1.3, 0.85], [1.9, 0.93], [2.5, 0.99], [3.22, 1.04], [3.73, 1.09], [4.24, 1.13], [4.25, 0.9], [JOIN, 0.9]];

/** What each version carries on over the body behind the joint. */
export const SIDE_PAINT: Record<Version, SidePaint[]> = {
  A: [
    { mat: "yellow", pieces: [...strip(YELLOW_LOW.slice(0, 3), HOOK_TOP), ...strip(HOOK_INNER, HOOK_TOP), ...strip(YELLOW_LOW, YELLOW_TOP)] },
    { mat: "dark", pieces: strip(ARCH_FOOT, ARCH) },
  ],
  C: [
    { mat: "red", pieces: [...strip(WAVE_FOOT, WAVE_TOP), ...strip(LOW_WAVE_FOOT, LOW_WAVE)] },
    { mat: "dark", pieces: [...strip(CAB_GREEN_FOOT, CAB_GREEN), ...strip(BAND_FOOT, BAND_FRONT)] },
  ],
};

/** The green sets' face from above [z, d] (the half): the chin panel, the eyes, the canopy with its visor, the windscreen's surround and its clear pane, the lamps' glass. */
const CHIN: readonly Pt[] = [[0, 0.25], [0.24, 0.26], [0.44, 0.34], [0.56, 0.53], [0.62, 0.75], [0.76, 1.48], [0.87, 2], [0.8, 1.91], [0.57, 1.8], [0.33, 1.74], [0, 1.72]];
const EYE: readonly Pt[] = [[1.23, 2.61], [1.375, 2.42], [1.15, 1.6], [0.92, 1.12], [0.72, 0.83], [0.84, 1.53], [0.985, 2.1]];
const CANOPY: readonly Pt[] = [[0, 1.72], [0.33, 1.74], [0.57, 1.8], [0.8, 1.91], [0.97, 2.14], [1.11, 2.44], [1.18, 2.66], [1.14, 2.97], [1.2, 3.6], [1.25, 4.25], [1.27, 5.3], [1.25, 7]];
const FRAME: readonly Pt[] = [[0, 3.74], [0.5, 3.72], [0.88, 3.75], [1.165, 3.81], [1.08, 3.16], [0.95, 2.72], [0.72, 2.28], [0.43, 2.11], [0, 2.05]];
const PANE: readonly Pt[] = [[0, 3.62], [0.43, 3.58], [0.7, 3.6], [0.97, 3.6], [0.93, 3.3], [0.86, 2.97], [0.71, 2.5], [0.5, 2.24], [0.25, 2.16], [0, 2.15]];
export const LAMP_GLASS: readonly Pt[] = [[1.18, 2.28], [1.305, 2.33], [1.33, 2.27], [1.145, 1.68], [0.97, 1.62], [0.945, 1.68]];
const CAB_WINDOW: readonly Pt[] = [[2.95, 2.38], [4, 2.94], [4.88, 3.4], [5.3, 3.58], [5.6, 3.66], [6.03, 3.68], [5.98, 3.08], [5.17, 2.85], [3.99, 2.6]];
const CAB_PANES: ReadonlyArray<readonly Pt[]> = [[[5.88, 3.58], [4.93, 3.33], [5.17, 3], [5.87, 3.1]], [[4.64, 3.18], [3.95, 2.9], [4.07, 2.77], [4.85, 2.94]]];

/** The white sets' face: the deep green front up beside the windscreen, the grey canopy and visor, the windscreen, the white slash, the lamps' housing. */
const GREEN_FRONT: readonly Pt[] = [[0, 0.26], [0.21, 0.28], [0.456, 0.35], [0.64, 0.5], [0.834, 0.92], [1, 1.38], [1.26, 2.04], [1.29, 2.18], [1.28, 2.73], [1.21, 3.5]];
const CANOPY_C: readonly Pt[] = [[0, 1.6], [0.446, 1.63], [0.71, 1.76], [0.93, 2.06], [1.086, 2.5], [1.14, 2.95], [1.21, 3.5], [1.225, 3.9], [1.28, 4.5], [1.31, 5.3], [1.3, 7]];
const FRAME_C: readonly Pt[] = [[0, 3.69], [0.5, 3.65], [0.85, 3.56], [1.1, 3.46], [1.04, 3.03], [0.95, 2.52], [0.85, 2.19], [0.62, 2.05], [0, 2]];
const PANE_C: readonly Pt[] = [[0, 3.47], [0.4, 3.44], [0.93, 3.36], [0.93, 2.95], [0.87, 2.58], [0.76, 2.22], [0.5, 2.12], [0, 2.09]];
const SLASH: readonly Pt[] = [[1.075, 2.4], [1.115, 2.52], [1.3, 2.2], [1.27, 2.05]];
export const LAMP_GLASS_C: readonly Pt[] = [[1.03, 2.07], [1.215, 2.01], [1.01, 1.46], [0.825, 1.44]];
const CAB_PANES_C: ReadonlyArray<readonly Pt[]> = [[[5.31, 3.28], [5.28, 2.82], [4.68, 2.75], [4.43, 3.05], [4.86, 3.22]], [[4.2, 2.94], [4.33, 2.69], [3.63, 2.57], [3.54, 2.72]]];
/** The roof lamp over the windscreen, half. */
const roofLamp = (d0: number, d1: number): Pt[] => [[0, d0], [0.23, d0], [0.24, d1], [0, d1]];

/** The panels' joints, by version: the coupler cover from above and from the side, the hatch behind it, the fold up to the cab window and the gutter, the flap. */
interface Joints { coverTop: Pt[]; coverSide: Pt[]; hatchTop: Pt[]; hatchSide: Pt[]; fold: Pt[]; flap: Pt[]; visor: Pt[] }
const JOINTS: Record<Version, Joints> = {
  A: {
    coverTop: [[0, 0.71], [0.5, 0.71], [0.76, 0.715], [0.9, 0.74]], coverSide: [[0.735, 1.6], [0.8, 1.5], [0.82, 1.4], [0.82, 0.85], [0.8, 0.7], [0.74, 0.58]],
    hatchTop: [[0, 1.54], [0.66, 1.53], [0.96, 1.54], [1.13, 1.57]], hatchSide: [[1.6, 2.13], [1.8, 1.98], [1.96, 1.66], [1.985, 1.5], [2.05, 0.92]],
    fold: [[1.8, 1.98], [2.83, 2.49], [3.84, 2.99], [5.02, 3.52], [5.62, 3.7], [JOIN, 3.72]], flap: [[1.34, 0.9], [1.34, 1.37], [1.93, 1.38], [1.97, 0.93]], visor: [[0.345, 2.06], [0.325, 1.74]],
  },
  C: {
    coverTop: [[0, 0.45], [0.31, 0.45], [0.63, 0.48], [0.8, 0.52]], coverSide: [[0.515, 1.51], [0.585, 1.37], [0.615, 1.1], [0.61, 0.79], [0.57, 0.68], [0.5, 0.57]],
    hatchTop: [[0, 1.43], [0.24, 1.42], [0.62, 1.37], [1.01, 1.38], [1.14, 1.47]], hatchSide: [[1.49, 1.96], [1.57, 1.85], [1.77, 1.53], [1.81, 1.2], [1.8, 0.87], [1.72, 0.7]],
    fold: [[1.57, 1.85], [2.37, 2.27], [3.21, 2.7], [4.21, 3.21], [4.95, 3.52], [5.5, 3.67], [JOIN, 3.72]], flap: [[1.12, 0.92], [1.1, 1.31], [1.65, 1.32], [1.68, 0.95]], visor: [[0.295, 2], [0.31, 1.62]],
  },
};
/** The green sets' green ends over the grey chin fairing and skirt. */
const GREY_TOP: readonly Pt[] = [[FRONT, 0.8], [0.75, 0.84], [1.36, 0.89], [2.12, 0.92], [3, 1], [3.72, 1.05], [4.44, 1.09], [5.4, 1.1], [5.9, FOOT], [JOIN, 1.07]];

const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const convex = (view: View, p: readonly Pt[]): Part => ({ view, poly: areaOf(p) < 0 ? [...p].reverse() : [...p] });
/** Any outline cut into triangles from its middle (all of these are seen whole from there). */
const star = (view: View, p: readonly Pt[], c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]): Part[] => p.map((a, i) => convex(view, [c, a, p[(i + 1) % p.length]!])).filter((q) => areaOf(q.poly) > 1e-6);
/** A line `w` wide, mitred at its corners. */
function line(view: View, p: readonly Pt[], w: number, closed = false): Part[] {
  const n = p.length, off = (i: number): Pt => {
    const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = p[i]!, c = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const unit = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const u = i === 0 && !closed ? unit(b, c) : unit(a, b), v = i === n - 1 && !closed ? unit(a, b) : unit(b, c), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [((u[0] + v[0]) / k) * (w / 2), ((u[1] + v[1]) / k) * (w / 2)];
  };
  const out: Part[] = [];
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
    const [a, b, s, t] = [p[i]!, p[(i + 1) % n]!, off(i), off((i + 1) % n)];
    out.push(convex(view, [[a[0] + s[0], a[1] + s[1]], [b[0] + t[0], b[1] + t[1]], [b[0] - t[0], b[1] - t[1]], [a[0] - s[0], a[1] - s[1]]]));
  }
  return out;
}
const grown = (p: readonly Pt[], by: number): Pt[] => {
  const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return p.map((q): Pt => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [c[0] + ((q[0] - c[0]) * (l + by)) / l, c[1] + ((q[1] - c[1]) * (l + by)) / l]; });
};

const pieces = (view: View, p: ReadonlyArray<readonly Pt[]>): Part[] => p.map((q) => convex(view, q));
/** Everything under a line seen from ahead. */
const under = (p: readonly Pt[]): Part[] => p.slice(1).map((b, i) => convex("front", [p[i]!, b, [b[0], -9], [p[i]![0], -9]]));

/** The panels' joints of a version. */
function seams(j: Joints): Part[] {
  return [
    ...line("top", j.coverTop, 0.02), ...line("side", j.coverSide, 0.02), ...line("top", j.hatchTop, 0.012), ...line("side", j.hatchSide, 0.014), ...line("side", j.fold, 0.02), ...line("side", j.flap, 0.011),
    // the cover's two halves meet down its middle
    convex("front", [[0, 0.3], [0.007, 0.3], [0.007, 1.6], [0, 1.6]]), convex("top", [[0, 0.2], [0.007, 0.2], [0.007, j.coverTop[0]![1]], [0, j.coverTop[0]![1]]]),
  ];
}

/** A nose's paint, the first field over the later ones. */
function fieldsOf(v: Version): Field[] {
  const j = JOINTS[v], side = SIDE_PAINT[v].map((f): Field => ({ mat: f.mat, parts: pieces("side", f.pieces.filter((p) => Math.min(...p.map((q) => q[0])) < JOIN)) }));
  if (v === "A") return [
    { mat: "clearPane", parts: star("top", PANE, [0.3, 3]) },
    { mat: "cabGlass", parts: star("top", FRAME, [0.3, 3]) },
    { mat: "roofLamp", parts: [convex("top", roofLamp(3.95, 4.55))] },
    { mat: "lampRim", parts: [convex("top", [[0, 3.92], [0.255, 3.92], [0.265, 4.58], [0, 4.58]])] },
    { mat: "lampLens", parts: star("top", LAMP_GLASS) },
    { mat: "lampRim", parts: star("top", grown(LAMP_GLASS, 0.045)) },
    { mat: "seam", parts: [...line("top", j.visor, 0.014), ...line("top", CANOPY.slice(0, 7), 0.016), ...seams(j)] },
    { mat: "mask", parts: [...star("top", CANOPY.slice(0, 8).concat([[0, 2.97]]), [0.3, 2.5]), ...star("top", [[0, 2.97], ...CANOPY.slice(7), [0, 7]], [0.3, 4.5])] },
    { mat: "chin", parts: [...star("top", CHIN, [0.3, 1]), ...star("top", EYE, [1.02, 1.75])] },
    { mat: "cabPane", parts: CAB_PANES.flatMap((p) => star("side", p)) },
    { mat: "frame", parts: star("side", CAB_WINDOW, [4.9, 3.1]) },
    ...side,
    { mat: "chinG", parts: [...pieces("side", strip([[FRONT, -9], [JOIN, -9]], GREY_TOP)), ...under([[0, 0.76], [0.5, 0.775], [0.9, 0.8]])] },
  ];
  return [
    { mat: "clearPane", parts: star("top", PANE_C, [0.3, 2.8]) },
    { mat: "cabGlass", parts: star("top", FRAME_C, [0.3, 2.8]) },
    { mat: "roofLamp", parts: [convex("top", roofLamp(4, 4.55))] },
    { mat: "lampRim", parts: [convex("top", [[0, 3.97], [0.255, 3.97], [0.265, 4.58], [0, 4.58]])] },
    { mat: "lampLens", parts: star("top", LAMP_GLASS_C) },
    { mat: "lampRim", parts: star("top", grown(LAMP_GLASS_C, 0.025)) },
    { mat: "seam", parts: [...line("top", j.visor, 0.014), ...line("top", CANOPY_C.slice(0, 5), 0.014), ...seams(j)] },
    { mat: "body", parts: star("top", SLASH) },
    { mat: "mask", parts: [...star("top", CANOPY_C.slice(0, 7).concat([[0, 3.5]]), [0.3, 2.8]), ...star("top", [[0, 3.5], ...CANOPY_C.slice(6), [0, 7]], [0.3, 4.8])] },
    { mat: "chin", parts: star("top", [...GREEN_FRONT, [0, 3.5]], [0.3, 1.9]) },
    { mat: "cabPane", parts: CAB_PANES_C.flatMap((p) => star("side", p)) },
    ...side,
    { mat: "green", parts: [...pieces("side", strip(LOW_GREEN_FOOT, LOW_GREEN)), ...pieces("front", strip([[0, 0.72], [0.35, 0.722], [0.63, 0.75], [0.9, 0.77]], [[0, 0.87], [0.33, 0.895], [0.63, 0.93], [0.9, 0.96]]))] },
    { mat: "chinG", parts: [...pieces("side", strip([[FRONT, -9], [4.25, -9]], LOW_GREEN_FOOT)), ...under([[0, 0.8], [0.9, 0.85]])] },
  ];
}

// ---------------------------------------------------------------------------
// the skin

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const seen = (p: Vec3, view: View): Pt => { const [i, j] = AXES[view]; return [p[i], p[j]]; };
const seenArea = (p: readonly Vec3[], view: View): number => Math.abs(areaOf(p.map((q) => seen(q, view))));
const size = (p: readonly Vec3[]): number => { let s: Vec3 = [0, 0, 0]; for (let k = 1; k + 1 < p.length; k++) { const c = cross(sub(p[k]!, p[0]!), sub(p[k + 1]!, p[0]!)); s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]]; } return Math.hypot(s[0], s[1], s[2]) / 2; };

/** A flat polygon's parts left and right of the line a -> b as seen in a view. */
function split(poly: readonly Vec3[], view: View, a: Pt, b: Pt): [Vec3[], Vec3[]] {
  const dx = b[0] - a[0], dy = b[1] - a[1], eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const side = poly.map((p) => { const q = seen(p, view); return dx * (q[1] - a[1]) - dy * (q[0] - a[0]); });
  const left: Vec3[] = [], right: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, p = poly[i]!, q = poly[j]!, s = side[i]!, t = side[j]!;
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Vec3 = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}

/** Flat convex pieces of one triangle joined along their shared edges while they stay convex (n the triangle's normal). */
function joined(pieces: readonly Vec3[][], n: Vec3): Vec3[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 2e-6;
  const join = (p: readonly Vec3[], q: readonly Vec3[]): Vec3[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Vec3[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turns = ring.map((b, k): number => {
        const u = sub(b, ring[(k + ring.length - 1) % ring.length]!), v = sub(ring[(k + 1) % ring.length]!, b);
        return dot(cross(u, v), n) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]) + 1e-12);
      });
      if (turns.some((t) => t < -0.004)) return null;
      const lean = ring.filter((_, k) => turns[k]! > 0.0008);
      return lean.length > 2 ? lean : ring;
    }
    return null;
  };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const r = join(out[i]!, out[j]!);
      if (r) { out[i] = r; out.splice(j, 1); again = true; }
    }
  }
  return out;
}

/** The skin's own triangles on the +Z half: behind the chin the belly is dark, over the bogie it is open. */
function halfSkin(v: Version): Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> {
  const out: Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> = [], at = surface(FORM[v]), bay = FORM[v].bay;
  const grid = ROWS.map((d) => COLUMNS.map((u): Vec3 => { const p = at(u, d); return [d, p[0], p[1]]; }));
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, below = COLUMNS[j]! >= 3 && d0 >= 1.8;
    if (below && d0 >= bay - 1e-6) continue;
    const a = grid[i]![j]!, b = grid[i]![j + 1]!, c = grid[i + 1]![j + 1]!, e = grid[i + 1]![j]!;
    if (size([a, b, c]) > 1e-7) out.push({ t: [a, b, c], under: below });
    if (size([a, c, e]) > 1e-7) out.push({ t: [a, c, e], under: below });
  }
  return out;
}

function skin(m: MeshBuilder, X: At, v: Version): void {
  const WAIST = smooth(FORM[v].waist);
  const fields = fieldsOf(v).map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }),
  }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) list.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, list);
  };
  for (const { t, under } of halfSkin(v)) {
    if (under) { put("under", t); continue; }
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [t];
    for (const f of fields) {
      // the front is seen from ahead, the flanks from the side; what is seen from above stands over the belly
      const d = (t[0][0] + t[1][0] + t[2][0]) / 3;
      const near = f.parts.filter((p) => { if ((p.view === "front" && d > FRONT) || (p.view === "side" && d < FRONT) || (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < 1.1)) return false; const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
      if (!near.length || !rest.length) continue;
      const next: Vec3[][] = [];
      for (const piece of rest) {
        const inside: Vec3[][] = [];
        let left: Vec3[][] = [piece];
        for (const { view, poly } of near) {
          const kept: Vec3[][] = [];
          for (const q of left) {
            let cut: Vec3[] = q;
            for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, view, poly[k]!, poly[(k + 1) % poly.length]!)[0];
            if (cut.length < 3 || size(cut) < 1e-7 || seenArea(cut, view) < 1e-8) { kept.push(q); continue; }
            inside.push(cut);
            let g: Vec3[] = q;
            for (let k = 0; k < poly.length && g.length > 2; k++) {
              const [a1, r1] = split(g, view, poly[k]!, poly[(k + 1) % poly.length]!);
              if (r1.length > 2 && size(r1) > 1e-7) kept.push(r1);
              g = a1;
            }
          }
          left = kept;
        }
        if (!inside.length) { next.push(piece); continue; }
        const gone = inside.reduce((sum, q) => sum + size(q), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece);
        else { for (const q of joined(inside, n)) put(f.mat, q); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put("body", piece);
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - WAIST(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** Places on the skin's flat facets: seen from the side at (d, y) or from above at (z, d), `proud` off them. */
function placer(X: At, v: Version): (view: "side" | "top", p: Pt, s: number, proud: number) => Vec3 {
  const tris = halfSkin(v).filter((q) => !q.under).map((q) => q.t);
  return (view, p, s, proud) => {
    // from above the other half is the mirror of this one
    const flip = view === "top" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, side = flip ? -s : s, height: 1 | 2 = view === "top" ? 1 : 2, [i, j] = AXES[view];
    let best: Vec3 = [view === "top" ? q[1] : q[0], 0, 0], n: Vec3 = [0, 1, 0], top = -9;
    for (const [a, b, c] of tris) {
      if (facetMisses(q[0], q[1], a[i], a[j], b[i], b[j], c[i], c[j])) continue;
      const A = seen(a, view), B = seen(b, view), C = seen(c, view), all = areaOf([A, B, C]);
      if (Math.abs(all) < 1e-9) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
      if (at[height] <= top) continue;
      top = at[height];
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * (g[height] < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, side * (best[2] + n[2] * proud)];
  };
}


/** The leading bogie's bay: its ceiling, its front wall and the flanks' inner faces; the car's floor carries it on. */
function bay(m: MeshBuilder, X: At, v: Version): void {
  const e = Math.sign(X(0) - X(1)), at = surface(FORM[v]), from = FORM[v].bay, rows = ROWS.filter((d) => d >= from - 1e-6), T = 0.05, top = 1.36;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const wall = at(2.17, JOIN)[1] - T - 0.03;
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!, [pa, pb] = [at(3, a), at(3, b)], za = Math.min(wall, pa[1] - T), zb = Math.min(wall, pb[1] - T);
      quad("under", [X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, -za], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(a), top, s * za], [X(b), top, s * zb], [X(b), pb[0], s * zb], [X(a), pa[0], s * za], [0, 0, -s]);
        quad("chinG", [X(a), pa[0], s * za], [X(b), pb[0], s * zb], [X(b), pb[0], s * pb[1]], [X(a), pa[0], s * pa[1]], [-e * 0.3, -1, 0]);
      }
    }
    const p = at(3, from), z = Math.min(wall, p[1] - T);
    quad("under", [X(from), top, z], [X(from), top, -z], [X(from), p[0], -z], [X(from), p[0], z], [-e, 0, 0]);
  });
}

/** The steel plough under the chin: a blade rounded in plan, flaring a little to its foot, running back along the skirts. */
function plough(m: MeshBuilder, X: At, v: Version): void {
  const e = Math.sign(X(0) - X(1)), at = surface(FORM[v]), end = FORM[v].bay - 0.15;
  const plan: readonly Pt[] = [[0.5, 0], [0.53, 0.3], [0.62, 0.54], [0.8, 0.74], [1.05, 0.9], [1.45, 1.05], [2, 1.14], [2.6, 1.17], [end, 1.17]];
  const ring = [...plan.slice(1).reverse().map(([d, z]): Pt => [d, -z]), ...plan];
  const roof = (d: number, z: number): number => { for (let u = 2.2; u <= 4; u += 0.02) { const p = at(u, d); if (p[1] <= z) return Math.min(0.46, p[0] + 0.03); } return at(4, d)[0] + 0.03; };
  const hi = ring.map(([d, z]): Vec3 => [X(d + 0.05), roof(d + 0.05, Math.abs(z) * 0.93), z * 0.93]), lo = ring.map(([d, z]): Vec3 => [X(d - 0.03), 0.19, z]);
  m.scope("plough", () => {
    for (let i = 0; i + 1 < ring.length; i++) {
      const [a, b, c, d] = [hi[i]!, hi[i + 1]!, lo[i + 1]!, lo[i]!];
      m.facets("plough", [a, b, c, a, c, d], [e * 0.6, 0.1, (ring[i]![1] + ring[i + 1]![1]) / 2]);
    }
    const cap: Vec3[] = [], k = plan.length - 1;
    for (let i = 0; i < k; i++) {
      const a = lo[k + i]!, b = lo[k + i + 1]!, c: Vec3 = [b[0], b[1], -b[2]], d: Vec3 = [a[0], a[1], -a[2]];
      cap.push(a, b, c);
      if (i > 0) cap.push(a, c, d);
    }
    m.facets("under", cap, [0, -1, 0]);
    const p = hi[2 * k]!, q = lo[2 * k]!, p2: Vec3 = [p[0], p[1], -p[2]], q2: Vec3 = [q[0], q[1], -q[2]];
    m.facets("under", [p, p2, q2, p, q2, q], [-e, 0, 0]);
  });
}

/** The railway's emblem, a rail's section in a wheel open at its foot, as bars [u0, v0, u1, v1] in a unit circle. */
const EMBLEM: ReadonlyArray<readonly [number, number, number, number]> = [
  ...Array.from({ length: 14 }, (_, i): readonly [number, number, number, number] => { const a = ((-38 + (256 * i) / 14) * Math.PI) / 180, b = ((-38 + (256 * (i + 1)) / 14) * Math.PI) / 180; return [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; }),
  [-0.38, 0.28, 0.38, 0.28], [0, 0.28, 0, -0.84], [-0.5, -0.92, 0.5, -0.92],
];

/** What stands on the skin: the lamps, the emblem, the wiper, the sockets on the flanks. */
function details(m: MeshBuilder, X: At, v: Version): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X, v), slab = v === "A";
  const disc = (mat: string, s: number, c: Pt, r: Pt, proud: number, n = 12): void => {
    const at = (i: number): Vec3 => on("top", [c[0] + r[0] * Math.cos((i / n) * 2 * Math.PI), c[1] + r[1] * Math.sin((i / n) * 2 * Math.PI)], s, proud), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(at(0), at(i), at(i + 1));
    m.facets(mat, tris, [e * 0.4, 1, 0]);
  };
  m.scope("headlights", () => {
    // two round lamps slanting in the glass, each in its bright bowl
    const outer: Pt = slab ? [1.21, 2.13] : [1.065, 1.87], inner: Pt = slab ? [1.105, 1.82] : [0.97, 1.62], r: Pt = slab ? [0.062, 0.115] : [0.075, 0.11];
    for (const s of [1, -1]) {
      disc("lampCore", s, outer, r, 0.004);
      disc("lampHead", s, outer, [r[0] * 0.8, r[1] * 0.8], 0.008);
      disc("lampCore", s, inner, r, 0.004);
      disc("lampHead", s, inner, [r[0] * 0.84, r[1] * 0.84], 0.008);
    }
    for (const s of [1, -1]) disc("lampHead", s, [0.12, 4.26], [0.085, 0.2], 0.006);
  });
  m.scope("emblem", () => {
    const c: Pt = slab ? [0, 1.21] : [0, 1.0], r: Pt = slab ? [0.185, 0.165] : [0.175, 0.215], w = 0.085, tris: Vec3[] = [];
    for (const [u0, v0, u1, v1] of EMBLEM) {
      const l = Math.hypot(u1 - u0, v1 - v0), n: Pt = [(-(v1 - v0) / l) * w, ((u1 - u0) / l) * w];
      const q = ([[u0 - n[0], v0 - n[1]], [u1 - n[0], v1 - n[1]], [u1 + n[0], v1 + n[1]], [u0 + n[0], v0 + n[1]]] as Pt[]).map((p) => on("top", [c[0] + p[0] * r[0], c[1] + p[1] * r[1]], 1, 0.006));
      tris.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
    m.facets("emblem", tris, [e * 0.4, 1, 0]);
  });
  m.scope("wiper", () => {
    // from the middle of the windscreen's foot up its left side, seen from inside
    const at = (z: number, d: number, h: number): Vec3 => on("top", [z, d], 1, h), low = slab ? 2.12 : 2.05;
    m.rod("wiperArm", at(-0.02, low - 0.03, 0), at(-0.02, low - 0.03, 0.055), 0.028, 6);
    m.rod("wiperArm", at(-0.02, low - 0.03, 0.05), at(-0.52, low + 0.55, 0.055), 0.014, 4);
    m.rod("wiperArm", at(-0.08, low - 0.02, 0.05), at(-0.6, low + 0.52, 0.055), 0.01, 4);
    m.rod("wiperArm", at(-0.2, low + 0.12, 0.022), at(-0.56, low + 0.54, 0.028), 0.011, 4);
    m.rod("wiperArm", at(-0.56, low + 0.54, 0.028), at(-0.9, low + 1.12, 0.022), 0.011, 4);
  });
  m.scope("sockets", () => {
    const box = (mat: string, s: number, d0: number, d1: number, y0: number, y1: number, proud: number): void => { const p = ([[d0, y0], [d1, y0], [d1, y1], [d0, y1]] as Pt[]).map((q) => on("side", q, s, proud)); m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, s]); };
    for (const s of [1, -1]) {
      if (slab) {
        box("slot", s, 3.66, 3.78, 1.36, 1.55, 0.005);
        box("slot", s, 3.84, 3.96, 1.36, 1.55, 0.005);
        box("slot", s, 4.44, 4.6, 1.42, 1.52, 0.005);
      } else {
        box("slot", s, 3.02, 3.36, 1.25, 1.42, 0.005);
        box("white", s, 3.1, 3.28, 1.3, 1.36, 0.009);
        box("slot", s, 2.2, 2.28, 1.05, 1.13, 0.005);
      }
    }
  });
}

/** A nose from its tip to the joint, X the place of d behind the tip. */
export function drawCr200jNose(m: MeshBuilder, X: At, v: Version): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X, v));
    bay(m, X, v);
    plough(m, X, v);
    details(m, X, v);
  });
}
