// What makes the CD green and white coaches recognisable (docs/models/cd-green-white.md, assets/cd-green-white/SOURCES.md).

import { describe, expect, it } from "vitest";
import { cdGreenWhiteCoach, cdGreenWhiteCoachFar, CD_BLUE, CD_BLUE_VARIANTS, GREEN_WHITE_PARAMS } from "../generator/cdGreenWhiteCoach";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-cd-green-white-coach";
const VARIANTS = GREEN_WHITE_PARAMS[0]!.values.map((v) => v.value);
const COACHES: Array<[string, string]> = [...VARIANTS.map((v): [string, string] => [v, "greenWhite"]), ...CD_BLUE_VARIANTS.map((v): [string, string] => [v, "cdBlue"])];
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
type Built = { m: ReturnType<typeof cdGreenWhiteCoach>; glb: ReturnType<typeof toGlb>; tris: ReturnType<typeof readTriangles>; nodes: LeafNode[] };
const cache = new Map<string, Built>();
const built = (variant: string, livery = "greenWhite"): Built => {
  const key = `${variant}/${livery}`;
  if (!cache.has(key)) {
    const m = cdGreenWhiteCoach({ variant, livery });
    const glb = toGlb(ID, m);
    cache.set(key, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "CD Green-White Coach").root) });
  }
  return cache.get(key)!;
};
const under = (b: Built, id: string) => b.nodes.filter((n) => n.id.startsWith(`${id}/`) && n.min);
const lo = (ns: LeafNode[], k: number) => Math.min(...ns.map((n) => n.min![k]!));
const hi = (ns: LeafNode[], k: number) => Math.max(...ns.map((n) => n.max![k]!));

describe("the CD green and white coaches", () => {
  // regression: the frames were 8 cm wide grey rectangles with sharp corners
  it.each(VARIANTS)("%s: every window has a thin frame with rounded corners", (v) => {
    const b = built(v);
    for (const s of ["right", "left"])
      for (let k = 1; under(b, `body/${s}-side/window-${k}/frame`).length; k++) {
        const [f, g] = [under(b, `body/${s}-side/window-${k}/frame`), under(b, `body/${s}-side/window-${k}/glass`)];
        expect(lo(g, 0) - lo(f, 0), `${s} ${k}`).toBeLessThan(0.06);
        const [x, y] = [lo(f, 0), lo(f, 1)];
        const near = b.tris.filter((t) => t.material === "frame").flatMap((t) => t.p).filter((p) => (s === "right" ? p[2] > 0 : p[2] < 0) && Math.hypot(p[0] - x, p[1] - y) < 0.03);
        expect(near, `${s} ${k}`).toEqual([]);
      }
  });

  // regression: the bogies were flat bars with bare pale wheels, and no step had its yellow edge
  it.each(VARIANTS)("%s: springs outside the wheels, black gangway rollers, yellow step edges", (v) => {
    const { tris } = built(v);
    for (const e of [-1, 1]) {
      expect(tris.some((t) => t.material === "spring" && t.p.every((p) => p[0] * e > 6 && p[2] > 0.8))).toBe(true);
      const rubber = tris.filter((t) => t.material === "rubber" && t.p.every((p) => p[0] * e > 11.9 && p[1] > 1.19)).flatMap((t) => t.p);
      expect(Math.max(...rubber.map((p) => p[2])) - Math.min(...rubber.map((p) => p[2]))).toBeGreaterThan(1.7);
      expect(Math.max(...rubber.map((p) => p[1]))).toBeGreaterThan(3.3);
      expect(tris.some((t) => t.material === "tread" && t.p.every((p) => p[0] * e > 4 && p[1] < 1))).toBe(true);
    }
  });

  // regression: the luggage section carried neither the lettering nor the pictograms
  it("letters the blue BDs with Ceske drahy, a bicycle and a suitcase before the luggage door", () => {
    const b = built("bds", "cdBlue");
    for (const s of ["right", "left"]) {
      const door = under(b, `body/${s}-side/door-3`);
      const at = (id: string) => under(b, `body/${s}-side/${id}`);
      for (const id of ["bicycle-sign", "luggage-sign", "emblem"]) {
        expect(at(id).length, `${s} ${id}`).toBeGreaterThan(0);
        expect(hi(at(id), 0), `${s} ${id}`).toBeLessThan(lo(door, 0));
      }
      expect(hi(at("bicycle-sign"), 1) - lo(at("bicycle-sign"), 1)).toBeCloseTo(0.84, 1);
      expect(hi(at("emblem/wordmark"), 0) - lo(at("emblem/wordmark"), 0)).toBeGreaterThan(1.3);
      // the bicycle stands to the reader's left of the suitcase
      const left = s === "right" ? 1 : -1;
      expect((lo(at("luggage-sign"), 0) - lo(at("bicycle-sign"), 0)) * left).toBeGreaterThan(0);
    }
    expect(under(built("bds"), "body/right-side/bicycle-sign")).toEqual([]);
  });

  it("closes the Ds's far end on the right side: a narrow light, no door", () => {
    const b = built("ds");
    expect(under(b, "body/right-side/door-4")).toEqual([]);
    expect(lo(under(b, "body/right-side/window-5/glass"), 0)).toBeGreaterThan(10.8);
  });

  it("paints the blue coaches' end arch as the roof, the green ones' green", () => {
    const arch = (b: Built) => new Set(b.tris.filter((t) => t.p.some((p) => p[1] > 3.6) && t.p.every((p) => Math.abs(p[0]) > 11.99 && Math.abs(p[0] - t.p[0]![0]) < 1e-4)).map((t) => t.material));
    expect(arch(built("b"))).toContain("green");
    expect(arch(built("b", "cdBlue"))).toContain("roof");
    expect(arch(built("b", "cdBlue"))).not.toContain("navy");
  });

  it.each(COACHES)("%s %s stays within the budget, without overlaps or holes", (variant, livery) => {
    const { m, glb, tris } = built(variant, livery);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.04).filter((p) => p[1]! > 0.9)).toEqual([]);
    const low = cdGreenWhiteCoachFar({ variant, livery });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(toGlb(ID, low))).toEqual([]);
  });

  it("states the wordmark only where a photograph shows it", () => {
    expect(CD_BLUE_VARIANTS.filter((v) => CD_BLUE[v]!.mark === "wordmark")).toEqual(["bee", "bds"]);
  });
});
