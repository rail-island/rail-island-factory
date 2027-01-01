// The SNCF CC 6500's body and its two "nez casse" ends (frCc6500.ts): one faceted
// skin, every facet a plane. Measured with four cameras fitted together to 6549
// (three-quarter front), 6572, 6530 (left side) and 6558 (right side) over the six
// axles, the buffers and the 3.0 m body, 2 px rms (photographs: assets/sncf-cc6500/SOURCES.md):
//
// - in plan the whole end is a shallow vee (0.088 m back per metre across, the change
//   of shade on 6549's nose and roof) between bevelled corners 0.21 m wide;
// - the face leans out 0.18 m from the step ledge (1.53 m) to its brow (2.27 m), breaks
//   back to 2.58 m, and a flat bonnet climbs 24 degrees to the windscreens' foot, 0.72 m
//   behind the brow; bevelled shoulders run from the bonnet down to the sides;
// - the cab front leans out 0.25 m over its 0.64 m; the panes (1.08 m wide, 0.28 m apart)
//   reach the bevelled corners; the visor's band leans back over them;
// - the lamps are close pairs (0.84 and 0.56 m off the middle, 1.78 and 1.73 m up) in one
//   tapering housing; the plate and the SNCF disc between them.
//
// Points are given for the front end's +z half; `put` mirrors them to the other three quarters.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { rect, surfaceDecal, surfacePanel, lerpTable, type Place } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The body's half width (the published 3.0 m). */
export const W = 1.5;
/** The side wall's foot, the deep sill's foot under each cab, the step ledge, the wall's top (the visor's lip). */
export const SILL = 1.13;
const DEEP = 0.88;
export const LEDGE = 1.53;
export const BROW = 2.27;
export const FOOT = 2.8;
export const WALL_TOP = 3.44;
export const CROWN = 3.84;
/** The visor band's top. */
export const VISOR = 3.6;
/** How far the ends fall back per metre off the centre line. */
const VEE = 0.088;

/** The end's centre line [y, x]: ledge, brow, the break into the bonnet, the bonnet's front edge, the windscreens' foot and head. */
export const TIP: Table = [[DEEP, 9.59], [LEDGE, 9.59], [BROW, 9.77], [2.5, 9.645], [2.585, 9.54], [FOOT, 9.055], [WALL_TOP, 9.305]];
/** The visor's lip, the band's top and the crown's edge, [y, x]. */
const TOP: Table = [[WALL_TOP, 9.345], [VISOR, 9.27], [CROWN, 9.15]];
/** Where the side wall ends, [y, x]: up the bevelled corner, along the shoulder, up the cab's corner. */
const WALL_END: Table = [[LEDGE, 9.3], [BROW, 9.475], [2.39, 9.42], [2.42, 9.36], [2.54, 8.73], [FOOT, 8.715], [WALL_TOP, 8.965]];
export const wallEnd = (y: number): number => lerpTable(WALL_END, y);

const point = (t: Table, y: number, z: number): Vec3 => [lerpTable(t, y) - VEE * z, y, z];
export const put = (e: number, s: number, p: Vec3): Vec3 => [e * p[0], p[1], s * p[2]];

/** Clips a convex polygon to y0 <= y <= y1. */
function clipY(poly: readonly Vec3[], y0: number, y1: number): Vec3[] {
  let out: Vec3[] = [...poly];
  for (const [lim, keep] of [[y0, 1], [y1, -1]] as const) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!;
      const ina = keep * (a[1] - lim) >= -1e-9, inb = keep * (b[1] - lim) >= -1e-9;
      if (ina) out.push(a);
      if (ina !== inb) {
        const t = (lim - a[1]) / (b[1] - a[1]);
        out.push([a[0] + t * (b[0] - a[0]), lim, a[2] + t * (b[2] - a[2])]);
      }
    }
  }
  return out;
}

