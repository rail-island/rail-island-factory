// What makes the DB class 111 recognisable (docs/models/mainline-electrics.md, assets/db-111/SOURCES.md): a wide,
// nearly flat face with two large panes at one thin post, the third headlamp and the badge under it, round
// lamps in the body colour, and short two-panel grilles with paint between them and the windows.
import { beforeAll, describe, expect, it } from "vitest";
import { DB111_LIVERIES, db111, db111Lod } from "../generator/db111.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LIVERIES = ["db111", "db111Bb", "db111S"] as const;
interface Built { glb: Uint8Array; nodes: LeafNode[]; tris: Array<{ p: number[][]; material: string }>; count: number }

describe("DB 111", () => {
  const built = {} as Record<(typeof LIVERIES)[number], Built>;
  beforeAll(() => {
    for (const livery of LIVERIES) {
      const m = db111({ livery });
      const glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      built[livery] = { glb, nodes: leaves(m.sourceTree("x", "x").root), tris: collectTriangles(json, bin) as never, count: m.triangleCount() };
    }
  });
  const box = (re: RegExp, b: Built = built.db111) => {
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

  it("has a wide, nearly flat face, not a wedge", () => {
    const at = (z: number, y: number) => seen(built.db111, 0, z, y).d;
    for (const y of [1.8, 2.4]) {
      expect(at(0.3, y) - at(1.0, y)).toBeLessThan(0.12);
      expect(at(0.3, y) - at(1.0, y)).toBeGreaterThan(0);
    }
    expect(at(0.5, 2.4) - at(0.5, 3.4)).toBeGreaterThan(0.2);
  });

  it("puts two large panes against one thin post", () => {
    const right = box(/^body\/front-cab\/fittings\/windscreen-right/), left = box(/^body\/front-cab\/fittings\/windscreen-left/);
    for (const p of [right, left]) expect(p.max[2]! - p.min[2]!).toBeGreaterThan(0.95);
    expect(left.min[2]! - right.max[2]!).toBeLessThan(0.09);
    for (const s of [-1, 1]) expect(seen(built.db111, 0, s * 0.35, 3.1).mat).toBe("glass");
    expect(seen(built.db111, 0, 0, 3.1).mat).toBe("silver");
  });

  it("stacks the third headlamp and the badge under the post, and round lamps in the body colour", () => {
    const top = box(/^body\/front-cab\/fittings\/upper-headlight/), badge = box(/^body\/front-cab\/fittings\/badge/), screen = box(/^body\/front-cab\/fittings\/windscreen-frame/);
    expect(top.max[1]).toBeLessThan(screen.min[1]! + 0.02);
    expect(badge.max[1]).toBeLessThan(top.min[1]!);
    for (const s of ["left", "right"]) {
      const l = box(new RegExp(`^body/front-cab/fittings/${s}-lamp`));
      expect(l.max[1]! - l.min[1]!).toBeGreaterThan(0.2);
    }
    // the paint right round a lamp, down to the sill
    for (const [livery, mat] of [["db111", "red"], ["db111Bb", "blue"], ["db111S", "white"]] as Array<[(typeof LIVERIES)[number], string]>)
      for (const [z, y] of [[0.68, 1.565], [1.06, 1.565], [0.883, 1.78 - 0.04]] as Array<[number, number]>) expect(seen(built[livery], 0, z, y).mat, `${livery} ${z}`).toBe(mat);
  });

  it("letters its badges, front and side, in every livery", () => {
    for (const livery of LIVERIES) {
      const inks = new Set(built[livery].nodes.filter((n) => /^body\/front-cab\/fittings\/badge/.test(n.id)).map((n) => n.id));
      expect(inks.size, livery).toBeGreaterThan(1);
      const { ink } = DB111_LIVERIES[livery].look.badge;
      const n = [...Array(41).keys()].filter((i) => seen(built[livery], 0, -0.15 + i * 0.0075, DB111_LIVERIES[livery].look.badge.y).mat === ink).length;
      expect(n, livery).toBeGreaterThan(5);
    }
  });

  it("leaves body colour between its two-panel grilles and the windows", () => {
    for (const x of [2.45, -2.45]) expect(seen(built.db111Bb, 2, x, 3.1).mat).toBe("beige");
    for (const e of ["front", "rear"]) {
      const g = box(new RegExp(`^body/sides/right-side/grille-bank-${e}`));
      expect(g.max[0]! - g.min[0]!).toBeCloseTo(2.45, 1);
    }
    expect(seen(built.db111, 2, 2.45, 3.1).mat).toBe("grey");
  });

  it("carries a photographed number in each livery", () => {
    expect(LIVERIES.map((l) => DB111_LIVERIES[l].number)).toEqual(["111 147-5", "111 174-9", "111 143-4"]);
  });

  it("stays in its budget without flicker, near and far", () => {
    for (const livery of LIVERIES) {
      expect(built[livery].count, livery).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(built[livery].glb), livery).toEqual([]);
      const lod = db111Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
    }
  });
});
