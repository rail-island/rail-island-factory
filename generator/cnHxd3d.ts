// China Railway's HXD3D, CRRC Dalian's Co'Co' passenger electric of 2012 (25 kV
// 50 Hz, 7,200 kW, 160 km/h, 126 t), in the red and maroon production livery as
// HXD3D 0080 of Beijing (assets/cr-hxd3d/SOURCES.md).
//
// Measured through cameras fitted together to six photographs (0080, 0631, 0470, 0035, 0073, 0054;
// 0.9 - 1.7 px, about 5 cm; the fixed points are the 2.0 + 2.35 m wheelbase and the equal ends).
// Lengths are |x| from the middle, both ends alike but for the wedges.
//
// The HXD3 family's cab, lengthened: a flat face 2.49 m wide, nearly upright from the crease
// under the apron (0.76 m) to the red panel's top (2.32 m), then one plane with the two windscreens
// raked 0.69 m back to 3.57 m; over it no round cap but a low roof that climbs 0.4 m over the next
// two metres, with the twin headlight's box standing out of its front. The corners are one flat
// facet each, 0.26 m across and 0.4 - 0.5 m deep, maroon over red over grey like the face. The
// apron and the plates folded in under its crease are one shell with the skirt, cut out in an arch
// over the outer wheels. The lower half's fittings are in cnHxd3dGear.ts.
//
// The body is 3.0 m wide (real 3.1 m, the handrails kept inside the UIC gauge).
// See docs/models/china-locos.md "The HXD3D's body".

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { DEPOT, glyphTris } from "./cnHxd1.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c, lerpTable, rect, roundRect, singleArm, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import {
  HXD3D_APRON, HXD3D_AXLES, HXD3D_COUPLER_Y, HXD3D_CREASE_Y, HXD3D_FOOT_Y, HXD3D_GEAR_PALETTE, HXD3D_HALF, HXD3D_PIVOT, HXD3D_SKIRT_Y, HXD3D_WHEEL_R,
  hxd3dFront, hxd3dUnderframe,
} from "./cnHxd3dGear.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];
type Pt = readonly [number, number];

/** The running number (the Commons photograph of 0080 at Shoupakou). */
export const HXD3D_NUMBER = "HXD3D0080";
export { HXD3D_HALF };

const W = 1.5;
/** The grey skirt's top (the red panel's foot), the panel's top, the side wall's top, the roof. */
const SKIRT = 1.56;
export const HXD3D_PANEL: Span = [SKIRT, 2.316];
const BELT = HXD3D_PANEL[1];
const EAVE = 3.6;
const ROOF = 4.08;
/** Half the face's width, and the roof's where its sloped edge ends. */
export const HXD3D_FACE_W = 1.245;
const FW = HXD3D_FACE_W;

/** The face's centre line over the apron [y, |x|]: the red panel, the raked plane of the windscreens, the low roof. */
export const HXD3D_FACE: Table = [[SKIRT, HXD3D_APRON[0]], [BELT, 10.977], [3.566, 10.29], [3.7, 10.225], [3.8, 10.08], [3.86, 9.87], [3.96, 9.35], [4.05, 8.7], [ROOF, 8.3]];
/** Where the maroon ends and the roof's red begins. */
const BROW = 3.566;
/** Where the corner facet meets the side wall [y, |x|]: up from the crease, bending over into the eave. */
export const HXD3D_CORNER: Table = [[HXD3D_CREASE_Y, 10.5], [SKIRT, 10.64], [2.362, 10.516], [3.34, 9.93], [3.46, 9.84], [3.54, 9.74], [EAVE, 9.55]];
const faceX = (y: number): number => lerpTable(HXD3D_FACE, y);
const FACE_Y: readonly number[] = HXD3D_FACE.map(([y]) => y);
/** The skirt's edge round the outer wheel, from its foot to the crease [|x|, y]. */
const ARCH: ReadonlyArray<Pt> = [[9.45, HXD3D_SKIRT_Y], [9.66, 1.17], [9.82, 1.06], [9.93, 0.92], [10.07, HXD3D_CREASE_Y]];
/** The plates under the crease: their feet at the arch, the facet's rear edge and its front edge [|x|, |z|]. */
const FOOT: ReadonlyArray<Pt> = [[10.25, 1.31], [10.38, 1.26], [10.5, 0.97]];

/** The maroon wedge's foot behind each cab, and its head at the eave: 0080's differ at its two ends. */
const WEDGE_FOOT: Pt = [9.35, 2.45];
export const HXD3D_WEDGE_HEAD: { front: number; rear: number } = { front: 4.87, rear: 6.2 };

/** The windscreens: |z| of each pane's inner edge and of its outer edge at the sill and the head. */
const SCREEN = { y: [2.66, 3.405] as Span, z0: 0.034, z1: [1.03, 1.04] as Span };
/** The lamp units at the panel's edges: |z| and y of the bright plate. */
export const HXD3D_LAMPS: { z: Span; y: Span } = { z: [0.885, 1.125], y: [1.572, 2.088] };
/** Half the raised panel between them. */
const HATCH = 0.876;
/** The louvre frames on the roof's slope: five, six and five between the joints. */
const JOINT = 3.18;
export const HXD3D_LOUVRES: readonly Span[] = [
  ...[0, 1, 2, 3, 4].map((i): Span => [-8.24 + i * 1.0, -7.24 + i * 1.0]),
  ...[0, 1, 2, 3, 4, 5].map((i): Span => [-3.12 + i * 1.04, -2.08 + i * 1.04]),
  ...[0, 1, 2, 3, 4].map((i): Span => [3.24 + i * 1.0, 4.24 + i * 1.0]),
];
const PANTO_X = 5.75, PANTO_Y = 4.32;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ...HXD3D_GEAR_PALETTE,
  red: c("#b8142f", 0.45),
  redLine: c("#6f1020", 0.6),
  redRoof: c("#b51c38", 0.55),
  maroon: c("#4a2738", 0.5),
  maroonLine: c("#2a151f", 0.6),
  skirt: c("#54575a", 0.65),
  apronDark: c("#46494b", 0.7),
  white: c("#f0efec", 0.5),
  deck: { color: "#867d79", roughness: 0.85 },
  deckLine: c("#5d5653", 0.85),
  louvreRed: c("#a31c36", 0.55),
  louvreMesh: c("#86283d", 0.75),
  meshHole: c("#5c0d1a", 0.8),
  lampPlate: c("#c9cdca", 0.35),
  lampBed: c("#93a69e", 0.25),
  lampTail: { color: "#cdd2cd", roughness: 0.2, lamp: { role: "tail" } },
  headBox: c("#5d2230", 0.55),
  mark: c("#d9dcdd", 0.5),
  frameSteel: c("#dcdedd", 0.4),
  rail: c("#cfd0cc", 0.35),
  panRed: c("#982d2c", 0.55),
  arrester: c("#9da0a0", 0.5),
  cable: c("#e6e6e2", 0.5),
  hatchLid: c("#d8d4c6", 0.6),
  horn: c("#eab215", 0.45),
  eye: c("#7d3a36", 0.7),
};

