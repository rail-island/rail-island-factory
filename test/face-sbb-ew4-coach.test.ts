// What makes the SBB EW IV (generator/sbbEw4CoachBody.ts) recognisable, as measured on the photographs in
// assets/sbb-ew4-coach: the tall door panes and the end window with its louvre inside the frame, the air
// intake over the entrance, the foot cut away before the door, the ribbed roof, each class's windows.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { EW4_NUMBERS } from "../generator/sbbEw4Coach";

const ID = "proc-vehicle-sbb-ew4-coach";
const UNITS = ["a", "b"] as const;
const LIVERIES = ["redGrey", "sbb", "greenGrey"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: string, livery: string) => {
  const mesh = DESIGNS.get(ID)!.build({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "SBB EW IV coach").root).filter((n) => n.min && n.max);
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, leaves, bounds };
};
const CAR = { a: build("a", "redGrey"), b: build("b", "redGrey") };

describe("SBB EW IV coach", () => {
  it.each(UNITS)("%s: the louvre stands inside the end window's frame, which is as tall as the saloon's", (unit) => {
    const { bounds } = CAR[unit];
    const frame = bounds(/^body\/right-side\/window-1\/frame/);
    const louvre = bounds(/^body\/right-side\/window-1\/louvre/);
    const saloon = bounds(/^body\/right-side\/window-3\/frame/);
    expect(frame.size[1]).toBeCloseTo(saloon.size[1]!, 2);
    expect(frame.size[1]).toBeGreaterThan(0.95);
    for (const k of [0, 1]) {
      expect(louvre.min[k]!).toBeGreaterThan(frame.min[k]!);
      expect(louvre.max[k]!).toBeLessThan(frame.max[k]!);
    }
  });

  it.each(UNITS)("%s: the air intake stands over the entrance's end window on one side, the ribs start behind it", (unit) => {
    const { bounds } = CAR[unit];
    const slats = bounds(/^right-fittings\/roof-intake\//, "louvreSlat");
    expect(slats.min[1]).toBeGreaterThan(3.25);
    expect(slats.size[0]).toBeGreaterThan(0.75);
    expect(slats.size[1]).toBeGreaterThan(0.28);
    expect(slats.max[0]).toBeLessThan(-13.2 + 1.4);
    const ribs = bounds(/^roof-ribs\//, "roofRib");
    expect(ribs.min[0]).toBeGreaterThan(-13.2 + 1.4);
    expect(ribs.max[0]).toBeLessThan(13.2 - 1.4);
  });

  it("gives each class its windows: ten and eleven, an end window at both ends of one side and one of the other", () => {
    for (const [unit, n] of [["a", 10], ["b", 11]] as const)
      for (const [side, ends] of [["right", 2], ["left", 1]] as const)
        expect(new Set(CAR[unit].leaves.flatMap((l) => new RegExp(`^body/${side}-side/(window-\\d+)/`).exec(l.id)?.[1] ?? [])).size).toBe(n + ends);
  });

  it("carries a photographed number of its own per class and livery, check digits right", () => {
    const all = LIVERIES.flatMap((l) => UNITS.map((u) => EW4_NUMBERS[l][u]));
    expect(new Set(all).size).toBe(6);
    for (const number of all) {
      const digits = [...number.replace(/\D/g, "")].map(Number);
      const sum = digits.slice(0, 11).reduce((s, d, i) => s + [...String(d * (i % 2 ? 1 : 2))].reduce((a, c) => a + Number(c), 0), 0);
      expect((10 - (sum % 10)) % 10, number).toBe(digits[11]);
    }
  });

  it("slides the four doors toward the middle of the car", () => {
    const tracks = CAR.b.mesh.animations().filter((c) => c.drive.drive === "door").flatMap((c) => c.tracks.filter((t) => t.path === "translation"));
    expect(tracks.length).toBe(4);
    for (const t of tracks) expect(Math.sign(t.values[t.values.length - 3]! - t.values[0]!), t.node).toBe(t.values[0]! < 0 ? 1 : -1);
  });

  it.each(UNITS.flatMap((u) => LIVERIES.map((l) => [u, l] as const)))("%s in %s: 16,000 triangles at most, tail lamps, no face on another", (unit, livery) => {
    const { mesh, leaves } = build(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(leaves.filter((l) => /\/tail-lamps\/lamp-\d+\//.test(l.id) && l.material === "tailLens").length).toBeGreaterThanOrEqual(4);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
