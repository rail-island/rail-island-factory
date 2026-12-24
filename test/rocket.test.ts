// Stephenson's Rocket (generator/rocket.ts): its inclined cylinders' kinematics,
// the tall chimney inside the British gauge, and the tenders of every
// parametric steam design (generator/steamWorld.ts) with their wheels apart.
// See docs/models/uk-trains.md.

import { describe, expect, it } from "vitest";
import { PUMP, ROCKET, ROCKET_TENDER, ROCKET_VERSIONS, rocketSpec, type RocketVersion } from "../generator/rocket.ts";
import { N_SAMPLES, RunningGear } from "../generator/steamGear.ts";
import { WORLD_STEAM } from "../generator/worldSteamLocos.ts";
import { steamTenderSpec } from "../generator/steamWorld.ts";
import { DESIGNS } from "../generator/generate.ts";
import { glbStats } from "../generator/glbStats.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";

describe("Stephenson's Rocket", () => {
  const VERSIONS = Object.keys(ROCKET_VERSIONS) as RocketVersion[];

  it.each(VERSIONS)("%s: drives its front wheels from its inclined cylinders", (version) => {
    const incline = ROCKET_VERSIONS[version].incline;
    const spec = rocketSpec("locomotive", version);
    const xc = (spec.heads[0] + spec.heads[1]) / 2;
    const gear = new RunningGear(spec.gear, (x) => xc - x);
    const sides = gear.solvedPoses();
    expect(sides).toHaveLength(2);
    for (const side of sides) {
      expect(side.poses).toHaveLength(N_SAMPLES + 1);
      const ts: number[] = [];
      for (const p of side.poses) {
        expect(Math.hypot(p.crank[0] - side.axle[0], p.crank[1] - side.axle[1])).toBeCloseTo(ROCKET.crank, 6);
        expect(Math.hypot(p.crank[0] - p.crosshead[0], p.crank[1] - p.crosshead[1])).toBeCloseTo(side.lengths.mainRod, 6);
        // the crosshead stays on the axis through the axle, rising rearward (model -X) at the incline
        const dx = side.axle[0] - p.crosshead[0];
        const dy = p.crosshead[1] - side.axle[1];
        expect(Math.atan2(dy, dx)).toBeCloseTo(incline, 6);
        ts.push(Math.hypot(dx, dy));
      }
      // a full stroke, twice the crank
      expect(Math.max(...ts) - Math.min(...ts)).toBeCloseTo(2 * ROCKET.crank, 2);
    }
  });

  it("lowered its cylinders from 35 to 8 degrees in the 1830 rebuild", () => {
    expect(ROCKET_VERSIONS.rainhill.incline).toBeCloseTo((35 * Math.PI) / 180, 9);
    expect(ROCKET_VERSIONS.rebuilt.incline).toBeCloseTo((8 * Math.PI) / 180, 9);
  });

  it.each(VERSIONS)("%s: keeps its chimney inside the 4.0 m British gauge", (version) => {
    const d = DESIGNS.get("proc-vehicle-rocket")!;
    const s = glbStats(d.build({ unit: "locomotive", version }).toGlb(d.id));
    expect(s.max[1]).toBeCloseTo(ROCKET_VERSIONS[version].chimneyTop, 2);
    expect(s.max[1]).toBeLessThanOrEqual(4.0);
  });

  it.each(VERSIONS)("%s: works its feed pump from the right crosshead and carries its crew", (version) => {
    const d = DESIGNS.get("proc-vehicle-rocket")!;
    const tree = (unit: string) => JSON.stringify(d.build({ unit, version }).sourceTree(d.id, d.title));
    const engine = tree("locomotive");
    for (const name of ["feed pump", "pump ram", "driver", "top hat"]) expect(engine).toContain(`"${name}"`);
    expect(tree("tender")).toContain('"fireman"');
    // the ram, riding on the crosshead, stays in the pump's barrel through the whole stroke
    const spec = rocketSpec("locomotive", version);
    const xc = (spec.heads[0] + spec.heads[1]) / 2;
    const side = new RunningGear(spec.gear, (x) => xc - x).solvedPoses().find((p) => p.suffix === "right")!;
    const ts = side.poses.map((p) => Math.hypot(p.crosshead[0] - side.axle[0], p.crosshead[1] - side.axle[1]));
    expect(Math.min(...ts) + PUMP.ram).toBeGreaterThan(PUMP.t0 + 0.02);
    expect(Math.max(...ts) + PUMP.ram).toBeLessThan(PUMP.t1);
  });

  /** The extents of the triangles of `material` (every one by default) that `keep` takes: x forward from the rear end, y up, z across. */
  const extent = (params: Record<string, string>, material: string, keep: (p: number[]) => boolean = () => true, lod = false) => {
    const d = DESIGNS.get("proc-vehicle-rocket")!;
    const { json, bin } = parseGlb((lod ? d.buildLod!(params) : d.build(params)).toGlb(d.id));
    const points = collectTriangles(json, bin).filter((t) => t.material === material).flatMap((t) => t.p).filter(keep);
    const of = (k: number) => points.map((q) => q[k]!);
    return { count: points.length, x: [Math.min(...of(0)), Math.max(...of(0))], y: [Math.min(...of(1)), Math.max(...of(1))], z: [Math.min(...of(2)), Math.max(...of(2))] };
  };
  // the front end of the engine, model x
  const FRONT = ROCKET.length / 2;

  it("carries the 1829 chimney white and slim from its crown down to a low black bowl", () => {
    const white = extent({ unit: "locomotive" }, "white", (p) => p[0]! > FRONT - 0.7 && Math.abs(p[2]!) < 0.19);
    expect(white.y[0]).toBeLessThan(ROCKET.boiler.y + 0.05);
    expect(white.y[1]).toBeCloseTo(ROCKET_VERSIONS.rainhill.chimneyTop, 2);
    // over six times as tall as wide
    expect((white.y[1]! - white.y[0]!) / (2 * ROCKET_VERSIONS.rainhill.chimneyR)).toBeGreaterThan(6);
    // nothing black about the chimney over the smokebox
    const black = extent({ unit: "locomotive" }, "smokebox", (p) => p[0]! > FRONT - 0.53);
    expect(black.y[1]).toBeLessThan(3.75);
    const bowl = extent({ unit: "locomotive" }, "smokebox", (p) => p[0]! > FRONT - 0.53 && p[1]! < 3);
    expect(bowl.y[1]).toBeLessThan(ROCKET.boiler.y + 0.06);
  });

  it("puts a wooden buffer beam on the rebuilt engine only", () => {
    expect(extent({ unit: "locomotive" }, "beam").count).toBe(0);
    // as built: nothing yellow ahead of the wheels, only the thin black crossbar
    expect(extent({ unit: "locomotive" }, "wood", (p) => p[0]! > FRONT - 0.2).count).toBe(0);
    const bar = extent({ unit: "locomotive" }, "frame", (p) => p[0]! > FRONT - 0.02);
    expect(bar.y[1]! - bar.y[0]!).toBeLessThan(0.1);
    const beam = extent({ unit: "locomotive", version: "rebuilt" }, "beam");
    expect(beam.z[1]! - beam.z[0]!).toBeGreaterThan(1.8);
  });

  it("draws its wooden wheels without counterweights", () => {
    for (const version of VERSIONS) {
      const d = DESIGNS.get("proc-vehicle-rocket")!;
      const tree = JSON.stringify(d.build({ unit: "locomotive", version }).sourceTree(d.id, d.title));
      expect(tree).toContain('"felloe"');
      expect(tree).toContain('"name plate"');
      expect(tree).not.toContain('"counterweight"');
    }
  });

  // regression: the distant model drew the inclined cylinders as a block below the rail
  it.each(VERSIONS)("%s: keeps its distant model over the rail, its boiler round", (version) => {
    const d = DESIGNS.get("proc-vehicle-rocket")!;
    expect(glbStats(d.buildLod!({ unit: "locomotive", version }).toGlb(d.id)).min[1]).toBeGreaterThanOrEqual(0);
    const barrel = extent({ unit: "locomotive", version }, "paint", () => true, true);
    expect(barrel.z[1]).toBeCloseTo(ROCKET.boiler.r, 2);
  });

  it("lays the tender's barrel across it, as wide as the wagon and above its sides", () => {
    const { half, y, r } = ROCKET_TENDER.barrel;
    expect(half).toBeGreaterThan(0.8);
    expect(y - r).toBeGreaterThan(1.4);
    const yellow = extent({ unit: "tender" }, "paint", (p) => p[1]! > 1.7);
    expect(yellow.z[1]! - yellow.z[0]!).toBeCloseTo(2 * half, 1);
  });

  it("stands its tender on two wheelsets well apart", () => {
    const [a, b] = ROCKET_TENDER.axles;
    expect(b - a).toBeGreaterThan(ROCKET_TENDER.wheelD + 0.4);
  });
});

describe("the parametric steam tenders", () => {
  // regression: a short two-axle tender (the Rocket's, the DHR B class's) had its wheels overlapping
  it.each(Object.keys(WORLD_STEAM))("%s keeps its tender's wheels apart", (id) => {
    const wheels = steamTenderSpec(WORLD_STEAM[id]!.base).gear.wheels;
    for (let i = 0; i + 1 < wheels.length; i++) {
      const [p, q] = [wheels[i]!, wheels[i + 1]!];
      expect(q.x - p.x, `${id} axles ${i + 1}-${i + 2}`).toBeGreaterThanOrEqual((p.d + q.d) / 2 + 0.2);
    }
  });
});
