// The Renfe 269's body (es269.ts): its profile, what lies on the sides and on the two
// faces, and the apron, buffers and snow plough under them. Every position comes from five
// cameras solved together (269-307, 269-038, 269-805, 269-352, 269-263; 1 - 2 px) and
// 269-601's close three-quarter view (assets/renfe-269/SOURCES.md):
//
// - along the side from the centre: middle window +-0.28, grilles 0.69 - 2.28 and
//   2.73 - 4.32, narrow window 4.76 - 5.27, door 5.78 - 6.22 between its two long rails,
//   cab window 6.80 - 7.60, the face 8.09; the apron's rear edge rakes from 7.20 to 7.83;
// - up the side: lower edge 1.40, sill 1.64, windows 2.67 - 3.42, gutter 3.53, roof 3.86;
// - on the face: lamps at 1.925, red markers at 2.17, sockets at 2.38, the jumper's box at
//   2.80, the rail under the panes 2.92, panes 3.055 - 3.555;
// - 269-038's panes are flat and stop 0.25 m short of the corner, a painted pillar beside
//   them; 269-307's run round the corner behind a thin upright. Widths are drawn to 3.0 m
//   (the real body is 3.126 m wide).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { kinks, lerpTable, onEnd, onSide, roundRect, surfaceDecal, surfacePanel, type ShellSpec } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { lettering } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];
type Span = readonly [number, number];

/** Half the length over the buffers (17.27 m), the face, the apron's front. */
export const HALF = 8.635;
export const N = 8.09;
export const BEAM = 8.17;
/** The side walls' lower edge, the sill band's top, the gutter, the roof. */
export const Y0 = 1.4;
export const SILL = 1.64;
export const CANT = 3.53;
export const CROWN = 3.86;
/** Half the body's width. */
export const W = 1.5;
/** The apron's lower edge at the corners and the sides, and behind the buffers. */
const FOOT = 0.81, LEG = 0.98;
/** The windscreens' foot and head, their inner edge, the flat panes' outer edge, the upright and the end of the wrapped ones. */
export const SCREEN: Span = [3.055, 3.555];
const PILLAR = 0.06;
export const FLAT_OUT = 1.245;
const UPRIGHT = 1.225;
const WRAP_OUT = 1.47;

/** The face's centre line [y, |x|]: upright, the brow rounding back over the panes. */
export const TIP: Table = [[Y0, N], [3.0, N], [SCREEN[1], N - 0.02], [3.66, N - 0.05], [3.74, N - 0.12], [3.81, N - 0.23], [CROWN, N - 0.42]];
/** The half width [y, hw]: upright walls to the gutter, the cant rounding to the roof. */
export const HW: Table = [[Y0, W], [CANT, W], [3.66, W - 0.03], [3.76, W - 0.11], [3.82, W - 0.22], [CROWN, W - 0.4]];
/** The face corners' radius by height, the face's bow. */
const CORNER: Table = [[Y0, 0.3], [SCREEN[1], 0.3], [CROWN, 0.24]];
const BOW = 0.04;
const ANGLES = [22.5, 45, 67.5, 90].map((a) => (a * Math.PI) / 180);

export function endPlan(y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const r = Math.min(lerpTable(CORNER, y), w * 0.9);
  const flat = w - r;
  return [[0, 0], [flat * 0.5, BOW * 0.25], [flat, BOW], ...ANGLES.map((a) => [flat + r * Math.sin(a), BOW + r * (1 - Math.cos(a))] as const)];
}

/** Where the side wall meets the face's corner at height y. */
export const sideEnd = (y: number): number => lerpTable(TIP, y) - BOW - lerpTable(CORNER, y) - 0.004;
/** The front edge of a cab-side field from y0 up to y1: the side's end at every profile row between. */
export function frontEdge(y0: number, y1: number): Pt[] {
  const ys = [y0, ...kinks(TIP, HW, CORNER).filter((y) => y > y0 + 1e-3 && y < y1 - 1e-3), y1];
  return ys.map((y) => [sideEnd(y), y] as const);
}

export const CAB_Y = { x: [6.8, 7.62] as Span, y: [2.74, 3.55] as Span };
export const NARROW = { x: [4.76, 5.27] as Span, y: [2.67, 3.42] as Span };
export const MIDDLE: Span = [-0.28, 0.28];
export const GRILLES: readonly Span[] = [[2.73, 4.32], [0.69, 2.28]];
export const GRILLE_Y: Span = [2.67, 3.41];
/** The door's leaf, its two rails outside the seams. */
export const DOOR = { x: [5.79, 6.22] as Span, y: [1.88, 3.49] as Span, rails: [5.73, 6.28] as Span };

/** What a livery's own photographed unit changes on the body. */
export interface BodyStyle {
  kind: "taxi" | "estrella";
  number: string;
  /** The face's fittings, the frames of the panes and side windows, the slats, the long rails. */
  paint: string;
  frame: string;
  rail: string;
  beam: string;
  /** The windscreens wrap round the corners (269-307) or stay flat on the face (269-038). */
  wrapped: boolean;
  /** Buffer heads with cut corners (269-307) or rounded ones. */
  cutHeads: boolean;
}

// --- helpers --------------------------------------------------------------------------

