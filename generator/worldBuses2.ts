// The buses from around the world, second batch (docs/models/world-buses-2.md):
// 25 European city buses, coaches, double-deckers and a trolleybus on the world
// bus kit (worldBusKit.ts) with the first batch's four shapes (worldBuses.ts), each
// at its real size, modelled on the photographs in assets/<references>/ and the
// published figures in each folder's SOURCES.md. The ids are stored in the game's
// saved maps: never rename one.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import * as sor from "./sorBuses.ts";
import { LODEKKA, LODEKKA_TAIL, lodekkaExtras } from "./bristolLodekka.ts";
import { crosswayLeShape } from "./crosswayLe.ts";
import * as citelis from "./irisbusCitelis.ts";
import * as kl from "./karosaLiaz.ts";
import { D2U, D2U_FACES, d2uExtras } from "./bussingD2u.ts";
import { SKODA24_LIVERIES, skoda24trShape } from "./skoda24tr.ts";
import { SKODA24_CITELIS_LIVERIES, skoda24trCitelisShape, type Skoda24Version } from "./skoda24trCitelis.ts";
import { SKODA25_AXLES, SKODA25_LENGTH, SKODA25_LIVERIES, skoda25trShape } from "./skoda25tr.ts";
import { AXER, AXER_LIVERIES, axerShape } from "./karosaAxer.ts";
import { SKODA30, SKODA30_LIVERIES, skoda30trShape } from "./skoda30tr.ts";
import { tedomC12Shape } from "./tedomC12.ts";
import { tedomKronosShape } from "./tedomKronos.ts";
import { worldBus, worldBusLod, type WorldBusSpec } from "./worldBusKit.ts";
import { urbinoIv, type UrbinoDrive, type UrbinoLength } from "./solarisUrbinoIv.ts";
import { coach, doubleDeck, highFloor, lowFloor, twoBodies, worldBusDesign, type WorldBus, g } from "./worldBuses.ts";

/** A livery parameter: its values (the default first), each an operator's name, a proper noun. */
export const liveryParam = (...values: Array<[string, string]>): readonly ParamSpec[] => [{
  name: "livery", title: "Livery", default: values[0]![0],
  values: values.map(([value, title]) => ({ value, title })),
}];

/** The colours of the livery `params` picks from `table`. */
const pick = (params: readonly ParamSpec[], table: Record<string, Record<string, string>>, p?: ParamValues): Record<string, string> =>
  table[resolveParams(params, p).livery as string]!;

// ---------------------------------------------------------------------------
// the designs' specs

export const ATLANTEAN_PARAMS = liveryParam(["ribble", "Ribble"], ["glasgow", "Glasgow"]);

export function atlanteanSpec(p?: ParamValues): WorldBusSpec {
  const l = pick(ATLANTEAN_PARAMS, {
    ribble: { body: "#c8202e", band: "#15181c", cream: "#efe6c8" },
    glasgow: { body: "#2f6b3a", band: "#15181c", cream: "#f0c419" },
  }, p);
  return doubleDeck({
    length: 9.45, width: 2.5, height: 4.38,
    axles: [{ at: 2.1 }, { at: 7.05, drive: true }],
    doors: [[0.25, 1.4]],
    livery: l,
    paint: [[-1, 9.2, 1.01, 2.16, "band"], [-1, 10.5, 2.17, 2.55, "cream"], [-1, 9.2, 2.56, 4.24, "band"]],
    rake: 0.05,
  });
}

export const LODEKKA_PARAMS = liveryParam(["bristol", "Bristol Omnibus"], ["eastern", "Eastern Counties"]);

/** The rear-platform LD with its 8.23 m Eastern Coach Works body, all its shape its own (bristolLodekka.ts). */
export function lodekkaSpec(p?: ParamValues): WorldBusSpec {
  const own = { wing: "#17191b", trim: "#a9aeb0", tread: "#4a4540", rim: "#2a2627", hub: "#8d9196" };
  const l = pick(LODEKKA_PARAMS, {
    bristol: { body: "#1f5a35", cream: "#efe6c8", ...own },
    eastern: { body: "#b3202a", cream: "#efe6c8", ...own },
  }, p);
  const s = doubleDeck({
    length: 8.23, width: 2.44, height: 4.09,
    axles: [{ at: LODEKKA.axle }, { at: 5.73, drive: true }],
    // the open rear platform is cut in the tail's face: no doorway in the shell, no doors
    doors: [],
    livery: l,
    paint: [[LODEKKA.bulkhead + 0.005, 9, 2.04, 2.44, "cream"]],
  });
  return {
    ...s,
    belt: 2.04, eave: 3.86, tumble: 0.07, roofEdge: 0.3,
    front: { from: 3.86, rake: 0 }, rear: { from: 2.44, rake: 0.42, chamfer: [0.38, 0.35] },
    windows: [], upper: { ...s.upper!, windows: [] },
    back: { window: [3.05, 3.74, 0.8], lamps: 0.5 },
    bonnet: { length: LODEKKA.bulkhead, top: [1.5, 1.59], half: 0.96, halfCab: { from: LODEKKA.from }, own: true },
    faces: { rear: LODEKKA_TAIL }, displays: false, mirrors: "none",
    detail: true, extras: lodekkaExtras,
  };
}

export const PANORAMA_PARAMS = liveryParam(["wallaceArnold", "Wallace Arnold"], ["national", "National Express"]);

export function panoramaSpec(p?: ParamValues): WorldBusSpec {
  const l = pick(PANORAMA_PARAMS, {
    wallaceArnold: { body: "#efe6c8", skirt: "#8f1d22", band: "#15181c" },
    national: { body: "#f4f4f2", skirt: "#d22630", band: "#15181c", blue: "#1d4f9c" },
  }, p);
  const s = coach({
    length: 11.0, width: 2.5, height: 3.15,
    axles: [{ at: 2.3 }, { at: 8.0, drive: true }],
    doors: [[0.3, 1.2]],
    livery: l,
    paint: [[-1, 12, 0.35, 0.8, "skirt"], [-1, 10.7, 1.82, 3.0, "band"]],
    rake: 0.12, mirrors: "arm",
  });
  return { ...s, grille: [0.62, 1.05, 0.7], lamps: { kind: "round", y0: 0.68, y1: 0.88 } };
}

export const O302_PARAMS = liveryParam(["bahnbus", "Bahnbus"], ["touring", "Touring"]);

export function o302Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(O302_PARAMS, {
    bahnbus: { body: "#efe6c8", skirt: "#8f1d22", band: "#15181c" },
    touring: { body: "#f2f1ea", skirt: "#1d3f7a", band: "#15181c" },
  }, p);
  const s = coach({
    length: 11.0, width: 2.5, height: 3.1,
    axles: [{ at: 2.4 }, { at: 8.35, drive: true }],
    doors: [[0.35, 1.25]],
    livery: l,
    paint: [[-1, 12, 0.35, 1.25, "skirt"], [-1, 10.7, 1.82, 2.95, "band"]],
    rake: 0.1, mirrors: "arm",
  });
  return { ...s, grille: [0.6, 1.0, 0.6], lamps: { kind: "round", y0: 0.66, y1: 0.86 } };
}

export const SL200_PARAMS = liveryParam(["hha", "HHA Hamburg"], ["mvg", "MVG M\u00fcnchen"]);

export function sl200Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(SL200_PARAMS, {
    hha: { body: "#d3252b", rub: "#3c3c3c", white: "#f2f1ea" },
    mvg: { body: "#f2f1ea", rub: "#3c3c3c", white: "#1d4f9c" },
  }, p);
  return highFloor({
    length: 11.05, height: 2.95,
    axles: [{ at: 2.6 }, { at: 8.2, drive: true }],
    doors: [[0.3, 1.5], [4.4, 5.6], [9.05, 10.25]],
    livery: l,
    paint: [[-1, 12, 0.78, 0.86, "rub"], [-1, 12, 2.7, 2.95, "white"], [-1, 12, 0.35, 0.7, "white"]],
  });
}

export function cityliner1Spec(): WorldBusSpec {
  return coach({
    length: 12.0, width: 2.5, height: 3.55,
    axles: [{ at: 2.65 }, { at: 8.65, drive: true }],
    doors: [[0.5, 1.4], [5.6, 6.4]],
    // white with the maker's dark glazing band raked up to the roof
    livery: { body: "#f2f2f0", skirt: "#5c6166", band: "#15181c" },
    rake: 0.5,
  });
}

