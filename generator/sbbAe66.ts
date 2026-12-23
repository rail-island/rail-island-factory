// The SBB Ae 6/6 (later Ae 610), Co'Co' of 1952 to 1966 by SLM, BBC and MFO, measured on the SBB type
// drawing of 11403 - 11425 and on photographs through fitted cameras (assets/sbb-ae66/SOURCES.md,
// docs/models/recognisable-locos.md). Two photographed units: the cantonal engine 11411 "Zug" in green
// with its chrome band, whiskers and arms, and 11470 of the later, plain series in red, its arms taken off.
//
// The face is its own, not the Re 4/4 II's: the same soft vee, but wider, with round shoulders under a low
// domed roof, a slim curved pane set in each corner and no lip but a thin tread at its foot. A side reads
// alike from both sides (reader's u: x on the right side, -x on the left): the driver's window at the left,
// louvres and windows in turn, the arms in the middle, the cab door at the right.
// Metres, +X forward, +Y up, +Z right.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { block, side } from "./vehicleParts.ts";
import { c, diamond, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { locoLod } from "./lodLocos.ts";
import { drawCabFace, type SeriesCabFace } from "./seriesCab.ts";
import { inRoundRect, type CabNose, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { SBB_PALETTE, WHEEL_R, onWall, outline, sbbLetters, sbbSideNumber, sbbWindow } from "./sbbBoFace.ts";

/** Half width, the body's bottom, the tread at the face's foot, the paint's top, the roof's crown. */
const HALF = 1.475, SILL = 0.9, FOOT = 1.395, EAVE = 3.39, CROWN = 3.765;
/** |x| of the buffer heads (18.40 m over them), the lower body's flat front and the face's foot on the centre line. */
export const BUFFERS = 9.2, BEAM = 8.55, TIP = 8.56;
/** The bogie pivots and the three axles about them. */
export const PIVOT = 4.35, AXLES = [-2.15, 0, 2.15] as const;
/** A side's openings in the reader's u: four louvres and four windows, mirrored about the arms. */
export const LOUVRES = [[-6.186, -5.289], [-3.396, -2.498], [2.498, 3.396], [5.289, 6.186]] as const;
export const WINDOWS = [[-4.945, -3.749], [-2.15, -0.955], [0.955, 2.15], [3.749, 4.945]] as const;
const ROW = [2.528, 3.264] as const;
/** The chrome band's heights. */
export const BAND = [2.148, 2.254] as const;

const SECTION: Pt[] = [[FOOT, HALF], [EAVE, HALF], [3.47, 1.43], [3.55, 1.36], [3.63, 1.23], [3.7, 0.95], [CROWN, 0.4]];
const JOIN = 1.85;
/** The vee: how fast each half falls back, and the ridge's rounding. */
const VEE = 0.27, RIDGE = 0.08;
const fold = (lat: number): number => VEE * (Math.sqrt(lat * lat + RIDGE * RIDGE) - RIDGE);
/** The centre line, [y, d behind the tip]: leaning back to the eave, then the roof's low dome. */
const PROFILE: Pt[] = [[FOOT, 0], [1.8, 0.052], [2.4, 0.135], [EAVE, 0.25], [3.47, 0.32], [3.55, 0.41], [3.63, 0.56], [3.7, 0.98], [CROWN, JOIN]];
/** The windscreens (|lat|, heights) and the corner panes. */
export const SCREEN = { lat: [0.185, 1.105], y: [2.498, 3.312] } as const;
export const CORNER_PANE = { lat: [1.188, 1.412], y: [2.488, 3.314] } as const;
const LAMP = { lat: 0.876, y: 1.569, top: 3.222 } as const;

type Arms = "zug" | "none";
interface Livery { title: string; number: string; arms: Arms; chrome: boolean; wipers: "top" | "foot"; palette: Record<string, MaterialSpec> }
const LIVERIES: Record<string, Livery> = {
  green: {
    title: "SBB green", number: "11411", arms: "zug", chrome: true, wipers: "top",
    palette: {
      paint: c("#2a4f44", 0.4), paintDark: c("#142a24", 0.7), sill: c("#2a4f44", 0.4), line: c("#2a4f44", 0.4), roof: c("#b9bab8", 0.7), kerb: c("#74726f", 0.75),
      trim: { color: "#dfe3e3", metallic: 0.3, roughness: 0.3 }, rim: c("#8fa39b", 0.5), apron: c("#5a5b60", 0.7), tread: c("#a9aca9", 0.6), rail: { color: "#dfe3e3", metallic: 0.3, roughness: 0.3 },
      plate: c("#1f3d35", 0.5), armsField: c("#f0f0ec", 0.45), armsBar: c("#3f8fc9", 0.5),
    },
  },
  red: {
    title: "SBB Cargo red", number: "11470", arms: "none", chrome: false, wipers: "foot",
    palette: {
      paint: c("#bf343a", 0.45), paintDark: c("#6d1d20", 0.7), sill: c("#57534d", 0.75), line: c("#ddd3c4", 0.6), roof: c("#7d7b7e", 0.75), kerb: c("#55545a", 0.75),
      trim: { color: "#3f3a35", metallic: 0.2, roughness: 0.6 }, rim: c("#cf6a66", 0.5), apron: c("#5c564f", 0.8), tread: c("#7d7871", 0.7), rail: { color: "#cfcdc8", metallic: 0.3, roughness: 0.4 },
      plate: c("#a82a30", 0.5), armsField: c("#bf343a", 0.45), armsBar: c("#bf343a", 0.45),
      bogie: c("#443f39", 0.8), bogieLight: c("#605a51", 0.8), spring: c("#565048", 0.8), sillDark: c("#2b2824", 0.85),
    },
  },
};
export const AE66_PARAMS = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, l]) => [k, l.title])))];
/** The running number a livery's unit carries. */
export const ae66Number = (livery: string): string => LIVERIES[livery]!.number;
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(AE66_PARAMS, v).livery!]!;

type Band = readonly [number, number, string];
/** The paint by height above the tread, on the walls and the faces alike. */
const bands = (l: Livery): Band[] => (l.chrome ? [[FOOT, BAND[0], "paint"], [BAND[0], BAND[1], "trim"], [BAND[1], EAVE, "paint"]] : [[FOOT, 1.47, "line"], [1.47, EAVE, "paint"]]);
const chunk = (t: ReadonlyArray<readonly [number, number]>): Ring[] => { const r: Ring[] = []; for (let i = 0; i + 2 < t.length; i += 3) r.push([[...t[i]!], [...t[i + 1]!], [...t[i + 2]!]]); return r; };
const along = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const mirror = (q: readonly Pt[]): Pt[] => [...q, ...[...q].reverse().filter(([a]) => a !== 0).map(([a, b]): Pt => [-a, b])];

