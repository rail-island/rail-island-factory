// The Renfe 252's cab end (es252.ts; docs/models/spain-trains.md): the face folded forward to an edge above the
// lamps, the windscreen with its cut upper corners, the cab's dome, and below them the open buffer beam.
//
// Measured through cameras fitted together over six photographs (assets/renfe-252/SOURCES.md: 252 003, 005, 024,
// 055, 064, 066; 70 points, 1.3 - 2.4 px rms), tied to the buffers' faces, the 3.0 m width and the rail:
// - the face's foot at 1.40, 9.61 from the middle; it leans FORWARD to the edge at 2.02 (9.745), then back in one
//   plane, 0.42 a metre, past the windscreen (2.62 - 3.44) and the top headlights (3.50 - 3.81) to the roof;
// - bowed 0.07 z^2 across, corners rounding into the sides from 1.13 out to 9.15 along;
// - lamp boxes 0.575 - 1.09 out, 1.57 - 1.84 up, the ribbed inserts 0.39 - 0.575 beside them;
// - the walls upright to 3.31, then the cant to 1.28 out at 3.84. The cab's dome (4.2) stands over the machine room's
//   roof (3.9) and drops to it between 7.35 and 6.78;
// - the buffer beam 0.80 - 1.24 with a housing at either end, plates 0.85 wide with their inner corners cut.
// One end is drawn at +x; the other is it turned round. Places are [d, y, z]: d metres behind the buffers' faces.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { lerpTable } from "./czElectricKit.ts";
import { boss } from "./cd130Body.ts";
import { block, side } from "./vehicleParts.ts";
import { cells, disc, laid, painted, rect, ribbon, strip, type Face, type Field, type Poly } from "./atRailjetSkin.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the length over the buffers (20.38 m); the body's half width. */
export const HALF = 10.19;
export const W = 1.5;
/** The face's foot, its edge, the walls' top. */
export const FOOT = 1.4;
export const EDGE = 2.02;
export const EAVES = 3.31;
/** Where the walls' lower part and the dark recess over the beam meet, |x|. */
export const PANEL_X = 9.15;
/** Where the cab's dome has come down to the machine room's roof. */
export const DOME_END = 6.78;

/** The face's centre line [y, |x|]. */
export const TIP: Table = [[FOOT, 9.61], [EDGE, 9.745], [2.62, 9.455], [EAVES, 9.17], [3.84, 8.93], [3.97, 8.8], [4.05, 8.55], [4.12, 8.2], [4.18, 7.85], [4.205, 7.6]];
/** The half width by height: the wall, the cant, the dome. */
const HW: Table = [[FOOT, W], [EAVES, W], [3.84, 1.28], [3.97, 1.2], [4.05, 1.07], [4.12, 0.85], [4.18, 0.45], [4.205, 0.2]];
/** The machine room's roof at the same places of the section: [z, y]. */
export const ROOF_SECTION: ReadonlyArray<Pt> = [[W, EAVES], [1.28, 3.84], [1.21, 3.885], [1.05, 3.9], [0.83, 3.91], [0.44, 3.92], [0.2, 3.925]];
const BOW = 0.07;
const ROUND = 0.37;

const across = (y: number): number => { const w = lerpTable(HW, y); return Math.max(w - ROUND, w * 0.5); };
/** Where the corner has come round into the side at height y, |x|. */
export const wallEnd = (y: number): number => {
  const w = lerpTable(HW, y), zc = across(y);
  return lerpTable(TIP, y) - BOW * zc * zc - Math.min(0.37, (w - zc) * 1.05);
};
/** One row of the face from the middle to the wall. */
function rowAt(y: number): Vec3[] {
  const w = lerpTable(HW, y), zc = across(y), x0 = lerpTable(TIP, y), xe = wallEnd(y), xc = x0 - BOW * zc * zc, out: Vec3[] = [];
  for (const f of [0, 0.33, 0.67, 1]) out.push([HALF - (x0 - BOW * zc * zc * f * f), y, zc * f]);
  for (const a of [18, 36, 54, 72, 90]) { const t = (a * Math.PI) / 180; out.push([HALF - (xc - (xc - xe) * (1 - Math.cos(t))), y, zc + (w - zc) * Math.sin(t)]); }
  return out;
}
const ROWS: ReadonlyArray<Vec3[]> = TIP.map((t) => rowAt(t[0]));
/** The rows' index at the walls' top. */
const TOP = 3;
/** The face at (z, y), `off` ahead of it: model x. */
export const faceX = (z: number, y: number): number => lerpTable(TIP, y) - BOW * z * z;

