// The Habis sliding-wall wagon (generator/habisWagon.ts, docs/models/freight-wagons.md): what the
// photographs show and the first model lacked stays on it - three sliding walls a side with their
// joints and locking bars, the end standing back between leaning posts under the overhanging roof,
// the shallow dark sill behind the running rail, the leaf-spring bogies.

import { describe, expect, it } from "vitest";
import { HABIS, HABIS_PARAMS, habisSlidingWallWagon, habisSlidingWallWagonLod } from "../generator/habisWagon";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen, type V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Habis sliding-wall wagon", () => {
  const m = habisSlidingWallWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("habis", "habis").root);
  /** The first surface met from the side `from` along `axis` at (u, y): its material and how far out it lies. */
  const seen = (axis: 0 | 2, from: number, u: number, y: number): { mat: string; d: number } => {
    const k = axis === 2 ? 0 : 2;
    let best = { mat: "", d: -Infinity };
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[k] - a[k]) * (c[1] - a[1]) - (c[k] - a[k]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const p = ((u - a[k]) * (c[1] - a[1]) - (c[k] - a[k]) * (y - a[1])) / area;
      const q = ((b[k] - a[k]) * (y - a[1]) - (u - a[k]) * (b[1] - a[1])) / area;
      if (p < 0 || q < 0 || p + q > 1) continue;
      const d = from * (a[axis] + p * (b[axis] - a[axis]) + q * (c[axis] - a[axis]));
      if (d > best.d) best = { mat: t.material, d };
    }
    return best;
  };

  it("has three sliding walls a side, each of eight panels, parted by a dark joint", () => {
    for (const s of [1, -1]) {
      const side = s > 0 ? "right" : "left";
      for (const w of [1, 2, 3]) expect(nodes.filter((n) => n.id.startsWith(`body/wall-${w}/${side}-side/posts/`)).length, `wall ${w}`).toBe(7);
      expect(nodes.some((n) => n.id.startsWith("body/wall-4/"))).toBe(false);
      for (const x of [-HABIS.joint, HABIS.joint]) {
        const slot = seen(2, s, x, 2.9);
        expect(slot.mat, `joint ${x}`).toBe("shade");
        expect(slot.d).toBeLessThan(HABIS.face - 0.04);
      }
      // the panels lie behind their frame
      expect(seen(2, s, s * 5.33, 2.4)).toMatchObject({ mat: "wall" });
      expect(seen(2, s, s * 5.33, 2.4).d).toBeLessThan(seen(2, s, s * 5.33, 1.22).d - 0.02);
      // the white bars beside both joints
      expect(seen(2, s, s * -3.9, 2).mat).toBe("bar");
      expect(seen(2, s, s * -3.575, 2).mat).toBe("bar");
      expect(seen(2, s, s * 3.62, 2.7).mat).toBe("bar");
    }
  });

  it("stands its end back between two leaning posts under the overhanging roof", () => {
    for (const e of [1, -1]) {
      // the sheet lies well behind the posts, between them and outside them
      for (const z of [0, 1.1]) expect(seen(0, e, z, 2.6).d, `sheet ${z}`).toBeLessThan(HABIS.posts - 0.35);
      for (const s of [1, -1]) {
        // the posts spread downwards
        expect(seen(0, e, s * 0.4, 3.7).d).toBeCloseTo(HABIS.posts, 2);
        expect(seen(0, e, s * 0.7, 1.4).d).toBeCloseTo(HABIS.posts, 2);
        expect(seen(0, e, s * 0.4, 1.4).d).toBeLessThan(HABIS.posts - 0.35);
        // the edges of the walls and roof stand proud of the sheet
        expect(seen(0, e, s * 1.44, 2.6).d).toBeGreaterThan(HABIS.recess + 0.25);
      }
      // the arch closes over the opening
      expect(seen(0, e, 0, 4.02).d).toBeCloseTo(HABIS.posts, 2);
    }
    const cover = nodes.filter((n) => n.id.startsWith("body/ridge/"));
    expect(Math.max(...cover.map((n) => n.max![0]!))).toBeGreaterThan(HABIS.posts);
  });

  it("carries a shallow sill behind the running rail, darker than the walls", () => {
    for (const s of [1, -1]) {
      const web = seen(2, s, s * 4.6, 0.75);
      const rail = seen(2, s, s * 4.6, 1.0);
      expect(web.mat).toBe("frame");
      expect(rail.d - web.d).toBeGreaterThan(0.2);
      // the belly ends between the bogies: daylight beside it
      expect(seen(2, s, 6.7, 0.5).d).toBe(-Infinity);
    }
    const light = (mat: string) => ts.find((t) => t.material === mat)!.color.reduce((q, v) => q + v, 0);
    expect(light("frame")).toBeLessThan(light("wall"));
  });

  it("rides on leaf springs hung from links, a cap on every axle box", () => {
    for (const k of [1, 2]) {
      const own = nodes.filter((n) => n.id.startsWith(`running-gear/bogie-${k}/`));
      expect(own.filter((n) => n.material === "leaf").length).toBe(16);
      for (const s of [1, -1]) for (const d of [-0.9, 0.9]) expect(seen(2, s, HABIS.pivots[k - 1]! + d, 0.45).mat).toBe("axleCap");
    }
  });

  it("is closed, symmetric and free of flicker in both liveries, and keeps its joints from afar", () => {
    for (const { value } of HABIS_PARAMS[0]!.values) {
      const params = { livery: value };
      expect(findCoplanarOverlaps(habisSlidingWallWagon(params).toGlb("test", "vehicle")), value).toEqual([]);
      const low = habisSlidingWallWagonLod(params).toGlb("test", "vehicle");
      expect(findCoplanarOverlaps(low), value).toEqual([]);
      const l = parseGlb(low);
      const far = collectTriangles(l.json, l.bin);
      expect(far.length).toBeLessThanOrEqual(100);
      for (const mat of ["wall", "roof", "cover", "end", "plate", "shade"]) expect(far.some((t) => t.material === mat), mat).toBe(true);
    }
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) {
      const body = insideSeen(ts.map((t) => t.p) as [V3, V3, V3][], dir, 0.05).filter((p) => p[1] > 1.35);
      expect(body, dir.join()).toEqual([]);
    }
    const z = ts.flatMap((t) => (t.p as V3[]).map((p) => p[2]));
    expect(Math.max(...z)).toBeCloseTo(-Math.min(...z), 6);
  });
});
