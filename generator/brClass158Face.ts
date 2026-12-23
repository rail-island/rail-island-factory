// The cab end of the British Rail Class 158 (brClass158.ts): the near-upright face
// on the cab nose surface (cabNose.ts), the deep gangway surround standing 0.32 m off
// it, the window assemblies with their lamp units, the recesses beneath them and the
// one-piece valance. Measured from the photographs in assets/br-class-158/:
// photo-barmouth-...-158823.jpg nearly head-on (480 px/m at three times its size,
// body 2.70 m wide), photo-20230929-...-158784 and photo-class-158-dmu-158819 for the
// two liveries, the diagram for the gangway's reach. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./csdCoachParts.ts";
import { block } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type NoseQuery } from "./cabNose.ts";

/** The body's foot, the eave (where the roof starts) and the crown. */
export const C158_BOTTOM = 0.98;
export const C158_EAVE = 3.3;
export const C158_CROWN = 3.81;

/**
 * The body's half width: tucked in below 1.3 m, widest at 1.75 m, leaning in to the eave,
 * then the roof's arc.
 */
export const C158_HALF: Pt[] = [
  [C158_BOTTOM, 1.18], [1.12, 1.27], [1.28, 1.325], [1.5, 1.348], [1.75, 1.35], [1.95, 1.345], [2.86, 1.296], [3.335, 1.25],
  [3.43, 1.145], [3.53, 0.98], [3.63, 0.76], [3.71, 0.53], [3.775, 0.28], [C158_CROWN, 0],
];

/** Where the nose meets the body, back from the face. */
export const C158_JOIN = 0.42;
/** The face: a slight rake, the front of the roof rounding over it. */
export const C158_PROFILE: Pt[] = [
  [C158_BOTTOM, 0.035], [1.24, 0], [1.6, 0], [2.0, 0.015], [3.0, 0.07], [3.4, 0.1], [3.55, 0.125], [3.64, 0.17], [3.72, 0.25], [3.78, 0.34], [C158_CROWN, C158_JOIN],
];
export const C158_CORNER: Pt[] = [[C158_BOTTOM, 0.14], [3.0, 0.14], [3.4, 0.12], [C158_CROWN, 0.04]];
export const C158_ROWS = [C158_BOTTOM, 1.12, 1.28, 1.6, 2.0, 2.4, 2.7, 3.0, 3.335, 3.43, 3.53, 3.63, 3.71, 3.775, C158_CROWN];

/** The gangway surround: its outer and inner half widths and heights, its reach before the face. */
export const C158_GANGWAY = { hw: 0.525, y0: 1.1, y1: 3.49, r: 0.17, ihw: 0.345, iy0: 1.21, iy1: 3.18, reach: 0.32 };

/** How a livery paints the cab end. */
export interface C158FacePaint {
  /** The cab sides behind the yellow end, below the eave. */
  side: string;
  roof: string;
  /** One black window assembly from the display to the lamps (else three openings in yellow). */
  mask: boolean;
  /** The gangway door leaf, and whether it has a window. */
  leaf: string;
  leafLight: boolean;
  /** The gangway's front plate. */
  plate: string;
  /** The valance's front, its sides and the lip along its foot. */
  valance: string;
  valanceSide: string;
  valanceLip: string;
  /** The running number, digits only. */
  number: string;
}

/** Whether (x, y) lies in the convex polygon `p`, given counter-clockwise. */
function inConvex(p: Pt[], x: number, y: number): boolean {
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!;
    const b = p[(i + 1) % p.length]!;
    if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-9) return false;
  }
  return true;
}

// the openings of the window assembly, |lat| from the middle, counter-clockwise from the inner foot
const DISPLAY: Pt[] = [[0.57, 3.05], [1.125, 3.05], [1.115, 3.15], [1.08, 3.22], [1.0, 3.265], [0.85, 3.295], [0.6, 3.32], [0.57, 3.3]];
const SCREEN: Pt[] = [[0.57, 2.01], [1.195, 2.01], [1.13, 2.95], [0.57, 2.95]];
const LAMPS: Pt[] = [[0.57, 1.725], [0.6, 1.695], [1.1, 1.695], [1.17, 1.76], [1.19, 1.875], [0.57, 1.875]];
/** The rim of the whole assembly. */
const RIM: Pt[] = [[0.54, 1.67], [0.58, 1.635], [1.12, 1.635], [1.19, 1.67], [1.225, 1.75], [1.222, 2.0], [1.155, 3.1], [1.12, 3.21], [1.03, 3.285], [0.85, 3.325], [0.6, 3.355], [0.54, 3.34]];
/** The black recess under the lamps. */
const RECESS: Pt[] = [[0.5, 1.09], [1.08, 1.09], [1.11, 1.1], [1.21, 1.29], [1.205, 1.35], [1.17, 1.385], [0.5, 1.385]];
/** The mask's pane: the display and the screen in one, the number under it. */
const PANE: Pt[] = [[0.585, 2.17], [1.17, 2.17], [1.105, 3.14], [1.06, 3.22], [0.97, 3.265], [0.6, 3.305]];

