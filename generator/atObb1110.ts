// The OBB 1110 (proc-vehicle-obb-1110), the Simmering-Graz-Pauker Co'Co' 15 kV 16.7 Hz electric locomotive of 1955 - 1961
// (the 1110 the 110 km/h mountain version of the 1010, ten rebuilt as 1110.500 with a rheostatic brake in 1974 - 75). The
// body is atObb1110Body.ts, the running gear and the roof's equipment atObb1110Gear.ts, both measured with six cameras
// solved together over the photographs in assets/obb-1110 (SOURCES.md; docs/models/austria-locos.md). Here are its
// liveries and the distant model:
//
// - `firGreen`: 1110.21 as it ran in 1964: fir green with aluminium lines and window frames, diamond pantographs, the
//   apron carried round to the rail;
// - `bloodOrange`: the preserved 1110.505: blood orange with cream lines, a brake resistor hood over each cab, single-arm
//   pantographs, the plough.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { ELECTRIC_LOCO_CATALOG } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import { BELT, CROWN, DOOR, EAVE, HW, LOW, NOSE, ROW, SCREEN, WINDOWS, Y0, obb1110Body, type BodyStyle } from "./atObb1110Body.ts";
import { AXLES, BUFFER, HALF, PANTO, PANTO_ARM, WHEEL_R, obb1110Gear, obb1110RoofGear } from "./atObb1110Gear.ts";

interface Livery1110 {
  title: string;
  palette: Record<string, MaterialSpec>;
  style: BodyStyle;
  /** The 1110.500's brake resistors and single-arm pantographs, or the diamonds as built. */
  brake: boolean;
}

const LIVERIES: Record<string, Livery1110> = {
  // 1110.21 at Bregenz in 1964; the colours from 1010.10 at Graz
  firGreen: {
    title: "Fir green",
    palette: {
      body: c("#2b4532", 0.45), slat: c("#264030", 0.55), shade: c("#16241a", 0.8), seam: c("#1a2b1f", 0.7),
      line: { color: "#b9bdb7", metallic: 0.6, roughness: 0.35 }, skirt: c("#232826", 0.7),
      roof: { color: "#7b807d", metallic: 0.3, roughness: 0.55 }, roofSeam: c("#505452", 0.7), hood: { color: "#747976", metallic: 0.3, roughness: 0.6 },
      emblem: { color: "#c9ccc6", metallic: 0.6, roughness: 0.35 }, rail: { color: "#c3c7c3", metallic: 0.5, roughness: 0.35 }, grip: c("#3c403e", 0.6),
    },
    style: {
      number: "1110.21", line: "line", upper: false, frame: "chrome", sideFrame: "chrome", ledge: "body", foot: 1.238, flash: false, round: true,
      hoop: [[7.35, 3.98, 0.1], [7.28, 4.24, 0.14], [7.28, 4.22, 0.5], [7.35, 3.95, 0.56]], seams: [6.36, 2.9],
    },
    brake: false,
  },
  // 1110.505 as preserved, at Jenbach
  bloodOrange: {
    title: "Blood orange",
    palette: {
      body: c("#dd3f1e", 0.45), slat: c("#cf3a1c", 0.55), shade: c("#7d1f0e", 0.8), seam: c("#8e2510", 0.7),
      line: c("#ecdcb4", 0.55), skirt: c("#232325", 0.7),
      roof: { color: "#b7b9b6", metallic: 0.3, roughness: 0.55 }, roofSeam: c("#7e817e", 0.7), hood: c("#d3d6d4", 0.5),
      emblem: { color: "#d9dad6", metallic: 0.4, roughness: 0.35 }, rail: c("#e4e4e0", 0.45), grip: c("#c4c7c4", 0.5),
    },
    style: {
      number: "1110.505", line: "line", upper: true, frame: "rubber", sideFrame: "rubber", ledge: "body", foot: 1.51, flash: true, round: false,
      hoop: [[7.1, 3.98, 0.52], [7.1, 4.27, 0.56], [7.1, 4.25, 0.9], [7.1, 3.88, 0.97]], seams: [2.9],
    },
    brake: true,
  },
};

