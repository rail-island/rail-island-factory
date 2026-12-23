// The two kinds of end of the 81-71 metro cars (metro8171Car.ts), measured on the photographs in
// assets/metro-81-71/SOURCES.md with cameras solved on the published 19.21 x 2.70 x 3.65 m.
//
// The cab (81-717): an upright front 40 mm bowed, corners 0.35 m across, a dome from 3.2 m; the black
// mask reaches from 1.38 m to an arched head at 3.30 m, 1.18 m either side, and holds nine inset
// fields: a main pane between two narrower ones, three fields over them (a red lamp in each outer one)
// and the emblem's panel between the two lamp panels. Prague's 81-717.1 has paired round lamps in a
// recess, the white M emblem, mirrors and a red number on the skirt; Budapest's 81-717.2 one large
// round lamp a side in a brown mask, the cast winged M, grab wires on the pillars and a flat mirror on a
// wire before each outer pane.
//
// The inner end (behind the 81-717, both ends of the 81-714): two rounded windows and the door between
// them all under the gutter at 3.05 m, the side's moulding and ribs running round the end.
//
// Heights are metres over the rail, `lat` metres from the centre line, the viewer's right positive.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { CabNose, inRoundRect, NOSE_HOLE, type NoseLayer, type NoseSpec, type Pt } from "./cabNose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

export type MetroPaintJob = "prague" | "budapest";

/** The body's half section [y, half width]: upright to the gutter, a low round roof. */
export const HALF_8171: Pt[] = [[0.9865, 1.35], [3.15, 1.35], [3.25, 1.315], [3.34, 1.235], [3.42, 1.11], [3.5, 0.92], [3.57, 0.66], [3.62, 0.38], [3.65, 0.15]];
/** How far behind its tip an end meets the straight body. */
export const JOIN_8171 = 1.0;
/** The moulding under the windows, the ribs on the lower side and in the piers, the gutter over the doors and round the ends. */
export const MOULDING_8171: readonly [number, number] = [1.99, 2.11];
export const LOWER_RIBS_8171: number[] = [1.2, 1.41, 1.62, 1.835];
export const PIER_RIBS_8171: number[] = [2.33, 2.58, 2.84];
export const GUTTER_8171 = 3.15;
const LOW_GUTTER = 3.06, CAB_GUTTER = 3.08;

const CORNER: Pt[] = [[0.9865, 0.35], [3.25, 0.35], [3.42, 0.3], [3.57, 0.2], [3.65, 0.08]];
const ROWS = [0.9865, 3.06, 3.15, 3.25, 3.34, 3.42, 3.5, 3.57, 3.62, 3.65];
const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [-l, y]);

/** A rounded box's outline, counter-clockwise from the lower right; k steps a corner. */
function roundBox(l0: number, l1: number, y0: number, y1: number, r: number, k = 2): Pt[] {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: k + 1 }, (_, i): Pt => [x + r * Math.cos(a + (i / k) * (Math.PI / 2)), y + r * Math.sin(a + (i / k) * (Math.PI / 2))]));
}

const plus = (p: Vec3, v: Vec3, k: number): Vec3 => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];

/** A raised bead on the skin through points (u, y) of the surface, w tall across its run and `proud` high: its face and its two flanks. */
function bead(n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number, closed = false, flanks = true): void {
  const N = pts.length, m = n.m;
  const p = pts.map(([u, y]) => n.at(u, y).p), nn = pts.map(([u, y]) => n.normal(u, y));
  // across the run in the surface: the normal times the mean direction at each point
  const cross = p.map((_, i): Vec3 => {
    const a = p[closed ? (i + N - 1) % N : Math.max(0, i - 1)]!, b = p[closed ? (i + 1) % N : Math.min(N - 1, i + 1)]!, q = nn[i]!;
    const t: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const c: Vec3 = [q[1] * t[2] - q[2] * t[1], q[2] * t[0] - q[0] * t[2], q[0] * t[1] - q[1] * t[0]];
    const l = Math.max(1e-9, Math.hypot(c[0], c[1], c[2]));
    return [c[0] / l, c[1] / l, c[2] / l];
  });
  const edge = (i: number, s: number, h: number, k: number): Vec3 => plus(plus(p[i]!, cross[i]!, s * k), nn[i]!, h);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const j = (i + 1) % N;
    const top: Vec3[] = [edge(i, -1, proud, w * 0.36), edge(j, -1, proud, w * 0.36), edge(j, 1, proud, w * 0.36), edge(i, 1, proud, w * 0.36)];
    m.facets(mat, [top[0]!, top[1]!, top[2]!, top[0]!, top[2]!, top[3]!], nn[i]!);
    if (flanks) for (const s of [-1, 1]) {
      const [a, b, c, d] = [edge(i, s, -0.003, w * 0.5), edge(j, s, -0.003, w * 0.5), edge(j, s, proud, w * 0.36), edge(i, s, proud, w * 0.36)];
      const q = cross[i]!, r = nn[i]!;
      m.facets(mat, [a, b, c, a, c, d], [q[0] * s + r[0] * 0.3, q[1] * s + r[1] * 0.3, q[2] * s + r[2] * 0.3]);
    }
  }
}

