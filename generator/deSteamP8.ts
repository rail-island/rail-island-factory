// The Prussian P 8 (2'C h2), DR class 38.10-40, with its Prussian 2'2' T 21.5 tender, as its two preserved engines
// look: 2455 Posen in KPEV green (two round domes, a drum and a pump on the right running board only, oil lanterns,
// no deflectors) and 38 2267 of the DGEG in DR black (one steam dome, drums on both sides, large Wagner plates, brass
// boiler bands, planks round the coal). This module states the LocoSpecs, the liveries and the distant model;
// deSteamP8Parts.ts draws what is the P 8's own and tells how it was measured (assets/kpev-p8/SOURCES.md).
// Published: 18,585 mm over buffers, 15,565 mm wheelbase, drivers 1,750 mm, cylinders 575 x 630 mm, chimney 4,550 mm.
// See docs/models/world-steam.md.
//
// Every length is in metres along the locomotive from its front buffer heads
// (the tender: from its own front buffer heads), y up from the rail top.

import type { MaterialSpec } from "./meshBuilder.ts";
import { BOARDS, BR, BY, CAB, CAB_HALF, COUPLED, CYL, DECK, END, HALF, LEAD, PLANKS, PLATE, RB, SMOKEBOX, TANK, T_AXLES, T_END, WEDGE, crosshead, cylinder, engineBody, leadingTruck, tenderBody, tenderTruck } from "./deSteamP8Parts.ts";
import type { LocoSpec } from "./steamLoco.ts";
import type { WorldSteam } from "./steamWorld.ts";

const mat = (hex: string, r: number): MaterialSpec => ({ color: hex, roughness: r });

/** The livery keys (stored in saved maps): Prussian green, DR black. */
export type P8Livery = "kpev" | "drBlack";

/** The colours of each livery: upper works, frames/wheels/beams, smokebox, roof. */
const COLOURS: Record<P8Livery, { paint: string; red: string; smokebox: string; roof: string; plate: string; plateText: MaterialSpec }> = {
  // 2455 Posen: a dark olive green, red-brown frames and wheels, brass figures on black plates
  kpev: { paint: "#3f4839", red: "#8a3d30", smokebox: "#242628", roof: "#3a3d3e", plate: "#17181a", plateText: { color: "#c9a447", metallic: 0.45, roughness: 0.35 } },
  // 38 2267: black, the DR's bright red frames and wheels, gilt figures on black plates
  drBlack: { paint: "#25272a", red: "#b3221f", smokebox: "#212326", roof: "#2d2f32", plate: "#17181a", plateText: { color: "#d0b670", metallic: 0.4, roughness: 0.4 } },
};

