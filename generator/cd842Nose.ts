// The cab ends of the CD class 842 (cd842.ts), from the buffers to the seam behind the cab: the flat face in its
// rolled rim, two tall windscreens in dark rubber close to the gangway door, the sills under them, the folded gangway
// plate between the lamp pods, the lamp box faired into the domed roof, the plate buffers and the curved snowplough.
//
// Measured with the cameras of ten photographs fitted together (assets/cd-842/SOURCES.md; residuals 1 - 2 px at
// 60 - 150 px/m, about 2 cm), the published 25.2 m over the buffers held fixed. In metres, d behind the end wall:
//
// - the face's flat panel to |z| 1.19 and y 3.44, the cab sides opening from 1.27 m at the face to 1.44 m at d 0.6;
//   the face ends at 1.20 m, below it the wall stands 0.18 m back; the dome reaches the roof's crown at d 0.72;
// - the windscreens |z| 0.486 - 1.09, y 2.29 - 3.285; the door |z| 0.31 to 3.285, its window 0.20, 2.37 - 3.17;
// - the sills |z| 0.35 - 1.285, y 2.05 - 2.165; the black gangway buffer |z| 0.55, y 2.06 - 2.31, 0.13 m out;
// - the lamps |z| 0.985, y 1.667 and 1.40, on pods 6 cm proud; the plate |z| 0.57, 1.22 - 1.74, its shoulders cut;
// - the lamp box |z| 0.246, y 3.503 - 3.769, its front at d 0.075, its top meeting the dome at d 0.52;
// - the buffer plates |z| 0.55 - 1.34, y 0.86 - 1.205, their inner upper corner cut;
// - the plough |z| 1.24 at y 0.62 (d 0.29), 1.12 at 0.27 (d 0.50), its lip 0.95 at 0.16 (d 0.42).
//
// Everything is drawn in the viewer's frame of one end: lat to the viewer's right, y up, d back from the end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, type NoseLayer, type Pt } from "./cabNose.ts";
import { emblem, emblemWidth } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";

/** Half the body's width, the end walls apart, the seam behind the cab. */
export const HW = 1.44;
export const BODY_842 = 24.43;
export const SEAM = 0.72;
/** The band's foot and head (red cars), the navy line's foot (blue cars). */
export const BAND = [1.185, 1.8] as const;
export const LINE = 1.655;

/** How one livery paints an end. */
export interface NosePaint {
  low: string;
  band: string;
  /** The line under the windows, from LINE to the band's head. */
  line?: string;
  high: string;
  /** The front number's ink, the emblem's and where it stands (on the plate, or right of the door). */
  emblemInk: string;
  emblemOnPlate: boolean;
  plough: string;
  lip: string;
  /** One LED lamp in the roof's box (the blue cars) or a pair. */
  oneLamp: boolean;
  /** The lamps from the top down: the blue cars' red light shines above. */
  lamps: readonly [string, string];
  horn: string;
  mirrors: boolean;
  cooler: "scoop" | "dome";
}

/** The body's section from the eave up: [y, half width], ascending. */
export const ROOF: Pt[] = [[3.2, 1.44], [3.3, 1.41], [3.38, 1.377], [3.44, 1.342], [3.53, 1.275], [3.6, 1.21], [3.68, 1.1], [3.75, 0.94], [3.8, 0.69], [3.845, 0.12]];

const FACE_FOOT = 1.2;
/** The cab side's lateral position at d: the corner's end, then the straight run to the full width. */
const CORNER_D = 0.07, CORNER_LAT = 1.27, RUN_END = 0.6;
export const sideLat = (d: number): number => CORNER_LAT + (HW - CORNER_LAT) * Math.min(1, Math.max(0, (d - CORNER_D) / (RUN_END - CORNER_D)));

const tris = (p: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
};
/** A rounded rectangle, counter-clockwise, n steps a corner. */
export function round(u0: number, u1: number, v0: number, v1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  const c: ReadonlyArray<readonly [number, number, number]> = [[u1 - r, v0 + r, -0.5], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 0.5], [u0 + r, v0 + r, 1]];
  for (const [cu, cv, a0] of c)
    for (let k = 0; k <= n; k++) {
      const a = (a0 + k / n / 2) * Math.PI;
      out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]);
    }
  return out;
}
/** A convex polygon cut to v0..v1. */
function cut(poly: readonly Pt[], v0: number, v1: number): Pt[] {
  let ring: Pt[] = [...poly];
  const lines: ReadonlyArray<readonly [number, number]> = [[v0, 1], [v1, -1]];
  for (const [h, up] of lines) {
    const out: Pt[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
      const ina = up * (a[1] - h) >= 0, inb = up * (b[1] - h) >= 0;
      if (ina) out.push(a);
      if (ina !== inb) { const t = (h - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), h]); }
    }
    ring = out;
  }
  return ring;
}
/** The strip between two outlines of as many points. */
export function between(a: readonly Pt[], b: readonly Pt[], closed = true): Pt[] {
  const out: Pt[] = [];
  const n = a.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    out.push(a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!);
  }
  return out;
}

