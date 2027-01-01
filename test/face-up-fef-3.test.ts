// What makes the UP FEF-3 recognisable (docs/models/us-steam.md, "The FEF-3's shape"): the tall smoke deflectors with their
// sweeping foot, the clamped smokebox door over the pump casing, the polished covers and white tyres, the centipede tender.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { upFef3, upFef3Lod } from "../generator/usSteam";
import { fef3Unit } from "../generator/upFef3";

type Model = ReturnType<typeof upFef3>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const box = (ps: LeafNode[]) => {
  expect(ps.length).toBeGreaterThan(0);
  const of = (f: (...v: number[]) => number, k: "min" | "max") => [0, 1, 2].map((i) => f(...ps.map((p) => p[k]![i]!)));
  return { min: of(Math.min, "min"), max: of(Math.max, "max") };
};
/** Source x (from the pilot's toe) of a model X. */
const x = (X: number) => 19.84 / 2 - X;

describe("the UP FEF-3", () => {
  const m = upFef3();
  const all = parts(m);
  const named = (id: string) => all.filter((p) => p.id.includes(id));

  it("stands on its published wheelbases, with and without the tender", () => {
    const w = fef3Unit("locomotive").gear.wheels;
    const t = fef3Unit("tender").gear.wheels;
    expect(w[5]!.x - w[2]!.x).toBeCloseTo(6.706, 2); // 22 ft
    expect(w[7]!.x - w[0]!.x).toBeCloseTo(15.49, 2); // 50 ft 10 in
    expect(19.84 + t.at(-1)!.x - w[0]!.x).toBeCloseTo(29.997, 1); // 98 ft 5 in
    for (let i = 0; i + 1 < w.length; i++) expect(w[i + 1]!.x - w[i]!.x).toBeGreaterThan((w[i]!.d + w[i + 1]!.d) / 2 + 0.05);
  });
  it("flanks the smokebox with tall deflectors whose foot reaches down ahead of the cylinders", () => {
    const d = box(named("smoke-deflectors").filter((p) => p.material === "paint"));
    expect(d.max[1]!).toBeCloseTo(4.28, 2);
    expect(d.min[1]!).toBeLessThan(1.1);
    expect(d.max[2]!).toBeCloseTo(1.6, 2);
    expect(d.min[2]!).toBeCloseTo(-1.6, 2);
    expect(d.max[0]! - d.min[0]!).toBeGreaterThan(5.9);
    const cover = box(all.filter((p) => p.material === "polished" && p.id.includes("cylinder")));
    expect(x(cover.max[0]!)).toBeGreaterThan(x(d.max[0]!) + 1);
  });
  it("carries lamp, shield, bell and number boards on the smokebox front, above the pump casing", () => {
    for (const id of ["headlight", "shield-emblem", "bell", "number-boards", "marker-lamps"]) expect(box(named(id)).min[1]!, id).toBeGreaterThan(2.7);
    expect(box(named("pump-casing").filter((p) => p.material === "casting")).max[1]!).toBeLessThan(2.8);
  });
  it("keeps the deflectors, pump casing, pilot and cylinders in the distant model", () => {
    const low = parts(upFef3Lod()).map((p) => p.id).join(" ");
    for (const id of ["smoke-deflectors", "pump-casing", "pilot", "cylinders", "stack-casing"]) expect(low).toContain(id);
  });
  it("sets UNION PACIFIC behind the middle of the same tender the Big Boy pulls", () => {
    const text = box(parts(upFef3({ unit: "tender" })).filter((p) => p.id.includes("lettering")));
    const at = 14.47 / 2 - (text.min[0]! + text.max[0]!) / 2;
    const big = 14.47 / 2;
    expect(at).toBeGreaterThan(big + 1);
  });
  it("stays free of flicker as its rods turn", () => {
    const glb = m.toGlb("fef-3") as never, n = sampleCount(glb);
    expect(n).toBeGreaterThan(4);
    for (let k = 0; k < n; k++) expect(findCoplanarOverlaps(poseGlb(glb, k)), `sample ${k}`).toEqual([]);
  });
});
