// The cab end of the CD 451 motor car (emu451.ts), read from photographs (assets/cd-451/SOURCES.md):
// the raked screens in their recess under the roof's overhanging brow, the corner windows, the
// tear-drop lamp pods growing out of the lower front, the headlamp's scoop on the roof, the
// Scharfenberg coupler in its round opening and the yellow rail guards.
//
// Six photographs were solved together (451 088 head on and at three quarters, both sides of the
// cab, the saloon and the inner end; 0.8 to 2.5 px rms) with the bogies 18.20 m apart, as lettered on
// the cars. Places are u, metres of the real car behind the front bogie's centre; the model draws
// them at K_451, the scale its 95.29 m set has had from the start. Heights are over the rail:
//   nose tip u -4.12 at y 1.72, chin -3.71 at y 0.31; coupler face -4.45
//   screens lat 0.045..1.09, y 2.27..3.04, raked from u -3.85 to -3.62; corner window back to -2.8
//   brow front u -3.70, y 3.09..3.42; its paint edge falls to the eave, y 3.25, at the sides
//   lamp pods lat 0.905..1.39, y 0.87..1.70, lamps at lat 1.18, y 1.48 (r 0.115) and 1.07 (r 0.085)
//   lamp scoop lat +-0.42 below and +-0.30 above, y 3.38..3.71; emblem 0.35 m high at y 1.43
//   paint: lower blue to y 1.14, upper blue from 2.13; the pods' shelf runs back along the side at 1.71

import { CabNose, inRoundRect, NOSE_HOLE, type NoseLayer, type NoseScan } from "./cabNose.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { emblem } from "./cd163.ts";
import { EndFrame } from "./mdmotCab.ts";
import { strokeText } from "./strokeFont.ts";

type P2 = [number, number];
type P3 = [number, number, number];

/** The published 95.29 m of the set over the native drawing's 98.8 m: the scale of every length along the cars. */
export const K_451 = 95.29 / 98.8;
/** The nose tip and the coupler's face, u, and where the cab's shell meets the body behind it. */
export const TIP_U = -4.12, COUPLER_U = -4.45, JOIN_U = -0.86;
/** Factory x of the motor car's u. */
export const mx = (u: number): number => K_451 * (8.05 - u);
/** The depth behind the nose tip of the motor car's u. */
export const dOf = (u: number): number => K_451 * (u - TIP_U);

/** Half the body's width, its foot between the bogies and over them, its eave and crown. */
export const HALF_451 = 1.5, FOOT_451 = 0.572, CUT_451 = 0.713, EAVE_451 = 3.25, CROWN_451 = 3.88;
/** The roof's half width by height, eave to crown. */
export const ROOF_451: P2[] = [[EAVE_451, HALF_451], [3.38, 1.475], [3.5, 1.39], [3.61, 1.2], [3.72, 0.94], [3.8, 0.66], [3.86, 0.36], [CROWN_451, 0.02]];
/** The paint's lines: the lower and the upper blue, and the upper one along the saloon. */
export const LINE_LOW = 1.143, LINE_CAB = 2.13, LINE_SALOON = 2.638;

/** The paint as the cab needs it. */
export interface CabPaint451 {
  /** The face's ground colour, the lower front below LINE_LOW, the screens' surround and brow. */
  face: string;
  low: string;
  brow: string;
  /** Behind the cab: a line over LINE_CAB (its top, its paint) and what stands over it; omitted: the brow's paint. */
  rear?: { from: number; line: number; mat: string };
  emblem: string;
}

