// The LMS Coronation class Pacific (2'C1' h4, William Stanier, 1937) in its
// streamlined casing, with its ten ton tender, drawn on the steam kit
// (steamLoco.ts) from photographs of 6229 'Duchess of Hamilton' and 6220
// 'Coronation' (assets/lms-coronation/SOURCES.md). Four of the photographs were
// solved together as cameras from the known axles, buffers and height; the
// casing's profile, sections, skirt and paint were read through them.
//
// `crimson` is 6229 as re-streamlined, crimson lake with gold bands; `blue` is
// 6220 as built, Caledonian blue with silver bands: the same bands on the same
// casing, fanning out from a point over the front coupling. `black` is 6245 as
// built in the war, without the bands; `grey` is 6229 in its undercoat of 1938. The engines without the casing are
// lmsDuchess.ts.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front buffer heads), y up from the rail top.
// See docs/models/uk-trains.md and docs/models/recognisable-steam.md.

import { ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { BUFFER_Y, STEAM_PALETTE, type Pt, type Steam } from "./steamParts.ts";
import { at, cut, fan, sideText, wall, type Tab, type V } from "./lnerA4.ts";
import { wheelBlocks } from "./lodSteam.ts";
import { LOD_GLASS, LOD_PALETTE, fitParts, lodPolygon, lodRoofBox, lodSideBox, type LodPart } from "./lodKit.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

export interface CoronationLivery {
  paint: string;
  band: MaterialSpec;
  seam: string;
  number: string;
  name: string;
  /** The crown over 6220's nameplate. */
  crown: boolean;
  wheel: string;
  /** Without the four bands (the war's plain black); the figures and letters keep `band`. */
  plain?: boolean;
}

/** The streamlined liveries (WORLD_STEAM keys). */
export const CORONATION_LIVERIES: Record<string, CoronationLivery> = {
  crimson: { paint: "#6d141c", band: { color: "#c58a2c", metallic: 0.2, roughness: 0.4 }, seam: "#4c0d13", number: "6229", name: "DUCHESS OF HAMILTON", crown: false, wheel: "#1b1b1d" },
  blue: { paint: "#1f4a80", band: { color: "#c9ced2", metallic: 0.2, roughness: 0.4 }, seam: "#15345c", number: "6220", name: "CORONATION", crown: true, wheel: "#1f4a80" },
  // 6245 as built in 1943: plain black, yellow figures
  black: { paint: "#232427", band: { color: "#d8ac3a", metallic: 0.1, roughness: 0.45 }, seam: "#121315", number: "6245", name: "CITY OF LONDON", crown: false, wheel: "#1b1b1d", plain: true },
  // 6229 in the works' grey it ran in for some weeks of 1938, the bands in a lighter grey
  grey: { paint: "#7f8386", band: { color: "#cfd2d3", metallic: 0.1, roughness: 0.45 }, seam: "#5c6063", number: "6229", name: "DUCHESS OF HAMILTON", crown: false, wheel: "#1b1b1d" },
};

function palette(l: CoronationLivery): Record<string, MaterialSpec> {
  return {
    paint: mat(l.paint, 0.35),
    band: l.band,
    seam: mat(l.seam, 0.5),
    black: mat("#18181a", 0.75),
    dark: mat("#101012", 0.95),
    trim: { color: "#c4c5c4", metallic: 0.4, roughness: 0.35 },
    wheel: mat(l.wheel, 0.6),
    frame: mat("#1b1b1d", 0.75),
    tyre: { color: "#b5b1a4", metallic: 0.4, roughness: 0.4 },
    red: mat("#c3331c", 0.6),
    copper: { color: "#9a5b35", metallic: 0.4, roughness: 0.5 },
    rubber: mat("#2b2d30", 0.95),
    headMetal: { color: "#8f8f8a", metallic: 0.4, roughness: 0.4 },
    coal: { color: "#2a2b2e", metallic: 0.1, roughness: 0.8 },
  };
}

// --- the engine -----------------------------------------------------------------------------------

/** Bogie (3 ft wheels, 7 ft 6 in apart), the drivers (6 ft 9 in, 7 ft 3 in apart), the trailing axle (3 ft 9 in): 37 ft in all. */
export const CORONATION_AXLES = { lead: [1.68, 3.966], coupled: [5.642, 7.852, 10.062], trail: 12.958 } as const;
export const CORONATION_WHEELS = { lead: 0.914, driver: 2.057, trail: 1.143, tender: 1.295 } as const;
const { lead: LEAD_D, driver: DRIVER_D, trail: TRAIL_D } = CORONATION_WHEELS;
/** Over the buffers with the tender: 73 ft 9 3/4 in. */
export const CORONATION_LENGTH = 22.5;
export const CORONATION_END = 15;
const END = CORONATION_END;
/** Where the casing starts to spread into the cab, the cab's front corner, its rear edge. */
const WEDGE = 12.3, CAB0 = 13.3, CAB1 = 14.9;
const CAB_HALF = 1.345;
const TOP = 3.84;

/** The casing's half section behind the nose, [z, y] from the crown down; the paint's bands lie between rows. */
const SECTION: readonly Pt[] = [
  [0, TOP], [0.28, 3.825], [0.5, 3.77], [0.7, 3.67], [0.83, 3.53], [0.93, 3.33], [1.0, 3.08], [1.04, 2.86], [1.055, 2.74], [1.07, 2.6], [1.075, 2.57],
  [1.09, 2.42], [1.1, 2.39], [1.15, 2.33], [1.23, 2.285], [1.31, 2.23], [1.37, 2.15], [1.388, 2.08], [1.39, 1.95],
];
/** The rows below, down to the tuck under the front. */
const LOWER: readonly Pt[] = [[1.39, 1.76], [1.39, 1.57], [1.39, 1.25], [1.39, 1.02], [1.375, 0.93], [1.33, 0.86], [1.24, 0.8]];
const NOSE_ROWS: readonly Pt[] = [...SECTION, ...LOWER];
/** The cab's half section, row for row with SECTION: the crown, flat slanting roof sides, the eave, upright sides. */
const CAB: readonly Pt[] = SECTION.map(([, y], i): Pt => (i === 0 ? [0, TOP] : i === 1 ? [0.3, 3.815] : i === 2 ? [0.55, 3.72] : i === 3 ? [0.8, 3.6] : i === 4 ? [1.07, 3.46] : i === 5 ? [CAB_HALF, 3.31] : [CAB_HALF, y]));
/** The rows the four bands start and end at. */
const BAND_ROWS: ReadonlyArray<readonly [number, number]> = [[7, 8], [9, 10], [11, 12], [15, 17]];
const banded = (i: number): boolean => BAND_ROWS.some(([a, b]) => i >= a && i < b);

/** The nose on the centre line: x at a height, from under the front up over the smokebox to the chimney. */
export const CORONATION_NOSE: Tab = [
  [0.8, 0.3], [0.86, 0.24], [0.93, 0.205], [1.02, 0.19], [1.25, 0.175], [1.57, 0.18], [1.84, 0.2], [1.98, 0.23], [2.15, 0.265], [2.39, 0.32], [2.6, 0.37], [2.75, 0.41],
  [2.95, 0.52], [3.08, 0.62], [3.2, 0.74], [3.37, 0.94], [3.53, 1.2], [3.67, 1.55], [3.77, 1.9], [3.825, 2.2], [TOP, 2.5],
];
/** By height: where the nose's plan meets the straight side, and how square the plan's curve is. */
const NOSE_END: Tab = [[2.1, 1.75], [3.0, 2.05], [TOP, 2.5]];
const NOSE_POWER: Tab = [[2.1, 2.55], [2.4, 2.4], [3.0, 2.2]];

/** The nose's x at height y, a share q of the section's half width out from the centre line. */
export function noseX(q: number, y: number): number {
  const p = at(NOSE_POWER, y), x0 = at(CORONATION_NOSE, y);
  return x0 + (at(NOSE_END, y) - x0) * (1 - Math.max(0, 1 - q ** p) ** (1 / p));
}

/** The nose's x at (z, y). */
function frontAt(z: number, y: number): number {
  const rows = NOSE_ROWS;
  let w = 1.39;
  for (let i = 0; i + 1 < rows.length; i++) {
    const [a, b] = [rows[i]!, rows[i + 1]!];
    if (y <= a[1] && y >= b[1]) { w = a[0] + ((a[1] - y) / (a[1] - b[1])) * (b[0] - a[0]); break; }
  }
  return noseX(Math.min(1, Math.abs(z) / w), y);
}

/** The bands on the nose, [out from the centre line, height] of their upper and lower edges: read off the head-on photograph. */
export const CORONATION_FAN: ReadonlyArray<{ top: Tab; low: Tab }> = [
  { top: [[0, 1.61], [0.007, 1.7], [0.037, 1.94], [0.09, 2.165], [0.17, 2.352], [0.279, 2.503], [0.46, 2.65], [0.643, 2.75], [0.822, 2.82], [1.0, 2.86]], low: [[0, 1.57], [0.015, 1.7], [0.06, 1.92], [0.126, 2.126], [0.207, 2.268], [0.317, 2.411], [0.463, 2.525], [0.645, 2.625], [0.824, 2.7], [1.0, 2.74]] },
  { top: [[0, 1.58], [0.037, 1.715], [0.1, 1.92], [0.171, 2.09], [0.283, 2.23], [0.466, 2.373], [0.646, 2.484], [0.826, 2.562], [1.03, 2.6]], low: [[0, 1.565], [0.037, 1.69], [0.1, 1.885], [0.171, 2.055], [0.283, 2.198], [0.466, 2.341], [0.646, 2.452], [0.826, 2.532], [1.03, 2.57]] },
  { top: [[0, 1.575], [0.083, 1.79], [0.172, 1.97], [0.283, 2.095], [0.469, 2.227], [0.65, 2.32], [0.83, 2.375], [1.05, 2.42]], low: [[0, 1.555], [0.083, 1.76], [0.172, 1.937], [0.283, 2.062], [0.469, 2.195], [0.65, 2.288], [0.83, 2.345], [1.05, 2.39]] },
  { top: [[0, 1.565], [0.075, 1.717], [0.173, 1.886], [0.284, 2.003], [0.47, 2.107], [0.654, 2.175], [0.837, 2.21], [1.02, 2.23]], low: [[0, 1.54], [0.096, 1.65], [0.195, 1.755], [0.322, 1.88], [0.47, 1.965], [0.654, 2.035], [0.838, 2.068], [1.02, 2.08]] },
];

/** The skirt's lower edge behind the nose: the opening over the drivers, down again to the cab. */
export const CORONATION_SKIRT: Tab = [
  [3.3, 0.8], [3.76, 0.87], [3.95, 0.97], [4.07, 1.09], [4.15, 1.27], [4.24, 1.46], [4.42, 1.6], [4.72, 1.67], [5.2, 1.68], [10.5, 1.68], [10.85, 1.64], [11.1, 1.53], [11.35, 1.35], [11.6, 1.17], [11.8, 1.04], [12.0, 0.98], [12.3, 0.97], [CAB1, 0.97],
];

/** The casing's half width under the shoulder, drawn in to the cab. */
const sideHalf = (x: number): number => at([[WEDGE, 1.39], [CAB0, CAB_HALF]], x);

function upperRing(x: number): Pt[] {
  if (x <= WEDGE) return SECTION.map(([z, y]): Pt => [z, y]);
  const k = Math.min(1, (x - WEDGE) / (CAB0 - WEDGE));
  return SECTION.map(([z, y], i): Pt => [z + (CAB[i]![0] - z) * k, y + (CAB[i]![1] - y) * k]);
}

/** The casing's half width at (x, y) behind the nose. */
function skinZ(x: number, y: number): number {
  const r = upperRing(x);
  for (let i = 0; i + 1 < r.length; i++) {
    const [a, b] = [r[i]!, r[i + 1]!];
    if (y <= a[1] + 1e-9 && y >= b[1] - 1e-9) return a[0] + ((a[1] - y) / Math.max(1e-9, a[1] - b[1])) * (b[0] - a[0]);
  }
  return sideHalf(x);
}

const same = (a: Vec3, b: Vec3): boolean => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6;

/** A quad on both sides, listed facing out on the right; its doubled corners dropped. */
function quad(m: MeshBuilder, material: string, q: readonly Vec3[]): void {
  const p = q.filter((v, i) => !same(v, q[(i + 1) % q.length]!));
  if (p.length >= 3) for (const s of [-1, 1]) fan(m, material, p, s);
}

const NOSE_COLS = [0, 0.035, 0.08, 0.14, 0.22, 0.32, 0.43, 0.55, 0.67, 0.78, 0.88, 0.95, 1] as const;

function nose(t: Steam, l: CoronationLivery): void {
  const m = t.m;
  m.scope("streamlined nose", () => {
    for (let i = 0; i + 1 < NOSE_ROWS.length; i++) for (let k = 0; k + 1 < NOSE_COLS.length; k++) {
      const P = (ii: number, kk: number): V => {
        const [w, y] = NOSE_ROWS[ii]!, q = NOSE_COLS[kk]!;
        return { p: [t.X(noseX(q, y)), y, q * w], u: q * w, v: y };
      };
      const [a, b, c, d] = [P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)];
      for (const tri of [[a, b, c], [a, c, d]]) {
        if (same(tri[0]!.p, tri[1]!.p) || same(tri[1]!.p, tri[2]!.p) || same(tri[2]!.p, tri[0]!.p)) continue;
        let rest: V[][] = [tri];
        for (const f of l.plain ? [] : CORONATION_FAN) {
          const next: V[][] = [];
          for (const piece of rest) {
            const under = cut(piece, (q) => at(f.top, q.u) - q.v);
            if (under.no.length) next.push(under.no);
            if (!under.yes.length) continue;
            const on = cut(under.yes, (q) => q.v - at(f.low, q.u));
            if (on.yes.length) for (const s of [-1, 1]) fan(m, "band", on.yes.map((q) => q.p), s);
            if (on.no.length) next.push(on.no);
          }
          rest = next;
        }
        for (const piece of rest) for (const s of [-1, 1]) fan(m, "paint", piece.map((q) => q.p), s);
      }
    }
  });
}

