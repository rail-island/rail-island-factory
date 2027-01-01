// The three cars of the OBB 4010 behind their faces (atObb4010.ts, atObb4010Nose.ts). Two states of
// the same bodies: as delivered (blue and ivory: the cab door behind the glazed corner window with
// its two long rails, light metal grilles and sash windows in turn on the power car, the guard's
// door at its inner end, a folding door with an outside step on the cars) and rebuilt (red and grey:
// the corner window and cab door closed, four dark grilles, one new door with rails and a ladder on
// the right side only, plug doors reaching down to a low grey step). Also the power car's roof with
// the resistors in two open hoods along its edges, the underframes and both bogies.
//
// Measured with the solved cameras of atObb4010Nose.ts (d behind the buffer faces or, on the 7010,
// behind its front coupling plane): windows 1.87 - 2.92 m, sash bar 2.41; power car grilles from 2.77,
// 5.16, 9.94 and 12.34 m, 1.34 m wide, the window between from 7.55; 6010 seven windows at 2.435 m;
// 7010 ten at 2.11 m; roof hoods 2.23 - 8.6 m, 3.70 - 4.05 m high, 0.94 m from the centre line;
// bogies 8.6 m apart on the power car (painted on its side).

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { sideLettering, sidePanel } from "./sliceBody.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { roundedOutline } from "./usTransit.ts";
import { openable, plugMove } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { BLUE, CROWN, CURVES, EAVE, FOOT, GREY, GUTTER, JOIN, LINE, PFLATSCH, W, WHITE } from "./atObb4010Nose.ts";

/** Lengths over buffers and couplers, and the half gap between two bodies. */
export const POWER_LENGTH = 16.82;
export const MIDDLE_LENGTH = 26.4;
export const TRAILER_LENGTH = 26.7;
const GAP = 0.25;
/** The three cars; d on the two with a cab counts from the buffer faces, on the 7010 from its front coupling plane. */
export type Kind = "power" | "driving" | "middle";
const START: Record<Kind, number> = { power: JOIN, driving: JOIN, middle: GAP };
const END: Record<Kind, number> = { power: POWER_LENGTH - GAP, driving: TRAILER_LENGTH - GAP, middle: MIDDLE_LENGTH - GAP };

/** The lofted body ends at the floor; the sides below it are hung plates. */
export const FLOOR = 1.07;
const LIP = 1.09;
export const WIN: Pt = [1.87, 2.92];
const SASH = 2.41;
const HEAD = 3.12;
const STEP = 0.52;
/** The power car's own doors: the rebuilt side door stands high over its ladder, the guard's door of the delivery state low. */
export const DOOR: Pt = [LIP, HEAD];
export const DOOR_RED: Pt = [1.39, 3.13];
export const DOOR_BLUE: Pt = [1.25, HEAD];

const GRILLES: readonly Pt[] = [[2.77, 4.12], [5.16, 6.5], [9.94, 11.3], [12.34, 13.67]];
const GUARD: Pt = [14.56, 15.14];
const DRIVING_WINDOWS: readonly Pt[] = [[3.0, 3.85], ...[0, 1, 2, 3, 4, 5, 6].map((i): Pt => [8.28 + i * 2.435, 9.53 + i * 2.435]), [24.9, 25.6]];
const MIDDLE_WINDOWS: readonly Pt[] = [[2.34, 3.08], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i): Pt => [3.87 + i * 2.11, 5.15 + i * 2.11]), [24.85, 25.6]];
/** Every car's one door a side; the trailers' narrow slatted pane. */
const DOORS: { powerRed: Pt; powerBlue: Pt; driving: Pt; middle: Pt } = { powerRed: [6.68, 7.42], powerBlue: [14.29, 15.44], driving: [6.52, 7.47], middle: [0.62, 1.77] };
const SLATTED: Pt = [5.35, 5.9];

const windowsOf = (kind: Kind, red: boolean): readonly Pt[] =>
  kind === "driving" ? DRIVING_WINDOWS : kind === "middle" ? MIDDLE_WINDOWS : red ? [[7.55, 8.88], [15.82, 16.44]] : [GRILLES[1]!, GRILLES[2]!, [15.82, 16.44]];
const doorOf = (kind: Kind, red: boolean): Pt => (kind === "driving" ? DOORS.driving : kind === "middle" ? DOORS.middle : red ? DOORS.powerRed : DOORS.powerBlue);
export function layout(kind: Kind, red: boolean): SeriesLayout {
  const o = START[kind], [a, b] = doorOf(kind, red);
  return { doors: [[a - o, b - o, 1]], windows: windowsOf(kind, red).map(([p, q]): Pt => [p - o, q - o]) };
}

export interface CarPlace { end: boolean; length: number; trucks: readonly number[] }
export type At = (d: number) => number;
export interface CarScheme { red: boolean; numbers: { power: string; driving: string } }

