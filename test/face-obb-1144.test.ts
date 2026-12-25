// What makes the OBB 1044 / 1144 recognisable, measured on photographs (generator/atObb1144Body.ts,
// assets/obb-1144/SOURCES.md): the big round top headlight standing out of the roof's edge between the
// screens, screens well clear of the belt line and the gutter, the roof grilles' tall sloping flanks, the
// ribbed panel from door to door under four portholes.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { obb1144, obb1144Lod, OBB1144_LIVERIES } from "../generator/atObb1144.ts";
import { BELT, GUTTER, HEAD, PORTHOLE, TOP, W } from "../generator/atObb1144Body.ts";
import { BUFFERS } from "../generator/atObb1144Under.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(OBB1144_LIVERIES))
  describe(`OBB 1144, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    /** The points of the triangles of a material that fulfil a condition. */
    const points = (mat: string, ok: (p: readonly number[]) => boolean): Array<readonly number[]> => tris.filter((t) => t.material === mat).flatMap((t) => t.p as ReadonlyArray<readonly number[]>).filter(ok);
    beforeAll(() => {
      const m = obb1144({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/obb-1144/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("carries the top headlight standing out before the roof's edge between the screens", () => {
      for (const e of [-1, 1]) {
        // the lamp's own housing, within 0.25 m of the middle, is in the roof's paint too
        const lens = points("lampHead", (p) => p[0]! * e > 6 && Math.abs(p[2]!) < 0.2), roof = points(l.roof, (p) => p[0]! * e > 6 && p[1]! > TOP.y && Math.abs(p[2]!) > 0.25);
        const y = lens.map((p) => p[1]!), far = (q: Array<readonly number[]>): number => Math.max(...q.map((p) => p[0]! * e));
        expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.2);
        expect((Math.max(...y) + Math.min(...y)) / 2).toBeCloseTo(TOP.y, 2);
        expect(far(lens) - far(roof)).toBeGreaterThan(0.15);
        // a red lamp under it on the first engines only
        expect(points("lampRed", (p) => p[0]! * e > 6 && Math.abs(p[2]!) < 0.2 && p[1]! > 3.2 && p[1]! < 3.55).length > 0).toBe(l.redLamp);
      }
    });

    it("has the headlights low at the outside, the tail lamps over them", () => {
      for (const e of [-1, 1]) for (const s of [-1, 1]) {
        const mid = (q: Array<readonly number[]>, i: number): number => (Math.max(...q.map((p) => p[i]!)) + Math.min(...q.map((p) => p[i]!))) / 2;
        const head = points("lampHead", (p) => p[0]! * e > 6 && p[2]! * s > 0.4), tail = points("lampRed", (p) => p[0]! * e > 6 && p[2]! * s > 0.4);
        expect(mid(head, 2) * s).toBeCloseTo(HEAD.z, 2);
        expect(mid(head, 1)).toBeCloseTo(HEAD.y, 2);
        expect(mid(tail, 1) - mid(head, 1)).toBeCloseTo(0.25, 1);
      }
    });

    it("keeps broad surrounds about the windscreens", () => {
      for (const end of ["front-cab", "rear-cab"]) for (const side of ["left", "right"]) {
        const p = box(new RegExp(`^${end}/windscreen/${side}-pane/frame/`));
        expect(p.max[1]! - p.min[1]!).toBeLessThan(0.77);
        expect((p.max[2]! - p.min[2]!) / (p.max[1]! - p.min[1]!)).toBeGreaterThan(1.4);
        expect(p.min[1]! - BELT).toBeGreaterThan(0.1);
        expect(GUTTER - p.max[1]!).toBeGreaterThan(0.15);
        // the pillar between them
        expect(Math.min(Math.abs(p.min[2]!), Math.abs(p.max[2]!))).toBeGreaterThan(0.115);
      }
    });

    it("carries tall sloping grilles along both edges of the roof", () => {
      for (const side of ["left", "right"]) {
        const g = box(new RegExp(`^body/shell/roof-grilles/${side}/`));
        expect(g.max[0]! - g.min[0]!).toBeGreaterThan(11.6);
        expect(g.max[1]! - g.min[1]!).toBeGreaterThan(l.corrugated ? 0.48 : 0.37);
        expect(Math.max(Math.abs(g.min[2]!), Math.abs(g.max[2]!))).toBeGreaterThan(1.42);
      }
    });

    it("has the ribbed panel under four portholes a side", () => {
      for (const side of ["left", "right"]) {
        const r = box(new RegExp(`^body/${side}-side/ribs/`));
        expect(r.max[0]! - r.min[0]!).toBeCloseTo(8.4, 1);
        expect(r.max[1]!).toBeLessThan(BELT);
      }
      for (const s of [-1, 1]) for (const x of PORTHOLE.x) expect(points("glass", (p) => p[2]! * s > W - 0.02 && Math.abs(p[0]! - x) < 0.28 && Math.abs(p[1]! - PORTHOLE.y) < 0.28).length, String(x)).toBeGreaterThan(8);
    });

    it("is as long as the real one and centred across", () => {
      const z = tris.flatMap((t) => t.p.map((v) => v![2]!)), hi = z.reduce((m, v) => Math.max(m, v), -9), lo = z.reduce((m, v) => Math.min(m, v), 9);
      expect(hi).toBeCloseTo(-lo, 5);
      expect(box(/./).max[0]!).toBeCloseTo(BUFFERS, 2);
    });
    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });
    it("has a distant model within 100 triangles with the raised grilles", () => {
      const lod = obb1144Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(leaves(lod.sourceTree("x", "x").root).some((n) => /roof-grilles/.test(n.id))).toBe(true);
    });
  });

describe("OBB 1144 numbers", () => {
  it("are those of the photographs the paint is read from", () => {
    expect(Object.values(OBB1144_LIVERIES).map((l) => l.number)).toEqual(["1144 259", "1044.20"]);
  });
});
