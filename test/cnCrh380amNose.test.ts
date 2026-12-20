// The CRH380AM's lead nose (generator/cnCrh380am.ts, docs/models/china-units-3.md "The CRH380AM"):
// a wide, blunt duck bill (the CIT500's lead nose), not the CRH380A's round bullet, growing into the
// long nose with no neck behind it, its skin flat sheet panels (draft 3), painted the body's silver to the tip.
import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-crh380am";

/** The silhouette at the plane x = X: the top, the bottom (above the rail's 0.25 m) and the half width of the body's triangles cut there. */
function cut(tris: Tri[], X: number): { top: number; bot: number; hw: number } {
  let [top, bot, hw] = [-Infinity, Infinity, 0];
  for (const t of tris) {
    for (let i = 0; i < 3; i++) {
      const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
      if ((a[0] - X) * (b[0] - X) > 0 || a[0] === b[0]) continue;
      const s = (X - a[0]) / (b[0] - a[0]);
      const [y, z] = [a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])];
      if (y < 0.25) continue;
      top = Math.max(top, y);
      bot = Math.min(bot, y);
      hw = Math.max(hw, Math.abs(z));
    }
  }
  return { top, bot, hw };
}

describe("the CRH380AM's nose tip", () => {
  const tris = readTriangles(designGlb(ID, { unit: "endCar" }));
  const tipX = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  // d behind the tip over the first 3 m, every 0.25 m
  const ds = Array.from({ length: 12 }, (_, i) => 0.25 + 0.25 * i);
  const cuts = ds.map((d) => cut(tris, tipX - d));

  it("only grows going back: the height and the width never shrink behind the tip", () => {
    for (let i = 1; i < cuts.length; i++) {
      expect(cuts[i]!.top - cuts[i]!.bot, `height at ${ds[i]} m`).toBeGreaterThanOrEqual(cuts[i - 1]!.top - cuts[i - 1]!.bot - 0.005);
      expect(cuts[i]!.hw, `width at ${ds[i]} m`).toBeGreaterThanOrEqual(cuts[i - 1]!.hw - 0.005);
    }
  });

  it("is one convex curve in the side view and the plan: no neck behind the tip", () => {
    // the slopes of the top line, the height and the half width only flatten going back (a ball
    // on a tube flattens and then steepens again behind it)
    const lines: Array<[string, (c: { top: number; bot: number; hw: number }) => number]> = [
      ["top", (c) => c.top], ["height", (c) => c.top - c.bot], ["half width", (c) => c.hw],
    ];
    for (const [name, f] of lines) {
      const slope = ds.slice(1).map((_, i) => (f(cuts[i + 1]!) - f(cuts[i]!)) / 0.25);
      for (let i = 1; i < slope.length; i++) expect(slope[i]!, `${name} slope at ${ds[i + 1]} m`).toBeLessThanOrEqual(Math.min(...slope.slice(0, i)) + 0.02);
    }
  });

  it("is a blunt duck bill: wide and tall a quarter metre behind the tip", () => {
    const c = cuts[0]!;
    expect(c.hw, "half width at 0.25 m").toBeGreaterThan(0.65);
    expect(c.top - c.bot, "height at 0.25 m").toBeGreaterThan(0.6);
    expect(c.hw * 2, "wider than tall").toBeGreaterThan(c.top - c.bot);
  });

  it("is painted the body's silver at the tip, not a grey cover", () => {
    const tip = tris.filter((t) => t.p.some((p) => p[0] > tipX - 0.3) && !t.interior);
    expect(tip.length).toBeGreaterThan(0);
    for (const t of tip) expect(t.material, "tip material").toBe("white");
  });

  it("is flat sheet panels, not a smooth round: most of the skin lies in a few planes", () => {
    // the silver skin from 0.5 m to 6 m behind the tip, grouped by the triangles' normals (within ~1 degree):
    // the smooth draft 2 needed 40 groups for 58% of the area, the panelled nose fits 70% in them
    const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]!);
    const cross = (a: number[], b: number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
    const skin = tris.filter((t) => !t.interior && t.material === "white" && t.p.every((p) => p[0] < tipX - 0.5 && p[0] > tipX - 6 && p[1] > 0.6));
    const items = skin.map((t) => {
      const n = cross(sub(t.p[1]!, t.p[0]!), sub(t.p[2]!, t.p[0]!));
      const a = Math.hypot(...n);
      return { n: n.map((v) => v / (a || 1)), a: a / 2 };
    }).filter((x) => x.a > 1e-6);
    const groups: Array<{ n: number[]; a: number }> = [];
    for (const it of items) {
      const g = groups.find((q) => q.n[0]! * it.n[0]! + q.n[1]! * it.n[1]! + q.n[2]! * it.n[2]! > 0.99985);
      if (g) g.a += it.a;
      else groups.push({ ...it });
    }
    groups.sort((x, y) => y.a - x.a);
    const total = items.reduce((s, x) => s + x.a, 0);
    const top = groups.slice(0, 40).reduce((s, x) => s + x.a, 0);
    expect(top / total, "share of the skin in its 40 largest planes").toBeGreaterThan(0.7);
  });
});
