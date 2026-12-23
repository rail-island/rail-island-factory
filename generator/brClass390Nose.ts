// The nose of the Class 390 Pendolino (Alstom, 2001-2012), from its tip to the joint ahead of the
// passenger door (docs/models/uk-trains.md). Measured with cameras fitted together to eight photographs
// (assets/br-class-390/SOURCES.md): 390 104 at Crewe, 390 013 at Stoke-on-Trent, 390 155 at Euston, the
// units at Rugeley, Abington, Searchlight Lane and Milton Keynes and 390 005 - lamps, windscreen, mask,
// seams and paint edges, each followed in three to six of the pictures, agree within about 3 cm. d
// metres run back from the tip, y up from the rail, z out from the centre line.
//
// A short, steep cab: the coupler cover stands upright (0.6 - 1.5 m), the mask rises over it at 55
// degrees to the windscreen's foot at 2.37 m only 0.7 m back, the screen leans back at 38 degrees to
// 3.25 m at 1.9 m, and the dome over it reaches 3.87 m, over the roof behind it. In plan the lamps wrap
// the corners: 0.65 m from the centre at the front to 1.2 m, 0.75 m behind the tip.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the shoulder, 2 the
// waist, 3 the skirt's edge, 4 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { between, cross, curve, dot, line, NoseChart, shrunk, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The cars' section: tucked in under the waist, drawn in over it to the narrow roof (the joints' own outline, seen at three photographs). */
export const BODY = { W: 1.365, Y: 1.8, S: 3.3, C: 3.87, lean: 0.82, B: 1.09, A: 1.11, wa: 0.883, wl: 0.8775, roofPower: 2, arc: 8 } as const;
/** The skirts under the body's foot [y, half width], down to their edge. */
export const HEM: readonly Pt[] = [[BODY.B, BODY.W * BODY.wl], [0.7, 1.07], [0.38, 0.95]];
/** Where the nose ends: ahead of the passenger door. */
export const JOIN = 7.4;
/** The leading bogie's centre. */
export const NOSE_BOGIE = 4.5;
/** A bay in the skirts, d from the bogie's centre: its top edge [ahead, behind], its lower edge, and the top's height. */
export const BAY = { top: [-2.2, 2.45], low: [-2.45, 1.95], y: 1.07 } as const;
/** The line along the cantrail and the roof's edge over it. */
export const CANT: Pt = [3.265, 3.295];
export const ROOF_EDGE = 3.411;

const TIP = 1.15;
/** The centre line over and under the tip, and the half width. */
const TOP = smooth([[0, TIP], [0.01, 1.3], [0.04, 1.44], [0.09, 1.55], [0.15, 1.67], [0.25, 1.82], [0.36, 1.975], [0.52, 2.19], [0.76, 2.42], [1, 2.61], [1.4, 2.92], [1.88, 3.26], [2.29, 3.49], [2.7, 3.64], [3, 3.73], [3.7, 3.83], [4.5, 3.87], [5.5, 3.87], [6.4, 3.84], [7.1, 3.77], [JOIN, 3.74]]);
const BOTTOM = smooth([[0, TIP], [0.01, 0.8], [0.03, 0.66], [0.07, 0.6], [0.4, 0.58], [1.2, 0.5], [2, HEM[2]![0]], [JOIN, HEM[2]![0]]]);
const HALF = smooth([[0, 0], [0.01, 0.25], [0.03, 0.45], [0.06, 0.6], [0.1, 0.72], [0.14, 0.82], [0.2, 0.94], [0.33, 1.135], [0.5, 1.2], [0.76, 1.26], [1.3, 1.315], [1.85, 1.345], [2.5, 1.36], [3.5, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.1, 1.2], [0.33, 1.4], [0.75, 1.6], [1.3, 1.72], [2, BODY.Y], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.05, 1.25], [0.14, 1.42], [0.33, 1.62], [0.52, 1.8], [0.76, 2], [1.3, 2.33], [1.88, 2.7], [2.5, 3.05], [3.2, 3.28], [JOIN, BODY.S]]);
/** The shoulder's half width over the waist's; the superellipse's power over the shoulder and below the waist. */
const LEAN: readonly Pt[] = [[0, 1], [0.33, 0.98], [0.76, 0.955], [1.3, 0.945], [1.88, 0.93], [2.5, 0.88], [3.2, BODY.lean], [JOIN, BODY.lean]];
const CREST: readonly Pt[] = [[0, 3], [0.14, 2.6], [0.4, 2], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[0, 5], [0.1, 7], [0.6, 5], [1.5, 3], [JOIN, 3]];
/** Below the waist: the share of the quarter turn at u, and the body's own section [y, half width] there. */
const TURN: readonly Pt[] = [[2, 0], [2.3, 0.2], [2.6, 0.45], [2.85, 0.68], [3, 0.8], [4, 1]];
const FOOT_Y: readonly Pt[] = [[2, BODY.Y], [2.6, BODY.A], [2.85, HEM[1]![0]], [3, HEM[2]![0]], [4, HEM[2]![0]]];
const FOOT_Z: readonly Pt[] = [[2, BODY.W], [2.6, BODY.W * BODY.wa], [2.85, HEM[1]![1]], [3, HEM[2]![1]], [4, 0]];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = edgeAt(LEAN, d), q = 2 / edgeAt(CREST, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = SHOULDER(d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d), t = u - 1; return [y + (WAIST(d) - y) * t, w * (lean + (1 - lean) * t)]; }
  const a = (edgeAt(TURN, u) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), y = WAIST(d);
  let p: Pt = [y - (y - BOTTOM(d)) * Math.sin(a) ** n, w * Math.max(0, Math.cos(a)) ** n];
  if (u > 3) {
    // under the edge even steps across, on the same curve
    const c = Math.max(0, Math.cos((edgeAt(TURN, 3) * Math.PI) / 2)) ** n * (4 - u);
    p = [y - (y - BOTTOM(d)) * (1 - c ** (2 / n)) ** (n / 2), w * c];
  }
  // settling into the cars' own section ahead of the bogie
  const t = Math.max(0, Math.min(1, (d - 0.5) / 1.6)), k = t * t * (3 - 2 * t);
  return [p[0] + (edgeAt(FOOT_Y, u) - p[0]) * k, p[1] + (edgeAt(FOOT_Z, u) - p[1]) * k];
}

