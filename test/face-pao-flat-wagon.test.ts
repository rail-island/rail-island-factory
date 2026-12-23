// The Pao bogie flat wagon (generator/paoWagon.ts, docs/models/freight-wagons.md): what the photographs in
// assets/wagon-pao/ show and an earlier, plainer model lacked.
import { describe, expect, it } from "vitest";
import { PAO_STAKES, paoFlatWagon, paoFlatWagonLod } from "../generator/paoWagon";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Pao flat wagon drawn from its photographs", () => {
  const m = paoFlatWagon();
  const nodes = leaves(m.sourceTree("pao", "pao").root);
  const box = (re: RegExp) => {
    const hit = nodes.filter((n) => re.test(n.id));
    expect(hit.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...hit.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...hit.map((n) => n.max![i]!))) };
  };
  const glb = m.toGlb("pao", "vehicle");
  const { json, bin } = parseGlb(glb);
  const tris = collectTriangles(json, bin);
  /** Whether the +z web covers the point (source x, y), seen square on. */
  const web = (x: number, y: number) => tris.some((t) => {
    if (t.material !== "frame" || !t.p.every((p) => Math.abs(p[2] - 1.4) < 1e-4)) return false;
    const [a, b, c] = t.p.map((p) => [p[0] + 7.65 - x, p[1] - y]) as [number[], number[], number[]];
    const k = [a[0]! * b[1]! - a[1]! * b[0]!, b[0]! * c[1]! - b[1]! * c[0]!, c[0]! * a[1]! - c[1]! * a[0]!];
    return k.every((v) => v >= 0) || k.every((v) => v <= 0);
  });

  it("has a deep fishbelly with a long flat bottom between two flanges", () => {
    // 0.35 m of web at the bogies' outer ends, twice that over the flat middle, nearly 6 m long
    for (const [x, y] of [[4.7, 0.56], [7.4, 0.56], [10.4, 0.56], [0.9, 0.95]] as Array<[number, number]>) expect(web(x, y), `${x}, ${y}`).toBe(true);
    for (const [x, y] of [[1.2, 0.8], [3.0, 0.65], [14.0, 0.8]] as Array<[number, number]>) expect(web(x, y), `${x}, ${y}`).toBe(false);
    for (const side of ["right", "left"]) {
      const flange = box(new RegExp(`frame/${side}-side/fishbelly`));
      expect(flange.min[1]).toBeCloseTo(0.53, 2);
      // the flange stands 0.1 m proud of the web
      expect(Math.max(Math.abs(flange.min[2]!), Math.abs(flange.max[2]!))).toBeCloseTo(1.5, 2);
    }
  });

  it("opens the web twice square and twice round, and hangs hooks, rings and the handwheel on it", () => {
    for (const [x, y] of [[4.82, 0.85], [9.32, 0.85], [7.75, 0.82], [10.45, 0.84]] as Array<[number, number]>) {
      expect(web(x, y), `${x}`).toBe(false);
      expect(web(x + 0.4, y), `${x} + 0.4`).toBe(true);
    }
    for (const side of ["right", "left"]) {
      for (const part of ["rope-hook", "round-hook", "re-railing-hooks", "label-holder"]) box(new RegExp(`frame/${side}-side/.*${part}`));
      const wheel = box(new RegExp(`frame/${side}-side/handbrake`));
      expect((wheel.min[0]! + wheel.max[0]!) / 2 + 7.65).toBeCloseTo(8.3, 1);
      expect(wheel.max[1]! - wheel.min[1]!).toBeGreaterThan(0.35);
    }
  });

  it("carries six stakes a side, and every load lies between them", () => {
    expect(PAO_STAKES).toHaveLength(6);
    const stakes = tris.filter((t) => t.material === "stake").flatMap((t) => t.p);
    const inner = Math.min(...stakes.map((p) => Math.abs(p[2])));
    expect(Math.max(...stakes.map((p) => p[1]))).toBeCloseTo(2.93, 2);
    for (const load of m.loads()!) {
      const p = collectTriangles(json, bin, { loads: load.commodities[0]! }).filter((t) => t.load).flatMap((t) => t.p);
      expect(Math.max(...p.map((q) => Math.abs(q[2]))), load.part).toBeLessThan(inner);
      expect(Math.min(...p.map((q) => q[1])), load.part).toBeGreaterThanOrEqual(1.2 - 1e-6);
    }
  });

  it("stands on pressed side frames with springs over the axle boxes", () => {
    for (const k of [1, 2])
      for (const side of ["right", "left"]) {
        const at = `running-gear/bogie-${k}/.*${side}-side-frame`;
        const frame = box(new RegExp(at));
        expect(frame.max[0]! - frame.min[0]!).toBeCloseTo(3.32, 1);
        expect(frame.min[1]).toBeCloseTo(0.27, 2);
        expect(frame.max[1]).toBeCloseTo(0.8, 2);
        const springs = nodes.filter((n) => new RegExp(at).test(n.id) && n.material === "spring");
        expect(new Set(springs.map((n) => Math.round((n.min![0]! + n.max![0]!) * 10))).size).toBe(2);
      }
  });

  it("has wide plate buffers, a hanging screw coupling, a hose and steps at both ends", () => {
    for (const end of ["front", "rear"]) {
      const plate = nodes.filter((n) => n.id.includes(`${end}-end/buffers`) && n.material === "bufferPlate");
      const right = plate.filter((n) => n.min![2]! > 0);
      expect(Math.max(...right.map((n) => n.max![2]!)) - Math.min(...right.map((n) => n.min![2]!))).toBeCloseTo(0.43, 2);
      expect(Math.max(...right.map((n) => n.max![1]!)) - Math.min(...right.map((n) => n.min![1]!))).toBeCloseTo(0.35, 2);
      expect(box(new RegExp(`${end}-end/coupling`)).min[1]).toBeLessThan(0.3);
      expect(box(new RegExp(`${end}-end-fittings/brake-hose`)).min[1]).toBeLessThan(0.3);
      expect(box(new RegExp(`${end}-end-fittings/(left|right)-side`)).min[1]).toBeCloseTo(0.4, 2);
    }
  });

  it("keeps the budget with its heaviest load, and no two faces in one plane", () => {
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(16_000);
    const low = paoFlatWagonLod();
    expect(low.budgetTriangleCount()).toBeLessThanOrEqual(100);
    const far = low.toGlb("pao", "vehicle");
    for (const g of [glb, far]) {
      expect(findCoplanarOverlaps(g)).toEqual([]);
      for (const l of m.loads()!) expect(findCoplanarOverlaps(g, undefined, { loads: l.commodities[0]! }), l.part).toEqual([]);
    }
    // the distant model keeps all six stakes
    const f = parseGlb(far);
    const xs = new Set(collectTriangles(f.json, f.bin).filter((t) => t.material === "stake").map((t) => Math.round((Math.min(...t.p.map((p) => p[0])) + 7.65) * 100)));
    expect(xs.size).toBe(6);
  });
});