const lerp = (t: ReadonlyArray<P2>, y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t[t.length - 1]![1];
};
const smooth = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Half the width, the centre line's depth and how far the screens' recess stands inside the body, by height. */
const HALF: P2[] = [[0.31, 1.12], [0.38, 1.27], [0.46, 1.38], [0.58, 1.46], [CUT_451, HALF_451], ...ROOF_451];
const PROFILE: P2[] = [[0.31, 0.45], [0.38, 0.37], [0.46, 0.3], [0.58, 0.24], [0.75, 0.165], [0.92, 0.11], [1.1, 0.07], [1.32, 0.03], [1.5, 0.012], [1.72, 0], [2.14, 0.12], [2.2, 0.145], [2.25, 0.27], [3.04, 0.49], [3.09, 0.5], [3.12, 0.41], [3.25, 0.405], [3.38, 0.46], [3.5, 0.74], [3.61, 1.16], [3.72, 1.7], [3.8, 2.2], [3.86, 2.7], [CROWN_451, 2.95]];
const INSET: P2[] = [[2.2, 0], [2.25, 0.08], [3.04, 0.24], [3.09, 0.245], [3.12, 0]];
const CORNER = 0.42;
/** The corner's depth: long and tapering above the pods' shelf, shorter round the screens, tight below. */
const DEEP: P2[] = [[2.2, 0.93], [2.25, 0.72], [3.04, 0.6], [3.09, 0.58], [3.12, 0.92]];
const FLAT = HALF_451 - CORNER;

/** The shelf over the pods: level at the sides, an S down to the seam between them. */
const shelf = (lat: number): number => 1.32 + 0.39 * smooth((lat - 0.79) / 0.21);

const parts = (l: number, y: number): [at: number, q: number, c: number] => {
  const hw = lerp(HALF, y) - lerp(INSET, y);
  const r = Math.min(CORNER, hw * 0.98);
  const c = l <= hw - r ? 0 : 1 - Math.sqrt(Math.max(0, 1 - ((l - hw + r) / r) ** 2));
  return [lerp(PROFILE, y), (Math.min(l, hw - r) / FLAT) ** 2, c];
};
/** The raked, rounder face over the shelf. */
const upper = (l: number, y: number): number => { const g = parts(l, y); return g[0] + 0.36 * g[1] + lerp(DEEP, y) * g[2]; };
/** The lower front, square in plan with the pods' shoulders. */
const lower = (l: number, y: number): number => { const g = parts(l, y); return g[0] + 0.15 * g[1] + 0.6 * g[2]; };

/** The painted front's depth at (lat, y). */
export function skin451(lat: number, y: number): number {
  const l = Math.abs(lat);
  return y < shelf(l) ? lower(l, y) : upper(l, y);
}

/** The shell's own depth: the lower front runs over into the upper face behind the shoulders (`shoulders`). */
const shellD = (l: number, y: number): number => {
  if (y >= 1.2) return upper(l, y);
  if (y <= 1.0) return lower(l, y);
  const t = (y - 1.0) / 0.2;
  return lower(l, y) * (1 - t) + upper(l, y) * t;
};

const ROWS = [0.31, 0.38, 0.46, 0.58, CUT_451, 1.0, 1.2, 1.72, 2.2, 2.25, 2.65, 3.04, 3.09, 3.12, 3.25, 3.38, 3.5, 3.61, 3.72, 3.8, CROWN_451];

/** One of the two screens, `g` inside its rubber's edge; its outer side leans in with the rake. */
const inScreen = (lat: number, y: number, g: number): boolean => {
  const l = Math.abs(lat);
  const outer = 1.092 - ((y - 2.27) / 0.77) * 0.055;
  const inner = 0.043;
  const w = (outer - inner) / 2;
  return y > 2.2 && y < 3.08 && inRoundRect(l, y, inner + w, 2.657, w - g, 0.385 - g, 0.09 - g * 0.6);
};
/** The corner window, over the corner's arc (u runs 1..2 round it): its front edge leans back with the rake. */
const inCorner = (u: number, y: number, g: number): boolean => {
  const t = (y - 2.27) / 0.77;
  const a = 1.2 + t * 0.2, b = 1.965;
  const k = 0.76 - t * 0.12;
  return y > 2.2 && y < 3.08 && inRoundRect(Math.abs(u) * k, y, ((a + b) / 2) * k, 2.657, ((b - a) / 2) * k - g, 0.385 - g, 0.1 - g * 0.6);
};
/** The roof's lower edge on the face: over the brow in the middle, at the eave from the corners on. */
const roofLine = (lat: number): number => EAVE_451 + 0.16 * Math.max(0, 1 - (lat / 1.44) ** 2);

