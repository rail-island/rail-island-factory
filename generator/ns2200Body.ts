// The cab and the hood of the NS 2200 (nl2200.ts), measured on photographs of 2205, 2207, 2208, 2225, 2278 and 2299
// (assets/ns-2200) whose cameras were solved together from the 14.01 m over the buffers, the buffers' 1.75 m and the
// 950 mm wheels; they agree to about 2 px (15 to 20 mm). Metres over the rail and from the middle, the cab at -x:
//
// - the cab from -6.43 to -3.80, 2.90 wide, the eaves at 3.53 under a flat arch to 3.93; the end stands upright to a
//   seam at 1.90 and leans back 0.125 from there to the eaves; its windows 0.68 to 1.33 out, 2.66 to 3.37 up; headlamps
//   in drums 0.84 out at 1.62, the small marker lamps at 3.59; the driver's door only on the right (+z) between two long
//   rails, with four steps sunk below it; on the left a window alone; the rear wall has a door either side of the hood;
// - the hood 1.77 wide, its front right over the buffer beam: 6.355 at the foot, leaning back 0.16 to the shoulders at
//   3.50, a hardly arched top at 3.64; headlamps 0.60 out at 1.62, 0.31 across, standing off a raised box from 1.41 to 1.79;
//   three lamps at 3.25; along the side a ledge at 3.0 over fourteen louvres 0.496 apart, three more below the line;
// - the cream lines, read off 2225 and 2208 every 0.09 m: level at the corners, falling in ever steeper wings to a
//   point in the middle; the lower one runs along the side at 2.14 to 2.245, the upper ends 1.2 m behind the front.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Band } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { exhaust } from "./dieselParts.ts";
import { lerpTable, onEnd, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Span = readonly [number, number];

/** The sill's foot and the walkway on it. */
export const SILL = 1.23;
export const WALK = 1.36;
/** Half the cab's width, its end below the seam, its rear wall, the eaves, the crown. */
export const W = 1.45;
export const CAB_END = 6.43;
export const CAB_REAR = 3.8;
export const EAVE = 3.53;
export const CAB_CROWN = 3.93;
export const SEAM = 1.9;
const LEAN = 0.125;
const CAB_R = 0.07;
/** Half the hood's width, its front's foot, its shoulders and top. */
export const HOOD_W = 0.885;
export const HOOD_FRONT = 6.355;
export const HOOD_TOP = 3.64;
const HOOD_R = 0.1;
/** The cream line along the sides. */
const LINE: Span = [2.14, 2.245];
const UPPER: Span = [2.363, 2.476];
/** Below here the brown cab's end is red. */
const RED_TOP = 1.4;

export interface Ns2200Paint {
  /** The cab, its roof, the hood, its front's panel (yellow in its dark frame), its roof. */
  cab: string;
  cabRoof: string;
  hood: string;
  panel?: string;
  /** The cab end's foot. */
  cabFoot: string;
  /** The lockers beside the hood and their steps. */
  locker: string;
  /** The seams of the cab's plates and of the hood's doors. */
  cabSeam: string;
  seam: string;
  /** The headlamps' drums and rims at the hood's front. */
  lampRim: string;
  /** The cream lines, emblem and plates of the brown; without them numbers, logo and beacons. */
  lines: boolean;
  number: string;
}

export const CAB_HW: Table = [[SILL, W], [EAVE, W], [3.59, 1.41], [3.67, 1.27], [3.76, 1.06], [3.84, 0.8], [3.9, 0.48], [CAB_CROWN, 0.16]];
const cabFront = (y: number): number => CAB_END - (y > SEAM ? ((y - SEAM) * LEAN) / (EAVE - SEAM) : 0);
const HOOD_HW: Table = [[WALK, HOOD_W], [3.5, HOOD_W], [3.55, HOOD_W - 0.015], [3.59, HOOD_W - 0.06], [3.612, HOOD_W - 0.15], [HOOD_TOP, 0.2]];
const hoodFront = (y: number): number => HOOD_FRONT - (y - WALK) * 0.0755;

const V_CAB: readonly number[] = [SEAM];

// --- surfaces ------------------------------------------------------------------------------------

/** The cab's end: u = z, d outward (-x). */
const cabEnd: Place = (u, v, d) => [-(cabFront(v) + d), v, u];
const cabRear: Place = (u, v, d) => [-CAB_REAR + d, v, u];
const cabSide = (s: number): Place => (u, v, d) => [u, v, s * (W + d)];
const hoodSide = (s: number): Place => (u, v, d) => [u, v, s * (HOOD_W + d)];

const HOOD_BACK = 4.2;
const HOOD_XC = (HOOD_FRONT - HOOD_BACK) / 2;
/** The hood's plan at half width w: the corners rounded. */
function hoodPlan(w: number): ReadonlyArray<readonly [number, number]> {
  const r = Math.min(HOOD_R, w * 0.5), out: Array<readonly [number, number]> = [[0, 0], [w - r, 0]];
  for (const a of [30, 60, 90]) { const t = (a * Math.PI) / 180; out.push([w - r + r * Math.sin(t), r * (1 - Math.cos(t))]); }
  return out;
}

export function hoodSpec(p: Ns2200Paint): ShellSpec {
  const hw = (y: number) => lerpTable(HOOD_HW, y);
  const bands: Band[] = p.lines ? [[WALK, LINE[0], p.hood], [LINE[0], LINE[1], "cream"], [LINE[1], HOOD_TOP, p.hood]] : [[WALK, HOOD_TOP, p.hood]];
  return {
    heights: HOOD_HW.map((q) => q[0]), hw, xc: HOOD_XC,
    tip: (y) => hoodFront(y) - HOOD_XC - (y > 3.5 ? (HOOD_W - hw(y)) * 0.25 : 0),
    endPlan: (y) => hoodPlan(hw(y)),
    side: bands, end: [[WALK, HOOD_TOP, p.hood]], corner: "side", roof: p.hood, ends: [1],
  };
}

/** The cab's skin: rings with the end leaning back over the seam and the corners rounded, the rear wall upright. */
function cabSkin(m: MeshBuilder, p: Ns2200Paint): void {
  const ys = [...new Set([...CAB_HW.map((q) => q[0]), SEAM, ...(p.lines ? [RED_TOP, LINE[0], LINE[1]] : [])])].sort((a, b) => a - b);
  // one side of a ring from the end's middle to the rear wall's, and what each edge belongs to
  const half = (y: number): Array<[number, number]> => {
    const w = lerpTable(CAB_HW, y), f = cabFront(y), r = Math.min(CAB_R, w * 0.4), q: Array<[number, number]> = [[-f, 0], [-f, w - r]];
    for (const a of [30, 60, 90]) { const t = (a * Math.PI) / 180; q.push([-f + r * (1 - Math.cos(t)), w - r + r * Math.sin(t)]); }
    q.push([-CAB_REAR, w], [-CAB_REAR, 0]);
    return q;
  };
  const band = (y: number, e: number): string => {
    if (e === 5) return p.cab;
    if (e === 4) return y > EAVE ? p.cabRoof : p.lines && y > LINE[0] && y < LINE[1] ? "cream" : p.cab;
    if (e === 0) return y < RED_TOP && p.lines ? p.cabFoot : p.cab;
    return p.lines && y > LINE[0] && y < LINE[1] ? "cream" : p.cab;
  };
  const names = ["end", "corner", "corner", "corner", "side", "rear wall"];
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    for (let e = 0; e < 6; e++) m.scope(names[e]!, () => {
      for (let i = 1; i < ys.length; i++) {
        const y0 = ys[i - 1]!, y1 = ys[i]!, a = half(y0), b = half(y1);
        const P = (q: [number, number], y: number): Vec3 => [q[0], y, s * q[1]];
        const [a0, a1, b0, b1] = [P(a[e]!, y0), P(a[e + 1]!, y0), P(b[e]!, y1), P(b[e + 1]!, y1)];
        const n: Vec3 = [-(a[e + 1]![1] - a[e]![1]), 0, s * (a[e + 1]![0] - a[e]![0])];
        m.facets(band((y0 + y1) / 2, e), [a0, a1, b1, a0, b1, b0], n);
      }
    });
  });
  const top = half(CAB_CROWN);
  m.scope("crown", () => {
    const o: Vec3[] = [...top.map((q): Vec3 => [q[0], CAB_CROWN, q[1]]), ...[...top].reverse().map((q): Vec3 => [q[0], CAB_CROWN, -q[1]])], pts: Vec3[] = [];
    for (let i = 1; i + 1 < o.length; i++) pts.push(o[0]!, o[i]!, o[i + 1]!);
    m.facets(p.cabRoof, pts, [0, 1, 0]);
  });
  m.scope("floor", () => block(m, "underframe", -CAB_END + 0.03, -CAB_REAR - 0.02, SILL + 0.002, SILL + 0.03, -W + 0.02, W - 0.02));
}

