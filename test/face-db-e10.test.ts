// What makes the DB E 10.1 "Kasten" recognisable (assets/db-e10/SOURCES.md): a blunt front with round corners and
// two low windscreens under a deep brow, a round lamp standing out of the roof's edge, an open foot between the
// buffers under the sides' downward sweep, and each livery's own lamps, ventilators and white paint.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DBE10_LIVERIES, dbE10, dbE10Lod } from "../generator/dbE10.ts";
import { EAVES, FOOT, HALF, LAMPS, LOW } from "../generator/dbE10Body.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front-cab", 1], ["rear-cab", -1]] as const;

describe.each(Object.keys(DBE10_LIVERIES))("DB E 10 in %s", (livery) => {
  const m = dbE10({ livery }), glb = m.toGlb("test"), nodes = leaves(m.sourceTree("x", "x").root);
  const of = (re: RegExp, material?: string) => nodes.filter((n) => n.min && re.test(n.id) && (!material || n.material === material));
  const box = (re: RegExp, material?: string) => {
    const g = of(re, material);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };

  it("keeps the budget, without flicker or a hole in the body", () => {
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb), tris = collectTriangles(json, bin).map((t) => t.p);
    // the thin rails' and grab irons' open ends stand outside the body's own skin
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1 && p[1]! < 3.8 && Math.abs(p[2]!) < HALF + 0.005 && Math.abs(p[0]!) < 6.8), dir.join()).toEqual([]);
  });

  it("has two low windscreens under a deep brow, inside the round corners", () => {
    for (const [end] of ENDS) {
      const pane = box(new RegExp(`body/${end}/skin/windscreen-(left|right)/`), "glass");
      expect(pane.max[1]).toBeLessThan(EAVES - 0.05);
      expect(pane.max[1]! - pane.min[1]!).toBeLessThan(0.65);
      expect(pane.max[2]).toBeLessThan(HALF - 0.35);
      // the lean over their height is slight, the panes' plane is nearly upright
      expect(pane.max[0]! - pane.min[0]!).toBeLessThan(0.35);
    }
  });

  it("carries the third headlamp round and proud over the windscreens", () => {
    for (const [end, e] of ENDS) {
      const lamp = box(new RegExp(`body/${end}/fittings/roof-lamp/`)), pane = box(new RegExp(`body/${end}/skin/windscreen-`), "glass");
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.25);
      expect(lamp.max[2]! - lamp.min[2]!).toBeGreaterThan(0.25);
      expect(lamp.min[1]).toBeGreaterThan(pane.max[1]!);
      expect((lamp.max[1]! + lamp.min[1]!) / 2).toBeCloseTo(LAMPS.top[1], 2);
      expect(Math.max(e * lamp.min[0]!, e * lamp.max[0]!)).toBeGreaterThan(7.2);
    }
  });

  it("is open under the buffers: the skin ends over them, hoses and coupling hang free", () => {
    for (const [end] of ENDS) expect(box(new RegExp(`body/${end}/skin/`)).min[1]).toBeCloseTo(LOW, 3);
    for (const end of ["front-end", "rear-end"]) {
      expect(box(new RegExp(`body/${end}/hoses/`)).min[1]).toBeLessThan(0.45);
      expect(box(new RegExp(`body/${end}/buffers/`)).min[1]).toBeGreaterThan(0.8);
    }
    expect(LOW).toBeLessThan(FOOT - 0.2);
  });

  it("wears its own lamps, ventilators and front paint", () => {
    const pair = livery !== "stahlblau";
    for (const [end] of ENDS) {
      expect(of(new RegExp(`body/${end}/fittings/left-lamps/tail-lamp/`)).length > 0).toBe(pair);
      expect(of(new RegExp(`body/${end}/fittings/lip/`)).length > 0).toBe(!pair);
      expect(of(new RegExp(`body/${end}/fittings/bib/`)).length > 0).toBe(livery === "orientrot");
      expect(of(new RegExp(`body/${end}/fittings/white-field/`)).length > 0).toBe(livery === "verkehrsrot");
      if (livery === "orientrot") {
        // the bib's point ends over the headlamps
        const bib = box(new RegExp(`body/${end}/fittings/bib/`));
        expect(bib.min[1]).toBeGreaterThan(LAMPS.head + 0.1);
      }
    }
    for (const side of ["left-side", "right-side"]) {
      const vents = new Set(of(new RegExp(`body/sides/${side}/ventilator-`)).map((n) => n.id.split("/")[3]));
      expect(vents.size).toBe(6);
      expect(of(new RegExp(`body/sides/${side}/ventilator-1/${pair ? "mesh" : "blades"}`)).length).toBeGreaterThan(0);
    }
  });

  it("has a distant model in the same colours", () => {
    const lod = dbE10Lod({ livery });
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(lod.sourceTree("x", "x").root).map((n) => n.material));
    for (const b of DBE10_LIVERIES[livery as keyof typeof DBE10_LIVERIES].look.bands) expect(mats.has(b[2]), b[2]).toBe(true);
  });
});
