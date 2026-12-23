// The cars of the 500 series Shinkansen behind the nose (shinkansen500Nose.ts): the moulding along
// the foot of the round side over its dark groove, the skirt with its louvres cut open in an arch
// over the bogies, the first door with its slanted head, the door steps and signs, and the long
// pantograph fairing with the W sets' T-shaped wing. Read from 522-1 at Hitachi, V5 at Himeji, 525-3,
// 525-7004 and 526-7004 (assets/shinkansen-500/SOURCES.md). d metres run back from the body's front.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { sliceHalf, type SliceBody } from "./sliceBody.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { insulator } from "./czElectricKit.ts";
import { liftable } from "./liftable.ts";
import { openable, plugMove } from "./doors.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { type At, BODY, LEDGE, outward, SKIRT } from "./shinkansen500Nose.ts";

/** What the kit tells a car's fittings. */
interface Car { end: boolean; length: number; trucks: readonly number[]; rearEndCar?: boolean }

/** The sides' paint: silver, the blue band under the dark one the windows stand in. */
export const BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, 1.765, "silver"], [1.765, 2.08, "blue"], [2.08, 2.7, "dark"], [2.7, 9, "silver"]];
/** The passenger doors' width, sill and head; the first door's own span behind the nose. */
export const DOOR = { w: 0.94, y: [1.3, 3.1] as const } as const;
export const FIRST_DOOR: Pt = [0.6, 1.18];

const quads = (m: MeshBuilder, mat: string, X: At, d0: number, d1: number, pts: readonly Pt[], s: number): void => {
  // a strip of the section [z, y] from top to bottom, its faces turned out
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], n: Vec3 = [0, b[0] - a[0], s * (a[1] - b[1])];
    const P = (d: number, p: Pt): Vec3 => [X(d), p[1], s * p[0]];
    m.facets(mat, [P(d0, a), P(d1, a), P(d1, b), P(d0, a), P(d1, b), P(d0, b)], n);
  }
};

// ---------------------------------------------------------------------------
// the moulding and the skirt

/** The moulding's section [z, y]: a bead under the side, the hollow, the ledge over the dark groove. */
const BEAD: readonly Pt[] = [[1.55, 1.19], [1.598, 1.172], [1.598, 1.152], [1.55, 1.128]];
const HOLLOW: readonly Pt[] = [[1.55, 1.128], [1.55, 1.045]];
const LIP: readonly Pt[] = [[1.55, 1.045], [LEDGE.z, LEDGE.y], [LEDGE.z, 0.93], [1.57, 0.91]];
/** The skirt's section [z, y] from the groove down to its foot, turning in. */
const FLANK: readonly Pt[] = [[1.578, 0.885], [1.56, 0.7], [1.53, 0.53], [1.49, 0.36], [1.45, SKIRT.y]];
const flankZ = (y: number): number => {
  for (let i = 0; i + 1 < FLANK.length; i++) { const [a, b] = [FLANK[i]!, FLANK[i + 1]!]; if (y >= b[1]) return b[0] + ((a[0] - b[0]) * (y - b[1])) / (a[1] - b[1]); }
  return FLANK[FLANK.length - 1]![0];
};

function moulding(m: MeshBuilder, X: At, L: number): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("moulding", () => {
    for (const s of [1, -1]) {
      quads(m, "silver", X, 0, L, BEAD, s);
      quads(m, "groove", X, 0, L, HOLLOW, s);
      quads(m, "silver", X, 0, L, LIP, s);
      quads(m, "slot", X, 0, L, [[1.57, 0.91], [1.5, 0.905], [1.5, 0.885], [1.578, 0.885]], s);
      // its ends closed
      for (const [d, k] of [[0, e], [L, -e]] as const) {
        const P = (z: number, y: number): Vec3 => [X(d), y, s * z];
        m.facets("silver", [P(1.5, 1.045), P(1.55, 1.045), P(LEDGE.z, LEDGE.y), P(1.5, 1.045), P(LEDGE.z, LEDGE.y), P(LEDGE.z, 0.93), P(1.5, 1.045), P(LEDGE.z, 0.93), P(1.57, 0.91), P(1.5, 1.045), P(1.57, 0.91), P(1.5, 0.905)], [k, 0, 0]);
        m.facets("silver", [P(1.55, 1.19), P(1.598, 1.172), P(1.598, 1.152), P(1.55, 1.19), P(1.598, 1.152), P(1.55, 1.128)], [k, 0, 0]);
      }
    }
  });
}

/** The arch over a bogie, d from its centre and the skirt's lower edge there: a long slope toward the car's end (`out` +1 the rear), a rounded corner inward. */
const arch = (c: number, out: number): Pt[] => {
  const p: Pt[] = [[-1.92, SKIRT.y], [-1.9, 0.47], [-1.82, 0.56], [-1.7, 0.6], [1.05, 0.6], [1.35, 0.52], [1.92, SKIRT.y]];
  return out > 0 ? p.map(([d, y]): Pt => [c + d, y]) : p.map(([d, y]): Pt => [c - d, y]).reverse();
};

