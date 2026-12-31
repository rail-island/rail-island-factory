// The cab end of the Budd RDC (usBuddRdc.ts; docs/models/us-transit.md): the three flat faces - two panels
// swept back to the sides and the door set deep between them - the header with the headlights under their
// brow, the smooth dome over it, the apron, and the lettering of the two cars drawn.
//
// c is metres in from the coupling plane, z the model's (+z right), y over the rail. Measured on the works
// drawing of the CB class (48.8 px/m: end view, both side ends, plan) and checked on Reading 9163 (314 px/m
// on the panel at the photographer's right) and Boston and Maine 6211 (471 px/m on the enlarged panel).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { line } from "./emdF7Nose.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { box, discOn, field, grab, laid, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";

/** Half the length over the couplers (85 ft). */
export const RDC_HALF = 12.954;
/** Half width of the plain side, the eave, the roof's own points [z, y] up to the crown. */
export const SIDE = 1.495;
export const EAVE = 3.35;
export const ROOF: Pt[] = [[SIDE, EAVE], [1.46, 3.46], [1.37, 3.59], [1.15, 3.755], [0.82, 3.88], [0.42, 3.955], [0, 3.98]];
/** The dome's rear edge, where the ribbed roof starts. */
export const DOME = 1.46;
/** The end panel's foot, the end door's sill, the opening's head and half width, the leaf's place. */
const FOOT = 1.07, SILL = 1.3, HEAD = 3.21, DOOR = 0.43, LEAF = 0.47;
/** The front plane at the door posts; the panels sweep back `SWEEP` a metre from there to the corner. */
const FACE = 0.19, SWEEP = 0.127;
/** The corner in plan [z, c] from the panel to the side. */
const CORNER: Pt[] = [[DOOR, FACE], [1.3, 0.3], [1.4, 0.335], [1.465, 0.4], [SIDE, 0.5]];
/** The header's upper edge over the plan's points, and the dome's front edge with as many points as the roof: [z, y, c]. */
const EDGE: ReadonlyArray<readonly [number, number, number]> = [[SIDE, EAVE, 0.5], [1.465, 3.4, 0.4], [1.4, 3.43, 0.335], [1.3, 3.462, 0.3], [0.88, 3.572, 0.247], [DOOR, 3.69, FACE], [0, 3.69, FACE]];
/** The end windows and the door's: z, sill and head. */
const PANE: Pt = [0.635, 1.235], PANE_Y: Pt = [2.37, 3.01], DOOR_PANE = 0.24;

/** The car an end belongs to: its number, its marks. */
export type RdcRoad = "reading" | "bm";

/** The upright panel on side s of end e, in (z, y). */
const panel = (e: number, s: number): Flat => {
  const l = Math.hypot(1, SWEEP);
  return { o: [e * (RDC_HALF - FACE + SWEEP * DOOR), 0, 0], u: [-e * SWEEP * s, 0, 1], v: [0, 1, 0], n: [e / l, 0, (SWEEP * s) / l] };
};
/** A plane across the end at c. */
const across = (e: number, c: number): Flat => ({ o: [e * (RDC_HALF - c), 0, 0], u: [0, 0, 1], v: [0, 1, 0], n: [e, 0, 0] });

/** A convex face through `pts` looking along `n`. */
export function facing(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, n);
}
/** A skin through rows of as many points each, every quad turned away from the point `inside(row)`. */
export function skin(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly Vec3[]>, inside: (row: number) => Vec3): void {
  for (let r = 0; r + 1 < rows.length; r++)
    for (let k = 0; k + 1 < rows[r]!.length; k++) {
      const a = rows[r]![k]!, b = rows[r]![k + 1]!, c = rows[r + 1]![k + 1]!, d = rows[r + 1]![k]!, o = inside(r);
      m.facets(mat, [a, b, c, a, c, d], [(a[0] + c[0]) / 2 - o[0], (a[1] + c[1]) / 2 - o[1], (a[2] + c[2]) / 2 - o[2]]);
    }
}

