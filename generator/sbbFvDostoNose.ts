// The nose of SBB's FV-Dosto (RABe 502, Bombardier's Twindexx): a long face raked back about 45 degrees
// under a black dome, its screen, silver rim and red side bands on one swept surface. Measured with
// cameras solved on three photographs - 502 403 at Velim from the right, 502 203 at Ossingen and
// 502 405 at Zurich from the left (assets/sbb-fv-dosto/SOURCES.md) - whose points agree to about 3 cm,
// and on the dimensioned type sketch's true side view: from the screen's foot (0.5 m behind the coupling
// plane, 2.2 m up) to its head (1.75 m, 3.6 m) and on to 2.5 m, 4.0 m the centre line rises at 42 to 48 degrees,
// steeper only below the screen; it meets the cab's roof (4.33 m) 3.95 m back.
//
// Heights above the rail, d metres behind the coupling plane, z across. Every height v has a plan curve;
// the paint lies on a flat chart (u, v), u the way from the centre line along that curve, and is cut into
// the skin (atWestbahnKissPaint.ts), never laid on it.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { EMBLEM } from "./sbbKissNose.ts";
import { areaOf, between, curve, cutCell, fit, line, oval, type Field } from "./atWestbahnKissPaint.ts";

/** The body's section: half width, belly, the height the side starts to lean in, the crown; the dark side's foot B and the arches' height A. */
export const BODY = { W: 1.4, Y: 1.2, S: 3.1, C: 4.6, B: 0.47, A: 0.98 } as const;
/** The side above S: leaning in past the upper windows, a chamfer at 45 degrees, the flat top, [z, y]. */
export const ROOF: readonly Pt[] = [[1.39, 3.35], [1.355, 3.55], [1.295, 3.71], [1.2, 3.87], [1.07, 4.03], [0.7, 4.5], [0.6, 4.57]];
/** The cab's crown and that of the roof ahead of the upper deck, where the pantograph stands. */
export const CAB_C = 4.33;
/** Above this height the cab's roof is the car's pressed lower. */
const FLAT = 3.87;
/** A roof height of the car's section at the lower crown c. */
export const lowered = (y: number, c: number): number => (y <= FLAT ? y : FLAT + ((y - FLAT) * (c - FLAT)) / (BODY.C - FLAT));
/** The nose's join with the coach body: the cab's joint, over the leading axle. */
export const JOIN = 3.95;
/** The dark lower band's upper edge; the white's, under the roof's grey. */
export const DARK = 1.31;
export const WHITE = 3.66;
/** The unit of the Zurich photograph. */
export const NUMBER = "502 405";

/** The centre line, [v, d]. */
const PROFILE: readonly Pt[] = [
  [BODY.B, 0.66], [0.55, 0.38], [0.65, 0.2], [0.79, 0.08], [0.92, 0.02], [1.02, 0], [1.2, 0.01], [1.43, 0.06], [1.66, 0.16], [1.91, 0.31], [2.2, 0.5], [2.71, 0.89], [3.03, 1.18], [3.27, 1.41], [3.5, 1.65],
  [3.79, 2.06], [4.0, 2.47], [4.13, 2.82], [4.24, 3.22], [4.3, 3.6], [CAB_C, JOIN],
];
/** The plan, [how far behind the centre line, z], at three heights: nearly flat between the lamps, a soft ridge at the red's front, then the long sweep out to the full width. */
const FALL: readonly number[] = [0, 0.035, 0.1, 0.2, 0.35, 0.75, 1.1, 1.5, 2.2, 3.2];
const PLAN: ReadonlyArray<readonly [number, readonly number[]]> = [
  [1.4, [0, 0.4, 0.66, 0.82, 0.93, 1.09, 1.18, 1.255, 1.33, 1.375]],
  [2.6, [0, 0.45, 0.78, 0.94, 1.05, 1.22, 1.3, 1.345, 1.385, 1.398]],
  [3.6, [0, 0.55, 0.87, 1.0, 1.08, 1.2, 1.265, 1.305, 1.335, 1.34]],
];
/** The dome's plan over 3.6 m: [share of the way back to the join, share of the half width]. */
const DOME_PLAN: readonly Pt[] = [[0, 0], [0.016, 0.41], [0.045, 0.65], [0.09, 0.746], [0.16, 0.806], [0.34, 0.895], [0.5, 0.94], [0.68, 0.97], [1, 1]];
/** The lower edge, [d, y]: level round the chin, rising ahead of the leading wheels. */
const HEM: readonly Pt[] = [[2.6, BODY.B], [2.85, 0.56], [3.1, 0.71], [3.3, 0.84], [3.45, 0.92], [3.6, BODY.A - 0.02], [JOIN, BODY.A]];

