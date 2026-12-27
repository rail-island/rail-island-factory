// The body of the TRA DR2700 (traDr2700.ts): its dimensions, paint and the parts both kinds of car share -
// the stainless side with its fluted bands, the ribbed roof and the radiator hump. Metres, measured through
// the solved cameras of seven photographs (assets/tra-dr2700/SOURCES.md, 1.2 px rms), the scale set by the
// published 20.274 m over the couplers and 3.975 m height: d behind the front face, y over the rail.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sectionHalf, type Pt } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";

/** The body between its end faces; the length over the couplers. */
export const DR_BODY = 19.5, DR_LENGTH = 20.274;
export const DR_FOOT = 0.885, DR_EAVE = 3.07, DR_CROWN = 3.44;
/** Half width by height: drawn in at the foot, upright sides, a round roof. */
export const DR_HALF: Pt[] = [[DR_FOOT, 1.335], [1.09, 1.368], [1.4, 1.39], [DR_EAVE, 1.388], [3.13, 1.335], [3.2, 1.225], [3.27, 1.065], [3.33, 0.87], [3.385, 0.62], [3.42, 0.36], [DR_CROWN, 0.08]];
/** The closed section the coach kit lofts, (z, y). */
export const DR_SECTION: Pt[] = [...DR_HALF.map(([y, z]): Pt => [z, y]), ...[...DR_HALF].reverse().map(([y, z]): Pt => [-z, y])];
/** The two fluted bands of the side: under the windows and over them, [y0, y1, flutes]. */
export const FLUTES: ReadonlyArray<readonly [number, number, number]> = [[1.085, 1.79, 19], [2.685, 3.03, 8]];

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
const metal = (color: string, roughness = 0.42): MaterialSpec => ({ color, metallic: 0.25, roughness });
export const DR_PALETTE: Record<string, MaterialSpec> = {
  steelSkin: metal("#a9a59d"), flute: metal("#bdb9b0"), fluteShade: metal("#6f6b65", 0.6), alu: metal("#c9c7c0"), sash: c("#e4e4df"),
  yellow: c("#e8b21c"), yellowShade: c("#a87b12", 0.7),
  roof: c("#6a4334", 0.85), roofRib: c("#7d5140", 0.85), roofSeam: c("#33241e", 0.9), roofVent: c("#8a6a45", 0.85), roofBlack: c("#1e1a18", 0.9),
  gasket: c("#26282a", 0.85), cabGlass: { color: "#2a3236", metallic: 0.2, roughness: 0.15, glass: true },
  gangway: c("#8f877d", 0.8), gangwayDark: c("#4d463f", 0.9), bridgePlate: c("#67594c", 0.8), bellows: c("#3a3632", 0.95),
  bright: metal("#d2d3d0", 0.3), lampRim: metal("#8b8a83", 0.4), lampDark: { color: "#5c1719", roughness: 0.25, lamp: { role: "tail" } },
  labelYellow: c("#f1c62c"), labelRed: c("#cf3524"), emblemBlue: c("#2f62ad"), plateGrey: metal("#b9bab6"), signalRed: c("#d8452c"),
  plough: c("#4a4a4b", 0.8), underDark: c("#2c2926", 0.9), underGrey: c("#4a4742", 0.85), underTan: c("#7d6a50", 0.85), underRib: c("#625b52", 0.85),
  bogieIron: c("#4b433b", 0.85), springIron: c("#6f6459", 0.75), hose: c("#1c1c1e", 0.9), hoseWhite: c("#dcdcd8"), hoseBlue: c("#2a4a86"), hoseRed: c("#b7322a"),
  wheel: c("#4a443f", 0.75), steel: metal("#7b7671", 0.55), seam: c("#3b3936", 0.9),
};

/** A flat quad facing n. */
export const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, e: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, e, a, e, d], n);

/** Where a car's d lies in the model. */
export type At = (d: number) => number;

