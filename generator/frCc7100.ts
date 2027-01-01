// The SNCF CC 7100 (proc-vehicle-sncf-cc7100), Alsthom / Fives-Lille's Co'Co' of 1952 - 1955 for 1,500 V DC (CC 7107
// set the world speed record of 331 km/h in March 1955), the elder sister of the NS 1300. The body is frCc7100Body.ts,
// the running gear and the roof's equipment frCc7100Gear.ts, both measured with six cameras solved together over the
// photographs in assets/sncf-cc7100 (SOURCES.md; docs/models/france-trains.md). Here are its liveries and the distant model:
//
// - `blue`: the blue-green ("vert bleu") of CC 7107 as kept at the Cite du Train, Mulhouse: grey running gear, clear markers;
// - `green`: the green CC 7102 was restored to at Chambery: brown-grey running gear, the box between the bogies in the
//   body's green, red marker lenses.
//
// One colour above and below the aluminium band on both, as on the two preserved engines; the greener sheets below the
// band on CC 7121 and CC 7118 (Miramas, Pontamafrey) are the late service state and are not drawn.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { BAND, BEAM_X, CROWN, DOOR, EAVE, HW, LID, SCREEN, Y0, cc7100Body, type BodyStyle } from "./frCc7100Body.ts";
import { AXLES, HALF, PANTO, WHEEL_R, cc7100Gear, cc7100RoofGear } from "./frCc7100Gear.ts";

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  style: BodyStyle;
}

const LIVERIES: Record<string, Livery> = {
  // CC 7107 as kept at the Cite du Train, Mulhouse
  blue: {
    title: "SNCF blue",
    palette: {
      body: c("#43988c", 0.4), horn: c("#3f8f84", 0.45), hood: c("#3c877d", 0.55), seam: c("#2f6f67", 0.7), lap: c("#8fc4bb", 0.4), shade: c("#245a53", 0.8),
      bogie: c("#454b4f", 0.7), boxCover: c("#697175", 0.55), sandBox: c("#4d5458", 0.65), equipment: c("#667078", 0.6), spring: c("#747b7f", 0.55), leaf: c("#6e7579", 0.65), leafDark: c("#3a3f42", 0.8),
      stock: c("#6d858c", 0.5), plunger: c("#3a3d3f", 0.55), buffer: c("#3b3d3d", 0.6), bufferFace: c("#44463f", 0.55),
      lampTail: { color: "#929b9e", metallic: 0.4, roughness: 0.2, lamp: { role: "tail" } },
    },
    style: { number: "CC 7107", plate: "CC-7107", tail: "lampTail" },
  },
  // CC 7102 as restored at Chambery
  green: {
    title: "Green",
    palette: {
      body: c("#43775f", 0.4), horn: c("#3f7159", 0.45), hood: c("#3b6a55", 0.55), seam: c("#2d5542", 0.7), lap: c("#7ba893", 0.4), shade: c("#21443a", 0.8),
      bogie: c("#54483b", 0.8), boxCover: c("#776855", 0.75), sandBox: c("#625443", 0.75), equipment: c("#2f5a4b", 0.55), spring: c("#7d6d59", 0.7), leaf: c("#7a6a55", 0.75), leafDark: c("#43382c", 0.85),
      stock: c("#26292c", 0.45), plunger: c("#2a2c2e", 0.5), buffer: c("#8d918f", 0.5), bufferFace: c("#a3a7a3", 0.45),
      lampTail: { color: "#c2483f", roughness: 0.3, lamp: { role: "tail" } },
    },
    style: { number: "CC 7102", plate: "CC-7102", tail: "lampTail" },
  },
};

const SHARED: Record<string, MaterialSpec> = {
  alu: { color: "#c3c8ca", metallic: 0.5, roughness: 0.35 }, aluRim: { color: "#dfe3e4", metallic: 0.6, roughness: 0.22 }, aluShade: { color: "#7d8386", metallic: 0.5, roughness: 0.4 },
  blue: c("#1d4fb0", 0.4), letter: { color: "#dfe2e2", metallic: 0.4, roughness: 0.35 }, chrome: { color: "#c9cdcf", metallic: 0.6, roughness: 0.28 },
  reflector: { color: "#b3babd", metallic: 0.6, roughness: 0.2 }, louvre: c("#15181a", 0.9), rubber: c("#1b1d1f", 0.8), blade: c("#232527", 0.7), wheel: c("#3a3c3e", 0.65), steel: c("#54585b", 0.55),
  underframe: c("#222527", 0.85), insulatorGrey: c("#6d7074", 0.6), insulatorPale: c("#c9c3b4", 0.4), copper: c("#5d5a55", 0.5), carbon: c("#303234", 0.7), pantograph: { color: "#5a5e63", metallic: 0.2, roughness: 0.6 },
  hoseWhite: c("#c9cac4", 0.6), yellow: c("#e6c21c", 0.5), red: c("#c4271f", 0.5),
};

export const CC7100_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(CC7100_PARAMS, v).livery!]!;

/** The SNCF CC 7100 in a livery. */
export function sncfCc7100(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...SHARED, ...l.palette });
  m.scope("body", () => cc7100Body(m, l.style));
  m.scope("running gear", () => cc7100Gear(m));
  m.scope("roof equipment", () => cc7100RoofGear(m));
  return m;
}

/** The distant model: the box locomotive kit's, from the same profile and paint. */
export function sncfCc7100Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), mid = AXLES[1]!;
  const s: LocoSpec = {
    palette: { ...SHARED, ...l.palette },
    y0: Y0,
    tip: [[Y0, 8.83], [EAVE, 8.69], [3.55, 8.47], [CROWN, 7.9]],
    hw: HW.filter((q) => q[0] <= EAVE || q[0] === 3.55 || q[0] === CROWN),
    endPlan: (_y, w) => [[0, 0], [w, Math.min(0.28, w * 0.4)]],
    corner: "end",
    side: [[Y0, BAND.y0, "body"], [BAND.y0, BAND.y1, "blue"], [BAND.y1, CROWN, "body"]],
    end: [[Y0, BAND.y0, "body"], [BAND.y0, BAND.y1, "alu"], [BAND.y1, CROWN, "body"]],
    roof: "body",
    buffers: HALF,
    beam: BEAM_X,
    frame: { y0: 0.5, y1: Y0, half: 7.9, hw: 1.3, mat: "bogie" },
    bogies: [-1, 1].map((e) => ({ xc: e * mid, axles: AXLES.map((a) => e * (a - mid)), wheelR: WHEEL_R, frameTop: 1.1 })),
    pantograph: { kind: "diamond", x: PANTO, roofY: LID, baseY: LID + 0.19 },
    sideItems: [{ kind: "window", name: "cab window", x: [7.28, 8.0], y: [2.615, 3.2], mirror: true }, { kind: "door", name: "cab door", x: DOOR, y: [1.56, 3.27], mirror: true }],
    endItems: [{ kind: "window", name: "windscreens", z: [-SCREEN.z1, SCREEN.z1], y: [SCREEN.y0, SCREEN.y1] }],
    roofItems: [{ name: "resistor hood", x: [-2.1, 2.7], w: [0.9, 0.82], y: [CROWN, 4.125], mat: "hood" }],
    number: l.style.plate,
  };
  return boxLocoLod(s);
}
