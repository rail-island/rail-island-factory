// What makes the China Railways DF11 recognisable (docs/models/china-locos.md, "The DF11's body"):
// the round dome with the headlight sunk in over tall framed windscreens, the step of its drip edge, the waist
// lines dropping onto the face, two sides that differ, and deep running gear with the air cylinder across.
import { beforeAll, describe, expect, it } from "vitest";
import { buildDf11, buildDf11Lod, DF11_EXHAUSTS, DF11_LENGTH } from "../generator/cnDf11.ts";
import { DF11_CAB_EAVE, DF11_LINES, df11Drop, onCab } from "../generator/cnDf11Cab.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { expectEmittersOnMouths } from "./emitterCheck";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CR DF11", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = buildDf11();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    expect(m.emitters()).toHaveLength(DF11_EXHAUSTS.length);
    expectEmittersOnMouths(m.emitters(), m.positions(), "cr-df11");
  });

  it("is 21.25 m over the couplers and within the US gauge's width", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(DF11_LENGTH, 2);
    expect(all.max[2]! - all.min[2]!).toBeLessThanOrEqual(3.3);
  });

  it("has tall windscreens close under the eave, and the headlight sunk into the dome above", () => {
    for (const cab of ["front", "rear"]) {
      const frame = box(new RegExp(`^${cab}-cab/windscreens/.*/frame`)), lamp = box(new RegExp(`^${cab}-cab/headlight/`)), dome = box(new RegExp(`^${cab}-cab/shell/roof-cap`));
      expect(DF11_CAB_EAVE - frame.max[1]!).toBeLessThan(0.08);
      expect(frame.max[1]! - frame.min[1]!).toBeGreaterThan(0.75);
      // the lamp's plate starts on the dome's front and stays below its crown's line by its own height
      expect(lamp.min[1]!).toBeGreaterThan(dome.min[1]!);
      expect(lamp.max[1]!).toBeLessThan(dome.max[1]!);
    }
  });

  it("steps out over the windscreens with a dark underside, round the corners and along the cab", () => {
    const edge = box(/^front-cab\/shell\/drip-edge/);
    // 4 cm off the skin over the windscreens and at the sides
    const skin = onCab(0, edge.min[1]!, 0);
    expect(edge.max[0]! - skin[0]).toBeGreaterThan(0.035);
    expect(edge.max[2]!).toBeGreaterThan(1.635);
    expect(new Set(of(/^front-cab\/shell\/drip-edge/).map((n) => n.material))).toContain("roofDark");
  });

  it("drops the waist lines onto the face behind the cab door", () => {
    expect(df11Drop(8.7)).toBe(0);
    expect(df11Drop(10)).toBeCloseTo(0.212, 3);
    expect(DF11_LINES[2] - df11Drop(10)).toBeLessThan(2.5);
  });

  it("draws two different sides: windows and grilles swapped, no window in the No. 1 cab's door on -z", () => {
    const right = box(/^right-side\/grilles/), left = box(/^left-side\/grilles/);
    expect(right.min[0]!).toBeGreaterThan(0);
    expect(left.max[0]!).toBeLessThan(0);
    const glass = (re: RegExp) => of(re).filter((n) => n.material === "glass").length;
    expect(glass(/^left-side\/no-1-cab-door/)).toBe(0);
    expect(glass(/^right-side\/no-1-cab-door/)).toBe(1);
    expect(glass(/^left-side\/no-2-cab-door/)).toBe(1);
  });

  it("carries a battery box over the tank and an air cylinder lying across, dampers and springs on each bogie", () => {
    const tank = box(/^underframe\/battery-box-and-fuel-tank/), air = box(/^underframe\/air-cylinder/);
    expect(tank.min[1]!).toBeLessThan(0.25);
    expect(air.min[0]!).toBeGreaterThan(tank.max[0]! - 0.05);
    expect(air.max[2]! - air.min[2]!).toBeGreaterThan(2.9);
    expect(of(/^underframe\/bogies\/.*springs/).length).toBeGreaterThan(20);
    expect(of(/^underframe\/bogies\/.*dampers/).length).toBeGreaterThan(8);
  });

  it("has no overlapping faces, near or far", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const lod = buildDf11Lod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
  });
});