/** The lofted body raised to the floor: its lower edge is hung plates (`skirts`). */
export function raised(b: SliceBody): SliceBody {
  return { ...b, B: () => FLOOR, A: () => FLOOR + 0.01, Y: () => LIP, wl: () => W, wa: () => W };
}
/** A flat side for the kit's side panels, where the lofted body is not at hand. */
const RAIL: SliceBody = {
  length: 30, B: () => FLOOR, wl: () => W, A: () => FLOOR, wa: () => W, Y: () => 0, w: () => W, S: () => GUTTER + 0.2, C: () => CROWN,
  edges: () => [], lean: 1, arc: 2, stations: [0, 30],
};

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (p: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
};
/** A flat field on side s, `proud` off the sides' plane. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number): void {
  m.facets(mat, fan(p).map(([d, y]): Vec3 => [X(d), y, s * (W + proud)]), [0, 0, s]);
}
/** A plate 3 cm thick, its outside `inset` in from the sides' plane. */
function hung(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], inset = 0): void {
  m.slab(mat, p.map(([d, y]): Vec3 => [X(d), y, s * (W - inset)]), [0, 0, -s * 0.03]);
}
/** The ring between a rounded opening and the same one grown by g. */
function ring(m: MeshBuilder, X: At, s: number, mat: string, a: number, b: number, y0: number, y1: number, r: number, g: number, proud: number): void {
  const o = roundedOutline(a - g, b + g, y0 - g, y1 + g, r + g), i = roundedOutline(a, b, y0, y1, r), t: Pt[] = [];
  for (let k = 0; k < o.length; k++) { const j = (k + 1) % o.length; t.push(...fan([o[k]!, o[j]!, i[j]!, i[k]!])); }
  m.facets(mat, t.map(([d, y]): Vec3 => [X(d), y, s * (W + proud)]), [0, 0, s]);
}
const cuboid = (m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
/** An upright rail on its two brackets. */
function rail(m: MeshBuilder, X: At, s: number, d: number, y0: number, y1: number, mat = "handrail"): void {
  const x = X(d), z = s * (W + 0.065);
  m.rod(mat, [x, y0, z], [x, y1, z], 0.019, 6);
  for (const y of [y0 + 0.01, y1 - 0.01]) m.rod(mat, [x, y, z], [x, y, s * (W - 0.01)], 0.019, 6);
}

// ---------------------------------------------------------------------------
// sides

/** The lower edge of the sill under the sides: shallow over the bogies, deeper between them. */
const SILLS: Record<Kind, ReadonlyArray<readonly [number, number, number]>> = {
  power: [[JOIN, END.power, 0.8]],
  driving: [[1.95, 5.9, 0.76], [5.9, DOORS.driving[0], 0.66], [DOORS.driving[1], 20.9, 0.66], [20.9, END.driving, 0.76]],
  middle: [[GAP, DOORS.middle[0], 0.76], [DOORS.middle[1], 6.0, 0.76], [6.0, 20.5, 0.66], [20.5, END.middle, 0.76]],
};

function skirts(m: MeshBuilder, X: At, s: number, kind: Kind, red: boolean): void {
  const [a, b] = doorOf(kind, red), low = kind !== "power", mat = red ? "red" : "ivory", sill = red ? "sill" : "ivory";
  // the sides' lowest strip, cut at a door that reaches below it
  for (const [d0, d1] of low ? [[START[kind], a + 0.015], [b - 0.015, END[kind]]] as const : [[START[kind], END[kind]]] as const) {
    hung(m, X, s, mat, rect(d0, d1, FOOT - 0.03, LIP));
    if (!red) flat(m, X, s, "blue", rect(d0 - (d0 === JOIN ? 0.01 : 0), d1, FOOT - 0.03, FOOT + 0.022), 0.003);
  }
  for (const [d0, d1, y] of SILLS[kind]) hung(m, X, s, sill, [[d0 + 0.03, y], [d1 - 0.03, y], [d1, FOOT - 0.03], [d0, FOOT - 0.03]], red ? 0.012 : 0);
  if (kind !== "middle") {
    // the apron behind the ledge, from beside the coupling round the corner to the side
    const y = red ? 0.67 : 0.64, p: Pt[] = [[0.56, 0.72], [0.62, 1.2], [0.85, 1.33], [1.2, 1.375], [1.95, 1.385]];
    for (let i = 0; i + 1 < p.length; i++) {
      const [q, r] = [p[i]!, p[i + 1]!], lo = (d: number): number => (d < 0.7 ? y + 0.06 : y);
      m.slab(sill, [[X(q[0]), lo(q[0]), s * q[1]], [X(r[0]), lo(r[0]), s * r[1]], [X(r[0]), FOOT + 0.004, s * r[1]], [X(q[0]), FOOT + 0.004, s * q[1]]], i === 0 ? [X(0.03) - X(0), 0, 0] : [0, 0, -s * 0.03]);
    }
  }
  if (!low) return;
  // the step well behind the leaf, and the outside step of the folding doors
  cuboid(m, X, "under", a + 0.03, b - 0.03, STEP + 0.02, FLOOR + 0.03, ...side(s, 1.05, W - 0.04));
  if (red) hung(m, X, s, "sill", rect(a + 0.015, b - 0.015, STEP - 0.03, STEP + 0.01));
  else {
    m.slab("ivory", [[X(a + 0.1), 0.56, s * (W + 0.07)], [X(b - 0.1), 0.56, s * (W + 0.07)], [X(b - 0.1), 0.84, s * (W + 0.012)], [X(a + 0.1), 0.84, s * (W + 0.012)]], [0, 0, -s * 0.03]);
    cuboid(m, X, "tread", a + 0.1, b - 0.1, 0.53, 0.56, ...side(s, W - 0.18, W + 0.07));
  }
}

/** The delivery livery's curve behind the face: the blue field coming down toward the ledge over the ivory and the blue line. */
function curve(m: MeshBuilder, X: At, s: number): void {
  const ds = [JOIN, 2.1, 2.6, 3.2];
  const at = (t: readonly Pt[], d: number): number => { let i = 1; while (i + 1 < t.length && d > t[i]![0]) i++; const [a, b] = [t[i - 1]!, t[i]!]; return a[1] + ((b[1] - a[1]) * (Math.max(a[0], Math.min(b[0], d)) - a[0])) / (b[0] - a[0]); };
  for (let i = 0; i + 1 < ds.length; i++) {
    const [d, e] = [ds[i]!, ds[i + 1]!], { field, ivory, line, top } = CURVES;
    flat(m, X, s, "blue", [[d, at(field, d)], [e, at(field, e)], [e, BLUE[0] + 0.01], [d, BLUE[0] + 0.01]], 0.003);
    flat(m, X, s, "ivory", [[d, at(ivory, d)], [e, at(ivory, e)], [e, at(field, e)], [d, at(field, d)]], 0.003);
    flat(m, X, s, "blue", [[d, at(line, d)], [e, at(line, e)], [e, at(ivory, e)], [d, at(ivory, d)]], 0.003);
    if (d < 2.3) { const f = Math.min(e, 2.3); flat(m, X, s, "blue", [[d, BLUE[1] - 0.01], [f, BLUE[1] - 0.01], [f, at(top, f) + 0.0005], [d, at(top, d)]], 0.003); }
  }
}

/** A ventilation grille: a rounded rubber frame, its panel and upright slats. */
function grille(m: MeshBuilder, X: At, s: number, [a, b]: Pt, red: boolean): void {
  const pane = (mat: string, g: number, r: number, proud: number) => flat(m, X, s, mat, roundedOutline(a + g, b - g, WIN[0] + g, WIN[1] - g, r), proud);
  pane(red ? "rubber" : "grilleLight", 0, red ? 0.1 : 0.03, 0.012);
  pane(red ? "grille" : "grilleGap", red ? 0.045 : 0.025, red ? 0.06 : 0.02, 0.016);
  const n = 20, w = (b - a - 0.12) / n;
  for (let i = 0; i < n; i++) { const d = a + 0.06 + (i + 0.5) * w; flat(m, X, s, red ? "slat" : "grilleLight", rect(d - w * (red ? 0.2 : 0.32), d + w * (red ? 0.2 : 0.32), WIN[0] + 0.06, WIN[1] - 0.06), 0.022); }
}

/** A narrow pane behind upright light slats (the guard's and the toilet's). */
function slatted(m: MeshBuilder, X: At, s: number, [a, b]: Pt): void {
  flat(m, X, s, "rubber", roundedOutline(a, b, WIN[0], WIN[1], 0.09), 0.006);
  flat(m, X, s, "slatted", roundedOutline(a + 0.035, b - 0.035, WIN[0] + 0.035, WIN[1] - 0.035, 0.06), 0.01);
  for (let i = 1; i < 5; i++) { const d = a + ((b - a) * i) / 5; flat(m, X, s, "slatGap", rect(d - 0.012, d + 0.012, WIN[0] + 0.06, WIN[1] - 0.06), 0.013); }
}

const seam = (m: MeshBuilder, X: At, s: number, p: readonly Pt[], proud = 0.0065): void => {
  for (let i = 0; i + 1 < p.length; i++) {
    const [[a, y], [b, z]] = [p[i]!, p[i + 1]!];
    flat(m, X, s, "seam", a === b ? rect(a - 0.006, a + 0.006, Math.min(y, z), Math.max(y, z)) : rect(Math.min(a, b), Math.max(a, b), y - 0.006, y + 0.006), proud);
  }
};

/** The Pflatsch on a side: reads the same way on both. */
function emblem(m: MeshBuilder, X: At, s: number, d: number, y: number, k: number): void {
  for (const q of PFLATSCH) flat(m, X, s, "sideEmblem", q.map(([u, v]): Pt => [d - s * u * k, y + v * k]), 0.006);
}

/** What the sides of every car carry over the kit's body. */
function sides(m: MeshBuilder, X: At, s: number, kind: Kind, scheme: CarScheme): void {
  const { red } = scheme;
  m.scope("gutter", () => cuboid(m, X, red ? "roofR" : "blue", START[kind] + 0.004, END[kind] - 0.004, EAVE[0], EAVE[1], ...side(s, W - 0.03, W + 0.014)));
  if (!red && kind !== "middle") m.scope("curve", () => curve(m, X, s));
  // the sash windows' bars and frames
  m.scope("sashes", () => {
    // the 6010's saloon windows are fixed panes, in bare rubber after the rebuild; the kit's rubber frames get a bright inner one elsewhere
    const sash = kind === "driving" ? [DRIVING_WINDOWS[0]!, DRIVING_WINDOWS[8]!] : windowsOf(kind, red);
    for (const [a, b] of sash) {
      flat(m, X, s, "sash", rect(a + 0.035, b - 0.035, SASH - 0.017, SASH + 0.017), 0.017);
      if (red && kind !== "power") ring(m, X, s, "sash", a + 0.035, b - 0.035, WIN[0] + 0.035, WIN[1] - 0.035, 0.035, 0.03, 0.0145);
    }
  });
  const text = (t: string, d: number, y: number, h: number, mat: string) => sideLettering(m, RAIL, X, s, t, d, y, h, mat, 0.0055);
  if (kind !== "middle") m.scope("number", () => text(scheme.numbers[kind], kind === "power" ? 14.0 : 2.9, red ? 0.975 : 1.02, 0.1, "sideNo"));
  m.scope("emblem", () => emblem(m, X, s, kind === "power" ? 8.2 : kind === "driving" ? (red ? 20.9 : 14.6) : 21.6, red ? 1.39 : 1.45, 1));
  if (kind === "middle") { classMark(m, X, s, 3.47, 2); return; }
  m.scope("cab side", () => {
    if (red) {
      ring(m, X, s, "rubber", 1.765, 2.275, 2.365, 3.01, 0.055, 0.035, 0.006);
      flat(m, X, s, "glass", roundedOutline(1.765, 2.275, 2.365, 3.01, 0.055), 0.008);
      // the closed corner window's panel, on the left side only
      if (s < 0) { flat(m, X, s, "red", roundedOutline(1.335, 1.615, 2.19, 3.02, 0.05), 0.006); ring(m, X, s, "seam", 1.335, 1.615, 2.19, 3.02, 0.05, 0.01, 0.004); }
    } else {
      // the cab door: its joint, the narrow window and the long rails to both sides
      seam(m, X, s, [[1.58, 0.95], [1.58, 3.1]]); seam(m, X, s, [[2.22, 0.95], [2.22, 3.1]]); seam(m, X, s, [[1.586, 3.1], [2.214, 3.1]]);
      flat(m, X, s, "sash", roundedOutline(1.72, 2.08, 2.1, 2.86, 0.06), 0.0055);
      flat(m, X, s, "glass", roundedOutline(1.755, 2.045, 2.135, 2.825, 0.04), 0.009);
      for (const d of [1.5, 2.3]) rail(m, X, s, d, 1.08, 2.5);
      for (const y of [0.98, 1.22]) flat(m, X, s, "under", rect(1.68, 2.12, y, y + 0.1), 0.0055);
      cuboid(m, X, "tread", 1.66, 2.14, 0.7, 0.73, ...side(s, W - 0.1, W + 0.07));
    }
  });
  if (kind === "driving") {
    m.scope("slatted pane", () => slatted(m, X, s, SLATTED));
    seam(m, X, s, [[5.1, FOOT], [5.1, 3.12]]);
    const b = DOORS.driving[1];
    classMark(m, X, s, 10.12, 1);
    if (!red) rail(m, X, s, b + 0.1, 1.1, 2.15);
    return;
  }
  m.scope("grilles", () => { for (const g of red ? GRILLES : [GRILLES[0]!, DOOR_GAP, GRILLES[3]!]) grille(m, X, s, g, red); });
  m.scope("flashes", () => {
    for (const d of [6.1, 8.2, 15.3]) for (const q of [[[0.02, 0.1], [0.05, 0.1], [0.03, 0.045], [-0.01, 0.045]], [[-0.005, 0.055], [0.045, 0.055], [-0.02, -0.03]]] as Pt[][]) flat(m, X, s, "cock", q.map(([u, v]): Pt => [d - s * u, 3.045 + v]), 0.0065);
  });
  if (!red) return;
  m.scope("guard's compartment", () => {
    // the pane by the closed guard's door, whose joint stayed in the side
    slatted(m, X, s, GUARD);
    seam(m, X, s, [[14.29, 1.24], [14.29, 1.98]]); seam(m, X, s, [[14.29, 1.24], [15.44, 1.24]]); seam(m, X, s, [[15.44, 1.24], [15.44, 3.01]]); seam(m, X, s, [[13.75, 1.98], [14.29, 1.98]]);
  });
  // on one side only, so its rails and ladder stay within the grilles' relief: the car's outline keeps equal about its centre line
  if (s > 0) m.scope("side door", () => {
    for (const d of [6.62, 7.47]) m.rod("handrail", [X(d), 1.08, s * (W + 0.0065)], [X(d), 2.42, s * (W + 0.0065)], 0.0155, 6);
    for (const d of [6.9, 7.34]) cuboid(m, X, "tread", d - 0.02, d + 0.02, 0.4, FOOT + 0.02, ...side(s, W + 0.001, W + 0.02));
    for (const y of [0.42, 0.72]) cuboid(m, X, "tread", 6.92, 7.32, y, y + 0.03, ...side(s, W - 0.055, W + 0.018));
    cuboid(m, X, "tread", 6.92, 7.32, 0.98, 1.01, ...side(s, W + 0.001, W + 0.018));
  });
}
/** The delivery state's middle grille stands where the rebuilt car has its window. */
const DOOR_GAP: Pt = [7.55, 8.88];

/** The tall class figure between two windows. */
function classMark(m: MeshBuilder, X: At, s: number, d: number, n: 1 | 2): void {
  const k = s, y0 = 2.28, t = 0.07;
  const p = (q: readonly Pt[]) => flat(m, X, s, "classMark", q.map(([u, v]): Pt => [d - k * u, y0 + v]), 0.006);
  m.scope("class", () => {
    if (n === 1) { p(rect(0, t, 0, 0.58)); p([[-0.07, 0.43], [0, 0.49], [0, 0.58], [-0.07, 0.48]]); return; }
    p(rect(-0.1, 0.1, 0, t)); p([[-0.1, t], [-0.01, t], [0.1, 0.33], [0.03, 0.33]]); p(rect(0.03, 0.1, 0.33, 0.52)); p(rect(-0.1, 0.1, 0.52, 0.58)); p(rect(-0.1, -0.03, 0.4, 0.52));
  });
}

/** The one door a side: the plug door with its grey step, the folding door, the power car's own. */
export const drawDoor = (kind: Kind, red: boolean) => (m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, _i: number): boolean => {
  const low = kind !== "power", [y0, y1] = low ? DOOR : red ? DOOR_RED : DOOR_BLUE;
  const bands: Array<readonly [number, number, string]> = red
    ? [[0, FOOT, "sill"], [FOOT, WHITE[0], "red"], [WHITE[0], WHITE[1], "white"], [WHITE[1], GREY[0], "red"], [GREY[0], GREY[1], "umbra"], [GREY[1], 9, "red"]]
    : [[0, FOOT - 0.03, "ivory"], [FOOT - 0.03, FOOT + 0.022, "blue"], [FOOT + 0.022, LINE[0], "ivory"], [LINE[0], LINE[1], "blue"], [LINE[1], BLUE[0], "ivory"], [BLUE[0], BLUE[1], "blue"], [BLUE[1], 9, "ivory"]];
  const leaf = (mm: MeshBuilder, a: number, b: number, lo: number, hi: number, proud: number, depth: number) => {
    for (const [p, q, mat] of bands) { const [u, v] = [Math.max(p, lo), Math.min(q, hi)]; if (v > u + 1e-6) sidePanel(mm, RAIL, X, s, mat, a, b, u, v, proud, depth); }
  };
  if (kind === "power" && red && s < 0) {
    // the rebuilt power car has this door on its right side only: here the side runs on
    m.scope("side", () => leaf(m, d0, d1, y0, y1, 0.001, 0.02));
    return true;
  }
  const dx = X(d1) - X(d0), foot = low ? (red ? STEP + 0.012 : 0.87) : y0 + 0.012, head = y1 - 0.012;
  m.scope("outline", () => {
    for (const [a, b] of [[d0, d0 + 0.022], [d1 - 0.022, d1]] as const) sidePanel(m, RAIL, X, s, "seam", a, b, low ? LIP : y0, y1, 0.004, 0.03);
    sidePanel(m, RAIL, X, s, "seam", d0 + 0.022, d1 - 0.022, y1 - 0.022, y1, 0.004, 0.03);
    if (!low) sidePanel(m, RAIL, X, s, "seam", d0 + 0.022, d1 - 0.022, y0, y0 + 0.022, 0.004, 0.03);
  });
  openable(m, (mm, o) =>
    mm.moved(plugMove(o, s, dx), () => {
      const [a, b] = [d0 + 0.014, d1 - 0.014], c = (a + b) / 2;
      mm.scope("leaf", () => {
        leaf(mm, a, b, foot, head, 0.009, 0.012);
        if (!red && low) { sidePanel(mm, RAIL, X, s, "rubber", c - 0.01, c + 0.01, foot + 0.01, head - 0.01, 0.0115, 0.006); sidePanel(mm, RAIL, X, s, "handrail", c - 0.16, c - 0.06, 1.66, 1.69, 0.05, 0.045); }
        if (red && low) { sidePanel(mm, RAIL, X, s, "rubber", a + 0.07, a + 0.19, 1.26, 1.56, 0.012, 0.006); sidePanel(mm, RAIL, X, s, "handrail", a + 0.09, a + 0.17, 1.38, 1.42, 0.022, 0.012); }
      });
      // the rebuilt power car's side door has no window
      if (!low && red) return;
      mm.scope("glass", () => {
        const w = low ? (red ? 0.31 : 0.15) : 0.29, e = red || !low ? c : c - 0.2;
        const pane = (g: number, up: number, mat: string) => mm.facets(mat, fan(roundedOutline(e - w - g, e + w + g, WIN[0] + 0.05 - g, WIN[1] - g, 0.09 + g)).map(([d, y]): Vec3 => [X(d), y, s * (W + up)]), [0, 0, s]);
        pane(0.03, 0.012, "rubber");
        pane(0, 0.0155, "glass");
      });
    }),
  );
  return true;
};

// ---------------------------------------------------------------------------
// roofs

/** A plan ring wound for a prism standing up. */
const round = (k: number, r: number, x: number, z: number): Pt[] => Array.from({ length: k }, (_, i): Pt => [x + r * Math.sin((2 * Math.PI * i) / k), z + r * Math.cos((2 * Math.PI * i) / k)]);

/** The power car's roof: two hoods open to the sides along its edges, the netting between them, the resistors inside, the main switch and its lines. */
function powerRoof(m: MeshBuilder, X: At): void {
  const P = (d: number, y: number, z: number): Vec3 => [X(d), y, z];
  // a hood's section from its foot over the shoulder to its inner edge, [z, y]
  const LOW: Pt = [1.0, 3.62], KNEE: Pt = [0.955, 3.91], TOP: Pt = [0.84, 4.035], IN: Pt = [0.66, 4.06];
  m.scope("resistor hoods", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const q = (d: number, p: Pt): Vec3 => P(d, p[1], s * p[0]);
      const plate = (d0: number, e0: number, a: Pt, b: Pt, d1: number, e1: number, deep: Vec3) => m.slab("hood", [q(d0, a), q(d1, a), q(e1, b), q(e0, b)], deep);
      // the closed front, leaning back; its nose wall across the hood
      const F = (p: Pt): number => 2.23 + (p[1] - 3.62) * 0.5;
      const R = (p: Pt): number => 8.6 - (p[1] - 3.62) * 0.3;
      plate(F(LOW), F(KNEE), LOW, KNEE, 2.72, 2.72, [0, 0, -s * 0.035]);
      plate(R(LOW) - 0.24, R(KNEE) - 0.2, LOW, KNEE, R(LOW), R(KNEE), [0, 0, -s * 0.035]);
      // the shoulder and the flat top over the whole length
      plate(F(KNEE), F(TOP), KNEE, TOP, R(KNEE), R(TOP), [0, -0.025, -s * 0.025]);
      plate(F(TOP), F(IN), TOP, IN, R(TOP), R(IN), [0, -0.035, 0]);
      m.slab("hood", [q(F(LOW), LOW), q(F(KNEE), KNEE), q(F(TOP), TOP), q(F(IN), IN), q(F([0, 3.66]), [IN[0], 3.66])], [X(0.03) - X(0), 0, 0]);
      m.slab("hood", [q(R(LOW), LOW), q(R(KNEE), KNEE), q(R(TOP), TOP), q(R(IN), IN), q(R([0, 3.66]), [IN[0], 3.66])], [X(0) - X(0.03), 0, 0]);
      // the sill along the roof and the posts: two thin ones, a wide one where the two frames meet
      plate(2.72, 2.72, LOW, [0.985, 3.71], 8.36, 8.36, [0, 0, -s * 0.03]);
      for (const [d, w] of [[4.07, 0.035], [5.44, 0.09], [7.0, 0.035]] as const) plate(d - w / 2, d - w / 2, [0.985, 3.71], KNEE, d + w / 2, d + w / 2, [0, 0, -s * 0.03]);
      for (let d = 2.95; d < 8.3; d += 0.66) cuboid(m, X, "resistor", d, d + 0.42, 3.69, 3.86, ...side(s, 0.56, 0.87));
      for (let d = 2.84; d < 8.4; d += 1.32) m.prism("insulatorDark", round(8, 0.05, X(d), s * 0.9), 3.6, 3.88);
      cuboid(m, X, "resistorRack", 2.72, 8.36, 3.87, 3.9, ...side(s, 0.54, 0.9));
    });
    // the dark tray they stand in, the coils across the middle, and the netting over them
    cuboid(m, X, "resistorRack", 2.6, 8.4, 3.62, 3.835, -0.62, 0.62);
    for (let d = 2.95; d < 8.3; d += 0.44) m.rod("resistor", P(d, 3.9, -0.55), P(d, 3.9, 0.55), 0.07, 6, false);
    for (const z of [-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48]) m.rod("net", P(2.47, 4.05, z), P(8.45, 4.05, z), 0.006, 3, false);
    for (let i = 0; i <= 22; i++) m.rod("net", P(2.5 + i * 0.27, 4.057, -0.65), P(2.5 + i * 0.27, 4.057, 0.65), 0.006, 3, false);
    for (const d of [2.47, 5.44, 8.45]) cuboid(m, X, "hood", d - 0.03, d + 0.03, 4.02, 4.045, -0.66, 0.66);
  });
  m.scope("main switch", () => {
    const post = (d: number, z: number, r: number, y1: number, ribs: number, mat = "insulator") => {
      m.prism(mat, round(10, r * 0.72, X(d), z), 3.68, y1);
      for (let i = 0; i < ribs; i++) { const y = 3.82 + ((y1 - 3.86) * i) / ribs; m.prism(mat, round(10, r, X(d), z), y, y + 0.03); }
    };
    cuboid(m, X, "resistorRack", 9.0, 11.6, 3.7, 3.84, -0.42, 0.42);
    post(11.2, 0.0, 0.25, 4.27, 5, "insulatorGrey");
    m.prism("frame", round(10, 0.2, X(11.2), 0), 4.27, 4.31);
    for (const [d, z] of [[9.2, 0.3], [9.2, -0.3], [10.2, 0.3], [10.2, -0.3]] as const) post(d, z, 0.085, 4.1, 3);
    m.rod("busBar", P(8.5, 4.12, 0.3), P(10.35, 4.12, 0.3), 0.02, 6);
    m.rod("busBar", P(9.1, 4.12, -0.3), P(10.35, 4.12, -0.3), 0.02, 6);
    m.rod("busBar", P(10.2, 4.12, -0.3), P(11.2, 4.29, 0), 0.02, 6);
    m.rod("busBar", P(11.2, 4.29, 0), P(12.55, 4.02, 0.2), 0.02, 6);
  });
  // the thin walkway edges beside the switch and the pantograph
  for (const s of [-1, 1]) cuboid(m, X, "resistorRack", 8.75, 14.6, 3.64, 3.7, ...side(s, 0.9, 0.93));
}

