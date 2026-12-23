// What makes the UIC-Z coach (generator/uicZCoachBody.ts) recognisable, as measured on the
// photographs in assets/uic-z-coach: the round roof, the flat dark ends with their rubber
// tubes, the lamps in the corners, the dining cars' doorless kitchen end.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { paramCombinations } from "../generator/design";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { zBody } from "../generator/uicZCoachBody";

const ID = "proc-vehicle-uic-z-coach";
const design = DESIGNS.get(ID)!;

interface Leaf {
  id: string;
  material: string;
  min: number[];
  max: number[];
}

function leavesOf(params: Record<string, string>): Leaf[] {
  const t = design.build(params).sourceTree(ID, "UIC-Z coach");
  const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
  return walk(t.root).filter((n) => n.min && n.max).map((n) => ({ id: n.id, material: n.material, min: [...n.min!], max: [...n.max!] }));
}

/** The box over every leaf under `prefix`. */
function bounds(ls: Leaf[], prefix: string): { min: number[]; max: number[] } {
  const own = ls.filter((l) => l.id.startsWith(prefix));
  expect(own.length, prefix).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min[k]!))), max: [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max[k]!))) };
}

const COMBOS = paramCombinations(design.params).map((p) => [`${p.operator} ${p.variant}`, p] as const);

describe("UIC-Z coach", () => {
  it("has a round roof: eight facets a half, no corner of more than 25 degrees over the eaves", () => {
    const roof = zBody(26.4).section.filter((p) => p[1] >= 3.2 - 1e-9).sort((a, b) => b[0] - a[0]);
    expect(roof.length).toBe(17);
    const dir = roof.slice(1).map((p, i) => Math.atan2(p[1] - roof[i]![1], roof[i]![0] - p[0]));
    for (let i = 1; i < dir.length; i++) expect(Math.abs(dir[i]! - dir[i - 1]!)).toBeLessThan((25 * Math.PI) / 180);
  });

  it.each(COMBOS)("%s: roof, ends and lamps as photographed", (_, params) => {
    const ls = leavesOf(params);
    const L = params.variant === "restaurant" && (params.operator === "cd" || params.operator === "cdBlue" || params.operator === "db") ? 26.9 : 26.4;
    // the roof keeps its height to within 0.2 m of the end wall: no hipped end
    const wall = bounds(ls, "front-end/end-wall");
    expect(wall.max[0]).toBeCloseTo(L / 2 - 0.2, 3);
    expect(wall.max[1]).toBeGreaterThan(3.95);
    for (const end of ["front-end", "rear-end"]) {
      // two upright tubes under a roller wider than they stand
      const g = bounds(ls, `${end}/gangway/`);
      expect(g.max[2] - g.min[2]).toBeGreaterThan(2);
      expect(g.max[1]).toBeGreaterThan(3.4);
      for (const lamp of ["lamp-1", "lamp-2"]) {
        const own = ls.filter((l) => l.id.startsWith(`${end}/tail-lamps/${lamp}/`));
        expect(own.some((l) => l.material === "lampRed")).toBe(true);
        const b = bounds(ls, `${end}/tail-lamps/${lamp}/`);
        const out = Math.max(Math.abs(b.min[2]!), Math.abs(b.max[2]!));
        // the Bpmz's are round on the end wall; the others wrap the corner, taller than wide
        if (params.operator === "db" && params.variant === "secondClass") expect(out).toBeLessThan(1.25);
        else {
          expect(out).toBeGreaterThan(1.33);
          expect(b.max[1]! - b.min[1]!).toBeGreaterThan(0.28);
        }
      }
    }
  });

  it("gives the seat coaches a beaded roof and the dining cars a smooth one", () => {
    for (const [, params] of COMBOS) expect(leavesOf(params).some((l) => l.id.includes("roof-beads/")), JSON.stringify(params)).toBe(params.variant !== "restaurant");
  });

  it("has no door at a dining car's kitchen end; DB's has a tall frosted window there", () => {
    for (const operator of ["cd", "cdBlue", "db", "obb", "regiojet"]) {
      const ls = leavesOf({ operator, variant: "restaurant" });
      const doors = ls.filter((l) => /^body\/(right|left)-side\/door-\d+\/outline/.test(l.id));
      expect(new Set(doors.map((l) => Math.sign(l.min[0]!))).size, operator).toBe(1);
    }
    const ls = leavesOf({ operator: "db", variant: "restaurant" });
    const w = ls.filter((l) => l.id.startsWith("body/right-side/window-1/") && l.material === "frosted");
    expect(w.length).toBe(1);
    expect(w[0]!.max[0]).toBeLessThan(-11);
    expect(w[0]!.max[1]! - w[0]!.min[1]!).toBeGreaterThan(1);
  });

  it("runs the DB Avmz and RegioJet's coaches on Fiat bogies with their long yaw dampers", () => {
    for (const [, params] of COMBOS)
      expect(leavesOf(params).some((l) => l.id.startsWith("running-gear/") && l.material === "damper"), JSON.stringify(params)).toBe(params.operator === "regiojet" || (params.operator === "db" && params.variant === "firstClass"));
  });

  it("paints RegioJet's doors silver over yellow and the blue Ampz's first class line yellow", () => {
    const door = leavesOf({ operator: "regiojet", variant: "secondClass" }).filter((l) => l.id.startsWith("body/right-side/door-1/leaf"));
    expect(Math.min(...door.filter((l) => l.material === "doorSilver").map((l) => l.min[1]!))).toBeLessThan(0.9);
    expect(door.some((l) => l.material === "rjYellow" && l.max[1]! <= 1.91)).toBe(true);
    expect(leavesOf({ operator: "cdBlue", variant: "firstClass" }).some((l) => l.id.includes("/paint/") && l.material === "yellow")).toBe(true);
  });
});
