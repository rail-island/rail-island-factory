import { proceduralId } from "../generator/modelId.ts";
// The procedural reproductions of the webapp's hand-authored models (churches.ts,
// cathedrals.ts, landmarks.ts, stations.ts, aircraft.ts, ships.ts, cableCabins.ts,
// trucks.ts). Each one stands in for the GLB of the same name in the webapp's
// db/, so it must keep that model's axes and size: the webapp's catalog entries
// (a ship's yaw and draftFrac, a cabin's ropeFrac, a building's defaultScale) are
// measured off those bounds. REFERENCE below is the reference GLBs' bounding
// boxes, in metres, as authored, with their triangle counts.

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { glbStats } from "../generator/glbStats";

const REFERENCE: Record<string, { min: number[]; max: number[]; triangles: number }> = {
  "proc-building-notre-dame": { min: [-25.9043,0,-57.9210], max: [25.9043,94.2,57.8536], triangles: 35428 },
  "proc-building-prague-castle-st-vitus": { min: [-66.7,0,-19.8], max: [57.9963,91.6,22.3], triangles: 21148 },
  "proc-building-baroque-church": { min: [-9.65,0,-19.7], max: [9.65,42.3,19.7], triangles: 7852 },
  "proc-building-brandenburg-gate": { min: [-33.05,0,-4.8], max: [33.05,30.37,4.91], triangles: 217392 },
  "proc-building-church-vrchlabi": { min: [-12.17,0,-25.33], max: [12.17,62.3,25.33], triangles: 12416 },
  "proc-building-louvre-pyramid": { min: [-19.41,0,-19.41], max: [19.41,22.56,19.41], triangles: 2024 },
  "proc-building-prague-main-station": { min: [-32.2,0,-13.8], max: [32.2,42.1,13.42], triangles: 18292 },
  "proc-building-st-basils-cathedral": { min: [-16.1,0,-18], max: [16.1,50.22,18], triangles: 140576 },
  "proc-building-st-nicholas-church": { min: [-19.86,0,-9.1], max: [19.86,41.78,9.1], triangles: 37600 },
  "proc-building-station-building": { min: [-13.89,0,-5.92], max: [13.89,8.53,5.92], triangles: 10612 },
  "proc-building-station-halt": { min: [-9.75,0,-6.56], max: [9.75,10.46,6.56], triangles: 3008 },
  "proc-building-suburban-station": { min: [-12.6,0,-5.3], max: [12.6,13.88,8.3], triangles: 7424 },
  "proc-building-twin-tower-baroque-church": { min: [-16,0,-24], max: [16,58.01,24], triangles: 39364 },
  "proc-building-white-house": { min: [-54.6,0,-20.6], max: [54.6,20.04,21.5], triangles: 63236 },
  // redrawn from the works drawing and photographs of L-BALB: the GLB was 3.99 m high, the aeroplane is 3.56 m (span 14.17 m)
  "proc-vehicle-aero-a10": { min: [-7.085,0,-5.59], max: [7.085,3.56,4.64], triangles: 10852 },
  "proc-vehicle-airbus-a380": { min: [-39.43,0,-38], max: [39.43,23.5,36.3], triangles: 16748 },
  // redrawn as the Learjet 45XR of its picture: the GLB was 6.16 m high on stilted gear and 15.3 m across, the aircraft is 4.31 and 14.58 m
  "proc-vehicle-light-jet": { min: [-8.78,-2.55,-7.29], max: [8.78,1.76,7.29], triangles: 15064 },
  "proc-vehicle-cruise-ferry": { min: [-77.5,0,-12.2], max: [77.5,45.9,12.2], triangles: 34486 },
  "proc-vehicle-hydrofoil-ferry": { min: [-17.25,0,-3.9], max: [17.25,8.63,3.9], triangles: 2478 },
  "proc-vehicle-passenger-ferry": { min: [-4.14,0,-18.67], max: [4.14,13.33,20.42], triangles: 27768 },
  // redrawn from photographs of Ulriksbanen: the GLB (3.24 x 6.93 x 10.14) was twice too long; its height and rope stay
  "proc-vehicle-cablecar-cabin": { min: [-1.27,0,-2.56], max: [1.27,6.93,2.56], triangles: 4132 },
  "proc-vehicle-gondola-cabin": { min: [-1.04,-0.1,-1.05], max: [1.04,4.79,1.1], triangles: 3392 },
  // redrawn from a photograph of a MAN TGS 18.480 with its tank trailer: the GLB was 15.73 x 4.04 x 3.10 m with 10,280 triangles;
  // the real one, through the photograph's solved camera (3.60 m wheelbase, 1.31 m trailer axles), is 14.85 m long, 3.66 m high
  // over the dome boxes and 2.86 m wide over its camera arms
  "proc-vehicle-cistern-semi-truck": { min: [-7.13,0,-1.43], max: [7.71,3.66,1.43], triangles: 9953 },
  // redrawn from photographs of a MAN TGS 32.430 8x4: the GLB was 10.15 x 4.57 x 3.40 m with 26,510 triangles; the real cab is
  // 3.2 m high, the hopper 3.9 m and the mirrors 2.96 m across, measured by its 1795 + 2505 + 1400 mm axle spacing
  "proc-vehicle-mixer-truck": { min: [-4.69,0,-1.48], max: [4.79,3.93,1.48], triangles: 9992 },
  // redrawn from photographs of MAN TGA high-roof tractors (3.60 m wheelbase) with a 13.55 m box trailer: the GLB was
  // 16.94 x 4.07 x 3.00 m with 5,648 triangles
  "proc-vehicle-reefer-semi-truck": { min: [-8.41,0,-1.5], max: [8.29,4.01,1.5], triangles: 9913 },
};

/** Every axis of the bounding box within this fraction of the reference's extent. */
const SIZE_TOLERANCE = 0.1;

/** The triangle budget of each family, whatever the hand-authored model spent. */
function budget(id: string): number {
  if (/notre-dame|prague-castle-st-vitus/.test(id)) return 30000;
  if (/truck/.test(id)) return 12000;
  if (/cabin/.test(id)) return 8000;
  if (/a10|a380|jet/.test(id)) return 10000;
  return 40000;
}

describe("the reproductions of the webapp's models", () => {
  it("cover every reference model, and exist as designs", () => {
    for (const id of Object.keys(REFERENCE)) expect(DESIGNS.has(proceduralId(id)), id).toBe(true);
  });

  it.each(Object.keys(REFERENCE).map((id) => [id] as const))("%s keeps the reference's axes, size and budget", (id) => {
    const ref = REFERENCE[id]!;
    const s = glbStats(designGlb(proceduralId(id)));
    for (let k = 0; k < 3; k++) {
      const want = ref.max[k]! - ref.min[k]!;
      const got = s.max[k] - s.min[k];
      expect(Math.abs(got - want) / want, `${"xyz"[k]} extent ${got.toFixed(2)} vs ${want.toFixed(2)}`).toBeLessThanOrEqual(SIZE_TOLERANCE);
    }
    if (id.startsWith("proc-building-")) expect(s.min[1]).toBeCloseTo(0, 3);
    expect(s.triangles).toBeLessThanOrEqual(budget(id));
  });
});
