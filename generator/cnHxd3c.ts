// China Railway's HXD3C, CNR Dalian's Co'Co' electric of 2010 for passenger and
// freight trains, the first Chinese six-axle AC locomotive with a DC 600 V train
// power supply (25 kV 50 Hz, 7,200 kW, 120 km/h, 138 t), in the class's blue
// "Hexie" livery as HXD3C 0736 of Beijing (assets/cr-hxd3c/SOURCES.md).
//
// Measured through cameras fitted together to four photographs (0736, 0512, 0880, 0679; 2 - 3.5 px,
// about 6 cm; the fixed points are the published 20.846 m over the couplers, the 2.25 + 2.0 m
// wheelbase and the 1.25 m wheels). Lengths are |x| from the middle, both ends alike.
//
// The HXD3 family's cab: a wide flat face, 2.46 m of the 3 m, upright to the lamp panel's top and
// raked back above it in one plane with the two windscreens, then a round cap up to the roof. The
// corners are one flat blue facet each, cut from the side wall 0.4 m behind the face and running
// up its rake into the slope of the roof's edge. Under the panel the body overhangs a dark beam
// plate and the plough. The lower half is in cnHxd3cGear.ts.
//
// The body is 3.0 m wide (real 3.1 m, the handrails kept inside the UIC gauge).
// See docs/models/china-locos.md "The HXD3C's body".

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { DEPOT, glyphTris, painted } from "./cnHxd1.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, lerpTable, rect, roundRect, singleArm, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { HXD3C_AXLES, HXD3C_BEAM, HXD3C_COUPLER_Y, HXD3C_GEAR_PALETTE, HXD3C_HALF, HXD3C_PIVOT, HXD3C_SKIRT_Y, HXD3C_WHEEL_R, hxd3cFront, hxd3cUnderframe } from "./cnHxd3cGear.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];
type Pt = readonly [number, number];

/** The running number (the Commons photograph of 0736 at Beijing West). */
export const HXD3C_NUMBER = "HXD3C0736";
export { HXD3C_HALF };

const W = 1.5;
/** The skirt's top (the panel's foot), the panel's top, the side wall's top, the roof. */
const SKIRT = 1.563;
export const HXD3C_PANEL: Span = [SKIRT, 2.33];
const BELT = HXD3C_PANEL[1];
const EAVE = 3.585;
const ROOF = 4.08;
/** The roof's half width, where its sloped edge ends. */
const RW = 1.15;

/** The lamp panel's face in the middle; its edges stand PANEL_BOW further back. */
const PANEL_X = 9.955, PANEL_BOW = 0.035;
/** The face above the panel [y, |x|]: the raked plane of the windscreens, then the round cap. */
export const HXD3C_FACE: Table = [[BELT, 9.92], [2.657, 9.812], [3.43, 9.476], [3.6, 9.395], [3.76, 9.29], [3.88, 9.17], [3.97, 9.02], [4.035, 8.84], [ROOF, 8.56]];
/** The face's half width between the blue corners. */
export const HXD3C_FACE_W: Table = [[SKIRT, 1.228], [BELT, 1.228], [2.657, 1.222], [3.43, 1.2], [3.88, 1.18], [ROOF, RW]];
/** Where the blue corner facet meets the side wall [y, |x|]: upright to the panel's top, then raked with the face. */
export const HXD3C_CORNER: Table = [[SKIRT, 9.544], [BELT, 9.544], [EAVE, 9.04]];
const faceX = (y: number): number => lerpTable(HXD3C_FACE, y);
const faceW = (y: number): number => lerpTable(HXD3C_FACE_W, y);
const FACE_Y: readonly number[] = HXD3C_FACE.map(([y]) => y);

/** The cab module's joint and the middle module's on the roof. */
const JOINTS: readonly number[] = [7.3, 2.88];
/** The cab's floor ledge and the narrowing skirt under it begin here. */
const LEDGE = 8.24;
/** The windscreens: |z| of each pane's inner edge and of its outer edge at the sill and the head. */
const SCREEN = { y: [2.66, 3.4] as Span, z0: 0.045, z1: [1.1, 1.1] as Span };
/** The lamp units at the panel's edges: |z| and y of the black frame. */
export const HXD3C_LAMPS: { z: Span; y: Span } = { z: [0.9, 1.115], y: [1.61, 2.045] };
/** The white trapezoid on each side: its foot and head read along the side, a little toward the reader's left. */
const TRAPEZOID: Ring = [[-4.29, SKIRT], [4.08, SKIRT], [3.35, EAVE - 0.03], [-3.57, EAVE - 0.03]];
/** The louvre panels on the roof's slope, three, four and three between the joints. */
export const HXD3C_LOUVRES: readonly Span[] = [[-7.1, -5.88], [-5.74, -4.51], [-4.37, -3.06], [-2.72, -1.47], [-1.33, -0.12], [0.02, 1.21], [1.35, 2.62], [3.06, 4.37], [4.51, 5.74], [5.88, 7.1]];
const PANTO_X = 4.6;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ...HXD3C_GEAR_PALETTE,
  cnBlue: c("#1f3f90", 0.5),
  blueLine: c("#142a62", 0.6),
  slope: c("#4a62a0", 0.5),
  white: c("#cdd1d6", 0.5),
  skirt: c("#565a5f", 0.65),
  face: c("#5d646a", 0.6),
  faceLine: c("#30353a", 0.7),
  panel: c("#c6cacd", 0.4),
  panelLine: c("#83888c", 0.6),
  mesh: c("#aeb3b6", 0.5),
  meshHole: c("#62676b", 0.8),
  emblem: c("#4a4e50", 0.5),
  roof: { color: "#8b9093", roughness: 0.8 },
  cabRoof: c("#70777c", 0.65),
  roofBlue: c("#46598a", 0.65),
  patch: c("#a4523e", 0.75),
  hatch: c("#dcdeda", 0.6),
  eye: c("#2b2d30", 0.7),
  letter: c("#c8202a", 0.5),
  mark: c("#d9dcdd", 0.5),
  frameSteel: c("#d5d9db", 0.4),
  rail: c("#c3c8ca", 0.35),
  louvreField: c("#2f3d5c", 0.7),
  louvreSlat: c("#43557f", 0.6),
  lampField: c("#8f9698", 0.4),
  panRed: c("#c8402c", 0.55),
  horn: c("#4d4a43", 0.5),
};

