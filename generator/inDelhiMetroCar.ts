// The cars of the Delhi Metro RS1 behind their driving ends (inDelhiMetroNose.ts): the sides with their
// doors hung outside the wall, the gutter box over them, the roof units, the underfloor cases and the
// bogies. Measured with cameras fitted to two side photographs of the intermediate cars at once (the
// door pitch, the joints and the windows, most marks within 3 px) and back-projected on those planes
// (assets/dmrc-rs1/SOURCES.md). d runs behind the lip of an end car and behind the front end wall of an
// intermediate car; the bodies are 21.39 m (with the face) and 20.84 m long.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { openable, plugMove } from "./doors.ts";
import { bars, fan, letters, moved, rect, rounded } from "./jnr103Nose.ts";
import { between } from "./jrE235Nose.ts";
import { BODY, emblem, JOIN, skinZ } from "./inDelhiMetroNose.ts";

type At = (d: number) => number;

export const END_LENGTH = 21.84;
export const MID_LENGTH = 21.34;
/** The end car's body to its inner end wall from the lip (0.2 m of coupler ahead of it, half a joint behind), and the intermediate car's. */
export const lengthOf = (end: boolean): number => (end ? END_LENGTH - 0.45 : MID_LENGTH - 0.5);
/** The doors' pitch and a doorway's half width; the doors' middles. */
export const PITCH = 5.013;
export const HALF_DOOR = 0.8;
export const doorsOf = (end: boolean): readonly number[] => [0, 1, 2, 3].map((i) => (end ? 3.47 : 10.42 - 1.5 * PITCH) + i * PITCH);
/** Sill and head of the leaves; of their windows; of the side windows. */
export const DOOR_Y: readonly [number, number, number, number] = [1.12, 3.235, 2.0, 3.0];
export const PANE_Y: Pt = [2.22, 3.14];
export const PANE_R = 0.125;
const HALF_PANE = 0.836;
/** A wide window between each pair of doors, a narrow one at each inner end. */
export function windowsOf(end: boolean): Pt[] {
  const c = doorsOf(end), L = lengthOf(end), out: Pt[] = end ? [] : [[1.2, 1.66]];
  for (let i = 0; i < 3; i++) { const q = (c[i]! + c[i + 1]!) / 2; out.push([q - HALF_PANE, q + HALF_PANE]); }
  out.push([L - 1.66, L - 1.2]);
  return out;
}
/** The line's stripe. */
export const STRIPE: Pt = [1.7, 1.89];
/** The bogies' middles. */
export const TRUCKS: Pt = [3.65, 18.29];
export const MID_TRUCKS: Pt = [3.1, 17.74];
/** The pantograph's place from the car's inner end. */
export const PANTOGRAPH = 1.7;

// ---------------------------------------------------------------------------
// drawing on the sides, in pieces above and below the kink at the waist

const KINKS: readonly number[] = [0, BODY.Y, 9];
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
/** Triangles [u, v] read from the left on side s round (d, y), within one stretch of the side. */
const read = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void => m.facets(mat, tris.map((p): Vec3 => [X(d - s * p[0]), y + p[1], s * (skinZ(y + p[1]) + proud)]), [0, 0, s]);
/** An upright grab rail on two feet. */
function rail(m: MeshBuilder, X: At, s: number, d: number, y0: number, y1: number, off = 0.05): void {
  const at = (y: number, q: number): Vec3 => [X(d), y, s * (skinZ(y) + q)];
  const hs = y0 < BODY.Y - 0.05 && y1 > BODY.Y + 0.05 ? [y0, BODY.Y, y1] : [y0, y1];
  for (let i = 0; i + 1 < hs.length; i++) m.rod("rail", at(hs[i]!, off), at(hs[i + 1]!, off), 0.014, 6);
  for (const y of [y0 + 0.03, y1 - 0.03]) m.rod("rail", at(y, 0), at(y, off), 0.011, 5, false);
}

/** How far the door leaves and the stripe on them stand out of the wall. */
const LEAF = 0.08;
/** The gutter box over the doors: its heights and outer face. */
export const GUTTER = { y0: 3.245, y1: 3.45, z: 1.58 } as const;
/** The bright frame round each end wall. */
const FRAME = 0.2;

/** The stretches the gutter box and the wall's seams run between. */
const startOf = (end: boolean): number => (end ? 0.66 : FRAME + 0.17);

