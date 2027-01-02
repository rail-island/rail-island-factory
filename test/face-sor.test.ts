// The SOR CN 12's and NS's own shapes (generator/sorBuses.ts, docs/models/recognisable-buses.md):
// what tells the two apart, their budgets, no overlapping faces and no hole into the body.

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { cn12Spec, cn85Spec, WORLD_BUS_SPECS_2 } from "../generator/worldBuses2";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const load = (id: string, params: Record<string, string>) => {
  const built = DESIGNS.get(id)!.build(params);
  const glb = toGlb(id, built);
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  const at = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p as V3[]);
  const all = tris.flatMap((t) => t.p as V3[]);
  return { exterior: built.exteriorTriangleCount(), budget: streetBudgetOf(built), glb, tris, at, nose: Math.max(...at("plate").map((p) => p[0])), all };
};
const top = (p: V3[]) => Math.max(...p.map((v) => v[1]));
const low = (p: V3[]) => Math.min(...p.map((v) => v[1]));

describe("SOR faces", () => {
  const cn = load("proc-vehicle-sor-cn12", {});
  const bn = load("proc-vehicle-sor-cn12", { version: "bn", fuel: "cng", livery: "transdev" });
  const midi = load("proc-vehicle-sor-cn85", {});
  const ns = load("proc-vehicle-sor-ns", {});
  const long = load("proc-vehicle-sor-ns", { length: "18", fuel: "cng", livery: "dpb" });

  it("raises the CN 12's roof and windows over the rear", () => {
    const roof = (x0: number, x1: number) => top(cn.at("body").filter((p) => p[0] >= x0 && p[0] <= x1));
    expect(roof(cn.nose - 9, cn.nose - 7)).toBeGreaterThan(3.05);
    expect(roof(cn.nose - 5.5, cn.nose - 3.5)).toBeLessThan(2.95);
    const sill = (x0: number, x1: number) => low(cn.at("glass").filter((p) => p[2] < -1.2 && p[0] >= x0 && p[0] <= x1));
    expect(sill(cn.nose - 11, cn.nose - 8)).toBeGreaterThan(sill(cn.nose - 5.5, cn.nose - 3) + 0.08);
  });

  it("states the published power, weight and wheelbase", () => {
    const game = (id: string) => WORLD_BUS_SPECS_2.find((d) => d.id === id)!.game;
    expect(game("veh-sor-cn12")).toMatchObject({ weight: 9.7, power: 194 });
    expect(game("veh-sor-ns")).toMatchObject({ power: 210, variants: expect.arrayContaining([expect.objectContaining({ params: { fuel: "cng" }, power: 213 })]) });
    const [front, rear] = cn12Spec().axles;
    expect(rear!.at - front!.at).toBeCloseTo(6.18, 3);
  });

  it("is the published size, on the CNG and city versions' own figures", () => {
    for (const version of ["cn", "bn"]) {
      expect(cn12Spec({ version })).toMatchObject({ length: 11.79, width: 2.525 });
      expect(cn12Spec({ version, length: "123" }).length).toBeCloseTo(12.27, 3);
      const [front, rear] = cn12Spec({ version, length: "123" }).axles;
      expect(rear!.at - front!.at).toBeCloseTo(6.66, 3);
    }
    const variants = WORLD_BUS_SPECS_2.find((d) => d.id === "veh-sor-cn12")!.game.variants;
    expect(variants).toContainEqual({ params: { version: "bn" }, weight: 8.8 });
    expect(variants).toContainEqual({ params: { version: "bn", fuel: "cng" }, weight: 9.6, power: 213 });
  });

  it("builds the CN 8.5 on the maker's plan with the CN 12's step in the roof", () => {
    const s = cn85Spec();
    expect(s).toMatchObject({ length: 8.4, width: 2.525 });
    expect(s.axles[1]!.at - s.axles[0]!.at).toBeCloseTo(3.6, 3);
    const roof = (x0: number, x1: number) => top(midi.at("body").filter((p) => p[0] >= x0 && p[0] <= x1));
    expect(roof(midi.nose - 8.1, midi.nose - 4.7)).toBeGreaterThan(3.05);
    expect(roof(midi.nose - 3.5, midi.nose - 2.5)).toBeLessThan(2.95);
  });

  it("paints the IDOL signs on both sides of the CN 8.5, and not on Arriva's", () => {
    const signs = midi.at("sign");
    for (const side of [-1, 1]) expect(signs.filter((p) => p[2] * side > 1.2).length).toBeGreaterThan(0);
    expect(load("proc-vehicle-sor-cn85", { livery: "arriva" }).at("sign")).toHaveLength(0);
    expect(cn.at("sign")).toHaveLength(0);
  });

  it("rakes the CN 12's windscreen, not the NS's", () => {
    const lean = (b: typeof cn, y0: number, y1: number) => {
      const glass = b.at("glass").filter((p) => p[0] > b.nose - 1 && Math.abs(p[2]) < 0.5);
      const x = (lo: number, hi: number) => Math.max(...glass.filter((p) => p[1] > lo && p[1] < hi).map((p) => p[0]));
      return x(y0 - 0.12, y0 + 0.12) - x(y1 - 0.12, y1 + 0.12);
    };
    expect(lean(cn, 1.35, 2.5)).toBeGreaterThan(0.35);
    expect(lean(ns, 1.25, 2.35)).toBeLessThan(0.2);
  });

  it("puts the V and the hoop on the NS alone", () => {
    expect(ns.at("vee").length).toBeGreaterThan(0);
    expect(low(ns.at("vee"))).toBeLessThan(0.7);
    expect(top(ns.at("smile"))).toBeGreaterThan(3.15);
    expect(cn.at("vee")).toHaveLength(0);
    expect(cn.at("hood").length).toBeGreaterThan(0);
  });

  it.each([["CN 12", cn], ["BNC 12", bn], ["CN 8.5", midi], ["NS 12", ns], ["NSG 18", long]] as Array<[string, typeof cn]>)("keeps the %s closed, in budget and free of overlaps", (_, b) => {
    expect(b.exterior).toBeLessThanOrEqual(b.budget);
    expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    const tris = b.tris.map((t): Tri => t.p as Tri);
    for (const d of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as V3[]) expect(insideSeen(tris, d, 0.05), d.join()).toEqual([]);
  });
});
