// The Stadler Regio-Shuttle RS1 behind its cabs (rs1Nose.ts): the window bands with their slanting pillars, the
// doors' places, the two fairings that run smoothly out of the roof, the exhausts, the underfloor and the bogies.
// The shape every RS1 shares, with no operator's paint in it but by name. From the photographs in
// assets/cd-841/SOURCES.md (cameras fitted together, rs1Nose.ts) and, for the bogie, 840 010's straight from the
// side at 437 px/m of its 1.8 m wheelbase. d runs back from the front cab's seam, y up from the rail.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import { c } from "./seriesHelpers.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { crownPane, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, fan, JOIN, REACH, ROOF } from "./rs1Nose.ts";

type At = (d: number) => number;

/** 25.5 m over the buffers, and the body between the cabs' seams. */
export const LENGTH = 25.5;
export const LEN = LENGTH - 2 * (JOIN + REACH);
/** The bogies' distance and wheelbase (the side's data: 17,10 m), 770 mm wheels. */
export const PIVOTS = 17.1;
const HALF = 0.9, R = 0.385;
/** The window bands: the high ones beside the cabs, over the engines and bogies, and the low one over the low floor. */
export const END_BAND: Pt = [0.02, 3.7];
export const MID_BAND: Pt = [6.26, LEN - 6.26];
export const END_Y: Pt = [1.539, 2.653];
export const MID_Y: Pt = [1.397, 2.497];
/** The door bays between the body's ring seams; the double door in each, its sill, head and glass. */
export const BAY: Pt = [3.72, 6.23];
export const DOOR: Pt = [4.15, 5.78];
export const DOOR_C = (DOOR[0] + DOOR[1]) / 2;
export const DOOR_Y = [0.45, 3.05, 1.09, 2.47] as const;
/** The body's foot along the car: up over the bogies, down between them beside the low floor. */
const FOOT: readonly Pt[] = [[0, 0.5], [0.4, 0.6], [2.9, 0.6], [3.4, 0.49], [4.05, 0.43]];
const mirrored = (t: readonly Pt[]): Pt[] => [...t.map((p): Pt => [p[0], p[1]]), ...t.map((_, i): Pt => { const p = t[t.length - 1 - i]!; return [LEN - p[0], p[1]]; })];
export const UNDERSIDE = { Y: [[0, BODY.Y]] as Pt[], A: mirrored(FOOT.map((p): Pt => [p[0], p[1] + 0.08])), B: mirrored(FOOT) };
export const ROOF_POINTS: Pt[] = ROOF.map((p): Pt => [p[0], p[1]]);

/** The pillars slanting across the bands, d at the head and at the sill: two in an end band, six in the middle's three trapezoids. */
const PILLARS: readonly Pt[] = [[1.16, 1.58], [3.05, 2.68]];
const MID_PILLARS: readonly Pt[] = [[-3.88, -3.5], [-1.96, -2.4], [-1.02, -0.56]];
/** The louvres over the bands, d spans on one half of the car. */
const LOUVRES: readonly Pt[] = [[2.24, 3.12], [6.75, 7.64]];

export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** What one operator's units have otherwise on their sides and roof. */
export interface Rs1Kind {
  /** The slanting pillars' half width, drawn without the joint down their middle; the blank panel beside the cab without flaps. */
  pillar?: number;
  /** The louvres only by the left side's front door and the right side's rear one. */
  halfLouvres?: true;
  /** The joint over the doors, right across the bay, at this height. */
  lintel?: number;
  /** The roof fairings, d of their six rings each: the ramp's foot and middle, the crease, the top's end, the step's middle and foot. */
  cooler?: Hump;
  climate?: Hump;
  /** The exhausts as bent horns on a dark plate. */
  horns?: true;
  /** The filler caps' places from either end. */
  capsAt?: readonly number[];
}
export type Hump = readonly [number, number, number, number, number, number];
/** Triangles [d, y] laid upright on side s, `proud` off it. */
export type OnSide = (mat: string, tris: readonly Pt[], s: number, proud: number) => void;
export const onSide = (m: MeshBuilder, X: At): OnSide => (mat, tris, s, proud) => m.facets(mat, tris.map((p): Vec3 => [X(p[0]), p[1], s * (BODY.W + proud)]), [0, 0, s]);

