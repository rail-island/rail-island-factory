// The end of a tapering tram body on the Tram builder (tramKit.ts) as one painted surface
// (cabNose.ts): a face of any plan and rake, its corners, and the cab sides running straight back
// to the body volume at one plane. Under the face the skirt is cut away for the coupler and the
// hollow is closed in dark. Used by the Tatra KT4 (tatraKt4.ts) and the GT4 (gt4Stuttgart.ts).
//
// `d` is metres back from the tip, `lat` metres from the centre line, the viewer's right positive
// as seen from ahead of that end (the tram's left at the front, its right at the rear).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Volume } from "./csdCoachParts.ts";
import { sectionHalf, lerp } from "./csdCoachParts.ts";
import { CabNose, NOSE_HOLE, type NoseLayer, type Pt } from "./cabNose.ts";
import { edgeAt } from "./seriesCab.ts";
import { patch } from "./facePatch.ts";

/** The shape of one end, in metres. */
export interface TramEndShape {
  /** Where the body volume takes over. */
  join: number;
  /** The centre line: [y, d], from the body's underside at the join to its roof there. */
  profile: Pt[];
  /** Where the face's corners end and the straight cab sides begin: the half width by height, [y, lat]. */
  face: Pt[];
  /** The corner's share of that half width. */
  corner: number;
  /** The plan: how far a point `t` (0 the middle, 1 the corner's end) lies behind the middle. */
  plan: (t: number) => number;
  /** The skirt's front edge under the face, [y, d], ascending: nothing hangs ahead of it below its last height. */
  cut: Pt[];
  cols: [number, number, number, number];
}

export class TramEnd {
  readonly n: CabNose;

  /**
   * @param tip the end's Factory x.
   * @param v the body volume that ends `join` behind it: its section and plan there give the end's.
   * @param bands the paint from the foot up: [the band's head, material].
   */
  constructor(readonly m: MeshBuilder, readonly e: 1 | -1, readonly tip: number, v: Volume, readonly s: TramEndShape, bands: Array<[number, string]>, roof: string) {
    const k = lerp(v.plan, tip - e * s.join) / Math.max(...v.section.map((p) => Math.abs(p[0])));
    const [y0, y1] = [s.profile[0]![0], s.profile[s.profile.length - 1]![0]];
    const cuts = [y0, ...v.section.map((p) => p[1]), ...s.profile.map((p) => p[0]), ...s.face.map((p) => p[0]), ...s.cut.map((p) => p[0]), ...bands.map((b) => b[0]), y1]
      .filter((y) => y >= y0 - 1e-9 && y <= y1 + 1e-9).sort((a, b) => a - b);
    const rows = cuts.filter((y, i) => i === 0 || y - cuts[i - 1]! > 0.004);
    const half = rows.map((y): Pt => [y, sectionHalf(v.section, Math.min(Math.max(y, y0 + 1e-6), y1 - 1e-6)) * k]);
    const top = s.cut[s.cut.length - 1]![0];
    const layers: NoseLayer[] = bands.slice(1).map(([y, mat], i) => ({ mat, name: `${mat} band`, where: { y: [bands[i]![0], y] }, inside: (q) => q.y >= bands[i]![0] && q.y <= y }));
    layers.push({ mat: NOSE_HOLE, name: "opening", where: { y: [y0, top] }, inside: (q) => q.y < top && q.d < edgeAt(s.cut, q.y) });
    this.n = new CabNose(m, {
      e, xTip: e * tip, dJoin: s.join, dSide: s.join, profile: s.profile, half, rows,
      corner: s.face.map(([y, h]): Pt => [y, h * s.corner]), planInset: half.map(([y, h]): Pt => [y, h - Math.min(h, edgeAt(s.face, y))]),
      base: bands[0]![1], capTop: roof, noBottomCap: true, cols: s.cols, tolerance: 0.015, layers,
      reshape: (lat, y) => edgeAt(s.profile, y) + s.plan(Math.min(1, lat / Math.min(edgeAt(s.face, y), edgeAt(half, y)))),
    });
  }

  /** The Factory x of a point `d` behind the tip. */
  x(d: number): number {
    return this.tip - this.e * d;
  }

  /** The surface's u where it lies `d` behind the tip on the side `sg` (+1 / -1), at height y. */
  u(sg: number, d: number, y: number): number {
    let [a, b] = [0, 3];
    for (let i = 0; i < 30; i++) {
      const c = (a + b) / 2;
      if (this.n.at(c, y).d < d) a = c;
      else b = c;
    }
    return (sg * (a + b)) / 2;
  }

