// The body of the NS 1100 (nl1100.ts), measured on five photographs (assets/ns-1100) whose cameras were solved together
// from the published 2.988 m of width, the wheelsets and the buffers' faces; they agree to about 3 px (15 mm).
// Metres over the rail and from the middle:
//
// - the walls 1.22 to the drip strip at 3.42, upright; the cab's front bowed by 55 mm and carried round into the
//   side by corners of 0.47 m; the dome over it to the crown at 3.75;
// - the screens 2.74 to 3.38 and 1.08 out in one frame, square at the pillar, round at the outer corners;
// - the door 4.42 to 5.19, its window 4.65 to 5.11; the portholes 1.375 apart, at 2.97;
// - as built: lamps 0.82 out at 1.885 in deep drums, the brass lining coming along the side as two lines, the
//   upper going round the lamp and up to the lower one; the winged shield; the pipe along the front's foot;
// - the collision nose of 1978: a crease right across at 2.18, 6.47 m out, from which the lower face slopes back 0.1
//   to its foot, the bevel over it leans back to a break that rises like a gable (2.49 at the ends, 2.585 in the
//   middle), then the top runs back to the cab; its cheeks run from the wall at 5.62 in to 1.30 at the crease.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** The cab front's middle, the walls. */
export const N = 5.93;
export const W = 1.494;
export const Y0 = 1.22;
export const EAVE = 3.42;
export const CROWN = 3.75;
/** The front's bow, the corners' radius, where the bowed front meets them. */
const BOW = 0.055;
const R = 0.47;
const ZC = W - R;
/** Where a corner ends in the wall. */
const XC = N - BOW - R;

export const HW: Table = [[Y0, W], [EAVE, W], [3.54, 1.46], [3.62, 1.385], [3.685, 1.21], [3.725, 0.88], [CROWN, 0.42]];
export const TIP: Table = [[Y0, N], [EAVE, N], [3.54, N - 0.035], [3.62, N - 0.1], [3.685, N - 0.24], [3.725, N - 0.42], [CROWN, N - 0.66]];

const STEPS = [18, 36, 54, 72, 90];
/** The front's plan at half width w: bowed, then round the corner. */
function plan(_y: number, w: number): ReadonlyArray<readonly [number, number]> {
  const r = Math.min(R, w * 0.6), flat = w - r, b = BOW * (w / W);
  const out: Array<readonly [number, number]> = [];
  for (const t of [0, 0.35, 0.7, 1]) out.push([flat * t, b * t * t]);
  for (const a of STEPS) { const t = (a * Math.PI) / 180; out.push([flat + r * Math.sin(t), b + r * (1 - Math.cos(t))]); }
  return out;
}

/** The drip strip, the seams' and strips' heights along the side. */
export interface Ns1100Paint {
  /** The body, the roof over the drip strip, the headstocks. */
  body: string;
  roof: string;
  /** The windscreens' frame, the door windows' and the portholes' rims. */
  screen: string;
  port: string;
  nose: boolean;
  number: string;
  side: readonly Band[];
}

export function bodySpec(p: Ns1100Paint): ShellSpec {
  const hw = (y: number) => lerpTable(HW, y);
  return {
    heights: HW.map((q) => q[0]), tip: (y) => lerpTable(TIP, y), hw, endPlan: (y) => plan(y, hw(y)),
    side: p.side, end: p.side, corner: "end", roof: p.roof, bottom: "underframe",
  };
}

const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
/** The plan's breaks across the front. */
const ZS: number[] = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((t) => t * ZC);

// --- the skin unrolled from the front's middle round the corner and along the side -----------------

