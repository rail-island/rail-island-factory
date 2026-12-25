// The two fronts of the Renfe class 592, from the coupler to the first passenger window. The original 592.0:
// a flat face creased over the coupler, leaning back above it, the gangway door between two square
// windscreens in pale frames, the rounded roof over it, square lamps standing on the panel. The rebuilt
// 592.2: a smooth white panel bulging over the coupler, one wide raked pane of black glass over a grey
// ledge, a square hood jutting over the glass, long oval lamps sunk in the panel. Both have the same automatic
// coupler in its dark opening, the two grey pads and the deep plough. See docs/models/spain-trains.md.
//
// Measured with cameras fitted together to the photographs of assets/renfe-592/ (median error 1 px): the
// 592.0 from 010M, 025M, 136M and 004M, the 592.2 from 239M, 208M and the train from above. d metres run back
// from the 592.0's crease, y up from the rail, u to the viewer's right of the centre line:
//   592.0: crease d 0 y 1.4 - 1.65; screen foot d 0.11, head d 0.24 y 3.07; white foot y 0.92 d 0.12, dark foot y 0.69 d 0.19
//     side panes u 0.43 - 1.335 y 2.195 - 3.075, the door's pane u +-0.267; brow u 1.19 y 3.465, 0.91 y 3.53, 0 y 3.59 at d 0.22
//     lamps y 1.46 - 1.655: white u -1.28 - -0.98, red 0.67 - 0.963, white 0.98 - 1.28; headlight u +-0.254 y 3.26 - 3.51
//   592.2: panel d -0.083 y 1.6, its ledge y 2.115 - 2.175, glass foot d 0.05, head d 0.19 y 3.06, hood y 3.17 - 3.6
//     hood's corner u 1.33 y 3.55; lamps u 0.87 - 1.24 y 1.47 - 1.71; opening u +-0.78 y 1.41
//   both: pads u 0.745 - 1.11 y 0.845 - 1.21 d -0.1; plough y 0.17 - 0.6 d 0.3; coupler u -0.22 - 0.26 y 0.84 - 1.18
//     cab window d 0.95 - 1.425 y 2.21 - 3.05; louvres d 1.54 - 1.81 y 2.57 - 3.05; hem cut d 1.18 (y 0.69) - 1.48 (y 0.93)
//
// The skin is one mesh; the paint is a list of convex fields cut into its own triangles (esS120Nose.ts
// `painted`), so no paint lies on paint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { word446 } from "./es446Nose.ts";
import { convex, line, type Part, size } from "./esS130Nose.ts";
import { type Field, painted, placer } from "./esS120Nose.ts";

/** The body's section: half width, belly, shoulder, crown, the side's lean; the side's hem A and just under it the floor B. */
export const BODY = { W: 1.43, Y: 1.0, S: 3.2, C: 3.78, lean: 0.997, A: 0.925, B: 0.9, roofPower: 2.6, arc: 6 } as const;
/** Half widths at the floor and at the hem, over W (the kit body's `tiltSection`). */
export const SKIRT_W = { wl: 0.995, wa: 1 } as const;
/** Where the front ends: just ahead of the first passenger window. */
export const JOIN = 2.0;
/** The front's foot. */
const FOOT = 0.69;
type Tri = readonly [Vec3, Vec3, Vec3];
type At = (d: number) => number;

