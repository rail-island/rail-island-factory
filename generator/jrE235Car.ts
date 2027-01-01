// The cars of JR East's E235 series behind their driving ends (jrE235Nose.ts): the sides and doors, the
// roof with its air conditioner, the underfloor cases and the DT80 / TR264 bogies, measured with cameras
// fitted to Kuha E235-1, Kuha E234-1, Moha E235-1 and the F-12 set, the bogies on side-on photographs
// (assets/jr-e235/SOURCES.md). d runs behind the face of an end car and behind the front end wall of an
// intermediate car; the bodies are 19.57 and 19.5 m long.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { openable, plugMove } from "./doors.ts";
import { type At, bars, fan, letters, moved, rect, rounded, signs } from "./jnr103Nose.ts";
import { between, BODY, JOIN, ROOF, skinZ, type Sub } from "./jrE235Nose.ts";

export const lengthOf = (end: boolean): number => (end ? 19.57 : 19.5);
/** The doors' middles, 4.82 m apart, the cab car's first one drawn back 1.2 m; a doorway's half width. */
export const doorsOf = (end: boolean): readonly number[] => (end ? [3.8, 7.41, 12.23, 17.05] : [2.52, 7.34, 12.16, 16.98]);
export const HALF_DOOR = 0.66;
/** Sill and head of the doors; of their windows; of the side windows. */
export const DOOR_Y: readonly [number, number, number, number] = [1.13, 2.97, 1.93, 2.855];
export const PANE_Y: Pt = [1.905, 2.86];
/** The side windows' corner radius. */
export const PANE_R = 0.17;
export const windowsOf = (end: boolean): readonly Pt[] => (end ? [[5.33, 6.05], [8.86, 10.84], [13.68, 15.66], [18.6, 19.31]] : [[0.27, 0.98], [3.95, 5.93], [8.76, 10.74], [13.58, 15.56], [18.52, 19.23]]);
export const TRUCKS: Pt = [2.98, 16.78];
export const MID_TRUCKS: Pt = [2.85, 16.65];

// ---------------------------------------------------------------------------
// drawing on the sides, the pieces below the waist following their curve

const KINKS: readonly number[] = [BODY.B - 0.2, BODY.A, BODY.Y, 9];
function pieces(p: readonly Pt[]): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < KINKS.length; i++) { const q = between(p, KINKS[i]!, KINKS[i + 1]!); if (q.length > 2 && Math.max(...q.map((a) => a[1])) - Math.min(...q.map((a) => a[1])) > 1e-6) out.push(q); }
  return out;
}
/** A convex polygon [d, y] laid on side s, `proud` off the skin. */
function onSide(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number): void {
  for (const q of pieces(p)) m.facets(mat, fan(q).map((a): Vec3 => [X(a[0]), a[1], s * (skinZ(a[1]) + proud)]), [0, 0, s]);
}
/** The same as a plate t thick. */
function slabOn(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number, t: number): void {
  for (const q of pieces(p)) m.slab(mat, q.map((a): Vec3 => [X(a[0]), a[1], s * (skinZ(a[1]) + proud)]), [0, 0, -s * t]);
}
/** Triangles [d, y], each within one stretch of the side. */
const inkOn = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((a): Vec3 => [X(a[0]), a[1], s * (skinZ(a[1]) + proud)]), [0, 0, s]);
/** Characters [u, v] read from the left on side s. */
const read = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void => inkOn(m, X, s, mat, tris.map((p): Pt => [d - s * p[0], y + p[1]]), proud);

/** The JR emblem's strokes, 0.38 m wide. */
const EMBLEM: ReadonlyArray<readonly Pt[]> = [
  [[-0.19, 0.022], [-0.11, 0.022], [-0.07, 0.035], [-0.05, 0.07], [-0.05, 0.2]],
  [[0.012, 0], [0.012, 0.178], [0.12, 0.178], [0.155, 0.16], [0.155, 0.115], [0.12, 0.092], [0.035, 0.092]], [[0.085, 0.092], [0.17, 0.006]],
];

