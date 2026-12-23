// The cab of the NS SNG (nlSng.ts, assets/ns-sng/SOURCES.md), measured with cameras fitted jointly to
// five photographs of the class (2302, 2324, 2340, 2710 and the Lelystad unit; 40 points and their
// mirror images, the residual 1.4 - 2 px). Heights over the rail, d metres behind the middle of the
// bumper's crest (the tip), lateral positions from the centre line. The glass-fibre cab ends at a joint
// 2.26 m behind the tip, just ahead of the cab door.
//
// What makes it the CAF Civity's front: the grey bumper bulging out under a white ledge at 1.4 m, open
// over its middle for the coupler; the wedge lamps climbing from 0.72 m beside the centre at 1.6 m to
// 1.18 m at 2.08 m, wrapped round the corner; the windscreen raked 38 degrees, widening upward from
// 1.58 to 2.06 m, a shadow gap under the lip of the silver cap; the yellow pillars running into the
// roof; behind them the white band round the pointed side window, down to the skirt, and the blue wedge.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body: the joint ahead of the cab door. */
export const JOIN = 2.26;
/** The coupling plane ahead of the bumper: the coupler head reaches out of the open bay. */
export const REACH = 0.45;
/** The roof's shoulder (the head of the white line) and crown. */
export const SHOULDER = 3.33;
export const CROWN = 3.87;

/** The centre line, d by height: the bumper, the white ledge, the nose, the windscreen, the cap. */
const PROFILE: Pt[] = [
  [0.5, 0.2], [0.6, 0.07], [0.9, 0.03], [1.38, 0], [1.42, 0.01], [1.49, 0.05], [1.58, 0.1], [1.77, 0.15], [2.03, 0.26], [2.1, 0.33], [2.7, 0.79],
  [3.05, 1.04], [3.33, 1.18], [3.45, 1.23], [3.6, 1.36], [3.72, 1.54], [3.8, 1.74], [3.85, 2.0], [CROWN, JOIN],
];
/** The body's half width by height, and how far the cab's corners stand inside it over the side window. */
const HALF: Pt[] = [[0.5, 1.42], [0.84, 1.44], [SHOULDER, 1.39], [3.45, 1.378], [3.6, 1.29], [3.72, 1.13], [3.8, 0.91], [3.85, 0.57], [CROWN, 0]];
const INSET: Pt[] = [[3.0, 0], [SHOULDER, 0.03], [3.55, 0.08], [3.75, 0.09], [CROWN, 0]];
/** Where the flat of the face gives way to its corner. */
const FLAT: Pt[] = [[0.5, 0.75], [1.4, 0.75], [2.1, 0.76], [SHOULDER, 1.0], [3.6, 0.88], [3.8, 0.62], [3.85, 0.4], [CROWN, 0]];
/** The corner's depth back along the car: long, flat corners, tight only at the bumper's crest. */
const DEPTH: Pt[] = [[0.5, 1.9], [0.98, 1.95], [1.25, 1.6], [1.41, 1.42], [1.49, 1.58], [1.6, 1.75], [1.77, 1.88], [1.95, 1.95], [2.2, 1.72], [2.7, 1.3], [3.3, 0.92], [3.6, 0.65], [3.8, 0.35], [CROWN, 0.001]];
const BULGE: Pt[] = [[0.5, 0.08], [1.4, 0.1], [1.6, 0.05], [2.1, 0.06], [3.3, 0.13], [3.8, 0.08], [3.85, 0.02], [CROWN, 0]];
const ROWS: number[] = [0.5, 0.6, 0.98, 1.25, 1.4, 1.49, 1.6, 1.77, 1.95, 2.1, 2.4, 2.7, 3.05, SHOULDER, 3.47, 3.6, 3.72, 3.8, 3.85, CROWN];

// ---------------------------------------------------------------------------
// the paint's edges

