// The NS class 2200 (proc-vehicle-ns-2200; Allan / Heemaf 2201 - 2300 and Schneider / Heemaf 2301 - 2350,
// 1955 - 1958): a Bo'Bo' diesel-electric of American (Baldwin - Westinghouse) design, 14.01 m over the buffers, 662 kW,
// 950 mm wheels, with one end cab and a long narrow hood between walkways. The cab and the hood are ns2200Body.ts, the
// frame, the lockers, the rails and the running gear ns2200Under.ts, both measured on the photographs in assets/ns-2200
// (SOURCES.md; docs/models/netherlands-trains.md). Here are its two liveries and the distant model:
//
// - `brown`: the red brown of 1955 as the museum's 2225 wears it: cream wings falling to a point on both ends (two on the
//   hood's front), the winged NS emblem over the number, the oval number plates on the cab, the red beam;
// - `yellowGrey`: the yellow and grey of the 1970s as on 2205: the yellow cab and sill, the grey hood with a yellow panel
//   in its dark front and the headlamps in a black band, NS's mark, black numbers, yellow rails, red beacons.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import type { Band } from "./cd163.ts";
import { enumParam } from "./emuParts.ts";
import {
  CAB_CROWN, CAB_END, CAB_REAR, EAVE, HOOD_FRONT, HOOD_TOP, HOOD_W, LOD_CAB_HW, LOD_HOOD_HW, SILL, W, WALK, ns2200Cab, ns2200Hood, type Ns2200Paint,
} from "./ns2200Body.ts";
import { HALF_BASE, PIVOT, WHEEL_R, ns2200Under, type Ns2200Under } from "./ns2200Under.ts";
import { fitLod, lodBogie, lodPolygon, lodRoofBox, lodSideBox, windowBands, type LodPart, type LodShell } from "./lodKit.ts";

interface Ns2200Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  paint: Ns2200Paint;
  under: Ns2200Under;
}

const LIVERIES: Record<string, Ns2200Livery> = {
  brown: {
    title: "Red brown",
    palette: {
      maroon: c("#6a2a26", 0.5), cream: c("#e2cf95", 0.45), beamRed: c("#c42a21", 0.5), slate: c("#4b4f58", 0.7), seam: c("#4a1b19", 0.7),
      brass: { color: "#b89a62", metallic: 0.4, roughness: 0.4 }, lampRim: c("#541f1c", 0.5), armrest: c("#4e2220", 0.6), handle: c("#3a1917", 0.6), hoseEnd: c("#8a6a62", 0.6),
    },
    paint: { cab: "maroon", cabRoof: "slate", hood: "maroon", cabFoot: "beamRed", locker: "maroon", cabSeam: "seam", seam: "seam", lampRim: "lampRim", lines: true, number: "2225" },
    under: { sill: "maroon", skirt: "maroon", apron: "beamRed", beam: "beamRed", beamFoot: "maroon", locker: "maroon", rail: "maroon" },
  },
  yellowGrey: {
    title: "NS yellow, grey",
    palette: {
      nsYellow: c("#f7c21a", 0.5), nsGrey: c("#4c555c", 0.55), darkGrey: c("#33383d", 0.65), slate: c("#5b626a", 0.7), seam: c("#40484e", 0.7), seamY: c("#c29512", 0.6),
      rail: c("#f2bd1c", 0.5), logo: c("#f2f2ee", 0.5), black: c("#1d1f22", 0.6), beacon: { color: "#c3242a", roughness: 0.3 }, lampRim: c("#16171a", 0.5), armrest: c("#55534c", 0.7),
      handle: c("#24282b", 0.6), hoseEnd: c("#9a8f80", 0.6),
    },
    paint: { cab: "nsYellow", cabRoof: "slate", hood: "nsGrey", panel: "nsYellow", cabFoot: "nsYellow", locker: "darkGrey", cabSeam: "seamY", seam: "seam", lampRim: "lampRim", lines: false, number: "2205" },
    under: { sill: "nsYellow", skirt: "darkGrey", apron: "darkGrey", beam: "darkGrey", beamFoot: "darkGrey", locker: "darkGrey", rail: "rail" },
  },
};

export const NS2200_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Ns2200Livery => LIVERIES[resolveParams(NS2200_PARAMS, v).livery!]!;

const SHARED: Record<string, MaterialSpec> = {
  reflector: { color: "#a9aeb1", metallic: 0.5, roughness: 0.3 }, bore: c("#2a2b2e", 0.6), markerRed: { color: "#5e1a1c", roughness: 0.25, lamp: { role: "tail" } },
  alu: { color: "#c4c8ca", metallic: 0.45, roughness: 0.4 }, louvre: c("#141518", 0.9), deck: c("#3a3b3c", 0.85), well: c("#131416", 0.9), exhaust: c("#2b2b2b", 0.9),
  steel: { color: "#6a6e72", metallic: 0.3, roughness: 0.5 }, bogie: c("#4a4a49", 0.8), boxCover: c("#5b5a57", 0.7), coil: c("#77756f", 0.6), cylinder: c("#55544f", 0.7), wheel: c("#3a3c3f", 0.6), tyre: { color: "#55575a", metallic: 0.3, roughness: 0.5 }, hook: c("#3b3d40", 0.6),
  underframe: c("#232528", 0.85), tank: c("#3d3e3f", 0.75), gauge: c("#d6d4ca", 0.6), bufferBlack: c("#26282b", 0.6), bufferFace: c("#4a4d51", 0.5), hoseRed: c("#c22a20", 0.5), cable: c("#5c5a55", 0.7),
};

