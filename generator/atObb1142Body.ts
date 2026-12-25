// The body of the OBB 1042 / 1142 (atObb1142.ts), measured on photographs through fitted cameras
// (assets/obb-1142: 1142 668, 694 and 679 from three quarters, 1142 621 from the side).
//
// Metres over the rail and from the middle. The skin runs from the buffer beam's top to the roof; the end
// is flat over the middle 0.84 and rounds into the walls, upright to the cab cap and leaning back above it.
// Round the foot of the end runs a projecting lip. Below it the skirt is one plate in the walls' plane whose
// lower edge is cut in arches over the axles, with a tongue over each bogie's middle and a deep box between
// the bogies; at the ends it tapers into the buffer beam.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import type { Band } from "./cd163.ts";
import { lerpTable, onEnd, rect, roundRect, shell, surfaceDecal, surfacePanel, sweepZ, type Place, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;

/** Half the width; the eave and the crown of the cab roofs. */
export const W = 1.425, EAVE = 3.465, CROWN = 3.87;
/** The lip round the end's foot; the skin's lower edge, which is the buffer beam's top. */
export const LIP = 1.44, FOOT = 1.21;
/** The bogies' pivots, from the middle. */
export const PIVOT = 3.9;
/** The skirt's lower edge from the middle to the beam: [x, y] (the box between the bogies hangs below it). */
export const ARCH = 0.95;
export const SKIRT: Table = [[0, ARCH], [3.34, ARCH], [3.44, 0.92], [3.67, 0.725], [4.13, 0.725], [4.36, 0.92], [4.46, ARCH], [6.06, ARCH], [6.7, 0.838]];
/** The box between the bogies: half its length at the arch and at its foot, and the foot. */
export const BOX = [1.2, 0.85, 0.43] as const;
/** The buffer beam: its face, half its width, its lower edge. */
export const BEAM = 7.6, BEAM_W = 1.22, BEAM_Y = 0.838;

/** The end's centre line [y, x], bottom first. */
const TIP: Table = [
  [FOOT, 7.42], [LIP, 7.42], [2.5, 7.41], [3.3, 7.29], [EAVE, 7.26],
  [3.58, 7.2], [3.68, 7.06], [3.76, 6.86], [3.82, 6.58], [CROWN, 6.2],
];
const HW: Table = [[FOOT, W], [EAVE, W], [3.58, 1.385], [3.68, 1.27], [3.76, 1.08], [3.82, 0.82], [CROWN, 0.45]];
const CORNER = 0.3, BOW = 0.15;

/** The end's plan for the half width w: flat, a slight sweep, the round corner. */
function endPlan(w: number): ReadonlyArray<readonly [number, number]> {
  const k = w - CORNER, out: Array<readonly [number, number]> = [[0, 0], [k * 0.29, 0.012], [k * 0.66, 0.066], [k, BOW]];
  for (const a of [22.5, 45, 67.5, 90]) {
    const t = (a * Math.PI) / 180;
    out.push([k + CORNER * Math.sin(t), BOW + CORNER * (1 - Math.cos(t))]);
  }
  return out;
}
/** Where the flat wall ends at height y, and the skirt with it. */
export const wallEnd = (y: number): number => lerpTable(TIP, y) - BOW - CORNER;
const XC = wallEnd(FOOT);

export interface Obb1142Paint {
  side: readonly Band[];
  end: readonly Band[];
  roof: string;
  skirt: string;
  /** The top headlight's barrel, and the shield under it between the screens. */
  barrel: string;
  shield: string;
  /** The lamps' housings, the rails and the mirrors: the front's paint; the projecting lip's. */
  front: string;
  lampBase: string;
  lip: string;
  /** The line under the roof's edge. */
  eaveLine: string;
  ink: string;
  frontInk: string;
  number: string;
  /** The side's emblem and number: their centres to the reader's right of the middle, the number's height. */
  emblemAt: readonly [number, number, number];
  numberAt: readonly [number, number, number];
  /** The cab cap's paint on the walls behind the corner, where it runs back over them. */
  capSweep?: string;
}

/** The skin's spec, for whatever is laid on it. */
export const obb1142Spec = (p: Obb1142Paint): ShellSpec => ({
  heights: [...new Set([...TIP.map(([y]) => y), ...HW.map(([y]) => y)])].sort((a, b) => a - b),
  tip: (y) => lerpTable(TIP, y), hw: (y) => lerpTable(HW, y), endPlan: (y) => endPlan(lerpTable(HW, y)),
  side: p.side, end: p.end, corner: "end", roof: p.roof,
});

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The end's outline in plan at height y, `d` off the skin, from wall to wall through |x| = back: [x, z]. */
function outline(e: number, y: number, d: number, back: number): Array<[number, number]> {
  const tip = lerpTable(TIP, y), w = lerpTable(HW, y);
  const half: Array<[number, number]> = endPlan(w).map(([z, b]): [number, number] => [tip - b, z]);
  half.push([back, w]);
  const line = [...[...half].reverse().map(([x, z]): [number, number] => [x, -z]), ...half.slice(1)];
  return line.map(([x, z], i): [number, number] => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!;
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    return [e * (x + (dz / l) * d), z - (dx / l) * d];
  });
}

