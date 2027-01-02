// The DF11's (cnDf11.ts) cab: the face leaning in under the lamps and back over them, its corners
// rounded into the sides, and the domed roof cap with the headlight sunk into its front. Drawn at the
// +x end; the caller turns it for the other one (both ends are alike).
//
// Measured through cameras fitted together to DF11 0177, 0010, 0441, 0160 and 0052 (assets/cr-df11/), the body
// 3.304 m wide as published, the residuals about 2 px (1.5 - 4 cm); DF11 0377, 0385, 0013 and 0128 were then
// resected on the same points. Across the track the drawing is 1.6 / 1.652 of the real width, so that
// the handrails stay within 3.3 m; along it 0.992, which puts the lamps on the published 20.15 m.
//
// The skin below the eave is one plan curve shifted along x by the face's profile TIP(y), so a place on
// it is (s, y): s metres round the curve from the middle of the face, + toward +z. Seen from outside,
// text runs toward -s.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { lerpTable, rect, surfacePanel, type Place } from "./czElectricKit.ts";
import { NOTICE, bars } from "./cnDf8bCab.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
export type Pt = readonly [number, number];

/** The running number (DF11 0010). */
export const DF11_NUMBER = "0010";
/** The side walls' half width; the body's foot along the machine room and under the cab; the two eaves. */
export const DF11_W = 1.6;
export const DF11_Y0 = 1.185;
export const DF11_FOOT = 1.06;
export const DF11_EAVE = 3.57;
export const DF11_CAB_EAVE = 3.61;
/** Where the cab joins the machine room (|x|): the eave steps down there. */
export const DF11_JOINT = 8.13;
/** The paint's edges on the side: the low cream stripe, then blue, a cream line, a dark blue line, cream. */
export const DF11_STRIPE: Pt = [1.601, 1.684];
export const DF11_LINES: readonly [number, number, number] = [2.541, 2.628, 2.706];
/** How far the waist lines drop from the cab door to the face, and where (x at the line's height). */
const DROP = 0.212;
const SWEEP: Pt = [8.82, 9.78];

/** The face's centre line [y, x]: the lamp band upright, 22 degrees of lean below it and above. */
export const DF11_TIP: Table = [[DF11_FOOT, 9.72], [1.5, 9.925], [2.0, 10.075], [2.28, 10.075], [DF11_CAB_EAVE, 9.545]];
/** The plan [|z|, setback behind the middle]. */
export const DF11_PLAN: Table = [[0, 0], [1.22, 0], [1.335, 0.014], [1.43, 0.052], [1.51, 0.12], [1.57, 0.22], [DF11_W, 0.36]];
/** The roof's section [y, half width], read off the silhouettes of 0441 and the edge of the radiator louvre. */
export const DF11_ROOF: Table = [[3.625, 1.598], [3.8, 1.577], [3.93, 1.53], [4.05, 1.437], [4.15, 1.318], [4.25, 1.16], [4.34, 0.975], [4.42, 0.735], [4.47, 0.44], [4.49, 0]];
/** The dome's front line over the same heights, and how far back each level's corner reaches. */
const DOME: ReadonlyArray<readonly [number, number, number]> = [[9.535, 0.36, 0], [9.42, 0.5, 0.22], [9.31, 0.66, 0.45], [9.19, 0.82, 0.65], [9.075, 0.9, 0.8], [8.95, 0.81, 0.9], [8.81, 0.67, 1], [8.64, 0.5, 1], [8.46, 0.32, 1]];

const tip = (y: number): number => lerpTable(DF11_TIP, y);

