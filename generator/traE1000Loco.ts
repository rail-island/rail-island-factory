// The E1000 power car behind its nose (traE1000Nose.ts): the straight body with its louvres, hatches
// and lines, the blunt end toward the coaches, the brake resistor and cooler boxes on the roof, the
// pantograph among brown insulators, the raked equipment case and the coil-sprung bogies. Measured on
// the photographs in assets/tra-e1000/ (SOURCES.md); lengths and wheels as published.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { Car, type CarFrame } from "./dmuKit.ts";
import { blockX, pantograph } from "./emuParts.ts";
import { coil } from "./cd163.ts";
import { onSide } from "./brIc225Nose.ts";
import { at, HALF, NOSE_JOIN } from "./traE1000Skin.ts";
import { drawNose, PAINT_Y } from "./traE1000Nose.ts";

/** Published: 17,211 mm over the couplers; the blunt end wall and the coupler's reach ahead of d 0. */
export const LOCO_LENGTH = 17.211;
const TIP = 0.03;
export const LOCO_WALL = 16.7;
/** The bogie centres behind the coupling plane, the wheelbase and the wheel. */
export const LOCO_BOGIES = [3.9, 14.2] as const;
export const LOCO_AXLES = 1.28;
const WHEEL = 0.47;
/** The number of the unit photographed at Changhua. */
const NUMBER = "E1047";

/** One side of a car: how d runs along x, and the section's half widths. */
export interface Side { m: MeshBuilder; X: (d: number) => number; half: readonly Pt[] }
/** A box of paint [d0, d1] x [y0, y1] on side s, following the section, `proud` off it. */
export function patch(S: Side, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void {
  const ys = [y0, ...S.half.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 1; i < ys.length; i++) {
    const a = ys[i - 1]!, b = ys[i]!, [p, q] = [S.X(d0), S.X(d1)];
    const [P, Q, R, T] = [onSide(S.half, p, a, s, proud), onSide(S.half, q, a, s, proud), onSide(S.half, q, b, s, proud), onSide(S.half, p, b, s, proud)];
    S.m.facets(mat, [P, Q, R, P, R, T], [0, at(S.half, a) - at(S.half, b), s * (b - a)]);
  }
}
/** Four thin lines round a panel. */
export function joint(S: Side, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w: number, proud: number): void {
  patch(S, s, mat, d0, d0 + w, y0, y1, proud); patch(S, s, mat, d1 - w, d1, y0, y1, proud);
  patch(S, s, mat, d0 + w, d1 - w, y0, y0 + w, proud); patch(S, s, mat, d0 + w, d1 - w, y1 - w, y1, proud);
}
/** Loose triangles in (u, v), u toward the reader's right, laid on side s round (d, y). */
export function decal(S: Side, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  S.m.facets(mat, tris.map(([u, v]) => onSide(S.half, S.X(d) + s * u, y + v, s, proud)), [0, 0, s]);
}
export function letters(S: Side, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, gap: number, stroke: number, slant: number, proud: number): void {
  decal(S, s, mat, strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u + v * slant, v]), d, y, proud);
}

/** The railway's emblem, `r` in radius: a ring broken at the top and at the middle, a rail's section standing in it. */
export function emblem(r: number): Pt[] {
  const out: Pt[] = [], w = r * 0.17, g = r * 0.09, P = Math.PI;
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt): void => { out.push(a, b, c, a, c, d); };
  const arc = (a0: number, a1: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, q = r - w;
      quad([r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)], [q * Math.cos(b), q * Math.sin(b)], [q * Math.cos(a), q * Math.sin(a)]);
    }
  };
  const c = Math.asin(g / r);
  arc(c, P / 2 - c, 5); arc(P / 2 + c, P - c, 5); arc(P + c, 2 * P - c, 10);
  const bar = (u: number, v0: number, v1: number): void => quad([-u, v0], [u, v0], [u, v1], [-u, v1]);
  bar(r * 0.84, g, g * 2.6); bar(r * 0.84, -g * 2.6, -g); bar(r * 0.07, -g, g);
  bar(r * 0.3, r * 0.58, r * 0.74); bar(r * 0.12, g * 2.6, r * 0.58); bar(r * 0.14, -r * 0.6, -g * 2.6); bar(r * 0.52, -r * 0.74, -r * 0.6);
  return out;
}

