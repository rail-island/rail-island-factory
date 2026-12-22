// The two ends of the DB double-deck coach (dbDoubleDeck.ts), each one painted
// surface (cabNose.ts through seriesCab.ts `drawCabFace`):
//
// - `drawDostoCab`: the raked, rounded cab of the classes 761 and 762, measured on
//   photo-dabpbzfa-762-luetzschena.jpg, photo-dbbzf-761-front-freiburg-2014.jpg and
//   photo-driving-trailer-side-hoellentalbahn.jpg: a crease 1.69 m up, the front
//   leaning back 0.56 m a metre above it, a two-pane windscreen with the full-width
//   destination display over it reaching the roof, a grey apron with a spot lamp,
//   square lamp units, boxed buffers, a deep plough.
// - `drawDostoEnd`: a coach's plain end with round corners and rim, rubber rollers
//   before a light grey door, big tail lamps, square buffer heads.
//
// `lat` is metres from the centre line (the viewer's right positive, seen from
// ahead of the end), `d` metres back from the tip. See docs/models/german-coaches.md.

import { ngon, type Ring, type Vec3 } from "./meshCore.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { CabNose, NoseLayer, Pt } from "./cabNose.ts";
import { drawCabFace, type FacePaint, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { Coach, type Volume } from "./csdCoachParts.ts";

/** Heights of the paint: the white foot band over the bogies, the light line under the upper deck, the eave. */
export const PAINT = { foot: 0.96, white: 1.2, line0: 3.04, line1: 3.2, eave: 4.13, top: 4.61 };
/** The cab's join to the body, back from its tip. */
export const CAB_JOIN = 2.3;
/** A coach end's join to the body, back from the end wall. */
export const END_JOIN = 0.36;

const BANDS: Array<[number, number, string]> = [[PAINT.foot, PAINT.white, "white"], [PAINT.white, PAINT.line0, "red"], [PAINT.line0, PAINT.line1, "white"], [PAINT.line1, PAINT.eave, "red"]];
const CAB_BANDS: Array<[number, number, string]> = [[PAINT.foot, PAINT.white, "white"], [PAINT.white, PAINT.eave, "red"]];

const paint = (bands: Array<[number, number, string]>): FacePaint => ({ sides: bands, face: bands, roof: "roof", skirt: "underframe", S: PAINT.eave, A: PAINT.foot, number: "" });

/** The body's half width by height above its foot, crown last. */
const halfOf = (v: Volume): Pt[] => {
  const right = v.section.filter((p) => p[0] >= -1e-9 && p[1] > PAINT.foot).map(([z, y]): Pt => [y, Math.max(0, z)]).sort((a, b) => a[0] - b[0]);
  return [[PAINT.foot, right[0]![1]], ...right];
};

/** Mirrors the right half of an outline (from the foot's centre up to the head's). */
const both = (right: Pt[]): Pt[] => [...right, ...[...right].reverse().filter((p) => p[0] > 1e-9).map(([l, y]): Pt => [-l, y])];

/** The centre line leans back 0.56 m a metre above the crease; the dome closes 2.1 m behind the tip. */
const PROFILE: Pt[] = [[0.96, 0.05], [1.2, 0.04], [1.69, 0], [1.78, 0.03], [2.36, 0.36], [3.43, 0.98], [3.92, 1.27], [4.13, 1.42], [4.3, 1.6], [4.43, 1.78], [4.53, 1.97], [4.59, 2.13], [4.61, CAB_JOIN]];

const SCREEN = both([[0, 2.33], [0.94, 2.35], [1.05, 2.4], [1.1, 2.5], [1.13, 3.4], [1.055, 3.9], [0, 3.93]]);
const PANE: Pt[] = [[0.035, 2.4], [0.92, 2.42], [1.0, 2.46], [1.04, 2.55], [1.075, 3.38], [0.035, 3.4]];
const flip = (p: Pt[]): Pt[] => p.map(([l, y]): Pt => [-l, y]);
const LAMP_BOX: Pt[] = [[0.63, 1.4], [1.02, 1.4], [1.13, 1.43], [1.19, 1.52], [1.2, 1.66], [0.63, 1.66]];
const LAMP_FACE: Pt[] = [[0.67, 1.435], [1.01, 1.435], [1.1, 1.46], [1.15, 1.53], [1.16, 1.63], [0.67, 1.63]];

/** The cab's side window in (d, y): its front edge leans with the front. */
const sideWindow = (g: number): NoseLayer["inside"] => (q) => {
  if (!(Math.abs(q.u) > 1) || q.y < 2.33 + g || q.y > 3.18 - g || q.d > 1.68 - g) return false;
  return q.d > 0.6 + (q.y - 2.33) * 0.5 + g * 1.1;
};

/** Lower-case letters of the display (strokeFont.ts has capitals only), on its 0..1 grid. */
const SMALL: Record<string, Pt[][]> = {
  c: [[[0.8, 0.6], [0.3, 0.65], [0.15, 0.5], [0.15, 0.15], [0.3, 0], [0.8, 0.05]]],
  h: [[[0.15, 0], [0.15, 1]], [[0.15, 0.5], [0.4, 0.65], [0.7, 0.62], [0.8, 0.45], [0.8, 0]]],
  k: [[[0.15, 0], [0.15, 1]], [[0.75, 0.65], [0.15, 0.3]], [[0.35, 0.4], [0.8, 0]]],
  e: [[[0.15, 0.33], [0.85, 0.33], [0.8, 0.55], [0.6, 0.65], [0.35, 0.65], [0.15, 0.5], [0.15, 0.12], [0.35, 0], [0.8, 0.03]]],
  u: [[[0.15, 0.65], [0.15, 0.15], [0.35, 0], [0.6, 0], [0.82, 0.15]], [[0.82, 0.65], [0.82, 0]]],
  d: [[[0.82, 0], [0.82, 1]], [[0.82, 0.5], [0.6, 0.65], [0.3, 0.65], [0.15, 0.5], [0.15, 0.12], [0.3, 0], [0.6, 0], [0.82, 0.14]]],
  i: [[[0.5, 0], [0.5, 0.65]], [[0.5, 0.82], [0.5, 0.95]]],
  t: [[[0.4, 0.95], [0.4, 0.12], [0.55, 0], [0.75, 0.02]], [[0.15, 0.65], [0.75, 0.65]]],
  z: [[[0.15, 0.65], [0.82, 0.65], [0.15, 0], [0.85, 0]]],
};

/** The destination as flat triangles (lat, y) centred on lat 0. */
function destination(text: string, y: number, h: number): Pt[] {
  const w = h * 0.55, gap = h * 0.12, width = strokeWidth(text, w, gap), t = h * 0.1;
  const out: Pt[] = [];
  [...text].forEach((ch, i) => {
    const u0 = -width / 2 + i * (w + gap);
    const small = SMALL[ch];
    if (!small) return void out.push(...strokeText(ch, u0, y, h, w, gap, false, t));
    for (const line of small)
      for (let j = 1; j < line.length; j++) {
        const [a, b] = [line[j - 1]!, line[j]!].map(([p, q]): Pt => [u0 + p * w, y + q * h]) as [Pt, Pt];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: Pt = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
        const q: Pt[] = [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]];
        out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
  });
  return out;
}

const tri = (p: Pt[]): Pt[] => p.slice(1, -1).flatMap((_, i): Pt[] => [p[0]!, p[i + 1]!, p[i + 2]!]);
const rectPts = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];
const local = (w: number, h: number, r = 0.02): Pt[] => [[w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r], [-w / 2 + r, -h / 2]];

function cabFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("destination", () => n.decal("ink", destination("S3 Schkeuditz", 3.57, 0.215), 0.006));
  m.scope("lamps", () => {
    for (const [k, sg] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        // the outer lamp shows white ahead and red behind, the inner one is the clear main beam
        m.scope("head", () => n.lamp(sg * 1.0, 1.533, 0.092, "lampHead", "lampRim", 12));
        m.scope("beam", () => n.lamp(sg * 0.795, 1.533, 0.09, "lampClear", "lampRim", 12));
      });
  });
  m.scope("spot lamp", () => {
    m.scope("box", () => n.plate("rubber", 0, 2.145, [[0.095, -0.135], [0.145, 0.15], [-0.145, 0.15], [-0.095, -0.135]], 0.03, 0.06));
    n.lamp(0, 2.16, 0.088, "lampHead", "lampRim", 14, 0.032);
  });
  m.scope("db logo", () => {
    n.decal("white", tri(rectPts(-0.17, 0.17, 1.755, 1.965)), 0.005);
    n.decal("red", tri(rectPts(-0.15, 0.15, 1.775, 1.945)), 0.008);
    n.decal("white", tri(rectPts(-0.128, 0.128, 1.797, 1.923)), 0.011);
    const w = 0.075, gap = 0.02;
    n.decal("red", strokeText("DB", -strokeWidth("DB", w, gap) / 2, 1.812, 0.096, w, gap, false, 0.018), 0.014);
  });
  m.scope("wipers", () => {
    for (const sg of [-1, 1]) {
      const strip = (a: Pt, b: Pt, t: number, proud: number) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const q: Pt = [(-(b[1] - a[1]) / l) * t, ((b[0] - a[0]) / l) * t];
        n.decal("rubber", tri([[a[0] + q[0], a[1] + q[1]], [b[0] + q[0], b[1] + q[1]], [b[0] - q[0], b[1] - q[1]], [a[0] - q[0], a[1] - q[1]]]), proud);
      };
      // the arms from the foot's outer pivots up to the blades parked at the middle
      strip([sg * 0.55, 2.26], [sg * 0.05, 2.83], 0.014, 0.045);
      strip([sg * 0.5, 2.26], [sg * 0.05, 2.76], 0.007, 0.04);
      strip([sg * 0.055, 2.42], [sg * 0.045, 3.2], 0.014, 0.05);
      n.plate("rubber", sg * 0.56, 2.25, local(0.1, 0.05), 0.045, 0.06);
    }
  });
  m.scope("handles", () => {
    for (const sg of [-1, 1]) {
      n.plate("darkRed", sg * 0.88, 1.79, local(0.42, 0.02, 0.005), 0.05, 0.06);
      n.plate("rubber", sg * 0.62, 2.13, local(0.42, 0.02, 0.005), 0.04, 0.05);
    }
  });
}

