// The Prague Metro M1's cab (pragueMetroM1.ts): the front and the cab's sides back to the body as one painted
// surface (seriesCab.ts, cabNose.ts), the lamps, emblem and lettering on it, the coupler and the mirrors.
//
// Measured in one adjustment of five cameras on assets/prague-metro-m1/ (4174 and 4176 at Kacerov, the row of
// units there, 4195 at Hlavni nadrazi, 4178 on the test track): 90 points, 1.3 px mean error, the scale from the
// 2.712 m width. d behind the emblem's plane, y over the rail, lat across:
//   the cab module's joint d 1.31; the cab door d 0.56 (foot) - 0.70 (head) to the joint, y 1.13 - 3.09;
//   the windscreen's foot y 1.48 at the middle, 1.53 at lat 1.15, 1.62 at its corner (lat 1.30, d 0.36), the
//   line running on under the cab door's window, 1.70 to 1.88 at the joint; its head y 3.48, d 0.82 at the
//   middle; its corner at y 3.05 d 0.64, lat 1.26; the red pillar from there to the cab door;
//   the lamps lat 0.73 (foot) / 0.77 (head) - 1.30, y 1.16 - 1.43, d 0.05 - 0.28; the emblem 0.34 m wide,
//   y 1.12 - 1.31; the chin's crease y 1.10, its foot y 0.53; the coupler's opening half width 0.72, y 0.62 - 0.965;
//   the slots behind the chin d 0.45 - 1.16, y 0.865 - 1.07 and 0.545 - 0.75; the mirrors y 2.51 - 3.08, d 0.25,
//   their arms from d 0.83, y 3.29; the coupler's head d -0.31, y 0.83, 0.47 m wide.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { CabNose, NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

export type At = (d: number) => number;

/** The body's section: half width at the belly and at the shoulder, belly, shoulder, crown, skirt top and bottom, the roof arc's power. */
export const M1_BODY = { W: 1.356, lean: 0.993, Y: 1.0, S: 3.285, C: 3.67, A: 0.85, B: 0.81, foot: 0.985, roofPower: 2.7 } as const;
/** The cab module's joint and the coupling plane's reach ahead of the emblem's plane. */
export const JOIN = 1.31;
export const REACH = 0.36;
/** The bands along the side: the red stripe, the black window band. */
export const STRIPE: Pt = [1.54, 1.775];
export const BAND: Pt = [1.94, 3.04];

/** Half width of the flat side at height y (belly to shoulder). */
export const sideW = (y: number): number => M1_BODY.W * (1 - ((1 - M1_BODY.lean) * (Math.max(y, M1_BODY.Y) - M1_BODY.Y)) / (M1_BODY.S - M1_BODY.Y));

// ---------------------------------------------------------------------------
// The surface

const CHIN = 0.53;
const PROFILE: Pt[] = [
  [CHIN, 0.4], [0.62, 0.33], [0.81, 0.19], [0.965, 0.09], [1.1, 0.0], [1.3, 0.0], [1.48, 0.02], [1.62, 0.055], [2.1, 0.2], [2.6, 0.37], [3.05, 0.545], [3.3, 0.68], [3.48, 0.82],
  [3.56, 0.9], [3.62, 0.99], [3.655, 1.12], [M1_BODY.C, JOIN],
];
/** The cab door: its front edge by height, sill and head. */
export const CAB_DOOR = { front: [[1.13, 0.56], [3.09, 0.7]] as Pt[], y: [1.13, 3.09] as const };
/** The rising line under the red pillar and the cab door's window, y by d. */
export const RISE: Pt[] = [[0.3, 1.8], [0.355, 1.625], [0.59, 1.695], [JOIN, 1.88]];
/** The windscreen: its foot by lateral distance, its head, and the edge round the corner (u by height, cabNose.ts). */
export const SCREEN_FOOT: Pt[] = [[0, 1.48], [0.8, 1.487], [1.05, 1.51], [1.2, 1.555], [1.31, 1.625]];
export const SCREEN_HEAD = 3.48;
const CORNER_U: Pt[] = [[1.48, 1.667], [3.12, 1.667], [3.25, 1.62], [3.36, 1.46], [3.43, 1.22], [SCREEN_HEAD, 0.92]];
/** Where the black head of the glass with the destination display starts. */
const DISPLAY_FOOT = 3.12;

