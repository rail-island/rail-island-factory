// What the photographs of the Taipei Metro C301 show (generator/taipeiC301.ts). See docs/models/taipei-c301.md.

import { describe, expect, it } from "vitest";
import { BODY_LENGTH, BOGIE_CENTRES, bogieCentres, c301Formation, c301Length, c301Train, doorCentres, FRONT_COUPLER, SET_COUPLER, TAIPEI_C301, taipeiC301, taipeiC301Lod, windowSpans } from "../generator/taipeiC301";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import type { MeshBuilder } from "../generator/meshBuilder";

type P3 = [number, number, number];
type Tri = { mat: string; p: P3[] };
/** The triangles at rest without the cabin's, [d behind the front or the leading end wall, y, z]. */
function trisOf(m: MeshBuilder, nose: number): Tri[] {
  const { json, bin } = parseGlb(m.toGlb("c301"));
  const names: string[] = (json.materials ?? []).map((x) => x.name ?? "");
  return collectTriangles(json, bin).map((t: { p: number[][]; material?: string | number }) => ({
    mat: typeof t.material === "number" ? names[t.material]! : String(t.material),
    p: t.p.map((q): P3 => [nose - q[0]!, q[1]!, q[2]!]),
  }));
}
const all = (ts: Tri[], mat: string, k: number): number[] => ts.filter((t) => t.mat === mat).flatMap((t) => t.p.map((p) => p[k]!));
const inside = (ts: Tri[], mat: string, d: [number, number], y: [number, number], z: [number, number]): Tri[] =>
  ts.filter((t) => t.mat === mat && t.p.every((p) => p[0] >= d[0] && p[0] <= d[1] && p[1] >= y[0] && p[1] <= y[1] && p[2] >= z[0] && p[2] <= z[1]));
const span = (v: number[]): [number, number] => [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))];

const end = trisOf(taipeiC301(), c301Length("dm1") / 2 - FRONT_COUPLER);
const motor = trisOf(taipeiC301({ unit: "motorCar" }), c301Length("m2") / 2 - SET_COUPLER);
const trailer = trisOf(taipeiC301({ unit: "middleCar" }), c301Length("t") / 2 - 0.45);

