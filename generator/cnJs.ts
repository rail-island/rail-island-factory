// The China Railways JS (Jianshe, 1'D1' h2, 2-8-2) with its eight-wheeled tender: JS 6500 (Datong,
// 1981-86) as it stands in the Guangzhou Railway Museum. The engine's body is drawn in cnJsEngine.ts,
// its running gear, castings and lettering in cnJsParts.ts, the tender in cnJsTender.ts; all on the
// steam kit (steamLoco.ts, steamGear.ts). See docs/models/china-locos.md, "The CR JS's body".
//
// Lengths are metres along the locomotive from its front coupler face (the tender: from its own front
// head, where the engine's drawbar ends), y up from the rail top. Published: 23.37 m over the couplers
// with the tender, 10.192 m engine wheelbase, 20.487 m in all, drivers 1.37 m, 4.711 m high, 3.15 m wide.

import type { LocoSpec } from "./steamLoco.ts";
import type { Pt } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { BOILER, CAB, CAB_HALF, CAB_WINDOWS, CASING, SMOKE, engineBody } from "./cnJsEngine.ts";
import { END, JS_ENGINE, JS_NUMBER, JS_PALETTE, JS_WHEELS, LEAD, OUT, RB, TRAIL, engineTruck, jsGear } from "./cnJsParts.ts";
import { tenderLodSpec, tenderSpec } from "./cnJsTender.ts";

export { JS_NUMBER } from "./cnJsParts.ts";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const JS_WORLD: { base: WorldSteam } = {
  base: { top: 4.75, coupler: "knuckle", half: 1.55, title: "CR JS", lead: 1, coupled: 4, trail: 1, leadD: 0.84, coupledD: 1.37, trailD: 1.12, boilerR: 0.96, deflectors: "none", domes: 0, palette: { paint: "#28292c", wheel: "#b3222a", frame: "#191a1c", smokebox: "#303136" }, tender: { length: 9.37, axles: 4, d: 1.0 }, number: `JS ${JS_NUMBER}` },
};

/** The kit's cab shell; the engine as drawn sets its own panes in their frames. */
const cabShell = (drawn: boolean): NonNullable<LocoSpec["cab"]> => ({
  x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: CAB.eaves,
  windows: drawn ? [] : CAB_WINDOWS.map(([x0, x1, y0, y1]) => ({ x0, x1, y0, y1 })),
});

function engine(): LocoSpec {
  return {
    title: "CR JS",
    palette: JS_PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 0.7, x1: 9.9, top: 1.42 },
    cab: cabShell(true),
    bogies: [{ x0: LEAD - 0.62, x1: LEAD + 0.62, y: 0.52 }, { x0: TRAIL - 0.75, x1: TRAIL + 0.75, y: 0.69 }],
    ownTruckFrames: true,
    drawOnTruckFrame: engineTruck,
    gear: jsGear(),
    extras: engineBody,
  };
}

/** The JS's engine or tender spec, by the `unit` parameter's value. */
export function jsSpec(unit: string): LocoSpec {
  return unit === "tender" ? tenderSpec() : engine();
}

/** The spec its distant model is drawn from: the firebox, the trough and the long casing as prisms. */
export function jsLodSpec(unit: string): LocoSpec {
  if (unit === "tender") return tenderLodSpec();
  const box = (top: number): Pt[] => [[CASING.half, CASING.foot], [CASING.half, top]];
  return {
    title: "CR JS",
    palette: JS_PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    boiler: { x0: SMOKE.x0, x1: CAB.x0, y: BOILER.y, r: BOILER.r, smokebox: SMOKE.x1 - SMOKE.x0 },
    runningBoard: { profile: [[0.5, 1.18], [0.85, 1.18], [1.95, RB], [CAB.x0 + 0.02, RB]], half: OUT - 0.04, valance: 0.08, valanceMat: "white" },
    frame: { x0: 0.6, x1: 10.9, top: 1.6 },
    cab: cabShell(false),
    prisms: [
      { name: "firebox", x0: 9.4, x1: CAB.x0, half: [[1.15, 1.1], [1.15, RB - 0.03]] },
      { name: "trough", x0: CASING.x0, x1: 3.5, half: box(CASING.top) },
      { name: "casing", x0: 3.5, x1: CASING.x1, half: box(CASING.cover) },
    ],
    gear: { wheels: JS_WHEELS, engines: [JS_ENGINE], cylinderZ: 1.12, reference: 3, wheelMaterial: "disc", driverMaterial: "wheel" },
  };
}
