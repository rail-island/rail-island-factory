// What makes the SNCF BB 9200 recognisable, measured on photographs (generator/frBb9200Body.ts,
// assets/sncf-bb9200/SOURCES.md): the curved aluminium moustache running into the big round SNCF disc, the
// headlights in fairings swept back along the side, a windscreen band with thin posts whose corner is curved glass
// on the Capitole and sheet metal on the green engines, the beam under a ledge behind the buffers.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { BB9200_NUMBERS, sncfBb9200, sncfBb9200Lod } from "../generator/frBb9200.ts";
import { FACE, HALF, SIDE_X, W } from "../generator/frBb9200Body.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const PHOTO: Record<string, string> = { blue: "photo-sncf-bb-9218.jpg", capitole: "photo-sncf-electric-loco-bb9291-capitole-early-1960s.jpg" };
const QUARTERS = [["front", 1], ["rear", -1]] as const;

for (const livery of ["blue", "capitole"])
  describe(`SNCF BB 9200, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = sncfBb9200({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("wears the number of a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/sncf-bb9200/${PHOTO[livery]}`, import.meta.url))).toBe(true);
      expect(PHOTO[livery]).toContain(BB9200_NUMBERS[livery]!.replace(/\D/g, ""));
    });

    it("carries a round disc of half a metre standing off the face, under the plate", () => {
      for (const [end, e] of QUARTERS) {
        const d = box(new RegExp(`cab-ends/${end}/medallion/`), "alu"), p = box(new RegExp(`cab-ends/${end}/number-plate/`), "alu");
        expect(d.max[1]! - d.min[1]!).toBeGreaterThan(0.48);
        expect(d.max[2]! - d.min[2]!).toBeCloseTo(d.max[1]! - d.min[1]!, 1);
        expect(e > 0 ? d.max[0]! : -d.min[0]!).toBeGreaterThan(FACE + 0.05);
        expect(p.min[1]!).toBeGreaterThan(d.min[1]! + 0.4);
      }
    });

    it("sweeps the moustache round the corner onto the side and in a curve down to the disc", () => {
      for (const [end, e] of QUARTERS) {
        const ribbon = box(new RegExp(`cab-ends/${end}-right/moustache/ribbon/`));
        expect(e > 0 ? ribbon.min[0]! : -ribbon.max[0]!).toBeLessThan(SIDE_X - 0.5);
        expect(ribbon.max[2]!).toBeGreaterThan(W);
        // the wing's foot at three places across: steep by the disc, nearly level at the tip
        const foot = (z: number): number => {
          let low = Infinity;
          for (const t of tris) if (t.material === "alu" && t.p.every((p) => p[0]! * e > 7 && p[1]! > 2.2 && p[1]! < 2.6 && p[2]! > 0.15))
            for (let i = 0; i < 3; i++) {
              const a = t.p[i]!, b = t.p[(i + 1) % 3]!;
              if ((a[2]! - z) * (b[2]! - z) <= 0 && a[2] !== b[2]) low = Math.min(low, a[1]! + ((b[1]! - a[1]!) * (z - a[2]!)) / (b[2]! - a[2]!));
            }
          return low;
        };
        const [a, b, c] = [foot(0.3), foot(0.6), foot(0.9)] as const;
        expect(b - a).toBeGreaterThan(0.08);
        expect(c - b).toBeGreaterThan(0.01);
        expect(c - b).toBeLessThan((b - a) / 2);
      }
    });

    it("sets the headlights in fairings that run back to the side", () => {
      for (const [end, e] of QUARTERS) for (const side of ["left", "right"]) {
        const f = box(new RegExp(`cab-ends/${end}-${side}/headlight/fairing/`)), lens = box(new RegExp(`cab-ends/${end}-${side}/headlight/lens/`), "lampHead");
        expect(e > 0 ? f.min[0]! : -f.max[0]!).toBeLessThan(SIDE_X + 0.02);
        expect(Math.abs(lens.min[2]! + lens.max[2]!) / 2).toBeCloseTo(1.035, 2);
      }
    });

    it("has curved corner glass on the Capitole, sheet metal on the green engines, posts under 0.12 m", () => {
      const corner = nodes.filter((n) => /corner-window\//.test(n.id) && n.material === "glass");
      expect(corner.length > 0).toBe(livery === "capitole");
      if (livery !== "capitole") return;
      for (const [end] of QUARTERS) {
        const screen = box(new RegExp(`${end}-right/windows/windscreen/`)), c = box(new RegExp(`${end}-right/windows/corner-window/`));
        expect(c.min[2]! - screen.max[2]!).toBeLessThan(0.12);
        expect(c.max[2]!).toBeGreaterThan(1.38);
      }
    });

    it("runs the beam down past the buffers' middle, with the red skirt on under them on the Capitole", () => {
      for (const [end] of QUARTERS) {
        const beam = box(new RegExp(`cab-ends/${end}-(left|right)/beam/`)), buffer = box(new RegExp(`cab-ends/${end}-(left|right)/buffer/`));
        expect(beam.min[1]!).toBeLessThan((buffer.min[1]! + buffer.max[1]!) / 2 - 0.1);
        if (livery === "capitole") expect(box(new RegExp(`cab-ends/${end}-(left|right)/skirt/`), "body").min[1]!).toBeLessThan(buffer.min[1]! - 0.15);
        else expect(nodes.some((n) => /skirt/.test(n.id))).toBe(false);
      }
    });

    it("is as long as the real one and centred across", () => {
      const z = tris.flatMap((t) => t.p.map((v) => v![2]!)), hi = z.reduce((m, v) => Math.max(m, v), -9), lo = z.reduce((m, v) => Math.min(m, v), 9);
      expect(hi).toBeCloseTo(-lo, 5);
      const all = box(/./);
      expect(all.max[0]!).toBeCloseTo(HALF, 3);
      expect(all.min[0]!).toBeCloseTo(-HALF, 3);
    });
    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });
    it("has a distant model within 100 triangles", () => {
      expect(sncfBb9200Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    });
  });
