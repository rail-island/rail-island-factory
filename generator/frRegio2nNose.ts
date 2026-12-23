// The cab of the Regio 2N (assets/sncf-regio2n/SOURCES.md), measured with cameras fitted jointly to six
// photographs: 003XL at Longueau, 050R near Paris, 008R at Montereau, 070L at Cannes, 117M at Beauvais
// and Z 55503; most landmarks agree within 3 px, 2 - 5 cm. Heights above the rail, d metres behind the
// nose's tip, z across. The type has one nose moulding; the liveries differ in paint alone.
//
// Its surfaces: the windscreen in its black surround, sunk between two raised fins whose inner cheeks
// are dark grey; the dark dome over it with three lamps; the bonnet under it, dark down to a smile-shaped
// band in the livery's colour, the lip over the coupler's recess; the almond lamps between bonnet, fin
// and flank, their tips swept 0.9 m back along the side, a rim under them; the flank from the fins and
// the recess round to the cab door; the skirt and its lip across the recess's foot; the recessed cab door
// up to the joint with the coach body.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { between, laid, painted, put, rect, ribbon, word, type Face, type Field, type Poly } from "./frRegiolisNose.ts";

type At = (d: number) => number;

/**
 * The double-deck body: half width, the skirt's hem, its top over the bogies, the height up to which the
 * side stands upright, the crown; over that the section is a quarter superellipse about ROUND.
 */
export const BODY = { W: 1.495, B: 0.47, A: 0.845, S: 2.93, C: 4.32 } as const;
const ROUND = 3.05;
const POWER = 2.2;
/** The half width at a height. */
export const sect = (y: number): number => (y <= ROUND ? BODY.W : BODY.W * Math.max(0, 1 - ((y - ROUND) / (BODY.C - ROUND)) ** POWER) ** (1 / POWER));
/** The section's stations over the upright side, [y, z]. */
export const ARC: Pt[] = [2.93, 3.05, 3.25, 3.48, 3.68, 3.86, 4.02, 4.16, 4.265].map((y): Pt => [y, sect(y)]);
/** The cab door's jambs behind the tip; the coach body starts at the second. */
export const JAMB: Pt = [2.3, 3.4];
export const JOIN = JAMB[1];
/** The coupling plane ahead of the tip. */
export const REACH = 0.2;

// ---------------------------------------------------------------------------
// tables

/** The fin's front edge from the lamp's upper corner up to the dome's edge, and the glass's edge at the same stations. */
const FIN: Vec3[] = [[0.3, 2.165, 0.838], [0.45, 2.4, 0.875], [0.6, 2.65, 0.92], [0.75, 2.89, 0.955], [0.93, 3.13, 0.975], [1.14, 3.37, 0.975], [1.35, 3.57, 0.965], [1.565, 3.77, 0.95]];
const GLASS: Vec3[] = [[0.56, 2.385, 0.69], [0.645, 2.55, 0.785], [0.78, 2.77, 0.858], [0.93, 2.97, 0.888], [1.087, 3.17, 0.902], [1.23, 3.35, 0.91], [1.368, 3.52, 0.916], [1.49, 3.67, 0.92]];
/** The bonnet's side edge: the glass's corner, the fin's foot, down the lamp to the recess's corner; its middle at the same rows. */
const LAMP_TOP: Vec3 = FIN[0]!;
const LAMP_FOOT: Vec3 = [0.087, 1.66, 0.622];
const BONNET_MIDDLE: Pt[] = [[0.51, 2.385], [0.36, 2.28], [0.215, 2.165], [0.15, 2.05], [0.09, 1.92], [0.05, 1.79], [0.035, 1.66], [0.05, 1.545]];
const BONNET_ROWS = [0, 0.227, 0.487, 0.743, 1];

/** The lamp from the bonnet to its tip: its upper edge along the fin's foot and the flank, its lower edge. */
const LAMP_HIGH: Vec3[] = [FIN[0]!, [0.4, 2.187, 0.945], [0.5, 2.21, 1.03], [0.6, 2.235, 1.11], [0.7, 2.255, 1.18], [0.8, 2.271, 1.245], [0.89, 2.283, 1.305], [0.97, 2.29, 1.36]];
const LAMP_LOW: Vec3[] = [LAMP_FOOT, [0.17, 1.675, 0.755], [0.275, 1.715, 0.87], [0.395, 1.78, 0.985], [0.52, 1.87, 1.105], [0.67, 1.995, 1.215], [0.82, 2.13, 1.295], [0.97, 2.29, 1.36]];
/** The rim's lower edge, from the recess's corner to the level seam behind the lamp. */
const RIM: Vec3[] = [[0.17, 1.55, 0.68], [0.34, 1.575, 0.825], [0.49, 1.63, 0.95], [0.64, 1.73, 1.09], [0.82, 1.87, 1.215], [0.98, 2.0, 1.29], [1.14, 2.16, 1.345], [1.3, 2.31, 1.385]];
/** The recess's corner under the bonnet's lip. */
const CORNER: Vec3 = [0.1, 1.585, 0.565];

