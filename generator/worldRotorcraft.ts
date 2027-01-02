// The world rotorcraft and the airship (docs/models/world-aircraft.md): four
// helicopters, each drawn by its own module from a record of the rotor kit
// (rotorKit.ts), their main and tail rotors turning on the `time` clip "rotor", and
// the Zeppelin NT, each at its real size from the photographs and the published
// figures in assets/<references>/. The ids are stored in the game's saved maps:
// never rename one.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { airship, airshipLod, type AirshipSpec, type RotorSpec } from "./rotorKit.ts";
import { jetRanger, jetRangerLod } from "./bell206.ts";
import { h145, h145Lod } from "./h145.ts";
import { mi8, mi8Lod } from "./mi8.ts";
import { s92, s92Lod } from "./s92.ts";
import { colourSchemes, COLOURS, schemes } from "./airlineSchemes.ts";
import { air, aircraftDesigns, heli, chosen, liveries, type WorldAircraft } from "./worldAircraft.ts";

const S92 = /* @__PURE__ */ liveries(schemes("offshore", "rescue"));
// drawn by its own module (s92.ts); this record gives it the rotors, the scheme and the fleet's figures
export const sikorskyS92Spec = (p?: ParamValues): RotorSpec => ({
  length: 17.1, height: 4.95, width: 2.26, depth: 2.46, keel: 0.64, noseLen: 2.2, podLen: 12.4,
  boom: { r0: 0.54, r1: 0.34, y: 2.15 },
  main: { d: 6.1, r: 8.58, blades: 4, chord: 0.53, dir: 1 },
  tail: { kind: "rotor", r: 1.68, blades: 4, side: 1 },
  fin: { root: 1.16, tip: 0.88, top: 4.27, sweep: 39 }, stab: { span: 3.3, chord: 1.1, d: 14.55, y: 2.05 },
  deck: { d0: 2.7, d1: 11.0, hw: 0.7, h: 0.58 },
  sponsons: { d0: 4.42, d1: 10.23, hw: 1.95, y: 1.25, r: 0.52 },
  gear: { kind: "wheels", retract: true, nose: { d: 2.28, r: 0.27, twin: true }, mains: { d: 8.48, z: 1.59, r: 0.285, twin: true } },
  windows: [{ from: 4.14, to: 8.73, pitch: 0.77, y: 0.59, w: 0.21, h: 0.25 }], doors: [[3.75, 4.55], [8.35, 9.13]],
  ...chosen(S92, p),
});

const H145 = /* @__PURE__ */ liveries(schemes("airAmbulance", "police"));
// drawn by its own module (h145.ts); this record gives it the rotors, the scheme and the fleet's figures
export const airbusH145Spec = (p?: ParamValues): RotorSpec => ({
  length: 11.69, height: 3.7, width: 1.73, depth: 1.98, keel: 0.44, noseLen: 1.42, podLen: 6.24,
  boom: { r0: 0.255, r1: 0.19, y: 1.83 },
  main: { d: 3.77, r: 5.4, blades: 5, chord: 0.32, dir: 1 },
  tail: { kind: "fenestron", r: 0.575, blades: 10, side: 1 },
  fin: { root: 1.28, tip: 1.02, top: 3.63, sweep: 37 }, stab: { span: 2.73, chord: 0.4, d: 8.79, y: 1.8 },
  deck: { d0: 1.44, d1: 6.36, hw: 0.74, h: 0.48, intakes: true },
  gear: { kind: "skids", track: 2.3, d0: 1.36, d1: 4.76 },
  windows: [{ from: 2.56, to: 4.48, pitch: 0.96, y: 0.67, w: 0.4, h: 0.28 }], doors: [[1.02, 1.97], [1.98, 3.18]],
  ...chosen(H145, p),
});

const MI8 = /* @__PURE__ */ liveries(schemes("aeroflot", "utair"));
// drawn by its own module (mi8.ts); this record gives it the rotors, the scheme and the fleet's figures
export const milMi8Spec = (p?: ParamValues): RotorSpec => ({
  length: 18.17, height: 4.73, width: 2.5, depth: 2.38, keel: 0.55, noseLen: 1.7, podLen: 10.12,
  boom: { r0: 0.47, r1: 0.25, y: 2.4 },
  main: { d: 5.5, r: 10.65, blades: 5, chord: 0.52, dir: -1 },
  tail: { kind: "rotor", r: 1.95, blades: 3, side: 1 },
  fin: { root: 1.2, tip: 0.3, top: 3.8, sweep: 45 }, stab: { span: 3.7, chord: 0.9, d: 14.95, y: 2.5 },
  deck: { d0: 1.97, d1: 7.8, hw: 0.88, h: 0.98, intakes: true },
  sponsons: { d0: 3.7, d1: 7.0, hw: 1.27, y: 1.08, r: 0.31 },
  gear: { kind: "wheels", retract: false, nose: { d: 2.29, r: 0.2975, twin: true }, mains: { d: 6.55, z: 2.25, r: 0.4325 } },
  windows: [{ from: 3.3, to: 6.9, pitch: 0.9, y: 0.5, w: 0.2, h: 0.2 }], doors: [[2.12, 3.02]],
  ...chosen(MI8, p),
});

