// The cab of the NS SLT (nlSlt.ts, assets/ns-slt/SOURCES.md), measured with cameras fitted jointly to
// five photographs of the class (2463, 2401, 2632 and two more units; 35 points, the residual about 1 px)
// and a surface fitted to the points and to the outlines seen on all five (1 - 2 px). Heights over the
// rail, d metres behind the foremost point of the white front (the tip), lateral positions from the centre
// line. The face runs back to the seam ahead of the cab door, 2.1 m behind the tip.
//
// What makes it the SLT's front: the dark bumper, one bowl from the white front down to 0.2 m over the
// rail, open round the coupler, a louvred grille on each corner, its top edge falling in a long S to the
// yellow line; the white panel with the round lamps inside the blue U; the blue running up beside the raked
// windscreen and turning back over the cab side along the roof's edge; and the blue band's long point.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { emblem } from "./nlSngFace.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body: the seam ahead of the cab door. */
export const JOIN = 2.1;
/** The coupling plane ahead of the tip: the coupler's head stands out of its bay. */
export const REACH = 0.2;
/**
 * The roof's edge (the gutter, where the blue ends over the white) and the crown: the published 4.21 m.
 * The cameras put the crown at 4.33 m; every height over the edge is its measured one drawn in by 0.46 / 0.58.
 */
export const SHOULDER = 3.75;
export const CROWN = 4.21;
/** The roof's section: a superellipse of this power from the edge to the crown. */
export const ROOF_POWER = 3;
/** The body's bottom, the yellow line and the blue band. */
export const BOTTOM = 0.74;
export const LINE = { foot: 0.8, top: 0.945 } as const;
export const BAND = { foot: 1.6, top: 3.22 } as const;

/** The centre line, d by height: the bowl, the upright white front, the windscreen raked 38 degrees, the cap rounding into the roof. */
const PROFILE: Pt[] = [
  [0.2, 0.24], [0.27, 0.19], [0.4, 0.14], [0.6, 0.07], [0.8, 0.02], [1.1, 0], [1.75, 0], [2.1, 0.055], [2.42, 0.2], [2.9, 0.48], [3.4, 0.8], [3.79, 1.1],
  [3.917, 1.28], [4.036, 1.47], [4.115, 1.65], [4.17, 1.85], [CROWN, JOIN],
];
/** The bowl's half widths below the body. */
const LOWER: Pt[] = [[0.2, 0.9], [0.27, 1.04], [0.4, 1.22], [0.55, 1.32], [0.68, 1.38]];
/** Where the flat of the face gives way to its corner. */
const FLAT: Pt[] = [[0.2, 0.5], [0.5, 0.6], [0.8, 0.73], [1.15, 0.79], [1.5, 0.82], [2.0, 0.8], [2.43, 0.71], [3.2, 0.73], [3.829, 0.8], [4.051, 0.65], [CROWN, 0]];
const ZS = 1.365;
/** The body's half width, for the corner's radius (the roof's superellipse as nlSlt.ts states it). */
const HALF: Pt[] = [
  ...LOWER, [0.8, 1.42], [SHOULDER, ZS],
  ...Array.from({ length: 12 }, (_, i): Pt => { const t = ((i + 1) / 12) * (Math.PI / 2); return i === 11 ? [CROWN, 0] : [SHOULDER + (CROWN - SHOULDER) * Math.sin(t) ** (2 / ROOF_POWER), ZS * Math.cos(t) ** (2 / ROOF_POWER)]; }),
];
/** The corner's depth back along the car: long at the bumper, tighter beside the windscreen. */
const DEPTH: Pt[] = [[0.2, 0.95], [0.5, 1.14], [0.8, 1.4], [1.15, 1.27], [1.5, 1.16], [2.0, 0.9], [2.43, 0.6], [3.2, 0.55], [3.75, 0.8], [3.917, 0.6], [4.051, 0.3], [CROWN, 0.001]];
const BULGE: Pt[] = [[0.2, 0.01], [2.0, 0.01], [2.43, 0.015], [3.2, 0.12], [3.829, 0.06], [4.051, 0.02], [CROWN, 0]];
/** The bowl's rear edge: under the cab door's front it curves forward to the foot. */
const REAR: Pt[] = [[0.2, 1.2], [0.27, 1.5], [0.35, 1.78], [0.45, 1.98], [0.6, 2.07], [BOTTOM, JOIN], [CROWN, JOIN]];
const ROWS: number[] = [0.2, 0.27, 0.38, 0.52, 0.65, 0.8, 0.95, 1.15, 1.35, 1.5, 1.62, 1.8, 1.95, 2.1, 2.25, 2.42, 2.65, 2.9, 3.2, 3.5, SHOULDER, 3.853, 3.956, 4.051, 4.123, 4.17, CROWN];

