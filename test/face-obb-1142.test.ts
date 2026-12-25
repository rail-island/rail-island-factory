// What makes the OBB 1142 recognisable, measured on photographs (generator/atObb1142Body.ts,
// assets/obb-1142/SOURCES.md): the big round headlamps standing out of the face, the top headlight in its
// housing between the screens, two wide screens up to the corners, the skirt cut in arches over the axles
// with a tongue over each bogie and a box between them, cast saddles on the axle boxes under the arches.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { obb1142, obb1142Lod, OBB1142_LIVERIES } from "../generator/atObb1142.ts";
import { ARCH, BOX, HEAD, OPENING, PIVOT, SCREEN, SKIRT, TOP, W, wallEnd } from "../generator/atObb1142Body.ts";
import { BUFFERS, HALF_BASE } from "../generator/atObb1142Under.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(OBB1142_LIVERIES))
  describe(`OBB 1142, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    /** The lowest point of the skirt's plate at x on side s. */
    const skirtFoot = (s: number, x: number): number => {
      let low = Infinity;
      for (const t of tris) {
        if (t.material !== l.skirt || t.p.some((p) => Math.abs(p[2]! - s * W) > 1e-4)) continue;
        for (let i = 0; i < 3; i++) {
          const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
          if ((a[0]! - x) * (b[0]! - x) <= 0 && a[0] !== b[0]) low = Math.min(low, a[1]! + ((b[1]! - a[1]!) * (x - a[0]!)) / (b[0]! - a[0]!));
        }
      }
      return low;
    };
    beforeAll(() => {
      const m = obb1142({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/obb-1142/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("carries big bright-rimmed headlamps standing out of the face at both ends", () => {
      for (const [end, e] of [["front-cab", 1], ["rear-cab", -1]] as const)
        for (const side of ["left", "right"]) {
          const rim = box(new RegExp(`^${end}/lamps/${side}-headlight/rim/`), "chrome"), lens = box(new RegExp(`^${end}/lamps/${side}-headlight/`), "lampHead");
          expect(rim.max[1]! - rim.min[1]!).toBeGreaterThan(0.38);
          expect(Math.abs(lens.min[2]! + lens.max[2]!) / 2).toBeCloseTo(HEAD.z, 2);
          const face = box(new RegExp(`^${end}/number/`)), x = (b: { min: number[]; max: number[] }): number => (e > 0 ? b.max[0]! : -b.min[0]!);
          expect(x(lens) - x(face)).toBeGreaterThan(0.04);
          const housing = box(new RegExp(`^${end}/lamps/${side}-headlight/housing/`));
          expect(housing.max[0]! - housing.min[0]!).toBeGreaterThan(0.15);
        }
    });

    it("sets the top headlight in a housing reaching down between the screens", () => {
      for (const end of ["front-cab", "rear-cab"]) {
        const housing = box(new RegExp(`^${end}/lamps/top-headlight/housing/`)), pane = box(new RegExp(`^${end}/windscreen/left-pane/frame/`));
        expect(housing.max[2]! - housing.min[2]!).toBeGreaterThan(0.3);
        expect(housing.min[1]!).toBeLessThan(pane.max[1]! + 0.06);
        expect(housing.max[1]!).toBeGreaterThan(TOP.y + 0.12);
      }
    });

    it("fills the front with two wide screens up to the corners", () => {
      for (const end of ["front-cab", "rear-cab"]) for (const side of ["left", "right"]) {
        const p = box(new RegExp(`^${end}/windscreen/${side}-pane/frame/`));
        expect((p.max[2]! - p.min[2]!) / (p.max[1]! - p.min[1]!)).toBeGreaterThan(1.4);
        expect(Math.max(Math.abs(p.min[2]!), Math.abs(p.max[2]!))).toBeGreaterThan(SCREEN.outer[0] - 0.02);
      }
    });

    it("cuts the skirt in arches over the axles, with a tongue over each bogie and a box between them", () => {
      for (const s of [-1, 1]) for (const e of [-1, 1]) {
        for (const d of [-HALF_BASE, HALF_BASE]) expect(skirtFoot(s, e * (PIVOT + d))).toBeCloseTo(ARCH, 1);
        expect(skirtFoot(s, e * PIVOT)).toBeCloseTo(Math.min(...SKIRT.map(([, y]) => y)), 3);
      }
      expect(skirtFoot(1, 0.01)).toBeCloseTo(BOX[2], 3);
      expect(wallEnd(2.5)).toBeGreaterThan(6.9);
      // under each arch an axle box between two spring caps, outside the wheel
      const saddle = box(/^underframe\/bogies\/front-bogie\/wheelset.*saddle/);
      expect(saddle.max[2]!).toBeGreaterThan(1.2);
    });

    it("has eleven openings a side, the barred window at the reader's left", () => {
      for (const s of ["left", "right"]) {
        expect(new Set(nodes.map((n) => new RegExp(`^body/${s}-side/machine-room/(grille|window)-(\\d+)/`).exec(n.id)?.[2]).filter(Boolean)).size).toBe(11);
        const bar = box(new RegExp(`^body/${s}-side/machine-room/`), "alloy");
        expect((bar.min[0]! + bar.max[0]!) / 2).toBeCloseTo((s === "right" ? -1 : 1) * OPENING.pitch, 3);
      }
    });

    it("is as long as the real one and centred across", () => {
      const z = tris.flatMap((t) => t.p.map((v) => v![2]!)), hi = z.reduce((m, v) => Math.max(m, v), -9), lo = z.reduce((m, v) => Math.min(m, v), 9);
      expect(hi).toBeCloseTo(-lo, 5);
      expect(box(/./).max[0]!).toBeCloseTo(BUFFERS, 3);
    });
    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });
    it("has a distant model within 100 triangles with the box between the bogies", () => {
      const lod = obb1142Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(leaves(lod.sourceTree("x", "x").root).some((n) => /box-between/.test(n.id))).toBe(true);
    });
  });

describe("OBB 1142 numbers", () => {
  it("are those of the photographs the paint is read from", () => {
    expect(Object.values(OBB1142_LIVERIES).map((l) => l.number)).toEqual(["1142 694-7", "1142 679-8"]);
  });
});