export function d2uSpec(): WorldBusSpec {
  const s = doubleDeck({
    length: 9.8, width: 2.5, height: 4.25,
    axles: [{ at: D2U.axles[0] }, { at: D2U.axles[1], drive: true }],
    doors: D2U.doors.map(([a, b]) => [a, b]),
    // the BVG's ivory beige, all over; the kit's side markers painted out
    livery: { body: "#e2c684", bumper: "#dcbf7c", band: "#15181c", trim: "#1c1e20", seam: "#b89d62", rim: "#8d7d62", marker: "#e2c684" },
    paint: [],
  });
  return {
    ...s, floor: 0.42, belt: D2U.crease, eave: D2U.eave, tumble: 0.06, roofEdge: 0.35,
    front: { from: 2.43, rake: 0.28, chamfer: [0.24, 0.3] }, rear: { from: 2.83, rake: 0.18, chamfer: [0.3, 0.32] },
    windows: [], upper: { ...s.upper!, windows: [] },
    door: { ...s.door, bottom: 0.45, top: 2.48, leafMat: "body", surround: "black" },
    screen: { y0: 1.76, y1: 2.34, half: 1.14, upper: [3.57, 3.98] },
    back: { window: [3.58, 3.99, 0.86], lamps: 0.62 },
    faces: D2U_FACES, displays: false, mirrors: "none", detail: true, extras: d2uExtras,
  };
}

export const COBUS_PARAMS = liveryParam(["cobus", "Cobus"], ["fraport", "Fraport"]);

export function cobusSpec(p?: ParamValues): WorldBusSpec {
  const l = pick(COBUS_PARAMS, {
    cobus: { body: "#f4f5f4", skirt: "#1d4f9c", band: "#15181c", pod: "#e9eaea" },
    fraport: { body: "#d9dde0", skirt: "#00427a", band: "#15181c", pod: "#d9dde0" },
  }, p);
  return lowFloor({
    length: 13.97, width: 3.0, height: 3.0,
    axles: [{ at: 3.2 }, { at: 10.5, drive: true }],
    doors: [[0.4, 1.8], [4.5, 5.9], [8.0, 9.4], [11.6, 13.0]],
    livery: l,
    roof: [[5.0, 7.5, 1.0, 3.25, "pod"]],
  });
}

export const VOLVO9700_PARAMS = liveryParam(["swebus", "Swebus"], ["flixbus", "FlixBus"]);

export function volvo9700Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(VOLVO9700_PARAMS, {
    swebus: { body: "#f4f4f2", skirt: "#d22630", band: "#15181c" },
    flixbus: { body: "#73d700", skirt: "#ff5f00", band: "#15181c" },
  }, p);
  return coach({
    length: 12.3, height: 3.55,
    axles: [{ at: 2.75 }, { at: 8.95, drive: true }],
    doors: [[0.55, 1.5], [5.9, 6.8]],
    livery: l, rake: 0.35,
  });
}

export const A330_PARAMS = liveryParam(["delijn", "De Lijn"], ["stib", "STIB"]);

export function a330Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(A330_PARAMS, {
    delijn: { body: "#f4f4f1", skirt: "#ffd200", band: "#15181c", pod: "#f4f4f1" },
    stib: { body: "#c9cdd1", skirt: "#d3252b", band: "#15181c", pod: "#c9cdd1" },
  }, p);
  return lowFloor({
    length: 11.97, width: 2.5, height: 3.05,
    axles: [{ at: 2.65 }, { at: 8.55, drive: true }],
    doors: [[0.3, 1.6], [5.0, 6.3], [9.6, 10.9]],
    livery: l,
    roof: [[2.6, 4.6, 0.8, 3.25, "pod"]],
  });
}

export const ASTROMEGA_PARAMS = liveryParam(["flixbus", "FlixBus"], ["megabus", "Megabus"]);

export function astromegaSpec(p?: ParamValues): WorldBusSpec {
  const l = pick(ASTROMEGA_PARAMS, {
    flixbus: { body: "#73d700", band: "#15181c", skirt: "#ff5f00" },
    megabus: { body: "#1f4fa3", band: "#15181c", skirt: "#f2c500" },
  }, p);
  return doubleDeck({
    coach: true, length: 13.88, height: 4.0,
    axles: [{ at: 2.85 }, { at: 9.4, drive: true }, { at: 10.75, dual: false }],
    doors: [[0.2, 1.2], [6.5, 7.4]],
    livery: l,
    paint: [[-1, 14.9, 0.35, 0.62, "skirt"], [-1, 13.6, 1.06, 2.09, "band"], [-1, 13.6, 2.49, 3.8, "band"]],
    rake: 0.45,
  });
}

export const CITEA_PARAMS = liveryParam(["arriva", "Arriva"], ["connexxion", "Connexxion"]);

export function citeaSpec(p?: ParamValues): WorldBusSpec {
  const l = pick(CITEA_PARAMS, {
    arriva: { body: "#00b0b9", skirt: "#e9e4d0", band: "#15181c", pod: "#00b0b9" },
    connexxion: { body: "#f4f4f1", skirt: "#1d4f9c", band: "#15181c", pod: "#e9eaea" },
  }, p);
  return lowFloor({
    length: 12.0, height: 3.0,
    axles: [{ at: 2.7 }, { at: 8.65, drive: true }],
    doors: [[0.3, 1.6], [5.2, 6.5], [9.9, 11.2]],
    livery: l,
    roof: [[2.6, 4.6, 0.85, 3.25, "pod"]],
  });
}

/**
 * The Irisbus Citelis (assets/irisbus-citelis/): the 12M and the articulated 18M, each
 * with the diesel engine or on CNG, its gas tanks under a long hood on the roof
 * (irisbusCitelis.ts). DPO Ostrava's white, blue and yellow (the photographs of
 * its CNG fleet), RATP's and ATM Milano's.
 */
export const CITELIS_PARAMS: readonly ParamSpec[] = [
  { name: "length", title: "Length", default: "12", values: [{ value: "12", title: "12M" }, { value: "18", title: "18M" }] },
  { name: "fuel", title: "Fuel", default: "cng", values: [{ value: "cng", title: "CNG" }, { value: "diesel", title: "Diesel" }] },
  ...liveryParam(["dpo", "DPO Ostrava"], ["ratp", "RATP"], ["atm", "ATM Milano"]),
];

export function citelisSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(CITELIS_PARAMS, p);
  const long = v.length === "18";
  const cng = v.fuel === "cng";
  const l = pick(CITELIS_PARAMS, {
    dpo: { body: "#f3f4f1", skirt: "#1f6cc4", stripe: "#f2b21b", band: "#15181c", pod: "#eef0ee", edge: "#1f6cc4" },
    // (no stripe: the skirt's colour fills it, so every livery paints the same bands)
    ratp: { body: "#e9ecea", skirt: "#00a88f", stripe: "#00a88f", band: "#15181c", pod: "#e9ecea", edge: "#e9ecea" },
    atm: { body: "#f2a900", skirt: "#3c3c3c", stripe: "#3c3c3c", band: "#15181c", pod: "#f2a900", edge: "#f2a900" },
  }, p);
  // 11.99 m, 2.71 + 6.12 m; the 18M 17.83 m, 2.71 + 5.355 + 6.575 m (the City Bus's figures, approx.)
  const length = long ? 17.83 : 11.99;
  const base = lowFloor({
    length, width: 2.5, height: 3.0,
    axles: long ? [{ at: 2.71 }, { at: 8.065 }, { at: 14.64, drive: true }] : [{ at: 2.71 }, { at: 8.83, drive: true }],
    doors: citelis.CITELIS_DOORS(long),
    ...(long ? { bodies: citelis.CITELIS_BODIES } : {}),
    livery: { ...l, black: "#1c1e20", housing: "#b9bec4", gutter: "#a9adb0", ventBar: "#4b5056", seam: "#8d9193" },
    paint: citelis.CITELIS_PAINT(length),
  });
  // its own ends, windows and roof (irisbusCitelis.ts)
  return {
    ...base, belt: 1.25, tumble: 0.05,
    pane: citelis.CITELIS_PANE, windows: [],
    door: { ...base.door, top: citelis.CITELIS_DOOR_TOP, panes: [[0.42, citelis.CITELIS_DOOR_TOP - 0.06]] },
    // the distant model's ends
    front: { from: 1.2, rake: 0.1, chamfer: [0.26, 0.25] }, rear: { from: 2.2, rake: 0.16, chamfer: [0.24, 0.2] },
    screen: { y0: 1.27, y1: 2.44, half: 1.12 }, back: { window: [2.28, 2.84, 0.92], lamps: 0.7 },
    faces: { front: citelis.CITELIS_FRONT, rear: citelis.CITELIS_REAR },
    mirrors: "none", displays: false, detail: true,
    extras: (c, s) => citelis.citelisExtras(c, s, { long, cng }),
  };
}

