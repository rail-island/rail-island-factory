// Stephenson's Rocket (1829) and its tender, drawn on the steam kit's running
// gear (steamLoco.ts) with their own parts: measures and colours rocketKit.ts,
// boiler, chimney and firebox rocketBoiler.ts, frames, cylinders and pump
// rocketEngine.ts, the tender rocketTender.ts, the crew rocketCrew.ts. The
// `version` is the engine as it ran at Rainhill in 1829, after its working
// replicas, or as rebuilt in 1830: its cylinders lowered to 8 degrees, a
// smokebox drum ahead of the boiler and a thin black chimney on it, after the
// original in the Science Museum. See docs/models/uk-trains.md and
// assets/rocket/SOURCES.md.

import type { MeshBuilder } from "./meshBuilder.ts";
import { buildLoco, type LocoSpec } from "./steamLoco.ts";
import { steamLocoLod } from "./lodSteam.ts";
import type { Pt } from "./steamParts.ts";
import { drawBoiler } from "./rocketBoiler.ts";
import { drawEngine } from "./rocketEngine.ts";
import { drawTender } from "./rocketTender.ts";
import { DRIVER, FIREBOX, PUMP, REBUILT_PALETTE, ROCKET, ROCKET_PALETTE, ROCKET_TENDER, ROCKET_VERSIONS, TRAILER, cylinderAxis, isRebuilt, woodenWheel, type RocketVersion, type V } from "./rocketKit.ts";

export { PUMP, ROCKET, ROCKET_PALETTE, ROCKET_TENDER, ROCKET_VERSIONS, cylinderAxis, type RocketVersion } from "./rocketKit.ts";

/** The engine's spec: the kit draws the running gear; the body is the Rocket's own (`extras`). */
function engineSpec(v: V): LocoSpec {
  const { near, far, r } = ROCKET.cylinder;
  const [x0] = cylinderAxis(v, near);
  const [x1] = cylinderAxis(v, far);
  return {
    title: "Stephenson's Rocket",
    palette: isRebuilt(v) ? REBUILT_PALETTE : ROCKET_PALETTE,
    heads: [0, ROCKET.length],
    beams: { front: false, rear: false },
    gear: {
      wheels: [DRIVER, TRAILER],
      engines: [{ coupled: [0], main: 0, cylinder: { x0, x1, y: 0, r, incline: v.incline }, crank: ROCKET.crank, phase: 0.3, valveGear: false }],
      cylinderZ: ROCKET.cylinderZ, reference: 0, wheelMaterial: "wheel", cylinderMat: "black",
      noCounterweights: true,
      rodHalf: { coupling: 0.06, main: [0.034, 0.042] },
      // the rebuilt engine's trailing wheels are plain dark castings
      ownWheel: (m, s, w, X, ay) => woodenWheel(m, s, w, X, ay, isRebuilt(v) && w === TRAILER ? "wheel" : "felloe"),
      // the pump's ram, on an arm from the right crosshead
      crossheadParts: (m, s, at) => {
        if (s < 0) return;
        m.scope("pump ram", () => {
          // a stub out of the block between the guides, then the arm outside them
          const k = Math.sign(v.pump) * 0.05;
          m.rod("steel", at(0, k, 0.03), at(0, k, PUMP.dz + 0.01), 0.018, 4);
          m.rod("steel", at(0, k, PUMP.dz + 0.01), at(0, v.pump, PUMP.dz + 0.01), 0.018, 4);
          m.rod("rod", at(0, v.pump, PUMP.dz), at(PUMP.ram, v.pump, PUMP.dz), 0.03, 8);
        });
      },
    },
    extras: (t) => {
      drawBoiler(t, v);
      drawEngine(t, v);
    },
  };
}

