// What makes the CSD T 499.0 "Kyklop" recognisable (docs/models/recognisable-trains.md,
// "csd-t499"): the one big headlight under two tall panes, the arched roof edge over the
// yellow forehead, the louvred bays, the sloped roof flanks and what hangs below.
import { beforeAll, describe, expect, it } from "vitest";
import { csdT499, csdT499Lod } from "../generator/csdT499.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CSD T 499.0 Kyklop", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = csdT499();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  for (const cab of ["front-cab", "rear-cab"])
    it(`has two tall panes close over one big headlight at the ${cab}`, () => {
      const pane = box(new RegExp(`^${cab}/face/windscreen/left-pane/`)), lamp = box(new RegExp(`^${cab}/face/headlight/rim`));
      expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.74);
      expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.2);
      expect(pane.min[1]! - lamp.max[1]!).toBeGreaterThan(0.1);
      expect(pane.min[1]! - lamp.max[1]!).toBeLessThan(0.3);
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.4);
      expect((lamp.max[2]! + lamp.min[2]!) / 2).toBeCloseTo(0, 5);
    });

  it("closes the roof in a smooth thin arch standing out over a yellow forehead", () => {
    const edge = box(/^front-cab\/face\/roof-edge/), pane = box(/^front-cab\/face\/windscreen\//), star = box(/^front-cab\/face\/star/);
    expect(edge.max[1]!).toBeGreaterThan(4.1);
    expect(edge.min[1]!).toBeLessThan(3.58);
    expect(edge.max[0]!).toBeGreaterThan(star.max[0]!);
    expect(edge.max[1]! - pane.max[1]!).toBeGreaterThan(0.45);
    // no facet of the arch turns by more than 10 degrees from the next
    const { json, bin } = parseGlb(glb);
    const zs = [...new Set(collectTriangles(json, bin).filter((t) => t.material === "rimNavy").flatMap((t) => t.p).filter((p) => p[0]! > 8.3 && p[1]! > 3.5).map((p) => Math.round(p[2]! * 50) / 50))];
    expect(zs.length).toBeGreaterThanOrEqual(18);
  });

  it("has a tall door window and a large cab window, open louvres at one end and closed shutters at the other", () => {
    for (const side of ["right-side", "left-side"]) {
      const cab = box(new RegExp(`^sides/${side}/left-cab/cab-window/`)), door = box(new RegExp(`^sides/${side}/left-cab/door/window/`));
      expect(cab.max[0]! - cab.min[0]!).toBeGreaterThan(0.6);
      expect(cab.max[1]! - cab.min[1]!).toBeGreaterThan(0.6);
      expect(door.max[1]! - door.min[1]!).toBeGreaterThan(1.15 * (door.max[0]! - door.min[0]!));
      for (const end of ["left-cab", "right-cab"]) {
        const blades = of(new RegExp(`^sides/${side}/${end}/yellow-bay/blades`));
        expect(blades.some((n) => n.material === "yellow")).toBe(true);
      }
      expect(of(new RegExp(`^sides/${side}/left-cab/yellow-bay/.*`)).some((n) => n.material === "louvre")).toBe(true);
      expect(of(new RegExp(`^sides/${side}/right-cab/yellow-bay/.*`)).some((n) => n.material === "louvre")).toBe(false);
      expect(of(new RegExp(`^sides/${side}/ribs`)).length).toBeGreaterThan(0);
    }
  });

  it("raises the machine room's roof with scoops at the -X end only", () => {
    expect(box(/^body\/roof\/machine-room-roof\/vault/).max[1]).toBeCloseTo(4.4, 5);
    expect(box(/^body\/roof\/right-flank\/scoops/).max[0]).toBeLessThan(-4);
  });

  it("hangs a tank, an air drum and a box between the bogies, and carries oblong buffer heads", () => {
    const tank = box(/^underframe\/fuel-tank/), drum = box(/^underframe\/air-drum/), second = box(/^underframe\/equipment-box/);
    expect(tank.max[2]!).toBeGreaterThan(1.35);
    expect(tank.max[0]!).toBeLessThan((drum.min[0]! + drum.max[0]!) / 2);
    expect(second.min[0]!).toBeGreaterThan((drum.min[0]! + drum.max[0]!) / 2);
    const head = box(/^front-cab\/lower-end\/right-buffer\/head/);
    expect(head.max[2]! - head.min[2]!).toBeGreaterThan(0.5);
    expect(head.max[1]! - head.min[1]!).toBeGreaterThan(0.33);
    expect(of(/^bogies\/.*white-edge/).length).toBeGreaterThan(0);
  });

  it("has no flicker and no hole in the body, and a distant model in its yellow, blue and black", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1), dir.join()).toEqual([]);
    const low = csdT499Lod();
    const far = low.toGlb("low");
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(far)).toEqual([]);
    const f = parseGlb(far);
    const mats = new Set(collectTriangles(f.json, f.bin).map((t) => t.material));
    for (const mat of ["yellow", "blue", "frameBlack", "lodGlass"]) expect(mats.has(mat), mat).toBe(true);
  });
});