function walls(m: MeshBuilder, e: number, road: RdcRoad): void {
  const X = (c: number) => e * (RDC_HALF - c);
  for (const s of [1, -1]) {
    const foot = CORNER.map((p): Vec3 => [X(p[1]), FOOT, s * p[0]]);
    const top = [5, 3, 2, 1, 0].map((k): Vec3 => { const q = EDGE[k]!; return [X(q[2]), q[1], s * q[0]]; });
    for (let i = 0; i + 1 < foot.length; i++) {
      const a = CORNER[i]!, b = CORNER[i + 1]!;
      facing(m, "rdcEnd", [foot[i]!, foot[i + 1]!, top[i + 1]!, top[i]!], [e * (b[0] - a[0]), 0, s * (b[1] - a[1])]);
    }
    // the lower lip closed underneath, the jamb of the recess
    facing(m, "rdcSeam", [...foot, [X(0.5), FOOT, s * DOOR]], [0, -1, 0]);
    facing(m, "rdcJamb", [[X(FACE), FOOT, s * DOOR], [X(LEAF), FOOT, s * DOOR], [X(LEAF), HEAD, s * DOOR], [X(FACE), HEAD, s * DOOR]], [0, 0, -s]);
    // the seams: the gutter under the header, the panel's inner edge
    const f = panel(e, s);
    lineOn(m, "rdcSeam", f, [[s * DOOR, 3.285], [s * 1.3, 3.285]], 0.012, 0.004);
    lineOn(m, "rdcTrim", f, [[s * (DOOR + 0.012), FOOT + 0.005], [s * (DOOR + 0.012), 3.275]], 0.022, 0.006);
  }
  const f = across(e, FACE);
  field(m, "rdcEnd", f, box(-DOOR, DOOR, HEAD, EDGE[6]![1]));
  lineOn(m, "rdcSeam", f, [[-DOOR, 3.285], [DOOR, 3.285]], 0.012, 0.004);
  facing(m, "rdcSeam", [[X(FACE), HEAD, -DOOR], [X(LEAF), HEAD, -DOOR], [X(LEAF), HEAD, DOOR], [X(FACE), HEAD, DOOR]], [0, -1, 0]);
  m.scope("end door", () => {
    const d = across(e, LEAF);
    field(m, "rdcLeaf", d, box(-DOOR, DOOR, SILL - 0.05, HEAD));
    lineOn(m, "rdcSeam", d, [[-0.37, SILL], [-0.37, 3.13], [0.37, 3.13], [0.37, SILL]], 0.014, 0.004);
    field(m, "rubber", d, rounded(box(-DOOR_PANE - 0.03, DOOR_PANE + 0.03, PANE_Y[0] - 0.03, PANE_Y[1] + 0.03), 0.11), 0.008);
    field(m, "cabGlass", d, rounded(box(-DOOR_PANE, DOOR_PANE, PANE_Y[0], PANE_Y[1]), 0.085), 0.012);
    m.rod("rdcTrim", on(d, -e * 0.02, 1.5, 0.02), on(d, -e * 0.12, 1.4, 0.05), 0.016, 5);
    // the grab iron on one jamb, as each car's photograph shows it
    const g = road === "bm" ? -e : e;
    grab(m, "rdcRail", [X(0.33), 2.36, g * DOOR], [X(0.33), 2.98, g * DOOR], [0, 0, -g], 0.06, 0.014);
    if (road === "reading") {
      // the plate under the window
      plateOn(m, "rdcPlate", d, box(-0.27, 0.27, 1.97, 2.27), 0, 0.012);
    } else {
      // the safety chains across the opening
      for (const y of [2.2, 1.94]) {
        const link = (i: number): Vec3 => { const t = i / 6; return [X(0.27), y - 0.64 * t * (1 - t), -DOOR + 0.86 * t]; };
        for (let i = 0; i < 6; i++) m.rod("rdcChain", link(i), link(i + 1), 0.011, 4, false);
      }
    }
    block(m, "rdcTread", ...span(e, 0.1, LEAF), SILL - 0.03, SILL, -0.42, 0.42);
  });
}
/** The model x span between two depths at end e. */
const span = (e: number, c0: number, c1: number): [number, number] => (e > 0 ? [RDC_HALF - c1, RDC_HALF - c0] : [-RDC_HALF + c0, -RDC_HALF + c1]);

