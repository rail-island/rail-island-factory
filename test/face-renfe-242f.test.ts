// What makes the Renfe 242F recognisable, held where the photographs in assets/renfe-242f show it: the red-edged
// footplate that drops steeply and then slopes to the beam, the flat steam chest casing over the cylinder, the domed
// smokebox door, deflectors that lean in, dark tyres round red hubs, and the tender cut down to a low rear part.
import { describe, expect, it } from "vitest";
import { BY, CYL, DEF, DROP, RB, TANK } from "../generator/es242fParts";
import { designGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-242f";
const tris = (unit: string) => { const { json, bin } = parseGlb(designGlb(ID, { unit }) as never); return collectTriangles(json, bin); };
const engine = tris("locomotive");
const tender = tris("tender");
/** Model X of a distance from the front buffer heads. */
const X = (x: number) => 8.74 - x;
const T = (x: number) => 4.75 - x;
const points = (from: typeof engine, mat: string) => from.filter((t) => t.material === mat).flatMap((t) => t.p);
/** Whether the view from the side at (x, y) meets a triangle of `mat` beyond |z| > zMin. */
const covers = (from: typeof engine, mat: string, x: number, y: number, zMin: number) => from.some((t) => {
  if (t.material !== mat || t.p.some((p) => p[2]! < zMin)) return false;
  const s = t.p.map((p, i) => { const q = t.p[(i + 1) % 3]!; return (q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!); });
  return s.every((d) => d > 0) || s.every((d) => d < 0);
});

describe("the Renfe 242F's front", () => {
  it("has a red edge that drops steeply at the front wall and then slopes to the beam", () => {
    expect(covers(engine, "red", X(8), RB - 0.05, 1.45)).toBe(true);
    expect(covers(engine, "red", X(DROP.x + 0.04), 1.9, 1.45)).toBe(true);
    const mid = (DROP.x + DROP.footX) / 2;
    expect(covers(engine, "red", X(mid), (DROP.y + DROP.footY) / 2 - 0.05, 1.45)).toBe(true);
    // nothing red ahead of the drop at the footplate's height
    expect(covers(engine, "red", X(1.5), RB - 0.05, 1.45)).toBe(false);
  });
  it("shows a domed door standing out of the smokebox, wider than half the ring", () => {
    const door = points(engine, "door");
    expect(Math.max(...door.map((p) => p[0]!)) - Math.min(...door.map((p) => p[0]!))).toBeGreaterThan(0.3);
    expect(Math.max(...door.map((p) => Math.hypot(p[1]! - BY, p[2]!)))).toBeGreaterThan(0.7);
  });
  it("leans its smoke deflectors in toward the top, green outside and black inside", () => {
    const at = (y: number) => Math.max(...points(engine, "paint").filter((p) => p[0]! > X(DEF.x1) && p[0]! < X(DEF.x0) && Math.abs(p[1]! - y) < 0.03).map((p) => p[2]!));
    expect(at(DEF.y1)).toBeLessThan(at(DEF.bend) - 0.1);
    expect(covers(engine, "paint", X(2.4), 2.9, 1.4)).toBe(true);
    expect(covers(engine, "black", X(2.4), 2.9, 1.4)).toBe(true);
  });
  it("covers the cylinder with a tall flat casing up to the footplate", () => {
    for (const y of [CYL.y, 1.4, 1.85]) expect(covers(engine, "casing", X(3.6), y, 1.2), `${y}`).toBe(true);
  });
});

describe("the Renfe 242F's paint", () => {
  it("has dark tyres and red hubs", () => {
    const { json } = parseGlb(designGlb(ID, { unit: "locomotive" }) as never);
    const tyre = (json as { materials: Array<{ name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }> }).materials.find((m) => m.name === "tyre")!;
    expect(Math.max(...tyre.pbrMetallicRoughness.baseColorFactor.slice(0, 3))).toBeLessThan(0.15);
    expect(covers(engine, "red", X(10.16) + 0.02, 0.96, 0.6)).toBe(true);
  });
});

describe("the Renfe 242F's tender", () => {
  it("steps down behind the oil bunker to a low rear part", () => {
    const top = (x0: number, x1: number) => Math.max(...points(tender, "paint").filter((p) => p[2]! > 1.4 && p[0]! < T(x0) && p[0]! > T(x1)).map((p) => p[1]!));
    expect(top(0.9, 6.2)).toBeCloseTo(TANK.side, 1);
    expect(top(7.3, 8.9)).toBeLessThan(TANK.low + 0.1);
  });
});

describe("the Renfe 242F's front deck", () => {
  it("lets nothing of the frames or their plates rise through the sloping footplates", () => {
    const slope = (x: number) => DROP.footY + ((x - DROP.footX) / (DROP.x - DROP.footX)) * (DROP.y - DROP.footY);
    const inside = engine.filter((t) => ["black", "frame"].includes(t.material) && t.p.every((p) => Math.abs(p[2]!) > 0.4 && Math.abs(p[2]!) < 1.0))
      .flatMap((t) => { const c = [0, 1].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3); return [...t.p.map((p) => [p[0]!, p[1]!]), c]; })
      .map(([x, y]) => [8.74 - x!, y!] as const).filter(([x, y]) => x > DROP.footX + 0.02 && x < DROP.x - 0.02 && y < 2.4);
    expect(inside.length).toBeGreaterThan(0);
    for (const [x, y] of inside) expect(y, `at ${x.toFixed(2)}`).toBeLessThan(slope(x) + 0.01);
  });
});
