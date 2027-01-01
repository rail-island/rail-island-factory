// The Renfe 440's cab front (es440.ts): one painted skin (seriesCab.ts) left open between the two cab
// halves, where the gangway door stands back in its channel over the folded bridge plate, and low round
// the coupler. Everything in and on it is drawn here: the channel's walls, the door, the lamps in their
// frames, the bumper pads, hoses, rails and the coupler. Measured on photo-440113-...jpg and
// photo-rn440-125.jpg (es440Shape.ts). d is behind the face's tip, lat the viewer's right.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import { NOSE_HOLE, type CabNose } from "./cabNose.ts";
import { B, C, JOIN, REACH, tipD } from "./es440Shape.ts";

/** The windscreens, each in its own cab half (the low screens of the rebuilt cabs: 125M, 088M). */
const SCREEN: readonly [number, number] = [2.23, 3.11];
const PANES = [
  { lat: [0.44, 1.28] as const, y: SCREEN, r: 0.09 },
  { lat: [-1.28, -0.44] as const, y: SCREEN, r: 0.09 },
];
/** The channel between the cab halves, down to the coupler: its half width and head; the wider opening round the coupler. */
export const CHANNEL = { hw: 0.32, top: 3.44 };
const LOW = { hw: 0.5, top: 1.26, cut: 0.12 };
/** The gangway door: its foot, and how far its plane stands behind the tip at its foot and head. */
export const GATE = { foot: 1.86, d: [0.2, 0.325] as const };
/** The dark wall behind the coupler and the folded bridge plate. */
const BACK = JOIN - 0.03;

/** The centre line: the skirt tucked in under the crease, upright to the belt, the screens leaning back 0.12 m, the roof dome. */
const PROFILE: Pt[] = [
  [B, 0.1], [1.05, 0], [2.1, 0], [SCREEN[1], 0.12], [3.3, 0.14], [3.45, 0.165], [3.56, 0.19], [3.66, 0.22], [3.75, 0.255], [3.82, 0.29], [3.87, 0.32], [C, 0.35],
];

/** What the liveries paint apart on the front: its bands, the number's place. */
export interface Front440 { bands: ReadonlyArray<readonly [number, number, string]>; }

const doorD = (y: number): number => GATE.d[0] + ((GATE.d[1] - GATE.d[0]) * (y - GATE.foot)) / (CHANNEL.top - GATE.foot);

/** A rounded rectangle's outline, counter-clockwise from its right edge's top corner; `rb` the lower corners' radius. */
function rounded(l0: number, l1: number, y0: number, y1: number, r: number, rb = r, k = 3): Pt[] {
  const out: Pt[] = [];
  const corner = (cx: number, cy: number, q: number, a0: number): void => {
    for (let i = 0; i <= k; i++) { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; out.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
  };
  corner(l1 - r, y1 - r, r, 0);
  corner(l0 + r, y1 - r, r, 90);
  corner(l0 + rb, y0 + rb, rb, 180);
  corner(l1 - rb, y0 + rb, rb, 270);
  return out;
}
const rect = (w: number, h: number, r: number): Pt[] => rounded(-w / 2, w / 2, -h / 2, h / 2, r, r, 2);

/** The front's own tools: points by (lat, y, d) and faces between them. */
class Front {
  constructor(readonly m: MeshBuilder, readonly n: CabNose) {}
  p(lat: number, y: number, d: number): Vec3 { return [this.n.s.e * (this.n.s.xTip - d), y, -this.n.s.e * lat]; }
  /** The skin's depth at (lat, y). */
  skin(lat: number, y: number): number { return this.n.at(this.n.uAt(lat, y), y).d; }
  /** A point standing `off` ahead of the skin. */
  on(lat: number, y: number, off: number): Vec3 { return this.p(lat, y, this.skin(lat, y) - off); }
  quad(mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, normal: Vec3): void { this.m.facets(mat, [a, b, c, a, c, d], normal); }
  /** A convex outline on the door's plane, `off` ahead of it. */
  gate(mat: string, pts: readonly Pt[], off: number): void {
    const q = pts.map(([l, y]) => this.p(l, y, doorD(y) - off)), tris: Vec3[] = [];
    for (let i = 1; i + 1 < q.length; i++) tris.push(q[0]!, q[i]!, q[i + 1]!);
    this.m.facets(mat, tris, [this.n.s.e, 0, 0]);
  }
  /** A frame between two outlines of as many points on the door's plane. */
  gateRing(mat: string, a: readonly Pt[], b: readonly Pt[], off: number): void {
    const P = (q: Pt): Vec3 => this.p(q[0], q[1], doorD(q[1]) - off);
    for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; this.quad(mat, P(a[i]!), P(a[j]!), P(b[j]!), P(b[i]!), [this.n.s.e, 0, 0]); }
  }
  /** A box between two lateral, height and depth limits. */
  box(mat: string, l0: number, l1: number, y0: number, y1: number, d0: number, d1: number): void {
    const s = (d: number): number => this.n.s.e * (this.n.s.xTip - d);
    const ring: Array<[number, number]> = [[l0, y0], [l1, y0], [l1, y1], [l0, y1]].map(([l, y]): [number, number] => [-this.n.s.e * l!, y!]);
    this.m.sweep(mat, "x", ring, s(d0), ring, s(d1));
  }
  pipe(mat: string, r: number, pts: readonly Vec3[], n = 6): void { for (let i = 0; i + 1 < pts.length; i++) this.m.rod(mat, pts[i]!, pts[i + 1]!, r, n); }
}

