// The FS ETR 300 "Settebello"'s end: a round observation lounge glazed right round the front, the
// driver's cab in a dome on the roof behind it, and two green cheeks swelling out over the leading
// bogie with a red louvred panel between them, the lamps and black buffer blocks at their front.
//
// The lounge is a cab face (seriesCab.ts), its glass and pillars paint on one skin; the cheeks, the red
// panel, the buffers and the dome are fittings. Places are d behind the buffers' front, heights over the
// rail, read from three photographs whose cameras were solved together (assets/fs-etr300/SOURCES.md).
// See docs/models/fs-etr300.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesCabFace } from "./seriesCab.ts";

/** Where the lounge's skin meets the body, d behind the buffers. */
export const ETR300_JOIN = 5;
/** The body's section: half width, belly, shoulder and crown, the skirt's top and bottom. */
export const ETR300_BODY = { W: 1.45, Y: 1.3, S: 3.2, C: 3.75, A: 1.0, B: 0.55 };
/** The paint's heights: the lower green's top, the window band's foot and head. */
export const ETR300_LINES = { lower: 1.28, sill: 2.18, head: 3.19 };
/** The dome: its middle (d), its reach ahead of it, half width, the height it springs from and its top, its rear end. */
export const ETR300_DOME = { d: 5.3, ahead: 1.65, hw: 1.15, y0: 3.3, y1: 4.3, rear: 9.3 };

/** The lounge's glass by height: its foot, head and rounded rear end. */
const GLASS_BACK: Pt[] = [[2.34, 4.1], [2.42, 4.24], [2.54, 4.28], [2.66, 4.2], [2.77, 3.95], [2.85, 3.6], [2.91, 3.15], [2.94, 2.6]];
const FRAME_BACK: Pt[] = [[2.29, 4.12], [2.38, 4.28], [2.54, 4.34], [2.68, 4.26], [2.81, 3.99], [2.89, 3.64], [2.95, 3.18], [2.98, 2.6]];
const AHEAD = (y0: number, y1: number): Pt[] => [[y0, -9], [y1, -9]];
/** A pillar between two panes: its foot and head (d), leaning back toward its head. */
const pillar = (foot: number, head: number, w: number): { mat: string; front: Pt[]; back: Pt[] } => ({ mat: "frameSilver", front: [[2.33, foot], [2.95, head]], back: [[2.33, foot + w], [2.95, head + w]] });

const PROFILE: Pt[] = [[0.55, 1.75], [1.0, 1.72], [1.28, 1.7], [1.34, 1.25], [1.42, 1.0], [1.55, 0.78], [1.7, 0.64], [1.9, 0.54], [2.1, 0.5], [2.32, 0.5], [2.6, 0.57], [2.95, 0.78], [3.1, 0.92], [3.24, 1.1], [3.36, 1.32], [3.48, 1.65], [3.57, 2.1], [3.65, 2.9], [3.71, 3.9], [3.75, 5]];
const DEPTH: Pt[] = [[0.55, 1.2], [1.28, 1.3], [1.34, 1.7], [1.55, 2.1], [1.9, 2.4], [2.32, 2.45], [2.95, 2.5], [3.24, 2.4], [3.48, 2.2], [3.65, 1.7], [3.71, 1.0], [3.75, 0.01]];

export const ETR300_FACE: SeriesCabFace = {
  dJoin: ETR300_JOIN, dSide: 4.2, reach: 0, first: 7.2, roofFrom: 9, cols: [1, 11, 1, 2], tolerance: 0.028,
  profile: PROFILE, corner: PROFILE.map(([y]): Pt => [y, 1.6]), cornerDepth: DEPTH,
  rows: [0.55, 1.0, 1.28, 1.34, 1.42, 1.55, 1.7, 1.9, 2.1, 2.29, 2.6, 2.98, 3.1, 3.24, 3.36, 3.48, 3.57, 3.65, 3.71, 3.75],
  bands: () => [[0, ETR300_LINES.lower, "under"], [ETR300_LINES.lower, 9, "grey"]],
  lodBands: [[0, ETR300_LINES.lower, "green"], [ETR300_LINES.lower, 9, "grey"]],
  wheelCut: { d: 1.95, y: ETR300_BODY.A },
  paint: [
    { mat: "frameSilver", front: AHEAD(2.29, 2.98), back: FRAME_BACK },
    { mat: "cabGlass", front: AHEAD(2.34, 2.94), back: GLASS_BACK },
    pillar(0.97, 1.16, 0.06), pillar(1.62, 1.8, 0.055), pillar(2.72, 2.98, 0.055),
  ],
  // the pillar on the centre line
  fields: [{ mat: "frameSilver", pts: [[-0.024, 2.32], [0.024, 2.32], [0.024, 2.96], [-0.024, 2.96]] }],
  panes: [], lodGlass: { hw: 1.3, y: [2.34, 2.94] },
};