/** A strip standing `d` off the end and round its corners, from the wall at |x| = back to the other wall; a painted `line` has its face alone. */
function belt(m: MeshBuilder, mat: string, e: number, y0: number, y1: number, d: number, back: number, line = false): void {
  const ym = (y0 + y1) / 2, o = outline(e, ym, d, back), i = outline(e, ym, -0.01, back);
  const top: Vec3[] = [], foot: Vec3[] = [];
  for (let k = 1; k < o.length; k++) {
    const [a, b, p, q] = [o[k - 1]!, o[k]!, i[k - 1]!, i[k]!];
    const v = (r: [number, number], y: number): Vec3 => [r[0], y, r[1]];
    const n: Vec3 = [a[0] - p[0] + b[0] - q[0], 0, a[1] - p[1] + b[1] - q[1]];
    m.facets(mat, [v(a, y0), v(b, y0), v(b, y1), v(a, y0), v(b, y1), v(a, y1)], n);
    if (line) continue;
    top.push(v(a, y1), v(b, y1), v(q, y1), v(a, y1), v(q, y1), v(p, y1));
    foot.push(v(a, y0), v(b, y0), v(q, y0), v(a, y0), v(q, y0), v(p, y0));
  }
  if (line) return;
  m.facets(mat, top, [0, 1, 0]);
  m.facets(mat, foot, [0, -1, 0]);
  for (const k of [0, o.length - 1]) {
    const v = (r: [number, number], y: number): Vec3 => [r[0], y, r[1]];
    m.facets(mat, [v(o[k]!, y0), v(i[k]!, y0), v(i[k]!, y1), v(o[k]!, y0), v(i[k]!, y1), v(o[k]!, y1)], [-e, 0, 0]);
  }
}