/** The flank under the rim, level lines from the recess's edge back to the cab door: the rim, three of the body, the skirt's seam, two of the skirt, its hem. */
const LOW: Vec3[][] = [
  [...RIM, [1.7, 2.32, 1.45], [2.3, 2.325, 1.495]],
  [[0.155, 1.39, 0.71], [0.34, 1.42, 0.9], [0.49, 1.46, 1.03], [0.64, 1.53, 1.145], [0.82, 1.62, 1.25], [0.98, 1.7, 1.315], [1.14, 1.78, 1.36], [1.3, 1.86, 1.395], [1.7, 1.93, 1.46], [2.3, 1.95, 1.495]],
  [[0.14, 1.24, 0.775], [0.34, 1.25, 0.955], [0.49, 1.27, 1.075], [0.64, 1.3, 1.175], [0.82, 1.34, 1.265], [0.98, 1.38, 1.325], [1.14, 1.42, 1.37], [1.3, 1.46, 1.4], [1.7, 1.5, 1.462], [2.3, 1.52, 1.495]],
  [[0.135, 1.1, 0.8], [0.34, 1.1, 0.985], [0.49, 1.1, 1.095], [0.64, 1.1, 1.185], [0.82, 1.1, 1.268], [0.98, 1.1, 1.325], [1.14, 1.1, 1.368], [1.3, 1.1, 1.4], [1.7, 1.1, 1.46], [2.3, 1.1, 1.495]],
  [[0.155, 0.975, 0.805], [0.34, 0.96, 0.985], [0.49, 0.95, 1.09], [0.64, 0.94, 1.18], [0.82, 0.93, 1.262], [0.98, 0.92, 1.317], [1.14, 0.91, 1.36], [1.3, 0.9, 1.393], [1.7, 0.875, 1.455], [2.3, 0.86, 1.495]],
  [[0.17, 0.76, 0.805], [0.34, 0.75, 0.96], [0.49, 0.74, 1.055], [0.64, 0.735, 1.14], [0.82, 0.73, 1.222], [0.98, 0.725, 1.275], [1.14, 0.72, 1.315], [1.3, 0.72, 1.35], [1.7, 0.8, 1.448], [2.3, 0.855, 1.492]],
  [[0.185, 0.6, 0.8], [0.34, 0.585, 0.93], [0.49, 0.575, 1.015], [0.64, 0.565, 1.085], [0.82, 0.555, 1.15], [0.98, 0.55, 1.19], [1.14, 0.545, 1.225], [1.3, 0.57, 1.285], [1.7, 0.745, 1.435], [2.3, 0.85, 1.488]],
  [[0.215, 0.42, 0.79], [0.34, 0.41, 0.865], [0.49, 0.4, 0.92], [0.64, 0.39, 0.965], [0.82, 0.38, 1.015], [0.98, 0.38, 1.065], [1.14, 0.395, 1.125], [1.3, 0.455, 1.225], [1.7, 0.71, 1.425], [2.3, 0.845, 1.483]],
];
/** The flank over the lamp, level lines from the fin's front edge over its fold to the cab door: the first along the lamp, the last the dome's edge. */
const HIGH: Vec3[][] = [
  [FIN[0]!, [0.6, 2.235, 1.11], [0.97, 2.29, 1.36], [1.3, 2.31, 1.385], [1.7, 2.32, 1.45], [2.3, 2.325, 1.495]],
  [FIN[1]!, [0.69, 2.46, 1.195], [0.98, 2.5, 1.29], [1.32, 2.53, 1.383], [1.75, 2.56, 1.452], [2.3, 2.58, 1.495]],
  [FIN[2]!, [0.85, 2.71, 1.21], [1.12, 2.75, 1.295], [1.45, 2.79, 1.385], [1.82, 2.82, 1.45], [2.3, 2.84, 1.495]],
  [FIN[3]!, [1.02, 2.94, 1.215], [1.28, 2.98, 1.3], [1.58, 3.01, 1.385], [1.9, 3.03, 1.445], [2.3, ROUND, 1.495]],
  [FIN[4]!, [1.2, 3.15, 1.21], [1.44, 3.18, 1.29], [1.7, 3.21, 1.36], [1.98, 3.24, 1.42], [2.3, 3.26, sect(3.26)]],
  [FIN[5]!, [1.4, 3.37, 1.2], [1.6, 3.395, 1.265], [1.82, 3.42, 1.325], [2.05, 3.44, 1.37], [2.3, 3.46, sect(3.46)]],
  [FIN[6]!, [1.6, 3.575, 1.175], [1.76, 3.595, 1.21], [1.93, 3.615, 1.25], [2.11, 3.64, 1.28], [2.3, 3.66, sect(3.66)]],
  [FIN[7]!, [1.78, 3.835, 0.985], [1.9, 3.875, 1.0], [2.03, 3.915, 1.01], [2.16, 3.95, 1.02], [2.3, 3.98, sect(3.98)]],
];
/** The fold where the fin turns into the flank, seen from the side; past the dome's shoulder its line runs on to the roof. */
export const FOLD: Pt[] = [[0.55, 2.24], [0.69, 2.46], [0.85, 2.71], [1.02, 2.94], [1.2, 3.15], [1.4, 3.37], [1.6, 3.575], [1.8, 3.71], [2.05, 3.79], [2.31, 3.84]];

