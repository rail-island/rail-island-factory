// What tells the Renfe S-102 "Pato" from the other Talgos (docs/models/spain-trains.md; generator/esS102Nose.ts,
// esS102Car.ts): the broad blunt bill with its deep coupler cover, the name once between the lamps, the side
// window a long triangle pointing down along the windscreen, the crew door plain in the body's paint.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { renfeS102, renfeS102Lod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-s102";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A unit's triangles, points as [d behind the coupling plane ahead, height, side]. */
function unit(params: Record<string, string>, length: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = length / 2;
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
  return { faces, seen };
}

describe.each(["ave", "avlo"])("the S-102's power car, %s", (livery) => {
  const { faces, seen } = unit({ livery }, 20), body = livery === "ave" ? "white" : "violet";
  // d behind the tip: 7 cm behind the coupling plane
  const ahead = (y: number, z = 0.1): number => 10 - seen(0, z, y).at - 0.07;

  it("ends in a broad blunt bill, not in a point", () => {
    // the coupler cover stands half a metre deep, and is as good as flat across 1.2 m
    for (const y of [0.85, 1.0, 1.15]) for (const z of [0.1, 0.6, -0.6]) expect(ahead(y, z), `${y} m up, ${z} m out`).toBeLessThan(0.16);
    expect(ahead(1.0, 0.9)).toBeLessThan(0.42);
    // from above: over 2.2 m wide only 0.6 m behind the tip
    for (const z of [1.1, -1.1]) expect(seen(1, 0.07 + 0.62, z).at).toBeGreaterThan(0.95);
  });

  it("carries the name once, across the bonnet between the lamps", () => {
    const pane = faces("lampPane"), inner = Math.min(...pane.flat().map((p) => Math.abs(p[2])));
    const ink = faces(livery === "ave" ? "purple" : "white").filter((t) => t.every((p) => p[0] < 2.6 && p[1] > (livery === "ave" ? 1.32 : 1.2) && Math.abs(p[2]) < 0.9));
    expect(ink.length).toBeGreaterThan(60);
    const [z0, z1] = span(ink.flat(), 2);
    expect(Math.max(-z0, z1)).toBeLessThan(inner + 0.05);
    expect(z1 - z0).toBeGreaterThan(livery === "ave" ? 1.0 : 0.35);
    // none on the bill's flank behind the lamps
    expect(faces(livery === "ave" ? "purple" : "white").filter((t) => t.every((p) => p[0] > 2.2 && p[0] < 3.6 && p[1] > 1.45 && p[1] < 2 && Math.abs(p[2]) > 1.1))).toHaveLength(0);
  });

  it("has a side window that is a long triangle pointing down toward the bill", () => {
    const g = faces("sideGlass").filter((t) => t.every((p) => p[2] > 0)).flat(), [d0, d1] = span(g, 0);
    expect(d1 - d0).toBeGreaterThan(1.2);
    /** The glass's height at a share of its length. */
    const high = (k: number): number => { const d = d0 + (d1 - d0) * k, near = g.filter((p) => Math.abs(p[0] - d) < 0.16); const [a, b] = span(near, 1); return b - a; };
    expect(high(0.06)).toBeLessThan(high(0.6) * 0.62);
    // its lowest point lies at the front
    const low = g.reduce((p, q) => (q[1] < p[1] ? q : p));
    expect(low[0]).toBeLessThan(d0 + (d1 - d0) * 0.45);
  });

  it("has a crew door in the body's paint between two handrails, without a window", () => {
    // (Avlo's ribbons cross its foot, as photographed)
    for (const y of livery === "ave" ? [1.45, 1.95, 2.45, 2.75] : [2.35, 2.55, 2.75]) expect(seen(2, 0.07 + 8.2, y).mat, `${y} m up`).toBe(body);
    expect(faces("glass")).toHaveLength(0);
    for (const d of [7.675, 8.535]) expect(seen(2, 0.07 + d, 2.0).mat).toBe("rail");
  });

  it("wears its grey roof only above the shoulder's white or violet", () => {
    expect(seen(2, 12, 3.35).mat).toBe(body);
    expect(seen(1, 12, 0.2).mat).toBe("roofG");
  });

  it("stays in the budget", () => {
    expect(renfeS102({ livery }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    for (const u of ["endCar", "middleCar"]) expect(renfeS102Lod({ unit: u, livery }).triangleCount()).toBeLessThanOrEqual(100);
    for (let cars = 3; cars <= 8; cars++) expect(renfeS102Lod({ unit: "train", cars: String(cars), livery }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});

describe("the S-102's coaches", () => {
  const T = unit({ unit: "train", cars: "5" }, 2 * 20 + 3 * 13.14);
  /** The panes over 0.9 m long on the +Z side in a coach, front coach first. */
  const windows = (k: number): number => {
    const a = 20 + 13.14 * k, runs = T.faces("glass").filter((t) => t.every((p) => p[2] > 1 && p[0] > a && p[0] < a + 13.14)).map((t) => span(t, 0)).sort((p, q) => p[0] - q[0]);
    const out: Array<[number, number]> = [];
    for (const r of runs) { const l = out[out.length - 1]; if (l && r[0] < l[1] + 0.05) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); }
    return out.filter((r) => r[1] - r[0] > 0.9).length;
  };

  it("have five windows, the ones beside the power cars four", () => {
    expect([windows(0), windows(1), windows(2)]).toEqual([4, 5, 4]);
  });

  it("stand lower than the power cars, their roof raised only beside them", () => {
    const top = (d: number): number => T.seen(1, d, 0.6).at;
    expect(top(20 + 1.5)).toBeGreaterThan(3.7);
    for (const d of [20 + 9, 20 + 13.14 + 6, 20 + 2 * 13.14 + 4]) expect(top(d), `${d} m back`).toBeLessThan(3.38);
    expect(top(20 + 3 * 13.14 - 1.5)).toBeGreaterThan(3.7);
  });

  it("ride on single axles, one at each joint between coaches", () => {
    const at = [...new Set(T.faces("tread").filter((t) => t.every((p) => p[0] > 19.9 && p[0] < 59.5)).map((t) => Math.round(t.reduce((s, p) => s + p[0], 0) / 3)))].sort((a, b) => a - b);
    const axles = [23.5, 33.14, 46.28, 55.92];
    for (const d of axles) expect(at.some((x) => Math.abs(x - d) < 0.8), `${d}`).toBe(true);
    expect(at.every((x) => axles.some((d) => Math.abs(x - d) < 1.1))).toBe(true);
  });
});
