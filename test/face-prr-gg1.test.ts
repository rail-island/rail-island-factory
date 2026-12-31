// The GG1's nose, sides and paint (generator/usGg1.ts, usGg1Body.ts, usGg1Under.ts): what names the type,
// measured from the photographs in assets/prr-gg1. See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { prrGg1, prrGg1Lod } from "../generator/usGg1";
import { GG1_DRIVERS, GG1_GUIDES } from "../generator/usGg1Under";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";

const LIVERIES = ["brunswick", "tuscan", "pennCentral"];
const STRIPED: ReadonlyArray<readonly [string, string]> = [["brunswick", "gg1Gold"], ["tuscan", "gg1Cream"]];
const GLB = new Map(LIVERIES.map((livery) => [livery, prrGg1({ livery }).toGlb("gg1")]));
const TRIS = new Map(LIVERIES.map((livery) => [livery, readTriangles(GLB.get(livery)!)]));

/** The first surface a ray along axis `k` toward the centre meets, coming from the side `e`, at the other two coordinates. */
function look(livery: string, k: 0 | 1 | 2, e: number, a: number, b: number, tris = TRIS.get(livery)!): { mat: string; at: number } {
  const [i, j] = k === 0 ? [2, 1] as const : k === 1 ? [0, 2] as const : [0, 1] as const;
  let best = -Infinity, mat = "";
  for (const { p: [p, q, r], material } of tris) {
    const D = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(D) < 1e-12) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / D;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / D;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
    if (at > best) [best, mat] = [at, material];
  }
  return { mat, at: best };
}
/** The heights where the stripes' paint begins on a vertical line over the foot line. */
function stripes(livery: string, gold: string, k: 0 | 2, e: number, across: number): number[] {
  const out: number[] = [];
  let was = false;
  // only the triangles this line crosses
  const i = k === 0 ? 2 : 0, near = TRIS.get(livery)!.filter(({ p }) => Math.min(p[0][i], p[1][i], p[2][i]) <= across && Math.max(p[0][i], p[1][i], p[2][i]) >= across);
  for (let y = 1.45; y < 3; y += 0.004) {
    const now = look(livery, k, e, across, y, near).mat === gold;
    if (now && !was) out.push(y);
    was = now;
  }
  return out;
}

describe("the GG1's stripes", () => {
  it.each(STRIPED)("%s: five separate lines along the hood and round the nose, falling all the way", (livery, gold) => {
    for (const s of [1, -1]) {
      for (const a of [8.5, 10, 10.4]) expect(stripes(livery, gold, 2, s, a), `side ${s} at ${a}`).toHaveLength(5);
      let last = Infinity;
      for (const z of [1.1, 0.9, 0.7, 0.55]) {
        const y = stripes(livery, gold, 0, 1, s * z);
        expect(y, `nose ${s * z}`).toHaveLength(5);
        expect(y[4]! - y[0]!).toBeLessThan(last);
        last = y[4]! - y[0]!;
      }
      // level on the side, down at the door's foot
      expect(stripes(livery, gold, 2, s, 8.5)[4]).toBeCloseTo(2.848, 1);
      expect(stripes(livery, gold, 0, 1, s * 0.55)[4]).toBeLessThan(2.0);
    }
  });

  it("leaves Penn Central black with the white logo and a twin headlight", () => {
    for (const s of [1, -1]) {
      expect(stripes("pennCentral", "gg1White", 2, s, 10)).toEqual([]);
      expect(look("pennCentral", 2, s, 0, 3.4).mat).toBe("gg1White");
    }
    for (const y of [3.24, 3.44]) expect(look("pennCentral", 0, 1, 0, y).mat).toBe("lampHead");
    expect(look("pennCentral", 0, 1, 0, 2.86).mat).toBe("gg1Black");
  });
});

describe("the GG1's body", () => {
  it("stands a narrow upright hood well inside the full-width lower body", () => {
    for (const livery of LIVERIES) for (const s of [1, -1]) for (const a of [6.5, 8, 9]) {
      expect(look(livery, 2, s, a, 2.0).at).toBeGreaterThan(1.57);
      expect(look(livery, 2, s, a, 3.7).at).toBeLessThan(1.0);
    }
  });

  it("has the headlight over the keystone in the nose door, the crew window and the grille on one side", () => {
    for (const [livery] of STRIPED) {
      expect(look(livery, 0, 1, 0, 3.3).mat).toBe("lampHead");
      expect(look(livery, 0, 1, 0, 3.02).mat).toBe("gg1Red");
      // the leaf lies behind the strip round it
      expect(look(livery, 0, 1, 0.33, 3.0).at - look(livery, 0, 1, 0.24, 3.0).at).toBeGreaterThan(0.02);
    }
    for (const livery of LIVERIES) for (const e of [1, -1]) {
      for (const s of [1, -1]) expect(look(livery, 2, s, e * 4.2, 3.5).mat).toBe("gg1Pane");
      expect(look(livery, 2, e, e * 7, 2.35).mat).toMatch(/gg1Mesh|gg1Dark/);
      expect(look(livery, 2, -e, e * 7, 2.35).mat).toMatch(/gg1Green|gg1Tuscan|gg1Black/);
      // the doors are recessed between the cab's panels
      for (const s of [1, -1]) expect(look(livery, 2, s, e * 2.95, 2.0).at).toBeLessThan(1.5);
    }
  });

  it("stands on six drivers and two guiding trucks behind deep frames", () => {
    for (const s of [1, -1]) for (const e of [1, -1]) {
      for (const a of GG1_DRIVERS) expect(look("brunswick", 2, s, e * a, 0.72).at).toBeGreaterThan(1.25);
      for (const a of GG1_GUIDES) expect(look("brunswick", 2, s, e * a, 0.46).at).toBeGreaterThan(1.2);
    }
  });
});

describe("the GG1's meshes", () => {
  it.each(LIVERIES)("%s keeps its budgets and lies flat on nothing", (livery) => {
    expect(prrGg1({ livery }).triangleCount()).toBeLessThanOrEqual(16_000);
    const low = prrGg1Lod({ livery });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(GLB.get(livery)!)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("gg1"))).toEqual([]);
    const z = TRIS.get(livery)!.flatMap((t) => t.p.map((p) => p[2]));
    expect(Math.max(...z) + Math.min(...z)).toBeCloseTo(0, 6);
  });
});