// --- fittings --------------------------------------------------------------------------------------

/** A window: its rubber and the pane. */
function glazing(m: MeshBuilder, at: Place, n: Vec3, x: Span, y: Span, r: number, vB: readonly number[] = [], frame = "rubber", w = 0.032): void {
  m.scope("frame", () => surfacePanel(m, frame, at, n, roundRect(x[0], x[1], y[0], y[1], r), -0.01, 0.016, [], vB));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(x[0] + w, x[1] - w, y[0] + w, y[1] - w, Math.max(0.01, r - w * 0.6)), 0.01, 0.023, [], vB));
}

const strip = (m: MeshBuilder, mat: string, at: Place, n: Vec3, x0: number, y0: number, x1: number, y1: number, d = 0.004): void =>
  surfaceDecal(m, mat, at, n, [rect(x0, y0, x1, y1)], d);

/** The seams round a door's leaf. */
function seams(m: MeshBuilder, mat: string, at: Place, n: Vec3, x: Span, y: Span): void {
  const t = 0.014;
  strip(m, mat, at, n, x[0], y[0], x[1], y[0] + t);
  strip(m, mat, at, n, x[0], y[1] - t, x[1], y[1]);
  strip(m, mat, at, n, x[0], y[0] + t, x[0] + t, y[1] - t);
  strip(m, mat, at, n, x[1] - t, y[0] + t, x[1], y[1] - t);
}

