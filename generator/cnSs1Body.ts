// The body of the SS1 (cnSs1.ts), measured through cameras solved together for the six photographs in
// assets/cr-ss1/ (SOURCES.md; median residual 1 to 3 px), scaled to the 19.4 m frame and the 2.3 m axle spacing.
// Each end is drawn at +x and turned for the other one; metres:
//
// - the face is one plane leaning back from 9.79 m at its foot (0.57 m) to 9.55 m under the rim (3.57 m), bowed
//   0.10 m at the vee's shoulders and rounded into the sides over the last 0.25 m of each half;
// - the skirt reaches 0.57 m under the face; the sill rises to 0.73 m at 9.04 m and to 0.865 m behind 7.96 m;
// - the ledge at 1.52 m runs round the cab to 7.74 m, a red length over each lamp; the lower stripe under it
//   (1.365 m) continues along the sides as a half-round moulding (1.45 - 1.58 m), the waist stripe (2.38 - 2.56 m)
//   as another (2.42 - 2.55 m) behind the door;
// - the vee falls from its shoulders 0.98 m off the middle to 1.61 m; the emblem stands over it at 2.27 m;
// - the rim stands 0.05 m out at 3.57 m all round, the cab's cap rises over it to 4.12 m;
// - windows, doors and louvre columns as the tables below. The left side is SS1 008's own; the right one, which no
//   photograph of 008 shows, is SS1 202's: the same columns, other ones of them glazed.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, roundRect, type Place } from "./czElectricKit.ts";
import { block } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { boss, ccw, fan, glyphs, inset, patch, pipe, plateOn, ringOn, strip, type Glyph, type Table } from "./cnSs4Kit.ts";

type Span = readonly [number, number];

/** The running number: the unit of both museum photographs; its plates read "Shaoshan 1008", the class in characters. */
export const SS1_NUMBER = "1008";
/** Half the length over the couplers. */
export const SS1_HALF = 20.368 / 2;
export const COUPLER_Y = 0.8;
/** Half the body's width, and the rim's, the ledge's and the mouldings' reach. */
export const W = 1.5;
export const OUTER = 1.548;

// heights
export const FOOT = 0.573;
const SKIRT = 0.727;
export const SILL = 0.865;
export const LOW: Span = [1.365, 1.52];
export const WAIST: Span = [2.38, 2.56];
export const RIM = 3.57;
export const LIP = 3.63;
export const CROWN = 4.12;

/** The face's middle line, [y, x]. */
export const FACE: Table = [[FOOT, 9.785], [RIM, 9.546]];
/** How far the face falls back at z. */
const BOW: Table = [[0, 0], [0.5, 0.025], [0.98, 0.1], [1.25, 0.165], [1.32, 0.218], [1.39, 0.305], [1.44, 0.395], [1.472, 0.485], [1.492, 0.575], [W, 0.66]];
const LAST = BOW.length - 1;
export const faceX = (y: number): number => 9.785 - ((y - FOOT) * 0.239) / 2.997;
const bow = (z: number): number => lerpTable(BOW, Math.abs(z));
const wallEnd = (y: number): number => faceX(y) - BOW[LAST]![1];

const SHOULDER = 0.98;
/** The vee's point and the inner corner over it. */
export const POINT: Span = [1.61, 1.78];
const WAIST_FACE: Span = [2.365, 2.53];

const UP: Vec3 = [0, 1, 0];
const DOWN: Vec3 = [0, -1, 0];

// --- the face's skin --------------------------------------------------------------------------

/** Distance along the face's plan at each of BOW's points, on to the side wall. */
const ARC: number[] = [0];
for (let i = 1; i <= LAST; i++) ARC.push(ARC[i - 1]! + Math.hypot(BOW[i]![0] - BOW[i - 1]![0], BOW[i]![1] - BOW[i - 1]![1]));
/** The plan's outward normals (x, z) at the same points: one a corner, so that two facets' coverings meet. */
const NORMALS: Array<[number, number]> = BOW.map((_, i): [number, number] => {
  if (i === 0) return [1, 0];
  const at = (k: number): [number, number] => {
    const a = BOW[k - 1]!, b = BOW[k]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const p = at(i), q: [number, number] = i === LAST ? [0, 1] : at(i + 1);
  const x = p[0] + q[0], z = p[1] + q[1], k = (1 + p[0] * q[0] + p[1] * q[1]);
  return [x / k, z / k];
});

/** A point of the face `d` off it: s along the plan from the middle line (toward +z), height y. */
export const skin: Place = (s, y, d) => {
  const a = Math.abs(s), f = s < 0 ? -1 : 1;
  if (a >= ARC[LAST]!) return [wallEnd(y) - (a - ARC[LAST]!), y, f * (W + d)];
  let i = 1;
  while (ARC[i]! < a) i++;
  const t = (a - ARC[i - 1]!) / (ARC[i]! - ARC[i - 1]!);
  const mix = (p: number, q: number): number => p + (q - p) * t;
  const z = mix(BOW[i - 1]![0], BOW[i]![0]), b = mix(BOW[i - 1]![1], BOW[i]![1]);
  const nx = mix(NORMALS[i - 1]![0], NORMALS[i]![0]), nz = mix(NORMALS[i - 1]![1], NORMALS[i]![1]);
  return [faceX(y) - b + d * nx, y + d * nx * 0.08, f * (z + d * nz)];
};
/** Distance along the plan at z. */
export const along = (z: number): number => {
  const a = Math.abs(z);
  let i = 1;
  while (i < LAST && BOW[i]![0] < a) i++;
  const k = (a - BOW[i - 1]![0]) / (BOW[i]![0] - BOW[i - 1]![0]);
  return (z < 0 ? -1 : 1) * (ARC[i - 1]! + (ARC[i]! - ARC[i - 1]!) * k);
};
const outward = (s: number, y: number): Vec3 => {
  const a = skin(s, y, 0), b = skin(s, y, 0.1);
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};

/** The part of a convex outline on one side of u = c. */
function clip(p: Ring, c: number, keepBelow: boolean): Ring {
  const out: Ring = [];
  const inside = (u: number): boolean => (keepBelow ? u <= c + 1e-9 : u >= c - 1e-9);
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[(i + 1) % p.length]!;
    if (inside(a[0])) out.push(a);
    if (inside(a[0]) !== inside(b[0]) && Math.abs(a[0] - c) > 1e-9 && Math.abs(b[0] - c) > 1e-9) out.push([c, a[1] + ((b[1] - a[1]) * (c - a[0])) / (b[0] - a[0])]);
  }
  return out;
}
const CUTS: number[] = [...ARC.slice(1).map((a) => -a).reverse(), ...ARC];