/** Where the pantograph's base stands (d behind the buffer faces). */
export const PANTOGRAPH = 13.15;
export function pantograph(m: MeshBuilder, x: number, _roofY: number, up: boolean): void {
  singleArm(m, { xc: x, roofY: CROWN - 0.05, baseY: 4.02, h: 1, raised: up, armMat: "armRed", upperMat: "pantograph" });
}

/** Behind both faces: the two round vents, the twin horns and the aerial behind the top lamp. */
function cabRoof(m: MeshBuilder, X: At, red: boolean): void {
  const roof = red ? "roofR" : "roofI", hx = X(1.5) - X(2.5);
  for (const z of [-0.62, 0.62]) m.scope("vent", () => {
    m.prism(roof, round(12, 0.13, X(1.97), z), 3.66, 3.79);
    m.loft(roof, round(12, 0.16, X(1.97), z), 3.79, round(12, 0.07, X(1.97), z), 3.85);
  });
  m.scope("horns", () => {
    cuboid(m, X, "fitting", 1.72, 1.98, 3.75, 3.9, -0.02, 0.24);
    for (const [z, l] of [[0.05, 1.5], [0.17, 1.58]] as const) {
      const ringAt = (r: number): Pt[] => ngon(8, r, 0, z, 3.9);
      const [x0, x1] = [X(1.74), X(l)];
      if (hx > 0) m.sweep("horn", "x", ringAt(0.025), x0, ringAt(0.062), x1); else m.sweep("horn", "x", ringAt(0.062), x1, ringAt(0.025), x0);
    }
  });
  m.scope("aerial", () => {
    const q = (a: number, b: number): Pt[] => [[X(1.02) - a, -b], [X(1.02) - a, b], [X(1.02) + a, b], [X(1.02) + a, -b]];
    m.loft("fitting", q(0.05, 0.03), 3.66, q(0.018, 0.014), 4.17);
  });
}