/** A bent rod through the points; the lengths run a little into each other so that the bends are closed. */
export function pipe(m: MeshBuilder, mat: string, q: readonly Vec3[], r: number, n = 6): void {
  const past = (a: Vec3, b: Vec3, d: number): Vec3 => {
    const k = d / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return [b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k, b[2] + (b[2] - a[2]) * k];
  };
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1]!, b = q[i]!, first = i === 1, last = i === q.length - 1;
    m.rod(mat, first ? a : past(b, a, r * 0.4), last ? b : past(a, b, r * 0.4), r, n, first || last);
  }
}

/** A headlamp in its drum: out from x0 to x1 (|x|), a deep rim at its mouth, the reflector and the lens set back in it. */
function drumLamp(m: MeshBuilder, e: number, z: number, y: number, x0: number, x1: number, r: number, drum: string, rim: string): void {
  const K = 16, back = x1 - 0.065, g = (q: number) => ngon(K, q, 0, z, y);
  const circle = (q: number, x: number): Vec3[] => g(q).map((c): Vec3 => [e * x, c[1], c[0]]);
  const disc = (mat: string, q: number, x: number) => m.facets(mat, circle(q, x).flatMap((a, i, o): Vec3[] => [[e * x, y, z], a, o[(i + 1) % K]!]), [e, 0, 0]);
  m.scope("drum", () => m.sweep(drum, "x", g(r * 0.96), e * x0, g(r), e * (x1 - 0.03), false));
  m.scope("rim", () => {
    m.sweep(rim, "x", g(r), e * (x1 - 0.03), g(r * 0.97), e * x1, false);
    const a = circle(r * 0.97, x1), b = circle(r * 0.8, x1), c = circle(r * 0.72, back);
    for (let i = 0; i < K; i++) {
      const j = (i + 1) % K, t = ((i + 0.5) / K) * Math.PI * 2;
      m.facets(rim, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], [e, 0, 0]);
      m.facets("bore", [b[i]!, b[j]!, c[j]!, b[i]!, c[j]!, c[i]!], [0, Math.sin(t), -Math.cos(t)]);
    }
  });
  m.scope("lens", () => { disc("reflector", r * 0.73, back + 0.001); disc("lampHead", r * 0.57, back + 0.012); });
}

/** A marker lamp: a rounded rim standing a little off the end, the dark red lens in it. */
function marker(m: MeshBuilder, e: number, z: number, y: number, x: number, rim: string): void {
  const K = 12, g = (q: number) => ngon(K, q, 0, z, y);
  m.scope("rim", () => boss(m, rim, "x", g(0.098), e * (x - 0.05), e * (x + 0.03)));
  m.scope("lens", () => {
    boss(m, "rubber", "x", g(0.075), e * (x + 0.02), e * (x + 0.036));
    m.facets("markerRed", g(0.062).flatMap((a, i, o): Vec3[] => [[e * (x + 0.041), y, z], [e * (x + 0.041), a[1], a[0]], [e * (x + 0.041), o[(i + 1) % K]![1], o[(i + 1) % K]![0]]]), [e, 0, 0]);
  });
}

/** The lamp in the middle over the number: a drum tipped down from the roof. */
function middleLamp(m: MeshBuilder, e: number, y: number, x: number, mat: string): void {
  drumLamp(m, e, 0, y, x - 0.03, x + 0.13, 0.1, mat, mat);
}

