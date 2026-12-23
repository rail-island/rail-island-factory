// The Doppelmayr Omega IV gondola's recognisable features (generator/doppelmayrOmega.ts, measured on
// assets/doppelmayr-omega/): the barrel shell on all four sides, one wide pane in each end, the arm bent
// out to the door side, one grip on the rope, and extents the game can recentre without moving the rope.

import { describe, expect, it } from "vitest";
import { cabinDatums } from "../generator/cabinKit";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { OMEGA_PARAMS, omegaSpec, WORLD_CABIN_SPECS } from "../generator/worldCabins";

const OMEGA = WORLD_CABIN_SPECS.find((c) => c.id === "veh-doppelmayr-omega")!;
const glbOf = (color: string): Uint8Array => OMEGA.build({ color }).toGlb(OMEGA.id);
const trisOf = (glb: Uint8Array): Tri[] => {
  const { json, bin } = parseGlb(glb);
  return collectTriangles(json, bin);
};
const COLOURS = OMEGA_PARAMS[0]!.values.map((v) => v.value);
const red = trisOf(glbOf("red"));
/** The extents of a material's points along an axis between two heights. */
const reach = (ts: readonly Tri[], mats: readonly string[], axis: 0 | 2, y0: number, y1: number): [number, number] => {
  const v = ts.filter((t) => mats.includes(t.material)).flatMap((t) => t.p).filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[axis]);
  return [Math.min(...v), Math.max(...v)];
};

describe("the Omega IV cabin", () => {
  it("is a barrel: widest at mid-height, a quarter narrower at the floor and the roof, on its sides and its ends", () => {
    for (const axis of [0, 2] as const) {
      const w = (y0: number, y1: number): number => { const [a, b] = reach(red, ["body"], axis, y0, y1); return b - a; };
      const mid = w(1.3, 1.4);
      expect(w(0.155, 0.165) / mid).toBeGreaterThan(0.68);
      expect(w(0.155, 0.165) / mid).toBeLessThan(0.8);
      expect(w(2.475, 2.485) / mid).toBeGreaterThan(0.68);
      expect(w(2.475, 2.485) / mid).toBeLessThan(0.8);
    }
  });

  it("has one pane across each end, no post in it", () => {
    for (const s of [-1, 1]) {
      const pane = red.filter((t) => t.material === "glass" && t.p.every((p) => s * p[0] > 0.8 && Math.abs(p[1] - 1.3) < 0.7) && Math.max(...t.p.map((p) => p[2])) - Math.min(...t.p.map((p) => p[2])) > 1.4);
      expect(pane.length).toBeGreaterThan(0);
      const posts = red.filter((t) => ["body", "frame"].includes(t.material) && t.p.some((p) => s * p[0] > 1 && Math.abs(p[2]) < 0.8 && p[1] > 1.2 && p[1] < 2.2));
      expect(posts).toHaveLength(0);
    }
  });

  it("hangs on an arm that swings out to the door side and comes back over the rope", () => {
    const mid = (y0: number, y1: number): number => { const [a, b] = reach(red, ["arm"], 2, y0, y1); return (a + b) / 2; };
    expect(reach(red, ["arm"], 2, 2.8, 3.0)[0]).toBeLessThan(-0.45); // the beam over the roof
    expect(mid(3.4, 3.5)).toBeGreaterThan(0.35); // the upright
    expect(mid(4.25, 4.4)).toBeLessThan(0.3); // leaning back in
    const [g0, g1] = reach(red, ["grip"], 0, 4.43, 4.47);
    expect(g1 - g0).toBeGreaterThan(0.9); // one grip lying along the rope
  });

  it.each(COLOURS)("keeps the rope over its middle, the sill at 0.4 m and no surface on another (%s)", (color) => {
    const glb = glbOf(color);
    const pts = trisOf(glb).flatMap((t) => t.p);
    for (const axis of [0, 2]) {
      const v = pts.map((p) => p[axis]!);
      expect(Math.min(...v) + Math.max(...v)).toBeCloseTo(0, 3);
    }
    const d = cabinDatums(omegaSpec({ color }));
    expect([d.rope, d.sill]).toEqual([4.45, 0.4]);
    // also the slivers under the usual 10 cm2: a line of cabins (proc-preview-cablecar-line) draws them larger
    expect(findCoplanarOverlaps(glb, 1e-4)).toEqual([]);
    expect(findCoplanarOverlaps(OMEGA.buildLod({ color }).toGlb(OMEGA.id))).toEqual([]);
  });
});
