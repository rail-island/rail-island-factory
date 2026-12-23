// Fittings the buses of the 1950s and 1960s share (bussingD2u.ts, tatra500.ts): the
// bumper and mouldings swept round a curved end (busFace.ts), bars and panes on its
// skin, folding doors with tall round-ended panes, seams on the sides.
//
// lat, y and d are a face's (busFace.ts); u is metres from the bus's nose.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { flat, grown, laid } from "./bristolLodekka.ts";
import { bentSlab, sidePoint, sideSlab } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { openable, plugMove } from "./doors.ts";
import { block } from "./vehicleParts.ts";

/** A convex outline from its corners, each with its own radius, counter-clockwise, `k` pieces a corner (2 a tight one). */
export function cornered(pts: ReadonlyArray<readonly [number, number, number]>, k = 4): Pt[] {
  const n = pts.length;
  return pts.flatMap(([x, y, r], i) => {
    if (r <= 0) return [[x, y] as Pt];
    const cut = ([a, b]: readonly [number, number, number]): Pt => {
      const l = Math.hypot(a - x, b - y);
      const t = Math.min(r / l, 0.49);
      return [x + (a - x) * t, y + (b - y) * t];
    };
    const kk = r < 0.09 ? Math.min(k, 2) : k;
    const [s, e] = [cut(pts[(i + n - 1) % n]!), cut(pts[(i + 1) % n]!)];
    return Array.from({ length: kk + 1 }, (_, j): Pt => {
      const t = j / kk;
      const [p, q, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      return [p * s[0] + q * x + w * e[0], p * s[1] + q * y + w * e[1]];
    });
  });
}

/** An outline mirrored to the other half of a face. */
export const mirrored = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [-x, y]).reverse();

/** A pane of any convex outline in a rubber `rim` wide, on a face. */
export function pane(m: MeshBuilder, n: CabNose, ring: readonly Pt[], rim = 0.028, mat = "glass", closed = false): void {
  laid(m, n, "black", grown(ring, rim), 0.004, true);
  laid(m, n, mat, ring, 0.0065, closed);
}

/** A point `out` off the skin at (u, y), along its normal seen from above; past 1.262 m from the centre line what stands out is pressed towards `z`, never beyond. */
function outAt(n: CabNose, u: number, y: number, out: number, z: number): Vec3 {
  const p = n.at(u, y).p, vn = n.normal(u, y);
  // past the corner stands the side, which may be too short to have a normal of its own
  const v: Vec3 = Math.abs(u) < 1.99 ? vn : [0, 0, Math.sign(p[2])];
  const l = Math.hypot(v[0], v[2]);
  const [w, soft] = [p[2] + (v[2] / l) * out, 1.262];
  const e = Math.abs(w) - soft;
  return [p[0] + (v[0] / l) * out, p[1], e <= 0 || z <= soft ? w : Math.sign(w) * (soft + ((z - soft) * e) / (e + 0.03))];
}

/**
 * A rail swept round an end: its convex section `prof` ([y, how far out], from the bottom up, the first and
 * last points inside the skin), its pieces' paint `mats`, from u `from` to `to` (the nose's: 0..1 the face,
 * 1..2 the corner, 2..4 the side; the same mirrored when `from` is absent), within `z` of the centre line.
 */
export function rail(m: MeshBuilder, n: CabNose, prof: readonly Pt[], mats: readonly string[], to: number, o: { from?: number; z?: number } = {}): void {
  const z = o.z ?? 1.279;
  const from = o.from ?? -to;
  const inner = [-2, -1.67, -1.33, -1, -0.5, 0, 0.5, 1, 1.33, 1.67, 2];
  const us = [from, ...inner.filter((u) => u > from + 0.05 && u < to - 0.05), to];
  const ym = (prof[0]![0] + prof[prof.length - 1]![0]) / 2;
  const tip = n.at(0, ym).p[0];
  const at = (u: number, k: number): Vec3 => {
    const p = outAt(n, u, prof[k]![0], prof[k]![1], z);
    // an end on the side runs on a little over the joint with the body
    if ((u === from || u === to) && Math.abs(u) > 2) p[0] += Math.sign(p[0] - tip) * 0.012;
    return p;
  };
  for (let i = 0; i + 1 < us.length; i++) {
    const [a, b] = [us[i]!, us[i + 1]!];
    const mid = n.normal((a + b) / 2, ym);
    const o1: Vec3 = Math.abs(a + b) > 3.99 ? [0, mid[1], Math.sign(at(a, 0)[2])] : mid;
    const l = Math.hypot(o1[0], o1[2]);
    for (let k = 0; k + 1 < prof.length; k++) {
      const [dy, dout] = [prof[k + 1]![0] - prof[k]![0], prof[k + 1]![1] - prof[k]![1]];
      const nn: Vec3 = [(o1[0] / l) * dy, -dout, (o1[2] / l) * dy];
      const [p, q, r, s] = [at(a, k), at(b, k), at(b, k + 1), at(a, k + 1)];
      m.facets(mats[k]!, [p, q, r, p, r, s], nn);
    }
  }
  for (const [u, inside] of [[from, us[1]!], [to, us[us.length - 2]!]] as const) {
    const ring = prof.map((_, k) => at(u, k));
    const back = at(inside, 1);
    m.facets(mats[1]!, ring.slice(1, -1).flatMap((p, k) => [ring[0]!, p, ring[k + 2]!]), Math.abs(u) > 2 ? [ring[1]![0] - tip, 0, 0] : [ring[1]![0] - back[0], 0, ring[1]![2] - back[2]]);
  }
}