/** The kit roof's heights over the shoulder. */
const ARC: readonly Pt[] = Array.from({ length: BODY.arc }, (_, i): Pt => {
  const a = ((i + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
  return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q];
});
/** The section [y, half width], from the front's foot up. */
export const SECTION: readonly Pt[] = [[0.55, BODY.W * SKIRT_W.wl], [BODY.B, BODY.W * SKIRT_W.wl], [BODY.A, BODY.W], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...ARC];

/** The skin's rows over the shoulder: the kit roof's own, so the two meet without a gap, and the front's between them. */
const ROOF_ROWS = (own: readonly number[]): number[] => [BODY.S, ...ARC.map((p) => p[0]), ...own].sort((a, b) => a - b);

/** One of the two fronts. */
export interface Front {
  /** The face's centre line [y, d]; its half width at the corner [y, z]; the corner's radii across and along the car [y, r]. */
  face: readonly Pt[];
  half: readonly Pt[];
  across: readonly Pt[];
  along: readonly Pt[];
  /** The skin's rows above the hem. */
  rows: readonly number[];
  /** A row whose band down to the row under it is a ledge facing down, drawn on its own (`ledge`). */
  lip?: number;
  /** The coupler's opening: half width, head, the radius of its upper corners. */
  opening: { hw: number; top: number; r: number };
  /** The paint, the first field over the later ones, and the colour under it all. */
  fields: readonly Field[];
  /** What stands on the skin. */
  details: (m: MeshBuilder, X: At, on: Placer) => void;
}
type Placer = ReturnType<typeof placer>;

// ---------------------------------------------------------------------------
// the surface: at every height a flat face, a tight corner, a side opening to the body's width

/** Where the side has reached the body's own section. */
const WIDE = 1.6;
const STEPS = 3;
const EASE = 3;
/** The front's columns; the second stands at the opening's edge. */
const HOLE = 1;

/** The plan at height y from the centre line round the corner to `end`, [d, z]. */
function plan(f: Front, y: number, end: number): Pt[] {
  const p = edgeAt(f.face, y), h = edgeAt(f.half, y), body = edgeAt(SECTION, y), rz = Math.min(h, edgeAt(f.across, y)), rd = edgeAt(f.along, y), a = h - rz, w = f.opening.hw, share = Math.min(1, a / (w + 0.45));
  const pts: Pt[] = [0, w, w + 0.24].map((z): Pt => [p, z * share]);
  for (let i = 0; i <= STEPS; i++) { const t = (i / STEPS) * (Math.PI / 2); pts.push([p + rd * (1 - Math.cos(t)), a + rz * Math.sin(t)]); }
  for (let i = 1; i <= EASE; i++) { const t = (i / EASE) * (Math.PI / 2); pts.push([p + rd + (WIDE - p - rd) * (1 - Math.cos(t)), h + (body - h) * Math.sin(t)]); }
  // under the hem the side ends ahead of the leading wheels
  if (end < WIDE) return pts.map((q): Pt => [Math.min(q[0], end), q[1]]);
  pts.push([end, body]);
  return pts;
}

/** The hem's slanted rear edge ahead of the leading wheels. */
const slant = (y: number): number => 1.18 + ((y - FOOT) / (BODY.A - FOOT)) * 0.3;
const at3 = (y: number, p: Pt): Vec3 => [p[0], y, p[1]];

/** The skin's triangles on the +Z half, open at the coupler. */
function skin(f: Front): Tri[] {
  const out: Tri[] = [], { hw, top, r } = f.opening;
  const band = (rows: readonly number[], end: (y: number) => number): void => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const y0 = rows[i]!, y1 = rows[i + 1]!;
      if (y1 === f.lip) continue;
      const a = plan(f, y0, end(y0)), b = plan(f, y1, end(y1));
      for (let j = y1 <= top + 1e-9 ? HOLE : 0; j + 1 < a.length; j++) {
        const p = at3(y0, a[j]!), q = at3(y0, a[j + 1]!), s = at3(y1, b[j + 1]!), t = at3(y1, b[j]!);
        if (size([p, q, s]) > 1e-7) out.push([p, q, s]);
        if (size([p, s, t]) > 1e-7) out.push([p, s, t]);
      }
    }
  };
  band([FOOT, 0.81, BODY.A], slant);
  band(f.rows, () => JOIN);
  if (r > 0) {
    // the opening's round upper corners
    const on = (z: number, y: number): Vec3 => [edgeAt(f.face, y), y, z];
    const c = on(hw, top), arc = Array.from({ length: 4 }, (_, i): Vec3 => { const w = (i / 3) * (Math.PI / 2); return on(hw - r + r * Math.cos(w), top - r + r * Math.sin(w)); });
    for (let i = 0; i + 1 < arc.length; i++) out.push([c, arc[i]!, arc[i + 1]!]);
  }
  return out;
}

