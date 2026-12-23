// The Transwaggon Habis, the bogie covered wagon with three sliding walls a side, drawn from photographs
// of the type (assets/wagon-habis/SOURCES.md): 31 55 2763 185-9 at Kecskemet, whose number the model
// carries, and the block train near Cosne. Registered by freightWagons.ts. See docs/models/freight-wagons.md.
//
// Model x runs along the wagon from its middle, y up from the rail, +z right. Each side is laid out in the
// reader's x, r: x = s * r on side s, so the label boards are at the reader's left on both sides.
//
// Measured with one camera fitted to the Kecskemet photograph (1792 px focal length, 21.4 m before and
// 21.0 m beside the middle; 22 points, most within 2 px), scaled by the 23.2 m from one wagon to the next:
//   walls to 11.06, their joints at 3.74, foot 1.14, panels 1.31..3.22 m up, stiles 0.2 and 0.32 m wide,
//   eight panels a wall 0.855 m apart; roof folds (|z|, y) 1.48, 3.28; 1.29, 3.71; 0.68, 4.04
//   ridge cover 11.3 long each way, 0.70 half wide at 4.08, 0.26 at 4.33; end posts' faces at 11.27,
//   0.26..0.51 beside the middle at the top and 0.52..0.81 at the foot, the arch between them to 3.97
//   running rail 0.94..1.06; the sill behind it at |z| 1.17, 7.18 long, its belly 5.53 long, down to 0.41
//   bogies 17.76 apart (kept 17.6 of the vlakosimdb wagon), wheelbase 1.80, link-hung leaf springs
//   plate 3.42 either way, 1.95..2.60; boards -10.86..-10.14, 1.57..3.05 and -10.01..-9.28, 1.39..2.42

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamSpec, ParamValues } from "./design.ts";
import { resolveParams } from "./design.ts";
import { rods } from "./coachKit.ts";
import { FREIGHT_NUMBERS, type Pt } from "./freightWagonParts.ts";
import { freightWagonLod, platesPart, roofBoxPart, wagonBogies, wagonBox } from "./lodSteam.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { WAGON_PALETTE, WAGON_WHEEL_R, Wagon } from "./wagonParts.ts";

export const HABIS_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "tw1", values: [{ value: "tw1", title: "Grey" }, { value: "tw2", title: "Brown" }] },
];

/** The measured figures, m. */
export const HABIS = {
  length: 23.2, end: 11.06, joint: 3.74, foot: 1.14, sill: 1.31, lintel: 3.22,
  /** The end wall's sheet, the end posts' faces and the buffer beam's face, |x|. */
  recess: 10.8, posts: 11.27, beam: 10.98,
  /** The panels' plane and the frame's, |z|. */
  panel: 1.452, face: 1.48,
  pivots: [-8.75, 8.85] as readonly number[], wheelbase: 1.8,
} as const;

/** The liveries: panels, their frames, roof, ends, ridge cover, underframe, name plate, boards. */
const LIVERIES: Record<string, Record<string, MaterialSpec>> = {
  tw1: {
    wall: { color: "#6f5f5f", roughness: 0.6 },
    post: { color: "#85766a", roughness: 0.6 },
    band: { color: "#978a7c", roughness: 0.6 },
    roof: { color: "#909080", roughness: 0.65 },
    rib: { color: "#747366", roughness: 0.7 },
    cover: { color: "#6b6a64", roughness: 0.55 },
    end: { color: "#3f3b3b", roughness: 0.75 },
    endPost: { color: "#655f5d", roughness: 0.7 },
    endEdge: { color: "#8b8580", roughness: 0.6 },
    frame: { color: "#4d3e3a", roughness: 0.8 },
    frameEdge: { color: "#5f4a43", roughness: 0.8 },
    plate: { color: "#c0b060", roughness: 0.55 },
    plateShade: { color: "#978a4a", roughness: 0.6 },
    label: { color: "#d8d2c6", roughness: 0.6 },
    notice: { color: "#b9905c", roughness: 0.65 },
  },
  tw2: {
    wall: { color: "#443a36", roughness: 0.75 },
    post: { color: "#53463f", roughness: 0.75 },
    band: { color: "#594a42", roughness: 0.75 },
    roof: { color: "#604e46", roughness: 0.8 },
    rib: { color: "#483a35", roughness: 0.85 },
    cover: { color: "#4b4b50", roughness: 0.55 },
    end: { color: "#2c2e35", roughness: 0.75 },
    endPost: { color: "#444750", roughness: 0.7 },
    endEdge: { color: "#575a63", roughness: 0.6 },
    frame: { color: "#3b302d", roughness: 0.85 },
    frameEdge: { color: "#503a34", roughness: 0.85 },
    plate: { color: "#a87a34", roughness: 0.7 },
    plateShade: { color: "#7d5b2a", roughness: 0.7 },
    label: { color: "#dcdcd6", roughness: 0.7 },
    notice: { color: "#a3703a", roughness: 0.75 },
  },
};

const PALETTE: Record<string, MaterialSpec> = {
  ink: { color: "#1c1a19", roughness: 0.6 },
  shade: { color: "#1b1817", roughness: 0.95 },
  bar: { color: "#b9b7b2", roughness: 0.6 },
  under: { color: "#26211f", roughness: 0.95 },
  bogie: { color: "#423934", roughness: 0.9 },
  bogieLight: { color: "#554740", roughness: 0.85 },
  bogieDark: { color: "#28221f", roughness: 0.95 },
  leaf: { color: "#38322f", roughness: 0.85 },
  axleCap: { color: "#5a504a", roughness: 0.75 },
  wheel: { color: "#352d29", roughness: 0.85 },
  rod: { color: "#7b7571", roughness: 0.6 },
  steel: { color: "#4b4440", metallic: 0.2, roughness: 0.6 },
  casing: { color: "#33302f", roughness: 0.8 },
  bufferHead: { color: "#4a403c", metallic: 0.1, roughness: 0.6 },
  hose: { color: "#181818", roughness: 0.9 },
  yellow: { color: "#dcae2c", roughness: 0.55 },
  signRed: { color: "#b5332a", roughness: 0.55 },
};

const sideName = (s: number) => (s > 0 ? "right side" : "left side");
const endName = (e: number) => (e > 0 ? "front end" : "rear end");

/** The roof's folds on one side from the lintel to the ridge cover, (|z|, y). */
const FOLDS: readonly Pt[] = [[HABIS.face, HABIS.lintel], [HABIS.face, 3.29], [1.42, 3.51], [1.29, 3.71], [1.0, 3.88], [0.66, 4.045]];

