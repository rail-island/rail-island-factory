// The body of the CKD hood locomotives T 448.0 / T 466.2 / T 466.3 (CD 740, 742,
// 743), measured on photographs (docs/models/recognisable-trains.md, "cd-742";
// assets/cd-742/PHOTOS.md): one hood from end to end, nearly as high as the
// cab, with wide chamfered corners and a sloped roof edge; the cab stands out
// of it on both sides under one overhanging sloped roof, its doors in its own
// front walls beside the hood. The three classes share the shape and differ in
// the louvres, the ribbed or plain cab and frame, the roof, the bogies' boxes
// and the tank (`Cd742Class`). Paint is a list of fields by side (`Field`), so
// a louvre's slats take the colour of the paint they lie in.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Band } from "./cd163.ts";
import { lerpTable, rect, roundRect, shell, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { faceAt, numberText, plate, type Table } from "./smallDieselKit.ts";

export const DECK = 1.8;
/** The hood ends' |x|, the hood's half width, its flat face's half width and the chamfer's depth. */
export const HOOD_X = 5.98, HOOD_W = 0.98, FACE_W = 0.66, CHAMFER = 0.3;
const EAVE = 4.04, TOP = 4.26;
/** The cab's walls along the locomotive. */
export const CAB = [2.8, 4.6] as const;
const SPLIT = 3.7;

/** A paint field on a hood's side: a convex (x, y) outline; later ones lie on earlier ones. */
export interface Field { mat: string; poly: Ring; layer?: number }

export interface Cd742Paint {
  /** The hoods' and cab's bands, low first, to `TOP`. */
  longSide: readonly Band[];
  longEnd: readonly Band[];
  shortSide: readonly Band[];
  shortEnd: readonly Band[];
  cabSide: readonly Band[];
  cabEnd: readonly Band[];
  /** Fields on the long hood by side (+1 right). */
  fields: (s: number) => readonly Field[];
  cabRoof: string;
  flap: string;
}

export interface Cd742Class {
  /** The industrial 740: a plain cab side, eight equal louvres, a lamp in a square plate, no fan cover. */
  plain: boolean;
  /** The 743's twin lamps behind one glass, its roof without the tall stack. */
  twinLamp: boolean;
}

const hoodHw: Table = [[DECK, HOOD_W], [EAVE, HOOD_W], [TOP, FACE_W]];

function hoodSpec(e: number, p: Cd742Paint): ShellSpec {
  const xc = e > 0 ? (SPLIT + HOOD_X) / 2 : (SPLIT - HOOD_X) / 2;
  const half = e > 0 ? (HOOD_X - SPLIT) / 2 : (HOOD_X + SPLIT) / 2;
  const hw = (y: number) => lerpTable(hoodHw, y);
  return {
    heights: hoodHw.map(([y]) => y), xc, tip: () => half, hw,
    endPlan: (y) => [[0, 0], [FACE_W, 0], [hw(y), (CHAMFER * (hw(y) - FACE_W)) / (HOOD_W - FACE_W)]],
    side: e > 0 ? p.shortSide : p.longSide, end: e > 0 ? p.shortEnd : p.longEnd,
    corner: "end", roof: "roofDark", ends: [e],
  };
}
/** The cab leans in over the window sill and runs up under the roof sheet. */
const cabHw: Table = [[DECK, 1.47], [2.86, 1.47], [3.81, 1.4], [4.19, 0.72]];
function cabSpec(p: Cd742Paint): ShellSpec {
  const hw = (y: number) => lerpTable(cabHw, y);
  return {
    heights: cabHw.map(([y]) => y), xc: (CAB[0] + CAB[1]) / 2, tip: () => (CAB[1] - CAB[0]) / 2, hw,
    endPlan: (y) => [[0, 0], [hw(y) - 0.02, 0], [hw(y), 0.02]],
    side: p.cabSide, end: p.cabEnd, corner: "side", roof: p.cabRoof,
  };
}
export const cd742Shells = (p: Cd742Paint) => ({ long: hoodSpec(-1, p), short: hoodSpec(1, p), cab: cabSpec(p) });

const inside = (poly: Ring, x: number, y: number): boolean => {
  let pos = false, neg = false;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    const k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (k > 1e-9) pos = true;
    if (k < -1e-9) neg = true;
  }
  return !(pos && neg);
};
/** The paint at a point of a hood's side. */
function paintAt(p: Cd742Paint, s: number, x: number, y: number): string {
  if (x < SPLIT) for (const f of [...p.fields(s)].reverse()) if (inside(f.poly, x, y)) return f.mat;
  return bandAt(x < SPLIT ? p.longSide : p.shortSide, y);
}