/** One end's drawing frame. */
class End {
  constructor(readonly m: MeshBuilder, readonly e: number) {}
  at(lat: number, y: number, d: number): Vec3 {
    return [this.e * (BODY_842 / 2 - d), y, -this.e * lat];
  }
  /** Triangles (lat, y) on the plane d, facing out. */
  lay(mat: string, t: readonly Pt[], d: number): void {
    this.m.facets(mat, t.map((p) => this.at(p[0], p[1], d)), [this.e, 0, 0]);
  }
  /** A polygon standing on the face: its front at d, its walls back to `back`. */
  plate(mat: string, p: readonly Pt[], d: number, back: number): void {
    this.lay(mat, tris(p), d);
    const cl = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!;
      const n: Vec3 = [0, (a[1] + b[1]) / 2 - cy, -this.e * ((a[0] + b[0]) / 2 - cl)];
      const A = this.at(a[0], a[1], d), B = this.at(b[0], b[1], d), C = this.at(b[0], b[1], back), D = this.at(a[0], a[1], back);
      this.m.facets(mat, [A, B, C, A, C, D], n);
    }
  }
  /** A box of lat, y and d ranges. */
  box(mat: string, l0: number, l1: number, y0: number, y1: number, d0: number, d1: number): void {
    this.m.slab(mat, [this.at(l0, y0, d0), this.at(l1, y0, d0), this.at(l1, y1, d0), this.at(l0, y1, d0)], [-this.e * (d1 - d0), 0, 0]);
  }
  /** A quad facing along n, given in the end's frame (lat, y, out of the face). */
  quad(mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
    const A = this.at(a[0], a[1], a[2]), B = this.at(b[0], b[1], b[2]), C = this.at(c[0], c[1], c[2]), D = this.at(d[0], d[1], d[2]);
    this.m.facets(mat, [A, B, C, A, C, D], [this.e * n[2], n[1], -this.e * n[0]]);
  }
  tube(mat: string, pts: readonly Vec3[], r: number, n = 5): void {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!;
      this.m.rod(mat, this.at(a[0], a[1], a[2]), this.at(b[0], b[1], b[2]), r, n, i === 1 || i === pts.length - 1);
    }
  }
  /** A ring standing on the face, its bore open to the lens. */
  ring(mat: string, lat: number, y: number, ro: number, ri: number, d0: number, d1: number): void {
    const n = 12, o = ngon(n, ro, 0, lat, y), i = ngon(n, ri, 0, lat, y);
    this.lay(mat, between(o, i), d0);
    for (let k = 0; k < n; k++) {
      const a = o[k]!, b = o[(k + 1) % n]!;
      this.quad(mat, [a[0], a[1], d0], [b[0], b[1], d0], [b[0], b[1], d1], [a[0], a[1], d1], [a[0] + b[0] - 2 * lat, a[1] + b[1] - 2 * y, 0]);
    }
  }
  disc(mat: string, lat: number, y: number, r: number, d0: number, d1: number, n: number): void {
    const [a, b] = [this.at(0, 0, d0)[0], this.at(0, 0, d1)[0]].sort((p, q) => p - q) as [number, number];
    const g = ngon(n, r, Math.PI / n, -this.e * lat, y);
    this.m.sweep(mat, "x", g, a, g, b);
  }
}

