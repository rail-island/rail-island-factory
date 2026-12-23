// The cab of LEO Express's class 480 (assets/leo-express-480/SOURCES.md): measured with cameras fitted
// jointly to four photographs of 480 001 (Cerhenice 1 to 3, Praha), most points within 1.5 px, the
// scale from the motor bogie's 2.70 m wheelbase. d is metres behind the bumper's front corners, y over
// the rail, z out from the centre line; the glass-fibre cab ends at a joint 2.434 m behind them.
//
// Two curves name this front. M, the edge of the windscreen's black surround, starts 0.66 m out at the
// foot 2.10 m up, swells to 1.05 m at 3.4 m and draws in again over the destination box: a deep V. G,
// the outer edge of the gold (now orange) frame, runs from the lamps up round the cab's shoulder to the
// roof. The black cab side meets the frame in a crease; behind it lie the pointed quarter light and the
// cab door's window. Under the frame the white-edged lens over the whole face with the lamps in its
// ends, the black bumper, the buffers' square plates, the coupler, the yellow plough.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { along, between, carve, cells, disc, lay, leoExpress2012, leoNow, minus, mix, put, rect, ribbon, rounded, type At, type Grid, type Tri } from "./leoExpressSkin.ts";

/** The coach body: half width, hem, the skirt's top, the side's top edge, and the roof's section over it: the fairing's foot at the thin dark joint, its curve, its crest. */
export const BODY = {
  W: 1.44, B: 0.61, skirt: 0.985, S: 3.315,
  roof: [[3.315, 1.44], [3.543, 1.375], [3.8, 1.19], [3.962, 1.042], [4.0, 0.99], [4.03, 0.93], [4.07, 0.86], [4.115, 0.72], [4.145, 0.52], [4.16, 0.3], [4.165, 0]] as Pt[],
} as const;
export const JOIN = 2.434;
/** The coupler's face ahead of the bumper's corners. */
export const REACH = 0.45;
export type Paint = "gold" | "orange";

// ---------------------------------------------------------------------------
// the measured curves

/** M at the stations. */
const M: Vec3[] = [
  [0.177, 2.104, 0.661], [0.226, 2.261, 0.737], [0.292, 2.416, 0.803], [0.371, 2.57, 0.86], [0.461, 2.72, 0.91], [0.559, 2.866, 0.953], [0.662, 3.009, 0.989],
  [0.769, 3.152, 1.018], [0.881, 3.289, 1.038], [1.001, 3.413, 1.049], [1.132, 3.524, 1.052], [1.273, 3.625, 1.046], [1.427, 3.715, 1.036],
];
/** G at the stations, five more behind M's end. */
const G: Vec3[] = [
  [0.217, 2.045, 0.809], [0.291, 2.152, 0.907], [0.374, 2.274, 0.991], [0.466, 2.399, 1.063], [0.566, 2.519, 1.123], [0.671, 2.638, 1.174], [0.776, 2.761, 1.219],
  [0.887, 2.88, 1.261], [1.006, 2.986, 1.299], [1.118, 3.09, 1.33], [1.248, 3.19, 1.352], [1.37, 3.292, 1.359], [1.497, 3.387, 1.35],
  [1.628, 3.478, 1.328], [1.758, 3.566, 1.293], [1.95, 3.688, 1.231], [2.161, 3.809, 1.155], [JOIN, 3.962, 1.042],
];
/** The crease: inside the frame up to station 8, where G crosses it, then the cab side's top edge. */
const K: Vec3[] = [
  [0.192, 2.085, 0.737], [0.265, 2.25, 0.86], [0.35, 2.41, 0.965], [0.43, 2.54, 1.045], [0.53, 2.69, 1.12], [0.64, 2.82, 1.185], [0.765, 2.91, 1.228],
  [0.875, 2.975, 1.264], [0.99, 3.035, 1.296], G[9]!, [1.27, 3.165, 1.368], [1.42, 3.215, 1.392], [1.545, 3.242, 1.405],
  [1.68, 3.262, 1.415], [1.812, 3.279, 1.423], [2.0, 3.291, 1.432], [2.2, 3.302, 1.437], [JOIN, BODY.S, BODY.W],
];
const CROSS = 9, TIP = 12;
const between3 = (a: Vec3, b: Vec3, t: number, out: Pt): Vec3 => { const p = mix(a, b, t); return [p[0], p[1] + out[0], p[2] + out[1]]; };

