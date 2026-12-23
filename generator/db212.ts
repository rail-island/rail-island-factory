// The DB V 100.20 / class 212: the Deutsche Bundesbahn's centre-cab B'B'
// diesel-hydraulic branch-line locomotive (MaK and others, 1962-1966). One body
// in three paint schemes, so one design with a `livery` parameter: the old red
// with a light line (the default), ocean blue with beige hood ends, and traffic
// red. The shape is measured on photographs (assets/db-212/SOURCES.md): the body
// in db212Body.ts, what it stands on in db212Under.ts; this file holds the
// liveries and the distant model. The livery values and numbers come from
// vlakosimdb's db_212, db_212bb and db_212nr (assets/db-212/native), whose
// drawing the photographs contradict in most of the body.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import type { ShellSpec } from "./czElectricKit.ts";
import { DIESEL_PALETTE, c } from "./smallDieselKit.ts";
import { CAB, DECK, EAVE, LINE, LONG_END, ROOF, SCREEN, SHORT_END, SIDE_WINDOWS, db212Body, db212Shells, type Db212Paint } from "./db212Body.ts";
import { BUFFERS, FRAME, PIVOT, db212Under } from "./db212Under.ts";
import type { LodShell } from "./lodKit.ts";
import { czShellLod, locoLod, screen, sideWindows, type LodRect } from "./lodLocos.ts";

export { BUFFERS, PIVOT };

export interface Db212Livery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/diesel. */
  source: string;
  number: string;
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  paint: Db212Paint;
}

export const DB212_LIVERIES = {
  oldRed: {
    title: "Old red",
    source: "db_212",
    number: runningNumber("212", "325"),
    numberSource: "photographed in this paint in 2019 (212 325-5)",
    // the sole plates of 212 325 are greyed by dust, its posts red above the deck and black below
    palette: {
      body: c("#861d27"), hoodTop: c("#8a2731"), roofGrey: c("#7a2a30", 0.7), line: c("#dcdccb"), frameLine: c("#cfd0bf", 0.6),
      sill: c("#5d5e52", 0.75), rail: c("#8e1c25"), railLow: c("#26272a", 0.6),
    },
    paint: { sideLine: "line", endLine: "line", face: "body", faceInk: "ink", roof: "body", rail: "rail", strip: false, lampRim: "lampRim", emblem: [0.2, 0.165, 2.6] },
  },
  oceanBlue: {
    title: "Ocean blue",
    source: "db_212bb",
    number: runningNumber("212", "364"),
    numberSource: "photographed in ocean blue and beige in 1993 (212 364-4)",
    palette: {
      body: c("#17506b"), hoodTop: c("#33424c", 0.7), roofGrey: c("#3a4247", 0.75), face: c("#d8cdb0"), line: c("#d8cdb0"), frameLine: c("#cdc09c", 0.6),
      sill: c("#4a4448", 0.75), rail: c("#d2c7a4"), railLow: c("#c4b994"),
    },
    paint: { sideLine: "line", endLine: "face", face: "face", faceInk: "numberBlack", roof: "body", rail: "rail", strip: false, lampRim: "lampRim", emblem: [0.17, 0.125, 2.45] },
  },
  trafficRed: {
    title: "Traffic red",
    source: "db_212nr",
    number: runningNumber("212", "376"),
    numberSource: "the vlakosimdb model's; 212 376-8 is photographed in ocean blue only, the paint is 212 260's (714 010)",
    palette: {
      body: c("#cf241f"), hoodTop: c("#cf241f"), roofGrey: c("#a9adae", 0.7), line: c("#c9c9c6"), frameLine: c("#6b6e72", 0.65),
      sill: c("#5b5e62", 0.7), rail: c("#7e8286"), railLow: c("#7e8286"),
    },
    paint: { sideLine: "body", endLine: "body", face: "body", faceInk: "ink", roof: "body", rail: "rail", strip: true, lampRim: "lampRimGrey", emblem: [0.25, 0.19, 2.64] },
  },
} as const satisfies Record<string, Db212Livery>;

