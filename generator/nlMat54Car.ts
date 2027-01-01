// The NS Mat '54's cars behind the cab face (nlMat54Face.ts), the ElD-4's four: the BDk (luggage room, second class)
// leading, the B, the A (first class) and the Bk at the rear. Their windows and doors, the paint along the sides, the
// belly's sheet-metal skirt, the raised roof sheet with its busbars and pantographs, and the bogies. Measured on the
// side-on photographs of 790 (HUA-151720, -151721, -151724, -151728, -151729) and on HUA-151690 (the bogie) and
// HUA-151694 (the roof); assets/ns-mat54/SOURCES.md. The photographs' own ratio of length to height gives cars some
// 28 m long; the model keeps the published lengths, so what stands behind the cab's door is set 9 % closer.
// Side +1 is a car's right, -1 its left, both of a car facing forward; the rear car is one turned round.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { coil, extrude } from "./dieselParts.ts";
import { crownPoint, halfSlice, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { diamond, singleArm } from "./czElectricKit.ts";
import { emblem } from "./nlSngFace.ts";
import { lerp, rounded, skin } from "./nlMat46Face.ts";
import { CROWN, FOOT, HALF_W, JOIN, SHOULDER } from "./nlMat54Face.ts";

type At = (d: number) => number;
export type Mat54Car = "BDk" | "B" | "A" | "Bk";

/** The end car's body from the bonnet's front to its inner end, a middle car's body. */
export const TIP_TO_END = 25.01;
export const MID_BODY = 23.57;
/** A distance of the side-on photographs behind the nose as the model's: behind the cab's door the car is 9 % shorter. */
const u = (d: number): number => Math.round((d < 3.5 ? 0.95 * d + 0.34 : 3.665 + ((d - 3.5) * (TIP_TO_END - 3.665)) / 24.6) * 1000) / 1000;
/** The same on a middle car, from its front end. */
const v = (d: number): number => Math.round(((d * MID_BODY) / 26.75) * 1000) / 1000;
const at = (f: At, d: number, w: number): Pt => { const mid = f(d + w / 2), h = (w * 0.872) / 2; return [Math.round((mid - h) * 1000) / 1000, Math.round((mid + h) * 1000) / 1000]; };
const row = (f: At, d: number, n: number, w: number, pitch: number): Pt[] => Array.from({ length: n }, (_, i) => at(f, d + i * pitch, w));

/** The windows' frames, sill and head, and the bar under their opening lights. */
export const WINDOW_Y = [2.03, 2.99] as const;
export const TRANSOM = 2.56;
/** Behind the tip on an end car, behind the front end on a middle one. */
export const CAR_WINDOWS: Record<Mat54Car, Pt[]> = {
  BDk: [at(u, 4.97, 0.72), at(u, 9.44, 0.72), at(u, 11.86, 0.72), ...row(u, 15.67, 5, 1.41, 1.9)],
  Bk: [...row(u, 4.15, 2, 1.41, 1.9), at(u, 10.6, 0.72), ...row(u, 11.87, 7, 1.41, 1.9)],
  B: [...row(v, 0.68, 7, 1.41, 1.87), at(v, 13.75, 0.72), ...row(v, 17.05, 5, 1.41, 1.87)],
  A: [...row(v, 3.29, 4, 1.58, 2.32), at(v, 12.93, 0.89), ...row(v, 14.92, 4, 1.58, 2.32)],
};
/** The double doors, all of one width on the model. */
export const DOOR_W = 1.42;
const doorAt = (mid: number): Pt => [Math.round((mid - DOOR_W / 2) * 1000) / 1000, Math.round((mid + DOOR_W / 2) * 1000) / 1000];
export const LUGGAGE = doorAt(u(7.54));
export const CAR_DOORS: Record<Mat54Car, Pt[]> = {
  BDk: [LUGGAGE, doorAt(u(14.05)), doorAt(u(26.42))],
  Bk: [doorAt(u(8.85)), doorAt(u(26.42))],
  B: [doorAt(v(15.72))],
  A: [doorAt(v(1.62)), doorAt(v(25.13))],
};
/** The leaves' sill and head. */
export const DOOR_Y = [1.06, 3.12] as const;
/** The yellow livery's blue window band: its heights, its spans (d, and which ends are round). */
export const BAND_Y = [1.95, 3.07] as const;
const GAP = 0.16;
export const BANDS: Record<Mat54Car, ReadonlyArray<readonly [number, number, boolean, boolean]>> = {
  BDk: [[u(3.85), LUGGAGE[0] - 0.02, true, false], [LUGGAGE[1] + 0.02, CAR_DOORS.BDk[1]![0] - GAP, false, true], [CAR_DOORS.BDk[1]![1] + GAP, CAR_DOORS.BDk[2]![0] - GAP, true, true]],
  Bk: [[u(3.85), CAR_DOORS.Bk[0]![0] - 0.1, true, true], [CAR_DOORS.Bk[0]![1] + GAP, CAR_DOORS.Bk[1]![0] - GAP, true, true]],
  B: [[v(0.36), CAR_DOORS.B[0]![0] - GAP, true, true], [CAR_DOORS.B[0]![1] + GAP, MID_BODY - v(0.36), true, true]],
  A: [[CAR_DOORS.A[0]![1] + GAP, CAR_DOORS.A[1]![0] - GAP, true, true]],
};
/** Which cars have a cab. */
const isEnd = (car: Mat54Car): boolean => car === "BDk" || car === "Bk";
/** The cab's door: right behind the face. */
export const CAB_DOOR: Pt = [2.95, 3.665];
/** The bogies: centres behind the tip or the front end, the wheels, the axles' distance. */
export const END_BOGIES: Pt = [4.37, TIP_TO_END - 3.3];
export const MID_BOGIES: Pt = [3.3, MID_BODY - 3.3];
export const WHEEL_R = 0.5;
export const WHEELBASE = 3.2;
const HALF = WHEELBASE / 2;

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const round = (d0: number, d1: number, y0: number, y1: number, r: number): Pt[] => rounded(rect(d0, d1, y0, y1), r);
/** The blue band's polygons, d behind the body's front end. */
export function bandFields(car: Mat54Car): Array<{ mat: string; pts: Pt[] }> {
  const off = isEnd(car) ? JOIN : 0, r = 0.2;
  return BANDS[car].map(([a, e, ra, re]) => {
    const p = rect(a - off, e - off, BAND_Y[0], BAND_Y[1]), arc = (cx: number, cy: number, a0: number): Pt[] => Array.from({ length: 5 }, (_, i): Pt => { const t = a0 + (Math.PI / 8) * i; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
    const [d0, d1] = [a - off, e - off];
    return { mat: "band", pts: [
      ...(ra ? arc(d0 + r, BAND_Y[0] + r, Math.PI) : [p[0]!]), ...(re ? arc(d1 - r, BAND_Y[0] + r, -Math.PI / 2) : [p[1]!]),
      ...(re ? arc(d1 - r, BAND_Y[1] - r, 0) : [p[2]!]), ...(ra ? arc(d0 + r, BAND_Y[1] - r, Math.PI / 2) : [p[3]!]),
    ] };
  });
}

// ---------------------------------------------------------------------------
// the sides

/** The small number and the marks of a side: where they stand. */
const NUMBER: Record<Mat54Car, readonly [number, number, number]> = { BDk: [3.98, 0.93, 0.075], Bk: [3.98, 0.93, 0.075], B: [v(11.3), 1.13, 0.1], A: [v(11), 1.13, 0.1] };
/** The NS emblem's centres. */
export const MARKS: Record<Mat54Car, readonly number[]> = { BDk: [u(5.16)], Bk: [u(5.85), u(24.1)], B: [v(3.28)], A: [v(4.1)] };
export const MARK_W = 1.04;

/** One side of a car: the cab's door, the windows' opening lights, the steps at the doors, emblem, number and class marks. */
export function sideFittings(m: MeshBuilder, b: SliceBody, X: At, s: 1 | -1, car: Mat54Car, museum: boolean, number: string): void {
  const end = isEnd(car), L: At = end ? (d) => d - JOIN : (d) => d, len = end ? TIP_TO_END : MID_BODY;
  const put = (mat: string, poly: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(poly.map(([d, y]): Pt => [L(d), y])), proud);
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, X, s, mat, L(d0), L(d1), y0, y1, proud, depth);
  const dir = Math.sign(X(0) - X(1));
  const text = (t: string, mat: string, d: number, y: number, h: number, w: number, stroke: number, proud = 0.007): void =>
    sideDecal(m, b, X, s, mat, strokeText(t, -strokeWidth(t, w, w * 0.3) / 2, y, h, w, w * 0.3, false, stroke).map(([a, c]): Pt => [L(d) - dir * s * a, c]), proud);

  if (end) m.scope("cab door", () => {
    const [a, e] = CAB_DOOR, top = 3.19, r = 0.24;
    for (const q of [rect(a, a + 0.014, DOOR_Y[0], top - r), rect(e - 0.014, e, DOOR_Y[0], top - r), rect(a + r, e - r, top - 0.014, top)]) put("seam", q, 0.005);
    for (const [cd, a0] of [[a + r, Math.PI / 2], [e - r, 0]] as const) for (let i = 0; i < 4; i++) {
      const p = (k: number, q: number): Pt => { const t = a0 + (k * Math.PI) / 8; return [cd + q * Math.cos(t), top - r + q * Math.sin(t)]; };
      put("seam", [p(i, r - 0.014), p(i, r), p(i + 1, r), p(i + 1, r - 0.014)], 0.005);
    }
    put("windowRim", round(3.1, 3.545, 2.05, 3.02, 0.13), 0.0065);
    put("glass", round(3.13, 3.515, 2.08, 2.99, 0.105), 0.012);
    // the recessed step under it, behind the sill
    panel("recess", a, e, FOOT, DOOR_Y[0], 0.0065, 0.03);
    // the hinges, the handle, the long grab rail behind the door
    for (const y of [1.33, 2.9]) { panel("hinge", a - 0.1, a + 0.1, y - 0.03, y + 0.03, 0.028, 0.03); panel("hinge", a - 0.035, a + 0.035, y - 0.06, y + 0.06, 0.04, 0.02); }
    panel("handle", 3.555, 3.605, 1.78, 1.97, 0.02, 0.03);
    panel("handle", 3.46, 3.6, 1.93, 1.96, 0.05, 0.022);
    const x = X(L(3.76)), z = (y: number): number => sideAt(b, 0, y, s).z;
    m.rod("rail", [x, 1.32, z(1.32) + s * 0.06], [x, 2.28, z(2.28) + s * 0.06], 0.015, 6);
    for (const y of [1.33, 2.27]) m.rod("rail", [x, y, z(y) + s * 0.06], [x, y, z(y) - s * 0.01], 0.014, 5);
  });
  m.scope("opening lights", () => {
    // the upper light's two sliding panes: the bar under them, the bright posts where they meet
    for (const [a, e] of CAR_WINDOWS[car]) {
      if (e - a < 0.9 && car !== "A") { if (car === "BDk") put("lightBar", rect(a + 0.05, e - 0.05, TRANSOM, TRANSOM + 0.026), 0.016); continue; }
      put("lightBar", rect(a + 0.05, e - 0.05, TRANSOM, TRANSOM + 0.032), 0.016);
      const c = (a + e) / 2, y1 = WINDOW_Y[1] - 0.05;
      for (const w of [-0.03, 0.03]) put("lightBar", rect(c + w - 0.015, c + w + 0.015, TRANSOM + 0.032, y1), 0.016);
      if (e - a > 0.9) for (const w of [-1, 1]) put("rubber", rect(c + w * (e - a) * 0.235 - 0.012, c + w * (e - a) * 0.235 + 0.012, TRANSOM + 0.032, y1), 0.016);
    }
  });
  m.scope("door steps", () => {
    for (const [a, e] of CAR_DOORS[car]) {
      if (car === "BDk" && a === LUGGAGE[0]) {
        // the luggage door's long ribbed sill
        for (const [y, p] of [[0.98, 0.05], [0.9, 0.05]] as const) panel(museum ? "green" : "skirtG", a - 0.35, e + 0.35, y - 0.03, y + 0.045, p, p + 0.02);
        panel(museum ? "ladder" : "recess", a - 0.33, e + 0.33, FOOT, 1.0, 0.012, 0.03);
        continue;
      }
      panel("recess", a + 0.01, e - 0.01, FOOT, DOOR_Y[0], 0.0065, 0.03);
      // the rail the leaves run under
      panel("seam", a - 0.05, e + 0.05, DOOR_Y[1] + 0.006, DOOR_Y[1] + 0.03, 0.02, 0.03);
      const [x0, x1] = [Math.min(X(L(a + 0.12)), X(L(e - 0.12))), Math.max(X(L(a + 0.12)), X(L(e - 0.12)))];
      block(m, "stepBox", x0, x1, 0.6, FOOT - 0.004, ...side(s, 1.24, 1.365));
      for (const x of [x0, x1]) block(m, "skirtG", x - 0.018, x + 0.018, 0.585, FOOT - 0.01, ...side(s, 1.3, 1.385));
      block(m, "stepTread", x0 - 0.05, x1 + 0.05, 0.55, 0.59, ...side(s, 1.207, 1.43));
    }
  });
  m.scope("marks", () => {
    const [nd, ny, nh] = NUMBER[car];
    text(end ? `${car === "BDk" ? "BD" : "B"}k ${number}` : number, "lettering", nd + (end ? 0.12 : 0), ny, nh, nh * 0.55, nh * 0.18);
    if (!museum) for (const d of MARKS[car]) sideDecal(m, b, X, s, "logo", emblem(MARK_W).map(([a, c]): Pt => [L(d) - dir * s * a, c + 1.47]), 0.006);
    if (car === "A") {
      for (const i of [0, 3, 5, 8]) text("1", "classMark", i < 4 ? CAR_WINDOWS.A[i]![0] - 0.2 : CAR_WINDOWS.A[i]![1] + 0.2, 2.66, 0.25, 0.12, 0.045, 0.009);
      if (!museum) {
        // first class: a dark line under the band
        const [a, e] = BANDS.A[0]!;
        put("band", rect(a, e, BAND_Y[0] - 0.075, BAND_Y[0] - 0.05), 0.0045);
      }
    }
    // the white signs over the narrow window and beside the doors
    if (car === "Bk" || car === "B") { const w = CAR_WINDOWS[car][car === "Bk" ? 2 : 7]!; put("sign", rect(w[0] + 0.1, w[1] - 0.1, WINDOW_Y[1] + 0.015, WINDOW_Y[1] + 0.065), 0.009); }
  });
  m.scope("gutter", () => sidePanel(m, b, X, s, museum ? "cream" : "roofG", 0.02, L(len) - 0.02, SHOULDER - 0.022, SHOULDER - 0.002, 0.008, 0.02));
}

// ---------------------------------------------------------------------------
// the sheet-metal belly between the bogies

/** The skirt's section, [y, z]: upright under the sill, then slanting in to its foot. */
export const SKIRT_SECTION: Pt[] = [[FOOT - 0.002, 1.385], [0.72, 1.378], [0.62, 1.34], [0.5, 1.25], [0.36, 1.12], [0.26, 0.99]];
/** Its ends at the sill, clear of the bogies' wheels; the foot is this much shorter at each. */
export const SKIRT: Record<"end" | "middle", Pt> = { end: [6.62, TIP_TO_END - 5.45], middle: [5.45, MID_BODY - 5.45] };
export const SLANT = 0.6;

export function skirt(m: MeshBuilder, X0: At, car: Mat54Car): void {
  const end = isEnd(car), X: At = end ? (d) => X0(d - JOIN) : X0, [s0, s1] = SKIRT[end ? "end" : "middle"];
  const back = (y: number): number => { const t = Math.min(1, Math.max(0, (FOOT - y) / (FOOT - 0.26))); return SLANT * t ** 0.8; };
  const ends = (y: number): Pt => [s0 + back(y), s1 - back(y)];
  const rows = SKIRT_SECTION, sec = [...rows].reverse();
  const from = (p: Vec3): Vec3 => [p[0], 0.95, 0];
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("side", () => skin(m, "skirtG", rows.map(([y, z]) => ends(y).map((d): Vec3 => [X(d), y, s * z])), from));
    for (const k of [0, 1]) m.scope("rolled edge", () => skin(m, "skirtDark", rows.map(([y, z]) => [0, 0.06].map((t): Vec3 => [X(ends(y)[k]!), y, s * (z - t)])), (p) => [p[0] + (X(1) - X(0)) * (k ? -1 : 1), p[1], p[2]]));
    m.scope("flaps", () => {
      // the slanting joints of the inspection flaps, their hinges along the fold
      const strip = (mat: string, d0: number, w: number, y0: number, y1: number, lean: number, proud: number): void => {
        const ys = [y1, ...rows.map(([y]) => y).filter((y) => y > y0 + 0.004 && y < y1 - 0.004), y0];
        skin(m, mat, ys.map((y) => [0, w].map((q): Vec3 => [X(d0 + q + (lean * (y1 - y)) / (y1 - y0)), y - proud * 0.5, s * (lerp(sec, y) + proud)])), from);
      };
      const step = 1.55, n = Math.floor((s1 - s0 - 2.2) / step);
      for (let i = 0; i <= n; i++) {
        const d = s0 + 1.0 + i * step;
        if (CAR_DOORS[car].some(([a, e]) => d > a - 0.35 && d < e + 0.35)) continue;
        strip("skirtDark", d, 0.03, 0.29, 0.7, 0.24, 0.007);
        strip("skirtDark", d + 0.62, 0.1, 0.6, 0.7, 0, 0.022);
      }
    });
  });
  const [y, z] = rows[rows.length - 1]!, [a, e] = ends(y);
  m.scope("floor", () => skin(m, "skirtDark", [[[X(a), y, -z], [X(a), y, z]], [[X(e), y, -z], [X(e), y, z]]], (p) => [p[0], y + 1, p[2]]));
  m.scope("bulkheads", () => {
    for (const k of [0, 1]) skin(m, "recess", rows.map(([yy, zz]) => [-1, 1].map((s): Vec3 => [X(ends(yy)[k]!), yy, s * (zz - 0.06)])), (p) => [p[0] + (X(1) - X(0)) * (k ? -1 : 1), p[1], p[2]]);
  });
}
/** The footstep under the cab's door on its two hangers. */
export function cabStep(m: MeshBuilder, X0: At): void {
  const X: At = (d) => X0(d - JOIN), [a, e] = [Math.min(X(3.0), X(3.62)), Math.max(X(3.0), X(3.62))];
  for (const s of [1, -1]) {
    block(m, "stepTread", a, e, 0.42, 0.455, ...side(s, 1.24, 1.44));
    for (const x of [a + 0.02, e - 0.07]) block(m, "bogie", x, x + 0.05, 0.45, FOOT + 0.01, ...side(s, 1.27, 1.33));
  }
}