/** One convex facet, given for the front +z quarter, facing away from the body, in all four quarters. */
export function facet(m: MeshBuilder, name: string, paint: string | readonly Band[], pts: readonly Vec3[]): void {
  const cuts: Band[] = typeof paint === "string" ? [[-1, 9, paint]] : [...paint];
  m.scope(name, () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front" : "rear", () => {
        for (const [y0, y1, mat] of cuts) {
          const p = clipY(pts, y0, y1);
          if (p.length < 3) continue;
          const tris: Vec3[] = [];
          let n: Vec3 = [0, 0, 0];
          for (let i = 1; i + 1 < p.length; i++) {
            const [a, b, c] = [p[0]!, p[i]!, p[i + 1]!];
            const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            const k: Vec3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
            if (Math.hypot(k[0], k[1], k[2]) < 1e-7) continue;
            tris.push(a, b, c);
            n = [n[0] + k[0], n[1] + k[1], n[2] + k[2]];
          }
          if (!tris.length) continue;
          // away from a point inside the cab
          const q = p[0]!;
          const out = (q[0] - 7) * n[0] + (q[1] - 2.3) * n[1] + q[2] * n[2] >= 0 ? 1 : -1;
          for (const s of [1, -1]) m.facets(mat, tris.map((t) => put(e, s, t)), [e * out * n[0], out * n[1], s * out * n[2]]);
        }
      });
  });
}

export interface BodyPaint {
  /** The nose below the bonnet's break, the lower box, the cab front, the side wall, bottom first. */
  face: readonly Band[];
  /** The bevelled corners of the nose. */
  corner: string;
  low: readonly Band[];
  lowSide: readonly Band[];
  bonnet: string;
  cab: string;
  side: readonly Band[];
  visor: string;
  roof: string;
  crown: string;
}

