// The body of the SBB Re 460 (re460.ts), measured on photographs whose cameras were solved together from the published
// lengths (assets/sbb-re460/SOURCES.md): the Pininfarina cab with one trapezoidal windscreen in a face leaning back over a
// rounded bumper, the black band from the screen over the side window and the door, the hipped grey cap; walls with
// thirteen ribs that carry the tall white arrow emblem and the sliced SBB CFF FFS; the louvred roof edges.
// The locomotive is the same turned half round, so `half` draws the +X cab and the +Z side and re460.ts turns it.
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { CabNose, type NoseLayer, type NoseScan, type Pt } from "./cabNose.ts";
import { letters, wordWidth } from "./letters.ts";

/** The bumper's tip, where the cab meets the machine room. */
export const TIP = 8.88, JOIN = 6.376;
/** The foot of the lower band, the step above it, the red paint's foot, the wall's fold, the red paint's head, the louvres' head, the crown. */
export const FOOT = 0.46, STEP = 0.75, RED = 1.22, FOLD = 3.3, EAVE = 3.45, WING = 3.94, CROWN = 4.31;
/** Half the width: the walls, the red paint's head, the louvres' head, the crown. */
export const HW = 1.48, EAVE_HW = 1.4, WING_HW = 1.1, CROWN_HW = 0.44;
/** The front's black band and the windscreen's corners [lateral, y]. */
export const BAND: Pt = [2.49, 3.18];
export const BAND_REAR = 6.45;
export const SCREEN = { head: [1.1, 3.3], foot: [1.15, 2.32] } as const;
/** The thirteen ribs: their x span, the first and the last one's middle. */
export const RIBS = { n: 13, x: [-5.1, 5.1], y: [1.4, 3.085] } as const;
export const ribY = (i: number): number => RIBS.y[0] + ((RIBS.y[1] - RIBS.y[0]) * i) / (RIBS.n - 1);
/** The louvres on the roof's edge: their x span and the number of panels. */
export const LOUVRES = { x: [-5.1, 5.1], n: 19 } as const;

/** The face's centre line, d behind the tip. */
export const PROFILE: Pt[] = [
  [0.18, 0.42], [FOOT, 0.28], [STEP, 0.18], [RED, 0.05], [1.45, 0], [1.68, 0.025], [1.95, 0.1], [2.15, 0.19], [2.32, 0.295], [3.3, 0.91],
  [EAVE, 1.05], [3.64, 1.32], [3.82, 1.57], [WING, 1.77], [4.14, 2.1], [4.25, 2.3], [CROWN, 2.44],
];
const SECTION: Pt[] = [
  [0.18, 1.2], [FOOT, 1.42], [STEP - 0.03, 1.46], [STEP, HW], [FOLD, HW], [EAVE, EAVE_HW], [WING, WING_HW], [CROWN, CROWN_HW],
];
const CORNER: Pt[] = [[0.18, 0.4], [STEP, 0.4], [1.7, 0.4], [2.4, 0.33], [3.3, 0.3], [EAVE, 0.28], [WING, 0.22], [CROWN, 0.12]];
const CORNER_DEPTH: Pt[] = [[0.18, 0.42], [STEP, 0.46], [1.7, 0.46], [2.4, 0.4], [3.3, 0.34], [EAVE, 0.32], [WING, 0.25], [CROWN, 0.1]];
const BOW = 0.07;

