// The nose of the DRG SVT 877 "Fliegender Hamburger" (deSvt877.ts): one surface whose plan is a long
// half ellipse running into the flat side at a visible crease behind the cab, three front panes (one on
// the centre line, one on each corner), the dark brow that dips behind the corner panes and climbs to the
// roof's edge at the crease, the two oval lamps, the black bumper horns and the silver skirt rounding under.
//
// Measured by solving the cameras of eight photographs together (assets/drg-svt877/SOURCES.md) against the
// published width, wheelbase, length and height: a point of the surface seen on four of them falls within
// 3 cm. D is metres behind the coupling plane, heights are over the rail.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";

/** The crease where the nose meets the flat side, at the cab's side window. */
export const JOIN = 2.42;
/**
 * The body's section: the half width at the belly, the shoulder and the crown, the skirt's top. The crown is the photographs': their roof
 * outlines agree on 3.64 - 3.66 m (de.wikipedia states 3,710 mm).
 */
export const W = 1.415;
export const Y = 1.15;
export const S = 3.15;
export const C = 3.65;
export const A = 0.89;
export const LEAN = 0.979;
/** The skirt's half width at its top, and how much it draws in for each metre down. */
export const WA = 1.385;
export const TUCK = 0.125;
/** The roof between shoulder and crown, [half width, y]: a flat arch on round corners, fitted to the outline in five photographs. */
export const ROOF: readonly Pt[] = [[1.384, 3.225], [1.37, 3.32], [1.32, 3.405], [1.24, 3.467], [1.1, 3.53], [0.9, 3.577], [0.69, 3.607], [0.4, 3.637]];
/** The underside of the skirt along the car, [D, y]: low under the nose, an arch over the leading wheel, high over the bogies, low between them. */
export const SKIRT: readonly Pt[] = [
  [1.45, 0.34], [1.68, 0.43], [1.89, 0.55], [2.08, 0.64], [2.31, 0.68], [2.5, 0.645], [2.62, 0.56], [2.76, 0.5], [6.2, 0.5], [6.5, 0.42], [6.9, 0.32],
  [16.4, 0.32], [17.7, 0.46], [18.5, 0.53], [21, 0.53],
];

/** The body's half width at height y. */
const HALF: readonly Pt[] = [[A, WA], [Y, W], [S, W * LEAN], ...ROOF.map((p): Pt => [p[1], p[0]]), [C, 0]];
export const halfAt = (y: number): number => edgeAt(y < A ? UNDER : HALF, y);
/** The skirt's half width under the nose: as along the cars down to the arch, then rounding in. */
const UNDER: readonly Pt[] = [[0.34, 1.26], [0.4, 1.315], [0.5, 1.34], [0.65, WA - (A - 0.65) * TUCK], [A, WA]];

/**
 * The centre line, [y, D]: the skirt rounding under from 0.34 m, upright from the skirt's top to the belt,
 * the panes leaning back 0.1 m, then the dome climbing to the crown 2.4 m behind the front.
 */
const PROFILE: Pt[] = [
  [0.34, 0.39], [0.37, 0.27], [0.42, 0.19], [0.5, 0.14], [0.65, 0.1], [A, 0.08], [Y, 0.044], [2.09, 0.044], [2.617, 0.144], [2.8, 0.22], [2.95, 0.36], [3.05, 0.475], [S, 0.6],
  [3.225, 0.71], [3.32, 0.86], [3.405, 1.02], [3.467, 1.18], [3.53, 1.42], [3.577, 1.67], [3.607, 1.89], [3.637, 2.2], [C, JOIN],
];

/** How much of the half ellipse's length the nose takes before the side cuts it off: the crease. */
const K = 0.83;
const Q = 1 - (1 - K) * (1 - K);
/** The surface's D at a lateral position and height. */
export function noseD(lat: number, y: number): number {
  const d0 = edgeAt(PROFILE, y), hw = halfAt(y);
  const z = hw < 1e-6 ? 1 : Math.min(1, Math.abs(lat) / hw);
  return d0 + ((JOIN - 0.004 - d0) * (1 - Math.sqrt(1 - z * z * Q))) / K;
}

/** The brow's lower and upper edge by D: level round the front, lowest behind the corner panes, climbing to the roof's edge at the crease. */
const BROW_LOW: Pt[] = [[0.14, 2.625], [0.3, 2.615], [0.5, 2.6], [0.75, 2.592], [0.92, 2.612], [1.1, 2.655], [1.3, 2.705], [1.55, 2.77], [1.8, 2.825], [2.05, 2.878], [2.3, 2.92], [JOIN, 2.925]];
const BROW_HIGH: Pt[] = [[0.2, 2.785], [0.35, 2.795], [0.6, 2.797], [0.8, 2.805], [0.95, 2.835], [1.1, 2.873], [1.3, 2.93], [1.55, 2.998], [1.8, 3.06], [2.05, 3.11], [2.3, 3.146], [JOIN, S]];

