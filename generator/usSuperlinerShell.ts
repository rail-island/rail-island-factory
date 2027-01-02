// The Amtrak Superliner's body (usSuperliner.ts; docs/models/us-carbodies.md): its section, its
// two decks' layout and the shell. Every place was solved with cameras fitted to the photographs
// (assets/amtrak-superliner/SOURCES.md): coach 34515's and sleeper 32011's right sides, sleeper
// 32058's and 32087's left sides, the end of coach 34122. Places along the car are given as u,
// metres from the car's middle toward its +X end, which is model x; heights over the rail.
//
// The side is a straight prism: it folds in below the red line, leans in gently to the roof's
// foot, and the roof is a tight corner under a nearly flat crown.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { carbody, type CarbodySpec } from "./carbodyKit.ts";
import { paint } from "./dieselParts.ts";
import type { SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";

export type SuperlinerUnit = "coach" | "sleeper";
/** 85 ft over the couplers. */
export const SUPERLINER_LENGTH = 25.908;
/** The end wall stands this far inside the coupler's face. */
export const SL_GAP = 0.35;
export const SL_BODY = SUPERLINER_LENGTH - 2 * SL_GAP;
/** The end walls' |x|. */
export const SL_END = SL_BODY / 2;
/** The truck centres are 59 ft 6 in apart. */
export const SL_TRUCK = 9.0678;

const W = 1.55, FOLD = 1.19, IN = 0.0861, LEAN = 0.97;
/** The floor over the trucks, the roof's foot, the crown, the low floor's underside. */
export const SL_FLOOR = 1.1, SL_SHOULDER = 4.16, SL_TOP = 4.93, SL_LOW = 0.38;
/** The low floor between the trucks: its ends at the floor over the trucks and at its underside. */
export const SL_WELL: { top: Pt; foot: Pt } = { top: [-7.29, 7.37], foot: [-7.15, 7.23] };

/** The roof from its foot to the crown [half width, y]: a corner of 0.42 m, then a shallow crown. */
export const SL_ROOF: readonly Pt[] = [
  [1.496, 4.44], [1.46, 4.581], [1.388, 4.706], [1.287, 4.796], [1.171, 4.849], [1.04, 4.872], [0.55, 4.913],
];

export const SL_PAL = {
  slSilver: paint("#ced1d3", 0.32), slRoof: paint("#d4d6d7", 0.32), slShade: paint("#94989b", 0.45), slPanel: paint("#d3d5d6", 0.35), slLine: paint("#71767a", 0.5),
  slRed: paint("#cf2f38", 0.45), slBlue: paint("#245078", 0.45), slCream: paint("#eceae6", 0.5), slInk: paint("#34465a", 0.6),
  slDark: paint("#26282b", 0.85), slFrame: paint("#3b3d40", 0.7), slBright: paint("#e2e3e3", 0.3),
  slEnd: paint("#a5a5a1", 0.45), slGrime: paint("#837a6e", 0.8), slSoot: paint("#4b4742", 0.85), slCurtain: paint("#4f4d49", 0.9), slBellows: paint("#242527", 0.95),
  slOrange: paint("#e8702a", 0.55), slCapBlue: paint("#2b62b4", 0.5), slCapWhite: paint("#e6e4da", 0.5), slPlug: paint("#a8322d", 0.55), slRust: paint("#6b4536", 0.85),
  slMarker: paint("#a3121c", 0.3), slBeam: paint("#6a6c6e", 0.8), slTruck: paint("#54565a", 0.8), slTruckDark: paint("#3e4042", 0.85), slBox: paint("#625a52", 0.8), slSteel: paint("#8b8e91", 0.4), slTyre: paint("#5d5854", 0.6),
};

/** Phase IVb's paint on the side, bottom up (the stripes' widths in proportion from photo-superliner-diaphragm-2022.jpg). */
export const SL_BANDS: ReadonlyArray<readonly [number, number, string]> = [
  [SL_FLOOR, FOLD, "slSilver"], [FOLD, 1.232, "slRed"], [1.232, 2.577, "slSilver"], [2.577, 2.771, "slBlue"], [2.771, 2.796, "slCream"],
  [2.796, 2.831, "slRed"], [2.831, 2.865, "slCream"], [2.865, 2.898, "slRed"], [2.898, 2.915, "slCream"], [2.915, SL_SHOULDER, "slSilver"],
];

export type Span = readonly [number, number];
export const SL_UPPER: Span = [3.455, 4.12];
export const SL_LOWER: Span = [1.24, 1.89];
/** The plug door's leaf and the plain field round it, which the red line and the fluting stop at. */
export const SL_LEAF: Span = [1.44, 2.26], SL_LEAF_Y: Span = [0.468, 2.41], SL_DOORFIELD: Span = [1.22, 2.57];

/** One side of a car: lower windows, the travel mark's left edge as read, and the ends' fittings by u. */
export interface SlSide {
  lower: readonly Span[];
  mark: number;
  grille: Span;
  louvre: Span;
  /** Equipment doors: span, whether vented, where the handle stands (0 none). */
  lockers: ReadonlyArray<{ u: Span; vents: boolean; handle: number }>;
  /** The runs of the fluting under the blue band. */
  flutes: readonly Span[];
  /** The hatch over the truck's anchor and a small vent. */
  hatch: Span;
  vent: number;
}

/** Eleven paired windows upstairs on either side, 1.60 m wide, one every 2.036 m (34515, 32011, 32087). */
export const slUpperWindows = (): Span[] => Array.from({ length: 11 }, (_, i): Span => [-10.76 + i * 2.036, -9.16 + i * 2.036]);

/**
 * A side's layout. Both cars share the shell. The right side (+Z) has the big air-conditioning
 * grille at its +X end and a row of vented equipment doors at the other; the left side its grille
 * at the -X end and the narrow louvre with two plain doors at the +X end, so that the grille is
 * at the right hand of whoever looks at either side. The sleeper has one window more downstairs,
 * beside the truck at the +X end.
 */
export function slSide(unit: SuperlinerUnit, s: number): SlSide {
  const lower: Span[] = [[-5.97, -5.27], [-4.8, -3.2], [-2.74, -1.14]];
  if (unit === "sleeper") lower.push([5.34, 6.06]);
  if (s > 0)
    return {
      lower, mark: unit === "coach" ? 3.09 : 4.02, grille: [10.14, 11.68], louvre: [-12.0, -11.77],
      lockers: [
        { u: [-11.72, -11.27], vents: false, handle: -11.6 }, { u: [-11.25, -10.25], vents: true, handle: -10.4 }, { u: [-10.23, -9.27], vents: true, handle: -10.06 },
        { u: [-8.58, -7.88], vents: true, handle: -8.02 }, { u: [-7.86, -7.14], vents: false, handle: -7.7 },
      ],
      flutes: [[-12.54, -12.03], [-9.24, -8.61], [-7.1, 1.2], [2.59, 10.1], [11.72, 12.54]], hatch: [8.02, 8.66], vent: -0.56,
    };
  return {
    lower, mark: 0.92, grille: [-11.68, -10.14], louvre: [11.77, 12.0],
    lockers: [{ u: [11.34, 11.75], vents: false, handle: 11.56 }, { u: [9.63, 10.32], vents: false, handle: 10.1 }, { u: [-8.02, -7.5], vents: false, handle: 0 }],
    flutes: [[12.03, 12.54], [10.36, 11.31], [2.59, 9.6], [-7.46, 1.2], [-10.1, -8.06], [-12.54, -11.72]], hatch: [8.02, 8.66], vent: 3.57,
  };
}

const SPEC: CarbodySpec = {
  length: SL_BODY, W, Y: FOLD, S: SL_SHOULDER, C: SL_TOP, lean: LEAN, arc: 8, roofPoints: SL_ROOF, B: SL_LOW, wl: W - IN * (FOLD - SL_LOW), A: SL_FLOOR, wa: W - IN * (FOLD - SL_FLOOR),
  cuts: [[0, SL_END - SL_WELL.foot[1]], [SL_END - SL_WELL.foot[0], SL_BODY]], foldLower: true, edges: [], step: 2.0,
};
/** The body as the slice kit sees it: for the cabin behind the doors and the distant model (d = SL_END - u). */
export const slBody = (): SliceBody => carbody(SPEC);

/** The side's half width and outward normal (z, y parts) at height y, from the low floor's underside to the roof's foot. */
export function slSkin(y: number): { z: number; nz: number; ny: number } {
  const k = y < FOLD ? IN : (-W * (1 - LEAN)) / (SL_SHOULDER - FOLD);
  const l = Math.hypot(1, k);
  return { z: W + k * (y - FOLD), nz: 1 / l, ny: -k / l };
}
/** The point at (u, y) on side s, `p` proud of it. */
export function slAt(s: number, u: number, y: number, p: number): Vec3 {
  const q = slSkin(y);
  return [u, y + q.ny * p, s * (q.z + q.nz * p)];
}

/** A flat rectangle painted on the side. */
export function slField(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, p = 0.004): void {
  const [a, b, c, d] = [slAt(s, u0, y0, p), slAt(s, u1, y0, p), slAt(s, u1, y1, p), slAt(s, u0, y1, p)];
  m.facets(mat, [a, b, c, a, c, d], [0, 0, s]);
}
/** A panel standing `p` off the side, sunk into it by `sink`. */
export function slPanel(m: MeshBuilder, mat: string, s: number, u0: number, u1: number, y0: number, y1: number, p: number, sink = 0.015): void {
  const q = slSkin((y0 + y1) / 2);
  m.slab(mat, [slAt(s, u0, y0, p), slAt(s, u1, y0, p), slAt(s, u1, y1, p), slAt(s, u0, y1, p)], [0, -q.ny * (p + sink), -s * q.nz * (p + sink)]);
}
/** A rounded rectangle in (u, y), three points a corner. */
export function slRounded(u0: number, u1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [];
  const corners: ReadonlyArray<readonly [number, number, number]> = [[u0 + r, y0 + r, 2], [u1 - r, y0 + r, 3], [u1 - r, y1 - r, 0], [u0 + r, y1 - r, 1]];
  for (const [cu, cy, q] of corners)
    for (let k = 0; k <= 2; k++) {
      const a = (q + k / 2) * (Math.PI / 2);
      out.push([cu + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return out;
}
/** A flat convex outline on the side as a decal. */
export function slShape(m: MeshBuilder, mat: string, s: number, pts: readonly Pt[], p: number): void {
  const v = pts.map(([u, y]) => slAt(s, u, y, p));
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < v.length; i++) tris.push(v[0]!, v[i]!, v[i + 1]!);
  m.facets(mat, tris, [0, 0, s]);
}

/**
 * One raised flute along the car from u0 to u1 about the section's point (z, y) with the outward
 * normal (nz, ny): a low ridge, its face turned up bright and the one turned down in shade.
 */
export function slFlute(m: MeshBuilder, s: number, u0: number, u1: number, z: number, y: number, nz: number, ny: number, half = 0.019, high = 0.016, light = "slSilver"): void {
  const P = (u: number, t: number, p: number): Vec3 => [u, y + nz * t + ny * p, s * (z - ny * t + nz * p)];
  const F = -0.003;
  m.facets("slShade", [P(u0, -half, F), P(u1, -half, F), P(u1, 0, high), P(u0, -half, F), P(u1, 0, high), P(u0, 0, high)], [0, ny - nz * 0.7, s * (nz + ny * 0.7)]);
  m.facets(light, [P(u0, half, F), P(u1, half, F), P(u1, 0, high), P(u0, half, F), P(u1, 0, high), P(u0, 0, high)], [0, ny + nz * 0.7, s * (nz - ny * 0.7)]);
  m.facets(light, [P(u0, -half, F), P(u0, 0, high), P(u0, half, F)], [-1, 0, 0]);
  m.facets(light, [P(u1, -half, F), P(u1, 0, high), P(u1, half, F)], [1, 0, 0]);
}
/** A flute on the side at height y. */
export function slSideFlute(m: MeshBuilder, s: number, u0: number, u1: number, y: number): void {
  const q = slSkin(y);
  slFlute(m, s, u0, u1, q.z, y, q.nz, q.ny);
}

/** The roof's flutes: one every 0.112 m round the section, from its foot to the crown. */
export function slRoofFlutes(m: MeshBuilder): void {
  const q: Pt[] = [[slSkin(SL_SHOULDER).z, SL_SHOULDER], ...SL_ROOF, [0, SL_TOP]];
  let from = 0, next = 0.02;
  for (let i = 0; i + 1 < q.length; i++) {
    const [za, ya] = q[i]!, [zb, yb] = q[i + 1]!;
    const len = Math.hypot(zb - za, yb - ya);
    const nz = (yb - ya) / len, ny = (za - zb) / len;
    while (next < from + len) {
      const t = (next - from) / len;
      for (const s of [1, -1]) slFlute(m, s, -SL_END + 0.07, SL_END - 0.07, za + (zb - za) * t, ya + (yb - ya) * t, nz, ny, 0.021, 0.017, "slRoof");
      next += 0.112;
    }
    from += len;
  }
}

/** The shell: sides with the stripes and the two open doorways, the roof, the end walls, the floor and the low floor. */
export function slShell(m: MeshBuilder): void {
  const us = [-SL_END, SL_WELL.top[0], SL_DOORFIELD[0], SL_LEAF[0], SL_LEAF[1], SL_DOORFIELD[1], SL_WELL.top[1], SL_END];
  const [sill, head] = SL_LEAF_Y;
  /** A piece of the side between u0..u1 and y0..y1, less the doorway. */
  const wall = (s: number, mat: string, u0: number, u1: number, y0: number, y1: number): void => {
    if (u0 !== SL_LEAF[0]) { slField(m, mat, s, u0, u1, y0, y1, 0); return; }
    if (y0 < sill) slField(m, mat, s, u0, u1, y0, Math.min(y1, sill), 0);
    if (y1 > head) slField(m, mat, s, u0, u1, Math.max(y0, head), y1, 0);
  };
  const roof: Pt[] = [[slSkin(SL_SHOULDER).z, SL_SHOULDER], ...SL_ROOF, [0, SL_TOP]];
  m.scope("sides", () => {
    for (const s of [1, -1])
      for (let i = 0; i + 1 < us.length; i++) {
        const [a, b] = [us[i]!, us[i + 1]!];
        const plain = a >= SL_DOORFIELD[0] && b <= SL_DOORFIELD[1];
        for (const [y0, y1, mat] of SL_BANDS) wall(s, plain && y1 < 2 ? "slSilver" : mat, a, b, y0, y1);
      }
  });
  m.scope("roof", () => {
    for (const s of [1, -1])
      for (let i = 0; i + 1 < us.length; i++)
        for (let k = 0; k + 1 < roof.length; k++) {
          const [za, ya] = roof[k]!, [zb, yb] = roof[k + 1]!;
          const [a, b] = [us[i]!, us[i + 1]!];
          m.facets("slRoof", [[a, ya, s * za], [b, ya, s * za], [b, yb, s * zb], [a, ya, s * za], [b, yb, s * zb], [a, yb, s * zb]], [0, za - zb, s * (yb - ya)]);
        }
  });
  m.scope("low floor", () => {
    const foot = (i: number): number => (i === 1 ? SL_WELL.foot[0] : i === us.length - 2 ? SL_WELL.foot[1] : us[i]!);
    for (const s of [1, -1])
      for (let i = 1; i + 2 < us.length; i++) {
        const [a, b] = [us[i]!, us[i + 1]!];
        const y1 = a === SL_LEAF[0] ? sill : SL_FLOOR;
        const [p, q, r, t] = [slAt(s, foot(i), SL_LOW, 0), slAt(s, foot(i + 1), SL_LOW, 0), slAt(s, b, y1, 0), slAt(s, a, y1, 0)];
        m.facets("slSilver", [p, q, r, p, r, t], [0, 0, s]);
      }
    const [zt, zf] = [slSkin(SL_FLOOR).z, slSkin(SL_LOW).z];
    for (const e of [-1, 1]) {
      const k = e < 0 ? 0 : 1;
      const [xt, xf] = [SL_WELL.top[k]!, SL_WELL.foot[k]!];
      m.facets("slDark", [[xt, SL_FLOOR, -zt], [xt, SL_FLOOR, zt], [xf, SL_LOW, zf], [xt, SL_FLOOR, -zt], [xf, SL_LOW, zf], [xf, SL_LOW, -zf]], [e, 0, 0]);
      const xe = e * SL_END;
      m.facets("slDark", [[xt, SL_FLOOR, -zt], [xt, SL_FLOOR, zt], [xe, SL_FLOOR, zt], [xt, SL_FLOOR, -zt], [xe, SL_FLOOR, zt], [xe, SL_FLOOR, -zt]], [0, -1, 0]);
    }
    for (let i = 1; i + 2 < us.length; i++) {
      const [a, b] = [foot(i), foot(i + 1)];
      m.facets("slDark", [[a, SL_LOW, -zf], [a, SL_LOW, zf], [b, SL_LOW, zf], [a, SL_LOW, -zf], [b, SL_LOW, zf], [b, SL_LOW, -zf]], [0, -1, 0]);
    }
  });
  m.scope("end walls", () => {
    const q: Pt[] = [...SL_BANDS.map((b): Pt => [slSkin(b[0]).z, b[0]]), ...roof];
    for (const e of [-1, 1])
      for (let k = 0; k + 1 < q.length; k++) {
        const [za, ya] = q[k]!, [zb, yb] = q[k + 1]!;
        const x = e * SL_END;
        m.facets("slEnd", zb < 1e-9 ? [[x, ya, -za], [x, ya, za], [x, yb, 0]] : [[x, ya, -za], [x, ya, za], [x, yb, zb], [x, ya, -za], [x, yb, zb], [x, yb, -zb]], [e, 0, 0]);
      }
  });
}
