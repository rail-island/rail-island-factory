// The Skoda 14Tr and 15Tr (generator/skodaTr.ts, docs/models/recognisable-buses.md): what makes the
// two trolleybuses recognisable from the front, the side and the rear stays on both, and closes.

import { describe, expect, it } from "vitest";
import { worldBus } from "../generator/worldBusKit";
import { skoda14trSpec, skoda15trSpec } from "../generator/worldBuses";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

describe.each([["14Tr", skoda14trSpec, 11.34, 3], ["15Tr", skoda15trSpec, 17.4, 4]] as const)("the Skoda %s", (_n, spec, length, doors) => {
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

  it("has the two-pane windscreen under the painted header, the lamps on the cream panel and the black bumper", () => {
    for (const z of [-0.95, -0.2, 0.2, 0.95]) expect(seen(1, z, 2.35)).toBe("glass");
    expect(seen(1, 0, 2.35)).toBe("frameSilver");
    for (const z of [-0.75, 0.75]) expect(seen(1, z, 2.85)).toBe("body");
    expect(seen(1, 0.5, 1.15)).toBe("body");
    for (const z of [-0.85, 0.85]) expect(seen(1, z, 0.875)).toBe("lampHead");
    for (const z of [-1, -0.3, 0.3, 1]) expect(seen(1, z, 0.56)).toBe("black");
  });

  it("has the wide rear window, the two rope retrievers on the red band and paired lamps", () => {
    for (const z of [-1, -0.6, 0.6, 1]) expect(seen(-1, z, 2.3)).toBe("glass");
    for (const z of [-0.32, 0.32]) expect(seen(-1, z, 1.45)).toBe("black");
    expect(seen(-1, 0, 1.5)).toBe("red");
    for (const e of [-1, 1]) expect([1.05, 0.82].map((z) => seen(-1, e * z, 1.02))).toEqual(["lampAmber", "lampHead"]);
  });

  it("has its two-leaf doors, keeps its length and budget, and closes", () => {
    expect(s.doors).toHaveLength(doors);
    expect(s.door.leaves).toBe(2);
    const xs = ts.filter((t) => t.material === "body" || t.material === "red").flatMap((t) => t.p.map((p) => p[0]!));
    expect(Math.abs(Math.max(...xs) - Math.min(...xs) - length)).toBeLessThan(0.1);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0, 0.4, 1], [-0.6, 0.4, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
  });
});
