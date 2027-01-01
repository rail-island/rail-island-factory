// The SNCF CC 72000's shell and its two "nez casse" ends (frCc72000.ts): the faceted skin of
// its sister CC 6500 (frCc6500Nose.ts) under the diesel's tall domed roof. Measured with five
// cameras fitted together (photographs: assets/sncf-cc72000/SOURCES.md) - 72084 at Noyelles,
// Longueau and Montlucon and 72064, three-quarter, and 72163 side-on - over the axles, the
// buffers and the 2.952 m body, 2 px rms in the near ones, about 3 cm:
//
// - the face leans out 0.15 m from the step ledge (1.49 m) to its brow (2.23 m), breaks back to
//   2.52 m, and a flat bonnet climbs 23 degrees to the windscreens' foot, 0.65 m behind the
//   brow; bevelled corners and shoulders, the whole end a shallow vee in plan;
// - the cab front leans out 0.21 m to a deep white visor; two big panes with a narrow pillar;
// - over the visor the cab roof is a dome: a sloping white front, then a curve back to the
//   crown 2.1 m behind the lip, its sloping sides running on into the roof's (1.44 m at
//   the gutter, 0.88 m out at 4.17 m);
// - head and red lamp in one tapering housing each side (0.84 and 0.56 m off the middle), the
//   red plate and the SNCF disc between them; the roof headlight in a deep square box.
//
// Points are given for the front end's +z half; `facet` and `put` mirror them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { rect, surfacePanel, lerpTable, type Place } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { buffers, coupling, facet, pipes, put, sncfDisc } from "./frCc6500Nose.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The body's half width (the published 2.952 m). */
export const W = 1.476;
/** The side wall's foot, the deep sill's foot under each cab, the step ledge, the brow, the windscreens' foot, the wall's top, the gutter. */
export const SILL = 1.13;
export const DEEP = 0.88;
export const LEDGE = 1.49;
export const BROW = 2.23;
export const FOOT = 2.72;
export const WALL_TOP = 3.36;
export const GUTTER = 3.52;
/** The roof's shoulder: height and half width; the crown (the published 4.29 m); the cab roof's joint at the shoulder and at the gutter. */
export const SHOULDER = 4.17;
export const SHOULDER_Z = 0.88;
export const GUTTER_Z = 1.44;
export const CROWN = 4.29;
export const JOINT = [7.18, 7.38] as const;
const VEE = 0.088;
/** Half width of the face between its bevelled corners. */
const ZC = 1.27;

/** The end's centre line [y, x]: box, ledge, brow, the break, the bonnet's front edge, the windscreens' foot and head. */
export const TIP: Table = [[DEEP, 9.62], [LEDGE, 9.62], [BROW, 9.77], [2.46, 9.69], [2.52, 9.6], [FOOT, 9.12], [WALL_TOP, 9.33]];
/** Where the side wall ends, [y, x]: up the bevelled corner, along the shoulder, up the cab's corner. */
const WALL_END: Table = [[LEDGE, 9.3], [BROW, 9.465], [2.32, 9.42], [2.36, 9.35], [2.47, 8.78], [FOOT, 8.755], [WALL_TOP, 8.985]];
export const wallEnd = (y: number): number => lerpTable(WALL_END, y);
/** The cab roof's centre line behind the gutter, [y, x], front first (72163's outline). */
const DOME: Table = [[3.73, 9.12], [3.85, 8.95], [3.96, 8.71], [4.05, 8.44], [4.12, 8.14], [SHOULDER, 7.75], [SHOULDER + 0.005, JOINT[0]]];

const point = (y: number, z: number): Vec3 => [lerpTable(TIP, y) - VEE * z, y, z];
/** The roof side's half width at height y: one sloping plane from the gutter to the shoulder. */
export const roofZ = (y: number): number => GUTTER_Z + ((SHOULDER_Z - GUTTER_Z) * (y - GUTTER)) / (SHOULDER - GUTTER);

