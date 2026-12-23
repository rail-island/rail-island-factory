// The Taurus's cab end (atObb1116.ts; docs/models/austria-locos.md): the rounded head under its red
// arch, the windscreen in its black field, the quarter-round cab window, the lamp units, and below them
// the full-width grey beam with its blocks, buffers, coupling, steps and plough.
//
// Measured through cameras fitted together over seven photographs (assets/obb-1116/SOURCES.md): 40 points
// of the body, residuals 1 - 3 px, tied to the wheels (9.9 m + 3.0 m) and the buffers. Every place is
// [d, y, z]: d metres behind the buffer faces, y over the rail, z across on the +Z half, which the other
// half mirrors. `e` is the end: +1 at +X, -1 at -X.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { edgeAt } from "./seriesCab.ts";
import { cells, disc, laid, painted, railjetWord, rect, ribbon, word, type Face, type Field, type Poly } from "./atRailjetSkin.ts";

/** Half the length over the buffers (19.28 m). */
export const HALF = 9.64;
/** The flat side's half width; the arch's edge stands a little outside it. */
export const W = 1.485;
/** The eaves (the arch's top), the grey sill's foot and head, the beam's foot and head under the cab. */
export const EAVES = 3.455;
export const SILL: readonly [number, number] = [1.1, 1.56];
export const BEAM: readonly [number, number] = [0.86, 1.59];
/** Where the cab's head ends and the machine room's roof begins, |x|; the beam's rear edge. */
export const HEAD_END = 6.25;
export const BEAM_END = 7.79;

/** A cab end's paint: material names. */
export interface EndPaint {
  /** The head from the arch and the corners to the roof. */
  head: string;
  /** The panel between the lamps. */
  face: string;
  /** The roof over the windscreen, between the lines that run on from its corners. */
  cap: string;
  plough: string;
  /** Marks on the panel and the cap: outlines [lat, y], lat to the reader's right. */
  marks: ReadonlyArray<{ mat: string; polys: readonly Poly[] }>;
}

/** Four lines run along the head: the centre, the windscreen's edge, the lamps' outer edge, the arch. */
interface Row { c: Pt; e: Vec3; o: Vec3; a: Pt }
/** Bottom to roof, places as |x|, y (and z). The face's rows lie level; over the windscreen they fan back into the roof. */
const ROWS: readonly Row[] = [
  { c: [9.215, 1.59], e: [9.055, 1.59, 0.93], o: [8.925, 1.59, 1.24], a: [8.83, 1.59] },
  { c: [9.18, 1.69], e: [9.03, 1.69, 0.94], o: [8.895, 1.69, 1.245], a: [8.795, 1.69] },
  { c: [9.01, 2.147], e: [8.9, 2.147, 0.955], o: [8.745, 2.147, 1.265], a: [8.605, 2.147] },
  { c: [8.945, 2.347], e: [8.825, 2.347, 0.957], o: [8.67, 2.347, 1.265], a: [8.525, 2.347] },
  { c: [8.875, 2.585], e: [8.745, 2.585, 0.96], o: [8.59, 2.585, 1.265], a: [8.435, 2.585] },
  { c: [8.805, 2.82], e: [8.635, 2.82, 0.967], o: [8.465, 2.82, 1.26], a: [8.295, 2.82] },
  { c: [8.745, 3.04], e: [8.525, 3.04, 0.975], o: [8.33, 3.04, 1.255], a: [8.13, 3.04] },
  { c: [8.675, 3.31], e: [8.395, 3.32, 0.983], o: [8.14, 3.32, 1.25], a: [7.84, 3.265] },
  { c: [8.59, 3.58], e: [8.24, 3.61, 0.99], o: [7.87, 3.66, 1.24], a: [7.36, 3.41] },
  { c: [8.46, 3.79], e: [8.03, 3.825, 0.985], o: [7.58, 3.83, 1.235], a: [7.01, 3.45] },
  { c: [8.25, 3.94], e: [7.72, 3.965, 0.97], o: [7.25, 3.89, 1.23], a: [6.74, EAVES] },
  { c: [7.95, 4.05], e: [7.36, 4.035, 0.955], o: [6.93, 3.89, 1.225], a: [6.52, EAVES] },
  { c: [7.5, 4.12], e: [6.97, 4.045, 0.945], o: [6.67, 3.865, 1.22], a: [6.39, EAVES] },
  { c: [6.9, 4.15], e: [6.6, 4.05, 0.94], o: [6.45, 3.83, 1.22], a: [6.3, EAVES] },
  { c: [HEAD_END, 4.155], e: [HEAD_END, 4.05, 0.94], o: [HEAD_END, 3.815, 1.22], a: [HEAD_END, EAVES] },
];
/** The windscreen's field lies between these rows, the wiper panel under it. */
const PANEL = 3, SCREEN = 4, BROW = 8;
/** How far the arch's edge stands off the flat side, by row: nothing at its foot, 25 mm over the window. */
const LIPS: readonly number[] = [0, 0, 0, 0, 0, 0.012, 0.02, 0.025, 0.025, 0.025, 0.025, 0.025, 0.025, 0.025, 0.025];