// --- the shell -----------------------------------------------------------------------------------

/** A planar convex polygon facing `n`. */
function poly(m: MeshBuilder, mat: string, p: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

/** The cab's end above the ledge, at the +x end: the lamp panel, the raked face, the cap and the blue corners. */
function cabShell(m: MeshBuilder): void {
  const cols: readonly number[] = [0, 0.5, 1];
  /** The panel's plan: |z| share to the distance behind its middle. */
  const bow = (u: number): number => PANEL_BOW * u * u;
  for (const s of [-1, 1]) {
    m.scope("lamp panel", () => {
      for (let j = 1; j < cols.length; j++) {
        const [a, b] = [cols[j - 1]!, cols[j]!];
        const p = (u: number, y: number): Vec3 => [PANEL_X - bow(u), y, s * u * faceW(y)];
        poly(m, "panel", [p(a, SKIRT), p(b, SKIRT), p(b, BELT), p(a, BELT)], [1, 0, 0]);
        // its top edge, a step ahead of the raked face
        poly(m, "panel", [p(a, BELT), p(b, BELT), [faceX(BELT), BELT, s * b * faceW(BELT)], [faceX(BELT), BELT, s * a * faceW(BELT)]], [0, 1, 0]);
      }
    });
    m.scope("face", () => {
      for (let i = 1; i < FACE_Y.length; i++) {
        const [ya, yb] = [FACE_Y[i - 1]!, FACE_Y[i]!];
        poly(m, "face", [[faceX(ya), ya, 0], [faceX(ya), ya, s * faceW(ya)], [faceX(yb), yb, s * faceW(yb)], [faceX(yb), yb, 0]], [1, 0.3, 0]);
      }
    });
    m.scope("corner", () => {
      const n: Vec3 = [0.6, 0.2, s * 0.8];
      const rear = (y: number): Vec3 => [lerpTable(HXD3C_CORNER, y), y, s * W];
      const front = (y: number): Vec3 => [faceX(y), y, s * faceW(y)];
      poly(m, "cnBlue", [rear(SKIRT), [PANEL_X - PANEL_BOW, SKIRT, s * faceW(SKIRT)], [PANEL_X - PANEL_BOW, BELT, s * faceW(BELT)], rear(BELT)], n);
      for (const [a, b] of [[BELT, 2.657], [2.657, 3.43]] as const) poly(m, "cnBlue", [rear(a), front(a), front(b), rear(b)], n);
      poly(m, "cnBlue", [rear(3.43), front(3.43), rear(EAVE)], n);
      // the corner's round top: a fan from the eave to the cap's edge
      const up = FACE_Y.filter((y) => y >= 3.43);
      for (let i = 1; i < up.length; i++) poly(m, "cnBlue", [rear(EAVE), front(up[i - 1]!), front(up[i]!)], [0.4, 0.7, s * 0.6]);
    });
  }
}

/** The walls, the roof's sloped edges and its flat top, and the skirt with its foot stepped down under the cabs. */
function shell(m: MeshBuilder): void {
  const xe = lerpTable(HXD3C_CORNER, EAVE), xr = lerpTable(HXD3C_FACE, ROOF);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const xw = lerpTable(HXD3C_CORNER, BELT);
      poly(m, "cnBlue", [[-xw, SKIRT, s * W], [xw, SKIRT, s * W], [xw, BELT, s * W], [-xw, BELT, s * W]], [0, 0, s]);
      poly(m, "cnBlue", [[-xw, BELT, s * W], [xw, BELT, s * W], [xe, EAVE, s * W], [-xe, EAVE, s * W]], [0, 0, s]);
      poly(m, "slope", [[-xe, EAVE, s * W], [xe, EAVE, s * W], [xr, ROOF, s * RW], [-xr, ROOF, s * RW]], [0, 1, s]);
      const [y0, y1] = HXD3C_SKIRT_Y;
      poly(m, "skirt", [[-LEDGE, y0, s * W], [LEDGE, y0, s * W], [LEDGE, SKIRT, s * W], [-LEDGE, SKIRT, s * W]], [0, 0, s]);
      // under the cab the skirt narrows to the beam plate
      for (const e of [-1, 1]) {
        const z = (x: number): number => s * (W - (0.09 * (x - LEDGE)) / (HXD3C_BEAM - LEDGE));
        const p = (x: number, y: number): Vec3 => [e * x, y, z(x)];
        const xf = HXD3C_BEAM - 0.07, top = SKIRT - 0.03;
        poly(m, "skirt", [p(LEDGE, y0), p(8.6, y1), p(xf, y1), p(xf, top), p(LEDGE, top)], [0, 0, s]);
        poly(m, "skirt", [p(xf, y1), [e * HXD3C_BEAM, y1, s * 1.33], [e * HXD3C_BEAM, top, s * 1.33], p(xf, top)], [e, 0, s]);
        poly(m, "beam", [[e * HXD3C_BEAM, y1, 0], [e * HXD3C_BEAM, y1, s * 1.33], [e * HXD3C_BEAM, top, s * 1.33], [e * HXD3C_BEAM, top, 0]], [e, 0, 0]);
        // the floor: the step down and the cab's underside
        poly(m, "gearDark", [[e * LEDGE, y0, 0], [e * LEDGE, y0, z(LEDGE)], [e * 8.6, y1, z(8.6)], [e * 8.6, y1, 0]], [-e, -1, 0]);
        poly(m, "gearDark", [[e * 8.6, y1, 0], p(8.6, y1), p(xf, y1), [e * HXD3C_BEAM, y1, s * 1.33], [e * HXD3C_BEAM, y1, 0]], [0, -1, 0]);
      }
      poly(m, "gearDark", [[-LEDGE, y0, 0], [LEDGE, y0, 0], [LEDGE, y0, s * W], [-LEDGE, y0, s * W]], [0, -1, 0]);
    });
  m.scope("roof", () => {
    // the grey walkway between the blue edges, the cab modules' plain grey roofs
    const flat = (mat: string, x0: number, x1: number, z0: number, z1: number): void => poly(m, mat, [[x0, ROOF, z0], [x1, ROOF, z0], [x1, ROOF, z1], [x0, ROOF, z1]], [0, 1, 0]);
    const j = JOINTS[0]!;
    flat("roof", -j, j, -0.88, 0.88);
    for (const s of [-1, 1]) flat("roofBlue", -j, j, ...side(s, 0.88, RW));
    for (const e of [-1, 1]) flat("cabRoof", ...side(e, j, xr), -RW, RW);
  });
  m.scope("ledges", () => {
    // the lip the blue cab stands on, out past the skirt all round
    const o = 0.022;
    for (const e of [-1, 1]) {
      const half: Array<[number, number]> = [[LEDGE, W], [LEDGE + 0.05, W + o], [9.544 + o, W + o], [PANEL_X - PANEL_BOW + 0.04, 1.228 + o], [PANEL_X + 0.03, 0.6]];
      const r: Ring = [...half.map(([x, z]): [number, number] => [e * x, z]), ...[...half].reverse().map(([x, z]): [number, number] => [e * x, -z])];
      const ring = e > 0 ? r : [...r].reverse();
      m.prism("blueLine", ring, SKIRT - 0.034, SKIRT + 0.003);
      m.cap("gearDark", ring, SKIRT - 0.034, false);
    }
  });
}