const rect = (a0: number, a1: number, y0: number, y1: number): Pt[] => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
/** A rectangle with round corners of three facets. */
const oval = (u0: number, u1: number, y0: number, y1: number, r: number, n = 3): Pt[] => {
  const out: Pt[] = [];
  for (const [cu, cy, a] of [[u1 - r, y0 + r, -0.5], [u1 - r, y1 - r, 0], [u0 + r, y1 - r, 0.5], [u0 + r, y0 + r, 1]] as const) for (let i = 0; i <= n; i++) { const t = (a + i / n / 2) * Math.PI; out.push([cu + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
};
/** The same shape on the half the skin is painted on: what lies across the centre line cut off there. */
const halfOval = (u: number, y0: number, y1: number, r: number): Pt[] => [[0, y0], ...oval(-u, u, y0, y1, r).filter((p) => p[0] > 0), [0, y1]];
const front = (p: readonly Pt[]): Part[] => [convex("front", p)];
const flank = (p: readonly Pt[]): Part[] => [convex("side", p)];

/** A level band round the whole front: from the side, and on the flat face from ahead (outside u0). */
const level = (mat: string, y0: number, y1: number, u0 = 0): Field => ({ mat, parts: [convex("front", rect(u0, 1.5, y0, y1)), convex("side", rect(-1, JOIN + 0.1, y0, y1))] });

/** The cab window, the same on both sides of both builds; behind it the louvres stand on the right alone. */
const CAB_WINDOW = { d: [0.95, 1.425], y: [2.21, 3.055] } as const;
const LOUVRE = { d: [1.54, 1.81], y: [2.57, 3.05] } as const;
const CAB_SIDE: readonly Field[] = [
  { mat: "rubber", parts: flank(rect(1.0, 1.375, 2.6, 2.63)) },
  { mat: "sideGlass", parts: flank(oval(CAB_WINDOW.d[0] + 0.04, CAB_WINDOW.d[1] - 0.04, CAB_WINDOW.y[0] + 0.04, CAB_WINDOW.y[1] - 0.04, 0.07)) },
  { mat: "rubber", parts: flank(oval(CAB_WINDOW.d[0], CAB_WINDOW.d[1], CAB_WINDOW.y[0], CAB_WINDOW.y[1], 0.1)) },
];

// ---------------------------------------------------------------------------
// what both fronts have

/** A drawing hand for the front: places and shapes given as the viewer sees them, u to the right. */
interface Hand {
  e: number;
  p: (d: number, y: number, u: number) => Vec3;
  box: (mat: string, d0: number, d1: number, y0: number, y1: number, u0: number, u1: number) => void;
  /** An outline [u, y] standing from d0 back to d1. */
  form: (mat: string, pts: readonly Pt[], d0: number, d1: number) => void;
  /** Loose triangles [u, y] standing upright at d. */
  flat: (mat: string, tris: readonly Pt[], d: number) => void;
}
function handOf(m: MeshBuilder, X: At): Hand {
  const e = Math.sign(X(0) - X(1)), p = (d: number, y: number, u: number): Vec3 => [X(d), y, -e * u];
  return {
    e, p,
    box: (mat, d0, d1, y0, y1, u0, u1) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(-e * u0, -e * u1), Math.max(-e * u0, -e * u1)),
    form: (mat, pts, d0, d1) => { const q = pts.map(([u, y]): [number, number] => [-e * u, y]); m.sweep(mat, "x", q, Math.min(X(d0), X(d1)), q, Math.max(X(d0), X(d1))); },
    flat: (mat, tris, d) => m.facets(mat, tris.map(([u, y]) => p(d, y, u)), [e, 0, 0]),
  };
}
/** A convex outline as loose triangles. */
const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
const disc = (u: number, y: number, r: number, n = 12): Pt[] => fan(ngon(n, r, 0, u, y).map(([a, b]): Pt => [a, b]));

/** The coupler's dark room, the coupler with its ball and socket, the cylinder over it, the hoses, the red lever; the pads. */
function coupler(m: MeshBuilder, X: At, f: Front): void {
  const { hw, top, r } = f.opening, { p, box, flat, e } = handOf(m, X), back = slant(FOOT);
  m.scope("coupler opening", () => {
    const on = (y: number, u: number, d = edgeAt(f.face, y)): Vec3 => p(d, y, u);
    for (const s of [1, -1]) {
      const edge: Pt[] = [[s * hw, FOOT], [s * hw, BODY.A], [s * hw, 1.2]];
      for (let i = 0; i <= 3; i++) { const w = (i / 3) * (Math.PI / 2); if (r > 0 || i === 0) edge.push([s * (hw - r + r * Math.cos(w)), top - r + r * Math.sin(w)]); }
      edge.push([0, top]);
      for (let i = 0; i + 1 < edge.length; i++) {
        const [a, b] = [edge[i]!, edge[i + 1]!], n: Vec3 = [0, a[0] - b[0] === 0 ? 0 : -1, a[1] === b[1] ? 0 : e * s];
        const q = [on(a[1], a[0]), on(b[1], b[0]), on(b[1], b[0], back), on(a[1], a[0], back)] as const;
        m.facets("recess", [q[0], q[1], q[2], q[0], q[2], q[3]], n);
      }
    }
    m.facets("recess", fan(rect(-hw, hw, FOOT, top)).map(([u, y]) => p(back, y, u)), [e, 0, 0]);
  });
  m.scope("coupler", () => {
    box("couplerPlate", -0.31, -0.24, 0.84, 1.185, -0.22, 0.265);
    box("coupler", -0.24, 0.15, 0.88, 1.15, -0.17, 0.21);
    box("coupler", 0.15, back, 0.94, 1.1, -0.09, 0.09);
    // the foot reaching across to the left
    box("couplerPlate", -0.3, -0.2, 0.79, 0.84, -0.43, 0.2);
    // the ball's cone and the socket
    const cone = (mat: string, u: number, r0: number, r1: number, d0: number, d1: number): void => {
      const g = (rad: number): Array<[number, number]> => ngon(12, rad, 0, -e * u, 1.045);
      m.sweep(mat, "x", e > 0 ? g(r0) : g(r1), Math.min(X(d0), X(d1)), e > 0 ? g(r1) : g(r0), Math.max(X(d0), X(d1)));
    };
    cone("steel", -0.08, 0.1, 0.11, -0.33, -0.31);
    cone("steel", -0.08, 0.05, 0.1, -0.35, -0.33);
    flat("slot", disc(0.14, 1.045, 0.105), -0.314);
    // the cylinder over it on its brackets
    m.rod("couplerPlate", p(-0.24, 1.29, -0.27), p(-0.24, 1.29, 0.29), 0.055, 10);
    for (const u of [-0.15, 0.17]) box("coupler", -0.23, -0.16, 1.15, 1.26, u - 0.03, u + 0.03);
    for (const [u, k] of [[-0.27, -1], [0.29, 1]] as const) {
      m.rod("hose", p(-0.22, 1.29, u), p(-0.18, 1.2, u + k * 0.07), 0.032, 5);
      m.rod("hose", p(-0.18, 1.2, u + k * 0.07), p(-0.18, 0.86, u + k * 0.03), 0.03, 5);
    }
    // the air hoses looping down from the panel either side
    for (const s of [-1, 1]) {
      const path = [p(edgeAt(f.face, 1.36), 1.37, s * 0.735), p(-0.1, 1.3, s * 0.72), p(-0.12, 0.98, s * 0.64), p(-0.17, 0.74, s * 0.53), p(-0.2, 0.7, s * 0.44), p(-0.22, 0.85, s * 0.33)];
      for (let i = 0; i + 1 < path.length; i++) m.rod(i === 0 ? "hoseEnd" : "hose", path[i]!, path[i + 1]!, i === 0 ? 0.034 : 0.026, 5);
    }
    m.rod("lever", p(-0.3, 0.82, 0.07), p(-0.33, 0.62, 0.24), 0.018, 6);
  });
  m.scope("pads", () => {
    for (const s of [-1, 1]) {
      const [a, b] = [0.745 * s, 1.11 * s], u0 = Math.min(a, b), u1 = Math.max(a, b);
      box("padBox", -0.055, edgeAt(f.face, 0.9) + 0.03, 0.87, 1.225, u0 - 0.02, u1 + 0.02);
      handOf(m, X).form("pad", oval(u0, u1, 0.845, 1.21, 0.035, 1), -0.105, -0.055);
    }
  });
}

/** Under the front: its floor either side of the coupler, the leading bogie's bay, the plough on its brackets. */
function underside(m: MeshBuilder, X: At, f: Front): void {
  const { e, p, box, form } = handOf(m, X), hw = f.opening.hw, foot = plan(f, FOOT, slant(FOOT)).slice(HOLE);
  m.scope("floor", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < foot.length; i++) {
        const [a, b] = [foot[i]!, foot[i + 1]!];
        if (Math.abs(a[1] - b[1]) + Math.abs(a[0] - b[0]) > 1e-6) m.facets("under", [p(a[0], FOOT, s * a[1]), p(b[0], FOOT, s * b[1]), p(slant(FOOT), FOOT, s * hw)], [0, -1, 0]);
      }
    }
    // the bay's front wall up to the hem, its ceiling, the step down to the kit's floor
    const wall = [FOOT, 0.81, BODY.A].map((y): Pt => [y, plan(f, y, slant(y)).at(-1)![1]]), top = BODY.A, d1 = JOIN - 0.002;
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
    for (let i = 0; i + 1 < wall.length; i++) { const [y0, z0] = wall[i]!, [y1, z1] = wall[i + 1]!; quad(p(slant(y0), y0, -z0), p(slant(y0), y0, z0), p(slant(y1), y1, z1), p(slant(y1), y1, -z1), [-e, 0.2, 0]); }
    const w = BODY.W;
    quad(p(slant(top), top, -w), p(slant(top), top, w), p(d1, top, w), p(d1, top, -w), [0, -1, 0]);
    for (const n of [e, -e]) { const d = d1 - (n === e ? 0.004 : 0); quad(p(d, BODY.B, -w), p(d, BODY.B, w), p(d, top, w), p(d, top, -w), [n, 0, 0]); }
  });
  m.scope("plough", () => {
    form("plough", [[-1.235, 0.6], [-1.245, 0.36], [-1.16, 0.26], [-1.085, 0.18], [1.085, 0.18], [1.16, 0.26], [1.245, 0.36], [1.235, 0.6]], 0.28, 0.325);
    form("plough", [[-1.2, 0.6], [1.2, 0.6], [1.2, 0.7], [-1.2, 0.7]], 0.3, 0.9);
    for (const u of [-1.0, -0.4, 0.4, 1.0]) form("plough", [[u - 0.03, 0.25], [u + 0.03, 0.25], [u + 0.03, 0.6], [u - 0.03, 0.6]], 0.325, 0.62);
    // the guard irons ahead of the leading wheels
    for (const s of [-1, 1]) { box("plough", 0.95, 1.12, 0.12, 0.69, s * 0.7, s * 0.78); }
  });
}