/** Where the roof's paint starts on the end: an arch from the eave at the corners to 3.64 m in the middle. */
const arch = (lat: number): number => C158_EAVE + 0.34 * (1 - Math.pow(Math.min(1, Math.abs(lat) / 1.25), 2.2));

const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;

function layers(p: C158FacePaint): NoseLayer[] {
  const out: NoseLayer[] = [
    { mat: p.side, name: "cab side", inside: (q) => !onFace(q) && q.y < C158_EAVE },
    { mat: "cantrail", name: "cantrail line", inside: (q) => (onFace(q) ? q.y >= arch(q.lat) : q.y >= C158_EAVE) },
    { mat: p.roof, name: "roof", inside: (q) => (onFace(q) ? q.y >= arch(q.lat) + 0.035 : q.y >= C158_EAVE + 0.035) },
  ];
  for (const sd of [-1, 1]) {
    const n = sd < 0 ? 1 : 2;
    const shape = (mat: string, name: string, poly: Pt[]): void => {
      const ys = poly.map((q) => q[1]);
      const lo = Math.min(...ys);
      const hi = Math.max(...ys);
      out.push({ mat, name: `${name} ${n}`, where: { face: true, y: [lo, hi] }, inside: (q) => onFace(q) && q.lat * sd > 0 && inConvex(poly, q.lat * sd, q.y) });
    };
    if (p.mask) {
      shape("rubber", "surround", RIM);
      shape("glass", "pane", PANE);
    } else {
      shape("glass", "display", DISPLAY);
      shape("glass", "pane", SCREEN);
      shape("rubber", "lamp panel", LAMPS);
    }
    shape(NOSE_HOLE, "recess", RECESS);
  }
  return out;
}

/** The outline of a gangway frame, counter-clockwise from its foot: square at the foot, rounded at the top. */
function frameRing(hw: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [[-hw, y0], [hw, y0]];
  for (let k = 0; k <= 4; k++) {
    const a = (k * Math.PI) / 8;
    out.push([hw - r + r * Math.cos(a), y1 - r + r * Math.sin(a)]);
  }
  for (let k = 0; k <= 4; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 8;
    out.push([-hw + r + r * Math.cos(a), y1 - r + r * Math.sin(a)]);
  }
  return out;
}

/**
 * A gangway surround on an end facing `e`, its foot at model x `x0` and its front plate
 * `reach` before it: folded rubber round the passage, a plate with the opening, the
 * passage's walls and the door leaf at their back.
 */