/** The plan at the seam over the bumper and at the lamps' upper edge, d by z. */
const PLAN: Pt[] = [[0, 0], [0.23, 0.008], [0.4, 0.035], [0.54, 0.075], [0.7, 0.15], [0.85, 0.235], [0.96, 0.325], [1.065, 0.44], [1.16, 0.57], [1.22, 0.72], [1.28, 0.98], [1.34, 1.42], [1.39, 1.9], [1.44, JOIN]];
const PLAN_LAMP: Pt[] = [[0, 0.06], [0.23, 0.066], [0.4, 0.083], [0.59, 0.125], [0.7, 0.175], [0.85, 0.27], [0.926, 0.335], [1.0, 0.425], [1.1, 0.53], [1.2, 0.67], [1.28, 0.88], [1.33, 1.17], [1.375, 1.6], [1.411, 2.06], [1.44, JOIN]];
const LAMP_Y = 1.907;
/** The bumper's seam falls from 1.42 m in the middle to 1.363 m at the joint. */
const seamY = (z: number): number => 1.42 - 0.057 * Math.min(1, z / 1.44) ** 2;
function skinD(z: number, y: number): number {
  const t = Math.max(0, Math.min(1.4, (y - 1.447) / 0.46));
  return along(PLAN, z) * (1 - t) + along(PLAN_LAMP, z) * t;
}
const zAt = (d: number): number => along(PLAN_LAMP.map((p): Pt => [p[1], p[0]]), d);
/** The cab's underside rises towards the front corners; there the bumper rolls back under itself. */
const HEM: Pt[] = [[0, 0.8], [0.23, 0.78], [0.54, 0.65], [0.85, 0.61], [JOIN, BODY.B]];
const rolled = (d: number, y: number): number => (y >= 1.02 ? 0 : 0.5 * Math.max(0, 1 - d / 1.1) * ((1.02 - y) / 0.4) ** 2);

// ---------------------------------------------------------------------------
// the surfaces

/** The windscreen's middle lies ahead of its edge. */
const BOW: Pt[] = [[0, 0.085], [2, 0.115], [5, 0.17], [CROSS, 0.2]];
/** Columns of the windscreen by share of its half width: the glass ends at the last but one. */
const SHARES: readonly number[] = [0, 0.3, 0.6, 0.86, 1];
const at = (line: readonly Vec3[], k: number): Vec3 => { const i = Math.min(line.length - 2, Math.floor(k)); return mix(line[i]!, line[i + 1]!, k - i); };
function screenPoint(f: number, k: number): Vec3 {
  const q = at(M, k), a = f * f;
  return [q[0] - along(BOW, k) * (1 - a), q[1] + 0.02 * (1 - a), q[2] * f];
}
const SCREEN_ROWS: readonly number[] = [0, 0.55, 2, 3, 4, 5, 6, 7.5, CROSS];
const SCREEN: Grid = SCREEN_ROWS.map((k) => SHARES.map((f) => screenPoint(f, k)));

/** The box of the destination display under its hood: the black ledge below it, its foot, its head. */
const LIP: Vec3 = [1.0, 3.436, 0.738], BOX_HEAD: Vec3 = [1.357, 3.805, 0.751], BOX_TIP: Vec3 = [1.42, 3.722, 0.93];
const HOOD: Grid = [
  SCREEN[SCREEN.length - 1]!,
  [[0.87, 3.435, 0], [0.885, 3.435, 0.3], [0.94, 3.435, 0.58], LIP, M[CROSS]!],
];
const BOX: Grid = [
  [HOOD[1]![0]!, HOOD[1]![1]!, HOOD[1]![2]!, LIP],
  [[1.04, 3.498, 0], [1.05, 3.499, 0.3], [1.075, 3.5, 0.58], [1.097, 3.503, 0.725]],
  [[1.3, 3.812, 0], [1.31, 3.811, 0.3], [1.335, 3.808, 0.58], BOX_HEAD],
];
/** Beside the box the surround runs on to the frame; the box's cheek stands out of it. */
const BESIDE: Vec3[] = [LIP, [1.14, 3.555, 0.815], [1.28, 3.645, 0.875], BOX_TIP];
const CHEEK: Grid = [LIP, BOX[1]![3]!, mix(BOX[1]![3]!, BOX_HEAD, 0.55), BOX_HEAD].map((p, i): Vec3[] => [p, BESIDE[i]!]);
const SURROUND: Grid = BESIDE.map((p, i): Vec3[] => [p, M[CROSS + i]!]);