function crewDoor(m: MeshBuilder, X: At, s: number): void {
  const [a, b, y0, y1] = [1.52, 2.22, 1.12, 2.965], w = 0.02;
  m.scope("crew door", () => {
    onSide(m, X, s, "steelDark", rect(a, b, y0, y1), 0.003);
    for (const r of [rect(a, a + w, y0, y1), rect(b - w, b, y0, y1), rect(a + w, b - w, y1 - w, y1)]) onSide(m, X, s, "seam", r, 0.007);
    // the grooves the leaf's edge shows inside its frame, the bright sill
    for (const d of [a + 0.06, b - 0.06]) onSide(m, X, s, "seam", rect(d - 0.005, d + 0.005, y0, y1 - w), 0.007);
    slabOn(m, X, s, "silver", rect(a - 0.02, b + 0.02, y0 - 0.03, y0), 0.014, 0.014);
    onSide(m, X, s, "silver", rounded(1.6, 1.99, 2.075, 2.855, 0.06, 2), 0.008);
    onSide(m, X, s, "glass", rounded(1.622, 1.968, 2.097, 2.833, 0.045, 2), 0.012);
    onSide(m, X, s, "black", rect(1.64, 1.95, 2.72, 2.8), 0.016);
    // the lock with its handle toward the front, the louvre at the foot
    slabOn(m, X, s, "silver", rect(2.0, 2.05, 1.72, 1.86), 0.014, 0.012);
    m.rod("silver", [X(2.03), 1.8, s * (skinZ(1.8) + 0.016)], [X(1.9), 1.8, s * (skinZ(1.8) + 0.016)], 0.011, 5);
    onSide(m, X, s, "silver", rect(1.72, 2.0, 1.17, 1.29), 0.007);
    for (const y of [1.187, 1.217, 1.247]) onSide(m, X, s, "seam", rect(1.74, 1.98, y, y + 0.014), 0.011);
    // the hand rails either side
    for (const d of [a - 0.05, b + 0.05]) {
      const at = (y: number, q: number): Vec3 => [X(d), y, s * (skinZ(y) + q)], hs = [1.33, 1.85, 2.4];
      for (let i = 0; i < 2; i++) m.rod("silver", at(hs[i]!, 0.013), at(hs[i + 1]!, 0.013), 0.01, 5);
    }
  });
}

function sideOf(m: MeshBuilder, X: At, s: number, end: boolean, sub: Sub): void {
  const L = lengthOf(end), doors = doorsOf(end), from = end ? JOIN + 0.01 : 0.02;
  m.scope("gutter", () => {
    slabOn(m, X, s, "gutter", rect(from, L - 0.02, 3.29, 3.325), 0.014, 0.014);
    onSide(m, X, s, "seam", rect(from, L - 0.02, 3.278, 3.29), 0.004);
  });
  // the doorways break the seams and the stripes
  const gaps: Pt[] = [...(end ? [[1.42, 2.32] as Pt] : []), ...doors.map((c): Pt => [c - 0.74, c + 0.74])];
  const runs = (start: number): Pt[] => { const out: Pt[] = []; let a = start; for (const g of gaps) { if (g[0] > a + 0.02) out.push([a, g[0]]); a = Math.max(a, g[1]); } out.push([a, L - 0.02]); return out; };
  m.scope("seams", () => {
    for (const r of runs(from)) {
      onSide(m, X, s, "seamLight", rect(r[0], r[1], 1.826, 1.838), 0.004);
      onSide(m, X, s, "seamLight", rect(r[0], r[1], 3.035, 3.047), 0.004);
    }
    onSide(m, X, s, "sillBand", rect(from, L - 0.02, 0.94, 1.0), 0.004);
  });
  if (sub === "s1000") m.scope("stripes", () => {
    // blue over cream under the eaves from the crew door back, cream over blue below the windows
    onSide(m, X, s, "blue", rect(end ? 1.66 : 0.02, L - 0.02, 3.165, 3.278), 0.0035);
    onSide(m, X, s, "cream", rect(end ? 1.66 : 0.02, L - 0.02, 3.047, 3.165), 0.0035);
    for (const r of runs(end ? 2.47 : 0.02)) {
      onSide(m, X, s, "cream", rect(r[0], r[1], 1.64, 1.775), 0.0035);
      onSide(m, X, s, "blue", rect(r[0], r[1], 1.505, 1.64), 0.0035);
    }
  });
  else m.scope("door panels", () => { for (const c of doors) onSide(m, X, s, "green", rect(c - 0.645, c + 0.645, 3.045, 3.275), 0.0035); });
  m.scope("sashes", () => {
    for (const w of windowsOf(end)) {
      const [a, b] = [w[0], w[1]], wide = b - a > 1.2;
      // the kit's corners are two chords; fill them out to the round
      for (const q of [[a, b, PANE_Y[0], PANE_Y[1], PANE_R, 0.006], [a + 0.04, b - 0.04, PANE_Y[0] + 0.04, PANE_Y[1] - 0.04, PANE_R - 0.03, 0.012]] as ReadonlyArray<readonly [number, number, number, number, number, number]>) {
        const fine = rounded(q[0], q[1], q[2], q[3], q[4], 4), fill: Pt[] = [];
        for (let i = 0; i < 4; i++) for (const k of [0, 2]) fill.push(fine[i * 5 + k]!, fine[i * 5 + k + 1]!, fine[i * 5 + k + 2]!);
        inkOn(m, X, s, q[5] < 0.01 ? "rubberEdge" : "glass", fill, q[5]);
      }
      // the bright sill in the opening's foot; a fixed pane beside one that opens
      onSide(m, X, s, "silver", rect(a + 0.12, b - 0.12, PANE_Y[0] + 0.012, PANE_Y[0] + 0.034), 0.016);
      if (wide) { const c = s > 0 ? b - 0.7 : a + 0.7; slabOn(m, X, s, "rubberEdge", rect(c - 0.02, c + 0.02, PANE_Y[0] + 0.036, PANE_Y[1] - 0.03), 0.018, 0.006); }
    }
  });
  m.scope("marks", () => {
    const text: Pt[] = end
      ? sub === "s0" ? [...moved(signs(["ku", "ha"], 0.085, 0.07, 0.078, 0.012), -0.27, 0), ...moved(letters("E235-1", 0.095, 0.052, 0.015, 0.0135), 0.04, 0)]
        : [...moved(signs(["ku", "ha"], 0.085, 0.07, 0.078, 0.012), -0.37, 0), ...moved(letters("E234-1012", 0.095, 0.052, 0.015, 0.0135), 0.04, 0)]
      : sub === "s0" ? [...moved(signs(["mo", "ha"], 0.085, 0.07, 0.078, 0.012), -0.27, 0), ...moved(letters("E235-1", 0.095, 0.052, 0.015, 0.0135), 0.04, 0)]
        : [...moved(signs(["mo", "ha"], 0.085, 0.07, 0.078, 0.012), -0.23, 0), ...moved(letters("E235", 0.095, 0.052, 0.015, 0.0135), 0.02, 0)];
    read(m, X, s, "ink", text, end ? 9.92 : 9.72, 1.19);
    // the lit sign over the middle window and the small louvres beside it
    const at = end ? 9.9 : 9.68;
    slabOn(m, X, s, "black", rounded(at - 0.285, at + 0.285, 3.025, 3.185, 0.02, 1), 0.012, 0.012);
    read(m, X, s, "ledWhite", sub === "s0" ? [...moved(signs(["yama", "te", "sen"], 0.075, 0.07, 0.085, 0.0095), -0.12, 0), ...moved(letters("LINE", 0.05, 0.028, 0.01, 0.007), 0.13, 0.01)] : letters("Yokosuka Line", 0.058, 0.026, 0.0095, 0.0075), at, 3.07, 0.016);
    for (const w of windowsOf(end)) {
      const c = (w[0] + w[1]) / 2 + (w[1] - w[0] > 1.2 ? 0.66 : 0);
      slabOn(m, X, s, "silver", rect(c - 0.1, c + 0.1, 2.93, 3.01), 0.01, 0.01);
      for (const y of [2.948, 2.98]) onSide(m, X, s, "seam", rect(c - 0.085, c + 0.085, y, y + 0.012), 0.014);
    }
    // the door lamps
    for (const c of doors.slice(1, 2)) slabOn(m, X, s, "sideLamp", rect(c + 0.86, c + 0.92, 3.08, 3.15), 0.016, 0.016);
  });
  if (!end) return;
  m.scope("emblem", () => read(m, X, s, "emblem", bars(EMBLEM, 0.046), 0.84, 3.055));
  m.scope("cab window", () => {
    onSide(m, X, s, "rubberEdge", rounded(0.56, 1.37, 2.36, 2.96, 0.1, 3), 0.004);
    onSide(m, X, s, "glass", rounded(0.59, 1.34, 2.39, 2.93, 0.08, 3), 0.009);
    onSide(m, X, s, "black", rect(s > 0 ? 0.955 : 0.965, s > 0 ? 0.985 : 0.995, 2.39, 2.93), 0.013);
  });
  crewDoor(m, X, s);
}