/** The arch's edge on the side as [|x|, y], from the beam up and back to the roof. */
export const ARCH: readonly Pt[] = ROWS.map((r): Pt => [r.a[0], r.a[1]]);
/** The arch's height over |x| (between its foot and the eaves). */
const OVER: Pt[] = [];
for (let i = ROWS.length - 1; i >= SCREEN; i--) OVER.push(ARCH[i]!);
export const archY = (x: number): number => edgeAt(OVER, x);

const COLS = [4, 3, 3] as const;
/** The windscreen's edge among the columns. */
const EDGE = COLS[0];

/** A smooth line through the row's four places and their mirror images, `n` steps a span. */
function rowLine(r: Row, lip: number): Vec3[] {
  const k: Vec3[] = [
    [r.e[0], r.e[1], -r.e[2]], [r.c[0], r.c[1], 0], r.e, r.o, [r.a[0], r.a[1], W + lip],
  ];
  // it runs into the arch steeply, on its way into the flat side
  k.push([r.a[0], r.a[1], W + lip + 0.05]);
  const out: Vec3[] = [];
  for (let s = 0; s < 3; s++) {
    const p0 = k[s]!, p1 = k[s + 1]!, p2 = k[s + 2]!, p3 = k[s + 3]!, n = COLS[s]!;
    const h = p2[2] - p1[2], h0 = p1[2] - p0[2], h1 = p3[2] - p2[2];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const at = (j: 0 | 1): number => {
        // a cubic over z, its slopes the parabola's through the neighbours
        const d = (p2[j] - p1[j]) / h, d0 = (p1[j] - p0[j]) / h0, d1 = (p3[j] - p2[j]) / h1;
        const m0 = s === 0 ? 0 : (d0 * h + d * h0) / (h + h0), m1 = s === 2 ? d * 3 : (d * h1 + d1 * h) / (h + h1);
        const u = 1 - t;
        return p1[j] * (1 + 2 * t) * u * u + m0 * h * t * u * u + p2[j] * t * t * (3 - 2 * t) - m1 * h * t * t * u;
      };
      out.push([HALF - at(0), at(1), p1[2] + h * t]);
    }
  }
  out.push([HALF - r.a[0], r.a[1], W + lip]);
  return out;
}

const NET: ReadonlyArray<readonly Vec3[]> = ROWS.map((r, i) => rowLine(r, LIPS[i]!));