/**
 * The box along the eaves that holds the door gear: an upright bright face standing 0.1 m and more out
 * of the wall, its dark underside and its squared ends short of the end frames; the roof's cove runs on over it.
 */
function gutter(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const a = startOf(end), b = lengthOf(end) - FRAME - 0.17, { y0, y1, z } = GUTTER;
  // in section: the underside, the face, the lid back to the roof's cove
  const q: readonly Pt[] = [[1.385, y0], [z, y0], [z, y1 - 0.02], [z - 0.02, y1], [1.415, y1 + 0.025]];
  const mats: readonly string[] = ["eaveShade", "gutter", "gutter", "gutter"];
  const V = (d: number, p: Pt): Vec3 => [X(d), p[1], s * p[0]];
  for (let i = 0; i + 1 < q.length; i++) {
    const p = q[i]!, r = q[i + 1]!;
    m.facets(mats[i]!, [V(a, p), V(b, p), V(b, r), V(a, p), V(b, r), V(a, r)], [0, i === 0 ? -1 : p[0] - r[0], s * (r[1] - p[1])]);
  }
  for (const d of [a, b]) m.facets("gutter", fan(q).map((p) => V(d, p)), [d === a ? X(a) - X(b) : X(b) - X(a), 0, 0]);
  // the joints of its cover, and the small lamps on the cove
  for (const c of doorsOf(end)) for (const k of [-1, 1]) {
    const d = c + k * 1.62;
    if (d > a + 0.1 && d < b - 0.1) m.facets("seam", fan(rect(d - 0.005, d + 0.005, y0 + 0.014, y1 - 0.032)).map((p): Vec3 => [X(p[0]), p[1], s * (z + 0.002)]), [0, 0, s]);
  }
  m.scope("door lamps", () => {
    for (const c of doorsOf(end).slice(1, 3)) {
      const f = (p: Pt): Vec3 => [X(c + p[0]), 3.56 + p[1] * 0.961, s * (1.4025 - p[1] * 0.275)];
      m.facets("sideLamp", fan(ngon(10, 0.035, 0, 0, 0).map((p): Pt => [p[0], p[1]])).map((p) => { const v = f(p); return [v[0], v[1] + 0.002, v[2] + s * 0.007] as Vec3; }), [0, 0.275, s * 0.961]);
    }
  });
}

/** The stainless frame round an end wall, a step proud of the wall and of the roof. */
function endFrame(m: MeshBuilder, X: At, d0: number, d1: number, stripe: string): void {
  const half: readonly Pt[] = [[1.52, BODY.B - 0.008], [1.52, BODY.Y], [1.43, 3.36], [1.455, 3.49], [1.41, 3.64], [1.3, 3.775], [1.113, 3.888], [0.757, 3.995], [0.384, 4.065], [0, 4.09]], g = 0.04;
  const V = (d: number, p: Pt, s: number): Vec3 => [X(d), p[1], s * p[0]];
  const out = half.map((p, i): Pt => (i < 3 ? [p[0] + g, p[1]] : [p[0], p[1]]));
  // sunk into the wall and the roof
  const inn = out.map((p, i): Pt => (i < 4 ? [p[0] - 0.12, p[1]] : [p[0] * 0.94, p[1] - 0.1]));
  for (const s of [1, -1]) for (let i = 0; i + 1 < out.length; i++) {
    const a = out[i]!, b = out[i + 1]!, c = inn[i]!, e = inn[i + 1]!, N: Vec3 = [0, a[0] - b[0], s * (b[1] - a[1])];
    m.facets("endFrame", [V(d0, a, s), V(d1, a, s), V(d1, b, s), V(d0, a, s), V(d1, b, s), V(d0, b, s)], N);
    for (const d of [d0, d1]) m.facets("endFrame", [V(d, a, s), V(d, b, s), V(d, e, s), V(d, a, s), V(d, e, s), V(d, c, s)], [d === d0 ? X(d0) - X(d1) : X(d1) - X(d0), 0, 0]);
  }
  for (const s of [1, -1]) {
    m.facets("endFrame", [V(d0, out[0]!, s), V(d1, out[0]!, s), V(d1, inn[0]!, s), V(d0, out[0]!, s), V(d1, inn[0]!, s), V(d0, inn[0]!, s)], [0, -1, 0]);
    onSide(m, X, s, stripe, rect(d0, d1, STRIPE[0], STRIPE[1]), g + 0.004);
  }
}