export const BODY_PALETTE: Record<string, MaterialSpec> = {
  red: { color: "#cf1119", roughness: 0.42 },
  ribLight: { color: "#e2323a", roughness: 0.45 },
  ribShade: { color: "#8c0d14", roughness: 0.6 },
  seam: { color: "#7d0c12", roughness: 0.7 },
  white: { color: "#f2f1ec", roughness: 0.5 },
  grey: { color: "#3c3e41", roughness: 0.7 },
  greySeam: { color: "#1f2022", roughness: 0.8 },
  sill: { color: "#383635", roughness: 0.8 },
  cap: { color: "#46494e", roughness: 0.65 },
  roof: { color: "#565b62", roughness: 0.65 },
  roofSeam: { color: "#2b2d30", roughness: 0.8 },
  louvre: { color: "#2f2a28", roughness: 0.75 },
  louvreBar: { color: "#74777a", roughness: 0.6 },
  band: { color: "#17181a", roughness: 0.4 },
  bandLine: { color: "#55585b", roughness: 0.6 },
  rim: { color: "#0d0e0f", roughness: 0.6 },
  hollow: { color: "#0c0c0d", roughness: 0.9 },
  chrome: { color: "#c9cccd", metallic: 0.3, roughness: 0.35 },
  mirror: { color: "#26282b", roughness: 0.6 },
  smallText: { color: "#c9cac6", roughness: 0.6 },
  makerPlate: { color: "#6f675a", roughness: 0.6 },
};

const fan = (q: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < q.length; i++) out.push(q[0]!, q[i]!, q[i + 1]!);
  return out;
};
const triples = (t: ReadonlyArray<readonly [number, number]>): Ring[] => {
  const out: Ring[] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]);
  return out;
};
/** The four thin sides of a rectangle, w thick, drawn inside it. */
const outline = (a: number, b: number, c: number, d: number, w: number): Ring[] => [rect(a, c, b, c + w), rect(a, d - w, b, d), rect(a, c + w, a + w, d - w), rect(b - w, c + w, b, d - w)];
export const INK = { width: 0.66, weight: 0.2, gap: 0.14 };

// --- the cab ------------------------------------------------------------------------

/** The windscreen's half width at y. */
const screenAt = (y: number): number => SCREEN.foot[0] + ((SCREEN.head[0] - SCREEN.foot[0]) * (y - SCREEN.foot[1])) / (SCREEN.head[1] - SCREEN.foot[1]);
/** The lower band's foot along the cab: level behind, down to the apron's tip ahead of the wheel. */
const APRON: ReadonlyArray<readonly [number, number]> = [[0.86, 0.18], [1.22, FOOT]];
/** The driver's window and the quarter light before it, [x0, x1] at the foot, the quarter light's slanted front. */
export const SIDE_LIGHT = { x: [7.27, 7.7], y: [2.515, 3.16] } as const;
export const QUARTER = { x: [7.73, 8.06], y: [2.515, 2.88], cut: 0.13 } as const;

/** The joint of the grey cap leans forward up the roof's edge. */
const capJoint = (y: number): number => JOIN + 0.02 + (y - EAVE) * 0.45;
const inBox = (x: number, y: number, a: number, b: number, c: number, d: number): boolean => x >= a && x <= b && y >= c && y <= d;
const quarter = (x: number, y: number, g: number): boolean => inBox(x, y, QUARTER.x[0] + g, QUARTER.x[1] - g, QUARTER.y[0] + g, QUARTER.y[1] - g) && x + y <= QUARTER.x[1] + QUARTER.y[1] - QUARTER.cut - 1.4 * g;

const LAYERS: NoseLayer[] = [
  { mat: "__hole__", name: "apron cut", where: { y: [0.18, FOOT] }, inside: (q) => q.d > 0.86 && q.y < lerpTable(APRON, q.d) },
  { mat: "sill", name: "lower band", where: { y: [0.18, STEP] }, inside: (q) => q.y <= STEP && q.y >= lerpTable(APRON, q.d) },
  { mat: "grey", name: "grey foot", where: { y: [STEP, RED] }, inside: (q) => q.y >= STEP && q.y <= RED },
  { mat: "band", name: "black band", where: { y: BAND }, inside: (q) => q.y >= BAND[0] && q.y <= BAND[1] && q.d <= TIP - BAND_REAR },
  { mat: "rim", name: "screen rim", where: { face: true, y: [SCREEN.foot[1], SCREEN.head[1]] }, inside: (q) => q.y >= SCREEN.foot[1] && q.y <= SCREEN.head[1] && Math.abs(q.lat) <= screenAt(q.y) },
  { mat: "glass", name: "pane", where: { face: true, y: [SCREEN.foot[1] + 0.05, SCREEN.head[1] - 0.05] }, inside: (q) => q.y >= SCREEN.foot[1] + 0.05 && q.y <= SCREEN.head[1] - 0.05 && Math.abs(q.lat) <= screenAt(q.y) - 0.05 },
  { mat: "bandLine", name: "quarter light rim", where: { y: QUARTER.y }, inside: (q) => Math.abs(q.lat) > 1.25 && quarter(TIP - q.d, q.y, 0) },
  { mat: "glass", name: "quarter light", where: { y: QUARTER.y }, inside: (q) => Math.abs(q.lat) > 1.25 && quarter(TIP - q.d, q.y, 0.022) },
  { mat: "cap", name: "cap", where: { y: [EAVE, CROWN] }, inside: (q) => q.y >= EAVE },
  { mat: "roof", name: "roof edge", where: { side: true, y: [EAVE, WING] }, inside: (q) => q.y >= EAVE && q.y <= WING && q.d >= TIP - capJoint(q.y) },
];

