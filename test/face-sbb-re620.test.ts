// What makes the SBB Re 6/6 recognisable (docs/models/recognisable-locos.md, assets/sbb-re620/SOURCES.md): the Re 4/4 II's
// face on three equal bogies, four windows about a town's arms, five grilles a side, the raised sill, the wide buffer plates.
import { beforeAll, describe, expect, it } from "vitest";
import { GRILLES, HOODS, PIVOT, WINDOWS, re620Number, sbbRe620, sbbRe620Lod } from "../generator/sbbRe620.ts";
import { sbbRe420 } from "../generator/sbbRe420.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const bounds = (nodes: LeafNode[], re: RegExp) => {
  const g = nodes.filter((n) => re.test(n.id));
  expect(g.length, String(re)).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};

describe.each(["green", "red"])("SBB Re 6/6, %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  const box = (re: RegExp) => bounds(nodes, re);
  beforeAll(() => {
    const m = sbbRe620({ livery });
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("stands on three equal two-axle bogies, 19.31 m over the buffers", () => {
    const m = sbbRe620({ livery }), xs = tris.flatMap((t) => t.p.map((q) => q[0]!));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(19.31, 2);
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    for (const [name, x] of [["front", PIVOT], ["middle", 0], ["rear", -PIVOT]] as const) {
      const b = box(new RegExp(`^bogies/${name}-bogie`));
      expect((b.min[0]! + b.max[0]!) / 2).toBeCloseTo(x, 1);
      expect(b.min[1]!).toBeCloseTo(0, 2);
    }
  });

  it("has four windows with the arms, the name and the number between the inner two, on both sides", () => {
    for (const side of ["right", "left"]) {
      expect(new Set(nodes.map((n) => n.id.match(new RegExp(`^body/${side}-side/machine-room/(window-\\d)`))?.[1]).filter(Boolean)).size).toBe(4);
      const a = box(new RegExp(`^body/${side}-side/arms/frame`)), name = box(new RegExp(`^body/${side}-side/arms/name`)), num = box(new RegExp(`^body/${side}-side/arms/number`));
      expect(Math.max(-a.min[0]!, a.max[0]!)).toBeLessThan(WINDOWS.x[2]![0] - 0.5);
      expect(name.min[1]!).toBeGreaterThan(a.max[1]! - 0.05);
      expect(num.max[1]!).toBeLessThan(a.min[1]!);
    }
    expect(re620Number(livery)).toBe(livery === "green" ? "11646" : "11611");
  });

  it("cuts the sill up between the cabs and carries wide buffer plates", () => {
    const low = (from: number, to: number) => Math.min(...tris.filter((t) => t.material === "sill" && t.p.every((q) => Math.abs(q[2]!) > 1.48 && Math.abs(q[2]!) < 1.49 && Math.abs(q[0]!) >= from && Math.abs(q[0]!) <= to)).flatMap((t) => t.p.map((q) => q[1]!)));
    expect(low(7, 9) + 0.1).toBeLessThan(low(0, 6.6));
    const h = box(/^body\/front-end\/buffers\/right\/head/);
    expect(h.max[2]! - h.min[2]!).toBeGreaterThan(1.6 * (h.max[1]! - h.min[1]!));
  });

  it("lines five grilles on each roof edge and five hoods along the middle", () => {
    expect(GRILLES.length).toBe(5);
    for (const side of ["right", "left"]) for (let i = 1; i <= 5; i++) expect(box(new RegExp(`^body/${side}-side/roof-edge/grille-${i}/`)).max[0]).toBeDefined();
    HOODS.forEach((h, i) => { const b = box(new RegExp(`^roof-equipment/hoods/hood-${i + 1}`)); expect(b.min[0]!).toBeCloseTo(h[0], 2); expect(b.max[0]!).toBeCloseTo(h[1], 2); });
  });

  it("raises the rear pantograph only", () => {
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph/).max[1]! - box(/^roof-equipment\/pantographs\/front-pantograph/).max[1]!).toBeGreaterThan(0.8);
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const body = (p: readonly number[]) => p[1]! > 1.1 && p[1]! < 3.9;
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      // at most stray samples at a rib's or rod's edge, never a gap
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).filter(body).length, dir.join()).toBeLessThanOrEqual(6);
  });

  it("keeps the livery in the distant model", () => {
    const m = sbbRe620Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low")), mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["paint", "line", "sill", "roof", "lodGlass"]) expect(mats.has(x), x).toBe(true);
  });
});

describe("a lamp that shines white or red through one lens", () => {
  it("has a tail lamp at both ends that looks like the white lens at rest", () => {
    for (const m of [sbbRe420({ livery: "green" }), sbbRe620({ livery: "green" }), sbbRe620({ livery: "red" })]) {
      expect(m.lamps()?.materials.lampTail?.role).toBe("tail");
      expect(m.materials().lampTail!.color).toBe(m.materials().lampHead!.color);
      const lens = leaves(m.sourceTree("x", "x").root).filter((n) => /tail-lamp/.test(n.id));
      expect(lens.some((n) => n.min![0]! > 5) && lens.some((n) => n.max![0]! < -5)).toBe(true);
    }
  });
});
