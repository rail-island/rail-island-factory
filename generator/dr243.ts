// The LEW Hennigsdorf Bo'Bo' 15 kV 16.7 Hz locomotives of the Deutsche Reichsbahn: the DR 243 (DB 143 from 1992) and the
// faster DR 212 / DB 112 on the same body, as one design with a `livery` parameter: DR red with the white band, the
// S-Bahn's orange and white, the traffic red of 1997, and the 112 in orient red with the white bib. The 112 has one lamp a
// side and its bogie pivots 8.4 m apart instead of 8.5 m. Built from photographs (assets/dr-243/SOURCES.md): the body in
// dr243Body.ts, what it stands on in dr243Under.ts; this file holds the liveries, the roof and the distant model.
//
// Figures from de.wikipedia (DR-Baureihe 243): 16.64 m over the buffers, 3.3 m bogie wheelbase, 1.25 m wheels; the first
// layout came from vlakosimdb (assets/dr-243/native, COMPARISON.md), photographs win where they disagree with it.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { block } from "./vehicleParts.ts";
import { KIT_PALETTE, c, singleArm } from "./czElectricKit.ts";
import { BODY_PALETTE, CAB_WINDOW, CROWN, EAVES, FOOT, HALF, SCREEN, SLOPE, TIP, dr243Body, type Dr243Look } from "./dr243Body.ts";
import { BUFFERS, HALF_BASE, UNDER_PALETTE, dr243Bogies, dr243Under } from "./dr243Under.ts";
import { locoLod } from "./lodLocos.ts";
export { BUFFERS };

interface Livery {
  title: string;
  source: string;
  number: string;
  /** The photograph (assets/dr-243) the livery and the number are read from. */
  numberSource: string;
  palette: Record<string, MaterialSpec>;
  look: Omit<Dr243Look, "number">;
  /** Half the distance between the bogie pivots. */
  pivot: number;
}