function casing(t: Steam, l: CoronationLivery): void {
  const m = t.m;
  m.scope("streamlined casing", () => {
    // from the nose's edge straight back, then spreading into the cab
    const xs = [WEDGE, CAB0, CAB1];
    const first = (i: number): Vec3 => [t.X(at(NOSE_END, SECTION[i]![1])), SECTION[i]![1], SECTION[i]![0]];
    for (let i = 0; i + 1 < SECTION.length; i++) {
      const P = (k: number, ii: number): Vec3 => { const r = upperRing(xs[k]!)[ii]!; return [t.X(xs[k]!), r[1], r[0]]; };
      const name = banded(i) && !l.plain ? "band" : "paint";
      quad(m, name, [first(i), P(0, i), P(0, i + 1), first(i + 1)]);
      quad(m, name, [P(0, i), P(1, i), P(1, i + 1), P(0, i + 1)]);
      quad(m, name, [P(1, i), P(2, i), P(2, i + 1), P(1, i + 1)]);
    }
  });
  m.scope("skirt", () => {
    // the front's side with its tucked foot, then one plate over the opening
    const x0 = at(NOSE_END, 1), tuck = 3.3, gone = 4.07;
    const rows = [SECTION[SECTION.length - 1]!, ...LOWER];
    const xs = [x0, ...new Set([...CORONATION_SKIRT.map(([x]) => x), WEDGE, CAB0])].sort((a, b) => a - b);
    const ring = (x: number): Pt[] => {
      const low = at(CORONATION_SKIRT, x), w = sideHalf(x);
      const k = x <= tuck ? 1 : Math.max(0, 1 - (x - tuck) / (gone - tuck));
      return rows.map(([z, y]): Pt => [w - (1.39 - z) * k, Math.max(low, x <= tuck ? y : y >= 1.02 ? y : low + (y - 0.8) * k)]);
    };
    wall(t, "paint", xs, xs.map(ring));
    // its thickness and its inside
    const foot = (x: number): Pt => { const r = ring(x); return r[r.length - 1]!; };
    wall(t, "trim", xs, xs.map((x): Pt[] => { const f = foot(x); return [f, [f[0] - 0.025, f[1]]]; }));
    wall(t, "dark", xs, xs.map((x): Pt[] => { const f = foot(x); return [[sideHalf(x) - 0.03, 2.13], [f[0] - 0.025, f[1]]]; }), true);
    // the polished beading along the opening and the skirt
    const bead = xs.filter((x) => x >= gone - 1e-9);
    for (let i = 0; i + 1 < bead.length; i++) {
      const [a, b] = [bead[i]!, bead[i + 1]!];
      const e = (x: number): Vec3 => [t.X(x), at(CORONATION_SKIRT, x) + 0.005, sideHalf(x) + 0.001];
      for (const s of [-1, 1]) m.rod("trim", [e(a)[0], e(a)[1], s * e(a)[2]], [e(b)[0], e(b)[1], s * e(b)[2]], 0.017, 6, i === 0 || i + 2 === bead.length);
    }
    // the raised panel over the cylinder
    for (const s of [-1, 1]) t.sideBox("paint", s, 2.45, 4.0, 1.28, 1.76, 1.385, 1.402);
    // the oval works plate
    for (const s of [-1, 1]) {
      const oval = (k: number): Vec3[] => ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(7.9) + u * 0.075 * k, 1.84 + v * 0.1 * k, s * 1.4]);
      m.slab("band", oval(1), [0, 0, -s * 0.02]);
      const q = oval(0.78).map((p): Vec3 => [p[0], p[1], p[2] + s * 0.004]);
      m.facets("paint", q.slice(1, -1).flatMap((p, i) => [q[0]!, p, q[i + 2]!]), [0, 0, s]);
    }
  });
  m.scope("inside the casing", () => {
    // the boiler's and firebox's dark mass, so nothing shows through over the wheels
    t.box("dark", 1.9, 11.1, 0.98, 2.5, -0.46, 0.46);
    t.box("dark", 11.1, 12.2, 0.62, 2.5, -0.63, 0.63);
    for (const s of [-1, 1]) t.sideBox("black", s, 11.25, 11.9, 0.64, 1.3, 0.6, 1.05);
    // a ceiling over the drivers, and the floor of the front behind the bogie's wheels
    const ceiling = (x0: number, x1: number, y: number, w: number) => m.facets("dark", ([[x0, -1], [x1, -1], [x1, 1], [x0, -1], [x1, 1], [x0, 1]] as Pt[]).map(([x, k]): Vec3 => [t.X(x), y, k * w]), [0, -1, 0]);
    ceiling(4.0, 14.0, 2.12, 1.32);
    ceiling(1.5, 4.0, 1.0, 1.35);
    const pts = NOSE_COLS.map((q): Vec3 => [t.X(noseX(q, 0.8)), 0.803, q * 1.24]);
    for (const s of [-1, 1]) m.facets("dark", pts.slice(1).flatMap((p, i): Vec3[] => [[t.X(1.75), 0.803, 0], pts[i]!, p]).map((p): Vec3 => [p[0], p[1], s * p[2]]), [0, -1, 0]);
    t.box("dark", 1.0, 1.06, 0.62, 0.8, -0.5, 0.5);
  });
}

