// The NS DDZ's cars behind the cab (nlDdzFace.ts): the section under the dome, the blue bands that follow
// the decks, the windows over the shoulder, doors' fields, inscriptions, steps, roof and running gear,
// from the photographs in assets/ns-ddz/SOURCES.md. The end cars are measured by p behind the cab's tip,
// a coach by p behind the middle of the joint ahead of it, both with cameras fitted to the photographs
// (7632, 7526 and 7618 for the ABvk, 7515, 7620 and 7529 for the mBk, 7526 and 7515 for the coaches).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, halfSlice, shapedCrownPane, sideDecal, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { edgeAt } from "./seriesCab.ts";
import { CROWN, DOME_END, JOIN, REACH, ROOF, SHOULDER, YELLOW_TOP, domeAt } from "./nlDdzFace.ts";
import { emblem } from "./nlSngFace.ts";

type At = (d: number) => number;
/** The joint's half gap at a car's inner end. */
const GAP = 0.25;
/** Lengths over the couplers: ABvk 26.896 m, Bv / ABv 26.4 m, mBk 21.39 m (nl.wikipedia "DD-AR", "mDDM"). */
export const ABVK_LENGTH = 26.896;
export const COACH_LENGTH = 26.4;
export const MBK_LENGTH = 21.39;
/** Their bodies behind the face. */
export const ABVK_L = ABVK_LENGTH - GAP - JOIN - REACH;
export const COACH_L = COACH_LENGTH - 2 * GAP;
export const MBK_L = MBK_LENGTH - GAP - JOIN - REACH;
/** A measured position on an end car, and one on a coach, as d behind the body's own front end (the photographs' scale is 0.5 % short). */
export const at = (p: number): number => p * 1.005 - JOIN;
export const mid = (p: number): number => p * 1.005 - GAP;

/** The belly and the yellow's foot over the bogies, the body's underside there; in the well between them. */
export const BELLY = 1.0;
export const FOOT = 0.96;
export const FLOOR = 0.9;
export const WELL = { Y: 0.64, A: 0.6, B: 0.28 };
/** How long the yellow's foot slants down into the well. */
const SLANT = 0.66;

/** A double door: its seam and its two leaves' width. */
export interface DoorAt { seam: number; w: number }
export const ABVK_DOORS: readonly DoorAt[] = [{ seam: 3.64, w: 1.3 }, { seam: 23.21, w: 1.9 }];
export const COACH_DOORS: readonly DoorAt[] = [{ seam: 3.17, w: 1.9 }, { seam: 23.1, w: 1.9 }];
export const MBK_DOORS: readonly DoorAt[] = [{ seam: 3.43, w: 1.3 }, { seam: 18.31, w: 1.3 }];
/** The lower deck's windows, frame to frame: a narrow one at each end, on the ABvk two blank panels in the third and fourth places. */
export const LOWER: readonly [number, number] = [1.127, 2.091];
type Span = readonly [number, number];
export const ABVK_LOWER: readonly Span[] = [[5.61, 6.34], [6.87, 8.13], [8.53, 9.79], [13.47, 14.73], [15.16, 16.42], [16.8, 18.06], [18.44, 19.7], [20.2, 20.96]];
export const COACH_LOWER: readonly Span[] = [[5.46, 6.2], ...Array.from({ length: 8 }, (_, i): Span => [6.73 + i * 1.65, 7.98 + i * 1.65]), [20.07, 20.81]];
/** The upper deck's ten windows, the first and the last narrow, bent over the shoulder into the roof. */
export const UPPER: readonly [number, number] = [3.21, 3.82];
export const ABVK_UPPER: readonly Span[] = [[5.68, 6.5], ...Array.from({ length: 8 }, (_, i): Span => [6.96 + i * 1.652, 8.21 + i * 1.652]), [20.15, 20.97]];
export const COACH_UPPER: readonly Span[] = ABVK_UPPER.map(([a, e]): Span => [a - 0.19, e - 0.19]);
/** The mBk's one level: six windows on the left side and on the right, the last two wider. */
export const MBK_ROW: readonly [number, number] = [2.682, 3.339];
export const MBK_LEFT: readonly Span[] = [[5.8, 7.0], [7.5, 8.7], [9.14, 10.34], [10.8, 12.0], [12.54, 14.02], [14.57, 16.05]];
export const MBK_RIGHT: readonly Span[] = [[5.88, 7.08], [7.53, 8.73], [9.2, 10.4], [10.85, 12.05], [12.64, 14.12], [14.68, 16.16]];
/** The pantograph's middle, over the mBk's inner end. */
export const PANTOGRAPH = 18.95;
/** The bogies' middles: the mBk's three, the ABvk's two, a coach's two. */
export const MBK_BOGIES: readonly [number, number, number] = [3.2, 10.55, 17.9];
export const ABVK_BOGIES: readonly [number, number] = [3.2, 23.6];
export const COACH_BOGIES: readonly [number, number] = [2.75, 23.52];
/** The wells' ends where the yellow's foot starts down. */
export const ABVK_WELL: readonly [number, number] = [4.7, 22.12];
export const COACH_WELL: readonly [number, number] = [4.25, 22.02];

