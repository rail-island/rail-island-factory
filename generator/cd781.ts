// The Luhansk M62 Co'Co' diesel-electric locomotive as CSD T 679.1 / CD 781
// "Sergej" ("Taigatrommel"): one design with a `livery` parameter for the two
// vlakosimdb models cd_781 and cd_781_462. Body: cd781Body.ts; skirt, bogies
// and what hangs under the frame: cd781Under.ts; both measured on photographs
// of 781 529 and T 679.1600 (assets/cd-781/SOURCES.md), which overrule the
// native JT7 drawing where they differ (landmarks.json says where).
//
// 17.55 m over the buffers, 2.95 m wide, 8.6 m between the bogie pivots, 2 x 2.1 m
// bogie wheelbase, 1.05 m wheels (published). +X is the end with the radiator.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { DIESEL_PALETTE, paint, type Band, type PlanBody } from "./dieselParts.ts";
import { lerpTable } from "./czElectricKit.ts";
import { LATE, LOD_GLASS } from "./lodKit.ts";
import { locoLod, planBodyLod, screen } from "./lodLocos.ts";
import { cd781Body, CROWN, EAVES, FOOT, half, PROFILE, SCREEN, SHUTTER, TIP, WINDOWS, type Cd781Paint } from "./cd781Body.ts";
import { cd781Under, PIVOT } from "./cd781Under.ts";

export interface Cd781Livery extends Cd781Paint {
  title: string;
  source: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
}

const C = (hex: string, roughness?: number) => paint(hex, roughness);

const chrome: MaterialSpec = { color: "#c6cacd", metallic: 0.5, roughness: 0.25 };

/** The running gear's paints - the frame, its lit edges, its shaded parts, the axle boxes, the coils, the tank: mid grey, or near black on 781 462. */
const GREY_GEAR: Record<string, MaterialSpec> = {
  frame: C("#7f8486", 0.75), frameEdge: C("#92979a", 0.7), frameDark: C("#575b5e", 0.8), boxPaint: C("#6c7174", 0.75), coilPaint: C("#999d9d", 0.6), tankPaint: C("#767b7e", 0.75),
};
const BLACK_GEAR: Record<string, MaterialSpec> = {
  frame: C("#34373a", 0.75), frameEdge: C("#45494c", 0.7), frameDark: C("#25282a", 0.8), boxPaint: C("#3b3f42", 0.75), coilPaint: C("#4c5053", 0.6), tankPaint: C("#2e3134", 0.75),
};

export const CD781_LIVERIES = {
  cd781: {
    title: "CD 781",
    source: "cd_781",
    number: runningNumber("781", "529"),
    numberSource: "781 529-3, the photographed locomotive (photo-781-529-cab-side.jpg, lettered 90 54 3 781 529-3 on its sill); the native plate does not resolve digits",
    palette: {
      red: C("#b3202c"), redLight: C("#c23540"), redShade: C("#861720"), recess: C("#99202b"), rail: chrome, bufferTube: C("#a82029"), yellow: C("#ecc21c"), roofGrey: C("#a9aba6", 0.7), roofShade: C("#80847f", 0.75), roofLight: C("#bcbeb9", 0.7),
      plough: C("#868a8b", 0.7), ploughEdge: C("#7b7f80", 0.75),
    },
    line: "yellow",
    ledge: "yellow",
    emblem: "star",
    plate: "oval",
    dome: false,
  },
  cd781No462: {
    title: "CD 781 462",
    source: "cd_781_462",
    number: runningNumber("781", "462"),
    numberSource: "781 462-7, photographed in this livery 1996-2002 (SOURCES.md)",
    palette: {
      red: C("#b3241f"), redLight: C("#c33a33"), redShade: C("#851b18"), recess: C("#982019"), rail: C("#a8271f"), bufferTube: C("#2a2b2c", 0.7), cream: C("#f0eee6"), creamLight: C("#fbfaf4"), creamShade: C("#c4c1b6"), yellow: C("#e3a51e"), roofGrey: C("#b0b1ab", 0.7), roofShade: C("#868983", 0.75), roofLight: C("#c1c2bc", 0.7),
      plough: C("#e6e4da", 0.6), ploughEdge: C("#e0a228", 0.6),
    },
    band: "cream",
    ledge: "cream",
    emblem: "cd",
    plate: "diamond",
    dome: true,
  },
} as const satisfies Record<string, Cd781Livery>;