/** A round pipe through the points, its joints overlapping. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  // every ring stands square to the bisector of its two legs, so the pipe bends without a gap
  const rings: Vec3[][] = [];
  let ref: Vec3 = [0, 0, 1];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!;
    const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (i === 0 && Math.abs(d[2]) > 0.9) ref = [1, 0, 0];
    const k = ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2];
    const u = unit([ref[0] - k * d[0], ref[1] - k * d[1], ref[2] - k * d[2]]);
    const v: Vec3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    ref = u;
    const p = pts[i]!;
    const ring: Vec3[] = [];
    for (let j = 0; j < n; j++) {
      const f = (j / n) * Math.PI * 2, c = Math.cos(f) * r, s = Math.sin(f) * r;
      ring.push([p[0] + c * u[0] + s * v[0], p[1] + c * u[1] + s * v[1], p[2] + c * u[2] + s * v[2]]);
    }
    rings.push(ring);
  }
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1]!, b = rings[i]!;
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; m.quad(mat, a[j]!, a[k]!, b[k]!, b[j]!); }
  }
  const first = rings[0]!, last = rings[rings.length - 1]!;
  for (let j = 1; j + 1 < n; j++) { m.tri(mat, last[0]!, last[j]!, last[j + 1]!); m.tri(mat, first[0]!, first[j + 1]!, first[j]!); }
}
function unit(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** A flat convex outline drawn once, facing along n. */
function sheet(m: MeshBuilder, mat: string, q: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < q.length; i++) pts.push(q[0]!, q[i]!, q[i + 1]!);
  m.facets(mat, pts, n);
}

/** A raised plate or stub: walls from the base outline to the top one and a cap there; its back, on the body, stays open. */
export function plug(m: MeshBuilder, mat: string, base: readonly Vec3[], top: readonly Vec3[], n: Vec3): void {
  const k = base.length;
  const mid: Vec3 = [0, 0, 0];
  for (const p of base) for (let i = 0; i < 3; i++) mid[i] = mid[i]! + p[i]! / k;
  for (let i = 0; i < k; i++) {
    const a = base[i]!, b = base[(i + 1) % k]!, c = top[(i + 1) % k]!, d = top[i]!;
    const out: Vec3 = [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], (a[2] + b[2]) / 2 - mid[2]];
    sheet(m, mat, [a, b, c, d], out);
  }
  sheet(m, mat, top, n);
}
/** A plate on a flat part of a surface. */
const plaque = (m: MeshBuilder, mat: string, at: (u: number, v: number, d: number) => Vec3, n: Vec3, r: Ring, d0: number, d1: number): void =>
  plug(m, mat, r.map(([u, v]) => at(u, v, d0)), r.map(([u, v]) => at(u, v, d1)), n);
/** A stub along z on one side of the centre, from |z| = z0 out to z1. */
export const stubZ = (m: MeshBuilder, mat: string, k: number, r: number, x: number, y: number, s: number, z0: number, z1: number, phase = 0): void => {
  const q = ngon(k, r, phase, x, y);
  plug(m, mat, q.map(([a, b]): Vec3 => [a, b, s * z0]), q.map(([a, b]): Vec3 => [a, b, s * z1]), [0, 0, s]);
};