/** The faceted shell: the nose, the cab front, the visor and roof, the sides and the deep sills. */
export function shell(m: MeshBuilder, p: BodyPaint): void {
  const zc = 1.29;
  const A = point(TIP, LEDGE, zc), A0 = point(TIP, LEDGE, 0), B = point(TIP, BROW, zc), B0 = point(TIP, BROW, 0);
  const C = point(TIP, 2.5, 1.27), C0 = point(TIP, 2.5, 0), E = point(TIP, 2.585, 1.23), E0 = point(TIP, 2.585, 0);
  const F = point(TIP, FOOT, 1.25), F0 = point(TIP, FOOT, 0), T = point(TIP, WALL_TOP, 1.25), T0 = point(TIP, WALL_TOP, 0);
  const D = (y: number): Vec3 => [wallEnd(y), y, W];
  facet(m, "nose face", p.face, [A0, A, B, B0]);
  facet(m, "nose corner", p.corner, [A, D(LEDGE), D(BROW), B]);
  facet(m, "nose brow", p.corner, [B0, B, C, C0]);
  facet(m, "nose edge", p.bonnet, [C0, C, E, E0]);
  facet(m, "brow corner", p.corner, [B, D(BROW), D(2.39), C]);
  facet(m, "edge corner", p.bonnet, [C, D(2.39), D(2.42), E]);
  facet(m, "bonnet", p.bonnet, [E0, E, F, F0]);
  facet(m, "bonnet shoulder", p.bonnet, [E, D(2.42), D(2.54)]);
  facet(m, "bonnet side", p.bonnet, [E, D(2.54), F]);
  facet(m, "bonnet heel", p.bonnet, [F, D(2.54), D(FOOT)]);
  facet(m, "cab front", p.cab, [F0, F, T, T0]);
  facet(m, "cab corner", p.cab, [F, D(FOOT), D(WALL_TOP), T]);
  // the visor: its lip hanging over the cab front, the band leaning back, the roof's bevel, the crown
  const V = point(TOP, WALL_TOP, 1.27), V0 = point(TOP, WALL_TOP, 0), VS: Vec3 = [9.0, WALL_TOP, W];
  const L = point(TOP, VISOR, 1.29), L0 = point(TOP, VISOR, 0), LS: Vec3 = [9.03, VISOR, 1.43];
  const R = point(TOP, CROWN, 1.17), R0 = point(TOP, CROWN, 0), RS: Vec3 = [8.93, CROWN, 1.27];
  m.scope("visor lip", () => {
    for (const e of [1, -1]) for (const s of [1, -1])
      m.facets(p.visor, [T0, V0, V, T0, V, T, T, V, VS, T, VS, D(WALL_TOP)].map((q) => put(e, s, q)), [0, -1, 0]);
  });
  facet(m, "visor", p.visor, [V0, V, L, L0]);
  facet(m, "visor corner", p.visor, [V, VS, LS, L]);
  facet(m, "roof front", p.roof, [L0, L, R, R0]);
  facet(m, "roof corner", p.roof, [L, LS, RS, R]);
  facet(m, "visor side", p.visor, [VS, [0, WALL_TOP, W], [0, VISOR, 1.43], LS]);
  facet(m, "roof side", p.roof, [LS, [0, VISOR, 1.43], [0, CROWN, 1.27], RS]);
  facet(m, "crown", p.crown, [R0, R, RS, [0, CROWN, 1.27], [0, CROWN, 0]]);
  // the side walls, cut where their end bends
  m.scope("walls", () => {
    const ys = WALL_END.map(([y]) => y);
    for (let i = 1; i < ys.length; i++) facet(m, `course ${i}`, p.side, [[0, ys[i - 1]!, W], D(ys[i - 1]!), D(ys[i]!), [0, ys[i]!, W]]);
  });
  // the lower box: a sharp corner at the body's full width, the sill deepening under the cab (6530, 6558)
  const K = (y: number): Vec3[] => [point(TIP, LEDGE, 0), point(TIP, LEDGE, zc), [9.45, y, 1.47], [9.42, y, W]].map((q): Vec3 => [q[0]!, y, q[2]!]);
  const [k0, k1] = [K(DEEP), K(LEDGE)];
  facet(m, "lower front", p.low, [k0[0]!, k0[1]!, k1[1]!, k1[0]!]);
  facet(m, "lower front end", p.low, [k0[1]!, k0[2]!, k1[2]!, k1[1]!]);
  facet(m, "lower corner", p.low, [k0[2]!, k0[3]!, k1[3]!, k1[2]!]);
  facet(m, "lower side", p.lowSide, [[0, SILL, W], [9.42, SILL, W], [9.42, LEDGE, W], [0, LEDGE, W]]);
  facet(m, "deep sill", p.lowSide, [[7.0, SILL, W], [8.8, DEEP, W], [9.42, DEEP, W], [9.42, SILL, W]]);
  m.scope("ledge corner", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const q = [A, k1[2]!, k1[3]!, D(LEDGE)].map((v) => put(e, s, v));
      m.facets(p.corner, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 1, 0]);
    }
  });
  m.scope("underside", () => {
    for (const s of [1, -1]) {
      const under = (a: Vec3[]) => { for (let i = 1; i + 1 < a.length; i++) m.facets("underframe", [a[0]!, a[i]!, a[i + 1]!], [0, -1, 0]); };
      under([[-7, SILL, 0], [7, SILL, 0], [7, SILL, s * W], [-7, SILL, s * W]]);
      for (const e of [1, -1]) {
        under([[7, SILL, 0], [8.8, DEEP, 0], [8.8, DEEP, W], [7, SILL, W]].map((q) => put(e, s, q as Vec3)));
        under([[8.8, DEEP, 0], ...k0, [8.8, DEEP, W]].map((q) => put(e, s, q as Vec3)));
      }
    }
  });
}

/** The point d off the end's surface at z (u), height y. */
export const onNose = (e: number): Place => (z, y, d) => [e * (lerpTable(TIP, y) - VEE * Math.abs(z) + d), y, z];

