// The Elbe paddle steamer: PD Dresden of the Saxon fleet (ENI 05801680, Schiffswerft Laubegast 1926; 68.7 x 6.9 m,
// 12.9 m over the paddle boxes, wheels of 3.2 m, 628 passengers). Hull, wheels and funnel are a ShipSpec on the hull
// kit; the paddle boxes, saloons, decks and awning are drawn here in the same metres: u from the stern, y from the
// keel, z to starboard.
//
// Measured with one camera fitted to each of six photographs in assets/ship-elbe-paddle/ over 50 common points (length
// 68.7 m, 6.9 m and 12.9 m wide, waterline at 1.0; residuals 1-4 px at 15-28 px/m):
//   main deck 2.6 amidships, 2.95 at the stern, 2.75 at the stem; hull windows 1.0 x 0.58 m centred at y 1.84, nine
//   forward from u 47.5 to 61.3 and ten aft from 12.4 to 28.6, about 1.75 m apart;
//   paddle box: outer face u 33.4 - 43.4 at z 6.45, its fore end swept in to z 3.55 at 45.2, its after end square with
//   a small deck behind it to u 29.9; y 2.6 - 4.5; shaft and fan at u 38.1; under it a white apron, its belly
//   down to 1.36 between u 35.3 and 41, over the open wheel;
//   saloons 2.05 m half wide inside open side decks: forward to u 60.5 (seven-sided front), aft to 15.4; their
//   roofs' edges at 4.6 and 4.95; sun deck 4.9 from u 18.4; awning 6.78 at its edges, 7.25 at its ridge, u 18.5 - 43.7;
//   funnel 1.3 m across at u 40.8, top 11.55, black from 10.43, green rings 9.1 - 9.95; mast u 50.3, top 9.7;
//   wheelhouse u 43.1 - 45.65, three-sided front, sill 5.78, roof 6.6 - 6.75.
// Guessed: the underwater body, the saloons' ends inside the side decks, seats and tables. The green goes on down under
// the waterline as the photographs at light draught show. Left off (no lettering on ships): the name
// round the fan, on the bow boards and the stern, the funnel's wave emblem, the arms and the flags.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { hullGeometry, shipLod, worldShip, type Band, type HullForm, type HullGeometry, type Item, type ShipSpec } from "./hullKit.ts";

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];

const L = 68.7;
/** The main deck amidships, the paddle boxes' green tops, the sun deck. */
const D = 2.6;
const BOX = 4.5;
const SUN = 4.92;
/** The paddle shaft and the boxes' outer faces. */
const SHAFT = 38.1;
const OUT = 6.45;

const HULL: HullForm = {
  length: L, beam: 6.9, depth: D, draft: 1, bow: "plumb", stern: "cruiser", section: "round", fine: true,
  entry: 0.24, run: 0.22, sheer: [0.38, 0.17], boot: 0.14, stripe: 0.13, screws: 0, rudder: false,
  lines: {
    keel: [[0, 2.6], [0.4, 2.2], [1.26, 1.75], [2.2, 1.3], [3.2, 0.85], [5, 0.35], [7.5, 0], [66, 0], [67.8, 0.08], [68.5, 0.4], [L, 0.8]],
    sections: [
      { u: 0, half: [[2.6, 0.03], [2.9, 0.28], [3.2, 0.42]] },
      { u: 0.4, half: [[2.2, 0.05], [2.6, 0.55], [3.2, 0.86]] },
      { u: 1.1, half: [[1.85, 0.08], [2.2, 0.72], [2.6, 1.05], [3.2, 1.28]] },
      { u: 2.2, half: [[1.3, 0.1], [1.7, 0.9], [2.3, 1.42], [3.2, 1.7]] },
      { u: 4, half: [[0.6, 0.1], [1.1, 1], [1.7, 1.62], [2.4, 2.02], [3.2, 2.18]] },
      { u: 7.5, half: [[0, 0.5], [0.6, 1.5], [1.4, 2.25], [2.1, 2.52], [3.2, 2.66]] },
      { u: 12.4, half: [[0, 2.2], [0.4, 2.75], [1.4, 3], [3.2, 3.1]] },
      { u: 20, half: [[0, 2.9], [0.3, 3.2], [0.8, 3.38], [3.2, 3.43]] },
      { u: 27, half: [[0, 3], [0.25, 3.3], [0.7, 3.43], [3.2, 3.45]] },
      { u: 52, half: [[0, 3], [0.25, 3.3], [0.7, 3.43], [3.2, 3.45]] },
      { u: 56, half: [[0, 2.4], [0.4, 2.9], [1.2, 3.2], [3.2, 3.33]] },
      { u: 60, half: [[0, 1.6], [0.5, 2.25], [1.9, 2.75], [3.2, 2.95]] },
      { u: 64, half: [[0, 0.6], [0.8, 1.25], [1.9, 1.75], [3.2, 2.1]] },
      { u: 67, half: [[0, 0.08], [1, 0.42], [2, 0.7], [3.2, 0.95]] },
      { u: L, half: [[0.8, 0.02], [3.2, 0.05]] },
    ],
    stations: [0, 0.2, 0.4, 0.75, 1.1, 1.6, 2.2, 3.1, 4, 5.7, 7.5, 9.9, 12.4, 16, 20, 23.5, 27, 32, 37, 42, 47, 52, 54, 56, 58, 60, 62, 64, 65.5, 67, 67.9, 68.4, L],
  },
};

const LIVERY: Record<string, string> = {
  hull: "#f3f2ec", stripe: "#1f7a50", boot: "#1f7a50", bottom: "#1b5f41", deck: "#a07a52", house: "#f3f2ec", white: "#f6f5f0",
  funnel: "#f6f5f0", green: "#1f7a50", paint: "#2f8a5c", recess: "#153f30", red: "#83281f", wood: "#6d3f25", spar: "#b06a34", roof: "#889094",
  seam: "#5a6266", awning: "#f1f0ea", teak: "#5d3323", shade: "#c9cac4", rib: "#cfc8ba", fanback: "#5a5f60", crest: "#6a4a2c", brass: "#a98d52", cream: "#c7b073",
  orange: "#e2622a", black: "#1d2024", rope: "#3b3026",
};

/** The funnel's bands over its height: white, the two black lines round the green rings, white, the black top. */
const FUNNEL: readonly [number, number] = [4.8, 11.55];
const FUNNEL_BANDS: ReadonlyArray<readonly [string, number]> = [
  ["funnel", 9.02], ["black", 9.08], ["funnel", 9.3], ["green", 9.38], ["funnel", 9.5], ["green", 9.58], ["funnel", 9.7], ["green", 9.78], ["funnel", 9.92], ["black", 9.98],
  ["funnel", 10.43], ["black", 11.55],
];