// ---------------------------------------------------------------------------
// the section

/** Where the fold of the front runs out into the yellow's edge, behind the joint. */
const FOLD_END = 0.14;
/** The body under the cab's dome (an end car's front) and down into the well between the bogies, `well` in d or none. */
export function sectionOf(b: SliceBody, end: boolean, well: readonly [number, number] | null): SliceBody {
  const roof = (d: number): Pt[] => ROOF.map(([z, y], i): Pt => {
    if (!end) return [z, y];
    // the yellow's edge follows the fold down to the face: the two points at it slide along the shoulder
    const t = Math.max(0, 1 - d / FOLD_END) ** 2;
    if (i === 4) return [z + 0.06 * t, y - 0.082 * t];
    if (i === 5) return [z + 0.063 * t, y - 0.093 * t];
    return [z, Math.min(y, domeAt(d + JOIN, z))];
  });
  const C = (d: number): number => (end ? Math.min(CROWN, domeAt(d + JOIN, 0)) : CROWN);
  const own = [0, ...(end ? [FOLD_END / 2, FOLD_END, 0.31, 0.55, 0.8, 1.08, 1.36, 1.63, 1.9, DOME_END - JOIN] : []), b.length];
  if (!well) return { ...b, arcProfile: roof, C, stations: merged(b.stations, own) };
  const [w0, w1] = well;
  const tab = (hi: number, lo: number): Pt[] => [[w0, hi], [w0 + SLANT, lo], [w1 - SLANT, lo], [w1, hi]];
  // the underside follows a little behind the yellow's foot, clear of the wheels
  const under: Pt[] = [[w0, FLOOR], [w0 + 0.4, 0.68], [w0 + SLANT, WELL.B], [w1 - SLANT, WELL.B], [w1 - 0.4, 0.68], [w1, FLOOR]];
  const [Y, A] = [tab(BELLY, WELL.Y), tab(FOOT, WELL.A)];
  return {
    ...b, arcProfile: roof, C, Y: (d) => edgeAt(Y, d), A: (d) => edgeAt(A, d), B: (d) => edgeAt(under, d),
    stations: merged(b.stations.filter((d) => d < w0 || d > w1 || (d > w0 + 1.2 && d < w1 - 1.2)), [...own, ...under.map((q) => q[0])]),
  };
}
const merged = (a: readonly number[], b: readonly number[]): number[] => [...new Set([...a, ...b].map((d) => Math.round(d * 1000) / 1000))].sort((p, q) => p - q);

/** The DD-AR's air slots this far from a car's end. */
const SLOT = 2.0;
/** The body's paint by strips: the dome's blue (or grey) over the yellow's edge, the dark skirt ahead of the cab door. */
export function bodyStrips(end: boolean, length: number, cap: string): Array<{ d: readonly [number, number]; y: readonly [number, number]; mat: string }> {
  const out: Array<{ d: readonly [number, number]; y: readonly [number, number]; mat: string }> = [];
  // (each strip's foot between the cells of the shell it parts)
  if (end) for (const [d0, d1, y] of [[0, FOLD_END / 2, 4.055], [FOLD_END / 2, FOLD_END, 4.095], [FOLD_END, 1.08, 4.11]] as const) out.push({ d: [d0, d1], y: [y, 9], mat: cap });
  // the DD-AR's roof grey comes down the shoulder at the car's ends, to the slots ahead of the doors
  if (cap !== "blue") for (const d of end ? [[0, 1.9], [length - SLOT, length]] as const : [[0, SLOT], [length - SLOT, length]] as const) out.push({ d, y: [3.5, 9], mat: cap });
  out.push({ d: [0, length], y: [SHOULDER, YELLOW_TOP], mat: "yellow" });
  return out;
}

// ---------------------------------------------------------------------------
// shapes laid on the side and over the shoulder

/** A shape on the side between a front and a rear edge, each [y, d] by ascending height. */
interface Shape { front: readonly Pt[]; rear: readonly Pt[] }

/** The body's half width and outward normal by height at a full slice. */
function skin(b: SliceBody, d: number): { ys: number[]; at: (y: number) => { z: number; n: readonly [number, number] } } {
  const h = halfSlice(b, d).slice(1), pts = h.filter((q, i) => i === 0 || q[1] > h[i - 1]![1] + 1e-6);
  const seg = pts.slice(1).map((q, i): readonly [number, number] => { const [dz, dy] = [q[0] - pts[i]![0], q[1] - pts[i]![1]], l = Math.hypot(dz, dy); return [dy / l, -dz / l]; });
  return {
    ys: pts.map((q) => q[1]),
    at: (y) => {
      let k = 0;
      while (k + 2 < pts.length && y > pts[k + 1]![1] + 1e-9) k++;
      const [p, q] = [pts[k]!, pts[k + 1]!], t = (y - p[1]) / (q[1] - p[1]), n = seg[k]!;
      // on a bend, between its two facets
      const other = Math.abs(y - q[1]) < 1e-6 ? seg[k + 1] ?? n : Math.abs(y - p[1]) < 1e-6 && k > 0 ? seg[k - 1]! : n;
      const [a, c] = [n[0] + other[0], n[1] + other[1]], l = Math.hypot(a, c);
      return { z: p[0] + (q[0] - p[0]) * t, n: [a / l, c / l] };
    },
  };
}

