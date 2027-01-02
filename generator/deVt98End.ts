// The Uerdingen railbus VT 98's two ends (deVt98.ts): the face as a painted surface (seriesCab.ts) and all
// that stands on it. Measured head-on on the Koeln Stadtwald photograph (414 px/m at the face on a 4.3x crop,
// 423 px/m at the buffer heads, which stand 1.75 m apart and 1.05 m up), its details on 798 752-2, the
// Waldbahn Almetal and the Heidelberg photographs (assets/db-vt98/SOURCES.md).
//
// Heights over the rail; d behind the tip (the wall's plane at its middle); lat to the viewer's right.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { inRoundRect } from "./cabNose.ts";
import type { SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";

/** What one livery's photographed unit carries: 798 752-2 (dbRed) and the Heidelberg car (orientRed). */
export interface Vt98Unit {
  /** White rims round the buffer heads. */
  whiteRims: boolean;
  /** The waist strip as built, three bright ribs; else the flat grey band of 798 752-2. */
  ribbed: boolean;
  /** Mirrors on arms at the corner windows. */
  mirrors: boolean;
  /** Small tail lamps of their own over the headlamps; else the red inserts in the headlamps' upper half. */
  tailLamps: boolean;
}

/** The face meets the body 0.55 m behind its tip, just ahead of the door; the dome's crown there. */
export const JOIN = 0.55;
export const DOME = 3.2;
/** The body's half width, upright from the foot to the gutter. */
export const HALF = 1.46;
export const FOOT = 0.58;
/** The paint edges: the black solebar band, the waist strip; the windows; the gutter standing out over them. */
export const BLACK_TOP = 0.77;
export const STRIP: Pt = [1.8, 1.91];
export const WIN: Pt = [1.95, 2.72];
export const GUTTER: Pt = [2.752, 2.8];
/** How far the gutter stands out over the windows, all round the car. */
export const EAVE = 0.045;
/** From the tip to the buffer heads, which stand 1.05 m up. */
export const REACH = 0.65;
const BUFFER: Pt = [0.875, 1.05];
/** The plan's corner radius at the windows, and the face's bow. */
const CORNER = 0.42, BOW = 0.05;

// ---------------------------------------------------------------------------
// the skin

const PROFILE: Pt[] = [[FOOT, 0], [GUTTER[1], 0], [2.88, 0.014], [2.965, 0.052], [3.045, 0.12], [3.115, 0.22], [3.165, 0.35], [DOME, JOIN]];
const ROWS = [...new Set([...PROFILE.map((p) => p[0]), BLACK_TOP, WIN[0] - 0.02, WIN[0] + 0.07, WIN[1] - 0.07, WIN[1] + 0.02])].sort((a, b) => a - b);

/** The way along the wall from the middle, round the corner and back along the side: what a wrapped pane is measured in. */
function wayRound(q: NoseQuery): number {
  const a = HALF - CORNER, l = Math.abs(q.lat);
  if (q.side) return a + (CORNER * Math.PI) / 2 + q.d - (CORNER + BOW);
  return l <= a ? l : a + CORNER * Math.asin(Math.min(1, (l - a) / CORNER));
}
/** The corner window: from 1.09 m off the middle round to just ahead of the door. */
const WRAP: Pt = [1.09, 1.735];
const cornerPane = (sign: number, name: string, mat: string, grow: number, r: number): NoseLayer => ({
  mat, name, where: { y: [WIN[0] - 0.021, WIN[1] + 0.021] },
  inside: (q) => q.lat * sign > 0 && inRoundRect(wayRound(q), q.y, (WRAP[0] + WRAP[1]) / 2, (WIN[0] + WIN[1]) / 2, (WRAP[1] - WRAP[0]) / 2 + grow, (WIN[1] - WIN[0]) / 2 + grow, r),
});
const disc = (r: number, n: number, x = 0, y = 0): Pt[] => Array.from({ length: n }, (_, k): Pt => [x + r * Math.cos((2 * Math.PI * k) / n), y + r * Math.sin((2 * Math.PI * k) / n)]);
const BIG: readonly Pt[] = [[-0.98, -0.05], [0.05, 0.98]];

/** The face of one unit, its fittings drawn on both ends. */
export function vt98Face(u: Vt98Unit): SeriesCabFace {
  return {
    dJoin: JOIN, dSide: CORNER, roofFrom: GUTTER[1], first: 2.1, bulge: BOW, tolerance: 0.02, cols: [5, 4, 1, 1],
    profile: PROFILE, rows: ROWS,
    // the dome's corners round off wider than the wall's
    corner: [[FOOT, CORNER], [GUTTER[1], CORNER], [3.0, 0.5], [3.13, 0.55], [DOME, 0.5]],
    masks: BIG.map((p) => ({ lat: [p[0] - 0.03, p[1] + 0.03] as const, y: [WIN[0] - 0.02, WIN[1] + 0.02] as const, r: 0.1, mat: "rubber" })),
    panes: BIG.map((p) => ({ lat: p, y: [WIN[0] + 0.01, WIN[1] - 0.01] as const, r: 0.075 })),
    layers: [1, -1].flatMap((s, i) => [cornerPane(s, `surround ${3 + i}`, "rubber", 0.02, 0.09), cornerPane(s, `pane ${3 + i}`, "cabGlass", -0.01, 0.065)]),
    // the strip is a moulding of its own: no band under it, but on the distant model
    lodBands: [[0, BLACK_TOP, "black"], [BLACK_TOP, STRIP[0], "red"], [STRIP[0], STRIP[1], "strip"], [STRIP[1], GUTTER[1], "red"], [GUTTER[1], 9, "roofR"]],
    lodGlass: { hw: 1.4, y: WIN },
    lod: { profile: [[FOOT, 0], [GUTTER[1], 0], [3.02, 0.13], [3.28, 1.1]], corner: [[FOOT, CORNER], [3.28, 0.5]], rows: [FOOT, GUTTER[1], 3.02, 3.28], bulge: BOW },
    fittings: (m, n) => endFittings(m, n, u),
  };
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const k = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / k, a[1] / k, a[2] / k]; };

