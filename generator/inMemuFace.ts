// The Indian Railways MEMU's cab front (inMemu.ts): the flat, upright ICF front whose top edge turns over into the roof,
// its lower corners cut like the sides. Two photographed fronts share it (assets/ir-memu/SOURCES.md):
// - Southern Railway 13029 (Kottayam, Kollam): cream over blue, the steep red V, upright bars over each windscreen
// - Northern Railway 377 (Agra): cream down to a point over the buffer beam between the rising corners, black mesh cages
//
// Measured head-on in metres (lateral figures scaled by 1.62 / 1.83, as the body is narrowed; `lat` is the viewer's right):
// - windscreens 2.48 - 3.28 m, the destination panes over them 3.37 - 3.55 m, cream / blue line 2.44 m on 13029
// - red V: inner edges from 1.0 m out at the line to the middle at 1.62 m, outer ones from 1.56 m out to a foot 0.66 m
//   wide at 1.35 m, just over the buffer pockets; cream V of 377: from 2.93 m at the corners to a point at 1.56 m
// - cages 2.39 - 3.35 m (377: 2.41 - 3.49 m, over the destination panes too), standing 0.1 m off the front
// - headlamp housing 0.54 m across at 3.86 m, jumper box 1.90 - 2.17 m (377: 1.96 - 2.23), buffers 1.96 m apart at 1.08 m
// The front is always drawn at the +X end (the train's rear car is turned whole).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose } from "./cabNose.ts";
import type { Pt } from "./sliceLoft.ts";
import type { FaceRect, SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { hindiWord } from "./inMemuText.ts";

export type MemuScheme = "std" | "alt";

/** The body's section: half width (the louvred door's frame and the handrails stand out from it to the gauge's 1.65 m), the chamfer's top, shoulder, crown, the skirt's top and foot; the half widths there. */
export const SECTION = { W: 1.597, Y: 1.2, S: 3.42, C: 4.1, A: 1.08, B: 0.97, wa: 1.546, wl: 1.499 } as const;
/** The side's painted foot, hanging over the floor; its half width. */
export const HEM = { y: 0.87, z: 1.457 } as const;
/** Where the front's rounded top meets the roof, behind the tip. */
export const JOIN = 0.3;
/** The front's paint line on 13029; where the lower colour meets the corners on 377. */
const LINE = 2.44, CORNERS = 2.93;
/** The foot of the cream V on 377. */
const POINT = 1.56;
const SCREEN = [2.48, 3.28] as const, DEST = [3.37, 3.55] as const;
const PANES: ReadonlyArray<readonly [number, number]> = [[-1.16, -0.1], [0.1, 1.16]];
const BOXES: ReadonlyArray<readonly [number, number]> = [[-1.02, -0.26], [0.26, 1.02]];
const BUFFER = { z: 0.978, y: 1.08, reach: 0.65, r: 0.24 } as const;

const PROFILE: Pt[] = [[HEM.y, 0], [3.6, 0], [3.8, 0.012], [3.94, 0.045], [4.04, 0.11], [4.085, 0.19], [SECTION.C, JOIN]];
const ROWS = [HEM.y, SECTION.B, SECTION.A, SECTION.Y, LINE, SECTION.S, ...PROFILE.slice(1).map(([y]) => y)];

const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const fan = (pts: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < pts.length; i++) out.push(pts[0]!, pts[i]!, pts[i + 1]!); return out; };

const RED_V: Array<{ mat: string; pts: Pt[] }> = [{ mat: "vee", pts: [[-1.56, LINE], [-1.0, LINE], [0, 1.62], [1.0, LINE], [1.56, LINE], [0.33, 1.35], [-0.33, 1.35]] }];
const CREAM_V: Array<{ mat: string; pts: Pt[] }> = [{ mat: "cream", pts: [[-1.64, CORNERS + 0.018], [0, POINT], [1.64, CORNERS + 0.018], [1.64, CORNERS + 0.05], [-1.64, CORNERS + 0.05]] }];

/** The dark pockets round the buffers and the draw hook, cut up into the front's foot. */
const POCKETS: ReadonlyArray<readonly [number, number]> = [[-1.24, -0.7], [-0.36, 0.36], [0.7, 1.24]];