/** A flat rail's section: `h` high about y, `out` off the skin. */
export const flatRail = (y: number, h: number, out: number): Pt[] => [[y - h / 2, -0.012], [y - h / 2, out], [y + h / 2, out], [y + h / 2, -0.012]];

/** A level bar on a face from lat a to b, `h` high about y, standing `out` off the skin, bent with it in `k` pieces. */
export function barOn(m: MeshBuilder, n: CabNose, mat: string, a: number, b: number, y: number, h: number, out: number, k: number): void {
  const p = (lat: number, yy: number, o: number): Vec3 => outAt(n, n.uAt(lat, y), yy, o, 0);
  const e = 1e-9;
  for (let i = 0; i < k; i++) {
    const [l0, l1] = [a + ((b - a) * i) / k, a + ((b - a) * (i + 1)) / k];
    const nn = n.normal(n.uAt((l0 + l1) / 2, y), y);
    const quad = (q: [Vec3, Vec3, Vec3, Vec3], w: Vec3): void => m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], w);
    quad([p(l0, y - h / 2, out), p(l1, y - h / 2, out), p(l1, y + h / 2, out), p(l0, y + h / 2, out)], nn);
    quad([p(l0, y + h / 2, out), p(l1, y + h / 2, out), p(l1, y + h / 2, -0.01 - e), p(l0, y + h / 2, -0.01 - e)], [0, 1, 0]);
    quad([p(l0, y - h / 2, out), p(l1, y - h / 2, out), p(l1, y - h / 2, -0.01 - e), p(l0, y - h / 2, -0.01 - e)], [0, -1, 0]);
  }
  for (const [l, s] of [[a, -1], [b, 1]] as const) {
    const f = n.frameAt(l, y);
    const q = [p(l, y - h / 2, out), p(l, y + h / 2, out), p(l, y + h / 2, -0.01), p(l, y - h / 2, -0.01)] as const;
    m.facets(mat, [q[0], q[1], q[2], q[0], q[2], q[3]], [f.t[0] * s, f.t[1] * s, f.t[2] * s]);
  }
}

/** A flat rectangle painted on side `s`, bent where the side is: a panel joint, a stripe. */
export function sideMark(c: CityCtx, s: number, u0: number, u1: number, y0: number, y1: number, mat: string, proud = 0.004): void {
  const ys = [y0, ...new Set(c.frame.section.map(([, y]) => y).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6)), y1].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ys.length; i++) {
    const p = (u: number, y: number): Vec3 => sidePoint(c.frame, s, c.x(u), y, proud);
    flat(c.m(), mat, [p(u0, ys[i]!), p(u1, ys[i]!), p(u1, ys[i + 1]!), p(u0, ys[i + 1]!)], [0, 0, s]);
  }
}

/** The bright bar of a side window's sliding or hinged top, over shapedPane's dark one. */
export function ventBar(c: CityCtx, s: number, u0: number, u1: number, y: number): void {
  c.d.fit("vent bars", c.x((u0 + u1) / 2), () => sideMark(c, s, u0, u1, y - 0.011, y + 0.011, "frameSilver", 0.022));
}

/** The dark axle housing between the wheels: the arches are cut across the whole bus (BusDraft), which else shows daylight over them. */
export function axleHousing(c: CityCtx, u: number, half: number, y0: number, y1: number): void {
  c.d.fit("axle housings", c.x(u), () => block(c.m(), "under", c.x(u + half), c.x(u - half), y0, y1, -0.5, 0.5));
}