/** The frame beside the windscreen, two faces folded along the crease, then rounding over. */
const FRAME: Grid = M.map((p, k): Vec3[] => [p, k < CROSS ? K[k]! : between3(p, G[k]!, 0.5, [0.02, 0.035]), G[k]!]);
/** The roof behind the box: across from the middle to G, the roof lamp's window in its first columns. */
const CROWN: Grid = [
  [[1.345, 3.828, 0], [1.388, 3.823, 0.443], [1.395, 3.818, 0.6], [1.405, 3.807, 0.77], BOX_TIP, M[TIP]!, FRAME[TIP]![1]!, G[12]!],
  [[1.56, 3.958, 0], [1.585, 3.95, 0.366], [1.6, 3.932, 0.56], [1.61, 3.9, 0.76], [1.62, 3.845, 0.92], [1.625, 3.79, 1.04], [1.63, 3.655, 1.205], G[13]!],
  [[1.76, 4.056, 0], [1.777, 4.047, 0.29], [1.78, 4.028, 0.52], [1.785, 3.99, 0.74], [1.79, 3.93, 0.9], [1.79, 3.862, 1.03], [1.775, 3.735, 1.185], G[14]!],
  [[1.96, 4.12, 0], [1.965, 4.113, 0.3], [1.97, 4.095, 0.52], [1.97, 4.06, 0.73], [1.97, 4.005, 0.89], [1.96, 3.94, 1.01], [1.955, 3.835, 1.125], G[15]!],
  [[2.18, 4.148, 0], [2.18, 4.142, 0.3], [2.175, 4.125, 0.52], [2.175, 4.092, 0.73], [2.17, 4.045, 0.87], [2.17, 3.995, 0.965], [2.165, 3.91, 1.065], G[16]!],
  [0, 0.3, 0.52, 0.72, 0.86, 0.93, 0.99, 1.042].map((z): Vec3 => [JOIN, along(BODY.roof.map((q): Pt => [q[1], q[0]]).reverse(), z), z]),
];
/** Between the frame and the cab side's top edge, the fairing's curve begins. */
const SHOULDER: Grid = G.slice(CROSS).map((p, i): Vec3[] => {
  const q = K[CROSS + i]!, w = (p[1] - q[1]) / 0.647;
  return i === G.length - CROSS - 1 ? [p, [JOIN, 3.8, 1.19], [JOIN, 3.543, 1.375], q] : [p, between3(p, q, 0.25, [0, 0.048 * w]), between3(p, q, 0.65, [0, 0.074 * w]), q];
});

/** The lower skin's columns: the windscreen's, the frame's foot, the stations of the cab side. */
const EDGE: Vec3[] = [...G.slice(0, CROSS + 1), ...K.slice(CROSS + 1)];
const COLUMNS: ReadonlyArray<{ z: number; top: Vec3 }> = [
  ...SHARES.map((f) => ({ z: f * 0.661, top: screenPoint(f, 0) })), { z: K[0]![2], top: K[0]! },
  ...EDGE.map((p, k) => ({ z: k < 6 ? Math.min(p[2], zAt(p[0])) : k === EDGE.length - 1 ? BODY.W : zAt(p[0]), top: p })),
];
/** Under the bumper the skin is open between these columns, for the coupler. */
const POCKET = 3;
export const ZP = COLUMNS[POCKET]!.z;
const POCKET_Y = 1.3;
const LOWER: Grid = COLUMNS.map(({ z, top }, i): Vec3[] => {
  const d0 = skinD(z, 1.2), hem = along(HEM, d0), p = (y: number): Vec3 => [skinD(z, y) + rolled(d0, y), y, z];
  const mid = hem + (1.02 - hem) * 0.5, y1 = Math.min(LAMP_Y, top[1] - 0.05);
  // a column behind the windscreen leans back to its place on the cab side's top edge
  const last = p(y1), up = mix(last, top, 0.5);
  return [p(hem), p(mid), p(1.02), p(POCKET_Y), p(seamY(z)), p(1.66), last, i < SHARES.length + 1 ? up : [up[0], up[1], up[2] + 0.012 * Math.min(1, (top[1] - y1) / 0.8)], top];
});

/** The lens over the face, [z, y]: its white edge and the black inside it, two pieces, for the notch at the frame's corner. */
const LENS: Pt[] = [[0, 1.535], [0.541, 1.544], [0.768, 1.563], [0.897, 1.601], [0.972, 1.649], [1.046, 1.704], [1.084, 1.819], [0.985, 1.875], [0.884, 1.923], [0.704, 1.971], [0, 1.971]];
const LENS_IN: Pt[] = [[0, 1.6], [0.463, 1.608], [0.677, 1.622], [0.857, 1.656], [0.977, 1.704], [1.051, 1.76], [1.007, 1.807], [0.9, 1.851], [0.745, 1.889], [0.575, 1.911], [0, 1.911]];
/** The frame's foot between the lamps. */
const FOOT: Pt[][] = [[[0, 1.855], [0.546, 1.855], [0.575, 1.911], [0, 1.911]], [[0, 1.911], [0.575, 1.911], [0.704, 1.971], [0, 1.971]], [[0, 1.971], [0.704, 1.971], [0.809, 2.045], [0.661, 2.3], [0, 2.3]]];
/** The quarter light, its pane let into the skin; the cab door's window (glass, frame). */
const QUARTER: Pt[][] = between([[0.465, 2.33], [0.58, 2.49], [0.85, 2.675], [1.1, 2.826], [1.145, 2.83], [1.178, 2.785]], [[0.465, 2.1], [0.66, 2.193], [0.85, 2.28], [1.178, 2.362]]);
const DOOR: Pt[] = [[1.496, 2.033], [1.858, 2.033], [1.864, 2.825], [1.496, 2.832]];

