// What the Pioneer Zephyr's three cars share (pioneerZephyr.ts): the section and its
// heights, the paints, the corrugated stainless sheathing drawn as real ridges, the
// doors' seams and rails, and the General Steel Castings trucks. Measured from the Railway
// Age drawing and from a camera fitted to the preserved train
// (assets/pioneer-zephyr/SOURCES.md). See docs/models/pioneer-zephyr.md.
//
// The corrugation is continuous: eight round flutes between the belt and the window sill, the
// belt's fine ribs under them, the belly's and the roof's ribs. A flat car needs only one
// strip a flute from end to end, so a whole band costs less than the patches it replaced.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { extrude, paint } from "./dieselParts.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { halfSlice, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";

export const PAL = {
  ss: paint("#c3c8cb", 0.3),
  ssDark: paint("#83888c", 0.4),
  ssFlute: paint("#51565a", 0.45),
  ssRib: paint("#d9dde0", 0.25),
  /** The corrugated sides' mean tone, for the distant model. */
  ssFar: paint("#a4a9ad", 0.4),
  zBlack: paint("#1f2022"),
  grille: paint("#1b1d1f", 0.8),
  plateRed: paint("#c8322b"),
  plateWhite: paint("#eeeeea"),
  under: paint("#2a2c2f", 0.85),
  truckGrey: paint("#a7abab", 0.6),
  /** The joints' covers are ribbed stainless sheets. */
  bellows: paint("#8d9296", 0.45),
  /** The markers' green side lens and the tail's white back-up lamp: not lit by the game. */
  markerGreen: paint("#2c8f6b", 0.3),
  backLamp: paint("#eceee8", 0.25),
};

/** The section every car shares, 9 ft 1 in wide: the belt's foot (A), its top (Y), the gutter (S), the crown (C). */
export const SEC = { W: 1.385, Y: 1.22, S: 2.8, C: 3.48, lean: 0.975, arc: 16, B: 0.38, wl: 1.22, A: 0.98, wa: 1.37 } as const;
/** The window band: its sill and its head under the gutter. */
export const SILL = 2.04;
export const HEAD = 2.76;
/** The cowl over the engine room stands this high; the plain roof 0.29 m lower (12 ft 1 in and 11 ft 2 in on the drawing). */
export const COWL = 3.77;

/** One corrugation: from y0 to y1. */
export type Rib = readonly [number, number];
const evenRibs = (y0: number, y1: number, n: number): Rib[] => Array.from({ length: n }, (_, i): Rib => [y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n]);
/** The eight round flutes under the windows, the belt's fine ribs, the belly's. */
export const FLUTES: readonly Rib[] = evenRibs(1.235, 2.02, 8);
export const BELT_RIBS: readonly Rib[] = evenRibs(0.99, 1.225, 4);
const BELLY_RIBS: readonly Rib[] = evenRibs(0.4, 0.97, 6);
/** How far the flutes, the belt and the roof's ribs stand off the skin. */
export const FLUTE_PROUD = 0.026;
export const BELT_PROUD = 0.018;
const ROOF_PROUD = 0.016;
/** Every rib's foot, just inside the skin so that no light shows under it. */
export const FOOT = -0.003;

/** The mouldings along the sill and the gutter over the windows. */
export const MOULDINGS: readonly Rib[] = [[SILL - 0.015, SILL + 0.022], [HEAD + 0.0, HEAD + 0.036]];

/** A corrugation's cross-section: [share of its height, share of its depth], bottom up. */
export const RIB_FORM: readonly Pt[] = [[0, 0], [0.34, 1], [0.78, 1], [1, 0]];
/** Its three faces' paints, bottom up: the shaded under side, the bright crown, the upper side. */
export const RIB_PAINT: readonly string[] = ["ssFlute", "ssRib", "ss"];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];

/** A strip between two rails of points, every quad facing along its `out`. */
export function strip(m: MeshBuilder, mat: string, lo: readonly Vec3[], hi: readonly Vec3[], out: (i: number) => Vec3): void {
  for (let i = 0; i + 1 < lo.length; i++) m.facets(mat, [lo[i]!, lo[i + 1]!, hi[i + 1]!, lo[i]!, hi[i + 1]!, hi[i]!], out(i));
}

