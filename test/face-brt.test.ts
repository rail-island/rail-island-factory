// The Exqui.City's and the Curitiba bi-articulated bus's own shapes (generator/exquiCity.ts,
// generator/biarticulado.ts, docs/models/recognisable-buses.md): what tells each apart, its doors,
// the covers that turn with the front wheels, budgets, no overlapping faces and no hole into the body.

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { exquiCitySpec } from "../generator/worldBuses";
import { biarticuladoSpec } from "../generator/worldBuses4";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const load = (id: string) => {
  const built = DESIGNS.get(id)!.build({});
  const glb = toGlb(id, built);
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  const at = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p as V3[]);
  return { exterior: built.exteriorTriangleCount(), budget: streetBudgetOf(built), glb, tris, at };
};
const max = (p: V3[], k: number) => Math.max(...p.map((v) => v[k]!));
const min = (p: V3[], k: number) => Math.min(...p.map((v) => v[k]!));

describe("BRT bus faces", () => {
  const exqui = load("proc-vehicle-van-hool-exquicity");
  const biart = load("proc-vehicle-curitiba-biarticulado");

  it("rakes the Exqui.City's nose, not the biarticulado's", () => {
    const rake = (b: typeof exqui, mat: string) => {
      const p = b.at(mat).filter((v) => Math.abs(v[2]) < 0.5);
      const front = p.filter((v) => v[0] > max(p, 0) - 2.5);
      return max(front, 0) - max(front.filter((v) => v[1] > 2.6), 0);
    };
    expect(rake(exqui, "glass")).toBeGreaterThan(0.5);
    expect(rake(biart, "glass")).toBeLessThan(0.3);
  });

  it("runs the Exqui.City's silver line down both ends", () => {
    const silver = exqui.at("silver");
    expect(min(silver.filter((v) => v[0] > 18.2), 1)).toBeLessThan(0.3);
    expect(min(silver.filter((v) => v[0] < 0.3), 1)).toBeLessThan(0.3);
  });

  it("has three doors behind the front axle and five over the platform", () => {
    const e = exquiCitySpec();
    expect(e.doors).toHaveLength(3);
    expect(Math.min(...e.doors.map((d) => d[0]))).toBeGreaterThan(e.axles[0]!.at);
    const b = biarticuladoSpec();
    expect(b.doors).toHaveLength(5);
    expect(b.door.bottom).toBeGreaterThan(0.9);
  });

  it("covers the Exqui.City's steered wheels in the wheels' own parts", () => {
    const tree = (n: { name?: string; material?: string; children?: unknown[] }, under = ""): string[] =>
      n.children ? n.children.flatMap((c) => tree(c as typeof n, `${under}/${n.name}`)) : [`${under}:${n.material}`];
    const leaves = tree((DESIGNS.get("proc-vehicle-van-hool-exquicity")!.build({}) as unknown as { root: object }).root);
    for (const s of ["left", "right"]) expect(leaves.some((l) => l.includes(`wheel-front-${s}/cover`) && l.endsWith(":body")), s).toBe(true);
  });

  it.each([["Exqui.City", exqui], ["biarticulado", biart]] as Array<[string, typeof exqui]>)("keeps the %s closed, in budget and free of overlaps", (_, b) => {
    expect(b.exterior).toBeLessThanOrEqual(b.budget);
    expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    const tris = b.tris.map((t): Tri => t.p as Tri);
    for (const d of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as V3[]) expect(insideSeen(tris, d, 0.05), d.join()).toEqual([]);
  });
});