/** The gold sweep rising along the cab and the body, the white line under it, [d, y]; behind the last point they run level. */
const SWEEP_TOP: Pt[] = [[1.333, 1.47], [1.578, 1.671], [1.865, 1.853], [2.263, 2.069], [2.764, 2.317], [3.53, 2.647], [4.075, 2.843], [4.619, 3.018], [5.149, 3.136]];
const SWEEP_MID: Pt[] = [[1.333, 1.47], [1.578, 1.648], [1.865, 1.812], [2.263, 2.013], [2.764, 2.233], [3.53, 2.53], [4.075, 2.683], [4.619, 2.802], [5.149, 2.884]];
const SWEEP_FOOT: Pt[] = [[1.333, 1.47], [1.578, 1.632], [1.865, 1.779], [2.263, 1.963], [2.764, 2.178], [3.53, 2.441], [4.075, 2.583], [4.619, 2.703], [5.149, 2.784]];
/** The part of the sweep ahead of the joint or behind it. */
export function sweep(line: "gold" | "white", part: "cab" | "body"): Pt[][] {
  const cut = (t: readonly Pt[]): Pt[] => { const j: Pt = [JOIN, along(t, JOIN)]; return part === "cab" ? [...t.filter((p) => p[0] < JOIN), j] : [j, ...t.filter((p) => p[0] > JOIN)]; };
  return line === "gold" ? between(cut(SWEEP_TOP), cut(SWEEP_MID)) : between(cut(SWEEP_MID), cut(SWEEP_FOOT));
}

const PLAIN: readonly Tri[] = (() => {
  // colours cut into the lower skin: the lens, the frame's foot, the panes
  let t = cells(LOWER, 1, (i, j) => (i < POCKET && j < 3 ? "" : "black"));
  t = carve(t, 2, "lensWhite", [LENS]);
  t = carve(t, 2, "lens", [LENS_IN]);
  t = carve(t, 2, "frame", FOOT);
  t = carve(t, 0, "cabGlass", QUARTER);
  return carve(t, 0, "cabGlass", [DOOR]);
})();
const SKINS: Record<Paint, readonly Tri[]> = { orange: PLAIN, gold: carve(carve(PLAIN, 0, "frame", sweep("gold", "cab")), 0, "white", sweep("white", "cab")) };

// ---------------------------------------------------------------------------
// what is laid on them

/** A place on the windscreen: share f of its half width toward the viewer's left, station k. */
function onScreen(X: At, e: number, f: number, k: number, proud: number): Vec3 {
  const p = screenPoint(f, k), a = screenPoint(f, k + 0.2), u = minus(a, p), l = Math.hypot(u[0], u[1]);
  return [X(p[0] - (proud * u[1]) / l), p[1] + (proud * u[0]) / l, e * p[2]];
}

function glazing(m: MeshBuilder, X: At, e: number, paint: Paint): void {
  const box = cells(BOX, -1, () => "maskBlack");
  for (const s of [1, -1]) {
    m.scope("windscreen", () => put(m, X, e, cells(SCREEN, -1, (k, j) => (k >= 1 && k < 7 && j < 3 ? "screenGlass" : "maskBlack")), s));
    m.scope("destination box", () => {
      put(m, X, e, [...cells(HOOD, -1, () => "maskBlack"), ...box, ...cells(SURROUND, -1, () => "maskBlack"), ...cells(CHEEK, -1, () => "cheek")], s);
      // the edge over the box up to the roof
      put(m, X, e, cells([BOX[2]!, CROWN[0]!.slice(0, 4)], -1, () => "maskBlack"), s);
      put(m, X, e, cells([[BOX_HEAD, CROWN[0]![3]!], [BOX_TIP, BOX_TIP]], 1, () => "maskBlack"), s);
      lay(m, X, e, s, box, 2, "display", [[[0, 3.545], [0.665, 3.548], [0.688, 3.772], [0, 3.778]]], 0.004);
      lay(m, X, e, s, box, 2, "displayPale", [[[0, 3.572], [0.55, 3.574], [0.57, 3.748], [0, 3.752]]], 0.008);
    });
    m.scope("frame", () => put(m, X, e, cells(FRAME, -1, () => "frame"), s));
    // gold runs on over the roof behind the cab; the orange cap ends ahead of the joint, further back in the middle
    m.scope("crown", () => put(m, X, e, cells(CROWN, -1, (k, j) => (k < 2 && j === 0 ? "lampPod" : paint === "orange" && k >= 4 && j >= 4 ? "black" : "frame")), s));
    m.scope("shoulder", () => put(m, X, e, cells(SHOULDER, -1, () => "black"), s));
  }
  m.scope("upper head lamp", () => {
    const at = (z: number, y: number): Vec3 => { const a = along([[3.828, 1.345], [3.958, 1.56], [4.056, 1.76]], y); return [X(a - 0.012), y + 0.012, z]; };
    const pts: Vec3[] = [], N = 14, lamp = disc(0, 3.915, 0.1, 0.066, N);
    for (let i = 1; i + 1 < N; i++) for (const k of [0, i, i + 1]) pts.push(at(lamp[k]![0], lamp[k]![1]));
    m.facets("lampHead", pts, [e, 1.4, 0]);
  });
  m.scope("wiper", () => {
    // parked at the viewer's left: the foot under the glass, two rods to the joint, the upright blade
    const foot: Vec3 = [X(0.0), 2.02, e * 0.09], joint = onScreen(X, e, 0.66, 3.7, 0.055);
    m.rod("wiper", [X(0.1), 2.02, e * 0.09], [X(-0.02), 2.02, e * 0.09], 0.05, 8);
    m.rod("wiper", foot, joint, 0.016, 4);
    m.rod("wiper", [foot[0], foot[1] + 0.03, foot[2] + e * 0.07], onScreen(X, e, 0.6, 3.75, 0.055), 0.012, 4);
    m.rod("wiper", onScreen(X, e, 0.76, 0.8, 0.035), joint, 0.017, 4);
    m.rod("wiper", joint, onScreen(X, e, 0.55, 5.4, 0.035), 0.017, 4);
  });
}

