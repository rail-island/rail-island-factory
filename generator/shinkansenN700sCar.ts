// The Shinkansen N700S's cars behind the nose (shinkansenN700sNose.ts): doors, windows and signs, the
// covers hanging low over the bogies, the roof, the pantograph between its long side shields, the emblems.
// Places measured with the cameras fitted to J30, J2, J22, Y2 and Y4 and, on the second cars, by their
// windows a seat row (1.04 m) apart (assets/shinkansen-n700s/SOURCES.md). Body d runs from the coach body's
// front end: the end car's JOIN behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { edgeAt } from "./seriesCab.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { arcOf, BODY, CROWN, HEM, JOIN, KZ } from "./shinkansenN700sShape.ts";
import { emblem, smallLetters } from "./shinkansenN700sNose.ts";

type At = (d: number) => number;

// ---------------------------------------------------------------------------
// paint on the side

/** The side by height under a crown C: the skirt from its edge to its top, the body over it, the roof's first facets. */
const sideOf = (C: number): Pt[] => [HEM[2]!, HEM[1]!, HEM[0]!, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], arcOf(1, C), arcOf(2, C), arcOf(3, C), arcOf(4, C), arcOf(5, C)];
const SIDE: readonly Pt[] = sideOf(BODY.C);
/** The outward normal [y, z] of facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (t: readonly Pt[], i: number): Pt => { const a = t[i]!, b = t[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
const foldAt = (t: readonly Pt[], i: number): Pt => {
  const a = facing(t, Math.max(0, i - 1)), b = facing(t, Math.min(t.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};

/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds; `C` the crown over it (the end car's roof still rises behind the nose). */
function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, C: number = BODY.C): void {
  const t = C === BODY.C ? SIDE : sideOf(C);
  for (let i = 0; i + 1 < t.length; i++) {
    const [y0, z0] = t[i]!, [y1, z1] = t[i + 1]!;
    let p: Pt[] = [...poly];
    for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
      const q: Pt[] = [];
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
        if (f >= -1e-9) q.push(a);
        if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const n = facing(t, i), n0 = foldAt(t, i), n1 = foldAt(t, i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const zAt = (y: number): number => edgeAt(SIDE, y);
const zIn = (y: number): number => edgeAt([HEM[2]!, HEM[1]!, HEM[0]!], y);
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
/** A flat drawing on side s about d0: a to the reader's right, b the height. */
const page = (X: At, s: number, d0: number, proud = 0.006) => (a: number, b: number): Vec3 => [X(d0 - s * a), b, s * (zAt(b) + proud)];
/** A line of letters from a0 to a1 about d0, h high from the foot y. */
function letters(m: MeshBuilder, X: At, s: number, mat: string, what: string, d0: number, a0: number, a1: number, y: number, h: number, bold = 0.15, proud = 0.006): void {
  const w = (a1 - a0) / (what.length * 1.3 - 0.3), on = page(X, s, d0, proud);
  m.facets(mat, strokeText(what, a0, y, h, w, w * 0.3, false, h * bold).map((p) => on(p[0], p[1])), [0, 0, s]);
}
/** A pen's line through points [a, b], each with its own width. */
function ribbon(m: MeshBuilder, mat: string, on: (a: number, b: number) => Vec3, pts: ReadonlyArray<readonly [number, number, number]>, s: number): void {
  const edge = (i: number, k: number): Vec3 => { const p = pts[Math.max(0, i - 1)]!, q = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = (pts[i]![2] / 2) * k; return on(pts[i]![0] - ((q[1] - p[1]) / l) * w, pts[i]![1] + ((q[0] - p[0]) / l) * w); };
  const tris: Vec3[] = [];
  for (let i = 0; i + 1 < pts.length; i++) tris.push(edge(i, 1), edge(i, -1), edge(i + 1, -1), edge(i, 1), edge(i + 1, -1), edge(i + 1, 1));
  m.facets(mat, tris, [0, 0, s]);
}

// ---------------------------------------------------------------------------
// layout (body d)

/** A span by its middle and width; on the end car measured from the tip. */
const span = (c: number, w: number, from = 0): Pt => [r4(c - w / 2 - from), r4(c + w / 2 - from)];
const row = (first: number, n: number, from = 0): Pt[] => Array.from({ length: n }, (_, i) => span(first + i * 1.04, WINDOW_W, from));
export const WINDOW_W = 0.5;
export const WINDOW_Y: Pt = [2.06, 2.62];
export const DOOR_Y: Pt = [1.335, 3.115];
export const DOOR_GLASS: Pt = [2.37, 2.985];
/** One car: its doors and windows, its number's sign (middle d), its displays over the windows (spans), the skirts' grilles (spans). */
interface CarN700s { doors: readonly Pt[]; windows: readonly Pt[]; number: string; sign: number; displays: readonly Pt[]; grilles: readonly Pt[]; extra: "supreme" | "none" | "kamome" }
/** The two trains: the front end car, the rear one, an intermediate car. */
export interface KindN700s { kamome: boolean; mark: string; end: CarN700s; rear: CarN700s; middle: CarN700s }

const D = (d: number): number => r4(d - JOIN);
const FRONT_DOOR = span(8.685, 0.75, JOIN);
const END_GRILLES = [[D(9.66), D(10.72)], [D(17.95), D(19.05)]] as Pt[], MIDDLE_GRILLES = [[6.8, 7.8], [16.0, 17.2]] as Pt[];
/** Car 16 of J30: fifteen windows, the rear door hard by the car's end. */
const CAR_16: CarN700s = { doors: [FRONT_DOOR, span(26.4, 0.75, JOIN)], windows: row(10.7, 15, JOIN), number: "16", sign: D(9.27), displays: [[D(9.62), D(10.32)], [D(24.2), D(24.9)]], grilles: END_GRILLES, extra: "none" };
/** Car 1 of J2 and J22: thirteen windows, the train's name in the blank bay behind the rear door. */
const CAR_1: CarN700s = { doors: [FRONT_DOOR, span(24.15, 0.75, JOIN)], windows: row(10.38, 13, JOIN), number: "1", sign: D(9.27), displays: [[D(9.95), D(10.3)], [D(22.1), D(22.8)]], grilles: END_GRILLES, extra: "supreme" };
/** An ordinary car: a door hard by each end, twenty windows. */
const CAR_15: CarN700s = { doors: [span(0.74, 0.75), span(23.76, 0.75)], windows: row(2.67, 20), number: "15", sign: 1.32, displays: [[2.28, 2.58], [21.42, 22.12]], grilles: MIDDLE_GRILLES, extra: "none" };
/** Car 1 of the Kamome set Y4: eleven windows behind the train's name, the emblem behind the rear door. */
const CAR_Y4: CarN700s = { doors: [FRONT_DOOR, span(24.15, 0.75, JOIN)], windows: row(12.45, 11, JOIN), number: "1", sign: D(9.27), displays: [[D(10.0), D(10.42)], [D(22.2), D(22.95)]], grilles: [[D(8.75), D(9.95)], [D(18.2), D(19.3)]], extra: "kamome" };
const CAR_Y4_2: CarN700s = { ...CAR_15, number: "2", extra: "kamome" };
export const KIND_J30: KindN700s = { kamome: false, mark: "J30", end: CAR_16, rear: CAR_1, middle: CAR_15 };
export const KIND_Y4: KindN700s = { kamome: true, mark: "Y4", end: CAR_Y4, rear: { ...CAR_Y4, number: "6" }, middle: CAR_Y4_2 };
/** The kit's layout of a car. */
export const layoutOf = (c: CarN700s): SeriesLayout => ({ doors: c.doors.map((d): readonly [number, number, number] => [d[0], d[1], -1]), windows: c.windows.map((w): readonly [number, number] => [w[0], w[1]]) });

// ---------------------------------------------------------------------------
// skirts

/** Over a bogie the covers go on, their foot lifted to here from its middle `OPEN` each way. */
const LIFT = 0.47, OPEN = 2.25;
const FOOT = HEM[2]![0], TOP = HEM[0]![0];

function skirts(m: MeshBuilder, X: At, length: number, bogies: readonly number[]): void {
  const e = Math.sign(X(0) - X(1)), T = 0.035, zf = HEM[2]![1];
  /** A cross wall between two heights. */
  const wall = (d: number, y0: number, y1: number, w: number): void => {
    const ys = [y0, ...HEM.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6).sort((a, b) => a - b), y1];
    for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i]!, b = ys[i + 1]!, p = zIn(a), q = zIn(b); m.facets("under", [[X(d), a, p], [X(d), a, -p], [X(d), b, -q], [X(d), a, p], [X(d), b, -q], [X(d), b, q]], [w * e, 0, 0]); }
  };
  const closed = (a: number, b: number): void => {
    for (const s of [1, -1]) paint(m, X, s, "cover", rect(a, b, FOOT, TOP), 0);
    m.facets("under", [[X(a), FOOT, zf], [X(b), FOOT, zf], [X(b), FOOT, -zf], [X(a), FOOT, zf], [X(b), FOOT, -zf], [X(a), FOOT, -zf]], [0, -1, 0]);
  };
  m.scope("skirts", () => {
    let from = 0;
    for (const c of bogies.filter((d) => d > 0)) {
      const a = c - OPEN, b = Math.min(length, c + OPEN);
      closed(from, a);
      wall(a, FOOT, TOP, -1);
      wall(b, FOOT, TOP, 1);
      for (const s of [1, -1]) {
        paint(m, X, s, "cover", rect(a, b, LIFT, TOP), 0);
        for (const [y0, y1] of [[LIFT, HEM[1]![0]], [HEM[1]![0], TOP - 0.02]] as Pt[]) {
          const z0 = zIn(y0) - (y0 === LIFT ? 0 : T), z1 = zIn(y1) - T;
          m.facets("under", [[X(a), y0, s * z0], [X(b), y0, s * z0], [X(b), y1, s * z1], [X(a), y0, s * z0], [X(b), y1, s * z1], [X(a), y1, s * z1]], [0, 0, -s]);
        }
      }
      from = b;
    }
    closed(from, length);
    wall(length, FOOT, TOP, -1);
    if (bogies.every((d) => d > 0)) wall(0, FOOT, TOP, 1);
  });
}

