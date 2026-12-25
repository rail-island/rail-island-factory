// The RENFE 141F "Mikado" (1'D1' h2, 242 engines built 1953 - 1960 by North British, Babcock & Wilcox, MTM,
// Euskalduna and Macosa) as the preserved 141F 2413 looks (Museo del Ferrocarril de Madrid): black with red
// footplate edges, deflector beads, rods and counterweights, the oval double chimney, the long sand casing and the
// round dome, and the bogie tender that carries the cab's rear wall. This module states the two LocoSpecs and the
// distant model's; es141fParts.ts draws what is the 141F's own and tells how it was measured
// (assets/renfe-141f/SOURCES.md). See docs/models/spain-trains.md.
//
// Published: 1,560 mm drivers, 10.85 m engine wheelbase with 5.12 m coupled, 19.57 m with the tender, cylinders
// 570 x 710 mm, 103 t in service, 166.5 t with the tender; about 23.0 m over the buffers.
//
// Every length is in metres along the vehicle from its own front buffer heads, y up from the rail top.

import type { MaterialSpec } from "./meshBuilder.ts";
import { BR, BY, CAB, CAB_HALF, COUPLED, CYL, DECK, DEF, HALF, RB, SHROUD, SLOPE, SMOKEBOX, TANK, crosshead, cylinder, engineBody, tenderBody, tenderTruck, trailingTruck } from "./es141fParts.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { Pt } from "./steamParts.ts";
import type { WorldSteam } from "./steamWorld.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

const BLACK = "#27292d";
const RED = "#c4262b";

const PALETTE: Record<string, MaterialSpec> = {
  paint: mat(BLACK, 0.4),
  casing: mat("#2b2d30", 0.45),
  // the deflectors' sheets and the cylinder lagging catch the light
  sheet: { color: "#34383d", metallic: 0.15, roughness: 0.42 },
  cylinder: { color: "#403e3a", metallic: 0.25, roughness: 0.42 },
  black: mat("#1c1d1f", 0.6),
  frame: mat("#1e1f21", 0.7),
  cast: mat("#2c2d2f", 0.65),
  girder: { color: "#3c3e40", metallic: 0.2, roughness: 0.55 },
  wheel: mat("#232427", 0.6),
  smokebox: { color: "#2a2c30", metallic: 0.2, roughness: 0.42 },
  door: { color: "#2d3035", metallic: 0.3, roughness: 0.34 },
  ring: { color: "#35383c", metallic: 0.25, roughness: 0.5 },
  cover: { color: "#232426", metallic: 0.2, roughness: 0.5 },
  seam: mat("#3a3c40", 0.55),
  board: mat("#46474a", 0.8),
  deck: { color: "#47494a", metallic: 0.25, roughness: 0.6 },
  roof: mat("#33363a", 0.55),
  lid: mat("#34373b", 0.55),
  opening: mat("#0c0c0d", 0.9),
  tyre: { color: "#4b4843", metallic: 0.3, roughness: 0.5 },
  rod: { color: "#66615a", metallic: 0.35, roughness: 0.45 },
  rodPale: { color: "#a5a7a6", metallic: 0.25, roughness: 0.45 },
  steel: { color: "#625e57", metallic: 0.35, roughness: 0.45 },
  steelDark: { color: "#47494c", metallic: 0.3, roughness: 0.5 },
  iron: { color: "#4d4b47", metallic: 0.3, roughness: 0.6 },
  pipe: { color: "#6d7073", metallic: 0.3, roughness: 0.45 },
  brass: { color: "#c39c50", metallic: 0.55, roughness: 0.35 },
  brassDull: { color: "#94815a", metallic: 0.4, roughness: 0.5 },
  rim: { color: "#8c8a83", metallic: 0.35, roughness: 0.4 },
  trim: mat("#4a4d51", 0.5),
  grey: mat("#9b9d9d", 0.6),
  yellow: mat("#d9b53a", 0.5),
  red: mat(RED, 0.5),
  beam: mat(RED, 0.5),
  rivet: mat("#d8464a", 0.5),
  plate: mat("#b3282b", 0.5),
  plateText: { color: "#dcb95f", metallic: 0.5, roughness: 0.3 },
};

export const RENFE141F_NUMBER = "141F 2413";

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title and the measures the table lists. */
export const RENFE141F_WORLD: { base: WorldSteam } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "Renfe 141F Mikado", lead: 1, coupled: 4, trail: 1, leadD: 0.95, coupledD: 1.56, trailD: 1.0, boilerR: BR, deflectors: "wagner", domes: 1, palette: { paint: BLACK, wheel: "#232427", frame: "#1e1f21", smokebox: "#2a2c30" }, tender: { length: 8.96, axles: 4, d: 0.95 }, number: RENFE141F_NUMBER },
};

// --- the engine: 14.1 m from the front buffer heads to the drawbar ---

/** The pony and the trailing axle, 10.85 m apart. */
const LEAD = 1.75;
const TRAIL = 12.6;
const END = 14.1;