/** The stripe's ends by an emblem [from the emblem's middle, out]: notched as the chevrons between. */
const NOTCH = { at: 0.75, tip: 0.11 } as const;
function stripes(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const c = doorsOf(end), w = windowsOf(end).filter((q) => q[1] - q[0] > 1), L = lengthOf(end), [y0, y1] = STRIPE, ym = (y0 + y1) / 2, proud = 0.004;
  // the doorways break it, the leaves carry their own
  const marks = [w[0]!, w[2]!].map((q) => (q[0] + q[1]) / 2);
  const runs: Array<[number, number]> = [];
  let a = end ? 0.42 : FRAME;
  for (const q of c) { runs.push([a, q - HALF_DOOR]); a = q + HALF_DOOR; }
  runs.push([a, L - FRAME]);
  for (const r of runs) {
    const e = marks.find((q) => q > r[0] && q < r[1]);
    if (e === undefined) { onSide(m, X, s, "line", rect(r[0], r[1], y0, y1), proud); continue; }
    for (const k of [-1, 1]) {
      const from = e + k * NOTCH.at, tip = from + k * NOTCH.tip, far = k < 0 ? r[0] : r[1];
      onSide(m, X, s, "line", [[from, y0], [far, y0], [far, ym], [tip, ym]], proud);
      onSide(m, X, s, "line", [[tip, ym], [far, ym], [far, y1], [from, y1]], proud);
      for (const u of [0.38, 0.565]) {
        const p = e + k * u, t = k * 0.105;
        onSide(m, X, s, "line", [[p, y0], [p + t, y0], [p + t + k * NOTCH.tip, ym], [p + k * NOTCH.tip, ym]], proud);
        onSide(m, X, s, "line", [[p + k * NOTCH.tip, ym], [p + t + k * NOTCH.tip, ym], [p + t, y1], [p, y1]], proud);
      }
    }
  }
  m.scope("emblems", () => { for (const e of marks) read(m, X, s, "red", emblem(0.3, 24), e, ym, 0.005); });
}

/** The cab's side door: a narrow leaf with a tall window in a bright frame, a rail before and behind it. */
const CAB_DOOR: Pt = [1.26, 1.81];
function cabDoor(m: MeshBuilder, X: At, s: number): void {
  const [a, b] = CAB_DOOR, y0 = 1.1, y1 = 3.235, t = 0.04;
  m.scope("cab door", () => {
    for (const r of [rect(a, a + t, y0, y1), rect(b - t, b, y0, y1), rect(a + t, b - t, y1 - t, y1)]) slabOn(m, X, s, "steelBright", r, 0.02, 0.03);
    slabOn(m, X, s, "steelBright", rect(a - 0.02, b + 0.02, y0 - 0.045, y0), 0.06, 0.07);
    onSide(m, X, s, "leaf", rect(a + t, b - t, y0, y1 - t), 0.005);
    for (const d of [a + t + 0.006, b - t - 0.006]) onSide(m, X, s, "seam", rect(d - 0.006, d + 0.006, y0, y1 - t), 0.008);
    onSide(m, X, s, "rubberEdge", rounded(a + 0.085, b - 0.085, 2.2, 3.15, 0.07, 3), 0.009);
    onSide(m, X, s, "glass", rounded(a + 0.11, b - 0.11, 2.225, 3.125, 0.05, 3), 0.013);
    // the yellow notice at the window's head
    onSide(m, X, s, "notice", rect(a + 0.17, b - 0.17, 3.0, 3.08), 0.017);
    slabOn(m, X, s, "steelBright", rounded(b - 0.16, b - 0.08, 1.9, 2.02, 0.02, 1), 0.02, 0.016);
  });
  m.scope("cab rails", () => { rail(m, X, s, 1.235, 1.2, 2.72); rail(m, X, s, 1.872, 1.2, 2.72); });
}