/** A grille in a cover: slats over a dark opening, uprights between them. */
function grille(m: MeshBuilder, X: At, s: number, [a, b]: Pt): void {
  const y0 = 0.36, y1 = 0.79;
  paint(m, X, s, "louvreFrame", rect(a, b, y0, y1), 0.003);
  const n = 6, h = (y1 - y0) / n;
  for (let i = 1; i < n; i++) paint(m, X, s, "louvre", rect(a, b, y0 + i * h - 0.012, y0 + i * h + 0.012), 0.006);
  for (let i = 1; i < 4; i++) { const d = a + ((b - a) * i) / 4; paint(m, X, s, "louvre", rect(d - 0.01, d + 0.01, y0, y1), 0.009); }
}

function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, bogies: readonly number[], car: CarN700s): void {
  const lifted = (d: number): boolean => bogies.some((c) => Math.abs(d - c) < OPEN + 0.04);
  // the dark gap under the body's edge
  paint(m, X, s, "slot", rect(0, length, 0.868, 0.892), 0.003);
  for (const p of car.grilles) grille(m, X, s, p);
  const busy = (d: number): boolean => car.grilles.some(([a, b]) => d > a - 0.1 && d < b + 0.1);
  for (const [a, b] of car.grilles) for (const d of [a - 0.07, b + 0.058]) paint(m, X, s, "panelSeam", rect(d, d + 0.012, FOOT, 0.866), 0.003);
  for (let d = 1.55; d < length - 0.3; d += 1.62) if (!busy(d)) paint(m, X, s, "panelSeam", rect(d, d + 0.012, lifted(d) ? LIFT : FOOT, 0.866), 0.003);
  for (let d = 0.5; d < length - 0.2; d += 0.81) for (const y of [0.825, 0.29]) if (!busy(d) && !(y < LIFT && lifted(d))) paint(m, X, s, "bolt", rect(d - 0.013, d + 0.013, y - 0.013, y + 0.013), 0.0045);
  // the lashing hooks standing up over the gap
  for (const c of bogies.filter((d) => d > 0)) for (const d of [c - OPEN - 0.35, c + OPEN - 0.55]) if (d > 0.1 && d < length - 0.1) {
    block(m, "pod", Math.min(X(d - 0.03), X(d + 0.03)), Math.max(X(d - 0.03), X(d + 0.03)), 0.8, 0.97, ...side(s, zAt(0.9) - 0.03, zAt(0.95) + 0.022));
  }
}

