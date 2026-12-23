// The nose of the CP / Fertagus series 3500 (assets/cp-3500/SOURCES.md): a nearly upright white face
// under an overhanging blue roof cap, measured with cameras fitted jointly to three views - the whole
// unit from its left and its right front corner and the face head-on - to 3 to 5 px, about 2 cm.
// Heights above the rail (the photographs' times 1.05, which puts the door sills on the published
// 1.01 m), d metres behind the coupling plane, z across.
//
// Every height v has a plan curve: a nearly flat front, a tight corner beside the windscreen and a
// cheek that widens to the coach body over 1.2 m. The paint lies on a flat chart (u, v) of it, u the
// way from the centre line along that curve; its cutting is atWestbahnKissPaint.ts's.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { block, side } from "./vehicleParts.ts";
import { areaOf, between, curve, cutCell, fit, line, oval, rounded, type Field, type Fitted } from "./atWestbahnKissPaint.ts";

/**
 * The coach body's section: half width, belly, crown, skirt bottom and top; the gutter over the doors
 * where the side cants in, the foot of the upper deck's glass where it leans in, both to the same edge
 * under the roof; ROOF the outline from that edge to the crown, [z, y], the red stripe on its first face.
 */
export const BODY = { W: 1.45, Y: 1.08, C: 4.28, B: 0.58, A: 1.0, gutter: 3.22, glassFoot: 2.74 } as const;
export const ROOF: readonly Pt[] = [[1.31, 3.52], [1.215, 3.73], [1.05, 3.87], [0.82, 4.01], [0.54, 4.14], [0.26, 4.24]];
/** The nose's join with the coach body, behind the coupling plane. */
export const JOIN = 1.85;
type At = (d: number) => number;

/** The centre line, [v, d]: the bumper, the crease under the ledge, the raked windscreen, the cap's lip standing over the name band, the dome. */
const PROFILE: readonly Pt[] = [
  [0.64, 0.46], [0.72, 0.38], [0.9, 0.31], [1.2, 0.3], [1.72, 0.3], [1.785, 0.32], [2.163, 0.45], [3.0, 0.58], [3.245, 0.65], [3.472, 0.72],
  [3.476, 0.64], [3.55, 0.65], [3.73, 0.77], [3.87, 0.94], [4.01, 1.17], [4.14, 1.44], [4.24, 1.68], [BODY.C, JOIN],
];
/** The corner's depth along the car, [v, depth]. */
const DEPTH: readonly Pt[] = [[0.64, 1.05], [0.9, 1.18], [3.245, 1.12], [3.55, 1.05], [3.73, 0.92], [3.87, 0.75], [4.01, 0.54], [4.14, 0.32], [4.24, 0.14], [BODY.C, 0.0]];
/** The plan curve: the share of the half width against the share of the corner's depth. */
const PLAN: readonly Pt[] = [[0, 0], [0.24, 0.01], [0.45, 0.032], [0.6, 0.058], [0.71, 0.088], [0.765, 0.115], [0.805, 0.16], [0.845, 0.22], [0.88, 0.285], [0.925, 0.4], [0.968, 0.64], [1, 1]];
const HALF: readonly Pt[] = [[0.64, BODY.W - 0.03], [0.72, BODY.W - 0.005], [0.9, BODY.W], [BODY.gutter, BODY.W], ...ROOF.map(([z, y]): Pt => [y, z]), [BODY.C, 0.02]];
/** The lower edge, [d, y]: level round the chin, a step up behind it, clear of the leading wheels at the join. */
const HEM: readonly Pt[] = [[0.92, 0.64], [0.96, 0.735], [1.62, 0.755], [1.7, BODY.A], [JOIN, BODY.A]];
const FOOT = 0.64, LEVEL = 1.2;

/** How far the rows bend up toward the corners: the ledge's smiling crease, the cap's arched brow; [v, rise]. */
const RISE: readonly Pt[] = [[1.45, 0], [1.785, 0.21], [2.163, 0], [3.245, 0], [3.472, 0.03], [3.55, 0.07], [3.73, 0.03], [3.87, 0]];
const BEND: readonly Pt[] = [[0, 0], [0.24, 0.06], [0.45, 0.28], [0.6, 0.58], [0.71, 0.95], [0.765, 1], [0.845, 0.9], [0.925, 0.4], [1, 0]];

