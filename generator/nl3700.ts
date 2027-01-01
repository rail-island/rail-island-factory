// The NS 3700 "Jumbo" (SS 700, 2'C h4), the Dutch State Railways' four-cylinder
// express engine of 1910-1928, as the preserved 3737 (Werkspoor 1911, SS 731)
// stands in the Spoorwegmuseum with its three-axle tender, drawn on the steam kit
// (steamLoco.ts): the engine in nl3700Engine.ts, the tender in nl3700Tender.ts,
// what they share in nl3700Kit.ts. Measured on photographs of 3737 and its sisters
// (assets/ns-3700/SOURCES.md) and matched to the published figures: 18,480 mm over
// the buffers of engine and tender, drivers 1,850 mm, bogie wheels 915 mm, tender
// wheels 1,220 mm, height 4,520 mm, cylinders 400 x 660 mm.
// See docs/models/netherlands-trains.md.

import type { LocoSpec } from "./steamLoco.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { END, engineLodSpec, engineSpec } from "./nl3700Engine.ts";
import { BLACK, GREEN, NUMBER } from "./nl3700Kit.ts";
import { T_LENGTH, tenderLodSpec, tenderSpec } from "./nl3700Tender.ts";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const NS3700_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "NS 3700", lead: 2, coupled: 3, trail: 0, leadD: 0.915, coupledD: 1.85, trailD: 0, boilerR: 0.84, deflectors: "none", domes: 1, belpaire: true, palette: { paint: GREEN, wheel: BLACK, frame: BLACK, smokebox: "#19191b" }, tender: { length: T_LENGTH, axles: 3, d: 1.22 }, number: NUMBER },
};

/** The length over the buffers of engine and tender together, metres. */
export const NS3700_LENGTH = END + T_LENGTH;

/** The 3700's engine or tender spec, by the `unit` parameter's value. */
export function ns3700Spec(unit: string): LocoSpec {
  return unit === "tender" ? tenderSpec() : engineSpec();
}

/** The spec its distant model is drawn from. */
export function ns3700LodSpec(unit: string): LocoSpec {
  return unit === "tender" ? tenderLodSpec() : engineLodSpec();
}
