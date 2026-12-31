// What makes the Glacier Express panorama coach (generator/glacierCoach.ts) recognisable, as measured on the
// photographs in assets/glacier-express and the builder's drawing: side and roof glass as one dark surface, the
// half Swiss cross behind the door, paint that leans the same way seen from either side, the low red skirt.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import type { MaterialSpec } from "../generator/meshCore";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-glacier-express";
const UNITS = ["first", "second"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: string) => {
  const mesh = DESIGNS.get(ID)!.build({ unit });
  const leaves = walk(mesh.sourceTree(ID, "Glacier Express coach").root).filter((n) => n.min && n.max);
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max };
  };
  const glb = parseGlb(mesh.toGlb(ID));
  return { mesh, leaves, bounds, tris: collectTriangles(glb.json, glb.bin) };
};
const COACH = { first: build("first"), second: build("second") };

describe("the Glacier Express panorama coach", () => {
  it.each(UNITS)("%s: the glass takes half the side and runs dark over the shoulder into the roof glass", (unit) => {
    const { bounds } = COACH[unit];
    for (const side of ["right", "left"]) {
      const skin = new RegExp(`^body/${side}-skin/`);
      const [field, shoulder, roof] = [bounds(skin, "blackGlaze"), bounds(skin, "shoulderGlaze"), bounds(skin, "roofGlass")];
      expect(bounds(skin, "glass").max[1]! - bounds(skin, "glass").min[1]!).toBeGreaterThan(1.25);
      // no pale bar between the rows: the dark shoulder starts on the field and ends at the roof panes' foot
      expect(shoulder.min[1]).toBeLessThan(2.98);
      expect(roof.min[1]! - shoulder.max[1]!).toBeLessThan(0.03);
      expect(field.max[1]).toBeCloseTo(3.6, 2);
      expect(shoulder.max[0]! - shoulder.min[0]!).toBeCloseTo(12.38, 1);
    }
  });

  it.each(UNITS)("%s: six panes a side on a side that leans in, joints under 0.1 m", (unit) => {
    for (const s of [1, -1]) {
      const panes = COACH[unit].tris.filter((t) => t.material === "glass" && t.p.every((p) => s * p[2]! > 1.2 && p[0]! > -6.6));
      const spans = panes.map((t) => [Math.min(...t.p.map((p) => p[0]!)), Math.max(...t.p.map((p) => p[0]!))] as const).sort((a, b) => a[0] - b[0]);
      const joints: number[] = [];
      let end = spans[0]![1];
      for (const [a, b] of spans) {
        if (a > end + 0.02) joints.push(a - end);
        end = Math.max(end, b);
      }
      expect(joints.length).toBe(5);
      expect(Math.max(...joints)).toBeLessThan(0.105);
      const at = (lo: number, hi: number) => Math.max(...panes.flatMap((t) => t.p).filter((p) => p[1]! >= lo && p[1]! <= hi).map((p) => s * p[2]!));
      expect(at(1.6, 1.7) - at(2.9, 3.0)).toBeGreaterThan(0.025);
    }
  });

  it("leans the paint like a slash on both sides and draws a large half cross at the door", () => {
    for (const s of [1, -1]) {
      const pale = COACH.first.tris.filter((t) => t.material === "pale").flatMap((t) => t.p).filter((p) => s * p[2]! > 1.2);
      // seen from side s the reader's right is s * x: the pale field's edge moves that way as it rises, at both ends
      const edge = (y: number, end: number) => Math.max(...pale.filter((p) => Math.abs(p[1]! - y) < 0.01).map((p) => end * p[0]!)) * end;
      for (const end of [1, -1]) expect(s * (edge(3.08, end) - edge(0.72, end)), `side ${s} end ${end}`).toBeGreaterThan(0.75);
      const cross = COACH.first.tris.filter((t) => t.material === "white" && t.p.every((p) => s * p[2]! > 0.9 && p[0]! > 0)).flatMap((t) => t.p);
      expect(Math.max(...cross.map((p) => p[0]!)) - Math.min(...cross.map((p) => p[0]!))).toBeGreaterThan(1.95);
      expect(Math.max(...cross.map((p) => p[1]!)) - Math.min(...cross.map((p) => p[1]!))).toBeGreaterThan(2.45);
    }
  });

  it.each(UNITS)("%s: the skirt reaches down to 0.3 m, the bogies stand 12.83 m apart on 1.8 m", (unit) => {
    const { bounds, leaves } = COACH[unit];
    expect(bounds(/^body\/right-skin\//, "red").min[1]).toBeCloseTo(0.305, 2);
    const xs = [...new Set(leaves.filter((l) => /wheelset/.test(l.id) && l.material === "wheel").map((l) => ((l.min![0]! + l.max![0]!) / 2).toFixed(2)))].map(Number).sort((a, b) => a - b);
    expect(xs.length).toBe(4);
    expect(xs[1]! - xs[0]!).toBeCloseTo(1.8, 1);
    expect(xs[2]! - xs[0]!).toBeCloseTo(12.83, 1);
  });

  it("has a gangway frame, bellows and the centre buffer at both ends, one door a side at the same end", () => {
    const { bounds, mesh } = COACH.second;
    for (const [end, s] of [["front-end", 1], ["rear-end", -1]] as const) {
      const frame = bounds(new RegExp(`^${end}/gangway/face-frame/`), "frameSteel");
      expect(frame.max[1]).toBeGreaterThan(3.05);
      expect(frame.max[2]! - frame.min[2]!).toBeCloseTo(1.0, 1);
      expect(s * (s > 0 ? frame.max[0]! : frame.min[0]!)).toBeLessThanOrEqual(9.2);
      bounds(new RegExp(`^${end}/gangway/bellows/`), "bellows");
      bounds(new RegExp(`^${end}/buffer/`), "couplerDark");
    }
    expect(mesh.animations().filter((c) => c.drive.drive === "door").length).toBe(2);
    for (const side of ["right", "left"]) expect(bounds(new RegExp(`^body/${side}-side/door/leaf/`)).min[0]).toBeGreaterThan(7.5);
  });

  it.each(UNITS)("%s: 16,000 triangles at most, centred, no face on another", (unit) => {
    const { mesh, bounds } = COACH[unit];
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(Math.abs(bounds(/^body\/left-skin\//).min[2]! + bounds(/^body\/right-skin\//).max[2]!)).toBeLessThan(0.0015);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });

  it("keeps the roof plain blue from afar, not glass that reflects the sky", () => {
    const low = buildLodModel(DESIGNS.get(ID)!);
    const glb = parseGlb(low.toGlb(ID));
    const roof = collectTriangles(glb.json, glb.bin).filter((t) => t.material === "panorama");
    expect(roof.length).toBe(4);
    expect((low as unknown as { palette: Record<string, MaterialSpec> }).palette.panorama!.glass).toBeUndefined();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
  });
});
