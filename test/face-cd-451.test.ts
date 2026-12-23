import { describe, expect, it } from "vitest";
import { cd451, cd451Lod, number451, type Livery451, type Unit451 } from "../generator/emu451";
import { DOOR_SAMPLES } from "../generator/doors";
import { poseGlb } from "../generator/glbPose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const LIVERIES: Livery451[] = ["cd", "cdBlue"];
const CARS = ["motorCar", "trailer"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, { nodes: LeafNode[]; mesh: ReturnType<typeof cd451>; tree: ReturnType<ReturnType<typeof cd451>["sourceTree"]> }>();
const car = (unit: Unit451 = "motorCar", livery: Livery451 = "cd") => {
  const key = `${unit} ${livery}`;
  if (!cache.has(key)) { const mesh = cd451({ unit, livery }); const tree = mesh.sourceTree("x", "x"); cache.set(key, { mesh, tree, nodes: leaves(tree.root).filter((n) => n.min) }); }
  return cache.get(key)!;
};
const at = (c: { nodes: LeafNode[] }, prefix: string, mat?: string) => {
  const ns = c.nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi, size: hi.map((v, k) => v - lo[k]!) };
};
const rgb = (c: { tree: { colors: string[]; materials: string[] } }, m: string) => { const h = c.tree.colors[c.tree.materials.indexOf(m)]!; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]; };