export function elbePaddleSpec(): ShipSpec {
  return {
    kind: "passenger",
    hull: HULL,
    livery: LIVERY,
    items: [
      { k: "paddle", u: SHAFT, r: 1.6, w: 2.2, z: 4.9, y: 2.1, mat: "red" },
      { k: "tier", u: [29.97, 33.3], y: [D - 0.1, 4.72], hw: 2.05, mat: "red", top: "roof", lip: 0.06, name: "entrance lobby" },
      { k: "funnel", u: [40.19, 41.49], hw: 0.65, y: FUNNEL, rake: 0.22, round: true, bands: FUNNEL_BANDS.map(([mat, y]): Band => [mat, (y - FUNNEL[0]) / (FUNNEL[1] - FUNNEL[0])]) },
      { k: "rail", u: [18.55, 45.1], y: SUN, hw: 3.3, h: 1.05, name: "sun deck railing" },
      { k: "mooring", at: [64.6, 66.2], hw: 0.85, s: 0.42, mat: "black", name: "foredeck bollards" },
    ],
  };
}

// --- drawing in the ship's metres --------------------------------------------------------

/** A point u metres from the stern. */
const P = (u: number, y: number, z: number): Vec3 => [u - L / 2, y, z];

function block(m: MeshBuilder, mat: string, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number, top = true): void {
  m.box(mat, (u0 + u1) / 2 - L / 2, (z0 + z1) / 2, u1 - u0, z1 - z0, y0, y1, 0, top);
}

/** A convex polygon as one-sided triangles facing `n`. */
function face(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) out.push(pts[0]!, pts[k]!, pts[k + 1]!);
  m.facets(mat, out, n);
}

/** A half plan [u, z], from the centre line forward round to the centre line aft, mirrored into a closed ring. */
function plan(half: readonly P2[]): Ring {
  const out: Ring = [];
  for (let i = half.length - 1; i >= 0; i--) out.push([half[i]![0] - L / 2, half[i]![1]]);
  for (let i = 0; i < half.length; i++) if (half[i]![1] > 1e-6) out.push([half[i]![0] - L / 2, -half[i]![1]]);
  return out;
}

/** One paddle side's plan in the winding `prism` wants; `side` +1 starboard. */
function sidePlan(pts: readonly P2[], side: number): Ring {
  const out: Ring = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[side > 0 ? k : pts.length - 1 - k]!;
    out.push([p[0] - L / 2, side * p[1]]);
  }
  return out;
}

/** An opening with an arched head, `w` wide and `h` high, its sill's middle at (0, 0); `spring` the straight sides' part of the height. */
function arched(w: number, h: number, spring: number): P2[] {
  const a = w / 2;
  const s = h * spring;
  const q = h * (0.3 * spring + 0.7);
  return [[-a, 0], [a, 0], [a, s], [a * 0.82, q], [a * 0.4, h], [-a * 0.4, h], [-a * 0.82, q], [-a, s]];
}

/** A raised strip along a path of [u, z] points (port or starboard by `side`), `out` proud of it: outer face, top and underside. */
function strip(m: MeshBuilder, mat: string, path: readonly P3[], side: number, h: number, out: number): void {
  const far = path.map((p, i): P2 => {
    const a = path[Math.max(0, i - 1)]!;
    const b = path[Math.min(path.length - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    // outward in plan: the path's normal on the side away from the centre line
    const nu = -(b[2] - a[2]) / l;
    const nz = (b[0] - a[0]) / l;
    const s = nz < 0 ? -1 : 1;
    return [p[0] + s * nu * out, p[2] + s * nz * out];
  });
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const c = far[i]!;
    const d = far[i + 1]!;
    face(m, mat, [P(c[0], a[1], side * c[1]), P(d[0], b[1], side * d[1]), P(d[0], b[1] + h, side * d[1]), P(c[0], a[1] + h, side * c[1])], [0, 0, side]);
    face(m, mat, [P(a[0], a[1] + h, side * a[2]), P(b[0], b[1] + h, side * b[2]), P(d[0], b[1] + h, side * d[1]), P(c[0], a[1] + h, side * c[1])], [0, 1, 0]);
    face(m, mat, [P(a[0], a[1], side * a[2]), P(b[0], b[1], side * b[2]), P(d[0], b[1], side * d[1]), P(c[0], a[1], side * c[1])], [0, -1, 0]);
  }
}

/** A railing along [u, y, z] points on a deck: posts, two white rails and a brown handrail. */
function railing(m: MeshBuilder, line: readonly P3[], pitch: number, h = 1.05): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    m.rod("teak", P(a[0], a[1] + h, a[2]), P(b[0], b[1] + h, b[2]), 0.035, 3, false);
    for (const f of [0.45, 0.85]) m.rod("white", P(a[0], a[1] + h * f, a[2]), P(b[0], b[1] + h * f, b[2]), 0.02, 3, false);
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pitch));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const u = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      m.rod("white", P(u, y - 0.03, z), P(u, y + h, z), 0.032, 3, false);
    }
  }
}

/** A cambered roof sheet by stations [u, half-width, edge height, ridge height]: its top, its underside `t` below, its edges and ends. */
function roofShell(m: MeshBuilder, top: string, under: string, edge: string, st: ReadonlyArray<readonly [number, number, number, number]>, t: number, seams: readonly number[], seam: string): void {
  // across: the ridge, a point half way out, the edge
  const at = (s: readonly [number, number, number, number], k: number, side: number, d: number): Vec3 =>
    P(s[0], (k === 0 ? s[3] : k === 1 ? s[2] + (s[3] - s[2]) * 0.68 : s[2]) - d, side * s[1] * (k === 0 ? 0 : k === 1 ? 0.55 : 1));
  for (const side of [1, -1]) {
    for (let i = 0; i + 1 < st.length; i++) {
      const a = st[i]!;
      const b = st[i + 1]!;
      for (let k = 0; k < 2; k++) {
        face(m, top, [at(a, k, side, 0), at(b, k, side, 0), at(b, k + 1, side, 0), at(a, k + 1, side, 0)], [0, 1, 0]);
        face(m, under, [at(a, k, side, t), at(b, k, side, t), at(b, k + 1, side, t), at(a, k + 1, side, t)], [0, -1, 0]);
      }
      face(m, edge, [at(a, 2, side, 0), at(b, 2, side, 0), at(b, 2, side, t), at(a, 2, side, t)], [0, 0, side]);
    }
    const first = st[0]!;
    const last = st[st.length - 1]!;
    for (let k = 0; k < 2; k++) {
      face(m, edge, [at(first, k, side, 0), at(first, k + 1, side, 0), at(first, k + 1, side, t), at(first, k, side, t)], [-1, 0, 0]);
      face(m, edge, [at(last, k, side, 0), at(last, k + 1, side, 0), at(last, k + 1, side, t), at(last, k, side, t)], [1, 0, 0]);
    }
    // the standing seams across the sheet
    for (const u of seams) {
      let i = 0;
      while (i + 2 < st.length && st[i + 1]![0] < u) i++;
      const a = st[i]!;
      const b = st[i + 1]!;
      const f = (u - a[0]) / (b[0] - a[0]);
      const mid = (d: number): readonly [number, number, number, number] => {
        const g = f + d / (b[0] - a[0]);
        return [u + d, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g, a[3] + (b[3] - a[3]) * g];
      };
      for (let k = 0; k < 2; k++) face(m, seam, [at(mid(-0.03), k, side, -0.02), at(mid(0.03), k, side, -0.02), at(mid(0.03), k + 1, side, -0.02), at(mid(-0.03), k + 1, side, -0.02)], [0, 1, 0]);
    }
  }
}

/** Evenly spaced values from a to b, both included. */
const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);