type At = (d: number, y: number, z: number) => Vec3;
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const normalOf = (a: Vec3, b: Vec3, c: Vec3): Vec3 => {
  const [u, v] = [minus(b, a), minus(c, a)];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};
/** A surface through rows of points, its facets facing away from `core` (a point inside it for each row). */
function skin(m: MeshBuilder, mat: string, rows: readonly Vec3[][], core: readonly Vec3[]): void {
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i]!.length; j++) {
    const [a, b, c, d] = [rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!];
    for (const t of [[a, b, c], [a, c, d]] as Array<[Vec3, Vec3, Vec3]>) {
      const n = normalOf(t[0], t[1], t[2]);
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
      const o = minus(t[0], core[i]!), k = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 : 1;
      m.facets(mat, t, [n[0] * k, n[1] * k, n[2] * k]);
    }
  }
}
/** A flat fan over a ring, facing `n`. */
function lid(m: MeshBuilder, mat: string, ring: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push(ring[0]!, ring[i]!, ring[i + 1]!);
  m.facets(mat, pts, n);
}

/** A cheek's sections: d, its inner and outer half widths, its foot and head; over the bogie only the outer shell hangs down. */
export const ETR300_CHEEK: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0.24, 0.66, 1.2, 0.86, 1.4], [0.32, 0.57, 1.3, 0.72, 1.5], [0.5, 0.5, 1.39, 0.57, 1.58], [0.8, 0.46, 1.46, 0.47, 1.63], [1.25, 0.45, 1.51, 0.43, 1.655], [1.65, 0.45, 1.525, 0.43, 1.65],
  [1.95, 0.5, 1.53, 0.43, 1.64], [2.2, 0.98, 1.53, 0.53, 1.63], [2.5, 1.17, 1.53, 0.7, 1.615], [2.75, 1.19, 1.53, 0.78, 1.605], [3.8, 1.19, 1.53, 0.79, 1.525], [4.6, 1.19, 1.53, 0.79, 1.44],
  [5.4, 1.19, 1.53, 0.785, 1.335], [6.0, 1.19, 1.53, 0.78, 1.235], [6.35, 1.2, 1.525, 0.78, 1.15], [6.55, 1.22, 1.515, 0.79, 1.04],
];

function cheek(m: MeshBuilder, P: At, s: number): void {
  const n = 16;
  const ring = ([d, zi, zo, y0, y1]: readonly [number, number, number, number, number]): Vec3[] => {
    // the crest moves out from the cheek's middle at the front to its outer edge over the bogie
    const t = Math.min(1, Math.max(0, (d - 0.5) / 3)), zc = Math.max(zi + 0.05, 0.93 + 0.43 * t), e = 0.74 - 0.24 * t;
    return Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const a = (2 * Math.PI * (i % n)) / n + Math.PI / n, [c, q] = [Math.cos(a), Math.sin(a)];
      return P(d, (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sign(q) * Math.abs(q) ** e, s * (zc + (c > 0 ? zo - zc : zc - zi) * Math.sign(c) * Math.abs(c) ** e));
    });
  };
  const rows = ETR300_CHEEK.map(ring), mid = (t: readonly [number, number, number, number, number]): Vec3 => P(t[0], (t[3] + t[4]) / 2, (s * (t[1] + t[2])) / 2);
  skin(m, "green", rows, ETR300_CHEEK.map(mid));
  const fwd = Math.sign(P(0, 0, 0)[0] - P(1, 0, 0)[0]);
  lid(m, "green", rows[0]!.slice(0, n), [fwd, 0, 0]);
  lid(m, "green", rows[rows.length - 1]!.slice(0, n), [-fwd, 0, 0]);
}

/** The red panel between the cheeks: [y, d], from under the lounge down and back. */
const RED: Pt[] = [[1.345, 1.5], [1.34, 0.72], [1.26, 0.58], [1.08, 0.5], [0.88, 0.53], [0.7, 0.66], [0.56, 0.88], [0.46, 1.25], [0.45, 1.93]];
const redAt = (y: number): number => { for (let i = 1; i + 1 < RED.length; i++) { const [a, b] = [RED[i]!, RED[i + 1]!]; if (y <= a[0] && y >= b[0]) return a[1] + ((a[0] - y) / (a[0] - b[0])) * (b[1] - a[1]); } return RED[1]![1]; };