/** How a folding door's leaves look. */
export interface FoldingDoor {
  /** The leaves' shares of the doorway, tail first. */
  leaves: readonly number[];
  mat: string;
  /** Paint over the leaves and the frame above this height. */
  upper?: readonly [number, string];
  /** Each leaf's round-ended panes by height, their margin to the leaf's edge. */
  panes: ReadonlyArray<readonly [number, number]>;
  margin: number;
  /** A bright kicking plate up to this height. */
  kick?: number;
}

/**
 * The kit's door number `k` (BusDraft.door's doorway, cabin and distant model) with leaves of its own:
 * they lie on the leaning side, carry the livery and tall round-ended panes in rubber.
 */
export function foldingDoor(c: CityCtx, k: number, span: readonly [number, number], y: readonly [number, number], o: FoldingDoor): void {
  const door = c.d.fittings.filter((f) => f.group === "right doors")[k];
  if (!door) throw new Error(`no door ${k} to redraw`);
  const [x0, x1] = [c.x(span[1]), c.x(span[0])];
  const [a0, a1] = [x0 + 0.03, x1 - 0.05];
  const belt = c.frame.section.map(([, yy]) => yy).filter((yy, i, l) => yy > y[0] && yy < y[1] && l.indexOf(yy) === i).sort((a, b) => a - b);
  const on = (x: number, yy: number, out: number): Vec3 => sidePoint(c.frame, 1, x, yy, out);
  const sheet = (m: MeshBuilder, mat: string, xa: number, xb: number, ya: number, yb: number, out: number, depth: number): void => {
    const rows = [ya, ...belt.filter((v) => v > ya + 1e-6 && v < yb - 1e-6), yb];
    bentSlab(m, mat, rows.map((v): [Vec3, Vec3] => [on(xa, v, out), on(xb, v, out)]), [0, 0, -depth]);
  };
  const paint = (m: MeshBuilder, mat: string, xa: number, xb: number, ya: number, yb: number, out: number): void => {
    const rows = [ya, ...belt.filter((v) => v > ya + 1e-6 && v < yb - 1e-6), yb];
    for (let i = 0; i + 1 < rows.length; i++) flat(m, mat, [on(xa, rows[i]!, out), on(xb, rows[i]!, out), on(xb, rows[i + 1]!, out), on(xa, rows[i + 1]!, out)], [0, 0, 1]);
  };
  door.draw = () => {
    const m = c.m();
    m.scope("frame", () => {
      for (const [p, q] of [[x0, a0], [a1, x1]] as const) sideSlab(m, "black", c.frame, 1, p, q, y[0] - 0.02, y[1] + 0.03, 0.01);
      sideSlab(m, "black", c.frame, 1, a0, a1, y[1], y[1] + 0.03, 0.01);
      sideSlab(m, "frameSilver", c.frame, 1, a0, a1, y[0] - 0.025, y[0], 0.024);
    });
    const sum = o.leaves.reduce((a, b) => a + b, 0);
    openable(m, (mm, open) => {
      let at = a0;
      o.leaves.forEach((w, i) => {
        const [a, b] = [at + (i ? 0.016 : 0), at + ((a1 - a0) * w) / sum - (i + 1 < o.leaves.length ? 0.016 : 0)];
        at += ((a1 - a0) * w) / sum;
        const slide = (i < o.leaves.length / 2 ? -1 : 1) * (b - a);
        mm.moved(plugMove(open, 1, slide), () => {
          const edge = o.upper?.[0] ?? y[1];
          sheet(mm, o.mat, a, b, y[0], edge, 0.02, 0.014);
          if (o.upper) sheet(mm, o.upper[1], a, b, edge, y[1], 0.02, 0.014);
          if (o.kick) paint(mm, "frameSilver", a + 0.02, b - 0.02, y[0] + 0.02, o.kick, 0.025);
          for (const [p0, p1] of o.panes) {
            const r = (b - a) / 2 - o.margin;
            const [xm, ring] = [(a + b) / 2, (d: number): Pt[] => cornered([[-r - d, p0 - d, r * 1.1], [r + d, p0 - d, r * 1.1], [r + d, p1 + d, r * 1.1], [-r - d, p1 + d, r * 1.1]], 3)];
            const lay = (mat: string, d: number, out: number): void => flat(mm, mat, ring(d).map(([dx, yy]) => on(xm + dx, yy, out)), [0, 0, 1]);
            lay("black", 0.022, 0.0225);
            lay("glass", 0, 0.0245);
          }
          // the rubber behind the gap to the next leaf
          if (i + 1 < o.leaves.length) sheet(mm, "black", b - 0.02, b + 0.052, y[0] - 0.008, y[1] + 0.01, 0.002, 0.024);
        });
      });
    });
  };
}
