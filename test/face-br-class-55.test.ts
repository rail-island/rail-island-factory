// What makes the Class 55 Deltic recognisable (docs/models/recognisable-locos.md, br-class-55): the big
// rounded nose as wide as the body, its headcode box by livery, the two-pane windscreen, the point-symmetric
// sides with their nose louvre and windows, the four roof fans, and the published running gear dimensions.

import { describe, expect, it } from "vitest";
import { UK_LOCOS } from "../generator/ukLocos";
import type { MeshBuilder } from "../generator/meshBuilder";

const design = UK_LOCOS.find((d) => d.id === "proc-vehicle-br-class-55")!;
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

const green = design.build({ livery: "twoToneGreen" }), blue = design.build({ livery: "brBlue" });

describe("Class 55 nose", () => {
  it("is high, bulky and as wide as the body, rolled over at the top, at both ends", () => {
    for (const e of [-1, 1]) {
      const end = points(blue, "yellow").filter(([x, y]) => x * e > 9.7 && y > 1.4);
      // the crown stands well over 3 m, only 0.7 m under the roof
      expect(hi(end, 1)).toBeGreaterThan(3.15);
      expect(hi(end, 1)).toBeLessThan(3.35);
      expect(hi(end, 2)).toBeGreaterThan(1.28);
      expect(lo(end, 2)).toBeLessThan(-1.28);
      // bowed in plan: the corner stands back from the centre
      const front = (z0: number, z1: number) => Math.max(...end.filter(([, y, z]) => y > 1.7 && y < 2.2 && Math.abs(z) > z0 && Math.abs(z) < z1).map(([x]) => x * e));
      expect(front(1.2, 1.4)).toBeLessThan(front(0, 0.6) - 0.2);
    }
  });

  it("opens the skirt between the buffers and carries it down round them", () => {
    const skirt = points(blue, "yellow").filter(([x, y]) => x > 10.05 && y < 1.25);
    expect(lo(skirt, 1)).toBeLessThan(0.95);
    expect(skirt.filter(([, , z]) => Math.abs(z) < 0.55)).toHaveLength(0);
  });

  it("shows the four-character headcode on green and two marker lamps on blue", () => {
    const blind = points(green, "white").filter(([x, y]) => x > 10.2 && y > 2.25 && y < 2.7);
    expect(blind.length).toBeGreaterThan(0);
    expect(hi(blind, 2) - lo(blind, 2)).toBeGreaterThan(0.75);
    const lamps = (m: MeshBuilder, s: number) => points(m, "lampHead").filter(([x, y, z]) => x > 10 && y > 2.2 && z * s > 0);
    for (const s of [-1, 1]) {
      expect(lamps(green, s)).toHaveLength(0);
      expect(Math.abs(lo(lamps(blue, s), 2) + hi(lamps(blue, s), 2)) / 2).toBeCloseTo(0.44, 2);
    }
  });

  it("keeps the nose's top green on the green locomotive: only a small panel is yellow", () => {
    expect(hi(points(green, "yellow").filter(([x]) => x < 10.1), 1)).toBeLessThan(2.8);
    expect(hi(points(green, "yellow").filter(([x, y]) => x > 9.9 && y > 1.7), 2)).toBeLessThan(0.9);
    const top = points(green, "body").filter(([x, y]) => x > 8.6 && y > 3.1);
    expect(top.length).toBeGreaterThan(0);
    for (const mat of ["cream", "roofPaint"]) expect(points(green, mat).filter(([x, y]) => x > 8.7 && y > 2.6), mat).toHaveLength(0);
  });
});