/** A convex outline in (s, y) laid `d` off the face, broken where the face is, so that nothing shows through at its edges. */
export function drape(m: MeshBuilder, mat: string, poly: Ring, d: number): void {
  const lo = Math.min(...poly.map((p) => p[0])), hi = Math.max(...poly.map((p) => p[0]));
  const cuts = CUTS.filter((c) => c > lo + 1e-6 && c < hi - 1e-6);
  let rest = poly;
  for (let i = 0; i <= cuts.length; i++) {
    const part = i < cuts.length ? clip(rest, cuts[i]!, true) : rest;
    if (i < cuts.length) rest = clip(rest, cuts[i]!, false);
    if (part.length < 3) continue;
    const s = part.reduce((t, p) => t + p[0], 0) / part.length;
    fan(m, mat, part.map(([u, v]) => skin(u, v, d)), outward(s, part[0]![1]));
  }
}

/** A band between two outlines of equal length, laid `d` off the face. */
function band(m: MeshBuilder, mat: string, outer: Ring, inner: Ring, d: number): void {
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    drape(m, mat, [outer[i]!, outer[j]!, inner[j]!, inner[i]!], d);
  }
}

/** A flat window on a side: its rubber and its pane in one plane just off the wall. */
function flatPane(m: MeshBuilder, at: Place, n: Vec3, outline: Ring, rim: number): void {
  const o = ccw(outline), i = inset(o, rim);
  m.scope("rim", () => ringOn(m, "rubber", at, n, o, i, 0, 0.006, false));
  m.scope("pane", () => patch(m, "glass", at, n, i, 0.006));
}

// --- the shell -------------------------------------------------------------------------------

/** The wall's foot where the corner begins, on the skirt's slope. */
const KNEE: Span = [9.119, 0.649];
const footAt = (z: number): number => (Math.abs(z) > 1.496 ? KNEE[1] : FOOT);

function face(m: MeshBuilder): void {
  // the paint's boundaries at each column: no paint lies on paint
  const lines = (z: number): number[] => {
    const t = Math.min(1, Math.abs(z) / SHOULDER), r = Math.max(0, (Math.abs(z) - 1.35) / (W - 1.35));
    const lo = POINT[0] + (WAIST_FACE[0] - POINT[0]) * t, hi = POINT[1] + (WAIST_FACE[1] - POINT[1]) * t;
    return [footAt(z), LOW[0], LOW[1], lo + (r > 0 ? (WAIST[0] - lo) * Math.min(1, r) : 0), hi + (r > 0 ? (WAIST[1] - hi) * Math.min(1, r) : 0), RIM];
  };
  const mats = ["ssDark", "ssYellow", "ssDark", "ssYellow", "ssLight"];
  const names = ["skirt", "lower stripe", "lamp field", "vee", "screen field"];
  const zs = [...BOW.slice(1).map((p) => -p[0]).reverse(), ...BOW.map((p) => p[0])];
  for (let k = 0; k < mats.length; k++)
    m.scope(names[k]!, () => {
      for (let i = 1; i < zs.length; i++) {
        const a = zs[i - 1]!, b = zs[i]!;
        const P = (z: number, j: number): Vec3 => { const y = lines(z)[j]!; return [faceX(y) - bow(z), y, z]; };
        fan(m, mats[k]!, [P(a, k), P(b, k), P(b, k + 1), P(a, k + 1)], outward(along((a + b) / 2), 2));
      }
    });
}

export const DOOR = { x: [6.93, 7.46], y: [1.62, 3.41], r: 0.17, deep: 0.05 } as const;
/** Behind this the two stripes stand out as mouldings. */
const MOULD = { waist: 6.6, low: 7.74, end: 7.82 } as const;
const ROWS = [LOW[0], 1.45, LOW[1], DOOR.y[0], WAIST[0], 2.485, WAIST[1], DOOR.y[1], RIM] as const;
/** The wall's columns from the middle to the face's corner; the rim's underside breaks at the same ones. */
const COLUMNS = [0, MOULD.waist, DOOR.x[0], DOOR.x[1], MOULD.low, MOULD.end, 7.962, 8.255] as const;
const SILL_LINE: Table = [[0, SILL], [7.962, SILL], [8.255, SKIRT], [9.043, SKIRT]];

/** The right wall of one end, from the middle to the corner: every shared edge has the same corners. */
function wall(m: MeshBuilder): void {
  const OUT: Vec3 = [0, 0, 1];
  const quad = (mat: string, ...p: ReadonlyArray<readonly [number, number]>): void => fan(m, mat, p.map(([x, y]): Vec3 => [x, y, W]), OUT);
  const colour = (x0: number, k: number): string => {
    // k: the row below ROWS[k]
    const y1 = ROWS[k]!, yellowWaist = x0 >= MOULD.waist - 1e-9;
    if (k === 0) return "ssDark";
    if (y1 <= LOW[1]) return x0 >= MOULD.end - 1e-9 ? "ssYellow" : "ssDark";
    if (y1 <= WAIST[0]) return "ssDark";
    if (y1 <= WAIST[1]) return yellowWaist ? "ssYellow" : y1 <= 2.486 ? "ssDark" : "ssLight";
    return "ssLight";
  };
  for (let i = 0; i < COLUMNS.length; i++) {
    const x0 = COLUMNS[i]!, last = i === COLUMNS.length - 1;
    const right = (y: number): number => (last ? wallEnd(y) : COLUMNS[i + 1]!);
    for (let k = 0; k < ROWS.length; k++) {
      const y1 = ROWS[k]!, mat = colour(x0, k);
      if (k === 0) {
        if (last) quad(mat, [x0, y1], [x0, SKIRT], [SILL_LINE[3]![0], SKIRT], [KNEE[0], KNEE[1]], [right(y1), y1]);
        else quad(mat, [x0, lerpTable(SILL_LINE, x0)], [right(0), lerpTable(SILL_LINE, right(0))], [right(y1), y1], [x0, y1]);
        continue;
      }
      const y0 = ROWS[k - 1]!;
      // the doorway stays open; the lower stripe steps down to the cab's over a short slope
      if (x0 === DOOR.x[0] && y0 >= DOOR.y[0] - 1e-9 && y1 <= DOOR.y[1] + 1e-9) continue;
      const a: [number, number] = [x0, y0], b: [number, number] = [right(y0), y0], c: [number, number] = [right(y1), y1], d: [number, number] = [x0, y1];
      if (x0 === MOULD.low && k === 1) { quad("ssDark", a, b, d); quad("ssYellow", b, c, d); }
      else quad(x0 === MOULD.low && k === 2 ? "ssYellow" : mat, a, b, c, d);
    }
  }
  m.scope("doorway", () => doorway(m));
}