function marks(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const L = lengthOf(end), w = windowsOf(end).filter((q) => q[1] - q[0] > 1), c = (w[1]![0] + w[1]![1]) / 2;
  m.scope("destination display", () => {
    onSide(m, X, s, "rubberEdge", rect(c - 0.55, c + 0.55, 2.9, 3.098), 0.015);
    onSide(m, X, s, "display", rect(c - 0.5, c + 0.5, 2.935, 3.07), 0.019);
    read(m, X, s, "ledRed", letters("RITHALA", 0.075, 0.045, 0.018, 0.013), c, 2.965, 0.023);
  });
  // the car's plate high at its ends
  m.scope("car number", () => {
    for (const d of end ? [L - 0.72] : [0.72, L - 0.72]) {
      onSide(m, X, s, "plateLight", rounded(d - 0.17, d + 0.17, 3.09, 3.185, 0.015, 1), 0.008);
      if (!end) read(m, X, s, "plateInk", moved(letters("M1801", 0.055, 0.036, 0.012, 0.009), 0, 0), d, 3.11, 0.012);
    }
  });
}

function sideOf(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const L = lengthOf(end);
  m.scope("gutter", () => gutter(m, X, s, end));
  m.scope("stripe", () => stripes(m, X, s, end));
  m.scope("seams", () => {
    // the joint at the kink between the doorways, the bright sole bar under them
    let a = end ? 1.9 : FRAME;
    for (const q of [...doorsOf(end), L - FRAME + HALF_DOOR]) { onSide(m, X, s, "seamLight", rect(a, q - HALF_DOOR, 2.082, 2.094), 0.004); a = q + HALF_DOOR; }
    slabOn(m, X, s, "sole", rect(end ? 0.98 : FRAME, L - FRAME, BODY.B + 0.004, 1.0), 0.022, 0.024);
  });
  m.scope("sashes", () => {
    // the kit's corners are two chords; fill them out to the round
    for (const w of windowsOf(end)) for (const q of [[w[0], w[1], PANE_Y[0], PANE_Y[1], PANE_R, 0.006], [w[0] + 0.04, w[1] - 0.04, PANE_Y[0] + 0.04, PANE_Y[1] - 0.04, PANE_R - 0.03, 0.012]] as ReadonlyArray<readonly [number, number, number, number, number, number]>) {
      const fine = rounded(q[0], q[1], q[2], q[3], q[4], 4), fill: Pt[] = [];
      for (let i = 0; i < 4; i++) for (const k of [0, 2]) fill.push(fine[i * 5 + k]!, fine[i * 5 + k + 1]!, fine[i * 5 + k + 2]!);
      m.facets(q[5] < 0.01 ? "rubberEdge" : "glass", fill.map((p): Vec3 => [X(p[0]), p[1], s * (skinZ(p[1]) + q[5])]), [0, 0, s]);
    }
  });
  marks(m, X, s, end);
  if (end) cabDoor(m, X, s);
}

/** The kit's `drawDoor`: two leaves hung outside the wall under the gutter, parting along it. */
export function door(m: MeshBuilder, X: At, s: number, d0: number, d1: number): boolean {
  const [y0, y1, g0, g1] = [DOOR_Y[0], DOOR_Y[1], DOOR_Y[2], DOOR_Y[3]], c = (d0 + d1) / 2, t = LEAF + 0.005;
  m.scope("doorway", () => {
    // the track's shade over the leaves, the bright step and the guide rails the leaves run in
    slabOn(m, X, s, "eaveShade", rect(d0 - 0.02, d1 + 0.02, y1 - 0.02, y1 + 0.006), 0.006, 0.05);
    slabOn(m, X, s, "steelBright", rect(d0, d1, y0 - 0.05, y0 - 0.008), LEAF + 0.012, LEAF + 0.03);
    for (const k of [-1, 1]) slabOn(m, X, s, "steelBright", k < 0 ? rect(d0 - 0.84, d0 - 0.015, y0 - 0.05, y0 - 0.015) : rect(d1 + 0.015, d1 + 0.84, y0 - 0.05, y0 - 0.015), 0.045, 0.05);
  });
  for (const e of [-1, 1]) openable(m, (mm, o) => mm.moved(plugMove(o, s, X(c + e * 0.74) - X(c), 0.03), () => {
    const a = e < 0 ? d0 : c + 0.003, b = e < 0 ? c - 0.003 : d1;
    mm.scope("leaf", () => {
      const k = 0.02, i0 = e < 0 ? a + k : a, i1 = e < 0 ? b : b - k;
      slabOn(mm, X, s, "leaf", rect(i0, i1, y0, y1), LEAF, t);
      // its outer edge is a dark seal the whole depth of the leaf
      slabOn(mm, X, s, "black", e < 0 ? rect(a, i0, y0, y1) : rect(i1, b, y0, y1), LEAF, t);
      onSide(mm, X, s, "line", rect(i0, i1, STRIPE[0], STRIPE[1]), LEAF + 0.003);
      // the rubber where they meet, the handle's slot low on it
      onSide(mm, X, s, "black", e < 0 ? rect(b - 0.014, b, y0, y1) : rect(a, a + 0.014, y0, y1), LEAF + 0.005);
      onSide(mm, X, s, "black", rounded(c + e * 0.085 - 0.02, c + e * 0.085 + 0.02, 1.33, 1.45, 0.015, 1), LEAF + 0.005);
    });
    mm.scope("glass", () => {
      const u = c + e * 0.405;
      onSide(mm, X, s, "rubberEdge", rounded(u - 0.235, u + 0.235, g0, g1, 0.1, 3), LEAF + 0.005);
      onSide(mm, X, s, "glass", rounded(u - 0.205, u + 0.205, g0 + 0.03, g1 - 0.03, 0.075, 3), LEAF + 0.01);
    });
  }));
  return true;
}