/** One flute from d0 to d1 on side s: its face between two slopes, the lower one in shade. */
function flute(m: MeshBuilder, X: At, s: number, d0: number, d1: number, y0: number, y1: number): void {
  const h = y1 - y0, out = 0.016;
  const z = (y: number, o: number): number => s * (sectionHalf(DR_SECTION, y) + o);
  const rows: Array<[number, number]> = [[y0 + h * 0.08, 0.001], [y0 + h * 0.3, out], [y0 + h * 0.62, out], [y0 + h * 0.9, 0.001]];
  const [a, b] = [X(d1), X(d0)];
  for (let i = 0; i < 3; i++) {
    const [p, q] = [rows[i]!, rows[i + 1]!];
    quad(m, i === 0 ? "steelSkin" : "flute", [a, p[0], z(p[0], p[1])], [b, p[0], z(p[0], p[1])], [b, q[0], z(q[0], q[1])], [a, q[0], z(q[0], q[1])], [0, i === 0 ? -0.8 : i === 2 ? 0.8 : 0, s]);
  }
  for (const [x, n] of [[a, -1], [b, 1]] as const) {
    const [p, q, r, t] = rows.map(([y, o]): Vec3 => [x, y, z(y, o)]) as [Vec3, Vec3, Vec3, Vec3];
    quad(m, "flute", p, q, r, t, [n, 0, 0]);
  }
}

/** A band of flutes along the side, broken where `gaps` ([d0, d1, y0, y1]) say. */
export function flutes(m: MeshBuilder, X: At, s: number, band: readonly [number, number, number], d0: number, d1: number, gaps: ReadonlyArray<readonly [number, number, number, number]>): void {
  const [y0, y1, n] = band, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const [a, b] = [y0 + i * h, y0 + (i + 1) * h], mid = (a + b) / 2;
    let from = d0;
    for (const g of gaps) {
      if (mid < g[2] || mid > g[3] || g[1] <= from || g[0] >= d1) continue;
      if (g[0] > from + 0.02) flute(m, X, s, from, g[0], a, b);
      from = g[1];
    }
    if (d1 > from + 0.02) flute(m, X, s, from, d1, a, b);
  }
}

/** The roof's ribs over the spans [d0, d1, the lateral place inside which the hump stands]. */
export function roofRibs(m: MeshBuilder, X: At, spans: ReadonlyArray<readonly [number, number, number]>): void {
  const at = (lat: number): number => {
    for (let i = 1; i < DR_HALF.length; i++) {
      const [ya, za] = DR_HALF[i - 1]!, [yb, zb] = DR_HALF[i]!;
      if (ya >= DR_EAVE && lat <= za && lat >= zb) return ya + ((za - lat) / (za - zb)) * (yb - ya);
    }
    return DR_CROWN;
  };
  const lats = [1.24, 1.13, 1.01, 0.88, 0.74, 0.6, 0.45, 0.3, 0.13];
  for (const [d0, d1, reach] of spans)
    for (const s of [-1, 1])
      for (const lat of lats) {
        if (lat < reach) continue;
        const [a, b] = [X(d1), X(d0)], w = 0.034, h = 0.02;
        const p = (l: number, o: number, x: number): Vec3 => [x, at(Math.max(0.081, l)) + o, s * l];
        const t = lat > 1 ? 0.018 : 0;
        const rows: Array<[number, number]> = [[lat + w, -0.004], [lat + w * 0.45 + t, h], [lat - w * 0.45 + t, h], [lat - w, -0.004]];
        for (let i = 0; i < 3; i++) {
          const [q, r] = [rows[i]!, rows[i + 1]!];
          quad(m, "roofRib", p(q[0], q[1], a), p(q[0], q[1], b), p(r[0], r[1], b), p(r[0], r[1], a), [0, 1, s * (i === 0 ? 2 : i === 1 ? 0.3 : -1)]);
        }
        for (const [x, n] of [[a, -1], [b, 1]] as const) quad(m, "roofRib", p(rows[0]![0], rows[0]![1], x), p(rows[1]![0], rows[1]![1], x), p(rows[2]![0], rows[2]![1], x), p(rows[3]![0], rows[3]![1], x), [n, 0, 0]);
      }
}