/** A point on the front: lat, height, how far ahead of the tip. */
type Place = (lat: number, y: number, out: number) => Vec3;

/** A cage over one windscreen: a rounded ring, its bars, the brackets and hinges holding it 0.1 m off the front. */
function cage(m: MeshBuilder, at: Place, l0: number, l1: number, y0: number, y1: number, mat: string, mesh: boolean): void {
  const r = 0.15, out = 0.1, c = r * 0.3, lay = (lat: number, y: number): Vec3 => at(lat, y, out);
  const ring: Pt[] = [[l0 + r, y0], [l1 - r, y0], [l1 - c, y0 + c], [l1, y0 + r], [l1, y1 - r], [l1 - c, y1 - c], [l1 - r, y1], [l0 + r, y1], [l0 + c, y1 - c], [l0, y1 - r], [l0, y0 + r], [l0 + c, y0 + c]];
  m.scope("ring", () => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!; m.rod(mat, lay(p[0], p[1]), lay(q[0], q[1]), 0.015, 4, mesh); }));
  /** How far a bar stops short of the ring's straight edge, near its corners. */
  const cut = (t: number, a: number, e: number): number => { const k = Math.min(t - a, e - t); return k >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - k) * (r - k))); };
  const [x0] = lay(0, 0), bar = (a: number, e: number, p: number, q: number, w: number): void => block(m, mat, x0 - w, x0 + w, p, q, -e, -a);
  m.scope("bars", () => {
    const n = mesh ? 9 : 11, w = mesh ? 0.008 : 0.0095;
    for (let i = 1; i < n; i++) { const l = l0 + ((l1 - l0) * i) / n, k = cut(l, l0, l1); bar(l - w, l + w, y0 + k, y1 - k, w); }
    if (mesh) for (let i = 1; i < 17; i++) { const y = y0 + ((y1 - y0) * i) / 17, k = cut(y, y0, y1), [p, q] = [x0 + 0.008, x0 + 0.013]; block(m, mat, p, q, y - 0.0045, y + 0.0045, -(l1 - k), -(l0 + k)); }
    // the two flat stays the mesh is welded to
    if (mesh) for (const y of [y0 + 0.3 * (y1 - y0), y0 + 0.73 * (y1 - y0)]) block(m, mat, x0 - 0.016, x0 - 0.009, y - 0.012, y + 0.012, -l1, -l0);
  });
  m.scope("brackets", () => {
    for (const l of [l0, l1]) for (const y of [y0 + 0.25 * (y1 - y0), y0 + 0.75 * (y1 - y0)]) {
      const s = l === l0 ? -1 : 1;
      m.rod(mat, at(l + s * 0.02, y, 0), at(l + s * 0.02, y, out + 0.01), 0.012, 4);
      m.rod(mat, at(l, y, out), at(l + s * 0.045, y, out), 0.014, 4);
    }
  });
}

/** The twin headlamp: a drum on the front's top with a flange, the lying oval of its two lenses, upright guards, a peak over it. */
function headlamp(m: MeshBuilder, at: Place): void {
  const y = 3.86, x = (out: number): number => at(0, 0, out)[0];
  const drum = (mat: string, r: number, o0: number, o1: number, n: number, z = 0): void => { const q = ngon(n, r, Math.PI / n, z, y); m.sweep(mat, "x", q, x(o0), q, x(o1)); };
  drum("lampBody", 0.27, -0.12, 0.035, 16);
  const oval: Pt[] = [];
  for (const s of [1, -1]) for (let i = 0; i <= 5; i++) { const t = ((s > 0 ? -90 : 90) + 36 * i) * (Math.PI / 180); oval.push([s * 0.1 + 0.12 * Math.cos(t), y + 0.02 + 0.12 * Math.sin(t)]); }
  m.sweep("lampBody", "x", oval, x(0.035), oval, x(0.12));
  const inner = oval.map(([z, h]): Pt => [z * 0.9, y + 0.02 + (h - y - 0.02) * 0.84]);
  m.sweep("rubber", "x", inner, x(0.12), inner, x(0.126));
  for (const z of [-0.1, 0.1]) { const q = ngon(12, 0.088, 0, z, y + 0.02); m.sweep("lampHead", "x", q, x(0.126), q, x(0.134)); }
  for (const z of [-0.1, 0, 0.1]) block(m, "lampBody", x(0.136), x(0.146), y - 0.095, y + 0.135, z - 0.008, z + 0.008);
  m.scope("peak", () => {
    // a curved sheet over the lamp's upper half
    const k = 6, p = (i: number, r: number): Pt => { const t = (20 + (140 * i) / k) * (Math.PI / 180); return [r * Math.cos(t), y + r * Math.sin(t)]; };
    for (let i = 0; i < k; i++) { const q = [p(i, 0.262), p(i, 0.276), p(i + 1, 0.276), p(i + 1, 0.262)]; m.sweep("lampBody", "x", q, x(0.03), q, x(0.15)); }
  });
}

