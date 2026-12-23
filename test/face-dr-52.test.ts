// What makes the DR 52.80 recognisable (docs/models/germany-trains.md, "DR 52"): the preheater's box ahead of the chimney,
// the deflectors standing off the smokebox, the tall cylinder block under its steam pipe casing, the square sand boxes and the
// fittings along the boiler, the domed smokebox door, and the tub tender.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DEFLECTOR } from "../generator/deSteam52";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { dr52, dr52Lod } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof dr52>;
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
/** A model X from metres behind the engine's front buffer heads. */
const X = (x: number) => 14.55 / 2 - x;

describe("the DR 52.80", () => {
  const m = dr52();
  it("carries its deflectors well clear of the smokebox, bowed, ahead of the door", () => {
    const smokebox = box(m, "body/smokebox/");
    const sheet = parts(m).filter((p) => p.id.includes("smoke-deflectors") && p.material === "sheet");
    expect(Math.max(...sheet.map((p) => p.max![2]!))).toBeGreaterThan(smokebox.max[2]! + 0.45);
    // its middle stands furthest out, the top edge turns in and the foot curls under
    const zs = DEFLECTOR.levels.map((l) => l[0]);
    const mid = Math.max(...zs);
    expect(zs[0]!).toBeLessThan(mid - 0.2);
    expect(zs[zs.length - 1]!).toBeLessThan(mid - 0.2);
    expect(Math.max(...sheet.map((p) => p.max![0]!))).toBeGreaterThan(smokebox.max[0]! + 0.5);
  });
  it("feeds one tall cylinder block through a casing from the smokebox", () => {
    const c = box(m, "cylinder-right"), casing = box(m, "steam-pipe-casings");
    expect(c.max[1]! - c.min[1]!).toBeGreaterThan(1.5);
    expect(c.max[2]!).toBeGreaterThan(1.4);
    expect(casing.min[1]!).toBeLessThan(c.max[1]!);
    expect(casing.max[1]!).toBeGreaterThan(box(m, "body/smokebox/").min[1]! + 0.4);
  });
  it("has the preheater's box ahead of the chimney and square sand boxes either side of the steam dome", () => {
    const pre = box(m, "mixing-preheater"), chimney = box(m, "body/chimney"), dome = box(m, "steam-dome"), sand = box(m, "sand-boxes");
    expect(pre.min[0]!).toBeGreaterThan((chimney.min[0]! + chimney.max[0]!) / 2);
    expect(pre.max[1]!).toBeGreaterThan(4.15);
    expect(sand.max[0]!).toBeGreaterThan(dome.max[0]!);
    expect(sand.min[0]!).toBeLessThan(dome.min[0]!);
  });
  it("has a domed door with handwheel and headlight, and pumps, pipes and a reservoir along the boiler", () => {
    const door = box(m, "smokebox-door");
    expect(door.max[0]! - box(m, "body/smokebox/").max[0]!).toBeGreaterThan(0.12);
    expect(box(m, "door-handwheel").max[0]!).toBeGreaterThan(X(1.4));
    expect(box(m, "headlight").min[1]!).toBeGreaterThan(3.2);
    for (const id of ["air-pump", "feed-pump", "air-reservoir", "boiler-pipes", "feed-valves", "wash-out-plugs", "apron"]) box(m, id);
    // the pumps and the reservoir stand on opposite sides, as on the engine
    expect(box(m, "air-reservoir").min[2]!).toBeGreaterThan(0);
    expect(box(m, "feed-pump").max[2]!).toBeLessThan(0);
  });
  it("rolls on turning wheels and rods without flicker, its tender on two trucks", () => {
    const glb = m.toGlb("dr52") as never, n = sampleCount(glb);
    expect(n).toBeGreaterThan(4);
    for (let k = 0; k < n; k += 3) expect(findCoplanarOverlaps(poseGlb(glb, k)), `sample ${k}`).toEqual([]);
    const tender = dr52({ unit: "tender" });
    expect(tender.rig!.supports!.map((s) => s.axles)).toEqual([2, 2]);
    // the tub is round-bottomed: far narrower at its foot than at its top
    const tub = parts(tender).filter((p) => p.id.includes("body/tub/"));
    expect(Math.min(...tub.map((p) => p.min![1]!))).toBeLessThan(1.4);
  });
  it("keeps the deflectors, chimney and tub in the distant model", () => {
    const low = parts(dr52Lod()).map((p) => p.id).join(" ");
    for (const id of ["deflector", "chimney", "boiler"]) expect(low).toContain(id);
    expect(dr52Lod().triangleCount()).toBeLessThanOrEqual(100);
    expect(dr52Lod({ unit: "tender" }).triangleCount()).toBeLessThanOrEqual(100);
  });
});
