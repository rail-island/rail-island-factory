// The JR KiHa 40 as its photographs show it (generator/jrKiha40.ts, kiha40Cab.ts, kiha40Under.ts).
import { describe, expect, it } from "vitest";
import { kiha40, type Kiha40Livery } from "../generator/jrKiha40";
import { KIHA40_CAB_PALETTE } from "../generator/kiha40Cab";
import { DOOR_SAMPLES } from "../generator/doors";
import { poseGlb } from "../generator/glbPose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const LIVERIES: Kiha40Livery[] = ["hokkaido", "tarako", "jnr"];
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, { mesh: ReturnType<typeof kiha40>; nodes: LeafNode[] }>();
const car = (livery: Kiha40Livery = "hokkaido") => {
  if (!cache.has(livery)) { const mesh = kiha40({ livery }); cache.set(livery, { mesh, nodes: leaves(mesh.sourceTree("x", "x").root).filter((n) => n.min) }); }
  return cache.get(livery)!;
};
const at = (c: { nodes: LeafNode[] }, id: RegExp) => {
  const ns = c.nodes.filter((n) => id.test(n.id));
  expect(ns.length, String(id)).toBeGreaterThan(0);
  return { ns, lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
};

describe("JR KiHa 40, drawn from its photographs", () => {
  // regression: the headlamps stuck out as balls at the roof's corners
  it("sets the headlamps into the forehead, flush with the face and above the windscreens", () => {
    for (const livery of LIVERIES) for (const [end, e] of [["front-end", 1], ["rear-end", -1]] as const) {
      const lens = at(car(livery), new RegExp(`^${end}/headlights/lens`)), pane = at(car(livery), new RegExp(`^${end}/skin/windscreen-1`));
      expect(lens.lo[1]!).toBeGreaterThan(pane.hi[1]!);
      expect(lens.hi[1]!).toBeLessThan(3.5);
      expect(lens.hi[2]!).toBeLessThan(1.15);
      for (const n of lens.ns) expect(Math.abs(e * (e > 0 ? n.max![0]! : n.min![0]!) - 10.4)).toBeLessThan(0.03);
    }
  });

  // regression: narrow upright windscreens
  it("has two wide windscreens wrapping round the corners, a gangway door between them", () => {
    for (const end of ["front-end", "rear-end"]) {
      const c = car();
      for (const i of [1, 2]) {
        const w = at(c, new RegExp(`^${end}/skin/windscreen-${i}`));
        expect(w.hi[2]! - w.lo[2]!).toBeGreaterThan(0.9); // across the face
        expect(w.hi[0]! - w.lo[0]!).toBeGreaterThan(0.25); // back round the corner
        expect(w.hi[1]! - w.lo[1]!).toBeCloseTo(0.6, 1);
        expect(w.ns.every((n) => n.material === "cabGlass")).toBe(true);
      }
      const door = at(c, new RegExp(`^${end}/gangway-door/door/`));
      expect(door.hi[2]! - door.lo[2]!).toBeCloseTo(0.61, 1);
    }
  });

  it("draws every pane as glass and nothing else named after one", () => {
    for (const [name, m] of Object.entries(KIHA40_CAB_PALETTE)) expect(m.glass === true, name).toBe(/glass|window|windscreen|visor/i.test(name));
  });

  // regression: small square windows, widely spaced
  it("has high rounded side windows 1.47 m apart, one more on side B and the toilet's on side A", () => {
    const row = (side: string) => at(car(), new RegExp(`^body/${side}/windows/(narrow-)?window-\\d+/frame`)).ns;
    expect([row("right-side").length, row("left-side").length]).toEqual([10, 9]);
    const wide = row("left-side").filter((n) => n.max![0]! - n.min![0]! > 0.8).map((n) => (n.min![0]! + n.max![0]!) / 2).sort((a, b) => a - b);
    expect(wide[2]! - wide[1]!).toBeCloseTo(1.47, 1);
    for (const n of row("left-side")) expect(n.max![1]! - n.min![1]!).toBeCloseTo(0.684, 2);
    expect(at(car(), /^body\/left-side\/windows\/toilet/).lo[1]!).toBeGreaterThan(2.6);
    expect(car().nodes.some((n) => /^body\/right-side\/windows\/toilet/.test(n.id))).toBe(false);
  });

  // regression: the cream and the red were the wrong way round
  it("paints the jnr livery red below and above a cream window band", () => {
    const g = parseGlb(car("jnr").mesh.toGlb("x")), tris = collectTriangles(g.json, g.bin);
    const paint = (y: number) => new Set(tris.filter((t) => Math.abs(t.p[0][0]) < 8 && /^(red|body)$/.test(t.material) && t.p.every((p) => Math.abs(p[2]) > 1.3 && Math.abs(p[2]) < 1.452) && Math.min(...t.p.map((p) => p[1])) < y && Math.max(...t.p.map((p) => p[1])) > y).map((t) => t.material));
    expect([...paint(1.6)]).toEqual(["red"]);
    expect([...paint(2.8)]).toEqual(["body"]);
    expect([...paint(3.2)]).toEqual(["red"]);
  });

  it("stands on whole bogies with coil springs, over machinery reaching below y 0.35 on both sides", () => {
    const c = car();
    for (const b of [1, 2]) expect(at(c, new RegExp(`^running-gear/bogie-${b}/frame`)).ns.filter((n) => n.material === "spring").length).toBeGreaterThan(8);
    for (const side of ["side-a", "side-b"]) {
      const u = at(c, new RegExp(`^underframe/${side}/`));
      expect(u.lo[1]!).toBeLessThan(0.35);
      expect(u.hi[1]!).toBeGreaterThan(0.9);
      expect(Math.max(Math.abs(u.lo[2]!), Math.abs(u.hi[2]!))).toBeLessThan(1.45);
    }
  });

  it("shows no inside of its running gear and no flicker, its doors shut or open", () => {
    const glb = car().mesh.toGlb("x"), g = parseGlb(glb), tris = collectTriangles(g.json, g.bin);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.05).filter((p) => p[1]! < 1.1)).toEqual([]);
    let open = glb;
    car().mesh.animations().forEach((c, i) => { if (c.drive.drive === "door") open = poseGlb(open, DOOR_SAMPLES, i); });
    expect(open).not.toBe(glb);
    expect(findCoplanarOverlaps(open, undefined, { interiors: true })).toEqual([]);
  });
});