/** A closed bead round an outline of (lat, y) points. */
const frameBead = (n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number, flanks = true): void => {
  // a side running over the middle bends there with the bowed face
  const out = pts.flatMap((p, i): Pt[] => { const q = pts[(i + 1) % pts.length]!; return p[0] * q[0] < 0 ? [p, [0, (p[1] + q[1]) / 2]] : [p]; });
  bead(n, mat, out.map(([l, y]): Pt => [n.uAt(l, y), y]), w, proud, true, flanks);
};
/** An upright or slanting bead between (lat, y) points. */
const lineBead = (n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number): void => bead(n, mat, pts.map(([l, y]): Pt => [n.uAt(l, y), y]), w, proud);

/** The points of an end's outline at height y between two u, dense round the corners. */
function around(y: number, u0: number, u1: number): Pt[] {
  const st = [-2, -1.66, -1.33, -1, 0, 1, 1.33, 1.66, 2];
  return [u0, ...st.filter((u) => u > u0 + 1e-6 && u < u1 - 1e-6), u1].map((u): Pt => [u, y]);
}

// ---------------------------------------------------------------------------
// the cab

const MASK = { hx: 1.18, y0: 1.38, y1: 3.3, r0: 0.2, r1: 0.2 };
const maskTop = (a: number): number => {
  const t = Math.max(0, a - (MASK.hx - MASK.r1));
  return MASK.y1 - 0.055 * Math.min(1, a / 0.95) ** 2 - MASK.r1 + Math.sqrt(Math.max(0, MASK.r1 * MASK.r1 - t * t));
};
const maskFoot = (a: number): number => {
  const t = Math.max(0, a - (MASK.hx - MASK.r0));
  return MASK.y0 + MASK.r0 - Math.sqrt(Math.max(0, MASK.r0 * MASK.r0 - t * t));
};

/** An inset field of the mask on the viewer's right (or across the middle): lat and y spans and corner radius. */
interface Field { l0: number; l1: number; y0: number; y1: number; r: number; mat: string }
const PANES: Field[] = [
  { l0: -0.55, l1: 0.55, y0: 1.88, y1: 2.97, r: 0.07, mat: "glass" },
  { l0: 0.68, l1: 1.13, y0: 1.88, y1: 2.95, r: 0.07, mat: "glass" },
];
const PANELS: Field[] = [
  { l0: -0.57, l1: 0.57, y0: 3.035, y1: 3.225, r: 0.075, mat: "maskField" },
  { l0: 0.66, l1: 1.12, y0: 3.03, y1: 3.19, r: 0.075, mat: "maskField" },
  { l0: -0.57, l1: 0.57, y0: 1.42, y1: 1.8, r: 0.07, mat: "maskPanel" },
  { l0: 0.66, l1: 1.13, y0: 1.43, y1: 1.8, r: 0.1, mat: "maskField" },
];
/** Prague's lamp recess and its two lamps; Budapest's one lamp. */
const POD = { lat: 0.925, y: 1.61, hx: 0.21, hy: 0.11, depth: 0.07 };
const PAIR = { lats: [0.815, 0.995], y: 1.605, r: 0.074 };
const SINGLE = { lat: 0.86, y: 1.61, r: 0.11 };