/** A lined ribbon either side of the middle: [z, top, bottom] from the middle out. */
type Ribbon = ReadonlyArray<readonly [number, number, number]>;
function wings(m: MeshBuilder, at: Place, n: Vec3, rows: Ribbon): void {
  const q: Ring[] = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1]!, b = rows[i]!;
    q.push([[a[0], a[2]], [b[0], b[2]], [b[0], b[1]], [a[0], a[1]]], [[-a[0], a[1]], [-b[0], b[1]], [-b[0], b[2]], [-a[0], a[2]]]);
  }
  surfaceDecal(m, "cream", at, n, q, 0.005);
}
export const HOOD_LOWER: Ribbon = [[0, 1.86, 1.405], [0.03, 1.875, 1.6], [0.07, 1.905, 1.7], [0.113, 1.95, 1.776], [0.203, 2.03, 1.89], [0.293, 2.1, 1.97], [0.383, 2.152, 2.035], [0.474, 2.19, 2.075], [0.564, 2.217, 2.107], [0.68, 2.238, 2.133], [HOOD_W - HOOD_R, LINE[1], LINE[0]]];
export const HOOD_UPPER: Ribbon = [[0, 2.165, 1.99], [0.06, 2.21, 2.055], [0.113, 2.25, 2.1], [0.203, 2.312, 2.175], [0.293, 2.363, 2.235], [0.383, 2.403, 2.283], [0.474, 2.434, 2.318], [0.564, 2.458, 2.342], [0.68, 2.472, 2.358], [HOOD_W - HOOD_R, UPPER[1], UPPER[0]]];
export const CAB_LOWER: Ribbon = [[0, 1.745, 1.4], [0.04, 1.8, 1.54], [0.1, 1.885, 1.695], [0.2, 1.975, 1.835], [0.31, 2.05, 1.925], [0.42, 2.105, 1.985], [0.55, 2.15, 2.035], [0.7, 2.185, 2.075], [0.84, 2.21, 2.1], [1.1, 2.238, 2.132], [W - CAB_R, LINE[1], LINE[0]]];

/** The winged NS emblem over the number's plate, the wings' top at `top`: cream, the ground showing between the feathers. */
function emblem(m: MeshBuilder, at: Place, n: Vec3, flip: boolean, top: number, number: string, ground: string): void {
  const word = (text: string, y: number, h: number, mat: string, weight: number, width: number) => {
    const st = { width, weight, gap: 0.16 }, w = wordWidth(text, h, st);
    m.facets(mat, letters(text, flip ? w / 2 : -w / 2, y - h / 2, h, flip, st).map(([u, v]) => at(u, v, 0.0235)), n);
  };
  m.scope("emblem", () => {
    const q: Ring[] = [];
    // four feathers a side, each from the disc (u0) to its tip (u1)
    const feathers: ReadonlyArray<readonly [number, number]> = [[0.13, 0.295], [0.1, 0.25], [0.09, 0.205], [0.07, 0.165]];
    for (let i = 0; i < feathers.length; i++) {
      const [u0, u1] = feathers[i]!, y1 = top - i * 0.06, y0 = y1 - 0.053;
      q.push([[u0 - 0.03, y0], [u1 - 0.04, y0], [u1, y1], [u0, y1]], [[-u0, y1], [-u1, y1], [-u1 + 0.04, y0], [-u0 + 0.03, y0]]);
    }
    surfaceDecal(m, "cream", at, n, q, 0.008);
    const y = top - 0.12;
    surfacePanel(m, "cream", at, n, ngon(18, 0.107, 0, 0, y), -0.005, 0.015);
    surfaceDecal(m, ground, at, n, [ngon(18, 0.09, 0, 0, y)], 0.019);
    word("NS", y, 0.105, "cream", 0.17, 0.62);
  });
  m.scope("number plate", () => {
    const y = top - 0.3075;
    surfacePanel(m, "cream", at, n, roundRect(-0.145, 0.145, y - 0.0675, y + 0.0675, 0.022), -0.005, 0.015);
    surfaceDecal(m, ground, at, n, [rect(-0.133, y - 0.055, 0.133, y + 0.055)], 0.019);
    word(number, y, 0.085, "cream", 0.18, 0.62);
  });
}

/** Black figures on a face, centred at (u, v); `flip` where +u runs to the reader's left. */
function figures(m: MeshBuilder, at: Place, n: Vec3, text: string, u: number, v: number, h: number, flip: boolean, width = 0.6): void {
  const st = { width, weight: 0.15, gap: 0.16 }, w = wordWidth(text, h, st);
  m.facets("black", letters(text, flip ? u + w / 2 : u - w / 2, v - h / 2, h, flip, st).map(([a, b]) => at(a, b, 0.007)), n);
}

/** NS's mark: two open arrows, each shaft stepping down into the other's barb (proportions as on 1142 and 2205). */
export function ns2200Mark(cu: number, cv: number, h: number, flip: boolean): Ring[] {
  const k = h / 256, x = 19, out: Ring[] = [];
  const shaft: Array<readonly [number, number]> = [[-297, 0], [-196, 109], [-42, 109], [73, 3], [240, 3]];
  const barb: Array<readonly [number, number]> = [[-297, 0], [-190, -109]];
  for (const g of [1, -1]) for (const l of [shaft, barb]) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1]!, b = l[i]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const ea = i === 1 ? 0 : 8, eb = i === l.length - 1 ? 0 : 8;
    const q: Array<[number, number]> = [
      [a[0] - ux * ea + uy * x, a[1] - uy * ea - ux * x], [b[0] + ux * eb + uy * x, b[1] + uy * eb - ux * x],
      [b[0] + ux * eb - uy * x, b[1] + uy * eb + ux * x], [a[0] - ux * ea - uy * x, a[1] - uy * ea + ux * x],
    ];
    out.push(q.map(([u, v]): [number, number] => [cu + (flip ? -1 : 1) * g * u * k, cv + g * v * k]));
  }
  return out;
}