  /** The surface, and the hollow under the face: its ceiling, its back wall along the skirt's edge, the floor back to the join. */
  draw(): void {
    const { n, m, s } = this;
    n.draw();
    m.scope("underside", () => {
      const top = s.cut[s.cut.length - 1]!;
      const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3) => m.facets("underframe", [a, b, c, a, c, d], out);
      // the two skins' points `d` behind the tip at height y
      const pair = (d: number, y: number): [Vec3, Vec3] => [n.at(this.u(-1, d, y), y).p, n.at(this.u(1, d, y), y).p];
      const uTop = this.u(1, top[1], top[0] - 1e-4), K = 20;
      const rim = Array.from({ length: 2 * K + 1 }, (_, i) => n.at((uTop * (i - K)) / K, top[0]).p);
      m.facets("underframe", rim.slice(2).flatMap((p, i) => [rim[0]!, rim[i + 1]!, p]), [0, -1, 0]);
      for (let i = 0; i + 1 < s.cut.length; i++) {
        const [lo, hi] = [s.cut[i]!, s.cut[i + 1]!];
        const [[a, b], [c, d]] = [pair(lo[1], lo[0]), pair(hi[1], hi[0])];
        quad(a, b, d, c, [this.e, -0.5, 0]);
      }
      const [[a, b], [c, d]] = [pair(s.cut[0]![1], n.yBot), [n.at(-4, n.yBot).p, n.at(4, n.yBot).p]];
      quad(a, b, d, c, [0, -1, 0]);
    });
  }

  /** A convex patch whose corners are given as [d, y] on the side `sg`. */
  sidePatch(mat: string, sg: number, poly: readonly Pt[], proud: number): void {
    patch(this.m, this.n, mat, poly.map(([d, y]): Pt => [this.u(sg, d, y), y]), proud);
  }

  /** A flat box on the side `sg`, centred `d` behind the tip: `w` along, `h` up. */
  sideBox(mat: string, sg: number, d: number, y: number, w: number, h: number, proud: number, depth: number): void {
    const u = this.u(sg, d, y);
    const p = this.n.at(u, y).p, q = this.n.normal(u, y);
    const k = Math.hypot(q[0], q[2]), [nx, nz] = [q[0] / k, q[2] / k];
    const at = (a: number, b: number): Vec3 => [p[0] + nx * proud - nz * a, y + b, p[2] + nz * proud + nx * a];
    this.m.slab(mat, [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], [-nx * depth, 0, -nz * depth]);
  }

  /** A mirror on an arm from the cab side `sg` at [d, y] out to its head, at `head` [d, y, metres beyond the skin]. */
  mirror(sg: number, root: Pt, head: readonly [number, number, number], size: Pt, arm: string, shell: string): void {
    const { m, n } = this;
    const a = n.at(this.u(sg, root[0], root[1]), root[1]).p;
    const z = Math.sign(a[2]) * (Math.abs(a[2]) + head[2]);
    const c: Vec3 = [this.x(head[0]), head[1], z];
    const mid: Vec3 = [(a[0] + 3 * c[0]) / 4, head[1] + size[1] / 2 + 0.1, (a[2] + 3 * z) / 4];
    m.scope("arm", () => { m.rod(arm, a, mid, 0.014, 5); m.rod(arm, mid, [c[0], c[1] + size[1] / 2 - 0.02, z], 0.014, 5); });
    m.scope("head", () => {
      const ring = Array.from({ length: 8 }, (_, i): Vec3 => { const t = ((i + 0.5) * Math.PI) / 4; const f = (v: number) => Math.sign(v) * Math.min(1, Math.abs(v) * 1.25); return [c[0] + this.e * 0.03, c[1] + (f(Math.sin(t)) * size[1]) / 2, z + (f(Math.cos(t)) * size[0]) / 2]; });
      m.slab(shell, ring, [-this.e * 0.05, 0, 0]);
    });
  }
}

/** A rounded rectangle about (0, 0), for a plate on a face. */
export const roundRect = (w: number, h: number, r: number, k = 2): Pt[] =>
  ([[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]] as const).flatMap(([a, b, deg]) =>
    Array.from({ length: k + 1 }, (_, i): Pt => { const t = ((deg + (90 * i) / k) * Math.PI) / 180; return [a * (w / 2 - r) + r * Math.cos(t), b * (h / 2 - r) + r * Math.sin(t)]; }));
