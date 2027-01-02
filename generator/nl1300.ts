// The NS 1300 (proc-vehicle-ns-1300), Alsthom's Co'Co' of 1952 - 1956 for 1,500 V DC, the younger sister of the SNCF
// CC 7100 (frCc7100.ts). The body is ns1300Body.ts, the running gear and the roof's equipment ns1300Gear.ts, measured with
// seven cameras solved together over the photographs in assets/ns-1300 (SOURCES.md; docs/models/netherlands-trains.md). It
// shares with the CC 7100 the bogies, the coupling, the diamond pantographs and the lid over the machine room; its own are
// the face (no brow, one framed windscreen), the skirt down round the beam, the wide buffer plates and the liveries:
//
// - `blue`: the turquoise of the deliveries, 1302 at Stroe on 4 July 1952: one tone over body, skirt and roof, two bright
//   strips with a dark band between them running into the headlamps' bells, the winged NS emblem over the number, white
//   buffer plates, diamond pantographs;
// - `yellowGrey`: NS yellow after the life extension of the 1980s, 1312 of the Spoorwegmuseum: the grey skirt and window band,
//   the lamp bar, the top headlight, the big logo and black numbers, single-arm pantographs.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { boxLocoLod, type LocoSpec } from "./boxLocoKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { AXLES, PANTO, WHEEL_R } from "./frCc7100Gear.ts";
import { BAND, BEAM_X, CROWN, DOOR, HW, LID, LINING, ROOF, SCREEN, SKIRT, WINDOW, Y0, ns1300Body, type BodyStyle } from "./ns1300Body.ts";
import { HALF, ns1300Gear, ns1300RoofGear, type GearStyle } from "./ns1300Gear.ts";

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  body: BodyStyle;
  gear: GearStyle;
}

const LIVERIES: Record<string, Livery> = {
  blue: {
    title: "NS blue",
    palette: {
      body: c("#3e8e99", 0.4), domed: c("#3d8a95", 0.45), lid: c("#3a7f89", 0.55), hood: c("#39767f", 0.6), seam: c("#285f68", 0.7), shade: c("#21505a", 0.8),
      lining: { color: "#d9dcda", metallic: 0.5, roughness: 0.3 }, liningBand: c("#235261", 0.45), emblem: c("#1b2b33", 0.5),
      bogie: c("#47545a", 0.7), boxCover: c("#64747a", 0.55), sandBox: c("#4b5a60", 0.65), spring: c("#73828a", 0.55), leaf: c("#627077", 0.65), leafDark: c("#343e43", 0.8),
      beam: c("#37747e", 0.55), plunger: c("#4f595d", 0.5), bufferPlate: c("#dcdcd6", 0.6), bufferWorn: c("#8b7f74", 0.8),
      lampTail: { color: "#98a2a5", metallic: 0.3, roughness: 0.2, lamp: { role: "tail" } },
    },
    body: { yellow: false, number: "1302", wall: "body", skirt: "body", dome: "domed", frame: "chrome", sideFrame: "body", bracket: "body" },
    gear: { yellow: false, beam: "beam", plate: "bufferPlate" },
  },
  yellowGrey: {
    title: "NS yellow, grey",
    palette: {
      yellow: c("#fbc412", 0.4), grey: c("#4c555b", 0.5), roofGrey: c("#565e62", 0.6), lid: c("#454d52", 0.65), hood: c("#4b5357", 0.65), frameGrey: c("#5d666b", 0.45),
      seam: c("#b98d0d", 0.7), shade: c("#2a2f33", 0.85), strip: { color: "#c0c5c7", metallic: 0.5, roughness: 0.35 }, lampBar: c("#343b40", 0.55), numeral: c("#1d1e20", 0.55), plate: c("#a5aaa9", 0.55),
      bogie: c("#3b4143", 0.75), boxCover: c("#585f60", 0.6), sandBox: c("#42494c", 0.7), spring: c("#6c7578", 0.55), leaf: c("#5b6061", 0.65), leafDark: c("#2b2e30", 0.85),
      beam: c("#434c52", 0.55), plunger: c("#3b4144", 0.5), bufferPlate: c("#25282a", 0.65), bufferWorn: c("#3c3f3f", 0.5), red: c("#cf2a20", 0.45),
      lampMarker: { color: "#dfe2de", roughness: 0.2, lamp: { role: "head" } },
      lampTail: { color: "#b8252a", roughness: 0.25, lamp: { role: "tail" } },
    },
    body: { yellow: true, number: "1312", wall: "yellow", skirt: "grey", dome: "roofGrey", frame: "frameGrey", sideFrame: "frameGrey", bracket: "lid" },
    gear: { yellow: true, beam: "beam", plate: "bufferPlate" },
  },
};