function palette(l: P8Livery): Record<string, MaterialSpec> {
  const c = COLOURS[l];
  const dr = l === "drBlack";
  return {
    paint: mat(c.paint, 0.45),
    cabPaint: mat(c.paint, 0.5),
    tank: mat(c.paint, 0.5),
    board: mat(dr ? "#2a2c2f" : "#393f35", 0.55),
    drum: mat(dr ? c.paint : "#474f3f", 0.35),
    cylinder: { color: dr ? "#2b2d30" : "#4a5648", metallic: 0.1, roughness: 0.42 },
    chest: { color: "#26282b", metallic: 0.1, roughness: 0.45 },
    cover: { color: "#2a2b2d", metallic: 0.25, roughness: 0.5 },
    wheel: mat(c.red, 0.6),
    frame: mat(dr ? "#551c1b" : "#40251f", 0.75),
    frameDark: mat(dr ? "#4a1b1a" : "#3a2520", 0.8),
    red: mat(c.red, 0.6),
    redLight: mat(dr ? "#d8443f" : "#a85a4b", 0.5),
    beam: mat(c.red, 0.6),
    smokebox: { color: c.smokebox, metallic: 0.15, roughness: 0.5 },
    door: { color: dr ? "#2d3034" : "#313436", metallic: 0.25, roughness: 0.4 },
    rivet: mat(dr ? "#4a4d51" : "#626a5c", 0.5),
    bolt: mat(dr ? "#50535a" : "#54595a", 0.45),
    doorRim: { color: dr ? "#3a3d42" : "#3d4144", metallic: 0.3, roughness: 0.4 },
    seam: mat(dr ? "#1b1c1e" : "#2f352b", 0.6),
    band: { color: "#b8953f", metallic: 0.5, roughness: 0.35 },
    black: mat("#1c1d1f", 0.65),
    deck: { color: "#3c3e40", metallic: 0.2, roughness: 0.65 },
    roof: mat(c.roof, 0.7),
    plate: mat(c.plate, 0.5),
    plateText: c.plateText,
    yellow: mat("#d9b53a", 0.5),
    coal: { color: "#2b2c2e", metallic: 0.15, roughness: 0.6 },
    coalLump: { color: "#46474b", metallic: 0.2, roughness: 0.45 },
    plank: mat("#3f3c38", 0.85),
    wood: mat("#80593a", 0.7),
    steel: { color: "#55585c", metallic: 0.3, roughness: 0.5 },
    bufferHead: { color: "#4e5155", metallic: 0.3, roughness: 0.45 },
    rail: { color: "#55585c", metallic: 0.35, roughness: 0.4 },
    lagging: mat(dr ? "#33363a" : "#464c41", 0.55),
    // the deflectors' sheet a little glossier than the smokebox behind them
    sheet: mat(dr ? "#33363a" : c.paint, 0.35),
    // the tyres' faces painted with the wheels, only their treads steel
    tyre: mat(dr ? "#8c201e" : "#6e332a", 0.6),
    tread: { color: "#57575a", metallic: 0.4, roughness: 0.45 },
    lampTail: { color: "#f1efe6", roughness: 0.2, lamp: { role: "tail" } },
    rod: { color: "#8b8d8d", metallic: 0.35, roughness: 0.4 },
    lampBody: mat("#1f2123", 0.45),
    rim: { color: "#a3a49e", metallic: 0.35, roughness: 0.35 },
    cabTrim: mat(dr ? "#3f4246" : "#555c4e", 0.5),
    // the cab's open entrance, seen into the dark cab
    opening: mat("#0c0c0d", 0.9),
  };
}

const NUMBERS: Record<P8Livery, string> = { kpev: "2455 POSEN", drBlack: "38 2267" };

/** The design's entry in WORLD_STEAM (worldSteamLocos.ts): its title, the measures the table lists, and its liveries. */
export const P8_WORLD: { base: WorldSteam; liveries: Record<P8Livery, { title: string; palette: WorldSteam["palette"]; number: string }> } = {
  base: { top: 4.65, coupler: "buffers", half: 1.5, title: "Prussian P 8", lead: 2, coupled: 3, trail: 0, leadD: 1.0, coupledD: 1.75, trailD: 0, boilerR: 0.87, deflectors: "none", domes: 3, palette: { paint: COLOURS.kpev.paint, wheel: COLOURS.kpev.red, frame: COLOURS.kpev.red, smokebox: COLOURS.kpev.smokebox }, tender: { length: 7.435, axles: 4, d: 1.0 }, number: NUMBERS.kpev },
  liveries: {
    kpev: { title: "KPEV green", palette: { paint: COLOURS.kpev.paint, wheel: COLOURS.kpev.red, frame: COLOURS.kpev.red, smokebox: COLOURS.kpev.smokebox }, number: NUMBERS.kpev },
    drBlack: { title: "DR black", palette: { paint: COLOURS.drBlack.paint, wheel: COLOURS.drBlack.red, frame: COLOURS.drBlack.red, smokebox: COLOURS.drBlack.smokebox }, number: NUMBERS.drBlack },
  },
};

function engine(l: P8Livery): LocoSpec {
  const dr = l === "drBlack";
  return {
    title: "Prussian P 8",
    palette: palette(l),
    heads: [0, END],
    beams: { y0: 0.92, y1: 1.425, length: [0.6, 0.3], half: 1.24, rear: false },
    bogies: [{ x0: LEAD[0]! - 0.4, x1: LEAD[1]! + 0.4, y: 0.5, own: true }],
    drawOnTruckFrame: leadingTruck,
    gear: {
      wheels: [
        ...LEAD.map((x) => ({ x, d: 1.0, spokes: 10 })),
        ...COUPLED.map((x) => ({ x, d: 1.75, spokes: 16 })),
      ],
      // two cylinders 575 x 630 mm between the bogie's axles; the main rods drive the middle coupled axle
      engines: [{
        coupled: [2, 3, 4], main: 3, cylinder: { x0: CYL.x0, x1: CYL.x1, y: CYL.y, r: CYL.r }, crank: 0.315, phase: 0.3, valveGear: true,
        gap: 0.83, trunnion: { x: 5.5, y: 1.5, foot: 0.36 }, valve: { x: 3.5, y: CYL.valveY }, linkage: { armDrop: 0.3, leverTop: 0.12, die: 0.1 },
      }],
      cylinderZ: CYL.z, reference: 3, wheelMaterial: "wheel", couplingMat: dr ? "red" : "rod", mainMat: dr ? "red" : "rod", treadMat: "tread",
      ownCylinders: true, ownSlideBars: true, cylinderDressing: cylinder, crossheadParts: crosshead,
      outerFacesOnly: true, wheelBacks: true, leanWheels: true,
    },
    extras: (t) => engineBody(t, dr, NUMBERS[l]),
  };
}