export interface EndPaint {
  /** The face under the cap. */
  face: string;
  cap: string;
  /** The dome above the cant. */
  dome: string;
  /** The cap's lower edge on the face, [z, y] from the middle to the wall. */
  capEdge: ReadonlyArray<Pt>;
  /** The lamps in one black band from side to side, or in a box each. */
  band: boolean;
  /** The rails and sockets on the cap. */
  fitting: string;
  /** Marks on the face: outlines [lat, y], lat to the reader's right. */
  marks: ReadonlyArray<{ mat: string; polys: readonly Poly[] }>;
}

/** Faces drawn on half s. */
function put(m: MeshBuilder, faces: readonly Face[], s: number): void {
  for (const t of faces) m.facets(t.mat, t.p.map((p): Vec3 => [HALF - p[0], p[1], s * p[2]]), [-t.n[0], t.n[1], s * t.n[2]]);
}

/** The windscreen's outline on one half, inset by k. */
const SCREEN: ReadonlyArray<Pt> = [[0, 2.62], [1.115, 2.62], [1.115, 3.26], [1.0, 3.44], [0, 3.44]];
const pane = (k: number, inner: number): Pt[] => [[inner, 2.62 + k], [1.115 - k, 2.62 + k], [1.115 - k, 3.26 - k * 0.4], [1.0 - k * 0.5, 3.44 - k], [inner, 3.44 - k]];

/** The skin of one half, painted: one surface. */
function skin(p: EndPaint): Face[] {
  const low = cells(ROWS.slice(0, TOP + 1), () => p.face);
  const cap: Poly[] = strip(p.capEdge.map((q): Pt => [q[0], q[1]]), [[0, EAVES + 0.01], [W + 0.01, EAVES + 0.01]]);
  const lamp: Poly[] = p.band ? [rect(0, 1.085, 1.57, 1.84)] : [rect(0.575, 1.09, 1.573, 1.838)];
  const fields: Field[] = [
    { mat: "glass", polys: [pane(0.04, 0.035)] },
    { mat: "rubber", polys: [SCREEN] },
    { mat: "lampBox", polys: lamp },
    { mat: p.cap, polys: cap },
  ];
  const faces = painted(low, "front", fields);
  const high = cells(ROWS.slice(TOP), (i) => (i < 3 ? p.cap : p.dome));
  const upper: Field[] = [
    { mat: "glass", polys: [pane(0.04, 0.035)] },
    { mat: "rubber", polys: [SCREEN] },
    { mat: "topBox", polys: [rect(0, 0.262, 3.495, 3.808)] },
  ];
  return [...faces, ...painted(high, "front", upper)];
}

/** The dome behind the face, coming down to the machine room's roof. */
function dome(p: EndPaint): Face[] {
  const a: Vec3[] = [], b: Vec3[] = [], c: Vec3[] = [], d: Vec3[] = [];
  for (let i = TOP; i < ROWS.length; i++) {
    const r = ROWS[i]!, e = r[r.length - 1]!, f = ROOF_SECTION[i - TOP]!;
    a.push(e);
    b.push([HALF - 7.35, e[1], e[2]]);
    c.push([HALF - 7.02, f[1] + (e[1] - f[1]) * 0.62, f[0] + (e[2] - f[0]) * 0.62]);
    d.push([HALF - DOME_END, f[1], f[0]]);
  }
  const paint = (_i: number, j: number): string => (j < 3 ? p.cap : p.dome);
  const out = cells([a, b, c, d], paint);
  // the crown's middle
  const top = ROWS[ROWS.length - 1]!, k = a.length - 1, mid = (q: Vec3): Vec3 => [q[0], q[1], 0];
  const crown = cells([[mid(b[k]!), b[k]!], [mid(c[k]!), c[k]!], [mid(d[k]!), d[k]!]], () => p.dome);
  for (const t of crown) out.push(t);
  const fan: Vec3[] = [...top, b[k]!];
  for (let i = 0; i + 1 < fan.length; i++) out.push({ mat: p.dome, p: [mid(b[k]!), fan[i]!, fan[i + 1]!], n: [0, 1, 0] });
  return out;
}

