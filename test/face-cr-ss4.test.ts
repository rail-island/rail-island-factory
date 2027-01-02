// What makes the SS4G (generator/cnSs4*.ts) recognisable, as measured on the photographs in assets/cr-ss4: the
// creased face under an overhanging rim, the lower edge cut up over the bogies, the open bowed pilot, two
// sections back to back with one pantograph up.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-cr-ss4";
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const mesh = DESIGNS.get(ID)!.build({});
const leaves = walk(mesh.sourceTree(ID, "CR SS4").root).filter((n) => n.min && n.max);
const glb = mesh.toGlb(ID);
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
const bounds = (re: RegExp, material?: string) => {
  const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
  expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
  const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
  const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
  return { min, max, size: max.map((v, k) => v - min[k]!) };
};
/** The lowest point of the blue walls in an x range of the front section. */
const sill = (x0: number, x1: number): number => {
  let low = Infinity;
  for (const t of tris) {
    if (t.material !== "ssBlue" || !t.p.every((p) => Math.abs(p[2]! - 1.5) < 1e-3)) continue;
    for (let i = 0; i < 3; i++) {
      const a = t.p[i]!, b = t.p[(i + 1) % 3]!;
      for (let k = 0; k <= 20; k++) { const x = a[0]! + ((b[0]! - a[0]!) * k) / 20; if (x > x0 && x < x1) low = Math.min(low, a[1]! + ((b[1]! - a[1]!) * k) / 20); }
    }
  }
  return low;
};

describe("CR SS4", () => {
  it("is two sections, 32.832 m over the couplers, inside the 3.1 m gauge", () => {
    const { min, max } = bounds(/./);
    expect(max[0]! - min[0]!).toBeCloseTo(32.832, 2);
    expect(max[2]).toBeLessThanOrEqual(1.55);
    expect(min[2]).toBeGreaterThanOrEqual(-1.55);
  });

  it("leans its screens back above a crease and its lamps' plane in below it", () => {
    const lamp = bounds(/section-1\/body\/face\/lamp-plane\//), screen = bounds(/section-1\/body\/face\/screen-plane\//);
    expect(lamp.max[1]).toBeCloseTo(2.57, 2);
    expect(screen.min[1]).toBeCloseTo(2.57, 2);
    expect(lamp.max[0]).toBeCloseTo(16.08, 2);
    const middle = (y: number): number => Math.max(...tris.filter((t) => t.material === "ssCream" || t.material === "ssStripe").flatMap((t) => t.p).filter((p) => Math.abs(p[1]! - y) < 2e-3 && Math.abs(p[2]!) < 1e-3).map((p) => p[0]!));
    expect(16.08 - middle(1.58)).toBeGreaterThan(0.18); // undercut
    expect(16.08 - middle(3.585)).toBeGreaterThan(0.18); // raked
  });

  it("stands the cap's rim 0.05 m out over the face and the cab's sides, dark below", () => {
    const rim = bounds(/section-1\/body\/cab-roof\/rim\//), under = bounds(/section-1\/body\/cab-roof\/rim\//, "shade");
    expect(rim.max[0]).toBeCloseTo(15.87, 2);
    expect(rim.max[2]).toBeCloseTo(1.545, 3);
    expect(under.min[1]).toBeCloseTo(3.585, 3);
  });

  it("cuts the lower edge up over both bogies, with deeper skirts at the cab and beside the joint", () => {
    expect(sill(2, 14)).toBeCloseTo(1.155, 2);
    expect(sill(15.1, 15.4)).toBeCloseTo(0.7, 2);
    expect(sill(0.65, 1.2)).toBeCloseTo(0.71, 2);
  });

  it("carries an open pilot of three bowed tubes, each narrower than the one above", () => {
    const at = (y: number): number => Math.max(...tris.filter((t) => t.material === "pilotRed").flatMap((t) => t.p).filter((p) => p[0]! > 15.62 && p[0]! < 15.8 && Math.abs(p[1]! - y) < 0.037).map((p) => p[2]!));
    expect(at(0.61)).toBeGreaterThan(at(0.475) + 0.05);
    expect(at(0.475)).toBeGreaterThan(at(0.345) + 0.05);
    // only its four posts stand between the tubes
    const posts = bounds(/section-1\/pilot\/posts\//);
    expect(posts.size[2]).toBeLessThan(1.7);
  });

  it("has six wide portholes a side and one pantograph up", () => {
    const holes = new Set(leaves.flatMap((l) => /section-1\/sides\/right-side\/portholes\/(porthole-\d)\//.exec(l.id)?.[1] ?? []));
    expect(holes.size).toBe(6);
    const one = bounds(/section-1\/sides\/right-side\/portholes\/porthole-1\/rim/);
    expect(one.size[0]! / one.size[1]!).toBeGreaterThan(2);
    expect(bounds(/section-2\/roof-equipment\/pantograph\//).max[1]).toBeCloseTo(5.88, 2);
    expect(bounds(/section-1\/roof-equipment\/pantograph\//).max[1]).toBeLessThan(5);
  });

  it("stays within 16,000 triangles a section, 100 a section from afar, no face on another", () => {
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(32_000);
    expect(buildLodModel(DESIGNS.get(ID)!).triangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});