/** The digits' centre lines in a unit box; a line whose end is its start is closed. */
const bowl = (cu: number, cv: number, ru: number, rv: number): Pt[] => Array.from({ length: 11 }, (_, i): Pt => {
  const a = ((i % 10) / 10) * Math.PI * 2 + Math.PI / 10;
  return [cu + ru * Math.cos(a), cv + rv * Math.sin(a)];
});
const SIX: Pt[][] = [bowl(0.5, 0.3, 0.5, 0.3), [[0.01, 0.34], [0.02, 0.66], [0.12, 0.88], [0.36, 1], [0.66, 1], [0.93, 0.84]]];
const BIG: Record<string, Pt[][]> = {
  d0: [bowl(0.5, 0.5, 0.5, 0.5)],
  d2: [[[0.02, 0.74], [0.12, 0.93], [0.36, 1], [0.66, 1], [0.92, 0.9], [0.97, 0.7], [0.84, 0.5], [0.3, 0.18], [0.12, 0.02]], [[0, 0], [1, 0]]],
  d3: [[[0.04, 0.84], [0.2, 0.97], [0.48, 1], [0.78, 0.96], [0.94, 0.78], [0.84, 0.6], [0.4, 0.53]], [[0.4, 0.53], [0.84, 0.47], [1, 0.26], [0.84, 0.05], [0.5, 0], [0.18, 0.03], [0, 0.18]]],
  d6: SIX,
  d8: [bowl(0.5, 0.765, 0.43, 0.235), bowl(0.5, 0.27, 0.5, 0.27)],
  d9: SIX.map((l) => l.map(([a, b]): Pt => [1 - a, 1 - b])),
};
/** One digit in a box from (u0, v0), drawn as mitred strokes t wide. */
function bigDigit(ch: string, u0: number, v0: number, w: number, h: number, t: number): Ring[] {
  const out: Ring[] = [];
  for (const line of BIG[`d${ch}`] ?? []) {
    const pts = line.map(([a, b]): Pt => [u0 + t / 2 + a * (w - t), v0 + t / 2 + b * (h - t)]);
    const k = pts.length, closed = Math.hypot(pts[0]![0] - pts[k - 1]![0], pts[0]![1] - pts[k - 1]![1]) < 1e-6;
    const normal = (i: number): Pt => { const a = pts[i]!, b = pts[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const edge: Pt[] = pts.map((_, i) => {
      const before = i > 0 ? normal(i - 1) : closed ? normal(k - 2) : normal(0);
      const after = i < k - 1 ? normal(i) : closed ? normal(0) : normal(k - 2);
      const su = before[0] + after[0], sv = before[1] + after[1], f = t / (su * su + sv * sv);
      return [su * f, sv * f];
    });
    for (let i = 1; i < k; i++) {
      const [a, b, p, q] = [pts[i - 1]!, pts[i]!, edge[i - 1]!, edge[i]!];
      out.push([[a[0] - p[0], a[1] - p[1]], [b[0] - q[0], b[1] - q[1]], [b[0] + q[0], b[1] + q[1]], [a[0] + p[0], a[1] + p[1]]]);
    }
  }
  return out;
}

/** Lays reader-space outlines (u to the reader's right, v up) on both sides; `ends` also places them at x = +-cx, one end only for +1 or -1. */
function laySides(m: MeshBuilder, sp: ShellSpec, mat: string, polys: readonly Ring[], d: number, cx: number): void {
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right" : "left", () => surfaceDecal(m, mat, onSide(sp, sd), [0, 0, sd], polys.map((q): Ring => q.map(([u, v]): [number, number] => [cx + sd * u, v])), d));
}
/** The same on both faces. */
function layEnds(m: MeshBuilder, sp: ShellSpec, mat: string, polys: readonly Ring[], d: number): void {
  // seen from ahead the reader's right is -z at the front, +z at the rear
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front" : "rear", () => surfaceDecal(m, mat, onEnd(sp, e), [e, 0, 0], polys.map((q): Ring => q.map(([u, v]): [number, number] => [-e * u, v])), d));
}
const soup = (pts: ReadonlyArray<readonly [number, number]>): Ring[] => {
  const out: Ring[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) out.push([[pts[i]![0], pts[i]![1]], [pts[i + 1]![0], pts[i + 1]![1]], [pts[i + 2]![0], pts[i + 2]![1]]]);
  return out;
};
const discOf = (n: number, r: number, cu: number, cv: number): Ring => ngon(n, r, 0, cu, cv).map(([a, b]): [number, number] => [a, b]);

/** Renfe's double arrow in a circle of radius r: a shaft along the middle and a half head above it, turned about for the lower one. */
function arrows(cu: number, cv: number, r: number): Ring[] {
  const shaft: ReadonlyArray<Pt> = [[-0.93, 0.06], [0.95, 0.06], [0.66, 0.36], [-0.87, 0.36]];
  const head: ReadonlyArray<Pt> = [[0.04, 0.36], [0.66, 0.36], [0.02, 0.95], [-0.44, 0.84]];
  const out: Ring[] = [];
  for (const s of [1, -1]) for (const q of [shaft, head]) out.push(q.map(([a, b]): [number, number] => [cu + s * a * r, cv + s * b * r]));
  return out;
}

// --- the sides ------------------------------------------------------------------------

/** The intake grilles: a dark panel in a rounded frame, sloping slats and two uprights. */
export function grilles(m: MeshBuilder, sp: ShellSpec): void {
  m.scope("grilles", () => {
    for (const sd of [-1, 1]) {
      const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
      for (const e of [-1, 1])
        GRILLES.forEach(([a, b], i) => m.scope(`${sd > 0 ? "right" : "left"} ${e > 0 ? "front" : "rear"} ${i + 1}`, () => {
          const x0 = e > 0 ? a : -b, x1 = e > 0 ? b : -a, [y0, y1] = GRILLE_Y;
          plaque(m, "rubber", at, n, roundRect(x0, x1, y0, y1, 0.06, 1), -0.005, 0.008);
          surfaceDecal(m, "louvre", at, n, [roundRect(x0 + 0.025, x1 - 0.025, y0 + 0.025, y1 - 0.025, 0.045, 1)], 0.011);
          const rows = 13, pitch = (y1 - y0 - 0.08) / rows;
          for (let k = 0; k < rows; k++) {
            const y = y0 + 0.04 + k * pitch;
            // each slat leans out toward its foot: a lit face and a dark gap under it
            sheet(m, "slat", [at(x0 + 0.045, y + pitch * 0.25, 0.026), at(x1 - 0.045, y + pitch * 0.25, 0.026), at(x1 - 0.045, y + pitch * 0.95, 0.013), at(x0 + 0.045, y + pitch * 0.95, 0.013)], n);
          }
          for (const k of [1, 2]) {
            const x = x0 + ((x1 - x0) * k) / 3;
            plaque(m, "slat", at, n, [[x - 0.02, y0 + 0.03], [x + 0.02, y0 + 0.03], [x + 0.02, y1 - 0.03], [x - 0.02, y1 - 0.03]], 0.005, 0.032);
          }
        }));
    }
  });
}

/** The narrow window beside each door and the one in the middle. */
export function plainWindows(m: MeshBuilder, sp: ShellSpec): void {
  m.scope("plain windows", () => {
    for (const sd of [-1, 1]) {
      const at = onSide(sp, sd), n: Vec3 = [0, 0, sd], [y0, y1] = NARROW.y;
      for (const [x0, x1] of [[-NARROW.x[1], -NARROW.x[0]], MIDDLE, NARROW.x] as const) {
        plaque(m, "rubber", at, n, roundRect(x0, x1, y0, y1, 0.09, 2), -0.005, 0.01);
        m.scope("glass", () => surfaceDecal(m, "glass", at, n, [roundRect(x0 + 0.035, x1 - 0.035, y0 + 0.035, y1 - 0.035, 0.065, 2)], 0.014));
      }
    }
  });
}

/** The cab side windows, the door rails, the gutter, the mirrors and the corner handles. */
export function sideFittings(m: MeshBuilder, sp: ShellSpec, st: BodyStyle): void {
  const taxi = st.kind === "taxi";
  const [x0, x1] = [CAB_Y.x[0], taxi ? CAB_Y.x[1] : 7.5];
  const [y0, y1] = [taxi ? CAB_Y.y[0] : 2.7, CAB_Y.y[1]];
  for (const sd of [-1, 1]) {
    const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
    for (const e of [-1, 1])
      m.scope(`${sd > 0 ? "right" : "left"} ${e > 0 ? "front" : "rear"} cab side`, () => {
        const q = (r: Ring): Ring => r.map(([x, y]): [number, number] => [e * x, y]);
        const xs = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
        m.scope("rim", () => {
          plaque(m, "rubber", at, n, q(roundRect(x0 - 0.02, x1 + 0.02, y0 - 0.02, y1 + 0.02, 0.11, 2)), -0.01, 0.01);
          plaque(m, taxi ? "white" : "silver", at, n, q(roundRect(x0, x1, y0, y1, 0.1, 2)), 0, 0.018);
        });
        // two panes, the lower one sliding behind the upper
        const mid = y0 + (y1 - y0) * 0.54;
        m.scope("glass", () => {
          const panes: Ring[] = [roundRect(x0 + 0.045, x1 - 0.045, mid + 0.015, y1 - 0.045, 0.06, 2), roundRect(x0 + 0.045, x1 - 0.045, y0 + 0.045, mid - 0.015, 0.06, 2)];
          surfaceDecal(m, "glass", at, n, panes.map((r) => q(r)), 0.022);
        });
        m.scope("door rails", () => {
          for (const x of DOOR.rails) {
            pipe(m, st.rail, [[e * x, 3.42, sd * (W - 0.01)], [e * x, 3.36, sd * (W + 0.028)], [e * x, 1.56, sd * (W + 0.028)], [e * x, 1.52, sd * (W - 0.01)]], 0.014, 4);
          }
        });
        if (!taxi) m.scope("cab rail", () => pipe(m, st.paint, [[e * 7.57, 3.52, sd * (W - 0.01)], [e * 7.57, 3.47, sd * (W + 0.028)], [e * 7.57, 2.6, sd * (W + 0.028)], [e * 7.57, 2.56, sd * (W - 0.01)]], 0.014, 4));
        m.scope("mirror", () => {
          const [a, b] = taxi ? [7.4, 7.6] : [7.36, 7.5];
          block(m, taxi ? "rubber" : st.paint, ...xs(a, b), 2.83, 3.22, ...side(sd, W + 0.026, W + 0.045));
          block(m, "rubber", ...xs(b - 0.03, b + 0.04), 2.8, 2.84, ...side(sd, W - 0.005, W + 0.035));
        });
        m.scope("corner handle", () => pipe(m, st.rail, [[e * 7.84, 2.0, sd * 1.47], [e * 7.84, 2.0, sd * 1.53], [e * 7.84, 1.53, sd * 1.53], [e * 7.84, 1.53, sd * 1.47]], 0.015, 4));
        m.scope("roof handle", () => pipe(m, st.paint, [[e * 6.38, 3.78, sd * 1.36], [e * 6.38, 3.9, sd * 1.34], [e * 6.72, 3.9, sd * 1.34], [e * 6.72, 3.78, sd * 1.36]], 0.014, 4));
        // the lifting eye over the bogie's springs, the slot in the apron
        m.scope("boss", () => stubZ(m, taxi ? "sill" : "brown", 8, 0.075, e * 5.28, 1.5, sd, W - 0.01, W + 0.025));
      });
    m.scope(`${sd > 0 ? "right" : "left"} gutter`, () => {
      const top = (x: number): number => (taxi && Math.abs(x) > 6.5 ? 3.635 : 3.535);
      // over the taxi's cab window the gutter steps up
      const line = taxi ? [-7.66, -6.72, -6.42, 6.42, 6.72, 7.66] : [-7.72, 7.72];
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!];
        const [ya, yb] = [top(a), top(b)];
        surfacePanel(m, taxi ? "shade" : "orangeDark", at, n, [[a, ya - 0.02], [b, yb - 0.02], [b, yb], [a, ya]], -0.004, 0.016);
      }
    });
  }
}