/** The band a height lies in. */
const bandAt = (bands: readonly Band[], y: number): string => (bands.find(([a, b]) => y >= a && y < b) ?? bands[bands.length - 1]!)[2];

const wall = (s: number): Place => (x, y, d) => [x, y, s * (HOOD_W + d)];

/** A hairline in a darker shade of whatever paint it crosses, along (x, y0..y1) or (x0..x1, y). */
function seams(m: MeshBuilder, at: Place, n: Vec3, lines: ReadonlyArray<readonly [number, number, number, number]>, paint: (u: number, v: number) => string, d = 0.01): void {
  const by = new Map<string, Ring[]>();
  for (const [u0, v0, u1, v1] of lines) {
    const vertical = Math.abs(v1 - v0) > Math.abs(u1 - u0);
    const len = vertical ? v1 - v0 : u1 - u0, N = Math.max(1, Math.round(Math.abs(len) / 0.08));
    let from = 0, mat = "";
    for (let i = 0; i <= N; i++) {
      const t = (i + 0.5) / N;
      const next = i === N ? "" : paint(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t);
      if (next === mat) continue;
      if (mat) {
        const a = v0 + (v1 - v0) * (from / N), b = v0 + (v1 - v0) * (i / N), c = u0 + (u1 - u0) * (from / N), e = u0 + (u1 - u0) * (i / N);
        const q = vertical ? rect(u0 - 0.007, a, u0 + 0.007, b) : rect(c, v0 - 0.007, e, v0 + 0.007);
        by.set(mat, [...(by.get(mat) ?? []), q]);
      }
      [mat, from] = [next, i];
    }
  }
  for (const [mat, q] of [...by].sort(([a], [b]) => (a < b ? -1 : 1))) surfaceDecal(m, `${mat}Seam`, at, n, q, d);
}

/** A louvre: a dark opening with slats across it in the paint around them. */
function louvre(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number, pitch: number, paint: (u: number, v: number) => string, frame = false): void {
  if (frame) {
    const F = 0.05, by = new Map<string, Ring[]>();
    const cut = [v0 - F, ...[2.45, 2.5, 2.7, 2.83, 2.95, 3.06].filter((y) => y > v0 - F && y < v1 + F), v1 + F];
    for (let i = 1; i < cut.length; i++) {
      const mat = paint((u0 + u1) / 2, (cut[i - 1]! + cut[i]!) / 2);
      by.set(mat, [...(by.get(mat) ?? []), rect(u0 - F, cut[i - 1]!, u1 + F, cut[i]!)]);
    }
    for (const [mat, qs] of by) for (const q of qs) surfacePanel(m, mat, at, n, q, -0.01, 0.022);
  }
  const d = frame ? 0.026 : 0.014;
  surfacePanel(m, "slot", at, n, rect(u0, v0, u1, v1), -0.005, d);
  const by = new Map<string, Ring[]>();
  for (let v = v0 + pitch * 0.3; v + pitch * 0.55 < v1; v += pitch) {
    // cut each slat where a diagonal field crosses it
    const N = Math.max(2, Math.round((u1 - u0) / 0.09));
    let from = 0, mat = paint(u0 + (u1 - u0) / (2 * N), v);
    for (let i = 1; i <= N; i++) {
      const next = i === N ? "" : paint(u0 + ((u1 - u0) * (i + 0.5)) / N, v);
      if (next === mat) continue;
      by.set(mat, [...(by.get(mat) ?? []), rect(u0 + ((u1 - u0) * from) / N, v, u0 + ((u1 - u0) * i) / N, v + pitch * 0.55)]);
      [mat, from] = [next, i];
    }
  }
  for (const [mat, q] of [...by].sort(([a], [b]) => (a < b ? -1 : 1))) surfaceDecal(m, mat === "black" ? "blackSlat" : mat, at, n, q, d + 0.005);
}