const ROWS: readonly number[] = [0, 0.01, 0.03, 0.06, 0.1, 0.15, 0.22, 0.32, 0.44, 0.58, 0.76, 0.98, 1.25, 1.55, 1.88, 2.25, 2.7, 3.2, 3.8, 4.7, 5.7, 6.5, JOIN];
const COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.3, 2.45, 2.6, 2.73, 2.85, 3, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

// ---------------------------------------------------------------------------
// outlines: [z, y] seen from ahead for places near the front, [d, y] on the sides further back

/** The skin's facets on the front, seen from ahead: each corner's [z, y, u, d]. */
const FACETS: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = ROWS.slice(0, -1).flatMap((d0, i) => (d0 > 1 ? [] : COLS.slice(0, -1).flatMap((u0, j) => {
  const at = (u: number, d: number): [number, number, number, number] => { const p = section(u, d); return [p[1], p[0], u, d]; };
  const [u1, d1] = [COLS[j + 1]!, ROWS[i + 1]!], [a, c] = [at(u0, d0), at(u1, d1)];
  return [[a, at(u1, d0), c], [a, c, at(u0, d1)]];
})));
/** The chart place of a point [z, y] seen from ahead, on the flat facets (the foremost of them): a line stays the line the photographs show. */
function onFront([z, y]: Pt): Pt {
  let best: Pt | null = null;
  for (const f of FACETS) {
    const [a, b, c] = [f[0]!, f[1]!, f[2]!], area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    const q = ((z - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area, w = ((b[0] - a[0]) * (y - a[1]) - (z - a[0]) * (b[1] - a[1])) / area;
    if (q < -1e-6 || w < -1e-6 || q + w > 1 + 1e-6) continue;
    const d = a[3] + (b[3] - a[3]) * q + (c[3] - a[3]) * w;
    if (best === null || d < best[1]) best = [a[2] + (b[2] - a[2]) * q + (c[2] - a[2]) * w, d];
  }
  return best ?? CHART.ofFront(z, y);
}
/** Chart places of a smooth line that starts on the front ([z, y]) and runs on along the side ([d, y]). */
const round = (front: readonly Pt[], side: readonly Pt[], n = 3): Pt[] => [...thin(curve(front, n * 5).map(onFront)), ...(side.length ? CHART.side(curve(side)) : [])];
/** Leaves out the places a straight run of the chart passes within 3 mm: near the tip the chart is steep and needs them close. */
function thin(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [pts[0]!];
  let i = 0;
  while (i + 1 < pts.length) {
    let j = i + 1;
    while (j + 1 < pts.length && between3mm(pts, i, j + 1)) j++;
    out.push(pts[j]!);
    i = j;
  }
  return out;
}
function between3mm(pts: readonly Pt[], i: number, j: number): boolean {
  const [a, b] = [pts[i]!, pts[j]!];
  for (let k = i + 1; k < j; k++) {
    const p = section(pts[k]![0], pts[k]![1]);
    let best = 1;
    for (let q = 0; q <= 20; q++) { const c = section(a[0] + ((b[0] - a[0]) * q) / 20, a[1] + ((b[1] - a[1]) * q) / 20); best = Math.min(best, Math.hypot(c[0] - p[0], c[1] - p[1])); }
    if (best > 0.003 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.005) return false;
  }
  return true;
}

/** The mask's foot from the centre line over the coupler cover, up beside the windscreen to the dome and back along the roof's edge. */
const MASK_FRONT: readonly Pt[] = [[0, 1.678], [0.25, 1.705], [0.5, 1.785], [0.71, 1.905], [0.87, 2.06]];
const MASK_SIDE: readonly Pt[] = [[0.72, 2.21], [1.07, 2.44], [1.45, 2.7], [1.85, 2.97], [2.3, 3.2], [2.62, 3.33], [2.95, 3.405], [3.5, ROOF_EDGE], [5.3, ROOF_EDGE], [JOIN, ROOF_EDGE]];
/** The headlamp glass, a teardrop from its point beside the cover round the corner to its high outer end: the edge toward the mask, the edge toward the bumper [z, y]. */
const LAMP_IN: readonly Pt[] = [[0.685, 1.54], [0.645, 1.6], [0.69, 1.735], [0.86, 1.91], [1.025, 2.02], [1.115, 2.05], [1.185, 2.03]];
const LAMP_OUT: readonly Pt[] = [[0.685, 1.54], [0.8, 1.53], [0.94, 1.55], [1.075, 1.585], [1.13, 1.625], [1.18, 1.73], [1.205, 1.87], [1.207, 1.95], [1.185, 2.03]];
/** The windscreen from the middle of its foot round its corners to the middle of its head: the foot [z, y], the pillar and the head [z, d]. */
const SCREEN_FOOT: readonly Pt[] = [[0, 2.37], [0.3, 2.376], [0.55, 2.39], [0.72, 2.43], [0.805, 2.52]];
const SCREEN_TOP: readonly Pt[] = [[0.855, 1.4], [0.87, 1.72], [0.845, 1.83], [0.75, 1.87], [0.48, 1.87], [0.24, 1.87], [0, 1.87]];
/** The line over the windscreen: across the dome [z, d], its dip beside the pillar and along the side [d, y]. */
const ARC_TOP: readonly Pt[] = [[0, 1.94], [0.25, 1.94], [0.46, 1.94], [0.7, 1.945], [0.88, 1.965], [1.02, 2.03]];
const ARC_SIDE: readonly Pt[] = [[2.2, 3.07], [2.45, 3.1], [2.8, 3.2], [3.1, 3.255], [3.45, (CANT[0] + CANT[1]) / 2], [JOIN, (CANT[0] + CANT[1]) / 2]];
/** The cab side window [d, y]: a half drop, straight behind and round ahead: its upper and its lower edge. */
const CAB_TOP: readonly Pt[] = [[1.98, 2.66], [2.02, 2.78], [2.2, 2.94], [2.45, 3.07], [2.68, 3.14], [2.84, 3.15], [2.9, 3.12], [2.92, 3.07]];
const CAB_LOW: readonly Pt[] = [[1.98, 2.66], [2.01, 2.55], [2.13, 2.45], [2.4, 2.39], [2.7, 2.385], [2.83, 2.41], [2.9, 2.5], [2.92, 2.72], [2.92, 3.07]];
/** The coloured body's foot over the dark skirt, sweeping up to the bogie's bay. */
const FOOT_SIDE: readonly Pt[] = [[0.4, 0.615], [0.75, 0.63], [1.09, 0.7], [1.3, 0.77], [1.52, 0.86], [1.85, 1.01], [2.3, BAY.y + 0.005], [JOIN, BAY.y + 0.005]];
/** The coupler cover's seam [z, y]: its top between the lamps, its side and its foot. */
const COVER: readonly Pt[] = [[0, 1.503], [0.25, 1.505], [0.45, 1.512], [0.64, 1.527]];
const COVER_SIDE: readonly Pt[] = [[0.755, 1.53], [0.77, 1.2], [0.775, 0.95], [0.77, 0.75], [0.73, 0.685], [0.65, 0.672], [0.3, 0.67], [0, 0.67]];

const HOLE = "hole";
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z), d]);
const zero = (p: Pt): Pt => [0, p[1]];