/** The half width at the join by height: the car's own section at the cab's crown. */
export const HALF: readonly Pt[] = [[BODY.B, BODY.W], [BODY.S, BODY.W], ...ROOF.map(([z, y]): Pt => [lowered(y, CAB_C), z]), [CAB_C, 0.01]];

/** The plan curve at height v: [z, d] from the centre line to the join. */
function planAt(v: number): Pt[] {
  const d0 = edgeAt(PROFILE, v), hw = edgeAt(HALF, v), run = JOIN - d0;
  if (v >= 3.6) return DOME_PLAN.map(([f, q]): Pt => [q * hw, d0 + f * run]);
  const k = v <= PLAN[1]![0] ? 0 : 1, [y0, a] = PLAN[k]!, [y1, b] = PLAN[k + 1]!, t = Math.max(0, Math.min(1, (v - y0) / (y1 - y0)));
  // under the tip the chin draws in, a bowl
  const chin = v < 1.02 ? 1 - 0.14 * ((1.02 - v) / (1.02 - BODY.B)) ** 2 : 1;
  const out = FALL.map((f, i): Pt => { const z = a[i]! + (b[i]! - a[i]!) * t, q = f / run; return [Math.min(hw, z * (chin + (1 - chin) * Math.min(1, q * 1.5))), d0 + f]; }).filter((p) => p[1] < JOIN - 0.05);
  out.push([hw, JOIN]);
  return out;
}
const heightAt = (v: number, d: number): number => { if (v >= BODY.A) return v; const h = edgeAt(HEM, d); return h + ((BODY.A - h) * (v - BODY.B)) / (BODY.A - BODY.B); };
const planHeight = (y: number, d: number): number => { if (y >= BODY.A) return Math.min(CAB_C, y); const h = edgeAt(HEM, d); return h > BODY.A - 1e-6 ? BODY.A : BODY.B + (Math.max(0, y - h) / (BODY.A - h)) * (BODY.A - BODY.B); };

/** A point of the nose at chart place (u, v): [d, y, z >= 0]. */
export function nosePoint(u: number, v: number): Vec3 {
  const p = planAt(v);
  let way = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const l = Math.hypot(p[i + 1]![0] - p[i]![0], p[i + 1]![1] - p[i]![1]);
    if (u <= way + l || i + 2 === p.length) {
      const t = (u - way) / Math.max(1e-9, l), d = p[i]![1] + (p[i + 1]![1] - p[i]![1]) * t;
      return [d, heightAt(v, d), p[i]![0] + (p[i + 1]![0] - p[i]![0]) * t];
    }
    way += l;
  }
  return [JOIN, heightAt(v, JOIN), edgeAt(HALF, v)];
}
/** The way along the plan curve at v to where its coordinate k (0 the z, 1 the d) reaches q. */
function wayTo(v: number, k: 0 | 1, q: number): number {
  const p = planAt(v);
  let way = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const l = Math.hypot(p[i + 1]![0] - p[i]![0], p[i + 1]![1] - p[i]![1]), a = p[i]![k], b = p[i + 1]![k];
    if (q <= b && b > a) return way + (Math.max(0, q - a) / (b - a)) * l;
    way += l;
  }
  return k === 1 ? way + (q - JOIN) : way;
}
/** The chart place of the point z across at height y (on the front). */
export function ofFront(z: number, y: number): Pt {
  let v = y;
  for (let k = 0; k < 6; k++) v = planHeight(y, nosePoint(wayTo(v, 0, z), v)[0]);
  return [wayTo(v, 0, z), v];
}
/** The chart place of the point d behind the coupling plane at height y (on the sides); ahead of the surface the centre line. */
export function ofSide(d: number, y: number): Pt { const v = planHeight(y, d); return [wayTo(v, 1, d), v]; }
const fronts = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]) => ofFront(z, y));
const sides = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]) => ofSide(d, y));