function sides(m: MeshBuilder, X: At, lay: OnSide, caps: boolean, kind: Rs1Kind): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    m.scope("pillars", () => {
      const w = kind.pillar ?? 0.075, plain = kind.pillar !== undefined, bar = (a: number, b: number, y: Pt): Pt[] => fan([[b - w, y[0] + 0.04], [b + w, y[0] + 0.04], [a + w, y[1] - 0.04], [a - w, y[1] - 0.04]]);
      const line = (a: number, b: number, y: Pt): Pt[] => fan([[b - 0.006, y[0] + 0.04], [b + 0.006, y[0] + 0.04], [a + 0.006, y[1] - 0.04], [a - 0.006, y[1] - 0.04]]);
      const all: Array<[number, number, Pt]> = [];
      for (const p of PILLARS) all.push([p[0], p[1], END_Y], [LEN - p[0], LEN - p[1], END_Y]);
      for (const p of MID_PILLARS) all.push([LEN / 2 + p[0], LEN / 2 + p[1], MID_Y], [LEN / 2 - p[0], LEN / 2 - p[1], MID_Y]);
      for (const [a, b, y] of all) { lay("frameBlack", bar(a, b, y), s, 0.016); if (!plain) lay("pillarLine", line(a, b, y), s, 0.019); }
      // the hopper light's bar between an end band's pillars, the blank panel beside the cab with its two flaps
      for (const k of [1, -1]) {
        const d = (v: number): number => (k > 0 ? v : LEN - v), y = 2.36;
        const t = (v: number, i: 0 | 1): number => PILLARS[i]![1] + ((PILLARS[i]![0] - PILLARS[i]![1]) * (v - END_Y[0])) / (END_Y[1] - END_Y[0]);
        lay("frameBlack", fan([[d(t(y, 0) + w), y], [d(t(y, 1) - w), y], [d(t(y + 0.045, 1) - w), y + 0.045], [d(t(y + 0.045, 0) + w), y + 0.045]]), s, 0.015);
        lay("frameBlack", fan(rect(d(END_BAND[0] + 0.04), d(0.67), END_Y[0] + 0.04, END_Y[1] - 0.04)), s, 0.015);
        if (!plain) for (const [a, b] of [[1.6, 2.27], [2.36, 2.59]] as const) for (const q of [rect(d(0.12), d(0.56), a, a + 0.008), rect(d(0.12), d(0.56), b - 0.008, b), rect(d(0.12), d(0.128), a + 0.008, b - 0.008), rect(d(0.552), d(0.56), a + 0.008, b - 0.008)]) lay("pillarLine", fan(q), s, 0.018);
      }
    });
    m.scope("louvres", () => {
      // (the left side's front half is the right side's rear half turned about)
      for (const q of LOUVRES) for (const d0 of kind.halfLouvres ? [(X(0) > X(1)) === (s < 0) ? q[0] : LEN - q[1]] : [q[0], LEN - q[1]]) {
        const d1 = d0 + q[1] - q[0];
        lay("louvre", fan(rect(d0, d1, 2.82, 3.03)), s, 0.005);
        for (let i = 0; i < 11; i++) lay("slot", fan(rect(d0 + 0.035 + i * 0.076, d0 + 0.06 + i * 0.076, 2.85, 3.0)), s, 0.009);
      }
    });
    m.scope("seams", () => {
      // the rings beside the door bays, the joint over the doors, the skirt's joint
      for (const d of [BAY[0], BAY[1], LEN - BAY[1], LEN - BAY[0]]) lay("seam", fan(rect(d - 0.007, d + 0.007, d > 3.5 && d < LEN - 3.5 ? 0.46 : 0.62, BODY.S)), s, 0.004);
      for (const k of [0, 1]) {
        const a = k ? LEN - BAY[1] : BAY[0], b = k ? LEN - BAY[0] : BAY[1], c = (k ? LEN - DOOR_C : DOOR_C);
        if (kind.lintel) lay("seam", fan(rect(a + 0.007, b - 0.007, kind.lintel, kind.lintel + 0.014)), s, 0.006);
        else lay("seam", [...fan(rect(a + 0.007, c - 0.86, 3.048, 3.06)), ...fan(rect(c + 0.86, b - 0.007, 3.048, 3.06))], s, 0.004);
        lay("seam", fan(rect(k ? LEN - 3.71 : 0.02, k ? LEN - 0.02 : 3.71, BODY.Y - 0.005, BODY.Y + 0.005)), s, 0.005);
      }
    });
    m.scope("flaps", () => {
      // the filler caps over the bogies in their half-round plates, the lock flap ahead of each door
      if (caps) for (const k of [1, -1]) for (const v of kind.capsAt ?? [1.02, 3.32]) {
        const d = k > 0 ? v : LEN - v, arch: Pt[] = [[d - 0.13, 0.765], [d + 0.13, 0.765]];
        for (let i = 0; i <= 6; i++) { const a = (i * Math.PI) / 6; arch.push([d + 0.13 * Math.cos(a), 0.88 + 0.13 * Math.sin(a)]); }
        lay("flap", fan(arch), s, 0.005);
        lay("slot", fan(Array.from({ length: 10 }, (_, i): Pt => { const a = (i * Math.PI) / 5; return [d + 0.077 * Math.cos(a), 0.87 + 0.077 * Math.sin(a)]; })), s, 0.008);
        // a German unit's opening stands dark, its flap's half-round in it
        if (kind.capsAt) { lay("handle", fan(Array.from({ length: 5 }, (_, i): Pt => { const a = Math.PI * (1 + i / 4); return [d + 0.05 * Math.cos(a), 0.87 + 0.05 * Math.sin(a)]; })), s, 0.011); continue; }
        lay("handle", fan(Array.from({ length: 10 }, (_, i): Pt => { const a = (i * Math.PI) / 5; return [d + 0.066 * Math.cos(a), 0.87 + 0.066 * Math.sin(a)]; })), s, 0.011);
        block(m, "handle", Math.min(X(d - 0.08), X(d + 0.08)), Math.max(X(d - 0.08), X(d + 0.08)), 0.845, 0.895, ...side(s, BODY.W + 0.004, BODY.W + 0.026));
      }
      for (const d of [3.9, LEN - 3.9]) lay("slot", fan(rect(d - 0.03, d + 0.03, 0.83, 0.93)), s, 0.005);
    });
  });
}