// --- the faces ------------------------------------------------------------------------

/** One face's fittings: panes, wipers, lamps, markers, the jumper cable and its sockets, rails and hoses. */
export function face(m: MeshBuilder, sp: ShellSpec, st: BodyStyle, e: number): void {
  const at = onEnd(sp, e);
  const n: Vec3 = [e, 0, 0];
  const vB = kinks(TIP, HW, CORNER);
  const uB = endPlan(3.3, W).flatMap(([z]) => [z, -z]).sort((a, b) => a - b);
  // reader space: u to the right of somebody facing the cab, d off the skin
  const q = (r: Ring): Ring => r.map(([u, y]): [number, number] => [-e * u, y]);
  const lay = (mat: string, r: Ring, d0: number, d1: number): void => surfacePanel(m, mat, at, n, q(r), d0, d1, uB, vB);
  // the panes stand where the face is upright: no rows needed; the glass is laid on its frame
  const frame = (mat: string, r: Ring): void => surfacePanel(m, mat, at, n, q(r), -0.01, 0.014, uB);
  const glaze = (r: Ring): void => surfacePanel(m, "glass", at, n, q(r), 0.012, 0.019, uB);
  const box = (mat: string, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number): void => {
    const r: Ring = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
    // a small block needs no breaks where the face bends
    if (u1 - u0 < 0.3) plaque(m, mat, at, n, q(r), d0, d1);
    else lay(mat, r, d0, d1);
  };
  /** A drum standing out of the face: its axis along x. */
  const drum = (mat: string, u: number, y: number, r: number, d0: number, d1: number, k = 10): void => {
    const x = Math.abs(at(-e * u, y, 0)[0]);
    const s = ngon(k, r, Math.PI / k, -e * u, y);
    plug(m, mat, s.map(([z, v]): Vec3 => [e * (x + d0), v, z]), s.map(([z, v]): Vec3 => [e * (x + d1), v, z]), n);
  };
  const hang = (u: number, y: number, d: number): Vec3 => [e * (N + d), y, -e * u];

  m.scope("windscreens", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const pane = (u0: number, u1: number, k: number, rIn: number, rOut: number): Ring => {
          const a = roundRect(u0 + k, u1 - k, SCREEN[0] + k, SCREEN[1] - k, rIn, 2), b = roundRect(u0 + k, u1 - k, SCREEN[0] + k, SCREEN[1] - k, rOut, 1);
          const mid = (u0 + u1) / 2;
          // the inner corners round, the outer ones nearly square
          return [...b.filter(([u]) => u > mid), ...a.filter(([u]) => u < mid)].map(([u, y]): [number, number] => [s * u, y]);
        };
        const convex = (r: Ring): Ring => {
          const cu = r.reduce((t, p) => t + p[0], 0) / r.length, cy = r.reduce((t, p) => t + p[1], 0) / r.length;
          return [...r].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cu) - Math.atan2(b[1] - cy, b[0] - cu));
        };
        if (!st.wrapped) {
          m.scope("rim", () => frame("rubber", convex(pane(PILLAR, FLAT_OUT, 0, 0.1, 0.015))));
          m.scope("glass", () => glaze(convex(pane(PILLAR, FLAT_OUT, 0.035, 0.075, 0.01))));
        } else {
          m.scope("rim", () => frame(st.frame, convex(pane(PILLAR, WRAP_OUT, 0, 0.1, 0.05))));
          m.scope("glass", () => glaze(convex(pane(PILLAR, UPRIGHT, 0.04, 0.07, 0.01))));
          m.scope("corner glass", () => glaze(convex(pane(UPRIGHT - 0.03, WRAP_OUT, 0.04, 0.01, 0.03))));
        }
      });
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      // the left one stands up its pane on 269-601 and 269-352, both lie low on 269-307
      const a: Pt = [s * 0.86, 2.985], b: Pt = !st.wrapped && s < 0 ? [-1.17, 3.44] : [s > 0 ? 0.52 : -1.1, 3.1];
      const pa = at(-e * a[0], a[1], 0.035), pb = at(-e * b[0], b[1], 0.035);
      m.rod("wiper", pa, pb, 0.011, 4);
      drum("wiper", a[0], a[1], 0.025, -0.01, 0.05, 6);
    }
  });
  m.scope("rail", () => pipe(m, st.paint, [-1.2, -0.6, 0.6, 1.24].map((u) => at(-e * u, 2.92, 0.015)), 0.014, 4));
  m.scope("corner markers", () => {
    for (const s of [-1, 1]) {
      const u0 = s > 0 ? 1.33 : -1.43;
      box(st.paint, u0, u0 + 0.1, 2.885, 2.965, -0.01, 0.045);
      box("marker", u0 + 0.025, u0 + 0.075, 2.9, 2.95, 0, 0.065);
    }
  });
  m.scope("lamps", () => {
    for (const u of [-0.985, -0.46, 0.46, 0.985]) {
      drum(st.paint, u, 1.925, 0.13, -0.02, 0.05, 12);
      drum("rim", u, 1.925, 0.115, 0.05, 0.075, 12);
      const x = Math.abs(at(-e * u, 1.925, 0.082)[0]);
      sheet(m, "lampHead", ngon(12, 0.088, Math.PI / 12, -e * u, 1.925).map(([z, y]): Vec3 => [e * x, y, z]), n);
      box(st.paint, u - 0.1, u + 0.1, 2.14, 2.2, -0.005, 0.014);
      box("lampRed", u - 0.04, u + 0.04, 2.135, 2.205, 0, 0.05);
    }
  });
  m.scope("jumper", () => {
    // the cable's head on its bracket by the corner, its lid, the elbow, the loop to the inlet
    const u = -1.2;
    const fit = st.kind === "taxi" ? "jumperHead" : st.paint;
    box(st.paint, u - 0.14, u + 0.12, 2.66, 2.89, -0.01, 0.04);
    drum(fit, u, 2.79, 0.085, 0.03, 0.17, 10);
    drum(fit, u, 2.8, 0.115, 0.17, 0.2, 12);
    m.rod(fit, hang(u, 2.72, 0.14), hang(u - 0.02, 2.54, 0.14), 0.05, 8);
    m.rod("marker", hang(u - 0.07, 2.88, 0.2), hang(u + 0.02, 2.73, 0.215), 0.012, 4);
    pipe(m, "hose", [hang(u - 0.02, 2.56, 0.14), hang(-1.29, 2.36, 0.15), hang(-1.36, 2.14, 0.15), hang(-1.36, 1.92, 0.14), hang(-1.26, 1.74, 0.12), hang(-1.07, 1.67, 0.1),
      hang(-0.86, 1.7, 0.12), hang(-0.71, 1.84, 0.16), hang(-0.67, 2.05, 0.18), hang(-0.71, 2.25, 0.17), hang(-0.79, 2.37, 0.12), hang(-0.8, 2.385, 0.03)], 0.036, 5);
    drum(st.paint, -0.8, 2.385, 0.12, -0.01, 0.03);
    drum(st.paint, -0.8, 2.385, 0.06, 0.02, 0.09, 8);
  });
  m.scope("socket", () => {
    drum(st.paint, 0.81, 2.39, 0.145, -0.01, 0.03);
    drum(st.paint, 0.83, 2.38, 0.11, 0.02, 0.15, 10);
    drum(st.paint, 0.86, 2.375, 0.125, 0.15, 0.175);
    drum("seam", 0.86, 2.375, 0.1, 0.17, 0.179);
    drum(st.paint, 0.86, 2.375, 0.085, 0.175, 0.183);
    pipe(m, st.paint, [hang(0.72, 2.33, 0.14), hang(0.75, 2.22, 0.15), hang(0.84, 2.17, 0.15), hang(0.93, 2.21, 0.15), hang(0.98, 2.31, 0.14)], 0.01, 3);
  });
  m.scope("sill fittings", () => {
    box(st.beam, -1.1, 1.1, 1.625, 1.65, -0.005, 0.035);
    for (const u of [-1.05, -0.8, 0.8, 1.05]) box("seam", u - 0.008, u + 0.008, Y0 + 0.005, 1.62, -0.005, 0.02);
    box(st.beam, 0.3, 0.36, 1.49, 1.6, 0, 0.06);
    box(st.paint, -0.24, -0.19, 1.86, 1.97, -0.005, 0.03);
  });
  m.scope("heating cable", () => {
    // parked in its holder at the corner, looped under the buffer
    const u = 1.19;
    box(st.paint, u - 0.05, u + 0.05, 1.6, 1.84, -0.01, 0.09);
    pipe(m, "hose", [hang(u, 1.64, 0.13), hang(u, 1.36, 0.15), hang(u + 0.03, 1.0, 0.15), hang(u + 0.02, 0.74, 0.15), hang(1.08, 0.6, 0.15), hang(0.9, 0.6, 0.13), hang(0.78, 0.74, 0.08), hang(0.76, 0.9, 0.0)], 0.026, 5);
    m.rod("steel", hang(u, 1.5, 0.14), hang(u, 1.38, 0.15), 0.033, 6);
  });
}