/** Corrugations along the straight side from d0 to d1, both ends closed. */
export function sideRibs(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, ribs: readonly Rib[], proud: number): void {
  const e = Math.sign(X(0) - X(1));
  for (const [y0, y1] of ribs) {
    const P = (d: number, k: number): Vec3 => {
      const y = y0 + (y1 - y0) * RIB_FORM[k]![0];
      const q = sideAt(b, d, y, s);
      return add([X(d), y, q.z], mul(q.n, FOOT + (proud - FOOT) * RIB_FORM[k]![1]));
    };
    const n = sideAt(b, d0, (y0 + y1) / 2, s).n;
    for (let k = 0; k < 3; k++) strip(m, RIB_PAINT[k]!, [P(d0, k), P(d1, k)], [P(d0, k + 1), P(d1, k + 1)], () => n);
    for (const [d, dir] of [[d0, e], [d1, -e]] as const) m.facets("ssDark", [P(d, 0), P(d, 1), P(d, 2), P(d, 0), P(d, 2), P(d, 3)], [dir, 0, 0]);
  }
}

/** A gap in the flutes: from d0 to d1, over flutes i0 to i1 (counted from the belt). */
export interface FluteGap { d0: number; d1: number; i0: number; i1: number }

/** The sheathing under the windows from d0 to d1: the flutes, broken only where `gaps` say, and the belt's ribs and mouldings, broken at `doors`. */
export function sideSheath(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, gaps: readonly FluteGap[], doors: ReadonlyArray<readonly [number, number]>): void {
  const runs = (cuts: ReadonlyArray<readonly [number, number]>): Array<[number, number]> => {
    const out: Array<[number, number]> = [];
    let from = d0;
    for (const [p, q] of [...cuts].sort((u, v) => u[0] - v[0])) { if (p > from + 0.02) out.push([from, p]); from = Math.max(from, q); }
    if (d1 > from + 0.02) out.push([from, d1]);
    return out;
  };
  m.scope("fluting", () => FLUTES.forEach((r, i) => {
    const cuts = [...doors, ...gaps.filter((g) => i >= g.i0 && i <= g.i1).map((g): [number, number] => [g.d0, g.d1])];
    for (const [p, q] of runs(cuts)) sideRibs(m, b, X, s, p, q, [r], FLUTE_PROUD);
  }));
  m.scope("belt", () => { for (const [p, q] of runs(doors)) sideRibs(m, b, X, s, p, q, BELT_RIBS, BELT_PROUD); });
  m.scope("mouldings", () => { for (const [p, q] of runs(doors)) sideRibs(m, b, X, s, p, q, MOULDINGS, 0.022); });
}

/** The belly's ribs over the skirt folding in under the car, from d0 to d1. */
export function bellyRibs(m: MeshBuilder, X: (d: number) => number, s: number, d0: number, d1: number): void {
  const len = Math.hypot(SEC.A - SEC.B, SEC.wa - SEC.wl);
  const n: Vec3 = [0, -(SEC.wa - SEC.wl) / len, (s * (SEC.A - SEC.B)) / len];
  const P = (d: number, y: number, off: number): Vec3 => add([X(d), y, s * (SEC.wl + ((SEC.wa - SEC.wl) * (y - SEC.B)) / (SEC.A - SEC.B))], mul(n, off));
  m.scope("belly", () => {
    for (const [y0, y1] of BELLY_RIBS) {
      const ym = (y0 + y1) / 2;
      strip(m, "ssDark", [P(d0, y0, FOOT), P(d1, y0, FOOT)], [P(d0, ym, 0.014), P(d1, ym, 0.014)], () => n);
      strip(m, "ss", [P(d0, ym, 0.014), P(d1, ym, 0.014)], [P(d0, y1, FOOT), P(d1, y1, FOOT)], () => n);
    }
  });
}

/** The roof's corrugations on side s through the stations `ds`: a ridge over each arc segment from k0 up to k1 (0 at the gutter, SEC.arc at the crown). */
export function roofRibs(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, ds: readonly number[], k0: number, k1: number): void {
  const first = 4 + b.edges(0).length;
  const slices = ds.map((d) => halfSlice(b, d));
  for (let k = k0; k < k1; k++) {
    const seg = (i: number): { a: Vec3; r: Vec3; c: Vec3; n: Vec3 } => {
      const [p, q] = [slices[i]![first + k]!, slices[i]![first + k + 1]!];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n: Vec3 = [0, (p[0] - q[0]) / len, (s * (q[1] - p[1])) / len];
      const x = X(ds[i]!);
      const at = (t: number, off: number): Vec3 => add([x, p[1] + (q[1] - p[1]) * t, s * (p[0] + (q[0] - p[0]) * t)], mul(n, off));
      return { a: at(0.02, FOOT), r: at(0.45, ROOF_PROUD), c: at(0.98, FOOT), n };
    };
    const rows = ds.map((_, i) => seg(i));
    strip(m, "ssDark", rows.map((r) => r.a), rows.map((r) => r.r), (i) => rows[i]!.n);
    strip(m, "ss", rows.map((r) => r.r), rows.map((r) => r.c), (i) => rows[i]!.n);
    // both ends closed
    const e = Math.sign(X(0) - X(1));
    for (const [r, dir] of [[rows[0]!, e], [rows[rows.length - 1]!, -e]] as const) m.facets("ssDark", [r.a, r.r, r.c], [dir, 0, 0]);
  }
}