/** A planar convex polygon facing along `n`, as a fan. */
function face(m: MeshBuilder, mat: string, p: Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

/** A convex plate in the plane of the side, given in the reader's (r, y), between |z| = z0 and z1. */
function sidePlate(m: MeshBuilder, mat: string, s: number, p: readonly Pt[], z0: number, z1: number): void {
  m.slab(mat, p.map(([r, y]): Vec3 => [s * r, y, s * z1]), [0, 0, -s * (z1 - z0)]);
}

/** A convex plate across the wagon, given in (z, y), between |x| = x0 and x1 on end e. */
function endPlate(m: MeshBuilder, mat: string, e: number, p: readonly Pt[], x0: number, x1: number): void {
  m.slab(mat, p.map(([z, y]): Vec3 => [e * x1, y, z]), [-e * (x1 - x0), 0, 0]);
}

/** Open strips laid on the roof's folds from fold `from` up: x between a and b, `off` proud, their edges `deep`. */
function roofStrip(m: MeshBuilder, mat: string, s: number, a: number, b: number, from: number, off: number, deep: number, folds: readonly Pt[] = FOLDS): void {
  // the outward normal (|z|, y) of the fold from i to i + 1, and at a bend the mitred one
  const flat = (i: number): Pt => {
    const p = folds[i]!;
    const q = folds[i + 1]!;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
  };
  const bend = (i: number): Pt => {
    const u = flat(Math.max(from, i - 1));
    const v = flat(Math.min(folds.length - 2, i));
    const k = 1 + u[0] * v[0] + u[1] * v[1];
    return [(u[0] + v[0]) / k, (u[1] + v[1]) / k];
  };
  const P = (x: number, i: number, d: number): Vec3 => [x, folds[i]![1] + bend(i)[1] * d, s * (folds[i]![0] + bend(i)[0] * d)];
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  const under = off - deep;
  for (let i = from; i + 1 < folds.length; i++) {
    const n = flat(i);
    face(m, mat, [P(lo, i, off), P(hi, i, off), P(hi, i + 1, off), P(lo, i + 1, off)], [0, n[1], s * n[0]]);
    face(m, mat, [P(lo, i, off), P(lo, i + 1, off), P(lo, i + 1, under), P(lo, i, under)], [-1, 0, 0]);
    face(m, mat, [P(hi, i, off), P(hi, i + 1, off), P(hi, i + 1, under), P(hi, i, under)], [1, 0, 0]);
    if (i === from) face(m, mat, [P(lo, i, off), P(hi, i, off), P(hi, i, under), P(lo, i, under)], [0, -n[0], s * n[1]]);
  }
}

// --- the sliding walls ----------------------------------------------------------------------------

/** One sliding wall: the reader's r of its ends and its first and last post. */
interface Wall { r0: number; r1: number; a: number; b: number }
const WALLS: readonly Wall[] = [
  { r0: -HABIS.end, r1: -3.765, a: -10.86, b: -4.05 },
  { r0: -3.715, r1: 3.715, a: -3.42, b: 3.42 },
  { r0: 3.765, r1: HABIS.end, a: 4.05, b: 10.86 },
];
const PANELS = 8;
/** Where a wall's shell stops, `inset` within its frame: the outer walls' ends stand out past the end wall as a hood. */
const shellEnd = (r: number, inset: number): number => Math.max(-HABIS.recess, Math.min(HABIS.recess, r)) - inset;

/** The walls' panels behind their frames: one box across the wagon from wall to wall. */
function wallShell(c: Wagon, w: Wall): void {
  c.box("wall", shellEnd(w.r0, -0.008), shellEnd(w.r1, 0.008), HABIS.foot + 0.006, HABIS.lintel + 0.01, -HABIS.panel, HABIS.panel);
}

/** A wall's roof: the folded sheet over it. */
function roofShell(m: MeshBuilder, w: Wall): void {
  const ring: Pt[] = [...FOLDS.map(([z, y]): Pt => [z, y]), ...FOLDS.map(([z, y]): Pt => [-z, y]).reverse()];
  m.sweep("roof", "x", ring, shellEnd(w.r0, 0), ring, shellEnd(w.r1, 0));
}

/** The frame of one wall on side s: stiles, rail, posts, the roof's ribs, the lifting eyes in the corners. */
function wallFrame(c: Wagon, s: number, w: Wall): void {
  const m = c.m;
  const F = HABIS.face;
  const pitch = (w.b - w.a) / PANELS;
  m.scope("stiles", () => {
    c.sideBox("post", s, s * w.r0, s * w.a, HABIS.foot, HABIS.lintel, 1.41, F);
    c.sideBox("post", s, s * w.b, s * w.r1, HABIS.foot, HABIS.lintel, 1.41, F);
  });
  // the shadow under the lintel
  face(m, "shade", [[s * w.a, HABIS.lintel - 0.035, s * 1.455], [s * w.b, HABIS.lintel - 0.035, s * 1.455], [s * w.b, HABIS.lintel, s * 1.455], [s * w.a, HABIS.lintel, s * 1.455]], [0, 0, s]);
  m.scope("bottom rail", () => {
    c.sideBox("post", s, s * w.a, s * w.b, HABIS.foot, HABIS.sill, 1.42, F);
    // the lip the wall runs on
    c.sideBox("band", s, s * (w.r0 + 0.01), s * (w.r1 - 0.01), HABIS.foot + 0.005, HABIS.foot + 0.035, F, F + 0.012);
  });
  m.scope("posts", () => {
    for (let k = 1; k < PANELS; k++) c.sideBox("post", s, s * (w.a + k * pitch - 0.035), s * (w.a + k * pitch + 0.035), HABIS.sill, HABIS.lintel, 1.44, F - 0.004);
  });
  m.scope("lifting eyes", () => {
    for (const r of [w.a + 0.05, w.b - 0.05]) {
      sidePlate(m, "post", s, ngon(6, 0.078, 0, r, 3.165).map(([u, v]): Pt => [u, v]), 1.448, F - 0.007);
      face(m, "shade", ngon(8, 0.036, 0, s * r, 3.16).map(([u, v]): Vec3 => [u, v, s * (F - 0.004)]), [0, 0, s]);
    }
  });
}

/** The roof ribs of one wall on side s, over its posts, and the drip strip along the ridge cover. */
function roofRibs(m: MeshBuilder, s: number, w: Wall): void {
  const pitch = (w.b - w.a) / PANELS;
  const upper: Pt[] = [[1.385, 3.565], [1.29, 3.71], [1.0, 3.88], [0.72, 4.016]];
  for (let k = 0; k <= PANELS; k++) {
    const x = s * (w.a + k * pitch);
    roofStrip(m, "rib", s, x - 0.02, x + 0.02, 0, 0.016, 0.03, upper);
  }
  roofStrip(m, "rib", s, s * w.a, s * w.b, 0, 0.01, 0.02, [[0.75, 4.0015], [0.72, 4.016]]);
}

/** The joint between two walls on side s: the dark slot, the bright edges over the roof, bars and lock. */
function joint(c: Wagon, s: number, k: number): void {
  const m = c.m;
  const r = k * HABIS.joint;
  const F = HABIS.face;
  m.scope("slot", () => {
    c.sideBox("shade", s, s * (r - 0.1), s * (r + 0.1), HABIS.foot + 0.01, 3.285, 1.3, 1.425);
    roofStrip(m, "shade", s, s * r - 0.1, s * r + 0.1, 1, -0.03, 0.05);
  });
  m.scope("edges", () => {
    // the overlapping edge of the outer wall, bright over the roof
    roofStrip(m, "endEdge", s, s * (r + k * 0.085) - 0.02, s * (r + k * 0.085) + 0.02, 1, 0.022, 0.04);
    roofStrip(m, "rib", s, s * (r - k * 0.05) - 0.015, s * (r - k * 0.05) + 0.015, 1, 0.022, 0.04);
    c.sideBox("band", s, s * (r + k * 0.03), s * (r + k * 0.075), HABIS.foot + 0.04, HABIS.lintel + 0.05, F - 0.01, F + 0.018);
  });
  m.scope("locking bars", () => {
    // the photographed bars beside the joints: two at the reader's left, one at the right, its partner unpainted
    const bars: Array<[number, number, number, string]> = k < 0 ? [[-3.9, 1.27, 2.64, "bar"], [-3.575, 1.25, 2.86, "bar"]] : [[3.62, 2.21, 3.2, "bar"], [3.62, 1.27, 2.17, "band"], [3.9, 1.27, 2.7, "band"]];
    for (const [x, y0, y1, mat] of bars) c.sideBox(mat, s, s * (x - 0.035), s * (x + 0.035), y0, y1, F - 0.01, F + 0.03);
  });
  m.scope("lock", () => {
    const x = s * (r - 0.055 * k);
    m.rod("steel", [x, 1.2, s * (F + 0.02)], [x, 2.0, s * (F + 0.02)], 0.013, 5);
    c.sideBox("rib", s, x - 0.05, x + 0.05, 1.84, 1.95, F, F + 0.035);
    if (k < 0) rods(m, "yellow", [[x - 0.03, 1.26, s * (F + 0.04)], [x + 0.03, 1.26, s * (F + 0.04)], [x + 0.022, 1.37, s * (F + 0.04)], [x - 0.022, 1.37, s * (F + 0.04)], [x - 0.03, 1.26, s * (F + 0.04)]], 0.009, 4, false);
    else m.rod("steel", [x, 1.3, s * (F + 0.02)], [x - s * 0.16, 1.24, s * (F + 0.035)], 0.012, 5);
  });
}

// --- the ends ------------------------------------------------------------------------------------------

/** The arch between the end posts: (|z|, y) from its crown down to where the posts run straight. */
const ARCH: readonly Pt[] = [[0, 3.98], [0.12, 3.945], [0.2, 3.86], [0.24, 3.74], [0.255, 3.6]];

/** One end: the lining of the walls' and roof's overhang round the sheet, the posts with their arch, shelves, rods and rails. */
function wagonEnd(c: Wagon, e: number): void {
  const m = c.m;
  const x0 = HABIS.recess;
  const x1 = HABIS.end;
  const span = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => c.box(mat, e * a, e * b, y0, y1, z0, z1);
  m.scope("end wall", () => {
    const ring: Pt[] = [[1.4, HABIS.foot + 0.015], [1.4, 3.27], [1.45, 3.285], [1.39, 3.495], [1.265, 3.69], [0.985, 3.858], [0.6, 4.03]];
    endPlate(m, "end", e, [...ring, ...ring.map(([z, y]): Pt => [-z, y]).reverse()], x0 - 0.02, x0 + 0.012);
    // the sheet's stiffeners between the posts and the corners
    for (const s of [-1, 1]) for (const z of [0.98, 1.2]) span("end", x0, x0 + 0.05, HABIS.foot + 0.02, z > 1.1 ? 3.5 : 3.74, s * z - 0.02, s * z + 0.02);
  });
  m.scope("hood", () => {
    for (const s of [-1, 1]) {
      // the dark lining of the walls' and the roof's overhang, and the bright edge round it
      c.sideBox("end", s, e * x0, e * (x1 - 0.004), HABIS.foot + 0.01, 3.275, 1.385, 1.408);
      for (let i = 1; i + 1 < FOLDS.length; i++) {
        const [p, q] = [FOLDS[i]!, FOLDS[i + 1]!];
        face(m, "end", [[e * x0, p[1] - 0.03, s * (p[0] - 0.03)], [e * x1, p[1] - 0.03, s * (p[0] - 0.03)], [e * x1, q[1] - 0.03, s * (q[0] - 0.03)], [e * x0, q[1] - 0.03, s * (q[0] - 0.03)]], [0, q[0] - p[0], -s * (q[1] - p[1])]);
      }
      endPlate(m, "endEdge", e, [[s * 1.485, HABIS.foot], [s * 1.485, 3.29], [s * 1.36, 3.29], [s * 1.36, HABIS.foot]], x1, x1 + 0.02);
      for (let i = 1; i + 1 < FOLDS.length; i++) {
        const p = FOLDS[i]!;
        const q = FOLDS[i + 1]!;
        endPlate(m, "endEdge", e, [[s * (p[0] + 0.005), p[1]], [s * (q[0] + 0.005), q[1]], [s * (q[0] - 0.035), q[1] - 0.05], [s * (p[0] - 0.045), p[1] - 0.045]], x1, x1 + 0.02);
      }
    }
    span("frame", x0 - 0.03, x1 + 0.012, 1.075, 1.17, -1.4, 1.4);
  });
  m.scope("end posts", () => {
    const [f0, f1] = [HABIS.posts - 0.11, HABIS.posts];
    const top = 4.07;
    for (const s of [-1, 1]) {
      const at = (p: Pt[]): Pt[] => p.map(([z, y]): Pt => [s * z, y]);
      const [a0, a1, a2, a3, a4] = [ARCH[0]!, ARCH[1]!, ARCH[2]!, ARCH[3]!, ARCH[4]!];
      endPlate(m, "endPost", e, at([a4, [0.52, a4[1]], [0.81, 1.1], [0.54, 1.1]]), f0, f1);
      endPlate(m, "endPost", e, at([a4, a3, [0.505, a3[1]], [0.52, a4[1]]]), f0, f1);
      endPlate(m, "endPost", e, at([a3, a2, [a2[0], top], [0.46, top], [0.505, a3[1]]]), f0, f1);
      endPlate(m, "endPost", e, at([a2, a1, [a1[0], top], [a2[0], top]]), f0, f1);
      endPlate(m, "endPost", e, at([a1, a0, [a0[0], top], [a1[0], top]]), f0, f1);
      // the web from the post back to the sheet, near its outer edge
      endPlate(m, "end", e, at([[0.44, 3.95], [0.48, 3.95], [0.785, 1.12], [0.745, 1.12]]), x0, f0);
    }
  });
  m.scope("shelves", () => {
    for (const s of [-1, 1])
      for (const y of [3.02, 1.99]) {
        const z = 0.5 + (0.31 * (3.6 - y)) / 2.5;
        c.sideBox("endPost", s, e * (x0 - 0.01), e * (x1 + 0.03), y - 0.025, y + 0.02, z - 0.03, 1.39);
        c.sideBox("endEdge", s, e * (x1 + 0.03), e * (x1 + 0.045), y - 0.05, y + 0.025, z - 0.02, 1.37);
      }
    for (const y of [3.02, 1.99]) span("end", x0, x0 + 0.12, y - 0.03, y + 0.03, -0.55, 0.55);
    // the gussets under them
    for (const s of [-1, 1]) for (const y of [3.02, 1.99]) m.slab("end", [[e * (x1 + 0.02), y - 0.03, s * 1.05], [e * x0, y - 0.03, s * 1.05], [e * x0, y - 0.3, s * 1.05]], [0, 0, 0.02]);
  });
  m.scope("lock rods", () => {
    for (const s of [-1, 1]) {
      const x = e * (x1 + 0.075);
      m.rod("rod", [x, 3.93, s * 0.55], [x, 1.8, s * 1.37], 0.02, 5, false);
      m.rod("rod", [x, 1.8, s * 1.37], [x, 1.3, s * 1.41], 0.017, 5);
      m.rod("end", [e * (x0 + 0.1), 3.9, s * 0.62], [e * (x0 + 0.1), 1.15, s * 0.9], 0.02, 4, false);
      for (const y of [1.78, 1.46]) c.sideBox("yellow", s, x - 0.02, x + 0.02, y - 0.03, y + 0.03, 1.37, 1.42);
      rods(m, "yellow", [[x, 1.2, s * 1.37], [x, 1.2, s * 1.43], [x, 1.33, s * 1.43], [x, 1.33, s * 1.37], [x, 1.2, s * 1.37]], 0.01, 4, false);
    }
  });
  // the shunter's step and grab rail at the reader's right end of each side
  m.scope("step and rail", () => {
    const s = e;
    rods(m, "steel", [[e * 11.08, 1.32, s * 1.2], [e * 11.17, 1.32, s * 1.2], [e * 11.17, 2.3, s * 1.2], [e * 11.08, 2.3, s * 1.2]], 0.016, 5);
    for (const [y, z] of [[0.48, 1.4], [0.78, 1.36]] as Pt[]) c.sideBox("bogieLight", s, e * 10.62, e * 10.96, y, y + 0.03, z - 0.24, z);
    for (const x of [10.64, 10.94]) m.slab("frame", [[e * (x - 0.02), 0.95, s * 1.33], [e * (x + 0.02), 0.95, s * 1.33], [e * (x + 0.02), 0.48, s * 1.4], [e * (x - 0.02), 0.48, s * 1.4]], [0, 0, -s * 0.015]);
  });
}

/** The ridge cover over the walls' upper edges, its ribbed ends and its seams. */
function ridgeCover(c: Wagon): void {
  const m = c.m;
  const ring: Pt[] = [[-0.7, 4.05], [0.7, 4.05], [0.7, 4.1], [0.26, 4.33], [-0.26, 4.33], [-0.7, 4.1]];
  m.sweep("cover", "x", ring, -11.3, ring, 11.3);
  for (const e of [-1, 1]) {
    for (const z of [-0.3, 0.3]) c.box("endEdge", e * 11.3, e * 11.33, 4.07, 4.29, z - 0.014, z + 0.014);
    c.box("endPost", e * 11.3, e * 11.33, 4.03, 4.07, -0.7, 0.7);
  }
  // the sheets' overlaps, every 2.6 m, and the lip in the shadow under the cover's edge
  for (let k = -4; k <= 4; k++)
    for (const s of [-1, 1]) m.slab("endPost", [[k * 2.6 - 0.02, 4.106, s * 0.7], [k * 2.6 + 0.02, 4.106, s * 0.7], [k * 2.6 + 0.02, 4.336, s * 0.26], [k * 2.6 - 0.02, 4.336, s * 0.26]], [0, -0.012, -s * 0.006]);
  for (const s of [-1, 1]) c.sideBox("shade", s, -11.02, 11.02, 4.0, 4.05, 0.5, 0.64);
}

/** Buffers, hook, screw coupling, hoses and the uncoupling handles on end e. */
function drawGear(c: Wagon, e: number): void {
  const m = c.m;
  const B = HABIS.beam;
  m.scope("buffer beam", () => {
    c.box("frame", e * 10.72, e * B, 0.82, 1.06, -1.4, 1.4);
    c.box("frame", e * B, e * (B + 0.02), 0.8, 1.05, -0.26, 0.26);
  });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875]) {
      const seg = (mat: string, r0: number, r1: number, a: number, b: number, n: number, caps: boolean) => m.sweep(mat, "x", ngon(n, r0, 0, z, 1.05), e * a, ngon(n, r1, 0, z, 1.05), e * b, caps);
      c.box("frame", e * B, e * (B + 0.03), 0.86, 1.24, z - 0.2, z + 0.2);
      seg("casing", 0.155, 0.14, B + 0.03, 11.32, 12, false);
      seg("casing", 0.155, 0.155, 11.29, 11.33, 12, true);
      seg("steel", 0.11, 0.11, 11.33, 11.55, 10, false);
      seg("bufferHead", 0.15, 0.225, 11.525, 11.57, 16, true);
      seg("bufferHead", 0.225, 0.2, 11.571, 11.6, 16, true);
    }
  });
  m.scope("coupling", () => {
    const X = (d: number) => e * (B + d);
    c.box("casing", X(0.02), X(0.3), 0.97, 1.09, -0.05, 0.05);
    m.slab("casing", [[X(0.28), 0.97, 0.03], [X(0.42), 0.93, 0.03], [X(0.44), 1.12, 0.03], [X(0.28), 1.1, 0.03]], [0, 0, -0.06]);
    rods(m, "casing", [[X(0.33), 1.0, 0.07], [X(0.28), 0.7, 0.07], [X(0.22), 0.45, 0.045], [X(0.22), 0.45, -0.045], [X(0.28), 0.7, -0.07], [X(0.33), 1.0, -0.07]], 0.022, 5, false);
    c.box("casing", X(0.23), X(0.31), 0.68, 0.76, -0.12, 0.12);
    for (const k of [-1, 1]) {
      rods(m, "hose", [[X(0), 0.93, k * 0.4], [X(0.2), 0.84, k * 0.4], [X(0.22), 0.55, k * 0.4], [X(0.14), 0.4, k * 0.3], [X(0.06), 0.45, k * 0.18]], 0.028, 5, false);
      // the shunters' handles under the buffers
      rods(m, "steel", [[X(-0.02), 0.86, k * 1.08], [X(0.09), 0.7, k * 1.08], [X(0.09), 0.7, k * 0.55], [X(-0.02), 0.86, k * 0.5]], 0.016, 4, false);
    }
  });
}