/** A lifebuoy flat against a railing, facing `side`. */
function lifebuoy(m: MeshBuilder, u: number, y: number, z: number, side: number): void {
  m.tube("orange", "z", u - L / 2, y, 0.36, 0.2, z, z + side * 0.1, 10);
}

// --- the hull's windows, strakes and deck paint ---------------------------------------------

/** The hull windows' middles: ten aft and nine forward, their sills at y - 0.29. */
const AFT_WINDOWS: readonly P2[] = [[12.4, 2.1], [14.2, 2.08], [16, 2.05], [17.8, 2.02], [19.6, 2], [21.4, 1.97], [23.2, 1.94], [25, 1.91], [26.8, 1.88], [28.6, 1.85]];
const FORE_WINDOWS: readonly P2[] = [[47.5, 1.84], [49.2, 1.84], [50.95, 1.84], [52.7, 1.85], [54.4, 1.86], [56.15, 1.87], [57.9, 1.89], [59.6, 1.91], [61.3, 1.93]];

function drawHullDetail(m: MeshBuilder, hull: HullGeometry): void {
  const on = (u: number, y: number, side: number, off: number): Vec3 => P(u, y, side * (hull.halfBeam(u, y) + off));
  for (const side of [1, -1]) {
    m.scope(`hull windows ${side > 0 ? "S" : "P"}`, () => {
      for (const w of [...AFT_WINDOWS, ...FORE_WINDOWS]) {
        const layer = (mat: string, wide: number, high: number, off: number): void =>
          face(m, mat, arched(wide, high, 0.84).map((p) => on(w[0] + p[0], w[1] - high / 2 + p[1], side, off)), [0, 0, side]);
        // the rounded recess, the brown frame and the pane
        layer("shade", 1.16, 0.72, 0.012);
        layer("wood", 0.98, 0.6, 0.024);
        layer("glass", 0.87, 0.5, 0.036);
      }
      for (const p of [[7.1, 2.13, 0.13], [8.4, 2.13, 0.13], [10.2, 2.1, 0.13], [63.7, 1.99, 0.17], [64.95, 2, 0.17]] as const) {
        const disc = (r: number, off: number): Vec3[] => ngon(8, r, 0).map((q) => on(p[0] + q[0], p[1] + q[1], side, off));
        face(m, "shade", disc(p[2] + 0.06, 0.012), [0, 0, side]);
        face(m, "glass", disc(p[2], 0.024), [0, 0, side]);
      }
    });
    m.scope(`strakes ${side > 0 ? "S" : "P"}`, () => {
      const along = (us: readonly number[], y: (u: number) => number): P3[] => us.map((u): P3 => [u, y(u), hull.halfBeam(u, y(u)) - 0.005]);
      // the green moulding along the deck edge, broken by the paddle box's own
      strip(m, "green", along([0.05, 0.4, 1.1, 2.2, 4, 7.5, 12.4, 20, 27, 30.2], (u) => hull.deck(u) - 0.12), side, 0.11, 0.06);
      strip(m, "green", along([45, 52, 56, 60, 64, 67, 68.6], (u) => hull.deck(u) - 0.12), side, 0.11, 0.06);
      // the bow's two white rubbing strakes and the quarter's one
      strip(m, "hull", along([62.7, 64, 65.5, 67, 68.5], () => 2.24), side, 0.05, 0.04);
      strip(m, "hull", along([62.7, 64, 65.5, 67, 68.5], () => 1.66), side, 0.05, 0.04);
      strip(m, "hull", along([3.6, 5.7, 7.5, 9.9, 10.6], () => 2.42), side, 0.05, 0.05);
    });
    m.scope(`wheel bay ${side > 0 ? "S" : "P"}`, () => {
      const pts = [32.2, 37, 43.4].map((u) => u);
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i]!;
        const b = pts[i + 1]!;
        face(m, "recess", [on(a, 1.02, side, 0.02), on(b, 1.02, side, 0.02), on(b, 2.42, side, 0.02), on(a, 2.42, side, 0.02)], [0, 0, side]);
      }
    });
    // the bow's plain name board, with its green cap
    m.scope(`bow board ${side > 0 ? "S" : "P"}`, () => {
      const us = [66.45, 67, 67.9, 68.4, 68.66];
      const [y0, z0] = [hull.deck(us[0]!) - 0.02, hull.plan(us[0]!) - 0.01];
      face(m, "white", [P(us[0]!, y0, side * z0), P(us[0]!, y0, side * (z0 - 0.025)), P(us[0]!, y0 + 0.33, side * (z0 - 0.025)), P(us[0]!, y0 + 0.33, side * z0)], [-1, 0, 0]);
      for (let i = 0; i + 1 < us.length; i++) {
        const a = us[i]!;
        const b = us[i + 1]!;
        const za = Math.max(0.03, hull.plan(a) - 0.01);
        const zb = Math.max(0.03, hull.plan(b) - 0.01);
        const [ya, yb] = [hull.deck(a) - 0.02, hull.deck(b) - 0.02];
        face(m, "white", [P(a, ya, side * za), P(b, yb, side * zb), P(b, yb + 0.33, side * zb), P(a, ya + 0.33, side * za)], [0, 0, side]);
        face(m, "white", [P(a, ya, side * (za - 0.025)), P(b, yb, side * (zb - 0.025)), P(b, yb + 0.33, side * (zb - 0.025)), P(a, ya + 0.33, side * (za - 0.025))], [0, 0, -side]);
        m.rod("green", P(a, ya + 0.33, side * (za - 0.01)), P(b, yb + 0.33, side * (zb - 0.01)), 0.035, 4, false);
      }
    });
  }
  // the green paint of the foredeck and the after deck
  m.scope("deck paint", () => {
    for (const us of [[0.5, 1.1, 2.2, 4, 5], [62.4, 64, 65.5, 67, 68.2]]) {
      for (let i = 0; i + 1 < us.length; i++) {
        const a = us[i]!;
        const b = us[i + 1]!;
        const [za, zb] = [hull.plan(a) - 0.12, hull.plan(b) - 0.12];
        const [ya, yb] = [hull.deck(a) + 0.03, hull.deck(b) + 0.03];
        face(m, "paint", [P(a, ya, za), P(b, yb, zb), P(b, yb, -zb), P(a, ya, -za)], [0, 1, 0]);
      }
    }
  });
  // the stockless anchors: hove up in the bow's hawse, and a pair each side under the stern
  for (const side of [1, -1]) {
    m.scope(`anchors ${side > 0 ? "S" : "P"}`, () => {
      const anchor = (u: number, y: number, s: number): void => {
        const at = (du: number, dy: number, off: number): Vec3 => on(u + du * s, y + dy * s, side, off);
        m.rod("black", at(0, 0.45, 0.05), at(0, -0.4, 0.1), 0.11 * s, 6);
        for (const k of [1, -1]) m.slab("black", [at(0, -0.5, 0.14), at(k * 0.42, -0.2, 0.14), at(k * 0.46, 0.3, 0.14), at(k * 0.2, -0.12, 0.14)], [0, 0, -side * 0.1]);
      };
      const hawse = ngon(8, 0.2, 0).map((q) => on(67.75 + q[0], 1.98 + q[1], side, 0.02));
      face(m, "black", hawse, [0, 0, side]);
      anchor(67.75, 1.78, 0.62);
      anchor(3.3, 1.72, 0.55);
      anchor(4.3, 1.62, 0.55);
    });
  }
  m.scope("rudder", () => m.slab("bottom", [P(1.7, 0.3, 0.06), P(3, 0.3, 0.06), P(3, 1.3, 0.06), P(1.7, 1.55, 0.06)], [0, 0, -0.12]));
}