// --- the face --------------------------------------------------------------------------

/** The chrome wings either side of the shield under the band: [lat, y] corners on the viewer's right. */
export const WHISKERS: ReadonlyArray<readonly Pt[]> = [[[0.25, 2.022], [0.87, 2.022], [1.01, 2.11], [0.25, 2.11]], [[0.25, 1.9], [0.5, 1.9], [0.626, 1.982], [0.25, 1.982]]];
/** The shield's chrome back with wings (cantonal engines), and the red field on it. */
const WINGED: Pt[] = mirror([[0, 1.795], [0.21, 1.885], [0.225, 2.262], [0.12, 2.29], [0, 2.305]]);
const field = (k: number): Pt[] => mirror([[0, -0.18], [0.09, -0.135], [0.145, -0.05], [0.16, 0.135], [0.08, 0.152], [0, 0.158]]).map(([a, b]) => [a * k, b * k]);

function faceFittings(m: MeshBuilder, n: CabNose, l: Livery, e: number): void {
  const at = ([lat, y]: Pt, o: number): Vec3 => { const g = n.frameAt(lat, y); return [g.p[0] + g.n[0] * o, g.p[1] + g.n[1] * o, g.p[2] + g.n[2] * o]; };
  const bar = (mat: string, a: Pt, b: Pt, r: number, oa: number, ob = oa, k = 4, ends = true): void => m.rod(mat, at(a, oa), at(b, ob), r, k, ends);
  const drum = (mat: string, z: number, y: number, r: number, x0: number, x1: number, k = 12): void => { const q = ngon(k, r, Math.PI / k, z, y), [a, b] = along(e, TIP + x0, TIP + x1); m.sweep(mat, "x", q, a, q, b); };
  // painted drums standing level out of the leaning face, a bolted ring round each lens; the lower ones shine white or red
  m.scope("lamps", () => {
    const one = (z: number, y: number, r: number, x: number, tail: boolean): void => {
      drum("paint", z, y, r, x - 0.2, x - 0.035);
      drum("paintDark", z, y, r * 0.84, x - 0.04, x - 0.02, 10);
      drum("lampHead", z, y, r * 0.6, x - 0.025, x, 10);
      if (tail) m.scope("tail lamp", () => drum("lampTail", z, y, r * 0.34, x - 0.002, x + 0.005, 8));
    };
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => one(s * LAMP.lat, LAMP.y, 0.142, -0.155, true));
    m.scope("top lamp", () => one(0, LAMP.top, 0.155, -0.165, false));
  });
  m.scope("shield", () => {
    const y0 = l.chrome ? 2.05 : 2.045, about = { lat: 0, y: y0 };
    if (l.chrome) n.plate("trim", 0, y0, WINGED.map(([a, y]): Pt => [a, y - y0]), 0.045, 0.1);
    else n.plate("rail", 0, y0, field(1.24), 0.04, 0.1);
    n.plate("shield", 0, y0, field(1), l.chrome ? 0.053 : 0.048, 0.02);
    for (const [a, w, h] of [[0, 0.066, 0.2], [-0.067, 0.07, 0.064], [0.067, 0.07, 0.064]] as const) n.plate("white", a, y0 + 0.002, rect(-w / 2, -h / 2, w / 2, h / 2) as Pt[], l.chrome ? 0.058 : 0.053, 0.02, about);
  });
  if (l.chrome) m.scope("whiskers", () => { for (const [a, b, c1, d] of WHISKERS) for (const s of [-1, 1]) n.decal("trim", [a!, b!, c1!, a!, c1!, d!].map(([x, y]): Pt => [s * x, y]), 0.007); });
  m.scope("number", () => {
    n.plate("plate", 0, 2.674, rect(-0.15, -0.078, 0.15, 0.078) as Pt[], 0.03, 0.06);
    const ink = { width: 0.55, weight: 0.15, gap: 0.2 }, h = 0.105, g = n.frameAt(0, 2.674);
    m.facets("white", letters(l.number, -wordWidth(l.number, h, ink) / 2, -h / 2, h, false, ink).map(([a, b]): Vec3 => [0, 1, 2].map((i) => g.p[i]! + g.n[i]! * 0.034 + g.t[i]! * a + g.b[i]! * b) as Vec3), g.n);
  });
  m.scope("signal lamp", () => { n.plate("paint", 0, 2.94, rect(-0.03, -0.03, 0.03, 0.03) as Pt[], 0.06, 0.08); n.plate("white", 0, 2.94, rect(-0.06, -0.06, 0.05, 0.06) as Pt[], 0.11, 0.05); });
  // three lengths of rail under the windows, the outer two round the corners
  m.scope("belt rail", () => {
    const run = (lats: readonly number[]): void => { for (let i = 1; i < lats.length; i++) bar("paint", [lats[i - 1]!, 2.405], [lats[i]!, 2.405], 0.017, 0.035, 0.035, 4, i === 1 || i === lats.length - 1); };
    run([-0.5, 0, 0.5]);
    for (const s of [-1, 1]) run([0.76, 1.12, 1.27, 1.38, 1.45, 1.474].map((x) => s * x));
  });
  // the small brow over each corner pane
  m.scope("corner brows", () => { for (const s of [-1, 1]) for (const [a, b] of [[1.15, 1.27], [1.27, 1.38], [1.38, 1.45]] as const) bar("paintDark", [s * a, 3.352], [s * b, 3.352], 0.02, 0.012, 0.012, 4, a !== 1.27); });
  m.scope("wipers", () => {
    if (l.wipers === "top")
      for (const s of [-1, 1]) {
        n.plate("trim", s * 0.63, 3.415, rect(-0.03, -0.025, 0.03, 0.025) as Pt[], 0.06, 0.09);
        bar("trim", [s * 0.63, 3.41], [s * 1.0, 2.89], 0.012, 0.065, 0.05);
        bar("trim", [s * 0.69, 3.41], [s * 1.02, 2.95], 0.008, 0.06, 0.05, 3);
        bar("black", [s * 0.975, 3.1], [s * 0.965, 2.65], 0.011, 0.035);
      }
    else
      for (const s of [-1, 1]) {
        n.plate("black", s * 0.74, 2.44, rect(-0.035, -0.025, 0.035, 0.025) as Pt[], 0.06, 0.08);
        bar("black", [s * 0.74, 2.44], [s * 0.3, 2.84], 0.014, 0.065, 0.05);
        bar("black", [s * 0.7, 2.44], [s * 0.285, 2.79], 0.009, 0.06, 0.05, 3);
        bar("black", [s * 0.32, 3.1], [s * 0.295, 2.53], 0.012, 0.035);
      }
  });
  // the bolted hatch at the viewer's right, the slanting handrail at the left
  m.scope("hatch", () => {
    const [a, b, y0, y1, w] = [0.228, 1.12, 1.725, 2.384, 0.013];
    const q = (x0: number, h0: number, x1: number, h1: number): Pt[] => [[x0, h0], [x1, h0], [x1, h1], [x0, h0], [x1, h1], [x0, h1]];
    const mid = (a + b) / 2, half = (y0 + y1) / 2;
    n.decal("paintDark", [q(a, y0, mid, y0 + w), q(mid, y0, b, y0 + w), q(a, y1 - w, mid, y1), q(mid, y1 - w, b, y1), q(a, y0 + w, a + w, half), q(a, half, a + w, y1 - w), q(b - w, y0 + w, b, half), q(b - w, half, b, y1 - w)].flat(), 0.004);
    const k = 0.011, bolts: Pt[] = [[a + 0.04, y0 + 0.1], [a + 0.04, y1 - 0.1], [b - 0.04, y0 + 0.1], [b - 0.04, y1 - 0.1], [a + 0.17, y0 + 0.04], [mid, y0 + 0.04], [b - 0.17, y0 + 0.04], [a + 0.17, y1 - 0.04], [mid, y1 - 0.04], [b - 0.17, y1 - 0.04]];
    n.decal("paintDark", bolts.flatMap(([x, y]) => q(x - k, y - k, x + k, y + k)), 0.008);
  });
  m.scope("handrail", () => {
    const run: Pt[] = [[-0.62, 2.15], [-1.13, 1.71], [-1.17, 1.66], [-1.17, 1.41]];
    for (let i = 1; i < run.length; i++) bar(l.chrome ? "paintDark" : "paint", run[i - 1]!, run[i]!, 0.015, 0.06);
    bar("paint", run[0]!, [run[0]![0], run[0]![1] - 0.004], 0.014, 0.065, -0.02);
  });
}