/** The bumper's top by d: level round the front, falling to the yellow line's foot along the side. */
const BUMPER: Pt[] = [[0.3, 1.4], [0.38, 1.385], [0.48, 1.345], [0.66, 1.24], [0.9, 1.11], [1.14, 0.98], [1.27, 0.905], [1.4, 0.86], [1.57, 0.843], [JOIN, 0.84]];
/** The yellow line along the skirt's edge. */
const LINE_TOP = 0.955;
/** The yellow front's rear edge, d by height: from the lamp's tip up round the side window to the roof. */
const PILLAR: Pt[] = [[2.0, 0.72], [2.09, 0.79], [2.23, 0.9], [2.4, 1.0], [2.63, 1.18], [2.85, 1.35], [3.0, 1.49], [3.13, 1.68], [3.22, 1.87], [3.28, 2.05], [SHOULDER, JOIN + 0.1]];
/** The side window's black field in the white band, [d, y]: its tip low at the front, a straight sill rising to the cab door. */
const SIDE_WINDOW: Pt[] = [[JOIN + 0.1, 2.53], [1.89, 2.33], [1.56, 2.17], [1.32, 2.045], [1.24, 2.015], [1.16, 2.035], [1.07, 2.12], [1.01, 2.19], [1.015, 2.25], [1.09, 2.35], [1.25, 2.54], [1.45, 2.78], [1.62, 2.95], [1.85, 3.09], [2.08, 3.16], [JOIN + 0.1, 3.165]];
const SIDE_GLASS: Pt[] = [[2.2, 2.57], [1.87, 2.41], [1.56, 2.245], [1.3, 2.105], [1.22, 2.09], [1.13, 2.17], [1.09, 2.22], [1.17, 2.34], [1.32, 2.53], [1.5, 2.74], [1.67, 2.89], [1.88, 3.02], [2.08, 3.08], [2.2, 3.09]];
/** The blue wedge ahead of the cab door, [d, y]. */
const WEDGE: Pt[] = [[JOIN + 0.1, 2.4], [1.9, 2.195], [1.6, 2.045], [1.42, 1.955], [1.35, 1.9], [1.35, 1.84], [1.41, 1.77], [1.57, 1.665], [1.94, 1.41], [JOIN + 0.1, 1.1]];
/** The lamp wedge, [lat, y], and its clear cover inside the dark rim. */
const LAMP: Pt[] = [[0.7, 1.6], [0.76, 1.585], [0.9, 1.61], [1.02, 1.655], [1.1, 1.715], [1.155, 1.84], [1.19, 2.0], [1.19, 2.07], [1.16, 2.09], [1.06, 2.06], [0.92, 2.0], [0.82, 1.94], [0.755, 1.86], [0.72, 1.74]];
const COVER: Pt[] = [[0.745, 1.625], [0.89, 1.645], [1.0, 1.685], [1.075, 1.74], [1.125, 1.86], [1.16, 2.0], [1.155, 2.055], [1.07, 2.025], [0.93, 1.965], [0.84, 1.91], [0.785, 1.84], [0.755, 1.73]];
/** The bay in the bumper, [lat, y] of its right half. */
const BAY: Pt[] = [[0.845, 1.385], [0.77, 1.17], [0.69, 0.92], [0.645, 0.8], [0.58, 0.72], [0.48, 0.675]];
/** The windscreen's black field, [lat, y] of its right half from the middle of its foot. */
const SCREEN: Pt[] = [[0, 2.015], [0.32, 2.03], [0.58, 2.065], [0.79, 2.105], [0.88, 2.7], [1.025, 3.325]];
/** The silver cap's edge against the pillars, half width by height. */
const CAP: Pt[] = [[3.3, 1.02], [3.47, 1.08], [3.6, 1.085], [3.72, 1.01], [3.8, 0.86], [CROWN, 0.8]];

const both = (half: readonly Pt[]): Pt[] => [...half, ...[...half].reverse().map(([l, y]): Pt => [-l, y])];