/** Outlines [d, y] of the side's lettering where it runs on over the cab. */
export function onCab(m: MeshBuilder, X: At, e: number, s: number, mat: string, outlines: ReadonlyArray<readonly Pt[]>): void { lay(m, X, e, s, PLAIN, 0, mat, outlines, 0.012); }

/** The lamps, the operator's name, the cab door, signs and locks. */
function marks(m: MeshBuilder, X: At, e: number, paint: Paint): void {
  const skin = SKINS[paint];
  for (const s of [1, -1]) {
    const front = (mat: string, outlines: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, skin, 2, mat, outlines, proud);
    const flank = (mat: string, outlines: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, skin, 0, mat, outlines, proud);
    m.scope(s > 0 ? "lamp right" : "lamp left", () => {
      // the lamp's own cover ends in a slanting joint beside the name
      front("lampRing", [[[0.542, 1.853], [0.456, 1.609], [0.464, 1.609], [0.55, 1.853]]], 0.003);
      front("lampRing", [disc(0.672, 1.767, 0.098, 0.104, 16)], 0.005);
      front("lampHead", [disc(0.672, 1.767, 0.084, 0.09, 16)], 0.009);
      front("lampRing", [disc(0.876, 1.768, 0.052, 0.056, 12)], 0.005);
      front("lampRed", [disc(0.876, 1.768, 0.042, 0.046, 12)], 0.009);
    });
    m.scope("front name", () => {
      // read by the viewer ahead, whose left is the half z < 0 times the car's heading
      const k = -s * e, place = (q: Pt[], u: number, y: number): Pt[] => q.map((p): Pt => [k * (p[0] + u), p[1] + y]);
      if (paint === "gold") {
        front("white", leoExpress2012(0.232).map((q) => place(q, -0.425, 1.664)), 0.004);
      } else {
        front("white", leoNow("leo", 0.15, 0.95).map((q) => place(q, -0.2, 1.745)), 0.004);
        front("white", leoNow("express", 0.15, 0.95).map((q) => place(q, -0.21, 1.64)), 0.004);
        front("frame", [[-0.36, 1.83], [-0.315, 1.8], [-0.27, 1.775]].map((c) => place(disc(0, 0, 0.02, 0.02, 8), c[0]!, c[1]!)), 0.004);
        front("frame", [place([[-0.375, 1.655], [-0.345, 1.64], [-0.262, 1.71], [-0.292, 1.726]], 0, 0)], 0.004);
      }
    });
    m.scope("cab door", () => {
      // the window's rounded frame with its fine joint, the lock in the pane, the handle behind the quarter light
      const ring = (d0: number, d1: number, y0: number, y1: number, r: number, w: number): Pt[][] => { const a = rounded(d0, d1, y0, y1, r, 2), b = rounded(d0 + w, d1 - w, y0 + w, y1 - w, r - w, 2); return a.map((p, i): Pt[] => { const j = (i + 1) % a.length; return [p, a[j]!, b[j]!, b[i]!]; }); };
      flank("seam", ring(1.335, 2.0, 1.86, 3.03, 0.13, 0.014), 0.003);
      flank("seam", ring(1.425, 1.925, 1.96, 2.918, 0.07, 0.012), 0.003);
      // the joint of the panel round the quarter light
      flank("seam", ribbon([[0.4, 2.02], [0.6, 1.945], [0.82, 1.906], [1.14, 1.893], [1.2, 1.93], [1.222, 2.0], [1.222, 2.8], [1.2, 2.865], [1.14, 2.878], [1.08, 2.865], [0.845, 2.72], [0.575, 2.535]], 0.012), 0.003);
      flank("maskBlack", [rect(1.77, 1.862, 2.33, 2.5)], 0.004);
      flank("lampRing", [disc(1.815, 2.415, 0.03, 0.034, 10)], 0.008);
      flank("seam", [[[0.76, 2.24], [0.775, 2.246], [0.775, 2.625], [0.76, 2.615]]], 0.005);
      flank("seam", ring(2.13, 2.36, 1.475, 1.705, 0.112, 0.012), 0.003);
      flank("lampRing", [disc(2.275, 1.59, 0.022, 0.024, 8), rect(2.125, 2.15, 1.55, 1.63)], 0.006);
    });
    m.scope("signs", () => {
      flank("signGreen", [rect(1.72, 1.872, 1.173, 1.325)], 0.004);
      flank("white", [rect(1.74, 1.852, 1.232, 1.266), rect(1.779, 1.813, 1.193, 1.232), rect(1.779, 1.813, 1.266, 1.305)], 0.008);
      for (const d of [1.31, 1.5]) flank("signRose", [rect(d - 0.035, d + 0.035, 0.905, 0.955)], 0.004);
      flank("lampRing", [rect(1.45, 1.53, 1.255, 1.335)], 0.004);
      flank("lens", [rect(1.462, 1.518, 1.267, 1.323)], 0.008);
      for (const d of [0.95, 1.62, 2.28]) flank("seam", [disc(d, 1.29, 0.02, 0.022, 8)], 0.004);
    });
    m.scope("handle", () => {
      const z = side(s, 1.2, 1.345);
      block(m, "mirrorBlack", Math.min(X(1.195), X(1.265)), Math.max(X(1.195), X(1.265)), 2.29, 2.63, z[0], z[1]);
    });
  }
}

