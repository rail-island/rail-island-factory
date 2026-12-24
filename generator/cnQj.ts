// The China Railways QJ (Qianjin, 1'E1' h2), the Datong-built heavy freight 2-10-2 with its six-axle
// tender: QJ 7161 as it stood at Yinchuan in China Railways' service livery (red front plate, beam and
// wheels, white tyres, edges and rails, everything else black). The engine's body is drawn in
// cnQjEngine.ts, its running gear and small parts in cnQjParts.ts, the tender in cnQjTender.ts; all on
// the steam kit (steamLoco.ts, steamGear.ts). See docs/models/world-steam.md and
// docs/models/china-locos.md, "The QJ's body".
//
// Lengths are metres along the locomotive from its front coupler face (the tender: from its own front
// head, where the engine's drawbar ends), y up from the rail top: 16.14 m the engine, 29.18 m with
// the tender.

import type { LocoSpec } from "./steamLoco.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { BOILER, CAB, CAB_HALF, CAB_WINDOWS, CASING, DEF, SMOKE, deflectorOutline, engineBody } from "./cnQjEngine.ts";
import { END, LEAD, OUT, QJ_ENGINE, QJ_NUMBER, QJ_PALETTE, QJ_WHEELS, RB, TRAIL, engineTruck, qjGear } from "./cnQjParts.ts";
import { tenderLodSpec, tenderSpec } from "./cnQjTender.ts";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const QJ_WORLD: { base: WorldSteam } = {
  base: { top: 4.79, coupler: "knuckle", half: 1.56, title: "CR QJ", lead: 1, coupled: 5, trail: 1, leadD: 0.92, coupledD: 1.5, trailD: 1.12, boilerR: 1.1, deflectors: "wagner", domes: 1, palette: { paint: "#26282b", wheel: "#a8231f", frame: "#1a1b1d", smokebox: "#222326" }, tender: { length: 13.04, axles: 6, d: 1.0 }, number: `QJ ${QJ_NUMBER}` },
};

/** The kit's cab shell; the engine as drawn sets its own panes in their frames. */
const cabShell = (drawn: boolean): NonNullable<LocoSpec["cab"]> => ({
  x0: CAB.x0, x1: CAB.x1, half: CAB_HALF, roofY: 3.84,
  windows: drawn ? [] : CAB_WINDOWS.map(([x0, x1, y0, y1]) => ({ x0, x1, y0, y1 })),
});

function engine(): LocoSpec {
  return {
    title: "CR QJ",
    palette: QJ_PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    chimney: { x: 2.93, top: 4.79, r: 0.3, base: 4.42 },
    frame: { x0: 0.74, x1: 12.4, top: 1.5 },
    cab: cabShell(true),
    bogies: [{ x0: LEAD - 0.66, x1: LEAD + 0.66, y: 0.57 }, { x0: TRAIL - 0.76, x1: TRAIL + 0.76, y: 0.69 }],
    ownTruckFrames: true,
    drawOnTruckFrame: engineTruck,
    gear: qjGear(),
    extras: engineBody,
  };
}

/** The QJ's engine or tender spec, by the `unit` parameter's value. */
export function qjSpec(unit: string): LocoSpec {
  return unit === "tender" ? tenderSpec() : engine();
}

/** The spec its distant model is drawn from: the deflectors as plates of their side outline, the top casing as a long dome. */
export function qjLodSpec(unit: string): LocoSpec {
  if (unit === "tender") return tenderLodSpec();
  return {
    title: "CR QJ",
    palette: QJ_PALETTE,
    heads: [0, END],
    beams: { front: false, rear: false },
    boiler: { x0: SMOKE.x0, x1: CAB.x0, y: BOILER.y, r: BOILER.r, smokebox: SMOKE.x1 - SMOKE.x0 },
    chimney: { x: 2.93, top: 4.79, r: 0.3 },
    domes: [{ x: (CASING.x0 + CASING.x1) / 2, top: CASING.top, r: CASING.half, len: CASING.x1 - CASING.x0 }],
    runningBoard: { profile: [[DEF.kink, RB], [CAB.x0 - 0.05, RB]], half: OUT - 0.04, valance: 0.07, valanceMat: "white" },
    frame: { x0: 0.65, x1: 12.0, top: 1.55 },
    cab: cabShell(false),
    deflectors: { outlines: [deflectorOutline()], z: OUT - DEF.t },
    gear: { wheels: QJ_WHEELS, engines: [QJ_ENGINE], cylinderZ: 1.12, reference: 3, wheelMaterial: "wheel" },
  };
}