const above = (edge: readonly Pt[], mat: string, name: string, y0: number): NoseLayer => ({ mat, name, where: { y: [y0, C] }, inside: (q) => q.y >= edgeAt(edge, q.d) });
/** The skirt's arch over the leading wheel, left open. */
const ARCH: NoseLayer = { mat: NOSE_HOLE, name: "wheel arch", where: { y: [0.34, 0.7] }, inside: (q) => q.d > SKIRT[0]![0] && q.y < edgeAt(SKIRT, q.d) };

/** The nose's last strip opens out to the cars' width under the skirt's top: the skirts' own ends stand there. */
const SEAM: NoseLayer = { mat: NOSE_HOLE, name: "seam", where: { y: [0.34, A] }, inside: (q) => q.side && q.y < A };

/** The panes, [lat, y] from the foot's inner corner round: the centre one and a corner one; `head` the glass's top (DB raised it). */
function panes(head: number, topC: number, topIn: number, topOut: number, grow: number): Pt[][] {
  const g = grow, foot = 2.153 - g, top = head + g;
  const corner = (sd: number): Pt[] => [[sd * (0.381 - g), foot], [sd * (0.735 + g), foot], [sd * (topOut + g), top], [sd * (topIn - g), top]];
  return [[[-0.243 - g, foot], [0.243 + g, foot], [topC + g, top], [-topC - g, top]], corner(1), corner(-1)];
}
const paned = (head: number, topC: number, topIn: number, topOut: number): Array<{ mat: string; pts: readonly Pt[] }> => [
  ...panes(head, topC, topIn, topOut, 0.018).map((pts) => ({ mat: "rubber", pts })),
  ...panes(head, topC, topIn, topOut, 0).map((pts) => ({ mat: "cabGlass", pts })),
];

const rowsOf = (more: readonly number[]): number[] =>
  [...new Set([...PROFILE.map(([y]) => y), 1.6, 2.135, 2.153, 2.4, 2.7, 2.875, 3.05, ...more])].sort((a, b) => a - b);

/** An ellipse as an outline in a plate's own frame. */
const oval = (rx: number, ry: number, n: number, dy = 0): Pt[] => Array.from({ length: n }, (_, i): Pt => [rx * Math.cos((2 * Math.PI * i) / n), dy + ry * Math.sin((2 * Math.PI * i) / n)]);

/** The oval lamps on the corners: a ring, the white glass, and the red bulb over it (photo 02). */
function lamps(m: MeshBuilder, n: CabNose, ring: string): void {
  for (const sd of [1, -1]) m.scope(sd > 0 ? "lamp left" : "lamp right", () => {
    m.scope("ring", () => n.plate(ring, sd * 0.578, 1.638, oval(0.2, 0.166, 16), 0.022, 0.09));
    m.scope("lens", () => n.plate("lampHead", sd * 0.578, 1.638, oval(0.152, 0.122, 14), 0.028, 0.008));
    m.scope("tail lens", () => n.plate("lampRed", sd * 0.578, 1.638, oval(0.036, 0.03, 8, 0.075), 0.034, 0.008));
  });
}

/** Rings of [D, z] stacked by height into a closed solid; `x` maps D. */
function stacked(m: MeshBuilder, mat: string, x: (d: number) => number, rings: ReadonlyArray<{ y: number; pts: readonly Pt[] }>): void {
  const P = (i: number, k: number): Vec3 => { const r = rings[i]!, p = r.pts[k % r.pts.length]!; return [x(p[0]), r.y, p[1]]; };
  const n = rings[0]!.pts.length;
  const mid = rings[1]!.pts, cd = mid.reduce((a, p) => a + p[0], 0) / n, cz = mid.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < n; k++) {
      const a = P(i, k), b = P(i, k + 1), e = P(i + 1, k + 1), f = P(i + 1, k);
      m.facets(mat, [a, b, e, a, e, f], [(a[0] + b[0]) / 2 - x(cd), 0.001, (a[2] + b[2]) / 2 - cz]);
    }
  for (const i of [0, rings.length - 1]) {
    const cap: Vec3[] = [];
    for (let k = 1; k + 1 < n; k++) cap.push(P(i, 0), P(i, k), P(i, k + 1));
    m.facets(mat, cap, [0, i === 0 ? -1 : 1, 0]);
  }
}