const heightAt = (v: number, d: number, q: number): number => {
  if (v >= LEVEL) return v + edgeAt(RISE, v) * edgeAt(BEND, q);
  const h = edgeAt(HEM, d);
  return h + ((LEVEL - h) * (v - FOOT)) / (LEVEL - FOOT);
};
/** The row whose height at (d, q) is y. */
function rowOf(y: number, d: number, q: number): number {
  if (y < LEVEL) { const h = edgeAt(HEM, d); return FOOT + (Math.max(0, y - h) / (LEVEL - h)) * (LEVEL - FOOT); }
  let v = y;
  for (let k = 0; k < 12; k++) v = Math.min(BODY.C, y - edgeAt(RISE, v) * edgeAt(BEND, q));
  return v;
}
const plan = (v: number) => ({ hw: Math.max(0.02, edgeAt(HALF, v)), dep: edgeAt(DEPTH, v), d0: edgeAt(PROFILE, v) });

/** A point of the nose at chart place (u, v): [d, y, z >= 0]. */
export function nosePoint(u: number, v: number): Vec3 {
  const { hw, dep, d0 } = plan(v);
  if (u >= hw + dep) { const d = d0 + u - hw; return [d, heightAt(v, d, 1), hw]; }
  let [lo, hi]: [number, number] = [0, 1];
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (hw * mid + dep * edgeAt(PLAN, mid) < u) lo = mid; else hi = mid; }
  const q = (lo + hi) / 2, d = d0 + dep * edgeAt(PLAN, q);
  return [d, heightAt(v, d, q), hw * q];
}
/** The chart place of the point z across at height y (on the front and its corners). */
export function ofFront(z: number, y: number): Pt {
  let v = y;
  for (let k = 0; k < 8; k++) { const { hw, dep, d0 } = plan(v), q = Math.min(1, z / hw); v = rowOf(y, d0 + dep * edgeAt(PLAN, q), q); }
  const { hw, dep } = plan(v), q = Math.min(1, z / hw);
  return [z + dep * edgeAt(PLAN, q), v];
}
/** The plan curve turned round: the share of the depth against the share of the half width. */
const PLAN_BACK: readonly Pt[] = PLAN.map(([q, s]): Pt => [s, q]);
/** The chart place of the point d behind the coupling plane at height y (on the cheeks and the sides). */
export function ofSide(d: number, y: number): Pt {
  let v = y, q = 1;
  for (let k = 0; k < 8; k++) { const { dep, d0 } = plan(v); q = dep > 1e-6 ? edgeAt(PLAN_BACK, Math.max(0, Math.min(1, (d - d0) / dep))) : 1; v = rowOf(y, d, q); }
  const { hw, d0 } = plan(v);
  return [hw * q + Math.max(0, d - d0), v];
}
const fronts = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]) => ofFront(z, y));
const sides = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]) => ofSide(d, y));

/** An upright pane with round corners on the cab's side, in slices between its two edges. */
function sidePane(d0: number, d1: number, y0: number, y1: number, r: number): Pt[][] {
  const rows: Pt[] = [[y0, r], [y0 + 0.13 * r, r * 0.5], [y0 + 0.5 * r, r * 0.13], [y0 + r, 0], [(y0 + y1) / 2, 0], [y1 - r, 0], [y1 - 0.5 * r, r * 0.13], [y1 - 0.13 * r, r * 0.5], [y1, r]];
  return between(sides(rows.map(([y, k]): Pt => [d0 + k, y])), sides(rows.map(([y, k]): Pt => [d1 - k, y])));
}
/** A thin joint round an upright rectangle on the cab's side, following its curve. */
function sideRing(d0: number, d1: number, y0: number, y1: number, r: number, w: number): Pt[][] {
  const p = rounded(d0, d1, y0, y1, r), out: Pt[] = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  out.push(p[0]!);
  return line(sides(out), w);
}

// ---------------------------------------------------------------------------
// the paint

/** The red line's front edge behind the cab, [d, y], from its foot on the skirt's top; the coach body carries it on (cp3500Car.ts). */
export const RED_FRONT: readonly Pt[] = [[1.74, 0.99], [2.6, 1.545], [3.36, 1.99], [4.0, 2.33], [4.78, 2.7], [5.6, 3.03], [6.1, 3.22], [6.7, 3.44], [7.25, 3.6], [7.8, 3.68], [8.3, 3.69]];