function layers(p: CabPaint451): NoseLayer[] {
  const list: NoseLayer[] = [];
  // across the front the shoulders carry the line
  if (p.low !== p.face) list.push({ mat: p.low, name: "lower front", inside: (q) => q.y <= (q.side ? LINE_LOW : 1.2), where: { y: [0.3, 1.21] } });
  list.push({ mat: p.brow, name: "light band", inside: (q) => q.y >= LINE_CAB, where: { y: [2.12, 4] } });
  if (p.rear) {
    const { from, line, mat } = p.rear;
    const d = dOf(from);
    list.push({ mat, name: "rear band", inside: (q) => q.side && q.d >= d && q.y >= line, where: { side: true, y: [line - 0.01, 4] } });
  }
  list.push({ mat: "roof", name: "roof", inside: (q) => q.y >= roofLine(q.lat), where: { y: [EAVE_451 - 0.01, 4] } });
  list.push({ mat: "rubber", name: "glass rubber", inside: (q) => !q.side && inScreen(q.lat, q.y, 0), where: { face: true, y: [2.2, 3.1] } });
  list.push({ mat: "cabGlass", name: "glass band", inside: (q) => !q.side && inScreen(q.lat, q.y, 0.028), where: { face: true, y: [2.2, 3.1] } });
  list.push({ mat: "rubber", name: "corner rubber", inside: (q) => !q.side && inCorner(q.u, q.y, 0), where: { face: true, y: [2.2, 3.1] } });
  list.push({ mat: "cabGlass", name: "corner glass", inside: (q) => !q.side && inCorner(q.u, q.y, 0.028), where: { face: true, y: [2.2, 3.1] } });
  // the brow's underside is drawn apart (`soffit`)
  list.push({ mat: NOSE_HOLE, name: "soffit", inside: (q) => q.y >= SOFFIT[0] && q.y <= SOFFIT[1], where: { y: [SOFFIT[0], SOFFIT[1]] } });
  // the sides end over the bogie, behind the chin
  const cut = dOf(-2.02);
  list.push({ mat: NOSE_HOLE, name: "bogie cut", inside: (q) => q.side && q.d >= cut && q.y < CUT_451, where: { side: true, y: [0.3, CUT_451] } });
  return list;
}

const SOFFIT: P2 = [3.09, 3.12];
const COLS: [number, number, number, number] = [8, 6, 1, 1];
/** The shell's columns, across the face and round to the body. */
const columns = (): number[] => {
  const half = [...Array.from({ length: COLS[0] + 1 }, (_, i) => i / COLS[0]), ...Array.from({ length: COLS[1] }, (_, i) => 1 + (i + 1) / COLS[1]), 3, 4];
  return [...half.slice(1).map((u) => -u).reverse(), ...half];
};

const TIP_X = mx(TIP_U);
/** The normal of a quad from its diagonals a-c and b-d. */
const across = (a: P3, c: P3, b: P3, d: P3): Vec3 => {
  const [u, v] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - b[0], d[1] - b[1], d[2] - b[2]]] as [P3, P3];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};
const quads = (m: MeshBuilder, mat: string, a: P3[], b: P3[], n: (i: number) => Vec3): void => {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    m.facets(mat, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], n(i));
  }
};

/** The painted shell from the nose tip back to JOIN_U, with the chin's floor. */
export function cabShell451(m: MeshBuilder, p: CabPaint451, scan: NoseScan): void {
  const nose = shell(m, p, scan);
  nose.draw();
  m.scope("soffit", () => {
    const us = columns();
    for (let i = 0; i + 1 < us.length; i++) {
      const [a, b] = [us[i]!, us[i + 1]!];
      const [p0, p1, p2, p3] = [nose.at(a, SOFFIT[0]).p, nose.at(b, SOFFIT[0]).p, nose.at(b, SOFFIT[1]).p, nose.at(a, SOFFIT[1]).p];
      m.facets(p.brow, [p0, p1, p2, p0, p2, p3], across(p0, p2, p1, p3));
    }
  });
  m.scope("shoulders", () => shoulders(m, p));
  m.scope("chin", () => {
    const end = dOf(-2.02);
    const ring: P3[] = [];
    for (let i = 0; i <= 24; i++) {
      const q = nose.at(-2 + i / 6, 0.31);
      if (q.d < end) ring.push(q.p);
    }
    const back = mx(-2.02);
    ring.push([back, 0.31, -1.12], [back, 0.31, 1.12]);
    m.facets("underframe", ring.slice(1, -1).flatMap((v, i): Vec3[] => [ring[0]!, v, ring[i + 2]!]), [0, -1, 0]);
    const wall: P2[] = [[-1.12, 0.31], [1.12, 0.31], [1.27, 0.38], [1.38, 0.46], [1.46, 0.58], [1.5, CUT_451], [-1.5, CUT_451], [-1.46, 0.58], [-1.38, 0.46], [-1.27, 0.38]];
    m.slab("underframe", wall.map(([z, y]): P3 => [back + 0.004, y * 0.995 + 0.004, z * 0.995]), [0.02, 0, 0]);
    m.facets("underframe", [[back + 0.02, CUT_451, -1.5], [mx(JOIN_U), CUT_451, -1.5], [mx(JOIN_U), CUT_451, 1.5], [back + 0.02, CUT_451, -1.5], [mx(JOIN_U), CUT_451, 1.5], [back + 0.02, CUT_451, 1.5]], [0, -1, 0]);
  });
}