export const GX337_PARAMS = liveryParam(["ratp", "RATP"], ["tcl", "TCL Lyon"]);

export function gx337Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(GX337_PARAMS, {
    ratp: { body: "#e9ecea", skirt: "#00a88f", band: "#15181c", pod: "#e9ecea" },
    tcl: { body: "#f4f4f1", skirt: "#d3252b", band: "#15181c", pod: "#f4f4f1" },
  }, p);
  return lowFloor({
    length: 12.06, height: 3.1,
    axles: [{ at: 2.7 }, { at: 8.7, drive: true }],
    doors: [[0.3, 1.6], [5.2, 6.5], [9.9, 11.2]],
    livery: l, rake: 0.35,
    roof: [[2.4, 9.4, 0.95, 3.4, "pod"]],
  });
}

export const PR100_PARAMS = liveryParam(["ratp", "RATP"], ["tcl", "TCL Lyon"]);

export function pr100Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(PR100_PARAMS, {
    ratp: { body: "#e9ecea", rub: "#3c3c3c", green: "#1f6b4a" },
    tcl: { body: "#f4f4f1", rub: "#3c3c3c", green: "#d3252b" },
  }, p);
  return highFloor({
    length: 11.4, height: 2.92,
    axles: [{ at: 2.5 }, { at: 8.2, drive: true }],
    doors: [[0.3, 1.5], [4.4, 5.6], [9.2, 10.4]],
    livery: l,
    paint: [[-1, 12.4, 0.35, 0.86, "green"], [-1, 12.4, 0.78, 0.86, "rub"]],
  });
}

export const CROSSWAY_PARAMS = liveryParam(["arriva", "Arriva"], ["postbus", "\u00d6BB Postbus"]);

export function crosswaySpec(p?: ParamValues): WorldBusSpec {
  const l = pick(CROSSWAY_PARAMS, {
    arriva: { body: "#00b0b9", skirt: "#e9e4d0", band: "#15181c" },
    postbus: { body: "#f6c900", skirt: "#d3252b", band: "#15181c" },
  }, p);
  const s = coach({
    length: 12.1, height: 3.18,
    axles: [{ at: 2.7 }, { at: 8.75, drive: true }],
    doors: [[0.5, 1.45], [5.9, 7.1]],
    livery: l, rake: 0.25,
    paint: [[-1, 13, 0.35, 0.62, "skirt"], [-1, 11.8, 1.3, 3.0, "band"]],
  });
  return { ...s, kind: "city", belt: 1.25, pane: { glass: [1.3, s.eave - 0.1], inset: 0.02, glassMat: "glassDark" } };
}

export const I8_PARAMS = liveryParam(["irizar", "Irizar"], ["alsa", "ALSA"]);

export function i8Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(I8_PARAMS, {
    irizar: { body: "#f4f4f2", skirt: "#5c6166", band: "#15181c" },
    alsa: { body: "#f4f4f2", skirt: "#00539b", band: "#15181c" },
  }, p);
  return coach({
    length: 13.0, height: 3.7,
    axles: [{ at: 2.75 }, { at: 9.3, drive: true }],
    doors: [[0.55, 1.5], [6.3, 7.2]],
    livery: l, rake: 0.5,
  });
}

export const URBINO12E_PARAMS = liveryParam(["mpk", "MPK Krak\u00f3w"], ["bvg", "BVG"]);

export function urbino12eSpec(p?: ParamValues): WorldBusSpec {
  const l = pick(URBINO12E_PARAMS, {
    mpk: { body: "#1d4f9c", skirt: "#1d4f9c", band: "#15181c", pod: "#d9dde0" },
    bvg: { body: "#f6cf00", skirt: "#f6cf00", band: "#15181c", pod: "#e9eaea" },
  }, p);
  return lowFloor({
    length: 12.0, height: 2.9,
    axles: [{ at: 2.7 }, { at: 8.6, drive: true }],
    doors: [[0.3, 1.6], [5.1, 6.4], [9.7, 11.0]],
    livery: l,
    // the battery packs over the front half of the roof, the inverters behind
    roof: [[2.4, 7.4, 1.0, 3.28, "pod"], [8.6, 10.4, 0.7, 3.2, "pod"]],
  });
}

/**
 * The Solaris Urbino 12 and 18 of the fourth generation (assets/solaris-urbino-iv/), 2014 on: low
 * floor the whole length, as the diesel, on CNG with its tanks under a hump of the roof fairing, or
 * as the battery-electric bus. Its shape is solarisUrbinoIv.ts. Liveries from the photographs: DPMB
 * Brno, DPO Ostrava, MPK Czestochowa.
 */
export const URBINO_IV_PARAMS: readonly ParamSpec[] = [
  { name: "length", title: "Length", default: "12", values: [{ value: "12", title: "Urbino 12" }, { value: "18", title: "Urbino 18" }] },
  { name: "drive", title: "Drive", default: "diesel", values: [{ value: "diesel", title: "Diesel" }, { value: "cng", title: "CNG" }, { value: "electric", title: "Electric" }] },
  ...liveryParam(["dpmb", "DPMB Brno"], ["dpo", "DPO Ostrava"], ["mpk", "MPK Cz\u0119stochowa"]),
];

export function urbinoIvSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(URBINO_IV_PARAMS, p);
  const length = v.length as UrbinoLength;
  // nose, strip, bumper: the front panel over the lamps, the line between them, below; skirt, waist, line: the
  // sides; arch: the wheel surrounds; cove, edge, roof: over the windows, the roof fairing's flanks and top; lid: the tail's
  const livery = pick(URBINO_IV_PARAMS, {
    dpmb: { body: "#f1f2f0", nose: "#f1f2f0", crease: "#d4d7d8", strip: "#d3202a", bumper: "#d3202a", number: "#d3202a", skirt: "#d3202a", waist: "#f1f2f0", line: "#f1f2f0", arch: "#d3202a", cove: "#15181b", edge: "#f1f2f0", roof: "#e6e8e6", lid: "#f1f2f0", lidInk: "#d3202a", tailBumper: "#d3202a" },
    dpo: { body: "#1ba3dc", nose: "#1ba3dc", crease: "#1690c4", strip: "#c9ced1", bumper: "#1ba3dc", number: "#f4f6f6", skirt: "#1ba3dc", waist: "#1ba3dc", line: "#c9ced1", arch: "#1ba3dc", cove: "#1ba3dc", edge: "#1ba3dc", roof: "#1894ca", lid: "#1ba3dc", lidInk: "#f4f6f6", tailBumper: "#1ba3dc" },
    mpk: { body: "#eeefed", nose: "#eeefed", crease: "#cfd3d5", strip: "#cf2030", bumper: "#cf2030", number: "#2b2e31", skirt: "#cf2030", waist: "#eeefed", line: "#8f979d", arch: "#8f979d", cove: "#a3abb0", edge: "#cf2030", roof: "#c01d2c", lid: "#eeefed", lidInk: "#2b2e31", tailBumper: "#cf2030" },
  }, p);
  return urbinoIv({ length, drive: v.drive as UrbinoDrive, livery, cove: v.livery !== "dpmb", number: ({ dpmb: "2676", dpo: "7235", mpk: "066" } as Record<string, string>)[v.livery as string]!, name: `URBINO ${length}` });
}

export const SM11_PARAMS = liveryParam(["dpp", "DPP Praha"], ["csad", "\u010cSAD"]);

export function sm11Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(SM11_PARAMS, {
    dpp: { body: "#efe3c0", rub: "#3c3c3c", red: "#d8341f" },
    csad: { body: "#efe3c0", rub: "#3c3c3c", red: "#2a5aa8" },
  }, p);
  const eave = kl.SM11_EAVE;
  return {
    ...highFloor({
      length: 11.04, height: 2.9,
      axles: [{ at: 2.35 }, { at: 7.65, drive: true }],
      doors: [[0.5, 1.6], [4.64, 6.08], [9.02, 10.42]],
      livery: { ...l, archTrim: l.red!, seam: "#8c7f5e", plateYellow: "#e0b23a" }, paint: kl.sm11Bands(11.04),
    }),
    belt: 1.68, eave, tumble: 0.05, roofEdge: 0.42,
    front: { from: 1.5, rake: 0.1, chamfer: [0.3, 0.3] }, rear: { from: 1.5, rake: 0.1, chamfer: [0.3, 0.3] },
    pane: { glass: [1.71, 2.49], inset: 0.01, round: 0.09 }, windows: [[1.66, 8.96]], pitch: 1.46,
    door: { bottom: 0.38, top: 2.5, leafMat: "body", panes: [[1.7, 2.42]], leafWidth: 0.37, rubber: { mat: "black", w: 0.048 }, bands: [[0.38, kl.SM11_PAINT.low, "red"], [...kl.SM11_PAINT.band, "red"]] },
    screen: { y0: 1.6, y1: 2.5, half: 1.12 }, back: { window: [1.6, 2.5, 1.12], lamps: 0.7 },
    mirrors: "none", displays: false, detail: true, extras: kl.sm11Extras,
    faces: { front: kl.SM11_FRONT, rear: kl.SM11_REAR },
  };
}