const WRAP: ReadonlyArray<readonly [number, number, number, number]> = (() => {
  // x, z and the outward normal at every break of the plan
  const out: Array<readonly [number, number, number, number]> = [];
  for (const t of [0, 0.35, 0.7]) out.push([N - BOW * t * t, ZC * t, 1, 0]);
  for (const a of [0, ...STEPS]) { const t = (a * Math.PI) / 180; out.push([XC + R * Math.cos(t), ZC + R * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  return out;
})();
const RUN: number[] = (() => {
  const out = [0];
  for (let i = 1; i < WRAP.length; i++) out.push(out[i - 1]! + Math.hypot(WRAP[i]![0] - WRAP[i - 1]![0], WRAP[i]![1] - WRAP[i - 1]![1]));
  return out;
})();
/** The run from the front's middle to the end of the corner, and to the body's middle. */
const CORNER_END = RUN[RUN.length - 1]!;
const MID = CORNER_END + XC;

/** The walls of end e and side sd unrolled: u the run from the front's middle, v the height. */
function wrap(e: number, sd: number): Place {
  return (u, v, d) => {
    if (u >= CORNER_END) return [e * (XC - (u - CORNER_END)), v, sd * (W + d)];
    let i = 1;
    while (i < RUN.length - 1 && u > RUN[i]!) i++;
    const a = WRAP[i - 1]!, b = WRAP[i]!, t = (u - RUN[i - 1]!) / (RUN[i]! - RUN[i - 1]!);
    const mix = (k: 0 | 1, n: 2 | 3) => a[k] + d * a[n] + t * (b[k] + d * b[n] - a[k] - d * a[n]);
    return [e * mix(0, 2), v, sd * mix(1, 3)];
  };
}

/** A level stripe on the unrolled wall, cut where the plan bends. */
function stripe(m: MeshBuilder, mat: string, e: number, sd: number, u0: number, u1: number, y0: number, y1: number, d: number): void {
  const us = [u0, ...RUN.filter((u) => u > u0 + 1e-4 && u < u1 - 1e-4), u1], q: Ring[] = [];
  for (let i = 1; i < us.length; i++) q.push(rect(us[i - 1]!, y0, us[i]!, y1));
  surfaceDecal(m, mat, wrap(e, sd), [e, 0, sd], q, d);
}

/** A rod along the unrolled wall at height y. */
function wallRod(m: MeshBuilder, mat: string, e: number, sd: number, u1: number, y: number, d: number, r: number, n = 6): void {
  const us = [...RUN.filter((u) => u < u1 - 1e-4), u1], at = wrap(e, sd);
  for (let i = 1; i < us.length; i++) m.rod(mat, at(us[i - 1]!, y, d), at(us[i]!, y, d), r, n);
}

// --- lamps -------------------------------------------------------------------------------------

/** A lamp standing off the front: its drum from x0, a dark ring at its mouth, the lens set back in it. */
function lamp(m: MeshBuilder, e: number, z: number, y: number, x0: number, x1: number, r: number, drum: string, ring: string): void {
  const K = 14, X = e * x1, g = (q: number) => ngon(K, q, 0, z, y);
  const circle = (q: number, x: number) => g(q).map((c): Vec3 => [e * x, c[1], c[0]]);
  m.scope("drum", () => m.sweep(drum, "x", g(r * 0.97), e * x0, g(r * 0.97), e * (x1 - 0.045), false));
  m.scope("ring", () => {
    m.sweep(ring, "x", g(r * 1.05), e * (x1 - 0.05), g(r * 1.03), X, false);
    const a = circle(r * 1.03, x1), b = circle(r * 0.76, x1), c = circle(r * 0.7, x1 - 0.03), back = circle(r * 1.05, x1 - 0.05);
    for (let i = 0; i < K; i++) {
      const j = (i + 1) % K, t = ((i + 0.5) / K) * Math.PI * 2;
      m.facets(ring, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], [e, 0, 0]);
      m.facets(ring, [b[i]!, b[j]!, c[j]!, b[i]!, c[j]!, c[i]!], [0, Math.sin(t), -Math.cos(t)]);
      m.facets(ring, [back[i]!, back[j]!, [e * (x1 - 0.05), y, z]], [-e, 0, 0]);
    }
    for (const k of [-1, 1]) block(m, "steel", ...sorted(e * (x1 - 0.02), e * (x1 + 0.006)), ...sorted(y + k * r * 0.82, y + k * r * 0.98), z - 0.018, z + 0.018);
  });
  const disc = (mat: string, q: number, x: number) => m.facets(mat, circle(q, x).flatMap((a, i, o): Vec3[] => [[e * x, y, z], a, o[(i + 1) % K]!]), [e, 0, 0]);
  m.scope("lens", () => { disc("reflector", r * 0.71, x1 - 0.029); disc("lampHead", r * 0.5, x1 - 0.02); });
}

/** The two small lamps in the dome over the outer corners of the screens. */
function domeLamps(m: MeshBuilder, e: number, p: Ns1100Paint): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    const z = s * 0.92, y = 3.55, x = N + 0.03;
    boss(m, p.roof, "x", ngon(12, 0.12, 0, z, y), e * (N - 0.25), e * (x - 0.02));
    boss(m, p.nose ? "rubber" : p.roof, "x", ngon(12, 0.096, 0, z, y), e * (x - 0.03), e * x);
    m.facets("lampHead", ngon(12, 0.065, 0, z, y).flatMap((a, i, o): Vec3[] => [[e * (x + 0.006), y, z], [e * (x + 0.006), a[1], a[0]], [e * (x + 0.006), o[(i + 1) % 12]![1], o[(i + 1) % 12]![0]]]), [e, 0, 0]);
  });
}

// --- the cab front both have ----------------------------------------------------------------------

const SCREEN_Y0 = 2.74, SCREEN_Y1 = 3.385, SCREEN_Z = 1.085;