// --- on the casing --------------------------------------------------------------------------------

function chimney(t: Steam): void {
  const m = t.m;
  // the plan: round in front, drawn out to the rear
  const half: Pt[] = [[2.42, 0.03], [2.46, 0.12], [2.56, 0.19], [2.7, 0.23], [2.85, 0.235], [3.0, 0.21], [3.1, 0.15], [3.15, 0.04]];
  const plan = [...half, ...[...half].reverse().map(([x, z]): Pt => [x, -z])];
  const n = plan.length;
  const crown = (z: number): number => at(SECTION.slice(0, 4).map(([w, y]) => [w, y] as const), Math.abs(z));
  const rings = [
    plan.map(([x, z]): Vec3 => { const [xx, zz] = [x < 2.8 ? 2.8 + (x - 2.8) * 1.4 : 2.8 + (x - 2.8) * 2.9, z * 1.7]; return [t.X(xx), Math.min(crown(zz), xx < 2.5 ? at([[2.2, 3.822], [2.5, TOP]], xx) : TOP) - 0.012, zz]; }),
    plan.map(([x, z]): Vec3 => [t.X(x < 2.8 ? 2.8 + (x - 2.8) * 1.1 : 2.8 + (x - 2.8) * 1.7), 3.885, z * 1.2]),
    plan.map(([x, z]): Vec3 => [t.X(x), 3.99, z]),
  ];
  m.scope("chimney", () => {
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [a, b, c, d] = [rings[k]![i]!, rings[k]![j]!, rings[k + 1]![j]!, rings[k + 1]![i]!];
      m.facets("paint", [a, b, c, a, c, d], [(a[0] + b[0]) / 2 - t.X(2.8), 0.3, (a[2] + b[2]) * 2]);
    }
    const rim = rings[2]!, inner = rim.map(([x, y, z]): Vec3 => [t.X(2.79) + (x - t.X(2.79)) * 0.88, y, z * 0.86]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.facets("paint", [rim[i]!, rim[j]!, inner[j]!, rim[i]!, inner[j]!, inner[i]!], [0, 1, 0]);
    }
    for (let i = 0; i + 1 < half.length; i++) {
      const [a, b, c, d] = [inner[i]!, inner[i + 1]!, inner[n - 2 - i]!, inner[n - 1 - i]!];
      m.facets("dark", [a, b, c, a, c, d], [0, 1, 0]);
    }
    m.emit("smoke", [t.X(2.79), 3.99, 0], 0.22);
  });
}