function skirts(m: MeshBuilder, X: At, L: number, bogies: readonly Pt[]): void {
  const e = Math.sign(X(0) - X(1)), end = L - 0.02, T = 0.05;
  const line: Pt[] = [[0.02, SKIRT.y], ...bogies.flatMap(([c, out]) => arch(c, out)), [end, SKIRT.y]];
  m.scope("skirts", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, b] = [line[i]!, line[i + 1]!];
        if (b[0] - a[0] < 1e-6) continue;
        // the skirt's own facets over the line a - b
        for (let k = 0; k + 1 < FLANK.length; k++) {
          const [p, q] = [FLANK[k]!, FLANK[k + 1]!], poly: Pt[] = [[a[0], p[1]], [b[0], p[1]], [b[0], q[1]], [a[0], q[1]]];
          const over = ([d, y]: Pt): number => y - (a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])), cut: Pt[] = [];
          for (let j = 0; j < 4; j++) {
            const u = poly[j]!, v = poly[(j + 1) % 4]!, hu = over(u), hv = over(v);
            if (hu >= -1e-9) cut.push(u);
            if ((hu > 1e-9 && hv < -1e-9) || (hu < -1e-9 && hv > 1e-9)) { const t = hu / (hu - hv); cut.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); }
          }
          if (cut.length < 3) continue;
          const at = ([d, y]: Pt): Vec3 => [X(d), y, s * flankZ(y)], tris: Vec3[] = [];
          for (let j = 1; j + 1 < cut.length; j++) if (Math.abs((cut[j]![0] - cut[0]![0]) * (cut[j + 1]![1] - cut[0]![1]) - (cut[j + 1]![0] - cut[0]![0]) * (cut[j]![1] - cut[0]![1])) > 1e-7) tris.push(at(cut[0]!), at(cut[j]!), at(cut[j + 1]!));
          if (tris.length) m.facets("skirtG", tris, [0, q[0] - p[0], s * (p[1] - q[1])]);
        }
        // round the arches: the edge's thickness, the dark inner face
        const o = (p: Pt, z: number): Vec3 => [X(p[0]), p[1], s * z], za = flankZ(a[1]), zb = flankZ(b[1]), dx = (X(b[0]) - X(a[0])), dy = b[1] - a[1];
        m.facets("skirtG", [o(a, za), o(b, zb), o(b, zb - T), o(a, za), o(b, zb - T), o(a, za - T)], dx > 0 ? [dy, -dx, 0] : [-dy, dx, 0]);
        const top = (d: number): Vec3 => [X(d), SKIRT.top, s * (1.578 - T)];
        if (a[1] === SKIRT.y && b[1] === SKIRT.y) continue;
        m.facets("under", [o(a, za - T), o(b, zb - T), top(b[0]), o(a, za - T), top(b[0]), top(a[0])], [0, 0, -s]);
      }
      // its ends, and its hollow closed beside each opening
      for (const [d, k] of [[0.02, e], [end, -e], ...bogies.flatMap(([c]): Pt[] => [[c - 1.925, -e], [c + 1.925, e]])] as const) {
        const tris: Vec3[] = [], P = (z: number, y: number): Vec3 => [X(d), y, s * z];
        for (let k2 = 0; k2 + 1 < FLANK.length; k2++) { const [p, q] = [FLANK[k2]!, FLANK[k2 + 1]!]; tris.push(P(p[0], p[1]), P(q[0], q[1]), P(1.4, q[1]), P(p[0], p[1]), P(1.4, q[1]), P(1.4, p[1])); }
        m.facets("skirtG", tris, [k, 0, 0]);
      }
    }
  });
  // the oval cover over each opening
  m.scope("lamp covers", () => {
    for (const s of [1, -1]) for (const [c, out] of bogies) {
      const d = c - out * 0.85, at = (r: number, h: number, a: number): Vec3 => { const y = 0.725 + 0.055 * r * Math.sin(a); return [X(d + 0.17 * r * Math.cos(a)), y, s * (flankZ(y) + h)]; }, tris: Vec3[] = [];
      for (let k = 0; k < 10; k++) { const [a, b] = [(k / 10) * 2 * Math.PI, ((k + 1) / 10) * 2 * Math.PI]; tris.push(at(1, 0, a), at(1, 0, b), at(0.7, 0.035, b), at(1, 0, a), at(0.7, 0.035, b), at(0.7, 0.035, a), at(0, 0.045, 0), at(0.7, 0.035, a), at(0.7, 0.035, b)); }
      for (let i = 0; i < tris.length; i += 3) m.facets("silver", tris.slice(i, i + 3), outward(tris.slice(i, i + 3), at(0, -0.1, 0)));
    }
  });
  // the closed underside between the bogies
  m.scope("underfloor", () => {
    let from = 0.03;
    for (const [c] of [...bogies, [L + 1.9, 1] as Pt]) {
      const to = Math.min(end - 0.01, c - 1.94);
      if (to > from + 0.1) block(m, "under", Math.min(X(from), X(to)), Math.max(X(from), X(to)), SKIRT.y + 0.004, SKIRT.top - 0.004, -1.43, 1.43);
      from = c + 1.94;
    }
  });
}