// ---------------------------------------------------------------------------
// the paint's edges

/** The bumper's top by d: level over the bay, then a long S down to the yellow line's foot. */
const BUMPER: Pt[] = [[0, 1.575], [0.015, 1.562], [0.04, 1.535], [0.09, 1.5], [0.16, 1.45], [0.36, 1.33], [0.55, 1.215], [0.77, 1.08], [1.04, 0.945], [1.3, 0.855], [1.55, 0.802], [1.7, LINE.foot], [JOIN, LINE.foot]];
/** The blue's outer edge: its half width by height round the U's foot, then d by height up the cab side to the roof's edge. */
const U_OUTER: Pt[] = [[1.75, 0], [1.76, 0.34], [1.8, 0.54], [1.84, 0.66], [1.9, 0.76], [1.975, 0.86], [2.13, 0.99], [2.35, 1.085]];
const U_BACK: Pt[] = [[2.35, 0.28], [2.65, 0.5], [2.98, 0.76], [3.25, 0.98], [3.5, 1.21], [3.64, 1.42], [3.71, 1.69], [3.74, JOIN], [SHOULDER, JOIN + 1]];
/** The white panel with the lamps inside the U, half width by height. */
const PANEL: Pt[] = [[1.855, 0], [1.87, 0.34], [1.92, 0.57], [2.0, 0.685], [2.08, 0.755], [2.21, 0.82], [2.42, 0.86]];
/** The windscreen's black border, its half width by height, and the clear glass in it. */
const SCREEN: Pt[] = [[2.42, 0.86], [2.8, 0.905], [3.35, 0.955], [3.849, 1.005]];
const GLASS: Pt[] = [[2.47, 0.775], [2.8, 0.825], [3.35, 0.885], [3.79, 0.935]];
/** The grey cap over the windscreen, half width by height: the blue runs up beside it onto the roof. */
const CAP: Pt[] = [[3.849, 1.005], [4.012, 1.02], [4.067, 1.0], [4.119, 0.95], [4.17, 0.87], [CROWN, 0.87]];
/** The blue band's point on the cab side, [d, y]. */
const POINT: Pt[] = [[JOIN + 0.1, BAND.top], [2.1, BAND.top], [1.88, 3.18], [1.65, 3.115], [1.4, 3.0], [1.19, 2.85], [0.98, 2.71], [0.76, 2.49], [0.685, 2.385], [0.67, 2.325], [0.7, 2.26], [0.8, 2.16], [1.1, 1.935], [1.44, 1.73], [1.62, 1.645], [1.8, BAND.foot], [JOIN + 0.1, BAND.foot]];
/** The open bay round the coupler, [lat, y] of its right half. */
const BAY: Pt[] = [[0.61, 1.54], [0.69, 1.525], [0.74, 1.47], [0.74, 1.35], [0.705, 1.04], [0.665, 0.79], [0.63, 0.705], [0.56, 0.655], [0.44, 0.635]];
const both = (half: readonly Pt[]): Pt[] => [...half, ...[...half].reverse().map(([l, y]): Pt => [-l, y])];

