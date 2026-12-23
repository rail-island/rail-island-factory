// What makes the "Brejlovec" recognisable (docs/models/diesel-locos.md, assets/cd-750/SOURCES.md):
// the frame round the windscreen hanging over the nose, a round lamp standing on it between two
// horns, six round portholes over a ribbed side, tall louvres by cab 2 and the raised hood with
// its long louvres; and what tells the 750 and 753 from the 754 and the CD Cargo 753.7.
import { beforeAll, describe, expect, it } from "vitest";
import { cd750, cd750Lod, CD750_LIVERIES } from "../generator/cd750.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const KEYS = [...Object.keys(CD750_LIVERIES), "cdCargo7537"];
const FRAME: Record<string, string> = { cd750: "white", cd750No308: "white", cd753: "white", cd754: "yellow", cd754No013: "white", cd754Blue: "cdWhite", cdCargo7537: "surround" };

interface Built {
  glb: Uint8Array;
  nodes: LeafNode[];
  tris: Array<{ p: number[][]; material: string }>;
}

describe("CD 750 / 753 / 754 Brejlovec", () => {
  const built = new Map<string, Built>();
  beforeAll(() => {
    for (const livery of KEYS) {
      const m = cd750({ livery });
      const glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      built.set(livery, { glb, nodes: leaves(m.sourceTree("x", "x").root), tris: collectTriangles(json, bin) as never });
    }
  }, 120_000);
  const box = (livery: string, re: RegExp) => {
    const g = built.get(livery)!.nodes.filter((n) => re.test(n.id));
    expect(g.length, `${livery} ${re}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))), nodes: g };
  };

  it("hangs one rounded frame round both windscreens over the nose, at both ends", () => {
    for (const k of KEYS) {
      const f = box(k, /^front-cab\/face\/windscreen\/surround/), r = box(k, /^rear-cab\/face\/windscreen\/surround/);
      expect(new Set(f.nodes.map((n) => n.material)), k).toEqual(new Set([FRAME[k]]));
      // the full width of the face, deeper than a painted line and swept back toward the corners
      expect(f.max[2]! - f.min[2]!, k).toBeGreaterThan(2.6);
      expect(f.max[1]! - f.min[1]!, k).toBeGreaterThan(0.9);
      expect(f.max[0]! - f.min[0]!, k).toBeGreaterThan(0.2);
      expect(r.min[0]!, k).toBeCloseTo(-f.max[0]!, 5);
      // it stands ahead of the nose under it
      const nose = box(k, /^body\/shell\/front\/band-0/);
      expect(f.max[0]! - nose.max[0]!, k).toBeGreaterThan(0.1);
      const pane = box(k, /^front-cab\/face\/windscreen\/(left|right)-pane\/glass/);
      expect(pane.max[0]!, k).toBeLessThan(f.max[0]!);
    }
  });

  it("stands a round lamp on the frame, between two horns", () => {
    for (const k of KEYS) {
      const lens = box(k, /^front-cab\/face\/headlight\/lens/), frame = box(k, /^front-cab\/face\/windscreen\/surround/);
      expect(lens.max[2]! - lens.min[2]!, k).toBeCloseTo(lens.max[1]! - lens.min[1]!, 2);
      expect((lens.min[1]! + lens.max[1]!) / 2, k).toBeGreaterThan(frame.max[1]!);
      const horns = box(k, /^front-cab\/face\/headlight\/horns/);
      expect(horns.max[2]!, k).toBeGreaterThan(lens.max[2]! + 0.1);
      expect(horns.min[2]!, k).toBeLessThan(lens.min[2]! - 0.1);
    }
  });

  it("gives every class six round portholes a side", () => {
    for (const k of KEYS)
      for (const s of ["right", "left"])
        for (let i = 1; i <= 6; i++) {
          const w = box(k, new RegExp(`^sides/${s}-side/windows/window-${i}(/|$)`));
          expect(w.max[0]! - w.min[0]!, k).toBeCloseTo(w.max[1]! - w.min[1]!, 1);
          // round: the glass fills pi/4 of its box, not all of it
          const glass = w.nodes.filter((n) => n.material === "glass");
          expect(glass.length, k).toBe(1);
          const [g] = glass;
          const of = built.get(k)!.tris.filter((t) => t.material === "glass").slice(g!.tri[0], g!.tri[0] + g!.tri[1]);
          const area = of.reduce((sum, { p: [a, b, c] }) => sum + Math.abs((b![0]! - a![0]!) * (c![1]! - a![1]!) - (c![0]! - a![0]!) * (b![1]! - a![1]!)) / 2, 0);
          const full = (g!.max![0] - g!.min![0]) * (g!.max![1] - g!.min![1]);
          expect(area / full, k).toBeGreaterThan(0.7);
          expect(area / full, k).toBeLessThan(0.85);
        }
  });

  it("raises the hood over the roof with long louvres down both its sides", () => {
    for (const k of KEYS) {
      const hood = box(k, /^body\/roof\/hatch/), roof = box(k, /^body\/shell\/roof\/machine-room/), slots = box(k, /^body\/roof\/hood-louvres/);
      expect(hood.max[1]! - roof.max[1]!, k).toBeGreaterThan(0.1);
      expect(slots.max[0]! - slots.min[0]!, k).toBeGreaterThan(5);
      expect(slots.max[2]!, k).toBeCloseTo(-slots.min[2]!, 5);
    }
  });

  it("ribs the machine room's sides beside tall radiator louvres", () => {
    for (const k of Object.keys(CD750_LIVERIES)) {
      expect(box(k, /^sides\/right-side\/ribs/).nodes.length, k).toBeGreaterThan(0);
      const g = box(k, /^sides\/right-side\/radiator/);
      expect(g.max[1]! - g.min[1]!, k).toBeGreaterThan(1.2);
      expect(g.max[0]! - g.min[0]!, k).toBeGreaterThan(2);
    }
  });

  it("tells the classes apart: one exhaust on the 750 and 753, two side by side on the 754", () => {
    for (const [k, l] of Object.entries(CD750_LIVERIES)) {
      const e = box(k, /^body\/roof\/exhaust/);
      expect(e.max[2]! - e.min[2]!, k)[l.cls === "754" ? "toBeGreaterThan" : "toBeLessThan"](0.6);
      const fans = box(k, /^body\/roof\/fans/);
      expect(fans.max[1]!, k)[l.cls === "754" ? "toBeGreaterThan" : "toBeLessThan"](4.3);
    }
    // the rebuild has no resistor rack, clear inner lamps and slanted grilles; the others the opposite
    const has = (k: string, re: RegExp) => built.get(k)!.nodes.some((n) => re.test(n.id));
    for (const k of KEYS) {
      const cargo = k === "cdCargo7537";
      expect(has(k, /^body\/roof\/resistor-rack/), k).toBe(!cargo);
      expect(has(k, /slanted/), k).toBe(cargo);
      expect(box(k, /face\/lamps\/tail-lamp[^/]*\/lens/).nodes.every((n) => n.material === (cargo ? "lampHead" : "lampRed")), k).toBe(true);
    }
  });

  it("puts the red lamps inside the clear ones or outside, as each engine was photographed", () => {
    const inner = (k: string, lamp: string) => Math.abs(box(k, new RegExp(`^front-cab/face/lamps/${lamp}/lens`)).max[2]!);
    for (const k of ["cd750", "cd754Blue"]) expect(inner(k, "tail-lamp"), k).toBeLessThan(inner(k, "head-lamp"));
    for (const k of ["cd753", "cd754"]) expect(inner(k, "tail-lamp"), k).toBeGreaterThan(inner(k, "head-lamp"));
  });

  it("lays no paint on paint in any livery", () => {
    for (const k of KEYS) expect(findCoplanarOverlaps(built.get(k)!.glb), k).toEqual([]);
  }, 120_000);

  it("keeps the frame, the hood and the overhang in the distant model", () => {
    for (const k of KEYS) {
      const lod = cd750Lod({ livery: k });
      expect(lod.triangleCount(), k).toBeLessThanOrEqual(100);
      const { json, bin } = parseGlb(lod.toGlb("test"));
      const tris = collectTriangles(json, bin);
      const frame = tris.filter((t) => t.material === FRAME[k]).flatMap((t) => t.p).filter((p) => p[1] > 2.7);
      expect(Math.max(...frame.map((p) => p[0])), k).toBeGreaterThan(7.6);
      expect(Math.max(...tris.filter((t) => t.p.every((p) => Math.abs(p[0]) < 3.1)).flatMap((t) => t.p).map((p) => p[1])), k).toBeCloseTo(4.29, 1);
      expect(findCoplanarOverlaps(lod.toGlb("test")), k).toEqual([]);
    }
  }, 120_000);
});
