// The SNCF BB 27000's shell and its two ends (frBb27000.ts). Measured with five cameras fitted
// together over the photographs (assets/sncf-bb27000/SOURCES.md): 427020, 427065 and 427094
// three-quarter, 427167 and 427002 nearly head-on, scaled by the 19.52 m over the buffers, the
// pivots' 10.06 m and the 2.857 m body; 1 - 4 px rms, about 3 cm on the faces:
//
// - the green nose is a bulging bumper under the cab front: upright at 9.14 m (1.46 - 2.0 m high), it
//   rounds over a shoulder back to the cab front's foot, 0.28 m behind at 2.49 m; its corners
//   are rounded in plan from 0.85 m out, and end on the side wall at 8.64 m;
// - over the joint the cab front leans back 30 degrees between two green pillars that run into the
//   sides: the windscreen nearly a rectangle, 1.95 m wide, 2.76 - 3.57 m, one pane in a grey panel
//   with a grab bar on its foot; over 3.47 m everything is roof grey, the roof's edge at 3.74 m;
// - white lamps (1.01 m out, 1.71 m high) outboard of the red ones (0.77, 1.60), perforated grilles
//   between them and round both corners, a tubular step rail over each corner; the third lamp in a hollow
//   on the shoulder (2.38 m);
// - under the nose an open buffer beam: a light grey box round each corner (0.83 - 1.28 m), a tread
//   platform on brackets with two steps each side, wide buffer heads set outward of their casings,
//   the screw coupling, looped hoses, and low over the rails a curved rail guard.
//
// The profile is given as |x| and the distance across u >= 0; `corner` puts it in all four corners.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The body's half width (2.857 m). */
export const W = 1.43;
/** The body's foot, the cabs' deep skirt, the nose's foot, the joint over the nose, the side wall's bend, the paint's top, the roof's edge. */
export const SILL = 1.07;
export const DEEP = 0.81;
export const NOSE_FOOT = 1.32;
export const JOINT = 2.49;
export const BEND = 3.27;
export const PAINT_TOP = 3.47;
export const ROOF = 3.74;
/** The half width at the paint's top and at the roof's edge. */
export const TOP_W = 1.39;
export const ROOF_W = 1.1;
/** Where the cab roofs end and the sunk roof deck begins, |x|; the deck's height and half width. */
export const WELL_X = 6.25;
export const DECK = 3.58;
export const DECK_W = 1.03;

/** Half width [y, w]. */
const HW: Table = [[DEEP, W], [BEND, W], [PAINT_TOP, TOP_W], [ROOF, ROOF_W]];
/** The cab front's centre line [y, x]. */
const FRONT: Table = [[JOINT, 8.865], [PAINT_TOP, 8.31], [ROOF, 8.157]];
/** The cab front's plan: [u (at the full width), setback]. */
const PLAN: Table = [[0, 0], [0.55, 0.01], [0.985, 0.03], [1.16, 0.065], [1.29, 0.115], [1.38, 0.172], [W, 0.225]];
/** Columns up to this one are the grey panel, upright to the roof; the others, the pillars, lean in with the roof's slope. */
const PANEL_COLS = 2;
const PANEL_W = 0.985;

/** The nose's foremost plan and the plan of its joint, a hair in front of the cab front's foot: [u, x]. */
const BULGE: Table = [[0, 9.145], [0.6, 9.14], [0.85, 9.1], [1.02, 9.05], [1.15, 8.985], [1.255, 8.905], [1.335, 8.82], [1.395, 8.73], [W, 8.64]];
const SEAM: Table = [[0, 8.868], [0.6, 8.857], [0.85, 8.844], [1.02, 8.828], [1.15, 8.807], [1.255, 8.769], [1.335, 8.731], [1.395, 8.685], [W, 8.64]];
/** How far the nose stands out between the two [y, share]: the foot's recessed strip, the lip, the upright, the round shoulder. */
const SWELL: Table = [[NOSE_FOOT, 0.72], [1.4, 0.76], [1.415, 0.97], [1.46, 1], [1.95, 1], [2.12, 0.95], [2.25, 0.83], [2.35, 0.66], [2.43, 0.4], [JOINT, 0]];