const inScreen = (q: NoseQuery, k: number): boolean => {
  const u = Math.abs(q.u);
  return q.y >= edgeAt(SCREEN_FOOT, Math.abs(q.lat)) + k && q.y <= SCREEN_HEAD - k && u <= edgeAt(CORNER_U, Math.min(SCREEN_HEAD, q.y + k * 0.8)) - (u > 1 ? k * 1.9 : 0);
};
const inPoly = (x: number, y: number, pts: readonly Pt[]): boolean => {
  let inside = false;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
    if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) inside = !inside;
  }
  return inside;
};
/** The two dark slots behind the chin, [d, y]: pointed ahead, arched on top. */
const SLOTS: Pt[][] = [
  [[1.155, 0.866], [1.155, 1.07], [0.95, 1.05], [0.72, 0.985], [0.46, 0.866]],
  [[1.1, 0.556], [1.1, 0.745], [0.95, 0.735], [0.76, 0.68], [0.52, 0.556]],
];

/** A lamp unit's outline on the viewer's right, [lat, y], its inner side slanted, set in by k. */
export const lampUnit = (k: number): Pt[] => [[0.728 + k * 1.05, 1.166 + k], [1.303 - k, 1.159 + k], [1.303 - k, 1.434 - k], [0.772 + k * 0.95, 1.41 - k]];
const mirrored = (pts: readonly Pt[], s: number): Pt[] => (s > 0 ? pts.map((p): Pt => [p[0], p[1]]) : pts.map((_, i): Pt => { const p = pts[pts.length - 1 - i]!; return [-p[0], p[1]]; }));

const ROWS = [...new Set([...PROFILE.map((p) => p[0]), 2.35, DISPLAY_FOOT])].sort((a, b) => a - b);

export const M1_FACE: SeriesCabFace = {
  dJoin: JOIN, joinBack: [[CHIN, 1.07], [0.62, 1.13], [M1_BODY.B, JOIN], [M1_BODY.C, JOIN]], dSide: 0.6, reach: REACH, first: 2.7, roofFrom: 3.6, tolerance: 0.024, cols: [5, 5, 1, 1],
  profile: PROFILE,
  bulge: [[CHIN, 0.05], [1.1, 0.05], [1.62, 0.07], [2.4, 0.06], [3.05, 0.03], [3.48, 0.03], [M1_BODY.C, 0]],
  // broad round corners at the lamps, tightening toward the windscreen's head
  corner: [[CHIN, 0.42], [1.1, 0.36], [1.62, 0.35], [2.4, 0.38], [3.05, 0.42], [3.48, 0.36], [M1_BODY.C, 0.3]],
  cornerDepth: [[CHIN, 0.5], [1.1, 0.47], [1.62, 0.47], [2.4, 0.33], [3.05, 0.17], [3.48, 0.26], [M1_BODY.C, 0.1]],
  planInset: [[CHIN, 0.13], [0.66, 0.05], [M1_BODY.B, 0.01], [1.05, 0], [M1_BODY.C, 0]],
  rows: ROWS,
  bands: () => [[0, 9, "b0"]],
  wrap: true,
  lodBands: [[0, 9, "b0"]],
  lodGlass: { hw: 1.22, y: [1.52, 3.44] },
  fields: [
    // the coupler's opening
    { mat: "recess", pts: [[-0.75, 0.625], [0.75, 0.625], [0.715, 0.965], [-0.715, 0.965]] },
    ...[1, -1].flatMap((s) => [
      // flush under the windscreen's corners: the black frame, the glass, the lamp's pale housing behind its outer half
      { mat: "cabMask", pts: mirrored(lampUnit(0), s) },
      { mat: "lampGlass", pts: mirrored(lampUnit(0.024), s) },
      { mat: "lampHouse", pts: mirrored([[1.0, 1.2], [1.262, 1.197], [1.262, 1.397], [1.0, 1.385]], s) },
    ]),
  ],
  panes: [],
  layers: [
    // the red pillar between the windscreen and the cab door
    { mat: "red", name: "pillar", where: { y: [1.55, 3.05] }, inside: (q) => Math.abs(q.u) > 1.5 && q.y <= 3.05 && q.y >= edgeAt(RISE, q.d) && q.d <= edgeAt(CAB_DOOR.front, q.y) },
    { mat: "cabMask", name: "windscreen surround", where: { face: true, y: [1.47, SCREEN_HEAD] }, inside: (q) => inScreen(q, 0) },
    { mat: "cabGlass", name: "windscreen", where: { face: true, y: [1.47, DISPLAY_FOOT] }, inside: (q) => q.y <= DISPLAY_FOOT && inScreen(q, 0.035) },
    { mat: "displayGlass", name: "display glass", where: { face: true, y: [DISPLAY_FOOT, SCREEN_HEAD] }, inside: (q) => q.y > DISPLAY_FOOT && inScreen(q, 0.03) },
    // the cab door's upper half: one black glazed field, its foot rising to the rear, the pane inside it
    { mat: "band", name: "cab door frame", where: { y: [1.6, 3.06] }, inside: (q) => q.y <= 3.06 && q.y >= edgeAt(RISE, q.d) && q.d >= edgeAt(CAB_DOOR.front, q.y) + 0.004 },
    { mat: "cabGlass", name: "cab door window", where: { y: [1.6, 3.02] }, inside: (q) => q.y <= 3.02 && q.y >= edgeAt(RISE, q.d) + 0.035 && q.d >= edgeAt(CAB_DOOR.front, q.y) + 0.085 && q.d <= JOIN - 0.05 },
    ...SLOTS.map((pts, i) => ({ mat: "recess", name: `slot ${i + 1}`, where: { y: [pts[pts.length - 1]![1] - 0.02, pts[1]![1]] as const }, inside: (q: NoseQuery) => Math.abs(q.u) > 1 && inPoly(q.d, q.y, pts) })),
  ],
  fittings: faceFittings,
};

