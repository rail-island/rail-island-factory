// The Renfe 242F "Confederacion" (2'D2' h2, a 4-8-4 Northern), the ten oil-fired express engines La Maquinista
// Terrestre y Maritima built in 1955-56 for the Madrid - Hendaye line, as the preserved 242F 2009 looks today
// (Museo del Ferrocarril de Madrid), with its two-bogie oil tender, on the steam kit (steamLoco.ts). This module
// states the two LocoSpecs and the distant model's; es242fParts.ts draws what is the 242F's own and tells how it was
// measured (assets/renfe-242f/SOURCES.md).
//
// Published: 1,900 mm drivers, 640 x 710 mm cylinders, 142.5 t engine and 70.2 t tender, 2,700 hp. The published
// wheelbases (5.55 m rigid, 13.20 m engine) cannot belong to 1.9 m drivers in the photographs' proportions; the
// axles here are the photographs' (drivers 2.08 m apart).
//
// Every length is in metres from the vehicle's own front buffer heads, y up from the rail top.

import type { MaterialSpec } from "./meshBuilder.ts";
import { BR, BY, CAB, CAB_HALF, CYL, DEF, DROP, HALF, RB, SMOKEBOX, TANK, TANK_CURVE, cylinder, engineBody, tenderBody, tenderTruck, trailingFrame } from "./es242fParts.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { WorldSteam } from "./steamWorld.ts";
import { mirrored } from "./steamParts.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

/** The green of 2009, the black works, the red edges and beam. */
const GREEN = "#37a066";
const BLACK = "#202124";
const RED = "#d02a2a";

const PALETTE: Record<string, MaterialSpec> = {
  paint: mat(GREEN, 0.35),
  wheel: mat("#26282b", 0.55),
  frame: mat(BLACK, 0.7),
  black: mat("#1d1e21", 0.7),
  red: mat(RED, 0.5),
  redDark: mat("#7a2320", 0.6),
  beam: mat(RED, 0.5),
  rivet: mat("#a32124", 0.5),
  smokebox: mat("#25272b", 0.5),
  // the graphite-grey domed door and the paler ring round it
  door: { color: "#5c6168", metallic: 0.45, roughness: 0.32 },
  ring: { color: "#70757c", metallic: 0.4, roughness: 0.45 },
  casing: mat("#2b2f34", 0.5),
  seamDark: mat("#15161a", 0.7),
  // the cylinder's front cover, black gone brown
  cover: { color: "#463f39", metallic: 0.25, roughness: 0.55 },
  cast: mat("#2a2b2e", 0.7),
  board: mat("#4a4a49", 0.8),
  roof: mat("#45484d", 0.7),
  lid: mat("#55585d", 0.75),
  // the chequer plate of the front
  deck: { color: "#5c6167", metallic: 0.3, roughness: 0.55 },
  // the tyres: dark worn steel
  tyre: { color: "#544c46", metallic: 0.3, roughness: 0.5 },
  rod: { color: "#7d7166", metallic: 0.35, roughness: 0.45 },
  rodPale: { color: "#c9cbc9", metallic: 0.15, roughness: 0.5 },
  steel: { color: "#716c66", metallic: 0.35, roughness: 0.5 },
  steelDark: { color: "#4b4d50", metallic: 0.3, roughness: 0.55 },
  bufferIron: { color: "#7b6f66", metallic: 0.3, roughness: 0.55 },
  iron: { color: "#5f564d", metallic: 0.3, roughness: 0.6 },
  pipe: { color: "#a9aeb0", metallic: 0.35, roughness: 0.4 },
  brass: { color: "#b38f4c", metallic: 0.6, roughness: 0.3 },
  brassDull: { color: "#94815a", metallic: 0.4, roughness: 0.5 },
  copper: { color: "#b98a5c", metallic: 0.4, roughness: 0.45 },
  hose: mat("#b9b3a2", 0.8),
  rim: mat("#d9d8d2", 0.4),
  trim: mat("#2f8a55", 0.4),
  frameMetal: { color: "#8d8063", metallic: 0.35, roughness: 0.5 },
  seam: mat("#2b8250", 0.5),
  yellow: mat("#e2c33c", 0.5),
  plate: mat("#c3302a", 0.45),
  plateText: { color: "#dcb95f", metallic: 0.5, roughness: 0.3 },
  numBox: mat("#d8d9d6", 0.5),
  numText: mat("#202126", 0.6),
};

export const RENFE242F_NUMBER = "242F 2009";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const RENFE242F_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "Renfe 242F", lead: 2, coupled: 4, trail: 2, leadD: 0.92, coupledD: 1.9, trailD: 1.0, boilerR: 0.98, deflectors: "wagner", domes: 1, palette: { paint: GREEN, wheel: BLACK, frame: BLACK, smokebox: "#25272b" }, tender: { length: 9.5, axles: 4, d: 0.95 }, number: RENFE242F_NUMBER },
};

// --- the engine: 17.48 m over its buffer heads ---

const LEAD = [1.95, 4.27];
const COUPLED = [6.0, 8.08, 10.16, 12.24];
const TRAIL = [14.55, 15.99];
/** The engine's rear end; the tender's front meets it. */
const END = 17.48;

