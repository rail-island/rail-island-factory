// The OBB double-deck cars behind the cab (atCityShuttleNose.ts): the layout of both decks, the paint of
// the two liveries, upper windows following the roof's curve, lockers and intakes, lettering, the roof's
// ribs and lids, the black underframe, the end walls and the bogies. The driving trailer is measured with
// the cameras of its nose, the coach on its own at Moedling (photo-wiesel-5914.jpg) and on 26-33 203
// (docs/models/austria-units.md). d runs from the car's leading buffers' faces, heights above the rail.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { endDiaphragm } from "./carbodyKit.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { areaOf, cutCell, fit, line, rect, rounded, type Field, type Fitted } from "./atWestbahnKissPaint.ts";
import { EDGE, FOLD, HEM, JOIN, SECTION, type Paint } from "./atCityShuttleNose.ts";
import { cityShuttleName, obbLogo, WEASEL, wieselName, word, wordLength } from "./atCityShuttleText.ts";

type At = (d: number) => number;
export type Kind = "drivingTrailer" | "coach";

// ---------------------------------------------------------------------------
// the layout: both cars are built round the middle of their well

/** Lengths over the buffers (published); the middle of the well between the doors, d; the bogies' middles. */
export const LENGTH: Record<Kind, number> = { drivingTrailer: 27.1, coach: 26.8 };
export const MIDDLE: Record<Kind, number> = { drivingTrailer: 13.79, coach: 13.4 };
export const BOGIES: Record<Kind, Pt> = { drivingTrailer: [3.81, 23.81], coach: [3.4, 23.4] };
export const BOGIE = { half: 1.25, r: 0.46 } as const;
/** The coupling gap between the body's inner end and the buffers' faces. */
export const GAP = 0.25;
/** The doors, either side of the middle: 5.53 to 7.25 m out; their sill and head. */
const DOOR: Pt = [5.53, 7.25];
export const DOOR_Y: Pt = [0.63, 2.73];
/** The windows' heights: lower deck, upper deck, the level over the bogies. */
export const LOWER_Y: Pt = [1.16, 1.96];
export const UPPER_Y: Pt = [3.28, 4.035];
export const MID_Y: Pt = [2.07, 2.88];
/** Six windows below and eight above, pitch and half width; what stands beyond the doors, distances from the middle. */
const LOWER = { n: 6, pitch: 1.79, half: 0.69 } as const;
const UPPER = { n: 8, pitch: 1.815, half: 0.655 } as const;
const END_UPPER: Pt = [9.07, 9.97];
/** The level over the bogies: two narrow windows at the driving trailer's rear and the coach's, a narrow and a wide one at the coach's front. */
const END_NARROW: readonly Pt[] = [[9.0, 9.96], [10.54, 11.49]];
const END_WIDE: readonly Pt[] = [[9.0, 9.97], [10.22, 11.62]];
/** The driving trailer's one window at that level behind the cab, d. */
const CAB_SALOON: Pt = [3.8, 4.81];

const row = (n: number, pitch: number, half: number, m: number): Pt[] => Array.from({ length: n }, (_, k): Pt => { const c = m + (k - (n - 1) / 2) * pitch; return [c - half, c + half]; });
export const doorsOf = (kind: Kind): Pt[] => { const m = MIDDLE[kind]; return [[m - DOOR[1], m - DOOR[0]], [m + DOOR[0], m + DOOR[1]]]; };
/** The driving trailer's third and fourth lower windows are plated over in the CityShuttle livery (86-33 102 and 033). */
export const lowerOf = (kind: Kind, paint: Paint): Pt[] => row(LOWER.n, LOWER.pitch, LOWER.half, MIDDLE[kind]).filter((_, i) => paint === "cityjet" || kind === "coach" || i < 2 || i > 3);
const blanked = (kind: Kind, paint: Paint): Pt[] => (paint === "cityShuttle" && kind === "drivingTrailer" ? row(LOWER.n, LOWER.pitch, LOWER.half, MIDDLE[kind]).slice(2, 4) : []);
export const upperOf = (kind: Kind): Pt[] => {
  const m = MIDDLE[kind], main = row(UPPER.n, UPPER.pitch, UPPER.half, m + 0.03);
  return [...(kind === "coach" ? [[m - END_UPPER[1], m - END_UPPER[0]] as Pt] : []), ...main, [m + END_UPPER[0], m + END_UPPER[1]]];
};
export const midOf = (kind: Kind): Pt[] => {
  const m = MIDDLE[kind];
  const front: Pt[] = kind === "coach" ? END_WIDE.map(([a, b]): Pt => [m - b, m - a]).reverse() : [CAB_SALOON];
  return [...front, ...END_NARROW.map(([a, b]): Pt => [m + a, m + b])];
};
/** The hem: the well's foot, the ramps up over the bogies, [d, y]. */
export const WELL = 0.62;
export const hemOf = (kind: Kind): Pt[] => { const m = MIDDLE[kind]; return [[0, HEM], [m - 8.83, HEM], [m - 8.06, WELL], [m + 8.06, WELL], [m + 8.83, HEM], [LENGTH[kind], HEM]]; };