/** The mirrors' inner and outer edge: 1.68 on the photographs, drawn within the 3.1 m loading gauge. */
const MIRROR = [1.43, 1.546] as const;
/** Both mirrors on their stalks, half width w; the crew door on the right with its louvres, handrail and handle. */
function mirrors(m: MeshBuilder, X: At, on: Placer, z: readonly [number, number], mat: string): void {
  m.scope("mirrors", () => {
    for (const s of [1, -1]) {
      const c = (z[0] + z[1]) / 2, x0 = Math.min(X(0.52), X(0.64)), x1 = Math.max(X(0.52), X(0.64)), e = Math.sign(X(0) - X(1)), r = 0.045;
      const ring = [[z[0] + r, 2.44], [z[1] - r, 2.44], [z[1], 2.44 + r], [z[1], 2.9 - r], [z[1] - r, 2.9], [z[0] + r, 2.9], [z[0], 2.9 - r], [z[0], 2.44 + r]].map(([a, y]): [number, number] => [s * a!, y!]);
      m.sweep(mat, "x", ring, x0, ring, x1);
      const xb = e > 0 ? x0 - 0.003 : x1 + 0.003, i = 0.03;
      m.facets("mirrorFace", fan(rect(z[0] + i, z[1] - i, 2.47, 2.87)).map(([a, y]): Vec3 => [xb, y, s * a]), [-e, 0, 0]);
      const arm = (d: number, y: number, to: number): void => { m.rod("rubber", on("side", [d, y], s, -0.01), [X(0.57), y + 0.02, s * c], 0.013, 5); m.rod("rubber", [X(0.57), y + 0.02, s * c], [X(0.57), to, s * c], 0.013, 5); };
      arm(0.4, 3.0, 2.88);
      arm(0.46, 2.33, 2.46);
    }
  });
  m.scope("crew door", () => {
    // on the right the cab's door with its window, the louvres behind it in four groups, the handrail between
    const quad = (mat: string, d0: number, d1: number, y0: number, y1: number): void => { const [a, b, c, d] = [[d0, y0], [d1, y0], [d1, y1], [d0, y1]].map((q) => on("side", q as [number, number], 1, 0.004)); m.facets(mat, [a!, b!, c!, a!, c!, d!], [0, 0, 1]); };
    for (let i = 0; i < 12; i++) { const y = LOUVRE.y[0] + i * 0.033 + Math.floor(i / 3) * 0.028; quad("slot", LOUVRE.d[0], LOUVRE.d[1], y, y + 0.014); }
    const seam = [1.195, 1.41, 1.65, 1.9, 2.11, 3.1];
    for (let i = 0; i + 1 < seam.length; i++) quad("seam", 0.868, 0.88, seam[i]!, seam[i + 1]!);
    quad("seam", 0.88, 1.66, 1.195, 1.207);
    for (const [y0, y1] of [[1.207, 1.9], [1.9, 2.5]] as const) quad("seam", 1.66, 1.672, y0, y1);
    m.rod("handrail", on("side", [1.74, 1.25], 1, 0.05), on("side", [1.74, 2.35], 1, 0.05), 0.014, 6);
    for (const y of [1.27, 2.33]) m.rod("handrail", on("side", [1.74, y], 1, -0.01), on("side", [1.74, y], 1, 0.05), 0.014, 5);
    m.rod("handrail", on("side", [1.5, 1.72], 1, 0.02), on("side", [1.6, 1.72], 1, 0.02), 0.014, 5);
  });
}