/** The painted shell: the flat face, its corners, the opening cab sides, the dome, and the wall under the face. */
function shell(m: MeshBuilder, e: number, p: NosePaint): void {
  const layers: NoseLayer[] = [{ mat: p.band, inside: (q) => q.y >= BAND[0] && q.y <= BAND[1], where: { y: [BAND[0], BAND[1]] } }];
  if (p.line) layers.push({ mat: p.line, inside: (q) => q.y >= LINE && q.y <= BAND[1], where: { y: [LINE, BAND[1]] } });
  layers.push({ mat: p.low, name: "under wall", inside: (q) => q.y <= BAND[0], where: { y: [0, BAND[0]] } });
  new CabNose(m, {
    e, xTip: BODY_842 / 2, dJoin: SEAM, dSide: RUN_END,
    profile: [[0.84, 0.46], [0.98, 0.19], [BAND[0], 0.18], [FACE_FOOT, 0], [3.44, 0], [3.485, 0.02], [3.53, 0.075], [3.6, 0.185], [3.68, 0.335], [3.75, 0.49], [3.8, 0.61], [3.845, 0.7]],
    half: [[0.84, HW], ...ROOF.map((q): Pt => [q[0], q[1]])],
    corner: [[3.12, 0.08], [3.2, 0.1], [3.3, 0.16], [3.38, 0.27], [3.44, 0.44], [3.53, 0.56], [3.65, 0.6], [3.8, 0.4]],
    cornerDepth: [[BAND[0], 0.05], [FACE_FOOT, CORNER_D], [3.12, CORNER_D], [3.2, 0.1], [3.3, 0.17], [3.38, 0.26], [3.44, 0.34], [3.53, 0.4], [3.65, 0.33], [3.75, 0.2], [3.845, 0.02]],
    planInset: [[3.12, HW - CORNER_LAT], [3.25, 0.15], [3.44, 0.11], [3.6, 0.06], [3.75, 0], [3.845, 0]],
    rows: [0.84, 0.98, BAND[0], FACE_FOOT, ...(p.line ? [LINE] : []), BAND[1], 3.12, 3.2, 3.3, 3.38, 3.44, 3.485, 3.53, 3.6, 3.68, 3.75, 3.8, 3.845],
    base: p.high, layers, cols: [2, 4, 1, 1],
  }).draw();
}

/** A pane in its rubber on the face. */
function pane(g: End, l0: number, l1: number, y0: number, y1: number, r: number): void {
  const w = 0.028, d = -0.008;
  g.m.scope("rubber", () => {
    // the profile stands out and falls in to the glass
    const o = round(l0, l1, y0, y1, r), i = round(l0 + w, l1 - w, y0 + w, y1 - w, r - w * 0.6), out = -0.022;
    const a = round(l0 + 0.009, l1 - 0.009, y0 + 0.009, y1 - 0.009, r - 0.005);
    for (let k = 0; k < o.length; k++) {
      const j = (k + 1) % o.length, n: Vec3 = [((o[k]![0] + o[j]![0]) - (l0 + l1)) * 0.8, ((o[k]![1] + o[j]![1]) - (y0 + y1)) * 0.8, 1];
      g.quad("rubber", [o[k]![0], o[k]![1], 0.004], [o[j]![0], o[j]![1], 0.004], [a[j]![0], a[j]![1], out], [a[k]![0], a[k]![1], out], n);
      g.quad("rubber", [a[k]![0], a[k]![1], out], [a[j]![0], a[j]![1], out], [i[j]![0], i[j]![1], d], [i[k]![0], i[k]![1], d], [0, 0, 1]);
    }
  });
  g.m.scope("glass", () => g.lay("glass", tris(round(l0 + w - 0.004, l1 - w + 0.004, y0 + w - 0.004, y1 - w + 0.004, r - w * 0.6)), d));
}

/** A wiper: its arm from the spindle at the pane's foot, and the blade. */
function wiper(g: End, foot: Pt, tip: Pt, s: number): void {
  g.disc("black", foot[0], foot[1], 0.02, -0.04, 0.01, 6);
  g.tube("black", [[foot[0], foot[1], -0.035], [tip[0], tip[1], -0.035]], 0.011, 3);
  g.tube("black", [[tip[0] + s * 0.02, tip[1] - 0.3, -0.03], [tip[0] - s * 0.015, tip[1] + 0.32, -0.03]], 0.012, 3);
}