/** Lays a shape on side s, bent with the section at `b`'s middle, `proud` off it. */
function lay(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, f: Shape, proud: number, where?: number): void {
  const k = skin(b, where ?? b.length / 2), lo = f.front[0]![0], hi = f.front[f.front.length - 1]![0];
  const ys = [...new Set([...f.front.map((q) => q[0]), ...f.rear.map((q) => q[0]), ...k.ys.filter((y) => y > lo + 0.004 && y < hi - 0.004)])].sort((p, q) => p - q);
  const P = (d: number, y: number): Vec3 => { const q = k.at(y); return [X(d), y + q.n[1] * proud, s * (q.z + q.n[0] * proud)]; };
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!], [a, c, e, g] = [edgeAt(f.front, y0), edgeAt(f.rear, y0), edgeAt(f.rear, y1), edgeAt(f.front, y1)], n = k.at((y0 + y1) / 2).n;
    const tris: Vec3[] = [];
    if (c - a > 1e-4) tris.push(P(a, y0), P(c, y0), P(e, y1));
    if (e - g > 1e-4) tris.push(P(a, y0), P(e, y1), P(g, y1));
    if (tris.length) m.facets(mat, tris, [0, n[1], s * n[0]]);
  }
}
/** A rounded rectangle; `top` its upper corners' radius. */
function rounded(d0: number, d1: number, y0: number, y1: number, r: number, top = r): Shape {
  const c = (q: number, t: number): number => q - Math.sqrt(Math.max(0, q * q - (q - t) ** 2));
  const edge = (d: number, k: number): Pt[] => [
    [y0, d + k * r], ...(r > 0 ? [[y0 + r * 0.3, d + k * c(r, r * 0.3)], [y0 + r, d]] as Pt[] : []),
    ...(top > 0 ? [[y1 - top, d], [y1 - top * 0.3, d + k * c(top, top * 0.3)]] as Pt[] : []), [y1, d + k * top],
  ];
  return { front: edge(d0, 1), rear: edge(d1, -1) };
}
const quad = (d0: number, d1: number, y0: number, y1: number): Shape => ({ front: [[y0, d0], [y1, d0]], rear: [[y0, d1], [y1, d1]] });
/** A thin frame line round a rectangle. */
function outline(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w = 0.014): void {
  const p: Pt[] = [];
  for (const [a, e, c, g] of [[d0, d1, y0, y0 + w], [d0, d1, y1 - w, y1], [d0, d0 + w, y0 + w, y1 - w], [d1 - w, d1, y0 + w, y1 - w]] as const) p.push([a, c], [e, c], [e, g], [a, c], [e, g], [a, g]);
  sideDecal(m, b, X, s, mat, p, 0.005);
}

/** `text` on the side centred at d, reading left to right from outside. */
function centred(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, stroke: number): void {
  const dir = Math.sign(X(0) - X(1)), from = d + (dir * s * strokeWidth(text, w, h * 0.16)) / 2;
  sideDecal(m, b, X, s, mat, strokeText(text, 0, y, h, w, h * 0.16, false, stroke).map(([u, v]): Pt => [from - dir * s * u, v]), 0.006);
}
/** The NS emblem centred at (d, y), 0.95 m wide. */
function logo(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, d: number, y: number): void {
  const dir = Math.sign(X(0) - X(1)), w = 0.95;
  const pts = emblem(w), vs = pts.map((q) => q[1]), us = pts.map((q) => q[0]);
  const [cu, cv] = [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2];
  sideDecal(m, b, X, s, mat, pts.map(([u, v]): Pt => [d - dir * s * (u - cu), y + v - cv]), 0.006);
}

// ---------------------------------------------------------------------------
// the blue

/** A door's blue field, sill to head, the lower band and the upper one. */
export const FIELD: readonly [number, number] = [1.768, 3.018];
export const LOWER_BAND: readonly [number, number] = [1.051, 2.344];
export const UPPER_BAND: readonly [number, number] = [3.15, 3.88];
/** The mBk's band: its foot over the yellow machinery side, its head on the shoulder. */
export const MBK_BAND: readonly [number, number] = [2.43, 3.74];

/** Where the blue turns on a double-deck car (p): the field's front edge, the front field's rear edge and the band's corner behind it, the same at the rear. */
interface Turns { from: number; field: number; band: number; bandEnd: number; rearField: number; upper: Span }
const ABVK_TURNS: Turns = { from: 2.5, field: 4.53, band: 5.45, bandEnd: 21.14, rearField: 22.02, upper: [5.42, 21.22] };
const COACH_TURNS: Turns = { from: 0, field: 4.38, band: 5.3, bandEnd: 20.97, rearField: 21.89, upper: [5.23, 21.03] };