describe("CD 451, drawn from its photographs", () => {
  // regression: one dark faceted band ran round the whole nose
  it("has two screens and two corner windows with painted pillars between them", () => {
    const c = car();
    const front = at(c, "body/nose/glass-band"), corner = at(c, "body/nose/corner-glass");
    for (const b of [front, corner]) expect(b.ns.every((n) => n.material === "cabGlass")).toBe(true);
    expect(front.size[2]).toBeGreaterThan(2);
    // the glass stops short of the middle: every triangle of it lies on one side of the post
    const { json, bin } = parseGlb(c.mesh.toGlb("x"));
    const glass = collectTriangles(json, bin).filter((t) => t.material === "cabGlass").map((t) => t.p);
    expect(glass.length).toBeGreaterThan(100);
    expect(Math.min(...glass.flat().map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.05);
    // a pillar between each screen and its corner window: no pane at half height
    const zs = glass.filter((t) => Math.min(...t.map((p) => p[1]!)) < 2.6 && Math.max(...t.map((p) => p[1]!)) > 2.6).flat().map((p) => Math.abs(p[2]!));
    expect(zs.some((z) => z < 1.03) && zs.some((z) => z > 1.12)).toBe(true);
    expect(zs.filter((z) => z > 1.06 && z < 1.1)).toEqual([]);
    // under the brow, which stands out over them
    expect(at(c, "cab/top-lamp").hi[0]).toBeGreaterThan(at(c, "body/nose/corner-glass").hi[0]!);
  });

  // regression: angular boxes with one white disc sticking out sideways
  it("has tapering pods with a headlamp over a red strip over a smaller lower lamp", () => {
    for (const livery of LIVERIES) for (const s of ["right", "left"]) {
      const c = car("motorCar", livery), p = `cab/lamp-pods/${s}`;
      const pod = at(c, p), head = at(c, `${p}/head`), strip = at(c, `${p}/strip`), tail = at(c, `${p}/tail`);
      expect(head.lo[1]).toBeGreaterThan(strip.hi[1]!);
      expect(strip.lo[1]).toBeGreaterThan(tail.hi[1]!);
      expect(head.size[1]).toBeGreaterThan(tail.size[1]! + 0.04);
      expect(head.size[1]).toBeCloseTo(head.size[2]!, 1);
      expect(strip.ns.every((n) => n.material === "reflectorRed")).toBe(true);
      expect(pod.size[1]).toBeGreaterThan(0.8);
      expect(pod.size[2]).toBeLessThan(0.6);
      // the lamps sit in the pod, none beside the body
      expect(Math.max(-head.lo[2]!, head.hi[2]!)).toBeLessThan(1.35);
      expect(pod.ns.some((n) => n.material === (livery === "cd" ? "light" : "white"))).toBe(true);
    }
  });

  // regression: a dark royal blue
  it("wears a light sky blue with red doors, and the current blue with navy ones", () => {
    const c = car(), [r, g, b] = rgb(c, "blue");
    expect(b).toBeGreaterThan(200);
    expect(g).toBeGreaterThan(125);
    expect(r).toBeLessThan(90);
    const has = (l: Livery451, m: string) => car("motorCar", l).nodes.some((n) => n.id.includes("/doors/door-1/") && n.material === m);
    expect([has("cd", "doorRed"), has("cdBlue", "navy"), has("cdBlue", "doorRed")]).toEqual([true, true, false]);
  });

  it("draws each side as photographed", () => {
    const m = car(), t = car("trailer");
    const windows = (c: typeof m, s: string) => new Set(c.nodes.filter((n) => n.id.startsWith(`body/${s}-side/windows/`)).map((n) => n.id.split("/")[3])).size;
    expect([windows(m, "right"), windows(m, "left"), windows(t, "right"), windows(t, "left")]).toEqual([9, 9, 12, 12]);
    // the cab's door is on the right only, a window in its place on the left; the second roof grille on the left only
    expect(m.nodes.some((n) => n.id.startsWith("body/right-side/cab-door"))).toBe(true);
    expect(m.nodes.some((n) => n.id.startsWith("body/left-side/cab-door"))).toBe(false);
    expect(at(m, "body/left-side/cab-window").size[0]).toBeCloseTo(0.52, 1);
    // three louvres behind the cab and the flaps at the inner end
    for (const s of ["right", "left"]) {
      expect(new Set(m.nodes.filter((n) => n.id.startsWith(`body/${s}-side/louvres/`)).map((n) => n.id.split("/")[3])).size).toBe(3);
      expect(at(m, `body/${s}-side/doors/luggage-door`).hi[0]).toBeLessThan(-9);
      // the trailer is symmetric about its middle
      expect(at(t, `body/${s}-side/doors/door-1`).lo[0]).toBeCloseTo(-at(t, `body/${s}-side/doors/door-2`).hi[0]!, 2);
    }
  });

  it("has deep bogies: a plate low between the wheels, up to the body", () => {
    for (const unit of CARS) {
      const c = car(unit);
      for (const b of [1, 2]) {
        const f = at(c, `running-gear/bogie-${b}/frame/u-plate`);
        expect(f.lo[1]).toBeLessThan(0.16);
        expect(f.hi[1]).toBeGreaterThan(0.7);
      }
    }
  });

  it("carries the photographed numbers", () => {
    expect(LIVERIES.map((l) => number451(l, "motorCar"))).toEqual(["451 032-7", "451 056-6"]);
  });

  it("stays within 16,000 triangles in every livery and inside 3.1 m", () => {
    for (const unit of CARS) for (const livery of LIVERIES) {
      const c = car(unit, livery);
      expect(c.mesh.exteriorTriangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16000);
      expect(at(c, "").size[2]).toBeLessThanOrEqual(3.1);
    }
  });

  it("is closed and free of flicker, its doors shut or open", () => {
    for (const unit of CARS) for (const livery of LIVERIES) {
      const { mesh } = car(unit, livery);
      let glb = mesh.toGlb("x");
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      // over 3.7 m: the open resistor canopy, the shared pantograph, and the roof joints, strips 4 mm off the sheets
      for (const dir of [[0.55, 0.4, 1], [-0.55, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.09).filter((p) => p[1] < 3.7), `${unit} ${dir}`).toEqual([]);
      mesh.animations().forEach((c, i) => { if (c.drive.drive === "door") glb = poseGlb(glb, DOOR_SAMPLES, i); });
      expect(findCoplanarOverlaps(glb, undefined, { interiors: true }), unit).toEqual([]);
    }
  });

  it("keeps the paint, the raked face and the screens in the distant model", () => {
    for (const livery of LIVERIES) {
      const far = cd451Lod({ unit: "motorCar", livery });
      expect(far.triangleCount()).toBeLessThanOrEqual(100);
      const mats = new Set(leaves(far.sourceTree("x", "x").root).map((n) => n.material));
      for (const m of livery === "cdBlue" ? ["white", "navy", "sky", "roof"] : ["blue", "light", "roof"]) expect(mats, livery).toContain(m);
    }
  });
});