function face(g: End, p: NosePaint, number: string): void {
  const m = g.m;
  // the rim the panel lies in, rolled round the two windscreens and the door from sill to sill
  m.scope("rim", () => {
    const arch = (l: number, top: number, r: number): Pt[] => round(-l, l, 1.9, top, r, 5).slice(6, 18).map((q): Pt => [q[0], q[1]]);
    const a: Pt[] = [[1.215, 2.165], ...arch(1.215, 3.462, 0.3), [-1.215, 2.165]], b: Pt[] = [[1.185, 2.165], ...arch(1.185, 3.43, 0.275), [-1.185, 2.165]], c: Pt[] = [[1.145, 2.165], ...arch(1.145, 3.39, 0.24), [-1.145, 2.165]];
    for (let k = 0; k + 1 < a.length; k++) {
      const n: Vec3 = [a[k]![0] + a[k + 1]![0], a[k]![1] + a[k + 1]![1] - 5.6, 2];
      g.quad(p.high, [a[k]![0], a[k]![1], 0.014], [a[k + 1]![0], a[k + 1]![1], 0.014], [b[k + 1]![0], b[k + 1]![1], -0.022], [b[k]![0], b[k]![1], -0.022], n);
      g.quad(p.high, [b[k]![0], b[k]![1], -0.022], [b[k + 1]![0], b[k + 1]![1], -0.022], [c[k + 1]![0], c[k + 1]![1], 0.002], [c[k]![0], c[k]![1], 0.002], [-n[0], -n[1], 2]);
    }
  });
  m.scope("windscreens", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "windscreen right" : "windscreen left", () => {
        pane(g, ...(s > 0 ? [0.486, 1.09] : [-1.09, -0.486]) as [number, number], 2.29, 3.285, 0.085);
        m.scope("wiper", () => wiper(g, [s * 0.76, 2.235], s > 0 ? [0.6, 2.75] : [-0.98, 2.75], s));
      });
  });
  m.scope("gangway door", () => {
    m.scope("seal", () => {
      const u = (l: number, t: number, r: number): Pt[] => [[l, 1.745], ...round(-l, l, 1.7, t, r, 4).slice(5, 15), [-l, 1.745]];
      g.lay("rubber", between(u(0.318, 3.293, 0.16), u(0.283, 3.258, 0.13), false), -0.007);
    });
    m.scope("window", () => pane(g, -0.203, 0.203, 2.37, 3.168, 0.075));
  });
  m.scope("sills", () => { for (const s of [-1, 1]) g.box(p.high, s * 0.36, s * 1.268, 2.05, 2.165, -0.05, 0.075); });
  m.scope("gangway buffer", () => {
    g.box("black", -0.34, 0.55, 2.06, 2.315, -0.14, 0.01);
    g.box("cooler", -0.55, -0.345, 2.075, 2.3, -0.12, 0.01);
    for (const l of [-0.05, 0.36]) g.box("cooler", l, l + 0.014, 2.065, 2.31, -0.145, -0.135);
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) g.tube("rail842", [[s * 0.345, 2.02, -0.004], [s * 0.345, 2.02, -0.075], [s * 0.345, 1.835, -0.075], [s * 0.075, 1.765, -0.075], [s * 0.065, 2.02, -0.075], [s * 0.345, 2.02, -0.075]], 0.012, 4);
  });
  // paint that crosses the bands on a raised part
  const banded = (mat: string, poly: readonly Pt[], d: number, back: number): void => {
    g.plate(mat, poly, d, back);
    if (p.line) g.lay(p.line, tris(cut(poly, LINE, 9)), d - 0.003);
  };
  m.scope("gangway plate", () => {
    banded("plateSheet", [[0.575, 1.222], [0.575, 1.375], [0.49, 1.45], [0.49, 1.65], [0.42, 1.742], [-0.42, 1.742], [-0.49, 1.65], [-0.49, 1.45], [-0.575, 1.375], [-0.575, 1.222]], -0.042, 0.004);
    for (const s of [-1, 1]) g.box(p.band, s * 0.25, s * 0.29, 1.19, 1.31, -0.062, -0.03);
    g.box(p.low, -0.66, 0.66, 1.165, 1.215, -0.075, 0.03);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "lamps right" : "lamps left", () => {
      m.scope("pod", () => {
        const r = round(0.835, 1.6, 1.245, 1.793, 0.11, 3).slice(8).map((q): Pt => [s * q[0], q[1]]);
        banded(p.band, [...r, [s * 1.262, 1.245], [s * 1.262, 1.793]], -0.05, 0.02);
      });
      for (let k = 0; k < 2; k++) {
        const y = k === 0 ? 1.667 : 1.4;
        m.scope(k === 0 ? "upper lamp" : "lower lamp", () => {
          g.ring("black", s * 0.985, y, 0.127, 0.098, -0.098, -0.048);
          g.lay(p.lamps[k]!, tris(ngon(12, 0.099, 0, s * 0.985, y)), -0.0945);
          if (p.lamps[k] === "lampWhite") g.lay("frame", between(ngon(12, 0.05, 0, s * 0.985, y), ngon(12, 0.04, 0, s * 0.985, y)), -0.0975);
        });
      }
      m.scope("socket", () => { g.box(p.band, s * 0.64, s * 0.72, 1.45, 1.51, -0.055, 0); g.box("reflector", s * 0.645, s * 0.7, 1.455, 1.505, -0.06, -0.05); });
    });
  m.scope("cable holder", () => g.tube(p.band, [[-0.58, 1.44, -0.045], [-0.52, 1.44, -0.045], [-0.52, 1.72, -0.045], [-0.6, 1.72, -0.045], [-0.6, 1.62, -0.045], [-0.52, 1.6, -0.045]], 0.008, 4));
  if (p.mirrors)
    m.scope("line lamps", () => { for (const s of [-1, 1]) { g.box("lettering", s * 0.36, s * 0.43, 3.13, 3.26, -0.05, 0); g.box("cooler", s * 0.37, s * 0.42, 3.185, 3.2, -0.054, -0.048); } });
  m.scope("front number", () => {
    const h = 0.118, st = { weight: 0.17 };
    const k = 0.685 / wordWidth(number, h, st);
    g.lay("lettering", letters(number, 0, 0, h, false, st).map((q): Pt => [-1.19 + q[0] * k, 1.856 + q[1]]), -0.005);
  });
  m.scope("front emblem", () => {
    if (p.emblemOnPlate) g.lay(p.emblemInk, emblem(0.03 - emblemWidth(0.27) / 2, 1.335, 0.27, false), -0.046);
    else g.lay(p.emblemInk, emblem(0.68, 1.835, 0.178, false), -0.005);
  });
}

