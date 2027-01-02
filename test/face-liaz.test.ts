// The Karosa SM 11's and the LiAZ-677's own shapes (generator/karosaLiaz.ts,
// docs/models/recognisable-buses.md): the split wrapped panes, the tails, the paint, the doors.

import { describe, expect, it } from "vitest";
import { liaz677Spec, sm11Spec } from "../generator/worldBuses2";
import { worldBus, type WorldBusSpec } from "../generator/worldBusKit";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const build = (s: WorldBusSpec) => {
  const m = worldBus(s);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const xs = ts.flatMap((t) => t.p.map((p) => p[0]!));
  /** The points of `mat` within `d` of an end, above y0 and below y1. */
  const at = (mat: string, end: 1 | -1, d: number, y0 = 0, y1 = 9) => {
    const tip = end > 0 ? Math.max(...xs) : Math.min(...xs);
    return ts.filter((t) => t.material === mat && t.p.every((p) => Math.abs(p[0]! - tip) < d && p[1]! > y0 && p[1]! < y1)).flatMap((t) => t.p);
  };
  return { m, glb, ts, at };
};
const zs = (ps: readonly (readonly number[])[]) => ps.map((p) => p[2]!);
const DIRS: V3[] = [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.6, -1], [-0.6, 0.6, 1]];

const sm = build(sm11Spec());
const li = build(liaz677Spec());

describe.each([["Karosa SM 11", sm], ["LiAZ-677", li]] as const)("%s", (_n, b) => {
  it("closes, does not flicker and keeps the budget", () => {
    for (const d of DIRS) expect(insideSeen(b.ts.map((t) => t.p as Tri), d, 0.06), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    expect(b.m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(b.m));
  });

  it("has a split windscreen wrapped round both corners", () => {
    const glass = zs(b.at("glass", 1, 0.75, 1.55, 2.6)).filter((z) => Math.abs(z) < 1.2);
    expect(Math.min(...glass)).toBeLessThan(-1.1);
    expect(Math.max(...glass)).toBeGreaterThan(1.1);
    expect(Math.min(...glass.map(Math.abs))).toBeGreaterThan(0.03);
  });
});

describe("the Karosa SM 11", () => {
  it("shows the same split panes and red bumper at its tail, lamps in red and white pairs", () => {
    expect(Math.min(...zs(sm.at("glass", -1, 0.6, 1.55, 2.6)).map(Math.abs))).toBeGreaterThan(0.03);
    for (const e of [1, -1] as const) expect(Math.max(...zs(sm.at("red", e, 0.3, 0.3, 0.7)))).toBeGreaterThan(1.1);
    for (const s of [1, -1]) {
      expect(zs(sm.at("lampRed", -1, 0.4)).some((z) => z * s > 1)).toBe(true);
      expect(zs(sm.at("lampHead", -1, 0.4)).some((z) => z * s > 0.7)).toBe(true);
    }
  });

  it("has roof lights over the windows on both sides and three doors", () => {
    const lights = sm.ts.filter((t) => t.material === "glassLight" && t.p.every((p) => p[1]! > 2.55));
    for (const s of [1, -1]) expect(lights.some((t) => t.p[0]![2]! * s > 1)).toBe(true);
    expect(sm11Spec().doors).toHaveLength(3);
    // wide rubbers between the doors' leaves: 2, 3 and 3
    expect(sm.ts.filter((t) => t.material === "black" && t.p.every((p) => p[2]! > 1.28 && p[1]! > 0.35 && p[1]! < 2.5))).toHaveLength(8 * 2);
  });

  it("changes only its colours with the livery", () => {
    const [a, b] = [sm11Spec(), sm11Spec({ livery: "csad" })];
    expect(b.livery.red).not.toBe(a.livery.red);
    expect({ ...b, livery: null }).toEqual({ ...a, livery: null });
  });
});

describe("the LiAZ-677", () => {
  it("has both doors behind an axle and mesh cheeks under a maroon belt", () => {
    const s = liaz677Spec();
    s.doors.forEach(([a], i) => expect(a).toBeGreaterThan(s.axles[i]!.at));
    for (const e of [1, -1]) expect(zs(li.at("mesh", 1, 0.5, 0.5, 1)).some((z) => z * e > 0.8)).toBe(true);
    expect(li.at("maroon", 1, 0.3, 1.3, 1.7).length).toBeGreaterThan(0);
  });

  it("glazes its tail in the middle and round both corners, with two lamp pods a side", () => {
    const g = zs(li.at("glass", -1, 0.45, 1.7, 2.7));
    expect(g.some((z) => Math.abs(z) < 0.66)).toBe(true);
    for (const e of [1, -1]) expect(g.some((z) => z * e > 1.05)).toBe(true);
    expect(g.filter((z) => Math.abs(z) > 0.66 && Math.abs(z) < 0.78)).toEqual([]);
    for (const mat of ["lampAmber", "lampRed"]) for (const e of [1, -1]) expect(zs(li.at(mat, -1, 0.4, 0.8, 1.35)).some((z) => z * e > 0.8), mat).toBe(true);
  });
});
