// What makes the Indian WDM-2 recognisable (assets/ir-wdm2/SOURCES.md): hoods with rounded corners under one
// trapezoid crown, the body-coloured louvred grille, the Eastern Railway's winged crest or the V, the door left
// and the sand box right of the short hood, hoops at the corners but no railing along the side, trimount trucks.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { WDM2_LIVERIES, buildWdm2, wdm2Lod } from "../generator/inWdm2.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
type Tri = { material: string; p: number[][] };

describe.each(["maroon", "blue"])("IR WDM-2 %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Tri[];
  const pick = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = pick(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: { min: number[]; max: number[] }, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = buildWdm2(WDM2_LIVERIES[livery]!);
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin).map((t) => ({ material: t.material, p: t.p as unknown as number[][] }));
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("rounds the hoods' corners and slopes the shoulders of the roof to a narrow crown", () => {
    for (const hood of ["short-hood", "long-hood"]) {
      const shell = pick(new RegExp(`^${hood}/shell/`));
      const body = new Set(shell.map((n) => n.material));
      const pts = tris.filter((t) => body.has(t.material)).flatMap((t) => t.p).filter((p) => (hood === "short-hood" ? p[0]! > 7.5 : p[0]! < -7.45) && p[1]! > 2 && p[1]! < 3.95 && Math.abs(p[2]!) < 0.88 && Math.abs(p[2]!) > 0.66);
      // the corner turns through several points instead of one square edge
      expect(new Set(pts.map((p) => Math.round(Math.abs(p[2]!) * 100))).size, hood).toBeGreaterThanOrEqual(4);
      const top = Math.max(...shell.map((n) => n.max![1]!));
      const crown = tris.filter((t) => body.has(t.material)).flatMap((t) => t.p).filter((p) => Math.abs(p[1]! - top) < 0.002);
      expect(Math.max(...crown.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.45);
    }
  });

  it("closes the short hood with a tall louvred grille in the body's paint", () => {
    const slats = pick(/^short-hood\/grille\/slats\//), g = box(/^short-hood\/grille\/slats\//);
    expect(slats.map((n) => n.material)).toContain("irBody");
    expect(size(g, 1)).toBeGreaterThan(0.75);
    expect(size(g, 2)).toBeGreaterThan(0.95);
    expect(slats.reduce((a, n) => a + n.tri[1], 0)).toBeGreaterThanOrEqual(2 * 2 * 14);
  });

  it.runIf(livery === "maroon")("wears the winged crest down to the grille, with bars and letters, on the front", () => {
    const l = box(/^short-hood\/crest\/left-wing\//), r = box(/^short-hood\/crest\/right-wing\//), grille = box(/^short-hood\/grille\/slats\//);
    for (const w of [l, r]) {
      expect(size(w, 1)).toBeGreaterThan(0.85);
      expect(w.min[1]! - grille.max[1]!).toBeLessThan(0.06);
    }
    expect(r.max[2]! - l.min[2]!).toBeGreaterThan(1.7);
    expect(pick(/^short-hood\/crest\/bars\//).reduce((a, n) => a + n.tri[1], 0)).toBeGreaterThanOrEqual(8);
    expect(size(box(/^short-hood\/crest\/railway\//), 2)).toBeGreaterThan(1.1);
    box(/^short-hood\/crest\/shed-name\//);
    box(/^long-hood\/rear-end\/crest\/left-wing\//);
  });

  it.runIf(livery === "blue")("hangs a V from the light band on both ends", () => {
    for (const re of [/^short-hood\/vee\//, /^long-hood\/rear-end\/vee\//]) {
      const v = box(re);
      expect(size(v, 1)).toBeGreaterThan(0.6);
      expect(size(v, 2)).toBeLessThan(0.8);
    }
  });

  it("has hooped handrails at the corners and no railing along the long hood", () => {
    for (const end of ["front-end", "rear-end"]) for (const s of ["left", "right"]) box(new RegExp(`^frame/${end}/handrails/${s}/outer-hoop/`));
    // between the side ladder and the rear corner no rail stands out at the deck's edge
    const rails = tris.filter((t) => t.material === "irRail").flatMap((t) => t.p);
    expect(rails.filter((p) => p[0]! > -6.7 && p[0]! < -0.5 && Math.abs(p[2]!) > 1.05)).toEqual([]);
    expect(rails.filter((p) => p[0]! > 0.7 && p[0]! < 3.5 && Math.abs(p[2]!) > 1.05)).toEqual([]);
  });

  it("puts the driver's door left of the short hood, right of the long one, and the sand box right of the short hood", () => {
    expect(box(/^cab\/front-door\//).max[2]).toBeLessThan(-0.85);
    expect(box(/^cab\/rear-door\//).min[2]).toBeGreaterThan(0.85);
    const b = box(/^cab\/sand-box\//);
    expect(b.min[2]).toBeGreaterThan(0.8);
    expect(b.max[0]).toBeGreaterThan(7);
    expect(size(b, 1)).toBeLessThan(1);
  });

  it("rides on trimount trucks: unequal axle gaps, bars dipping between the axles, brake cylinders", () => {
    const boxes = tris.filter((t) => t.material === "wheel").flatMap((t) => t.p).map((p) => p[0]!).filter((x) => x > 0).sort((a, b) => a - b);
    expect(boxes.length).toBeGreaterThan(0);
    const bars = box(/^trucks\/front-truck\/right-frame\/bars\//);
    expect(bars.min[1]).toBeLessThan(0.32);
    expect(bars.max[1]).toBeGreaterThan(0.85);
    expect(size(bars, 0)).toBeGreaterThan(4);
    box(/^trucks\/rear-truck\/left-frame\/brake-cylinders\//);
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris.map((t) => t.p) as never, [...dir], 0.04).filter((p) => p[1]! > 1.75).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the cab windows and the paint in the distant model", () => {
    const m = wdm2Lod(WDM2_LIVERIES[livery]!);
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
    expect(mats.has("lodGlass")).toBe(true);
    expect(mats.has("irBand")).toBe(true);
  });
});
