// What makes the 1938 tube stock recognisable (docs/models/uk-trains.md, London 1938 Stock): the outer cab
// windows whose heads fall with the arch of the roof, the roof's dome sloping down to them, the fan of
// ventilator slots over the door, the coupler, step beam, hoses and cocks under the face, and the doorways
// cut up into the roof. No surface may lie on another one on any car.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { CROWN, OUTER_WINDOW, SHOULDER, VENT } from "../generator/lu1938Face";
import { DOOR_ROOF } from "../generator/lu1938Parts";
import { lu1938Stock, lu1938StockLod } from "../generator/ukUnits";
import type { MeshBuilder } from "../generator/meshBuilder";

type P = [number, number, number];
function points(m: MeshBuilder, mat: string): P[] {
  const pos = (m as unknown as { groups: Map<string, { pos: number[] }> }).groups.get(mat)?.pos ?? [];
  const out: P[] = [];
  for (let i = 0; i < pos.length; i += 3) out.push([pos[i]!, pos[i + 1]!, pos[i + 2]!]);
  return out;
}
const lo = (ps: readonly P[], k: number) => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);
const hi = (ps: readonly P[], k: number) => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);

describe("1938 stock cab", () => {
  const m = lu1938Stock();
  const tip = 8 - 0.25;
  const front = (mat: string) => points(m, mat).filter(([x]) => x > tip - 0.45);

  it("rounds the outer windows' upper outer corners along the roof's arch", () => {
    for (const s of [-1, 1]) {
      const glass = front("cabGlass").filter(([, , z]) => z * s > 0.42);
      const head = (a: number, e: number) => hi(glass.filter(([, , z]) => Math.abs(z) >= a && Math.abs(z) <= e), 1);
      expect(head(0.42, 0.5)).toBeGreaterThan(2.31);
      expect(head(0.68, 0.75)).toBeLessThan(2.3);
      expect(head(0.93, 0.96)).toBeLessThan(2.14);
      expect(head(0.96, 1.02)).toBeLessThan(2.08);
      expect(lo(glass, 1)).toBeCloseTo(OUTER_WINDOW[0]![1], 2);
    }
  });

  it("slopes the roof's dome down to the window heads over a bowed face", () => {
    const roof = points(m, "ltRoof").filter(([, , z]) => Math.abs(z) < 0.15);
    const top = (d0: number, d1: number) => hi(roof.filter(([x]) => tip - x >= d0 && tip - x <= d1), 1);
    expect(top(-0.05, 0.05)).toBeLessThan(2.56);
    expect(top(0.1, 0.25)).toBeLessThan(CROWN - 0.1);
    expect(top(1.2, 1.4)).toBeCloseTo(CROWN, 1);
    const glass = front("cabGlass");
    expect(hi(glass.filter(([, , z]) => Math.abs(z) < 0.2), 0) - hi(glass.filter(([, , z]) => Math.abs(z) > 0.95), 0)).toBeGreaterThan(0.07);
  });

  it("fans the ventilator's slots out from the centre line over the door", () => {
    const slots = points(m, "ventSlot");
    expect(lo(slots, 1)).toBeGreaterThan(2.45);
    expect(hi(slots, 2)).toBeCloseTo(-lo(slots, 2), 5);
    expect(hi(slots, 2)).toBeGreaterThan(0.25);
    // swept back outward: the centre's front end stands well ahead of the outer ends
    expect(hi(slots.filter(([, , z]) => Math.abs(z) < 0.05), 0) - hi(slots.filter(([, , z]) => Math.abs(z) > 0.24), 0)).toBeGreaterThan(0.12);
    expect(VENT.slots).toBeGreaterThanOrEqual(5);
  });

  it("carries a coupler, a step beam, hoses and coloured cocks under the face", () => {
    for (const mat of ["couplerIron", "timber", "hose", "cockYellow", "cockRed", "lampRed", "lampHead"]) expect(front(mat).length, mat).toBeGreaterThan(0);
    // the coupler's block hangs clear under the beam, ahead of it
    expect(lo(front("couplerIron"), 1)).toBeLessThan(0.25);
    expect(hi(front("couplerIron"), 0)).toBeCloseTo(8, 2);
  });
});

describe("1938 stock cars", () => {
  it("cut every doorway up into the roof, in the body's red", () => {
    for (const [unit, doors] of [["endCar", 3], ["middleCar", 4]] as const) {
      const red = points(lu1938Stock({ unit }), "ltRed").filter(([x, y, z]) => y > SHOULDER + 0.3 && z > 0.6 && x < (unit === "endCar" ? 6.35 : 7.25) && x > -7.25);
      expect(hi(red, 1)).toBeCloseTo(DOOR_ROOF, 1);
      const xs = [...new Set(red.map(([x]) => Math.round(x * 100) / 100))].sort((a, b) => a - b);
      let n = xs.length ? 1 : 0;
      xs.forEach((x, i) => { if (i > 0 && x - xs[i - 1]! > 1.7) n++; });
      expect(n).toBe(doors);
    }
  });

  it.each<Record<string, string>>([{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "3" }])("lay no surface on another one: %o", (params) => {
    expect(findCoplanarOverlaps(lu1938Stock(params).toGlb("tube"))).toEqual([]);
    expect(findCoplanarOverlaps(lu1938StockLod(params).toGlb("tube"))).toEqual([]);
  });
});