// ---------------------------------------------------------------------------
// the roof

/** The two pantographs' centres on an end car behind the tip, their base frame's top. */
export const PANTO = u(4.6);
export const PANTO_REAR = TIP_TO_END - 2.05;
export const PANTO_BASE = 4.16;
/** The raised roof sheet's half width and thickness, and where the busbars run. */
export const SHEET = { z: 1.13, h: 0.035 };
const BUSBAR_Z = 0.86;

export function roof(m: MeshBuilder, b: SliceBody, X: At, car: Mat54Car): void {
  const end = isEnd(car), L: At = end ? (d) => d - JOIN : (d) => d, len = b.length;
  const over = (z: number): number => crownPoint(b, len / 2, Math.abs(z))[1];
  const d0 = end ? 0.06 : 0.2, d1 = len - 0.2;
  m.scope("roof sheet", () => {
    // the riveted walkway sheet lying over the whole roof, its edge standing off the roof's curve
    const zs = [-1, -0.68, -0.34, 0, 0.34, 0.68, 1].map((q) => q * SHEET.z);
    skin(m, "roofSheet", [d0, d1].map((d) => zs.map((z): Vec3 => [X(d), over(z) + SHEET.h, z])), (p) => [p[0], p[1] - 1, p[2]]);
    for (const s of [1, -1]) skin(m, "roofEdge", [d0, d1].map((d) => [SHEET.h, -0.03].map((h): Vec3 => [X(d), over(SHEET.z) + h, s * SHEET.z])), (p) => [p[0], p[1], 0]);
    for (const [d, k] of [[d0, 1], [d1, -1]] as const) skin(m, "roofEdge", [SHEET.h, -0.03].map((h) => zs.map((z): Vec3 => [X(d), over(z) + h, z])), (p) => [p[0] - (X(0) - X(1)) * k, p[1], p[2]]);
    // the seams across it
    const n = Math.round((d1 - d0) / 2.1);
    for (let i = 1; i < n; i++) {
      const d = d0 + ((d1 - d0) * i) / n;
      skin(m, "roofEdge", [d - 0.02, d + 0.02].map((q) => zs.map((z): Vec3 => [X(q), over(z) + SHEET.h + 0.008, z])), (p) => [p[0], p[1] - 1, p[2]]);
    }
  });
  const top = (z: number): number => over(z) + SHEET.h;
  m.scope("busbars", () => {
    // the power line along each edge of the roof, on small insulators, ending at the pantographs
    const a = end ? L(PANTO) + 1.0 : 0.45, e = end ? L(PANTO_REAR) - 0.95 : len - 0.45, y = top(BUSBAR_Z) + 0.105;
    for (const s of [1, -1]) {
      m.rod("busbar", [X(a), y, s * BUSBAR_Z], [X(e), y, s * BUSBAR_Z], 0.02, 4);
      const n = Math.round((e - a) / 2.8);
      for (let i = 0; i <= n; i++) { const x = X(a + 0.1 + ((e - a - 0.2) * i) / n); m.prism("insulator", ngon(4, 0.04, 0, x, s * BUSBAR_Z), top(BUSBAR_Z) - 0.01, y); }
      if (end) for (const [d, k] of [[a, -1], [e, 1]] as const) {
        // the cable bowing up from the bar to the pantograph's frame
        const loop: Vec3[] = [[0, 0, 0], [0.12, 0.1, -0.05], [0.28, 0.14, -0.14], [0.42, 0.13, -0.24]].map(([q, h, w]): Vec3 => [X(d + k * q!), y + h!, s * (BUSBAR_Z + w!)]);
        for (let i = 0; i + 1 < loop.length; i++) m.rod("cable", loop[i]!, loop[i + 1]!, 0.02, 4);
      }
    }
  });
  m.scope("vents", () => {
    const n = end ? 4 : 6, a = end ? L(PANTO) + 2.2 : 1.6, e = end ? L(PANTO_REAR) - 2.2 : len - 1.6;
    for (let i = 0; i < n; i++) {
      const x = X(a + ((e - a) * i) / (n - 1)), y = top(0);
      m.loft("roofEdge", ngon(8, 0.13, 0, x, 0), y - 0.01, ngon(8, 0.06, 0, x, 0), y + 0.075);
      m.cap("roofEdge", ngon(8, 0.06, 0, x, 0), y + 0.075, true);
    }
    // the cable's junction boxes at the inner ends
    for (const d of end ? [len - 0.5] : [0.5, len - 0.5]) for (const s of [1, -1]) block(m, "roofEdge", X(d) - 0.22, X(d) + 0.22, top(0.5) - 0.02, top(0.5) + 0.11, ...side(s, 0.36, 0.62));
  });
  m.scope("bellows frame", () => {
    const e = Math.sign(X(0) - X(1)), h = halfSlice(b, len), ring: Pt[] = [...h.slice(1), ...h.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])];
    for (const x of end ? [X(len)] : [X(len), X(0) + e * 0.02]) m.slab("shroud", ring.map(([z, y]): Vec3 => [x - e * 0.05, y * 0.985 + 0.02, z * 0.95]), [e * 0.08, 0, 0]);
  });
}