/** The dome: from the header's edge up and back into the roof, steep at first. */
function dome(m: MeshBuilder, e: number): void {
  const rows: Vec3[][] = [];
  for (const t of [0, 0.05, 0.13, 0.25, 0.42, 0.68, 1]) {
    const g = 1 - (1 - t) ** 2.6, half = ROOF.map((r, k): Vec3 => {
      const q = EDGE[k]!;
      return [e * (RDC_HALF - (q[2] + (DOME - q[2]) * t)), q[1] + (r[1] - q[1]) * g, q[0] + (r[0] - q[0]) * g];
    });
    rows.push([...half, ...half.slice(0, 6).reverse().map((p): Vec3 => [p[0], p[1], -p[2]])]);
  }
  skin(m, "rdcDome", rows, () => [e * (RDC_HALF - 1.6), 2.6, 0]);
}

function lamps(m: MeshBuilder, e: number): void {
  const f = across(e, FACE);
  m.scope("headlight", () => {
    plateOn(m, "rdcBezel", f, rounded(box(-0.235, 0.235, 3.375, 3.615), 0.08), -0.02, 0.022);
    for (const z of [-0.105, 0.105]) discOn(m, "lampHead", f, z, 3.495, 0.088, 0.02, 0.036, 12);
  });
  // the brow: a channel standing off the header, level over the lamps and falling to either side
  m.scope("brow", () => {
    for (const q of line([[-0.61, 3.44], [-0.33, 3.655], [0.33, 3.655], [0.61, 3.44]], 0.05)) m.slab("rdcBrow", q.map((p) => on(f, p[0], p[1], 0.075)), [-e * 0.1, 0, 0]);
  });
  for (const s of [1, -1]) m.scope("class lamp", () => {
    const p = panel(e, s);
    // a 0.12 m lens in a 0.145 m bright ring (9163 at 473 px/m, 6211 at 576 px/m)
    discOn(m, "rdcRail", p, s * 1.11, 3.16, 0.073, -0.01, 0.024, 10);
    discOn(m, "rdcLens", p, s * 1.11, 3.16, 0.06, 0.024, 0.036, 10);
  });
}

function windows(m: MeshBuilder, e: number): void {
  for (const s of [1, -1]) {
    const f = panel(e, s), a = Math.min(s * PANE[0], s * PANE[1]), b = Math.max(s * PANE[0], s * PANE[1]);
    field(m, "rubber", f, rounded(box(a - 0.03, b + 0.03, PANE_Y[0] - 0.03, PANE_Y[1] + 0.03), 0.12), 0.008);
    field(m, "cabGlass", f, rounded(box(a, b, PANE_Y[0], PANE_Y[1]), 0.095), 0.012);
    // the wiper hangs from over the pane, its foot toward the photographer's right
    const z = s * 0.935 + e * 0.06;
    m.rod("rdcWiper", on(f, z, 3.12, 0.04), on(f, z - e * 0.17, 2.75, 0.03), 0.012, 4);
    m.rod("rdcBezel", on(f, z - e * 0.12, 2.93, 0.022), on(f, z - e * 0.2, 2.52, 0.022), 0.009, 4);
    plateOn(m, "rdcWiper", f, box(z - 0.035, z + 0.035, 3.09, 3.15), 0, 0.03);
  }
}