/** The door fields beside the leaves at both ends of a car: the front one rounded ahead of a cab car's first door, the others running to the car's end. */
function endFields(end: boolean, from: number, doors: readonly Span[], L: number): Shape[] {
  const [f, r] = [doors[0]!, doors[doors.length - 1]!];
  return [end ? { front: rounded(from, f[0], FIELD[0], FIELD[1], 0.09).front, rear: [[FIELD[0], f[0]], [FIELD[1], f[0]]] } : quad(0.002, f[0], FIELD[0], FIELD[1]), quad(r[1], L - 0.002, FIELD[0], FIELD[1])];
}

function deckBlue(end: boolean, L: number): Shape[] {
  const p = end ? at : mid, t = end ? ABVK_TURNS : COACH_TURNS, doors = spansOf(end ? ABVK_DOORS : COACH_DOORS, p), [f, r] = [doors[0]!, doors[1]!];
  return [
    ...endFields(end, p(t.from), doors, L),
    { front: [[LOWER_BAND[0], p(t.band)], [FIELD[0], p(t.field)]], rear: [[LOWER_BAND[0], p(t.bandEnd)], [FIELD[0], p(t.rearField)]] },
    quad(f[1], r[0], FIELD[0], LOWER_BAND[1]),
    { front: [[LOWER_BAND[1], f[1]], [FIELD[1], f[1]]], rear: [[LOWER_BAND[1], p(t.band)], [FIELD[1], p(t.field)]] },
    { front: [[LOWER_BAND[1], p(t.bandEnd)], [FIELD[1], p(t.rearField)]], rear: [[LOWER_BAND[1], r[0]], [FIELD[1], r[0]]] },
    rounded(p(t.upper[0]), p(t.upper[1]), UPPER_BAND[0], UPPER_BAND[1], 0.1, 0.03),
  ];
}
function motorBlue(L: number): Shape[] {
  const doors = spansOf(MBK_DOORS, at), [f, r] = [doors[0]!, doors[1]!];
  return [
    ...endFields(true, at(2.5), doors, L),
    // behind the front door the field's foot runs up to the band, ahead of the rear one down again
    { front: [[FIELD[0], f[1]], [MBK_BAND[0], f[1]]], rear: [[FIELD[0], at(4.14)], [MBK_BAND[0], at(4.89)]] },
    { front: [[FIELD[0], at(17.6)], [MBK_BAND[0], at(17.1)]], rear: [[FIELD[0], r[0]], [MBK_BAND[0], r[0]]] },
    quad(f[1], r[0], MBK_BAND[0], FIELD[1]),
    { front: [[FIELD[1], at(4.16)], [3.06, at(4.36)], [3.2, at(4.5)], [3.4, at(4.58)], [MBK_BAND[1], at(4.64)]], rear: [[FIELD[1], at(17.58)], [3.2, at(17.52)], [3.4, at(17.36)], [3.55, at(17.18)], [MBK_BAND[1], at(16.98)]] },
  ];
}
/** The doors' spans in d. */
export const spansOf = (doors: readonly DoorAt[], p: At): Span[] => doors.map((q): Span => [p(q.seam) - q.w / 2, p(q.seam) + q.w / 2]);

// ---------------------------------------------------------------------------
// one side of a car

export type Car = "mBk" | "ABvk" | "coach";

/** A framed window laid on the side, over the shoulder too. */
function pane(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, y0: number, y1: number, r: number, frame = "frame"): void {
  lay(m, b, X, s, frame, rounded(d0, d1, y0, y1, r), 0.006);
  lay(m, b, X, s, "glass", rounded(d0 + 0.035, d1 - 0.035, y0 + 0.035, y1 - 0.035, Math.max(0.01, r - 0.02)), 0.011);
}