/** The cab door, set back in its opening under a rounded head. */
function doorway(m: MeshBuilder): void {
  const x0 = DOOR.x[0], x1 = DOOR.x[1], y0 = DOOR.y[0], y1 = DOOR.y[1], z = W - DOOR.deep, r = DOOR.r, n = 3;
  const OUT: Vec3 = [0, 0, 1];
  const head = (left: boolean): Array<[number, number]> => {
    const out: Array<[number, number]> = [];
    for (let i = 0; i <= n; i++) {
      const a = (Math.PI / 2) * (i / n);
      out.push(left ? [x0 + r - r * Math.cos(a), y1 - r + r * Math.sin(a)] : [x1 - r + r * Math.cos(a), y1 - r + r * Math.sin(a)]);
    }
    return out;
  };
  m.scope("head", () => {
    for (const left of [true, false]) fan(m, "ssLight", [[left ? x0 : x1, y1, W], ...head(left).map(([x, y]): Vec3 => [x, y, W])], OUT);
  });
  const ys = [y0, WAIST[0], WAIST[1], y1 - r];
  m.scope("jambs", () => {
    for (const x of [x0, x1]) for (let i = 1; i < ys.length; i++) fan(m, i === 2 ? "ssYellowDim" : i === 1 ? "ssDarkDim" : "ssLightDim", [[x, ys[i - 1]!, W], [x, ys[i]!, W], [x, ys[i]!, z], [x, ys[i - 1]!, z]], [x === x0 ? 1 : -1, 0, 0]);
    for (const left of [true, false]) {
      const q = head(left);
      for (let i = 1; i < q.length; i++) fan(m, "ssLightDim", [[q[i - 1]![0], q[i - 1]![1], W], [q[i]![0], q[i]![1], W], [q[i]![0], q[i]![1], z], [q[i - 1]![0], q[i - 1]![1], z]], [left ? 1 : -1, -1, 0]);
    }
    fan(m, "ssLightDim", [[x0 + r, y1, W], [x1 - r, y1, W], [x1 - r, y1, z], [x0 + r, y1, z]], DOWN);
    fan(m, "ssSeam", [[x0, y0, W], [x1, y0, W], [x1, y0, z], [x0, y0, z]], UP);
  });
  m.scope("leaf", () => {
    const at = (x: number, y: number): Vec3 => [x, y, z];
    fan(m, "ssDark", [at(x0, y0), at(x1, y0), at(x1, ys[1]!), at(x0, ys[1]!)], OUT);
    fan(m, "ssYellow", [at(x0, ys[1]!), at(x1, ys[1]!), at(x1, ys[2]!), at(x0, ys[2]!)], OUT);
    fan(m, "ssLight", [at(x0, ys[2]!), at(x1, ys[2]!), ...head(false).map(([x, y]) => at(x, y)), ...head(true).reverse().map(([x, y]) => at(x, y))], OUT);
    const on: Place = (x, y, d) => [x, y, z + d];
    // the joint round the leaf, the kick plate and the handle
    ringOn(m, "ssSeam", on, OUT, rect(x0 + 0.02, y0 + 0.05, x1 - 0.02, y1 - r), rect(x0 + 0.032, y0 + 0.062, x1 - 0.032, y1 - r - 0.012), 0, 0.004, false);
    patch(m, "ssSeam", on, OUT, rect(x0 + 0.05, y0 + 0.085, x1 - 0.05, y0 + 0.115), 0.005);
    m.rod("rail", [x1 - 0.1, 2.58, z + 0.03], [x1 - 0.1, 2.72, z + 0.03], 0.012, 5);
  });
}

/** The cap's outline at inset i: round the front from the rear left corner to the rear right one. */
const CAP_REAR = 7.72;
function capRing(i: number, y: number): Vec3[] {
  const k = 1 - i / W, half = BOW.map((p): Vec3 => [faceX(RIM) - p[1] - i, y, p[0] * k]);
  const rear = CAP_REAR + i * 0.8;
  const right: Vec3[] = [...half.slice(1), [rear + 0.12, y, W * k], [rear, y, (W - 0.1) * k]];
  return [...right.map((p): Vec3 => [p[0], p[1], -p[2]]).reverse(), half[0]!, ...right];
}
const CAP: ReadonlyArray<readonly [number, number]> = [[-0.02, LIP], [0.01, 3.76], [0.09, 3.905], [0.28, 4.035], [0.62, 4.105]];

/** The rim round the cab with its dark underside, and the cap sloping in over it. */
function cabRoof(m: MeshBuilder): void {
  const reach = OUTER - W;
  const ss = CUTS, rim = (y: number, d: number): Vec3[] => ss.map((s) => { const p = skin(s, RIM, d); return [p[0], y, p[2]]; });
  m.scope("rim", () => {
    strip(m, "shade", rim(RIM, 0), rim(RIM, reach), DOWN);
    const lo = rim(RIM, reach), hi = rim(LIP, reach);
    for (let i = 1; i < lo.length; i++) fan(m, "gutter", [lo[i - 1]!, lo[i]!, hi[i]!, hi[i - 1]!], outward((ss[i - 1]! + ss[i]!) / 2, RIM));
    strip(m, "gutter", rim(LIP, reach), capRing(CAP[0]![0], LIP).slice(2, -2), UP);
    for (const s of [-1, 1]) {
      const x1 = wallEnd(RIM);
      const xs = [7.0, ...COLUMNS.filter((x) => x > 7.0 && x < x1), x1];
      // on from the machine room's rim at the door
      fan(m, "shade", [[xs[0]!, RIM, s * OUTER], ...xs.map((x): Vec3 => [x, RIM, s * W]), [x1, RIM, s * OUTER]], DOWN);
      fan(m, "gutter", [[xs[0]!, RIM, s * OUTER], [x1, RIM, s * OUTER], [x1, LIP, s * OUTER], [xs[0]!, LIP, s * OUTER]], [0, 0, s]);
      fan(m, "gutter", [[7.6, LIP, s * OUTER], [x1, LIP, s * OUTER], [x1, LIP, s * 1.3], [7.6, LIP, s * 1.3]], UP);
    }
  });
  m.scope("cap", () => {
    for (let k = 1; k < CAP.length; k++) {
      const a = capRing(CAP[k - 1]![0], CAP[k - 1]![1]), b = capRing(CAP[k]![0], CAP[k]![1]);
      const n = a.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, p = a[i]!, q = a[j]!;
        const away: Vec3 = i === n - 1 ? [-1, 0.5, 0] : [q[2] - p[2], 0.4 * Math.hypot(q[0] - p[0], q[2] - p[2]), -(q[0] - p[0])];
        fan(m, "ssCap", [p, q, b[j]!, b[i]!], away);
      }
    }
    const top = capRing(CAP[CAP.length - 1]![0], CAP[CAP.length - 1]![1]);
    for (let i = 0; i < top.length; i++) fan(m, "ssCap", [[8.5, CROWN, 0], top[i]!, top[(i + 1) % top.length]!], UP);
  });
}

