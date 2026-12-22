// The Karosa-Renault Citybus 12M and 18M (generator/citybus.ts) and their successor, the Irisbus
// Citelis (generator/irisbusCitelis.ts): what tells each from the other and from every other bus
// stays on the front, the side and the rear, and each closes (docs/models/recognisable-buses.md).

import { describe, expect, it } from "vitest";
import type { MeshBuilder } from "../generator/meshBuilder";
import { karosaRenault12, karosaRenault18 } from "../generator/cityBuses";
import { worldBus } from "../generator/worldBusKit";
import { citelisSpec } from "../generator/worldBuses2";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { roadTriangleBudget } from "../generator/rig";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: V3[] = [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.6, -1]];

function look(m: MeshBuilder) {
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  /** The material met first at (p, y) looking along `axis` (0 x, 2 z) from its positive (+1) or negative end; p is on the other axis. */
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
  const xs = ts.filter((t) => t.material !== "frame" && t.material !== "rubber").flatMap((t) => t.p.map((q) => q[0]!));
  return { glb, ts, front: (z: number, y: number) => seen(0, 1, z, y), rear: (z: number, y: number) => seen(0, -1, z, y), left: (x: number, y: number) => seen(2, -1, x, y), x0: Math.min(...xs), x1: Math.max(...xs) };
}

function sound(m: MeshBuilder, l: ReturnType<typeof look>): void {
  expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(roadTriangleBudget(m.rig));
  expect(findCoplanarOverlaps(l.glb)).toEqual([]);
  for (const d of DIRS) expect(insideSeen(l.ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
}

describe.each([["12M", karosaRenault12, 11.99], ["18M", karosaRenault18, 17.8]] as const)("the Citybus %s", (name, build, length) => {
  const m = build();
  const l = look(m);

  it("has the black hood over the wrapped screen, and lamps in a red bumper with black corner bars", () => {
    expect([-1.15, 1.15].map((z) => l.front(z, 2.65))).toEqual(["band", "band"]);
    for (const z of [-1.1, 0, 1.1]) expect(l.front(z, 2.0)).toBe("glass");
    for (const z of [-0.6, 0.6]) expect(l.front(z, 1.0)).toBe("body");
    for (const z of [-1, 1]) {
      expect(l.front(z * 0.91, 0.74)).toBe("lampHead");
      expect(l.front(z * 0.95, 0.575)).toBe("rubber");
    }
    expect(l.front(0.3, 0.6)).toBe("red");
  });

  it("has the window from corner to corner, three louvres on the door side and the black lamp band", () => {
    for (const z of [-1.0, 0, 1.0]) expect(["glass", "sign"]).toContain(l.rear(z, 2.7));
    expect([1.85, 1.54, 1.2].map((y) => l.rear(0.6, y))).toEqual(["grille", "grille", "grille"]);
    expect(l.rear(-0.6, 1.6)).toBe("body");
    for (const z of [-1, 1]) expect([0.9, 0.65, 0.53].map((a) => l.rear(z * a, 0.78))).toEqual(["lampRed", "lampAmber", "lampHead"]);
    expect(l.rear(0.45, 0.87)).toBe("band");
  });

  it("keeps its length, its budget and closes; only the 18M has the hood at the joint", () => {
    expect(l.x1 - l.x0).toBeGreaterThan(length - 0.02);
    expect(l.x1 - l.x0).toBeLessThan(length + 0.12);
    const top = Math.max(...l.ts.flatMap((t) => t.p.map((q) => q[1]!)));
    expect(top).toBeCloseTo(name === "18M" ? 3.185 : 2.985, 2);
    sound(m, l);
  });
});

describe.each([["12", "cng"], ["18", "diesel"]] as const)("the Citelis %sM on %s", (length, fuel) => {
  const s = citelisSpec({ length, fuel });
  const m = worldBus(s);
  const l = look(m);

  it("has one black field up to the coloured roof edge and tall silver lamp housings, no hood or bars", () => {
    for (const z of [-1.1, 1.1]) expect([1.23, 2.65].map((y) => l.front(z, y))).toEqual(["band", "band"]);
    expect(l.front(0, 2.93)).toBe("edge");
    for (const z of [-1, 1]) {
      expect(l.front(z * 1.19, 1.05)).toBe("housing");
      expect([[1.1, 1.0], [1.075, 0.86], [0.925, 0.785]].map(([a, y]) => l.front(z * a!, y!))).toEqual(["lampAmber", "lampHead", "lampHead"]);
      expect(l.front(z * 0.95, 0.575)).toBe("skirt");
    }
  });

  it("has round lamps on a light tail, coloured corners and slanted louvres on the driver's side", () => {
    for (const z of [-1, 1]) {
      expect([0.95, 0.74, 0.53].map((a) => l.rear(z * a, 0.8))).toEqual(["lampRed", "lampRed", "lampHead"]);
      expect(l.rear(z * 1.12, 2.4)).toBe("edge");
    }
    expect(l.rear(0, 1.5)).toBe("body");
    expect(l.ts.some((t) => t.material === "cngGreen")).toBe(false);
    const louvre = Array.from({ length: 30 }, (_, i) => l.left(l.x0 + 0.55, 1.0 + i * 0.035));
    expect(louvre.filter((k) => k === "grille").length).toBeGreaterThan(8);
  });

  it("keeps its budget and closes; the tanks' hood is on CNG alone", () => {
    expect(Math.max(...l.ts.flatMap((t) => t.p.map((q) => q[1]!)))).toBeCloseTo(fuel === "cng" ? 3.32 : 3.2, 2);
    sound(m, l);
  });

  it("changes only colours with the livery", () => {
    for (const livery of ["ratp", "atm"]) expect(Object.keys(citelisSpec({ livery }).livery).sort()).toEqual(Object.keys(s.livery).sort());
  });
});