function seams(m: MeshBuilder, X: At): void {
  m.scope("seams", () => {
    const run = (s: number, a: Vec3, b: Vec3, r: number): void => m.rod("seam", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], r, 3, false);
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < LOWER.length; i++) run(s, LOWER[i]![4]!, LOWER[i + 1]![4]!, 0.009);
      run(s, LOWER[POCKET]![3]!, LOWER[POCKET]![4]!, 0.007);
    }
  });
}

/** The marker's black pod over each quarter light, the mirror hanging from its bright bent arm. */
function mirrors(m: MeshBuilder, X: At): void {
  for (const s of [1, -1]) m.scope("mirror", () => {
    // an egg lying along the train
    const egg: ReadonlyArray<readonly [number, number]> = [[0.685, 0.02], [0.72, 0.065], [0.79, 0.088], [0.88, 0.086], [0.96, 0.06], [1.01, 0.02]];
    const ring = (r: number): Array<[number, number]> => ngon(10, 1, 0, 0, 0).map((p): [number, number] => [s * 1.31 + p[0] * r * 1.15, 2.9 + p[1] * r]);
    for (let i = 0; i + 1 < egg.length; i++) {
      const a = egg[i]!, b = egg[i + 1]!, xa = X(a[0]), xb = X(b[0]);
      if (xa < xb) m.sweep("mirrorBlack", "x", ring(a[1]), xa, ring(b[1]), xb); else m.sweep("mirrorBlack", "x", ring(b[1]), xb, ring(a[1]), xa);
    }
    m.rod("mirrorBlack", [X(0.86), 2.88, s * 1.18], [X(0.86), 2.89, s * 1.3], 0.035, 6);
    const arm: Vec3[] = [[0.79, 2.85, 1.34], [0.79, 2.72, 1.35], [0.81, 2.66, 1.38], [0.87, 2.62, 1.445], [0.88, 2.55, 1.45]];
    for (let i = 0; i + 1 < arm.length; i++) { const a = arm[i]!, b = arm[i + 1]!; m.rod("chrome", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], 0.016, 6); }
    const z0 = 1.35, z1 = 1.545, y0 = 2.3, y1 = 2.7, c = 0.04;
    const r: Array<[number, number]> = [[z0 + c, y0], [z1 - c, y0], [z1, y0 + c], [z1, y1 - c], [z1 - c, y1], [z0 + c, y1], [z0, y1 - c], [z0, y0 + c]];
    const q = s > 0 ? r : r.map((_, i): [number, number] => { const p = r[7 - i]!; return [-p[0], p[1]]; });
    m.sweep("mirrorBlack", "x", q, Math.min(X(0.89), X(1.01)), q, Math.max(X(0.89), X(1.01)));
    const back = Math.sign(X(1) - X(0)), xb = X(1.014);
    m.facets("mirrorFace", [[xb, 2.33, s * 1.375], [xb, 2.33, s * 1.52], [xb, 2.67, s * 1.52], [xb, 2.33, s * 1.375], [xb, 2.67, s * 1.52], [xb, 2.67, s * 1.375]], [back, 0, 0]);
  });
}