function cab(m: MeshBuilder, number: string, shared: NoseScan): void {
  const n = new CabNose(m, {
    e: 1, xTip: TIP, dJoin: TIP - JOIN, dSide: TIP - 7.72, profile: PROFILE, half: SECTION, corner: CORNER, cornerDepth: CORNER_DEPTH, bulge: BOW,
    rows: [0.18, FOOT, STEP - 0.03, STEP, RED, 1.45, 1.68, 1.95, 2.15, 2.32, 2.7, FOLD, EAVE, 3.64, 3.82, WING, 4.14, 4.25, CROWN],
    base: "red", layers: LAYERS, cols: [2, 4, 1, 1], tolerance: 0.03, capTop: "cap", noBottomCap: true, shared,
  });
  m.scope("skin", () => n.draw());
  m.scope("floor", () => {
    // the closed underside: level behind, sloping down to the apron's foot
    const w0 = 1.42, a = TIP - 1.22, b = TIP - 0.86;
    m.facets("hollow", [[JOIN, FOOT, -w0], [a, FOOT, -w0], [a, FOOT, w0], [JOIN, FOOT, -w0], [a, FOOT, w0], [JOIN, FOOT, w0]], [0, -1, 0]);
    m.facets("hollow", [[a, FOOT, -w0], [b, 0.18, -1.2], [b, 0.18, 1.2], [a, FOOT, -w0], [b, 0.18, 1.2], [a, FOOT, w0]], [-0.4, -1, 0]);
    const ring: Pt[] = [];
    for (let u = -2; u <= 2.001; u += 0.125) { const p = n.at(u, 0.18).p; ring.push([p[0], p[2]]); }
    ring.push([b, -1.2], [b, 1.2]);
    m.facets("hollow", fan(ring).map(([x, z]): Vec3 => [x, 0.18, z]), [0, -1, 0]);
  });
  m.scope("face fittings", () => faceFittings(m, n, number));
  for (const s of [1, -1]) m.scope(s > 0 ? "right entrance" : "left entrance", () => entrance(m, s));
}