/** The foot of the blue cap over the white cab: beside the name band, round the corner and back over the cab's shoulder, [z, y] then [d, y]. */
const CAP_FRONT: readonly Pt[] = [[1.02, 3.245], [1.035, 3.36], [1.05, 3.5]];
const CAP_SIDE: readonly Pt[] = [[0.98, 3.64], [1.2, 3.74], [1.5, 3.8], [JOIN + 0.05, 3.82]];
/** The lamp units: their middle and half size, [z, y]; the lamps in each from outside in, [z, y, r]. */
export const LAMP = { z: 0.622, y: 1.61, a: 0.325, b: 0.15 } as const;
export const LAMPS: ReadonlyArray<{ mat: string; z: number; r: number }> = [{ mat: "lampHead", z: 0.79, r: 0.078 }, { mat: "lampRed", z: 0.62, r: 0.062 }, { mat: "lampAmber", z: 0.475, r: 0.062 }];
/** The coupler's opening: its half width, top, and the rounding of its upper corners. */
export const OPENING = { hw: 0.655, top: 1.42, r: 0.09 } as const;

/** The nose's fields on side s (+1 the train's right): the crew door stands on the right only. */
function fieldsOf(s: number): Field[] {
  const f: Field[] = [];
  const add = (mat: string, parts: Pt[][]): void => { f.push({ mat, parts }); };
  const centre = (y: number): Pt => ofFront(0, y);
  const { hw, top, r } = OPENING;
  // the opening, half of it, and the bevelled rim round it
  const mouth = (g: number): Pt[] => [[0, top + g], [hw - r, top + g], [hw - r * 0.5 + g * 0.5, top - r * 0.13 + g * 0.87], [hw - r * 0.13 + g * 0.87, top - r * 0.5 + g * 0.5], [hw + g, top - r], [hw + g, 1.1], [hw + g, 0.8], [hw + g - 0.02, 0.6]];
  const under = (p: readonly Pt[]): Pt[][] => { const q = fronts(p); return between(q, q.map((a): Pt => [0, Math.min(a[1], a[1])])); };
  add("", under(mouth(0)));
  add("rim", under(mouth(0.042)));
  // the lamp units: three lamps behind one pane in a riveted white frame
  for (const l of LAMPS) {
    add(l.mat, [fronts(oval([l.z, LAMP.y], l.r * 0.8, l.r * 0.8, 12))]);
    add("lampRing", [fronts(oval([l.z, LAMP.y], l.r, l.r, 12))]);
  }
  const plate = (a: number, b: number, k: number): Pt[] => fronts(rounded(LAMP.z - a, LAMP.z + a, LAMP.y - b, LAMP.y + b, k));
  add("lampBay", [plate(LAMP.a - 0.055, LAMP.b - 0.042, 0.1)]);
  add("frameW", [plate(LAMP.a, LAMP.b, 0.14)]);
  add("seam", [plate(LAMP.a + 0.014, LAMP.b + 0.014, 0.152)]);
  // the ledge's crease under the windscreen
  add("crease", line(fronts([[0, 1.785], [0.2, 1.79], [0.42, 1.812], [0.62, 1.86], [0.8, 1.925], [0.93, 1.985], [1.04, 1.995]]), 0.016));
  // the windscreen, the display over it, the white between them
  add("screenGlass", between(fronts([[0, 2.175], [0.35, 2.175], [0.65, 2.175], [0.985, 2.175]]), fronts([[0, 2.985], [0.35, 2.985], [0.65, 2.985], [0.985, 2.985]])));
  add("rubberG", between(fronts([[0, 2.15], [0.35, 2.15], [0.65, 2.15], [1.01, 2.15]]), fronts([[0, 3.005], [0.35, 3.005], [0.65, 3.005], [1.01, 3.005]])));
  add("displayGlass", between(fronts([[0, 3.07], [0.4, 3.07], [0.72, 3.07]]), fronts([[0, 3.185], [0.4, 3.185], [0.72, 3.185]])));
  add("rubberG", between(fronts([[0, 3.055], [0.4, 3.055], [0.735, 3.055]]), fronts([[0, 3.2], [0.4, 3.2], [0.735, 3.2]])));
  // the shadow under the cap's lip; the name band and the cap
  const lip: Pt[] = PLAN.slice(0, 6).map(([q]): Pt => { const { hw: h, dep } = plan(3.474); return [h * q + dep * edgeAt(PLAN, q), 0]; });
  add("capGap", between(lip.map((p, i): Pt => [p[0], 3.438 + 0.004 * i]), lip.map((p): Pt => [p[0], 3.4761])));
  const edge = curve([...fronts(CAP_FRONT), ...sides(CAP_SIDE)], 3), foot = edge[0]!;
  add("blue", [...between(edge.slice(0, 7), edge.slice(0, 7).map((p): Pt => [0, p[1]])), ...between(edge.slice(6), edge.slice(6).map((p): Pt => [p[0], BODY.C + 0.01])), [[0, edge[6]![1]], edge[6]!, [edge[6]![0], BODY.C + 0.01], [0, BODY.C + 0.01]]]);
  add("seam", line([centre(3.225), [foot[0] * 0.5, 3.225], [foot[0], 3.225], ...sides([[0.95, 3.222], [1.3, 3.222]])], 0.01));
  // the cab's side: the tall round-ended window, on the right in the crew door
  add("cabGlass", sidePane(1.315, 1.655, 2.06, 2.93, 0.11));
  add("rubberG", sidePane(1.28, 1.69, 2.02, 2.97, 0.14));
  if (s > 0) add("seam", sideRing(1.21, 1.76, 1.19, 3.06, 0.05, 0.016));
  else add("seam", line(sides([0.76, 1.0, 1.2, 1.5, 1.785, 2.0, 2.2, 2.6, 3.0, 3.2].map((y): Pt => [1.16, y])), 0.012));
  // the hatch before it, the sockets low on the cheek
  add("seam", sideRing(0.68, 1.05, 2.3, 2.76, 0.012, 0.014));
  for (const d of [0.74, 1.01]) {
    const [u, v] = ofSide(d, 1.03), k = d < 0.8 ? 1.15 : 1;
    add("bay", [oval([u, v], 0.018, 0.018, 8)]);
    add("lampRing", [oval([u, v], 0.05 * k, 0.05 * k, 14)]);
    add("seam", [oval([u, v], 0.062 * k, 0.062 * k, 14)]);
    add("rim", [oval([u, v], 0.082 * k, 0.082 * k, 14)]);
  }
  return f;
}

