// The Karosa SM 11's and the LiAZ-677's curved ends and sides (docs/models/recognisable-buses.md,
// busFace.ts), measured on the photographs in assets/karosa-sm11/ and assets/liaz-677/.
// Heights are metres above the road, d metres back from the tip, lat metres off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { stalkMirrors, type BusFace } from "./busFace.ts";
import { roofBox, type CityCtx } from "./cityBuses.ts";
import { sidePoint, sideSlab } from "./busKit.ts";
import { block } from "./vehicleParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { Band, WorldBusSpec } from "./worldBusKit.ts";

// ---------------------------------------------------------------------------
// the toolkit

const ring = (r: number, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** How far round the end a point is, metres along its skin from the centre line (signed): flat across, then round a corner `r` wide and `depth` deep. */
const around = (q: NoseQuery, r: number, depth: number): number => {
  const au = Math.abs(q.u);
  const w = au <= 1 ? Math.abs(q.lat) : q.hw - r + (au - 1) * (Math.PI / 2) * Math.hypot(r, depth) * Math.SQRT1_2;
  return q.u < 0 ? -w : w;
};

/** A strip on the skin along points [u, y], `w` high, in pieces that follow the curve. */
function band(m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], w: number, proud: number): void {
  const at = (u: number, y: number, out: number): Vec3 => {
    const [p, v] = [n.at(u, y).p, n.normal(u, y)];
    return [p[0] + v[0] * out, p[1] + v[1] * out, p[2] + v[2] * out];
  };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[ua, ya], [ub, yb]] = [pts[i]!, pts[i + 1]!];
    const v = n.normal((ua + ub) / 2, (ya + yb) / 2);
    const h = w / 2;
    // a flat front and the edges down to the skin above and below it
    const q = (y: number, out: number): [Vec3, Vec3] => [at(ua, ya + y, out), at(ub, yb + y, out)];
    const rows = [q(-h, -0.004), q(-h, proud), q(h, proud), q(h, -0.004)];
    [-1, 0, 1].forEach((up, k) => {
      const [a, b] = [rows[k]!, rows[k + 1]!];
      m.facets(mat, [a[0], a[1], b[1], a[0], b[1], b[0]], up === 0 ? v : [v[0] * 0.05, up, v[2] * 0.05]);
    });
  }
  for (const [i, j] of [[0, 1], [pts.length - 1, pts.length - 2]] as const) {
    const [u, y] = pts[i]!;
    const [p, q] = [n.at(u, y).p, n.at(pts[j]![0], y).p];
    m.facets(mat, [at(u, y - w / 2, -0.004), at(u, y - w / 2, proud), at(u, y + w / 2, proud), at(u, y - w / 2, -0.004), at(u, y + w / 2, proud), at(u, y + w / 2, -0.004)], [p[0] - q[0], 0, p[2] - q[2]]);
  }
}

/** The skin's own columns on both ends (`cols` [2, 4, 1, 1]), by |u|. */
const COLS = [0, 0.5, 1, 1.25, 1.5, 1.75, 2];

/** The point at (u, y) on the skin as it is drawn, flat between its rows and columns, `out` off it. */
function onSkin(n: CabNose, u: number, y: number, out: number): Vec3 {
  const au = Math.min(1.9999, Math.abs(u)), sg = u < 0 ? -1 : 1;
  const i = COLS.findIndex((v, k) => k > 0 && au <= v);
  const rows = n.s.rows;
  const j = Math.max(1, rows.findIndex((v) => y <= v));
  const [ua, ub, ya, yb] = [COLS[i - 1]!, COLS[i]!, rows[j - 1]!, rows[j]!];
  const [s, t] = [(au - ua) / (ub - ua), (y - ya) / (yb - ya)];
  const [p, q, r, w] = [n.at(sg * ua, ya).p, n.at(sg * ub, ya).p, n.at(sg * ua, yb).p, n.at(sg * ub, yb).p];
  const v = n.normal(u, y);
  return [0, 1, 2].map((k) => (p[k]! * (1 - s) + q[k]! * s) * (1 - t) + (r[k]! * (1 - s) + w[k]! * s) * t + v[k]! * out) as Vec3;
}

interface Pane { w0: number; w1: number; head?: number; y: readonly [number, number]; ri: number; ro: number }

/**
 * A pane `mat` laid on the skin in its rubber, `w` wide, measured round the end: from w0 to w1 on side
 * `s` (its outer edge at `head` at the top), rounded by `ri` at its inner and `ro` at its outer corners.
 */