const bothSides = (f: Field): Field[] => (f.l0 < 0 ? [f] : [f, { ...f, l0: -f.l1, l1: -f.l0 }]);
const inField = (f: Field, lat: number, y: number): boolean => inRoundRect(lat, y, (f.l0 + f.l1) / 2, (f.y0 + f.y1) / 2, (f.l1 - f.l0) / 2, (f.y1 - f.y0) / 2, f.r);

function cabLayers(job: MetroPaintJob): NoseLayer[] {
  const out: NoseLayer[] = [
    { mat: "roof", name: "roof", where: { y: [LOW_GUTTER, 3.65] }, inside: (q) => q.y >= (Math.abs(q.u) >= 1.95 ? GUTTER_8171 : CAB_GUTTER) },
    { mat: "mask", name: "mask", where: { face: true, y: [MASK.y0 - 1e-6, MASK.y1 + 1e-6] }, inside: (q) => { const a = Math.abs(q.lat); return a <= MASK.hx && q.y >= maskFoot(a) && q.y <= maskTop(a); } },
  ];
  PANELS.concat(PANES).flatMap(bothSides).forEach((f, i) => out.push({ mat: f.mat, name: f.mat === "glass" ? `pane ${i + 1}` : `panel ${i + 1}`, where: { face: true, y: [f.y0 - 1e-6, f.y1 + 1e-6] }, inside: (q) => inField(f, q.lat, q.y) }));
  if (job === "prague")
    for (const s of [-1, 1]) out.push({ mat: NOSE_HOLE, name: "lamp recess", where: { face: true, y: [POD.y - POD.hy, POD.y + POD.hy] }, inside: (q) => inRoundRect(q.lat, q.y, s * POD.lat, POD.y, POD.hx, POD.hy, 0.1) });
  return out;
}

/** The cab's skin from the sole to the crown, on the +X end with its tip at `tip`. */
export function cabSpec(tip: number, job: MetroPaintJob): NoseSpec {
  return {
    e: 1, xTip: tip, dJoin: JOIN_8171, dSide: 0.45,
    profile: [[0.9865, 0], [3.06, 0], [3.15, 0.015], [3.25, 0.05], [3.34, 0.115], [3.42, 0.205], [3.5, 0.34], [3.57, 0.52], [3.62, 0.72], [3.65, 0.92]],
    half: HALF_8171, corner: CORNER, cornerDepth: [[0.9865, 0.36], [3.25, 0.36], [3.5, 0.3], [3.65, 0.05]], bulge: 0.045,
    rows: ROWS, base: "silver", layers: cabLayers(job), cols: [2, 3, 1, 1], tolerance: 0.012, capTop: "roof", capBottom: "underframe",
  };
}

/** The M of the Prague metro in its triangle, a unit half wide and 1 tall downward from its head: triangles of (u, v). */
function pragueEmblem(): Pt[] {
  const half: Pt[][] = [
    [[-1, 0], [-0.42, 0], [-0.42, 0.23], [-0.8, 0.23]],
    [[-0.73, 0.28], [-0.42, 0.28], [-0.42, 0.5], [-0.5, 0.5]],
    [[-0.36, 0], [-0.2, 0], [-0.2, 0.52], [-0.36, 0.52]],
    [[-0.2, 0], [-0.17, 0], [0, 0.25], [0, 0.4], [-0.2, 0.12]],
    [[-0.42, 0.58], [0, 0.58], [0, 1]],
  ];
  return half.flatMap((poly) => [poly, poly.map(([u, v]): Pt => [-u, v])]).flatMap((poly) => Array.from({ length: poly.length - 2 }, (_, i) => i).flatMap((i): Pt[] => [poly[0]!, poly[i + 1]!, poly[i + 2]!]));
}
/** Budapest's cast emblem, an M between two wings: half 1 wide, 1 tall downward from its peaks. */
function wingedEmblem(): Pt[] {
  const half: Pt[] = [[1, 0.46], [0.34, 0.46], [0.15, 1], [0.34, 0], [0, 0.46], [0.34, 0.46], [0, 0.46], [0, 0.7], [0.34, 0.46], [0, 0.7], [0.15, 1], [0.34, 0.46]];
  return [...half, ...mirror(half)];
}

