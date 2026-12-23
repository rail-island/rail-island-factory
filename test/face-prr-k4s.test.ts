// What makes the PRR K4s recognisable (docs/models/us-steam.md, "The K4s's shape"): the square-shouldered Belpaire
// firebox, the cylinder and valve in one upright block, the outside trailing truck, and 1361's postwar front end.
import { describe, expect, it } from "vitest";
import { FIREBOX_FRONT, FIREBOX_REAR } from "../generator/usK4s";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { prrK4s, prrK4sLod } from "../generator/usSteam";

type Model = ReturnType<typeof prrK4s>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const box = (m: Model, id: string) => {
  const ps = parts(m).filter((p) => p.id.includes(id));
  expect(ps.length, id).toBeGreaterThan(0);
  const of = (f: (...v: number[]) => number, k: "min" | "max") => [0, 1, 2].map((i) => f(...ps.map((p) => p[k]![i]!)));
  return { min: of(Math.min, "min"), max: of(Math.max, "max") };
};
/** The engine's source x (from the coupler face) of a model X. */
const x = (X: number) => 7.43 - X;

describe("the PRR K4s", () => {
  const m = prrK4s();
  it("has a flat-topped firebox whose shoulders stand well outside the round barrel", () => {
    // at 45 degrees up the barrel's corner is 0.8 m out and 3.87 m high
    const corner = FIREBOX_FRONT.filter((p) => p[0] > 0.9 && p[1] > 4.1);
    expect(corner.length).toBe(2);
    for (const p of corner) expect(Math.hypot(p[0], p[1] - 3.07)).toBeGreaterThan(1.135 + 0.25);
    // flat to 1 m either side of the centre, then a hard edge
    expect(FIREBOX_FRONT[0]![0]).toBeGreaterThan(1);
    // the crown and the joint's strap are painted apart from the sides, so that the box reads
    const box0 = parts(m).filter((p) => p.id.includes("belpaire-firebox"));
    for (const mat of ["crown", "hoop"]) expect(box0.some((p) => p.material === mat), mat).toBe(true);
    // it tapers down to the cab
    expect(FIREBOX_REAR[0]![1]).toBeLessThan(FIREBOX_FRONT[0]![1] - 0.1);
  });
  it("carries cylinder and piston valve in one upright block under the running board", () => {
    const c = box(m, "cylinder-right");
    expect(c.max[1]! - c.min[1]!).toBeGreaterThan(1.3);
    expect(c.max[2]!).toBeGreaterThan(1.5);
  });
  it("frames the trailing truck outside its wheels, from ahead of the axle box to the rear driver", () => {
    const f = parts(m).filter((p) => p.material === "truck" && x(p.max![0]!) > 10 && p.max![2]! > 1.1);
    expect(Math.min(...f.map((p) => x(p.max![0]!)))).toBeLessThan(10.6);
    expect(Math.max(...f.map((p) => x(p.min![0]!)))).toBeGreaterThan(12.9);
    expect(Math.max(...f.map((p) => p.max![1]!))).toBeGreaterThan(1.3);
  });
  it("has the postwar front end: headlight over the generator over the door, a solid pilot to the rail", () => {
    const lamp = box(m, "headlight"), gen = box(m, "turbo-generator"), door = box(m, "smokebox-door"), platform = box(m, "front-platform");
    expect(lamp.max[1]!).toBeGreaterThan(4.5);
    expect(gen.max[1]!).toBeLessThan(lamp.max[1]!);
    expect(gen.min[1]!).toBeGreaterThan((door.min[1]! + door.max[1]!) / 2);
    expect(platform.max[1]!).toBeLessThan((door.min[1]! + door.max[1]!) / 2);
    const pilot = parts(m).filter((p) => p.id.includes("front-pilot") && p.material === "pilot");
    expect(Math.min(...pilot.map((p) => p.min![1]!))).toBeLessThan(0.15);
    expect(Math.max(...pilot.map((p) => p.max![2]!))).toBeGreaterThan(1);
  });
  it("keeps the headlight, keystone and pilot in the distant model, and a tender on two four-wheel trucks", () => {
    const low = parts(prrK4sLod()).map((p) => p.id).join(" ");
    for (const id of ["headlight", "keystone", "pilot"]) expect(low).toContain(id);
    expect(prrK4s({ unit: "tender" }).rig!.supports!.map((s) => s.axles)).toEqual([2, 2]);
  });
  it("stays free of flicker as its rods turn", () => {
    const glb = m.toGlb("k4s") as never, n = sampleCount(glb);
    expect(n).toBeGreaterThan(4);
    for (let k = 0; k < n; k++) expect(findCoplanarOverlaps(poseGlb(glb, k)), `sample ${k}`).toEqual([]);
  });
});
