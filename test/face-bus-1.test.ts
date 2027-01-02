// Bus 1 (generator/bus1.ts) keeps what its native drawing shows (docs/models/recognisable-buses.md):
// the wrapped front, the dropped driver's window, the unequal windows, the diagonal, the stepped tail.

import { describe, expect, it } from "vitest";
import { bus1, bus1Lod } from "../generator/cityBuses";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const m = bus1();
const glb = m.toGlb("test", "vehicle");
const g = parseGlb(glb);
const ts = collectTriangles(g.json, g.bin);

/** What is met first at (p, y) looking along `axis` (0 x, 2 z) from its `end`: the material and how far out it stands. */
function seen(axis: 0 | 2, end: 1 | -1, p: number, y: number): { mat: string; at: number } {
  const o = axis === 0 ? 2 : 0;
  let best = { mat: "", at: -Infinity };
  for (const t of ts) {
    const [a, b, c] = t.p as [V3, V3, V3];
    const area = (b[o] - a[o]) * (c[1] - a[1]) - (c[o] - a[o]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((p - a[o]) * (c[1] - a[1]) - (c[o] - a[o]) * (y - a[1])) / area;
    const v = ((b[o] - a[o]) * (y - a[1]) - (p - a[o]) * (b[1] - a[1])) / area;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = end * (a[axis] + u * (b[axis] - a[axis]) + v * (c[axis] - a[axis]));
    if (at > best.at) best = { mat: t.material, at };
  }
  return best;
}
const front = (z: number, y: number): string => seen(0, 1, z, y).mat;
const rear = (z: number, y: number): string => seen(0, -1, z, y).mat;
/** Along the side at u, the drawing's metres (the nose at 0.1, the tail at 11.4). */
const side = (s: 1 | -1, u: number, y: number): string => seen(2, s, 11.4 - u, y).mat;

describe("Bus 1", () => {
  it("has a blue roof edge, a black line, the wrapped screen, a black panel and slim lamps low in the blue", () => {
    expect([2.85, 2.7, 2.0, 1.1, 0.88].map((y) => front(0.05, y))).toEqual(["body", "band", "glass", "band", "body"]);
    for (const z of [-1.1, 1.1]) expect([front(z, 2.0), front(z, 1.2), front(z, 0.8), front(z, 0.61)]).toEqual(["glass", "band", "body", "lens"]);
  });

  it("drops the driver's window, and the belt climbs in a curve to the others", () => {
    expect([side(-1, 1.0, 1.3), side(-1, 1.0, 1.05)]).toEqual(["glassLight", "body"]);
    for (const s of [-1, 1] as const) {
      expect([side(s, 1.9, 1.42), side(s, 2.6, 1.46)]).toEqual(["band", "body"]);
      for (const u of [3.55, 5.55, 6.75, 8.95]) expect([u - 0.2, u, u + 0.2].map((v) => side(s, v, 2.1)), `divider at ${u}`).toEqual(["glassLight", "band", "glassLight"]);
    }
  });

  it("parts blue and mint along one straight diagonal, under a mint roof", () => {
    for (const s of [-1, 1] as const) {
      for (const u of [6.2, 7.0, 9.2, 10.3]) {
        const line = 1.5 - 0.24 * (u - 5.8);
        expect([side(s, u, line + 0.045), side(s, u, line - 0.05)], `u ${u}`).toEqual(["mint", "body"]);
      }
      expect([side(s, 0.6, 2.84), side(s, 1.2, 2.84), side(s, 11.2, 2.0)]).toEqual(["body", "mint", "mint"]);
    }
  });

  it("steps in at the lamps on a mint tail", () => {
    const out = (y: number): number => seen(0, -1, 0.95, y).at;
    expect(out(1.4) - out(0.9)).toBeGreaterThan(0.08);
    expect(out(1.4) - out(2.65)).toBeGreaterThan(0.08);
    expect(out(0.5) - out(0.9)).toBeGreaterThan(0.05);
    for (const z of [-1.08, 1.08]) expect([2.73, 2.65, 1.02, 0.88, 0.74].map((y) => rear(z, y))).toEqual(["lampAmber", "lampRed", "lampAmber", "lampRed", "lampHead"]);
    expect([rear(0.3, 1.0), rear(0, 2.1), rear(0.3, 1.255)]).toEqual(["mint", "glassDark", "grille"]);
  });

  it("keeps its length and budget, closes, and is mint and blue from afar", () => {
    const xs = ts.filter((t) => t.material === "mint" || t.material === "body").flatMap((t) => t.p.map((q) => q[0]!));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(11.3, 1);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
    const low = parseGlb(bus1Lod().toGlb("low", "vehicle"));
    const mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const k of ["body", "mint", "band"]) expect(mats.has(k), k).toBe(true);
  });
});