/** A louvre: the dark opening and its slats, each a face and the lip under it. */
function louvre(m: MeshBuilder, at: Place, n: Vec3, u: number, v: Span, slat: string): void {
  const a = u - 0.115, b = u + 0.115, pts: Vec3[] = [], lips: Vec3[] = [];
  surfaceDecal(m, "louvre", at, n, [rect(a - 0.01, v[0], b + 0.01, v[1])], 0.004);
  const N = Math.round((v[1] - v[0]) / 0.062), p = (v[1] - v[0]) / N;
  for (let i = 0; i < N; i++) {
    const y0 = v[0] + i * p + p * 0.45, y1 = v[0] + (i + 1) * p;
    pts.push(at(a, y0, 0.022), at(b, y0, 0.022), at(b, y1, 0.008), at(a, y0, 0.022), at(b, y1, 0.008), at(a, y1, 0.008));
    lips.push(at(a, y0, 0.004), at(b, y0, 0.004), at(b, y0, 0.022), at(a, y0, 0.004), at(b, y0, 0.022), at(a, y0, 0.022));
  }
  m.facets(slat, pts, n);
  m.facets(slat, lips, [0, -1, 0]);
}

/** A beacon on its black bracket at the front edge of a roof. */
function beacon(m: MeshBuilder, e: number, x: number, y: number): void {
  m.scope("beacon", () => {
    const X = e * x;
    m.loft("rubber", ngon(4, 0.09, Math.PI / 4, X + e * 0.03, 0), y - 0.1, ngon(4, 0.19, Math.PI / 4, X + e * 0.03, 0), y + 0.045);
    m.loft("rubber", ngon(12, 0.115, 0, X, 0), y + 0.046, ngon(12, 0.085, 0, X, 0), y + 0.1);
    m.loft("beacon", ngon(12, 0.082, 0, X, 0), y + 0.101, ngon(12, 0.068, 0, X, 0), y + 0.27);
  });
}

// --- the cab ---------------------------------------------------------------------------------------

/** The driver's door on the right between its rails, and the steps under it. */
export const DOOR: Span = [-6.13, -5.63];
export const STEPS: readonly number[] = [1.53, 1.14, 0.77, 0.37];
/** The side windows: right, left. */
const SIDE_WIN: readonly [Span, Span] = [[-5.38, -4.62], [-5.66, -4.9]];
const LAMP_Y = 1.62;