/** The kit's `drawDoor`: two leaves standing 3 cm inside the skin in a steel frame with round upper corners, sliding apart. */
export function doorE235(m: MeshBuilder, X: At, s: number, d0: number, d1: number, sub: Sub): boolean {
  const [y0, y1, g0, g1] = [DOOR_Y[0], DOOR_Y[1], DOOR_Y[2], DOOR_Y[3]], k = 0.03, c = (d0 + d1) / 2, leaf = sub === "s0" ? "green" : "steelLeaf";
  m.scope("frame", () => {
    for (const r of [rect(d0 - 0.045, d0 + k, y0, y1 - 0.1), rect(d1 - k, d1 + 0.045, y0, y1 - 0.1), rect(d0 + 0.1, d1 - 0.1, y1 - k, y1 + 0.045)]) onSide(m, X, s, "doorFrame", r, 0.005);
    for (const e of [-1, 1]) {
      // the round corner: an outer arc and the opening's own
      const x = e < 0 ? d0 : d1, out: Pt[] = [], inn: Pt[] = [];
      for (let i = 0; i <= 3; i++) { const t = (i / 3) * (Math.PI / 2); out.push([x + e * (0.045 - 0.145 + 0.145 * Math.cos(t)), y1 - 0.1 + 0.145 * Math.sin(t)]); inn.push([x - e * (k + 0.07 - 0.07 * Math.cos(t)), y1 - 0.1 + 0.07 * Math.sin(t)]); }
      const tris: Pt[] = [];
      for (let i = 0; i < 3; i++) tris.push(inn[i]!, out[i]!, out[i + 1]!, inn[i]!, out[i + 1]!, inn[i + 1]!);
      // the sides run up to the arcs, the head across to them
      inkOn(m, X, s, "doorFrame", tris, 0.005);
      const In = (d: number, y: number, q: number): Vec3 => [X(d), y, s * (skinZ(y) + q)], d = x - e * k, ys = [y0, BODY.Y, y1 - k];
      for (let i = 0; i < 2; i++) m.facets("doorFrame", [In(d, ys[i]!, 0.005), In(d, ys[i + 1]!, 0.005), In(d, ys[i + 1]!, -0.077), In(d, ys[i]!, 0.005), In(d, ys[i + 1]!, -0.077), In(d, ys[i]!, -0.077)], [X(c) - X(d), 0, 0]);
    }
    const Z = s * (BODY.W + 0.005), R = s * (BODY.W - 0.077);
    m.facets("doorFrame", [[X(d0 + k), y1 - k, Z], [X(d1 - k), y1 - k, Z], [X(d1 - k), y1 - k, R], [X(d0 + k), y1 - k, Z], [X(d1 - k), y1 - k, R], [X(d0 + k), y1 - k, R]], [0, -1, 0]);
    slabOn(m, X, s, "silver", rect(d0 - 0.045, d1 + 0.045, y0 - 0.035, y0), 0.014, 0.07);
    slabOn(m, X, s, "silver", rect(d0 + k, d1 - k, y0, y0 + k), 0.002, 0.08);
    // the passengers' button beside the door (the 1000 subseries)
    if (sub === "s1000") slabOn(m, X, s, "button", rounded(d0 - 0.17, d0 - 0.1, 1.99, 2.09, 0.03, 2), 0.012, 0.012);
  });
  for (const e of [-1, 1]) openable(m, (mm, o) => mm.moved(plugMove(o, s, X(c + e * HALF_DOOR) - X(c)), () => {
    const a = e < 0 ? d0 + k : c, b = e < 0 ? c : d1 - k, skin = -0.03;
    mm.scope("leaf", () => {
      slabOn(mm, X, s, leaf, rect(a, b, y0 + k, y1 - k), skin, 0.025);
      // the rubber where the leaves meet, the shade of the frame, the finger plate
      onSide(mm, X, s, "black", e < 0 ? rect(c - 0.014, c, y0 + k, y1 - k) : rect(c, c + 0.014, y0 + k, y1 - k), skin + 0.004);
      onSide(mm, X, s, "seam", e < 0 ? rect(a, a + 0.016, y0 + k, y1 - k) : rect(b - 0.016, b, y0 + k, y1 - k), skin + 0.004);
      onSide(mm, X, s, "black", rect(c + e * 0.062 - 0.01, c + e * 0.062 + 0.01, 1.22, 1.3), skin + 0.004);
    });
    mm.scope("glass", () => {
      const u = c + e * 0.29, w = 0.2;
      onSide(mm, X, s, "rubberEdge", rounded(u - w, u + w, g0, g1, 0.05, 2), skin + 0.005);
      onSide(mm, X, s, "glass", rounded(u - w + 0.018, u + w - 0.018, g0 + 0.018, g1 - 0.018, 0.035, 2), skin + 0.01);
    });
  }));
  return true;
}