function pane(m: MeshBuilder, n: CabNose, mat: string, s: 1 | -1, c: { r: number; depth: number }, p: Pane, w = 0.03): void {
  const edge = (y: number): number => p.w1 + ((p.head ?? p.w1) - p.w1) * ((y - p.y[0]) / (p.y[1] - p.y[0]));
  const A = (Math.PI / 2) * Math.hypot(c.r, c.depth) * Math.SQRT1_2;
  const flat = (y: number): number => Math.abs(n.at(2, y).lat) - c.r;
  const uOf = (x: number, y: number): number => { const a = Math.abs(x), f = flat(y); return Math.sign(x) * s * (a <= f ? a / f : 1 + (a - f) / A); };
  const wOf = (u: number, y: number): number => (u <= 1 ? u * flat(y) : flat(y) + (u - 1) * A);
  // the inner and the outer outline, point by point: round each corner, and where the skin's columns cross the foot and the head
  const pts: Array<[Pt, Pt]> = [];
  const corners = [[0, 0, 180, 2], [1, 0, 270, 3], [1, 1, 0, 3], [0, 1, 90, 2]] as const;
  const cross = [...COLS.slice(1).flatMap((u) => [u, -u]), 0];
  for (const [out, top, a0, k] of corners) {
    const r = out ? p.ro : p.ri;
    const cy = top ? p.y[1] - r : p.y[0] + r;
    for (let j = 0; j <= k; j++) {
      const a = ((a0 + (90 * j) / k) * Math.PI) / 180;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const y = cy + r * sa;
      const cx = out ? edge(y) - r : p.w0 + r;
      pts.push([[cx + (r - 0.008) * ca, cy + (r - 0.008) * sa], [cx + (r + w - 0.008) * ca, cy + (r + w - 0.008) * sa]]);
    }
    if (out !== top) continue;
    // along the foot outwards, along the head inwards
    const [yi, yo] = top ? [p.y[1] - 0.008, p.y[1] + w - 0.008] : [p.y[0] + 0.008, p.y[0] - w + 0.008];
    const run = cross.map((u) => Math.sign(u) * wOf(Math.abs(u), yi)).filter((x) => x > p.w0 + p.ri + 0.02 && x < edge(yi) - p.ro - 0.02).sort((x, z) => (top ? z - x : x - z));
    for (const x of run) pts.push([[x, yi], [x, yo]]);
  }
  const at = ([x, y]: Pt, out: number): Vec3 => onSkin(n, uOf(x, y), y, out);
  pts.forEach(([i0, o0], k) => {
    const [i1, o1] = pts[(k + 1) % pts.length]!;
    const [a, b, d, e] = [at(i0, 0.012), at(o0, -0.001), at(o1, -0.001), at(i1, 0.012)];
    m.facets("black", [a, b, d, a, d, e], n.normal(uOf((i0[0] + i1[0]) / 2, i0[1]), (i0[1] + i1[1]) / 2));
  });
  // the pane between its foot and its head, sewn from the centre line outwards
  const inner = pts.map(([i]) => i);
  const mid = (p.y[0] + p.y[1]) / 2;
  const [foot, head] = [inner.filter((q) => q[1] < mid), inner.filter((q) => q[1] > mid)].map((l) => l.sort((q, r) => q[0] - r[0] || Math.abs(q[1] - mid) - Math.abs(r[1] - mid))) as [Pt[], Pt[]];
  for (let i = 0, j = 0; i + 1 < foot.length || j + 1 < head.length;) {
    const low = j + 1 >= head.length || (i + 1 < foot.length && foot[i + 1]![0] <= head[j + 1]![0]);
    const t = low ? [foot[i]!, foot[i + 1]!, head[j]!] : [foot[i]!, head[j + 1]!, head[j]!];
    m.facets(mat, t.map((q) => at(q, 0.012)), n.normal(uOf((t[0]![0] + t[1]![0] + t[2]![0]) / 3, mid), mid));
    if (low) i++; else j++;
  }
}

/** Flat triangles [across, up] on a plate `proud` off the skin at (lat, y): lettering on a board. */
function board(m: MeshBuilder, n: CabNose, mat: string, tris: readonly Pt[], lat: number, y: number, proud: number): void {
  const f = n.frameAt(lat, y);
  m.facets(mat, tris.map(([a, b]): Vec3 => [0, 1, 2].map((i) => f.p[i]! + f.n[i]! * proud + f.t[i]! * a + f.b[i]! * b) as Vec3), f.n);
}

/** A straight stroke's two triangles. */
function stroke(a: Pt, b: Pt, w: number): Pt[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  const q: Pt[] = [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]];
  return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!];
}

/** The name on the LiAZ's boards in Cyrillic, its strokes in units of the letters' height, 2.9 long. */
const LIAZ_NAME: ReadonlyArray<readonly [Pt, Pt]> = [
  [[0, 0], [0.22, 1]], [[0.14, 0.94], [0.58, 0.94]], [[0.56, 1], [0.56, 0]],
  [[0.86, 0], [0.86, 0.7]], [[0.86, 0.06], [1.24, 0.64]], [[1.24, 0], [1.24, 0.7]],
  [[1.5, 0], [1.78, 1]], [[1.78, 1], [2.06, 0]], [[1.6, 0.32], [1.96, 0.32]],
  [[2.32, 0.94], [2.78, 0.94]], [[2.76, 1], [2.76, 0.5]], [[2.48, 0.52], [2.82, 0.52]], [[2.8, 0.55], [2.8, 0]], [[2.3, 0.06], [2.86, 0.06]],
];

/** u stations from -to to to across an end: the flat face in two pieces a side, the corners in four, the cab side to `to`. */
const stations = (to: number): number[] => {
  const half = [...[0.5, 1, 1.25, 1.5, 1.75, 2, 4].filter((u) => u < to - 1e-6), to];
  return [...half.map((u) => -u).reverse(), 0, ...half];
};

const level = (y: number, us: readonly number[]): Pt[] => us.map((u): Pt => [u, y]);

/** An upright or raking seam on the flat of a face, from a to b. */
function seam(n: CabNose, a: Pt, b: Pt, mat = "seam", w = 0.012, k = 3, proud = 0.006): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  const at = (t: number, s: number): Pt => [a[0] + (b[0] - a[0]) * t + s * ox, a[1] + (b[1] - a[1]) * t + s * oy];
  for (let i = 0; i < k; i++) {
    const [t0, t1] = [i / k, (i + 1) / k];
    n.decal(mat, [at(t0, -1), at(t1, -1), at(t1, 1), at(t0, -1), at(t1, 1), at(t0, 1)], proud);
  }
}

/** Lettering on a face about `lat`, its foot at y. */
function text(n: CabNose, mat: string, t: string, lat: number, y: number, h: number, proud: number): void {
  const [w, gap] = [h * 0.58, h * 0.2];
  n.decal(mat, strokeText(t, lat - strokeWidth(t, w, gap) / 2, y, h, w, gap, false, h * 0.17), proud);
}

/** A straight closed bar on a face from a to b (a wiper's arm or blade, a handle). */
function bar(n: CabNose, mat: string, a: Pt, b: Pt, w: number, proud: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [hx, hy] = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
  const [ox, oy] = [(-hy / l) * w, (hx / l) * w];
  n.plate(mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [[-hx - ox, -hy - oy], [hx - ox, hy - oy], [hx + ox, hy + oy], [-hx + ox, -hy + oy]], proud, 0.014);
}

