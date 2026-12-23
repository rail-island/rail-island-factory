// The nose of the Fyra V250, from its tip to the joint ahead of the cab door
// (docs/models/netherlands-trains.md). Measured with cameras fitted together to five photographs of
// 4806 and its sisters (assets/ns-v250/SOURCES.md: Den Haag, InnoTrans, Amsterdam, the whole train,
// Rotterdam Centraal), held to the published 26.95 m and 24.5 m cars along the train and 2.87 m
// across: 27 points agree within 5 cm, the paint's edges within 10 cm. d metres run back from the
// coupling plane (the shell's tip is 0.2 m behind it), y up from the rail, z out from the centre
// line; heights over 2 m are pressed by 5 % toward the published height.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the shoulder, 2 the
// crease along the widest height, 3 the skirt's edge, 4 the centre line below.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";
import { extrude } from "./dieselParts.ts";
import { block } from "./vehicleParts.ts";

type At = (d: number) => number;

/** The cars' section behind the nose; the kit's body ends at 0.96 m, the skirts below are the model's own (nlV250Car.ts). */
export const BODY = { W: 1.435, Y: 1.4, S: 3.33, C: 4.18, lean: 0.953, B: 0.96, A: 1.045, wa: 0.9895, wl: 0.987, roofPower: 2.2, arc: 8 } as const;
/** The section [y, half width] from there down to the skirt's edge. */
export const HEM: readonly Pt[] = [[0.96, 1.4163], [0.7, 1.385], [0.45, 1.34], [0.36, 1.31]];
/** The joint between the cab and the body, 0.1 m ahead of the door. */
export const JOIN = 7.71;
/** The leading bogie's centre: under the cab, between the nose and the door. */
export const NOSE_BOGIE = 5.55;
/** Paint along the sides: the grey skirt's top; the red's upper edge at the joint. */
export const FOOT = 1.045;
export const SWEEP_AT_JOIN = 2.18;