export function gangway158(m: MeshBuilder, e: number, x0: number, reach: number, plate: string, leaf: string, light: boolean): void {
  const g = C158_GANGWAY;
  const X = (t: number): number => x0 + e * t;
  const ring = (d: number): Pt[] => frameRing(g.hw - d, g.y0 + d, g.y1 - d, g.r);
  const wall = (mat: string, a: Pt[], ta: number, b: Pt[], tb: number, out: number): void => {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const [pa, pb, pc, pd] = [a[i]!, a[j]!, b[j]!, b[i]!];
      const A: Vec3 = [X(ta), pa[1], pa[0]];
      const B: Vec3 = [X(ta), pb[1], pb[0]];
      const C: Vec3 = [X(tb), pc[1], pc[0]];
      const D: Vec3 = [X(tb), pd[1], pd[0]];
      m.facets(mat, [A, B, C, A, C, D], [0, out * (pb[0] - pa[0]) * -1, out * (pb[1] - pa[1])]);
    }
  };
  const inner = frameRing(g.ihw, g.iy0, g.iy1, 0.03);
  m.scope("bellows", () => {
    // the folds: crests at the outline, valleys 35 mm in
    const n = e > 0 ? 3 : 2;
    const w = (reach - 0.05) / n;
    for (let k = 0; k < n; k++) {
      wall("rubber", ring(0.012), k * w - (k === 0 ? 0.12 : 0), ring(0.012), (k + 0.62) * w, 1);
      wall("rubber", ring(0.012), (k + 0.62) * w, ring(0.045), (k + 0.8) * w, 1);
      wall("rubber", ring(0.045), (k + 0.8) * w, ring(0.012), (k + 1) * w, 1);
    }
  });
  m.scope("front plate", () => {
    const o = ring(0);
    wall(plate, ring(0.012), reach - 0.05, o, reach - 0.045, 1);
    wall(plate, o, reach - 0.045, o, reach, 1);
    const pts: Vec3[] = [];
    for (let i = 0; i < o.length; i++) {
      const j = (i + 1) % o.length;
      const P = (q: Pt): Vec3 => [X(reach), q[1], q[0]];
      pts.push(P(o[i]!), P(o[j]!), P(inner[j]!), P(o[i]!), P(inner[j]!), P(inner[i]!));
    }
    m.facets(plate, pts, [e, 0, 0]);
  });
  m.scope("passage", () => wall("rubber", inner, -0.02, inner, reach, -1));
  const slab = (mat: string, z0: number, z1: number, y0: number, y1: number, t0: number, t1: number): void => block(m, mat, Math.min(X(t0), X(t1)), Math.max(X(t0), X(t1)), y0, y1, z0, z1);
  m.scope("leaf", () => slab(leaf, -g.ihw, g.ihw, g.iy0 - 0.01, g.iy1 + 0.01, -0.03, 0.02));
  // the leaf's light, its handle in a pocket on the viewer's right
  if (light) m.scope("light", () => slab("glass", -0.19, 0.19, 1.7, 3.02, 0.018, 0.026));
  const r = -e;
  m.scope("handle", () => slab("rubber", Math.min(r * 0.2, r * 0.33), Math.max(r * 0.2, r * 0.33), 2.02, 2.2, 0.018, 0.028));
  m.scope("jamb", () => slab("steel", Math.min(-r * 0.31, -r * 0.33), Math.max(-r * 0.31, -r * 0.33), g.iy0 + 0.03, g.iy1 - 0.03, 0.018, 0.1));
}

/** The black pocket behind a recess in the skin: walls from its outline back, and its back. */
function recess(m: MeshBuilder, n: CabNose, sd: number, deep: number): void {
  const e = n.s.e;
  const pts: Pt[] = [];
  RECESS.forEach((a, i) => {
    const b = RECESS[(i + 1) % RECESS.length]!;
    const k = Math.abs(b[0] - a[0]) > 0.3 ? 4 : 1;
    for (let j = 0; j < k; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  });
  const front = pts.map((q): Vec3 => n.at(n.uAt(sd * q[0], q[1]), q[1]).p);
  const xb = e * (n.s.xTip - deep);
  const back = front.map((q): Vec3 => [xb, q[1], q[2]]);
  const cz = -e * sd * 0.85;
  for (let i = 0; i < front.length; i++) {
    const j = (i + 1) % front.length;
    const [a, b, c, d] = [front[i]!, front[j]!, back[j]!, back[i]!];
    m.facets("recessBlack", [a, b, c, a, c, d], [0, 1.24 - (a[1] + b[1]) / 2, cz - (a[2] + b[2]) / 2]);
  }
  const fan: Vec3[] = [];
  for (let i = 1; i + 1 < back.length; i++) fan.push(back[0]!, back[i]!, back[i + 1]!);
  m.facets("recessBlack", fan, [e, 0, 0]);
}

/** A closed polyline on the face as a hairline `w` wide. */
function outline(n: CabNose, mat: string, sd: number, poly: Pt[], w: number): void {
  const tris: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.35));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = ((b[1] - a[1]) / l) * (w / 2);
    const ny = (-(b[0] - a[0]) / l) * (w / 2);
    for (let k = 0; k < steps; k++) {
      const P = (t: number, s: number): Pt => [sd * (a[0] + (b[0] - a[0]) * t + s * nx), a[1] + (b[1] - a[1]) * t + s * ny];
      const [t0, t1] = [k / steps, (k + 1) / steps];
      tris.push(P(t0, -1), P(t1, -1), P(t1, 1), P(t0, -1), P(t1, 1), P(t0, 1));
    }
  }
  n.decal(mat, tris, 0.003);
}