/** Inside a polygon (ray casting). */
function within(x: number, y: number, pts: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!, [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** A field symmetrical about the centre line, its half width by height. */
const ahead = (name: string, mat: string, half: readonly Pt[]): NoseLayer => {
  const [y0, y1] = [half[0]![0], half[half.length - 1]![0]];
  return { name, mat, where: { face: true, y: [y0, y1] }, inside: (q: NoseQuery) => q.y >= y0 && q.y <= y1 && Math.abs(q.lat) < edgeAt(half, q.y) };
};
const bayRing = both(BAY);

const LAYERS: NoseLayer[] = [
  { name: "yellow line", mat: "yellow", where: { y: [0.2, LINE.top] }, inside: (q) => q.d > 0.9 && q.y < LINE.top },
  { name: "bumper", mat: "bumper", where: { y: [0.2, 1.575] }, inside: (q) => q.y < edgeAt(BUMPER, q.d) },
  { name: "blue arc", mat: "blue", where: { y: [1.75, CROWN] }, inside: (q) => q.y >= 1.75 && (q.y < 2.35 ? Math.abs(q.lat) < edgeAt(U_OUTER, q.y) : q.d < edgeAt(U_BACK, q.y)) },
  ahead("lamp panel", "white", PANEL),
  { ...ahead("cap", "capGrey", CAP), where: { y: [3.849, CROWN] } },
  ahead("windscreen border", "black", SCREEN),
  ahead("windscreen", "cabGlass", GLASS),
  { name: "band point", mat: "blue", where: { y: [BAND.foot, BAND.top] }, inside: (q) => Math.abs(q.u) > 1 && within(q.d, q.y, POINT) },
  { name: "coupler bay", mat: NOSE_HOLE, where: { face: true, y: [0.63, 1.545] }, inside: (q) => within(q.lat, q.y, bayRing) },
];

// ---------------------------------------------------------------------------
// what stands on the face

const add = (p: Vec3, n: Vec3, k: number): Vec3 => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k];

/** The open bay: its walls lead from the bumper's edge back to a dark bulkhead. */
function bay(m: MeshBuilder, n: CabNose): void {
  const ring = bayRing.map(([l, y]): Pt => [l * 1.012, y > 1.1 ? y + 0.008 : y - 0.008]);
  const edge = ring.map(([l, y]): Vec3 => n.at(n.uAt(l, y), y).p), xb = n.s.e * (n.s.xTip - 1.1);
  const back = edge.map((p): Vec3 => [xb, p[1], p[2] * 0.92]);
  const cy = 1.09;
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length, a = edge[i]!, b = edge[j]!, c = back[j]!, d = back[i]!;
    let ny = b[2] - a[2], nz = a[1] - b[1];
    if (ny * (cy - (a[1] + b[1]) / 2) - nz * ((a[2] + b[2]) / 2) < 0) { ny = -ny; nz = -nz; }
    const l = Math.hypot(ny, nz);
    m.facets("recess", [a, b, c, a, c, d], [0, ny / l, nz / l]);
  }
  const wall: Vec3[] = [];
  for (let i = 1; i + 1 < back.length; i++) wall.push(back[0]!, back[i]!, back[i + 1]!);
  m.facets("recess", wall, [n.s.e, 0, 0]);
}

/** The bowl's rear, closed by a dark sheet along its edge, and its floor: the bogie stands behind it. */
function bowlRear(m: MeshBuilder, n: CabNose): void {
  const ys = ROWS.filter((y) => y < BOTTOM), e = n.s.e;
  const at = (y: number, s: number): Vec3 => n.at(4 * s, y).p;
  for (let i = 0; i < ys.length; i++) {
    const y0 = ys[i]!, y1 = ys[i + 1] ?? BOTTOM + 0.02;
    const [a, b, c, d] = [at(y0, 1), at(y0, -1), at(y1, -1), at(y1, 1)];
    const [dx, dy] = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(dx, dy);
    m.facets("under", [a, b, c, a, c, d], [(-e * dy) / l, (e * dx) / l, 0]);
  }
}

/** A thin line across the face through points [lat, y], `w` wide whichever way the face turns, following it. */
function seam(n: CabNose, pts: readonly Pt[], w: number, mat: string, proud = 0.005): void {
  const line: Array<{ p: Vec3; n: Vec3 }> = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12));
    for (let j = i ? 1 : 0; j <= k; j++) {
      const f = n.frameAt(a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k);
      line.push({ p: add(f.p, f.n, proud), n: f.n });
    }
  }
  ribbon(n.m, line, w, mat);
}

/** The bumper's seam running on along the cab side `s` at height y, from half width `lat` back to d. */
function sideSeam(n: CabNose, s: number, y: number, lat: number, d: number, w: number, mat: string): void {
  const u0 = n.uAt(s * lat, y), dAt = (u: number): number => n.s.xTip - n.s.e * n.at(u, y).p[0];
  let lo = u0, hi = 4 * s;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (dAt(mid) < d) lo = mid; else hi = mid; }
  const line = Array.from({ length: 21 }, (_, i) => { const u = u0 + ((lo - u0) * i) / 20, q = n.normal(u, y); return { p: add(n.at(u, y).p, q, 0.007), n: q }; });
  ribbon(n.m, line, w, mat);
}

/** A flat ribbon `w` wide along points on the face. */
function ribbon(m: MeshBuilder, line: ReadonlyArray<{ p: Vec3; n: Vec3 }>, w: number, mat: string): void {
  const across = line.map((q, i): Vec3 => {
    const [a, b] = [line[Math.max(0, i - 1)]!.p, line[Math.min(line.length - 1, i + 1)]!.p], t: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const x: Vec3 = [t[1] * q.n[2] - t[2] * q.n[1], t[2] * q.n[0] - t[0] * q.n[2], t[0] * q.n[1] - t[1] * q.n[0]], l = Math.hypot(x[0], x[1], x[2]);
    return [x[0] / l, x[1] / l, x[2] / l];
  });
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b, c, d] = [add(line[i]!.p, across[i]!, w / 2), add(line[i]!.p, across[i]!, -w / 2), add(line[i + 1]!.p, across[i + 1]!, -w / 2), add(line[i + 1]!.p, across[i + 1]!, w / 2)];
    m.facets(mat, [a, b, c, a, c, d], line[i]!.n);
  }
}