const TIP = 0.2, TIP_Y = 1.12;
/** The centre line over the tip: the bonnet's long bulge, the sharp step at the windscreen's foot 3.05 m back, the straight screen, the brow. */
const TOP_NOSE = smooth([[TIP, TIP_Y], [0.206, 1.27], [0.22, 1.38], [0.25, 1.49], [0.3, 1.58], [0.36, 1.68], [0.46, 1.83], [0.6, 1.965], [0.8, 2.09], [1.05, 2.2], [1.4, 2.32], [1.8, 2.44], [2.29, 2.57], [2.7, 2.65], [3.05, 2.7]]);
const TOP_CAB = smooth([[3.05, 2.7], [3.5, 2.98], [4, 3.3], [4.4, 3.555], [4.75, 3.775], [4.95, 3.885], [5.2, 3.975], [5.6, 4.06], [6.2, 4.13], [7, 4.17], [JOIN, BODY.C]]);
const TOP = (d: number): number => (d <= 3.05 ? TOP_NOSE(d) : TOP_CAB(d));
const BOTTOM = smooth([[TIP, TIP_Y], [0.206, 0.96], [0.22, 0.84], [0.25, 0.7], [0.3, 0.55], [0.36, 0.44], [0.42, 0.38], [0.55, 0.345], [0.9, 0.33], [1.6, 0.33], [2.4, HEM[3]![0]], [JOIN, HEM[3]![0]]]);
const HALF = smooth([[TIP, 0], [0.206, 0.34], [0.22, 0.52], [0.25, 0.68], [0.3, 0.81], [0.36, 0.89], [0.46, 0.965], [0.6, 1.045], [0.8, 1.13], [1.05, 1.21], [1.4, 1.29], [1.8, 1.35], [2.29, 1.4], [3.2, 1.418], [4.5, 1.43], [6, BODY.W], [JOIN, BODY.W]]);
/** The crease that runs back from under the lamps and fades before the door, and the shoulder over it, climbing beside the windscreen. */
const WAIST = smooth([[TIP, TIP_Y], [0.3, 1.2], [0.46, 1.32], [0.7, 1.45], [1.05, 1.56], [1.6, 1.66], [2.29, 1.68], [3.4, 1.55], [5, 1.42], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[TIP, TIP_Y], [0.3, 1.3], [0.46, 1.48], [0.7, 1.64], [1.05, 1.77], [1.6, 1.92], [2.29, 2.07], [2.9, 2.17], [3.4, 2.38], [4, 2.68], [4.5, 2.96], [5, 3.19], [5.5, 3.34], [6, 3.4], [6.8, 3.38], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder and below the crease; the shoulder's half width over the crease's. */
const CREST: readonly Pt[] = [[TIP, 2.6], [0.6, 2.6], [1.4, 2.7], [2.29, 3], [3.05, 3.6], [4, 4], [4.75, 3.3], [5.5, 2.7], [6.5, 2.3], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[TIP, 3.2], [0.42, 3.8], [0.9, 4.6], [2, 5], [JOIN, 5]];
const LEAN: readonly Pt[] = [[TIP, 1], [0.6, 0.985], [1.4, 0.97], [2.29, 0.972], [3.2, 0.95], [4.2, 0.93], [5.2, 0.94], [6.5, 0.95], [JOIN, BODY.lean]];
/** How far the side is hollowed over the crease, behind the lamps. */
const HOLLOW: readonly Pt[] = [[0.6, 0], [1.1, 0.035], [1.7, 0.035], [2.6, 0.012], [3.4, 0]];
/** Below the crease: the share of the quarter turn at u, and the body's own section [y, half width] there. */
const TURN: readonly Pt[] = [[2, 0], [2.3, 0.2], [2.6, 0.45], [2.85, 0.68], [3, 0.8], [4, 1]];
const FOOT_Y: readonly Pt[] = [[2, BODY.Y], [2.3, HEM[0]![0]], [2.6, HEM[1]![0]], [2.85, HEM[2]![0]], [3, HEM[3]![0]], [4, HEM[3]![0]]];
const FOOT_Z: readonly Pt[] = [[2, BODY.W], [2.3, HEM[0]![1]], [2.6, HEM[1]![1]], [2.85, HEM[2]![1]], [3, HEM[3]![1]], [4, 0]];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = edgeAt(LEAN, d), q = 2 / edgeAt(CREST, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = SHOULDER(d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d), t = u - 1; return [y + (WAIST(d) - y) * t, w * (lean + (1 - lean) * t) - edgeAt(HOLLOW, d) * 6.75 * t * t * (1 - t)]; }
  const a = (edgeAt(TURN, u) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), y = WAIST(d);
  const p: Pt = [y - (y - BOTTOM(d)) * Math.sin(a) ** n, w * Math.max(0, Math.cos(a)) ** n];
  // settling into the cars' own section ahead of the bogie
  const t = Math.max(0, Math.min(1, (d - 1.2) / 1.7)), k = t * t * (3 - 2 * t);
  const fy = u <= 2.3 ? y + ((edgeAt(FOOT_Y, u) - BODY.Y) * (y - HEM[0]![0])) / (BODY.Y - HEM[0]![0]) : edgeAt(FOOT_Y, u);
  return [p[0] + (fy - p[0]) * k, p[1] + (edgeAt(FOOT_Z, u) * (u <= 2.3 ? w / BODY.W : 1) - p[1]) * k];
}

const ROWS: readonly number[] = [TIP, 0.206, 0.22, 0.25, 0.3, 0.36, 0.44, 0.54, 0.68, 0.85, 1.05, 1.3, 1.6, 1.95, 2.29, 2.7, 3.05, 3.5, 4, 4.4, 4.75, 4.95, 5.2, 5.6, 6.2, 7, JOIN];
const COLS: readonly number[] = [0, 0.18, 0.34, 0.47, 0.58, 0.68, 0.78, 0.88, 1, 1.4, 1.7, 2, 2.15, 2.3, 2.6, 2.85, 3, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

// ---------------------------------------------------------------------------
// the paint's outlines: [z, y] seen from ahead, [z, d] on the top, [d, y] on the sides

/** The coupler opening, 1.77 m wide and 0.9 m high, from the middle of its top round to the middle of its foot. */
const OPENING: readonly Pt[] = [[0, 1.615], [0.3, 1.612], [0.52, 1.602], [0.68, 1.58], [0.79, 1.545], [0.852, 1.48], [0.883, 1.38], [0.884, 1.25], [0.865, 1.08], [0.838, 0.9], [0.81, 0.79], [0.745, 0.728], [0.5, 0.714], [0.25, 0.71], [0, 0.71]];
/** The windscreen: nearly square across its foot and its head, 1.74 m and 1.86 m wide. */
const SCREEN: readonly Pt[] = [[0, 3.09], [0.5, 3.075], [0.8, 3.03], [0.865, 3.06], [0.878, 3.2], [0.895, 3.7], [0.915, 4.25], [0.927, 4.65], [0.905, 4.73], [0.78, 4.755], [0.4, 4.83], [0, 4.86]];
const SCREEN_RIM: readonly Pt[] = [[0, 3.05], [0.5, 3.035], [0.83, 2.985], [0.9, 3.03], [0.915, 3.2], [0.93, 3.7], [0.95, 4.25], [0.962, 4.69], [0.93, 4.78], [0.79, 4.805], [0.4, 4.88], [0, 4.91]];
/** The cab side window's dark lens: a point low in front, the top arching over the pane, the tail's point high at the rear. */
const EYE_TOP: readonly Pt[] = [[3.96, 2.65], [4.2, 2.795], [4.46, 2.945], [4.86, 3.155], [5.05, 3.245], [5.24, 3.325], [5.48, 3.4], [5.7, 3.425], [5.94, 3.435], [6.47, 3.437], [6.96, 3.424], [7.28, 3.412]];
const EYE_LOW: readonly Pt[] = [[3.96, 2.65], [4.73, 2.687], [5.36, 2.725], [5.83, 2.75], [6.1, 2.772], [6.37, 2.84], [6.67, 2.966], [6.96, 3.14], [7.14, 3.27], [7.28, 3.412]];
const PANE: readonly [number, number, number, number] = [5.19, 5.65, 2.755, 3.3];
/** The red's upper edge from its point behind the nose's lower corner, over the bogie and on to the joint; the grey skirt's edge over it as far as the red's point. */
const GREY_FRONT: readonly Pt[] = [[2.2, 0.69], [2.36, 0.795], [2.6, 0.92], [2.88, FOOT]];
const RED_TOP: readonly Pt[] = [[2.88, FOOT], [3.1, 1.135], [3.32, 1.197], [3.65, 1.255], [4.08, 1.348], [4.8, 1.52], [5.95, 1.77], [7, 2.03], [JOIN, SWEEP_AT_JOIN]];
/** The bogie's opening: its front edge raked back, two notches over the wheels. */
const BAY: readonly Pt[] = [[2.9, HEM[3]![0]], [3.0, 0.62], [3.13, 0.86], [3.3, 0.95], [3.5, 1.025], [3.95, 1.07], [4.1, 1.105], [4.72, 1.11], [4.83, 1.045], [6.4, 1.045], [6.52, 1.11], [7.05, 1.13], [7.22, 1.045], [7.34, 0.88], [7.46, 0.6], [7.54, HEM[3]![0]]];
/** The white shell's foot over the dark apron, seen from ahead and then along the side. */
const SHELL_FOOT: readonly Pt[] = [[0, 0.655], [0.2, 0.655], [0.4, 0.655], [0.55, 0.656], [0.66, 0.657], [0.75, 0.658], [0.82, 0.66], [0.88, 0.66]];
const SHELL_SIDE: readonly Pt[] = [[0.54, 0.662], [1, 0.665], [1.6, 0.67], [2.2, 0.69]];

/** The lamps' scoops: an oval cut in the shell round each lamp, seen from ahead, tilted up toward the outside, and the ring set in it, half sunk inboard and standing out of the shell outboard. */
interface Lamp { z: number; y: number; d: number; oval: readonly [number, number, number, number, number] }
const LAMPS: readonly Lamp[] = [
  { z: 0.9, y: 1.745, d: 0.56, oval: [0.85, 1.72, 0.25, 0.15, 0.22] },
  { z: 0.985, y: 2.06, d: 1.025, oval: [0.965, 2.03, 0.25, 0.145, 0.42] },
];
const LAMP_R = 0.127, N = 18;
const rimOf = (l: Lamp): Pt[] => Array.from({ length: N }, (_, i): Pt => {
  const a = (i / N) * 2 * Math.PI, [cz, cy, rz, ry, tilt] = l.oval, k = 1 / Math.hypot(Math.cos(a - tilt) / rz, Math.sin(a - tilt) / ry);
  return CHART.ofFront(cz + k * Math.cos(a), cy + k * Math.sin(a));
});
const RIMS: readonly Pt[][] = LAMPS.map(rimOf);

/** A chart place on the skin's flat facets [d, y, half width], where the openings' edges lie. */
const onSkin = ([u, d]: Pt): Vec3 => {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < u) j++;
  const [ku, kd] = [(u - COLS[j]!) / (COLS[j + 1]! - COLS[j]!), (d - ROWS[i]!) / (ROWS[i + 1]! - ROWS[i]!)];
  const a = section(COLS[j]!, ROWS[i]!), c = section(COLS[j + 1]!, ROWS[i + 1]!), b = ku >= kd ? section(COLS[j + 1]!, ROWS[i]!) : section(COLS[j]!, ROWS[i + 1]!);
  const at = (n: 0 | 1): number => (ku >= kd ? a[n] + (b[n] - a[n]) * ku + (c[n] - b[n]) * kd : a[n] + (c[n] - b[n]) * ku + (b[n] - a[n]) * kd);
  return [d, at(0), at(1)];
};

const HOLE = "hole";
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z), d]);
const zero = (p: Pt): Pt => [0, p[1]];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[][] => strip(CHART.side([[d0, y1], [d1, y1]]), CHART.side([[d0, y0], [d1, y0]]));
const MOUTH: readonly Pt[] = OPENING.map(([z, y], i): Pt => { const q = CHART.ofFront(z, y); return [i === 0 ? 0 : z === 0 ? 4 : q[0], q[1]]; });
const BAY_EDGE: readonly Pt[] = CHART.side(BAY);

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): PaintField[] {
  const screen = above(curve(SCREEN)), rim = above(curve(SCREEN_RIM));
  const top = CHART.side(EYE_TOP, EYE_LOW), low = CHART.side(EYE_LOW, EYE_TOP);
  const [p0, p1, q0, q1] = PANE;
  const foot = [...SHELL_FOOT.map(([z, y]) => CHART.ofFront(z, y)), ...CHART.side(SHELL_SIDE), ...CHART.side(GREY_FRONT).slice(1), ...CHART.side([[2.88, FOOT], [JOIN, FOOT]]).slice(1)];
  // the bonnet's joint: up the sides, slanting to the windscreen's corners
  const side = (y: number): number => CHART.ofSide([2.29, y])[0];
  const joint: Pt[] = [[side(0.72), 2.29], [side(1.2), 2.29], [2, 2.29], [1.5, 2.29], [1, 2.29], [0.88, 2.29], [CHART.uAtZ(2.29, 1.02), 2.29], [CHART.uAtZ(2.42, 0.95), 2.42], [CHART.uAtZ(2.97, 0.86), 2.97]];
  const hatch: Pt[][] = [...rect(2.88, 3.43, 2.052, 2.064), ...rect(2.88, 3.43, 1.336, 1.348), ...rect(2.872, 2.884, 1.348, 2.052), ...rect(3.426, 3.438, 1.348, 2.052)];
  return [
    { mat: HOLE, parts: [...between(MOUTH, MOUTH.map((p): Pt => [p[0], TIP])), ...strip(BAY_EDGE, [[4, BAY[0]![0]], [4, BAY[BAY.length - 1]![0]]]), ...RIMS.flatMap((r) => { const c: Pt = [r.reduce((s, p) => s + p[0], 0) / N, r.reduce((s, p) => s + p[1], 0) / N]; return r.map((p, i): Pt[] => [c, p, r[(i + 1) % N]!]); })] },
    { mat: "screenGlass", parts: between(screen, screen.map(zero)) },
    { mat: "screenRim", parts: between(rim, rim.map(zero)) },
    { mat: "cabGlass", parts: rect(p0 + 0.05, p1 - 0.05, q0 + 0.05, q1 - 0.05) },
    { mat: "paneRim", parts: rect(p0, p1, q0, q1) },
    { mat: "eyeField", parts: strip(top, low) },
    { mat: "seam", parts: [...line(joint, 0.013, 1.2), ...hatch, ...between([[0, JOIN - 0.018], [2.3, JOIN - 0.018]], [[0, JOIN], [2.3, JOIN]])] },
    { mat: "redSeam", parts: strip(CHART.side([[4.05, 1.262], [JOIN, 1.272]]), CHART.side([[4.05, 1.25], [JOIN, 1.26]])) },
    { mat: "red", parts: strip(CHART.side(RED_TOP), CHART.side([[2.88, FOOT], [JOIN, FOOT]])) },
    { mat: "skirtG", parts: between(foot, foot.map((p): Pt => [4, p[1]])) },
  ];
}