// ---------------------------------------------------------------------------
// drawing on grids

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const norm = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A triangle facing along w (default out of the cab); none where it has no area. */
function facing(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Face[], w?: Vec3): void {
  const q = cross(minus(b, a), minus(c, a)), l = norm(q);
  if (l < 1e-6) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const v: Vec3 = w === undefined ? [mid[0] - Math.max(1.7, mid[0]), mid[1] - Math.min(2.6, Math.max(0.9, mid[1])), mid[2]] : w;
  const k = q[0] * v[0] + q[1] * v[1] + q[2] * v[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names a cell's colour ("" leaves it open). */
function cells(g: ReadonlyArray<readonly Vec3[]>, paint: (i: number, j: number) => string, w?: Vec3): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (norm(minus(a, c)) <= norm(minus(b, d))) { facing(mat, a, b, c, out, w); facing(mat, a, c, d, out, w); }
    else { facing(mat, a, b, d, out, w); facing(mat, b, c, d, out, w); }
  }
  return out;
}
function areaOf(p: Poly): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
export const turnedLeft = (p: Poly): Poly => (areaOf(p) >= 0 ? p : p.map((_, i): Pt => p[p.length - 1 - i]!));
export const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
export const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);

// ---------------------------------------------------------------------------
// the surfaces

/** A place on the windscreen: share f of the half width, station k of the glass's edge; its middle stands a little ahead. */
function screenPoint(f: number, k: number): Vec3 {
  const i = Math.min(GLASS.length - 2, Math.floor(k)), o = mix(GLASS[i]!, GLASS[i + 1]!, k - i), g = 1 - Math.pow(Math.abs(f), 2.2);
  return [o[0] - 0.05 * g, o[1], o[2] * f];
}
const SCREEN_SHARES: readonly number[] = [0, 0.32, 0.6, 0.8, 0.915, 1];
const SCREEN_ROWS: readonly number[] = [0, 0.32, 1, 2, 3, 4, 5, 5.95, 6.45, 7];
const SCREEN: Vec3[][] = SCREEN_ROWS.map((k) => SCREEN_SHARES.map((f) => screenPoint(f, k)));
/** The glass in its black surround, the sunblind behind its upper edge. */
const screenMat = (k: number, j: number): string => (j > 3 || k === 0 || k === 8 ? "maskBlack" : k === 7 && j < 3 ? "blind" : "screenGlass");
const SCREEN_SKIN = cells(SCREEN, screenMat);

/** The bonnet's side edge, row by row from the glass's corner to the recess's. */
const BONNET_EDGE: Vec3[] = [GLASS[0]!, mix(GLASS[0]!, LAMP_TOP, 0.48), ...BONNET_ROWS.map((t): Vec3 => mix(LAMP_TOP, LAMP_FOOT, t)), CORNER];
const BONNET_SHARES: readonly number[] = [0, 0.28, 0.54, 0.78, 1];
const BONNET_GRID: Vec3[][] = BONNET_EDGE.map((q, r) => BONNET_SHARES.map((f): Vec3 => {
  const c = BONNET_MIDDLE[r]!, g = Math.pow(f, 2.4);
  return [c[0] + (q[0] - c[0]) * g, c[1] + (q[1] - c[1]) * g, q[2] * f];
}));
const BONNET_SKIN = cells(BONNET_GRID, () => "bonnet");
/** The smile's upper edge across the bonnet, [z, y]; under it the livery's colour. */
const SMILE: Pt[] = [[0, 1.685], [0.2, 1.7], [0.38, 1.745], [0.52, 1.815], [0.63, 1.91], [0.71, 2.01], [0.79, 2.125], [0.86, 2.23]];
const SMILE_FIELD: Field = { mat: "smile", polys: between(SMILE.map((p): Pt => [p[0], 1.4]), SMILE) };