interface PlanPt { s: number; z: number; b: number; nx: number; nz: number }
const CURVE: readonly PlanPt[] = (() => {
  const out: PlanPt[] = [];
  let s = 0;
  for (let i = 0; i < DF11_PLAN.length; i++) {
    const [z, b] = DF11_PLAN[i]!;
    if (i > 0) s += Math.hypot(z - DF11_PLAN[i - 1]![0], b - DF11_PLAN[i - 1]![1]);
    let nx = 1, nz = 0;
    if (i === DF11_PLAN.length - 1) { nx = 0; nz = 1; }
    else if (i > 0) {
      const p = DF11_PLAN[i - 1]!, q = DF11_PLAN[i + 1]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      nx = (q[0] - p[0]) / l;
      nz = (q[1] - p[1]) / l;
    }
    out.push({ s, z, b, nx, nz });
  }
  return out;
})();
const LAST = CURVE[CURVE.length - 1]!;
export const S_BREAKS: readonly number[] = CURVE.flatMap((p) => (p.s === 0 ? [0] : [p.s, -p.s])).sort((a, b) => a - b);
const Y_BREAKS: readonly number[] = DF11_TIP.map(([y]) => y);

/** The point d off the skin at (s, y). */
export const onCab: Place = (s, y, d) => {
  const a = Math.abs(s), g = s < 0 ? -1 : 1;
  if (a >= LAST.s) return [tip(y) - LAST.b - (a - LAST.s), y, g * (DF11_W + d)];
  let i = 1;
  while (CURVE[i]!.s < a) i++;
  const p = CURVE[i - 1]!, q = CURVE[i]!, k = (a - p.s) / (q.s - p.s);
  const nx = p.nx + (q.nx - p.nx) * k, nz = p.nz + (q.nz - p.nz) * k;
  return [tip(y) - (p.b + (q.b - p.b) * k) + nx * d, y, g * (p.z + (q.z - p.z) * k + nz * d)];
};

/** An (s, y) outline standing on the skin from d0 to d1 off it, cut where the skin bends. */
export function panelOn(m: MeshBuilder, mat: string, poly: Ring, d0: number, d1: number): void {
  surfacePanel(m, mat, onCab, [1, 0, 0], poly, d0, d1, S_BREAKS, Y_BREAKS);
}

/** Loose (s, y) triangles on the face (lettering, stripes), d off it. */
export function trisOn(m: MeshBuilder, mat: string, tris: readonly Pt[], d: number, place: Place = onCab): void {
  m.facets(mat, tris.map(([s, y]) => place(s, y, d)), [1, 0, 0]);
}

// --- the shell -----------------------------------------------------------------------------------------

/** How far the waist lines have dropped at x. */
export function df11Drop(x: number): number {
  const t = Math.min(1, Math.max(0, (x - SWEEP[0]) / (SWEEP[1] - SWEEP[0])));
  return (DROP * (1 - Math.cos(Math.PI * t))) / 2;
}

/** The skin's upright lines from the middle of the face round to the joint: the plan's own, then along the side. */
function columns(): Array<(y: number) => [number, number]> {
  const cols: Array<(y: number) => [number, number]> = CURVE.map((p) => (y: number): [number, number] => [tip(y) - p.b, p.z]);
  // a side line leans with the corner at the front and stands upright at the joint
  const at = (y: number): number => tip(y) - LAST.b;
  for (const x of [9.45, 9.27, 9.1, 8.9, DF11_JOINT]) {
    const t = (x - DF11_JOINT) / (at(2.6) - DF11_JOINT);
    cols.push((y) => [DF11_JOINT + (at(y) - DF11_JOINT) * t, DF11_W]);
  }
  return cols;
}

function walls(m: MeshBuilder): void {
  const cols = columns(), [l0, l1, l2] = DF11_LINES;
  const rows = cols.map((c) => { const d = df11Drop(c(2.6)[0]); return [DF11_Y0, ...DF11_STRIPE, 2.0, 2.28, l0 - d, l1 - d, l2 - d, DF11_CAB_EAVE]; });
  const paint = ["blue", "cream", "blue", "blue", "blue", "cream", "line", "cream"];
  for (const g of [-1, 1])
    for (let i = 1; i < cols.length; i++)
      for (let r = 0; r < paint.length; r++) {
        const p = (c: number, y: number): Vec3 => { const [x, z] = cols[c]!(y); return [x, y, g * z]; };
        const q = [p(i - 1, rows[i - 1]![r]!), p(i, rows[i]![r]!), p(i, rows[i]![r + 1]!), p(i - 1, rows[i - 1]![r + 1]!)] as const;
        if (g > 0) { m.tri(paint[r]!, q[0], q[2], q[1]); m.tri(paint[r]!, q[0], q[3], q[2]); }
        else { m.tri(paint[r]!, q[0], q[1], q[2]); m.tri(paint[r]!, q[0], q[2], q[3]); }
      }
}

