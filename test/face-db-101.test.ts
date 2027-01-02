// What makes the DB class 101 recognisable, measured on photographs (generator/deBr101Body.ts, deBr101Car.ts,
// assets/db-101/SOURCES.md): one flat leaning face with crisp upright edges, the clear headlamp units at them,
// the open headstock between corner fairings, the grey roof slopes with their filter windows, the bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { db101, db101Lod } from "../generator/deBr101.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["trafficRed", "intercity"])("DB 101, %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: number[][][];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The foremost surface met by a line along x at z, y: the front end, +x. */
  const face = (z: number, y: number): number => {
    let x = -Infinity;
    for (const [a, b, c] of tris) {
      const d = (b![1]! - c![1]!) * (a![2]! - c![2]!) + (c![2]! - b![2]!) * (a![1]! - c![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((b![1]! - c![1]!) * (z - c![2]!) + (c![2]! - b![2]!) * (y - c![1]!)) / d;
      const v = ((c![1]! - a![1]!) * (z - c![2]!) + (a![2]! - c![2]!) * (y - c![1]!)) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) x = Math.max(x, u * a![0]! + v * b![0]! + (1 - u - v) * c![0]!);
    }
    return x;
  };
  beforeAll(() => {
    const m = db101({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin).map((t) => t.p as unknown as number[][]);
  });

  it("is 19.1 m over the buffers, centred, its cab roofs 4.08 m high", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(19.1, 3);
    expect(Math.abs(all.max[2]! + all.min[2]!)).toBeLessThan(1e-5);
    expect(box(/^body\//).max[1]!).toBeCloseTo(4.08, 3);
  });

  it("has one flat face 2.33 m wide, leaning more across the windscreen, with a crisp upright edge", () => {
    // flat in plan from the middle to just short of the edge (beside the lamps and under the emblem), then falling back
    for (const y of [1.45, 1.87]) {
      expect(Math.abs(face(0.01, y) - face(1.155, y)), `y ${y}`).toBeLessThan(0.006);
      expect(face(1.155, y) - face(1.3, y), `y ${y}`).toBeGreaterThan(0.1);
    }
    const lean = (y0: number, y1: number) => (Math.atan2(face(0.45, y0) - face(0.45, y1), y1 - y0) * 180) / Math.PI;
    expect(lean(1.35, 1.52)).toBeGreaterThan(8);
    expect(lean(1.35, 1.52)).toBeLessThan(14);
    expect(lean(2.8, 3.35)).toBeGreaterThan(29);
    expect(lean(2.8, 3.35)).toBeLessThan(33);
  });

  it("carries a rectangular two-pane windscreen and clear lamp units at the face's outer edges", () => {
    const frame = box(/^front-end\/windscreen\/frame\//), panes = box(/^front-end\/windscreen\/panes\//);
    expect(frame.max[2]! - frame.min[2]!).toBeCloseTo(2.15, 2);
    expect(frame.max[1]! - frame.min[1]!).toBeGreaterThan(0.72);
    expect(panes.max[2]!).toBeGreaterThan(1);
    for (const s of ["right", "left"]) {
      const lamp = box(new RegExp(`^front-end/${s}-headlamps/pane/`));
      expect(lamp.max[2]! - lamp.min[2]!).toBeGreaterThan(0.42);
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.22);
      expect(Math.max(Math.abs(lamp.max[2]!), Math.abs(lamp.min[2]!))).toBeGreaterThan(1.05);
      box(new RegExp(`^front-end/${s}-headlamps/grab-rail/`));
    }
  });

  it("keeps the headstock open between the fairings: buffers, hoses, steps, plough and coupling", () => {
    for (const e of ["front", "rear"]) {
      for (const s of ["right", "left"]) for (const part of ["buffer", "tread", "hoses", "step", "plough"]) box(new RegExp(`^${e}-end/headstock/${s}/${part}/`));
      box(new RegExp(`^${e}-end/headstock/coupling/`));
    }
  });

  it("puts the filter windows, and the pantographs knees inward, by turning one side into the other", () => {
    for (let i = 1; i <= 3; i++) {
      const r = box(new RegExp(`^roof-equipment/right-slope/filter-${i}/`)), l = box(new RegExp(`^roof-equipment/left-slope/filter-${i}/`));
      expect(r.max[0]!).toBeCloseTo(-l.min[0]!, 3);
    }
    const up = box(/^roof-equipment\/pantographs\/rear-pantograph\//), down = box(/^roof-equipment\/pantographs\/front-pantograph\//);
    expect(up.max[1]!).toBeGreaterThan(5.5);
    expect(down.max[1]!).toBeLessThan(4.55);
    expect(down.min[0]!).toBeLessThan(3.35);
  });

  it("shows axle boxes, springs, dampers and links on bogies 11 m apart", () => {
    for (const e of ["front", "rear"]) for (const s of ["right", "left"]) {
      const b = `^running-gear/bogies/${e}-bogie/${s}/`;
      for (const part of ["frame", "cradle", "outer-axle-box", "inner-axle-box", "outer-guard-arm"]) box(new RegExp(b + part));
      expect(box(new RegExp(`${b}cradle`)).min[1]!).toBeLessThan(0.2);
    }
    const f = box(/^running-gear\/bogies\/front-bogie\/wheelset/);
    expect((f.min[0]! + f.max[0]!) / 2).toBeCloseTo(5.5, 2);
  });

  it("sets the emblem where the livery has it", () => {
    for (const [side, s] of [["right", 1], ["left", -1]] as const) {
      const e = box(new RegExp(`^sides/${side}-side/lettering/emblem/`)), mid = (e.min[0]! + e.max[0]!) / 2;
      if (livery === "trafficRed") { expect(Math.abs(mid)).toBeLessThan(0.01); continue; }
      // in a gap of the red stripe behind one cab's door
      expect(mid).toBeCloseTo(-5.45 * s, 2);
      const under = (x: number): boolean => tris.some((t) => t.every((p) => Math.abs(p[2]! - s * 1.493) < 1e-4) && t.some((p) => p[0]! > x - 0.05) && t.some((p) => p[0]! < x + 0.05) && t.some((p) => p[1]! > 1.7) && t.every((p) => p[1]! > 1.4 && p[1]! < 1.75));
      expect(under(mid)).toBe(false);
      expect(under(-6.2 * s)).toBe(true);
      expect(under(-4 * s)).toBe(true);
    }
  });

  it("has no flicker and no hole, and a distant model within its budget", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! < 4.08), dir.join()).toEqual([]);
    const far = db101Lod({ livery });
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(far.toGlb("low"))).toEqual([]);
  });
});