function noseFittings(t: Steam, l: CoronationLivery): void {
  const m = t.m;
  m.scope("nose seam", () => {
    // the two doors over the smokebox meet on the centre line
    const ys = [1.72, 1.95, 2.15, 2.39, 2.6, 2.74, 2.86, 3.08, 3.33, 3.53, 3.67, 3.77];
    for (let i = 0; i + 1 < ys.length; i++) {
      const [a, b] = [ys[i]!, ys[i + 1]!];
      const q = (y: number, z: number): Vec3 => [t.X(noseX(0, y)) + 0.005, y + 0.002, z];
      m.facets("seam", [q(a, -0.006), q(a, 0.006), q(b, 0.006), q(a, -0.006), q(b, 0.006), q(b, -0.006)], [1, 0.4, 0]);
    }
  });
  m.scope("front grips", () => {
    const X = t.X(noseX(0, 3.0));
    // the doors' handle, the two short rails among the bands, the lamp brackets
    m.rod("trim", [X - 0.04, 3.0, 0], [X + 0.09, 3.02, 0], 0.03, 8);
    m.rod("trim", [X + 0.085, 3.05, 0], [X + 0.15, 2.83, 0], 0.022, 6);
    for (const s of [-1, 1]) {
      const x = t.X(frontAt(0.17, 2.1)) + 0.04;
      m.rod("trim", [x, 2.1, s * 0.09], [x, 2.1, s * 0.27], 0.011, 5);
      for (const z of [0.1, 0.26]) m.rod("trim", [x - 0.09, 2.1, s * z], [x, 2.1, s * z], 0.009, 4, false);
      for (const [y, z0, z1] of [[1.8, 0.34, 0.6], [1.31, 0.17, 0.42]] as const) {
        const f = frontAt(z1, y);
        t.sideBox("paint", s, f - 0.13, f + 0.06, y, y + 0.02, z0, z1);
      }
    }
    t.box("trim", 0.13, 0.19, 1.27, 1.5, -0.022, 0.022);
    t.box("trim", 0.08, 0.15, 1.3, 1.325, -0.05, 0.05);
  });
  m.scope("front coupling", () => {
    // the hook's dark recess, the hook, the coupling's loop below
    t.box("dark", 0.168, 0.3, 0.9, 1.22, -0.13, 0.13);
    t.box("steel", 0.12, 0.18, 1.0, 1.1, -0.03, 0.03);
    m.rod("steel", [t.X(0.13), 1.09, 0], [t.X(0.09), 1.17, 0], 0.03, 6);
    const w = 0.13, bar = (a: Vec3, b: Vec3) => m.rod("trim", a, b, 0.014, 5);
    bar([t.X(0.27), 0.8, -w], [t.X(0.2), 0.4, -w]);
    bar([t.X(0.27), 0.8, w], [t.X(0.2), 0.4, w]);
    bar([t.X(0.2), 0.4, -w], [t.X(0.2), 0.4, w]);
    bar([t.X(0.245), 0.66, -w], [t.X(0.245), 0.66, w]);
  });
  m.scope("vacuum pipe", () => {
    const hose: Vec3[] = [[t.X(0.24), 0.95, 0.24], [t.X(0.13), 0.98, 0.24], [t.X(0.06), 0.9, 0.245], [t.X(0.05), 0.72, 0.25], [t.X(0.08), 0.56, 0.255], [t.X(0.16), 0.46, 0.26]];
    for (let i = 0; i + 1 < hose.length; i++) m.rod("rubber", hose[i]!, hose[i + 1]!, 0.04, 8);
    m.rod("red", [t.X(0.22), 0.86, 0.26], [t.X(0.16), 0.42, 0.265], 0.022, 5);
    m.rod("steel", [t.X(0.1), 0.52, 0.26], [t.X(0.18), 0.4, 0.26], 0.05, 6);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.8635;
      const oval = (x: number, a: number, b: number, y = BUFFER_Y): Vec3[] => ngon(14, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(x), y + v * b, z + u * a]);
      const loft = (name: string, p: readonly Vec3[], q: readonly Vec3[]) => {
        for (let i = 0; i < 14; i++) {
          const j = (i + 1) % 14, a = ((i + 0.5) / 7) * Math.PI;
          m.facets(name, [p[i]!, p[j]!, q[j]!, p[i]!, q[j]!, q[i]!], [0, Math.sin(a), Math.cos(a)]);
        }
      };
      const cap = (name: string, p: readonly Vec3[], e: number) => m.facets(name, p.slice(1, -1).flatMap((v, i) => [p[0]!, v, p[i + 2]!]), [e, 0, 0]);
      // the fairing the buffer comes out of, widening back into the casing
      const f = [oval(0.13, 0.15, 0.165), oval(0.3, 0.185, 0.2), oval(0.55, 0.24, 0.235, 1.045), oval(0.95, 0.27, 0.24, 1.045)];
      for (let i = 0; i + 1 < f.length; i++) loft("paint", f[i]!, f[i + 1]!);
      cap("paint", f[0]!, 1);
      t.cylX("black", 0.03, 0.14, z, BUFFER_Y, 0.1, 10);
      // the oval heads, wider than high
      const [h0, h1] = [oval(0.0, 0.29, 0.175), oval(0.035, 0.305, 0.19)];
      cap("headMetal", h0, 1);
      loft("headMetal", h0, h1);
      cap("headMetal", h1, -1);
    }
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.86;
      t.box("paint", 0.26, 0.4, 1.2, 1.26, z - 0.07, z + 0.07);
      t.box("paint", 0.22, 0.45, 1.255, 1.5, z - 0.095, z + 0.095);
      t.box("paint", 0.25, 0.4, 1.5, 1.545, z - 0.075, z + 0.075);
      t.cylY("paint", 0.325, z, 1.545, 1.64, 0.055, 8);
      const h: Vec3[] = [[t.X(0.325), 1.55, z - 0.075], [t.X(0.325), 1.7, z - 0.05], [t.X(0.325), 1.7, z + 0.05], [t.X(0.325), 1.55, z + 0.075]];
      for (let i = 0; i < 3; i++) m.rod("paint", h[i]!, h[i + 1]!, 0.01, 4);
      t.cylX("trim", 0.16, 0.225, z, 1.375, 0.08, 10);
      const lens = ngon(10, 0.066, 0, z, 1.375);
      m.sweep("lampHead", "x", lens, t.X(0.17), lens, t.X(0.15));
      // the gold wing on the outer side
      if (l.plain) continue;
      const o = s * 0.959;
      const w = (x: number, y: number): Vec3 => [t.X(x), y, o];
      m.slab("band", [w(0.24, 1.44), w(0.24, 1.485), w(0.56, 1.485), w(0.53, 1.45)], [0, 0, -s * 0.008]);
      for (let i = 0; i < 3; i++) m.slab("band", [w(0.27, 1.395 - i * 0.045), w(0.27, 1.409 - i * 0.045), w(0.5 - i * 0.05, 1.416 - i * 0.045), w(0.48 - i * 0.05, 1.395 - i * 0.045)], [0, 0, -s * 0.008]);
      m.slab("paint", [w(0.44, 1.27), w(0.44, 1.488), w(0.565, 1.488), w(0.5, 1.4)].map((p): Vec3 => [p[0], p[1], p[2] - s * 0.007]), [0, 0, -s * 0.01]);
    }
  });
}