/** The cab door: its rounded outline, the tall narrow window, the rails either side, the well and its treads. */
function cabDoor(m: MeshBuilder, b: SliceBody, X: At, s: number): void {
  const [d0, d1, c] = [at(1.56), at(2.2), at(1.88)], where = 0.55;
  for (const [a, e, y0, y1] of [[d0, d0 + 0.014, 1.2, 3.1], [d1 - 0.014, d1, 1.2, 3.1], [d0 + 0.1, d1 - 0.1, 3.196, 3.21]] as const) lay(m, b, X, s, "seam", quad(a, e, y0, y1), 0.004, where);
  for (const k of [0, 1]) lay(m, b, X, s, "seam", k ? { front: [[3.1, d1 - 0.014], [3.196, d1 - 0.1]], rear: [[3.1, d1], [3.21, d1 - 0.1]] } : { front: [[3.1, d0], [3.21, d0 + 0.1]], rear: [[3.1, d0 + 0.014], [3.196, d0 + 0.1]] }, 0.004, where);
  lay(m, b, X, s, "frame", rounded(c - 0.125, c + 0.125, 2.02, 2.99, 0.12), 0.005, where);
  lay(m, b, X, s, "glass", rounded(c - 0.09, c + 0.09, 2.055, 2.955, 0.088), 0.01, where);
  // the rain strip over it
  block(m, "yellow", Math.min(X(d0 - 0.04), X(d1 + 0.04)), Math.max(X(d0 - 0.04), X(d1 + 0.04)), 3.265, 3.285, ...side(s, 1.375, 1.42));
  for (const d of [d0 - 0.05, d1 + 0.06]) {
    m.rod("rail", [X(d), 1.33, s * 1.43], [X(d), 2.45, s * 1.43], 0.015, 5);
    for (const y of [1.33, 2.45]) m.rod("rail", [X(d), y, s * 1.38], [X(d), y, s * 1.43], 0.013, 4);
  }
  lay(m, b, X, s, "frame", quad(d0 + 0.06, d0 + 0.16, 1.5, 1.53), 0.02, where);
  lay(m, b, X, s, "recess", quad(d0 + 0.05, d1 - 0.03, FOOT + 0.005, 1.196), 0.006, where);
  ladder(m, X, s, d0 + 0.08, d1 - 0.06, 0.24);
}
/** A door's treads hung over the bogie: the board under the sill and a lower one between two hangers. */
function ladder(m: MeshBuilder, X: At, s: number, d0: number, d1: number, reach: number): void {
  const x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1));
  block(m, "step", x0, x1, 0.902, 0.93, ...side(s, 1.47 - reach, 1.47));
  block(m, "step", x0 + 0.04, x1 - 0.04, 0.56, 0.588, ...side(s, 1.24, 1.43));
  for (const x of [x0 + 0.05, x1 - 0.05]) block(m, "underframe", x - 0.022, x + 0.022, 0.53, 0.905, ...side(s, 1.27, 1.33));
}

/** Everything painted and hung on side s. `front` true on a coach's leading end's own fittings too. */
export function sideOf(m: MeshBuilder, b: SliceBody, X: At, car: Car, s: number, rebuilt: boolean, L: number): void {
  const p = car === "coach" ? mid : at, left = s < 0, ink = rebuilt ? "blue" : "black";
  const doors = spansOf(car === "mBk" ? MBK_DOORS : car === "ABvk" ? ABVK_DOORS : COACH_DOORS, p);
  m.scope("blue", () => {
    if (rebuilt) for (const f of car === "mBk" ? motorBlue(L) : deckBlue(car === "ABvk", L)) lay(m, b, X, s, "blue", f, 0.003);
    else stripes(m, b, X, s, car);
  });
  if (car !== "mBk") m.scope("upper deck", () => { for (const [a, e] of car === "ABvk" ? ABVK_UPPER : COACH_UPPER) pane(m, b, X, s, p(a), p(e), UPPER[0], UPPER[1], 0.11, "black"); });
  m.scope("small windows", () => {
    // beside the stairs at one end of each side; the narrow one beside the door next to a joint
    if (car === "mBk") {
      const [a, e] = left ? [16.5, 17.24] : [4.72, 5.42];
      pane(m, b, X, s, at(a), at(e), 2.93, 3.27, 0.05);
      if (!left) pane(m, b, X, s, at(19.42), at(19.98), 2.03, 2.96, 0.08);
    } else {
      const [a, e] = left ? [20.1, 20.96] : [5.56, 6.42], off = car === "ABvk" ? 0 : 0.15;
      pane(m, b, X, s, p(a - off), p(e - off), 2.7, 3.0, 0.05);
      if (!left || car === "coach") { const c = car === "ABvk" ? 25.0 : left ? 1.35 : 24.92; pane(m, b, X, s, p(c - 0.28), p(c + 0.28), 2.03, 2.96, 0.08); }
    }
  });
  m.scope("logo", () => logo(m, b, X, s, ink, car === "mBk" ? at(left ? 8.1 : 13.35) : p(left ? 9.2 : 17.2), car === "mBk" ? 2.2 : 2.7));
  m.scope("class figures", () => {
    const figure = (t: string, d: number, y: number, h: number): void => centred(m, b, X, s, rebuilt ? "white" : "black", t, p(d), y, h, h * 0.48, h * 0.19);
    if (car === "mBk") { for (const d of left ? [7.25, 14.3] : [7.3, 14.4]) figure("2", d, 2.69, 0.3); return; }
    const off = car === "ABvk" ? 0 : 0.17, first = car === "ABvk" ? "1" : "2";
    for (const [t, d, y, h] of [[first, 6.61, 1.71, 0.34], ["2", 19.95, 1.71, 0.34], [first, 6.74, 3.2, 0.24], ["2", 19.94, 3.2, 0.24]] as const) figure(t, d - off, y, h);
  });
  m.scope("door buttons", () => {
    const y = car === "mBk" ? 2.1 : 1.92, gap = car === "mBk" ? 0.55 : 0.83;
    const oval = (d: number, r: number, h: number): Shape => rounded(d - r, d + r, y - h, y + h, r);
    for (const d of [doors[0]![1] + gap - 0.08, doors[1]![0] - gap + (car === "mBk" ? 0.2 : 0)]) { lay(m, b, X, s, "white", oval(d, 0.07, 0.11), 0.006); lay(m, b, X, s, "black", oval(d, 0.025, 0.045), 0.009); }
  });
  m.scope("doorways", () => doors.forEach(([d0, d1]) => {
    // the rain strip, the lamp behind it, the dark well under the sill and the treads
    block(m, "yellow", Math.min(X(d0 - 0.06), X(d1 + 0.06)), Math.max(X(d0 - 0.06), X(d1 + 0.06)), 3.275, 3.295, ...side(s, 1.375, 1.42));
    lay(m, b, X, s, "recess", quad(d0 + 0.02, d1 - 0.02, FOOT + 0.005, 1.168), 0.006, car === "coach" ? 0.5 : d0);
    ladder(m, X, s, d0 - 0.04, d1 + 0.12, 0.3);
  }));
  if (car !== "coach") m.scope("cab door", () => cabDoor(m, b, X, s));
  if (car === "mBk") m.scope("lockers", () => lockers(m, b, X, s));
  else m.scope("lines", () => {
    if (rebuilt && car === "ABvk") {
      // the first class: a blue line under the upper band, a yellow one over the lower windows
      const [a, e] = left ? [5.6, 13.06] : [5.54, 12.97];
      lay(m, b, X, s, "blue", quad(p(a), p(e), 3.055, 3.08), 0.004);
      lay(m, b, X, s, "yellow", quad(p(left ? 6.95 : 6.87), p(9.84), 2.2, 2.225), 0.006);
    }
    if (car === "ABvk") {
      // the blank panels of the lower deck, on the right side with a small dark window; the filler flaps under them
      for (const [a, e] of [[10.14, 11.65], [11.78, 13.32]] as const) outline(m, b, X, s, "panelSeam", p(a), p(e), LOWER[0], LOWER[1]);
      if (!left) pane(m, b, X, s, p(11.93), p(13.05), 1.36, 2.02, 0.06);
      for (const d of [10.4, 12.9]) outline(m, b, X, s, "seam", p(d), p(d + 0.32), 0.75, 0.98, 0.012);
    }
  });
}