function screens(m: MeshBuilder, sp: ShellSpec, e: number, p: Ns1100Paint): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  m.scope("frame", () => surfacePanel(m, p.screen, at, n, roundRect(-SCREEN_Z, SCREEN_Z, SCREEN_Y0, SCREEN_Y1, 0.17, 4), -0.02, 0.018, ZS));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right pane" : "left pane", () => {
    // square at the pillar, round at the outer corners
    const q: Ring = roundRect(-SCREEN_Z, SCREEN_Z, SCREEN_Y0, SCREEN_Y1, 0.17, 4).map(([z, y]): [number, number] => {
      const cz = SCREEN_Z - 0.17, sz = Math.sign(z), sy = y > 3.06 ? 1 : -1, cy = (SCREEN_Y0 + SCREEN_Y1) / 2 + sy * ((SCREEN_Y1 - SCREEN_Y0) / 2 - 0.17);
      const k = 0.125 / 0.17;
      return [sz * cz + (z - sz * cz) * k, cy + (y - cy) * k];
    }).filter(([z]) => z * s > 0);
    const lo = SCREEN_Y0 + 0.045, hi = SCREEN_Y1 - 0.045;
    const pane: Ring = s > 0 ? [[0.045, lo], ...q, [0.045, hi]] : [[-0.045, hi], ...q, [-0.045, lo]];
    surfacePanel(m, "glass", at, n, pane, 0.012, 0.024, ZS);
  });
  m.scope("pillar", () => block(m, p.screen, ...sorted(e * (N - 0.01), e * (N + 0.034)), SCREEN_Y0 + 0.005, SCREEN_Y1 - 0.005, -0.014, 0.014));
  m.scope("wipers", () => {
    // hung from the dome, the arms leaning in as on 1153
    for (const s of [-1, 1]) {
      const z = s * 0.6, x = N + 0.04;
      boss(m, "rubber", "x", ngon(6, 0.03, 0, z, 3.44), e * (N - 0.04), e * (x + 0.02));
      m.rod("steel", [e * x, 3.44, z], [e * x, 3.2, z - s * 0.12], 0.011, 4);
      m.rod("rubber", [e * (x - 0.006), 3.25, z - s * 0.1], [e * (x - 0.004), 2.95, z - s * 0.28], 0.014, 4);
    }
  });
}

/** The strip where the walls end and the dome begins, round the front to the doors. */
function dripStrip(m: MeshBuilder, e: number, p: Ns1100Paint): void {
  for (const s of [-1, 1]) {
    stripe(m, p.nose ? "shade" : p.roof, e, s, 0, CORNER_END + 0.98, EAVE - 0.022, EAVE + 0.006, 0.03);
    const us = [...RUN, CORNER_END + 0.98], at = wrap(e, s), lo: Vec3[] = [], hi: Vec3[] = [];
    for (let i = 1; i < us.length; i++) {
      const [a, b] = [us[i - 1]!, us[i]!];
      for (const [y, out] of [[EAVE - 0.022, lo], [EAVE + 0.006, hi]] as const) out.push(at(a, y, -0.01), at(b, y, -0.01), at(b, y, 0.03), at(a, y, -0.01), at(b, y, 0.03), at(a, y, 0.03));
    }
    const E = CORNER_END + 0.98, y0 = EAVE - 0.022, y1 = EAVE + 0.006;
    m.facets("shade", [at(E, y0, -0.01), at(E, y0, 0.03), at(E, y1, 0.03), at(E, y0, -0.01), at(E, y1, 0.03), at(E, y1, -0.01)], [-e, 0, 0]);
    m.facets("shade", lo, [0, -1, 0]);
    m.facets(p.roof, hi, [0, 1, 0]);
  }
}

// --- as built -----------------------------------------------------------------------------------

const LAMP_Z = 0.82, LAMP_Y = 1.885, RING = 0.242, LINE = 0.044;
const LINE_LO = 1.985, LINE_HI = LAMP_Y + RING;

/** The lining of one quarter: from the body's middle, round the lamp, back along the lower line. */
function lining(m: MeshBuilder, e: number, sd: number): void {
  const at = wrap(e, sd), h = LINE / 2, n: Vec3 = [e, 0, sd];
  stripe(m, "turqDark", e, sd, LAMP_Z + 0.05, MID, LINE_LO, LINE_HI, 0.004);
  stripe(m, "cream", e, sd, LAMP_Z, MID, LINE_HI - h, LINE_HI + h, 0.009);
  stripe(m, "cream", e, sd, LAMP_Z + RING - h, MID, LINE_LO - h, LINE_LO + h, 0.009);
  // round the lamp from the top inward, under it and up its outer side to the lower line
  const q: Ring[] = [], K = 16;
  const pt = (i: number, r: number): [number, number] => { const a = Math.PI / 2 + (i / K) * 1.5 * Math.PI; return [LAMP_Z + r * Math.cos(a), LAMP_Y + r * Math.sin(a)]; };
  for (let i = 0; i < K; i++) q.push([pt(i, RING - h), pt(i, RING + h), pt(i + 1, RING + h), pt(i + 1, RING - h)]);
  q.push(rect(LAMP_Z + RING - h, LAMP_Y, LAMP_Z + RING + h, LINE_LO - h));
  surfaceDecal(m, "cream", at, n, q, 0.009);
}