/** Loose triangles seen from ahead round (u, v) on the skin. */
const layOn = (m: MeshBuilder, X: At, on: Placer, rows: readonly number[]) => (mat: string, tris: readonly Pt[], u: number, v: number, proud: number): void => {
  const e = Math.sign(X(0) - X(1));
  m.facets(mat, folded(tris.map((p): Pt => [u + p[0], v + p[1]]), rows).map((p) => on("front", [-e * p[0], p[1]], 1, proud)), [e, 0.2, 0]);
};
/** Loose triangles cut at the heights where the skin folds, so none sinks into it. */
function folded(tris: readonly Pt[], rows: readonly number[]): Pt[] {
  let list: Pt[][] = [];
  for (let i = 0; i + 2 < tris.length; i += 3) list.push([tris[i]!, tris[i + 1]!, tris[i + 2]!]);
  for (const y of rows) {
    const next: Pt[][] = [];
    for (const poly of list) for (const up of [1, -1]) {
      const q: Pt[] = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k]!, b = poly[(k + 1) % poly.length]!, f = (a[1] - y) * up, g = (b[1] - y) * up;
        if (f >= 0) q.push(a);
        if ((f > 0 && g < 0) || (f < 0 && g > 0)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), y]);
      }
      if (q.length > 2 && q.some((p) => (p[1] - y) * up > 1e-6)) next.push(q);
    }
    list = next;
  }
  return list.flatMap((q) => fan(q));
}

// ---------------------------------------------------------------------------
// the 592.0

/** The Regionales paint of the 015: heights of the slate band and of the red line, and the foot of the white. */
export const REGIONAL = { sill: 1.107, red: [1.32, 1.53], slate: [1.86, 2.89], dome: 3.165 } as const;
const PANE = { u: [0.43, 1.335], y: [2.195, 3.075] } as const;