/** A panel on one half of end e; `poly` in (z, y) for the +z half, counter-clockwise. */
function halfPanel(m: MeshBuilder, mat: string, e: number, s: number, poly: Ring, d0: number, d1: number): void {
  const at = onNose(e);
  surfacePanel(m, mat, at, [e, 0, 0], s > 0 ? poly : poly.map(([z, y]): [number, number] => [-z, y]).reverse(), d0, d1);
}

export interface EndPaint {
  number: string;
  /** A plough under each end (6558, 6549) in place of the rail guards (6530, 6572). */
  plough: boolean;
}

/** The panes in thin black frames, filling the cab front from the pillar to the bevelled corner. */
function windscreens(m: MeshBuilder): void {
  m.scope("windscreens", () => {
    const pane = (g: number): Ring => [[0.15 + g, FOOT + 0.025 + g], [1.232 - g, FOOT + 0.025 + g], [1.232 - g, WALL_TOP - 0.012 - g], [0.14 + g, WALL_TOP - 0.012 - g]];
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          m.scope("frame", () => halfPanel(m, "rubber", e, s, pane(0), -0.01, 0.014));
          m.scope("glass", () => halfPanel(m, "glass", e, s, pane(0.038), -0.005, 0.02));
          // the wiper hangs from its box on the visor, both the same way as read from ahead (6549)
          const r = -e; // the reader's right along z
          const zp = s * 0.66 + r * 0.03, zq = s * 0.66 - r * 0.33;
          const at = onNose(e);
          m.scope("wiper", () => {
            m.rod("wiper", at(zp, WALL_TOP + 0.05, 0.09), at((zp + zq) / 2, 3.22, 0.055), 0.013, 5);
            m.rod("wiper", at((zp + zq) / 2 + r * 0.06, 3.27, 0.045), at(zq, 3.02, 0.04), 0.013, 5);
            const bx = lerpTable(TOP, 3.52) - VEE * 0.66;
            block(m, "steel", Math.min(e * (bx - 0.03), e * (bx + 0.08)), Math.max(e * (bx - 0.03), e * (bx + 0.08)), 3.47, 3.56, zp - 0.11, zp + 0.09);
          });
        });
  });
}

/** A close pair of lamps in one housing that tapers from the big headlight to the red lamp. */
function lamps(m: MeshBuilder): void {
  const HEAD = { z: 0.84, y: 1.785, r: 0.155 }, RED = { z: 0.56, y: 1.735, r: 0.11 };
  const hull: Ring = [];
  // the hull of the two circles, counter-clockwise in (z, y)
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 - 0.02 + (Math.PI * i) / 7; hull.push([HEAD.z + (HEAD.r + 0.03) * Math.cos(a), HEAD.y + (HEAD.r + 0.03) * Math.sin(a)]); }
  for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + 0.02 + (Math.PI * i) / 5; hull.push([RED.z + (RED.r + 0.025) * Math.cos(a), RED.y + (RED.r + 0.025) * Math.sin(a)]); }
  m.scope("lamps", () => {
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          const mir = (q: Ring): Ring => (s > 0 ? q : q.map(([z, y]): [number, number] => [-z, y]).reverse());
          const along = (mat: string, q: Ring, a: number, b: number) => m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b));
          m.scope("housing", () => along("pod", mir(hull), 9.5, 9.675));
          const lamp = (z: number, y: number, r: number, lens: string) => {
            along("chrome", ngon(14, r, 0, s * z, y), 9.67, 9.715);
            along(lens, ngon(12, r - 0.045, 0, s * z, y), 9.71, 9.727);
          };
          m.scope("headlight", () => lamp(HEAD.z, HEAD.y, HEAD.r, "lampHead"));
          m.scope("red lamp", () => lamp(RED.z, RED.y, RED.r, "lampRed"));
          // the small bracket for a tail board by the bevel: painted, no lamp
          m.scope("bracket", () => halfPanel(m, "pod", e, s, rect(1.2, 1.67, 1.265, 1.86), -0.01, 0.06));
        });
  });
}