/** A shape on the skirt, `proud` off it, its rows cut at the skirt's own edges. */
function onSkirt(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.004, slant = 0): void {
  const ys = [y1, ...FLANK.map((p) => p[1]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y0], tris: Vec3[] = [];
  const at = (d: number, y: number): Vec3 => [X(d + slant * (y1 - y)), y, s * (flankZ(y) + proud)];
  for (let i = 0; i + 1 < ys.length; i++) tris.push(at(d0, ys[i]!), at(d1, ys[i]!), at(d1, ys[i + 1]!), at(d0, ys[i]!), at(d1, ys[i + 1]!), at(d0, ys[i + 1]!));
  m.facets(mat, tris, [0, -0.1, s]);
}

/** The skirt's panels between the bogies: their seams, a louvred cover in every other one, the bolts' row. */
function skirtPanels(m: MeshBuilder, X: At, from: number, to: number, lead: number): void {
  const n = Math.max(1, Math.round((to - from) / 1.08)), w = (to - from) / n;
  m.scope("skirt panels", () => {
    for (const s of [1, -1]) {
      for (let k = 0; k <= n; k++) onSkirt(m, X, s, "seam", from + k * w - 0.007, from + k * w + 0.007, SKIRT.y + 0.005, 0.88, 0.003, 0.06);
      for (let k = 0; k < n; k++) {
        const a = from + k * w + 0.15, b = a + w - 0.3;
        if (k === lead) {
          // the open grille with its frame
          onSkirt(m, X, s, "slot", a, b, 0.36, 0.72, 0.003);
          for (let i = 1; i < 6; i++) { const y = 0.36 + 0.06 * i; onSkirt(m, X, s, "skirtG", a + 0.02, b - 0.02, y - 0.008, y + 0.008, 0.007); }
        } else if (k % 3 !== lead % 3) for (let i = 0; i < 5; i++) { const y = 0.57 + 0.043 * i; onSkirt(m, X, s, "seam", a, b, y, y + 0.018, 0.003); }
        else onSkirt(m, X, s, "seam", a + 0.2, a + 0.42, 0.4, 0.412, 0.003);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// the bogie

/** The bolsterless bogie behind the skirts: 860 mm wheels 2.5 m apart, a frame dropped between them, air springs, yaw dampers. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  const R = 0.43, ay = R * Math.cos(Math.PI / 16), top = 0.8;
  for (const dx of [-1.25, 1.25]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(16, R, Math.PI / 16, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
      extrude(m, "bogie", "z", ngon(8, 0.15, Math.PI / 8, x, ay), side(s, 0.82, 1.1));
    }
    extrude(m, "bogie", "z", ngon(8, 0.25, 0, x + (dx > 0 ? -0.5 : 0.5), ay + 0.05), [-0.5, 0.5]);
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.92, 1.05), hi: Ring = [[xc - 1.6, 0.74], [xc - 1.0, top], [xc - 0.6, 0.72], [xc + 0.6, 0.72], [xc + 1.0, top], [xc + 1.6, 0.74]], lo: Ring = [[xc - 1.6, 0.6], [xc - 0.95, 0.58], [xc - 0.55, 0.45], [xc + 0.55, 0.45], [xc + 0.95, 0.58], [xc + 1.6, 0.6]];
      plate(m, "bogie", hi, lo, z[0], z[1]);
      m.prism("spring", ngon(10, 0.24, 0, xc, s * 0.98), 0.715, 0.9);
      block(m, "bogie", xc - 0.24, xc + 0.24, 0.66, 0.716, ...side(s, 0.75, 1.22));
      m.rod("spring", [xc - 0.35, 0.62, s * 1.12], [xc + 0.75, 0.62, s * 1.12], 0.045, 6);
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogie", xc + dx - 0.08, xc + dx + 0.08, 0.5, 0.68, -0.92, 0.92);
  });
}

// ---------------------------------------------------------------------------
// the doors

/** A point of the shell's side at (d, y), `proud` off it. */
const skinAt = (b: SliceBody, X: At, s: number, proud: number) => ([d, y]: Pt): Vec3 => [X(d), y, s * (sliceHalf(b, d, y) + proud)];
const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let k = 1; k + 1 < p.length; k++) out.push(p[0]!, p[k]!, p[k + 1]!); return out; };
/** An outline's band, `w` wide inward of its points (convex, any turn). */
function rim(p: readonly Pt[], w: number): Pt[] {
  const c: Pt = [p.reduce((q, r) => q + r[0], 0) / p.length, p.reduce((q, r) => q + r[1], 0) / p.length], out: Pt[] = [];
  const inner = inset(p, w, c);
  for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; out.push(p[i]!, p[j]!, inner[j]!, p[i]!, inner[j]!, inner[i]!); }
  return out;
}
/** The part of a convex outline between two heights. */
function between(p: readonly Pt[], lo: number, hi: number): Pt[] {
  let q: Pt[] = p.map((v): Pt => [v[0], v[1]]);
  for (const [y, k] of [[lo, 1], [hi, -1]] as const) {
    const out: Pt[] = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i]!, c = q[(i + 1) % q.length]!, ha = k * (a[1] - y), hc = k * (c[1] - y);
      if (ha >= 0) out.push(a);
      if ((ha > 1e-9 && hc < -1e-9) || (ha < -1e-9 && hc > 1e-9)) out.push([a[0] + ((c[0] - a[0]) * ha) / (ha - hc), y]);
    }
    q = out;
  }
  return q;
}
/** A convex outline moved inward by w. */
function inset(p: readonly Pt[], w: number, c: Pt = [p.reduce((q, r) => q + r[0], 0) / p.length, p.reduce((q, r) => q + r[1], 0) / p.length]): Pt[] {
  const n = p.length;
  const normal = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q: Pt = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return q[0] * (c[0] - a[0]) + q[1] * (c[1] - a[1]) < 0 ? [-q[0], -q[1]] : q; };
  return p.map((q, i): Pt => { const u = normal(p[(i + n - 1) % n]!, q), v = normal(q, p[(i + 1) % n]!), k = 1 + u[0] * v[0] + u[1] * v[1]; return [q[0] + ((u[0] + v[0]) / k) * w, q[1] + ((u[1] + v[1]) / k) * w]; });
}

