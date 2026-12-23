// The SNCF 141 R "Liberation" Mikado (1'D1' h2, 1,340 built 1945 - 1947 in the USA and
// Canada by Lima, ALCO, Baldwin, Montreal and Canadian Locomotive) with its 30 R tender,
// as the preserved 141 R 1199 runs: Baldwin 73048 of 1947, oil-fired, of the 1101 - 1340
// batch with Boxpok drivers, a one-piece cast frame and roller bearings; green with red
// lining, the smokebox black. Drawn on the steam kit's running gear (steamLoco.ts,
// steamGear.ts); its body is fr141rBody.ts, the cylinders, rods and trucks
// fr141rGear.ts, the tender fr141rTender.ts. See docs/models/france-trains.md.
//
// Measured through nine cameras fitted together over ten photographs of 1199, 568, 840,
// 1108, 1244 and the works (assets/sncf-141r), scaled by the buffers 1.75 m apart, the
// wheels' published diameters (914, 1,651, 1,067 mm) and the published length, 24.13 m
// over engine and tender: the coupled axles stand 1.78 m apart, the cab's eave is at
// 3.35 m, the tender's tank 1.28 - 3.06 m over the rail.

import { PALETTE, GREEN, CAB0, CAB1, engineBody } from "./fr141rBody.ts";
import { COUPLED, CYL_Z, ENGINE, LEAD, TRAIL, T_AXLES, ashPan, dressing, engineTruck, rods, tenderTruck } from "./fr141rGear.ts";
import { T_END, T_LAMPS, TANK, tenderBody } from "./fr141rTender.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";

const NUMBER = "141 R 1199";
const END = 14.64;

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const SNCF141R_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "SNCF 141 R", lead: 1, coupled: 4, trail: 1, leadD: 0.914, coupledD: 1.651, trailD: 1.09, boilerR: 0.94, deflectors: "wagner", domes: 2, palette: { paint: GREEN, wheel: "#303236", frame: "#202123", smokebox: "#26272a" }, tender: { length: 9.49, axles: 4, d: 1.067 }, number: NUMBER },
};

function engine(): LocoSpec {
  return {
    title: "SNCF 141 R",
    palette: PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 2.7, x1: 11.4, top: 1.5 },
    bogies: [{ x0: LEAD - 0.6, x1: LEAD + 0.6, y: 0.5, own: true }, { x0: TRAIL - 0.7, x1: TRAIL + 0.7, y: 0.6, own: true }],
    drawOnTruckFrame: engineTruck,
    gear: {
      wheels: [
        { x: LEAD, d: 0.914, spokes: 0 },
        // the Boxpok centres: cast discs with ten oval openings
        ...COUPLED.map((x) => ({ x, d: 1.651, spokes: 10, box: true, ovals: { r0: 0.42, r1: 0.8, width: 0.62 } })),
        { x: TRAIL, d: 1.09, spokes: 0 },
      ],
      engines: [ENGINE],
      cylinderZ: CYL_Z, reference: 1, wheelMaterial: "wheel", leanWheels: true, outerFacesOnly: true,
      ownCylinders: true, ownSlideBars: true, cylinderDressing: dressing, rodShape: rods,
    },
    lamps: { front: [], rear: [] },
    extras: (t) => { engineBody(t); ashPan(t); },
  };
}

function tender(): LocoSpec {
  return {
    title: "SNCF 141 R tender",
    palette: PALETTE,
    heads: [0, T_END],
    beams: { front: false, rear: false },
    bogies: [{ x0: T_AXLES[0]! - 0.6, x1: T_AXLES[1]! + 0.6, y: 0.62, own: true }, { x0: T_AXLES[2]! - 0.6, x1: T_AXLES[3]! + 0.6, y: 0.62, own: true }],
    drawOnTruckFrame: tenderTruck,
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 1.067, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", leanWheels: true },
    lamps: { front: [], rear: T_LAMPS },
    extras: tenderBody,
  };
}

/** The 141 R's engine or tender spec, by the `unit` parameter's value. */
export function sncf141rSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/** The distant model's spec: the engine's own shapes as the kit's plain ones, which the LOD adapter draws in place of the extras. */
export function sncf141rLodSpec(unit: string): LocoSpec {
  if (unit === "tender") {
    const s = tender();
    const mid = (TANK.drop[0] + TANK.drop[1]) / 2;
    return {
      ...s,
      beams: { front: false, y0: 0.86, y1: 1.26, half: 1.44, length: [0.3, 0.7] },
      prisms: [
        { name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, 1.02], [TANK.half, TANK.top]] },
        { name: "bunker", x0: TANK.bunker, x1: mid, half: [[1.43, TANK.top], [1.24, 3.52], [0.68, 3.87], [0, TANK.crown]] },
      ],
    };
  }
  const s = engine();
  return {
    ...s,
    beams: { rear: false, y0: 0.86, y1: 1.27, half: 1.49, length: [0.7, 0.3] },
    boiler: { x0: 2.05, x1: CAB0, y: 2.93, r: 1.0, smokebox: 2.45 },
    chimney: { x: 3.33, top: 4.35, r: 0.33 },
    domes: [{ x: 6.4, top: 4.34, r: 0.47 }, { x: 8.35, top: 4.3, r: 0.44 }],
    runningBoard: { profile: [[0.75, 1.27], [1.5, 1.27], [2.25, 2.46], [CAB0, 2.41]] as Pt[], half: 1.47, valance: 0.08, valanceMat: "lining" },
    cab: { x0: CAB0, x1: CAB1, half: [[1.475, 1.76], [1.43, 3.35], [0.9, 3.98], [0, 4.2]], roofY: 3.35, windows: [{ x0: 13.55, x1: 14.5, y0: 2.6, y1: 3.28 }] },
    deflectors: { outlines: [[[1.37, 1.27], [1.52, 1.27], [4.42, 2.5], [4.4, 3.95], [1.9, 3.95], [1.64, 3.4]]], z: 1.4 },
  };
}