/**
 * The TEDOM C 12 (assets/tedom-c12/): TEDOM's low-floor city bus of 2007-2012, built in Trebic on
 * the Kronos 123: low floor the whole length, three double doors, the engine in a tower in the left
 * rear corner. The C 12 G (default) carries its CNG bottles on the roof under one hood from the
 * windscreen back; the diesel C 12 D has the air conditioner alone. Its ends, sides, hoods and
 * liveries are tedomC12.ts.
 */
export const C12_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "liberec", values: [{ value: "liberec", title: "DPMLJ Liberec" }, { value: "jablonec", title: "DPMLJ Jablonec" }, { value: "bratislava", title: "DPB Bratislava" }] },
  { name: "fuel", title: "Fuel", default: "cng", values: [{ value: "cng", title: "CNG" }, { value: "diesel", title: "Diesel" }] },
];

export function c12Spec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(C12_PARAMS, p);
  // 12.03 x 2.55 m, wheelbase 6.02 m, front overhang 2.61 m, 3.35 m high over the gas bottles' hood
  // (Czech Wikipedia); the body about 3.0 m
  const base = lowFloor({ length: 12.03, width: 2.55, height: 3.0, axles: [{ at: 2.61 }, { at: 8.63, drive: true }], doors: [], livery: {} });
  return { ...base, ...tedomC12Shape(v.livery as string, v.fuel === "cng") };
}

/**
 * The Skoda 24Tr (assets/skoda-24tr/): Skoda Electric's low-floor trolleybus on the Irisbus Citybus
 * 12M's body, the first 22 of the type (2003-2005; the later ones have the Citelis's). Its shape and
 * liveries are skoda24tr.ts.
 */
export const SKODA24TR_PARAMS = liveryParam(...SKODA24_LIVERIES);

export function skoda24trSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(SKODA24TR_PARAMS, p);
  const base = lowFloor({ length: 11.99, width: 2.5, height: 2.924, axles: [{ at: 2.71 }, { at: 8.83, drive: true }], doors: [], livery: {} });
  return { ...base, ...skoda24trShape(v.livery as string) };
}

/**
 * The Skoda 24Tr of 2005-2014 (assets/skoda-24tr-citelis/): the same trolleybus on the Irisbus Citelis
 * 12M's body (citelisSpec), as the 1A with a traction container on the roof and as the 1B with a hood over
 * the whole roof. Its roofs, marks and liveries are skoda24trCitelis.ts.
 */
export const SKODA24TR_CITELIS_PARAMS: readonly ParamSpec[] = [
  { name: "version", title: "Version", default: "1b", values: [{ value: "1b", title: "Citelis 1B" }, { value: "1a", title: "Citelis 1A" }] },
  ...liveryParam(...SKODA24_CITELIS_LIVERIES),
];

export function skoda24trCitelisSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(SKODA24TR_CITELIS_PARAMS, p);
  return { ...citelisSpec({ length: "12", fuel: "diesel" }), ...skoda24trCitelisShape(v.version as Skoda24Version, v.livery as string) };
}

/**
 * The Skoda 25Tr (assets/skoda-25tr/): Skoda Electric's articulated trolleybus on the Irisbus Citelis
 * 18M's body (citelisSpec), as Brno, Plzen and Zlin had it. Its roof, marks and liveries are skoda25tr.ts.
 */
export const SKODA25TR_PARAMS = liveryParam(...SKODA25_LIVERIES);

export function skoda25trSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(SKODA25TR_PARAMS, p);
  const bus = citelisSpec({ length: "18", fuel: "diesel" });
  const length = SKODA25_LENGTH;
  return {
    ...bus, length, axles: SKODA25_AXLES.map((at, i) => ({ at, ...(i === 2 ? { drive: true } : {}) })),
    bodies: [citelis.CITELIS_BODIES[0]!, [citelis.CITELIS_BODIES[1]![0], length]], paint: citelis.CITELIS_PAINT(length),
    ...skoda25trShape(v.livery as string),
  };
}

/**
 * The TEDOM Kronos 123 (assets/tedom-kronos-123/): TEDOM's first city bus, 17 built in Trebic in
 * 2004-2006, the C 12's forerunner: low floor the whole length, three double doors, the engine in the
 * left rear corner. The 123 G (default) carries its CNG bottles under a hood over the front half, the
 * diesel 123 D has a bare roof. Its shape and liveries are tedomKronos.ts.
 */
export const KRONOS_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "dpmlj", values: [{ value: "dpmlj", title: "DPMLJ Liberec" }, { value: "dpmljOrange", title: "DPMLJ 506" }, { value: "busline", title: "BusLine" }, { value: "mielec", title: "MKS Mielec" }, { value: "bardejov", title: "SAD Pre\u0161ov" }, { value: "praha", title: "Praha 1036" }] },
  { name: "fuel", title: "Fuel", default: "cng", values: [{ value: "cng", title: "CNG" }, { value: "diesel", title: "Diesel" }] },
];

export function kronosSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(KRONOS_PARAMS, p);
  // 11.99 x 2.55 m, 3.05 m high, 3.333 m over the gas bottles' hood (Czech Wikipedia); the axles as the C 12's
  const base = lowFloor({ length: 11.99, width: 2.55, height: 3.0, axles: [{ at: 2.61 }, { at: 8.63, drive: true }], doors: [], livery: {} });
  return { ...base, ...tedomKronosShape(v.livery as string, v.fuel === "cng") };
}

/**
 * The Skoda 30Tr (assets/skoda-30tr/): Skoda Electric's low-floor trolleybus on the SOR NB 12's body,
 * 159 built in 2010-2020 with four double doors. Its shape and liveries are skoda30tr.ts.
 */
export const SKODA30TR_PARAMS = liveryParam(...SKODA30_LIVERIES);

export function skoda30trSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(SKODA30TR_PARAMS, p);
  const base = lowFloor({ length: SKODA30.length, width: SKODA30.width, height: 2.92, axles: [{ at: SKODA30.axles[0] }, { at: SKODA30.axles[1], drive: true }], doors: [], livery: {} });
  return { ...base, ...skoda30trShape(v.livery as string) };
}

/**
 * The Karosa C 956 Axer 12M (assets/karosa-axer/): the interurban coach of 2002-2006 on the 900 series'
 * body, with a door ahead of each axle. Its shape and liveries are karosaAxer.ts.
 */
export const AXER_PARAMS = liveryParam(...AXER_LIVERIES);

export function axerSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(AXER_PARAMS, p);
  const base = lowFloor({ length: AXER.length, width: AXER.width, height: 3.1, axles: [{ at: AXER.axles[0] }, { at: AXER.axles[1], drive: true }], doors: [], livery: {} });
  return { ...base, ...axerShape(v.livery as string) };
}

export const NB12_PARAMS = liveryParam(["dpp", "DPP Praha"], ["dpmb", "DPMB Brno"]);

export function nb12Spec(p?: ParamValues): WorldBusSpec {
  const l = pick(NB12_PARAMS, {
    dpp: { body: "#f4f4f1", skirt: "#c42a26", band: "#15181c", pod: "#f4f4f1" },
    dpmb: { body: "#f4f4f1", skirt: "#d3252b", band: "#15181c", pod: "#d9dde0" },
  }, p);
  return lowFloor({
    length: 12.0, height: 3.0,
    axles: [{ at: 2.8 }, { at: 8.7, drive: true }],
    doors: [[0.4, 1.7], [5.1, 6.4], [9.8, 11.1]],
    livery: l, rake: 0.1,
    roof: [[2.6, 4.6, 0.85, 3.25, "pod"]],
  });
}

/**
 * The SOR CN 12 (assets/sor-cn12/): SOR's low-entry bus, low floor from the nose to the
 * rear axle and a raised rear over the engine. The suburban CN 12 has a single front door
 * ahead of the front axle and a double one in the middle; the city BN 12 a third behind the
 * rear axle. The CN 12,3 is the longer body; on CNG (the CNG 12, the BNC 12 "Metan") the gas
 * tanks ride under one big rounded fairing on the roof. Arriva's cream and turquoise (with
 * the yellow line), Arriva Morava's red over grey, Transdev's white and CSAD Semily's white
 * with its green and blue lines (the photographs).
 */