/** The apron that carries the buffers: its front stands proud of the face, its sides end in a raked edge before the bogie. */
function apron(m: MeshBuilder, mat: string, e: number): void {
  const P = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
  const r = 0.3, xc = BEAM - r, open = 0.5;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      // the plan from the opening round the corner to the side wall
      const outer: Pt[] = [[BEAM, open], [BEAM, W - r], ...ANGLES.map((a): Pt => [xc + r * Math.cos(a), W - r + r * Math.sin(a)])];
      const inner: Pt[] = [[BEAM - 0.05, open], [BEAM - 0.05, W - r], ...ANGLES.map((a): Pt => [xc + (r - 0.05) * Math.cos(a), W - r + (r - 0.05) * Math.sin(a)])];
      for (let i = 1; i < outer.length; i++) {
        const [a, b, c, d] = [outer[i - 1]!, outer[i]!, inner[i]!, inner[i - 1]!];
        const nn: Vec3 = [e * (b[1] - a[1]), 0, s * (a[0] - b[0])];
        // behind the buffer the plate stops short of the corner's foot
        const SKIRT = i === 1 ? LEG : FOOT;
        sheet(m, mat, [P(a[0], SKIRT, s * a[1]), P(b[0], SKIRT, s * b[1]), P(b[0], Y0, s * b[1]), P(a[0], Y0, s * a[1])], nn);
        sheet(m, "underframe", [P(d[0], SKIRT, s * d[1]), P(c[0], SKIRT, s * c[1]), P(c[0], Y0, s * c[1]), P(d[0], Y0, s * d[1])], [-nn[0], 0, -nn[2]]);
        sheet(m, mat, [P(a[0], SKIRT, s * a[1]), P(b[0], SKIRT, s * b[1]), P(c[0], SKIRT, s * c[1]), P(d[0], SKIRT, s * d[1])], [0, -1, 0]);
      }
      sheet(m, mat, [P(BEAM, LEG, s * open), P(BEAM, 1.27, s * open), P(BEAM - 0.05, 1.27, s * open), P(BEAM - 0.05, LEG, s * open)], [0, 0, -s]);
      sheet(m, mat, [P(BEAM, FOOT, s * (W - r)), P(BEAM, LEG, s * (W - r)), P(BEAM - 0.05, LEG, s * (W - r)), P(BEAM - 0.05, FOOT, s * (W - r))], [0, 0, -s]);
      // the side plate and its raked rear edge (7.20 at the sill to 7.83 at the foot)
      const edge: Pt[] = [[xc, FOOT], [7.83, FOOT], [7.45, 1.25], [7.36, 1.34], [7.2, Y0]];
      const zo = s * W, zi = s * (W - 0.05);
      const poly: Pt[] = [...edge, [xc, Y0]];
      sheet(m, mat, poly.map(([x, y]) => P(x, y, zo)), [0, 0, s]);
      sheet(m, "underframe", poly.map(([x, y]) => P(x, y, zi)), [0, 0, -s]);
      for (let i = 1; i < edge.length; i++) {
        const [a, b] = [edge[i - 1]!, edge[i]!];
        sheet(m, mat, [P(a[0], a[1], zo), P(b[0], b[1], zo), P(b[0], b[1], zi), P(a[0], a[1], zi)], i === 1 ? [0, -1, 0] : [-e, -0.5, 0]);
      }
      const slot: Pt[] = [[7.64, 1.24], [7.7, 1.24], [7.7, 1.37], [7.64, 1.37]];
      sheet(m, "seam", slot.map(([x, y]) => P(x, y, s * (W + 0.004))), [0, 0, s]);
    });
  // the ledge over the beam and the strip across the opening
  const ring: Ring = [[BEAM, -(W - r)], [BEAM, W - r], ...ANGLES.map((a): [number, number] => [xc + r * Math.cos(a), W - r + r * Math.sin(a)]), ...[...ANGLES].reverse().map((a): [number, number] => [xc + r * Math.cos(a), -(W - r + r * Math.sin(a))])];
  sheet(m, mat, ring.map(([x, z]) => P(x, Y0, z)), [0, 1, 0]);
  block(m, mat, ...(e > 0 ? [BEAM - 0.05, BEAM] as const : [-BEAM, -(BEAM - 0.05)] as const), 1.27, Y0 - 0.002, -open - 0.001, open + 0.001);
}