// --- places on the skin ----------------------------------------------------------------------------

const FRONT: Vec3 = [1, 0, 0];
/** On the side wall s, x along the engine. */
const onWall = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];
/** On the roof's slope of side s: v runs from the eave (0) to the roof's edge (1). */
const SLOPE_L = Math.hypot(ROOF - EAVE, W - RW);
const onSlope = (s: number): Place => (x, v, d) => [x, EAVE + (ROOF - EAVE) * v + (d * (W - RW)) / SLOPE_L, s * (W - (W - RW) * v + (d * (ROOF - EAVE)) / SLOPE_L)];
/** On the lamp panel. */
const onPanel: Place = (z, y, d) => {
  const u = Math.abs(z) / faceW(y);
  return [PANEL_X - PANEL_BOW * (u < 0.5 ? u * 0.5 : 0.25 + (u - 0.5) * 1.5) + d, y, z];
};
const PANEL_COLS: readonly number[] = [-0.614, 0, 0.614];
/** On the raked face; d stands square to the windscreens. */
const onFace: Place = (z, y, d) => [faceX(y) + d * 0.92, y + d * 0.4, z];

/** Bars t wide round the rectangle. */
const frameOf = (u0: number, u1: number, v0: number, v1: number, t: number): Ring[] =>
  [rect(u0, v0, u1, v0 + t), rect(u0, v1 - t, u1, v1), rect(u0, v0 + t, u0 + t, v1 - t), rect(u1 - t, v0 + t, u1, v1 - t)];

// --- lettering -----------------------------------------------------------------------------------------

/** "HXD3C0736" as painted: HX small, the D a subscript, then tall narrow figures; h high, 5.7 h long, from (u0, v0), read toward -u when `flip`. */
function number(u0: number, v0: number, h: number, flip: boolean, suffix = 0): Pt[] {
  const g = flip ? -1 : 1, w = h * 0.46, t = h * 0.1;
  const out: Pt[] = [
    ...strokeText("HX", u0, v0, h * 0.72, h * 0.44, h * 0.09, flip, t * 0.9),
    ...strokeText("D", u0 + g * h * 1.12, v0, h * 0.35, h * 0.28, 0, flip, t * 0.75),
    ...strokeText(HXD3C_NUMBER.slice(3), u0 + g * h * 1.52, v0, h, w, h * 0.7 - w, flip, t),
  ];
  // the end's number, I or II, small behind it
  for (let i = 0; i < suffix; i++) out.push(...strokeText("I", u0 + g * h * (5.85 + 0.3 * i), v0, h * 0.62, h * 0.32, 0, flip, t * 0.9));
  return out;
}