function roof(m: MeshBuilder, b: SliceBody, X: At, bay: string, over: Pt, kind: Rs1Kind): void {
  m.scope("roof seams", () => {
    for (const s of [1, -1]) for (const d of [BAY[0], BAY[1], LEN - BAY[1], LEN - BAY[0]]) crownPane(m, b, X, s, "seam", [d - 0.007, d + 0.007], [0, BODY.W], 0.004);
    for (const s of [1, -1]) for (const d of [0.012, LEN - 0.012]) crownPane(m, b, X, s, "seam", [d - 0.012, d + 0.012], [0, BODY.W], 0.005);
  });
  // the doors' colour carried up over the roof to the fairings
  m.scope("door bays", () => { for (const s of [1, -1]) for (const [a, c] of [over, [LEN - over[1], LEN - over[0]]] as const) crownPane(m, b, X, s, bay, [a, c], [0.9, BODY.W], 0.0025); });
  m.scope("fairings", () => {
    // sheet-metal humps in the roof's paint: their flanks lean into the roof, one end a long ramp, the other a short step
    // (a German unit's long ramps end 20 mm over the roof, in a small upright edge that follows it)
    const raised = kind.cooler !== undefined;
    const low: Ring = raised ? [[-1.16, 3.45], [1.16, 3.45], [1.16, 3.623], [0.94, 3.666], [0.55, 3.715], [0, 3.741], [-0.55, 3.715], [-0.94, 3.666], [-1.16, 3.623]] : [[-1.16, 3.45], [1.16, 3.45], [1.16, 3.598], [0.94, 3.642], [0.8, 3.66], [0, 3.7], [-0.8, 3.66], [-0.94, 3.642], [-1.16, 3.598]];
    const mid: Ring = [[-1.16, 3.45], [1.16, 3.45], [1.16, 3.612], [0.97, 3.79], [0.86, 3.825], [0, 3.84], [-0.86, 3.825], [-0.97, 3.79], [-1.16, 3.612]];
    const top: Ring = [[-1.16, 3.45], [1.16, 3.45], [1.16, 3.622], [0.97, 3.845], [0.88, 3.872], [0, 3.885], [-0.88, 3.872], [-0.97, 3.845], [-1.16, 3.622]];
    const hump = (d: Hump): void => {
      const rings: readonly Ring[] = [low, mid, top, top, mid, low];
      for (let i = 0; i + 1 < rings.length; i++) {
        const [a, c] = [X(d[i]!), X(d[i + 1]!)];
        if (a < c) m.sweep("fairing", "x", rings[i]!, a, rings[i + 1]!, c, false); else m.sweep("fairing", "x", rings[i + 1]!, c, rings[i]!, a, false);
      }
      if (raised) for (const [q, s] of [[d[0], 1], [d[5], -1]] as const) m.facets("fairing", fan(low.slice(1).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [X(q), p[1], p[0]]), [X(0) > X(1) ? s : -s, 0, 0]);
      // the row of small openings along the crown, the joint along the flank's foot
      const c = (d[2] + d[3]) / 2;
      for (let i = -3; i < 3; i++) for (const s of [1, -1]) block(m, "slot", X(c + (i + 0.5) * 0.3) - 0.09, X(c + (i + 0.5) * 0.3) + 0.09, 3.85, 3.888, ...side(s, 0.3, 0.42));
    };
    m.scope("cooler", () => hump(kind.cooler ?? [2.26, 2.72, 3.08, 6.28, 6.36, 6.44]));
    m.scope("air conditioning", () => hump(kind.climate ?? [13.9, 14.75, 15.26, 18.5, 18.62, 18.76]));
  });
  m.scope("exhausts", () => {
    // a bent pipe behind each cab, on its right as it looks ahead; the aerial on the roof's middle
    for (const k of [1, -1]) {
      const x = X(k > 0 ? 0.32 : LEN - 0.32), z = -0.98 * k, dx = X(0) > X(1) ? k : -k;
      if (kind.horns) {
        // a fat horn leaning ahead out of a flat dark plate
        const q: ReadonlyArray<readonly [number, number, number]> = [[3.6, 0.085, 0], [3.78, 0.095, 0], [3.88, 0.085, 0.05], [3.96, 0.045, 0.12]];
        for (let i = 0; i < 3; i++) { const a = q[i]!, g = q[i + 1]!; m.loft("exhaustPipe", ngon(10, a[1], 0, x + dx * a[2], z), a[0], ngon(10, g[1], 0, x + dx * g[2], z), g[0], i === 2); }
        block(m, "recess", x - 0.36, x + 0.36, 3.56, 3.685, z - 0.14, z + 0.14);
        m.emit("smoke", [x + dx * 0.12, 3.96, z], 0.05);
      } else {
        m.loft("exhaustPipe", ngon(10, 0.085, 0, x, z), 3.6, ngon(10, 0.07, 0, x, z), 3.74);
        m.loft("exhaustPipe", ngon(10, 0.07, 0, x, z), 3.74, ngon(10, 0.075, 0, x - dx * 0.07, z), 3.86);
        m.emit("smoke", [x - dx * 0.07, 3.86, z], 0.07);
      }
      m.prism("seam", ngon(6, 0.012, 0, X(k > 0 ? 0.75 : LEN - 0.75), 0), 3.7, 3.98);
      m.prism("fairing", ngon(8, 0.06, 0, X(k > 0 ? 0.75 : LEN - 0.75), 0), 3.69, 3.745);
    }
  });
}