const RADIATORS: ReadonlyArray<readonly [number, number]> = [[-3.57, -2.71], [-4.55, -3.69]];

function louvres(k: Cd742Class, s: number): Array<readonly [number, number, number, number]> {
  const row = (xs: ReadonlyArray<readonly [number, number]>, y0: number, y1: number) => xs.map(([a, b]) => [a, b, y0, y1] as const);
  const tail = row([[-5.13, -4.76], [-5.64, -5.27]], 3.02, 3.5);
  if (k.plain) {
    const eight = Array.from({ length: 8 }, (_, i): [number, number] => [1.68 - i * 0.55, 2.08 - i * 0.55]);
    return [...row(eight, 3.1, 3.58), ...tail];
  }
  if (s < 0) return [...row([[2.1, 2.45], [1.66, 2.02], [1.04, 1.4], [0.59, 0.94], [-0.38, -0.05], [-0.89, -0.54], [-1.37, -1.04], [-1.9, -1.53], [-2.4, -2.02]], 3.02, 3.5), ...tail];
  return [
    ...row([[2.12, 2.5], [0.24, 0.6], [-0.24, 0.12], [-0.82, -0.46], [-1.32, -0.94], [-1.88, -1.5], [-2.38, -2.0]], 3.02, 3.5),
    // the tall pair on the right side (743 004, 742 522)
    ...row([[1.4, 1.78], [0.86, 1.26]], 2.25, 3.5), ...tail,
  ];
}

function hoodSides(m: MeshBuilder, p: Cd742Paint, k: Cd742Class): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "hood right" : "hood left", () => {
      const at = wall(s), n: Vec3 = [0, 0, s], paint = (x: number, y: number) => paintAt(p, s, x, y);
      m.scope("paint", () => p.fields(s).forEach((f) => surfaceDecal(m, f.mat, at, n, [f.poly], 0.003 + (f.layer ?? 0) * 0.0025)));
      m.scope("louvres", () => { for (const [a, b, y0, y1] of louvres(k, s)) m.scope("louvre", () => louvre(m, at, n, a, b, y0, y1, 0.062, paint)); });
      m.scope("radiator shutters", () => { for (const [a, b] of RADIATORS) m.scope("shutter", () => louvre(m, at, n, a, b, 2.62, 3.66, 0.095, paint, true)); });
      m.scope("short hood louvres", () => {
        if (k.plain && s < 0) louvre(m, at, n, 5.2, 5.6, 3.02, 3.55, 0.062, paint);
        else if (s < 0 || !k.plain) for (const [a, b] of [[4.93, 5.23], [5.31, 5.61]] as const) louvre(m, at, n, a, b, 3.02, 3.5, 0.062, paint);
        // the low grille of the resistor room, on the right side only (740 534, 743 004)
        if (s > 0 && (k.plain || k.twinLamp)) louvre(m, at, n, 4.95, 5.6, 2.12, 2.8, 0.062, paint);
      });
      const doors = k.plain ? [2.56, 1.61, 0.51, -0.6, -1.7] : s < 0 ? [2.52, 1.53, 0.5, 0.04, -0.46, -0.96, -1.45, -1.96] : [2.0, 0.76, 0.18, -0.35, -0.88, -1.42, -1.94];
      m.scope("door seams", () => {
        // the doors stop under the roof band; the hood's three sections are bolted together at full height
        seams(m, at, n, [
          ...doors.map((x) => [x, DECK + 0.04, x, 3.68] as const),
          ...[-2.56, -4.68].map((x) => [x, DECK, x, EAVE] as const),
          [-5.2, DECK + 0.04, -5.2, 3.68], [5.27, DECK + 0.04, 5.27, 3.68], [4.84, DECK, 4.84, EAVE],
        ], paint, 0.0108);
      });
      m.scope("door handles", () => {
        const h = (x: number, y: number) => m.rod("rail", [x - 0.12, y, s * (HOOD_W + 0.045)], [x + 0.12, y, s * (HOOD_W + 0.045)], 0.013, 5);
        for (const y of [2.2, 2.72, 3.24, 3.72]) h(k.plain ? -0.35 : -0.71, y);
        h(1.5, 2.72); h(-1.75, 2.72);
      });
      if (!k.plain || s > 0) m.scope("works plate", () => surfaceDecal(m, "plateRed", at, n, [ngon(12, 0.12, 0, -5.42, 2.68)], 0.0125));
      m.scope("small plate", () => surfaceDecal(m, "plateRed", at, n, [rect(-3.75, 2.2, -3.4, 2.36)], 0.0125));
    });
}