// ---------------------------------------------------------------------------
// the sides' fittings

const corner = (cd: number, cy: number, r: number, from: number, n = 5): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = (from + i / n) * (Math.PI / 2); return [cd + r * Math.cos(t), cy + r * Math.sin(t)]; });
/** A closed outline as a line w wide drawn inside it. */
function outline(m: MeshBuilder, X: At, s: number, mat: string, ring: readonly Pt[], w: number, proud: number, C: number): void {
  const inner = ring.map((p, i): Pt => { const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - (y / l) * w, p[1] + (x / l) * w]; });
  ring.forEach((p, i) => { const j = (i + 1) % ring.length; paint(m, X, s, mat, [p, ring[j]!, inner[j]!, inner[i]!], proud, C); });
}
const roundRect = (d0: number, d1: number, y0: number, y1: number, r: number, foot = r): Pt[] => [...corner(d1 - r, y1 - r, r, 0), ...corner(d0 + r, y1 - r, r, 1), ...corner(d0 + foot, y0 + foot, foot, 2, 2), ...corner(d1 - foot, y0 + foot, foot, 3, 2)];

function doors(m: MeshBuilder, X: At, s: number, end: boolean, car: CarN700s): void {
  const [y0, y1] = DOOR_Y;
  m.scope("door frames", () => car.doors.forEach(([a, b]) => {
    const C = end ? Math.min(BODY.C, edgeAt(CROWN, (a + b) / 2)) : BODY.C, r = 0.13, k = 0.012, o = 0.034;
    // the leaf's rubber, rounded at its top; the body's paint over the kit's square corners outside it
    outline(m, X, s, "rubber", roundRect(a - k, b + k, y0 - k, y1 + k, r, 0.05), 0.03, o, C);
    for (const [cd, q] of [[b + k - r, 0], [a - k + r, 1]] as const) {
      const arc = corner(cd, y1 + k - r, r, q), tip: Pt = [q === 0 ? b + k : a - k, y1 + k];
      for (let i = 0; i + 1 < arc.length; i++) paint(m, X, s, "body", [tip, arc[i]!, arc[i + 1]!], o - 0.004, C);
    }
    // the step's edge under it
    paint(m, X, s, "sill", rect(a + 0.04, b - 0.04, y0 - 0.075, y0 - 0.03), 0.03);
    paint(m, X, s, "slot", rect(a + 0.04, b - 0.04, y0 - 0.095, y0 - 0.075), 0.03);
  }));
}

