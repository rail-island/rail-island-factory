// What makes the NS 1300 recognisable, measured on photographs (generator/ns1300Body.ts, ns1300Gear.ts,
// assets/ns-1300/SOURCES.md): the vee of its leaning face between round corners, the cab narrowing in plan, the
// skirt stepping down round the buffer beam, the wide buffer plates standing clear, the filled bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { ns1300, ns1300Lod } from "../generator/nl1300.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("NS 1300", () => {
  let nodes: LeafNode[];
  let tris: { p: number[][]; n: number[]; mat: string }[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The outermost surface along `axis` (towards +) met by a line at the other two coordinates. */
  const reach = (axis: 0 | 2, other: number, y: number, sign = 1): number => {
    const o = axis === 0 ? 2 : 0;
    let best = -Infinity;
    for (const { p: [a, b, c] } of tris) {
      const d = (b![1]! - c![1]!) * (a![o]! - c![o]!) + (c![o]! - b![o]!) * (a![1]! - c![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((b![1]! - c![1]!) * (other - c![o]!) + (c![o]! - b![o]!) * (y - c![1]!)) / d;
      const v = ((c![1]! - a![1]!) * (other - c![o]!) + (a![o]! - c![o]!) * (y - c![1]!)) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) best = Math.max(best, sign * (u * a![axis]! + v * b![axis]! + (1 - u - v) * c![axis]!));
    }
    return best;
  };
  const load = (livery: string): void => {
    const m = ns1300({ livery });
    const { json, bin } = parseGlb(m.toGlb("test"));
    tris = collectTriangles(json, bin).map((t) => ({ p: t.p as unknown as number[][], n: t.n[0] as unknown as number[], mat: t.material }));
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
  };
  beforeAll(() => load("yellowGrey"));

  it("is 18.95 m over the buffers, centred, with its front pantograph down and the rear one up", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(18.95, 2);
    expect(Math.abs(all.max[0]! + all.min[0]!)).toBeLessThan(1e-5);
    expect(all.max[2]!).toBeLessThanOrEqual(1.56);
    expect(all.min[2]!).toBeGreaterThanOrEqual(-1.56);
    expect(box(/^roof-equipment\/front-pantograph\//).max[1]!).toBeLessThan(4.5);
    expect(box(/^roof-equipment\/rear-pantograph\//).max[1]!).toBeGreaterThan(5.5);
  });

  it("leans its face back, folds it into a shallow vee and rounds it into sides that run in toward it", () => {
    expect(reach(0, 0.5, 1.5)).toBeGreaterThan(8.85);
    expect(reach(0, 0.45, 2.3) - reach(0, 0.45, 3.28)).toBeGreaterThan(0.07);
    for (const s of [-1, 1]) {
      expect(reach(0, 0, 2.2) - reach(0, s * 0.99, 2.2), "the vee").toBeGreaterThan(0.045);
      expect(reach(0, s * 0.99, 2.2) - reach(0, s * 1.3, 2.2), "the round corner").toBeGreaterThan(0.12);
      expect(reach(2, 7.0, 2.2, s) - reach(2, 8.35, 2.2, s), "the cab narrows").toBeGreaterThan(0.1);
    }
    // no brow: the dome goes on from the face without a step
    expect(reach(0, 0, 3.3) - reach(0, 0, 3.262)).toBeLessThan(0.005);
    expect(tris.some((t) => t.mat === "glass" && t.n[0]! > 0.9 && t.p.every((q) => Math.abs(q[2]!) < 1.0))).toBe(true);
  });

  it("drops the skirt below the cabs, from the sole bar in a curve down round the corners", () => {
    for (const e of ["front", "rear"]) for (const s of ["right", "left"]) {
      const k = box(new RegExp(`^body/${s}-side/${e}-skirt/`));
      expect(k.min[1]!).toBeCloseTo(0.61, 2);
      expect(Math.max(Math.abs(k.min[0]!), Math.abs(k.max[0]!))).toBeGreaterThan(8.8);
      expect(box(new RegExp(`^body/${s}-side/sole-bar/`)).min[1]!).toBeCloseTo(1.0, 2);
    }
    for (const s of [-1, 1]) {
      expect(reach(2, 8.0, 0.75, s), "the skirt at the cab").toBeGreaterThan(1.3);
      expect(reach(0, s * 0.5, 0.75), "the apron under the beam").toBeGreaterThan(8.7);
    }
  });

  it("stands wide buffer plates clear of the beam, in another paint", () => {
    for (const s of ["right", "left"]) {
      const head = box(new RegExp(`^running-gear/front-headstock/buffers/${s}/head/`));
      expect(head.max[2]! - head.min[2]!).toBeGreaterThan(0.6);
      expect(head.max[1]! - head.min[1]!).toBeGreaterThan(0.33);
      expect(head.min[0]! - box(/^running-gear\/front-headstock\/beam\//).max[0]!).toBeGreaterThan(0.45);
    }
    expect(tris.some((t) => t.mat === "bufferPlate")).toBe(true);
  });

  it("writes the number toward the right end and the logo toward the left as seen, on both sides", () => {
    for (const [side, s] of [["right", 1], ["left", -1]] as const) {
      const n = box(new RegExp(`^body/${side}-side/number/`)), l = box(new RegExp(`^body/${side}-side/logo/`));
      expect(s * (n.min[0]! + n.max[0]!) / 2).toBeCloseTo(4.72, 1);
      expect(s * (l.min[0]! + l.max[0]!) / 2).toBeCloseTo(-3.81, 1);
      expect(l.max[0]! - l.min[0]!).toBeGreaterThan(3);
    }
  });

  it("fills its bogies and leaves the ballast visible between them", () => {
    for (const part of ["springs", "brake-gear", "arms"]) for (const s of ["right", "left"]) box(new RegExp(`^running-gear/bogies/front-bogie/${s}-gear/${part}/`));
    for (const e of ["front", "rear"]) expect(box(new RegExp(`^running-gear/bogies/${e}-bogie/wheelset`)).min[1]!).toBeCloseTo(0, 5);
    for (let x = 1.52; x < 7.7; x += 0.1) for (const s of [-1, 1]) expect(Math.max(reach(2, x, 0.6, s), reach(2, x, 0.85, s)), `gear at ${x.toFixed(1)}`).toBeGreaterThan(0.95);
    expect(Math.max(reach(2, 0, 0.5), reach(2, 0, 0.8))).toBe(-Infinity);
  });

  it("gives each livery its period's equipment", () => {
    for (const part of ["lamp-bar", "top-headlight"]) box(new RegExp(`^body/front-face/${part}/`));
    expect(nodes.some((n) => /headlamp\/|\/emblem\//.test(n.id.replace("top-headlight", "")))).toBe(false);
    load("blue");
    for (const e of ["front", "rear"]) {
      box(new RegExp(`^body/${e}-face/emblem/`));
      for (const s of ["right", "left"]) { const l = box(new RegExp(`^body/${e}-face/${s}-headlamp/`)); expect(l.max[1]! - l.min[1]!).toBeGreaterThan(0.4); }
    }
    expect(nodes.some((n) => /lamp-bar\/|top-headlight\/|\/logo\//.test(n.id))).toBe(false);
    load("yellowGrey");
  });

  it("draws both liveries and the distant model inside their budgets, without overlapping faces", () => {
    for (const livery of ["blue", "yellowGrey"]) {
      const m = ns1300({ livery }), lod = ns1300Lod({ livery });
      expect(m.triangleCount(), livery).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(m.toGlb("test")), livery).toEqual([]);
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("test")), `${livery} LOD`).toEqual([]);
    }
  });
});