/** One corner's lamps in their housing: it fills the chamfer so the lamps look straight ahead. */
function cornerLamps(m: MeshBuilder, e: number, z: number, bands: readonly Band[]): void {
  const [x0, x1] = e > 0 ? [HOOD_X - 0.32, HOOD_X + 0.02] : [-HOOD_X - 0.02, -HOOD_X + 0.32];
  m.scope("housing", () => {
    const ys = [1.86, ...bands.map(([, b]) => b).filter((y) => y > 1.86 && y < 2.44), 2.44];
    for (let i = 1; i < ys.length; i++) block(m, bandAt(bands, (ys[i - 1]! + ys[i]!) / 2), x0, x1, ys[i - 1]!, ys[i]!, ...side(Math.sign(z), Math.abs(z) - 0.15, Math.abs(z) + 0.15));
  });
  for (const [y, lens] of [[2.3, "lampHead"], [2.01, "lampRed"]] as const)
    m.scope(lens === "lampRed" ? "tail lamp" : "head lamp", () => lamp(m, e, HOOD_X + 0.02, z, y, 0.13, lens));
}
function lamp(m: MeshBuilder, e: number, x: number, z: number, y: number, r: number, lens: string, bezel = "lampRim"): void {
  const sw = (mat: string, q: Ring, a: number, b: number) => m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b));
  sw(bezel, ngon(16, r, 0, z, y), x - 0.02, x + 0.05);
  sw(lens, ngon(14, r * 0.74, 0, z, y), x + 0.04, x + 0.062);
}

function hoodEnds(m: MeshBuilder, p: Cd742Paint, k: Cd742Class): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "short hood face" : "long hood face", () => {
      const at = faceAt(e, HOOD_X), n: Vec3 = [e, 0, 0];
      const bands = e > 0 ? p.shortEnd : p.longEnd;
      const paint = (_: number, y: number) => bandAt(bands, y);
      m.scope("door", () => seams(m, at, n, e > 0
        ? [[-0.5, DECK + 0.05, -0.5, 3.66], [0.5, DECK + 0.05, 0.5, 3.66], [0.04, DECK + 0.05, 0.04, 3.66], [-0.5, 3.66, 0.5, 3.66]]
        : [[-0.36, DECK + 0.05, -0.36, 3.66], [0.36, DECK + 0.05, 0.36, 3.66], [-0.36, 3.66, 0.36, 3.66]], paint, 0.004));
      if (e < 0) m.scope("grille", () => louvre(m, at, n, -0.15, 0.15, 2.0, 3.55, 0.062, paint));
      m.scope("handles", () => {
        const zs = e > 0 ? [[-0.42, -0.06]] : [[-0.62, -0.22], [0.22, 0.62]];
        const y = e > 0 ? 3.3 : 2.95, x = e * (HOOD_X + 0.07);
        for (const [a, b] of zs as [number, number][]) {
          m.rod("rail", [x, y, a], [x, y, b], 0.014, 6);
          for (const z of [a + 0.02, b - 0.02]) m.rod("rail", [e * (HOOD_X - 0.01), y - 0.05, z], [x, y, z], 0.012, 5);
        }
      });
      m.scope("top lamp", () => {
        const y = 3.99;
        if (k.plain && e < 0) return lamp(m, e, HOOD_X, 0, y, 0.12, "lampHead");
        if (k.plain) plate(m, "lampPlate", at, n, -0.25, 0.25, y - 0.24, y + 0.24, 0.05);
        else plate(m, bands[bands.length - 1]![2], at, n, -0.27, 0.27, y - 0.24, y + 0.24, 0.02);
        const x = HOOD_X + (k.plain ? 0.05 : 0.02);
        lamp(m, e, x, 0, y, k.plain ? 0.18 : 0.21, k.twinLamp ? "lampDark" : "lampHead");
        if (k.twinLamp) for (const z of [-0.078, 0.078]) m.sweep("lampHead", "x", ngon(12, 0.07, 0, z, y), Math.min(e * (x + 0.05), e * (x + 0.07)), ngon(12, 0.07, 0, z, y), Math.max(e * (x + 0.05), e * (x + 0.07)));
      });
      for (const z of [-0.8, 0.8]) m.scope(z > 0 ? "lamps right" : "lamps left", () => cornerLamps(m, e, z, bands));
      // the folding plate over the coupling, seen as a dark shield before the hood's foot
      m.scope("gangway plate", () => {
        const q: Ring = [[-0.46, 1.74], [0.46, 1.74], [0.46, 2.18], [0.36, 2.32], [-0.36, 2.32], [-0.46, 2.18]];
        const lean: Place = (u, v, d) => [e * (6.2 - (v - 1.74) * 0.16 + d), v, u];
        surfacePanel(m, p.flap, lean, n, q, 0, 0.05);
        surfaceDecal(m, p.flap, lean, [-e, 0, 0], [q], 0);
        surfaceDecal(m, "underframe", lean, n, [rect(-0.46, 1.98, 0.46, 1.995)], 0.055);
        for (const z of [-0.3, 0.3]) block(m, p.flap, ...((e > 0 ? [HOOD_X - 0.01, 6.17] : [-6.17, -HOOD_X + 0.01]) as [number, number]), 2.0, 2.05, z - 0.03, z + 0.03);
      });
    });
}