/** A round lamp facing ahead on the X plane `back`: its case, rim and lens. */
function lamp(m: MeshBuilder, back: number, front: number, lat: number, y: number, r: number): void {
  const K = 12, ring = (rr: number) => ngon(K, rr, Math.PI / K, -lat, y);
  m.sweep("lampRim", "x", ring(r), back, ring(r), front, false);
  m.sweep("lampRim", "x", ring(r), front, ring(r * 0.8), front + 0.006, false);
  const [a, b] = [ring(r * 0.8), ring(r * 0.5)].map((q, i) => q.map(([z, yy]): Vec3 => [front + 0.006 + i * 0.007, yy, z])) as [Vec3[], Vec3[]];
  m.facets("lampHead", a.flatMap((p, i): Vec3[] => { const j = (i + 1) % K; return [p, a[j]!, b[j]!, p, b[j]!, b[i]!]; }), [1, 0, 0]);
  m.facets("lampHead", b.slice(1, -1).flatMap((p, i): Vec3[] => [b[0]!, p, b[i + 2]!]), [1, 0, 0]);
}

/** The skin of the cab front (its livery) or of an inner end on end e. */
export function endSkin(m: MeshBuilder, e: number, tip: number, cab: MetroPaintJob | null): void {
  new CabNose(m, cab ? cabSpec(tip, cab) : innerSpec(e, tip)).draw();
}