/** A round lamp in a chrome rim, flat on the frame at `at`. */
function round(n: CabNose, lens: string, lat: number, y: number, r: number, proud: number, at = { lat, y }): void {
  n.plate("chrome", lat, y, ring(r, 10), proud, 0.05, at);
  n.plate(lens, lat, y, ring(r * 0.8, 8), proud + 0.008, 0.012, at);
}

/** A side strip over metre runs `us` from the nose on side `sd`. */
function strips(c: CityCtx, sd: number, us: ReadonlyArray<readonly [number, number]>, y0: number, y1: number, mat: string, proud = 0.012): void {
  for (const [a, b] of us) c.d.fit("strips", c.x((a + b) / 2), () => sideSlab(c.m(), mat, c.frame, sd, c.x(b), c.x(a), y0, y1, proud));
}

/** The runs of 0..length on side `sd` between the doorways (on the right) and, below the arches' tops, the wheel arches. */
function clear(s: WorldBusSpec, sd: number, u0: number, u1: number, arches: boolean): Array<[number, number]> {
  const cuts: Array<[number, number]> = [
    ...(sd > 0 ? s.doors.map(([a, b]): [number, number] => [a - 0.02, b + 0.02]) : []),
    ...(arches ? s.axles.map((a): [number, number] => [a.at - s.wheelRadius - 0.19, a.at + s.wheelRadius + 0.19]) : []),
  ].sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  let at = u0;
  for (const [a, b] of [...cuts, [u1, u1] as [number, number]]) {
    if (a - at > 0.06) out.push([at, Math.min(a, u1)]);
    at = Math.max(at, b);
  }
  return out;
}

/** A vent's rail and its middle bar across a side window over metres a..b from the nose. */
function vent(c: CityCtx, sd: number, a: number, b: number, y: number, top: number): void {
  c.d.fit("vents", c.x((a + b) / 2), () => {
    sideSlab(c.m(), "frameSilver", c.frame, sd, c.x(b), c.x(a), y, y + 0.03, 0.03);
    const xm = c.x((a + b) / 2);
    sideSlab(c.m(), "frameSilver", c.frame, sd, xm - 0.013, xm + 0.013, y + 0.02, top, 0.028);
  });
}

/** Roof hatches in the roof's colour, `half` wide each way, about each u. */
function hatches(c: CityCtx, s: WorldBusSpec, us: readonly number[], len: number, half: number, rise: number): void {
  for (const u of us) {
    const [x0, x1] = [c.x(u + len / 2), c.x(u - len / 2)];
    roofBox(c, "roof hatches", x0, x1, -half, half, s.height + rise, "body", s.height - 0.05);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "seam", x0 + 0.05, x1 - 0.05, s.height - 0.04, s.height + 0.012, -half - 0.012, half + 0.012));
  }
}

/** Closes the slits between the upright door leaves and the side that leans in behind them. */
function jambs(c: CityCtx, s: WorldBusSpec): void {
  const d = s.door!;
  for (const [u0, u1] of s.doors) {
    const [x0, x1] = [c.x(u1) + 0.032, c.x(u0) - 0.052];
    c.d.fit("door jambs", (x0 + x1) / 2, () => {
      const at = [c.hw - 0.075, c.hw + 0.005] as const;
      for (const x of [x0, x1 - 0.026]) block(c.m(), "black", x, x + 0.026, d.top - 0.95, d.top - 0.002, ...at);
      block(c.m(), "black", x0 + 0.026, x1 - 0.026, d.top - 0.028, d.top - 0.002, ...at);
    });
  }
}

// ---------------------------------------------------------------------------
// Karosa SM 11: both ends one shape, two deep panes round the corners under a blind box

/** The side's paint edges: the lower red's top, the red band, the moulding under the windows. */
export const SM11_PAINT = { low: 0.9, band: [1.27, 1.62], sill: 1.65 } as const;
export const SM11_EAVE = 2.52;
/** The k-th corner of the section's round roof edge (cityBuses.ts), where the ends' rows fall too. */
const bend = (eave: number, crown: number, k: number): number => eave + (crown - 0.03 - eave) * Math.sin((k * Math.PI) / 10);

const SM_CORNER = { r: 0.4, depth: 0.34 };

/** The bulging housing of a lamp pair: the skin swollen out from a sharp upper edge, dying away round the corner. */
function lampHousing(m: MeshBuilder, n: CabNose, s: number): void {
  const us = [n.uAt(0.66, 0.8), n.uAt(0.685, 0.8), 1, 1.25, 1.5, 1.72, 1.9];
  const k = [-0.004, 1, 1, 1, 0.95, 0.6, -0.004];
  const ys: Array<readonly [number, number]> = [[0.585, -0.004], [0.6, 0.05], [0.96, 0.062], [1.03, -0.004]];
  const at = (i: number, j: number): Vec3 => {
    const [u, y] = [s * us[i]!, ys[j]![0]];
    const [p, v] = [n.at(u, y).p, n.normal(u, y)];
    const out = k[i]! < 0 || ys[j]![1] < 0 ? -0.004 : k[i]! * ys[j]![1];
    // forward rather than outward, inside the body's width
    const f: Vec3 = [Math.sign(v[0]) * 0.94, 0, v[2] * 0.34];
    return [p[0] + f[0] * out, p[1], p[2] + f[2] * out];
  };
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const v = n.normal(s * ((us[i]! + us[i + 1]!) / 2), 0.8);
    const o: Vec3 = j === 1 ? (i === 0 ? [v[0] * 0.2, 0, s * Math.sign(v[0])] : v) : [v[0], j === 0 ? -1 : 0.9, v[2]];
    m.facets("body", [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1)], o);
  }
}

