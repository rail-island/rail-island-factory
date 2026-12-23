// What makes the end car a Shinkansen 0 series and not another bullet train
// (docs/models/shinkansen-0.md; generator/shinkansen0Nose.ts, shinkansen0Car.ts):
// measured on photographs of 21-1, 22-1, 21-120, 22-7951 and 922-26.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { carLayout } from "../generator/shinkansen0Car";
import { noseZ } from "../generator/shinkansen0Nose";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-shinkansen-0";
type P = readonly [number, number, number];

function model(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const tip = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  const own = (mats: readonly string[]): Tri[] => tris.filter((t) => mats.includes(t.material));
  /** The points of materials as [d behind the tip, height, side]. */
  const points = (...mats: string[]): P[] => own(mats).flatMap((t) => t.p.map((p): P => [tip - p[0], p[1], p[2]]));
  /** Whether a triangle of the materials covers (d, y) seen from the +Z side. */
  const covers = (mats: readonly string[], d: number, y: number): boolean =>
    own(mats).some((t) => {
      const q = t.p.map((p) => [tip - p[0] - d, p[1] - y, p[2]] as const);
      if (q.some((p) => p[2] < 0.3)) return false;
      const c = [0, 1, 2].map((i) => { const [a, b] = [q[i]!, q[(i + 1) % 3]!]; return a[0] * b[1] - a[1] * b[0]; });
      return c.every((v) => v >= -1e-9) || c.every((v) => v <= 1e-9);
    });
  return { tris, points, covers };
}
const top = (ps: P[], d: number, w = 0.03) => Math.max(...ps.filter((p) => Math.abs(p[0] - d) < w).map((p) => p[1]));

describe("the Shinkansen 0 series' face", () => {
  const jnr = model({});

  it("is a short round bullet: a circular cap seam, a full crown rising to the windscreen's foot", () => {
    const seam = jnr.points("seam").filter((p) => p[0] < 0.49 && p[0] > 0.455);
    expect(seam.length).toBeGreaterThan(40);
    for (const p of seam) {
      const r = Math.hypot(p[1] - 1.755, p[2]);
      expect(r).toBeGreaterThan(0.62);
      expect(r).toBeLessThan(0.72);
    }
    const skin = jnr.points("cap", "body");
    expect(top(skin, 0.18)).toBeGreaterThan(2.1);
    expect(top(skin, 0.47)).toBeCloseTo(2.44, 1);
    expect(top(skin, 1.04)).toBeCloseTo(2.78, 1);
    // fat in plan too: over half the width half a metre behind the tip
    expect(noseZ(0.47, 1.755)).toBeGreaterThan(0.6);
    expect(noseZ(2.2, 1.7)).toBeGreaterThan(1.3);
  });

  it("carries its blue level round under the nose, down to the rail in front and on over the bogies", () => {
    const skin = jnr.points("cap", "body").filter((p) => p[0] < 5);
    expect(Math.min(...skin.map((p) => p[1]))).toBeGreaterThan(1.0);
    const blue = jnr.points("plough");
    expect(Math.min(...blue.map((p) => p[0]))).toBeLessThan(0.1);
    expect(Math.min(...blue.map((p) => p[1]))).toBeCloseTo(0.17, 1);
    for (let d = 1; d < 24.8; d += 0.21) expect(jnr.covers(["plough", "skirt", "fin", "slot"], d, 0.9), `blue at ${d.toFixed(2)}`).toBe(true);
  });

  it("stands a V-shaped vane out of the plough, its point low in the middle", () => {
    const vane = jnr.points("plough").filter((p) => p[1] > 0.6 && p[0] < 1.05);
    const mid = vane.filter((p) => Math.abs(p[2]) < 0.02);
    // the point juts ahead of the sheet behind it
    expect(Math.min(...mid.filter((p) => p[1] < 0.8).map((p) => p[0]))).toBeLessThan(0.14);
  });

  it("frames separate panes in an upright cab standing on the bonnet", () => {
    const glass = jnr.points("cabGlass");
    expect(Math.min(...glass.map((p) => p[0]))).toBeGreaterThan(2.2);
    expect(Math.max(...glass.map((p) => p[0]))).toBeLessThan(4.3);
    expect(Math.min(...glass.map((p) => p[1]))).toBeGreaterThan(3.0);
    expect(Math.max(...glass.map((p) => p[1]))).toBeLessThan(3.66);
    // a post on the centre line and one between the two side panes
    expect(Math.min(...glass.map((p) => Math.abs(p[2])))).toBeGreaterThan(0.02);
    const side = (d: number) => jnr.covers(["cabGlass"], d, 3.25);
    expect([side(3.45), side(3.78), side(4.0)]).toEqual([true, false, true]);
  });

  it("puts two head lamps one over the other and the tail lamp in each round lamp", () => {
    const head = jnr.points("lampGlass").filter((p) => p[2] > 0), tail = jnr.points("lampRed").filter((p) => p[2] > 0);
    const mean = (ps: P[], k: 0 | 1) => ps.reduce((t, p) => t + p[k], 0) / ps.length;
    expect(mean(head, 1)).toBeCloseTo(1.764, 1);
    expect(mean(tail, 0)).toBeLessThan(mean(head, 0));
  });

  it("shows each livery on the build it was photographed on", () => {
    expect(carLayout("endCar", "large").windows).toHaveLength(8);
    expect(carLayout("endCar", "small").windows).toHaveLength(14);
    expect(carLayout("endCar", "test")).toMatchObject({ doors: [] });
    const green = model({ livery: "freshGreen" }), yellow = model({ livery: "doctorYellow" });
    // the green line lies right under the grey band; the yellow train has no band round its windows
    expect([green.covers(["line"], 15, 2.02), green.covers(["band"], 6.5, 2.4)]).toEqual([true, true]);
    expect([yellow.covers(["band"], 15, 1.85), yellow.covers(["band"], 9, 2.4), yellow.covers(["body"], 9, 2.4)]).toEqual([true, false, true]);
  });
});
