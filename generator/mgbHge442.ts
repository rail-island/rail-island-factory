// The metre-gauge rack and adhesion Bo'Bo' HGe 4/4 II of the Furka-Oberalp, now the Matterhorn Gotthard Bahn
// (proc-vehicle-mgb-hge442, SLM and BBC / ABB, 1985-90), as FO 105 in the red with the striped FO sign.
// Measured on the maker's dimensioned drawing of FO 106 (59.4 px/m) and checked on two photographs of FO 105;
// what stands under the floor and on the roof on BVZ 1, BVZ 4 and SBB 101 962 (assets/mgb-hge442/SOURCES.md).
//
// The engine is the same turned by 180 degrees: the right side and the +X end are drawn once and turned
// (`both`). A side is read in x (its cab door at -x, the reader's left), an end in `lat`, the reader's right
// seen from ahead. Metres, +X forward, +Y up, +Z right, the rail's top at 0.
//
// Drawing: 14.776 over the couplers, body 13.876 by 2.683, cab roof 3.379, pivots 7.36 apart, wheelbase 2.98,
// wheels 0.943. Read off it: the end upright from 1.34 to 1.60, leaning back to 6.50 at the eave (3.17) and to
// 6.84 at the foot (0.61); ribs every 0.176 from 1.375; roof fins to 3.64 with a sunk middle between them.
// The body keeps its real width on the game's standard-gauge wheelsets; the rack pinions are not drawn.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { KIT_PALETTE, c, lerpTable, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import { letters } from "./letters.ts";
import { locoLod } from "./lodLocos.ts";

type Pt = readonly [number, number];

/** The running number the model carries (the Commons photographs' unit). */
export const HGE442_NUMBER = "105";
/** Half the length over the couplers, the bogies' pivots, half their wheelbase, the wheels. */
export const HGE442_HALF = 14.776 / 2, HGE442_PIVOT = 3.68, HGE442_BASE = 1.49, HGE442_WHEEL = 0.4715;
/** Half the body's width, its foot at the ends, the red's lower edge, the eave, the cab roof and the fins. */
export const HGE442_W = 2.683 / 2;
export const HGE442_Y = { foot: 0.61, grey: 1.0, floor: 0.905, band: 1.6, eave: 3.17, roof: 3.379, fin: 3.643 } as const;
/** The headlamps: a black housing, the clear lens inside, the red one outside; from the middle outwards. */
export const HGE442_LAMP = { lat: [0.725, 1.115], y: [1.345, 1.605], split: 0.965 } as const;
/** The plough: its foot and top, how far it reaches ahead, its half width, where the wings end, their drop to the low middle. */
export const HGE442_PLOUGH = { y: [0.12, 0.59], x: 7.02, w: 1.253, wing: 1.215, gap: [0.33, 0.62], low: 0.33 } as const;

const W = HGE442_W, Y = HGE442_Y;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  paint: c("#cc1426", 0.42), seam: c("#8e0f1b", 0.6), ribShade: c("#9d0f1d", 0.6), white: c("#f2f2ee", 0.5),
  grey: c("#6a7076", 0.6), greyDark: c("#44484d", 0.75), plough: c("#5a6066", 0.65), black: c("#1d1e20", 0.75),
  roof: c("#a3a5a6", 0.6), roofPan: c("#7d7e7f", 0.85), fin: c("#8d8984", 0.7), panelRim: c("#6e665f", 0.8), mesh: c("#4d433c", 0.9), meshRib: c("#72685f", 0.85),
  silver: { color: "#c9cccd", metallic: 0.35, roughness: 0.4 }, tread: c("#b9b5a4", 0.7), coupler: c("#53565a", 0.6), hose: c("#232426", 0.9),
  bogie: c("#3a3d41", 0.8), bogieLight: c("#565a5f", 0.75), tyre: { color: "#505256", metallic: 0.25, roughness: 0.55 }, web: c("#35332f", 0.85), tank: c("#7a7f83", 0.6),
  gold: c("#c99a2b", 0.5), box: c("#b3b5b4", 0.6), pantograph: { color: "#3f4246", metallic: 0.2, roughness: 0.6 }, insulator: c("#5d3a2f", 0.45),
};

function both(m: MeshBuilder, names: readonly [string, string], fn: () => void): void {
  m.scope(names[0], fn);
  m.scope(names[1], () => m.turned(0, fn));
}
/** Fans of convex polygons. */
const fan = (...q: Vec3[][]): Vec3[] => q.flatMap((p) => p.slice(2).flatMap((_, i) => [p[0]!, p[i + 1]!, p[i + 2]!]));
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n, i === 1 || i === pts.length - 1);
}

// --- the shell --------------------------------------------------------------------------------

/** The end's centre line: how far ahead it stands by height. */
const TIP: Pt[] = [[Y.foot, 6.838], [Y.grey, 6.885], [1.34, 6.938], [Y.band, 6.938], [Y.eave, 6.504], [3.3, 6.468], [3.36, 6.4], [Y.roof, 6.28]];
export const hge442Tip = (y: number): number => lerpTable(TIP, y);
/** The cab roof's and the fins' common outer slope. */
const FIN_TOP = 1.06, FIN_IN = 0.92, FIN_FOOT = 0.8;
const slopeZ = (y: number): number => W - ((W - FIN_TOP) * (y - Y.eave)) / (Y.fin - Y.eave);
/** The rounded corners' radius: 0.17 up to the eave, softer over the roof's edge. */
const radius = (y: number): number => (y <= Y.eave ? 0.17 : 0.17 + ((y - Y.eave) / (Y.roof - Y.eave)) * 0.12);
const ARC = 4;
/** The end's plan at one height, from the right wall round its corner to the middle: [x, z]. */
function plan(y: number): Pt[] {
  const r = radius(y), x = hge442Tip(y), w = y <= Y.eave ? W : slopeZ(y);
  return Array.from({ length: ARC + 1 }, (_, i): Pt => { const a = (i / ARC) * (Math.PI / 2); return [x - r + r * Math.sin(a), w - r + r * Math.cos(a)]; });
}
/** Where the wall ends and the corner begins. */
const wallX = (y: number): number => hge442Tip(y) - radius(y);

/** The grey wall's lower edge between the end boxes, drawn from the -x end to the middle: the brackets take the traction rods. */
const SKIRT: Pt[] = [[-5.628, 0.788], [-3.08, 0.788], [-2.925, 0.23], [-2.805, 0.23], [-2.67, 0.788], [-2.45, 0.8], [-2.2, Y.floor]];
const BOX_X = 5.754, BOX_TOP = 5.545;