/** What the cab front on the +X end carries. */
export function cabFront(m: MeshBuilder, tip: number, job: MetroPaintJob, number: string): void {
  const prague = job === "prague";
  const n = new CabNose(m, cabSpec(tip, job));
  const X = (d: number): number => tip - d;
  m.scope("windscreens", () => { for (const f of PANES.flatMap(bothSides)) frameBead(n, "rubber", roundBox(f.l0, f.l1, f.y0, f.y1, f.r), 0.034, 0.016); });
  m.scope("mask frames", () => {
    for (const f of PANELS.flatMap(bothSides)) frameBead(n, "maskEdge", roundBox(f.l0, f.l1, f.y0, f.y1, f.r), 0.026, 0.008, false);
    // the hinged pillars between the panes
    for (const s of [-1, 1]) {
      lineBead(n, "mask", [[s * 0.617, 1.83], [s * 0.617, 3.01]], 0.05, 0.026);
      for (const y of [2.0, 2.42, 2.84]) lineBead(n, "maskEdge", [[s * 0.617, y - 0.05], [s * 0.617, y + 0.05]], 0.03, 0.038);
    }
    // the mask's own edge
    const a = [0, 0.5, 0.98, 1.06, 1.13, 1.17];
    const right = [...a.map((l): Pt => [l, maskFoot(l)]), [1.18, 1.62], [1.18, 3.0] as Pt, ...a.slice().reverse().map((l): Pt => [l, maskTop(l)])] as Pt[];
    lineBead(n, "maskEdge", right, 0.022, 0.012);
    lineBead(n, "maskEdge", mirror(right), 0.022, 0.012);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      if (prague) {
        const rim = roundBox(s * POD.lat - POD.hx, s * POD.lat + POD.hx, POD.y - POD.hy, POD.y + POD.hy, 0.1);
        const front = rim.map(([l, y]) => n.at(n.uAt(l, y), y).p), bx = Math.min(...front.map((p) => p[0])) - 0.03;
        rim.forEach(([l, y], i) => {
          const j = (i + 1) % rim.length, [a, b] = [front[i]!, front[j]!];
          m.facets("podBlack", [a, b, [bx, b[1], b[2]], a, [bx, b[1], b[2]], [bx, a[1], a[2]]], [0, POD.y - y, l - s * POD.lat]);
        });
        m.facets("podBlack", rim.slice(1, -1).flatMap(([l, y], i): Vec3[] => [[bx, rim[0]![1], -rim[0]![0]], [bx, y, -l], [bx, rim[i + 2]![1], -rim[i + 2]![0]]]), [1, 0, 0]);
        frameBead(n, "maskEdge", rim, 0.028, 0.018);
        for (const l of PAIR.lats) lamp(m, bx - 0.02, n.at(n.uAt(l, PAIR.y), PAIR.y).p[0] - 0.004, s * l, PAIR.y, PAIR.r);
      } else {
        const x = n.at(n.uAt(SINGLE.lat, SINGLE.y), SINGLE.y).p[0];
        lamp(m, x - 0.05, x + 0.055, s * SINGLE.lat, SINGLE.y, SINGLE.r);
      }
    }
  });
  // the red lamp in the outer field over the pane
  m.scope("tail lamps", () => { for (const s of [-1, 1]) n.lamp(s * 0.9, 3.11, 0.052, "lampRed", "maskEdge", 8, -0.018); });
  m.scope("emblem", () => {
    if (prague) n.decal("emblemWhite", pragueEmblem().map(([u, v]): Pt => [u * 0.18, 1.715 - v * 0.21]), 0.004);
    else n.decal("emblemCast", wingedEmblem().map(([u, v]): Pt => [u * 0.4, 1.745 - v * 0.215]), 0.006);
  });
  if (prague)
    m.scope("destination sign", () => {
      const quad = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y0], [l1, y1], [l0, y1]];
      n.decal("sign", quad(-0.46, 0.0, 1.965, 2.085), 0.004);
      n.decal("sign", quad(0.0, 0.43, 1.965, 2.085), 0.004);
      n.decal("sign", quad(0.23, 0.41, 2.15, 2.27), 0.004);
    });
  m.scope("wiper", () => {
    const at = (l: number, y: number, h: number): Vec3 => { const f = n.frameAt(l, y); return plus(f.p, f.n, h); };
    m.rod("rubber", at(0.02, 3.09, 0.0), at(0.02, 3.09, 0.05), 0.02, 6);
    m.rod("rubber", at(0.02, 3.09, 0.045), at(0.3, 2.62, 0.035), 0.008, 4);
    m.rod("rubber", at(0.17, 2.52, 0.024), at(0.42, 2.76, 0.024), 0.008, 4);
  });
  m.scope("anticlimber", () => {
    // five shallow boxes across the front, the outer two reaching over the corners
    for (const [l0, l1] of [[-1.21, -0.75], [-0.72, -0.26], [-0.23, 0.23], [0.26, 0.72], [0.75, 1.21]] as Pt[]) {
      const outer = Math.max(Math.abs(l0), Math.abs(l1)) > 1;
      block(m, "frontBox", X(outer ? 0.2 : 0.05), X(-0.055), 1.07, 1.28, -l1, -l0);
    }
  });
  m.scope("gutter", () => {
    for (const s of [-1, 1]) bead(n, "trim", ([[4, GUTTER_8171], [2.02, GUTTER_8171], [1.88, CAB_GUTTER], [1.7, CAB_GUTTER], [1.5, CAB_GUTTER]] as Pt[]).map(([u, y]): Pt => [s * u, y]), 0.03, 0.02);
  });
  m.scope("moulding", () => {
    for (const s of [-1, 1]) mouldingRun(n, around(0, 1.42, 2).map(([u]): number => u), s);
  });
  m.scope("skirt", () => skirt(m, tip, prague ? number : ""));
  if (!prague) m.scope("mirrors", () => {
    const at = (l: number, y: number, h: number): Vec3 => { const f = n.frameAt(l, y); return [f.p[0] + h, y, -l]; };
    for (const s of [-1, 1]) {
      // the wire from its bracket on the corner, under the pane and up to the plate
      const [c, d, e, f] = [at(s * 1.27, 2.55, 0.02), at(s * 1.27, 2.29, 0.04), at(s * 0.74, 2.29, 0.075), at(s * 0.74, 2.56, 0.075)];
      m.rod("maskEdge", c, d, 0.011, 4);
      m.rod("maskEdge", d, e, 0.011, 4);
      m.rod("maskEdge", e, f, 0.011, 4);
      block(m, "maskEdge", c[0] - 0.05, c[0] + 0.02, 2.46, 2.64, c[2] - 0.02, c[2] + 0.02);
      const z = -s * 0.85, x = e[0];
      m.slab("mirrorBlack", ([[-0.1, 2.39], [0.1, 2.39], [0.115, 2.7], [0.09, 2.74], [-0.09, 2.74], [-0.115, 2.7]] as Pt[]).map(([w, y]): Vec3 => [x + 0.015, y, z + w]), [-0.025, 0, 0]);
      // the grab wires on the pillar
      for (const [y0, y1] of [[1.85, 2.26], [2.55, 2.97]] as Pt[]) {
        const [p, q] = [at(s * 0.617, y0, 0.075), at(s * 0.617, y1, 0.075)];
        m.rod("maskEdge", p, q, 0.01, 4);
        for (const r of [p, q]) m.rod("maskEdge", [r[0] - 0.08, r[1], r[2]], r, 0.01, 4, false);
      }
    }
  });
  if (prague) m.scope("mirrors", () => {
    for (const s of [-1, 1]) {
      const z = (l: number): number => -s * l;
      const x = X(0.2);
      m.rod("rubber", [x, 1.98, z(1.41)], [x, 2.92, z(1.41)], 0.01, 5);
      for (const y of [2.03, 2.88]) m.rod("rubber", [x - 0.05, y, z(1.28)], [x, y, z(1.41)], 0.012, 5);
      for (const y of [2.2, 2.68]) {
        const shell = (k: number, dx: number): Vec3[] => roundBox(1.36 - 0.082 * k, 1.36 + 0.082 * k, y - 0.125 * k, y + 0.125 * k, 0.065 * k, 1).map(([l, yy]): Vec3 => [x + dx, yy, z(l) ]);
        const [back, rim, nose] = [shell(1, -0.015), shell(1, 0.03), shell(0.6, 0.062)];
        for (const [a, b] of [[back, rim], [rim, nose]] as Array<[Vec3[], Vec3[]]>)
          a.forEach((p, i) => { const j = (i + 1) % a.length; m.facets("mirrorBlack", [p, a[j]!, b[j]!, p, b[j]!, b[i]!], [a === rim ? 1 : 0, p[1] + a[j]![1] - 2 * y, p[2] + a[j]![2] - 2 * z(1.36)]); });
        m.facets("mirrorBlack", nose.slice(1, -1).flatMap((p, i): Vec3[] => [nose[0]!, p, nose[i + 2]!]), [1, 0, 0]);
        m.facets("steel", back.slice(1, -1).flatMap((p, i): Vec3[] => [back[0]!, p, back[i + 2]!]), [-1, 0, 0]);
      }
    }
  });
}