/** How a livery paints the nose. */
export interface NosePaint {
  /** The body's paint over the nose. */
  base: string;
  /**
   * The yellow. `smile` (Virgin, 2002): an arc under the mask, its outer edge round the lamps and up beside
   * the mask to the roof's edge. `front` (Avanti, 2019): the whole lower front between two upright edges,
   * two short horns over the lamps; higher up the body's paint meets the mask.
   */
  yellow: "smile" | "front";
  /** The body's paint behind the cab: from the rear of a pale sweep back (Virgin). */
  sweep?: { pale: string; behind: string; over: string };
  /** Over the windscreen's head a second, yellow line (Avanti). */
  brow?: true;
  lettering: (p: NosePen) => void;
}

/** The smile's outer edge: under the mask on the cover, round the lamps, up beside the mask, along the roof's edge. */
const SMILE_FRONT: readonly Pt[] = [[0, 0.875], [0.25, 0.892], [0.48, 0.94], [0.7, 1.04], [0.88, 1.18], [1.03, 1.35]];
const SMILE_SIDE: readonly Pt[] = [[0.38, 1.53], [0.57, 1.73], [0.8, 1.98], [1.02, 2.24], [1.25, 2.43], [1.49, 2.6], [1.82, 2.84], [2.13, 3.04], [2.5, 3.23], [2.93, 3.335], [3.5, 3.36], [5.3, 3.375], [JOIN, 3.41]];
/** Avanti's yellow edge down the front's corner and the horn's outer edge over the lamp. */
const YELLOW_EDGE: readonly Pt[] = [[0.965, 1.6], [0.955, 1.45], [0.925, 1.25], [0.885, 1.05], [0.84, 0.88], [0.79, 0.7], [0.775, 0.6]];
const HORN: readonly Pt[] = [[0.55, 1.99], [0.66, 2.13], [0.78, 2.235], [0.9, 2.33]];
/** The pale sweep behind Virgin's red end: the red's rear edge, the sweep's own. */
const SWEEP_FRONT: readonly Pt[] = [[2.58, 1.06], [2.88, 1.45], [3.2, 1.95], [3.4, 2.15], [3.72, 2.42], [4.1, 2.68], [4.6, 2.93], [5.05, 3.1], [5.5, 3.265]];
const SWEEP_BACK: readonly Pt[] = [[3.3, 1.06], [3.53, 1.5], [3.72, 2.0], [3.85, 2.22], [4.05, 2.47], [4.35, 2.7], [4.8, 2.93], [5.35, 3.12], [6.0, 3.265]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(o: NosePaint): PaintField[] {
  const c = NOSE_BOGIE;
  const bayTop = CHART.side([[c + BAY.top[0], BAY.y], [c + BAY.top[1], BAY.y]]);
  const share = (p: Pt): number => c + BAY.low[0] + ((p[1] - c - BAY.top[0]) * (BAY.low[1] - BAY.low[0])) / (BAY.top[1] - BAY.top[0]);
  const bayLow = bayTop.map((p): Pt => [3, share(p)]), belly = bayLow.map((p): Pt => [4, p[1]]);
  const mask = round(MASK_FRONT, MASK_SIDE);
  const screen = curve([...SCREEN_FOOT.map(onFront), ...above(SCREEN_TOP)]);
  // the rubber round the pane, 4 cm wide
  const inner = screen.map((p, i): Pt => {
    const [a, b] = [screen[Math.max(0, i - 1)]!, screen[Math.min(screen.length - 1, i + 1)]!], [du, dd] = [b[0] - a[0], (b[1] - a[1]) / 1.5], l = Math.hypot(du, dd) || 1;
    return i === 0 ? [0, p[1] + 0.04] : i === screen.length - 1 ? [0, p[1] - 0.035] : [Math.max(0, p[0] - (dd / l) * 0.035), p[1] + (du / l) * 0.04];
  });
  const front = (t: readonly Pt[]): Pt[] => curve(t).map(onFront);
  const lampIn = front(LAMP_IN), lampOut = front(LAMP_OUT);
  const disc = (z: number, y: number, r: number, n = 14): Pt[] => Array.from({ length: n }, (_, i): Pt => { const w = (i / n) * 2 * Math.PI; return onFront([z + r * Math.cos(w), y + r * Math.sin(w)]); });
  /** The lamp's outline drawn in toward its middle by a share. */
  const glassIn = shrunk([...lampOut, ...[...lampIn].reverse().slice(1, -1)], 0.88);
  const lens = [glassIn.slice(0, lampOut.length), [glassIn[0]!, ...glassIn.slice(lampOut.length).reverse(), glassIn[lampOut.length - 1]!]] as const;
  const arc = [...curve(above(ARC_TOP)), ...CHART.side(ARC_SIDE)];
  const cabMid: Pt = [2.5, 2.77];
  const cab = (k: number): Pt[][] => {
    const [t, l] = [CAB_TOP, CAB_LOW].map((e) => curve(e).map(([d, y]): Pt => CHART.ofSide([cabMid[0] + (d - cabMid[0]) * k, cabMid[1] + (y - cabMid[1]) * k])));
    const mid = CHART.ofSide(cabMid);
    return [t!, l!].flatMap((e) => e.slice(1).map((p, i): Pt[] => [mid, e[i]!, p]));
  };
  const footFront: readonly Pt[] = [[0, 0.61], [0.4, 0.61], [0.7, 0.612]];
  const foot = round(footFront, FOOT_SIDE);
  const roofSeam = [[0, 4.05], [0.25, 3.95], [0.5, 3.65], [0.75, 3.38], [0.93, 3.22], [1.05, 3.12]] as Pt[];
  const seam = (t: readonly Pt[], w = 0.014): Pt[][] => line(t, w, 1.3);
  const out: PaintField[] = [
    { mat: HOLE, parts: [...between(bayTop, bayLow), ...between(bayLow, belly)] },
    { mat: "lampHead", parts: [disc(0.92, 1.715, 0.085)] },
    { mat: "lampRed", parts: [disc(1.09, 1.86, 0.045, 10)] },
    { mat: "lampBowl", parts: [disc(0.92, 1.715, 0.118), disc(1.08, 1.79, 0.1, 10)] },
    { mat: "lampGlass", parts: between(lens[0], lens[1]) },
    { mat: "lampFrame", parts: between(lampIn, lampOut) },
    { mat: "screenGlass", parts: between(inner, inner.map(zero)) },
    { mat: "screenRim", parts: between(screen, screen.map(zero)) },
    { mat: "cantLine", parts: line(arc, 0.032, 1.3) },
  ];
  if (o.brow) out.push({ mat: "smile", parts: line(curve(above([[0, 1.895], [0.3, 1.895], [0.6, 1.895], [0.76, 1.888]])), 0.024, 1.3) });
  // the dome's panel joint, its paler paint behind the line over the windscreen
  const dome = [...curve(above(ARC_TOP)), ...CHART.side([[2.12, 3.09], [2.3, 3.2], [2.62, 3.33], [2.95, 3.405], [3.5, ROOF_EDGE], [JOIN, ROOF_EDGE]])];
  out.push({ mat: "domeSeam", parts: seam(curve(above(roofSeam))) });
  out.push({ mat: "domeG", parts: strip(dome, [[0, 1.94], ...ROWS.filter((d) => d > 1.94).map((d): Pt => [0, d])]) });
  out.push({ mat: "hoodSeam", parts: seam(round([[0, 2.13], [0.3, 2.145], [0.52, 2.175], [0.72, 2.23], [0.87, 2.285], [0.95, 2.33]], [], 2)) });
  out.push({ mat: "cabMask", parts: between(mask, mask.map(zero)) });
  // the nose section's joint from the mask round the lamp and down the side, the cab's side panel
  const joint: readonly Pt[] = [[0.95, 2.26], [1.08, 2.185], [1.19, 2.12]];
  out.push({ mat: "panelSeam", parts: [
    ...seam([...round(joint, [], 1), ...[[0.915, 2.0], [0.9, 1.75], [0.815, 1.45], [0.735, 1.3]].map((p) => CHART.ofSide(p as Pt))], 0.01),
    ...seam([[2.95, 3.25], [2.94, 2.75], [2.93, 2.22]].map((p) => CHART.ofSide(p as Pt)), 0.01),
    ...seam([[1.82, 2.215], [2.93, 2.215]].map((p) => CHART.ofSide(p as Pt)), 0.01),
    ...seam([[1.82, 2.215], [1.8, 1.8], [1.79, 1.4], [1.72, 1.2], [1.62, 1.12]].map((p) => CHART.ofSide(p as Pt)), 0.01),
  ] });
  out.push({ mat: "cabGlass", parts: cab(0.94) }, { mat: "cabRim", parts: cab(1.03) });
  if (o.yellow === "smile") {
    const edge = round(SMILE_FRONT, SMILE_SIDE);
    // everything ahead of the edge that the mask and the lamps leave: round the tip, then the band up beside the mask
    const tip = edge.filter((p) => p[1] <= 0.8), [q, a] = [tip[tip.length - 1]!, CHART.ofSide([0.75, edgeAt(MASK_SIDE, 0.75)])];
    out.push({ mat: "smile", parts: [...between(tip, tip.map((p): Pt => [p[0], 0])), [[0, 0], [0, 0.16], a, q, [q[0], 0]], ...between([q, ...edge.filter((p) => p[1] > 0.8)], [a, ...mask.filter((p) => p[1] > 0.75)])] });
  } else {
    const down = round(YELLOW_EDGE, [], 2), horn = HORN.map((p) => CHART.ofSide(p)).reverse();
    const edge = [CHART.ofSide([0.9, edgeAt(MASK_SIDE, 0.9)]), ...horn, ...down, [4, down[down.length - 1]![1]] as Pt];
    out.push({ mat: "smile", parts: [...between(edge, edge.map((p): Pt => [p[0], 0])), [[0, 0], [0, 0.16], [edge[0]![0], edge[0]![1]], [edge[0]![0], 0]]] });
  }
  if (o.sweep) {
    const side = (t: readonly Pt[]): Pt[] => curve(t).map((p) => CHART.ofSide(p));
    const [f, b] = [side(SWEEP_FRONT), side(SWEEP_BACK)];
    out.push({ mat: "skirtG", parts: between(foot, foot.map((p): Pt => [4, p[1]])) });
    // over the line along the cantrail the body's own red
    out.push({ mat: o.sweep.over, parts: strip(CHART.side([[2.9, 3.28], [JOIN, 3.28]]), CHART.side([[2.9, 3.6], [JOIN, 3.6]])) });
    out.push({ mat: o.sweep.pale, parts: between(f, b) });
    out.push({ mat: o.sweep.behind, parts: between(b, b.map((p): Pt => [p[0], JOIN])) });
  } else out.push({ mat: "skirtG", parts: between(foot, foot.map((p): Pt => [4, p[1]])) });
  return out;
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The leading bogie's bay: its end walls, its ceiling, the skirts' thickness round the opening. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), c = NOSE_BOGIE, T = 0.05, roofY = BODY.B;
  const [a, b] = [c + BAY.top[0], c + BAY.top[1]];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const half = (d: number, y: number): number => CHART.point(CHART.ofSide([d, y])[0], d)[2];
  m.scope("bogie bay", () => {
    for (const [k, w] of [[0, -1], [1, 1]] as const) {
      const top = c + BAY.top[k], low = c + BAY.low[k], u0 = CHART.ofSide([top, BAY.y])[0];
      const us = [u0, ...COLS.filter((u) => u > u0 + 0.01 && u < 3).flatMap((u, i, all) => [((i ? all[i - 1]! : u0) + u) / 2, u]), 3];
      const steps = [[top, roofY, half(top, roofY) - 0.004] as Vec3, ...us.map((u): Vec3 => CHART.point(u, top + ((low - top) * (u - u0)) / (3 - u0)))];
      for (let i = 0; i + 1 < steps.length; i++) {
        const [[d0, y0, z0], [d1, y1, z1]] = [steps[i]!, steps[i + 1]!];
        quad([X(d0), y0, z0], [X(d0), y0, -z0], [X(d1), y1, -z1], [X(d1), y1, z1], [w * e, 0, 0]);
      }
    }
    const ds = [a, ...ROWS.filter((d) => d > a + 1e-6 && d < b - 1e-6), b];
    for (let i = 0; i + 1 < ds.length; i++) {
      const [p, q] = [ds[i]!, ds[i + 1]!], z = (d: number, y: number): number => half(d, y) - T;
      quad([X(p), roofY, z(p, roofY)], [X(q), roofY, z(q, roofY)], [X(q), roofY, -z(q, roofY)], [X(p), roofY, -z(p, roofY)], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad([X(p), roofY, s * z(p, roofY)], [X(q), roofY, s * z(q, roofY)], [X(q), BAY.y, s * z(q, BAY.y)], [X(p), BAY.y, s * z(p, BAY.y)], [0, 0, -s]);
        quad([X(p), BAY.y, s * half(p, BAY.y)], [X(q), BAY.y, s * half(q, BAY.y)], [X(q), BAY.y, s * z(q, BAY.y)], [X(p), BAY.y, s * z(p, BAY.y)], [0, -1, 0]);
      }
    }
  });
}