describe("Class 55 cab and sides", () => {
  it("has two windscreen panes with one pillar between them", () => {
    for (const m of [green, blue]) {
      const screen = points(m, "glass").filter(([x, y]) => x > 7.95 && y > 3.2 && Math.max(0, x) < 8.6).filter(([, , z]) => Math.abs(z) < 1.06);
      expect(screen.length).toBeGreaterThan(0);
      expect(screen.filter(([, , z]) => Math.abs(z) < 0.06)).toHaveLength(0);
      for (const s of [-1, 1]) {
        const pane = screen.filter(([, , z]) => z * s > 0);
        expect(Math.min(...pane.map(([, , z]) => Math.abs(z)))).toBeLessThan(0.12);
        expect(Math.max(...pane.map(([, , z]) => Math.abs(z)))).toBeGreaterThan(1.0);
      }
    }
  });

  it("is point symmetric: the tall nose louvre at the reader's left on both sides", () => {
    for (const s of [-1, 1]) {
      const slats = points(green, "noseSlat").filter(([, , z]) => z * s > 0).map(([x]) => x * s);
      expect(Math.min(...slats)).toBeLessThan(-9.5);
      expect(Math.max(...slats)).toBeLessThan(-8.3);
    }
  });

  it("has three engine room windows either side of the middle, on both sides", () => {
    for (const s of [-1, 1]) {
      const bars = new Set(points(green, "winBar").filter(([, , z]) => z * s > 0).map(([x]) => Math.round(x * 2) / 2));
      expect([...bars].sort((a, b) => a - b)).toEqual([-5, -3.5, -2, 2, 3.5, 5]);
    }
  });

  it("numbers 55 019 once a side, at the reader's left, and D9009 under both cabs", () => {
    for (const s of [-1, 1]) {
      const digits = (m: MeshBuilder, y0: number, y1: number, u: number) => points(m, "white").filter(([x, y, z]) => z * s > 1.2 && y > y0 && y < y1 && Math.abs(x * s - u) < 0.4);
      expect(digits(blue, 1.87, 2.02, -4.99).length).toBeGreaterThan(0);
      expect(digits(blue, 1.87, 2.02, 4.99)).toHaveLength(0);
      for (const u of [-7.485, 7.485]) expect(digits(green, 2.09, 2.23, u).length).toBeGreaterThan(0);
    }
  });

  it("has two radiator fans over each of the two engine rooms", () => {
    const at = points(blue, "fanRed").map(([x]) => x);
    for (const c of [-4.4, -2.47, 2.47, 4.4]) expect(at.filter((x) => Math.abs(x - c) < 0.4).length, String(c)).toBeGreaterThan(0);
    expect(at.every((x) => [-4.4, -2.47, 2.47, 4.4].some((c) => Math.abs(x - c) < 0.4))).toBe(true);
  });

  it("stands at the published length on Co bogies 13.72 m apart", () => {
    const all = ["buffer", "bufferWorn"].flatMap((k) => points(green, k));
    expect(hi(all, 0) - lo(all, 0)).toBeCloseTo(21.184, 2);
    const wheels = points(green, "tyre");
    // the outer axles: the pivots' distance and one bogie's wheelbase
    expect(hi(wheels, 0) - lo(wheels, 0) - 1.143).toBeCloseTo(13.716 + 4.114, 1);
    expect(hi(wheels, 1)).toBeCloseTo(1.13, 1);
  });

  it("reaches equally far on both sides, inside the loading gauge", () => {
    for (const m of [green, blue]) {
      const all = [...(m as unknown as { groups: Map<string, unknown> }).groups.keys()].flatMap((k) => points(m, k));
      expect(hi(all, 2)).toBeCloseTo(-lo(all, 2), 5);
      expect(hi(all, 2) - lo(all, 2)).toBeLessThanOrEqual(2.82);
      expect(hi(all, 1)).toBeLessThanOrEqual(4.0);
    }
  });

  it("keeps the budgets in every livery", () => {
    for (const m of [green, blue]) expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
    for (const livery of ["twoToneGreen", "brBlue"]) expect(design.buildLod!({ livery }).triangleCount()).toBeLessThanOrEqual(100);
  });
});
