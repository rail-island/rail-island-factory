// What makes the UP FEF-3 recognisable (docs/models/us-steam.md, "The FEF-3's shape"): the tall smoke deflectors with their
// sweeping foot, the clamped smokebox door over the pump casing, the polished covers and white tyres, the centipede tender.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { US_STEAM, upFef3, upFef3Lod } from "../generator/usSteam";
import { fef3Unit } from "../generator/upFef3";
import { FEF3_LIVERIES } from "../generator/upFef3Liveries";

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
  it("keeps the distant deflectors' lining out of their paint's plane, and 838's stripes along the boiler", () => {
    const low = parts(upFef3Lod({ livery: "yellow838" }));
    const wing = (mt: string) => box(low.filter((p) => p.id.includes("smoke-deflectors") && p.material === mt)).max[2]!;
    expect(wing("paint") - wing("black")).toBeGreaterThan(0.02);
    expect(box(low.filter((p) => p.id.includes("livery") && p.material === "sun")).min[1]!).toBeGreaterThan(3);
  });
  it("sets UNION PACIFIC behind the middle of the same tender the Big Boy pulls", () => {
    const text = box(parts(upFef3({ unit: "tender" })).filter((p) => p.id.includes("lettering")));
    const at = 14.47 / 2 - (text.min[0]! + text.max[0]!) / 2;
    const big = 14.47 / 2;
    expect(at).toBeGreaterThan(big + 1);
  });
  it("wears its liveries: the boards and every stripe a material of the palette, the black engines on one tender", () => {
    expect(Object.values(FEF3_LIVERIES).map((l) => l.number)).toEqual(["844", "8444", "837", "839", "844", "8444", "843", "842", "838"]);
    const bytes = (livery: string) => Buffer.from(upFef3({ unit: "tender", livery }).toGlb("t")).toString("base64");
    const plain = bytes("black844");
    for (const [livery, l] of Object.entries(FEF3_LIVERIES)) {
      expect(l.boards.replace(/[^0-9]/g, ""), livery).toBe(l.number);
      for (const q of [...(l.cab ?? []), ...(l.deflector ?? []), ...(l.deflectorLines ?? []), ...(l.jacket ?? [])]) expect(l.palette[q[2]], `${livery} ${q[2]}`).toBeDefined();
      for (const q of l.tender?.stripes ?? []) expect(l.tender!.palette[q[2]], `${livery} tender ${q[2]}`).toBeDefined();
      expect(bytes(livery) === plain, livery).toBe(livery.startsWith("black"));
    }
    expect(bytes("grey8444")).toBe(bytes("grey844"));
  });
  it("weighs and pulls as a tender in every livery", () => {
    const game = US_STEAM.find((d) => d.id === "proc-vehicle-up-fef-3")!.game!;
    for (const livery of Object.keys(FEF3_LIVERIES).slice(1)) {
      const v = game.variants!.find((q) => q.params.unit === "tender" && q.params.livery === livery);
      expect(v, livery).toMatchObject({ weight: 191, power: 0 });
    }
    expect(game.variants![0]).toEqual({ params: { unit: "tender" }, weight: 191, power: 0 });
  });
  it("keeps a livery's stripes on the deflector, inside its plate", () => {
    const d = box(parts(upFef3({ livery: "yellow838" })).filter((p) => p.id.includes("smoke-deflectors") && ["sun", "panelRed"].includes(p.material)));
    expect(x(d.max[0]!)).toBeGreaterThan(0.85);
    expect(x(d.min[0]!)).toBeLessThan(6.88);
    expect(d.min[1]!).toBeGreaterThan(1.0);
    expect(d.max[2]!).toBeLessThan(1.65);
  });
  it("stays free of flicker as its rods turn", () => {
    const glb = m.toGlb("fef-3") as never, n = sampleCount(glb);
    expect(n).toBeGreaterThan(4);
    for (let k = 0; k < n; k++) expect(findCoplanarOverlaps(poseGlb(glb, k)), `sample ${k}`).toEqual([]);
  });
});
