// The DB V 200.0 (class 220 from 1968), the Krauss-Maffei / MaK B'B' diesel-hydraulic express locomotive of 1953 and 1956: its
// liveries, each after a photographed engine with that engine's fittings and number, and the distant model. The body is
// deV200Body.ts on the skin of deV200Skin.ts, everything below it deV200Under.ts. Published figures: 18,530 mm over the
// buffers, pivots 11,500 mm apart, 3,200 mm in a bogie, wheels of 950 mm; the rest is measured on photographs
// (assets/db-v200/SOURCES.md; docs/models/germany-trains.md).
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0. No `node:` imports.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { locoLod } from "./lodLocos.ts";
import { CAB, LOW_TRIM, PANE, SCREEN, v200Body, type Look } from "./deV200Body.ts";
import { CROWN, FOOT, HW } from "./deV200Skin.ts";
import { BUFFERS, HALF_BASE, PIVOT, v200Bogie, v200End, v200Tank } from "./deV200Under.ts";

export const V200_LENGTH = 2 * BUFFERS;

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  look: Look;
}

const BASE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  upper: c("#566069", 0.65),
  roof: c("#5b6266", 0.75),
  roofBar: c("#33383b", 0.8),
  skirt: c("#3f4b56", 0.7),
  skirtSeam: c("#20272d", 0.8),
  underframe: c("#1b1d1f", 0.85),
  hollow: c("#0f1112", 0.9),
  rubber: c("#17191b", 0.7),
  paneRim: c("#3a3d40", 0.6),
  wiper: c("#141516", 0.7),
  wiperRest: c("#8d9193", 0.6),
  slat: c("#454c51", 0.7),
  slatPost: c("#3c4347", 0.7),
  ovalRim: c("#1c1d1f", 0.6),
  ovalField: c("#4b4d4a", 0.7),
  ovalBar: c("#75776f", 0.6),
  flash: c("#e5b72c", 0.6),
  eye: c("#c9762c", 0.6),
  red: c("#b3261e", 0.6),
  white: c("#f1f1ec", 0.5),
  label: c("#cfd2cf", 0.6),
  bracket: c("#a9acac", 0.5),
  whistle: c("#6d6f6c", 0.6),
  exhaust: c("#454442", 0.85),
  stepEdge: c("#8b9195", 0.6),
  shelf: c("#23282c", 0.75),
  guard: c("#3c4449", 0.75),
  buffer: c("#24282b", 0.7),
  bufferRod: c("#8a7a5c", 0.5),
  bufferHead: c("#55585a", 0.6),
  bufferRing: c("#e9e9e4", 0.55),
  hose: c("#3a3835", 0.75),
  steel: c("#57504a", 0.6),
  wheel: c("#3d3733", 0.8),
  wheelHub: c("#2a2826", 0.8),
  mark: c("#d9d6cc", 0.7),
  bogie: c("#292b2d", 0.85),
  bogieLight: c("#3b3f42", 0.75),
  rimGrey: c("#4d5256", 0.7),
  socket: c("#c79a2a", 0.6),
};

const LIVERIES: Record<string, Livery> = {
  // V 200 007 as preserved: purple red between the silver trims, blue-grey above, the emblem over the nose number
  dbRed: {
    title: "DB red",
    palette: {
      body: c("#8e1f2a"), bodySeam: c("#5d131b", 0.7), bodyShade: c("#611420", 0.7),
      trim: { color: "#c4c7c9", metallic: 0.4, roughness: 0.4 }, trimSeam: c("#85898b", 0.6), trimLetter: c("#d3d6d7", 0.4),
    },
    look: { grip: 1, ovals: true, emblem: true, number: "V 200 007" },
  },
  // V 200 002 in 1985: orange red under white trims, the hood's sides and the roof silver white, slate only in the nose's V; the pre-series has no grilled ovals over its lamps and wears no emblem
  orientRed: {
    title: "Orient red",
    palette: {
      body: c("#c8462a"), bodySeam: c("#86290f", 0.7), bodyShade: c("#8c2d17", 0.7), trim: c("#efefea"), trimSeam: c("#a3a49f", 0.6), trimLetter: c("#efefea"),
      upper: c("#dcdedb", 0.55), roof: c("#d3d6d4", 0.65), vee: c("#4c5963", 0.65),
      skirt: c("#2b3230", 0.7), skirtSeam: c("#181d1c", 0.8), shelf: c("#1c2120", 0.75), guard: c("#2b302f", 0.75),
    },
    look: { grip: -1, ovals: false, emblem: false, number: "V 200 002", vee: "vee" },
  },
};

export const V200_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(V200_PARAMS, v).livery!]!;

export function dbV200(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...BASE, ...l.palette });
  m.scope("body", () => v200Body(m, l.look));
  m.scope("front end", () => v200End(m));
  m.scope("rear end", () => m.turned(0, () => v200End(m)));
  m.scope("underframe", () => v200Tank(m));
  m.scope("bogies", () => {
    m.scope("front bogie", () => m.bogie(() => v200Bogie(m)));
    m.scope("rear bogie", () => m.bogie(() => m.turned(0, () => v200Bogie(m))));
  });
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the bowed nose, the grey hood over the red, the panes' bands. */
export function dbV200Lod(v?: ParamValues): MeshBuilder {
  // the silver trims are too thin to show from afar: three broad fields, the hood's V as a level edge between its point and its corners
  const l = liveryOf(v), edge = 3.1, paint: Array<[number, number, string]> = [[FOOT, LOW_TRIM[1], "skirt"], [LOW_TRIM[1], edge, "body"], [edge, CROWN, "upper"]];
  return locoLod({
    palette: { ...BASE, ...l.palette },
    shells: [{
      y0: FOOT, hw: [[FOOT, HW], [edge, HW], [CROWN, 1.0]],
      tip: [[FOOT, 8.55], [edge, 8.1], [CROWN, 7.3]],
      side: paint, end: paint, roof: "roof",
      endWindows: [{ u: [-SCREEN[1]![0], SCREEN[1]![0]], y: [3.45, SCREEN[2]![1]], mat: "lodGlass" }],
      sideWindows: [{ u: [CAB.back[0], CAB.head], y: CAB.y, mat: "lodGlass" }, { u: [-CAB.head, -CAB.back[0]], y: CAB.y, mat: "lodGlass" }, { u: [-PANE.x[1], PANE.x[1]], y: PANE.y, mat: "lodGlass", optional: 1 }],
    }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + 0.45, top: FOOT })),
    boxes: [{ name: "tank", mat: "skirt", x: [-3.55, 3.55] as const, y: [0.3, FOOT] as const, w: [1.3, 1.48] as const }],
  });
}
