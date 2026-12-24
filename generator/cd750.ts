// The CKD T 478.x Bo'Bo' diesel-electric locomotives of CSD / CD: the T 478.3
// "Brejlovec" (CD 753, rebuilt with electric train heating as the 750) and the
// T 478.4 (CD 754) on one body -- this design, `livery`. The T 478.1 "Bardotka"
// (CD 751, rebuilt as the 749) has its own body and is its own design, cd749.ts.
//
// The Brejlovec is drawn by cd750Loco.ts from the body and running gear of cd750Body.ts and
// cd750Under.ts, measured on photographs; this module holds its liveries, each read from a
// photograph of the engine whose number it carries (assets/cd-750/SOURCES.md).

import type { MeshBuilder } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { paint } from "./dieselParts.ts";
import { cdCargo7537, cdCargo7537Lod } from "./cdCargo7537.ts";
import type { BrejlovecLivery } from "./cd750Body.ts";
import { brejlovecLod, buildBrejlovec } from "./cd750Loco.ts";

const C = (hex: string) => paint(hex);

export const CD750_LIVERIES = {
  // 750 330-3 in Plzen, 1997: the grey nose over a yellow foot, everything above the windows and the
  // frame a green that is nearly black, the plough black and white, light strips on the buffer heads
  cd750: {
    title: "CD 750",
    source: "cd_750",
    photo: "photo-16-05-97-plzen-hl-n-750-330-33326198386.jpg",
    body: "brejlovec",
    cls: "750",
    number: runningNumber("750", "330"),
    numberSource: "750 330-3, photographed in this livery (photo-16-05-97-plzen-hl-n-750-330-33326198386.jpg)",
    palette: { green: C("#2a463d"), greenDark: C("#24352f"), greenRoof: paint("#2b3834", 0.7), grey: C("#c3c4c6"), yellow: C("#f1c62a") },
    face: [[1.65, 2.0, "yellow"], [2.0, 2.7, "grey"], [2.7, 3.5, "green"]],
    cab: [[1.65, 2.0, "yellow"], [2.0, 2.7, "grey"], [2.7, 3.46, "green"], [3.46, 3.5, "greenRoof"]],
    side: [[1.65, 2.7, "grey"], [2.7, 3.34, "green"], [3.34, 3.5, "greenRoof"]],
    dome: "greenRoof",
    roof: "greenRoof",
    hood: "greenRoof",
    screen: "white",
    field: "black",
    fairing: "greenRoof",
    frame: "greenDark",
    plough: "white",
    ploughStripes: "black",
    sweep: "yellow",
    shutters: "open",
    emblem: "black",
    plate: "plate",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
    bufferEdge: "white",
  },
  // 750 308-9: red with the yellow sweep, a stone-coloured roof and light grey running gear
  cd750No308: {
    title: "CD 750 308",
    source: "cd_750_308",
    body: "brejlovec",
    cls: "750",
    number: runningNumber("750", "308"),
    numberSource: "750 308-9, photographed in this livery (railpictures.net 217363, looked at only) and the vlakosimdb model's name",
    palette: { red: C("#cb2114"), stone: paint("#b8ae95", 0.65), yellow: C("#f3da33"), gearGrey: paint("#b5ad93", 0.7) },
    face: [[1.65, 2.0, "yellow"], [2.0, 3.5, "red"]],
    cab: [[1.65, 2.0, "yellow"], [2.0, 3.46, "red"], [3.46, 3.5, "stone"]],
    side: [[1.65, 3.34, "red"], [3.34, 3.5, "stone"]],
    dome: "stone",
    roof: "stone",
    hood: "stone",
    screen: "white",
    field: "black",
    fairing: "white",
    frame: "red",
    plough: "red",
    sweep: "yellow",
    redOutside: true,
    shutters: "shut",
    emblem: "black",
    noseEmblem: "white",
    emblemPanel: "yellow",
    plate: "red",
    plateInk: "white",
    gear: "gearGrey",
    tank: "gearGrey",
    bogieEdge: "white",
    badge: "red",
    rails: "red",
  },
  // 753 286-4: red with one orange-yellow band under the windows, a white frame, a red plough
  // with its yellow foot in two pieces, the plate red like the frame and no emblem yet (1994)
  cd753: {
    title: "CD 753",
    source: "cd_753",
    photo: "photo-753-286-front.jpg",
    body: "brejlovec",
    cls: "753",
    number: runningNumber("753", "286"),
    numberSource: "753 286-4, photographed in this livery (photo-753-286-front.jpg)",
    palette: { red: C("#c01f27"), redFrame: C("#ad1f27"), cream: C("#eda62b"), roofBrown: paint("#83796d", 0.7), redField: C("#8a1c24") },
    face: [[1.65, 1.98, "red"], [1.98, 2.64, "cream"], [2.64, 3.5, "red"]],
    cab: [[1.65, 1.98, "red"], [1.98, 2.64, "cream"], [2.64, 3.46, "red"], [3.46, 3.5, "roofBrown"]],
    side: [[1.65, 1.98, "red"], [1.98, 2.64, "cream"], [2.64, 3.34, "red"], [3.34, 3.5, "roofBrown"]],
    dome: "roofBrown",
    roof: "roofBrown",
    hood: "roofBrown",
    screen: "white",
    field: "redField",
    fairing: "white",
    frame: "redFrame",
    plough: "redFrame",
    ploughFoot: "hazard",
    ploughFootSplit: true,
    redOutside: true,
    shutters: "open",
    plate: "redFrame",
    bufferEdge: "white",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
  },
  // 754 046-1 at Nedvedice: red, a yellow band and a yellow windscreen frame, a brown-grey cab roof
  // against the grey of the machine room's, the plough striped over a yellow foot
  cd754: {
    title: "CD 754",
    source: "cd_754",
    photo: "photo-754-046-three-quarter.jpg",
    body: "brejlovec",
    cls: "754",
    number: runningNumber("754", "046"),
    numberSource: "754 046-1, photographed in this livery (photo-754-046-three-quarter.jpg)",
    palette: { red: C("#c4232b"), redFrame: C("#b2262f"), yellow: C("#f2bb1d"), slate: paint("#5a504c", 0.7), roofGrey: paint("#8f9293", 0.65), hoodGrey: paint("#5b5a59", 0.7) },
    face: [[1.65, 2.0, "red"], [2.0, 2.64, "yellow"], [2.64, 3.5, "red"]],
    cab: [[1.65, 2.0, "red"], [2.0, 2.64, "yellow"], [2.64, 3.46, "red"], [3.46, 3.5, "slate"]],
    side: [[1.65, 2.0, "red"], [2.0, 2.7, "yellow"], [2.7, 3.34, "red"], [3.34, 3.5, "roofGrey"]],
    dome: "slate",
    roof: "roofGrey",
    hood: "hoodGrey",
    screen: "yellow",
    field: "red",
    fairing: "yellow",
    frame: "redFrame",
    plough: "white",
    ploughStripes: "black",
    ploughFoot: "hazard",
    rails: "red",
    redOutside: true,
    shutters: "open",
    emblem: "black",
    plate: "black",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
  },
  // 754 013-1 at Bucovice: two blues round a cream band, the emblem on a cream panel, a blue plough
  cd754No013: {
    title: "CD 754 013",
    source: "cd_754_013",
    photo: "photo-lokomotiva-754-013-1-v-bucovicich.jpg",
    body: "brejlovec",
    cls: "754",
    number: runningNumber("754", "013"),
    numberSource: "754 013-1, photographed in this livery (photo-lokomotiva-754-013-1-v-bucovicich.jpg)",
    palette: { blue: C("#2b7dbb"), navy: C("#1d4a8f"), cream: C("#dcd6c4"), roofNavy: paint("#2c466c", 0.6) },
    face: [[1.65, 2.0, "blue"], [2.0, 2.66, "cream"], [2.66, 3.5, "blue"]],
    cab: [[1.65, 2.0, "blue"], [2.0, 2.66, "cream"], [2.66, 3.46, "blue"], [3.46, 3.5, "roofNavy"]],
    side: [[1.65, 2.0, "blue"], [2.0, 2.7, "cream"], [2.7, 3.34, "blue"], [3.34, 3.5, "roofNavy"]],
    dome: "roofNavy",
    roof: "roofNavy",
    hood: "roofNavy",
    screen: "white",
    field: "blue",
    fairing: "white",
    frame: "navy",
    plough: "blue",
    ploughFoot: "white",
    redOutside: true,
    shutters: "open",
    emblem: "black",
    emblemPanel: "cream",
    plate: "plate",
    plateInk: "white",
    gear: "gearDark",
    tank: "tankDark",
    bogieEdge: "white",
    badge: "plate",
    frameText: "CZ-\u010CD 92 54 2 754 013-1",
  },
  // CD's current blue on 754 045-3: light blue over a white band (1.65 - 1.95 m, round the noses too),
  // the navy frame, plough and roof, a white line under the machine room's gutter, the white windscreen
  // frame; the white emblem on the noses and with the "Ceske drahy" lettering on the sides; white front
  // plates with blue figures and none on the sides, whose number stands on the frame
  cd754Blue: {
    title: "CD 754 blue",
    photo: "photo-754-045-cd-blue.jpg",
    body: "brejlovec",
    cls: "754",
    number: runningNumber("754", "045"),
    numberSource: "754 045-3, photographed in this livery (photo-754-045-cd-blue.jpg)",
    palette: { skyBlue: C("#2f97e0"), navy: C("#1f3a7a"), cdWhite: C("#eef0f2"), roofNavy: paint("#2c4274", 0.6), domeNavy: paint("#4a4d5c", 0.7) },
    face: [[1.65, 1.95, "cdWhite"], [1.95, 3.5, "skyBlue"]],
    cab: [[1.65, 1.95, "cdWhite"], [1.95, 3.46, "skyBlue"], [3.46, 3.5, "domeNavy"]],
    side: [[1.65, 1.95, "cdWhite"], [1.95, 3.34, "skyBlue"], [3.34, 3.5, "roofNavy"]],
    dome: "domeNavy",
    roof: "roofNavy",
    hood: "roofNavy",
    screen: "cdWhite",
    field: "black",
    fairing: "domeNavy",
    frame: "navy",
    plough: "navy",
    ploughFoot: "cdWhite",
    shutters: "open",
    emblem: "cdWhite",
    plate: "cdWhite",
    plateInk: "navy",
    sidePlate: false,
    gear: "gearDark",
    tank: "tankDark",
    bogieEdge: "white",
    badge: "plate",
    gutter: "cdWhite",
    frameText: "CZ-\u010CD 92 54 2 754 045-3",
    rails: "skyBlue",
    wordmark: { text: "\u010Cesk\u00E9 dr\u00E1hy", mat: "cdWhite", h: 0.17, v: 2.14 },
  },
} as const satisfies Record<string, BrejlovecLivery>;