/** The first door [d, y]: its head slants down toward the nose. */
const LEAF: readonly Pt[] = [[0.68, 1.31], [1.1, 1.31], [1.155, 1.36], [1.165, 1.5], [1.165, 2.45], [1.14, 2.83], [1.09, 2.93], [1.03, 2.93], [0.72, 2.74], [0.635, 2.62], [0.615, 2.45], [0.615, 1.5], [0.625, 1.36]];
const LEAF_PANE: readonly Pt[] = [[0.77, 2.2], [1.03, 2.2], [1.075, 2.25], [1.06, 2.68], [1.02, 2.76], [0.95, 2.76], [0.77, 2.63], [0.73, 2.55], [0.73, 2.25]];

/** The section's kinks: flat between them. */
const KINKS: readonly number[] = [0, 1.5, 2.8, 2.95, 3.03, 9];
/** A rounded rectangle [d, y]. */
function roundRect(d0: number, d1: number, y0: number, y1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cd, cy, a0] of [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]] as const)
    for (let k = 0; k <= n; k++) { const a = ((a0 + (90 * k) / n) * Math.PI) / 180; out.push([cd + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/** A passenger door in place of the kit's: the paint's bands run on over the leaf, its corners and its window's rounded. */
function squareDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number): void {
  const [y0, y1] = DOOR.y, r = 0.1, leaf = roundRect(d0, d1, y0, y1, r), n = leaf.length / 4;
  const put = (mm: MeshBuilder, mat: string, tris: readonly Pt[], proud: number): void => mm.facets(mat, tris.map(skinAt(b, X, s, proud)), [0, 0.1, s]);
  // the side's paint in the corners of the square opening
  m.scope("corners", () => [[d1, y0], [d1, y1], [d0, y1], [d0, y0]].forEach(([d, y], k) => {
    const arc = leaf.slice(k * n, (k + 1) * n), tris: Pt[] = [];
    for (let i = 0; i + 1 < arc.length; i++) tris.push([d!, y!], arc[i]!, arc[i + 1]!);
    put(m, "silver", tris, 0.004);
  }));
  // the outline follows the section: its sides cut at the kinks
  const cut: Pt[] = leaf.flatMap((p, i): Pt[] => { const q = leaf[(i + 1) % leaf.length]!, ys = KINKS.filter((y) => (y - p[1]) * (y - q[1]) < 0); return [p, ...(q[1] < p[1] ? ys.reverse() : ys).map((y): Pt => [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y])]; });
  m.scope("outline", () => put(m, "rubber", rim(cut, 0.018), 0.006));
  openable(m, (mm, open) => mm.moved(plugMove(open, s, ((d0 + d1) / 2 < b.length / 2 ? 1 : -1) * (X(d1) - X(d0))), () => {
    mm.scope("leaf", () => {
      const own = inset(leaf, 0.015);
      for (const [a, c, mat] of BANDS) for (let k = 0; k + 1 < KINKS.length; k++) {
        const [lo, hi] = [Math.max(a, KINKS[k]!), Math.min(c, KINKS[k + 1]!)];
        const poly = hi - lo > 1e-6 ? between(own, lo, hi) : [];
        if (poly.length > 2) mm.slab(mat, poly.map(skinAt(b, X, s, 0.0085)), [0, 0, -s * 0.004]);
      }
      const dm = (d0 + d1) / 2;
      put(mm, "paneFrame", fan(roundRect(dm - 0.215, dm + 0.215, 2.285, 2.935, 0.125)), 0.0105);
    });
    mm.scope("glass", () => { const dm = (d0 + d1) / 2; put(mm, "glass", fan(roundRect(dm - 0.195, dm + 0.195, 2.305, 2.915, 0.105)), 0.013); });
  }));
}

/** The doors in place of the kit's (CarDef.drawDoor): the first one of an end car its own, the others square. */
export function drawDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  if (i === 0 && d1 - d0 < 0.7) firstDoor(m, b, X, s, d0, d1);
  else squareDoor(m, b, X, s, d0, d1);
  return true;
}

/** The first door of an end car in place of the kit's square one: the plate over its slanted head, its leaf with the slanted window. */
function firstDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, d1: number): void {
  const [y0, y1] = DOOR.y, put = (mm: MeshBuilder, mat: string, tris: readonly Pt[], proud: number): void => mm.facets(mat, tris.map(skinAt(b, X, s, proud)), [0, 0.1, s]);
  m.scope("plate", () => {
    // the side carried on round the slanted leaf, over the square opening
    const o: readonly Pt[] = [[d0 - 0.01, y0 - 0.01], [d1 + 0.01, y0 - 0.01], [d1 + 0.01, 2.45], [d1 + 0.01, 2.8], [d1 + 0.01, 2.95], [d0 - 0.01, 2.95], [d0 - 0.01, 2.8], [d0 - 0.01, 2.62], [d0 - 0.01, 2.45], [d0 - 0.01, 1.5]];
    const strip = (p: readonly Pt[], q: readonly Pt[]): Pt[] => { const t: Pt[] = []; for (let k = 0; k + 1 < p.length; k++) t.push(p[k]!, p[k + 1]!, q[k + 1]!, p[k]!, q[k + 1]!, q[k]!); return t; };
    const L = LEAF;
    put(m, "silver", strip([L[0]!, L[1]!], [o[0]!, o[1]!]), 0.004);
    put(m, "silver", strip([L[1]!, L[2]!, L[3]!, L[4]!, L[5]!, L[6]!, L[7]!], [o[1]!, [d1 + 0.01, 1.36], [d1 + 0.01, 1.5], o[2]!, o[3]!, o[4]!, [1.03, 2.95]]), 0.004);
    put(m, "silver", strip([L[7]!, L[8]!, L[9]!, L[10]!, L[11]!, L[12]!, L[0]!], [[1.03, 2.95], o[5]!, o[7]!, o[8]!, o[9]!, [d0 - 0.01, 1.36], o[0]!]), 0.004);
    // over the shoulder the side already turns into the roof
    const rows = [2.95, 3.0, 3.05, y1 + 0.01];
    for (let k = 0; k + 1 < rows.length; k++) put(m, "silver", [[d0 - 0.01, rows[k]!], [d1 + 0.01, rows[k]!], [d1 + 0.01, rows[k + 1]!], [d0 - 0.01, rows[k]!], [d1 + 0.01, rows[k + 1]!], [d0 - 0.01, rows[k + 1]!]], 0.004);
  });
  m.scope("outline", () => put(m, "rubber", rim(LEAF, 0.016), 0.006));
  openable(m, (mm, open) => mm.moved(plugMove(open, s, X(d1) - X(d0)), () => {
    const leaf = inset(LEAF, 0.014);
    mm.scope("leaf", () => {
      // in flat pieces between the section's kinks
      for (let k = 0; k < 3; k++) mm.slab("silver", between(leaf, KINKS[k]!, KINKS[k + 1]!).map(skinAt(b, X, s, 0.0085)), [0, 0, -s * 0.004]);
      put(mm, "seam", rim([[0.98, 1.8], [1.15, 1.8], [1.15, 2.08], [0.98, 2.08]], 0.01), 0.0105);
      put(mm, "slot", fan([[1.02, 1.93], [1.1, 1.93], [1.1, 2.0], [1.02, 2.0]]), 0.0105);
      put(mm, "paneFrame", fan(LEAF_PANE), 0.0105);
    });
    mm.scope("glass", () => put(mm, "glass", fan(inset(LEAF_PANE, 0.03)), 0.013));
  }));
  m.scope("handrails", () => {
    for (const [a, c] of [[d0 - 0.09, d0 - 0.045], [d1 + 0.045, d1 + 0.09]] as const) for (const [y0, y1] of [[1.45, 1.5], [1.5, 2.6]] as const) put(m, "rail", [[a, y0], [c, y0], [c, y1], [a, y0], [c, y1], [a, y1]], 0.012);
  });
}