/**
 * The lower front standing out of the raked face up to the shelf: a mesh whose columns end on the
 * shelf's own line, so the S beside each pod is as smooth as its columns, and which runs round the
 * corner until the two skins meet on the side.
 */
function shoulders(m: MeshBuilder, p: CabPaint451): void {
  // lat across the front and the corner, then points straight back along the side
  const lats = [0, 0.4, 0.79, 0.825, 0.855, 0.885, 0.915, 0.945, 0.98, 1.04, 1.12, 1.22, 1.31, 1.38, 1.43, 1.47, 1.491, HALF_451];
  const f = new EndFrame(m, 1, TIP_X);
  const end = upper(HALF_451, 1.72);
  const low = lower(HALF_451, 1.5);
  type Col = { top: number; at: (y: number, out: number) => P3; back: P3 };
  const col = (l: number, k: number): Col => {
    const top = shelf(l) - 0.012;
    return { top, at: (y, out) => f.p(lower(l, y) - out, y, k * l), back: f.p(Math.max(upper(l, top + 0.024) - 0.002, 0), top + 0.024, k * l) };
  };
  const sideCol = (d: number, k: number): Col => ({ top: 1.698, at: (y, out) => f.p(d, y, k * (HALF_451 + Math.min(out, 0.003))), back: f.p(Math.max(d, end - 0.02), 1.722, k * HALF_451) });
  for (const k of [-1, 1]) {
    const cols = [...lats.map((l) => col(l, k)), sideCol(low + (end - low) * 0.5, k), sideCol(end + 0.02, k)];
    for (let i = 0; i + 1 < cols.length; i++) {
      const [a, b] = [cols[i]!, cols[i + 1]!];
      const n: Vec3 = i < 11 ? [1, 0, 0] : [0.4, 0, -k];
      const ys = (c: Col): number[] => [1.0, LINE_LOW, c.top - 0.13, c.top - 0.03, c.top];
      const out = [0.002, 0.004, 0.004, 0.0, -0.016];
      const [ya, yb] = [ys(a), ys(b)];
      const row = (c: Col, y: number, j: number) => c.at(y, out[j]!);
      for (let j = 0; j < 4; j++) {
        const [p0, p1, p2, p3] = [row(a, ya[j]!, j), row(b, yb[j]!, j), row(b, yb[j + 1]!, j + 1), row(a, ya[j + 1]!, j + 1)];
        m.facets(j === 0 ? p.low : p.face, [p0, p1, p2, p0, p2, p3], n);
      }
      const [t0, t1] = [row(a, ya[4]!, 4), row(b, yb[4]!, 4)];
      m.facets(p.face, [t0, t1, b.back, t0, b.back, a.back], i < 15 ? [0.3, 1, 0] : [0, 0.2, -k]);
    }
  }
}

const shell = (m: MeshBuilder, p: CabPaint451, scan?: NoseScan): CabNose =>
  new CabNose(m, {
    ...(scan ? { shared: scan } : {}),
    e: 1, xTip: TIP_X, dJoin: dOf(JOIN_U), dSide: dOf(-2.68),
    profile: PROFILE, half: HALF, corner: [[0.31, CORNER]], planInset: INSET,
    reshape: (lat, y) => shellD(lat, y),
    rows: ROWS, base: p.face, layers: layers(p), cols: COLS, tolerance: 0.03, noBottomCap: true, capTop: "roof",
  });