const LAMP_GRID: Vec3[][] = LAMP_HIGH.map((p, i): Vec3[] => {
  const q = LAMP_LOW[i]!, bulge = 0.035 * Math.sin((Math.PI * i) / (LAMP_HIGH.length - 1));
  return [0, 0.3, 0.65, 1].map((t): Vec3 => { const o = mix(p, q, t), b = bulge * 4 * t * (1 - t); return [o[0] - b * 0.7, o[1], o[2] + b * 0.7]; });
});
const LAMP_SKIN = cells(LAMP_GRID, () => "lampSeal");
/** The lens inside its black seal, seen from ahead. */
const LENS: Poly[] = (() => {
  const high = LAMP_HIGH.map((p): Pt => [p[2], p[1]]), low = LAMP_LOW.map((p): Pt => [p[2], p[1]]), a: Pt[] = [], b: Pt[] = [];
  const at = (line: readonly Pt[], z: number): number => { let i = 0; while (i + 2 < line.length && line[i + 1]![0] < z) i++; const p = line[i]!, q = line[i + 1]!; return p[1] + ((q[1] - p[1]) * (z - p[0])) / (q[0] - p[0]); };
  // from the lamp's foot out to its tip: over the inner edge as far as the fin's corner, then along the upper one
  const inner: Pt[] = [low[0]!, high[0]!];
  for (const z of [0.66, 0.73, 0.8, 0.865, 0.94, 1.02, 1.1, 1.18, 1.25, 1.315]) {
    b.push([z, (z < 0.85 ? at(inner, z) - 0.055 : at(high, z)) - 0.02]);
    a.push([z, at(low, z) + 0.022]);
  }
  return between(a, b.map((p, i): Pt => [p[0], Math.max(p[1], a[i]![1] + 0.004)]));
})();
const RIM_SKIN: Face[] = (() => {
  const out = cells([LAMP_LOW.map((p, i): Vec3 => (i === LAMP_LOW.length - 1 ? p : [p[0], p[1], p[2]])), LAMP_LOW.map((p, i) => { const o = mix(p, RIM[i]!, 0.55); return [o[0] - 0.02, o[1], o[2] + 0.018] as Vec3; }), RIM], () => "rim");
  facing("rim", LAMP_FOOT, CORNER, RIM[0]!, out);
  return out;
})();
const LOW_SKIN = cells(LOW, (k) => (k < 4 ? "flank" : "skirtG"));
const HIGH_SKIN = cells(HIGH, () => "flank");
const CHEEK_SKIN = cells([GLASS, FIN], () => "cheek", [-0.3, 0.2, -1]);

/** The dome: columns across from the middle to the flank's upper line, rows from the trim back to the door's front jamb. */
const DOME_SHARES: readonly number[] = [0, 0.2, 0.4, 0.6, 0.78, 0.91, 1];
const DOME_ROWS: readonly number[] = [0, 0.16, 0.34, 0.54, 0.76, 1];
const domeFoot = (f: number): Vec3 => { const g = 1 - f * f; return [1.565 + 0.035 * g, 3.77 + 0.02 * g, 0.95 * f]; };
/** The section over the door's front jamb. */
const RING_TOP = 4.275;
const ring = (f: number): Vec3 => { const z = sect(3.98) * f, y = ROUND + (BODY.C - ROUND) * (1 - (z / BODY.W) ** POWER) ** (1 / POWER); return [JAMB[0], y - (BODY.C - RING_TOP) * (1 - f * f * f), z]; };
const DOME: Vec3[][] = DOME_SHARES.map((f, j): Vec3[] => {
  const p = domeFoot(f), q = ring(f), line = HIGH[7]!;
  if (j === DOME_SHARES.length - 1) return DOME_ROWS.map((t): Vec3 => {
    const d = p[0] + (q[0] - p[0]) * t;
    let i = 0;
    while (i + 2 < line.length && line[i + 1]![0] < d) i++;
    return mix(line[i]!, line[i + 1]!, (d - line[i]![0]) / (line[i + 1]![0] - line[i]![0]));
  });
  const g = f * f * f, c: Vec3 = [p[0] + (q[0] - p[0]) * (0.3 + 0.12 * g), p[1] + (q[1] - p[1]) * (0.78 - 0.2 * g), p[2] + (q[2] - p[2]) * 0.4];
  return DOME_ROWS.map((t): Vec3 => mix(mix(p, c, t), mix(c, q, t), t));
});
const DOME_SKIN = cells(DOME, () => "dome");
/** The dark trim between the glass and the dome. */
const TRIM_SKIN = cells([SCREEN_SHARES.map((f) => screenPoint(f, 7)), SCREEN_SHARES.map(domeFoot)], () => "trim");

/** What a livery paints on the cab. */
export interface NosePaint {
  /** The fields on the flank and the cab door, seen from the side; the rest is `flank`. */
  fields: readonly Field[];
  /** The number on the bonnet. */
  number: string;
  /** The livery's own marks, laid on the bonnet and the flank. */
  marks: (lay: NoseLayer) => void;
}
/** Lays outlines on the cab: `bonnet` in [u toward the viewer's right, y], `flank` in [u read from the left, y] about d. */
export interface NoseLayer {
  bonnet: (mat: string, polys: readonly Poly[], proud: number) => void;
  flank: (mat: string, polys: readonly Poly[], d: number, proud: number) => void;
}

// ---------------------------------------------------------------------------
// drawing