/** The machine room's roof from rim to rim, [z, y]. */
export const ROOF: Table = [[OUTER, LIP], [1.39, 3.78], [1.1, 3.92], [0.6, 3.99]];
const ROOF_TOP = 4.01;
/** The roof's height at z. */
export const roofY = (z: number): number => lerpTable([[0, ROOF_TOP], [0.6, 3.99], [1.1, 3.92], [1.39, 3.78], [OUTER, LIP]], Math.abs(z));

function roof(m: MeshBuilder): void {
  const X = 7.9;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right slope" : "left slope", () => {
      // under the eaves as far as the cab's own rim begins
      const inner = [-6.93, -6.6, 0, 6.6, 6.93].map((x): Vec3 => [x, RIM, s * W]);
      fan(m, "shade", [[-7.0, RIM, s * OUTER], [-7.0, RIM, s * W], ...inner, [7.0, RIM, s * W], [7.0, RIM, s * OUTER]], DOWN);
      fan(m, "gutter", [[-7.0, RIM, s * OUTER], [7.0, RIM, s * OUTER], [7.0, LIP, s * OUTER], [-7.0, LIP, s * OUTER]], [0, 0, s]);
      const r: Table = [...ROOF, [0, ROOF_TOP]];
      for (let i = 1; i < r.length; i++) fan(m, i === 1 ? "ssEave" : "ssRoof", [[-X, r[i - 1]![1], s * r[i - 1]![0]], [X, r[i - 1]![1], s * r[i - 1]![0]], [X, r[i]![1], s * r[i]![0]], [-X, r[i]![1], s * r[i]![0]]], [0, 1, s * 0.6]);
    });
}

/** The body's underside: along the sill and round the face's foot. */
function underside(m: MeshBuilder): void {
  const line: Table = [...SILL_LINE.slice(1), [KNEE[0], KNEE[1]]];
  const cols = [0, MOULD.waist, DOOR.x[0], DOOR.x[1], MOULD.low, MOULD.end, 7.962];
  fan(m, "underframe", [...cols.map((x): Vec3 => [x, SILL, -W]), ...[...cols].reverse().map((x): Vec3 => [x, SILL, W])], DOWN);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!;
    fan(m, "underframe", [[a[0], a[1], -W], [b[0], b[1], -W], [b[0], b[1], W], [a[0], a[1], W]], DOWN);
  }
  const foot = [...BOW.slice(1, LAST).map((p) => -p[0]).reverse(), ...BOW.slice(0, LAST).map((p) => p[0])].map((z): Vec3 => [faceX(FOOT) - bow(z), FOOT, z]);
  fan(m, "underframe", [[KNEE[0], KNEE[1], W], [KNEE[0], KNEE[1], -W], ...foot], DOWN);
}

// --- lettering -------------------------------------------------------------------------------

/** "Shao", the sound radical before the knife over the mouth, and "shan", the mountain. */
const SHAO: Glyph = [
  [[0.25, 1], [0.25, 0.9]], [[0.04, 0.88], [0.46, 0.88]], [[0.14, 0.82], [0.18, 0.66]], [[0.37, 0.82], [0.32, 0.66]], [[0, 0.62], [0.5, 0.62]],
  [[0.1, 0.48], [0.41, 0.48], [0.41, 0.02], [0.1, 0.02], [0.1, 0.48]], [[0.1, 0.25], [0.41, 0.25]],
  [[0.57, 0.94], [0.97, 0.94], [0.95, 0.56], [0.84, 0.58]], [[0.75, 0.94], [0.71, 0.7], [0.56, 0.52]],
  [[0.6, 0.4], [0.95, 0.4], [0.95, 0.02], [0.6, 0.02], [0.6, 0.4]],
];
const SHAN: Glyph = [[[0.5, 1], [0.5, 0.03]], [[0.06, 0.68], [0.06, 0.03], [0.94, 0.03]], [[0.94, 0.68], [0.94, 0]]];

/** The plate's text, "Shaoshan 1008", centred at (u, v) on a plate w by h; `dir` the way it reads along u. */
function plateText(m: MeshBuilder, at: Place, n: Vec3, u: number, v: number, w: number, h: number, dir: number, d: number): void {
  const H = h * 0.76, U = (t: number): number => u + dir * (t - 0.5) * w;
  glyphs(m, "silver", at, n, [SHAO], U(0.04), v - H / 2, w * 0.135, H, 1, w * 0.014, dir < 0, d);
  glyphs(m, "silver", at, n, [SHAN], U(0.2), v - H / 2, w * 0.115, H * 0.94, 1, w * 0.021, dir < 0, d);
  // the one is a bare stroke, the other figures stand close
  patch(m, "silver", at, n, ccw(rect(Math.min(U(0.358), U(0.388)), v - H / 2, Math.max(U(0.358), U(0.388)), v + H / 2)), d);
  for (const [i, c] of [...SS1_NUMBER].slice(1).entries())
    m.facets("silver", strokeText(c, 0, v - H / 2, H, w * 0.175, 0, false, w * 0.029).map(([p, q]) => at(U(0.418 + i * 0.178) + dir * p, q, d)), n);
}