// ---------------------------------------------------------------------------
// the roof

/** The air conditioners: [foot of the ramp, head of the ramp, the unit's far end]. */
export const aircons = (end: boolean): ReadonlyArray<readonly [number, number, number]> => (end ? [[1.38, 2.62, 5.82], [14.2, 15.6, 18.8]] : [[1.2, 2.6, 5.8], [11.9, 13.35, 16.55]]);
/** A unit's half section from its foot on the ribbed roof over the sloping side to its flat lid. */
const POD: readonly Pt[] = [[1.16, 3.79], [1.15, 3.87], [0.87, 4.29], [0.76, 4.345], [0, 4.375]];

function aircon(m: MeshBuilder, X: At, u: readonly [number, number, number]): void {
  const [foot, head, tail] = u, e = Math.sign(tail - head);
  interface Hoop { d: number; p: readonly Pt[] }
  const V = (h: Hoop, i: number, s: number): Vec3 => [X(h.d), h.p[i]![1], s * h.p[i]![0]];
  const skin = (mat: string, a: Hoop, b: Hoop, tilt: number): void => {
    for (const s of [1, -1]) for (let k = 0; k + 1 < a.p.length; k++) {
      const q = a.p[k]!, r = a.p[k + 1]!;
      m.facets(mat, [V(a, k, s), V(a, k + 1, s), V(b, k + 1, s), V(a, k, s), V(b, k + 1, s), V(b, k, s)], [tilt, q[0] - r[0], s * (r[1] - q[1])]);
    }
  };
  const full: Hoop = { d: head, p: POD }, far: Hoop = { d: tail, p: POD };
  m.scope("casing", () => {
    skin("podGrey", full, far, 0);
    for (const s of [1, -1]) m.facets("podGrey", fan([...POD, [0, 3.79]]).map((p): Vec3 => [X(tail), p[1], s * p[0]]), [X(tail) - X(head), 0, 0]);
  });
  m.scope("ramp", () => {
    // the long fairing down to the roof toward the car's end
    const low: Hoop = { d: foot, p: [[1.1, 3.79], [1.08, 3.84], [0.84, 3.95], [0.72, 3.985], [0, 4.075]] };
    skin("podRamp", low, full, Math.sign(X(foot) - X(head)) * 0.25);
    for (const s of [1, -1]) m.facets("podRamp", fan([...low.p, [0, 3.79]]).map((p): Vec3 => [X(foot), p[1], s * p[0]]), [X(foot) - X(head), 0, 0]);
  });
  // a polygon [d from the head along the unit, share of the sloping side] on it
  const A = POD[1]!, B = POD[2]!, nl = Math.hypot(B[1] - A[1], A[0] - B[0]), ny = (A[0] - B[0]) / nl, nz = (B[1] - A[1]) / nl;
  const onSlope = (mat: string, p: readonly Pt[], proud: number): void => {
    for (const s of [1, -1]) m.facets(mat, fan(p).map((q): Vec3 => [X(head + e * q[0]), A[1] + (B[1] - A[1]) * q[1] + ny * proud, s * (A[0] + (B[0] - A[0]) * q[1] + nz * proud)]), [0, ny, s * nz]);
  };
  const L = Math.abs(tail - head);
  m.scope("louvres", () => {
    // three dark openings behind a few slats next to the ramp, then two upright grilles; the drip rail along its foot
    for (let i = 0; i < 3; i++) {
      const a = 0.12 + i * 0.64;
      onSlope("grilleDark", rect(a, a + 0.58, 0.12, 0.92), 0.004);
      for (let k = 0; k < 3; k++) { const v = 0.28 + k * 0.2; onSlope("slat", rect(a + 0.01, a + 0.57, v, v + 0.03), 0.012); }
    }
    for (let i = 0; i < 2; i++) {
      const a = 2.06 + i * 0.55;
      onSlope("grilleDark", rect(a, a + 0.49, 0.12, 0.92), 0.004);
      for (let k = 0; k < 6; k++) onSlope("podGrey", rect(a + 0.025 + k * 0.078, a + 0.067 + k * 0.078, 0.14, 0.9), 0.014);
    }
    for (const s of [1, -1]) block(m, "podLid", Math.min(X(head), X(tail)) + 0.02, Math.max(X(head), X(tail)) - 0.02, 3.8, 3.86, ...side(s, 1.1, 1.2));
  });
  m.scope("lids", () => {
    // the condenser fans under their guards, the hatches on the lid
    const top = (z: number): number => POD[4]![1] - ((POD[4]![1] - POD[3]![1]) * Math.abs(z)) / POD[3]![0];
    const on = (mat: string, p: readonly Pt[], q: number): void => m.facets(mat, fan(p).map((a): Vec3 => [X(head + e * a[0]), top(a[1]) + q, a[1]]), [0, 1, 0]);
    for (const a of [0.52, 1.36]) for (const s of [1, -1]) {
      on("grilleDark", ngon(14, 0.3, 0, a, s * 0.37).map((p): Pt => [p[0], p[1]]), 0.005);
      on("podGrey", ngon(8, 0.09, 0, a, s * 0.37).map((p): Pt => [p[0], p[1]]), 0.012);
      for (const k of [-0.2, 0.2]) on("slat", rect(a - 0.21, a + 0.21, s * 0.37 + k - 0.01, s * 0.37 + k + 0.01), 0.01);
    }
    for (const s of [1, -1]) for (const q of [[1.84, 2.28], [2.34, 2.8], [2.88, L - 0.1]] as ReadonlyArray<Pt>) on("podLid", [[q[0], s * 0.06], [q[1], s * 0.06], [q[1], s * 0.7], [q[0], s * 0.7]], 0.006);
  });
}