/** The trailers' roofs: low ventilators along the crown and the drip rails over the doors. */
function trailerRoof(m: MeshBuilder, X: At, kind: Kind, red: boolean): void {
  const roof = red ? "roofR" : "roofI";
  for (const d of kind === "driving" ? [5.6, 9.6, 14.3, 19.0, 23.6] : [3.0, 8.0, 13.2, 18.4, 23.4]) m.scope("ventilator", () => {
    const r = (l: number, w: number): Pt[] => [[X(d) - l, -w], [X(d) - l, w], [X(d) + l, w], [X(d) + l, -w]];
    m.loft(roof, r(0.4, 0.3), CROWN - 0.06, r(0.4, 0.3), CROWN + 0.025);
    m.loft(roof, r(0.4, 0.3), CROWN + 0.025, r(0.3, 0.18), CROWN + 0.08);
  });
  const [a, b] = kind === "driving" ? DOORS.driving : DOORS.middle;
  for (const s of [-1, 1]) cuboid(m, X, roof, a - 0.05, b + 0.05, GUTTER + 0.005, GUTTER + 0.035, ...side(s, W - 0.06, W + 0.02));
}

// ---------------------------------------------------------------------------
// underneath

function underfloor(m: MeshBuilder, X: At, kind: Kind): void {
  const b = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => cuboid(m, X, mat, d0, d1, y0, y1, z0, z1);
  m.scope("underfloor", () => {
    if (kind === "power") {
      // the transformer's deep trough between the bogies, its ends slanting up to the sills, hatches in its sides
      const trough: Pt[] = [[6.98, 0.38], [9.2, 0.36], [10.42, 0.8], [10.42, 0.95], [6.5, 0.95], [6.5, 0.8]];
      const q = trough.map(([d, y]): Pt => [X(d), y]);
      m.sweep("sill", "z", q, -1.34, q, 1.34);
      b("under", 6.5, 10.4, 0.95, FLOOR + 0.005, -1.2, 1.2);
      for (const s of [-1, 1]) {
        for (const [d0, d1] of [[7.5, 8.25], [8.35, 9.1]] as const) b("caseDark", d0, d1, 0.46, 0.82, ...side(s, 1.34, 1.352));
        for (const d of [7.3, 9.35]) b("steel", d, d + 0.05, 0.6, 0.72, ...side(s, 1.34, 1.365));
      }
      b("under", 1.95, 6.5, 0.97, FLOOR + 0.005, -0.6, 0.6);
      b("under", 10.4, 16.4, 0.97, FLOOR + 0.005, -0.6, 0.6);
      return;
    }
    const cases: ReadonlyArray<readonly [number, number, number, string]> = [[8.0, 9.7, 0.42, "caseDark"], [10.1, 12.2, 0.36, "caseGrey"], [12.6, 14.0, 0.48, "caseDark"], [14.5, 16.4, 0.38, "caseGrey"], [16.8, 18.6, 0.44, "caseDark"]];
    for (const [d0, d1, y, mat] of cases) for (const s of [-1, 1]) {
      b(mat, d0, d1, y, FLOOR + 0.005, ...side(s, 0.35, 1.12));
      b("under", d0 + 0.08, (d0 + d1) / 2 - 0.05, y + 0.05, 0.74, ...side(s, 1.12, 1.135));
      b("under", (d0 + d1) / 2 + 0.05, d1 - 0.08, y + 0.05, 0.74, ...side(s, 1.12, 1.135));
    }
    for (const s of [-1, 1]) { const q = ngon(8, 0.045, 0, s * 1.2, 0.84); m.sweep("steel", "x", q, Math.min(X(7.6), X(19.2)), q, Math.max(X(7.6), X(19.2))); }
  });
}