/** The winged NS shield over the number's plate: brass on green. */
function shield(m: MeshBuilder, sp: ShellSpec, e: number, number: string): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0], y = 2.22;
  const flat = (mat: string, q: readonly Ring[], d: number) => surfaceDecal(m, mat, at, n, q, d);
  m.scope("plaque", () => {
    surfacePanel(m, "turqDark", at, n, [[-0.235, 2.04], [0.235, 2.04], [0.262, 2.19], [0.305, 2.285], [0.262, 2.375], [-0.262, 2.375], [-0.305, 2.285], [-0.262, 2.19]], -0.01, 0.022, ZS);
    surfacePanel(m, "turqDark", at, n, [[-0.075, 1.735], [0.075, 1.735], [0.13, 1.82], [-0.13, 1.82]], -0.01, 0.014, ZS);
    surfacePanel(m, "turqDark", at, n, rect(-0.065, 2.36, 0.065, 2.475), -0.01, 0.028, ZS);
  });
  m.scope("wings", () => {
    const q: Ring[] = [];
    for (const s of [-1, 1]) for (const [v, u] of [[2.085, 0.236], [2.15, 0.25], [2.215, 0.274], [2.28, 0.3], [2.363, 0.262]] as const) q.push(rect(...sorted(s * 0.15, s * u) as [number, number], 0, 0).map((_, i): [number, number] => [sorted(s * 0.15, s * u)[i === 1 || i === 2 ? 1 : 0], v + (i > 1 ? 0.011 : -0.011)]));
    flat("brass", q, 0.027);
  });
  m.scope("ring", () => {
    const g = ngon(20, 0.187, 0, 0, y);
    surfacePanel(m, "brass", at, n, g, 0.01, 0.036, ZS);
    flat("turqDark", [ngon(20, 0.156, 0, 0, y)], 0.041);
    const st = { width: 0.5, weight: 0.13, gap: 0.1 }, h = 0.225, w = wordWidth("NS", h, st);
    m.facets("brass", letters("NS", e > 0 ? w / 2 : -w / 2, y - h / 2, h, e > 0, st).map(([u, v]) => at(u, v, 0.046)), n);
  });
  m.scope("plate", () => {
    surfacePanel(m, "brass", at, n, roundRect(-0.235, 0.235, 1.812, 2.035, 0.035), -0.01, 0.036, ZS);
    flat("turqDark", [rect(-0.208, 1.839, 0.208, 2.008)], 0.041);
    const st = { width: 0.66, weight: 0.15, gap: 0.2 }, h = 0.12, w = wordWidth(number, h, st);
    m.facets("brass", letters(number, e > 0 ? w / 2 : -w / 2, 1.8635, h, e > 0, st).map(([u, v]) => at(u, v, 0.046)), n);
  });
}

function builtFront(m: MeshBuilder, sp: ShellSpec, e: number, p: Ns1100Paint): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  m.scope("lining", () => { for (const s of [-1, 1]) lining(m, e, s); });
  m.scope("shield", () => shield(m, sp, e, p.number));
  for (const s of [-1, 1]) {
    m.scope(s > 0 ? "right headlamp" : "left headlamp", () => lamp(m, e, s * LAMP_Z, LAMP_Y, N - 0.08, N + 0.11, 0.185, "turqDark", "turqDark"));
    m.scope(s > 0 ? "right tail lamp" : "left tail lamp", () => {
      // the bracket for the tail lamp at the corner
      const z = s * 1.2, x = N - 0.12;
      block(m, p.body, ...sorted(e * (x - 0.04), e * (x + 0.05)), 1.6, 1.72, z - 0.07, z + 0.07);
      block(m, p.body, ...sorted(e * (x + 0.04), e * (x + 0.14)), 1.625, 1.695, z - 0.04, z + 0.04);
      boss(m, "lampRed", "x", ngon(8, 0.034, 0, z, 1.66), e * (x + 0.13), e * (x + 0.15));
    });
  }
  m.scope("handrail", () => {
    for (const s of [-1, 1]) {
      wallRod(m, p.body, e, s, ZC + 0.5, 2.57, 0.055, 0.016, 5);
      for (const u of [0.34, 1.0, ZC + 0.48]) m.rod(p.body, wrap(e, s)(u, 2.555, -0.01), wrap(e, s)(u, 2.565, 0.055), 0.012, 4);
    }
  });
  m.scope("foot", () => {
    for (const s of [-1, 1]) {
      stripe(m, "seam", e, s, 0, CORNER_END - 0.05, 1.445, 1.455, 0.005);
      surfacePanel(m, "rubber", at, n, rect(...sorted(s * 0.87, s * 1.0) as [number, number], 0, 0).map((_, i): [number, number] => [sorted(s * 0.87, s * 1.0)[i === 1 || i === 2 ? 1 : 0], i > 1 ? 1.4 : 1.34]), -0.01, 0.006, ZS);
      wallRod(m, p.body === "turq" ? "red" : p.body, e, s, ZC + 0.42, 1.265, 0.05, 0.036, 5);
    }
  });
  m.scope("hoses", () => {
    cocks(m, e, 0.5, 1.51, N, p.body, p.body, N + 0.12);
    // the high one in the middle, its hose led across to the beam
    const z = -e * 0.1, x = N + 0.05;
    m.rod(p.body, [e * (N - 0.02), 1.67, z], [e * (x + 0.05), 1.67, z], 0.035, 6);
    m.rod("hoseRed", [e * (x + 0.03), 1.69, z - e * 0.06], [e * (x + 0.03), 1.84, z - e * 0.07], 0.012, 4);
    const q: Vec3[] = ([[0.05, 1.66, 0.02], [0.1, 1.56, 0.12], [0.13, 1.4, 0.24], [0.1, 1.26, 0.34], [0.02, 1.2, 0.42]] as const).map(([a, y, b]): Vec3 => [e * (x + a), y, z + e * b]);
    for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.028, 5);
  });
}