// ---------------------------------------------------------------------------
// mouldings that run round the car

/** A place on a level line round the car and the outward direction there. */
export interface Node { x: number; z: number; nx: number; nz: number }
/** One facet of a moulding's section, upward: from [y, out] to [y, out]. */
export interface Facet { from: Pt; to: Pt; mat: string }

/** A moulding's facets along a level line; neighbours share their nodes, so no gap opens between them. */
export function moulding(m: MeshBuilder, line: readonly Node[], section: readonly Facet[], caps = false): void {
  const at = (q: Node, p: Pt): Vec3 => [q.x + q.nx * p[1], p[0], q.z + q.nz * p[1]];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!;
    for (const f of section) {
      const up = f.to[0] - f.from[0], out = f.to[1] - f.from[1];
      const p = at(a, f.from), q = at(b, f.from), r = at(b, f.to), t = at(a, f.to);
      m.facets(f.mat, [p, q, r, p, r, t], [(a.nx + b.nx) * 0.5 * up, -out, (a.nz + b.nz) * 0.5 * up]);
    }
  }
  if (!caps) return;
  for (const k of [0, line.length - 1]) {
    const q = line[k]!, o = line[k === 0 ? 1 : k - 1]!, pts: Vec3[] = [], foot = at(q, section[0]!.from);
    for (const f of section) pts.push(foot, at(q, f.from), at(q, f.to));
    m.facets(section[0]!.mat, pts.filter((_, i) => i > 2), [q.x - o.x, 0, q.z - o.z]);
  }
}
/** A hose through the points as one skin, its sections square to it; `ref` lies across the plane it hangs in. */
function hoseThrough(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, ref: Vec3, k = 5): void {
  const rings = pts.map((p, i): Vec3[] => {
    const t = unit(sub(pts[Math.min(i + 1, pts.length - 1)]!, pts[Math.max(i - 1, 0)]!)), a = unit(cross(t, ref)), b = cross(t, a);
    return Array.from({ length: k }, (_, j): Vec3 => { const q = (2 * Math.PI * j) / k, c = r * Math.cos(q), d = r * Math.sin(q); return [p[0] + a[0] * c + b[0] * d, p[1] + a[1] * c + b[1] * d, p[2] + a[2] * c + b[2] * d]; });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < k; j++) {
    const a = rings[i]![j]!, b = rings[i]![(j + 1) % k]!, c = rings[i + 1]![(j + 1) % k]!, d = rings[i + 1]![j]!;
    const o = pts[i]!, q = pts[i + 1]!;
    m.facets(mat, [a, b, c, a, c, d], [a[0] + b[0] + c[0] + d[0] - 2 * (o[0] + q[0]), a[1] + b[1] + c[1] + d[1] - 2 * (o[1] + q[1]), a[2] + b[2] + c[2] + d[2] - 2 * (o[2] + q[2])]);
  }
  for (const i of [0, rings.length - 1]) {
    const ring = rings[i]!, out = sub(pts[i]!, pts[i === 0 ? 1 : i - 1]!), t: Vec3[] = [];
    for (let j = 1; j + 1 < k; j++) t.push(ring[0]!, ring[j]!, ring[j + 1]!);
    m.facets(mat, t, out);
  }
}
const chain = (pts: readonly Pt[], mats: readonly string[]): Facet[] => mats.map((mat, i) => ({ from: pts[i]!, to: pts[i + 1]!, mat }));
/** The gutter: a rim standing out over the windows with its own dark underside. */
export const gutterSection = (): Facet[] => chain([[GUTTER[0], -0.01], [GUTTER[0] + 0.004, EAVE - 0.004], [GUTTER[0] + 0.012, EAVE], [GUTTER[1] - 0.012, EAVE], [GUTTER[1] + 0.006, -0.01]], ["eaveUnder", "gutter", "gutter", "gutter"]);
/** The waist strip: three ribs, or one flat band. */
export function stripSection(ribbed: boolean): Facet[] {
  const a = STRIP[0], b = STRIP[1];
  if (!ribbed) return chain([[a, -0.01], [a, 0.012], [b, 0.012], [b, -0.01]], ["strip", "strip", "strip"]);
  return chain(
    [[a, -0.01], [a, 0.022], [a + 0.026, 0.022], [a + 0.03, 0.01], [a + 0.038, 0.01], [a + 0.042, 0.022], [b - 0.042, 0.022], [b - 0.038, 0.01], [b - 0.03, 0.01], [b - 0.026, 0.022], [b, 0.022], [b, -0.01]],
    ["strip", "strip", "strip", "stripGroove", "strip", "strip", "strip", "stripGroove", "strip", "strip", "strip"],
  );
}
/** The level line round one end at height y, from side to side between two distances along `u` (cabNose.ts). */
function roundEnd(n: CabNose, y: number, us: readonly number[]): Node[] {
  return us.map((u) => {
    const p = n.at(u, y).p, v = n.normal(u, y), k = Math.hypot(v[0], v[2]) || 1;
    // square to the side where the body takes over
    return Math.abs(u) >= 3 ? { x: p[0], z: p[2], nx: 0, nz: Math.sign(p[2]) } : { x: p[0], z: p[2], nx: v[0] / k, nz: v[2] / k };
  });
}
const ROUND = [-4, -2, -1.75, -1.5, -1.25, -1, -0.5, 0, 0.5, 1, 1.25, 1.5, 1.75, 2, 4];

// ---------------------------------------------------------------------------
// what stands on the face

function endFittings(m: MeshBuilder, n: CabNose, u: Vt98Unit): void {
  const e = n.s.e, tip = n.s.xTip;
  /** A place d ahead of the tip's plane (negative behind it), lat to the viewer's right. */
  const P = (out: number, lat: number, y: number): Vec3 => [e * (tip + out), y, -e * lat];
  /** A solid along the car between two distances ahead of the tip, its sections about (lat, y). */
  const along = (mat: string, lat: number, y: number, a: readonly Pt[], o0: number, b: readonly Pt[], o1: number, caps = true): void => {
    const ring = (q: readonly Pt[]): Ring => q.map((p): [number, number] => [-e * (lat + p[0]), y + p[1]]);
    m.sweep(mat, "x", ring(a), e * (tip + o0), ring(b), e * (tip + o1), caps);
  };
  const box = (mat: string, l0: number, l1: number, y0: number, y1: number, o0: number, o1: number): void =>
    along(mat, 0, 0, [[l0, y0], [l1, y0], [l1, y1], [l0, y1]], o0, [[l0, y0], [l1, y0], [l1, y1], [l0, y1]], o1);
  const across: Vec3 = [0, 0, 1], ahead: Vec3 = [1, 0, 0];
  const wall = (lat: number): number => -BOW * Math.min(1, Math.abs(lat) / (HALF - CORNER)) ** 2;

  m.scope("gutter", () => moulding(m, roundEnd(n, 2.77, ROUND), gutterSection()));
  m.scope("waist strip", () => moulding(m, roundEnd(n, 1.85, ROUND), stripSection(u.ribbed), true));
  // the fine rail over the steps' lamp irons, from beside the buffers round to the door
  m.scope("corner rail", () => {
    for (const s of [1, -1]) moulding(m, roundEnd(n, 0.985, [1.15, 1.4, 1.7, 2, 4].map((v) => v * s)), chain([[0.978, -0.01], [0.978, 0.012], [0.994, 0.012], [0.994, -0.01]], ["red", "red", "red"]), true);
  });

  m.scope("headlamps", () => {
    for (const s of [1, -1]) lamp(m, along, P, s * 0.885, 1.51, wall(0.885) + 0.055, 0.07, !u.tailLamps);
  });
  if (u.tailLamps) m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      along("red", s * 1.0, 1.715, disc(0.045, 8), wall(1) - 0.02, disc(0.04, 8), wall(1) + 0.035);
      along("lampRed", s * 1.0, 1.715, disc(0.03, 8), wall(1) + 0.03, disc(0.028, 8), wall(1) + 0.042);
    }
  });
  // the third headlamp: a drum standing out of the dome, its ring over the gutter
  m.scope("roof lamp", () => {
    along("roofR", 0, 2.965, disc(0.152, 14), -0.34, disc(0.136, 14), 0.0);
    lamp(m, along, P, 0, 2.965, 0.035, 0.06, false);
  });

  // the horn's round grille, its slots pressed in the red
  m.scope("horn grille", () => {
    along("redDeep", -0.16, 1.36, disc(0.088, 12), -0.02, disc(0.084, 12), 0.012);
    for (const k of [-2, -1, 0, 1, 2]) { const w = Math.sqrt(0.072 ** 2 - (0.026 * k) ** 2); box("slot", -0.16 - w, -0.16 + w, 1.36 + 0.026 * k - 0.007, 1.36 + 0.026 * k + 0.007, 0.005, 0.016); }
  });
  m.scope("bracket", () => box("red", -0.04, 0.04, 1.685, 1.715, -0.01, 0.03));
  if (!u.ribbed) m.scope("sockets", () => {
    // 798 752-2's socket box and its two plugs right of the grille
    box("chrome", 0.075, 0.145, 1.3, 1.44, -0.01, 0.035);
    along("slot", 0.25, 1.36, disc(0.03, 8), -0.01, disc(0.026, 8), 0.02);
    along("white", 0.25, 1.27, disc(0.024, 8), -0.01, disc(0.022, 8), 0.02);
  });

  m.scope("buffers", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right buffer" : "left buffer", () => {
      const l = s * BUFFER[0], y = BUFFER[1], w = wall(l);
      // the mounting plate reaches further out than in
      box("bufferBlack", Math.min(l - s * 0.14, l + s * 0.19), Math.max(l - s * 0.14, l + s * 0.19), y - 0.155, y + 0.155, w - 0.02, w + 0.035);
      along("bufferBlack", l, y, disc(0.14, 12), w + 0.03, disc(0.132, 12), 0.42);
      along("plunger", l, y, disc(0.108, 12), 0.41, disc(0.108, 12), REACH - 0.06, false);
      // the head: a disc 0.47 m wide cut off level 0.185 m over and under its middle
      const head = (k: number, h: number): Pt[] => {
        const a = Math.asin(h / k), out: Pt[] = [];
        for (const c of [0, Math.PI]) for (let i = 0; i <= 5; i++) { const t = c - a + (2 * a * i) / 5; out.push([k * Math.cos(t), k * Math.sin(t)]); }
        return out;
      };
      along(u.whiteRims ? "white" : "bufferBlack", l, y, head(0.215, 0.165), REACH - 0.062, head(0.235, 0.185), REACH - 0.008);
      along("bufferFace", l, y, head(0.203, 0.153), REACH - 0.012, head(0.195, 0.146), REACH);
    });
  });

  m.scope("coupling", () => {
    box("bufferBlack", -0.12, 0.12, 0.88, 1.18, -0.02, 0.03);
    for (const s of [1, -1]) box("bufferBlack", s > 0 ? 0.07 : -0.1, s > 0 ? 0.1 : -0.07, 0.88, 1.16, 0.02, 0.17);
    // the draw hook, its point turned up, and the screw coupling hanging from it
    const hook: Pt[] = [[0.02, 0.97], [0.26, 0.96], [0.35, 1.0], [0.38, 1.09], [0.335, 1.13], [0.3, 1.07], [0.02, 1.08]];
    for (const tri of [[0, 1, 5, 6], [1, 2, 3, 5], [3, 4, 5]]) m.slab("bufferBlack", tri.map((i) => P(hook[i]![0], 0.035, hook[i]![1])), sub(P(0, -0.035, 0), P(0, 0.035, 0)));
    for (const s of [1, -1]) m.rod("coupler", P(0.285, s * 0.05, 1.1), P(0.15, s * 0.075, 0.82), 0.014, 5);
    m.rod("coupler", P(0.15, -0.1, 0.82), P(0.15, 0.1, 0.82), 0.022, 6);
    m.rod("coupler", P(0.15, 0, 0.82), P(0.13, 0, 0.6), 0.019, 6);
    for (const s of [1, -1]) m.rod("coupler", P(0.13, s * 0.06, 0.6), P(0.1, s * 0.05, 0.46), 0.013, 5);
    m.rod("coupler", P(0.13, -0.08, 0.6), P(0.13, 0.08, 0.6), 0.02, 6);
  });

  // two brake hoses on each side of the hook, from their cocks down and back in under the beam
  m.scope("hoses", () => {
    for (const s of [1, -1]) for (const k of [0, 1]) {
      const l = s * (0.47 + 0.16 * k), h = 0.03 * k;
      box("bufferBlack", l - 0.035, l + 0.035, 0.86, 0.94, wall(l) - 0.02, 0.09);
      m.rod(k === 0 ? "cockRed" : "cockYellow", P(0.05, l, 0.93), P(0.075, l + 0.01, 1.045), 0.011, 4);
      hoseThrough(m, "hose", [P(0.07, l, 0.89), P(0.15, l, 0.82), P(0.19, l, 0.7), P(0.195, l, 0.57), P(0.16, l, 0.45 - h), P(0.07, l, 0.37 - h), P(0.03, l, 0.355 - h)], 0.025, across);
      m.rod("coupler", P(0.05, l, 0.361 - h), P(-0.02, l, 0.335 - h), 0.033, 5);
    }
  });
  // the control cable on the viewer's left: its red socket, the loop under the buffer and the blind socket
  m.scope("control cable", () => {
    const l = -1.19, w = -0.1;
    box("redDeep", l - 0.07, l + 0.07, 1.36, 1.44, w - 0.06, 0.035);
    box("redDeep", l - 0.095, l + 0.095, 1.385, 1.41, w - 0.02, 0.055);
    along("redDeep", l, 1.33, disc(0.045, 8), w - 0.03, disc(0.04, 8), 0.03);
    m.rod("redDeep", P(-0.02, l, 1.37), P(0.0, l + 0.005, 1.22), 0.036, 6);
    hoseThrough(m, "cable", [P(0.0, l + 0.005, 1.24), P(0.03, l, 0.95), P(0.05, l - 0.015, 0.62), P(0.06, l + 0.01, 0.46), P(0.07, l + 0.08, 0.36), P(0.07, l + 0.175, 0.335), P(0.07, l + 0.265, 0.39), P(0.06, l + 0.31, 0.52), P(0.03, l + 0.32, 0.66), P(-0.03, l + 0.32, 0.76)], 0.019, ahead);
  });
  // the spare socket at the other end of the beam, and the white lines of lettering
  m.scope("beam socket", () => { box("bufferBlack", 1.0, 1.16, 0.63, 0.755, wall(1) - 0.05, 0.0); box(u.ribbed ? "bufferBlack" : "cockRed", 1.03, 1.13, 0.65, 0.73, -0.02, 0.03); });
  m.scope("beam lettering", () => {
    const line = (l0: number, y: number, ws: readonly number[]): void => {
      const tris: Pt[] = [];
      let a = l0;
      for (const w of ws) { const b = a + w; tris.push([a, y], [b, y], [b, y + 0.02], [a, y], [b, y + 0.02], [a, y + 0.02]); a = b + 0.018; }
      n.decal("white", tris, 0.004);
    };
    line(-0.41, 0.7, [0.1, 0.05, 0.08]);
    line(-0.39, 0.665, [0.07, 0.12]);
    line(0.17, 0.7, [0.05, 0.14]);
    line(0.19, 0.665, [0.1, 0.06]);
  });
  // the lower beam set back under the face, black
  m.scope("lower beam", () => {
    box("under", -1.0, 1.0, 0.41, 0.595, -0.34, -0.2);
  });

  m.scope("wipers", () => {
    // parked low over the lower edge: on both big windows, or on the driver's only
    for (const a of u.ribbed ? [-0.5] : [0.5, -0.52]) {
      const b = a + 0.4, o = 0.02;
      m.rod("wiper", P(wall(a) + o, a, 2.05), P(wall(b) + o, b, 1.975), 0.01, 4);
      m.rod("wiper", P(wall(a + 0.16) + o + 0.01, a + 0.16, 2.035), P(wall(b) + o + 0.01, b + 0.07, 1.975), 0.006, 4);
      along("wiper", a, 2.05, disc(0.022, 6), wall(a) - 0.01, disc(0.02, 6), wall(a) + 0.03);
    }
  });
  if (u.mirrors) m.scope("mirrors", () => {
    for (const s of [1, -1]) {
      // on an arm off the corner window's rear pillar, standing outside the corner
      const q = (k: number): Pt[] => [[-0.075 * k, -0.15], [0.075 * k, -0.15], [0.08 * k, -0.11], [0.08 * k, 0.12], [0.06 * k, 0.15], [-0.06 * k, 0.15], [-0.08 * k, 0.12], [-0.08 * k, -0.11]];
      along("mirror", s * 1.455, 2.36, q(0.8), -0.14, q(1), -0.09);
      along("mirrorFace", s * 1.455, 2.36, q(0.85), -0.143, q(0.85), -0.13);
      for (const y of [2.47, 2.6]) m.rod("mirror", P(-0.5, s * (HALF - 0.005), y), P(-0.13, s * 1.5, y - (y > 2.5 ? 0.06 : 0)), 0.01, 4);
      m.rod("mirror", P(-0.115, s * 1.5, 2.56), P(-0.115, s * 1.5, 2.46), 0.01, 4);
    }
  });
}