/** The gold name "N700 Supreme": the S a pen's long sweep from the hook at its head down to the loop at its foot (H2 at Hakata, 582 px/m). */
const SWEEP: ReadonlyArray<readonly [number, number, number]> = [[0.65, 2.8, 0.03], [0.703, 2.915, 0.045], [0.645, 2.947, 0.04], [0.47, 2.887, 0.035], [0.3, 2.733, 0.05], [0.13, 2.544, 0.075], [-0.04, 2.355, 0.07], [-0.25, 2.217, 0.055], [-0.49, 2.162, 0.045], [-0.66, 2.252, 0.045], [-0.73, 2.355, 0.045], [-0.68, 2.432, 0.03], [-0.49, 2.471, 0.022], [-0.11, 2.475, 0.012]];
function supreme(m: MeshBuilder, X: At, s: number, d0: number): void {
  const on = page(X, s, d0), slant = (y: number) => (a: number, b: number): Vec3 => on(a + (b - y) * 0.42, b);
  m.scope("N700 Supreme", () => {
    ribbon(m, "gold", on, SWEEP, s);
    const big = slant(2.565), small = slant(2.37);
    m.facets("gold", strokeText("N700", -0.84, 2.565, 0.235, 0.185, 0.05, false, 0.05).map((p) => big(p[0], p[1])), [0, 0, s]);
    m.facets("gold", strokeText("upreme", 0.14, 2.37, 0.17, 0.1, 0.02, false, 0.022).map((p) => small(p[0], p[1])), [0, 0, s]);
  });
}

/** The strokes of the train's name in its brush hand, ka, mo and me one over the other's side: [a, b] in a square one across. */
const KANA: ReadonlyArray<ReadonlyArray<ReadonlyArray<readonly [number, number, number]>>> = [
  [[[0.08, 0.68, 0.05], [0.4, 0.74, 0.07], [0.62, 0.7, 0.08], [0.66, 0.5, 0.08], [0.6, 0.2, 0.07], [0.5, 0.05, 0.06], [0.4, 0.12, 0.03]], [[0.38, 1, 0.07], [0.32, 0.6, 0.07], [0.2, 0.25, 0.06], [0.06, 0.05, 0.03]], [[0.76, 0.82, 0.05], [0.9, 0.62, 0.07], [0.95, 0.45, 0.06]]],
  [[[0.42, 1, 0.05], [0.36, 0.6, 0.07], [0.34, 0.2, 0.07], [0.5, 0.02, 0.07], [0.75, 0.06, 0.07], [0.86, 0.26, 0.05], [0.8, 0.42, 0.03]], [[0.14, 0.7, 0.05], [0.4, 0.66, 0.06], [0.66, 0.72, 0.04]], [[0.1, 0.44, 0.05], [0.36, 0.4, 0.06], [0.62, 0.46, 0.04]]],
  [[[0.2, 0.86, 0.05], [0.26, 0.5, 0.06], [0.42, 0.18, 0.05]], [[0.62, 1, 0.06], [0.52, 0.55, 0.06], [0.3, 0.12, 0.06], [0.12, 0.1, 0.06], [0.08, 0.32, 0.06], [0.28, 0.6, 0.06], [0.6, 0.7, 0.07], [0.86, 0.56, 0.07], [0.9, 0.3, 0.07], [0.76, 0.1, 0.05], [0.6, 0.02, 0.03]]],
];
const NAME = "NISHI KYUSHU SHINKANSEN KAMOME";