/** "Jing" of "Jingju Jing duan", Beijing bureau's Beijing depot; "ju" and "duan" are the HXD1's (cnHxd1.ts). */
const JING: ReadonlyArray<readonly Pt[]> = [
  [[0.5, 1], [0.5, 0.88]], [[0.05, 0.86], [0.95, 0.86]], [[0.25, 0.7], [0.75, 0.7], [0.75, 0.46], [0.25, 0.46], [0.25, 0.7]],
  [[0.5, 0.46], [0.5, 0.02], [0.36, 0.08]], [[0.26, 0.32], [0.08, 0.1]], [[0.72, 0.32], [0.92, 0.1]],
];

function lettering(m: MeshBuilder, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], flip = s < 0, g = flip ? -1 : 1;
  const put = (pts: readonly Pt[], d: number): void => m.facets("letter", pts.map(([u, v]) => at(u, v, d)), n);
  m.scope("hexie", () => put([...painted(0, g * -2.82, 2.07, 1.18, 0.87, flip), ...painted(1, g * -1.42, 2.07, 1.29, 0.87, flip)], 0.008));
  m.scope("number", () => put(number(g * -0.12, 2.075, 0.48, flip), 0.008));
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      // read left to right: at the reader's right end the text starts by the door, at the left end by the face
      const [a, b] = e * g > 0 ? [8.2, 8.37] : [9.32, 9.04];
      put(number(e * a, 2.2, 0.16, flip, e > 0 ? 2 : 1), 0.004);
      put([JING, DEPOT[1]!, JING, DEPOT[3]!].flatMap((q, i) => glyphTris(q, e * b + g * i * 0.17, 1.855, 0.14, 0.15, 0.016, flip)), 0.004);
    });
}

// --- the sides -------------------------------------------------------------------------------------------

/** The side's fittings at the end e: the cab's window, door, handrails, marks and the vents under the ledge. */
function cabSide(m: MeshBuilder, s: number, e: number): void {
  const n: Vec3 = [0, 0, s];
  // u = |x|
  const at: Place = (u, y, d) => [e * u, y, s * (W + d)];
  const rod = (a: Pt, b: Pt, oa: number, ob: number, r: number): void => m.rod("rail", at(a[0], a[1], oa), at(b[0], b[1], ob), r, 4);
  m.scope("door", () => {
    // the seam round the flush leaf, its corners rounded
    const o = roundRect(7.495, 8.067, 1.77, 3.5, 0.09, 2), i = roundRect(7.509, 8.053, 1.784, 3.486, 0.078, 2);
    surfaceDecal(m, "blueLine", at, n, o.map((p, k): Ring => { const l = (k + 1) % o.length; return [p, o[l]!, i[l]!, i[k]!]; }), 0.004);
    for (const y of [1.93, 2.52]) {
      surfacePanel(m, "rail", at, n, rect(7.95, y - 0.1, 8.0, y + 0.09), -0.004, 0.012);
      surfacePanel(m, "rail", at, n, rect(7.76, y + 0.02, 7.96, y + 0.045), 0.018, 0.034);
    }
    // the foot hole in the skirt under it
    surfaceDecal(m, "black", at, n, [roundRect(7.57, 8.01, 1.215, 1.345, 0.06, 2)], 0.004);
    surfacePanel(m, "gearLight", at, n, rect(7.61, 1.205, 7.97, 1.225), 0, 0.012);
  });
  m.scope("handrails", () => {
    for (const x of [7.394, 8.136]) {
      rod([x, 1.43], [x, 2.9], 0.026, 0.026, 0.017);
      rod([x, 2.9], [x + 0.06, 2.95], 0.026, -0.01, 0.017);
      rod([x, 1.43], [x + 0.05, 1.39], 0.026, -0.01, 0.017);
    }
    rod([8.27, 2.455], [9.0, 2.455], 0.026, 0.026, 0.014);
    for (const x of [8.27, 9.0]) rod([x, 2.455], [x, 2.455], -0.01, 0.036, 0.024);
  });
  m.scope("cab window", () => {
    const [a, b, y0, y1] = [8.364, 8.872, 2.665, 3.262];
    surfacePanel(m, "frameSteel", at, n, roundRect(a, b, y0, y1, 0.085, 2), -0.01, 0.014);
    surfaceDecal(m, "glass", at, n, [roundRect(a + 0.045, b - 0.045, y0 + 0.045, y1 - 0.045, 0.05, 2)], 0.018);
    // the mirror's two brackets ahead of it
    for (const y of [2.63, 3.42]) surfacePanel(m, "eye", at, n, ngon(6, 0.045, 0, 8.93, y), -0.004, 0.03);
  });
  m.scope("eave line", () => {
    // the dark gutter over the cab, turning down the corner facet's edge
    surfaceDecal(m, "blueLine", at, n, [rect(JOINTS[0]! + 0.02, EAVE - 0.022, 8.95, EAVE - 0.004)], 0.005);
    const line: ReadonlyArray<[number, number]> = [[8.95, EAVE - 0.004], [9.0, EAVE - 0.022], [9.04, EAVE - 0.07], [9.07, EAVE - 0.13], [9.1, EAVE - 0.21]];
    const inner: ReadonlyArray<[number, number]> = [[8.95, EAVE - 0.022], [8.99, EAVE - 0.037], [9.022, EAVE - 0.077], [9.052, EAVE - 0.137], [9.086, EAVE - 0.21]];
    surfaceDecal(m, "blueLine", at, n, line.slice(1).map((p, i): Ring => [line[i]!, inner[i]!, inner[i + 1]!, p]), 0.003);
  });
  m.scope("vents", () => {
    const pl: Place = (u, y, d) => [e * u, y, s * (W - (0.09 * (u - LEDGE)) / (HXD3C_BEAM - LEDGE) + d)];
    surfaceDecal(m, "gearDark", pl, n, [rect(8.42, 1.4, 9.05, 1.52), rect(9.09, 1.4, 9.62, 1.52)], 0.004);
    const bars: Ring[] = [];
    for (let i = 0; i < 9; i++) for (const a of [8.46, 9.11]) if (a + i * 0.062 < 9.6) bars.push(rect(a + i * 0.062, 1.41, a + i * 0.062 + 0.022, 1.51));
    surfaceDecal(m, "gearLight", pl, n, bars, 0.008);
    // the jacking mark
    surfaceDecal(m, "mark", pl, n, [[[8.64, 1.02], [8.7, 1.02], [8.68, 1.12]], [[8.7, 1.03], [8.8, 1.0], [8.78, 1.03], [8.7, 1.07]]], 0.004);
  });
}