/** The `livery` value of the CD Cargo 753.7, the rebuild drawn by cdCargo7537.ts. */
export const CD_CARGO_7537 = "cdCargo7537";

export const CD750_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd750",
  values: [
    ...Object.entries(CD750_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
    // the CZ LOKO rebuild for CD Cargo: the same body with its own roof, sides and paint (cdCargo7537.ts)
    { value: CD_CARGO_7537, title: "CD Cargo 753.7" },
  ],
}];


/** The default livery's running number. */
export const CD750_NUMBER = CD750_LIVERIES.cd750.number;

/** The CD 750 / 753 / 754 in one of its liveries; the default is a CD 750 in green and grey. */
export function cd750(params?: ParamValues): MeshBuilder {
  const { livery: key } = resolveParams(CD750_PARAMS, params);
  if (key === CD_CARGO_7537) return cdCargo7537();
  return buildBrejlovec(CD750_LIVERIES[key as keyof typeof CD750_LIVERIES]);
}

/** The CD 750 / 753 / 754 for distant views (docs/models/lod.md). */
export function cd750Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const { livery: key } = resolveParams(CD750_PARAMS, params);
  if (key === CD_CARGO_7537) return cdCargo7537Lod(params, budget);
  const l: BrejlovecLivery = CD750_LIVERIES[key as keyof typeof CD750_LIVERIES];
  return brejlovecLod({
    palette: l.palette, face: l.face, side: l.side, dome: l.dome, hood: l.hood, screen: l.screen, frame: l.frame, plough: l.plough, tank: l.tank, exhaust: true,
    ...(l.sweep ? { sweep: l.sweep } : {}),
  }, budget);
}
