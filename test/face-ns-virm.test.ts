// What makes the NS VIRM recognisable (docs/models/netherlands-trains.md, assets/ns-virm/SOURCES.md):
// the broad front with its wide windscreen in the grey hood, only low fairings on the cab's roof, door
// leaves with one narrow window each, the folded sides, and the two states its liveries show.
import { beforeAll, describe, expect, it } from "vitest";
import { nsVirm, nsVirmLod } from "../generator/nlUnits.ts";
import { VIRM } from "../generator/nlVirm.ts";
import { DOOR, END, MIDDLE } from "../generator/nlVirmCar.ts";
import { frontHalf } from "../generator/nlVirmNose.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const TIP = 27.28 / 2 - 0.07;

describe("NS VIRM", () => {
  let end: LeafNode[], modern: LeafNode[], middle: LeafNode[];
  const car = (v: ParamValues) => leaves(nsVirm(v).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car({ unit: "endCar" }); modern = car({ unit: "endCar", livery: "yellowGrey" }); middle = car({ unit: "middleCar" }); });

  it("has a broad, upright front with a wide windscreen", () => {
    const pane = box(/^cab-face\/skin\//, end, "cabGlass");
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.7);
    expect(pane.max[2]! + pane.min[2]!).toBeCloseTo(0, 2);
    expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.7);
    // raked about 27 degrees, all of it within a metre of the tip
    expect(TIP - pane.min[0]!).toBeLessThan(1.0);
    // most of the full width a metre behind the tip at the lamps' height, nearly all beside the windscreen
    expect(frontHalf(1.65, 1.0)).toBeGreaterThan(1.3);
    expect(frontHalf(2.62, 1.2)).toBeGreaterThan(1.35);
  });

  it("carries only low fairings in the hood's own grey over the windscreen", () => {
    const f = box(/^cab-face\/trim\/roof-fairings/, end);
    expect(of(/^cab-face\/trim\/roof-fairings/, end).every((n) => n.material === "hood")).toBe(true);
    expect(f.max[1]).toBeLessThan(4.3);
    // nothing black stands on the cab's roof
    const cab = end.filter((n) => n.min![0]! > TIP - 5 && n.min![1]! > 4.2);
    expect(cab.filter((n) => /^(black|rubber|carbon)$/.test(n.material))).toEqual([]);
  });

  it("gives each door leaf one narrow rounded window inside its own edges", () => {
    for (const [c, side, off] of [[end, END, TIP], [middle, MIDDLE, 13.25]] as const) {
      // a pane bends with the side at 2.4 m: its pieces above and below the fold make one window
      const panes = new Map<string, { x: [number, number]; y: [number, number] }>();
      for (const n of of(/^body\/right-side\/doors\//, c, "glass")) {
        const x: [number, number] = [n.min![0]!, n.max![0]!], y: [number, number] = [n.min![1]!, n.max![1]!], key = ((x[0] + x[1]) / 2).toFixed(1);
        const p = panes.get(key);
        panes.set(key, p ? { x: [Math.min(p.x[0], x[0]), Math.max(p.x[1], x[1])], y: [Math.min(p.y[0], y[0]), Math.max(p.y[1], y[1])] } : { x, y });
      }
      expect(panes.size).toBe(4);
      for (const p of panes.values()) {
        const mid = off - (p.x[0] + p.x[1]) / 2, w = p.x[1] - p.x[0];
        expect(w).toBeGreaterThan(0.24);
        expect(w).toBeLessThan(0.3);
        expect(p.y[1] - p.y[0]).toBeGreaterThan(0.8);
        const leaf = side.doors.map((d) => Math.abs(mid - d)).sort((a, b) => a - b)[0]!;
        // between the leaves' meeting edge and the leaf's outer edge
        expect(leaf - w / 2).toBeGreaterThan(0.08);
        expect(leaf + w / 2).toBeLessThan(DOOR.half - 0.08);
      }
    }
  });

  it("folds its sides at the door windows' height", () => {
    const blue = box(/^sides\/right\/door-bands/, end, "blue");
    expect(blue.max[2]).toBeGreaterThan(1.505);
    const upper = box(/^sides\/right\/upper-windows/, end, "glass");
    expect(upper.max[2]).toBeLessThan(1.44);
    expect(upper.min[2]).toBeLessThan(1.31);
  });

  it("shows the original units in one livery and the refurbished ones in the other", () => {
    // the original's blue band crosses the door leaves; the VIRMm's leaves are yellow in blue frames
    expect(of(/^body\/right-side\/doors\/.*leaf/, end, "doorBand").length).toBeGreaterThan(0);
    const pal = (k: string) => VIRM.liveries[k]!.palette;
    expect(pal("yellowBlue").doorBand).toEqual(pal("yellowBlue").blue);
    expect(pal("yellowGrey").doorBand).toEqual(pal("yellowGrey").yellow);
    expect(of(/^sides\/right\/door-frames/, end)).toEqual([]);
    expect(box(/^sides\/right\/door-frames/, modern, "blue").max[1]).toBeGreaterThan(3.2);
    // the small rear window of the lower deck is panelled over
    const lower = (c: LeafNode[]) => of(/^body\/right-side\/windows-1\//, c, "glass").length;
    expect([lower(end), lower(modern)]).toEqual([7, 6]);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(VIRM.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(false);
    for (const c of [end, modern, middle]) for (const n of c) if (/glass$/i.test(n.material)) expect(["glass", "cabGlass"]).toContain(n.material);
  });

  it("has no flickering surfaces and stays within the budget", () => {
    const all: ParamValues[] = [];
    for (const livery of ["yellowBlue", "yellowGrey"]) all.push({ unit: "endCar", livery }, { unit: "middleCar", livery }, { unit: "train", cars: "3", livery });
    for (const v of all) {
      const m = nsVirm(v), n = v.unit === "train" ? Number(v.cars) : 1, far = nsVirmLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
