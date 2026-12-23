import { describe, expect, it } from "vitest";
import { cd460, cd460Lod, number460, type Livery460, type Unit460 } from "../generator/emu460";
import { DOOR_SAMPLES } from "../generator/doors";
import { poseGlb } from "../generator/glbPose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const LIVERIES: Livery460[] = ["cd", "cd003", "cd007", "csd", "cdBlue"];
const CARS = ["motorCar", "trailer"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, { nodes: LeafNode[]; mesh: ReturnType<typeof cd460>; tree: ReturnType<ReturnType<typeof cd460>["sourceTree"]> }>();
const car = (unit: Unit460 = "motorCar", livery: Livery460 = "cd") => {
  const key = `${unit} ${livery}`;
  if (!cache.has(key)) { const mesh = cd460({ unit, livery }); const tree = mesh.sourceTree("x", "x"); cache.set(key, { mesh, tree, nodes: leaves(tree.root).filter((n) => n.min) }); }
  return cache.get(key)!;
};
const at = (c: { nodes: LeafNode[] }, prefix: string, mat?: string) => {
  const ns = c.nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi, size: hi.map((v, k) => v - lo[k]!) };
};

describe("CD 460, drawn from its photographs", () => {
  // regression: one slanted black trapezoid recessed under a visor
  it("has two large upright windscreen panes level with the cab's side windows", () => {
    const c = car();
    for (const i of [1, 2]) {
      const w = at(c, `cab/windscreen/pane-${i}`);
      expect(w.size[2]).toBeCloseTo(0.94, 1);
      expect(w.size[1]).toBeCloseTo(0.68, 1);
      expect(w.size[0]).toBeLessThan(0.1);
      // flush: as far forward as the painted face under the panes
      expect(at(c, "body/cab").hi[0]! - w.hi[0]!).toBeLessThan(0.1);
      expect(w.ns.some((n) => n.material === "cabGlass")).toBe(true);
    }
    const s = at(c, "cab/side-windows"), w = at(c, "cab/windscreen");
    expect(Math.abs(s.lo[1]! - w.lo[1]!)).toBeLessThan(0.03);
    expect(Math.abs(s.hi[1]! - w.hi[1]!)).toBeLessThan(0.03);
  });

  // regression: red and white dots 0.2 m wide in place of the lamps, a square lamp on the roof
  it("has paired round lamps beside a wide grille, and a large round lamp in the dome", () => {
    for (const livery of LIVERIES) {
      const c = car("motorCar", livery), grille = at(c, "cab/lower-grille");
      expect(grille.size[2]).toBeGreaterThan(1.1);
      for (const s of ["right", "left"]) for (const k of ["tail", "head"]) {
        const b = at(c, `cab/lamps/${s}/${k}/bezel`);
        expect(b.size[1]).toBeCloseTo(0.25, 1);
        expect(b.size[2]).toBeCloseTo(0.25, 1);
        expect(Math.min(Math.abs(b.lo[2]!), Math.abs(b.hi[2]!))).toBeGreaterThan(grille.hi[2]!);
      }
      const top = at(c, "cab/top-lamp/bezel");
      expect(top.size[2]).toBeGreaterThan(0.35);
      expect(top.size[1]).toBeCloseTo(top.size[2]!, 1);
      expect(top.lo[1]).toBeGreaterThan(at(c, "cab/windscreen").hi[1]!);
    }
  });

  // regression: olive and lilac bands
  it("wears white-grey and bright blue, a white plough with a yellow edge", () => {
    const { tree, nodes } = car();
    const colour = (m: string) => tree.colors[tree.materials.indexOf(m)]!;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour("band").slice(i, i + 2), 16));
    expect(b! - r!).toBeGreaterThan(120);
    expect(g! - r!).toBeGreaterThan(60);
    const grey = [1, 3, 5].map((i) => parseInt(colour("body").slice(i, i + 2), 16));
    expect(Math.max(...grey) - Math.min(...grey)).toBeLessThan(10);
    expect(at({ nodes }, "cab/plough/blade").ns[0]!.material).toBe("body");
    expect(at({ nodes }, "cab/plough/edge").ns[0]!.material).toBe("yellow");
    expect(at(car("motorCar", "csd"), "cab/plough/stripes").ns.every((n) => n.material === "stripeRed")).toBe(true);
  });

  it("draws each side as photographed: the seventh, narrow window only on the right, three doors a side on the trailer", () => {
    const windows = (unit: Unit460, s: string) => new Set(car(unit).nodes.filter((n) => n.id.startsWith(`body/${s}-side/windows/`)).map((n) => n.id.split("/")[3])).size;
    expect([windows("motorCar", "right"), windows("motorCar", "left"), windows("trailer", "right"), windows("trailer", "left")]).toEqual([8, 7, 12, 12]);
    for (const s of ["right", "left"]) {
      const m = car(), t = car("trailer");
      expect(at(m, `body/${s}-side/luggage-door/outline`).size[0]).toBeCloseTo(1.16, 1);
      // regression: the lights of the closed doors lay under their leaves
      const z = (id: string, mat?: string) => { const b = at(m, id, mat); return Math.max(Math.abs(b.lo[2]!), Math.abs(b.hi[2]!)); };
      for (const d of ["cab-door", "luggage-door"]) expect(z(`body/${s}-side/${d}/glass`)).toBeGreaterThan(z(`body/${s}-side/${d}/leaf`));
      expect(at(t, `body/${s}-side/doors/door-2`).size[0]).toBeGreaterThan(1.4);
      expect(at(t, `body/${s}-side/doors/door-1`).lo[0]).toBeCloseTo(-at(t, `body/${s}-side/doors/door-3`).hi[0]!, 2);
      expect(at(t, `body/${s}-side/roof-louvre`).lo[0]).toBeGreaterThan(10);
      expect(at(m, `body/${s}-side/roof-louvre`).hi[0]).toBeLessThan(-10);
    }
  });

  it("carries the photographed numbers", () => {
    expect((["cd", "cd003", "csd", "cdBlue"] as const).map((l) => number460(l, "motorCar"))).toEqual(["460 071-4", "460 003-7", "460 079-7", "460 016-9"]);
  });

  it("stays within 16,000 triangles in every livery, the interior included, and inside 3 m", () => {
    for (const unit of CARS) for (const livery of LIVERIES) {
      const c = car(unit, livery);
      expect(c.mesh.triangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16000);
      expect(at(c, "").size[2]).toBeLessThanOrEqual(3);
    }
  });

  it("is closed and free of flicker, its doors shut or open", () => {
    for (const unit of CARS) for (const livery of ["cd", "csd"] as const) {
      const { mesh } = car(unit, livery);
      let glb = mesh.toGlb("x");
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      // above 3.8 m stand the shared pantograph insulators
      for (const dir of [[0.55, 0.4, 1], [-0.55, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.09).filter((p) => p[1] < 3.8), unit).toEqual([]);
      mesh.animations().forEach((c, i) => { if (c.drive.drive === "door") glb = poseGlb(glb, DOOR_SAMPLES, i); });
      expect(findCoplanarOverlaps(glb, undefined, { interiors: true }), unit).toEqual([]);
    }
  });

  it("keeps the bands, the casing and the windscreen in the distant model", () => {
    for (const livery of LIVERIES) {
      const far = cd460Lod({ unit: "motorCar", livery });
      expect(far.triangleCount()).toBeLessThanOrEqual(100);
      const mats = new Set(leaves(far.sourceTree("x", "x").root).map((n) => n.material));
      for (const m of livery === "cdBlue" ? ["white", "navy", "sky", "roof"] : ["body", "band", "roof"]) expect(mats, livery).toContain(m);
    }
  });
});
