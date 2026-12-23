// The cab end of the OBB class 5047 (atObb5047.ts), the same at both ends: two flat panels meeting in a
// sharp knee at 1.82 m - the lower one leaning in to the buffer beam, the upper one raked back 0.4 m to
// the roof's sharp edge - and a bevel to the side at each corner that closes to a point at the knee. The
// windscreens lie in the upper panel, the lamps stand out of the lower one, the big top headlight out of
// the brow between two flat red lamps. Under it the beam, the buffers and the plough.
//
// d is behind the buffer headstock's plane, u to the viewer's right of the centre line, heights over the
// rail: measured with the body (atObb5047Body.ts); the beam's fittings read off the Vienna and Kienberg
// photographs at 149 and 91 px/m.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { BUFFER_GAP, clip, drawPatches, EAVES, folded, KINK, painted, quad, ROOF, rounded, W, X, type Patch } from "./atObb5047Body.ts";

export const FOOT_Y = 0.84;
const BEAM_Y = 1.2, KNEE = 1.82;
/** The face's half width by height, its inner bevel edge: foot, knee, roof edge. */
const HALF: Pt[] = [[FOOT_Y, 1.275], [KNEE, 1.37], [KINK[1], KINK[0]]];

const lerp = (a: Pt, b: Pt, y: number): number => a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
const halfAt = (y: number): number => (y < KNEE ? lerp(HALF[0]!, HALF[1]!, y) : lerp(HALF[1]!, HALF[2]!, y));
/** d of the bevel's outer edge, on the side. */
const outerD = (y: number): number => (y < KNEE ? lerp([FOOT_Y, 0.22], [KNEE, -0.08], y) : y < EAVES ? lerp([KNEE, -0.08], [EAVES, 0.4], y) : lerp([EAVES, 0.4], [KINK[1], 0.28], y));

/** d of the face at u and height y: the two panels, each half turned back a hand's breadth toward its corner. */
export function faceD(u: number, y: number): number {
  const a = Math.abs(u), plan = a <= 0.1 ? -0.06 : a >= 1.1 ? 0 : -0.06 * (1.1 - a);
  return plan + (y < KNEE ? -0.12 + (KNEE - y) * 0.258 : -0.12 + (y - KNEE) * 0.2326);
}

/** The windscreens' outlines (the rubber's): two panes either side of the centre pillar. */
export const PANE = { u: [0.095, 1.12], y: [2.2, 3.07] } as const;
export const LAMPS = { head: { u: 1.02, y: 1.59, r: 0.14 }, tail: { u: 0.75, y: 1.59, r: 0.085 }, top: { u: 0, y: 3.6, r: 0.15 }, brow: { u: 0.3, y: 3.6, r: 0.095 } } as const;

/** What a livery paints on the face: fields [u, y] on it, bands on the bevels, the fittings' paints. */
export interface NosePaint {
  body: string;
  fields: readonly Patch[];
  /** The bevels' bands, foot first: up to a height, paint. */
  bevel: ReadonlyArray<readonly [number, string]>;
  /** Number, wordmark or emblem, laid on the face. */
  marks: readonly Patch[];
  beam: string;
  buffer: string;
  plough: string;
  /** The brow lamps' rims and lenses, the grille's slats. */
  browRim: string;
  brow: string;
  grille: string;
  /** The top headlight's housing, the socket at the viewer's right, and whether the dark signal box stands on the roof behind the lamp. */
  topLamp: string;
  socket: string;
  signalBox: boolean;
}

