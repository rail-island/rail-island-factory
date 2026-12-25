// What makes the Himmelstreppe recognisable (docs/models/austria-units.md, assets/noevog-himmelstreppe/SOURCES.md):
// the octagonal windscreen in a leaning grey shield, the slanted cab window with its mirror, the low ribbed crash
// boxes beside the coupler, and the brush script on both sides, the right way round.
import { beforeAll, describe, expect, it } from "vitest";
import { noevogHimmelstreppe, noevogHimmelstreppeLod } from "../generator/atHimmelstreppe.ts";
import { scriptTriangles, SCRIPT_HEIGHT, SCRIPT_WIDTH } from "../generator/atHimmelstreppeScript.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("Himmelstreppe", () => {
  const cars: Record<string, LeafNode[]> = {};
  let tris: Tri[] = [];
  const box = (unit: string, re: RegExp, mat?: string) => {
    const g = cars[unit]!.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    for (const unit of ["endCar", "middleCar"]) cars[unit] = leaves(noevogHimmelstreppe({ unit }).sourceTree("x", "x").root);
    const g = parseGlb(noevogHimmelstreppe({ unit: "endCar" }).toGlb("test"));
    tris = collectTriangles(g.json, g.bin);
  });

  it("cuts the windscreen's upper corners and curves its foot", () => {
    const pane = cars.endCar!.filter((n) => /\/front(\/|$)/.test(`/${n.id}`) && n.material === "cabGlass");
    expect(pane.length).toBeGreaterThan(0);
    const b = { min: pane.map((n) => n.min!), max: pane.map((n) => n.max!) };
    const x0 = Math.min(...b.min.map((p) => p[0]!));
    // the front's glass by height: half its width in a thin slice
    const half = (y0: number, y1: number): number => Math.max(...tris.flatMap((t) => (t.material === "cabGlass" && t.p.every((p) => p[0] > x0 - 0.01 && p[1] >= y0 && p[1] <= y1) ? t.p.map((p) => Math.abs(p[2])) : [0])));
    expect(Math.max(...b.max.map((p) => p[2]!))).toBeCloseTo(1.052, 2);
    expect(Math.max(...b.max.map((p) => p[1]!)) - Math.min(...b.min.map((p) => p[1]!))).toBeGreaterThan(1.45);
    expect(half(3.1, 3.15)).toBeLessThan(0.78);
    expect(half(3.1, 3.15)).toBeGreaterThan(0.5);
    // leaning back
    expect(Math.max(...b.max.map((p) => p[0]!)) - x0).toBeGreaterThan(0.45);
  });

  it("slants the cab window in a frame, with a mirror housing on each side", () => {
    const w = box("endCar", /cab-window/, "cabGlass");
    expect(w.max[0]! - w.min[0]!).toBeGreaterThan(1.1);
    expect(w.max[1]! - w.min[1]!).toBeGreaterThan(0.75);
    const m = box("endCar", /mirror/, "mirror");
    expect(m.max[1]! - m.min[1]!).toBeGreaterThan(0.35);
    expect(m.max[2]).toBeCloseTo(-m.min[2]!, 3);
    expect(m.max[2]).toBeGreaterThan(1.45);
  });

  it("has low ribbed crash boxes behind the coupler's face", () => {
    const c = box("endCar", /crash-box/, "crash"), k = box("endCar", /coupler/, "couplerPlate"), all = box("endCar", /./);
    expect(c.max[1]).toBeLessThan(0.75);
    expect(c.min[1]).toBeGreaterThan(0.3);
    expect(c.max[0]! - c.min[0]!).toBeGreaterThan(0.7);
    expect(k.max[0]).toBeGreaterThan(c.max[0]! + 0.35);
    expect(all.max[0]).toBeCloseTo(17.07 / 2, 3);
  });

  it("paints the script the same way round on both sides", () => {
    const flat = scriptTriangles(SCRIPT_WIDTH), us = flat.map((p) => p[0]), vs = flat.map((p) => p[1]);
    expect(Math.max(...us)).toBeCloseTo(SCRIPT_WIDTH, 1);
    expect(Math.max(...vs)).toBeCloseTo(SCRIPT_HEIGHT, 1);
    // the D's bowl and the H's bars reach the script's top; the e's tail at its end stays low
    const top = (a: number, b: number, u: readonly number[], v: readonly number[]): number => Math.max(...v.filter((_, i) => u[i]! > a && u[i]! < b));
    expect(top(0, 1.6, us, vs)).toBeGreaterThan(top(4.4, 5.6, us, vs) + 0.25);
    const white = box("endCar", /script/, "white");
    expect(white.max[0]! - white.min[0]!).toBeCloseTo(SCRIPT_WIDTH, 1);
    // on the model: the reader's left is the rear on the +Z side, the front on the other
    for (const s of [1, -1]) {
      const pts = tris.filter((t) => t.material === "white" && t.p.every((p) => p[2] * s > 1.3 && p[1] < 1.6)).flatMap((t) => t.p);
      const u = pts.map((p) => (s > 0 ? p[0] - white.min[0]! : white.max[0]! - p[0])), v = pts.map((p) => p[1] - white.min[1]!);
      expect(top(0, 1.6, u, v), `side ${s}`).toBeGreaterThan(top(4.4, 5.6, u, v) + 0.25);
    }
  });

  it("marks every pane as glass and nothing else", () => {
    const palette = (noevogHimmelstreppe() as unknown as { palette: Record<string, { glass?: boolean }> }).palette;
    for (const [name, m] of Object.entries(palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const unit of ["endCar", "middleCar", "train"]) {
      const m = noevogHimmelstreppe({ unit }), far = noevogHimmelstreppeLod({ unit }), n = unit === "train" ? 3 : 1;
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test")), unit).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far")), unit).toEqual([]);
      expect(far.triangleCount(), unit).toBeLessThanOrEqual(100 * n);
    }
  });
});
