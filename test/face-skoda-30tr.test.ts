// The Skoda 30Tr (docs/models/recognisable-buses.md): what tells it from the other trolleybuses, what its
// liveries change, and that every one closes in its budget.

import { describe, expect, it } from "vitest";
import { SKODA30TR_PARAMS, skoda30tr, skoda30trLod } from "../generator/worldBuses2";
import { SKODA30 } from "../generator/skoda30tr";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { TRAM_COLLECTOR_TOP } from "../generator/collector";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

const L = SKODA30.length;

function load(params: Record<string, string>) {
  const m = skoda30tr(params);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** What is met first at `a` along axis i and `b` along axis j, looking along axis k from its `end` side: how far out, and its material. */
  const seen = (k: 0 | 1 | 2, end: 1 | -1, i: number, a: number, j: number, b: number): { at: number; mat: string } => {
    let best = { at: -Infinity, mat: "" };
    for (const t of ts) {
      const [p, q, r] = t.p as [V3, V3, V3];
      const area = (q[i]! - p[i]!) * (r[j]! - p[j]!) - (r[i]! - p[i]!) * (q[j]! - p[j]!);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((a - p[i]!) * (r[j]! - p[j]!) - (r[i]! - p[i]!) * (b - p[j]!)) / area;
      const v = ((q[i]! - p[i]!) * (b - p[j]!) - (a - p[i]!) * (q[j]! - p[j]!)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = end * (p[k]! + u * (q[k]! - p[k]!) + v * (r[k]! - p[k]!));
      if (d > best.at) best = { at: d, mat: t.material };
    }
    return best;
  };
  const json = g.json as { animations?: Array<{ name: string }>; materials: Array<{ name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }> };
  return {
    m, glb, ts, clips: json.animations?.map((a) => a.name) ?? [],
    colour: (mat: string): string => JSON.stringify(json.materials.find((x) => x.name === mat)!.pbrMetallicRoughness.baseColorFactor),
    front: (z: number, y: number) => seen(0, 1, 2, z, 1, y).mat, rear: (z: number, y: number) => seen(0, -1, 2, z, 1, y).mat,
    side: (sd: 1 | -1, u: number, y: number) => seen(2, sd, 0, L - u, 1, y).mat, above: (u: number, z: number) => seen(1, 1, 0, L - u, 2, z),
  };
}

describe("the Skoda 30Tr", () => {
  const zlin = load({});

  it("raises two poles to the game's trolley wire, each on its own lowering clip", () => {
    const top = Math.max(...zlin.ts.flatMap((t) => t.p.map((p) => p[1]!)));
    expect(top).toBeLessThanOrEqual(TRAM_COLLECTOR_TOP + 1e-3);
    expect(top).toBeGreaterThan(TRAM_COLLECTOR_TOP - 0.01);
    expect(zlin.clips.filter((n) => /^trolleypole\d+$/.test(n))).toHaveLength(2);
  });

  it("has one windscreen under a brow in the body's colour, and a bare field where a bus has its plate", () => {
    for (const z of [-0.9, 0.3, 0.9]) expect(zlin.front(z, 1.9)).toBe("glass");
    expect(zlin.front(0.3, 2.76)).toBe("body");
    expect(zlin.front(0.1, 0.46)).toBe("skirt");
    expect(zlin.ts.some((t) => t.material === "plate")).toBe(false);
  });

  it("carries the container between two boards, the poles behind it, and the resistors' rack at the back", () => {
    for (const z of [0, -1.03, 1.03]) expect(zlin.above(5, z).mat).toBe("pod");
    // open between the container and the boards
    expect(zlin.above(5, 0.8).at).toBeLessThan(3.1);
    expect(zlin.above(10, 0.3).at).toBeGreaterThan(3.05);
    expect(zlin.above(1.1, -0.23).mat).toBe("ac");
  });

  it("ends the pane behind the last door higher than the others, on the door side alone", () => {
    expect(zlin.side(1, 11.45, 1.15)).toBe("body");
    expect(zlin.side(-1, 11.45, 1.15)).toBe("band");
  });

  it("has lamp columns, slots and the reels' box on the tail", () => {
    for (const z of [-1.05, 1.05]) expect(zlin.rear(z, 0.86)).toBe("lampRed");
    expect(zlin.rear(0.75, 1.586)).toBe("slot");
    expect(zlin.rear(0.17, 1.68)).toBe("reel");
    expect(zlin.rear(0.3, 2.2)).toBe("glass");
  });

  it("wears each operator's colours: Hradec Kralove's yellow stripe over red, Teplice's black under the screen", () => {
    const [hradec, teplice] = [load({ livery: "hradec" }), load({ livery: "teplice" })];
    expect(hradec.side(1, 5.6, 0.88)).toBe("stripe");
    expect(hradec.colour("stripe")).not.toBe(hradec.colour("body"));
    expect(hradec.colour("stripeFront")).toBe(hradec.colour("skirt"));
    expect(teplice.front(0.5, 1.08)).toBe("mask");
    expect(teplice.colour("mask")).toBe(teplice.colour("band"));
    expect(zlin.colour("mask")).toBe(zlin.colour("body"));
  });

  it("closes within its budget, near and far, in every livery", () => {
    for (const { value } of SKODA30TR_PARAMS[0]!.values) {
      const livery = value as string;
      const { m, glb, ts } = load({ livery });
      expect(m.exteriorTriangleCount(), livery).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
      expect(skoda30trLod({ livery }).triangleCount(), livery).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), livery).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${livery} ${d}`).toEqual([]);
    }
  }, 60_000);
});