/** Faces drawn at end e on half s. */
export function putEnd(m: MeshBuilder, faces: readonly Face[], e: number, s: number): void {
  for (const t of faces) m.facets(t.mat, t.p.map((p): Vec3 => [e * (HALF - p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}
/** Polygons [|x|, y] flat on side s at end e, `proud` off the wall. */
export function onWall(m: MeshBuilder, mat: string, e: number, s: number, polys: readonly Poly[], proud: number): void {
  const n: Vec3 = [0, 0, s];
  for (const q of polys) {
    const t: Vec3[] = [];
    for (let k = 1; k + 1 < q.length; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) t.push([e * p[0], p[1], s * (W + proud)]);
    m.facets(mat, t, n);
  }
}
/** Trapezoids under the arch's edge from x0 to x1, down to a straight lower edge given at its two ends. */
function underArch(x0: number, x1: number, low: readonly Pt[], gap: number): Poly[] {
  // cut at the arch's own corners
  const xs: number[] = [x0];
  for (const q of OVER) if (q[0] > x0 + 0.02 && q[0] < x1 - 0.02) xs.push(q[0]);
  xs.push(x1);
  const out: Poly[] = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i]!, b = xs[i + 1]!, la = edgeAt(low as Pt[], a), lb = edgeAt(low as Pt[], b);
    out.push([[a, la], [b, lb], [b, Math.max(lb, archY(b) - gap)], [a, Math.max(la, archY(a) - gap)]]);
  }
  return out;
}

/** The head's skin on one half, painted. */
function skin(p: EndPaint): Face[] {
  const paint = (i: number, j: number): string => {
    if (j < EDGE) return i >= BROW ? p.cap : i >= SCREEN ? "screenBlack" : i >= PANEL ? "wiperPanel" : p.face;
    return p.head;
  };
  return cells(NET, paint);
}

function skinDetail(m: MeshBuilder, e: number, s: number, faces: readonly Face[], p: EndPaint): void {
  const front = (name: string, mat: string, polys: readonly Poly[], proud: number): void => m.scope(name, () => putEnd(m, laid(faces, "front", mat, polys, proud), e, s));
  // the split line of the head and the front, and the two lines down beside the panel
  front("seams", "seam", ribbon([[0.962, 2.585], [1.265, 2.585], [1.48, 2.585]], 0.014), 0.004);
  front("panel seam", "seam", ribbon([[0.93, 1.6], [0.94, 1.69], [0.955, 2.147], [0.957, 2.347], [0.96, 2.585]], 0.012), 0.004);
  // the lamp unit: a slanting pane in its black frame, two reflectors one over the other, the red lamp inside
  front("lamp frame", "screenBlack", [[[0.945, 1.675], [1.258, 1.675], [1.282, 2.165], [0.962, 2.165]]], 0.007);
  front("lamp case", "lampCase", [[[0.978, 1.705], [1.232, 1.705], [1.254, 2.135], [0.992, 2.135]]], 0.01);
  front("lamp strip", "lampStrip", [[[0.984, 1.72], [1.018, 1.72], [1.034, 2.12], [0.998, 2.12]]], 0.013);
  front("reflector rims", "lampRim", [disc(1.15, 2.02, 0.074, 0.082, 10), disc(1.155, 1.82, 0.076, 0.086, 10)], 0.013);
  front("headlight", "lampHead", [disc(1.15, 2.02, 0.053, 0.06, 10), disc(1.155, 1.82, 0.056, 0.064, 10)], 0.016);
  front("tail lamp", "lampTail", [disc(1.05, 1.775, 0.027, 0.034, 8)], 0.016);
  for (const k of p.marks)
    front("marks", k.mat, k.polys.map((q) => q.map((v): Pt => [-e * s * v[0], v[1]])), 0.0045);
}

/** The quarter-round window under the arch: the sliding pane behind, the two blind panes ahead. */
const WINDOW_REAR = 7.17;
const WINDOW_LOW: readonly Pt[] = [[7.17, 2.79], [7.8, 2.665], [8.17, 2.615], [8.44, 2.592]];
function cabWindow(m: MeshBuilder, e: number, s: number, black: boolean): void {
  m.scope("cab window", () => {
    const field = black ? "screenBlack" : "blindPane";
    m.scope("field", () => onWall(m, field, e, s, underArch(7.87, 8.41, WINDOW_LOW, 0.022), 0.004));
    const r: Poly[] = underArch(WINDOW_REAR + 0.07, 7.87, WINDOW_LOW, 0.022);
    // the rear edge with its rounded foot
    const y0 = edgeAt(WINDOW_LOW as Pt[], WINDOW_REAR + 0.07), y1 = archY(WINDOW_REAR + 0.07) - 0.022;
    r.push([[WINDOW_REAR, y0 + 0.08], [WINDOW_REAR + 0.02, y0 + 0.022], [WINDOW_REAR + 0.07, y0], [WINDOW_REAR + 0.07, y1], [WINDOW_REAR + 0.012, y1], [WINDOW_REAR, y1 - 0.02]]);
    m.scope("frame", () => onWall(m, "screenBlack", e, s, r, 0.004));
    const low = WINDOW_LOW.map((q): Pt => [q[0], q[1] + 0.05]);
    m.scope("pane", () => onWall(m, "glass", e, s, underArch(WINDOW_REAR + 0.05, 7.82, low, 0.07), 0.008));
    if (black) m.scope("front pane", () => onWall(m, "glass", e, s, underArch(7.92, 8.19, low, 0.07), 0.008));
    m.scope("mullions", () => {
      onWall(m, black ? "paneBar" : "rubber", e, s, [[[8.22, 2.615], [8.234, 2.613], [8.234, archY(8.234) - 0.03], [8.22, archY(8.22) - 0.03]]], 0.0085);
      onWall(m, black ? "paneBar" : "rubber", e, s, [[[7.86, 2.68], [7.885, 2.675], [7.885, archY(7.885) - 0.03], [7.86, archY(7.86) - 0.03]]], 0.0105);
    });
  });
}

/** The arch's underside where it stands off the side, and its dark line on the wall under it. */
function archEdge(m: MeshBuilder, e: number, s: number, head: string): void {
  m.scope("arch edge", () => {
    for (let i = SCREEN; i + 1 < ROWS.length; i++) {
      const a = ARCH[i]!, b = ARCH[i + 1]!, la = LIPS[i]!, lb = LIPS[i + 1]!;
      const p = (q: Pt, z: number): Vec3 => [e * q[0], q[1], s * (W + z)];
      if (la + lb > 0) m.facets(head, la > 0 ? [p(a, la), p(b, lb), p(b, 0), p(a, la), p(b, 0), p(a, 0)] : [p(a, 0), p(b, lb), p(b, 0)], [-e * 0.6, -1, 0]);
    }
  });
  m.scope("arch line", () => {
    const line: Pt[] = [];
    for (let i = 0; i < ROWS.length; i++) {
      const q = ARCH[i]!, a = ARCH[Math.max(0, i - 1)]!, b = ARCH[Math.min(ROWS.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // just inside the wall: below the arch, behind the joint
      line.push([q[0] - ((b[1] - a[1]) / l) * 0.009, q[1] + ((b[0] - a[0]) / l) * 0.009]);
    }
    onWall(m, "seam", e, s, ribbon(line, 0.013), 0.0025);
  });
}

/** What stands on the head: the wiper rail with the two wipers, the upper headlight, the grab rails. */
function fittings(m: MeshBuilder, e: number): void {
  /** The windscreen's surface [|x|] at (z, y), then `off` ahead of it. */
  const at = (lat: number, y: number, off: number): Vec3 => {
    let i = 0;
    while (i + 2 < NET.length && NET[i + 1]![0]![1] < y) i++;
    const a = NET[i]!, b = NET[i + 1]!, z = Math.abs(lat);
    const dOn = (r: readonly Vec3[]): number => { let k = 0; while (k + 2 < r.length && r[k + 1]![2] < z) k++; const p = r[k]!, q = r[k + 1]!; return p[0] + ((q[0] - p[0]) * (z - p[2])) / (q[2] - p[2]); };
    const t = (y - a[0]![1]) / (b[0]![1] - a[0]![1]), d = dOn(a) + (dOn(b) - dOn(a)) * t;
    return [e * (HALF - d + off), y, -e * lat];
  };
  m.scope("top headlight", () => {
    const q = (hw: number, y0: number, y1: number, off: number): Vec3[] => [at(-hw, y0, off), at(hw, y0, off), at(hw, y1, off), at(-hw, y1, off)];
    m.scope("case", () => m.slab("rubber", q(0.105, 2.61, 2.88, 0.02), [-e * 0.03, 0, 0]));
    m.scope("rim", () => m.slab("lampCase", q(0.075, 2.635, 2.855, 0.026), [-e * 0.02, 0, 0]));
    m.scope("lens", () => m.slab("lampHead", q(0.055, 2.71, 2.84, 0.033), [-e * 0.02, 0, 0]));
  });
  m.scope("wipers", () => {
    const rail: Vec3[] = [-0.98, -0.5, 0, 0.5, 0.98].map((z) => at(z, 2.49, 0.075));
    for (let i = 0; i + 1 < rail.length; i++) m.rod("rubber", rail[i]!, rail[i + 1]!, 0.017, 5, i === 0 || i + 2 === rail.length);
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right" : "left", () => {
        m.rod("rubber", at(s * 0.98, 2.49, 0.075), at(s * 0.93, 2.44, -0.01), 0.014, 5);
        const box = at(s * 0.44, 2.49, 0.075);
        block(m, "rubber", box[0] - 0.05, box[0] + 0.05, 2.44, 2.54, box[2] - 0.055, box[2] + 0.055);
        m.rod("rubber", box, at(s * 0.4, 2.4, -0.01), 0.022, 5);
        // the twin arms up to the blade parked beside the middle bar
        m.rod("rubber", at(s * 0.47, 2.52, 0.075), at(s * 0.2, 3.2, 0.055), 0.012, 4);
        m.rod("rubber", at(s * 0.41, 2.52, 0.075), at(s * 0.17, 3.14, 0.055), 0.009, 4);
        m.rod("rubber", at(s * 0.215, 2.88, 0.035), at(s * 0.12, 3.52, 0.035), 0.016, 4);
      });
    }
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const z = (o: number): number => s * (W + o), y0 = 1.66, y1 = 2.22;
      const p: Vec3 = [e * 8.7, y0, z(0.045)], q: Vec3 = [e * 8.51, y1, z(0.045)];
      m.rod("handrail", p, q, 0.016, 6);
      m.rod("handrail", q, [e * 8.445, y1 + 0.012, z(-0.01)], 0.014, 6);
      m.rod("handrail", p, [e * 8.695, y0 - 0.02, z(-0.01)], 0.014, 6);
    }
  });
}