/** What the early units' sides carry between the lower rib and the stripe: two characters, the emblem, two characters (read from SS1 202; 008's are too small to read). */
const DEPOT: ReadonlyArray<readonly [number, Glyph]> = [
  [0, [[[0.15, 0.8], [0.95, 0.8]], [[0.2, 0.8], [0.15, 0.3], [0.02, 0]], [[0.2, 0.52], [0.45, 0.52], [0.42, 0.15], [0.3, 0.18]], [[0.58, 1], [0.66, 0.4], [0.95, 0.02]], [[0.88, 0.58], [0.5, 0.05]]]],
  [1, [[[0.2, 0.92], [0.85, 0.92], [0.85, 0.7], [0.2, 0.7]], [[0.2, 0.92], [0.18, 0.4], [0.04, 0.02]], [[0.2, 0.52], [0.92, 0.52], [0.88, 0.05], [0.74, 0.08]], [[0.36, 0.36], [0.68, 0.36], [0.68, 0.14], [0.36, 0.14], [0.36, 0.36]]]],
  [2, [[[0.25, 0.28], [0.1, 0.5], [0.15, 0.78], [0.5, 0.95], [0.85, 0.78], [0.9, 0.5], [0.75, 0.28]], [[0.5, 0.95], [0.5, 1.08]], [[0.35, 0.58], [0.65, 0.58]], [[0.5, 0.58], [0.5, 0.02]], [[0.25, 0], [0.75, 0]]]],
  [3, [[[0.25, 0.95], [0.75, 0.95], [0.75, 0.78], [0.25, 0.78], [0.25, 0.95]], [[0.5, 1], [0.5, 0.66]], [[0.05, 0.66], [0.95, 0.66]], [[0.22, 0.52], [0.78, 0.52], [0.78, 0.2]], [[0.22, 0.52], [0.22, 0.2]], [[0.5, 0.42], [0.42, 0.18], [0.1, 0]], [[0.58, 0.18], [0.9, 0]]]],
  [4, [[[0.4, 0.95], [0.16, 0.84], [0.16, 0.02]], [[0.16, 0.6], [0.4, 0.6]], [[0.16, 0.38], [0.4, 0.38]], [[0.04, 0.14], [0.42, 0.22]], [[0.58, 0.55], [0.58, 0.92], [0.82, 0.92], [0.82, 0.6], [0.95, 0.58]], [[0.54, 0.44], [0.9, 0.44], [0.5, 0.02]], [[0.6, 0.32], [0.95, 0.02]]]],
];

// --- the face's fittings -----------------------------------------------------------------------

/** An upright plane ahead of the face, looked at from ahead. */
const upright = (x: number): Place => (z, y, d) => [x + d, y, z];
const AHEAD: Vec3 = [1, 0, 0];

export const SCREEN = { z: [0.056, 1.25], y: [2.665, 3.4] } as const;
/** How far the panes stand off the face, in one plane with their rubbers. */
const GLAZE = 0.004;
/** The bent corner pane, along the plan from the middle line. */
const CORNER: Span = [along(1.345), along(1.345) + 0.3];

function screen(m: MeshBuilder, s: number): void {
  const a = along(SCREEN.z[0]), b = along(SCREEN.z[1]);
  const o = ccw(roundRect(Math.min(s * a, s * b), Math.max(s * a, s * b), SCREEN.y[0], SCREEN.y[1], 0.12, 3));
  const p = inset(o, 0.036);
  m.scope("rim", () => band(m, "rubber", o, p, GLAZE));
  m.scope("pane", () => drape(m, "glass", p, GLAZE));
  m.scope("wiper", () => {
    const at = (z: number, y: number, d: number): Vec3 => skin(along(s * z), y, d);
    // from its spindle over the middle of the pane, the blade hanging nearly upright
    m.rod("rubber", at(0.64, 3.455, -0.01), at(0.64, 3.455, 0.07), 0.032, 5);
    m.rod("rubber", at(0.64, 3.46, 0.06), at(0.72, 3.1, 0.05), 0.014, 4, false);
    m.rod("rubber", at(0.68, 3.455, 0.05), at(0.735, 3.1, 0.046), 0.008, 3, false);
    m.rod("rubber", at(0.69, 3.28, 0.034), at(0.77, 2.76, 0.034), 0.015, 4);
  });
}

function cornerPane(m: MeshBuilder, s: number): void {
  const [a, b] = CORNER;
  const o = ccw(roundRect(Math.min(s * a, s * b), Math.max(s * a, s * b), 2.66, 3.4, 0.075, 2));
  m.scope("rim", () => band(m, "rubber", o, inset(o, 0.028), GLAZE));
  m.scope("pane", () => drape(m, "glass", inset(o, 0.028), GLAZE));
}

/** The railway's emblem: an open ring with its arched knob on top round a rail's section, on a red disc in a silver rim. */
export const EMBLEM = { y: 2.27, r: 0.24, x: 9.725 } as const;
function emblem(m: MeshBuilder): void {
  const cy = EMBLEM.y, r = EMBLEM.r, k = r / 0.215, at = upright(EMBLEM.x);
  m.scope("mount", () => m.sweep("ssLight", "x", ngon(14, r * 0.93, 0, 0, cy), 9.58, ngon(14, r * 0.93, 0, 0, cy), EMBLEM.x - 0.03, false));
  m.scope("rim", () => { plateOn(m, "silver", at, AHEAD, ngon(18, r, 0, 0, cy), -0.04, 0); fan(m, "silver", ngon(18, r, 0, 0, cy).map(([z, y]) => at(z, y, -0.04)), [-1, 0, 0]); });
  m.scope("field", () => patch(m, "ssRed", at, AHEAD, ngon(18, r - 0.018, 0, 0, cy), 0.005));
  const pts: Vec3[] = [];
  const P = (rr: number, a: number): Vec3 => at(rr * k * Math.cos(a), cy + 0.005 + rr * k * Math.sin(a), 0.01);
  const a0 = -0.25 * Math.PI, a1 = 1.25 * Math.PI, n = 14;
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
    pts.push(P(0.158, p), P(0.158, q), P(0.12, q), P(0.158, p), P(0.12, q), P(0.12, p));
  }
  const shapes: readonly Ring[] = [
    [[-0.034, 0.155], [0.034, 0.155], [0.026, 0.186], [-0.026, 0.186]],
    [[-0.058, 0], [0.058, 0], [0.058, 0.035], [0.038, 0.055], [-0.038, 0.055], [-0.058, 0.035]],
    [[-0.02, -0.12], [0.02, -0.12], [0.02, 0], [-0.02, 0]],
    [[-0.11, -0.168], [0.11, -0.168], [0.105, -0.146], [0.02, -0.12], [-0.02, -0.12], [-0.105, -0.146]],
  ];
  for (const q of shapes) for (let i = 1; i + 1 < q.length; i++) for (const c of [q[0]!, q[i]!, q[i + 1]!]) pts.push(at(c[0] * k, cy + c[1] * k, 0.01));
  m.scope("sign", () => m.facets("silver", pts, AHEAD));
}

