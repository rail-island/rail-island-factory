// The E1000's streamlined cab: the raked nose with its two windscreens, the bonnet cover's arched
// seam, the orange face with deep lamp recesses and vent slots, the coupler in its cut-out, the
// silver skirt over a hazard-striped plough, and the paint, cab window and door on the side.
// Measured on the photographs in assets/tra-e1000/ (SOURCES.md) with four fitted cameras.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { blockX } from "./emuParts.ts";
import { box, threes, type At, type Tri } from "./traTemu2000Skin.ts";
import { closeNose, fromAhead, fromSide, inset, lay, middleAt, NOSE_JOIN, pieces, pierce, ribbon, rounded, skirtSkin, softened, tint, inlay, upperSkin } from "./traE1000Skin.ts";

/** The livery's heights: the red lines, the silver line over each, the orange band. */
export const PAINT_Y = { lower: [1.223, 1.291] as const, upper: [1.772, 1.84] as const, orange: [1.887, 2.825] as const };

/** The red line's middle from the coupler's cut-out round the corner, back along the side and up to the upper line. */
const RED: Pt[] = [
  ...([[0.0, 0.7], [0.25, 0.735], [0.7, 0.825], [1.05, 0.925], [1.28, 1.01]] as const).map(([z, y]): Pt => fromAhead(z, y)),
  ...([[1.12, 1.085], [1.4, 1.145], [1.7, 1.2], [1.96, 1.262], [2.12, 1.42], [2.43, 1.806], [NOSE_JOIN, 1.806]] as const).map(([d, y]): Pt => fromSide(d, y)),
];
/** The lower line, straight back from the meeting point. */
const LOWER: Pt[] = [fromSide(1.93, 1.257), fromSide(NOSE_JOIN, 1.257)];
/** The orange's upper edge: level over the face, up round the corner, up the side along the windscreen, back over the door. */
const CREST: Pt[] = [
  ...([[0, 1.487], [0.6, 1.487], [1.0, 1.492], [1.18, 1.518]] as const).map(([z, y]): Pt => fromAhead(z, y)),
  ...([[1.13, 1.59], [1.4, 1.68], [1.6, 1.765], [1.79, 1.89], [2.1, 2.16], [2.47, 2.52], [2.7, 2.735], [2.84, 2.825], [NOSE_JOIN, 2.825]] as const).map(([d, y]): Pt => fromSide(d, y)),
];
const shifted = (p: readonly Pt[], w: number): Pt[] => p.map((b, i): Pt => {
  const a = p[Math.max(0, i - 1)]!, c = p[Math.min(p.length - 1, i + 1)]!, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return [b[0] - ((c[1] - a[1]) / l) * w, b[1] + ((c[0] - a[0]) / l) * w];
});
/** The orange stands a silver line's width over the red. */
const ORANGE = pieces([...shifted(RED, 0.081), ...[...CREST].reverse()]);

/** The bonnet cover's seam: over the face in an arch, down round the corner and through the skirt. */
const SEAM: Pt[] = ([[0, 1.79], [0.34, 1.775], [0.65, 1.71], [0.88, 1.635], [1.11, 1.545], [1.28, 1.44], [1.365, 1.31], [1.385, 1.18], [1.37, 1.05], [1.345, 0.94]] as const).map(([z, y]): Pt => fromAhead(z, y));

/** Seen from ahead [z, y] on the positive side: the windscreen's gasket, the lamp recess and its floor, the coupler's cut-out. */
const SCREEN: Pt[] = softened([[0.03, 2.385], [1.17, 2.365], [1.16, 3.02], [0.03, 3.02]], 0.13, 3);
const RECESS: Pt[] = [[0.92, 1.285], [0.9, 1.355], [0.845, 1.392], [0.75, 1.4], [0.62, 1.385], [0.51, 1.34], [0.45, 1.265], [0.475, 1.195], [0.57, 1.157], [0.72, 1.15], [0.85, 1.175], [0.905, 1.225]];
const RECESS_FLOOR = 0.7;
const GAP: Pt[] = [[0, 0.5], [0.27, 0.5], [0.27, 0.9], [0.245, 1.0], [0.19, 1.07], [0.11, 1.095], [0, 1.1]];
const GAP_FLOOR = 1.0;

