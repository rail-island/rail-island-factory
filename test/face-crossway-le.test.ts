// The Irisbus Crossway LE (generator/crosswayLe.ts): what tells it from the Citelis and every other
// bus stays on its front, sides and tail in each version and livery, and it closes
// (docs/models/recognisable-buses.md). Positions are +X forward, -Z the driver's side.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { worldBus } from "../generator/worldBusKit";
import { crosswayLeSpec } from "../generator/worldBuses2";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: V3[] = [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]];
const NOSE = 11.995;

function look(params: Record<string, string>) {
  const spec = crosswayLeSpec(params);
  const m = worldBus(spec);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at (p, y) looking along `axis` (0 x, 2 z) from its positive (+1) or negative end. */
  const seen = (axis: 0 | 2, end: 1 | -1, p: number, y: number): string => {
    const o = axis === 0 ? 2 : 0;
    let [best, mat] = [-Infinity, ""];
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[o] - a[o]) * (c[1] - a[1]) - (c[o] - a[o]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((p - a[o]) * (c[1] - a[1]) - (c[o] - a[o]) * (y - a[1])) / area;
      const v = ((b[o] - a[o]) * (y - a[1]) - (p - a[o]) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = end * (a[axis] + u * (b[axis] - a[axis]) + v * (c[axis] - a[axis]));
      if (d > best) [best, mat] = [d, t.material];
    }
    return mat;
  };
  return {
    spec, m, glb, ts,
    front: (z: number, y: number) => seen(0, 1, z, y),
    rear: (z: number, y: number) => seen(0, -1, z, y),
    /** `u` metres behind the nose (the model runs from its tail at 0), on the driver's side and on the door side. */
    left: (u: number, y: number) => seen(2, -1, NOSE - u, y),
    right: (u: number, y: number) => seen(2, 1, NOSE - u, y),
  };
}

const LIVERIES = ["dpmlj", "dpmb", "dpp", "veolia"] as const;
const VARIANTS = LIVERIES.flatMap((livery) => (["le", "city"] as const).map((version) => ({ livery, version })));

describe.each(VARIANTS)("the Crossway LE $version in $livery", ({ livery, version }) => {
  const l = look({ livery, version });

  it("has the browed screen, the smiling slot and oblong lamps let into the coloured bumper", () => {
    for (const z of [-0.9, 0, 0.9]) expect([l.front(z, 1.9), l.front(z, 2.5)]).toEqual(["glass", "band"]);
    expect([-0.7, -0.35, 0.35, 0.7].map((z) => l.front(z, 0.7))).toEqual(["black", "black", "black", "black"]);
    for (const s of [-1, 1]) {
      expect(l.front(s * 0.9, 0.605)).toBe("lampHead");
      expect(l.front(s * 1.17, 0.605)).toBe("lampAmber");
      expect(l.front(s, 0.405)).toBe("lampHead");
      expect(l.front(s * 0.7, 0.605)).toBe("skirt");
    }
  });

  it("has the black window up into the roof over a plain flap, and five round lamps a side", () => {
    for (const z of [-0.6, 0, 0.6]) expect([l.rear(z, 2.88), l.rear(z, 1.4)]).toEqual(["band", "body"]);
    for (const s of [-1, 1]) {
      expect([[1.135, 1.2], [1.13, 1.09], [1.12, 0.985], [1.095, 0.875], [1.055, 0.77]].map(([z, y]) => l.rear(s * z!, y!)))
        .toEqual(["lampRed", "lampHead", "lampAmber", "lampRed", "lampRed"]);
      expect(l.rear(s * 0.75, 2.83)).toBe("lampRed");
    }
  });

  it("drops the driver's window in a black corner, and has louvres behind the rear axle there", () => {
    expect(l.left(0.7, 1.3)).toBe("band");
    expect(l.left(2.3, 1.3)).not.toBe("band");
    const louvre = Array.from({ length: 80 }, (_, i) => l.left(11.2, 0.42 + i * 0.01));
    expect(louvre.filter((k, i) => k === "ventBar" && louvre[i - 1] !== "ventBar").length).toBeGreaterThan(9);
  });

  it("has the middle door just ahead of the rear axle, a third behind it on the LE City alone", () => {
    const door = (u: number) => ["glass", "leaf"].includes(l.right(u, 1.0));
    expect([1.0, 6.3, 10.0].map(door)).toEqual([true, true, version === "city"]);
    expect(door(4.6)).toBe(false);
  });

  it("has dark wheel wells: neither daylight nor body colour beside a tyre", () => {
    for (const axle of [2.673, 8.703]) for (const side of [l.left, l.right]) for (const du of [-0.56, 0.56]) for (const y of [0.35, 0.6, 0.7]) {
      expect(["well", "rubber", "archTrim", "tyre"], `${axle + du} ${y}`).toContain(side(axle + du, y));
    }
    // the shell's upright walls of the well are body-coloured: each has its lining, on both ends of both wells
    const lined = (x: number) => l.ts.some((t) => t.material === "well" && t.p.every((p) => Math.abs(p[0]! - x) < 0.005) && Math.max(...t.p.map((p) => Math.abs(p[2]!))) > 1.2);
    for (const axle of [2.673, 8.703]) for (const e of [-1, 1]) expect(lined(NOSE - axle + e * 0.6)).toBe(true);
  });

  it("keeps its budget and closes", () => {
    expect(l.m.exteriorTriangleCount()).toBeLessThanOrEqual(roadTriangleBudget(l.m.rig));
    expect(findCoplanarOverlaps(l.glb)).toEqual([]);
    for (const d of DIRS) expect(insideSeen(l.ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
  });
});

it("changes only paint and lettering with the livery", () => {
  const keys = LIVERIES.map((livery) => Object.keys(crosswayLeSpec({ livery }).livery).sort());
  for (const k of keys) expect(k).toEqual(keys[0]);
});
