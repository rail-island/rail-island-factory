// The CRH2A's nose (generator/cnCrh2aNose.ts, docs/models/china-units.md "The CRH2A's body"). Regression: it
// was drawn 9.2 m long with ridges where it met the body, the canopy too far back over a thin strip of blue,
// the cab's window a skewed patch far ahead of the door, the stripe's end jagged, and without the CRH mark
// and the Chinese lettering.
import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { crh2aSurface, JOIN, K } from "../generator/cnCrh2aNose";

type V = readonly [number, number, number];

/** The front-most x of the surface cut by the plane y = h near the centre line (|z| < zMax). */
function frontAt(tris: ReadonlyArray<readonly [V, V, V]>, h: number, zMax: number): number {
  let best = -Infinity;
  for (const t of tris) {
    const pts: V[] = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i]!, b = t[(i + 1) % 3]!;
      if ((a[1] - h) * (b[1] - h) > 0 || a[1] === b[1]) continue;
      const k = (h - a[1]) / (b[1] - a[1]);
      pts.push([a[0] + k * (b[0] - a[0]), h, a[2] + k * (b[2] - a[2])]);
    }
    if (pts.length < 2) continue;
    const [p, q] = [pts[0]!, pts[1]!];
    for (let s = 0; s <= 16; s++) {
      const x = p[0] + ((q[0] - p[0]) * s) / 16, z = p[2] + ((q[2] - p[2]) * s) / 16;
      if (Math.abs(z) < zMax && x > best) best = x;
    }
  }
  return best;
}

describe("the CRH2A's nose", () => {
  const all = readTriangles(designGlb("proc-vehicle-cr-crh2a", { unit: "endCar" }));
  const tipX = triBounds(all).max[0];
  /** The [d, y, z] points of a material on one side, over the nose. */
  const points = (mat: string, side = 1, to = JOIN): V[] => all.filter((t) => t.material === mat).flatMap((t) => (t.p as readonly [V, V, V]).map((p): V => [tipX - p[0], p[1], p[2] * side])).filter((p) => p[0] < to && p[2] > -1e-6);
  const span = (ps: readonly V[], k: 0 | 1 | 2) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))] as const;

  it("runs back as the photographs measure it", () => {
    const tris = all.filter((t) => ["white", "blue", "screenGlass", "rim", "lampStrip"].includes(t.material)).map((t) => t.p as readonly [V, V, V]);
    const at = (h: number) => tipX - frontAt(tris, h, 0.05);
    expect(at(1.1)).toBeLessThan(0.03);
    // cameras fitted to seven photographs, 1 - 4 px off
    for (const [h, d] of [[1.65, 0.4], [2.0, 1.14], [2.5, 2.4], [3.0, 3.47], [3.4, 4.17], [3.6, 4.93]] as const) expect(Math.abs(at(h) - d), `${h} m up`).toBeLessThan(0.08);
  });

  it("blends into the body without a ridge", () => {
    for (const u of [0, 1, 2, 3, 4, 5]) {
      const line = Array.from({ length: 40 }, (_, i) => crh2aSurface(u, 4.4 + (i * (JOIN - 4.4)) / 39));
      for (let i = 2; i < line.length; i++) for (const k of [1, 2] as const) {
        const [a, b] = [line[i - 1]![k] - line[i - 2]![k], line[i]![k] - line[i - 1]![k]];
        expect(Math.abs(b - a), `line ${u}, step ${i}`).toBeLessThan(0.03);
      }
    }
    // the section widens all the way back and never passes the body's
    let w = 0;
    for (let d = 0.2; d <= JOIN; d += 0.2) { const z = crh2aSurface(5, d)[2]; expect(z).toBeGreaterThanOrEqual(w - 1e-6); w = z; }
    expect(w).toBeLessThanOrEqual(1.69 * K + 1e-6);
  });

  it("wraps a deep blue crescent round the lower glass", () => {
    const blue = points("blue"), glass = points("screenGlass");
    expect(span(blue, 0)[0]).toBeLessThan(2.5);
    expect(span(blue, 0)[1]).toBeGreaterThan(4.6);
    expect(span(glass, 0)[0] - span(blue, 0)[0]).toBeGreaterThan(0.3);
    expect(span(glass, 0)[1]).toBeLessThan(5);
    // lower at the sides than on the centre line
    expect(span(blue, 1)[0]).toBeLessThan(span(blue.filter((p) => p[2] < 0.1), 1)[0] - 0.04);
  });

  it("has the cab's window upright close to the door, and the stripe ending in a point under it", () => {
    for (const side of [1, -1]) {
      const w = points("cabGlass", side);
      expect(span(w, 0)[0]).toBeGreaterThan(5);
      expect(span(w, 0)[1]).toBeLessThan(6);
      expect(span(w, 1)[1] - span(w, 1)[0]).toBeGreaterThan(0.45);
      const stripe = points("stripe", side).filter((p) => p[1] < 2.03), tip = span(stripe, 0)[0];
      expect(Math.abs(tip - 4.42)).toBeLessThan(0.05);
      expect(span(stripe.filter((p) => p[0] < tip + 0.1), 1)[1] - span(stripe.filter((p) => p[0] < tip + 0.1), 1)[0]).toBeLessThan(0.04);
    }
  });

  it("carries the CRH swirl and letters on both sides and the lettering on the bonnet", () => {
    for (const side of [1, -1]) {
      const letters = points("lettering", side).filter((p) => p[0] > 6.9 && p[1] > 2.1), swirl = points("stripe", side).filter((p) => p[1] > 2.04);
      expect(letters.length).toBeGreaterThan(60);
      expect(swirl.length).toBeGreaterThan(100);
      expect(span(swirl, 0)[1]).toBeLessThan(span(letters, 0)[0]);
      expect(points("lettering", side, 2.6).length).toBeGreaterThan(60);
    }
  });

  it("raises one of the eight-car train's two pantographs", () => {
    const t = readTriangles(designGlb("proc-vehicle-cr-crh2a", { unit: "train", cars: "8" })).filter((q) => q.material === "pantograph");
    const xs = (y: number): number[] => t.filter((q) => q.p.some((p) => p[1] > y)).map((q) => q.p[0]![0]);
    expect(Math.max(...xs(4.6)) - Math.min(...xs(4.6))).toBeLessThan(4);
    expect(Math.max(...xs(3.9)) - Math.min(...xs(3.9))).toBeGreaterThan(40);
  });
});
