// The Class 47's recognisable features (generator/brClass47*.ts, docs/models/recognisable-locos.md).

import { describe, expect, it } from "vitest";
import { brClass47, brClass47Lod } from "../generator/brClass47";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type Tris = ReturnType<typeof tris>;
const LIVERIES = ["twoToneGreen", "brBlue", "intercity"] as const;
const green = tris(brClass47()), blue = tris(brClass47({ livery: "brBlue" })), grey = tris(brClass47({ livery: "intercity" }));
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
const wall = (s: 1 | -1, x: number, y: number, all = green) => first(all, 2, s, x, y);

describe("the Class 47", () => {
  it("stands its flat lower face ahead of a ledge and leans two big screens back in a shallow vee", () => {
    for (const e of ENDS) {
      const at = (z: number, y: number) => first(green, 0, e, z, y);
      for (const z of [-0.3, 0.3, -0.9, 0.9]) expect(at(z, 2.68).material).toBe("glass");
      expect(at(0, 3.0).material).toBe("dark");
      // ledge, lean, vee
      expect(at(0.76, 2.2).at - at(0.76, 2.65).at).toBeGreaterThan(0.15);
      expect(at(0.95, 2.65).at - at(0.95, 3.12).at).toBeGreaterThan(0.12);
      expect(at(0.15, 2.65).at - at(0.95, 2.65).at).toBeGreaterThan(0.06);
      expect(at(0.95, 1.5).at).toBeGreaterThan(9.2);
    }
  });

  it("carries the louvred air intake on the brow of the cab's dome", () => {
    for (const e of ENDS) {
      expect(["deep", "fin"]).toContain(first(green, 0, e, 0.2, 3.72).material);
      expect(first(green, 0, e, 0.2, 3.72).at).toBeCloseTo(8.6, 1);
      // the dome falls away beside it
      expect(first(green, 1, 1, e * 8.55, 0.3).at - first(green, 1, 1, e * 8.55, 0.9).at).toBeGreaterThan(0.15);
    }
  });

  it("shows four characters on D1705, two marker lights and a headlight on the later units", () => {
    for (const e of ENDS) {
      const seen = (all: Tris, z: number, y: number) => first(all, 0, e, z, y).material;
      expect(["blind", "blindWhite", "rubber"]).toContain(seen(green, 0.02, 2.05));
      for (const z of [-0.865, 0.865]) for (const all of [green, blue, grey]) expect(seen(all, z, 1.908)).toBe("lampTail");
      for (const all of [blue, grey]) {
        for (const z of [-0.417, 0.417]) expect(seen(all, z, 2.046)).toBe("lampClear");
        expect(seen(all, -e * 0.2, 1.585)).toBe("lampHead");
        expect(seen(all, 0.7, 1.6)).toBe("yellow");
      }
      expect(seen(green, 0.76, 1.6)).toBe("dark");
      expect(seen(green, 0.7, 1.75)).toBe("yellow");
    }
  });

  it("has a porthole behind each cab, a door and three vents in the middle and no grille in the wall", () => {
    for (const s of ENDS) {
      for (const e of ENDS) {
        expect(wall(s, e * 5.6, 2.76).material).toBe("sideGlass");
        expect(wall(s, e * 7.54, 2.85).material).toBe("sideGlass");
        expect(wall(s, e * 8.3, 2.8).material).toBe("sideGlass");
        // the cab over the waist stands in from the body
        expect(wall(s, e * 6.6, 2.7).at - wall(s, e * 7.95, 2.7).at).toBeGreaterThan(0.06);
      }
      for (const y of [2.83, 2.31, 1.62]) expect(wall(s, -0.6, y).material).toBe("deep");
      for (const x of [-6, -4, -2, 2, 4]) expect(["dark", "seam"]).toContain(wall(s, x, 2.55).material);
    }
  });

  it("puts the grilles in the roof's shoulder and the radiator with its two fans at the -X end", () => {
    const dark = (x0: number, x1: number, z: number): boolean => {
      for (let x = x0; x < x1; x += 0.05) for (let k = 0; k < 8; k++) if (first(green, 1, 1, x, z + k * 0.02).material === "deep") return true;
      return false;
    };
    for (const z of [-1.15, 1.02]) {
      for (const [a, b] of [[4.7, 6.6], [1.7, 3.6], [-0.5, 1.3], [-2.85, -0.95]] as const) expect(dark(a, b, z)).toBe(true);
      expect(dark(3.95, 4.5, z)).toBe(false);
    }
    for (const x of [-4.32, -6.02]) expect(first(green, 1, 1, x + 0.25, 0.08).material).toBe("deep");
    expect(first(green, 1, 1, 6.02, 0.08).material).toBe("roofPaint");
    const smoke = brClass47().emitters();
    expect(smoke).toHaveLength(1);
    expect(Math.abs(smoke[0]!.at[0])).toBeLessThan(1.5);
  });

  it("paints each livery's bands", () => {
    for (const s of ENDS) {
      expect([1.5, 2.2, 2.7].map((y) => wall(s, 4.2, y).material)).toEqual(["dark", "light", "dark"]);
      expect([1.5, 1.85, 2.0, 2.12].map((y) => wall(s, 6.05, y, grey).material)).toEqual(["white2", "red", "white2", "grey"]);
      expect(wall(s, 7.98, 2.8, blue).material).toBe("yellow");
      expect(wall(s, 8.3, 2.0, blue).material).toBe("blue");
    }
  });

  it("stands on two Co bogies with the white brake pipes on one side of each", () => {
    const wheels = green.filter((t) => t.material === "tyre").flatMap((t) => t.p.map((p) => p[0]));
    for (const c of [3.43, 5.64, 7.85]) for (const e of ENDS) expect(wheels.some((x) => Math.abs(x - e * c) < 0.1)).toBe(true);
    const pipes = green.filter((t) => t.material === "whitePipe").flatMap((t) => t.p).filter((p) => p[1] > 0.95);
    expect(pipes.length).toBeGreaterThan(0);
    for (const p of pipes) expect(Math.sign(p[0])).toBe(-Math.sign(p[2]));
  });

  it("keeps within budget in every livery, without overlapping faces", () => {
    for (const livery of LIVERIES) {
      const m = brClass47({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
      expect(brClass47Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    }
  });
});