// ---------------------------------------------------------------------------
// painting the side

/** The side's half width by height, down to the hem. */
const SIDE: readonly Pt[] = [[WELL, 1.4], ...SECTION.slice(0, -1), [4.632, 0.01]];
const facing = (i: number): Pt => { const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** The offset at fold i that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
const zAt = (y: number): number => edgeAt(SIDE, y);

/** Fields laid `proud` off side s between two heights, cut where the side folds; what no field covers is the body's own paint. */
function lay(m: MeshBuilder, X: At, s: number, fields: readonly Fitted[], d0: number, d1: number, foot: number, top: number, proud: number): void {
  const found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    if (y0 >= top - 1e-9 || y1 <= foot + 1e-9) continue;
    const n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    cutCell(rect(d0, d1, Math.max(foot, y0), Math.min(top, y1)), fields, "", (mat, poly) => {
      if (mat === "") return;
      const list = found.get(mat) ?? [];
      for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
      found.set(mat, list);
    });
  }
  for (const [mat, list] of found) for (let i = 0; i < list.length; i += 3) m.facets(mat, [list[i]!, list[i + 1]!, list[i + 2]!], [0, 0.5, s]);
}
const one = (mat: string, ...parts: Pt[][]): Field => ({ mat, parts });

/** The CityShuttle's slanting edge between grey and red, distances from the middle toward the rear, [d, y]. */
const SLANT: Record<Kind, readonly Pt[]> = {
  drivingTrailer: [[-1.72, EDGE], [-0.86, 3.25], [2.04, WELL]],
  coach: [[-2.13, EDGE], [-1.02, 3.25], [2.07, WELL]],
};
/** The top of the cityjet's red, [d, y]: rising behind the cab, level along the train. */
const RED_TOP: readonly Pt[] = [[JOIN, 2.325], [6.5, 2.43], [19.0, 2.48], [27.1, 2.48]];
/** The kit's own red reaches this high on a cityjet car; the rest of the rising edge is laid over the white. */
export const RED_BASE: Record<Kind, number> = { drivingTrailer: 2.325, coach: 2.48 };

function paintSide(m: MeshBuilder, X: At, s: number, kind: Kind, paint: Paint): void {
  const mid = MIDDLE[kind], rear = LENGTH[kind] - GAP - 0.001, [front, back] = doorsOf(kind), hem = hemOf(kind);
  if (paint === "cityShuttle") {
    const at = SLANT[kind].map(([d, y]): Pt => [mid + d, y]), [t, k, b] = [at[0]!, at[1]!, at[2]!];
    const [h0, h1] = [hem[3]!, hem[4]!], door = rect(back![0] - 0.003, back![1] + 0.003, 0, DOOR_Y[1] + 0.003);
    const red = one("red", [k, [rear, 3.25], [rear, EDGE], t], [b, [h0[0], WELL], [h0[0], 3.25], k], [[h0[0], WELL], [h1[0], HEM], [h1[0], 3.25], [h0[0], 3.25]], rect(h1[0], rear, HEM, 3.25));
    m.scope("side paint", () => lay(m, X, s, fit([one("", door), red]), Math.min(t[0], k[0]), rear, WELL, EDGE, 0.003));
    return;
  }
  const low = lowerOf(kind, paint), up = upperOf(kind).slice(kind === "coach" ? 1 : 0, kind === "coach" ? 9 : 8);
  m.scope("side paint", () => {
    // the black window bands, rounded at their ends
    lay(m, X, s, fit([one("band", rounded(up[0]![0] - 0.06, up[7]![1] + 0.06, UPPER_Y[0] - 0.02, UPPER_Y[1] + 0.01, 0.09))]), up[0]![0] - 0.06, up[7]![1] + 0.06, UPPER_Y[0] - 0.02, EDGE, 0.003);
    lay(m, X, s, fit([one("band", rounded(low[0]![0] - 0.05, low[5]![1] + 0.05, LOWER_Y[0] - 0.03, LOWER_Y[1] + 0.03, 0.07))]), low[0]![0] - 0.05, low[5]![1] + 0.05, LOWER_Y[0] - 0.03, 2.1, 0.003);
    if (kind === "drivingTrailer") {
      const wedge: Pt[] = [[JOIN, RED_BASE.drivingTrailer], [rear, RED_BASE.drivingTrailer], [rear, 2.48], [RED_TOP[2]![0], 2.48], RED_TOP[1]!];
      lay(m, X, s, fit([one("", rect(front![0] - 0.003, front![1] + 0.003, 0, 2.733), rect(back![0] - 0.003, back![1] + 0.003, 0, 2.733)), one("red", wedge)]), JOIN, rear, RED_BASE.drivingTrailer, 2.5, 0.003);
    }
  });
}