/** The side wall's end, |x| at height y. */
export const wallEnd = (y: number): number => (y <= JOINT ? 8.64 : lerpTable(FRONT, y) - 0.225);
export const wallW = (y: number): number => lerpTable(HW, y);
/** The cab front's |x| at u across, height y. */
const frontX = (u: number, y: number): number => {
  const a = Math.abs(u), k = PANEL_W;
  return lerpTable(FRONT, y) - lerpTable(PLAN, a <= k ? a : k + ((a - k) * (W - k)) / (wallW(y) - k));
};
/** The nose's |x| at u across, height y. */
const noseX = (u: number, y: number): number => {
  const a = Math.min(Math.abs(u), W), s = lerpTable(SEAM, a);
  return s + (lerpTable(BULGE, a) - s) * lerpTable(SWELL, y);
};

/** Puts a quad given on the +u half of an end, facing out along `n`, in all four corners. */
function corner(m: MeshBuilder, mat: string, quads: ReadonlyArray<readonly Vec3[]>, n: Vec3): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front" : "rear", () => {
      for (const s of [1, -1]) {
        const tris: Vec3[] = [];
        for (const q of quads)
          for (let i = 1; i + 1 < q.length; i++)
            for (const p of [q[0]!, q[i]!, q[i + 1]!]) tris.push([e * p[0], p[1], s * p[2]]);
        m.facets(mat, tris, [e * n[0], n[1], s * n[2]]);
      }
    });
}

/** The nose, the cab front with its pillars and the grey cap over them, the cab roofs. */
function cabs(m: MeshBuilder): void {
  m.scope("nose", () => {
    for (let k = 1; k < BULGE.length; k++) {
      const a = BULGE[k - 1]!, b = BULGE[k]!;
      const quads: Vec3[][] = [];
      for (let i = 1; i < SWELL.length; i++) {
        const y0 = SWELL[i - 1]![0], y1 = SWELL[i]![0];
        const q: Vec3[] = [[noseX(a[0], y0), y0, a[0]], [noseX(b[0], y0), y0, b[0]], [noseX(b[0], y1), y1, b[0]], [noseX(a[0], y1), y1, a[0]]];
        quads.push(q);
      }
      m.scope(`course ${k}`, () => corner(m, "green", quads, [b[0] - a[0], 0.02, a[1] - b[1]]));
    }
    const under: Vec3[] = BULGE.map(([u]): Vec3 => [noseX(u, NOSE_FOOT), NOSE_FOOT, u]);
    m.scope("foot", () => corner(m, "underframe", [[[8.3, NOSE_FOOT, 0], ...under, [8.3, NOSE_FOOT, W]]], [0, -1, 0]));
  });
  m.scope("cab front", () => {
    const at = (k: number, y: number): Vec3 => {
      const a = PLAN[k]![0], u = a <= PANEL_W ? a : PANEL_W + ((a - PANEL_W) * (wallW(y) - PANEL_W)) / (W - PANEL_W);
      return [lerpTable(FRONT, y) - PLAN[k]![1], y, u];
    };
    for (let k = 1; k < PLAN.length; k++) {
      const n: Vec3 = [PLAN[k]![0] - PLAN[k - 1]![0], 0.1, PLAN[k]![1] - PLAN[k - 1]![1]];
      const quad = (y0: number, y1: number): Vec3[] => [at(k - 1, y0), at(k, y0), at(k, y1), at(k - 1, y1)];
      m.scope(`course ${k}`, () => {
        corner(m, k <= PANEL_COLS ? "surround" : "green", [quad(JOINT, BEND), quad(BEND, PAINT_TOP)], n);
        m.scope("cap", () => corner(m, "roofGrey", [quad(PAINT_TOP, ROOF)], n));
      });
    }
    m.scope("cab roof", () => corner(m, "roofGrey", [[[WELL_X, ROOF, 0], ...PLAN.map((_, k) => at(k, ROOF)), [WELL_X, ROOF, ROOF_W]]], [0, 1, 0]));
  });
}

/** The green cab's back edge on the sides, |x| at height y; the white band behind it is this wide. */
export const greenEdge = (y: number): number => 3.07 + 0.554 * (PAINT_TOP - y);
export const WHITE_W = 3.69;
/** Under the green cab and the grey side the skirt is grey up to here; the white runs down to the sill. */
export const SKIRT_TOP = 1.39;
/** The livery turns about the vertical axis: the green cab is at end 1 (+x) on the left side (-z), at end 2 on the right. */
export const greenEnd = (s: number): number => -s;
/** The paint at x on side s, height y. */
export function paintAt(s: number, x: number, y: number): "green" | "white" | "body" | "skirt" {
  const t = greenEnd(s) * x, g = greenEdge(y);
  const zone = t > g ? "green" : t > g - WHITE_W ? "white" : "body";
  return y < SKIRT_TOP && zone !== "white" ? "skirt" : zone;
}