// --- the underframe ---------------------------------------------------------------------------------------

/** The running rail under the walls on side s, with its lip, brackets and the roller stops. */
function runningRail(c: Wagon, s: number): void {
  const m = c.m;
  c.sideBox("frame", s, -11.04, 11.04, 0.985, 1.065, 1.3, 1.44);
  c.sideBox("frameEdge", s, -11.055, 11.055, 0.945, 0.985, 1.28, 1.475);
  m.scope("brackets", () => {
    for (let k = -4; k <= 4; k++) sidePlate(m, "frame", s, [[k * 2.3 - 0.02, 0.95], [k * 2.3 + 0.02, 0.95], [k * 2.3 + 0.02, 0.86], [k * 2.3 - 0.02, 0.86]], 1.17, 1.4);
  });
  m.scope("roller stops", () => {
    for (const r of [-9.95, -6.47, -4.2, -1.11, -0.41, 2.7, 6.38, 7.64, 8.4]) c.sideBox("steel", s, s * r - 0.045, s * r + 0.045, 0.9, 0.95, 1.36, 1.485);
  });
}

/** The shallow sill of side s behind the rail: web, flanges, stiffeners and what is fixed to it. */
function sill(c: Wagon, s: number): void {
  const m = c.m;
  const [zi, zo] = [1.14, 1.17];
  m.scope("web", () => {
    sidePlate(m, "frame", s, [[-7.18, 0.94], [7.18, 0.94], [5.53, 0.42], [-5.53, 0.42]], zi, zo);
    for (const e of [-1, 1]) sidePlate(m, "frame", s, [[e * 7.1, 0.96], [e * 10.74, 0.96], [e * 10.74, 0.86], [e * 6.95, 0.86]], zi - 0.005, zo - 0.006);
  });
  m.scope("flanges", () => {
    c.sideBox("frameEdge", s, -5.54, 5.54, 0.405, 0.43, 1.06, 1.225);
    for (const e of [-1, 1]) m.slab("frameEdge", [[e * 5.54, 0.405, s * 1.06], [e * 5.54, 0.405, s * 1.225], [e * 7.2, 0.915, s * 1.225], [e * 7.2, 0.915, s * 1.06]], [-e * 0.008, 0.025, 0]);
    c.sideBox("frame", s, -10.74, 10.74, 0.93, 0.965, 1.02, 1.24);
  });
  m.scope("stiffeners", () => {
    for (const r of [-5.4, -3.75, -2.1, -0.7, 0.7, 2.1, 3.75, 5.4]) c.sideBox("frame", s, s * r - 0.02, s * r + 0.02, 0.43, 0.93, zo - 0.005, 1.205);
  });
  m.scope("fittings", () => {
    // the shunter's step on the web
    c.sideBox("bogieLight", s, s * -4.17, s * -3.14, 0.615, 0.65, zo, 1.4);
    for (const r of [-4.1, -3.21]) sidePlate(m, "frame", s, [[r - 0.015, 0.63], [r + 0.015, 0.63], [r + 0.015, 0.5], [r - 0.015, 0.5]], zo - 0.01, 1.3);
    // the brake change-over: the load lever's plate, its handles and the isolating cock
    c.sideBox("frame", s, s * 0.94, s * 1.2, 0.55, 0.77, zo, 1.215);
    c.sideBox("label", s, s * 0.97, s * 1.17, 0.66, 0.75, 1.215, 1.22);
    sidePlate(m, "signRed", s, [[1.03, 0.55], [1.07, 0.55], [1.1, 0.7], [1.06, 0.7]], 1.22, 1.25);
    c.sideBox("label", s, s * 1.34, s * 1.52, 0.625, 0.655, zo, zo + 0.006);
    c.sideBox("casing", s, s * 2.3, s * 2.46, 0.6, 0.74, zo, 1.24);
    sidePlate(m, "signRed", s, [[2.35, 0.56], [2.39, 0.56], [2.41, 0.68], [2.37, 0.68]], 1.24, 1.265);
    m.rod("yellow", [s * 2.83, 0.66, s * 1.21], [s * 3.04, 0.75, s * 1.21], 0.018, 5);
    c.sideBox("casing", s, s * 2.76, s * 2.9, 0.6, 0.7, zo, 1.2);
    // the painted plates
    c.sideBox("label", s, s * -0.06, s * 0.16, 0.69, 0.75, zo, zo + 0.005);
    c.sideBox("label", s, s * 4.12, s * 4.46, 0.62, 0.69, zo, zo + 0.005);
    c.sideBox("ink", s, s * 4.16, s * 4.42, 0.64, 0.67, zo + 0.005, zo + 0.008);
    // the rusted patches where lashing lugs sat
    for (const [r, w] of [[-1.4, 0.2], [-0.42, 0.09], [5.0, 0.12]] as Pt[]) face(m, "frameEdge", ([[r - w, 0.5], [r + w, 0.5], [r + w, 0.78], [r + w * 0.4, 0.88], [r - w * 0.5, 0.86], [r - w, 0.7]] as Pt[]).map(([u, y]): Vec3 => [s * u, y, s * (zo + 0.004)]), [0, 0, s]);
  });
  m.scope("rope hooks", () => {
    for (const r of [-8.8, 9.35]) {
      c.sideBox("bogieLight", s, s * (r - 0.28), s * (r + 0.28), 0.88, 0.915, 1.2, 1.42);
      const [z0, z1] = [1.39, 1.425];
      sidePlate(m, "yellow", s, [[r - 0.05, 0.88], [r + 0.05, 0.88], [r + 0.03, 0.75], [r - 0.03, 0.75]], z0, z1);
      for (const k of [-1, 1]) sidePlate(m, "yellow", s, [[r, 0.76], [r, 0.725], [r + k * 0.07, 0.735], [r + k * 0.095, 0.79], [r + k * 0.06, 0.77]], z0 + 0.002, z1 - 0.002);
    }
  });
}

