// The Skoda 25Tr (docs/models/recognisable-buses.md): what tells the trolleybus from the Citelis 18M
// whose body it has, what its liveries change, and that every one closes in its budget.

import { describe, expect, it } from "vitest";
import { SKODA25TR_PARAMS, skoda25tr, skoda25trLod } from "../generator/worldBuses2";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { TRAM_COLLECTOR_TOP } from "../generator/collector";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

function load(params: Record<string, string>) {
  const m = skoda25tr(params);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nose = Math.max(...ts.flatMap((t) => t.p.map((p) => p[0]!)));
  /** The height of the topmost triangle at `u` metres from the nose and `z`, and its material. */
  const above = (u: number, z: number): { y: number; mat: string } => {
    let best = { y: -Infinity, mat: "" };
    for (const t of ts) {
      const [p, q, r] = t.p as [V3, V3, V3];
      const area = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
      if (Math.abs(area) < 1e-9) continue;
      const a = ((nose - u - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (z - p[2])) / area;
      const b = ((q[0] - p[0]) * (z - p[2]) - (nose - u - p[0]) * (q[2] - p[2])) / area;
      if (a < 0 || b < 0 || a + b > 1) continue;
      const y = p[1] + a * (q[1] - p[1]) + b * (r[1] - p[1]);
      if (y > best.y) best = { y, mat: t.material };
    }
    return best;
  };
  const clips = (g.json as { animations?: Array<{ name: string }> }).animations?.map((a) => a.name) ?? [];
  const colour = (mat: string): string => JSON.stringify((g.json as { materials: Array<{ name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }> }).materials.find((x) => x.name === mat)!.pbrMetallicRoughness.baseColorFactor);
  return { m, glb, ts, above, clips, colour };
}

describe("the Skoda 25Tr", () => {
  const brno = load({});

  it("raises two poles to the game's trolley wire, each on its own lowering clip", () => {
    const top = Math.max(...brno.ts.flatMap((t) => t.p.map((p) => p[1]!)));
    expect(top).toBeLessThanOrEqual(TRAM_COLLECTOR_TOP + 1e-3);
    expect(top).toBeGreaterThan(TRAM_COLLECTOR_TOP - 0.01);
    expect(brno.clips.filter((n) => /^trolleypole\d+$/.test(n))).toHaveLength(2);
  });

  it("has a dome rising from over the windscreen and rounded to both sides, and a hood on the rear section", () => {
    const ys = [0.7, 1.1, 1.5, 2.6].map((u) => brno.above(u, 0));
    expect(ys.map((h) => h.mat)).toEqual(["pod", "pod", "pod", "pod"]);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!.y).toBeGreaterThan(ys[i - 1]!.y);
    for (const u of [3.3, 11.8]) {
      expect(brno.above(u, 0).y).toBeGreaterThan(3.35);
      for (const z of [-1.05, 1.05]) expect(brno.above(u, z).y).toBeLessThan(brno.above(u, 0).y - 0.05);
    }
  });

  it("opens the hood round the poles ahead of the joint", () => {
    expect(brno.above(8.85, 0.7).y).toBeLessThan(3.1);
    for (const z of [-1.05, 1.05]) expect(brno.above(8.6, z).mat).toBe("pod");
  });

  it("has neither the Citelis's registration plates nor its badge", () => {
    expect(brno.ts.some((t) => t.material === "plate")).toBe(false);
  });

  it("wears each operator's colours: Plzen's green rail and yellow plate, Zlin's yellow roof", () => {
    const [plzen, zlin] = [load({ livery: "plzen" }), load({ livery: "zlin" })];
    expect(plzen.colour("rail")).not.toBe(plzen.colour("body"));
    expect(plzen.ts.some((t) => t.material === "plateYellow")).toBe(true);
    for (const b of [brno, zlin]) {
      expect(b.colour("rail")).toBe(b.colour("body"));
      expect(b.ts.some((t) => t.material === "plateYellow")).toBe(false);
    }
    expect(new Set([brno, plzen, zlin].map((b) => b.colour("skirt"))).size).toBe(3);
  });

  it("closes within its budget, near and far, in every livery", () => {
    for (const { value: livery } of SKODA25TR_PARAMS[0]!.values) {
      const { m, glb, ts } = load({ livery: livery as string });
      expect(m.exteriorTriangleCount(), livery as string).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
      expect(skoda25trLod({ livery: livery as string }).triangleCount(), livery as string).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), livery as string).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${livery} ${d}`).toEqual([]);
    }
  }, 60_000);
});