/** |s| of the side's point x at height y. */
export function df11AtX(x: number, y: number): number {
  const b = tip(y) - x;
  return b >= LAST.b ? LAST.s + b - LAST.b : lerpTable(CURVE.filter((_, i) => i > 0).map((p): Pt => [p.b, p.s]), b);
}

/**
 * A closed skirt under the cab: its front follows the plan from the middle to |s| = s0 at its foot y0 and s1 at its
 * top y1, the edge between them slanting; planes from side to side close it below and behind.
 */
export function df11Skirt(m: MeshBuilder, mat: string, place: Place, y0: number, y1: number, s0: number, s1: number, mid: readonly number[] = []): void {
  const cuts = [...new Set([0, ...CURVE.map((p) => p.s).filter((s) => s < s0 - 0.02), s0, s1])].sort((a, b) => a - b);
  const foot = (s: number): number => (s <= s0 ? y0 : y0 + ((y1 - y0) * (s - s0)) / (s1 - s0));
  const under: Vec3[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1]!, cuts[i]!], end = i === cuts.length - 1;
    for (const g of [-1, 1]) {
      const ys = end ? [y1] : [...mid.filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1];
      let la = foot(a), lb = foot(b);
      for (const y of ys) {
        const p = [place(g * a, la, 0), place(g * b, lb, 0), place(g * b, y, 0), place(g * a, y, 0)];
        const c = onCab((g * (a + b)) / 2, 2.1, 0), d = onCab((g * (a + b)) / 2, 2.1, 1);
        m.facets(mat, end ? [p[0]!, p[1]!, p[3]!] : [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [d[0] - c[0], 0, d[2] - c[2]]);
        la = y;
        lb = y;
      }
    }
    const [p, q, r, t] = [place(-a, foot(a), 0), place(a, foot(a), 0), place(b, foot(b), 0), place(-b, foot(b), 0)];
    if (a > 0) under.push(p, q, r);
    under.push(p, r, t);
  }
  m.facets(mat, under, [-0.3, -1, 0]);
}

/** One level of the dome on side g: the plan curve of the eave easing into an ellipse, then back to the joint. */
function level(i: number, g: number): Vec3[] {
  const [y, w] = DF11_ROOF[i]!, [x, depth, round] = DOME[i]!;
  const n = CURVE.length - 1;
  const out = CURVE.map((p, j): Vec3 => {
    const t = (j / n) * (Math.PI / 2);
    const px = (p.b / LAST.b) * depth, pz = (p.z / DF11_W) * w;
    const ex = (1 - Math.cos(t)) * depth, ez = Math.sin(t) * w;
    return [x - px - (ex - px) * round, y, g * (pz + (ez - pz) * round)];
  });
  out.push([DF11_JOINT, y, g * w]);
  return out;
}

/** The dome's side g at (x, y), between the joint and where its corner turns in. */
export function df11DomeAt(x: number, y: number, g: number): Vec3 {
  let i = 1;
  while (i < DF11_ROOF.length - 1 && DF11_ROOF[i]![0] < y) i++;
  const k = (y - DF11_ROOF[i - 1]![0]) / (DF11_ROOF[i]![0] - DF11_ROOF[i - 1]![0]);
  const hi = level(i, 1), line = level(i - 1, 1).map((p, j): Pt => [p[0] + (hi[j]![0] - p[0]) * k, p[2] + (hi[j]![2] - p[2]) * k]);
  return [x, y, g * lerpTable(line.sort((a, b) => a[0] - b[0]), x)];
}