/** What ties the two sills together: floor, cross members, bolsters, brake cylinder, reservoirs, pipes. */
function middleGear(c: Wagon): void {
  const m = c.m;
  m.scope("floor", () => c.box("under", -10.78, 10.78, 1.07, HABIS.foot + 0.005, -1.4, 1.4));
  m.scope("longitudinals", () => { for (const z of [-0.36, 0.36]) c.box("under", -10.74, 10.74, 0.8, 1.07, z - 0.07, z + 0.07); });
  m.scope("cross members", () => {
    for (const x of [-6.6, -5.4, -3.75, -2.2, -0.75, 0.75, 2.2, 3.75, 5.4, 6.6]) c.box("under", x - 0.05, x + 0.05, Math.abs(x) > 6 ? 0.8 : 0.5, 1.07, -1.14, 1.14);
    for (const x of HABIS.pivots) c.box("under", x - 0.25, x + 0.25, 0.88, 1.07, -1.13, 1.13);
  });
  m.scope("brake gear", () => {
    m.sweep("casing", "x", ngon(12, 0.18, 0, 0.62, 0.62), -3.4, ngon(12, 0.18, 0, 0.62, 0.62), -1.9);
    m.sweep("casing", "x", ngon(12, 0.18, 0, -0.62, 0.62), 1.8, ngon(12, 0.18, 0, -0.62, 0.62), 3.3);
    m.sweep("casing", "x", ngon(12, 0.2, 0, 0, 0.66), -0.5, ngon(12, 0.2, 0, 0, 0.66), 0.15);
    c.box("casing", 0.95, 1.4, 0.5, 0.8, 0.4, 0.85);
    m.rod("steel", [-7.4, 0.62, 0], [7.4, 0.62, 0], 0.03, 6);
    m.rod("casing", [-10.7, 0.78, 0.55], [10.7, 0.78, 0.55], 0.028, 5);
    m.rod("steel", [1.07, 0.6, -1.14], [1.07, 0.6, 1.14], 0.02, 5);
  });
}