/** The step under a door, a thin rounded ledge, and the rain strip over a square one. */
function doorTrim(m: MeshBuilder, b: SliceBody, X: At, s: number, [a, c]: Pt, first: boolean): void {
  const z = sliceHalf(b, (a + c) / 2, 1.26) - 0.012, [lo, hi] = [1.22, 1.275], plan: readonly Pt[] = [[a - 0.16, 0], [a - 0.05, 0.062], [c + 0.05, 0.062], [c + 0.16, 0]];
  const P = ([d, w]: Pt, y: number): Vec3 => [X(d), y, s * (z + w)];
  for (let i = 0; i < 3; i++) { const [p, q] = [plan[i]!, plan[i + 1]!]; m.facets("silver", [P(p, lo), P(q, lo), P(q, hi), P(p, lo), P(q, hi), P(p, hi)], [Math.sign(X(1) - X(0)) * (i - 1) * 0.5, 0, s]); }
  for (const [y, n] of [[hi, 1], [lo, -1]] as const) m.facets(n > 0 ? "groove" : "silver", fan(plan).map((p) => P(p, y)), [0, n, 0]);
  if (first) return;
  const at = skinAt(b, X, s, 0.006);
  m.facets("rubber", [[a - 0.02, 3.18], [c + 0.02, 3.18], [c + 0.02, 3.195], [a - 0.02, 3.18], [c + 0.02, 3.195], [a - 0.02, 3.195]].map((p) => at(p as Pt)), [0, 0.3, s]);
}