// ---------------------------------------------------------------------------
// in, under and on the skin

const quadOf = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
/** A quad facing the way of `toward`. */
function turnedQuad(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, toward: Vec3): void {
  for (const t of [[a, b, c], [a, c, d]] as const) {
    const n = cross(sub(t[1], t[0]), sub(t[2], t[0])), k = n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] < 0 ? -1 : 1;
    if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
    m.facets(mat, [t[0], t[1], t[2]], [n[0] * k, n[1] * k, n[2] * k]);
  }
}

/** The leading bogie's bay: a dark vault across the car along the opening's own edge. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), mid = NOSE_BOGIE;
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < BAY_EDGE.length; i++) {
      const [p, q] = [onSkin(BAY_EDGE[i]!), onSkin(BAY_EDGE[i + 1]!)];
      turnedQuad(m, "under", [X(p[0]), p[1], p[2]], [X(p[0]), p[1], -p[2]], [X(q[0]), q[1], -q[2]], [X(q[0]), q[1], q[2]], [-e * (mid - (p[0] + q[0]) / 2) * 0.4, -1, 0]);
    }
  });
}

/** The coupler opening's dark box and the automatic coupler standing in it. */
function mouth(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), BACK = 1.35;
  m.scope("coupler opening", () => {
    const pts = MOUTH.map(onSkin);
    const inner = (p: Vec3): Vec3 => [BACK, 1.16 + (p[1] - 1.16) * 0.93, p[2] * 0.95];
    const lip = (p: Vec3): Vec3 => [p[0] + 0.03, 1.16 + (p[1] - 1.16) * 0.975, p[2] * 0.98];
    for (const s of [1, -1]) for (let i = 0; i + 1 < pts.length; i++) {
      const at = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]], [a, b] = [pts[i]!, pts[i + 1]!], toward: Vec3 = [0, 1.16 - (a[1] + b[1]) / 2, (-s * (a[2] + b[2])) / 2];
      turnedQuad(m, "white", at(a), at(b), at(lip(b)), at(lip(a)), [toward[0] + e, toward[1], toward[2]]);
      turnedQuad(m, "recess", at(lip(a)), at(lip(b)), at(inner(b)), at(inner(a)), toward);
      m.facets("recess", [at(inner(a)), at(inner(b)), [X(BACK), 1.16, 0]], [e, 0, 0]);
    }
  });
  m.scope("front coupler", () => {
    const y = 1.06, box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
    // the shank; the head: a cast face with its corners cut, the funnel's mouth on one side, the cone on the other
    m.rod("couplerDark", [X(BACK + 0.02), y, 0], [X(0.3), y, 0], 0.11, 10);
    const face: Array<[number, number]> = [[-0.24, -0.12], [-0.17, -0.21], [0.17, -0.21], [0.24, -0.12], [0.24, 0.12], [0.17, 0.2], [-0.17, 0.2], [-0.24, 0.12]];
    const at = (k: number): Array<[number, number]> => face.map(([z, h]): [number, number] => [z * k, y + h * k]);
    m.sweep("couplerG", "x", at(1), Math.min(X(0.03), X(0.11)), at(1), Math.max(X(0.03), X(0.11)));
    const [near, far] = [X(0.11), X(0.42)];
    m.sweep("couplerDark", "x", at(near < far ? 0.96 : 0.6), Math.min(near, far), at(near < far ? 0.6 : 0.96), Math.max(near, far));
    m.rod("recess", [X(0.12), y - 0.01, 0.105], [X(0.025), y - 0.01, 0.105], 0.095, 12);
    m.rod("couplerDark", [X(0.12), y, -0.12], [X(0.008), y, -0.12], 0.062, 10);
    for (const s of [1, -1]) {
      m.rod("couplerG", [X(0.34), y - 0.12, s * 0.16], [X(BACK + 0.02), y - 0.26, s * 0.42], 0.035, 6);
      box("couplerDark", 0.45, 0.8, y - 0.12, y + 0.16, s > 0 ? 0.13 : -0.32, s > 0 ? 0.32 : -0.13);
      m.rod("couplerG", [X(0.36), y + 0.08, s * 0.24], [X(0.7), y + 0.08, s * 0.24], 0.045, 8);
    }
    // the electric coupler's ribbed box over it with its two yellow signs, the cables behind
    box("couplerG", 0.05, 0.36, y + 0.23, y + 0.37, -0.27, 0.27);
    box("couplerDark", 0.07, 0.34, y + 0.2, y + 0.23, -0.21, 0.21);
    for (let i = 0; i < 3; i++) box("couplerDark", 0.11 + i * 0.08, 0.14 + i * 0.08, y + 0.37, y + 0.378, -0.24, 0.24);
    for (const z of [-0.13, 0.13]) box("warnYellow", 0.046, 0.05, y + 0.25, y + 0.35, z - 0.06, z + 0.06);
    for (const s of [1, -1]) {
      m.rod("couplerDark", [X(0.35), y + 0.31, s * 0.22], [X(0.62), y + 0.33, s * 0.36], 0.032, 6);
      m.rod("couplerDark", [X(0.62), y + 0.33, s * 0.36], [X(0.9), y + 0.02, s * 0.4], 0.032, 6);
    }
    // the brake hose hanging from the head
    m.rod("couplerG", [X(0.08), y - 0.2, 0.06], [X(0.05), y - 0.32, 0.1], 0.024, 6);
  });
}

