// What makes the FS E.656 "Caimano" recognisable (docs/models/fs-e656.md; generator/fsE656.ts): the folded snub
// face on a narrowing cab, the two halves over three bogies, the unlike sides.

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-fs-e656";
const LIVERIES = ["original", "xmpr"] as const;
type P = readonly [number, number, number];
const built = new Map(LIVERIES.map((livery) => [livery, readTriangles(designGlb(ID, { livery }))]));
const of = (livery: (typeof LIVERIES)[number], mat?: string): P[] =>
  built.get(livery)!.filter((t) => !mat || t.material === mat).flatMap((t) => t.p.map((p): P => [p[0]!, p[1]!, p[2]!]));
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((a, p) => Math.max(a, p[k]), -Infinity);

describe("the Caimano", () => {
  it("folds its face outward under the screens", () => {
    const grey = of("original", "grey").filter((p) => p[0] > 8 && p[1] < 3);
    const fold = grey.reduce((a, p) => (p[0] > a[0] ? p : a));
    expect(fold[0]).toBeCloseTo(8.793, 2);
    expect(fold[1]).toBeCloseTo(2.491, 2);
    // the screens over it lean back
    const glass = of("original", "glass").filter((p) => p[0] > 8.5 && Math.abs(p[2]) < 0.9);
    expect(max(glass.filter((p) => p[1] < 2.95), 0)).toBeGreaterThan(max(glass.filter((p) => p[1] > 3.4), 0) + 0.1);
  });

  it("narrows its cab to the face", () => {
    const blue = of("original", "blue").filter((p) => p[1] > 2.7 && p[1] < 3.5);
    expect(max(blue.filter((p) => p[0] > 8.4), 2)).toBeLessThan(1.16);
    expect(max(blue.filter((p) => p[0] < 6.6), 2)).toBeCloseTo(1.5, 2);
  });

  it("has a door with handrails on each driver's right only", () => {
    const rails = of("original", "brass");
    expect(rails.filter((p) => p[0] > 0).every((p) => p[2] > 0)).toBe(true);
    expect(rails.filter((p) => p[0] < 0).every((p) => p[2] < 0)).toBe(true);
  });

  it("hinges two halves over the middle one of three bogies", () => {
    const rig = DESIGNS.get(ID)!.build().rig!;
    expect(rig.sections).toHaveLength(2);
    expect(rig.joints).toHaveLength(1);
    expect(rig.supports!.map((s) => s.x)).toEqual([-5.2, 0, 5.2]);
    expect(rig.supports!.map((s) => s.sections)).toEqual([[1], [0, 1], [0]]);
    expect(rig.supports!.every((s) => s.axles === 2)).toBe(true);
  });

  it("raises the rear pantograph and keeps the published length", () => {
    const all = of("original");
    expect(max(all, 0) * 2).toBeCloseTo(18.29, 2);
    expect(max(all.filter((p) => p[1] > 5), 0)).toBeLessThan(0);
    expect(max(of("original", "armRed"), 0)).toBeGreaterThan(6.5);
  });

  it("wears its unit's marks: wings on the grey one, the mark on Trenitalia's, on the left side alone", () => {
    expect(of("original", "wing").length).toBeGreaterThan(0);
    expect(of("xmpr", "wing")).toHaveLength(0);
    const side = of("xmpr", "logoGreen").filter((p) => p[0] > 0 && p[0] < 8.4);
    expect(side.length).toBeGreaterThan(0);
    expect(side.every((p) => p[2] < 0)).toBe(true);
  });

  it("stays within its budget, near and far", () => {
    for (const livery of LIVERIES) {
      const d = DESIGNS.get(ID)!;
      expect(d.build({ livery }).exteriorTriangleCount(), livery).toBeLessThan(20_000);
      expect(d.buildLod({ livery }).triangleCount(), livery).toBeLessThanOrEqual(200);
    }
  });
});
