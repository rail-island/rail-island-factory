// What tells the 24 series' cars apart from any blue coach (docs/models/jnr-locos.md, "Blue Train"): the sleeper's
// recessed folding door, its two different sides, the dining car's flush kitchen door, the cut roof ends with the air
// conditioner on the roof's own curve, the two stainless lines and the clear blue.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { glbStats } from "../generator/glbStats";
import { blueTrain24, blueTrain24Lod, BERTH, BERTH_SIDE, CORRIDOR, DINING_ROW, KITCHEN_ROW } from "../generator/blueTrain24";
import { CROWN, CUT, FOLDING, HALF, KITCHEN, L, LINE, TOP } from "../generator/blueTrain24Body";

const load = (unit: string) => {
  const m = blueTrain24({ unit });
  const bytes = m.toGlb("t", "vehicle");
  const { json, bin } = parseGlb(bytes);
  return { m, json, bytes, tris: collectTriangles(json, bin) as Tri[] };
};
const cars = { sleeper: load("sleeper"), dining: load("dining") };
const X = (d: number) => L / 2 - d;
const pts = (tris: Tri[], ...mats: string[]) => tris.filter((t) => mats.includes(t.material)).flatMap((t) => t.p);
const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
/** Whether the triangle covers the point (x, y) seen from the side. */
const covers = (t: Tri, x: number, y: number) => {
  const turn = (a: readonly number[], b: readonly number[]) => (b[0]! - a[0]!) * (y - a[1]!) - (b[1]! - a[1]!) * (x - a[0]!);
  const [p, q, r] = t.p;
  const s = [turn(p!, q!), turn(q!, r!), turn(r!, p!)];
  return s.every((v) => v > 1e-9) || s.every((v) => v < -1e-9);
};
/** How far out the triangle stands at (x, y). */
const depth = (t: Tri, x: number, y: number) => {
  const [p, q, r] = t.p as [number[], number[], number[]];
  const n = (q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!);
  const u = ((x - p[0]!) * (r[1]! - p[1]!) - (y - p[1]!) * (r[0]! - p[0]!)) / n, v = ((q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!)) / n;
  return Math.abs(p[2]! + u * (q[2]! - p[2]!) + v * (r[2]! - p[2]!));
};
/** The outermost material at d and height y on side s. */
const seen = (tris: Tri[], s: number, d: number, y: number) => {
  const hit = tris.filter((t) => t.p.every((p) => s * p[2]! > 1) && covers(t, X(d), y)).map((t) => ({ mat: t.material, z: depth(t, X(d), y) }));
  return hit.sort((a, b) => b.z - a.z)[0];
};
const mid = (p: { d: readonly [number, number]; y: readonly [number, number] }) => [(p.d[0] + p.d[1]) / 2 + 0.013, (p.y[0] + p.y[1]) / 2 + 0.007] as const;