export function ns2200Cab(m: MeshBuilder, p: Ns2200Paint): void {
  m.scope("shell", () => cabSkin(m, p));
  const nf: Vec3 = [-1, 0, 0];
  m.scope("end", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z: Span = s > 0 ? [0.68, 1.33] : [-1.33, -0.68];
      m.scope("window", () => glazing(m, cabEnd, nf, z, [2.66, 3.37], 0.085));
      m.scope("wiper", () => {
        const u = s * 1.02 - 0.05, P = (a: number, y: number, d: number): Vec3 => cabEnd(a, y, d);
        boss(m, "rubber", "x", ngon(8, 0.028, 0, u, 3.42), -(cabFront(3.42) - 0.01), -(cabFront(3.42) + 0.05));
        m.rod("steel", P(u, 3.42, 0.045), P(u + 0.13, 3.08, 0.05), 0.011, 4);
        m.rod("rubber", P(u + 0.09, 3.24, 0.036), P(u + 0.16, 2.92, 0.036), 0.012, 4);
      });
      m.scope("headlamp", () => drumLamp(m, -1, s * 0.842, LAMP_Y, CAB_END - 0.01, CAB_END + 0.085, 0.15, p.cab, p.cab));
      m.scope("marker lamp", () => marker(m, -1, s * 0.84, 3.59, cabFront(3.59), p.cab));
    });
    for (const y of [SEAM - 0.02, 1.415]) strip(m, p.cabSeam, cabEnd, nf, -W + CAB_R, y, W - CAB_R, y + 0.016, 0.003);
    if (p.lines) {
      m.scope("lining", () => wings(m, cabEnd, nf, CAB_LOWER));
      emblem(m, cabEnd, nf, false, 2.77, p.number, p.cab);
    } else {
      m.scope("number", () => figures(m, cabEnd, nf, p.number, 0, 2.05, 0.15, false));
      m.scope("middle lamp", () => middleLamp(m, -1, 3.58, cabFront(3.58), p.cab));
      m.scope("hatches", () => { for (const z of [[-0.63, -0.17], [0.13, 0.59]] as const) seams(m, p.cabSeam, cabEnd, nf, z, [1.46, 1.76]); });
      beacon(m, -1, 6.17, CAB_CROWN);
    }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const at = cabSide(s), n: Vec3 = [0, 0, s], win = SIDE_WIN[s > 0 ? 0 : 1];
    m.scope("window", () => {
      glazing(m, at, n, win, [2.74, 3.37], 0.03, V_CAB);
      block(m, "armrest", win[0] - 0.03, win[1] + 0.05, 2.665, 2.73, ...side(s, W - 0.01, W + 0.08));
    });
    m.scope("gutter", () => block(m, p.cabRoof, -cabFront(EAVE) + CAB_R, -CAB_REAR, EAVE - 0.03, EAVE + 0.006, ...side(s, W - 0.01, W + 0.02)));
    m.scope("seams", () => {
      const from = s > 0 ? DOOR[1] + 0.1 : -CAB_END + CAB_R;
      strip(m, p.cabSeam, at, n, from, SEAM - 0.02, -CAB_REAR, SEAM - 0.006, 0.003);
      strip(m, p.cabSeam, at, n, from, 1.415, -CAB_REAR, 1.429, 0.003);
      for (const x of s > 0 ? [-5.3, -4.55] : [-5.75, -5.05, -4.35]) strip(m, p.cabSeam, at, n, x, 1.43, x + 0.012, SEAM - 0.02, 0.003);
      for (const x of s > 0 ? [-5.2, -4.65, -4.45, -3.95] : [-5.65, -5.15, -4.95, -4.45, -4.25, -3.95]) strip(m, "rubber", at, n, x - 0.03, 1.77, x + 0.03, 1.83, 0.005);
    });
    if (p.lines) m.scope("number plate", () => {
      // the oval plate on the line: a rim, the ground, the maker's lettering left out
      const x = s > 0 ? -4.96 : -5.2, o = (a: number, b: number): Ring => ngon(20, 1, 0, 0, 0).map(([u, v]): [number, number] => [x + u * a, LINE[0] + 0.055 + v * b]);
      surfacePanel(m, "cream", at, n, o(0.25, 0.147), -0.005, 0.014);
      surfaceDecal(m, p.cab, at, n, [o(0.235, 0.132)], 0.018);
      const st = { width: 0.62, weight: 0.16, gap: 0.16 }, w = wordWidth(p.number, 0.125, st);
      m.facets("cream", letters(p.number, s < 0 ? x + w / 2 : x - w / 2, LINE[0] + 0.055 - 0.0625, 0.125, s < 0, st).map(([u, v]) => at(u, v, 0.023)), n);
    });
    else m.scope("number", () => figures(m, at, n, p.number, s > 0 ? -5.0 : -5.31, 2.16, 0.235, s < 0, 0.56));
    if (s > 0) m.scope("door", () => {
      seams(m, "rubber", at, n, DOOR, [1.715, 3.46]);
      glazing(m, at, n, [-6.05, -5.73], [2.95, 3.4], 0.12, V_CAB);
      block(m, "steel", -5.74, -5.65, 2.69, 2.72, ...side(s, W - 0.005, W + 0.035));
      for (const x of [DOOR[0] - 0.055, DOOR[1] + 0.045]) {
        pipe(m, p.lines ? p.cab : "rail", [[x, 3.33, W - 0.01], [x, 3.31, W + 0.05], [x, 1.05, W + 0.05], [x, 1.02, W - 0.02]], 0.017);
      }
    });
  });
  m.scope("rear wall", () => {
    const n: Vec3 = [1, 0, 0];
    for (const s of [-1, 1]) m.scope(s > 0 ? "door right" : "door left", () => {
      const z = (a: number, b: number): Span => side(s, a, b);
      seams(m, "rubber", cabRear, n, z(0.94, 1.41), [1.93, 3.42]);
      glazing(m, cabRear, n, z(1.0, 1.35), [2.68, 3.32], 0.11);
      block(m, "steel", -CAB_REAR - 0.01, -CAB_REAR + 0.05, 2.45, 2.475, ...side(s, 0.98, 1.08));
      m.rod("steel", [-CAB_REAR + 0.03, 3.36, s * 1.18], [-CAB_REAR + 0.03, 2.9, s * 1.14], 0.009, 4);
    });
  });
  m.scope("roof hatch", () => {
    block(m, "deck", -5.35, -4.2, CAB_CROWN - 0.04, CAB_CROWN + 0.035, -0.42, 0.42);
    for (const x of [-5.36, -4.8, -4.24]) block(m, "deck", x, x + 0.05, CAB_CROWN + 0.03, CAB_CROWN + 0.06, -0.46, 0.46);
  });
}

// --- the hood --------------------------------------------------------------------------------------

