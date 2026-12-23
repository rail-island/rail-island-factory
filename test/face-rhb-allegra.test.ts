// What makes the RhB Allegra recognisable (docs/models/switzerland-trains.md, assets/rhb-allegra/SOURCES.md):
// the full-width windscreen between pillars sweeping from the lamps to the roof, the quarter-round
// cab side window, the tall silver hood with its lamp, and each car's own windows and doors.
import { beforeAll, describe, expect, it } from "vitest";
import { ALLEGRA, rhbAllegra, rhbAllegraLod } from "../generator/rhbAllegra.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** The shield's place; the coupler reaches 0.44 m ahead of it. */
const TIP = 17.75 / 2 - 0.44;

describe("RhB Allegra", () => {
  let end: LeafNode[], middle: LeafNode[];
  const car = (unit: string) => leaves(rhbAllegra({ unit }).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car("endCar"); middle = car("middleCar"); });

  it("spreads the windscreen between the pillars, up to the roof", () => {
    const pane = box(new RegExp(`^${NOSE}/front-screen`), end, "screenGlass"), mask = box(new RegExp(`^${NOSE}/front-screen`), end, "maskBlack");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.7);
    expect(mask.max[2]! - mask.min[2]!).toBeGreaterThan(2.0);
    expect(mask.max[1]).toBeGreaterThan(3.3);
    // raked: its top lies well behind its foot
    expect(mask.max[0]! - mask.min[0]!).toBeGreaterThan(0.8);
  });

  it("sweeps each red pillar from over the lamps to the roof behind the windscreen", () => {
    for (const p of ["pillar", "pillar-2"]) {
      const b = box(new RegExp(`^${NOSE}/${p}/`), end, "red");
      expect(b.min[1]).toBeLessThan(1.75);
      expect(b.max[1]).toBeGreaterThan(3.35);
      expect(b.max[0]! - b.min[0]!).toBeGreaterThan(1.0);
    }
  });

  it("opens a large quarter-round cab side window behind the pillar", () => {
    const b = box(new RegExp(`^${NOSE}/cab-side-window/`), end, "cabGlass");
    expect(b.max[0]! - b.min[0]!).toBeGreaterThan(0.8);
    expect(b.max[1]! - b.min[1]!).toBeGreaterThan(1.0);
    expect(b.max[0]).toBeGreaterThan(TIP - 0.4);
  });

  it("carries a tall silver hood with a headlamp over the windscreen", () => {
    const hood = box(new RegExp(`^${NOSE}/hood`), end, "roofSilver"), lamp = box(new RegExp(`^${NOSE}/head-lamp-box`), end, "lampHead");
    expect(hood.max[1]).toBeGreaterThan(3.8);
    expect(hood.max[1]! - hood.min[1]!).toBeGreaterThan(0.5);
    expect(lamp.min[1]).toBeGreaterThan(3.3);
    expect(lamp.max[1]).toBeLessThan(hood.max[1]!);
  });

  it("gives each car its own windows and doors", () => {
    const windows = (from: LeafNode[], s: string) => new Set(of(new RegExp(`^body/${s}-side/windows-1/window-`), from, "glass").map((n) => n.id.split("/")[3])).size;
    expect(windows(end, "right")).toBe(5);
    expect(windows(middle, "right")).toBe(4);
    expect(ALLEGRA.rearEnd!.layout!.windows).toHaveLength(4);
    // the middle car's tall window on both sides, the fourth beside it on one side alone
    expect(box(/side-paint\/right\/tall-window/, middle, "glass").min[1]).toBeLessThan(1.45);
    expect(of(/side-paint\/right\/tall-window/, middle, "glass").length).toBeGreaterThan(of(/side-paint\/left\/tall-window/, middle, "glass").length);
    expect(new Set(of(/^body\/right-side\/doors\//, middle).map((n) => n.id.split("/")[3])).size).toBe(2);
  });

  it("runs the middle car on smaller wheels, alone and in the train", () => {
    const top = (from: LeafNode[]) => { const b = box(/^running-gear\/truck-1\/wheelset/, from, "tread"); return b.max[1]! - b.min[1]!; };
    expect(top(end)).toBeCloseTo(0.81, 1);
    expect(top(middle)).toBeLessThan(0.7);
    expect(ALLEGRA.middleCarAt!(1, 3)?.wheelR).toBeCloseTo(0.343, 3);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(ALLEGRA.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "3" }, { unit: "train", cars: "2" }] as ParamValues[]) {
      const m = rhbAllegra(v), n = v.unit === "train" ? Number(v.cars) : 1, far = rhbAllegraLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