function wiper(m: MeshBuilder, X: At, e: number): void {
  // z toward the viewer's left is e * z here: one arm from the bonnet's middle to the blade on the viewer's left
  const on = (z: number, k: number, proud: number): Vec3 => {
    const i = Math.min(GLASS.length - 2, Math.floor(k)), w = mix(GLASS[i]!, GLASS[i + 1]!, k - i)[2], p = screenPoint(z / w, k);
    return [X(p[0] - proud * 0.8), p[1] + proud * 0.6, e * p[2]];
  };
  m.scope("wiper", () => {
    const pivot: Vec3 = [X(0.3), 2.33, e * -0.06], joint = on(0.36, 2.4, 0.06);
    m.rod("wiper", [X(0.46), 2.3, e * -0.06], pivot, 0.05, 8);
    m.rod("wiper", pivot, joint, 0.017, 4);
    m.rod("wiper", [X(0.31), 2.34, e * 0.02], on(0.4, 2.2, 0.06), 0.012, 4);
    m.rod("wiper", on(0.52, 0.75, 0.03), on(0.27, 4.0, 0.03), 0.018, 4);
    m.rod("wiper", joint, on(0.39, 2.4, 0.03), 0.014, 4);
    block(m, "wiper", Math.min(X(0.42), X(0.25)), Math.max(X(0.42), X(0.25)), 2.2, 2.265, Math.min(e * -0.2, e * 0.12), Math.max(e * -0.2, e * 0.12));
  });
}

/** The lamp: the clear lens in its black seal, one round projector, the red tail light a ring round the white one (008R shows it lit). */
function lamp(m: MeshBuilder, X: At, e: number, s: number): void {
  put(m, X, e, painted(LAMP_SKIN, "front", [{ mat: "lampGlass", polys: LENS }]), s);
  const on = (mat: string, z: number, y: number, r: number, n: number, proud: number): void => put(m, X, e, laid(LAMP_SKIN, "front", mat, [disc(z, y, r, r, n)], proud), s);
  on("lampRing", 0.985, 1.965, 0.105, 18, 0.004); on("lampBowl", 0.985, 1.965, 0.088, 18, 0.008); on("lampRed", 0.985, 1.965, 0.068, 14, 0.012); on("lampHead", 0.985, 1.965, 0.054, 14, 0.016);
  // the bright reflector running up to the tip
  put(m, X, e, laid(LAMP_SKIN, "front", "lampBowl", between([[1.12, 2.02], [1.2, 2.085], [1.27, 2.165]], [[1.12, 2.045], [1.2, 2.105], [1.27, 2.175]]), 0.004), s);
}

/** The recess round the coupler: its cheeks turned in from the flank's edge, the dark space behind, the lip across its foot. */
const LIP: Vec3[] = [[-0.01, 0.5, 0], [0.0, 0.505, 0.25], [0.04, 0.53, 0.5], [0.1, 0.56, 0.68], [0.185, 0.6, 0.8]];
const LIP_HEM: Vec3[] = [[0.05, 0.385, 0], [0.06, 0.387, 0.25], [0.095, 0.395, 0.5], [0.15, 0.408, 0.68], [0.215, 0.42, 0.79]];
function recess(m: MeshBuilder, X: At, e: number): void {
  const rail: Vec3[] = [CORNER, ...LOW.slice(0, 7).map((l) => l[0]!)], inner = rail.map((p): Vec3 => [p[0] + 0.28, p[1] - 0.03, Math.max(0.5, p[2] - 0.075)]);
  const v = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]], back = 1.05;
  for (const s of [1, -1]) m.scope("cheek", () => {
    for (let j = 0; j + 1 < rail.length; j++) {
      const a = rail[j]!, b = rail[j + 1]!, c = inner[j + 1]!, d = inner[j]!, low = j > 4;
      quad(m, low ? "recessLow" : "recessG", v(a, s), v(b, s), v(c, s), v(d, s), [e * 0.3, j === 0 ? -1 : 0, -s]);
      quad(m, "recessDark", v(d, s), v(c, s), v([back, c[1], c[2]], s), v([back, d[1], d[2]], s), [0, j === 0 ? -0.6 : 0, -s]);
    }
    put(m, X, e, cells([LIP, LIP_HEM], () => "skirtLip"), s);
    // the lip's upper face back into the recess
    const deep = LIP.map((p): Vec3 => [p[0] + 0.3, p[1] - 0.005, p[2]]);
    put(m, X, e, cells([LIP, deep], () => "skirtLip", [0, 1, 0]), s);
    put(m, X, e, cells([deep, deep.map((p): Vec3 => [back, p[1], p[2]])], () => "recessDark", [0, 1, 0]), s);
  });
  m.scope("recess", () => {
    quad(m, "recessDark", [X(back), 0.45, -0.85], [X(back), 0.45, 0.85], [X(back), 1.6, 0.85], [X(back), 1.6, -0.85], [e, 0, 0]);
    // under the bonnet's lip
    const lip = BONNET_GRID[7]!;
    for (const s of [1, -1]) for (let i = 0; i + 1 < lip.length; i++) {
      const a = lip[i]!, b = lip[i + 1]!;
      quad(m, "recessDark", v(a, s), v(b, s), v([back, 1.56, b[2]], s), v([back, 1.56, a[2]], s), [0, -1, 0]);
    }
  });
}

