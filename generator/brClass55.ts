// The British Rail Class 55 Deltic (English Electric): a Co-Co diesel-electric of 1961 with two engine rooms
// between big rounded noses. Two photographed locomotives, each with the nose of its time: D9009 Alycidon in
// two-tone green with its headcode blind and a small yellow panel, and 55 019 Royal Highland Fusilier in BR
// blue with yellow ends and two marker lamps in the plated-over box. Body: brClass55Body.ts; cabs:
// brClass55Nose.ts; running gear: brClass55Under.ts; all measured on photographs
// (assets/br-class-55/SOURCES.md).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { DIESEL_PALETTE, paint as C } from "./dieselParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { locoLod } from "./lodLocos.ts";
import { BAND, CROWN, FOOT, GRILLE, brClass55Body, half, type C55Livery } from "./brClass55Body.ts";
import { TIP, brClass55Cab } from "./brClass55Nose.ts";
import { PIVOT, brClass55Under } from "./brClass55Under.ts";

type Palette = Record<string, MaterialSpec>;

const BASE: Palette = {
  ...DIESEL_PALETTE,
  yellow: C("#eab91f"),
  yellowDark: C("#c1961c"),
  deep: C("#17191a", 0.9),
  recess: C("#1b1d1e", 0.9),
  fitting: C("#3a3d3e", 0.6),
  rail: C("#232425", 0.6),
  horn: C("#2b2d2f", 0.5),
  under: C("#242527", 0.9),
  warn: C("#c8773a", 0.6),
  winFrame: C("#c3c6c4", 0.4),
  winBar: C("#8f9492", 0.5),
  plateRed: C("#a3272b", 0.5),
  plateRim: C("#d4d2c6", 0.4),
  plateInk: C("#e6e4da", 0.4),
  sockets: C("#c8552c", 0.6),
  fanRed: C("#6d3f33", 0.8),
  mesh: C("#7d8382", 0.7),
  beam: C("#2c2d2e", 0.8),
  bogie: C("#353535", 0.85),
  bogieEdge: C("#474642", 0.8),
  tyre: C("#4b4843", 0.7),
  wheel: C("#343230", 0.75),
  spring: C("#454340", 0.8),
  cylinder: C("#444340", 0.75),
  tank: C("#38393a", 0.8),
  buffer: C("#3b3b3a", 0.6),
  bufferWorn: C("#5b5a56", 0.5),
  bufferPaint: C("#2f3031", 0.7),
  hosePale: C("#8f8d84", 0.7),
  cockRed: C("#b0372a", 0.6),
};

interface Paint extends C55Livery { title: string; palette: Palette }

const GREEN: Palette = {
  body: C("#2f4a3b"), roofSide: C("#2f4a3b"), roofPaint: C("#7f8684", 0.7), band: C("#a2a83a"), cream: C("#e9e6d6"), doorPaint: C("#304a3a"),
  slat: C("#40594b"), noseSlat: C("#3a5446"), noseFrame: C("#2f4a3b"), joint: C("#213529"), ribPaint: C("#4a6656"), sillPaint: C("#4a6656"), ventPaint: C("#22362b"),
  deckPaint: C("#737a78", 0.8), deckEdge: C("#8d9391", 0.7), holeRim: C("#2b4336"), kickPlate: C("#8d8f8a"), kickDark: C("#585a50"), engineFrame: C("#b9bdba", 0.4), capRim: C("#6e4a38"), capFace: C("#c9c7b8"),
  bufferPaint: C("#a63a30"), hosePale: C("#e4e4de", 0.6),
  crestCream: C("#d8cda0"), crestRed: C("#a83c2e"), crestDark: C("#2c3a30"), crestBlue: C("#3f6a94"),
};
const BLUE: Palette = {
  body: C("#2d5f79"), roofSide: C("#2d5f79"), roofPaint: C("#2f5c74", 0.65), band: C("#2d5f79"), cream: C("#2d5f79"), doorPaint: C("#285570"),
  slat: C("#30627c"), noseSlat: C("#2a566d"), noseFrame: C("#2d5f79"), joint: C("#1d4257"), ribPaint: C("#3a6b85"), sillPaint: C("#3a6b85"), ventPaint: C("#1a3a4c"),
  deckPaint: C("#2a5266", 0.8), deckEdge: C("#48748b", 0.7), holeRim: C("#264f67"), kickPlate: C("#264f67"), capRim: C("#1d4257"), capFace: C("#6d7c82"),
  engineFrame: C("#6d8490"), dataInk: C("#b9c6cc"),
};

const LIVERIES: Record<string, Paint> = {
  twoToneGreen: { title: "Two-tone green", number: "D9009", name: "ALYCIDON", form: "headcode", code: "2A16", mark: "roundel", hatch: false, cap: 9.44, palette: GREEN },
  brBlue: { title: "BR blue", number: "55 019", name: "ROYAL|HIGHLAND FUSILIER", form: "lamps", code: "", mark: "arrow", hatch: true, cap: 9.26, palette: BLUE },
};
export const CLASS55_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, l]) => [k, l.title])))];
const liveryOf = (v?: ParamValues): Paint => LIVERIES[resolveParams(CLASS55_PARAMS, v).livery!]!;

/** The Deltic in a photographed locomotive's paint. */
export function brClass55(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...BASE, ...l.palette });
  m.scope("body", () => {
    brClass55Body(m, l);
    for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => brClass55Cab(m, l, e));
  });
  brClass55Under(m, l);
  return m;
}

/** The Deltic for distant views (docs/models/lod.md): one long lower body out to both noses, and the arched roof with its cab fronts standing on it. */
export function brClass55Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), CAB = 8.35, green = l.mark === "roundel", [g0, g1] = GRILLE.u, SH = 3.35, SEAM = 2.74, NOSE_TOP = 3.24;
  return locoLod({
    palette: { ...BASE, ...l.palette, [LOD_GLASS]: BASE.glass! },
    shells: [
      {
        y0: FOOT, hw: [[FOOT, 1.24], [SEAM, 1.31], [NOSE_TOP, 0.6]], tip: [[FOOT, TIP], [SEAM, TIP - 0.06], [NOSE_TOP, TIP - 0.6]],
        side: [[FOOT, BAND, "band"], [BAND, 5, "body"]], end: green ? [[FOOT, BAND, "band"], [BAND, SEAM, "yellow"], [SEAM, 5, "body"]] : [[FOOT, 5, "yellow"]], roof: "body",
      },
      {
        y0: SEAM, hw: [[SEAM, 1.312], [SH, half(SH)], [3.7, 0.8], [CROWN, 0.1]], tip: [[SEAM, CAB + 0.15], [SH, CAB - 0.05], [3.7, 8.12], [CROWN, 7.7]],
        side: [[SEAM, 3.7, "body"], [3.7, 5, "roofPaint"]], end: [[SEAM, 5, "cream"]], roof: "roofPaint",
        endWindows: [{ u: [-0.95, 0.95], y: [3.36, 3.68], mat: LOD_GLASS }],
        sideWindows: [
          { u: [6.74, 7.9], y: [2.8, 3.3], mat: LOD_GLASS, mirror: true },
          { u: [g0, g1], y: [3.08, 3.3], mat: "deep", mirror: true, optional: 3 },
        ],
      },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.6, top: FOOT })),
    boxes: [{ name: "tanks", mat: "tank", x: [-3.8, 3.8], y: [0.37, FOOT], w: 1.18, top: false, optional: 2 }],
  }, budget);
}
