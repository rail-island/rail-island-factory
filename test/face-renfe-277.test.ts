// What makes the Renfe 277 "Inglesa" recognisable, measured on seven photographs solved together
// (generator/es277Body.ts, assets/renfe-277/SOURCES.md): a short, tall bonnet with a flat bowed face reaching up
// to the screens, a big clear headlamp on it, two broad screens, and no door under the cab's side window.
import { beforeAll, describe, expect, it } from "vitest";
import { renfe277, renfe277Lod } from "../generator/es277.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of ["green", "blue"])
  describe(`Renfe 277, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = renfe277({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
    });

    it("carries a short, tall bonnet up to the screens' foot", () => {
      const b = box(/^front-end\/bonnet\//), s = box(/^front-end\/screens\/left-screen\/glass/);
      expect(b.max[1]!).toBeCloseTo(3.47, 1);
      // from the screens' foot to the face: 2.3 m, not 2.8
      expect(faceAt(tris, 2.5) - s.max[0]!).toBeLessThan(2.4);
      expect(s.min[1]!).toBeGreaterThan(3.3);
    });

    it("sets two broad screens with their outer corners round", () => {
      for (const side of ["left", "right"]) {
        const g = box(new RegExp(`^front-end/screens/${side}-screen/glass`));
        expect(g.max[2]! - g.min[2]!).toBeGreaterThan(1.0);
        // they end before the cab's corner
        expect(Math.max(Math.abs(g.min[2]!), Math.abs(g.max[2]!))).toBeLessThan(1.26);
      }
    });

    it("has a big clear headlamp in a slim rim", () => {
      const lens = box(/^front-end\/face\/headlamp\/lens/, "lampHead"), rim = box(/^front-end\/face\/headlamp\/rim/);
      expect((lens.max[1]! - lens.min[1]!) / (rim.max[1]! - rim.min[1]!)).toBeGreaterThan(0.7);
      expect(rim.max[1]! - rim.min[1]!).toBeCloseTo(0.52, 1);
    });

    it("opens one door a side, into the machine room, and only a window at the cab", () => {
      const d = box(/^sides\/right-side\/machine-room-door/, "seam");
      expect(d.min[0]!).toBeCloseTo(-2.45, 2);
      expect(d.max[0]!).toBeCloseTo(-1.68, 2);
      for (const n of nodes.filter((q) => q.material === "seam" && /^sides\//.test(q.id))) expect(Math.abs(n.min![0]!)).toBeLessThan(5);
      expect(box(/^sides\/right-side\/front-cab-window\/slider/, "glass").min[1]!).toBeGreaterThan(2.9);
    });

    it("runs on standard-gauge wheels: both rail heads lie under its treads", () => {
      // The game's rail heads span 0.718 to 0.798 m off the centreline; the tyres once stood on the Iberian gauge, 0.80 out.
      for (const s of [-1, 1]) {
        const z = tris.flatMap((t) => t.p).filter((q) => q[1]! < 0.005 && q[2]! * s > 0).map((q) => Math.abs(q[2]!));
        expect(z.length).toBeGreaterThan(0);
        expect(Math.min(...z)).toBeLessThanOrEqual(0.717);
        expect(Math.max(...z)).toBeGreaterThanOrEqual(0.8);
      }
    });

    it("stands in the middle of the track and paints no face over another", () => {
      const z = tris.flatMap((t) => t.p.map((q) => q[2]!)), x = tris.flatMap((t) => t.p.map((q) => q[0]!));
      expect(Math.max(...z) + Math.min(...z)).toBeCloseTo(0, 5);
      expect(Math.max(...x) - Math.min(...x)).toBeCloseTo(20.567, 3);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const low = renfe277Lod({ livery });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low.toGlb("test"))).toEqual([]);
    });
  });

/** How far the body's paint reaches forward at height y. */
function faceAt(tris: Tri[], y: number): number {
  let best = -Infinity;
  for (const t of tris) {
    if (t.material !== "body" && t.material !== "line") continue;
    for (let i = 0; i < 3; i++) {
      const a = t.p[i]!, b = t.p[(i + 1) % 3]!;
      if ((a[1]! - y) * (b[1]! - y) > 0 || a[1] === b[1] || Math.abs(a[2]!) > 0.2) continue;
      best = Math.max(best, a[0]! + ((b[0]! - a[0]!) * (y - a[1]!)) / (b[1]! - a[1]!));
    }
  }
  return best;
}