/** The Scharfenberg coupler with its cable box and hoses in the recess; the coupling plane 0.2 m ahead of the tip. */
function coupler(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  m.scope("coupler", () => {
    const head: Array<[number, number]> = [[-0.24, 0.87], [-0.17, 0.8], [0.17, 0.8], [0.24, 0.87], [0.24, 1.09], [0.17, 1.16], [-0.17, 1.16], [-0.24, 1.09]];
    const a = X(-REACH + 0.05), b = X(0.02);
    m.sweep("couplerSteel", "x", head, Math.min(a, b), head, Math.max(a, b));
    for (const k of [1, -1]) {
      const p = X(-REACH), q = X(-REACH + 0.06), r = ngon(12, 0.095, 0, e * k * 0.115, 0.98);
      m.sweep(k > 0 ? "couplerPale" : "couplerDark", "x", r, Math.min(p, q), r, Math.max(p, q));
    }
    cube("couplerDark", 0.02, 1.0, 0.89, 1.09, -0.12, 0.12);
    // the silver cable box over the head with its warning plates
    cube("couplerPale", -0.08, 0.14, 1.215, 1.365, -0.31, 0.31);
    for (const z of [-0.19, 0, 0.19]) cube(z === 0 ? "plateBlue" : "plateYellow", -0.084, -0.079, 1.255, 1.33, z - 0.042, z + 0.042);
    cube("couplerDark", 0.1, 0.9, 1.18, 1.24, -0.27, 0.27);
    m.rod("couplerPale", at(-0.02, 1.0, 0.24), at(-0.02, 1.0, 0.42), 0.045, 8);
    m.rod("hose", at(0.05, 1.25, 0.33), at(-0.03, 1.1, 0.42), 0.024, 6); m.rod("hose", at(-0.03, 1.1, 0.42), at(0.08, 0.82, 0.36), 0.024, 6);
    m.rod("hose", at(0.05, 1.25, -0.33), at(0.0, 1.0, -0.42), 0.024, 6); m.rod("hose", at(0.0, 1.0, -0.42), at(0.2, 0.75, -0.3), 0.024, 6);
    m.rod("couplerPale", at(-0.1, 0.83, -0.12), at(-0.08, 0.67, -0.42), 0.018, 6);
    m.rod("couplerSteel", at(-0.08, 0.82, 0.05), at(-0.04, 0.62, 0.02), 0.03, 6);
    cube("couplerDark", 0.45, 0.9, 0.7, 1.3, 0.4, 0.6); cube("couplerDark", 0.45, 0.9, 0.7, 1.3, -0.6, -0.4);
    cube("caseGrey", 0.15, 0.5, 1.42, 1.5, -0.4, 0.4);
  });
}

/** The recessed cab door between its jambs: [y, z] of its leaf. */
const LEAF_Z = 1.425;
const DOOR_TOP = 3.27;
const LEAF: Pt[] = [[1.02, LEAF_Z], [ROUND, LEAF_Z], [DOOR_TOP, sect(DOOR_TOP) - 0.07]];
/** The window's span and heights in the leaf. */
export const DROPLIGHT = [2.68, 3.0, 2.44, 3.03] as const;
/** A face or two in [d, y, z], upright or leaning in, facing out. */
const sheet = (d0: number, d1: number, line: readonly Pt[], mat: string): Face[] => cells(line.map((p): Vec3[] => [[d0, p[0], p[1]], [d1, p[0], p[1]]]), () => mat, [0, 0.2, 1]);

function cabDoor(m: MeshBuilder, X: At, e: number, s: number, fields: readonly Field[]): void {
  const [d0, d1] = JAMB, W = BODY.W, a = d0 + 0.12, b = d1 - 0.12;
  const v = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
  const upright: Pt[] = [[1.02, W], [ROUND, W], [DOOR_TOP, sect(DOOR_TOP)]];
  m.scope("cab door", () => {
    const faces = [...sheet(d0, a, upright, "flank"), ...sheet(b, d1, upright, "flank"), ...sheet(d0, d1, [[0.845, W], [1.02, W]], "sill"), ...sheet(d0, d1, [[DOOR_TOP, sect(DOOR_TOP)], [3.37, sect(3.37)], [3.48, sect(3.48)]], "lintel")];
    put(m, X, e, painted(faces, "side", fields), s);
    put(m, X, e, painted(sheet(a, b, LEAF, "cabDoor"), "side", fields.map((f): Field => ({ mat: f.mat === "mask" ? "cabDoor" : f.mat, polys: f.polys }))), s);
    for (const [d, k] of [[a, 1], [b, -1]] as Array<[number, number]>) {
      quad(m, "jamb", v(d, 1.02, W), v(d, 1.02, LEAF_Z), v(d, ROUND, LEAF_Z), v(d, ROUND, W), [-e * k, 0, 0]);
      quad(m, "jamb", v(d, ROUND, W), v(d, ROUND, LEAF_Z), v(d, DOOR_TOP, LEAF[2]![1]), v(d, DOOR_TOP, sect(DOOR_TOP)), [-e * k, 0, 0]);
      m.rod("handrail", v(d + k * 0.055, 1.25, W - 0.02), v(d + k * 0.055, 2.62, W - 0.02), 0.016, 6);
    }
    quad(m, "jamb", v(a, 1.02, LEAF_Z), v(b, 1.02, LEAF_Z), v(b, 1.02, W), v(a, 1.02, W), [0, 1, 0]);
    quad(m, "jamb", v(a, DOOR_TOP, LEAF[2]![1]), v(b, DOOR_TOP, LEAF[2]![1]), v(b, DOOR_TOP, sect(DOOR_TOP)), v(a, DOOR_TOP, sect(DOOR_TOP)), [0, -1, 0]);
    const leaf = sheet(a, b, LEAF, "leaf"), on = (mat: string, polys: readonly Poly[], proud: number): void => put(m, X, e, laid(leaf, "side", mat, polys, proud), s);
    const [w0, w1, w2, w3] = DROPLIGHT;
    on("maskBlack", [rounded(w0 - 0.035, w1 + 0.035, w2 - 0.035, w3 + 0.035, 0.09)], 0.004);
    on("cabGlass", [rounded(w0, w1, w2, w3, 0.065)], 0.008);
    // the pocket with its handle, the lock
    on("pocket", [rounded(2.62, 3.08, 1.18, 1.62, 0.06)], 0.004);
    m.rod("handrail", v(2.72, 1.24, LEAF_Z + 0.035), v(2.8, 1.52, LEAF_Z + 0.035), 0.018, 6); m.rod("handrail", v(2.8, 1.52, LEAF_Z + 0.035), v(3.02, 1.54, LEAF_Z + 0.035), 0.018, 6);
    on("seamDark", ribbon([[a + 0.02, 1.05], [b - 0.02, 1.05], [b - 0.02, 3.2], [a + 0.02, 3.2], [a + 0.02, 1.05]], 0.014).map(turnedLeft), 0.004);
    // the foothold in the sole bar
    put(m, X, e, laid(sheet(d0, d1, [[0.845, W], [1.02, W]], "sill"), "side", "seamDark", [rect(2.7, 3.0, 0.875, 0.985)], 0.004), s);
  });
}

