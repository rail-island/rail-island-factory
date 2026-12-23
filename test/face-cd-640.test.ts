// What makes the CD RegioPanter and InterPanter recognisable (docs/models/recognisable-trains.md, cd-640):
// two broad white wings round a column of almost one width, round lamps flush in them, the slanted cab
// window, the CD lettering, the low roof units behind the white slope, and each class's own sides.
import { beforeAll, describe, expect, it } from "vitest";
import { cdPanter, cdPanterLod, PANTER_FACE } from "../generator/skoda7ev.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const car = (v: ParamValues): LeafNode[] => leaves(cdPanter(v).sourceTree("x", "x").root);
const of = (from: LeafNode[], re: RegExp, mat?: string): LeafNode[] => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
const box = (from: LeafNode[], re: RegExp, mat?: string) => {
  const g = of(from, re, mat);
  expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};
/** The wings' feet: 0.35 m behind the coupling plane of the 26.45 m car. */
const TIP = 26.45 / 2 - 0.35;

describe("CD RegioPanter / InterPanter", () => {
  let end: LeafNode[];
  beforeAll(() => { end = car({}); });

  it("stands the column between two white wings from the grey band to the roof", () => {
    const wing = box(end, /\/wing\//, "white"), screen = box(end, /\/face\//, "screenGlass"), panel = box(end, /\/face\//, "blueF");
    expect(wing.min[1]).toBeLessThan(1.2);
    expect(wing.max[1]).toBeGreaterThan(3.88);
    expect(wing.max[2]).toBeGreaterThan(1.38);
    // almost parallel-sided: the windscreen hardly wider than the blue panel under it
    expect((screen.max[2]! - screen.min[2]!) / (panel.max[2]! - panel.min[2]!)).toBeLessThan(1.25);
    expect(screen.max[2]).toBeLessThan(0.78);
    expect(screen.max[1]! - screen.min[1]!).toBeGreaterThan(0.85);
  });

  it("sets two round lamps in each wing, no more than 6 cm proud of it", () => {
    for (const s of ["right", "left"]) {
      const re = new RegExp(`/lamps-${s}/`), lamp = box(end, re, "lampHead");
      expect(lamp.min[1]).toBeLessThan(1.6);
      expect(lamp.max[1]).toBeGreaterThan(1.85);
      expect(lamp.max[0]).toBeLessThan(TIP + 0.12);
      expect(Math.max(Math.abs(lamp.min[2]!), Math.abs(lamp.max[2]!))).toBeLessThan(1.05);
    }
  });

  it("slants the cab side window behind the wing", () => {
    const w = box(end, /cab-side-window/, "cabGlass");
    expect(w.max[1]! - w.min[1]!).toBeGreaterThan(0.7);
    expect(w.min[1]).toBeLessThan(2.35);
    expect(w.min[0]).toBeGreaterThan(TIP - 2.34);
    expect(w.max[0]).toBeLessThan(TIP - 0.75);
  });

  it("letters the emblem, the number, the company and the train's name", () => {
    for (const re of [/emblem-and-number/, /right\/company/, /left\/company/, /right\/train-name/, /left\/train-name/, /right\/number/]) expect(of(end, re).length, String(re)).toBeGreaterThan(0);
    const company = box(end, /right\/company/);
    expect(company.max[0]! - company.min[0]!).toBeGreaterThan(1.5);
  });

  it("keeps the roof units low behind the slope", () => {
    const roof = box(end, /roof-equipment/), slope = box(end, /\/fairing/, "white");
    expect(roof.max[1]).toBeLessThan(4.32);
    expect(slope.max[1]).toBeGreaterThan(3.7);
    expect(of(end, /air-reservoirs/).length).toBeGreaterThan(0);
    // one big horn and one small, both on the roof's left edge
    expect(box(end, /\/horn/).max[2]).toBeLessThan(0);
  });

  it("gives each class its own sides", () => {
    const doors = (c: LeafNode[]) => new Set(of(c, /right-side\/doors\//, "navy").map((n) => n.id.replace(/.*doors\/([^/]+)\/?.*/, "$1"))).size;
    const windows = (c: LeafNode[], s: string) => c.filter((n) => new RegExp(`${s}-side/windows`).test(n.id) && n.material === "glass").length;
    const c660 = car({ variant: "cd660" });
    expect(doors(end)).toBe(4);
    expect(doors(c660)).toBe(2);
    // the wheelchair toilet's wall is on the right side of the 640's pantograph car alone
    expect(windows(end, "right")).not.toBe(windows(end, "left"));
    // first class behind the 640's cab, none in the 660
    const long = (c: LeafNode[]) => of(c, /first-class-line/, "yellow").length;
    expect(long(end)).toBeGreaterThan(0);
    expect(long(c660)).toBe(0);
  });

  it("names no opaque material after glass", () => {
    expect(PANTER_FACE.reach).toBe(0.35);
    for (const n of end) if (/glass|window|windscreen|visor/i.test(n.material)) expect(n.material).toMatch(/glass$/i);
  });

  it("has no flickering surfaces and stays within the budget", () => {
    const all: ParamValues[] = [{}, { unit: "middleCar" }, { variant: "cd650" }, { variant: "cd660" }, { variant: "cd660", unit: "middleCar" }, { unit: "train" }, { variant: "cd650", unit: "train" }, { variant: "cd660", unit: "train", cars: "5" }];
    for (const v of all) {
      const m = cdPanter(v), n = v.unit !== "train" ? 1 : v.variant === "cd650" ? 2 : Number(v.cars ?? 3), far = cdPanterLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      if (n === 1) expect(far.triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