/** Below the end wall: the sill plate, the coupler in its carrier, the apron's two halves, the hoses. */
function below(m: MeshBuilder, e: number): void {
  block(m, "rdcSill", ...span(e, 0.08, 0.186), 1.1, 1.272, -0.45, 0.45);
  block(m, "rdcUnder", ...span(e, 0.46, 0.545), 0.62, 1.06, -1.4, 1.4);
  m.scope("coupler", () => {
    for (const s of [1, -1]) block(m, "rdcSill", ...span(e, 0.24, 0.6), 0.6, 1.098, ...side(s, 0.29, 0.42));
    block(m, "rdcSill", ...span(e, 0.23, 0.6), 0.56, 0.66, -0.43, 0.43);
    block(m, "knuckle", ...span(e, 0.26, 0.8), 0.78, 0.97, -0.13, 0.13);
    // the head and its knuckle in plan [c, z], z to the photographer's right
    const head: Pt[] = [[0.3, -0.13], [0.2, -0.22], [0.03, -0.2], [0.09, -0.02], [0.09, 0.12], [0.2, 0.2], [0.3, 0.13]];
    const knuckle: Pt[] = [[0.12, 0.02], [0, 0.05], [0, 0.15], [0.07, 0.24], [0.2, 0.2]];
    const ring = (q: readonly Pt[]): Pt[] => q.map((p): Pt => [e * (RDC_HALF - p[0]), -e * p[1]]);
    solid(m, "knuckle", ring(head), 0.7, 1.03);
    solid(m, "rdcKnuckle", ring(knuckle), 0.74, 1.0);
    // the uncoupling lever, hung from the end wall's lip
    m.rod("rdcRail", [e * (RDC_HALF - 0.2), 1.01, -e * 0.2], [e * (RDC_HALF - 0.2), 1.01, -e * 1.12], 0.013, 5);
    m.rod("rdcRail", [e * (RDC_HALF - 0.2), 1.01, -e * 1.11], [e * (RDC_HALF - 0.2), 0.8, -e * 1.16], 0.013, 5);
    for (const z of [0.5, 1.05]) m.rod("rdcRail", [e * (RDC_HALF - 0.2), 1.01, -e * z], [e * (RDC_HALF - 0.32), 1.09, -e * z], 0.011, 4);
  });
  m.scope("apron", () => {
    for (const s of [1, -1]) {
      const q: Pt[] = [[0.47, FOOT - 0.005], [1.46, FOOT - 0.005], [1.44, 0.72], [1.33, 0.36], [1.0, 0.36], [0.52, 0.86]];
      m.slab("rdcApron", q.map((p): Vec3 => [e * (RDC_HALF - 0.345), p[1], s * p[0]]), [-e * 0.03, 0, 0]);
      // the angle stiffening its lower edge
      block(m, "rdcApron", ...span(e, 0.375, 0.45), 0.36, 0.385, ...side(s, 1.0, 1.32));
      // the grab iron at the panel's foot, the socket of the control cable, the air hoses
      grab(m, "rdcRail", [e * (RDC_HALF - 0.28), 1.12, s * 0.98], [e * (RDC_HALF - 0.3), 1.12, s * 1.28], [e, 0, 0], 0.07, 0.011);
      block(m, "rdcBezel", ...span(e, 0.24, 0.36), 0.93, 1.03, ...side(s, 0.56, 0.68));
      m.rod("rubber", [e * (RDC_HALF - 0.28), 0.93, s * 0.5], [e * (RDC_HALF - 0.18), 0.62, s * 0.5], 0.026, 6);
      m.rod("rubber", [e * (RDC_HALF - 0.18), 0.62, s * 0.5], [e * (RDC_HALF - 0.12), 0.4, s * 0.36], 0.026, 6);
    }
  });
}
/** An upright prism over a ring [x, z], closed below as well. */
export function solid(m: MeshBuilder, mat: string, ring: Pt[], y0: number, y1: number): void {
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!; a += p[0] * q[1] - p[1] * q[0]; }
  const r = a > 0 ? [...ring].reverse() : ring;
  m.prism(mat, r, y0, y1);
  m.cap(mat, r, y0, false);
}

