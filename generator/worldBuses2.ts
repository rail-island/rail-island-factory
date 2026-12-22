// The buses from around the world, second batch (docs/models/world-buses-2.md):
// 25 European city buses, coaches, double-deckers and a trolleybus on the world
// bus kit (worldBusKit.ts) with the first batch's four shapes (worldBuses.ts), each
// at its real size, modelled on the photographs in assets/<references>/ and the
// published figures in each folder's SOURCES.md. The ids are stored in the game's
// saved maps: never rename one.

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import * as refined from "./worldBusRefined.ts";
import { LODEKKA, LODEKKA_TAIL, lodekkaExtras } from "./bristolLodekka.ts";
import * as kl from "./karosaLiaz.ts";
import { D2U, D2U_FACES, d2uExtras } from "./bussingD2u.ts";
import { worldBus, worldBusLod, type WorldBusSpec } from "./worldBusKit.ts";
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
 * with the diesel engine or on CNG, its gas tanks under a long fairing on the roof
 * (a CNG label on the tail). DPO Ostrava's white, blue and yellow (the photographs of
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
  const L = length + 1;
  const base = lowFloor({
    length, width: 2.5, height: 3.0,
    axles: long ? [{ at: 2.71 }, { at: 8.065 }, { at: 14.64, drive: true }] : [{ at: 2.71 }, { at: 8.83, drive: true }],
    doors: long ? [[0.25, 1.55], [5.2, 6.5], [10.25, 11.55], [15.65, 16.95]] : [[0.25, 1.55], [5.25, 6.55], [9.85, 11.15]],
    ...(long ? { bodies: twoBodies(length, 9.55) } : {}),
    livery: { ...l, cngGreen: "#2f9a48", white: "#f4f4f2", housing: "#b9bec4" }, rake: 0.2,
    // (photographs) the skirt up to 0.84 m on the sides, the stripe over it, white up to
    // the windows' sills at 1.3 m; across the nose the skirt dips to 0.62 m under the lamps
    paint: [
      [-1, L, 0.27, 0.62, "skirt"],
      [0.3, L, 0.62, 0.84, "skirt"],
      [0.3, L, 0.84, 0.9, "stripe"],
      [-1, 0.3, 0.62, 0.68, "stripe"],
      [0.3, length - 0.2, 1.24, 2.81, "band"],
      [-1, 0.3, 1.06, 2.81, "band"],
      [-1, length - 0.2, 2.81, 2.9, "edge"],
    ],
  });
  return {
    ...base,
    pane: { ...base.pane, glass: [1.3, base.eave - 0.12] },
    screen: { ...base.screen, y0: 1.12 },
    lamps: { kind: "corner", y0: 0.56, y1: 0.96, w: 0.5 },
    grille: [0.99, 1.03, 0.42],
    finish: { bumper: false, badge: { y: 0.6, r: 0.07 }, wipers: [[-1.0, 1.02, 6], [0.04, 1.02, 6]] },
    detail: true,
    extras: (c, s) => refined.citelis(c, s, { long, cng }),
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
 * The TEDOM C 12 (assets/tedom-c12/): TEDOM's low-floor city bus of 2007-2012, built in
 * Trebic on the Kronos 123: low floor the whole length, three double doors, the engine in
 * a tower in the right rear corner. The C 12 G (default) carries its CNG bottles on the
 * roof under one long fairing behind the air conditioner; the diesel C 12 D has the
 * conditioner alone. DPMLJ Liberec's cream with the green roof and the yellow and green
 * lines along the skirt, Jablonec's plain white and DPB Bratislava's red with the white
 * roof and the coloured squares over the wheels (the photographs).
 */
export const C12_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "liberec", values: [{ value: "liberec", title: "DPMLJ Liberec" }, { value: "jablonec", title: "DPMLJ Jablonec" }, { value: "bratislava", title: "DPB Bratislava" }] },
  { name: "fuel", title: "Fuel", default: "cng", values: [{ value: "cng", title: "CNG" }, { value: "diesel", title: "Diesel" }] },
];