/** The upper deck's windows, bent with the side. */
function upperWindows(m: MeshBuilder, X: At, s: number, kind: Kind, paint: Paint): void {
  m.scope("upper windows", () => upperOf(kind).forEach(([a, b], i) => {
    const banded = paint === "cityjet" && i >= (kind === "coach" ? 1 : 0) && i < (kind === "coach" ? 9 : 8);
    const f: Field[] = [one("glass", rounded(a + 0.02, b - 0.02, UPPER_Y[0] + 0.02, UPPER_Y[1] - 0.02, 0.08))];
    if (!banded) f.push(one("rubber", rounded(a - 0.02, b + 0.02, UPPER_Y[0] - 0.02, UPPER_Y[1] + 0.02, 0.1)));
    m.scope(`window ${i + 1}`, () => lay(m, X, s, fit(f), a - 0.02, b + 0.02, UPPER_Y[0] - 0.02, UPPER_Y[1] + 0.02, 0.0065));
  }));
}

/** Hatches, lockers, intakes, joints and rails on side s. */
function marks(m: MeshBuilder, X: At, s: number, kind: Kind, paint: Paint): void {
  const mid = MIDDLE[kind], L = LENGTH[kind], dt = kind === "drivingTrailer", red = paint === "cityShuttle";
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const put = (d0: number, d1: number, y0: number, y1: number, proud: number, ...f: Field[]): void => lay(m, X, s, fit(f), d0, d1, y0, y1, proud);
  const outline = (d0: number, d1: number, y0: number, y1: number, r: number, w: number): Pt[][] => { const p = r > 0 ? rounded(d0, d1, y0, y1, r) : rect(d0, d1, y0, y1); return line([...p, p[0]!], w); };
  m.scope("joints", () => {
    const [a, b] = [dt ? JOIN : GAP + 0.01, L - GAP - 0.01];
    // the fold over the bogies' hem, slanting down to the well's foot, and the roof's edge
    const fold = (p: Pt, q: Pt): Field => one("seam", ...line([p, q], 0.012));
    put(a, b, WELL, 1.3, 0.0055, fold([a, FOLD], [mid - 8.38, FOLD]), fold([mid - 8.38, FOLD], [mid - 7.62, WELL]), fold([mid + 8.38, FOLD], [b, FOLD]), fold([mid + 8.38, FOLD], [mid + 7.62, WELL]));
    put(a, b, 3.82, EDGE, 0.0055, one("seam", rect(a, b, EDGE - 0.014, EDGE)));
  });
  m.scope("door rails", () => {
    for (const [a, b] of doorsOf(kind)) {
      block(m, paint === "cityjet" ? "band" : "seam", ...span(a - 0.18, b + 0.18), 2.76, 2.79, ...side(s, 1.39, 1.43));
      block(m, paint === "cityjet" ? "cockYellow" : "steel", ...span(a + 0.03, b - 0.03), 0.555, 0.6, ...side(s, 1.3, 1.47));
    }
  });
  m.scope("panels", () => {
    for (const [a, b] of blanked(kind, paint)) put(a, b, 1.1, 2.0, 0.0055, one("seam", ...outline(a + 0.02, b - 0.02, LOWER_Y[0], LOWER_Y[1], 0.1, 0.018)));
    // the small display beside each door's outer edge, the blue strips between the lower windows
    for (const c of [-8.27, 8.3]) put(mid + c - 0.18, mid + c + 0.18, 2.55, 2.74, 0.0075, one("slot", rect(mid + c - 0.15, mid + c + 0.15, 2.58, 2.71)), one("grilleG", rect(mid + c - 0.18, mid + c + 0.18, 2.55, 2.74)));
    if (red) for (const k of [-2, 2]) put(mid + k * LOWER.pitch - 0.06, mid + k * LOWER.pitch + 0.06, 1.25, 1.9, 0.0055, one("blue", rect(mid + k * LOWER.pitch - 0.045, mid + k * LOWER.pitch + 0.045, 1.27, 1.87)));
    if (dt) {
      put(4.08, 4.54, 1.65, 1.9, 0.0055, one("seam", ...outline(4.1, 4.52, 1.67, 1.88, 0, 0.012)));
      // the riveted cover over the cab, in the roof's curve
      put(2.42 + 1.34, 4.6, 3.6, 4.1, 0.0055, one("seam", ...outline(3.8, 4.55, 3.64, 4.05, 0, 0.014)));
    }
  });
  m.scope("lockers", () => {
    for (const w of dt ? [1] : [1, -1]) {
      const at = (q: number): number => mid + w * q, box = (a: number, b: number): Pt => (w > 0 ? [at(a), at(b)] : [at(b), at(a)]);
      const ground = red ? (w > 0 ? "red" : "body") : "body";
      // the tall locker by the car's end in two doors of louvres, the dark intake over it, the wide one in the roof's curve
      const [a, b] = box(11.94, 12.8), dark = red ? (w > 0 ? "redDeep" : "lockerG") : "lockerG", top = paint === "cityjet" ? 2.45 : 0;
      const bars = (p: number, q: number, n: number, y0: number, y1: number): Pt[][] => Array.from({ length: n }, (_, k): Pt[] => { const c = p + ((q - p) * (k + 0.5)) / n; return rect(c - 0.013, c + 0.013, y0, y1); });
      // on a cityjet car the locker's lower doors and the foot of the upper ones lie in the red
      const fields: Array<[number, number]> = [[2.94, 3.125], [2.47, 2.92], [2.3, 2.45], [2.01, 2.21], [1.55, 1.995], [1.365, 1.53]];
      const slats = (low: boolean): Pt[][] => fields.filter((f) => f[1] <= top === low).flatMap((f) => bars(a + 0.11, b - 0.11, 8, f[0], f[1]));
      put(a - 0.01, b + 0.01, 1.24, 3.24, 0.006, one(dark, ...slats(false)), one("redDeep", ...slats(true)), one("seam", ...outline(a, b, 1.25, 3.225, 0, 0.014), rect(a, b, 2.25, 2.262)));
      const [c, d] = box(12.03, 12.74);
      put(c, d, 3.25, 3.6, 0.006, one(ground === "red" ? "redDeep" : "grilleG", ...bars(c + 0.02, d - 0.02, 7, 3.29, 3.57), rect(c, d, 3.424, 3.436)), one("slot", rect(c, d, 3.27, 3.59)));
      const [p, q] = box(10.68, 11.68);
      put(p - 0.01, q + 0.01, 3.6, 4.06, 0.0055, one("seam", ...outline(p, q, 3.61, 4.04, 0, 0.014)), one(dark, ...bars(p + 0.05, q - 0.05, 11, 3.66, 3.99)));
      // the white board and the step at the corner
      block(m, "white", ...span(at(12.55), at(12.67)), 0.78, 1.015, ...side(s, 1.34, 1.38));
      block(m, "underLid", ...span(at(12.35), at(12.8)), 0.68, 0.72, ...side(s, 1.16, 1.42));
      block(m, "underLid", ...span(at(12.5), at(12.54)), 0.72, 1.016, ...side(s, 1.3, 1.36));
    }
  });
}

