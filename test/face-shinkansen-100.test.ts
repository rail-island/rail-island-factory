// What makes the 100 series itself (docs/models/shinkansen.md, "The 100 series"; generator/shinkansen100Nose.ts,
// shinkansen100Car.ts): measured on photographs of 123-1 (set X2), 121-5055 (K55), X0, X1 and G49.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-shinkansen-100";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points by material as [d behind the front, height, side]. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = Math.max(...all.flatMap((t) => t.p.map((p) => p[0])));
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { tris, points: (...mats: string[]): P[] => tris(...mats).flat() };
}
/** How many separate windows a row of glass holds on side +Z, from the spans its triangles cover. */
function windowsOf(c: ReturnType<typeof car>): Array<[number, number]> {
  const spans = c.tris("glass", "sideGlass").filter((t) => t.every((p) => p[2] > 1.4 && p[1] > 2.1 && p[1] < 2.8)).map((t) => span(t, 0)).sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const [a, b] of spans) { const last = out[out.length - 1]; if (last && a < last[1] + 0.02) last[1] = Math.max(last[1], b); else out.push([a, b]); }
  return out.filter(([a, b]) => b - a > 0.5);
}

describe("the 100 series' face", () => {
  const { points, tris } = car({ unit: "endCar" });

  it("is a full cone, its tip high and its shoulders wide at the lamps", () => {
    const tip = points("body").filter((p) => p[0] < 0.02);
    expect(span(tip, 1)[0]).toBeGreaterThan(1.3);
    expect(span(points("body").filter((p) => p[0] < 1.27), 2)[1]).toBeGreaterThan(1.0);
  });

  it("closes the coupler behind a large round cap", () => {
    const seam = points("seam").filter((p) => p[0] < 0.62 && p[1] > 0.96), [y0, y1] = span(seam, 1);
    expect(span(seam, 2)[1]).toBeGreaterThan(0.62);
    expect(y1 - y0).toBeGreaterThan(0.95);
    expect((y0 + y1) / 2).toBeGreaterThan(1.45);
  });

  it("wraps the cab in glass between thin posts", () => {
    const screen = points("cabGlass").filter((p) => p[2] > 0), side = points("sideGlass").filter((p) => p[2] > 0 && p[0] < 5.4 && p[1] > 3.2);
    expect(span(screen, 2)[1]).toBeGreaterThan(1.15);
    // the corner post between the screen and the side window, along the foot
    const foot = (ps: P[]): P[] => ps.filter((p) => p[1] < 3.3);
    expect(span(foot(side), 0)[0] - span(foot(screen), 0)[1]).toBeLessThan(0.2);
    // the side window is a tall trapezoid, its rear edge nearly upright
    expect(span(side, 1)[1] - span(side, 1)[0]).toBeGreaterThan(0.4);
    expect(span(side, 0)[1]).toBeLessThan(5.4);
  });

  it("carries slanted lamps that face ahead", () => {
    const head = points("lampHead").filter((p) => p[2] > 0), tail = points("lampTail").filter((p) => p[2] > 0);
    expect(span(head, 0)[1]).toBeLessThan(1.2);
    expect(span(tail, 0)[0]).toBeGreaterThan(span(head, 0)[1]);
    for (const t of tris("lampHead").filter((q) => q[0]![2] > 0)) {
      const [a, b, c] = [t[0]!, t[1]!, t[2]!], u = b.map((v, i) => v - a[i]!), v = c.map((w, i) => w - a[i]!);
      const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      expect(Math.abs(n[0]!) / Math.hypot(n[0]!, n[1]!, n[2]!)).toBeGreaterThan(0.35);
    }
  });
});

describe("the 100 series' two trains", () => {
  const x2 = car({ unit: "endCar", livery: "jnr" }), k55 = car({ unit: "endCar", livery: "jrWest" });

  it("wears a blue band over a thin line, or a grey one over green", () => {
    expect(span(x2.points("blue"), 1)[0]).toBeCloseTo(1.905, 2);
    expect(x2.points("green", "dark").length).toBe(0);
    expect(span(k55.points("green"), 1)[0]).toBeCloseTo(1.81, 2);
    expect(k55.points("blue").length).toBe(0);
  });

  it("has one narrow and six wide windows, ten wide ones in a middle car", () => {
    for (const c of [x2, k55]) {
      const w = windowsOf(c).filter(([a]) => a > 7.9);
      expect(w.length).toBe(7);
      expect(w[0]![1] - w[0]![0]).toBeLessThan(0.9);
      for (const [a, b] of w.slice(1)) expect(b - a).toBeGreaterThan(1.4);
    }
    expect(windowsOf(car({ unit: "middleCar" })).length).toBe(10);
  });

  it("stands its pantograph between two shields at the end beside the end car", () => {
    const m = car({ unit: "middleCar" });
    for (const s of [1, -1]) expect(span(m.points("shield").filter((p) => p[2] * s > 0), 0)[1]).toBeLessThan(4);
  });
});