function face(l: Livery, e: number): SeriesCabFace {
  const pane = (x: readonly [number, number], y: readonly [number, number], s: number, g: number, r: number) => (q: NoseQuery): boolean =>
    Math.abs(q.u) <= 2 && inRoundRect(q.lat, q.y, (s * (x[0] + x[1])) / 2, (y[0] + y[1]) / 2, (x[1] - x[0]) / 2 - g, (y[1] - y[0]) / 2 - g, r);
  const glass = (name: string, x: readonly [number, number], y: readonly [number, number], r: number, g: number): NoseLayer[] => [-1, 1].flatMap((s): NoseLayer[] => [
    { mat: "rim", name: `${name} rim ${s < 0 ? "left" : "right"}`, where: { face: true, y }, inside: pane(x, y, s, 0, r) },
    { mat: "glass", name: `${name} ${s < 0 ? "left" : "right"}`, where: { face: true, y }, inside: pane(x, y, s, g, r - g) },
  ]);
  const layers: NoseLayer[] = [...glass("windscreen", SCREEN.lat, SCREEN.y, 0.12, 0.022), ...glass("corner pane", CORNER_PANE.lat, CORNER_PANE.y, 0.08, 0.018)];
  if (l.chrome) {
    // the band stops short of the shield
    layers.push({ mat: "paint", name: "band gap", where: { face: true, y: BAND }, inside: (q) => Math.abs(q.lat) < 0.25 && q.y >= BAND[0] && q.y <= BAND[1] });
  }
  return {
    dJoin: JOIN, dSide: 1.0, profile: PROFILE,
    corner: [[FOOT, 0.33], [EAVE, 0.35], [3.63, 0.42], [CROWN, 0.5]],
    cornerDepth: [[FOOT, 0.27], [2.2, 0.32], [2.5, 0.4], [EAVE, 0.4], [CROWN, 0.45]],
    reshape: (lat, _y, d) => d + fold(lat),
    wheelCut: { d: 99, y: 0 },
    cols: [4, 3, 1, 1], tolerance: 0.026,
    // a row at every paint edge, so that the panes' fine columns split nothing below them
    rows: [FOOT, ...(l.chrome ? [1.8, ...BAND] : [1.47, 1.9]), 2.4, EAVE, 3.47, 3.55, 3.63, 3.7, CROWN],
    roofFrom: EAVE, wrap: true, panes: [], layers,
    fittings: (m, n) => faceFittings(m, n, l, e),
  };
}

// --- the body ---------------------------------------------------------------------------

/** The lower body's plan at one end, [x, z] from the side to the middle, and the thin tread's lying on it. */
const LOWER: Pt[] = [[8.0, HALF], [8.3, 1.36], [BEAM, 1.13]];
const TREAD: Pt[] = [[6.56, HALF + 0.03], [8.02, HALF + 0.03], [8.36, 1.36], [8.53, 1.14], [8.61, 1.0], [8.705, 0]];