/** The mBk's machinery side: its long flaps' seam and hinges, the tall vents, the red marks. */
function lockers(m: MeshBuilder, b: SliceBody, X: At, s: number): void {
  const line = (mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.005): void => lay(m, b, X, s, mat, quad(at(d0), at(d1), y0, y1), proud);
  line("seam", 4.92, 16.5, 1.972, 1.986);
  line("seam", 4.99, 16.32, 1.083, 1.092);
  for (const d of [9.35, 11.0, 13.15]) line("seam", d, d + 0.012, 1.092, 1.972);
  for (const d of [5.15, 5.75, 6.55, 7.6, 8.6, 10.2, 12.1, 14.0, 15.2, 16.1]) line("seam", d, d + 0.01, 1.83, 1.972);
  for (let i = 0; i < 14; i++) line("frame", 5.1 + i * 0.84, 5.22 + i * 0.84, 1.075, 1.105, 0.011);
  for (const d of [6.34, 7.88, 12.48, 13.97]) { line("ventY", d, d + 0.4, 1.207, 1.64, 0.004); outline(m, b, X, s, "seam", at(d), at(d + 0.4), 1.2, 1.647); }
  for (const y of [1.76, 1.82]) line("mark", 9.05, 9.2, y, y + 0.03);
}

/** The DD-AR's three light blue stripes toward the car's rear end, leaning back. */
function stripes(m: MeshBuilder, b: SliceBody, X: At, s: number, car: Car): void {
  const p = car === "coach" ? mid : at, from = car === "mBk" ? 10.7 : 14.6, foot = car === "mBk" ? 1.0 : 0.66, head = car === "mBk" ? 3.9 : 3.18;
  for (let i = 0; i < 3; i++) { const d = from + i * 1.75; lay(m, b, X, s, "stripe", { front: [[foot, p(d)], [head, p(d + 0.42)]], rear: [[foot, p(d + 1.12)], [head, p(d + 1.54)]] }, 0.003); }
}

// ---------------------------------------------------------------------------
// the roof

