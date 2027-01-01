// What makes the SS8 recognisable, measured through the cameras solved for its photographs
// (generator/cnSs8Body.ts, cnSs8Roof.ts, assets/cr-ss8/SOURCES.md): the creased face undercut below its leaning
// screens, the skirt falling to the cab's foot with the plough closed onto it, the drip ledge, the crowded roof.
import { beforeAll, describe, expect, it } from "vitest";
import { buildSs8, buildSs8Lod } from "../generator/cnSs8.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CR SS8", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: number[][][];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The furthest surface toward +axis met by the line through (u, v): the other two axes in order. */
  const reach = (axis: 0 | 2, u: number, v: number): number => {
    const [p, q] = axis === 0 ? [1, 2] : [0, 1];
    let far = -Infinity;
    for (const [a, b, c] of tris) {
      const d = (b![q]! - c![q]!) * (a![p]! - c![p]!) + (c![p]! - b![p]!) * (a![q]! - c![q]!);
      if (Math.abs(d) < 1e-12) continue;
      const s = ((b![q]! - c![q]!) * (u - c![p]!) + (c![p]! - b![p]!) * (v - c![q]!)) / d;
      const t = ((c![q]! - a![q]!) * (u - c![p]!) + (a![p]! - c![p]!) * (v - c![q]!)) / d;
      if (s >= 0 && t >= 0 && s + t <= 1) far = Math.max(far, s * a![axis]! + t * b![axis]! + (1 - s - t) * c![axis]!);
    }
    return far;
  };
  beforeAll(() => {
    const m = buildSs8();
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin).map((t) => t.p as unknown as number[][]);
  });

  it("is 17.516 m over the couplers, centred and within the gauge", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(17.516, 3);
    expect(Math.abs(all.max[2]! + all.min[2]!)).toBeLessThan(1e-5);
    expect(all.max[2]!).toBeLessThanOrEqual(1.5501);
  });

  it("leans back above a sharp crease at 2.12 m and is undercut below it, without a brow", () => {
    const x = (y: number) => reach(0, y, 0.1);
    expect(x(2.12)).toBeCloseTo(8.435, 1);
    expect(x(2.12) - x(3.4)).toBeGreaterThan(0.5);
    expect(x(2.12) - x(1.5)).toBeGreaterThan(0.15);
    // no step where the screens meet the roof
    expect(x(3.48)).toBeLessThan(x(3.38));
  });

  it("drops the skirt along a slope behind the cab and closes the tapered plough onto it", () => {
    // just below the level foot: nothing at 5.9 m, skirt at 7.2 m; the cab's foot at 0.635 m
    expect(reach(2, 5.9, 1.0)).toBeLessThan(1.45);
    expect(reach(2, 6.6, 1.0)).toBeCloseTo(1.5, 3);
    expect(reach(2, 7.5, 0.66)).toBeCloseTo(1.5, 3);
    const blade = box(/^body\/underside\/front-plough\/blade\//);
    expect(blade.min[1]!).toBeCloseTo(0.15, 3);
    expect(blade.max[1]!).toBeGreaterThan(0.63);
    // its flanks run back to the skirt's slope
    expect(box(/^body\/underside\/front-plough\/flanks\//).min[0]!).toBeLessThan(7.45);
    expect(reach(0, 0.2, 0) - reach(0, 0.6, 0.05)).toBeGreaterThan(0.1);
  });

  it("carries a drip ledge over the cab's door and window, its dark underside to be seen", () => {
    for (const s of ["right", "left"])
      for (const c of ["front", "rear"]) {
        const l = box(new RegExp(`^sides/${s}-side/${c}-cab/drip-ledge/`));
        expect(Math.max(l.max[2]!, -l.min[2]!)).toBeCloseTo(1.55, 3);
        expect(l.max[0]! - l.min[0]!).toBeGreaterThan(1.6);
      }
    for (const x of [6.4, 7.2]) {
      expect(reach(2, x, 3.455)).toBeGreaterThan(1.54);
      expect(reach(2, x, 3.415)).toBeLessThan(1.52);
    }
    const { json, bin } = parseGlb(glb);
    expect(collectTriangles(json, bin).some((t) => t.material === "shade")).toBe(true);
  });

  it("has small louvred air conditioners and, between the pantographs, insulators, busbar and one ventilator", () => {
    const ac = box(/^roof-equipment\/front-cab-roof\/air-conditioner\/casing\//);
    expect(ac.max[0]! - ac.min[0]!).toBeLessThan(0.75);
    expect(ac.max[1]!).toBeLessThan(4.4);
    box(/^roof-equipment\/front-cab-roof\/air-conditioner\/louvres\//);
    const bar = box(/^roof-equipment\/busbar\//);
    expect(bar.max[0]! - bar.min[0]!).toBeGreaterThan(7);
    expect(box(/^roof-equipment\/breaker\//).max[1]!).toBeGreaterThan(4.6);
    const v = box(/^roof-equipment\/ventilator-housing\//);
    expect(v.min[2]!).toBeGreaterThan(0);
    expect(v.min[0]!).toBeGreaterThan(1.4);
    // each knee toward its own cab; the rear one raised
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph\/.*lower-arms\//).min[0]!).toBeLessThan(-5.5);
    expect(box(/^roof-equipment\/pantographs\/front-pantograph\/.*lower-arms\//).max[0]!).toBeGreaterThan(5.5);
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph\//).max[1]!).toBeCloseTo(5.88, 2);
    expect(box(/^roof-equipment\/pantographs\/front-pantograph\//).max[1]!).toBeLessThan(4.9);
  });

  it("carries the emblem, the lamps and its number at both ends and on both sides", () => {
    for (const e of ["front", "rear"]) for (const part of ["emblem", "number", "headlight-pod", "right-lamps", "left-lamps", "drawgear/coupler"]) box(new RegExp(`^ends/${e}-end/${part}/`));
    for (const s of ["right", "left"]) {
      for (const c of ["front", "rear"]) box(new RegExp(`^sides/${s}-side/${c}-cab/number/`));
      box(new RegExp(`^sides/${s}-side/machine-room/oval-windows/window-6/`));
    }
  });

  it("has no flicker and no hole in the body, and a distant model with the crease", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.35 && p[1]! < 3.9 && Math.abs(p[2]!) < 1.49), dir.join()).toEqual([]);
    const far = buildSs8Lod();
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
    const low = far.toGlb("low");
    expect(findCoplanarOverlaps(low)).toEqual([]);
    const g = parseGlb(low);
    const at = (y0: number, y1: number) => Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p as unknown as number[][]).filter((p) => p[1]! > y0 && p[1]! < y1).map((p) => p[0]!));
    expect(at(2.1, 2.14) - at(3.48, 3.52)).toBeGreaterThan(0.5);
  });
});
