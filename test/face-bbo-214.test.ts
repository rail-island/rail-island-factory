// What makes the BBO 214 recognisable: 12.10's deflectors standing far ahead of the smokebox and
// bent in at the top, the sloping apron with its step openings and hooded lamps, the fittings along
// both sides of the boiler, the heavy red rods, and the tender's rolled lower edges, sloping top and
// rivets, each held where the photographs in assets/bbo-214 show it.
import { describe, expect, it } from "vitest";
import { bbo214, bbo214Lod } from "../generator/atBbo214";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

type Model = ReturnType<typeof bbo214>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const tris = (m: Model) => { const { json, bin } = parseGlb(m.toGlb("bbo214") as never); return collectTriangles(json, bin); };
const engine = bbo214({ unit: "locomotive" });
const tender = bbo214({ unit: "tender" });
/** The bounds of the parts whose id holds `name` (and that pass `keep`): x is metres from the front heads. */
const box = (m: Model, name: string, keep: (p: LeafNode) => boolean = () => true) => {
  const ps = parts(m).filter((p) => p.id.includes(name) && keep(p));
  expect(ps.length, name).toBeGreaterThan(0);
  const lo = (i: number) => Math.min(...ps.map((p) => p.min![i]!)), hi = (i: number) => Math.max(...ps.map((p) => p.max![i]!));
  const xc = (m === tender ? 6.45 : 16.13) / 2;
  return { x0: xc - hi(0), x1: xc - lo(0), y0: lo(1), y1: hi(1), z0: lo(2), z1: hi(2), ps };
};

describe("the BBO 214's front", () => {
  it("stands the deflectors 0.8 m ahead of the smokebox, their tops bent in", () => {
    const plate = box(engine, "smoke-deflectors", (p) => p.material === "sheet");
    const smokebox = box(engine, "body/smokebox/", (p) => p.material === "smokebox");
    expect(smokebox.x0 - plate.x0).toBeGreaterThan(0.8);
    expect(plate.x1).toBeGreaterThan(smokebox.x0 + 1.5);
    const right = tris(engine).filter((t) => t.material === "sheet").flatMap((t) => t.p).filter((p) => 8.065 - p[0]! > 1.5 && 8.065 - p[0]! < 4.2 && p[2]! > 1.2);
    const out = (y0: number, y1: number) => Math.max(...right.filter((p) => p[1]! >= y0 && p[1]! <= y1).map((p) => p[2]!));
    expect(out(2.3, 3.5)).toBeGreaterThan(1.47);
    expect(out(3.8, 3.9)).toBeLessThan(1.4);
  });
  it("slopes two wings with two step openings each from the beam to the running board", () => {
    const openings = box(engine, "front-apron", (p) => p.material === "dark");
    expect(openings.ps.length).toBe(4);
    for (const p of openings.ps) expect(p.max![1]! - p.min![1]!).toBeGreaterThan(0.15);
    const wings = box(engine, "front-apron", (p) => p.material === "sheet");
    expect(wings.y0).toBeLessThan(1.25);
    expect(wings.y1).toBeGreaterThan(2.3);
  });
  it("carries two large hooded lamps inside bright hoops", () => {
    const lens = box(engine, "lamps", (p) => p.material === "lampHead");
    expect(lens.ps.length).toBe(2);
    for (const p of lens.ps) expect(p.max![1]! - p.min![1]!).toBeGreaterThan(0.22);
    expect(box(engine, "lamps", (p) => p.material === "rail").y1).toBeGreaterThan(lens.y1 + 0.3);
  });
});

describe("the BBO 214's sides", () => {
  it("has ladder, feed pump, lubricators and air pump on the left, drum, tool box and steam pipes on the right", () => {
    for (const name of ["ladder", "feed-pump", "lubricators", "air-pump"]) expect(box(engine, `body/${name}`).z1, name).toBeLessThan(-0.55);
    for (const name of ["reservoir-drum", "tool-box", "steam-pipes"]) expect(box(engine, `body/${name}`).z0, name).toBeGreaterThan(0.85);
    const drum = box(engine, "reservoir-drum");
    expect(drum.x1 - drum.x0).toBeGreaterThan(3.8);
    expect(box(engine, "body/ladder").y1).toBeGreaterThan(4.2);
  });
  it("works through red rods, a wide link and a large return crank", () => {
    for (const s of ["right", "left"]) for (const rod of ["main-rod", "coupling-rod", "eccentric-rod", "radius-rod"]) expect(parts(engine).some((p) => p.id.includes(`${rod}-${s}`) && p.material === "red"), `${rod} ${s}`).toBe(true);
    const link = box(engine, "expansion-link-right");
    expect(link.y1 - link.y0).toBeGreaterThan(0.85);
    const crank = box(engine, "right-wheel/return-crank");
    expect(Math.hypot(crank.x1 - crank.x0, crank.y1 - crank.y0)).toBeGreaterThan(0.45);
  });
});

describe("the BBO 214's tender", () => {
  it("rolls the tank's lower edges in, slopes its top and studs it with rivets", () => {
    const tank = tris(tender).filter((t) => t.material === "paint").flatMap((t) => t.p).filter((p) => p[2]! > 1);
    const out = (y0: number, y1: number) => Math.max(...tank.filter((p) => p[1]! >= y0 && p[1]! <= y1).map((p) => p[2]!));
    expect(out(1.2, 1.26)).toBeLessThan(1.3);
    expect(out(1.4, 1.5)).toBeGreaterThan(1.5);
    const top = (x0: number, x1: number) => Math.max(...tank.filter((p) => p[2]! > 1.5 && 3.225 - p[0]! >= x0 && 3.225 - p[0]! <= x1).map((p) => p[1]!));
    expect(top(2.4, 5.9) - top(0, 2.1)).toBeCloseTo(0.4, 1);
    expect(parts(tender).filter((p) => p.material === "rivet").reduce((n, p) => n + p.tri[1], 0)).toBeGreaterThan(800);
  });
});

describe("the BBO 214 as a whole", () => {
  it.each(["locomotive", "tender"])("%s: within the budgets, no flicker, no way through the body", (unit) => {
    const m = bbo214({ unit }), lod = bbo214Lod({ unit });
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(m.toGlb("x"))).toEqual([]);
    expect(findCoplanarOverlaps(lod.toGlb("x"))).toEqual([]);
    const body = tris(m).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as const) expect(insideSeen(body as never, [...dir], 0.04).filter((p) => p[1]! > 1.8 && Math.abs(p[2]!) < 0.85).length).toBeLessThanOrEqual(4); // rays grazing a rim
  });
});