function dome(m: MeshBuilder): void {
  for (const g of [-1, 1]) {
    for (let i = 1; i < DOME.length; i++) {
      const lo = level(i - 1, g), hi = level(i, g);
      for (let j = 1; j < lo.length; j++) {
        const [a, b, c, d] = [lo[j - 1]!, lo[j]!, hi[j]!, hi[j - 1]!];
        if (g > 0) { m.tri("roof", a, c, b); m.tri("roof", a, d, c); }
        else { m.tri("roof", a, b, c); m.tri("roof", a, c, d); }
      }
    }
    const top = level(DOME.length - 1, g);
    for (let j = 1; j < top.length; j++) m.facets("roof", [[DF11_JOINT, DF11_ROOF[DF11_ROOF.length - 1]![0], 0], top[j - 1]!, top[j]!], [0, 1, 0]);
  }
}

/** The roof cap's drip edge: a lip standing 4 cm out over the windscreens, round the corners and along the cab, dark below. */
export const DF11_LIP = 0.04;
function lip(m: MeshBuilder): void {
  const [y0, y1] = [DF11_CAB_EAVE - 0.022, DF11_CAB_EAVE + 0.012];
  const cuts = [...CURVE.map((p) => p.s), df11AtX(DF11_JOINT, y0)];
  for (const g of [-1, 1])
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [g * cuts[i - 1]!, g * cuts[i]!];
      const p = (s: number, d: number, y: number): Vec3 => { const q = onCab(s, y0, d); return [q[0], y, q[2]]; };
      const c = p((a + b) / 2, 0, y0), d = p((a + b) / 2, 1, y0), n: Vec3 = [d[0] - c[0], 0, d[2] - c[2]];
      const o = DF11_LIP;
      m.facets("roofDark", [p(a, -0.01, y0), p(b, -0.01, y0), p(b, o, y0), p(a, -0.01, y0), p(b, o, y0), p(a, o, y0)], [0, -1, 0]);
      m.facets("gutter", [p(a, o, y0), p(b, o, y0), p(b, o, y1), p(a, o, y0), p(b, o, y1), p(a, o, y1)], n);
      m.facets("roof", [p(a, o, y1), p(b, o, y1), p(b, -0.03, y1 + 0.006), p(a, o, y1), p(b, -0.03, y1 + 0.006), p(a, -0.03, y1 + 0.006)], [n[0] * 0.2, 1, n[2] * 0.2]);
      // its end at the joint, a step above the machine room's gutter
      if (i === cuts.length - 1) m.facets("gutter", [p(b, -0.01, y0), p(b, o, y0), p(b, o, y1), p(b, -0.01, y0), p(b, o, y1), p(b, -0.03, y1 + 0.006)], [-1, 0, 0]);
    }
}

export function df11CabShell(m: MeshBuilder): void {
  m.scope("walls", () => walls(m));
  m.scope("foot", () => df11Skirt(m, "blue", onCab, DF11_FOOT, DF11_Y0, df11AtX(9.22, DF11_FOOT), df11AtX(8.96, DF11_Y0)));
  m.scope("drip edge", () => lip(m));
  m.scope("roof cap", () => dome(m));
  m.scope("floor", () => {
    const pts: Vec3[] = [];
    const p = [...CURVE.map((q): Vec3 => [tip(DF11_Y0) - q.b, DF11_Y0, q.z]), [DF11_JOINT, DF11_Y0, DF11_W] as Vec3];
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1]!, b = p[j]!;
      pts.push([a[0], a[1], -a[2]], a, b, [a[0], a[1], -a[2]], b, [b[0], b[1], -b[2]]);
    }
    m.facets("gearDark", pts, [0, -1, 0]);
  });
}

// --- lettering -------------------------------------------------------------------------------------------

