// The first CRH2E's nose (2008, CRH2-121E to 140E): the CRH2A's shell (cnCrh2aNose.ts), which four photographs
// of the sleeper train confirm (its canopy, cover and stripe lie within 2 - 3 px of cameras fitted to them,
// assets/cr-crh2e/SOURCES.md), with its own fittings: a lamp eye on each flank of the bonnet, a crew door in
// place of the cab's side window, the CRH mark ahead of it and the front of the roof's equipment cover.
// Heights over the rail, d behind the tip, widths real (drawn times K).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { band, drawCrh2aNose, fan, flank, flat, JOIN, K, off, type Crh2aNoseOwn } from "./cnCrh2aNose.ts";
import { block } from "./vehicleParts.ts";

type At = (d: number) => number;

export const NUMBER = "CRH2E-2122";
/** The crew door [d0, d1, y0, y1] and its window. */
export const CREW_DOOR = [7.12, 7.76, 1.4, 3.2] as const;
const CREW_GLASS = [7.27, 7.59, 2.42, 2.96] as const;
/** The eye's corners seen from above [d, half width]: its tail, the upper corner, the point toward the tip, the lower corner. */
export const EYE: readonly Pt[] = [[2.05, 0.92], [1.5, 0.66], [0.97, 0.58], [1.41, 0.855]];

/** The chart place d back at a half width z over the shoulder. */
export function across(d: number, z: number): Pt {
  let [a, b] = [0, 5];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (flat(m, d)[2] < z * K) a = m; else b = m; }
  return [(a + b) / 2, d];
}

/** A rounded rectangle's outline [d, y]. */
function rounded([a, b, y0, y1]: readonly [number, number, number, number], r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[b - r, y1 - r, 0], [a + r, y1 - r, 90], [a + r, y0 + r, 180], [b - r, y0 + r, 270]] as Array<[number, number, number]>)
    for (let k = 0; k <= n; k++) { const w = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(w), cy + r * Math.sin(w)]); }
  return out;
}
const closed = (p: readonly Pt[]): Pt[] => [...p, p[0]!];
const rect = (a: number, b: number, y0: number, y1: number): Pt[] => [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]];
const frame = (a: number, b: number, y0: number, y1: number, t: number): Pt[] => [...rect(a, b, y0, y0 + t), ...rect(a, b, y1 - t, y1), ...rect(a, a + t, y0 + t, y1 - t), ...rect(b - t, b, y0 + t, y1 - t)];

/** A rounded rectangle's outline as strips w to both sides, its upright sides in pieces that follow the flank. */
function outline(r: readonly [number, number, number, number], round: number, w: number): Pt[] {
  const ring = closed(rounded(r, round, 2)), line: Pt[] = [];
  for (let i = 0; i + 1 < ring.length; i++) {
    const [p, q] = [ring[i]!, ring[i + 1]!], n = Math.max(1, Math.ceil(Math.abs(q[1] - p[1]) / 0.26));
    for (let k = 0; k < n; k++) line.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  }
  // each corner's mitre, inside and outside
  const at = (i: number, side: number): Pt => {
    const n = line.length, [a, b, c] = [line[(i + n - 1) % n]!, line[i % n]!, line[(i + 1) % n]!];
    const [l, k] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])];
    const nx = (b[1] - a[1]) / l + (c[1] - b[1]) / k, ny = -(b[0] - a[0]) / l - (c[0] - b[0]) / k, g = (2 * w * side) / (nx * nx + ny * ny);
    return [b[0] + nx * g, b[1] + ny * g];
  };
  const out: Pt[] = [];
  for (let i = 0; i < line.length; i++) out.push(at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, 1), at(i + 1, -1), at(i, -1));
  return out;
}