/** Inside a polygon (ray casting). */
function within(x: number, y: number, pts: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const span = (pts: readonly Pt[]): readonly [number, number] => [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
/** A polygon seen from the side, on both sides of the cab. */
const onSide = (name: string, mat: string, pts: readonly Pt[]): NoseLayer => ({ name, mat, where: { y: span(pts) }, inside: (q: NoseQuery) => within(q.d, q.y, pts) });
/** A polygon seen from ahead. */
const ahead = (name: string, mat: string, pts: readonly Pt[], mirror = false): NoseLayer => ({
  name, mat, where: { face: true, y: span(pts) }, inside: (q: NoseQuery) => !(q.side && Math.abs(q.u) > 2) && within(mirror ? Math.abs(q.lat) : q.lat, q.y, pts),
});

const LAYERS: NoseLayer[] = [
  { name: "yellow line", mat: "yellow", where: { y: [0.5, LINE_TOP] }, inside: (q) => q.d > 1.1 && q.y < LINE_TOP },
  { name: "bumper", mat: "bumper", where: { y: [0.5, 1.4] }, inside: (q) => q.y < edgeAt(BUMPER, q.d) },
  { name: "yellow front", mat: "yellow", where: { y: [1.58, CROWN] }, inside: (q) => q.y > 1.585 + Math.max(0, q.d - 0.2) * 0.8 && q.d < edgeAt(PILLAR, q.y) },
  { name: "cap", mat: "capGrey", where: { y: [3.32, CROWN] }, inside: (q) => q.y > 3.32 && Math.abs(q.lat) < edgeAt(CAP, q.y) },
  ahead("windscreen surround", "black", both(SCREEN)),
  // the shadow gap under the cap's lip, deepest in the middle
  ahead("cap shadow", "recess", [[-1.02, 3.325], [-0.55, 3.265], [0, 3.235], [0.55, 3.265], [1.02, 3.325]]),
  ahead("windscreen", "cabGlass", [[-0.73, 2.22], [0.73, 2.22], [0.875, 3.03], [-0.875, 3.03]]),
  ahead("display pane", "cabGlass", [[-0.84, 3.075], [0.84, 3.075], [0.75, 3.215], [-0.75, 3.215]]),
  onSide("side window surround", "black", SIDE_WINDOW),
  onSide("side window", "cabGlass", SIDE_GLASS),
  onSide("blue wedge", "blue", WEDGE),
  ahead("lamp rims", "black", LAMP, true),
  ahead("lamp covers", "lampCover", COVER, true),
  // the open coupler bay
  ahead("coupler bay", NOSE_HOLE, both(BAY)),
];

// ---------------------------------------------------------------------------
// the NS emblem: two alike halves, each one folded stroke, about its centre, 1 wide and 0.45 tall

function mitred(path: readonly Pt[], w: number): Pt[] {
  const out: Pt[] = [], off: Pt[][] = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)]!, b = path[i]!, c = path[Math.min(path.length - 1, i + 1)]!;
    const n = (s: Pt, e: Pt): Pt => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [-(e[1] - s[1]) / l, (e[0] - s[0]) / l]; };
    const p0 = i === 0 ? n(b, c) : n(a, b), p1 = i === path.length - 1 ? p0 : n(b, c);
    const mx = p0[0] + p1[0], my = p0[1] + p1[1], k = (2 * w) / (mx * mx + my * my);
    return [[p[0] + mx * k, p[1] + my * k], [p[0] - mx * k, p[1] - my * k]];
  });
  for (let i = 0; i + 1 < off.length; i++) out.push(off[i]![0]!, off[i]![1]!, off[i + 1]![1]!, off[i]![0]!, off[i + 1]![1]!, off[i + 1]![0]!);
  return out;
}
const HALF_MARK: Pt[] = [
  ...mitred([[0.25, 0.225], [0.46, 0.0], [0.29, -0.185], [0.06, -0.185], [-0.11, -0.03], [-0.32, -0.03]], 0.04),
  // the bar's end, cut along the other half's arrow
  [-0.32, 0.01], [-0.32, -0.07], [-0.335, -0.07], [-0.32, 0.01], [-0.335, -0.07], [-0.39, 0.01],
];
/** The emblem's triangles, `w` wide. */
export const emblem = (w: number): Pt[] => [...HALF_MARK, ...HALF_MARK.map(([u, v]): Pt => [-u, -v])].map(([u, v]): Pt => [u * w, v * w]);

// ---------------------------------------------------------------------------
// what stands on the face

/** The open bay: its walls lead from the bumper's edge back to a dark bulkhead. */
function bay(m: MeshBuilder, n: CabNose): void {
  const ring = both(BAY).map(([l, y]): Pt => [l * 1.012, y > 1.3 ? y + 0.012 : y - 0.008]);
  const edge = ring.map(([l, y]): Vec3 => n.at(n.uAt(l, y), y).p), xb = n.s.e * (n.s.xTip - 1.0);
  const back = edge.map((p): Vec3 => [xb, p[1], p[2]]);
  const cy = 1.05;
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length, a = edge[i]!, b = edge[j]!, c = back[j]!, d = back[i]!;
    let ny = b[2] - a[2], nz = a[1] - b[1];
    if (ny * (cy - (a[1] + b[1]) / 2) - nz * ((a[2] + b[2]) / 2) < 0) { ny = -ny; nz = -nz; }
    const l = Math.hypot(ny, nz);
    m.facets("recess", [a, b, c, a, c, d], [0, ny / l, nz / l]);
  }
  const wall: Vec3[] = [];
  for (let i = 1; i + 1 < back.length; i++) wall.push(back[0]!, back[i]!, back[i + 1]!);
  m.facets("recess", wall, [n.s.e, 0, 0]);
}

