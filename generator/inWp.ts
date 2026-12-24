// The Indian Railways WP class Pacific (2'C1' h2, 1947 - 1967) with its bogie tender, drawn from photographs of
// 7200 (the Baldwin prototype) and 7161 'Akbar' (Chittaranjan 1965) on the steam kit's moving gear (steamLoco.ts,
// steamGear.ts). Its parts have modules of their own: inWpParts.ts (measures, paints), inWpNose.ts (the front),
// inWpBody.ts (boiler, board, cab), inWpMotion.ts (cylinders, motion, wheels, trucks), inWpTender.ts.
// See docs/models/india-trains.md and assets/ir-wp/SOURCES.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { WP, WP_LIVERIES, wpPalette, type WpLivery } from "./inWpParts.ts";
import { front } from "./inWpNose.ts";
import { body } from "./inWpBody.ts";
import { motionExtras, truckFrame, wpGear } from "./inWpMotion.ts";
import { wpTender } from "./inWpTender.ts";
import { wpLod as drawWpLod } from "./inWpLod.ts";

function engine(l: WpLivery): LocoSpec {
  return {
    title: "IR WP",
    palette: wpPalette(l),
    heads: [0, WP.end],
    beams: { front: false, rear: false },
    frame: { x0: 0.8, x1: 13.25, top: 1.42 },
    bogies: [
      { x0: WP.lead[0]! - 0.75, x1: WP.lead[1]! + 0.75, y: 0.5 },
      { x0: WP.trail - 1.1, x1: WP.trail + 0.95, y: 0.6 },
    ],
    ownTruckFrames: true,
    drawOnTruckFrame: truckFrame,
    gear: wpGear(l),
    extras: (t) => {
      front(t, l);
      body(t, l);
      motionExtras(t, l);
    },
  };
}

/** The WP's engine or tender spec, by the `unit` and `livery` parameters' values. */
export function wpSpec(unit: string, livery: string): LocoSpec {
  const l = WP_LIVERIES[livery] ?? WP_LIVERIES.black!;
  return unit === "tender" ? wpTender(l) : engine(l);
}

/** The distant model of the engine or tender. */
export function wpLod(unit: string, livery: string): MeshBuilder {
  return drawWpLod(unit, WP_LIVERIES[livery] ?? WP_LIVERIES.black!);
}