/** "DF11 0010" with the class's 11 small and low, centred at (u, v), `len` long, reading toward -u (flip) or +u. */
export function df11PlateText(u: number, v: number, h: number, len: number, flip: boolean): Pt[] {
  // in letter widths: DF 2.2, 11 1.05, four digits 4.5, the gaps between
  const w = len / 7.95, sg = flip ? -1 : 1, u0 = u - (sg * len) / 2, v0 = v - h / 2;
  return [
    ...strokeText("DF", u0, v0, h, w, w * 0.17, flip, h * 0.17),
    ...strokeText("11", u0 + sg * w * 2.3, v0, h * 0.58, w * 0.56, w * 0.05, flip, h * 0.13),
    ...strokeText(DF11_NUMBER, u0 + sg * w * 3.56, v0, h, w, w * 0.13, flip, h * 0.17),
  ];
}

/** The white notice for electrified lines: two rows of four characters. */
function notice(m: MeshBuilder, s: number): void {
  const out: Pt[] = [];
  const [w, h] = [0.07, 0.068];
  for (let i = 0; i < 8; i++) out.push(...bars(NOTICE[i]!, s + 0.19 - (i % 4) * 0.098 + (i < 4 ? 0 : 0.025), i < 4 ? 1.885 : 1.783, w, h, 0.0115));
  trisOn(m, "letter", out, 0.004);
}

// --- fittings ---------------------------------------------------------------------------------------------

/** The headlight's centre height, and its plate's front. */
export const DF11_LAMP: Pt = [4.045, 9.455];

/** The headlight: an upright arched plate flush with the dome at its foot, its barrel running back into the dome. */
function headlight(m: MeshBuilder): void {
  const [y, X] = DF11_LAMP, n = 16, hw = 0.238;
  const disc = (mat: string, r: number, x: number): void => { const q = ngon(n, r, Math.PI / n, 0, y); m.facets(mat, q.flatMap((p, i): Vec3[] => { const k = q[(i + 1) % n]!; return [[x, y, 0], [x, p[1], p[0]], [x, k[1], k[0]]]; }), [1, 0, 0]); };
  const arch = (w: number, dy: number, foot: number): Ring => {
    const out: Ring = [[-w, foot], [w, foot]];
    for (let i = 0; i <= 8; i++) out.push([w * Math.cos((i * Math.PI) / 8), y + dy + w * Math.sin((i * Math.PI) / 8)]);
    return out;
  };
  m.sweep("roof", "x", arch(hw, 0, 3.755), 8.8, arch(hw, 0, 3.755), X);
  m.sweep("roof", "x", arch(0.1, 0.16, 4.1), 8.42, arch(hw, 0, 3.755), 8.8, false);
  // the plate's own face is darker than the dome
  const face = arch(hw - 0.006, 0, 3.762);
  m.facets("bezel", face.slice(1, -1).flatMap((p, i): Vec3[] => { const k = face[i + 2]!; return [[X + 0.004, face[0]![1], face[0]![0]], [X + 0.004, p[1], p[0]], [X + 0.004, k[1], k[0]]]; }), [1, 0, 0]);
  m.sweep("ring", "x", ngon(n, 0.226, Math.PI / n, 0, y), X, ngon(n, 0.214, Math.PI / n, 0, y), X + 0.035, false);
  disc("ring", 0.214, X + 0.035);
  m.sweep("lampBig", "x", ngon(n, 0.168, Math.PI / n, 0, y), X + 0.036, ngon(n, 0.09, Math.PI / n, 0, y), X + 0.06, false);
  disc("lampBig", 0.09, X + 0.06);
}