// ---------------------------------------------------------------------------
// the paint, [z, y] on the front (ofFront) and [d, y] on the sides (ofSide)

/** The silver rim's inner and outer edge, from the panel under the emblem up beside the screen to the dome. */
const RIM_IN: readonly Pt[] = [[0.43, 1.279], [0.5, 1.315], [0.555, 1.42], [0.665, 1.73], [0.76, 2.05], [0.857, 2.55], [0.925, 2.99], [0.972, 3.32], [1.005, 3.56]];
const RIM_OUT: readonly Pt[] = [[0.44, 1.048], [0.545, 1.11], [0.635, 1.32], [0.77, 1.75], [0.83, 2.04], [0.942, 2.57], [1.0, 2.99], [1.012, 3.32], [1.026, 3.56]];
/** The red's lower edge over the black chin: level across the front, rising over the hatch to the white's point. */
const CHIN: readonly Pt[] = [[0, 0.797], [0.24, 0.797], [0.45, 0.8], [0.62, 0.812], [0.787, 0.877]];
const CHIN_SIDE: readonly Pt[] = [[0.42, 0.967], [0.61, 1.085], [0.85, 1.19], [1.2, 1.315]];
/** The black sweep on the cab's side: its front edge against the red, its back edge one straight line over the white. */
export const RED_EDGE: readonly Pt[] = [[1.2, 1.315], [1.28, 1.61], [1.39, 1.86], [1.55, 2.15], [1.76, 2.42], [2.03, 2.68], [2.4, 2.95], [2.94, 3.24], [3.5, 3.47], [JOIN + 0.05, 3.565]];
export const sweepAt = (d: number): number => (d < 3.97 ? 1.315 + ((d - 1.2) * 1.345) / 2.77 : 2.66 + ((d - 3.97) * 1.03) / 2.33);
/** The dome's edge against the red, over the shoulder and along the roof, [d, y]. */
const DOME_SIDE: readonly Pt[] = [[2.08, 3.63], [2.35, 3.755], [2.65, 3.86], [3.05, 3.975], [3.5, 4.07], [JOIN + 0.02, 4.125]];
/** The lamp unit's clear cover, [z, y]: a slanted wedge tucked under the screen's corner. */
const LAMP: readonly Pt[] = [[0.4, 1.755], [0.648, 1.755], [0.738, 2.068], [0.61, 2.046], [0.535, 1.98]];