function shell(m: MeshBuilder, l: Livery): void {
  const X = TIP - JOIN;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const quad = (y0: number, w0: number, y1: number, w1: number): Vec3[] => { const q: Vec3[] = [[-X, y0, s * w0], [X, y0, s * w0], [X, y1, s * w1], [-X, y1, s * w1]]; return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]; };
      bands(l).forEach(([a, b, mat], i) => m.scope(`${mat} ${i + 1}`, () => m.facets(mat, quad(a, HALF, b, HALF), [0, 0, s])));
      m.scope("roof edge", () => m.facets("roof", SECTION.slice(2).flatMap(([y, w], i) => quad(SECTION[i + 1]![0], SECTION[i + 1]![1], y, w)), [0, 1, s]));
      // the removable roof's raised edge, its joint and bolts under it
      m.scope("roof kerb", () => {
        block(m, "kerb", -6.72, 6.72, 3.615, 3.752, ...side(s, 1.07, 1.318));
        surfaceDecal(m, "bolt", (u, y, d) => [s * u, y, s * (1.318 + d)], [0, 0, s], Array.from({ length: 20 }, (_, i): Ring => rect(-6.4 + i * 0.67, 3.655, -6.35 + i * 0.67, 3.705)), 0.004);
      });
    });
  const w = SECTION[SECTION.length - 1]![1];
  m.scope("crown", () => m.cap("roof", [[-X, -w], [-X, w], [X, w], [X, -w]], CROWN));
  const half = [...LOWER, ...[...LOWER].reverse().map(([x, z]): Pt => [x, -z])];
  const ring: Ring = [...half, ...half.map(([x, z]): Pt => [-x, -z])];
  m.scope("lower body", () => { m.prism("sill", ring, SILL, FOOT); m.cap("sillDark", ring, SILL, false); });
  m.scope("tread", () => {
    for (const e of [-1, 1]) {
      const q: Ring = [...TREAD, ...[...TREAD].reverse().slice(1).map(([x, z]): Pt => [x, -z])].map(([x, z]): Pt => [e * x, e * z]);
      m.prism("tread", q, 1.383, 1.407);
      m.cap("tread", q, 1.383, false);
      // the shunter's board across the viewer's left half, over its box, and the pale grip on its end
      m.scope("board", () => {
        block(m, "tread", ...along(e, 8.5, 8.775), 1.372, 1.418, ...side(e, 0.13, 1.17));
        block(m, "sill", ...along(e, 8.51, 8.7), 1.3, 1.375, ...side(e, 0.26, 1.02));
        block(m, "white", ...along(e, 8.735, 8.77), 1.2, 1.375, ...side(e, 1.07, 1.12));
      });
    }
  });
}

const SHIELD: Pt[] = mirror([[0, 2.558], [0.075, 2.595], [0.155, 2.68], [0.205, 2.8], [0.235, 2.99], [0.24, 3.03], [0.12, 3.055], [0, 3.062]]);
const shield = (k: number): Ring => SHIELD.map(([u, y]): Pt => [ARMS_U + u * k, 2.815 + (y - 2.815) * k]);
const ARMS_U = -0.045;

function arms(m: MeshBuilder, s: number, l: Livery): void {
  const at = onWall(s, HALF), n: Vec3 = [0, 0, s];
  if (l.arms === "none") {
    // the cast arms are off: their holes and a trace of their edge are left
    m.scope("arms' trace", () => surfaceDecal(m, "paintDark", at, n, [...shield(0.92).filter((_, i) => i % 2 === 0), [-0.2, 3.12], [-0.05, 3.16], [0.1, 3.12]].map(([u, y]) => rect(u! - 0.011, y! - 0.011, u! + 0.011, y! + 0.011) as Ring), 0.004));
    return;
  }
  m.scope("frame", () => surfacePanel(m, "trim", at, n, shield(1), -0.004, 0.024));
  m.scope("field", () => {
    const q = shield(0.93);
    surfaceDecal(m, "armsField", at, n, [q], 0.028);
    // Zug: silver, a bar azure
    const w = 0.195;
    surfaceDecal(m, "armsBar", at, n, [[[ARMS_U - w, 2.76], [ARMS_U + w, 2.76], [ARMS_U + w + 0.012, 2.89], [ARMS_U - w - 0.012, 2.89]]], 0.032);
  });
  m.scope("name", () => {
    const h = 0.105, ink = { width: 0.55, weight: 0.18, gap: 0 }, R = 0.62;
    surfaceDecal(m, "trim", at, n, [..."ZUG"].flatMap((ch, i) => {
      const a = -(i - 1) * 0.215, [co, si] = [Math.cos(a), Math.sin(a)], w = wordWidth(ch, h, ink);
      return chunk(letters(ch, -w / 2, 0, h, false, ink).map(([p, q]): Pt => [ARMS_U + p * co - (R + q) * si, 3.1 - R + p * si + (R + q) * co]));
    }), 0.012);
  });
}

function louvre(m: MeshBuilder, s: number, [a, b]: readonly [number, number]): void {
  const at = onWall(s, HALF), n: Vec3 = [0, 0, s], [y0, y1] = ROW;
  surfacePanel(m, "gap", at, n, roundRect(a, b, y0, y1, 0.09, 2), -0.01, 0.004);
  const N = 15, p = (y1 - y0 - 0.03) / N;
  surfaceDecal(m, "slat", at, n, Array.from({ length: N }, (_, i): Ring => {
    const y = y0 + 0.02 + i * p, near = Math.min(y - y0, y1 - y - p * 0.6), inset = near < 0.07 ? 0.09 - Math.sqrt(Math.max(0, 0.0081 - (0.09 - near) ** 2)) : 0.012;
    return rect(a + inset, y, b - inset, y + p * 0.6);
  }), 0.012);
}

