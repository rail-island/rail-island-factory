// The Class 86's recognisable features (generator/brClass86*.ts, docs/models/recognisable-locos.md).

import { describe, expect, it } from "vitest";
import { brClass86, brClass86Lod } from "../generator/brClass86";
import { PANTOGRAPH } from "../generator/brClass86Roof";
import { RAIL_COLLECTOR_TOP } from "../generator/collector";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type Tris = ReturnType<typeof tris>;
const LIVERIES = ["brBlue", "intercity"] as const;
const blue = tris(brClass86()), grey = tris(brClass86({ livery: "intercity" }));
const ENDS = [1, -1] as const;

/** What is met first at (a, b) looking at the model along axis `n` from its end `e`: the material and its coordinate. */
function first(all: Tris, n: 0 | 1 | 2, e: 1 | -1, a: number, b: number): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : n === 1 ? [0, 2] : [0, 1];
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i]! - p[i]!) * (r[j]! - p[j]!) - (r[i]! - p[i]!) * (q[j]! - p[j]!);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]!) * (r[j]! - p[j]!) - (r[i]! - p[i]!) * (b - p[j]!)) / den;
    const v = ((q[i]! - p[i]!) * (b - p[j]!) - (a - p[i]!) * (q[j]! - p[j]!)) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[n]! + (q[n]! - p[n]!) * u + (r[n]! - p[n]!) * v);
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const wall = (s: 1 | -1, x: number, y: number, all = blue) => first(all, 2, s, x, y);
const down = (x: number, z: number, all = blue) => first(all, 1, 1, x, z);

describe("the Class 86", () => {
  it("leans three screens back over a flat lower face", () => {
    for (const e of ENDS) {
      const at = (z: number, y: number) => first(blue, 0, e, z, y);
      for (const z of [-0.95, 0.12, 0.55]) expect(at(z, 2.6).material).toBe("glass");
      for (const z of [-0.32, 0.32]) expect(at(z, 2.8).material).toBe("yellow");
      expect(at(0.7, 1.95).at - at(0.7, 1.55).at).toBeLessThan(0.02);
      expect(at(0.12, 2.6).at - at(0.12, 3.05).at).toBeGreaterThan(0.09);
      expect(at(0.2, 1.8).at).toBeCloseTo(8.46, 1);
    }
  });

  it("has marker lights, red tail lamps and, on 86228, a headlight and yellow only below the waist", () => {
    for (const e of ENDS) {
      const seen = (all: Tris, z: number, y: number) => first(all, 0, e, z, y).material;
      for (const all of [blue, grey]) for (const s of ENDS) {
        expect(seen(all, s * 0.426, 2.124)).toBe("lampClear");
        expect(seen(all, s * 0.87, 1.5)).toBe("lampTail");
        expect(seen(all, s * 0.805, 2.15)).toBe("jumper");
      }
      expect(seen(grey, 0, 1.566)).toBe("lampHead");
      expect(seen(blue, 0, 1.566)).toBe("yellow");
      expect(seen(blue, 0.47, 1.7)).toBe("jumper");
      expect(seen(grey, 0.32, 2.8)).toBe("grey");
    }
  });

  it("domes each cab's roof over an open well", () => {
    for (const e of ENDS) {
      expect(down(e * 6.5, 0.05).at).toBeGreaterThan(3.75);
      expect(down(e * 6.5, 0.05).at - down(e * 6.5, 1.0).at).toBeGreaterThan(0.2);
      expect(["deep", "slat"]).toContain(down(e * 8.05, 0.1).material);
    }
    expect(down(2.5, 0.1).material).toBe("well");
    expect(down(2.5, 1.06).at - down(2.5, 0.1).at).toBeGreaterThan(0.2);
  });

  it("has nine grilles on the -Z side, two pairs and two windows on the +Z side", () => {
    const run = (s: 1 | -1, x: number): string => { const k = new Set([-0.03, 0, 0.03].map((d) => wall(s, x + d, 2.76).material)); return k.has("deep") ? "grille" : k.has("sideGlass") ? "window" : "wall"; };
    for (const x of [5.2, 4.3, 2.0, 0.9, 0, -0.9, -2.0, -4.3, -5.2]) expect(run(-1, x)).toBe("grille");
    for (const x of [5.2, 4.3, -4.3, -5.2]) expect(run(1, x)).toBe("grille");
    for (const x of [2.0, -2.0]) expect(run(1, x)).toBe("window");
    for (const x of [0.9, 0, -0.9, 3.2, -3.2]) expect(run(1, x)).toBe("wall");
    for (const x of [3.2, -3.2]) expect(run(-1, x)).toBe("wall");
    for (const s of ENDS) for (const e of ENDS) for (const x of [6.6, 7.35, 7.85]) expect(wall(s, e * x, 2.8).material).toBe("sideGlass");
  });

  it("paints each livery", () => {
    for (const s of ENDS) {
      expect([1.6, 2.2, 2.7].map((y) => wall(s, 3.2, y).material)).toEqual(["blue", "blue", "blue"]);
      expect([1.6, 1.88, 2.03, 2.3].map((y) => wall(s, 3.2, y, grey).material)).toEqual(["white2", "red", "white2", "grey"]);
      for (const e of ENDS) {
        expect(wall(s, e * 7.62, 2.8).material).toBe("yellow");
        expect(wall(s, e * 7.62, 2.8, grey).material).toBe("grey");
      }
    }
  });

  it("raises its one pantograph over the -X end, the knee to the middle", () => {
    const pan = blue.filter((t) => t.material === "pantograph").flatMap((t) => t.p);
    const strips = blue.filter((t) => t.material === "carbon").flatMap((t) => t.p);
    expect(Math.max(...strips.map((p) => p[1]))).toBeCloseTo(RAIL_COLLECTOR_TOP, 3);
    for (const p of strips) expect(Math.abs(p[0] - PANTOGRAPH.head)).toBeLessThan(0.2);
    const knee = Math.max(...pan.map((p) => p[0]));
    expect(knee).toBeGreaterThan(PANTOGRAPH.hinge[0] + 0.5);
    expect(knee).toBeLessThan(-2);
  });

  it("stands on two Bo bogies with three tall springs a side", () => {
    const wheels = blue.filter((t) => t.material === "tyre").flatMap((t) => t.p.map((p) => p[0]));
    for (const c of [3.35, 6.63]) for (const e of ENDS) expect(wheels.some((x) => Math.abs(x - e * c) < 0.15)).toBe(true);
    expect(Math.min(...blue.flatMap((t) => t.p.map((p) => p[1])))).toBeCloseTo(0, 5);
    for (const s of ENDS) for (const e of ENDS) for (const x of [4.62, 4.91, 5.2]) expect(wall(s, e * x, 1.0).material).toBe("spring");
  });

  it("keeps within budget in every livery, without overlapping faces", () => {
    for (const livery of LIVERIES) {
      const m = brClass86({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
      expect(brClass86Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    }
  });
});