// --- the shell -----------------------------------------------------------------------------------

/** A planar convex polygon facing `n`. */
function poly(m: MeshBuilder, mat: string, p: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

/** The cab's end from the plates under the apron to the roof, at the +x end. */
function cabShell(m: MeshBuilder): void {
  const cr = HXD3D_CREASE_Y, foot = HXD3D_FOOT_Y, ax = HXD3D_APRON[1];
  const [f0, f1, f2] = [FOOT[0]!, FOOT[1]!, FOOT[2]!];
  const rear = (y: number, s: number): Vec3 => [lerpTable(HXD3D_CORNER, y), y, s * W];
  const front = (y: number, s: number): Vec3 => [faceX(y), y, s * FW];
  m.scope("face", () => {
    for (let i = 1; i < FACE_Y.length; i++) {
      const [ya, yb] = [FACE_Y[i - 1]!, FACE_Y[i]!];
      const mat = yb <= BELT ? "red" : yb <= BROW ? "maroon" : yb <= 4.05 ? "redRoof" : "deck";
      poly(m, mat, [front(ya, -1), front(ya, 1), front(yb, 1), front(yb, -1)], [1, 0.5, 0]);
    }
    poly(m, "skirt", [[ax, cr, -FW], [ax, cr, FW], front(SKIRT, 1), front(SKIRT, -1)], [1, 0, 0]);
    poly(m, "apronDark", [[f2[0], foot, -f2[1]], [f2[0], foot, f2[1]], [ax, cr, FW], [ax, cr, -FW]], [1, -0.5, 0]);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right corner" : "left corner", () => {
      const n: Vec3 = [0.6, 0.1, s * 0.8];
      const low = (p: Pt): Vec3 => [p[0], foot, s * p[1]];
      poly(m, "skirt", [rear(cr, s), [ax, cr, s * FW], front(SKIRT, s), rear(SKIRT, s)], n);
      poly(m, "apronDark", [low(f1), low(f2), [ax, cr, s * FW], rear(cr, s)], n);
      poly(m, "red", [rear(SKIRT, s), front(SKIRT, s), front(BELT, s), rear(2.362, s)], n);
      poly(m, "maroon", [front(BROW, s), rear(EAVE, s), rear(3.54, s), rear(3.46, s), rear(3.34, s), rear(2.362, s), front(BELT, s)], n);
      // the roof's red corner: a fan from the eave to the roof's edge
      const up = FACE_Y.filter((y) => y >= BROW);
      for (let i = 1; i < up.length; i++) poly(m, "redRoof", [rear(EAVE, s), front(up[i - 1]!, s), front(up[i]!, s)], [0.3, 0.7, s * 0.6]);
      poly(m, "redRoof", [[faceX(ROOF), EAVE, s * W], rear(EAVE, s), [faceX(ROOF), ROOF, s * FW]], [0, 0.6, s]);
      // the skirt round the arch, and the plate folded in under the crease
      poly(m, "skirt", [rear(SKIRT, s), [ARCH[0]![0], SKIRT, s * W], ...ARCH.map(([x, y]): Vec3 => [x, y, s * W]), rear(cr, s)], [0, 0, s]);
      poly(m, "apronDark", [[ARCH[4]![0], cr, s * W], low(f0), low(f1), rear(cr, s)], [0, -0.4, s]);
      // the dark inside of the arch and the floor under the cab
      const arch: Vec3[] = [...ARCH.map(([x, y]): Vec3 => [x, y, s * W]), low(f0)];
      for (let i = 1; i < arch.length; i++) {
        const [a, b] = [arch[i - 1]!, arch[i]!];
        poly(m, "gearDark", [a, b, [b[0], b[1], 0], [a[0], a[1], 0]], [-1, -0.6, 0]);
      }
      poly(m, "gearDark", [[f0[0], foot, 0], low(f0), low(f1), low(f2), [f2[0], foot, 0]], [0, -1, 0]);
    });
}

/** The walls in their paint, the roof's sloped edges and its grey deck. */
function shell(m: MeshBuilder): void {
  const xr = faceX(ROOF), [wx, wy] = WEDGE_FOOT, { front: hf, rear: hr } = HXD3D_WEDGE_HEAD;
  const cx = (y: number): number => lerpTable(HXD3D_CORNER, y);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const p = (x: number, y: number): Vec3 => [x, y, s * W], n: Vec3 = [0, 0, s];
      poly(m, "red", [p(-cx(SKIRT), SKIRT), p(cx(SKIRT), SKIRT), p(cx(2.362), 2.362), p(wx, wy), p(-wx, wy), p(-cx(2.362), 2.362)], n);
      poly(m, "red", [p(-wx, wy), p(wx, wy), p(hf, EAVE), p(-hr, EAVE)], n);
      for (const [e, h] of [[1, hf], [-1, hr]] as const)
        poly(m, "maroon", [p(e * h, EAVE), p(e * wx, wy), ...HXD3D_CORNER.filter(([y]) => y > 2).map(([y, x]): Vec3 => p(e * x, y))], n);
      const y0 = HXD3D_SKIRT_Y, a = ARCH[0]![0];
      poly(m, "skirt", [p(-a, y0), p(a, y0), p(a, SKIRT), p(-a, SKIRT)], n);
      poly(m, "redRoof", [p(-xr, EAVE), p(xr, EAVE), [xr, ROOF, s * FW], [-xr, ROOF, s * FW]], [0, 1, s]);
      poly(m, "gearDark", [[-a, y0, 0], [a, y0, 0], p(a, y0), p(-a, y0)], [0, -1, 0]);
    });
  m.scope("roof", () => poly(m, "deck", [[-xr, ROOF, -FW], [xr, ROOF, -FW], [xr, ROOF, FW], [-xr, ROOF, FW]], [0, 1, 0]));
}

// --- places on the skin ----------------------------------------------------------------------------