/** Everything on the face. */
export function df11CabFittings(m: MeshBuilder): void {
  m.scope("windscreens", () => {
    for (const g of [-1, 1])
      m.scope(g > 0 ? "right" : "left", () => {
        const at = (i: number): Ring => { const [a, b] = side(g, 0.047 + i, 1.236 - i); return rect(a, 2.747 + i, b, 3.563 - i); };
        m.scope("frame", () => panelOn(m, "rubber", at(0), -0.01, 0.018));
        m.scope("pane", () => panelOn(m, "glass", at(0.078), 0, 0.024));
        m.scope("wiper", () => {
          // the pivot under the pane's middle, the blade across its lower outer half
          const p = (z: number, y: number, o: number): Vec3 => onCab(g * z, y, o);
          m.rod("wiperArm", p(0.68, 2.67, 0.05), p(0.9, 3.0, 0.055), 0.012, 4);
          m.rod("wiperArm", p(0.79, 2.84, 0.045), p(1.1, 3.22, 0.045), 0.015, 4);
          m.rod("wiperArm", p(0.68, 2.67, -0.01), p(0.68, 2.67, 0.065), 0.028, 6);
        });
      });
  });
  m.scope("grab bars", () => {
    const bar = (mat: string, half: number, y: number, o: number, r: number, feet: readonly number[]): void => {
      m.rod(mat, onCab(-half, y, o), onCab(half, y, o), r, 6);
      for (const z of feet) m.rod(mat, onCab(z, y, -0.005), onCab(z, y, o), 0.0185, 4, false);
    };
    bar("barCream", 1.0, 2.545, 0.08, 0.02, [-0.985, -0.59, -0.2, 0.2, 0.59, 0.985]);
    bar("slatBlue", 1.03, 1.55, 0.09, 0.02, [-1.015, -0.61, -0.2, 0.2, 0.61, 1.015]);
    // the tread over the lower bar's feet
    m.slab("blueDark", [onCab(-1.02, 1.552, 0.005), onCab(1.02, 1.552, 0.005), onCab(1.02, 1.552, 0.08), onCab(-1.02, 1.552, 0.08)], [0, -0.016, 0]);
  });
  m.scope("lamps", () => {
    for (const g of [-1, 1])
      m.scope(g > 0 ? "left" : "right", () => {
        const [a, b] = side(g, 0.628, 1.15);
        panelOn(m, "blue", rect(a, 2.032, b, 2.322), -0.01, 0.012);
        panelOn(m, "blueDark", rect(a + 0.016, 2.05, b - 0.016, 2.308), 0, 0.016);
        for (const [z, lens] of [[1.01, "lampHead"], [0.757, "lampRed"]] as const) {
          const x = tip(2.18), q = (r: number): Ring => ngon(10, r, Math.PI / 10, g * z, 2.18);
          const face = (mat: string, r: number, o: number): void => m.facets(mat, q(r).flatMap((p, i, l): Vec3[] => { const k = l[(i + 1) % l.length]!; return [[x + o, 2.18, g * z], [x + o, p[1], p[0]], [x + o, k[1], k[0]]]; }), [1, 0, 0]);
          m.sweep("ring", "x", q(0.1), x - 0.05, q(0.096), x + 0.036, false);
          face("ring", 0.096, 0.036);
          m.facets(lens, q(0.078).flatMap((p, i, l): Vec3[] => { const k = l[(i + 1) % l.length]!; return [[x + 0.055, 2.18, g * z], [x + 0.039, p[1], p[0]], [x + 0.039, k[1], k[0]]]; }), [1, 0, 0]);
        }
      });
  });
  m.scope("number plate", () => {
    panelOn(m, "plate", rect(-0.428, 2.094, 0.428, 2.279), -0.01, 0.018);
    trisOn(m, "letter", df11PlateText(0, 2.186, 0.132, 0.78, true), 0.022);
  });
  m.scope("notices", () => { for (const g of [-1, 1]) notice(m, g * 0.89); });
  m.scope("sockets", () => {
    // the multiple-unit socket beside the middle and the round brake socket by the corner
    panelOn(m, "blue", rect(-0.45, 1.34, -0.29, 1.47), -0.01, 0.06);
    panelOn(m, "blueDark", rect(-0.43, 1.37, -0.31, 1.45), 0.05, 0.085);
    const p = onCab(-1.09, 1.435, 0);
    m.sweep("blue", "x", ngon(8, 0.055, 0, p[2], p[1]), p[0] - 0.03, ngon(8, 0.05, 0, p[2], p[1]), p[0] + 0.05);
  });
  m.scope("headlight", () => headlight(m));
}

