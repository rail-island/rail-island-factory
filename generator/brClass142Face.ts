// The cab end of the British Rail Class 142 "Pacer" (brClass142.ts): the Leyland National bus
// front on the cab nose surface (cabNose.ts) - the visor over the windscreens with its black
// field and the destination, the black panel with three framed panes, the wide lamp housings,
// the slotted grille, the bumper with its tucked foot - and under it the deep black plough with
// the centre coupler. No buffers. No `node:` imports.
//
// Measured in assets/br-class-142/ through cameras fitted to the saloon windows (1.42 m bays;
// residuals about 2 px): 142075 at Treforest (165 px/m at the face), checked on 142080, 142096
// and 142007. Heights over the rail: foot 0.98, bumper's kink 1.19 and ledge 1.41, black panel
// 1.96 to 3.02, visor from 3.09 to the roof at 3.65; plough 0.27 to 0.93, 2.24 m wide.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./csdCoachParts.ts";
import { block } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery } from "./cabNose.ts";

/** The body's foot, the eave (the visor's lip and the roof's start) and the crown. */
export const C142_BOTTOM = 0.98;
export const C142_EAVE = 3.1;
export const C142_CROWN = 3.65;
/** The bumper's ledge, running on along the sides as a rubbing strip. */
export const C142_LEDGE = 1.41;

/** The body's half width by height: tucked in at the foot, leaning in to the eave, the roof's arc. */
export const C142_HALF: Pt[] = [
  [C142_BOTTOM, 1.21], [1.19, 1.37], [C142_LEDGE, 1.38], [2.2, 1.375], [2.96, 1.352], [C142_EAVE, 1.345],
  [3.24, 1.285], [3.38, 1.2], [3.47, 1.11], [3.53, 0.99], [3.58, 0.78], [3.625, 0.42], [C142_CROWN, 0],
];

/** Where the nose meets the body, back from the face. */
export const C142_JOIN = 0.32;
/** The face: the bumper 40 mm proud of the panel over it, the windscreens leaning back, the visor's lip standing out again. */
export const C142_PROFILE: Pt[] = [
  [C142_BOTTOM, 0.15], [1.19, 0.015], [1.24, 0], [1.4, 0], [1.42, 0.04], [1.95, 0.05], [3.065, 0.135], [3.095, 0.075],
  [3.2, 0.085], [3.4, 0.115], [3.53, 0.145], [3.58, 0.17], [3.625, 0.22], [C142_CROWN, C142_JOIN],
];
export const C142_CORNER: Pt[] = [[C142_BOTTOM, 0.17], [3.1, 0.17], [3.4, 0.14], [C142_CROWN, 0.04]];
export const C142_ROWS = [C142_BOTTOM, 1.19, 1.24, 1.4, 1.42, 1.95, 2.5, 3.065, 3.095, 3.24, 3.38, 3.47, 3.53, 3.58, 3.625, C142_CROWN];

/** How a livery paints the cab end. */
export interface C142FacePaint {
  /** The visor round its black field, back to the body. */
  visor: string;
  /** The visor's field. */
  field: string;
  /** The black window panel runs round the corners to the body (West Yorkshire Metro), else it ends inside them. */
  wrap: boolean;
  /** The line under the visor's lip. */
  lip: string;
  /** Three round lamps a housing (as built), or the later head lamp beside a cluster of diodes. */
  lamps: "round" | "cluster";
  /** The grille's slots: open black ones, or painted over. */
  slots: string;
  /** As built: a black lamp bracket and the data panel on the bumper. */
  early: boolean;
  /** The destination on lit dots, on a printed blind when `early` (none: a blank blind). */
  destination: string;
  /** The running number, digits only. */
  number: string;
}

const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;

/** The black panel round the windscreens. */
const PANEL = { hw: 1.2, y0: 1.955, y1: 3.03 };
/** The panes: the outer ones between `a` and `b`, the centre one +-`c`. */
const PANE = { a: 0.575, b: 1.12, c: 0.265, y0: 2.035, y1: 2.93, r: 0.05 };
/** The three panes' edges, from the viewer's left. */
const PANES: Pt[] = [[-PANE.b, -PANE.a], [-PANE.c, PANE.c], [PANE.a, PANE.b]];
/** The cream desk seen through the panes' feet. */
const DESK = 2.17;
/** The visor's black field from its middle to the right, by height: the half width. */
const FIELD: Pt[] = [[3.15, 1.19], [3.18, 1.205], [3.25, 1.175], [3.38, 1.105], [3.45, 1.05], [3.5, 0.96], [3.53, 0.8], [3.565, 0.5], [3.59, 0]];
const BLIND = { x: 0.2, y: 3.36, hw: 0.29, hh: 0.105 };
const LAMP = { x: 0.935, y: 1.695, hw: 0.265, hh: 0.125 };

