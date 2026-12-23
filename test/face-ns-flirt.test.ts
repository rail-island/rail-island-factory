// What makes NS's FLIRT 3 recognisable (docs/models/netherlands-trains.md, assets/ns-flirt/SOURCES.md): the
// low windscreen coming to a point in a yellow front that hangs in a bow, the large slanting lamp units at the
// corners, the ribbed crash absorbers either side of an open coupler, the blue field's round front.
import { beforeAll, describe, expect, it } from "vitest";
import { NS_FLIRT } from "../generator/nlFlirt.ts";
import { nsFlirt, nsFlirtLod } from "../generator/nlUnits.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** Where the absorbers' front stands; the coupler reaches 0.5 m ahead of it. */
const TIP = 22.85 / 2 - 0.5;
type P = [number, number, number];

describe("NS FLIRT", () => {
  let end: LeafNode[], middle: LeafNode[], tris: Array<{ material: string; p: P[] }>;
  const car = (unit: string) => leaves(nsFlirt({ unit }).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The lowest corner of a colour on the front within `w` of z. */
  const foot = (mat: string, z: number, w: number): number => Math.min(...tris.filter((t) => t.material === mat).flatMap((t) => t.p).filter((p) => p[0] > TIP - 1.2 && Math.abs(Math.abs(p[2]) - z) < w).map((p) => p[1]));
  beforeAll(() => {
    end = car("endCar"); middle = car("middleCar");
    const g = parseGlb(nsFlirt({ unit: "endCar" }).toGlb("x"));
    tris = collectTriangles(g.json, g.bin) as unknown as typeof tris;
  });

  it("brings the windscreen low to a shallow point, the yellow under it in a bow", () => {
    const pane = box(new RegExp(`^${NOSE}/windscreen`), end, "cabGlass");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.75);
    expect(foot("cabGlass", 0, 0.05)).toBeLessThan(2.45);
    expect(foot("cabGlass", 0.9, 0.06)).toBeGreaterThan(foot("cabGlass", 0, 0.05) + 0.05);
    expect(foot("yellow", 0, 0.05)).toBeLessThan(1.82);
    expect(foot("yellow", 1.05, 0.04)).toBeGreaterThan(foot("yellow", 0, 0.05) + 0.1);
  });

  it("carries the yellow up both pillars to the roof", () => {
    for (const p of ["pillar", "pillar-2"]) {
      const b = box(new RegExp(`^${NOSE}/${p}/`), end, "yellow");
      expect(b.max[1]).toBeGreaterThan(3.75);
      expect(b.max[0]! - b.min[0]!).toBeGreaterThan(1.4);
    }
  });

  it("sets a slanting lamp unit into each corner between white and grey", () => {
    for (const s of [1, -1]) {
      const pod = tris.filter((t) => t.material === "lampPod").flatMap((t) => t.p).filter((p) => p[2] * s > 0);
      const z = pod.map((p) => p[2] * s), y = pod.map((p) => p[1]);
      expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(0.5);
      expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.2);
      // its upper edge climbs outwards
      const inner = Math.max(...pod.filter((p) => p[2] * s < 0.62).map((p) => p[1])), outer = Math.max(...pod.filter((p) => p[2] * s > 1.0).map((p) => p[1]));
      expect(outer).toBeGreaterThan(inner + 0.07);
    }
    for (const side of ["lamp-right", "lamp-left"]) for (const mat of ["lampHead", "lampRed"]) expect(of(new RegExp(`^${NOSE}/${side}/`), end, mat).length, `${side} ${mat}`).toBeGreaterThan(0);
  });

  it("carries ribbed absorbers either side of an open pocket with the coupler", () => {
    for (const [a, s] of [["crash-absorber", 1], ["crash-absorber-2", -1]] as const) {
      const b = box(new RegExp(`^${NOSE}/${a}/`), end, "absorber");
      expect(Math.min(Math.abs(b.min[2]!), Math.abs(b.max[2]!))).toBeGreaterThan(0.7);
      expect(Math.sign(b.min[2]! + b.max[2]!)).toBe(s);
      expect(b.max[0]).toBeCloseTo(TIP, 2);
      // five ribs of two faces and two cheeks beside the box
      expect(of(new RegExp(`^${NOSE}/${a}/`), end, "absorber").length).toBeGreaterThanOrEqual(21);
    }
    expect(box(new RegExp(`^${NOSE}/coupler`), end).max[0]).toBeCloseTo(TIP + 0.5, 2);
    // no grey bumper across the pocket
    const across = tris.filter((t) => t.material === "grey" && t.p.every((p) => Math.abs(p[2]) < 0.6 && p[1] < 1.4 && p[0] > TIP - 0.5));
    expect(across).toHaveLength(0);
    expect(box(new RegExp(`^${NOSE}/plough`), end).min[1]).toBeLessThan(0.25);
  });

  it("gives each car its windows and two double doors, the third car one window more", () => {
    const glass = (from: LeafNode[]) => of(/^body\/right-side\/windows-/, from, "glass").length;
    expect(glass(end)).toBe(7);
    expect(glass(middle)).toBe(6);
    for (const c of [end, middle]) expect(of(/^body\/right-side\/doors\//, c, "yellow")).toHaveLength(4);
    const count = (n: string) => leaves(nsFlirt({ unit: "train", cars: n }).sourceTree("x", "x").root).filter((l) => /right-side\/windows-/.test(l.id) && l.material === "glass").length;
    expect(count("4") - count("3")).toBe(7);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(NS_FLIRT.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "3" }, { unit: "train", cars: "4" }] as ParamValues[]) {
      const m = nsFlirt(v), n = v.unit === "train" ? Number(v.cars) : 1, far = nsFlirtLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