const SHARED: Record<string, MaterialSpec> = {
  lampRing: { color: "#a4abae", metallic: 0.5, roughness: 0.3 },
  chrome: { color: "#cdd1d3", metallic: 0.6, roughness: 0.25 }, ringDark: c("#25282a", 0.5), louvre: c("#14171a", 0.9), slat: { color: "#8d9599", metallic: 0.4, roughness: 0.45 },
  rubber: c("#1a1c1e", 0.8), blade: c("#202325", 0.7), wiper: c("#8a8f91", 0.5), wheel: c("#36393b", 0.65), steel: c("#55595c", 0.55), underframe: c("#202426", 0.85),
  insulatorGrey: c("#6d7074", 0.6), insulatorPale: c("#cdc9bd", 0.4), copper: c("#5d5a55", 0.5), carbon: c("#303234", 0.7), pantograph: { color: "#5a5e63", metallic: 0.2, roughness: 0.6 },
};

export const NS1300_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(NS1300_PARAMS, v).livery!]!;

/** The NS 1300 in a livery. */
export function ns1300(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...SHARED, ...l.palette });
  m.scope("body", () => ns1300Body(m, l.body));
  m.scope("running gear", () => ns1300Gear(m, l.gear));
  m.scope("roof equipment", () => ns1300RoofGear(m, l.gear));
  return m;
}

/** The distant model: the box locomotive kit's, from the same profile and paint. */
export function ns1300Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), mid = AXLES[1]!, k = l.body;
  const s: LocoSpec = {
    palette: { ...SHARED, ...l.palette },
    y0: 1.0,
    tip: [[1.0, 8.9], [BAND[0], 8.765], [BAND[1], 8.695], [3.54, 8.465], [CROWN, 7.6]],
    hw: HW.filter((q) => q[0] === BAND[1] || q[0] === 3.54 || q[0] === CROWN),
    endPlan: (_y, w) => [[0, 0], [w, Math.min(0.34, w * 0.5)]],
    corner: "end",
    side: k.yellow ? [[1.0, SKIRT, "grey"], [SKIRT, ROOF, "yellow"], [ROOF, CROWN, k.dome]] : [[1.0, LINING[0], "body"], [LINING[0], LINING[3], "lining"], [LINING[3], CROWN, "body"]],
    end: k.yellow ? [[1.0, SKIRT, "grey"], [SKIRT, BAND[0], "yellow"], [BAND[0], BAND[1], "grey"], [BAND[1], ROOF, "yellow"], [ROOF, CROWN, k.dome]] : [[1.0, LINING[0], "body"], [LINING[0], LINING[3], "lining"], [LINING[3], CROWN, "body"]],
    roof: k.dome,
    buffers: HALF,
    beam: BEAM_X,
    frame: { y0: 0.61, y1: 1.0, half: 8.5, hw: 1.3, mat: "bogie" },
    bogies: [-1, 1].map((e) => ({ xc: e * mid, axles: AXLES.map((a) => e * (a - mid)), wheelR: WHEEL_R, frameTop: 1.0 })),
    pantograph: { kind: "diamond", x: PANTO, roofY: LID, baseY: LID + 0.19 },
    sideItems: [{ kind: "window", name: "cab window", x: [WINDOW[0], WINDOW[1]], y: [WINDOW[2], WINDOW[3]], mirror: true }, { kind: "door", name: "cab door", x: DOOR, y: [Y0, 3.24], mirror: true }],
    endItems: [{ kind: "window", name: "windscreens", z: [-SCREEN.z1, SCREEN.z1], y: [SCREEN.y0, SCREEN.y1] }],
    roofItems: [{ name: "lid", x: [-7.4, 7.4], w: [1.37, 1.2], y: [3.5, LID], mat: "lid" }, { name: "resistor hood", x: [-2.2, 2.2], w: [0.95, 0.8], y: [LID, 4.13], mat: "hood" }],
    number: k.number,
  };
  return boxLocoLod(s);
}