function flankFittings(t: Steam, l: CoronationLivery): void {
  const m = t.m;
  m.scope("casing seams", () => {
    // where the casing's sheets meet, down to the shoulder
    for (const x of [2.75, 3.95, 5.25, 6.6, 9.4, 10.8]) {
      const r = SECTION.slice(1, 13).map(([z, y], i, a): Pt => {
        const p = a[Math.max(0, i - 1)]!, q = a[Math.min(a.length - 1, i + 1)]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [z - ((q[1] - p[1]) / L) * 0.004, y + ((q[0] - p[0]) / L) * 0.004];
      });
      // the bands run on over the seam
      for (let i = 0; i + 1 < r.length; i++) if (!banded(i + 1) && !(x === 2.75 && i < 3)) wall(t, "seam", [x - 0.005, x + 0.005], [r.slice(i, i + 2), r.slice(i, i + 2)]);
    }
  });
  m.scope("handrails", () => {
    const y = 3.45, z = skinZ(6, y) + 0.075;
    const P = (x: number, s: number, yy = y, zz = z): Vec3 => [t.X(x), yy, s * zz];
    for (const s of [-1, 1]) {
      const pts = [2.05, 5, 8, 11.0, 12.35];
      for (let i = 0; i + 1 < pts.length; i++) m.rod("steel", P(pts[i]!, s), P(pts[i + 1]!, s), 0.019, 6, i === 0 || i + 2 === pts.length);
      m.rod("steel", P(2.05, s), P(1.98, s, 3.41, z - 0.13), 0.024, 6);
      for (const x of [3.6, 5.1, 6.6, 8.1, 9.6, 11.1, 12.2]) m.rod("steel", P(x, s, y, z), P(x, s, y - 0.03, z - 0.08), 0.013, 4, false);
    }
  });
  m.scope("nameplate", () => {
    // it interrupts the broad upper band
    const [x0, x1, y0, y1] = l.crown ? [7.25, 8.55, 2.7, 2.88] : [7.0, 8.75, 2.7, 2.89];
    const z = skinZ(6, y0) + 0.03;
    for (const s of [-1, 1]) {
      const plate = (d: number, off: number): Vec3[] => ([[x0 + d, y0 + d], [x1 - d, y0 + d], [x1 - d, y1 - d], [x0 + d, y1 - d]] as Pt[]).map(([x, y]) => [t.X(x), y, s * (z + off)]);
      m.slab("trim", plate(0, 0), [0, 0, -s * 0.05]);
      const p = plate(0.014, 0.004);
      m.facets("black", [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0, s]);
      sideText(t, "trim", s, l.name, (x0 + x1) / 2, y0 + 0.045, 0.1, () => z + 0.009, { w: 0.062, gap: l.crown ? 0.05 : 0.026, stroke: 0.015 });
      if (l.crown) {
        // the crown over the name
        const c = 7.9, k = (x: number, y: number): Vec3 => [t.X(c + x), y, s * (skinZ(6, 2.95) + 0.03)];
        m.slab("band", [k(-0.1, 2.93), k(0.1, 2.93), k(0.1, 2.965), k(-0.1, 2.965)], [0, 0, -s * 0.05]);
        for (const x of [-0.075, 0, 0.075]) m.slab("band", [k(x - 0.035, 2.965), k(x + 0.035, 2.965), k(x, 3.07)], [0, 0, -s * 0.05]);
      }
    }
  });
  m.scope("sand and oil fillers", () => {
    for (const s of [-1, 1]) for (const x of [5.1, 6.9, 8.6]) m.rod("paint", [t.X(x), 2.28, s * 1.2], [t.X(x), 2.4, s * 1.19], 0.035, 6);
  });
}

function cab(t: Steam, l: CoronationLivery): void {
  const m = t.m;
  const H = CAB_HALF;
  m.scope("cab windows", () => {
    for (const s of [-1, 1]) {
      // the front light under the slanting roof
      const front = (d: number, off: number): Vec3[] => ([[13.34 + d, 2.88 + d], [13.7 - d, 2.88 + d], [13.7 - d, 3.25 - d], [13.55, 3.28 - d], [13.34 + d, 3.2 - d]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * (H + off)]);
      m.slab(l.plain ? "trim" : "band", front(-0.018, 0.006), [0, 0, -s * 0.015]);
      m.slab("glass", front(0, 0.011), [0, 0, -s * 0.015]);
      // the driver's opening with its sliding lights
      t.sideBox("dark", s, 13.88, 14.72, 2.56, 3.27, H - 0.012, H + 0.004);
      for (const [a, b] of [[13.92, 14.24], [14.36, 14.68]] as const) {
        t.sideBox("trim", s, a - 0.03, b + 0.03, 2.57, 3.26, H - 0.009, H + 0.012);
        t.sideBox("glass", s, a, b, 2.61, 3.23, H - 0.006, H + 0.017);
      }
      t.sideBox("trim", s, 13.86, 14.74, 2.535, 2.555, H - 0.015, H + 0.04);
    }
  });
  m.scope("cab numbers", () => {
    for (const s of [-1, 1]) {
      // the two fine bands stop either side of the number
      t.sideBox("paint", s, 13.88, 14.72, 2.27, 2.53, H - 0.01, H + 0.004);
      sideText(t, "band", s, l.number, 14.3, 2.285, 0.225, () => H + 0.009, { w: 0.13, gap: 0.05, stroke: 0.036 });
    }
  });
  m.scope("cab roof edge", () => {
    for (const s of [-1, 1]) m.rod("paint", [t.X(CAB0), 3.305, s * (H + 0.008)], [t.X(CAB1), 3.305, s * (H + 0.008)], 0.017, 6);
  });
  m.scope("footplate", () => {
    // the open back of the cab: its floor, the backhead, the lining
    const x = 14.05;
    const ring = [...CAB, [H, 1.3] as Pt];
    const pts = ring.map(([w, y]): Vec3 => [t.X(x), y - (y > 3.3 ? 0.03 : 0), Math.max(0, w - 0.03)]);
    pts.push([t.X(x), 1.3, 0]);
    for (const s of [-1, 1]) m.facets("dark", pts.slice(1, -1).flatMap((p, i) => [pts[0]!, p, pts[i + 2]!]).map((p): Vec3 => [p[0], p[1], s * p[2]]), [-1, 0, 0]);
    const lining = ring.map(([w, y]): Pt => [Math.max(0, w - 0.03), y - (y > 3.3 ? 0.03 : 0)]);
    wall(t, "dark", [x, CAB1], [lining, lining], true);
    // the sheets' rear edge
    for (let i = 0; i + 1 < ring.length; i++) {
      const X = t.X(CAB1);
      const q = [ring[i]!, ring[i + 1]!, lining[i + 1]!, lining[i]!].map(([w, y]): Vec3 => [X, y, w]);
      for (const s of [-1, 1]) m.facets("paint", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!].map((p): Vec3 => [p[0], p[1], s * p[2]]), [-1, 0, 0]);
    }
    t.box("black", x, CAB1 - 0.01, 1.16, 1.31, -1.3, 1.3);
    t.cylX("black", x + 0.1, x, 0, 2.2, 0.8, 16);
    t.box("steel", x + 0.1, x + 0.14, 1.65, 1.95, -0.24, 0.24);
    for (const [z, y] of [[-0.3, 2.7], [0.02, 2.8], [0.3, 2.7]] as const) t.cylX("brass", x + 0.1, x + 0.13, z, y, 0.08, 8);
  });
  m.scope("injectors and steps", () => {
    for (const s of [-1, 1]) {
      t.cylZ("copper", 13.85, 0.72, ...(s > 0 ? [0.95, 1.2] : [-1.2, -0.95]) as [number, number], 0.13, 8);
      m.rod("copper", [t.X(13.85), 0.72, s * 1.08], [t.X(14.3), 0.62, s * 1.08], 0.04, 6);
      t.sideBox("black", s, 14.3, 14.75, 0.42, 1.0, 1.12, 1.15);
      for (const y of [0.42, 0.72]) t.sideBox("black", s, 14.3, 14.75, y, y + 0.035, 1.12, 1.31);
    }
  });
}