/** A smooth lettering panel let into the middle flutes, its lettering on it (none on a panel lettered by its caller). */
export function letterPanel(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, i0: number, i1: number, lines: ReadonlyArray<{ text: string; y: number; h: number; wide: number }>): FluteGap {
  m.scope("lettering", () => {
    sidePanel(m, b, X, s, "ss", d0, d1, FLUTES[i0]![0], FLUTES[i1]![1], 0.018, 0.017);
    // broad letters, nearly as wide as high, reading left to right from outside
    const dir = Math.sign(X(0) - X(1));
    for (const l of lines) {
      const w = l.h * l.wide, gap = l.h * 0.33, width = strokeWidth(l.text, w, gap);
      const tris = strokeText(l.text, -width / 2, l.y - l.h / 2, l.h, w, gap, false, l.h * 0.21).map(([u, v]): Pt => [(d0 + d1) / 2 - dir * s * u, v]);
      sideDecal(m, b, X, s, "zBlack", tris, 0.022);
    }
  });
  return { d0, d1, i0, i1 };
}

/** A bent grab rail standing off the side at d, from y0 to y1. */
export function grabRail(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d: number, y0: number, y1: number): void {
  const p = (y: number, off: number): Vec3 => { const q = sideAt(b, d, y, s); return add([X(d), y, q.z], mul(q.n, off)); };
  m.scope("grab rail", () => {
    m.rod("handrail", p(y0, 0.045), p(y1, 0.045), 0.013, 5);
    for (const y of [y0, y1]) m.rod("handrail", p(y, 0.0), p(y, 0.055), 0.012, 5);
  });
}

/** A door that does not open in the game: its seams over the flutes running across it, its window, its kick plate and rails. */
export function fixedDoor(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, windows: ReadonlyArray<readonly [number, number]>, bars: number, rails: boolean): void {
  const k = 0.016;
  m.scope("door", () => {
    for (const [a, e] of [[d0, d0 + k], [d1 - k, d1]] as const) {
      sidePanel(m, b, X, s, "ssFlute", a, e, 1.245, SILL - 0.03, 0.03, 0.02);
      sidePanel(m, b, X, s, "ssFlute", a, e, SILL + 0.03, HEAD - 0.01, 0.006, 0.004);
    }
    sidePanel(m, b, X, s, "ss", d0 + k, d1 - k, FLUTES[0]![0], FLUTES[0]![1], 0.024, 0.02);
    for (const [w0, w1] of windows) {
      sidePanel(m, b, X, s, "ssDark", w0, w1, SILL + 0.05, HEAD - 0.03, 0.008, 0.006);
      sidePanel(m, b, X, s, "glass", w0 + 0.03, w1 - 0.03, SILL + 0.08, HEAD - 0.06, 0.013, 0.004);
      for (let i = 1; i <= bars; i++) {
        const y = SILL + 0.08 + ((HEAD - SILL - 0.14) * i) / (bars + 1);
        sidePanel(m, b, X, s, "ss", w0 + 0.03, w1 - 0.03, y - 0.011, y + 0.011, 0.02, 0.004);
      }
    }
    if (rails) for (const d of [d0 - 0.06, d1 + 0.06]) grabRail(m, b, X, s, d, 1.36, 2.5);
  });
}

// ---------------------------------------------------------------------------
// The trucks

/** Half the 8 ft wheelbase, and the shroud's half length over the riding trucks. */
const HALF_BASE = 1.219;
export const SHROUD = 1.7;

/**
 * A truck at model x xc on wheels of radius R: the roller-bearing boxes in their pedestals, the
 * wide pale equalizer bar slung between them, its coil springs, the brake rods. The motor truck shows
 * all of it under the skirt; the riding trucks wear a stainless shroud with rounded ends (`shroud`).
 */