/** The red bumper standing out of the skin all round the end, flat-topped, its ends closed. */
function smBumper(m: MeshBuilder, n: CabNose): void {
  const us = [-2.6, -2, -1.75, -1.5, -1.25, -1, 0, 1, 1.25, 1.5, 1.75, 2, 2.6];
  const prof: Pt[] = [[0.37, -0.01], [0.37, 0.06], [0.42, 0.085], [0.58, 0.085], [0.605, 0.07], [0.605, -0.01]];
  const at = (u: number, j: number): Vec3 => {
    const [y, out] = prof[j]!;
    const [p, v] = [n.at(u, y).p, n.normal(u, y)];
    const l = Math.hypot(v[0], v[2]) || 1;
    const z = p[2] + (v[2] / l) * out;
    return [p[0] + (v[0] / l) * out, y, Math.max(-1.268, Math.min(1.268, z))];
  };
  const up = [-1, -0.3, 0, 0.4, 1];
  for (let i = 0; i + 1 < us.length; i++) {
    const v = n.normal((us[i]! + us[i + 1]!) / 2, 0.5);
    for (let j = 0; j + 1 < prof.length; j++) {
      const k = Math.abs(up[j]!) === 1 ? 0 : 1;
      m.facets("red", [at(us[i]!, j), at(us[i + 1]!, j), at(us[i + 1]!, j + 1), at(us[i]!, j), at(us[i + 1]!, j + 1), at(us[i]!, j + 1)], [v[0] * k, up[j]!, v[2] * k]);
    }
  }
  for (const e of [us[0]!, us[us.length - 1]!]) {
    const r = prof.map((_, j) => at(e, j));
    m.facets("red", r.slice(1, -1).flatMap((p, j) => [r[0]!, p, r[j + 2]!]), [-Math.sign(n.at(0, 0.5).p[0] - n.at(e, 0.5).p[0]), 0, 0]);
  }
}

const SM_PANE = { w0: 0.055, w1: 1.27, head: 1.17, y: [1.6, 2.52] as const, ri: 0.07, ro: 0.17 };

/** What both ends share: the shape, the split panes, the blind box between two lids, the moulding, the bumper. */
function smEnd(front: boolean): BusFace {
  const C = SM_CORNER;
  const lid = { w0: 0.6, w1: 1.0, head: 0.9, y: [2.642, 2.788] as const, ri: 0.04, ro: 0.07 };
  return {
    bands: [[0.35, 0.605, "red"], [0.605, 2.9, "body"]], roof: "body",
    face: {
      dJoin: 1.05, joinBack: [[0.35, 0.47], [SM11_EAVE, 0.47], [bend(SM11_EAVE, 2.9, 1), 0.53], [2.9, 1.05]], dSide: 1.05,
      profile: [[0.35, 0.085], [1.5, 0.085], [SM11_EAVE, 0.16], [bend(SM11_EAVE, 2.9, 3), 0.21], [bend(SM11_EAVE, 2.9, 4), 0.3], [2.9, 0.7]],
      corner: [[0.35, C.r], [2.9, C.r]], cornerDepth: [[0.35, 0.29], [1.5, 0.29], [2.55, 0.24], [2.9, 0.22]],
      bulge: 0.045, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: 2.9,
      rows: [0.605, 1.5],
      panes: [], layers: [],
      fittings: (m, n) => {
        m.scope("moulding", () => band(m, n, "chrome", level(1.475, stations(4)), 0.028, 0.012));
        m.scope("bumper", () => smBumper(m, n));
        for (const s of [-1, 1]) m.scope("lamp housing", () => lampHousing(m, n, s));
        for (const s of [-1, 1] as const) m.scope("pane", () => { pane(m, n, "glass", s, C, SM_PANE); pane(m, n, "body", s, C, lid, 0.014); });
        m.scope("blind", () => {
          n.plate("black", 0, 2.7, [[-0.54, -0.07], [-0.5, -0.105], [0.5, -0.105], [0.54, -0.07], [0.52, 0.075], [0.48, 0.105], [-0.48, 0.105], [-0.52, 0.075]], 0.004, 0.06);
          n.plate("blind", front ? 0.05 : -0.05, 2.705, box(0.5, 0.15), 0.012, 0.03); text(n, "black", "166", (front ? 0.05 : -0.05) - 0.12, 2.65, 0.11, 0.017);
        });
        for (const s of [-1, 1]) {
          const at = { lat: s * 0.96, y: 0.81 };
          m.scope("lamps", () => {
            const [outer, inner] = front ? ["lampHead", "lampHead"] : ["lampRed", "lampHead"];
            round(n, inner, s * 0.835, 0.81, 0.108, 0.075, at);
            round(n, outer, s * 1.075, 0.81, 0.108, 0.075, at);
          });
          // the amber indicators on the corners, under the moulding
          m.scope("indicator", () => {
            const p = n.at(s * 1.8, 1.4), v = n.normal(s * 1.8, 1.4);
            const x = p.p[0], z = Math.sign(p.p[2]);
            block(m, "lampAmber", Math.min(x, x - Math.sign(v[0]) * 0.2), Math.max(x, x - Math.sign(v[0]) * 0.2), 1.365, 1.43, z > 0 ? 1.2 : -1.278, z > 0 ? 1.278 : -1.2);
          });
          m.scope("overrider", () => n.plate("frame", s * 0.53, 0.5, box(0.07, 0.2), 0.115, 0.05));
          if (!front) m.scope("overrider", () => n.plate("frame", s * 0.99, 0.5, box(0.07, 0.17), 0.115, 0.08));
        }
      },
    },
  };
}

const smFront = smEnd(true);
const smRear = smEnd(false);