const OWN: Crh2aNoseOwn = {
  number: NUMBER, markAt: 5.86, numberAt: [6.55, 5.69],
  blue: [[2.42, 4.82], [2.56, 4.62], [2.61, 4.3], [2.56, 4.0], [2.43, 3.72], [2.25, 3.46], [2.0, 3.16], [1.72, 2.86], [1.45, 2.65], [1.05, 2.45], [0.5, 2.37], [0, 2.35]],
  fields: ((): Crh2aNoseOwn["fields"] => {
    const eye = EYE.map(([d, z]) => across(d, z)), at = (a: number): Pt => across(1.44 + 0.075 * Math.cos(a), 0.757 + 0.05 * Math.sin(a)), middle = across(1.44, 0.757);
    const bulb = Array.from({ length: 6 }, (_, i): Pt => at((i * Math.PI) / 3));
    const g = CREW_GLASS;
    return [
      { mat: "eyeRim", parts: band(closed(eye), 0.012) },
      { mat: "eyeBulb", parts: bulb.map((p, i): Pt[] => [middle, p, bulb[(i + 1) % 6]!]) },
      { mat: "eyeLens", parts: fan(eye) },
      { mat: "rim", parts: band(flank(closed(rounded(g, 0.06, 2))), 0.012) },
      { mat: "cabGlass", parts: fan(flank(rounded(g, 0.06, 2))) },
    ];
  })(),
  marks: [
    { mat: "slot", pts: outline(CREW_DOOR, 0.09, 0.0105) },
    { mat: "seam", pts: frame(7.9, 8.19, 1.43, 1.64, 0.007) },
    { mat: "slot", pts: rect(4.42, 4.69, 1.0, 1.035) },
    { mat: "slot", pts: rect(5.1, 5.23, 0.91, 1.04) },
    { mat: "slot", pts: rect(5.14, 5.19, 1.1, 1.17) },
    { mat: "slot", pts: rect(7.42, 7.56, 0.93, 1.03) },
    // the drip rail over the crew door
    { mat: "slot", pts: rect(CREW_DOOR[0] - 0.06, CREW_DOOR[1] + 0.06, 3.262, 3.28) },
    // the door's lock in the stripe
    { mat: "slot", pts: rect(7.66, 7.69, 1.72, 1.8) },
  ],
  // no louvre before 8.3 m: a small opening under the mark, and the panel's joint
  skirt: [["slot", 7.42, 7.56, 0.42, 0.5], ["seam", 8.09, 8.102, 0.34, 0.86]],
  details: (m, X, s) => {
    // the grab rails standing at both sides of the crew door's lower half
    for (const d of [CREW_DOOR[0] - 0.035, CREW_DOOR[1] + 0.035]) {
      const at = (y: number, proud: number): Vec3 => off(X, flank([[d, y]])[0]!, s, proud), ys = [1.55, 2.15, 2.74];
      for (let i = 0; i + 1 < ys.length; i++) m.rod("rail", at(ys[i]!, 0.011), at(ys[i + 1]!, 0.011), 0.0115, 6);
      for (const y of [1.56, 2.73]) m.rod("rail", at(y, -0.004), at(y, 0.011), 0.0095, 4);
    }
  },
};

export const drawCrh2eNose = (m: MeshBuilder, X: At): void => drawCrh2aNose(m, X, OWN);

// ---------------------------------------------------------------------------
// the equipment cover along the end car's roof: a long grey trough standing on the roof from behind the canopy
// to 22.2 m (2122's; 2132's is a panel shorter), its sloped front standing clear of the falling roof at both corners
// over a dark recess, eight small boxes on it. Its outlines seen from above, from the centre in front round to the rear [d, half width] with
// heights: the recess's foot lies on the roof.

export const COVER = { front: 6.3, rear: 22.2, top: 3.85 } as const;
const FOOT: readonly Pt[] = [[6.2, 0], [6.22, 0.45], [6.32, 0.88], [6.5, 1.05], [6.95, 0.98], [7.6, 0.87], [JOIN, 0.79], [9.2, 0.71], [21.6, 0.7], [22.2, 0.68]];
const EDGE: ReadonlyArray<readonly [number, number, number]> = [[6.28, 0, 3.7], [6.29, 0.45, 3.69], [6.34, 0.82, 3.66], [6.5, 0.95, 3.635], [6.95, 0.92, 3.63], [7.6, 0.85, 3.625], [JOIN, 0.785, 3.63], [9.2, 0.7, 3.64], [21.6, 0.69, 3.64], [22.19, 0.67, 3.645]];
const TOP: ReadonlyArray<readonly [number, number, number]> = [[6.31, 0, 3.725], [6.32, 0.4, 3.72], [6.38, 0.74, 3.71], [7.0, 0.76, 3.8], [7.38, 0.75, COVER.top], [7.6, 0.74, COVER.top], [JOIN, 0.71, COVER.top], [9.2, 0.66, COVER.top], [21.6, 0.65, COVER.top], [22.12, 0.62, 3.74]];
/** The front of each box. */
const BOXES: readonly number[] = [7.63, 8.69, 9.74, 11.23, 13.75, 16.3, 18.95, 20.95];

