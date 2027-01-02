// The Skoda 24Tr with the Citelis body (docs/models/recognisable-buses.md): what tells its two versions
// apart and from the Citelis 12M, what its liveries change, and that every one closes in its budget.

import { describe, expect, it } from "vitest";
import { SKODA24TR_CITELIS_PARAMS, skoda24trCitelis, skoda24trCitelisLod } from "../generator/worldBuses2";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { TRAM_COLLECTOR_TOP } from "../generator/collector";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

function load(params: Record<string, string>) {
  const m = skoda24trCitelis(params);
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

const [VERSIONS, LIVERIES] = SKODA24TR_CITELIS_PARAMS.map((p) => p.values.map((v) => v.value as string)) as [string[], string[]];

describe("the Skoda 24Tr with the Citelis body", () => {
  const [b, a] = [load({}), load({ version: "1a" })];

  it("raises two poles to the game's trolley wire in both versions, each on its own lowering clip", () => {
    for (const bus of [a, b]) {
      const top = Math.max(...bus.ts.flatMap((t) => t.p.map((p) => p[1]!)));
      expect(top).toBeLessThanOrEqual(TRAM_COLLECTOR_TOP + 1e-3);
      expect(top).toBeGreaterThan(TRAM_COLLECTOR_TOP - 0.01);
      expect(bus.clips.filter((n) => /^trolleypole\d+$/.test(n))).toHaveLength(2);
    }
  });

  it("covers the 1B's roof with a hood rising from over the windscreen, with a gap across it behind the poles", () => {
    const ys = [0.7, 1.1, 1.6, 2.4].map((u) => b.above(u, 0));
    expect(ys.map((h) => h.mat)).toEqual(["pod", "pod", "pod", "pod"]);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!.y).toBeGreaterThan(ys[i - 1]!.y);
    for (const u of [3.3, 9.0]) for (const z of [-1.05, 1.05]) expect(b.above(u, z).y).toBeLessThan(b.above(u, 0).y - 0.05);
    for (const z of [-1, 1]) expect(b.above(6.45, z).y).toBeLessThan(3.05);
  });

  it("has the 1A's air conditioner standing off the roof and its container behind it", () => {
    expect(a.above(0.95, 0).mat).toBe("ac");
    expect(a.above(0.95, 0).y).toBeGreaterThan(3.12);
    expect(a.above(3.3, 0)).toMatchObject({ mat: "pod" });
    expect(a.above(3.3, 0).y).toBeGreaterThan(3.35);
    expect(b.ts.some((t) => t.material === "ac")).toBe(false);
  });

  it("has neither the Citelis's registration plates nor its badge", () => {
    for (const bus of [a, b]) expect(bus.ts.some((t) => t.material === "plate")).toBe(false);
  });

  it("wears each operator's colours: Plzen's green rail and yellow plates, Teplice's yellow tail on a white body", () => {
    const [plzen, teplice] = [load({ livery: "plzen" }), load({ livery: "teplice" })];
    expect(plzen.colour("rail")).not.toBe(plzen.colour("body"));
    expect(plzen.ts.some((t) => t.material === "plateYellow")).toBe(true);
    expect(teplice.colour("module")).toBe(teplice.colour("pod"));
    expect(teplice.colour("module")).not.toBe(teplice.colour("body"));
    expect(b.colour("module")).toBe(b.colour("body"));
  });

  it("closes within its budget, near and far, in every version and livery", () => {
    for (const version of VERSIONS) for (const livery of LIVERIES) {
      const name = `${version} ${livery}`;
      const { m, glb, ts } = load({ version, livery });
      expect(m.exteriorTriangleCount(), name).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
      expect(skoda24trCitelisLod({ version, livery }).triangleCount(), name).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), name).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${name} ${d}`).toEqual([]);
    }
  }, 60_000);
});