export const LOUVRES: readonly number[] = Array.from({ length: 14 }, (_, i) => -3.05 + i * 0.496);
export const LOW_LOUVRES: readonly number[] = [-1.05, -0.47, 0.06];
const LEDGE = 3.0, JOINT = 3.72;

/** The two lines round the hood's corner; the upper one runs 1.2 m back along the side, its end cut slanting. */
function cornerLines(m: MeshBuilder, s: number): void {
  const at = hoodSide(s), zc = HOOD_W - HOOD_R, X = (y: number) => hoodFront(y);
  // the shell's own chords, moved off by d along their mean normal
  const c = (a: number, y: number, d: number): Vec3 => [X(y) - HOOD_R + (HOOD_R + d) * Math.cos(a), y, s * (zc + (HOOD_R + d) * Math.sin(a))];
  for (const [y0, y1] of [LINE, UPPER]) for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 6, b = ((i + 1) * Math.PI) / 6, d = 0.005;
    m.facets("cream", [c(a, y0, d), c(b, y0, d), c(b, y1, d), c(a, y0, d), c(b, y1, d), c(a, y1, d)], [Math.cos((a + b) / 2), 0, s * Math.sin((a + b) / 2)]);
  }
  surfaceDecal(m, "cream", at, [0, 0, s], [[[4.5, UPPER[0]], [X(UPPER[0]) - HOOD_R, UPPER[0]], [X(UPPER[1]) - HOOD_R, UPPER[1]], [5.05, UPPER[1]]]], 0.005);
}