export const CN12_PARAMS: readonly ParamSpec[] = [
  { name: "version", title: "Version", default: "cn", values: [{ value: "cn", title: "CN 12" }, { value: "bn", title: "BN 12" }] },
  { name: "length", title: "Length", default: "12", values: [{ value: "12", title: "12 m" }, { value: "123", title: "12.3 m" }] },
  { name: "fuel", title: "Fuel", default: "diesel", values: [{ value: "diesel", title: "Diesel" }, { value: "cng", title: "CNG" }] },
  ...liveryParam(["arriva", "Arriva"], ["arrivaMorava", "Arriva Morava"], ["transdev", "Transdev"], ["csadSemily", "\u010cSAD Semily"]),
];

export function cn12Spec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(CN12_PARAMS, p);
  const cng = v.fuel === "cng";
  const city = v.version === "bn";
  const x = v.length === "123" ? 0.48 : 0;
  // body: the raised rear and the sides over the rubbing line; front: the roof, the door panel and the sweep behind it;
  // hood, flap, nose: the bonnet's lid, its corners, the bumper; line, upper: two lines under the windows
  const l = pick(CN12_PARAMS, {
    arriva: { body: "#1cb0a7", front: "#f0e8cd", skirt: "#1cb0a7", stripe: "#f3b91c", line: "#1cb0a7", upper: "#1cb0a7", nose: "#1cb0a7", flap: "#f0e8cd", hood: "#f0e8cd", pod: "#1cb0a7", vent: "#e9ece8" },
    arrivaMorava: { body: "#d42a32", front: "#d42a32", skirt: "#8c9196", stripe: "#8c9196", line: "#d42a32", upper: "#d42a32", nose: "#8c9196", flap: "#8c9196", hood: "#d42a32", pod: "#d42a32", vent: "#d42a32" },
    transdev: { body: "#f3f4f1", front: "#f3f4f1", skirt: "#f3f4f1", stripe: "#f3f4f1", line: "#f3f4f1", upper: "#f3f4f1", nose: "#e9eae7", flap: "#f3f4f1", hood: "#f3f4f1", pod: "#f3f4f1", vent: "#e4e6e4" },
    csadSemily: { body: "#eff0ee", front: "#eff0ee", skirt: "#d3d6d8", stripe: "#d3d6d8", line: "#2a4f9c", upper: "#1f8a4c", nose: "#d3d6d8", flap: "#eff0ee", hood: "#eff0ee", pod: "#f3f4f2", vent: "#e4e6e4" },
  }, p);
  // 11.79 x 2.525 m as published (the 12,3 is 12.27 m, the difference between the axles): the
  // low front saloon 2.9 m high, the raised rear 3.12 m, the roof and the windows climbing over
  // the middle door. The CN 12: axles at 2.35 and 8.53 m (a 6.18 m wheelbase), doors behind the nose and in the middle; the
  // BN 12 has the same axles, its middle door further back and a third behind the rear axle.
  // Its shape, sides and ends: sorBuses.ts.
  const length = 11.79 + x;
  const axles = [2.35, 8.53 + x];
  const doors: Array<[number, number]> = city
    ? [[0.71, 1.56], [6.4, 7.8], [9.2 + x, 10.45 + x]]
    : [[0.71, 1.56], [6.2, 7.6]];
  const base = lowFloor({
    length, width: 2.525, height: 2.9,
    axles: [{ at: axles[0]! }, { at: axles[1]!, drive: true }],
    doors, livery: { ...sor.CN_TRIM, ...l },
  });
  return sor.sorCn12(base, { cng, length, doors });
}

/**
 * The SOR CN 8.5 (assets/sor-cn85/): the CN 12's midibus sister for quiet rural lines, 8.4 m
 * long on a 3.6 m wheelbase, with the same face, raised rear and tail. IDOL is the Liberec
 * region's white with red signs, as CSAD Liberec runs it (black bonnet lid); Arriva's red over
 * grey and KAD's white with blue lettering follow the photographs.
 */
export const CN85_PARAMS = liveryParam(["idol", "IDOL Liberec"], ["arriva", "Arriva"], ["kad", "KAD"]);

export function cn85Spec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(CN85_PARAMS, p);
  const white = { body: "#f1f2f0", front: "#f1f2f0", skirt: "#f1f2f0", stripe: "#f1f2f0", line: "#f1f2f0", upper: "#f1f2f0", nose: "#f1f2f0", flap: "#f1f2f0", hood: "#f1f2f0", pod: "#e9ebe9", vent: "#e4e6e4" };
  const l = pick(CN85_PARAMS, {
    idol: { ...white, hood: "#1b1d22", sign: "#b8343a", white: "#f6f7f5" },
    arriva: { body: "#d8301f", front: "#d8301f", skirt: "#8c9196", stripe: "#8c9196", line: "#d8301f", upper: "#d8301f", nose: "#8c9196", flap: "#d8301f", hood: "#d8301f", pod: "#d8301f", vent: "#d8301f", white: "#f6f7f5" },
    kad: { ...white, sign: "#1f6fc4" },
  }, p);
  const { length, axles } = sor.CN85;
  const base = lowFloor({
    length, width: 2.525, height: 2.9,
    axles: [{ at: axles[0] }, { at: axles[1], drive: true }],
    doors: [], livery: { ...sor.CN_TRIM, ...l },
  });
  return sor.sorCn85(base, v.livery as sor.Cn85Livery);
}

/**
 * The SOR NS (assets/sor-ns/): SOR's low-floor city bus of 2017 on, the NS 12 and the
 * articulated NS 18, with the diesel engine or on CNG (the NSG), its gas tanks under a
 * fairing over the front of the roof. Its face (the photographs): the tall windscreen over
 * a black face, a "smile" in the livery's colour curving across the nose under it, and a
 * lamp pod at each lower corner. Liveries: DPMLJ Liberec, DPB Bratislava, DPMK Kosice and
 * PMDP Plzen - Plzen's and Bratislava's from the photographs, Liberec's and Kosice's
 * approximate (no photograph yet).
 */
export const NS_PARAMS: readonly ParamSpec[] = [
  { name: "length", title: "Length", default: "12", values: [{ value: "12", title: "NS 12" }, { value: "18", title: "NS 18" }] },
  { name: "fuel", title: "Fuel", default: "diesel", values: [{ value: "diesel", title: "Diesel" }, { value: "cng", title: "CNG" }] },
  ...liveryParam(["dpmlj", "DPMLJ Liberec"], ["dpb", "DPB Bratislava"], ["dpmk", "DPMK Ko\u0161ice"], ["pmdp", "PMDP Plze\u0148"]),
];

export function nsSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(NS_PARAMS, p);
  const long = v.length === "18";
  const cng = v.fuel === "cng";
  // body: the roof; waist, skirt, line: the sides under the windows, along the floor and between them; roofEdge:
  // the cove over the windows; smile: the hoop round the front; vee, bowl, housing: the V across the
  // nose, the bowl under it, the lamp pods; tailPost, cap: the tail's pillars and the cap on the roof
  const l = pick(NS_PARAMS, {
    dpmlj: { body: "#f3f4f2", waist: "#f3f4f2", skirt: "#1d4f9e", line: "#f2c312", smile: "#1d4f9e", vee: "#1d4f9e", bowl: "#f3f4f2", housing: "#c3c7cb", roofEdge: "#f3f4f2", tailPost: "#f3f4f2", cap: "#1d4f9e", band: "#15181c", pod: "#f3f4f2", face: "#15181c" },
    dpb: { body: "#d8261f", waist: "#15181c", skirt: "#d8261f", line: "#15181c", smile: "#d8261f", vee: "#c3c7cb", bowl: "#d8261f", housing: "#c3c7cb", roofEdge: "#d8261f", tailPost: "#d8261f", cap: "#d8261f", band: "#15181c", pod: "#d8261f", face: "#15181c" },
    dpmk: { body: "#f3f4f2", waist: "#f3f4f2", skirt: "#0a6cb4", line: "#0a6cb4", smile: "#0a6cb4", vee: "#c3c7cb", bowl: "#0a6cb4", housing: "#c3c7cb", roofEdge: "#f3f4f2", tailPost: "#f3f4f2", cap: "#0a6cb4", band: "#15181c", pod: "#f3f4f2", face: "#15181c" },
    pmdp: { body: "#f3f4f2", waist: "#f3f4f2", skirt: "#d6202b", line: "#d6202b", smile: "#d6202b", vee: "#c3c7cb", bowl: "#d6202b", housing: "#c3c7cb", roofEdge: "#d6202b", tailPost: "#d6202b", cap: "#d6202b", band: "#15181c", pod: "#f3f4f2", face: "#15181c" },
  }, p);
  // 12.0 x 2.55 x 3.05 m (CNG 3.42), axles 2.75 / 8.65; the NS 18 18.75 m, axles 2.75 /
  // 7.9 / 15.1 with the joint at 10.3 (approx., read off the photographs' side views).
  // Its shape, sides and ends: sorBuses.ts.
  const length = long ? 18.75 : 12.0;
  const base = lowFloor({
    length, width: 2.55, height: 3.05,
    axles: long ? [{ at: 2.7 }, { at: 8.6 }, { at: 15.35, drive: true }] : [{ at: 2.7 }, { at: 8.6, drive: true }],
    doors: long ? [[0.46, 1.66], [5.1, 6.4], [11.4, 12.7], [16.4, 17.7]] : [[0.46, 1.66], [5.0, 6.3], [9.75, 11.05]],
    ...(long ? { bodies: twoBodies(length, 10.6) } : {}),
    livery: { ...sor.NS_TRIM, ...l },
  });
  return sor.sorNs(base, { long, cng, length });
}