// --- lettering ---------------------------------------------------------------------------------

/** The wide Roman capitals and figures of the period, in a unit box: `T` thick strokes, `t` hairlines. */
type Stroke = readonly [kind: "T" | "t", path: Pt[]];
const V = (x: number, y0 = 0, y1 = 1): Stroke[] => [["T", [[x, y0], [x, y1]]], ["t", [[x - 0.15, y0], [x + 0.15, y0]]], ["t", [[x - 0.15, y1], [x + 0.15, y1]]]];
const O_LEFT: Stroke = ["T", [[0.38, 0.99], [0.12, 0.76], [0.12, 0.24], [0.38, 0.01]]], O_RIGHT: Stroke = ["T", [[0.62, 0.99], [0.88, 0.76], [0.88, 0.24], [0.62, 0.01]]];
const O_TOP: Stroke = ["t", [[0.36, 1], [0.64, 1]]], O_FOOT: Stroke = ["t", [[0.36, 0], [0.64, 0]]];
const bowl = (y0: number, y1: number): Stroke[] => [["t", [[0.24, y1], [0.62, y1]]], ["T", [[0.6, y1 - 0.01], [0.82, y1 - 0.12], [0.82, y0 + 0.12], [0.6, y0 + 0.01]]], ["t", [[0.24, y0], [0.62, y0]]]];
const NINE: Stroke[] = [["t", [[0.36, 1], [0.64, 1]]], ["T", [[0.38, 0.99], [0.14, 0.86], [0.14, 0.62], [0.38, 0.48]]], ["t", [[0.36, 0.47], [0.76, 0.5]]], ["T", [[0.62, 0.99], [0.86, 0.78], [0.84, 0.34], [0.58, 0.02]]], ["t", [[0.6, 0.01], [0.3, 0], [0.14, 0.17]]]];
const ROMAN = new Map<string, Stroke[]>([
  ["A", [["t", [[0.14, 0], [0.48, 1]]], ["T", [[0.48, 1], [0.86, 0]]], ["t", [[0.27, 0.34], [0.7, 0.34]]], ["t", [[0, 0], [0.28, 0]]], ["t", [[0.7, 0], [1, 0]]]]],
  ["B", [...V(0.2), ...bowl(0.52, 1), ...bowl(0, 0.52).slice(1)]],
  ["C", [O_LEFT, O_TOP, O_FOOT, ["t", [[0.62, 1], [0.88, 0.86], [0.88, 0.7]]], ["t", [[0.62, 0], [0.9, 0.2]]]]],
  ["D", [...V(0.2), ["t", [[0.24, 1], [0.6, 1]]], ["T", [[0.58, 0.99], [0.88, 0.76], [0.88, 0.24], [0.58, 0.01]]], ["t", [[0.24, 0], [0.6, 0]]]]],
  ["E", [...V(0.2), ["t", [[0.35, 1], [0.9, 1], [0.9, 0.76]]], ["t", [[0.24, 0.52], [0.7, 0.52]]], ["t", [[0.35, 0], [0.92, 0], [0.92, 0.26]]]]],
  ["G", [O_LEFT, O_TOP, O_FOOT, ["t", [[0.62, 1], [0.86, 0.86], [0.86, 0.72]]], ["T", [[0.84, 0], [0.84, 0.42]]], ["t", [[0.62, 0], [0.8, 0.06]]], ["t", [[0.66, 0.42], [1, 0.42]]]]],
  ["I", V(0.5)],
  ["M", [["t", [[0.14, 0], [0.14, 1]]], ["T", [[0.16, 1], [0.48, 0.05]]], ["t", [[0.5, 0.05], [0.82, 1]]], ...V(0.86), ["t", [[0, 0], [0.28, 0]]]]],
  ["N", [["t", [[0.16, 0], [0.16, 1]]], ["T", [[0.18, 1], [0.8, 0]]], ["t", [[0.84, 0], [0.84, 1]]], ["t", [[0, 0], [0.32, 0]]], ["t", [[0.68, 1], [1, 1]]]]],
  ["O", [O_LEFT, O_RIGHT, O_TOP, O_FOOT]],
  ["P", [...V(0.2), ...bowl(0.46, 1)]],
  ["R", [...V(0.2), ...bowl(0.5, 1), ["T", [[0.52, 0.49], [0.88, 0]]]]],
  ["S", [["T", [[0.18, 0.76], [0.3, 0.6], [0.7, 0.42], [0.84, 0.25]]], ["t", [[0.84, 0.76], [0.66, 0.98], [0.34, 1], [0.18, 0.8]]], ["t", [[0.16, 0.24], [0.34, 0.02], [0.66, 0], [0.84, 0.2]]]]],
  ["T", [...V(0.5).slice(0, 2), ["t", [[0.06, 0.76], [0.06, 1], [0.94, 1], [0.94, 0.76]]]]],
  ["Y", [["T", [[0.12, 1], [0.5, 0.46]]], ["t", [[0.5, 0.46], [0.86, 1]]], ["T", [[0.5, 0], [0.5, 0.46]]], ["t", [[0.35, 0], [0.65, 0]]], ["t", [[0, 1], [0.28, 1]]], ["t", [[0.74, 1], [1, 1]]]]],
  ["1", [...V(0.5).slice(0, 2), ["t", [[0.26, 0.82], [0.5, 1]]]]],
  ["3", [["t", [[0.16, 0.8], [0.34, 1], [0.62, 1]]], ["T", [[0.6, 0.99], [0.82, 0.86], [0.82, 0.66], [0.54, 0.53]]], ["T", [[0.54, 0.52], [0.88, 0.38], [0.88, 0.16], [0.6, 0.01]]], ["t", [[0.62, 0], [0.3, 0], [0.12, 0.2]]]]],
  ["6", NINE.map((q): Stroke => [q[0], q[1].map((p): Pt => [1 - p[0], 1 - p[1]])])],
  ["9", NINE],
]);
/** Roman lettering on a flat, centred at a, foot at b, read along `dir`: letters w by h, `pitch` apart, a space as wide. */
export function roman(m: MeshBuilder, mat: string, f: Flat, text: string, a: number, dir: number, b: number, h: number, w: number, pitch: number): void {
  for (let i = 0; i < text.length; i++) {
    const g = ROMAN.get(text.charAt(i));
    if (!g) continue;
    const u0 = a + dir * ((i - (text.length - 1) / 2) * pitch - w / 2);
    for (const q of g) for (const poly of line(q[1].map((p): Pt => [u0 + dir * p[0] * w, b + p[1] * h]), q[0] === "T" ? h * 0.2 : h * 0.09)) field(m, mat, f, poly, q[0] === "T" ? 0.006 : 0.008);
  }
}
/** Plain narrow figures or letters on a flat, centred at a, foot at b, read along `dir`. */
export function plain(m: MeshBuilder, mat: string, f: Flat, text: string, a: number, dir: number, b: number, h: number, w: number, gap: number, weight: number, p = 0.006): void {
  laid(m, mat, f, strokeText(text, -strokeWidth(text, w, gap) / 2, b, h, w, gap, false, weight).map((q): Pt => [a + dir * q[0], q[1]]), p);
}