export interface BodyPaint {
  /** The nose face and its bevelled corners below the bonnet's break, the box under the ledge, the side wall: bands, bottom first. */
  face: readonly Band[];
  low: readonly Band[];
  lowSide: readonly Band[];
  side: readonly Band[];
  bonnet: string;
  cab: string;
  /** The visor and the gutter band along the sides; the sloping front of the cab roof. */
  visor: string;
  brow: string;
  dome: string;
  /** The roof's sloping sides and its flat top. */
  roof: string;
  crown: string;
}

/** The faceted shell: the nose, the cab front, the visor and the domed cab roof, the roof, the sides and the deep sills. */
export function shell(m: MeshBuilder, p: BodyPaint): void {
  const A = point(LEDGE, ZC), A0 = point(LEDGE, 0), B = point(BROW, ZC), B0 = point(BROW, 0);
  const C = point(2.46, 1.25), C0 = point(2.46, 0), E = point(2.52, 1.2), E0 = point(2.52, 0);
  const F = point(FOOT, 1.24), F0 = point(FOOT, 0), T = point(WALL_TOP, 1.24), T0 = point(WALL_TOP, 0);
  const D = (y: number): Vec3 => [wallEnd(y), y, W];
  facet(m, "nose face", p.face, [A0, A, B, B0]);
  facet(m, "nose corner", p.face, [A, D(LEDGE), D(BROW), B]);
  facet(m, "nose brow", p.bonnet, [B0, B, C, C0]);
  facet(m, "nose edge", p.bonnet, [C0, C, E, E0]);
  facet(m, "brow corner", p.bonnet, [B, D(BROW), D(2.32), C]);
  facet(m, "edge corner", p.bonnet, [C, D(2.32), D(2.36), E]);
  facet(m, "bonnet", p.bonnet, [E0, E, F, F0]);
  facet(m, "bonnet shoulder", p.bonnet, [E, D(2.36), D(2.47)]);
  facet(m, "bonnet side", p.bonnet, [E, D(2.47), F]);
  facet(m, "bonnet heel", p.bonnet, [F, D(2.47), D(FOOT)]);
  facet(m, "cab front", p.cab, [F0, F, T, T0]);
  facet(m, "cab corner", p.cab, [F, D(FOOT), D(WALL_TOP), T]);
  // the visor: its lip hanging over the cab front, the band leaning back to the gutter
  const V0: Vec3 = [9.37, WALL_TOP, 0], V: Vec3 = [9.37 - VEE * 1.28, WALL_TOP, 1.28], VS: Vec3 = [9.02, WALL_TOP, W];
  const L0: Vec3 = [9.22, GUTTER, 0], L: Vec3 = [9.22 - VEE * 1.31, GUTTER, 1.31], LS: Vec3 = [8.95, GUTTER, GUTTER_Z];
  m.scope("visor lip", () => {
    for (const e of [1, -1]) for (const s of [1, -1])
      m.facets(p.visor, [T0, V0, V, T0, V, T, T, V, VS, T, VS, D(WALL_TOP)].map((q) => put(e, s, q)), [0, -1, 0]);
  });
  facet(m, "visor", p.visor, [V0, V, L, L0]);
  facet(m, "visor corner", p.visor, [V, VS, LS, L]);
  facet(m, "visor side", p.visor, [VS, [0, WALL_TOP, W], [0, GUTTER, GUTTER_Z], LS]);
  // the cab roof: the sloping front with its corner, then courses back to the joint
  const last = DOME.length - 1;
  const ridge = (i: number): Vec3 => {
    const [y0, x] = DOME[i]!, y = Math.min(y0 - (i === 0 ? 0.005 : 0.03), SHOULDER);
    const k = i >= last - 1 ? 0 : VEE * (1 - i / last);
    return i === last ? [x, SHOULDER, SHOULDER_Z] : [x - k * roofZ(y), y, roofZ(y)];
  };
  const middle = (i: number): Vec3 => { const [y, x] = DOME[i]!; return [x, y, 0]; };
  const half = (i: number): Vec3 => { const r = ridge(i), c = middle(i); return [(c[0] * 1.1 + r[0] * 0.9) / 2, c[1] - (c[1] - r[1]) * 0.3, r[2] * 0.55]; };
  const gutter = (i: number): Vec3 => [LS[0] + ((JOINT[1] - LS[0]) * i) / last, GUTTER, GUTTER_Z];
  facet(m, "roof front", p.brow, [L0, L, ridge(0), half(0), middle(0)]);
  facet(m, "roof front corner", p.brow, [L, LS, ridge(0)]);
  for (let i = 1; i <= last; i++) {
    const a = i - 1;
    facet(m, `cab roof ${i}`, p.dome, [middle(a), half(a), half(i), middle(i)]);
    facet(m, `cab roof side ${i}`, p.dome, [half(a), ridge(a), ridge(i), half(i)]);
    facet(m, `cab roof slope ${i}`, p.dome, [ridge(a), gutter(a), gutter(i), ridge(i)]);
  }
  facet(m, "roof slope", p.roof, [[JOINT[0], SHOULDER, SHOULDER_Z], [JOINT[1], GUTTER, GUTTER_Z], [0, GUTTER, GUTTER_Z], [0, SHOULDER, SHOULDER_Z]]);
  facet(m, "crown", p.crown, [half(last), [JOINT[0], SHOULDER, SHOULDER_Z], [0, SHOULDER, SHOULDER_Z], [0, half(last)[1], half(last)[2]]]);
  facet(m, "crown middle", p.crown, [middle(last), half(last), [0, half(last)[1], half(last)[2]], [0, SHOULDER + 0.005, 0]]);
  // the side walls, cut where their end bends
  m.scope("walls", () => {
    const ys = WALL_END.map(([y]) => y);
    for (let i = 1; i < ys.length; i++) facet(m, `course ${i}`, p.side, [[0, ys[i - 1]!, W], D(ys[i - 1]!), D(ys[i]!), [0, ys[i]!, W]]);
  });
  // the box under the ledge: a sharp corner at the body's full width, the sill deepening under the cab
  const K = (y: number): Vec3[] => [point(LEDGE, 0), point(LEDGE, ZC), [9.47, y, 1.45], [9.44, y, W]].map((q): Vec3 => [q[0]!, y, q[2]!]);
  const [k0, k1] = [K(DEEP), K(LEDGE)];
  facet(m, "lower front", p.low, [k0[0]!, k0[1]!, k1[1]!, k1[0]!]);
  facet(m, "lower front end", p.low, [k0[1]!, k0[2]!, k1[2]!, k1[1]!]);
  facet(m, "lower corner", p.low, [k0[2]!, k0[3]!, k1[3]!, k1[2]!]);
  facet(m, "lower side", p.lowSide, [[0, SILL, W], [9.44, SILL, W], [9.44, LEDGE, W], [0, LEDGE, W]]);
  facet(m, "deep sill", p.lowSide, [[7.4, SILL, W], [8.85, DEEP, W], [9.44, DEEP, W], [9.44, SILL, W]]);
  m.scope("ledge corner", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const q = [A, k1[2]!, k1[3]!, D(LEDGE)].map((v) => put(e, s, v));
      m.facets(p.low[p.low.length - 1]![2], [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 1, 0]);
    }
  });
  m.scope("underside", () => {
    for (const s of [1, -1]) {
      const under = (a: Vec3[]) => { for (let i = 1; i + 1 < a.length; i++) m.facets("underframe", [a[0]!, a[i]!, a[i + 1]!], [0, -1, 0]); };
      under([[-7.4, SILL, 0], [7.4, SILL, 0], [7.4, SILL, s * W], [-7.4, SILL, s * W]]);
      for (const e of [1, -1]) {
        under([[7.4, SILL, 0], [8.85, DEEP, 0], [8.85, DEEP, W], [7.4, SILL, W]].map((q) => put(e, s, q as Vec3)));
        under([[8.85, DEEP, 0], ...k0, [8.85, DEEP, W]].map((q) => put(e, s, q as Vec3)));
      }
    }
  });
}