function engine(l: CoronationLivery): LocoSpec {
  const A = CORONATION_AXLES;
  return {
    title: "LMS Coronation",
    palette: palette(l),
    heads: [0, END],
    beams: { front: false, y0: 0.78, y1: 1.12, length: [0.62, 0.16], half: 1.1 },
    frame: { x0: 1.1, x1: 14.4, top: 1.1 },
    bogies: [{ x0: A.trail - 0.74, x1: A.trail + 0.74, y: 0.64 }],
    gear: {
      wheels: [
        ...A.lead.map((x) => ({ x, d: LEAD_D, spokes: 10 })),
        ...A.coupled.map((x) => ({ x, d: DRIVER_D, spokes: 20 })),
        { x: A.trail, d: TRAIL_D, spokes: 11, outsideBoxes: true },
      ],
      // the outside pair of the four cylinders (16 1/2 x 28 in), driving the middle axle
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: { x0: 2.55, x1: 3.5, y: 1.07, r: 0.25 }, crank: 0.3556, phase: 0.3, valveGear: true }],
      cylinderZ: 1.0, reference: 3, wheelMaterial: "wheel", leanWheels: true, cylinderMat: "black", cylinderCoverMat: "black",
    },
    extras: (t) => {
      nose(t, l);
      casing(t, l);
      chimney(t);
      noseFittings(t, l);
      flankFittings(t, l);
      cab(t, l);
    },
  };
}

// --- the tender: 5000 gallons and ten tons of coal on six wheels ------------------------------------

const T_END = CORONATION_LENGTH - END;
/** 7 ft 6 in apart, 4 ft 3 in wheels. */
export const CORONATION_TENDER_AXLES = [16.285, 18.571, 20.857].map((x) => x - END);
const T_D = 1.295;
/** The tank from its front to its rear plate; the side sheets run on over the buffers toward the coach. */
export const CORONATION_TANK = { x0: 0.1, back: 6.75, beam: 6.98, half: 1.315, end: T_END } as const;
const T0 = CORONATION_TANK.x0, T_BACK = CORONATION_TANK.back, T_BEAM = CORONATION_TANK.beam, SHEET = 7.2;
const T_HALF = CORONATION_TANK.half, T_FOOT = 0.98;
/** The side's section from the foot up: upright, then the flat turned-in top. */
const T_SIDE: readonly Pt[] = [[T_HALF, T_FOOT], [T_HALF, 1.29], [T_HALF, 2.08], [T_HALF, 2.23], [T_HALF, 2.39], [T_HALF, 2.42], [T_HALF, 2.57], [T_HALF, 2.6], [T_HALF, 2.74], [T_HALF, 2.86], [T_HALF, 3.15], [1.285, 3.24], [0.92, 3.64]];
const T_BANDS = [2, 4, 6, 8];
/** The rear edge of the side sheets, swept forward below the bands to the beam. */
const T_REAR: Tab = [[T_FOOT, 7.0], [1.29, 7.0], [1.5, 7.02], [1.72, 7.1], [1.95, 7.18], [2.08, SHEET], [3.64, SHEET]];

function tenderSides(t: Steam, l: CoronationLivery): void {
  const m = t.m;
  m.scope("tender sides", () => {
    // more rows where the rear edge curves
    const rows: Array<{ p: Pt; band: boolean }> = [];
    T_SIDE.forEach((p, i) => {
      rows.push({ p, band: T_BANDS.includes(i) });
      if (i === 1) for (const y of [1.5, 1.72, 1.95]) rows.push({ p: [T_HALF, y], band: false });
    });
    const inner = ([z, y]: Pt): Pt => [z - 0.028, y - (y > 3.2 ? 0.02 : 0)];
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!.p, rows[i + 1]!.p];
      const P = (x: number, [z, y]: Pt): Vec3 => [t.X(x), y, z];
      const [ra, rb] = [at(T_REAR, a[1]), at(T_REAR, b[1])];
      quad(m, rows[i]!.band && !l.plain ? "band" : "paint", [P(T0, b), P(rb, b), P(ra, a), P(T0, a)]);
      const [c, d] = [inner(a), inner(b)];
      quad(m, "paint", [P(T0, d), P(T0, c), P(ra, c), P(rb, d)]);
      // the edges at both ends
      for (const [xa, xb, e] of [[T0, T0, 1], [ra, rb, -1]] as const) {
        const q = [P(xa, a), P(xb, b), P(xb, d), P(xa, c)];
        for (const s of [-1, 1]) m.facets("paint", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!].map((p): Vec3 => [p[0], p[1], s * p[2]]), [e, 0, 0]);
      }
    }
    // the top edges
    const [a, b] = [T_SIDE[T_SIDE.length - 1]!, inner(T_SIDE[T_SIDE.length - 1]!)];
    for (const s of [-1, 1]) {
      const q = ([[T0, a], [SHEET, a], [SHEET, b], [T0, b]] as Array<[number, Pt]>).map(([x, p]): Vec3 => [t.X(x), p[1], s * p[0]]);
      m.facets("paint", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 1, -s * 0.2]);
      m.rod("trim", [t.X(T0 + 0.01), 1.29, s * (T_HALF + 0.004)], [t.X(6.99), 1.29, s * (T_HALF + 0.004)], 0.014, 6);
      m.rod("trim", [t.X(T0 + 0.01), T_FOOT, s * (T_HALF + 0.002)], [t.X(6.99), T_FOOT, s * (T_HALF + 0.002)], 0.016, 6);
      // the long rail beside the cab's entrance
      m.rod("trim", [t.X(0.26), 1.36, s * (T_HALF + 0.06)], [t.X(0.26), 2.78, s * (T_HALF + 0.06)], 0.018, 6);
      for (const y of [1.38, 2.76]) m.rod("trim", [t.X(0.26), y, s * (T_HALF - 0.01)], [t.X(0.26), y, s * (T_HALF + 0.06)], 0.013, 5);
    }
  });
}

/** The tank between the sheets, its filler and the coal; `sheets`: the rear plate reaches up behind them (the streamlined tender's). */
export function coronationTank(t: Steam, sheets: boolean): void {
  const m = t.m;
  m.scope("tank", () => {
    const z = T_HALF - 0.032;
    // the rear plate is cut down between the sheets; the coal space's bulkhead stands ahead of it
    t.box("paint", T_BACK - 0.03, T_BACK, 1.2, 2.67, -z, z);
    if (sheets) for (const s of [-1, 1]) t.section("paint", T_BACK - 0.03, T_BACK, ([[0.86, 2.67], [z, 2.67], [z, 3.14], [1.24, 3.23], [0.89, 3.6]] as Pt[]).map(([w, y]): Pt => [s * w, y]));
    t.box("black", 5.3, T_BACK - 0.03, 2.4, 2.62, -z, z);
    const arch = (top: number): Pt[] => [[-z, 2.4], [z, 2.4], [z, 3.13], [1.2, 3.23], [0.86, 3.56], [0.5, top - 0.06], [0, top], [-0.5, top - 0.06], [-0.86, 3.56], [-1.2, 3.23], [-z, 3.13]];
    t.section("black", 5.3, 5.34, arch(3.8));
    t.section("black", 0.3, 0.34, arch(3.7));
    t.box("black", T0 + 0.03, 0.3, 1.2, 2.4, -z, z);
    t.box("black", 0.3, T_BEAM - 0.02, 1.13, 1.2, -z, z);
    // the filler and the water pick-up's dome
    t.cylY("black", 5.95, 0, 2.62, 3.12, 0.33, 14);
    t.cylY("paint", 6.45, 0, 2.62, 2.84, 0.2, 12);
  });
  m.scope("coal", () => {
    // a rough heap: heights from a fixed pattern
    const [x0, x1, n, k] = [0.34, 5.3, 13, 6];
    const h = (i: number, j: number): number => {
      const edge = Math.min(1, (i + 1) / 2.5, (n - i + 1) / 3) * Math.min(1, (j + 0.4) / 1.6, (k - j + 0.4) / 1.6);
      return 3.3 + edge * (0.34 + 0.1 * Math.sin(i * 12.9 + j * 7.3));
    };
    const w = (j: number) => -1.1 + (2.2 * j) / k;
    const P = (i: number, j: number): Vec3 => [t.X(x0 + ((x1 - x0) * i) / n), h(i, j), w(j)];
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.facets("coal", (i + j) % 2 ? [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i, j + 1), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [0, 1, 0]);
  });
}