export const FRONT_0: Front = {
  face: [[FOOT, 0.19], [BODY.A, 0.12], [1.4, 0], [1.65, 0], [2.04, 0.105], [3.07, 0.235], [3.45, 0.285], [3.53, 0.3], [3.57, 0.325], [3.6, 0.39], [3.64, 0.56], [3.69, 0.82], [3.74, 1.14], [BODY.C, 1.6]],
  half: [[FOOT, 1.385], [BODY.A, 1.405], [1.3, 1.425], [3.0, 1.42], [3.15, 1.41], [3.28, 1.39], [3.38, 1.33], [3.465, 1.17], [3.53, 0.91], [3.57, 0.6], [3.6, 0.28], [3.64, 0]],
  across: [[FOOT, 0.09], [3.15, 0.07], [3.38, 0.06], [3.6, 0.04], [BODY.C, 0]],
  along: [[FOOT, 0.09], [3.15, 0.07], [3.38, 0.05], [3.6, 0.03], [BODY.C, 0]],
  rows: [BODY.A, BODY.Y, 1.2, 1.385, 1.65, 2.04, 3.07, ...ROOF_ROWS([3.28, 3.465])],
  opening: { hw: 0.62, top: 1.385, r: 0.1 },
  fields: [
    { mat: "cabGlass", parts: front(oval(PANE.u[0] + 0.075, PANE.u[1] - 0.075, PANE.y[0] + 0.075, PANE.y[1] - 0.075, 0.07)) },
    { mat: "rubber", parts: front(oval(PANE.u[0] + 0.05, PANE.u[1] - 0.05, PANE.y[0] + 0.05, PANE.y[1] - 0.05, 0.09)) },
    { mat: "frame", parts: front(oval(PANE.u[0], PANE.u[1], PANE.y[0], PANE.y[1], 0.13)) },
    { mat: "cabGlass", parts: front(halfOval(0.185, 2.28, 3.0, 0.08)) },
    { mat: "rubber", parts: front(halfOval(0.235, 2.23, 3.05, 0.11)) },
    // the gangway door's rim and its dark seam
    { mat: "seam", parts: line("front", [[0.352, 1.45], [0.352, 3.02], [0.315, 3.1], [0.25, 3.135], [0, 3.135]], 0.014) },
    { mat: "frame", parts: line("front", [[0.33, 1.45], [0.33, 3.01], [0.3, 3.08], [0.24, 3.113], [0, 3.113]], 0.034) },
    { mat: "seam", parts: front(rect(0, 0.33, 1.438, 1.452)) },
    ...CAB_SIDE,
    { mat: "dome", parts: front(rect(0, 1.6, REGIONAL.dome, 9)) },
    { mat: "roofG", parts: flank(rect(-1, JOIN + 0.1, 3.13, 9)) },
    level("slate", REGIONAL.slate[0], REGIONAL.slate[1]),
    level("red", REGIONAL.red[0], REGIONAL.red[1]),
    level("skirtG", 0, REGIONAL.sill),
  ],
  details: (m, X, on) => {
    const h = handOf(m, X), lay = layOn(m, X, on, FRONT_0.rows), { box, form, flat, p } = h;
    m.scope("lamps", () => {
      // the square units: white alone on the viewer's left, red and white on the right
      for (const [u0, u1, lens] of [[-1.285, -0.98, "lampHead"], [0.665, 0.965, "lampRed"], [0.98, 1.285, "lampHead"]] as const) {
        form("lampRim", oval(u0, u1, 1.455, 1.66, 0.035, 1), -0.055, 0.03);
        flat(lens, fan(oval(u0 + 0.024, u1 - 0.024, 1.479, 1.636, 0.025, 1)), -0.059);
      }
      // the small red lamps on their brackets over them
      for (const s of [-1, 1]) {
        const u = s * 1.13 - 0.02;
        box("frame", -0.02, 0.045, 1.7, 1.73, u - 0.05, u + 0.07);
        box("lampRed", -0.03, 0.02, 1.73, 1.8, u - 0.035, u + 0.035);
      }
      // the twin headlight in its round-ended housing
      form("dome", oval(-0.262, 0.262, 3.25, 3.515, 0.13, 4), 0.19, 0.33);
      flat("recess", fan(oval(-0.232, 0.232, 3.28, 3.485, 0.1, 4)), 0.186);
      for (const s of [-1, 1]) flat("lampHead", disc(s * 0.115, 3.383, 0.083), 0.182);
      // the marker lamps: two square lenses in a pale frame, a red reflector outside
      for (const s of [-1, 1]) {
        form("frame", rect(s * 1.04 - 0.145, s * 1.04 + 0.145, 3.18, 3.355), 0.17, 0.3);
        for (const k of [-1, 1]) flat("marker", fan(rect(s * 1.04 + k * 0.066 - 0.055, s * 1.04 + k * 0.066 + 0.055, 3.21, 3.325)), 0.166);
        box("reflector", 0.215, 0.3, 3.2, 3.265, s * 1.29 - 0.045, s * 1.29 + 0.045);
      }
    });
    m.scope("gangway door", () => {
      // the handrails either side, the step's plate in the door, the Andalucia Expres mark at its foot
      for (const s of [-1, 1]) {
        m.rod("handrail", p(0.06, 2.42, s * 0.385), p(0.15, 3.02, s * 0.385), 0.013, 5);
        for (const y of [2.42, 3.02]) m.rod("handrail", p(y < 2.7 ? 0.06 : 0.15, y, s * 0.385), p(edgeAt(FRONT_0.face, y) + 0.01, y, s * 0.385), 0.013, 5);
      }
      lay("dome", fan([[-0.09, 0.09], [-0.065, 0], [0.065, 0], [0.09, 0.09]]), 0, 1.93, 0.004);
      const q = (a: Pt, b: Pt, c: Pt, d: Pt): Pt[] => [a, b, c, a, c, d];
      lay("green", [
        ...q([0, 0], [0.055, 0], [0.225, 0.3], [0.165, 0.3]), ...q([0.17, 0], [0.225, 0], [0.225, 0.29], [0.17, 0.2]), ...q([0.075, 0.075], [0.17, 0.075], [0.17, 0.12], [0.1, 0.12]),
        ...q([0.255, 0.14], [0.33, 0.0], [0.385, 0.0], [0.31, 0.14]), ...q([0.31, 0.14], [0.33, 0.0], [0.49, 0.0], [0.48, 0.05]), ...q([0.255, 0.14], [0.31, 0.14], [0.4, 0.3], [0.34, 0.3]), ...q([0.34, 0.3], [0.365, 0.25], [0.49, 0.25], [0.49, 0.3]), ...q([0.255, 0.135], [0.46, 0.13], [0.46, 0.175], [0.255, 0.17]),
      ], -0.245, 1.52, 0.004);
    });
    m.scope("numbers", () => {
      const text = (s: string, u: number): void => lay("white", strokeText(s, 0, 0, 0.08, 0.038, 0.015, false, 0.011).map(([a, b]): Pt => [a, b]), u, 1.345, 0.004);
      text("9-592-015-2", -1.36);
      text("VTBD2", 0.82);
    });
    m.scope("horns", () => {
      const bell = (u: number, y0: number, y1: number, r: number): void => {
        const g = (rad: number): Array<[number, number]> => ngon(8, rad, 0, X(-0.1), -h.e * u);
        m.loft("horn", g(r), y0, g(0.022), y1);
        m.cap("horn", g(r), y0, false);
        m.rod("horn", p(-0.1, y1 - 0.03, u), p(0.09, y1 - 0.03, u), 0.022, 5);
      };
      bell(-0.62, 1.64, 1.87, 0.065);
      bell(-0.47, 1.46, 1.87, 0.095);
    });
    m.scope("wipers", () => {
      for (const u of [-0.88, 0.88]) {
        box("rubber", 0.215, 0.27, 3.095, 3.12, u - 0.17, u + 0.17);
        m.rod("rubber", p(0.17, 3.2, u), p(0.3, 3.2, u), 0.02, 6);
        m.rod("rubber", p(0.18, 3.2, u), p(0.11, 2.62, u + 0.1), 0.011, 5);
        m.rod("rubber", on("front", [-h.e * (u + 0.07), 2.85], 1, 0.018), on("front", [-h.e * (u + 0.13), 2.42], 1, 0.018), 0.011, 5);
      }
    });
    mirrors(m, X, on, MIRROR, "mirrorG");
    aerials(m, X, [0.02, -0.42]);
  },
};