function sideShell(m: MeshBuilder): void {
  const n: Vec3 = [0, 0, 1];
  const band = (mat: string, y0: number, y1: number): void => m.facets(mat, fan([[-wallX(y0), y0, W], [wallX(y0), y0, W], [wallX(y1), y1, W], [-wallX(y1), y1, W]]), n);
  band("grey", Y.floor, Y.grey);
  band("paint", Y.grey, 1.34);
  band("paint", 1.34, Y.band);
  band("paint", Y.band, Y.eave);
  m.scope("skirt", () => {
    for (const e of [-1, 1]) {
      m.facets("grey", fan([[e * wallX(Y.foot), Y.foot, W], [e * BOX_X, Y.foot, W], [e * BOX_TOP, Y.floor, W], [e * wallX(Y.floor), Y.floor, W]]), n);
      const outer: Vec3[] = [], inner: Vec3[] = [], T = 0.07;
      for (let i = 1; i < SKIRT.length; i++) {
        const [a, b] = [SKIRT[i - 1]!, SKIRT[i]!], a1 = i === 1 ? -BOX_TOP : a[0];
        const q = (z: number): Vec3[] => { const p: Vec3[] = [[-e * a[0], a[1], z], [-e * b[0], b[1], z]]; if (b[1] < Y.floor) p.push([-e * b[0], Y.floor, z]); p.push([-e * a1, Y.floor, z]); return p; };
        outer.push(...fan(q(W)));
        inner.push(...fan(q(W - T)));
        const d: Pt = [b[1] - a[1], b[0] - a[0]];
        m.facets("greyDark", fan([[-e * a[0], a[1], W], [-e * b[0], b[1], W], [-e * b[0], b[1], W - T], [-e * a[0], a[1], W - T]]), [-e * d[0], -d[1], 0]);
      }
      m.facets("grey", outer, n);
      m.facets("greyDark", inner, [0, 0, -1]);
    }
  });
  m.scope("roof slope", () => {
    const ys = TIP.map((p) => p[0]).filter((y) => y >= Y.eave);
    for (let i = 1; i < ys.length; i++) {
      const [a, b] = [ys[i - 1]!, ys[i]!];
      m.facets("roof", fan([[-wallX(a), a, slopeZ(a)], [wallX(a), a, slopeZ(a)], [wallX(b), b, slopeZ(b)], [-wallX(b), b, slopeZ(b)]]), SLOPE_N);
    }
  });
}

/** The +X end's skin: the flat face and its rounded corners from the foot to the roof's edge, and the box's back under the floor. */
function endShell(m: MeshBuilder): void {
  const ys = [...new Set([...TIP.map((p) => p[0]), Y.floor])].sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) {
    const [y0, y1] = [ys[i - 1]!, ys[i]!], [lo, hi] = [plan(y0), plan(y1)];
    const mat = y1 <= Y.grey ? "grey" : y1 <= Y.eave ? "paint" : "roof";
    for (const s of [-1, 1])
      for (let k = 1; k <= ARC; k++) {
        const v = (p: Pt, y: number): Vec3 => [p[0], y, s * p[1]], a = ((k - 0.5) / ARC) * (Math.PI / 2);
        m.facets(mat, fan([v(lo[k - 1]!, y0), v(lo[k]!, y0), v(hi[k]!, y1), v(hi[k - 1]!, y1)]), [Math.sin(a), 0, s * Math.cos(a)]);
      }
    const [a, b] = [lo[ARC]!, hi[ARC]!];
    m.facets(mat, fan([[a[0], y0, -a[1]], [a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], y1, -b[1]]]), [1, 0, 0]);
  }
  m.scope("box under the cab", () => {
    m.facets("greyDark", fan([[BOX_X, Y.foot, -W], [BOX_X, Y.foot, W], [BOX_TOP, Y.floor, W], [BOX_TOP, Y.floor, -W]]), [-1, -0.7, 0]);
    const f = plan(Y.foot);
    m.cap("greyDark", [[BOX_X, W], ...f.map((p): [number, number] => [...p]), ...[...f].reverse().map(([x, z]): [number, number] => [x, -z]), [BOX_X, -W]], Y.foot, false);
  });
}

// --- the side ---------------------------------------------------------------------------------

const OUT: Vec3 = [0, 0, 1];
const onSide: Place = (x, y, d) => [x, y, W + d];
const SLOPE_L = Math.hypot(W - FIN_TOP, Y.fin - Y.eave);
const SLOPE_N: Vec3 = [0, (W - FIN_TOP) / SLOPE_L, (Y.fin - Y.eave) / SLOPE_L];
/** The roof's outer slope: t up it from the eave. */
const onSlope: Place = (x, t, d) => [x, Y.eave + SLOPE_N[2] * t + SLOPE_N[1] * d, W - SLOPE_N[1] * t + SLOPE_N[2] * d];

/** The pressed ribs' heights, their stretch along the side, and the white bars' height between them. */
export const HGE442_RIBS: readonly number[] = Array.from({ length: 10 }, (_, i) => 1.377 + i * 0.1756);
const RIB_X = [-3.867, 4.482] as const, RIB_H = 0.034;

/** A rib: its upper face slopes out to a ledge that throws the shadow under it. */
function rib(m: MeshBuilder, y: number): void {
  const [a, b] = RIB_X, d = 0.03, P = (x: number, v: number, o: number): Vec3 => [x, v, W + o];
  m.facets("paint", fan([P(a, y + RIB_H, 0), P(b, y + RIB_H, 0), P(b, y - 0.012, d), P(a, y - 0.012, d)]), [0, 0.5, 1]);
  m.facets("ribShade", fan([P(a, y - RIB_H, 0), P(b, y - RIB_H, 0), P(b, y - 0.012, d), P(a, y - 0.012, d)]), [0, -1, 0.7]);
  for (const [x, k] of [[a, -1], [b, 1]] as const) m.facets("paint", [P(x, y - RIB_H, 0), P(x, y - 0.012, d), P(x, y + RIB_H, 0)], [k, 0, 0]);
}

/** The FO sign: seven bars a letter in the flats between the ribs. */
export const HGE442_SIGN = { f: [0.026, 1.533], short: 0.64, o: [1.82, 3.336], hole: [2.439, 2.713] } as const;
function sign(m: MeshBuilder): void {
  const S = HGE442_SIGN, bars: Ring[] = [];
  for (let row = 0; row < 7; row++) {
    const y1 = HGE442_RIBS[8 - row]! - RIB_H - 0.004, y0 = HGE442_RIBS[7 - row]! + RIB_H + 0.004;
    bars.push(rect(S.f[0], y0, row === 2 || row >= 5 ? S.short : S.f[1], y1));
    if (row >= 2 && row <= 4) bars.push(rect(S.o[0], y0, S.hole[0], y1), rect(S.hole[1], y0, S.o[1], y1));
    else bars.push(rect(S.o[0], y0, S.o[1], y1));
  }
  surfaceDecal(m, "white", onSide, OUT, bars, 0.005);
}

const outline = (x0: number, x1: number, y0: number, y1: number, t: number): Ring[] => [rect(x0, y0, x1, y0 + t), rect(x0, y1 - t, x1, y1), rect(x0, y0 + t, x0 + t, y1 - t), rect(x1 - t, y0 + t, x1, y1 - t)];
const FIGURES = { width: 0.58, weight: 0.165, gap: 0.17 } as const;
/** The running number in its bold narrow figures, `mid` its middle, read toward +u (`flip`: toward -u). */
function figures(m: MeshBuilder, at: Place, n: Vec3, mid: number, y: number, h: number, flip: boolean): void {
  const w = 0.6 * FIGURES.width + 2 * 0.8 * FIGURES.width + 2 * FIGURES.gap;
  const inset = (FIGURES.weight * h) / 2;
  const t = letters(HGE442_NUMBER, mid + (flip ? 1 : -1) * (w * h) / 2, y - h / 2 + inset, h - 2 * inset, flip, FIGURES);
  m.facets("white", t.map(([u, v]) => at(u, v, 0.006)), n);
}

