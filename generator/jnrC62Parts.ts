// Measures and drawing tools of the JNR C62 (jnrC62.ts). Every x is source x, metres from the front coupler face
// growing rearward; y up from the rail; z across, + the right side.
//
// Measured with the cameras of six photographs solved together (assets/jnr-c62/SOURCES.md): the side-on one of C62 3
// (138 px/m on the drivers), C62 2 from both sides, C62 1, 3 and 26 from the front left; the cab and the grate from
// a second side-on one of C62 3. The axles, the 1,750 mm
// drivers and the published 3.98 m over the chimney set the scale; most points agree within 3 cm between photographs.
//
// The real engine is 14.2 m to its drawbar and its tender 7.3 m; the model's split is 13.1 + 8.375 m (the same
// 21.475 m), kept because saved trains use it. Everything ahead of x = 10 stands where it really does; the
// firebox behind it is 1.1 m short, and the cab has its real length.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";

export const C62 = {
  length: 13.1,
  tender: 8.375,
  number: "C62 2",
  lead: [1.21, 3.47],
  drivers: [5.2, 7.27, 9.34],
  trail: [10.95, 12.05],
  tenderAxles: [1.0, 2.2, 3.4, 5.0, 6.2, 7.4],
  /** Boiler and smokebox are one plain cylinder. */
  boiler: { x0: 1.1, x1: 11.2, y: 2.7, r: 0.9, joint: 3.53 },
  cylinder: { x0: 1.8, x1: 2.8, y: 0.87, r: 0.33, z: 1.1 },
  valve: { y: 1.48, r: 0.215 },
  board: { half: 1.44, edge: 0.062 },
  deflector: 1.42,
  cab: { x0: 11.15, x1: 12.95, half: 1.45, foot: 1.9 },
  coupler: 0.88,
};

/** The running board: the front deck, the slope under the deflector, the long board, the hump over the pump, the cab step. */
export const BOARD: Pt[] = [[0.28, 1.2], [0.86, 1.2], [1.68, 2.28], [8.55, 2.28], [8.85, 2.58], [9.5, 2.58], [9.95, 2.12], [11.15, 2.12]];

/** A solid turned about an axis along x at (z, y): rings of (x, r) rearward, n-sided; `ends` closes both, the front (1), the rear (-1) or neither (0). */
export function turned(t: Steam, mat: string, z: number, y: number, rings: ReadonlyArray<Pt>, n: number, ends = 2): void {
  const m = t.m;
  const at = (k: number, i: number): Vec3 => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    return [t.X(rings[k]![0]), y + rings[k]![1] * Math.sin(a), z + rings[k]![1] * Math.cos(a)];
  };
  for (let k = 0; k + 1 < rings.length; k++) {
    const slope = rings[k + 1]![1] - rings[k]![1];
    const run = rings[k + 1]![0] - rings[k]![0];
    for (let i = 0; i < n; i++) {
      const a = ((i + 1) / n) * Math.PI * 2;
      const [p, q, u, v] = [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)];
      m.facets(mat, [p, q, u, p, u, v], [slope, run * Math.sin(a), run * Math.cos(a)]);
    }
  }
  const last = rings.length - 1;
  for (let i = 1; i + 1 < n; i++) {
    if (ends > 0) m.facets(mat, [at(0, 0), at(0, i), at(0, i + 1)], [1, 0, 0]);
    if (ends === 2 || ends < 0) m.facets(mat, [at(last, 0), at(last, i), at(last, i + 1)], [-1, 0, 0]);
  }
}

/** A flat disc or polygon painted on a side face: its corners (x, y) on side s at |z| = z, one-sided. */
export function mark(t: Steam, mat: string, s: number, pts: ReadonlyArray<Pt>, z: number): void {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0]!, pts[i]!, pts[i + 1]!]) out.push([t.X(p[0]), p[1], s * z]);
  t.m.facets(mat, out, [0, 0, s]);
}