/** The B and M interlaced, as convex pieces about the middle, in metres (6211's end at 471 px/m): the upright B, then the M lying across it. */
const B_PIECES: Pt[][] = [
  box(-0.248, 0, 0.43, 0.518), box(-0.248, 0, -0.527, -0.439), box(-0.115, -0.022, -0.439, 0.43),
  ...line([[0, 0.474], [0.05, 0.474], [0.079, 0.44], [0.079, 0.07], [0.04, 0.02], [-0.03, 0.01]], 0.088),
  ...line([[-0.03, -0.02], [0.04, -0.03], [0.079, -0.08], [0.079, -0.449], [0.05, -0.483], [0, -0.483]], 0.088),
];
const M_PIECES: Pt[][] = [
  box(-0.505, -0.19, 0.042, 0.133), box(-0.505, -0.1, -0.133, -0.042), box(-0.312, -0.248, -0.042, 0.042),
  ...line([[-0.216, 0.09], [-0.005, -0.088], [0.232, 0.09]], 0.088), box(0.235, 0.505, 0.042, 0.133), box(0.255, 0.32, -0.042, 0.042), box(0.12, 0.505, -0.133, -0.042),
];
/** Every point of a convex piece moved out by `r` from its middle's axes: the outline under it. */
const grown = (q: readonly Pt[], r: number): Pt[] => {
  const cx = q.reduce((t, p) => t + p[0], 0) / q.length, cy = q.reduce((t, p) => t + p[1], 0) / q.length;
  return q.map((p): Pt => [p[0] + r * Math.sign(p[0] - cx), p[1] + r * Math.sign(p[1] - cy)]);
};
/** The Boston and Maine's mark on a flat, its middle at (a, b), read along `dir`, scaled ku by kv. */
export function bmMark(m: MeshBuilder, f: Flat, a: number, dir: number, b: number, mats: readonly [string, string, string], ku = 1, kv = 1): void {
  const put = (mat: string, qs: readonly Pt[][], p: number, r: number) => {
    qs.forEach((q, i) => field(m, mat, f, (r > 0 ? grown(q, r) : q).map((t): Pt => [a + dir * t[0] * ku, b + t[1] * kv]), p + i * 0.0004));
  };
  put(mats[0], B_PIECES, 0.004, 0);
  put(mats[1], M_PIECES, 0.0105, 0.013);
  put(mats[2], M_PIECES, 0.015, 0);
}