/** The side walls in their paint, the cabs' deep skirts, the roof's slopes, its rim and its sunk deck. */
function walls(m: MeshBuilder): void {
  const ys = [SILL, SKIRT_TOP, JOINT, BEND, PAINT_TOP];
  for (const s of [1, -1])
    m.scope(s > 0 ? "right wall" : "left wall", () => {
      const e = greenEnd(s);
      const edges: ReadonlyArray<(y: number) => number> = [(y) => -wallEnd(y), (y) => greenEdge(y) - WHITE_W, greenEdge, wallEnd];
      for (const [zone, name] of ["grey side", "white band", "green cab"].entries())
        m.scope(name, () => {
          for (let i = 1; i < ys.length; i++) {
            const y0 = ys[i - 1]!, y1 = ys[i]!;
            const a = edges[zone]!, b = edges[zone + 1]!;
            const p = (x: number, y: number): Vec3 => [e * x, y, s * wallW(y)];
            const mat = zone === 1 ? "white" : i === 1 ? "skirt" : zone === 0 ? "body" : "green";
            m.facets(mat, [p(a(y0), y0), p(b(y0), y0), p(b(y1), y1), p(a(y0), y0), p(b(y1), y1), p(a(y1), y1)], [0, 0, s]);
          }
        });
    });
  m.scope("deep skirt", () => corner(m, "skirt", [[[7.4, SILL, W], [7.91, DEEP, W], [8.64, DEEP, W], [8.64, SILL, W]]], [0, 0, 1]));
  m.scope("roof slope", () => corner(m, "roofGrey", [[[0, PAINT_TOP, TOP_W], [wallEnd(PAINT_TOP), PAINT_TOP, TOP_W], [lerpTable(FRONT, ROOF) - 0.225, ROOF, ROOF_W], [0, ROOF, ROOF_W]]], [0, 0.5, 1]));
  m.scope("roof rim", () => corner(m, "roofGrey", [[[0, ROOF, DECK_W], [WELL_X, ROOF, DECK_W], [WELL_X, ROOF, ROOF_W], [0, ROOF, ROOF_W]]], [0, 1, 0]));
  m.scope("roof well", () => {
    corner(m, "roofGrey", [[[0, DECK, DECK_W], [WELL_X, DECK, DECK_W], [WELL_X, ROOF, DECK_W], [0, ROOF, DECK_W]]], [0, 0, -1]);
    corner(m, "roofGrey", [[[WELL_X, DECK, 0], [WELL_X, DECK, DECK_W], [WELL_X, ROOF, DECK_W], [WELL_X, ROOF, 0]]], [-1, 0, 0]);
    corner(m, "deck", [[[0, DECK, 0], [WELL_X, DECK, 0], [WELL_X, DECK, DECK_W], [0, DECK, DECK_W]]], [0, 1, 0]);
  });
  m.scope("underside", () => {
    corner(m, "underframe", [[[0, SILL, 0], [7.4, SILL, 0], [7.4, SILL, W], [0, SILL, W]], [[7.4, SILL, 0], [7.91, DEEP, 0], [7.91, DEEP, W], [7.4, SILL, W]], [[7.91, DEEP, 0], [8.64, DEEP, 0], [8.64, DEEP, W], [7.91, DEEP, W]]], [0, -1, 0]);
    corner(m, "underframe", [[[8.64, DEEP, 0], [8.64, DEEP, W], [8.64, NOSE_FOOT, W], [8.64, NOSE_FOOT, 0]]], [1, 0, 0]);
  });
}

export function shell(m: MeshBuilder): void {
  cabs(m);
  walls(m);
}

// --- what lies on the ends ----------------------------------------------------------