const ROWS: readonly number[] = [...new Set([...PROFILE.map((p) => p[0]), 1.46, 1.95, 2.55, ...ROOF.map((p) => p[1])])].sort((a, b) => a - b);
/** The rows across the straight side behind the corner. */
const RUN: readonly number[] = [0.5, 1];
/** The chart place of column j on row v. */
function column(v: number, j: number): number {
  const { hw, dep, d0 } = plan(v);
  if (j < PLAN.length) return hw * PLAN[j]![0] + dep * PLAN[j]![1];
  return hw + dep + Math.max(0, JOIN - d0 - dep) * RUN[j - PLAN.length]!;
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

/** The skin of side s: every grid triangle cut by the paint. */
function skin(m: MeshBuilder, X: At, s: number, fields: readonly Fitted[]): void {
  const found = new Map<string, Vec3[]>(), cols = PLAN.length + RUN.length, e = Math.sign(X(0) - X(1));
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < cols; j++) {
    const v0 = ROWS[i]!, v1 = ROWS[i + 1]!;
    const a: Pt = [column(v0, j), v0], b: Pt = [column(v0, j + 1), v0], c: Pt = [column(v1, j + 1), v1], d: Pt = [column(v1, j), v1];
    for (const t of [[a, b, c], [a, c, d]] as Pt[][]) {
      const area = areaOf(t);
      if (area < 1e-7) continue;
      const P = t.map((q) => nosePoint(q[0], q[1]));
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0]!, q, t[2]!]) / area, k2 = areaOf([t[0]!, t[1]!, q]) / area, k0 = 1 - k1 - k2;
        return [P[0]![0] * k0 + P[1]![0] * k1 + P[2]![0] * k2, P[0]![1] * k0 + P[1]![1] * k1 + P[2]![1] * k2, P[0]![2] * k0 + P[1]![2] * k1 + P[2]![2] * k2];
      };
      cutCell(t, fields, "white", (mat, poly) => {
        if (mat === "") return;
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (let i = 0; i < list.length; i += 3) {
      const place = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      const a = place(list[i]!), b = place(list[i + 1]!), c = place(list[i + 2]!), n = cross(sub(b, a), sub(c, a)), k = -s * e;
      m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
    }
  });
}