const CAB_FACE: SeriesCabFace = {
  dJoin: CAB_JOIN, dSide: 0.62, profile: PROFILE,
  corner: [[0.96, 0.3], [2.4, 0.28], [4.0, 0.28], [4.61, 0.4]],
  cornerDepth: [[0.96, 0.34], [2.4, 0.3], [4.0, 0.34], [4.61, 0.3]],
  bulge: 0.04, cols: [3, 4, 1, 2], tolerance: 0.03,
  rows: [0.96, 1.2, 1.69, 1.78, 2.36, 3.05, 3.6, 3.86, 4.13, 4.3, 4.43, 4.53, 4.61],
  roofFrom: PAINT.eave, panes: [],
  fields: [
    { mat: "underframe", pts: rectPts(-1.2, 1.2, 0.9, PAINT.white) },
    // the grey brow over the screen, red pillars left standing beside it
    { mat: "roof", pts: both([[0, 3.9], [1.075, 3.9], [1.085, 4.0], [1.105, 4.06], [1.15, 4.14], [0, 4.14]]) },
    { mat: "apron", pts: both([[0, 1.99], [0.72, 2.0], [0.93, 2.04], [1.05, 2.13], [1.12, 2.28], [1.13, 2.52], [0, 2.52]]) },
    { mat: "rubber", pts: SCREEN },
    { mat: "cabGlass", pts: PANE },
    { mat: "cabGlass", pts: flip(PANE) },
    { mat: "display", pts: both([[0, 3.49], [1.05, 3.48], [1.02, 3.84], [0, 3.86]]) },
    { mat: "rubber", pts: LAMP_BOX }, { mat: "rubber", pts: flip(LAMP_BOX) },
    { mat: "lampFace", pts: LAMP_FACE }, { mat: "lampFace", pts: flip(LAMP_FACE) },
  ],
  layers: [
    // the light line starts behind the cab's side window
    { mat: "white", name: "light line", where: { side: true, y: [PAINT.line0, PAINT.line1] }, inside: (q) => q.d > 1.84 && q.y >= PAINT.line0 && q.y < PAINT.line1 },
    { mat: "rubber", name: "side window frame", where: { y: [2.33, 3.18] }, inside: sideWindow(0) },
    { mat: "cabGlass", name: "side window", where: { y: [2.33, 3.18] }, inside: sideWindow(0.06) },
  ],
  fittings: cabFittings,
};

/** A sweep along x between two rings of (z, y), at distances d behind the tip. */
const along = (m: MeshBuilder, mat: string, tip: number, d0: number, r0: Ring, d1: number, r1: Ring) => m.sweep(mat, "x", r0, tip - d0, r1, tip - d1);