function tenderLettering(t: Steam): void {
  const m = t.m;
  m.scope("tender lettering", () => {
    for (const s of [-1, 1]) "LMS".split("").forEach((c, i) => {
      // spaced along the side in the two fine bands, which stop beside each letter
      const f = 1.15 + i * 2.35, x = s > 0 ? 7.05 - f : f;
      t.sideBox("paint", s, x - 0.24, x + 0.24, 2.28, 2.7, T_HALF - 0.01, T_HALF + 0.004);
      sideText(t, "band", s, c, x, 2.32, 0.34, () => T_HALF + 0.009, { w: 0.24, stroke: 0.055 });
    });
  });
}

export function tenderRear(t: Steam): void {
  const m = t.m;
  m.scope("rear draw gear", () => {
    const f = T_BEAM;
    t.box("red", f - 0.1, f, 0.96, 1.3, -1.27, 1.27);
    for (const s of [-1, 1]) {
      const z = s * 0.8635;
      t.cylX("red", f - 0.01, f + 0.24, z, BUFFER_Y, 0.12, 10);
      t.cylX("steel", f + 0.24, T_END - 0.05, z, BUFFER_Y, 0.075, 10);
      t.cylX("headMetal", T_END - 0.05, T_END, z, BUFFER_Y, 0.2, 18);
    }
    t.box("steel", f, f + 0.3, 1.02, 1.12, -0.035, 0.035);
    for (const z of [-0.06, 0.06]) m.rod("steel", [t.X(f + 0.24), 1.06, z], [t.X(f + 0.2), 0.6, z], 0.018, 5);
    m.rod("steel", [t.X(f + 0.2), 0.6, -0.08], [t.X(f + 0.2), 0.6, 0.08], 0.026, 6);
  });
  m.scope("rear ladder and pipe", () => {
    const x = T_BACK + 0.07;
    for (const z of [0.36, 0.66]) m.rod("paint", [t.X(x), 1.25, z], [t.X(x), 2.95, z], 0.016, 5);
    for (let i = 0; i < 5; i++) m.rod("paint", [t.X(x), 1.42 + i * 0.31, 0.36], [t.X(x), 1.42 + i * 0.31, 0.66], 0.012, 4, false);
    const hose: Vec3[] = [[t.X(T_BACK + 0.02), 1.98, -0.14], [t.X(T_BACK + 0.12), 1.95, -0.14], [t.X(T_BACK + 0.16), 1.6, -0.14], [t.X(T_BACK + 0.14), 1.32, -0.14]];
    for (let i = 0; i + 1 < hose.length; i++) m.rod("rubber", hose[i]!, hose[i + 1]!, 0.036, 6);
    // the maker's plates
    t.box("trim", T_BACK - 0.01, T_BACK + 0.008, 2.36, 2.48, -0.09, 0.09);
    t.box("black", T_BACK - 0.005, T_BACK + 0.012, 2.37, 2.47, -0.08, 0.08);
  });
}

export function tenderFrames(t: Steam): void {
  const m = t.m;
  m.scope("tender frames", () => {
    t.box("dark", 0.32, T_BEAM - 0.15, 0.7, 1.085, -0.57, 0.57);
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.2, T_BEAM - 0.1, 0.86, 1.14, 1.0, 1.034);
      for (const x of CORONATION_TENDER_AXLES) {
        for (const d of [-0.34, 0.26]) t.sideBox("frame", s, x + d, x + d + 0.08, 0.36, 0.88, 0.99, 1.026);
        t.sideBox("frame", s, x - 0.34, x + 0.34, 0.33, 0.375, 0.985, 1.037);
        // the leaf spring over the box
        t.sideBox("black", s, x - 0.42, x + 0.42, 0.9, 0.94, 1.045, 1.12);
        t.sideBox("black", s, x - 0.26, x + 0.26, 0.86, 0.9, 1.045, 1.12);
      }
      t.sideBox("black", s, 0.2, 0.6, 0.42, 0.98, 1.12, 1.15);
      for (const y of [0.42, 0.72]) t.sideBox("black", s, 0.2, 0.6, y, y + 0.035, 1.12, 1.3);
    }
  });
}

function tender(l: CoronationLivery): LocoSpec {
  return {
    title: "LMS Coronation tender",
    palette: palette(l),
    heads: [0, T_END],
    beams: { rear: false, y0: 0.78, y1: 1.12, length: [0.16, 0.57], half: 1.1 },
    frame: { x0: 0.2, x1: T_BEAM - 0.1, top: 1.1 },
    gear: { wheels: CORONATION_TENDER_AXLES.map((x) => ({ x, d: T_D, spokes: 12, outsideBoxes: true })), engines: [], cylinderZ: 1.0, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderSides(t, l);
      coronationTank(t, true);
      tenderLettering(t);
      tenderRear(t);
      tenderFrames(t);
    },
  };
}

const livery = (key: string): CoronationLivery => CORONATION_LIVERIES[key] ?? CORONATION_LIVERIES.crimson!;

/** The engine's or tender's spec, by the `unit` and `livery` parameters' values. */
export function coronationSpec(unit: string, key: string): LocoSpec {
  return unit === "tender" ? tender(livery(key)) : engine(livery(key));
}

// --- the distant model --------------------------------------------------------------------------

/** The casing from afar: x and the half section's corners (roof edge, shoulder's top, shoulder, skirt). */
const FAR: ReadonlyArray<{ x: readonly [number, number, number, number]; r: readonly [Pt, Pt, Pt, Pt] }> = [
  { x: [0.62, 0.3, 0.3, 0.3], r: [[0.35, 3.05], [0.5, 2.38], [0.7, 2.1], [0.7, 0.82]] },
  { x: [2.3, 1.6, 1.3, 1.3], r: [[0.5, 3.8], [1.09, 2.4], [1.39, 2.15], [1.39, 0.82]] },
];