/** The point d off end e at the reader's u (right positive), height y, along the face's normal in plan. */
const onFace = (e: number, xOf: (u: number, y: number) => number): Place => (u, y, d) => {
  const h = 0.02, a = Math.abs(u) < W - h ? u : Math.sign(u) * (W - h);
  const k = (xOf(a + h, y) - xOf(a - h, y)) / (2 * h);
  const l = Math.hypot(1, k);
  return [e * (xOf(u, y) + d / l), y, -e * (u - (d * k) / l)];
};
const mirrorU = (q: Ring): Ring => q.map(([u, y]): [number, number] => [-u, y]).reverse();
const columns = (t: Table): number[] => t.flatMap(([u]) => (u > 0 && u < W ? [u, -u] : [0]));
const NOSE_U = columns(BULGE);

/** A panel on end e in the reader's (u, y). */
function nosePanel(m: MeshBuilder, mat: string, e: number, poly: Ring, d0: number, d1: number): void {
  surfacePanel(m, mat, onFace(e, noseX), [e, 0, 0], poly, d0, d1, NOSE_U, [1.95]);
}

/** One pane in its black frame, the grab bar on the grey panel under it, the wiper on its arm from the roof's edge. */
function windscreen(m: MeshBuilder, e: number): void {
  const at = onFace(e, frontX), n: Vec3 = [e, 0, 0];
  const pane = (g: number): Ring => rect(-0.967 + g, 2.745 + g, 0.967 - g, 3.59 - g);
  m.scope("windscreen", () => {
    m.scope("frame", () => surfacePanel(m, "rubber", at, n, pane(0), -0.01, 0.012, [-0.55, 0, 0.55], [PAINT_TOP]));
    m.scope("pane", () => surfacePanel(m, "glass", at, n, pane(0.032), 0, 0.018, [-0.55, 0, 0.55], [PAINT_TOP]));
  });
  m.scope("grab bar", () => {
    m.rod("wiper", at(-0.93, 2.6, 0.055), at(0.93, 2.6, 0.055), 0.016, 6);
    for (const u of [-0.93, 0.93]) m.rod("wiper", at(u, 2.6, 0.055), at(u * 1.02, 2.55, -0.01), 0.016, 5);
    for (const u of [-0.31, 0.31]) m.rod("wiper", at(u, 2.6, 0.055), at(u, 2.6, -0.01), 0.01, 4);
  });
  m.scope("wiper", () => {
    m.rod("wiper", at(0.05, 3.72, 0.07), at(-0.44, 3.34, 0.07), 0.024, 6);
    m.rod("wiper", at(-0.52, 3.56, 0.04), at(-0.4, 3.02, 0.04), 0.014, 5);
    m.rod("wiper", at(0.03, 3.68, -0.01), at(0.06, 3.76, 0.12), 0.05, 6);
  });
}

/** Rows of round holes, staggered, over a dark green field: the nose's perforated sheets. */
function perforated(m: MeshBuilder, e: number, u0: number, u1: number, y0: number, y1: number, nu: number, ny: number): void {
  const at = onFace(e, noseX), n: Vec3 = [e, 0, 0];
  surfaceDecal(m, "mesh", at, n, u1 - u0 > 1 ? [rect(u0, y0, 0, y1), rect(0, y0, u1, y1)] : [rect(u0, y0, (u0 + u1) / 2, y1), rect((u0 + u1) / 2, y0, u1, y1)], 0.004);
  const holes: Ring[] = [];
  const du = (u1 - u0) / nu, dy = (y1 - y0) / ny, r = Math.min(du, dy) * 0.4;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nu - (j % 2); i++) {
      const u = u0 + (i + 0.5 + (j % 2) * 0.5) * du, y = y0 + (j + 0.5) * dy;
      holes.push([[u - r, y - r * 0.55], [u, y - r * 1.1], [u + r, y - r * 0.55], [u + r, y + r * 0.55], [u, y + r * 1.1], [u - r, y + r * 0.55]]);
    }
  m.scope("holes", () => surfaceDecal(m, "meshHole", at, n, holes, 0.009));
}

