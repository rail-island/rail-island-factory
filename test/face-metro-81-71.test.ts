import { describe, expect, it } from "vitest";
import { metro8171, metro8171Lod, METRO_NUMBERS } from "../generator/metro";
import { GUTTER_8171 } from "../generator/metro8171Face";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const UNITS = ["headCar", "middleCar"] as const;
const LIVERIES = ["prague", "budapest"] as const;
type Unit = (typeof UNITS)[number];
type Livery = (typeof LIVERIES)[number];
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, { nodes: LeafNode[]; mesh: ReturnType<typeof metro8171> }>();
const car = (unit: Unit = "headCar", livery: Livery = "prague") => {
  const key = `${unit} ${livery}`;
  if (!cache.has(key)) { const mesh = metro8171({ unit, livery }); cache.set(key, { mesh, nodes: leaves(mesh.sourceTree("x", "x").root).filter((n) => n.min) }); }
  return cache.get(key)!;
};
const find = (c: { nodes: LeafNode[] }, prefix: string, mat?: string) => c.nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
const at = (c: { nodes: LeafNode[] }, prefix: string, mat?: string) => {
  const ns = find(c, prefix, mat);
  expect(ns.length, `${prefix} ${mat ?? ""}`).toBeGreaterThan(0);
  return { lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
};
describe("the 81-71, drawn from its photographs", () => {
  // regression: the rear end windows floated above the roof
  it("has the inner ends' windows in the end wall, under the gutter", () => {
    for (const unit of UNITS) for (const livery of LIVERIES) {
      const c = car(unit, livery), wall = at(c, "body/rear-wall");
      const w = at(c, "rear-end/end-windows");
      expect(w.hi[1]).toBeLessThan(GUTTER_8171);
      expect(w.lo[1]).toBeGreaterThan(1.9);
      expect(w.hi[2]! - w.lo[2]!).toBeLessThan(2.7);
      expect(Math.abs(w.lo[0]! - wall.lo[0]!)).toBeLessThan(0.05);
      expect(at(c, "body/rear-wall", "glass").hi[1]).toBeLessThan(GUTTER_8171);
      if (unit === "middleCar") expect(at(c, "front-end/end-windows").hi[1]).toBeLessThan(GUTTER_8171);
    }
  });

  // regression: a flat plain black block with one small lamp a side and no emblem
  it("shows three panes in a mask, and each sub-type's own lamps, emblem and mirrors", () => {
    for (const livery of LIVERIES) {
      const c = car("headCar", livery);
      const glass = at(c, "body/cab", "glass"), mask = at(c, "front-end/mask-frames");
      expect(glass.hi[1]! - glass.lo[1]!).toBeGreaterThan(1);
      expect(mask.hi[1]).toBeLessThan(3.4);
      const lamps = at(c, "front-end/lamps");
      expect(lamps.hi[1]).toBeLessThan(glass.lo[1]!);
      expect(at(c, "front-end/tail-lamps").lo[1]).toBeGreaterThan(glass.hi[1]!);
      expect(find(c, "front-end/mirrors").length).toBeGreaterThan(0);
      expect(find(c, "front-end/emblem").length).toBeGreaterThan(0);
    }
    const [p, b] = [car("headCar", "prague"), car("headCar", "budapest")];
    // Prague: a recess with a pair of lamps, a white emblem, the sign and the number on the skirt
    expect(find(p, "front-end/lamps", "podBlack").length).toBeGreaterThan(0);
    expect(find(p, "front-end/emblem", "emblemWhite").length).toBeGreaterThan(0);
    expect(find(p, "front-end/destination-sign").length).toBeGreaterThan(0);
    expect(at(p, "front-end/skirt/number", "numberRed").hi[1]).toBeLessThan(1.1);
    // Budapest: one lamp, the cast emblem, numerals on the sides, no sign
    expect(find(b, "front-end/lamps", "podBlack")).toEqual([]);
    expect(find(b, "front-end/emblem", "emblemCast").length).toBeGreaterThan(0);
    expect(find(b, "front-end/destination-sign")).toEqual([]);
    expect(find(b, "front-end/skirt/number")).toEqual([]);
    for (const s of ["left", "right"]) expect(find(b, `${s}-side/fleet-number`).length).toBeGreaterThan(0);
  });

  it("has the cab door on the left side only and a drop window on the right", () => {
    for (const livery of LIVERIES) {
      const c = car("headCar", livery);
      expect(at(c, "left-side/cab-door").hi[2]).toBeLessThan(-1.3);
      expect(find(c, "right-side/cab-door")).toEqual([]);
      expect(at(c, "right-side/cab-window").lo[1]).toBeGreaterThan(2);
      const m = car("middleCar", livery);
      expect(m.nodes.filter((n) => /cab-(door|window)|(^|\/)lamps/.test(n.id))).toEqual([]);
    }
  });

  it("carries only photographed fleet numbers", () => {
    expect(METRO_NUMBERS).toEqual({ headCar: "2504", middleCar: "" });
    expect(car("middleCar", "prague").nodes.filter((n) => /number/.test(n.id))).toEqual([]);
  });

  it("keeps to its budget with no coplanar faces", () => {
    for (const unit of UNITS) for (const livery of LIVERIES) {
      const c = car(unit, livery);
      expect(c.mesh.triangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(c.mesh.toGlb("x")), `${unit} ${livery}`).toEqual([]);
    }
  });

  it("stands upright from afar, with its windows, the cab's glass and Prague's red doors", () => {
    for (const unit of UNITS) for (const livery of LIVERIES) {
      const m = metro8171Lod({ unit, livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(100);
      const ns = leaves(m.sourceTree("x", "x").root).filter((n) => n.min);
      const full = car(unit, livery);
      const wide = (list: LeafNode[]) => Math.max(...list.map((n) => n.max![0]!)) - Math.min(...list.map((n) => n.min![0]!));
      const body = ns.filter((n) => n.material === "silver");
      expect(Math.max(...body.map((n) => n.max![1]!))).toBeGreaterThan(3.1);
      expect(Math.abs(wide(body) - wide(find(full, "body/")))).toBeLessThan(0.1);
      if (unit === "headCar") expect(ns.some((n) => n.material === "mask")).toBe(true);
      if (livery === "prague") expect(ns.some((n) => n.material === "doorRed")).toBe(true);
    }
  });
});