function fieldsOf(): Field[] {
  const f: Field[] = [];
  const add = (mat: string, parts: Pt[][]): void => { f.push({ mat, parts }); };
  const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
  /** Between two heights, half widths z0 at the foot and z1 at the head. */
  const trapeze = (z0: number, z1: number, y0: number, y1: number): Pt[][] => between(fronts([[0, y0], [z0 / 2, y0], [z0, y0]]), fronts([[0, y1], [z1 / 2, y1], [z1, y1]]));
  /** Between an edge and the centre line. */
  const inside = (edge: readonly Pt[]): Pt[][] => between(edge, edge.map((p): Pt => [0, p[1]]));
  // joints: the lid under the lamps, the red hatch behind the ridge, the dark skirt's flap, the cab's joint
  add("seamN", [
    ...line(fronts([[0, 1.715], [0.4, 1.733], [0.66, 1.745], [0.905, 1.782]]), 0.013),
    ...line(fronts([[0.905, 1.782], [0.935, 1.45], [0.94, 1.1]]), 0.022), ...line(sides([[0.43, 1.1], [0.42, 0.957], [0.5, 0.668]]), 0.018),
    ...line(sides(curve([[0.52, 1.775], [0.69, 1.665], [0.81, 1.49], [0.85, 1.19], [0.87, 0.87], [1.02, 0.57]], 2)), 0.012),
    ...line(sides([[JOIN - 0.012, BODY.A], [JOIN - 0.012, 2.2], [JOIN - 0.012, 3.3], [JOIN - 0.012, 3.72], [JOIN - 0.012, 4.125]]), 0.02),
  ]);
  add("seamDark", [
    ...line(sides([[0.87, 1.045], [1.9, 1.042], [JOIN, 1.035]]), 0.012),
    ...line(sides([[1.04, 0.56], [1.02, 0.92], [2.26, 0.92], [2.3, 0.53]]), 0.012),
  ]);
  add("jointG", [...line(sides([[2.42, 1.41], [2.72, 1.41], [2.72, 1.65], [2.42, 1.65], [2.42, 1.41]]), 0.012)]);
  // the lamp unit: the projector in its bright bowl, the field of LEDs under it, a tail lamp at its inner end
  const disc = (mat: string, r: number, n: number): void => add(mat, [oval(ofFront(0.622, 1.94), r, r, n)]);
  disc("lampHead", 0.062, 12); disc("lampRing", 0.08, 14);
  add("lampTail", [fronts([[0.415, 1.767], [0.475, 1.767], [0.51, 1.86], [0.468, 1.86]])]);
  add("led", [fronts([[0.49, 1.767], [0.637, 1.767], [0.664, 1.86], [0.524, 1.86]])]);
  add("lampClear", fan(fronts(LAMP)));
  // the upper head lamp in its trapeze window over the screen
  add("lampHead", trapeze(0.09, 0.066, 3.64, 3.79));
  add("lampGlass", trapeze(0.17, 0.12, 3.615, 3.815));
  // the screen: the destination display behind its head, the clear pane, both within the black
  add("displayG", trapeze(0.84, 0.86, 3.285, 3.475));
  add("screenGlass", [...trapeze(0.68, 0.81, 2.26, 3.225)]);
  add("seamDark", [...line(fronts([[0, 2.098], [0.4, 2.115], [0.72, 2.16], [0.785, 2.23], [0.9, 2.9], [0.97, 3.44], [0.95, 3.53], [0.5, 3.545], [0, 3.548]]), 0.012)]);
  const rin = curve(fronts(RIM_IN), 2), rout = curve(fronts(RIM_OUT), 2);
  add("cabMask", inside(rin));
  add("silver", inside(rout));
  // the black dome from the screen's head to the joint
  const up = [ofFront(1.026, 3.56), ...sides(DOME_SIDE)];
  add("dome", [...inside(up), [[0, up[up.length - 1]![1]], up[up.length - 1]!, [up[up.length - 1]![0], CAB_C + 0.01], [0, CAB_C + 0.01]]]);
  // the cab's side window: a quarter pane, a raked pillar, the rear pane with its lower corner cut
  add("cabGlass", [
    sides([[2.26, 2.37], [2.31, 2.31], [2.68, 2.312], [2.55, 2.68], [2.45, 2.61]]),
    sides([[2.75, 2.313], [3.08, 2.325], [3.5, 2.53], [3.62, 2.94], [3.55, 3.05], [3.4, 3.09], [3.16, 3.05], [2.86, 2.91], [2.61, 2.73]]),
  ]);
  add("seal", [sides([[2.19, 2.36], [2.26, 2.255], [3.1, 2.265], [3.555, 2.49], [3.69, 2.95], [3.6, 3.11], [3.41, 3.155], [3.14, 3.11], [2.83, 2.97], [2.42, 2.67]])]);
  // the black sweep, the white under it, the dark band and the chin
  const red = curve(RED_EDGE, 2);
  add("black", between(sides(red), sides(red.map((p): Pt => [p[0], sweepAt(p[0])]))));
  const w = [1.2, 1.6, 2.1, 2.7, 3.3, JOIN, JOIN + 0.2];
  add("white", between(sides(w.map((d): Pt => [d, sweepAt(d)])), sides(w.map((d): Pt => [d, DARK]))));
  const low = [...fronts(CHIN), ...sides([...CHIN_SIDE, ...w.slice(1).map((d): Pt => [d, DARK])])];
  add("dark", between(low.slice(CHIN.length + 1), low.slice(CHIN.length + 1).map((p): Pt => [p[0], BODY.B - 0.01])));
  add("chin", between(low, low.map((p): Pt => [p[0], BODY.B - 0.01])));
  return f;
}