/** The cab of the classes 761 and 762 at the +X end, its tip at source x `xTip`; `head`: the buffer heads' plane. */
export function drawDostoCab(c: Coach, v: Volume, xTip: number, head: number): void {
  const m = c.m;
  const tip = c.X(xTip);
  m.scope("cab", () => drawCabFace(m, CAB_FACE, 1, tip, halfOf(v), paint(CAB_BANDS)));
  m.scope("antenna", () => {
    m.rod("steel", [tip - 1.95, 4.5, 0], [tip - 1.99, 4.68, 0], 0.022, 6);
    block(m, "roof", tip - 2.05, tip - 1.9, 4.5, 4.56, -0.05, 0.05);
  });
  m.scope("apron", () => {
    // the grey cheeks under the white band, running back toward the bogie
    for (const s of [-1, 1]) {
      const poly: Pt[] = [[tip - 0.34, 0.955], [tip - 1.62, 0.955], [tip - 1.05, 0.6], [tip - 0.34, 0.6]];
      m.sweep("cheek", "z", poly, s * 1.05, poly, s * 1.385);
      const at = (d: number, z: number, y: number): Vec3 => [tip - d, y, s * z];
      m.slab("cheek", [at(0.34, 1.385, 0.6), at(0.34, 1.385, 0.955), at(0.1, 1.17, 0.955), at(0.1, 1.17, 0.6)], [-0.25, 0, -s * 0.1]);
    }
    block(m, "underframe", tip - 0.9, tip - 0.3, 0.59, 0.95, -1.06, 1.06);
    const ring = (top: number, low: number, y0: number): Ring => [[-low, y0], [low, y0], [top, 0.61], [-top, 0.61]];
    along(m, "plough", tip, 0.08, ring(1.14, 1.0, 0.24), 0.36, ring(1.37, 1.2, 0.24));
    along(m, "plough", tip, 0.36, ring(1.37, 1.2, 0.24), 1.05, ring(1.37, 1.2, 0.32));
  });
  m.scope("beam", () => {
    block(m, "bogie", tip - 0.3, tip - 0.06, 0.98, 1.16, -0.5, 0.5);
    for (const z of [-0.32, 0.32]) block(m, "underframe", tip - 0.08, tip - 0.02, 1.0, 1.13, z - 0.12, z + 0.12);
  });
  m.scope("buffers", () => {
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const s = Math.sign(z);
        const at = (w: number, h: number, dy = 0): Ring => {
          const [o, n] = [z + (s * w) / 2, z - (s * w) / 2];
          const y = 1.0 + dy;
          const r: Pt[] = [[n + s * 0.12, y + h / 2], [o - s * 0.04, y + h / 2], [o, y + h / 2 - 0.04], [o, y - h / 2 + 0.06], [o - s * 0.06, y - h / 2], [n + s * 0.03, y - h / 2], [n, y - h / 2 + 0.05], [n + s * 0.07, y + h / 2 - 0.05]];
          return r;
        };
        const xh = c.X(head);
        m.sweep("buffer", "x", at(0.64, 0.4), xh, at(0.64, 0.4), xh - 0.07);
        m.sweep("cheek", "x", at(0.52, 0.36, 0.01), xh - 0.07, at(0.62, 0.46, 0.0), tip - 0.16);
        m.sweep("cheek", "x", at(0.62, 0.46), tip - 0.16, at(0.6, 0.44), tip - 0.4);
      });
  });
  m.scope("coupling", () => {
    couplingGear(m, tip - 0.06, 1, c.X(head) - 0.06);
  });
}

/** The hook, the screw link hanging on it, and two pairs of air hoses with their cocks. */
function couplingGear(m: MeshBuilder, wall: number, e: number, reach: number): void {
  const [a, b] = [wall, reach].sort((p, q) => p - q) as [number, number];
  block(m, "underframe", a, b, 0.97, 1.09, -0.05, 0.05);
  const x = reach - e * 0.03;
  for (const z of [-0.07, 0.07]) m.rod("steel", [x, 1.05, z], [x - e * 0.05, 0.72, z * 0.8], 0.018, 5);
  m.rod("steel", [x - e * 0.05, 0.72, -0.08], [x - e * 0.05, 0.72, 0.08], 0.022, 5);
  for (const s of [-1, 1])
    for (const [z, foot] of [[0.3, 0.5], [0.42, 0.56]] as const) {
      const pts: Vec3[] = [[wall - e * 0.02, 0.98, s * z], [wall + e * 0.1, 0.86, s * z], [wall + e * 0.11, foot + 0.1, s * (z - 0.02)], [wall + e * 0.02, foot, s * (z - 0.09)]];
      for (let i = 0; i < 3; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.028, 5);
      block(m, "lampRim", wall + e * 0.03 - 0.03, wall + e * 0.03 + 0.03, 0.97, 1.03, s * z - 0.022, s * z + 0.022);
    }
}