function sideItems(m: MeshBuilder, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], g = s < 0 ? -1 : 1;
  m.scope("trapezoid", () => surfaceDecal(m, "white", at, n, [TRAPEZOID.map(([u, v]): [number, number] => [g * u, v])], 0.003));
  m.scope("lettering", () => lettering(m, s));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab side" : "rear cab side", () => cabSide(m, s, e));
  m.scope("skirt marks", () => {
    // the works plate, "7200" beside it, the lifting marks along the foot
    const [u0, u1] = side(g, 6.1, 6.5);
    surfacePanel(m, "mark", at, n, rect(u0, 1.225, u1, 1.41), -0.004, 0.008);
    m.facets("mark", strokeText("7200", g * 6.65, 1.27, 0.095, 0.06, 0.022, s < 0).map(([u, v]) => at(u, v, 0.004)), n);
    surfaceDecal(m, "mark", at, n, [-7.0, -4.75, -2.5, 2.5, 4.72, 6.9].flatMap((x): Ring[] => [rect(x - 0.02, 1.12, x + 0.02, 1.22)]), 0.004);
    for (const x of [-4.45, 4.38]) surfaceDecal(m, "faceLine", at, n, [ngon(10, 0.085, 0, x, 1.27)], 0.004);
    for (const x of [-4.45, 4.38]) surfaceDecal(m, "skirt", at, n, [ngon(10, 0.072, 0, x, 1.27)], 0.007);
  });
  m.scope("louvres", () => {
    const pl = onSlope(s), nn: Vec3 = [0, W - RW, s * (ROOF - EAVE)];
    for (const [i, [a, b]] of HXD3C_LOUVRES.entries())
      m.scope(`louvre ${i + 1}`, () => {
        surfacePanel(m, "slope", pl, nn, rect(a, 0.05, b, 0.95), -0.01, 0.018);
        surfaceDecal(m, "louvreField", pl, nn, [rect(a + 0.05, 0.17, b - 0.05, 0.89)], 0.021);
        surfaceDecal(m, "blueLine", pl, nn, [rect(a + 0.01, 0.06, b - 0.01, 0.1)], 0.021);
        const slats: Ring[] = [], k = 10, w = (b - a - 0.1) / k;
        for (let j = 0; j < k; j++) slats.push(rect(a + 0.05 + (j + 0.32) * w, 0.17, a + 0.05 + (j + 0.68) * w, 0.89));
        surfaceDecal(m, "louvreSlat", pl, nn, slats, 0.024);
      });
    // the gutter under them and the modules' joints
    surfaceDecal(m, "blueLine", at, n, [rect(-JOINTS[0]! - 0.02, EAVE - 0.028, JOINTS[0]! + 0.02, EAVE - 0.002)], 0.006);
    surfaceDecal(m, "blueLine", pl, nn, JOINTS.flatMap((x) => [x, -x]).map((x) => rect(x - 0.022, 0, x + 0.022, 1)), 0.005);
  });
}

// --- the face ----------------------------------------------------------------------------------------------

/** The CR emblem: a grey ring open at its foot with a knob on top, the rail's section standing in it. */
function emblem(m: MeshBuilder, cy: number): void {
  const R = 0.196, r = 0.146, k = 16, q: Ring[] = [];
  for (let i = 0; i < k; i++) {
    const [a, b] = [i, i + 1].map((j) => (-50 + (280 * j) / k) * (Math.PI / 180)) as [number, number];
    q.push([[R * Math.cos(a), cy + R * Math.sin(a)], [R * Math.cos(b), cy + R * Math.sin(b)], [r * Math.cos(b), cy + r * Math.sin(b)], [r * Math.cos(a), cy + r * Math.sin(a)]]);
  }
  q.push(
    rect(-0.03, cy + R - 0.004, 0.03, cy + R + 0.018),
    // the head, the web and the foot of the rail
    [[-0.05, cy - 0.055], [0.05, cy - 0.055], [0.075, cy - 0.03], [0.075, cy + 0.03], [-0.075, cy + 0.03], [-0.075, cy - 0.03]],
    [[-0.018, cy - 0.2], [0.018, cy - 0.2], [0.018, cy - 0.055], [-0.018, cy - 0.055]],
    [[-0.13, cy - 0.255], [0.13, cy - 0.255], [0.13, cy - 0.235], [0.018, cy - 0.2], [-0.018, cy - 0.2], [-0.13, cy - 0.235]],
  );
  surfaceDecal(m, "emblem", onPanel, FRONT, q, 0.014);
}