export const frameOf = (length: number): CarFrame => ({ kx: 1, ky: 1, kz: 1, centre: length / 2, sideH: 4, frontH: 4 });
/** The closed section of a half-width table, for the coach builder. */
export const sectionOf = (half: readonly Pt[]): Pt[] => {
  const crown = half[half.length - 1]!, side = half.slice(0, -1);
  return [...side.map(([y, z]): Pt => [z, y]), [0, crown[0]], ...[...side].reverse().map(([y, z]): Pt => [-z, y])];
};
/** The livery on a straight side, hem to crown (the builder lifts each division by 2.5 mm). */
export const liveryBands = (y0: number, silver: string, eaves: number, roof: string): Array<[number, number, string]> => [
  [y0, PAINT_Y.lower[0], silver], [PAINT_Y.lower[0], PAINT_Y.lower[1], "red"], [PAINT_Y.lower[1], PAINT_Y.upper[0], silver], [PAINT_Y.upper[0], PAINT_Y.upper[1], "red"],
  [PAINT_Y.upper[1], PAINT_Y.orange[0], silver], [PAINT_Y.orange[0], PAINT_Y.orange[1], "orange"], [PAINT_Y.orange[1], eaves, silver], [eaves, 3.9, roof],
];

/** Louvres [d0, d1] and the plain panel under each, right side (positive z) and left. */
interface SideWork { louvres: ReadonlyArray<readonly [number, number]>; panels: ReadonlyArray<readonly [number, number]>; hatches: ReadonlyArray<readonly [number, number]> }
const RIGHT: SideWork = { louvres: [[4.83, 5.4], [12.3, 12.96]], panels: [[4.67, 5.47], [12.15, 12.99]], hatches: [[13.09, 14.88], [14.9, 16.55]] };
const LEFT: SideWork = { louvres: [[4.83, 5.4], [13.45, 14.05]], panels: [[4.67, 5.47], [13.32, 14.13]], hatches: [] };

/** The power car about x = 0, its nose at +x. */
export function drawLoco(m: MeshBuilder): void {
  const car = new Car({}, frameOf(LOCO_LENGTH), m), h = LOCO_LENGTH / 2, X = (d: number): number => h - TIP - d;
  const S: Side = { m, X, half: HALF }, back = (d: number): number => LOCO_LENGTH - TIP - d;
  m.scope("body", () => {
    const v: Volume = { name: "body", section: sectionOf(HALF), plan: [[back(LOCO_WALL), 1.4425], [back(NOSE_JOIN), 1.4425]], bands: liveryBands(HALF[0]![0], "noseSilver", 3.36, "roofGrey") };
    car.volume(v);
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideWork(S, s, s > 0 ? RIGHT : LEFT));
  });
  m.scope("nose", () => drawNose(m, X, 1, NUMBER));
  m.scope("inner end", () => innerEnd(m, X));
  m.scope("roof", () => roof(m, X));
  m.scope("underframe", () => {
    for (const s of [-1, 1]) blockX(m, "underframe", X(2.2), X(16.4), 0.78, 0.905, s * 1.0 - 0.1, s * 1.0 + 0.1);
    equipment(m, X);
  });
  m.scope("running gear", () => LOCO_BOGIES.forEach((d, i) => m.scope(`bogie ${i + 1}`, () => bogie(car, X(d)))));
}