/** What is written on side s. */
function lettering(m: MeshBuilder, X: At, s: number, kind: Kind, paint: Paint, number: string): void {
  const mid = MIDDLE[kind], dt = kind === "drivingTrailer", dir = -Math.sign(X(0) - X(1)) * s;
  // u to the reader's right from `left`, the end of the span [a, b] on the reader's left
  const write = (mat: string, tris: readonly Pt[], a: number, b: number, y: number, proud: number): void => {
    const from = dir > 0 ? a : b;
    m.facets(mat, tris.map(([u, v]): Vec3 => [X(from + dir * u), y + v, s * (zAt(y + v) + proud)]), [0, 0, s]);
  };
  m.scope("lettering", () => {
    if (paint === "cityShuttle") {
      write("white", cityShuttleName(), mid + 8.98, mid + 11.5, 1.4, 0.0075);
      if (dt) write("red", obbLogo(0.48), mid - 3.31, mid - 1.87, 2.38, 0.0055);
      else {
        write("ink", wieselName(), mid - 1.63, mid - 0.22, 2.06, 0.0055);
        // the picture runs toward the front on both sides
        const top = 3.12, at = (q: Pt): Pt => [mid - q[0], q[1]];
        m.scope("weasel", () => lay(m, X, s, fit(WEASEL.map((f): Field => ({ mat: f.mat, parts: f.parts.map((p) => p.map(at)) }))), mid - 4.5, mid - 1.9, 1.98, top, 0.0055));
      }
      // the running number at the red's foot, ahead of the rear door
      const text = `A-OBB 50 81 ${number}`, w = 0.05, gap = 0.016, len = strokeWidth(text, w, gap);
      write("white", strokeText(text, 0, 0, 0.09, w, gap, false, 0.013), mid + 5.2 - len, mid + 5.2, 0.78, 0.0065);
      return;
    }
    // the name in outline letters toward the train's rear, the operator's mark ahead of the first window band
    const h = 0.4, w = 0.36, gap = 0.04, len = wordLength("cityjet", w, gap) + 0.1;
    for (const [mat, st, p] of [["ink", 0.1, 0.0055], ["white", 0.062, 0.0075]] as Array<[string, number, number]>) write(mat, word("cityjet", h, w, gap, st, 0.18), mid + 0.55, mid + 0.55 + len, 2.7, p);
    if (dt) {
      write("red", obbLogo(0.255), 3.8, 4.57, 3.0, 0.0055);
      write("white", strokeText("VOR", 0, 0, 0.12, 0.1, 0.03, false, 0.024), 4.2, 4.56, 1.31, 0.0055);
      write("white", strokeText(number, 0, 0, 0.09, 0.05, 0.016, false, 0.013), mid + 4.4, mid + 5.1, 0.78, 0.0055);
    } else write("red", obbLogo(0.255), mid - 8.7, mid - 7.93, 3.0, 0.0055);
  });
}

