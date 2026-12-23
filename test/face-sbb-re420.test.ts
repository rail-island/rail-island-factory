// What makes the SBB Re 4/4 II recognisable (docs/models/recognisable-locos.md, assets/sbb-re420/SOURCES.md):
// a leaning face folded in a soft vee, two chrome-framed windscreens and a pane round each corner, the shield,
// the beam standing out ahead of the corners, the ribbed grilles on the roof's edge; and the parts the Re 6/6 reuses.
import { beforeAll, describe, expect, it } from "vitest";
import { TIP, re420Number, sbbRe420, sbbRe420Lod } from "../generator/sbbRe420.ts";
import { SBB_PALETTE, drawSbbBeam, drawSbbFace } from "../generator/sbbBoFace.ts";
import { MeshBuilder } from "../generator/meshBuilder.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const bounds = (nodes: LeafNode[], re: RegExp) => {
  const g = nodes.filter((n) => re.test(n.id));
  expect(g.length, String(re)).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};

describe.each(["green", "red"])("SBB Re 4/4 II, %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  const box = (re: RegExp) => bounds(nodes, re);
  /** What a viewer ahead sees at (z, y): the material and x of the foremost surface. */
  const ahead = (z: number, y: number): { mat: string; x: number } => {
    let best = { mat: "", x: -Infinity };
    for (const { p: [a, b, c], material } of tris) {
      const d = (b![2]! - a![2]!) * (c![1]! - a![1]!) - (c![2]! - a![2]!) * (b![1]! - a![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((z - a![2]!) * (c![1]! - a![1]!) - (c![2]! - a![2]!) * (y - a![1]!)) / d;
      const v = ((b![2]! - a![2]!) * (y - a![1]!) - (z - a![2]!) * (b![1]! - a![1]!)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const x = a![0]! + u * (b![0]! - a![0]!) + v * (c![0]! - a![0]!);
      if (x > best.x) best = { mat: material, x };
    }
    return best;
  };
  beforeAll(() => {
    const m = sbbRe420({ livery });
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("folds the face about its middle and leans it back", () => {
    const x = (z: number, y: number) => ahead(z, y).x;
    for (const s of [-1, 1]) {
      expect(x(0, 2.25) - x(s * 0.95, 2.25)).toBeGreaterThan(0.17);
      expect(x(0, 2.25) - x(s * 1.4, 2.25)).toBeGreaterThan(0.38);
      expect(x(s * 0.6, 1.5) - x(s * 0.6, 3.2)).toBeGreaterThan(0.15);
    }
  });

  it("has two chrome-framed windscreens with a pillar between, and a pane round each corner", () => {
    for (const s of [-1, 1]) {
      expect([0.05, 0.6, 1.165, 1.35].map((z) => ahead(s * z, 2.6).mat)).toEqual(["paint", "glass", "paint", "glass"]);
      expect(ahead(s * 0.5, 2.38).mat).toBe("chrome");
    }
    for (const e of ["front", "rear"]) for (const side of ["left", "right"]) {
      const q = box(new RegExp(`^body/${e}-end/.*corner-pane-${side}`));
      expect(q.max[0]! - q.min[0]!).toBeGreaterThan(0.4);
      expect(Math.max(q.max[2]!, -q.min[2]!)).toBeGreaterThan(1.48);
    }
  });

  it("wears the shield over its number, and the white line over a beam that stands out at the corners", () => {
    expect(ahead(0.11, 1.9).mat).toBe("shield");
    expect(ahead(0, 1.985).mat).toBe("white");
    expect(ahead(0.5, 1.42).mat).toBe("line");
    expect(ahead(1.15, 1.25).x - ahead(1.15, 1.47).x).toBeGreaterThan(0.25);
    expect(re420Number(livery)).toBe(livery === "green" ? "11173" : "11267");
  });

  it("has the lamps and the cooling unit of the photographed unit", () => {
    const l = box(/^body\/front-end\/fittings\/lamps\/right/), [w, h] = [l.max[2]! - l.min[2]!, l.max[1]! - l.min[1]!];
    if (livery === "green") expect(w).toBeCloseTo(h, 1);
    else expect(w).toBeGreaterThan(1.6 * h);
    expect(nodes.some((n) => /cooling-unit/.test(n.id))).toBe(livery === "red");
    expect(ahead(0, 3.216).mat).toBe("lampHead");
  });

  it("reads alike from both sides: the door at the reader's right, the grilles on the roof's edge", () => {
    expect(box(/^body\/right-side\/cab-door/).min[0]).toBeGreaterThan(5);
    expect(box(/^body\/left-side\/cab-door/).max[0]).toBeLessThan(-5);
    for (const side of ["right", "left"]) {
      const g = box(new RegExp(`^body/${side}-side/roof-edge/front-grilles`));
      expect(g.max[0]! - g.min[0]!).toBeGreaterThan(3);
      expect(g.max[1]! - g.min[1]!).toBeGreaterThan(0.35);
    }
  });

  it("raises the rear pantograph only", () => {
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph/).max[1]! - box(/^roof-equipment\/pantographs\/front-pantograph/).max[1]!).toBeGreaterThan(0.8);
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const body = (p: readonly number[]) => p[1]! > 1.1 && p[1]! < 3.9;
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      // at most stray samples at a rib's or rod's edge, never a gap
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).filter(body).length, dir.join()).toBeLessThanOrEqual(4);
  });

  it("keeps the livery in the distant model", () => {
    const m = sbbRe420Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low")), mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["paint", "line", "sill", "roof", "lodGlass"]) expect(mats.has(x), x).toBe(true);
  });
});

describe("the cab end the Re 6/6 shares", () => {
  it("moves whole with the tip and carries another number", () => {
    const at = (tip: number, text: string) => {
      const m = new MeshBuilder({ ...SBB_PALETTE, ...Object.fromEntries(["paint", "sill", "roof", "trim", "cornerRim", "sillDark"].map((k) => [k, { color: "#808080" }])) });
      m.scope("end", () => {
        drawSbbFace(m, { tip, number: { text, y: 1.575, h: 0.105 }, lamps: "rect", handrail: true }, 1);
        drawSbbBeam(m, 1, tip, tip + 0.645);
      });
      // a facet the skin leaves empty has no box
      return bounds(leaves(m.sourceTree("x", "x").root).filter((n) => n.min), /./);
    };
    const [a, b] = [at(TIP, "11267"), at(TIP + 1.95, "11627")];
    for (const k of ["min", "max"] as const) expect(b[k][0]! - a[k][0]!).toBeCloseTo(1.95, 5);
  });
});