function channel(f: Front, rows: readonly number[], front: Front440): void {
  const { m } = f, e = f.n.s.e, { hw, top } = CHANNEL;
  const paint = (y: number): string => front.bands.find(([, b]) => b > y)![2];
  m.scope("channel walls", () => {
    for (const s of [-1, 1]) {
      const toward: Vec3 = [0, 0, e * s];
      const ys = [...new Set([...rows, LOW.top, GATE.foot, top, ...front.bands.map((b) => b[0])])].filter((y) => y >= LOW.top && y <= top).sort((p, q) => p - q);
      for (let i = 0; i + 1 < ys.length; i++) {
        const [a, b] = [ys[i]!, ys[i + 1]!], back = (y: number): number => (a < GATE.foot - 1e-6 ? BACK : doorD(y));
        f.quad(paint((a + b) / 2), f.on(s * hw, a, 0.003), f.on(s * hw, b, 0.003), f.p(s * hw, b, back(b)), f.p(s * hw, a, back(a)), toward);
      }
      // the wider opening round the coupler: its side, its chamfered corner and the ledge up to the channel
      const q: Pt[] = [[LOW.hw, B], [LOW.hw, 1.05], [LOW.hw, LOW.top - LOW.cut], [LOW.hw - LOW.cut, LOW.top], [hw, LOW.top]];
      for (let i = 0; i + 1 < q.length; i++) {
        const [[la, ya], [lb, yb]] = [q[i]!, q[i + 1]!];
        f.quad("recess", f.on(s * la, ya, 0), f.on(s * lb, yb, 0), f.p(s * lb, yb, BACK), f.p(s * la, ya, BACK), [0, lb - la, e * s * (yb - ya)]);
      }
      // the underside either side of the opening, back to the body
      const u0 = f.n.uAt(LOW.hw, B), us = [u0, (u0 + 1) / 2, 1, 1.25, 1.5, 1.75, 2, 3, 4], n = us.length - 1;
      const edge = us.map((u): Vec3 => f.n.at(s * u, B).p);
      const inner = f.p(s * LOW.hw, B, JOIN), tris: Vec3[] = [];
      for (let i = 0; i < n; i++) tris.push(inner, edge[i]!, edge[i + 1]!);
      m.facets("under", tris, [0, -1, 0]);
    }
    // the head of the channel over the door
    f.quad("recess", f.on(-hw, top, 0), f.on(hw, top, 0), f.p(hw, top, doorD(top)), f.p(-hw, top, doorD(top)), [0, -1, 0]);
    // the back wall, and the floor under the door's foot
    f.quad("recess", f.p(-LOW.hw, B, BACK), f.p(LOW.hw, B, BACK), f.p(LOW.hw, LOW.top, BACK), f.p(-LOW.hw, LOW.top, BACK), [e, 0, 0]);
    f.quad("recess", f.p(-LOW.hw, B, BACK), f.p(LOW.hw, B, BACK), f.p(LOW.hw, B, JOIN), f.p(-LOW.hw, B, JOIN), [0, -1, 0]);
    f.quad("recess", f.p(-hw, LOW.top, BACK), f.p(hw, LOW.top, BACK), f.p(hw, GATE.foot, BACK), f.p(-hw, GATE.foot, BACK), [e, 0, 0]);
    f.quad("recess", f.p(-hw, GATE.foot, doorD(GATE.foot)), f.p(hw, GATE.foot, doorD(GATE.foot)), f.p(hw, GATE.foot, BACK), f.p(-hw, GATE.foot, BACK), [0, -1, 0]);
  });
  m.scope("gangway door", () => {
    // the leaf in the front's own bands, its light frame round the top, the window in its rubber
    for (const [a, b, mat] of front.bands) {
      const [y0, y1] = [Math.max(a, GATE.foot), Math.min(b, top)];
      if (y1 > y0 + 1e-6) f.gate(mat, [[-hw, y0], [hw, y0], [hw, y1], [-hw, y1]], 0);
    }
    f.gateRing("screenRubber", rounded(-0.3, 0.3, GATE.foot + 0.01, 3.4, 0.13, 0.01), rounded(-0.265, 0.265, GATE.foot + 0.045, 3.365, 0.1, 0.01), 0.02);
    f.gate("rubber", rounded(-0.22, 0.22, 2.19, 3.22, 0.07), 0.006);
    f.gate("cabGlass", rounded(-0.19, 0.19, 2.22, 3.19, 0.05), 0.012);
    f.box("trim", -0.1, 0.1, 2.04, 2.13, doorD(2.08) - 0.04, doorD(2.08));
    f.box("rubber", 0.14, 0.22, 2.0, 2.03, doorD(2.0) - 0.05, doorD(2.0));
  });
  m.scope("bridge plate", () => {
    // folded up under the door, its ribs, and the lip under it
    f.box("plate", -0.29, 0.29, 1.42, 1.8, 0.27, 0.33);
    for (const y of [1.5, 1.61, 1.72]) f.box("recess", -0.27, 0.27, y - 0.012, y + 0.012, 0.255, 0.272);
    f.box("trim", -0.3, 0.3, 1.36, 1.41, 0.12, 0.34);
  });
}