/** The bumper: two black horns in plan like a swept wing, standing clear of the round nose at their tips, a bare steel plate on each. */
const HORN: Pt[] = [[0.05, 0.11], [0.018, 0.35], [0.006, 0.68], [0.006, 1.02], [0.035, 1.1], [0.11, 1.135], [0.22, 1.12], [0.34, 1.05], [0.69, 0.86], [0.12, 0.11]];
function bumper(m: MeshBuilder, x: (d: number) => number): void {
  const cd = 0.25, cz = 0.68;
  for (const sd of [1, -1]) m.scope(sd > 0 ? "horn left" : "horn right", () => {
    const at = (k: number): Pt[] => HORN.map(([d, z]): Pt => [cd + (d - cd) * k, sd * (cz + (z - cz) * k)]);
    stacked(m, "black", x, [{ y: 0.945, pts: at(0.88) }, { y: 0.975, pts: at(1) }, { y: 1.115, pts: at(1) }, { y: 1.15, pts: at(0.93) }, { y: 1.17, pts: at(0.78) }]);
    const [xa, xb] = [x(0), x(0.03)];
    m.scope("plate", () => block(m, "frameSilver", Math.min(xa, xb), Math.max(xa, xb), 0.985, 1.105, ...side(sd, 0.7, 1.01)));
  });
  const [xa, xb] = [x(0.01), x(0.14)];
  m.scope("draw hook", () => block(m, "carbon", Math.min(xa, xb), Math.max(xa, xb), 0.975, 1.12, -0.075, 0.075));
}

/** The nose's floor ahead of the leading wheel and the dark arch over it. */
export function noseFloor(m: MeshBuilder, x: (d: number) => number): void {
  const y = 0.342, d1 = SKIRT[0]![0];
  // the half width where the surface at y reaches D
  const zAt = (d: number): number => { const d0 = edgeAt(PROFILE, y), t = Math.max(0, (d - d0) / (JOIN - 0.004 - d0)); return halfAt(y) * Math.sqrt((1 - (1 - K * t) * (1 - K * t)) / Q); };
  const ds = [...[0.005, 0.04, 0.12, 0.26, 0.5, 0.78].map((d) => edgeAt(PROFILE, y) + d), d1];
  const tris: Vec3[] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const [a, b] = [ds[i]!, ds[i + 1]!], [za, zb] = [zAt(a), zAt(b)];
    tris.push([x(a), y, -za], [x(a), y, za], [x(b), y, zb], [x(a), y, -za], [x(b), y, zb], [x(b), y, -zb]);
  }
  m.facets("skirtG", tris, [0, -1, 0]);
  const z = zAt(d1) - 0.03;
  const [xa, xb, xc] = [x(d1 - 0.03), x(d1 + 0.01), x(JOIN + 0.02)];
  block(m, "under", Math.min(xa, xb), Math.max(xa, xb), y + 0.004, 0.86, -z, z);
  block(m, "under", Math.min(xb, xc), Math.max(xb, xc), 0.82, 0.86, -z, z);
}

/** What both faces share: the surface, its open arch, the distant model's end. */
const BASE = {
  dJoin: JOIN, dSide: JOIN, reach: 0, first: 4.95, roofFrom: S, cols: [5, 9, 1, 1] as [number, number, number, number], tolerance: 0.012, openBottom: true as const,
  profile: PROFILE, corner: HALF_CORNER(), cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]),
  planInset: [...UNDER.map(([y, z]): Pt => [y, WA - z]), [C, 0]] as Pt[],
  reshape: (lat: number, y: number, _d: number) => noseD(lat, y),
  panes: [],
};
/** The corner columns take the outer 62 percent of the half width (the shape itself is `noseD`'s). */
function HALF_CORNER(): Pt[] { return [...UNDER.slice(0, -1), ...HALF].map(([y, z]): Pt => [y, Math.max(0.01, z * 0.62)]); }