/** The black marker lamp on the viewer's left: a box with a hooded tube. */
function markerLamp(m: MeshBuilder, at: Place): void {
  const lat = -0.98, y = 3.69, x = (out: number): number => at(0, 0, out)[0];
  block(m, "rubber", x(-0.03), x(0.13), y - 0.12, y + 0.12, -lat - 0.12, -lat + 0.12);
  const tube = (r: number): Pt[] => ngon(10, r, 0, -lat, y + 0.02);
  m.sweep("rubber", "x", tube(0.085), x(0.13), tube(0.085), x(0.17));
  m.sweep("lampHead", "x", tube(0.06), x(0.17), tube(0.06), x(0.175));
  const hood: Pt[] = [[x(0.17), y + 0.09], [x(0.3), y + 0.08], [x(0.3), y + 0.105], [x(0.17), y + 0.115]], cheek: Pt[] = [[x(0.17), y - 0.02], [x(0.3), y + 0.08], [x(0.17), y + 0.09]];
  m.sweep("rubber", "z", hood, -lat - 0.085, hood, -lat + 0.085);
  for (const s of [-1, 1]) m.sweep("rubber", "z", cheek, -lat + s * 0.078 - 0.007, cheek, -lat + s * 0.078 + 0.007);
}

/** The round lamp on the left arm of the V: rings of bright steel round a small lens, drawn red as the unit's tail lamp. */
function tailLamp(n: CabNose, lat: number, y: number): void {
  const c = { lat, y };
  for (const [mat, r, proud, k] of [["ringSteel", 0.155, 0.03, 14], ["ringShade", 0.115, 0.036, 10], ["ringSteel", 0.1, 0.055, 10], ["lampRed", 0.055, 0.062, 8]] as const) n.plate(mat, lat, y, ngon(k, r).reverse(), proud, 0.03, c);
}

/** The jumper box: a sloping hood hinged at its top over two dark sockets, the V running across its face. */
function hoodBox(m: MeshBuilder, n: CabNose, at: Place, scheme: MemuScheme): void {
  const l0 = 0.12, l1 = 1.19, y0 = scheme === "alt" ? 1.9 : 1.96, y1 = y0 + 0.27, x = (out: number): number => at(0, 0, out)[0];
  const wedge: Pt[] = [[x(-0.01), y0], [x(0.2), y0], [x(0.2), y0 + 0.03], [x(0.06), y1], [x(-0.01), y1]];
  m.scope("hood", () => m.sweep("lower", "z", wedge, -l1, wedge, -l0));
  const out = (y: number): number => 0.2 - (0.14 * Math.max(0, y - y0 - 0.03)) / (y1 - y0 - 0.03) + 0.002;
  // the V where it crosses the box, head-on
  const slope = scheme === "alt" ? 0.82 : (CORNERS + 0.018 - POINT) / 1.64, foot = scheme === "alt" ? 1.62 : POINT, inner = (y: number): number => (y - foot) / slope;
  const outer = (y: number): number => Math.min(l1, 0.33 + ((y - 1.35) * 1.23) / 1.09);
  const q: Pt[] = scheme === "alt" ? [[inner(y0 + 0.03), y0 + 0.03], [outer(y0 + 0.03), y0 + 0.03], [l1, 1.35 + ((l1 - 0.33) * 1.09) / 1.23], [l1, y1], [inner(y1), y1]] : [[l0, y0 + 0.03], [inner(y0 + 0.03), y0 + 0.03], [inner(y1), y1], [l0, y1]];
  m.scope("stripe", () => m.facets(scheme === "alt" ? "vee" : "cream", fan(q).map(([l, y]) => at(l, y, out(y))), [1, 0.4, 0]));
  m.scope("sockets", () => {
    for (const [a, e] of [[0.22, 0.55], [0.68, 1.01]] as const) {
      n.decal("pocket", fan(box(a, e, y0 - 0.26, y0 - 0.03)), 0.006);
      for (const k of [0.28, 0.7]) block(m, "under", x(0), x(0.05), y0 - 0.19, y0 - 0.04, -(a + (e - a) * k) - 0.045, -(a + (e - a) * k) + 0.045);
      block(m, "lower", x(0), x(0.035), y0 - 0.28, y0 - 0.26, -e - 0.01, -a + 0.01);
    }
  });
}