function bodySide(m: MeshBuilder, s: number, l: Livery): void {
  const at = onWall(s, HALF), n: Vec3 = [0, 0, s];
  m.scope("machine room", () => {
    WINDOWS.forEach((x, i) => m.scope(`window ${i + 1}`, () => sbbWindow(m, s, x, ROW, "rim", 0.022, 0.1, HALF)));
    LOUVRES.forEach((x, i) => m.scope(`louvre ${i + 1}`, () => louvre(m, s, x)));
  });
  m.scope("driver's window", () => { sbbWindow(m, s, [-7.41, -6.85], [2.42, 3.255], "rim", 0.022, 0.09, HALF); surfacePanel(m, "rim", at, n, rect(-7.16, 2.45, -7.135, 3.23), 0, 0.024); });
  m.scope("cab door", () => {
    m.scope("joint", () => surfaceDecal(m, "paintDark", at, n, outline(6.825, 7.44, 1.556, 3.302, 0.09, 0.015), 0.006));
    m.scope("window", () => { sbbWindow(m, s, [6.95, 7.37], [2.486, 3.242], "rim", 0.02, 0.08, HALF); });
    m.scope("handle", () => surfacePanel(m, "trim", at, n, rect(7.16, 1.77, 7.36, 1.79), -0.005, 0.03));
    m.scope("sill", () => surfacePanel(m, "tread", at, n, rect(6.83, 1.535, 7.44, 1.556), -0.005, 0.03));
    m.scope("handrails", () => {
      for (const u of [6.795, 7.51]) {
        m.rod("rail", at(u, 1.1, 0.055), at(u, 2.8, 0.055), 0.017, 6);
        for (const y of [1.12, 2.78]) m.rod("rail", at(u, y, -0.01), at(u, y, 0.055), 0.013, 4, false);
      }
    });
    m.scope("steps", () => {
      for (const y of [0.925, 1.24]) {
        surfaceDecal(m, "black", at, n, [rect(6.845, y, 7.35, y + 0.13)], 0.004);
        surfacePanel(m, "tread", at, n, rect(6.845, y - 0.012, 7.35, y + 0.012), -0.005, 0.025);
      }
    });
  });
  m.scope("arms", () => arms(m, s, l));
  m.scope("lettering", () => {
    const put = (word: string, u0: number, pitch: number): void => [...word].forEach((ch, i) => m.scope(`${word} ${i + 1}`, () => sbbLetters(m, s, ch, u0 + i * pitch, 1.587, HALF)));
    put("SBB", -5.27, 0.69);
    put("FFS", 3.45, 0.695);
  });
  m.scope("number", () => sbbSideNumber(m, s, l.number, -0.035, 1.8, 0.178, HALF));
  if (l.chrome)
    m.scope("plates", () => {
      for (const [k, u0, u1, y0, y1] of [["maker", -0.265, 0.165, 1.317, 1.613], ["class", -0.18, 0.112, 1.095, 1.238]] as const) m.scope(k, () => { surfacePanel(m, "trim", at, n, rect(u0, y0, u1, y1), -0.004, 0.01); surfaceDecal(m, "plateInk", at, n, [0.2, 0.42, 0.64].map((f) => rect(u0 + 0.03, y0 + (y1 - y0) * f, u1 - 0.03, y0 + (y1 - y0) * (f + 0.13)) as Ring), 0.014); });
    });
  m.scope("lifting links", () => {
    for (const u of [-PIVOT, PIVOT]) {
      surfacePanel(m, "sill", at, n, rect(u - 0.045, 1.33, u + 0.045, 1.4 - 0.02), -0.005, 0.03);
      m.rod("sill", at(u, 1.34, 0.02), at(u, 1.06, 0.02), 0.012, 4, false);
      for (const [a, b, c1, d] of [[0, 1.06, -0.1, 0.96], [-0.1, 0.96, -0.09, 0.87], [0.02, 1.06, 0.0, 0.87]] as const) m.rod("sill", at(u + a, b, 0.045), at(u + c1, d, 0.045), 0.018, 4);
    }
  });
  m.scope("socket box", () => { surfacePanel(m, "sill", at, n, rect(7.66, 1.155, 7.93, 1.37), -0.005, 0.03); surfaceDecal(m, "sillDark", at, n, [rect(7.765, 1.22, 7.79, 1.32)], 0.034); });
}

// --- the ends below the tread -------------------------------------------------------------

/** The apron from the middle round to the first axle: its foot [x, z, y] and the foot of the sill over it [x, z]; below the corner the front folds back. */
const APRON: ReadonlyArray<readonly [readonly [number, number, number], Pt]> = [
  [[8.6, 0, 0.165], [8.57, 0]], [[8.45, 0.55, 0.165], [8.56, 0.55]], [[8.23, 1.1, 0.165], [8.53, 1.1]], [[8.12, 1.27, 0.3], [8.28, 1.35]], [[7.98, 1.39, 0.42], [8.0, 1.42]], [[7.8, 1.42, 0.49], [7.8, 1.42]],
];
/** The flank's lower edge, [x, y], cut up in an arc for the first axle. */
const FLANK: Pt[] = [[7.8, 0.49], [7.05, 0.494], [6.72, 0.565], [6.3, 0.78], [6.1, 0.885]];

function beam(m: MeshBuilder, e: number): void {
  const Y = 1.03;
  const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(e, a, b); m.sweep(mat, "x", q, u, q, v); };
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875])
      m.scope(z > 0 ? "right" : "left", () => {
        bx("bogie", rect(z - 0.21, Y - 0.17, z + 0.21, Y + 0.17), BEAM - 0.02, BEAM + 0.035);
        bx("bogie", ngon(8, 0.135, 0, z, Y), BEAM + 0.02, BEAM + 0.34);
        bx("bogieLight", ngon(8, 0.11, 0, z, Y), BEAM + 0.33, BUFFERS - 0.04);
        m.scope("head", () => bx("bogieLight", roundRect(z - 0.315, z + 0.315, Y - 0.175, Y + 0.175, 0.06, 1), BUFFERS - 0.045, BUFFERS));
      });
  });
  m.scope("coupling", () => {
    bx("black", rect(-0.17, 0.94, 0.17, 1.12), BEAM - 0.02, BEAM + 0.03);
    bx("black", rect(-0.045, 0.97, 0.045, 1.09), BEAM + 0.02, BEAM + 0.3);
    bx("black", rect(-0.04, 1.0, 0.04, 1.16), BEAM + 0.26, BEAM + 0.36);
    for (const z of [-0.06, 0.06]) m.rod("steel", [e * (BEAM + 0.28), 1.05, z], [e * (BEAM + 0.24), 0.66, z * 0.7], 0.018, 5);
    bx("steel", rect(-0.09, 0.63, 0.09, 0.69), BEAM + 0.21, BEAM + 0.27);
  });
  m.scope("hoses", () => {
    const hose = (z: number, mat: string): void => {
      const p: Vec3[] = [[0.02, 0.86], [0.2, 0.8], [0.29, 0.6], [0.24, 0.42], [0.14, 0.36]].map(([x, y]) => [e * (BEAM + x!), y!, e * z]);
      for (let k = 1; k < p.length; k++) m.rod(k === 1 || k === 4 ? mat : "black", p[k - 1]!, p[k]!, k === 4 ? 0.036 : 0.025, k === 4 ? 5 : 4, k === 1 || k === 4);
    };
    hose(0.55, "shield"); hose(-0.27, "white"); hose(-0.5, "shield");
  });
  // the deep apron: one sheet, its front creased at the middle and its foot forward, cut up in an arc for the first axle
  m.scope("apron", () => {
    const T = SILL + 0.005, t = 0.03;
    for (const s of [-1, 1]) {
      m.slab("apron", [...FLANK.map(([x, y]): Vec3 => [e * x, y, s * 1.42]), [e * 6.1, T, s * 1.42], [e * 7.8, T, s * 1.42]], [0, 0, -s * t]);
      for (let i = 1; i < APRON.length; i++) {
        const [[a, A], [b, B]] = [APRON[i - 1]!, APRON[i]!];
        const foot = ([x, z, y]: readonly [number, number, number]): Vec3 => [e * x, y, s * z], top = ([x, z]: Pt): Vec3 => [e * x, T, s * z];
        const k = Math.hypot(B[0] - A[0], B[1] - A[1]), depth: Vec3 = [(-e * t * (B[1] - A[1])) / k, 0, (s * t * (B[0] - A[0])) / k];
        m.slab("apron", [foot(a), foot(b), top(A)], depth);
        m.slab("apron", [foot(b), top(B), top(A)], depth);
      }
    }
  });
  // the bolted wear plate folded over the crease under the hook
  m.scope("wear plate", () => {
    const x = (y: number, z: number): number => 8.6 - 0.27 * z - 0.04 * (y - 0.165);
    for (const s of [-1, 1]) {
      const q = ([[0, 0.185], [0.19, 0.185], [0.19, 0.6], [0, 0.6]] as Pt[]).map(([z, y]): Vec3 => [e * (x(y, z) + 0.014), y, s * z]);
      m.slab("bogieLight", q, [-e * 0.03, 0, 0]);
      for (const y of [0.225, 0.39, 0.555]) for (const z of [0.05, 0.14]) m.facets("black", ([[z - 0.012, y - 0.012], [z + 0.012, y - 0.012], [z + 0.012, y + 0.012], [z - 0.012, y - 0.012], [z + 0.012, y + 0.012], [z - 0.012, y + 0.012]] as Pt[]).map(([zz, yy]): Vec3 => [e * (x(yy, zz) + 0.018), yy, s * zz]), [e, 0, 0]);
    }
  });
  // the shunter's step hung off the viewer's left corner, a step let into the apron under the door
  m.scope("corner step", () => {
    m.rod("bogieLight", [e * 8.36, 0.93, e * 1.31], [e * 8.42, 0.55, e * 1.43], 0.035, 4);
    block(m, "bogieLight", ...along(e, 8.33, 8.53), 0.53, 0.56, ...side(e, 1.36, 1.53));
  });
  m.scope("apron step", () => {
    const at: Place = (u, y, d) => [e * u, y, e * (1.42 + d)], n: Vec3 = [0, 0, e];
    surfaceDecal(m, "black", at, n, [rect(6.86, 0.6, 7.36, 0.715)], 0.004);
    surfacePanel(m, "bogieLight", at, n, rect(6.84, 0.575, 7.38, 0.6), -0.005, 0.05);
  });
}

