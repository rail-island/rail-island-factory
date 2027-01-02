// The DB class 120, the first series-built locomotive with three-phase drive (BBC, Henschel, Krupp, Krauss-Maffei, 1987-1989):
// its liveries, each after a photographed engine with that engine's fittings and number, and the distant model. The body is
// deBr120Body.ts on the skin of deBr120Skin.ts, the roof's equipment deBr120Roof.ts, everything below the body
// deBr120Under.ts. Published figures: 19,200 mm over the buffers, pivots 10,200 mm apart, 2,800 mm in a bogie, wheels of
// 1,250 mm, 3,930 mm high; the rest is measured on photographs (assets/db-120/SOURCES.md; docs/models/germany-trains.md).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { LOD_GLASS } from "./lodKit.ts";
import { locoLod } from "./lodLocos.ts";
import { SCREEN, br120Body, type Look } from "./deBr120Body.ts";
import { br120Roof } from "./deBr120Roof.ts";
import { CROWN, FOOT, HW, KINK, ROOF_EDGE, SLOPE, WALL_TOP, noseX } from "./deBr120Skin.ts";
import { HALF_BASE, PIVOT, br120Bogie, br120End, br120Middle } from "./deBr120Under.ts";

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  look: Look;
}

const BASE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  underframe: c("#1d1e1f", 0.85),
  hollow: c("#101112", 0.9),
  rubber: c("#17181a", 0.7),
  beam: c("#26282a", 0.75),
  bolt: c("#4b4e50", 0.6),
  tread: c("#b4b6b3", 0.6),
  buffer: c("#383b3d", 0.7),
  bufferRod: c("#484a4c", 0.55),
  bufferHead: c("#45484a", 0.65),
  coupler: c("#5a5d5f", 0.5),
  hose: c("#34373a", 0.7),
  hoseCock: c("#54575a", 0.55),
  cock: c("#b3261e", 0.6),
  guard: c("#3b3d3f", 0.7),
  wheel: c("#3b3a38", 0.75),
  steel: c("#57544f", 0.6),
  cable: c("#55585a", 0.7),
  step: c("#4c4f51", 0.7),
  stepEdge: c("#c3c5c2", 0.6),
  screenRim: c("#d3d6d5", 0.4),
  sideRim: c("#8f9496", 0.45),
  wiper: c("#17181a", 0.7),
  wiperLight: c("#8d9294", 0.5),
  bezel: c("#a9adad", 0.45),
  bezelShade: c("#777b7c", 0.55),
  lampRim: c("#868c8e", 0.45),
  drip: c("#222324", 0.8),
  cover: c("#2e3133", 0.75),
  chrome: c("#c8cbcb", 0.4),
  white: c("#f2f2ee", 0.5),
  smallText: c("#d5d7d4", 0.6),
  digits: c("#f0f0ec", 0.55),
  crate: c("#5b5f61", 0.65),
  louvre: c("#17181a", 0.85),
  bus: c("#85888a", 0.5),
  postCap: c("#5c5e5f", 0.6),
  breaker: c("#7c2420", 0.6),
};