/** The cover (X of the d behind the tip) on the roof whose height at half width z (drawn) is `crown` behind the nose. */
export function roofCover(m: MeshBuilder, X: At, crown: (z: number) => number): void {
  const e = Math.sign(X(0) - X(1));
  const tri = (mat: string, a: Vec3, b: Vec3, c: Vec3, out: Vec3): void => m.facets(mat, [a, b, c], out);
  const roofAt = ([d, z]: Pt): number => (d < JOIN ? flat(across(d, z)[0], d)[1] : crown(z * K));
  m.scope("roof cover", () => {
    for (const s of [1, -1]) {
      const foot = FOOT.map((p): Vec3 => [X(p[0]), roofAt(p) - 0.012, s * p[1] * K]);
      const edge = EDGE.map((p): Vec3 => [X(p[0]), p[2], s * p[1] * K]), top = TOP.map((p): Vec3 => [X(p[0]), p[2], s * p[1] * K]);
      for (let i = 0; i + 1 < foot.length; i++) {
        const out: Vec3 = i < 3 ? [e, 0.2, i === 0 ? 0 : s * 0.5 * i] : [i === 3 ? e * 0.1 : 0, 0.3, s];
        for (const [mat, a, b] of [["recess", foot, edge], ["cover", edge, top]] as Array<[string, Vec3[], Vec3[]]>) {
          tri(mat, a[i]!, a[i + 1]!, b[i + 1]!, out);
          tri(mat, a[i]!, b[i + 1]!, b[i]!, out);
        }
      }
      // the panels' joints down its side
      const zy = (d: number, k: number): Vec3 => {
        const i = d < 9.2 ? 6 : 7, t = (d - EDGE[i]![0]) / (EDGE[i + 1]![0] - EDGE[i]![0]), l = (n: 1 | 2, q: typeof EDGE): number => q[i]![n] + (q[i + 1]![n] - q[i]![n]) * t;
        return [X(d), l(2, EDGE) + 0.012 + (l(2, TOP) - l(2, EDGE) - 0.024) * k, s * ((l(1, EDGE) + (l(1, TOP) - l(1, EDGE)) * k) * K + 0.006)];
      };
      for (let k = 0; k < 9; k++) { const d = 8.9 + 1.5 * k; m.facets("slot", [zy(d, 0), zy(d + 0.02, 0), zy(d + 0.02, 1), zy(d, 0), zy(d + 0.02, 1), zy(d, 1)], [0, 0.1, s]); }
    }
    for (let i = 0; i + 1 < TOP.length; i++) {
      const [p, q] = [TOP[i]!, TOP[i + 1]!], v = (t: readonly [number, number, number], s: number): Vec3 => [X(t[0]), t[2], s * t[1] * K];
      if (i > 0) tri("coverTop", v(p, 1), v(p, -1), v(q, -1), [0, 1, 0]);
      tri("coverTop", v(p, 1), v(q, -1), v(q, 1), [0, 1, 0]);
    }
    const n = FOOT.length - 1, [f, t] = [FOOT[n]!, TOP[n]!], r = roofAt(f) - 0.012;
    m.facets("cover", [[X(f[0]), r, f[1] * K], [X(f[0]), r, -f[1] * K], [X(t[0]), t[2], -t[1] * K], [X(f[0]), r, f[1] * K], [X(t[0]), t[2], -t[1] * K], [X(t[0]), t[2], t[1] * K]], [-e, 0.4, 0]);
    // the sliver between the side's edge line and the end wall
    for (const s of [1, -1]) { const g = EDGE[n]!; m.facets("cover", [[X(f[0]), r, s * f[1] * K], [X(g[0]), g[2], s * g[1] * K], [X(t[0]), t[2], s * t[1] * K]], [-e, 0, s]); }
    for (const d of BOXES) {
      block(m, "coverBox", Math.min(X(d), X(d + 0.6)), Math.max(X(d), X(d + 0.6)), COVER.top - 0.02, COVER.top + 0.093, -0.4, 0.4);
    }
  });
}
