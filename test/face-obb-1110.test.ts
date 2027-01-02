// What makes the OBB 1110 recognisable, measured on photographs (generator/atObb1110Body.ts, atObb1110Gear.ts,
// assets/obb-1110/SOURCES.md): the vee'd face with round corners and a leaning screen band, the roof's rim over it, the
// ledges, the big lamps in drums, the line falling ahead of the door, the filled three-axle bogies, short fat buffers.
import { beforeAll, describe, expect, it } from "vitest";
import { obb1110, obb1110Lod } from "../generator/atObb1110.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["firGreen", "bloodOrange"])("OBB 1110 %s", (livery) => {
  const orange = livery === "bloodOrange";
  let nodes: LeafNode[];
  let tris: { p: number[][]; n: number[]; mat: string }[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The outermost surface along `axis` (towards `sign`) met by a line at the other two coordinates, and its material. */
  const hit = (axis: 0 | 2, other: number, y: number, sign = 1): { d: number; mat: string } => {
    const o = axis === 0 ? 2 : 0;
    let best = { d: -Infinity, mat: "" };
    for (const { p: [a, b, c], mat } of tris) {
      const d = (b![1]! - c![1]!) * (a![o]! - c![o]!) + (c![o]! - b![o]!) * (a![1]! - c![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((b![1]! - c![1]!) * (other - c![o]!) + (c![o]! - b![o]!) * (y - c![1]!)) / d;
      const v = ((c![1]! - a![1]!) * (other - c![o]!) + (a![o]! - c![o]!) * (y - c![1]!)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = sign * (u * a![axis]! + v * b![axis]! + (1 - u - v) * c![axis]!);
      if (at > best.d) best = { d: at, mat };
    }
    return best;
  };
  const reach = (axis: 0 | 2, other: number, y: number, sign = 1): number => hit(axis, other, y, sign).d;
  beforeAll(() => {
    const m = obb1110({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    const { json, bin } = parseGlb(m.toGlb("test"));
    tris = collectTriangles(json, bin).map((t) => ({ p: t.p as unknown as number[][], n: t.n[0] as unknown as number[], mat: t.material }));
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
  });

  it("is 17.86 m over the buffers, centred, one pantograph up and one folded", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(17.86, 3);
    expect(Math.abs(all.max[0]! + all.min[0]!)).toBeLessThan(1e-5);
    // 3.09 m over the handrails, the two sides alike
    expect(Math.abs(all.max[2]! - all.min[2]! - 3.09)).toBeLessThan(0.01);
    expect(all.min[2]! + all.max[2]!).toBeCloseTo(0, 5);
    expect(box(/^roof-equipment\/front-pantograph\//).max[1]!).toBeLessThan(4.7);
    expect(box(/^roof-equipment\/rear-pantograph\//).max[1]!).toBeGreaterThan(5.5);
  });

  it("folds its face in the middle, rounds the corners and leans the screens back", () => {
    const wall = (z: number, y: number): number => reach(0, z, y);
    // two flat planes running back from the fold, then the corner
    expect(wall(0.02, 2.3) - wall(1.1, 2.3)).toBeGreaterThan(0.13);
    expect(wall(0.3, 2.35) - wall(0.6, 2.35)).toBeCloseTo(0.045, 2);
    expect(wall(1.1, 2.3) - wall(1.4, 2.3)).toBeGreaterThan(0.1);
    expect(wall(0.02, 2.6) - wall(0.02, 3.55)).toBeGreaterThan(0.12);
    for (const z of [-0.6, 0.6]) expect(hit(0, z, 2.95).mat).toMatch(/glass|chrome/);
  });

  it("carries the roof's rim out over the screens, round the corners and along the sides, dark underneath", () => {
    for (const z of [-0.9, -0.4, 0.4, 0.9]) expect(reach(0, z, 3.605) - reach(0, z, 3.57), `over the screens at ${z}`).toBeGreaterThan(0.03);
    for (const z of [-1.3, 1.3]) expect(reach(0, z, 3.605) - reach(0, z, 3.57), `round the corner at ${z}`).toBeGreaterThan(0.02);
    for (const x of [-7.1, 0, 7.1]) for (const s of [-1, 1]) expect(reach(2, x, 3.605, s) - reach(2, x, 3.57, s), `along the side at ${x}`).toBeGreaterThan(0.012);
    const under = tris.filter((t) => t.mat === "shade" && t.n[1]! < -0.9 && t.p.every((q) => Math.abs(q[1]! - 3.588) < 0.002));
    expect(Math.max(...under.flatMap((t) => t.p.map((q) => q[0]!)))).toBeGreaterThan(8.28);
  });

  it("stands the ledge off the face under the line, the lamps in deep drums with chromed rims, one tail lamp", () => {
    for (const z of [-0.5, 0.5]) expect(reach(0, z, 2.49) - reach(0, z, 2.44)).toBeGreaterThan(0.05);
    for (const s of ["right", "left"]) {
      const l = box(new RegExp(`^body/front-face/lamps/${s}-headlamp/`));
      expect(l.max[1]! - l.min[1]!).toBeGreaterThan(0.45);
      expect(l.max[0]! - reach(0, 1.15, 2.06)).toBeGreaterThan(0.12);
    }
    expect(box(/^body\/front-face\/lamps\/tail-lamp\//).max[2]!).toBeLessThan(-0.7);
    expect(box(/^body\/rear-face\/lamps\/tail-lamp\//).min[2]!).toBeGreaterThan(0.7);
    expect(box(/^body\/front-face\/lamps\/top-light\//).max[0]!).toBeGreaterThan(8.3);
  });

  it("drops the paint's lower line in an S ahead of the door, on both sides of both cabs", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      expect(hit(2, e * 7.2, 1.53, s).mat).toBe("line");
      expect(hit(2, e * 7.72, 1.44, s).mat).toBe("line");
      expect(hit(2, e * 7.8, 1.46, s).mat).toBe("body");
      expect(hit(2, e * 7.45, 1.4, s).mat).toBe("skirt");
    }
    expect(hit(0, 1.0, 1.28).mat).toBe("line");
  });

  it("orders the sides as photographed, the left the right turned about", () => {
    for (const s of [-1, 1]) {
      for (const x of [4.33, 1.06, -1.12, 7.15, -7.15]) expect(hit(2, s * x, 3.05, s).mat, `window at ${x}`).toBe("glass");
      for (const x of [5.48, 3.17, -3.25, -4.39, -5.52]) expect(["slat", "louvre"], `grille at ${x}`).toContain(hit(2, s * x, 3.05, s).mat);
    }
  });

  it("holds its buffer discs close to the apron on fat stocks", () => {
    const stock = tris.filter((t) => t.mat === "stock" && t.p.every((q) => q[0]! > 8 && q[2]! > 0)).flatMap((t) => t.p.map((q) => q[1]!));
    expect(Math.max(...stock) - Math.min(...stock)).toBeGreaterThan(0.28);
    const all = box(/^running-gear\/front-head\/buffers\/right\//);
    expect(reach(0, 0.875, 1.05 + 0.23)).toBeGreaterThan(8.85);
    expect(all.max[0]! - reach(0, 1.16, 1.15)).toBeLessThan(0.75);
  });

  it("fills its bogies: wheels on the rail, axle boxes, springs, pillars, damper, sand box", () => {
    for (const part of ["springs", "damper", "brakes", "sand-box"]) for (const s of ["right", "left"]) box(new RegExp(`^running-gear/bogies/front-bogie/${s}-gear/${part}/`));
    for (const e of ["front", "rear"]) expect(box(new RegExp(`^running-gear/bogies/${e}-bogie/wheelset`)).min[1]!).toBeCloseTo(0, 5);
    for (const x of [2.25, 4.3, 6.35]) expect(reach(2, x, 0.64), `axle box at ${x}`).toBeGreaterThan(1.25);
    for (let x = 1.5; x < 7.15; x += 0.1) expect(Math.max(reach(2, x, 0.6), reach(2, x, 0.85)), `gear at ${x.toFixed(1)}`).toBeGreaterThan(0.95);
  });

  it("slopes the middle hood into the roof and sets the resistor hoods on the 1110.500 alone", () => {
    const hood = box(/^body\/roof\/middle-hood\//);
    expect(hood.max[0]!).toBeCloseTo(2.12, 2);
    expect(tris.filter((t) => t.mat === "hood" && t.p.every((q) => q[1]! > 4.38)).flatMap((t) => t.p.map((q) => q[0]!)).filter((x) => Math.abs(x) < 3).every((x) => Math.abs(x) < 1.2)).toBe(true);
    expect(nodes.some((n) => /^roof-equipment\/front-resistor-hood\//.test(n.id))).toBe(orange);
  });

  it("draws the model and the distant one without overlapping faces", () => {
    expect(findCoplanarOverlaps(obb1110({ livery }).toGlb("test"))).toEqual([]);
    const lod = obb1110Lod({ livery });
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(lod.toGlb("test"))).toEqual([]);
  });
});