/** The brake pipes' cocks at +-z with red handles, their elbows turned down to the beam. */
function cocks(m: MeshBuilder, e: number, z0: number, y: number, x: number, mat: string, elbow: string, down: number): void {
  for (const s of [-1, 1]) {
    const z = s * z0;
    m.rod(mat, [e * (x - 0.03), y, z], [e * down, y, z], 0.036, 6);
    m.rod(elbow, [e * (down - 0.02), y + 0.01, z], [e * (down + 0.03), y - 0.12, z], 0.03, 6);
    m.rod(elbow, [e * (down + 0.03), y - 0.12, z], [e * (down + 0.02), y - 0.26, z], 0.03, 6);
    m.rod("hoseRed", [e * (down - 0.03), y + 0.02, z - s * 0.07], [e * (down - 0.03), y + 0.15, z - s * 0.08], 0.011, 4);
  }
}

// --- the collision nose ----------------------------------------------------------------------------

const CREASE_X = 6.473, CREASE_Y = 2.18, CREASE_Z = 1.296;
const FOOT_X = 6.376, FOOT_Y = 1.34, FOOT_Z = 1.269;
/** The cheek leaves the wall along a line leaning back, from 5.62 at the top to 5.45 at the foot; it starts behind it. */
const CHEEK = 5.62, CHEEK_FOOT = 5.45, BACK = 5.24;
/** The nose's lower face and the bevel over the crease: x at height y. */
const lowFace = (y: number) => CREASE_X - ((CREASE_Y - y) * (CREASE_X - FOOT_X)) / (CREASE_Y - FOOT_Y);
const bevel = (y: number) => CREASE_X - (y - CREASE_Y) * 0.511;
const BREAK_Z = 1.214;
/** The break between the bevel and the top, rising to the middle. */
const breakY = (z: number) => 2.585 - (Math.abs(z) / BREAK_Z) * 0.096;

function noseSkin(m: MeshBuilder, e: number): void {
  const wo = W + 0.007;
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    const P = (x: number, y: number, z: number): Vec3 => [e * x, y, s * z];
    const a0 = P(CREASE_X, CREASE_Y, 0), a = P(CREASE_X, CREASE_Y, CREASE_Z), b0 = P(FOOT_X, FOOT_Y, 0), b = P(FOOT_X, FOOT_Y, FOOT_Z);
    const ky = breakY(BREAK_Z), k0 = P(bevel(2.585), 2.585, 0), k = P(bevel(ky), ky, BREAK_Z);
    const s1 = P(CHEEK, 2.622, wo), s2 = P(6.33, 2.455, 1.342), d = P(CHEEK_FOOT, FOOT_Y, wo);
    const c0 = P(BACK, 2.63, wo), c1 = P(BACK, FOOT_Y, wo);
    const face = (name: string, pts: Vec3[], nn: Vec3) => m.scope(name, () => m.facets("nosePaint", pts, nn));
    face("lower face", [b0, b, a, b0, a, a0], [e, 0, 0]);
    face("bevel", [a0, a, k, a0, k, k0], [e, 0.5, 0]);
    face("hip", [a, s2, k, s2, s1, k], [e * 0.6, 0.6, s * 0.6]);
    face("cheek", [d, b, a, d, a, s2, d, s2, s1, c1, d, s1, c1, s1, c0], [0, 0, s]);
    // the top, back to the cab's bowed front and round its corner to the wall
    const r0 = P(N - 0.03, 2.687, 0), ring: Vec3[] = WRAP.slice(3).map((q) => P(q[0] - 0.02 * q[2], 2.64, q[1] - 0.02 * q[3]));
    const top: Vec3[] = [r0, k0, k, r0, k, ring[0]!, ring[0]!, k, s1];
    for (let i = 1; i < ring.length; i++) top.push(ring[i - 1]!, s1, ring[i]!);
    top.push(ring[ring.length - 1]!, s1, c0);
    face("top", top, [0, 1, 0]);
    face("back", [P(BACK, FOOT_Y, W - 0.01), c1, c0, P(BACK, FOOT_Y, W - 0.01), c0, P(BACK, 2.63, W - 0.01)], [-e, 0, 0]);
  });
}

