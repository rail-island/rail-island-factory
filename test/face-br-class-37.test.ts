// What makes the Class 37 recognisable (docs/models/recognisable-locos.md, br-class-37): the long rounded
// nose with its headcode form by livery, the three-pane windscreen, the recessed doors, the layout of the
// louvres and the radiator, and the published running gear dimensions.

import { describe, expect, it } from "vitest";
import { UK_LOCOS } from "../generator/ukLocos";
import type { MeshBuilder } from "../generator/meshBuilder";

const design = UK_LOCOS.find((d) => d.id === "proc-vehicle-br-class-37")!;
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

const green = design.build({ livery: "green" }), blue = design.build({ livery: "brBlue" }), grey = design.build({ livery: "railfreight" });
/** The marker lamps' lenses on the +X nose, by side. */
const lamps = (m: MeshBuilder, s: number) => points(m, "lampHead").filter(([x, , z]) => x > 8.5 && z * s > 0);

describe("Class 37 nose", () => {
  it("is a long, lower nose with an arched top, at both ends", () => {
    for (const e of [-1, 1]) {
      const top = points(blue, "bonnet").filter(([x]) => x * e > 7.6);
      expect(hi(top, 1)).toBeGreaterThan(2.95);
      expect(hi(top, 1)).toBeLessThan(3.25);
      // arched: the flanks meet the top well below its crown
      expect(hi(top.filter(([, , z]) => Math.abs(z) > 1.25), 1)).toBeLessThan(hi(top, 1) - 0.35);
    }
    expect(hi(points(blue, "yellow"), 0)).toBeGreaterThan(9);
  });

  it("has split headcode boxes on the green locomotive, one at each corner", () => {
    for (const s of [-1, 1]) {
      const blind = points(green, "black").filter(([x, y, z]) => x > 9.05 && y > 2 && y < 2.6 && z * s > 0);
      expect(blind.length).toBeGreaterThan(0);
      const zs = blind.map(([, , z]) => Math.abs(z));
      expect(Math.min(...zs)).toBeGreaterThan(0.5);
      expect(Math.max(...zs)).toBeGreaterThan(1.0);
    }
    expect(lamps(green, 1)).toHaveLength(0);
  });

  it("has two lamps in one centre panel on the blue one, wider apart lamps beside the doors on the grey one", () => {
    const at = (m: MeshBuilder, s: number) => { const l = lamps(m, s); return Math.abs((lo(l, 2) + hi(l, 2)) / 2); };
    for (const s of [-1, 1]) {
      expect(at(blue, s)).toBeGreaterThan(0.3);
      expect(at(blue, s)).toBeLessThan(0.5);
      expect(at(grey, s)).toBeGreaterThan(0.6);
    }
  });

  it("paints a small yellow panel on green and the whole end, corners and all, on the others", () => {
    expect(hi(points(green, "yellow"), 1)).toBeLessThan(2.05);
    expect(hi(points(green, "yellow"), 2)).toBeLessThan(1.1);
    for (const m of [blue, grey]) {
      const end = points(m, "yellow").filter(([x, y]) => x > 8 && y > 1.4);
      expect(hi(end, 1)).toBeGreaterThan(2.95);
      expect(hi(end, 2)).toBeGreaterThan(1.3);
    }
  });

  it("carries a snowplough on the blue one only, ahead of the wheels and clear of the rail", () => {
    const low = (m: MeshBuilder) => points(m, "yellow").filter(([x, y]) => x > 8.5 && y < 0.9);
    expect(low(green)).toHaveLength(0);
    expect(low(grey)).toHaveLength(0);
    expect(hi(low(blue), 2)).toBeGreaterThan(1.2);
    expect(lo(low(blue), 1)).toBeGreaterThan(0.1);
  });
});

describe("Class 37 cab and sides", () => {
  it("has three windscreen panes, the outer ones lower and swept back", () => {
    const screen = points(green, "glass").filter(([x, y]) => x > 6.95 && x < 7.4 && y > 2.9);
    const centre = screen.filter(([, , z]) => Math.abs(z) < 0.4), side = screen.filter(([, , z]) => z > 0.42);
    expect(centre.length).toBeGreaterThan(0);
    // a pillar stands clear between them
    expect(screen.filter(([, , z]) => Math.abs(z) > 0.395 && Math.abs(z) < 0.42)).toHaveLength(0);
    expect(lo(side, 1)).toBeLessThan(lo(centre, 1) - 0.2);
    expect(hi(side, 2)).toBeGreaterThan(1.05);
  });

  it("sets the doors back in a recess behind each cab", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const leaf = points(grey, "doorPaint").filter(([x, , z]) => x * e > 5.6 && x * e < 6.4 && z * s > 0);
      expect(leaf.length).toBeGreaterThan(0);
      expect(Math.max(...leaf.map(([, , z]) => Math.abs(z)))).toBeLessThan(1.2);
    }
  });

  it("puts the radiator beside the -X cab on both sides, six cantrail louvres on the right and five on the left", () => {
    for (const s of [-1, 1]) {
      const rad = points(blue, "bracePaint").filter(([, , z]) => z * s > 0);
      expect(lo(rad, 0)).toBeGreaterThan(-5.6);
      expect(hi(rad, 0)).toBeLessThan(-3.8);
    }
    const starts = (s: number) => new Set(points(blue, "grille").filter(([, y, z]) => y > 3 && z * s > 0).map(([x]) => x.toFixed(2))).size / 2;
    expect(starts(1)).toBe(6);
    expect(starts(-1)).toBe(5);
  });

  it("stands at the published length on Co bogies 11.33 m apart", () => {
    const all = ["buffer", "bufferWorn"].flatMap((k) => points(green, k));
    expect(hi(all, 0) - lo(all, 0)).toBeCloseTo(18.745, 2);
    const wheels = points(green, "tyre");
    expect((hi(wheels, 0) - lo(wheels, 0) - 1.143) / 2).toBeCloseTo(7.72, 1);
    expect(hi(wheels, 1)).toBeCloseTo(1.14, 1);
  });

  it("reaches equally far on both sides, inside the loading gauge", () => {
    for (const m of [green, blue, grey]) {
      const zs = [...(m as unknown as { groups: Map<string, unknown> }).groups.keys()].flatMap((k) => points(m, k));
      expect(hi(zs, 2)).toBeCloseTo(-lo(zs, 2), 5);
      expect(hi(zs, 2) - lo(zs, 2)).toBeLessThanOrEqual(2.82);
    }
  });

  it("keeps the budget in every livery", () => {
    for (const m of [green, blue, grey]) expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
  });
});