// ---------------------------------------------------------------------------
// the roof

/** The roof's height at a half width. */
function roofY(z: number): number {
  const p: Pt[] = [[BODY.W, BODY.S], ...ROOF, [0, BODY.C]];
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; if (z >= b[0]) return b[1] + ((a[1] - b[1]) * (z - b[0])) / (a[0] - b[0]); }
  return BODY.C;
}

/** The air conditioner: [the dome's tip, where its fan housing meets the slatted casing, the casing's far end]. */
export const AIRCON = { end: [7.75, 8.7, 12.5], middle: [11.7, 10.8, 6.95] } as const;
/** The casing's half section: an upright side, then a low arch. */
const ARCH: readonly Pt[] = [[1.12, 3.5], [1.12, 3.765], [0.95, 3.84], [0.66, 3.925], [0.33, 3.975], [0, 3.99]];

function aircon(m: MeshBuilder, X: At, end: boolean): void {
  const [tip, mid, tail] = end ? AIRCON.end : AIRCON.middle, e = Math.sign(tail - mid);
  interface Hoop { d: number; p: readonly Pt[] }
  const skin = (mat: (k: number) => string, a: Hoop, b: Hoop): void => {
    for (const s of [1, -1]) for (let k = 0; k + 1 < a.p.length; k++) {
      const V = (h: Hoop, i: number): Vec3 => [X(h.d), h.p[i]![1], s * h.p[i]![0]], q = a.p[k]!, r = a.p[k + 1]!;
      const way: Vec3 = [X(a.p[2]![1] < b.p[2]![1] ? a.d : b.d) - X(a.p[2]![1] < b.p[2]![1] ? b.d : a.d), q[0] - r[0] + 0.05, s * (r[1] - q[1])];
      if (a.p[2]![1] === b.p[2]![1]) way[0] = 0; else way[0] = Math.sign(way[0]) * 0.3;
      m.facets(mat(k), [V(a, k), V(a, k + 1), V(b, k + 1), V(a, k), V(b, k + 1), V(b, k)], way);
    }
  };
  m.scope("air conditioner", () => {
    m.scope("casing", () => {
      // its far end slopes down over the last half metre
      const far: readonly Pt[] = ARCH.map((p): Pt => [p[0] * 0.985, Math.min(p[1], 3.64 + (p[1] - 3.64) * 0.35)]);
      const hoops: Hoop[] = [{ d: mid, p: ARCH }, { d: tail - e * 0.45, p: ARCH }, { d: tail - e * 0.1, p: ARCH.map((p): Pt => [p[0], Math.min(p[1], 3.66 + (p[1] - 3.66) * 0.68)]) }, { d: tail, p: far }];
      for (let i = 0; i + 1 < hoops.length; i++) skin((k) => (k === 0 ? "hoodSide" : "hood"), hoops[i]!, hoops[i + 1]!);
      const face: Pt[] = [...far, ...far.slice(0, -1).reverse().map((p): Pt => [-p[0], p[1]])];
      m.facets("hoodSide", fan(face).map((p): Vec3 => [X(tail), p[1], p[0]]), [X(tail) - X(mid), 0, 0]);
      for (const s of [1, -1]) {
        // perforated panels low on the side, the seams between its lids
        for (let i = 0; i < 5; i++) {
          const d = mid + e * (0.35 + i * 0.68), w = i === 1 ? 0.2 : 0.3;
          for (const y of [3.585, 3.63, 3.675]) m.facets("grille", fan(rect(d - w, d + w, y, y + 0.024)).map((p): Vec3 => [X(p[0]), p[1], s * (ARCH[0]![0] + 0.004)]), [0, 0, s]);
        }
        // slanting louvres over the condenser, lying on the arch
        const at = (u: number): number => { for (let k = 1; k + 1 < ARCH.length; k++) if (u >= ARCH[k + 1]![0]) { const a = ARCH[k]!, b = ARCH[k + 1]!; return b[1] + ((a[1] - b[1]) * (u - b[0])) / (a[0] - b[0]); } return 3.99; };
        for (let i = 0; i < 6; i++) {
          const d = mid + e * (1.2 + i * 0.34), us = [0.9, 0.66, 0.33, 0.14];
          for (let k = 0; k + 1 < us.length; k++) {
            const P = (u: number, q: number): Vec3 => [X(d + e * (q + (0.9 - u) * -0.35)), at(u) + 0.005, s * u];
            m.facets("louvre", [P(us[k]!, 0), P(us[k + 1]!, 0), P(us[k + 1]!, 0.2), P(us[k]!, 0), P(us[k + 1]!, 0.2), P(us[k]!, 0.2)], [0, 1, 0]);
          }
        }
        for (const q of [0.95, 1.95, 2.95]) m.facets("seam", fan(rect(mid + e * q - 0.006, mid + e * q + 0.006, 3.53, 3.76)).map((p): Vec3 => [X(p[0]), p[1], s * (ARCH[0]![0] + 0.006)]), [0, 0, s]);
      }
    });
    m.scope("fan housing", () => {
      // the round dome toward the car's end
      const n = 6, hoops: Hoop[] = [];
      for (let i = 0; i <= n; i++) {
        const t = Math.sin((i / n) * (Math.PI / 2)), h = Math.sqrt(Math.max(0, 1 - t ** 2.1)), w = 1 - 0.42 * t ** 3.5;
        hoops.push({ d: mid + (tip - mid) * t, p: ARCH.map((p): Pt => { const z = p[0] * w * 1.005, f = Math.min(roofY(z), 3.5); return [z, f + (p[1] + 0.02 * (1 - p[0] / 1.12) - 3.5) * h + (i === n ? 0.02 * (p[1] - 3.5) : 0)]; }) });
      }
      for (let i = 0; i + 1 < hoops.length; i++) skin(() => "hoodDome", hoops[i]!, hoops[i + 1]!);
      // the step where the housing stands over the casing
      const big = hoops[0]!.p;
      for (const s of [1, -1]) m.facets("seam", big.slice(0, -1).flatMap((_, k): Vec3[] => { const V = (p: Pt): Vec3 => [X(mid), p[1], s * p[0]]; return [V(big[k]!), V(big[k + 1]!), V(ARCH[k + 1]!), V(big[k]!), V(ARCH[k + 1]!), V(ARCH[k]!)]; }), [X(tail) - X(mid), 0, 0]);
    });
  });
}