const rect = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** Draws the cab end at +X, the face's tip plane at model x `xTip`; the coupler's head at `xHead`. */
export function cabEnd158(m: MeshBuilder, p: C158FacePaint, xTip: number, xHead: number): void {
  const n = new CabNose(m, {
    e: 1, xTip, dJoin: C158_JOIN, dSide: 0.24, profile: C158_PROFILE, half: C158_HALF, corner: C158_CORNER, bulge: 0.03,
    rows: C158_ROWS, base: "cabYellow", layers: layers(p), cols: [6, 4, 1, 1], tolerance: 0.018, capTop: p.roof, capBottom: "rubber",
  });
  m.scope("skin", () => n.draw());
  m.scope("gangway", () => {
    gangway158(m, 1, xTip, C158_GANGWAY.reach, p.plate, p.leaf, p.leafLight);
    // Northern's plates are worn bright on the viewer's right of the head and along the sill
    if (!p.mask) m.scope("wear", () => {
      const x0 = xTip + C158_GANGWAY.reach;
      block(m, "plateLight", x0 - 0.01, x0 + 0.004, 3.21, 3.46, -0.33, 0.02);
      block(m, "plateLight", x0 - 0.01, x0 + 0.004, 1.12, 1.19, -0.3, 0.05);
    });
    // the latches either side of its foot
    for (const s of [-1, 1]) m.scope(s < 0 ? "left latch" : "right latch", () => {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      const [a0, a1] = z(0.5, 0.74);
      block(m, "coupler", xTip + 0.03, xTip + 0.09, 1.2, 1.27, a0, a1);
      const [b0, b1] = z(0.66, 0.74);
      block(m, "coupler", xTip + 0.015, xTip + 0.11, 1.17, 1.3, b0, b1);
    });
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        // the rectangular unit: head lamp in the middle, tail lamp towards the gangway, marker outside
        m.scope("unit", () => n.plate("lampUnit", s * 0.88, 1.785, rect(0.5, 0.15), 0.012, 0.03));
        const lens = (mat: string, lat: number, r: number): void => {
          const ring = Array.from({ length: 12 }, (_, i): Pt => [r * Math.cos((Math.PI * i) / 6), r * Math.sin((Math.PI * i) / 6)]);
          n.plate(mat, s * lat, 1.785, ring, 0.024, 0.014);
        };
        m.scope("tail", () => lens("lampRed", 0.72, 0.065));
        m.scope("head", () => lens("lampWhite", 0.9, 0.07));
        m.scope("marker", () => n.plate("marker", s * 1.06, 1.785, rect(0.08, 0.1), 0.022, 0.012));
      });
  });
  m.scope("recesses", () => { for (const s of [-1, 1]) recess(m, n, s, 0.2); });
  m.scope("window rims", () => {
    for (const s of [-1, 1]) {
      outline(n, "seam", s, RIM, 0.014);
      if (!p.mask) m.scope("grab rail", () => n.plate("railWhite", s * 0.885, 1.965, rect(0.64, 0.03), 0.03, 0.03));
      else m.scope("rim", () => n.plate("rubber", s * 0.89, 1.965, rect(0.68, 0.02), 0.02, 0.02));
    }
  });
  m.scope("running number", () => {
    const h = 0.125;
    const w = 0.062;
    const gap = 0.02;
    n.decal("numberWhite", strokeText(p.number, 0.885 - (6 * w + 5 * gap) / 2, 2.045, h, w, gap, false, 0.024), 0.006);
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      const arm = (a: Pt, b: Pt, t: number): void => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [ox, oy] = [((b[1] - a[1]) / l) * t, (-(b[0] - a[0]) / l) * t];
        n.decal("rubber", [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] - ox, a[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]], 0.025);
      };
      arm([s * 0.94, 3.01], [s * 0.66, 2.62], 0.012);
      arm([s * 0.89, 3.01], [s * 0.64, 2.66], 0.008);
      arm([s * 0.645, 2.9], [s * 0.625, 2.4], 0.01);
      n.plate("rubber", s * 0.915, 3.01, rect(0.12, 0.045), 0.03, 0.03);
    }
  });
  valance(m, p, xTip);
  m.scope("coupler", () => coupler158(m, 1, xHead, xTip - 0.6));
}

/** The valance's half width by height: tapering from the body's foot to its own. */
const VTOP = 1.0;
const VLIP = 0.39;
const VFOOT = 0.23;
const POCKET = { hw: 0.47, y: 0.475 };
const valanceHalf = (y: number): number => 0.9 + (0.3 * (y - VFOOT)) / (VTOP - VFOOT);

