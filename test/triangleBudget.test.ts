// The street vehicles' full-detail budget by length (generator/triangleBudget.ts,
// docs/models/vehicles.md "Triangle budget"). Each family's suite holds its models to it.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { MeshBuilder } from "../generator/meshBuilder";
import { streetBudgetOf, streetTriangleBudget } from "../generator/triangleBudget";

describe("the street vehicles' triangle budget", () => {
  it("grows with the length and the joints, to the nearest 500", () => {
    expect(streetTriangleBudget(12)).toBe(12_000);
    expect(streetTriangleBudget(12.4)).toBe(12_000);
    expect(streetTriangleBudget(12.6)).toBe(12_500);
    expect(streetTriangleBudget(18, 1)).toBe(16_500);
    expect(streetTriangleBudget(25, 2)).toBe(21_500);
    expect(streetTriangleBudget(44, 6)).toBe(37_000);
  });

  it("gives a short vehicle 10,000 all the same", () => {
    expect(streetTriangleBudget(4.3)).toBe(10_000);
    expect(streetTriangleBudget(8)).toBe(10_000);
  });

  it("measures a built model: its bellows are joints, a semi-trailer's hitch only adds length", () => {
    const of = (id: string) => streetBudgetOf(DESIGNS.get(id)!.build());
    expect(of("proc-vehicle-mb-citaro")).toBe(12_000);
    expect(of("proc-vehicle-karosa-long")).toBe(16_500);
    expect(of("proc-vehicle-tatra-t3")).toBe(13_500);
    expect(of("proc-vehicle-tatra-kt8")).toBe(24_500);
    expect(of("proc-vehicle-american-truck")).toBe(17_500);
    expect(() => streetBudgetOf(new MeshBuilder({}))).toThrow(/empty/);
  });
});