// --- the bogies -----------------------------------------------------------------------------------------------

/** A stepped leaf spring with its buckle, hung by a slanting link at either end, over the axle at x. */
function leafSpring(c: Wagon, s: number, x: number): void {
  const m = c.m;
  const leaves: Array<[number, number, number]> = [[0.57, 0.752, 0.782], [0.45, 0.72, 0.752], [0.33, 0.688, 0.72], [0.21, 0.656, 0.688]];
  for (const [half, y0, y1] of leaves) c.sideBox("leaf", s, x - half, x + half, y0, y1, 1.045, 1.135);
  c.sideBox("bogieLight", s, x - 0.06, x + 0.06, 0.6, 0.81, 1.03, 1.15);
  for (const k of [-1, 1]) {
    const [xa, xb] = [x + k * 0.565, x + k * 0.74];
    m.slab("bogieLight", [[xa - 0.03, 0.805, s * 1.158], [xa + 0.03, 0.805, s * 1.158], [xb + 0.03, 0.495, s * 1.158], [xb - 0.03, 0.495, s * 1.158]], [0, 0, -s * 0.026]);
    m.rod("axleCap", [xa, 0.778, s * 1.03], [xa, 0.778, s * 1.175], 0.026, 5);
    m.rod("axleCap", [xb, 0.523, s * 1.0], [xb, 0.523, s * 1.175], 0.03, 5);
  }
}