/** The lamps' box: a bright bezel round a ribbed plate, the white lens outboard, the red one inboard. */
export const LAMP = { z: [0.82, 1.35], y: [1.735, 1.995], x: 9.76 } as const;
function lamps(m: MeshBuilder, s: number): void {
  const z0 = Math.min(s * LAMP.z[0], s * LAMP.z[1]), z1 = Math.max(s * LAMP.z[0], s * LAMP.z[1]);
  const o = ccw(roundRect(z0, z1, LAMP.y[0], LAMP.y[1], 0.035, 1)), body = inset(o, 0.012), at = upright(LAMP.x);
  m.scope("box", () => plateOn(m, "ssDark", at, AHEAD, body, -0.42, -0.06));
  m.scope("bezel", () => {
    ringOn(m, "silver", at, AHEAD, o, inset(o, 0.024), -0.065, 0);
    fan(m, "silver", o.map(([z, y]) => at(z, y, -0.065)), [-1, 0, 0]);
  });
  m.scope("plate", () => {
    const i = inset(o, 0.024);
    patch(m, "housing", at, AHEAD, i, 0);
    for (let k = 0; k < 9; k++) { const z = z0 + 0.05 + (k * (z1 - z0 - 0.1)) / 8; fan(m, "lampRib", [at(z - 0.006, LAMP.y[0] + 0.03, 0.003), at(z + 0.006, LAMP.y[0] + 0.03, 0.003), at(z + 0.006, LAMP.y[1] - 0.03, 0.003), at(z - 0.006, LAMP.y[1] - 0.03, 0.003)], AHEAD); }
  });
  const y = 1.868;
  m.scope("headlamp", () => { patch(m, "lampDark", at, AHEAD, ngon(10, 0.09, 0, s * 1.2, y), 0.006); boss(m, "lampHead", at, AHEAD, s * 1.2, y, 0.077, 0, 0.014, 10); });
  m.scope("tail lamp", () => { patch(m, "lampDark", at, AHEAD, ngon(10, 0.09, 0, s * 0.97, y), 0.006); boss(m, "lampRed", at, AHEAD, s * 0.97, y, 0.077, 0, 0.014, 10); });
}

const LEDGE_Z = [0, 0.5, 0.82, 1.18, 1.35, 1.44, 1.472, 1.492, W] as const;
const RED = 3;
/** The ledge round the cab over the lower stripe, [x, z] outside and inside, a length of it red. */
function ledge(m: MeshBuilder): void {
  const Y = LOW[1], T = 0.026;
  // the inner edge lies just inside the skin, the red length between 0.82 and 1.18 m
  const half = LEDGE_Z.map((z): { o: [number, number]; i: [number, number] } => {
    const st = along(z), back = lerpTable(BOW, z), out = 0.13 - 0.082 * Math.min(1, (back / 0.66) ** 1.2);
    const p = skin(st, Y, 0), n = outward(st, Y), l = Math.hypot(n[0], n[2]);
    return { o: [p[0] + (out * n[0]) / l, Math.min(OUTER, p[2] + (out * n[2]) / l)], i: [p[0] - 0.03, p[2] - (z > 1.19 ? 0.014 : 0)] };
  });
  half.push({ o: [MOULD.low, OUTER], i: [MOULD.low, W - 0.012] });
  for (const s of [-1, 1])
    for (let i = 1; i < half.length; i++) {
      const a = half[i - 1]!, b = half[i]!;
      const top = (p: [number, number]): Vec3 => [p[0], Y + T, s * p[1]], low = (p: [number, number]): Vec3 => [p[0], Y, s * p[1]];
      const side: Vec3 = [s * (a.o[1] - b.o[1]) * -s, 0, s * (a.o[0] - b.o[0])];
      const mat = i === RED ? "ssRed" : "ledge";
      fan(m, mat, [top(a.o), top(b.o), top(b.i), top(a.i)], UP);
      fan(m, "shade", [low(a.o), low(b.o), low(b.i), low(a.i)], DOWN);
      fan(m, mat, [top(a.o), top(b.o), low(b.o), low(a.o)], side);
      if (i === half.length - 1) fan(m, mat, [top(b.o), top(b.i), low(b.i), low(b.o)], [-1, 0, 0]);
    }
}

/** The big headlight on the cap's front, its drum running back into it. */
export const HEADLIGHT = { y: 3.83, r: 0.225, x: 9.63 } as const;
function headlight(m: MeshBuilder): void {
  const H = HEADLIGHT, at = upright(H.x), n = 14;
  m.scope("drum", () => {
    m.sweep("headDrum", "x", ngon(n, 0.17, 0, 0, H.y + 0.03), 9.05, ngon(n, 0.215, 0, 0, H.y), 9.42, false);
    m.sweep("headDrum", "x", ngon(n, 0.215, 0, 0, H.y), 9.42, ngon(n, 0.215, 0, 0, H.y), 9.6, false);
  });
  m.scope("rim", () => {
    ringOn(m, "headRim", at, AHEAD, ngon(n, H.r, 0, 0, H.y), ngon(n, H.r - 0.03, 0, 0, H.y), -0.06, 0.008);
    fan(m, "headRim", ngon(n, H.r, 0, 0, H.y).map(([z, y]) => at(z, y, -0.06)), [-1, 0, 0]);
  });
  // the casing of its transformer behind the drum
  m.scope("casing", () => block(m, "hood", 9.02, 9.38, 3.95, 4.13, -0.16, 0.18));
  // a shallow bowl behind the lens, brighter in its middle
  m.scope("lens", () => {
    ringOn(m, "lampBowl", at, AHEAD, ngon(n, H.r - 0.03, 0, 0, H.y), ngon(n, 0.135, 0, 0, H.y), 0, 0.008, false);
    patch(m, "lampHead", at, AHEAD, ngon(n, 0.135, 0, 0, H.y), 0.008);
  });
}

