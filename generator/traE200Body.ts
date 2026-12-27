// The cabs' straight sides and the machine room of Taiwan Railway's E200, E300 and E400 (traE200.ts): the doors
// in their recesses between long handrails, the raked side windows, the emblem and the stencilled number, the
// plain panels between three upright seams and the gutters either side of the open roof well.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./cabNose.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { along, at, CAB, CAB_BACK, CROWN, DOOR, FOOT, GUTTER, JOIN, LEDGE, LINE, quad, ROOF_EDGE, ROOM, SEAMS, SHOULDER, SIDE_WINDOW, SILL, TIP, type GeClass } from "./traE200Shape.ts";

const NOSE_BACK = TIP - JOIN;
const paintAt = (y: number): string => (y > ROOF_EDGE ? "roofTan" : y > LINE.belt || (y > LINE.cream && y < LINE.thin) ? "cream" : "orange");
/** The heights a wall is cut at: its section's knees and the paint's edges. */
const levels = (sec: readonly Pt[], y0: number, y1: number): number[] => [...new Set([y0, y1, LINE.cream, LINE.thin, LINE.belt, ...sec.map((p) => p[0])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);

/** A strip of wall on side s from x0 to x1 between two heights, painted by height; `x0At` leans its near edge. */
function wall(m: MeshBuilder, s: number, sec: readonly Pt[], y0: number, y1: number, x0: (y: number) => number, x1: number, inset = 0): void {
  const ys = levels(sec, y0, y1);
  for (let i = 1; i < ys.length; i++) {
    const a = ys[i - 1]!, b = ys[i]!, wa = s * (at(sec, a) - inset), wb = s * (at(sec, b) - inset);
    m.facets(paintAt((a + b) / 2), quad([x0(a), a, wa], [x1, a, wa], [x1, b, wb], [x0(b), b, wb]), [0, b > SHOULDER ? 1 : 0, s]);
  }
}
/** The cab roof rounds down at its rear edge. */
const rearEdge = (y: number): number => CAB_BACK + Math.max(0, y - SHOULDER) * 0.45;

/** One cab from its rear wall to the nose surface. */
function cab(m: MeshBuilder, e: number): void {
  const front = e * NOSE_BACK, X = (v: number) => (): number => e * v;
  const [d0, d1] = DOOR.x;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right wall" : "left wall", () => {
    // behind the door, over it, ahead of it, and the roof
    wall(m, s, CAB, SILL, DOOR.y[1], X(CAB_BACK), e * d0);
    wall(m, s, CAB, LEDGE, DOOR.y[1], X(d1), front);
    wall(m, s, CAB, DOOR.y[1], CROWN, (y) => e * rearEdge(y), front);
    // the skirt band, stepped up behind the nose
    const w = s * CAB[0]![1];
    const step: Pt[] = [[d1, SILL], [6.55, SILL], [6.61, 1.29], [6.66, 1.225], [6.71, FOOT], [NOSE_BACK, FOOT]];
    m.scope("skirt", () => {
      for (let i = 1; i < step.length; i++) {
        const [a, b] = [step[i - 1]!, step[i]!];
        m.facets("orange", quad([e * a[0], a[1], w], [e * b[0], b[1], w], [e * b[0], LEDGE, w], [e * a[0], LEDGE, w]), [0, 0, s]);
        m.facets("under", quad([e * a[0], a[1], w], [e * b[0], b[1], w], [e * b[0], b[1], 0], [e * a[0], a[1], 0]), [-e * (b[0] - a[0] < 0.2 ? 0.6 : 0), -1, 0]);
      }
    });
    // the door's recess: its sheet, its two cheeks, its lintel
    m.scope("recess", () => {
      const z = s * DOOR.z, ys = levels(CAB, DOOR.y[0], DOOR.y[1]);
      for (let i = 1; i < ys.length; i++) {
        const a = ys[i - 1]!, b = ys[i]!, mat = paintAt((a + b) / 2);
        const za = s * Math.min(DOOR.z, at(CAB, a) - 0.03), zb = s * Math.min(DOOR.z, at(CAB, b) - 0.03);
        m.facets(mat, quad([e * d0, a, za], [e * d1, a, za], [e * d1, b, zb], [e * d0, b, zb]), [0, 0, s]);
        for (const [x, n] of [[d0, 1], [d1, -1]] as const) m.facets(mat, quad([e * x, a, za], [e * x, a, s * at(CAB, a)], [e * x, b, s * at(CAB, b)], [e * x, b, zb]), [e * n, 0, 0]);
      }
      const y = DOOR.y[1], w1 = at(CAB, y);
      m.facets("cream", quad([e * d0, y, s * (w1 - 0.03)], [e * d1, y, s * (w1 - 0.03)], [e * d1, y, s * w1], [e * d0, y, s * w1]), [0, -1, 0]);
      m.facets("under", quad([e * d0, SILL, z], [e * d1, SILL, z], [e * d1, SILL, 0], [e * d0, SILL, 0]), [0, -1, 0]);
    });
  });
  // the crown, and the rear wall over the well
  m.scope("crown", () => m.cap("roofTan", [[e * rearEdge(CROWN), -e * CAB[8]![1]], [front, -e * CAB[8]![1]], [front, e * CAB[8]![1]], [e * rearEdge(CROWN), e * CAB[8]![1]]], CROWN));
  m.scope("rear wall", () => {
    const ys = levels(CAB, GUTTER.deck - 0.02, CROWN).filter((y) => y !== LINE.belt);
    for (let i = 1; i < ys.length; i++) {
      const a = ys[i - 1]!, b = ys[i]!, wa = at(CAB, a), wb = at(CAB, b);
      m.facets("roofTan", quad([e * rearEdge(a), a, -wa], [e * rearEdge(a), a, wa], [e * rearEdge(b), b, wb], [e * rearEdge(b), b, -wb]), [-e, 0.3, 0]);
    }
    // the cab stands a finger proud of the machine room
    for (const s of [-1, 1]) {
      const y = levels(CAB, LEDGE, GUTTER.deck);
      for (let i = 1; i < y.length; i++) {
        const a = y[i - 1]!, b = y[i]!;
        m.facets(paintAt((a + b) / 2), quad([e * CAB_BACK, a, s * 1.36], [e * CAB_BACK, a, s * at(CAB, a)], [e * CAB_BACK, b, s * at(CAB, b)], [e * CAB_BACK, b, s * 1.36]), [-e, 0, 0]);
      }
    }
  });
}