/**
 * The Irisbus Crossway LE 12M of 2007 to 2013 (assets/irisbus-crossway-le/): Irisbus's low-entry
 * bus, low floor from the nose to the middle door, the rear raised over the engine under the same
 * level roof and window line. All its shape is its own (crosswayLe.ts).
 */
export const CROSSWAY_LE_PARAMS: readonly ParamSpec[] = [
  { name: "version", title: "Version", default: "le", values: [{ value: "le", title: "Crossway LE" }, { value: "city", title: "Crossway LE City" }] },
  ...liveryParam(["dpmlj", "DPMLJ Liberec"], ["dpmb", "DPMB Brno"], ["dpp", "DPP Praha"], ["veolia", "Veolia Transport"]),
];

export function crosswayLeSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(CROSSWAY_LE_PARAMS, p);
  return crosswayLeShape(lowFloor({ length: 11.995, height: 3.052, axles: [], doors: [], livery: {} }), { version: v.version as string, livery: v.livery as string });
}

export function ikarus55Spec(): WorldBusSpec {
  const s = coach({
    length: 9.5, width: 2.5, height: 3.0,
    axles: [{ at: 2.0 }, { at: 6.7, drive: true }],
    doors: [[0.8, 1.6]],
    // cream over red, the rounded nose of the "Lux"
    livery: { body: "#efe6c8", skirt: "#b3202a", band: "#15181c" },
    paint: [[-1, 10.5, 0.35, 1.1, "skirt"]],
    rake: 0.7, mirrors: "arm",
  });
  return { ...s, kind: "coach", belt: 1.3, pane: { glass: [1.45, s.eave - 0.12], surround: [1.4, s.eave - 0.08], inset: 0.05 },
    front: { ...s.front, from: 1.0, chamfer: [0.6, 0.45] }, lamps: { kind: "round", y0: 0.7, y1: 0.9 }, grille: [0.5, 0.95, 0.5] };
}

export function laz695Spec(): WorldBusSpec {
  const s = highFloor({
    length: 9.19, height: 3.0,
    axles: [{ at: 2.3 }, { at: 6.5, drive: true }],
    doors: [[0.3, 1.4], [6.9, 8.0]],
    // cream with a red waist and the roof's glazed edge
    livery: { body: "#efe3c0", rub: "#3c3c3c", red: "#b3202a" },
    paint: [[-1, 10.2, 0.35, 1.0, "red"], [-1, 10.2, 0.78, 0.86, "rub"]],
    rake: 0.35,
  });
  return { ...s, front: { ...s.front, chamfer: [0.45, 0.3] } };
}

export function liaz677Spec(): WorldBusSpec {
  return {
    ...highFloor({
      length: 10.53, height: 3.0,
      axles: [{ at: 2.5 }, { at: 7.65, drive: true }],
      // behind each axle: the front overhang is the engine's and the driver's
      doors: [[3.18, 4.46], [8.76, 10.04]],
      // the works' cream and maroon, on the Moscow transport museum's bus
      livery: { body: "#efd68a", maroon: "#781524", roof: "#efdba0", mesh: "#a08c55", seam: "#4c3a22", archTrim: "#c9ccd0", door: "#dcb75c", fogYellow: "#e6cf2e" },
      paint: kl.liazBands(10.53),
    }),
    belt: 1.7, eave: kl.LIAZ_EAVE, tumble: 0.04, roofEdge: 0.4,
    front: { from: 1.5, rake: 0.25, chamfer: [0.5, 0.4] }, rear: { from: 2.6, rake: 0.05, chamfer: [0.32, 0.45] },
    pane: { glass: [1.75, 2.67], inset: 0.01, round: 0.08 }, windows: [[1.9, 10.13]], pitch: 1.372,
    door: { bottom: 0.38, top: 2.54, leafMat: "door", panes: [[1.72, 2.44]], leafWidth: 0.35 },
    screen: { y0: 1.64, y1: 2.48, half: 1.12 }, back: { window: [1.77, 2.6, 1.15], lamps: 0.9 },
    mirrors: "none", displays: false, detail: true, extras: kl.liazExtras,
    faces: { front: kl.LIAZ_FRONT, rear: kl.LIAZ_REAR },
  };
}

export function liaz5292Spec(): WorldBusSpec {
  return lowFloor({
    length: 12.0, width: 2.5, height: 2.9,
    axles: [{ at: 2.8 }, { at: 8.6, drive: true }],
    doors: [[0.3, 1.6], [5.0, 6.3], [9.7, 11.0]],
    // Mosgortrans white with a blue skirt
    livery: { body: "#f4f4f1", skirt: "#1d4f9c", band: "#15181c", pod: "#f4f4f1" },
    roof: [[2.6, 4.6, 0.85, 3.15, "pod"]],
  });
}

export function ziu9Spec(): WorldBusSpec {
  return highFloor({
    length: 11.83, height: 3.0,
    axles: [{ at: 2.4 }, { at: 8.4, drive: true }],
    doors: [[0.3, 1.6], [4.6, 5.9], [9.8, 11.1]],
    // cream with a red skirt and roof edge
    livery: { body: "#efe6c8", rub: "#3c3c3c", red: "#b3202a" },
    paint: [[-1, 12.9, 0.35, 0.86, "red"], [-1, 12.9, 0.78, 0.86, "rub"], [-1, 12.9, 2.72, 2.87, "red"]],
    trolley: 3.4,
  });
}

// ---------------------------------------------------------------------------
// the build functions, exported under their own names (jsModel.ts)