/** The grille on the bumper's corner: seven louvres, the lower ones shorter, in a rounded seam. */
function grille(n: CabNose, s: number): void {
  const inner = (y: number): number => 0.795 + (0.83 - y) * -0.2, outer = (y: number): number => 1.125 - (0.83 - y) * 0.45;
  for (let i = 0; i < 7; i++) {
    const y = 0.828 - i * 0.04;
    seam(n, [[s * inner(y), y], [s * outer(y), y]], 0.024, "recess", 0.006);
    seam(n, [[s * inner(y), y - 0.019], [s * outer(y - 0.019), y - 0.019]], 0.013, "louvre", 0.012);
  }
  const frame: Pt[] = [[0.76, 0.875], [1.13, 0.875], [1.165, 0.84], [1.155, 0.76], [1.075, 0.565], [1.04, 0.54], [0.73, 0.54], [0.7, 0.57], [0.73, 0.845], [0.76, 0.875]];
  seam(n, frame.map(([l, y]): Pt => [s * l, y]), 0.012, "recess");
}

function fittings(m: MeshBuilder, n: CabNose): void {
  const X = (d: number): number => n.s.e * (n.s.xTip - d);
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("bay", () => bay(m, n));
  m.scope("bowl rear", () => bowlRear(m, n));
  m.scope("grilles", () => { for (const s of [1, -1]) grille(n, s); });
  m.scope("lamps", () => {
    const disc = (mat: string, lat: number, y: number, r0: number, r1: number, proud: number): void => {
      const tris: Pt[] = [], k = 16, p = (r: number, i: number): Pt => [lat + r * Math.cos((2 * Math.PI * i) / k), y + r * Math.sin((2 * Math.PI * i) / k)];
      for (let i = 0; i < k; i++) { tris.push(p(r0, i), p(r1, i), p(r1, i + 1)); if (r0 > 0) tris.push(p(r0, i), p(r1, i + 1), p(r0, i + 1)); }
      n.decal(mat, tris, proud);
    };
    // one round unit in a moulded socket: white and red behind the same pale lens, the red its core
    for (const s of [1, -1]) {
      m.scope("socket", () => disc("socket", s * 0.565, 2.1, 0.098, 0.128, 0.007));
      m.scope("headlight", () => disc("lampHead", s * 0.565, 2.1, 0.045, 0.098, 0.01));
      m.scope("tail light", () => disc("lampTail", s * 0.565, 2.1, 0, 0.045, 0.01));
    }
    m.scope("cap lamp", () => n.lamp(0, 3.964, 0.105, "lampHead", "socket", 14, -0.022));
  });
  m.scope("seams", () => {
    // the hood over the lamps, down the cab side to the bumper, and the bumper's upper piece
    const s2: Pt[] = [[0.86, 2.42], [1.0, 2.405], [1.12, 2.365], [1.235, 2.28], [1.3, 2.12], [1.335, 1.92], [1.36, 1.72], [1.372, 1.462]];
    for (const s of [1, -1]) {
      seam(n, s2.map(([l, y]): Pt => [s * l, y]), 0.012, "seamGrey");
      seam(n, [[s * 0.735, 1.44], [s * 1.1, 1.445]], 0.012, "recess");
      sideSeam(n, s, 1.46, 1.16, JOIN - 0.04, 0.01, "seamGrey");
    }
  });
  m.scope("emblem", () => {
    // each triangle cut in four, so that it follows the bowed face
    const t = emblem(0.42), out: Pt[] = [], mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [t[i]!, t[i + 1]!, t[i + 2]!], [p, q, r] = [mid(a, b), mid(b, c), mid(c, a)];
      out.push(a, p, r, p, b, q, r, q, c, p, q, r);
    }
    n.decal("logoGrey", out.map(([u, v]): Pt => [u, v + 2.08]), 0.007);
  });
  m.scope("destination", () => {
    const text = "Utrecht C", h = 0.085, w = 0.055, gap = 0.014;
    n.decal("displayLit", strokeText(text, 0.14 - strokeWidth(text, w, gap) / 2, 3.58, h, w, gap, false, 0.012), 0.008);
  });
  m.scope("wiper", () => {
    const at = (l: number, y: number, proud: number): Vec3 => { const f = n.frameAt(l, y); return add(f.p, f.n, proud); };
    // the notch in the hood it is seated in, two rods to the blade's middle, the blade parked upright
    n.decal("black", [[-0.225, 2.425], [-0.18, 2.31], [0.15, 2.31], [-0.225, 2.425], [0.15, 2.31], [0.195, 2.425]], 0.009);
    m.rod("wiper", at(-0.07, 2.36, 0.03), at(0.47, 2.98, 0.05), 0.014, 5);
    m.rod("wiper", at(0.04, 2.38, 0.03), at(0.5, 2.93, 0.045), 0.011, 5);
    m.rod("wiper", at(0.53, 2.45, 0.03), at(0.5, 2.95, 0.034), 0.019, 5);
    m.rod("wiper", at(0.5, 2.95, 0.034), at(0.5, 3.33, 0.03), 0.015, 5);
  });
  m.scope("coupler", () => {
    // the Scharfenberg coupler: the shank from the bay's bulkhead, the head with its cone and cup, the
    // electrical box with its cover and warning signs over it, the release handle hanging below
    cube("recess", 1.1, -0.02, 0.86, 1.08, -0.13, 0.13);
    cube("couplerGrey", 0.2, -REACH + 0.07, 0.76, 1.15, -0.25, 0.25);
    cube("couplerPlate", 0.0, -REACH + 0.03, 0.78, 1.13, -0.23, 0.23);
    cube("couplerGrey", 0.22, -0.13, 1.16, 1.33, -0.31, 0.31);
    cube("couplerDark", 0.24, -0.1, 1.33, 1.355, -0.28, 0.28);
    for (const z of [0.27, -0.33]) cube("couplerDark", 0.12, -0.15, 0.95, 1.31, z, z + 0.06);
    cube("couplerGrey", 0.0, -0.12, 0.8, 0.86, 0.25, 0.44);
    for (const z of [0.17, -0.17]) m.facets("yellow", ([[0, 0.045], [-0.045, -0.035], [0.045, -0.035]] as Pt[]).map(([u, v]): Vec3 => [X(-0.134), 1.235 + v, z + u]), [n.s.e, 0, 0]);
    const disc = (z: number, r: number, d: number): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => [X(d), 0.955 + r * Math.sin((Math.PI * i) / 6), z + r * Math.cos((Math.PI * i) / 6)]);
    m.scope("cone", () => m.slab("couplerGrey", disc(0.115, 0.095, -REACH), [X(0.1) - X(0), 0, 0]));
    m.scope("cup", () => m.slab("recess", disc(-0.115, 0.1, -REACH + 0.024), [X(0.05) - X(0), 0, 0]));
    m.rod("couplerPlate", [X(-0.12), 0.8, -0.02], [X(-0.165), 0.58, -0.14], 0.02, 6);
  });
}