/** The panel round the lamps and slots: its joint, and the screws at its corners. */
const PANEL: Pt[] = [[0, 1.475], [0.9, 1.478], [0.985, 1.45], [1.02, 1.38], [1.015, 1.2], [1.0, 1.06], [0.95, 0.985], [0.86, 0.95], [0.5, 0.872], [0.27, 0.83]];
const SCREWS: Pt[] = [[0.283, 1.436], [0.97, 1.3], [0.93, 1.02]];
/** The cab side window's outline [d, y], and the glass's bars. */
const CAB_WINDOW: Pt[] = [[3.292, 2.25], [3.292, 2.94], [3.25, 3.01], [3.15, 3.04], [3.04, 3.025], [2.93, 2.965], [2.8, 2.838], [2.64, 2.652], [2.42, 2.392], [2.345, 2.3], [2.35, 2.23], [2.42, 2.18], [3.21, 2.17], [3.27, 2.195]];
const DOOR = { d: [3.49, 4.06] as const, y: [1.35, 3.13] as const };

/** The nose of a power car facing e with its front coupling plane at X(-0.03). */
export function drawNose(m: MeshBuilder, X: At, e: number, number: string): void {
  const cutLamp = pierce(upperSkin("noseSilver"), RECESS), upper = pierce(cutLamp.skin, GAP), lower = pierce(skirtSkin("skirtSilver"), GAP);
  for (const s of [1, -1]) m.scope(s > 0 ? "right half" : "left half", () => {
    let skin: Tri[] = upper.skin, skirt: Tri[] = lower.skin;
    m.scope("livery", () => {
      skin = inlay(skin, "orange", ORANGE, "round");
      skin = tint(m, X, e, skin, s, "red", [...ribbon(RED, 0.068), ...ribbon(LOWER, 0.068)], 0.004, "round");
      // under the cover's corner the lines run on down over the skirt
      skirt = tint(m, X, e, skirt, s, "orange", ORANGE, 0.002, "round");
      skirt = tint(m, X, e, skirt, s, "red", ribbon(RED, 0.068), 0.004, "round");
    });
    m.scope("shell", () => { for (const t of [...skin, ...skirt]) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]); });
    m.scope("cover joint", () => {
      lay(m, X, e, upper.skin, s, "seam", ribbon(SEAM, 0.015), 0.007, "round");
      lay(m, X, e, lower.skin, s, "seam", ribbon([[1.325, 0.9], [1.24, 0.6], [1.12, 0.4], [0.97, 0.24]], 0.02), 0.004, "ahead");
    });
    m.scope("lamp panel", () => {
      lay(m, X, e, upper.skin, s, "seamThin", ribbon(PANEL, 0.009), 0.006, "ahead");
      lay(m, X, e, upper.skin, s, "steel", SCREWS.map(([z, y]) => rounded(z - 0.014, z + 0.014, y - 0.014, y + 0.014, 0.013, 1)), 0.007, "ahead");
      for (const [z, h] of [[0.148, 0.052], [0.204, 0.082], [0.26, 0.052]] as const) lay(m, X, e, upper.skin, s, "slot", [rounded(z - 0.016, z + 0.016, 1.285 - h, 1.285 + h, 0.0155, 2)], 0.006, "ahead");
    });
    m.scope("lamps", () => lampRecess(m, X, e, s, cutLamp.edge));
    m.scope("coupler opening", () => {
      for (const [a, b] of [...upper.edge, ...lower.edge]) {
        // the middle line's edge is open to the other half
        if (a[2] < 1e-6 && b[2] < 1e-6) continue;
        const A: Vec3 = [X(a[0]), a[1], s * a[2]], B: Vec3 = [X(b[0]), b[1], s * b[2]], C: Vec3 = [X(GAP_FLOOR), b[1], s * b[2]], D: Vec3 = [X(GAP_FLOOR), a[1], s * a[2]];
        const mid = [(a[1] + b[1]) / 2 - 0.8, (a[2] + b[2]) / 2];
        m.facets("hollow", [A, B, C, A, C, D], Math.abs(a[1] - b[1]) > Math.abs(a[2] - b[2]) ? [0, 0, -s * Math.sign(mid[1]!)] : [0, -Math.sign(mid[0]!), 0]);
      }
      m.facets("hollow", pieces(GAP).flatMap((q) => q.map(([z, y]): Vec3 => [X(GAP_FLOOR), y, s * z])), [e, 0, 0]);
    });
    m.scope("windscreen", () => {
      lay(m, X, e, upper.skin, s, "gasket", [SCREEN], 0.006, "ahead");
      lay(m, X, e, upper.skin, s, "screenGlass", [inset(SCREEN, 0.045)], 0.012, "ahead");
    });
    m.scope("cab window", () => {
      const glass = inset(CAB_WINDOW, 0.035);
      lay(m, X, e, upper.skin, s, "frameSilver", [CAB_WINDOW], 0.007, "side");
      lay(m, X, e, upper.skin, s, "cabGlass", [glass], 0.012, "side");
      lay(m, X, e, upper.skin, s, "frameSilver", [box(2.63, 3.262, 2.585, 2.625), box(2.8, 2.825, 2.2, 2.59), box(3.0, 3.025, 2.2, 2.59)], 0.016, "side");
    });
    m.scope("cab door", () => cabDoor(m, X, e, s, upper.skin));
    m.scope("release hatch", () => {
      const oval = (a: number, b: number): Pt[] => Array.from({ length: 12 }, (_, k): Pt => [1.795 + a * Math.cos((k * Math.PI) / 6), 1.555 + b * Math.sin((k * Math.PI) / 6)]);
      lay(m, X, e, upper.skin, s, "seamThin", ribbon(oval(0.125, 0.145), 0.012, true), 0.006, "side");
      lay(m, X, e, upper.skin, s, "slot", [box(1.77, 1.82, 1.53, 1.62)], 0.006, "side");
      lay(m, X, e, upper.skin, s, "orange", [box(1.785, 1.803, 1.545, 1.605)], 0.01, "side");
    });
  });
  m.scope("skirt", () => {
    closeNose(m, X, e, "lipSilver", "hollow");
    // the bright bead along the lip behind the cover
    for (const s of [1, -1]) m.rod("lipSilver", [X(1.05), 0.905, s * 1.318], [X(1.9), 0.9, s * 1.35], 0.014, 6);
    plough(m, X, e);
  });
  m.scope("coupler", () => coupler(m, X, e));
  m.scope("roof lamp", () => {
    const oval = (a: number, b: number): Pt[] => Array.from({ length: 16 }, (_, k): Pt => [a * Math.cos((k * Math.PI) / 8), 3.255 + b * Math.sign(Math.sin((k * Math.PI) / 8)) * Math.abs(Math.sin((k * Math.PI) / 8)) ** 0.8]);
    lay(m, X, e, upper.skin, 1, "gasket", [oval(0.262, 0.135)], 0.008, "ahead");
    lay(m, X, e, upper.skin, 1, "lampGlass", [oval(0.215, 0.098)], 0.014, "ahead");
    for (const z of [-0.1, 0.1]) lay(m, X, e, upper.skin, 1, "lampHead", [ngon(12, 0.068, 0, z, 3.25).map((p): Pt => [p[0], p[1]])], 0.02, "ahead");
  });
  m.scope("number plate", () => {
    // on the windscreen's upper corner at the reader's left, on the car's right side
    const r = e, plate: Pt[] = [[1.05, 2.83], [0.63, 2.83], [0.63, 2.945], [1.05, 2.945]], mid = 0.84;
    lay(m, X, e, upper.skin, r, "plateWhite", [plate], 0.018, "ahead");
    const w = 0.055, gap = 0.016, wide = strokeWidth(number, w, gap);
    lay(m, X, e, upper.skin, r, "plateRed", threes(strokeText(number, -wide / 2, 0, 0.075, w, gap, false, 0.015).map(([u, v]): Pt => [mid - u, 2.85 + v])), 0.022, "ahead");
  });
  m.scope("wipers", () => { for (const s of [1, -1]) wiper(m, X, s); });
}