const SHARED: Record<string, MaterialSpec> = {
  skirtSeam: c("#101112", 0.85),
  lampHead: { color: "#d3d9db", roughness: 0.2, lamp: { role: "head" } }, ring: c("#1d1f20", 0.6), chrome: { color: "#c9cdcf", metallic: 0.6, roughness: 0.25 }, reflector: { color: "#7c8588", metallic: 0.5, roughness: 0.2 },
  rubber: c("#1b1d1f", 0.8), louvre: c("#141617", 0.9), hoodDark: c("#2a2d2e", 0.85), slatDark: c("#4b4f50", 0.75),
  bogie: c("#303335", 0.75), boxCover: c("#45494b", 0.65), drum: c("#62676a", 0.45), leaf: c("#3e4244", 0.7), leafDark: c("#25282a", 0.85),
  equipment: c("#393d3f", 0.65), step: c("#4a4e50", 0.6), underframe: c("#1f2122", 0.85), wheel: c("#383a3c", 0.65), steel: c("#54585b", 0.55),
  stock: c("#2c2f31", 0.55), plunger: c("#3a3d3f", 0.55), buffer: c("#2f3234", 0.6), bufferFace: c("#3b3e40", 0.5),
  insulator: c("#5d3b2e", 0.35), insulatorDark: c("#3a261e", 0.6), copper: c("#a2674a", 0.5), carbon: c("#303234", 0.7), brass: { color: "#a8883c", metallic: 0.5, roughness: 0.35 },
  pantograph: { color: "#a32a1f", metallic: 0.2, roughness: 0.55 }, yellow: c("#e6c21c", 0.5), red: c("#c4271f", 0.5),
};

export const OBB1110_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery1110 => LIVERIES[resolveParams(OBB1110_PARAMS, v).livery!]!;

/** The OBB 1110 in a livery. */
export function obb1110(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...SHARED, ...l.palette });
  m.scope("body", () => obb1110Body(m, l.style));
  m.scope("running gear", () => obb1110Gear(m, l.style.round));
  m.scope("roof equipment", () => obb1110RoofGear(m, l.brake));
  return m;
}

/** The distant model: the box locomotive kit's, from the same profile and paint. */
export function obb1110Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), mid = AXLES[1]!;
  const s: LocoSpec = {
    palette: { ...SHARED, ...l.palette },
    y0: Y0,
    tip: [[Y0, NOSE], [BELT.y1, NOSE], [EAVE, 8.25], [3.82, 8.04], [CROWN, 7.0]],
    hw: HW.filter((q) => q[0] <= EAVE || q[0] === 3.82 || q[0] === CROWN).map((q): readonly [number, number] => (q[0] === CROWN ? [CROWN, 0.6] : q)),
    endPlan: (_y, w) => [[0, 0], [w, Math.min(0.3, w * 0.4)]],
    corner: "end",
    side: [[Y0, LOW[1], "skirt"], [LOW[1], BELT.y0, "body"], [BELT.y0, BELT.y1, "line"], [BELT.y1, EAVE, "body"], [EAVE, CROWN, "roof"]],
    end: [[Y0, 1.28, "skirt"], [1.28, BELT.y0, "body"], [BELT.y0, BELT.y1, "line"], [BELT.y1, EAVE, "body"], [EAVE, CROWN, "roof"]],
    roof: "roof",
    buffers: HALF,
    beam: NOSE,
    bufferY: BUFFER.y,
    frame: { y0: 0.45, y1: Y0, half: 7.6, hw: 1.3, mat: "bogie" },
    bogies: [-1, 1].map((e) => ({ xc: e * mid, axles: AXLES.map((a) => e * (a - mid)), wheelR: WHEEL_R, frameTop: 0.98 })),
    pantograph: l.brake ? { kind: "singleArm", x: PANTO_ARM, roofY: CROWN, baseY: 4.27 } : { kind: "diamond", x: PANTO, roofY: CROWN, baseY: 4.4 },
    sideItems: [
      { kind: "door", name: "door", x: DOOR, y: [LOW[1], 3.5], win: [2.7, 3.44], mirror: true },
      ...WINDOWS.map((w, i) => ({ kind: "window" as const, name: `window ${i + 1}`, x: w, y: ROW, sides: [1] })),
      ...WINDOWS.map((w, i) => ({ kind: "window" as const, name: `window ${i + 4}`, x: [-w[1], -w[0]] as const, y: ROW, sides: [-1] })),
    ],
    endItems: [{ kind: "window", name: "windscreens", z: [-SCREEN.z1, SCREEN.z1], y: [SCREEN.y0, SCREEN.y1] }],
    roofItems: l.brake ? [-1, 1].map((e) => ({ name: e > 0 ? "front resistors" : "rear resistors", x: e > 0 ? [4.72, 6.5] : [-6.5, -4.72], w: [0.97, 0.78], y: [4.0, 4.59], mat: "hood" })) : [],
    number: l.style.number,
  };
  return boxLocoLod(s);
}

/** The design's registry entry (generator/atLocos.ts): 106 t, 4,000 kW, 110 km/h as a 1110. */
export const OBB1110_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-1110", title: "OBB 1110", build: obb1110, buildLod: obb1110Lod, params: OBB1110_PARAMS,
  game: { weight: 106, power: 4000, maxspeed: 110, accel: null }, catalog: ELECTRIC_LOCO_CATALOG, references: "obb-1110",
};
