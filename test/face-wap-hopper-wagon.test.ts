// The Wap self-discharging hopper (generator/wapHopper.ts, docs/models/freight-wagons.md): what the
// photographs show and the first model lacked stays on it - the folded flare with its welds over a hinge
// rail, two flaps with hinges, locks and a fold, the post between them, the deep bogie frames with their
// axle boxes, the CSD grey-green paint and number - and every heap lies inside the hopper.

import { describe, expect, it } from "vitest";
import { WAP, wapHeapHeight, wapHopperWagon, wapHopperWagonLod } from "../generator/wapHopper";
import { FREIGHT_NUMBERS } from "../generator/freightWagonParts";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen, type V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Wap hopper wagon", () => {
  const m = wapHopperWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("wap", "wap").root);
  /** The first surface seen at (x, y) from side s, x the body's own: its material and how far out it lies. */
  const seen = (s: 1 | -1, x: number, y: number): { mat: string; d: number } | null => {
    const at = x + WAP.offset;
    let best: { mat: string; d: number } | null = null;
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const p = ((at - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
      const q = ((b[0] - a[0]) * (y - a[1]) - (at - a[0]) * (b[1] - a[1])) / area;
      if (p < 0 || q < 0 || p + q > 1) continue;
      const d = s * (a[2] + p * (b[2] - a[2]) + q * (c[2] - a[2]));
      if (!best || d > best.d) best = { mat: t.material, d };
    }
    return best;
  };

  it("reaches with its lower side close to the flare's ends, over a hinge rail", () => {
    const flare = Math.max(...WAP.corners.map(([x]) => x));
    expect(flare - WAP.flap.x1).toBeLessThan(0.55);
    for (const s of [1, -1] as const) {
      for (const x of [-5.55, 5.55]) expect(seen(s, x, 1.8)!.mat, `${x}`).toBe("panel");
      expect(seen(s, 1.8, 2.7)!.mat).toBe("rail");
      // the shadow gap between the rail and the flap
      expect(seen(s, 1.8, 2.62)!.d).toBeLessThan(1.4);
      expect(seen(s, 1.8, 3.19)!.d).toBeGreaterThan(1.49);
      expect(seen(s, 1.8, 3.88)!.d).toBeLessThan(1.1);
    }
  });

  it("divides the side: welds down the flare, seams, a fold, hinges, and locks beside the post", () => {
    for (const s of [1, -1] as const) {
      const side = s > 0 ? "right-side" : "left-side";
      for (const x of [-3.03, 3.03]) {
        expect(seen(s, x, 3.4)!.mat).toBe("weld");
        expect(seen(s, x, 2.2)!.mat).toBe("seam");
      }
      for (const x of [-1.8, 1.8]) expect(seen(s, x, 1.0)!.mat).toBe("fold");
      expect(new Set(nodes.filter((n) => n.id.includes(`${side}-flaps/hinge-`) && !n.id.includes("hinge-rail")).map((n) => n.id.split("/")[2])).size).toBe(WAP.hinges.length);
      // a lock at each end of both flaps, two of them beside the post
      const locks = nodes.filter((n) => n.id.includes(`${side}-flaps/locks/`) && n.material === "steelwork").map((n) => (n.min![0]! + n.max![0]!) / 2 - WAP.offset);
      expect(locks).toHaveLength(4);
      expect(locks.filter((x) => Math.abs(x) < 0.4)).toHaveLength(2);
      expect(seen(s, 0.05, 2.2)!.d).toBeLessThan(1.45);
    }
  });

  it("runs on deep side frames with a hole over the belly and round axle box covers", () => {
    for (const xc of WAP.pivots)
      for (const s of [1, -1] as const) {
        for (const dx of [-0.35, 0.35]) for (const y of [0.42, 0.7]) expect(seen(s, xc + dx, y)!.d, `${xc + dx} ${y}`).toBeGreaterThan(1.0);
        const hole = seen(s, xc, 0.61);
        expect(hole === null || hole.d < 0.9).toBe(true);
        for (const e of [-1, 1]) expect(seen(s, xc + e, 0.456)!.mat).toBe("axleCap");
      }
  });

  it("keeps the CSD grey-green paint and number, without the Falls's marks", () => {
    expect(FREIGHT_NUMBERS.wap.number).toBe("31 54 6650 213-7");
    const tree = m.sourceTree("wap", "wap");
    const color = (mat: string) => tree.colors[tree.materials.indexOf(mat)];
    expect(["upper", "panel", "post"].map(color)).toEqual(["#b9c0a0", "#a3a68b", "#6f7a6f"]);
    expect(nodes.some((n) => /emblem|overpainted/.test(n.id))).toBe(false);
    for (const side of ["left-side", "right-side"]) {
      expect(nodes.some((n) => n.id.startsWith(`${side}-number/running-number/`) && n.material === "mark")).toBe(true);
      for (const k of [1, 2]) expect(nodes.some((n) => n.id.startsWith(`running-gear/bogie-${k}/`) && n.id.includes(side) && n.material === "mark")).toBe(true);
    }
  });

  it("holds every heap inside its leaning sheets", () => {
    // the inner half width at a height, between the corners less the sheets' thickness
    const inner = (y: number): number => {
      const K = WAP.corners;
      const i = K.findIndex(([, h], k) => k > 0 && y >= h);
      const [a, b] = [K[i - 1]!, K[i]!];
      return b[2] + ((y - b[1]) / (a[1] - b[1])) * (a[2] - b[2]) - 0.03;
    };
    const { x, half } = WAP.heap;
    for (let i = 0; i <= 60; i++)
      for (let j = 0; j <= 20; j++) {
        const [u, z] = [-x + (2 * x * i) / 60, -half + (2 * half * j) / 20];
        const y = wapHeapHeight(u, z);
        if (y < WAP.corners[0]![1]) expect(Math.abs(z), `${u} ${z}`).toBeLessThan(inner(y));
        else expect(Math.abs(z)).toBeLessThan(0.97);
      }
    expect(loadCommodities(glb)).toEqual(["coal", "iron-ore", "grain", "stone", "sand"]);
  });

  it("stays light enough for a train of them, closed and free of flicker with every load", () => {
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(12_000);
    const low = wapHopperWagonLod().toGlb("test", "vehicle");
    for (const l of [undefined, ...loadCommodities(glb)])
      for (const b of [glb, low]) expect(findCoplanarOverlaps(b, undefined, l ? { loads: l } : undefined), `${l}`).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[])
      expect(insideSeen(ts.map((t) => t.p) as [V3, V3, V3][], dir, 0.05).filter((p) => p[1] > 1.0), dir.join()).toEqual([]);
    const l = parseGlb(low);
    const far = collectTriangles(l.json, l.bin);
    expect(far.length).toBeLessThanOrEqual(100);
    for (const mat of ["upper", "panel", "fold"]) expect(far.some((t) => t.material === mat), mat).toBe(true);
  });
});
