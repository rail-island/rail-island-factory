// The GNR A1 (2'C1' h3, Gresley's first Pacific of 1922), the engine the A3 grew out of: drawn with the A3's parts
// (lnerA3.ts) in the state of its first years (assets/gnr-a1/SOURCES.md):
//
// - 1470 Great Northern as built at Doncaster in April 1922: the Great Northern Railway's green with brown frames and
//   valances, the first tall chimney and dome (13 ft 4 in over the rail), G N R along the tender, the number on the cab;
// - 4474 Victor Wild at King's Cross in 1928: LNER green, cut down to 13 ft 1 in, black valances, the number under the
//   initials on the tender and a brass plate on the cab.
//
// Both have the round dome, the single chimney, no superheater header covers, and the Great Northern tender with coal rails.
// See docs/models/uk-trains.md.

import { APPLE, gresleyLodSpec, gresleySpec, type A3Look } from "./lnerA3.ts";
import type { LocoSpec } from "./steamLoco.ts";

const TITLE = "GNR A1";
const COAL_RAILS = { tender: "coalRails" };

const BASE = {
  shade: true, banjo: false, doubleChimney: false, deflectors: false, br: false, lined: true, tour: false,
  waterText: "",
} as const;

const GNR_LOOK: A3Look = {
  ...BASE,
  number: "1470", name: "GREAT NORTHERN", tenderText: "GNR", letterPitch: 1.75, taller: 0.075, valance: "brown", cylinderPanel: true,
  palette: { ...APPLE, brown: { color: "#5a3226", roughness: 0.6 }, frame: { color: "#4c2b22", roughness: 0.7 } },
};

const LNER_LOOK: A3Look = {
  ...BASE,
  number: "4474", name: "VICTOR WILD", tenderText: "LNER", tenderNumber: true, letterPitch: 0.95,
  palette: APPLE,
};

export const gnrA1Look = (livery: string): A3Look => (livery === "lner" ? LNER_LOOK : GNR_LOOK);

/** The spec of the engine or its tender. */
export function gnrA1Spec(unit: string, livery: string): LocoSpec {
  return gresleySpec(unit, gnrA1Look(livery), COAL_RAILS, TITLE);
}

/** What the distant model is drawn from. */
export function gnrA1LodSpec(unit: string, livery: string): LocoSpec {
  return gresleyLodSpec(unit, gnrA1Look(livery), COAL_RAILS, TITLE);
}