function nose(m: MeshBuilder, e: number, p: Ns1100Paint): void {
  const n: Vec3 = [e, 0, 0];
  m.scope("nose", () => noseSkin(m, e));
  m.scope("ledge", () => {
    const q: Ring = [[6.44, 1.3], [6.36, 1.41], [5.72, 1.53], [5.26, 1.53], [5.26, -1.53], [5.72, -1.53], [6.36, -1.41], [6.44, -1.3]];
    const r: Ring = [...q].reverse().map(([x, z]): [number, number] => [e * x, e * z]);
    m.prism("ledge", r, 1.275, FOOT_Y + 0.004);
    m.cap("ledge", r, 1.275, false);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right headlamp" : "left headlamp", () => lamp(m, e, s * 0.68, 1.77, lowFace(1.6) - 0.02, 6.565, 0.165, "nosePaint", "lampRim"));
  m.scope("top headlamp", () => lamp(m, e, 0, 2.355, bevel(2.55) - 0.02, 6.625, 0.165, "nosePaint", "lampRim"));
  m.scope("number", () => {
    const st = { width: 0.86, weight: 0.18, gap: 0.12 }, h = 0.2, w = wordWidth(p.number, h, st);
    m.facets("logo", letters(p.number, e > 0 ? w / 2 : -w / 2, 1.775, h, e > 0, st).map(([z, y]): Vec3 => [e * (lowFace(y) + 0.005), y, z]), n);
  });
  m.scope("tail lamps", () => {
    for (const s of [-1, 1]) {
      const z = s * 1.17, x = lowFace(1.58);
      block(m, "nosePaint", ...sorted(e * (x - 0.03), e * (x + 0.06)), 1.53, 1.63, z - 0.045, z + 0.045);
      boss(m, "lampRed", "x", ngon(8, 0.033, 0, z, 1.58), e * (x + 0.05), e * (x + 0.07));
    }
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number): Vec3 => [e * x, y, s * z];
      const lo = P(bevel(2.43) + 0.06, 2.45, 1.13), hi = P(bevel(2.52) + 0.06, 2.535, 0.17);
      m.rod("nosePaint", lo, hi, 0.013, 6);
      m.rod("nosePaint", P(bevel(2.45) - 0.02, 2.45, 1.17), lo, 0.013, 5);
      m.rod("nosePaint", P(bevel(2.5) - 0.02, 2.5, 0.6), P(bevel(2.48) + 0.06, 2.495, 0.6), 0.01, 4);
      // the short one from the cab's corner down to the break
      m.rod("nosePaint", P(5.72, 2.75, 1.34), P(6.2, 2.665, 1.24), 0.016, 6);
      m.rod("nosePaint", P(6.2, 2.665, 1.24), P(6.27, 2.5, 1.2), 0.016, 6);
      m.rod("nosePaint", P(5.6, 2.75, 1.3), P(5.72, 2.75, 1.34), 0.016, 6);
    }
  });
  m.scope("brake hoses", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.58, o: Vec3[] = [[6.36, 1.47, z - 0.15], [6.36, 1.47, z + 0.15], [6.58, 1.13, z + 0.13], [6.58, 1.13, z - 0.13]];
      m.slab("nosePaint", o.map((q): Vec3 => [e * q[0], q[1], q[2]]), [-e * 0.02, -0.013, 0]);
      for (const k of [-0.075, 0.075]) {
        const P = (x: number, y: number, dz = 0): Vec3 => [e * x, y, z + k + dz];
        m.rod("nosePaint", P(6.36, 1.485), P(6.5, 1.485), 0.034, 6);
        m.rod("nosePaint", P(6.48, 1.49), P(6.56, 1.38), 0.027, 6);
        m.rod("nosePaint", P(6.56, 1.38), P(6.62, 1.15), 0.027, 6);
        m.rod("hoseRed", P(6.45, 1.5, 0.03), P(6.45, 1.64, 0.045), 0.011, 4);
        m.rod("rubber", P(6.62, 1.15), P(6.72, 0.85), 0.027, 5);
        m.rod("rubber", P(6.72, 0.85), P(6.66, 0.6), 0.027, 5);
      }
    }
  });
}

// --- the sides ------------------------------------------------------------------------------------

export const DOOR: readonly [number, number] = [4.42, 5.19];
const PORTS = [-2.062, -0.687, 0.687, 2.062];

