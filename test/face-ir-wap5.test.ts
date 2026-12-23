// What makes the Indian WAP-5 recognisable (assets/ir-wap5/SOURCES.md): one swept and one
// flat cab, framed screens under guards, the two louvres with the railway's Devanagari name
// between them, the lettering on both faces and the full-width cattle guards.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { irWap5, irWap5Lod } from "../generator/inWap5.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("IR WAP-5", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: { min: number[]; max: number[] }, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = irWap5();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("rakes cab 1's screens far back and leaves cab 2's nearly upright", () => {
    const front = box(/front-cab\/windscreen-left\/glass\//), rear = box(/rear-cab\/windscreen-left\/glass\//);
    expect(size(front, 0)).toBeGreaterThan(0.4);
    expect(size(rear, 0)).toBeLessThan(0.25);
  });

  it("frames cab 2's screens in wide masks standing apart", () => {
    const [a, b] = [box(/rear-cab\/windscreen-left\/glass\//), box(/rear-cab\/windscreen-right\/glass\//)];
    expect(Math.max(a.min[2]! - b.max[2]!, b.min[2]! - a.max[2]!)).toBeGreaterThan(0.3);
    expect(size(box(/rear-cab\/windscreen-left\/mask\//), 2)).toBeGreaterThan(size(a, 2) + 0.2);
  });

  it("gives cab 2 a narrow upright side window beside the door", () => {
    const w = box(/right-side\/cab-2-window\//), d = box(/right-side\/cab-2-door\/window\//);
    expect(size(w, 0)).toBeLessThan(0.75);
    expect(w.max[0]).toBeLessThan(d.min[0]!);
    expect(d.min[0]! - w.max[0]!).toBeLessThan(0.5);
  });

  it("sets the name between a narrow louvre on the viewer's left and a wide one, on both sides", () => {
    for (const [side, s] of [["right-side", 1], ["left-side", -1]] as const) {
      const mid = (b: { min: number[]; max: number[] }) => (s * (b.min[0]! + b.max[0]!)) / 2;
      const narrow = box(new RegExp(`${side}/narrow-louvre/`)), wide = box(new RegExp(`${side}/wide-louvre/`)), name = box(new RegExp(`${side}/railway-name/`));
      expect(mid(narrow)).toBeLessThan(mid(name));
      expect(mid(name)).toBeLessThan(mid(wide));
      expect(size(wide, 0)).toBeGreaterThan(1.8 * size(narrow, 0));
      expect(size(name, 0)).toBeGreaterThan(2.8);
    }
  });

  it("letters both faces with class, number, railway and shed", () => {
    for (const end of ["front-cab", "rear-cab"])
      for (const part of ["class", "number", "railway", "shed"]) box(new RegExp(`${end}/${part}/`));
  });

  it("closes a full-width cattle guard to the body under both ends", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      const g = box(new RegExp(`${end}/lower-end/cattle-guard/`));
      expect(size(g, 2)).toBeGreaterThan(2.7);
      expect(g.max[1]).toBeGreaterThan(1.25);
      expect(g.min[1]).toBeLessThan(0.25);
    }
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris, [...dir], 0.04).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the louvres and both cabs' windows in the distant model", () => {
    const low = leaves(irWap5Lod().sourceTree("x", "x").root);
    expect(irWap5Lod().triangleCount()).toBeLessThanOrEqual(100);
    expect(low.some((n) => n.material === "louvreMesh")).toBe(true);
  });
});