const B206 = /* @__PURE__ */ liveries(colourSchemes(...COLOURS), "colour", "Colour");
// drawn by its own module (bell206.ts); this record gives it the rotors, the scheme and the fleet's figures
export const bell206Spec = (p?: ParamValues): RotorSpec => ({
  length: 9.5, height: 3.27, width: 1.34, depth: 1.4, keel: 0.52, noseLen: 1.55, podLen: 5.45,
  boom: { r0: 0.2, r1: 0.12, y: 2.0 },
  main: { d: 2.8, r: 5.08, blades: 2, chord: 0.33, dir: 1 },
  tail: { kind: "rotor", r: 0.83, blades: 2, side: -1 },
  fin: { root: 0.49, tip: 0.29, top: 3.23, sweep: 30 }, stab: { span: 2.0, chord: 0.52, d: 6.6, y: 1.8 },
  deck: { d0: 1.6, d1: 5.45, hw: 0.43, h: 0.54 },
  gear: { kind: "skids", track: 1.94, d0: 0.93, d1: 3.71 },
  windows: [{ from: 1.7, to: 2.6, pitch: 0.9, y: 0.66, w: 0.3, h: 0.32 }], doors: [[1.2, 2.2], [2.12, 3.2]],
  ...chosen(B206, p),
});

const ZEPPELIN = /* @__PURE__ */ liveries(schemes("zeppelin", "goodyear"));
export const zeppelinNtSpec = (p?: ParamValues): AirshipSpec => ({
  length: 75.1, diameter: 14.16, axisY: 9.83, gondola: { d0: 20.5, d1: 31.5, hw: 1.3, h: 2.6 },
  fins: { root: 9.0, tip: 6.0, span: 4.6, at: 61.0 }, props: { d: 27.5, r: 1.35, stern: 1.5 },
  ...chosen(ZEPPELIN, p),
});

// the builders: named exports, so a design's JS model imports them by name (jsModel.ts)
export function sikorskyS92(p?: ParamValues): MeshBuilder { return s92(sikorskyS92Spec(p)); }
export function sikorskyS92Lod(p?: ParamValues): MeshBuilder { return s92Lod(sikorskyS92Spec(p)); }
export function airbusH145(p?: ParamValues): MeshBuilder { return h145(airbusH145Spec(p)); }
export function airbusH145Lod(p?: ParamValues): MeshBuilder { return h145Lod(airbusH145Spec(p)); }
export function milMi8(p?: ParamValues): MeshBuilder { return mi8(milMi8Spec(p)); }
export function milMi8Lod(p?: ParamValues): MeshBuilder { return mi8Lod(milMi8Spec(p)); }
export function bell206(p?: ParamValues): MeshBuilder { return jetRanger(bell206Spec(p)); }
export function bell206Lod(p?: ParamValues): MeshBuilder { return jetRangerLod(bell206Spec(p)); }
export function zeppelinNt(p?: ParamValues): MeshBuilder { return airship(zeppelinNtSpec(p)); }
export function zeppelinNtLod(p?: ParamValues): MeshBuilder { return airshipLod(zeppelinNtSpec(p)); }

/** The rotorcraft in the list's order: game properties from the published mass, shaft power and cruising speed. */
export const WORLD_ROTORCRAFT_SPECS: readonly WorldAircraft[] = [
  { id: "veh-sikorsky-s92", title: "Sikorsky S-92", build: sikorskyS92, buildLod: sikorskyS92Lod, params: S92.params, finishParams: ["livery"], game: heli(12.0, 3760, 280, 0.3, { climb: 8.1, cruiseHeight: 300, pad: "large" }), references: "sikorsky-s92" },
  { id: "veh-airbus-h145", title: "Airbus Helicopters H145", build: airbusH145, buildLod: airbusH145Lod, params: H145.params, finishParams: ["livery"], game: heli(3.8, 1540, 246, 0.3, { climb: 8.1, cruiseHeight: 150, pad: "small" }), references: "airbus-h145" },
  { id: "veh-mil-mi8", title: "Mil Mi-8", build: milMi8, buildLod: milMi8Lod, params: MI8.params, finishParams: ["livery"], game: heli(12.0, 2500, 230, 0.3, { climb: 9.0, cruiseHeight: 300, pad: "large" }), references: "mil-mi8" },
  { id: "veh-bell-206", title: "Bell 206 JetRanger", build: bell206, buildLod: bell206Lod, params: B206.params, finishParams: ["colour"], game: heli(1.45, 313, 216, 0.25, { climb: 6.9, cruiseHeight: 150, pad: "small" }), references: "bell-206" },
  { id: "veh-zeppelin-nt", title: "Zeppelin NT", build: zeppelinNt, buildLod: zeppelinNtLod, params: ZEPPELIN.params, finishParams: ["livery"], game: air(10.7, 441, 125, "small", 0.35), references: "zeppelin-nt" },
];

/** The helicopters' specs by id (tests and the fleet harness). */
export const ROTOR_SPECS: Record<string, (p?: ParamValues) => RotorSpec> = {
  "veh-sikorsky-s92": sikorskyS92Spec, "veh-airbus-h145": airbusH145Spec, "veh-mil-mi8": milMi8Spec, "veh-bell-206": bell206Spec,
};

export const WORLD_ROTORCRAFT = /* @__PURE__ */ aircraftDesigns(WORLD_ROTORCRAFT_SPECS);
