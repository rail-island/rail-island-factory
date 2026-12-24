// What makes the CSD T 679.1 / CD 781 "Sergej" recognisable (docs/models/diesel-locos.md, assets/cd-781/SOURCES.md):
// two panes between wide red pillars under the roof's arched brim, the big hooded headlight, the bright belt pointed on
// the cab sides, seven windows with the tall grille after the first, the body-coloured shutter under two roof grilles,
// two sides that differ, and light bogies with arched equalisers and coils.
import { beforeAll, describe, expect, it } from "vitest";
import { CD781_LIVERIES, cd781, cd781Lod } from "../generator/cd781.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["cd781", "cd781No462"] as const)("CD 781, livery %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  let count = 0;
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** The foremost surface along `axis` (0 seen from ahead at (z, y), 2 from the +Z side at (x, y)) and where it lies. */
  const seen = (axis: 0 | 2, h: number, y: number, sign = 1): { mat: string; at: number } => {
    let best = { mat: "", at: -Infinity };
    const o = axis === 0 ? 2 : 0;
    for (const { p: [a, b, c], material } of tris) {
      const d = (b![o]! - a![o]!) * (c![1]! - a![1]!) - (c![o]! - a![o]!) * (b![1]! - a![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((h - a![o]!) * (c![1]! - a![1]!) - (c![o]! - a![o]!) * (y - a![1]!)) / d;
      const v = ((b![o]! - a![o]!) * (y - a![1]!) - (h - a![o]!) * (b![1]! - a![1]!)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = sign * (a![axis]! + u * (b![axis]! - a![axis]!) + v * (c![axis]! - a![axis]!));
      if (at > best.at) best = { mat: material, at };
    }
    return best;
  };
  beforeAll(() => {
    const m = cd781({ livery });
    count = m.exteriorTriangleCount();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("keeps the rail-vehicle budget", () => expect(count).toBeLessThanOrEqual(16_000));

  it("sets two panes between a red middle post and wide red pillars, at both ends", () => {
    for (const e of [1, -1]) {
      for (const s of [-1, 1]) expect([0.25, 0.6, 0.95].map((z) => seen(0, s * z, 3.25, e).mat)).toEqual(["glass", "glass", "glass"]);
      expect(seen(0, 0.02, 3.25, e).mat).toBe("red");
      for (const s of [-1, 1]) expect(seen(0, s * 1.36, 3.25, e).mat).toBe("red");
    }
  });

  it("arches the grey roof over the panes and stands the hooded headlight on it", () => {
    expect(seen(0, 0.4, 3.75).mat).toBe("red");
    expect(seen(0, 0.4, 3.85).mat).toBe("roofGrey");
    expect(seen(0, 1.2, 3.8).mat).toBe("roofGrey");
    expect(seen(0, 0.1, 4.05).mat).toBe("lampHead");
    const hood = box(/^body\/front-cab\/headlight/);
    expect(hood.max[0]! - hood.min[0]!).toBeGreaterThan(1);
    expect(hood.max[1]).toBeLessThan(4.5);
  });

  it("wraps the bright belt round the cab to a point on each side", () => {
    const b = box(/^body\/front-cab\/nose\/fittings\/belt/);
    expect(b.max[0]).toBeGreaterThan(8.1);
    expect(b.min[0]).toBeCloseTo(6.99, 1);
  });

  it("has seven windows on the right, the tall grille after the first, and a second door on the left", () => {
    const ids = (side: string) => new Set(nodes.map((n) => new RegExp(`^body/sides/${side}-side/windows/window-\\d`).exec(n.id)?.[0]).filter(Boolean)).size;
    expect(ids("right")).toBe(7);
    expect(ids("left")).toBe(6);
    const tall = box(/^body\/sides\/right-side\/tall-grille/), w = [1, 2].map((i) => box(new RegExp(`^body/sides/right-side/windows/window-${i}/`)));
    expect(tall.min[0]).toBeGreaterThan(w[0]!.max[0]!);
    expect(tall.max[0]).toBeLessThan(w[1]!.min[0]!);
    expect(tall.max[1]! - tall.min[1]!).toBeGreaterThan(0.9);
    expect(box(/^body\/sides\/left-side\/inner-door/).max[0]).toBeLessThan(-3);
    expect(nodes.some((n) => /^body\/sides\/right-side\/inner-door|^body\/sides\/left-side\/rear-end\/door/.test(n.id))).toBe(false);
    expect(nodes.some((n) => /^body\/sides\/left-side\/lower-grille/.test(n.id))).toBe(false);
  });

  it("closes the radiator with a tall shutter in the body's paint under two roof grilles", () => {
    for (const side of ["left", "right"]) {
      const q = box(new RegExp(`^body/sides/${side}-side/shutter`));
      expect(q.max[1]! - q.min[1]!).toBeGreaterThan(1.3);
      expect(q.max[0]! - q.min[0]!).toBeGreaterThan(2.3);
      expect(box(new RegExp(`^body/roof/shoulder-grilles/${side}-grille-2`)).min[1]).toBeGreaterThan(3.55);
    }
    const mats = Array.from({ length: 40 }, (_, i) => seen(2, 4.5, 2.2 + i * 0.03).mat);
    expect(mats.filter((x) => x === "red").length).toBeGreaterThan(20);
    expect(mats.includes("louvre") || mats.includes("grille")).toBe(false);
  });

  it("carries the body on lit frames with an arch over every axle box and coils between them", () => {
    for (const x of [-6.4, -4.3, -2.2, 2.2, 4.3, 6.4]) expect(seen(2, x, 0.85).mat).toBe("frameEdge");
    expect(nodes.filter((n) => /^bogies\/front-bogie\/springs\/loft/.test(n.id)).length).toBeGreaterThan(30);
    const lum = (mat: string) => tris.some((t) => t.material === mat);
    expect(lum("frame") && lum("coilPaint")).toBe(true);
  });

  it("paints the photographed livery", () => {
    const l = CD781_LIVERIES[livery];
    expect(l.number).toBe(livery === "cd781" ? "781 529-3" : "781 462-7");
    if (livery === "cd781") {
      expect(seen(2, -0.05, 2.35).mat).toBe("red");
      expect(seen(2, 0.6, 2.68).mat).toBe("yellow");
      expect(seen(0, 0.7, 2.3).mat).toBe("red");
    } else {
      expect(seen(2, 0.6, 1.85).mat).toBe("cream");
      expect(seen(2, 0.6, 2.35).mat).toBe("red");
      expect(seen(0, 0.7, 2.3).mat).toBe("cream");
      expect(seen(0, 0.6, 1.6).mat).toBe("red");
    }
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.3], [-1, 0.1, 0.3]] as const)
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).length, dir.join()).toBeLessThanOrEqual(3);
  });

  it("keeps the livery in the distant model", () => {
    const m = cd781Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low"));
    const mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["red", "roofGrey", "lodGlass", livery === "cd781" ? "plough" : "cream"]) expect(mats.has(x), x).toBe(true);
  });
});
