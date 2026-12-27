// What makes the Silberling (generator/deSilberling.ts) recognisable, as measured on the photographs in
// assets/db-silberling: the two double doors at the thirds, the window bays, the brushed lower panel, the
// yellow first-class line, and the two driving trailers' own ends.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DB_SILBERLING, SILBERLING_LAYOUT, SILBERLING_NUMBERS, silberling, silberlingFar } from "../generator/deSilberling";
import { toGlb } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const UNITS = ["bn", "abn", "hasenkasten", "karlsruher"] as const;
const LIVERIES = ["silver", "oceanBlue"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const leavesOf = (unit: (typeof UNITS)[number], livery: (typeof LIVERIES)[number]) => walk(silberling(unit, livery).sourceTree(DB_SILBERLING.id, DB_SILBERLING.title).root);

describe("DB Silberling", () => {
  it.each(UNITS.flatMap((u) => LIVERIES.map((l) => [u, l] as const)))("%s %s: in budget, no flicker, 26.4 m, a light distant model", (unit, livery) => {
    const mesh = silberling(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(toGlb("x", mesh))).toEqual([]);
    const leaves = leavesOf(unit, livery).filter((l) => l.min && l.max);
    expect(Math.min(...leaves.map((l) => l.min![0]!))).toBeCloseTo(-13.2, 2);
    expect(Math.max(...leaves.map((l) => l.max![0]!))).toBeCloseTo(13.2, 2);
    const far = silberlingFar(unit, livery);
    expect(far.triangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(toGlb("y", far))).toEqual([]);
  });

  it("gives each car its own side: six bays or five compartments between the doors, a luggage door in the driving trailers", () => {
    const between = (u: (typeof UNITS)[number]) => SILBERLING_LAYOUT[u].windows.filter(([a, b]) => a > 8.2 && b < 18.2).length;
    expect([between("bn"), between("abn")]).toEqual([6, 5]);
    for (const u of ["hasenkasten", "karlsruher"] as const) expect(SILBERLING_LAYOUT[u].doors.filter((d) => d.luggage)).toHaveLength(1);
    // no window runs into a door or another window
    for (const u of UNITS) {
      const y = SILBERLING_LAYOUT[u];
      const spans = [...y.windows, ...y.frosted, ...y.doors.map((d) => d.at)].sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < spans.length; i++) expect(spans[i]![0]).toBeGreaterThan(spans[i - 1]![1] + 0.05);
    }
  });

  it("brushes the lower panel on every car and draws the yellow line on the mixed coach alone", () => {
    for (const unit of UNITS) {
      const leaves = leavesOf(unit, "silver");
      expect(leaves.some((l) => /peacock-eyes/.test(l.id))).toBe(true);
      expect(leaves.some((l) => l.material === "classYellow")).toBe(unit === "abn");
    }
  });

  it("paints the Karlsruhe cab ocean blue and ivory, or bare steel with orange wedges", () => {
    const mats = (l: (typeof LIVERIES)[number]) => new Set(leavesOf("karlsruher", l).filter((q) => /^front-end\/face/.test(q.id)).map((q) => q.material));
    expect(mats("oceanBlue").has("ivory") && mats("oceanBlue").has("cabBlue")).toBe(true);
    expect(mats("oceanBlue").has("warning")).toBe(false);
    expect(mats("silver").has("warning")).toBe(true);
    expect(mats("silver").has("ivory")).toBe(false);
  });

  it("carries valid UIC numbers", () => {
    for (const number of Object.values(SILBERLING_NUMBERS)) {
      const digits = [...number.replace(/\D/g, "")].map(Number);
      expect(digits).toHaveLength(12);
      const sum = digits.slice(0, 11).reverse().reduce((s, d, i) => { const p = d * (i % 2 ? 1 : 2); return s + Math.floor(p / 10) + (p % 10); }, 0);
      expect((10 - (sum % 10)) % 10).toBe(digits[11]);
    }
  });
});