// --- the paddle boxes --------------------------------------------------------------------

/** The box's plan outside the hull, and its outline carried on aft round the small deck behind it. */
const BOX_PLAN: readonly P2[] = [[33.4, 3.1], [33.4, OUT], [43.4, OUT], [45.2, 3.55], [45.2, 3.1]];
/** The apron under the box's foot: [u, lower edge, z], fore to aft. */
const APRON: readonly P3[] = [
  [45.2, 2.34, 3.55], [43.4, 2.28, OUT], [41.2, 2.06, OUT], [40.2, 1.78, OUT], [39.1, 1.47, OUT], [38.05, 1.36, OUT], [37, 1.47, OUT], [36, 1.76, OUT], [35, 2.06, OUT],
  [33.4, 2.26, OUT], [31.2, 2.34, 5.3], [29.8, 2.38, 3.5],
];
const FOOT = 2.62;

/** Round lights on the box: brass rim and pane, in the plane through (u, z) running along `dir` in plan and facing `n`. */
function boxLight(m: MeshBuilder, u: number, y: number, z: number, dir: P2, n: Vec3, r: number): void {
  const disc = (rad: number, off: number): Vec3[] => ngon(10, rad, 0).map((q) => P(u + q[0] * dir[0] + n[0] * off, y + q[1], z + q[0] * dir[1] + n[2] * off));
  face(m, "brass", disc(r + 0.05, 0.015), n);
  face(m, "glass", disc(r, 0.03), n);
}

function drawPaddleBox(m: MeshBuilder, side: number): void {
  const ring = sidePlan(BOX_PLAN, side);
  m.scope("walls", () => {
    m.prism("house", ring, FOOT, BOX, false);
    m.cap("paint", ring, BOX);
    m.cap("recess", ring, FOOT, false);
  });
  m.scope("apron", () => {
    for (let i = 0; i + 1 < APRON.length; i++) {
      const a = APRON[i]!;
      const b = APRON[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      m.slab("house", [P(a[0], a[1], side * a[2]), P(b[0], b[1], side * b[2]), P(b[0], FOOT - 0.01, side * b[2]), P(a[0], FOOT - 0.01, side * a[2])], [(-(a[2] - b[2]) / l) * 0.08, 0, (-side * (a[0] - b[0]) / l) * 0.08]);
    }
    // the green moulding round the box's foot, the brown rubbing board on the belly
    strip(m, "green", APRON.map((p): P3 => [p[0], 2.5, p[2]]), side, 0.14, 0.09);
    strip(m, "wood", [[41, 1.86, OUT], [35.3, 1.86, OUT]], side, 0.16, 0.1);
    for (const u of [41, 35.3]) face(m, "wood", [P(u, 1.86, side * OUT), P(u, 2.02, side * OUT), P(u, 2.02, side * (OUT + 0.1)), P(u, 1.86, side * (OUT + 0.1))], [u > 38 ? 1 : -1, 0, 0]);
  });
  // the small deck behind the box and its railing
  m.scope("after sponson", () => {
    const deck = sidePlan([[29.8, 3.1], [29.8, 3.5], [31.2, 5.3], [33.39, OUT - 0.02], [33.39, 3.1]], side);
    m.cap("deck", deck, 2.645);
    m.cap("recess", deck, 2.44, false);
    railing(m, [[33.3, 2.68, side * (OUT - 0.14)], [31.25, 2.68, side * 5.2], [30, 2.68, side * 3.62]], 1.2);
    block(m, "wood", 31.6, 33.1, side > 0 ? 3.7 : -4.1, side > 0 ? 4.1 : -3.7, 2.64, 3.12);
  });
  // the guard rod low over the water outside the wheel
  m.scope("wheel guard", () => {
    m.rod("green", P(43.5, 1.28, side * 3.4), P(41.6, 1.25, side * 6.35), 0.05, 5);
    m.rod("green", P(41.6, 1.25, side * 6.35), P(35.4, 1.22, side * 6.35), 0.05, 5);
    m.rod("green", P(41.6, 1.25, side * 6.35), P(41.6, 2.2, side * 6.38), 0.04, 5);
  });
  m.scope("lights", () => {
    const out: Vec3 = [0, 0, side];
    for (const [u, r] of [[42.66, 0.15], [41.77, 0.11], [40.89, 0.15], [35.37, 0.15], [34.04, 0.13]] as const) boxLight(m, u, 3.93, side * OUT, [1, 0], out, r);
    // two on the swept fore end, two on the after wall
    const l = Math.hypot(1.8, 2.9);
    for (const t of [0.28, 0.72]) boxLight(m, 43.4 + 1.8 * t, 3.93, side * (OUT - 2.9 * t), [1.8 / l, (-side * 2.9) / l], [2.9 / l, 0, (side * 1.8) / l], 0.14);
    for (const z of [4.15, 5.6]) boxLight(m, 33.4, 3.95, side * z, [0, 1], [-1, 0, 0], 0.14);
  });
  drawFan(m, side);
}

/** The fan-shaped grille on the box's outer face, inside the plain raised arch that carries the name on the ship. */
function drawFan(m: MeshBuilder, side: number): void {
  const y0 = FOOT + 0.06;
  const at = (rx: number, ry: number, a: number, off: number): Vec3 => P(SHAFT + Math.cos(a) * rx, y0 + Math.sin(a) * ry, side * (OUT + off));
  const n: Vec3 = [0, 0, side];
  m.scope("fan", () => {
    const N = 14;
    const arc: Vec3[] = [];
    for (let k = 0; k <= N; k++) arc.push(at(1.28, 1.1, (k / N) * Math.PI, 0.015));
    face(m, "fanback", arc, n);
    // the ribs, widening to the rim, and the hub
    for (let k = 0; k < 9; k++) {
      const a = ((k + 0.5) / 9) * Math.PI;
      face(m, "rib", [at(0.3, 0.3, a - 0.1, 0.03), at(1.2, 1.03, a - 0.075, 0.03), at(1.2, 1.03, a + 0.075, 0.03), at(0.3, 0.3, a + 0.1, 0.03)], n);
    }
    const crest = ngon(10, 1, 0).map((q): Vec3 => P(SHAFT + q[0] * 0.24, y0 + 0.5 + q[1] * 0.46, side * (OUT + 0.06)));
    face(m, "crest", crest, n);
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI;
      const b = ((k + 1) / N) * Math.PI;
      // the rim, the arch's front and its two edges
      face(m, "white", [at(1.2, 1.03, a, 0.045), at(1.32, 1.14, a, 0.045), at(1.32, 1.14, b, 0.045), at(1.2, 1.03, b, 0.045)], n);
      face(m, "white", [at(1.4, 1.22, a, 0.05), at(1.84, 1.6, a, 0.05), at(1.84, 1.6, b, 0.05), at(1.4, 1.22, b, 0.05)], n);
      face(m, "seam", [at(1.84, 1.6, a, 0.05), at(1.89, 1.65, a, 0.05), at(1.89, 1.65, b, 0.05), at(1.84, 1.6, b, 0.05)], n);
      const c = (a + b) / 2;
      face(m, "seam", [at(1.89, 1.65, a, 0.05), at(1.89, 1.65, b, 0.05), at(1.89, 1.65, b, 0), at(1.89, 1.65, a, 0)], [Math.cos(c), Math.sin(c), 0]);
    }
  });
}