function fieldHalf(y: number): number {
  if (y < FIELD[0]![0]) return -1;
  for (let i = 1; i < FIELD.length; i++) {
    const [ya, wa] = FIELD[i - 1]!;
    const [yb, wb] = FIELD[i]!;
    if (y <= yb) return wa + ((y - ya) / (yb - ya)) * (wb - wa);
  }
  return -1;
}

function layers(p: C142FacePaint): NoseLayer[] {
  const out: NoseLayer[] = [
    { mat: p.visor, name: "visor", inside: (q) => q.y >= 3.095 },
    { mat: p.lip, name: "lip line", where: { y: [3.06, 3.1] }, inside: (q) => q.y >= 3.066 && q.y < 3.095 },
    { mat: p.field, name: "visor field", where: { face: true, y: [3.1, 3.62] }, inside: (q) => onFace(q) && Math.abs(q.lat) <= fieldHalf(q.y) },
  ];
  if (p.wrap) out.push({ mat: "panelBlack", name: "window panel", where: { y: [1.9, 3.07] }, inside: (q) => q.y >= 1.94 && q.y < 3.066 });
  else out.push({ mat: "panelBlack", name: "window panel", where: { face: true, y: [1.9, 3.07] }, inside: (q) => onFace(q) && inRoundRect(q.lat, q.y, 0, (PANEL.y0 + PANEL.y1) / 2, PANEL.hw, (PANEL.y1 - PANEL.y0) / 2, 0.04) });
  PANES.forEach((e, i) => {
    const [a, b] = [e[0], e[1]];
    const inPane = (q: NoseQuery): boolean => onFace(q) && inRoundRect(q.lat, q.y, (a + b) / 2, (PANE.y0 + PANE.y1) / 2, (b - a) / 2, (PANE.y1 - PANE.y0) / 2, PANE.r);
    out.push({ mat: "screenGlass", name: `pane ${i + 1}`, where: { face: true, y: [2, 2.95] }, inside: inPane });
    out.push({ mat: "deskCream", name: `desk ${i + 1}`, where: { face: true, y: [2, 2.95] }, inside: (q) => q.y < DESK && inPane(q) });
  });
  return out;
}