/** The grilles, the lamps, the number and the emblem on the nose. */
function noseFittings(m: MeshBuilder, e: number, number: string): void {
  const at = onFace(e, noseX), n: Vec3 = [e, 0, 0];
  m.scope("middle grille", () => perforated(m, e, -0.598, 0.598, 1.47, 1.835, 14, 4));
  for (const s of [1, -1])
    m.scope(s > 0 ? "right corner" : "left corner", () => {
      const a = s > 0 ? 1.135 : -1.385, b = s > 0 ? 1.385 : -1.135;
      m.scope("grille", () => perforated(m, e, a, b, 1.48, 1.815, 3, 4));
      // the tubular step rail over the grille, turning down beside the lamp
      m.scope("rail", () => {
        const p: Vec3[] = [at(s * 1.415, 1.85, -0.03), at(s * 1.4, 1.85, 0.05), at(s * 1.255, 1.85, 0.05), at(s * 1.12, 1.84, 0.05), at(s * 1.1, 1.8, 0.05), at(s * 1.1, 1.5, 0.05), at(s * 1.1, 1.46, -0.03)];
        for (let i = 1; i < p.length; i++) m.rod("green", p[i - 1]!, p[i]!, 0.015, 4, false);
      });
      m.scope("headlight", () => {
        nosePanel(m, "rubber", e, ngon(12, 0.118, 0, s * 0.985, 1.713), -0.005, 0.014);
        surfaceDecal(m, "chrome", at, n, [ngon(12, 0.09, 0, s * 0.985, 1.713)], 0.02);
        nosePanel(m, "lampHead", e, ngon(10, 0.068, 0, s * 0.985, 1.713), 0.018, 0.026);
      });
      m.scope("red lamp", () => {
        nosePanel(m, "rubber", e, ngon(12, 0.105, 0, s * 0.755, 1.6), -0.005, 0.012);
        nosePanel(m, "lampRed", e, ngon(10, 0.088, 0, s * 0.755, 1.6), 0.01, 0.02);
      });
      // the hollow beside the shoulder lamp
      const slot: Ring[] = [[[0.14, 2.35], [0.2, 2.35], [0.345, 2.43], [0.235, 2.43]], [[0.235, 2.43], [0.345, 2.43], [0.4, 2.465], [0.275, 2.465]]];
      m.scope("hollow", () => surfaceDecal(m, "greenShade", at, [e, 0.5, 0], slot.map((q) => (s > 0 ? q : mirrorU(q))), 0.008));
      // the joints of the nose's corner mouldings
      m.scope("joint", () => surfaceDecal(m, "greenShade", at, [e, 0.2, -e * s * 0.5], [rect(s * 0.9 - 0.004, 1.855, s * 0.9 + 0.004, 1.95), rect(s * 0.9 - 0.004, 1.95, s * 0.9 + 0.004, 2.12), rect(s * 0.9 - 0.004, 2.12, s * 0.9 + 0.004, 2.25)], 0.005));
    });
  m.scope("grille joint", () => nosePanel(m, "greenShade", e, rect(-1.09, 1.85, 1.09, 1.857), -0.002, 0.003));
  m.scope("shoulder lamp", () => {
    const tube = (mat: string, r: number, a: number, b: number) => {
      const q = ngon(10, r, 0, 0, 2.385);
      m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b));
    };
    tube("green", 0.1, 8.86, 9.035);
    tube("rubber", 0.1, 9.035, 9.055);
    tube("chrome", 0.082, 9.05, 9.062);
    tube("lampHead", 0.066, 9.06, 9.07);
  });
  m.scope("number", () => {
    const h = 0.155, w = wordWidth(number, h, NUMBER);
    m.facets("white", letters(number, 0.035 - w / 2, 1.88, h, false, NUMBER).map(([u, y]) => at(u, y, 0.008)), n);
  });
  m.scope("emblem", () => emblem(m, at, n, 0.645, 1.885, 0.345, 0.25, false));
}

export const NUMBER = { weight: 0.17, width: 0.62, gap: 0.13 };

/**
 * The SNCF emblem of 2005, `w` by `h` from its lower left corner (u, y): a flag with an arched
 * top and a slanting fly, violet running into red. `flip` for a surface whose u runs to the reader's left.
 */
export function emblem(m: MeshBuilder, at: Place, n: Vec3, u: number, y: number, w: number, h: number, flip: boolean): void {
  const d = flip ? -1 : 1;
  const top = (t: number): number => lerpTable([[0, 0.98], [0.25, 1], [0.5, 0.95], [0.75, 0.84], [1, 0.68]], t);
  const fields = ["emblemViolet", "emblemPurple", "emblemCrimson", "emblemRed"];
  fields.forEach((mat, i) => {
    const a = i / 4, b = (i + 1) / 4, foot = i === 3 ? 0.94 : b;
    const q: Ring = [[u + d * a * w, y], [u + d * foot * w, y], [u + d * b * w, y + top(b) * h], [u + d * a * w, y + top(a) * h]];
    surfaceDecal(m, mat, at, n, [q], 0.008);
  });
  const style = { weight: 0.17, width: 0.66, gap: 0.05, slant: 0.14 };
  const th = h * 0.42, tw = wordWidth("SNCF", th, style), k = (w * 0.84) / tw;
  m.facets("white", letters("SNCF", 0, 0, th, false, style).map(([a, b]) => at(u + d * (w * 0.06 + a * k), y + h * 0.2 + b, 0.013)), n);
}

