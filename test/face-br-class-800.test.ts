// What tells the Class 800 from its neighbours (docs/models/recognisable-trains.md; generator/brClass800Nose.ts,
// brClass800Car.ts): a tall blunt nose over a grey valance, slanted lamp units reaching up to the screen's
// foot, the Azuma's red sweep, GWR's small cab window, door leaves folding with the side.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-br-class-800";
type P = readonly [number, number, number];
/** The nose's tip on the driving car alone. */
const TIP = 12.85;

function car(params: Record<string, string>) {
  const glb = designGlb(ID, params), tris = readTriangles(glb).filter((t) => !t.interior);
  /** What shows at (a, b) seen from ahead ("front": side, height), from the +Z side ("side") or from above ("top": d, side); d behind the tip. */
  const seen = (view: "front" | "side" | "top", a: number, b: number): { mat: string; at: P } => {
    const [i, j, k] = view === "front" ? [2, 1, 0] as const : view === "side" ? [0, 1, 2] as const : [0, 2, 1] as const, dir = view === "front" ? -1 : 1;
    let best: { mat: string; at: P } = { mat: "", at: [-99 * dir, -99, -99] };
    for (const t of tris) {
      const [p, q, r] = t.p.map((v): P => [TIP - v[0], v[1], v[2]]) as [P, P, P];
      const det = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / det, v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = [0, 1, 2].map((n) => p[n]! + u * (q[n]! - p[n]!) + v * (r[n]! - p[n]!)) as unknown as P;
      if (at[k] * dir > best.at[k] * dir) best = { mat: t.material, at };
    }
    return best;
  };
  const faces = (mat: string): P[][] => tris.filter((t: Tri) => t.material === mat).map((t) => t.p.map((p): P => [TIP - p[0], p[1], p[2]]));
  return { glb, seen, faces };
}

const gwr = car({ livery: "gwr" }), azuma = car({ livery: "azuma" });
const range = (ps: readonly P[], k: 0 | 1 | 2): number => Math.max(...ps.map((p) => p[k])) - Math.min(...ps.map((p) => p[k]));

describe("the Class 800's nose", () => {
  it("is tall and blunt: the cover nearly upright for half a metre, one line rising from it to the roof", () => {
    const ahead = (y: number): number => gwr.seen("front", 0.1, y).at[0];
    for (const y of [0.8, 1.0, 1.2]) expect(ahead(y), `${y} m up`).toBeLessThan(0.12);
    expect(ahead(1.6)).toBeLessThan(0.55);
    // full bodied low down already a metre back
    for (const s of [1, -1]) expect(gwr.seen("front", s * 0.95, 1.0).at[0]).toBeLessThan(1.1);
    let last = gwr.seen("top", 0.5, 0.1).at[1];
    for (let d = 0.7; d < 3.3; d += 0.2) { const y = gwr.seen("top", d, 0.1).at[1]; expect(y, `${d.toFixed(1)} m back`).toBeGreaterThan(last); last = y; }
  });

  it("stands over a grey valance reaching down to 0.3 m", () => {
    for (const c of [gwr, azuma]) for (const z of [-0.6, 0.4, 0.8]) expect(c.seen("front", z, 0.36).mat, `${z}`).toBe("valance");
  });

  it("has slanted four-cornered lamp units climbing back from the cover's joint to beside the screen's foot", () => {
    for (const c of [gwr, azuma]) {
      const pane = c.faces("lampPane").flat().filter((p) => p[2] > 0);
      expect(range(pane, 1)).toBeGreaterThan(0.4);
      expect(range(pane, 0)).toBeGreaterThan(0.55);
      // high at the rear, low at the front
      const by = [...pane].sort((p, q) => p[1] - q[1]);
      expect(by[by.length - 1]![0] - by[0]![0]).toBeGreaterThan(0.4);
      expect(Math.max(...pane.map((p) => p[1]))).toBeGreaterThan(2.0);
      expect(c.seen("front", 0.878, 1.878).mat).toBe("lampHead");
      expect(c.seen("front", 0.78, 1.703).mat).toBe("lampRed");
    }
  });

  it("carries GWR's small tapered cab window apart from the lamp", () => {
    const glass = gwr.faces("cabPane").flat().filter((p) => p[2] > 0 && p[0] < 3.5), lamp = gwr.faces("lampPane").flat();
    expect(range(glass, 0)).toBeLessThan(1.1);
    expect(range(glass, 1)).toBeLessThan(0.55);
    expect(Math.min(...glass.map((p) => p[0])) - Math.max(...lamp.map((p) => p[0]))).toBeGreaterThan(0.4);
  });

  it("sweeps the Azuma's red from the cab side down to the lamp, over a white and a grey line", () => {
    for (const [d, y] of [[2.0, 2.45], [2.6, 2.85], [3.3, 2.5]] as const) expect(azuma.seen("side", d, y).mat, `${d}, ${y}`).toBe("red");
    for (const [d, y] of [[0.4, 1.0], [0.75, 1.3]] as const) expect(azuma.seen("side", d, y).mat, `${d}, ${y}`).toBe("red");
    // the white flank between the cheek and the sweep, the grey line arching over it
    expect(azuma.seen("side", 1.8, 1.4).mat).toBe("body");
    const column = Array.from({ length: 60 }, (_, k) => azuma.seen("side", 2.9, 1.7 + k * 0.015).mat).filter((q, k, all) => q !== all[k - 1]);
    expect(column.slice(0, 4)).toEqual(["body", "grey", "body", "red"]);
  });
});

describe("the Class 800's cars", () => {
  it("fold the door leaves with the side at the belly and stay in the 2.82 m gauge", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const c = car({ unit, livery: "azuma" }), leaf = c.faces("doorDark").flat().map((p) => Math.abs(p[2])), all = readTriangles(c.glb).flatMap((t) => t.p.map((p) => Math.abs(p[2])));
      expect(Math.max(...leaf)).toBeLessThan(1.37);
      expect(Math.max(...all)).toBeLessThan(1.4);
      expect(findCoplanarOverlaps(c.glb)).toEqual([]);
    }
  });
});