export function c12Spec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(C12_PARAMS, p);
  const cng = v.fuel === "cng";
  const l = pick(C12_PARAMS, {
    liberec: { body: "#eeece2", skirt: "#14725c", stripe: "#f2c21b", nose: "#5c6166", band: "#15181c", pod: "#14725c", cool: "#eeece2", sqA: "#eeece2", sqB: "#eeece2", sqC: "#eeece2" },
    jablonec: { body: "#f3f4f2", skirt: "#f3f4f2", stripe: "#f3f4f2", nose: "#f3f4f2", band: "#15181c", pod: "#f3f4f2", cool: "#f3f4f2", sqA: "#f3f4f2", sqB: "#f3f4f2", sqC: "#f3f4f2" },
    bratislava: { body: "#d8262b", skirt: "#d8262b", stripe: "#d8262b", nose: "#d8262b", band: "#15181c", pod: "#ecebe6", cool: "#d8262b", sqA: "#3d8fd6", sqB: "#f4f4f2", sqC: "#e9b21c" },
  }, p);
  // 12.03 x 2.55 m, wheelbase 6.02 m, front overhang 2.61 m, 3.35 m high over the CNG
  // fairing (Czech Wikipedia); the body about 3.0 m. Doors (side views): ahead of the front
  // axle, in the middle and behind the rear axle, the engine tower behind the last.
  const length = 12.03;
  const L = length + 1;
  const height = 3.0;
  const eave = height - 0.13;
  const base = lowFloor({
    length, width: 2.55, height,
    axles: [{ at: 2.61 }, { at: 8.63, drive: true }],
    doors: [[0.25, 1.5], [4.75, 6.0], [9.25, 10.45]],
    // the windscreen nearly upright, a little raked under the display's cap
    livery: { ...l, cngGreen: "#2f9a48", white: "#f4f4f2" }, rake: 0.15,
    // (photographs) Liberec: a green skirt with a yellow line over it, the nose dark grey
    // under the lamps; every livery: the black window band, the windscreen's surround
    // black up to the cap. Bratislava: coloured squares over the rear wheels' arches.
    paint: [
      [-1, 0.3, 0.27, 0.74, "nose"],
      [0.3, L, 0.27, 0.46, "skirt"],
      [0.3, L, 0.46, 0.56, "stripe"],
      [0.3, length - 0.25, 1.08, eave - 0.06, "band"],
      [-1, 0.3, 1.1, eave - 0.06, "band"],
      // (body-coloured on the other liveries, so every livery paints the same bands)
      [7.45, 7.7, 0.7, 0.95, "sqA"], [7.75, 7.95, 0.95, 1.15, "sqB"], [7.15, 7.4, 0.95, 1.15, "sqC"],
      [9.95, 10.2, 0.6, 0.85, "sqB"], [10.6, 10.85, 0.75, 1.0, "sqA"], [10.9, 11.15, 0.5, 0.75, "sqC"],
      [11.25, 11.5, 0.85, 1.05, "sqB"], [11.55, 11.8, 0.6, 0.85, "sqA"],
    ],
  });
  return {
    ...base,
    pane: { ...base.pane, glass: [1.12, base.eave - 0.12] },
    screen: { ...base.screen, y0: 1.0 },
    lamps: { kind: "corner", y0: 0.58, y1: 0.78, w: 0.42 },
    grille: [0.84, 0.92, 0.42],
    back: { ...base.back, window: [1.95, base.eave - 0.35, 0.9] },
    finish: { bumper: false, badge: { y: 0.66, r: 0.06 }, wipers: [[-1.0, 1.04, 6], [0.04, 1.04, 6]] },
    detail: true,
    extras: (c, s) => refined.tedomC12(c, s, { cng }),
  };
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
  const x = v.length === "123" ? 0.3 : 0;
  const l = pick(CN12_PARAMS, {
    arriva: { body: "#ece5c8", skirt: "#00a3a8", stripe: "#f2c418", line: "#00a3a8", upper: "#ece5c8", band: "#15181c", pod: "#ece5c8", nose: "#00a3a8", cove: "#00a3a8" },
    arrivaMorava: { body: "#d42a32", skirt: "#8c9196", stripe: "#3a3d40", line: "#8c9196", upper: "#d42a32", band: "#15181c", pod: "#d42a32", nose: "#8c9196", cove: "#d42a32" },
    transdev: { body: "#f3f4f1", skirt: "#f3f4f1", stripe: "#f3f4f1", line: "#f3f4f1", upper: "#f3f4f1", band: "#15181c", pod: "#f3f4f1", nose: "#9aa0a6", cove: "#f3f4f1" },
    csadSemily: { body: "#eff0ee", skirt: "#d3d6d8", stripe: "#d3d6d8", line: "#2a4f9c", upper: "#1f8a4c", band: "#15181c", pod: "#f3f4f2", nose: "#d3d6d8", cove: "#eff0ee" },
  }, p);
  // 11.97 x 2.55 m (the 12,3 0.3 m longer between the axles; approx., read off side views).
  // Low entry: the low front saloon 2.9 m high, the raised rear over the engine 3.12 m, its
  // roof stepping up in one slope over the middle door (a deck on the roof) and its windows
  // reaching higher; the windows stop 0.4 m short of the tail. The CN 12: axles at 2.3 and
  // 8.8 m, doors at the nose and in the middle; the BN 12: axles at 2.6 and 9.0 m, its front
  // door wider of the nose, the middle one further back, a third behind the rear axle.
  const length = 11.97 + x;
  const L = length + 1;
  const height = 2.9;
  const top = 3.12;
  const eave = height - 0.13;
  const axles = city ? [2.6, 9.0 + x] : [2.3, 8.8 + x];
  const doors: Array<[number, number]> = city
    ? [[0.6, 1.5], [6.65, 8.05], [9.65 + x, 10.9 + x]]
    : [[0.55, 1.45], [6.2, 7.6]];
  const step = doors[1]![0] + 0.05;
  const crown = step + 1.4;
  const base = lowFloor({
    length, width: 2.55, height,
    axles: [{ at: axles[0]! }, { at: axles[1]!, drive: true }],
    doors,
    // the windscreen leans back about 20 degrees: 0.55 m over its height (side views), the front door behind its pillar
    livery: l, rake: 0.55,
    // (photographs) Arriva: turquoise up to the sills behind the front door, the yellow
    // line through it, and over the windows; across the nose turquoise under the head lamps
    // only. CSAD Semily: a green line over a blue one under the windows. Behind the step's
    // slope the window band runs up the raised rear's side, the cove over it.
    paint: [
      [-1, 0.32, 0.27, 0.64, "nose"],
      [0.32, L, 0.27, 1.12, "skirt"],
      [0.32, L, 0.8, 0.85, "stripe"],
      [0.32, L, 1.06, 1.12, "line"],
      [0.32, L, 1.12, 1.18, "upper"],
      [0.3, crown, 1.22, eave - 0.06, "band"],
      [crown, length - 0.4, 1.22, top - 0.18, "band"],
      [-1, 0.3, 1.08, eave - 0.06, "band"],
      [1.3, crown, eave - 0.06, eave + 0.04, "cove"],
      [crown, L, top - 0.18, top - 0.1, "cove"],
    ],
  });
  return {
    ...base,
    floor: 0.36, belt: 1.2,
    front: { ...base.front, from: 1.05 },
    pane: { ...base.pane, glass: [1.25, base.eave - 0.1] },
    windows: [[0.5, length - 0.4]],
    screen: { ...base.screen, y0: 1.08 },
    lamps: { kind: "corner", y0: 0.6, y1: 0.82, w: 0.42 },
    grille: [0.84, 0.9, 0.5],
    back: { ...base.back, window: [1.9, top - 0.4, 0.9] },
    deck: { from: step, to: length, height: top, windows: [], pitch: 1.4, ramp: 1.4 },
    detail: true,
    extras: (c, s) => refined.sorCn12(c, s, { cng, crown }),
  };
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
  // body: the sides; skirt: the lower sides; line: the stripe over the skirt; smile: the
  // band across the nose; housing: the lamp pods; roofEdge: the cove over the windows
  const l = pick(NS_PARAMS, {
    dpmlj: { body: "#f3f4f2", skirt: "#1d4f9e", line: "#f2c312", smile: "#1d4f9e", housing: "#c9cdd1", roofEdge: "#f3f4f2", band: "#15181c", pod: "#f3f4f2", face: "#15181c" },
    dpb: { body: "#d8261f", skirt: "#d8261f", line: "#d8261f", smile: "#c9cdd1", housing: "#c9cdd1", roofEdge: "#d8261f", band: "#15181c", pod: "#d8261f", face: "#15181c" },
    dpmk: { body: "#f3f4f2", skirt: "#0a6cb4", line: "#0a6cb4", smile: "#0a6cb4", housing: "#c9cdd1", roofEdge: "#f3f4f2", band: "#15181c", pod: "#f3f4f2", face: "#15181c" },
    pmdp: { body: "#f3f4f2", skirt: "#d6202b", line: "#d6202b", smile: "#d6202b", housing: "#c9cdd1", roofEdge: "#d6202b", band: "#15181c", pod: "#f3f4f2", face: "#15181c" },
  }, p);
  // 12.0 x 2.55 x 3.05 m (CNG 3.35), axles 2.75 / 8.65; the NS 18 18.75 m, axles 2.75 /
  // 7.9 / 15.1 with the joint at 10.3 (approx., read off the photographs' side views).
  const length = long ? 18.75 : 12.0;
  const L = length + 1;
  const height = 3.05;
  const eave = height - 0.13;
  const base = lowFloor({
    length, width: 2.55, height,
    axles: long ? [{ at: 2.75 }, { at: 7.9 }, { at: 15.1, drive: true }] : [{ at: 2.75 }, { at: 8.65, drive: true }],
    doors: long ? [[0.3, 1.6], [5.1, 6.4], [11.4, 12.7], [16.4, 17.7]] : [[0.3, 1.6], [5.0, 6.3], [9.75, 11.05]],
    ...(long ? { bodies: twoBodies(length, 10.3) } : {}),
    livery: { ...l, cngGreen: "#2f9a48", white: "#f4f4f2", marker: "#ff9a2e", panel: "#dfe1e0" },
    rake: 0.3,
    paint: [
      // the black face (the chevron, the pods and the bowl stand on it: refined.sorNs)
      [-1, 0.3, 0.27, eave - 0.06, "face"],
      // the sides: the skirt, the line over it, the window band, the cove
      [0.3, L, 0.27, 0.55, "skirt"],
      [0.3, L, 0.93, 0.99, "line"],
      [0.3, length - 0.2, 1.06, eave - 0.06, "band"],
      [0.3, L, eave - 0.06, eave + 0.04, "roofEdge"],
    ],
  });
  return {
    ...base,
    pane: { ...base.pane, glass: [1.1, base.eave - 0.1] },
    // the tall windscreen over the black face, the route display inside its top
    screen: { ...base.screen, y0: 1.0, y1: eave - 0.1, sign: [eave - 0.42, eave - 0.16] },
    lamps: { kind: "corner", y0: 0.5, y1: 0.8, w: 0.46 },
    // the window and the louvre are drawn with the tail (refined.sorNs)
    back: { lamps: 1.0 },
    finish: { nose: false, tail: false, wipers: [[-1.0, 0.9, 6], [0.04, 0.9, 6]] },
    detail: true,
    extras: (c, s) => refined.sorNs(c, s, { long, cng }),
  };
}