/** The radiator hump's half sections front to rear: d, then (lat, y) from its foot to its ridge. */
const HUMP: ReadonlyArray<readonly [number, ReadonlyArray<Pt>]> = [
  [4.3, [[0.46, 3.41], [0.45, 3.48], [0.42, 3.54], [0.36, 3.59], [0.24, 3.6]]],
  [5.5, [[0.86, 3.31], [0.83, 3.42], [0.74, 3.58], [0.52, 3.74], [0.28, 3.77]]],
  [6.15, [[1.345, 3.12], [1.25, 3.27], [1.0, 3.52], [0.62, 3.8], [0.3, 3.86]]],
  [7.1, [[1.345, 3.12], [1.27, 3.29], [1.06, 3.55], [0.7, 3.83], [0.3, 3.965]]],
  [8.75, [[1.345, 3.12], [1.27, 3.29], [1.06, 3.55], [0.7, 3.83], [0.3, 3.95]]],
  [10.3, [[1.345, 3.12], [1.25, 3.28], [1.02, 3.52], [0.66, 3.76], [0.28, 3.86]]],
  [11.05, [[1.05, 3.26], [1.0, 3.36], [0.86, 3.5], [0.56, 3.65], [0.24, 3.71]]],
  [11.7, [[0.72, 3.34], [0.7, 3.38], [0.6, 3.43], [0.4, 3.48], [0.2, 3.5]]],
];
/** A point of the hump's skin at d on its half section's segment i at fraction t, `out` off it. */
function humpAt(d: number, i: number, t: number, s: number, out: number): Pt {
  let k = 1;
  while (k < HUMP.length - 1 && HUMP[k]![0] < d) k++;
  const [a, b] = [HUMP[k - 1]!, HUMP[k]!], f = (d - a[0]) / (b[0] - a[0]);
  const mix = (j: number): Pt => { const [p, q] = [a[1][j]!, b[1][j]!]; return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]; };
  const [p, q] = [mix(i), mix(i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [s * (p[0] + t * (q[0] - p[0]) + (out * (q[1] - p[1])) / l), p[1] + t * (q[1] - p[1]) + (out * (p[0] - q[0])) / l];
}
/** A plate on the hump's skin between two d and two fractions of segment i. */
function humpPlate(m: MeshBuilder, X: At, mat: string, s: number, d0: number, d1: number, i: number, t0: number, t1: number, out: number): void {
  const p = (d: number, t: number, o: number): Vec3 => { const [z, y] = humpAt(d, i, t, s, o); return [X(d), y, z]; };
  const [a, b, e, f] = [p(d1, t0, out), p(d0, t0, out), p(d0, t1, out), p(d1, t1, out)];
  const [la, lb, le, lf] = [p(d1, t0, -0.006), p(d0, t0, -0.006), p(d0, t1, -0.006), p(d1, t1, -0.006)];
  quad(m, mat, a, b, e, f, [0, 1, s]);
  quad(m, mat, a, b, lb, la, [0, -1, s]);
  quad(m, mat, f, e, le, lf, [0, 1, -s]);
  quad(m, mat, a, f, lf, la, [-1, 0, 0]);
  quad(m, mat, b, e, le, lb, [1, 0, 0]);
}

/** The radiator's hump: a faceted housing over the whole roof, its grilles, seams, straps and lifting eyes. */
export function hump(m: MeshBuilder, X: At): void {
  m.scope("housing", () => {
    for (let k = 0; k + 1 < HUMP.length; k++) {
      const [a, b] = [HUMP[k]!, HUMP[k + 1]!];
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const v = (r: typeof a, j: number): Vec3 => [X(r[0]), r[1][j]![1], s * r[1][j]![0]];
          const [p, q, r, t] = [v(a, i), v(b, i), v(b, i + 1), v(a, i + 1)];
          const n: Vec3 = [k < 2 ? 0.3 : k > 4 ? -0.3 : 0, 1, s];
          m.facets("roofRib", [p, q, r], n);
          m.facets("roofRib", [p, r, t], n);
        }
      const [p, q] = [a[1][4]!, b[1][4]!];
      quad(m, "roofRib", [X(a[0]), p[1], -p[0]], [X(a[0]), p[1], p[0]], [X(b[0]), q[1], q[0]], [X(b[0]), q[1], -q[0]], [0, 1, 0]);
    }
    for (const [st, n] of [[HUMP[0]!, 1], [HUMP[HUMP.length - 1]!, -1]] as const) {
      const ring = [...st[1].map(([z, y]): Vec3 => [X(st[0]), y, z]), ...[...st[1]].reverse().map(([z, y]): Vec3 => [X(st[0]), y, -z])];
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) tris.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets("roofRib", tris, [n, 0, 0]);
    }
  });
  for (const s of [-1, 1]) {
    m.scope("grilles", () => {
      for (const [d0, d1] of [[7.2, 7.86], [7.98, 8.6]] as const) {
        humpPlate(m, X, "roofBlack", s, d0, d1, 3, 0.1, 0.96, 0.01);
        humpPlate(m, X, "roofBlack", s, d0, d1, 2, 0.45, 0.98, 0.01);
      }
    });
    m.scope("seams", () => {
      humpPlate(m, X, "roofSeam", s, 6.2, 8.72, 1, 0.02, 0.1, 0.012);
      humpPlate(m, X, "roofSeam", s, 8.95, 10.25, 1, 0.02, 0.08, 0.01);
      for (const i of [0, 1, 2]) humpPlate(m, X, i === 2 ? "roof" : "roofSeam", s, 8.76, 8.86, i, i === 0 ? 0.3 : 0.02, 0.98, 0.022);
      humpPlate(m, X, "roofSeam", s, 5.75, 6.12, 2, 0.5, 0.56, 0.02);
      humpPlate(m, X, "roofSeam", s, 5.0, 5.45, 2, 0.75, 0.82, 0.02);
    });
    // the open ventilator boxes beside the housing's nose
    m.scope("nose boxes", () => {
      block(m, "roofVent", X(5.0), X(4.35), 3.33, 3.56, ...side(s, 0.56, 0.8));
      block(m, "roofBlack", X(4.4), X(4.33), 3.38, 3.53, ...side(s, 0.6, 0.77));
    });
  }
  m.scope("lifting eyes", () => {
    for (const [d, y] of [[5.55, 3.77], [7.15, 3.955], [10.2, 3.86]] as const) for (const k of [-1, 1]) m.rod("roofSeam", [X(d) + k * 0.03, y - 0.02, 0], [X(d) + k * 0.012, y + 0.05, 0], 0.008, 4);
  });
}