/** The red single-arm pantograph over a motor car's inner end on its insulators, the arrester and the roof cable beside it. */
export function pantograph(m: MeshBuilder, x: number, raised: boolean, h: number): void {
  const roofY = BODY.C - 0.06, baseY = BODY.C + 0.24;
  singleArm(m, { xc: x, roofY, baseY, h, raised });
  m.scope("roof gear", () => {
    const z = 0.82;
    m.prism("insulator", ngon(8, 0.05, 0, x + h * 0.1, z), BODY.C - 0.16, BODY.C + 0.2);
    m.prism("pantograph", ngon(8, 0.03, 0, x + h * 0.1, z), BODY.C + 0.2, BODY.C + 0.26);
    m.rod("roofPipe", [x + h * 0.1, BODY.C + 0.24, z], [x - h * 0.2, BODY.C + 0.26, 0.46], 0.014, 5);
    block(m, "podLid", x - 0.45, x - 0.05, BODY.C - 0.14, BODY.C + 0.04, -0.98, -0.68);
  });
}

// ---------------------------------------------------------------------------
// below the floor

const FLOOR = BODY.B - 0.006;

/** An underfloor case on side s with its lids, handles and yellow warning labels. */
function kase(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, lids: number, label: boolean): void {
  const y1 = 0.84, z = 1.36;
  block(m, mat, X(d1), X(d0), y0, y1, ...side(s, 0.25, z));
  const w = (d1 - d0) / lids;
  for (let i = 0; i < lids; i++) {
    const a = d0 + i * w + 0.035, b = a + w - 0.07;
    m.facets("seam", bars([[[a, y0 + 0.03], [b, y0 + 0.03], [b, y1 - 0.04], [a, y1 - 0.04], [a, y0 + 0.03]]], 0.01).map((p): Vec3 => [X(p[0]), p[1], s * (z + 0.004)]), [0, 0, s]);
    for (const q of [0.22, 0.78]) block(m, "latch", X(a + (b - a) * q + 0.014), X(a + (b - a) * q - 0.014), y0 + 0.1, y0 + 0.27, ...side(s, z, z + 0.028));
    if (label) m.facets("notice", fan(rect((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, y0 + 0.06, y0 + 0.14)).map((p): Vec3 => [X(p[0]), p[1], s * (z + 0.006)]), [0, 0, s]);
  }
}

function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const L = lengthOf(end), o = end ? 0.55 : 0;
  block(m, "under", X(L - 0.15), X(end ? 1.02 : 0.15), 0.82, FLOOR, -1.38, 1.38);
  block(m, "under", X(o + 15.3), X(o + 5.6), 0.55, 0.83, -0.7, 0.7);
  for (const s of [1, -1]) m.scope(s > 0 ? "right cases" : "left cases", () => {
    if (end) {
      kase(m, X, s, "case", 6.2, 7.5, 0.44, 2, true);
      m.rod("caseDark", [X(9.0), 0.6, s * 1.1], [X(7.85), 0.6, s * 1.1], 0.19, 10);
      kase(m, X, s, "case", 9.35, 12.3, 0.42, 4, true);
      kase(m, X, s, "caseDark", 12.6, 13.5, 0.46, 1, false);
      kase(m, X, s, "case", 13.85, 15.65, 0.44, 2, true);
    } else {
      kase(m, X, s, "case", 5.7, 9.45, 0.43, 4, true);
      kase(m, X, s, "caseDark", 9.75, 10.55, 0.48, 1, false);
      m.rod("caseDark", [X(12.0), 0.6, s * 1.1], [X(10.85), 0.6, s * 1.1], 0.2, 10);
      kase(m, X, s, "case", 12.35, 15.1, 0.4, 3, true);
    }
    m.rod("pipe", [X(o + 15.4), 0.868, s * 1.41], [X(o + 5.5), 0.868, s * 1.41], 0.02, 5);
  });
  m.scope("gangway doors", () => {
    for (const e of end ? [-1] : [1, -1]) {
      const x = e > 0 ? X(0) : X(L), on = (mat: string, q: number, p: readonly Pt[]): void => m.facets(mat, fan(p).map((a): Vec3 => [x + e * q, a[1], a[0]]), [e, 0, 0]);
      on("caseDark", 0.004, rect(-0.495, 0.495, 1.14, 3.4));
      on("leaf", 0.008, rect(-0.42, 0.42, 1.17, 3.05));
      on("glass", 0.012, rounded(-0.26, 0.26, 2.0, 2.9, 0.06, 2));
      for (const s of [1, -1]) for (const z of [0.95, 1.05]) m.rod("hose", [x + e * 0.03, 1.25, s * z], [x + e * 0.03, 3.3, s * z], 0.022, 5);
    }
  });
  m.scope("jumper cables", () => {
    for (const e of end ? [-1] : [1, -1]) {
      const x0 = e > 0 ? X(0) : X(L), pts: readonly Pt[] = [[-0.06, 0.88], [0.1, 0.72], [0.13, 0.56], [0.02, 0.48], [-0.16, 0.82]];
      for (const s of [1, -1]) for (const z of [0.72, 0.84]) for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; m.rod("hose", [x0 + e * a[0], a[1], s * z], [x0 + e * b[0], b[1], s * z], 0.018, 4); }
    }
  });
}