/** The black air dam under the bumper: its upper ring behind the skin's lower edge, its lip low over the rail [d, z, y]. */
const DAM_TOP: ReadonlyArray<Vec3> = [[0.16, 0, 0.64], [0.17, 0.45, 0.64], [0.21, 0.66, 0.64], [0.34, 0.78, 0.64], [0.7, 0.85, 0.62], [1.2, 0.86, 0.58], [1.7, 0.86, 0.46]];
const DAM_LIP: ReadonlyArray<Vec3> = [[0.3, 0, 0.21], [0.32, 0.42, 0.21], [0.4, 0.62, 0.215], [0.6, 0.74, 0.225], [0.95, 0.81, 0.25], [1.4, 0.84, 0.29], [1.95, 0.86, 0.34]];
function airDam(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), n = DAM_LIP.length;
  const at = (p: Vec3, s: number): Vec3 => [X(p[0]), p[2], s * p[1]];
  m.scope("air dam", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const [a, b, c, d] = [at(DAM_TOP[i]!, s), at(DAM_TOP[i + 1]!, s), at(DAM_LIP[i + 1]!, s), at(DAM_LIP[i]!, s)];
      const v = cross(sub(b, a), sub(d, a)), k = dot(v, [e * 0.6, 0, s]) < 0 ? -1 : 1;
      m.facets("dam", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
      const [p, q]: [Vec3, Vec3] = [[c[0], c[1], 0], [d[0], d[1], 0]];
      m.facets("under", i ? [d, c, p, d, p, q] : [d, c, p], [0, -1, 0]);
    }
    const [a, b] = [at(DAM_TOP[n - 1]!, 1), at(DAM_LIP[n - 1]!, 1)];
    m.facets("under", [a, [a[0], a[1], -a[2]], [b[0], b[1], -b[2]], a, [b[0], b[1], -b[2]], b], [-e, 0, 0]);
  });
}

