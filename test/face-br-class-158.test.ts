// The Class 158's face and underfloor against its photographs (assets/br-class-158/):
// the features a stranger knows it by. The cars themselves: test/brClass158.test.ts.

import { describe, expect, it } from "vitest";
import { UK_UNITS } from "../generator/ukUnits.ts";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import type { ParamValues } from "../generator/design.ts";

const design = UK_UNITS.find((d) => d.id === "proc-vehicle-br-class-158")!;

function bounds(params: ParamValues) {
  const glb = design.build(params).toGlb("test");
  const { json, bin } = parseGlb(glb);
  const pts = collectTriangles(json, bin).flatMap((t) => t.p);
  const xs = pts.map((p) => p[0]!);
  return { glb, pts, x: [Math.min(...xs), Math.max(...xs)] as const };
}

function ids(params: ParamValues): string[] {
  const out: string[] = [];
  const walk = (n: any) => { out.push(n.id); for (const k of n.children ?? []) walk(k); };
  walk(design.build(params).sourceTree(design.id, design.title).root);
  return out;
}

describe("Class 158 against its photographs", () => {
  it("stands the gangway deep before the face, from the coupler nearly to the roof", () => {
    const { pts, x } = bounds({ livery: "northern" });
    const face = x[1] - 0.33;
    const plate = pts.filter((p) => p[0]! > face + 0.25 && Math.abs(p[2]!) > 0.3);
    expect(Math.max(...plate.map((p) => p[1]!))).toBeGreaterThan(3.4);
    expect(Math.min(...plate.filter((p) => Math.abs(p[2]!) > 0.5).map((p) => p[1]!))).toBeLessThan(1.2);
    expect(Math.max(...plate.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.5);
  });

  it("has rectangular lamp units, black recesses under them and a one-piece valance tapering to its foot", () => {
    const tree = ids({ livery: "northern" });
    for (const side of ["left", "right"]) expect(tree.filter((id) => id.startsWith(`cab-end/lamps/${side}/`)).map((id) => id.split("/")[3])).toEqual(expect.arrayContaining(["unit", "head", "tail"]));
    expect(tree.includes("cab-end/recesses")).toBe(true);
    const { pts, x } = bounds({ livery: "northern" });
    const face = x[1] - 0.33;
    const half = (y0: number, y1: number) => Math.max(...pts.filter((p) => p[0]! > face - 0.3 && p[1]! > y0 && p[1]! < y1).map((p) => Math.abs(p[2]!)));
    expect(half(0.99, 1.01)).toBeGreaterThan(1.15);
    expect(half(0.2, 0.25)).toBeCloseTo(0.9, 1);
    // never before the face: flush, no bumper
    expect(Math.max(...pts.filter((p) => p[1]! < 0.45).map((p) => p[0]!))).toBeLessThan(face + 0.01);
  });

  it("fills the underfloor between the bogies down to 0.35 m on both sides", () => {
    const { pts } = bounds({});
    for (const s of [-1, 1])
      for (let x = -4; x < 6; x += 2) expect(pts.some((p) => p[0]! >= x - 1.2 && p[0]! <= x + 1.2 && p[1]! < 0.45 && s * p[2]! > 0.9), `${s} ${x}`).toBe(true);
  });

  it("has no coplanar faces in any livery", () => {
    for (const livery of ["regional", "northern"]) expect(findCoplanarOverlaps(bounds({ livery }).glb), livery).toEqual([]);
  });
});