/** Beside a square door: the car's number on its plate, the train's display, the panel low on the side. `k` the way to the car's middle. */
function doorSigns(m: MeshBuilder, b: SliceBody, X: At, s: number, d: number, k: number, car: number): void {
  const at = (u: number, v: number): Pt => [d + k * u, v], rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => fan([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
  const put = (mat: string, tris: readonly Pt[], proud = 0.005): void => m.facets(mat, tris.map(skinAt(b, X, s, proud)), [0, 0.1, s]);
  put("sign", rect(0.14, 0.29, 2.77, 2.94));
  if (car > 0) {
    const t = String(car), e = Math.sign(X(0) - X(1)), w = 0.075, half = (w * t.length + 0.02 * (t.length - 1)) / 2;
    put("signText", strokeText(t, -half, 2.8, 0.11, w, 0.02, false, 0.018).map(([u, v]): Pt => [d + k * 0.215 - e * s * u, v]), 0.008);
  }
  put("display", rect(1.0, 1.24, 2.78, 2.86));
  const [u0, u1, v0, v1] = [0.32, 0.72, 1.36, 1.62], w = 0.01;
  put("seam", [...rect(u0, u1, v0, v0 + w), ...rect(u0, u1, v1 - w, v1), ...[u0, u1 - w].flatMap((u) => [...rect(u, u + w, v0 + w, 1.5), ...rect(u, u + w, 1.5, v1 - w)])]);
}

// ---------------------------------------------------------------------------
// a car's fittings

/** The end and the middle cars' square doors, the bogie overhang they stand over. */
export interface CarPlan { doors: readonly Pt[]; numbers: { front: string; rear: string }; cars: { front: number; rear: number }; first: boolean; numberD: number }

/** Everything on a car's body: `plan` its doors, running number and place in the train. */
export const carFittings = (plan: CarPlan) => (m: MeshBuilder, b: SliceBody, X: At, car: Car): void => {
  const L = car.length, [t0, t1] = [car.trucks[0]!, car.trucks[1]!];
  moulding(m, X, L);
  skirts(m, X, L, car.end ? [[t1, 1]] : [[t0, -1], [t1, 1]]);
  skirtPanels(m, X, car.end ? 0.35 : t0 + 2.05, t1 - 2.05, car.end ? 0 : 3);
  const no = car.rearEndCar ? plan.numbers.rear : plan.numbers.front, place = car.rearEndCar ? plan.cars.rear : plan.cars.front;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    plan.doors.forEach((d, i) => m.scope(`door ${i + 1}`, () => {
      doorTrim(m, b, X, s, d, plan.first && i === 0);
      if (!(plan.first && i === 0)) { const k = (d[0] + d[1]) / 2 < L / 2 ? 1 : -1; doorSigns(m, b, X, s, k > 0 ? d[1] : d[0], k, place); }
    }));
    m.scope("number", () => {
      // "JR" in blue ahead of the car's number, low on the side
      const e = Math.sign(X(0) - X(1)) * s, at = skinAt(b, X, s, 0.005);
      const put = (text: string, mat: string, u0: number, y: number, h: number, w: number, st: number): void => m.facets(mat, strokeText(text, u0, y, h, w, 0.028, false, st).map(([u, v]) => at([plan.numberD - e * u, v])), [0, 0, s]);
      put("JR", "jrBlue", -0.62, 1.31, 0.11, 0.09, 0.024);
      put(no, "lettering", -0.36, 1.32, 0.085, 0.085, 0.017);
    });
  });
};

