// What makes the SBB RAe TEE II recognisable (docs/models/switzerland-trains.md, assets/sbb-rae-tee/SOURCES.md):
// three windscreens of which the wide pair wraps round the corners, the big round head lamp in its own housing
// over them, the TEE emblem across the front, the torpedo lamps and the round coupler cover in the middle,
// the cream ending in the grey roof just over the head lamp, and the machine car's four diamond pantographs.
import { beforeAll, describe, expect, it } from "vitest";
import { RAE_TEE, sbbRaeTee, sbbRaeTeeLod } from "../generator/sbbRaeTee.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** The model's x of the nose's front face, 0.8 m behind the coupler cover's. */
const FRONT = 26.0 / 2 - 0.8;
const NOSE = "^cab-face/fittings/(nose/)?";

describe("SBB RAe TEE II", () => {
  let end: LeafNode[], grey: LeafNode[], machine: LeafNode[];
  const build = (v: ParamValues) => leaves(sbbRaeTee(v).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = build({ unit: "endCar" }); grey = build({ unit: "endCar", livery: "gottardo" }); machine = build({ unit: "powerCar" }); });

  it("has a narrow middle windscreen and two wide ones wrapping round the corners", () => {
    const middle = box(new RegExp(`${NOSE}middle-windscreen`), end, "cabGlass"), wide = box(new RegExp(`${NOSE}side-windscreen`), end, "cabGlass");
    expect(middle.max[2]).toBeLessThan(0.5);
    expect(middle.min[2]).toBeCloseTo(-middle.max[2]!, 3);
    expect(wide.max[2]).toBeGreaterThan(1.33);
    expect(wide.max[0]! - wide.min[0]!).toBeGreaterThan(0.9);
    // the quarter panes behind them, round at the back
    expect(box(new RegExp(`${NOSE}quarter-window`), end, "cabGlass").max[0]).toBeLessThan(wide.min[0]! + 0.02);
  });

  it("carries a big round head lamp in a housing standing out over the windscreen", () => {
    const lens = box(new RegExp(`${NOSE}top-head-lamp`), end, "lampHead"), rim = box(new RegExp(`${NOSE}top-head-lamp`), end, "lampRim"), house = box(new RegExp(`${NOSE}top-head-lamp`), end, "eaves");
    expect(rim.max[1]! - rim.min[1]!).toBeGreaterThan(0.24);
    expect(lens.max[1]! - lens.min[1]!).toBeGreaterThan(0.17);
    expect(house.max[2]! - house.min[2]!).toBeGreaterThan(0.28);
    expect(rim.min[1]).toBeGreaterThan(3.0);
    // the grey roof begins just over it
    const roof = of(new RegExp(`${NOSE}skin`), end, "roofG");
    expect(Math.min(...roof.map((n) => n.min![1]!))).toBeGreaterThan(3.2);
    expect(Math.max(...roof.map((n) => n.max![0]!))).toBeGreaterThan(FRONT - 1.05);
  });

  it("spreads the emblem's three rings and the bar over them across the front", () => {
    const e = box(new RegExp(`${NOSE}emblem`), end, "emblem");
    expect(e.max[2]! - e.min[2]!).toBeGreaterThan(0.7);
    expect(e.max[1]! - e.min[1]!).toBeGreaterThan(0.28);
    expect(Math.abs(e.max[2]! + e.min[2]!)).toBeLessThan(0.05);
    expect(of(new RegExp(`${NOSE}emblem`), grey, "emblemField").length).toBeGreaterThan(0);
  });

  it("hangs a round red cover on the centre line before a wider dark recess", () => {
    const c = box(new RegExp(`${NOSE}coupler-cover`), end, "drum"), r = box(new RegExp(`${NOSE}coupler-recess`), end, "recessDark");
    expect(c.max[0]).toBeCloseTo(13, 2);
    expect(c.max[2]! + c.min[2]!).toBeCloseTo(0, 3);
    expect(r.max[2]).toBeGreaterThan(c.max[2]! + 0.08);
    // round: no broad flat front
    expect(c.max[1]! - c.min[1]!).toBeGreaterThan(0.45);
  });

  it("sets a pair of lamps in a torpedo housing on either side, clear outside and amber inside", () => {
    for (const [scope, s] of [["lamps-right", 1], ["lamps-left", -1]] as const) {
      const clear = box(new RegExp(`${NOSE}${scope}`), end, "lampHead"), amber = box(new RegExp(`${NOSE}${scope}`), end, "lampAmber");
      expect(s * (clear.min[2]! + clear.max[2]!)).toBeGreaterThan(s * (amber.min[2]! + amber.max[2]!));
      expect(clear.max[0]).toBeGreaterThan(FRONT + 0.1);
    }
  });

  it("gives each side its own windows and one recessed folding door", () => {
    const glass = (side: string) => of(new RegExp(`^body/${side}-side/windows-`), end, "glass").length;
    expect(glass("right")).toBe(8);
    expect(glass("left")).toBe(10);
    expect(RAE_TEE.layout!.end.doors).toHaveLength(1);
  });

  it("carries four diamond pantographs on the machine car, one of them raised", () => {
    const heads = [1, 2, 3, 4].map((i) => box(new RegExp(`pantograph-${i}(/|$)`), machine, "carbon").max[1]!);
    expect(heads.filter((y) => y > 5)).toHaveLength(1);
    expect(heads[0]).toBeGreaterThan(5);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(RAE_TEE.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "endCar", livery: "gottardo" }, { unit: "middleCar" }, { unit: "powerCar" }, { unit: "train", cars: "3" }, { unit: "train", cars: "6", livery: "gottardo" }] as ParamValues[]) {
      const m = sbbRaeTee(v), n = v.unit === "train" ? Number(v.cars) : 1, far = sbbRaeTeeLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