/** The point d off the end's surface at z (u), height y. */
const onNose = (e: number): Place => (z, y, d) => [e * (lerpTable(TIP, y) - VEE * Math.abs(z) + d), y, z];

/** A panel on one half of end e; `poly` in (z, y) for the +z half, counter-clockwise. */
function halfPanel(m: MeshBuilder, mat: string, e: number, s: number, poly: Ring, d0: number, d1: number): void {
  surfacePanel(m, mat, onNose(e), [e, 0, 0], s > 0 ? poly : poly.map(([z, y]): [number, number] => [-z, y]).reverse(), d0, d1);
}

export interface EndPaint {
  number: string;
  /** The 1938 disc of the blue livery; the later scheme has none. */
  disc: boolean;
  plateRim: string;
  /** The roof headlight's box. */
  lampBox: string;
}

/** The panes in thin black frames, filling the cab front from the pillar to the bevelled corner. */
function windscreens(m: MeshBuilder): void {
  m.scope("windscreens", () => {
    const pane = (g: number): Ring => [[0.15 + g, FOOT + 0.025 + g], [1.222 - g, FOOT + 0.025 + g], [1.222 - g, WALL_TOP - 0.012 - g], [0.14 + g, WALL_TOP - 0.012 - g]];
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          m.scope("frame", () => halfPanel(m, "rubber", e, s, pane(0), -0.01, 0.014));
          m.scope("glass", () => halfPanel(m, "glass", e, s, pane(0.045), -0.005, 0.02));
          // the wiper hangs from its motor on the visor, both the same way as read from ahead (72084)
          const r = -e, at = onNose(e); // the reader's right along z
          const zp = s * 0.66, zq = zp - r * 0.3;
          m.scope("wiper", () => {
            m.rod("wiper", at(zp, WALL_TOP + 0.05, 0.1), at((zp + zq) / 2, 3.14, 0.055), 0.013, 5);
            m.rod("wiper", at((zp + zq) / 2 + r * 0.05, 3.2, 0.045), at(zq, 2.95, 0.04), 0.013, 5);
            const x = 9.3 - VEE * 0.66;
            block(m, "motor", Math.min(e * (x - 0.05), e * (x + 0.07)), Math.max(e * (x - 0.05), e * (x + 0.07)), 3.38, 3.47, zp - 0.1, zp + 0.1);
          });
          // the small signal lamp's bracket over the pillar's side
          const x = 9.3 - VEE * 0.38;
          m.scope("bracket", () => block(m, "bracketRust", Math.min(e * (x - 0.05), e * (x + 0.06)), Math.max(e * (x - 0.05), e * (x + 0.06)), 3.37, 3.5, s * 0.38 - 0.045, s * 0.38 + 0.045));
        });
  });
}