/** The moulding along u stations on side s of an end: a steel strip with two dark grooves. */
function mouldingRun(n: CabNose, us: readonly number[], s: number): void {
  const [y0, y1] = MOULDING_8171;
  const run = (y: number): Pt[] => us.map((u): Pt => [s * u, y]);
  bead(n, "trim", run((y0 + y1) / 2), y1 - y0, 0.014);
  for (const k of [0.33, 0.67]) bead(n, "groove", run(y0 + (y1 - y0) * k), 0.016, 0.0165, false, false);
}

/** The apron under the cab: a plate round each corner, open between them for the coupler, its back end cut upward behind the steps. */
function skirt(m: MeshBuilder, tip: number, number: string): void {
  const T = 0.985;
  // [lat, d, foot height] from the coupler's opening round the corner to the back end
  const st: Array<[number, number, number]> = [[0.79, 0.045, 0.86], [0.82, 0.047, 0.765], [0.88, 0.05, 0.71], [0.97, 0.058, 0.69], [1.1, 0.085, 0.69], [1.21, 0.15, 0.69], [1.3, 0.255, 0.69], [1.335, 0.38, 0.69], [1.335, 0.81, 0.71], [1.335, 0.87, 0.78], [1.335, 0.97, 0.94]];
  for (const s of [-1, 1]) {
    // each station's outer and inner skin at the head and the foot, the foot drawn in under the car
    const P = (i: number, y: number, into: number): Vec3 => {
      const [l, d] = st[i]!, k = 1 - 0.028 * Math.min(1, (T - y) / 0.3) - into / 1.35;
      return [tip - d - into * (d < 0.4 ? 1 : 0) - 0.028 * ((T - y) / 0.3) * (d < 0.3 ? 1 : 0), y, -s * l * (l < 1 ? 1 : k)];
    };
    const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, nn: Vec3) => m.facets(mat, [a, b, c, a, c, d], nn);
    for (let i = 0; i + 1 < st.length; i++) {
      const [f0, f1] = [st[i]![2], st[i + 1]![2]];
      const [dl, dd] = [st[i + 1]![0] - st[i]![0], st[i + 1]![1] - st[i]![1]];
      const out: Vec3 = [dl, 0, -s * dd];
      quad("skirt", P(i, T, 0), P(i + 1, T, 0), P(i + 1, f1, 0), P(i, f0, 0), out);
      quad("underframe", P(i, T, 0.025), P(i + 1, T, 0.025), P(i + 1, f1, 0.025), P(i, f0, 0.025), [-out[0], 0, -out[2]]);
      quad("skirt", P(i, f0, 0), P(i + 1, f1, 0), P(i + 1, f1, 0.025), P(i, f0, 0.025), [0, -1, 0]);
    }
    const L = st.length - 1;
    quad("skirt", P(0, T, 0), P(0, st[0]![2], 0), P(0, st[0]![2], 0.025), P(0, T, 0.025), [0, 0, s]);
    quad("skirt", P(L, T, 0), P(L, st[L]![2], 0), P(L, st[L]![2], 0.025), P(L, T, 0.025), [-1, 0, 0]);
    // the seam between the apron and the body
    for (let i = 0; i + 1 < st.length; i++) {
      const [a, b] = [P(i, T, -0.006), P(i + 1, T, -0.006)];
      const lift = (p: Vec3, y: number): Vec3 => [p[0] + 0.006, y, p[2]];
      quad("groove", lift(a, 0.976), lift(b, 0.976), lift(b, 0.99), lift(a, 0.99), [st[i + 1]![0] - st[i]![0], 0, -s * (st[i + 1]![1] - st[i]![1])]);
    }
    // the steps, on the cab door's side only: two dark openings under the cab door, a bar between them
    if (s < 0) continue;
    const zo = 1.335;
    block(m, "stepWell", tip - 0.72, tip - 0.45, 0.735, 0.925, ...((s > 0 ? [-zo - 0.004, -zo + 0.05] : [zo - 0.05, zo + 0.004]) as Pt));
    for (const y of [0.728, 0.822]) block(m, "steel", tip - 0.725, tip - 0.445, y, y + 0.014, ...((s > 0 ? [-zo - 0.012, -zo + 0.03] : [zo - 0.03, zo + 0.012]) as Pt));
  }
  if (!number) return;
  // the number on the viewer's left plate, each point laid on the plate's plan
  const h = 0.09, w = h * 0.6, gap = h * 0.2, l0 = -1.19;
  const depth = (l: number): number => { for (let i = 1; i < st.length; i++) if (l <= st[i]![0]) { const [a, b] = [st[i - 1]!, st[i]!]; return a[1] + ((l - a[0]) / Math.max(1e-9, b[0] - a[0])) * (b[1] - a[1]); } return 0.38; };
  const k = 0.235 / strokeWidth(number, w, gap);
  m.scope("number", () => m.facets("numberRed", strokeText(number, 0, 0.82, h, w, gap, false, 0.0145).map(([u, y]): Vec3 => { const l = l0 + u * k; return [tip - depth(-l) + 0.006, y, -l]; }), [1, 0, 0.3]));
}