/** The cab's side window in the opening side, the end's numeral and the blue cars' mirror. */
function cabSide(g: End, p: NosePaint, end: string): void {
  const m = g.m;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right cab side" : "left cab side", () => {
      const k = (HW - CORNER_LAT) / (RUN_END - CORNER_D);
      const n: Vec3 = [g.e * k, 0, -g.e * s];
      const lay = (mat: string, t: readonly Pt[], proud: number): void => m.facets(mat, t.map((q) => g.at(s * (sideLat(q[0]) + proud), q[1], q[0])), n);
      m.scope("cab window", () => {
        const o = round(0.095, 0.5, 2.166, 2.992, 0.08), i = round(0.12, 0.475, 2.191, 2.967, 0.06);
        m.scope("rubber", () => lay("rubber", between(o, i), 0.012));
        m.scope("glass", () => lay("glass", tris(i), 0.008));
      });
      m.scope("cab numeral", () => {
        // the reader's right runs from the end wall back on the viewer's right side
        const t = letters(end, 0, 0, 0.145, false, { weight: 0.14 });
        lay("letteringDark", t.map((q): Pt => [(s > 0 ? q[0] : 0.08 - q[0]) + (p.mirrors ? 0.32 : 0.42), 1.4 + q[1]]), 0.005);
      });
      if (p.mirrors)
        m.scope("mirror", () => {
          const l = s * 1.53;
          g.tube("black", [[s * 1.29, 3.02, 0.12], [l, 3.02, 0.12], [l, 2.06, 0.12], [s * 1.29, 2.06, 0.12]], 0.012, 4);
          m.scope("head", () => g.box("black", s * 1.47, s * 1.547, 2.31, 2.76, 0.1, 0.27));
        });
    });
}

/** The lamp box standing out of the dome, and what stands on the cab's roof. */
function roof(g: End, p: NosePaint): void {
  const m = g.m;
  m.scope("lamp box", () => {
    const w = 0.246, w1 = 0.3, y0 = 3.5, y1 = 3.769, d0 = 0.075;
    g.lay(p.high, tris(round(-w, w, y0, y1, 0.02, 1)), d0);
    // the cheeks run back into the dome, a little wider there
    for (const s of [-1, 1]) {
      const a = g.at(s * w, y0, d0), b = g.at(s * w, y1, d0), c = g.at(s * w1, 3.775, 0.53), f = g.at(s * w1, 3.5, 0.53);
      m.facets(p.high, [a, b, c, a, c, f], [0.1 * g.e, 0, -g.e * s]);
    }
    g.quad(p.high, [-w, y1, d0], [w, y1, d0], [w1, 3.775, 0.53], [-w1, 3.775, 0.53], [0, 1, 0]);
    g.quad(p.high, [-w, y0, d0], [w, y0, d0], [w1, y0, 0.53], [-w1, y0, 0.53], [0, -1, 0]);
    m.scope("lamp frame", () => g.plate("black", round(-0.222, 0.222, 3.528, 3.746, 0.095, 3), d0 - 0.014, d0 + 0.01));
    const zs = p.oneLamp ? [0] : [-0.108, 0.108];
    m.scope("roof lamps", () => { for (const z of zs) { g.lay("frame", tris(ngon(12, 0.096, 0, z, 3.637)), d0 - 0.018); g.lay("lampWhite", tris(ngon(12, 0.082, 0, z, 3.637)), d0 - 0.022); } });
  });
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const z = -g.e * s * 0.778, X = (d: number): number => g.at(0, 0, d)[0], r = (k: number) => ngon(8, k, 0, z, 3.89);
      const cone = (a: number, ra: number, b: number, rb: number, caps: boolean): void => { if (g.e > 0) m.sweep(p.horn, "x", r(ra), X(a), r(rb), X(b), caps); else m.sweep(p.horn, "x", r(rb), X(b), r(ra), X(a), caps); };
      cone(1.24, 0.024, 0.88, 0.034, false);
      cone(0.88, 0.034, 0.75, 0.1, true);
      g.lay("rubber", tris(ngon(8, 0.082, 0, s * 0.778, 3.89)), 0.746);
      g.box("black", s * 0.75, s * 0.806, 3.7, 3.88, 1.13, 1.18);
    }
  });
  m.scope("aerials", () => {
    if (p.oneLamp) {
      m.prism(p.high, ngon(8, 0.036, 0, g.at(0, 0, 0.27)[0], 0), 3.76, 4.13);
      g.tube("black", [[-0.17, 4.0, 0.27], [0.17, 4.03, 0.27]], 0.007, 4);
    } else {
      m.prism(p.high, ngon(8, 0.034, 0, g.at(0, 0, 0.42)[0], -g.e * 0.02), 3.77, 3.86);
      m.prism("black", ngon(6, 0.014, 0, g.at(0, 0, 0.42)[0], -g.e * 0.02), 3.86, 4.14);
      m.prism(p.high, ngon(5, 0.012, 0, g.at(0, 0, 0.47)[0], g.e * 0.2), 3.76, 4.0);
    }
  });
  m.scope("cooler", () => (p.cooler === "scoop" ? scoop(g) : dome(g)));
}

