// The Skoda 25 kV AC Bo'Bo' electric locomotives of one family as one design with a `livery`
// parameter: the "laminatka" with its glass-fibre body - CSD S 489.0 / CD 230, S 499.0 / CD 240 and
// the CD 340 rebuilt from the 240 for Austria (cd230Body.ts) - and its steel-bodied sister S 499.02 /
// CD 242 (cd242Body.ts). Bogies, beam fittings and roof gear are shared (cd230Gear.ts).
//
// Paint from the native BMPs of vlakosimdb (assets/cd-230/native) and photographs, shapes from
// photographs (assets/cd-230/SOURCES.md). 16.44 m over the buffers, 7.80 m between the bogie
// pivots, 2.80 m bogie wheelbase, 1.25 m wheels. The rear (-X) pantograph is raised.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { side } from "./vehicleParts.ts";
import { LATE, fitLod, lodBogie, lodRoofBox, lodSideBox, windowBands, type LodPart, type LodShell } from "./lodKit.ts";
import { CD163_PALETTE, runningNumber, type Band } from "./cd163.ts";
import { BOGIE_X, HALF_BASE, PANTO_X, WHEEL_R, bogie, pantograph, underframe, type Cd230Livery } from "./cd230Gear.ts";
import { LAM_GRILLE, LAM_SOLE, LAM_WINDOWS, LIP, ROOF_EDGE, WAIST, laminateBody } from "./cd230Body.ts";
import { STEEL_GRILLE, STEEL_ROOF, STEEL_SOLE, STEEL_WINDOWS, steelBody } from "./cd242Body.ts";

export type { Cd230Livery } from "./cd230Gear.ts";

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, metallic: 0.1, roughness });

const PALETTE: Record<string, MaterialSpec> = {
  ...CD163_PALETTE,
  roof: { color: "#63625e", roughness: 0.8 },
  gutter: { color: "#54524f", roughness: 0.8 },
  rim: c("#9da2a4", 0.45), // lamp housings
  surround: c("#a9adac", 0.45), // the moulding round the laminatka's windscreen
  screenFrame: { color: "#b4b9bb", metallic: 0.3, roughness: 0.4 }, // the 242's windscreen frames
  ventStrip: { color: "#b4b9bb", metallic: 0.3, roughness: 0.4 }, // the slotted strips beside them
  lampIron: { color: "#b5b8b8", metallic: 0.3, roughness: 0.45 },
  lightRim: c("#4c4a48", 0.7),
  porthole: c("#d9dad6", 0.45),
  silver: { color: "#b9c0c3", metallic: 0.3, roughness: 0.4 },
  handrail: { color: "#b5b8b8", metallic: 0.3, roughness: 0.45 },
  louvre: { color: "#242628", roughness: 0.85 },
  lipGrille: { color: "#6e7476", roughness: 0.7 },
  slat: { color: "#8f9496", roughness: 0.6 },
  headlamp: { color: "#a7aca8", metallic: 0.1, roughness: 0.25 },
  wheel: { color: "#57524d", metallic: 0.2, roughness: 0.7 },
  steel: { color: "#8a8b8b", metallic: 0.4, roughness: 0.5 },
  lampCover: { color: "#77766c", metallic: 0.1, roughness: 0.3 },
  // the louvred bands, dark with soot; `grilleRib` is their ribs, a shade lighter only: more contrast shimmers in small pictures
  grille: { color: "#35302c", roughness: 0.85 },
  grilleRib: { color: "#3e3833", roughness: 0.8 },
  grilleFrame: c("#3a3633", 0.7),
  tread: c("#c9a93a", 0.6),
  tank: { color: "#7c7a69", roughness: 0.7 },
  reservoir: { color: "#4b4d4e", metallic: 0.1, roughness: 0.6 },
  roofPlate: { color: "#4a4845", roughness: 0.8 },
  roofBox: { color: "#8d877b", roughness: 0.75 },
  roofDuct: { color: "#383532", roughness: 0.85 },
  insulator: { color: "#4e2d25", roughness: 0.35 },
  ceramic: { color: "#d8d7cf", roughness: 0.35 },
  olive: c("#6b6a4a", 0.6),
  busbar: { color: "#a08542", metallic: 0.3, roughness: 0.5 },
  aerial: c("#2c4a63", 0.6),
  pantograph: { color: "#4d555b", metallic: 0.2, roughness: 0.6 },
  pantographArm: { color: "#37393b", metallic: 0.2, roughness: 0.6 },
  drive: { color: "#a68a2e", metallic: 0.1, roughness: 0.6 },
  hazard: c("#dcb21c"),
};