function cabWindow(m: MeshBuilder, k: number): void {
  // k: -1 the cab by the door, 1 the other; the mirror folds back over the pane's front edge
  const X = (a: number, b: number): [number, number] => (k < 0 ? [-b, -a] : [a, b]);
  m.scope("frame", () => {
    surfacePanel(m, "black", onSide, OUT, roundRect(...X(5.3, 6.35), 2.145, 2.965, 0.1, 2), -0.004, 0.014);
    surfacePanel(m, "silver", onSide, OUT, roundRect(...X(5.325, 6.325), 2.17, 2.94, 0.085, 2), 0.01, 0.02);
  });
  m.scope("pane", () => surfacePanel(m, "glass", onSide, OUT, roundRect(...X(5.355, 6.295), 2.2, 2.91, 0.065, 2), 0.014, 0.024));
  surfaceDecal(m, "silver", onSide, OUT, [rect(...([X(5.825, 5.86)[0], 2.2, X(5.825, 5.86)[1], 2.91] as const))], 0.028);
  m.scope("mirror", () => {
    const [a, b] = X(6.05, 6.31);
    sweepZ(m, "paint", roundRect(a, b, 2.225, 2.9, 0.06, 2), [W + 0.05, W + 0.1]);
    m.rod("paint", [k * 6.38, 1.95, W + 0.05], [k * 6.38, 3.0, W + 0.05], 0.02, 6);
    for (const y of [2.36, 2.73]) block(m, "paint", ...X(6.28, 6.39), y - 0.018, y + 0.018, W + 0.04, W + 0.095);
    block(m, "paint", ...X(6.34, 6.42), 2.94, 3.0, W - 0.004, W + 0.07);
    // the drive's box under it, its face folded
    const [c0, c1] = X(6.1, 6.5), f = k < 0 ? 0.25 : 0.75, xm = c0 + (c1 - c0) * f;
    const q = (y: number): Vec3[] => [[c0, y, W - 0.004], [xm - 0.07, y, W + 0.11], [xm + 0.07, y, W + 0.11], [c1, y, W - 0.004]];
    const [lo, hi] = [q(1.735), q(1.98)];
    for (let i = 1; i < 4; i++) m.facets("paint", fan([lo[i - 1]!, lo[i]!, hi[i]!, hi[i - 1]!]), [i === 1 ? -1 : i === 3 ? 1 : 0, 0, 1.5]);
    m.facets("paint", fan(hi), [0, 1, 0]);
    m.facets("ribShade", fan(lo), [0, -1, 0]);
  });
}

function sideFittings(m: MeshBuilder): void {
  const decal = (mat: string, q: readonly Ring[], d = 0.004): void => surfaceDecal(m, mat, onSide, OUT, q, d);
  m.scope("ribs", () => { for (const y of HGE442_RIBS) rib(m, y); });
  m.scope("sign", () => sign(m));
  m.scope("cab window by the door", () => cabWindow(m, -1));
  m.scope("cab window", () => cabWindow(m, 1));
  m.scope("number", () => figures(m, onSide, OUT, -5.71, 1.86, 0.245, false));
  m.scope("cab door", () => {
    // its rounded outline is a seam in the wall
    const o = roundRect(-4.53, -4.02, 1.3, 3.055, 0.09, 3), i = roundRect(-4.518, -4.032, 1.312, 3.043, 0.08, 3);
    decal("seam", o.map((p, k): Ring => { const j = (k + 1) % o.length; return [p, o[j]!, i[j]!, i[k]!]; }));
    surfacePanel(m, "black", onSide, OUT, roundRect(-4.445, -4.085, 1.43, 2.945, 0.13, 3), -0.004, 0.012);
    m.scope("pane", () => surfacePanel(m, "glass", onSide, OUT, roundRect(-4.41, -4.12, 1.465, 2.91, 0.1, 3), 0.008, 0.017));
    pipe(m, "paint", [onSide(-4.47, 1.87, 0), onSide(-4.43, 1.89, 0.06), onSide(-4.43, 2.32, 0.06), onSide(-4.47, 2.34, 0)], 0.017, 5);
    for (const x of [-4.585, -3.972]) {
      pipe(m, "silver", [onSide(x, 1.09, 0), onSide(x, 1.13, 0.06), onSide(x, 2.83, 0.06), onSide(x, 2.87, 0)], 0.016, 5);
      for (const y of [1.09, 2.87]) surfacePanel(m, "silver", onSide, OUT, rect(x - 0.03, y - 0.03, x + 0.03, y + 0.03), -0.004, 0.008);
    }
    // the ribbed sill, and the step let into the wall under it
    surfacePanel(m, "tread", onSide, OUT, rect(-4.49, 1.13, -4.06, 1.27), -0.004, 0.035);
    surfaceDecal(m, "greyDark", onSide, OUT, Array.from({ length: 6 }, (_, k) => rect(-4.455 + k * 0.067, 1.155, -4.43 + k * 0.067, 1.245)), 0.039);
    decal("black", [rect(-4.48, 0.95, -4.07, 1.085)]);
    surfacePanel(m, "tread", onSide, OUT, rect(-4.48, 0.95, -4.07, 0.98), 0, 0.03);
  });
  m.scope("steps", () => {
    for (const x of [-4.53, -4.06]) block(m, "tread", x - 0.02, x + 0.02, 0.2, 0.83, W - 0.11, W - 0.03);
    for (const y of [0.21, 0.5]) block(m, "tread", -4.51, -4.08, y, y + 0.035, W - 0.3, W - 0.04);
  });
  m.scope("lids and plates", () => {
    for (const k of [-1, 1]) {
      const x = k * 5.96, o = ngon(12, 0.165, 0, x, 1.1), i = ngon(12, 0.148, 0, x, 1.1);
      surfacePanel(m, "paint", onSide, OUT, i, -0.004, 0.02);
      decal("seam", o.map((p, j): Ring => { const q = (j + 1) % 12; return [p, o[q]!, i[q]!, i[j]!]; }));
      surfaceDecal(m, "seam", onSide, OUT, [[[x - 0.03, 1.09], [x + 0.03, 1.09], [x, 1.16]]], 0.024);
      surfacePanel(m, "greyDark", onSide, OUT, rect(x - 0.1, 0.915, x + 0.1, 0.945), -0.004, 0.03);
      // the maker's plates over the brackets, a lifting eye beside them
      surfacePanel(m, "silver", onSide, OUT, rect(k * 2.98 - 0.17, 0.835, k * 2.98 + 0.17, 0.95), -0.004, 0.012);
      surfaceDecal(m, "greyDark", onSide, OUT, [rect(k * 2.98 - 0.15, 0.853, k * 2.98 - 0.01, 0.932), rect(k * 2.98 + 0.01, 0.853, k * 2.98 + 0.15, 0.932)], 0.016);
      m.rod("grey", onSide(k * 3.52, 0.93, 0.02), onSide(k * 3.5, 0.68, 0.03), 0.02, 5);
      surfacePanel(m, "paint", onSide, OUT, rect(k * 3.52 - 0.04, 1.05, k * 3.52 + 0.04, 1.13), -0.004, 0.03);
    }
    // the weight table, the works' table and the little plate over the number
    decal("white", [...outline(-6.46, -6.24, 1.1, 1.24, 0.008), rect(-6.44, 1.166, -6.26, 1.174), rect(-6.41, 1.19, -6.29, 1.215), rect(-6.42, 1.125, -6.28, 1.15), rect(-6.21, 1.19, -6.11, 1.215), rect(-6.21, 1.125, -6.1, 1.15)]);
    decal("white", [...outline(-5.73, -5.47, 1.13, 1.25, 0.008), rect(-5.722, 1.186, -5.478, 1.194), rect(-5.67, 1.205, -5.5, 1.228)]);
    for (const x of [-5.34, 5.37]) decal("white", outline(x - 0.028, x + 0.028, 1.965, 2.06, 0.01));
    // the painted name ahead of the other cab, too small to read
    decal("white", [rect(4.72, 2.63, 4.74, 2.72), ...[4.76, 4.81, 4.86, 4.91].map((x) => rect(x, 2.63, x + 0.035, 2.69))]);
  });
  m.scope("gutter", () => block(m, "greyDark", -4.86, 4.86, Y.eave - 0.012, Y.eave + 0.012, W - 0.02, W + 0.012));
}