const FRONT: Vec3 = [1, 0, 0];
/** On the side wall s, x along the engine. */
const onWall = (s: number): Place => (x, y, d) => [x, y, s * (W + d)];
/** On the roof's slope of side s: v runs from the eave (0) to the roof's edge (1). */
const SLOPE_L = Math.hypot(ROOF - EAVE, W - FW);
const onSlope = (s: number): Place => (x, v, d) => [x, EAVE + (ROOF - EAVE) * v + (d * (W - FW)) / SLOPE_L, s * (W - (W - FW) * v + (d * (ROOF - EAVE)) / SLOPE_L)];
/** On the red panel, on the apron under it. */
const onPanel: Place = (z, y, d) => [faceX(y) + d, y, z];
const onApron: Place = (z, y, d) => [HXD3D_APRON[1] + ((HXD3D_APRON[0] - HXD3D_APRON[1]) * (y - HXD3D_CREASE_Y)) / (SKIRT - HXD3D_CREASE_Y) + d, y, z];
/** On the raked face; d stands square to the windscreens. */
const SCREEN_N: Vec3 = [0.876, 0.482, 0];
const onFace: Place = (z, y, d) => [faceX(y) + d * SCREEN_N[0], y + d * SCREEN_N[1], z];

/** Bars t wide round the rectangle. */
const frameOf = (u0: number, u1: number, v0: number, v1: number, t: number): Ring[] =>
  [rect(u0, v0, u1, v0 + t), rect(u0, v1 - t, u1, v1), rect(u0, v0 + t, u0 + t, v1 - t), rect(u1 - t, v0 + t, u1, v1 - t)];

// --- lettering -----------------------------------------------------------------------------------------