function redPanel(m: MeshBuilder, P: At): void {
  const zs = [-0.62, -0.31, 0, 0.31, 0.62], bow = (z: number): number => 0.1 * (z / 0.62) ** 2;
  m.scope("panel", () => skin(m, "red", RED.map(([y, d]) => zs.map((z) => P(d + (d < 1.4 ? bow(z) : 0), y, z))), RED.map(() => P(1.4, 0.9, 0))));
  m.scope("louvres", () => {
    const fwd = Math.sign(P(0, 0, 0)[0] - P(1, 0, 0)[0]);
    for (let i = 0; i < 6; i++) {
      const y = 0.93 + i * 0.056, w = 0.27, t = 0.012;
      for (const s of [1, -1]) {
        const q = (z: number, yy: number): Vec3 => P(redAt(yy) + bow(z) - 0.008, yy, z);
        m.facets("louvre", [q(0, y - t), q(s * w, y - t), q(s * w, y + t), q(0, y - t), q(s * w, y + t), q(0, y + t)], [fwd, 0, 0]);
      }
    }
  });
}

function buffer(m: MeshBuilder, P: At, s: number): void {
  // a block of black rubber, its face slightly bowed
  const [z0, z1, y0, y1, r] = [0.58, 1.3, 0.92, 1.28, 0.09], k = 3, ring: Pt[] = [];
  for (const [cy, cz, a0] of [[y1 - r, z1 - r, 0], [y1 - r, z0 + r, 90], [y0 + r, z0 + r, 180], [y0 + r, z1 - r, 270]] as const)
    for (let j = 0; j <= k; j++) { const a = ((a0 + (90 * j) / k) * Math.PI) / 180; ring.push([cz + r * Math.cos(a), cy + r * Math.sin(a)]); }
  const loop = (d: number, g: number): Vec3[] => [...ring, ring[0]!].map(([z, y]) => P(d, 1.1 + (y - 1.1) * g, s * (0.94 + (z - 0.94) * g)));
  const rows = [loop(0, 0.8), loop(0.05, 1), loop(0.42, 0.96)], c = P(0.2, 1.1, s * 0.94), fwd = Math.sign(P(0, 0, 0)[0] - P(1, 0, 0)[0]);
  skin(m, "rubberBlock", rows, [c, c, c]);
  lid(m, "rubberBlock", rows[0]!.slice(0, ring.length), [fwd, 0, 0]);
  lid(m, "rubberBlock", rows[2]!.slice(0, ring.length), [-fwd, 0, 0]);
}

function lampUnit(m: MeshBuilder, P: At, s: number): void {
  const [y, z] = [1.47, s * 0.86];
  m.scope("housing", () => m.rod("frameSilver", P(0.17, y, z), P(0.62, y, z), 0.125, 14));
  m.scope("lens", () => m.rod("lampHead", P(0.155, y + 0.015, z), P(0.172, y + 0.015, z), 0.09, 12));
  m.scope("tail lamp", () => m.rod("lampRed", P(0.155, y - 0.093, z), P(0.172, y - 0.093, z), 0.022, 6));
  // the thin marker rod standing on the cheek
  m.scope("marker", () => m.rod("green", P(0.72, 1.6, z + s * 0.12), P(0.72, 1.8, z + s * 0.12), 0.014, 5));
}

/** A point of the dome: ahead of its middle an ellipsoid (heading from straight ahead, elevation), behind it an arch running down to the roof. */
function domePoint(P: At, along: number, el: number, side: number, proud = 0): Vec3 {
  const o = ETR300_DOME, h = o.y1 - o.y0;
  if (along <= 90) {
    const a = (along * Math.PI) / 180;
    return P(o.d - (o.ahead + proud) * Math.cos(el) * Math.cos(a), o.y0 + (h + proud) * Math.sin(el), side * (o.hw + proud) * Math.cos(el) * Math.sin(a));
  }
  const t = along - 90, top = domeTop(o.d + t);
  return P(o.d + t, o.y0 + (top - o.y0 + proud) * Math.sin(el), side * (o.hw - 0.012 * t * t + proud) * Math.cos(el));
}
/** The dome's ridge behind its middle. */
const domeTop = (d: number): number => {
  const T: Pt[] = [[5.3, 4.3], [6.1, 4.27], [6.9, 4.17], [7.7, 4.02], [8.5, 3.85], [9.3, 3.67]];
  for (let i = 0; i + 1 < T.length; i++) if (d <= T[i + 1]![0]) return T[i]![1] + ((d - T[i]![0]) / (T[i + 1]![0] - T[i]![0])) * (T[i + 1]![1] - T[i]![1]);
  return T[T.length - 1]![1];
};