/** A round bar bent through `pts`, mitred at the bends, closed at its ends. */
export function bentRod(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n: number): void {
  const unit = (a: Vec3, b: Vec3): Vec3 => { const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const last = pts.length - 1;
  // the plane the bar is bent in gives every ring the same upright
  let up: Vec3 = [0, 1, 0];
  for (let i = 1; i < last; i++) {
    const c = cross(unit(pts[i - 1]!, pts[i]!), unit(pts[i]!, pts[i + 1]!)), l = Math.hypot(c[0], c[1], c[2]);
    if (l > 1e-3) { up = [c[0] / l, c[1] / l, c[2] / l]; break; }
  }
  const rings: Vec3[][] = pts.map((p, i) => {
    const a = i > 0 ? unit(pts[i - 1]!, p) : unit(p, pts[1]!), b = i < last ? unit(p, pts[i + 1]!) : a;
    const t: Vec3 = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(t[0], t[1], t[2]), half = l / 2;
    const w = cross([t[0] / l, t[1] / l, t[2] / l], up);
    return Array.from({ length: n }, (_, k): Vec3 => {
      const f = (k / n) * Math.PI * 2, c = Math.cos(f) * r, d = (Math.sin(f) * r) / half;
      return [p[0] + c * up[0] + d * w[0], p[1] + c * up[1] + d * w[1], p[2] + c * up[2] + d * w[2]];
    });
  });
  for (let i = 1; i <= last; i++)
    for (let k = 0; k < n; k++) {
      const [a, b, c, d] = [rings[i - 1]![k]!, rings[i - 1]![(k + 1) % n]!, rings[i]![(k + 1) % n]!, rings[i]![k]!];
      const o: Vec3 = [a[0] + b[0] - 2 * pts[i - 1]![0], a[1] + b[1] - 2 * pts[i - 1]![1], a[2] + b[2] - 2 * pts[i - 1]![2]];
      m.facets(mat, [a, b, c, a, c, d], o);
    }
  for (const i of [0, last]) {
    const q = rings[i]!, t = unit(pts[i === 0 ? 1 : last - 1]!, pts[i]!);
    m.facets(mat, q.slice(2).flatMap((v, k): Vec3[] => [q[0]!, q[k + 1]!, v]), t);
  }
}

// --- the shell and the skirt ----------------------------------------------------------------------

/** The skirt's lower edge from end to end. */
const EDGE: Array<[number, number]> = [...[...SKIRT.slice(1), [XC, BEAM_Y] as const].reverse().map(([x, y]): [number, number] => [-x, y]), ...[...SKIRT.slice(1), [XC, BEAM_Y] as const].map(([x, y]): [number, number] => [x, y])];

function skirt(m: MeshBuilder, p: Obb1142Paint): void {
  const T = 0.05;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right plate" : "left plate", () => {
      const out: Vec3[] = [], back: Vec3[] = [];
      const [z, zi] = [s * W, s * (W - T)];
      for (let i = 1; i < EDGE.length; i++) {
        const [a, b] = [EDGE[i - 1]!, EDGE[i]!];
        if (b[0] - a[0] < 1e-6) continue;
        const q = (w: number): Vec3[] => [[a[0], a[1], w], [b[0], b[1], w], [b[0], FOOT, w], [a[0], a[1], w], [b[0], FOOT, w], [a[0], FOOT, w]];
        out.push(...q(z));
        back.push(...q(zi));
        m.facets(p.skirt, [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], zi], [a[0], a[1], z], [b[0], b[1], zi], [a[0], a[1], zi]], [b[1] - a[1], a[0] - b[0], 0]);
      }
      m.facets(p.skirt, out, [0, 0, s]);
      m.facets("underframe", back, [0, 0, -s]);
    });
  m.scope("box between the bogies", () => {
    const [a, b, y] = BOX;
    sweepZ(m, p.skirt, [[-b, y], [b, y], [a, ARCH], [-a, ARCH]], [-W, W]);
    for (const s of [-1, 1]) {
      surfaceDecal(m, "seam", wallAt(s, W), [0, 0, s], [rect(-a, ARCH - 0.006, a, ARCH + 0.006), rect(-0.99, 0.68, 0.99, 0.687)], 0.003);
      for (const x of [-0.55, -0.2, 0.2, 0.55]) boss(m, "bolt", "z", ngon(6, 0.022, 0, x, ARCH - 0.09), s * (W - 0.005), s * (W + 0.012));
    }
  });
  m.scope("floor", () => block(m, "underframe", -XC, XC, 1.05, 1.13, -W + 0.045, W - 0.045));
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front beam" : "rear beam", () => {
      // tapering from the walls to the beam's face
      const plan: Ring = [[e * XC, -W], [e * (BEAM - 0.16), -BEAM_W - 0.02], [e * BEAM, -BEAM_W + 0.03], [e * BEAM, BEAM_W - 0.03], [e * (BEAM - 0.16), BEAM_W + 0.02], [e * XC, W]];
      const ring = e > 0 ? [...plan].reverse() : plan;
      m.prism(p.skirt, ring, BEAM_Y, FOOT);
      m.cap("underframe", ring, BEAM_Y, false);
    });
}