/** A point `proud` off the skin at chart place (u, v) on side s (u may run negative across the centre line). */
function off(X: At, u: number, v: number, s: number, proud: number): Vec3 {
  const q = Math.abs(u), sd = u < 0 ? -s : s, h = 0.02, p = nosePoint(q, v);
  const n = cross(sub(nosePoint(q + h, v), nosePoint(Math.max(0, q - h), v)), sub(nosePoint(q, Math.min(BODY.C, v + h)), nosePoint(q, v - h)));
  const k = proud / (Math.hypot(n[0], n[1], n[2]) || 1);
  return [X(p[0] + n[0] * k), p[1] + n[1] * k, sd * (p[2] + n[2] * k)];
}

// ---------------------------------------------------------------------------
// the name

/** The operator's name in its lower-case letters, strokes on a cell one x-height tall. */
const NAME: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.84, 1.36], [0.66, 1.4], [0.49, 1.32], [0.43, 1.1], [0.4, -0.12], [0.3, -0.42], [0.08, -0.46]], [[0.12, 0.98], [0.78, 0.98]]],
  [[[0.12, 0.5], [0.84, 0.56], [0.8, 0.84], [0.56, 1], [0.3, 0.9], [0.1, 0.6], [0.1, 0.32], [0.24, 0.06], [0.5, 0], [0.8, 0.1]]],
  [[[0.22, 1], [0.2, 0]], [[0.22, 0.58], [0.42, 0.88], [0.72, 0.98]]],
  [[[0.4, 1.36], [0.38, 0.22], [0.5, 0.02], [0.76, 0.05]], [[0.1, 0.98], [0.78, 0.98]]],
  [[[0.84, 0.9], [0.54, 1], [0.24, 0.84], [0.08, 0.46], [0.16, 0.1], [0.38, 0.02], [0.62, 0.2], [0.82, 0.56]], [[0.88, 1], [0.82, 0.16], [0.96, 0.02]]],
  [[[0.84, 0.9], [0.54, 1], [0.24, 0.84], [0.08, 0.46], [0.16, 0.1], [0.38, 0.02], [0.62, 0.2], [0.82, 0.56]], [[0.88, 1], [0.82, -0.08], [0.66, -0.4], [0.36, -0.48], [0.06, -0.36]]],
  [[[0.14, 1], [0.1, 0.26], [0.26, 0.02], [0.5, 0.06], [0.8, 0.5]], [[0.86, 1], [0.82, 0]]],
  [[[0.8, 0.88], [0.52, 1], [0.24, 0.86], [0.24, 0.66], [0.66, 0.4], [0.72, 0.18], [0.46, 0], [0.12, 0.08]]],
];
/** The room each letter takes, in letter widths. */
const ADVANCE: readonly number[] = [0.62, 0.95, 0.72, 0.7, 1.02, 1.02, 0.98, 0.82];
/** The name as triangles [u, v] centred on u = 0: x-height h, letters w wide and `gap` further apart, leaning forward. */
export function nameStrokes(h: number, w: number, gap: number, stroke: number): Pt[] {
  const out: Pt[] = [];
  let u0 = -(ADVANCE.reduce((a, b) => a + b, 0) * w + (NAME.length - 1) * gap) / 2;
  NAME.forEach((letter, i) => {
    const at = u0 - (i === 0 ? 0.1 : i === 3 ? 0.08 : 0) * w;
    for (const st of letter) for (const tri of line(st.map(([u, v]): Pt => [at + u * w + (v - 0.5) * h * 0.24, v * h]), stroke)) for (const p of tri) out.push(p);
    u0 += ADVANCE[i]! * w + gap;
  });
  return out;
}

