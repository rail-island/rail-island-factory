// The Karosa Axer (docs/models/recognisable-buses.md): what tells it from the other Karosas, what its
// liveries change, and that every one closes in its budget.

import { describe, expect, it } from "vitest";
import { AXER_PARAMS, karosaAxer, karosaAxerLod } from "../generator/worldBuses2";
import { AXER } from "../generator/karosaAxer";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

function load(livery: string) {
  const m = karosaAxer({ livery });
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at `a` along axis i and `b` up, looking along axis k from its `end` side. */
  const seen = (k: 0 | 2, end: 1 | -1, i: 0 | 2, a: number, b: number): string => {
    let best = { at: -Infinity, mat: "" };
    for (const t of ts) {
      const [p, q, r] = t.p as [V3, V3, V3];
      const area = (q[i]! - p[i]!) * (r[1]! - p[1]!) - (r[i]! - p[i]!) * (q[1]! - p[1]!);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((a - p[i]!) * (r[1]! - p[1]!) - (r[i]! - p[i]!) * (b - p[1]!)) / area;
      const v = ((q[i]! - p[i]!) * (b - p[1]!) - (a - p[i]!) * (q[1]! - p[1]!)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = end * (p[k]! + u * (q[k]! - p[k]!) + v * (r[k]! - p[k]!));
      if (d > best.at) best = { at: d, mat: t.material };
    }
    return best.mat;
  };
  return {
    m, glb, ts,
    front: (z: number, y: number) => seen(0, 1, 2, z, y), rear: (z: number, y: number) => seen(0, -1, 2, z, y),
    side: (sd: 1 | -1, u: number, y: number) => seen(2, sd, 0, AXER.length - u, y),
  };
}

describe("the Karosa Axer", () => {
  const bus = load("uherske");

  it("has round lamps in pairs beside a wide mouth, and a screen between two black bands", () => {
    for (const s of [-1, 1]) {
      expect(bus.front(s * 1.02, 0.735)).toBe("lampHead");
      expect(bus.front(s * 0.82, 0.68)).toBe("lampHead");
    }
    expect(bus.front(0.3, 0.78)).toBe("mouth");
    expect(bus.front(0.1, 2.3)).toBe("glass");
    for (const y of [1.56, 2.9]) expect(bus.front(0.1, y)).toBe("band");
  });

  it("drops the window band's corner under the driver's window, on the left alone", () => {
    expect(bus.side(-1, 0.6, 1.7)).toBe("band");
    expect(bus.side(-1, 2.2, 1.7)).toBe("belt");
  });

  it("has louvres between the tail's window and its lid, and tall lamps round the corners", () => {
    expect(bus.rear(0.4, 2.4)).toBe("glass");
    expect(bus.rear(0.4, 1.781)).toBe("grille");
    for (const s of [-1, 1]) expect(bus.rear(s * 1.1, 1.04)).toBe("lampRed");
  });

  it("carries VYDOS's red stripe round the front, along the side and over the middle door", () => {
    const vydos = load("vydos");
    expect(vydos.front(0.3, 0.96)).toBe("zig");
    expect(vydos.front(0.3, 1.3)).toBe("belt");
    for (const u of [4, 7.2, 7.9]) expect(vydos.side(1, u, 1.29), `at ${u}`).toBe("zig");
    expect(vydos.side(1, 4.6, 1.72)).toBe("belt");
  });

  it("closes within its budget, near and far, in every livery", () => {
    for (const { value } of AXER_PARAMS[0]!.values) {
      const livery = value as string;
      const { m, glb, ts } = load(livery);
      expect(m.exteriorTriangleCount(), livery).toBeLessThanOrEqual(streetBudgetOf(m));
      expect(karosaAxerLod({ livery }).triangleCount(), livery).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), livery).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${livery} ${d}`).toEqual([]);
    }
  }, 60_000);
});