function roof(m: MeshBuilder, X: At, end: boolean): void {
  aircon(m, X, end);
  const cone = (d: number, z: number, r: number, y: number, h: number): void => { const at = (q: number): Ring => ngon(10, q, 0, X(d), z); m.loft("aerial", at(r), y, at(r * 0.62), y + h); };
  m.scope("aerials", () => {
    if (end) {
      // the radio's cone on its plate, the whistle's pot, a smaller cone behind the crew door
      m.prism("plinth", [[X(1.75), -0.85], [X(1.75), 0.05], [X(0.85), 0.05], [X(0.85), -0.85]].map((p): [number, number] => [p[0]!, p[1]!]), 3.57, 3.665);
      cone(1.3, -0.39, 0.085, 3.665, 0.28);
      const at = (q: number): Ring => ngon(10, q, 0, X(1.03), 0.61);
      m.prism("aerial", at(0.05), 3.55, 3.72); m.cap("plinth", at(0.085), 3.72, false); m.prism("plinth", at(0.085), 3.72, 3.79); m.prism("aerial", at(0.055), 3.79, 3.88);
      cone(3.68, 0, 0.075, 3.6, 0.24); cone(4.5, -0.3, 0.07, 3.6, 0.22);
    } else { cone(5.2, 0, 0.07, 3.6, 0.2); }
  });
  m.scope("roof seams", () => {
    // the ribs along the eaves, broken by the air conditioner's drip tray
    for (const s of [1, -1]) for (const z of [0.66, 1.24]) m.rod("plinth", [X(end ? JOIN + 0.02 : 0.05), roofY(z), s * z], [X(lengthOf(end) - 0.05), roofY(z), s * z], 0.011, 4);
  });
}