/** The front: the hood panel with the slatted chrome grille, the badge, two wipers, the number. */
export const SM11_FRONT: BusFace = {
  ...smFront,
  face: {
    ...smFront.face,
    fittings: (m, n) => {
      smFront.face.fittings!(m, n);
      m.scope("hood", () => { for (const s of [-1, 1]) seam(n, [s * 0.655, 0.61], [s * 0.655, 1.46], "seam", 0.012, 1); });
      m.scope("grille", () => {
        n.plate("chrome", 0, 0.8, [[-0.6, -0.14], [-0.57, -0.175], [0.57, -0.175], [0.6, -0.14], [0.6, 0.14], [0.57, 0.175], [-0.57, 0.175], [-0.6, 0.14]], 0.02, 0.05);
        n.plate("grille", 0, 0.8, box(1.13, 0.285), 0.028, 0.03);
        for (let i = 0; i < 6; i++) n.plate("chrome", 0, 0.8 - 0.1175 + i * 0.047, box(1.13, 0.02), 0.042, 0.02, { lat: 0, y: 0.8 });
        for (const l of [-0.2, 0.2]) n.plate("chrome", l, 0.8, box(0.012, 0.27), 0.046, 0.022, { lat: 0, y: 0.8 });
      });
      m.scope("badge", () => { n.plate("chrome", 0, 1.17, ring(0.04, 10), 0.03, 0.04); n.plate("chrome", 0, 1.17, box(0.13, 0.018), 0.022, 0.03); });
      m.scope("number", () => text(n, "seam", "7135", 0.9, 1.19, 0.12, 0.008));
      m.scope("plate", () => n.plate("plateYellow", 0, 0.505, box(0.44, 0.13), 0.093, 0.05));
      for (const l of [-0.3, 0.86]) m.scope("wiper", () => {
        // both arms lean towards the centre post of their own pane, the blades upright
        const s = l < 0 ? -1 : 1;
        const [foot, head]: [Pt, Pt] = s < 0 ? [[-0.62, 1.5], [-0.25, 1.84]] : [[0.66, 1.5], [0.32, 1.84]];
        bar(n, "black", foot, head, 0.014, 0.036);
        bar(n, "black", [head[0], 1.64], [head[0], 2.16], 0.011, 0.046);
      });
    },
  },
};

/** The tail: the same panes, the number and the plate under its chrome lamp, red and white lamp pairs. */
export const SM11_REAR: BusFace = {
  ...smRear,
  face: {
    ...smRear.face,
    fittings: (m, n) => {
      smRear.face.fittings!(m, n);
      // the crease that runs from housing to housing over the plate
      m.scope("crease", () => band(m, n, "body", level(1.0, [-0.66, 0, 0.66].map((l) => n.uAt(l, 1.0))), 0.055, 0.045));
      m.scope("number", () => text(n, "seam", "7135", 0.35, 1.19, 0.14, 0.008));
      m.scope("plate", () => { n.plate("plateYellow", -0.06, 0.8, [[-0.16, -0.12], [0.16, -0.12], [0.16, 0.04], [0.09, 0.11], [-0.09, 0.11], [-0.16, 0.04]], 0.02, 0.04); n.plate("chrome", -0.06, 0.965, box(0.38, 0.05), 0.075, 0.09); });
      for (const s of [-1, 1]) m.scope("reflector", () => { n.plate("chrome", s * 0.86, 0.5, ring(0.055, 8), 0.095, 0.03); n.plate("reflector", s * 0.86, 0.5, ring(0.042, 8), 0.102, 0.02); });
    },
  },
};

/** The sides' paint between the two ends: the lower red, the cream over it, the red band. */
export function sm11Bands(length: number): Band[] {
  const [a, b] = [0.46, length - 0.46];
  return [[a, b, 0.35, SM11_PAINT.low, "red"], [a, b, SM11_PAINT.band[0], SM11_PAINT.band[1], "red"]];
}

/** Karosa SM 11's sides and roof: the tinted roof lights over the windows, the mouldings, vents, the driver's and the last window on the left, hatches, box mirrors. */
export function sm11Extras(c: CityCtx, s: WorldBusSpec): void {
  const bay = s.pitch;
  const first = s.windows[0]![0];
  c.d.pane(-1, c.x(1.61), c.x(0.55), s.pane);
  c.d.pane(-1, c.x(10.45), c.x(first + 5 * bay + 0.05), s.pane);
  const lights = (sd: number, k: number): void => {
    const [x0, x1] = [c.x(first + (k + 1) * bay) + 0.07, c.x(first + k * bay) - 0.07];
    c.d.fit("roof lights", (x0 + x1) / 2, () => {
      sideSlab(c.m(), "glassLight", c.frame, sd, x0 + 0.01, x1 - 0.01, 2.605, 2.78, 0.016);
    });
  };
  for (let k = 0; k < 5; k++) lights(-1, k);
  for (const k of [0, 1, 3, 4]) lights(1, k);
  const vented: ReadonlyArray<readonly [number, readonly number[]]> = [[1, [0, 3]], [-1, [0, 2, 4]]];
  for (const [sd, ks] of vented) for (const k of ks) vent(c, sd, first + k * bay + 0.1, first + (k + 1) * bay - 0.1, 2.24, s.pane.glass[1] - 0.01);
  vent(c, -1, 0.6, 1.56, 2.24, s.pane.glass[1] - 0.01);
  for (const sd of [-1, 1]) {
    strips(c, sd, clear(s, sd, 0.5, s.length - 0.5, false), SM11_PAINT.sill, SM11_PAINT.sill + 0.03, "chrome", 0.016);
    strips(c, sd, clear(s, sd, 0.5, s.length - 0.5, true), SM11_PAINT.low - 0.012, SM11_PAINT.low + 0.014, "chrome", 0.014);
  }
  jambs(c, s);
  // the flaps' seams in the lower red, the fuel filler, the city's arms on the left
  const flapSeams: ReadonlyArray<readonly [number, readonly number[]]> = [[-1, [3.25, 4.4, 5.6, 6.75, 9.3]], [1, [3.1, 4.5]]];
  for (const [sd, us] of flapSeams) for (const u of us) {
    c.d.fit("flaps", c.x(u), () => sideSlab(c.m(), "seam", c.frame, sd, c.x(u) - 0.006, c.x(u) + 0.006, 0.36, SM11_PAINT.low - 0.015, 0.008));
  }
  c.d.fit("fuel filler", c.x(6.35), () => sideSlab(c.m(), "chrome", c.frame, -1, c.x(6.4), c.x(6.3), 0.6, 0.7, 0.014));
  for (const e of [1, -1]) c.d.endPaint(e, 0.35, 0.605, "red");
  hatches(c, s, [3.1, 7.3], 0.85, 0.5, 0.075);
  stalkMirrors(c, { back: 0.28, y: 2.32, head: 2.17, fwd: 0.25, w: 0.13, h: 0.26, mat: "hub" });
}