function tender(l: P8Livery): LocoSpec {
  const dr = l === "drBlack";
  const truck = (a: number): { x0: number; x1: number; y: number; own: boolean } => ({ x0: T_AXLES[a]! - 0.4, x1: T_AXLES[a + 1]! + 0.4, y: 0.6, own: true });
  return {
    title: "Prussian P 8 tender",
    palette: palette(l),
    heads: [0, T_END],
    beams: { y0: 0.86, y1: 1.21, length: [0.3, 0.62], half: 1.43, front: false },
    bogies: [truck(0), truck(2)],
    drawOnTruckFrame: (t, f) => tenderTruck(t, f.x0 < 3 ? T_AXLES.slice(0, 2) : T_AXLES.slice(2)),
    gear: { wheels: T_AXLES.map((x) => ({ x, d: 1.0, spokes: 10 })), engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel", treadMat: "tread", outerFacesOnly: true, wheelBacks: true },
    extras: (t) => tenderBody(t, dr, dr ? NUMBERS.drBlack : "2455"),
  };
}

/** The P 8's engine or tender spec, by the `unit` and `livery` parameters' values. */
export function p8Spec(unit: string, livery: string): LocoSpec {
  const l: P8Livery = livery === "drBlack" ? "drBlack" : "kpev";
  return unit === "tender" ? tender(l) : engine(l);
}

/** The spec its distant model is drawn from (the LOD adapter reads the spec, not the extras): the kit's own shapes. */
export function p8LodSpec(unit: string, livery: string): LocoSpec {
  const s = p8Spec(unit, livery);
  const dr = livery === "drBlack";
  if (unit === "tender") {
    return { ...s, prisms: [
      { name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, TANK.foot], [TANK.half, TANK.rim]], mat: "tank" },
      { name: "coal boards", x0: BOARDS.x0, x1: BOARDS.x1, half: [[BOARDS.half, TANK.rim], [BOARDS.half, BOARDS.top]], mat: "board" },
      ...(dr ? [{ name: "planks", x0: PLANKS.x0, x1: PLANKS.x1, half: [[BOARDS.half, BOARDS.top], [BOARDS.half, PLANKS.top]] as Array<[number, number]>, mat: "plank" }] : []),
    ] };
  }
  const rear = { x: 5.87, top: 4.3, r: 0.5 };
  return {
    ...s,
    boiler: { x0: SMOKEBOX[0], x1: CAB[0], y: BY, r: BR, smokebox: SMOKEBOX[1] - SMOKEBOX[0] },
    chimney: { x: 1.98, top: 4.55, r: 0.25 },
    domes: dr ? [rear] : [{ x: 3.94, top: 4.3, r: 0.48 }, rear],
    runningBoard: { profile: [[0.56, DECK], [1.1, DECK], [1.35, RB], [CAB[1], RB]], half: HALF, valance: 0.1, valanceMat: "red" },
    cab: { x0: CAB[0] - WEDGE / 2, x1: CAB[1], half: [CAB_HALF[0]!, [1.45, 3.62], [0.8, 4.02], [0, 4.1]], roofY: 3.62, windows: [{ x0: 9.91, x1: 10.98, y0: 2.81, y1: 3.4 }] },
    ...(dr ? { deflectors: { outlines: [[[PLATE.x0, PLATE.front], [PLATE.x1, PLATE.foot], [PLATE.x1, PLATE.top], [PLATE.x0, PLATE.top]]] as Array<Array<[number, number]>>, z: PLATE.z - 0.02, lodMat: "sheet" } } : {}),
  };
}