/** What stands on the boxes: the bridge wing's railing forward, the white locker, the red float. */
function drawBoxTop(m: MeshBuilder, side: number): void {
  m.scope("bridge wing", () => railing(m, [[40.3, BOX, side * 3.6], [40.3, BOX, side * (OUT - 0.1)], [43.35, BOX, side * (OUT - 0.1)], [45.1, BOX, side * 3.65]], 1.15));
  // the white chest: near the box's edge to starboard, further forward and against the sun deck to port
  m.scope("locker", () => {
    const [u0, u1] = side > 0 ? [37.7, 39.85] : [39.35, 41.5];
    const [z0, z1] = side > 0 ? [5.1, 6] : [-4.4, -3.55];
    block(m, "white", u0, u1, z0, z1, BOX - 0.02, BOX + 0.62, false);
    block(m, "paint", u0 - 0.05, u1 + 0.05, z0 - 0.05, z1 + 0.05, BOX + 0.62, BOX + 0.7);
  });
  m.scope("float", () => block(m, "red", 34.6, 37, side > 0 ? 4.4 : -4.9, side > 0 ? 4.9 : -4.4, BOX - 0.02, BOX + 0.12));
}

// --- the saloons under their roofs -----------------------------------------------------------

/** A row of arched windows on a saloon's side wall. */
function sideWindows(m: MeshBuilder, us: readonly number[], z: number, y0: number): void {
  for (const side of [1, -1]) {
    for (const u of us) {
      const pane = (mat: string, w: number, h: number, dy: number, off: number): void => face(m, mat, arched(w, h, 0.84).map((p) => P(u + p[0], y0 + dy + p[1], side * (z + off))), [0, 0, side]);
      pane("wood", 1.32, 0.94, -0.05, 0.015);
      pane("glass", 1.21, 0.83, 0, 0.03);
      // the transom bar
      face(m, "wood", [P(u - 0.6, y0 + 0.52, side * (z + 0.04)), P(u + 0.6, y0 + 0.52, side * (z + 0.04)), P(u + 0.6, y0 + 0.56, side * (z + 0.04)), P(u - 0.6, y0 + 0.56, side * (z + 0.04))], [0, 0, side]);
    }
  }
}

/** A brown double door on a side wall. */
function sideDoor(m: MeshBuilder, u: number, z: number, y0: number, w: number): void {
  for (const side of [1, -1]) {
    const pane = (mat: string, a: number, b: number, ya: number, yb: number, off: number): void =>
      face(m, mat, [P(a, ya, side * (z + off)), P(b, ya, side * (z + off)), P(b, yb, side * (z + off)), P(a, yb, side * (z + off))], [0, 0, side]);
    pane("wood", u - w / 2, u + w / 2, y0, y0 + 1.95, 0.015);
    for (const s of [-1, 1]) pane("glass", u + s * w * 0.25 - w * 0.17, u + s * w * 0.25 + w * 0.17, y0 + 1, y0 + 1.75, 0.03);
  }
}

/** A folding chair against its table: seat and back; `dir` the way its back faces along the ship. */
function chair(m: MeshBuilder, u: number, y: number, z: number, dir: number): void {
  block(m, "teak", u - 0.22, u + 0.22, z - 0.24, z + 0.24, y + 0.36, y + 0.45);
  block(m, "teak", dir > 0 ? u + 0.2 : u - 0.26, dir > 0 ? u + 0.26 : u - 0.2, z - 0.25, z + 0.25, y + 0.3, y + 0.92);
}

const HW = 2.05;

function drawForeSaloon(m: MeshBuilder, hull: HullGeometry): void {
  // the seven-sided front
  const front: readonly P2[] = [[60.5, 0.42], [60.22, 1.15], [59.65, 1.72], [58.9, HW]];
  m.scope("walls", () => m.prism("house", plan([...front, [45, HW]]), D - 0.1, 4.72, false));
  m.scope("windows", () => {
    sideWindows(m, [47.77, 51.06, 52.79, 54.48, 56.19, 57.92], HW, 3.55);
    sideDoor(m, 49.42, HW, D + 0.03, 1.1);
    // the front's tall arched lights, one to each side of it
    const ring: P2[] = [];
    for (let i = front.length - 1; i >= 0; i--) ring.push(front[i]!);
    for (const p of front) ring.push([p[0], -p[1]]);
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const du = (b[0] - a[0]) / l;
      const dz = (b[1] - a[1]) / l;
      const [nu, nz] = [-dz, du];
      const pane = (mat: string, w: number, h: number, y: number, off: number): void =>
        face(m, mat, arched(w, h, 0.74).map((p) => P((a[0] + b[0]) / 2 + p[0] * du + nu * off, y + p[1], (a[1] + b[1]) / 2 + p[0] * dz + nz * off)), [nu, 0, nz]);
      pane("wood", l - 0.12, 1.12, 3.42, 0.015);
      pane("glass", l - 0.26, 0.98, 3.49, 0.03);
    }
    for (const side of [1, -1]) strip(m, "teak", [[45.4, 3.42, HW], [58.9, 3.42, HW]], side, 0.06, 0.05);
  });
  m.scope("roof", () => {
    roofShell(m, "roof", "white", "seam", [[45.25, 3.36, 4.62, 5], [55.5, 3.28, 4.62, 5], [58.6, 3.02, 4.61, 4.97], [59.8, 2.5, 4.6, 4.88], [60.6, 1.75, 4.58, 4.76], [61.1, 0.8, 4.57, 4.64]], 0.1, steps(46.2, 60.2, 12), "seam");
    // the stowed gangway along the roof
    block(m, "seam", 51.8, 57.4, 0.5, 0.85, 4.8, 5.06);
    block(m, "wood", 52.2, 57, -0.3, 0.1, 4.8, 5.05);
  });
  m.scope("posts", () => {
    for (const u of [48.1, 50.9, 53.55, 56.25, 58.95]) for (const side of [1, -1]) m.rod("white", P(u, hull.deck(u) - 0.02, side * (hull.plan(u) - 0.16)), P(u, 4.56, side * (hull.plan(u) - 0.16)), 0.045, 5, false);
  });
  m.scope("seats", () => {
    for (const u of [50.95, 52.7, 54.4, 56.1, 57.8]) for (const side of [1, -1]) {
      chair(m, u - 0.5, D, side * 2.55, -1);
      chair(m, u + 0.5, D, side * 2.55, 1);
      block(m, "white", u - 0.2, u + 0.2, side * 2.55 - 0.3, side * 2.55 + 0.3, D + 0.66, D + 0.71);
    }
    for (const z of [-1.5, -0.5, 0.5, 1.5]) chair(m, 61.3, D + 0.03, z, -1);
  });
}

