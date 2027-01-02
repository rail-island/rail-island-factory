// The Iveco Daily's recognisable features (generator/ivecoDaily.ts, generator/ivecoDailySkin.ts,
// docs/models/world-trucks-detail.md): the 2014 face, the cab's side window, the rear lamps.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { ivecoDaily, ivecoDailyLod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const BODIES = ["van", "dropside"] as const;
const all = { van: tris(ivecoDaily()), dropside: tris(ivecoDaily({ body: "dropside" })) };
/** x of the nose: the bumper's face, 1.4 cm behind the plate's; u below is metres back from it. */
const NOSE = { van: 0, dropside: 0 };
for (const b of BODIES) NOSE[b] = Math.max(...all[b].flatMap((t) => t.p).map((p) => p[0])) - 0.014;

/** What is met first at (a, b) looking along axis `n` from its positive (dir 1) or negative end: the material and its coordinate. */
function first(body: (typeof BODIES)[number], n: 0 | 2, a: number, b: number, dir: 1 | -1 = 1): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : [0, 1];
  let best = { material: "", at: -Infinity * dir };
  for (const t of all[body]) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v;
    if ((at - best.at) * dir > 0) best = { material: t.material, at };
  }
  return best;
}

describe("the Iveco Daily", () => {
  it.each(BODIES)("wears a wide honeycomb smile that rises to meet both head lamps, the maker's letters over it (%s)", (body) => {
    const ahead = (z: number, y: number) => first(body, 0, z, y).material;
    const mesh = new Set(["grille", "trim"]);
    for (const s of [-1, 1]) {
      expect(mesh.has(ahead(0.02 * s, 0.86))).toBe(true);
      // the grille climbs towards the lamp: at its end it is black where its middle is the bonnet's white
      expect(mesh.has(ahead(s * 0.63, 0.98))).toBe(true);
      expect(ahead(s * 0.05, 0.98)).toBe("cab");
      // and the lamp starts right there
      expect(["lampHead", "steel", "trim"]).toContain(ahead(s * 0.69, 1.02));
      expect(["lampHead", "steel", "trim"]).toContain(ahead(s * 0.85, 1.08));
      expect(ahead(s * 0.45, 1.08)).toBe("cab");
      // white between the grille and the bumper, whose brow steps up at the corner
      expect(ahead(s * 0.4, 0.74)).toBe("cab");
      expect(["bumper", "seam"]).toContain(ahead(s * 0.8, 0.77));
    }
    // both holes and web show in the mesh
    const row = new Set(Array.from({ length: 80 }, (_, i) => ahead(-0.4 + i * 0.01, 0.865)));
    expect([...row].sort()).toEqual(["grille", "trim"]);
    const letters = Array.from({ length: 120 }, (_, i) => ahead(-0.3 + i * 0.005, 1.05) === "steel");
    // I, V (two strokes), E, C and O (two)
    expect(letters.filter((c, i) => c && !letters[i - 1]).length).toBe(7);
  });

  it.each(BODIES)("drops the cab window's sill towards the front, rounds its rear corner and blackens the pillar's foot (%s)", (body) => {
    for (const d of [-1, 1] as const) {
      const side = (u: number, y: number) => first(body, 2, NOSE[body] - u, y, d).material;
      const sill = (u: number): number => { let y = 1.9; while (y > 1 && ["glass", "cab2"].includes(side(u, y))) y -= 0.01; return y; };
      // the sill falls from the door handle's end to the mirror
      expect(sill(2.09)).toBeGreaterThan(sill(1.95) + 0.05);
      expect(sill(1.95)).toBeGreaterThan(sill(1.6) + 0.05);
      // the pane's rear edge: further back above than at its rounded foot, and well ahead of the sliding door
      expect(side(2.08, 1.85)).toBe("glass");
      expect(side(2.08, 1.48)).toBe("cab");
      expect(side(2.2, 1.85)).not.toBe("glass");
      // the black triangle from the pillar to the lamp's tip
      expect(side(0.9, 1.26)).toBe("cab2");
      expect(side(1.6, 1.7)).toBe("cab2");
    }
  });

  it("stands tall red lamps round the van's rear corners, wider below their slanted shoulders", () => {
    const back = (z: number, y: number) => first("van", 0, z, y, -1).material;
    const lamp = new Set(["lampTail", "lampAmber", "alloy"]);
    for (const d of [-1, 1] as const) {
      for (const y of [0.8, 0.9, 1.1, 1.3, 1.39]) expect(lamp.has(back(d * 0.9, y)), `${y}`).toBe(true);
      expect(lamp.has(back(d * 0.9, 1.45))).toBe(false);
      const side = (u: number, y: number) => first("van", 2, NOSE.van - u, y, d).material;
      const width = (y: number): number => Array.from({ length: 40 }, (_, i) => side(5.66 + i * 0.005, y)).filter((m) => lamp.has(m)).length;
      expect(width(1.0)).toBeGreaterThan(width(1.39));
      expect(width(1.0)).toBeGreaterThan(15);
      expect(side(5.75, 0.85)).toBe("lampTail");
    }
    // the hinges' white straps and the oval handle on the right door only
    expect(back(0.8, 0.62)).toBe("cab");
    expect(["trim", "seam"]).toContain(back(0.115, 1.06));
    expect(back(-0.115, 1.06)).toBe("cab");
  });

  it("leans its sides in towards the high roof and carries it on from the windscreen", () => {
    const wide = (y: number): number => first("van", 2, NOSE.van - 4.3, y).at;
    expect(wide(1.25) - wide(2.45)).toBeGreaterThan(0.12);
    // the cap keeps leaning back: no step behind the screen's head
    const x = [1.5, 1.8, 2.1, 2.3, 2.5].map((y) => first("van", 0, 0.05, y).at);
    x.slice(1).forEach((v, i) => expect(x[i]! - v).toBeGreaterThan(0.1));
    // at the corner too: the high roof's side once stood square ahead of it
    expect(first("van", 2, NOSE.van - 1.75, 2.45).material).toBe("");
  });

  it.each(BODIES)("stays closed, in budget and without flicker, near and far (%s)", (body) => {
    const [m, lod] = [ivecoDaily({ body }), ivecoDailyLod({ body })];
    for (const b of [m, lod]) {
      const glb = b.toGlb("t");
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      for (const c of loadCommodities(glb)) expect(findCoplanarOverlaps(glb, undefined, { loads: c }), c).toEqual([]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
    const near = all[body].map((t) => t.p as Tri);
    for (const d of [[0, 0.4, 1], [0.6, 0.6, -1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[]) {
      expect(insideSeen(near, d, 0.06).filter((p) => p[1] > 0.8), d.join()).toEqual([]);
    }
  });
});
