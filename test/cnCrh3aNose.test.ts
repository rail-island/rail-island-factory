// The CRH3A's nose (generator/cnCrh3aNose.ts, docs/models/china-units-3.md "The CRH3A's body"): the
// rounded coupler cover runs on into the bonnet and the windscreen without a neck or a step (the user's
// complaint about the CR400BF's hatch bulb), and hangs over a skirt that stands back under it, as on the
// photographs of CRH3A-5238 and 5253.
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

describe("the CRH3A's nose", () => {
  const all = readTriangles(designGlb("proc-vehicle-cr-crh3a", { unit: "endCar" }));
  const tipX = triBounds(all).max[0];
  // the skin alone: the wiper stands proud of the windscreen
  const tris = all.filter((t) => t.material !== "wiperArm").map((t) => t.p as readonly [V, V, V]);
  // the centre line's profile: d behind the tip by height, 0.25 - 2.5 m over the rail
  const H = Array.from({ length: 46 }, (_, i) => 0.25 + i * 0.05);
  const D = H.map((h) => tipX - frontAt(tris, h, 0.3));
  const tipRow = D.indexOf(Math.min(...D));
  const at = (h: number): number => D[Math.round((h - 0.25) / 0.05)]!;

  it("has its tip low on the face, on the coupler cover (about 1 m up)", () => {
    expect(H[tipRow]!).toBeGreaterThan(0.75);
    expect(H[tipRow]!).toBeLessThan(1.15);
    expect(D[tipRow]!).toBeLessThan(0.05);
  });

  it("runs back from the tip without a neck: never forward again, no jump over the cover's top", () => {
    for (let i = tipRow + 1; i < H.length; i++) expect(D[i]!, `d at ${H[i]!.toFixed(2)} m`).toBeGreaterThanOrEqual(D[i - 1]! - 0.005);
    for (let i = tipRow + 1; i < H.length; i++) expect(D[i]! - D[i - 1]!, `step at ${H[i]!.toFixed(2)} m`).toBeLessThan(0.16);
    // leaning back ever more up to the cover's seam, and nowhere upright again after it
    for (let i = tipRow + 2; H[i]! <= 1.6; i++) expect(D[i]! - 2 * D[i - 1]! + D[i - 2]!, `bend at ${H[i]!.toFixed(2)} m`).toBeGreaterThanOrEqual(-0.03);
    for (let i = tipRow + 1; i < H.length; i++) if (H[i]! > 1.65) expect(D[i]! - D[i - 1]!, `slope at ${H[i]!.toFixed(2)} m`).toBeGreaterThan(0.04);
  });

  it("hangs its rounded cover over the skirt, whose lip stands back under it", () => {
    expect(at(0.6)).toBeLessThan(0.3);
    expect(at(0.7)).toBeLessThan(0.15);
    expect(at(0.4)).toBeGreaterThan(0.7);
    expect(at(0.25)).toBeGreaterThan(0.7);
    // the lip flares: its foot ahead of its top
    expect(at(0.25)).toBeLessThan(at(0.4));
  });
});
