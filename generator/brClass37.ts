// The British Rail Class 37 (English Electric Type 3): a Co-Co diesel-electric of 1960 with a long rounded
// nose ahead of each cab. Three photographed locomotives, each with the nose of its time: D6712 in green with
// split headcode boxes at the corners and a small yellow panel; 37 263 in BR blue with the one centre panel of
// the later batches, a yellow end and a snowplough; 37 019 in Railfreight Distribution grey, its boxes taken
// off and the gangway doors left. Body: brClass37Body.ts; cabs: brClass37Nose.ts; running gear:
// brClass37Under.ts; all measured on photographs (assets/br-class-37/SOURCES.md).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { DIESEL_PALETTE, paint as C } from "./dieselParts.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS, type LodBand } from "./lodKit.ts";
import { locoLod } from "./lodLocos.ts";
import { CANT, CROWN, FOOT, RADIATOR, TIP, WAIST, brClass37Body, half, type C37Livery } from "./brClass37Body.ts";
import { CAB_WINDOW, brClass37Cab } from "./brClass37Nose.ts";
import { PIVOT, brClass37Under } from "./brClass37Under.ts";

type Palette = Record<string, MaterialSpec>;

const BASE: Palette = {
  ...DIESEL_PALETTE,
  yellow: C("#eab91f"),
  yellowDark: C("#c1961c"),
  deep: C("#17191a", 0.9),
  fin: C("#33383a", 0.8),
  recess: C("#1b1d1e", 0.9),
  railWhite: C("#d9dbd6", 0.5),
  fitting: C("#3a3d3e", 0.6),
  under: C("#242527", 0.9),
  beam: C("#2c2d2e", 0.8),
  bogie: C("#35342f", 0.85),
  bogieEdge: C("#48443b", 0.8),
  tyre: C("#4b4843", 0.7),
  wheel: C("#3a3733", 0.75),
  spring: C("#5a4f43", 0.8),
  cylinder: C("#615948", 0.75),
  tank: C("#3c3d3d", 0.8),
  buffer: C("#3b3b3a", 0.6),
  bufferWorn: C("#5b5a56", 0.5),
  bufferPaint: C("#2f3031", 0.7),
  hosePale: C("#8f8d84", 0.7),
  cockRed: C("#b0372a", 0.6),
  cockYellow: C("#cfa92a", 0.6),
  hornBox: C("#2d2e2e", 0.8),
};

interface Paint extends C37Livery { title: string; palette: Palette }

const GREEN: Palette = {
  body: C("#34503f"), upper: C("#34503f"), roofPaint: C("#a9b0ae", 0.7), surround: C("#a2aba9"), bonnet: C("#9aa4a3"), frame: C("#a2aba9"),
  roofDark: C("#7b8381", 0.8), gutter: C("#8c9492", 0.7), doorPaint: C("#2b4336"), stepPlate: C("#c9cdc6"), ribPaint: C("#b4bbb6"), bracePaint: C("#2b4336"),
  slat: C("#4f6a5d"), noseSlat: C("#516b5e"), noseFrame: C("#34503f"), joint: C("#213529"), bufferPaint: C("#a63a30"), hornBox: C("#7b8381", 0.8), beam: C("#2a3f33"),
  crestCream: C("#d8cda0"), crestRed: C("#a83c2e"), crestDark: C("#5a5a3c"),
};
const BLUE: Palette = {
  body: C("#2d5f79"), upper: C("#2d5f79"), roofPaint: C("#31576c", 0.7), surround: C("#2d5f79"), bonnet: C("#2d5f79"), frame: C("#264f67"),
  roofDark: C("#223f4f", 0.8), gutter: C("#264f67"), doorPaint: C("#285570"), stepPlate: C("#264f67"), ribPaint: C("#2d5f79"), bracePaint: C("#6f8f9f"),
  slat: C("#3f7089"), noseSlat: C("#3f7089"), noseFrame: C("#2d5f79"), joint: C("#1d4257"),
};
const GREY: Palette = {
  body: C("#c4c1b2"), upper: C("#a3a5a2"), roofPaint: C("#6e6f6b", 0.75), surround: C("#44433f"), bonnet: C("#4b4a46"), frame: C("#8d8f8c"),
  roofDark: C("#454542", 0.8), gutter: C("#c9b394"), doorPaint: C("#3a3a38"), stepPlate: C("#cfc9b0"), ribPaint: C("#b4b5b0"), bracePaint: C("#8b8a80"),
  slat: C("#6f706a"), noseSlat: C("#b3af9f"), noseFrame: C("#a9a596"), joint: C("#98968a"),
  markRed: C("#cf4a45"), markYellow: C("#ecbc2c"), numberInk: C("#2a2b2c"), capRed: C("#a8433a"),
};