/** Everything laid on one half of the face. */
function faceDetail(m: MeshBuilder, faces: readonly Face[], s: number, p: EndPaint): void {
  const lay = (name: string, mat: string, polys: readonly Poly[], proud: number): void => m.scope(name, () => put(m, laid(faces, "front", mat, polys, proud), s));
  // the lamp box: a dark rim, the reflectors behind one flat cover, the headlight outside, the red lamp within
  if (!p.band) lay("lamp box rim", "lampRim", [...ribbon([[0.575, 1.573], [1.09, 1.573]], 0.016), ...ribbon([[0.575, 1.838], [1.09, 1.838]], 0.016), ...ribbon([[0.583, 1.581], [0.583, 1.83]], 0.016), ...ribbon([[1.082, 1.581], [1.082, 1.83]], 0.016)], 0.004);
  const r = 0.098, y = 1.705;
  lay("lamp rims", p.band ? "rubber" : "lampRim", [disc(0.958, y, r + 0.013, r + 0.013, 14), disc(0.725, y, r + 0.008, r + 0.008, 14)], 0.007);
  lay("headlight", "lampHead", [disc(0.958, y, r, r, 14)], 0.011);
  lay("tail lamp", "lampRed", [disc(0.725, y, r - 0.004, r - 0.004, 14)], 0.011);
  // the ribbed insert towards the number
  const gaps: Poly[] = [], ribs: Poly[] = [];
  for (let i = 0; i < 6; i++) { const v = 1.578 + i * 0.0435; gaps.push(rect(0.392, 0.566, v + 0.022, v + 0.04)); ribs.push(rect(0.392, 0.566, v, v + 0.022)); }
  lay("rib gaps", p.band ? "rubber" : "ribGap", gaps, 0.004);
  if (p.band) lay("ribs", "ribGap", ribs, 0.004);
  // the twin top headlight
  lay("top lamp rims", "lampRim", [disc(0.118, 3.652, 0.106, 0.106, 14)], 0.004);
  lay("top headlight", "lampHead", [disc(0.118, 3.652, 0.092, 0.092, 14)], 0.008);
  for (const k of p.marks) lay("marks", k.mat, k.polys.map((q) => q.map((v): Pt => [-s * v[0], v[1]])), 0.005);
}

/** What stands on the face: wipers, rails, the two sockets. */
function fittings(m: MeshBuilder, p: EndPaint): void {
  const at = (z: number, y: number, off: number): Vec3 => [faceX(z, y) + off, y, z];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left fittings" : "right fittings", () => {
      m.scope("wiper", () => {
        m.rod("wiper", at(s * 0.9, 2.6, 0.0), at(s * 0.9, 2.6, 0.06), 0.03, 5);
        m.rod("wiper", at(s * 0.9, 2.6, 0.05), at(s * 1.035, 3.06, 0.055), 0.013, 4);
        m.rod("wiper", at(s * 1.05, 2.72, 0.03), at(s * 1.02, 3.37, 0.03), 0.014, 4);
      });
      m.scope("step rail", () => {
        const a = at(s * 0.68, 2.455, 0.055), b = at(s * 0.97, 2.455, 0.055);
        m.rod(p.fitting, a, b, 0.014, 5);
        for (const z of [0.68, 0.97]) m.rod(p.fitting, at(s * z, 2.455, -0.01), at(s * z, 2.455, 0.055), 0.013, 4);
      });
      m.scope("corner rail", () => {
        const c: Vec3 = [9.62, 1.64, s * 1.37], d: Vec3 = [9.65, 1.95, s * 1.37];
        m.rod("rail", c, d, 0.017, 5);
        m.rod("rail", c, [9.48, 1.62, s * 1.31], 0.015, 4);
        m.rod("rail", d, [9.5, 1.97, s * 1.31], 0.015, 4);
      });
      // the flag holder's bar between the beam and the face
      block(m, "flag", 9.56, 9.6, 1.2, 1.44, s * 1.0 - 0.03, s * 1.0 + 0.03);
    });
  m.scope("sockets", () => {
    const a = at(0.42, 2.34, 0), b = at(0.26, 2.36, 0), r = ngon(8, 0.05, 0, 0.26, 2.36);
    block(m, p.fitting, a[0] - 0.04, a[0] + 0.09, 2.29, 2.4, 0.375, 0.465);
    boss(m, p.fitting, "x", r, b[0] - 0.03, b[0] + 0.1);
    boss(m, "rubber", "x", ngon(8, 0.034, 0, 0.26, 2.36), b[0] + 0.09, b[0] + 0.106);
  });
  m.scope("cable socket", () => {
    // on the reader's right only
    const z = -1.36, x = 9.63;
    m.prism("socket", ngon(8, 0.05, 0, x, z), 1.4, 1.63);
    m.cap("socket", ngon(8, 0.05, 0, x, z), 1.4, false);
    m.rod("rubber", [x, 1.41, z], [x, 1.2, z], 0.025, 6);
    block(m, "socket", 9.44, 9.6, 1.5, 1.54, z - 0.02, z + 0.02);
  });
}