function machineRoom(m: MeshBuilder): void {
  const X = CAB_BACK + 0.02, w = CAB[0]![1];
  for (const s of [-1, 1]) m.scope(s > 0 ? "right wall" : "left wall", () => {
    m.facets("orange", quad([-CAB_BACK, SILL, s * w], [CAB_BACK, SILL, s * w], [CAB_BACK, LEDGE, s * w], [-CAB_BACK, LEDGE, s * w]), [0, 0, s]);
    m.facets("orange", quad([-X, LEDGE, s * w], [X, LEDGE, s * w], [X, LEDGE, s * 1.4], [-X, LEDGE, s * 1.4]), [0, 1, 0]);
    m.scope("panels", () => wall(m, s, ROOM, LEDGE, ROOM[2]![0], () => -X, X));
    // the gutter: out over the panels, its rounded top, and down into the well
    m.scope("gutter", () => {
      const { y, hw, inner, deck } = GUTTER, top = ROOM[2]![0];
      const G = X + 0.05, q: Pt[] = [[top, 1.38], [top, hw + 0.012], [y - 0.02, hw], [y, hw - 0.03], [y, inner + 0.02], [deck, inner]];
      const n: Vec3[] = [[0, -1, 0], [0, 0.1, s], [0, 1, s], [0, 1, 0], [0, 0, -s]];
      for (let i = 1; i < q.length; i++) m.facets("cream", quad([-G, q[i - 1]![0], s * q[i - 1]![1]], [G, q[i - 1]![0], s * q[i - 1]![1]], [G, q[i]![0], s * q[i]![1]], [-G, q[i]![0], s * q[i]![1]]), n[i - 1]!);
    });
  });
  const inner = GUTTER.inner;
  m.scope("well", () => m.cap("roofTan", [[-X - 0.02, inner], [X + 0.02, inner], [X + 0.02, -inner], [-X - 0.02, -inner]], GUTTER.deck));
  m.scope("floor", () => m.cap("under", [[-DOOR.x[0], w], [DOOR.x[0], w], [DOOR.x[0], -w], [-DOOR.x[0], -w]], SILL, false));
}

