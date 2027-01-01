// DB 472 / 473: the features that make it this train, against the photographs in assets/db-472. See docs/models/db-472.md.
import { describe, expect, it } from "vitest";
import { DB472_DESIGNS, DB472_END_LENGTH } from "../generator/db472";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

const d = DB472_DESIGNS[0]!;
const tip = DB472_END_LENGTH / 2 - 0.3;

describe("the class 472's face and sides", () => {
  for (const livery of ["original", "red"]) {
    const { json, bin } = parseGlb(d.build({ unit: "endCar", livery }).toGlb("e"));
    const tris = collectTriangles(json, bin);
    type Tri = (typeof tris)[number];
    const span = (t: readonly Tri[], k: 0 | 1 | 2): [number, number] => { const v = t.flatMap((q) => q.p.map((p) => p[k])); return [Math.min(...v), Math.max(...v)]; };

    it(`${livery}: a large third lamp on the brow at the roof's edge`, () => {
      const lamp = tris.filter((t) => t.material === "lampHead" && t.p.every((p) => p[1] > 3.5));
      const [a, b] = span(lamp, 1), [z0, z1] = span(lamp, 2);
      expect(b - a).toBeGreaterThan(0.17);
      expect(z1 - z0).toBeGreaterThan(0.17);
      expect(Math.abs((a + b) / 2 - 3.744)).toBeLessThan(0.02);
    });

    it(`${livery}: the coupler's opening cut through the apron's lower edge`, () => {
      // nothing of the apron's paint ahead of the opening's back wall, from its top to the foot
      const skin = ["body", "stripe", "skirtG"];
      const inside = tris.filter((t) => skin.includes(t.material) && t.p.every((p) => p[0] > tip - 0.5 && Math.abs(p[2]) < 0.74 && p[1] < 1.49));
      expect(inside).toEqual([]);
      expect(span(tris.filter((t) => t.material === "lining" && t.p.every((p) => p[0] > tip - 0.9)), 1)[0]).toBeLessThan(0.7);
      // the coupler's gear stands in it
      expect(tris.some((t) => t.material === "steelC" && t.p.every((p) => p[0] > tip && Math.abs(p[2]) < 0.6))).toBe(true);
    });

    it(`${livery}: framed windows, and a collector beam on both sides of both bogies`, () => {
      expect(tris.some((t) => t.material === "frameAl" && t.p.every((p) => Math.abs(p[2]) > 1.5 && p[0] < 5))).toBe(true);
      for (const s of [1, -1]) for (const e of [1, -1]) expect(tris.some((t) => t.material === "shoeRed" && t.p.every((p) => p[2] * s > 1.2 && p[0] * e > 0))).toBe(true);
    });
  }

  it("keeps the original livery's cab beige: no blue on the sides ahead of the first window", () => {
    const { json, bin } = parseGlb(d.build({ unit: "endCar", livery: "original" }).toGlb("e"));
    const tris = collectTriangles(json, bin);
    /** The outermost paint at x, y on the car's +z side. */
    const paint = (x: number, y: number): string => {
      let best = -1, mat = "";
      for (const t of tris) {
        const [a, b, c] = t.p;
        const k = (b![0] - a![0]) * (c![1] - a![1]) - (c![0] - a![0]) * (b![1] - a![1]);
        if (Math.abs(k) < 1e-9) continue;
        const u = ((x - a![0]) * (c![1] - a![1]) - (c![0] - a![0]) * (y - a![1])) / k, v = ((b![0] - a![0]) * (y - a![1]) - (x - a![0]) * (b![1] - a![1])) / k;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = a![2] + u * (b![2] - a![2]) + v * (c![2] - a![2]);
        if (z > best) { best = z; mat = t.material; }
      }
      return mat;
    };
    for (const q of [0.5, 0.8, 1.77, 2.23]) expect(paint(tip - q, 2.4)).toBe("body");
    expect(paint(tip - 2.31, 2.4)).toBe("panel");
  });
});