/** The roof: fine ribs along it, the pale lids at the high roof's ends, the vents. */
function roof(m: MeshBuilder, X: At, kind: Kind): void {
  const mid = MIDDLE[kind], dt = kind === "drivingTrailer", [a, b] = [dt ? JOIN : GAP + 0.02, LENGTH[kind] - GAP - 0.02];
  m.scope("roof", () => {
    for (const s of [1, -1]) {
      lay(m, X, s, fit([
        one("roofLid", ...(dt ? [-9.8, 10.7] : [-11.7, 10.7]).map((q) => rect(mid + q, mid + q + 1.0, 4.16, 4.27))),
        one("roofRib", ...[4.2, 4.34, 4.46, 4.545].map((y) => rect(a, b, y - 0.007, y + 0.007))),
      ]), a, b, EDGE, 4.6, 0.003);
      for (const q of [-7.2, -2.4, 2.4, 7.2]) block(m, "roofRib", Math.min(X(mid + q), X(mid + q + 0.5)), Math.max(X(mid + q), X(mid + q + 0.5)), 4.55, 4.625, ...side(s, 0.24, 0.4));
    }
    for (const q of [-9.0, 0, 9.0]) block(m, "roofRib", Math.min(X(mid + q), X(mid + q + 0.02)), Math.max(X(mid + q), X(mid + q + 0.02)), 4.6, 4.639, -0.2, 0.2);
  });
}