// --- the running gear ---------------------------------------------------------------------

/** Between the bogies: the air tanks, behind the battery's cover on the cantonal engine, and the train stop's magnet. */
function underframe(m: MeshBuilder, l: Livery): void {
  m.scope("tanks", () => {
    for (const s of [-1, 1]) {
      const q = (r: number): Ring => ngon(8, r, Math.PI / 8, s * 1.02, 0.67);
      m.sweep("bogieLight", "x", q(0.24), -0.95, q(0.24), 0.95);
      for (const [a, b] of [[-1.06, -0.95], [0.95, 1.06]] as const) m.sweep("bogieLight", "x", q(a < 0 ? 0.14 : 0.24), a, q(a < 0 ? 0.24 : 0.14), b);
      for (const u of [-0.7, 0.7]) block(m, "bogie", u - 0.04, u + 0.04, 0.6, SILL + 0.02, ...side(s, 0.76, 1.28));
    }
  });
  m.scope("core", () => block(m, "sillDark", -1.7, 1.7, 0.55, SILL + 0.01, -0.7, 0.7));
  if (l.chrome)
    m.scope("battery covers", () => {
      for (const s of [-1, 1]) {
        const at: Place = (u, y, d) => [s * u, y, s * (1.32 + d)], n: Vec3 = [0, 0, s];
        block(m, "bogieLight", ...along(s, -0.8, 0.58), 0.39, SILL + 0.01, ...side(s, 1.2, 1.32));
        surfaceDecal(m, "bogie", at, n, outline(-0.77, 0.55, 0.42, 0.87, 0.02, 0.014), 0.004);
        surfaceDecal(m, "steel", at, n, [rect(-0.36, 0.66, -0.32, 0.74), rect(0.12, 0.66, 0.16, 0.74)], 0.006);
      }
    });
  m.scope("train stop magnet", () => { block(m, "bogie", -0.17, 0.17, 0.17, 0.27, -0.32, 0.32); block(m, "bogie", -0.08, 0.08, 0.26, 0.56, -0.2, 0.2); });
}