// --- the roof's fins --------------------------------------------------------------------------

const FIN_X = [4.825, 4.76] as const;
/** The panels: a small one at either end, four long ones of two meshes each. */
export const HGE442_PANELS: ReadonlyArray<Pt> = [[-4.71, -4.37], [-4.26, -2.24], [-2.045, -0.045], [0.045, 2.045], [2.24, 4.26], [4.37, 4.71]];

function fins(m: MeshBuilder): void {
  const [x0, x1] = FIN_X, y0 = Y.roof, y1 = Y.fin;
  const lo = slopeZ(y0);
  m.facets("fin", fan([[-x0, y0, lo], [x0, y0, lo], [x1, y1, FIN_TOP], [-x1, y1, FIN_TOP]]), SLOPE_N);
  m.facets("fin", fan([[-x1, y1, FIN_TOP], [x1, y1, FIN_TOP], [x1, y1, FIN_IN], [-x1, y1, FIN_IN]]), [0, 1, 0]);
  m.facets("roofPan", fan([[-x0, y0, FIN_FOOT], [x0, y0, FIN_FOOT], [x1, y1, FIN_IN], [-x1, y1, FIN_IN]]), [0, 0.4, -1]);
  for (const e of [-1, 1]) m.facets("fin", fan([[e * x0, y0, FIN_FOOT], [e * x0, y0, lo], [e * x1, y1, FIN_TOP], [e * x1, y1, FIN_IN]]), [e, 0.25, 0]);
  m.scope("panels", () => {
    for (const [a, b] of HGE442_PANELS) {
      const long = b - a > 1, t0 = 0.12, t1 = 0.475;
      surfacePanel(m, "panelRim", onSlope, SLOPE_N, roundRect(a, b, t0, t1, 0.05, 2), -0.004, 0.018);
      const cells: Pt[] = long ? [[a + 0.045, (a + b) / 2 - 0.02], [(a + b) / 2 + 0.02, b - 0.045]] : [[a + 0.04, b - 0.04]];
      surfaceDecal(m, long ? "mesh" : "fin", onSlope, SLOPE_N, cells.map(([u, v]) => rect(u, t0 + 0.035, v, t1 - 0.035)), 0.022);
      if (long) surfaceDecal(m, "meshRib", onSlope, SLOPE_N, cells.flatMap(([u, v]) => [1, 2, 3].map((k) => { const x = u + ((v - u) * k) / 4; return rect(x - 0.005, t0 + 0.035, x + 0.005, t1 - 0.035); })), 0.025);
      // catches along both edges
      const n = long ? 5 : 1;
      for (const t of [t0, t1 - 0.02]) surfaceDecal(m, "black", onSlope, SLOPE_N, Array.from({ length: n }, (_, k) => { const x = a + ((b - a) * (k + 0.5)) / n; return rect(x - 0.03, t, x + 0.03, t + 0.022); }), 0.028);
    }
    // the joints between the three roof elements
    surfaceDecal(m, "greyDark", onSlope, SLOPE_N, [-2.17, -2.115, 2.1, 2.155].map((x) => rect(x, 0.02, x + 0.015, SLOPE_L - 0.005)), 0.004);
  });
}

// --- the end ----------------------------------------------------------------------------------

/** The end's surface from the kink up, and the whole end by height: `l` the reader's right. */
const RAKE_L = Math.hypot(Y.eave - Y.band, 6.938 - 6.504);
const RAKE_N: Vec3 = [(Y.eave - Y.band) / RAKE_L, (6.938 - 6.504) / RAKE_L, 0];
const onRake: Place = (l, y, d) => [hge442Tip(y) + RAKE_N[0] * d, y + RAKE_N[1] * d, -l];
const onFace: Place = (l, y, d) => [hge442Tip(y) + d, y, -l];
const AHEAD: Vec3 = [1, 0, 0];
/** The two panes: the driver's wide one at the reader's left; the second. */
export const HGE442_SCREENS: ReadonlyArray<Pt> = [[-1.13, 0.32], [0.41, 1.13]];

