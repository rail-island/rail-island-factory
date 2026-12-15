// A vehicle's passenger doors per side, measured on its built model
// (generator/passengerDoors.ts, docs/models/passenger-doors.md).

import { describe, expect, it } from "vitest";
import { DOOR_GAP, countDoors, passengerDoors } from "../generator/passengerDoors";
import { DESIGNS, vehiclePassengerDoors } from "../generator/generate";
import { exportVehicleMeta } from "../generator/catalog";

const doorsOf = (id: string) => {
  const d = DESIGNS.get(id)!;
  return vehiclePassengerDoors(d, d.build().toGlb(id));
};

describe("countDoors", () => {
  it("groups leaves closer than the gap into one door", () => {
    expect(countDoors([])).toBe(0);
    expect(countDoors([0])).toBe(1);
    // a double door's two leaves, then another door further along
    expect(countDoors([-0.4, 0.4, 6, 6.6])).toBe(2);
    expect(countDoors([0, DOOR_GAP + 0.01])).toBe(2);
    expect(countDoors([3, 0, 0.5])).toBe(2);
  });
});

describe("passengerDoors", () => {
  it("counts a coach's doors on both sides", () => {
    expect(doorsOf("proc-vehicle-csd-bdmtee")).toEqual({ left: 2, right: 2 });
  });

  it("counts a bus's doors on its kerb side only", () => {
    const d = doorsOf("proc-vehicle-mb-citaro");
    expect(d.left).toBe(0);
    expect(d.right).toBeGreaterThanOrEqual(2);
  });

  it("measures a train whose default unit is a power car on the unit that carries passengers", () => {
    const d = DESIGNS.get("proc-vehicle-ice-1")!;
    expect(passengerDoors(d.build().toGlb(d.id))).toEqual({ left: 0, right: 0 });
    const doors = doorsOf("proc-vehicle-ice-1");
    expect(doors.left).toBeGreaterThan(0);
    expect(doors.right).toBe(doors.left);
  });

  it("counts every car's doors on a whole consist (an 8-car Talgo III is not one door)", () => {
    const doors = doorsOf("proc-vehicle-talgo-iii");
    expect(doors.left).toBe(1);
    const resolve = (values: Record<string, string>) => {
      let out: { left: number; right: number } = doors;
      for (const v of doors.variants ?? []) if (Object.entries(v.params).every(([k, x]) => values[k] === x)) out = v;
      return out;
    };
    const four = resolve({ unit: "train", cars: "4" });
    const eight = resolve({ unit: "train", cars: "8" });
    expect(four.left).toBeGreaterThanOrEqual(4);
    expect(eight.left).toBeGreaterThanOrEqual(8);
    expect(eight.left).toBeGreaterThan(four.left);
    expect(resolve({ unit: "endCar" })).toEqual({ left: doors.left, right: doors.right, ...(doors.variants ? { variants: doors.variants } : {}) });
  });

  it("exports the door variants on the meta entry", () => {
    const d = DESIGNS.get("proc-vehicle-talgo-iii")!;
    const variants = [{ params: { unit: "train" }, left: 4, right: 4 }];
    const meta = exportVehicleMeta([d], new Map(), new Map(), new Map(), new Map(), new Map(), new Map([[d.id, { left: 1, right: 1, variants }]]));
    expect(meta.vehicles[0]!.passengerDoors).toEqual({ left: 1, right: 1, variants });
  });

  it("finds none on a vehicle without opening doors", () => {
    expect(doorsOf("proc-vehicle-animal-tram-closed")).toEqual({ left: 0, right: 0 });
  });

  it("is exported on the vehicle's meta entry", () => {
    const d = DESIGNS.get("proc-vehicle-csd-bdmtee")!;
    const meta = exportVehicleMeta([d], new Map(), new Map(), new Map(), new Map(), new Map(), new Map([[d.id, { left: 2, right: 2 }]]));
    expect(meta.vehicles[0]!.passengerDoors).toEqual({ left: 2, right: 2 });
    expect(exportVehicleMeta([d]).vehicles[0]!.passengerDoors).toBeUndefined();
  });
});