function lampPanel(m: MeshBuilder): void {
  m.scope("mesh", () => {
    const [y0, y1, z1] = [1.745, 2.065, 0.6];
    surfacePanel(m, "mesh", onPanel, FRONT, rect(-z1, y0, z1, y1), -0.004, 0.006, PANEL_COLS);
    const holes: Ring[] = [], h = 0.0135, p = 0.053;
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 9; i++)
        for (const s of [-1, 1]) {
          const z = s * (0.125 + i * p), y = y0 + 0.022 + j * p;
          if (Math.hypot(z, y - 2.085) < 0.225 || (Math.abs(z) < 0.16 && y > 1.8)) continue;
          holes.push(rect(z - h, y - h, z + h, y + h));
        }
    surfaceDecal(m, "meshHole", onPanel, FRONT, holes, 0.009);
  });
  m.scope("emblem", () => emblem(m, 2.085));
  m.scope("lettering", () => {
    // seen from ahead the face reads from +z to -z
    m.facets("letter", [...painted(0, 0.605, 2.075, 0.34, 0.2, true), ...painted(1, -0.25, 2.07, 0.37, 0.21, true)].map(([u, v]) => onPanel(u, v, 0.012)), FRONT);
    m.facets("letter", number(0.49, 1.59, 0.16, true).map(([u, v]) => onPanel(u, v, 0.01)), FRONT);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right lamps" : "left lamps", () => {
      const { z: [za, zb], y: [y0, y1] } = HXD3C_LAMPS, zc = (za + zb) / 2;
      const [a, b] = side(s, za, zb);
      // the plate round the unit, then the tall black frame, its bright field and the two lenses
      const [p, q] = side(s, za - 0.05, zb + 0.03);
      surfaceDecal(m, "panelLine", onPanel, FRONT, frameOf(p, q, y0 - 0.03, y1 + 0.05, 0.01), 0.004);
      surfacePanel(m, "black", onPanel, FRONT, rect(a, y0, b, y1), -0.01, 0.018);
      surfaceDecal(m, "lampField", onPanel, FRONT, [rect(a + 0.028, y0 + 0.028, b - 0.028, y1 - 0.028)], 0.021);
      surfacePanel(m, "lampHead", onPanel, FRONT, ngon(12, 0.078, 0, s * zc, 1.895), 0.01, 0.034);
      surfacePanel(m, "lampRed", onPanel, FRONT, ngon(12, 0.07, 0, s * zc, 1.7), 0.01, 0.034);
      // the grab iron standing out at the corner
      const o = (y: number, d: number): Vec3 => [PANEL_X - PANEL_BOW + d, y, s * (1.2 + d * 0.14)];
      for (const [i, j] of [[o(2.08, -0.01), o(2.08, 0.1)], [o(2.08, 0.1), o(2.03, 0.14)], [o(2.03, 0.14), o(1.7, 0.14)], [o(1.7, 0.14), o(1.64, 0.1)], [o(1.64, 0.1), o(1.64, -0.01)]] as const) m.rod("tube", i, j, 0.017, 4);
      // the short grip inboard of the mesh
      m.rod("tube", onPanel(s * 0.7, 1.77, 0.03), onPanel(s * 0.7, 2.05, 0.03), 0.009, 4);
      // the panel's seam up the edge plate
      surfaceDecal(m, "panelLine", onPanel, FRONT, [rect(s * 1.16 - 0.005, y1 + 0.06, s * 1.16 + 0.005, BELT - 0.01)], 0.004);
    });
}

