// The Class 66's recognisable features (generator/brClass66*.ts, docs/models/recognisable-locos.md).

import { describe, expect, it } from "vitest";
import { brClass66, brClass66Lod } from "../generator/brClass66";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type Tris = ReturnType<typeof tris>;
const LIVERIES = ["ews", "freightliner", "gbrf"] as const;
const ews = tris(brClass66());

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
const wall = (s: 1 | -1, x: number, y: number, all = ews) => first(all, 2, s, x, y);

describe("the Class 66", () => {
  it("sets its raked face back under a visor cut to an arch, on both ends", () => {
    for (const e of [1, -1] as const) {
      const at = (z: number, y: number) => first(ews, 0, e, z, y);
      // the visor reaches lower toward the corner than on the centre line, and overhangs the face
      expect(at(0.7, 3.45).at - at(0.7, 3.2).at).toBeGreaterThan(0.08);
      expect(at(0.25, 3.44).at).toBeLessThan(at(0.7, 3.45).at - 0.08);
      // two big screens either side of a post, leaning back over a waist that stands ahead of them
      for (const z of [-0.6, 0.6]) expect(at(z, 2.8).material).toBe("glass");
      expect(at(0, 2.8).material).toBe("body");
      expect(at(0.6, 2.4).at - at(0.6, 3.05).at).toBeGreaterThan(0.08);
      // the lamp units stand out on their boxes below, the horn mesh is up in the visor
      expect(at(0.85, 1.65).at - at(0.4, 1.65).at).toBeGreaterThan(0.1);
      expect(["mesh", "wire", "horn"]).toContain(at(0.05, 3.7).material);
    }
  });

  it("differs from side to side: the tall filter screen is on the left only, the radiators on both", () => {
    const slats = ["mesh", "slat"];
    expect(slats).toContain(wall(-1, 5.4, 2.5).material);
    expect(slats).not.toContain(wall(1, 5.4, 2.5).material);
    for (const s of [1, -1] as const) for (const x of [-5.4, -6.9]) expect(slats).toContain(wall(s, x, 2.3).material);
  });

  it("corrugates the wall between the doors", () => {
    const depth = (s: 1 | -1, x: number): number => {
      let turns = 0, last = 0;
      for (let y = 1.86; y < 2.99; y += 0.004) { const d = wall(s, x, y).at; if (last && d > last + 0.003 && d > 1.31) turns++; last = d; }
      return turns;
    };
    expect(depth(1, 0.9)).toBeGreaterThan(10);
    expect(depth(-1, 0.9)).toBeGreaterThan(10);
    expect(depth(1, 8.0)).toBeLessThan(3);
  });

  it("paints the EWS gold above maroon, stepping down a slant to the radiators' lower half", () => {
    for (const s of [1, -1] as const) {
      // between the grooves, clear of the lettering
      expect(wall(s, 1.0, 2.64).material).toBe("gold");
      expect(wall(s, 1.0, 2.05).material).toBe("body");
      expect(wall(s, -3.0, 2.06).material).toBe("gold");
      expect(wall(s, -3.6, 2.42).material).toBe("body");
      expect(wall(s, -8.0, 2.1).material).toBe("gold");
      expect(wall(s, -8.0, 2.9).material).toBe("body");
    }
  });

  it("carries the brown silencer on one half of the roof and the radiator mesh on the other", () => {
    expect(first(ews, 1, 1, 3.6, 0).material).toBe("exhaust");
    expect(["mesh", "wire"]).toContain(first(ews, 1, 1, -6.3, 0.3).material);
    const smoke = brClass66().emitters();
    expect(smoke).toHaveLength(1);
    expect(smoke[0]!.at[0]).toBeGreaterThan(4);
  });

  it("stands on two Co bogies with the frame high over the outer axles and a drum tank between", () => {
    const wheels = ews.filter((t) => t.material === "tyre").flatMap((t) => t.p.map((p) => p[0]));
    for (const c of [4.56, 6.63, 8.7]) for (const e of [1, -1]) expect(wheels.some((x) => Math.abs(x - e * c) < 0.55)).toBe(true);
    const tank = ews.filter((t) => t.material === "tank").flatMap((t) => t.p);
    expect(Math.max(...tank.map((p) => p[2]))).toBeGreaterThan(1.2);
    expect(Math.max(...tank.filter((p) => p[1] < 0.3).map((p) => p[2]))).toBeLessThan(0.7);
  });

  it("writes Freightliner with the i's dots clear of their stems, the second dot red", () => {
    const all = tris(brClass66({ livery: "freightliner" })), slant = 0.16;
    for (const s of [1, -1] as const) {
      const dot = all.filter((t) => t.material === "red" && t.p.every((p) => Math.abs(p[0]) < 5 && p[2] * s > 1.3205)).flatMap((t) => t.p);
      const foot = Math.min(...dot.map((p) => p[1])), low = dot.filter((p) => p[1] < foot + 0.01), x = (Math.min(...low.map((p) => p[0])) + Math.max(...low.map((p) => p[0]))) / 2;
      // straight down the slant: green or shadow in the gap, then the yellow stem to the foot
      const at = (y: number): string => wall(s, x - s * slant * (foot - y), y, all).material;
      expect(at(foot + 0.08)).toBe("red");
      expect(at(foot - 0.024)).not.toBe("yellow");
      for (const y of [2.6, 2.4, 2.2]) expect(at(y)).toBe("yellow");
    }
  });

  it("keeps within budget in every livery, without overlapping faces", () => {
    for (const livery of LIVERIES) {
      const m = brClass66({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
      expect(brClass66Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    }
  });
});