const LIVERIES: Record<string, Livery> = {
  // 120 141-7 fresh from the works at Freimann in 1988: orient red all over with the pebble grey bib, red pantographs and a
  // black running gear; the light filters round the dark middle panel as on the Bartelsgraben viaduct
  orientRed: {
    title: "Orient red",
    palette: {
      body: c("#b3222d"), bodySeam: c("#7d151d", 0.7), roof: c("#ac2a33", 0.65), roofSeam: c("#7b1a21", 0.7), ledge: c("#8d2129", 0.7), ledgeBolt: c("#5a1318", 0.75),
      bib: c("#ccd1cf", 0.5), fieldFrame: c("#b8bcbb", 0.55), filter: c("#dad9d0", 0.6), filterLine: c("#a5a69f", 0.65), panel: c("#66707a", 0.5), panelSeam: c("#4d565f", 0.6), louvre: c("#2b3036", 0.8), crate: c("#66707a", 0.6),
      coverRim: c("#8a1a22", 0.7), pantograph: c("#a92a2a", 0.6), insulator: c("#3f2a25", 0.6), whistle: c("#8d2129", 0.6),
      bogie: c("#2c2e30", 0.7), bogieLight: c("#3f4244", 0.65), spring: c("#565b5f", 0.5), damper: c("#6c7174", 0.5), bracket: c("#3a3d40", 0.7), bracketEdge: c("#6f7477", 0.6),
      tank: c("#33363a", 0.7), tankSeam: c("#54585b", 0.7), pipe: c("#45494c", 0.65), box: c("#383b3e", 0.7), fin: c("#565b5e", 0.6),
    },
    look: { low: [[FOOT, KINK, "body"]], front: "bib", emblem: "keks", number: "120 141-7", wallNumber: "under", bars: [-1], holders: [-0.41], wipers: "flat" },
  },
  // 120 149-0 at Frankfurt: traffic red over the grey band, the DB AG's emblem between two white bars, dark filters in a
  // smooth silver chamfer, the running gear in dusty grey
  trafficRed: {
    title: "Traffic red",
    palette: {
      body: c("#dc1820"), bodySeam: c("#99131a", 0.7), roof: c("#b24a4a", 0.75), roofSeam: c("#7c3a3a", 0.75), ledge: c("#6d4f4d", 0.75), ledgeBolt: c("#2b2222", 0.8),
      drip: c("#4a1a1c", 0.75), grey: c("#5e666b", 0.6), yellow: c("#d8b43a", 0.6), holder: c("#c5c8c6", 0.55), fieldFrame: c("#c2c6c7", 0.45), filter: c("#3d4042", 0.75), filterLine: c("#8b8f90", 0.6), panel: c("#b3babd", 0.4), panelSeam: c("#8d9497", 0.5),
      coverRim: c("#3a4043", 0.7), pantograph: c("#4a4d50", 0.6), insulator: c("#5d3a35", 0.65), whistle: c("#a52a26", 0.6),
      bogie: c("#3f4041", 0.8), bogieLight: c("#74756f", 0.75), step: c("#83857f", 0.7), spring: c("#94948d", 0.55), damper: c("#9da3a5", 0.5), bracket: c("#6d6f6c", 0.75), bracketEdge: c("#b3b5b0", 0.6),
      tank: c("#55574f", 0.75), tankSeam: c("#77796f", 0.75), pipe: c("#7a7b76", 0.7), box: c("#5f615d", 0.75), fin: c("#85867f", 0.65), cock: c("#6e3330", 0.7),
    },
    look: { low: [[FOOT, 1.57, "grey"], [1.57, KINK, "body"]], line: "smallText", front: "bars", emblem: "ag", number: "120 149-0", wallNumber: "band", bars: [-1, 1], holders: [-0.41, 0.41], wipers: "upright" },
  },
};

export const BR120_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(BR120_PARAMS, v).livery!]!;

export function db120(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...BASE, ...l.palette });
  m.scope("body", () => br120Body(m, l.look));
  m.scope("roof", () => br120Roof(m));
  m.scope("front end", () => br120End(m));
  m.scope("rear end", () => m.turned(0, () => br120End(m)));
  m.scope("underframe", () => br120Middle(m));
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => br120Bogie(m, e * PIVOT)));
  });
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the leaning face, the panes, the chamfer's band, the paint's fields. */
export function db120Lod(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), bib = l.look.front === "bib";
  const side: Array<readonly [number, number, string]> = [...l.look.low, [KINK, CROWN, "body"]];
  const front: Array<[number, number, string]> = bib ? [[FOOT, 2.05, "body"], [2.05, 2.54, "bib"], [2.54, CROWN, "body"]] : [[FOOT, 2.0, "body"], [2.0, 2.28, "white"], [2.28, CROWN, "body"]];
  const back = 0.2;
  return locoLod({
    palette: { ...BASE, ...l.palette },
    shells: [{
      y0: FOOT, hw: [[FOOT, HW], [WALL_TOP, HW], [ROOF_EDGE.y, ROOF_EDGE.z], [CROWN, 0.9]],
      tip: [[FOOT, noseX(FOOT) - back], [KINK, noseX(KINK) - back], [3.6, noseX(3.6) - back], [CROWN, SLOPE]],
      side, end: front, roof: "roof",
      endWindows: [{ u: [-SCREEN.half, SCREEN.half], y: SCREEN.y, mat: LOD_GLASS }],
      sideWindows: [{ u: [-6.05, -2.41], y: [WALL_TOP + 0.02, 3.82], mat: "filter" }, { u: [-2.41, 2.33], y: [WALL_TOP + 0.02, 3.82], mat: "panel" }, { u: [2.33, 6.05], y: [WALL_TOP + 0.02, 3.82], mat: "filter" }],
    }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + 0.62, top: FOOT })),
    boxes: [{ name: "transformer", mat: "tank", x: [-2.3, 2.3], y: [0.45, FOOT], w: 1.2, top: false, optional: 2 }],
  });
}