const ROWS: readonly number[] = [BODY.B, 0.55, 0.65, 0.79, 0.92, BODY.A, 1.2, 1.43, 1.66, 1.91, 2.2, 2.45, 2.71, 2.9, BODY.S, 3.35, 3.55, 3.71, 3.79, FLAT, ...[...HALF.map((p) => p[0]).filter((y) => y > FLAT + 0.01), 4.05, 4.13, 4.2, 4.3].sort((a, b) => a - b)];
/** Behind the centre line over 3.5 m of run, and the dome's shares of the way. */
const NEAR: readonly number[] = [0, 0.035, 0.1, 0.2, 0.35, 0.75, 1.1, 1.5, 2.2, 3.0];
const FAR: readonly number[] = [0, 0.016, 0.045, 0.09, 0.16, 0.25, 0.34, 0.5, 0.68, 0.84];
/** The chart place of column j on row v. */
function column(v: number, j: number): number {
  const run = JOIN - edgeAt(PROFILE, v);
  if (j >= NEAR.length) return wayTo(v, 1, JOIN);
  return wayTo(v, 1, JOIN - run + (v >= 3.6 ? FAR[j]! * run : NEAR[j]! * Math.min(1, run / 3.5)));
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
type At = (d: number) => number;

/** The skin: every grid triangle cut by the paint. */
function skin(m: MeshBuilder, X: At): void {
  const fields = fit(fieldsOf()), found = new Map<string, Vec3[]>(), cols = NEAR.length + 1;
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < cols; j++) {
    const [v0, v1] = [ROWS[i]!, ROWS[i + 1]!];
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
      cutCell(t, fields, "red", (mat, poly) => {
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      });
    }
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const place = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
      const a = place(list[i]!), b = place(list[i + 1]!), c = place(list[i + 2]!), n = cross(sub(b, a), sub(c, a));
      const k = n[0] * ((a[0] + b[0] + c[0]) / 3 - X(3.4)) + n[1] * ((a[1] + b[1] + c[1]) / 3 - 1.6) + (n[2] * (a[2] + b[2] + c[2])) / 3 < 0 ? -1 : 1;
      m.facets(mat, [a, b, c], [n[0] * k, n[1] * k, n[2] * k]);
    }
  });
}

/** A point `proud` off the skin at chart place (u, v) on side s (u may run negative across the centre line). */
function off(X: At, u: number, v: number, s: number, proud: number): Vec3 {
  const q = Math.abs(u), sd = u < 0 ? -s : s, h = 0.02, p = nosePoint(q, v);
  const n = cross(sub(nosePoint(q + h, v), nosePoint(Math.max(0, q - h), v)), sub(nosePoint(q, Math.min(CAB_C, v + h)), nosePoint(q, v - h)));
  const l = Math.hypot(n[0], n[1], n[2]) || 1, k = ((n[0] * (p[0] - 3.4) + n[1] * (p[1] - 1.6) + n[2] * p[2] < 0 ? -1 : 1) / l) * proud;
  return [X(p[0] + n[0] * k), p[1] + n[1] * k, sd * (p[2] + n[2] * k)];
}