function endFittings(m: MeshBuilder): void {
  m.scope("windscreens", () => {
    for (const [i, [a, b]] of HGE442_SCREENS.entries())
      m.scope(i === 0 ? "wide pane" : "narrow pane", () => {
        surfacePanel(m, "silver", onRake, RAKE_N, roundRect(a, b, 2.15, 2.98, 0.13, 3), -0.004, 0.022);
        surfacePanel(m, "black", onRake, RAKE_N, roundRect(a + 0.045, b - 0.045, 2.195, 2.935, 0.09, 3), 0.012, 0.026);
        m.scope("pane", () => surfacePanel(m, "glass", onRake, RAKE_N, roundRect(a + 0.058, b - 0.058, 2.208, 2.922, 0.08, 3), 0.016, 0.031));
      });
  });
  m.scope("wipers", () => {
    const arm = (p: Pt, q: Pt, b0: Pt, b1: Pt): void => {
      m.rod("silver", onRake(p[0], p[1], 0.05), onRake(p[0] + (q[0] - p[0]) * 0.4, p[1] + (q[1] - p[1]) * 0.4, 0.065), 0.026, 6);
      m.rod("black", onRake(...p, 0.05), onRake(...q, 0.06), 0.013, 5);
      m.rod("black", onRake(...b0, 0.045), onRake(...b1, 0.045), 0.014, 4);
      surfacePanel(m, "paint", onRake, RAKE_N, ngon(6, 0.035, 0, p[0], p[1]), -0.004, 0.05);
    };
    arm([-0.62, 2.05], [-0.3, 2.225], [-0.52, 2.225], [0.16, 2.24]);
    arm([0.74, 2.05], [1.0, 2.48], [0.99, 2.3], [1.02, 2.86]);
  });
  m.scope("step rail", () => {
    const at = (l: number, d: number): Vec3 => onRake(l, 1.97, d);
    pipe(m, "paint", [at(-1.17, 0), at(-1.13, 0.06), at(1.13, 0.06), at(1.17, 0)], 0.018, 6);
    for (const l of [-0.55, 0, 0.55]) m.rod("paint", at(l, 0), at(l, 0.06), 0.013, 4, false);
  });
  m.scope("number", () => figures(m, onRake, RAKE_N, 0, 1.775, 0.245, false));
  m.scope("top lamp", () => {
    // a box on the roof's front edge, right in the middle
    block(m, "black", 6.2, 6.53, 3.155, 3.395, -0.2, 0.2);
    const at: Place = (l, y, d) => [6.53 + d, y, -l];
    surfaceDecal(m, "silver", at, AHEAD, [roundRect(-0.165, 0.165, 3.185, 3.365, 0.04, 2)], 0.004);
    surfaceDecal(m, "lampHead", at, AHEAD, [roundRect(-0.15, 0.15, 3.2, 3.35, 0.03, 2)], 0.009);
  });
  m.scope("lamps", () => {
    const { lat: [a, b], y: [y0, y1], split } = HGE442_LAMP;
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const X = (u: number, v: number): [number, number] => (s > 0 ? [u, v] : [-v, -u]);
        surfacePanel(m, "paint", onFace, AHEAD, roundRect(...X(a - 0.02, b + 0.02), y0 - 0.02, y1 + 0.02, 0.05, 2), -0.03, 0.045);
        surfacePanel(m, "black", onFace, AHEAD, roundRect(...X(a, b), y0, y1, 0.045, 2), 0.02, 0.085);
        surfaceDecal(m, "silver", onFace, AHEAD, [rect(...pair(X(a + 0.03, split - 0.004), y0 + 0.032, y1 - 0.032))], 0.088);
        surfaceDecal(m, "lampHead", onFace, AHEAD, [rect(...pair(X(a + 0.045, split - 0.016), y0 + 0.045, y1 - 0.045))], 0.092);
        surfaceDecal(m, "lampRed", onFace, AHEAD, [rect(...pair(X(split + 0.008, b - 0.03), y0 + 0.035, y1 - 0.035))], 0.09);
        for (const y of [y0 + 0.07, y1 - 0.07]) block(m, "silver", hge442Tip(y) + 0.03, hge442Tip(y) + 0.06, y - 0.015, y + 0.015, ...side(-s, b + 0.015, b + 0.045));
      });
  });
  const at = (l: number, y: number, d: number): Vec3 => onFace(l, y, d);
  m.scope("jumper cable", () => {
    // a plug under the wide pane, its cable hanging in a loop round the lamp to the socket under it
    m.rod("paint", at(-0.72, 1.92, 0.04), at(-0.76, 1.8, 0.1), 0.05, 8);
    m.rod("silver", at(-0.76, 1.8, 0.1), at(-0.8, 1.68, 0.14), 0.042, 8);
    pipe(m, "hose", [at(-0.8, 1.7, 0.14), at(-0.88, 1.52, 0.2), at(-1.05, 1.32, 0.22), at(-1.13, 1.14, 0.22), at(-1.08, 1.02, 0.2), at(-0.92, 1.0, 0.17), at(-0.74, 1.1, 0.12), at(-0.66, 1.2, 0.08)], 0.026);
    m.rod("paint", at(-0.7, 1.16, 0.1), at(-0.58, 1.3, 0.02), 0.042, 7);
  });
  m.scope("sockets", () => {
    surfacePanel(m, "paint", onRake, RAKE_N, rect(-0.5, 1.66, -0.33, 1.79), -0.004, 0.09);
    pipe(m, "paint", [at(-0.48, 1.68, 0.08), at(-0.53, 1.45, 0.1), at(-0.52, 1.25, 0.08), at(-0.45, 1.14, 0.03)], 0.012, 4);
    // the round multiple-unit socket on its flange, a red cable hanging under it
    m.sweep("ribShade", "x", ngon(12, 0.15, 0, 0.27, 1.5), 6.9, ngon(12, 0.15, 0, 0.27, 1.5), 6.97);
    m.sweep("paint", "x", ngon(12, 0.115, 0, 0.27, 1.5), 6.97, ngon(12, 0.085, 0, 0.27, 1.5), 7.07);
    block(m, "paint", 6.94, 7.06, 1.6, 1.66, 0.21, 0.33);
    pipe(m, "paint", [at(-0.39, 1.42, 0.08), at(-0.33, 1.27, 0.11), at(-0.24, 1.25, 0.11), at(-0.15, 1.36, 0.06)], 0.013, 4);
    m.rod("silver", at(0.22, 1.53, 0.02), at(0.19, 1.42, 0.07), 0.018, 5);
    m.rod("paint", at(0.23, 1.55, 0.02), at(0.2, 1.4, 0.03), 0.013, 4);
    surfacePanel(m, "white", onFace, AHEAD, roundRect(0.36, 0.46, 1.43, 1.57, 0.02, 2), -0.004, 0.07, [], [Y.band]);
  });
  m.scope("air hoses", () => {
    // two pairs: a red cock on the wall, the hose hanging to its holder over the coupling
    const hose = (l0: number, l1: number, y: number, r: number): void => {
      block(m, "paint", 6.9, 7.03, y - 0.04, y + 0.05, -l0 - 0.045, -l0 + 0.045);
      m.rod("silver", at(l0 - 0.02, y + 0.08, 0.11), at(l0 + 0.1, y + 0.085, 0.12), 0.012, 4);
      pipe(m, "hose", [at(l0, y, 0.08), at((l0 * 2 + l1) / 3, y - 0.1, 0.17), at(l1, y - 0.3, 0.2), at(l1, y - 0.44, 0.17), at(l1 + (l1 > 0 ? -0.05 : 0.07), y - 0.54, 0.08)], r, 4);
    };
    hose(-0.57, -0.68, 1.31, 0.032);
    hose(-0.42, -0.5, 1.18, 0.027);
    hose(0.6, 0.5, 1.34, 0.032);
    hose(0.63, 0.61, 1.17, 0.027);
    block(m, "greyDark", 6.8, 7.0, 0.745, 0.765, 0.38, 0.72);
    block(m, "greyDark", 6.8, 7.0, 0.745, 0.765, -0.66, -0.42);
  });
  m.scope("heating socket", () => {
    // two upright red plugs and the grey clip box under the right lamp
    for (const [l, r, y0] of [[0.8, 0.045, 1.04], [0.92, 0.04, 0.98]] as const) { m.rod("paint", at(l, y0, 0.07), at(l + 0.01, 1.31, 0.05), r, 8); block(m, "paint", 6.85, 6.98, 1.16, 1.21, -l - 0.03, -l + 0.03); }
    m.rod("silver", at(0.79, 1.0, 0.075), at(0.8, 1.05, 0.07), 0.05, 8);
    pipe(m, "paint", [at(0.92, 1.0, 0.07), at(0.94, 0.93, 0.05), at(0.94, 0.93, -0.02)], 0.035, 6);
    block(m, "silver", 6.85, 7.0, 1.02, 1.13, -1.1, -1.0);
    block(m, "greyDark", 6.88, 6.98, 1.16, 1.27, -1.09, -1.0);
  });
  m.scope("coupler", () => coupler(m));
  m.scope("plough", () => plough(m));
}
/** A rectangle's arguments from its span and its heights. */
const pair = (x: readonly [number, number], y0: number, y1: number): [number, number, number, number] => [x[0], y0, x[1], y1];

