// The Prague Metro 81-71M (generator/pragueMetro8171m.ts). See docs/models/prague-metro-81-71m.md.
import { describe, expect, it } from "vitest";
import {
  M8171_CARS, M8171_GAP, M8171_LENGTH, M8171_LOD, M8171_NUMBERS, M8171_PARAMS, M8171_REACH, PRAGUE_METRO_8171M_DESIGN,
  M8171_FACE_PROFILE, kinkDrop, m8171Layout, m8171Train, pragueMetro8171m, pragueMetro8171mLod, type M8171Car,
} from "../generator/pragueMetro8171m";
import { METRO_PIVOTS } from "../generator/metro";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { paramCombinations } from "../generator/design";
import { createHash } from "node:crypto";
import { parseGlb } from "../generator/glbParse";
import { poseGlb } from "../generator/glbPose";
import { collectTriangles } from "../generator/glbTriangles";
import { DOOR_POCKET_IN, DOOR_SAMPLES } from "../generator/doors";

const CARS: M8171Car[] = ["endCar", "middleCar"];
const hash = (b: Uint8Array) => createHash("sha256").update(b).digest("hex").slice(0, 16);

describe("the Prague Metro 81-71M", () => {
  it("is one metro design: the end car by default, the middle car and the train of 3 to 5 cars", () => {
    const d = PRAGUE_METRO_8171M_DESIGN;
    expect(d.id).toBe("proc-vehicle-prague-metro-81-71m");
    expect(d.references).toBe("prague-metro-81-71m");
    expect(d.catalog).toMatchObject({ category: "Rail vehicles", group: "metro" });
    expect(M8171_PARAMS.map((p) => [p.name, p.default])).toEqual([["unit", "endCar"], ["cars", "4"]]);
    expect(M8171_PARAMS[0]!.values.map((v) => v.value)).toEqual(["endCar", "middleCar", "train"]);
    expect(M8171_PARAMS[1]!.values.map((v) => v.value)).toEqual(M8171_CARS.map(String));
    expect(M8171_PARAMS[1]!.when).toEqual({ name: "unit", values: ["train"] });
    for (const p of M8171_PARAMS) for (const v of p.values) expect(v.title.length, v.title).toBeLessThanOrEqual(16);
    expect(paramCombinations(M8171_PARAMS)).toHaveLength(2 + M8171_CARS.length);
    // every car motored: 4 x 110 kW; 32 t the end car, 31 t a middle car
    expect(d.game).toMatchObject({ weight: 32, power: 440, maxspeed: 80, accel: null });
    expect(d.game!.variants).toContainEqual({ params: { unit: "middleCar" }, weight: 31, power: 440 });
    expect(d.game!.variants).toContainEqual({ params: { cars: "5", unit: "train" }, weight: 2 * 32 + 3 * 31, power: 5 * 440 });
    expect(d.game!.variants).toContainEqual({ params: { unit: "train" }, weight: 2 * 32 + 2 * 31, power: 4 * 440 });
  });

  for (const car of CARS)
    it(`${car}: its published length over the couplers, in budget and gauge, without coplanar faces`, () => {
      const glb = pragueMetro8171m({ unit: car }).toGlb("m");
      const s = glbStats(glb);
      expect(s.max[0] - s.min[0]).toBeCloseTo(M8171_LENGTH[car], 3);
      expect(s.min[0]).toBeCloseTo(-s.max[0], 5);
      expect(s.min[1]).toBeCloseTo(0, 5);
      // the published 3.662 m, and the white aerial on the end car's roof (3315)
      expect(s.max[1]).toBeLessThan(car === "endCar" ? 3.76 : 3.7);
      expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
      expect(s.triangles).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

  it("keeps the 81-71's side: four doors 4.55 m apart, the outer ones 2.47 m from the inner wall, and its bogies 12.6 m apart", () => {
    for (const car of CARS) {
      const lay = m8171Layout(car);
      const body = M8171_LENGTH[car] - M8171_GAP - (car === "endCar" ? M8171_REACH : M8171_GAP);
      const centres = lay.doors.map(([a, b]) => (a + b) / 2);
      expect(centres).toHaveLength(4);
      for (let i = 1; i < 4; i++) expect(centres[i]! - centres[i - 1]!).toBeCloseTo(4.55, 1);
      expect(body - centres[3]!).toBeCloseTo(2.47, 2);
      expect(lay.bogies[1] - lay.bogies[0]).toBeCloseTo(METRO_PIVOTS, 6);
      // no window or door overlaps another
      const spans = [...lay.doors, ...lay.windows, ...(lay.cabDoor ? [lay.cabDoor] : [])].sort((p, q) => p[0] - q[0]);
      for (let i = 1; i < spans.length; i++) expect(spans[i]![0]).toBeGreaterThan(spans[i - 1]![1]);
    }
    // the end car's cab door stands ahead of the kink, the first door behind it
    const end = m8171Layout("endCar");
    expect(end.cabDoor![1]).toBeLessThan(1.5);
    expect(end.doors[0]![0]).toBeGreaterThan(1.85);
  });

  it("steps the lower red line down ahead of the end car's first door only, on a straight ramp", () => {
    expect(kinkDrop("endCar", 0.6)).toBeCloseTo(-0.24, 6);
    expect(kinkDrop("endCar", 1.9)).toBe(0);
    expect(kinkDrop("middleCar", 0.5)).toBe(0);
    expect(kinkDrop("endCar", 1.62)).toBeCloseTo(-0.12, 6);
    expect(kinkDrop("endCar", 1.55)).toBeCloseTo(-0.18, 6);
    // the ramp lies between the cab door's rear edge and the first door (Zlicin, 3315)
    const end = m8171Layout("endCar");
    expect(kinkDrop("endCar", end.cabDoor![1])).toBeCloseTo(-0.24, 6);
    expect(kinkDrop("endCar", end.doors[0]![0])).toBe(0);
  });

  it("stands its cab face upright to 3.30 m, then domes back to the joint 0.56 m behind (four cameras fitted together)", () => {
    for (const [y, d] of M8171_FACE_PROFILE) if (y <= 3.3) expect(d, `y ${y}`).toBeCloseTo(0.045, 6);
    expect(M8171_FACE_PROFILE[M8171_FACE_PROFILE.length - 1]).toEqual([3.662, 0.56]);
    // the dome is a quarter ellipse, 0.362 m high and 0.515 m deep
    for (const [y, d] of M8171_FACE_PROFILE.filter(([y]) => y > 3.3 && y < 3.66)) expect(Math.hypot((y - 3.3) / 0.362, (d - 0.56) / 0.515)).toBeCloseTo(1, 6);
  });

  for (const n of M8171_CARS)
    it(`the train of ${n} cars: end cars at both ends (the rear one turned), its length, sections and supports, no coplanar faces`, () => {
      const slots = m8171Train(n);
      expect(slots.map((s) => s.car)).toEqual(["endCar", ...Array(n - 2).fill("middleCar"), "endCar"]);
      expect(slots.map((s) => s.turned)).toEqual([...Array(n - 1).fill(false), true]);
      expect(slots[0]!.number).toBe(M8171_NUMBERS.endCar);
      const m = pragueMetro8171m({ unit: "train", cars: String(n) });
      const glb = m.toGlb("m");
      const s = glbStats(glb);
      expect(s.max[0] - s.min[0]).toBeCloseTo(2 * M8171_LENGTH.endCar + (n - 2) * M8171_LENGTH.middleCar, 3);
      expect(m.rig!.sections).toHaveLength(n);
      expect(m.rig!.joints).toHaveLength(n - 1);
      expect(m.rig!.supports).toHaveLength(2 * n);
      expect(s.triangles).toBeLessThanOrEqual(16_000 * n);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

  it("draws a distant model within 100 triangles a car, 300 at most", () => {
    for (const p of [{} as Record<string, string>, { unit: "middleCar" }, ...M8171_CARS.map((n) => ({ unit: "train", cars: String(n) }))]) {
      const lod = pragueMetro8171mLod(p);
      expect(lod.triangleCount()).toBeLessThanOrEqual(p.unit === "train" ? M8171_LOD : 100);
      expect(findCoplanarOverlaps(lod.toGlb("m"))).toEqual([]);
    }
  });

  it("slides its door leaves into pockets in the wall, never out over the side, without z-fighting", () => {
    // regression: the leaves stepped out and slid over the body like plug doors (the real ones vanish into the wall)
    for (const unit of CARS) {
      const glb = pragueMetro8171m({ unit }).toGlb("m");
      const clips = (parseGlb(glb).json as unknown as { animations: Array<{ name: string }> }).animations;
      const clip = clips.findIndex((a) => a.name === "doors-right");
      expect(clip).toBeGreaterThanOrEqual(0);
      // the leaves' red above the grey's foot: the only red between 1.72 and 2.84 m (the red fleet number stands from 2.86 m)
      const leafZ = (k: number) => {
        const posed = poseGlb(glb, k, clip);
        const { json, bin } = parseGlb(posed);
        const zs = collectTriangles(json, bin).filter((t) => t.material === "red" && t.p.every((q) => q[1] > 1.72 && q[1] < 2.84)).flatMap((t) => t.p.map((q) => q[2])).filter((z) => z > 0);
        return Math.max(...zs);
      };
      const shut = leafZ(0);
      for (let k = 1; k <= DOOR_SAMPLES; k++) expect(leafZ(k)).toBeLessThanOrEqual(shut + 1e-6);
      expect(leafZ(DOOR_SAMPLES)).toBeCloseTo(shut - DOOR_POCKET_IN, 3);
      // open on both sides, the cabin shown: still no coplanar faces (a leaf's end face once met the jamb's)
      let open = glb;
      clips.forEach((a, i) => { if (/^doors/.test(a.name)) open = poseGlb(open, DOOR_SAMPLES, i); });
      expect(findCoplanarOverlaps(open, undefined, { interiors: true })).toEqual([]);
    }
  });

  it("is deterministic", () => {
    expect(hash(pragueMetro8171m({}).toGlb("m"))).toBe(hash(pragueMetro8171m({}).toGlb("m")));
  });
});