/** A brush stroke: [x, y, width] along its middle, in pixels of the traced photograph (y down). */
type Brush = ReadonlyArray<readonly [number, number, number]>;
/** A character's traced box [left, right, top, bottom] and its strokes. */
interface Glyph { box: readonly [number, number, number, number]; strokes: readonly Brush[] }
/** "He" and "xie" in 0080's heavy brush face, traced from its front. */
const HE: Glyph = {
  box: [120, 465, 65, 325],
  strokes: [
    [[150, 98, 22], [210, 95, 26], [285, 78, 28]], [[145, 158, 30], [230, 152, 26], [310, 148, 22]], [[255, 85, 34], [255, 200, 34], [258, 325, 30]],
    [[245, 165, 28], [200, 225, 30], [130, 262, 26]], [[265, 165, 26], [310, 215, 14]],
    [[325, 113, 34], [331, 247, 32]], [[310, 130, 30], [455, 132, 28]], [[448, 118, 34], [445, 250, 34]], [[330, 230, 24], [445, 232, 24]],
  ],
};
const XIE: Glyph = {
  box: [1010, 1375, 88, 335],
  strokes: [
    [[1065, 100, 28], [1125, 140, 22]], [[1015, 187, 28], [1055, 167, 30], [1105, 172, 32], [1105, 250, 30], [1092, 325, 36]], [[1096, 318, 28], [1165, 265, 12]],
    [[1165, 90, 34], [1162, 190, 34]], [[1165, 148, 24], [1222, 140, 20]], [[1150, 190, 24], [1236, 166, 20]],
    [[1250, 90, 32], [1250, 140, 30], [1275, 182, 34], [1340, 195, 34], [1368, 160, 16]], [[1255, 140, 24], [1335, 110, 24]], [[1246, 190, 24], [1235, 216, 24]],
    [[1200, 215, 30], [1205, 335, 30]], [[1322, 215, 30], [1318, 335, 30]], [[1195, 224, 28], [1325, 224, 28]], [[1205, 268, 18], [1320, 268, 18]], [[1205, 316, 24], [1320, 316, 24]],
  ],
};
/** The running number's letters and figures in a unit cell (y up), thick upright strokes and thin round ones. */
const FIGURES: Record<string, readonly Brush[]> = {
  H: [[[0.2, 0, 0.15], [0.2, 1, 0.15]], [[0.8, 0, 0.15], [0.8, 1, 0.15]], [[0.2, 0.52, 0.06], [0.8, 0.52, 0.06]], ...[0.2, 0.8].flatMap((x): Brush[] => [[[x - 0.2, 0.02, 0.045], [x + 0.2, 0.02, 0.045]], [[x - 0.2, 0.98, 0.045], [x + 0.2, 0.98, 0.045]]])],
  X: [[[0.18, 1, 0.16], [0.82, 0, 0.16]], [[0.8, 1, 0.08], [0.2, 0, 0.08]], ...[0.2, 0.8].flatMap((x): Brush[] => [[[x - 0.2, 0.02, 0.045], [x + 0.2, 0.02, 0.045]], [[x - 0.2, 0.98, 0.045], [x + 0.2, 0.98, 0.045]]])],
  D: [[[0.16, 0, 0.14], [0.16, 1, 0.14]], [[0, 0.97, 0.06], [0.5, 0.97, 0.07], [0.78, 0.84, 0.12], [0.88, 0.5, 0.15], [0.78, 0.16, 0.12], [0.5, 0.03, 0.07], [0, 0.03, 0.06]]],
  "0": [oval(0.5, 0.5, 0.41, 0.47, 12)],
  "3": [[[0.12, 0.8, 0.14], [0.26, 0.94, 0.09], [0.52, 0.97, 0.06], [0.74, 0.88, 0.11], [0.8, 0.72, 0.13], [0.68, 0.58, 0.1], [0.4, 0.52, 0.06]], [[0.4, 0.52, 0.06], [0.72, 0.46, 0.1], [0.86, 0.28, 0.14], [0.74, 0.09, 0.11], [0.48, 0.03, 0.06], [0.24, 0.06, 0.08], [0.1, 0.2, 0.14]]],
  "8": [oval(0.5, 0.75, 0.33, 0.22, 10), oval(0.5, 0.27, 0.4, 0.24, 10)],
};
/** A closed ring thick at its sides and thin at its head and foot. */
function oval(cx: number, cy: number, rx: number, ry: number, n: number): Brush {
  return Array.from({ length: n + 1 }, (_, i): readonly [number, number, number] => { const a = (2 * Math.PI * i) / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), 0.055 + 0.085 * Math.cos(a) * Math.cos(a)]; });
}
/** A stroke's ribbon as (u, v) triangles, its corners mitred, `at` placing its points; `k` scales its width. */
function ribbon(line: Brush, at: (x: number, y: number) => Pt, k: number): Pt[] {
  const p = line.map(([x, y]) => at(x, y)), n = p.length, out: Pt[] = [];
  const closed = n > 3 && Math.hypot(p[0]![0] - p[n - 1]![0], p[0]![1] - p[n - 1]![1]) < 1e-6;
  const dir = (i: number): Pt => { const [a, b] = [p[i]!, p[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const edge = p.map((q, i): [Pt, Pt] => {
    const d0 = i > 0 ? dir(i - 1) : closed ? dir(n - 2) : dir(0), d1 = i < n - 1 ? dir(i) : closed ? dir(0) : dir(n - 2);
    const mx = -(d0[1] + d1[1]), my = d0[0] + d1[0], l = Math.hypot(mx, my);
    const h = (line[i]![2] * k) / 2 / Math.max(0.6, l / 2);
    return [[q[0] + (mx / l) * h, q[1] + (my / l) * h], [q[0] - (mx / l) * h, q[1] - (my / l) * h]];
  });
  for (let i = 1; i < n; i++) { const [a, b] = [edge[i - 1]!, edge[i]!]; out.push(a[1], b[1], b[0], a[1], b[0], a[0]); }
  return out;
}
/** A traced character, w x h from (u0, v0), read toward -u when `flip`. */
function painted(q: Glyph, u0: number, v0: number, w: number, h: number, flip: boolean): Pt[] {
  const [l, r, t, b] = q.box, g = flip ? -1 : 1;
  return q.strokes.flatMap((line) => ribbon(line, (x, y) => [u0 + (g * w * (x - l)) / (r - l), v0 + (h * (b - y)) / (b - t)], (1.2 * h) / (b - t)));
}
/** "HXD3D0080" as painted: HX low (nearly the figures' height on the face), the D a subscript, then tall narrow figures; h high, 5.8 h long, from (u0, v0), read toward -u when `flip`. */
function number(u0: number, v0: number, h: number, flip: boolean, letter = 0.74): Pt[] {
  const g = flip ? -1 : 1, out: Pt[] = [];
  const put = (ch: string, u: number, w: number, fh: number): void => { for (const line of FIGURES[ch]!) out.push(...ribbon(line, (x, y) => [u0 + g * (u + x * w), v0 + y * fh], fh)); };
  put("H", 0, h * 0.52, h * letter);
  put("X", h * 0.62, h * 0.52, h * letter);
  put("D", h * 1.22, h * 0.26, h * 0.36);
  [...HXD3D_NUMBER.slice(3)].forEach((ch, i) => put(ch, h * (1.58 + 0.71 * i), h * 0.62, h));
  return out;
}
/** The same small on the cab's side, in plain strokes, the end's number (I or II) behind it. */
function smallNumber(u0: number, v0: number, h: number, flip: boolean, suffix: number): Pt[] {
  const g = flip ? -1 : 1, w = h * 0.47, t = h * 0.11;
  const out: Pt[] = [
    ...strokeText("HX", u0, v0, h * 0.72, h * 0.44, h * 0.09, flip, t * 0.9),
    ...strokeText("D", u0 + g * h * 1.12, v0, h * 0.35, h * 0.28, 0, flip, t * 0.75),
    ...strokeText(HXD3D_NUMBER.slice(3), u0 + g * h * 1.52, v0, h, w, h * 0.7 - w, flip, t),
  ];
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
  const put = (pts: readonly Pt[], d: number): void => m.facets("white", pts.map(([u, v]) => at(u, v, d)), n);
  m.scope("hexie", () => put([...painted(HE, g * -3.03, 2.17, 1.2, 0.85, flip), ...painted(XIE, g * -1.52, 2.17, 1.38, 0.87, flip)], 0.004));
  m.scope("number", () => put(number(g * -0.02, 2.19, 0.48, flip), 0.004));
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      // read left to right: at the reader's right end the text starts by the door, at the left end by the face
      const [a, b] = e * g > 0 ? [9.27, 9.49] : [10.37, 10.15];
      put(smallNumber(e * a, 2.18, 0.16, flip, e > 0 ? 2 : 1), 0.004);
      put([JING, DEPOT[1]!, JING, DEPOT[3]!].flatMap((q, i) => glyphTris(q, e * b + g * i * 0.165, 1.84, 0.14, 0.16, 0.017, flip)), 0.004);
    });
}

// --- the sides -------------------------------------------------------------------------------------------

/** The side's fittings at the end e: the cab's window, door, handrails, sockets and marks. */
function cabSide(m: MeshBuilder, s: number, e: number): void {
  const n: Vec3 = [0, 0, s];
  // u = |x|
  const at: Place = (u, y, d) => [e * u, y, s * (W + d)];
  const rod = (a: Pt, b: Pt, oa: number, ob: number, r: number): void => m.rod("rail", at(a[0], a[1], oa), at(b[0], b[1], ob), r, 4);
  m.scope("door", () => {
    // the seam round the flush leaf, its corners rounded
    const o = roundRect(8.49, 9.055, 1.755, 3.46, 0.1, 2), i = roundRect(8.506, 9.039, 1.771, 3.444, 0.086, 2);
    surfaceDecal(m, "maroonLine", at, n, o.map((p, k): Ring => { const l = (k + 1) % o.length; return [p, o[l]!, i[l]!, i[k]!]; }), 0.004);
    for (const y of [1.98, 2.56]) {
      surfacePanel(m, "rail", at, n, rect(8.95, y - 0.1, 8.995, y + 0.09), -0.004, 0.012);
      surfacePanel(m, "rail", at, n, rect(8.78, y + 0.02, 8.96, y + 0.045), 0.012, 0.03);
    }
    // the foot hole in the skirt under it
    surfaceDecal(m, "black", at, n, [roundRect(8.57, 8.95, 1.31, 1.44, 0.03, 1)], 0.004);
    surfacePanel(m, "rail", at, n, rect(8.57, 1.285, 8.95, 1.308), 0, 0.014);
  });
  m.scope("handrails", () => {
    for (const x of [8.345, 9.09]) {
      rod([x, 1.37], [x, 3.1], 0.026, 0.026, 0.017);
      rod([x, 3.1], [x + 0.07, 3.15], 0.026, -0.01, 0.017);
      rod([x, 1.37], [x + 0.07, 1.33], 0.026, -0.01, 0.017);
    }
  });
  m.scope("cab window", () => {
    const [a, b, y0, y1] = [9.272, 9.765, 2.656, 3.24];
    surfacePanel(m, "frameSteel", at, n, roundRect(a, b, y0, y1, 0.085, 2), -0.01, 0.014);
    surfaceDecal(m, "glass", at, n, [roundRect(a + 0.05, b - 0.05, y0 + 0.05, y1 - 0.05, 0.05, 2)], 0.018);
    // the small housing hung under its sill
    surfacePanel(m, "maroonLine", at, n, rect(9.38, 2.49, 9.76, 2.6), -0.004, 0.045);
  });
  m.scope("corner line", () => {
    // the dark seam where the side turns into the corner's facet, up into the eave
    const pts: Pt[] = HXD3D_CORNER.filter(([y]) => y > 2).map(([y, x]) => [x - 0.012, y]);
    surfaceDecal(m, "maroonLine", at, n, pts.slice(1).map((p, i): Ring => { const q = pts[i]!; return [[q[0] - 0.022, q[1] - 0.004], [q[0], q[1]], [p[0], p[1]], [p[0] - 0.018, p[1] - 0.014]]; }), 0.003);
  });
  m.scope("skirt sockets", () => {
    surfaceDecal(m, "black", at, n, [rect(9.79, 1.305, 10.2, 1.5)], 0.004);
    surfaceDecal(m, "fitting", at, n, [rect(9.92, 1.385, 10.12, 1.42), ngon(8, 0.055, 0, 10.05, 1.4)], 0.008);
    // the jacking mark
    surfaceDecal(m, "mark", at, n, [[[9.52, 1.38], [9.58, 1.38], [9.56, 1.48]], [[9.58, 1.39], [9.68, 1.36], [9.66, 1.39], [9.58, 1.43]]], 0.004);
  });
}

function sideItems(m: MeshBuilder, s: number): void {
  const at = onWall(s), n: Vec3 = [0, 0, s], g = s < 0 ? -1 : 1;
  m.scope("lettering", () => lettering(m, s));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab side" : "rear cab side", () => cabSide(m, s, e));
  m.scope("skirt marks", () => {
    // the works plate and "7200 kW" at the reader's right, the speed at the left, the lifting marks along the foot
    const [u0, u1] = side(g, 7.05, 7.45);
    surfacePanel(m, "gearLight", at, n, rect(u0, 1.3, u1, 1.46), -0.004, 0.008);
    m.facets("mark", [...strokeText("7200", g * 7.6, 1.34, 0.1, 0.065, 0.022, s < 0), ...strokeText("160", g * -7.95, 1.34, 0.1, 0.065, 0.022, s < 0)].map(([u, v]) => at(u, v, 0.004)), n);
    surfaceDecal(m, "mark", at, n, [-5.2, -4.8, 4.8, 5.2].map((x): Ring => rect(x - 0.02, 1.3, x + 0.02, 1.44)), 0.004);
    surfaceDecal(m, "mark", at, n, [0, 1, 2].flatMap((i): Ring[] => [-1.95, -1.72].map((x) => { const [a, b] = side(g, x, x + 0.19); return rect(a, 1.27 + i * 0.075, b, 1.31 + i * 0.075); })), 0.004);
  });
  m.scope("louvres", () => {
    const pl = onSlope(s), nn: Vec3 = [0, W - FW, s * (ROOF - EAVE)];
    // the frames stand off the slope, a dark pane in each and the black slot of its hinge under it
    for (const [i, [a, b]] of HXD3D_LOUVRES.entries())
      m.scope(`louvre ${i + 1}`, () => {
        surfacePanel(m, "louvreRed", pl, nn, rect(a + 0.012, 0.07, b - 0.012, 0.97), -0.01, 0.03);
        surfaceDecal(m, "louvreMesh", pl, nn, [rect(a + 0.075, 0.27, b - 0.075, 0.85)], 0.033);
        surfaceDecal(m, "black", pl, nn, [rect(a + 0.07, 0.11, b - 0.07, 0.165)], 0.033);
        surfaceDecal(m, "redLine", pl, nn, [rect(a + 0.1, 0.89, b - 0.1, 0.915), rect(a + 0.075, 0.25, b - 0.075, 0.27)], 0.033);
      });
    // the gutter under them, the slope's joints
    surfacePanel(m, "redLine", at, n, rect(-8.3, EAVE - 0.03, 8.3, EAVE - 0.004), -0.004, 0.014);
    surfaceDecal(m, "redLine", pl, nn, [JOINT, -JOINT].map((x) => rect(x - 0.012, 0, x + 0.012, 1)), 0.004);
  });
}

// --- the face ----------------------------------------------------------------------------------------------

/** The CR emblem: a white ring open at its foot with a knob on top, the rail's section standing in it. */
function emblem(m: MeshBuilder, cy: number): void {
  const R = 0.2, r = 0.153, k = 16, q: Ring[] = [];
  for (let i = 0; i < k; i++) {
    const [a, b] = [i, i + 1].map((j) => (-50 + (280 * j) / k) * (Math.PI / 180)) as [number, number];
    q.push([[R * Math.cos(a), cy + R * Math.sin(a)], [R * Math.cos(b), cy + R * Math.sin(b)], [r * Math.cos(b), cy + r * Math.sin(b)], [r * Math.cos(a), cy + r * Math.sin(a)]]);
  }
  q.push(
    rect(-0.032, cy + R - 0.004, 0.032, cy + R + 0.018),
    // the head, the web and the foot of the rail
    [[-0.05, cy - 0.055], [0.05, cy - 0.055], [0.075, cy - 0.03], [0.075, cy + 0.035], [-0.075, cy + 0.035], [-0.075, cy - 0.03]],
    [[-0.019, cy - 0.2], [0.019, cy - 0.2], [0.019, cy - 0.055], [-0.019, cy - 0.055]],
    [[-0.13, cy - 0.255], [0.13, cy - 0.255], [0.13, cy - 0.235], [0.019, cy - 0.2], [-0.019, cy - 0.2], [-0.13, cy - 0.235]],
  );
  surfaceDecal(m, "white", onPanel, FRONT, q, 0.018);
}

function lampPanel(m: MeshBuilder): void {
  m.scope("hatch", () => {
    // the hinged panel standing just off the face, its seam dark
    surfaceDecal(m, "redLine", onPanel, FRONT, frameOf(-HATCH - 0.012, HATCH + 0.012, SKIRT + 0.006, BELT - 0.002, 0.03), 0.003);
    surfacePanel(m, "red", onPanel, FRONT, rect(-HATCH, SKIRT + 0.016, HATCH, BELT - 0.014), -0.004, 0.012);
  });
  m.scope("mesh", () => {
    // the perforated fields either side of the emblem, cut back under its ring
    const holes: Ring[] = [], h = 0.014, p = 0.059;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 9; i++)
        for (const s of [-1, 1]) {
          const z = s * (0.125 + i * p), y = 1.782 + j * p;
          if (Math.hypot(z, y - 2.075) < 0.225) continue;
          holes.push(rect(z - h, y - h, z + h, y + h));
        }
    surfaceDecal(m, "meshHole", onPanel, FRONT, holes, 0.015);
  });
  m.scope("emblem", () => emblem(m, 2.085));
  m.scope("lettering", () => {
    // seen from ahead the face reads from +z to -z
    m.facets("white", [...painted(HE, 0.59, 2.058, 0.35, 0.232, true), ...painted(XIE, -0.265, 2.055, 0.375, 0.23, true)].map(([u, v]) => onPanel(u, v, 0.018)), FRONT);
    m.facets("white", number(0.5, 1.59, 0.174, true, 0.94).map(([u, v]) => onPanel(u, v, 0.018)), FRONT);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right lamps" : "left lamps", () => {
      const { z: [za, zb], y: [y0, y1] } = HXD3D_LAMPS, zc = (za + zb) / 2;
      const [a, b] = side(s, za, zb);
      surfacePanel(m, "lampPlate", onPanel, FRONT, rect(a, y0, b, y1), -0.01, 0.022);
      for (const [mat, y] of [["lampHead", 1.95], ["lampTail", 1.715]] as const) {
        surfaceDecal(m, "gear", onPanel, FRONT, [ngon(14, 0.1, 0, s * zc, y)], 0.025);
        surfaceDecal(m, mat, onPanel, FRONT, [ngon(14, 0.088, 0, s * zc, y)], 0.029);
      }
      // the grab iron standing out beside the unit, the short grip on the panel
      const o = (y: number, d: number): Vec3 => [faceX(y) + d, y, s * 1.17];
      for (const [i, j] of [[o(2.07, -0.01), o(2.04, 0.1)], [o(2.04, 0.1), o(1.64, 0.1)], [o(1.64, 0.1), o(1.6, -0.01)]] as const) m.rod("rail", i, j, 0.016, 4);
      surfacePanel(m, "rail", onPanel, FRONT, rect(s * 0.7 - 0.011, 1.79, s * 0.7 + 0.011, 2.05), 0.01, 0.035);
    });
}

