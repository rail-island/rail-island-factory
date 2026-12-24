// What makes the ICE T recognisable (docs/models/germany-trains.md, assets/db-ice-t/SOURCES.md): a short egg
// of a nose with a raised brow, a compact rounded windscreen, the red stripe running on past the cab without a
// gap, and the tall rounded coupler hatch outlined down both sides.
import { beforeAll, describe, expect, it } from "vitest";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { ICE_T, ICE_T_OBB } from "../generator/deIceT.ts";
import { COVER_SIDE, COVER_TOP, FRAME, HALF, JOIN, nosePoint, STRIPE, TOP } from "../generator/deIceTNose.ts";
import { DE_UNITS } from "../generator/deUnits.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const DESIGN = DE_UNITS.find((d) => d.id === "proc-vehicle-db-ice-t")!;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** The coupling plane ahead of the nose. */
const FRONT = 27.45 / 2;

describe("ICE T", () => {
  let end: LeafNode[];
  const car = (v: ParamValues): LeafNode[] => leaves(DESIGN.build(v).sourceTree("x", "x").root);
  const box = (re: RegExp, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => re.test(n.id) && n.material === mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car({ unit: "endCar" }); });

  it("has a short nose that is round in plan and rises steeply to its brow", () => {
    expect(HALF(0.3)).toBeLessThan(0.75);
    expect(HALF(1.3)).toBeLessThan(1.15);
    expect(TOP(1.1)).toBeGreaterThan(2.3);
    expect(TOP(2.5)).toBeGreaterThan(3.3);
    for (let d = 0.1; d < JOIN - 0.1; d += 0.1) {
      expect(TOP(d + 0.1)).toBeGreaterThanOrEqual(TOP(d) - 1e-9);
      expect(nosePoint(2, d + 0.1)[2]).toBeGreaterThanOrEqual(nosePoint(2, d)[2] - 1e-9);
    }
  });

  it("closes the windscreen in a compact oval without a corner", () => {
    const wide = Math.max(...FRAME.map((p) => p[0]));
    expect(2 * wide).toBeGreaterThan(1.8);
    expect(2 * wide).toBeLessThan(1.95);
    // no two neighbouring edges of the outline turn by more than a soft bend
    for (let i = 1; i + 1 < FRAME.length; i++) {
      const [a, b, c] = [FRAME[i - 1]!, FRAME[i]!, FRAME[i + 1]!];
      const turn = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
      expect(Math.min(turn, 2 * Math.PI - turn)).toBeLessThan(0.6);
    }
  });

  it("runs the red stripe from the lamps over the cab and its joint without a gap", () => {
    const nose = box(/nose\/skin/, end, "stripe");
    expect(nose.max[0]).toBeGreaterThan(FRONT - 1);
    expect(nose.min[0]).toBeCloseTo(FRONT - JOIN, 2);
    expect(STRIPE[1] - STRIPE[0]).toBeCloseTo(0.25, 2);
    // nothing is written into it on the nose
    expect(end.some((n) => /nose/.test(n.id) && n.material === "lettering")).toBe(false);
  });

  it("outlines the hatch across its head and down both sides", () => {
    const joint = box(/nose\/skin/, end, "coverJoint");
    expect(joint.max[1]! - joint.min[1]!).toBeGreaterThan(0.85);
    expect(joint.max[2]! - joint.min[2]!).toBeGreaterThan(1.4);
    expect(COVER_TOP[0]![1] - COVER_SIDE[COVER_SIDE.length - 1]![1]).toBeGreaterThan(0.8);
  });

  it("writes each livery's own number and mark", () => {
    expect(ICE_T.liveries.dbIce!.number).toBe("411 026-8");
    expect(ICE_T_OBB.liveries.obb!.number).toBe("4011 091-8");
    // the OBB's units wear no DB logo between the lamps
    expect(end.some((n) => /nose\/logo/.test(n.id))).toBe(true);
    expect(car({ unit: "endCar", livery: "obb" }).some((n) => /nose\/logo/.test(n.id))).toBe(false);
    const count = (l: string): number => DESIGN.build({ unit: "endCar", livery: l }).exteriorTriangleCount();
    expect(count("dbIce")).not.toBe(count("obb"));
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(ICE_T.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces, is as wide on both sides and stays within the budget", () => {
    for (const livery of ["dbIce", "obb"]) for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, ...[2, 3, 7].map((n) => ({ unit: "train", cars: String(n) }))] as ParamValues[]) {
      const p: ParamValues = { ...v, livery }, m = DESIGN.build(p), n = v.unit === "train" ? Number(v.cars) : 1, far = DESIGN.buildLod(p);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
      // the distant model once had a roof edge at infinity (no roof point near the crown)
      const lod = leaves(far.sourceTree("x", "x").root).flatMap((q) => [...(q.min ?? []), ...(q.max ?? [])]);
      expect(lod.length).toBeGreaterThan(0);
      expect(lod.every((x) => Number.isFinite(x))).toBe(true);
      const g = parseGlb(far.toGlb("far"));
      expect(collectTriangles(g.json, g.bin).every((t) => t.p.every((c) => c.every((x) => Number.isFinite(x))))).toBe(true);
      const all = leaves(m.sourceTree("x", "x").root).filter((q) => q.min && q.max);
      expect(Math.max(...all.map((q) => q.max![2]!)) + Math.min(...all.map((q) => q.min![2]!))).toBeCloseTo(0, 3);
    }
  });
});