/** Everything below the face: apron, buffers, hook, hoses and the wide low plough. */
export function underFace(m: MeshBuilder, st: BodyStyle, e: number): void {
  const xs = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const P = (x: number, y: number, u: number): Vec3 => [e * x, y, -e * u];
  m.scope("apron", () => apron(m, st.beam, e));
  m.scope("buffers", () => {
    const y = 1.1;
    for (const z of [-0.98, 0.98]) {
      const casing = ngon(10, 0.14, 0, z, y), plunger = ngon(8, 0.095, 0, z, y);
      plug(m, "underframe", casing.map(([a, b]): Vec3 => [e * (BEAM - 0.01), b, a]), casing.map(([a, b]): Vec3 => [e * 8.42, b, a]), [e, 0, 0]);
      plug(m, "steel", plunger.map(([a, b]): Vec3 => [e * 8.41, b, a]), plunger.map(([a, b]): Vec3 => [e * 8.59, b, a]), [e, 0, 0]);
      const [w, h] = st.cutHeads ? [0.375, 0.205] : [0.325, 0.2];
      const head: Ring = st.cutHeads
        ? [[z - w + 0.13, y - h], [z + w - 0.13, y - h], [z + w, y - h + 0.11], [z + w, y + h - 0.1], [z + w - 0.11, y + h], [z - w + 0.11, y + h], [z - w, y + h - 0.1], [z - w, y - h + 0.11]]
        : roundRect(z - w, z + w, y - h, y + h, 0.05, 2);
      m.scope("head", () => m.sweep("bufferHead", "x", head, e * 8.58, head, e * HALF));
      // the tread plate over the buffer
      block(m, "underframe", ...xs(BEAM - 0.01, 8.5), 1.335, 1.36, z - 0.35, z + 0.35);
    }
  });
  m.scope("drawgear", () => {
    block(m, "underframe", ...xs(7.72, 7.94), 0.72, Y0 - 0.02, -1.25, 1.25);
    for (const y of [1.07, 1.19]) block(m, "gear", ...xs(7.9, 8.1), y, y + 0.02, -0.49, 0.49);
    block(m, "gear", ...xs(7.9, 8.36), 1.03, 1.15, -0.045, 0.045);
    block(m, "gear", ...xs(8.3, 8.42), 1.1, 1.25, -0.04, 0.04);
    // the screw coupling hanging from the hook
    for (const s of [-1, 1]) m.rod("steel", P(8.36, 1.16, s * 0.08), P(8.38, 0.78, s * 0.09), 0.02, 4);
    m.rod("steel", P(8.38, 0.78, -0.14), P(8.38, 0.78, 0.14), 0.035, 6);
    for (const s of [-1, 1]) m.rod("steel", P(8.38, 0.78, s * 0.06), P(8.36, 0.6, s * 0.04), 0.016, 4);
    m.rod("gear", P(8.16, 0.92, -0.6), P(8.16, 0.92, -0.1), 0.02, 5);
    m.rod("gear", P(8.16, 0.92, 0.1), P(8.16, 0.92, 0.6), 0.02, 5);
  });
  m.scope("brake hoses", () => {
    for (const u of [-0.64, -0.53, 0.53, 0.64]) {
      const wide = Math.abs(u) > 0.6;
      const cock = Math.abs(u) > 0.6 ? "marker" : "steel";
      m.rod(cock, P(BEAM - 0.01, 1.27, u), P(BEAM + 0.07, 1.27, u), 0.03, 6);
      pipe(m, "hose", [P(BEAM + 0.05, 1.27, u), P(BEAM + 0.15, 1.12, u), P(BEAM + 0.16, 0.84, u * (wide ? 0.95 : 0.92)), P(BEAM + 0.05, 0.64, u * 0.86)], 0.024, 4);
    }
  });
  m.scope("plough", () => {
    // wide and low: the top edge nearly as wide as the body, the foot drawn in, a faint keel
    const top: ReadonlyArray<Vec3> = [[8.36, 0.55, 0], [8.3, 0.55, 0.95], [8.08, 0.55, 1.42]];
    const foot: ReadonlyArray<Vec3> = [[8.5, 0.19, 0], [8.42, 0.19, 0.88]];
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        for (const d of [0, 0.03]) {
          const v = (p: Vec3): Vec3 => [e * (p[0] - d), p[1], s * p[2]];
          const nn: Vec3 = d === 0 ? [e, 0.1, 0.01 * s] : [-e, 0, 0];
          const mat = d === 0 ? "plough" : "underframe";
          m.facets(mat, [v(top[0]!), v(foot[0]!), v(foot[1]!), v(top[0]!), v(foot[1]!), v(top[1]!)], nn);
          m.facets(mat, [v(top[1]!), v(foot[1]!), v(top[2]!)], nn);
        }
        const back = (p: Vec3, dx: number): Vec3 => [e * (p[0] - dx), p[1], s * p[2]];
        sheet(m, "plough", [back(foot[0]!, 0), back(foot[1]!, 0), back(foot[1]!, 0.03), back(foot[0]!, 0.03)], [0, -1, 0]);
        sheet(m, "plough", [back(foot[1]!, 0), back(top[2]!, 0), back(top[2]!, 0.03), back(foot[1]!, 0.03)], [0, -1, s]);
        // the flat tread behind its top edge
        const y = 0.55;
        const tread: Ring = [[8.36, 0], [8.3, 0.95], [8.08, 1.42], [7.92, 1.42], [7.98, 0]];
        sheet(m, "ploughTop", tread.map(([x, z]): Vec3 => [e * x, y, s * z]), [0, 1, 0]);
        sheet(m, "underframe", tread.map(([x, z]): Vec3 => [e * (x - 0.03), y - 0.02, s * z]), [0, -1, 0]);
        block(m, "underframe", ...xs(7.94, 8.06), 0.54, 0.9, ...side(s, 0.62, 0.72));
      });
  });
}