// ---------------------------------------------------------------------------
// The emblem: the winged M over a triangle's point

const poly = (pts: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!);
  return out;
};
/** The emblem's triangles about (0, y of its top edge), its half width hw. */
export function emblem(top: number, hw: number): Pt[] {
  const h = hw * 1.12;
  const at = (u: number, v: number): Pt => [u * hw, top - v * h];
  const out: Pt[] = [];
  for (const s of [1, -1]) {
    // two feathers a side
    out.push(...poly([at(s, 0), at(s * 0.45, 0), at(s * 0.45, 0.24), at(s * 0.76, 0.24)]));
    out.push(...poly([at(s * 0.7, 0.3), at(s * 0.45, 0.3), at(s * 0.45, 0.52), at(s * 0.48, 0.52)]));
    // half the M: its leg and its slanted stroke
    out.push(...poly([at(s * 0.38, 0), at(s * 0.21, 0), at(s * 0.21, 0.54), at(s * 0.38, 0.54)]));
    out.push(...poly([at(s * 0.21, 0), at(s * 0.21, 0.25), at(0, 0.54), at(0, 0.28)]));
  }
  out.push(...poly([at(-0.38, 0.62), at(0.38, 0.62), at(0, 1)]));
  return out;
}
export const FACE_EMBLEM = { top: 1.314, hw: 0.172 };

/** The lines painted small: lettering centred at u. */
const words = (text: string, u: number, y: number, h: number, stroke: number): Pt[] => {
  const w = h * 0.62, gap = h * 0.26;
  return strokeText(text, u - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * stroke);
};

const rectTris = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y0], [l1, y1], [l0, y1]];

function faceFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("emblem", () => n.decal("red", emblem(FACE_EMBLEM.top, FACE_EMBLEM.hw), 0.005));
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      // a rounded rectangle of a headlamp in its housing, the red lamp inboard of it
      const c = 1.13, y = 1.295, ring = ngon(12, 1, Math.PI / 12, 0, 0);
      const p = ring.map((q): Pt => [s * c + 0.085 * Math.sign(q[0]) * Math.sqrt(Math.abs(q[0])), y + 0.066 * Math.sign(q[1]) * Math.sqrt(Math.abs(q[1]))]);
      m.scope("head", () => n.decal("lampHead", poly(p), 0.006));
      m.scope("tail", () => n.decal("lampRed", rectTris(s > 0 ? 0.815 : -0.955, s > 0 ? 0.955 : -0.815, 1.21, 1.37), 0.006));
    }
  });
  m.scope("lettering", () => {
    n.decal("ink", words("4176", -0.94, 0.925, 0.085, 0.2), 0.005);
    n.decal("ink", words("DOPRAVNI PODNIK", 0.99, 0.978, 0.032, 0.17), 0.005);
    n.decal("ink", words("HL. M. PRAHY A.S.", 1.0, 0.923, 0.032, 0.17), 0.005);
  });
  m.scope("displays", () => {
    n.decal("displayRed", words("HAJE", 0, 3.2, 0.12, 0.17), 0.005);
    // the unit's order number low behind the glass
    n.decal("displayRed", words("25", 0.52, 1.66, 0.095, 0.2), 0.005);
  });
  m.scope("wiper", () => {
    // the one arm from under the glass up to its long upright blade
    n.decal("wiper", [[-0.035, 1.44], [0.045, 1.44], [-0.715, 2.18], [-0.035, 1.44], [-0.715, 2.18], [-0.75, 2.155]], 0.03);
    n.decal("wiper", [[-0.715, 1.7], [-0.69, 1.7], [-0.755, 2.6], [-0.715, 1.7], [-0.755, 2.6], [-0.78, 2.6]], 0.036);
    n.plate("wiper", 0.0, 1.44, [[-0.05, -0.04], [0.05, -0.04], [0.05, 0.04], [-0.05, 0.04]], 0.045, 0.05);
  });
}

// ---------------------------------------------------------------------------
// What stands on and hangs from the cab