// --- what lies on the sides -------------------------------------------------------------

/** The railway's emblem, traced on E213 (photo-tra-e213-title.jpg): a rail's section in an open ring, as convex pieces of radius 1. */
const EMBLEM: ReadonlyArray<readonly Pt[]> = (() => {
  const out: Pt[][] = [], r = 0.8, seg = 5;
  const ring = (a0: number, a1: number): void => {
    for (let i = 0; i < seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg, b = a0 + ((a1 - a0) * (i + 1)) / seg;
      out.push([[Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)], [r * Math.cos(b), r * Math.sin(b)], [r * Math.cos(a), r * Math.sin(a)]]);
    }
  };
  const lo = Math.asin(0.28), gap = Math.asin(0.09);
  ring(lo, Math.PI / 2 - gap);
  ring(Math.PI / 2 + gap, Math.PI - lo);
  ring(Math.PI + Math.asin(0.25), 1.5 * Math.PI);
  ring(1.5 * Math.PI, 2 * Math.PI - Math.asin(0.25));
  out.push([[-0.995, 0.1], [0.995, 0.1], [0.96, 0.28], [-0.96, 0.28]]);
  out.push([[-0.968, -0.25], [0.968, -0.25], [0.998, -0.065], [-0.998, -0.065]]);
  out.push([[-0.09, -0.065], [0.09, -0.065], [0.09, 0.1], [-0.09, 0.1]]);
  out.push([[-0.09, 0.28], [0.09, 0.28], [0.09, 0.4], [-0.09, 0.4]]);
  out.push([[-0.09, 0.4], [0.09, 0.4], [0.32, 0.53], [0.33, 0.7], [0.25, 0.75], [-0.25, 0.75], [-0.33, 0.7], [-0.32, 0.53]]);
  out.push([[-0.12, -0.34], [-0.09, -0.25], [0.09, -0.25], [0.12, -0.34]]);
  out.push([[-0.28, -0.45], [-0.12, -0.34], [0.12, -0.34], [0.28, -0.45]]);
  out.push([[-0.54, -0.63], [-0.54, -0.54], [-0.28, -0.45], [0.28, -0.45], [0.54, -0.54], [0.54, -0.63]]);
  return out;
})();
/** The boxed words for the front and the rear end (Chinese, qian duan and hou duan), as strokes on a square of 1. E218 carries "rear" on the cab modelled in front, the one with the folded pantograph. */
const END_WORDS: Record<string, ReadonlyArray<readonly [number, number, number, number]>> = {
  front: [[0.05, 0.75, 0.95, 0.75], [0.3, 0.95, 0.36, 0.77], [0.7, 0.95, 0.62, 0.77], [0.14, 0.05, 0.14, 0.6], [0.14, 0.6, 0.48, 0.6], [0.48, 0.05, 0.48, 0.6], [0.68, 0.2, 0.68, 0.6], [0.88, 0.05, 0.88, 0.62]],
  rear: [[0.05, 0.65, 0.3, 0.95], [0.05, 0.4, 0.3, 0.65], [0.18, 0.05, 0.18, 0.5], [0.45, 0.72, 0.62, 0.95], [0.45, 0.72, 0.8, 0.68], [0.6, 0.52, 0.85, 0.82], [0.6, 0.5, 0.95, 0.5], [0.45, 0.05, 0.85, 0.42], [0.55, 0.3, 0.95, 0.05]],
  end: [[0.03, 0.72, 0.36, 0.72], [0.2, 0.72, 0.2, 0.95], [0.68, 0.7, 0.68, 0.97], [0.47, 0.7, 0.92, 0.7], [0.42, 0.55, 0.97, 0.55], [0.47, 0.05, 0.47, 0.42], [0.47, 0.42, 0.92, 0.42], [0.92, 0.05, 0.92, 0.42], [0.7, 0.08, 0.7, 0.42]],
};
const bar = ([u0, v0, u1, v1]: readonly [number, number, number, number], h: number, w: number): Ring => {
  const [a, b, c, d] = [u0 * h, v0 * h, u1 * h, v1 * h], l = Math.hypot(c - a, d - b), [nx, ny] = [(-(d - b) / l) * w, ((c - a) / l) * w];
  return [[a - nx, b - ny], [c - nx, d - ny], [c + nx, d + ny], [a + nx, b + ny]];
};
/** The stencilled figures; the 1 is a plain bar. */
const STENCIL = { width: 0.7, weight: 0.19, gap: 0.36 };

