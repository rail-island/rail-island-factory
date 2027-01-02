import { describe, expect, it } from "vitest";
import { BI20_NUMBER, csdBi20, csdBi20Far } from "../generator/csdBi20";
import { csdBi20 as reExported } from "../generator/csdCoaches";
import { csdBi20Lod } from "../generator/lodClassic";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = csdBi20();
const nodes = leaves(mesh.sourceTree("proc-vehicle-csd-bi20", "CSD Bi20").root);
/** The nodes under a scope and the box round them. */
const at = (prefix: string, material?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min && (!material || n.material === material));
  expect(ns.length, prefix).toBeGreaterThan(0);
  return {
    ns,
    lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))),
    hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))),
  };
};
const SIDES = ["right", "left"] as const;
const ENDS = ["front", "rear"] as const;

describe("CSD Bi20, the compartment coach drawn from photographs", () => {
  it("hangs six outward doors a side, each with a brass drop light, lever handles and hinges", () => {
    for (const side of SIDES)
      for (let i = 1; i <= 6; i++) {
        const door = `body/${side}-side/door-${i}/`;
        const frame = at(`${door}window-1/frame`, "brass");
        expect(frame.lo[1]).toBeCloseTo(2.11, 2);
        expect(frame.hi[1]).toBeCloseTo(3.02, 2);
        expect(frame.hi[0]! - frame.lo[0]!).toBeCloseTo(0.7, 2);
        expect(at(`${door}furniture/handle`, "bright").ns.length).toBe(2);
        expect(at(`${door}furniture/hinge`).ns.length).toBeGreaterThanOrEqual(3);
      }
  });

  it("carries a ventilator hood over every door and a grab iron beside it", () => {
    for (const side of SIDES) {
      const hoods = at(`body/${side}-side/ventilators/`, "hood");
      expect(hoods.ns).toHaveLength(6);
      expect(hoods.lo[1]).toBeGreaterThan(3.06);
      expect(hoods.hi[1]).toBeLessThan(3.28);
      expect(at(`body/${side}-side/grab-irons/`).ns).toHaveLength(3 * 7);
    }
  });

  // regression: the roof was a flat slab, its overhang a block over bare posts
  it("arches the roof out over both platforms as a vault with a ceiling and a fascia, past the body's sides", () => {
    for (const end of ENDS) {
      const vault = at(`${end}-end/vault/`, "roof"), ceiling = at(`${end}-end/vault/`, "ceiling"), fascia = at(`${end}-end/fascia/`);
      expect(vault.hi[0]! - vault.lo[0]!).toBeGreaterThan(0.75);
      expect(vault.hi[2]).toBeCloseTo(1.5, 3);
      expect(vault.hi[1]! - ceiling.hi[1]!).toBeCloseTo(0.05, 3);
      // the eave stands 0.1 m out over the side, and the fascia hangs well under it
      expect(vault.hi[2]! - 1.4).toBeGreaterThan(0.09);
      expect(fascia.lo[1]).toBeLessThan(3.2);
    }
    expect(at("body/roof-fittings/cover-strips/").ns.reduce((n, l) => n + l.tri[1], 0)).toBeGreaterThanOrEqual(14 * 20);
    expect(at("body/roof-fittings/walkway/").hi[1]).toBeGreaterThan(3.85);
  });

  it("closes each platform with a railing, a gate, a folded bridge plate, side bars, a door and steps", () => {
    for (const end of ENDS) {
      const rail = at(`${end}-end/railings/`, "iron");
      expect(rail.hi[1]).toBeGreaterThan(3.4);
      expect(rail.ns.length).toBeGreaterThan(40);
      at(`${end}-end/bridge-plate/`, "plate");
      at(`${end}-end/end-door/window/glass`, "glass");
      const steps = at(`${end}-end/steps/`, "plank");
      expect(steps.ns).toHaveLength(6);
      expect(steps.lo[1]).toBeLessThan(0.5);
      expect(Math.max(-steps.lo[2]!, steps.hi[2]!)).toBeLessThanOrEqual(1.55);
      at(`${end}-end/hoses/`, "signalRed");
      at(`${end}-end/coupling/`, "steel");
    }
    at("rear-end/hand-brake/", "signalRed");
    expect(nodes.some((n) => n.id.startsWith("front-end/hand-brake/"))).toBe(false);
  });

  // regression: the truss was a solid black triangle and the wheels stood without springs
  it("stands on leaf springs in axle guards, with brake blocks and a truss of thin rods", () => {
    for (const i of [1, 2]) {
      const spring = at(`running-gear/axle-${i}/leaf-spring`, "spring");
      expect(spring.ns.length).toBe(2 * 10);
      expect(spring.hi[0]! - spring.lo[0]!).toBeGreaterThan(2);
      at(`running-gear/axle-${i}/axle-guard`);
      expect(at(`running-gear/axle-${i}/brake-blocks`, "shoe").ns).toHaveLength(4);
    }
    const truss = at("underframe/truss-rods/", "iron");
    for (const n of truss.ns) expect(n.max![2]! - n.min![2]!).toBeLessThan(0.06);
    expect(truss.lo[1]).toBeLessThan(0.55);
  });

  it("runs a long footboard and a short step under each door", () => {
    const boards = at("underframe/footboards/board", "plank");
    expect(boards.ns).toHaveLength(2);
    expect(boards.hi[0]! - boards.lo[0]!).toBeCloseTo(9.6, 2);
    expect(nodes.filter((n) => n.id.startsWith("underframe/footboards/") && n.material === "plank")).toHaveLength(2 + 12);
  });

  it("keeps to its budget, without holes in the body or faces in one plane", () => {
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    const glb = mesh.toGlb("x");
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0.6, -0.4, 1], [-0.6, -0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as Array<[number, number, number]>)
      expect(insideSeen(tris, dir, 0.08).filter((p) => p[1] > 1.1 && Math.abs(p[2]) < 1.38)).toEqual([]);
  });

  it("is the build function the coach registry exports, with its illustrative number", () => {
    expect(reExported).toBe(csdBi20);
    expect(BI20_NUMBER.number).toBe("Bi 3-1820");
    expect(BI20_NUMBER.source).toMatch(/illustrative/);
  });

  it("gives the distant model the same roof length and platforms within 100 triangles", () => {
    const far = leaves(csdBi20Far().sourceTree("x", "x").root).filter((n) => n.material === "roof" && n.min);
    expect(Math.min(...far.map((n) => n.min![0]!))).toBeCloseTo(-6.0, 3);
    expect(Math.max(...far.map((n) => n.max![1]!))).toBeCloseTo(3.8, 3);
    expect(csdBi20Lod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