function faceFittings(m: MeshBuilder, n: CabNose, number: string): void {
  const off = (lat: number, y: number, o: number): Vec3 => { const f = n.frameAt(lat, y); return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o, f.p[2] + f.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, o: number, o2 = o, k = 4): void => m.rod(mat, off(a[0], a[1], o), off(b[0], b[1], o2), r, k);
  for (const k of [-1, 1])
    m.scope(k < 0 ? "lamps left" : "lamps right", () => {
      // the housing's inner end leans; the red lamp stands outside the pair of white ones
      const q = (a: number, b: number, c: number, d: number, lean = 0): Pt[] => ([[a, c], [b, c], [b, d], [a - lean, d]] as Pt[]).map(([u, v]): Pt => [k * u, v]);
      const lay = (mat: string, p: readonly Pt[], o: number): void => {
        // cut at the corner's start, so that the housing follows the skin
        const [x0, x1] = [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0]))];
        if (x1 - x0 < 0.2) n.decal(mat, fan(p), o);
        else for (let i = 0; i < 2; i++) n.decal(mat, fan([[x0 + ((x1 - x0) * i) / 2, p[0]![1]], [x0 + ((x1 - x0) * (i + 1)) / 2, p[0]![1]], [x0 + ((x1 - x0) * (i + 1)) / 2, p[2]![1]], [x0 + ((x1 - x0) * i) / 2, p[2]![1]]]), o);
      };
      lay("rim", q(0.655, 0.99, 1.35, 1.51, 0.02), 0.01);
      lay("rim", q(0.99, 1.215, 1.35, 1.51), 0.01);
      lay("lampHead", q(0.69, 0.835, 1.375, 1.485), 0.016);
      lay("lampHead", q(0.86, 1.005, 1.375, 1.485), 0.016);
      lay("lampRed", q(1.06, 1.125, 1.375, 1.485), 0.02);
      lay("lampRed", q(1.125, 1.19, 1.375, 1.485), 0.02);
    });
  m.scope("top light", () => {
    const trap = (g: number): Pt[] => [[-0.235 + g, 3.64 + g], [0.235 - g, 3.64 + g], [0.195 - g, 3.82 - g], [-0.195 + g, 3.82 - g]];
    n.decal("rim", fan(trap(0)), 0.008);
    n.decal("lampHead", fan([[-0.2, 3.665], [0.02, 3.665], [0.02, 3.795], [-0.175, 3.795]]), 0.014);
    n.decal("lampRed", fan([[0.04, 3.665], [0.2, 3.665], [0.175, 3.795], [0.04, 3.795]]), 0.014);
  });
  m.scope("cap grille", () => {
    n.decal("hollow", fan([[-0.17, 3.97], [0.17, 3.97], [0.17, 4.03], [-0.17, 4.03]]), 0.008);
    for (const [a, b, w, k] of [[3.85, 3.92, 0.2, 7], [4.16, 4.2, 0.14, 5]] as Array<[number, number, number, number]>)
      for (let i = 0; i < k; i++) { const u = -w + (2 * w * (i + 0.5)) / k; n.decal("hollow", fan([[u - 0.018, a], [u + 0.018, a], [u + 0.018, b], [u - 0.018, b]]), 0.008); }
  });
  m.scope("number", () => {
    const h = 0.12, w = wordWidth(number, h, INK);
    n.decal("white", letters(number, -w / 2, 1.555, h, false, INK).map(([u, v]): Pt => [u, v]), 0.008);
  });
  m.scope("wipers", () => {
    for (const k of [-1, 1]) {
      n.plate("rim", k * 0.62, 2.24, rect(-0.04, -0.03, 0.04, 0.03) as Pt[], 0.05, 0.06);
      bar("rim", [k * 0.62, 2.24], [k * 1.04, 2.76], 0.016, 0.06, 0.035);
      bar("rim", [k * 1.075, 2.44], [k * 1.02, 3.04], 0.014, 0.03, 0.03);
    }
  });
  m.scope("small fittings", () => {
    // the step's recess on the viewer's left, the lamp bracket and the two washers under the screen
    for (const q of outline(-1.02, -0.62, 2.12, 2.16, 0.012)) n.decal("seam", fan(q as Pt[]), 0.005);
    n.plate("red", -0.4, 2.2, rect(-0.045, -0.07, 0.045, 0.06) as Pt[], 0.05, 0.06);
    n.plate("rim", -0.4, 2.12, rect(-0.045, -0.02, 0.045, 0.02) as Pt[], 0.055, 0.06);
    for (const u of [-0.28, 0.3]) n.plate("ribShade", u, 2.24, rect(-0.03, -0.025, 0.03, 0.025) as Pt[], 0.035, 0.05);
    for (let i = 0; i < 8; i++) n.decal("seam", fan(rect(-0.64 + i * 0.16, 1.42, -0.48 + i * 0.16, 1.43) as Pt[]), 0.006);
  });
}