/** The dark recess under the face's foot. */
function recess(m: MeshBuilder): void {
  const row = ROWS[0]!, t: Vec3[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < row.length; i++) { const a = row[i]!, b = row[i + 1]!; t.push([PANEL_X - 0.02, FOOT, 0], [HALF - a[0], FOOT, s * a[2]], [HALF - b[0], FOOT, s * b[2]]); }
  }
  m.facets("recess", t, [0, -1, 0]);
  const q: Vec3[] = [[PANEL_X, 0.8, -W], [PANEL_X, 0.8, W], [PANEL_X, FOOT, W], [PANEL_X, 0.8, -W], [PANEL_X, FOOT, W], [PANEL_X, FOOT, -W]];
  m.facets("recess", q, [1, 0, 0]);
}

/** A hose drooping through its points. */
function hose(m: MeshBuilder, r: number, pts: readonly Vec3[]): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, r, 4, i + 2 === pts.length);
}

/** The buffer beam: open and dark, with its housings, plates, treads, coupling and hoses. */
function beam(m: MeshBuilder): void {
  m.scope("beam", () => {
    block(m, "beam", PANEL_X - 0.05, 9.72, 0.8, 1.235, -0.66, 0.66);
    m.scope("hook plate", () => {
      block(m, "beamEdge", 9.71, 9.76, 0.83, 1.21, -0.26, 0.26);
      block(m, "recess", 9.75, 9.765, 0.93, 1.16, -0.14, 0.14);
      const bolts: Poly[] = [];
      for (const z of [-0.21, 0.21]) for (let i = 0; i < 4; i++) bolts.push(ngon(6, 0.02, 0, z, 0.88 + i * 0.093) as Pt[]);
      const t: Vec3[] = [];
      for (const q of bolts) for (let k = 1; k + 1 < q.length; k++) for (const v of [q[0]!, q[k]!, q[k + 1]!]) t.push([9.768, v[1], v[0]]);
      m.facets("steel", t, [1, 0, 0]);
    });
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left buffer" : "right buffer", () => {
      const X = (z: number): number => s * z;
      m.scope("housing", () => {
        block(m, "beam", PANEL_X + 0.03, 9.44, 0.8, 1.17, ...side(s, 0.64, 1.43));
        block(m, "beamEdge", 9.43, 9.94, 0.77, 1.2, ...side(s, 0.65, 1.38));
        // the opening in its side
        const hole = ngon(8, 0.12, Math.PI / 8, 9.72, 0.96), t: Vec3[] = [];
        for (let k = 1; k + 1 < hole.length; k++) for (const v of [hole[0]!, hole[k]!, hole[k + 1]!]) t.push([v[0], v[1], X(1.384)]);
        m.facets("recess", t, [0, 0, s]);
      });
      m.scope("tread", () => {
        block(m, "tread", 9.36, 9.99, 1.235, 1.265, ...side(s, 0.7, 1.43));
        for (const x of [9.45, 9.85]) block(m, "beam", x, x + 0.05, 1.19, 1.24, ...side(s, 0.75, 1.38));
      });
      m.scope("stem", () => { const q = ngon(10, 0.15, 0, X(1.02), 1.0); m.sweep("beam", "x", q, 9.93, q, 10.13, false); });
      m.scope("plate", () => {
        // broad, its inner corners cut away
        const q: Ring = [[0.75, 0.77], [1.43, 0.77], [1.455, 0.8], [1.455, 1.2], [1.43, 1.235], [0.75, 1.235], [0.61, 1.07], [0.61, 0.93]].map((v): [number, number] => [X(v[0]!), v[1]!]);
        const ring: Ring = s > 0 ? q : q.map((_, i): [number, number] => q[q.length - 1 - i]!);
        m.sweep("bufferHead", "x", ring, 10.12, ring, HALF - 0.004);
        // the worn middle
        boss(m, "bufferWorn", "x", ngon(8, 0.13, 0, X(1.0), 1.0), HALF - 0.01, HALF);
      });
      m.scope("step", () => {
        block(m, "beam", 9.55, 9.62, 0.4, 0.79, ...side(s, 1.12, 1.34));
        block(m, "beam", 9.8, 9.86, 0.4, 0.79, ...side(s, 1.12, 1.34));
        block(m, "tread", 9.52, 9.9, 0.385, 0.42, ...side(s, 1.06, 1.38));
      });
      m.scope("hoses", () => {
        for (const v of [[0.4, "cockRed"], [0.54, "cockBlue"]] as ReadonlyArray<readonly [number, string]>) {
          const z = X(v[0]);
          block(m, v[1], 9.72, 9.8, 0.83, 0.9, z - 0.03, z + 0.03);
          hose(m, 0.026, [[9.77, 0.84, z], [9.88, 0.56, X(v[0] + 0.01)], [9.76, 0.36, X(v[0] + 0.1)], [9.64, 0.42, X(v[0] + 0.16)]]);
        }
        hose(m, 0.024, [[9.72, 0.8, X(0.8)], [9.8, 0.52, X(0.84)], [9.78, 0.38, X(0.96)], [9.72, 0.42, X(1.12)]]);
      });
    });
  m.scope("coupling", () => {
    block(m, "hook", 9.74, 9.98, 1.0, 1.1, -0.045, 0.045);
    m.rod("hook", [9.95, 1.05, 0], [10.01, 1.17, 0], 0.035, 6);
    for (const z of [-0.08, 0.08]) m.rod("hook", [9.9, 1.05, z], [9.92, 0.68, z], 0.022, 5);
    m.rod("hook", [9.92, 0.68, -0.13], [9.92, 0.68, 0.13], 0.03, 6);
    m.rod("hook", [9.92, 0.68, 0], [9.92, 0.42, 0], 0.04, 6);
    m.rod("hook", [9.92, 0.42, -0.09], [9.92, 0.42, 0.09], 0.026, 6);
  });
}