function kamomeSide(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const out: Vec3 = [0, 0, s];
  // the red line, broken round the emblems; the big emblem in its middle, two of its gulls either side
  const mid = end ? D(17.75) : 12.97, small = end ? [D(20.66), D(14.6)] : [mid + 3.0, mid - 3.05];
  const gaps: Pt[] = [[mid - 0.96, mid + 0.96], ...small.map((d): Pt => [d - 0.24, d + 0.3])].sort((p, q) => p[0]! - q[0]!) as Pt[];
  m.scope("red line", () => {
    // it stops at the doors' edges
    const [d0, d1] = end ? [D(9.32), D(23.62)] : [1.28, 23.22];
    let from = d0;
    for (const [a, b] of [...gaps, [d1, d1] as Pt]) { paint(m, X, s, "red", rect(from, a, 1.58, 1.62), 0.004); from = b; }
  });
  m.scope("emblems", () => {
    emblem(m, "ringRed", "red", page(X, s, mid), 0, 1.7, 0.245, 0.013, out, 18, 1);
    smallLetters(m, "darkText", page(X, s, mid), "KAMOME", -0.55, 0.55, 1.31, 0.085, out, 0.17);
    for (const d of small) emblem(m, "ringRed", "red", page(X, s, d), 0, 1.6, 0.17, 0.009, out, 14, 1, 1);
    smallLetters(m, "darkText", page(X, s, mid), NAME, -4.55, 4.55, 0.94, 0.155, out, 0.23);
    if (end) {
      // the emblem behind the rear door, the train's name ahead of the windows
      emblem(m, "ringRed", "red", page(X, s, D(25.9)), 0, 2.62, 0.25, 0.014, out, 18, 1);
      smallLetters(m, "darkText", page(X, s, D(25.9)), "KAMOME", -0.55, 0.55, 2.16, 0.1, out, 0.17);
      const on = page(X, s, D(11.07));
      KANA.forEach((glyph, i) => glyph.forEach((stroke) => ribbon(m, "ink", on, stroke.map(([a, b, w]): readonly [number, number, number] => [-0.76 + i * 0.52 + a * 0.5, 2.3 + b * 0.55, w * 0.85]), s)));
      smallLetters(m, "darkText", on, "KAMOME", -0.6, 0.6, 2.1, 0.115, out, 0.22);
    }
  });
}

function sideFittings(m: MeshBuilder, X: At, s: number, end: boolean, length: number, kind: KindN700s, car: CarN700s, bogies: readonly number[]): void {
  doors(m, X, s, end, car);
  m.scope("signs", () => {
    for (const [a, b] of car.displays) {
      const C = end ? Math.min(BODY.C, edgeAt(CROWN, (a + b) / 2)) : BODY.C;
      paint(m, X, s, "paneRim", rect(a, b, 2.885, 3.095), 0.005, C);
      paint(m, X, s, "display", rect(a + 0.015, b - 0.015, 2.9, 3.08), 0.009, C);
    }
    // the car's number on its plate and the no-smoking sign under it
    const d = car.sign, w = kind.kamome ? 0.062 : 0.075, on = page(X, s, d, 0.008);
    paint(m, X, s, "signPlate", rect(d - w, d + w, 2.76, 2.925), 0.004);
    const half = car.number.length === 1 ? 0.03 : 0.055;
    letters(m, X, s, "sign", car.number, d, -half, half, 2.79, 0.105, 0.15, 0.008);
    if (kind.kamome) paint(m, X, s, "signPlate", rect(d - w, d + w, 2.605, 2.73), 0.004);
    ribbon(m, kind.kamome ? "sign" : "noSmoking", on, Array.from({ length: 13 }, (_, i): readonly [number, number, number] => [0.042 * Math.cos((i * Math.PI) / 6), 2.667 + 0.042 * Math.sin((i * Math.PI) / 6), 0.012]), s);
    ribbon(m, kind.kamome ? "sign" : "noSmoking", on, [[-0.027, 2.694, 0.01], [0.027, 2.64, 0.01]], s);
    if (end) letters(m, X, s, "darkText", kind.mark, D(8.52), -0.075, 0.075, 0.96, 0.075, 0.15);
    if (!kind.kamome) letters(m, X, s, "jrMark", "JR", end ? D(22.9) : 22.4, -0.09, 0.09, 1.37, 0.1, 0.2);
  });
  if (car.extra === "supreme") supreme(m, X, s, D(25.95));
  if (car.extra === "kamome") kamomeSide(m, X, s, end);
  m.scope("skirt marks", () => skirtMarks(m, X, s, length, bogies, car));
}

