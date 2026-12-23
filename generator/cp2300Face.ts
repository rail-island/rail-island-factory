// The cab of the CP 2300 / 2400 (cp2300.ts): the red glass-fibre hood that leans back over the cab,
// the thick raised frame round its windscreen and panel, the lamp boxes, the bumper blocks, the
// plough and the coupler's plate. See docs/models/cp-2300.md.
//
// Measured on (assets/cp-2300/): photo-uqe-2461 straight on (433 px/m of the enlarged crop across the
// 3.016 m body; heights and widths corrected for the depth), photo-2314 at Rossio (the hood's steps),
// and photo-2309 at Campolide for the side: a projective fit over its two doors (6.5 m apart, the
// trailer's spacing in photo-urbano-rego over the known car length) puts the seam behind the hood
// 0.70 m behind the tip at the red's foot and 1.68 m at the gutter, a lean of 24 degrees; the
// windscreen's plane leans 26 degrees, the lamp panel under it stands upright.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** The units drawn: 2309 (at Campolide, by the photograph's own title: the digits on it are too small to read with certainty) in the first scheme, 2403 in the USGL years. */
export const CP2300_NUMBERS = { original: "2309", usgl: "2403" } as const;
/** Where the face meets the body's square end: behind the hood's seam at the gutter. */
export const CP2300_JOIN = 1.76;
/** The coupler's head ahead of the hood's tip. */
export const CP2300_REACH = 0.2;
/** Crown and shoulder (3,880 mm over all less the wheel wear; the roof's arc is 0.3 m deep). */
export const CP2300_CROWN = 3.85;
export const CP2300_SHOULDER = 3.55;
/** The hood's foot, the crease over the lamp panel, the dished panel's foot, the windscreen's foot. */
export const HOOD_FOOT = 1.32;
const CREASE = 1.885;
const PANEL_FOOT = 1.985;
const SCREEN_FOOT = 2.43;
/** The hood's leaning front plane over the crease (m behind the tip a metre up), and how deep the windscreen and the panel lie in it. */
const LEAN = 0.48;
const DISH = 0.075;
/** The hood's corners in plan: the flat front's half width, the bow over it, the corner's width and its depth back along the car. */
const CHEEK = 1.2, BULGE = 0.04, CORNER = 0.3, SWEEP = 0.62;
const planeD = (y: number) => 0.02 + LEAN * (y - CREASE);

/** The seam between the hood and the stainless body, [y, d behind the tip]. */
export const CP2300_SEAM: Pt[] = [[HOOD_FOOT, 0.7], [CP2300_SHOULDER, 1.68], [CP2300_CROWN, 1.7]];

// the lamp panel upright, the leaning plane, the hood's roof
const PROFILE: Pt[] = [[HOOD_FOOT, 0.02], [1.42, 0], [CREASE, 0.02], [3.72, planeD(3.72)], [3.8, 1.0], [3.83, 1.25], [CP2300_CROWN, 1.7]];

/** Inside the frame the skin lies DISH deeper: up to the face's flat half width (its next column stands under the frame), between the frame's foot and its arch. */
const inDish = (lat: number, y: number) => Math.abs(lat) < 1.25 && y > 1.94 && y < 3.71;

/** The dished panel's outline half width, the frame's arch over the windscreen (its rise from the corners to the middle). */
const DISH_W = 1.19;
const ARCH: Pt = [3.53, 3.7];
const archY = (lat: number, grow = 0) => ARCH[1] + grow - (ARCH[1] - ARCH[0]) * (lat / DISH_W) ** 2;

/** The frame's four edges from the glass outward: how far outside the dish on the sides and at the top, its foot's height, the bottom corners' radius. */
const EDGES: ReadonlyArray<{ side: number; top: number; foot: number; r: number }> = [
  { side: 0, top: 0, foot: PANEL_FOOT, r: 0.2 },
  { side: 0.045, top: 0.035, foot: 1.9, r: 0.23 },
  { side: 0.185, top: 0.09, foot: 1.885, r: 0.3 },
  { side: 0.215, top: 0.105, foot: 1.87, r: 0.32 },
];