/** A cab window: a thin frame and dark glass, its corners well rounded. */
function cabWindow(m: MeshBuilder, at: Place, n: Vec3, u0: number, u1: number, v0: number, v1: number): void {
  const F = 0.028;
  m.scope("frame", () => surfacePanel(m, "rubberRim", at, n, roundRect(u0, u1, v0, v1, 0.09), -0.01, 0.014));
  m.scope("glass", () => surfacePanel(m, "glass", at, n, roundRect(u0 + F, u1 - F, v0 + F, v1 - F, 0.07), -0.005, 0.02));
}

function cab(m: MeshBuilder, p: Cd742Paint, k: Cd742Class, number: string): void {
  const sp = cd742Shells(p).cab;
  m.scope("shell", () => shell(m, sp));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      const at: Place = (x, y, d) => [x, y, s * (lerpTable(cabHw, y) + d)], n: Vec3 = [0, 0, s];
      for (const [i, [a, b]] of ([[4.02, 4.5], [3.46, 3.94], [2.9, 3.38]] as const).entries())
        m.scope(`window ${i + 1}`, () => cabWindow(m, at, n, a, b, 2.89, 3.7));
      const plateY = k.plain ? 2.1 : 2.5;
      const px = k.plain ? 3.62 : 3.75;
      m.scope("number plate", () => {
        plate(m, "plateWhite", at, n, px - 0.44, px + 0.44, plateY - 0.115, plateY + 0.115, 0.02);
        plate(m, "plateRed", at, n, px - 0.425, px + 0.425, plateY - 0.1, plateY + 0.1, 0.026);
        numberText(m, "white", at, n, number, px, plateY, 0.14, 0.03, s < 0);
      });
      const paint = (_: number, y: number) => bandAt(p.cabSide, y);
      if (!k.plain) m.scope("ribs", () => seams(m, at, n, [1.95, 2.06, 2.17, 2.28, 2.39, 2.5, 2.61].map((y) => [CAB[0] + 0.08, y, CAB[1] - 0.08, y] as const), paint, 0.004));
      m.scope("rain strip", () => block(m, p.cabRoof, 3.42, 3.98, 3.735, 3.76, ...side(s, 1.38, 1.5)));
    });
  // the narrow front and rear walls beside the hood: a door ahead, a window behind
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front walls" : "rear walls", () => {
      const at = faceAt(1, e > 0 ? CAB[1] : -CAB[0]);
      const place: Place = e > 0 ? at : (u, v, d) => [CAB[0] - d, v, u];
      const n: Vec3 = [e, 0, 0];
      const paint = (_: number, y: number) => bandAt(p.cabEnd, y);
      for (const s of [-1, 1])
        m.scope(s > 0 ? "right" : "left", () => {
          m.scope("window", () => cabWindow(m, place, n, ...side(s, 1.02, 1.37), 2.92, 3.64));
          if (e > 0) {
            seams(m, place, n, [[s * 1.0, DECK + 0.04, s * 1.0, 3.7], [s * 1.42, DECK + 0.04, s * 1.42, 3.7]], paint, 0.004);
            block(m, "rail", CAB[1] + 0.02, CAB[1] + 0.05, 2.62, 2.65, ...side(s, 1.26, 1.38));
          }
        });
    });
  m.scope("roof", () => {
    // one sloped sheet a side, from the hood's roof edge out over the windows
    for (const s of [-1, 1]) {
      const q: Ring = [[s * 0.66, 4.25], [s * 1.54, 3.775], [s * 1.54, 3.72], [s * 0.66, 4.19]];
      if (s > 0) q.reverse();
      m.sweep(p.cabRoof, "x", q, 2.6, q, 4.72);
    }
  });
}