function sideWork(S: Side, s: number, w: SideWork): void {
  const m = S.m;
  w.louvres.forEach(([a, b], i) => m.scope(`louvre ${i + 1}`, () => {
    joint(S, s, "seamThin", a - 0.012, b + 0.012, 2.505, 3.125, 0.012, 0.005);
    patch(S, s, "slot", a + 0.07, b - 0.07, 2.6, 3.04, 0.007);
    // the blades stand out over the dark of the opening
    for (let k = 0; k < 9; k++) { const y = 2.612 + k * 0.048; blockX(m, "noseSilver", S.X(a + 0.075), S.X(b - 0.075), y, y + 0.02, s * 1.445, s * 1.463); }
  }));
  m.scope("panels", () => w.panels.forEach(([a, b]) => {
    joint(S, s, "seamThin", a, b, 1.975, 2.285, 0.01, 0.005);
    for (const d of [a + 0.05, (a + b) / 2, b - 0.05]) for (const y of [2.01, 2.25]) patch(S, s, "seamThin", d - 0.009, d + 0.009, y - 0.009, y + 0.009, 0.006);
  }));
  m.scope("hatches", () => w.hatches.forEach(([a, b]) => {
    joint(S, s, "seamThin", a, b, 1.25, 2.3, 0.01, 0.0055);
    for (let k = 0; k <= 4; k++) for (const y of [1.3, 2.255]) { const d = a + 0.05 + ((b - a - 0.1) * k) / 6; patch(S, s, "seamThin", d - 0.009, d + 0.009, y - 0.009, y + 0.009, 0.0065); }
  }));
  m.scope("emblem", () => decal(S, s, "emblemBlue", emblem(0.185), 8.8, 1.5, 0.005));
  m.scope("number", () => letters(S, s, "numberPale", NUMBER, 8.72, 0.985, 0.115, 0.085, 0.045, 0.018, 0.25, 0.005));
  m.scope("socket", () => { patch(S, s, "steel", 4.26, 4.41, 2.97, 3.04, 0.006); patch(S, s, "slot", 4.29, 4.38, 2.985, 3.025, 0.009); });
  if (s < 0) m.scope("end fittings", () => {
    joint(S, s, "seamThin", 15.8, 16.02, 1.37, 1.65, 0.012, 0.006);
    patch(S, s, "stepWhite", 15.88, 15.94, 1.42, 1.6, 0.011);
    patch(S, s, "seamThin", 16.28, 16.56, 1.4, 1.62, 0.006); patch(S, s, "caseGrey", 16.3, 16.54, 1.42, 1.6, 0.01);
  });
}

/** The blunt end toward the coaches: a flat wall with a door between dark posts, cables and the coupler. */
function innerEnd(m: MeshBuilder, X: (d: number) => number): void {
  const w = LOCO_WALL, B = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => blockX(m, mat, X(w + d0), X(w + d1), y0, y1, z0, z1);
  m.scope("door", () => {
    B("rubber", 0.004, 0.06, 1.0, 3.18, -0.5, -0.4); B("rubber", 0.004, 0.06, 1.0, 3.18, 0.4, 0.5); B("rubber", 0.004, 0.06, 3.08, 3.18, -0.4, 0.4);
    B("caseGrey", 0.004, 0.02, 1.02, 3.08, -0.4, 0.4); B("glass", 0.02, 0.026, 2.1, 2.8, -0.2, 0.2);
  });
  m.scope("sockets", () => { for (const z of [-1.0, 1.0]) { B("caseDark", 0.004, 0.09, 1.35, 1.6, z - 0.1, z + 0.1); m.rod("hose", [X(w + 0.08), 1.38, z], [X(w + 0.12), 1.05, z * 0.75], 0.022, 6); } });
  m.scope("coupler", () => { B("couplerDark", -0.5, 0.3, 0.78, 0.94, -0.1, 0.1); B("couplerGrey", 0.28, 0.47, 0.7, 1.02, -0.17, 0.17); });
  m.scope("buffer beam", () => B("underframe", -0.25, -0.01, 0.62, 0.899, -1.2, 1.2));
}