/** The pod's edge on the skin and the edge of its sunk lamp board, (lat, y) from the shoulder round. */
const POD_OUT: P2[] = [[1.0, 1.69], [1.12, 1.702], [1.3, 1.698], [1.385, 1.662], [1.425, 1.55], [1.422, 1.35], [1.392, 1.14], [1.34, 0.995], [1.265, 0.9], [1.185, 0.866], [1.115, 0.9], [1.05, 0.985], [0.985, 1.12], [0.93, 1.28], [0.905, 1.42], [0.912, 1.56], [0.942, 1.645]];
const POD_IN: P2[] = [[1.065, 1.652], [1.14, 1.662], [1.255, 1.655], [1.312, 1.62], [1.338, 1.53], [1.335, 1.34], [1.308, 1.15], [1.268, 1.03], [1.228, 0.962], [1.184, 0.944], [1.138, 0.962], [1.098, 1.045], [1.06, 1.165], [1.03, 1.3], [1.018, 1.43], [1.02, 1.56], [1.035, 1.62]];
const disc = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);

/** A round fitting on the face: its rim from the depth d1 out to d0 and its front, open behind. */
function dish(f: EndFrame, m: MeshBuilder, mat: string, d0: number, d1: number, front: Ring, back: Ring): void {
  f.bar(mat, d0, d1, front, back, false);
  const at = front.map(([l, y]): P3 => f.p(d0, y, l));
  m.facets(mat, at.slice(1, -1).flatMap((v, i): Vec3[] => [at[0]!, v, at[i + 2]!]), [1, 0, 0]);
}

/** One pod, side k: its rim rolling out of the skin round a sunk board with two lamps and the ribbed red strip. */
function pod(m: MeshBuilder, k: number, paint: string): void {
  const f = new EndFrame(m, 1, TIP_X);
  const at = (l: number, y: number, out: number): P3 => f.p(skin451(l, y) - out, y, k * l);
  const mix = (t: number): P2[] => POD_IN.map(([l, y], i): P2 => [l + (POD_OUT[i]![0] - l) * t, y + (POD_OUT[i]![1] - y) * t]);
  const [cl, cy] = [1.17, 1.33];
  const rings: Array<[P2[], number]> = [[mix(1.06), -0.012], [mix(0.8), 0.036], [mix(0.42), 0.066], [mix(0.1), 0.066], [mix(-0.03), 0.012]];
  const pts = rings.map(([r, out]) => r.map(([l, y]) => at(l, y, out)));
  for (let i = 0; i + 1 < pts.length; i++) {
    // the rings run round one way, so each quad faces as its corners turn
    const [a, b] = [pts[i]!, pts[i + 1]!];
    quads(m, paint, a, b, (j) => { const q = (j + 1) % a.length, n = across(a[j]!, b[q]!, a[q]!, b[j]!); return [-k * n[0], -k * n[1], -k * n[2]]; });
  }
  const board = pts[4]!, c = at(cl, cy, 0.012);
  m.facets("podBoard", board.flatMap((v, i): Vec3[] => [c, v, board[(i + 1) % board.length]!]), [1, 0, 0]);
  for (const [name, lat, y, r, lens] of [["head", 1.176, 1.482, 0.115, "lampClear"], ["tail", 1.186, 1.068, 0.083, "lampTail"]] as const)
    m.scope(name, () => {
      const d = skin451(lat, y);
      m.scope("bezel", () => dish(f, m, "chrome", d - 0.05, d + 0.05, disc(14, r * 0.94, k * lat, y), disc(14, r, k * lat, y)));
      m.scope("lens", () => dish(f, m, lens, d - 0.058, d - 0.048, disc(12, r * 0.55, k * lat, y), disc(12, r * 0.84, k * lat, y)));
    });
  m.scope("strip", () => {
    for (let i = 0; i < 3; i++) {
      const y = 1.222 + i * 0.024;
      const [a, b] = [1.068, 1.292];
      const pt = (l: number, yy: number, out: number): P3 => at(l, yy, out);
      const row = (yy: number, out: number): [P3, P3] => [pt(a, yy, out), pt(b, yy, out)];
      const [[p0, p1], [q0, q1], [r0, r1]] = [row(y, 0.012), row(y + 0.004, 0.036), row(y + 0.018, 0.036)];
      m.facets("reflectorRed", [p0, p1, q1, p0, q1, q0, q0, q1, r1, q0, r1, r0], [1, 0, 0]);
    }
  });
}