// ---------------------------------------------------------------------------
// roof and joints

const crownAt = (z: number, C: number): number => BODY.S + (C - BODY.S) * (1 - (Math.abs(z) / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);
/** A low cover on the roof: its foot sunk in the crown, sloping sides and ends; `ends` the slopes' lengths at the front and the rear. */
function cover(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, hw: number, y: number, ends: Pt, topHw: number): void {
  const at = (d: number, yy: number, z: number): Vec3 => [X(d), yy, z], e = Math.sign(X(0) - X(1)), foot = crownAt(hw, BODY.C) - 0.03;
  const f = [at(d0, foot, -hw), at(d0, foot, hw), at(d1, foot, hw), at(d1, foot, -hw)] as const, t = [at(d0 + ends[0], y, -topHw), at(d0 + ends[0], y, topHw), at(d1 - ends[1], y, topHw), at(d1 - ends[1], y, -topHw)] as const;
  const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  q(t[0], t[1], t[2], t[3], [0, 1, 0]);
  q(f[1], f[2], t[2], t[1], [0, 0.5, 1]);
  q(f[0], f[3], t[3], t[0], [0, 0.5, -1]);
  q(f[0], f[1], t[1], t[0], [e, 0.5, 0]);
  q(f[3], f[2], t[2], t[3], [-e, 0.5, 0]);
}

function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const C = BODY.C;
  if (end) {
    m.scope("roof covers", () => cover(m, X, "roofPlate", D(11.8), length - 1.7, 0.92, C + 0.018, [1.2, 0.5], 0.84));
    // the upright aerial near the car's end
    m.scope("aerial", () => {
      const at = (d: number, y: number, z: number): Vec3 => [X(D(d)), y, z], foot = C - 0.02, y = C + 0.33;
      const f: Pt[] = [[25.7, 0], [25.86, 0.045], [26.12, 0]], t: Pt[] = [[25.98, 0], [26.06, 0.022], [26.24, 0]];
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
        const a = f[i]!, b = f[i + 1]!, c = t[i + 1]!, d = t[i]!;
        m.facets("fin", [at(a[0], foot, s * a[1]), at(b[0], foot, s * b[1]), at(c[0], y, s * c[1]), at(a[0], foot, s * a[1]), at(c[0], y, s * c[1]), at(d[0], y, s * d[1])], [0, 0, s]);
        if (i === 0) m.facets("fin", [at(t[0]![0], y, 0), at(t[1]![0], y, s * t[1]![1]), at(t[2]![0], y, 0)], [0, 1, 0]);
      }
    });
  } else {
    m.scope("roof covers", () => cover(m, X, "roofPlate", 1.7, length - 1.7, 0.92, C + 0.018, [0.5, 0.5], 0.84));
    // the cable's low domes at the joints
    m.scope("cable covers", () => { for (const [a, b, ends] of [[0.12, 1.55, [0.12, 1.1]], [length - 1.55, length - 0.12, [1.1, 0.12]]] as ReadonlyArray<readonly [number, number, Pt]>) cover(m, X, "roofPlate", a, b, 0.34, C + 0.2, ends, 0.2); });
  }
  if (end) m.scope("nose joint", () => {
    // a flange behind the joint, where the nose's facets meet the car's
    const e = Math.sign(X(0) - X(1)), top = CROWN[0]![1], ring: Pt[] = SIDE.slice(2, 6).map((p): Pt => [p[0], p[1]]), tris: Vec3[] = [];
    for (let k = 1; k <= 8; k++) ring.push(arcOf(k, top));
    for (const s of [1, -1]) for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i]!, b = ring[i + 1]!, o = 1.8, at = (p: Pt, q: number): Vec3 => [X(0.004), o + (p[0] - o) * q, s * p[1] * q];
      tris.push(at(a, 1.0004), at(b, 1.0004), at(b, 0.96), at(a, 1.0004), at(b, 0.96), at(a, 0.96));
    }
    m.facets("body", tris, [e, 0, 0]);
  });
}