/** The centre buffer's wide plate, notched at both sides, a hook at the reader's left, the screw coupling at the right. */
function coupler(m: MeshBuilder): void {
  surfaceDecal(m, "black", onFace, [1, -0.1, 0], [[[-0.56, 0.615], [0.56, 0.615], [0.52, 0.74], [0.42, 0.88], [-0.42, 0.88], [-0.52, 0.74]]], 0.004);
  // the pocket's hood over it, three ribs running up into the red
  m.facets("grey", fan([[6.86, 0.9, -0.36], [6.86, 0.9, 0.36], [7.02, 0.84, 0.36], [7.02, 0.84, -0.36]]), [0.3, 1, 0]);
  m.facets("grey", fan([[7.02, 0.84, -0.36], [7.02, 0.84, 0.36], [6.98, 0.62, 0.22], [6.98, 0.62, -0.22]]), [1, -0.2, 0]);
  for (const s of [-1, 1]) m.facets("greyDark", fan([[6.84, 0.9, s * 0.36], [7.02, 0.84, s * 0.36], [6.98, 0.62, s * 0.22], [6.8, 0.62, s * 0.22]]), [0, -0.2, s]);
  for (const z of [-0.33, 0, 0.33]) { block(m, "grey", 6.84, 6.955, 0.86, Y.grey, z - 0.05, z + 0.05); block(m, "paint", 6.84, 6.955, Y.grey, 1.09, z - 0.05, z + 0.05); }
  // the pocket's dark cheeks, on brackets from the wall
  block(m, "black", 6.7, 7.1, 0.44, 0.63, -0.3, 0.3);
  for (const s of [-1, 1]) sweepZ(m, "coupler", [[6.8, 0.5], [7.1, 0.52], [7.14, 0.66], [7.08, 0.8], [6.8, 0.92]], side(s, 0.4, 0.45));
  block(m, "coupler", 6.95, 7.33, 0.59, 0.73, -0.1, 0.1);
  m.scope("buffer plate", () => {
    const X0 = HGE442_HALF - 0.055, X1 = HGE442_HALF, Yc = 0.66;
    // an H on its side: two flanges and the web between them
    const parts: Array<readonly [number, number, number, number]> = [[-0.31, 0.055, 0.31, 0.2], [-0.31, -0.2, 0.31, -0.055], [-0.08, -0.055, 0.2, 0.055]];
    for (const [i, [a, b, d, f]] of parts.entries()) {
      const k = 0.03, r: Ring = i < 2 ? [[a + k, Yc + b], [d - k, Yc + b], [d, Yc + b + k], [d, Yc + f - k], [d - k, Yc + f], [a + k, Yc + f], [a, Yc + f - k], [a, Yc + b + k]] : rect(a, Yc + b, d, Yc + f);
      m.sweep("coupler", "x", r, X0, r, X1);
    }
    const bolts: Ring[] = [];
    for (const z of [-0.25, 0.25]) for (const y of [-0.16, -0.095, 0.095, 0.16]) bolts.push(ngon(6, 0.016, 0, z, Yc + y));
    surfaceDecal(m, "silver", (z, y, d) => [X1 - 0.004 + d, y, z], AHEAD, bolts, 0.0035);
  });
  m.scope("hook", () => {
    const z = 0.46, q: Pt[] = [[7.05, 0.69], [7.2, 0.72], [7.29, 0.67], [7.31, 0.58], [7.24, 0.5], [7.14, 0.5], [7.1, 0.56], [7.16, 0.585], [7.21, 0.565], [7.23, 0.6], [7.18, 0.64], [7.05, 0.61]];
    const mid = q.length / 2;
    // drawn in convex pieces from the shank round the bowl
    for (let i = 1; i < mid; i++) sweepZ(m, "coupler", [q[q.length - i]!, q[q.length - 1 - i]!, q[i]!, q[i - 1]!].map(([a, b]): [number, number] => [a, b]), [z - 0.03, z + 0.03]);
  });
  m.scope("screw coupling", () => {
    const z = -0.46;
    block(m, "coupler", 7.0, 7.2, 0.6, 0.7, z - 0.05, z + 0.05);
    for (const d of [-0.07, 0.07]) pipe(m, "coupler", [[7.17, 0.77, z + d * 0.4], [7.2, 0.72, z + d], [7.22, 0.52, z + d]], 0.02, 5);
    m.rod("coupler", [7.22, 0.52, z - 0.14], [7.22, 0.52, z + 0.14], 0.03, 7);
    for (const d of [-0.05, 0.05]) m.rod("coupler", [7.22, 0.52, z + d], [7.2, 0.35, z + d * 1.3], 0.02, 5);
    m.rod("coupler", [7.2, 0.35, z - 0.09], [7.2, 0.35, z + 0.09], 0.028, 6);
  });
}