/** The small white inscriptions on the grey apron and the high-voltage warning on the corners, as rows of ticks. */
function apronMarks(m: MeshBuilder): void {
  const ticks: Ring[] = [];
  const word = (z: number, y: number, n: number, h: number, w: number): void => { for (let i = 0; i < n; i++) { const u = z + (i - (n - 1) / 2) * w * 1.35; ticks.push(rect(u - w / 2, y, u + w / 2, y + h * 0.7)); } };
  for (const s of [-1, 1]) { word(s * 1.08, 1.455, 4, 0.045, 0.034); word(s * 0.75, 1.455, 4, 0.045, 0.04); word(s * 0.82, 1.1, 8, 0.035, 0.036); }
  word(0.44, 1.455, 4, 0.045, 0.034);
  surfaceDecal(m, "white", onApron, FRONT, ticks, 0.004);
  // the yellow and white disc on the left
  const d = ngon(12, 0.06, 0, -0.93, 1.46);
  surfaceDecal(m, "hazard", onApron, FRONT, [d.slice(0, 7)], 0.004);
  surfaceDecal(m, "white", onApron, FRONT, [[...d.slice(6), d[0]!]], 0.004);
}

function windscreens(m: MeshBuilder): void {
  const [y0, y1] = SCREEN.y, N = SCREEN_N;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const pane = (i: number): Ring => {
        const q: Ring = [[s * (SCREEN.z0 + i), y0 + i], [s * (SCREEN.z1[0] - i), y0 + i], [s * (SCREEN.z1[1] - i), y1 - i], [s * (SCREEN.z0 + i), y1 - i]];
        return s > 0 ? q : [...q].reverse();
      };
      surfacePanel(m, "rubber", onFace, N, pane(0), -0.01, 0.01);
      surfacePanel(m, "glass", onFace, N, pane(0.042), -0.005, 0.014);
      m.scope("wiper", () => {
        const p = (z: number, y: number, d: number): Vec3 => onFace(s * z, y, d);
        m.rod("black", p(0.86, 2.5, -0.01), p(0.86, 2.5, 0.05), 0.03, 6);
        m.rod("black", p(0.86, 2.5, 0.045), p(0.42, 2.645, 0.05), 0.014, 4);
        m.rod("black", p(0.8, 2.475, 0.045), p(0.5, 2.62, 0.05), 0.01, 4);
        m.rod("black", p(0.68, 2.655, 0.035), p(0.08, 2.64, 0.035), 0.014, 4);
        // the cover plate round its foot and the grip under it
        const [a, b] = side(s, 0.7, 1.0);
        surfaceDecal(m, "maroonLine", onFace, N, frameOf(a, b, 2.385, 2.6, 0.008), 0.003);
        const [e, f] = side(s, 0.76, 0.94);
        surfacePanel(m, "black", onFace, N, rect(e, 2.4, f, 2.445), -0.004, 0.03);
      });
    });
}