/** The operator's mark: the red bridge tower over the dark blue bow, strokes [u, v] in its height. */
const TOWER: ReadonlyArray<readonly Pt[]> = [[[0.42, 0.42], [0.42, 0.9]], [[0.78, 0.04], [0.68, 1]], [[0.42, 0.88], [0.76, 0.42]], [[0.42, 0.44], [0.7, 0.82]]];
const BOW: ReadonlyArray<readonly Pt[]> = [[[0.62, 0.36], [0.24, 0.38], [0.1, 0.24], [0.04, 0.05], [0.72, 0.03]]];

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  // facing the train the reader's right is z = -e
  const front = (r: number, y: number, proud: number): Vec3 => { const q = ofFront(Math.abs(r), y); return off(X, r < 0 ? -q[0] : q[0], q[1], -e, proud); };
  m.scope("name", () => m.facets("letter", nameStrokes(0.112, 0.13, 0.122, 0.034).map(([r, v]) => front(r, 3.306 + v, 0.008)), [e, 0, 0]));
  m.scope("display text", () => {
    const tris: Pt[] = [];
    for (const [r, w] of [[-0.4, 0.16], [-0.18, 0.12], [0.05, 0.2], [0.33, 0.17]] as Pt[]) tris.push(...line([[r, 3.128], [r + w, 3.128]], 0.03).flat());
    m.facets("ledText", tris.map(([r, y]) => front(r, y, 0.004)), [e, 0, 0]);
  });
  // two wipers, their arms from pivots under the glass
  m.scope("wipers", () => {
    for (const [p, q] of [[-0.06, -0.86], [0.7, -0.1]] as Pt[]) {
      m.rod("wiper", front(p, 2.09, 0), front(p, 2.09, 0.055), 0.032, 8);
      m.rod("wiper", front(p, 2.09, 0.045), front(p - 0.36, 2.23, 0.045), 0.017, 5);
      m.rod("wiper", front(p - 0.02, 2.205, 0.03), front(q, 2.215, 0.03), 0.016, 4);
    }
  });
  for (const s of [1, -1]) {
    // the mark reads the same way on both cheeks
    const dir = -e * s, mark = (mat: string, tris: readonly Pt[], d0: number, y0: number): void => m.facets(mat, tris.map(([u, v]) => { const q = ofSide(d0 + dir * u, y0 + v); return off(X, q[0], q[1], s, 0.012); }), [0, 0, s]);
    const strokes = (l: ReadonlyArray<readonly Pt[]>, w: number): Pt[] => l.flatMap((st) => line(st.map(([u, v]): Pt => [(u - 0.45) * 0.31, v * 0.31]), w).flat());
    m.scope("mark", () => {
      mark("markRed", strokes(TOWER, 0.022), 0.9, 1.94);
      mark("markBlue", strokes(BOW, 0.02), 0.9, 1.94);
      mark("markBlue", nameStrokes(0.066, 0.056, 0.007, 0.015), 0.9, 1.78);
    });
    // the red line's foot runs out over the join
    m.scope("line foot", () => m.facets("red", [[1.752, 0.99], [JOIN + 0.002, 0.99], [JOIN + 0.002, edgeAt(curve(RED_FRONT, 2), JOIN)]].map(([d, y]): Vec3 => [X(d!), y!, s * (BODY.W + 0.0045)]), [0, 0, s]));
    // the rivets round the lamp units' frames
    m.scope("rivets", () => {
      const p: Pt[] = [];
      for (const [a, b] of [[-0.2, 1], [0, 1], [0.2, 1], [-0.2, -1], [0, -1], [0.2, -1]] as Pt[]) p.push(ofFront(LAMP.z + a, LAMP.y + b * (LAMP.b - 0.022)));
      for (const a of [-1, 1]) p.push(ofFront(LAMP.z + a * (LAMP.a - 0.028), LAMP.y));
      m.facets("seam", p.flatMap(([u, v]): Vec3[] => [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].map(([a, b]) => off(X, u + a! * 0.008, v + b! * 0.008, s, 0.003))), [e, 0, 0]);
    });
  }
}

