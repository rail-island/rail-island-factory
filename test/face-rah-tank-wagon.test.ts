// The Rah tank wagon (generator/rahTankWagon.ts, docs/models/recognisable-trains.md): what makes it
// that wagon and not a tube on a flat car stays on it, on both sides and both ends.

import { describe, expect, it } from "vitest";
import { RAH, RAH_NUMBER, rahTankWagon, rahTankWagonLod } from "../generator/rahTankWagon";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { uicCheckDigit } from "../generator/csdCoaches";
import { glbStats } from "../generator/glbStats";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen, type V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Rah tank wagon", () => {
  const m = rahTankWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("rah", "rah").root);
  /** The first material a ray along `axis` meets from the side `from`, at the two other coordinates (in x, y, z order); null where it passes. */
  const seen = (axis: 0 | 2, from: 1 | -1, p: number, y: number): string | null => {
    const o = axis === 0 ? 2 : 0;
    let [best, mat]: [number, string | null] = [-Infinity, null];
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[o]! - a[o]!) * (c[1] - a[1]) - (c[o]! - a[o]!) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((p - a[o]!) * (c[1] - a[1]) - (c[o]! - a[o]!) * (y - a[1])) / area;
      const v = ((b[o]! - a[o]!) * (y - a[1]) - (p - a[o]!) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = from * (a[axis]! + u * (b[axis]! - a[axis]!) + v * (c[axis]! - a[axis]!));
      if (d > best) [best, mat] = [d, t.material];
    }
    return mat;
  };

  it("keeps the painted figures: length, pivots, wheelbase, volume and a valid number", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(12.79, 3);
    expect(s.max[0] + s.min[0]).toBeCloseTo(0, 3);
    expect(s.min[1]).toBeCloseTo(0, 5);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
    expect(s.max[1]).toBeLessThanOrEqual(4.7);
    const axles = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id)).map((n) => (n.min![0] + n.max![0]) / 2).sort((a, b) => a - b);
    expect(axles.map((x) => Math.round(x * 100) / 100)).toEqual([-4.6, -2.6, 2.6, 4.6]);
    // 39,000 l: the cylinder and two half ellipsoids
    const litres = 1000 * Math.PI * RAH.radius ** 2 * (2 * RAH.join + (4 / 3) * RAH.dish);
    expect(Math.abs(litres - 39000)).toBeLessThan(600);
    expect(uicCheckDigit(RAH_NUMBER)).toBe(Number(RAH_NUMBER.slice(-1)));
  });

  it("is a round vessel with the band at the same height along the side and across both dished ends", () => {
    expect(RAH.sides).toBeGreaterThanOrEqual(32);
    for (const s of [-1, 1] as const) {
      for (const x of [-4.2, -2.0, 2.2, 4.4]) {
        expect(seen(2, s, x, 2.44)).toBe("band");
        expect(seen(2, s, x, 2.2)).toBe("tank");
      }
      for (const z of [-0.7, -0.15, 0.15, 0.7]) expect(seen(0, s, z, 2.44)).toBe("band");
      expect(seen(0, s, 0.15, 2.0)).toBe("tank");
      expect(seen(0, s, 0.15, 1.45)).toBe("belly");
    }
  });

  it("wears the sunshade over the crown, past both dished ends' joins", () => {
    for (const s of [-1, 1] as const) {
      for (const x of [-4.9, -3.5, 2.0, 4.9]) expect(seen(2, s, x, 2.9)).toBe("shade");
    }
    const shade = nodes.filter((n) => n.id.startsWith("sunshade/"));
    expect(Math.max(...shade.map((n) => n.max![0]))).toBeGreaterThan(RAH.join + 0.2);
    expect(Math.min(...shade.map((n) => n.min![1]))).toBeGreaterThan(RAH.band[1]);
  });

  it("has the dome, the ladder left of it seen from +z, and the number board at the reader's left on both sides", () => {
    expect(seen(2, 1, RAH.dome.x, 3.95)).toBe("tank");
    expect(RAH.ladder[1]).toBeLessThan(RAH.dome.x - RAH.dome.r);
    for (const s of [-1, 1] as const) {
      expect(seen(2, s, RAH.ladder[1] - 0.017, 2.0)).toBe("tank");
      // the hazard plate stands inward of the number board
      expect(["band", "ink"]).toContain(seen(2, s, s * -2.36, 1.3));
      expect(seen(2, s, s * -2.5, 1.3)).toBe("ink");
      expect(nodes.some((n) => n.id.startsWith(`${s > 0 ? "right" : "left"}-side-boards/number-board/`))).toBe(true);
    }
  });

  it("lies on an open frame: no deck at the bare end, the platform and its railing at the other", () => {
    // straight down through the frame between its members, beyond the vessel
    const through = (x: number, z: number) => ts.some((t) => {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(area) < 1e-9) return false;
      const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
      const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
      return u >= 0 && v >= 0 && u + v <= 1 && a[1] > 0.9;
    });
    expect(through(-5.4, 0.8)).toBe(false);
    expect(through(-5.4, 0)).toBe(false);
    expect(nodes.filter((n) => n.id.startsWith("brake-platform/")).every((n) => n.min![0] > 5)).toBe(true);
    expect(seen(0, 1, 0.9, 2.17)).toBe("ink");
    expect(seen(0, -1, 0.9, 2.17)).not.toBe("ink");
    for (const s of [-1, 1] as const) for (const z of [-0.875, 0.875]) expect(seen(0, s, z, 1.02)).toBe("red");
  });

  it("closes, does not flicker and stays within the budget, the distant model too", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
    const low = rahTankWagonLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("test", "vehicle"))).toEqual([]);
    for (const d of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[]) expect(insideSeen(ts.map((t) => t.p as [V3, V3, V3]), d, 0.04)).toEqual([]);
  });
});