/** One side frame about the bogie's centre xc: the deep pressed plate, its horns, flanges, slots and axle boxes. */
function sideFrame(c: Wagon, s: number, xc: number): void {
  const m = c.m;
  const h = HABIS.wheelbase / 2;
  const ay = WAGON_WHEEL_R * Math.cos(Math.PI / 24);
  const at = (p: readonly Pt[], k = 1): Pt[] => p.map(([d, y]): Pt => [s * (xc + k * d), y]);
  m.scope("plate", () => {
    sidePlate(m, "bogie", s, at([[-1.88, 0.42], [-1.66, 0.24], [1.66, 0.24], [1.88, 0.42], [1.83, 0.62], [-1.83, 0.62]]), 0.96, 1.024);
    for (const k of [-1, 1]) {
      sidePlate(m, "bogie", s, at([[1.55, 0.61], [1.832, 0.61], [1.74, 0.8], [1.6, 0.8]], k), 0.963, 1.017);
      // the end's folded edge
      m.slab("bogieLight", [[xc + k * 1.66, 0.235, s * 0.93], [xc + k * 1.66, 0.235, s * 1.09], [xc + k * 1.9, 0.42, s * 1.09], [xc + k * 1.9, 0.42, s * 0.93]], [-k * 0.015, 0.02, 0]);
      m.slab("bogieLight", [[xc + k * 1.9, 0.42, s * 0.93], [xc + k * 1.9, 0.42, s * 1.09], [xc + k * 1.755, 0.8, s * 1.09], [xc + k * 1.755, 0.8, s * 0.93]], [-k * 0.025, 0, 0]);
    }
    // the seat of the bolster in the middle
    sidePlate(m, "bogie", s, at([[-0.17, 0.6], [0.17, 0.6], [0.26, 0.8], [-0.26, 0.8]]), 0.965, 1.05);
    sidePlate(m, "bogieLight", s, at([[-0.2, 0.27], [0.2, 0.27], [0.16, 0.56], [-0.16, 0.56]]), 1.0, 1.06);
  });
  m.scope("flanges", () => {
    c.sideBox("bogieLight", s, xc - 1.66, xc + 1.66, 0.222, 0.247, 0.93, 1.1);
    for (const k of [-1, 1]) c.sideBox("bogieLight", s, xc + k * 0.32, xc + k * 1.56, 0.6, 0.625, 0.95, 1.06);
  });
  m.scope("slots", () => {
    for (const k of [-1, 1]) for (const d of [-0.42, 0.42]) {
      const p: Pt[] = [[-0.05, 0.36], [0.05, 0.36], [0.065, 0.41], [0.065, 0.52], [0.05, 0.57], [-0.05, 0.57], [-0.065, 0.52], [-0.065, 0.41]];
      face(m, "bogieDark", at(p.map(([u, y]): Pt => [k * h + d + u, y])).map(([x, y]): Vec3 => [x, y, s * 1.028]), [0, 0, s]);
    }
  });
  for (const k of [-1, 1])
    m.scope("axle box", () => {
      const x = xc + k * h;
      c.sideBox("bogie", s, x - 0.17, x + 0.17, 0.29, 0.6, 0.86, 1.09);
      for (const d of [-0.2, 0.2]) c.sideBox("bogieLight", s, x + d - 0.025, x + d + 0.025, 0.25, 0.61, 0.95, 1.12);
      m.sweep("axleCap", "z", ngon(12, 0.15, 0, x, ay), s * 1.09, ngon(12, 0.14, 0, x, ay), s * 1.17);
      m.sweep("axleCap", "z", ngon(8, 0.1, 0, x, ay), s * 1.168, ngon(8, 0.085, 0, x, ay), s * 1.205);
      leafSpring(c, s, x);
    });
}

/** The bogie of the photographs: pressed side frames, leaf springs on links, headstocks and clasp brakes. */
function habisBogie(c: Wagon, xc: number): void {
  const m = c.m;
  const r = WAGON_WHEEL_R;
  const h = HABIS.wheelbase / 2;
  m.bogie(() => {
    for (const k of [-1, 1]) m.scope("wheelset", () => c.wheelset(xc + k * h, r));
    for (const s of [1, -1]) m.scope(`${sideName(s)} frame`, () => sideFrame(c, s, xc));
    m.scope("transoms", () => {
      c.box("bogie", xc - 0.24, xc + 0.24, 0.5, 0.79, -0.965, 0.965);
      m.prism("under", ngon(12, 0.22, 0, xc, 0), 0.79, 0.89);
      for (const s of [-1, 1]) c.sideBox("under", s, xc - 0.12, xc + 0.12, 0.79, 0.88, 0.68, 0.94);
      for (const k of [-1, 1]) c.box("bogie", xc + k * 1.7, xc + k * 1.8, 0.3, 0.42, -0.965, 0.965);
    });
    m.scope("brakes", () => {
      for (const k of [-1, 1])
        for (const d of [-1, 1]) {
          const x = xc + k * h + d * (r + 0.055);
          c.box("under", x - 0.022, x + 0.022, 0.38, 0.45, -0.67, 0.67);
          for (const s of [-1, 1]) {
            c.sideBox("under", s, x - 0.035, x + 0.035, 0.3, 0.6, 0.67, 0.8);
          }
        }
    });
  });
}

// --- the paint ---------------------------------------------------------------------------------------------------

/** The slab-serif letters of the name plate: strokes [u0, v0, u1, v1] in the letter's box and their weight, m. */
type Stroke = [number, number, number, number, number];
const [THICK, THIN] = [0.125, 0.062];
const SERIF: Record<string, Stroke[]> = {
  T: [[0.5, 0.05, 0.5, 0.95, THICK], [0.08, 0.92, 0.92, 0.92, THIN], [0.07, 0.72, 0.07, 0.95, THIN], [0.93, 0.72, 0.93, 0.95, THIN], [0.3, 0.07, 0.7, 0.07, THIN]],
  R: [[0.27, 0.05, 0.27, 0.95, THICK], [0.05, 0.93, 0.62, 0.93, THIN], [0.62, 0.92, 0.78, 0.83, THIN], [0.79, 0.85, 0.79, 0.62, THICK], [0.78, 0.62, 0.62, 0.5, THIN], [0.62, 0.49, 0.27, 0.49, THIN], [0.55, 0.48, 0.8, 0.07, THICK], [0.05, 0.07, 0.48, 0.07, THIN], [0.7, 0.07, 0.99, 0.07, THIN]],
  A: [[0.5, 0.97, 0.18, 0.07, THIN], [0.5, 0.93, 0.8, 0.07, THICK], [0.3, 0.34, 0.7, 0.34, THIN], [0.0, 0.07, 0.36, 0.07, THIN], [0.6, 0.07, 1.0, 0.07, THIN], [0.36, 0.93, 0.55, 0.93, THIN]],
  N: [[0.2, 0.05, 0.2, 0.95, THIN], [0.22, 0.92, 0.8, 0.08, THICK], [0.82, 0.05, 0.82, 0.95, THIN], [0.0, 0.93, 0.3, 0.93, THIN], [0.64, 0.93, 1.0, 0.93, THIN], [0.02, 0.07, 0.38, 0.07, THIN]],
  S: [[0.8, 0.68, 0.8, 0.96, THIN], [0.79, 0.78, 0.66, 0.93, THIN], [0.68, 0.93, 0.4, 0.95, THIN], [0.42, 0.96, 0.25, 0.82, 0.075], [0.25, 0.86, 0.27, 0.6, 0.09], [0.25, 0.64, 0.52, 0.49, 0.1], [0.48, 0.51, 0.76, 0.36, 0.1], [0.74, 0.4, 0.76, 0.15, 0.09], [0.76, 0.18, 0.58, 0.05, 0.075], [0.6, 0.06, 0.32, 0.06, THIN], [0.34, 0.06, 0.2, 0.22, THIN], [0.2, 0.04, 0.2, 0.32, THIN]],
  W: [[0.13, 0.93, 0.32, 0.07, THICK], [0.32, 0.07, 0.5, 0.86, THIN], [0.48, 0.9, 0.68, 0.07, THICK], [0.68, 0.07, 0.88, 0.93, THIN], [0.0, 0.93, 0.28, 0.93, THIN], [0.36, 0.93, 0.6, 0.93, THIN], [0.74, 0.93, 1.02, 0.93, THIN]],
  // the round of G and O is the ring below
  G: [[0.8, 0.68, 0.8, 0.95, THIN], [0.8, 0.07, 0.8, 0.42, THICK], [0.58, 0.42, 1.0, 0.42, THIN]],
  O: [],
};