/** The motor car's roof gear beside the pantograph: the breaker's box, the arrester, and the main cables down to the end. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  block(m, "hoodSide", x - 1.55, x - 1.0, C - 0.03, C + 0.24, -0.28, 0.28);
  m.prism("insulatorGrey", ngon(8, 0.06, 0, x - 0.78, 0.5), C - 0.05, C + 0.3);
  for (const s of [1, -1]) {
    m.rod("roofPipe", [x + 1.3, C + 0.02, s * 0.95], [x - 0.5, C + 0.02, s * 0.95], 0.032, 6);
    m.rod("roofPipe", [x - 0.5, C + 0.02, s * 0.95], [x - 2.75, C + 0.02, s * 0.95], 0.032, 6);
    for (const d of [1.1, 0.2, -0.8, -1.7, -2.5]) block(m, "plinth", x + d - 0.04, x + d + 0.04, C - 0.12, C + 0.01, ...side(s, 0.9, 1.0));
  }
  m.rod("roofPipe", [x - 0.78, C + 0.24, 0.5], [x - 0.3, C + 0.2, 0.3], 0.016, 5);
}

// ---------------------------------------------------------------------------
// below the floor

const FLOOR = BODY.B - 0.005;

/** An underfloor case on side s with its lids, latches and lifting eyes. */
function kase(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, lids: number, z = 1.26): void {
  const y1 = 0.84;
  block(m, mat, X(d1), X(d0), y0, y1, ...side(s, 0.2, z));
  const w = (d1 - d0) / lids;
  for (let i = 0; i < lids; i++) {
    const a = d0 + i * w + 0.03, b = a + w - 0.06;
    m.facets("black", bars([[[a, y0 + 0.03], [b, y0 + 0.03], [b, y1 - 0.04], [a, y1 - 0.04], [a, y0 + 0.03]]], 0.012).map((p): Vec3 => [X(p[0]), p[1], s * (z + 0.004)]), [0, 0, s]);
    for (const q of [0.2, 0.8]) block(m, "latch", X(a + (b - a) * q + 0.03), X(a + (b - a) * q - 0.03), y0 + 0.06, y0 + 0.11, ...side(s, z, z + 0.018));
  }
}