/** What a pantograph stands on at x: four cones on the roof, their ribbed insulators and the frame's two cross beams. */
export function pantographSeat(m: MeshBuilder, x: number): void {
  const Z = 0.6, dx = 0.72, y0 = 3.68, y1 = 3.93;
  m.scope("cones", () => {
    for (const k of [-1, 1]) for (const s of [-1, 1]) {
      const px = x + k * dx, pz = s * Z;
      m.loft("roofSheet", ngon(10, 0.2, 0, px, pz), y0, ngon(10, 0.095, 0, px, pz), y1);
      m.cap("roofSheet", ngon(10, 0.095, 0, px, pz), y1, true);
      m.prism("insulator", ngon(4, 0.05, 0, px, pz), y1 - 0.01, PANTO_BASE - 0.09);
      m.loft("insulator", ngon(8, 0.1, 0, px, pz), y1 + 0.02, ngon(8, 0.05, 0, px, pz), y1 + 0.075);
    }
  });
  m.scope("frame", () => {
    for (const k of [-1, 1]) block(m, "pantograph", x + k * dx - 0.04, x + k * dx + 0.04, PANTO_BASE - 0.1, PANTO_BASE - 0.02, -Z - 0.08, Z + 0.08);
    for (const s of [-1, 1]) block(m, "pantograph", x - dx, x + dx, PANTO_BASE - 0.09, PANTO_BASE - 0.05, ...side(s, 0.38, 0.46));
  });
  m.scope("spring drum", () => {
    const r = (q: number): Pt[] => ngon(8, q, 0, 0, PANTO_BASE);
    m.sweep("pantograph", "x", r(0.17), x - 0.4, r(0.17), x + 0.3);
    m.sweep("pantograph", "x", r(0.17), x + 0.3, r(0.08), x + 0.55);
  });
}
/** The green unit's diamond or the yellow one's single arm, its knee toward the cab. */
export function pantograph(m: MeshBuilder, x: number, raised: boolean, museum: boolean): void {
  if (museum) diamond(m, { xc: x, roofY: CROWN, baseY: PANTO_BASE, raised, arm: 1.3, posts: false });
  else singleArm(m, { xc: x, roofY: CROWN, baseY: PANTO_BASE - 0.03, h: -1, raised, ownInsulators: true });
}