/** A box with a dark mesh toward the front and rear and plain sides: a resistor's or a cooler's casing. */
function casing(m: MeshBuilder, X: (d: number) => number, d0: number, d1: number, hw: number, y0: number, y1: number, ribs: number): void {
  blockX(m, "boxGrey", X(d0), X(d1), y0, y1, -hw, hw);
  const ahead = Math.sign(X(0) - X(1)), quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("boxGrey", [a, b, c, a, c, d], n);
  // the mesh is drawn where it is seen, over the cab
  for (const [d, k] of [[d0, -1], [d1, 1]] as const) {
    blockX(m, "slot", X(d), X(d + k * 0.012), y0 + 0.05, y1 - 0.03, -hw + 0.05, hw - 0.05);
    if (k > 0) continue;
    for (let i = 1; i < 8; i++) { const z = -hw + (2 * hw * i) / 8; const at = X(d + k * 0.022); quad([at, y0 + 0.05, z - 0.012], [at, y1 - 0.03, z - 0.012], [at, y1 - 0.03, z + 0.012], [at, y0 + 0.05, z + 0.012], [ahead, 0, 0]); }
    for (let i = 1; i < 4; i++) { const y = y0 + ((y1 - y0) * i) / 4; const at = X(d + k * 0.018); quad([at, y - 0.01, 0.05 - hw], [at, y + 0.01, 0.05 - hw], [at, y + 0.01, hw - 0.05], [at, y - 0.01, hw - 0.05], [ahead, 0, 0]); }
  }
  blockX(m, "slot", X(d0 + 0.06), X(d1 - 0.06), y1 - 0.001, y1 + 0.006, -hw + 0.08, hw - 0.08);
  for (let i = 1; i < ribs; i++) { const d = d0 + 0.06 + ((d1 - d0 - 0.12) * i) / ribs; const y = y1 + 0.012; quad([X(d - 0.02), y, 0.06 - hw], [X(d + 0.02), y, 0.06 - hw], [X(d + 0.02), y, hw - 0.06], [X(d - 0.02), y, hw - 0.06], [0, 1, 0]); }
  for (const s of [-1, 1]) {
    for (const d of [d0 + 0.02, d1 - 0.02]) blockX(m, "boxEdge", X(d - 0.018), X(d + 0.022), y0 + 0.004, y1 + 0.004, s * hw - 0.006, s * hw + 0.008);
    for (let i = 0; i < 4; i++) { const d = d0 + 0.2 + ((d1 - d0 - 0.4) * i) / 3; blockX(m, "caseDark", X(d - 0.05), X(d + 0.05), y0 - 0.16, y0 + 0.03, s * (hw - 0.14), s * (hw - 0.04)); }
  }
}

/** A tall ribbed insulator with a metal cap. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, sheds: number): void {
  m.prism("insulator", ngon(6, r * 0.62, 0, x, z), y0, y1);
  for (let i = 0; i < sheds; i++) { const y = y0 + ((y1 - y0) * (i + 0.55)) / sheds, ring = ngon(8, r, 0, x, z); m.loft("insulator", ring, y, ngon(8, r * 0.7, 0, x, z), y + 0.03); m.cap("insulator", ring, y, false); }
  m.prism("steel", ngon(8, r * 0.55, 0, x, z), y1, y1 + 0.035);
}

/** Lines over the straight roof, the hatches in the middle, the two casings, the insulators and the pantograph. */
function roof(m: MeshBuilder, X: (d: number) => number): void {
  m.scope("roof hatches", () => {
    // a flat-topped cover from behind the dome to the rear, its edges down to the eaves
    const cover = (y: number): Array<[number, number]> => [[-1.34, 3.37], [1.34, 3.37], [1.305, 3.43 + y], [1.15, 3.565 + y], [0.92, 3.695 + y], [0.65, 3.8 + y], [0.36, 3.875 + y], [-0.36, 3.875 + y], [-0.65, 3.8 + y], [-0.92, 3.695 + y], [-1.15, 3.565 + y], [-1.305, 3.43 + y]];
    m.sweep("roofGrey", "x", cover(0), X(16.45), cover(0), X(4.47));
    const gap = (d: number, y: number): void => { const o: Array<[number, number]> = [[1.308, 3.433], [1.153, 3.568], [0.922, 3.699], [0.651, 3.804], [0.36, 3.8795]]; for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = o[i]!, b = o[i + 1]!; m.facets("seamThin", [[X(d), a[1] + y, s * a[0]], [X(d + 0.014), a[1] + y, s * a[0]], [X(d + 0.014), b[1] + y, s * b[0]], [X(d), a[1] + y, s * a[0]], [X(d + 0.014), b[1] + y, s * b[0]], [X(d), b[1] + y, s * b[0]]], [0, 1, s]); } };
    for (const d of [5.55, 7.6, 9.2, 11.4, 13.2, 15.1]) gap(d, 0.002);
    // the raised frame ahead of the resistor
    blockX(m, "roofPale", X(4.75), X(6.35), 3.8, 3.905, -0.6, 0.6); blockX(m, "slot", X(4.95), X(6.2), 3.904, 3.911, -0.55, 0.55);
    for (const s of [-1, 1]) blockX(m, "seamThin", X(4.47), X(16.45), 3.355, 3.373, s * 1.352 - 0.012, s * 1.352 + 0.012);
  });
  m.scope("horn", () => {
    // the trumpet on its bracket at the car's right, a pale aerial plate on the crown
    m.rod("caseDark", [X(4.12), 3.78, 0.54], [X(4.12), 4.02, 0.54], 0.028, 6); m.rod("caseDark", [X(4.26), 4.06, 0.54], [X(4.02), 4.06, 0.54], 0.055, 10); m.rod("couplerGrey", [X(4.02), 4.06, 0.54], [X(3.97), 4.06, 0.54], 0.075, 10);
    m.prism("roofPale", ngon(8, 0.12, 0, X(4.42), 0.1), 3.86, 3.94); m.prism("steel", ngon(6, 0.03, 0, X(4.42), 0.1), 3.94, 4.02);
  });
  m.scope("brake resistor", () => casing(m, X, 6.6, 8.72, 0.75, 3.85, 4.235, 6));
  m.scope("cooler", () => casing(m, X, 9.72, 11.6, 0.9, 3.78, 4.14, 5));
  m.scope("high voltage", () => {
    for (const [d, z] of [[9.12, 0.45], [9.42, -0.5], [9.12, -0.05], [12.05, 0.5], [12.42, 0.5], [12.05, -0.5]] as const) post(m, X(d), z, 3.77, 4.08, 0.13, 2);
    for (const [d, z] of [[14.95, 0.52], [15.32, 0.52], [15.32, -0.52]] as const) post(m, X(d), z, 3.77, 4.02, 0.13, 2);
    blockX(m, "caseGrey", X(8.85), X(9.55), 3.78, 3.98, 0.62, 0.9);
    // the bar from the pantograph forward beside the cooler
    const bar: Vec3[] = [[X(14.95), 4.08, 0.52], [X(12.05), 4.12, 0.5], [X(11.65), 4.2, 0.55], [X(9.75), 4.2, 0.55], [X(9.12), 4.09, 0.45]];
    for (let i = 0; i + 1 < bar.length; i++) m.rod("steel", bar[i]!, bar[i + 1]!, 0.02, 6);
  });
  // a single arm, its knee toward the coaches
  m.scope("pantographs", () => m.scope("pantograph", () => pantograph(m, { x: X(13.92), roof: 3.86, hinge: 1, raised: true, lower: 1.62, upper: 1.5 })));
}