const END_FACE: SeriesCabFace = {
  dJoin: END_JOIN, dSide: 0.33,
  profile: [[0.96, 0], [4.2, 0], [4.4, 0.03], [4.52, 0.09], [4.59, 0.2], [4.61, END_JOIN]],
  corner: [[0.96, 0.32], [4.13, 0.3], [4.61, 0.2]],
  cols: [2, 4, 1, 1], tolerance: 0.02,
  rows: [0.96, 1.2, 3.04, 3.2, 3.6, 3.86, 4.0, 4.13, 4.3, 4.43, 4.53, 4.59, 4.61],
  roofFrom: PAINT.eave, panes: [],
};

/** A coach's end e, its wall at source x `wall`, the buffer heads at `head`. */
export function drawDostoEnd(c: Coach, v: Volume, e: number, wall: number, head: number): void {
  const m = c.m;
  const w = c.X(wall), xh = c.X(head);
  m.scope("end wall", () => drawCabFace(m, END_FACE, e, e * w, halfOf(v), paint(BANDS)));
  /** A box from `p` to `q` metres ahead of the wall. */
  const box = (mat: string, p: number, q: number, y0: number, y1: number, z0: number, z1: number) => {
    const [a, b] = [w + e * p, w + e * q].sort((g, h) => g - h) as [number, number];
    block(m, mat, a, b, y0, y1, z0, z1);
  };
  m.scope("gangway", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = s > 0 ? [0.66, 0.92] : [-0.92, -0.66];
      box("rubber", -0.02, 0.05, 1.06, 3.3, z0, z1);
      m.prism("rubber", ngon(12, 0.115, 0, w + e * 0.08, s * 0.81), 1.0, 3.2);
      m.cap("rubber", ngon(12, 0.115, 0, w + e * 0.08, s * 0.81), 1.0, false);
    }
    const roll = ngon(12, 0.115, 0, w + e * 0.08, 3.3);
    m.sweep("rubber", "z", roll, -0.96, roll, 0.96);
    box("rubber", -0.02, 0.05, 3.2, 3.38, -0.659, 0.659);
  });
  m.scope("end door", () => {
    box("door", -0.02, 0.015, 1.08, 3.2, -0.659, 0.659);
    for (const z of [-0.36, 0.36]) box("seam", -0.01, 0.019, 1.4, 3.19, z - 0.012, z + 0.012);
    const light = (hz: number, y0: number, y1: number): Pt[] => Array.from({ length: 12 }, (_, k): Pt => {
      const a = ((k + 0.5) * Math.PI) / 6;
      return [hz * Math.cos(a), (a < Math.PI ? y1 - hz : y0 + hz) + hz * Math.sin(a)];
    });
    for (const [mat, hz, g, p] of [["rubber", 0.17, 0, 0.024], ["glass", 0.13, 0.04, 0.029]] as const) {
      const q = light(hz, 1.72 + g, 2.95 - g).map(([z, y]): Vec3 => [w + e * p, y, z]);
      m.scope(mat, () => m.slab(mat, q, [-e * 0.004, 0, 0]));
    }
    m.scope("bridge plate", () => box("underframe", 0.0, 0.08, 1.03, 1.5, -0.56, 0.56));
  });
  m.scope("tail lamps", () => {
    for (const [k, z] of [-1, 1].entries())
      m.scope(`lamp ${k + 1}`, () => {
        const rim = ngon(14, 0.125, 0, z * 1.06, 1.87), lens = ngon(14, 0.085, 0, z * 1.06, 1.87);
        m.sweep("rim", "x", rim, w - e * 0.03, rim, w + e * 0.03);
        m.sweep("lampRed", "x", lens, w + e * 0.03, lens, w + e * 0.045);
      });
  });
  m.scope("headstock", () => box("underframe", -0.5, 0.01, 0.66, 0.94, -1.12, 1.12));
  m.scope("buffers", () => {
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const [a, h] = [0.29, 0.18];
        const plate: Ring = [[z - a + 0.05, 0.97 - h], [z + a - 0.05, 0.97 - h], [z + a, 0.97 - h + 0.05], [z + a, 0.97 + h], [z - a, 0.97 + h], [z - a, 0.97 - h + 0.05]];
        m.sweep("buffer", "x", plate, xh, plate, xh - e * 0.05);
        const stock = ngon(10, 0.13, 0, z, 0.9);
        m.sweep("underframe", "x", stock, xh - e * 0.05, stock, w);
      });
  });
  m.scope("coupling", () => couplingGear(m, w + e * 0.01, e, xh - e * 0.02));
}