function windscreens(m: MeshBuilder): void {
  const [y0, y1] = SCREEN.y, N: Vec3 = [0.92, 0.4, 0];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const pane = (i: number): Ring => {
        const q: Ring = [[s * (SCREEN.z0 + i), y0 + i], [s * (SCREEN.z1[0] - i), y0 + i], [s * (SCREEN.z1[1] - i), y1 - i], [s * (SCREEN.z0 + i), y1 - i]];
        return s > 0 ? q : [...q].reverse();
      };
      surfacePanel(m, "rubber", onFace, N, pane(0), -0.01, 0.01, [], FACE_Y);
      surfacePanel(m, "glass", onFace, N, pane(0.042), -0.005, 0.014, [], FACE_Y);
      m.scope("wiper", () => {
        const p = (z: number, y: number, d: number): Vec3 => onFace(s * z, y, d);
        m.rod("black", p(0.88, 2.56, -0.01), p(0.88, 2.56, 0.05), 0.03, 6);
        m.rod("black", p(0.88, 2.56, 0.04), p(0.52, 2.72, 0.05), 0.014, 4);
        m.rod("black", p(0.78, 2.7, 0.035), p(0.2, 2.725, 0.035), 0.013, 4);
      });
      // the small grip under the wiper's foot
      const o = (z: number, d: number): Vec3 => onFace(s * z, 2.455, d);
      for (const [a, b] of [[o(0.76, -0.01), o(0.79, 0.045)], [o(0.79, 0.045), o(0.95, 0.045)], [o(0.95, 0.045), o(0.98, -0.01)]] as const) m.rod("faceLine", a, b, 0.012, 4);
    });
  m.scope("handrail", () => {
    m.rod("rail", onFace(-0.63, 2.45, 0.055), onFace(0.63, 2.45, 0.055), 0.018, 6);
    for (const z of [-0.63, 0.63]) m.rod("rail", onFace(z, 2.45, 0.06), onFace(z, 2.41, -0.01), 0.018, 5);
  });
  m.scope("brow", () => {
    // the thin rain strip over the panes, its ends turned down
    surfacePanel(m, "faceLine", onFace, N, rect(-1.14, 3.452, 1.14, 3.48), -0.005, 0.035, [], FACE_Y);
    for (const s of [-1, 1]) { const [a, b] = side(s, 1.14, 1.17); surfacePanel(m, "faceLine", onFace, N, rect(a, 3.42, b, 3.47), -0.005, 0.03, [], FACE_Y); }
  });
}

/** The twin headlight: a glazed trapezoid box standing out of the cap. */
function headlight(m: MeshBuilder): void {
  const X = 9.4;
  const t = (i: number): Ring => [[-0.345 + i, 3.612 + i * 0.7], [0.345 - i, 3.612 + i * 0.7], [0.262 - i * 0.8, 3.868 - i * 0.7], [-0.262 + i * 0.8, 3.868 - i * 0.7]];
  m.sweep("face", "x", t(0), 9.0, t(0), X);
  const flat: Place = (z, y, d) => [X + d, y, z];
  surfaceDecal(m, "black", flat, FRONT, [t(0.012)], 0.003);
  surfaceDecal(m, "lampField", flat, FRONT, [t(0.04)], 0.007);
  for (const z of [-0.14, 0.14]) surfacePanel(m, "lampHead", flat, FRONT, ngon(14, 0.085, 0, z, 3.735), 0.004, 0.022);
}

/** The horns on the cab's roof with their air pipe. */
function horns(m: MeshBuilder): void {
  const y = ROOF + 0.1;
  for (const z of [-0.12, 0.32]) {
    const a = ngon(6, 0.032, 0, z, y), b = ngon(6, 0.075, 0, z, y);
    m.sweep("horn", "x", a, 8.42, a, 8.76, false);
    m.sweep("horn", "x", a, 8.76, b, 8.97);
    m.facets("black", ngon(6, 0.058, 0, z, y).flatMap((p, i, q): Vec3[] => { const k = q[(i + 1) % q.length]!; return [[8.974, y, z], [8.974, p[1], p[0]], [8.974, k[1], k[0]]]; }), FRONT);
    block(m, "horn", 8.3, 8.45, ROOF - 0.01, y + 0.05, z - 0.06, z + 0.06);
  }
  m.rod("horn", [8.36, ROOF + 0.05, -0.12], [8.36, ROOF + 0.05, 0.32], 0.02, 5);
  m.rod("horn", [7.95, ROOF + 0.05, 0.1], [8.36, ROOF + 0.05, 0.1], 0.025, 5);
  block(m, "horn", 7.9, 8.0, ROOF - 0.01, ROOF + 0.13, 0.04, 0.16);
}

// --- the roof -------------------------------------------------------------------------------------------------