/** All a car carries besides the kit's own shell: XB the place of d behind its body's front end; `flip` turns its roof units end for end (a pantograph over its front end). */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, flip = false): void {
  const X: At = (d) => XB(d - (end ? JOIN : 0)), L = lengthOf(end), flipped: At = (d) => X(L - d);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideOf(m, X, s, end));
  m.scope("end frames", () => { if (!end) endFrame(m, X, -0.012, FRAME, "line"); endFrame(m, X, L - FRAME, L + 0.012, "line"); });
  m.scope("roof", () => aircons(end).forEach((u, i) => m.scope(`air conditioner ${i + 1}`, () => aircon(m, flip ? flipped : X, u))));
  m.scope("underfloor", () => underfloor(m, X, end));
}

/** The corridor bellows nearly fill the section, rounded as the end frame is. */
export const SHROUD: ReadonlyArray<readonly [number, number]> = [[-1.2, 1.0], [1.2, 1.0], [1.3, 1.15], [1.3, 2.2], [1.24, 3.3], [1.06, 3.62], [0.7, 3.78], [-0.7, 3.78], [-1.06, 3.62], [-1.24, 3.3], [-1.3, 2.2], [-1.3, 1.15]];

// ---------------------------------------------------------------------------
// the bogies: a welded H frame, light grey, on conical rubber springs either side of each axle box, air
// springs over its middle; one drawing for motor cars and driving trailers (motors under the former)