/** A slot with round ends lying along x: x0..x1, y0..y1. */
export function slot(t: Steam, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void {
  const r = (y1 - y0) / 2, c = r * 0.4;
  mark(t, mat, s, [[x0, y0 + c], [x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c]], z);
}

/** A seam or bead: a thin strip on a side face from a to b, `w` wide. */
export function seam(t: Steam, mat: string, s: number, a: Pt, b: Pt, z: number, w = 0.014): void {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [(-(b[1] - a[1]) / L) * (w / 2), ((b[0] - a[0]) / L) * (w / 2)];
  mark(t, mat, s, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], z);
}

/** The line `d` under the profile, mitred at its corners: the lower edge of a strip of even width along it. */
export function below(profile: ReadonlyArray<Pt>, d: number): Pt[] {
  return profile.map((p, i): Pt => {
    const a = i > 0 ? profile[i - 1]! : p;
    const b = i + 1 < profile.length ? profile[i + 1]! : p;
    const n = (q: Pt, r: Pt): Pt => {
      const L = Math.hypot(r[0] - q[0], r[1] - q[1]);
      return L < 1e-9 ? [0, 0] : [(r[1] - q[1]) / L, -(r[0] - q[0]) / L];
    };
    const [u, v] = [n(a, p), n(p, b)];
    const w: Pt = [u[0] + v[0], u[1] + v[1]];
    const L = Math.hypot(w[0], w[1]);
    const e: Pt = [w[0] / L, w[1] / L];
    const one = Math.hypot(u[0], u[1]) > 0.5 ? u : v;
    const k = d / (e[0] * one[0] + e[1] * one[1]);
    return [p[0] + e[0] * k, p[1] + e[1] * k];
  });
}

/** A round boss, pin or cover standing out of a side face, z0 to z1 on side s: its wall and its outer face. */
export function boss(m: MeshBuilder, mat: string, s: number, X: number, y: number, r: number, z0: number, z1: number, n = 8): void {
  const at = (k: number, z: number): Vec3 => {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    return [X + r * Math.cos(a), y + r * Math.sin(a), s * z];
  };
  for (let k = 0; k < n; k++) {
    const a = ((k + 1) / n) * Math.PI * 2;
    m.facets(mat, [at(k, z0), at(k + 1, z0), at(k + 1, z1), at(k, z0), at(k + 1, z1), at(k, z1)], [Math.cos(a), Math.sin(a), 0]);
    if (k > 0 && k + 1 < n) m.facets(mat, [at(0, z1), at(k, z1), at(k + 1, z1)], [0, 0, s]);
  }
}