/** One piece from the body's foot to 0.23 m over the rail, round the coupler's pocket. */
function valance(m: MeshBuilder, p: C158FacePaint, xTip: number): void {
  const F = 0.004;
  const CH = 0.07;
  const P = (d: number, y: number, z: number): Vec3 => [xTip - d, y, z];
  m.scope("valance", () => {
    m.scope("front", () => {
      for (const s of [-1, 1])
        m.slab(p.valance, [P(F, VTOP, s * POCKET.hw), P(F, POCKET.y, s * POCKET.hw), P(F, POCKET.y, s * (valanceHalf(POCKET.y) - CH)), P(F, VTOP, s * (valanceHalf(VTOP) - CH))], [-0.03, 0, 0]);
      const [a, b] = [valanceHalf(POCKET.y) - CH, valanceHalf(VLIP) - CH];
      m.slab(p.valance, [P(F, POCKET.y, -a), P(F, POCKET.y, a), P(F, VLIP, b), P(F, VLIP, -b)], [-0.03, 0, 0]);
    });
    m.scope("lip", () => {
      const [a, b] = [valanceHalf(VLIP) - CH, valanceHalf(VFOOT) - CH];
      m.slab(p.valanceLip, [P(F, VLIP, -a), P(F, VLIP, a), P(F + 0.05, VFOOT, b), P(F + 0.05, VFOOT, -b)], [-0.03, 0, 0]);
      for (const s of [-1, 1])
        m.slab(p.valanceLip, [P(F, VLIP, s * a), P(F + CH, VLIP, s * (a + CH)), P(F + CH + 0.05, VFOOT, s * (b + CH)), P(F + 0.05, VFOOT, s * b)], [-0.02, 0, -s * 0.02]);
    });
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left side" : "right side", () => {
        const Q = (d: number, y: number): Vec3 => P(d, y, s * valanceHalf(y));
        const c = (y: number): Vec3 => P(F, y, s * (valanceHalf(y) - CH));
        m.slab(p.valance, [c(VTOP), Q(F + CH, VTOP), Q(F + CH, VLIP), c(VLIP)], [-0.02, 0, -s * 0.02]);
        m.slab(p.valanceSide, [Q(F + CH, VTOP), Q(F + CH, 0.8), Q(0.72, 0.8), Q(0.86, VTOP)], [0, 0, -s * 0.03]);
        m.slab(p.valanceSide, [Q(F + CH, 0.8), Q(F + CH, VLIP), Q(0.32, VLIP), Q(0.5, 0.8)], [0, 0, -s * 0.03]);
        m.slab(p.valanceSide, [Q(F + CH, VLIP), Q(F + CH + 0.05, VFOOT), Q(0.25, VFOOT), Q(0.32, VLIP)], [0, 0, -s * 0.03]);
      });
    // the jumper box beside the pocket, on the viewer's right
    m.scope("hatch", () => {
      const f = p.mask ? "recessBlack" : p.valance;
      block(m, "seam", xTip - 0.022, xTip + 0.003, 0.6, 0.93, -0.95, -0.67);
      block(m, f, xTip - 0.02, xTip + (p.mask ? 0.006 : 0.028), 0.615, 0.915, -0.935, -0.685);
    });
    // the coupler's pocket: black walls, floor and back, and the headstock behind the valance
    m.scope("pocket", () => {
      const w = POCKET.hw;
      for (const z of [-w - 0.02, w + 0.002]) block(m, "recessBlack", xTip - 0.64, xTip - 0.036, POCKET.y - 0.018, C158_BOTTOM + 0.01, z, z + 0.018);
      block(m, "recessBlack", xTip - 0.64, xTip - 0.036, POCKET.y - 0.02, POCKET.y - 0.002, -w - 0.018, w + 0.018);
    });
    m.scope("headstock", () => block(m, "underframe", xTip - 0.74, xTip - 0.62, 0.42, C158_BOTTOM + 0.005, -1.02, 1.02));
  });
}

/** The BSI coupler: head and jaw, the electric box under it, the two guide horns, its shank back to `back`. */
export function coupler158(m: MeshBuilder, e: number, head: number, back: number): void {
  const b = (mat: string, t0: number, t1: number, y0: number, y1: number, hw: number): void => {
    const [a, c] = [head - e * t1, head - e * t0];
    block(m, mat, Math.min(a, c), Math.max(a, c), y0, y1, -hw, hw);
  };
  m.scope("shank", () => b("coupler", 0.3, Math.abs(head - back), 0.74, 0.86, 0.07));
  m.scope("head", () => b("coupler", 0, 0.3, 0.7, 0.86, 0.13));
  m.scope("plate", () => b("steel", 0.02, 0.24, 0.87, 0.95, 0.19));
  m.scope("electric box", () => b("tank", 0.03, 0.26, 0.55, 0.685, 0.2));
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left horn" : "right horn", () => {
      const ring = (r: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => [s * 0.33 + r * Math.cos((i * Math.PI) / 4), 0.6 + r * Math.sin((i * Math.PI) / 4)]);
      m.sweep("spring", "x", ring(0.075), head - e * 0.12, ring(0.045), head - e * 0.36);
    });
}
