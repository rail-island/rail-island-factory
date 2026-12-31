// The laminate cab end of the CD 814 and 914 "Regionova" (cd814.ts), fitted to the photographs of one unit,
// 814 060-0 and 914 060-9 (assets/cd-814/SOURCES.md): both cameras solved together from the buffers (1.75 m
// apart), the windscreen's and the lamps' pairs and the windows of both cars (most residuals under 2 px).
// Measured heights over the rail: the windscreen 2.03 to 3.11 m, 2.21 m wide at its foot and 2.46 m at its head,
// raked 0.28 m; the lamps 0.88 m either side of the middle at 1.85 and 1.59 m; the mask's foot 1.42 m; the number
// 1.26 m; the bumper's edge 0.98 m with the sloped front panel set back under it between two cheeks; the lower
// edge sweeping from 0.21 m at the front corners up to 0.78 m at the door; the top lamp 3.24 m, the roof 3.43 m.
// d is the distance back from the face, lat to the viewer's right.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./csdCoachParts.ts";
import { CabNose, NOSE_HOLE, inRoundRect, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";
import { block } from "./vehicleParts.ts";
import { regionova, type RegionovaInk } from "./cd814Marks.ts";

/** Where the cab meets the body, back from the face: just ahead of the front door. */
export const D_JOIN = 1.3;
export const EAVE = 3.04;
/** The top of the painted shoulder, over which the roof's own colour starts. */
export const SHOULDER = 3.24;
export const CROWN = 3.43;
/** The body's low ends: the front one under the door and the cab. */
export const FRONT_LOW = 0.78;
/** The body's half widths: [y, half width]. */
export const HALF: Pt[] = [[0.18, 1.5], [EAVE, 1.5], [3.14, 1.46], [SHOULDER, 1.34], [3.34, 1.0], [3.4, 0.6], [CROWN, 0]];

export const PROFILE: Pt[] = [[0.18, 0.03], [0.98, 0.0], [1.42, 0.0], [2.03, 0.03], [3.11, 0.27], [SHOULDER, 0.33], [3.34, 0.5], [3.4, 0.75], [CROWN, D_JOIN]];
export const CORNER: Pt[] = [[0.18, 0.42], [2.03, 0.42], [3.11, 0.38], [SHOULDER, 0.34], [3.34, 0.3], [CROWN, 0.02]];
export const CORNER_DEPTH: Pt[] = [[0.18, 0.3], [2.03, 0.27], [3.11, 0.2], [SHOULDER, 0.2], [3.34, 0.15], [CROWN, 0.02]];
export const BULGE = 0.05;
export const ROWS = [0.18, 0.55, 0.98, 1.42, 1.72, 2.03, 2.4, 2.8, EAVE, 3.11, 3.14, SHOULDER, 3.34, 3.4, CROWN];

/** What a livery paints on the cab. */
export interface CabPaint {
  face: string;
  /** Paint below a height on the whole cab and its front panel. */
  lower?: readonly [number, string];
  mask: string;
  maskShade: string;
  /** The step slot in the front corner. */
  slot: string;
  cap: string;
  roof: string;
  /** The number's paint. */
  ink: string;
  /** The front panel under the bumper and its lowest strip. */
  panel: string;
  panelEdge?: string;
  /** The field round the cab side window, its front edge raked with the window: [y0, y1, mat]. */
  cabSide?: ReadonlyArray<readonly [number, number, string]>;
  /** The sign on the mask: the regionova word, or the emblem alone in this paint. */
  sign: RegionovaInk | string;
}

const lerp = (pts: readonly Pt[], x: number): number => {
  if (x <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (x <= b[0]) return a[1] + ((x - a[0]) / Math.max(1e-9, b[0] - a[0])) * (b[1] - a[1]);
  }
  return pts[pts.length - 1]![1];
};

/** The lower edge's height: by the distance back along the side, and rising from the front panel's foot across the cheeks. */
const EDGE: Pt[] = [[0.05, 0.2], [0.33, 0.59], [0.66, 0.7], [0.99, FRONT_LOW], [2, FRONT_LOW]];
const edgeY = (d: number, lat: number): number => Math.max(lerp(EDGE, d), 0.2 + Math.max(0, Math.min(1.45, Math.abs(lat)) - 1.05) * 0.92);
/** The opening of the front panel between the cheeks. */
const PANEL = { hw: 1.04, top: 0.98 };
/** The set-back panel: [y, d], top first. */
const PANEL_PROFILE: Pt[] = [[0.98, 0.24], [0.88, 0.23], [0.85, 0.17], [0.77, 0.16], [0.74, 0.11], [0.33, 0.085], [0.2, 0.07]];

const wsHalf = (y: number): number => 1.106 + (y - 2.03) * 0.116;
function inScreen(q: NoseQuery, side: number, foot: number, head: number, r: number): boolean {
  const al = Math.abs(q.lat), y0 = 2.03 + foot, y1 = 3.11 - head, hw = wsHalf(q.y) - side;
  if (q.side || al > hw || q.y < y0 || q.y > y1) return false;
  return !(al > hw - r && q.y > y1 - r) || Math.hypot(al - (hw - r), q.y - (y1 - r)) <= r;
}
function inMask(q: NoseQuery): boolean {
  const al = Math.abs(q.lat), y0 = 1.415, r = 0.13, hw = 1.1;
  if (q.side || al > hw || q.y < y0 || q.y > 2.03) return false;
  return !(al > hw - r && q.y < y0 + r) || Math.hypot(al - (hw - r), q.y - (y0 + r)) <= r;
}
/** The silver cap over the windscreen, its upper edge falling to the corners. */
const inCap = (q: NoseQuery): boolean => !q.side && Math.abs(q.lat) < 1.235 && q.y >= 3.11 && q.y < 3.35 - 0.13 * (q.lat / 1.235) ** 2;

/** The cab side window: 0.62 m wide, 0.89 m tall, its front edge raked with the windscreen, round corners. */
export const CAB_WIN = { y0: 2.03, y1: 2.92, rear: 0.98, front: (y: number): number => 0.35 + (y - 2.03) * 0.13 };
function inCabWin(q: NoseQuery, inset: number): boolean {
  if (q.d < 0.3) return false;
  const f = CAB_WIN.front(q.y), w = 0.6;
  const x = ((q.d - f) / (CAB_WIN.rear - f)) * w;
  return inRoundRect(x, q.y, w / 2, (CAB_WIN.y0 + CAB_WIN.y1) / 2, w / 2 - inset, (CAB_WIN.y1 - CAB_WIN.y0) / 2 - inset, 0.13 - inset);
}

function layers(p: CabPaint, blind: boolean): NoseLayer[] {
  const out: NoseLayer[] = [];
  if (p.lower) {
    const y = p.lower[0];
    out.push({ mat: p.lower[1], name: "lower", inside: (q) => q.y < y });
  }
  for (const [y0, y1, mat] of p.cabSide ?? []) {
    // the field's front edge runs 0.1 m ahead of the window's, its upper corner rounded
    out.push({ mat, name: `cab side ${mat}`, inside: (q) => q.y >= y0 && q.y < y1 && q.d >= CAB_WIN.front(Math.max(2.03, q.y)) - 0.08 + Math.max(0, q.y - 2.9) * 0.8 && Math.abs(q.lat) > 1.3 });
  }
  out.push(
    { mat: p.roof, name: "roof", inside: (q) => q.y >= SHOULDER },
    { mat: p.cap, name: "cap", inside: inCap },
    { mat: p.mask, name: "mask", inside: inMask },
    { mat: p.maskShade, name: "mask fold", inside: (q) => !q.side && Math.abs(q.lat) < 0.94 && q.y > 1.925 && q.y < 1.96 },
    { mat: "black", name: "windscreen frame", inside: (q) => inScreen(q, 0, 0, 0, 0.05) },
    { mat: "glass", name: "windscreen glass", inside: (q) => inScreen(q, 0.07, 0.11, 0.08, 0.05) },
  );
  if (blind) out.push({ mat: "sunBlind", name: "sun blind", inside: (q) => !q.side && Math.abs(q.lat) < 1.02 && q.y > 2.62 && q.y < 2.98 });
  out.push(
    { mat: "black", name: "cab side frame", inside: (q) => inCabWin(q, 0) },
    { mat: "cabTrim", name: "cab side trim", inside: (q) => inCabWin(q, 0.022) },
    { mat: "glass", name: "cab side glass", inside: (q) => inCabWin(q, 0.05) },
    { mat: p.slot, name: "marker slot", inside: (q) => Math.abs(q.lat) > 1.25 && q.d > 0.13 && q.d < 0.34 && q.y > 0.6 && q.y < 0.7 },
    { mat: NOSE_HOLE, name: "sweep", inside: (q) => q.y < edgeY(q.d, q.lat) },
    { mat: NOSE_HOLE, name: "front opening", inside: (q) => !q.side && Math.abs(q.lat) < PANEL.hw && q.y < PANEL.top },
  );
  return out;
}

/** The cab nose as cd814.ts and its distant model share it. */
export const noseSpec = (xTip: number) => ({ e: 1, xTip, dJoin: D_JOIN, dSide: 0.5, profile: PROFILE, half: HALF, corner: CORNER, cornerDepth: CORNER_DEPTH, bulge: BULGE, rows: ROWS });

/** The cab end at +X, its face at xTip, the buffers' heads at xTip + buf. `blind`: the sun blind half down. */
export function cd814Cab(m: MeshBuilder, xTip: number, buf: number, p: CabPaint, number: string, blind: boolean): void {
  const n = new CabNose(m, { ...noseSpec(xTip), base: p.face, layers: layers(p, blind), cols: [6, 3, 1, 3], tolerance: 0.018, capTop: p.roof, noBottomCap: true, rowCrossings: true });
  const X = (d: number): number => xTip - d;
  m.scope("skin", () => n.draw());

  // the lower edge's points on both sides, from the front panel round the corner to the join
  const us = [1.15, 1.3, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];
  const rim = us.map((u): Vec3 => {
    let y = 0.5;
    for (let i = 0; i < 40; i++) {
      const q = n.at(u, y);
      y = (y + edgeY(q.d, q.lat)) / 2;
    }
    const q = n.at(u, y).p;
    return [q[0], q[1] + 0.004, Math.abs(q[2]) - 0.004];
  });
  m.scope("underside", () => {
    // behind the front panel in the middle, out to the skin's edge at the cheeks
    const panelD = (y: number): number => lerp(PANEL_PROFILE.map(([py, d]): Pt => [py, d]).sort((q, w) => q[0] - w[0]), y);
    const inner = rim.map((q): Vec3 => [Math.min(q[0], X(panelD(q[1]) + 0.012)), q[1], PANEL.hw]);
    const foot: Vec3 = [X(0.071), 0.2, PANEL.hw];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => m.facets("underframe", [a, b, c, a, c, d], [-0.5, -1, 0]);
    const mir = (q: Vec3): Vec3 => [q[0], q[1], -q[2]];
    for (let i = -1; i + 1 < rim.length; i++) {
      const [a, b] = [i < 0 ? foot : inner[i]!, inner[i + 1]!];
      const [oa, ob] = [i < 0 ? foot : rim[i]!, rim[i + 1]!];
      quad(a, mir(a), mir(b), b);
      quad(oa, a, b, ob);
      quad(mir(oa), mir(a), mir(b), mir(ob));
    }
  });
  const low = p.lower ? p.lower[1] : p.panel;
  m.scope("front panel", () => {
    const hw = PANEL.hw + 0.004;
    for (let i = 0; i + 1 < PANEL_PROFILE.length; i++) {
      const [ya, da] = PANEL_PROFILE[i]!, [yb, db] = PANEL_PROFILE[i + 1]!;
      const mat = p.panelEdge && ya < 0.4 ? p.panelEdge : p.panel;
      m.facets(mat, [[X(da), ya, -hw], [X(da), ya, hw], [X(db), yb, hw], [X(da), ya, -hw], [X(db), yb, hw], [X(db), yb, -hw]], [1, 0, 0]);
    }
    // the bumper's underside over the panel and the cheeks' inner walls
    const lats = [-hw, -0.7, -0.35, 0, 0.35, 0.7, hw];
    for (let i = 0; i + 1 < lats.length; i++) {
      const [a, b] = [lats[i]!, lats[i + 1]!], y = PANEL.top + 0.003;
      const [da, db] = [n.at(n.uAt(a, y), y).d, n.at(n.uAt(b, y), y).d];
      m.facets(p.face, [[X(da), y, a], [X(0.23), y, a], [X(0.23), y, b], [X(da), y, a], [X(0.23), y, b], [X(db), y, b]], [0, -1, 0]);
    }
    for (const s of [-1, 1])
      for (let i = 0; i + 1 < PANEL_PROFILE.length; i++) {
        const [ya, da] = PANEL_PROFILE[i]!, [yb, db] = PANEL_PROFILE[i + 1]!;
        const [fa, fb] = [n.at(n.uAt(PANEL.hw, ya), ya).d, n.at(n.uAt(PANEL.hw, yb), yb).d];
        const z = s * PANEL.hw;
        m.facets(low, [[X(fa), ya, z], [X(da), ya, z], [X(db), yb, z], [X(fa), ya, z], [X(db), yb, z], [X(fb), yb, z]], [0, 0, -s]);
      }
    // the socket plate low in the middle
    m.slab("tank", [[X(0.09), 0.66, -0.09], [X(0.09), 0.66, 0.09], [X(0.06), 0.37, 0.09], [X(0.06), 0.37, -0.09]], [-0.02, 0, 0]);
  });
  m.scope("seams", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.503;
      const strip = (x0: number, x1: number, y0: number, y1: number) => m.facets("seam", [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s]);
      strip(X(1.113), X(1.1), FRONT_LOW + 0.01, EAVE);
      strip(X(1.095), X(0.36), 0.974, 0.984);
    }
  });
  const ring = (rx: number, ry: number, k: number, lean = 0): Pt[] => Array.from({ length: k }, (_, i): Pt => {
    const a = (2 * Math.PI * i) / k, u = rx * Math.cos(a), v = ry * Math.sin(a);
    return [u + lean * v, v];
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      m.scope(s < 0 ? "upper left" : "upper right", () => {
        n.lamp(s * 0.883, 1.846, 0.092, "lampWhite", "frame", 14, -0.012);
        // the red tail light shines through the same clear lens
        n.plate("lampTail", s * 0.883, 1.846, ring(0.045, 0.045, 10), 0.03, 0.004);
      });
      m.scope(s < 0 ? "lower left" : "lower right", () => n.lamp(s * 0.857, 1.592, 0.088, "lampWhite", "frame", 14, -0.012));
    }
    m.scope("top", () => {
      n.plate("black", 0, 3.235, ring(0.115, 0.075, 14), 0.014, 0.03);
      n.plate("lampWhite", 0, 3.235, ring(0.088, 0.054, 14), 0.02, 0.006);
    });
  });
  m.scope("sign", () => {
    if (typeof p.sign === "string") {
      const h = 0.2;
      n.decal(p.sign, emblem((-h * 1.5385) / 2, 1.62, h, false));
    } else for (const k of regionova(0.99, p.sign, true)) n.decal(k.mat, k.tris.map(([u, v]): Pt => [u - 0.43, v + 1.635]), 0.004);
  });
  m.scope("socket", () => {
    n.plate("black", 0, 1.495, [[-0.05, -0.075], [0.05, -0.075], [0.05, 0.08], [-0.05, 0.08]], 0.006, 0.02);
    n.plate("lettering", 0, 1.505, [[-0.036, -0.05], [0.036, -0.05], [0.036, 0.06], [-0.036, 0.06]], 0.012, 0.006);
  });
  m.scope("running number", () => {
    const h = 0.105, st = { width: 0.6, weight: 0.17, gap: 0.17 };
    n.decal(p.ink, letters(number, -1.06, 1.255, h, false, { ...st, width: (0.6 * 0.72) / wordWidth(number, h, st) }));
    // the shunter's notice on the other side: do not fly or gravity shunt
    const note = "NEODR\u00C1\u017DET - NESPOU\u0160T\u011AT", sn = { width: 0.5, weight: 0.17, gap: 0.2 };
    n.decal(p.ink, letters(note, 0.38, 1.265, 0.052, false, { ...sn, width: (0.5 * 0.7) / wordWidth(note, 0.052, sn) }));
  });
  m.scope("wiper", () => {
    const [a, b]: [Pt, Pt] = [[0.02, 2.07], [0.78, 2.2]];
    const t = 0.013;
    n.decal("rubber", [[a[0], a[1] - t], [b[0], b[1] - t], [b[0], b[1] + t], [a[0], a[1] - t], [b[0], b[1] + t], [a[0], a[1] + t]], 0.012);
  });
  m.scope("mirrors", () => {
    // folded against the cab side within the 3.1 m envelope, on two bent tubes from the pillar
    for (const s of [-1, 1]) {
      // CabNose's lat runs to the viewer's right, which is -z here
      const z = -s * 1.53, x = X(0.62);
      block(m, "black", x - 0.09, x + 0.09, 2.16, 2.5, ...((z > 0 ? [1.507, 1.546] : [-1.546, -1.507]) as [number, number]));
      for (const y of [2.62, 1.99]) {
        // round the corner clear of the skin
        const off = (u: number, k: number): Vec3 => {
          const q = n.at(s * u, y).p, nn = n.normal(s * u, y);
          return [q[0] + nn[0] * k, y, q[2] + nn[2] * k];
        };
        const bend = off(1.98, 0.03);
        m.rod("black", off(1.75, 0), off(1.75, 0.03), 0.018, 5);
        m.rod("black", off(1.75, 0.03), bend, 0.013, 5);
        m.rod("black", bend, [x, y, z], 0.013, 5);
      }
      m.rod("black", [x, 1.99, z], [x, 2.62, z], 0.013, 5);
    }
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const at = (y: number): Vec3 => {
        const q = n.at(s * 1.72, y), nn = n.normal(s * 1.72, y);
        return [q.p[0] + nn[0] * 0.035, y, q.p[2] + nn[2] * 0.035];
      };
      m.rod(p.face, at(1.45), at(1.86), 0.013, 6);
      for (const y of [1.455, 1.855]) {
        const o = at(y), q = n.at(s * 1.72, y).p;
        m.rod(p.face, [q[0], y, q[2]], o, 0.012, 5);
      }
      // the shunter's step bar hanging under the buffer
      const fx = X(-0.06);
      const pts: Vec3[] = [[X(0.05), 0.95, s * 1.01], [fx, 0.7, s * 0.95], [fx, 0.68, s * 0.5], [X(0.13), 0.76, s * 0.47]];
      for (let i = 0; i + 1 < pts.length; i++) m.rod(p.panel, pts[i]!, pts[i + 1]!, 0.014, 5);
    }
  });
  m.scope("buffers", () => {
    const head = xTip + buf, y = 1.04;
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        // the square-cornered rubber head, 0.44 by 0.36 m, its corners cut
        const pad: Pt[] = [[-0.22, -0.09], [-0.13, -0.18], [0.13, -0.18], [0.22, -0.09], [0.22, 0.09], [0.13, 0.18], [-0.13, 0.18], [-0.22, 0.09]];
        const at = (k: number): Pt[] => pad.map(([a, b]): Pt => [z + a * k, y + b * k]);
        m.sweep("rubber", "x", at(1), head - 0.1, at(1), head - 0.025);
        m.sweep("rubber", "x", at(1), head - 0.025, at(0.86), head);
        m.sweep("rubber", "x", at(0.6), head - 0.16, at(1), head - 0.1);
        const tube = ngon(10, 0.095, 0, z, y);
        m.sweep("coupler", "x", tube, X(0.12), tube, head - 0.13);
        m.sweep("underframe", "x", ngon(4, 0.19, Math.PI / 4, z, y - 0.01), X(0.21), ngon(4, 0.17, Math.PI / 4, z, y - 0.01), X(-0.09));
      });
  });
  m.scope("coupling", () => {
    const x = xTip + 0.06;
    block(m, "black", X(0.1), X(-0.03), 0.93, 1.15, -0.16, 0.16);
    block(m, "coupler", X(0.02), xTip + buf - 0.16, 0.98, 1.08, -0.045, 0.045);
    m.rod("coupler", [xTip + 0.2, 1.0, 0.0], [xTip + 0.2, 0.86, 0.0], 0.04, 6);
    for (const z of [-0.06, 0.06]) m.rod("coupler", [xTip + 0.17, 1.03, z], [x, 0.7, z * 1.2], 0.016, 5);
    m.rod("coupler", [x, 0.72, -0.1], [x, 0.72, 0.1], 0.03, 6);
    m.rod("coupler", [x, 0.72, 0], [x + 0.02, 0.5, 0.03], 0.018, 5);
  });
  m.scope("hoses", () => {
    for (const [z0, out] of [[0.6, 1], [0.46, 1], [-0.52, -1], [-0.68, -1]] as Array<[number, number]>) {
      const pts: Vec3[] = [[X(0.1), 0.86, z0], [X(-0.01), 0.82, z0], [X(-0.09), 0.72, z0 - out * 0.05], [X(-0.11), 0.56, z0 - out * 0.1], [X(-0.06), 0.38, z0 - out * 0.03]];
      m.rod("hoseRed", pts[0]!, pts[1]!, 0.026, 6);
      for (let i = 1; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.024, 6);
      const q = pts[4]!;
      m.rod("hoseRed", q, [q[0] + 0.01, q[1] - 0.035, q[2] + out * 0.05], 0.03, 6);
    }
  });
}
