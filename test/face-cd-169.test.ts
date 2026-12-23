// What makes the Skoda 85E prototype 169 001 recognisable (docs/models/cz-electrics.md,
// "The bodies"; assets/cd-169/PHOTOS.md): the one-piece screen in its white frame on the
// long raked nose, the trapezoid cab windows, the skirt arched over the bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { cd169, cd169Lod } from "../generator/cd169.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import type { MeshBuilder } from "../generator/meshBuilder.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CD 169 001", () => {
  let m: MeshBuilder;
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let byMat: Map<string, number[][][]>;
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const points = (re: RegExp) => of(re).flatMap((n) => byMat.get(n.material)!.slice(n.tri[0], n.tri[0] + n.tri[1]).flat());
  beforeAll(() => {
    m = cd169();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    byMat = new Map();
    const { json, bin } = parseGlb(glb);
    for (const t of collectTriangles(json, bin)) byMat.set(t.material, [...(byMat.get(t.material) ?? []), t.p as number[][]]);
  });

  it("has one screen across the face: two panes a thin post apart in a thin white frame", () => {
    for (const end of ["front", "rear"]) {
      const frame = box(new RegExp(`^${end}-cab/windscreen/frame/`));
      const right = box(new RegExp(`^${end}-cab/windscreen/right-pane/glass`)), left = box(new RegExp(`^${end}-cab/windscreen/left-pane/glass`));
      expect(frame.max[2]! - frame.min[2]!).toBeGreaterThan(2.2);
      expect(right.min[2]! - left.max[2]!).toBeLessThan(0.08);
      for (const [a, b] of [[frame.max[2]!, right.max[2]!], [right.min[1]!, frame.min[1]!], [frame.max[1]!, right.max[1]!]] as const) {
        expect(a - b).toBeGreaterThan(0.02);
        expect(a - b).toBeLessThan(0.07);
      }
      expect(of(new RegExp(`^${end}-cab/windscreen/frame/`))[0]!.material).toBe("frameWhite");
    }
    // raked: the nose is about 0.8 m further out at the band than under the roof
    const top = points(/^front-cab\/windscreen\/frame/).filter((p) => p[1]! > 3.5);
    expect(8.52 - Math.max(...top.map((p) => p[0]!))).toBeGreaterThan(0.7);
  });

  it("has a trapezoid cab window on all four cab sides, raked ahead, and a door only on each driver's left", () => {
    for (const [side, s] of [["right", 1], ["left", -1]] as const)
      for (const [cab, e] of [["front", 1], ["rear", -1]] as const) {
        const at = `^sides/${side}-side/${cab}-cab/`;
        const glass = points(new RegExp(`${at}cab-window/glass`)).map((p) => [e * p[0]!, p[1]!] as const);
        const lo = glass.filter((p) => p[1] < 2.75), hi = glass.filter((p) => p[1] > 3.2);
        const span = (q: ReadonlyArray<readonly [number, number]>) => [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0]))] as const;
        expect(span(lo)[0]).toBeCloseTo(span(hi)[0], 1);
        expect(span(lo)[1] - span(hi)[1]).toBeGreaterThan(0.2);
        expect(of(new RegExp(`${at}door/`)).length > 0, `${side} ${cab}`).toBe(s !== e);
        expect(of(new RegExp(`${at}roundel/`)).length > 0, `${side} ${cab}`).toBe(s === e);
      }
  });

  it("cuts the skirt up over the bogies and hangs it lowest between them", () => {
    for (const side of ["right", "left"]) {
      const skirt = points(new RegExp(`^body/skirt/${side}/`)).filter((p) => p[1]! < 1.12);
      const near = (x0: number, x1: number) => skirt.filter((p) => Math.abs(p[0]!) >= x0 && Math.abs(p[0]!) <= x1);
      expect(near(3.6, 4.7)).toEqual([]);
      expect(Math.min(...near(0, 2.2).map((p) => p[1]!))).toBeCloseTo(0.85, 2);
      expect(Math.min(...near(5.9, 6.2).map((p) => p[1]!))).toBeCloseTo(0.93, 2);
    }
    expect(of(/^sides\/right-side\/hatches\/hatch/).length).toBeGreaterThan(0);
  });

  it("carries the band with four lamps, the maker's name, cut-cornered buffer plates and an open plough", () => {
    for (const mat of ["lampHead", "lampRed"]) expect(of(new RegExp("^front-cab/buffer-band/lamp-\\d/")).filter((n) => n.material === mat)).toHaveLength(2);
    expect(of(/^front-cab\/maker-s-name\//)).not.toHaveLength(0);
    const head = points(/^front-end\/buffers\/right\/head/);
    const inner = (y0: number, y1: number) => Math.min(...head.filter((p) => p[1]! >= y0 && p[1]! <= y1).map((p) => p[2]!));
    expect(inner(1.25, 1.31) - inner(0.91, 0.96)).toBeGreaterThan(0.1);
    expect(box(/^front-end\/plough\/plate/).min[1]).toBeLessThan(0.3);
  });

  it("stands on spoked wheels with three tall springs a side over each bogie", () => {
    // the springs' widest rings, along the bogie on its +Z side
    const xs = points(/^bogies\/front-bogie\/secondary-suspension\/loft/).filter((p) => p[2]! > 0).map((p) => p[0]!);
    for (const x of [4.05, 4.35, 4.65]) expect(xs.some((v) => Math.abs(v - x) < 0.05), String(x)).toBe(true);
    const springs = box(/^bogies\/front-bogie\/secondary-suspension\/loft/);
    expect(springs.max[1]! - springs.min[1]!).toBeGreaterThan(0.6);
    expect(nodes.filter((n) => n.material === "tyre")).toHaveLength(8);
  });

  it("stays within its budget without flicker or holes, near and far", () => {
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const low = cd169Lod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(low.toGlb("low"))).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1 && p[1]! < 4.2), dir.join()).toEqual([]);
  });
});
