// What tells the Darjeeling B class from any other small tank engine (docs/models/india-trains.md): the tank
// wider than its boiler, the side sheet's falling edge, the open cab, the rounded footplate, 788's plates, and
// gear that turns inside the footplate's width.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { BEAD } from "../generator/inDhrBCab";
import { DHRB, REAR_EDGE, roofArch } from "../generator/inDhrBParts";
import { DHRB_NUMBER } from "../generator/inDhrB";
import { dhrBClass, dhrBClassLod } from "../generator/worldSteamLocos";
import { insideSeen } from "./collision";

const bytes = dhrBClass().toGlb("t", "vehicle");
const { json, bin } = parseGlb(bytes);
const tris: Tri[] = collectTriangles(json, bin);
const X = (x: number) => DHRB.length / 2 - x;
const points = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);

describe("the DHR B class", () => {
  it("is 5.75 m over its couplers, centred, within its triangle budget", () => {
    const all = tris.flatMap((t) => t.p);
    expect(max(all.map((p) => p[0]))).toBeCloseTo(2.875, 2);
    expect(min(all.map((p) => p[0]))).toBeCloseTo(-2.875, 2);
    expect(max(all.map((p) => p[2]))).toBeCloseTo(-min(all.map((p) => p[2])), 3);
    expect(tris.length).toBeLessThanOrEqual(16000);
    expect(dhrBClassLod().triangleCount()).toBeLessThanOrEqual(100);
  });

  it("bulges its saddle tank past the boiler, widest at the boiler's own height", () => {
    const tank = points("paint").filter((p) => p[0] < X(DHRB.tank.x0) + 0.01 && p[0] > X(DHRB.tank.x1) - 0.01 && p[1] > 1.03);
    const widest = tank.reduce((a, p) => (Math.abs(p[2]) > Math.abs(a[2]) ? p : a));
    expect(Math.abs(widest[2])).toBeGreaterThan(2 * DHRB.boiler.r);
    expect(Math.abs(widest[1] - DHRB.boiler.y)).toBeLessThan(0.1);
  });

  it("lets the side sheet's top fall in one curve, without a step", () => {
    for (let i = 1; i < BEAD.length; i++) {
      expect(BEAD[i]![1]).toBeLessThanOrEqual(BEAD[i - 1]![1]);
      const [dx, dy] = [BEAD[i]![0] - BEAD[i - 1]![0], BEAD[i - 1]![1] - BEAD[i]![1]];
      expect(dy).toBeLessThan(dx);
    }
  });

  it("leaves the cab open: nothing painted between the sheets' waist and the roof behind the cab front", () => {
    const cab = points("paint").filter((p) => p[0] < X(DHRB.front.x + 0.04) && p[1] > DHRB.sheet.top + 0.02 && p[1] < roofArch(1));
    expect(cab).toEqual([]);
  });

  it("rounds the footplate's rear and wraps the low panel round its left corner only", () => {
    expect(max(REAR_EDGE.map(([x]) => x)) - REAR_EDGE[0]![0]).toBeGreaterThan(0.4);
    const corner = points("lining").filter((p) => p[0] < X(DHRB.sheet.x1 + 0.1));
    expect(corner.length).toBeGreaterThan(0);
    expect(max(corner.map((p) => p[2]))).toBeLessThan(0);
  });

  it("carries the number photographed on its plates", () => {
    expect(DHRB_NUMBER).toBe("788");
    expect(points("plateText").some((p) => p[2] > 1.08)).toBe(true);
    expect(points("plateText").some((p) => p[2] < -1.08)).toBe(true);
  });

  it("shows no face lying on another and no open body", () => {
    expect(findCoplanarOverlaps(bytes, undefined)).toEqual([]);
    const at = tris.map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(at, dir, 0.04).length).toBeLessThanOrEqual(1);
  });
});
