// What makes the DR 243 / DB 143 / 112 recognisable (assets/dr-243/SOURCES.md): the panes in one frame with the third
// headlamp clear below it, big round lamps, white outside and red inside, beside the number, the body's paint going on
// round an open foot with the buffer beam and two separate ploughs, tall coil springs, and post insulators on the roof.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DR243_LIVERIES, dr243, dr243Lod } from "../generator/dr243.ts";
import { BAND, HALF, LAMPS, OPENING, SCREEN } from "../generator/dr243Body.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front-cab", "front-end", 1], ["rear-cab", "rear-end", -1]] as const;

describe.each(Object.keys(DR243_LIVERIES) as Array<keyof typeof DR243_LIVERIES>)("DR 243 in %s", (livery) => {
  const m = dr243({ livery }), glb = m.toGlb("test"), nodes = leaves(m.sourceTree("x", "x").root), look = DR243_LIVERIES[livery].look;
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
    // the ribs' and thin rails' open ends stand outside the body's own skin
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.05 && p[1]! < 3.9 && Math.abs(p[2]!) < HALF + 0.003 && Math.abs(p[0]!) < 7.2), dir.join()).toEqual([]);
  });

  it("joins both panes in one frame and keeps the third headlamp clear of it", () => {
    for (const [cab] of ENDS) {
      const frame = box(new RegExp(`body/${cab}/skin/windscreen-frame/`)), glass = box(new RegExp(`body/${cab}/fittings/windscreen-`), "glass"), lamp = box(new RegExp(`body/${cab}/fittings/top-headlight/`));
      for (const s of [-1, 1]) expect(Math.max(s * frame.min[2]!, s * frame.max[2]!)).toBeGreaterThan(SCREEN.hw - 0.02);
      expect(glass.min[1]! - lamp.max[1]!).toBeGreaterThan(0.08);
      expect(frame.min[1]! - lamp.max[1]!).toBeGreaterThan(0.05);
    }
  });

  it("has big round lamps, white outside, red inside", () => {
    for (const [cab] of ENDS)
      for (const s of ["left", "right"]) {
        const white = box(new RegExp(`body/${cab}/fittings/${s}-lamps/headlight/`));
        expect(white.max[1]! - white.min[1]!).toBeGreaterThan(0.25);
        const mid = (b: typeof white): number => Math.abs(b.min[2]! + b.max[2]!) / 2;
        expect(mid(white)).toBeCloseTo(LAMPS.white, 2);
        expect(of(new RegExp(`body/${cab}/fittings/${s}-lamps/tail-light/`)).length > 0).toBe(look.redLamps);
        if (look.redLamps) {
          const red = box(new RegExp(`body/${cab}/fittings/${s}-lamps/tail-light/`));
          expect(red.max[1]! - red.min[1]!).toBeGreaterThan(0.3);
          expect(mid(red)).toBeLessThan(mid(white) - 0.3);
          // the number between the red lamps, inside the band
          const number = box(new RegExp(`body/${cab}/fittings/number/`));
          expect(number.max[2]).toBeLessThan(Math.min(Math.abs(red.min[2]!), Math.abs(red.max[2]!)));
          expect(number.min[1]).toBeGreaterThan(BAND[0]);
          expect(number.max[1]).toBeLessThan(BAND[1]);
        } else expect(of(new RegExp(`body/${cab}/fittings/${s}-lamps/tail-glass/`), "lampRed")).toHaveLength(1);
      }
  });

  it("carries the body's paint below the lamps round an open foot with beam, hoses and two ploughs", () => {
    for (const [cab, end, e] of ENDS) {
      // paint beside the cut-out down to the body's foot, none over the beam
      const foot = box(new RegExp(`body/${cab}/skin/`), look.bands[0]![2]);
      expect(foot.min[1]).toBeLessThan(OPENING.y - 0.15);
      const beam = box(new RegExp(`body/${end}/beam/`));
      expect(Math.max(e * beam.min[0]!, e * beam.max[0]!)).toBeLessThan(7.6);
      expect(beam.max[1]).toBeGreaterThan(OPENING.y);
      expect(of(new RegExp(`body/${end}/hoses/`)).length).toBeGreaterThan(8);
      const left = box(new RegExp(`body/${end}/ploughs/left-plough/`)), right = box(new RegExp(`body/${end}/ploughs/right-plough/`));
      expect(right.min[2]! - left.max[2]!).toBeGreaterThan(0.8);
      expect(right.max[1]).toBeLessThan(0.8);
    }
  });

  it("stands on tall coil springs in frames lighter than the beam, under post insulators", () => {
    for (const b of ["front-bogie", "rear-bogie"]) {
      const pivot = box(new RegExp(`bogies/${b}/pivot-springs/`), "spring"), axle = box(new RegExp(`bogies/${b}/(wheelset[^/]*/)axle-spring`), "spring");
      expect(pivot.max[1]! - pivot.min[1]!).toBeGreaterThan(0.6);
      expect(axle.max[1]! - axle.min[1]!).toBeGreaterThan(0.4);
      expect(pivot.max[2]).toBeGreaterThan(1.4);
    }
    const posts = box(/roof-equipment\/high-voltage-line\//, "insulator");
    expect(posts.max[1]! - posts.min[1]!).toBeGreaterThan(0.5);
    expect(posts.max[0]! - posts.min[0]!).toBeGreaterThan(4);
  });

  it("wears its own front paint", () => {
    for (const [cab] of ENDS) {
      expect(of(new RegExp(`body/${cab}/skin/band/`), "white").length > 0).toBe(livery === "dr243");
      expect(of(new RegExp(`body/${cab}/fittings/white-bar/`)).length > 0).toBe(livery === "db143vr");
      expect(of(new RegExp(`body/${cab}/skin/bib/`)).length > 0).toBe(livery === "db112");
      expect(of(new RegExp(`body/${cab}/fittings/badge/`)).length > 0).toBe(livery !== "dr243");
    }
  });

  it("draws no part without area (the paint's upper edge on the crown)", () => {
    const m = dr243({ livery });
    expect(leaves(m.sourceTree("x", "x").root).filter((n) => !n.max).map((n) => n.id)).toEqual([]);
  });

  it("has a distant model in the same colours", () => {
    const lod = dr243Lod({ livery });
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(lod.sourceTree("x", "x").root).map((n) => n.material));
    for (const b of look.bands.filter((q) => q[1] - q[0] > 0.2)) expect(mats.has(b[2]), b[2]).toBe(true);
  });
});
