// What makes the SBB's ICN recognisable (docs/models/switzerland-trains.md, assets/sbb-icn/SOURCES.md):
// a face narrower than the body whose corners sweep back, an even red band beside the black mask, the
// slim triangular cab side window, wide red fields at the doors, and the seven cars in their own order.
import { beforeAll, describe, expect, it } from "vitest";
import { ICN, icnCarAt, sbbIcn, sbbIcnLod } from "../generator/sbbIcn.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { JOIN, nosePoint, RED_EDGE, RED_OUT, MASK } from "../generator/sbbIcnNose.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const SKIN = "cab-face/fittings/nose/skin/";
/** The coupling plane ahead of the nose. */
const FRONT = 27 / 2;

describe("SBB ICN", () => {
  let end: LeafNode[], middle: LeafNode[], train: LeafNode[];
  const car = (v: ParamValues) => leaves(sbbIcn(v).sourceTree("x", "x").root);
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car({ unit: "endCar" }); middle = car({ unit: "middleCar" }); train = car({ unit: "train", cars: "7" }); });

  it("has a face narrower than the body, its corners sweeping back", () => {
    const half = (d: number) => nosePoint(2, d)[2];
    expect(half(0.25)).toBeLessThan(1.0);
    expect(half(1.0)).toBeLessThan(1.32);
    expect(half(3.8)).toBeCloseTo(ICN.W, 2);
    for (let d = 0.1; d < JOIN; d += 0.1) expect(half(d + 0.1)).toBeGreaterThanOrEqual(half(d) - 1e-9);
  });

  it("carries the red past the mask in an even band, not in a patch over the cab side", () => {
    const at = (t: readonly (readonly [number, number])[], d: number) => { for (let i = 1; i < t.length; i++) if (d <= t[i]![1]) { const [a, b] = [t[i - 1]!, t[i]!]; return a[0] + ((b[0] - a[0]) * (d - a[1])) / (b[1] - a[1]); } return t[t.length - 1]![0]; };
    for (let d = 1.3; d <= 4; d += 0.3) {
      const w = at(RED_OUT, d) - at(MASK, d);
      expect(w).toBeGreaterThan(0.17);
      expect(w).toBeLessThan(0.4);
    }
    expect(RED_EDGE[0]![1]).toBeCloseTo(1.3, 1);
    // the white cab side reaches up between the red and the window
    const red = box(new RegExp(`^${SKIN}red`), end);
    expect(red.max[2]! - red.min[2]!).toBeLessThan(2.3);
  });

  it("cuts a slim triangle into each cab side, its point ahead and its rear edge upright", () => {
    const g = box(new RegExp(`^${SKIN}frame-?[bB]lack`), end);
    expect(g.max[0]! - g.min[0]!).toBeGreaterThan(1.4);
    expect(g.max[0]! - g.min[0]!).toBeLessThan(1.65);
    expect(g.max[1]! - g.min[1]!).toBeLessThan(0.85);
    expect(g.max[0]).toBeCloseTo(FRONT - 1.44, 1);
  });

  it("sets wide red fields beside the doors and the railway's mark over the rear bogie", () => {
    const f = end.filter((n) => /door-fields/.test(n.id) && n.material === "red");
    expect(f.length).toBeGreaterThan(0);
    const b = box(/door-fields/, end, "red");
    expect(b.max[0]).toBeCloseTo(FRONT - 5.21, 1);
    expect(box(/company/, end, "lettering").min[1]).toBeGreaterThan(1.2);
    expect(box(/leaf/, end, "red").max[1]).toBeCloseTo(2.65, 1);
  });

  it("orders the seven cars as photographed", () => {
    expect([1, 2, 3, 4, 5].map((k) => icnCarAt(7, k).car)).toEqual(["second", "service", "first", "restaurant", "second"]);
    const name = box(/restaurant/, train, "red");
    expect(name.min[0]).toBeGreaterThan(-FRONT - 27);
    expect(name.max[0]).toBeLessThan(-FRONT);
    expect(middle.some((n) => n.material === "yellow" && /door-fields/.test(n.id))).toBe(false);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(ICN.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, ...[2, 3, 4, 5, 7].map((n) => ({ unit: "train", cars: String(n) }))] as ParamValues[]) {
      const m = sbbIcn(v), n = v.unit === "train" ? Number(v.cars) : 1, far = sbbIcnLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