// ---------------------------------------------------------------------------
// the inner end

const WIN: Field = { l0: 0.44, l1: 1.2, y0: 2.13, y1: 2.95, r: 0.13, mat: "glass" };
const DOOR = { hx: 0.34, y0: 1.13, y1: 2.97, r: 0.1 };

export function innerSpec(e: number, tip: number): NoseSpec {
  const g = 0.035;
  const layers: NoseLayer[] = [
    { mat: "roof", name: "roof", where: { y: [LOW_GUTTER, 3.65] }, inside: (q) => q.y >= (Math.abs(q.u) >= 1.95 ? GUTTER_8171 : LOW_GUTTER) },
    { mat: "seam", name: "door frame", where: { face: true, y: [DOOR.y0, DOOR.y1] }, inside: (q) => q.y >= DOOR.y0 && inRoundRect(q.lat, q.y, 0, (DOOR.y1 + 0.9) / 2, DOOR.hx, (DOOR.y1 - 0.9) / 2, DOOR.r) },
    { mat: "endDoor", name: "door leaf", where: { face: true, y: [DOOR.y0 + g, DOOR.y1 - g] }, inside: (q) => q.y >= DOOR.y0 + g && inRoundRect(q.lat, q.y, 0, (DOOR.y1 + 0.9) / 2, DOOR.hx - g, (DOOR.y1 - 0.9) / 2 - g, DOOR.r - 0.02) },
    { mat: "glass", name: "door light", where: { face: true, y: [2.14, 2.86] }, inside: (q) => inRoundRect(q.lat, q.y, 0, 2.5, 0.21, 0.36, 0.09) },
  ];
  bothSides(WIN).forEach((f, i) => layers.push({ mat: "glass", name: `pane ${i + 1}`, where: { face: true, y: [f.y0 - 1e-6, f.y1 + 1e-6] }, inside: (q) => inField(f, q.lat, q.y) }));
  return {
    e, xTip: tip, dJoin: JOIN_8171, dSide: 0.45,
    profile: [[0.9865, 0], [3.06, 0], [3.15, 0.02], [3.25, 0.065], [3.34, 0.13], [3.42, 0.215], [3.5, 0.34], [3.57, 0.5], [3.62, 0.7], [3.65, 0.92]],
    half: HALF_8171, corner: CORNER, cornerDepth: [[0.9865, 0.285], [3.65, 0.285]],
    rows: ROWS, base: "silver", layers, cols: [1, 3, 1, 1], tolerance: 0.012, capTop: "roof", capBottom: "underframe",
  };
}