// ---------------------------------------------------------------------------
// the pantograph's fairing and the wing pantograph

/** The fairing's half length, its height over the roof's crown, the tub's half length, the notch round the collector. */
const COWL = { half: 4.9, h: 0.52, tub: 1.95, notch: 0.38 } as const;
/** The pantograph behind an intermediate car's front end, and the car's body: the fairing's point 0.5 m short of the rear end. */
export const PANTOGRAPH = 19.1;
const CAR = 24.5;

/** The long lens-shaped fairing on the roof round the pantograph: pointed ends, a tub open to the sky, its walls notched beside the collector. C the crown. */
export function pantographCowl(m: MeshBuilder, x: number, C: number): void {
  // the roof's own superellipse, a hair low where its facets cut the curve
  const roof = (z: number): number => BODY.S + (C - BODY.S) * (1 - (z / (BODY.W * BODY.lean)) ** BODY.power) ** (1 / BODY.power) - 0.012;
  // t from the pantograph: 0 its middle, 1 the point
  const grow = (t: number): number => { const u = Math.max(0, Math.min(1, (1 - t) / 0.58)); return u * u * (3 - 2 * u); };
  const foot = (t: number): number => 1.12 * Math.sqrt(Math.max(0.004, 1 - t ** 2.2)), rim2 = (t: number): number => 0.8 * Math.sqrt(Math.max(0.002, 1 - t ** 2.2));
  const ring = (dx: number, low: number): Pt[] => {
    const t = Math.abs(dx) / COWL.half, h = COWL.h * grow(t) - low, zf = foot(t), zr = rim2(t), yf = roof(zf) - 0.02, top = C + Math.max(-0.01, h);
    return [[zf, yf], [zf + (zr - zf) * 0.45, yf + (top - yf) * 0.62], [zr, top]];
  };
  const wall = 0.05, tub = COWL.tub, n = COWL.notch;
  m.scope("fairing", () => {
    const P = (dx: number, p: Pt, s: number): Vec3 => [x + dx, p[1], s * p[0]];
    const quad = (mat: string, a: Vec3, c: Vec3, d: Vec3, f: Vec3, n1: Vec3): void => m.facets(mat, [a, c, d, a, d, f], n1);
    for (const e of [1, -1]) {
      const rows = [tub, 2.4, 2.85, 3.3, 3.8, 4.3, 4.7, COWL.half];
      for (let i = 0; i + 1 < rows.length; i++) {
        const a = ring(e * rows[i]!, 0), c = ring(e * rows[i + 1]!, 0), [xa, xc] = [e * rows[i]!, e * rows[i + 1]!];
        for (const s of [1, -1]) {
          for (let k = 0; k < 2; k++) quad("cowl", P(xa, a[k]!, s), P(xc, c[k]!, s), P(xc, c[k + 1]!, s), P(xa, a[k + 1]!, s), [0, 0.5, s]);
          quad("cowl", P(xa, a[2]!, s), P(xc, c[2]!, s), [x + xc, c[2]![1], 0], [x + xa, a[2]![1], 0], [0, 1, 0]);
        }
      }
      // the tub's end wall, turned to the pantograph
      const a = ring(e * tub, 0)[2]!;
      quad("cowlIn", [x + e * tub, a[1], a[0]], [x + e * tub, a[1], -a[0]], [x + e * tub, C + 0.05, -a[0]], [x + e * tub, C + 0.05, a[0]], [-e, 0, 0]);
      m.facets("seam", [1, -1].flatMap((s) => { const q = ring(e * (tub + 0.01), 0), r = ring(e * (tub + 0.03), 0), o = (dx: number, p: Pt): Vec3 => [x + e * dx, p[1] + 0.003, s * (p[0] + 0.004)]; return [0, 1].flatMap((k) => [o(tub + 0.01, q[k]!), o(tub + 0.03, r[k]!), o(tub + 0.03, r[k + 1]!), o(tub + 0.01, q[k]!), o(tub + 0.03, r[k + 1]!), o(tub + 0.01, q[k + 1]!)]); }), [0, 0.5, 0]);
    }
    // the tub's walls, lower at the notch
    const low = (dx: number): number => (Math.abs(dx) <= n ? 0.24 : 0), dxs = [-tub, -1, -n - 0.14, -n, n, n + 0.14, 1, tub];
    for (let i = 0; i + 1 < dxs.length; i++) {
      const [xa, xc] = [dxs[i]!, dxs[i + 1]!], a = ring(xa, low(xa)), c = ring(xc, low(xc));
      for (const s of [1, -1]) {
        for (let k = 0; k < 2; k++) quad("cowl", P(xa, a[k]!, s), P(xc, c[k]!, s), P(xc, c[k + 1]!, s), P(xa, a[k + 1]!, s), [0, 0.5, s]);
        const ia: Pt = [a[2]![0] - wall, a[2]![1]], ic: Pt = [c[2]![0] - wall, c[2]![1]];
        quad("cowl", P(xa, a[2]!, s), P(xc, c[2]!, s), P(xc, ic, s), P(xa, ia, s), [0, 1, 0]);
        quad("cowlIn", P(xa, ia, s), P(xc, ic, s), P(xc, [ic[0], C + 0.05], s), P(xa, [ia[0], C + 0.05], s), [0, 0, -s]);
      }
    }
    // the tub's floor and the cable from the fairing's point to the car's end
    const w = 0.79;
    quad("cowlIn", [x - tub, C + 0.056, w], [x + tub, C + 0.056, w], [x + tub, C + 0.056, -w], [x - tub, C + 0.056, -w], [0, 1, 0]);
  });
  m.scope("cable", () => {
    const end = x - (CAR - 0.05 - PANTOGRAPH), e = -1, from = x + e * (COWL.half - 0.75);
    m.rod("cable", [from, C + 0.05, 0], [end - e * 0.05, C + 0.05, 0], 0.045, 8);
    block(m, "cowl", Math.min(end, end - e * 0.4), Math.max(end, end - e * 0.4), C - 0.03, C + 0.12, -0.13, 0.13);
  });
}