/** A horn: its box near the front's edge, the bright trumpet pointing down. */
function horns(m: MeshBuilder, at: Place): void {
  for (const s of [1, -1]) {
    const lat = s * 1.37, [x] = at(0, 0, 0.09);
    block(m, "lowerShade", at(0, 0, -0.01)[0], at(0, 0, 0.17)[0], 1.83, 2.05, -lat - 0.1, -lat + 0.1);
    const ring = (r: number): Pt[] => ngon(9, r, 0, x, -lat);
    m.loft("horn", ring(0.085), 1.52, ring(0.045), 1.62, false);
    m.loft("horn", ring(0.045), 1.62, ring(0.03), 1.83, false);
    m.cap("rubber", ring(0.084), 1.5205, false);
  }
}

/** Buffers, hook, screw coupling and hoses. */
function drawGear(m: MeshBuilder, at: Place, scheme: MemuScheme): void {
  const x = (out: number): number => at(0, 0, out)[0], { y, z, r, reach } = BUFFER;
  const tube = (mat: string, r0: number, o0: number, r1: number, o1: number, c: number, n: number): void => m.sweep(mat, "x", ngon(n, r0, Math.PI / n, c, y), x(o0), ngon(n, r1, Math.PI / n, c, y), x(o1));
  for (const s of [1, -1]) m.scope(s > 0 ? "buffer left" : "buffer right", () => {
    block(m, "under", x(0.0), x(0.03), y - 0.16, y + 0.16, s * z - 0.17, s * z + 0.17);
    tube("bufferSteel", 0.115, 0.03, 0.105, 0.34, s * z, 9);
    tube("bufferSteel", 0.07, 0.34, 0.07, reach - 0.08, s * z, 6);
    tube("bufferSteel", 0.1, reach - 0.08, r, reach - 0.045, s * z, 12);
    tube(scheme === "alt" ? "railWhite" : "bufferSteel", r, reach - 0.045, r, reach - 0.012, s * z, 12);
    // 13029's heads are painted white round a worn patch
    tube(scheme === "alt" ? "bufferPale" : "bufferFace", r - 0.03, reach - 0.012, r - 0.05, reach - 0.002, s * z, 12);
    if (scheme === "alt") {
      const worn = ngon(9, 1, 0.3, 0, 0).map(([u, v], i): Pt => [s * z + u * (0.145 + 0.02 * (i % 3)), y + v * (0.075 + 0.015 * (i % 2))]);
      m.sweep("bufferFace", "x", worn, x(reach - 0.002), worn, x(reach), true);
    }
  });
  m.scope("coupling", () => {
    block(m, "under", x(0), x(0.1), y - 0.1, y + 0.1, -0.13, 0.13);
    const hook: Pt[] = [[x(0.1), y - 0.05], [x(0.34), y - 0.06], [x(0.42), y + 0.02], [x(0.4), y + 0.11], [x(0.32), y + 0.04], [x(0.1), y + 0.05]];
    m.sweep("bufferSteel", "z", hook, -0.035, hook, 0.035);
    for (const s of [1, -1]) {
      m.rod("bufferSteel", [x(0.3), y + 0.01, s * 0.07], [x(0.27), 0.74, s * 0.07], 0.02, 5);
      m.rod("bufferSteel", [x(0.27), 0.68, s * 0.08], [x(0.24), 0.42, s * 0.06], 0.02, 5);
    }
    for (const q of [0.74, 0.66, 0.42]) m.rod("bufferSteel", [x(0.265), q, -0.11], [x(0.265), q, 0.11], 0.03, 6);
    m.rod("bufferSteel", [x(0.3), y, -0.1], [x(0.3), y, 0.1], 0.025, 6);
  });
  m.scope("hoses", () => {
    for (const q of [-0.5, 0.42, 0.56]) {
      const g: Vec3[] = [[x(-0.02), 0.84, q], [x(0.13), 0.8, q], [x(0.17), 0.55, q * 0.97], [x(0.1), 0.42, q * 0.9]];
      for (let i = 0; i + 1 < g.length; i++) m.rod("rubber", g[i]!, g[i + 1]!, 0.024, 5);
    }
  });
}