/** The headlamp's scoop: a trapezoid mouth over the brow, its walls running back into the roof. */
function topLamp(m: MeshBuilder): void {
  const f = new EndFrame(m, 1, TIP_X);
  const ring = (hb: number, yb: number, ht: number, yt: number): P2[] => {
    const h = yt - yb;
    return [[-hb, yb], [hb, yb], [ht + (hb - ht) * 0.3, yb + h * 0.7], [ht, yt - h * 0.07], [ht - 0.05, yt], [-ht + 0.05, yt], [-ht, yt - h * 0.07], [-ht - (hb - ht) * 0.3, yb + h * 0.7]];
  };
  const P = (r: P2[], d: number): P3[] => r.map(([l, y]) => f.p(d, y, l));
  const front = ring(0.42, 3.365, 0.31, 3.69), mid = ring(0.42, 3.46, 0.28, 3.825), back = ring(0.36, 3.6, 0.27, 3.945);
  const [d0, d1, d2] = [0.425, 1.15, dOf(-1.6)];
  m.scope("housing", () => {
    f.bar("roof", d0, d1, front, mid, false);
    f.bar("roof", d1, d2, mid, back, false);
    const lip = ring(0.335, 3.415, 0.262, 3.648), deep = ring(0.31, 3.43, 0.24, 3.632);
    // the lip's face, the mouth's dark walls and the mesh at its back
    quads(m, "roofLip", P(front, d0), P(lip, d0 + 0.012), () => [1, 0, 0]);
    quads(m, "mesh", P(lip, d0 + 0.012), P(deep, d0 + 0.2), (i) => { const a = lip[i]!, b = lip[(i + 1) % 8]!; return [0.1, 3.53 - (a[1] + b[1]) / 2, (a[0] + b[0]) / 2]; });
    const back1 = P(deep, d0 + 0.2);
    m.facets("mesh", back1.slice(1, -1).flatMap((v, i): Vec3[] => [back1[0]!, v, back1[i + 2]!]), [1, 0, 0]);
  });
  m.scope("bezel", () => dish(f, m, "chrome", d0 + 0.085, d0 + 0.2, disc(16, 0.112, 0, 3.533), disc(16, 0.112, 0, 3.533)));
  m.scope("lens", () => dish(f, m, "lampClear", d0 + 0.07, d0 + 0.09, disc(14, 0.075, 0, 3.533), disc(14, 0.098, 0, 3.533)));
  m.scope("second lamp", () => dish(f, m, "lampDish", d0 + 0.16, d0 + 0.2, disc(12, 0.085, -0.2, 3.533), disc(12, 0.085, -0.2, 3.533)));
}

