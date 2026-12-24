// The JNR class C62 (4-6-4, built 1948-49 on D52 boilers; Japan's largest express engine), drawn as C62 2, the
// "Swallow Angel" kept at the Kyoto Railway Museum: gloss black, white edges along the running boards, red fluted
// rods, brass plates and a stainless swallow on each smoke deflector. The engine and its 10-22 tender are two units.
// Drawn by its own modules on the steam kit (steamLoco.ts, steamGear.ts): jnrC62Parts.ts (measures, tools),
// jnrC62Front.ts, jnrC62Body.ts, jnrC62Motion.ts, jnrC62Tender.ts. See docs/models/jnr-locos.md.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { steamLocoLod } from "./lodSteam.ts";
import { drawC62Body } from "./jnrC62Body.ts";
import { drawC62Front } from "./jnrC62Front.ts";
import { c62Gear, c62TenderGear, c62TenderTruck, c62Truck } from "./jnrC62Motion.ts";
import { C62 } from "./jnrC62Parts.ts";
import { drawC62Tender } from "./jnrC62Tender.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });
const metal = (hex: string, metallic: number, r: number): MaterialSpec => ({ color: hex, metallic, roughness: r });

function palette(): Record<string, MaterialSpec> {
  return {
    paint: mat("#26272a", 0.38), smokebox: mat("#2b2c2f", 0.5), door: mat("#2f3034", 0.4), casing: mat("#2a2b2e", 0.32), sheet: mat("#303136", 0.42),
    band: mat("#3b3c40", 0.5), board: mat("#36373b", 0.8), tank: mat("#2c2d31", 0.45), clad: mat("#2c2d31", 0.4), seam: mat("#505257", 0.6),
    frame: mat("#191a1b", 0.85), beam: mat("#26272a", 0.6), cast: mat("#37383d", 0.65), castLight: mat("#4a4c52", 0.6), castGloss: mat("#323338", 0.35),
    pipe: mat("#4b4d53", 0.5), hose: mat("#19191a", 0.9), knuckle: mat("#414246", 0.7), shade: mat("#0f1011", 0.95), shadeSoft: mat("#222326", 0.9),
    wheel: mat("#3a3b3f", 0.6), wheelRim: mat("#424348", 0.55), wheelEdge: mat("#1f2022", 0.7), tyre: metal("#8b8e92", 0.3, 0.5), tread: metal("#4f5155", 0.3, 0.55), hubSteel: metal("#9b9a94", 0.35, 0.5),
    rod: metal("#94969a", 0.4, 0.4), rodRed: mat("#97271e", 0.5), rodWorn: metal("#94877a", 0.3, 0.55), steelDark: metal("#66696d", 0.35, 0.5),
    lining: mat("#eceae4", 0.55), white: mat("#dddbd4", 0.6), handrail: metal("#5a5c61", 0.3, 0.5),
    brass: metal("#b8924a", 0.5, 0.35), brassDark: metal("#a07c3c", 0.45, 0.45), copper: metal("#96683f", 0.45, 0.45), stainless: metal("#d3d7da", 0.5, 0.3),
    plate: mat("#1b1c1e", 0.45), plateText: metal("#d2ab55", 0.45, 0.35), ashRed: mat("#7a3226", 0.75),
    lampBody: mat("#26272a", 0.4), lampRim: metal("#a9a290", 0.4, 0.4), lampHead: { color: "#cdd2cf", roughness: 0.2, lamp: { role: "head", lit: "#ffe6a8" } }, marker: { color: "#8f1a18", roughness: 0.3, lamp: { role: "tail", lit: "#ff2a1c" } },
    cabPaint: mat("#28292c", 0.45), cabInside: mat("#5f7a68", 0.7), cabFloor: mat("#4a4338", 0.9), cabBlack: mat("#232323", 0.7), seat: mat("#5b4636", 0.8),
    roof: mat("#303135", 0.7), coal: mat("#17181a", 0.95),
  };
}

/** The engine. The body is drawn by its own modules, the kit moves the gear and turns the trucks. */
export function c62Engine(): LocoSpec {
  return {
    title: "JNR C62",
    palette: palette(),
    heads: [0, C62.length],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.9, x1: 3.75, y: 0.55 }, { x0: 10.35, x1: 12.6, y: 0.58 }],
    ownTruckFrames: true,
    drawOnTruckFrame: c62Truck,
    gear: c62Gear(),
    extras: (t) => {
      drawC62Front(t);
      drawC62Body(t);
    },
  };
}

/** The tender. */
export function c62TenderSpec(): LocoSpec {
  return {
    title: "JNR C62 tender",
    palette: palette(),
    heads: [0, C62.tender],
    beams: { front: false, rear: false },
    bogies: [{ x0: 0.55, x1: 3.85, y: 0.55 }, { x0: 4.55, x1: 7.85, y: 0.55 }],
    ownTruckFrames: true,
    drawOnTruckFrame: c62TenderTruck,
    gear: c62TenderGear(),
    extras: drawC62Tender,
  };
}

/** The distant model's bodies: plain solids at the same places as the drawn ones. */
function farSpec(tender: boolean): LocoSpec {
  if (tender) {
    return {
      ...c62TenderSpec(),
      frame: { x0: 0.3, x1: 8.05, top: 1.24 },
      prisms: [
        { name: "tank", x0: 0.3, x1: 8.12, half: [[1.24, 1.24], [1.42, 1.4], [1.42, 2.84]], mat: "tank" },
        { name: "coal space", x0: 0.3, x1: 6.96, half: [[1.42, 2.84], [1.42, 3.16]], mat: "tank" },
      ],
      coal: { x0: 0.5, x1: 6.5, y: 3.1, half: 1.3, rise: 0.28 },
    };
  }
  const B = C62.boiler, CAB = C62.cab;
  return {
    ...c62Engine(),
    boiler: { x0: B.x0, x1: CAB.x0, y: B.y, r: B.r, smokebox: 2.4 },
    chimney: { x: 2.24, top: 3.98, r: 0.32 },
    domes: [{ x: 5.85, top: 3.95, r: 0.42, len: 3.24, mat: "casing" }],
    runningBoard: { profile: [[0.28, 1.2], [0.86, 1.2], [1.68, 2.28], [CAB.x0, 2.2]], half: C62.board.half, valance: 0.06, mat: "board", valanceMat: "lining" },
    frame: { x0: 0.5, x1: 12.9, top: 1.6 },
    cab: { x0: CAB.x0, x1: CAB.x1, half: [[1.45, 1.75], [1.45, 3.45], [0.9, 3.84], [0, 3.92]], roofY: 3.45, mat: "cabPaint", windows: [{ x0: CAB.x0 + 0.25, x1: CAB.x0 + 1.6, y0: 2.67, y1: 3.26 }] },
    deflectors: { outlines: [[[0.66, 1.2], [0.66, 3.06], [1.05, 3.5], [2.76, 3.54], [2.76, 2.28], [1.68, 2.28], [0.86, 1.2]]], z: C62.deflector, lodMat: "sheet" },
  };
}

/** The distant model of the engine or its tender. */
export const c62Far = (tender: boolean): MeshBuilder => steamLocoLod(farSpec(tender));