export function zephyrTruck(m: MeshBuilder, xc: number, R: number, shroud: boolean): void {
  const N = 20, ay = R * Math.cos(Math.PI / N);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx;
      m.sweep("steel", "z", ngon(8, 0.08, 0, x, ay), -0.9, ngon(8, 0.08, 0, x, ay), 0.9);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(16, R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
        m.scope("axle box", () => extrude(m, "truckGrey", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.82, 1.09)));
        m.scope("box cover", () => extrude(m, "spring", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.09, 1.12)));
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const plate = (mat: string, pts: Pt[], z0: number, z1: number) => extrude(m, mat, "z", pts.map(([u, v]): [number, number] => [xc + u, v]), side(s, z0, z1));
      plate("bogie", [[-1.66, 0.64], [1.66, 0.64], [1.72, 0.82], [-1.72, 0.82]], 0.9, 1.02);
      for (const k of [-1, 1]) {
        const a = k * HALF_BASE;
        // the pedestal's two legs beside the box and the tie under it
        for (const [u0, u1] of [[a - 0.29, a - 0.18], [a + 0.18, a + 0.29]] as const) plate("truckGrey", [[u0, ay - 0.2], [u1, ay - 0.2], [u1, 0.64], [u0, 0.64]], 0.92, 1.05);
        plate("truckGrey", [[a - 0.29, ay - 0.26], [a + 0.29, ay - 0.26], [a + 0.29, ay - 0.2], [a - 0.29, ay - 0.2]], 0.92, 1.05);
        // the equalizer's arm, rising round its corner to the box
        const arm = (pts: Pt[]) => plate("truckGrey", k > 0 ? pts : pts.map(([u, v]): Pt => [-u, v]).reverse(), 1.06, 1.11);
        arm([[0.58, 0.15], [0.8, 0.19], [0.71, 0.36], [0.58, 0.35]]);
        arm([[0.8, 0.19], [0.92, 0.34], [0.92, 0.6], [0.74, 0.6], [0.71, 0.36]]);
        // the brake hanger beyond the wheel and its pull rod
        if (!shroud) {
          plate("truckGrey", [[k * 1.68 - 0.05, 0.22], [k * 1.68 + 0.05, 0.22], [k * 1.68 + 0.05, 0.64], [k * 1.68 - 0.05, 0.64]], 0.96, 1.04);
          m.rod("truckGrey", [xc + k * 0.9, 0.24, s * 1.07], [xc + k * 1.76, 0.24, s * 1.07], 0.028, 6);
          coil(m, "spring", xc + k * 0.57, s * 1.0, 0.36, 0.66, 0.1, 3, 7);
        }
      }
      plate("truckGrey", [[-0.58, 0.15], [0.58, 0.15], [0.58, 0.35], [-0.58, 0.35]], 1.06, 1.11);
      plate("bogie", [[-0.4, 0.42], [0.4, 0.42], [0.4, 0.64], [-0.4, 0.64]], 0.86, 0.94);
    }
    for (const u of [-0.32, 0.32]) block(m, "bogie", xc + u - 0.1, xc + u + 0.1, 0.5, 0.78, -0.9, 0.9);
    for (const u of [-1.68, 1.68]) block(m, "bogie", xc + u - 0.04, xc + u + 0.04, 0.66, 0.8, -0.9, 0.9);
    if (!shroud) for (const k of [-1, 1]) m.sweep("bogie", "z", ngon(10, 0.27, 0, xc + k * 0.7, ay + 0.05), -0.55, ngon(10, 0.27, 0, xc + k * 0.7, ay + 0.05), 0.55);
  });
  if (!shroud) return;
  m.scope("shroud", () => {
    const [y0, y1] = [0.36, 0.89];
    for (const s of [-1, 1]) {
      // the plan: straight along the side, a quarter round at either end
      const plan: Pt[] = [[-SHROUD, 0.98], [-SHROUD + 0.04, 1.14], [-SHROUD + 0.14, 1.24], [-SHROUD + 0.3, 1.28], [SHROUD - 0.3, 1.28], [SHROUD - 0.14, 1.24], [SHROUD - 0.04, 1.14], [SHROUD, 0.98]];
      const lo = plan.map(([u, z]): Vec3 => [xc + u, y0, s * z]), hi = plan.map(([u, z]): Vec3 => [xc + u, y1, s * z]);
      const n = (i: number): Vec3 => [plan[i]![1] - plan[i + 1]![1], 0, s * (plan[i + 1]![0] - plan[i]![0])];
      strip(m, "ss", lo, hi, n);
      const back = (p: Vec3): Vec3 => [xc + (p[0] - xc) * 0.985, p[1], p[2] - s * 0.03];
      strip(m, "ssDark", lo.map(back), hi.map(back), (i) => mul(n(i), -1));
      strip(m, "ss", hi.map(back), hi, () => [0, 1, 0]);
      strip(m, "ssDark", lo.map(back), lo, () => [0, -1, 0]);
      for (const u of [-0.42, 0.42]) block(m, "ssDark", xc + u - 0.01, xc + u + 0.01, y0 + 0.01, y1 - 0.01, ...side(s, 1.27, 1.284));
      // the oval cover over the middle
      const oval = (a: number, c: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => [xc + a * Math.cos((i * Math.PI) / 6), 0.64 + c * Math.sin((i * Math.PI) / 6)]);
      extrude(m, "ssDark", "z", oval(0.27, 0.15), side(s, 1.27, 1.288));
      extrude(m, "ssRib", "z", oval(0.23, 0.115), side(s, 1.28, 1.31));
    }
  });
}