function underfloor(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("underfloor", () => {
    // the drive between bogie and door, the tanks and boxes hung low under the low floor
    for (const k of [1, -1]) {
      const d = (v: number): number => (k > 0 ? v : LEN - v);
      cube("under", d(3.75), d(5.9), 0.27, 0.434, -1.15, 1.15);
      cube("under", d(0.02), d(0.5), 0.36, 0.62, -1.2, 1.2);
      // the step edge's yellow line under the doors
      for (const s of [1, -1]) cube("stepYellow", d(DOOR[0] + 0.03), d(DOOR[1] - 0.03), 0.424, 0.445, ...side(s, 1.36, BODY.W + 0.012));
    }
    for (const [a, c, y, w] of [[6.2, 7.7, 0.24, 1.2], [7.95, 10.4, 0.2, 1.12], [10.65, 12.6, 0.23, 1.2], [12.85, 15.1, 0.25, 1.14]] as const) {
      cube("under", a, c, y, 0.434, -w, w);
      for (const s of [1, -1]) cube("caseGrey", a + 0.2, c - 0.5, y + 0.05, 0.4, ...side(s, w, w + 0.05));
    }
  });
}

/** All an RS1's car carries besides the kit's body; `bay` the paint carried from the doors over the roof, `over` its span at the front door; `caps` the filler caps' plates over the bogies; `kind` what an operator's units have otherwise. */
export function rs1Fittings(m: MeshBuilder, b: SliceBody, X: At, bay: string, over: Pt = [DOOR_C - 0.845, DOOR_C + 0.845], caps = true, kind: Rs1Kind = {}): void {
  m.scope("sides", () => sides(m, X, onSide(m, X), caps, kind));
  m.scope("roof", () => roof(m, b, X, bay, over, kind));
  underfloor(m, X);
}