/** The front plate under the ledge. */
export const PLATE = { z: 0.475, y: [1.255, 1.497], x: 9.805 } as const;

function faceFittings(m: MeshBuilder): void {
  for (const s of [-1, 1]) {
    const name = s > 0 ? "right" : "left";
    m.scope(`${name} windscreen`, () => screen(m, s));
    m.scope(`${name} corner window`, () => cornerPane(m, s));
    m.scope(`${name} lamps`, () => lamps(m, s));
    m.scope(`${name} grab rail`, () => {
      const at = (z: number, d: number): Vec3 => skin(along(s * z), 2.55, d);
      pipe(m, "ssRed", [at(0.27, -0.005), at(0.29, 0.06), at(1.13, 0.07), at(1.15, -0.005)], 0.021, 4);
    });
  }
  m.scope("headlight", () => headlight(m));
  m.scope("emblem", () => emblem(m));
  m.scope("ledge", () => ledge(m));
  m.scope("number plate", () => {
    const at = upright(PLATE.x), y = (PLATE.y[0] + PLATE.y[1]) / 2;
    block(m, "ssDark", 9.6, PLATE.x - 0.02, 1.32, 1.44, -0.3, 0.3);
    const o = rect(-PLATE.z, PLATE.y[0], PLATE.z, PLATE.y[1]);
    plateOn(m, "ssRed", at, AHEAD, o, -0.03, 0);
    fan(m, "ssRed", o.map(([z, v]) => at(z, v, -0.03)), [-1, 0, 0]);
    plateText(m, at, AHEAD, 0, y, PLATE.z * 2, PLATE.y[1] - PLATE.y[0], -1, 0.006);
  });
}

// --- the cab's sides -------------------------------------------------------------------------

/** One side of one end, s the side, drawn in the end's own frame. */
function cabSide(m: MeshBuilder, s: number, end: 1 | 2): void {
  const at: Place = (x, y, d) => [x, y, s * (W + d)];
  const OUT: Vec3 = [0, 0, s];
  m.scope("cab window", () => {
    const o = roundRect(8.3, 8.94, 2.6, 3.37, 0.1, 2);
    m.scope("surround", () => ringOn(m, "ssLightDim", at, OUT, o, inset(o, 0.014), 0, 0.004, false));
    flatPane(m, at, OUT, roundRect(8.345, 8.895, 2.645, 3.325, 0.085, 2), 0.028);
  });
  m.scope("window rail", () => pipe(m, "ssRed", [[7.7, 2.575, s * (W - 0.005)], [7.72, 2.575, s * 1.53], [8.93, 2.575, s * 1.53], [8.95, 2.575, s * (W - 0.005)]], 0.021, 4));
  m.scope("number plate", () => {
    const o = rect(7.82, 2.1, 8.51, 2.3);
    ringOn(m, "silver", at, OUT, o, inset(o, 0.014), -0.005, 0.02);
    patch(m, "ssRed", at, OUT, inset(o, 0.014), 0.02);
    plateText(m, at, OUT, 8.165, 2.2, 0.655, 0.165, s, 0.025);
  });
  m.scope("end number", () => {
    const c: Span = [8.17, 1.855];
    for (const [a, b] of [[0.08, 0.42], [0.58, 0.92], [1.08, 1.42], [1.58, 1.92]] as const) {
      const pts: Vec3[] = [], n = 2, r0 = 0.1, r1 = 0.112;
      const p = (r: number, t: number): Vec3 => at(c[0] + r * Math.cos(t * Math.PI), c[1] + r * 1.1 * Math.sin(t * Math.PI), 0.004);
      for (let i = 0; i < n; i++) { const t = a + ((b - a) * i) / n, u = a + ((b - a) * (i + 1)) / n; pts.push(p(r1, t), p(r1, u), p(r0, u), p(r1, t), p(r0, u), p(r0, t)); }
      m.facets("ssWhite", pts, OUT);
    }
    for (const d of end === 1 ? [0] : [-0.022, 0.022]) patch(m, "ssWhite", at, OUT, rect(c[0] + d - 0.007, c[1] - 0.045, c[0] + d + 0.007, c[1] + 0.045), 0.004);
    for (const y of [-0.055, 0.045]) patch(m, "ssWhite", at, OUT, rect(c[0] - 0.04, c[1] + y, c[0] + 0.04, c[1] + y + 0.012), 0.004);
  });
  m.scope("handrails", () => {
    // two long bars beside the door, each on a bracket standing forward of it at both ends
    for (const x of [6.79, 7.53]) {
      m.rod("rail", [x, 1.27, s * 1.528], [x, 3.1, s * 1.528], 0.019, 5);
      for (const y of [1.31, 3.06]) { m.rod("bracket", [x, y, s * 1.526], [x + 0.1, y, s * 1.515], 0.016, 4, false); boss(m, "bracket", at, OUT, x + 0.1, y, 0.04, 0, 0.028, 5); }
    }
  });
  m.scope("foothold", () => {
    patch(m, "black", at, OUT, rect(6.98, 1.15, 7.4, 1.28), 0.004);
    fan(m, "ledge", [at(6.98, 1.15, 0.004), at(7.4, 1.15, 0.004), at(7.4, 1.14, 0.02), at(6.98, 1.14, 0.02)], [0, 1, s * 0.5]);
  });
  m.scope("lifting pad", () => boss(m, "ssRib", at, OUT, 5.4, 1.335, 0.085, -0.005, 0.045, 8));
  m.scope("marks", () => {
    for (const y of [0.955, 1.01]) for (const x of [7.78, 7.87]) patch(m, "ssWhite", at, OUT, rect(x, y, x + 0.065, y + 0.035), 0.004);
    patch(m, "ssWhite", at, OUT, rect(5.58, 0.94, 5.595, 1.03), 0.004);
  });
}

// --- the machine room's sides ------------------------------------------------------------------

/** The columns' ends, front half; the small middle window and the other half by symmetry. */
const COLS: readonly Span[] = [[5.645, 6.7], [4.38, 5.44], [3.08, 4.18], [1.85, 2.9], [0.57, 1.58]];
/** Which columns hold a window under a louvre: on 008's side the two next to the middle, on the other the middle one and the end one. */
export const GLAZED: Readonly<Record<"left" | "right", readonly number[]>> = { left: [3, 4], right: [0, 4] };
export const LOUVRES = { upper: [3.145, 3.535], lower: [2.77, 3.07], window: [2.735, 3.13] } as const;