/** A close pair of lamps in one housing that tapers from the big headlight to the red lamp; the tail board bracket by the bevel. */
function lamps(m: MeshBuilder): void {
  const HEAD = { z: 0.84, y: 1.765, r: 0.155 }, RED = { z: 0.563, y: 1.72, r: 0.108 };
  const hull: Ring = [];
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 - 0.02 + (Math.PI * i) / 7; hull.push([HEAD.z + (HEAD.r + 0.03) * Math.cos(a), HEAD.y + (HEAD.r + 0.03) * Math.sin(a)]); }
  for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + 0.02 + (Math.PI * i) / 5; hull.push([RED.z + (RED.r + 0.025) * Math.cos(a), RED.y + (RED.r + 0.025) * Math.sin(a)]); }
  m.scope("lamps", () => {
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          const mir = (q: Ring): Ring => (s > 0 ? q : q.map(([z, y]): [number, number] => [-z, y]).reverse());
          const along = (mat: string, q: Ring, a: number, b: number) => m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b));
          m.scope("housing", () => along("pod", mir(hull), 9.5, 9.69));
          const lamp = (z: number, y: number, r: number, lens: string) => {
            along("chrome", ngon(14, r, 0, s * z, y), 9.685, 9.73);
            along(lens, ngon(12, r - 0.042, 0, s * z, y), 9.725, 9.742);
          };
          m.scope("headlight", () => lamp(HEAD.z, HEAD.y, HEAD.r, "lampHead"));
          m.scope("red lamp", () => lamp(RED.z, RED.y, RED.r, "lampRed"));
          m.scope("bracket", () => {
            halfPanel(m, "pod", e, s, rect(1.15, 1.6, 1.25, 1.88), -0.01, 0.03);
            halfPanel(m, "pod", e, s, rect(1.17, 1.7, 1.235, 1.83), 0.02, 0.075);
            halfPanel(m, "reflector", e, s, rect(1.178, 1.715, 1.227, 1.79), 0.07, 0.08);
          });
        });
  });
}