export const DB212_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "oldRed",
  values: Object.entries(DB212_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const DB212_NUMBER = DB212_LIVERIES.oldRed.number;

/** A livery's materials: its own, the shared dark parts and the darker shades its seams are drawn in. */
function paletteOf(l: Db212Livery): Record<string, MaterialSpec> {
  const shade = (m: MaterialSpec, k: number): MaterialSpec => ({ ...m, color: "#" + [1, 3, 5].map((i) => Math.round(parseInt(m.color.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("") });
  const own: Record<string, MaterialSpec> = { ...l.palette };
  return {
    ...DIESEL_PALETTE, ...own, bodySeam: shade(own.body!, 0.5), ...(own.face ? { faceSeam: shade(own.face, 0.55) } : {}),
    ink: c("#ecebe4"), numberBlack: c("#1c1d1f"), flash: c("#e6c020"), paneRim: c("#b9b6aa", 0.4),
    slot: c("#17181a", 0.9), deck: c("#4a4b49", 0.85), underframe: c("#26272a", 0.8), beamPlate: c("#303236", 0.7), bolt: c("#8d8f8c", 0.5), tank: c("#2f3033", 0.75),
    stepEdge: c("#a9a89d", 0.6), sillInk: c("#c9c9c0"), bogie: c("#292a2c", 0.85), bogieLight: c("#3b3c3d", 0.8), spring: c("#343537", 0.8), wheel: c("#2f2f30", 0.8), steel: c("#4c4d4f", 0.65),
    buffer: c("#2a2c2f", 0.7), bufferWear: c("#4c4d4e", 0.6), hose: c("#1a1b1c", 0.8), cock: c("#b8282a"), plough: c("#232426", 0.8), exhaust: c("#2a2b2d", 0.8),
    lampRim: c("#e4e2da"), lampRimGrey: c("#8c9094", 0.4), lampRed: c("#a81c20", 0.35),
  };
}

const resolved = (params?: ParamValues): Db212Livery => DB212_LIVERIES[resolveParams(DB212_PARAMS, params).livery as keyof typeof DB212_LIVERIES];

/** The V 100.20 in one of its liveries; the default is 212 325 in old red. */
export function db212(params?: ParamValues): MeshBuilder {
  const l = resolved(params);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => db212Body(m, l.paint, l.number));
  m.scope("underframe", () => db212Under(m));
  return m;
}

/** The V 100 / 212 for distant views (docs/models/lod.md, lodLocos.ts): the wide hoods, the cab under its arched roof. */
export function db212Lod(params?: ParamValues, budget = 100): MeshBuilder {
  const l = resolved(params);
  const { radiator, engine, short, cab } = db212Shells(l.paint);
  // the light line as one strip a side, the walls under it in one colour
  const plain = (mat: string): Band[] => [[DECK, 4.4, mat]];
  const strip = (a: number, b: number): LodRect[] => (l.paint.sideLine === "body" ? [] : [{ u: [a, b], y: LINE, mat: l.paint.sideLine }]);
  const endStrip = (e: number): LodRect[] => (l.paint.endLine === "line" ? [{ u: [-0.9, 0.9], y: LINE, mat: "line", ends: [e] }] : []);
  const hood = (sp: ShellSpec, x0: number, x1: number, e: number): LodShell => czShellLod(
    { ...sp, heights: [DECK, 3.13, 3.33], xc: (x0 + x1) / 2, tip: () => (x1 - x0) / 2, side: plain("body"), end: plain(l.paint.face) },
    { ends: [e], sideWindows: strip(x0, x1), endWindows: endStrip(e) },
  );
  const [w0, w1] = SIDE_WINDOWS.x;
  return locoLod({
    palette: paletteOf(l),
    shells: [
      hood({ ...radiator, hw: engine.hw }, LONG_END, CAB[0], -1), hood(short, CAB[1], SHORT_END, 1),
      czShellLod({ ...cab, heights: [DECK, 3.13, 3.9], side: plain("body"), end: plain("body") }, {
        endWindows: screen(SCREEN.z[0], SCREEN.z[1] - 0.1, ...SCREEN.y),
        sideWindows: [...sideWindows([{ u: [w0 + 0.1, w1 - 0.1], y: SIDE_WINDOWS.y }]), ...strip(...CAB)],
      }),
    ],
    boxes: [
      { name: "frame", mat: "sill", x: [FRAME[0], FRAME[1]], y: [1.05, DECK], w: 1.5 },
      { name: "cab roof", mat: "roofGrey", x: [ROOF[0] - 0.1, ROOF[1] + 0.1], y: [3.9, 4.22], w: [EAVE, 0.5] },
      { name: "radiator", mat: "bodySeam", x: [LONG_END - 0.015, LONG_END], y: [1.64, 2.98], w: 0.73, optional: 50 },
      { name: "tank", mat: "tank", x: [-1.03, 0.83], y: [0.3, 1.05], w: 1.45, top: false, optional: 45 },
      ...[-1, 1].map((e) => ({ name: "duct", mat: l.paint.roof, x: (e < 0 ? [-1.3, -0.6] : [1.3, 1.9]) as [number, number], y: [3.3, 4.26] as const, w: 0.21, optional: 25 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.65, top: 1.05 })),
  }, budget);
}