// ---------------------------------------------------------------------------
// the paint

const pane = (color: string): MaterialSpec => ({ color, metallic: 0.3, roughness: 0.1, glass: true });
/** Paints alike on every RS1. */
export const RS1_PAINT: Record<string, MaterialSpec> = {
  glass: pane("#27323a"), screen: pane("#5d707c"), cabGlass: pane("#2c363d"), display: pane("#5a6469"),
  frameBlack: c("#15181b", 0.4), pillarLine: c("#33383c", 0.6), seam: c("#22262b", 0.6), slot: c("#171a1d", 0.7), handle: c("#a9aeb1", 0.35),
  lampHead: { color: "#e6e5da", roughness: 0.2, lamp: { role: "head" } }, lampSmall: { color: "#dcdfde", roughness: 0.2, lamp: { role: "head" } }, lampTail: { color: "#d9b8ad", roughness: 0.25, lamp: { role: "tail" } }, lampStrip: c("#8d9498", 0.4),
  displayBox: c("#2b3035", 0.5), displayLit: c("#e0582c", 0.4), signWhite: c("#f4f4f2", 0.4), signGreen: c("#2f9a55", 0.5), plateRed: c("#c4202b", 0.4), label: c("#dedfdc", 0.5), stepYellow: c("#c79d1c", 0.6),
  rubber: c("#17181a", 0.85), recess: c("#1f2225", 0.8), bufferDark: c("#26292c", 0.7), bufferPlate: c("#36383a", 0.6), coupler: c("#2a2d30", 0.7), couplerSteel: c("#6d7276", 0.45), hose: c("#1c1e20", 0.8), cockRed: c("#c0232b", 0.5), cockYellow: c("#d99a1c", 0.5),
  exhaustPipe: c("#3a3c3e", 0.6), under: c("#25272a", 0.85), caseDark: c("#2f3235", 0.75), caseGrey: c("#46494b", 0.7),
  bogieFrame: c("#3a3936", 0.8), bogieLight: c("#4d4a45", 0.75), axleCover: c("#5b5751", 0.65), rubberSpring: c("#1b1c1e", 0.9), tread: c("#6a5c4d", 0.55), wheelPlate: c("#4c4540", 0.7),
};

