// What makes the OBB 1040 recognisable (assets/obb-1040/SOURCES.md): a lightly
// creased face with rounded corners, low windscreens under a dark domed roof, big
// round headlamps on drums and one on the roof, the emblem over the number, the
// cream stripe, and four even wheels in an open, sprung frame.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { obb1040, obb1040Lod } from "../generator/obb1040.ts";
import { EAVES, STRIPE } from "../generator/obb1040Body.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("OBB 1040", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp, material?: string) => nodes.filter((n) => n.min && re.test(n.id) && (!material || n.material === material));
  const box = (re: RegExp, material?: string) => {
    const g = of(re, material);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = obb1040();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("has two low windscreens that end under the eaves and well inside the corners", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      const pane = box(new RegExp(`body/${end}/skin/windscreen-(left|right)/`), "glass"), face = box(new RegExp(`body/${end}/skin/red-face/`));
      expect(pane.max[1]).toBeLessThan(EAVES - 0.1);
      expect(pane.max[1]! - pane.min[1]!).toBeLessThan(0.75);
      expect(face.max[2]! - pane.max[2]!).toBeGreaterThan(0.4);
    }
  });

  it("has a dark roof: no red over the eaves but the machine room's edge", () => {
    expect(box(/body\/(front|rear)-cab\/skin\/red-face\//).max[1]).toBeLessThanOrEqual(EAVES + 1e-6);
    expect(box(/body\/machine-room\//, "red").max[1]).toBeLessThan(3.73);
    expect(box(/body\/machine-room\//, "roof").max[1]).toBeGreaterThan(3.9);
  });

  it("has big protruding round headlamps, a round lamp on the roof and one tail lamp", () => {
    for (const [end, e] of [["front-cab", 1], ["rear-cab", -1]] as const) {
      for (const side of ["left", "right"]) {
        const lamp = box(new RegExp(`body/${end}/fittings/lamps/${side}/`));
        expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.45);
        expect(lamp.max[0]! - lamp.min[0]!).toBeGreaterThan(0.2);
      }
      expect(box(new RegExp(`body/${end}/fittings/roof-lamp/`), "lampHead").min[1]).toBeGreaterThan(EAVES);
      // over the reader's right headlamp: -z at the front, +z at the rear
      const tail = box(new RegExp(`body/${end}/fittings/lamps/tail-lamp/`), "lampTail");
      expect(Math.sign(tail.min[2]! + tail.max[2]!)).toBe(-e);
    }
  });

  it("wears the emblem over the number, both under the cream stripe", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      const sign = box(new RegExp(`body/${end}/fittings/emblem/`)), number = box(new RegExp(`body/${end}/fittings/number/`)), stripe = box(new RegExp(`body/${end}/skin/cream-face/`));
      expect(number.max[1]).toBeLessThan(sign.min[1]!);
      expect(sign.max[1]).toBeLessThan(stripe.min[1]!);
      expect(stripe.min[1]).toBeCloseTo(STRIPE[0], 3);
      expect(stripe.max[1]).toBeCloseTo(STRIPE[1], 3);
    }
  });

  it("shows the wheels under the frame, a round box and two coil springs at each", () => {
    // two bogies, two axles, two sides
    const boxes = of(/bogies\/.*\/axle-box/, "boxLid");
    expect(boxes.length).toBeGreaterThanOrEqual(8);
    expect(of(/bogies\/.*\/springs(-2)?\//, "spring").length).toBeGreaterThanOrEqual(16);
    expect(box(/bogies\/.*\/frame\//).min[1]).toBeGreaterThan(0.35);
  });

  it("has no flicker and no hole in the body, and a distant model in the same colours", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    // the open ends of thin tubes (grips, handrail, hoses) are no holes in the body
    const tubes = ["corner-grips", "handrail"].flatMap((k) => ["front-cab", "rear-cab"].map((c) => box(new RegExp(`body/${c}/fittings/${k}/`))));
    const tube = (p: readonly number[]) => tubes.some((b) => p[1]! > 1.7 && [0, 1, 2].every((i) => p[i]! >= b.min[i]! - 0.01 && p[i]! <= b.max[i]! + 0.01));
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1 && p[1]! < 3.95 && !tube(p)), dir.join()).toEqual([]);
    const lod = obb1040Lod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100); // the build's own limit (lodBudget)
    const mats = new Set(leaves(lod.sourceTree("x", "x").root).map((n) => n.material));
    for (const m of ["red", "cream", "roof"]) expect(mats.has(m), m).toBe(true);
  });
});