/** The pantograph's middle on an intermediate car (Y4's second car). */
export const PANTOGRAPH_D = 19.3;
/** The pantograph on the streamlined cover, its foot in a dome (x its middle). */
export function drawPantographN700s(m: MeshBuilder, x: number, _roofY: number, raised: boolean): void {
  const y = BODY.C + 0.42;
  singleArm(m, { xc: x, roofY: y, baseY: y + 0.12, h: 1, raised, ownInsulators: true });
}
/** Everything round the pantograph: the long side shields, their tops raked in, and the high rounded cover between them that carries it. */
export function pantographCovers(m: MeshBuilder, x: number, C: number, kind: KindN700s): void {
  // foot and top half lengths, the shield's planes at its foot and at its top
  const foot = 3.05, top = 1.05, Y0 = C - 0.4, Y1 = 4.62, zf = 1.49, zt = 1.42, T = 0.08;
  m.scope("shields", () => {
    for (const s of [1, -1]) {
      const at = (dx: number, y: number, z: number): Vec3 => [x + dx, y, s * z], tri = (n: Vec3, ...p: Vec3[]): void => { for (let i = 1; i + 1 < p.length; i++) m.facets("shield", [p[0]!, p[i]!, p[i + 1]!], n); };
      const ring: Pt[] = [[-foot, Y0], [foot, Y0], [top + 0.62, Y1 - 0.34], [top + 0.36, Y1 - 0.11], [top, Y1], [-top, Y1], [-top - 0.36, Y1 - 0.11], [-top - 0.62, Y1 - 0.34]], z = (y: number): number => zf + ((zt - zf) * (y - Y0)) / (Y1 - Y0);
      tri([0, 0, s], ...ring.map(([d, y]) => at(d, y, z(y))));
      tri([0, 0, -s], ...ring.map(([d, y]) => at(d, y, z(y) - T)));
      for (let i = 1; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!; tri([p[0] + q[0], 1, 0], at(p[0], p[1], z(p[1])), at(q[0], q[1], z(q[1])), at(q[0], q[1], z(q[1]) - T), at(p[0], p[1], z(p[1]) - T)); }
      // the emblem on the Kamome's shield
      if (kind.kamome) emblem(m, "ringRed", "red", (a, b) => at(-s * a, b, z(b) + 0.006), 0, 4.2, 0.16, 0.012, [0, 0, s], 14, 1);
    }
  });
  const X = (d: number): number => x - d;
  // the rear end stops short of the car's own
  const REAR = 4.3;
  m.scope("streamlined cover", () => {
    // the high ends with their sloping fronts, the saddle between them under the arms, the dome round the arms' foot
    cover(m, X, "panCover", -5.7, -1.55, 0.82, C + 0.74, [1.7, 0.35], 0.56);
    cover(m, X, "panCover", 1.55, REAR, 0.82, C + 0.74, [0.35, 1.3], 0.56);
    cover(m, X, "panCover", -1.9, 1.9, 0.76, C + 0.42, [0.2, 0.2], 0.62);
    // the raised panel on each end's slope, two dark slots beside it
    for (const e of [-1, 1]) {
      const at = (k: number, z: number, o: number): Vec3 => { const d = e < 0 ? 1.7 * k - 5.7 : REAR - 1.3 * k, y0 = crownAt(0.82, C) - 0.03; return [X(d) - e * 0.4 * o, y0 + (C + 0.74 - y0) * k + 0.92 * o, z]; };
      const q = (mat: string, k0: number, k1: number, z0: number, z1: number, o: number): void => m.facets(mat, [at(k0, z0, o), at(k0, z1, o), at(k1, z1, o), at(k0, z0, o), at(k1, z1, o), at(k1, z0, o)], [-e * 0.4, 0.92, 0]);
      q("roofPlate", 0.3, 0.86, -0.36, 0.36, 0.012);
      for (const z of [-0.43, 0.43]) q("slot", 0.3, 0.86, z - 0.03, z + 0.03, 0.012);
    }
  });
}