/** NS's mark: two arrows, each shaft stepping down into the other's barb. */
function nsMark(cu: number, cv: number, h: number, flip: boolean): Ring[] {
  // measured on 1142: 0.52 of the height high for each unit of its length; strokes a seventh of the height
  const k = h / 256, t = 38;
  // the upper shaft from the left point: up, along, down the step, along to the right point
  const shaft: Array<readonly [number, number]> = [[-297, 0], [-196, 109], [-42, 109], [73, 3], [240, 3]];
  const barb: Array<readonly [number, number]> = [[-297, 0], [-190, -109]];
  const out: Ring[] = [];
  for (const g of [1, -1]) {
    for (const l of [shaft, barb]) for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1]!, l[i]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, x = t / 2;
      const ea = i === 1 ? 0 : x * 0.42, eb = i === l.length - 1 ? 0 : x * 0.42;
      const q: Ring = [[a[0] - ux * ea + uy * x, a[1] - uy * ea - ux * x], [b[0] + ux * eb + uy * x, b[1] + uy * eb - ux * x], [b[0] + ux * eb - uy * x, b[1] + uy * eb + ux * x], [a[0] - ux * ea - uy * x, a[1] - uy * ea + ux * x]];
      out.push(q.map(([u, v]): [number, number] => [cu + (flip ? -1 : 1) * g * u * k, cv + g * v * k]));
    }
    // the solid head behind each point
    out.push(([[-324, 0], [-240, -62], [-240, 62]] as const).map(([u, v]): [number, number] => [cu + (flip ? -1 : 1) * g * u * k, cv + g * v * k]));
  }
  return out;
}