const LOD_ROWS = [BOTTOM, ...ROWS.filter((y) => y > 0.8)];

export const SLT_FACE: SeriesCabFace = {
  dJoin: JOIN, joinBack: REAR, dSide: JOIN - 0.02, reach: REACH, first: 9.2, roofFrom: 9, tolerance: 0.022, rowCrossings: true, cols: [4, 6, 1, 1],
  lowerHalf: LOWER, profile: PROFILE, bulge: BULGE, cornerDepth: DEPTH, rows: ROWS,
  corner: [...new Set([...HALF, ...FLAT].map((p) => p[0]))].sort((a, b) => a - b).map((y): Pt => [y, Math.max(0.02, edgeAt(HALF, y) - edgeAt(FLAT, y))]),
  wrap: true,
  bands: () => [[0, 9, "white"]],
  panes: [],
  layers: LAYERS,
  lod: {
    profile: [[BOTTOM, 0.02], [1.1, 0], [1.75, 0], [2.42, 0.2], [3.79, 1.1], [4.036, 1.47], [CROWN, JOIN]], rows: LOD_ROWS, bulge: 0.02,
    corner: [[BOTTOM, 0.65], [1.75, 0.6], [2.42, 0.68], [SHOULDER, 0.55], [CROWN, 0.02]], cornerDepth: [[BOTTOM, 1.4], [1.5, 1.16], [2.42, 0.6], [SHOULDER, 0.7], [CROWN, 0.01]],
  },
  lodBands: [[0, 1.5, "bumper"], [1.5, 1.78, "white"], [1.78, 3.853, "blue"], [3.853, 9, "capGrey"]],
  lodGlass: { hw: 0.92, y: [2.42, 3.845] },
  lodPaint: [{ lat: [-0.8, 0.8], y: [1.9, 2.42], mat: "white" }],
  fittings,
};
