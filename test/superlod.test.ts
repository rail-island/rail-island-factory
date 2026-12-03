// A building's superlod (generator/superlod.ts, docs/models/lod.md "Superlod"):
// the convex ground polygon, the main mass's height and the wall colour the game
// stands a building on before its LOD is built.

import { describe, expect, it } from "vitest";
import { DESIGNS, withLodFacts, BUILDINGS, VILLAGE_DESIGNS } from "../generator/generate";
import { exportMeta } from "../generator/catalog";
import { MeshBuilder } from "../generator/meshBuilder";
import { rect } from "../generator/meshCore";
import { convexHull, polygonArea, simplifyConvex, superlodOf, SUPERLOD_MAX_POINTS } from "../generator/superlod";

/** The signed area of a ring in (x, z), negative for the Ring convention's winding (meshCore.ts rect). */
function signedArea(ring: ReadonlyArray<readonly [number, number]>): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % ring.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

describe("the superlod polygon", () => {
  it("is the convex hull, wound as a Ring is", () => {
    const hull = convexHull([[0, 0], [4, 0], [4, 3], [0, 3], [2, 1], [1, 2]]);
    expect(hull).toHaveLength(4);
    expect(Math.sign(signedArea(hull))).toBe(Math.sign(signedArea(rect(2, 2))));
  });

  it("keeps at most twelve points, inside the hull", () => {
    const circle: Array<[number, number]> = Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * Math.PI * 2) * 10, Math.sin((i / 40) * Math.PI * 2) * 10]);
    const hull = convexHull(circle);
    const cut = simplifyConvex(hull);
    expect(cut).toHaveLength(SUPERLOD_MAX_POINTS);
    expect(polygonArea(cut)).toBeLessThan(polygonArea(hull));
    expect(polygonArea(cut)).toBeGreaterThan(polygonArea(hull) * 0.9);
  });
});

describe("a superlod measured on a model", () => {
  const palette = { wall: { color: "#995E50" }, roof: { color: "#333333" }, spire: { color: "#111111" } };

  it("takes the main mass's height, not a thin spire's, and the wall colour", () => {
    const m = new MeshBuilder(palette);
    m.box("wall", 10, 5, 20, 10, 0, 8); // a 20 x 10 house, 8 tall, off the origin
    m.box("spire", 15, 5, 1, 1, 8, 30); // a thin mast on its roof
    const s = superlodOf(m);
    expect(s.height).toBe(8);
    expect(s.color).toBe("#995e50");
    // centred in plan on the model's bounds
    const xs = s.polygon.map((p) => p[0]);
    const zs = s.polygon.map((p) => p[1]);
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-10, 10, -5, 5]);
  });
});

describe("the meta files' LOD facts", () => {
  it("give every building a superlod and every entry its lodParams", () => {
    const designs = [DESIGNS.get("proc-building-sky-glass-office")!, VILLAGE_DESIGNS[0]!];
    const meta = withLodFacts(exportMeta(designs), "buildings");
    for (const e of meta.buildings) {
      expect(Array.isArray(e.lodParams), e.id).toBe(true);
      const s = e.superlod!;
      expect(s.default.polygon.length).toBeGreaterThanOrEqual(3);
      expect(s.default.polygon.length).toBeLessThanOrEqual(SUPERLOD_MAX_POINTS);
      expect(s.default.height).toBeGreaterThan(0);
      expect(s.default.color).toMatch(/^#[0-9a-f]{6}$/);
      // one superlod per city size preset that has params
      const presets = (e.game?.city?.variants ?? []).filter((v) => v.params);
      expect(s.variants?.length ?? 0).toBe(presets.length);
    }
    // a skyscraper's compact preset is lower than its default
    const sky = meta.buildings[0]!;
    const compact = sky.superlod!.variants!.find((v) => v.params.size === "compact")!;
    expect(compact.height).toBeLessThan(sky.superlod!.default.height);
  });

  it("measures every building in the catalog", () => {
    for (const d of [...BUILDINGS, ...VILLAGE_DESIGNS]) {
      const s = superlodOf(d.buildLod());
      expect(s.height, d.id).toBeGreaterThan(0);
      expect(s.polygon.length, d.id).toBeGreaterThanOrEqual(3);
    }
  });
});