/** Everything on the shell: pods, lamps, wipers, handrail, mirrors, emblem and number. */
export function cabFittings451(m: MeshBuilder, p: CabPaint451, number: string): void {
  const f = new EndFrame(m, 1, TIP_X);
  const nose = shell(m, p);
  const S = (l: number, y: number, out: number): P3 => [skin451(l, y) - out, y, l];
  m.scope("lamp pods", () => { for (const k of [-1, 1]) m.scope(k < 0 ? "right" : "left", () => pod(m, k, p.face)); });
  m.scope("top lamp", () => topLamp(m));
  m.scope("handrail bar", () => {
    const at = (u: number): Vec3 => { const q = nose.at(u, 2.19), n = nose.normal(u, 2.1); return [q.p[0] + n[0] * 0.045, 2.215, q.p[2] + n[2] * 0.022]; };
    const us = [-1.8, -1.55, -1.3, -1, -0.5, 0, 0.5, 1, 1.3, 1.55, 1.8];
    for (let i = 0; i + 1 < us.length; i++) m.rod(p.brow, at(us[i]!), at(us[i + 1]!), 0.017, 5);
    for (const u of [-1.75, -0.75, 0, 0.75, 1.75]) { const q = nose.at(u, 2.18).p; m.rod(p.brow, q, at(u), 0.013, 4); }
  });
  m.scope("wipers", () => {
    for (const [l0, l1, lean] of [[-0.6, -0.85, 0.01], [0.46, 0.29, -0.03]] as Array<[number, number, number]>) {
      for (const o of [0, 0.05]) f.rod("rubber", S(l0 - o, 3.045, 0.02), S(l1 + 0.01 - o * 0.4, 2.71 + o * 0.5, 0.035), 0.008, 4);
      f.rod("rubber", S(l1 - lean, 2.93, 0.022), S(l1 + lean, 2.45, 0.022), 0.012, 4);
    }
  });
  m.scope("mirrors", () => {
    for (const k of [-1, 1]) {
      const [d, z] = [dOf(-3.05), k * 1.44];
      const foot = (y: number): P3 => { const q = nose.at(-k * 1.62, y); return [q.d - 0.005, y, -q.p[2]]; };
      const [a, b] = [foot(3.16), foot(2.2)];
      const s = Math.sign(a[2]);
      f.pipe("rubber", [a, [d, 3.19, s * Math.abs(z)], [d, 2.24, s * Math.abs(z)], b], 0.013, 5);
      f.bar("rubber", d - 0.055, d - 0.015, disc(8, 0.09, s * 1.452, 2.74).map(([l, y]): P2 => [s * 1.452 + (l - s * 1.452) * 0.85, 2.74 + (y - 2.74) * 2.0]));
    }
  });
  const flat = (mat: string, tris: P2[]) => m.facets(mat, tris.map(([l, y]) => f.p(skin451(l, y) - 0.007, y, l)), [1, 0, 0]);
  m.scope("emblem", () => flat(p.emblem, emblem(-0.225, 1.43, 0.35, false).map(([l, y]): P2 => [l * 1.3, y])));
  m.scope("running number", () => flat("letteringDark", strokeText(number, -0.89, 1.163, 0.108, 0.058, 0.018, false, 0.026)));
  m.scope("coupling sign", () => {
    const ink = p.low === p.face ? "letteringDark" : "signWhite";
    const bar = (a: number, b: number, y0: number, y1: number): P2[] => [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]];
    const c = -0.76, y = 0.955;
    flat(ink, [-1, 1].flatMap((k): P2[] => [...bar(c + k * 0.062 - 0.004, c + k * 0.062 + 0.004, y - 0.05, y + 0.05), ...bar(c + k * 0.044 - 0.018, c + k * 0.044 + 0.018, y + 0.043, y + 0.051), ...bar(c + k * 0.044 - 0.018, c + k * 0.044 + 0.018, y - 0.051, y - 0.043), [c + k * 0.052, y], [c + k * 0.022, y - 0.022], [c + k * 0.022, y + 0.022], ...bar(c + k * 0.014 - 0.01, c + k * 0.014 + 0.01, y - 0.006, y + 0.006)]));
  });
  m.scope("lamp irons", () => { for (const k of [-1, 1]) { const d = skin451(0.735, 1.375); f.box("lampIron", d - 0.03, d + 0.05, 1.34, 1.41, k * 0.735 - 0.035, k * 0.735 + 0.035); } });
  m.scope("steps", () => {
    for (const k of [-1, 1]) {
      const d = skin451(0.75, 0.7);
      f.box("couplingSteel", d - 0.13, d + 0.05, 0.695, 0.715, k * 0.75 - 0.125, k * 0.75 + 0.125);
      for (const l of [-0.06, 0.05]) f.gusset("couplingSteel", [[d - 0.09, 0.694], [d + 0.06, 0.694], [d + 0.06, 0.57], [d + 0.01, 0.57]], k * 0.75 + l - 0.012, k * 0.75 + l + 0.012);
    }
  });
}

const roundBox = (l0: number, l1: number, y0: number, y1: number, r: number, n = 3): Ring => {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};