type Along = (mat: string, lat: number, y: number, a: readonly Pt[], o0: number, b: readonly Pt[], o1: number, caps?: boolean) => void;
/** A headlamp: its bright ring standing to `out` ahead of the tip's plane, the lens set back in it, with the red insert over the bulb. */
function lamp(m: MeshBuilder, along: Along, P: (out: number, lat: number, y: number) => Vec3, lat: number, y: number, out: number, depth: number, insert: boolean): void {
  const k = 14, r0 = 0.118, r1 = 0.094, r2 = 0.072;
  m.scope("ring", () => {
    along("chrome", lat, y, disc(0.13, k), out - depth, disc(0.13, k), out - 0.02, false);
    along("chrome", lat, y, disc(0.13, k), out - 0.02, disc(r0, k), out, false);
    // from the ring's front back in to the lens
    const at = (r: number, j: number, o: number): Vec3 => P(o, lat + r * Math.cos((2 * Math.PI * j) / k), y + r * Math.sin((2 * Math.PI * j) / k));
    const cone = (mat: string, a: number, oa: number, b: number, ob: number): void => {
      const pts: Vec3[] = [];
      for (let j = 0; j < k; j++) pts.push(at(a, j, oa), at(a, j + 1, oa), at(b, j + 1, ob), at(a, j, oa), at(b, j + 1, ob), at(b, j, ob));
      m.facets(mat, pts, sub(P(1, 0, 0), P(0, 0, 0)));
    };
    cone("chrome", r0, out, r1, out - 0.012);
    cone("reflector", r1, out - 0.012, r2, out - 0.022);
  });
  m.scope("lens", () => along("lampHead", lat, y, disc(0.076, k), out - 0.04, disc(0.076, k), out - 0.02));
  if (insert) m.scope("red insert", () => along("lampRed", lat, y + 0.036, disc(0.028, 7), out - 0.03, disc(0.026, 7), out - 0.014));
}
