// What makes the DR VT 18.16 recognisable (docs/models/recognisable-trains.md "dr-vt1816").

import { describe, expect, it } from "vitest";
import { vt1816, vt1816Lod, vt1816Train } from "../generator/drVt1816";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

/** The nose's tip in the model's x: the coupler's face is 0.35 m ahead of it. */
const TIP = 25.51 / 2 - 0.35;

describe("the DR VT 18.16's face", () => {
  const m = vt1816();
  const glb = toGlb("proc-vehicle-dr-vt1816", m);
  const tris = readTriangles(glb);
  const nodes = leaves(vt1816().sourceTree("vt1816", "VT 18.16").root);
  const box = (prefix: string) => {
    const list = nodes.filter((n) => n.id.startsWith(prefix));
    expect(list.length, prefix).toBeGreaterThan(0);
    return [0, 1, 2].map((i) => [Math.min(...list.map((n) => n.min![i]!)), Math.max(...list.map((n) => n.max![i]!))] as const);
  };
  const skin = tris.filter((t) => t.p.every((q) => q[0] > TIP - 2.4));
  /** The foremost point of the given paint between two heights and two distances from the centre line. */
  const front = (mat: string, y0: number, y1: number, z0: number, z1: number) =>
    Math.max(...skin.filter((t) => t.material === mat).flatMap((t) => t.p).filter(([, y, z]) => y >= y0 && y <= y1 && Math.abs(z) >= z0 && Math.abs(z) <= z1).map((q) => q[0]));

  it("rounds the nose in plan and swells the cream dome over the red belt", () => {
    // the belt at the lamps lies well behind the middle, the corner far behind it
    expect(front("red", 1.25, 1.7, 0, 0.1) - front("red", 1.25, 1.7, 0.7, 0.9)).toBeGreaterThan(0.2);
    expect(front("red", 1.25, 1.7, 0, 0.1) - front("red", 1.25, 1.7, 1.3, 1.5)).toBeGreaterThan(0.9);
    // the dome: no step back at the crease, then round over to the bonnet
    const at = (y0: number, y1: number) => TIP - front("cream", y0, y1, 0, 0.2);
    expect(at(2.3, 2.36)).toBeLessThan(0.25);
    expect(at(2.6, 2.7)).toBeLessThan(0.5);
    expect(at(3.2, 3.32)).toBeGreaterThan(1.7);
  });

  it("hangs a deep round bulb under the black band, narrowing to its keel", () => {
    const [bx, by] = box("nose/bulb");
    expect(by![0]).toBeLessThan(0.35);
    expect(bx![1]).toBeGreaterThan(TIP - 0.05);
    const grey = skin.filter((t) => t.material === "skirt").flatMap((t) => t.p);
    const half = (y0: number, y1: number) => Math.max(...grey.filter((q) => q[1] >= y0 && q[1] <= y1 && q[0] > TIP - 1.5).map((q) => Math.abs(q[2])));
    expect(half(0.3, 0.4)).toBeLessThan(half(0.75, 1.02) - 0.35);
  });

  it("sets a big headlight under a small red lamp each side, in chrome housings, the emblem and the number between them", () => {
    for (const s of [-1, 1]) {
      const lens = (mat: string) => triBounds(skin.filter((t) => t.material === mat && t.p.every((q) => q[2] * s > 0.3 && q[1] < 3)));
      const [big, small] = [lens("lampWhite"), lens("lampRed")];
      expect(big.max[1] - big.min[1]).toBeGreaterThan(0.3);
      expect(big.max[1] - big.min[1]).toBeGreaterThan(1.5 * (small.max[1] - small.min[1]));
      expect(small.min[1]).toBeGreaterThan(big.max[1]);
    }
    const [, ey, ez] = box("nose/emblem");
    expect(ez![1] - ez![0]).toBeGreaterThan(0.85);
    const [, ny, nz] = box("nose/running-number");
    expect(ny![0]).toBeGreaterThan(ey![1]);
    expect(nz![1] - nz![0]).toBeGreaterThan(0.7);
  });

  it("raises a cab that narrows upward, with a bowed windscreen of two panes and two windows a side", () => {
    const glass = skin.concat(tris).filter((t) => t.material === "glass" && t.p.every((q) => q[1] > 3.35 && q[0] > TIP - 5)).flatMap((t) => t.p);
    const wide = (y0: number, y1: number) => Math.max(...glass.filter((q) => q[1] >= y0 && q[1] <= y1).map((q) => Math.abs(q[2])));
    expect(wide(3.4, 3.6)).toBeGreaterThan(wide(3.95, 4.1) + 0.15);
    const screen = nodes.filter((n) => n.id.startsWith("cockpit/windscreen"));
    // both panes stop short of the centre post
    expect(screen.every((n) => n.min![2] > 0 || n.max![2] < 0)).toBe(true);
    const foot = glass.filter((q) => q[1] < 3.55);
    const tip = (z0: number, z1: number) => Math.max(...foot.filter((q) => Math.abs(q[2]) >= z0 && Math.abs(q[2]) <= z1).map((q) => q[0]));
    expect(tip(0, 0.2) - tip(0.8, 1.05)).toBeGreaterThan(0.12);
  });

  it("covers the coupler in its opening and keeps the length", () => {
    const [cx, cy] = box("nose/coupler/cover");
    expect(cy![0]).toBeGreaterThan(1.03);
    expect(cx![1]).toBeGreaterThan(TIP + 0.2);
    expect(triBounds(tris).max[0]).toBeCloseTo(25.51 / 2, 2);
  });

  it("lays the louvres on the shoulder, over the four portholes", () => {
    for (const side of ["right-side", "left-side"]) {
      const [, ly] = box(`body/${side}/louvres/louvre-1`);
      const [, py] = box(`body/${side}/portholes`);
      expect(ly![0]).toBeGreaterThan(py![1]);
      expect(ly![1]).toBeLessThan(3.8);
    }
  });

  it("rounds the belly between the bogies and leaves the bogies open under a skirt plate", () => {
    const grey = tris.filter((t) => t.material === "skirt").flatMap((t) => t.p);
    const low = (d0: number, d1: number) => Math.min(...grey.filter((q) => TIP - q[0] >= d0 && TIP - q[0] <= d1).map((q) => q[1]));
    expect(low(10, 18.8)).toBeLessThan(0.4);
    expect(low(2.9, 8.9)).toBeGreaterThan(0.7);
    expect(low(20, 24.5)).toBeGreaterThan(0.7);
  });

  it("closes a train's joints to a narrow seam: each skin reaches past its end wall", () => {
    const cars = vt1816Train(2);
    const t = readTriangles(toGlb("proc-vehicle-dr-vt1816", vt1816({ unit: "train", cars: "2" })));
    const cream = t.filter((q) => q.material === "cream").flatMap((q) => q.p.map((p) => p[0]));
    const gap = Math.min(...cream.filter((x) => x > cars[0]!.lo)) - Math.max(...cream.filter((x) => x < cars[0]!.lo));
    expect(gap).toBeGreaterThan(0.1);
    expect(gap).toBeLessThan(0.3);
  });

  it("stays within the budget, without overlaps, and keeps the red cab from afar", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(15_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const low = vt1816Lod({});
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    const far = readTriangles(toGlb("proc-vehicle-dr-vt1816", low));
    expect(triBounds(far.filter((t) => t.material === "red" && t.p.some((q) => q[1] > 4))).max[1]).toBeCloseTo(4.2, 1);
  });
});