function marks(m: MeshBuilder, e: number, road: RdcRoad): void {
  // the photographer's right is -z at the +X end
  const right = panel(e, -e), left = panel(e, e);
  if (road === "reading") {
    roman(m, "rdcInk", right, "9163", -e * 0.945, -e, 1.99, 0.14, 0.135, 0.172);
    const d = (k: number): Pt[] => [[e * 0.945 - 0.27 * k, 1.8], [e * 0.945, 1.8 - 0.19 * k], [e * 0.945 + 0.27 * k, 1.8], [e * 0.945, 1.8 + 0.19 * k]];
    plateOn(m, "rdcInk", left, d(1), 0, 0.012);
    lineOn(m, "rdcWhite", left, d(0.88), 0.012, 0.016, true);
    plain(m, "rdcWhite", left, "Reading", e * 0.945, -e, 1.815, 0.07, 0.034, 0.012, 0.011, 0.016);
    plain(m, "rdcWhite", left, "Lines", e * 0.945, -e, 1.72, 0.07, 0.034, 0.012, 0.011, 0.016);
  } else {
    for (const f of [[left, e], [right, -e]] as const) bmMark(m, f[0], f[1] * 0.888, -e, 1.695, ["rdcBlue", "rdcInk", "rdcWhite"], 0.88);
    plain(m, "rdcInk", right, "6211", -e * 0.545, -e, 3.09, 0.108, 0.034, 0.012, 0.014);
  }
}

/** The whole end e (+1 the +X one) of the car of `road`. */
export function drawRdcEnd(m: MeshBuilder, e: number, road: RdcRoad): void {
  m.scope("walls", () => walls(m, e, road));
  m.scope("dome", () => dome(m, e));
  m.scope("end windows", () => windows(m, e));
  m.scope("lamps", () => lamps(m, e));
  m.scope("marks", () => marks(m, e, road));
  m.scope("under the end", () => below(m, e));
}
