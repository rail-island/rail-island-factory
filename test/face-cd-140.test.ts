// What makes the CD 140 "bobina" recognisable (assets/cd-140/PHOTOS.md): the silver whiskers that fall
// from the waist band in two hollow curves, the cab rounded in plan with its screens bent round it, the
// red rim standing over them, the headlamp on the roof's edge, six portholes a side, a door by the
// viewer's left end of each side and a window by the right one, and a full running gear.
import { beforeAll, describe, expect, it } from "vitest";
import { cd140, cd140Lod, BODY, BUFFERS, CD140_NUMBER } from "../generator/cd140.ts";
import { W, WHISKER } from "../generator/cd140Body.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
type Box = { min: number[]; max: number[] };

describe("CD 140 004, the bobina", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let triangles = 0;
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const bounds = (g: LeafNode[], what: string): Box => {
    expect(g.length, what).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const box = (re: RegExp): Box => bounds(of(re), String(re));
  beforeAll(() => {
    const m = cd140();
    glb = m.toGlb("test");
    triangles = m.triangleCount();
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
  });

  it("curves the whiskers, hollow under the waist band, and runs them out into it", () => {
    for (const edge of [WHISKER.lower.slice(1), WHISKER.upper]) {
      const slopes = edge.slice(1).map(([u, y], i) => (y - edge[i]![1]) / (u - edge[i]![0]));
      for (let i = 1; i < slopes.length; i++) expect(slopes[i]!, `slope ${i}`).toBeLessThan(slopes[i - 1]!);
      // it ends all but level, so that it meets the side's line without a kink
      expect(slopes[slopes.length - 1]!).toBeLessThan(0.08);
    }
    for (const end of ["front-cab", "rear-cab"]) {
      const field = box(new RegExp(`^${end}/fittings/lines/field`));
      expect(field.max[2]! - field.min[2]!).toBeGreaterThan(2.2);
      expect(field.max[1]! - field.min[1]!).toBeGreaterThan(1.1);
      const line = box(new RegExp(`^${end}/fittings/lines/lower-line/`));
      expect(Math.max(line.max[2]!, -line.min[2]!)).toBeGreaterThan(W);
    }
  });

  it("rounds the cab in plan and bends the screens round it", () => {
    for (const k of [1, 2]) {
      const p = box(new RegExp(`^front-cab/skin/pane-${k}/`));
      // each pane's outer edge stands well behind its inner one
      expect(p.max[0]! - p.min[0]!).toBeGreaterThan(0.25);
    }
    // the skin still stands out to the side 0.8 m behind the face, the corner taking the whole of it
    const pale = of(/^front-cab\/skin\/pale-face/).filter((n) => n.max![2]! > 1.2 && n.min![2]! > 0);
    expect(pale.length).toBeGreaterThan(3);
    expect(Math.max(...nodes.map((n) => n.max![0]!))).toBeCloseTo(BUFFERS, 2);
    expect(box(/^front-cab\/skin\//).max[0]!).toBeCloseTo(BODY, 3);
  });

  it("carries the red rim as a step over the screens, round the corners and along the cab side", () => {
    for (const [end, e] of [["front-cab", 1], ["rear-cab", -1]] as const) {
      const rim = box(new RegExp(`^${end}/fittings/rim/`));
      // over the cab's side it reaches 0.04 m out of the wall and back past the door
      expect(rim.max[2]! - W).toBeGreaterThan(0.03);
      expect(-rim.min[2]! - W).toBeGreaterThan(0.03);
      expect(Math.min(e * rim.min[0]!, e * rim.max[0]!)).toBeLessThan(4.9);
      // ahead of the face under it: the face is 0.1 m back from its foremost point there
      expect(Math.max(e * rim.min[0]!, e * rim.max[0]!)).toBeGreaterThan(BODY - 0.1 + 0.03);
      expect(of(new RegExp(`^${end}/fittings/rim/`)).some((n) => n.material === "rimShade")).toBe(true);
    }
  });

  it("has a headlamp on the roof's edge and two round lamps, each with a red lens", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      const top = box(new RegExp(`^${end}/fittings/lamps/top-lamp/`));
      expect((top.min[2]! + top.max[2]!) / 2).toBeCloseTo(0, 6);
      expect(top.max[1]!).toBeGreaterThan(3.7);
      for (const s of ["left", "right"]) {
        const g = of(new RegExp(`^${end}/fittings/lamps/${s}-lamp/`));
        expect(new Set(g.map((n) => n.material)).has("lampRed"), `${end} ${s}`).toBe(true);
        expect(new Set(g.map((n) => n.material)).has("lampHead"), `${end} ${s}`).toBe(true);
      }
    }
  });

  it("turns one side drawing end for end: six portholes, a door at the left and a window at the right", () => {
    for (const [name, s] of [["right", 1], ["left", -1]] as const) {
      const x = [1, 2, 3, 4, 5, 6].map((i) => box(new RegExp(`^sides/${name}-side/portholes/porthole-${i}/glass/`))).map((b) => +((s * (b.min[0]! + b.max[0]!)) / 2).toFixed(2));
      expect(x).toEqual([-3.88, -2.29, -0.77, 0.77, 2.29, 3.88]);
      const door = box(new RegExp(`^sides/${name}-side/[a-z]+-cab/door/`)), pane = box(new RegExp(`^sides/${name}-side/[a-z]+-cab/cab-window/`));
      expect(s * door.min[0]!, name).toBeLessThan(-5);
      expect(s * pane.min[0]!, name).toBeGreaterThan(5);
      expect(of(new RegExp(`^sides/${name}-side/[a-z]+-cab/ladder/`)).length).toBeGreaterThan(0);
    }
  });

  it("wears the number of the photographed locomotive", () => {
    expect(CD140_NUMBER).toBe("140 004-3");
    for (const end of ["front-cab", "rear-cab"]) {
      // a red cast plate with white figures, on its brackets over the foot of the whiskers
      const plate = of(new RegExp(`^${end}/fittings/number-plate/`));
      for (const mat of ["white", "plateRed"]) expect(plate.some((n) => n.material === mat), `${end} ${mat}`).toBe(true);
    }
  });

  it("fills the bogies and the space between them", () => {
    for (const end of ["front", "rear"]) for (const part of ["wheelset", "frame", "body-support", "brake-gear"])
      expect(of(new RegExp(`^bogies/${end}-bogie/(.*/)?${part}`)).length, `${end} ${part}`).toBeGreaterThan(0);
    for (const s of ["left", "right"]) {
      const b = box(new RegExp(`^underframe/middle/${s}-boxes/`));
      expect(b.max[0]! - b.min[0]!).toBeGreaterThan(2.5);
    }
  });

  it("keeps its budgets, without overlaps or holes in the body", () => {
    expect(triangles).toBeLessThanOrEqual(16000);
    expect(cd140Lod().triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const g = parseGlb(glb);
    const tris = collectTriangles(g.json, g.bin).map((t) => t.p);
    // a ray or two meets the open end of a thin rod; a hole in the skin takes many
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as const)
      expect(insideSeen(tris, [...dir], 0.04).filter((p) => p[1]! > 1.1 && p[1]! < 4).length, dir.join()).toBeLessThan(4);
  });
});