/** The twin headlight: a glazed trapezoid box standing out of the roof's front, over the windscreens. */
function headlight(m: MeshBuilder): void {
  const X = 10.28;
  const t = (i: number): Ring => [[-0.35 + i, 3.625 + i * 0.7], [0.35 - i, 3.625 + i * 0.7], [0.265 - i * 0.8, 3.915 - i * 0.7], [-0.265 + i * 0.8, 3.915 - i * 0.7]];
  m.sweep("headBox", "x", t(0), 9.45, t(0), X);
  const flat: Place = (z, y, d) => [X + d, y, z];
  surfaceDecal(m, "black", flat, FRONT, [t(0.008)], 0.003);
  surfaceDecal(m, "lampBed", flat, FRONT, [t(0.032)], 0.007);
  for (const z of [-0.145, 0.145]) {
    surfaceDecal(m, "rim", flat, FRONT, [ngon(14, 0.096, 0, z, 3.772)], 0.011);
    surfaceDecal(m, "lampHead", flat, FRONT, [ngon(14, 0.08, 0, z, 3.772)], 0.015);
  }
}

/** The yellow horns behind the headlight, two forward and one back, and the red cowl with its dark mouth. */
function horns(m: MeshBuilder): void {
  const roofAt = (x: number): number => { for (let i = FACE_Y.length - 1; i > 0; i--) { const a = HXD3D_FACE[i]!, b = HXD3D_FACE[i - 1]!; if (x <= b[1]) return a[0] + ((b[0] - a[0]) * (x - a[1])) / (b[1] - a[1]); } return 0; };
  const horn = (x0: number, x1: number, z: number, y: number): void => {
    const f = x1 > x0 ? 1 : -1, xm = x1 - f * 0.16;
    const sw = (ra: number, xa: number, rb: number, xb: number, n: number): void => { const [a, b] = [ngon(n, ra, 0, z, y), ngon(n, rb, 0, z, y)]; if (xb > xa) m.sweep("horn", "x", a, xa, b, xb); else m.sweep("horn", "x", b, xb, a, xa); };
    sw(0.066, x0, 0.066, x0 + f * 0.09, 6);
    sw(0.035, x0 + f * 0.09, 0.045, xm, 6);
    sw(0.045, xm, 0.096, x1, 8);
    const q = ngon(8, 0.074, 0, z, y), pts: Vec3[] = [];
    for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0]!, q[i]!, q[i + 1]!]) pts.push([x1 + f * 0.004, p[1], p[0]]);
    m.facets("maroonLine", pts, [f, 0, 0]);
  };
  for (const z of [0.22, -0.23]) {
    const y = roofAt(9.6) + 0.1;
    horn(9.36, 9.84, z, y);
    block(m, "cock", 9.38, 9.54, roofAt(9.54) - 0.03, y - 0.03, z - 0.05, z + 0.05);
  }
  const y = roofAt(9.1) + 0.1;
  horn(9.22, 8.88, 0.22, y);
  block(m, "cock", 9.06, 9.2, roofAt(9.2) - 0.03, y - 0.03, 0.17, 0.27);
  m.rod("eye", [8.75, roofAt(8.75) + 0.02, 0], [9.5, roofAt(9.5) + 0.03, 0], 0.018, 4);
  m.scope("cowl", () => {
    // its mouth faces forward, a flat cap on top
    const y0 = roofAt(9.85) - 0.02, y1 = y0 + 0.15;
    block(m, "headBox", 9.5, 9.85, y0, y1, -0.75, -0.35);
    block(m, "headBox", 9.53, 9.72, y1 - 0.01, y1 + 0.07, -0.65, -0.45);
    surfaceDecal(m, "black", (z, v, d) => [9.85 + d, v, z], FRONT, [rect(-0.725, y0 + 0.035, -0.375, y1 - 0.025)], 0.004);
  });
  m.scope("aerial", () => { m.rod("eye", [8.5, ROOF - 0.03, 0.05], [8.5, ROOF + 0.08, 0.05], 0.035, 6); m.rod("cable", [8.5, ROOF + 0.08, 0.05], [8.5, ROOF + 0.26, 0.05], 0.014, 5); });
}