/** The round letters' ring, heavy at the sides: its angles from the middle's right, radians. */
const ROUND: Record<string, Pt> = { O: [0, 2 * Math.PI], G: [0.85, 5.35] };

/** TRANSWAGGON on side s at |z| = z between the reader's r0 and r1, feet at y, h tall: one sheet of ink. */
function serifName(m: MeshBuilder, s: number, z: number, r0: number, r1: number, y: number, h: number): void {
  const word = "TRANSWAGGON";
  const gap = 0.035;
  const pitch = (r1 - r0 + gap) / word.length;
  const w = pitch - gap;
  const pts: Vec3[] = [];
  for (let i = 0; i < word.length; i++) {
    const round = ROUND[word[i]!];
    if (round !== undefined)
      for (let k = 0; k < 14; k++) {
        const at = (j: number, inner: number): Vec3 => {
          const a = round[0] + ((round[1] - round[0]) * j) / 14;
          return [s * (r0 + (i + 0.5) * pitch - gap / 2 + Math.cos(a) * (0.46 * w - inner * THICK)), y + 0.5 * h + Math.sin(a) * (0.5 * h - inner * THIN), s * z];
        };
        pts.push(at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 0), at(k + 1, 1), at(k, 1));
      }
    for (const [u0, v0, u1, v1, t] of SERIF[word[i]!]!) {
      const [ax, ay, bx, by] = [r0 + i * pitch + u0 * w, y + v0 * h, r0 + i * pitch + u1 * w, y + v1 * h];
      const l = Math.hypot(bx - ax, by - ay);
      const [nx, ny] = [(-(by - ay) / l) * (t / 2), ((bx - ax) / l) * (t / 2)];
      const P = (px: number, py: number): Vec3 => [s * px, py, s * z];
      pts.push(P(ax + nx, ay + ny), P(ax - nx, ay - ny), P(bx - nx, by - ny), P(ax + nx, ay + ny), P(bx - nx, by - ny), P(bx + nx, by + ny));
    }
  }
  m.facets("ink", pts, [0, 0, s]);
}

/** Small lettering on side s at |z| = z from the reader's r, foot at y, h tall. */
function text(m: MeshBuilder, mat: string, s: number, z: number, r: number, y: number, h: number, str: string, w = 0.56): void {
  m.facets(mat, strokeText(str, s * r, y, h, h * w, h * 0.14, s < 0, h * 0.13).map(([u, v]): Vec3 => [u, v, s * z]), [0, 0, s]);
}

/** Painted lines on side s: [r0, y0, r1, y1], each upright or level, `t` wide. */
function lines(m: MeshBuilder, mat: string, s: number, z: number, segs: Array<[number, number, number, number]>, t: number): void {
  for (const [a, b, c, d] of segs) {
    const [r0, r1, y0, y1] = [Math.min(a, c) - t / 2, Math.max(a, c) + t / 2, Math.min(b, d) - t / 2, Math.max(b, d) + t / 2];
    face(m, mat, [[s * r0, y0, s * z], [s * r1, y0, s * z], [s * r1, y1, s * z], [s * r0, y1, s * z]], [0, 0, s]);
  }
}

const frameLines = (a: number, y0: number, b: number, y1: number): Array<[number, number, number, number]> => [[a, y0, b, y0], [b, y0, b, y1], [b, y1, a, y1], [a, y1, a, y0]];