/** The black trough under the well with its lids, the keel over each bogie. */
function underframe(m: MeshBuilder, X: At, kind: Kind): void {
  const mid = MIDDLE[kind], span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], top = WELL - 0.004;
  m.scope("underframe", () => {
    const sec: Ring = [[-1.2, 0.22], [1.2, 0.22], [1.32, 0.3], [1.34, top], [-1.34, top], [-1.32, 0.3]], [x0, x1] = span(mid - 8.02, mid + 8.02);
    m.sweep("under", "x", sec, x0, sec, x1);
    const n = 9, w = 16 / n;
    for (const s of [1, -1]) for (let i = 0; i < n; i++) block(m, "underLid", ...span(mid - 8 + i * w + 0.05, mid - 8 + (i + 1) * w - 0.05), 0.33, 0.53, ...side(s, 1.315, 1.342));
    BOGIES[kind].forEach((t, k) => {
      const nose = kind === "drivingTrailer" && k === 0;
      block(m, "under", ...span(nose ? 1.55 : k ? mid + 8.6 : GAP + 0.03, k ? LENGTH[kind] - GAP - 0.03 : mid - 8.6), 0.95, HEM - 0.004, -1.32, 1.32);
      // the dampers' brackets hang from the body beside the bogie
      for (const s of [1, -1]) for (const [q, len] of [[-0.62, 0.32], [0.62, 0.32]] as Pt[]) block(m, "beamG", ...span(t + q - 0.14, t + q + 0.14), 0.949 - len, 0.949, ...side(s, 1.2, 1.3));
    });
  });
}

/** An inner end: the wall's plates, the gangway's rubber and door, the lamps beside it. */
function endWall(m: MeshBuilder, x: number, e: number, open: boolean): void {
  const panel = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => {
    const p = x + e * proud;
    m.facets(mat, [[p, y0, z0], [p, y0, z1], [p, y1, z1], [p, y0, z0], [p, y1, z1], [p, y1, z0]], [e, 0, 0]);
  };
  m.scope("end wall", () => {
    panel("endG", -1.34, 1.34, HEM + 0.02, 3.3, 0.004);
    const dome: Pt[] = [[-1.34, 3.3], [-1.3, 3.65], [-1.16, 4.03], [-0.92, 4.25], [-0.5, 4.49], [0, 4.58], [0.5, 4.49], [0.92, 4.25], [1.16, 4.03], [1.3, 3.65], [1.34, 3.3]];
    m.facets("endG", dome.slice(1, -1).flatMap((q, i) => [dome[0]!, q, dome[i + 2]!]).map(([z, y]): Vec3 => [x + e * 0.004, y, z]), [e, 0, 0]);
    panel("lockerG", -0.48, 0.48, 1.08, 3.05, 0.009);
    panel("glass", -0.24, 0.24, 1.95, 2.85, 0.013);
    for (const z of [-1.1, 1.1]) { panel("lampPlate", z - 0.1, z + 0.1, 1.42, 1.78, 0.009); panel("cockRed", z - 0.06, z + 0.06, 1.47, 1.58, 0.012); panel("white", z - 0.06, z + 0.06, 1.63, 1.74, 0.012); }
    if (open) {
      endDiaphragm(m, e, x, 1.06, 3.2, 0.5);
      for (const z of [-1.24, 1.24]) m.rod("steel", [x + e * 0.06, 1.3, z], [x + e * 0.06, 2.3, z], 0.014, 5);
      for (const z of [-1.24, 1.24]) for (const y of [1.3, 2.3]) m.rod("steel", [x, y, z], [x + e * 0.06, y, z], 0.012, 4);
    }
  });
}

/** Everything the bodies carry besides the kit's own. X takes d behind the car's leading buffers; `open` the inner ends without a neighbour. */
export function carFittings(m: MeshBuilder, X: At, kind: Kind, paint: Paint, number: string, open: { front: boolean; rear: boolean }): void {
  for (const s of [1, -1]) {
    paintSide(m, X, s, kind, paint);
    upperWindows(m, X, s, kind, paint);
    marks(m, X, s, kind, paint);
    lettering(m, X, s, kind, paint, number);
  }
  const e = Math.sign(X(0) - X(1));
  endWall(m, X(LENGTH[kind] - GAP), -e, open.rear);
  if (kind === "coach") endWall(m, X(GAP), e, open.front);
  roof(m, X, kind);
  underframe(m, X, kind);
}