/** The four big round lamps: a funnel from the scoop's oval to the ring, the ring, the lens. */
function lamps(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("lamps", () => LAMPS.forEach((l, k) => {
    const lower = k === 0;
    for (const s of [1, -1]) m.scope(`${lower ? "lower" : "upper"} lamp ${s > 0 ? "right" : "left"}`, () => {
      const ring = (r: number, d: number): Vec3[] => Array.from({ length: N }, (_, i): Vec3 => { const a = (i / N) * 2 * Math.PI; return [X(d), l.y + r * Math.sin(a), s * (l.z + r * Math.cos(a))]; });
      // the scoop starts a finger's breadth under the shell round its opening, so that no crack shows
      const mid: Pt = [RIMS[k]!.reduce((t, p) => t + p[0], 0) / N, RIMS[k]!.reduce((t, p) => t + p[1], 0) / N];
      const rim = RIMS[k]!.map((p): Vec3 => CHART.off(X, mid[0] + (p[0] - mid[0]) * 1.05, mid[1] + (p[1] - mid[1]) * 1.05, s, -0.008));
      const foot = ring(LAMP_R + 0.008, l.d + 0.04), [outer, face, inner] = [ring(LAMP_R, l.d), ring(LAMP_R - 0.028, l.d - 0.006), ring(LAMP_R - 0.031, l.d + 0.018)];
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, a = ((i + 0.5) / N) * 2 * Math.PI, out: Vec3 = [e * 0.45, Math.sin(a), s * Math.cos(a)];
        // sunk inboard the funnel looks out of the scoop, outboard it is the pod's own flank
        const proud = rim[i]![0] * e < foot[i]![0] * e;
        turnedQuad(m, proud ? "white" : "scoopWhite", rim[i]!, rim[j]!, foot[j]!, foot[i]!, proud ? out : [e, 0, 0]);
        turnedQuad(m, "lampRing", foot[i]!, foot[j]!, outer[j]!, outer[i]!, out);
        turnedQuad(m, "lampRing", outer[i]!, outer[j]!, face[j]!, face[i]!, [e, 0, 0]);
        turnedQuad(m, "lampBed", face[i]!, face[j]!, inner[j]!, inner[i]!, [e * 0.2, -Math.sin(a), -s * Math.cos(a)]);
      }
      const disc = (mat: string, r0: number, r1: number, d: number): void => {
        const [a, b] = [ring(r0, d), ring(r1, d)];
        for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (r1 > 0) quadOf(m, mat, a[i]!, a[j]!, b[j]!, b[i]!, [e, 0, 0]); else m.facets(mat, [a[i]!, a[j]!, [X(d), l.y, s * l.z]], [e, 0, 0]); }
      };
      // the lower lamp's diodes shine white ahead and red behind: the red ones round the edge
      if (lower) { disc("lampRed", LAMP_R - 0.031, 0.066, l.d + 0.018); disc("lampHead", 0.066, 0, l.d + 0.018); }
      else { disc("lampBowl", LAMP_R - 0.031, 0.062, l.d + 0.018); disc("lampHead", 0.062, 0, l.d + 0.018); }
    });
  }));
}