/** A rectangle painted on a side face, one-sided. */
export function tile(t: Steam, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void {
  mark(t, mat, s, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z);
}

/** A strap or band round a turned body: its outer face alone. */
export function strap(t: Steam, mat: string, z: number, y: number, x: number, w: number, r: number, n: number): void {
  turned(t, mat, z, y, [[x, r], [x + w, r]], n, 0);
}

/**
 * A flat plate standing along the engine on side s between |z| = z0 and z1, cut from convex `pieces` that share edges
 * and walled along `loops` alone: its outline first, then the openings through it. No wall where two pieces meet.
 */
export function sheet(t: Steam, mat: string, s: number, pieces: ReadonlyArray<ReadonlyArray<Pt>>, loops: ReadonlyArray<ReadonlyArray<Pt>>, z0: number, z1: number, inner = mat): void {
  const m = t.m;
  for (const p of pieces) {
    const out: Vec3[] = [], back: Vec3[] = [];
    for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) {
      out.push([t.X(q[0]), q[1], s * z1]);
      back.push([t.X(q[0]), q[1], s * z0]);
    }
    m.facets(mat, out, [0, 0, s]);
    m.facets(inner, back, [0, 0, -s]);
  }
  loops.forEach((loop, k) => {
    let area = 0;
    for (let i = 0; i < loop.length; i++) {
      const [a, b] = [loop[i]!, loop[(i + 1) % loop.length]!];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const turn = (area > 0 ? 1 : -1) * (k === 0 ? 1 : -1);
    for (let i = 0; i < loop.length; i++) {
      const [a, b] = [loop[i]!, loop[(i + 1) % loop.length]!];
      const [pa, pb]: [Pt, Pt] = [[t.X(a[0]), a[1]], [t.X(b[0]), b[1]]];
      // outward of a loop running counter-clockwise in (x, y): (dy, -dx); X runs against x
      m.facets(mat, [[pa[0], pa[1], s * z0], [pb[0], pb[1], s * z0], [pb[0], pb[1], s * z1], [pa[0], pa[1], s * z0], [pb[0], pb[1], s * z1], [pa[0], pa[1], s * z1]],
        [-turn * (b[1] - a[1]), -turn * (b[0] - a[0]), 0]);
    }
  });
}

/** A strip of even depth lying under a profile (x, y), z0 to z1 across: a board, or the white edge along it. */
export function ribbon(t: Steam, mat: string, profile: ReadonlyArray<Pt>, depth: number, z0: number, z1: number): void {
  const low = below(profile, depth);
  const pieces: Pt[][] = [];
  for (let i = 0; i + 1 < profile.length; i++) pieces.push([profile[i]!, profile[i + 1]!, low[i + 1]!, low[i]!]);
  const s = z1 > 0 ? 1 : -1;
  sheet(t, mat, s, pieces, [[...profile, ...low.slice().reverse()]], s * (s > 0 ? z0 : z1), s * (s > 0 ? z1 : z0));
}

/** A number or builder's plate in a raised brass frame on a side face. */
export function framedPlate(t: Steam, s: number, x: number, y: number, text: string, face: number, h: number, half: number): void {
  tile(t, "brass", s, x - half - 0.015, x + half + 0.015, y - 0.065, y + h + 0.065, face + 0.005);
  t.sidePlate(s, x, y, text, face, h);
}

/** A box standing on a side face, z0 (against the face, left open) to z1. */
export function pad(t: Steam, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  sheet(t, mat, s, [], [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], z0, z1);
  tile(t, mat, s, x0, x1, y0, y1, z1);
}

/** A bent pipe or rail through (x, y, z) points, `n`-sided, mitred at its bends; its ends are open, for they run into what they serve. */
export function pipe(t: Steam, mat: string, path: ReadonlyArray<Vec3>, r: number, n = 4): void {
  const p = path.map((q): Vec3 => [t.X(q[0]), q[1], q[2]]);
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: Vec3): Vec3 => { const L = Math.hypot(a[0], a[1], a[2]); return [a[0] / L, a[1] / L, a[2] / L]; };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dirs: Vec3[] = [];
  for (let i = 0; i + 1 < p.length; i++) dirs.push(unit(sub(p[i + 1]!, p[i]!)));
  const first = dirs[0]!;
  const v0 = unit(cross(first, Math.abs(first[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]));
  const u0 = cross(v0, first);
  // the ring square to the first length, then slid along each length onto the mitre at its end
  let ring: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
    ring.push([p[0]![0] + u0[0] * c + v0[0] * s, p[0]![1] + u0[1] * c + v0[1] * s, p[0]![2] + u0[2] * c + v0[2] * s]);
  }
  for (let i = 0; i < dirs.length; i++) {
    const d = dirs[i]!;
    const next = i + 1 < dirs.length ? dirs[i + 1]! : d;
    const cut = unit([d[0] + next[0], d[1] + next[1], d[2] + next[2]]);
    const slope = dot(d, cut);
    const end = p[i + 1]!;
    const moved = ring.map((q): Vec3 => {
      const k = dot(sub(end, q), cut) / slope;
      return [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k];
    });
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n;
      const [a, b, c, e] = [ring[k]!, ring[l]!, moved[l]!, moved[k]!];
      const mid: Vec3 = [(a[0] + b[0]) / 2 - p[i]![0], (a[1] + b[1]) / 2 - p[i]![1], (a[2] + b[2]) / 2 - p[i]![2]];
      const along = dot(mid, d);
      t.m.facets(mat, [a, b, c, a, c, e], [mid[0] - d[0] * along, mid[1] - d[1] * along, mid[2] - d[2] * along]);
    }
    ring = moved;
  }
}

/** `pts` given for the right side, on side s. */
export const onSide = (s: number, pts: ReadonlyArray<Vec3>): Vec3[] => pts.map((p): Vec3 => [p[0], p[1], s * p[2]]);