// ---------------------------------------------------------------------------
// under the bumper: the buffers, the coupler in its pocket, the snowplough

/** The plough's painted plate, [z, d] at its foot 0.22 m and its head 0.41 m up. */
const PLOUGH: ReadonlyArray<readonly [Pt, Pt]> = [[[0, 0.68], [0, 0.72]], [[0.52, 0.7], [0.56, 0.74]], [[0.79, 0.84], [0.93, 0.9]], [[0.94, 1.01], [1.16, 1.14]]];

function frontGear(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  for (const s of [1, -1]) {
    m.scope("buffer", () => {
      const z = s * 0.9, y = 1.07;
      const tube = (mat: string, d0: number, d1: number, a: number, b: number): void => { const r = ngon(16, 1, 0, 0, 0).map((p): [number, number] => [z + p[0] * a, y + p[1] * b]); m.sweep(mat, "x", r, Math.min(X(d0), X(d1)), r, Math.max(X(d0), X(d1))); };
      tube("bufferShank", 0.45, -0.06, 0.125, 0.1);
      tube("bufferPale", -0.06, -0.3, 0.105, 0.085);
      const r = rounded(z - 0.157, z + 0.157, y - 0.157, y + 0.157, 0.04, 2).map((p): [number, number] => [p[0], p[1]]);
      m.sweep("bufferPlate", "x", r, Math.min(X(-0.3), X(-0.34)), r, Math.max(X(-0.3), X(-0.34)));
    });
    m.scope("pocket", () => {
      const c = LOWER[POCKET]!, p = (d: number, y: number): Vec3 => [X(d), y, s * ZP];
      const ring: Vec3[] = [p(c[0]![0], c[0]![1]), p(c[1]![0], c[1]![1]), p(c[2]![0], c[2]![1]), p(c[3]![0], c[3]![1]), p(0.8, POCKET_Y), p(0.8, c[0]![1])], cheek: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) cheek.push(ring[4]!, ring[(4 + i) % 6]!, ring[(5 + i) % 6]!);
      m.facets("couplerDark", cheek, [0, 0, -s]);
      m.facets("couplerDark", cheek.map((q): Vec3 => [q[0], q[1], q[2] + s * 0.012]), [0, 0, s]);
      // the ceiling out to the bumper's edge
      for (let i = 0; i < POCKET; i++) {
        const a = LOWER[i]![3]!, b = LOWER[i + 1]![3]!, a0: Vec3 = [X(a[0]), a[1], s * a[2]], b0: Vec3 = [X(b[0]), b[1], s * b[2]], a1: Vec3 = [X(0.12), POCKET_Y, s * a[2]], b1: Vec3 = [X(0.12), POCKET_Y, s * b[2]];
        m.facets("couplerDark", [a0, b0, b1, a0, b1, a1], [0, -1, 0]);
      }
    });
    m.scope("cab floor", () => {
      const fan: Vec3[] = [];
      for (let i = POCKET; i + 1 < LOWER.length; i++) { const a = LOWER[i]![0]!, b = LOWER[i + 1]![0]!; fan.push([X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(JOIN), BODY.B, s * ZP]); }
      const y = LOWER[POCKET]![0]![1], p0: Vec3 = [X(0.8), y, 0], p1: Vec3 = [X(0.8), y, s * ZP], p2: Vec3 = [X(JOIN), BODY.B, s * ZP], p3: Vec3 = [X(JOIN), BODY.B, 0];
      fan.push(p0, p1, p2, p0, p2, p3);
      const a = LOWER[POCKET]![0]!;
      fan.push([X(a[0]), a[1], s * a[2]], p2, p1);
      m.facets("under", fan, [0, -1, 0]);
    });
    m.scope("snowplough", () => {
      const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
      const at = (i: number, k: 0 | 1, back: number, y: number): Vec3 => { const q = PLOUGH[i]![k]; return [X(q[1] + back), y, s * q[0]]; };
      for (let i = 0; i + 1 < PLOUGH.length; i++) {
        const n: Vec3 = [e, 0.2, s * (i === 0 ? 0.05 : 1)], r: Vec3 = [-e, -0.2, -n[2]];
        quad("plough", at(i, 0, 0, 0.22), at(i + 1, 0, 0, 0.22), at(i + 1, 1, 0, 0.41), at(i, 1, 0, 0.41), n);
        quad("ploughBlack", at(i, 1, 0, 0.41), at(i + 1, 1, 0, 0.41), at(i + 1, 1, 0.03, 0.54), at(i, 1, 0.03, 0.54), n);
        quad("ploughBlack", at(i, 0, 0.03, 0.22), at(i + 1, 0, 0.03, 0.22), at(i + 1, 1, 0.03, 0.41), at(i, 1, 0.03, 0.41), r);
        quad("ploughBlack", at(i, 1, 0.03, 0.41), at(i + 1, 1, 0.03, 0.41), at(i + 1, 1, 0.06, 0.54), at(i, 1, 0.06, 0.54), r);
        quad("ploughBlack", at(i, 0, 0, 0.22), at(i + 1, 0, 0, 0.22), at(i + 1, 0, 0.03, 0.22), at(i, 0, 0.03, 0.22), [0, -1, 0]);
      }
      cube("ploughBlack", 0.88, 1.95, 0.42, 0.58, s * 0.5, s * 0.66);
    });
  }
  // the bulkhead between the cab and the motor bogie's well
  m.scope("bulkhead", () => cube("under", JOIN - 0.03, JOIN - 0.01, BODY.B + 0.01, 1.3, -1.41, 1.41));
  m.scope("pocket", () => {
    cube("couplerDark", 0.8, 0.86, 0.7, 1.36, 0.004 - ZP, ZP - 0.004);
    cube("couplerDark", 0.12, 0.8, POCKET_Y, 1.34, -ZP, ZP);
  });
  m.scope("coupler", () => coupler(m, X, e));
}

