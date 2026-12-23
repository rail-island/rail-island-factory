// What makes the SBB FLIRT recognisable (docs/models/switzerland-trains.md, assets/sbb-flirt/SOURCES.md):
// the short, domed front with the red band sweeping up to the roof, the pointed quarter-arch cab window,
// the large almond lamps at the red panel's corners, and each car's own doors, windows and bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { SBB_FLIRT, sbbFlirt, sbbFlirtLod } from "../generator/sbbFlirt.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** Where the bumper's front stands; the buffers and the coupler reach 0.45 m ahead of it. */
const TIP = 21.03 / 2 - 0.45;

describe("SBB FLIRT", () => {
  let end: LeafNode[], middle: LeafNode[];
  const car = (unit: string) => leaves(sbbFlirt({ unit }).sourceTree("x", "x").root);
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car("endCar"); middle = car("middleCar"); });

  it("rises steeply from the bumper into a black dome over the raked windscreen", () => {
    const pane = box(new RegExp(`^${NOSE}/windscreen`), end, "screenGlass"), dome = box(new RegExp(`^${NOSE}/dome`), end);
    // the panel under the windscreen stands almost over the bumper: no wedge
    expect(pane.max[0]).toBeGreaterThan(TIP - 0.45);
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.6);
    expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.9);
    expect(pane.max[0]! - pane.min[0]!).toBeLessThan(1.0);
    expect(dome.max[1]).toBeGreaterThan(4.0);
    expect(dome.min[1]).toBeLessThan(3.4);
    expect(of(new RegExp(`^${NOSE}/destination`), end, "displayLit").length).toBeGreaterThan(0);
  });

  it("sweeps the red band from the panel between the lamps up to the roof", () => {
    const panel = box(new RegExp(`^${NOSE}/red-panel`), end, "red");
    expect(panel.max[2]! - panel.min[2]!).toBeGreaterThan(1.2);
    for (const p of ["pillar", "pillar-2"]) {
      const b = box(new RegExp(`^${NOSE}/${p}/`), end, "red");
      expect(b.min[1]).toBeLessThan(2.4);
      expect(b.max[1]).toBeGreaterThan(3.75);
      expect(b.max[0]! - b.min[0]!).toBeGreaterThan(1.2);
    }
  });

  it("cuts one pointed quarter-arch window into each cab side", () => {
    for (const w of ["cab-side-window", "cab-side-window-2"]) {
      const g = of(new RegExp(`^${NOSE}/${w}/`), end, "cabGlass"), b = box(new RegExp(`^${NOSE}/${w}/`), end, "cabGlass");
      expect(b.max[0]! - b.min[0]!).toBeGreaterThan(1.0);
      expect(b.max[0]! - b.min[0]!).toBeLessThan(2.0);
      expect(b.max[1]! - b.min[1]!).toBeGreaterThan(0.8);
      // its top falls towards the front: the foremost glass stays low, the rearmost reaches the top
      const front = g.filter((n) => n.max![0]! > b.max[0]! - 0.25), rear = g.filter((n) => n.min![0]! < b.min[0]! + 0.25);
      expect(Math.max(...front.map((n) => n.max![1]!))).toBeLessThan(b.min[1]! + 0.6 * (b.max[1]! - b.min[1]!));
      expect(Math.max(...rear.map((n) => n.max![1]!))).toBeGreaterThan(b.max[1]! - 0.15);
    }
  });

  it("sets a large almond lamp against each lower corner of the red panel", () => {
    const panel = box(new RegExp(`^${NOSE}/red-panel`), end, "red");
    for (const [scope, s] of [["lamp-right", 1], ["lamp-left", -1]] as const) {
      const pod = box(new RegExp(`^${NOSE}/${scope}/`), end, "lampPod");
      const z = s > 0 ? [pod.min[2]!, pod.max[2]!] : [-pod.max[2]!, -pod.min[2]!];
      expect(z[1]! - z[0]!).toBeGreaterThan(0.45);
      expect(z[0]).toBeLessThan(panel.max[2]!);
      expect(pod.max[1]).toBeGreaterThan(panel.min[1]!);
      expect(pod.max[1]).toBeLessThan(panel.max[1]!);
      expect(of(new RegExp(`^${NOSE}/${scope}/`), end, "lampHead").length).toBeGreaterThan(0);
    }
  });

  it("gives each car its own windows, two double doors and roof", () => {
    const glass = (from: LeafNode[]) => of(/^body\/right-side\/windows-/, from, "glass").length;
    expect(glass(end)).toBe(6);
    expect(glass(middle)).toBe(6);
    for (const c of [end, middle]) expect(of(/^body\/right-side\/doors\//, c, "red")).toHaveLength(4);
    expect(SBB_FLIRT.layout!.end.windows).not.toEqual(SBB_FLIRT.layout!.middle.windows);
    // the first class's yellow line on the train's rear end car alone
    const yellow = (n: LeafNode[]) => box(/window-band|door-panels|side-paint/, n, "yellow");
    expect(yellow(end).max[0]! - yellow(end).min[0]!).toBeLessThan(6.5);
    const train = leaves(sbbFlirt({ unit: "train", cars: "4" }).sourceTree("x", "x").root).filter((n) => n.material === "yellow" && n.max![0]! - n.min![0]! > 3);
    expect(train.length).toBeGreaterThan(0);
    for (const n of train) expect(n.max![0]).toBeLessThan(-15);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(SBB_FLIRT.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "3" }, { unit: "train", cars: "4" }] as ParamValues[]) {
      const m = sbbFlirt(v), n = v.unit === "train" ? Number(v.cars) : 1, far = sbbFlirtLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