export const CD781_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd781",
  values: Object.entries(CD781_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];

export const CD781_NUMBER = CD781_LIVERIES.cd781.number;

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  chrome,
  chromeDark: { color: "#83888c", metallic: 0.5, roughness: 0.25 },
  steelDark: C("#4a4d4f", 0.6),
  grilleSlat: C("#5a4044", 0.75),
  slat: C("#6f7475", 0.6),
  shutter: C("#8e928f", 0.6),
  shutterGap: C("#5e1118", 0.8),
  hoodInside: C("#41474a", 0.6),
  lampHead: { ...DIESEL_PALETTE.lampHead, color: "#d9dedb" },
  lampBulb: C("#fbf3cf", 0.3),
  plateDim: C("#d8b9ab", 0.6),
  under: C("#2a2b2b", 0.85),
  bogieDark: C("#2b2d2e", 0.75),
  bogieEdge: C("#4d5153", 0.75),
  iron: C("#26282a", 0.7),
  buffer: C("#2a2b2c", 0.7),
  cable: C("#3b3d3e", 0.8),
  canvas: C("#3e4040", 0.9),
  spring: C("#5f6264", 0.75),
  steel: { color: "#75787b", metallic: 0.3, roughness: 0.5 },
  cockRed: C("#c4271f", 0.6),
  cockYellow: C("#e4b91c", 0.6),
};

const liveryOf = (params?: ParamValues): Cd781Livery => {
  const { livery: key } = resolveParams(CD781_PARAMS, params);
  return CD781_LIVERIES[key as keyof typeof CD781_LIVERIES];
};

const paletteOf = (l: Cd781Livery): Record<string, MaterialSpec> => {
  const under = l.band ? BLACK_GEAR : GREY_GEAR;
  return { ...PALETTE, ...l.palette, ...under };
};

export function cd781(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => cd781Body(m, l));
  cd781Under(m);
  return m;
}

/** The body for distant views: the upright face, the shoulders, the crown. */
function lodBody(l: Cd781Livery): PlanBody {
  const side: Band[] = l.band ? [[FOOT, 2.1, l.band], [2.1, EAVES, "red"], [EAVES, 5, "roofGrey"]] : [[FOOT, EAVES, "red"], [EAVES, 5, "roofGrey"]];
  const face: Band[] = l.band ? [[FOOT, 2.7, l.band], [2.7, 3.7, "red"], [3.7, 5, "roofGrey"]] : [[FOOT, 3.7, "red"], [3.7, 5, "roofGrey"]];
  return {
    tip: (y) => TIP - lerpTable(PROFILE, y),
    half,
    end: (y) => [[0, 0], [0.45, half(y)]],
    heights: [FOOT, EAVES, 4.1, CROWN - 0.04],
    face,
    side,
    top: "roofGrey",
  };
}

/** The locomotive for distant views (docs/models/lod.md, lodLocos.ts): one band of windows, the shutter, the ploughs and the tank. */
export function cd781Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(params);
  const shell = planBodyLod(lodBody(l), {
    endWindows: screen(SCREEN.z[0], SCREEN.z[1] - 0.05, SCREEN.y[0], SCREEN.y[1]),
    sideWindows: [
      { u: [WINDOWS[0]![0], WINDOWS[WINDOWS.length - 1]![1]], y: [2.86, EAVES], mat: LOD_GLASS, optional: LATE + 8 },
      { u: [SHUTTER.x[0], SHUTTER.x[1]], y: [SHUTTER.y[0], SHUTTER.y[1]], mat: "redShade", optional: LATE + 2 },
      ...(l.line ? [{ u: [-5.7, SHUTTER.x[0] - 0.05] as const, y: [2.61, 2.75] as const, mat: l.line, optional: LATE + 4 }] : []),
    ],
  });
  const mats = paletteOf(l);
  return locoLod({
    palette: { ...mats, [LOD_GLASS]: mats.glass! },
    shells: [shell],
    boxes: [
      // the ploughs and the tank as one box, behind the bogies' faces
      { name: "plough", mat: l.band ? "tankPaint" : "plough", x: [-7.9, 7.9], y: [0.35, FOOT], w: 1.05, top: false, optional: LATE + 7 },
      { name: "engine cover", mat: "roofLight", x: [-2.8, 1.0], y: [4.3, 4.58], w: [0.8, 0.55], optional: LATE + 1 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.1 + 0.525 + 0.2, top: FOOT })),
  }, budget);
}