function roofCap(m: MeshBuilder, p: Obb1142Paint): void {
  m.scope("roof edge", () => {
    // the roof's rolled edge over the eave, all the way round
    for (const e of [-1, 1]) belt(m, "drip", e, EAVE - 0.012, EAVE + 0.018, 0.018, 0);
  });
  if (p.eaveLine !== "drip") m.scope("eave line", () => { for (const e of [-1, 1]) belt(m, p.eaveLine, e, EAVE - 0.062, EAVE - 0.022, 0.004, 0, true); });
}

export function obb1142Shell(m: MeshBuilder, p: Obb1142Paint): void {
  m.scope("skin", () => shell(m, obb1142Spec(p)));
  // the ends' undersides, where they overhang the beams
  m.scope("ends' foot", () => {
    for (const e of [-1, 1]) {
      const q = outline(e, FOOT, 0, XC - 0.05), v = (i: number): Vec3 => [q[i]![0], FOOT + 0.002, q[i]![1]];
      m.facets("underframe", q.slice(2).flatMap((_, i): Vec3[] => [v(0), v(i + 1), v(i + 2)]), [0, -1, 0]);
    }
  });
  m.scope("skirt", () => skirt(m, p));
  roofCap(m, p);
}

// --- the emblem and the numbers --------------------------------------------------------------------

/** Half of the "Pflatsch" of 1974 about (0, 0), 1 high, cut into convex pieces; the other half is this one turned about. */
const STROKE: ReadonlyArray<Ring> = [
  [[0.05, 0.13], [0.47, 0.105], [0.725, 0.46], [0.01, 0.5]],
  [[0.05, 0.13], [0.01, 0.5], [-0.17, 0.455], [-0.035, 0.1]],
  [[-0.035, 0.1], [-0.17, 0.455], [-0.31, 0.32], [-0.08, 0.035]],
  [[-0.08, 0.035], [-0.31, 0.32], [-0.4, 0.14], [-0.43, -0.035], [-0.09, -0.06]],
];
/** The emblem `h` high about (u, v); `flip` for a surface seen from its -u side. */
export function pflatsch(u: number, v: number, h: number, flip: boolean): Ring[] {
  const out: Ring[] = [];
  for (const q of STROKE) for (const r of [1, -1]) out.push(q.map(([a, b]): [number, number] => [u + (flip ? -1 : 1) * r * a * h, v + r * b * h]));
  return out;
}

const DIGITS = { weight: 0.18, gap: 0.13 };
/** The number, `h` high and `w` wide about (u, v). */
export function number(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: string, u: number, v: number, h: number, w: number, flip: boolean): void {
  const w0 = wordWidth(text, h, { ...DIGITS, width: 0.5 }), w1 = wordWidth(text, h, { ...DIGITS, width: 1 });
  const style = { ...DIGITS, width: 0.5 + (0.5 * (w - w0)) / (w1 - w0) };
  m.facets(mat, letters(text, flip ? u + w / 2 : u - w / 2, v - h / 2, h, flip, style).map(([a, b]) => at(a, b, 0.012)), n);
}

// --- the ends ---------------------------------------------------------------------------------------

/** The windscreens: off the centre at the pillar and outside, low and high, and their sill and head. */
export const SCREEN = { inner: [0.075, 0.08], outer: [1.175, 1.115], y: [2.56, 3.305] } as const;
/** The lamps: headlights and tail lamps (z, y, the housing's radius), the top headlight (y, radius, face). */
export const HEAD = { z: 0.887, y: 1.79, r: 0.232 } as const;
export const TAIL = { z: 0.865, y: 2.205, r: 0.115 } as const;
export const TOP = { y: 3.65, r: 0.163, x: 7.45 } as const;

/** A four-sided outline with its corners rounded by r, anticlockwise. */
export function rounded(q: Ring, r: number): Ring {
  const out: Ring = [];
  for (let i = 0; i < 4; i++) {
    const p = q[i]!, a = q[(i + 3) % 4]!, b = q[(i + 1) % 4]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const s: [number, number] = [p[0] + ((a[0] - p[0]) * r) / la, p[1] + ((a[1] - p[1]) * r) / la], t: [number, number] = [p[0] + ((b[0] - p[0]) * r) / lb, p[1] + ((b[1] - p[1]) * r) / lb];
    for (const k of [0, 0.5, 1]) {
      const [u, v, w] = [(1 - k) * (1 - k), 2 * k * (1 - k), k * k];
      out.push([u * s[0] + v * p[0] + w * t[0], u * s[1] + v * p[1] + w * t[1]]);
    }
  }
  return out;
}

