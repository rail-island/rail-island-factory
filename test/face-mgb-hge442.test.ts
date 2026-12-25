// The HGe 4/4 II redrawn from the maker's drawing and photographs (generator/mgbHge442.ts):
// docs/models/switzerland-trains.md "The HGe 4/4 II".

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { HGE442_BASE, HGE442_HALF, HGE442_LAMP, HGE442_PANELS, HGE442_PIVOT, HGE442_PLOUGH, HGE442_RIBS, HGE442_SIGN, HGE442_W, HGE442_WHEEL } from "../generator/mgbHge442";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, triBounds, type Tri } from "../generator/glbTriangles";

const design = DESIGNS.get("proc-vehicle-mgb-hge442")!;
const model = design.build();
const glb = model.toGlb("t", "vehicle");
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
type P = readonly number[];
/** The triangles of one material whose every corner passes. */
const of = (mat: string, ok: (p: P) => boolean): Tri[] => tris.filter((t) => t.material === mat && t.p.every(ok));
const span = (ts: Tri[], axis: 0 | 1 | 2) => { const v = ts.flatMap((t) => t.p.map((p) => p[axis])); return [Math.min(...v), Math.max(...v)] as const; };

describe("the HGe 4/4 II", () => {
  it("has the drawing's length and is centred across to 0.01 mm", () => {
    for (const b of [glb, design.buildLod().toGlb("t", "vehicle")]) {
      const g = parseGlb(b), { min, max } = triBounds(collectTriangles(g.json, g.bin));
      expect(Math.abs(max[2] + min[2])).toBeLessThan(1e-5);
      // the distant model is the body without its couplers
      if (b === glb) expect(max[0] - min[0]).toBeCloseTo(2 * HGE442_HALF, 3);
    }
  });

  it("sets wide lamps in black housings, the clear lens inside and the red one outside", () => {
    const { lat: [a, b], y: [y0, y1], split } = HGE442_LAMP;
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const at = (p: P) => e * p[0]! > 6.9 && s * p[2]! > a && s * p[2]! < b && p[1]! > y0 && p[1]! < y1;
      const clear = of("lampHead", at), red = of("lampRed", at);
      expect(Math.max(...span(clear, 2).map((z) => s * z))).toBeLessThan(split);
      expect(Math.min(...span(red, 2).map((z) => s * z))).toBeGreaterThan(split);
      // wider than high, both together
      const [z0, z1] = span([...clear, ...red], 2), [v0, v1] = span([...clear, ...red], 1);
      expect(z1 - z0).toBeGreaterThan(1.4 * (v1 - v0));
      expect(v0).toBeGreaterThan(1.3);
    }
  });

  it("carries a deep plough almost down to the rail, swept back from the middle", () => {
    for (const e of [-1, 1]) {
      const p = of("plough", (q) => e * q[0]! > 5.9);
      expect(span(p, 1)[0]).toBeCloseTo(HGE442_PLOUGH.y[0], 3);
      expect(span(p, 2)[1]).toBeCloseTo(HGE442_PLOUGH.w, 3);
      const reach = (ok: (z: number) => boolean) => Math.max(...p.flatMap((t) => t.p).filter((q) => ok(Math.abs(q[2]))).map((q) => e * q[0]));
      expect(reach((z) => z < 0.4) - reach((z) => z > 1.2)).toBeGreaterThan(0.4);
    }
  });

  it("shows its number a quarter of a metre high on both ends and by the door", () => {
    const high = (ts: Tri[]) => { const [a, b] = span(ts, 1); return b - a; };
    for (const e of [-1, 1]) {
      expect(high(of("white", (p) => e * p[0]! > 6.7 && Math.abs(p[2]!) < 0.3 && p[1]! > 1.62))).toBeCloseTo(0.245, 1);
      expect(high(of("white", (p) => e * p[2]! > HGE442_W && Math.abs(e * p[0]! + 5.71) < 0.25 && p[1]! > 1.6 && p[1]! < 2.1))).toBeCloseTo(0.245, 1);
    }
  });

  it("lays the FO sign between the ribs, away from the door, on both sides", () => {
    expect(HGE442_RIBS.length).toBe(10);
    for (const s of [-1, 1]) {
      const bars = of("white", (p) => s * p[2]! > HGE442_W && s * p[0]! > 0 && s * p[0]! < 3.4 && p[1]! > 1.5);
      const [a, b] = span(bars, 0).map((x) => s * x).sort((u, v) => u - v);
      expect(a).toBeCloseTo(HGE442_SIGN.f[0], 3);
      expect(b).toBeCloseTo(HGE442_SIGN.o[1], 3);
      for (const y of HGE442_RIBS) expect(bars.some((t) => t.p.some((p) => Math.abs(p[1] - y) < 0.03))).toBe(false);
      const door = of("glass", (p) => s * p[2]! > 1.3 && Math.abs(p[0]!) < 5);
      expect(span(door, 0).every((x) => s * x < -4)).toBe(true);
    }
  });

  it("hangs its meshes on the fins and raises the rear pantograph only", () => {
    const mesh = of("mesh", () => true);
    const long = HGE442_PANELS.filter(([a, b]) => b - a > 1).length;
    expect(mesh.length).toBe(2 * 2 * 2 * long);
    const carbon = (e: number) => span(of("carbon", (p) => e * p[0]! > 0), 1)[1];
    expect(carbon(-1)).toBeGreaterThan(5.7);
    expect(carbon(1)).toBeLessThan(4.3);
  });

  it("stands on two bogies at the drawing's axles", () => {
    expect(model.rig!.supports!.length).toBe(2);
    const tyre = of("tyre", () => true);
    for (const e of [-1, 1]) for (const d of [-1, 1]) {
      const w = tyre.filter((t) => t.p.every((p) => Math.abs(p[0] - e * HGE442_PIVOT - d * HGE442_BASE) < HGE442_WHEEL + 0.01));
      expect(w.length).toBeGreaterThan(0);
      expect(span(w, 1)[0]).toBeCloseTo(0, 3);
    }
  });

  it("keeps its budget and shows no flickering faces", () => {
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const low = design.buildLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(low.toGlb("t", "vehicle"))).toEqual([]);
  });
});