// ---------------------------------------------------------------------------
// what stands on the skin

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  // facing the train the reader's right is z = -e; the lettering lies across the centre line
  const at = (r: number, y: number, proud: number): Vec3 => { const q = ofFront(Math.abs(r), y); return off(X, r < 0 ? -q[0] : q[0], q[1], -e, proud); };
  const face = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([r, y]) => at(r, y, proud)), [e, 0.6, 0]);
  const text = (t: string, h: number, w: number, gap: number, stroke: number, r: number, y: number): Pt[] => strokeText(t, 0, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [r + u, y + v]);
  /** A patch of the skin in strips, to follow its curve: the reader's left and right edge at its foot and head. */
  const patch = (mat: string, [l0, r0]: Pt, [l1, r1]: Pt, y0: number, y1: number, proud: number): void => {
    const p = (i: number, k: number): Pt => { const t = k / 2; return [l0 + (l1 - l0) * t + (r0 + (r1 - r0) * t - l0 - (l1 - l0) * t) * (i / 3), y0 + (y1 - y0) * t]; };
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) face(mat, [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k), p(i + 1, k + 1), p(i, k + 1)], proud);
  };
  m.scope("emblem", () => face("mark", EMBLEM.map(([u, v]): Pt => [u * 0.165, 1.493 + v * 0.145]), 0.006));
  m.scope("display text", () => {
    for (const r of [-0.55, -0.465]) face("displayLit", [[r, 3.315], [r + 0.085, 3.315], [r + 0.085, 3.445], [r, 3.315], [r + 0.085, 3.445], [r, 3.445]], 0.007);
    face("displayG", text("IC3", 0.09, 0.034, 0.018, 0.012, -0.532, 3.335), 0.012);
    face("displayLit", text("Zurich HB", 0.105, 0.046, 0.02, 0.016, -0.34, 3.327), 0.007);
    for (const r of [-0.264, -0.233]) face("displayLit", [[r, 3.41], [r + 0.017, 3.41], [r + 0.017, 3.428], [r, 3.41], [r + 0.017, 3.428], [r, 3.428]], 0.007);
  });
  // the camera behind its dark pane beside the upper lamp, on the train's left
  m.scope("camera", () => { patch("seamDark", [0.25, 0.71], [0.3, 0.68], 3.615, 3.86, 0.004); patch("lampGlass", [0.34, 0.63], [0.38, 0.6], 3.66, 3.8, 0.008); });
  m.scope("antenna", () => {
    const [a, b, c, d, t] = [at(-0.37, 3.75, -0.01), at(-0.27, 3.75, -0.01), at(-0.27, 3.99, -0.01), at(-0.37, 3.99, -0.01), at(-0.32, 3.97, 0.17)];
    const mid: Vec3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]] as Array<[Vec3, Vec3]>) m.facets("fin", [p, q, t], sub([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], mid));
  });
  m.scope("wiper", () => {
    m.rod("wiper", at(0, 2.05, -0.01), at(0, 2.05, 0.09), 0.05, 8);
    m.rod("wiper", at(0.09, 2.03, 0.05), at(0.09, 2.03, -0.01), 0.05, 6);
    m.rod("wiper", at(-0.01, 2.05, 0.075), at(-0.43, 2.69, 0.06), 0.024, 5);
    m.rod("wiper", at(0.08, 2.05, 0.065), at(-0.28, 2.5, 0.055), 0.018, 4);
    m.rod("wiper", at(-0.44, 2.27, 0.025), at(-0.43, 2.69, 0.03), 0.026, 4);
    m.rod("wiper", at(-0.43, 2.69, 0.03), at(-0.42, 3.13, 0.025), 0.026, 4);
  });
  // the pin of the coupler's flap in the chin
  m.scope("flap pin", () => m.rod("rail", at(0.02, 0.77, -0.01), [at(0.02, 0.77, 0)[0] + e * 0.09, 0.66, at(0.02, 0.77, 0)[2]], 0.028, 6));
  for (const s of [1, -1]) {
    m.scope("mirror", () => {
      const [x0, x1] = [Math.min(X(3.68), X(3.88)), Math.max(X(3.68), X(3.88))];
      block(m, "wiper", x0, x1, 2.77, 2.89, ...side(s, 1.36, 1.43));
      block(m, "lampGlass", x0 - 0.004, x1 + 0.004, 2.79, 2.87, ...side(s, 1.4, 1.436));
    });
    // the arms of the town the unit is named after
    m.scope("arms", () => {
      const p = (d: number, y: number): Vec3 => { const q = ofSide(d, y); return off(X, q[0], q[1], s, 0.005); };
      const [a, b, c, d, t] = [p(2.06, 2.15), p(2.32, 2.15), p(2.32, 1.92), p(2.06, 1.92), p(2.19, 1.78)];
      m.facets("red", [a, b, c, a, c, d, d, c, t], [0, 0, s]);
      const y = [[2.15, 2.1], [2.23, 2.1], [2.23, 1.87], [2.15, 1.87]].map(([dd, yy]) => { const q = ofSide(dd!, yy!); return off(X, q[0], q[1], s, 0.009); });
      m.facets("yellow", [y[0]!, y[1]!, y[2]!, y[0]!, y[2]!, y[3]!], [0, 0, s]);
    });
  }
}