/** The red cars' cooler: a flat lid on two leaning cheeks, dark and open under its front edge. */
function scoop(g: End): void {
  const m = "coolerShell", d0 = 0.98, d1 = 1.65;
  g.quad(m, [-0.6, 4.09, d0], [0.6, 4.09, d0], [0.62, 3.96, d1], [-0.62, 3.96, d1], [0, 1, 0]);
  g.quad(m, [-0.62, 3.96, d1], [0.62, 3.96, d1], [0.74, 3.78, d1], [-0.74, 3.78, d1], [0, 0.4, -1]);
  g.quad(m, [-0.6, 4.09, d0], [0.6, 4.09, d0], [0.6, 4.0, d0 - 0.02], [-0.6, 4.0, d0 - 0.02], [0, 0, 1]);
  g.quad("cooler", [-0.6, 3.985, d0], [0.6, 3.985, d0], [0.6, 3.76, d0 + 0.12], [-0.6, 3.76, d0 + 0.12], [0, 0, 1]);
  g.quad("cooler", [-0.6, 4.0, d0 - 0.02], [0.6, 4.0, d0 - 0.02], [0.6, 3.985, d0 + 0.12], [-0.6, 3.985, d0 + 0.12], [0, -1, 0]);
  for (const s of [-1, 1]) {
    g.quad(m, [s * 0.6, 4.09, d0], [s * 0.62, 3.96, d1], [s * 0.74, 3.76, d1], [s * 0.8, 3.75, d0 - 0.1], [s, 0.5, 0]);
    g.quad(m, [s * 0.6, 4.09, d0], [s * 0.8, 3.75, d0 - 0.1], [s * 0.56, 3.76, d0 - 0.1], [s * 0.53, 4.06, d0 - 0.005], [0, 0.2, 1]);
    g.quad("cooler", [s * 0.56, 3.76, d0 - 0.1], [s * 0.53, 4.06, d0 - 0.005], [s * 0.53, 4.06, d0 + 0.13], [s * 0.56, 3.76, d0 + 0.13], [-s, 0, 0]);
  }
}

/** The blue cars' white air conditioner: a low rounded hood with dark openings in its front. */
function dome(g: End): void {
  const rows: ReadonlyArray<readonly [number, number, number, number]> = [[3.78, 0.46, 1.08, 2.1], [3.94, 0.43, 1.15, 2.05], [4.05, 0.33, 1.32, 1.9]];
  const m = "coolerShell", k = 0.14;
  const ring = (r: readonly [number, number, number, number]): Vec3[] => [[-r[1] + k, r[0], r[2]], [r[1] - k, r[0], r[2]], [r[1], r[0], r[2] + k], [r[1], r[0], r[3]], [-r[1], r[0], r[3]], [-r[1], r[0], r[2] + k]];
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = ring(rows[i]!), b = ring(rows[i + 1]!);
    for (let j = 0; j < a.length; j++) {
      const q = (j + 1) % a.length;
      g.quad(m, a[j]!, a[q]!, b[q]!, b[j]!, [a[j]![0] + a[q]![0], 0.5, 3.0 - a[j]![2] - a[q]![2]]);
    }
  }
  const t = ring(rows[2]!);
  for (let j = 1; j + 1 < t.length; j++) g.m.facets(m, [g.at(t[0]![0], t[0]![1], t[0]![2]), g.at(t[j]![0], t[j]![1], t[j]![2]), g.at(t[j + 1]![0], t[j + 1]![1], t[j + 1]![2])], [0, 1, 0]);
  // the openings, on the front's upper slope
  for (const l of [-0.21, -0.07, 0.07, 0.21]) g.quad("cooler", [l - 0.052, 3.951, 1.159], [l + 0.052, 3.951, 1.159], [l * 0.85 + 0.045, 4.037, 1.292], [l * 0.85 - 0.045, 4.037, 1.292], [0, 1, 1]);
  for (const s of [-1, 1]) for (const d of [1.4, 1.58]) g.quad("cooler", [s * 0.427, 3.955, d], [s * 0.427, 3.955, d + 0.12], [s * 0.353, 4.034, d + 0.1], [s * 0.353, 4.034, d + 0.02], [s, 1, 0]);
}