/** The marker lamp's bulge on the roof over the windscreen: [d, height over the skin, half width]. */
const BULGE: ReadonlyArray<readonly [number, number, number]> = [[4.93, 0, 0.2], [5.33, 0.17, 0.165], [5.6, 0.17, 0.19], [6, 0.115, 0.23], [6.6, 0.012, 0.28]];
function roofLamp(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const on = (z: number, d: number): number => CHART.skinY(CHART.uAtZ(d, Math.abs(z)), d);
  m.scope("roof lamp", () => {
    for (let i = 0; i + 1 < BULGE.length; i++) {
      const row = (k: number): Vec3[] => { const [d, h, w] = BULGE[k]!, y = on(0, d) + h; return [[X(d), on(w + 0.12, d) - 0.02, -w - 0.12], [X(d), y - 0.01, -w], [X(d), y + 0.004, 0], [X(d), y - 0.01, w], [X(d), on(w + 0.12, d) - 0.02, w + 0.12]]; };
      const [p, q] = [row(i), row(i + 1)];
      for (let j = 0; j < 4; j++) turnedQuad(m, "white", p[j]!, p[j + 1]!, q[j + 1]!, q[j]!, [i ? 0 : e, 1, (j - 1.5) * 0.5]);
      if (i) continue;
      // the lamp's window on its front slope, the lamp behind it
      const mix = (z: number, t: number, up: number): Vec3 => { const [a, b] = [p[z < 0 ? 1 : 3]!, q[z < 0 ? 1 : 3]!], v = Math.abs(z), at = (n: 0 | 1 | 2): number => { const [c0, c1] = [p[2]![n], q[2]![n]]; return (c0 + (c1 - c0) * t) * (1 - v) + (a[n] + (b[n] - a[n]) * t) * v; }; return [at(0) + e * up * 0.5, at(1) + up, at(2)]; };
      for (const s of [1, -1]) {
        turnedQuad(m, "paneRim", mix(0, 0.04, 0.005), mix(s, 0.04, 0.005), mix(s, 0.99, 0.005), mix(0, 0.99, 0.005), [e, 1, 0]);
        turnedQuad(m, "lampPane", mix(0, 0.13, 0.009), mix(s * 0.86, 0.13, 0.009), mix(s * 0.86, 0.9, 0.009), mix(0, 0.9, 0.009), [e, 1, 0]);
        turnedQuad(m, "lampHead", mix(s * 0.12, 0.3, 0.013), mix(s * 0.66, 0.3, 0.013), mix(s * 0.66, 0.75, 0.013), mix(s * 0.12, 0.75, 0.013), [e, 1, 0]);
      }
    }
  });
}