/** The number plate between the lamps and the SNCF disc over it. */
function plateAndDisc(m: MeshBuilder, p: EndPaint): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front plate and disc" : "rear plate and disc", () => {
      const at: Place = (z, y, d) => [e * (lerpTable(TIP, y) + d), y, z];
      const n: Vec3 = [e, 0, 0], flip = e > 0;
      m.scope("plate", () => {
        surfacePanel(m, p.plateRim, at, n, rect(-0.335, 1.59, 0.335, 1.81), -0.04, 0.02);
        surfacePanel(m, "plateField", at, n, rect(-0.3, 1.62, 0.3, 1.78), 0, 0.025);
        const h = 0.11;
        [...p.number].forEach((ch, i) => {
          const u = (flip ? -1 : 1) * (i - (p.number.length - 1) / 2) * 0.105, w = wordWidth(ch, h, { weight: 0.2 });
          m.facets("white", letters(ch, flip ? u + w / 2 : u - w / 2, 1.7 - h / 2, h, flip, { weight: 0.2 }).map(([a, b]) => at(a, b, 0.029)), n);
        });
      });
      if (p.disc) m.scope("disc", () => sncfDisc(m, at, n, flip, 2.04));
    });
}

/** The headlight in its deep square box on the cab roof, its white sides flaring back into the dome; the horns behind it. */
function roofLamp(m: MeshBuilder, p: EndPaint): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front roof headlight" : "rear roof headlight", () => {
      const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      const sec = (w: number, y1: number): Ring => [[-w, GUTTER + 0.005], [w, GUTTER + 0.005], [w, y1], [-w, y1]];
      const [back, face] = [sec(0.36, 3.84), sec(0.235, 3.875)];
      m.sweep("white", "x", e > 0 ? back : face, x(8.8, 9.32)[0], e > 0 ? face : back, x(8.8, 9.32)[1]);
      block(m, p.lampBox, ...x(9.315, 9.34), GUTTER + 0.01, 3.87, -0.23, 0.23);
      const lens = (mat: string, r: number, a: number, b: number) => { const q = ngon(14, r, 0, 0, 3.695); m.sweep(mat, "x", q, x(a, b)[0], q, x(a, b)[1]); };
      lens("chrome", 0.165, 9.335, 9.375);
      lens("lampHead", 0.118, 9.37, 9.39);
      block(m, "motor", ...x(8.98, 9.24), 3.87, 3.99, -0.16, 0.16);
    });
  m.scope("horns", () => {
    for (const e of [1, -1])
      for (const z of [-0.12, 0.12])
        m.scope(`${e > 0 ? "front" : "rear"} ${z > 0 ? "right" : "left"}`, () => {
          const y = CROWN - 0.01, tip = z > 0 ? 8.06 : 7.98;
          m.rod("horn", [e * 7.62, y, z], [e * (tip - 0.16), y, z], 0.04, 6);
          const [t, b] = [ngon(10, 0.045, 0, z, y), ngon(10, 0.095, 0, z, y)];
          m.sweep("horn", "x", e > 0 ? t : b, Math.min(e * (tip - 0.18), e * tip), e > 0 ? b : t, Math.max(e * (tip - 0.18), e * tip));
          block(m, "motor", e * 7.75 - 0.05, e * 7.75 + 0.05, SHOULDER - 0.05, y, z - 0.035, z + 0.035);
        });
  });
}