/** The engine as the low level of detail reads it: boiler, smokebox, chimney, firebox and frame. */
function engineLodSpec(v: V): LocoSpec {
  const b = ROCKET.boiler;
  const rebuilt = isRebuilt(v);
  // the barrel's section in round figures, an octagon of prisms: the wide middle keeps its two edges
  const barrel: Pt[] = [[0.2, 1.05], [0.51, 1.3], [0.51, 1.8], [0.2, 2.05]];
  const spec = engineSpec(v);
  return {
    ...spec,
    // the kit's distant cylinders are level blocks in the body colour: the Rocket's are black boxes among its prisms
    gear: { ...spec.gear, engines: [] },
    chimney: { x: v.chimneyX, base: rebuilt ? b.y + b.r - 0.05 : b.y, top: v.chimneyTop - (rebuilt ? 0.16 : 0.1), r: v.chimneyR - 0.01, mat: rebuilt ? "smokebox" : "white" },
    prisms: [
      { name: "barrel", x0: rebuilt ? 0.2 : 0.6, x1: b.x1, half: barrel, mat: "paint" },
      { name: "firebox", x0: ROCKET.firebox.x0, x1: ROCKET.firebox.x1, half: FIREBOX, mat: "black" },
      { name: "cylinders", x0: rebuilt ? 2.42 : 2.2, x1: rebuilt ? 3.02 : 2.75, half: (rebuilt ? [[1.1, 0.82], [1.1, 1.1]] : [[1.1, 1.5], [1.1, 1.92]]) as Pt[], mat: "black" },
      ...(rebuilt ? [{ name: "beam", x0: 0, x1: 0.18, half: [[0.97, 0.72], [0.97, 1.0]] as Pt[], mat: "beam" }] : [{ name: "smokebox", x0: 0.17, x1: 0.56, half: [[0.26, 1.12], [0.4, 1.55]] as Pt[], mat: "smokebox" }]),
    ],
    frame: { x0: 0.1, x1: ROCKET.length - 0.1, top: ROCKET.frameTop },
    extras: undefined,
  };
}

function tenderSpec(): LocoSpec {
  const L = ROCKET_TENDER.length;
  return {
    title: "Stephenson's Rocket tender",
    palette: ROCKET_PALETTE,
    heads: [-0.1, L + 0.1],
    beams: { front: false, rear: false },
    coal: { x0: 0.7, x1: 1.72, y: 1.04, half: 0.86, rise: 0.36 },
    gear: {
      wheels: ROCKET_TENDER.axles.map((x) => ({ x, d: ROCKET_TENDER.wheelD, spokes: 10 })),
      engines: [], cylinderZ: 1.1, reference: 0, wheelMaterial: "wheel",
      ownWheel: (m, s, w, X, ay) => woodenWheel(m, s, w, X, ay),
    },
    extras: drawTender,
  };
}

function tenderLodSpec(): LocoSpec {
  const B = ROCKET_TENDER.barrel;
  return {
    ...tenderSpec(),
    frame: { x0: 0.08, x1: ROCKET_TENDER.length - 0.08, top: 0.98 },
    prisms: [
      { name: "body", x0: 0.3, x1: ROCKET_TENDER.length, half: [[0.98, 0.9], [0.98, 1.58]] },
      { name: "barrel", x0: B.x - B.r * 0.9, x1: B.x + B.r * 0.9, half: [[B.half, 1.58], [B.half, B.y + B.r * 0.7], [B.half * 0.7, B.y + B.r]] },
    ],
    extras: undefined,
  };
}

export const rocketSpec = (unit: string, version: RocketVersion = "rainhill"): LocoSpec => (unit === "tender" ? tenderSpec() : engineSpec(ROCKET_VERSIONS[version]));
export const rocketLodSpec = (unit: string, version: RocketVersion = "rainhill"): LocoSpec => (unit === "tender" ? tenderLodSpec() : engineLodSpec(ROCKET_VERSIONS[version]));
export const buildRocket = (unit: string, version: RocketVersion = "rainhill"): MeshBuilder => buildLoco(rocketSpec(unit, version));
export const buildRocketLod = (unit: string, version: RocketVersion = "rainhill"): MeshBuilder => steamLocoLod(rocketLodSpec(unit, version));