/** One three-axle bogie: spoked wheels, the bolted cases of the outer axles, and in the middle the body's long leaf spring in its cast box with three holes. */
function bogie(m: MeshBuilder, xc: number): void {
  const N = 18, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.bogie(() => {
    AXLES.forEach((dx, i) => m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(5, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(N, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
        const at: Place = (u, v, d) => [x + u, ay + v, s * (0.8 + d)];
        m.scope("web", () => surfaceDecal(m, "gap", at, [0, 0, s], [ngon(16, 0.52, 0, 0, 0)], 0.004));
        m.scope("spokes", () => surfaceDecal(m, "spoke", at, [0, 0, s], Array.from({ length: 10 }, (_, k): Ring => {
          const a = (2 * Math.PI * k) / 10, [p, q] = [Math.cos(a), Math.sin(a)];
          return [[0.15 * p + 0.05 * q, 0.15 * q - 0.05 * p], [0.51 * p + 0.035 * q, 0.51 * q - 0.035 * p], [0.51 * p - 0.035 * q, 0.51 * q + 0.035 * p], [0.15 * p - 0.05 * q, 0.15 * q + 0.05 * p]];
        }), 0.012));
        if (i === 1) continue;
        // the axle box behind its bolted cover, on the guide's splayed feet
        m.scope("axle box", () => {
          sweepZ(m, "bogie", ngon(8, 0.255, Math.PI / 8, x, ay), side(s, 0.84, 1.24));
          sweepZ(m, "bogieLight", ngon(8, 0.12, Math.PI / 8, x, ay), side(s, 1.235, 1.3));
          const face: Place = (u, v, d) => [x + u, ay + v, s * (1.24 + d)];
          surfaceDecal(m, "steel", face, [0, 0, s], Array.from({ length: 8 }, (_, k): Ring => { const a = (2 * Math.PI * k) / 8, [p, q] = [0.195 * Math.cos(a), 0.195 * Math.sin(a)]; return rect(p - 0.016, q - 0.016, p + 0.016, q + 0.016); }), 0.005);
          sweepZ(m, "bogie", [[x - 0.17, ay - 0.36], [x + 0.17, ay - 0.36], [x + 0.12, ay], [x - 0.12, ay]], side(s, 0.9, 1.18));
        });
      }
      const k = i === 1 ? 0 : -Math.sign(dx) * 0.6, motor = ngon(8, 0.36, 0, x + k, ay + 0.06);
      m.sweep("sillDark", "z", motor, -0.6, motor, 0.6);
    }));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        block(m, "bogie", xc - 2.6, xc + 2.6, 0.72, 0.97, ...side(s, 0.88, 1.1));
        // brackets under the body either side of the spring
        for (const d of [-1.02, 1.12]) block(m, "bogieLight", xc + s * d - 0.17, xc + s * d + 0.17, 0.77, SILL + 0.02, ...side(s, 1.1, 1.36));
      }
      for (const d of [-2.55, 2.55]) block(m, "bogie", xc + d - 0.07, xc + d + 0.07, 0.6, 0.96, -0.89, 0.89);
    });
    m.scope("leaf springs", () => {
      for (const s of [-1, 1]) {
        const X = (u: number): number => xc + s * u;
        // four leaves, each shorter than the one above
        for (const [k, L] of [[0, 1.05], [1, 0.87], [2, 0.68]] as const)
          for (const d of [-1, 1]) sweepZ(m, k % 2 ? "bogie" : "spring", [[X(d * 0.3), 0.665 - k * 0.04], [X(d * L), 0.6 - k * 0.03], [X(d * L), 0.625 - k * 0.03], [X(d * 0.3), 0.7 - k * 0.04]], side(s, 1.2, 1.34));
        m.scope("box", () => {
          sweepZ(m, "bogieLight", [[X(-0.35), 0.76], [X(-0.33), 0.46], [X(0.33), 0.46], [X(0.35), 0.76]], side(s, 1.12, 1.44));
          block(m, "bogieLight", X(0) - 0.38, X(0) + 0.38, 0.79, 0.835, ...side(s, 1.08, 1.47));
          block(m, "bogie", X(0) - 0.3, X(0) + 0.3, 0.75, 0.8, ...side(s, 1.14, 1.4));
          surfaceDecal(m, "gap", (u, y, d) => [X(u), y, s * (1.44 + d)], [0, 0, s], [-0.18, 0, 0.18].map((u) => ngon(8, 1, Math.PI / 8, 0, 0).map(([a, b]): Pt => [u + a * 0.058, 0.62 + b * 0.095])), 0.005);
        });
        // the hangers at the spring's ends, the longer equaliser beam toward the reader's right
        block(m, "bogieLight", X(-1.07) - 0.07, X(-1.07) + 0.07, 0.42, 0.66, ...side(s, 1.17, 1.38));
        m.scope("equaliser", () => {
          sweepZ(m, "bogieLight", [[X(0.98), 0.52], [X(1.68), 0.52], [X(1.68), 0.6], [X(1.5), 0.66], [X(1.16), 0.66], [X(0.98), 0.6]], side(s, 1.16, 1.39));
          for (const d of [1.1, 1.55]) block(m, "bogieLight", X(d) - 0.05, X(d) + 0.05, 0.42, 0.53, ...side(s, 1.17, 1.38));
        });
        // the slim rods from the body past the box
        for (const d of [-0.56, 0.53]) {
          m.rod("bogieLight", [X(d), 0.43, s * 1.46], [X(d + 0.03), 0.96, s * 1.5], 0.022, 5);
          block(m, "bogieLight", X(d + 0.03) - 0.035, X(d + 0.03) + 0.035, 0.94, 1.06, ...side(s, HALF - 0.01, 1.53));
        }
      }
    });
    m.scope("brake gear", () => { for (const d of [-1.38, -0.77, 0.77, 1.38]) for (const s of [-1, 1]) m.rod("bogie", [xc + d, 0.3, s * 0.74], [xc + d * 0.98, 0.8, s * 0.74], 0.05, 4); });
  });
}

// --- the roof -----------------------------------------------------------------------------

/** A ribbed post insulator of `n` bells. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, n: number, r = 0.085): void {
  const ring = (k: number): Ring => ngon(6, k, 0, x, z), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { m.loft("insulator", ring(r), y0 + i * h, ring(r * 0.5), y0 + (i + 1) * h, i === n - 1); m.cap("insulator", ring(r), y0 + i * h, false); }
}
/** The brake resistors' hoods along x. */
export const HOODS = [-2.05, 2.03] as const;
const PANTO = 5.4;