export const WHEEL = 0.43;
export const WHEELBASE = 2.5;

export function drawBogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const N = 18, half = WHEELBASE / 2, r = WHEEL, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -1.0, axle, 1.0);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(ngon(14, r * 0.84, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 0.806]), [0, 0, s]);
      // the holes round the wheel's plate
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3; m.facets("springGap", fan(ngon(5, 0.042, 0, x + 0.24 * Math.cos(a), ay + 0.24 * Math.sin(a)).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 0.81]), [0, 0, s]); }
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side frame: low in the middle, rising over the axle boxes, its ends turned down a little
      const h: readonly Pt[] = [[0, 0.68], [0.55, 0.69], [0.85, 0.78], [1.62, 0.79], [1.7, 0.74]], k: readonly Pt[] = [[0, 0.43], [0.5, 0.44], [0.78, 0.62], [1.6, 0.655], [1.7, 0.67]];
      for (const e of [-1, 1]) for (let i = 0; i + 1 < h.length; i++) {
        const q: Ring = [[xc + e * k[i]![0], k[i]![1]], [xc + e * k[i + 1]![0], k[i + 1]![1]], [xc + e * h[i + 1]![0], h[i + 1]![1]], [xc + e * h[i]![0], h[i]![1]]];
        extrude(m, "bogieFrame", "z", q, side(s, 1.0, 1.2));
      }
      for (const e of [-1, 1]) m.scope("axle box", () => {
        const x = xc + e * half;
        // the box's wings carry the ringed rubber cones up to the frame
        extrude(m, "bogieFrame", "z", [[x - 0.37, 0.34], [x + 0.37, 0.34], [x + 0.37, 0.4], [x + 0.15, 0.55], [x - 0.15, 0.55], [x - 0.37, 0.4]], side(s, 0.97, 1.16));
        for (const q of [-0.27, 0.27]) {
          const at = (w: number): Ring => ngon(10, w, 0, x + q, s * 1.1);
          m.loft("springRubber", at(0.115), 0.4, at(0.095), 0.5, false);
          m.prism("bogieFrame", at(0.108), 0.5, 0.52);
          m.cap("bogieFrame", at(0.108), 0.5, false);
          m.loft("springRubber", at(0.095), 0.52, at(0.075), 0.66, false);
        }
        extrude(m, "boxCover", "z", ngon(14, 0.135, 0, x, ay), side(s, 1.16, 1.215));
        extrude(m, "bogieFrame", "z", ngon(8, 0.055, 0, x, ay), side(s, 1.215, 1.235));
        // the tread brake inside the wheel
        const b = xc + e * (half - 0.53);
        block(m, "underSteel", b - 0.05, b + 0.05, 0.3, 0.6, ...side(s, 0.68, 0.84));
      });
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.08);
        m.prism("bogieFrame", at(0.24), 0.6, 0.71);
        m.loft("airSpring", at(0.23), 0.71, at(0.28), 0.76, false);
        m.loft("airSpring", at(0.28), 0.76, at(0.23), 0.81, false);
      });
      // the damper from the frame up to the body, the levelling rod beside it
      m.rod("damper", [xc + 0.36, 0.5, s * 1.25], [xc + 0.36, 0.84, s * 1.25], 0.032, 8);
      block(m, "bogieFrame", xc + 0.31, xc + 0.41, 0.46, 0.54, ...side(s, 1.19, 1.27));
      m.rod("boxCover", [xc - 0.36, 0.5, s * 1.23], [xc - 0.36, 0.84, s * 1.23], 0.012, 5);
    }
    for (const x of [-0.26, 0.26]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.45, 0.66, -1.01, 1.01);
    block(m, "caseDark", xc - 0.2, xc + 0.2, 0.66, 0.84, -0.6, 0.6);
  });
  if (motor) m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.21, 0, xc + e * (half - 0.42), 0.46); m.sweep("caseDark", "z", c, -0.45, c, 0.45); }
  });
}
