// What makes the "Bardotka" recognisable (docs/models/diesel-locos.md, assets/cd-749/SOURCES.md):
// the brow curving round over the windscreen with the lamp's wedge on it, the full-width nose panel
// leaning out under it, the ribbed side with its shutters in the wall's own paint, the framed intake
// along the roof's edge, the slotted plough, one lamp each side of the plate; and what tells
// 749 107, 749 264 and 749 121 apart.
import { beforeAll, describe, expect, it } from "vitest";
import { cd749, cd749Lod, CD749_LIVERIES } from "../generator/cd749.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const KEYS = Object.keys(CD749_LIVERIES);

interface Built {
  glb: Uint8Array;
  nodes: LeafNode[];
  count: number;
  roles: string[];
}

describe("CD 749 Bardotka", () => {
  const built = new Map<string, Built>();
  beforeAll(() => {
    for (const livery of KEYS) {
      const m = cd749({ livery });
      built.set(livery, { glb: m.toGlb("test"), nodes: leaves(m.sourceTree("x", "x").root), count: m.triangleCount(), roles: Object.values(m.lamps()?.materials ?? {}).map((l) => l.role) });
    }
  }, 120_000);
  const find = (livery: string, re: RegExp) => built.get(livery)!.nodes.filter((n) => re.test(n.id));
  const box = (livery: string, re: RegExp) => {
    const g = find(livery, re);
    expect(g.length, `${livery} ${re}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))), nodes: g };
  };

  it("curves the brow from side to side over the windscreen, the lamp standing in it", () => {
    for (const k of KEYS) {
      const brow = box(k, /^front-cab\/face\/brow/), glass = box(k, /^front-cab\/face\/windscreen\/.*glass/), lens = box(k, /^front-cab\/face\/headlight\/lens/);
      expect(brow.max[2]! - brow.min[2]!, k).toBeGreaterThan(2.9);
      // swept back round the corners, ahead of the glass in the middle
      expect(brow.max[0]! - brow.min[0]!, k).toBeGreaterThan(0.7);
      expect(brow.max[0]!, k).toBeGreaterThan(glass.max[0]! + 0.1);
      expect(brow.min[1]!, k).toBeGreaterThan(glass.max[1]!);
      expect((lens.min[1]! + lens.max[1]!) / 2, k).toBeCloseTo(3.86, 1);
      expect(lens.min[1]!, k).toBeLessThan(brow.max[1]!);
      // the dome falls to the brow without a step
      expect(box(k, /^front-cab\/face\/dome/).max[0]!, k).toBeCloseTo(7.805, 2);
    }
  });

  it("leans one full-width nose panel out to a crest under the windscreen", () => {
    for (const k of KEYS) {
      const nose = box(k, /^front-cab\/face\/nose\/(band|crest)/), glass = box(k, /^front-cab\/face\/windscreen\/.*glass/);
      expect(nose.max[2]! - nose.min[2]!, k).toBeCloseTo(2.95, 2);
      expect(nose.max[0]!, k).toBeCloseTo(8.115, 2);
      expect(nose.max[0]!, k).toBeGreaterThan(glass.max[0]! + 0.35);
      expect(box(k, /^rear-cab\/face\/nose\/(band|crest)/).min[0]!, k).toBeCloseTo(-nose.max[0]!, 5);
    }
  });

  it("ribs the sides; only 749 121 is plain above the windows' foot", () => {
    for (const k of KEYS) expect(box(k, /^sides\/right-side\/ribs/).max[1]!, k)[k === "cd749No121" ? "toBeLessThan" : "toBeGreaterThan"](k === "cd749No121" ? 2.75 : 3.2);
  });

  it("paints the shutters as the wall round them", () => {
    const mats = (k: string) => new Set(find(k, /^sides\/right-side\/radiator\/.*slats/).map((n) => n.material));
    expect(mats("cd749")).toEqual(new Set(["grey", "red"]));
    expect(mats("cd749No264")).toEqual(new Set(["cream", "green"]));
    expect(mats("cd749No121")).toEqual(new Set(["red"]));
  });

  it("frames a long intake with dark slots along both edges of the roof", () => {
    for (const k of KEYS)
      for (const s of ["right", "left"]) {
        const slots = box(k, new RegExp(`^body/roof/${s}-intake/slots`)), hood = box(k, new RegExp(`^body/roof/${s}-intake/hood`));
        expect(slots.max[0]! - slots.min[0]!, k).toBeCloseTo(5.67, 2);
        expect(slots.max[1]! - slots.min[1]!, k).toBeGreaterThan(0.2);
        expect(slots.nodes[0]!.material, k).toBe("gap");
        expect(hood.max[1]!, k).toBeGreaterThan(slots.max[1]!);
      }
  });

  it("cuts six slots into a plough that reaches forward at its foot", () => {
    for (const k of KEYS) {
      const p = box(k, /^front-cab\/lower-end\/plough(\/|$)/), slots = box(k, /^front-cab\/lower-end\/plough-slots/);
      expect(p.max[2]! - p.min[2]!, k).toBeGreaterThan(2.8);
      expect(p.min[1]!, k).toBeLessThan(0.3);
      expect(slots.max[2]! - slots.min[2]!, k).toBeCloseTo(1.33, 1);
      expect(p.nodes.some((n) => n.material === "yellow"), k).toBe(k === "cd749No264");
    }
  });

  it("shows one lamp each side of the number plate, white or red through the same lens", () => {
    for (const k of KEYS) {
      expect(built.get(k)!.roles).toEqual(expect.arrayContaining(["head", "tail"]));
      const head = box(k, /^front-cab\/face\/lamps\/head-lamp[^/]*\/lens/), tail = box(k, /^front-cab\/face\/lamps\/tail-lamp/);
      expect(tail.max[2]!, k).toBeLessThan(head.max[2]!);
      expect(tail.max[2]!, k).toBeGreaterThan(0.8);
      expect(new Set(find(k, /^front-cab\/face\/lamps/).map((n) => n.material)), k).toEqual(new Set(["rim", "lampHead", "lampTail"]));
    }
  });

  it("hangs only 749 107 on swing links, and gives 749 264 alone two reservoirs", () => {
    for (const k of KEYS) {
      expect(find(k, /^underframe\/hangers/).length > 0, k).toBe(k === "cd749");
      const r = box(k, /^underframe\/air-reservoirs/);
      expect(r.max[0]! - r.min[0]!, k)[k === "cd749No264" ? "toBeGreaterThan" : "toBeLessThan"](0.9);
      const f = box(k, /^bogies\/front-bogie\/frame/);
      // a deep plate the length of the bogie
      expect(f.max[0]! - f.min[0]!, k).toBeGreaterThan(3.4);
      expect(f.max[1]! - f.min[1]!, k).toBeGreaterThan(0.5);
    }
  });

  it("lays no paint on paint and keeps to its triangles", () => {
    for (const k of KEYS) {
      expect(findCoplanarOverlaps(built.get(k)!.glb), k).toEqual([]);
      expect(built.get(k)!.count, k).toBeLessThanOrEqual(16_000);
    }
  }, 120_000);

  it("keeps the nose and the brow in the distant model", () => {
    for (const k of KEYS) {
      const lod = cd749Lod({ livery: k });
      expect(lod.triangleCount(), k).toBeLessThanOrEqual(100);
      const { json, bin } = parseGlb(lod.toGlb("test"));
      const pts = collectTriangles(json, bin).flatMap((t) => t.p);
      const front = (y0: number, y1: number) => Math.max(...pts.filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[0]));
      expect(front(2.5, 2.7), k).toBeGreaterThan(7.9);
      expect(front(3.6, 4.2), k).toBeGreaterThan(7.8);
      expect(findCoplanarOverlaps(lod.toGlb("test")), k).toEqual([]);
    }
  }, 60_000);
});