/** The flat side of the cab at side s: the door, its rails, the steps' openings, seams, the mirror. */
function entrance(m: MeshBuilder, s: number): void {
  const at: Place = (x, y, d) => [x, y, s * (HW + d)], n: Vec3 = [0, 0, s];
  const lay = (mat: string, polys: readonly Ring[], d: number): void => surfaceDecal(m, mat, at, n, polys, d);
  const [d0, d1] = [6.62, 7.18];
  m.scope("door", () => {
    // seams light on the black band, dark on the red
    lay("bandLine", [rect(d0, BAND[0], d0 + 0.012, 3.12), rect(d1 - 0.012, BAND[0], d1, 3.12), rect(d0 + 0.012, 3.108, d1 - 0.012, 3.12), ...outline(d0 + 0.17, d1 - 0.1, 2.64, 3.05, 0.012)], 0.004);
    lay("seam", [rect(d0, 1.46, d0 + 0.012, BAND[0]), rect(d1 - 0.012, 1.46, d1, BAND[0]), rect(d0 + 0.012, 1.46, d1 - 0.012, 1.472)], 0.004);
    lay("ribShade", [roundRect(d1 - 0.2, d1 - 0.03, 1.55, 1.75, 0.05, 2)], 0.005);
    m.rod("chrome", at(d1 - 0.19, 1.7, 0.025), at(d1 - 0.05, 1.68, 0.025), 0.014, 4);
  });
  m.scope("side light", () => {
    const [x, y] = [SIDE_LIGHT.x, SIDE_LIGHT.y];
    lay("bandLine", outline(x[0], x[1], y[0], y[1], 0.022), 0.004);
    lay("glass", [rect(x[0] + 0.022, y[0] + 0.022, x[1] - 0.022, y[1] - 0.022)], 0.004);
  });
  m.scope("handrails", () => {
    for (const x of [6.54, 7.305]) {
      lay("ribShade", [rect(x - 0.045, 1.46, x + 0.045, 2.48)], 0.004);
      m.rod("chrome", at(x, 1.48, 0.018), at(x, 2.45, 0.018), 0.02, 5);
    }
  });
  m.scope("step openings", () => {
    for (const y of [1.215, 0.89]) lay("hollow", [roundRect(6.7, 7.16, y - 0.075, y + 0.075, 0.06, 2)], 0.005);
    surfaceDecal(m, "hollow", (x, y, d) => [x, y, s * (lerpTable(SECTION, y) + d)], [0, -0.1, s], [roundRect(6.74, 7.2, 0.5, 0.65, 0.05, 2)], 0.008);
  });
  m.scope("seams", () => {
    lay("seam", [rect(6.45, RED, 6.46, BAND[0]), rect(6.46, 1.412, 8.3, 1.422), rect(8.3, RED, 8.31, 1.422)], 0.003);
    lay("greySeam", [rect(8.3, STEP + 0.002, 8.31, RED), rect(6.72, STEP + 0.002, 6.73, 1.13), rect(JOIN, STEP + 0.002, 8.3, STEP + 0.01)], 0.003);
    // the round hatch with its emergency symbol
    const ring = (r: number): Ring => ngon(12, r, 0, 7.51, 1.19);
    lay("greySeam", [ring(0.15)], 0.003);
    lay("grey", [ring(0.138)], 0.005);
    lay("greySeam", [rect(7.46, 1.14, 7.56, 1.24)], 0.007);
  });
  m.scope("mirror", () => {
    m.rod("mirror", at(7.71, 2.8, -0.01), at(7.74, 2.8, 0.03), 0.02, 4);
    const q: Ring = [[7.64, 2.52], [7.9, 2.52], [7.9, 2.82], [7.82, 2.93], [7.64, 2.93]];
    m.sweep("mirror", "z", q, s > 0 ? HW + 0.02 : -HW - 0.07, q, s > 0 ? HW + 0.07 : -HW - 0.02);
  });
}

// --- the machine room's +Z side -----------------------------------------------------------

/**
 * The emblem's white pieces, one on each rib and drawn on it: [rib, x0, x1] at the piece's middle and its ends' lean
 * (dx a metre up). Three full bars in the middle, the one between them the longest, and above and below them five ribs
 * with an upright piece on the centre line and one each side drawing in to the top and the foot.
 */