/** The lamps at the foot of a funnel sunk into the face: a big headlamp inboard, a red tail lamp outboard, a bracket between them. */
function lampRecess(m: MeshBuilder, X: At, e: number, s: number, edge: ReadonlyArray<readonly [Vec3, Vec3]>): void {
  // the funnel narrows from the edge in the skin to the lamps' window
  const c: Pt = [0.735, 1.284], shrink = (p: Vec3): Vec3 => [Math.max(p[0] + 0.012, RECESS_FLOOR), c[1] + (p[1] - c[1]) * 0.86, c[0] + (p[2] - c[0]) * (p[2] > c[0] ? 0.96 : 0.6)];
  const P = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
  const floor: Vec3[] = [];
  for (const [a, b] of edge) {
    const c1 = shrink(a), d1 = shrink(b);
    m.facets("orangeDeep", [P(a), P(b), P(d1), P(a), P(d1), P(c1)], [e * 0.5, c[1] - (a[1] + b[1]) / 2, s * (c[0] - (a[2] + b[2]) / 2)]);
    floor.push([X(RECESS_FLOOR), c[1], s * c[0]], P(c1), P(d1));
  }
  m.facets("orangeDeep", floor, [e, 0, 0]);
  const disc = (mat: string, z: number, r: number, d: number, depth: number): void => { const ring = ngon(12, r, 0, s * z, c[1]).map((p): [number, number] => [p[0], p[1]]); m.sweep(mat, "x", ring, X(d + depth), ring, X(d)); };
  disc("lampRim", 0.665, 0.082, 0.664, 0.045); disc("lampHead", 0.665, 0.066, 0.66, 0.03);
  disc("lampRim", 0.822, 0.07, 0.674, 0.035); disc("lampRed", 0.822, 0.056, 0.67, 0.03);
  for (const y of [1.215, 1.35]) blockX(m, "wiper", X(0.655), X(0.7), y - 0.006, y + 0.006, s * 0.75 - 0.03, s * 0.75 + 0.03);
  for (const z of [0.735, 0.765]) blockX(m, "wiper", X(0.65), X(0.662), 1.21, 1.355, s * z - 0.005, s * z + 0.005);
}