/** The deep plough: two wings swept back to the body's width, almost down to the rail, dropped between them under the coupler. */
function plough(m: MeshBuilder): void {
  const { y: [y0, y1], x, w, wing, gap, low } = HGE442_PLOUGH;
  const BACK = 5.99, CORNER = 6.365, END = 6.52;
  const top = (l: number): number => { const a = Math.abs(l); return a <= gap[0] ? low : a >= gap[1] ? y1 : low + ((y1 - low) * (a - gap[0])) / (gap[1] - gap[0]); };
  const front = (l: number, y: number): number => x - (Math.max(0, Math.abs(l) - gap[0]) * (x - END)) / (wing - gap[0]) - 0.17 * (y - y0);
  const ls = [-wing, -gap[1], -gap[0], gap[0], gap[1], wing];
  for (let i = 1; i < ls.length; i++) {
    const [a, b] = [ls[i - 1]!, ls[i]!], [ta, tb] = [top(a), top(b)], out = Math.sign(a + b) * 0.45;
    m.facets("plough", fan([[front(a, y0), y0, a], [front(b, y0), y0, b], [front(b, tb), tb, b], [front(a, ta), ta, a]]), [1, 0.17, out]);
    m.facets("greyDark", fan([[BACK, ta, a], [BACK, tb, b], [front(b, tb), tb, b], [front(a, ta), ta, a]]), [0, 1, 0]);
    m.facets("greyDark", fan([[BACK, y0, a], [BACK, y0, b], [front(b, y0), y0, b], [front(a, y0), y0, a]]), [0, -1, 0]);
    m.facets("greyDark", fan([[BACK, y0, a], [BACK, y0, b], [BACK, tb, b], [BACK, ta, a]]), [-1, 0, 0]);
  }
  for (const s of [-1, 1]) {
    // the bevelled corner and the plate back along the side
    const [f0, f1] = [front(wing, y0), front(wing, y1)], a = s * wing, b = s * w;
    m.facets("plough", fan([[f0, y0, a], [CORNER, y0, b], [CORNER, y1, b], [f1, y1, a]]), [0.3, 0, s]);
    m.facets("plough", fan([[CORNER, y0, b], [BACK, y0, b], [BACK, y1, b], [CORNER, y1, b]]), [0, 0, s]);
    m.facets("greyDark", fan([[BACK, y0, a], [BACK, y0, b], [BACK, y1, b], [BACK, y1, a]]), [-1, 0, 0]);
    m.facets("greyDark", fan([[BACK, y1, a], [BACK, y1, b], [CORNER, y1, b], [f1, y1, a]]), [0, 1, 0]);
    m.facets("greyDark", fan([[BACK, y0, a], [BACK, y0, b], [CORNER, y0, b], [f0, y0, a]]), [0, -1, 0]);
    block(m, "greyDark", 5.8, 6.0, 0.35, Y.foot + 0.01, ...side(s, 0.72, 0.82));
  }
}

// --- under the floor --------------------------------------------------------------------------

function underframe(m: MeshBuilder): void {
  // the air tank lying along the side, the battery box hung ahead of it
  m.scope("air tank", () => {
    const at = (r: number): Ring => ngon(12, r, 0, 0.88, 0.5);
    m.sweep("tank", "x", at(0.285), -1.08, at(0.285), 1.08, false);
    for (const e of [-1, 1]) m.sweep("tank", "x", at(0.285), e * 1.08, at(0.17), e * 1.19);
    for (const x of [-0.95, -0.52]) block(m, "greyDark", x - 0.025, x + 0.025, 0.7, Y.floor + 0.01, 1.0, 1.08);
  });
  m.scope("battery box", () => {
    block(m, "grey", -0.36, 0.98, 0.31, 0.79, 0.62, 1.25);
    for (const x of [-0.41, 1.03]) block(m, "greyDark", x - 0.05, x + 0.05, 0.29, Y.floor + 0.01, 0.95, 1.2);
    block(m, "greyDark", -0.36, 0.98, 0.27, 0.31, 0.62, 1.27);
    surfaceDecal(m, "greyDark", (x, y, d) => [x, y, 1.25 + d], OUT, [rect(-0.22, 0.71, -0.14, 0.73), rect(0.76, 0.71, 0.84, 0.73), rect(-0.32, 0.745, 0.94, 0.755)], 0.004);
  });
  m.scope("hoses", () => {
    for (const [k, x] of [-1.44, -1.56].entries()) pipe(m, "hose", [[x, Y.floor + 0.01, 1.12], [x - 0.02, 0.5, 1.14], [x + 0.08, 0.3 + k * 0.03, 1.12], [x + 0.2, 0.42, 1.0]], 0.018, 4);
    for (const x of [-5.72, 5.72]) pipe(m, "hose", [[x, 0.8, 1.12], [x + 0.02, 0.36, 1.16], [x - 0.08, 0.26, 1.12], [x - 0.2, 0.4, 0.95]], 0.022, 5);
  });
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, R = HGE442_WHEEL, ay = R * Math.cos(Math.PI / N), inn = -Math.sign(xc);
  m.bogie(() => {
    for (const dx of [-HGE442_BASE, HGE442_BASE])
      m.scope("wheelset", () => {
        const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay), o = Math.sign(dx);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
          surfaceDecal(m, "web", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(16, 0.39, 0, x, ay)], 0.004);
          m.scope("axle box", () => {
            // the box on a winged carrier, a coil on either wing, a yellow cover at the outer axles
            sweepZ(m, "bogie", ngon(10, 0.17, 0, x, ay), side(s, 0.8, 1.13));
            sweepZ(m, "bogie", [[x - 0.48, 0.42], [x - 0.12, 0.33], [x + 0.12, 0.33], [x + 0.48, 0.42], [x + 0.48, 0.49], [x - 0.48, 0.49]], side(s, 0.88, 1.09));
            surfaceDecal(m, dx * xc > 0 ? "bogieLight" : "gold", (u, v, d) => [u, v, s * (1.13 + d)], [0, 0, s], [ngon(8, 0.075, 0, x, ay)], 0.005);
            for (const d of [-0.33, 0.33]) coil(m, "spring", x + d, s * 0.985, 0.485, 0.745, 0.105, 2, 6);
            for (const d of [-0.18, 0.18]) m.rod("bogieLight", [x + d, 0.42, s * 1.1], [x + d, 0.76, s * 1.1], 0.026, 4);
          });
        }
        // the motor and the rack drive's case fill the middle
        block(m, "bogie", x - 0.4, x + 0.4, 0.22, 0.72, -0.62, 0.62);
        for (const s of [-1, 1]) {
          m.scope("brake gear", () => {
            const b = x + o * 0.72;
            sweepZ(m, "bogie", [[b - 0.13, 0.3], [b + 0.1, 0.24], [b + 0.12, 0.6], [b - 0.08, 0.68]], side(s, 0.7, 1.0));
            sweepZ(m, "bogieLight", ngon(8, 0.09, 0, b + o * 0.05, 0.33), side(s, 0.98, 1.1));
          });
        }
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        sweepZ(m, "bogie", [[xc - 1.96, 0.75], [xc + 1.96, 0.75], [xc + 1.96, 0.85], [xc - 1.96, 0.85]], side(s, 0.86, 1.12));
        // dropped between the wheels to the coils' pan
        sweepZ(m, "bogie", [[xc - 0.55, 0.4], [xc + 0.55, 0.4], [xc + 0.98, 0.75], [xc - 0.98, 0.75]], side(s, 0.815, 0.94));
        block(m, "bogie", xc - 0.38, xc + 0.38, 0.41, 0.5, ...side(s, 0.93, 1.27));
        for (const d of [-0.62, 0.62]) block(m, "bogie", xc + d - 0.2, xc + d + 0.2, 0.52, 0.6, ...side(s, 0.93, 1.05));
        block(m, "bogie", xc - 2.02, xc + 2.02, 0.62, 0.74, ...side(s, 0.71, 0.795));
      }
      for (const e of [-1, 0, 1]) block(m, "bogie", xc + e * 1.95 - 0.07, xc + e * 1.95 + 0.07, 0.55, 0.78, -0.84, 0.84);
      block(m, "bogie", xc - 0.45, xc + 0.45, 0.3, 0.7, -0.79, 0.79);
    });
    m.scope("secondary suspension", () => {
      for (const s of [-1, 1]) {
        for (const d of [-0.155, 0.155]) coil(m, "spring", xc + d, s * 1.11, 0.495, 0.9, 0.14, 2, 8);
        m.rod("bogieLight", [xc, 0.46, s * 1.25], [xc, 0.86, s * 1.25], 0.03, 6);
        // the traction damper and its rod to the bracket on the body
        m.rod("tank", [xc - inn * 0.18, 0.32, s * 1.2], [xc + inn * 0.24, 0.32, s * 1.2], 0.075, 8);
        m.rod("bogieLight", [xc + inn * 0.23, 0.32, s * 1.2], [xc + inn * 0.8, 0.31, s * 1.2], 0.036, 6);
        block(m, "bogie", ...side(Math.sign(xc), Math.abs(xc) + 0.14, Math.abs(xc) + 0.24), 0.25, 0.45, ...side(s, 0.95, 1.24));
      }
    });
  });
}