export const EMBLEM = { x: 3.34, half: 1.695, inner: 0.21, dash: 0.54, slope: 0.95 } as const;
export function re460Emblem(): Array<{ rib: number; x: Pt; lean: number }> {
  const out: Array<{ rib: number; x: Pt; lean: number }> = [];
  const mid = (RIBS.n - 1) / 2, pitch = ribY(1) - ribY(0);
  for (let i = 0; i < RIBS.n; i++) {
    const k = Math.abs(i - mid), up = Math.sign(i - mid), half = EMBLEM.half - k * pitch * EMBLEM.slope;
    if (k <= 1) out.push({ rib: i, x: [EMBLEM.x - half, EMBLEM.x + half], lean: up * EMBLEM.slope });
    else
      out.push(
        { rib: i, x: [EMBLEM.x - half, EMBLEM.x - half + EMBLEM.dash], lean: up * EMBLEM.slope }, { rib: i, x: [EMBLEM.x - EMBLEM.inner, EMBLEM.x + EMBLEM.inner], lean: 0 },
        { rib: i, x: [EMBLEM.x + half - EMBLEM.dash, EMBLEM.x + half], lean: up * EMBLEM.slope },
      );
  }
  return out;
}

const RIB = { up: 0.034, down: 0.03, out: 0.022 } as const;

