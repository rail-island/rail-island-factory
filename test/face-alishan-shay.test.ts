import { describe, expect, it } from "vitest";
import { ALISHAN_LOCOS, alishanShay, alishanShayLod, BOILER } from "../generator/alishanShay";
import { AXLE_Y, PINION, pinAt, RING, rodAt, ROD_L, RUN_TIMES, SHAFT_Z, THROW, TRUCKS, WHEEL_R } from "../generator/alishanShayGear";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb } from "../generator/glbPose";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";

// What the photographs of the Alishan Forest Railway's Shay No. 25 show (docs/models/recognisable-steam.md, "alishan-shay").

const model = alishanShay();
const glb = model.toGlb("alishan-shay");
type P = readonly number[];
const pointsOf = (g: Uint8Array): P[] => { const q = parseGlb(g); return collectTriangles(q.json, q.bin).flatMap((t) => t.p); };
const points = pointsOf(glb);
/** The bounds of a scope of the source tree by its path. */
const node = (path: string) => {
  let n: { children?: readonly unknown[]; min: number[]; max: number[] } = model.sourceTree("x", "x").root as never;
  for (const name of path.split("/")) n = (n.children as Array<typeof n & { name: string }>).find((c) => c.name === name)!;
  return n;
};
const clip = model.animations()[0]!;
const track = (name: string, path: string) => clip.tracks.find((t) => t.node === name && t.path === path)!.values;

describe("the Alishan Shay", () => {
  it("is one 9 m vehicle under its triangle cap, standing on the rails", () => {
    expect(ALISHAN_LOCOS.map((d) => d.id)).toEqual(["proc-vehicle-alishan-shay"]);
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    const at = (k: number) => points.map((p) => p[k]!);
    const span = (k: number) => at(k).reduce((a, v) => Math.max(a, v), -Infinity) - at(k).reduce((a, v) => Math.min(a, v), Infinity);
    expect(span(0)).toBeCloseTo(9.06, 1);
    expect(at(1).reduce((a, v) => Math.min(a, v), Infinity)).toBeCloseTo(0, 2);
    expect(alishanShayLod().triangleCount()).toBeLessThanOrEqual(200);
  });

  it("carries its boiler left of the middle and its machinery on the right only", () => {
    expect(BOILER.z).toBeLessThan(-0.15);
    expect(node("body/boiler/number plate").max[2]! + node("body/boiler/number plate").min[2]!).toBeCloseTo(2 * BOILER.z, 1);
    expect(node("body/engine").min[2]).toBeGreaterThan(0.35);
    expect(node("body/drive").min[2]).toBeGreaterThan(0.7);
    // three cylinders ahead of the cab's doorway
    const engine = node("body/engine") as unknown as { children: Array<{ name: string }> };
    expect(engine.children.filter((c) => c.name === "cylinder")).toHaveLength(3);
  });

  it("rides on two turning trucks of four small equal wheels", () => {
    const supports = model.rig!.supports!;
    expect(supports.map((s) => [s.node !== undefined, s.axles])).toEqual([[true, 2], [true, 2]]);
    expect(Math.abs(supports[0]!.x - supports[1]!.x)).toBeCloseTo(6.147, 2);
    for (const [a, b] of TRUCKS) expect(b - a).toBeCloseTo(1.27, 3);
    for (let k = 1; k <= 4; k++) expect(clip.tracks.some((t) => t.node === `wheelset-${k}`)).toBe(true);
  });

  it("stands its funnel chimney ahead of the cross drum and the two domes", () => {
    const [chimney, drum, domes] = ["chimney", "drum", "domes"].map((n) => node(`body/boiler mountings/${n}`));
    expect(chimney!.min[0]).toBeGreaterThan(domes!.max[0]!);
    expect(drum!.max[2]! - drum!.min[2]!).toBeGreaterThan(1.4);
    expect(chimney!.max[1]).toBeCloseTo(2.94, 2);
  });

  it("turns the wheels at the gear ratio and closes the loop after one turn of the crankshaft", () => {
    const n = RUN_TIMES.length - 1;
    expect(RUN_TIMES[n]! * 5).toBeCloseTo((PINION / RING) * 2 * Math.PI * WHEEL_R, 4);
    const w = track("wheelset-1", "rotation").slice(-4);
    expect(2 * Math.atan2(w[2]!, w[3]!)).toBeCloseTo((-2 * Math.PI * PINION) / RING, 5);
    // the shafts turn so that a pinion behind its axle rises with the wheel's rear
    expect(track("line-shaft-front", "rotation")[4]).toBeGreaterThan(0);
    expect(track("wheelset-1", "rotation")[6]).toBeLessThan(0);
    const key = (p: P, d: P = [0, 0, 0]) => p.map((v, i) => Math.round(v * 200) + d[i]!).join();
    const start = new Set(pointsOf(poseGlb(glb, 0)).map((p) => key(p)));
    const near = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((c) => [a, b, c])));
    expect(pointsOf(poseGlb(glb, n)).filter((p) => !near.some((d) => start.has(key(p, d))))).toHaveLength(0);
  });

  it("keeps every connecting rod on its crank pin", () => {
    for (let i = 0; i < 3; i++) for (const a of [0, 1, 2.5, 4]) {
      const [y, z] = pinAt(i, a), r = rodAt(i, a);
      expect(Math.hypot(y, z)).toBeCloseTo(THROW, 9);
      expect(r.y - ROD_L * Math.cos(r.swing)).toBeCloseTo(y, 9);
      expect(-ROD_L * Math.sin(r.swing)).toBeCloseTo(z, 9);
    }
    expect(AXLE_Y).toBeGreaterThan(THROW + 0.1);
    expect(SHAFT_Z).toBeGreaterThan(0.9);
  });

  it("neither flickers nor shows a hole, at rest and running", () => {
    for (const k of [0, 5, 13]) expect(findCoplanarOverlaps(poseGlb(glb, k)), `frame ${k}`).toEqual([]);
    const q = parseGlb(glb);
    const tris = collectTriangles(q.json, q.bin).map((t) => t.p);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.04)).toEqual([]);
  });
});
