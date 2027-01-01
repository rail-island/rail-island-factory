// What makes the SNCF CC 7100 recognisable, measured on photographs (generator/frCc7100Body.ts, frCc7100Gear.ts,
// assets/sncf-cc7100/SOURCES.md): the brow round the cab, the big ringed lamps in the aluminium band, the cheeks that
// end at the beam, the twin horns, the number behind one cab on both sides, the filled three-axle bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { sncfCc7100, sncfCc7100Lod } from "../generator/frCc7100.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("SNCF CC 7100", () => {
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
  beforeAll(() => {
    const m = sncfCc7100();
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    const { json, bin } = parseGlb(m.toGlb("test"));
    tris = collectTriangles(json, bin).map((t) => ({ p: t.p as unknown as number[][], n: t.n[0] as unknown as number[], mat: t.material }));
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
  });

  it("is 18.92 m over the buffers, centred, inside the gauge with its pantograph down", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(18.92, 3);
    expect(Math.abs(all.max[0]! + all.min[0]!)).toBeLessThan(1e-5);
    expect(Math.abs(all.max[2]! + all.min[2]!)).toBeLessThan(1e-5);
    expect(all.max[2]!).toBeLessThanOrEqual(1.55);
    expect(box(/^roof-equipment\/front-pantograph\//).max[1]!).toBeLessThan(4.35);
    expect(box(/^roof-equipment\/rear-pantograph\//).max[1]!).toBeGreaterThan(5.5);
  });

  it("carries the brow out over the screens, round the corners and along the cab's sides, dark underneath", () => {
    for (const z of [-0.9, -0.5, 0.5, 0.9]) expect(reach(0, z, 3.311) - reach(0, z, 3.28), `over the screens at ${z}`).toBeGreaterThan(0.025);
    for (const z of [-1.3, 1.3]) expect(reach(0, z, 3.311) - reach(0, z, 3.28), `round the corner at ${z}`).toBeGreaterThan(0.025);
    for (const x of [-7.9, -7.2, -6.4, 6.4, 7.2, 7.9]) for (const s of [-1, 1]) expect(reach(2, x, 3.311, s) - 1.484, `along the side at ${x}`).toBeGreaterThan(0.025);
    const under = tris.filter((t) => t.mat === "shade" && t.n[1]! < -0.9 && t.p.every((q) => Math.abs(q[1]! - 3.3) < 0.002));
    expect(Math.max(...under.flatMap((t) => t.p.map((q) => q[0]!)))).toBeGreaterThan(8.68);
    expect(Math.min(...under.flatMap((t) => t.p.map((q) => Math.abs(q[0]!))))).toBeLessThan(6.1);
  });

  it("sets ringed lamps out of the band, the small markers in drums at the corners", () => {
    for (const e of ["front", "rear"]) for (const s of ["right", "left"]) {
      const lamp = box(new RegExp(`^body/${e}-face/lamps/${s}/headlamp/`)), drum = box(new RegExp(`^body/${e}-face/lamps/${s}/marker-lamp/`));
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.43);
      expect(Math.max(Math.abs(lamp.max[0]!), Math.abs(lamp.min[0]!)) - 8.76).toBeGreaterThan(0.08);
      expect(Math.abs((drum.max[2]! + drum.min[2]!) / 2)).toBeCloseTo(1.175, 2);
    }
  });

  it("ends the cheeks at the beam, rising to the sill ahead of the bogies, with no apron under the beam", () => {
    const cheek = box(/^body\/front-face\/right-cheek\//);
    expect(cheek.min[1]!).toBeCloseTo(0.93, 2);
    expect(cheek.min[0]!).toBeGreaterThan(7.4);
    const low = tris.filter((t) => t.mat === "body" && t.p.every((q) => q[1]! < 0.86 && Math.abs(q[2]!) < 1.25));
    expect(low).toEqual([]);
  });

  it("writes the number behind cab 1's door and SNCF ahead of cab 2's, on both sides", () => {
    for (const s of ["right", "left"]) {
      expect(box(new RegExp(`^body/${s}-side/number/`)).min[0]!, s).toBeGreaterThan(4.2);
      expect(box(new RegExp(`^body/${s}-side/sncf/`, "i")).max[0]!, s).toBeLessThan(-4.2);
    }
  });

  it("stands two horns on each cab and the machine room's lid over a slot", () => {
    const horns = box(/^body\/roof\/horns\//);
    expect(horns.max[0]!).toBeGreaterThan(8.5);
    expect(horns.min[0]!).toBeLessThan(-8.5);
    expect(horns.min[1]!).toBeGreaterThan(3.6);
    expect(box(/^body\/roof\/lid\//).max[1]!).toBeCloseTo(3.8, 2);
    expect(tris.some((t) => t.mat === "louvre" && Math.abs(t.p[0]![2]!) > 1.3)).toBe(true);
  });

  it("fills its bogies: unequal axles, a deep frame, boxes, springs, brake gear, the step box", () => {
    const xs = [7.06, 4.81, 2.25];
    for (const part of ["sand-box", "springs", "brake-gear", "step-box", "arms", "rail-guard"]) for (const s of ["right", "left"]) box(new RegExp(`^running-gear/bogies/front-bogie/${s}-gear/${part}/`));
    const frame = box(/^running-gear\/bogies\/front-bogie\/frame\//);
    expect(frame.max[1]!).toBeGreaterThan(1.1);
    expect(frame.min[1]!).toBeLessThan(0.36);
    // the wheels stand on a flat on the rail, 0.625 m about the axle
    for (const e of ["front", "rear"]) expect(box(new RegExp(`^running-gear/bogies/${e}-bogie/wheelset`)).min[1]!).toBeCloseTo(0, 5);
    for (const x of xs) expect(reach(2, x, 0.62), `axle box at ${x}`).toBeGreaterThan(1.35);
    // between the axles something of the frame or its gear stands outside the wheels everywhere along the bogie
    for (let x = 1.52; x < 8.3; x += 0.1) expect(Math.max(reach(2, x, 0.6), reach(2, x, 0.85)), `gear at ${x.toFixed(1)}`).toBeGreaterThan(0.95);
  });

  it("draws both liveries and the distant model without overlapping faces", () => {
    for (const livery of ["blue", "green"]) {
      expect(findCoplanarOverlaps(sncfCc7100({ livery }).toGlb("test")), livery).toEqual([]);
      const lod = sncfCc7100Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("test")), `${livery} LOD`).toEqual([]);
    }
  });
});