// ---------------------------------------------------------------------------
// the bogies: 3.2 m between the axles, a deep pressed beam under the sill with a pipe along it, stepped up at its
// middle, the low equaliser beam hung from the round boxes, a coil inside each axle and two swing links

export function bogie(m: MeshBuilder, x: number): void {
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const ax = x + k * HALF, axle = ngon(8, 0.085, 0, ax, WHEEL_R);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) {
      // the tyre stands on a flat at the rail's top, not on a corner or over it
      extrude(m, "steel", "z", ngon(18, WHEEL_R / Math.cos(Math.PI / 18), 0, ax, WHEEL_R), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(10, WHEEL_R * 0.84, 0, ax, WHEEL_R), side(s, 0.8, 0.818));
    }
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
    const poly = (mat: string, pts: readonly Pt[], z0: number, z1: number): void => extrude(m, mat, "z", pts.map(([q, y]): Pt => [x + q, y]), side(s, z0, z1));
    // the beam: high in the middle, stepping down over the springs, its ends drooping to the headstocks
    poly("bogie", [[-0.8, 0.68], [0.8, 0.68], [0.95, 0.63], [0.95, 0.8], [0.8, 0.84], [-0.8, 0.84], [-0.95, 0.8], [-0.95, 0.63]], 1.0, 1.17);
    for (const k of [-1, 1]) {
      const p = ([[0.95, 0.63], [1.95, 0.63], [2.3, 0.54], [2.3, 0.7], [1.95, 0.8], [0.95, 0.8]] as Pt[]).map(([q, y]): Pt => [k * q, y]);
      poly("bogie", k > 0 ? p : p.reverse(), 1.0, 1.17);
      m.rod("pipe", [x + k * 0.98, 0.725, s * 1.185], [x + k * 1.95, 0.725, s * 1.185], 0.02, 4);
    }
    m.rod("pipe", [x - 0.98, 0.765, s * 1.185], [x + 0.98, 0.765, s * 1.185], 0.02, 4);
    // the equaliser between the boxes, its ends turned up under them
    poly("bogieLight", [[-1.45, 0.24], [-1.15, 0.17], [1.15, 0.17], [1.45, 0.24], [1.45, 0.4], [1.15, 0.38], [-1.15, 0.38], [-1.45, 0.4]], 1.09, 1.19);
    for (const k of [-1, 1]) m.scope("axle box", () => {
      const ax = x + k * HALF;
      for (const w of [-0.29, 0.29]) block(m, "bogie", ax + w - 0.05, ax + w + 0.05, 0.27, 0.66, ...side(s, 0.98, 1.14));
      extrude(m, "bogieLight", "z", ngon(12, 0.23, 0, ax, WHEEL_R), side(s, 0.86, 1.2));
      extrude(m, "bogieLight", "z", ngon(8, 0.1, 0, ax, WHEEL_R), side(s, 1.2, 1.235));
      for (let i = 0; i < 6; i++) { const t = (Math.PI * (i + 0.5)) / 3, bx = ax + 0.18 * Math.cos(t), by = WHEEL_R + 0.18 * Math.sin(t); m.facets("bolt", [[bx - 0.024, by, s * 1.203], [bx, by - 0.024, s * 1.203], [bx + 0.024, by, s * 1.203], [bx - 0.024, by, s * 1.203], [bx + 0.024, by, s * 1.203], [bx, by + 0.024, s * 1.203]], [0, 0, s]); }
      poly("bogieLight", [[k * HALF - 0.1, 0.14], [k * HALF + 0.1, 0.14], [k * HALF + 0.14, 0.3], [k * HALF - 0.14, 0.3]], 1.0, 1.18);
      // the big coil between the beam and the equaliser
      const sx = ax - k * 0.66;
      coil(m, "spring", sx, s * 1.1, 0.38, 0.66, 0.13, 3, 6);
      // the brake gear outside the wheel
      poly("bogie", k > 0 ? [[2.05, 0.3], [2.13, 0.3], [2.2, 0.6], [2.1, 0.6]] : [[-2.13, 0.3], [-2.05, 0.3], [-2.1, 0.6], [-2.2, 0.6]], 0.9, 1.05);
    });
    m.scope("swing links", () => {
      for (const c of [-0.34, 0.34]) {
        for (const w of [-0.12, 0.12]) block(m, "bogieLight", x + c + w - 0.025, x + c + w + 0.025, 0.34, 0.86, ...side(s, 1.18, 1.215));
        for (const y of [0.52]) m.rod("bogie", [x + c - 0.17, y, s * 1.17], [x + c + 0.17, y, s * 1.17], 0.045, 4);
      }
    });
  });
  m.scope("middle", () => {
    block(m, "under", x - 0.95, x + 0.95, 0.3, 0.86, -0.62, 0.62);
    for (const q of [-0.45, 0.45]) block(m, "bogie", x + q - 0.12, x + q + 0.12, 0.42, 0.72, -1.0, 1.0);
    for (const k of [-1, 1]) block(m, "bogie", x + k * 2.25 - 0.05, x + k * 2.25 + 0.05, 0.55, 0.69, -1.02, 1.02);
  });
}
/** The floor's edge beams over the bogies, closing the view between the body and the frames. */
export function soleBars(m: MeshBuilder, X0: At, car: Mat54Car): void {
  const end = isEnd(car), X: At = end ? (d) => X0(d - JOIN) : X0, [s0, s1] = SKIRT[end ? "end" : "middle"], len = end ? TIP_TO_END : MID_BODY;
  for (const [a, e] of [[end ? 1.7 : 0.05, s0 + 0.1], [s1 - 0.1, len - 0.05]] as const) block(m, "under", Math.min(X(a), X(e)), Math.max(X(a), X(e)), 0.77, FOOT + 0.004, -HALF_W + 0.12, HALF_W - 0.12);
}