function drawAfterSaloon(m: MeshBuilder, hull: HullGeometry): void {
  m.scope("walls", () => {
    block(m, "house", 15.4, 29.95, -HW, HW, D - 0.1, 4.75, false);
    // the block between the paddle boxes: a dark passage at the fore end of the side decks, cream doors at the after end
    block(m, "house", 33.2, 45.35, -3.25, 3.25, D - 0.1, 4.7, false);
    for (const side of [1, -1]) {
      const a = side * 2.2;
      const b = side * 3.1;
      face(m, "teak", [P(45.37, D + 0.05, a), P(45.37, D + 0.05, b), P(45.37, 4.55, b), P(45.37, 4.55, a)], [1, 0, 0]);
      face(m, "cream", [P(45.39, D + 0.05, side * 2.85), P(45.39, D + 0.05, side * 3.2), P(45.39, 4.5, side * 3.2), P(45.39, 4.5, side * 2.85)], [1, 0, 0]);
      face(m, "cream", [P(33.18, D + 0.1, a), P(33.18, D + 0.1, b), P(33.18, 4.55, b), P(33.18, 4.55, a)], [-1, 0, 0]);
      for (const [y0, y1] of [[3.5, 3.95], [4, 4.35]] as const) {
        face(m, "glass", [P(33.16, y0, side * 2.32), P(33.16, y0, side * 2.98), P(33.16, y1, side * 2.98), P(33.16, y1, side * 2.32)], [-1, 0, 0]);
      }
    }
  });
  m.scope("windows", () => {
    sideWindows(m, [17.3, 19.45, 21.35, 23.2, 25, 26.85, 28.75], HW, 3.62);
    for (const side of [1, -1]) strip(m, "teak", [[15.5, 3.5, HW], [29.9, 3.5, HW]], side, 0.06, 0.05);
    for (const z of [-1, 1]) {
      face(m, "wood", [P(15.38, D + 0.05, z - 0.5), P(15.38, D + 0.05, z + 0.5), P(15.38, 4.6, z + 0.5), P(15.38, 4.6, z - 0.5)], [-1, 0, 0]);
      face(m, "glass", [P(15.36, 3.6, z - 0.38), P(15.36, 3.6, z + 0.38), P(15.36, 4.4, z + 0.38), P(15.36, 4.4, z - 0.38)], [-1, 0, 0]);
    }
  });
  // the green stairs up through the canopy, white stringers
  m.scope("stairs", () => {
    for (const side of [1, -1]) {
      const z = side * 1.35;
      for (let k = 0; k < 7; k++) block(m, "green", 13.1 + k * 0.28, 13.42 + k * 0.28, z - 0.4, z + 0.4, D + 0.2 + k * 0.3, D + 0.27 + k * 0.3);
      m.slab("white", [P(12.9, D + 0.05, z + side * 0.42), P(13.3, D + 0.05, z + side * 0.42), P(15.3, D + 2.2, z + side * 0.42), P(14.9, D + 2.2, z + side * 0.42)], [0, 0, side * 0.05]);
    }
  });
  m.scope("canopy", () => {
    roofShell(m, "roof", "white", "seam", [[7.3, 2.62, 4.93, 5.2], [10, 3, 4.94, 5.27], [14, 3.28, 4.95, 5.3], [18.6, 3.4, 4.88, 5.25]], 0.09, steps(8.3, 16.6, 8), "seam");
    block(m, "seam", 10, 14.8, -0.3, 0.3, 5.15, 5.36);
    // the liferafts' white chests under the awning's end
    for (const z of [-1.55, 0.05]) block(m, "white", 16.8, 18.05, z, z + 1.5, 5.05, 5.72);
  });
  m.scope("posts", () => {
    for (const u of [7.5, 10.55, 14.6, 18.35, 21.3, 25, 28.8]) for (const side of [1, -1]) m.rod("white", P(u, hull.deck(u) - 0.02, side * (hull.plan(u) - 0.16)), P(u, 4.88, side * (hull.plan(u) - 0.16)), 0.045, 5, false);
  });
  // the glazed screen across the after deck, its brown door in the middle
  m.scope("screen", () => {
    const y0 = hull.deck(8) - 0.02;
    for (const z of [-2.3, -1.45, -0.6, 0.6, 1.45, 2.3]) block(m, "white", 7.95, 8.05, z - 0.05, z + 0.05, y0, 4.98, false);
    for (const side of [1, -1]) {
      for (const [a, b] of [[0.65, 1.4], [1.5, 2.25]] as const) {
        const [p, q] = side > 0 ? [a, b] : [-b, -a];
        block(m, "white", 7.97, 8.03, p, q, y0, y0 + 0.35);
        block(m, "glass", 7.98, 8.02, p, q, y0 + 0.35, 3.85, false);
        block(m, "white", 7.96, 8.04, p, q, 3.85, 3.95);
        block(m, "glass", 7.98, 8.02, p, q, 3.95, 4.98, false);
      }
    }
    block(m, "spar", 7.96, 8.04, -0.55, 0.55, y0, 4.98, false);
    for (const dir of [1, -1]) for (const z of [-0.26, 0.26]) face(m, "glass", [P(8 + dir * 0.055, 3.75, z - 0.2), P(8 + dir * 0.055, 3.75, z + 0.2), P(8 + dir * 0.055, 4.7, z + 0.2), P(8 + dir * 0.055, 4.7, z - 0.2)], [dir, 0, 0]);
  });
  m.scope("seats", () => {
    for (const u of [17.3, 19.45, 21.35, 23.2, 25, 26.85, 28.6]) for (const side of [1, -1]) {
      chair(m, u - 0.5, hull.deck(u), side * 2.55, -1);
      chair(m, u + 0.5, hull.deck(u), side * 2.55, 1);
      block(m, "white", u - 0.2, u + 0.2, side * 2.55 - 0.3, side * 2.55 + 0.3, hull.deck(u) + 0.66, hull.deck(u) + 0.71);
    }
    for (const u of [9.2, 10.8, 12.2]) for (const z of [-1.7, 1.7]) {
      chair(m, u - 0.35, hull.deck(u), z, -1);
      chair(m, u + 0.35, hull.deck(u), z, 1);
    }
  });
}

// --- the sun deck, its awning and the wheelhouse ----------------------------------------------