/** The SNCF disc centred at height cy: the C round its edge, the S, F and N interlaced in it. */
export function sncfDisc(m: MeshBuilder, at: Place, n: Vec3, flip: boolean, cy: number): void {
  surfacePanel(m, "white", at, n, ngon(20, 0.2, 0, 0, cy), -0.03, 0.03);
  surfaceDecal(m, "logo", at, n, [ngon(20, 0.18, 0, 0, cy)], 0.034);
  // the C: a ring open to the reader's right
  const r = flip ? -1 : 1;
  const arcs: Ring[] = [];
  for (let i = 0; i < 14; i++) {
    const a0 = 0.75 + (i * (2 * Math.PI - 1.5)) / 14, a1 = 0.75 + ((i + 1) * (2 * Math.PI - 1.5)) / 14;
    arcs.push([[r * 0.16 * Math.cos(a0), cy + 0.16 * Math.sin(a0)], [r * 0.16 * Math.cos(a1), cy + 0.16 * Math.sin(a1)], [r * 0.13 * Math.cos(a1), cy + 0.13 * Math.sin(a1)], [r * 0.13 * Math.cos(a0), cy + 0.13 * Math.sin(a0)]]);
  }
  surfaceDecal(m, "white", at, n, arcs, 0.038);
  for (const [ch, u, y, h] of [["S", -0.1, -0.075, 0.13], ["F", -0.035, -0.06, 0.17], ["N", 0.045, -0.055, 0.11]] as const)
    m.facets("white", letters(ch, r * u, cy + y, h, flip, { weight: 0.17 }).map(([a, b]) => at(a, b, 0.038)), n);
}

/** The number plate and the SNCF disc: the C round the disc's edge, the S, F and N interlaced in it. */
function plateAndDisc(m: MeshBuilder, p: EndPaint): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front plate and disc" : "rear plate and disc", () => {
      const at: Place = (z, y, d) => [e * (lerpTable(TIP, y) + d), y, z];
      const n: Vec3 = [e, 0, 0];
      const flip = e > 0;
      m.scope("plate", () => {
        surfacePanel(m, "white", at, n, rect(-0.325, 1.6, 0.325, 1.805), -0.04, 0.02);
        surfacePanel(m, "plateField", at, n, rect(-0.295, 1.63, 0.295, 1.775), 0, 0.025);
        // spaced figures
        const h = 0.105;
        [...p.number].forEach((ch, i) => {
          const u = (flip ? -1 : 1) * (i - 1.5) * 0.115, w = wordWidth(ch, h, { weight: 0.2 });
          m.facets("white", letters(ch, flip ? u + w / 2 : u - w / 2, 1.7025 - h / 2, h, flip, { weight: 0.2 }).map(([a, b]) => at(a, b, 0.029)), n);
        });
      });
      m.scope("disc", () => {
        sncfDisc(m, at, n, flip, 2.045);
      });
    });
}

