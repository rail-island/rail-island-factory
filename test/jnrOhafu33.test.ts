// The JNR OHaFu 33 (generator/jnrOhafu33.ts): its published size and the features docs/models/jnr-ohafu33.md lists.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { OHAFU33_DESIGNS, OHAFU_VENTS } from "../generator/jnrOhafu33";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const d = OHAFU33_DESIGNS[0]!;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const mesh = d.build({});
const { json, bin } = parseGlb(mesh.toGlb(d.id));
const tris = collectTriangles(json, bin);
const leaves = walk(mesh.sourceTree(d.id, d.title).root).filter((n) => n.min && n.max);
const bounds = (re: RegExp, material?: string) => {
  const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
  expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
  const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
  const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
  return { min, max, size: max.map((v, k) => v - min[k]!) };
};

describe("JNR OHaFu 33", () => {
  it("has the published size: 20 m over the couplers, 4.04 m to the ventilators, a body 2.805 m wide", () => {
    const all = bounds(/./);
    expect(all.size[0]).toBeCloseTo(20, 1);
    expect(all.max[1]).toBeCloseTo(4.04, 2);
    expect(bounds(/^body\/shell\//, "side").size[2]).toBeCloseTo(2.805, 2);
    expect(d.game).toMatchObject({ weight: 32, power: 0, maxspeed: 95 });
  });

  it("has ten wide windows and a frosted one at each end of the row, on both sides", () => {
    for (const s of [1, -1]) {
      const spans = (mat: string) => {
        const pane = tris.filter((t) => t.material === mat && t.p.every((p) => p[2] * s > 1.405 && p[1] > 1.9 && p[1] < 2.75) && Math.max(...t.p.map((p) => p[0])) - Math.min(...t.p.map((p) => p[0])) > 0.5);
        return new Set(pane.map((t) => Math.round(Math.min(...t.p.map((p) => p[0])) * 2))).size;
      };
      expect(spans("glass")).toBe(10);
      expect(spans("frosted")).toBe(2);
    }
  });

  it("draws the body in beside the doors, one hinged leaf at each corner", () => {
    const skin = tris.filter((t) => t.material === "side" && t.p.every((p) => Math.abs(p[0]) > 8.9 && p[1] > 1.1 && p[1] < 1.5 && Math.abs(p[2]) > 1.2)).flatMap((t) => t.p);
    expect(Math.max(...skin.map((p) => Math.abs(p[2])))).toBeLessThan(1.36); // the rain pipe's brackets included; the side stands at 1.4025
    const clips = mesh.animations().filter((c) => c.name.startsWith("doors-"));
    expect(clips.map((c) => c.name).sort()).toEqual(["doors-left", "doors-right"]);
    expect(new Set(clips.flatMap((c) => c.tracks.map((t) => t.node))).size).toBe(4);
  });

  it("rolls the roof down over the ends and carries eight ventilators", () => {
    const roof = (from: number, to: number) => Math.max(...tris.filter((t) => t.material === "roofCanvas").flatMap((t) => t.p).filter((p) => Math.abs(p[0]) >= from && Math.abs(p[0]) <= to).map((p) => p[1]));
    expect(roof(0, 5)).toBeCloseTo(3.885, 2);
    expect(roof(9.74, 9.76)).toBeLessThan(3.75);
    const lids = tris.filter((t) => t.material === "ventLid" && t.p.every((p) => p[1] > 4.039)).map((t) => Math.round((t.p.reduce((a, p) => a + p[0], 0) / 3 - 7.75) / 2.2));
    expect(OHAFU_VENTS).toHaveLength(8);
    expect(new Set(lids).size).toBe(8);
  });

  it("has a gangway frame and two tail lamps at both ends", () => {
    for (const end of ["front", "rear"]) {
      expect(bounds(new RegExp(`^${end}-end-wall/gangway/frame`), "rim").size[2]).toBeCloseTo(0.98, 2);
      expect(bounds(new RegExp(`^${end}-end-wall/tail-lamps`), "lampRed").size[2]).toBeGreaterThan(1.9);
    }
  });

  it("stands on the rail with a facet of each wheel down", () => {
    const low = tris.filter((t) => t.material === "wheelRim").flatMap((t) => t.p).filter((p) => p[1] < 0.0005);
    expect(new Set(low.map((p) => `${p[0].toFixed(2)} ${Math.sign(p[2])}`)).size).toBe(16);
  });

  it.each(["brown", "blue"])("%s: in budget, no face on another", (livery) => {
    const m = d.build({ livery });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(m.toGlb(d.id))).toEqual([]);
    expect(buildLodModel(d, { livery }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
  });
});