function drawSunDeck(m: MeshBuilder): void {
  m.scope("deck", () => {
    const ring = plan([[45.45, 3.42], [18.4, 3.42]]);
    m.prism("white", ring, 4.7, SUN, false);
    m.cap("wood", ring, SUN);
    m.cap("white", ring, 4.7, false);
    // its green edge over the paddle boxes
    for (const side of [1, -1]) face(m, "green", [P(33.4, BOX, side * 3.45), P(45.2, BOX, side * 3.45), P(45.2, SUN - 0.02, side * 3.45), P(33.4, SUN - 0.02, side * 3.45)], [0, 0, side]);
  });
  m.scope("railing", () => {
    for (const side of [1, -1]) {
      const z = side * 3.3;
      for (const f of [0.35, 0.68]) m.rod("white", P(18.55, SUN + f, z), P(45.1, SUN + f, z), 0.02, 3, false);
      m.rod("teak", P(18.5, SUN + 1.09, z), P(45.15, SUN + 1.09, z), 0.035, 3, false);
      for (let k = 0; k < 18; k++) {
        const u = 18.55 + ((k + 0.5) * 26.55) / 18;
        m.rod("white", P(u, SUN - 0.02, z), P(u, SUN + 1.05, z), 0.028, 3, false);
      }
      railing(m, [[45.12, SUN, z], [45.35, SUN, side * 2.6], [45.35, SUN, side * 1.7]], 0.8);
      railing(m, [[18.5, SUN, z], [18.5, SUN, side * 1.8]], 0.8);
    }
  });
  m.scope("awning", () => {
    roofShell(m, "awning", "awning", "white", [[18.5, 3.42, 6.78, 7.27], [41.6, 3.42, 6.72, 7.24], [43.75, 3.36, 6.6, 6.98]], 0.05, steps(20.7, 39.1, 8), "shade");
    for (const side of [1, -1]) {
      for (const u of steps(18.6, 43.5, 13)) m.rod("white", P(u, SUN - 0.02, side * 3.36), P(u, 6.68, side * 3.36), 0.035, 4, false);
    }
    for (const z of [-1.7, 0, 1.7]) m.rod("white", P(18.6, SUN - 0.02, z), P(18.6, 7.2 - Math.abs(z) * 0.1, z), 0.035, 4, false);
    m.rod("white", P(18.6, 7.2, 0), P(18.6, 7.9, 0), 0.03, 4);
  });
  // tables across the deck, benches both sides of each
  m.scope("benches", () => {
    for (const u of steps(20, 38, 10)) {
      for (const [z0, z1] of [[0.55, 2.9], [-2.9, -0.55]] as const) {
        block(m, "teak", u - 0.68, u - 0.4, z0, z1, SUN + 0.36, SUN + 0.44);
        block(m, "teak", u + 0.4, u + 0.68, z0, z1, SUN + 0.36, SUN + 0.44);
        block(m, "teak", u - 0.74, u - 0.68, z0, z1, SUN + 0.36, SUN + 0.88);
        block(m, "teak", u + 0.68, u + 0.74, z0, z1, SUN + 0.36, SUN + 0.88);
        block(m, "spar", u - 0.28, u + 0.28, z0, z1, SUN + 0.7, SUN + 0.75);
      }
    }
  });
  m.scope("cowls", () => {
    for (const z of [-1.3, 1.3]) {
      m.prism("white", ngon(8, 0.15, 0, 41.25 - L / 2, z), 6.9, 7.4, false);
      m.rod("white", P(41, 7.45, z), P(41.5, 7.55, z), 0.23, 8);
      m.rod("red", P(41.5, 7.55, z), P(41.53, 7.556, z), 0.19, 8);
    }
  });
}

function drawWheelhouse(m: MeshBuilder): void {
  const ring = plan([[45.65, 0.8], [44.6, 1.5], [43.1, 1.5]]);
  m.scope("walls", () => {
    m.prism("white", ring, SUN - 0.02, 5.76, false);
    m.prism("wood", ring, 5.76, 6.62, false);
    // the plain brown after wall and doors
    face(m, "wood", [P(43.085, SUN + 0.02, -1.48), P(43.085, SUN + 0.02, 1.48), P(43.085, 5.76, 1.48), P(43.085, 5.76, -1.48)], [-1, 0, 0]);
    for (const side of [1, -1]) face(m, "wood", [P(43.15, SUN + 0.02, side * 1.515), P(43.85, SUN + 0.02, side * 1.515), P(43.85, 5.77, side * 1.515), P(43.15, 5.77, side * 1.515)], [0, 0, side]);
  });
  m.scope("windows", () => {
    const pane = (a: P2, b: P2, f0: number, f1: number): void => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nu = -(b[1] - a[1]) / l;
      const nz = (b[0] - a[0]) / l;
      const at = (f: number, y: number): Vec3 => P(a[0] + (b[0] - a[0]) * f + nu * 0.025, y, a[1] + (b[1] - a[1]) * f + nz * 0.025);
      face(m, "glass", [at(f0, 5.86), at(f1, 5.86), at(f1, 6.46), at(f0, 6.46)], [nu, 0, nz]);
    };
    // from the starboard quarter round the front to the port quarter
    const w: readonly P2[] = [[43.1, 1.5], [44.6, 1.5], [45.65, 0.8], [45.65, -0.8], [44.6, -1.5], [43.1, -1.5]];
    pane(w[0]!, w[1]!, 0.1, 0.42);
    pane(w[0]!, w[1]!, 0.56, 0.94);
    pane(w[1]!, w[2]!, 0.08, 0.92);
    pane(w[2]!, w[3]!, 0.05, 0.47);
    pane(w[2]!, w[3]!, 0.53, 0.95);
    pane(w[3]!, w[4]!, 0.08, 0.92);
    pane(w[4]!, w[5]!, 0.06, 0.44);
    pane(w[4]!, w[5]!, 0.58, 0.9);
    pane([43.1, -1.5], [43.1, 1.5], 0.1, 0.4);
    pane([43.1, -1.5], [43.1, 1.5], 0.6, 0.9);
  });
  m.scope("roof", () => {
    const eaves = plan([[45.95, 0.92], [44.72, 1.72], [42.95, 1.72]]);
    m.prism("seam", eaves, 6.62, 6.7, false);
    m.cap("white", eaves, 6.62, false);
    m.loft("roof", eaves, 6.7, plan([[45.2, 0.4], [44.4, 0.7], [43.2, 0.7]]), 6.82);
  });
}

// --- masts, boat, deck gear and railings ------------------------------------------------------

function drawRigging(m: MeshBuilder): void {
  m.scope("funnel mast", () => {
    m.rod("spar", P(50.36, 4.9, 0), P(50, 9.7, 0), 0.13, 8);
    m.rod("spar", P(50.62, 4.9, 0), P(50.22, 8.3, 0), 0.07, 6);
    m.prism("black", ngon(8, 0.17, 0, 50.05 - L / 2, 0), 9.3, 9.42);
    m.rod("rope", P(50, 9.5, 0), P(41.55, 9.95, 0), 0.025, 3, false);
    for (const z of [-1.5, 1.5]) {
      m.rod("rope", P(50, 9.55, 0), P(56.6, 4.9, z), 0.02, 3, false);
      m.rod("rope", P(50, 9.4, 0), P(48.4, 4.85, z * 1.4), 0.02, 3, false);
    }
  });
  m.scope("foremast", () => {
    m.rod("spar", P(63.62, 2.75, 0), P(63.3, 6.65, 0), 0.075, 6);
    m.rod("white", P(63.36, 5.85, -0.85), P(63.36, 5.85, 0.85), 0.035, 4);
    m.rod("black", P(63.5, 5.95, 0), P(63.66, 5.95, 0), 0.13, 6);
    for (const z of [-0.8, 0.8]) m.rod("rope", P(63.36, 5.85, z), P(63.9, 2.8, z), 0.018, 3, false);
  });
  m.scope("staffs", () => {
    m.rod("spar", P(68.42, 2.7, 0), P(68.37, 5.7, 0), 0.04, 5);
    m.rod("wood", P(0.75, 2.9, 0), P(-0.1, 7.1, 0), 0.05, 5);
  });
}

