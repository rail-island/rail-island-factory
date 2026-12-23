// SS Great Britain (generator/ssGreatBritain.ts) as the photographs in Bristol show her: the gilded
// arms and trailboards at the bow, the white bowsprit and second mast with black bands, the tall
// funnel over the buff companionways with their white hollow roofs, the windowed stern gallery.

import { describe, expect, it } from "vitest";
import { shipGreatBritain, shipGreatBritainLod } from "../generator/worldShipsSmall";
import { designGlb, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const { json, bin } = parseGlb(designGlb("proc-vehicle-ship-ss-great-britain"));
const TRIS = collectTriangles(json, bin);
const LOW = parseGlb(toGlb("lod", shipGreatBritainLod()));
const LOD = collectTriangles(LOW.json, LOW.bin);

type Range = readonly [number, number];
/** A triangle's centre as (metres from the stern, height, side). */
const centre = (t: Tri): [number, number, number] => [
  (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3 + 49, (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3, (t.p[0][2] + t.p[1][2] + t.p[2][2]) / 3,
];
const within = (v: number, r: Range): boolean => v >= r[0] && v <= r[1];
/** The box round a material's triangles whose centres lie in a range of u, y and z. */
function box(mat: string, u: Range, y: Range, z: Range): { n: number; u: Range; y: Range; z: Range } {
  const hit = TRIS.filter((t) => t.material === mat).filter((t) => { const c = centre(t); return within(c[0], u) && within(c[1], y) && within(c[2], z); });
  const axis = (k: number, d: number): Range => {
    const v = hit.flatMap((t) => t.p.map((p) => p[k]! + d));
    return [Math.min(...v), Math.max(...v)];
  };
  return { n: hit.length, u: axis(0, 49), y: axis(1, 0), z: axis(2, 0) };
}
const SIDES: ReadonlyArray<readonly [number, Range]> = [[1, [0.05, 11]], [-1, [-11, -0.05]]];

describe("SS Great Britain's looks", () => {
  it("stands inside a ship's budget, with a distant model that keeps the band and the masts", () => {
    const n = shipGreatBritain().triangleCount();
    expect(n).toBeGreaterThan(12_000);
    expect(n).toBeLessThanOrEqual(15_000);
    expect(shipGreatBritainLod().triangleCount()).toBeLessThanOrEqual(100);
    for (const mat of ["band", "spar", "white", "black", "bottom", "hull"]) expect(LOD.some((t) => t.material === mat), mat).toBe(true);
  });

  it("keeps her length, breadth and height in both levels of detail", () => {
    const span = (tris: Tri[], k: number): Range => { const v = tris.flatMap((t) => t.p.map((p) => p[k]!)); return [Math.min(...v), Math.max(...v)]; };
    for (const [tris, bow] of [[TRIS, 62.09552], [LOD, 49]] as const) {
      expect(span(tris, 0)[0]).toBeCloseTo(-49, 4);
      expect(span(tris, 0)[1]).toBeCloseTo(bow, 4);
      expect(span(tris, 1)[0]).toBeCloseTo(0, 4);
      expect(span(tris, 1)[1]).toBeCloseTo(44.8, 4);
      expect(span(tris, 2)[0]).toBeCloseTo(-11, 4);
      expect(span(tris, 2)[1]).toBeCloseTo(11, 4);
    }
  });

  it("carries carved arms, a gilded supporter and a white trailboard sweeping aft on each bow", () => {
    for (const [side, z] of SIDES) {
      const board = box("band", [87.3, 92.2], [9, 11.6], z);
      expect(board.u[1] - board.u[0], `trailboard ${side}`).toBeGreaterThan(4.4);
      expect(box("gold", [87.2, 92.3], [9, 11.8], z).n).toBeGreaterThan(100);
      expect(box("gold", [92.4, 96], [9.6, 14], z).n).toBeGreaterThan(200);
      expect(box("blue", [95.5, 98.5], [11, 14], z).n).toBeGreaterThan(10);
    }
    // the unicorn's horn stands on the port bow only
    expect(box("gold", [95, 95.4], [13.5, 13.9], [0, 5]).n).toBe(0);
    expect(box("gold", [95, 95.4], [13.3, 13.9], [-5, 0]).n).toBeGreaterThan(0);
  });

  it("paints the bowsprit and the second mast white under black bands, the other masts buff", () => {
    expect(box("white", [98, 110.7], [14, 20], [-1, 1]).n).toBeGreaterThan(20);
    expect(box("spar", [98, 111.1], [13, 20], [-1, 1]).n).toBe(0);
    expect(box("white", [67.6, 69], [11, 27.7], [-0.7, 0.7]).y[1]).toBeCloseTo(27.7, 1);
    expect(box("black", [67.6, 69], [13, 27], [-0.7, 0.7]).n).toBeGreaterThan(100);
    for (const u of [81.4, 51.1, 39.2, 25.4, 12.6]) expect(box("spar", [u - 0.6, u + 0.6], [10, 45], [-0.6, 0.6]).y[1], `mast at ${u}`).toBeGreaterThan(37);
  });

  it("stands a tall black funnel over buff companionways with hollow white roofs", () => {
    const funnel = box("black", [55.4, 58.6], [10, 24], [-1.6, 1.6]);
    expect(funnel.y[1]).toBeCloseTo(23.8, 1);
    for (const [, z] of SIDES) {
      const aft = box("house", [38.8, 43], [10, 13], [z[0] < 0 ? -5.9 : 3.36, z[0] < 0 ? -3.36 : 5.9]);
      expect(aft.y[1] - aft.y[0]).toBeGreaterThan(2);
      const roof = box("white", [60.7, 66.8], [10, 13.2], [z[0] < 0 ? -5.5 : 2.7, z[0] < 0 ? -2.7 : 5.5]);
      expect(roof.u[1] - roof.u[0]).toBeGreaterThan(5.5);
      expect(roof.y[1] - roof.y[0]).toBeGreaterThan(1.4);
      expect(funnel.y[1] - roof.y[1]).toBeGreaterThan(9);
    }
  });

  it("glazes the stern gallery with ten windows between gilded mouldings", () => {
    const panes = box("glass", [-0.5, 4], [8.8, 11], [-5, 5]);
    expect(panes.n).toBe(10 * 6 * 2);
    expect(panes.z[1] - panes.z[0]).toBeGreaterThan(8.5);
    expect(box("timber", [-0.5, 4], [8.8, 11], [-5, 5]).n).toBeGreaterThan(100);
    expect(box("gold", [-0.5, 4], [8, 13], [-5.2, 5.2]).n).toBeGreaterThan(800);
  });

  it("paints a band of ports along both sides and turns a red screw ahead of the rudder", () => {
    for (const [side, z] of SIDES) for (let k = 0; k < 21; k++) {
      expect(box("band", [3.6 + k * 4, 6.66 + k * 4], [7.4, 10.5], z).n, `panel ${k}, side ${side}`).toBeGreaterThan(0);
      expect(box("band", [6.7 + k * 4, 7.55 + k * 4], [7.4, 10.5], z).n, `port ${k}, side ${side}`).toBe(0);
    }
    const screw = box("screw", [6.6, 8], [0, 5.2], [-3, 3]);
    expect(screw.z[1] - screw.z[0]).toBeGreaterThan(4);
    expect(box("screw", [3, 5.6], [0, 5.2], [-1, 1]).y[1]).toBeGreaterThan(5);
  });

  it("rails the bulwark from the stern to the forecastle on both sides", () => {
    for (const [side] of SIDES) for (let u = 2.5; u <= 84; u += 0.5) {
      const heights = TRIS.filter((t) => {
        if (t.material !== "black") return false;
        const us = t.p.map((p) => p[0] + 49);
        const ys = t.p.map((p) => p[1]);
        return Math.min(...us) <= u && Math.max(...us) >= u && Math.max(...us) - Math.min(...us) > 1.5 && Math.max(...ys) - Math.min(...ys) < 0.6 && within(centre(t)[2] * side, [4.4, 7.7]) && centre(t)[1] > 11;
      }).map((t) => centre(t)[1]);
      const foot = Math.min(...heights);
      expect(new Set(heights.map((h) => Math.round((h - foot) / 0.36))).size, `rails at ${u}, side ${side}`).toBeGreaterThanOrEqual(3);
    }
  });
});