/** The rail on the bonnet along the windscreens' foot, its ends bent down; the ledges over the lower box. */
function railAndLedges(m: MeshBuilder): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front rail" : "rear rail", () => {
      const at = (z: number, up: number, d = 0.12): Vec3 => [e * (9.055 + d - VEE * Math.abs(z)), FOOT + up, z];
      const y = 0.055;
      for (const s of [1, -1]) {
        m.rod("rail", at(0, y), at(s * 1.13, y), 0.017, 6);
        m.rod("rail", at(s * 1.13, y), at(s * 1.21, -0.06, 0.06), 0.017, 6);
        for (const z of [0.4, 0.98]) m.rod("rail", at(s * z, y), at(s * z, -0.08), 0.013, 5, false);
      }
    });
  m.scope("step ledges", () => {
    for (const e of [1, -1]) {
      const plan = (q: Ring): Ring => (e > 0 ? q : q.map(([x, z]): [number, number] => [-x, z]).reverse());
      const turn = (q: Ring): Ring => q.map(([x, z]): [number, number] => [x, -z]).reverse();
      // round the corner: a plate along the face, one along the bevel (6572, 6549)
      const along: Ring = [[9.52, 0.66], [9.46, 1.3], [9.68, 1.33], [9.74, 0.66]];
      const bevel: Ring = [[9.46, 1.3], [9.3, 1.52], [9.45, 1.545], [9.68, 1.33]];
      for (const q of [along, bevel]) {
        m.prism("ledge", plan(q), LEDGE - 0.03, LEDGE + 0.004);
        m.cap("ledge", plan(q), LEDGE - 0.03, false);
        m.prism("ledge", plan(turn(q)), LEDGE - 0.03, LEDGE + 0.004);
        m.cap("ledge", plan(turn(q)), LEDGE - 0.03, false);
      }
      const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      block(m, "ledge", ...x(9.55, 9.76), LEDGE - 0.03, LEDGE + 0.004, -0.24, 0.24);
      for (const z of [0.2, 0.74, 1.24]) for (const s of [1, -1]) {
        const t: Ring = e > 0 ? [[9.45, LEDGE - 0.2], [9.7, LEDGE - 0.03], [9.45, LEDGE - 0.03]] : [[-9.45, LEDGE - 0.2], [-9.45, LEDGE - 0.03], [-9.7, LEDGE - 0.03]];
        m.sweep("ledge", "z", t, s * z - 0.012, t, s * z + 0.012);
      }
    }
  });
}

/** The buffers' height. */
const Y = 1.055;

/** The two buffers of end e with their D-shaped heads, set `out` further out than the CC 6500's. */
export function buffers(m: MeshBuilder, e: number, out = 0): void {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  for (const s of [1, -1]) {
    const z = s * 0.875;
    m.scope(s > 0 ? "right buffer" : "left buffer", () => {
      block(m, "buffer", ...x(9.44, 9.53), Y - 0.17, Y + 0.17, z - 0.2, z + 0.2);
      const [b0, b1] = [ngon(12, 0.155, 0, z, Y), ngon(12, 0.125, 0, z, Y)];
      m.sweep("buffer", "x", e > 0 ? b0 : b1, x(9.5, 9.85)[0], e > 0 ? b1 : b0, x(9.5, 9.85)[1]);
      const pl = ngon(10, 0.095, 0, z, Y);
      m.sweep("steel", "x", pl, x(9.85, 10.05)[0], pl, x(9.85, 10.05)[1]);
      // square toward the coupling, round toward the outside (6549, 6572)
      const head = ([[0.57, Y - 0.16], [0.6, Y - 0.185], [1.05, Y - 0.185], [1.16, Y - 0.14], [1.22, Y - 0.06], [1.22, Y + 0.06], [1.16, Y + 0.14], [1.05, Y + 0.185], [0.6, Y + 0.185], [0.57, Y + 0.16]] as Ring).map(([a, b]): [number, number] => [a + out, b]);
      const q: Ring = s > 0 ? head : head.map(([a, b]): [number, number] => [-a, b]).reverse();
      m.sweep("buffer", "x", q, x(10.035, 10.09)[0], q, x(10.035, 10.09)[1]);
      const wear = ngon(10, 1).map(([a, b]): [number, number] => [z + a * 0.19, Y + b * 0.11]);
      m.sweep("wear", "x", wear, x(10.08, 10.095)[0], wear, x(10.08, 10.095)[1]);
    });
  }
}

/** The screw coupling of end e. */
export function coupling(m: MeshBuilder, e: number): void {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("coupling", () => {
    block(m, "underframe", ...x(9.56, 9.86), Y - 0.07, Y + 0.05, -0.06, 0.06);
    block(m, "underframe", ...x(9.84, 9.93), Y - 0.04, Y + 0.13, -0.05, 0.05);
    for (const s of [1, -1]) m.rod("steel", [e * 9.86, Y + 0.02, s * 0.09], [e * 9.82, 0.62, s * 0.08], 0.022, 6);
    m.rod("steel", [e * 9.82, 0.64, -0.13], [e * 9.82, 0.64, 0.13], 0.035, 6);
    m.rod("steel", [e * 9.82, 0.64, 0], [e * 9.8, 0.36, 0], 0.028, 6);
    block(m, "steel", ...x(9.77, 9.85), 0.33, 0.41, -0.07, 0.07);
  });
}