function engine(): LocoSpec {
  return {
    title: "Renfe 242F",
    palette: PALETTE,
    heads: [0, END],
    beams: { y0: 0.72, y1: DROP.footY, length: [0.62, 0.3], half: HALF, rear: false },
    frame: { x0: 0.8, x1: CAB[2], top: DROP.footY - 0.04 },
    bogies: [
      // the leading bogie's frame lies between its wheels
      { x0: LEAD[0]! - 0.35, x1: LEAD[1]! + 0.35, y: 0.5, z: [0.38, 0.48] },
      { x0: TRAIL[0]! - 0.5, x1: TRAIL[1]! + 0.55, y: 0.6, z: [0.38, 0.48] },
    ],
    drawOnTruckFrame: (t, f) => { if (f.x0 > 10) trailingFrame(t, TRAIL); },
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.92, spokes: 10 })),
        ...COUPLED.map((x) => ({ x, d: 1.9, spokes: 18 })),
        ...TRAIL.map((x) => ({ x, d: 1.0, spokes: 0 })),
      ],
      // two outside cylinders between the bogie's axles; the main rods drive the second coupled axle, whose crank
      // stands low behind the axle as in the photographs
      engines: [{
        coupled: [2, 3, 4, 5], main: 3, cylinder: { x0: CYL.x0, x1: CYL.x1, y: CYL.y, r: CYL.r }, crank: 0.355, phase: -2.24, valveGear: true,
        trunnion: { x: 5.98, y: 1.5 }, valve: { x: 3.98, y: 1.56 },
      }],
      cylinderZ: CYL.z, reference: 3, wheelMaterial: "wheel", couplingMat: "red", mainMat: "red",
      ownCylinders: true, cylinderDressing: cylinder, outerFacesOnly: true, hubCap: "red", hubCapShare: 0.66, leanWheels: true,
    },
    extras: engineBody,
  };
}

// --- the tender: 9.5 m, two bogies ---

const T_AXLES = [0.9, 2.75, 5.4, 7.38];
const T_END = 9.5;

function tender(): LocoSpec {
  return {
    title: "Renfe 242F tender",
    // its rear beam is black, only its edges are red
    palette: { ...PALETTE, beam: mat("#1d1e21", 0.7) },
    heads: [0, T_END],
    beams: { y0: 0.72, y1: DROP.footY, length: [0.3, 0.62], half: 1.44, front: false },
    frame: { x0: 0.55, x1: 8.7, top: 1.3 },
    bogies: [
      { x0: T_AXLES[0]! - 0.4, x1: T_AXLES[1]! + 0.4, y: 0.68, z: [0.38, 0.48] },
      { x0: T_AXLES[2]! - 0.4, x1: T_AXLES[3]! + 0.4, y: 0.68, z: [0.38, 0.48] },
    ],
    drawOnTruckFrame: (t, f) => tenderTruck(t, f.x0 < 4 ? T_AXLES.slice(0, 2) : T_AXLES.slice(2)),
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 0.95, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: tenderBody,
  };
}

/** The 242F's engine or tender spec, by the `unit` parameter's value. */
export function renfe242fSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/**
 * The distant model's spec: the boiler, chimney, cab, deflectors, red-edged footplate and the tender's tank
 * as the kit's own shapes (the LOD adapter reads the spec, not the extras).
 */
export function renfe242fLodSpec(unit: string): LocoSpec {
  const s = renfe242fSpec(unit);
  if (unit === "tender") {
    const { x0, x1, foot, top, low, half } = TANK;
    const side = TANK.side;
    return { ...s, volumes: [{
      name: "tank", sec: mirrored([[half, foot - 0.08], [half, side], [half - 0.26, top], [0, top]]),
      plan: [[x0 - 0.9, half], [x1, half]],
      top: [[x0 - 0.9, 2.86], [x0, top], [TANK_CURVE[0]![0], top], [TANK_CURVE[3]![0], low], [x1, low]],
      bands: [[foot - 0.08, side, "paint"], [side, top, "roof"]],
    }] };
  }
  return {
    ...s,
    boiler: { x0: SMOKEBOX[0] - 0.25, x1: CAB[1], y: BY, r: BR, smokebox: SMOKEBOX[1] - SMOKEBOX[0] + 0.25 },
    chimney: { x: 3.2, top: 4.46, r: 0.45 },
    runningBoard: { profile: [[0.62, DROP.footY], [DROP.footX, DROP.footY], [DROP.x, RB], [CAB[1], RB]], half: HALF, valance: 0.06, mat: "deck", valanceMat: "red" },
    cab: { x0: CAB[1] - 0.15, x1: CAB[2] + 0.3, half: CAB_HALF, roofY: 3.66, windows: [{ x0: 15.55, x1: 16.1, y0: 3.0, y1: 3.52 }, { x0: 16.3, x1: 16.85, y0: 3.0, y1: 3.52 }] },
    deflectors: { outlines: [[[DEF.x0, DEF.y0 + 0.15], [DEF.x0 + 0.15, DEF.y0], [DEF.x1, DEF.y0], [DEF.x1, DEF.y1], [DEF.x0, DEF.y1]]], z: (DEF.z + DEF.zTop) / 2 },
  };
}