const [LIP_FOOT, LIP_LOW, LIP_RIDGE, LIP_HIGH, LIP_TOP] = LIP;
/** The laminatka's sides over the sole: a colour under the lip, the lip between two painted lines, the waist, the upper colour, the roof. */
const stripes = (sole: string, low: string, line: string, lip: string, waist: string, upper: string): Band[] => [
  [0, 1.6, sole], [1.6, LIP_FOOT, low], [LIP_FOOT, LIP_LOW, line], [LIP_LOW, LIP_HIGH, lip], [LIP_HIGH, LIP_TOP, line],
  [LIP_TOP, WAIST, waist], [WAIST, ROOF_EDGE, upper], [ROOF_EDGE, 4.1, "roof"],
];
/** The laminatka's nose: the lower face, the lip's two facets under and over its ridge, the waist, the upper colour, the roof. */
const nose = (low: string, under: string, over: string, waist: string, upper: string): Band[] => [
  [0, LIP_FOOT, low], [LIP_FOOT, LIP_RIDGE, under], [LIP_RIDGE, LIP_TOP, over], [LIP_TOP, WAIST, waist], [WAIST, ROOF_EDGE, upper], [ROOF_EDGE, 4.1, "roof"],
];

export const CD230_LIVERIES = {
  cd230: {
    title: "CD 230",
    body: "laminate",
    source: "cd_230",
    number: runningNumber("230", "025"),
    numberSource: "230 025-9, photographed in this livery (photo-230-025-front.jpg)",
    palette: { red: c("#b32a1c"), deepRed: c("#8e1f18"), yellow: c("#e0b01c") },
    side: stripes("red", "yellow", "red", "silver", "yellow", "red"),
    face: nose("yellow", "deepRed", "red", "yellow", "red"),
    frame: "red",
    trim: "silver",
    plough: "deepRed",
    frontPlate: "between",
    headlamp: "twin",
    roofBox: false,
  },
  // photo-18-04-96-veseli-nad-luznici-240-048: the side's lip is red like the sole, only the
  // nose's lip is yellow and orange
  cd240: {
    title: "CD 240",
    body: "laminate",
    source: "cd_240",
    number: runningNumber("240", "048"),
    numberSource: "240 048-9, photographed in this livery (photo-18-04-96-veseli-nad-luznici-240-048-32973851025.jpg)",
    palette: {
      red: c("#b3281f"), cream: c("#e8e3bd"), yellow: c("#dcb51e"), orange: c("#cf8f1a"), surround: c("#8d8a80", 0.5),
      pantograph: { color: "#a18432", metallic: 0.2, roughness: 0.6 }, trim: c("#7d7470", 0.6),
    },
    side: stripes("red", "red", "red", "red", "cream", "cream"),
    face: nose("red", "orange", "yellow", "cream", "cream"),
    frame: "red",
    trim: "trim",
    plough: "red",
    frontPlate: "beam",
    headlamp: "single",
    roofBox: true,
  },
  cd240No047: {
    title: "CD 240 047",
    body: "laminate",
    source: "cd_240_047",
    number: runningNumber("240", "047"),
    numberSource: "the vlakosimdb model's name",
    palette: { red: c("#cc1f16"), cream: c("#e0d6ae"), dullRed: c("#bc4f4b"), white: c("#e6ebec"), surround: c("#d5cfb4") },
    side: stripes("red", "cream", "dullRed", "white", "cream", "red"),
    face: nose("cream", "dullRed", "red", "cream", "red"),
    frame: "red",
    trim: "silver",
    plough: "red",
    ploughEdge: "hazard",
    frontPlate: "beam",
    headlamp: "single",
    roofBox: true,
  },
  cd340: {
    title: "CD 340",
    body: "laminate",
    source: "cd_340",
    number: runningNumber("340", "062"),
    numberSource: "340 062-9, photographed in this livery (photo-340-062-three-quarter.jpg)",
    palette: {
      blue: c("#1f59a6"), cream: c("#e3dcb8"), dullRed: c("#b23b38"), red: c("#c4322f"), lipRed: c("#d4524d"),
      surround: c("#c6cacb", 0.45), porthole: c("#2a66b2"), roof: { color: "#4f4a47", roughness: 0.85 }, gutter: { color: "#2b2f38", roughness: 0.8 },
      grille: { color: "#a59a8b", roughness: 0.85 }, grilleRib: { color: "#b2a796", roughness: 0.75 }, grilleFrame: c("#cfcabb"), lightRim: c("#b9bdbd"),
      drive: { color: "#5a5f62", metallic: 0.2, roughness: 0.6 },
    },
    side: stripes("blue", "cream", "dullRed", "silver", "cream", "blue"),
    face: nose("cream", "red", "lipRed", "cream", "blue"),
    frame: "blue",
    trim: "red",
    plough: "blue",
    ploughEdge: "hazard",
    frontPlate: "beam",
    headlamp: "single",
    roofBox: true,
  },
  // S 499.02 / CD 242 in cream and red with the yellow nose band; its paint edges on
  // photo-242-214-side.jpg and photo-cd-242-205-3-karlovy-vary.jpg.
  cd242: {
    title: "CD 242",
    body: "steel",
    source: "cd_242",
    number: runningNumber("242", "214"),
    numberSource: "242 214-5, photographed in this livery (photo-242-214-side.jpg)",
    palette: {
      red: c("#c23420"), cream: c("#e6e0bd"), yellow: c("#dfbb22"), logo: c("#dcc58c"), plate: c("#2b2a2b"),
      reservoir: { color: "#9fa29a", metallic: 0.1, roughness: 0.6 }, grille: { color: "#303136", roughness: 0.85 }, grilleRib: { color: "#393a3f", roughness: 0.8 },
      pantograph: { color: "#a8882c", metallic: 0.2, roughness: 0.6 },
    },
    side: [[0, 2.1, "red"], [2.1, 3.4, "cream"]],
    face: [[0, 1.45, "red"], [1.45, 1.69, "yellow"], [1.69, 2.1, "red"], [2.1, 3.4, "cream"]],
    frame: "red",
    trim: "red",
    plough: "yellow",
    frontPlate: "between",
    headlamp: "single",
    roofBox: false,
    sideEmblem: true,
  },
  // CD's current blue (the Najbrt scheme) on the 242, read from photo-242-236-cd-blue.jpg: dark
  // grey sole, a navy line, light blue round the louvres and windows with the white emblem, navy
  // cab doors, light grey noses with light blue windscreen frames and the navy emblem
  cd242Blue: {
    title: "CD 242 blue",
    body: "steel",
    photo: "photo-242-236-cd-blue.jpg",
    number: runningNumber("242", "236"),
    numberSource: "photo-242-236-cd-blue.jpg",
    palette: {
      navy: c("#233f7c"), skyBlue: c("#3c97de"), silverGrey: c("#d3d7d9", 0.45), darkGrey: c("#5a5c60", 0.6),
      logo: c("#eef0f2"), screenFrame: c("#3c97de"), ventStrip: c("#6b7075", 0.6), slat: { color: "#3f4347", roughness: 0.7 }, rim: c("#3d4043", 0.5), lampIron: c("#e0b01c"),
      reservoir: { color: "#8d9294", metallic: 0.1, roughness: 0.6 }, grille: { color: "#3e4656", roughness: 0.85 }, grilleRib: { color: "#485267", roughness: 0.8 },
      roof: { color: "#5c5450", roughness: 0.8 },
    },
    side: [[0, 1.52, "darkGrey"], [1.52, 1.72, "navy"], [1.72, 3.4, "skyBlue"]],
    cab: [[0, 1.52, "darkGrey"], [1.52, 3.4, "navy"]],
    face: [[0, 1.45, "darkGrey"], [1.45, 3.4, "silverGrey"]],
    frame: "darkGrey",
    trim: "darkGrey",
    plough: "darkGrey",
    ploughEdge: "hazard",
    frontPlate: "between",
    headlamp: "single",
    roofBox: false,
    sideEmblem: true,
    frontEmblem: "navy",
  },
} as const satisfies Record<string, Cd230Livery>;