/** The radio aerials on the cab's roof. */
function aerials(m: MeshBuilder, X: At, us: readonly number[]): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("aerials", () => { for (const u of us) { const x = X(1.3), z = -e * u; m.prism("rubber", ngon(8, 0.05, 0, x, z), 3.68, 3.8); m.rod("rubber", [x, 3.78, z], [x, 3.95, z], 0.014, 5); } });
}

// ---------------------------------------------------------------------------
// the 592.2

/** The Media Distancia lines of the 239M: orange and purple with white between, the foot of the white. */
export const MD = { sill: 1.109, purple: [1.199, 1.306], orange: [1.369, 1.455] } as const;
const LIP = 3.165;

export const FRONT_2: Front = {
  face: [[FOOT, 0.1], [BODY.A, 0.02], [1.12, -0.02], [1.41, -0.062], [1.6, -0.083], [1.75, -0.08], [1.9, -0.058], [2.02, -0.022], [2.11, 0.035], [2.177, 0.052], [LIP - 0.005, 0.206], [LIP, 0.15], [3.3, 0.172], [3.5, 0.21], [3.56, 0.235], [3.59, 0.29], [3.615, 0.41], [3.66, 0.66], [3.71, 0.95], [BODY.C, 1.6]],
  half: [[FOOT, 1.385], [BODY.A, 1.395], [1.12, 1.4], [1.41, 1.42], [1.64, 1.43], [1.9, 1.425], [2.11, 1.41], [3.1, 1.405], [LIP, 1.4], [3.3, 1.385], [3.45, 1.36], [3.5, 1.34], [3.545, 1.28], [3.565, 1.1], [3.585, 0.75], [3.6, 0.35], [3.64, 0]],
  across: [[FOOT, 0.09], [2.11, 0.06], [3.5, 0.06], [3.6, 0.03], [BODY.C, 0]],
  along: [[FOOT, 0.09], [2.11, 0.08], [3.5, 0.06], [3.6, 0.03], [BODY.C, 0]],
  rows: [BODY.A, BODY.Y, 1.2, 1.41, 1.6, 1.75, 1.9, 2.02, 2.11, 2.177, LIP - 0.005, LIP, ...ROOF_ROWS([3.5, 3.585])],
  lip: LIP,
  opening: { hw: 0.78, top: 1.41, r: 0 },
  fields: [
    // three clear panes in the one black glass, a pale edge round each
    { mat: "cabGlass", parts: front(oval(0.455, 1.28, 2.285, 3.005, 0.06)) },
    { mat: "paneRim", parts: front(oval(0.44, 1.295, 2.27, 3.02, 0.07)) },
    { mat: "cabGlass", parts: front(halfOval(0.228, 2.285, 3.005, 0.06)) },
    { mat: "paneRim", parts: front(halfOval(0.243, 2.27, 3.02, 0.07)) },
    { mat: "cabMask", parts: front([[0, 2.177], [1.372, 2.177], [1.335, LIP], [0, LIP]]) },
    { mat: "hood", parts: front(rect(0, 1.375, 2.1, 2.177)) },
    // the oval lamps in the panel, the headlight and the markers in the hood
    { mat: "smoked", parts: front(oval(0.895, 1.215, 1.497, 1.683, 0.092, 5)) },
    { mat: "lampRim", parts: front(oval(0.87, 1.24, 1.472, 1.708, 0.117, 5)) },
    { mat: "recess", parts: front(halfOval(0.262, 3.275, 3.505, 0.112)) },
    { mat: "hoodRim", parts: front(halfOval(0.28, 3.257, 3.523, 0.13)) },
    { mat: "smoked", parts: front(oval(0.905, 1.14, 3.3, 3.425, 0.06)) },
    { mat: "hoodRim", parts: front(oval(0.885, 1.16, 3.28, 3.445, 0.08)) },
    ...CAB_SIDE,
    { mat: "hood", parts: [convex("front", rect(0, 1.5, LIP - 0.004, 9)), convex("side", rect(-1, 0.85, 3.155, 9))] },
    { mat: "roofG", parts: flank(rect(0.85, JOIN + 0.1, 3.155, 9)) },
    // the panel's white foot over the opening, the lines beside it
    { mat: "white", parts: front(rect(0, 0.78, 1.405, 1.46)) },
    level("orange", MD.orange[0], MD.orange[1]),
    level("purple", MD.purple[0], MD.purple[1]),
    level("skirtG", 0, MD.sill),
  ],
  details: (m, X, on) => {
    const h = handOf(m, X), lay = layOn(m, X, on, FRONT_2.rows);
    m.scope("lamps", () => {
      // a white lamp outward in each oval, the red one inward on the viewer's right
      for (const s of [-1, 1]) lay("lampHead", disc(0, 0, 0.078), s * 1.12, 1.59, 0.004);
      lay("lampRed", disc(0, 0, 0.066), 0.98, 1.59, 0.004);
      lay("lampRed", disc(0, 0, 0.04), -0.98, 1.59, 0.004);
      for (const s of [-1, 1]) lay("lampHead", disc(0, 0, 0.09), s * 0.118, 3.39, 0.004);
    });
    m.scope("marks", () => lay("purple", word446(0.79, 0.115, 0.29, 0.29), -0.385, 1.72, 0.004));
    m.scope("wipers", () => {
      // two arms side by side hanging from under the hood, a blade at their foot
      for (const u of [-0.72, 0.76]) {
        const q = (a: number, y: number, k: number): Vec3 => on("front", [-h.e * a, y], 1, k);
        m.rod("rubber", q(u, 3.12, -0.01), q(u, 3.12, 0.06), 0.03, 7);
        m.rod("rubber", q(u - 0.02, 3.11, 0.045), q(u + 0.4, 2.62, 0.04), 0.011, 5);
        m.rod("rubber", q(u + 0.03, 3.12, 0.045), q(u + 0.44, 2.65, 0.04), 0.011, 5);
        m.rod("rubber", q(u + 0.42, 2.92, 0.02), q(u + 0.42, 2.4, 0.02), 0.012, 5);
      }
    });
    m.scope("cab side marks", () => {
      for (const s of [1, -1]) {
        const back = s * h.e < 0, d0 = 0.72, w = 0.78;
        m.facets("purple", word446(w, 0.125, 0.25, 0.15).map(([a, y]) => on("side", [back ? d0 + a : d0 + w - a, 1.84 + y], s, 0.004)), [0, 0, s]);
      }
    });
    mirrors(m, X, on, MIRROR, "mirrorG");
    aerials(m, X, [0.02]);
  },
};