/** The transformer's case between the bogies, its ends raked and its sides drawn in, with latches along its panels. */
function equipment(m: MeshBuilder, X: (d: number) => number): void {
  m.scope("equipment case", () => {
    const top = 0.902, foot = 0.34;
    for (const s of [1, -1]) {
      const o: Vec3[] = [[X(6.04), top, s * 1.352], [X(11.63), top, s * 1.352], [X(11.08), foot, s * 1.24], [X(6.28), foot, s * 1.24]];
      m.facets("caseTaupe", [o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!], [0, -0.2, s]);
      const mid = o.map((p): Vec3 => [p[0], p[1], 0]);
      for (const [i, j, n] of [[0, 3, 1], [1, 2, -1]] as const) m.facets("caseTaupe", [o[i]!, o[j]!, mid[j]!, o[i]!, mid[j]!, mid[i]!], [n, -0.3, 0]);
      m.facets("caseDark", [o[3]!, o[2]!, mid[2]!, o[3]!, mid[2]!, mid[3]!], [0, -1, 0]);
      const on = (d: number, y: number, off: number): Vec3 => [X(d), y, s * (1.24 + (0.112 * (y - foot)) / (top - foot) + off)];
      const tile = (mat: string, d0: number, d1: number, y0: number, y1: number, off: number): void => { const q = [on(d0, y0, off), on(d1, y0, off), on(d1, y1, off), on(d0, y1, off)]; m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -0.2, s]); };
      for (const d of [7.72, 9.42]) tile("seamThin", d, d + 0.014, foot + 0.005, top - 0.005, 0.004);
      for (const d of [6.55, 7.3, 8.0, 8.62, 9.2, 9.75, 10.4, 11.0]) { tile("slot", d - 0.045, d + 0.045, 0.62, 0.69, 0.004); tile("steel", d - 0.025, d + 0.025, 0.64, 0.675, 0.009); }
      for (const d of [6.5, 7.6, 8.7, 9.8, 10.9]) tile("slot", d - 0.03, d + 0.03, 0.375, 0.41, 0.004);
    }
  });
  m.scope("steps", () => { for (const s of [-1, 1]) for (const d of [4.75, 13.0]) { blockX(m, "stepWhite", X(d - 0.17), X(d + 0.17), 0.866, 0.894, s * 1.2, s * 1.4); m.rod("stepWhite", [X(d), 0.87, s * 1.3], [X(d), 0.72, s * 1.3], 0.025, 6); } });
  m.scope("rail guards", () => { for (const s of [-1, 1]) blockX(m, "caseTaupe", X(2.07), X(2.3), 0.24, 0.9, s * 0.95 - 0.12, s * 0.95 + 0.12); });
}