interface Gear { half: number; r: number; motor: boolean }
/** The power car's bogie: 3.2 m, 1,040 mm wheels; the trailers' (SGP): 2.5 m, 920 mm. */
export const MOTOR_GEAR: Gear = { half: 1.6, r: 0.52, motor: true };
export const TRAILER_GEAR: Gear = { half: 1.25, r: 0.46, motor: false };

const disc = (m: MeshBuilder, mat: string, k: number, r: number, x: number, y: number, z: [number, number]): void => { extrude(m, mat, "z", ngon(k, r, 0, x, y), z); };

/** A bogie: a box frame outside the wheels swung down between the axles, a pair of coil springs at every axle box, the bolster's springs at the middle. */
export const drawBogie = (g: Gear) => (m: MeshBuilder, xc: number): void => {
  const N = 14, { half: h, r, motor } = g, ay = r * Math.cos(Math.PI / N), top = motor ? 0.94 : 0.9;
  for (const dx of [-h, h]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(6, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) { disc(m, "tread", N, r, x, ay, side(s, 0.665, 0.8)); disc(m, "wheelWeb", 10, r * 0.78, x, ay, side(s, 0.8, 0.82)); }
  });
  const b = (mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, xc + Math.min(x0, x1), xc + Math.max(x0, x1), y0, y1, z0, z1);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.93, 1.13);
      const beam = (q: readonly Pt[]): void => { const p = q.map(([x, y]): Pt => [xc + x, y]); m.sweep("bogieFrame", "z", p, z0, p, z1); };
      const n = h - 0.42, lo = motor ? 0.4 : 0.36;
      beam([[-n + 0.3, lo], [n - 0.3, lo], [n - 0.3, lo + 0.26], [-n + 0.3, lo + 0.26]]);
      for (const k of [-1, 1]) {
        const q: Pt[] = [[k * (n - 0.3), lo], [k * n, top - 0.2], [k * n, top], [k * (n - 0.3), lo + 0.26]];
        beam(k > 0 ? q : [q[3]!, q[2]!, q[1]!, q[0]!]);
        b("bogieFrame", k * n, k * (h + 0.44), top - 0.16, top, z0, z1);
        m.scope("axle box", () => {
          const x = xc + k * h;
          disc(m, "bogieFrame", 8, 0.18, x, ay, side(s, 0.88, 1.17));
          disc(m, "boxLid", 8, 0.12, x, ay, side(s, 1.17, 1.2));
          for (const o of [-0.27, 0.27]) {
            m.rod("spring", [x + o, ay - 0.12, s * 1.03], [x + o, top - 0.15, s * 1.03], 0.1, 8, false);
            for (const f of [0.33, 0.67]) { const y = ay - 0.12 + (top - 0.15 - ay + 0.12) * f; m.prism("bogieFrame", round(8, 0.112, x + o, s * 1.03), y - 0.014, y + 0.014); }
            b("bogieFrame", k * h + o - 0.13, k * h + o + 0.13, ay - 0.18, ay - 0.11, ...side(s, 0.93, 1.13));
          }
          b("bogieFrame", k * (h - 0.14), k * (h + 0.14), ay - 0.18, ay - 0.1, ...side(s, 0.93, 1.1));
          b("wheelWeb", k * (h - r - 0.14), k * (h - r - 0.03), ay - 0.18, ay + 0.16, ...side(s, 0.67, 0.8));
          if (motor) {
            // the block brakes' hangers, and the sand boxes with their rounded trays over the wheels' outer side
            b("bogieFrame", k * (h + r + 0.03), k * (h + r + 0.13), ay - 0.18, ay + 0.16, ...side(s, 0.67, 0.8));
            b("bogieFrame", k * (h + 0.44), k * (h + r + 0.16), 0.74, 0.86, ...side(s, 0.68, 1.13));
            const t: Pt[] = [[xc + k * (h - 0.5), 0.34], [xc + k * (h - 0.38), 0.26], [xc + k * (h + 0.38), 0.26], [xc + k * (h + 0.5), 0.34], [xc + k * (h + 0.5), 0.42], [xc + k * (h - 0.5), 0.42]];
            m.sweep("caseGrey", "z", t, side(s, 1.14, 1.3)[0], t, side(s, 1.14, 1.3)[1]);
            for (const o of [-0.42, 0.42]) b("caseGrey", k * h + o - 0.03, k * h + o + 0.03, 0.42, 0.86, ...side(s, 1.14, 1.2));
          } else m.rod("damper", [x + k * 0.43, ay - 0.06, s * 1.17], [x + k * 0.43, 0.86, s * 1.17], 0.036, 6);
        });
      }
      m.scope("suspension", () => {
        b("bogieFrame", -0.36, 0.36, lo + 0.262, lo + 0.31, ...side(s, 0.75, 1.27));
        for (const o of [-0.18, 0.18]) {
          m.prism("spring", round(8, 0.13, xc + o, s * 1.06), lo + 0.31, FLOOR - 0.1);
          for (const f of [0.2, 0.5, 0.8]) { const y = lo + 0.31 + (FLOOR - 0.41 - lo) * f; m.prism("bogieFrame", round(8, 0.145, xc + o, s * 1.06), y - 0.014, y + 0.014); }
        }
        b("bogieFrame", -0.42, 0.42, FLOOR - 0.1, FLOOR + 0.005, ...side(s, 0.7, 1.25));
        m.rod("damper", [xc - 0.5, lo + 0.1, s * 1.22], [xc - 0.5, FLOOR - 0.05, s * 1.22], 0.04, 6);
        m.rod("steel", [xc - 0.42, 0.95, s * 1.22], [xc + h - 0.5, 0.86, s * 1.2], 0.025, 5);
      });
    }
    b("bogieFrame", -0.4, 0.4, 0.38, 0.68, -0.93, 0.93);
    for (const k of [-1, 1]) {
      b("bogieFrame", k * (h + 0.3), k * (h + 0.44), top - 0.14, top - 0.02, -0.93, 0.93);
      if (motor) {
        const c = ngon(8, 0.32, Math.PI / 8, xc + k * (h - 0.68), 0.56);
        m.sweep("caseDark", "z", c, -0.46, c, 0.3);
        b("caseDark", k * (h - 0.8), k * (h + 0.28), 0.22, 0.84, 0.34, 0.58);
      } else for (const z of [-0.3, 0.3]) disc(m, "wheelWeb", 12, 0.3, xc + k * h, ay, [z - 0.05, z + 0.05]);
    }
  });
};

/** All a car carries over the kit's body. */
export const drawFittings = (scheme: CarScheme, lead: boolean) => (m: MeshBuilder, _b: SliceBody, K: At, car: CarPlace): void => {
  const kind: Kind = !car.end ? "middle" : lead ? "power" : "driving", X: At = (d) => K(d - START[kind]);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    m.scope("lower edge", () => skirts(m, X, s, kind, scheme.red));
    sides(m, X, s, kind, scheme);
  });
  m.scope("roof equipment", () => {
    if (kind === "power") powerRoof(m, X);
    else trailerRoof(m, X, kind, scheme.red);
    if (car.end) cabRoof(m, X, scheme.red);
  });
  underfloor(m, X, kind);
  m.scope("end walls", () => {
    for (const d of kind === "middle" ? [START.middle + 0.02, END.middle - 0.02] : [END[kind] - 0.02]) block(m, "under", X(d) - 0.012, X(d) + 0.012, FOOT - 0.02, FLOOR + 0.005, -W + 0.035, W - 0.035);
  });
};
