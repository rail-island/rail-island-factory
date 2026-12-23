// What makes the SBB Ae 8/14 11852 "Landilok" recognisable (docs/models/recognisable-locos.md, assets/sbb-ae814/SOURCES.md):
// two halves hinged back to back, seven axles each, the leaning bowed face with three screens, the lamps on the brow.
import { beforeAll, describe, expect, it } from "vitest";
import { AXLES, BUFFERS, CARRIER, DRIVER, OPENINGS, SCREENS, TIP, sbbAe814, sbbAe814Lod } from "../generator/sbbAe814.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("SBB Ae 8/14 Landilok", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = sbbAe814();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("is two hinged halves, 34.01 m over the buffers", () => {
    const m = sbbAe814(), xs = tris.flatMap((t) => t.p.map((q) => q[0]!));
    expect(Math.max(...xs)).toBeCloseTo(BUFFERS, 2);
    expect(Math.min(...xs)).toBeCloseTo(-BUFFERS, 2);
    expect(m.triangleCount()).toBeLessThanOrEqual(32_000);
    expect(nodes.some((n) => n.id.includes("bellows") || n.id.includes("joint"))).toBe(true);
  });

  it("stands on seven axles a half, four of them driven by larger wheels", () => {
    expect(AXLES.filter(([, driven]) => driven).length).toBe(4);
    const tyre = (x: number) => Math.max(...tris.filter((t) => t.material === "wheel" && t.p.every((q) => Math.abs(q[0]! - x) < 0.7)).flatMap((t) => t.p.map((q) => q[1]!)));
    for (const [x, driven] of AXLES) for (const e of [1, -1]) expect(tyre(e * x), String(e * x)).toBeCloseTo(2 * (driven ? DRIVER : CARRIER) - 0.01, 1);
  });

  it("leans its bowed face back, with a narrow screen between two wide ones", () => {
    const faceX = (y: number) => Math.max(...tris.filter((t) => t.material === "paint" && t.p.some((q) => Math.abs(q[1]! - y) < 0.02 && Math.abs(q[2]!) < 0.3)).flatMap((t) => t.p.filter((q) => Math.abs(q[1]! - y) < 0.02).map((q) => q[0]!)));
    expect(faceX(0.89)).toBeCloseTo(TIP, 1);
    expect(faceX(0.89) - faceX(3.36)).toBeGreaterThan(0.5);
    expect(SCREENS.outer[1] - SCREENS.outer[0]).toBeGreaterThan(1.5 * 2 * SCREENS.mid);
    const panes = tris.filter((t) => t.material === "glass" && t.p.every((q) => q[0]! > 15.4)).flatMap((t) => t.p.map((q) => q[2]!));
    expect(Math.min(...panes)).toBeCloseTo(-Math.max(...panes), 2);
  });

  it("carries the white lamp over the red one on the brow, at both ends", () => {
    for (const e of [1, -1]) {
      const at = (mat: string) => tris.filter((t) => t.material === mat && t.p.every((q) => q[0]! * e > 15 && q[1]! > 3.3)).flatMap((t) => t.p.map((q) => q[1]!));
      expect(Math.min(...at("lampHead"))).toBeGreaterThan(Math.max(...at("lampRed")));
    }
  });

  it("has two groups of louvre, window, louvre, window a side, alike about the middle axle", () => {
    expect(OPENINGS.length).toBe(8);
    for (let i = 0; i < 4; i++) {
      const [a, b, k] = OPENINGS[i]!, mirror = OPENINGS[i + 4]!;
      expect(mirror[2]).toBe(k);
      expect(a + mirror[1]).toBeCloseTo(2 * AXLES[3]![0], 2);
      expect(b + mirror[0]).toBeCloseTo(2 * AXLES[3]![0], 2);
    }
  });

  it("raises the rear pantograph only and keeps the main switch on the front half", () => {
    expect(box(/rear-pantograph/).max[1]! - box(/front-pantograph/).max[1]!).toBeGreaterThan(1);
    expect(box(/main-switch/).min[0]!).toBeGreaterThan(0);
    expect(nodes.some((n) => /rear-half.*main-switch/.test(n.id))).toBe(false);
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const body = (p: readonly number[]) => p[1]! > 1.1 && p[1]! < 4;
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      // at most stray samples at an edge, never a gap
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).filter(body).length, dir.join()).toBeLessThanOrEqual(6);
  });

  it("keeps the livery and the joint in the distant model", () => {
    const m = sbbAe814Lod();
    expect(m.triangleCount()).toBeLessThanOrEqual(200);
    const low = parseGlb(m.toGlb("low")), mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["paint", "roof", "bellows", "lodGlass"]) expect(mats.has(x), x).toBe(true);
  });
});