function farEngine(plain: boolean): LodPart[] {
  const stripe = plain ? "paint" : "band";
  const X = (x: number) => END / 2 - x;
  const both = (m: MeshBuilder, material: string, pts: readonly Vec3[], n: Vec3) => { for (const s of [-1, 1]) lodPolygon(m, material, pts.map((p): Vec3 => [p[0], p[1], s * p[2]]), [n[0], n[1], s * n[2]]); };
  const [f, b] = [FAR[0]!, FAR[1]!];
  const P = (g: (typeof FAR)[number], i: 0 | 1 | 2 | 3, s = 1): Vec3 => [X(g.x[i]), g.r[i][1], s * g.r[i][0]];
  const flat = (pts: readonly Pt[], z: number): Vec3[] => pts.map(([x, y]) => [X(x), y, z]);
  const back = CAB1;
  return [
    { draw: (m) => m.scope("streamlined nose", () => {
      lodPolygon(m, "paint", [P(f, 0, -1), P(f, 0), P(f, 1), P(f, 1, -1)], [1, 0.3, 0]);
      lodPolygon(m, "paint", [P(f, 1, -1), P(f, 1), P(f, 2), P(f, 3), P(f, 3, -1), P(f, 2, -1)], [1, 0.1, 0]);
      lodPolygon(m, "paint", [P(f, 0, -1), P(f, 0), P(b, 0), P(b, 0, -1)], [0.5, 1, 0]);
      for (const i of [0, 1, 2] as const) both(m, "paint", [P(f, i), P(f, (i + 1) as 1), P(b, (i + 1) as 1), P(b, i)], [0.6, 0.3, 1]);
    }) },
    { draw: (m) => m.scope("streamlined casing", () => {
      const x1 = X(back);
      lodPolygon(m, "paint", [P(b, 0, -1), P(b, 0), [x1, TOP, 0.4], [x1, TOP, -0.4]], [0, 1, 0]);
      both(m, "paint", [P(b, 0), [X(WEDGE), 3.3, 0.94], [X(WEDGE), TOP, 0.4]], [0, 1, 0.6]);
      both(m, "paint", [[X(WEDGE), TOP, 0.4], [X(WEDGE), 3.3, 0.94], [X(CAB0), 3.31, CAB_HALF], [x1, 3.31, CAB_HALF]], [0, 1, 0.5]);
      both(m, "paint", [[X(WEDGE), TOP, 0.4], [x1, 3.31, CAB_HALF], [x1, TOP, 0.4]], [0, 1, 0.5]);
      both(m, "paint", [P(b, 0), P(b, 1), [X(WEDGE), 2.4, 1.09], [X(WEDGE), 3.3, 0.94]], [0, 0.1, 1]);
      both(m, stripe, [P(b, 1), P(b, 2), [X(WEDGE), 2.15, 1.39], [X(WEDGE), 2.4, 1.09]], [0, 0.6, 1]);
      both(m, "paint", [[X(WEDGE), 3.3, 0.94], [X(WEDGE), 2.4, 1.09], [X(CAB0), 2.4, CAB_HALF], [X(CAB0), 3.31, CAB_HALF]], [0.4, 0, 1]);
      both(m, stripe, [[X(WEDGE), 2.4, 1.09], [X(WEDGE), 2.15, 1.39], [X(CAB0), 2.15, CAB_HALF], [X(CAB0), 2.4, CAB_HALF]], [0.2, 0.3, 1]);
      both(m, "paint", flat([[CAB0, 3.31], [back, 3.31], [back, 2.15], [CAB0, 2.15]], CAB_HALF), [0, 0, 1]);
      lodPolygon(m, "dark", [[x1, 1, -CAB_HALF], [x1, 1, CAB_HALF], [x1, 3.31, CAB_HALF], [x1, TOP, 0.4], [x1, TOP, -0.4], [x1, 3.31, -CAB_HALF]], [-1, 0, 0]);
    }) },
    { draw: (m) => m.scope("skirt", () => {
      both(m, "paint", flat([[1.3, 0.82], [3.9, 0.9], [4.3, 1.66], [4.3, 2.15], [1.3, 2.15]], 1.39), [0, 0, 1]);
      both(m, "paint", flat([[4.3, 1.66], [10.9, 1.66], [10.9, 2.15], [4.3, 2.15]], 1.39), [0, 0, 1]);
      both(m, "paint", flat([[10.9, 1.66], [11.9, 0.97], [back, 0.97], [back, 2.15], [10.9, 2.15]], CAB_HALF), [0, 0, 1]);
      for (const s of [-1, 1]) lodPolygon(m, "dark", flat([[3.9, 0.8], [12.2, 0.8], [12.2, 2.0], [3.9, 2.0]], s * 0.6), [0, 0, s]);
    }) },
    { draw: (m) => m.scope("chimney", () => lodRoofBox(m, "paint", X(3.3), X(2.42), 0.23, 0.2, 3.8, 3.99)) },
    { draw: (m) => m.scope("running gear", () => wheelBlocks(m, "wheel", [...CORONATION_AXLES.lead.map((x) => ({ X: X(x), d: LEAD_D })), ...CORONATION_AXLES.coupled.map((x) => ({ X: X(x), d: DRIVER_D })), { X: X(CORONATION_AXLES.trail), d: TRAIL_D }], 0.84)) },
    { optional: 20, draw: (m) => m.scope("cab windows", () => both(m, LOD_GLASS, flat([[13.9, 2.6], [14.7, 2.6], [14.7, 3.25], [13.9, 3.25]], CAB_HALF + 0.01), [0, 0, 1])) },
  ];
}

function farTender(plain: boolean): LodPart[] {
  const stripe = plain ? "paint" : "band";
  const X = (x: number) => T_END / 2 - x;
  const [f, r] = [X(T0), X(SHEET)];
  const run = (m: MeshBuilder, name: string, a: Pt, b: Pt, n: Vec3) => { for (const s of [-1, 1]) lodPolygon(m, name, [[f, a[1], s * a[0]], [f, b[1], s * b[0]], [r, b[1], s * b[0]], [r, a[1], s * a[0]]], [n[0], n[1], s * n[2]]); };
  const sec: Pt[] = [[-T_HALF, T_FOOT], [T_HALF, T_FOOT], [T_HALF, 3.18], [0.92, 3.64], [-0.92, 3.64], [-T_HALF, 3.18]];
  return [
    { draw: (m) => m.scope("tender body", () => {
      run(m, "paint", [T_HALF, T_FOOT], [T_HALF, 2.08], [0, 0, 1]);
      run(m, stripe, [T_HALF, 2.08], [T_HALF, 2.23], [0, 0, 1]);
      run(m, "paint", [T_HALF, 2.23], [T_HALF, 2.74], [0, 0, 1]);
      run(m, stripe, [T_HALF, 2.74], [T_HALF, 2.86], [0, 0, 1]);
      run(m, "paint", [T_HALF, 2.86], [T_HALF, 3.18], [0, 0, 1]);
      run(m, "paint", [T_HALF, 3.18], [0.92, 3.64], [0, 1, 1]);
      lodPolygon(m, "coal", [[f, 3.64, -0.92], [f, 3.64, 0.92], [r, 3.64, 0.92], [r, 3.64, -0.92]], [0, 1, 0]);
      lodPolygon(m, "black", sec.map(([z, y]): Vec3 => [f, y, z]), [1, 0, 0]);
      lodPolygon(m, "paint", sec.map(([z, y]): Vec3 => [r, y, z]), [-1, 0, 0]);
    }) },
    { draw: (m) => m.scope("frames", () => lodSideBox(m, "black", [[X(T_BEAM), 0.6], [f - 0.1, 0.6], [f - 0.1, T_FOOT], [X(T_BEAM), T_FOOT]], -1.02, 1.02)) },
    { draw: (m) => m.scope("running gear", () => wheelBlocks(m, "wheel", CORONATION_TENDER_AXLES.map((x) => ({ X: X(x), d: T_D })), 0.84)) },
  ];
}

/** The distant model: the domed nose, the shoulder in the bands' colour, the skirt over the drivers, the wheels. */
export function coronationLod(unit: string, key: string): MeshBuilder {
  return fitParts({ ...STEAM_PALETTE, ...palette(livery(key)), ...LOD_PALETTE }, unit === "tender" ? farTender(!!livery(key).plain) : farEngine(!!livery(key).plain), 100);
}