const LIVERIES: Record<string, Paint> = {
  green: { title: "BR green", number: "D6712", form: "split", yellow: "panel", louvreFoot: [1.96, 1.96], cowl: true, plough: false, numbers: "both", mark: "roundel", palette: GREEN },
  brBlue: { title: "BR blue", number: "37 263", form: "centre", yellow: "end", louvreFoot: [1.96, 1.96], cowl: false, plough: true, numbers: "left", mark: "arrow", palette: BLUE },
  railfreight: { title: "Railfreight", number: "37 019", form: "flush", yellow: "end", louvreFoot: [1.49, 1.96], cowl: false, plough: false, numbers: "left", mark: "distribution", palette: GREY },
};
export const CLASS37_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, l]) => [k, l.title])))];
const liveryOf = (v?: ParamValues): Paint => LIVERIES[resolveParams(CLASS37_PARAMS, v).livery!]!;

/** The Class 37 in a photographed locomotive's paint. */
export function brClass37(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...BASE, ...l.palette });
  m.scope("body", () => {
    brClass37Body(m, l);
    for (const e of [1, -1]) m.scope(e > 0 ? "front cab" : "rear cab", () => brClass37Cab(m, l, e));
  });
  brClass37Under(m, l);
  return m;
}

/** The Class 37 for distant views (docs/models/lod.md): the arched body with its cab fronts over two long, lower noses. */
export function brClass37Lod(v?: ParamValues, budget = 100): MeshBuilder {
  const l = liveryOf(v), CAB = 7.2;
  const side: LodBand[] = [[FOOT, WAIST, "body"], [WAIST, CANT, l.mark === "distribution" ? "upper" : "body"], [CANT, 5, "roofPaint"]];
  const end: LodBand[] = l.yellow === "end" ? [[FOOT, 5, "yellow"]] : [[FOOT, 1.95, "yellow"], [1.95, 5, "body"]];
  return locoLod({
    palette: { ...BASE, ...l.palette, [LOD_GLASS]: BASE.glass! },
    shells: [
      {
        y0: FOOT, hw: [[FOOT, 1.35], [WAIST, 1.335], [CANT, half(CANT)], [3.7, 0.78], [CROWN, 0.1]], tip: [[FOOT, CAB], [WAIST, CAB], [CANT, 7.1], [3.7, 6.98], [CROWN, 6.6]],
        side, end: [[FOOT, 5, "surround"]], roof: "roofPaint",
        endWindows: [{ u: [-1.05, 1.05], y: [3.1, 3.66], mat: LOD_GLASS }],
        sideWindows: [
          { u: [RADIATOR.x[0], RADIATOR.x[1]], y: [RADIATOR.y[0], RADIATOR.y[1]], mat: "deep" },
          { u: [5.66, CAB_WINDOW[1]![0]], y: [2.65, 3.25], mat: LOD_GLASS, mirror: true, optional: 1 },
        ],
      },
      ...[-1, 1].map((e) => ({
        y0: FOOT, xc: e * (CAB - 0.02), hw: [[FOOT, 1.345], [WAIST, 1.33], [3.13, 0.35]] as Array<[number, number]>, tip: [[FOOT, TIP - CAB], [WAIST, TIP - CAB], [3.13, TIP - CAB - 0.35]] as Array<[number, number]>,
        side: [[FOOT, WAIST, "body"], [WAIST, 5, "bonnet"]] as LodBand[], end, roof: "bonnet", ends: [e],
      })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.7, top: FOOT })),
    boxes: [{ name: "tanks", mat: "tank", x: [-2.2, 2.6], y: [0.33, FOOT], w: 1.2, top: false, optional: 2 }],
  }, budget);
}
