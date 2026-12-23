// The Class 142 Pacer's face, doors and underframe against its photographs (assets/br-class-142/):
// the features a stranger knows it by. The cars themselves: test/brClass142.test.ts.

import { describe, expect, it } from "vitest";
import { UK_UNITS } from "../generator/ukUnits.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import type { ParamValues } from "../generator/design.ts";

const design = UK_UNITS.find((d) => d.id === "proc-vehicle-br-class-142")!;
/** The cab face stands this far behind the coupler's head. */
const REACH = 0.3;

function triangles(params: ParamValues) {
  const { json, bin } = parseGlb(design.build(params).toGlb("test"));
  return collectTriangles(json, bin);
}

function ids(params: ParamValues): string[] {
  const out: string[] = [];
  const walk = (n: any) => { out.push(n.id); for (const k of n.children ?? []) walk(k); };
  walk(design.build(params).sourceTree(design.id, design.title).root);
  return out;
}

const range = (v: number[]): [number, number] => [Math.min(...v), Math.max(...v)];

describe("Class 142 against its photographs", () => {
  it("has no buffers: only the coupler stands before the bumper, over a deep plough", () => {
    const pts = triangles({ livery: "northern" }).flatMap((t) => t.p);
    const tip = Math.max(...pts.map((p) => p[0]!));
    const before = pts.filter((p) => p[0]! > tip - REACH + 0.12);
    expect(Math.max(...before.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.35);
    const plough = pts.filter((p) => p[0]! > tip - 0.75 && p[1]! < 0.5);
    expect(range(plough.map((p) => p[1]!))[0]).toBeCloseTo(0.27, 2);
    expect(range(plough.map((p) => p[2]!))[1]).toBeCloseTo(1.12, 1);
  });

  it("wears a visor with the destination over three separately framed panes", () => {
    const tree = ids({ livery: "walesTeal" });
    for (const id of ["cab-end/skin/visor", "cab-end/skin/visor-field", "cab-end/destination/name", "cab-end/window-frames/frame-1", "cab-end/window-frames/frame-3"])
      expect(tree.some((t) => t.startsWith(id)), id).toBe(true);
    const glass = triangles({ livery: "walesTeal" }).filter((t) => t.material === "screenGlass").flatMap((t) => t.p);
    const lat = glass.map((p) => p[2]!);
    // clear pillars between the outer panes and the middle one
    expect(lat.some((z) => Math.abs(z) > 0.3 && Math.abs(z) < 0.54)).toBe(false);
    expect(range(glass.map((p) => p[1]!))[1]).toBeCloseTo(2.93, 1);
  });

  it("carries its lamps in wide black housings under the windscreens", () => {
    for (const livery of ["provincial", "walesWrap"]) {
      const tree = ids({ livery });
      for (const s of ["left", "right"]) for (const l of ["housing", "head", "tail"]) expect(tree.some((t) => t.startsWith(`cab-end/lamps/${s}/${l}`)), `${livery} ${s} ${l}`).toBe(true);
      const right = triangles({ livery }).filter((t) => t.material === "lampHousing").flatMap((t) => t.p).filter((p) => p[2]! > 0);
      const [z, y] = [range(right.map((p) => p[2]!)), range(right.map((p) => p[1]!))];
      expect(z[1] - z[0]).toBeGreaterThan(1.8 * (y[1] - y[0]));
      expect(y[1]).toBeLessThan(1.9);
    }
  });

  it("glazes the folding leaves nearly to their full height", () => {
    // the cab door of the right side, x 12.12 to 13.22 from the inner end wall (4.6 to 5.7 from the car's centre)
    for (const livery of ["provincial", "northern"]) {
      const door = triangles({ livery }).filter((t) => /glass/i.test(t.material) && t.p.every((p) => p[0]! > 4.6 && p[0]! < 5.73 && p[2]! > 1.2));
      const y = range(door.flatMap((t) => t.p).map((p) => p[1]!));
      expect(y[1] - y[0]).toBeGreaterThan(1.4);
    }
  });

  it("fills the underframe between the axles on both sides", () => {
    const pts = triangles({}).flatMap((t) => t.p);
    for (const s of [-1, 1]) for (let x = -2.5; x <= 3; x += 1) expect(pts.some((p) => Math.abs(p[0]! - x) < 0.7 && p[1]! < 0.62 && s * p[2]! > 0.75), `${s} ${x}`).toBe(true);
  });
});