// --- markings -------------------------------------------------------------------------

/** 269-038's: the big white number, Mercancias Renfe's white plate at cab 2, the blue double arrow at cab 1, the winged emblem. */
export function taxiMarkings(m: MeshBuilder, sp: ShellSpec, st: BodyStyle): void {
  m.scope("side number", () => {
    // 1.41 - 3.17 m ahead of the middle and 0.89 m high, the serial half as high
    const [cls, serial] = st.number.split("-") as [string, string];
    const out: Ring[] = [];
    [...cls].forEach((ch, i) => out.push(...bigDigit(ch, 1.41 + i * 0.605, 1.65, 0.55, 0.89, 0.15)));
    out.push([[3.24, 1.65], [3.34, 1.65], [3.34, 1.75], [3.24, 1.75]]);
    [...serial].forEach((ch, i) => out.push(...bigDigit(ch, 3.41 + i * 0.45, 1.65, 0.4, 0.48, 0.095)));
    laySides(m, sp, "white", out, 0.004, 0);
  });
  m.scope("sill inscription", () => {
    // the small number and its neighbours read as bars from any distance
    laySides(m, sp, "white", [[[-1.1, 1.47], [-1.02, 1.53], [-1.1, 1.59], [-1.18, 1.53]], [[-0.9, 1.49], [-0.6, 1.49], [-0.6, 1.57], [-0.9, 1.57]], [[-0.38, 1.48], [0.4, 1.48], [0.4, 1.57], [-0.38, 1.57]], [[0.58, 1.49], [0.98, 1.49], [0.98, 1.56], [0.58, 1.56]]], 0.004, 0);
  });
  m.scope("freight plate", () => {
    const cx = 7.19, x = -0.31, y = 1.95;
    laySides(m, sp, "white", [[[x, y], [-x, y], [-x, 2.64], [x, 2.64]]], 0.008, cx);
    // four folded sheets, one of them amber
    const mark = (u: number, v: number): Ring[] => [[[u - 0.1, v + 0.05], [u + 0.02, v + 0.09], [u + 0.1, v + 0.05], [u - 0.04, v + 0.005]], [[u - 0.04, v + 0.005], [u + 0.1, v + 0.05], [u + 0.08, v - 0.05], [u - 0.03, v - 0.09]]];
    laySides(m, sp, "slate", [...mark(-0.08, 2.53), ...mark(-0.17, 2.36), ...mark(0.03, 2.25)], 0.012, cx);
    laySides(m, sp, "amber", mark(0.07, 2.4), 0.012, cx);
    for (const [word, v] of [["Mercancias", 2.07], ["Renfe", 1.985]] as const) laySides(m, sp, "slate", soup(letters(word, -0.25, v, 0.06, false, { weight: 0.12, width: 0.62 })), 0.012, cx);
  });
  m.scope("renfe mark", () => {
    const cx = -7.2;
    laySides(m, sp, "navy", arrows(0, 2.33, 0.25), 0.008, cx);
    const h = 0.1, style = { weight: 0.16, width: 0.75 };
    laySides(m, sp, "navy", soup(letters("RENFE", -wordWidth("RENFE", h, style) / 2, 1.87, h, false, style)), 0.008, cx);
  });
  m.scope("winged emblem", () => {
    const wing = (k: number): Ring[] => [1, -1].map((s): Ring => ([[0.1, 2.4 + k], [0.24, 2.48 + k], [0.8 - k, 2.56 + k], [0.8 - k, 2.63 - k], [0.1, 2.61 - k]] as const).map(([u, v]): [number, number] => [s * u, v]));
    layEnds(m, sp, "ink", [...wing(0), discOf(14, 0.2, 0, 2.43)], 0.004);
    layEnds(m, sp, "yellow", wing(0.014), 0.007);
    layEnds(m, sp, "yellow", [discOf(14, 0.184, 0, 2.43)], 0.009);
    layEnds(m, sp, "ink", [discOf(14, 0.135, 0, 2.43)], 0.012);
    layEnds(m, sp, "yellow", [discOf(14, 0.12, 0, 2.43)], 0.015);
    layEnds(m, sp, "ink", [-1, 1].map((s): Ring => [[s * 0.22, 2.55], [s * 0.72, 2.588], [s * 0.72, 2.598], [s * 0.22, 2.563]]), 0.01);
    const h = 0.1, style = { weight: 0.2, width: 0.62 };
    layEnds(m, sp, "ink", soup(letters("RENFE", -wordWidth("RENFE", h, style) / 2, 2.38, h, false, style)), 0.018);
  });
  faceNumber(m, sp, st, "ink", -0.36, 1.68);
}