/** The NS 2200 in a livery. */
export function ns2200(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v);
  const m = new MeshBuilder({ ...KIT_PALETTE, ...SHARED, ...l.palette });
  m.scope("body", () => {
    m.scope("cab", () => ns2200Cab(m, l.paint));
    m.scope("hood", () => ns2200Hood(m, l.paint));
  });
  m.scope("running gear", () => ns2200Under(m, l.under));
  return m;
}

// --- the distant model ---------------------------------------------------------------------------------

/** The cream line along the sides and its wings, two straight pieces a side, just off the shells. */
function lodLines(m: MeshBuilder): void {
  const d = 0.012, y0 = 2.12, y1 = 2.27;
  for (const s of [-1, 1]) {
    lodPolygon(m, "cream", [[-CAB_END, y0, s * (W + d)], [-CAB_REAR, y0, s * (W + d)], [-CAB_REAR, y1, s * (W + d)], [-CAB_END, y1, s * (W + d)]], [0, 0, s]);
    lodPolygon(m, "cream", [[-CAB_REAR, y0, s * (HOOD_W + d)], [HOOD_FRONT - 0.06, y0, s * (HOOD_W + d)], [HOOD_FRONT - 0.06, y1, s * (HOOD_W + d)], [-CAB_REAR, y1, s * (HOOD_W + d)]], [0, 0, s]);
    // the wing over an end: from the corner to the point
    const wing = (x0: number, x1: number, n: number, w: number) => lodPolygon(m, "cream", [[x0, 1.5, 0], [x1, y1 + 0.02, s * w], [x1, y0 - 0.02, s * w]], [n, 0, 0]);
    wing(HOOD_FRONT + d, HOOD_FRONT - 0.045, 1, HOOD_W);
    wing(-CAB_END - d, -CAB_END - d, -1, W);
  }
}

/** The distant model: the cab and the hood with their paint and windows, the frame, the skirts, the bogies, the silencer. */
export function ns2200Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), p = l.paint, u = l.under;
  const one = (y0: number, y1: number, mat: string): Band[] => [[y0, y1, mat]];
  const half = (CAB_END - CAB_REAR) / 2, back = CAB_REAR - 0.1;
  const cab: LodShell = {
    y0: SILL, xc: -(CAB_END + CAB_REAR) / 2,
    tip: [[SILL, half], [EAVE, half - 0.06], [CAB_CROWN, half - 0.1]],
    hw: LOD_CAB_HW,
    side: one(SILL, EAVE, p.cab).concat([[EAVE, CAB_CROWN, p.cabRoof]]), end: one(SILL, CAB_CROWN, p.cab), roof: p.cabRoof,
    sideWindows: windowBands([{ u: [-5.6, -4.7], y: [2.74, 3.37] }], 0),
    endWindows: windowBands([{ u: [-1.33, -0.68], y: [2.66, 3.37] }, { u: [0.68, 1.33], y: [2.66, 3.37] }], 0.3).map((w) => ({ ...w, ends: [-1] })),
  };
  const mid = (HOOD_FRONT - back) / 2, reach = (HOOD_FRONT + back) / 2;
  const hood: LodShell = {
    y0: WALK, xc: mid, ends: [1],
    tip: [[WALK, reach], [3.5, reach - 0.16], [HOOD_TOP, reach - 0.24]],
    hw: LOD_HOOD_HW,
    side: one(WALK, HOOD_TOP, p.hood), end: p.panel ? [[WALK, 3.4, p.panel], [3.4, HOOD_TOP, p.hood]] : one(WALK, HOOD_TOP, p.hood), roof: p.hood,
  };
  const parts: LodPart[] = [
    { draw: (m) => m.scope("frame", () => {
      lodSideBox(m, u.sill, [[-back, SILL], [6.36, SILL], [6.36, WALK], [-back, WALK]], -W, W, false);
      lodPolygon(m, "deck", [[-CAB_REAR, WALK, -W], [6.36, WALK, -W], [6.36, WALK, W], [-CAB_REAR, WALK, W]], [0, 1, 0]);
      lodSideBox(m, u.skirt, [[-CAB_END, 0.32], [-5.6, 0.32], [-4.8, SILL], [-CAB_END, SILL]], -1.4, 1.4, false);
      lodPolygon(m, u.apron, [[-CAB_END, 0.32, -1.4], [-CAB_END, 0.32, 1.4], [-CAB_END, SILL, 1.4], [-CAB_END, SILL, -1.4]], [-1, 0, 0]);
      lodSideBox(m, u.skirt, [[5.6, 0.32], [6.36, 0.32], [6.36, 1.42], [4.8, SILL]], -1.35, 1.35, false);
      lodPolygon(m, u.beam, [[6.36, 0.32, -1.35], [6.36, 0.32, 1.35], [6.36, 1.42, 1.35], [6.36, 1.42, -1.35]], [1, 0, 0]);
    }) },
    { draw: (m) => m.scope("running gear", () => { for (const e of [-1, 1]) lodBogie(m, e * PIVOT, HALF_BASE + WHEEL_R, 0.98); }) },
    ...(p.lines ? [{ draw: (m: MeshBuilder) => m.scope("lining", () => lodLines(m)) }] : []),
    { optional: 50, draw: (m) => m.scope("tank", () => lodSideBox(m, "tank", [[-0.7, 0.24], [0.62, 0.24], [0.62, SILL], [-0.7, SILL]], -1.2, 1.2)) },
    { draw: (m) => m.scope("silencer", () => lodRoofBox(m, "alu", -3.45, 2.5, 0.48, 0.4, HOOD_TOP - 0.01, 3.98)) },
  ];
  return fitLod({ palette: { ...KIT_PALETTE, ...SHARED, ...l.palette }, shells: [cab, hood], parts }, 100);
}