describe("the Taipei Metro C301", () => {
  it("is one design of three cars and a train of three to six, with no pantograph", () => {
    const d = TAIPEI_C301[0]!;
    expect(d.id).toBe("proc-vehicle-taipei-c301");
    expect(d.params!.map((p) => p.default)).toEqual(["endCar", "3"]);
    for (const m of [end, motor, trailer]) expect(span(m.flatMap((t) => t.p.map((p) => p[1])))[1]).toBeLessThan(3.65);
  });

  it("wears an arched dark mask from 1.80 m to 3.41 m with the front silver round it", () => {
    const [y0, y1] = span(all(end, "mask", 1));
    expect(y0).toBeCloseTo(1.795, 2);
    expect(y1).toBeCloseTo(3.41, 1);
    expect(span(all(end, "mask", 2)).map(Math.abs).every((z) => z > 1.42 && z < 1.5)).toBe(true);
    expect(inside(end, "cap", [-0.05, 0.6], [3.42, 3.62], [-1.5, 1.5]).length).toBeGreaterThan(8);
  });

  it("has its display over the viewer's left window only and a blank emergency door between the windows", () => {
    expect(span(all(end, "blind", 2))[0]).toBeGreaterThan(0.6);
    const glass = all(end, "cabGlass", 2);
    expect(glass.filter((z) => Math.abs(z) < 0.7)).toEqual([]);
    expect(glass.some((z) => z > 1) && glass.some((z) => z < -1)).toBe(true);
  });

  it("sets the clear lamps inside the red ones, in the band", () => {
    for (const s of [-1, 1]) {
      const at = (mat: string): number => { const v = end.filter((t) => t.mat === mat && t.p[0]![2] * s > 0).flatMap((t) => t.p.map((p) => Math.abs(p[2]))); return (span(v)[0] + span(v)[1]) / 2; };
      expect(at("lampClear")).toBeCloseTo(0.965, 1);
      expect(at("lampRed")).toBeCloseTo(1.205, 1);
    }
    expect(span(all(end, "lampClear", 1))).toEqual([expect.closeTo(1.286, 1), expect.closeTo(1.458, 1)]);
  });

  it("drops the band from 1.84 m along the car to 1.53 m at the front on both sides", () => {
    for (const s of [-1, 1]) {
      const top = (a: number, b: number): number => span(end.filter((t) => t.mat === "blue" && t.p.every((p) => p[0] >= a && p[0] <= b && p[2] * s > 1.5)).flatMap((t) => t.p.map((p) => p[1])))[1];
      expect(top(0.6, 1.35)).toBeCloseTo(1.53, 2);
      expect(top(4.3, 8.2)).toBeCloseTo(1.84, 2);
    }
  });

  it("hangs four double doors a side outside the body, two windows between them", () => {
    for (const [car, ts] of [["dm1", end], ["m2", motor], ["t", trailer]] as const) {
      expect(doorCentres(car)).toHaveLength(4);
      expect(windowSpans(car)).toHaveLength(car === "dm1" ? 7 : 8);
      for (const s of [-1, 1]) for (const d of doorCentres(car)) {
        const leaf = ts.filter((t) => t.mat === "yellow" && t.p.every((p) => Math.abs(p[0] - d) < 0.95 && p[2] * s > 1.4));
        expect(leaf.length).toBe(4);
      }
      const low = ts.filter((t) => t.mat === "steelLeaf" && t.p.every((p) => p[1] < 1.54)).flatMap((t) => t.p.map((p) => Math.abs(p[2])));
      expect(span(low)[1]).toBeCloseTo(1.64, 2);
    }
  });

  it("closes the motor car's leading end flat, with a dark field and lamps standing out in tubes; the trailer has a gangway there", () => {
    expect(span(all(motor, "mask", 0))[0]).toBeCloseTo(-0.008, 3);
    expect(span(all(motor, "lampClear", 0))[0]).toBeCloseTo(-0.2, 2);
    expect(inside(motor, "bellows", [-1, 0.2], [0, 4], [-2, 2])).toEqual([]);
    expect(inside(trailer, "bellows", [-1, 0.2], [0, 4], [-2, 2]).length).toBeGreaterThan(20);
    expect(all(trailer, "lampClear", 0)).toEqual([]);
  });

  it("couples whole sets: 70.7 m of three cars, 141 m of six, the flat ends meeting in the middle", () => {
    const text = (n: number): string => c301Formation(n).map((p) => (p.turned ? "<" : "") + p.car).join(" ");
    expect(text(3)).toBe("dm1 t <m2");
    expect(text(6)).toBe("dm1 t <m2 m2 <t <dm1");
    for (const n of [3, 4, 5, 6]) {
      const slots = c301Train(n);
      expect(new Set(slots.map((s) => s.number)).size).toBe(n);
      expect(taipeiC301({ unit: "train", cars: String(n) }).rig!.joints).toHaveLength(n - 1);
    }
    const six = c301Train(6);
    expect(six[0]!.hi - six[5]!.lo).toBeCloseTo(141.4, 1);
    const joints = taipeiC301({ unit: "train", cars: "6" }).rig!.joints!.map((j) => Math.max(...j.profile.map((p) => p[1])));
    expect(joints.map((y) => y > 3)).toEqual([true, true, false, true, true]);
  });

  it("runs on 850 mm wheels 15.8 m apart, a flat tread on the game's rails, a shoe on every bogie side", () => {
    expect(bogieCentres("dm1")[1] - bogieCentres("dm1")[0]).toBeCloseTo(BOGIE_CENTRES, 6);
    const tread = end.filter((t) => t.mat === "tread");
    expect(tread.filter((t) => t.p.every((p) => Math.abs(p[1]) < 0.002)).length).toBeGreaterThanOrEqual(16);
    expect(span(tread.flatMap((t) => t.p.map((p) => Math.abs(p[2]))))).toEqual([expect.closeTo(0.665, 3), expect.closeTo(0.8, 3)]);
    expect(end.filter((t) => t.mat === "shoeBox").length).toBe(4 * 12);
  });

  it("keeps its budget, its gauge and its surfaces apart", () => {
    for (const p of [{ unit: "endCar" }, { unit: "motorCar" }, { unit: "middleCar" }]) {
      const m = taipeiC301(p);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
      expect(m.exteriorTriangleCount()).toBeGreaterThan(11000);
      expect(taipeiC301Lod(p).triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(m.toGlb("c301"))).toEqual([]);
    }
    expect(span(end.flatMap((t) => t.p.map((p) => Math.abs(p[2]))))[1]).toBeLessThanOrEqual(1.65);
    expect(BODY_LENGTH.dm1).toBeCloseTo(23.12, 6);
  });
});
