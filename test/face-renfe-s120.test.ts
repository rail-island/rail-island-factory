// What tells the Renfe S-120 from the other Alvias (docs/models/spain-trains.md; generator/esS120Nose.ts,
// esS120Car.ts): the bulging coupler cover right across the nose, the grey hood down both sides of the
// windscreen, the dark skirt sweeping up behind the cover, the white crew door with a small window in the
// band, the low well under the pantograph.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { renfeS120, renfeS120Lod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-s120";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A car's triangles, points as [d behind the nose's tip (or the end ahead), height, side]. */
function car(params: Record<string, string>, length: number, reach: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = length / 2 - reach;
  const faces = (...mats: string[]): P[][] => tris.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** What shows at the point (a, b) seen along axis k from its positive side. */
  const seen = (k: 0 | 1 | 2, a: number, b: number): { mat: string; at: number } => {
    const [i, j] = k === 0 ? [2, 1] as const : k === 1 ? [0, 2] as const : [0, 1] as const;
    let best = { mat: "", at: -Infinity };
    for (const t of tris) {
      const [p, q, r] = t.p.map((v): P => [k === 0 ? v[0] : front - v[0], v[1], v[2]]) as [P, P, P];
      const det = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / det, v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]);
      if (at > best.at) best = { mat: t.material, at };
    }
    return best;
  };
  return { faces, seen, ahead: (y: number, z: number): number => front - seen(0, z, y).at };
}

const END = car({}, 27.35, 0.07);

describe("the S-120's coupler cover", () => {
  it("bulges across the nose: well ahead of the windscreen's foot, round toward its edge on every side", () => {
    expect(END.ahead(0.82, 0.12)).toBeLessThan(0.03);
    for (const [y, z] of [[1.72, 0.1], [1.2, 1.1], [0.52, 0.1]] as const) expect(END.ahead(y, z), `${y} up, ${z} out`).toBeGreaterThan(0.08);
    for (const [y, z, d] of [[1.0, 0.5, 0.1], [1.0, 0.8, 0.27], [1.0, 1.0, 0.42], [1.4, 0.1, 0.17]] as const) expect(Math.abs(END.ahead(y, z) - d), `${y} up, ${z} out`).toBeLessThan(0.05);
  });

  it("has one dark outline as wide as the nose, a lid and the coupler's red lever on it", () => {
    const seam = END.faces("coverSeam").flat();
    expect(span(seam, 2)[1]).toBeGreaterThan(1.1);
    expect(span(seam, 1)[0]).toBeLessThan(0.55);
    expect(span(seam, 1)[1]).toBeGreaterThan(1.7);
    expect(END.faces("lever").length).toBeGreaterThan(0);
  });

  it("ends the Alvia's stripes at its edge and carries the class 121's across", () => {
    expect(END.seen(0, 0.9, 1.02).mat).toBe("white");
    const avant = car({ livery: "mediaDistancia" }, 27.35, 0.07);
    expect(avant.seen(0, 0.9, 1.03).mat).toBe("purple");
    expect(avant.seen(0, 0.9, 1.15).mat).toBe("orange");
  });
});

describe("the S-120's cab", () => {
  it("wears the grey hood from the roof down both sides of the windscreen, white under its edge", () => {
    for (const s of [1, -1]) for (const [d, z] of [[1.3, 0.965], [1.7, 0.99], [2.5, 1.0], [3.0, 0]] as const) expect(END.seen(1, d, s * z).mat, `${d} back, ${s * z} out`).toBe("hoodG");
    for (const [d, y] of [[1.6, 2.75], [2.3, 3.25], [3.0, 3.4]] as const) expect(END.seen(2, d, y).mat, `${d} back, ${y} up`).toBe("white");
  });

  it("sweeps the dark skirt up behind the cover", () => {
    for (const [d, y, mat] of [[1.05, 0.65, "white"], [1.4, 0.95, "white"], [1.3, 0.62, "skirtG"], [2.45, 0.7, "skirtG"]] as const) expect(END.seen(2, d, y).mat, `${d} back, ${y} up`).toBe(mat);
  });

  it("has a painted crew door with a small window inside the black band", () => {
    for (const y of [1.3, 1.6, 2.9]) expect(END.seen(2, 2.72, y).mat, `${y} up`).not.toMatch(/black|cabGlass|glass/);
    expect(END.seen(2, 2.7, 2.4).mat).toBe("cabGlass");
    const pane = END.faces("cabGlass").filter((t) => t.every((p) => p[2] > 1 && p[0] > 2.4)).flat();
    expect(span(pane, 0)[1] - span(pane, 0)[0]).toBeLessThan(0.4);
    expect(span(pane, 1)[1] - span(pane, 1)[0]).toBeLessThan(0.65);
  });
});

describe("the S-120's cars", () => {
  it("lower the roof under the pantograph behind the hump over the door", () => {
    const top = (d: number): number => END.seen(1, d, 0.9).at;
    expect(top(15) - top(19.2)).toBeGreaterThan(0.12);
    expect(top(26.7) - top(19.2)).toBeGreaterThan(0.05);
  });

  it("have eight long and two short windows a side, the door behind the middle", () => {
    const check = (c: ReturnType<typeof car>, at: number): void => {
      const runs = c.faces("glass").filter((t) => t.every((p) => p[2] > 1.2)).map((t) => span(t, 0)).sort((p, q) => p[0] - q[0]), out: Array<[number, number]> = [];
      for (const r of runs) { const l = out[out.length - 1]; if (l && r[0] < l[1] + 0.05) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); }
      expect(out.filter((r) => r[1] - r[0] > 1)).toHaveLength(8);
      expect(c.seen(2, at, 3.0).mat).toBe("white");
      expect(out.some((r) => r[0] < at && r[1] > at && r[1] - r[0] < 0.5)).toBe(true);
    };
    check(END, 14.73);
    check(car({ unit: "middleCar" }, 26.13, 0.25), 13.14);
  });

  it("stay in the budget, near and far", () => {
    for (const livery of ["alvia", "mediaDistancia"]) for (const unit of ["endCar", "middleCar"]) {
      expect(renfeS120({ livery, unit }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(renfeS120Lod({ livery, unit }).triangleCount()).toBeLessThanOrEqual(100);
    }
    for (const cars of ["2", "3", "4"]) expect(renfeS120Lod({ unit: "train", cars }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(100 * Number(cars));
  });
});
