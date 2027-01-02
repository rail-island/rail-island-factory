// What makes the double-stack well car recognisable (docs/models/us-freight.md, "Well car"): the creased
// side plate with its sloping ends over tucked-in trucks, the open well, the low end platforms with their
// posts, the long number panel holding its lettering, the hand brake on the B end and the two containers.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { wellCar, wellCarLod, WELL_LENGTH } from "../generator/usWellCar";
import { LOD_GLASS } from "../generator/lodKit";
import { insideSeen } from "./collision";

const read = (m: MeshBuilder, loads: boolean) => {
  const { json, bin } = parseGlb(m.toGlb("t"));
  return collectTriangles(json, bin, { loads });
};
type Tris = ReturnType<typeof read>;
const model = wellCar(), empty = read(model, false), full = read(model, true);
const points = (tris: Tris, mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const span = (v: readonly number[]): [number, number] => [v.reduce((a, b) => Math.min(a, b), Infinity), v.reduce((a, b) => Math.max(a, b), -Infinity)];

/** What a line along axis `k` meets at the two other coordinates (in axis order), from the positive end inward. */
function along(tris: Tris, k: 0 | 1 | 2, u: number, v: number): Array<{ material: string; at: number }> {
  const a = k === 0 ? 1 : 0, b = k === 2 ? 1 : 2;
  const hits: Array<{ material: string; at: number }> = [];
  for (const t of tris) {
    const [p, q, r] = t.p;
    const den = (q[a] - p[a]) * (r[b] - p[b]) - (r[a] - p[a]) * (q[b] - p[b]);
    if (Math.abs(den) < 1e-10) continue;
    const s = ((u - p[a]) * (r[b] - p[b]) - (r[a] - p[a]) * (v - p[b])) / den;
    const w = ((q[a] - p[a]) * (v - p[b]) - (u - p[a]) * (q[b] - p[b])) / den;
    if (s < 0 || w < 0 || s + w > 1) continue;
    hits.push({ material: t.material, at: p[k] + (q[k] - p[k]) * s + (r[k] - p[k]) * w });
  }
  return hits.sort((x, y) => y.at - x.at);
}
/** The foot of the side plate at x on side s. */
const foot = (x: number, s: number) => {
  for (let v = 0.2; v < 1.2; v += 0.005) if (along(empty, 2, x, v).some((h) => h.material === "wcYellow" && s * h.at > 1.4)) return v;
  return 9;
};

describe("the double-stack well car", () => {
  it("keeps to the budget with both containers, without coplanar faces or open backs", () => {
    expect(model.budgetTriangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(model.toGlb("t"))).toEqual([]);
    for (const tris of [empty, full])
      for (const dir of [[0, 0.1, 1], [0, 0.1, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05], [1, 0.05, 0.1], [-0.1, 0.05, -1], [0.6, 0.6, 1], [-0.6, 0.6, -1]] as const)
        expect(insideSeen(tris.map((t) => t.p), [...dir], 0.04), dir.join(",")).toEqual([]);
  });

  it("slopes its side plate up over trucks tucked under the girder, and leans it in below the crease", () => {
    for (const s of [1, -1]) for (const e of [1, -1]) {
      expect(foot(e * 3, s)).toBeCloseTo(0.27, 1);
      expect(foot(e * 6.7, s)).toBeGreaterThan(0.45);
      expect(foot(e * 6.7, s)).toBeLessThan(0.6);
      expect(foot(e * 7.6, s)).toBeCloseTo(0.76, 1);
    }
    const out = (v: number) => along(empty, 2, 1.5, v)[0]!.at;
    expect(out(1.05) - out(0.35)).toBeGreaterThan(0.05);
    // 33 in wheels spanning 2.57 m round 7.65 m: the inner ones reach in beside the slope, the outer ones end short of the platform's post
    const wheels = points(empty, "wcTread").map((p) => Math.abs(p[0]));
    expect(span(wheels)[0]).toBeCloseTo(6.37, 1);
    expect(span(wheels)[1]).toBeCloseTo(8.93, 1);
    expect(model.rig!.supports).toHaveLength(2);
  });

  it("is open between its floor's cross-bearers", () => {
    const open = (x: number, z: number) => along(empty, 1, x, z).length === 0;
    for (const x of [-5, -3, -1, 1, 3, 5]) expect(open(x + 0.3, 0), `${x}`).toBe(true);
    for (const x of [-3.97, -1.98, 0, 1.98, 3.97]) expect(open(x, 0.5), `${x}`).toBe(false);
  });

  it("ends in low platforms with thin posts, none as high as the old ladders", () => {
    for (const e of [1, -1]) {
      const deck = along(empty, 1, e * 9.05, 0.02)[0]!;
      expect(deck.material).toBe("wcGrate");
      expect(deck.at).toBeCloseTo(1.15, 1);
      const posts = points(empty, "wcYellow").filter((p) => e * p[0] > 8.7);
      expect(span(posts.map((p) => p[1]))[1]).toBeLessThan(2);
      expect(span(posts.map((p) => p[1]))[1]).toBeGreaterThan(1.9);
    }
    // nothing but the couplers beyond the platform's posts and the brake wheel
    expect(span(empty.flatMap((t) => t.p.map((p) => p[0])))[1]).toBeCloseTo(WELL_LENGTH / 2, 2);
  });

  it("flares the raised walkways out over the well's ends", () => {
    for (const s of [1, -1]) for (const e of [1, -1]) {
      const at = (v: number) => along(empty, 2, e * 6.7, v).filter((h) => h.material === "wcYellow").map((h) => s * h.at).reduce((a, b) => Math.max(a, b), 0);
      expect(at(1.4) - at(1.2)).toBeGreaterThan(0.05);
    }
  });

  it("holds DTTX 455501 inside one long black panel on both sides", () => {
    for (const s of [1, -1]) {
      const u = (p: readonly number[]) => s * p[0]!;
      const panel = points(empty, "wcPanel").filter((p) => s * p[2] > 1.4 && u(p) < 0);
      const text = points(empty, "cWhite").filter((p) => s * p[2] > 1.4 && u(p) < -2 && u(p) > -5.5);
      const [pu, pv, tu, tv] = [span(panel.map(u)), span(panel.map((p) => p[1])), span(text.map(u)), span(text.map((p) => p[1]))];
      expect(pu[1] - pu[0]).toBeCloseTo(2.58, 1);
      expect(tu[0]).toBeGreaterThan(pu[0] + 0.02);
      expect(tu[1]).toBeLessThan(pu[1] - 0.02);
      expect(tv[0]).toBeGreaterThan(pv[0] + 0.01);
      expect(tv[1]).toBeLessThan(pv[1] - 0.01);
      // the red TTX mark right of the middle
      const red = points(empty, "wcRed").filter((p) => s * p[2] > 1.4).map(u);
      expect(span(red)[0]).toBeCloseTo(2.34, 1);
      expect(span(red)[1]).toBeCloseTo(3.7, 1);
    }
  });

  it("carries the hand brake on the B end alone, its wheel under 2.1 m", () => {
    const w = points(empty, "wcWheel");
    expect(w.every((p) => p[0] < -9.2 && p[2] < -0.6)).toBe(true);
    expect(span(w.map((p) => p[1]))[1]).toBeLessThan(2.1);
  });

  it("stacks two corrugated containers on connectors, doors at the B end", () => {
    const [blue, red] = [points(full, "cBlue"), points(full, "cRed")];
    expect(span(red.map((p) => p[1]))[0] - span(blue.map((p) => p[1]))[1]).toBeLessThan(0.03);
    expect(points(empty, "cBlue")).toEqual([]);
    const z = full.filter((t) => t.material === "cRed" && t.p.every((p) => p[2] > 1.17) && span(t.p.map((p) => p[1]))[1] - span(t.p.map((p) => p[1]))[0] > 2);
    expect(new Set(z.flatMap((t) => t.p.map((p) => Math.round(p[2] * 1000)))).size).toBeGreaterThan(1);
    expect(span(points(full, "steel").map((p) => p[0]))[1]).toBeLessThan(-6);
  });

  it("keeps the shape from afar within 100 triangles", () => {
    const lod = wellCarLod(), tris = read(lod, true);
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
    for (const mat of ["wcYellow", "wcGrate", "wcPanel", "wcRed", "cBlue", "cRed"]) expect(tris.some((t) => t.material === mat), mat).toBe(true);
    expect(tris.some((t) => t.material !== LOD_GLASS && /glass|window|rubber|lamp|number/i.test(t.material))).toBe(false);
  });
});
