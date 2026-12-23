// The DB class 218, the last of the V 160 family's B'B' diesel-hydraulics (Krupp, Henschel, Krauss-Maffei, MaK, 1968-1979): its
// liveries, each after a photographed engine with that engine's fittings and number, and the distant model. The body is
// deBr218Body.ts on the skin of deBr218Skin.ts, everything below it deBr218Under.ts. Published figures: 16,400 mm over the
// buffers, 3,000 mm wide, pivots 8,600 mm apart, 2,800 mm in a bogie, wheels of 1,000 mm; the rest is measured on photographs
// (assets/db-218/SOURCES.md; docs/models/germany-trains.md). +X is the engine's "2" end.
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0. No `node:` imports.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { enumParam } from "./emuParts.ts";
import { locoLod } from "./lodLocos.ts";
import { BAND_END, BAND_Y, PEBBLE, SCREEN, SEAM, br218Body, type Look } from "./deBr218Body.ts";
import { CROWN, EAVE, FOOT, HW, NOSE, ROOF_HW } from "./deBr218Skin.ts";
import { BUFFERS, HALF_BASE, PIVOT, br218Bogie, br218End, br218Tank } from "./deBr218Under.ts";

export const BR218_LENGTH = 2 * BUFFERS;

interface Livery {
  title: string;
  palette: Record<string, MaterialSpec>;
  look: Look;
  /** The buffer beam's paint. */
  beam: string;
}

const BASE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  underframe: c("#1c1d1e", 0.85),
  hollow: c("#0f1011", 0.9),
  rubber: c("#17181a", 0.7),
  wiper: c("#141516", 0.7),
  bogie: c("#2b2c2d", 0.8),
  bogieLight: c("#3d3f41", 0.75),
  sandbox: c("#353739", 0.75),
  spring: c("#4a4d50", 0.6),
  tank: c("#3a3c3e", 0.7),
  tankSeam: c("#66696b", 0.7),
  steel: c("#55504b", 0.6),
  wheel: c("#3a3632", 0.8),
  buffer: c("#242526", 0.7),
  bufferRod: c("#4b4d4f", 0.55),
  bufferHead: c("#6b6d6d", 0.6),
  hose: c("#2a2b2c", 0.75),
  hoseCock: c("#b3261e", 0.6),
  label: c("#e4e4e0", 0.6),
  ladder: c("#3a3c3e", 0.7),
  stepEdge: c("#b9bab8", 0.6),
  roof: c("#55575a", 0.75),
  roofSeam: c("#2a2b2d", 0.8),
  roofDark: c("#333537", 0.8),
  roofDuct: c("#494b4e", 0.75),
  whistle: c("#8d8a82", 0.6),
  exhaust: c("#5e4a40", 0.85),
  exhaustIn: c("#2b2523", 0.9),
  band: c("#5f6469", 0.55),
  bandSeam: c("#34373a", 0.7),
  louvre: c("#1f2123", 0.8),
  slat: c("#6b6f73", 0.6),
  mesh: c("#34383c", 0.75),
  meshLine: c("#4d5257", 0.75),
  bandRim: c("#c4c7c8", 0.45),
  lampPanel: c("#5d5f5e", 0.6),
  lampEdge: c("#b2b4b3", 0.5),
  lampRing: c("#d3d5d4", 0.4),
  chrome: c("#c5c8c9", 0.4),
  bracket: c("#9b9d9c", 0.6),
  lampSide: c("#55585a", 0.65),
  topRing: c("#4a4c4e", 0.6),
  flash: c("#e5b72c", 0.6),
  white: c("#f2f2ee", 0.5),
  smallText: c("#c9cbc9", 0.6),
};