function engine(): LocoSpec {
  return {
    title: "Renfe 141F Mikado",
    palette: PALETTE,
    heads: [0, END],
    beams: { y0: 0.65, y1: DECK - 0.042, length: [0.62, 0.3], half: HALF, rear: false },
    frame: { x0: 2.2, x1: 10.95, top: 1.56 },
    bogies: [
      // the pony truck's frame lies between its wheels, the trailing truck's outside them
      { x0: LEAD - 0.4, x1: LEAD + 0.55, y: 0.5, z: [0.38, 0.48] },
      { x0: TRAIL - 0.7, x1: TRAIL + 0.7, y: 0.6, z: [0.38, 0.48] },
    ],
    drawOnTruckFrame: (t, f) => { if (f.x0 > 8) trailingTruck(t, TRAIL); },
    gear: {
      wheels: [
        { x: LEAD, d: 0.95, spokes: 0 },
        ...COUPLED.map((x) => ({ x, d: 1.56, spokes: 16 })),
        { x: TRAIL, d: 1.0, spokes: 0 },
      ],
      // two outside cylinders behind the pony; the main rods drive the third coupled axle
      engines: [{
        coupled: [1, 2, 3, 4], main: 3, cylinder: { x0: CYL.x0, x1: CYL.x1, y: CYL.y, r: CYL.r }, crank: 0.355, phase: 2.2, valveGear: true,
        gap: 0.45, trunnion: { x: 5.85, y: 1.55, foot: 0.68 }, valve: { x: 4.36, y: CYL.valveY }, linkage: { armDrop: 0.32, leverTop: 0.13, die: 0.1 },
      }],
      cylinderZ: CYL.z, reference: 3, wheelMaterial: "wheel", couplingMat: "rod", mainMat: "red", eccentricMat: "red",
      counterweight: { mat: "red", hollow: 0.05 }, rodHalf: { coupling: 0.065, main: [0.07, 0.1] },
      ownCylinders: true, ownSlideBars: true, cylinderDressing: cylinder, crossheadParts: crosshead,
      outerFacesOnly: true, wheelBacks: true, leanWheels: true,
    },
    extras: engineBody,
  };
}

// --- the bogie tender: 8.96 m over its heads, its axles 6 m apart outside ---

const T_AXLES = [1.5, 3.15, 5.57, 7.22];
const T_END = 8.96;

function tender(): LocoSpec {
  return {
    title: "Renfe 141F Mikado tender",
    // its rear beam is black, only its edges are red
    palette: { ...PALETTE, beam: mat("#1c1d1f", 0.6) },
    heads: [0, T_END],
    beams: { y0: 0.82, y1: 1.45, length: [0.3, 0.6], half: 1.44, front: false },
    frame: { x0: 1.0, x1: 7.75, top: 1.2 },
    bogies: [
      { x0: T_AXLES[0]! - 0.42, x1: T_AXLES[1]! + 0.42, y: 0.6, z: [0.38, 0.48] },
      { x0: T_AXLES[2]! - 0.42, x1: T_AXLES[3]! + 0.42, y: 0.6, z: [0.38, 0.48] },
    ],
    drawOnTruckFrame: (t, f) => tenderTruck(t, f.x0 < 4 ? T_AXLES.slice(0, 2) : T_AXLES.slice(2)),
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 0.95, spokes: 0 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel" },
    extras: tenderBody,
  };
}

/** The 141F's engine or tender spec, by the `unit` parameter's value. */
export function renfe141fSpec(unit: string): LocoSpec {
  return unit === "tender" ? tender() : engine();
}

/**
 * The distant model's spec: the boiler, chimney, dome casing, cab, deflectors, red-edged board and the tender's tank as
 * the kit's own shapes (the LOD adapter reads the spec, not the extras).
 */
export function renfe141fLodSpec(unit: string): LocoSpec {
  const s = renfe141fSpec(unit);
  if (unit === "tender") {
    const { x0, x1, edge, side, lid, cut, lowX, low, half } = TANK;
    const tank: Pt[] = [[half - 0.4, 1.18], [half, edge - 0.1], [half, low]];
    const bunker: Pt[] = [[half, low], [half, side], [1.2, lid]];
    return { ...s, prisms: [
      { name: "tank", x0, x1, half: tank },
      { name: "bunker", x0, x1: (cut + lowX) / 2, half: bunker },
      { name: "cab rear wall", x0: SHROUD.x0, x1: SHROUD.x1, half: [[1.47, 1.94], [1.47, 3.75], [0.8, 4.35]], mat: "roof" },
      { name: "red edge", x0: x0 + 0.02, x1: x1 + 0.02, half: [[half + 0.01, edge - 0.09], [half + 0.01, edge]], mat: "red" },
    ] };
  }
  return {
    ...s,
    boiler: { x0: SMOKEBOX[0] - 0.2, x1: CAB[0], y: BY, r: BR, smokebox: SMOKEBOX[1] - SMOKEBOX[0] + 0.2 },
    chimney: { x: 2.93, top: 4.52, r: 0.36 },
    domes: [{ x: 5.5, top: 4.38, r: 0.46, len: 1.9 }],
    cab: { x0: CAB[0], x1: CAB[1], half: [CAB_HALF[0]!, [1.47, 3.85], [0.8, 4.36]], roofY: 3.85, windows: [{ x0: 12.66, x1: 13.34, y0: 3.0, y1: 3.69 }, { x0: 13.46, x1: 14.18, y0: 3.0, y1: 3.69 }] },
    runningBoard: { profile: [[SLOPE[0], DECK], [SLOPE[1], RB], [CAB[0], RB]], half: HALF, valance: 0.1, valanceMat: "red" },
    deflectors: { outlines: [
      [[DEF.x0, DECK], [SLOPE[1], RB], [SLOPE[1], DEF.top], [DEF.cutX, DEF.top], [DEF.x0, DEF.cut]],
      [[SLOPE[1], RB], [DEF.x1, RB], [DEF.x1, DEF.top], [SLOPE[1], DEF.top]],
    ], z: DEF.z - DEF.t },
  };
}