export function leylandAtlantean(p?: ParamValues): MeshBuilder { return worldBus(atlanteanSpec(p)); }
export function leylandAtlanteanLod(p?: ParamValues): MeshBuilder { return worldBusLod(atlanteanSpec(p)); }
export function bristolLodekka(p?: ParamValues): MeshBuilder { return worldBus(lodekkaSpec(p)); }
export function bristolLodekkaLod(p?: ParamValues): MeshBuilder { return worldBusLod(lodekkaSpec(p)); }
export function plaxtonPanorama(p?: ParamValues): MeshBuilder { return worldBus(panoramaSpec(p)); }
export function plaxtonPanoramaLod(p?: ParamValues): MeshBuilder { return worldBusLod(panoramaSpec(p)); }
export function mbO302(p?: ParamValues): MeshBuilder { return worldBus(o302Spec(p)); }
export function mbO302Lod(p?: ParamValues): MeshBuilder { return worldBusLod(o302Spec(p)); }
export function manSl200(p?: ParamValues): MeshBuilder { return worldBus(sl200Spec(p)); }
export function manSl200Lod(p?: ParamValues): MeshBuilder { return worldBusLod(sl200Spec(p)); }
export function neoplanCityliner(): MeshBuilder { return worldBus(cityliner1Spec()); }
export function neoplanCitylinerLod(): MeshBuilder { return worldBusLod(cityliner1Spec()); }
export function bussingD2u(): MeshBuilder { return worldBus(d2uSpec()); }
export function bussingD2uLod(): MeshBuilder { return worldBusLod(d2uSpec()); }
export function cobus3000(p?: ParamValues): MeshBuilder { return worldBus(cobusSpec(p)); }
export function cobus3000Lod(p?: ParamValues): MeshBuilder { return worldBusLod(cobusSpec(p)); }
export function volvo9700(p?: ParamValues): MeshBuilder { return worldBus(volvo9700Spec(p)); }
export function volvo9700Lod(p?: ParamValues): MeshBuilder { return worldBusLod(volvo9700Spec(p)); }
export function vanHoolA330(p?: ParamValues): MeshBuilder { return worldBus(a330Spec(p)); }
export function vanHoolA330Lod(p?: ParamValues): MeshBuilder { return worldBusLod(a330Spec(p)); }
export function vanHoolAstromega(p?: ParamValues): MeshBuilder { return worldBus(astromegaSpec(p)); }
export function vanHoolAstromegaLod(p?: ParamValues): MeshBuilder { return worldBusLod(astromegaSpec(p)); }
export function vdlCitea(p?: ParamValues): MeshBuilder { return worldBus(citeaSpec(p)); }
export function vdlCiteaLod(p?: ParamValues): MeshBuilder { return worldBusLod(citeaSpec(p)); }
export function irisbusCitelis(p?: ParamValues): MeshBuilder { return worldBus(citelisSpec(p)); }
export function irisbusCitelisLod(p?: ParamValues): MeshBuilder { return worldBusLod(citelisSpec(p)); }
export function heuliezGx337(p?: ParamValues): MeshBuilder { return worldBus(gx337Spec(p)); }
export function heuliezGx337Lod(p?: ParamValues): MeshBuilder { return worldBusLod(gx337Spec(p)); }
export function renaultPr100(p?: ParamValues): MeshBuilder { return worldBus(pr100Spec(p)); }
export function renaultPr100Lod(p?: ParamValues): MeshBuilder { return worldBusLod(pr100Spec(p)); }
export function ivecoCrossway(p?: ParamValues): MeshBuilder { return worldBus(crosswaySpec(p)); }
export function ivecoCrosswayLod(p?: ParamValues): MeshBuilder { return worldBusLod(crosswaySpec(p)); }
export function irizarI8(p?: ParamValues): MeshBuilder { return worldBus(i8Spec(p)); }
export function irizarI8Lod(p?: ParamValues): MeshBuilder { return worldBusLod(i8Spec(p)); }
export function solarisUrbino12e(p?: ParamValues): MeshBuilder { return worldBus(urbino12eSpec(p)); }
export function solarisUrbinoIv(p?: ParamValues): MeshBuilder { return worldBus(urbinoIvSpec(p)); }
export function solarisUrbinoIvLod(p?: ParamValues): MeshBuilder { return worldBusLod(urbinoIvSpec(p)); }
export function solarisUrbino12eLod(p?: ParamValues): MeshBuilder { return worldBusLod(urbino12eSpec(p)); }
export function karosaSm11(p?: ParamValues): MeshBuilder { return worldBus(sm11Spec(p)); }
export function karosaSm11Lod(p?: ParamValues): MeshBuilder { return worldBusLod(sm11Spec(p)); }
export function tedomC12(p?: ParamValues): MeshBuilder { return worldBus(c12Spec(p)); }
export function tedomC12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(c12Spec(p)); }
export function skoda24tr(p?: ParamValues): MeshBuilder { return worldBus(skoda24trSpec(p)); }
export function skoda24trLod(p?: ParamValues): MeshBuilder { return worldBusLod(skoda24trSpec(p)); }
export function skoda24trCitelis(p?: ParamValues): MeshBuilder { return worldBus(skoda24trCitelisSpec(p)); }
export function skoda24trCitelisLod(p?: ParamValues): MeshBuilder { return worldBusLod(skoda24trCitelisSpec(p)); }
export function skoda25tr(p?: ParamValues): MeshBuilder { return worldBus(skoda25trSpec(p)); }
export function skoda25trLod(p?: ParamValues): MeshBuilder { return worldBusLod(skoda25trSpec(p)); }
export function tedomKronos(p?: ParamValues): MeshBuilder { return worldBus(kronosSpec(p)); }
export function tedomKronosLod(p?: ParamValues): MeshBuilder { return worldBusLod(kronosSpec(p)); }
export function skoda30tr(p?: ParamValues): MeshBuilder { return worldBus(skoda30trSpec(p)); }
export function skoda30trLod(p?: ParamValues): MeshBuilder { return worldBusLod(skoda30trSpec(p)); }
export function karosaAxer(p?: ParamValues): MeshBuilder { return worldBus(axerSpec(p)); }
export function karosaAxerLod(p?: ParamValues): MeshBuilder { return worldBusLod(axerSpec(p)); }
export function sorNb12(p?: ParamValues): MeshBuilder { return worldBus(nb12Spec(p)); }
export function sorNb12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(nb12Spec(p)); }
export function sorCn12(p?: ParamValues): MeshBuilder { return worldBus(cn12Spec(p)); }
export function sorCn12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(cn12Spec(p)); }
export function sorCn85(p?: ParamValues): MeshBuilder { return worldBus(cn85Spec(p)); }
export function sorCn85Lod(p?: ParamValues): MeshBuilder { return worldBusLod(cn85Spec(p)); }
export function sorNs(p?: ParamValues): MeshBuilder { return worldBus(nsSpec(p)); }
export function sorNsLod(p?: ParamValues): MeshBuilder { return worldBusLod(nsSpec(p)); }
export function irisbusCrosswayLe(p?: ParamValues): MeshBuilder { return worldBus(crosswayLeSpec(p)); }
export function irisbusCrosswayLeLod(p?: ParamValues): MeshBuilder { return worldBusLod(crosswayLeSpec(p)); }
export function ikarus55(): MeshBuilder { return worldBus(ikarus55Spec()); }
export function ikarus55Lod(): MeshBuilder { return worldBusLod(ikarus55Spec()); }
export function laz695(): MeshBuilder { return worldBus(laz695Spec()); }
export function laz695Lod(): MeshBuilder { return worldBusLod(laz695Spec()); }
export function liaz677(): MeshBuilder { return worldBus(liaz677Spec()); }
export function liaz677Lod(): MeshBuilder { return worldBusLod(liaz677Spec()); }
export function liaz5292(): MeshBuilder { return worldBus(liaz5292Spec()); }
export function liaz5292Lod(): MeshBuilder { return worldBusLod(liaz5292Spec()); }
export function ziu9(): MeshBuilder { return worldBus(ziu9Spec()); }
export function ziu9Lod(): MeshBuilder { return worldBusLod(ziu9Spec()); }

// ---------------------------------------------------------------------------
// the designs