/** A rectangle as two loose triangles. */
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

/** Lettering and marks laid on the nose. */
export interface NosePen {
  /** Loose triangles seen from ahead [z, y] (z to the viewer's right). */
  front: (mat: string, tris: readonly Pt[], proud?: number) => void;
  /** Loose triangles on both sides, [u, y] with u from `d0` to the right as one reads it, `w` wide in all. */
  sides: (mat: string, d0: number, w: number, tris: readonly Pt[], proud?: number) => void;
  /** Loose triangles [d, y] on both sides, mirrored. */
  both: (mat: string, tris: readonly Pt[], proud?: number) => void;
}

/** A bold line through points, as triangles. */
export function strokes(pts: readonly Pt[], w: number): Pt[] {
  const out: Pt[] = [];
  // in short pieces, for a surface that bends under them
  const all = pts.slice(0, -1).flatMap((a, i): Pt[] => { const b = pts[i + 1]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.16)); return Array.from({ length: n }, (_, k): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  all.push(pts[pts.length - 1]!);
  for (let i = 0; i + 1 < all.length; i++) {
    const [a, b] = [all[i]!, all[i + 1]!], [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy) || 1, [nx, ny] = [(-dy / l) * (w / 2), (dx / l) * (w / 2)];
    out.push([a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] - nx, a[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]);
  }
  return out;
}
/** A word h tall squeezed or spread to `w` wide, from u 0, leaning forward. */
export function word(text: string, w: number, h: number, stroke: number, lean = 0.12): Pt[] {
  const [cw, gap] = [h * 0.58, h * 0.2], k = w / strokeWidth(text, cw, gap);
  return strokeText(text, 0, 0, h, cw, gap, false, stroke).map(([u, v]): Pt => [u * k + v * lean, v]);
}

/** The triangle of Avanti's mark as an outline [d, y], its foot toward the car's rear: moved to `d0`, its foot at y0, k times the size behind the cab. */
export const markAt = (d0: number, y0: number, k: number): Pt[] => strokes([[6.63, 3.02], [6.16, 2.07], [7.02, 1.63], [6.63, 3.02]].map(([d, y]): Pt => [d0 + (d! - 6.63) * k, y0 + (y! - 1.63) * k]), 0.045 * Math.sqrt(k));

function details(m: MeshBuilder, X: At, o: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  const pen: NosePen = {
    front: (mat, tris, proud = 0.005) => m.facets(mat, tris.map(([z, y]): Vec3 => {
      // on the flat facets, off them along the surface's normal
      const q = onFront([Math.abs(z), y]), w = e * z < 0 ? 1 : -1, [a, b] = [CHART.off(X, q[0], q[1], w, 0), CHART.off(X, q[0], q[1], w, proud)];
      return [X(q[1]) + b[0] - a[0], y + b[1] - a[1], w * Math.abs(z) + b[2] - a[2]];
    }), [e, 0.4, 0]),
    sides: (mat, d0, w, tris, proud = 0.006) => {
      for (const s of [1, -1]) {
        const run = s * e < 0;
        m.facets(mat, tris.map(([u, y]) => { const d = run ? d0 + u : d0 + w - u, q = CHART.ofSide([d, y]); return CHART.off(X, q[0], d, s, proud); }), [0, 0, s]);
      }
    },
    both: (mat, tris, proud = 0.01) => { for (const s of [1, -1]) m.facets(mat, tris.map((p) => CHART.off(X, CHART.ofSide(p)[0], p[0], s, proud)), [0, 0, s]); },
  };
  m.scope("lettering", () => o.lettering(pen));
  // the coupler cover's seam round its corners
  m.scope("cover seam", () => {
    const half = [...curve(COVER), ...curve(COVER_SIDE)];
    pen.front("panelSeam", [1, -1].flatMap((s) => strokes(half.map(([z, y]): Pt => [s * z, y]), 0.013)), 0.004);
  });
  // the two grilles of round holes in the mask
  m.scope("mask grilles", () => {
    const tris: Pt[] = [];
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const z = 0.435 + i * 0.038 + (j % 2) * 0.012, y = 1.955 + j * 0.034 + i * 0.012, r = 0.0135;
      const p = [0, 1, 2, 3, 4, 5].map((k): Pt => [s * (z + r * Math.cos((k * Math.PI) / 3)), y + r * Math.sin((k * Math.PI) / 3)]);
      for (let k = 1; k < 5; k++) tris.push(p[0]!, p[k]!, p[k + 1]!);
    }
    pen.front("slot", tris, 0.003);
  });
  // the coupler's slot in the cover's foot, off the centre
  m.scope("coupler slot", () => {
    const z = 0.105, p: Pt[] = [[z - 0.05, 0.68], [z + 0.05, 0.68], [z + 0.05, 0.8], [z + 0.03, 0.84], [z, 0.855], [z - 0.03, 0.84], [z - 0.05, 0.8]], tris: Pt[] = [];
    for (let k = 1; k + 1 < p.length; k++) tris.push(p[0]!, p[k]!, p[k + 1]!);
    pen.front("slot", tris, 0.004);
  });
  // the marker lamp high on the dome
  m.scope("roof lamp", () => {
    for (const [mat, r, h] of [["domeSeam", 0.12, 0.009], ["roofLamp", 0.1, 0.013]] as const) {
      const p = Array.from({ length: 12 }, (_, i): Pt => [r * Math.cos((i * Math.PI) / 6), 2.25 + r * 0.9 * Math.sin((i * Math.PI) / 6)]), tris: Vec3[] = [];
      for (let k = 1; k + 1 < p.length; k++) tris.push(...[p[0]!, p[k]!, p[k + 1]!].map(([z, d]) => onTop(z, d, h)));
      m.facets(mat, tris, [e * 0.5, 1, 0]);
    }
  });
  // the wipers: one parked up along the pillar, one across the screen's foot
  m.scope("wipers", () => {
    const run = (pts: readonly Pt[], r: number): void => { for (let i = 0; i + 1 < pts.length; i++) m.rod("wiperArm", onTop(-e * pts[i]![0], pts[i]![1], 0.03), onTop(-e * pts[i + 1]![0], pts[i + 1]![1], 0.03), r, 5); };
    run([[-0.44, 0.63], [-0.66, 0.86], [-0.77, 1.2]], 0.018);
    run([[-0.7, 0.95], [-0.8, 1.3], [-0.82, 1.65]], 0.012);
    run([[0.52, 0.64], [0.2, 0.84], [0, 0.94]], 0.018);
    run([[0.12, 0.9], [-0.15, 0.96], [-0.52, 0.97]], 0.014);
    for (const z of [-0.44, 0.52]) m.rod("wiperArm", onTop(-e * z, 0.63, -0.01), onTop(-e * z, 0.63, 0.05), 0.035, 8);
  });
  // the recessed step beside the cab, the lamp's lock
  m.scope("side marks", () => {
    pen.sides("panelSeam", 1.13, 0.15, [...rect(0, 0.15, 2.1, 2.108), ...rect(0, 0.15, 1.86, 1.868), ...rect(0, 0.008, 1.868, 2.1), ...rect(0.142, 0.15, 1.868, 2.1)], 0.004);
    pen.sides("slot", 1.18, 0.05, rect(0, 0.05, 1.9, 1.95), 0.005);
  });
  // tow hooks' plates on the dark skirt ahead of the bogie
  m.scope("skirt marks", () => pen.sides("markPale", 1.78, 0.2, [...rect(0, 0.055, 0.72, 0.88), ...rect(0.1, 0.155, 0.76, 0.92)], 0.006));
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawClass390Nose(m: MeshBuilder, X: At, o: NosePaint): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(o), o.base, HOLE));
    bay(m, X);
    airDam(m, X);
    details(m, X, o);
  });
}