/** A thin dark line across the face between two points, following it. */
function seam(n: CabNose, a: Pt, b: Pt, w: number, k: number, mat: string): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ox = (-(b[1] - a[1]) / l) * (w / 2), oy = ((b[0] - a[0]) / l) * (w / 2), tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const p = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * ox, a[1] + (b[1] - a[1]) * t + s * oy];
    const [t, u] = [i / k, (i + 1) / k];
    tris.push(p(t, 1), p(t, -1), p(u, -1), p(t, 1), p(u, -1), p(u, 1));
  }
  n.decal(mat, tris, 0.005);
}

function fittings(m: MeshBuilder, n: CabNose): void {
  const X = (d: number): number => n.s.e * (n.s.xTip - d);
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("bay", () => bay(m, n));
  m.scope("lamps", () => {
    // flush under the cover: a ring and its lens, laid on the corner's curve
    const disc = (mat: string, lat: number, y: number, r0: number, r1: number, sides: number, proud: number): void => {
      const tris: Pt[] = [], p = (r: number, i: number): Pt => [lat + r * Math.cos((2 * Math.PI * i) / sides), y + r * Math.sin((2 * Math.PI * i) / sides)];
      for (let i = 0; i < sides; i++) { tris.push(p(r0, i), p(r1, i), p(r1, i + 1)); if (r0 > 0) tris.push(p(r0, i), p(r1, i + 1), p(r0, i + 1)); }
      n.decal(mat, tris, proud);
    };
    for (const s of [1, -1]) {
      // the round headlight low in the wedge, the smaller tail and marker light in its tip
      m.scope("headlight", () => { disc("chrome", s * 0.965, 1.785, 0.062, 0.088, 14, 0.008); disc("lampHead", s * 0.965, 1.785, 0, 0.062, 14, 0.008); });
      m.scope("tail light", () => disc("lampRed", s * 1.078, 1.935, 0, 0.047, 12, 0.008));
    }
  });
  m.scope("cap lamp", () => {
    // the third headlight behind its trapezoid pane in the cap
    const plate = (mat: string, g: number, proud: number): void => {
      const y0 = 3.45 + g, y1 = 3.72 - g * 0.6, a = 0.33 - g, b = 0.45 - g, k = 3, tris: Pt[] = [];
      for (let i = 0; i < k; i++) for (let j = 0; j < 4; j++) {
        const at = (u: number, v: number): Pt => { const t = v / k, w = a + (b - a) * t; return [-w + (2 * w * u) / 4, y0 + (y1 - y0) * t]; };
        tris.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1));
      }
      n.decal(mat, tris, proud);
    };
    plate("black", 0, 0.012);
    plate("capPane", 0.022, 0.018);
    n.lamp(0, 3.56, 0.05, "lampHead", "chrome", 12, 0.0);
  });
  m.scope("hood seams", () => { for (const s of [1, -1]) { seam(n, [s * 0.42, 2.06], [s * 0.345, 1.585], 0.012, 6, "seamYellow"); seam(n, [s * 0.345, 1.585], [s * 0.3, 1.405], 0.012, 5, "seamWhite"); } });
  m.scope("emblem", () => {
    // each triangle cut finer, so that it follows the bowed face
    const t = emblem(0.34), out: Pt[] = [];
    for (let i = 0; i < t.length; i += 3) out.push(...t.slice(i, i + 3).map(([u, v]): Pt => [u, v + 1.77]));
    n.decal("logoGrey", out, 0.009);
  });
  m.scope("destination", () => {
    // "Zwolle" in amber (2324); the stroke font's v twice makes the w
    const w = 0.075, tris: Pt[] = [];
    for (const [ch, u] of [["Z", 0], ["v", 0.098], ["v", 0.15], ["o", 0.248], ["l", 0.33], ["l", 0.39], ["e", 0.465]] as const) tris.push(...strokeText(ch, u - 0.27, 3.09, 0.105, w, 0, false, 0.015));
    n.decal("displayLit", tris, 0.01);
  });
  m.scope("wiper", () => {
    // a pantograph wiper: two rods from the hood to the blade's middle, the blade parked upright
    const at = (l: number, y: number, proud: number): Vec3 => { const f = n.frameAt(l, y); return [f.p[0] + f.n[0] * proud, f.p[1] + f.n[1] * proud, f.p[2] + f.n[2] * proud]; };
    m.rod("wiper", at(0.2, 2.03, 0.03), at(0.47, 2.6, 0.05), 0.011, 5);
    m.rod("wiper", at(0.12, 2.03, 0.03), at(0.45, 2.57, 0.05), 0.009, 5);
    m.rod("wiper", at(0.42, 2.2, 0.028), at(0.47, 2.58, 0.032), 0.016, 5);
    m.rod("wiper", at(0.47, 2.58, 0.032), at(0.46, 2.95, 0.028), 0.016, 5);
  });
  m.scope("coupler head", () => {
    // the Scharfenberg head round the kit's own: its electrical box with the two warning signs, the head plate, the cone and the cup
    cube("couplerGrey", 0.0, -0.38, 1.06, 1.24, -0.27, 0.27);
    cube("couplerRed", 0.02, -0.3, 1.23, 1.262, -0.235, 0.235);
    cube("couplerPlate", -0.15, -0.41, 0.69, 1.04, -0.22, 0.22);
    cube("couplerGrey", 0.0, -0.33, 0.8, 1.0, 0.22, 0.32);
    cube("recess", 0.95, -0.15, 0.76, 0.96, -0.13, 0.13);
    for (const z of [0.195, -0.195]) m.facets("yellow", ([[0, 0.075], [-0.055, -0.04], [0.055, -0.04]] as Pt[]).map(([u, v]): Vec3 => [X(-0.384), 1.155 + v, z + u]), [n.s.e, 0, 0]);
    const disc = (z: number, r: number, d: number): Array<Vec3> => Array.from({ length: 12 }, (_, i): Vec3 => [X(d), 0.86 + r * Math.sin((Math.PI * i) / 6), z + r * Math.cos((Math.PI * i) / 6)]);
    m.scope("cone", () => m.slab("couplerGrey", disc(0.105, 0.09, -REACH), [X(0.1) - X(0), 0, 0]));
    m.scope("cup", () => m.slab("recess", disc(-0.105, 0.095, -0.416), [X(0.05) - X(0), 0, 0]));
    m.rod("couplerRed", [X(-0.36), 0.72, -0.05], [X(-0.42), 0.58, -0.2], 0.017, 6);
  });
  m.scope("plough", () => {
    // the black plough under the bumper, set back from it
    const plan: Pt[] = [[0.36, 0.55], [0.6, 1.0], [2.05, 1.12]];
    const ring: Pt[] = [...plan.map(([d, z]): Pt => [X(d), z]), ...[...plan].reverse().map(([d, z]): Pt => [X(d), -z])];
    m.slab("plough", ring.map(([x, z]): Vec3 => [x, 0.53, z]), [0, -0.26, 0]);
  });
}

export const SNG_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN - 0.02, reach: REACH, first: 9.2, roofFrom: 9, tolerance: 0.035, rowCrossings: true, cols: [4, 5, 1, 1],
  profile: PROFILE, bulge: BULGE, planInset: INSET, cornerDepth: DEPTH, rows: ROWS,
  corner: [...new Set([...HALF, ...FLAT, ...INSET].map((p) => p[0]))].sort((a, b) => a - b).map((y): Pt => [y, Math.max(0.02, edgeAt(HALF, y) - edgeAt(INSET, y) - edgeAt(FLAT, y))]),
  wrap: true,
  bands: () => [[0, 9, "white"]],
  panes: [],
  layers: LAYERS,
  lodBands: [[0, 1.4, "bumper"], [1.4, 1.62, "white"], [1.62, 3.4, "yellow"], [3.4, 9, "capGrey"]],
  lodGlass: { hw: 0.85, y: [2.1, 3.25] },
  fittings,
};