// --- on the roof ------------------------------------------------------------------------------

/** A post insulator: `n` bells on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, n: number, r: number): void {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h, a = ngon(7, r, 0, x, z);
    m.loft("insulator", a, y, ngon(7, r * 0.55, 0, x, z), y + h, i === n - 1);
    if (i) m.cap("insulator", a, y, false);
  }
}

function roofGear(m: MeshBuilder): void {
  // hinged toward the middle, the knees out over the cabs; the rear pantograph is the raised one
  m.scope("pantographs", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => singleArm(m, { xc: e * 3.95, roofY: Y.roof, baseY: 3.6, h: -e, raised: e < 0, lower: 1.78, upper: 1.72 }));
  });
  m.scope("resistor boxes", () => {
    for (const [a, b] of [[-3.0, -0.97], [1.03, 3.0]] as const) {
      const q: Ring = [[-0.12, Y.roof - 0.01], [0.7, Y.roof - 0.01], [0.7, 3.72], [0.65, 3.77], [-0.07, 3.77], [-0.12, 3.72]];
      m.sweep("box", "x", q, a, q, b);
      for (const f of [0.02, 0.34, 0.66, 0.98]) { const x = a + (b - a) * f; block(m, "panelRim", x - 0.012, x + 0.012, 3.4, 3.775, 0.6, 0.71); }
    }
  });
  m.scope("high voltage line", () => {
    const z = -0.42, top = 3.89;
    for (const x of [-2.65, -2.03, -0.68, 0.71, 2.06, 2.65]) post(m, x, z, Y.roof - 0.01, top, 3, 0.08);
    m.rod("silver", [-2.03, top + 0.015, z], [2.06, top + 0.015, z], 0.018, 6);
    for (const [a, b] of [[-2.03, -2.65], [2.06, 2.65]] as const) {
      const e = Math.sign(b);
      pipe(m, "silver", [[a, top + 0.015, z], [(a + b) / 2, top - 0.06, z], [b, top + 0.01, z], [e * 3.35, 3.67, -0.42]], 0.016, 5);
    }
  });
  m.scope("main switch", () => {
    // the breaker's ribbed drum lying on its posts, the arrester, the transformer's bushing
    const z = -0.3;
    for (const x of [-0.4, 0.08]) post(m, x, z, Y.roof - 0.01, 3.7, 3, 0.09);
    m.rod("silver", [-0.45, 3.76, z], [0.14, 3.76, z], 0.03, 7);
    for (let i = 0; i < 4; i++) { const x = 0.14 + i * 0.08, a = ngon(10, 0.075, 0, 3.77, z), b = ngon(10, 0.05, 0, 3.77, z); m.sweep("insulator", "x", a.map(([u, v]): [number, number] => [v, u]), x, b.map(([u, v]): [number, number] => [v, u]), x + 0.08); }
    const q = ngon(10, 0.07, 0, z, 3.77);
    m.sweep("silver", "x", q, 0.455, q, 0.56);
    m.rod("silver", [0.55, 3.77, z], [0.71, 3.9, -0.42], 0.014, 4);
    post(m, -1.63, -0.42, Y.roof - 0.01, 3.88, 5, 0.12);
    m.rod("silver", [-0.4, 3.76, z], [-0.68, 3.9, -0.42], 0.014, 4);
  });
  both(m, ["front pipe", "rear pipe"], () => { m.prism("silver", ngon(10, 0.075, 0, 5.75, 0.82), Y.roof - 0.01, 3.62); block(m, "roofPan", 5.0, 5.35, Y.roof - 0.01, 3.42, -0.55, 0.55); });
}

/** The HGe 4/4 II in the FO red as FO 105. */
export function mgbHge442(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    both(m, ["right side", "left side"], () => { m.scope("shell", () => sideShell(m)); m.scope("roof fins", () => fins(m)); sideFittings(m); });
    both(m, ["front end", "rear end"], () => { m.scope("shell", () => endShell(m)); endFittings(m); });
    m.scope("roof", () => {
      const p = plan(Y.roof), q: Ring = [...p.map(([x, z]): [number, number] => [x, z]), ...[...p].reverse().map(([x, z]): [number, number] => [x, -z])];
      m.cap("roof", [...q, ...q.map(([x, z]): [number, number] => [-x, -z])], Y.roof);
    });
    m.scope("floor", () => m.cap("greyDark", [[-BOX_TOP, W], [BOX_TOP, W], [BOX_TOP, -W], [-BOX_TOP, -W]], Y.floor, false));
    both(m, ["right underframe", "left underframe"], () => underframe(m));
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * HGE442_PIVOT)); });
  m.scope("roof equipment", () => roofGear(m));
  return m;
}

/** For distant views (docs/models/lod.md): the raked ends over the grey foot and plough, the fins, two bogies. */
export function mgbHge442Lod(): MeshBuilder {
  return locoLod({
    palette: PALETTE,
    shells: [{
      y0: 0.8, hw: [[0.8, W], [Y.eave, W], [Y.fin, FIN_TOP]],
      tip: [[0.8, 6.87], [Y.grey, 6.9], [Y.band, 6.938], [Y.eave, 6.504], [Y.fin, 5.2]],
      side: [[0.8, Y.grey, "grey"], [Y.grey, Y.eave, "paint"], [Y.eave, Y.fin, "fin"]],
      roof: "fin",
      endWindows: [{ u: [-1.1, 1.1], y: [2.17, 2.95], mat: "lodGlass" }],
      sideWindows: [{ u: [5.33, 6.3], y: [2.17, 2.94], mat: "lodGlass", mirror: true, optional: 40 }, { u: [0.03, 3.33], y: [1.75, 2.9], mat: "white" }],
    }],
    boxes: [
      { name: "plough", mat: "plough", x: [-6.95, 6.95], y: [0.12, 0.8], w: 1.1, optional: 8 },
      { name: "coupler", mat: "coupler", x: [-HGE442_HALF, HGE442_HALF], y: [0.46, 0.86], w: 0.31, optional: 5 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * HGE442_PIVOT, half: 1.95, top: 0.8 })),
  });
}