function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const L = lengthOf(end);
  // the cross bearers that close the floor over the bogies and between the cases
  block(m, "under", X(L - 0.12), X(end ? JOIN + 0.22 : 0.12), 0.84, FLOOR, -1.3, 1.3);
  block(m, "under", X(14.6), X(4.9), 0.5, 0.85, -0.6, 0.6);
  for (const s of [1, -1]) m.scope(s > 0 ? "right cases" : "left cases", () => {
    if (end) {
      // the static inverter's long case amidships, the radio's and the air reservoir's round it
      kase(m, X, s, "caseDark", 4.85, 5.35, 0.45, 1, 1.2);
      kase(m, X, s, "caseDark", 5.84, 6.5, 0.4, 1);
      kase(m, X, s, "case", 7.1, 11.75, 0.24, 5);
      kase(m, X, s, "caseDark", 13.02, 14.3, 0.25, 2);
      m.rod("case", [X(12.05), 0.62, s * 1.02], [X(12.75), 0.62, s * 1.02], 0.17, 10);
    } else {
      kase(m, X, s, "caseDark", 13.0, 13.6, 0.26, 1);
      kase(m, X, s, "caseDark", 11.78, 12.6, 0.24, 2);
      // the two light grey boxes of the motor cars, their lids sloping
      kase(m, X, s, "caseLight", 10.94, 11.56, 0.38, 1);
      kase(m, X, s, "caseLight", 9.9, 10.52, 0.38, 1);
      kase(m, X, s, "case", 8.55, 9.5, 0.3, 1);
      m.rod("caseDark", [X(7.35), 0.62, s * 1.02], [X(8.15), 0.62, s * 1.02], 0.19, 10);
      kase(m, X, s, "caseDark", 6.45, 7.0, 0.34, 1);
      kase(m, X, s, "caseDark", 5.15, 5.75, 0.45, 1, 1.2);
    }
    // pipes along the sill between the cases
    m.rod("pipe", [X(5.0), 0.885, s * 1.31], [X(14.3), 0.885, s * 1.31], 0.018, 5);
  });
  m.scope("gangway doors", () => {
    // the door with its pane inside the gangway's frame; conduits down the wall beside it
    for (const e of end ? [-1] : [1, -1]) {
      const x = e > 0 ? X(0) : X(L), on = (q: number, z0: number, z1: number, y0: number, y1: number): Vec3[] => fan(rect(z0, z1, y0, y1)).map((p): Vec3 => [x + e * q, p[1], p[0]]);
      m.facets("caseDark", on(0.004, -0.495, 0.495, 1.16, 3.1), [e, 0, 0]);
      m.facets("steelLeaf", on(0.008, -0.4, 0.4, 1.2, 2.95), [e, 0, 0]);
      m.facets("glass", on(0.012, -0.28, 0.28, 1.7, 2.8), [e, 0, 0]);
      for (const s of [1, -1]) for (const z of [0.98, 1.08]) m.rod("hose", [x + e * 0.03, 1.3, s * z], [x + e * 0.03, 3.3, s * z], 0.022, 5);
    }
  });
  m.scope("jumper cables", () => {
    for (const e of end ? [-1] : [1, -1]) {
      const x0 = e > 0 ? X(0) : X(L), pts: ReadonlyArray<Pt> = [[-0.06, 0.86], [0.09, 0.68], [0.12, 0.52], [0.02, 0.45], [-0.16, 0.8]];
      for (const s of [1, -1]) {
        for (const z of [0.72, 0.84]) for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; m.rod("hose", [x0 + e * a[0], a[1], s * z], [x0 + e * b[0], b[1], s * z], 0.018, 4); }
        block(m, "underSteel", x0 + (e > 0 ? -0.3 : 0.05), x0 + (e > 0 ? -0.05 : 0.3), 0.7, 0.85, ...side(s, 0.66, 0.92));
      }
    }
  });
}

