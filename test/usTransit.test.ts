// The North American passenger cars, urban rail and freight cars
// (generator/usTransit.ts, usFreight.ts). See docs/models/us-transit.md and us-freight.md.
import { describe, expect, it } from "vitest";
import { CTA_LENGTH, R160_LENGTH, RDC_LENGTH, US_TRANSIT } from "../generator/usTransit";
import { PIONEER_ZEPHYR, ZEPHYR_LENGTH, pioneerZephyr, zephyrTrain } from "../generator/pioneerZephyr";
import { BOXCAR_LENGTH, CABLE_CAR_LENGTH, CABLE_CAR_LENGTHS, CABOOSE_LENGTH, cableCar, US_FREIGHT, WELL_LENGTH, wellCar } from "../generator/usFreight";
import { LOADING_GAUGES, loadingGaugeOf } from "../generator/loadingGauge";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { coverageCombinations } from "../generator/design";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const LENGTH: Record<string, number> = {
  "proc-vehicle-budd-rdc": RDC_LENGTH,
  "proc-vehicle-pioneer-zephyr": ZEPHYR_LENGTH.powerCar,
  "proc-vehicle-nyc-r160": R160_LENGTH,
  "proc-vehicle-cta-5000": CTA_LENGTH,
  "proc-vehicle-us-caboose": CABOOSE_LENGTH,
  "proc-vehicle-us-boxcar": BOXCAR_LENGTH,
  "proc-vehicle-us-well-car": WELL_LENGTH,
  "proc-vehicle-sf-cable-car": CABLE_CAR_LENGTH,
};
const ALL = [US_TRANSIT[0]!, PIONEER_ZEPHYR, ...US_TRANSIT.slice(1), ...US_FREIGHT];