/** The beam's outline from the side round the corner to the block's inner edge: [|x|, z]. */
const PLAN: readonly Pt[] = [[BEAM_END, W], [8.7, 1.462], [8.98, 1.41], [9.13, 1.335], [9.2, 1.24], [9.22, 1.16], [9.22, 0.632]];
const beamZ = (x: number): number => edgeAt([[BEAM_END, W], [8.7, 1.462], [8.98, 1.41], [9.13, 1.335]], x);
const BLOCK_LOW = 1.345;
const BACK = 8.97;

function beam(m: MeshBuilder, e: number, s: number): void {
  const at = (p: Pt, y: number): Vec3 => [e * p[0], y, s * p[1]];
  const flat = (mat: string, q: readonly Vec3[], n: Vec3): void => { const t: Vec3[] = []; for (let k = 1; k + 1 < q.length; k++) t.push(q[0]!, q[k]!, q[k + 1]!); m.facets(mat, t, n); };
  const [y0, y1] = BEAM;
  m.scope("walls", () => {
    for (let i = 0; i + 1 < PLAN.length; i++) {
      const a = PLAN[i]!, b = PLAN[i + 1]!, low = i >= 4 ? BLOCK_LOW : y0, n: Vec3 = [e * (a[1] - b[1]), 0, s * (b[0] - a[0])];
      flat("beam", [at(a, low), at(b, low), at(b, y1), at(a, y1)], n);
    }
    // the block's inner side, its underside, the recess behind the buffer, the beam's underside
    flat("beam", [at([9.22, 0.632], BLOCK_LOW), at([BACK, 0.632], BLOCK_LOW), at([BACK, 0.632], y1), at([9.22, 0.632], y1)], [0, 0, -s]);
    flat("beamDark", [at([BACK, 0.632], BLOCK_LOW), at([9.22, 0.632], BLOCK_LOW), at([9.22, 1.16], BLOCK_LOW), at([9.2, 1.24], BLOCK_LOW), at([BACK, 1.24], BLOCK_LOW)], [0, -1, 0]);
    flat("beam", [at([9.2, 1.24], y0), at([BACK, 1.24], y0), at([BACK, 1.24], BLOCK_LOW), at([9.2, 1.24], BLOCK_LOW)], [0, 0, -s]);
    flat("beamDark", [at([BACK, 0], y0), at([BACK, 1.24], y0), at([BACK, 1.24], y1), at([BACK, 0], y1)], [e, 0, 0]);
    flat("underframe", [at([BEAM_END, 0], y0), at([BEAM_END, 1.24], y0), at([BACK, 1.24], y0), at([BACK, 0], y0)], [0, -1, 0]);
    flat("underframe", [at([BACK, 1.24], y0), at([BEAM_END, 1.24], y0), at([BEAM_END, W], y0), at([8.7, 1.462], y0), at([8.98, 1.41], y0), at([9.13, 1.335], y0), at([9.2, 1.24], y0)], [0, -1, 0]);
  });
  m.scope("deck", () => {
    flat("beam", [at([BEAM_END, 0.5], y1), at([BEAM_END, W], y1), at([8.7, 1.462], y1), at([BACK, beamZ(BACK)], y1), at([BACK, 0.5], y1)], [0, 1, 0]);
    flat("beam", [at([BACK, 0.632], y1), at([BACK, beamZ(BACK)], y1), at([9.13, 1.335], y1), at([9.2, 1.24], y1), at([9.22, 1.16], y1), at([9.22, 0.632], y1)], [0, 1, 0]);
  });
  m.scope("side", () => {
    const on = (mat: string, poly: Poly, proud: number): void => {
      const q = poly.map((p): Vec3 => [e * p[0], p[1], s * (beamZ(p[0]) + proud)]);
      flat(mat, q, [0, 0, s]);
    };
    on("beamDark", rect(BEAM_END + 0.002, BEAM_END + 0.014, y0 + 0.01, y1 - 0.01), 0.003);
    // the socket near the front, the round hole behind it, the fixing points
    on("beamEdge", [[8.69, 1.13], [8.73, 1.1], [8.97, 1.1], [8.97, 1.33], [8.73, 1.33], [8.69, 1.3]], 0.003);
    on("recess", [[8.705, 1.145], [8.74, 1.12], [8.96, 1.12], [8.96, 1.31], [8.74, 1.31], [8.705, 1.285]], 0.006);
    on("beamEdge", ngon(12, 0.115, 0, 8.0, 1.36) as Pt[], 0.003);
    on("recess", ngon(12, 0.088, 0, 8.0, 1.36) as Pt[], 0.006);
    on("markWhite", rect(8.2, 8.26, 1.32, 1.42), 0.004);
    on("markWhite", rect(7.8 + 0.06, 7.8 + 0.14, 0.92, 0.94), 0.004);
  });
  m.scope("front", () => {
    const lat = -e * s;
    const f = (mat: string, z0: number, z1: number, v0: number, v1: number, proud: number): void => flat(mat, [[e * (9.22 + proud), v0, s * z0], [e * (9.22 + proud), v0, s * z1], [e * (9.22 + proud), v1, s * z1], [e * (9.22 + proud), v1, s * z0]], [e, 0, 0]);
    // the maker's name on the block to the reader's right, the vent's slats on the other
    if (lat > 0)
      for (const q of word("SIEMENS", 0.895, 1.435, 0.075, 0.05, 0.016, 0.014)) flat("recess", q.map((v): Vec3 => [e * 9.223, v[1], -e * v[0]]), [e, 0, 0]);
    else {
      f("recess", 0.68, 1.11, 1.39, 1.545, 0.003);
      for (let i = 0; i < 9; i++) f("beamEdge", 0.697 + i * 0.045, 0.72 + i * 0.045, 1.39, 1.545, 0.006);
    }
    f("beamEdge", 0.64, 1.15, 1.575, 1.587, 0.003);
    // the shunter's grip on the corner
    const z = s * 1.33, x = e * 9.215;
    m.rod("beamEdge", [x, 1.08, z], [x, 1.42, z], 0.014, 6);
    for (const y of [1.08, 1.42]) m.rod("beamEdge", [x, y, z], [e * 9.13, y, s * 1.3], 0.013, 5);
  });
  m.scope("steps", () => {
    // the step hangs under the corner in a welded frame
    const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    for (const x of [8.27, 8.94]) block(m, "beam", ...X(x, x + 0.055), 0.6, y0 + 0.01, ...side(s, 1.29, 1.4));
    block(m, "beam", ...X(8.325, 8.94), 0.6, 0.65, ...side(s, 1.1, 1.4));
    block(m, "beamDark", ...X(8.3, 8.97), 0.63, y0 + 0.01, ...side(s, 1.02, 1.09));
  });
}