/** The narrow door with its tall round-cornered light, the bare kick plate, and a long grip in a dark slot on either side. */
function cabDoor(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[]): void {
  const [a, b] = DOOR.d, [y0, y1] = DOOR.y;
  const on = (mat: string, p: Pt[][], proud: number): void => lay(m, X, e, skin, s, mat, p, proud, "side");
  const leaf = rounded(a, b, y0, y1, 0.09, 2);
  on("gasket", ribbon(leaf, 0.022, true), 0.008);
  on("frameSilver", [rounded(3.55, 3.965, 2.325, 3.075, 0.1, 2)], 0.008);
  on("cabGlass", [rounded(3.585, 3.93, 2.36, 3.04, 0.075, 2)], 0.016);
  on("bareSteel", [rounded(3.525, 4.025, 1.385, 1.685, 0.06, 2)], 0.008);
  on("steel", [box(3.53, 3.68, 2.09, 2.115)], 0.014);
  for (const [g0, g1] of [[3.375, 3.455], [4.1, 4.18]] as const) {
    on("slot", [box(g0, g1, 1.32, 2.86)], 0.007);
    const x = X((g0 + g1) / 2), z = s * 1.462;
    m.rod("rail", [x, 1.36, z], [x, 2.72, z], 0.015, 6);
    for (const y of [1.36, 2.71]) blockX(m, "rail", x - 0.012, x + 0.012, y - 0.012, y + 0.012, s * 1.44, z);
  }
  // the steps under the sill
  blockX(m, "rail", X(3.52), X(4.03), 1.325, 1.355, s * 1.42, s * 1.49);
  const [l0, l1] = [3.63, 3.93];
  for (const d of [l0, l1]) blockX(m, "stepGrey", X(d - 0.02), X(d + 0.02), 0.72, 1.32, s * 1.36, s * 1.455);
  blockX(m, "slot", X(l0), X(l1), 0.98, 1.31, s * 1.435, s * 1.4475);
  for (const y of [1.06, 0.74]) blockX(m, "rail", X(l0 - 0.01), X(l1 + 0.01), y - 0.018, y + 0.018, s * 1.33, s * 1.475);
  blockX(m, "caseDark", X(l0), X(l1), 0.76, 0.9, s * 1.33, s * 1.345);
}

