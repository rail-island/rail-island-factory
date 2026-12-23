// What makes the DB class 103 recognisable (docs/models/germany-trains.md, assets/db-103/SOURCES.md): the egg shaped
// nose with a wide wrapped windscreen, the short cab side window with its slanted front edge and divider, two rows of
// louvres, and a dense band of running gear under the skirt.
import { beforeAll, describe, expect, it } from "vitest";
import { BR103_LIVERIES, db103, db103Lod } from "../generator/deBr103.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LIVERIES = ["tee", "orientRed", "trafficRed"] as const;
interface Built { glb: Uint8Array; nodes: LeafNode[]; tris: Array<{ p: number[][]; material: string }>; count: number }

describe("DB 103", () => {
  const built = {} as Record<(typeof LIVERIES)[number], Built>;
  beforeAll(() => {
    for (const livery of LIVERIES) {
      const m = db103({ livery }), glb = m.toGlb("test"), { json, bin } = parseGlb(glb);
      built[livery] = { glb, nodes: leaves(m.sourceTree("x", "x").root), tris: collectTriangles(json, bin) as never, count: m.triangleCount() };
    }
  });
  const box = (re: RegExp, b: Built = built.tee) => {
    const g = b.nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The foremost surface along an axis (0: from ahead at (z, y); 2: from the right at (x, y)): material and depth. */
  const seen = (b: Built, axis: 0 | 2, u0: number, y: number): { mat: string; d: number } => {
    const o = 2 - axis;
    let best = { mat: "", d: -Infinity };
    for (const { p: [a, q, c], material } of b.tris) {
      const d = (q![o]! - a![o]!) * (c![1]! - a![1]!) - (c![o]! - a![o]!) * (q![1]! - a![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((u0 - a![o]!) * (c![1]! - a![1]!) - (c![o]! - a![o]!) * (y - a![1]!)) / d;
      const v = ((q![o]! - a![o]!) * (y - a![1]!) - (u0 - a![o]!) * (q![1]! - a![1]!)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = a![axis]! + u * (q![axis]! - a![axis]!) + v * (c![axis]! - a![axis]!);
      if (at > best.d) best = { mat: material, d: at };
    }
    return best;
  };

  it("wraps a wide, tall windscreen round the egg shaped nose", () => {
    const pane = box(/^body\/front-cab\/skin\/windscreen-(left|right)/);
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.8);
    expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.48);
    expect(pane.min[1]!).toBeLessThan(2.92);
    // its ends lie well behind its middle
    expect(seen(built.tee, 0, 0.1, 3.0).d - seen(built.tee, 0, 0.9, 3.0).d).toBeGreaterThan(0.25);
    // foremost at the waist, falling back to the sill and further to the head
    const at = (y: number): number => seen(built.tee, 0, 0.32, y).d;
    expect(at(1.9) - at(2.8)).toBeGreaterThan(0.15);
    expect(at(2.8) - at(3.5)).toBeGreaterThan(0.3);
  });

  it("gives the cab a short side window with a slanted front edge and a divider", () => {
    const frame = box(/^body\/front-cab\/skin\/cab-window-frame/);
    const long = frame.max[0]! - frame.min[0]!, high = frame.max[1]! - frame.min[1]!;
    expect(long).toBeLessThan(1.05);
    expect(long / high).toBeLessThan(1.8);
    const on = (x: number, y: number): string => seen(built.tee, 2, x, y).mat;
    expect(on(8.72, 2.95)).toBe("glass");
    expect(on(8.72, 3.38)).not.toBe("glass");
    expect(on(8.0, 3.35)).toBe("glass");
    expect(on(8.4, 3.16)).toBe("frame");
  });

  it("carries five louvred bays in two rows between the doors", () => {
    for (const s of ["left", "right"]) for (let i = 1; i <= 5; i++) for (const r of ["lower", "upper"]) box(new RegExp(`^body/sides/${s}-side/louvre-${i}-${r}/slats`));
    expect(box(/^body\/sides\/right-side\/louvre-/).max[0]).toBeCloseTo(5.435, 2);
  });

  it("stands on bogies 9.6 m apart whose gear fills the band under the skirt", () => {
    const front = box(/^running-gear\/bogies\/front-bogie\/wheelset/), rear = box(/^running-gear\/bogies\/rear-bogie\/wheelset/);
    const centre = (b: typeof front): number => (b.max[0]! + b.min[0]!) / 2;
    expect(centre(front) - centre(rear)).toBeCloseTo(9.6, 1);
    for (const part of ["frame", "brake-cylinders", "dampers", "sand-boxes"]) expect(box(new RegExp(`^running-gear/bogies/front-bogie/${part}`)).max[1]!).toBeGreaterThan(0.6);
    // looking from the side just under the skirt, equipment and not a wheel stands at most places
    let gear = 0, n = 0;
    for (let x = 1.4; x < 8; x += 0.1, n++) if (seen(built.trafficRed, 2, x, 0.7).d > 0.85) gear++;
    expect(gear / n).toBeGreaterThan(0.9);
  });

  it("wears each livery as its photograph shows, with a photographed long-cab number", () => {
    expect(LIVERIES.map((l) => BR103_LIVERIES[l]!.look.number)).toEqual(["103 237-4", "103 228-3", "103 233-3"]);
    const on = (l: (typeof LIVERIES)[number], z: number, y: number): string => seen(built[l], 0, z, y).mat;
    expect(on("tee", 0.6, 1.9)).toBe("red");
    expect(on("tee", 0.6, 2.3)).toBe("beige");
    expect(seen(built.tee, 2, 2.0, 1.12).mat).toBe("skirt");
    expect(on("orientRed", 0.6, 2.3)).toBe("panel");
    expect(on("trafficRed", 0.6, 2.15)).toBe("white");
    expect(built.tee.nodes.some((n) => n.id.startsWith("running-gear/front-end/apron"))).toBe(true);
    expect(built.orientRed.nodes.some((n) => n.id.startsWith("running-gear/front-end/apron"))).toBe(false);
  });

  it("stays in its budget without flicker, near and far", () => {
    for (const livery of LIVERIES) {
      expect(built[livery].count, livery).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(built[livery].glb), livery).toEqual([]);
      const lod = db103Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
    }
  });
});
