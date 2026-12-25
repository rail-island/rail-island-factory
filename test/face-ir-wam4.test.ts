// What makes the Indian WAM-4 recognisable (assets/ir-wam4/SOURCES.md): an upright face turning through
// broad round corners, two barred windscreens under a lip, the twin headlight low on the roof's front edge
// in a round housing under a curved peak, a recessed door behind the cab window, louvres in the
// body's own paint, portholes, deep cast bogie frames with springs and cases between them.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { irWam4, irWam4Lod } from "../generator/inWam4.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["blue", "maroon"])("IR WAM-4 %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: { min: number[]; max: number[] }, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = irWam4({ livery });
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("seats the headlight low on the roof's edge under a curved peak that overhangs the lamps", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      const peak = box(new RegExp(`^${end}/headlight/peak/`)), housing = box(new RegExp(`^${end}/headlight/housing/`));
      const lens = nodes.filter((n) => n.id.startsWith(`${end}/headlight/`) && n.material === "lampHead");
      expect(lens.length).toBeGreaterThan(0);
      const top = Math.max(...lens.map((n) => n.max![1]!));
      // an arch, not a plate: it reaches down to the lamps' middle on both sides
      expect(size(peak, 1)).toBeGreaterThan(0.28);
      expect(peak.min[1]).toBeLessThan(top - 0.08);
      expect(peak.max[1]).toBeGreaterThan(top + 0.15);
      const lampX = Math.max(...lens.map((n) => Math.abs(n.max![0]!)));
      expect(Math.max(Math.abs(peak.min[0]!), Math.abs(peak.max[0]!))).toBeGreaterThan(lampX + 0.12);
      expect(housing.min[1]).toBeLessThan(3.5);
    }
  });

  it("rounds the cab's corners and widens the cab side to the machine room", () => {
    const corner = box(/^body\/front-cab-shell\/right\/corner\//), room = box(/^body\/machine-room\/right\//);
    expect(size(corner, 0)).toBeGreaterThan(0.4);
    expect(size(corner, 2)).toBeGreaterThan(0.33);
    expect(room.max[2]! - corner.max[2]!).toBeGreaterThan(0.08);
  });

  it("recesses the door behind the cab window", () => {
    const { json, bin } = parseGlb(glb);
    const door = box(/^body\/front-cab-shell\/right\/door\//);
    const mid = [(door.min[0]! + door.max[0]!) / 2, 2.5];
    const wall = collectTriangles(json, bin).filter((t) => t.p.every((p) => p[2]! > 1.35 && p[0]! >= door.min[0]! - 0.001 && p[0]! <= door.max[0]! + 0.001 && p[1]! > 1.7 && p[1]! < 3.31) && Math.abs(t.n[0]![2]!) > 0.9);
    const at = wall.map((t) => Math.max(...t.p.map((p) => p[2]!)));
    expect(at.length).toBeGreaterThan(0);
    // the leaf lies some 7 cm inside the wall's line (1.45 m at 8.25 m, 1.59 m at 7.2 m)
    const line = 1.45 + (0.14 * (8.25 - mid[0]!)) / 1.05;
    expect(Math.min(...at)).toBeLessThan(line - 0.02);
    expect(box(/^sides\/right-side\/front-cab\/window\/pane\//).min[0]).toBeGreaterThan(door.max[0]!);
  });

  it("paints the louvres' slats in the body's own colours, three wide ones and a narrow one a side", () => {
    for (const side of ["right-side", "left-side"]) {
      const w = [1, 2, 3, 4].map((k) => size(box(new RegExp(`^sides/${side}/louvre-${k}/`)), 0));
      expect(Math.min(w[0]!, w[1]!, w[2]!)).toBeGreaterThan(1.15);
      expect(w[3]).toBeLessThan(0.95);
      const mats = new Set(nodes.filter((n) => n.id.startsWith(`sides/${side}/louvre-1/`)).map((n) => n.material));
      expect(mats.has("band")).toBe(true);
      expect(mats.has("body")).toBe(livery === "maroon");
      for (const k of [1, 2, 3, 4]) expect(size(box(new RegExp(`^sides/${side}/porthole-${k}/pane/`)), 0)).toBeCloseTo(0.49, 2);
    }
  });

  it("carries deep side frames with springs on the bogies and cases between them", () => {
    for (const b of ["front-bogie", "rear-bogie"]) {
      const f = box(new RegExp(`^bogies/${b}/frame/`));
      expect(f.min[1]).toBeLessThan(0.3);
      expect(f.max[1]).toBeGreaterThan(0.95);
      expect(nodes.some((n) => n.id.startsWith(`bogies/${b}/frame/`) && n.material === "spring")).toBe(true);
    }
    expect(size(box(/^body\/left-cases\/equipment-cases\//), 0)).toBeGreaterThan(2.5);
    box(/^body\/left-cases\/oil-cooler\//);
  });

  it("stands on the rails", () => {
    expect(Math.min(...nodes.map((n) => n.min![1]!))).toBeCloseTo(0, 5);
  });

  it("carries the photographed unit's number, lettering and marks on both ends", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      for (const part of ["class", "number", "railway", "shed", "marker-lamps-left", "marker-lamps-right"]) box(new RegExp(`^${end}/${part}/`));
      for (const part of livery === "maroon" ? ["roundel", "lightning-bolt-left", "lightning-bolt-right"] : ["vee"]) box(new RegExp(`^${end}/${part}/`));
    }
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris, [...dir], 0.04).filter((p) => p[1]! > 1.1).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the windscreen and the paint in the distant model", () => {
    const m = irWam4Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
    expect(mats.has("lodGlass")).toBe(true);
    expect(mats.has("band")).toBe(true);
  });
});