// --- the roof -------------------------------------------------------------------------------------------------

/** A ribbed insulator from `a` to `b`: a rod and its sheds. */
function post(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, r = 0.08, sheds = 3): void {
  const at = (k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  m.rod(mat, a, b, r * 0.5, 4);
  for (let i = 0; i < sheds; i++) { const k = (i + 0.35) / sheds; m.rod(mat, at(k), at(k + 0.38 / sheds), r, 6); }
}

function roofEquipment(m: MeshBuilder): void {
  const top: Place = (x, z, d) => [x, ROOF + d, z], up: Vec3 = [0, 1, 0];
  m.scope("joints", () => surfaceDecal(m, "deckLine", top, up, [JOINT, -JOINT].map((x) => rect(x - 0.015, -FW, x + 0.015, FW)), 0.004));
  m.scope("hatch", () => {
    const r = roundRect(-1.05, -0.05, -0.34, 0.34, 0.08, 2);
    m.prism("hatchLid", [...r].reverse(), ROOF - 0.005, ROOF + 0.07);
    for (const x of [-1.12, 0.02]) for (const [a, b] of [[[x, ROOF, -0.36], [x, ROOF + 0.1, -0.36]], [[x, ROOF + 0.1, -0.36], [x, ROOF + 0.1, 0.36]], [[x, ROOF + 0.1, 0.36], [x, ROOF, 0.36]]] as ReadonlyArray<readonly [Vec3, Vec3]>) m.rod("cock", a, b, 0.02, 5);
  });
  m.scope("vent", () => { m.prism("gearLight", ngon(8, 0.06, 0, -3.8, -0.75), ROOF - 0.01, ROOF + 0.14); m.prism("gearLight", ngon(8, 0.09, 0, -3.8, -0.75), ROOF + 0.12, ROOF + 0.19); m.cap("gearLight", ngon(8, 0.09, 0, -3.8, -0.75), ROOF + 0.12, false); });
  m.scope("lifting eyes", () => {
    for (const e of [-1, 1]) for (const x of [3.03, 3.33, 8.05]) for (const z of [-1.08, 1.08]) {
      const q: Ring = [[e * x - 0.07, ROOF - 0.01], [e * x + 0.07, ROOF - 0.01], [e * x + 0.045, ROOF + 0.11], [e * x - 0.045, ROOF + 0.11]];
      m.sweep("eye", "z", q, z - 0.025, q, z + 0.025);
    }
  });
  m.scope("pantographs", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        const y = PANTO_Y, foot = ROOF - 0.01;
        // (the outer posts stand up past the frame) the hinge toward the cab, the knee toward the middle; the rear one raised
        singleArm(m, { xc: e * PANTO_X, roofY: ROOF, baseY: y, h: e, raised: e < 0, lower: 1.75, upper: 1.85, ownInsulators: true });
        m.scope("insulators", () => {
          for (const [x, z] of [[6.34, 0.5], [6.34, -0.5], [5.2, 0]] as const) {
            post(m, "panRed", [e * x, foot, z], [e * x, z === 0 ? y + 0.01 : 4.46, z], 0.085, z === 0 ? 3 : 4);
          }
        });
        m.scope("arrester", () => {
          // the tall grey column with its red cap, on a red bracket
          const x = e * 7.25, z = -0.5;
          block(m, "panRed", x - 0.2, x + 0.2, foot, ROOF + 0.07, z - 0.09, z + 0.09);
          post(m, "arrester", [x, ROOF + 0.06, z], [x, 4.6, z], 0.075, 5);
          m.prism("panRed", ngon(8, 0.055, 0, x, z), 4.58, 4.68);
          for (const [a, b] of [[[x, 4.65, z], [x - e * 0.3, 4.5, z + 0.05]], [[x - e * 0.3, 4.5, z + 0.05], [e * 6.55, 4.47, -0.46]], [[e * 6.55, 4.47, -0.46], [e * 6.34, 4.44, -0.5]]] as ReadonlyArray<readonly [Vec3, Vec3]>) m.rod("eye", a, b, 0.017, 5);
        });
        m.scope("cable housing", () => {
          // the red box, tall at the roof's edge and falling toward the middle, its bushing leaning inward out of the slope
          const X0 = e * 6.72, X1 = e * 7.4, t0 = e * 6.86, t1 = e * 7.26;
          const o0: Vec3 = [X0, foot, 0.98], o1: Vec3 = [X1, foot, 0.98], i0: Vec3 = [X0, foot, 0.4], i1: Vec3 = [X1, foot, 0.4];
          const h0: Vec3 = [t0, 4.42, 0.88], h1: Vec3 = [t1, 4.42, 0.88], l0: Vec3 = [t0, 4.13, 0.42], l1: Vec3 = [t1, 4.13, 0.42];
          poly(m, "panRed", [o0, o1, h1, h0], [0, 0.2, 1]);
          poly(m, "panRed", [h0, h1, l1, l0], [0, 1, -0.6]);
          poly(m, "panRed", [l0, l1, i1, i0], [0, 0.2, -1]);
          poly(m, "panRed", [o0, h0, l0, i0], [-e, 0.3, 0]);
          poly(m, "panRed", [o1, h1, l1, i1], [e, 0.3, 0]);
          const x = e * 7.06;
          post(m, "panRed", [x, 4.27, 0.66], [x, 4.58, 0.47], 0.08, 4);
          m.rod("panRed", [x, 4.56, 0.48], [x, 4.65, 0.43], 0.05, 6);
          m.rod("eye", [x, 4.62, 0.44], [e * 6.62, 4.42, 0.45], 0.02, 5);
          m.rod("eye", [e * 6.62, 4.42, 0.45], [e * 6.34, 4.44, 0.5], 0.02, 4);
        });
        m.scope("cables", () => {
          // the two white cables arching down from the frame's inner end
          for (const s of [-1, 1]) {
            const p: Vec3[] = [[e * 5.18, y + 0.03, s * 0.4], [e * 4.95, y + 0.09, s * 0.52], [e * 4.66, y - 0.04, s * 0.64], [e * 4.57, foot, s * 0.68]];
            for (let i = 1; i < p.length; i++) m.rod("cable", p[i - 1]!, p[i]!, 0.017, 4);
          }
        });
      });
  });
}