export const DR243_LIVERIES = {
  dr243: {
    title: "DR 243",
    source: "dr_243",
    number: runningNumber("243", "864"),
    numberSource: "photo-243-864.jpg, in this livery",
    palette: {
      red: c("#a4141d", 0.42), redTrim: c("#86101a", 0.5), redShade: c("#6d0c13", 0.6), white: c("#e8e4d8", 0.5), frameBlack: c("#1b1b1d", 0.6), louvre: c("#3a3231", 0.8), slat: c("#66544f", 0.7),
      bogie: c("#6f6e69", 0.75), bogieLight: c("#96948d", 0.7), spring: c("#c0beb4", 0.55), pantograph: c("#8d3a34", 0.6), insulator: c("#5e3630", 0.45),
    },
    look: {
      bands: [[FOOT, CROWN, "red"]],
      cabBand: { mat: "white", line: [1.605, 1.7] },
      roof: "red", panel: "red", louvre: "louvre", frame: "frameBlack", rim: "silver", trim: "redTrim", socket: "redTrim", loop: "redTrim", rail: "redTrim",
      redLamps: true, initials: "DR", plate: true, frontNumberY: 1.785, sideNumber: { x: -0.06, y: 1.92, h: 0.13 }, ink: "white", frontInk: "white",
    },
    pivot: 4.25,
  },
  db143: {
    title: "DB 143 S-Bahn",
    source: "db_143",
    number: runningNumber("143", "617"),
    numberSource: "photo-bf-freiburg-breisg-143-617.jpg, in this livery",
    palette: {
      white: c("#e6e7e3", 0.45), whiteShade: c("#a5a7a4", 0.6), orange: c("#d8602b", 0.45), orangeShade: c("#96401c", 0.6), yellow: c("#e3a92a", 0.5), red: c("#c62a22", 0.45), black: c("#232324", 0.6),
      roof: c("#b4b5b1", 0.7), panel: c("#a5a7a4", 0.7), louvre: c("#3f3e3a", 0.8), slat: c("#6d6b64", 0.7),
      bogie: c("#302f2d", 0.8), bogieLight: c("#45433f", 0.75), spring: c("#6b6860", 0.65), pantograph: c("#6b4640", 0.6), insulator: c("#4c302a", 0.45),
    },
    look: {
      bands: [[FOOT, 1.63, "white"], [1.63, 1.73, "yellow"], [1.73, 2.67, "orange"], [2.67, SLOPE, "white"], [SLOPE, CROWN, "roof"]],
      roof: "roof", panel: "panel", louvre: "louvre", frame: "silver", rim: "white", trim: "white", socket: "silver", loop: "white", rail: "white",
      redLamps: true, frontBadge: { w: 0.6, h: 0.47, x: 0, y: 2.17, edge: "white", frame: "red", field: "white", ink: "red" },
      sideBadge: { w: 0.6, h: 0.42, x: 6.63, y: 2.13, edge: "white", frame: "red", field: "white", ink: "red" },
      plate: false, frontNumberY: 1.79, sideNumber: { x: 0, y: 1.4, h: 0.13 }, ink: "black", frontInk: "white",
    },
    pivot: 4.25,
  },
  db143vr: {
    title: "DB 143",
    source: "db_143vr",
    number: runningNumber("143", "837"),
    numberSource: "photo-143-837.jpg, in this livery",
    palette: {
      red: c("#cc1f1c", 0.42), redTrim: c("#a81817", 0.5), redShade: c("#8c1412", 0.6), grey: c("#707274", 0.55), white: c("#ecebe4", 0.5), panel: c("#9b9b96", 0.7), louvre: c("#3f3833", 0.8), slat: c("#6a6056", 0.7),
      bogie: c("#302e2b", 0.8), bogieLight: c("#46423d", 0.75), spring: c("#6a655c", 0.65), pantograph: c("#5d4a43", 0.6), insulator: c("#4c302a", 0.45),
    },
    look: {
      bands: [[FOOT, 1.49, "grey"], [1.49, CROWN, "red"]],
      roof: "red", panel: "panel", louvre: "louvre", frame: "silver", rim: "red", trim: "redTrim", socket: "silver", loop: "grey", rail: "white",
      redLamps: true, front: "bar", frontBadge: { w: 0.42, h: 0.3, x: 0, y: 2.157, edge: "white", frame: "red", field: "white", ink: "red" },
      sideBadge: { w: 0.64, h: 0.46, x: 0, y: 2.57, edge: "white", frame: "red", field: "red", ink: "white" },
      plate: false, frontNumberY: 1.79, sideNumber: { x: 0, y: 1.385, h: 0.13 }, ink: "white", frontInk: "white",
    },
    pivot: 4.25,
  },
  db112: {
    title: "DB 112",
    source: "db_112",
    number: runningNumber("112", "171"),
    numberSource: "photo-20-11-94-furstenwalde-spree-112-171-32181680603.jpg, in this livery",
    palette: {
      red: c("#b5282b", 0.42), redTrim: c("#8f1d20", 0.5), redShade: c("#771a1c", 0.6), grey: c("#47494c", 0.6), white: c("#e9e5da", 0.5), frameBlack: c("#232425", 0.6), panel: c("#8f8f8b", 0.7), louvre: c("#3a3634", 0.8), slat: c("#625c56", 0.7),
      bogie: c("#31302d", 0.8), bogieLight: c("#474540", 0.75), spring: c("#6c6960", 0.65), pantograph: c("#7a3c36", 0.6), insulator: c("#4c302a", 0.45),
    },
    look: {
      bands: [[FOOT, 1.49, "grey"], [1.49, CROWN, "red"]],
      roof: "red", panel: "panel", louvre: "louvre", frame: "frameBlack", rim: "silver", trim: "redTrim", socket: "redTrim", loop: "grey", rail: "redTrim",
      redLamps: false, front: "bib", frontBadge: { w: 0.42, h: 0.3, x: 0, y: 2.27, frame: "red", field: "white", ink: "red" },
      sideBadge: { w: 0.44, h: 0.32, x: 6.6, y: 2.1, frame: "white", field: "red", ink: "white" },
      plate: false, frontNumberY: 1.79, sideNumber: { x: -6.58, y: 2.04, h: 0.13 }, ink: "white", frontInk: "white",
    },
    pivot: 4.2,
  },
} as const satisfies Record<string, Livery>;