/** A round lamp standing out of the face to |x| = x: its housing, the bright rim with its clamps, the lens. */
function lamp(m: MeshBuilder, e: number, sp: ShellSpec, z: number, y: number, r: number, x: number, housing: string, lens: string, clamps: boolean): void {
  const n = r > 0.15 ? 16 : 10, foot = onEnd(sp, e)(Math.sign(z) * (Math.abs(z) + r * 0.95), y, -0.04)[0];
  m.scope("housing", () => boss(m, housing, "x", ngon(n, r, Math.PI / n, z, y), foot, e * x));
  m.scope("rim", () => boss(m, "chrome", "x", ngon(n, r * 0.95, Math.PI / n, z, y), e * (x - 0.01), e * (x + 0.035)));
  if (clamps) m.scope("clamps", () => { for (let k = 0; k < 4; k++) { const a = Math.PI * (0.25 + k / 2), [u, v] = [z + r * 0.835 * Math.cos(a), y + r * 0.835 * Math.sin(a)]; surfaceDecal(m, "rim", faceAt(e, x + 0.035), [e, 0, 0], [rect(u - 0.017, v - 0.017, u + 0.017, v + 0.017)], 0.012); } });
  const at = faceAt(e, x + 0.035), nn: Vec3 = [e, 0, 0];
  if (r > 0.15) {
    surfaceDecal(m, "rim", at, nn, [ngon(n, r * 0.85, Math.PI / n, z, y)], 0.003);
    surfaceDecal(m, lens, at, nn, [ngon(n, r * 0.81, Math.PI / n, z, y)], 0.006);
    surfaceDecal(m, "reflector", at, nn, [ngon(8, r * 0.36, Math.PI / 8, z, y)], 0.009);
    surfaceDecal(m, "bulb", at, nn, [ngon(6, r * 0.13, 0, z, y)], 0.012);
  } else surfaceDecal(m, lens, at, nn, [ngon(n, r * 0.78, Math.PI / n, z, y)], 0.004);
}

