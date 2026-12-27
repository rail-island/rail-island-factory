// What makes Taiwan Railway's blue coaches (generator/traBlueCoach.ts) recognisable, as measured on the
// photographs assets/tra-blue-coach/SOURCES.md names: the doors and step wells, each side's windows, the
// ventilators, the gangway plate with its lugs, the tail lamps, the wheels on the rail.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-tra-blue-coach";
const UNITS = ["tpk32200", "spk32700"] as const;
type Unit = (typeof UNITS)[number];
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: Unit) => {
  const mesh = DESIGNS.get(ID)!.build({ unit });
  const glb = mesh.toGlb(ID);
  const { json, bin } = parseGlb(glb);
  const leaves = walk(mesh.sourceTree(ID, "TRA blue coach").root).filter((n) => n.min && n.max);
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  const groups = (re: RegExp) => new Set(leaves.flatMap((l) => re.exec(l.id)?.[1] ?? [])).size;
  return { mesh, glb, tris: collectTriangles(json, bin), bounds, groups };
};
const CAR = { tpk32200: build("tpk32200"), spk32700: build("spk32700") };

describe("TRA blue coach", () => {
  it.each(UNITS)("%s: 20 m over the gangways, 3.95 m to the ventilators", (unit) => {
    const all = CAR[unit].bounds(/./);
    expect(all.size[0]).toBeCloseTo(20, 1);
    expect(all.max[1]).toBeCloseTo(3.95, 2);
    expect(CAR[unit].bounds(/^body\/shell\//, "blue").size[2]).toBeCloseTo(2.865, 2);
  });

  it("gives each side its own windows", () => {
    const count = (unit: Unit, side: string) => CAR[unit].groups(new RegExp(`^body/${side}-side/(windows(?:-\\d+)?/window(?:-\\d+)?)/`));
    expect([count("tpk32200", "right"), count("tpk32200", "left"), count("spk32700", "right"), count("spk32700", "left")]).toEqual([18, 17, 17, 17]);
  });

  it("hangs the step wells of the double doors below the side, and folding steps under the corner doors", () => {
    const well = CAR.tpk32200.bounds(/right-side\/step-wells\//, "blue");
    expect(well.min[1]).toBeCloseTo(0.555, 2);
    expect(well.max[1]).toBeCloseTo(1.107, 2);
    expect(well.max[2]).toBeCloseTo(1.4315, 2);
    const steps = CAR.spk32700.bounds(/right-side\/folding-steps\//);
    expect(steps.min[1]).toBeCloseTo(0.555, 2);
    expect(steps.max[0]).toBeGreaterThan(9.6);
    expect(steps.min[0]).toBeLessThan(-9.6);
  });

  it("folds only the Indian car's side in under the crease", () => {
    const foot = (unit: Unit) => Math.max(...CAR[unit].tris.filter((t) => t.material === "blue").flatMap((t) => t.p).filter((p) => Math.abs(p[1]! - 0.95) < 0.002).map((p) => p[2]!));
    expect(foot("tpk32200")).toBeLessThan(1.37);
    expect(foot("spk32700")).toBeGreaterThan(1.41);
  });

  it("opens two leaves a double door and one a corner door, four doors a car", () => {
    for (const [unit, leaves] of [["tpk32200", 8], ["spk32700", 4]] as const) {
      const clips = CAR[unit].mesh.animations().filter((c) => c.name.startsWith("doors-"));
      expect(clips.map((c) => c.name).sort()).toEqual(["doors-left", "doors-right"]);
      expect(new Set(clips.flatMap((c) => c.tracks.map((t) => t.node))).size, unit).toBe(leaves);
    }
  });

  it("carries nine ventilators, three of the Indian car's long and slotted", () => {
    const tops = (unit: Unit) => {
      const xs = CAR[unit].tris.filter((t) => t.material === "vent" && t.p.every((p) => p[1]! > 3.949)).map((t) => t.p.map((p) => p[0]!));
      return new Set(xs.map((x) => ((Math.min(...x) + Math.max(...x)) / 2).toFixed(2))).size;
    };
    expect([tops("tpk32200"), tops("spk32700")]).toEqual([9, 9]);
    expect(CAR.tpk32200.bounds(/roof\/large-ventilators\//).size[0]).toBeCloseTo(10, 0);
    expect(CAR.spk32700.groups(/(roof\/large-ventilators)\//)).toBe(0);
  });

  it.each(UNITS)("%s: the gangway plate's lugs, the canvas and two tail lamps at both ends", (unit) => {
    for (const end of ["front", "rear"]) {
      const { bounds } = CAR[unit];
      const plate = bounds(new RegExp(`^${end}-gangway/gangway/face-plate/`), "plate");
      expect(plate.size[2]).toBeCloseTo(1.62, 2);
      expect(plate.max[1]).toBeCloseTo(3.22, 2);
      expect(bounds(new RegExp(`^${end}-gangway/gangway/canvas/`), "canvas").size[2]).toBeCloseTo(1.07, 2);
      expect(bounds(new RegExp(`^${end}-gangway/tail-lamps/`), "lampRed").size[2]).toBeGreaterThan(2.1);
    }
  });

  it.each(UNITS)("%s: the wheels stand on the rail with a facet down", (unit) => {
    const low = CAR[unit].tris.filter((t) => t.material === "wheelRim").flatMap((t) => t.p).filter((p) => p[1]! < 0.0005);
    expect(Math.min(...low.map((p) => p[1]!))).toBeCloseTo(0, 4);
    // eight wheels, each on the two lines of its lowest facet
    expect(new Set(low.map((p) => `${p[0]!.toFixed(2)} ${Math.sign(p[2]!)}`)).size).toBe(16);
    expect(Math.min(...low.map((p) => Math.abs(p[2]!)))).toBeCloseTo(0.665, 3);
    expect(Math.max(...low.map((p) => Math.abs(p[2]!)))).toBeCloseTo(0.8, 3);
  });

  it.each(UNITS)("%s: 16,000 triangles at most, no face on another", (unit) => {
    expect(CAR[unit].mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(CAR[unit].glb)).toEqual([]);
  });
});