/** What an inner end on end e carries, its wall at model x e * tip. */
export function innerEnd(m: MeshBuilder, e: number, tip: number): void {
  const n = new CabNose(m, innerSpec(e, tip));
  m.scope("end windows", () => { for (const f of bothSides(WIN)) frameBead(n, "frame", roundBox(f.l0, f.l1, f.y0, f.y1, f.r, 3), 0.045, 0.014); });
  m.scope("end door", () => {
    frameBead(n, "frame", roundBox(-0.21, 0.21, 2.14, 2.86, 0.09), 0.03, 0.012);
    n.plate("steel", 0, 1.105, [[-0.37, -0.02], [0.37, -0.02], [0.37, 0.02], [-0.37, 0.02]], 0.035, 0.04);
    n.plate("steel", 0.23, 1.95, [[-0.012, -0.06], [0.012, -0.06], [0.012, 0.06], [-0.012, 0.06]], 0.03, 0.03);
  });
  const door = n.uAt(DOOR.hx + 0.03, 2);
  m.scope("ribs", () => {
    for (const y of LOWER_RIBS_8171) for (const s of [-1, 1]) bead(n, "rib", around(y, door, 2).map(([u]): Pt => [s * u, y]), 0.03, 0.01);
  });
  m.scope("moulding", () => { for (const s of [-1, 1]) mouldingRun(n, around(0, door, 2).map(([u]): number => u), s); });
  m.scope("gutter", () => {
    const run = ([[1.75, LOW_GUTTER], [1.88, LOW_GUTTER], [2.02, GUTTER_8171], [4, GUTTER_8171]] as Pt[]);
    bead(n, "trim", around(LOW_GUTTER, -1.75, 1.75), 0.032, 0.026);
    for (const s of [-1, 1]) bead(n, "trim", run.map(([u, y]): Pt => [s * u, y]), 0.03, 0.02);
  });
  m.scope("handrails", () => {
    const at = (l: number, y: number, h: number): Vec3 => { const f = n.frameAt(l, y); return plus(f.p, f.n, h); };
    for (const s of [-1, 1]) {
      m.rod("steel", at(s * 0.4, 1.45, 0.06), at(s * 0.4, 2.4, 0.06), 0.013, 6);
      for (const y of [1.46, 2.39]) m.rod("steel", at(s * 0.4, y, -0.01), at(s * 0.4, y, 0.06), 0.012, 5);
    }
    // the cast brackets for the safety chains
    for (const [l, y] of [[-1.0, 1.72], [-1.0, 1.3], [1.0, 1.53]] as Pt[]) {
      n.plate("axleBox", l, y, [[-0.022, -0.09], [0.022, -0.09], [0.022, 0.09], [-0.022, 0.09]], 0.03, 0.035);
      m.rod("steel", at(l, y + 0.06, 0.02), at(l + 0.045, y + 0.02, 0.07), 0.012, 4);
    }
  });
}