function sideOf(m: MeshBuilder, sp: ShellSpec, sd: number, p: Ns1100Paint): void {
  const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
  const thin = (mat: string, q: readonly Ring[], d: number) => surfaceDecal(m, mat, at, n, q, d);
  if (p.nose) {
    m.scope("yellow band", () => thin("yellow", [roundRect(-4.27, 4.27, 2.61, 3.33, 0.05)], 0.005));
    m.scope("NS marks", () => thin("logo", [-3.33, 3.33].flatMap((x) => nsMark(x, 2.97, 0.49, sd < 0)), 0.0085));
    m.scope("number", () => {
      const st = { width: 0.8, weight: 0.2, gap: 0.07 }, h = 0.45, w = wordWidth(p.number, h, st);
      m.facets("white", letters(p.number, sd > 0 ? -w / 2 : w / 2, 1.62, h, sd < 0, st).map(([x, y]) => at(x, y, 0.006)), n);
    });
    m.scope("data", () => thin("white", [-1, 1].flatMap((e) => [0, 1, 2, 3].map((i): Ring => { const [a, b] = sorted(e * 4.03, e * (4.2 + (i % 2) * 0.06)); return rect(a, 1.36 + i * 0.05, b, 1.375 + i * 0.05); })), 0.006));
  } else {
    m.scope("roundel", () => {
      surfacePanel(m, "brass", at, n, ngon(16, 0.125, 0, 0, 2.055), 0.0, 0.03);
      thin("turqDark", [ngon(16, 0.104, 0, 0, 2.055)], 0.035);
      const st = { width: 0.5, weight: 0.17, gap: 0.16 }, h = 0.075, w = wordWidth(p.number, h, st);
      m.facets("brass", letters(p.number, sd > 0 ? -w / 2 : w / 2, 2.0175, h, sd < 0, st).map(([x, y]) => at(x, y, 0.04)), n);
    });
  }
  m.scope("seams", () => {
    if (!p.nose) thin("seam", [rect(-4.3, 3.345, 4.3, 3.353)], 0.005);
    thin("seam", [rect(-4.3, 1.445, 4.3, 1.453)], 0.005);
  });
  m.scope("portholes", () => {
    for (const x of PORTS) {
      surfacePanel(m, p.port, at, n, ngon(18, 0.262, 0, x, 2.97), -0.005, 0.02);
      thin("glass", [ngon(18, 0.224, 0, x, 2.97)], 0.026);
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front door" : "rear door", () => {
    const [x0, x1] = sorted(e * DOOR[0], e * DOOR[1]), [w0, w1] = sorted(e * 4.655, e * 5.09);
    m.scope("seams", () => thin("seam", [rect(x0, Y0 + 0.02, x0 + 0.016, 3.39), rect(x1 - 0.016, Y0 + 0.02, x1, 3.39), rect(x0 + 0.016, 3.374, x1 - 0.016, 3.39)], 0.012));
    m.scope("window", () => {
      surfacePanel(m, p.nose ? "shade" : p.body, at, n, roundRect(w0 - 0.035, w1 + 0.035, 2.435, 3.31, 0.09), -0.005, 0.014);
      surfacePanel(m, "glass", at, n, roundRect(w0, w1, 2.47, 3.275, 0.06), 0.0, 0.021);
    });
    m.scope("sill", () => surfacePanel(m, p.nose ? "shade" : p.body, at, n, rect(x0 + 0.04, 1.6, x1 - 0.04, 1.65), 0, 0.03));
    m.scope("lock", () => surfacePanel(m, "steel", at, n, rect(...sorted(e * 5.06, e * 5.14) as [number, number], 0, 0).map((_, i): [number, number] => [sorted(e * 5.06, e * 5.14)[i === 1 || i === 2 ? 1 : 0], i > 1 ? 2.28 : 2.25]), 0, 0.03));
    m.scope("handrails", () => {
      const z = sd * (W + 0.03);
      for (const x of [4.35, 5.245]) {
        m.rod(p.nose ? "shade" : p.body, [e * x, 1.16, z], [e * x, 2.86, z], 0.016, 6);
        for (const y of [1.2, 2.84]) block(m, p.nose ? "shade" : p.body, ...sorted(e * x - 0.016, e * x + 0.016), y - 0.03, y + 0.03, ...side(sd, W - 0.01, W + 0.036));
      }
    });
    // the little handle on the cab's corner
    m.scope("corner handle", () => { const w = wrap(e, sd); m.rod(p.nose ? "shade" : p.body, w(ZC + 0.36, 2.86, 0.035), w(ZC + 0.36, 3.14, 0.035), 0.018, 5); for (const y of [2.87, 3.13]) m.rod(p.nose ? "shade" : p.body, w(ZC + 0.36, y, -0.01), w(ZC + 0.36, y, 0.035), 0.012, 4); });
  });
}

// --- the roof ----------------------------------------------------------------------------------

function roof(m: MeshBuilder, p: Ns1100Paint): void {
  m.scope("louvres", () => {
    // a dark slot along each edge under a leaning lid, white posts between
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const L = 4.72, X = (q: Ring) => (s > 0 ? q : q.map(([z, y]): [number, number] => [-z, y]).reverse());
      const slot: Ring = X([[0.9, 3.55], [1.27, 3.55], [1.27, 3.722], [0.9, 3.78]]);
      m.sweep("louvre", "x", slot, -L, slot, L);
      const lid: Ring = X([[0.93, 3.795], [1.33, 3.712], [1.335, 3.742], [0.93, 3.845]]);
      m.sweep(p.nose ? "deck" : p.roof, "x", lid, -L - 0.03, lid, L + 0.03);
      surfaceDecal(m, p.nose ? "slat" : "white", (x, y, d) => [x, y, s * (1.27 + d)], [0, 0, s], Array.from({ length: 12 }, (_, i) => rect(-4.415 + i * 0.8, 3.58, -4.385 + i * 0.8, 3.722)), 0.006);
      // the walkway's edge beside each pantograph
      for (const e of [-1, 1]) { const q = X([[0.74, 3.74], [0.88, 3.74], [0.9, 3.885], [0.74, 3.9]]); m.sweep("deck", "x", q, e * 2.05, q, e * 4.15); }
    });
  });
  m.scope("resistor hood", () => {
    const a: Ring = [[-1.98, 0.84], [1.98, 0.84], [1.98, -0.84], [-1.98, -0.84]], b: Ring = [[-1.86, 0.58], [1.86, 0.58], [1.86, -0.58], [-1.86, -0.58]];
    m.loft(p.nose ? "deck" : p.roof, a, 3.74, b, 4.09);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = -1.6 + i * 0.8;
      m.slab(p.nose ? "slat" : p.roof, [[x - 0.015, 3.76, s * 0.84], [x - 0.015, 4.08, s * 0.6], [x - 0.015, 4.1, s * 0.69]], [0.03, 0, 0]);
    }
    const l: Ring = [[-0.7, 4.095], [0.7, 4.095], [0.68, 4.125], [0.42, 4.19], [0, 4.21], [-0.42, 4.19], [-0.68, 4.125]];
    m.sweep("deck", "x", l, -1.95, l, 1.95);
  });
  m.scope("roof handrails", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const q: Vec3[] = [[5.42, 3.63, 1.24], [5.36, 3.77, 1.2], [4.98, 3.79, 1.2], [4.92, 3.66, 1.24]].map(([x, y, z]): Vec3 => [e * x!, y!, s * z!]);
      for (let i = 1; i < q.length; i++) m.rod(p.nose ? "deck" : p.roof, q[i - 1]!, q[i]!, 0.014, 5);
    }
  });
}

/** The whole body. */
export function ns1100Shell(m: MeshBuilder, p: Ns1100Paint): void {
  const sp = bodySpec(p);
  m.scope("shell", () => shell(m, sp));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => {
    m.scope("windscreens", () => screens(m, sp, e, p));
    m.scope("dome lamps", () => domeLamps(m, e, p));
    m.scope("drip strip", () => dripStrip(m, e, p));
    if (p.nose) nose(m, e, p); else builtFront(m, sp, e, p);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, sp, s, p));
  m.scope("roof", () => roof(m, p));
}
