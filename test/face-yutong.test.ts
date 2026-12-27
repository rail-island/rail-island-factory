// The Yutong U10 (docs/models/recognisable-buses.md): what makes it recognisable from the front, the
// side and the rear stays on it in every livery, and it closes.

import { describe, expect, it } from "vitest";
import { yutongU10, yutongU10Spec } from "../generator/yutongU10";
import type { MeshBuilder } from "../generator/meshBuilder";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

function probe(m: MeshBuilder) {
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
  const sound = (): void => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
  };
  return { seen, sound };
}

describe("the Yutong U10", () => {
  it("stands on the maker's figures", () => {
    const s = yutongU10Spec();
    expect(s).toMatchObject({ length: 10.57, width: 2.55 });
    expect(s.axles[1]!.at - s.axles[0]!.at).toBeCloseTo(4.4, 3);
    expect(s.doors).toHaveLength(3);
  });

  describe.each([["mobiCascais", "body", "accent"], ["carris", "body", "body"], ["monbus", "body", "body"]])("in %s's paint", (livery, chin, tail) => {
    const { seen, sound } = probe(yutongU10({ livery }));

    it("has one black mask over the coloured panel, dipping in the middle, and two lamps in each pod", () => {
      expect(seen(0, 1, 0.3, 1.25)).toBe("mask");
      expect(seen(0, 1, 0.3, 0.94)).toBe("mask");
      expect(seen(0, 1, 1.0, 1.0)).toBe(chin);
      expect(seen(0, 1, 0, 1.8)).toBe("glass");
      for (const z of [-0.985, 0.985]) expect([0.79, 0.7, 0.61].map((y) => seen(0, 1, z, y))).toEqual(["lampHead", "black", "lampHead"]);
    });

    it("has the black tail window over the coloured lid and red wedges at the corners", () => {
      expect(seen(0, -1, 0.6, 2.2)).toBe("rearGlass");
      expect(seen(0, -1, 0.4, 1.2)).toBe(tail);
      for (const z of [-1.13, 1.13]) expect(seen(0, -1, z, 1.1)).toBe("lampRed");
    });

    it("keeps its budget and closes", sound);
  });
});