/** A rectangle's outline with corners of radius `r`, `n` steps each, counter-clockwise about (0, 0). */
function roundRect(hw: number, hh: number, r: number, n = 2): Pt[] {
  const out: Pt[] = [];
  for (let k = 0; k < 4; k++) {
    const cx = (k === 0 || k === 3 ? 1 : -1) * (hw - r);
    const cy = (k < 2 ? 1 : -1) * (hh - r);
    for (let i = 0; i <= n; i++) {
      const a = ((k + i / n) * Math.PI) / 2;
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return out;
}

const circle = (r: number, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/** A raised frame on the skin about (x, y): from the outline `outer` to `inner` (equal lengths), standing `proud`. */
function frame(n: CabNose, mat: string, x: number, y: number, outer: Pt[], inner: Pt[], proud: number): void {
  const m = n.m;
  const at = (q: Pt, h: number): Vec3 => {
    const u = n.uAt(x + q[0], y + q[1]);
    const c = n.at(u, y + q[1]).p;
    const v = n.normal(u, y + q[1]);
    return [c[0] + v[0] * h, c[1] + v[1] * h, c[2] + v[2] * h];
  };
  const e = n.s.e;
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const [oa, ob, ia, ib] = [outer[i]!, outer[j]!, inner[i]!, inner[j]!];
    const [A, B, C, D] = [at(oa, proud), at(ob, proud), at(ib, proud), at(ia, proud)];
    m.facets(mat, [A, B, C, A, C, D], [e, 0, 0]);
    const [a0, b0, c0, d0] = [at(oa, -0.004), at(ob, -0.004), at(ib, -0.004), at(ia, -0.004)];
    const mid: Pt = [(oa[0] + ob[0]) / 2, (oa[1] + ob[1]) / 2];
    // across the face the model's z runs against the viewer's right
    m.facets(mat, [A, B, b0, A, b0, a0], [0, mid[1], -e * mid[0]]);
    m.facets(mat, [D, C, c0, D, c0, d0], [0, -mid[1], e * mid[0]]);
  }
}

/** A straight bar on the face from a to b, `t` its half width, `proud` off the skin. */
function bar(n: CabNose, mat: string, a: Pt, b: Pt, t: number, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [((b[1] - a[1]) / l) * t, (-(b[0] - a[0]) / l) * t];
  n.decal(mat, [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] - ox, a[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]], proud);
}

/** One lamp housing on the viewer's side `s`: its lamps from the outside in. */
function lampUnit(n: CabNose, s: number, kind: "round" | "cluster"): void {
  const m = n.m;
  m.scope("housing", () => n.plate("lampHousing", s * LAMP.x, LAMP.y, roundRect(LAMP.hw, LAMP.hh, 0.045), 0.02, 0.05));
  const lens = (mat: string, d: number, r: number, proud: number): void => n.plate(mat, s * d, LAMP.y, circle(r), proud, 0.012);
  if (kind === "round") {
    m.scope("marker", () => n.plate("marker", s * 1.115, LAMP.y, roundRect(0.04, 0.062, 0.015, 1), 0.026, 0.01));
    m.scope("head", () => { lens("frame", 0.96, 0.077, 0.026); lens("lampWhite", 0.96, 0.066, 0.031); });
    m.scope("tail", () => lens("lampRed", 0.775, 0.073, 0.028));
    return;
  }
  m.scope("head", () => { lens("frame", 0.975, 0.092, 0.026); lens("lampWhite", 0.975, 0.08, 0.031); });
  m.scope("cluster", () => lens("marker", 0.785, 0.074, 0.026));
  // the cluster's red diodes under their clear lens, lit at the rear of the train
  m.scope("tail", () => lens("ledLens", 0.785, 0.05, 0.031));
}

/** Draws the cab end at +X, the face's tip plane at model x `xTip`, the coupler's head at `xHead`. */
export function cabEnd142(m: MeshBuilder, p: C142FacePaint, xTip: number, xHead: number): void {
  const n = new CabNose(m, {
    e: 1, xTip, dJoin: C142_JOIN, dSide: 0.24, profile: C142_PROFILE, half: C142_HALF, corner: C142_CORNER, bulge: 0.02,
    rows: C142_ROWS, base: "cabYellow", layers: layers(p), cols: [5, 4, 1, 1], tolerance: 0.014, capTop: p.visor, capBottom: "black",
  });
  m.scope("skin", () => n.draw());
  m.scope("window frames", () => {
    PANES.forEach((e, i) => m.scope(`frame ${i + 1}`, () => {
      const hw = (e[1] - e[0]) / 2;
      const hh = (PANE.y1 - PANE.y0) / 2;
      frame(n, "frameBlack", (e[0] + e[1]) / 2, (PANE.y0 + PANE.y1) / 2, roundRect(hw + 0.042, hh + 0.042, 0.065), roundRect(hw - 0.004, hh - 0.004, PANE.r), 0.026);
    }));
  });
  m.scope("destination", () => {
    m.scope("rim", () => frame(n, "frameBlack", BLIND.x, BLIND.y, roundRect(BLIND.hw, BLIND.hh, 0.045), roundRect(BLIND.hw - 0.03, BLIND.hh - 0.025, 0.03), 0.014));
    m.scope("blind", () => n.plate(p.destination && !p.early ? "blindGlass" : "blindWhite", BLIND.x, BLIND.y, roundRect(BLIND.hw - 0.028, BLIND.hh - 0.023, 0.03, 1), 0.007, 0.006));
    if (p.destination)
      m.scope("name", () => {
        const w = Math.min(0.05, (2 * BLIND.hw - 0.12) / (p.destination.length * 1.25));
        n.decal(p.early ? "blindInk" : "blindText", strokeText(p.destination, BLIND.x - strokeWidth(p.destination, w, w * 0.25) / 2, BLIND.y - 0.04, 0.085, w, w * 0.25, false, 0.011), 0.012);
      });
  });
  m.scope("lamps", () => { for (const s of [-1, 1]) m.scope(s < 0 ? "left" : "right", () => lampUnit(n, s, p.lamps)); });
  m.scope("grille", () => {
    for (let k = 0; k < 7; k++) {
      const x = -0.595 + k * 0.071;
      n.plate(p.slots, x, 1.695, roundRect(0.014, 0.125, 0.013, 1), 0.004, 0.004);
    }
  });
  m.scope("seams", () => {
    // short pieces follow the face's curve
    for (let k = 0; k < 8; k++) bar(n, "yellowShade", [-1.16 + k * 0.29, 1.525], [-0.87 + k * 0.29, 1.525], 0.005, 0.004);
  });
  if (p.early) m.scope("data panel", () => n.plate("frameBlack", 0.95, 1.305, roundRect(0.085, 0.07, 0.008, 1), 0.006, 0.006));
  m.scope("running number", () => {
    const [h, w, gap] = [0.1, 0.06, 0.014];
    n.decal("letteringDark", strokeText(p.number, 0.995 - strokeWidth(p.number, w, gap) / 2, 1.842, h, w, gap, false, 0.017), 0.006);
  });
  m.scope("bracket", () => {
    const hook = p.early ? "frameBlack" : "yellowShade";
    // the lamp bracket hanging over the bumper's ledge
    n.plate(hook, -0.8, 1.43, [[-0.022, -0.08], [0.022, -0.08], [0.022, 0.09], [-0.022, 0.09]], 0.05, 0.05);
    n.plate(hook, -0.8, 1.32, [[-0.03, -0.045], [0.03, -0.045], [0.03, 0.03], [-0.03, 0.03]], 0.02, 0.02);
  });
  m.scope("wipers", () => {
    // both arms reach down to the viewer's left, their blades hanging beside the pane
    for (const s of [-1, 1]) {
      const [px, tip] = s < 0 ? [-0.72, -1.02] : [0.96, 0.67];
      m.scope(s < 0 ? "left" : "right", () => {
        n.plate("wiper", px, 2.985, roundRect(0.05, 0.03, 0.01, 1), 0.045, 0.04);
        bar(n, "wiper", [px, 2.985], [tip, 2.6], 0.012, 0.04);
        bar(n, "wiper", [px - 0.05, 2.96], [tip - 0.02, 2.64], 0.007, 0.038);
        bar(n, "wiper", [tip - 0.05, 2.82], [tip + 0.02, 2.42], 0.01, 0.034);
      });
    }
  });
  plough(m, xTip);
  m.scope("coupler", () => coupler142(m, 1, xHead, xTip - 0.55));
}

/** The plough's half width, top, corner foot and middle foot. */
const PL = { hw: 1.12, y1: 0.95, yc: 0.375, y0: 0.27, fold: 0.52 };

/** The black plate under the bumper: its middle flat, its wings folded back, the coupler's opening, two steps on it. */
function plough(m: MeshBuilder, xTip: number): void {
  // the wings' set back from the fold to the corner
  const F = xTip - 0.13;
  const P = (z: number, y: number): Vec3 => [F - Math.max(0, Math.abs(z) - PL.fold) * 0.16, y, z];
  const T: Vec3 = [-0.045, 0, 0];
  const hole = { z0: -0.12, z1: 0.28, y0: 0.38, y1: 0.55 };
  m.scope("plough", () => {
    m.scope("front", () => {
      // round the opening the hose hangs into, on the viewer's left of the middle
      m.slab("plough", [P(-PL.fold, PL.y0), P(PL.fold, PL.y0), P(PL.fold, hole.y0), P(-PL.fold, hole.y0)], T);
      m.slab("plough", [P(-PL.fold, hole.y1), P(PL.fold, hole.y1), P(PL.fold, PL.y1), P(-PL.fold, PL.y1)], T);
      m.slab("plough", [P(-PL.fold, hole.y0), P(hole.z0, hole.y0), P(hole.z0, hole.y1), P(-PL.fold, hole.y1)], T);
      m.slab("plough", [P(hole.z1, hole.y0), P(PL.fold, hole.y0), P(PL.fold, hole.y1), P(hole.z1, hole.y1)], T);
    });
    m.scope("opening", () => block(m, "recessBlack", F - 0.09, F - 0.05, hole.y0 - 0.03, hole.y1 + 0.03, hole.z0 - 0.03, hole.z1 + 0.03));
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left wing" : "right wing", () => {
        m.slab("plough", [P(s * PL.fold, PL.y0), P(s * PL.hw, PL.yc), P(s * PL.hw, PL.y1), P(s * PL.fold, PL.y1)], T);
        // the return down the side
        const c = P(s * PL.hw, PL.y1);
        m.slab("plough", [c, [c[0] - 0.4, PL.y1, s * (PL.hw - 0.04)], [c[0] - 0.4, 0.62, s * (PL.hw - 0.04)], [c[0], PL.yc, s * PL.hw]], [0, 0, -s * 0.04]);
        // a step on its gussets, flush with the bumper
        m.scope("step", () => {
          const [a, b] = s > 0 ? [0.5, 1.09] : [-1.09, -0.5];
          block(m, "stepWorn", F - 0.1, xTip + 0.09, 0.915, 0.94, a, b);
          for (const g of [0.55, 1.03]) {
            const poly: Pt[] = [[F - 0.12, 0.915], [F - 0.12, 0.7], [F + 0.01, 0.7], [xTip + 0.07, 0.915]];
            const [z0, z1] = s > 0 ? [g - 0.01, g + 0.01] : [-g - 0.01, -g + 0.01];
            m.sweep("ploughEdge", "z", poly, z0, poly, z1);
          }
        });
      });
    m.scope("fittings", () => {
      block(m, "plateLight", F - 0.01, F + 0.006, 0.79, 0.825, 0.6, 0.85);
      m.scope("tap", () => block(m, "hoseRed", F - 0.01, F + 0.07, 0.75, 0.81, 0.3, 0.37));
    });
  });
  m.scope("air hose", () => {
    // from its cock on the plough down in a loop to the coupler's foot
    const pts: Vec3[] = [[F + 0.02, 0.87, 0.2], [F + 0.07, 0.86, 0.1], [F + 0.09, 0.74, 0.08], [F + 0.1, 0.56, 0.05], [F + 0.11, 0.44, -0.04], [F + 0.12, 0.42, -0.14], [F + 0.13, 0.5, -0.24], [F + 0.13, 0.62, -0.28]];
    for (let i = 1; i < pts.length; i++) m.rod(i < 3 ? "steel" : "hose", pts[i - 1]!, pts[i]!, 0.017, 6, i === pts.length - 1);
  });
  m.scope("headstock", () => block(m, "underframe", xTip - 0.62, xTip - 0.3, 0.6, C142_BOTTOM + 0.005, -1.0, 1.0));
}