export function roof(m: MeshBuilder, b: SliceBody, X: At, car: Car, rebuilt: boolean): void {
  const L = b.length, end = car !== "coach", cap = rebuilt ? "blue" : "domeG";
  const both = (f: (s: number) => void): void => { for (const s of [1, -1]) f(s); };
  if (end) m.scope("dome", () => both((s) => {
    // the blue's rear edge runs back from the yellow to the crown, behind the last of the shell's own blue
    shapedCrownPane(m, b, X, s, cap, [0.8, 1.9], () => 0, (d) => 0.994 * Math.min(1, Math.max(0.002, (1.9 - d) / 0.82)), 0.008);
  }));
  if (end) m.scope("horns", () => {
    for (const [d, y] of [[1.74, 4.19], [2.78, 4.47]] as const) { const x = X(d - JOIN); m.prism("lampPod", ngon(8, 0.075, 0, x, 0), y, y + 0.05); m.prism("lampPod", ngon(8, 0.045, 0, x, 0), y + 0.05, y + 0.17); }
  });
  // the raised ribs along the sheets' joints
  const ribs = car === "mBk" ? [] : [0.3, 0.62, 0.84];
  if (ribs.length) m.scope("ribs", () => both((s) => { for (const z of ribs) crownPane(m, b, X, s, "roofRib", [end ? DOME_END - JOIN : 0.05, L - 0.05], [z, z + 0.022], 0.006); }));
  const hoods = (d0: number): void => both((s) => {
    // the intakes on the roof's edge near a car's end, each a dark field with its raised frame
    crownPane(m, b, X, s, "roofDark", [d0, d0 + 0.75], [0.5, 0.985], 0.009);
    for (const d of [d0 - 0.05, d0 + 0.75]) crownPane(m, b, X, s, "roofRib", [d, d + 0.05], [0.0, 0.985], 0.012);
  });
  /** The hatch on the yellow shoulder: its seam, the brown opening and the ledge under it. */
  const hatch = (d0: number, s: number): void => {
    if (!rebuilt) return;
    lay(m, b, X, s, "hatchDark", { front: [[3.95, d0 + 0.1], [4.07, d0 + 0.05]], rear: [[3.95, d0 + 0.5], [4.07, d0 + 0.45]] }, 0.005);
    lay(m, b, X, s, "seam", { front: [[3.84, d0 + 0.1], [3.86, d0 + 0.1]], rear: [[3.84, d0 + 0.95], [3.86, d0 + 0.95]] }, 0.005);
    lay(m, b, X, s, "ventY", { front: [[3.9, d0 + 0.55], [4.07, d0 + 0.48]], rear: [[3.9, d0 + 0.9], [4.07, d0 + 0.83]] }, 0.005);
  };
  if (!rebuilt) m.scope("air slots", () => both((s) => {
    // the DD-AR's dark slots leaning across the shoulder where its grey ends
    const slot = (d: number, lean: number): void => { const edge = (o: number): Pt[] => [[3.53, d + o + lean], [3.82, d + o + lean * 0.55], [4.08, d + o]]; lay(m, b, X, s, "hatchDark", { front: edge(-0.14), rear: edge(0.14) }, 0.006); };
    if (!end) slot(SLOT, 0.24);
    slot(L - SLOT, 0.24);
  }));
  if (car === "mBk") {
    m.scope("casing", () => both((s) => {
      // the motor room's intakes: eight openings in the casing's foot, its ledge over the yellow
      const d0 = 4.35, w = 1.335;
      for (let i = 0; i < 8; i++) shapedCrownPane(m, b, X, s, "black", [at(d0 + i * w), at(d0 + i * w + 1.2)], () => 0.775, () => 0.945, 0.006);
      const [x0, x1] = [Math.min(X(at(3.95)), X(at(17.3))), Math.max(X(at(3.95)), X(at(17.3)))];
      block(m, "roofDark", x0, x1, 4.11, 4.15, ...side(s, 0.95, 1.045));
    }));
    m.scope("roof ends", () => both((s) => { for (const d of [3.9, 17.35]) crownPane(m, b, X, s, "roofRib", [at(d), at(d) + 0.06], [0, 0.985], 0.012); }));
    m.scope("flank hatch", () => both((s) => {
      // the yellow cover of the cab's air duct, leaning across the shoulder
      const edge = (d: number): Pt[] => [[3.53, d + 0.24], [3.82, d + 0.13], [4.03, d]];
      lay(m, b, X, s, "seam", { front: edge(at(3.1)), rear: edge(at(3.84)) }, 0.005);
      lay(m, b, X, s, rebuilt ? "ventY" : "hatchDark", { front: edge(at(3.1) + 0.03).map(([y, d], i): Pt => [i === 0 ? y + 0.02 : i === 2 ? y - 0.02 : y, d]), rear: edge(at(3.84) - 0.03).map(([y, d], i): Pt => [i === 0 ? y + 0.02 : i === 2 ? y - 0.02 : y, d]) }, 0.009);
      for (const y of [3.56, 3.97]) lay(m, b, X, s, "frame", quad(at(3.1) + (y < 3.7 ? 0.4 : 0.2), at(3.1) + (y < 3.7 ? 0.62 : 0.42), y, y + 0.03), 0.013);
    }));
    return;
  }
  m.scope("intakes", () => { if (end) hoods(at(4.05)); else { hoods(1.0); hoods(2.35); } hoods(L - 1.75); hoods(L - 3.1); });
  m.scope("hatches", () => both((s) => { for (const d of end ? [at(2.72), L - 2.3] : [1.35, L - 2.3]) hatch(d, s); }));
}

// ---------------------------------------------------------------------------
// under the floor