/** The plate, boards and notices of side s, as on the Kecskemet wagon. */
function markings(c: Wagon, s: number): void {
  const m = c.m;
  const Z = HABIS.face + 0.004;
  const board = (mat: string, r0: number, r1: number, y0: number, y1: number, z = Z) => c.sideBox(mat, s, s * r0, s * r1, y0, y1, 1.446, z);
  m.scope("name plate", () => {
    board("plate", -3.415, 3.415, 1.95, 2.6);
    // the posts show through the paint
    for (let k = 1; k < PANELS; k++) {
      const r = -3.42 + k * 0.855;
      lines(m, "plateShade", s, Z + 0.002, [[r - 0.04, 1.96, r - 0.04, 2.59], [r + 0.04, 1.96, r + 0.04, 2.59]], 0.014);
    }
    serifName(m, s, Z + 0.005, -3.21, 3.14, 2.09, 0.33);
  });
  m.scope("label board", () => {
    board("label", -10.86, -10.14, 1.57, 3.05);
    board("label", -10.15, -9.99, 2.65, 3.05, Z - 0.001);
    const I = Z + 0.003;
    // the load table, then speed, loading length, length over buffers, tare and volume
    lines(m, "ink", s, I, [...frameLines(-10.8, 2.7, -10.22, 2.79), [-10.72, 2.88, -10.22, 2.88], [-10.72, 2.79, -10.72, 2.88], [-10.555, 2.7, -10.555, 2.88], [-10.39, 2.7, -10.39, 2.88], [-10.22, 2.79, -10.22, 2.88]], 0.01);
    ["A", "B", "C"].forEach((t, k) => text(m, "ink", s, I, -10.66 + k * 0.165, 2.81, 0.05, t));
    ["37", "45", "53"].forEach((t, k) => text(m, "ink", s, I, -10.68 + k * 0.165, 2.72, 0.05, t));
    lines(m, "ink", s, I, frameLines(-10.68, 2.47, -10.38, 2.56), 0.01);
    text(m, "ink", s, I, -10.61, 2.49, 0.05, "61.0");
    text(m, "ink", s, I, -10.64, 2.31, 0.055, "- 21 M -");
    text(m, "ink", s, I, -10.7, 2.15, 0.055, "- 23.2 M -");
    lines(m, "ink", s, I, frameLines(-10.7, 1.96, -10.32, 2.05), 0.01);
    text(m, "ink", s, I, -10.67, 1.98, 0.05, "26700KG");
    lines(m, "ink", s, I, [...frameLines(-10.7, 1.65, -10.42, 1.74), [-10.62, 1.83, -10.34, 1.83], [-10.34, 1.74, -10.34, 1.83]], 0.01);
    text(m, "ink", s, I, -10.67, 1.67, 0.05, "163 M");
  });
  m.scope("number board", () => {
    board("label", -10.01, -9.28, 1.39, 2.42, Z + 0.004);
    const I = Z + 0.007;
    const [code, country, type, serial] = FREIGHT_NUMBERS.habis.number.split(" ") as [string, string, string, string];
    m.scope("running number", () => {
      const rows: Array<[string, number]> = [[`${code} RIV`, 2.24], [`${country} H-MAVC`, 2.08], [`${type} ${serial}`, 1.89], ["Habis", 1.72]];
      for (const [t, y] of rows) text(m, "ink", s, I, -9.94, y, 0.088, t, Math.min(0.56, (0.62 / 0.088 / strokeWidth(t, 1, 0.25))));
    });
    c.sideBox("notice", s, s * -9.9, s * -9.38, 1.52, 1.61, Z, Z + 0.006);
    text(m, "ink", s, I + 0.002, -9.86, 1.54, 0.05, "REV 08");
  });
  m.scope("notices", () => {
    board("label", -8.99, -8.69, 1.47, 1.68, HABIS.panel + 0.006);
    face(m, "signRed", [[s * -8.72, 1.49, s * (HABIS.panel + 0.008)], [s * -8.72, 1.62, s * (HABIS.panel + 0.008)], [s * -8.86, 1.49, s * (HABIS.panel + 0.008)]], [0, 0, s]);
    board("notice", -7.42, -6.72, 1.44, 1.72, HABIS.panel + 0.006);
    for (const y of [1.62, 1.55]) lines(m, "ink", s, HABIS.panel + 0.009, [[-7.32, y, -6.82, y]], 0.02);
    board("label", 6.18, 6.36, 1.34, 1.52, HABIS.panel + 0.006);
    board("notice", 9.24, 9.94, 1.47, 1.78, HABIS.panel + 0.006);
    board("label", 9.24, 9.94, 1.38, 1.465, HABIS.panel + 0.006);
    // the red-framed strip along the foot of the middle wall
    board("signRed", -0.76, 0.72, 1.18, 1.265);
    c.sideBox("label", s, s * -0.7, s * 0.66, 1.2, 1.245, Z, Z + 0.003);
  });
  m.scope("hump sign", () => {
    board("notice", -0.82, -0.12, 1.4, 1.87, HABIS.panel + 0.012);
    const z = HABIS.panel + 0.015;
    const disc = (q: number, w: number): Vec3[] => Array.from({ length: 14 }, (_, i): Vec3 => [s * -0.47 + q * Math.cos((i * Math.PI) / 7), 1.635 + q * Math.sin((i * Math.PI) / 7), s * w]);
    face(m, "signRed", disc(0.17, z), [0, 0, s]);
    face(m, "notice", disc(0.135, z + 0.002), [0, 0, s]);
    face(m, "ink", [[s * -0.56, 1.6, s * (z + 0.004)], [s * -0.38, 1.6, s * (z + 0.004)], [s * -0.42, 1.67, s * (z + 0.004)], [s * -0.52, 1.67, s * (z + 0.004)]], [0, 0, s]);
    m.facets("signRed", [[s * -0.58, 1.73, s * (z + 0.006)], [s * -0.56, 1.75, s * (z + 0.006)], [s * -0.36, 1.54, s * (z + 0.006)], [s * -0.58, 1.73, s * (z + 0.006)], [s * -0.36, 1.54, s * (z + 0.006)], [s * -0.38, 1.52, s * (z + 0.006)]], [0, 0, s]);
  });
}

// --- the wagon ------------------------------------------------------------------------------------------------------

/** The Habis sliding-wall wagon with three walls a side (vlakosimdb n_habis_tw1, n_habis_tw2). */
export function habisSlidingWallWagon(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(HABIS_PARAMS, params);
  const c = new Wagon({ ...PALETTE, ...LIVERIES[livery!]! }, 0);
  const m = c.m;
  m.scope("body", () => {
    WALLS.forEach((w, i) => m.scope(`wall ${i + 1}`, () => {
      m.scope("panels", () => wallShell(c, w));
      for (const s of [1, -1]) m.scope(sideName(s), () => wallFrame(c, s, s > 0 ? w : WALLS[2 - i]!));
    }));
    m.scope("roof", () => {
      WALLS.forEach((w, i) => m.scope(`sheet ${i + 1}`, () => roofShell(m, w)));
      m.scope("overhang", () => { for (const e of [-1, 1]) for (const s of [1, -1]) roofStrip(m, "roof", s, e * HABIS.recess, e * HABIS.end, 0, 0, 0.045); });
      m.scope("ribs", () => { for (const s of [1, -1]) for (const w of WALLS) roofRibs(m, s, w); });
    });
    m.scope("ridge", () => ridgeCover(c));
    for (const s of [1, -1])
      m.scope(sideName(s), () => {
        for (const k of [-1, 1]) m.scope(`joint ${k < 0 ? 1 : 2}`, () => joint(c, s, k));
        markings(c, s);
      });
    for (const e of [-1, 1]) m.scope(`${endName(e)} frame`, () => wagonEnd(c, e));
  });
  m.scope("underframe", () => {
    for (const s of [1, -1])
      m.scope(sideName(s), () => {
        m.scope("running rail", () => runningRail(c, s));
        m.scope("sill", () => sill(c, s));
      });
    middleGear(c);
  });
  for (const e of [-1, 1]) m.scope(endName(e), () => drawGear(c, e));
  m.scope("running gear", () => { HABIS.pivots.forEach((x, k) => m.scope(`bogie ${k + 1}`, () => habisBogie(c, x))); });
  return m;
}

/** The Habis from afar (lodSteam.ts): the three walls under their folded roof and ridge cover, name plate, sill, bogies. */
export function habisSlidingWallWagonLod(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(HABIS_PARAMS, params);
  const hw: Array<readonly [number, number]> = [[0.94, HABIS.face], [3.29, HABIS.face], [3.71, 1.29], [4.045, 0.66]];
  const side: Array<[number, number, string]> = [[0.94, HABIS.foot, "frame"], [HABIS.foot, HABIS.lintel, "wall"], [HABIS.lintel, 4.045, "roof"]];
  const joints = (m: MeshBuilder) => {
    for (const s of [1, -1])
      for (const x of [-HABIS.joint, HABIS.joint]) face(m, "shade", [[x - 0.09, HABIS.foot, s * 1.492], [x + 0.09, HABIS.foot, s * 1.492], [x + 0.09, 3.28, s * 1.492], [x - 0.09, 3.28, s * 1.492]], [0, 0, s]);
  };
  const plate = { u: [-3.42, 3.42] as const, y: [1.95, 2.6] as const, mat: "plate", sides: [1, -1], optional: 30 };
  return freightWagonLod({
    palette: { ...WAGON_PALETTE, ...PALETTE, ...LIVERIES[livery!]! },
    shells: [wagonBox(0, -HABIS.end, HABIS.end, hw, side, { end: [[0.94, 4.045, "end"]], roof: "roof", sideWindows: [plate] })],
    parts: [
      roofBoxPart(0, "cover", -11.27, 11.27, 0.68, 0.26, 4.05, 4.33, 40),
      { draw: (m) => m.scope("joints", () => joints(m)) },
      platesPart(0, "frame", [[-7.18, 0.94], [-5.53, 0.41], [5.53, 0.41], [7.18, 0.94]], 1.17),
      wagonBogies(0, HABIS.pivots.map((x): readonly [number, number] => [x, HABIS.wheelbase]), 0.8),
    ],
  });
}
