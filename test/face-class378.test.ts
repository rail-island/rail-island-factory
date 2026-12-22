// What makes the Class 378 recognisable (docs/models/recognisable-trains.md, br-class-378):
// the raked glass either side of the emergency door, the angular lamp clusters, the headlight
// in the dome, the deep valance round the coupler, the orange doors and the open gangways.

import { describe, expect, it } from "vitest";
import { UK_UNITS } from "../generator/ukUnits";
import type { MeshBuilder } from "../generator/meshBuilder";

const design = UK_UNITS.find((d) => d.id === "proc-vehicle-br-class-378")!;
type P = [number, number, number];

/** Every vertex of a material. */
function points(m: MeshBuilder, mat: string): P[] {
  const pos = (m as unknown as { groups: Map<string, { pos: number[] }> }).groups.get(mat)?.pos ?? [];
  const out: P[] = [];
  for (let i = 0; i < pos.length; i += 3) out.push([pos[i]!, pos[i + 1]!, pos[i + 2]!]);
  return out;
}
const lo = (ps: P[], k: number) => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);
const hi = (ps: P[], k: number) => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);

describe("Class 378 cab", () => {
  const m = design.build();
  const tip = hi(points(m, "yellow"), 0);

  it("has one tall windscreen on either side of the emergency door", () => {
    for (const s of [-1, 1]) {
      const glass = points(m, "screen").filter(([, , z]) => z * s > 0);
      expect(hi(glass, 1) - lo(glass, 1)).toBeGreaterThan(0.9);
      const near = Math.min(...glass.map(([, , z]) => Math.abs(z)));
      const far = Math.max(...glass.map(([, , z]) => Math.abs(z)));
      expect(near).toBeGreaterThan(0.42);
      expect(far - near).toBeGreaterThan(0.45);
    }
  });

  it("sweeps the face back from the door to the corners", () => {
    const glass = points(m, "screen");
    const inner = hi(glass.filter(([, , z]) => Math.abs(z) < 0.6), 0);
    const outer = hi(glass.filter(([, , z]) => Math.abs(z) > 0.9), 0);
    expect(inner - outer).toBeGreaterThan(0.1);
  });

  it("carries large lamp clusters low at the corners and a headlight in the dome", () => {
    for (const s of [-1, 1]) {
      const cluster = points(m, "reflector").filter(([, , z]) => z * s > 0);
      expect(hi(cluster, 1)).toBeLessThan(1.75);
      expect(lo(cluster, 1)).toBeGreaterThan(1.2);
      expect(Math.max(...cluster.map(([, , z]) => Math.abs(z)))).toBeGreaterThan(1.0);
    }
    expect(points(m, "lampHead").some(([, y, z]) => y > 3.4 && Math.abs(z) < 0.2)).toBe(true);
    // one marker light, over one cluster only
    const marker = points(m, "markerLens");
    expect(marker.length).toBeGreaterThan(0);
    expect(new Set(marker.map(([, , z]) => Math.sign(z))).size).toBe(1);
  });

  it("brings the blue valance down round a recessed coupler", () => {
    const front = points(m, "blue").filter(([x]) => x > tip - 0.6);
    expect(lo(front, 1)).toBeLessThan(0.35);
    const plate = points(m, "couplerPlate");
    expect(plate.length).toBeGreaterThan(0);
    // the pocket: between the valance's halves no blue at the coupler's height
    expect(front.some(([, y, z]) => Math.abs(z) < 0.45 && y > 0.45 && y < 0.95)).toBe(false);
  });
});

describe("Class 378 cars", () => {
  it("have two orange double doors a side, 9 m apart", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const leaves = points(design.build({ unit }), "orange").filter(([x, y, z]) => y > 3.05 && y < 3.12 && z > 1.3 && x < 8); // the leaves' heads
      const xs = [...new Set(leaves.map(([x]) => Math.round(x * 100) / 100))].sort((a, b) => a - b);
      const groups: number[][] = [];
      for (const x of xs) { const g = groups[groups.length - 1]; if (g && x - g[g.length - 1]! < 2) g.push(x); else groups.push([x]); }
      expect(groups.length).toBe(2);
      const mid = groups.map((g) => (g[0]! + g[g.length - 1]!) / 2);
      expect(Math.abs(mid[1]! - mid[0]! - 9)).toBeLessThan(0.1);
    }
  });

  it("show the wide open gangway at the inner ends", () => {
    const bellows = points(design.build({ unit: "middleCar" }), "bellowsDark");
    expect(hi(bellows, 2) - lo(bellows, 2)).toBeGreaterThan(1.8);
    expect(new Set(bellows.map(([x]) => Math.sign(x))).size).toBe(2);
  });
});
