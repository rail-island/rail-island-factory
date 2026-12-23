// What makes the new OBB Nightjet recognisable (docs/models/austria-units.md, assets/obb-nightjet/SOURCES.md): the
// control car's flat, angular face with upright panes and slanted lamp clusters, its small framed cab window, the
// plain grey end wall with the rubber tubes round its door, and each kind of car's own windows, doors and lettering.
import { beforeAll, describe, expect, it } from "vitest";
import { obbNightjet, obbNightjetLod } from "../generator/atNightjet.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { toGlb } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const UNITS = ["endCar", "middleCar", "couchette", "sleeper"];
/** The buffer plane of a lone control car. */
const TIP = 26.85 / 2;

describe("OBB Nightjet", () => {
  const trees = new Map<string, LeafNode[]>();
  const tree = (v: ParamValues) => leaves(obbNightjet(v).sourceTree("x", "x").root).filter((n) => n.min && n.max);
  const of = (unit: string, re: RegExp, mat?: string) => trees.get(unit)!.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (g: LeafNode[]) => {
    expect(g.length).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { for (const unit of UNITS) trees.set(unit, tree({ unit })); });

  it("has a flat face with its foremost crease under the windscreen", () => {
    const skin = of("endCar", /\/face\/skin\//);
    const screen = box(skin.filter((n) => n.material === "screenGlass")), louvre = box(skin.filter((n) => n.material === "louvre"));
    // the crease at 2.36 m stands ahead of the panel's foot; the panes lean back less than 30 degrees
    expect(TIP - box(skin).max[0]!).toBeCloseTo(0.42, 1);
    expect(louvre.max[0]!).toBeLessThan(box(skin).max[0]!);
    expect((screen.max[0]! - screen.min[0]!) / (screen.max[1]! - screen.min[1]!)).toBeLessThan(0.9);
    expect(screen.max[1]! - screen.min[1]!).toBeGreaterThan(0.75);
    // the dark lower panel reaches from lamp to lamp
    expect(louvre.max[2]! - louvre.min[2]!).toBeGreaterThan(1.9);
  });

  it("sets the lamps in tall clusters, the red one under the white one", () => {
    const pane = box(of("endCar", /\/face\/skin\//, "lampPane").filter((n) => n.min![2]! > 0)), red = box(of("endCar", /\/face\/lamps\//, "lampRed"));
    expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(1.5 * (pane.max[2]! - pane.min[2]!));
    expect(red.max[1]!).toBeLessThan((pane.max[1]! + pane.min[1]!) / 2);
  });

  it("keeps the cab window small, upright and clear of the windscreen", () => {
    const w = box(of("endCar", /\/cab-window\//, "cabGlass")), screen = box(of("endCar", /\/face\/skin\//, "screenGlass"));
    expect(w.max[1]! - w.min[1]!).toBeGreaterThan(1.2 * (w.max[0]! - w.min[0]!));
    expect(w.max[0]! - w.min[0]!).toBeLessThan(0.55);
    expect(screen.min[0]! - w.max[0]!).toBeGreaterThan(0.6);
  });

  it("closes each free end with a plain grey wall and rubber tubes round the door", () => {
    for (const unit of UNITS) {
      const wall = of(unit, /end-walls\//);
      expect(new Set(wall.map((n) => n.material)), unit).toEqual(new Set(["endGrey"]));
      const tubes = box(of(unit, /rear-gangway\/gangway-tubes\//, "gangway"));
      expect(tubes.max[1]! - tubes.min[1]!, unit).toBeGreaterThan(2);
      expect(of(unit, /rear-gangway\/gangway-door\//, "glass").length, unit).toBeGreaterThan(0);
    }
  });

  it("gives each kind of car its own windows, one door a side and its own words", () => {
    const n = (unit: string, re: RegExp) => new Set(trees.get(unit)!.flatMap((l) => { const m = re.exec(l.id); return m ? [m[0]] : []; })).size;
    const win = /right-side\/windows-\d\/window-?\d*/, door = /right-side\/doors\/door-\d+/;
    expect(UNITS.map((u) => n(u, win))).toEqual([9, 7, 4, 13]);
    expect(UNITS.map((u) => n(u, door))).toEqual([1, 1, 1, 1]);
    // the low-floor row lies under the seats' panes; only the couchette car has two storeys
    const low = box(of("middleCar", /right-side\/windows-2\//, "glass")), high = box(of("middleCar", /right-side\/windows-1\//, "glass"));
    expect(low.max[1]!).toBeLessThan(high.max[1]! - 0.4);
    expect(UNITS.map((u) => of(u, /\/mini-cabins\//).length > 0)).toEqual([false, false, true, false]);
  });

  it("keeps every car within its triangles and free of flicker", () => {
    for (const unit of UNITS) {
      const m = obbNightjet({ unit }), low = obbNightjetLod({ unit });
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(15_600);
      expect(findCoplanarOverlaps(toGlb("x", m)), unit).toEqual([]);
      expect(low.triangleCount(), unit).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(toGlb("x", low)), unit).toEqual([]);
    }
  });
});