/** A pane on the dome: along (degrees ahead of the middle, 90 + metres behind it) and elevation spans, rounded, on a silver frame. */
function domePane(m: MeshBuilder, P: At, side: number, [a0, a1]: Pt, [e0, e1]: Pt, mats: readonly [string, string] = ["frameSilver", "cabGlass"]): void {
  const back = a1 > 90.01, na = back ? 4 : 7, ne = back ? 3 : 5, unit = back ? 1 : 40;
  const core = P(ETR300_DOME.d + (back ? (a0 + a1) / 2 - 90 : 0), ETR300_DOME.y0, 0);
  [0, 1].forEach((k) => {
    const [da, de] = [k * 0.045 * unit, k * 0.04];
    const rows = Array.from({ length: ne + 1 }, (_, i) => {
      const v = i / ne, el = e0 + de + (e1 - e0 - 2 * de) * v;
      // the corners rounded off toward the pane's head and, less, its foot
      const cut = (0.2 * Math.max(0, (v - 0.55) / 0.45) ** 2 + 0.05 * Math.max(0, (0.2 - v) / 0.2)) * (a1 - a0);
      return Array.from({ length: na + 1 }, (_, j) => { const u = j / na; return domePoint(P, a0 + da + cut + (a1 - a0 - 2 * da - 2 * cut) * u, el, side, 0.012 + k * 0.01); });
    });
    m.scope(k ? "glass" : "frame", () => skin(m, mats[k]!, rows, rows.map(() => core)));
  });
}

function dome(m: MeshBuilder, P: At): void {
  const E = 10, els = Array.from({ length: E + 1 }, (_, i) => (i / E) * (Math.PI / 2));
  const alongs = [...Array.from({ length: 11 }, (_, i) => i * 9), 90.8, 91.6, 92.4, 93.2, 94];
  m.scope("shell", () => {
    for (const s of [1, -1]) skin(m, "grey", alongs.map((a) => els.map((e) => domePoint(P, a, e, s))), alongs.map((a) => P(ETR300_DOME.d + Math.max(0, a - 90), ETR300_DOME.y0, 0)));
  });
  m.scope("hoop", () => {
    // the raised hoop behind the cab's panes, running down to the body's sides
    const [a0, a1, o] = [90.12, 90.42, 0.035], c = P(ETR300_DOME.d + 0.27, ETR300_DOME.y0, 0);
    for (const s of [1, -1]) {
      const row = (a: number, p: number): Vec3[] => els.map((e) => domePoint(P, a, e, s, p));
      skin(m, "grey", [row(a0, 0), row(a0 + 0.05, o), row(a1 - 0.05, o), row(a1, 0)], [c, c, c, c]);
    }
  });
  m.scope("panes", () => {
    for (const s of [1, -1]) {
      m.scope("front", () => domePane(m, P, s, [2.5, 42], [0.44, 1.06]));
      m.scope("side", () => domePane(m, P, s, [47, 88], [0.44, 1.06]));
      // behind the hoop the cab's rear lights, lower one after the other
      ([[90.55, 91.15], [91.22, 91.82], [91.89, 92.49]] as Pt[]).forEach((a, i) => m.scope(`rear ${i + 1}`, () => domePane(m, P, s, a, [0.44, 0.98 - 0.05 * i])));
    }
  });
}

/** The third headlight in its housing on the lounge's brow. */
function browLamp(m: MeshBuilder, P: At): void {
  const y = 3.34;
  m.scope("housing", () => m.rod("grey", P(1.0, y, 0), P(1.6, y + 0.02, 0), 0.14, 14));
  m.scope("bezel", () => m.rod("frameSilver", P(0.985, y, 0), P(1.05, y, 0), 0.148, 14));
  m.scope("lens", () => m.rod("lampHead", P(0.97, y, 0), P(0.987, y, 0), 0.112, 14));
}

/** Everything of the end that stands off the lounge's skin; `X` maps d behind the buffers. */
export function etr300End(m: MeshBuilder, X: (d: number) => number): void {
  const P: At = (d, y, z) => [X(d), y, z];
  m.scope("cheeks", () => { for (const s of [1, -1]) cheek(m, P, s); });
  m.scope("red panel", () => redPanel(m, P));
  m.scope("buffers", () => { for (const s of [1, -1]) buffer(m, P, s); });
  m.scope("lamps", () => { for (const s of [1, -1]) lampUnit(m, P, s); });
  m.scope("brow lamp", () => browLamp(m, P));
  m.scope("dome", () => dome(m, P));
}