/** The black recess behind the opening, the automatic coupler with its cover box. */
function coupler(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const { hw, top } = OPENING;
  m.scope("coupler bay", () => {
    block(m, "bay", ...span(1.2, 1.26), FOOT, top + 0.05, -hw - 0.04, hw + 0.04);
    block(m, "bay", ...span(0.35, 1.2), top + 0.005, top + 0.05, -hw - 0.04, hw + 0.04);
    for (const s of [1, -1]) block(m, "bay", ...span(0.375, 1.2), FOOT + 0.02, top, ...side(s, hw + 0.004, hw + 0.04));
    // a beam across the back, pipes on it
    block(m, "bayPipe", ...span(1.1, 1.195), 0.92, 1.12, -0.6, 0.6);
    for (const z of [-0.5, -0.38, 0.4, 0.52]) m.rod("bayPipe", [X(1.08), 0.7, z], [X(1.08), 1.38, z], 0.022, 4);
  });
  m.scope("coupler", () => {
    block(m, "couplerG", ...span(0.36, 1.1), 0.86, 1.02, -0.13, 0.13);
    // the head: a square plate, a cone beside a funnel
    block(m, "couplerG", ...span(0.06, 0.36), 0.8, 1.13, -0.215, 0.215);
    for (const [z, mat, r0, r1, d] of [[0.1, "cover", 0.095, 0.04, 0.0], [-0.1, "bay", 0.095, 0.095, 0.052]] as Array<[number, string, number, number, number]>) {
      const a = ngon(12, r0, 0, z * e, 0.98), b = ngon(12, r1, 0, z * e, 0.98);
      if (e > 0) m.sweep(mat, "x", a, X(0.06), b, X(d)); else m.sweep(mat, "x", b, X(d), a, X(0.06));
    }
    // the electric coupler's cover over it, a roller-shaped box
    const roll = ngon(10, 0.075, 0, X(0.34), 1.235);
    m.sweep("cover", "z", roll, -0.26, roll, 0.26);
    block(m, "couplerG", ...span(0.24, 0.5), 1.12, 1.18, -0.2, 0.2);
    // the uncoupling handle hanging down, the air hoses
    m.rod("cover", [X(0.2), 0.8, -0.14], [X(0.2), 0.52, -0.14], 0.02, 5);
    for (const s of [1, -1]) {
      m.rod("hose", [X(0.5), 1.0, s * 0.3], [X(0.72), 0.78, s * 0.42], 0.026, 6);
      m.rod("hose", [X(0.72), 0.78, s * 0.42], [X(1.1), 0.95, s * 0.44], 0.026, 6);
    }
  });
}

/** The snow plough under the chin, a wide plate folded back from its middle: [d, z] along its face, its foot and top there. */
const PLOUGH: ReadonlyArray<readonly [number, number, number, number]> = [[0.6, 0, 0.14, 0.55], [0.76, 0.62, 0.14, 0.47], [0.9, 0.98, 0.15, 0.43], [1.24, 1.04, 0.16, 0.43]];
function plough(m: MeshBuilder, X: At): void {
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < PLOUGH.length; i++) {
      const p = PLOUGH[i]!, q = PLOUGH[i + 1]!;
      m.slab("plough", [[X(p[0] - 0.06), p[2], s * p[1]], [X(q[0] - 0.06), q[2], s * q[1]], [X(q[0]), q[3], s * q[1]], [X(p[0]), p[3], s * p[1]]], [X(1) - X(0.96), 0, 0]);
    }
    const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    // its brackets up to the frame
    for (const s of [1, -1]) {
      block(m, "plough", ...span(0.86, 1.2), 0.3, 0.63, ...side(s, 0.87, 0.95));
    }
  });
  m.scope("nose frame", () => {
    const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    // the chin and the cab closed from below, from the bay out to the skin's lower edge, and the buffer beam before the wheels
    const hem = [0.74, 1.0, 1.25, 1.42, 1.56, 1.7, 1.84, 1.95, 2.07, 2.33, 2.8, 2.88, 2.96].map((u) => nosePoint(Math.min(u, ofSide(JOIN, BODY.A + 0.012)[0]), FOOT + 0.012));
    for (const s of [1, -1]) for (let i = 0; i + 1 < hem.length; i++) {
      const a = hem[i]!, b = hem[i + 1]!;
      const p: Vec3 = [X(a[0]), a[1], s * (a[2] - 0.012)], q: Vec3 = [X(b[0]), b[1], s * (b[2] - 0.012)], pi: Vec3 = [X(a[0]), a[1], s * 0.66], qi: Vec3 = [X(b[0]), b[1], s * 0.66];
      m.facets("under", [p, q, qi, p, qi, pi], [0, -1, 0]);
    }
    block(m, "under", ...span(0.96, 1.258), 0.4, 0.638, -0.86, 0.86);
    block(m, "under", ...span(1.255, 1.48), 0.26, 0.99, -1.1, 1.1);
    block(m, "under", ...span(1.481, 1.6), 0.93, 0.99, -1.28, 1.28);
    block(m, "under", ...span(1.601, JOIN), 0.96, 0.996, -1.4, 1.4);
  });
}

/** The nose from the coupling plane to the join, X the place of d behind that plane. */
export function drawCp3500Nose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right skin" : "left skin", () => skin(m, X, s, fit(fieldsOf(s))));
    details(m, X);
    coupler(m, X);
    plough(m, X);
  });
}

/** The nose's own fields for a test: what lies on side s, by material. */
export const noseFields = (s: number): Field[] => fieldsOf(s);