/** The dark sole under the chin and along the cab's side, [y, how far inside the skin's foot]. */
function sole(m: MeshBuilder, X: At): void {
  m.scope("sole", () => {
    const ring = (back: number, inset: number): Ring => {
      const half: Pt[] = [0, 0.35, 0.62, 0.78, 0.9].map((z): Pt => { const p = nosePoint(wayTo(BODY.B, 0, z), BODY.B); return [p[0] + back, p[2]]; });
      const hw = 1.4 - inset;
      const pts: Pt[] = [...half, [1.35 + back * 0.5, 1.11 - inset * 0.5], [2.1, hw - 0.09], [2.75, hw - 0.02]];
      return [...pts.slice(1).map(([d, z]): Pt => [X(d), z]).reverse(), [X(pts[0]![0]), 0], ...pts.slice(1).map(([d, z]): Pt => [X(d), -z])];
    };
    const rings: Array<[number, Ring]> = [[BODY.B + 0.012, ring(0.03, 0.03)], [0.4, ring(0.1, 0.05)], [0.27, ring(0.22, 0.16)]];
    // counter-clockwise from above, whichever way the car faces
    const wound = rings.map(([y, r]): [number, Ring] => [y, areaOf(r) < 0 ? r : [...r].reverse()]);
    m.loft("sole", wound[1]![1], wound[1]![0], wound[0]![1], wound[0]![0], true);
    m.loft("sole", wound[2]![1], wound[2]![0], wound[1]![1], wound[1]![0], false);
    m.cap("sole", wound[2]![1], wound[2]![0], false);
  });
}

/** The cab's floor and frame back to the join, the sandbox and guard iron ahead of the leading wheels. */
function frame(m: MeshBuilder, X: At): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("nose frame", () => {
    block(m, "under", ...span(1.2, 2.72), 0.49, 0.94, -1.12, 1.12);
    block(m, "under", ...span(2.721, JOIN), 0.9, 0.96, -1.36, 1.36);
    for (const s of [1, -1]) {
      block(m, "under", ...span(2.721, 2.95), 0.56, 0.899, ...side(s, 0.6, 1.3));
      block(m, "boxLid", ...span(2.76, 3.0), 0.16, 0.42, ...side(s, 0.72, 0.98));
      block(m, "bogieFrame", ...span(2.8, 2.94), 0.421, 0.56, ...side(s, 0.76, 0.92));
    }
  });
}

/** The nose from the coupling plane to the join, X the place of d behind that plane. */
export function drawDostoNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    details(m, X);
    sole(m, X);
    frame(m, X);
  });
}