export const DR243_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "dr243",
  values: Object.entries(DR243_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const DR243_NUMBER = DR243_LIVERIES.dr243.number;

const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({
  ...KIT_PALETTE, ...BODY_PALETTE, ...UNDER_PALETTE,
  steel: c("#6a6e6f", 0.45), wheel: c("#4a4a48", 0.75), frame: c("#1e2022", 0.8), roofDark: c("#2b2a29", 0.8), pantoLight: c("#7b7a76", 0.55), copper: c("#5d443b", 0.6), black: c("#1b1c1e", 0.7),
  lampRed: { color: "#96101a", roughness: 0.3, lamp: { role: "tail" } },
  ...l.palette,
});

// ---------------------------------------------------------------------------
// The roof, triangulated between photo-143-837 and photo-bf-freiburg-breisg-143-617

/** The collectors: centre |x|, their insulators' half spread, the base frame's height; the line's posts and height. */
export const PANTO = { x: 4.75, dx: 0.5, z: 0.45, y: 4.28 } as const;
const LINE = { x: [2.55, 0.95, -0.7, -2.15], z: [0.3, 0.56], y: 4.53 } as const;

/** A post insulator of `k` broad sheds. */
function porcelain(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, k: number): void {
  m.prism("roofDark", ngon(6, r * 0.8, 0, x, z), y0, y0 + 0.05, false);
  m.prism("insulator", ngon(5, r * 0.55, 0, x, z), y0 + 0.05, y1);
  const p = (y1 - y0 - 0.08) / k;
  for (let i = 0; i < k; i++) {
    const y = y0 + 0.06 + i * p;
    m.loft("insulator", ngon(6, r, 0, x, z), y, ngon(6, r * 0.58, 0, x, z), y + p * 0.55, false);
    m.cap("insulator", ngon(6, r, 0, x, z), y, false);
  }
}

function roofEquipment(m: MeshBuilder): void {
  const Y = CROWN - 0.01;
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e < 0 ? "rear pantograph" : "front pantograph", () => {
        // the knee points out over the near cab
        singleArm(m, { xc: e * PANTO.x, roofY: CROWN, baseY: PANTO.y, h: e < 0 ? 1 : -1, raised: e < 0, ownInsulators: true, upperMat: "pantoLight" });
        m.scope("insulators", () => { for (const d of [-PANTO.dx, PANTO.dx]) for (const z of [-PANTO.z, PANTO.z]) porcelain(m, e * PANTO.x + d, z, Y, PANTO.y, 0.1, 2); });
      });
  });
  m.scope("high voltage line", () => {
    const top = LINE.y;
    for (const [i, x] of LINE.x.entries())
      for (const z of LINE.z) porcelain(m, x, z, Y, top, i === 1 || i === 2 ? 0.13 : 0.11, 4);
    // the busbar over the posts, down to a collector at either end
    const pts: Vec3[] = [[PANTO.x - 0.6, PANTO.y + 0.03, 0.4], [LINE.x[0], top + 0.02, LINE.z[0]], [LINE.x[1], top + 0.02, LINE.z[0]], [LINE.x[2], top + 0.02, LINE.z[0]], [LINE.x[3], top + 0.02, LINE.z[0]], [-PANTO.x + 0.6, PANTO.y + 0.03, 0.4]];
    for (let i = 1; i < pts.length; i++) m.rod("copper", pts[i - 1]!, pts[i]!, 0.019, 5);
    for (const x of LINE.x) m.rod("copper", [x, top + 0.02, LINE.z[0]], [x, top + 0.02, LINE.z[1]], 0.016, 4);
  });
  // the main switch lying between its two posts, with its drive on the roof
  m.scope("main switch", () => {
    m.rod("insulator", [LINE.x[1], LINE.y - 0.02, LINE.z[1]], [LINE.x[2], LINE.y - 0.02, LINE.z[1]], 0.05, 8);
    for (const x of [0.35, 0, -0.35]) m.sweep("insulator", "x", ngon(8, 0.085, 0, LINE.z[1], LINE.y - 0.02), x - 0.12, ngon(8, 0.055, 0, LINE.z[1], LINE.y - 0.02), x + 0.05);
    block(m, "roofDark", -0.7, 0.45, Y, CROWN + 0.13, 0.2, 0.62);
  });
  m.scope("roof walk", () => { for (const [a, b] of [[-3.7, -2.8], [2.6, 3.7]] as Array<[number, number]>) block(m, "roofDark", a, b, Y, CROWN + 0.03, -0.62, -0.22); });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front horn" : "rear horn", () => {
      const [a, b] = e > 0 ? [6.05, 6.42] : [-6.42, -6.05], z = -e * 0.42, q = ngon(8, 0.05, 0, z, 4.04), r = ngon(8, 0.09, 0, z, 4.04);
      if (e > 0) m.sweep("roofDark", "x", q, a, r, b); else m.sweep("roofDark", "x", r, a, q, b);
      m.prism("roofDark", ngon(6, 0.03, 0, e * 6.15, z), Y, 4.02);
      m.prism("roofDark", ngon(6, 0.018, 0, e * 6.3, e * 0.35), Y, 4.16);
    });
}