/** Under the face: the beam with the hook, the plate buffers, hoses, connectors, and the plough. */
function under(g: End, p: NosePaint): void {
  const m = g.m;
  m.scope("beam", () => {
    g.box(p.low, -0.5, 0.5, 0.86, 1.16, 0.06, 0.24);
    g.box("underframe", -1.2, 1.2, 0.72, 0.835, 0.3, 0.66);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "buffer right" : "buffer left", () => {
      const o: Pt[] = [[1.34, 0.865], [1.34, 1.195], [0.72, 1.205], [0.575, 1.03], [0.545, 0.86]];
      const q = o.map((r): Pt => [s * r[0], r[1]]);
      const mid = q.map((r): Pt => [s * 0.96 + (r[0] - s * 0.96) * 0.72, 1.03 + (r[1] - 1.03) * 0.72]);
      const tip = -(25.2 - BODY_842) / 2;
      // the plate is slightly bowed: a flat middle, its edges falling back 2 cm
      g.lay("bufferWorn", tris(mid), tip);
      for (let i = 0; i < q.length; i++) {
        const j = (i + 1) % q.length;
        g.quad("black", [q[i]![0], q[i]![1], tip + 0.02], [q[j]![0], q[j]![1], tip + 0.02], [mid[j]![0], mid[j]![1], tip], [mid[i]![0], mid[i]![1], tip], [0, 0, 1]);
      }
      g.plate("black", q, tip + 0.02, tip + 0.055);
      m.facets("black", tris(q).map((r) => g.at(r[0], r[1], tip + 0.055)), [-g.e, 0, 0]);
      // the case it slides in, deeper at the wall
      g.quad("black", [s * 0.76, 1.13, tip + 0.05], [s * 1.12, 1.13, tip + 0.05], [s * 1.18, 1.17, 0.2], [s * 0.68, 1.17, 0.2], [0, 1, 0]);
      g.quad("black", [s * 0.76, 0.95, tip + 0.05], [s * 1.12, 0.95, tip + 0.05], [s * 1.18, 0.87, 0.2], [s * 0.68, 0.87, 0.2], [0, -1, 0]);
      g.quad("black", [s * 1.12, 0.95, tip + 0.05], [s * 1.12, 1.13, tip + 0.05], [s * 1.18, 1.17, 0.2], [s * 1.18, 0.87, 0.2], [s, 0, 0]);
      g.quad("black", [s * 0.76, 0.95, tip + 0.05], [s * 0.76, 1.13, tip + 0.05], [s * 0.68, 1.17, 0.2], [s * 0.68, 0.87, 0.2], [-s, 0, 0]);
    });
  m.scope("coupling", () => {
    g.box("coupler", -0.17, 0.17, 0.985, 1.09, 0.0, 0.08);
    g.box("coupler", -0.045, 0.045, 0.98, 1.1, -0.2, 0.05);
    g.box("coupler", -0.045, 0.045, 1.05, 1.15, -0.26, -0.19);
    // the screw link hanging from the hook
    for (const s of [-1, 1]) g.tube("black", [[s * 0.07, 1.05, -0.16], [s * 0.075, 0.74, -0.13]], 0.02, 5);
    g.tube("black", [[-0.12, 0.74, -0.13], [0.12, 0.74, -0.13]], 0.034, 6);
    g.tube("coupler", [[0, 0.74, -0.13], [0, 0.44, -0.12]], 0.026, 6);
    g.box("black", -0.075, 0.075, 0.38, 0.47, -0.155, -0.09);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const l = s * (k === 0 ? 0.33 : 0.475), c = k === 0 ? "red842" : "yellow";
        g.tube(c, [[l, 0.8, 0.1], [l, 0.8, -0.05], [l + s * 0.02, 0.75, -0.09]], 0.03, 4);
        g.tube("black", [[l + s * 0.02, 0.75, -0.09], [l + s * 0.035, 0.62, -0.15], [l + s * 0.02, 0.42, -0.11], [l - s * 0.05, 0.33, 0.02]], 0.026, 4);
        g.tube(c, [[l + s * 0.01, 0.86, -0.02], [l + s * 0.02, 0.95, -0.03]], 0.01, 4);
      }
  });
  m.scope("connectors", () => {
    for (const s of [-1, 1]) {
      g.tube("red842", [[s * 1.02, 0.775, 0.16], [s * 1.29, 0.775, 0.16]], 0.056, 6);
      if (!p.mirrors) g.tube("yellow", [[s * 0.76, 0.79, 0.14], [s * 0.98, 0.785, 0.15]], 0.042, 5);
      g.tube("rail842", [[s * 1.31, 0.85, 0.22], [s * 1.31, 0.64, 0.12], [s * 1.2, 0.55, 0.06], [s * 0.76, 0.56, 0.06], [s * 0.72, 0.66, 0.1]], 0.012, 4);
    }
  });
  m.scope("plough", () => {
    // rows of [y, half width, d]: the sheet falls back from its upper edge, the lip bends forward again
    const rows: ReadonlyArray<readonly [number, number, number]> = [[0.625, 1.245, 0.27], [0.44, 1.19, 0.41], [0.27, 1.12, 0.47], [0.155, 0.94, 0.4]];
    const t = 0.03;
    for (let i = 0; i + 1 < rows.length; i++) {
      const [y1, w1, d1] = rows[i]!, [y0, w0, d0] = rows[i + 1]!;
      const lip = i === 2;
      const front = (l0: number, l1: number, u0: number, u1: number, mat: string): void => g.quad(mat, [l0, y0, d0], [l1, y0, d0], [u1, y1, d1], [u0, y1, d1], [0, 0, 1]);
      if (lip) { front(-0.86, 0.86, -0.98, 0.98, p.lip); for (const s of [-1, 1]) front(s * 0.86, s * w0, s * 0.98, s * w1, p.plough); } else front(-w0, w0, -w1, w1, p.plough);
      g.quad(p.plough, [-w0, y0, d0 + t], [w0, y0, d0 + t], [w1, y1, d1 + t], [-w1, y1, d1 + t], [0, 0, -1]);
      for (const s of [-1, 1]) g.quad(p.plough, [s * w0, y0, d0], [s * w1, y1, d1], [s * w1, y1, d1 + t], [s * w0, y0, d0 + t], [s, 0, 0]);
    }
    const a = rows[0]!, b = rows[rows.length - 1]!;
    g.quad(p.plough, [-a[1], a[0], a[2]], [a[1], a[0], a[2]], [a[1], a[0], a[2] + t], [-a[1], a[0], a[2] + t], [0, 1, 0]);
    g.quad(p.lip, [-b[1], b[0], b[2]], [b[1], b[0], b[2]], [b[1], b[0], b[2] + t], [-b[1], b[0], b[2] + t], [0, -1, 0]);
    // the irons that carry it from the frame
    for (const s of [-1, 1]) for (const l of [0.42, 0.86]) {
      g.quad("underframe", [s * l, 0.32, 0.5], [s * l, 0.6, 0.33], [s * l, 0.74, 0.36], [s * l, 0.74, 0.62], [-s, 0, 0]);
      g.quad("underframe", [s * (l + 0.05), 0.32, 0.5], [s * (l + 0.05), 0.6, 0.33], [s * (l + 0.05), 0.74, 0.36], [s * (l + 0.05), 0.74, 0.62], [s, 0, 0]);
      g.quad("underframe", [s * l, 0.32, 0.5], [s * (l + 0.05), 0.32, 0.5], [s * (l + 0.05), 0.74, 0.62], [s * l, 0.74, 0.62], [0, 0, -1]);
      g.quad("underframe", [s * l, 0.6, 0.33], [s * (l + 0.05), 0.6, 0.33], [s * (l + 0.05), 0.74, 0.36], [s * l, 0.74, 0.36], [0, 0, 1]);
    }
  });
}

/** One cab end (e = +1 the +X end, marked 1; -1 the other, marked 2). */
export function nose842(m: MeshBuilder, e: number, p: NosePaint, number: string): void {
  const g = new End(m, e);
  m.scope("cab", () => {
    m.scope("shell", () => shell(m, e, p));
    face(g, p, number);
    cabSide(g, p, e > 0 ? "1" : "2");
  });
  m.scope("roof", () => roof(g, p));
  m.scope("under", () => under(g, p));
}