/** 269-307's: the yellow double arrow in its ring on the face and on the band, the underlined yellow number on the sill. */
export function estrellaMarkings(m: MeshBuilder, sp: ShellSpec, st: BodyStyle): void {
  m.scope("face roundel", () => {
    layEnds(m, sp, "yellowLogo", [discOf(24, 0.25, 0, 2.095)], 0.004);
    layEnds(m, sp, "orange", [discOf(24, 0.236, 0, 2.095)], 0.007);
    layEnds(m, sp, "yellowLogo", arrows(0, 2.095, 0.238), 0.01);
  });
  m.scope("side roundel", () => {
    laySides(m, sp, "yellowLogo", arrows(0, 2.005, 0.185), 0.008, 0);
  });
  faceNumber(m, sp, st, "yellowLogo", -0.5, 1.46);
  m.scope("underline", () => {
    for (const e of [-1, 1]) surfaceDecal(m, "yellowLogo", onEnd(sp, e), [e, 0, 0], [[[e * 0.5, 1.437], [e * 0.5, 1.449], [-e * 0.07, 1.449], [-e * 0.07, 1.437]]], 0.006);
  });
}

/** The running number on both faces, its first digit at u0, its foot at v0. */
function faceNumber(m: MeshBuilder, sp: ShellSpec, st: BodyStyle, mat: string, u0: number, v0: number): void {
  m.scope("face number", () => {
    const h = 0.115, w = h * 0.5, gap = h * 0.2;
    layEnds(m, sp, mat, soup(lettering(st.number, u0, v0, h, w, gap, false)), 0.006);
  });
}