/** The plate under the skirt, striped yellow and black, bent back from its middle. */
function plough(m: MeshBuilder, X: At, e: number): void {
  // how far back, the foot and the head across the plate
  const row = (z: number): { d: number; y0: number; y1: number } => ({ d: 0.52 + 0.3 * z * z + 0.12 * z, y0: 0.13 + 0.05 * z, y1: 0.37 - 0.1 * z });
  const n = 6, zs = Array.from({ length: n + 1 }, (_, k) => (1.02 * k) / n), lean = -0.13;
  for (const s of [1, -1]) for (let k = 0; k < n; k++) {
    const mat = (s > 0 ? k : k + 1) % 2 ? "hazardYellow" : "hazardBlack";
    const z0 = zs[k]!, z1 = zs[k + 1]!;
    // the stripes lean inward toward the foot; the outer end stands straight
    const f0 = k === 0 ? 0 : z0 + lean * 0.5, f1 = k === n - 1 ? z1 : z1 + lean * 0.5, h0 = k === 0 ? 0 : z0 - lean * 0.5, h1 = k === n - 1 ? z1 : z1 - lean * 0.5;
    const pa: Vec3 = [X(row(f0).d), row(f0).y0, s * f0], pb: Vec3 = [X(row(f1).d), row(f1).y0, s * f1], pc: Vec3 = [X(row(h1).d), row(h1).y1, s * h1], pd: Vec3 = [X(row(h0).d), row(h0).y1, s * h0];
    m.facets(mat, [pa, pb, pc, pa, pc, pd], [e, 0, 0]);
    const back = (p: Vec3): Vec3 => [p[0] - e * 0.05, p[1], p[2]];
    m.facets("hazardBlack", [back(pa), back(pb), back(pc), back(pa), back(pc), back(pd)], [-e, 0, 0]);
    m.facets("hazardBlack", [pa, pb, back(pb), pa, back(pb), back(pa)], [0, -1, 0]);
    m.facets("hazardBlack", [pd, pc, back(pc), pd, back(pc), back(pd)], [0, 1, 0]);
    if (k === n - 1) m.facets(mat, [pb, pc, back(pc), pb, back(pc), back(pb)], [0, 0, s]);
  }
  // its stays up to the frame
  for (const z of [-0.6, 0.6]) blockX(m, "caseDark", X(0.72), X(0.82), 0.2, 0.42, z - 0.05, z + 0.05);
}