/** The DRG's nose of 1933 (and of the preserved car): the brow, the bumper horns, the whistle, one wiper. */
export const DRG_FACE: SeriesCabFace = {
  ...BASE,
  rows: rowsOf([1.175, 2.07, 2.08, 2.112, 2.13, 2.592, 2.655]),
  // cream to the brow, whose edges are the layers below
  bands: (l) => l.bands.map((b, i): readonly [number, number, string] => (i === l.bands.length - 2 ? [b[0], 9, b[2]] : b)).slice(0, l.bands.length - 1),
  fields: paned(2.6, 0.194, 0.329, 0.655),
  layers: [
    above(BROW_LOW, "violet", "brow", 2.55),
    above(BROW_HIGH, "roofG", "dome", 2.75),
    // the lower line stops at the bumper's ends
    { mat: "black", name: "line end", where: { y: [1.15, 1.175] }, inside: (q) => q.y >= 1.15 && q.y < 1.175 && q.d < 0.66 },
    ARCH, SEAM,
  ],
  wipers: [[[-0.3, 2.4], [-0.03, 2.56]]],
  lodBands: [[0, A, "skirtG"], [A, 1.15, "black"], [1.15, 2.1, "violet"], [2.1, 2.62, "cream"], [2.62, 2.8, "violet"], [2.8, S, "roofG"]],
  lodGlass: { hw: 0.74, y: [2.153, 2.6] },
  fittings: (m, n) => {
    const x = (d: number) => n.s.e * (n.s.xTip - d);
    lamps(m, n, "frameSilver");
    m.scope("bumper", () => bumper(m, x));
    m.scope("whistle", () => {
      // half let into the skin: it must not stand ahead of the coupling plane
      const hoop = (r: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => [0.03 + 0.6 * r * Math.cos((Math.PI * i) / 4), r * Math.sin((Math.PI * i) / 4)]);
      stacked(m, "violet", x, [{ y: 1.68, pts: hoop(0.05) }, { y: 1.7, pts: hoop(0.028) }, { y: 1.87, pts: hoop(0.02) }, { y: 1.88, pts: hoop(0.045) }, { y: 1.91, pts: hoop(0.045) }]);
      const [xa, xb] = [x(0.004), x(0.07)];
      block(m, "violet", Math.min(xa, xb), Math.max(xa, xb), 1.935, 1.995, -0.04, 0.04);
    });
    m.scope("floor", () => noseFloor(m, x));
  },
};

/** DB's VT 04 000 after its rebuilding (Pragher's photograph): taller panes, no brow, a lamp on the dome, a coupler in its opening. */
export const DB_FACE: SeriesCabFace = {
  ...BASE,
  rows: rowsOf([0.755, 0.92, 1.16, 1.195, 2.0, 2.91, 2.925, 3.135]),
  bands: (l) => l.bands,
  fields: paned(2.9, 0.176, 0.331, 0.612),
  layers: [
    { mat: "roofG", name: "dome", where: { y: [S - 0.02, C] }, inside: (q) => q.y >= S },
    // the skirt starts lower round the front
    { mat: "red", name: "front panel", where: { y: [0.755, 0.92] }, inside: (q) => q.y >= 0.755 && q.y < 0.92 && q.d < 0.61 },
    { mat: "black", name: "coupler opening", where: { y: [0.885, 1.225] }, inside: (q) => !q.side && q.y >= 0.885 && q.y <= 1.225 && Math.abs(q.lat) <= 0.35 },
    ARCH, SEAM,
  ],
  wipers: [[[-0.21, 2.6], [0.06, 2.24]], [[-0.72, 2.6], [-0.52, 2.26]], [[0.68, 2.55], [0.6, 2.24]]],
  lod: { profile: [[0.34, 0.25], [2.0, 0.044], [2.9, 0.23], [S, 0.6], [C, JOIN]], corner: HALF_CORNER(), rows: [0.34, 2.0, 2.9, S, C], cornerDepth: PROFILE.map(([y, d]): Pt => [y, Math.max(0.02, JOIN - d)]) },
  lodBands: [[0, A, "skirtG"], [A, 2.0, "red"], [2.0, 2.9, "cream"], [2.9, S, "roofG"]],
  lodGlass: { hw: 0.74, y: [2.153, 2.9] },
  fittings: (m, n) => {
    const x = (d: number) => n.s.e * (n.s.xTip - d);
    lamps(m, n, "black");
    m.scope("dome lamp", () => {
      const eight = (r: number, y: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => [r * Math.cos((Math.PI * i) / 6), y + r * Math.sin((Math.PI * i) / 6)]);
      const drum = (mat: string, r: number, d0: number, d1: number) => {
        const [a, b] = [x(d0), x(d1)];
        const ring = eight(r, 3.29).map(([z, y]): Pt => [z, y]);
        m.sweep(mat, "x", ring, Math.min(a, b), ring, Math.max(a, b));
      };
      drum("roofG", 0.14, 0.5, 1.25);
      drum("black", 0.12, 0.47, 0.54);
      drum("lampHead", 0.085, 0.46, 0.5);
    });
    m.scope("coupler", () => {
      const [xa, xb, xc] = [x(0), x(0.06), x(0.2)];
      block(m, "carbon", Math.min(xa, xb), Math.max(xa, xb), 0.9, 1.16, -0.2, 0.2);
      block(m, "carbon", Math.min(xb, xc), Math.max(xb, xc), 0.95, 1.1, -0.12, 0.12);
    });
    m.scope("floor", () => noseFloor(m, x));
  },
};