/** The rail on the bonnet along the windscreens' foot; the serrated ledges over the box. */
function railAndLedges(m: MeshBuilder): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front rail" : "rear rail", () => {
      const at = (z: number, up: number, d = 0.12): Vec3 => [e * (9.12 + d - VEE * Math.abs(z)), FOOT + up, z];
      const y = 0.05;
      for (const s of [1, -1]) {
        m.rod("rail", at(0, y), at(s * 1.11, y), 0.017, 6);
        m.rod("rail", at(s * 1.11, y), at(s * 1.2, -0.06, 0.06), 0.017, 6);
        for (const z of [0.4, 0.97]) m.rod("rail", at(s * z, y), at(s * z, -0.08), 0.013, 5, false);
      }
    });
  m.scope("step ledges", () => {
    for (const e of [1, -1]) {
      const plan = (q: Ring): Ring => (e > 0 ? q : q.map(([x, z]): [number, number] => [-x, z]).reverse());
      const turn = (q: Ring): Ring => q.map(([x, z]): [number, number] => [x, -z]).reverse();
      const along: Ring = [[9.52, 0.62], [9.46, 1.28], [9.71, 1.31], [9.78, 0.62]];
      const bevel: Ring = [[9.46, 1.28], [9.3, 1.496], [9.45, 1.52], [9.71, 1.31]];
      for (const q of [along, bevel])
        for (const r of [plan(q), plan(turn(q))]) {
          m.prism("ledge", r, LEDGE - 0.03, LEDGE + 0.006);
          m.cap("ledge", r, LEDGE - 0.03, false);
        }
      const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      block(m, "ledge", ...x(9.55, 9.79), LEDGE - 0.03, LEDGE + 0.006, -0.24, 0.24);
      for (const z of [0.2, 0.7, 1.2]) for (const s of [1, -1]) {
        const t: Ring = e > 0 ? [[9.45, LEDGE - 0.2], [9.72, LEDGE - 0.03], [9.45, LEDGE - 0.03]] : [[-9.45, LEDGE - 0.2], [-9.45, LEDGE - 0.03], [-9.72, LEDGE - 0.03]];
        m.sweep("box", "z", t, s * z - 0.012, t, s * z + 0.012);
      }
    }
  });
}

/** The buffers set well out, the screw coupling and hoses, and the grey coupler box hanging under the headstock. */
function draught(m: MeshBuilder): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front draught gear" : "rear draught gear", () => {
      const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      buffers(m, e, 0.085);
      coupling(m, e);
      pipes(m, e);
      m.scope("coupler box", () => {
        block(m, "underframe", ...x(9.1, 9.5), 0.6, DEEP + 0.005, -0.62, 0.62);
        block(m, "gear", ...x(9.34, 9.62), 0.2, 0.64, -0.27, 0.27);
      });
    });
}

/** Everything that stands on the two ends. */
export function ends(m: MeshBuilder, p: EndPaint): void {
  windscreens(m);
  lamps(m);
  plateAndDisc(m, p);
  roofLamp(m, p);
  railAndLedges(m);
  draught(m);
}
