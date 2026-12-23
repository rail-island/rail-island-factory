// The CRH1E's nose (generator/cnCrh1eNose.ts, docs/models/china-units-3.md "The CRH1E's body"): a short
// blunt wedge, the coupler cover upright and only a seam outline flush in it - no knob, lip or step at the
// tip (the user's feedback on the high-speed noses). Regression: it was drawn as a long round bullet with
// slit lamps, no swirl by the CRH letters and a tall block on the end car's roof.
import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";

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

describe("the CRH1E's nose", () => {
  const all = readTriangles(designGlb("proc-vehicle-cr-crh1e", { unit: "endCar" }));
  const tipX = triBounds(all).max[0];
  // the skin itself, without the wiper, the bolts, the upper lamps and the characters standing on it
  const tris = all.filter((t) => !["wiperArm", "mark", "bolt", "lampRim", "lampHead"].includes(t.material)).map((t) => t.p as readonly [V, V, V]);
  // the centre line's profile: d behind the tip by height, 0.5 - 3.75 m over the rail (under the roof lamp)
  const H = Array.from({ length: 66 }, (_, i) => 0.5 + i * 0.05);
  const D = H.map((h) => tipX - frontAt(tris, h, 0.3));
  const tipRow = D.indexOf(Math.min(...D));

  it("has its tip on the lower nose, about 1 m up", () => {
    expect(H[tipRow]!).toBeGreaterThan(0.8);
    expect(H[tipRow]!).toBeLessThan(1.25);
    expect(D[tipRow]!).toBeLessThan(0.05);
  });

  const at = (h: number) => D[Math.round((h - 0.5) / 0.05)]!;

  it("stands upright over the coupler cover, then slopes back to a short cab", () => {
    for (const h of [0.75, 1.0, 1.25]) expect(at(h), `cover ${h} m up`).toBeLessThan(0.1);
    // 1 px off in six photographs: 2.0 m up 0.85 m behind the tip, 3.0 m up 2.1 m, 3.5 m up 2.9 m
    expect(Math.abs(at(2.0) - 0.84)).toBeLessThan(0.08);
    expect(Math.abs(at(3.0) - 2.12)).toBeLessThan(0.1);
    expect(Math.abs(at(3.5) - 2.88)).toBeLessThan(0.12);
  });

  it("is one smooth convex curve from the apron to the roof", () => {
    for (let i = tipRow + 1; i < H.length; i++) expect(D[i]!, `d at ${H[i]!.toFixed(2)} m`).toBeGreaterThanOrEqual(D[i - 1]! - 0.02);
    for (let i = tipRow - 1; i >= 0; i--) expect(D[i]!, `d at ${H[i]!.toFixed(2)} m`).toBeGreaterThanOrEqual(D[i + 1]! - 0.02);
    for (let i = 1; i < H.length; i++) expect(Math.abs(D[i]! - D[i - 1]!), `step at ${H[i]!.toFixed(2)} m`).toBeLessThan(0.2);
    for (let i = tipRow + 2; i < H.length; i++) {
      const [a, b] = [D[i - 1]! - D[i - 2]!, D[i]! - D[i - 1]!];
      expect(b, `bend at ${H[i]!.toFixed(2)} m`).toBeGreaterThanOrEqual(a - 0.03);
    }
  });

  /** The [d, y, z] points of a material on the train's right side, over the first 6 m. */
  const points = (...mats: string[]): V[] => all.filter((t) => mats.includes(t.material)).flatMap((t) => (t.p as readonly [V, V, V]).map((p): V => [tipX - p[0], p[1], p[2]])).filter((p) => p[0] < 6 && p[2] > 0);
  const span = (ps: readonly V[], k: 0 | 1 | 2) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))] as const;

  it("carries broad slanted lamp units beside the dark area, the tail lamp at the outer end", () => {
    const unit = points("lampBowl"), tail = points("lampTail"), head = points("lampHead").filter((p) => p[1] < 3);
    expect(span(unit, 1)[1] - span(unit, 1)[0]).toBeGreaterThan(0.35);
    expect(span(unit, 2)[1] - span(unit, 2)[0]).toBeGreaterThan(0.25);
    expect(span(tail, 2)[0]).toBeGreaterThan(span(head, 2)[0] + 0.05);
    expect(span(tail, 1)[0]).toBeGreaterThan(span(head, 1)[1] - 0.03);
  });

  it("has the blue swirl ahead of the CRH letters on both sides", () => {
    const letters = span(points("lettering").filter((p) => p[0] < 4.5), 0);
    const swirl = points("stripe").filter((p) => p[1] > 1.98 && p[0] < letters[0] + 0.01);
    expect(swirl.length).toBeGreaterThan(100);
    expect(span(swirl, 0)[1] - span(swirl, 0)[0]).toBeGreaterThan(0.35);
    expect(all.filter((t) => t.material === "stripe" && t.p.every((p) => p[1] > 1.98 && p[2] < 0)).length).toBeGreaterThan(30);
  });

  it("keeps the roof behind the cab smooth, and paints the stripe in two tones", () => {
    const roof = tris.flatMap((t) => t.map((p) => [tipX - p[0], p[1]] as const));
    expect(Math.max(...roof.filter((p) => p[0] < 12).map((p) => p[1]))).toBeLessThan(4.07);
    expect(Math.max(...roof.map((p) => p[1]))).toBeLessThan(4.2);
    expect(all.some((t) => t.material === "stripePale")).toBe(true);
  });
});