function roof(m: MeshBuilder, k: Cd742Class): void {
  if (k.plain)
    m.scope("fan", () => m.prism("roofDark", ngon(16, 0.52, 0, -3.65, 0), TOP - 0.01, TOP + 0.07));
  else
    m.scope("fan cover", () => {
      const q = (w: number, a: number, b: number): Ring => [[a, w], [b, w], [b, -w], [a, -w]];
      m.loft("roofDark", q(0.6, -4.62, -2.6), TOP - 0.01, q(0.56, -4.42, -2.8), TOP + 0.17);
    });
  if (!k.twinLamp)
    m.scope("exhaust", () => {
      block(m, "exhaust", 2.0, 2.36, TOP - 0.01, TOP + 0.21, -0.2, 0.2);
      m.cap("slot", [[2.04, 0.16], [2.32, 0.16], [2.32, -0.16], [2.04, -0.16]], TOP + 0.215);
    });
  else m.scope("exhaust", () => block(m, "exhaust", 0.7, 0.9, TOP - 0.01, TOP + 0.07, -0.14, 0.14));
  m.emit("smoke", k.twinLamp ? [0.8, TOP + 0.08, 0] : [2.18, TOP + 0.22, 0], 0.14);
  m.scope("horns", () => {
    block(m, "rail", 2.96, 3.02, TOP - 0.01, TOP + 0.13, -0.34, 0.34);
    for (const [s, z] of [[1, -0.3], [-1, 0.3]] as const) {
      const [a, b] = [2.99 + s * 0.08, 2.99 + s * 0.3];
      const small = ngon(8, 0.025, 0, z, TOP + 0.13), wide = ngon(8, 0.075, 0, z, TOP + 0.13);
      m.sweep("horn", "x", s > 0 ? small : wide, Math.min(a, b), s > 0 ? wide : small, Math.max(a, b));
      m.rod("horn", [2.95, TOP + 0.13, z], [a + s * 0.01, TOP + 0.13, z], 0.022, 6);
    }
  });
  m.scope("beacon", () => { m.prism("beacon", ngon(8, 0.05, 0, 4.95, 0), TOP - 0.01, TOP + 0.13); });
  m.scope("roof joints", () => {
    for (const x of [-4.68, -2.56, 4.84]) block(m, "roofDark", x - 0.03, x + 0.03, TOP - 0.02, TOP + 0.025, -FACE_W, FACE_W);
  });
  m.scope("roof rung", () => {
    m.rod("rail", [-1.2, TOP + 0.1, 0.4], [-0.7, TOP + 0.1, 0.4], 0.014, 5);
    for (const x of [-1.2, -0.7]) m.rod("rail", [x, TOP - 0.01, 0.4], [x, TOP + 0.11, 0.4], 0.014, 5);
  });
}

export function cd742Body(m: MeshBuilder, p: Cd742Paint, k: Cd742Class, number: string): void {
  const { long, short } = cd742Shells(p);
  m.scope("long hood", () => shell(m, long));
  m.scope("short hood", () => shell(m, short));
  hoodSides(m, p, k);
  hoodEnds(m, p, k);
  m.scope("cab", () => cab(m, p, k, number));
  m.scope("roof", () => roof(m, k));
}