// --- under the nose -----------------------------------------------------------------

const BUFFER_Y = 1.035;

/** The corner boxes, the buffer beam with its tread platforms and steps, the buffers, the coupling, the hoses, the rail guard. */
function underNose(m: MeshBuilder, e: number): void {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const plan = (q: Ring): Ring => (e > 0 ? q : q.map(([px, z]): [number, number] => [-px, z]).reverse());
  m.scope("buffer beam", () => {
    block(m, "beam", ...x(8.6, 9.04), 0.74, 1.3, -1.02, 1.02);
    // the drawgear's frame standing off the beam
    block(m, "beamLight", ...x(9.035, 9.1), 0.82, 1.24, -0.34, 0.34);
    for (const y of [0.9, 1.02, 1.14]) block(m, "beam", ...x(9.095, 9.115), y, y + 0.05, -0.28, 0.28);
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right" : "left", () => {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      m.scope("corner box", () => {
        const q: Ring = [[8.63, 1.415], [8.63, 1.0], [9.07, 1.0], [9.07, 1.12], [9.045, 1.21], [8.97, 1.32], [8.86, 1.395], [8.8, 1.415]];
        const r = plan(s > 0 ? q : q.map(([px, w]): [number, number] => [px, -w]).reverse());
        const ring = [...r].reverse();
        m.prism("cornerBox", ring, 0.84, 1.285);
        m.cap("cornerBox", ring, 0.84, false);
        block(m, "skirt", ...x(8.6, 8.66), 0.74, 1.3, ...z(1.36, 1.432));
      });
      m.scope("platform", () => {
        block(m, "tread", ...x(9.15, 9.5), 1.395, 1.425, ...z(0.09, 1.42));
        block(m, "tread", ...x(9.47, 9.5), 1.36, 1.396, ...z(0.09, 1.42));
        for (const w of [0.24, 0.62, 1.0]) {
          const t: Ring = e > 0 ? [[9.03, 1.12], [9.45, 1.396], [9.03, 1.396]] : [[-9.03, 1.12], [-9.03, 1.396], [-9.45, 1.396]];
          m.sweep("beam", "z", t, s * w - 0.015, t, s * w + 0.015);
        }
        block(m, "beam", ...x(9.4, 9.46), 1.424, 1.5, ...z(0.94, 1.02));
      });
      m.scope("steps", () => {
        block(m, "stepGrey", ...x(9.44, 9.495), 0.46, 1.39, ...z(1.0, 1.07));
        block(m, "stepGrey", ...x(9.14, 9.2), 0.62, 1.39, ...z(1.35, 1.42));
        m.rod("stepGrey", [e * 9.17, 0.98, s * 1.385], [e * 9.47, 0.62, s * 1.05], 0.028, 4);
        block(m, "tread", ...x(9.15, 9.49), 0.975, 1.005, ...z(1.01, 1.41));
        block(m, "tread", ...x(9.07, 9.51), 0.5, 0.53, ...z(0.98, 1.425));
        block(m, "stepGrey", ...x(9.08, 9.12), 0.53, 0.76, ...z(0.98, 1.42));
        block(m, "stepGrey", ...x(9.44, 9.47), 0.53, 0.64, ...z(1.07, 1.42));
      });
      m.scope("buffer", () => {
        const round = (mat: string, r: number, a: number, b: number) => {
          const q = ngon(10, r, 0, s * 0.9, BUFFER_Y);
          m.sweep(mat, "x", q, x(a, b)[0], q, x(a, b)[1]);
        };
        round("casing", 0.145, 9.03, 9.48);
        round("steel", 0.11, 9.47, 9.72);
        // the head stands outward of its plunger: 0.62 - 1.30 m (427020)
        const head = roundRect(s > 0 ? 0.62 : -1.3, s > 0 ? 1.3 : -0.62, 0.86, 1.21, 0.13);
        m.scope("head", () => m.sweep("bufferHead", "x", head, x(9.71, 9.76)[0], head, x(9.71, 9.76)[1]));
      });
      m.scope("hoses", () => {
        for (const [w, r] of [[0.36, 9.42], [0.47, 9.5]] as const) {
          const p: Vec3[] = [[9.08, 1.08, w], [r - 0.12, 1.12, w], [r + 0.02, 0.9, w + 0.02], [r - 0.06, 0.6, w], [r - 0.24, 0.56, w - 0.05], [9.05, 0.72, w - 0.08]];
          for (let i = 1; i < p.length; i++) m.rod(i === 1 ? "steel" : "hose", [e * p[i - 1]![0], p[i - 1]![1], s * p[i - 1]![2]], [e * p[i]![0], p[i]![1], s * p[i]![2]], 0.027, 5, false);
          block(m, "cock", ...x(9.14, 9.2), 1.14, 1.22, ...z(w - 0.015, w + 0.015));
        }
      });
    });
  m.scope("coupling", () => {
    block(m, "drawgear", ...x(9.1, 9.42), 0.97, 1.09, -0.07, 0.07);
    block(m, "drawgear", ...x(9.4, 9.52), 0.93, 1.02, -0.05, 0.05);
    block(m, "drawgear", ...x(9.5, 9.56), 0.95, 1.15, -0.05, 0.05);
    for (const w of [-0.1, 0.1]) m.rod("drawgear", [e * 9.4, 1.03, w], [e * 9.44, 0.62, w * 0.9], 0.024, 6);
    m.rod("drawgear", [e * 9.44, 0.64, -0.15], [e * 9.44, 0.64, 0.15], 0.034, 6);
    m.rod("drawgear", [e * 9.44, 0.64, 0], [e * 9.42, 0.36, 0], 0.03, 6);
    block(m, "drawgear", ...x(9.38, 9.46), 0.32, 0.4, -0.07, 0.07);
  });
  m.scope("rail guard", () => {
    // a low sheet curving back at its ends, its foot rising there
    const P: ReadonlyArray<readonly [number, number, number]> = [[9.2, 0, 0.2], [9.18, 0.45, 0.2], [9.08, 0.95, 0.21], [8.96, 1.15, 0.33], [8.78, 1.3, 0.5]];
    for (const s of [1, -1]) {
      const face = (d: number): Vec3[] => {
        const out: Vec3[] = [];
        for (let i = 1; i < P.length; i++) {
          const [x0, u0, y0] = P[i - 1]!, [x1, u1, y1] = P[i]!;
          const a: Vec3 = [e * (x0 - d), y0, s * u0], b: Vec3 = [e * (x1 - d), y1, s * u1], c: Vec3 = [e * (x1 - d - 0.05), 0.58, s * u1], f: Vec3 = [e * (x0 - d - 0.05), 0.58, s * u0];
          out.push(a, b, c, a, c, f);
        }
        return out;
      };
      m.facets("guard", face(0), [e, 0, s * 0.6]);
      const edge = (y: (i: number) => number, back: number): Vec3[] => {
        const out: Vec3[] = [];
        for (let i = 1; i < P.length; i++) {
          const at = (j: number, d: number): Vec3 => [e * (P[j]![0] - back - d), y(j), s * P[j]![1]];
          out.push(at(i - 1, 0), at(i, 0), at(i, 0.03), at(i - 1, 0), at(i, 0.03), at(i - 1, 0.03));
        }
        return out;
      };
      m.facets("guard", edge((i) => P[i]![2], 0), [0, -1, 0]);
      m.facets("guard", edge(() => 0.58, 0.05), [0, 1, 0]);
      m.facets("underframe", face(0.03), [-e, 0, -s * 0.6]);
      for (const w of [0.5, 0.85]) block(m, "beam", ...x(8.9, 9.02), 0.4, 0.75, s * w - 0.05, s * w + 0.05);
    }
    block(m, "beam", ...x(9.19, 9.22), 0.24, 0.56, -0.1, 0.1);
  });
}

/** Everything that stands on the two ends. */
export function ends(m: MeshBuilder, number: string): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      windscreen(m, e);
      noseFittings(m, e, number);
      m.scope("buffer gear", () => underNose(m, e));
    });
}