/** The BSI automatic coupler on an end facing `e`: the head with its jaw over the electric box, its shank back to `back`. */
export function coupler142(m: MeshBuilder, e: number, head: number, back: number): void {
  const b = (mat: string, t0: number, t1: number, y0: number, y1: number, z0: number, z1: number): void => {
    const [a, c] = [head - e * t1, head - e * t0];
    block(m, mat, Math.min(a, c), Math.max(a, c), y0, y1, z0, z1);
  };
  m.scope("shank", () => b("coupler", 0.26, Math.abs(head - back), 0.74, 0.86, -0.08, 0.08));
  m.scope("head", () => {
    b("couplerHead", 0.05, 0.3, 0.72, 0.9, -0.17, 0.17);
    // the jaw's two cheeks, one forward of the other
    b("couplerHead", 0, 0.12, 0.73, 0.89, 0.04, 0.2);
    b("couplerHead", 0.03, 0.14, 0.75, 0.86, -0.21, -0.05);
  });
  m.scope("gathering plate", () => b("couplerHead", 0.04, 0.26, 0.91, 1.0, -0.19, 0.19));
  m.scope("electric box", () => b("coupler", 0.03, 0.22, 0.57, 0.695, -0.2, 0.2));
  m.scope("label", () => b("plateLight", 0.022, 0.03, 0.6, 0.665, -0.09, 0.06));
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const z = (u: number, v: number): Pt => (s > 0 ? [u, v] : [-v, -u]);
      const w = z(0.17, 0.27);
      b("couplerHead", 0.1, 0.2, 0.76, 0.86, w[0], w[1]);
    }
  });
}