const LIVERIES: Record<string, Livery> = {
  // 218 209-5 in the seventies: purple red over a black frame with the cream line, no hoods on the exhausts yet
  purpleRed: {
    title: "Purple red",
    palette: {
      body: c("#8a1c25"), bodySeam: c("#5c1118", 0.7), bodyShade: c("#5e1219", 0.7), frameGrey: c("#33332f", 0.75), frameShade: c("#1e1e1c", 0.8), frameRail: c("#55544e", 0.6),
      cream: c("#e3d5ae"), ledge: c("#e3d5ae"), shelf: c("#3b3b37", 0.75), bracket: c("#d8c79a", 0.6), topRing: c("#d9d4c6", 0.5), ledgeShade: c("#24241f", 0.8), bandRim: c("#ebe6d5"), roof: c("#4b4640", 0.8), roofDuct: c("#3f3b36", 0.8), grilleField: c("#4d1419", 0.75), cooling: c("#26100f", 0.8), grilleSlat: c("#3a0f13", 0.8),
      lampPanel: c("#4a433b", 0.6), lampEdge: c("#8b857a", 0.5), band: c("#59554f", 0.55), mesh: c("#2b2826", 0.75),
    },
    beam: "frameGrey",
    look: {
      low: [[0, SEAM, "frameGrey"], [SEAM, 9, "body"]], bandFrame: "bandRim", mesh: "mesh", ledge: "ledge", line: "cream",
      grille: { field: "grilleField", cooling: "cooling", slats: "grilleSlat" },
      emblem: "keks", mark: { ink: "cream" }, digits: "cream", number: "218 209-5", numberOnFace: "under", numberOnWall: "under", hoods: false, screenRim: "rubber", brackets: [-0.36],
    },
  },
  // 218 137-8, the museum's engine in the City-Bahn's orient red with the pebble grey field round the lamps and the grilles
  orientRed: {
    title: "Orient red",
    palette: {
      body: c("#e8481c"), bodySeam: c("#a83211", 0.7), bodyShade: c("#a5310f", 0.7), pebble: c("#b7b8ad", 0.6), frameShade: c("#7d7e75", 0.75), frameRail: c("#c3c4b9", 0.6),
      ledge: c("#b7b8ad", 0.6), shelf: c("#b7b8ad", 0.6), ledgeShade: c("#77786f", 0.75), lowSeam: c("#85867c", 0.7), roof: c("#5a504a", 0.8), roofDuct: c("#4d4540", 0.8), band: c("#5b5450", 0.55), grilleSlat: c("#94958b", 0.7),
      navy: c("#16233f"), mesh: c("#a9a69c", 0.7), meshLine: c("#8b887f", 0.7), slat: c("#504b48", 0.7), louvre: c("#5f5955", 0.75), bogie: c("#4a3a2e", 0.85), bogieLight: c("#5e4a3a", 0.85), sandbox: c("#54422f", 0.85), spring: c("#6d5543", 0.8),
      tank: c("#4b5157", 0.7), lampPanel: c("#4a4c49", 0.5), smallText: c("#4a4b47", 0.7), bracket: c("#e8481c"), topRing: c("#cfd1d0", 0.4), digitsBlack: c("#1b1c1e", 0.7),
    },
    beam: "body",
    look: {
      low: [[0, PEBBLE[0], "body"], [PEBBLE[0], PEBBLE[1], "pebble"], [PEBBLE[1], 9, "body"]], bandFrame: "bandRim", mesh: "mesh", ledge: "ledge",
      grille: { frame: "pebble", field: "pebble", slats: "grilleSlat" },
      emblem: "keks", mark: { field: "navy", ink: "white", edge: "white" }, digits: "digitsBlack", number: "218 137-8", numberOnFace: "under", numberOnWall: "under", hoods: true, screenRim: "rubber", brackets: [-0.33, 0.34], digitOnDoor: true,
    },
  },
  // 218 400-0 at Munich: traffic red over the grey frame, the white field with the DB AG's emblem, the number over the crease
  trafficRed: {
    title: "Traffic red",
    palette: {
      body: c("#d01a1e"), bodySeam: c("#8e1014", 0.7), bodyShade: c("#87151a", 0.7), frameGrey: c("#5b5d5e", 0.7), frameShade: c("#333536", 0.8), ledge: c("#6c6e6f", 0.65), shelf: c("#646667", 0.65), ledgeShade: c("#2c2d2e", 0.8), lowSeam: c("#3a3b3c", 0.8),
      frameRail: c("#9a9c9c", 0.6), light: c("#dfe0db", 0.55), grilleField: c("#7d1216", 0.75), cooling: c("#64100f", 0.75), grilleSlat: c("#a81a1d", 0.7), bandRim: c("#a4a8aa", 0.5), band: c("#666b70", 0.55), lampPanel: c("#6f7170", 0.55),
    },
    beam: "frameGrey",
    look: {
      low: [[0, SEAM, "frameGrey"], [SEAM, 9, "body"]], bandFrame: "bandRim", mesh: "mesh", ledge: "ledge",
      grille: { field: "grilleField", cooling: "cooling", slats: "grilleSlat" },
      emblem: "ag", mark: { ink: "body" }, faceBand: "light", digits: "white", number: "218 400-0", numberOnFace: "over", numberOnWall: "frame", hoods: true, screenRim: "bandRim", brackets: [-0.31, 0.36],
    },
  },
};

export const BR218_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Livery => LIVERIES[resolveParams(BR218_PARAMS, v).livery!]!;

export function dbBr218(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder({ ...BASE, ...l.palette });
  m.scope("body", () => br218Body(m, l.look));
  m.scope("front end", () => br218End(m, l.beam));
  m.scope("rear end", () => m.turned(0, () => br218End(m, l.beam)));
  m.scope("underframe", () => br218Tank(m));
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => br218Bogie(m, e * PIVOT)));
  });
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the raked face, the panes' band, the paint's fields, the grey roof. */
export function dbBr218Lod(v?: ParamValues): MeshBuilder {
  // the paint's two broad fields: the narrow red foot of the orient red livery is left to the near model
  const l = liveryOf(v), fields = l.look.low.filter(([, b]) => b > 1.5), split = fields[0]![1];
  const paint: Array<[number, number, string]> = [[FOOT, split, fields[0]![2]], [split, EAVE, "body"], [EAVE, CROWN, "roof"]];
  return locoLod({
    palette: { ...BASE, ...l.palette },
    shells: [{
      y0: FOOT, hw: [[FOOT, HW], [2.7, HW], [EAVE, ROOF_HW], [CROWN, 0.45]],
      tip: [[FOOT, NOSE.foot], [2.7, NOSE.crease - 0.05], [EAVE, NOSE.eave], [CROWN, NOSE.eave - 1.2]],
      side: paint, end: paint, roof: "roof",
      endWindows: [{ u: [-SCREEN[1]![0], SCREEN[1]![0]], y: [SCREEN[0]![1], SCREEN[2]![1]], mat: "lodGlass" }],
      sideWindows: [{ u: [-BAND_END.wide, BAND_END.wide], y: BAND_Y, mat: "band" }],
    }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + 0.6, top: FOOT })),
    boxes: [
      ...(l.look.hoods ? [{ name: "exhausts", mat: "exhaust", x: [-4.55, -2.85] as const, y: [4.1, 4.53] as const, w: [0.2, 0.28] as const, optional: 4 }] : []),
    ],
  });
}
