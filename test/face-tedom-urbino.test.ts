// The TEDOM C 12 and the Solaris Urbino 15 (docs/models/recognisable-buses.md): what makes each
// recognisable from the front, the side and the rear stays on it, and it closes.

import { describe, expect, it } from "vitest";
import { solarisUrbino15 } from "../generator/solarisUrbino15";
import { tedomC12 } from "../generator/worldBuses2";
import type { MeshBuilder } from "../generator/meshBuilder";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

function probe(m: MeshBuilder) {
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at (h, y), looking along axis `k` from its `end` side; h runs along the other horizontal axis. */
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
  const sound = (): void => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]] as V3[]) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
  };
  return { seen, sound };
}

describe("the Solaris Urbino 15", () => {
  const { seen, sound } = probe(solarisUrbino15());

  it("has the windscreen that drops to the kerb over a silver lamp strip", () => {
    // the kerb is +z, the driver sits at -z
    expect(seen(0, 1, 0.95, 1.12)).toBe("glass");
    expect(seen(0, 1, -0.95, 1.12)).toBe("body");
    expect(seen(0, 1, 0.45, 0.6)).toBe("silver");
    for (const z of [-0.955, 0.955]) expect(seen(0, 1, z, 0.69)).toBe("lampHead");
    expect(seen(0, 1, 0, 2.78)).toBe("cap");
  });

  it("has one black window across the tail over a white lid and the lamp strip, and the louvres on the left", () => {
    for (const z of [-1.05, 0, 1.05]) expect(seen(0, -1, z, 1.8)).toBe("rearGlass");
    expect(seen(0, -1, 0, 1.0)).toBe("body");
    for (const z of [-0.86, 0.86]) expect(seen(0, -1, z, 0.67)).toBe("lampRed");
    const engine = [1.6, 1.62, 1.64, 1.66, 1.68].map((y) => seen(2, -1, 14.59 - 13.6, y));
    expect(engine).toContain("slat");
  });

  it("keeps its budget and closes", sound);
});

describe("the TEDOM C 12", () => {
  const { seen, sound } = probe(tedomC12());

  it("has three lamps climbing each corner of the light lid in the dark bumper", () => {
    expect(seen(0, 1, 0.45, 0.7)).toBe("lid");
    expect(seen(0, 1, 0.45, 0.45)).toBe("nose");
    for (const e of [-1, 1]) expect([[0.83, 0.735], [0.955, 0.785], [1.055, 0.885]].map(([z, y]) => seen(0, 1, e * z!, y!))).toEqual(["lampHead", "lampHead", "lampAmber"]);
    expect(seen(0, 1, 0, 1.8)).toBe("glass");
  });

  it("has the tail's dark panel with the louvred door left of the window, lamps in columns, and the engine tower on the left", () => {
    expect(seen(0, -1, 0.5, 2.2)).toBe("glassDark");
    expect(["panel", "grille"]).toContain(seen(0, -1, -0.7, 2.2));
    for (const e of [-1, 1]) expect([1.42, 1.25, 1.08, 0.91].map((y) => seen(0, -1, e * 1.112, y))).toEqual(["lampRed", "lampAmber", "lampHead", "lampRed"]);
    expect([1.6, 1.62, 1.64, 1.66, 1.68].map((y) => seen(2, -1, 12.03 - 11.0, y))).toContain("slat");
  });

  it("keeps its budget and closes", sound);
});