/** The cattle guard: a welded grid of upright slots in two rows under the beam, its lower corners cut, stays raking back. */
function cattleGuard(m: MeshBuilder, at: Place): void {
  const x = (out: number): number => at(0, 0, out)[0], [LO, MID, HI, ZI, ZO] = [0.2, 0.44, 0.7, 1.2, 1.36], a = x(-0.04), e = x(0.0);
  // the beam the guard hangs from
  block(m, "under", x(-0.28), x(-0.01), 0.68, HEM.y + 0.02, -1.4, 1.4);
  // the dark brake rigging and wheels seen through the grid
  block(m, "pocket", x(-0.34), x(-0.3), 0.3, 0.96, -1.05, 1.05);
  const rail = (y: number, hw: number, h: number): void => block(m, "guard", a - 0.01, e + 0.015, y, y + h, -hw, hw);
  rail(LO, ZI, 0.05); rail(MID, ZO, 0.045); rail(HI - 0.05, ZO, 0.05);
  const ups = [0.07, 0.21, 0.35, 0.53, 0.67, 0.81, 0.98, 1.15];
  for (const s of [1, -1]) {
    for (const z of ups) block(m, "guard", a, e, LO + 0.05, HI - 0.05, ...side(s, z - 0.028, z + 0.028));
    // the end plate with its cut corner, the slanting edge below it
    const q: Vec3[] = [[e, MID + 0.02, s * 1.28], [e, MID + 0.02, s * ZO], [e, HI, s * ZO], [e, HI, s * 1.28]];
    m.slab("guard", s > 0 ? [...q].reverse() : q, [-0.04, 0, 0]);
    const w: Vec3[] = [[e, LO, s * ZI], [e, LO + 0.07, s * ZI], [e, MID + 0.045, s * ZO], [e, MID - 0.03, s * ZO]];
    m.slab("guard", s > 0 ? w : [...w].reverse(), [-0.04, 0, 0]);
    // the stay back to the floor
    m.rod("guard", [a, MID, s * 1.2], [x(-0.75), 0.99, s * 1.2], 0.03, 5);
    m.rod("guard", [a, LO + 0.05, s * 0.55], [x(-0.75), 0.99, s * 0.55], 0.03, 5);
  }
}

/** Small lettering on the front, its middle at lat. */
function words(n: CabNose, mat: string, text: string, lat: number, y: number, h: number, w: number, bold = 0.17): void {
  n.decal(mat, strokeText(text, lat - strokeWidth(text, w, w * 0.32) / 2, y, h, w, w * 0.32, false, h * bold), 0.006);
}

/** The rubber round a pane: a ring k wide outside the glass edge, laid on the front. */
function rubbers(n: CabNose): void {
  for (const [list, [y0, y1], r, k] of [[PANES, SCREEN, 0.09, 0.03], [BOXES, DEST, 0.035, 0.022]] as const) for (const [a, e] of list) {
    const ring = (g: number): Pt[] => {
      const out: Pt[] = [], q = r + g;
      for (const [cx, cy, a0] of [[e - r, y1 - r, 0], [a + r, y1 - r, 1], [a + r, y0 + r, 2], [e - r, y0 + r, 3]] as const) for (let i = 0; i <= 3; i++) { const t = (a0 + i / 3) * (Math.PI / 2); out.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]); }
      return out;
    };
    const [o, c] = [ring(k), ring(-0.012)], tris: Pt[] = [];
    o.forEach((p, i) => { const j = (i + 1) % o.length; tris.push(p, o[j]!, c[j]!, p, c[j]!, c[i]!); });
    n.decal("rubber", tris, 0.006);
  }
}

