import { describe, expect, it } from "vitest";
import { cd843, cd843Lettering, cd843Lod, type Cd843Livery, type Cd843Unit } from "../generator/dmu843";
import { DOOR_SAMPLES } from "../generator/doors";
import { poseGlb } from "../generator/glbPose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, { nodes: LeafNode[]; mesh: ReturnType<typeof cd843> }>();
const car = (unit: Cd843Unit, livery: Cd843Livery = "red") => {
  const key = `${unit} ${livery}`;
  if (!cache.has(key)) { const mesh = cd843({ unit, livery }); cache.set(key, { mesh, nodes: leaves(mesh.sourceTree("x", "x").root).filter((n) => n.min) }); }
  return cache.get(key)!;
};
const at = (c: { nodes: LeafNode[] }, prefix: string, mat?: string) => {
  const ns = c.nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  return { ns, lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
};

describe("CD 843 family, drawn from its photographs", () => {
  // regression: three tall narrow panes in grey frames
  it("gives the 843 two wide windscreens in one black field with a narrow door window between them", () => {
    for (const livery of ["red", "cdBlue"] as const)
      for (const end of ["front-end", "rear-end"]) {
        const c = car("motorCar", livery);
        for (const i of [1, 2]) {
          const w = at(c, `${end}/skin/window-${i}`);
          expect(w.hi[2]! - w.lo[2]!).toBeCloseTo(0.63, 1);
          expect(w.hi[1]! - w.lo[1]!).toBeCloseTo(0.82, 1);
        }
        const field = at(c, `${end}/skin/windscreen-surround`, "black"), door = at(c, `${end}/skin/door-window`);
        expect(field.hi[2]! - field.lo[2]!).toBeGreaterThan(2.1);
        expect(door.hi[2]! - door.lo[2]!).toBeCloseTo(0.4, 1);
      }
  });

  it("gives the 943 two windscreens over a metre wide and no gangway door", () => {
    const c = car("drivingTrailer");
    for (const i of [1, 2]) { const w = at(c, `front-end/skin/window-${i}`); expect(w.hi[2]! - w.lo[2]!).toBeGreaterThan(0.98); }
    expect(c.nodes.some((n) => /door-outline|door-window/.test(n.id) && n.id.startsWith("front-end/"))).toBe(false);
  });

  // regression: square lamps at the front's edges
  it("has a pair of large round lamps below each windscreen, the red one outside", () => {
    for (const unit of ["motorCar", "drivingTrailer"] as const)
      for (const i of [1, 2]) {
        const c = car(unit), lens = (m: string) => at(c, `front-end/cab/lamp-${i}/lens`, m), bezel = at(c, `front-end/cab/lamp-${i}/bezel`);
        const mid = (m: string) => Math.abs((lens(m).lo[2]! + lens(m).hi[2]!) / 2);
        expect(mid("lampRed") - mid("lampWhite")).toBeCloseTo(0.26, 1);
        expect(bezel.hi[1]! - bezel.lo[1]!).toBeCloseTo(0.25, 1);
        expect(bezel.hi[1]!).toBeLessThan(at(c, `front-end/skin/window-${i}`).lo[1]!);
      }
  });

  // regression: a full-height passenger door directly behind the cab on both sides
  it("puts only a narrow window behind the cab on the driver's right and a cab door on the left", () => {
    const c = car("motorCar");
    const doors = (s: string) => c.nodes.filter((n) => n.id.startsWith(`body/${s}-side/doors/`) && n.max![0]! > 5.2);
    expect(doors("right")).toEqual([]);
    expect(doors("left")).toEqual([]);
    const w = at(c, "body/right-side/windows/cab-window-1");
    expect(w.lo[0]).toBeGreaterThan(10.8);
    expect(w.hi[0]! - w.lo[0]!).toBeLessThan(0.45);
    expect(at(c, "body/left-side/cab-door-1").lo[0]).toBeGreaterThan(10.6);
    expect(at(c, "body/right-side/cab-door-2").hi[0]).toBeLessThan(-10.6);
  });

  // regression: the red livery's cab had a grey roof end and pale corners
  it("carries the cab's colour up over the roof, a grey roof beginning only behind the hood", () => {
    for (const [unit, crown] of [["motorCar", 3.94], ["drivingTrailer", 3.74]] as const)
      for (const [livery, mat] of [["red", "red"], ["cdBlue", "skyBlue"]] as const) {
        const c = car(unit, livery);
        expect(at(c, "front-end/skin/", mat).hi[1]).toBeCloseTo(crown, 2);
        expect(c.nodes.some((n) => n.id.startsWith("front-end/") && n.material === "roofGrey")).toBe(false);
        expect(c.nodes.filter((n) => n.material === "roofGrey").every((n) => n.max![0]! < 11.53)).toBe(true);
      }
  });

  it("stays within 16,000 triangles in every livery, the interior included", () => {
    for (const unit of ["motorCar", "drivingTrailer", "trailer"] as const) for (const livery of ["red", "cdBlue"] as const) expect(car(unit, livery).mesh.triangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16000);
  });

  it("letters every car as photographed", () => {
    expect((["motorCar", "drivingTrailer", "trailer"] as const).flatMap((u) => [cd843Lettering(u), cd843Lettering(u, "cdBlue")])).toEqual(["843 024-1", "843 007-6", "80-29 002-0", "80-29 010-3", "043 001-7", "043 007-4"]);
  });

  it("is closed and free of flicker, with rubber gangways at both the trailer's ends", () => {
    for (const unit of ["motorCar", "drivingTrailer", "trailer"] as const) {
      const glb = car(unit).mesh.toGlb("x");
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.09), unit).toEqual([]);
    }
    for (const end of ["front-end", "rear-end"]) expect(at(car("trailer"), `${end}/gangway/rollers`, "bellows").hi[1]).toBeGreaterThan(3.2);
  });

  // regression: the trailers' cabin floor lay in the plane of their wheels' tops
  it("shows no flicker with its doors open either", () => {
    for (const unit of ["motorCar", "drivingTrailer", "trailer"] as const) {
      const { mesh } = car(unit);
      let glb = mesh.toGlb("x");
      mesh.animations().forEach((c, i) => { if (c.drive.drive === "door") glb = poseGlb(glb, DOOR_SAMPLES, i); });
      expect(findCoplanarOverlaps(glb, undefined, { interiors: true }), unit).toEqual([]);
    }
  });

  it("keeps the hood, the bands and the aprons in the distant model", () => {
    for (const unit of ["motorCar", "drivingTrailer", "trailer"] as const)
      for (const livery of ["red", "cdBlue"] as const) {
        const far = cd843Lod({ unit, livery });
        expect(far.triangleCount()).toBeLessThanOrEqual(100);
        const mats = new Set(leaves(far.sourceTree("x", "x").root).map((n) => n.material));
        for (const m of livery === "red" ? ["red", "cream", "roofGrey"] : ["white", "navy", "skyBlue", "roofGrey"]) expect(mats, `${unit} ${livery}`).toContain(m);
      }
  });
});