/** What the cab carries on side g: window, mirror and number plate. */
export function df11CabSide(m: MeshBuilder, g: number): void {
  const pl: Place = (x, y, d) => [x, y, g * (DF11_W + d)];
  const n: Vec3 = [0, 0, g];
  m.scope("side window", () => {
    // its front edge leans with the face, its rear edge is upright; the sliding sash behind a post
    const front = (y: number): number => 9.692 - (y - 2.735) * 0.455;
    const q = (x0: number, x1: number, y0: number, y1: number, o = 0): Ring => [[x0, y0], [x1 || front(y0) - o, y0], [x1 || front(y1) - o, y1], [x0, y1]];
    // a flat frame, so that its front edge stands off the rounding of the corner
    m.scope("frame", () => surfacePanel(m, "rubber", pl, n, q(8.86, 0, 2.735, 3.397), -0.07, 0.012));
    m.scope("pane", () => { surfacePanel(m, "glass", pl, n, q(8.925, 9.235, 2.8, 3.34), 0, 0.018); surfacePanel(m, "glass", pl, n, q(9.285, 0, 2.785, 3.345, 0.045), 0, 0.018); });
  });
  m.scope("mirror", () => {
    m.rod("rail", [9.56, 2.78, g * (DF11_W - 0.01)], [9.56, 2.78, g * (DF11_W + 0.035)], 0.014, 4);
    block(m, "cream", 9.5, 9.62, 2.63, 2.86, ...side(g, DF11_W + 0.02, DF11_W + 0.045));
    block(m, "blueDark", 9.52, 9.58, 2.49, 2.64, ...side(g, DF11_W - 0.01, DF11_W + 0.035));
  });
  m.scope("side plate", () => {
    const [a, b] = [9.01, 9.63];
    surfacePanel(m, "plate", pl, n, rect(a, 2.118, b, 2.262), -0.01, 0.01);
    m.facets("letter", df11PlateText((a + b) / 2, 2.19, 0.1, 0.55, g < 0).map(([u, v]) => pl(u, v, 0.014)), n);
  });
}

/** Over the dome behind the headlight: the horns, the loudspeaker and the aerials. */
export function df11RoofEnd(m: MeshBuilder): void {
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.6, y = 4.56;
      const a = ngon(8, 0.026, 0, z, y), b = ngon(8, 0.085, 0, z, y);
      // two trumpets back to back on one post
      m.sweep("horn", "x", a, 8.6, b, 8.83, false);
      m.sweep("horn", "x", b, 8.3, a, 8.53, false);
      for (const [x, f] of [[8.83, 1], [8.3, -1]] as const) m.facets("black", ngon(8, 0.085, 0, z, y).flatMap((p, i, q): Vec3[] => { const k = q[(i + 1) % q.length]!; return [[x - f * 0.05, y, z], [x, p[1], p[0]], [x, k[1], k[0]]]; }), [f, 0, 0]);
      block(m, "horn", 8.5, 8.63, 4.26, y + 0.05, z - 0.05, z + 0.05);
    }
  });
  m.scope("loudspeaker", () => {
    m.sweep("horn", "x", ngon(8, 0.05, 0, -0.2, 4.51), 8.5, ngon(8, 0.08, 0, -0.2, 4.51), 8.72);
    m.sweep("horn", "z", [[8.42, 4.44], [8.58, 4.44], [8.55, 4.66], [8.45, 4.66]], 0.0, [[8.42, 4.44], [8.58, 4.44], [8.55, 4.66], [8.45, 4.66]], 0.14);
  });
  m.scope("aerials", () => {
    m.rod("roofDark", [8.52, 4.38, 0.86], [8.52, 4.66, 0.86], 0.022, 5);
    m.rod("roofDark", [8.52, 4.3, 0.86], [8.52, 4.41, 0.86], 0.05, 6);
    m.rod("roofDark", [8.5, 4.33, -0.84], [8.44, 4.56, -0.86], 0.025, 4);
  });
}