function lamps(f: Front): void {
  const { m, n } = f;
  const lens = (name: string, lat: number, y: number, w: number, h: number, mat: string, proud = 0.03): void => m.scope(name, () => {
    n.plate("lampPod", lat, y, rect(w, h, 0.045), proud, proud + 0.02);
    n.plate(mat, lat, y, rect(w - 0.05, h - 0.05, 0.03), proud + 0.006, 0.004);
  });
  // in the belt: a head lamp on the left; the tail lamp and a head lamp on the right (125M, 113)
  lens("head lamp left", -1.13, 1.81, 0.3, 0.2, "lampHead");
  lens("tail lamp", 0.84, 1.81, 0.28, 0.2, "lampRed");
  lens("head lamp right", 1.15, 1.81, 0.28, 0.2, "lampHead");
  // the marker lamps on the dome's corners: two small square lights in a light frame
  for (const s of [-1, 1]) m.scope("marker lamps", () => {
    const at = { lat: s * 1.05, y: 3.56 };
    n.plate("lampPod", at.lat, at.y, rect(0.31, 0.19, 0.03), 0.04, 0.09);
    for (const k of [-1, 1]) n.plate("lampMarker", at.lat + k * 0.068, at.y, rect(0.1, 0.11, 0.015), 0.046, 0.004, at);
  });
  m.scope("top lamps", () => {
    const at = { lat: 0, y: 3.67 };
    n.plate("lampPod", 0, at.y, rect(0.5, 0.28, 0.07), 0.05, 0.12);
    n.plate("lampWell", 0, at.y, rect(0.45, 0.23, 0.05), 0.055, 0.004);
    for (const k of [-1, 1]) n.plate("lampHead", k * 0.112, at.y, Array.from({ length: 14 }, (_, i): Pt => [0.088 * Math.cos((i * Math.PI) / 7), 0.088 * Math.sin((i * Math.PI) / 7)]), 0.062, 0.004, at);
  });
}

function buffing(f: Front): void {
  const { m } = f, e = f.n.s.e, x = (d: number): number => e * (f.n.s.xTip - d);
  for (const s of [-1, 1]) m.scope(s > 0 ? "right pad" : "left pad", () => {
    // the tapered housing and its square black pad
    const ring = (hw: number, y0: number, y1: number): Array<[number, number]> => [[-e * (s * 0.97 - hw), y0], [-e * (s * 0.97 + hw), y0], [-e * (s * 0.97 + hw), y1], [-e * (s * 0.97 - hw), y1]];
    m.sweep("padHousing", "x", ring(0.26, 1.07, 1.53), x(0.05), ring(0.205, 1.1, 1.49), x(-0.2));
    m.sweep("pad", "x", ring(0.18, 1.12, 1.47), x(-0.19), ring(0.17, 1.13, 1.46), x(-0.25));
    // the equipment box under it and the horn beside
    f.box("plate", s > 0 ? 0.74 : -1.22, s > 0 ? 1.22 : -0.74, 0.76, 1.0, -0.05, 0.25);
    for (const y of [0.84, 0.92]) f.box("recess", s * 0.98 - 0.2, s * 0.98 + 0.2, y - 0.012, y + 0.012, -0.062, -0.04);
    // the air hose and the jumper cable hanging beside the coupler
    f.pipe("hose", 0.032, [f.on(s * 0.64, 1.44, -0.02), f.on(s * 0.64, 1.42, 0.12), f.on(s * 0.62, 1.05, 0.17), f.p(s * 0.52, 0.72, -0.24), f.p(s * 0.36, 0.64, -0.34), f.p(s * 0.27, 0.8, -0.4)]);
    m.scope("cock", () => f.box("trim", s * 0.64 - 0.04, s * 0.64 + 0.04, 1.4, 1.49, -0.08, 0.02));
    // the rail beside the channel, and the lifting eye in the belt
    f.pipe("rail", 0.016, [f.on(s * 0.37, 2.52, -0.01), f.on(s * 0.37, 2.55, 0.06), f.on(s * 0.37, 3.02, 0.06), f.on(s * 0.37, 3.05, -0.01)]);
    f.box("rubber", s * 0.6 - 0.05, s * 0.6 + 0.05, 1.79, 1.83, -0.035, 0.02);
  });
}