describe("the 24 series Blue Train", () => {
  it("keeps within 15,000 triangles a car, without z-fighting, its distant car within 100", () => {
    for (const unit of ["sleeper", "dining"] as const) {
      expect(glbStats(cars[unit].bytes).triangles).toBeLessThanOrEqual(15000);
      expect(findCoplanarOverlaps(cars[unit].bytes)).toEqual([]);
      const low = blueTrain24Lod({ unit });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low.toGlb("l"))).toEqual([]);
    }
  });

  it("gives the sleeper eight low windows on the berth side, eight tall ones on the corridor side", () => {
    const { tris } = cars.sleeper;
    for (const [panes, s] of [[BERTH, BERTH_SIDE], [CORRIDOR, -BERTH_SIDE]] as const)
      for (const p of panes) expect(seen(tris, s, ...mid(p))?.mat, `${s} ${p.d[0]}`).toBe(p.frost ? "btFrost" : "glass");
    expect(BERTH.filter((p) => p.d[1] - p.d[0] > 1.05)).toHaveLength(8);
    expect(CORRIDOR.filter((p) => p.d[1] - p.d[0] > 1)).toHaveLength(8);
    // the emergency door's narrow pane at the corridor's far end
    expect(seen(tris, -BERTH_SIDE, 18.39, 2.5)?.mat).toBe("glass");
    expect(seen(tris, -BERTH_SIDE, 3.86, 2.85)?.mat).toBe("glass");
    expect(seen(tris, BERTH_SIDE, 3.845, 2.85)?.mat).toBe("btBlue");
  });

  it("sets the sleeper's folding door back in its doorway, a long round-ended pane in each leaf", () => {
    const [a, c] = FOLDING.d;
    for (const s of [1, -1]) for (const f of [0.25, 0.75]) {
      const d = a + (c - a) * f;
      expect(seen(cars.sleeper.tris, s, d, 2.5)?.mat).toBe("glass");
      const leaf = seen(cars.sleeper.tris, s, d + 0.01, 1.62)!;
      expect(leaf.mat).toBe("btDoor");
      expect(HALF - leaf.z).toBeGreaterThan(0.1);
    }
  });

  it("hangs the dining car's wide kitchen door outside the body, with one small window and the line across it", () => {
    const [a, c] = KITCHEN.d;
    expect(c - a).toBeGreaterThan(0.8);
    for (const s of [1, -1]) {
      const leaf = seen(cars.dining.tris, s, a + 0.06, 1.7)!;
      expect(leaf.mat).toBe("btBlue");
      expect(leaf.z).toBeGreaterThan(HALF);
      expect(seen(cars.dining.tris, s, (a + c) / 2 + 0.01, 2.6)?.mat).toBe("glass");
      expect(seen(cars.dining.tris, s, (a + c) / 2 + 0.01, (LINE[0] + LINE[1]) / 2 + 0.003)?.mat).toBe("btLine");
      for (const p of [...KITCHEN_ROW, ...DINING_ROW]) expect(seen(cars.dining.tris, s, ...mid(p))?.mat).toBe("glass");
    }
    // the kitchen's row sits higher than the dining room's
    expect(KITCHEN_ROW[0]!.y[0] - DINING_ROW[0]!.y[0]).toBeGreaterThan(0.2);
  });

  it("carries the roof's curve on over the air conditioner out to the car's end", () => {
    for (const { tris } of Object.values(cars)) {
      const unit = pts(tris, "btUnit");
      expect(max(unit.map((p) => p[0]!))).toBeGreaterThan(L / 2 - 0.1);
      expect(max(unit.map((p) => p[1]!))).toBeCloseTo(TOP, 2);
      expect(TOP - CROWN).toBeLessThan(0.06);
      expect(max(unit.map((p) => p[2]!)) - min(unit.map((p) => p[2]!))).toBeGreaterThan(1.9);
      // the full arch stops at the unit
      const arch = pts(tris, "btRoof").filter((p) => p[1]! > CROWN - 0.01);
      expect(max(arch.map((p) => p[0]!))).toBeLessThan(X(CUT) + 0.05);
    }
  });

  it("is a clear medium blue with red tail lamps at both ends", () => {
    for (const { m, json, tris } of Object.values(cars)) {
      // linear, as the GLB holds it: sRGB 0.5 is 0.21
      const mat = (json.materials as Array<{ name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }>).find((x) => x.name === "btBlue")!;
      const [r, g, b] = mat.pbrMetallicRoughness!.baseColorFactor! as [number, number, number];
      expect(b).toBeGreaterThan(0.38);
      expect(b).toBeGreaterThan(6 * r);
      expect(g).toBeGreaterThan(0.08);
      const red = pts(tris, "lampRed");
      for (const e of [1, -1]) for (const s of [1, -1]) expect(red.some((p) => e * p[0]! > 10 && s * p[2]! > 0.9)).toBe(true);
      expect(Object.values(m.lamps()?.materials ?? {}).map((l) => l.role)).toEqual(["tail"]);
    }
  });
});