export function obb1142End(m: MeshBuilder, e: 1 | -1, p: Obb1142Paint): void {
  const sp = obb1142Spec(p), at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  const cols = [(W - CORNER) * 0.29, (W - CORNER) * 0.66, W - CORNER].flatMap((z) => [z, -z]);
  m.scope("windscreen", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const { inner: i, outer: o, y } = SCREEN;
        const pane = (k: number): Ring => {
          const q: Ring = [[i[0] + k, y[0] + k], [o[0] - k, y[0] + k], [o[1] - k, y[1] - k], [i[1] + k, y[1] - k]];
          return rounded(s > 0 ? q : q.map(([a, b]): [number, number] => [-a, b]).reverse(), 0.13 - k);
        };
        m.scope("frame", () => surfacePanel(m, "rubber", at, n, pane(0), -0.01, 0.016, cols, [3.3]));
        m.scope("glass", () => surfacePanel(m, "glass", at, n, pane(0.036), 0.01, 0.024, cols, [3.3]));
      });
  });
  m.scope("wipers", () => {
    // hung from the edge over each pane
    for (const s of [-1, 1]) {
      const z = s * 0.66;
      boss(m, "rim", "x", ngon(6, 0.03, 0, z, 3.375), at(z, 3.375, -0.01)[0], at(z, 3.375, 0.06)[0]);
      for (const d of [-0.018, 0.018]) m.rod("wiper", at(z + d, 3.37, 0.05), at(z - s * 0.24 + d, 3.05, 0.05), 0.008, 4);
      m.rod("rubber", at(z - s * 0.2, 3.2, 0.035), at(z - s * 0.25, 2.75, 0.035), 0.012, 4);
    }
  });
  m.scope("lip", () => belt(m, p.lip, e, LIP - 0.02, LIP + 0.012, 0.05, 6.1));
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right headlight" : "left headlight", () => lamp(m, e, sp, s * HEAD.z, HEAD.y, HEAD.r, sp.tip(HEAD.y) + 0.02, p.lampBase, "lampHead", true));
      m.scope(s > 0 ? "right tail lamp" : "left tail lamp", () => lamp(m, e, sp, s * TAIL.z, TAIL.y, TAIL.r, sp.tip(TAIL.y) - 0.01, p.front, "lampRed", false));
    }
    m.scope("top headlight", () => topLight(m, e, p));
  });
  m.scope("grab rails", () => {
    // from beside the middle across the screens' foot, round the corner and back to the door
    const y = 2.4, o = outline(e, y, 0.055, 5.98), i = outline(e, y, -0.01, 5.98), mid = (o.length - 1) / 2;
    for (const s of [-1, 1]) {
      const idx = Array.from({ length: mid }, (_, k) => mid + s * (k + 1));
      const pts: Vec3[] = [[o[mid]![0], y, s * 0.13], ...idx.map((k): Vec3 => [o[k]![0], y, o[k]![1]])];
      bentRod(m, p.front, pts, 0.02, 4);
      for (const k of [idx[0]!, idx[2]!, idx[6]!]) m.rod(p.front, [i[k]![0], y, i[k]![1]], [o[k]![0], y, o[k]![1]], 0.013, 4, false);
    }
    // the hoop at the reader's right corner, by the headlight, standing forward and a little out
    const hoop: Vec3[] = ([[1.91, -0.02], [1.91, 0.15], [1.87, 0.19], [1.52, 0.19], [1.48, 0.15], [1.48, -0.02]] as const).map(([v, d]): Vec3 => [e * (7.19 + d * 0.96), v, -e * (1.32 + d * 0.28)]);
    bentRod(m, p.front, hoop, 0.018, 5);
  });
  m.scope("lamp brackets", () => {
    for (const y of [2.36, 1.72]) for (const [a, b, d] of [[0, 0.075, 0.05], [-0.06, -0.01, 0.035]] as const) block(m, "bracket", ...pair(e, sp.tip(y) - 0.01, sp.tip(y) + d), y + a, y + b, -0.035, 0.035);
  });
  m.scope("emblem", () => surfaceDecal(m, p.ink, at, n, pflatsch(0, 2.09, 0.43, e > 0), 0.012));
  m.scope("number", () => number(m, p.frontInk, at, n, p.number, 0, 1.575, 0.15, 0.92, e > 0));
}

/** The top headlight: a barrel running back into the roof, and the rounded shield under it between the screens. */
function topLight(m: MeshBuilder, e: number, p: Obb1142Paint): void {
  const { y, r, x } = TOP, N = 16;
  m.scope("housing", () => {
    m.sweep(p.barrel, "x", ngon(N, r, Math.PI / N, 0, y), e * (x - 0.34), ngon(N, r, Math.PI / N, 0, y), e * (x - 0.03), false);
    m.sweep(p.barrel, "x", ngon(N, r * 0.92, Math.PI / N, 0, y - 0.05), e * (x - 1.15), ngon(N, r, Math.PI / N, 0, y), e * (x - 0.34), false);
    // the shield: as wide as the barrel at its middle, round at its foot on the pillar
    const foot = 3.28, half: Ring = [[r * 0.96, y - 0.05], [r * 0.93, y - 0.17], [r * 0.72, foot + 0.07], [r * 0.4, foot + 0.012]];
    const q: Ring = [...half, ...[...half].reverse().map(([a, b]): [number, number] => [-a, b])];
    boss(m, p.shield, "x", q, e * 7.08, e * (x - 0.1));
  });
  m.scope("rim", () => boss(m, "rim", "x", ngon(N, r * 1.04, Math.PI / N, 0, y), e * (x - 0.05), e * x));
  const at = faceAt(e, x), n: Vec3 = [e, 0, 0];
  surfaceDecal(m, "chrome", at, n, [ngon(N, r * 0.9, Math.PI / N, 0, y)], 0.004);
  surfaceDecal(m, "lampHead", at, n, [ngon(N, r * 0.8, Math.PI / N, 0, y)], 0.008);
  surfaceDecal(m, "reflector", at, n, [ngon(8, r * 0.4, Math.PI / 8, 0, y)], 0.012);
}

