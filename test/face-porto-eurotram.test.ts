// What tells the Porto Eurotram from the other trams (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { checkSpec } from "../generator/worldTramKit";
import { portoEurotram, portoEurotramLod, portoEurotramSpec } from "../generator/worldTramsEurope";
import { streetBudgetOf } from "../generator/triangleBudget";

describe("the Porto Eurotram", () => {
  const model = portoEurotram();
  const { json, bin } = parseGlb(model.toGlb("t") as never);
  const ts: Tri[] = collectTriangles(json, bin);
  const TIP = 17.5;
  const points = (mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
  /** An end's points of a material, x as metres behind that end's tip. */
  const at = (mat: string, e: number, deep = 3.2) => points(mat).map((p) => [TIP - e * p[0]!, p[1]!, p[2]!] as const).filter((p) => p[0] < deep);
  const ys = (ps: ReadonlyArray<readonly number[]>) => ps.map((p) => p[1]!);
  const ds = (ps: ReadonlyArray<readonly number[]>) => ps.map((p) => p[0]!);

  it("stacks bumper, lettered dash, one raked bowed screen and a silver hood with the display, alike at both ends", () => {
    for (const e of [1, -1]) {
      const glass = at("glass", e).filter((p) => Math.abs(p[2]) < 1.1);
      const [foot, head] = [glass.reduce((a, p) => (p[1] < a[1] ? p : a)), glass.reduce((a, p) => (p[1] > a[1] ? p : a))];
      expect(head[0] - foot[0]).toBeGreaterThan(0.8);
      // bowed in plan: further back at the side than in the middle, at one height
      const low = at("ribbon", e).filter((p) => Math.abs(p[1] - 1.05) < 0.02);
      expect(Math.max(...ds(low.filter((p) => Math.abs(p[2]) > 1))) - Math.min(...ds(low.filter((p) => Math.abs(p[2]) < 0.4)))).toBeGreaterThan(0.15);
      const lettering = at("lettering", e);
      expect(Math.min(...ys(lettering))).toBeGreaterThan(0.75);
      expect(Math.max(...ys(lettering))).toBeLessThan(1.05);
      const display = at("display", e);
      expect(Math.min(...ys(display))).toBeGreaterThan(head[1] + 0.15);
      // silver round the display: ahead of the yellow
      expect(at("roof", e).some((p) => p[1] < 2.6 && Math.abs(p[2]) < 0.9)).toBe(true);
      for (const mat of ["lampHead", "lampRed", "reflector", "pad", "mark", "ledGreen"])
        for (const s of mat === "mark" || mat === "ledGreen" ? [0] : [1, -1])
          expect(at(mat, e).some((p) => (s === 0 ? Math.abs(p[2]) < 0.6 : s * p[2] > 0.4)), `${mat} ${e} ${s}`).toBe(true);
    }
  });

  it("sweeps the yellow from the belt up into the cornice, round a cab window with a curved front edge", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const side = (mat: string) => at(mat, e).filter((p) => s * p[2] > 1.14);
      // the window's front edge leans back ever faster as it rises
      const glass = side("glass").filter((p) => p[0] > 0.9);
      const edge = (y0: number, y1: number) => Math.min(...ds(glass.filter((p) => p[1] >= y0 && p[1] <= y1)));
      const [a, b, c] = [edge(1.0, 1.1), edge(1.7, 1.82), edge(2.38, 2.51)];
      expect(b - a).toBeGreaterThan(0.3);
      expect(c - b).toBeGreaterThan(b - a);
      // yellow ahead of it at every height between belt and cornice
      for (const y of [1.2, 1.6, 2.0, 2.4]) expect(ts.some((t) => {
        if (t.material !== "body") return false;
        const p = t.p.map((q) => [TIP - e * q[0]!, q[1]!, s * q[2]!]);
        return p.every((q) => q[0]! < 2.4 && q[2]! > 0.9) && Math.min(...p.map((q) => q[1]!)) <= y && Math.max(...p.map((q) => q[1]!)) >= y;
      }), `${e} ${s} ${y}`).toBe(true);
    }
  });

  it("cuts vents in the skirt of every bogie module and signs the short ones", () => {
    const s = portoEurotramSpec();
    expect(checkSpec(s)).toEqual([]);
    expect(s.sections).toHaveLength(7);
    expect(s.doorLeaves).toBe(1);
    expect(s.sections[1]! / s.sections[2]!).toBeGreaterThan(3);
    for (const t of s.trucks) for (const side of [1, -1]) {
      const cut = points("vent").filter((p) => Math.abs(TIP - p[0]! - t.at) < 1 && side * p[2]! > 1.3 && p[1]! < 0.6).map((p) => TIP - p[0]! - t.at);
      expect(Math.min(...cut), String(t.at)).toBeLessThan(-0.7);
      expect(Math.max(...cut), String(t.at)).toBeGreaterThan(0.7);
      expect(cut.some((x) => Math.abs(x) < 0.05), String(t.at)).toBe(true);
    }
    for (const side of [1, -1]) expect(points("signText").some((p) => side * p[2]! > 1.3)).toBe(true);
  });

  it("is the published 35 x 2.65 m within its budgets, silver and black faced from afar", () => {
    const xs = ts.flatMap((t) => t.p.map((p) => p[0]!));
    expect(Math.abs(Math.max(...xs) - Math.min(...xs) - 35)).toBeLessThan(0.05);
    expect(portoEurotramSpec().width).toBeCloseTo(2.65, 6);
    expect(model.exteriorTriangleCount()).toBeLessThan(streetBudgetOf(model));
    expect(portoEurotramLod().triangleCount()).toBeLessThanOrEqual(500);
  });
});