function face(scheme: MemuScheme, number: string): SeriesCabFace {
  const alt = scheme === "alt";
  return {
    dJoin: JOIN, dSide: 0.14, roofFrom: SECTION.C - 0.012, first: 1.6, tolerance: 0.03, cols: [2, 2, 1, 1],
    profile: PROFILE, corner: [[HEM.y, 0.05], [3.6, 0.05], [3.94, 0.04], [SECTION.C, 0.02]], rows: ROWS, lowerHalf: [[HEM.y, HEM.z]],
    bands: () => [[0, alt ? LINE : CORNERS + 0.03, "lower"], [alt ? LINE : CORNERS + 0.03, 9, "cream"]],
    lodBands: [[0, LINE, "lower"], [LINE, 9, "cream"]], lodGlass: { hw: 1.16, y: SCREEN },
    fields: alt ? RED_V : CREAM_V,
    panes: [...PANES.map(([a, e]): FaceRect => ({ lat: [a, e], y: SCREEN, r: 0.09 })), ...BOXES.map(([a, e]): FaceRect => ({ lat: [a, e], y: DEST, r: 0.035 }))],
    wipers: [[[-0.42, 2.52], [-0.72, 2.98]], [[0.86, 2.52], [0.5, 2.98]]],
    fittings: (m, n) => {
      const at: Place = (lat, y, out) => [n.s.xTip + out, y, -lat];
      m.scope("front floor", () => {
        block(m, "under", n.s.xTip - JOIN, n.s.xTip - 0.01, HEM.y + 0.012, HEM.y + 0.03, -HEM.z + 0.01, HEM.z - 0.01);
        // the step from the front's foot up to the floor
        const q: Pt[] = [[-HEM.z + 0.01, HEM.y + 0.012], [HEM.z - 0.01, HEM.y + 0.012], [SECTION.wl - 0.01, SECTION.B + 0.04], [-SECTION.wl + 0.01, SECTION.B + 0.04]];
        m.sweep("under", "x", q, n.s.xTip - JOIN - 0.002, q, n.s.xTip - JOIN + 0.03);
      });
      m.scope("pockets", () => { for (const [a, e] of POCKETS) n.decal("pocket", fan(box(a, e, 0.9, 1.33)), 0.004); });
      m.scope("rubbers", () => rubbers(n));
      m.scope("headlamp", () => headlamp(m, at));
      m.scope("marker lamp", () => markerLamp(m, at));
      m.scope("cages", () => {
        if (alt) for (const s of [0, 1]) cage(m, at, s ? 0.05 : -1.25, s ? 1.25 : -0.05, 2.39, 3.35, "cagePale", false);
        else for (const s of [0, 1]) cage(m, at, s ? 0.05 : -1.24, s ? 1.24 : -0.05, 2.41, 3.49, "cageBlack", true);
      });
      m.scope("tail lamp", () => tailLamp(n, alt ? -0.48 : -0.3, alt ? 1.94 : 2.0));
      m.scope("jumper box", () => hoodBox(m, n, at, scheme));
      m.scope("horns", () => horns(m, at));
      m.scope("number", () => (alt ? words(n, "numInk", number, 0.03, 2.205, 0.155, 0.092) : words(n, "numInk", number, -0.02, 1.765, 0.17, 0.085, 0.14)));
      m.scope("shed marks", () => {
        if (alt) return words(n, "railWhite", "MEMU", -1.24, 1.375, 0.1, 0.07);
        // "EMU car shed" and "Ghaziabad" in Hindi, painted by hand in two lines
        n.decal("railWhite", hindiWord(["ii", "e", "ma", "yuu", "ka", "aa", "ra", "she", "dda"], -1.22, 1.665, 0.082, 0.085, 0.013), 0.006);
        n.decal("railWhite", hindiWord(["ga", "aa", "ji", "ya", "aa", "ba", "aa", "da"], -1.22, 1.45, 0.078, 0.095, 0.013), 0.006);
      });
      m.scope("draw gear", () => drawGear(m, at, scheme));
      m.scope("cattle guard", () => cattleGuard(m, at));
    },
  };
}

/** Southern Railway 13029. */
export const SR_FACE: SeriesCabFace = face("alt", "13029");
/** Northern Railway 377. */
export const NR_FACE: SeriesCabFace = face("std", "377");