/** The red panel's lip hanging between the blocks. */
function lip(m: MeshBuilder, e: number, s: number, face: string): void {
  const zs = [0, 0.3, 0.628], back = [0, 0.018, 0.068];
  const row = (x: number, y: number): Vec3[] => zs.map((z, i): Vec3 => [HALF - (x - back[i]!), y, z]);
  putEnd(m, cells([row(9.215, 1.59), row(9.243, 1.525), row(9.24, 1.497)], () => face), e, s);
  putEnd(m, cells([row(9.24, 1.497), [[HALF - BACK, 1.485, 0], [HALF - BACK, 1.485, 0.3], [HALF - BACK, 1.485, 0.628]]], () => "beamDark"), e, s);
}

function frontGear(m: MeshBuilder, e: number, plough: string): void {
  const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, ...X(x0, x1), y0, y1, z0, z1);
  const along = (mat: string, q: Ring, x0: number, x1: number): void => { const p = X(x0, x1); m.sweep(mat, "x", q, p[0], q, p[1]); };
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const zc = s * 0.875, y = 1.075;
        const oct = (w: number, h: number, c: number): Ring => [[zc - w + c, y - h], [zc + w - c, y - h], [zc + w, y - h + c], [zc + w, y + h - c], [zc + w - c, y + h], [zc - w + c, y + h], [zc - w, y + h - c], [zc - w, y - h + c]];
        // the crash box fills the recess under the block, the square head as wide as the box
        m.scope("box", () => along("beam", oct(0.285, 0.2, 0.03), BACK - 0.01, 9.3));
        m.scope("stem", () => along("bufferStem", ngon(10, 0.15, 0, zc, y), 9.29, 9.555));
        m.scope("head", () => along("bufferHead", oct(0.32, 0.182, 0.05), 9.55, HALF));
        // the jumper socket under it with its red flap
        box("beamDark", 8.95, 9.13, 0.56, 0.84, s > 0 ? 0.88 : -1.06, s > 0 ? 1.06 : -0.88);
        box("cockRed", 9.13, 9.15, 0.56, 0.585, s > 0 ? 0.87 : -1.07, s > 0 ? 1.07 : -0.87);
      });
  });
  m.scope("coupling", () => {
    box("beam", BACK - 0.01, 9.27, 1.435, 1.47, -0.22, 0.22);
    box("beamDark", BACK - 0.01, 9.06, 0.9, 1.25, -0.24, 0.24);
    box("hook", 9.05, 9.36, 1.02, 1.12, -0.05, 0.05);
    box("hook", 9.3, 9.41, 0.95, 1.16, -0.045, 0.045);
    for (const z of [-0.1, 0.1]) box("chain", 9.33, 9.38, 0.62, 1.03, z - 0.02, z + 0.02);
    box("chain", 9.31, 9.4, 0.56, 0.62, -0.13, 0.13);
    box("chain", 9.33, 9.37, 0.36, 0.56, -0.025, 0.025);
    for (const h of [[-0.5, 1], [-0.36, 0], [0.36, 0], [0.5, 1]] as ReadonlyArray<readonly [number, number]>) {
      const z = h[0]!, x = e * 9.03;
      box(h[1]! > 0 ? "cockRed" : "chain", 8.98, 9.08, 1.12, 1.24, z - 0.022, z + 0.022);
      m.rod("rubber", [x, 1.13, z], [e * 9.2, 0.98, z], 0.028, 5, false);
      m.rod("rubber", [e * 9.2, 0.98, z], [e * 9.22, 0.72, z * 0.94], 0.028, 5);
      m.rod("rubber", [e * 9.22, 0.72, z * 0.94], [e * 9.1, 0.62, z * 0.86], 0.028, 5);
    }
  });
  m.scope("plough", () => {
    const rows: ReadonlyArray<readonly Vec3[]> = [
      [[8.98, 0.6, 0], [8.95, 0.6, 0.35], [8.8, 0.6, 0.78], [8.4, 0.58, 1.16], [7.86, 0.55, 1.3]],
      [[9.0, 0.38, 0], [8.97, 0.38, 0.35], [8.83, 0.38, 0.81], [8.44, 0.38, 1.21], [8.02, 0.4, 1.33]],
      [[9.13, 0.2, 0], [9.09, 0.2, 0.36], [8.94, 0.2, 0.86], [8.55, 0.2, 1.27], [8.25, 0.22, 1.35]],
    ];
    for (const s of [-1, 1]) {
      const P = (p: Vec3, d: number): Vec3 => [e * (p[0] - d), p[1], s * p[2]];
      const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(plough, [a, b, c, a, c, d], n);
      const last = rows.length - 1, end = rows[0]!.length - 1, t = 0.03;
      for (let i = 0; i < end; i++) {
        for (let k = 0; k < last; k++) {
          const a = rows[k]![i]!, b = rows[k]![i + 1]!, c = rows[k + 1]![i + 1]!, d = rows[k + 1]![i]!, z = s * (a[0] - b[0]);
          quad(P(a, 0), P(b, 0), P(c, 0), P(d, 0), [e * (b[2] - a[2]), 0, z]);
          quad(P(a, t), P(b, t), P(c, t), P(d, t), [-e * (b[2] - a[2]), 0, -z]);
        }
        const a = rows[0]![i]!, b = rows[0]![i + 1]!, c = rows[last]![i + 1]!, d = rows[last]![i]!;
        quad(P(a, 0), P(b, 0), P(b, t), P(a, t), [0, 1, 0]);
        quad(P(d, 0), P(c, 0), P(c, t), P(d, t), [0, -1, 0]);
      }
      for (let k = 0; k < last; k++) { const a = rows[k]![end]!, b = rows[k + 1]![end]!; quad(P(a, 0), P(b, 0), P(b, t), P(a, t), [0, 0, s]); }
    }
    // the plate that carries it under the beam
    box("underframe", 8.2, 8.32, 0.36, 0.87, -1.05, 1.05);
  });
}

