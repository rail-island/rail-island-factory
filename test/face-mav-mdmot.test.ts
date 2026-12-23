import { describe, expect, it } from "vitest";
import { MDMOT_LOD, mavMdmot, mavMdmotLod } from "../generator/mavMdmot";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const UNITS = ["motorCar", "trailerAx", "trailerBx", "drivingTrailer"] as const;
const cars = Object.fromEntries(UNITS.map((unit) => {
  const mesh = mavMdmot({ unit });
  return [unit, { mesh, nodes: leaves(mesh.sourceTree("x", "x").root) }];
})) as Record<(typeof UNITS)[number], { mesh: ReturnType<typeof mavMdmot>; nodes: LeafNode[] }>;
const at = (unit: (typeof UNITS)[number], prefix: string, mat?: string) => {
  const ns = cars[unit].nodes.filter((n) => n.id.startsWith(prefix) && n.min && (!mat || n.material === mat));
  expect(ns.length, `${unit} ${prefix}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};

/** The cabs: the motor car's two and the driving trailer's one. */
const CABS = [["motorCar", "front-end", 1, 0], ["motorCar", "rear-end", -1, 0], ["drivingTrailer", "front-end", 1, -0.11]] as const;

describe("MAV MDmot, drawn from its photographs", () => {
  // regression: the lamps were single small square blocks
  it("carries a round head lamp inside a round tail lamp in a raised box on each side of the number plate", () => {
    for (const [unit, end] of CABS) {
      for (const i of [1, 2]) {
        const box = at(unit, `${end}/lamp-box-${i}/housing`), head = at(unit, `${end}/lamp-box-${i}/head-lamp`, "lampWhite"), tail = at(unit, `${end}/lamp-box-${i}/tail-lamp`, "lampRed");
        const mid = (b: { lo: number[]; hi: number[] }) => Math.abs((b.lo[2]! + b.hi[2]!) / 2);
        expect(mid(head)).toBeCloseTo(0.76, 2);
        expect(mid(tail)).toBeCloseTo(1.04, 2);
        for (const l of [head, tail]) expect(l.hi[1]! - l.lo[1]!).toBeCloseTo(l.hi[2]! - l.lo[2]!, 1);
        expect(box.hi[2]! - box.lo[2]!).toBeGreaterThan(0.6);
        expect(Math.min(Math.abs(box.lo[2]!), Math.abs(box.hi[2]!))).toBeGreaterThan(0.485);
      }
      const plate = at(unit, `${end}/number-plate`, "plate");
      expect(plate.hi[2]! - plate.lo[2]!).toBeCloseTo(0.97, 2);
      expect(at(unit, `${end}/number-plate`, "marking").ns.length).toBeGreaterThan(0);
      expect(at(unit, `${end}/lamp-panel`).lo[1]).toBeCloseTo(1.277, 1);
    }
  });

  // regression: the roof ended in a low faceted wedge
  it("ends its roof in a high dome with the round headlight set into it over two tall windscreens", () => {
    for (const [unit, end, e, dy] of CABS) {
      const tip = unit === "motorCar" ? 7.76 : 11.03;
      const dome = at(unit, `${end}/dome/roof`);
      expect(dome.hi[1]).toBeCloseTo(unit === "motorCar" ? 4.0 : 3.85, 2);
      const front = Math.max(e * dome.lo[0]!, e * dome.hi[0]!), back = Math.min(e * dome.lo[0]!, e * dome.hi[0]!);
      expect(tip - front).toBeCloseTo(0.83, 1);
      expect(tip - back).toBeCloseTo(2.72, 1);
      const lens = at(unit, `${end}/top-lamp`, "lampWhite");
      expect((lens.lo[1]! + lens.hi[1]!) / 2).toBeCloseTo(3.56 + dy, 2);
      const screens = at(unit, `${end}/windscreens`);
      expect(screens.hi[1]! - screens.lo[1]!).toBeCloseTo(0.81, 1);
      expect(screens.hi[2]! - screens.lo[2]!).toBeCloseTo(2.64, 1);
    }
  });

  // regression: one grey door stood far behind the cab
  it("has red double doors with two narrow windows close behind each cab, and level hump louvres at the coaches' end", () => {
    for (const side of ["right-side", "left-side"]) {
      const door = at("motorCar", `body/${side}/doors/door-1/outline`);
      expect(7.76 - door.hi[0]!).toBeCloseTo(2.48, 2);
      expect(door.hi[0]! - door.lo[0]!).toBeCloseTo(1.19, 2);
      expect(new Set(at("motorCar", `body/${side}/doors/door-1/leaf`).ns.map((n) => n.material))).toEqual(new Set(["red"]));
      for (const w of ["window/", "window-2/"]) {
        const b = at("motorCar", `body/${side}/doors/door-1/${w}`);
        expect(b.hi[0]! - b.lo[0]!).toBeLessThan(0.31);
      }
      expect(at("motorCar", `body/${side}/roof-louvres`).hi[0]).toBeLessThan(0);
    }
    expect(at("motorCar", "roof-equipment/radiator-hump").hi[0]).toBeLessThan(0);
  });

  it("gives every car its own windows and doors, the yellow line only to the first class", () => {
    const count = (unit: (typeof UNITS)[number], what: string) => new Set(cars[unit].nodes.filter((n) => n.id.startsWith(`body/right-side/${what}/`)).map((n) => n.id.split("/")[3])).size;
    expect(UNITS.map((u) => count(u, "windows"))).toEqual([5, 12, 12, 10]);
    expect(UNITS.map((u) => count(u, "doors"))).toEqual([2, 2, 2, 3]);
    expect(UNITS.map((u) => count(u, "lines") > 0)).toEqual([false, true, false, false]);
    // thin window frames
    const f = at("trailerAx", "body/right-side/windows/window-3/frame"), g = at("trailerAx", "body/right-side/windows/window-3/glass");
    expect(f.hi[0]! - g.hi[0]!).toBeLessThan(0.04);
  });

  it("stays within budget, without overlaps, and closed over the running gear", () => {
    for (const unit of UNITS) {
      const { mesh } = cars[unit];
      expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      const glb = mesh.toGlb("x");
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      // 0.073: at 0.08 one column of rays runs exactly along the shared (zero-width) edge of the coach kit's door leaf and its seam;
      // one ray may still meet such an edge, a real opening lets many through
      for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.073).filter((p) => p[1]! > 1.1).length).toBeLessThanOrEqual(1);
    }
  });

  it("keeps the lamp panel, the windscreens and the window rows in the distant model", () => {
    for (const unit of UNITS) {
      const m = mavMdmotLod({ unit });
      expect(m.triangleCount()).toBeLessThanOrEqual(Math.min(100, MDMOT_LOD));
      const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
      expect(mats.has("facePanel")).toBe(unit === "motorCar" || unit === "drivingTrailer");
      expect(mats.has("roof")).toBe(true);
    }
  });
});