function cabSide(m: MeshBuilder, s: number, e: number, g: GeClass): void {
  const n: Vec3 = [0, 0, s];
  const place = (sec: readonly Pt[], inset = 0): Place => (x, y, d) => [x, y, s * (at(sec, y) - inset + d)];
  const on = place(CAB), leaf: Place = (x, y, d) => [x, y, s * (Math.min(DOOR.z, at(CAB, y) - 0.03) + d)];
  const r4 = (a: number, b: number, y0: number, y1: number): Ring => { const [x0, x1] = along(e, a, b); return rect(x0, y0, x1, y1); };
  const poly = (q: readonly Pt[]): Ring => { const r = q.map(([x, y]): [number, number] => [e * x, y]); return e > 0 ? r : r.reverse(); };
  // u to the reader's right
  const read: Place = (u, y, d) => on(s * u, y, d);
  m.scope("side window", () => {
    const w = SIDE_WINDOW, [y0, y1] = w.y, slope = (y: number): number => w.foot + ((w.top - w.foot) * (y - y0)) / (y1 - y0);
    if (g.window === "renewed") {
      const f = 0.022, mid = 6.49;
      m.scope("frame", () => surfacePanel(m, "frameWhite", on, n, poly([[w.rear, y0], [w.foot, y0], [w.top, y1], [w.rear, y1]]), -0.01, 0.008));
      m.scope("panes", () => {
        surfacePanel(m, "sideGlass", on, n, poly([[w.rear + f, y0 + f], [mid - f / 2, y0 + f], [mid - f / 2, y1 - f], [w.rear + f, y1 - f]]), 0, 0.012);
        surfacePanel(m, "sideGlass", on, n, poly([[mid + f / 2, y0 + f], [slope(y0 + f) - f, y0 + f], [slope(y1 - f) - f, y1 - f], [mid + f / 2, y1 - f]]), 0, 0.012);
      });
    } else {
      // the first windows: the sliding pane in its dark frame, a post, the rounded quarter light
      const mid = 6.53;
      m.scope("frame", () => surfacePanel(m, "frameWhite", on, n, poly([[w.rear, y0 - 0.005], [mid, y0 - 0.005], [mid, y1 + 0.01], [w.rear, y1 + 0.01]]), -0.01, 0.01));
      m.scope("pane", () => surfacePanel(m, "sideGlass", on, n, poly([[w.rear + 0.04, y0 + 0.02], [mid - 0.05, y0 + 0.02], [mid - 0.05, y1 - 0.015], [w.rear + 0.04, y1 - 0.015]]), 0, 0.014));
      m.scope("pane's rail", () => surfacePanel(m, "frameWhite", on, n, poly([[6.265, y0 + 0.02], [6.29, y0 + 0.02], [6.29, y1 - 0.015], [6.265, y1 - 0.015]]), 0.01, 0.02));
      const light = (g0: number): Pt[] => {
        const c: Array<readonly [number, number, number]> = [[6.6, y0 + 0.02, 0.07], [slope(y0) - 0.05, y0 + 0.02, 0.07], [slope(y1) - 0.06, y1, 0.08], [6.62, y1, 0.07]];
        const out: Pt[] = [];
        c.forEach(([x, y, r], i) => {
          const p = c[(i + 3) % 4]!, q = c[(i + 1) % 4]!, lp = Math.hypot(p[0] - x, p[1] - y), lq = Math.hypot(q[0] - x, q[1] - y);
          const a: Pt = [x + ((p[0] - x) / lp) * r, y + ((p[1] - y) / lp) * r], b: Pt = [x + ((q[0] - x) / lq) * r, y + ((q[1] - y) / lq) * r];
          for (const t of [0.05, 0.5, 0.95]) out.push([(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * x + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * y + t * t * b[1]]);
        });
        const cx = 6.8, cy = (y0 + y1) / 2;
        return out.map(([x, y]): Pt => [x + Math.sign(cx - x) * g0, y + Math.sign(cy - y) * g0]);
      };
      m.scope("quarter light", () => {
        surfacePanel(m, "rubber", on, n, poly(light(0)), -0.01, 0.008);
        surfaceDecal(m, "sideGlass", on, n, [poly(light(0.02))], 0.012);
      });
    }
    block(m, "rubber", ...along(e, 6.05, 6.52), 2.752, 2.782, ...side(s, 1.46, 1.545));
  });
  // the window panel's own sheet, a hairline joint
  m.scope("window sheet", () => surfaceDecal(m, "creamDark", on, n, [r4(6.03, 6.036, 2.75, 3.43), poly([[7.165, 2.75], [7.172, 2.75], [6.935, 3.43], [6.928, 3.43]]), r4(6.036, 6.928, 3.424, 3.43)], 0.003));
  m.scope("door", () => {
    const [a, b] = DOOR.leaf, line = (x: Pt[], t: number): Ring[] => x.map((p, i): Ring => { const q = x[(i + 1) % x.length]!; return bar([p[0], p[1], q[0], q[1]], 1, t); }).map((q) => q.map(([x0, y]): [number, number] => [e * x0, y])).map((q) => (e > 0 ? q : q.reverse()));
    const joint = roundRect(a, b, 1.72, 3.285, 0.11, 2) as Pt[];
    // the joint in the paint of each band, a shade darker
    surfaceDecal(m, "seam", leaf, n, line(joint, 0.0035), 0.003);
    const [wa, wb] = along(e, ...DOOR.window);
    m.scope("window rubber", () => surfacePanel(m, "rubber", leaf, n, roundRect(wa, wb, DOOR.sill, DOOR.head, 0.075, 2), -0.01, 0.009));
    m.scope("window", () => surfaceDecal(m, "sideGlass", leaf, n, [roundRect(wa + 0.025, wb - 0.025, DOOR.sill + 0.025, DOOR.head - 0.025, 0.055, 2)], 0.013));
    surfacePanel(m, "notice", leaf, n, r4(5.565, 5.685, 2.295, 2.5), -0.005, 0.004);
    surfaceDecal(m, "seam", leaf, n, [r4(5.595, 5.655, 2.42, 2.432), r4(5.58, 5.67, 2.31, 2.32)], 0.006);
    m.rod("orangeDark", leaf(e * 5.42, 2.5, 0.03), leaf(e * 5.53, 2.5, 0.03), 0.013, 5);
    // the foot plate's box
    const z = side(s, 1.36, 1.462);
    block(m, "orange", ...along(e, 5.4, 5.84), 1.33, 1.43, ...z);
    surfaceDecal(m, "orangeDark", leaf, n, [r4(5.4, 5.84, 1.43, 1.565)], 0.003);
  });
  m.scope("handrails", () => {
    for (const x of [5.325, 5.94]) {
      const z = 1.525, q: Vec3[] = [[e * x, 3.27, s * 1.4], [e * x, 3.25, s * 1.5], [e * x, 1.38, s * z], [e * x, 1.365, s * 1.42]];
      for (let i = 1; i < 4; i++) m.rod("orangeDark", q[i - 1]!, q[i]!, 0.0155, 3, i !== 2);
    }
  });
  m.scope("emblem", () => surfaceDecal(m, "white", read, n, EMBLEM.map((p) => p.map(([u, v]): [number, number] => [s * e * 6.59 + 0.203 * u, 2.137 + 0.203 * v])), 0.004));
  m.scope("number", () => {
    const h = 0.142, word = g.number.replaceAll("1", "I"), w = wordWidth(word, h, STENCIL);
    m.facets("white", letters(word, s * e * 6.585 - w / 2, 1.665, h, false, STENCIL).map(([u, y]) => read(u, y, 0.004)), n);
  });
  m.scope("end word", () => {
    const c = s * e * 7.1, h = 0.075, y = 1.232;
    const word = (key: string, u: number): Ring[] => END_WORDS[key]!.map((k) => bar(k, h, 0.0035).map(([a, b]): [number, number] => [u + a, y + b]));
    const t = 0.005, [u0, u1, v0, v1] = [c - 0.098, c + 0.098, 1.212, 1.328];
    surfaceDecal(m, "white", read, n, [rect(u0, v0, u1, v0 + t), rect(u0, v1 - t, u1, v1), rect(u0, v0 + t, u0 + t, v1 - t), rect(u1 - t, v0 + t, u1, v1 - t), ...word(e > 0 ? "rear" : "front", c - 0.083), ...word("end", c + 0.008)], 0.004);
  });

}

function roomSide(m: MeshBuilder, s: number): void {
  const n: Vec3 = [0, 0, s], on: Place = (x, y, d) => [x, y, s * (at(ROOM, y) + d)], t = 0.004;
  // three cover strips and the hairlines round the panels
  const y0 = LEDGE + 0.004, y1 = ROOM[2]![0] - 0.02;
  m.scope("seams", () => {
    const up = (x: number): Ring[] => [rect(x - t, y0, x + t, 2.75), rect(x - t, 2.75, x + t, y1)];
    surfaceDecal(m, "seam", on, n, SEAMS.flatMap(([a, b]) => [...up(a), ...up(b)]), 0.004);
    for (const [a, b] of [[SEAMS[0]![0], SEAMS[1]![1]], [SEAMS[1]![0], SEAMS[2]![1]]] as const) surfaceDecal(m, "seam", on, n, [rect(b + t, y1 - 0.008, a - t, y1), rect(b + t, y0, a - t, y0 + 0.007)], 0.004);
  });
  m.scope("brackets", () => { for (const x of [-4.53, 4.53]) block(m, "orange", x - 0.09, x + 0.09, 1.265, SILL + 0.01, ...side(s, 1.43, 1.5)); });
  // a clasp at each strip's head, on the gutter
  m.scope("clasps", () => { surfaceDecal(m, "creamDark", (x, y, d) => [x, y, s * (GUTTER.hw + 0.012 + d)], n, SEAMS.map(([a, b]) => rect((a + b) / 2 - 0.05, 3.43, (a + b) / 2 + 0.05, 3.475)), 0.004); });
}

/** The body between the two noses. */
export function traE200Body(m: MeshBuilder, g: GeClass): void {
  m.scope("machine room", () => machineRoom(m));
  for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => cab(m, e));
  m.scope("sides", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      roomSide(m, s);
      for (const e of [1, -1]) m.scope(e > 0 ? "cab front" : "cab rear", () => cabSide(m, s, e, g));
    });
  });
}