function roof(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        const xc = e * PANTO;
        diamond(m, { xc, roofY: CROWN, baseY: 4.17, raised: e < 0, arm: 1.56, posts: false });
        // two cross beams on feet, long ribbed insulators lying on them, the drive's fat drum between
        m.scope("mount", () => {
          for (const d of [-0.88, 0.88]) {
            block(m, "pantograph", xc + d - 0.05, xc + d + 0.05, 3.9, 3.97, -0.98, 0.98);
            for (const z of [-0.93, 0.93]) block(m, "pantograph", xc + d - 0.04, xc + d + 0.04, 3.66, 3.905, z - 0.04, z + 0.04);
            for (const s of [-1, 1]) {
              const x = xc + d;
              for (let i = 0; i < 3; i++) { const [a, b] = side(s, 0.48 + i * 0.135, 0.615 + i * 0.135), q = (r: number): Ring => ngon(6, r, 0, x, 4.05); m.sweep("insulator", "z", q(s > 0 ? 0.045 : 0.08), a, q(s > 0 ? 0.08 : 0.045), b); }
              block(m, "pantograph", x - 0.03, x + 0.03, 3.96, 4.02, ...side(s, 0.88, 0.93));
            }
          }
        });
        m.scope("drive", () => { const q = (r: number): Ring => ngon(8, r, Math.PI / 8, 0, 4.0); m.sweep("pantograph", "x", q(0.17), xc - 0.3, q(0.17), xc + 0.3); m.sweep("pantograph", "x", q(0.08), xc - 0.45, q(0.17), xc - 0.3); m.sweep("pantograph", "x", q(0.17), xc + 0.3, q(0.08), xc + 0.45); });
      });
  });
  // low arched covers across the roof over open grids
  m.scope("resistor hoods", () => {
    HOODS.forEach((xc, i) => m.scope(`hood ${i + 1}`, () => {
      const top: Pt[] = [[-0.8, 3.98], [-0.8, 4.08], [-0.7, 4.17], [-0.52, 4.2], [0.52, 4.2], [0.7, 4.17], [0.8, 4.08], [0.8, 3.98]];
      m.sweep("hood", "x", top, xc - 0.36, top, xc + 0.36);
      block(m, "ribGap", xc - 0.28, xc + 0.28, 3.72, 3.99, -0.68, 0.68);
      for (let k = 0; k < 6; k++) block(m, "bogieLight", xc - 0.3, xc + 0.3, 3.74, 3.985, -0.625 + k * 0.25 - 0.022, -0.625 + k * 0.25 + 0.022);
      for (const [d, z] of [[-0.31, -0.74], [0.31, -0.74], [-0.31, 0.74], [0.31, 0.74]] as const) block(m, "bogieLight", xc + d - 0.03, xc + d + 0.03, 3.66, 3.985, z - 0.03, z + 0.03);
    }));
  });
  m.scope("low cover", () => m.loft("kerb", [[1.55, 0.75], [1.55, -0.75], [-1.6, -0.75], [-1.6, 0.75]], 3.72, [[1.45, 0.62], [1.45, -0.62], [-1.5, -0.62], [-1.5, 0.62]], 3.91));
  m.scope("main switch", () => {
    post(m, 1.22, 0.45, 3.9, 4.28, 4, 0.1);
    m.sweep("insulator", "x", ngon(8, 0.075, 0, 0.45, 4.33), 0.95, ngon(8, 0.075, 0, 0.45, 4.33), 1.36);
    post(m, -0.2, 0.3, 3.9, 4.2, 3, 0.1);
    for (const [x, z] of [[-1.12, -0.3], [-0.62, -0.3], [-0.87, 0.35]] as const) post(m, x, z, 3.9, 4.12, 2);
    m.rod("pantograph", [-1.12, 4.13, -0.3], [-0.62, 4.13, -0.3], 0.02, 4);
  });
  // the line: from pantograph to pantograph on short posts beside the hoods
  m.scope("high voltage line", () => {
    const posts: ReadonlyArray<readonly [number, number]> = [[-3.62, -0.72], [-3.3, -0.72], [3.3, 0.72], [3.66, 0.72], [2.92, 0.72], [0.62, 0.8], [-0.5, 0.85]];
    for (const [x, z] of posts) post(m, x, z, 3.7, 4.05, 2);
    const line = (...p: Vec3[]): void => { for (let i = 1; i < p.length; i++) m.rod("busbar", p[i - 1]!, p[i]!, 0.017, 4, i === 1 || i === p.length - 1); };
    line([3.66, 4.06, 0.72], [2.92, 4.06, 0.72], [2.0, 4.25, 0.55], [1.36, 4.33, 0.45]);
    line([0.95, 4.33, 0.45], [0.62, 4.06, 0.8], [-0.5, 4.06, 0.85], [-0.87, 4.13, 0.35], [-1.12, 4.13, -0.3], [-1.5, 4.25, -0.6], [-3.3, 4.06, -0.72], [-3.62, 4.06, -0.72], [-4.5, 4.12, -0.42]);
    line([3.66, 4.06, 0.72], [4.5, 4.12, 0.42]);
  });
  m.scope("ventilators", () => { for (const e of [-1, 1]) m.prism("kerb", ngon(8, 0.05, 0, e * 7.15, e * 0.85), 3.66, 3.86); });
}

export function sbbAe66(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({
    ...SBB_PALETTE, plateInk: c("#6d7170", 0.6), slat: l.chrome ? c("#46655b", 0.5) : c("#a3474a", 0.6), gap: c("#1b1c1e", 0.9), bolt: c("#2f2f30", 0.8), ribGap: c("#26231f", 0.85), hood: c("#6f6a60", 0.75), busbar: c("#8d5a3a", 0.5), ...l.palette,
  });
  m.scope("body", () => {
    m.scope("shell", () => shell(m, l));
    for (const e of [1, -1])
      m.scope(e > 0 ? "front end" : "rear end", () => {
        drawCabFace(m, face(l, e), e, TIP, SECTION, { sides: [], face: bands(l), roof: "roof", skirt: "sill", S: EAVE, A: FOOT, number: "" });
        beam(m, e);
      });
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => bodySide(m, s, l));
    m.scope("underframe", () => underframe(m, l));
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * PIVOT)); });
  m.scope("roof equipment", () => roof(m));
  return m;
}

/** For distant views (docs/models/lod.md): the rounded ends under the low dome, the chrome or white line, the row of panes, two long bogies. */
export function sbbAe66Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), line: Band[] = l.chrome ? [[SILL, BAND[0], "paint"], [BAND[0], BAND[1], "trim"], [BAND[1], EAVE, "paint"]] : [[SILL, FOOT, "sill"], [FOOT, 1.47, "line"], [1.47, EAVE, "paint"]];
  return locoLod({
    palette: { ...SBB_PALETTE, ...l.palette },
    shells: [{
      y0: SILL, hw: [[SILL, HALF], [EAVE, HALF], [CROWN, 0.95]],
      tip: [[SILL, TIP], [EAVE, TIP - 0.25], [CROWN, TIP - 1.2]],
      setback: [[SILL, 0.6], [EAVE, 0.65], [CROWN, 0.3]],
      side: [...line, [EAVE, CROWN, "roof"]],
      roof: "roof",
      endWindows: [{ u: [-SCREEN.lat[1], SCREEN.lat[1]], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [{ u: [-7.85, -6.85], y: [2.45, 3.3], mat: "lodGlass", mirror: true }, ...WINDOWS.map((u) => ({ u, y: ROW, mat: "lodGlass", optional: 1 }))],
    }],
    boxes: [{ name: "aprons", mat: "apron", x: [-8.15, 8.15], y: [0.2, SILL], w: 0.95, optional: 20 }, { name: "roof equipment", mat: "kerb", x: [-3.7, 3.7], y: [CROWN, 4.12], w: 0.6, optional: 5 }],
    gear: [-1, 1].map((k) => ({ xc: k * PIVOT, half: 2.75, top: SILL })),
  });
}