function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  // two wipers from the middle of the windscreen's foot, each a pair of arms and a blade
  m.scope("wipers", () => {
    for (const [z0, z1, d1, b0, b1] of [[0.12, 0.64, 3.75, [0.52, 3.2], [0.76, 4.3]], [-0.24, -0.6, 3.6, [-0.46, 3.18], [-0.74, 4.05]]] as Array<[number, number, number, Pt, Pt]>) {
      const s = Math.sign(z1);
      m.rod("wiperArm", onTop(z0, 3.07, 0), onTop(z0, 3.07, 0.06), 0.03, 6);
      m.rod("wiperArm", onTop(z0, 3.07, 0.055), onTop(z1, d1, 0.05), 0.014, 5);
      m.rod("wiperArm", onTop(z0 + s * 0.12, 3.08, 0.05), onTop(z1 + s * 0.03, d1 - 0.12, 0.05), 0.01, 5);
      const at = (t: number): Vec3 => onTop(b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t, 0.024);
      for (let i = 0; i < 3; i++) m.rod("wiperArm", at(i / 3), at((i + 1) / 3), 0.014, 5);
    }
  });
  // the small lugs inboard of the lower lamps
  m.scope("lugs", () => {
    for (const s of [1, -1]) {
      const p = CHART.ofFront(0.6, 1.69), x = X(p[1]);
      block(m, "scoopWhite", Math.min(x + e * 0.045, x - e * 0.08), Math.max(x + e * 0.045, x - e * 0.08), 1.65, 1.725, s * 0.6 - 0.05, s * 0.6 + 0.05);
      block(m, "lampRing", Math.min(x + e * 0.075, x + e * 0.04), Math.max(x + e * 0.075, x + e * 0.04), 1.668, 1.707, s * 0.6 - 0.03, s * 0.6 + 0.03);
    }
  });
  // the apron's louvres
  m.scope("apron louvres", () => {
    const on = (z: number, y: number, s: number): Vec3 => { const q = CHART.ofFront(z, y); return CHART.off(X, q[0], q[1], s, 0.006); };
    for (const s of [1, -1]) for (const y of [0.5, 0.545, 0.59]) turnedQuad(m, "recess", on(0.18, y, s), on(0.44, y, s), on(0.44, y + 0.022, s), on(0.18, y + 0.022, s), [e, 0, 0]);
  });
  // the car's number, white and slanting, on the red ahead of the joint
  m.scope("running number", () => {
    const h = 0.2, w0 = 0.128, tris = strokeText(number, 0, 0, h, w0, 0.034, false, 0.042).map(([u, v]): Pt => [u + v * 0.2, v]);
    const w = Math.max(...tris.map((p) => p[0]));
    for (const s of [1, -1]) {
      const run = s * e < 0;
      m.facets("numberWhite", tris.map(([u, v]): Vec3 => { const d = run ? 7.62 - w + u : 7.62 - u, q = CHART.ofSide([d, 1.37 + v]); return CHART.off(X, q[0], d, s, 0.007); }), [0, 0, s]);
    }
  });
  // the cab's marker beside the door: a small box low on the grey
  m.scope("side marks", () => {
    for (const s of [1, -1]) {
      const z = (d: number, y: number): number => CHART.point(CHART.ofSide([d, y])[0], d)[2] + 0.004;
      const [a, b, y0, y1] = [7.575, 7.67, 0.8, 0.92];
      quadOf(m, "couplerDark", [X(a), y0, s * z(a, y0)], [X(b), y0, s * z(b, y0)], [X(b), y1, s * z(b, y1)], [X(a), y1, s * z(a, y1)], [0, 0, s]);
    }
  });
}

/** The gauge of the axles' boxes needs room under the vault; used by the car's own bogie too. */
export const VAULT = 1.045;

/** The nose from its tip to the joint, X the place of d behind the coupling plane; `number` on both sides over the bogie. */
export function drawV250Nose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "white", HOLE));
    bay(m, X);
    mouth(m, X);
    lamps(m, X);
    roofLamp(m, X);
    details(m, X, number);
  });
}

/** An axle box's or disc's outline, shared with the cars' bogies. */
export const disc = (m: MeshBuilder, mat: string, x: number, y: number, r: number, z: [number, number], n: number): void => extrude(m, mat, "z", ngon(n, r, 0, x, y), z);