export function underfloor(m: MeshBuilder, X: At, car: Car): void {
  const p = car === "coach" ? mid : at, L = car === "mBk" ? MBK_L : car === "ABvk" ? ABVK_L : COACH_L;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  // the headstock over the joint
  // the gangway's door in the end wall
  cube("endDoor", L - 0.01, L + 0.015, 1.2, 3.1, -0.49, 0.49);
  if (car === "coach") cube("endDoor", -0.015, 0.01, 1.2, 3.1, -0.49, 0.49);
  cube("underframe", L - 0.5, L - 0.03, 0.66, FLOOR + 0.005, -1.1, 1.1);
  if (car === "coach") cube("underframe", 0.03, 0.5, 0.66, FLOOR + 0.005, -1.1, 1.1);
  if (car !== "mBk") return;
  // the converters and the compressor between the mBk's bogies, lids on their sides
  for (const [i, [d0, d1]] of ([[5.25, 8.45], [12.65, 15.8]] as const).entries()) m.scope(`case ${i + 1}`, () => {
    cube("case", p(d0), p(d1), 0.36, FLOOR - 0.01, -1.22, 1.22);
    for (const s of [1, -1]) {
      cube("caseLight", p(d0 + 0.3), p(d0 + 1.75), 0.44, 0.84, ...side(s, 1.215, 1.24));
      cube("caseDark", p(d0 + 1.95), p(d1 - 0.1), 0.42, 0.86, ...side(s, 1.215, 1.232));
      cube("caseDark", p(d0 - 0.02), p(d1 + 0.02), 0.34, 0.375, ...side(s, 1.05, 1.235));
    }
  });
}

export const WHEEL_R = 0.46;
const SIDES = 16;
/** The wheels stand on a flat of their sixteen sides. */
const AY = WHEEL_R * Math.cos(Math.PI / SIDES);

/** A bogie: the wheels in an outside frame, coil springs over the axle boxes, the air spring and its damper, the brake rigging hanging between the axles. */
export function bogie(m: MeshBuilder, xc: number, base: number, motors: boolean): void {
  const h = base / 2;
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * h, axle = ngon(8, 0.085, 0, x, AY);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "wheelRim", "z", ngon(SIDES, WHEEL_R, Math.PI / SIDES, x, AY), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, WHEEL_R * 0.8, 0, x, AY), side(s, 0.8, 0.816));
    }
  });
  const beam: ReadonlyArray<readonly [number, number]> = [[0, 0.66], [0.5, 0.66], [h - 0.42, 0.78], [h + 0.34, 0.78], [h + 0.4, 0.68], [h - 0.3, 0.62], [0.52, 0.42], [0, 0.42]];
  m.scope("frame", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const ax = xc + k * h, half = beam.map((q): [number, number] => [xc + k * q[0], q[1]]);
      extrude(m, "bogie", "z", k < 0 ? half : half.map((_, i): [number, number] => half[half.length - 1 - i]!), side(s, 0.86, 1.0));
      m.scope("axle box", () => {
        extrude(m, "bogieDust", "z", ngon(10, 0.19, 0, ax, AY), side(s, 0.84, 1.12));
        extrude(m, "bogie", "z", ngon(8, 0.12, 0, ax, AY), side(s, 1.12, 1.15));
        // the two coils beside the box on its arms, up into the frame
        for (const t of [-0.27, 0.27]) m.prism("bogieDark", ngon(8, 0.085, 0, ax + t, s * 0.96), AY - 0.02, 0.7, false);
        block(m, "bogieDust", ax - 0.37, ax + 0.37, AY - 0.08, AY - 0.015, ...side(s, 0.88, 1.06));
      });
      m.scope("brake", () => {
        block(m, "bogieDark", ax - k * 0.62 - 0.08, ax - k * 0.62 + 0.08, 0.25, 0.6, ...side(s, 0.55, 0.84));
        m.rod("bogieDust", [ax - k * 0.58, 0.6, s * 1.06], [ax - k * 0.5, 0.24, s * 1.06], 0.028, 5);
      });
    }
    for (const s of [-1, 1]) m.scope("bolster", () => {
      block(m, "bogieDust", xc - 0.44, xc + 0.44, 0.27, 0.42, ...side(s, 0.9, 1.14));
      block(m, "bogie", xc - 0.5, xc + 0.5, 0.42, 0.47, ...side(s, 0.88, 1.16));
      m.prism("rubber", ngon(10, 0.24, 0, xc, s * 1.0), 0.47, FLOOR - 0.005, false);
      m.rod("damper", [xc + 0.5, 0.4, s * 1.17], [xc + 0.28, 0.8, s * 1.17], 0.035, 6);
    });
    block(m, "bogieDark", xc - 0.55, xc + 0.55, 0.34, 0.68, -0.865, 0.865);
    for (const k of [-1, 1]) block(m, "bogieDark", xc + k * (h + 0.34) - 0.05, xc + k * (h + 0.34) + 0.05, 0.65, 0.76, -0.865, 0.865);
    if (!motors) for (const k of [-1, 1]) for (const z of [-0.35, 0.35]) { const c = ngon(12, 0.3, 0, xc + k * h, AY); m.sweep("wheel", "z", c, z - 0.04, c, z + 0.04); }
  });
  if (motors) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.27, 0, xc + k * (h - 0.38), 0.48); m.sweep("bogieDark", "z", c, -0.52, c, 0.52); } });
}