const liveryOf = (params?: ParamValues): Livery => DR243_LIVERIES[resolveParams(DR243_PARAMS, params).livery as keyof typeof DR243_LIVERIES];

/** The DR 243 / DB 143 / DB 112 in one of its liveries; the default is the DR red 243 864. */
export function dr243(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder(paletteOf(l));
  m.scope("body", () => {
    dr243Body(m, { ...l.look, number: l.number });
    dr243Under(m, l.look.loop);
  });
  m.scope("bogies", () => dr243Bogies(m, l.pivot));
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the flat-fronted box, the livery's bands. */
export function dr243Lod(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const { bands, cabBand, front } = l.look;
  type Bands = ReadonlyArray<readonly [number, number, string]>;
  // the thin line on the sides a little broadened, and the ends' white as a plain bar
  const side: Bands = cabBand ? [[FOOT, 1.6, "red"], [1.6, 1.74, cabBand.mat], [1.74, CROWN, "red"]] : bands;
  const bar: readonly [number, number] | undefined = cabBand ? [1.6, 1.96] : front === "bar" ? [2.015, 2.3] : front === "bib" ? [2.12, 2.66] : undefined;
  const foot = bands.length > 1 ? bands[0]![1] : FOOT, below: Bands = bands.length > 1 ? [bands[0]!] : [];
  const end: Bands = bar ? [...below, [foot, bar[0], "red"], [bar[0], bar[1], "white"], [bar[1], CROWN, "red"]] : bands;
  return locoLod({
    palette: paletteOf(l),
    shells: [{
      y0: FOOT, hw: [[FOOT, HALF], [EAVES, HALF], [SLOPE, 1.2]],
      tip: [[FOOT, TIP], [2.4, TIP - 0.02], [EAVES, TIP - 0.13], [SLOPE, TIP - 0.7]],
      setback: [[FOOT, 0.2], [EAVES, 0.2], [SLOPE, 0.15]],
      side,
      end,
      roof: l.look.roof,
      endWindows: [{ u: [-SCREEN.hw, SCREEN.hw], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [
        { u: [CAB_WINDOW.x[0], CAB_WINDOW.x[1]], y: CAB_WINDOW.y, mat: "lodGlass", mirror: true },
      ],
    }],
    gear: [-1, 1].map((e) => ({ xc: e * l.pivot, half: HALF_BASE + 0.6, top: FOOT })),
  });
}