/** An edge of the frame as a closed outline [lat, y], counter-clockwise from the left foot's corner; the same count for every edge. */
function outline(e: { side: number; top: number; foot: number; r: number }): Pt[] {
  const w = DISH_W + e.side, out: Pt[] = [], K = 5;
  for (let i = 0; i <= K; i++) { const a = Math.PI + (i / K) * (Math.PI / 2); out.push([-w + e.r + e.r * Math.cos(a), e.foot + e.r + e.r * Math.sin(a)]); }
  for (const t of [-0.5, 0, 0.5]) out.push([t * w, e.foot]);
  for (let i = 0; i <= K; i++) { const a = -Math.PI / 2 + (i / K) * (Math.PI / 2); out.push([w - e.r + e.r * Math.cos(a), e.foot + e.r + e.r * Math.sin(a)]); }
  const corner = archY(DISH_W) + e.top;
  for (const t of [0.35, 0.7]) out.push([w, e.foot + e.r + t * (corner - e.foot - e.r)]);
  for (let i = 0; i <= 8; i++) { const l = 1 - i / 4; out.push([l * w, archY(l * DISH_W, e.top)]); }
  for (const t of [0.7, 0.35]) out.push([-w, e.foot + e.r + t * (corner - e.foot - e.r)]);
  return out;
}

/** The green plate of the USGL years: the dished panel's foot under y, its lower corners the frame's. */
export const CP2300_PLATE_TOP = 2.25;
export function cp2300Plate(): Pt[] {
  const o = outline({ side: -0.004, top: 0, foot: PANEL_FOOT + 0.004, r: 0.2 }), w = DISH_W - 0.004;
  return [...o.slice(0, 15), [w, CP2300_PLATE_TOP], [-w, CP2300_PLATE_TOP]];
}

/** The dark surround: the windscreen's foot up to the frame's arch. */
const SCREEN: Pt[] = [[-DISH_W, SCREEN_FOOT], [DISH_W, SCREEN_FOOT], ...Array.from({ length: 9 }, (_, i): Pt => { const l = (1 - i / 4) * DISH_W; return [l, archY(l)]; })];

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** The raised frame: a wide bevel up from the dish, the rounded face, a step down to the hood outside it. */
function frame(m: MeshBuilder, n: CabNose): void {
  const len = Math.hypot(1, LEAN), out: Vec3 = [n.s.e / len, LEAN / len, 0];
  // the frame stands on the hood as it would run without the dish: the leaning plane, its cheeks sweeping back like the skin's corners
  const cheek = (lat: number) => BULGE * Math.min(1, lat / CHEEK) ** 2 + SWEEP * (1 - Math.sqrt(1 - (Math.max(0, lat - CHEEK) / CORNER) ** 2));
  // how far each edge stands off that along the plane's normal: the frame's foot runs out flush into the lamp panel's crease
  const rise = (y: number) => Math.min(1, Math.max(0, (y - 1.92) / 0.3));
  const lift = (k: number, y: number) => (k === 1 ? 0.01 + 0.035 * rise(y) : k === 2 ? 0.012 + 0.043 * rise(y) : -0.045);
  const ring = EDGES.map((e, k) => outline(e).map(([lat, y]): Vec3 =>
    k === 0 ? add(n.at(n.uAt(lat, y), y).p, out, -0.01) : add([n.s.e * (n.s.xTip - planeD(y) - cheek(Math.abs(lat))), y, -n.s.e * lat], out, lift(k, y))));
  for (let k = 0; k < 3; k++) {
    const [a, b] = [ring[k]!, ring[k + 1]!];
    m.scope(["bevel", "face", "step"][k]!, () => a.forEach((_, i) => {
      const j = (i + 1) % a.length;
      m.facets(k === 2 ? "redD" : "red", [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], out);
    }));
  }
}