/** A red ribbed insulator up to y1, leaning by `dx` along x and `dz` across. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r = 0.075, dx = 0, sheds = 3): void {
  const at = (k: number): Vec3 => [x + dx * k, y0 + (y1 - y0) * k, z];
  m.rod("panRed", at(0), at(1), r * 0.55, 4);
  for (let i = 0; i < sheds; i++) { const k = (i + 0.4) / sheds; m.rod("panRed", at(k), at(k + 0.5 / sheds), r, 5); }
}

function roofEquipment(m: MeshBuilder): void {
  const top: Place = (x, z, d) => [x, ROOF + d, z], up: Vec3 = [0, 1, 0];
  m.scope("patches", () => { for (const e of [-1, 1]) surfaceDecal(m, "patch", top, up, [rect(e * 4.865 - 1.935, -1.02, e * 4.865 + 1.935, 1.02)], 0.004); });
  m.scope("joints", () => surfaceDecal(m, "faceLine", top, up, JOINTS.flatMap((x) => [x, -x]).map((x) => rect(x - 0.02, -RW, x + 0.02, RW)), 0.007));
  m.scope("hatch", () => {
    m.sweep("roofBlue", "x", rect(-0.46, ROOF - 0.01, 0.46, ROOF + 0.02), -1.2, rect(-0.46, ROOF - 0.01, 0.46, ROOF + 0.02), 0.1);
    const r = roundRect(-1.08, -0.02, -0.36, 0.36, 0.1, 2);
    m.prism("hatch", [...r].reverse(), ROOF + 0.01, ROOF + 0.07);
    for (const x of [-1.14, 0.04]) for (const [a, b] of [[[x, ROOF, -0.3], [x, ROOF + 0.09, -0.3]], [[x, ROOF + 0.09, -0.3], [x, ROOF + 0.09, 0.3]], [[x, ROOF + 0.09, 0.3], [x, ROOF, 0.3]]] as ReadonlyArray<readonly [Vec3, Vec3]>) m.rod("eye", a, b, 0.014, 4);
  });
  m.scope("lifting eyes", () => {
    for (const e of [-1, 1]) for (const x of [2.76, 3.0]) for (const z of [-0.97, 0.97]) {
      const q: Ring = [[e * x - 0.06, ROOF - 0.01], [e * x + 0.06, ROOF - 0.01], [e * x + 0.025, ROOF + 0.12], [e * x - 0.025, ROOF + 0.12]];
      m.sweep("eye", "z", q, z - 0.02, q, z + 0.02);
    }
  });
  m.scope("pantographs", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        const y = 4.3;
        // the hinge toward the cab, the knee toward the middle; the rear one raised
        singleArm(m, { xc: e * PANTO_X, roofY: ROOF, baseY: y, h: e, raised: e < 0, lower: 1.75, upper: 1.85, ownInsulators: true });
        m.scope("insulators", () => {
          for (const z of [-0.45, 0.45]) post(m, e * 4.15, z, ROOF - 0.01, y);
          post(m, e * 5.15, 0, ROOF - 0.01, y);
          // the arrester and the cable's red foot with its slanted bushing
          post(m, e * 5.6, 0.62, ROOF - 0.01, 4.5, 0.08, 0, 4);
          const q: Ring = [[e * 5.95, ROOF - 0.01], [e * 6.75, ROOF - 0.01], [e * 6.62, 4.2], [e * 6.2, 4.34], [e * 5.95, 4.24]];
          m.sweep("panRed", "z", q, 0.42, q, 0.82);
          post(m, e * 6.15, 0.62, 4.27, 4.56, 0.08, e * -0.12, 2);
          m.rod("copper", [e * 6.03, 4.56, 0.62], [e * 5.6, 4.51, 0.62], 0.018, 5);
          m.rod("copper", [e * 5.6, 4.51, 0.62], [e * 5.2, 4.36, 0.4], 0.018, 5);
        });
      });
  });
}

// --- the locomotive ---------------------------------------------------------------------------------------------

/** Everything of one cab end, drawn at +x. */
function cab(m: MeshBuilder): void {
  m.scope("shell", () => cabShell(m));
  m.scope("lamp panel fittings", () => lampPanel(m));
  m.scope("windscreens", () => windscreens(m));
  m.scope("headlight", () => headlight(m));
  m.scope("horns", () => horns(m));
  m.scope("lower end", () => hxd3cFront(m));
}

/** The HXD3C in the blue "Hexie" livery as HXD3C 0736. */
export function crHxd3c(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => shell(m));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideItems(m, s));
  m.scope("front cab", () => cab(m));
  m.scope("rear cab", () => m.turned(0, () => cab(m)));
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("underframe", () => hxd3cUnderframe(m));
  return m;
}

// --- the distant model ---------------------------------------------------------------------------------------------

/** This body's tables for the box locomotive kit's distant model. */
export function hxd3cSpec(): LocoSpec {
  const y0 = HXD3C_SKIRT_Y[0];
  return {
    palette: { ...PALETTE, underframe: c("#4d5155", 0.7) },
    y0,
    tip: [[y0, 9.9], [BELT, 9.94], [3.43, 9.476], [3.88, 9.17], [ROOF, 8.56]],
    hw: [[y0, W], [EAVE, W], [ROOF, RW]],
    endPlan: (_y, w) => [[0, 0], [w * 0.82, 0.03], [w, 0.4]],
    corner: "side",
    side: [[y0, SKIRT, "skirt"], [SKIRT, 9, "cnBlue"]],
    end: [[y0, SKIRT, "beam"], [SKIRT, BELT, "panel"], [BELT, 9, "face"]],
    roof: "roof",
    buffers: HXD3C_HALF,
    beam: HXD3C_BEAM,
    centreCoupler: HXD3C_COUPLER_Y,
    frame: { y0: 0.6, y1: y0, half: 9.7, hw: 1.3, mat: "gearDark" },
    bogies: [-1, 1].map((e) => ({ xc: e * HXD3C_PIVOT, axles: HXD3C_AXLES.map((a) => e * a), wheelR: HXD3C_WHEEL_R, frameTop: 0.95 })),
    sideItems: [{ kind: "window", name: "cab window", x: [8.364, 8.872], y: [2.665, 3.262], mirror: true }],
    endItems: [
      { kind: "window", name: "windscreen left", z: [SCREEN.z0, SCREEN.z1[0]], y: SCREEN.y },
      { kind: "window", name: "windscreen right", z: [-SCREEN.z1[0], -SCREEN.z0], y: SCREEN.y },
    ],
    roofItems: [],
    underItems: [[-1.75, 1.75, 0.33, y0, 1.4]],
    number: HXD3C_NUMBER,
  };
}

/** The same locomotive for distant views (docs/models/lod.md): the kit's, with the white trapezoids on the sides. */
export function crHxd3cLod(): MeshBuilder {
  const m = boxLocoLod(hxd3cSpec(), 96);
  m.scope("trapezoids", () => {
    for (const s of [1, -1]) poly(m, "white", TRAPEZOID.map(([u, v]): Vec3 => [s * u, v, s * (W + 0.012)]), [0, 0, s]);
  });
  return m;
}