// ---------------------------------------------------------------------------
// LiAZ-677: raked split windscreen under a capped roof, mesh cheeks, a tail glazed round its corners

/** The side's paint edges: the lower maroon and its strip, the maroon band under the windows' moulding. */
export const LIAZ_PAINT = { low: 0.96, band: [1.41, 1.65], sill: 1.65 } as const;
export const LIAZ_EAVE = 2.76;

const LF = { r: 0.52, depth: 0.5 };
const LR = { r: 0.5, depth: 0.32 };

/** The front's mesh cheeks: from the corner in, their inner upper edge falling to the middle grille. */
const cheek = (s: 1 | -1): NoseLayer => ({
  mat: "mesh", name: "cheek", where: { y: [0.56, LIAZ_PAINT.low] },
  inside: (q) => {
    const w = s * around(q, LF.r, LF.depth);
    return Math.abs(q.u) < 1.5 && w > 0.405 && q.y > 0.56 && q.y < Math.min(LIAZ_PAINT.low, 0.76 + (w - 0.405) * 0.72);
  },
});

const LIAZ_SCREEN = { w0: 0.045, w1: 1.29, head: 1.2, y: [1.662, 2.48] as const, ri: 0.09, ro: 0.17 };

const lb = (k: number): number => bend(LIAZ_EAVE, 3.0, k);

export const LIAZ_FRONT: BusFace = {
  bands: [[0.35, 0.56, "maroon"], [0.56, LIAZ_PAINT.band[0], "body"], [LIAZ_PAINT.band[0], LIAZ_PAINT.sill, "maroon"], [LIAZ_PAINT.sill, lb(1), "body"]],
  roof: "roof",
  face: {
    dJoin: 1.55, joinBack: [[0.35, 0.9], [LIAZ_EAVE, 0.9], [lb(2), 1.1], [3.0, 1.55]], dSide: 1.55,
    profile: [[0.35, 0.09], [0.56, 0.0], [LIAZ_PAINT.sill, 0.035], [2.5, 0.25], [LIAZ_EAVE, 0.29], [lb(1), 0.25], [lb(2), 0.31], [lb(3), 0.45], [lb(4), 0.7], [3.0, 1.2]],
    corner: [[0.35, LF.r], [3.0, LF.r]], cornerDepth: [[0.35, LF.depth], [LIAZ_PAINT.sill, LF.depth], [2.5, 0.42], [LIAZ_EAVE, 0.42], [3.0, 0.3]],
    bulge: 0.09, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: lb(1),
    rows: [0.56, LIAZ_PAINT.low, LIAZ_PAINT.band[0], LIAZ_PAINT.sill, 2.5],
    panes: [],
    layers: [
      // the lower maroon comes round the corner as far as the cheek
      { mat: "maroon", name: "corner", where: { y: [0.35, LIAZ_PAINT.low] }, inside: (q) => q.y < LIAZ_PAINT.low && Math.abs(q.u) >= 1.5 },
      ...([1, -1] as const).map(cheek),
    ],
    fittings: (m, n) => {
      for (const s of [-1, 1] as const) m.scope("pane", () => pane(m, n, "glass", s, LF, LIAZ_SCREEN));
      m.scope("blinds", () => {
        for (const [l, w] of [[-0.5, 0.6], [0, 0.29], [0.5, 0.6]] as const) { n.plate("black", l, 2.6425, box(w + 0.03, 0.215), 0.004, 0.08); n.plate("blind", l, 2.6425, box(w, 0.185), 0.01, 0.05); }
        const h = 0.125;
        const name = LIAZ_NAME.flatMap(([a, b]) => stroke([(a[0] - 1.43) * h, (a[1] - 0.5) * h], [(b[0] - 1.43) * h, (b[1] - 0.5) * h], 0.022));
        for (const s of [-1, 1]) board(m, n, "black", name, s * 0.5, 2.6425, 0.0125);
        board(m, n, "black", strokeText("677", -strokeWidth("677", 0.07, 0.022) / 2, -0.06, 0.12, 0.07, 0.022, false, 0.02), 0, 2.6425, 0.0125);
      });
      m.scope("roof lip", () => band(m, n, "maroon", level(2.79, stations(4)), 0.03, 0.012));
      m.scope("mesh", () => {
        for (const s of [-1, 1]) { const l = n.at(s * 1.47, 0.76).lat; bar(n, "body", [l, 0.565], [l, 0.955], 0.028, 0.012); }
        n.plate("mesh", 0, 0.665, box(0.72, 0.16), 0.012, 0.03);
        n.plate("body", 0, 0.757, box(0.76, 0.024), 0.018, 0.03);
      });
      m.scope("hood", () => { for (const s of [-1, 1]) seam(n, [s * 0.39, 0.77], [s * 0.39, 1.585], "seam", 0.012, 2); });
      m.scope("badge", () => { n.plate("chrome", 0, 1.08, ring(0.075, 10), 0.014, 0.03); n.plate("body", 0, 1.08, ring(0.058, 10), 0.02, 0.02); n.plate("chrome", 0, 1.08, box(0.08, 0.02), 0.026, 0.02); });
      for (const s of [-1, 1]) {
        const at = { lat: s * 0.86, y: 0.76 };
        m.scope("head lamp", () => {
          n.plate("body", at.lat, at.y, ring(0.15, 12), 0.05, 0.1);
          round(n, "lampHead", at.lat, at.y, 0.12, 0.075);
        });
        m.scope("fog lamp", () => { const l = s * 0.56; n.plate("chrome", l, 0.45, ring(0.09, 10), 0.075, 0.07); n.plate("fogYellow", l, 0.45, ring(0.074, 8), 0.084, 0.02); });
        m.scope("side light", () => n.plate("lampHead", s * 0.79, 0.45, ring(0.045, 8), 0.03, 0.05));
        m.scope("roof lamp", () => { n.plate("lampAmber", s * 0.97, 2.63, ring(0.04, 8), 0.035, 0.05); });
        m.scope("handle", () => bar(n, "chrome", [s * 0.72, 1.49], [s * 0.92, 1.49], 0.013, 0.04));
        m.scope("wiper", () => {
          bar(n, "chrome", [s * 0.5, 1.53], [s * 0.16, 2.0], 0.014, 0.04);
          bar(n, "black", [s * 0.14, 1.74], [s * 0.14, 2.28], 0.011, 0.045);
        });
        // the strip round the corner over the bumper's end
        m.scope("strip", () => { const us = [n.uAt(0.7, 0.6), 1.25, 1.5, 1.75, 2, 4].map((u) => s * u); band(m, n, "chrome", level(0.53, us), 0.05, 0.02); band(m, n, "black", level(0.53, us), 0.016, 0.026); });
        m.scope("indicator", () => { const l = s * 1.21; n.plate("lampAmber", l, 0.42, ring(0.035, 8), 0.02, 0.05); });
      }
    },
  },
};