/** The running number on the sloped foot of the frame, to the right (photo-uqe-2403). */
function footNumber(m: MeshBuilder, n: CabNose, text: string): void {
  const len = Math.hypot(1, LEAN), out: Vec3 = [n.s.e / len, LEAN / len, 0], [y0, y1] = [EDGES[1]!.foot, PANEL_FOOT];
  const at = (lat: number, y: number): Vec3 => {
    const [a, b] = [add(n.at(n.uAt(lat, y0), y0).p, out, 0.008), add(n.at(n.uAt(lat, y1), y1).p, out, -0.01)], t = (y - y0) / (y1 - y0);
    return add(add(a, add(b, a, -1), t), out, 0.004);
  };
  const h = 0.058;
  m.facets("numInk", strokeText(text, 0.44, y0 + 0.013, h, h * 0.6, h * 0.2, false, h * 0.17).map(([lat, y]) => at(lat, y)), out);
}

/** Lettering on the dish's flat plane: a decal without the kit's finer cutting. */
function plain(n: CabNose, mat: string, text: string, lat0: number, y: number, h: number, proud: number, stroke = 0.13): void {
  n.decal(mat, strokeText(text, lat0, y, h, h * 0.62, h * 0.2, false, h * stroke), proud);
}

/** A convex solid between a lower and an upper outline of as many points [x, y, z]. */
function solid(m: MeshBuilder, mat: string, lower: Vec3[], upper: Vec3[]): void {
  const all = [...lower, ...upper];
  const mid = all.reduce((s, p): Vec3 => add(s, p), [0, 0, 0] as Vec3).map((v) => v / all.length) as Vec3;
  const face = (pts: Vec3[]) => {
    const c = pts.reduce((s, p): Vec3 => add(s, p), [0, 0, 0] as Vec3).map((v) => v / pts.length) as Vec3;
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
    m.facets(mat, tris, add(c, mid, -1));
  };
  lower.forEach((_, i) => { const j = (i + 1) % lower.length; face([lower[i]!, lower[j]!, upper[j]!, upper[i]!]); });
  face(lower);
  face(upper);
}

/** The bumper blocks, the plough and the coupler's plate under the hood. */
function underHood(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e;
  const P = (d: number, y: number, z: number): Vec3 => [e * (n.s.xTip - d), y, z];
  const level = (pts: readonly Pt[], y: number, s: number): Vec3[] => pts.map(([z, d]) => P(d, y, s * z));
  for (const s of [1, -1]) {
    // [half width, d]: the block runs round the hood's corner back to the seam
    const bumper: Pt[] = [[0.72, -0.05], [1.2, -0.03], [1.45, 0.16], [1.53, 0.42], [1.53, 0.77], [0.72, 0.77]];
    m.scope("bumper", () => solid(m, "bumperG", level(bumper, 1.12, s), level(bumper, 1.316, s)));
    const cheek: Pt[] = [[0.665, 0.08], [1.24, 0.1], [1.45, 0.3], [1.46, 0.88], [0.665, 0.88]];
    m.scope("cheek", () => solid(m, "skirtG", level(cheek, 0.83, s), level(cheek, 1.12, s)));
    // the plough's blade: narrowing and coming forward toward its foot, which rises to the outside
    const foot: Vec3[] = [P(-0.03, 0.27, s * 0.41), P(0.1, 0.3, s * 0.95), P(0.28, 0.32, s * 1.21), P(0.8, 0.32, s * 1.21), P(0.8, 0.27, s * 0.41)];
    m.scope("plough blade", () => solid(m, "ploughG", foot, level(cheek, 0.83, s)));
  }
  m.scope("plough foot", () => solid(m, "ploughG",
    [P(-0.03, 0.27, -0.41), P(-0.07, 0.24, 0), P(-0.03, 0.27, 0.41), P(0.12, 0.27, 0.41), P(0.12, 0.27, -0.41)],
    [P(-0.02, 0.41, -0.46), P(-0.06, 0.41, 0), P(-0.02, 0.41, 0.46), P(0.12, 0.41, 0.46), P(0.12, 0.41, -0.46)]));
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => {
    const r: Pt[] = [[z0, d0], [z1, d0], [z1, d1], [z0, d1]];
    solid(m, mat, r.map(([z, d]) => P(d, y0, z)), r.map(([z, d]) => P(d, y1, z)));
  };
  m.scope("coupler pocket", () => {
    box("recess", 0.3, 0.74, 0.25, 1.3, -0.655, 0.655);
    // the dark front wall and floor of the body under the hood
    box("recess", 0.74, 1.72, 0.889, 1.3, -1.4, 1.4);
  });
  m.scope("coupler plate", () => {
    box("under", 0.0, 0.1, 0.8, 1.15, -0.45, 0.45);
    box("couplerG", -0.09, 0.12, 1.15, 1.18, -0.48, 0.48);
    for (const s of [1, -1]) box("couplerG", -0.08, 0.02, 0.82, 1.13, s * 0.31, s * 0.43);
    // the coupler's face on the coupling plane: a cone and a funnel (photo-uqe-2461)
    box("knuckle", -0.15, 0.02, 0.84, 1.12, -0.24, 0.24);
    const tip = n.s.xTip;
    m.sweep("couplerG", "x", ngon(8, 0.085, 0, 0.11, 0.99), Math.min(e * tip, e * (tip + 0.2)), ngon(8, 0.085, 0, 0.11, 0.99), Math.max(e * tip, e * (tip + 0.2)));
    // the hoses hanging under it
    for (const z of [-0.3, -0.12, 0.14, 0.32]) box("recess", 0.06, 0.12, 0.45, 0.82, z - 0.025, z + 0.025);
  });
}