/** A rectangle with rounded corners, convex. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cu, cv, a0] of [[u1 - r, v0 + r, -90], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180]] as Array<[number, number, number]>)
    for (let i = 0; i <= k; i++) { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]); }
  return out;
}

/** The roof over the cab door, from the dome's rear edge to the coach body. */
function shell(m: MeshBuilder, X: At, e: number): void {
  const rows: Pt[] = [[3.48, sect(3.48)], ...ARC.filter((p) => p[0] > 3.5), [BODY.C, 0]];
  const front = (p: Pt): Vec3 => { const y = p[0] <= 3.98 ? p[0] : p[0] - (BODY.C - RING_TOP) * (1 - (p[1] / sect(3.98)) ** 3); return [JAMB[0], y, p[1]]; };
  const skin = cells(rows.map((p): Vec3[] => [front(p), [JOIN, p[0], p[1]]]), () => "roofG", [0, 1, 0.3]);
  for (const s of [1, -1]) m.scope("roof", () => put(m, X, e, skin, s));
}

/** The dome's lamps: a large one in the middle, a smaller one either side, lying in its slope. */
function domeLamps(m: MeshBuilder, X: At, e: number): void {
  const on = (mat: string, polys: readonly Poly[], proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(DOME_SKIN, "front", mat, polys.map((p) => turnedLeft(p.map((q): Pt => [-e * s * q[0], q[1]]))), proud), s); };
  m.scope("dome lamps", () => {
    on("lampRing", [disc(0, 3.985, 0.15, 0.095, 18)], 0.004); on("domeGlass", [disc(0, 3.985, 0.125, 0.078, 18)], 0.008); on("lampHead", [disc(0, 3.985, 0.07, 0.044, 14)], 0.012);
    for (const u of [0.36, -0.36]) { on("lampRing", [disc(u, 3.93, 0.105, 0.07, 14)], 0.004); on("lampDull", [disc(u, 3.93, 0.085, 0.055, 14)], 0.008); }
  });
}