/** The brake and air pipes of end e and their hoses. */
export function pipes(m: MeshBuilder, e: number): void {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.scope("pipes", () => {
    const path = (mat: string, r: number, pts: readonly Vec3[]) => {
      for (let i = 1; i < pts.length; i++) m.rod(mat, [e * pts[i - 1]![0], pts[i - 1]![1], pts[i - 1]![2]], [e * pts[i]![0], pts[i]![1], pts[i]![2]], r, 5);
    };
    for (const s of [1, -1]) {
      path("pipe", 0.024, [[9.54, 1.2, s * 0.56], [9.68, 1.33, s * 0.54], [9.68, 1.33, s * 0.36], [9.68, 1.16, s * 0.31]]);
      path("hose", 0.03, [[9.68, 1.18, s * 0.31], [9.7, 0.85, s * 0.25], [9.62, 0.68, s * 0.22]]);
      // the brake hose hanging in a loop outside each buffer (6549, 6572)
      path("hose", 0.026, [[9.58, 1.3, s * 1.24], [9.64, 0.95, s * 1.25], [9.68, 0.62, s * 1.17], [9.68, 0.47, s * 0.98], [9.6, 0.6, s * 0.8], [9.52, 0.84, s * 0.74]]);
      block(m, "cock", ...x(9.54, 9.62), 1.24, 1.34, s * 1.24 - 0.03, s * 1.24 + 0.03);
      block(m, "underframe", ...x(9.4, 9.58), 0.62, 0.88, s * 0.5 - 0.1, s * 0.5 + 0.1);
    }
  });
}

/** The buffers with their D-shaped heads, the screw coupling, the pipes and hoses, the plough or the rail guards. */
function draught(m: MeshBuilder, p: EndPaint): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front draught gear" : "rear draught gear", () => {
      const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      buffers(m, e);
      coupling(m, e);
      pipes(m, e);
      if (p.plough)
        m.scope("plough", () => {
          // 6558, 6549: a middle blade raked back, folded at 0.8 m, the wings swept back and up
          for (const s of [1, -1]) {
            m.slab("plough", [[e * 9.62, 0.17, 0], [e * 9.62, 0.17, s * 0.8], [e * 9.5, 0.5, s * 0.8], [e * 9.5, 0.5, 0]], [-e * 0.04, 0, 0]);
            m.slab("plough", [[e * 9.62, 0.17, s * 0.8], [e * 9.3, 0.4, s * 1.38], [e * 9.2127, 0.64, s * 1.38], [e * 9.5, 0.5, s * 0.8]], [-e * 0.04, 0, 0]);
            block(m, "underframe", ...x(9.2, 9.5), 0.42, 0.89, s * 0.62 - 0.05, s * 0.62 + 0.05);
          }
        });
      else
        m.scope("rail guards", () => {
          // 6530, 6572: a plate ahead of each rail
          for (const s of [1, -1]) {
            block(m, "underframe", ...x(9.14, 9.19), 0.14, 0.89, s * 0.75 - 0.2, s * 0.75 + 0.2);
            block(m, "underframe", ...x(8.95, 9.15), 0.3, 0.89, s * 0.93 - 0.03, s * 0.93 + 0.03);
            const hole = ngon(10, 0.08, 0, s * 0.75, 0.42);
            m.sweep("hose", "x", hole, x(9.18, 9.195)[0], hole, x(9.18, 9.195)[1]);
          }
        });
    });
}

/** Everything that stands on the two ends. */
export function ends(m: MeshBuilder, p: EndPaint): void {
  windscreens(m);
  lamps(m);
  plateAndDisc(m, p);
  railAndLedges(m);
  draught(m, p);
}