/** The cab's fittings; X the place of d behind the emblem's plane. */
export function cabFittings(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("coupler", () => {
    const y = 0.83, head = -REACH + 0.03;
    // the face plate with its cone and its cup, the thick shank back into the opening
    cube("couplerSteel", head, head + 0.05, y - 0.145, y + 0.145, -0.235, 0.235);
    for (const z of [-0.115, 0.115]) {
      const c = ngon(12, 0.095, 0, z, y), a = X(-REACH), b = X(head);
      m.sweep(z * e > 0 ? "couplerCone" : "recess", "x", c, Math.min(a, b), c, Math.max(a, b));
    }
    cube("couplerSteel", head + 0.05, head + 0.2, y - 0.09, y + 0.09, -0.12, 0.12);
    const s = ngon(10, 0.095, Math.PI / 10, 0, y + 0.01), x0 = X(head + 0.2), x1 = X(0.45);
    m.sweep("couplerShank", "x", s, Math.min(x0, x1), s, Math.max(x0, x1));
    const f = ngon(10, 0.115, Math.PI / 10, 0, y + 0.01), f0 = X(-0.06), f1 = X(-0.01);
    m.sweep("couplerSteel", "x", f, Math.min(f0, f1), f, Math.max(f0, f1));
  });
  m.scope("mirrors", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
      const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
      // the arm's foot on the cab's shoulder, the arm forward and out, its bend down to the head
      cube("mirror", 0.78, 0.88, 3.215, 3.37, ...side(s, 1.27, 1.385));
      m.rod("mirror", p(0.83, 3.31, 1.35), p(0.42, 3.235, 1.455), 0.04, 6);
      m.rod("mirror", p(0.44, 3.25, 1.455), p(0.29, 3.06, 1.457), 0.04, 6);
      const ring = (k: number, d: number, z: number): Ring => {
        const q: Pt[] = [[-0.068, -0.05], [-0.045, -0.075], [0.045, -0.075], [0.068, -0.05], [0.068, 0.05], [0.045, 0.075], [-0.045, 0.075], [-0.068, 0.05]];
        return q.map((t): [number, number] => [X(d) - e * t[0] * k, s * (z + t[1] * k)]);
      };
      const at = (k: number, d: number): Ring => { const r = ring(k, d, 1.455); return s * e < 0 ? r.map((_, i) => r[r.length - 1 - i]!) : r; };
      const low = at(1, 0.235), foot: Vec3[] = [];
      for (let i = 1; i + 1 < low.length; i++) for (const q of [low[0]!, low[i]!, low[i + 1]!]) foot.push([q[0], 2.51, q[1]]);
      m.facets("mirror", foot, [0, -1, 0]);
      m.loft("mirror", low, 2.51, at(1, 0.275), 3.0);
      m.loft("mirror", at(1, 0.275), 3.0, at(0.62, 0.285), 3.09);
    });
  });
  m.scope("cab door", () => {
    for (const s of [1, -1]) {
      const lay = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => [X(t[0]), t[1], s * (sideW(t[1]) + proud)]), [0, 0, s]);
      const f = (y: number): number => edgeAt(CAB_DOOR.front, y), y0 = CAB_DOOR.y[0], j = JOIN;
      // the door's joints, the bright strip on its sill, its handle
      lay("gap", [[f(y0), y0], [f(y0) + 0.014, y0], [f(1.69) + 0.014, 1.69], [f(y0), y0], [f(1.69) + 0.014, 1.69], [f(1.69), 1.68]], 0.003);
      lay("gap", [...rectTris(f(y0) + 0.014, j, y0, y0 + 0.012), ...rectTris(j - 0.012, j, y0 + 0.012, RISE[RISE.length - 1]![1] - 0.012), ...rectTris(f(3.09), j, 3.078, 3.09), ...rectTris(j - 0.012, j, 3.09, 3.27)], 0.003);
      lay("sill", rectTris(f(y0), j - 0.02, y0 - 0.022, y0), 0.004);
      // the red stripe's point with the black wedge in it
      lay("red", [[0.664, STRIPE[0]], [1.298, STRIPE[0]], [1.298, 1.722], [0.664, STRIPE[0]], [1.298, 1.722], [1.0, 1.655]], 0.003);
      lay("gap", [[0.86, 1.555], [1.285, 1.555], [1.285, 1.655]], 0.006);
      cube("wiper", f(1.8) + 0.02, f(1.8) + 0.13, 1.8, 1.82, ...side(s, sideW(1.8) - 0.004, sideW(1.8) + 0.02));
    }
  });
  // the chin's rear, closed behind the lower slot
  m.scope("chin back", () => {
    const q: Ring = [[X(0.95), CHIN + 0.01], [X(1.05), CHIN + 0.01], [X(1.29), M1_BODY.B], [X(0.95), M1_BODY.B]];
    m.sweep("under", "z", q, -1.2, q, 1.2);
    cube("under", 0.95, 1.305, M1_BODY.B, 1.0, -1.32, 1.32);
  });
}