export function ns2200Hood(m: MeshBuilder, p: Ns2200Paint): void {
  const sp = hoodSpec(p), at = onEnd(sp, 1), n: Vec3 = [1, 0, 0];
  m.scope("shell", () => shell(m, sp));
  m.scope("front", () => {
    const panel = p.panel ?? p.hood;
    if (p.panel) m.scope("panel", () => surfacePanel(m, panel, at, n, [[-0.795, WALK + 0.03], [0.795, WALK + 0.03], [0.795, 3.24], [0.765, 3.32], [0.69, 3.37], [0, 3.44], [-0.69, 3.37], [-0.765, 3.32], [-0.795, 3.24]], -0.004, 0.006));
    m.scope("lamp box", () => {
      surfacePanel(m, panel, at, n, rect(-0.785, 1.415, 0.785, 1.79), -0.01, 0.04);
      if (p.panel) surfaceDecal(m, "black", at, n, [roundRect(-0.775, 0.775, 1.465, 1.77, 0.15, 4)], 0.044);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      m.scope("headlamp", () => drumLamp(m, 1, s * 0.599, LAMP_Y, hoodFront(LAMP_Y) + 0.03, hoodFront(LAMP_Y) + 0.135, 0.166, p.lampRim, p.lampRim));
      m.scope("marker lamp", () => marker(m, 1, s * 0.665, 3.25, hoodFront(3.25), panel));
    });
    m.scope("middle lamp", () => middleLamp(m, 1, 3.25, hoodFront(3.25), panel));
    if (p.lines) {
      m.scope("lining", () => {
        wings(m, at, n, HOOD_UPPER);
        // the lower one crosses the lamp box's step
        const box = (y: number) => (y < 1.79 ? 0.04 : 0);
        const over: Place = (u, v, d) => at(u, v, d + box(v));
        const cut = 1.79, above: Array<[number, number, number]> = [], q: Ring[] = [];
        for (const r of HOOD_LOWER) above.push([r[0], r[1], Math.max(r[2], cut + 0.0005)]);
        wings(m, at, n, above);
        // the point on the box: from its top edge down
        const e = 0.118, pts: Array<readonly [number, number]> = [[0, 1.405], [0.03, 1.6], [0.07, 1.7], [0.113, 1.776], [e, cut - 0.0005]];
        for (let i = 1; i < pts.length; i++) for (const s of [-1, 1]) {
          const a = pts[i - 1]!, b = pts[i]!, top = cut - 0.0005;
          q.push([[s * a[0], a[1]], [s * b[0], b[1]], [s * b[0], top], [s * a[0], top]]);
        }
        surfaceDecal(m, "cream", over, n, q, 0.005);
      });
      emblem(m, at, n, true, 3.03, p.number, p.hood);
    } else {
      m.scope("number", () => figures(m, (u, v, d) => at(u, v, d + 0.006), n, p.number, 0, 1.98, 0.15, true));
      beacon(m, 1, 6.09, HOOD_TOP - 0.02);
    }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const on = hoodSide(s), ns: Vec3 = [0, 0, s];
    m.scope("upper louvres", () => { for (const x of LOUVRES) louvre(m, on, ns, x, [2.31, 2.865], p.hood); });
    m.scope("lower louvres", () => { for (const x of LOW_LOUVRES) louvre(m, on, ns, x, [1.57, 2.1], p.hood); });
    m.scope("ledge", () => block(m, p.hood, -CAB_REAR, JOINT, LEDGE - 0.012, LEDGE + 0.012, ...side(s, HOOD_W - 0.01, HOOD_W + 0.022)));
    m.scope("doors", () => {
      strip(m, "rubber", on, ns, JOINT, WALK + 0.03, JOINT + 0.016, 3.5, 0.0035);
      strip(m, "rubber", on, ns, 0.16, LEDGE + 0.014, 0.172, 3.5, 0.0035);
      const ys: Array<readonly [number, number]> = p.lines ? [[WALK + 0.05, LINE[0]], [LINE[1], LEDGE - 0.014]] : [[WALK + 0.05, LEDGE - 0.014]];
      for (let i = 0; i < 7; i++) for (const y of ys) strip(m, p.seam, on, ns, -3.302 + i * 0.992, y[0], -3.29 + i * 0.992, y[1], 0.0035);
      for (const x of [4.05, 4.78, 5.0, 5.78]) for (const y of p.lines ? [[WALK + 0.05, LINE[0]], [2.48, LEDGE - 0.04]] as const : [[WALK + 0.05, LEDGE - 0.04]] as const) strip(m, p.seam, on, ns, x, y[0], x + 0.012, y[1], 0.0035);
      strip(m, p.seam, on, ns, 4.05, LEDGE - 0.04, 5.792, LEDGE - 0.028, 0.0035);
      // the handles on the line, the hinges
      for (const x of [-2.2, -0.75, 0.75, 1.75, 2.75, 3.6, 4.7, 5.1]) pipe(m, "handle", [[x, 2.21, s * (HOOD_W - 0.005)], [x, 2.2, s * (HOOD_W + 0.045)], [x - 0.02, 2.06, s * (HOOD_W + 0.045)]], 0.011, 4);
      for (let i = 1; i < 7; i++) for (const y of [1.6, 2.62]) strip(m, p.seam, on, ns, -3.33 + i * 0.992, y, -3.304 + i * 0.992, y + 0.09, 0.0035);
    });
    if (p.lines) m.scope("lines", () => cornerLines(m, s));
    else m.scope("NS mark", () => surfaceDecal(m, "logo", on, ns, ns2200Mark(5.2, 3.25, 0.47, s < 0), 0.006));
    if (p.lines) m.scope("maker's plate", () => surfacePanel(m, "brass", on, ns, rect(4.62, 2.89, 4.92, 2.96), -0.004, 0.012));
  });
  // the silencer's casing of the 1980s on the top, in two lengths, and the cooling fan's frame near the front
  m.scope("silencer", () => {
    const q = (w: number, y: number): Ring => [[-w, 3.55], [w, 3.55], [w, y - 0.14], [w - 0.03, y - 0.07], [w - 0.1, y - 0.025], [0.12, y], [-0.12, y], [-w + 0.1, y - 0.025], [-w + 0.03, y - 0.07], [-w, y - 0.14]];
    m.sweep("alu", "x", q(0.47, 3.97), 0.17, q(0.47, 3.94), 2.42);
    m.sweep("alu", "x", q(0.47, 3.94), 2.42, q(0.4, 3.86), 2.58);
    m.sweep("alu", "x", q(0.485, 4.0), -3.45, q(0.485, 3.985), 0.17);
    for (const s of [-1, 1]) for (const x of [-2.75, -1.1]) {
      block(m, "steel", x - 0.05, x + 0.05, 3.74, 3.88, ...side(s, 0.48, 0.505));
      block(m, "handle", x - 0.03, x + 0.03, 3.62, 3.68, ...side(s, 0.48, 0.52));
    }
    for (const s of [-1, 1]) exhaust(m, -2.0, s * 0.19, 3.96, 4.06, 0.6, 0.24);
  });
  m.scope("fan", () => {
    block(m, "deck", 4.35, 5.9, HOOD_TOP - 0.045, HOOD_TOP + 0.022, -0.58, 0.58);
    for (const z of [-0.6, 0.56]) block(m, p.hood, 4.3, 5.95, HOOD_TOP - 0.05, HOOD_TOP + 0.045, z, z + 0.04);
    for (const x of [4.3, 5.1, 5.91]) block(m, p.hood, x, x + 0.04, HOOD_TOP - 0.05, HOOD_TOP + 0.04, -0.559, 0.559);
  });
}

// --- the distant model's profiles --------------------------------------------------------------------

/** The cab's and the hood's half widths and fronts thinned out for the distant model. */
export const LOD_CAB_HW: Table = [[SILL, W], [EAVE, W], [3.76, 1.06], [CAB_CROWN, 0.3]];
export const LOD_HOOD_HW: Table = [[WALK, HOOD_W], [3.5, HOOD_W], [HOOD_TOP, HOOD_W - 0.15]];