/** The automatic coupler, bright steel: shank, head with cone and cup, the contacts' black lid over it, hoses and taps. */
function coupler(m: MeshBuilder, X: At, e: number): void {
  // z toward the viewer's left
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  const y = 1.05;
  m.rod("couplerSteel", at(0.8, y, 0), at(-0.1, y, 0), 0.1, 10);
  m.rod("couplerDark", at(0.4, y, 0), at(0.15, y, 0), 0.16, 10);
  cube("couplerSteel", -0.36, -0.08, 0.92, 1.2, -0.22, 0.24);
  cube("couplerSteel", -REACH + 0.02, -0.36, 0.89, 1.22, -0.25, 0.27);
  // the cone at the viewer's left, the cup beside it
  const ring = (r: number): Array<[number, number]> => ngon(14, r, 0, e * 0.12, y + 0.01).map((p): [number, number] => [p[0], p[1]]);
  const x0 = X(-REACH + 0.02), x1 = X(-REACH);
  if (x0 < x1) m.sweep("bufferPale", "x", ring(0.115), x0, ring(0.08), x1); else m.sweep("bufferPale", "x", ring(0.08), x1, ring(0.115), x0);
  m.rod("slot", at(-REACH + 0.02, y + 0.01, -0.12), at(-REACH + 0.012, y + 0.01, -0.12), 0.105, 14);
  for (const p of [[0.235, 1.18], [0.235, 0.93], [-0.215, 1.18], [-0.215, 0.93], [0.01, 1.2], [0.01, 0.91]]) m.rod("slot", at(-REACH + 0.02, p[1]!, p[0]!), at(-REACH + 0.013, p[1]!, p[0]!), 0.017, 6);
  cube("couplerDark", -0.3, 0.02, 1.24, 1.3, -0.1, 0.27);
  cube("bufferPlate", 0.0, 0.03, 1.27, 1.4, -0.06, 0.24);
  for (const z of [0.18, -0.02]) m.facets("plugYellow", [at(-0.004, 1.32, z - 0.03), at(-0.004, 1.32, z + 0.03), at(-0.004, 1.37, z)], [e, 0, 0]);
  // the uncoupling handle under the head
  m.rod("couplerSteel", at(-0.36, 0.9, 0.0), at(-0.38, 0.76, -0.17), 0.018, 6);
  m.rod("couplerSteel", at(-0.34, 0.87, 0.16), at(-0.34, 0.87, -0.02), 0.014, 6);
  const runs: ReadonlyArray<readonly [number, number]> = [[-0.33, 0.72], [-0.4, 0.64], [0.34, 0.7]];
  for (const h of runs) {
    const run: Vec3[] = [at(0.12, 1.2, h[0] * 0.8), at(-0.12, 1.12, h[0]), at(-0.18, 0.92, h[0]), at(-0.1, h[1], h[0] * 0.92), at(0.15, h[1], h[0] * 0.5)];
    for (let j = 0; j + 1 < run.length; j++) m.rod("rubber", run[j]!, run[j + 1]!, 0.022, 6);
  }
}

/** The cab from the coupler's face to its joint with the coach body, X the place of d behind the bumper's corners. */
export function drawLeoNose(m: MeshBuilder, X: At, paint: Paint): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) put(m, X, e, SKINS[paint], s); });
    glazing(m, X, e, paint);
    marks(m, X, e, paint);
    seams(m, X);
    mirrors(m, X);
    frontGear(m, X, e);
  });
}