/** The car's half of the joints at its inner ends: the coupler's dark gap, the damper between the cars low on each side, the hood over the joint's edge. */
function joints(m: MeshBuilder, X: At, end: boolean, length: number): void {
  m.scope("joints", () => {
    for (const [d, w] of [[0, -1], [length, 1]] as Pt[]) {
      if (end && w < 0) continue;
      const a = X(d - w * 0.004), b = X(d + w * 0.245);
      block(m, "under", Math.min(a, b), Math.max(a, b), 0.35, 0.82, -1.0, 1.0);
      for (const s of [1, -1]) {
        m.rod("damperTube", [X(d - w * 0.4), 0.83, s * 1.545], [X(d + w * 0.245), 0.83, s * 1.545], 0.055, 8);
        block(m, "damperBox", Math.min(X(d - w * 0.42), X(d - w * 0.2)), Math.max(X(d - w * 0.42), X(d - w * 0.2)), 0.72, 0.93, ...side(s, 1.46, 1.625));
        paint(m, X, s, "hood", rect(Math.min(d - w * 0.02, d - w * 0.12), Math.max(d - w * 0.02, d - w * 0.12), 0.95, 3.2), 0.003);
        const ys = [0.95, ...SIDE.map((p) => p[0]).filter((y) => y > 0.96 && y < 3.19), 3.2], x = X(d - w * 0.02);
        for (let i = 0; i + 1 < ys.length; i++) {
          const y0 = ys[i]!, y1 = ys[i + 1]!, z0 = zAt(y0), z1 = zAt(y1);
          m.facets("hood", [[x, y0, s * z0], [x, y1, s * z1], [x, y1, s * (z1 + 0.003)], [x, y0, s * z0], [x, y1, s * (z1 + 0.003)], [x, y0, s * (z0 + 0.003)]], [Math.sign(b - a), 0, 0]);
        }
      }
    }
  });
}

/** Everything a body carries besides the kit's own. */
export function carFittings(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }, kind: KindN700s): void {
  const own = car.end ? (car.rearEndCar === true ? kind.rear : kind.end) : kind.middle;
  skirts(m, X, car.length, car.trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideFittings(m, X, s, car.end, car.length, kind, own, car.trucks));
  joints(m, X, car.end, car.length);
  m.scope("roof", () => roof(m, X, car.end, car.length));
}
/** The bellows, a hand inside the hoods and closing the whole section [z, y]. */
export const BELLOWS: ReadonlyArray<readonly [number, number]> = [[1.45, 0.95], [1.53, 1.4], [1.47, 2.95], [1.4, 3.22], [1.15, 3.42], [0.6, 3.53], [0, 3.55], [-0.6, 3.53], [-1.15, 3.42], [-1.4, 3.22], [-1.47, 2.95], [-1.53, 1.4], [-1.45, 0.95]];
/** The skirt's half widths over the body's, for the distant model. */
export const DISTANT_SKIRT = { wa: HEM[0]![1] / BODY.W, wl: HEM[2]![1] / BODY.W, B: HEM[2]![0], A: HEM[0]![0] + 0.01, kz: KZ } as const;

// ---------------------------------------------------------------------------
// the bogie, seen from under the covers' lifted foot: the wheels, the low side frames with their axle boxes
// and springs, the motors between them

export const BOGIE = { half: 1.25, r: 0.43 } as const;
export function drawBogieN700s(m: MeshBuilder, xc: number): void {
  const N = 16, { half, r } = BOGIE, ay = r * Math.cos(Math.PI / N);
  for (const e of [-1, 1]) {
    const x = xc + e * half;
    m.scope("wheelset", () => {
      m.rod("steel", [x, ay, -0.78], [x, ay, 0.78], 0.09, 8);
      for (const s of [-1, 1]) {
        extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "brakeDisc", "z", ngon(8, r * 0.78, 0, x, ay), side(s, 0.8, 0.825));
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) {
        m.rod("bogieFrame", [x, ay, s * 0.9], [x, ay, s * 1.25], 0.16, 8);
        block(m, "axleBox", x - 0.21, x + 0.21, 0.24, 0.36, ...side(s, 1.05, 1.24));
        m.rod("rubberSpring", [x, 0.52, s * 1.08], [x, 0.78, s * 1.08], 0.12, 8);
      }
    });
    m.scope("motor", () => block(m, "axleBox", x - e * 0.75, x - e * 0.28, 0.26, 0.72, -0.5, 0.45));
  }
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const ring: Ring = ([[-1.75, 0.5], [-1.5, 0.46], [-0.75, 0.44], [-0.45, 0.33], [0.45, 0.33], [0.75, 0.44], [1.5, 0.46], [1.75, 0.5], [1.75, 0.7], [-1.75, 0.7]] as const).map(([dx, y]): [number, number] => [xc + dx, y]);
      extrude(m, "bogieFrame", "z", ring, side(s, 0.93, 1.05));
      for (const e of [-1, 1]) m.rod("damper", [xc + e * 0.12, 0.52, s * 1.2], [xc + e * 0.85, 0.52, s * 1.2], 0.05, 6);
      block(m, "axleBox", xc - 0.12, xc + 0.12, 0.36, 0.68, ...side(s, 1.04, 1.26));
      m.rod("rubberSpring", [xc, 0.69, s * 0.76], [xc, 0.915, s * 0.76], 0.26, 10);
    }
    block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.45, 0.66, -0.94, 0.94);
  });
}