export function drawNose(m: MeshBuilder, e: number, p: NosePaint): void {
  const map = (off: number) => ([u, y]: Pt): Vec3 => [X(e, faceD(u, y) - off), y, -e * u];
  const out: Vec3 = [e, 0, 0];
  const blk = (mat: string, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number): void =>
    block(m, mat, Math.min(X(e, d0), X(e, d1)), Math.max(X(e, d0), X(e, d1)), y0, y1, Math.min(-e * u0, -e * u1), Math.max(-e * u0, -e * u1));
  const at = (u: number, y: number, d: number): Vec3 => [X(e, d), y, -e * u];

  m.scope("face", () => {
    const roof = ROOF.map((q): Pt => q);
    const upper: Pt[] = [[-HALF[1]![1], KNEE], [HALF[1]![1], KNEE], ...roof, ...roof.map(([u, y]): Pt => [-u, y]).reverse()];
    const lower: Pt[] = [[-HALF[0]![1], FOOT_Y], [HALF[0]![1], FOOT_Y], [HALF[1]![1], KNEE], [-HALF[1]![1], KNEE]];
    const pieces = painted([{ mat: p.body, pts: lower }, { mat: p.body, pts: upper }], p.fields);
    drawPatches(m, folded(pieces, [[[0.1, 0], [0.1, 4]], [[-0.1, 0], [-0.1, 4]], [[1.1, 0], [1.1, 4]], [[-1.1, 0], [-1.1, 4]]]), map(0), out);
  });
  m.scope("foot", () => {
    // the face's lower edge closed back to the body's underside
    const us = [-HALF[0]![1], -1.1, -0.1, 0.1, 1.1, HALF[0]![1]], tris: Vec3[] = [];
    const q: Vec3[] = [at(-W, FOOT_Y, 0.22), ...us.map((u) => at(u, FOOT_Y, faceD(u, FOOT_Y))), at(W, FOOT_Y, 0.22)];
    for (let i = 1; i + 1 < q.length; i++) tris.push(q[0]!, q[i]!, q[i + 1]!);
    m.facets("under", tris, [0, -1, 0]);
  });
  m.scope("bevels", () => {
    for (const s of [1, -1]) {
      const ys = [FOOT_Y, KNEE, EAVES, KINK[1], ...p.bevel.map(([y]) => y)].filter((y, i, a) => y <= KINK[1] && a.indexOf(y) === i).sort((a, b) => a - b);
      const outer = (y: number): Vec3 => at(s * (y > EAVES ? W - ((y - EAVES) * (W - KINK[0])) / (KINK[1] - EAVES) : W), y, outerD(y));
      const inner = (y: number): Vec3 => at(s * halfAt(y), y, faceD(halfAt(y), y));
      for (let i = 0; i + 1 < ys.length; i++) {
        const a = ys[i]!, b = ys[i + 1]!, mat = p.bevel.find(([top]) => (a + b) / 2 < top)![1];
        const tris: Vec3[] = [inner(a), outer(a), outer(b)];
        if (b < KINK[1]) tris.push(inner(a), outer(b), inner(b));
        m.facets(mat, tris, [e, 0, -e * s]);
      }
    }
  });
  m.scope("windscreens", () => {
    for (const s of [1, -1]) {
      const u0 = s > 0 ? PANE.u[0] : -PANE.u[1], u1 = s > 0 ? PANE.u[1] : -PANE.u[0];
      // each pane lies flat: the plane of its half of the face
      const flat = (off: number) => ([u, y]: Pt): Vec3 => at(u, y, -0.06 * (1.1 - Math.abs(u)) - 0.12 + (y - KNEE) * 0.2326 - off);
      m.slab("rubber", rounded(u0, u1, PANE.y[0], PANE.y[1], 0.13).map(flat(0.014)), [-e * 0.05, 0, 0]);
      drawPatches(m, [{ mat: "cabGlass", pts: rounded(u0 + 0.03, u1 - 0.03, PANE.y[0] + 0.03, PANE.y[1] - 0.03, 0.11) }], flat(0.019), out);
      // the wiper stands up from the foot by the pillar, its arm and blade parted
      const w = (u: number, y: number, o: number): Vec3 => at(u, y, faceD(u, y) - o);
      const foot = s > 0 ? 0.62 : -0.5, tip = foot - 0.26;
      m.scope("wiper", () => {
        m.rod("rubber", w(foot, PANE.y[0] - 0.03, 0.02), w(foot, PANE.y[0] - 0.03, 0.07), 0.035, 6);
        m.rod("rubber", w(foot, PANE.y[0] - 0.03, 0.06), w(tip + 0.03, 2.62, 0.05), 0.014, 5);
        m.rod("rubber", w(tip + 0.04, 2.4, 0.035), w(tip - 0.02, 2.9, 0.035), 0.012, 5);
      });
    }
    blk("handlePlate", -0.03, 0.035, 2.13, 2.24, faceD(0, 2.18) - 0.055, faceD(0, 2.18) + 0.03);
  });
  m.scope("marks", () => drawPatches(m, folded(p.marks, [[[0.1, 0], [0.1, 4]], [[-0.1, 0], [-0.1, 4]]]), map(0.006), out));

  const round = (mat: string, u: number, y: number, r: number, d0: number, d1: number, n: number): void => {
    const q = ngon(n, r, Math.PI / n, -e * u, y);
    m.sweep(mat, "x", q, X(e, d0), q, X(e, d1));
  };
  const lamp = (u: number, y: number, r: number, reach: number, lens: string, n: number, housing = "lampHousing"): void => {
    // a dark housing out of the panel, a bright rim, the glass inside it
    const d = faceD(u, y);
    round(housing, u, y, r, d + 0.04, d - reach, n);
    round("alu", u, y, r - 0.012, d - reach, d - reach - 0.012, n);
    round(lens, u, y, r * 0.72, d - reach - 0.012, d - reach - 0.022, n);
  };
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      lamp(s * LAMPS.head.u, LAMPS.head.y, LAMPS.head.r, 0.1, "lampHead", 14);
      lamp(s * LAMPS.tail.u, LAMPS.tail.y, LAMPS.tail.r, 0.09, "lampRed", 10);
      // the flat brow lamps: a rim and a lens in the panel's plane
      const o = LAMPS.brow, c = (r: number): Pt[] => ngon(12, r, 0, s * o.u, o.y).map(([u, y]): Pt => [u, y]);
      const d = (off: number) => ([u, y]: Pt): Vec3 => at(u, y, -0.06 * (1.1 - o.u) - 0.12 + (y - KNEE) * 0.2326 - off - 0.004);
      m.slab(p.browRim, c(o.r).map(d(0.012)), [-e * 0.03, 0, 0]);
      drawPatches(m, [{ mat: p.brow, pts: c(o.r - 0.018) }], d(0.017), out);
    }
    lamp(LAMPS.top.u, LAMPS.top.y, LAMPS.top.r, 0.13, "lampHead", 14, p.topLamp);
    if (p.signalBox) blk("lampHousing", -0.31, 0.03, 3.74, 3.92, 0.36, 0.5);
  });
  m.scope("grilles", () => {
    for (const s of [1, -1]) {
      const a = 0.075, b = 0.39, y0 = 1.265, y1 = 1.425;
      const g: Patch[] = [];
      for (let i = 0; i < 4; i++) g.push(quad("grille", s * a, s * b, y0 + 0.012 + i * 0.038, y0 + 0.03 + i * 0.038));
      const c: Vec3[] = quad("", s * a - s * 0.02, s * b + s * 0.02, y0 - 0.005, y1).pts.map(map(0.01));
      m.slab(p.grille, c, [-e * 0.03, 0, 0]);
      drawPatches(m, folded(g, [[[s * 0.1, 0], [s * 0.1, 4]]]), map(0.013), out);
    }
    blk("handlePlate", -0.045, 0.045, 1.28, 1.41, faceD(0, 1.34) - 0.07, faceD(0, 1.34) + 0.03);
  });

  m.scope("buffer beam", () => {
    // the ledge over the beam, the headstock behind the buffers
    blk("seam", -1.24, 1.24, BEAM_Y - 0.012, BEAM_Y + 0.012, -0.02, 0.2);
    blk(p.beam, -1.2, 1.2, 0.86, 1.17, -0.005, 0.2);
    for (const s of [1, -1]) m.scope("buffer", () => {
      const u = s * 0.875, y = 1.04;
      round(p.beam, u, y, 0.17, 0.02, -0.06, 10);
      round(p.buffer, u, y, 0.125, -0.06, -0.36, 12);
      round("axleBox", u, y, 0.095, -0.36, -0.56, 10);
      // the wide head, its corners cut
      const a = 0.3, b = 0.18, q = rounded(-a, a, -b, b, 0.12);
      const ring = (k: number) => q.map(([h, v]): [number, number] => [-e * u + h * k, y + v * k]);
      m.sweep(p.buffer, "x", ring(1), X(e, -0.555), ring(1), X(e, -0.6));
      m.sweep("bufferFace", "x", ring(1), X(e, -0.6), ring(0.86), X(e, -BUFFER_GAP));
    });
    m.scope("coupling", () => {
      blk(p.beam, -0.16, 0.16, 0.92, 1.14, -0.14, 0);
      blk("axleBox", -0.04, 0.04, 0.96, 1.08, -0.42, -0.14);
      blk("axleBox", -0.035, 0.035, 1.06, 1.14, -0.42, -0.34);
      for (const s of [1, -1]) m.rod("axleBox", at(s * 0.06, 1.0, -0.3), at(s * 0.06, 0.62, -0.2), 0.018, 5);
      blk("axleBox", -0.09, 0.09, 0.58, 0.64, -0.24, -0.16);
    });
    m.scope("hoses", () => {
      // brake pipe and main pipe either side of the hook, each bowing outward to its free end
      const tube = (mat: string, r: number, q: readonly Vec3[]): void => { for (let i = 0; i + 1 < q.length; i++) m.rod(mat, q[i]!, q[i + 1]!, r, 5); };
      for (const u of [-0.55, -0.38, 0.38, 0.55]) {
        const s = u > 0 ? 1 : -1;
        tube("hose", 0.024, [at(u, 1.0, -0.01), at(u, 0.98, -0.12), at(u + s * 0.03, 0.86, -0.2), at(u + s * 0.05, 0.7, -0.22), at(u + s * 0.03, 0.55, -0.2), at(u - s * 0.03, 0.46, -0.15), at(u - s * 0.12, 0.42, -0.1)]);
      }
      // the multiple-unit cable from its socket at the viewer's left corner, in a loop under the buffer
      const loop = Array.from({ length: 7 }, (_, i): Vec3 => { const a = Math.PI + (i / 6) * Math.PI; return at(-1.04 + 0.16 * Math.cos(a), 0.62 - 0.2 * Math.sin(-a), -0.15); });
      tube("cable", 0.03, [at(-1.23, 1.72, -0.2), at(-1.23, 1.2, -0.17), ...loop, at(-0.88, 0.98, -0.02)]);
    });
    m.scope("socket", () => {
      blk("cable", -1.33, -1.13, 1.7, 1.8, -0.24, -0.07);
      blk(p.socket, 0.98, 1.16, 1.27, 1.41, -0.09, 0.03);
    });
    m.scope("handrail", () => {
      const q: Vec3[] = [at(1.2, 1.78, -0.1), at(1.25, 1.76, -0.17), at(1.25, 1.34, -0.06), at(1.21, 1.3, 0.02)];
      for (let i = 0; i + 1 < q.length; i++) m.rod(p.body, q[i]!, q[i + 1]!, 0.018, 5);
    });
    m.scope("shunter's step", () => {
      // at the viewer's right only
      m.rod(p.buffer, at(0.98, 0.86, 0.04), at(0.98, 0.52, 0.0), 0.028, 5);
      blk(p.buffer, 0.82, 1.14, 0.47, 0.52, -0.16, 0.06);
    });
  });
  m.scope("plough", () => {
    // a broad trough: its front falls back to its foot, its sides run in under the cab
    const ring = (y: number): Pt[] => (y > 0.5 ? [[1.2, 0.28], [1.33, 1.36], [-1.33, 1.36], [-1.2, 0.28]] : [[0.93, 0.42], [0.98, 0.84], [-0.98, 0.84], [-0.93, 0.42]]);
    const lo = ring(0.22).map(([u, d]) => at(u, 0.22, d)), hi = ring(0.78).map(([u, d]) => at(u, 0.78, d));
    const n: Vec3[] = [[e * 0.2, 0, -e], [-e, 0, 0], [e * 0.2, 0, e], [e, 0, 0]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.facets(p.plough, [lo[i]!, lo[j]!, hi[j]!, lo[i]!, hi[j]!, hi[i]!], n[i]!); }
    m.facets("under", [lo[0]!, lo[1]!, lo[2]!, lo[0]!, lo[2]!, lo[3]!], [0, -1, 0]);
    m.facets("under", [hi[0]!, hi[1]!, hi[2]!, hi[0]!, hi[2]!, hi[3]!], [0, 1, 0]);
  });
}

/** A field over the whole face between two heights. */
export const faceBand = (mat: string, y0: number, y1: number): Patch => ({ mat, pts: clip(clip([[-1.5, 0], [1.5, 0], [1.5, 5], [-1.5, 5]], [-2, y0], [2, y0], 1), [-2, y1], [2, y1], -1) });
