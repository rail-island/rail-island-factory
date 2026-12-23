// The Skoda 24Tr (docs/models/recognisable-buses.md): what tells the trolleybus from the Citybus whose
// body it has, what its liveries change, and that every one closes in its budget.

import { describe, expect, it } from "vitest";
import { SKODA24TR_PARAMS, skoda24tr, skoda24trLod } from "../generator/worldBuses2";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { TRAM_COLLECTOR_TOP } from "../generator/collector";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

const LENGTH = 11.99;

function load(params: Record<string, string>) {
  const m = skoda24tr(params);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at `a` along axis i and `b` along axis j, looking along axis k from its `end` side. */
  const seen = (k: 0 | 1 | 2, end: 1 | -1, i: number, a: number, j: number, b: number): string => {
    let [best, mat] = [-Infinity, ""];
    for (const t of ts) {
      const [p, q, r] = t.p as [V3, V3, V3];
      const area = (q[i]! - p[i]!) * (r[j]! - p[j]!) - (r[i]! - p[i]!) * (q[j]! - p[j]!);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((a - p[i]!) * (r[j]! - p[j]!) - (r[i]! - p[i]!) * (b - p[j]!)) / area;
      const v = ((q[i]! - p[i]!) * (b - p[j]!) - (a - p[i]!) * (q[j]! - p[j]!)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = end * (p[k]! + u * (q[k]! - p[k]!) + v * (r[k]! - p[k]!));
      if (d > best) [best, mat] = [d, t.material];
    }
    return mat;
  };
  const nodes = (g.json as { animations?: Array<{ name: string }> }).animations?.map((a) => a.name) ?? [];
  const materials = (g.json as { materials: Array<{ name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }> }).materials;
  return { m, glb, ts, nodes, materials, front: (z: number, y: number) => seen(0, 1, 2, z, 1, y), side: (sd: 1 | -1, u: number, y: number) => seen(2, sd, 0, LENGTH - u, 1, y), above: (u: number, z: number) => seen(1, 1, 0, LENGTH - u, 2, z) };
}

describe("the Skoda 24Tr", () => {
  const zlin = load({});

  it("raises two poles to the game's trolley wire, each on its own lowering clip", () => {
    const top = Math.max(...zlin.ts.flatMap((t) => t.p.map((p) => p[1]!)));
    expect(top).toBeLessThanOrEqual(TRAM_COLLECTOR_TOP + 1e-3);
    expect(top).toBeGreaterThan(TRAM_COLLECTOR_TOP - 0.01);
    expect(zlin.nodes.filter((n) => /^trolleypole\d+$/.test(n))).toHaveLength(2);
  });

  it("carries the traction container ahead of the poles and boards open between them behind", () => {
    expect(zlin.above(3, 0.5)).toBe("pod");
    for (const z of [-1, 1]) for (const u of [5.5, 7, 9]) expect(zlin.above(u, z * 1.01)).toBe("pod");
    expect(zlin.above(9, 0)).toBe("ac");
    expect(zlin.above(10.3, 0)).toBe("body");
    // the gap between the boards shows the roof
    expect(zlin.above(6.3, 0.9)).toBe("body");
  });

  it("has a bare recess where the Citybus has its plate", () => {
    expect(zlin.front(0, 0.46)).toBe("red");
    expect(zlin.ts.some((t) => t.material === "plate" || t.material === "plateYellow")).toBe(false);
  });

  it("wears each operator's colours: Plzen's green rail, No. 52's white rear corners", () => {
    const [plzen, m52] = [load({ livery: "plzen" }), load({ livery: "marienbad" })];
    const colour = (b: ReturnType<typeof load>, mat: string): string => JSON.stringify(b.materials.find((x) => x.name === mat)!.pbrMetallicRoughness.baseColorFactor);
    expect(colour(m52, "module")).not.toBe(colour(m52, "body"));
    expect(colour(zlin, "module")).toBe(colour(zlin, "body"));
    for (const sd of [-1, 1] as const) {
      expect(plzen.side(sd, 7, 2.8)).toBe("rail");
      expect(m52.side(sd, LENGTH - 0.77, 1.75)).toBe("module");
    }
    expect(plzen.front(0.58, 0.945)).toBe("plateYellow");
  });

  it("closes within its budget, near and far, in every livery", () => {
    for (const { value: livery } of SKODA24TR_PARAMS[0]!.values) {
      const { m, glb, ts } = load({ livery: livery as string });
      expect(m.exteriorTriangleCount(), livery as string).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
      expect(skoda24trLod({ livery: livery as string }).triangleCount(), livery as string).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), livery as string).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${livery} ${d}`).toEqual([]);
    }
  }, 60_000);
});
