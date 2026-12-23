// What makes the UP Big Boy recognisable (docs/models/us-steam.md, "The Big Boy's shape"): black cylinder castings
// reaching the running board on both engines, the sloping slotted pilot under a stepped deck, the smokebox standing
// back over the front cylinders, the pipes and motion along the side, and the centipede tender.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { upBigBoy, upBigBoyLod } from "../generator/usSteam";
import { BIG_BOY_CYLINDER, BIG_BOY_SMOKEBOX, bigBoyUnit } from "../generator/upBigBoy";
import { BIG_BOY_PALETTE } from "../generator/upBigBoyParts";

type Model = ReturnType<typeof upBigBoy>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const box = (ps: LeafNode[]) => {
  expect(ps.length).toBeGreaterThan(0);
  const of = (f: (...v: number[]) => number, k: "min" | "max") => [0, 1, 2].map((i) => f(...ps.map((p) => p[k]![i]!)));
  return { min: of(Math.min, "min"), max: of(Math.max, "max") };
};
const luma = (mat: string): number => {
  const c = parseInt(BIG_BOY_PALETTE[mat]!.color!.slice(1), 16);
  return 0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
};
/** The engine's source x (from the pilot's toe) of a model X. */
const x = (X: number) => 13 - X;

describe("the UP Big Boy", () => {
  const m = upBigBoy();
  const all = parts(m);
  const named = (id: string) => all.filter((p) => p.id.includes(id));

  it("carries cylinder and valve in one black casting under the running board, on both engines", () => {
    for (const end of ["front", "rear"]) for (const side of ["right", "left"]) {
      const block = named(`cylinder-${side}-${end}`).filter((p) => p.material === "casting");
      const b = box(block);
      expect(b.max[1]! - b.min[1]!).toBeGreaterThan(1.35);
      expect(Math.max(b.max[2]!, -b.min[2]!)).toBeGreaterThan(1.6);
      // about 53 in long, or it would stand in the lead truck's wheels
      expect(b.max[0]! - b.min[0]!).toBeGreaterThan(1.25);
    }
    for (const mat of ["casting", "cover", "band", "tyre", "wheel"]) expect(luma(mat), mat).toBeLessThan(80);
  });
  it("stands every axle where the 1941 elevation has it, the cylinders between the lead truck's wheels", () => {
    const wheels = bigBoyUnit("locomotive").gear.wheels.map((w) => w.x / 0.0254);
    // inches from the pilot's toe: lead truck, two driver groups of 18 ft 3 in, trailing truck
    [82.5, 170.5, 225, 298, 371, 444, 573, 646, 719, 792, 888, 952].forEach((at, i) => expect(wheels[i]!, `axle ${i + 1}`).toBeCloseTo(at, 0));
    expect(wheels[11]! - wheels[0]!).toBeCloseTo(869.5, 0);
    const tender = bigBoyUnit("tender").gear.wheels.map((w) => w.x / 0.0254);
    // 86 in truck, 66 in to the bed, 60 in apart; the published 117 ft 7 in from the engine's first axle to the last
    [86, 66, 60, 60, 60, 60].forEach((gap, i) => expect(tender[i + 1]! - tender[i]!, `tender gap ${i + 1}`).toBeCloseTo(gap, 0));
    expect(26 / 0.0254 + tender[6]! - wheels[0]!).toBeCloseTo(1411, 0);
    for (const unit of ["locomotive", "tender"]) {
      const w = bigBoyUnit(unit).gear.wheels;
      for (let i = 0; i + 1 < w.length; i++) expect(w[i + 1]!.x - w[i]!.x, `${unit} wheels ${i + 1} and ${i + 2}`).toBeGreaterThan((w[i]!.d + w[i + 1]!.d) / 2 + 0.05);
    }
    // the casting with its front flange: a little ahead of the drawn centre line
    const cylinder = (end: string) => box(named(`cylinder-right-${end}`).filter((p) => p.material === "casting"));
    const centre = (end: string) => x((cylinder(end).min[0]! + cylinder(end).max[0]!) / 2) / 0.0254;
    expect(Math.abs(centre("front") - 126.5)).toBeLessThan(3);
    expect(Math.abs(centre("rear") - 512)).toBeLessThan(3);
  });
  it("slopes its pilot back from a toe at the rail, the beam, the pump shield and the decks stepping up behind", () => {
    const pilot = named("front-pilot").filter((p) => p.material === "casting");
    const toe = box(pilot);
    expect(x(toe.max[0]!)).toBeLessThan(0.02);
    expect(toe.min[1]!).toBeLessThan(0.15);
    const beam = box(named("pilot-beam").filter((p) => p.material === "casting"));
    expect(x(beam.max[0]!)).toBeGreaterThan(0.25);
    const shield = box(named("air-pump-shield").filter((p) => p.material === "casting"));
    expect(x(shield.max[0]!)).toBeGreaterThan(0.95);
    expect(shield.min[1]!).toBeGreaterThan(1.5);
    expect(shield.max[1]!).toBeGreaterThan(2.55);
    // the smokebox stands well back over the front cylinders
    expect(BIG_BOY_SMOKEBOX[0]).toBeGreaterThan(BIG_BOY_CYLINDER.x0 + 0.5);
  });
  it("has steam pipes, reservoirs and pumps outside the wheels on both sides", () => {
    for (const id of ["steam-pipes", "reservoirs", "air-pumps", "firebox"]) {
      const b = box(named(id));
      expect(b.max[2]!, id).toBeGreaterThan(0.95);
      expect(b.min[2]!, id).toBeLessThan(-0.95);
    }
    for (const id of ["bell", "number-boards", "headlight", "shield-emblem", "stack-casing"]) expect(named(id).length, id).toBeGreaterThan(0);
  });
  it("pulls a tender with a bright bearing cap at each of its fourteen wheels, the name reading forward on both sides", () => {
    const t = upBigBoy({ unit: "tender" });
    expect(t.rig!.supports!.map((s) => s.axles)).toEqual([5, 2]);
    const tp = parts(t);
    const caps = box(tp.filter((p) => p.material === "bearing"));
    expect(caps.max[2]!).toBeGreaterThan(1.15);
    expect(caps.min[2]!).toBeLessThan(-1.15);
    const text = box(tp.filter((p) => p.id.includes("lettering")));
    expect(text.max[0]! - text.min[0]!).toBeGreaterThan(3.9);
    expect(text.max[1]! - text.min[1]!).toBeGreaterThan(0.36);
  });
  it("keeps the shield, pilot, cylinders and stack casing in the distant model", () => {
    const low = parts(upBigBoyLod()).map((p) => p.id).join(" ");
    for (const id of ["air-pump-shield", "pilot", "cylinders", "stack-casing"]) expect(low).toContain(id);
  });
  it("stays free of flicker as its rods turn", () => {
    const glb = m.toGlb("big-boy") as never, n = sampleCount(glb);
    expect(n).toBeGreaterThan(4);
    for (let k = 0; k < n; k++) expect(findCoplanarOverlaps(poseGlb(glb, k)), `sample ${k}`).toEqual([]);
  });
});