/** A tier of louvres: each slat leans out over the dark slot under it. */
function louvre(m: MeshBuilder, at: Place, s: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  const p = (y1 - y0) / n, lit: Vec3[] = [], dim: Vec3[] = [], ends: [Vec3[], Vec3[]] = [[], []];
  const quad = (to: Vec3[], ya: number, da: number, yb: number, db: number): void => { const a = at(x0, ya, da), b = at(x1, ya, da), c = at(x1, yb, db), d = at(x0, yb, db); to.push(a, b, c, a, c, d); };
  for (let i = 0; i < n; i++) {
    const t = y1 - i * p;
    quad(lit, t - p * 0.62, 0.03, t, 0);
    quad(dim, t - p, 0, t - p * 0.62, 0.03);
    for (const x of [x0, x1]) (x === x0 ? ends[0] : ends[1]).push(at(x, t - p, 0), at(x, t - p * 0.62, 0.03), at(x, t, 0));
  }
  m.facets("ssSlat", ends[0], [-1, 0, 0]);
  m.facets("ssSlat", ends[1], [1, 0, 0]);
  m.facets("ssSlat", lit, [0, 0.4, s]);
  m.facets("ssSlot", dim, [0, -0.4, s]);
}

function machineRoom(m: MeshBuilder, s: number): void {
  const at: Place = (x, y, d) => [x, y, s * (W + d)], OUT: Vec3 = [0, 0, s], L = LOUVRES;
  const glazed = s < 0 ? GLAZED.left : GLAZED.right;
  m.scope("louvres", () => {
    for (const e of [1, -1]) for (const [k, c] of COLS.entries()) {
      const x0 = Math.min(e * c[0], e * c[1]), x1 = Math.max(e * c[0], e * c[1]);
      louvre(m, at, s, x0, x1, L.upper[0], L.upper[1], 7);
      if (!glazed.includes(k)) louvre(m, at, s, x0, x1, L.lower[0], L.lower[1], 5);
    }
  });
  m.scope("windows", () => {
    const small = s < 0 ? 0.33 : 0.23;
    for (const e of [1, -1]) for (const k of glazed) { const c = COLS[k]!; flatPane(m, at, OUT, roundRect(Math.min(e * c[0], e * c[1]), Math.max(e * c[0], e * c[1]), L.window[0], L.window[1], 0.06, 1), 0.028); }
    flatPane(m, at, OUT, roundRect(-small, small, L.window[0] + 0.03, L.window[1] + 0.05, 0.06, 1), 0.028);
  });
  m.scope("stripes", () => {
    // half-round mouldings; the lower one runs on under the doors to the cab's ledge
    const mould = (X: number, y0: number, y1: number): void => {
      const c = (y0 + y1) / 2, h = (y1 - y0) / 2;
      const q = [-1, -0.6, 0.15, 0.75, 1].map((t, i): [number, number] => [s * (W + [-0.004, 0.036, 0.046, 0.03, -0.004][i]!), c + t * h]);
      for (let i = 1; i < q.length; i++) fan(m, "ssYellow", [[-X, q[i - 1]![1], q[i - 1]![0]], [X, q[i - 1]![1], q[i - 1]![0]], [X, q[i]![1], q[i]![0]], [-X, q[i]![1], q[i]![0]]], [0, i === 1 ? -1 : i === 4 ? 1 : 0, s]);
      for (const e of [-1, 1]) fan(m, "ssYellow", q.map(([z, y]): Vec3 => [e * X, y, z]), [e, 0, 0]);
    };
    mould(MOULD.waist, 2.42, 2.55);
    mould(MOULD.low, 1.45, 1.58);
  });
  m.scope("ribs", () => {
    for (const y of [1.88, 2.12]) {
      const q: ReadonlyArray<readonly [number, number]> = [[-0.02, -0.003], [-0.006, 0.02], [0.008, 0.02], [0.02, -0.003]];
      for (let i = 1; i < q.length; i++) fan(m, i === 1 ? "ssSeam" : "ssRib", [at(-6.7, y + q[i - 1]![0], q[i - 1]![1]), at(6.7, y + q[i - 1]![0], q[i - 1]![1]), at(6.7, y + q[i]![0], q[i]![1]), at(-6.7, y + q[i]![0], q[i]![1])], [0, i - 2, s]);
      for (const e of [-1, 1]) fan(m, "ssRib", q.map(([v, d]) => at(e * 6.7, y + v, d)), [e, 0, 0]);
    }
  });
  m.scope("depot", () => { for (const [k, g] of DEPOT) glyphs(m, "ssWhite", at, OUT, [g], s * (k * 0.235 - 0.56), 1.64, 0.18, 0.175, 1, 0.017, s < 0, 0.004); });
  m.scope("builder's plate", () => {
    const o = rect(-0.26, 1.09, 0.26, 1.385);
    ringOn(m, "silver", at, OUT, o, inset(o, 0.016), -0.004, 0.014);
    patch(m, "plateRed", at, OUT, inset(o, 0.016), 0.014);
    // the works' star and name, three lines
    for (const [y, a] of [[1.3, 0.1], [1.215, 0.19], [1.14, 0.17]] as const) patch(m, "silver", at, OUT, rect(-a, y, a, y + 0.03), 0.018);
  });
}

export function body(m: MeshBuilder): void {
  const ends: ReadonlyArray<readonly [string, (fn: () => void) => void, 1 | 2]> = [["front", (fn) => fn(), 1], ["rear", (fn) => m.turned(0, fn), 2]];
  m.scope("body", () => {
    for (const [name, place] of ends)
      m.scope(`${name} shell`, () => place(() => {
        m.scope("face", () => face(m));
        m.scope("right wall", () => wall(m));
        m.scope("left wall", () => m.turned(0, () => m.mirroredX(() => wall(m))));
        m.scope("cab roof", () => cabRoof(m));
        m.scope("underside", () => underside(m));
      }));
    m.scope("roof", () => roof(m));
  });
  for (const [name, place, end] of ends)
    m.scope(`${name} cab`, () => place(() => {
      m.scope("face", () => faceFittings(m));
      for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => cabSide(m, s, end));
    }));
  m.scope("machine room", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => machineRoom(m, s)); });
}