/** The hood's underside, jutting over the glass. */
function ledge(m: MeshBuilder, X: At, f: Front): void {
  if (f.lip === undefined) return;
  const y1 = f.lip, y0 = f.rows[f.rows.indexOf(y1) - 1]!, a = plan(f, y0, JOIN), b = plan(f, y1, JOIN);
  m.scope("ledge", () => {
    for (const s of [1, -1]) for (let j = 0; j + 1 < a.length; j++) {
      const p = (y: number, q: Pt): Vec3 => [X(q[0]), y, s * q[1]], q = [p(y0, a[j]!), p(y0, a[j + 1]!), p(y1, b[j + 1]!), p(y1, b[j]!)] as const;
      for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] as const) if (size(t) > 1e-7) m.facets("hood", [...t], a[j]![0] < 0.4 ? [0, -1, 0.001 * s] : [0, 0, s]);
    }
  });
}

/** One of the fronts from its tip to the join, X the place of d behind the crease. */
export function draw592Nose(m: MeshBuilder, X: At, f: Front): void {
  m.scope("nose", () => {
    const s = skin(f), on = placer(X, s);
    m.scope("skin", () => painted(m, X, s, f.fields, "white"));
    ledge(m, X, f);
    coupler(m, X, f);
    underside(m, X, f);
    f.details(m, X, on);
  });
}