/** The starboard side's rowing boat, hung outboard in its davits, and the boarding steps abaft the box. */
function drawBoat(m: MeshBuilder): void {
  m.scope("boat", () => {
    const sec = (hw: number, y0: number, y1: number): Ring => [[4.35 - hw, y1], [4.35 - hw * 0.8, (y0 + y1) / 2], [4.35, y0], [4.35 + hw * 0.8, (y0 + y1) / 2], [4.35 + hw, y1]];
    const st: ReadonlyArray<readonly [number, number, number, number]> = [[23.5, 0.42, 2.6, 3.14], [24.5, 0.72, 2.2, 3.05], [26.5, 0.76, 2.12, 3.02], [27.8, 0.5, 2.28, 3.1], [28.5, 0.06, 2.8, 3.22]];
    for (let i = 0; i + 1 < st.length; i++) {
      const a = st[i]!;
      const b = st[i + 1]!;
      m.sweep("white", "x", sec(a[1], a[2], a[3]), a[0] - L / 2, sec(b[1], b[2], b[3]), b[0] - L / 2, false);
      face(m, "paint", [P(a[0], a[3] + 0.02, 4.35 - a[1]), P(b[0], b[3] + 0.02, 4.35 - b[1]), P(b[0], b[3] + 0.02, 4.35 + b[1]), P(a[0], a[3] + 0.02, 4.35 + a[1])], [0, 1, 0]);
    }
    face(m, "white", sec(0.42, 2.6, 3.14).map((p) => P(23.5, p[1], p[0])), [-1, 0, 0]);
  });
  m.scope("davits", () => {
    for (const u of [24.3, 27.9]) {
      const arm: readonly P2[] = [[1.5, 3.56], [3.6, 3.62], [4.15, 3.75], [4.38, 4.05], [4.36, 4.38]];
      for (let i = 0; i + 1 < arm.length; i++) m.rod("white", P(u, arm[i]![0], arm[i]![1]), P(u, arm[i + 1]![0], arm[i + 1]![1]), 0.055, 5);
      m.rod("rope", P(u, 4.36, 4.36), P(u, 3.05, 4.36), 0.025, 3, false);
    }
  });
}

function drawDeckGear(m: MeshBuilder, hull: HullGeometry): void {
  // the main deck's railings, the after one carried round the stern
  m.scope("main deck railings", () => {
    const edge = (us: readonly number[], side: number): P3[] => us.map((u): P3 => [u, hull.deck(u), side * (hull.plan(u) - 0.14)]);
    const aft = [29.7, 25, 20, 16, 12.4, 9.9, 7.5, 5.7, 4, 2.2, 1.1, 0.45];
    for (const side of [1, -1]) {
      railing(m, edge([45.6, 49, 52, 54, 56, 58, 60, 62.4], side), 1.35);
      railing(m, edge(aft, side), 1.35);
    }
    const y = hull.deck(0.3);
    const z = hull.plan(0.45) - 0.14;
    railing(m, [[0.45, y, z], [0.18, y, 0], [0.45, y, -z]], 0.8);
    const zf = hull.plan(62.4) - 0.14;
    railing(m, [[62.4, hull.deck(62.4), zf], [62.4, hull.deck(62.4), 0.9]], 1);
    railing(m, [[62.4, hull.deck(62.4), -zf], [62.4, hull.deck(62.4), -0.9]], 1);
  });
  m.scope("windlass", () => {
    const y = hull.deck(64) + 0.02;
    block(m, "green", 64, 64.75, -0.3, 0.3, y, y + 0.4);
    m.rod("green", P(64.4, y + 0.52, -0.62), P(64.4, y + 0.52, 0.62), 0.2, 8);
    m.rod("black", P(64.7, y + 0.04, 0.3), P(67.4, y + 0.06, 0.32), 0.035, 4, false);
    m.rod("black", P(64.7, y + 0.04, -0.3), P(67.4, y + 0.06, -0.32), 0.035, 4, false);
  });
  // the bell in its white stand
  m.scope("bell", () => {
    const y = hull.deck(63) + 0.02;
    for (const z of [-0.26, 0.26]) m.rod("white", P(63, y, z), P(63, y + 1.45, z), 0.05, 5);
    m.rod("white", P(63, y + 1.45, -0.3), P(63, y + 1.45, 0.3), 0.045, 5);
    m.cap("brass", ngon(8, 0.18, 0, 63 - L / 2, 0), y + 1.05, false);
    m.loft("brass", ngon(8, 0.18, 0, 63 - L / 2, 0), y + 1.05, ngon(8, 0.08, 0, 63 - L / 2, 0), y + 1.38);
  });
  m.scope("after deck", () => {
    const y = hull.deck(3) + 0.02;
    block(m, "green", 2.7, 4.3, -0.75, 0.75, y, y + 0.75);
    block(m, "wood", 2.65, 4.35, -0.8, 0.8, y + 0.75, y + 0.8);
    for (const z of [-0.6, 0.6]) m.prism("black", ngon(8, 0.1, 0, 1.7 - L / 2, z), y - 0.02, y + 0.42);
  });
  m.scope("lifebuoys", () => {
    for (const side of [1, -1]) {
      lifebuoy(m, 42.4, SUN + 0.55, side * 3.36, side);
      lifebuoy(m, 22.6, SUN + 0.55, side * 3.36, side);
      lifebuoy(m, 3.1, hull.deck(3.1) + 0.5, side * (hull.plan(3.1) - 0.06), side);
    }
  });
}

// --- the builds --------------------------------------------------------------------------------

export function shipElbePaddle(): MeshBuilder {
  const m = worldShip(elbePaddleSpec());
  const hull = hullGeometry(HULL);
  m.scope("hull detail", () => drawHullDetail(m, hull));
  for (const side of [1, -1]) {
    m.scope(`paddle box ${side > 0 ? "S" : "P"}`, () => {
      drawPaddleBox(m, side);
      drawBoxTop(m, side);
    });
  }
  m.scope("forward saloon", () => drawForeSaloon(m, hull));
  m.scope("after saloon", () => drawAfterSaloon(m, hull));
  m.scope("sun deck", () => drawSunDeck(m));
  m.scope("wheelhouse", () => drawWheelhouse(m));
  m.scope("rigging", () => drawRigging(m));
  m.scope("boat and davits", () => drawBoat(m));
  m.scope("deck gear", () => drawDeckGear(m, hull));
  return m;
}

/** The distant model's blocks: the saloons in one, the paddle boxes, the awning and the funnel. */
export function shipElbePaddleLod(): MeshBuilder {
  const far: ShipSpec = {
    ...elbePaddleSpec(),
    items: [
      { k: "box", u: [8, 60], z: [-2.75, 2.75], y: [D - 0.1, 4.9], mat: "house" },
      ...[1, -1].map((side): Item => ({ k: "box", u: [33.4, 44.4], z: side > 0 ? [2.5, OUT] : [-OUT, -2.5], y: [1.9, BOX], mat: "house" })),
      { k: "box", u: [18.5, 43.7], z: [-3.4, 3.4], y: [6.7, 7.1], mat: "awning" },
      { k: "box", u: [39.8, 41.6], z: [-0.8, 0.8], y: [SUN, FUNNEL[1]], mat: "funnel" },
    ],
  };
  return shipLod(far);
}