export const CD230_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd230",
  values: Object.entries(CD230_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

/** The default livery's running number. */
export const CD230_NUMBER = CD230_LIVERIES.cd230.number;

function liveryOf(params?: ParamValues): Cd230Livery {
  const { livery: key } = resolveParams(CD230_PARAMS, params);
  return CD230_LIVERIES[key as keyof typeof CD230_LIVERIES];
}

/** The family in one of its liveries (CD 230, 240, 240 047, 340, 242); the default is 230 025-9. */
export function cd230(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const steel = l.body === "steel";
  const m = new MeshBuilder({ ...PALETTE, ...l.palette });
  const roofY = steel ? STEEL_ROOF : 4.0;
  const pantographs = (): void => m.scope("pantographs", () => {
    m.scope("rear pantograph", () => pantograph(m, -PANTO_X, roofY, true));
    m.scope("front pantograph", () => pantograph(m, PANTO_X, roofY, false));
  });
  if (steel) steelBody(m, l, pantographs);
  else laminateBody(m, l, pantographs);
  m.scope("bogies", () => {
    m.scope("rear bogie", () => bogie(m, -BOGIE_X));
    m.scope("front bogie", () => bogie(m, BOGIE_X));
  });
  m.scope("underframe", () => underframe(m, steel ? STEEL_SOLE : LAM_SOLE, l, steel ? 7.03 : 6.9));
  return m;
}

// ---------------------------------------------------------------------------
// Low level of detail

/**
 * The family for distant views (the shared kit, lodKit.ts): the shell of the livery's own body
 * down to the sole with its rounded noses as a vee, painted in the side and face bands (the lip's
 * thin lines left out); the windscreens as one band per end, the louvred band and the row of windows (optional),
 * a block per bogie, the transformer's box, the switchgear and the 240's roof box
 * (optional); no pantograph. Within `budget` triangles for every livery.
 */
export function cd230Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(params);
  const steel = l.body === "steel";
  const foot = steel ? 1.385 : 1.25;
  const low = steel ? STEEL_SOLE : LAM_SOLE;
  const grille = steel ? STEEL_GRILLE : LAM_GRILLE;
  const windows = steel ? STEEL_WINDOWS : LAM_WINDOWS;
  // the bands to the sole's foot, a line under 5 cm given to the band above it
  const far = (bands: readonly Band[]): Band[] => {
    const out: Band[] = [];
    let y0 = 0;
    for (const [, y1, mat] of bands) {
      if (y1 - y0 < 0.05) continue;
      out.push([y0, y1, mat]);
      y0 = y1;
    }
    if (steel) {
      const top = out.pop()!;
      out.push([top[0], 3.38, top[2]], [3.38, 4.1, "roof"]);
    }
    return out;
  };
  const ends = far(l.face);
  const shell: LodShell = {
    y0: low,
    tip: steel ? [[low, 7.6], [2.5, 7.54], [3.38, 7.42], [3.64, 7.35], [STEEL_ROOF, 6.3]] : [[low, 7.68], [WAIST, 7.665], [ROOF_EDGE, 7.5], [4.0, 6.6]],
    hw: steel ? [[low, 1.5], [3.38, 1.48], [3.64, 1.39], [STEEL_ROOF, 0.4]] : [[low, 1.5], [WAIST, 1.485], [ROOF_EDGE, 1.24], [4.0, 0.6]],
    setback: [[low, 0.5], [4.0, 0.5]],
    side: far(l.side), end: [[0, foot, l.frame], [foot, ends[0]![1], ends[0]![2]], ...ends.slice(1)], roof: "roof",
    endWindows: windowBands([-1, 1].map((s) => ({ u: side(s, 0.1, steel ? 1.25 : 1.42), y: steel ? [2.62, 3.3] as const : [2.57, 3.51] as const })), 0.4),
    sideWindows: [
      { u: [-grille.x, grille.x], y: [grille.y0, grille.y1], mat: "grille", optional: LATE + 1 },
      ...windowBands(windows.map((w) => ({ u: [w[0], w[1]] as [number, number], y: steel ? [3.0, 3.33] as const : [3.41, 3.64] as const })), 0.8).map((w) => ({ ...w, optional: 15 })),
    ],
  };
  const gear = steel ? -0.3 : l.roofBox ? -0.75 : -0.1;
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const x of [-BOGIE_X, BOGIE_X]) lodBogie(m, x, HALF_BASE + WHEEL_R + 0.2, low, 1.1); }) },
    { optional: 5, draw: (m) => m.scope("tank", () => lodSideBox(m, "tank", [[-0.08, 0.45], [1.4, 0.45], [1.4, low], [-0.08, low]], -1.3, 1.3)) },
    { optional: 10, draw: (m) => m.scope("breaker", () => lodRoofBox(m, "insulator", gear - 0.9, gear + 0.9, 0.3, 0.2, 3.94, 4.5)) },
    ...(l.roofBox ? [{ optional: 12, draw: (m: MeshBuilder) => m.scope("roof box", () => lodRoofBox(m, "roofBox", 1.14, 2.5, 0.7, 0.6, 3.98, 4.46)) }] : []),
  ];
  return fitLod({ palette: { ...PALETTE, ...l.palette }, shells: [shell], parts }, budget);
}