// ---------------------------------------------------------------------------
// the bogie (86-33 102 at Meidling, 033 at Krems): a frame dipping between the axles under a big air
// spring, axle boxes on trailing arms with an upright damper over each, brake units inside

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 16, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelG", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + x, y]);
      const top: Pt[] = [[-half - 0.46, 0.8], [-half - 0.2, 0.86], [-0.95, 0.84], [-0.6, 0.63], [0.6, 0.63], [0.95, 0.84], [half + 0.2, 0.86], [half + 0.46, 0.8]];
      const low: Pt[] = [[-half - 0.46, 0.62], [-half - 0.2, 0.68], [-1.0, 0.64], [-0.68, 0.36], [0.68, 0.36], [1.0, 0.64], [half + 0.2, 0.68], [half + 0.46, 0.62]];
      plate(m, "bogieFrame", at(top), at(low), ...side(s, 0.88, 1.12));
      for (const w of [-1, 1]) {
        const x = xc + w * half;
        m.scope("axle box", () => {
          extrude(m, "boxLid", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.86, 1.16));
          extrude(m, "bogieFrame", "z", ngon(8, 0.1, Math.PI / 8, x, ay), side(s, 1.16, 1.2));
          // the trailing arm in to the frame's bend, the coil spring over the box
          plate(m, "boxLid", at(w > 0 ? [[0.72, 0.6], [half, 0.62]] : [[-half, 0.62], [-0.72, 0.6]]), at(w > 0 ? [[0.72, 0.44], [half, 0.4]] : [[-half, 0.4], [-0.72, 0.44]]), ...side(s, 1.0, 1.15));
          m.prism("springG", ngon(10, 0.12, 0, x, s * 1.0), 0.61, 0.7);
          // the damper from the box's lug up to the body
          m.rod("boxLid", [x + w * 0.26, 0.5, s * 1.18], [x + w * 0.26, 0.74, s * 1.18], 0.045, 8);
          m.rod("steel", [x + w * 0.26, 0.74, s * 1.18], [x + w * 0.26, 0.94, s * 1.18], 0.025, 6);
          block(m, "boxLid", Math.min(x + w * 0.08, x + w * 0.31), Math.max(x + w * 0.08, x + w * 0.31), 0.45, 0.52, ...side(s, 1.05, 1.22));
        });
        // guard iron toward the end, the brake unit inside the wheel
        block(m, "bogieFrame", Math.min(x + w * 0.4, x + w * 0.46), Math.max(x + w * 0.4, x + w * 0.46), 0.2, 0.66, ...side(s, 0.92, 1.04));
        block(m, "boxLid", Math.min(x - w * 0.62, x - w * 0.49), Math.max(x - w * 0.62, x - w * 0.49), 0.38, 0.62, ...side(s, 0.66, 0.875));
      }
      m.scope("air spring", () => {
        m.prism("airSpring", ngon(14, 0.3, 0, xc, s * 0.98), 0.632, 0.72);
        m.cap("airSpring", ngon(14, 0.3, 0, xc, s * 0.98), 0.632, false);
        m.loft("airSpring", ngon(14, 0.27, 0, xc, s * 0.98), 0.71, ngon(14, 0.31, 0, xc, s * 0.98), 0.85, false);
        m.loft("airSpring", ngon(14, 0.31, 0, xc, s * 0.98), 0.85, ngon(14, 0.27, 0, xc, s * 0.98), 0.945, true);
        // the link and the damper across the dip
        block(m, "boxLid", xc + 0.4, xc + 0.5, 0.3, 0.72, ...side(s, 1.13, 1.22));
        m.rod("boxLid", [xc - 0.55, 0.5, s * 1.2], [xc + 0.1, 0.5, s * 1.2], 0.045, 8);
        m.rod("steel", [xc + 0.1, 0.5, s * 1.2], [xc + 0.44, 0.5, s * 1.2], 0.026, 6);
        block(m, "boxLid", xc - 0.6, xc - 0.5, 0.42, 0.58, ...side(s, 1.1, 1.25));
      });
    }
    // the two cross beams, the middle pivot between them
    for (const x of [-0.34, 0.34]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.37, 0.625, -0.9, 0.9);
    block(m, "bogieFrame", xc - 0.2, xc + 0.2, 0.42, 0.94, -0.16, 0.16);
    for (const w of [-1, 1]) block(m, "bogieFrame", Math.min(xc + w * 1.6, xc + w * 1.7), Math.max(xc + w * 1.6, xc + w * 1.7), 0.64, 0.78, -0.89, 0.89);
  });
}
