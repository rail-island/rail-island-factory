// What makes the DRG 01 recognisable: 01 118's domed smokebox door with its handwheel, the Wagner
// deflectors with their tops bent in, red wheels under a full Heusinger gear, and the T 32 tender's
// cut rear corners with their hatches, each held where the photographs in assets/drg-01 show it.
import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { drg01, drg01Lod } from "../generator/worldSteamLocos";
import { insideSeen } from "./collision";

type Model = ReturnType<typeof drg01>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const tris = (m: Model) => { const { json, bin } = parseGlb(m.toGlb("drg01") as never); return collectTriangles(json, bin); };
const engine = drg01({ unit: "locomotive" });
const tender = drg01({ unit: "tender" });
const box = (m: Model, name: string) => {
  const ps = parts(m).filter((p) => p.id.includes(name));
  expect(ps.length, name).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...ps.map((p) => p.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...ps.map((p) => p.max![i]!))), ps };
};

describe("the DRG 01's front", () => {
  it("has a black door domed ahead of its rim, no pale ring round it, and a handwheel at its centre", () => {
    const door = tris(engine).filter((t) => t.material === "door").flatMap((t) => t.p);
    const front = Math.max(...door.map((p) => p[0]!));
    const rim = door.filter((p) => Math.hypot(p[1]! - 3.1, p[2]!) > 0.86 && Math.hypot(p[1]! - 3.1, p[2]!) < 0.9);
    expect(front - Math.min(...rim.map((p) => p[0]!))).toBeGreaterThan(0.1);
    const wheel = box(engine, "smokebox-door/tube").ps[0]!;
    expect((wheel.min![1]! + wheel.max![1]!) / 2).toBeCloseTo(3.1, 1);
    expect((wheel.min![2]! + wheel.max![2]!) / 2).toBeCloseTo(0, 2);
    expect(wheel.max![0]!).toBeGreaterThan(front);
  });
  it("has the deflectors upright below and bent in at the top, reaching down to the beam", () => {
    const plate = tris(engine).filter((t) => t.material === "sheet").flatMap((t) => t.p).filter((p) => p[2]! > 1.2);
    const out = (y0: number, y1: number) => Math.max(...plate.filter((p) => p[1]! >= y0 && p[1]! <= y1 && p[0]! < 6.8 && p[0]! > 3.2).map((p) => p[2]!));
    expect(out(2.1, 2.9)).toBeGreaterThan(1.44);
    expect(out(3.6, 3.7)).toBeLessThan(1.26);
    expect(Math.min(...plate.filter((p) => p[2]! > 1.4 && p[0]! > 6.5).map((p) => p[1]!))).toBeLessThan(1.35);
  });
});

describe("the DRG 01's motion", () => {
  it("paints tyres and spokes red and hangs the link from a red carrier", () => {
    const mats = Object.fromEntries(Object.entries(parseGlb(engine.toGlb("x") as never).json.materials ?? {}).map(([, v]) => [(v as { name: string }).name, v])) as Record<string, { pbrMetallicRoughness: { baseColorFactor: number[] } }>;
    for (const name of ["tyre", "wheel", "red"]) {
      const [r, g, b] = mats[name]!.pbrMetallicRoughness.baseColorFactor;
      expect(r!, name).toBeGreaterThan(4 * Math.max(g!, b!));
    }
    const cylinders = parts(engine).filter((p) => p.id.includes("cylinder-right") && p.material === "red");
    expect(cylinders.some((p) => p.max![0]! - p.min![0]! > 3 && p.min![1]! > 1.8)).toBe(true);
  });
});

describe("the DRG 01's tender", () => {
  it("steps down at the rear corners to the round hatches, with ladders, a tool box and three lamps", () => {
    const hatch = box(tender, "water-hatches");
    expect(hatch.min[1]!).toBeLessThan(2.75);
    const top = tris(tender).filter((t) => t.material === "paint" && t.p.every((p) => p[0]! < -2.2 && p[2]! > 0.9 && p[1]! > 2)).flatMap((t) => t.p);
    expect(Math.max(...top.map((p) => p[1]!))).toBeLessThan(3.12);
    box(tender, "ladders");
    const tool = box(tender, "tool-box"), tank = box(tender, "/tank/");
    expect(tank.min[0]! - tool.min[0]!).toBeGreaterThan(0.3);
    expect(parts(tender).filter((p) => p.material === "lampHead").length).toBe(3);
  });
  it("carries coil springs beside every axle box", () => {
    expect(parts(tender).filter((p) => p.id.includes("truck-frame") && p.id.includes("prism") && p.material === "red").length).toBe(4 * 2 * 2 * 3);
  });
});

describe("the DRG 01 as a whole", () => {
  it.each(["locomotive", "tender"])("%s: within the budgets, no way through the body", (unit) => {
    const m = drg01({ unit });
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(drg01Lod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
    const body = tris(m).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as const) expect(insideSeen(body as never, [...dir], 0.04).filter((p) => p[1]! > 1.8 && Math.abs(p[2]!) < 1.3).length).toBeLessThanOrEqual(6); // rays grazing a rim
  });
});
