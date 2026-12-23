// What makes the DNT class 184.5 recognisable (docs/models/mainline-electrics.md, assets/dnt-184/SOURCES.md): an upright
// waist under a leaning screen and a rounded brow, pairs of large round lamps set inboard, the white V over the
// number plate, the louvred hood and the square box over the cab, and three framed bogies with tall coil springs.
import { beforeAll, describe, expect, it } from "vitest";
import { DNT184_LIVERIES, dnt184, dnt184Lod } from "../generator/dnt184.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LIVERIES = ["dnt1845", "dnt1845No1", "dnt1845No2"] as const;
interface Built { glb: Uint8Array; nodes: LeafNode[]; tris: Array<{ p: number[][]; material: string }>; count: number }

describe("DNT 184.5", () => {
  const built = {} as Record<(typeof LIVERIES)[number], Built>;
  beforeAll(() => {
    for (const livery of LIVERIES) {
      const m = dnt184({ livery });
      const glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      built[livery] = { glb, nodes: leaves(m.sourceTree("x", "x").root), tris: collectTriangles(json, bin) as never, count: m.triangleCount() };
    }
  });
  const box = (re: RegExp, b: Built = built.dnt1845) => {
    const g = b.nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The foremost surface along an axis (0: seen from ahead at (z, y); 2: from the right at (x, y)): material and depth. */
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

  it("stands upright at the waist, leans at the screens and overhangs them with a rounded brow", () => {
    const at = (y: number, z = 0.5) => seen(built.dnt1845, 0, z, y).d;
    expect(Math.abs(at(1.9) - at(2.23))).toBeLessThan(0.03);
    const lean = (at(2.7) - at(3.35)) / 0.65;
    expect(lean).toBeGreaterThan(0.42);
    expect(lean).toBeLessThan(0.56);
    // the brow's lip stands ahead of the screens' leaning line
    expect(at(3.49)).toBeGreaterThan(at(3.35) - 0.14 * lean + 0.03);
    // rounded corners, not a wedge: nearly flat across the screens, then falling away
    expect(at(1.9, 0.3) - at(1.9, 0.9)).toBeLessThan(0.08);
    expect(at(1.9, 0.9) - at(1.9, 1.4)).toBeGreaterThan(0.15);
  });

  it("sets pairs of large round lamps inboard, above the number plate", () => {
    const plate = box(/^front-cab\/fittings\/number-plate/);
    for (const s of ["left", "right"]) {
      const lamp = box(new RegExp(`^front-cab/fittings/lamp-${s}`)), tail = box(new RegExp(`^front-cab/fittings/tail-lamp-${s}`));
      for (const l of [lamp, tail]) {
        expect(l.max[1]! - l.min[1]!).toBeGreaterThan(0.21);
        expect(l.min[1]!).toBeGreaterThan(plate.max[1]!);
        expect(Math.max(Math.abs(l.min[2]!), Math.abs(l.max[2]!))).toBeLessThan(1.08);
      }
      expect(Math.abs(tail.min[2]! + tail.max[2]!)).toBeGreaterThan(Math.abs(lamp.min[2]! + lamp.max[2]!) + 0.4);
    }
  });

  it("paints the white V over the dark field, on the ends and the sides", () => {
    for (const livery of LIVERIES) {
      const b = built[livery];
      for (const s of [-1, 1]) {
        expect(seen(b, 0, s * 1.0, 2.1).mat, livery).toBe("white");
        expect(seen(b, 0, s * 0.42, 1.88).mat, livery).toBe("white");
        expect(seen(b, 0, s * 0.8, 1.92).mat, livery).toBe("field");
        expect(seen(b, 2, s * 5, 2.09).mat, livery).toBe("white");
        expect(seen(b, 2, s * 0.6, 1.42).mat, livery).toBe("white");
        expect(seen(b, 2, s * 5, 1.93).mat, livery).toBe("field");
      }
      expect(seen(b, 0, 0.28, 2.0).mat, livery).toBe("blue");
    }
  });

  it("carries a louvred hood between the collectors and a square box over each cab", () => {
    const hood = box(/^roof-equipment\/hood\/walls/);
    expect(hood.max[0]! - hood.min[0]!).toBeCloseTo(8.04, 2);
    for (const s of ["left", "right"]) expect(built.dnt1845.nodes.filter((n) => n.id.startsWith(`roof-equipment/hood/${s}-louvres/`)).length).toBeGreaterThanOrEqual(1);
    for (const e of ["front", "rear"]) {
      const b = box(new RegExp(`^roof-equipment/${e}-equipment/cab-box`));
      expect(b.max[1]).toBeGreaterThan(4.4);
      expect(b.max[2]! + b.min[2]!).toBeLessThan(-0.5);
    }
  });

  it("puts a frame reaching low and tall coil springs on all three bogies", () => {
    for (const name of ["front", "middle", "rear"]) {
      const spring = box(new RegExp(`^bogies/${name}-bogie/pivot-springs/.*`)), frame = box(new RegExp(`^bogies/${name}-bogie/frame/`));
      expect(spring.max[2]).toBeGreaterThan(1.4);
      expect(frame.min[1]).toBeLessThan(0.2);
      expect(frame.max[1]).toBeGreaterThan(0.95);
    }
  });

  it("carries a photographed number in each livery", () => {
    expect(LIVERIES.map((l) => DNT184_LIVERIES[l].number)).toEqual(["184 503-1", "184 501-5", "184 502-3"]);
  });

  it("stays in its budget without flicker, near and far", () => {
    for (const livery of LIVERIES) {
      expect(built[livery].count, livery).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(built[livery].glb), livery).toEqual([]);
      const lod = dnt184Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
    }
  });
});