/** The automatic coupler in its opening under a rolled cover, its handles, the hoses and the rail guards. */
export function coupler451(m: MeshBuilder): void {
  const f = new EndFrame(m, 1, TIP_X);
  const face = dOf(COUPLER_U);
  const S = "couplingSteel";
  m.scope("coupler", () => {
    m.scope("opening", () => {
      const o = roundBox(-0.4, 0.4, 0.66, 1.19, 0.17);
      const pts = o.map(([l, y]) => f.p(skin451(l, y) - 0.008, y, l)), c = f.p(skin451(0, 0.92) - 0.008, 0.92, 0);
      m.facets("opening", pts.flatMap((v, i): Vec3[] => [c, v, pts[(i + 1) % pts.length]!]), [1, 0, 0]);
    });
    m.scope("head", () => {
      f.bar(S, face + 0.02, face + 0.34, roundBox(-0.27, 0.31, 0.7, 1.05, 0.035, 1));
      dish(f, m, S, face, face + 0.06, disc(16, 0.115, -0.115, 0.875), disc(16, 0.135, -0.115, 0.875));
      dish(f, m, "opening", face + 0.012, face + 0.025, disc(16, 0.118, 0.145, 0.875), disc(16, 0.118, 0.145, 0.875));
      f.box(S, face + 0.006, face + 0.03, 0.86, 0.892, 0.05, 0.24);
      dish(f, m, S, face, face + 0.025, disc(8, 0.026, 0.02, 1.015), disc(8, 0.026, 0.02, 1.015));
      dish(f, m, S, face, face + 0.025, disc(8, 0.026, 0.02, 0.74), disc(8, 0.026, 0.02, 0.74));
    });
    m.scope("cover", () => {
      const roll: Ring = Array.from({ length: 9 }, (_, i): P2 => [face + 0.17 + 0.17 * Math.cos(Math.PI * (i / 8)), 1.055 + 0.125 * Math.sin(Math.PI * (i / 8))]);
      f.gusset("coverGrey", roll, -0.29, 0.29);
      f.box(S, face + 0.02, 0.1, 1.04, 1.07, -0.33, -0.26);
      f.box(S, face + 0.02, 0.1, 1.04, 1.07, 0.27, 0.35);
    });
    m.scope("shaft", () => f.bar(S, face + 0.3, 0.5, disc(10, 0.16, 0.02, 0.87)));
    m.scope("handles", () => {
      f.rod("cockRed", [face + 0.1, 0.71, -0.44], [face + 0.1, 0.72, -0.27], 0.02, 5);
      f.rod("cockRed", [face + 0.08, 0.7, 0.06], [face + 0.02, 0.46, 0.25], 0.02, 5);
    });
    m.scope("hoses", () => {
      const pipe = (r: number, pts: P3[]) => f.pipe("rubber", pts, r, 5);
      const on = (l: number, y: number): P3 => [skin451(l, y) + 0.01, y, l];
      pipe(0.027, [on(-0.52, 0.94), [-0.1, 0.9, -0.54], [-0.16, 0.62, -0.62], [-0.15, 0.36, -0.55], [-0.12, 0.27, -0.44], [-0.1, 0.36, -0.33], [-0.05, 0.68, -0.29]]);
      pipe(0.03, [on(0.02, 0.46), [-0.02, 0.42, 0.02], [-0.06, 0.24, 0.12], [-0.08, 0.17, 0.25], [-0.1, 0.32, 0.37], [-0.14, 0.62, 0.4], [-0.12, 0.98, 0.36]]);
      pipe(0.027, [on(0.5, 0.94), [-0.1, 0.88, 0.55], [-0.13, 0.65, 0.6], [-0.12, 0.47, 0.5], [-0.06, 0.5, 0.33], [0.05, 0.68, 0.2]]);
      for (const l of [-0.52, 0.5]) f.box("cockRed", skin451(l, 0.94) - 0.05, skin451(l, 0.94) + 0.02, 0.915, 0.965, l - 0.028, l + 0.028);
    });
  });
  m.scope("rail guards", () => {
    for (const k of [-1, 1]) {
      f.box("guardYellow", 0.58, 0.61, 0.105, 0.265, k * 0.62 - 0.215, k * 0.62 + 0.215);
      f.box("underframe", 0.61, 0.68, 0.13, 0.36, k * 0.72 - 0.05, k * 0.72 + 0.05);
      f.box("underframe", 0.61, 1.3, 0.24, 0.32, k * 0.72 - 0.06, k * 0.72 + 0.06);
      f.rod("underframe", [0.66, 0.2, k * 0.75], [0.66, 0.2, k * 1.06], 0.022, 5);
    }
    f.box("underframe", 0.68, 1.6, 0.2, 0.32, -0.5, 0.5);
  });
}
