import { describe, expect, it } from "vitest";
import { BE31_NUMBER, csdBe31, csdBe31Far } from "../generator/csdBe31";
import { csdBe31 as reExported, RUNNING_NUMBERS } from "../generator/csdCoaches";
import { csdBe31Lod } from "../generator/lodClassic";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = csdBe31();
const nodes = leaves(mesh.sourceTree("proc-vehicle-csd-be31", "CSD Be31").root);
const at = (prefix: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min);
  expect(ns.length, prefix).toBeGreaterThan(0);
  return { ns, lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
};
const glb = mesh.toGlb("x");
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);

describe("CSD Be31, drawn from the photographs of Ce 3-2252", () => {
  it("has seven metal-framed windows a side, each under its own ventilator, the toilet's on the left at the +X end", () => {
    for (const side of ["right", "left"]) {
      const xs = [1, 2, 3, 4, 5, 6, 7].map((i) => {
        const f = at(`body/${side}-side/window-${i}/frame`);
        expect(f.ns.every((n) => n.material === "alloy")).toBe(true);
        expect(f.hi[1]! - f.lo[1]!).toBeCloseTo(0.92, 2);
        const v = at(`body/${side}-side/window-${i}/ventilator`);
        expect(v.lo[1]!).toBeGreaterThan(f.hi[1]!);
        expect(v.hi[1]!).toBeLessThan(3.31);
        return (f.lo[0]! + f.hi[0]!) / 2;
      });
      expect(nodes.some((n) => n.id.startsWith(`body/${side}-side/window-8`))).toBe(false);
      // the last two stand closer together than the others
      for (let i = 1; i < 6; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThan(1.5);
      expect(xs[6]! - xs[5]!).toBeLessThan(1.3);
      expect(at(`body/${side}-side/window-7/glass`).ns[0]!.material).toBe(side === "left" ? "frosted" : "glass");
    }
  });

  it("keeps the roof at full width over the recessed doors, as a brow with a dark underside", () => {
    for (const e of [1, 2])
      for (const side of ["right", "left"]) {
        const door = at(`body/${side}-side/entrance-${e}/vestibule-door/leaf`);
        const face = Math.max(Math.abs(door.lo[2]!), Math.abs(door.hi[2]!));
        expect(face).toBeLessThan(1.25);
        const brow = at(`body/${side}-side/entrance-${e}/brow`);
        expect(brow.ns.every((n) => n.material === "greenDark")).toBe(true);
        expect(Math.max(Math.abs(brow.lo[2]!), Math.abs(brow.hi[2]!)) - face).toBeGreaterThan(0.27);
      }
    // and stands a little out over the side itself
    expect(at("body/roof/").hi[2]! - at("body/main/").hi[2]!).toBeCloseTo(0.06, 2);
    expect(at("body/roof/").hi[1]).toBeCloseTo(3.8, 3);
  });

  it("carries the end doors' bridge plate, gate wings, duct, and a ladder on one side and a step board on the other", () => {
    for (const [end, e] of [["front-end", 1], ["rear-end", -1]] as const) {
      for (const part of ["end-door", "gangway", "duct", "coupling", "hoses", "steps/handrail", "headstock"]) at(`${end}/${part}`);
      const [ladder, board] = [at(`${end}/ladder`), at(`${end}/step-board`)];
      expect(Math.sign(ladder.lo[2]! + ladder.hi[2]!)).toBe(e);
      expect(Math.sign(board.lo[2]! + board.hi[2]!)).toBe(-e);
      // the ladder climbs from the top step to the roof, outside the end wall
      expect(ladder.lo[1]!).toBeLessThan(1.1);
      expect(ladder.hi[1]!).toBeGreaterThan(3.8);
      expect(Math.min(Math.abs(ladder.lo[0]!), Math.abs(ladder.hi[0]!))).toBeGreaterThan(6.2);
      const steps = at(`${end}/steps/`).ns.filter((n) => n.material === "tread");
      for (const y of ["1.00", "0.74", "0.47"]) expect(steps.map((n) => n.max![1].toFixed(2))).toContain(y);
    }
  });

  it("stands on leaf springs with guards, boxes and brake blocks, on an 8 m wheelbase", () => {
    for (const [i, x] of [[1, -4], [2, 4]] as const) {
      const springs = at(`running-gear/axle-${i}/springs`);
      expect(springs.hi[0]! - springs.lo[0]!).toBeGreaterThan(2.5);
      expect((springs.lo[0]! + springs.hi[0]!) / 2).toBeCloseTo(x, 1);
      // hung from the solebar: no gap between the shackle brackets and the frame
      expect(springs.hi[1]!).toBeGreaterThan(at("underframe/right-solebar").lo[1]!);
      at(`running-gear/axle-${i}/axle-guards`);
      at(`running-gear/axle-${i}/brakes`);
    }
    for (const part of ["truss-rods", "battery-box", "dynamo", "brake-gear", "drain-pipes"]) at(`underframe/${part}`);
    expect(Math.min(...tris.flatMap((t) => t.p.map((p) => p[1]!)))).toBeCloseTo(0, 5);
  });

  it("carries the photographed number as the second class it became", () => {
    expect(BE31_NUMBER.number).toBe("Be 3-2252");
    expect(RUNNING_NUMBERS.be31).toBe(BE31_NUMBER);
    expect(reExported).toBe(csdBe31);
  });

  it("is closed, without flicker, within 16,000 triangles", () => {
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(mesh.exteriorTriangleCount()).toBeGreaterThan(13_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const ps = tris.map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as Array<[number, number, number]>) expect(insideSeen(ps, dir, 0.08)).toEqual([]);
  });

  it("keeps the brow, the height and the length of the body from afar", () => {
    const far = glbStats(csdBe31Lod().toGlb("x"));
    const roof = at("body/roof/");
    expect(far.max[0]).toBeCloseTo(roof.hi[0]!, 2);
    expect(far.max[1]).toBeCloseTo(3.8, 2);
    expect(csdBe31Lod().triangleCount()).toBeLessThanOrEqual(100);
    // a window in each side and in each end wall
    const panes = leaves(csdBe31Lod().sourceTree("x", "x").root).filter((n) => n.material === "lodGlass" && n.min);
    for (const e of [-1, 1]) expect(panes.some((n) => n.min![0] === n.max![0] && Math.sign(n.min![0]) === e)).toBe(true);
    expect(csdBe31Far().triangleCount()).toBeGreaterThan(100);
  });
});