/** The automatic coupler in the opening: its bar, the drum over it, the square head whose face is the coupling plane, its lever. */
function coupler(f: Front): void {
  f.box("under", -0.13, 0.13, 0.9, 1.16, -0.46, BACK);
  f.box("couplerIron", -0.2, 0.2, 0.82, 0.95, -0.3, 0.3);
  f.m.rod("couplerIron", f.p(-0.34, 1.28, -0.16), f.p(0.3, 1.28, -0.16), 0.095, 12);
  for (const l of [-0.26, 0.22]) f.box("couplerIron", l - 0.03, l + 0.03, 1.05, 1.28, -0.5, -0.1);
  f.box("couplerIron", -0.3, 0.3, 0.8, 1.18, -0.6, -0.42);
  f.box("plate", -0.26, 0.26, 0.84, 1.14, -0.615, -0.59);
  f.m.rod("couplerIron", f.p(-0.11, 1.0, -0.6), f.p(-0.11, 1.0, -REACH), 0.095, 12);
  f.m.rod("recess", f.p(0.13, 1.0, -0.6), f.p(0.13, 1.0, -0.622), 0.085, 12);
  f.box("couplerIron", -0.05, 0.05, 0.66, 0.82, -0.56, -0.48);
  f.m.rod("lever", f.p(0, 0.69, -0.52), f.p(0.17, 0.42, -0.6), 0.022, 6);
}

/** The cab face in a livery's front bands; `side` -1 the number over the left screen (125M), 1 the right one (088M). */
export function face440(front: Front440): SeriesCabFace {
  const rows = [...new Set([...PROFILE.map(([y]) => y), LOW.top, ...front.bands.map((b) => b[0]).filter((y) => y > B), SCREEN[0] - 0.045, SCREEN[1] + 0.045, CHANNEL.top])].sort((a, b) => a - b);
  return {
    dJoin: JOIN, dSide: 0.2, reach: REACH, roofFrom: 3.84, first: tipD(7.25), bulge: 0.02, tolerance: 0.02, cols: [4, 3, 1, 1], profile: PROFILE, rows, openBottom: true,
    // the corners tight at the belt, the dome's rounding wider into the roof
    corner: [[B, 0.15], [SCREEN[1], 0.15], [3.45, 0.2], [3.62, 0.3], [3.75, 0.28], [3.85, 0.16], [C, 0.04]],
    masks: PANES.map((p) => ({ lat: [p.lat[0] - 0.045, p.lat[1] + 0.045] as const, y: [p.y[0] - 0.045, p.y[1] + 0.045] as const, r: p.r + 0.045, mat: "screenRubber" })),
    panes: PANES,
    layers: [
      { mat: NOSE_HOLE, name: "channel", where: { face: true, y: [0, CHANNEL.top] }, inside: (q) => Math.abs(q.lat) < CHANNEL.hw && q.y < CHANNEL.top },
      { mat: NOSE_HOLE, name: "coupler opening", where: { face: true, y: [0, LOW.top] }, inside: (q) => Math.abs(q.lat) < LOW.hw && q.y < LOW.top - Math.max(0, Math.abs(q.lat) - LOW.hw + LOW.cut) },
    ],
    // pivoted over the screens, hanging down
    wipers: [[[-0.6, 3.22], [-0.62, 2.55]], [[0.7, 3.22], [1.02, 2.7]]],
    lodGlass: { hw: 1.28, y: SCREEN },
    lodPaint: [{ lat: [-CHANNEL.hw, CHANNEL.hw], y: [B, GATE.foot], mat: "recess" }],
    fittings: (m, n) => {
      const f = new Front(m, n);
      m.scope("gangway", () => channel(f, rows, front));
      m.scope("lamps", () => lamps(f));
      m.scope("buffing gear", () => buffing(f));
      m.scope("coupler", () => coupler(f));
    },
  };
}
