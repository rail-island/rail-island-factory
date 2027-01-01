// The China Railways SY (Shangyou, 1'D1' h2, the industrial 2-8-2 Tangshan built from 1960 to 1999)
// with its sloped-back eight-wheeled tender: SY 1702 as photographed from five sides. The engine's
// body is drawn in cnSyEngine.ts, its running gear, front end and lettering in cnSyParts.ts, the
// tender in cnSyTender.ts; all on the steam kit (steamLoco.ts, steamGear.ts). See
// docs/models/china-locos.md, "The SY's body".
//
// Lengths are metres along the locomotive from its front coupler face (the tender: from its own front
// head, where the engine's drawbar ends), y up from the rail top. Published: 21.643 m over the couplers
// with the tender, 9.55 m engine wheelbase, 4.42 m over the drivers, 4.446 m high, drivers 1.37 m.

import type { LocoSpec } from "./steamLoco.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { BOILER, CAB, CAB_HALF, CAB_WINDOWS, CHIMNEY, DOMES, SMOKE, engineBody } from "./cnSyEngine.ts";
import { END, OUT, PONY, RB, SY_ENGINE, SY_NUMBER, SY_PALETTE, SY_WHEELS, TRAIL, engineTruck, syGear } from "./cnSyParts.ts";
import { tenderLodSpec, tenderSpec } from "./cnSyTender.ts";

export { SY_NUMBER } from "./cnSyParts.ts";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const SY_WORLD: { base: WorldSteam } = {
  base: { top: 4.75, coupler: "knuckle", half: 1.55, title: "CR SY", lead: 1, coupled: 4, trail: 1, leadD: 0.84, coupledD: 1.37, trailD: 1.0, boilerR: 0.88, deflectors: "none", domes: 2, palette: { paint: "#26282b", wheel: "#b5202a", frame: "#191a1c", smokebox: "#2b2c30" }, tender: { length: 8.54, axles: 4, d: 0.84 }, number: `SY ${SY_NUMBER}` },
};

/** The kit's cab shell; the engine as drawn sets its own panes in their frames. */
const cabShell = (drawn: boolean): NonNullable<LocoSpec["cab"]> => ({
  x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: CAB.eaves,
  windows: drawn ? [] : CAB_WINDOWS.map(([x0, x1, y0, y1]) => ({ x0, x1, y0, y1 })),
});

function engine(): LocoSpec {
  return {
    title: "CR SY",
    palette: SY_PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    cab: cabShell(true),
    bogies: [{ x0: PONY - 0.62, x1: PONY + 0.62, y: 0.52 }, { x0: TRAIL - 0.72, x1: TRAIL + 0.72, y: 0.62 }],
    ownTruckFrames: true,
    drawOnTruckFrame: engineTruck,
    gear: syGear(),
    extras: engineBody,
  };
}

/** The SY's engine or tender spec, by the `unit` parameter's value. */
export function sySpec(unit: string): LocoSpec {
  return unit === "tender" ? tenderSpec() : engine();
}

/** The spec its distant model is drawn from. */
export function syLodSpec(unit: string): LocoSpec {
  if (unit === "tender") return tenderLodSpec();
  return {
    title: "CR SY",
    palette: SY_PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    boiler: { x0: SMOKE.x0, x1: CAB.x0, y: BOILER.y, r: BOILER.r, smokebox: SMOKE.x1 - SMOKE.x0 },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: CHIMNEY.r },
    domes: DOMES.map((d) => ({ x: d.x, top: d.top, r: d.r })),
    runningBoard: { profile: [[0.6, 1.1], [0.8, 1.1], [1.45, RB], [CAB.x0 + 0.02, RB]], half: OUT - 0.02, valance: 0.08, valanceMat: "white" },
    frame: { x0: 0.6, x1: 10.2, top: 1.4 },
    cab: cabShell(false),
    prisms: [{ name: "firebox", x0: 8.94, x1: CAB.x0, half: [[1.02, 1.2], [1.02, RB - 0.06]] }],
    gear: { wheels: SY_WHEELS, engines: [SY_ENGINE], cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel" },
  };
}