/** The batch, in the list's order (docs/specs/2026-11-05-world-vehicle-fleet-list.md). */
export const WORLD_BUS_SPECS_2: readonly WorldBus[] = [
  { id: "veh-leyland-atlantean", title: "Leyland Atlantean", spec: atlanteanSpec, build: leylandAtlantean, buildLod: leylandAtlanteanLod, params: ATLANTEAN_PARAMS, finishParams: ["livery"], game: g(9.5, 127, 70), references: "leyland-atlantean" },
  { id: "veh-bristol-lodekka", title: "Bristol Lodekka", spec: lodekkaSpec, build: bristolLodekka, buildLod: bristolLodekkaLod, params: LODEKKA_PARAMS, finishParams: ["livery"], game: g(8.0, 84, 60), references: "bristol-lodekka" },
  { id: "veh-plaxton-panorama", title: "Plaxton Panorama Elite", spec: panoramaSpec, build: plaxtonPanorama, buildLod: plaxtonPanoramaLod, params: PANORAMA_PARAMS, finishParams: ["livery"], game: g(9.5, 130, 100), references: "plaxton-panorama" },
  { id: "veh-mb-o302", title: "Mercedes-Benz O 302", spec: o302Spec, build: mbO302, buildLod: mbO302Lod, params: O302_PARAMS, finishParams: ["livery"], game: g(10.0, 147, 100), references: "mb-o302" },
  { id: "veh-man-sl200", title: "MAN SL 200", spec: sl200Spec, build: manSl200, buildLod: manSl200Lod, params: SL200_PARAMS, finishParams: ["livery"], game: g(10.0, 141, 70), references: "man-sl200" },
  { id: "veh-neoplan-cityliner", title: "Neoplan Cityliner", spec: cityliner1Spec, build: neoplanCityliner, buildLod: neoplanCitylinerLod, game: g(13.0, 260, 100), references: "neoplan-cityliner" },
  { id: "veh-bussing-d2u", title: "Bussing D2U", spec: d2uSpec, build: bussingD2u, buildLod: bussingD2uLod, game: g(10.0, 110, 60), references: "bussing-d2u" },
  { id: "veh-cobus-3000", title: "Cobus 3000", spec: cobusSpec, build: cobus3000, buildLod: cobus3000Lod, params: COBUS_PARAMS, finishParams: ["livery"], game: g(13.0, 185, 50), references: "cobus-3000" },
  { id: "veh-volvo-9700", title: "Volvo 9700", spec: volvo9700Spec, build: volvo9700, buildLod: volvo9700Lod, params: VOLVO9700_PARAMS, finishParams: ["livery"], game: g(13.0, 309, 100), references: "volvo-9700" },
  { id: "veh-van-hool-a330", title: "Van Hool A330", spec: a330Spec, build: vanHoolA330, buildLod: vanHoolA330Lod, params: A330_PARAMS, finishParams: ["livery"], game: g(11.0, 191, 80), references: "van-hool-a330" },
  { id: "veh-van-hool-astromega", title: "Van Hool TX Astromega", spec: astromegaSpec, build: vanHoolAstromega, buildLod: vanHoolAstromegaLod, params: ASTROMEGA_PARAMS, finishParams: ["livery"], game: g(19.0, 375, 100), references: "van-hool-astromega" },
  { id: "veh-vdl-citea", title: "VDL Citea", spec: citeaSpec, build: vdlCitea, buildLod: vdlCiteaLod, params: CITEA_PARAMS, finishParams: ["livery"], game: g(10.5, 210, 80), references: "vdl-citea" },
  { id: "veh-irisbus-citelis", title: "Irisbus Citelis", spec: citelisSpec, build: irisbusCitelis, buildLod: irisbusCitelisLod, params: CITELIS_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.6, 213, 80, [{ params: { length: "18" }, weight: 16.5, power: 228 }]), references: "irisbus-citelis" },
  { id: "veh-heuliez-gx337", title: "Heuliez GX 337", spec: gx337Spec, build: heuliezGx337, buildLod: heuliezGx337Lod, params: GX337_PARAMS, finishParams: ["livery"], game: g(11.5, 213, 80), references: "heuliez-gx337" },
  { id: "veh-renault-pr100", title: "Renault PR100", spec: pr100Spec, build: renaultPr100, buildLod: renaultPr100Lod, params: PR100_PARAMS, finishParams: ["livery"], game: g(10.0, 154, 75), references: "renault-pr100" },
  { id: "veh-iveco-crossway", title: "Iveco Crossway", spec: crosswaySpec, build: ivecoCrossway, buildLod: ivecoCrosswayLod, params: CROSSWAY_PARAMS, finishParams: ["livery"], game: g(11.5, 265, 100), references: "iveco-crossway" },
  { id: "veh-irizar-i8", title: "Irizar i8", spec: i8Spec, build: irizarI8, buildLod: irizarI8Lod, params: I8_PARAMS, finishParams: ["livery"], game: g(14.5, 375, 100), references: "irizar-i8" },
  { id: "veh-solaris-urbino-12e", title: "Solaris Urbino 12 Electric", spec: urbino12eSpec, build: solarisUrbino12e, buildLod: solarisUrbino12eLod, params: URBINO12E_PARAMS, finishParams: ["livery"], game: g(13.0, 160, 70), references: "solaris-urbino-12e" },
  { id: "veh-solaris-urbino-iv", title: "Solaris Urbino IV", spec: urbinoIvSpec, build: solarisUrbinoIv, buildLod: solarisUrbinoIvLod, params: URBINO_IV_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(10.9, 209, 80, [{ params: { drive: "cng" }, weight: 11.6, power: 239 }, { params: { drive: "electric" }, weight: 13.3, power: 160 }, { params: { length: "18" }, weight: 16.4, power: 239 }, { params: { length: "18", drive: "cng" }, weight: 17.3, power: 239 }, { params: { length: "18", drive: "electric" }, weight: 19.0, power: 240 }]), references: "solaris-urbino-iv" },
  { id: "veh-karosa-sm11", title: "Karosa SM 11", spec: sm11Spec, build: karosaSm11, buildLod: karosaSm11Lod, params: SM11_PARAMS, finishParams: ["livery"], game: g(9.0, 154, 70), references: "karosa-sm11" },
  { id: "veh-tedom-c12", title: "TEDOM C 12", spec: c12Spec, build: tedomC12, buildLod: tedomC12Lod, params: C12_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.6, 210, 80, [{ params: { fuel: "diesel" }, weight: 10.9 }]), references: "tedom-c12" },
  { id: "veh-skoda-24tr", title: "Skoda 24Tr", spec: skoda24trSpec, build: skoda24tr, buildLod: skoda24trLod, params: SKODA24TR_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.5, 210, 65), references: "skoda-24tr" },
  { id: "veh-skoda-24tr-citelis", title: "Skoda 24Tr Citelis", spec: skoda24trCitelisSpec, build: skoda24trCitelis, buildLod: skoda24trCitelisLod, params: SKODA24TR_CITELIS_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.5, 210, 65), references: "skoda-24tr-citelis" },
  { id: "veh-skoda-25tr", title: "Skoda 25Tr", spec: skoda25trSpec, build: skoda25tr, buildLod: skoda25trLod, params: SKODA25TR_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(17.7, 240, 65), references: "skoda-25tr" },
  { id: "veh-tedom-kronos-123", title: "TEDOM Kronos 123", spec: kronosSpec, build: tedomKronos, buildLod: tedomKronosLod, params: KRONOS_PARAMS, lodTriangles: 200, game: g(11.3, 210, 80, [{ params: { fuel: "diesel" }, weight: 10.7 }]), references: "tedom-kronos-123" },
  { id: "veh-skoda-30tr", title: "Skoda 30Tr", spec: skoda30trSpec, build: skoda30tr, buildLod: skoda30trLod, params: SKODA30TR_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(10.8, 160, 65), references: "skoda-30tr" },
  { id: "veh-karosa-axer", title: "Karosa Axer", spec: axerSpec, build: karosaAxer, buildLod: karosaAxerLod, params: AXER_PARAMS, lodTriangles: 200, game: g(11.4, 228, 100), references: "karosa-axer" },
  { id: "veh-sor-nb12", title: "SOR NB 12", spec: nb12Spec, build: sorNb12, buildLod: sorNb12Lod, params: NB12_PARAMS, finishParams: ["livery"], game: g(11.0, 213, 80), references: "sor-nb12" },
  { id: "veh-sor-cn12", title: "SOR CN 12", spec: cn12Spec, build: sorCn12, buildLod: sorCn12Lod, params: CN12_PARAMS, finishParams: ["livery"], game: g(9.7, 194, 90, [{ params: { fuel: "cng" }, weight: 10.5, power: 213 }, { params: { version: "bn" }, weight: 8.8 }, { params: { version: "bn", fuel: "cng" }, weight: 9.6, power: 213 }]), references: "sor-cn12" },
  { id: "veh-sor-cn85", title: "SOR CN 8.5", spec: cn85Spec, build: sorCn85, buildLod: sorCn85Lod, params: CN85_PARAMS, finishParams: ["livery"], game: g(7.8, 137, 100), references: "sor-cn85" },
  { id: "veh-sor-ns", title: "SOR NS", spec: nsSpec, build: sorNs, buildLod: sorNsLod, params: NS_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.2, 210, 80, [{ params: { fuel: "cng" }, weight: 11.9, power: 213 }, { params: { length: "18" }, weight: 16.9, power: 243 }, { params: { length: "18", fuel: "cng" }, weight: 17.8, power: 265 }]), references: "sor-ns" },
  { id: "veh-irisbus-crossway-le", title: "Irisbus Crossway LE", spec: crosswayLeSpec, build: irisbusCrosswayLe, buildLod: irisbusCrosswayLeLod, params: CROSSWAY_LE_PARAMS, game: g(10.9, 213, 90), references: "irisbus-crossway-le" },
  { id: "veh-ikarus-55", title: "Ikarus 55", spec: ikarus55Spec, build: ikarus55, buildLod: ikarus55Lod, game: g(8.0, 107, 90), references: "ikarus-55" },
  { id: "veh-laz-695", title: "LAZ-695", spec: laz695Spec, build: laz695, buildLod: laz695Lod, game: g(7.4, 110, 70), references: "laz-695" },
  { id: "veh-liaz-677", title: "LiAZ-677", spec: liaz677Spec, build: liaz677, buildLod: liaz677Lod, game: g(8.4, 132, 70), references: "liaz-677" },
  { id: "veh-liaz-5292", title: "LiAZ-5292", spec: liaz5292Spec, build: liaz5292, buildLod: liaz5292Lod, game: g(11.6, 180, 80), references: "liaz-5292" },
  { id: "veh-ziu-9", title: "ZiU-9", spec: ziu9Spec, build: ziu9, buildLod: ziu9Lod, game: g(10.4, 110, 68), references: "ziu-9" },
];

export const WORLD_BUSES_2: ProceduralDesign[] = WORLD_BUS_SPECS_2.map(worldBusDesign);
