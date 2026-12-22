// The Sugarloaf cable car (generator/sugarloafBondinho.ts, docs/models/world-cabins.md): the
// features that name it in its photographs.

import { describe, expect, it } from "vitest";
import { cabinRopes } from "../generator/cabinKit";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { frameX, halfLengthAt, halfWidthAt, STANDS, WHEELS } from "../generator/sugarloafBondinho";
import { sugarloafBondinho, sugarloafBondinhoLod, sugarloafSpec } from "../generator/worldCabins";

const read = (glb: Uint8Array): Tri[] => { const { json, bin } = parseGlb(glb); return collectTriangles(json, bin); };
const full = read(sugarloafBondinho().toGlb("t"));
const low = read(sugarloafBondinhoLod().toGlb("t"));
const mid = (t: Tri): number[] => [0, 1, 2].map((i) => (t.p[0]![i]! + t.p[1]![i]! + t.p[2]![i]!) / 3);

describe("the Sugarloaf cable car", () => {
  it("is longer than wide, its glazed ends bulging and its lower edge rounded in", () => {
    expect(halfLengthAt(1.4) / halfWidthAt(1.4)).toBeGreaterThan(1.6);
    expect(halfLengthAt(1.4) - halfLengthAt(2.43)).toBeGreaterThan(0.15);
    expect(halfLengthAt(1.4) - halfLengthAt(0.2)).toBeGreaterThan(0.5);
  });

  it("has separate panes between posts on every side, never one band", () => {
    const glass = full.filter((t) => t.material === "glass");
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.6, 1.51], [1.6, 2.42]] as const) {
      const side = glass.filter((t) => t.p.every((p) => p[2] * s > 1.55 && Math.abs(p[0]) < 1.7 && p[1] > y0 && p[1] < y1));
      // four panes, with the door joint and the leaves' posts between them
      for (const x of [-1.2, -0.4, 0.4, 1.2]) expect(side.some((t) => Math.abs(mid(t)[0]! - x) < 0.4), `pane at ${x}`).toBe(true);
      for (const x of [-0.82, 0, 0.82]) expect(side.some((t) => Math.min(...t.p.map((p) => p[0])) < x && Math.max(...t.p.map((p) => p[0])) > x), `post at ${x}`).toBe(false);
    }
    // the vent stands open over the middle pane of both ends
    for (const e of [-1, 1]) expect(glass.some((t) => mid(t)[0]! * e > halfLengthAt(2.1) + 0.1)).toBe(true);
  });

  it("hangs by two A-frames whose four legs reach the roof's edges, near and far", () => {
    for (const ts of [full, low]) {
      const legs = ts.filter((t) => t.material === "hanger");
      for (const x of [-1, 1]) for (const z of [-1, 1]) expect(legs.some((t) => t.p.some((p) => p[0] * x > 1 && p[2] * z > 1.2 && p[1] < 3.1))).toBe(true);
    }
    expect(frameX(2.85) - frameX(5.6)).toBeGreaterThan(0.8);
    // open between the legs: nothing stands in the middle under the crotch
    expect(full.filter((t) => { const [x, y, z] = mid(t); return y! > 3.2 && y! < 4.2 && Math.hypot(x!, z!) < 0.5; })).toHaveLength(0);
  });

  it("rides on eight red wheels a track rope, between two railed platforms", () => {
    const tracks = cabinRopes(sugarloafSpec()).filter((r) => r.kind === "track");
    expect(tracks).toHaveLength(2);
    for (const { z } of tracks) for (const k of [-1, 1]) for (const x of WHEELS) {
      expect(full.filter((t) => t.material === "wheel" && t.p.every((p) => Math.abs(p[2] - z) < 0.06 && Math.hypot(p[0] - k * x, p[1] - 6.785) < 0.19)).length, `wheel at ${k * x}, ${z}`).toBeGreaterThan(20);
    }
    for (const z of [0.92, -0.71]) expect(full.some((t) => t.material === "hanger" && t.p.every((p) => Math.abs(p[2] - z) < 0.03 && p[1] > 6))).toBe(true);
  });

  it("carries six guide wheels under a white floor, the lowest thing on it", () => {
    const tyres = full.filter((t) => t.material === "rubber" && t.p.every((p) => p[1] < 0.15));
    for (const x of STANDS) for (const s of [-1, 1]) expect(tyres.some((t) => Math.abs(mid(t)[0]! - x) < 0.15 && mid(t)[2]! * s > 1.4)).toBe(true);
    expect(Math.min(...tyres.flatMap((t) => t.p.map((p) => p[1])))).toBeCloseTo(0, 4);
  });
});