/** The rounded apron under the beam and the cab's lower panels behind it. */
function apron(m: MeshBuilder): void {
  const plan = (f: number): Ring => {
    const h: Pt[] = [[8.88, 1.43 * f], [9.12, 1.38 * f], [9.36, 1.18 * f], [9.52, 0.8 * f], [9.6, 0.35 * f]];
    return [...h.map((p): [number, number] => [p[0], p[1]]), ...h.map((_, i): [number, number] => { const p = h[h.length - 1 - i]!; return [p[0], -p[1]]; })];
  };
  const shrink = (q: Ring, d: number): Ring => q.map((p): [number, number] => [p[0] < 8.9 ? p[0] : p[0] - d, p[1]]);
  m.scope("plough", () => {
    const a = shrink(plan(0.9), 0.1), b = plan(1), c = plan(1);
    m.loft("plough", a, 0.17, b, 0.42, false);
    m.loft("plough", b, 0.42, c, 0.81);
    m.cap("plough", a, 0.17, false);
  });
  m.scope("cab skirt", () => {
    const q: Ring = [[-1.2, 0.27], [1.2, 0.27], [1.44, 0.57], [1.44, 1.0], [-1.44, 1.0], [-1.44, 0.57]];
    m.sweep("skirt", "x", q, 7.4, q, 8.89);
    // the panels' joint
    for (const s of [-1, 1]) m.facets("seam", [[8.2, 0.575, s * 1.443], [8.215, 0.575, s * 1.443], [8.215, 0.8, s * 1.443], [8.2, 0.575, s * 1.443], [8.215, 0.8, s * 1.443], [8.2, 0.8, s * 1.443]], [0, 0, s]);
  });
}

/** One cab end, the +x one. */
export function es252End(m: MeshBuilder, p: EndPaint): void {
  const faces = skin(p), roof = dome(p);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "left half" : "right half", () => {
      m.scope("skin", () => put(m, faces, s));
      m.scope("dome", () => put(m, roof, s));
      faceDetail(m, faces, s, p);
    });
  m.scope("fittings", () => fittings(m, p));
  m.scope("recess", () => recess(m));
  beam(m);
  apron(m);
}
