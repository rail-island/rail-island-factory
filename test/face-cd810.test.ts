// The CD 810 (generator/dmu810.ts, cd810Cab.ts, docs/models/recognisable-trains.md): what makes it
// recognisable from the front, the side and below stays in every livery and at both ends, and closes.

import { describe, expect, it } from "vitest";
import { DMU810_DESIGNS } from "../generator/dmu810";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen, type Tri, type V3 } from "./collision";

/** Each livery's face: the lamp band, the paint round the screens, the roof peak, the apron, its edge, the engine covers. */
const LIVERIES = {
  red: ["red", "cream", "cream", "black", "black", "engine"],
  yellowBand: ["yellow", "red", "red", "red", "red", "grey"],
  blueWhite: ["yellow", "white", "roofLight", "blue", "ploughEdge", "blue"],
  ivoryBand: ["ivory", "red", "red", "red", "ploughEdge", "red"],
  cdBlue: ["white", "skyBlue", "navy", "navy", "ploughEdge", "navy"],
} as const;

describe.each(Object.entries(LIVERIES))("the CD 810 in %s", (livery, [band, surround, peak, apron, edge, covers]) => {
  const d = DMU810_DESIGNS[0]!;
  const m = d.build({ livery });
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** What a ray along `axis` (0 x, 2 z) from its `end` meets first at (a, y): [material, coordinate], a the other horizontal axis. */
  const hit = (axis: 0 | 2, end: 1 | -1, a: number, y: number): [string, number] => {
    const o = axis === 0 ? 2 : 0;
    let [best, mat] = [-Infinity, ""];
    for (const t of ts) {
      const [p, q, r] = t.p as [V3, V3, V3];
      const area = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((a - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / area;
      const v = ((q[o] - p[o]) * (y - p[1]) - (a - p[o]) * (q[1] - p[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const x = end * (p[axis] + u * (q[axis] - p[axis]) + v * (r[axis] - p[axis]));
      if (x > best) [best, mat] = [x, t.material];
    }
    return [mat, best];
  };
  const ends = [1, -1] as const;

  it("has two big windscreens either side of a narrow post, under the peak with its oval twin lamp", () => {
    for (const e of ends) {
      for (const z of [-1.25, -0.2, 0.2, 1.25]) for (const y of [2.15, 2.4]) expect(hit(0, e, z, y)[0]).toBe("glass");
      expect(hit(0, e, 0, 2.5)[0]).toBe(surround);
      for (const z of [-0.9, 0.9]) expect(hit(0, e, z, 3.15)[0]).toBe(peak);
      expect([-0.112, 0, 0.112].map((z) => hit(0, e, z, 3.215)[0])).toEqual(["lampWhite", "rubber", "lampWhite"]);
    }
  });

  it("rakes the screens back under a near upright peak standing out over them", () => {
    for (const e of ends) {
      const [foot, head, brow, crown] = [2.03, 2.975, 3.05, 3.4].map((y) => hit(0, e, 0.02, y)[1]);
      expect(foot! - head!).toBeGreaterThan(0.09);
      expect(brow! - head!).toBeGreaterThan(0.045);
      // never leaning out: a face turned down takes another shade than the paint round the screens
      expect(brow! - crown!).toBeGreaterThan(0.01);
    }
  });

  it("carries paired lamps in boxes standing out of the lamp band", () => {
    for (const e of ends) {
      const face = hit(0, e, 0.4, 1.5);
      expect(face[0]).toBe(band);
      for (const s of [-1, 1]) {
        expect(hit(0, e, s * 0.965, 1.64)[0]).toBe("lampWhite");
        expect(hit(0, e, s * 1.255, 1.64)[0]).toBe("lampRed");
        const box = hit(0, e, s * 1.11, 1.53);
        expect(box[0]).toBe(band);
        expect(box[1] - face[1]).toBeGreaterThan(0.1);
      }
    }
  });

  it("shows the whole running number clear of the lamp boxes", () => {
    const bounds = (ids: RegExp) => {
      const nodes: Array<{ id: string; min?: readonly number[]; max?: readonly number[] }> = [];
      const walk = (n: any): void => { if (n.children) n.children.forEach(walk); else nodes.push(n); };
      walk(m.sourceTree("t", "t").root);
      const own = nodes.filter((n) => n.max && ids.test(n.id));
      return { low: Math.min(...own.map((n) => n.min![1]!)), top: Math.max(...own.map((n) => n.max![1]!)) };
    };
    // the CSD number stands beside the box; CD's below it, far enough down not to be hidden from above
    if (livery !== "red")
      for (const end of ["front-end", "rear-end"])
        expect(bounds(new RegExp(`^${end}/lamps/left/housing`)).low - bounds(new RegExp(`^${end}/running-number`)).top).toBeGreaterThan(0.08);
  });

  it("has the apron with its corners cut away behind the wide buffers", () => {
    for (const e of ends) {
      expect(hit(0, e, 0, 0.45)[0]).toBe(apron);
      expect(hit(0, e, 0, 0.3)[0]).toBe(edge);
      // the lower corners are open: nothing of the apron (or anything near this end) there
      for (const s of [-1, 1]) {
        expect(hit(0, e, s * 1.4, 0.4)[1]).toBeLessThan(6);
        expect(hit(0, e, s * 1.06, 1.05)[0]).toBe("buffer");
      }
    }
  });

  it("has six windows with hopper lights, the numbered door leaves and the engine covers", () => {
    for (const s of ends) {
      for (let i = 0; i < 6; i++) {
        const x = 2.04 + 1.536 * i + 0.67 - 13.103 / 2;
        expect([2.3, 2.6, 2.8].map((y) => hit(2, s, x, y)[0])).toEqual(["glass", "silver", "glass"]);
        if (i) expect(hit(2, s, x - 0.77, 2.4)[0]).toBe(surround === "white" ? "blue" : surround);
      }
      expect(hit(2, s, 0.8, 0.8)[0]).toBe(covers);
      for (const e of ends) expect(hit(2, s, e * (13.103 / 2 - 1.38), 2.4)[0]).toBe("glass");
    }
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
  });

  it("closes, without flicker, near and far", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(d.buildLod({ livery }).toGlb("test", "vehicle"))).toEqual([]);
    const tris = ts.map((t) => t.p as unknown as Tri);
    for (const dir of [[1, 0.1, 0.05], [0.6, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(tris, dir, 0.04)).toEqual([]);
  });
});