function wall(m: MeshBuilder, number: string): void {
  const at: Place = (x, y, d) => [x, y, HW + d], n: Vec3 = [0, 0, 1];
  const lay = (mat: string, polys: readonly Ring[], d: number): void => surfaceDecal(m, mat, at, n, polys, d);
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, nn: Vec3): void => m.facets(mat, [a, b, c, a, c, d], nn);
  const run = (mat: string, y0: number, z0: number, y1: number, z1: number): void =>
    quad(mat, [-JOIN, y0, z0], [JOIN, y0, z0], [JOIN, y1, z1], [-JOIN, y1, z1], [0, z0 - z1, y1 - y0]);
  m.scope("shell", () => {
    run("sill", FOOT, 1.42, STEP - 0.03, 1.46);
    run("greySeam", STEP - 0.03, 1.46, STEP, HW);
    run("grey", STEP, HW, RED, HW);
    run("red", RED, HW, FOLD, HW);
    run("red", FOLD, HW, EAVE, EAVE_HW);
    run("roof", EAVE, EAVE_HW, WING, WING_HW);
    m.cap("hollow", [[-JOIN, 0], [-JOIN, 1.42], [JOIN, 1.42], [JOIN, 0]], FOOT, false);
  });
  m.scope("ribs", () => {
    // each a low ridge, its upper slope in the light and its underside in the shade
    for (let i = 0; i < RIBS.n; i++) {
      const y = ribY(i), [a, b] = RIBS.x;
      quad("ribLight", at(a, y, RIB.out), at(b, y, RIB.out), at(b, y + RIB.up, 0), at(a, y + RIB.up, 0), [0, RIB.out, RIB.up]);
      quad("ribShade", at(a, y - RIB.down, 0), at(b, y - RIB.down, 0), at(b, y, RIB.out), at(a, y, RIB.out), [0, -RIB.out, RIB.down]);
      for (const [x, k] of [[a, -1], [b, 1]] as Pt[]) m.facets("ribShade", [at(x, y - RIB.down, 0), at(x, y, RIB.out), at(x, y + RIB.up, 0)], [k, 0, 0]);
    }
  });
  m.scope("emblem", () => {
    for (const p of re460Emblem()) {
      const y = ribY(p.rib), t = 0.032;
      const e = (x: number, dy: number, dir: number): number => x + dir * p.lean * dy;
      lay("white", [[[e(p.x[0], -t, 1), y - t], [e(p.x[1], -t, -1), y - t], [e(p.x[1], t, -1), y + t], [e(p.x[0], t, 1), y + t]]], RIB.out + 0.006);
    }
  });
  m.scope("wordmark", () => {
    // SBB CFF FFS across the three lowest ribs, sliced where their undersides shade it
    const h = 0.33, y = ribY(0) - 0.035, x0 = RIBS.x[0] - 0.06, style = { width: 0.66, weight: 0.19, gap: 0.12 };
    lay("white", triples(letters("SBB CFF FFS", x0, y, h, false, style)), RIB.out + 0.006);
    const w = wordWidth("SBB CFF FFS", h, style);
    for (let i = 0; i < 3; i++) lay("ribShade", [rect(x0 - 0.02, ribY(i) - 0.03, x0 + w + 0.02, ribY(i) - 0.012)], RIB.out + 0.01);
  });
  m.scope("seams", () => {
    lay("greySeam", [rect(-JOIN, STEP + 0.002, JOIN, STEP + 0.01)], 0.003);
    lay("seam", [rect(-JOIN, FOLD - 0.014, JOIN, FOLD - 0.002)], 0.003);
  });
  m.scope("small lettering", () => {
    const st = { width: 0.5, weight: 0.16, gap: 0.12 }, re = RIBS.x[0] - 0.04;
    lay("white", [...triples(letters("R", re, 0.98, 0.1, false, st)), rect(re + 0.07, 0.98, re + 0.084, 1.05), rect(re + 0.084, 1.036, re + 0.112, 1.05), rect(re + 0.112, 1.01, re + 0.126, 1.05), rect(re + 0.084, 1.01, re + 0.112, 1.022), rect(re + 0.084, 0.98, re + 0.126, 0.994), ...triples(letters(number, RIBS.x[0] - 0.04, 0.81, 0.1, false, st))], 0.004);
    lay("smallText", [0, 0.1, 0.2, 0.32, 0.48, 0.6].map((u, i): Ring => rect(-4.2 + u, 0.87 + (i % 2) * 0.02, -4.2 + u + 0.07, 0.95 - (i % 3) * 0.02)), 0.004);
    lay("makerPlate", [rect(4.33, 0.84, 4.68, 0.97), rect(4.71, 0.84, 5.06, 0.97)], 0.005);
    lay("greySeam", [rect(4.4, 0.89, 4.61, 0.92), rect(4.78, 0.89, 4.99, 0.92)], 0.008);
    // the emergency button by the door
    lay("seam", [rect(6.24, 1.58, 6.29, 1.67)], 0.004);
  });
  m.scope("roof edge", () => {
    const k = (EAVE_HW - WING_HW) / (WING - EAVE), w = (y: number): number => EAVE_HW - (y - EAVE) * k;
    const on: Place = (x, y, d) => [x, y + d * k, w(y) + d], up: Vec3 = [0, k, 1];
    const [a, b] = LOUVRES.x, y0 = EAVE + 0.02, y1 = WING - 0.025, p = (b - a) / LOUVRES.n;
    surfaceDecal(m, "louvre", on, up, [[[a, y0], [b, y0], [b, y1], [a, y1]]], 0.005);
    const bars: Ring[] = [];
    for (let i = 1; i < LOUVRES.n; i++) bars.push(rect(a + p * i - 0.017, y0, a + p * i + 0.017, y1));
    surfaceDecal(m, "louvreBar", on, up, bars, 0.012);
    surfaceDecal(m, "roofSeam", on, up, [rect(-JOIN, WING - 0.014, JOIN, WING - 0.002)], 0.006);
    // the catches along the foot and the head of the row
    const lugs: Ring[] = [];
    for (let i = 0; i < 12; i++) { const x = -5.5 + i; lugs.push(rect(x - 0.012, EAVE - 0.07, x + 0.012, EAVE - 0.01)); }
    surfaceDecal(m, "roofSeam", (x, y, d) => [x, y, HW - ((y - FOLD) * (HW - EAVE_HW)) / (EAVE - FOLD) + d], [0, 0.5, 1], lugs, 0.012);
  });
}

/** The +X cab and the +Z side; turned half round it is the other half. */
export function re460Half(m: MeshBuilder, number: string, shared: NoseScan): void {
  m.scope("cab", () => cab(m, number, shared));
  m.scope("side", () => wall(m, number));
}