/** The glass and the dark frame round it, painted into the black field: one surface. */
const PANES: readonly Field[] = [{ mat: "glass", polys: [[[0.05, 2.87], [0.918, 2.87], [0.945, 3.555], [0.05, 3.535]]] }];

/** Draws the cab end `e`. */
export function taurusEnd(m: MeshBuilder, e: number, p: EndPaint, blackWindow: boolean): void {
  const base = skin(p);
  const whole: Face[] = [];
  for (const t of base) { if (t.mat === "screenBlack") for (const q of painted([t], "front", PANES)) whole.push(q); else whole.push(t); }
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      m.scope("skin", () => putEnd(m, whole, e, s));
      m.scope("rear of the head", () => {
        const r = NET[NET.length - 1]!, t: Vec3[] = [];
        for (let i = 0; i + 1 < r.length; i++) for (const q of [[HALF - HEAD_END, 3.3, 0] as Vec3, r[i]!, r[i + 1]!]) t.push([e * (HALF - q[0]), q[1], s * q[2]]);
        m.facets(p.head, t, [-e, 0, 0]);
      });
      m.scope("overhang", () => {
        // the head stands a little out over the beam's corner: its underside
        const r = NET[0]!, q: Vec3[] = [[e * BEAM_END, BEAM[1], s * W]], t: Vec3[] = [], a: Vec3 = [e * BEAM_END, BEAM[1], s * 1.2];
        for (let i = r.length - 1; i >= r.length - 1 - COLS[2]; i--) { const v = r[i]!; q.push([e * (HALF - v[0]), v[1], s * v[2]]); }
        for (let i = 0; i + 1 < q.length; i++) t.push(a, q[i]!, q[i + 1]!);
        m.facets(p.head, t, [0, -1, 0]);
      });
      skinDetail(m, e, s, base, p);
      cabWindow(m, e, s, blackWindow);
      archEdge(m, e, s, p.head);
      m.scope("beam", () => beam(m, e, s));
      m.scope("lip", () => lip(m, e, s, p.face));
    });
  m.scope("fittings", () => fittings(m, e));
  m.scope("front gear", () => frontGear(m, e, p.plough));
}