// ---------------------------------------------------------------------------
// the bogie

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.08, 0, x, R);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(20, R, 0, x, R), side(s, 0.665, 0.8));
      cover(m, "wheelPlate", 14, R * 0.84, x, R, s, 0.8, 0.818);
    }
  });
}
/** A round cover on side s: its rim and outer face. */
function cover(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const ring = ngon(n, r, 0, x, y), [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, b, false);
  m.facets(mat, ring.slice(1, -1).flatMap((p, i): Vec3[] => [ring[0]!, p, ring[i + 2]!].map((q): Vec3 => [q[0], q[1], s * z1])), [0, 0, s]);
}
/** The motor bogie at xc: both axles driven, a beam dropped between the wheels, the track brake's shoes under it. */
export function rs1Bogie(m: MeshBuilder, xc: number): void {
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  /** An outline [x, y] for the right-hand half, turned about for the left. */
  const plate = (mat: string, k: number, p: readonly Pt[], s: number, z0: number, z1: number): void => {
    const q = p.map((v): [number, number] => [xc + k * v[0], v[1]]);
    extrude(m, mat, "z", k > 0 ? q : q.map((_, i): [number, number] => q[q.length - 1 - i]!), side(s, z0, z1));
  };
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const xa = xc + k * HALF;
        // the side beam from the middle down between the wheels and up over the axle
        plate("bogieFrame", k, [[0, 0.27], [0.3, 0.27], [0.5, 0.36], [0.5, 0.58], [0, 0.58]], s, 0.94, 1.12);
        plate("bogieFrame", k, [[0.5, 0.36], [0.62, 0.5], [1.3, 0.62], [1.3, 0.74], [0.5, 0.74]], s, 0.94, 1.12);
        // the swing arm with the axle's round cover on it, its spring blocks fore and aft
        plate("bogieLight", k, [[0.3, 0.2], [1.0, 0.16], [1.02, 0.4], [0.78, 0.42], [0.3, 0.29]], s, 1.0, 1.1);
        cover(m, "bogieLight", 12, 0.155, xa, R, s, 0.86, 1.16);
        cover(m, "axleCover", 12, 0.112, xa, R, s, 1.16, 1.2);
        for (const g of [-0.2, 0.2]) m.prism("rubberSpring", ngon(6, 0.078, 0, xa + g, s * 1.05), 0.47, 0.64, false);
        block(m, "bogieLight", xa - 0.27, xa + 0.27, 0.43, 0.48, ...side(s, 0.98, 1.13));
        // the brake's calliper, the sand pipe ahead of the wheel from its box under the skirt
        block(m, "caseDark", xa - k * 0.5 - 0.06, xa - k * 0.5 + 0.06, 0.24, 0.55, ...side(s, 0.6, 0.93));
        const xs = xa + k * 0.47;
        block(m, "caseGrey", xs - 0.13, xs + 0.13, 0.43, 0.64, ...side(s, 1.06, 1.34));
        m.rod("bogieFrame", [xs, 0.44, s * 1.16], [xs, 0.27, s * 1.1], 0.026, 4, false);
        m.rod("bogieFrame", [xs, 0.27, s * 1.1], [xa + k * 0.42, 0.13, s * 0.8], 0.026, 4, false);
      }
      m.scope("track brake", () => {
        // the shoe over the rail with its poles, hung on the beam
        extrude(m, "bogieLight", "z", [[xc - 0.6, 0.03], [xc + 0.6, 0.03], [xc + 0.44, 0.1], [xc - 0.44, 0.1]], side(s, 0.7, 0.86));
        for (let i = 0; i < 2; i++) block(m, "caseGrey", xc - 0.4 + i * 0.41, xc - 0.4 + i * 0.41 + 0.39, 0.045, 0.14, ...side(s, 0.86, 0.885));
        block(m, "bogieFrame", xc - 0.43, xc + 0.43, 0.1, 0.17, ...side(s, 0.7, 0.9));
        for (const x of [-0.34, 0.34]) extrude(m, "bogieFrame", "z", [[xc + x - 0.09, 0.17], [xc + x + 0.09, 0.17], [xc + x + 0.04, 0.3], [xc + x - 0.04, 0.3]], side(s, 0.8, 0.95));
      });
      m.scope("suspension", () => {
        for (const x of [-0.3, 0.3]) {
          m.loft("rubberSpring", ngon(8, 0.17, 0, xc + x, s * 0.98), 0.58, ngon(8, 0.2, 0, xc + x, s * 0.98), 0.68, false);
          m.loft("rubberSpring", ngon(8, 0.2, 0, xc + x, s * 0.98), 0.68, ngon(8, 0.16, 0, xc + x, s * 0.98), 0.79, false);
        }
        // the upright damper outside, the hoses along the beam
        m.rod("bogieLight", [xc + 0.35, 0.26, s * 1.2], [xc + 0.35, 0.6, s * 1.2], 0.042, 8);
        block(m, "bogieLight", xc + 0.22, xc + 0.4, 0.26, 0.31, ...side(s, 1.1, 1.24));
        m.rod("hose", [xc - 0.62, 0.3, s * 1.17], [xc - 0.5, 0.47, s * 1.17], 0.018, 4, false);
        m.rod("hose", [xc - 0.5, 0.47, s * 1.17], [xc - 0.05, 0.5, s * 1.17], 0.018, 4, false);
        m.rod("hose", [xc - 0.05, 0.5, s * 1.17], [xc + 0.12, 0.6, s * 1.17], 0.018, 4, false);
        m.rod("hose", [xc + 0.04, 0.31, s * 1.16], [xc + 0.1, 0.6, s * 1.16], 0.016, 4, false);
        block(m, "caseGrey", xc - 0.18, xc - 0.1, 0.22, 0.34, ...side(s, 1.12, 1.17));
      });
    }
    for (const x of [-0.24, 0.24]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.33, 0.55, -0.94, 0.94);
    for (const k of [-1, 1]) block(m, "bogieFrame", Math.min(xc + k * 1.24, xc + k * 1.3), Math.max(xc + k * 1.24, xc + k * 1.3), 0.63, 0.73, -0.94, 0.94);
    // the gear fills the frame, so that no daylight shows under the floor
    block(m, "caseDark", xc - 0.42, xc + 0.42, 0.28, 0.72, -0.58, 0.58);
  });
  m.scope("final drives", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.25, 0, xc + k * (HALF - 0.05), 0.42); m.sweep("caseDark", "z", c, -0.24, c, 0.24); } });
}