/** The tail's three panes: the wide middle one and one round each corner. */
const LIAZ_TAIL = [{ w0: -0.65, w1: 0.65 }, { w0: 0.8, w1: 1.3 }, { w0: -1.3, w1: -0.8 }].map((o) => ({ ...o, y: [1.77, 2.6] as const, ri: 0.1, ro: 0.1 }));

export const LIAZ_REAR: BusFace = {
  bands: [[0.35, LIAZ_PAINT.low, "maroon"], [LIAZ_PAINT.low, LIAZ_PAINT.band[0], "body"], [LIAZ_PAINT.band[0], LIAZ_PAINT.sill, "maroon"], [LIAZ_PAINT.sill, lb(1), "body"]],
  roof: "roof",
  face: {
    dJoin: 1.4, joinBack: [[0.35, 0.4], [LIAZ_EAVE, 0.4], [lb(2), 0.75], [3.0, 1.4]], dSide: 1.4,
    profile: [[0.35, 0.1], [LIAZ_PAINT.low, 0.01], [LIAZ_PAINT.sill, 0.01], [LIAZ_EAVE, 0.07], [lb(1), 0.03], [lb(2), 0.1], [lb(3), 0.24], [lb(4), 0.5], [3.0, 1.05]],
    corner: [[0.35, LR.r], [3.0, LR.r]], cornerDepth: [[0.35, 0.29], [LIAZ_PAINT.low, LR.depth - 0.01], [LIAZ_PAINT.sill, LR.depth - 0.01], [LIAZ_EAVE, 0.26], [3.0, 0.2]],
    bulge: 0.06, cols: [2, 4, 1, 1], tolerance: 0.03, roofFrom: lb(1),
    rows: [LIAZ_PAINT.low, LIAZ_PAINT.band[0], LIAZ_PAINT.sill],
    panes: [],
    layers: [
      { mat: "black", name: "tow recess", where: { y: [0.35, 0.56] }, inside: (q) => q.y < 0.55 && Math.abs(q.lat) < 0.27 - (q.y - 0.35) * 0.3 },
    ],
    fittings: (m, n) => {
      m.scope("pane", () => { for (const p of LIAZ_TAIL) pane(m, n, "glass", 1, LR, p); });
      m.scope("roof lip", () => band(m, n, "maroon", level(2.79, stations(4)), 0.03, 0.012));
      m.scope("moulding", () => band(m, n, "chrome", level(1.675, stations(4)), 0.05, 0.014));
      for (const s of [-1, 1]) {
        m.scope("pillar", () => bar(n, "body", [s * 0.725, 1.73], [s * 0.725, 2.73], 0.022, 0.016));
        for (const [y, lens] of [[1.24, "lampAmber"], [0.95, "lampRed"]] as const) m.scope("lamp pod", () => {
          n.plate("body", s * 0.9, y, ring(0.122, 10), 0.06, 0.1);
          n.plate(lens, s * 0.9, y, ring(0.065, 8), 0.075, 0.03);
        });
        m.scope("reflector", () => { n.plate("chrome", s * 0.9, 0.73, ring(0.05, 8), 0.02, 0.04); n.plate("reflector", s * 0.9, 0.73, ring(0.038, 8), 0.028, 0.02); });
        m.scope("roof lamp", () => { n.plate("lampRed", s * 0.84, 2.705, ring(0.04, 10), 0.045, 0.07); });
        m.scope("strip", () => { const us = [n.uAt(1.06, 0.95), 1.5, 1.75, 2, 4].map((u) => s * u); band(m, n, "chrome", level(LIAZ_PAINT.low, us), 0.05, 0.018); });
        m.scope("seams", () => seam(n, [s * 0.725, 0.4], [s * 0.725, 1.66], "seam", 0.01, 2));
      }
      m.scope("plate lamp", () => n.plate("body", 0, 1.05, ring(0.05, 12).map(([a, b]): Pt => [a * 2.6, b]), 0.03, 0.06));
      m.scope("plate", () => n.plate("plate", 0, 0.88, box(0.52, 0.115), 0.02, 0.05));
    },
  },
};