/** A roof ventilator: a flat box open at its dark sides, on feet, its lid falling a little to the sides. */
export function ventilator(m: MeshBuilder, X: At, d: number, len = 0.66, hw = 0.42): void {
  const [a, b] = [X(d + len / 2), X(d - len / 2)];
  const ring: Array<[number, number]> = [[-hw, 3.475], [hw, 3.475], [hw, 3.555], [hw * 0.55, 3.625], [-hw * 0.55, 3.625], [-hw, 3.555]];
  m.sweep("roofVent", "x", ring, a, ring, b);
  for (const k of [-1, 1]) block(m, "roofBlack", a + 0.05, b - 0.05, 3.487, 3.55, ...side(k, hw - 0.01, hw + 0.008));
  for (const x of [a + 0.1, b - 0.1]) block(m, "roofSeam", x - 0.025, x + 0.025, 3.36, 3.48, -hw + 0.06, hw - 0.06);
}

/** A stand on the roof behind the cab: a plate at height y on four legs, a dark box under it. */
export function exhaustStand(m: MeshBuilder, X: At, d: number, half: number, y: number): void {
  block(m, "roofVent", X(d + half), X(d - half), y, y + 0.022, -0.38, 0.38);
  for (const a of [0.05 - half, half - 0.05]) for (const k of [-0.34, 0.34]) block(m, "roofSeam", X(d + a) - 0.02, X(d + a) + 0.02, 3.36, y, k - 0.02, k + 0.02);
  block(m, "roofBlack", X(d + half * 0.6), X(d - half * 0.6), 3.42, y - 0.02, -0.24, 0.24);
}