/** The knuckle coupler in the cut-out, its draw bar, the uncoupling lever and the two brake hoses with red and white cocks. */
function coupler(m: MeshBuilder, X: At, e: number): void {
  const y = 0.86, B = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => blockX(m, mat, X(d0), X(d1), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("draw bar", () => { B("couplerGrey", 0.3, 0.98, y - 0.08, y + 0.1, -0.1, 0.1); B("couplerDark", 0.36, 0.98, y - 0.19, y - 0.08, -0.22, 0.22); });
  m.scope("head", () => {
    // the head's plan: the guard arm on one side, the knuckle on the other, a mouth between
    const top = (p: ReadonlyArray<readonly [number, number]>, mat: string, y0: number, y1: number): void => { const r = turned(p.map(([d, z]): [number, number] => [X(d), e * z])); m.prism(mat, r, y0, y1); m.cap(mat, r, y0, false); };
    top([[0.32, -0.16], [0.32, 0.16], [0.2, 0.19], [0.13, 0.19], [0.13, -0.14], [0.2, -0.2]], "couplerDark", y - 0.17, y + 0.17);
    top([[0.16, 0.1], [0.16, 0.2], [0.03, 0.235], [-0.02, 0.215], [0.02, 0.14], [0.09, 0.1]], "couplerDark", y - 0.15, y + 0.15);
    top([[0.16, -0.2], [0.16, -0.06], [0.09, -0.05], [0.02, -0.03], [-0.03, -0.05], [-0.03, -0.12], [0.03, -0.19]], "couplerGrey", y - 0.15, y + 0.15);
    m.prism("couplerDark", ngon(10, 0.075, 0, X(0.11), e * -0.2), y - 0.2, y + 0.16);
    m.prism("couplerGrey", ngon(8, 0.032, 0, X(0.07), e * -0.12), y - 0.19, y + 0.21);
    B("couplerDark", 0.1, 0.26, y + 0.17, y + 0.215, -0.07, 0.07);
    m.cap("couplerDark", ngon(10, 0.075, 0, X(0.11), e * -0.2), y - 0.2, false);
  });
  m.scope("uncoupling lever", () => {
    m.rod("couplerDark", [X(0.2), y - 0.27, -0.24], [X(0.2), y - 0.27, 0.24], 0.013, 6);
    for (const z of [-0.12, 0.12]) m.rod("couplerDark", [X(0.2), y - 0.27, z], [X(0.2), y - 0.15, z], 0.012, 6);
  });
  // the hoses stand on the car's left, beside the coupler
  m.scope("brake hoses", () => {
    const s = -e;
    for (const [mat, z, top, low, out] of [["cockRed", 0.4, 0.68, 0.42, 0.12], ["cockWhite", 0.5, 0.56, 0.36, 0.16]] as const) {
      const d = middleAt(top) + 0.05;
      m.rod("couplerGrey", [X(d), top, s * z], [X(d - 0.1), top - 0.03, s * (z - 0.02)], 0.024, 8);
      m.rod(mat, [X(d - 0.1), top - 0.03, s * (z - 0.02)], [X(d - 0.16), top - 0.13, s * (z - 0.06)], 0.034, 8);
      m.rod(mat, [X(d - 0.13), top - 0.05, s * (z + 0.03)], [X(d - 0.2), top + 0.03, s * (z + 0.05)], 0.012, 6);
      const line: Vec3[] = [[X(d - 0.16), top - 0.13, s * (z - 0.06)], [X(d - 0.18), low, s * (z - 0.16)], [X(d - 0.2), low - 0.08, s * (z - 0.32)], [X(d - 0.2), low - 0.02, s * (z - 0.5)], [X(d - 0.18), low + out, s * (z - 0.58)]];
      for (let i = 0; i + 1 < line.length; i++) m.rod("hose", line[i]!, line[i + 1]!, 0.021, 5);
      m.rod(mat, line[4]!, [line[4]![0], line[4]![1] + 0.05, line[4]![2]], 0.032, 8);
    }
  });
}
/** A plan's ring wound counter-clockwise seen from above, as the prisms want it. */
function turned(p: Array<[number, number]>): Array<[number, number]> {
  let area = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; area += a[0] * b[1] - b[0] * a[1]; }
  return area < 0 ? p : [...p].reverse();
}

/** A wiper hung from its spindle over the windscreen's outer half, its blade lying inward on the glass. */
function wiper(m: MeshBuilder, X: At, s: number): void {
  const on = (z: number, y: number, off: number): Vec3 => { const k = z / 1.42, c = middleAt(y) + 0.65 * (1 - Math.sqrt(1 - k * k)); return [X(c - off * 0.7), y + off * 0.7, s * z]; };
  const root = on(0.6, 3.17, 0.03), knee = on(0.36, 2.99, 0.05), foot = on(0.17, 2.86, 0.04);
  m.scope("spindle", () => { m.rod("wiper", on(0.6, 3.17, -0.02), on(0.6, 3.17, 0.06), 0.035, 8); m.rod("wiper", on(0.63, 3.19, 0.05), on(0.6, 3.27, 0.06), 0.012, 6); });
  for (const o of [0, 0.03]) m.rod("wiper", [root[0], root[1] - o, root[2]], [foot[0], foot[1] + 0.02 - o, foot[2]], 0.009, 6);
  m.rod("wiper", knee, foot, 0.012, 6);
  m.rod("wiper", on(0.19, 2.98, 0.025), on(0.16, 2.55, 0.025), 0.012, 6);
}