export function liazBands(length: number): Band[] {
  const [a, b] = [0.88, length - 0.38];
  return [[a, b, 0.35, LIAZ_PAINT.low, "maroon"], [a, b, LIAZ_PAINT.band[0], LIAZ_PAINT.sill, "maroon"], [a, b, lb(1), 3.0, "roof"]];
}

/** LiAZ-677's sides: the sliding vents over every window, the cab's windows, the driver's door, mouldings, the board over the front door, three hatches, round mirrors on stalks. */
export function liazExtras(c: CityCtx, s: WorldBusSpec): void {
  const g1 = s.pane.glass[1];
  const [w0, w1] = s.windows[0]!;
  const bay = (w1 - w0) / 6;
  const rail = 2.33;
  c.d.pane(1, c.x(1.8), c.x(0.99), s.pane);
  c.d.pane(-1, c.x(1.72), c.x(1.08), s.pane);
  for (let k = 0; k < 6; k++) vent(c, -1, w0 + k * bay + 0.1, w0 + (k + 1) * bay - 0.1, rail, g1 - 0.01);
  const [d0, d1] = s.doors[0]!;
  const e0 = s.doors[1]![0];
  vent(c, 1, w0 + 0.1, d0 - 0.16, rail, g1 - 0.01);
  const p = (e0 - 0.06 - (d1 + 0.06)) / 3;
  for (let k = 0; k < 3; k++) vent(c, 1, d1 + 0.06 + k * p + 0.1, d1 + 0.06 + (k + 1) * p - 0.1, rail, g1 - 0.01);
  for (const sd of [-1, 1]) {
    strips(c, sd, clear(s, sd, 0.92, s.length - 0.42, false), LIAZ_PAINT.sill, LIAZ_PAINT.sill + 0.05, "chrome", 0.016);
    for (const [y0, y1, mat, pr] of [[LIAZ_PAINT.low - 0.025, LIAZ_PAINT.low + 0.025, "chrome", 0.016]] as const) strips(c, sd, clear(s, sd, 3.19, s.length - 0.42, true), y0, y1, mat, pr);
    strips(c, sd, [[0.88, s.length - 0.38]], 2.78, 2.81, "maroon", 0.014);
    // ahead of the front wheel the strip runs lower, on from the front's
    strips(c, sd, [[0.92, 1.8]], 0.505, 0.555, "chrome", 0.02);
    c.d.fit("cab lock", c.x(1.95), () => sideSlab(c.m(), "chrome", c.frame, sd, c.x(1.99), c.x(1.93), 1.5, 1.56, 0.014));
    // panel joints in the lower maroon
    for (const u of sd > 0 ? [5.2, 6.4] : [4.0, 5.2, 6.4, 9.1]) c.d.fit("panel joints", c.x(u), () => sideSlab(c.m(), "seam", c.frame, sd, c.x(u) - 0.006, c.x(u) + 0.006, 0.36, 0.93, 0.008));
  }
  // the driver's door in the left side
  c.d.fit("driver's door", c.x(1.4), () => {
    for (const u of [0.99, 1.81]) sideSlab(c.m(), "seam", c.frame, -1, c.x(u) - 0.007, c.x(u) + 0.007, 0.6, 2.7, 0.009);
    sideSlab(c.m(), "seam", c.frame, -1, c.x(1.81), c.x(0.99), 2.695, 2.707, 0.009);
    sideSlab(c.m(), "chrome", c.frame, -1, c.x(1.74), c.x(1.58), 1.54, 1.57, 0.03);
  });
  // the route board over the front door
  c.d.fit("route board", c.x((d0 + d1) / 2), () => {
    const m = c.m();
    const xm = c.x((d0 + d1) / 2);
    sideSlab(m, "black", c.frame, 1, xm - 0.42, xm + 0.42, 2.575, 2.735, 0.016);
    sideSlab(m, "blind", c.frame, 1, xm - 0.4, xm + 0.4, 2.595, 2.715, 0.022);
    const t = strokeText("677", xm - strokeWidth("677", 0.05, 0.018) / 2, 2.615, 0.08, 0.05, 0.018, false, 0.014);
    m.facets("black", t.map(([a, y]) => sidePoint(c.frame, 1, a, y, 0.026)), [0, 0, 1]);
  });
  for (const e of [1, -1]) {
    c.d.endPaint(e, 0.35, e > 0 ? 0.56 : LIAZ_PAINT.low, "maroon");
    c.d.endPaint(e, LIAZ_PAINT.band[0], LIAZ_PAINT.band[1] - 0.02, "maroon");
  }
  jambs(c, s);
  hatches(c, s, [2.9, 5.6, 8.3], 0.95, 0.5, 0.07);
  // the oval mirrors, standing off the first pillar on bent stalks
  c.d.fit("mirrors", c.x(0.75), () => {
    const m = c.m();
    for (const sd of [-1, 1]) m.scope(sd > 0 ? "right" : "left", () => {
      const [xa, xh, z] = [c.x(0.88), c.x(0.42), sd * 1.27];
      m.rod("frame", [xa, 2.5, sd * (c.hw - 0.05)], [xh, 2.47, z], 0.013, 6);
      m.rod("frame", [xh, 2.47, z], [xh, 2.1, z], 0.013, 6);
      const o = ring(1, 10).map(([a, b]): Vec3 => [xh + 0.03, 2.13 + b * 0.16, sd * 1.24 + a * 0.095]);
      m.slab("hub", o, [-0.045, 0, 0]);
      m.slab("glass", o.map(([, y, zz]): Vec3 => [xh - 0.012, 2.13 + (y - 2.13) * 0.88, sd * 1.24 + (zz - sd * 1.24) * 0.88]), [-0.012, 0, 0]);
    });
  });
}