describe("the US passenger cars, urban rail and freight cars", () => {
  it("are eight designs with their catalog groups and references", () => {
    expect(ALL.map((d) => d.id)).toEqual(Object.keys(LENGTH));
    const group = Object.fromEntries(ALL.map((d) => [d.id, d.catalog?.group]));
    expect(group).toMatchObject({ "proc-vehicle-budd-rdc": "unit", "proc-vehicle-nyc-r160": "metro", "proc-vehicle-cta-5000": "metro", "proc-vehicle-us-boxcar": "wagon", "proc-vehicle-sf-cable-car": "tram" });
    for (const d of ALL) {
      expect(d.references).toBe(d.id.replace("proc-vehicle-", ""));
      for (const p of d.params ?? []) for (const v of p.values) expect(v.title.length, `${d.id} ${v.value}`).toBeLessThanOrEqual(16);
    }
  });

  for (const d of ALL)
    it(`${d.id}: every combination inside its gauge and the budget, without z-fighting, on two supports`, () => {
      const g = loadingGaugeOf(d);
      for (const v of coverageCombinations(d.params, d.finishParams)) {
        const m = d.build(v);
        const glb = m.toGlb(d.id);
        const s = glbStats(glb);
        // a car within the rail budget's cap; the Zephyr's three-car train adds its cars up
        expect(s.triangles).toBeLessThanOrEqual(v.unit === "train" ? 3 * 16000 : 25000);
        expect(s.min[1]).toBeCloseTo(0, 2);
        expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(g.width);
        expect(s.max[1]).toBeLessThanOrEqual(g.height);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
        if (v.unit !== "train") {
          const length = v.unit && d.id.includes("zephyr") ? ZEPHYR_LENGTH[v.unit as keyof typeof ZEPHYR_LENGTH] : d.id.includes("cable-car") ? CABLE_CAR_LENGTHS[v.livery!]! : LENGTH[d.id]!;
          expect(s.max[0] - s.min[0], JSON.stringify(v)).toBeCloseTo(length, 1);
          expect(m.rig!.supports).toHaveLength(2);
        }
        expect(buildLodModel(d, v).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
      }
    });

  it("articulates the Zephyr's three cars on Jacobs bogies under their joints", () => {
    const m = pioneerZephyr({ unit: "train" });
    expect(m.rig!.sections).toHaveLength(3);
    // a truck at each end, a Jacobs bogie under each of the two joints
    expect(m.rig!.supports).toHaveLength(4);
    expect(m.rig!.supports!.filter((s) => s.sections.length === 2)).toHaveLength(2);
    const s = glbStats(m.toGlb("z"));
    expect(s.max[0] - s.min[0]).toBeCloseTo(zephyrTrain().reduce((t, c) => t + ZEPHYR_LENGTH[c.car], 0), 1);
  });

  it("gives the CTA 5000 plain stainless sides, its cab face's sign and the two sides' own windows behind the cab", () => {
    const tris = readTriangles(designGlb("proc-vehicle-cta-5000"));
    // no painted stripes on the stainless
    expect(tris.some((t) => t.material === "ctaRed" || t.material === "ctaBlue")).toBe(false);
    // the LED destination sign over the end door, out on the cab face
    const face = Math.max(...tris.filter((t) => t.material === "cabGlass").flatMap((t) => t.p.map((p) => p[0])));
    expect(tris.some((t) => t.material === "ctaSign" && t.p.every((p) => p[0] > face - 0.02 && p[1] > 3.3))).toBe(true);
    // behind the cab window a wide stainless-framed window on the left side, a narrow rubber-framed one on the right
    const [x0, x1] = [CTA_LENGTH / 2 - 0.25 - 2.4, CTA_LENGTH / 2 - 0.25 - 1.2];
    const frame = (mat: string, s: number) => tris.some((t) => t.material === mat && t.p.every((p) => p[0] > x0 && p[0] < x1 && s * p[2] > 1.38 && p[1] > 1.9 && p[1] < 3.05));
    expect(frame("ctaFrame", -1)).toBe(true);
    expect(frame("rubber", 1)).toBe(true);
    expect(frame("ctaFrame", 1)).toBe(false);
  });

  it("lays out each R160 side by the photographs: four double doors, a window between each pair, the cab's drop window on either side", () => {
    const tris = Object.fromEntries(["cabCar", "trailer"].map((unit) => [unit, readTriangles(designGlb("proc-vehicle-nyc-r160", { unit }))]));
    // spans of x of the glass on side s between two heights, merged where they touch
    const spans = (unit: string, mat: string, s: number, y0: number, y1: number) => {
      const out: Array<[number, number]> = [];
      for (const t of tris[unit]!.filter((t) => t.material === mat && t.p.every((p) => s * p[2] > 1.3 && p[1] > y0 && p[1] < y1))) {
        const [a, b] = [Math.min(...t.p.map((p) => p[0])), Math.max(...t.p.map((p) => p[0]))];
        const hit = out.find((q) => a < q[1] + 0.01 && b > q[0] - 0.01);
        if (hit) { hit[0] = Math.min(hit[0], a); hit[1] = Math.max(hit[1], b); } else out.push([a, b]);
      }
      return out.sort((p, q) => p[0] - q[0]);
    };
    for (const unit of ["cabCar", "trailer"])
      for (const s of [1, -1]) {
        // the three side windows, 1.25 m of glass, centred 4.67 m apart
        const wins = spans(unit, "glass", s, 2.05, 3.1).filter(([a, b]) => b - a > 1.0);
        expect(wins.map(([a, b]) => Math.round((a + b) * 50) / 100), `${unit} ${s}`).toEqual([-4.67, 0, 4.67]);
        // two narrow windows in each of the four doors' leaves
        expect(spans(unit, "glass", s, 2.05, 3.1).filter(([a, b]) => b - a < 0.4), `${unit} ${s}`).toHaveLength(8);
        // the cab car's drop window on both sides (its cab is as wide as the car), before the first door
        const cabWin = spans(unit, "r160Pane", s, 1.95, 3.05);
        expect(cabWin.length, `${unit} ${s}`).toBe(unit === "cabCar" ? 1 : 0);
        for (const [a, b] of cabWin) { expect(b - a).toBeCloseTo(0.32, 2); expect(R160_LENGTH / 2 - b).toBeLessThan(0.6); }
      }
  });

  it("gives the R160 cab car a black cab end with its lamps and route sign, and every other end a plain door without a diaphragm", () => {
    for (const unit of ["cabCar", "trailer"]) {
      const tris = readTriangles(designGlb("proc-vehicle-nyc-r160", { unit }));
      const face = Math.max(...tris.filter((t) => t.material === "ss").flatMap((t) => t.p.map((p) => p[0])));
      // on the end, inside the side walls
      const at = (mat: string, e: number) => tris.filter((t) => t.material === mat && t.p.every((p) => e * p[0] > face - 0.3 && Math.abs(p[2]) < 1.42));
      expect(tris.some((t) => t.material === "diaphragm")).toBe(false);
      for (const e of [1, -1]) {
        const cab = unit === "cabCar" && e > 0;
        // the head lamps either side of the door, low on the end
        const heads = at("lampHead", e).map((t) => t.p[0]);
        expect(heads.some((p) => p[2] > 0.5) && heads.some((p) => p[2] < -0.5), `${unit} ${e}`).toBe(cab);
        if (cab) expect(heads.every((p) => p[1] > 1.45 && p[1] < 1.75)).toBe(true);
        // the black fields and the route sign's red ring over the door
        expect(at("mask", e).some((t) => t.p.every((p) => p[1] > 3.1)), `${unit} ${e}`).toBe(cab);
        expect(at("routeRed", e).some((t) => t.p.every((p) => p[1] > 3.25)), `${unit} ${e}`).toBe(cab);
        // an inner end's barriers either side of its door
        const bars = at("barrier", e).flatMap((t) => t.p).filter((p) => p[1] > 1);
        expect(bars.some((p) => p[2] > 0.5) && bars.some((p) => p[2] < -0.5), `${unit} ${e}`).toBe(!cab);
      }
    }
  });

  it("stacks the well car's two containers, a hidden load part, to the double-stack gauge", () => {
    expect(US_FREIGHT.find((d) => d.id === "proc-vehicle-us-well-car")!.params).toBeUndefined();
    // stepped: the lower box first, the upper one at more than half full
    expect(wellCar().loads()).toEqual([{ part: "load-goods", commodities: ["goods", "steel", "lumber", "cement", "grain"], steps: 2 }]);
    const h = (loads: boolean) => glbStats(wellCar().toGlb("w"), { loads }).max[1];
    expect(h(false)).toBeLessThanOrEqual(LOADING_GAUGES.us.height);
    expect(h(true)).toBeGreaterThan(LOADING_GAUGES.us.height);
    expect(h(true)).toBeLessThanOrEqual(LOADING_GAUGES.usDoubleStack.height);
  });

  it("draws the single-ended Powell car and the longer, double-ended California car", () => {
    const xs = (livery: string, mat: string) => readTriangles(designGlb("proc-vehicle-sf-cable-car", { livery })).filter((t) => t.material === mat && t.p.every((p) => p[1] > 0.6)).flatMap((t) => t.p.map((p) => p[0]));
    // Powell: the headlamp at the grip end, a tail lamp on the rear platform, benches (over the floor) in the front grip section only
    expect(Math.min(...xs("powell", "lampHead"))).toBeGreaterThan(3.5);
    expect(Math.max(...xs("powell", "lampRed"))).toBeLessThan(-3.5);
    expect(Math.min(...xs("powell", "ccWood").filter((x) => Math.abs(x) < 3.9))).toBeGreaterThan(0);
    // California: headlamps and grip sections at both ends, 30 ft 3 in against the Powell car's 27 ft 6 in
    expect(Math.min(...xs("california", "lampHead"))).toBeLessThan(-4);
    expect(Math.max(...xs("california", "lampHead"))).toBeGreaterThan(4);
    expect(Math.min(...xs("california", "ccWood").filter((x) => Math.abs(x) < 4.4))).toBeLessThan(-2);
    expect(CABLE_CAR_LENGTHS.california! - CABLE_CAR_LENGTHS.powell!).toBeCloseTo(0.838, 2);
    expect(glbStats(cableCar({ livery: "california" }).toGlb("c")).max[0]).toBeCloseTo(CABLE_CAR_LENGTHS.california! / 2, 2);
  });
});
