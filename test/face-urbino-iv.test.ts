// The Solaris Urbino 12 and 18 of the fourth generation (docs/models/recognisable-buses.md): what makes
// them recognisable, what tells the drives apart, and that every length and drive closes in its budget.

import { describe, expect, it } from "vitest";
import { solarisUrbinoIv, solarisUrbinoIvLod } from "../generator/worldBuses2";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

function load(params: Record<string, string>) {
  const m = solarisUrbinoIv(params);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const xs = ts.flatMap((t) => t.p.map((p) => p[0]!));
  const nose = Math.max(...ts.filter((t) => t.material === "nose" || t.material === "bumper").flatMap((t) => t.p.map((p) => p[0]!)));
  /** The materials met at (h, y) looking along axis `k` from its `end` side; h runs along the other horizontal axis. */
  const seen = (k: 0 | 2, end: 1 | -1, h: number, y: number): string => {
    const j = 2 - k;
    let [best, mat] = [-Infinity, ""];
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[j]! - a[j]!) * (c[1] - a[1]) - (c[j]! - a[j]!) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((h - a[j]!) * (c[1] - a[1]) - (c[j]! - a[j]!) * (y - a[1])) / area;
      const v = ((b[j]! - a[j]!) * (y - a[1]) - (h - a[j]!) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = end * (a[k]! + u * (b[k]! - a[k]!) + v * (c[k]! - a[k]!));
      if (d > best) [best, mat] = [d, t.material];
    }
    return mat;
  };
  /** The highest point over u metres from the nose, 5 cm either side. */
  const top = (u: number): number => {
    let y = -Infinity;
    for (const t of ts) {
      const x = t.p.map((p) => nose - p[0]!);
      if (Math.min(...x) <= u && Math.max(...x) >= u) y = Math.max(y, ...t.p.map((p) => p[1]!));
    }
    return y;
  };
  return { m, glb, ts, xs, nose, seen, top };
}

describe("the Solaris Urbino IV", () => {
  const diesel = load({});
  const cng = load({ drive: "cng", livery: "dpo" });
  const electric = load({ drive: "electric", livery: "mpk" });

  it("has a windscreen whose foot climbs to the driver's side, over angular lamp housings", () => {
    // the kerb is +z, the driver sits at -z
    expect(diesel.seen(0, 1, 0.95, 1.1)).toBe("glass");
    expect(diesel.seen(0, 1, -0.95, 1.06)).toBe("nose");
    for (const e of [-1, 1]) {
      expect(diesel.seen(0, 1, e * 0.9, 0.573)).toBe("lampHead");
      expect(diesel.seen(0, 1, e * 0.62, 0.38)).toBe("housing");
    }
  });

  it("has the angular surrounds over the window line round each wheel", () => {
    for (const end of [1, -1] as const) for (const a of [2.7, 8.6]) expect(diesel.seen(2, end, diesel.nose - (a + 0.1), 1.26), `${a}`).toBe("arch");
  });

  it("has a black tail with a lid and four lamps a side", () => {
    expect(diesel.seen(0, -1, 0, 1.2)).toBe("lid");
    expect(diesel.seen(0, -1, 0.9, 2.2)).toBe("rearGlass");
    for (const e of [-1, 1]) expect([1.11, 0.96, 0.81, 0.67].map((z) => diesel.seen(0, -1, e * z, 0.63))).toEqual(["lampAmber", "lampRed", "lampHead", "lampRed"]);
  });

  it("tells the drives apart by the roof and the engine's louvres", () => {
    expect(diesel.top(7)).toBeLessThan(3.05);
    expect(cng.top(7)).toBeGreaterThan(3.3);
    expect(electric.top(7)).toBeGreaterThan(3.2);
    const slats = (b: ReturnType<typeof load>): string[] => Array.from({ length: 12 }, (_, i) => b.seen(2, -1, b.nose - 11.2, 1.5 + i * 0.02));
    expect(slats(diesel)).toContain("slat");
    expect(slats(electric)).not.toContain("slat");
  });

  it("is an articulated bus at 18 m", () => {
    const long = load({ length: "18" });
    expect(Math.max(...long.xs.filter((x) => x <= long.nose)) - Math.min(...long.xs)).toBeCloseTo(18, 1);
    expect(long.m.rig?.sections?.length).toBe(2);
    expect(diesel.m.rig?.sections).toBeUndefined();
  });

  it("closes within its budget, near and far, in every length and drive", () => {
    for (const length of ["12", "18"]) for (const drive of ["diesel", "cng", "electric"]) {
      const { m, glb, ts } = load({ length, drive });
      const name = `${length} ${drive}`;
      expect(m.exteriorTriangleCount(), name).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
      expect(solarisUrbinoIvLod({ length, drive }).triangleCount(), name).toBeLessThanOrEqual(200);
      expect(findCoplanarOverlaps(glb), name).toEqual([]);
      for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), `${name} ${d}`).toEqual([]);
    }
  }, 60_000);
});