/** The cab from the tip to its joint with the coach body, X the place of d behind the tip. */
export function drawRegio2nNose(m: MeshBuilder, X: At, paint: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    const bonnet = painted(BONNET_SKIN, "front", [SMILE_FIELD]), high = painted(HIGH_SKIN, "side", paint.fields);
    const low = painted(LOW_SKIN.filter((t) => t.mat === "flank"), "side", paint.fields), rim = painted(RIM_SKIN, "side", []);
    for (const s of [1, -1]) {
      m.scope("bonnet", () => put(m, X, e, bonnet, s));
      m.scope("windscreen", () => put(m, X, e, SCREEN_SKIN, s));
      m.scope("cheeks", () => put(m, X, e, CHEEK_SKIN, s));
      m.scope("dome", () => { put(m, X, e, DOME_SKIN, s); put(m, X, e, TRIM_SKIN, s); });
      m.scope("flank", () => { put(m, X, e, high, s); put(m, X, e, low, s); });
      m.scope("skirt", () => put(m, X, e, LOW_SKIN.filter((t) => t.mat !== "flank"), s));
      m.scope("rim", () => put(m, X, e, rim, s));
      m.scope("lamps", () => lamp(m, X, e, s));
      m.scope("seams", () => {
        const line = (faces: readonly Face[], view: "side" | "front", pts: Poly, w: number): void => put(m, X, e, laid(faces, view, "seamDark", ribbon(pts, w).map(turnedLeft), 0.004), s);
        // the level seam behind the lamp, the flank's upright one, the skirt's
        line(LOW_SKIN, "side", [[1.3, 2.3], [2.3, 2.315]], 0.014);
        line(LOW_SKIN, "side", [[1.3, 2.3], [1.17, 2.12], [1.12, 1.85], [1.12, 0.92], [1.14, 0.72], [1.1, 0.55]], 0.012);
        line(LOW_SKIN, "side", [[0.16, 0.98], [0.64, 0.947], [1.3, 0.907], [2.3, 0.867]], 0.014);
        line(LOW_SKIN, "side", [[0.186, 0.603], [0.64, 0.57], [1.12, 0.55]], 0.012);
        // the hatches: the tall one ahead of the seam, the square one behind it, the slot by the lamp
        for (const [a, b, c, d] of [[0.64, 1.04, 1.36, 1.95], [1.24, 1.86, 1.56, 1.95]] as Array<[number, number, number, number]>) line(LOW_SKIN, "side", [[a, c], [b, c], [b, d], [a, d], [a, c]], 0.01);
        line(LOW_SKIN, "side", [[0.68, 1.84], [0.78, 1.84]], 0.03); line(LOW_SKIN, "side", [[0.68, 1.45], [0.78, 1.45]], 0.03);
        line(LOW_SKIN, "side", [[0.355, 1.46], [0.355, 1.57]], 0.028);
        // the bonnet's joint over its lower panel, the lamp housing's seam beside it
        line(BONNET_SKIN, "front", [[0, 2.055], [0.4, 2.065], [0.775, 2.09]], 0.01);
      });
      cabDoor(m, X, e, s, paint.fields);
    }
    shell(m, X, e);
    wiper(m, X, e);
    domeLamps(m, X, e);
    recess(m, X, e);
    coupler(m, X, e);
    m.scope("floor", () => {
      const hem: Vec3[] = [...LIP_HEM.slice(0, 4), ...LOW[7]!];
      for (const s of [1, -1]) for (let i = 0; i + 1 < hem.length; i++) {
        const a = hem[i]!, b = hem[i + 1]!;
        quad(m, "under", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(b[0]), b[1], 0], [X(a[0]), a[1], 0], [0, -1, 0]);
      }
      quad(m, "under", [X(JAMB[0]), 0.845, -1.49], [X(JAMB[0]), 0.845, 1.49], [X(JOIN), 0.845, 1.49], [X(JOIN), 0.845, -1.49], [0, -1, 0]);
    });
    m.scope("cab inside", () => {
      // the driver's desk and the wall behind the seat, dark behind the glass
      const lo = (a: number, b: number): number => Math.min(X(a), X(b)), hi = (a: number, b: number): number => Math.max(X(a), X(b));
      block(m, "cabInside", lo(2.2, 2.24), hi(2.2, 2.24), 1.3, 3.75, -0.9, 0.9);
      block(m, "cabInside", lo(0.8, 1.25), hi(0.8, 1.25), 1.3, 2.3, -0.7, 0.7);
      block(m, "cabSeat", lo(1.7, 1.85), hi(1.7, 1.85), 1.5, 2.75, -0.24, 0.24);
      block(m, "cabSeat", lo(1.72, 1.82), hi(1.72, 1.82), 2.76, 3.0, -0.14, 0.14);
    });
    m.scope("marks", () => {
      const front = (mat: string, polys: readonly Poly[], proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(BONNET_SKIN, "front", mat, polys.map((p) => turnedLeft(p.map((q): Pt => [-e * s * q[0], q[1]]))), proud), s); };
      const all = [...LOW_SKIN, ...HIGH_SKIN];
      const flankSide = (mat: string, polys: readonly Poly[], d: number, proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(all, "side", mat, polys.map((p) => turnedLeft(p.map((q): Pt => [d - s * e * q[0], q[1]]))), proud), s); };
      front("white", word(paint.number, -0.42, 2.175, 0.1, 0.066, 0.018, 0.018, 0.12), 0.005);
      paint.marks({ bonnet: front, flank: flankSide });
    });
  });
}

/** SNCF's plate about (u, y): its magenta left and red right, the letters. */
export function sncfPlate(lay: (mat: string, polys: readonly Poly[], proud: number) => void, u: number, y: number, w: number, h: number): void {
  const a = u - w / 2, k = a + w * 0.42;
  lay("sncfPlum", [[[a, y], [k, y], [k, y + h * 0.98], [a, y + h]]], 0.005);
  lay("sncfRed", [[[k, y], [a + w * 0.93, y], [a + w, y + h * 0.62], [a + w * 0.8, y + h * 0.88], [k, y + h * 0.98]]], 0.005);
  lay("white", word("SNCF", u - w * 0.02, y + h * 0.2, h * 0.44, w * 0.19, w * 0.045, h * 0.1, 0.2), 0.009);
}