/**
 * The Irisbus Crossway LE (assets/irisbus-crossway-le/): Irisbus's low-entry bus of 2007 on
 * (an Iveco Crossway LE after 2013), low floor from the nose to the middle door and the rear
 * raised over the engine under the same level roof. Its doors are narrow: a single-leaf door
 * ahead of the front axle and, on the city LE City, a single-leaf third door behind the rear
 * axle; the double middle door stands just ahead of the rear axle on the two-door LE and in
 * the middle of the wheelbase on the LE City. DPMLJ Liberec's white with the blue skirt and the
 * yellow line, DPMB Brno's and DPP Praha's white over red, Veolia Transport's white with the
 * red line - a player's request, the liveries approximate (no photograph of them yet).
 */
export const CROSSWAY_LE_PARAMS: readonly ParamSpec[] = [
  { name: "version", title: "Version", default: "le", values: [{ value: "le", title: "Crossway LE" }, { value: "city", title: "Crossway LE City" }] },
  ...liveryParam(["dpmlj", "DPMLJ Liberec"], ["dpmb", "DPMB Brno"], ["dpp", "DPP Praha"], ["veolia", "Veolia Transport"]),
];

export function crosswayLeSpec(p?: ParamValues): WorldBusSpec {
  const v = resolveParams(CROSSWAY_LE_PARAMS, p);
  const city = v.version === "city";
  // body: the sides; skirt: the lower sides; line: the stripe over the skirt; nose: under the lamps
  const l = pick(CROSSWAY_LE_PARAMS, {
    dpmlj: { body: "#f3f4f2", skirt: "#1d4f9e", line: "#f2c312", nose: "#1d4f9e", band: "#15181c", pod: "#f3f4f2" },
    dpmb: { body: "#f4f4f1", skirt: "#d3252b", line: "#d3252b", nose: "#d3252b", band: "#15181c", pod: "#d9dde0" },
    dpp: { body: "#f4f4f1", skirt: "#c42a26", line: "#8c9196", nose: "#c42a26", band: "#15181c", pod: "#f4f4f1" },
    veolia: { body: "#f3f4f1", skirt: "#d3d6d8", line: "#e2001a", nose: "#e2001a", band: "#15181c", pod: "#f3f4f1" },
  }, p);
  // 12.0 x 2.55 x 3.08 m (3.3 over the air conditioner), axles at 2.65 / 8.7 m (approx.,
  // read off the photographs' side views). Doors: the front one 0.95 m wide, the middle one
  // 1.2 m, the LE City's third 0.95 m.
  const length = 12.0;
  const L = length + 1;
  const height = 3.08;
  const eave = height - 0.13;
  const doors: Array<[number, number]> = city
    ? [[0.45, 1.4], [5.0, 6.2], [9.75, 10.7]]
    : [[0.45, 1.4], [6.6, 7.8]];
  const base = lowFloor({
    length, width: 2.55, height,
    axles: [{ at: 2.65 }, { at: 8.7, drive: true }],
    doors,
    // the windscreen leans back a little, the front door behind its pillar
    livery: l, rake: 0.35,
    paint: [
      [-1, 0.32, 0.27, 0.64, "nose"],
      [0.32, L, 0.27, 0.62, "skirt"],
      [0.32, L, 0.62, 0.7, "line"],
      [0.3, length - 0.4, 1.12, eave - 0.06, "band"],
      [-1, 0.3, 1.08, eave - 0.06, "band"],
    ],
  });
  return {
    ...base,
    floor: 0.36, belt: 1.15,
    front: { ...base.front, from: 1.05 },
    pane: { ...base.pane, glass: [1.18, base.eave - 0.1] },
    windows: [[0.5, length - 0.4]],
    screen: { ...base.screen, y0: 1.04 },
    lamps: { kind: "corner", y0: 0.6, y1: 0.84, w: 0.44 },
    grille: [0.84, 0.92, 0.5],
    back: { ...base.back, window: [1.95, eave - 0.35, 0.9] },
    detail: true,
    extras: refined.crosswayLe,
  };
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
export function solarisUrbino12eLod(p?: ParamValues): MeshBuilder { return worldBusLod(urbino12eSpec(p)); }
export function karosaSm11(p?: ParamValues): MeshBuilder { return worldBus(sm11Spec(p)); }
export function karosaSm11Lod(p?: ParamValues): MeshBuilder { return worldBusLod(sm11Spec(p)); }
export function tedomC12(p?: ParamValues): MeshBuilder { return worldBus(c12Spec(p)); }
export function tedomC12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(c12Spec(p)); }
export function sorNb12(p?: ParamValues): MeshBuilder { return worldBus(nb12Spec(p)); }
export function sorNb12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(nb12Spec(p)); }
export function sorCn12(p?: ParamValues): MeshBuilder { return worldBus(cn12Spec(p)); }
export function sorCn12Lod(p?: ParamValues): MeshBuilder { return worldBusLod(cn12Spec(p)); }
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
  { id: "veh-karosa-sm11", title: "Karosa SM 11", spec: sm11Spec, build: karosaSm11, buildLod: karosaSm11Lod, params: SM11_PARAMS, finishParams: ["livery"], game: g(9.0, 154, 70), references: "karosa-sm11" },
  { id: "veh-tedom-c12", title: "TEDOM C 12", spec: c12Spec, build: tedomC12, buildLod: tedomC12Lod, params: C12_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.6, 210, 80, [{ params: { fuel: "diesel" }, weight: 10.9 }]), references: "tedom-c12" },
  { id: "veh-sor-nb12", title: "SOR NB 12", spec: nb12Spec, build: sorNb12, buildLod: sorNb12Lod, params: NB12_PARAMS, finishParams: ["livery"], game: g(11.0, 213, 80), references: "sor-nb12" },
  { id: "veh-sor-cn12", title: "SOR CN 12", spec: cn12Spec, build: sorCn12, buildLod: sorCn12Lod, params: CN12_PARAMS, finishParams: ["livery"], game: g(10.6, 213, 90, [{ params: { fuel: "cng" }, weight: 11.4, power: 200 }]), references: "sor-cn12" },
  { id: "veh-sor-ns", title: "SOR NS", spec: nsSpec, build: sorNs, buildLod: sorNsLod, params: NS_PARAMS, finishParams: ["livery"], lodTriangles: 200, game: g(11.2, 240, 80, [{ params: { fuel: "cng" }, weight: 11.9, power: 235 }, { params: { length: "18" }, weight: 16.9, power: 265 }, { params: { length: "18", fuel: "cng" }, weight: 17.8, power: 265 }]), references: "sor-ns" },
  { id: "veh-irisbus-crossway-le", title: "Irisbus Crossway LE", spec: crosswayLeSpec, build: irisbusCrosswayLe, buildLod: irisbusCrosswayLeLod, params: CROSSWAY_LE_PARAMS, finishParams: ["livery"], game: g(10.9, 213, 90), references: "irisbus-crossway-le" },
  { id: "veh-ikarus-55", title: "Ikarus 55", spec: ikarus55Spec, build: ikarus55, buildLod: ikarus55Lod, game: g(8.0, 107, 90), references: "ikarus-55" },
  { id: "veh-laz-695", title: "LAZ-695", spec: laz695Spec, build: laz695, buildLod: laz695Lod, game: g(7.4, 110, 70), references: "laz-695" },
  { id: "veh-liaz-677", title: "LiAZ-677", spec: liaz677Spec, build: liaz677, buildLod: liaz677Lod, game: g(8.4, 132, 70), references: "liaz-677" },
  { id: "veh-liaz-5292", title: "LiAZ-5292", spec: liaz5292Spec, build: liaz5292, buildLod: liaz5292Lod, game: g(11.6, 180, 80), references: "liaz-5292" },
  { id: "veh-ziu-9", title: "ZiU-9", spec: ziu9Spec, build: ziu9, buildLod: ziu9Lod, game: g(10.4, 110, 68), references: "ziu-9" },
];

export const WORLD_BUSES_2: ProceduralDesign[] = WORLD_BUS_SPECS_2.map(worldBusDesign);