/** Everything that stands on the hood: the frame, the windscreen's seams, the display's text, the livery's plate lettering. */
function fittings(m: MeshBuilder, n: CabNose): void {
  m.scope("raised frame", () => frame(m, n));
  const usgl = m.materials()["plateG"] !== undefined;
  m.scope("running number", () => footNumber(m, n, CP2300_NUMBERS[usgl ? "usgl" : "original"]));
  m.scope("display text", () => plain(n, "led", "SINTRA", -strokeWidth("SINTRA", 0.13 * 0.62, 0.13 * 0.2) / 2, 3.4, 0.13, 0.006, 0.16));
  m.scope("wipers", () => {
    // upright beside the pillar, both leaning the same way: the bright arm and the black blade (photo-uqe-2461)
    for (const l of [-0.27, 0.27]) for (const [mat, a, b, t] of [["rail", 2.45, 2.85, 0.014], ["black", 2.85, 3.15, 0.009]] as const) {
      const at = (y: number) => l + (y - 2.45) * 0.05;
      n.decal(mat, [[at(a) - t, a], [at(a) + t, a], [at(b) + t, b], [at(a) - t, a], [at(b) + t, b], [at(b) - t, b]], 0.03);
    }
  });
  if (usgl) m.scope("plate lettering", () => {
    // the plate of photo-uqe-2403: the railway's linked emblem in outline and the unit's name in two lines
    plain(n, "plateText", "UNIDADE DE SUBURBANOS", -0.32, 2.142, 0.068, 0.006);
    plain(n, "plateText", "DA GRANDE LISBOA", -0.32, 2.035, 0.068, 0.006);
    const tris: Pt[] = [], t = 0.011;
    for (const line of [
      [[-0.86, 2.2], [-0.91, 2.222], [-1.03, 2.215], [-1.09, 2.165], [-1.1, 2.1], [-1.05, 2.045], [-0.93, 2.035], [-0.87, 2.055], [-0.76, 2.2], [-0.7, 2.22], [-0.6, 2.21], [-0.555, 2.165], [-0.58, 2.11], [-0.65, 2.085], [-0.76, 2.085], [-0.81, 2.02]],
      [[-0.9, 2.165], [-1.0, 2.165], [-1.04, 2.125], [-1.01, 2.09], [-0.92, 2.09]],
      [[-0.73, 2.13], [-0.7, 2.165], [-0.63, 2.165], [-0.62, 2.135], [-0.73, 2.13]],
    ] as Pt[][]) for (let i = 0; i + 1 < line.length; i++) {
      const p = line[i]!, q = line[i + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [a, b] = [(-(q[1] - p[1]) / l) * t, ((q[0] - p[0]) / l) * t];
      tris.push([p[0] - a, p[1] - b], [q[0] - a, q[1] - b], [q[0] + a, q[1] + b], [p[0] - a, p[1] - b], [q[0] + a, q[1] + b], [p[0] + a, p[1] + b]);
    }
    n.decal("plateText", tris, 0.006);
  });
  m.scope("under the hood", () => underHood(m, n));
}

const lampBox = (sd: number) => [
  // a raised red lip, the glazed box in it: the head lamp outside, the red tail lamp, the amber one
  { lat: sd * 0.69, y: 1.55, w: 0.72, h: 0.32, r: 0.11, proud: 0.014, depth: 0.03, mat: "redD" },
  { lat: sd * 0.69, y: 1.55, w: 0.62, h: 0.23, r: 0.08, proud: 0.02, depth: 0.03, mat: "lampPod", lamps: [[sd * 0.19, 0.095, "lampHead"], [sd * 0.02, 0.07, "lampRed"], [-sd * 0.14, 0.07, "amber"]] as const },
];

export const CP2300_FACE: SeriesCabFace = {
  // `first` keeps the passenger cabin behind the cab and its door
  dJoin: CP2300_JOIN, joinBack: CP2300_SEAM, dSide: 0.5, reach: CP2300_REACH, first: 4.75, roofFrom: CP2300_CROWN + 1, bulge: BULGE, tolerance: 0.02, cols: [3, 4, 1, 1],
  profile: PROFILE,
  corner: [[HOOD_FOOT, CORNER], [CP2300_SHOULDER, CORNER], [3.75, 0.25], [CP2300_CROWN, 0.02]],
  // the corners sweep back further than they are wide: the hood's cheeks behind the frame
  cornerDepth: [[HOOD_FOOT, 0.42], [CREASE, 0.5], [2.4, SWEEP], [CP2300_SHOULDER, SWEEP], [3.75, 0.4], [CP2300_CROWN, 0.02]],
  rows: [HOOD_FOOT, 1.42, CREASE, 1.96, 2.7, 3.3, CP2300_SHOULDER, 3.62, 3.68, 3.74, 3.8, 3.83, CP2300_CROWN],
  bands: () => [[0, 9, "red"]], wrap: true,
  reshape: (lat, y, d) => (inDish(lat, y) ? d + DISH : d),
  lod: { profile: [[0.6, 0.35], [1.12, 0.05], [HOOD_FOOT, 0], [CREASE, 0.03], [CP2300_SHOULDER, 0.84], [CP2300_CROWN, CP2300_JOIN]], corner: [[0.6, 0.3], [CP2300_SHOULDER, 0.3], [CP2300_CROWN, 0.02]], rows: [0.6, HOOD_FOOT, CREASE, CP2300_SHOULDER, CP2300_CROWN] },
  lodBands: [[0, HOOD_FOOT, "skirtG"], [HOOD_FOOT, 9, "red"]],
  lodGlass: { hw: 1.12, y: [SCREEN_FOOT + 0.03, 3.45] },
  fields: [{ mat: "cabMask", pts: SCREEN }],
  panes: [
    { lat: [-1.14, -0.09], y: [2.455, 3.27], r: 0.03 },
    { lat: [0.09, 1.14], y: [2.455, 3.27], r: 0.03 },
    { lat: [-0.46, 0.46], y: [3.35, 3.57], r: 0.02, mat: "display" },
  ],
  pods: [...lampBox(1), ...lampBox(-1)],
  fittings,
};

/** The aerial on the cab roof: a stub on its foot. */
export function cp2300Aerial(m: MeshBuilder, x: number, z: number): void {
  m.prism("boxG", ngon(6, 0.07, 0, x, z), CP2300_CROWN - 0.12, CP2300_CROWN + 0.06);
  m.prism("ac", ngon(6, 0.028, 0, x, z), CP2300_CROWN + 0.06, CP2300_CROWN + 0.5);
}