// --- the locomotive ---------------------------------------------------------------------------------------------

/** Everything of one cab end, drawn at +x. */
function cab(m: MeshBuilder): void {
  m.scope("shell", () => cabShell(m));
  m.scope("lamp panel", () => lampPanel(m));
  m.scope("apron marks", () => apronMarks(m));
  m.scope("windscreens", () => windscreens(m));
  m.scope("headlight", () => headlight(m));
  m.scope("horns", () => horns(m));
  m.scope("lower end", () => hxd3dFront(m));
}

/** The HXD3D in the red and maroon production livery as HXD3D 0080. */
export function crHxd3dBody(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => shell(m));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideItems(m, s));
  m.scope("front cab", () => cab(m));
  m.scope("rear cab", () => m.turned(0, () => cab(m)));
  m.scope("roof equipment", () => roofEquipment(m));
  m.scope("underframe", () => hxd3dUnderframe(m));
  return m;
}

// --- the distant model ---------------------------------------------------------------------------------------------

/** This body's tables for the box locomotive kit's distant model. */
export function hxd3dSpec(): LocoSpec {
  const y0 = HXD3D_SKIRT_Y;
  return {
    palette: { ...PALETTE, underframe: c("#4a4642", 0.7) },
    y0,
    tip: [[y0, 10.95], [BELT, 10.977], [BROW, 10.29], [3.86, 9.87], [ROOF, 8.3]],
    hw: [[y0, W], [EAVE, W], [ROOF, FW]],
    endPlan: (_y, w) => [[0, 0], [w * 0.83, 0.02], [w, 0.42]],
    corner: "side",
    side: [[y0, SKIRT, "skirt"], [SKIRT, EAVE, "red"], [EAVE, 9, "redRoof"]],
    end: [[y0, SKIRT, "skirt"], [SKIRT, BELT, "red"], [BELT, BROW, "maroon"], [BROW, 9, "redRoof"]],
    roof: "deck",
    buffers: HXD3D_HALF,
    beam: HXD3D_APRON[1],
    centreCoupler: HXD3D_COUPLER_Y,
    frame: { y0: 0.5, y1: y0, half: 10.7, hw: 1.25, mat: "gearDark" },
    bogies: [-1, 1].map((e) => ({ xc: e * HXD3D_PIVOT, axles: HXD3D_AXLES.map((a) => e * a), wheelR: HXD3D_WHEEL_R, frameTop: 0.95 })),
    sideItems: [{ kind: "window", name: "cab window", x: [9.272, 9.765], y: [2.656, 3.24], mirror: true }],
    endItems: [
      { kind: "window", name: "windscreen left", z: [SCREEN.z0, SCREEN.z1[0]], y: SCREEN.y },
      { kind: "window", name: "windscreen right", z: [-SCREEN.z1[0], -SCREEN.z0], y: SCREEN.y },
    ],
    roofItems: [],
    underItems: [[-1.75, 1.75, 0.33, y0, 1.35]],
    number: HXD3D_NUMBER,
  };
}

/** The same locomotive for distant views (docs/models/lod.md): the kit's, with the maroon wedges on the sides. */
export function crHxd3dBodyLod(): MeshBuilder {
  const m = boxLocoLod(hxd3dSpec(), 88);
  m.scope("wedges", () => {
    for (const s of [1, -1])
      for (const [e, h] of [[1, HXD3D_WEDGE_HEAD.front], [-1, HXD3D_WEDGE_HEAD.rear]] as const) {
        const p = (x: number, y: number): Vec3 => [e * x, y, s * (W + 0.012)];
        poly(m, "maroon", [p(h, EAVE), p(WEDGE_FOOT[0], WEDGE_FOOT[1]), p(10.5, 2.36), p(9.85, EAVE)], [0, 0, s]);
      }
  });
  return m;
}
