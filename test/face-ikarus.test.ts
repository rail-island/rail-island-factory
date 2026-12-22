// The Ikarus 260 and 280 (generator/ikarus200.ts, docs/models/recognisable-buses.md): what makes the
// 200 series recognisable from the front, the side and the rear stays on both, and closes.

import { describe, expect, it } from "vitest";
import { worldBus } from "../generator/worldBusKit";
import { ikarus260Spec, ikarus280Spec } from "../generator/worldBuses";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

describe.each([["260", ikarus260Spec, 11, 3], ["280", ikarus280Spec, 16.5, 4]] as const)("the Ikarus %s", (_n, spec, length, doors) => {
  const s = spec();
  const m = worldBus(s);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at (z, y) looking along x at the nose (+1) or the tail (-1). */
  const seen = (end: 1 | -1, z: number, y: number): string => {
    let [best, mat] = [-Infinity, ""];
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((z - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (y - a[1])) / area;
      const v = ((b[2] - a[2]) * (y - a[1]) - (z - a[2]) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const x = end * (a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]));
      if (x > best) [best, mat] = [x, t.material];
    }
    return mat;
  };

  it("has the divided windscreen over the apron, the black lamp panel and the bumper in three parts", () => {
    for (const z of [-1.05, -0.3, 0.3, 1.05]) expect(seen(1, z, 2.3)).toBe("glass");
    expect(seen(1, 0, 2.3)).toBe("frameSilver");
    expect(seen(1, 0.6, 1.4)).toBe("body");
    for (const z of [-1.08, 1.08]) expect(seen(1, z, 0.84)).toBe("black");
    for (const z of [-0.91, 0.91]) expect(seen(1, z, 0.935)).toBe("lampHead");
    expect([-0.65, -0.46, 0.46, 0.65].map((z) => seen(1, z, 0.65))).toEqual(["bumper", "black", "black", "bumper"]);
  });

  it("has the rear window across the whole tail and a lamp row either side, no engine grille", () => {
    for (const z of [-1.05, 0, 1.05]) expect(seen(-1, z, 2.4)).toBe("glass");
    expect([0, 0.5, 0.9].map((z) => seen(-1, z, 1.45))).toEqual(["body", "body", "body"]);
    for (const e of [-1, 1]) expect([1.005, 0.85, 0.695].map((z) => seen(-1, e * z, 0.89))).toEqual(["lampAmber", "lampRed", "lampHead"]);
  });

  it("has its four-leaf doors, keeps its length and budget, and closes", () => {
    expect(s.doors).toHaveLength(doors);
    expect(s.door.leaves).toBe(4);
    const xs = ts.filter((t) => t.material === "body").flatMap((t) => t.p.map((p) => p[0]!));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(length, 2);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
  });

  it("changes only colours with the livery", () => {
    const blue = spec({ livery: "bkv" });
    expect(Object.keys(blue.livery).sort()).toEqual(Object.keys(s.livery).sort());
    expect(blue.livery.body).not.toBe(s.livery.body);
  });
});