/**
 * The W sets' T-shaped wing pantograph: a streamlined post standing on its mount between two rows of
 * insulators, folding flat toward +X, carrying a level wing with its carbon strip and horns.
 */
export function wingPantograph(m: MeshBuilder, x: number, roofY: number, raised: boolean): void {
  const baseY = roofY + 0.25, post = RAIL_COLLECTOR_TOP - 0.12 - (baseY + 0.1);
  m.scope("insulators", () => { for (const dx of [-0.95, 0.95]) for (const z of [-0.3, 0.3]) insulator(m, x + dx, z, roofY, baseY); });
  m.scope("base", () => {
    for (const z of [-0.3, 0.3]) block(m, "pantograph", x - 1.05, x + 1.05, baseY, baseY + 0.05, z - 0.04, z + 0.04);
    block(m, "pantograph", x - 0.5, x + 0.4, baseY + 0.0, baseY + 0.075, -0.24, 0.24);
  });
  const draw = (mm: MeshBuilder, lift: number): void => {
    const a = (lift * Math.PI) / 2, px = x - 0.2, py = baseY + 0.1, ux = Math.cos(a), uy = Math.sin(a);
    const tx = px + post * ux, ty = py + post * uy;
    mm.scope("post", () => {
      // the post's section: long with the wind, thin across; narrower above its sleeve
      const at = (q: number, w: number, z: number): Vec3 => [px + q * ux - w * uy, py + q * uy + w * ux, z];
      for (const [q0, q1, w, t] of [[-0.02, post * 0.55, 0.16, 0.075], [post * 0.55, post, 0.1, 0.045]] as const) {
        const oval = (q: number): Vec3[] => [[-w, 0], [-w * 0.45, -t], [w * 0.45, -t], [w, 0], [w * 0.45, t], [-w * 0.45, t]].map(([u, z]) => at(q, u!, z!));
        const lo = oval(q0), hi = oval(q1), mid = at((q0 + q1) / 2, 0, 0);
        for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, c = [(lo[k]![0] + hi[j]![0]) / 2 - mid[0], (lo[k]![1] + hi[j]![1]) / 2 - mid[1], (lo[k]![2] + hi[j]![2]) / 2 - mid[2]] as Vec3; mm.facets("pantograph", [lo[k]!, lo[j]!, hi[j]!, lo[k]!, hi[j]!, hi[k]!], c); }
        mm.facets("pantograph", [1, 2, 3, 4].flatMap((k) => [hi[0]!, hi[k]!, hi[k + 1]!]), [ux, uy, 0]);
      }
    });
    mm.scope("wing", () => {
      const sec: Ring = [[tx - 0.17, ty + 0.03], [tx - 0.05, ty - 0.01], [tx + 0.05, ty - 0.01], [tx + 0.17, ty + 0.03], [tx + 0.05, ty + 0.08], [tx - 0.05, ty + 0.08]];
      mm.sweep("pantograph", "z", sec, -0.62, sec, 0.62);
      block(mm, "carbon", tx - 0.025, tx + 0.025, ty + 0.08, ty + 0.12, -0.6, 0.6);
      for (const s of [1, -1]) { mm.rod("pantograph", [tx, ty + 0.05, s * 0.6], [tx, ty + 0.05, s * 0.8], 0.022, 6); mm.rod("pantograph", [tx, ty + 0.05, s * 0.8], [tx, ty - 0.1, s * 0.95], 0.022, 6); }
    });
  };
  if (raised) liftable(m, "pantograph", draw);
  else draw(m, 0);
}