/** The OBB mark: a ring with a stroke through its top, two bold Bs; its middle at u, its foot at v, h high; `fine` under 1 for a small one, its curves in fewer steps. */
export function obbMark(u: number, v: number, h: number, fine = 1): Poly[] {
  const out: Poly[] = [], t = 0.19 * h;
  const arc = (cu: number, cv: number, a: number, b: number, from: number, to: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const p = from + ((to - from) * i) / n, q = from + ((to - from) * (i + 1)) / n;
      const at = (w: number, k: number): Pt => [cu + (a - k) * Math.cos(w), cv + (b - k) * Math.sin(w)];
      out.push([at(p, 0), at(q, 0), at(q, t), at(p, t)]);
    }
  };
  const oW = 1.04 * h, bW = 0.78 * h, gap = 0.1 * h, x0 = u - (oW + 2 * bW + 2 * gap) / 2;
  arc(x0 + oW / 2, v + h / 2, oW / 2, h / 2, 0, 2 * Math.PI, Math.round(18 * fine));
  // the stroke leans to the right through the ring's top
  const c: Pt = [x0 + oW * 0.55, v + h * 0.6];
  out.push([[c[0], c[1]], [c[0] + 0.15 * h, c[1]], [c[0] + 0.42 * h, c[1] + 0.52 * h], [c[0] + 0.27 * h, c[1] + 0.52 * h]]);
  for (let k = 0; k < 2; k++) {
    const x = x0 + oW + gap + k * (bW + gap), r = (h / 2 + t / 2) / 2, s = x + bW - r;
    out.push(rect(x, x + t, v, v + h));
    out.push(rect(x + t, s, v, v + t), rect(x + t, s, v + h / 2 - t / 2, v + h / 2 + t / 2), rect(x + t, s, v + h - t, v + h));
    arc(s, v + r, r, r, -Math.PI / 2, Math.PI / 2, Math.round(6 * fine));
    arc(s, v + h - r, r, r, -Math.PI / 2, Math.PI / 2, Math.round(6 * fine));
  }
  return out;
}

/** The small "OBB railjet", its middle at u: the red mark, the pale word. */
export const railjetMark = (u: number, v: number, h: number): { red: Poly[]; pale: Poly[] } => ({
  red: obbMark(u - 2.75 * h, v, h * 0.82, 0.5), pale: railjetWord("railjet", u + 1.45 * h, v, h * 1.05, h * 0.24, 0.16, 1.2),
});