/** The bogie at x: a frame high over the wheels dropped between them to a plank that carries two tall coil springs a side, axle boxes in deep guides with their own coils. */
function bogie(car: Car, x: number): void {
  const m = car.m, r = WHEEL, a = LOCO_AXLES, ay = r * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-a, a]) m.scope("wheelset", () => car.c.wheelset(x + dx, r));
    for (const s of [-1, 1]) {
      const Z = (z0: number, z1: number): [number, number] => (s > 0 ? [z0, z1] : [-z1, -z0]);
      const plate = (mat: string, p: Array<[number, number]>, z0: number, z1: number): void => { const z = Z(z0, z1); m.sweep(mat, "z", p, z[0], p, z[1]); };
      m.scope("frame", () => {
        plate("bogieGrey", [[x - 0.62, 0.3], [x + 0.62, 0.3], [x + 0.74, 0.44], [x + 0.62, 0.52], [x - 0.62, 0.52], [x - 0.74, 0.44]], 0.88, 1.2);
        for (const e of [-1, 1]) {
          plate("bogieGrey", [[x + e * 0.5, 0.3], [x + e * 0.72, 0.36], [x + e * 0.98, 0.62], [x + e * 0.98, 0.84], [x + e * 0.8, 0.8], [x + e * 0.56, 0.5]], 0.86, 1.06);
          plate("bogieGrey", [[x + e * 0.95, 0.68], [x + e * (a + 0.5), 0.68], [x + e * (a + 0.5), 0.8], [x + e * 0.95, 0.84]], 0.86, 1.06);
        }
      });
      m.scope("axle boxes", () => {
        for (const dx of [-a, a]) {
          const c = x + dx;
          plate("bogieGrey", [[c - 0.24, 0.72], [c - 0.24, 0.42], [c - 0.13, 0.2], [c + 0.13, 0.2], [c + 0.24, 0.42], [c + 0.24, 0.72]], 0.9, 1.1);
          blockX(m, "caseTaupe", c - 0.13, c + 0.13, 0.34, 0.62, ...Z(1.09, 1.17));
          const cap = ngon(12, 0.095, 0, c, ay).map((p): [number, number] => [p[0], p[1]]);
          m.sweep("steel", "z", cap, Z(1.165, 1.195)[0], cap, Z(1.165, 1.195)[1]);
          for (const d of [-0.3, 0.3]) coil(m, "springGrey", c + d, s * 1.0, 0.45, 0.7, 0.075, 1, 6);
          for (const d of [-0.3, 0.3]) blockX(m, "bogieGrey", c + d - 0.09, c + d + 0.09, 0.4, 0.455, ...Z(0.92, 1.08));
        }
      });
      m.scope("body springs", () => {
        for (const d of [-0.27, 0.27]) coil(m, "springGrey", x + d, s * 1.16, 0.44, 0.86, 0.165, 3, 8);
        blockX(m, "bogieGrey", x - 0.47, x + 0.47, 0.375, 0.445, ...Z(0.98, 1.33));
        blockX(m, "underframe", x - 0.47, x + 0.47, 0.855, 0.898, ...Z(0.98, 1.33));
        m.rod("steel", [x - 0.5, 0.41, s * 1.345], [x + 0.5, 0.41, s * 1.345], 0.025, 6);
        m.rod("steel", [x, 0.46, s * 1.28], [x, 0.84, s * 1.28], 0.032, 8);
        blockX(m, "steel", x - 0.1, x + 0.1, 0.33, 0.37, ...Z(1.25, 1.36));
      });
      m.scope("damper", () => { m.rod("couplerDark", [x + 0.98, 0.7, s * 1.13], [x + 0.55, 0.62, s * 1.15], 0.04, 8); });
    }
    m.scope("cross beams", () => { for (const d of [-0.45, 0.45]) blockX(m, "bogieGrey", x + d - 0.12, x + d + 0.12, 0.36, 0.6, -0.9, 0.9); blockX(m, "caseDark", x - 0.34, x + 0.34, 0.42, 0.7, -0.6, 0.6); });
  });
}