/** All a car carries besides the kit's own shell: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, sub: Sub): void {
  const X: At = (d) => XB(d - (end ? JOIN : 0));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideOf(m, X, s, end, sub));
  m.scope("roof", () => roof(m, X, end));
  m.scope("underfloor", () => underfloor(m, X, end));
}

// ---------------------------------------------------------------------------
// the bogies: bolsterless DT80 under the motor cars and TR264 under the trailers, one drawing. The welded
// frame dips to a housing under the air spring; an axle beam with a round rubber joint guides each box;
// the 1000 subseries has a yaw damper along the frame

export const WHEEL = 0.43;
export const WHEELBASE = 2.1;

export function drawBogie(m: MeshBuilder, xc: number, motor: boolean, sub: Sub): void {
  const N = 18, half = WHEELBASE / 2, r = WHEEL, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(ngon(12, r * 0.84, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 0.806]), [0, 0, s]);
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.8, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.12);
      // half the side frame from the middle out: low under the air spring, high over the axle box
      const top: readonly Pt[] = [[0, 0.685], [0.38, 0.7], [0.62, 0.765], [0.84, 0.8]];
      const low: readonly Pt[] = [[0, 0.44], [0.3, 0.45], [0.55, 0.53], [0.84, 0.62]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((_, i): [number, number] => { const q = p[e > 0 ? i : p.length - 1 - i]!; return [xc + e * q[0], q[1]]; });
        plate(m, "bogieFrame", at(top), at(low), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          // the spring's casing over the box, a window in its cheek
          const hood: Ring = [[x - 0.21, 0.6], [x + 0.21, 0.6], [x + 0.21, 0.815], [x + 0.17, 0.835], [x - 0.17, 0.835], [x - 0.21, 0.815]];
          extrude(m, "bogieLight", "z", hood, side(s, 0.88, 1.16));
          m.facets("springGap", fan(rect(x - 0.045, x + 0.045, 0.66, 0.78)).map((p): Vec3 => [p[0], p[1], s * 1.164]), [0, 0, s]);
          for (const y of [0.56, 0.587]) extrude(m, y < 0.57 ? "springGap" : "bogieLight", "z", [[x - 0.13, y - 0.012], [x + 0.13, y - 0.012], [x + 0.13, y + 0.014], [x - 0.13, y + 0.014]], side(s, 0.93, 1.13));
          extrude(m, "bogieLight", "z", ngon(10, 0.155, 0, x, ay), side(s, 0.86, 1.14));
          extrude(m, "boxCover", "z", ngon(12, 0.105, 0, x, ay), side(s, 1.14, 1.185));
          m.facets("springGap", fan(ngon(8, 0.045, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 1.189]), [0, 0, s]);
          // the axle beam in to its joint under the frame
          const beam: Ring = e > 0 ? [[x - 0.5, 0.375], [x - 0.1, 0.36], [x - 0.1, 0.52], [x - 0.5, 0.455]] : [[x + 0.1, 0.36], [x + 0.5, 0.375], [x + 0.5, 0.455], [x + 0.1, 0.52]];
          extrude(m, "bogieFrame", "z", beam, side(s, 0.95, 1.1));
          const j = x - e * 0.53;
          extrude(m, "bogieFrame", "z", [[j - 0.085, 0.33], [j + 0.085, 0.33], [j + 0.085, 0.55], [j - 0.085, 0.55]], side(s, 0.93, 1.115));
          extrude(m, "boxCover", "z", ngon(8, 0.05, 0, j, 0.415), side(s, 1.115, 1.14));
          // the lifting strap at the outer end, a pin at its foot
          const p = x + e * 0.255;
          block(m, "bogieFrame", p - 0.03, p + 0.03, 0.29, 0.79, ...side(s, 1.03, 1.09));
          m.rod("boxCover", [p, 0.32, s * 1.02], [p, 0.32, s * 1.13], 0.038, 8);
          block(m, "bogieFrame", Math.min(x + e * 0.2, p), Math.max(x + e * 0.2, p), 0.64, 0.8, ...side(s, 0.95, 1.05));
        });
        // the tread brake inside the wheel
        const xb = xc + e * (half - 0.49);
        block(m, "underSteel", xb - 0.045, xb + 0.045, 0.32, 0.6, ...side(s, 0.66, 0.84));
      }
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.0);
        m.prism("bogieLight", at(0.2), 0.68, 0.735, false);
        m.loft("airSpring", at(0.22), 0.735, at(0.29), 0.79, false);
        m.loft("airSpring", at(0.29), 0.79, at(0.285), 0.86, false);
        m.loft("airSpring", at(0.285), 0.86, at(0.22), 0.9, false);
        m.prism("underSteel", at(0.31), 0.9, FLOOR - 0.002);
        m.cap("airSpring", at(0.22), 0.735, false);
      });
      m.scope("housing", () => {
        // the plate with two round covers and the square one between them
        const q: Ring = [[xc - 0.33, 0.5], [xc - 0.24, 0.455], [xc + 0.24, 0.455], [xc + 0.33, 0.5], [xc + 0.33, 0.62], [xc + 0.26, 0.675], [xc - 0.26, 0.675], [xc - 0.33, 0.62]];
        extrude(m, "bogieLight", "z", q, side(s, 1.12, 1.17));
        for (const k of [-0.24, 0.24]) extrude(m, "boxCover", "z", ngon(10, 0.088, 0, xc + k, 0.565), side(s, 1.17, 1.2));
        block(m, "boxCover", xc - 0.1, xc + 0.1, 0.485, 0.645, ...side(s, 1.17, 1.19));
        m.facets("springGap", fan(ngon(8, 0.04, 0, xc, 0.565).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 1.194]), [0, 0, s]);
        // the levelling valve's rod up to the body
        m.rod("boxCover", [xc + 0.38, 0.42, s * 1.16], [xc + 0.38, FLOOR, s * 1.16], 0.012, 5);
        block(m, "bogieFrame", xc + 0.34, xc + 0.42, 0.38, 0.66, ...side(s, 1.1, 1.14));
      });
      if (sub === "s1000") m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.56, 0.4, s * 1.245], [xc - 0.05, 0.4, s * 1.245], 0.05, 8);
        m.rod("bogieLight", [xc - 0.05, 0.4, s * 1.245], [xc + 0.28, 0.4, s * 1.245], 0.036, 8);
        const arm: Ring = [[xc - 0.68, 0.36], [xc - 0.55, 0.36], [xc - 0.5, 0.9], [xc - 0.78, 0.9]];
        extrude(m, "bogieLight", "z", arm, side(s, 1.22, 1.27));
        block(m, "bogieFrame", xc + 0.24, xc + 0.32, 0.36, 0.52, ...side(s, 1.16, 1.27));
      });
    }
    // the cross beams, the traction link and the pivot
    for (const x of [-0.24, 0.24]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.46, 0.68, -0.92, 0.92);
    block(m, "caseDark", xc - 0.2, xc + 0.2, 0.68, 0.89, -0.62, 0.62);
  });
  if (motor) m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + e * (half - 0.42), 0.45); m.sweep("caseDark", "z", c, -0.45, c, 0.45); }
  });
}
