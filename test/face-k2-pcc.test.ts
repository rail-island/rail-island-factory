// What tells the PCC streamliner and the Tatra K2 apart from the kit's other trams
// (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { pccStreamlinerSpec } from "../generator/worldTramsWorld";
import { tatraK2Spec } from "../generator/worldTramsEurope";
import { checkSpec, type WorldTramSpec } from "../generator/worldTramKit";
import { streetBudgetOf } from "../generator/triangleBudget";

const shape = (s: WorldTramSpec) => JSON.stringify({ ...s, colors: 0 }, (_, v: unknown) => (typeof v === "function" ? String(v) : v));

describe.each([
  ["proc-vehicle-pcc-streamliner", pccStreamlinerSpec, ["pittsburgh", "toronto", "philadelphia"]],
  ["proc-vehicle-tatra-k2", tatraK2Spec, ["classic", "modern"]],
] as const)("%s", (id, spec, liveries) => {
  it("has its own faces at both ends, within budget and without overlaps", () => {
    const m = DESIGNS.get(id)!.build();
    expect(checkSpec(spec())).toEqual([]);
    expect(spec().faces?.front?.face).not.toBe(spec().faces?.rear?.face);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(toGlb(id, m))).toEqual([]);
  });

  it("changes colours only with its livery", () => {
    expect(new Set(liveries.map((livery) => shape(spec({ livery })))).size).toBe(1);
    expect(new Set(liveries.map((livery) => JSON.stringify(spec({ livery }).colors))).size).toBe(liveries.length);
  });
});

describe("window and door layout", () => {
  it("gives the PCC a standee window over every side window but the driver's", () => {
    for (const [side, n] of [[1, 12], [-1, 15]] as const) {
      const w = pccStreamlinerSpec().sideWindows!(side);
      expect(w.filter((q) => q.y[0] > 2.3)).toHaveLength(n);
      expect(w.filter((q) => q.y[0] < 2.3)).toHaveLength(side > 0 ? n : n + 1);
    }
  });

  it("mirrors the K2's four doors and its windows about the joint", () => {
    const s = tatraK2Spec();
    const mirror = (list: ReadonlyArray<readonly [number, number]>) => list.map(([a, b]) => [20.4 - b, 20.4 - a].map((u) => u.toFixed(3)).join()).sort();
    const plain = (list: ReadonlyArray<readonly [number, number]>) => list.map((q) => q.map((u) => u.toFixed(3)).join()).sort();
    expect(s.doors).toHaveLength(4);
    expect(mirror(s.doors)).toEqual(plain(s.doors));
    const u = s.sideWindows!(1).map((w) => w.u);
    expect(u).toHaveLength(8);
    expect(mirror(u)).toEqual(plain(u));
  });
});
