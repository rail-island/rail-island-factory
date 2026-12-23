// What makes the Indian WAP-4 recognisable (assets/ir-wap4/SOURCES.md): a flat face sloping back from the
// protruding ledge, small windscreens behind close-barred guards, two whole lightning bolts beside the
// shed's crest, the class and number, the dark recess round the buffers, six small windows over louvres.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { irWap4, irWap4Lod } from "../generator/inWap4.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["rajdhani", "shatabdi"])("IR WAP-4 %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: { min: number[]; max: number[] }, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = irWap4({ livery });
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("slopes its flat face back from a protruding ledge", () => {
    const ledge = box(/^front-cab\/ledge\//), glass = box(/^front-cab\/windscreen-left\/glass\//);
    expect(ledge.max[0]! - glass.min[0]!).toBeGreaterThan(0.6);
    // at one slope from the marker lamps to the windscreen's head
    const lamps = box(/^front-cab\/marker-lamps-left\//);
    const slope = (glass.max[0]! - glass.min[0]!) / size(glass, 1);
    expect(slope).toBeGreaterThan(0.3);
    expect((lamps.max[0]! - glass.min[0]!) / (glass.max[1]! - lamps.min[1]!)).toBeCloseTo(slope, 1);
    expect(size(ledge, 2)).toBeGreaterThan(2.6);
  });

  it("keeps the windscreens small, clear of the face's edges, behind many bars", () => {
    const l = box(/^front-cab\/windscreen-left\/glass\//), r = box(/^front-cab\/windscreen-right\/glass\//);
    for (const g of [l, r]) {
      expect(size(g, 2)).toBeLessThan(1);
      expect(size(g, 1)).toBeLessThan(0.68);
      expect(Math.max(Math.abs(g.min[2]!), Math.abs(g.max[2]!))).toBeLessThan(1.15);
    }
    const bars = nodes.filter((n) => /^front-cab\/windscreen-left\/guard\//.test(n.id) && n.material === "guardBar");
    expect(bars.reduce((a, n) => a + n.tri[1], 0)).toBeGreaterThanOrEqual(2 * 18);
  });

  it("draws both lightning bolts whole, from under the handrail to the ledge, beside a crest of several colours", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      for (const s of ["left", "right"]) {
        const b = box(new RegExp(`^${end}/lightning-bolt-${s}/`));
        expect(size(b, 1)).toBeGreaterThan(0.8);
        expect(size(b, 2)).toBeGreaterThan(0.4);
      }
      expect(new Set(nodes.filter((n) => n.id.startsWith(`${end}/crest/`)).map((n) => n.material)).size).toBeGreaterThanOrEqual(4);
      for (const part of ["class", "number", "railway", "shed", "flag"]) box(new RegExp(`^${end}/${part}/`));
      expect(size(box(new RegExp(`^${end}/number/`)), 2)).toBeGreaterThan(0.6);
    }
  });

  it("recesses the buffer beam deep under the ledge, between the cab's side cheeks", () => {
    const wall = box(/^front-cab\/recess\//), ledge = box(/^front-cab\/ledge\//);
    const back = nodes.filter((n) => /^front-cab\/recess\//.test(n.id) && n.material === "recess" && n.max![1]! < 1.5);
    expect(Math.max(...back.map((n) => n.max![0]!))).toBeLessThan(ledge.max[0]! - 0.5);
    expect(size(wall, 2)).toBeLessThan(2.75);
    expect(box(/^body\/front-cab-shell\/right\/skirt\//).min[1]).toBeLessThan(0.9);
  });

  it("has six small flat windows a side, each over a louvre, with ribs between the bays", () => {
    for (const side of ["right-side", "left-side"]) {
      for (let i = 1; i <= 6; i++) {
        const w = box(new RegExp(`^sides/${side}/room-window-${i}/pane/`)), l = box(new RegExp(`^sides/${side}/louvre-${2 * i - 1}/`));
        expect(size(w, 0)).toBeLessThan(0.8);
        expect(size(w, 1)).toBeLessThan(0.25);
        expect((w.min[0]! + w.max[0]!) / 2).toBeCloseTo((l.min[0]! + l.max[0]!) / 2, 2);
        expect(w.min[1]).toBeGreaterThan(l.max[1]!);
      }
      expect(nodes.filter((n) => n.id.startsWith(`sides/${side}/ribs/`)).length).toBeGreaterThan(0);
      box(new RegExp(`^sides/${side}/railway-name/`));
    }
  });

  it.runIf(livery === "shatabdi")("paints the cab sides and the upper body in the yellow of the face's top", () => {
    const { json, bin } = parseGlb(glb);
    const colours = (mat: string) => new Set(collectTriangles(json, bin).filter((t) => t.material === mat).map((t) => String(t.color)));
    expect(colours("cream").size).toBe(1);
    expect(colours("cream")).toEqual(colours("accent"));
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris, [...dir], 0.04).filter((p) => p[1]! > 1.1).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the windscreen and the paint in the distant model", () => {
    const m = irWap4Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
    expect(mats.has("lodGlass")).toBe(true);
    expect(mats.has(livery === "rajdhani" ? "accent" : "cream")).toBe(true);
  });
});
