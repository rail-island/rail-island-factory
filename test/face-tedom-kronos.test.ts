// The TEDOM Kronos 123 (docs/models/recognisable-buses.md): what makes it recognisable and tells it from the
// C 12, what its fuels and liveries change, and that every one closes in its budget.

import { describe, expect, it } from "vitest";
import { KRONOS_PARAMS, tedomKronos, tedomKronosLod } from "../generator/worldBuses2";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

const LENGTH = 11.99;

function load(params: Record<string, string>) {
  const m = tedomKronos(params);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at (h, y), looking along axis `k` from its `end` side; h runs along the other horizontal axis. */
  const seen = (k: 0 | 2, end: 1 | -1, h: number, y: number): string => {
    const j = 2 - k;
    let [best, mat] = [-Infinity, ""];
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[j]! - a[j]!) * (c[1] - a[1]) - (c[j]! - a[j]!) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((h - a[j]!) * (c[1] - a[1]) - (c[j]! - a[j]!) * (y - a[1])) / area;
      const v = ((b[j]! - a[j]!) * (y - a[1]) - (h - a[j]!) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = end * (a[k]! + u * (b[k]! - a[k]!) + v * (c[k]! - a[k]!));
      if (d > best) [best, mat] = [d, t.material];
    }
    return mat;
  };
  const top = Math.max(...ts.flatMap((t) => t.p.map((p) => p[1]!)));
  return { m, glb, ts, seen, top };
}

describe("the TEDOM Kronos 123", () => {
  const cng = load({});
  const diesel = load({ livery: "praha", fuel: "diesel" });

  it("has the display in a box of its own, the body's colour between it and the windscreen, and black wedges under the corners", () => {
    expect(cng.seen(0, 1, 0.98, 2.5)).toBe("mask");
    expect(cng.seen(0, 1, 0.3, 2.41)).toBe("nose");
    expect(cng.seen(0, 1, 0, 1.9)).toBe("glass");
    expect(cng.seen(0, 1, 0.3, 0.42)).toBe("nose");
    for (const e of [-1, 1]) expect(cng.seen(0, 1, e * 1.15, 0.38)).toBe("chin");
  });

  it("has three lamps rising outwards at each corner", () => {
    for (const e of [-1, 1]) expect([[0.8, 0.7], [0.94, 0.725], [1.09, 0.755]].map(([z, y]) => cng.seen(0, 1, e * z!, y!))).toEqual(["lampAmber", "lampHead", "lampHead"]);
  });

  it("has a louvred door left of the rear window and three lamps a side in dark housings", () => {
    expect(cng.seen(0, -1, 0.5, 2.1)).toBe("glassDark");
    expect(["panel", "grille"]).toContain(cng.seen(0, -1, -0.7, 2.1));
    for (const e of [-1, 1]) {
      expect([1.235, 1.01, 0.785].map((y) => cng.seen(0, -1, e * 1.135, y))).toEqual(["lampRed", "lampAmber", "lampHead"]);
      expect(cng.seen(0, -1, e * 1.04, 0.9)).toBe("panel");
    }
  });

  it("carries the gas bottles' hood on CNG alone", () => {
    expect(cng.top).toBeCloseTo(3.333, 2);
    expect(diesel.top).toBeLessThan(3.2);
  });

  it("has three doors, BusLine's bus two", () => {
    const behind = (b: ReturnType<typeof load>): string => b.seen(2, 1, LENGTH - 10.0, 0.8);
    expect(["frame", "glass", "rubber"]).toContain(behind(cng));
    expect(behind(load({ livery: "busline" }))).toBe("stripe");
  });

  it("closes within its budget, near and far, in every livery and fuel", () => {
    for (const { value: livery } of KRONOS_PARAMS[0]!.values) for (const fuel of ["cng", "diesel"]) {
      const { m, glb, ts } = load({ livery, fuel });
      const name = `${livery} ${fuel}`;
      expect(m.exteriorTriangleCount(), name).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
      expect(tedomKronosLod({ livery, fuel }).triangleCount(), name).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), name).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${name} ${d}`).toEqual([]);
    }
  }, 60_000);
});