// --- the sides ----------------------------------------------------------------------------------------

/** The machine room's eleven openings: their pitch, width, foot and head. */
export const OPENING = { pitch: 0.951, w: 0.85, y: [2.78, 3.332] } as const;
/** The cab's door and window. */
export const DOOR = { x: [5.27, 5.87], win: [5.34, 5.835], y: [2.565, 3.31] } as const;
export const CAB_WINDOW = { x: [6.035, 6.59], y: [2.575, 3.318] } as const;

/** The corner's quarter circle from the wall's end: [forward, out] of its radius. */
const ARC: Table = [90, 67.5, 45, 22.5, 0].map((a): [number, number] => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]);
/** The cab cap's head on the wall behind the corner. */
const CAP_HEAD: Ring = [[wallEnd(3.3), 3.3], [wallEnd(EAVE), EAVE], [6.75, EAVE]];

export function obb1142Side(m: MeshBuilder, s: 1 | -1, p: Obb1142Paint): void {
  const at = wallAt(s, W), n: Vec3 = [0, 0, s];
  m.scope("machine room", () => {
    for (let k = -5; k <= 5; k++) {
      const x = k * OPENING.pitch, [a, b] = [x - OPENING.w / 2, x + OPENING.w / 2], [y0, y1] = OPENING.y;
      // seen from either side the barred window is left of the middle, the plain one right of it
      const window = Math.abs(k) === 1, barred = k === -s;
      m.scope(window ? `window ${k + 6}` : `grille ${k + 6}`, () => {
        surfacePanel(m, barred ? "alloy" : "rubber", at, n, roundRect(a, b, y0, y1, 0.1, 2), 0, 0.018);
        if (window) m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.035, b - 0.035, y0 + 0.035, y1 - 0.035, 0.07, 2), 0.01, 0.024));
        else {
          surfaceDecal(m, "louvre", at, n, [roundRect(a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, 0.075, 2)], 0.021);
          const slats: Ring[] = [];
          for (let i = 0; i < 12; i++) { const u = a + 0.075 + (i * (OPENING.w - 0.15)) / 11, k0 = i === 0 || i === 11 ? 0.075 : 0.045; slats.push(rect(u - 0.017, y0 + k0, u + 0.017, y1 - k0)); }
          surfaceDecal(m, "slat", at, n, slats, 0.026);
        }
        if (barred) surfacePanel(m, "alloy", at, n, rect(a + 0.02, 3.05, b - 0.02, 3.08), 0.02, 0.03);
      });
    }
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      const ex = (a: number, b: number): [number, number] => pair(e, a, b);
      if (p.capSweep) m.scope("cab cap", () => {
        // the cap's edge leans: at its head it lies on the wall, at its foot well round the corner, so the
        // walls' red runs on over the corner under it
        const [y0, y1, reach] = [2.5, 3.3, 0.8];
        surfaceDecal(m, p.capSweep!, at, n, [(e > 0 ? CAP_HEAD : CAP_HEAD.map(([u, v]): [number, number] => [-u, v]).reverse())], 0.003);
        const spot = (f: number, y: number): Vec3 => {
          // on the corner's facets, f of the way from the wall's end to the corner's front
          const k = Math.min(3, ARC.findIndex((_, i) => i === 3 || f <= ARC[i + 1]![0])), [a, b] = [ARC[k]!, ARC[k + 1]!], t = (f - a[0]) / (b[0] - a[0]);
          return [e * (wallEnd(y) + CORNER * f + 0.002), y, s * (W - CORNER + CORNER * (a[1] + (b[1] - a[1]) * t) + 0.003)];
        };
        const cuts = [...ARC.map(([f]) => f).filter((f) => f < reach), reach], top = (f: number): number => y1 + ((y0 - y1) * f) / reach;
        for (let k = 1; k < cuts.length; k++) {
          const [f, g] = [cuts[k - 1]!, cuts[k]!], [a, b, c, d] = [spot(f, y0), spot(g, y0), spot(g, top(g)), spot(f, top(f))];
          m.facets(p.front, k === cuts.length - 1 ? [a, b, d] : [a, b, c, a, c, d], [e, 0, s]);
        }
      });
      m.scope("window", () => {
        const [a, b] = ex(...CAB_WINDOW.x), [y0, y1] = CAB_WINDOW.y;
        surfacePanel(m, "rubber", at, n, roundRect(a, b, y0, y1, 0.1), 0, 0.016);
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, 0.075), 0.01, 0.022));
      });
      m.scope("door", () => {
        const [a, b] = ex(...DOOR.x), [u, v] = ex(...DOOR.win), y1 = 3.39;
        surfaceDecal(m, "seam", at, n, [rect(a, LIP + 0.012, a + 0.012, y1), rect(b - 0.012, LIP + 0.012, b, y1), rect(a + 0.012, y1 - 0.012, b - 0.012, y1)], 0.006);
        surfacePanel(m, "rubber", at, n, roundRect(u, v, DOOR.y[0], DOOR.y[1], 0.1), 0, 0.016);
        m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u + 0.03, v - 0.03, DOOR.y[0] + 0.03, DOOR.y[1] - 0.03, 0.075), 0.01, 0.022));
        const h = e * (DOOR.x[1] - 0.09);
        block(m, "steel", h - 0.05, h + 0.05, 2.27, 2.3, ...side(s, W - 0.005, W + 0.04));
      });
      m.scope("handrails", () => {
        for (const x of [DOOR.x[0] - 0.075, DOOR.x[1] + 0.03]) {
          const q = ([[2.8, 0], [2.74, 0.06], [1.36, 0.06], [1.27, 0]] as const).map(([y, d]): Vec3 => [e * x, y, s * (W + d)]);
          bentRod(m, "steel", q, 0.021, 4);
        }
      });
      m.scope("foothold", () => {
        const [a, b] = ex(5.37, 5.86);
        surfacePanel(m, "pocket", at, n, roundRect(a, b, 1.12, 1.29, 0.07, 2), -0.01, 0.008);
        block(m, "step", a + 0.05, b - 0.05, 1.13, 1.145, ...side(s, W, W + 0.02));
      });
      m.scope("mirror", () => {
        const [a, b] = ex(CAB_WINDOW.x[1] - 0.17, CAB_WINDOW.x[1] - 0.03);
        block(m, p.front, a, b, 2.76, 3.2, ...side(s, W + 0.05, W + 0.075));
        for (const y of [2.82, 3.12]) block(m, p.front, ...ex(CAB_WINDOW.x[1] - 0.05, CAB_WINDOW.x[1] + 0.03), y, y + 0.025, ...side(s, W - 0.005, W + 0.052));
      });
      m.scope("pivot", () => {
        const x = e * PIVOT;
        boss(m, p.skirt, "z", ngon(12, 0.085, 0, x, 0.96), s * (W - 0.005), s * (W + 0.022));
        surfaceDecal(m, "pocket", (u, v, d) => [u, v, s * (W + 0.022 + d)], n, [ngon(10, 0.058, 0, x, 0.96)], 0.004);
        surfaceDecal(m, "white", at, n, [rect(x - 0.05, 1.065, x + 0.05, 1.09)], 0.004);
      });
    });
  m.scope("emblem", () => surfaceDecal(m, p.ink, at, n, pflatsch(s * p.emblemAt[0], p.emblemAt[1], p.emblemAt[2], s < 0), 0.006));
  m.scope("number", () => number(m, p.ink, wallAt(s, W - 0.006), n, p.number, s * p.numberAt[0], p.numberAt[1], p.numberAt[2], 0.95, s < 0));
  m.scope("lettering", () => {
    // the table of data behind the door at the reader's left
    const lines: Ring[] = [];
    for (let k = 0; k < 6; k++) { const y = 2.25 - k * 0.055, x = -s * 4.72; lines.push(rect(x - 0.17, y, x - 0.1, y + 0.018), rect(x + 0.08, y, x + 0.16, y + 0.018)); }
    surfaceDecal(m, p.ink, at, n, lines, 0.006);
  });
}
