// What makes China Railway's C70 and P70 wagons recognisable (docs/models/china-locos.md, assets/cr-c70-wagon/SOURCES.md).

import { describe, expect, it } from "vitest";
import "../generator/worldWagons";
import { buildCnC70, buildCnC70Lod, C70 } from "../generator/cnC70";
import { P70 } from "../generator/cnP70";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { loadCommodities } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-cr-c70-wagon";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  ["open", "covered"].map((unit) => {
    const m = buildCnC70({ unit });
    const glb = toGlb(ID, m);
    return [unit, { m, glb, nodes: leaves(m.sourceTree(ID, "C70 / P70").root) }];
  }),
);
const under = (unit: string, id: string): LeafNode[] => built[unit]!.nodes.filter((n) => n.id.startsWith(`${id}/`));
const low = (ns: LeafNode[], k: number): number => Math.min(...ns.map((n) => n.min![k]!));
const high = (ns: LeafNode[], k: number): number => Math.max(...ns.map((n) => n.max![k]!));

describe("the C70 and P70 wagons", () => {
  it.each(["open", "covered"])("%s: stays in its budget, closed and without flicker", (unit) => {
    const { m, glb } = built[unit]!;
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(buildCnC70Lod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const tris = readTriangles(glb, { loads: false }).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const) expect(insideSeen(tris, [...dir], 0.04)).toEqual([]);
  });

  it.each([["open", C70.sill], ["covered", P70.sill]] as const)("%s: the ladder ends over the sill, the step under it is its own", (unit, sill) => {
    for (const side of ["right", "left"]) {
      const ladder = under(unit, `body/${side}-side/ladder`), step = under(unit, `body/${side}-side/sill-step`);
      expect(low(ladder, 1)).toBeGreaterThan(sill + 0.15);
      expect(low(step, 1)).toBeLessThan(sill - 0.3);
      expect(high(step, 1)).toBeLessThan(low(ladder, 1));
    }
  });

  it("P70: four large hatches a side, standing out of the wall between the posts", () => {
    for (const side of ["right", "left"]) {
      const hatches = new Set(built["covered"]!.nodes.map((n) => new RegExp(`^body/${side}-side/panels/(hatch[^/]*)/`).exec(n.id)?.[1]).filter((h) => h !== undefined));
      expect(hatches.size).toBe(4);
      for (const h of hatches) {
        const ns = under("covered", `body/${side}-side/panels/${h}`);
        expect(high(ns, 1) - low(ns, 1)).toBeGreaterThan(0.6);
        expect(high(ns, 0) - low(ns, 0)).toBeGreaterThan(0.75);
        expect(Math.max(high(ns, 2), -low(ns, 2))).toBeGreaterThan(P70.hw + 0.1);
      }
    }
  });

  it("paints every mark clear of the posts and the braces, whole", () => {
    const ink = (unit: string): number[][] => readTriangles(built[unit]!.glb, { loads: false }).filter((t) => t.material === "wgInk" && t.p.every((p) => Math.abs(p[2]) > 1.4)).flatMap((t) => t.p);
    const posts = [0, 1, 2, 3, 4, 5, 6].map((i) => P70.door + i * P70.pitch);
    for (const p of ink("covered")) for (const u of posts) expect(Math.abs(Math.abs(p[0]!) - u)).toBeGreaterThan(0.065);
    for (const p of ink("open")) for (const u of C70.posts) expect(Math.abs(p[0]! - u)).toBeGreaterThan(0.065);
    // the C70's number is split by the outer brace: 16 left of it, 58252 right of it
    const row = ink("open").filter((p) => p[2]! > 0 && p[0]! < -5 && p[1]! > 2.2 && p[1]! < 2.46).map((p) => p[0]!);
    expect(row.length).toBeGreaterThan(0);
    for (const u of row) expect(u < -6.19 || u > -5.88).toBe(true);
  });

  it("C70: every load lies in the body, its heap under the ridge, without flicker", () => {
    const { glb } = built["open"]!;
    const loads = loadCommodities(glb);
    expect(loads.length).toBeGreaterThan(3);
    const empty = readTriangles(glb, { loads: false }).length;
    for (const load of loads) {
      const heap = readTriangles(glb, { loads: load }).filter((t) => t.p.every((p) => Math.abs(p[0]) <= C70.body - 0.04 && Math.abs(p[2]) <= C70.hw - 0.03 && p[1] >= C70.floor - 1e-6 && p[1] <= C70.top + 0.23));
      expect(readTriangles(glb, { loads: load }).length - empty).toBeGreaterThan(0);
      expect(heap.length).toBeGreaterThanOrEqual(readTriangles(glb, { loads: load }).length - empty);
      expect(findCoplanarOverlaps(glb, undefined, { loads: load })).toEqual([]);
    }
  });
});
