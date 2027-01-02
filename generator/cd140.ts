// The Skoda 12E "bobina": CSD E 499.0 / CD 140, the first Czechoslovak series 3 kV DC Bo'Bo'
// locomotive, as the preserved 140 004-3 (E 499.004) in dark blue and pale green with the silver
// "whiskers" on its rounded cabs. Measured on photographs of that locomotive with fitted cameras
// (assets/cd-140/PHOTOS.md); the earlier reconstruction came from vlakosimdb's cd_140_040, whose
// 0.1 m drawing is still compared (czElectricComparison.ts). The body and the cabs are in
// cd140Body.ts, what they stand on in cd140Under.ts, the roof and the pantographs in cd140Roof.ts;
// this file holds the number, the materials and the distant model.
// 15.74 m over the buffers, a 14.50 m body, 2.95 m wide, 8.17 m between the pivots, 3.33 m bogie
// wheelbase, 1.25 m wheels (assets/cd-140/SOURCES.md).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { KIT_PALETTE, c, lerpTable, type ShellSpec } from "./czElectricKit.ts";
import { czShellLod, locoLod, screen, sideWindows } from "./lodLocos.ts";
import {
  BODY, CAB_WINDOW, CD140_PALETTE, CROWN, DOOR_WINDOW, FOOT, GUTTER, HALF, PORTHOLES, PROFILE, cd140Body, cd140End, cd140Sides,
} from "./cd140Body.ts";
import { BUFFERS, HALF_BASE, PIVOT, WHEEL, cd140Bogies, cd140Under } from "./cd140Under.ts";
import { BOX, cd140Roof } from "./cd140Roof.ts";

export { BODY, BUFFERS };

/** 140 004-3: E 499.004, the check digit by the 1988 scheme. */
export const CD140_NUMBER = runningNumber("140", "004");

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ...CD140_PALETTE,
  bufferBlack: c("#2b2b2c", 0.7), bufferFace: c("#3b3937", 0.75), coupler: c("#3d3b38", 0.7), hose: c("#2a2826", 0.8), cockRed: c("#c4302c"), cockYellow: c("#dcc42c"),
  bogie: c("#2f2d29", 0.85), bogieLight: c("#4c4942", 0.85), leaf: c("#3e3b35", 0.85), spring: c("#454139", 0.8), brake: c("#3a3430", 0.9), capRed: c("#b5332a"),
  tyre: c("#9a8872", 0.7), wheel: c("#46423a", 0.85), equipGrey: c("#90938c", 0.7), equipLight: c("#a3a69f", 0.65), equipEdge: c("#62645f", 0.75), warnYellow: c("#e5b62a"),
};

/** CD 140 004-3, the Skoda 12E "bobina" in dark blue and pale green. */
export function cd140(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => cd140Body(m));
  m.scope("sides", () => cd140Sides(m, CD140_NUMBER));
  for (const e of [-1, 1] as const) m.scope(e > 0 ? "front cab" : "rear cab", () => cd140End(m, e));
  m.scope("underframe", () => cd140Under(m));
  m.scope("bogies", () => cd140Bogies(m));
  m.scope("roof equipment", () => cd140Roof(m));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

/** The same profile and section, the end's corners in one bend; the lines left out, the stripes in one. */
const FAR_BANDS: Band[] = [[FOOT, 2.2, "blue"], [2.2, 2.345, "silver"], [2.345, GUTTER, "pale"], [GUTTER, CROWN, "roof"]];
const FAR: ShellSpec = {
  heights: [FOOT, GUTTER, 3.78, CROWN],
  tip: (y) => BODY - lerpTable(PROFILE, y),
  hw: (y) => lerpTable(HALF, y),
  endPlan: (y) => { const w = lerpTable(HALF, y); return [[0, 0], [w * 0.66, 0.15], [w, 0.8]]; },
  side: [[FOOT, 2.2, "blue"], [2.2, 2.345, "silver"], [2.345, 2.86, "pale"], [2.86, 3.0, "blue"], [3.0, GUTTER, "pale"], [GUTTER, CROWN, "roof"]], end: FAR_BANDS, corner: "end", roof: "roof",
};

/** CD 140 for distant views (docs/models/lod.md, lodLocos.ts). */
export function cd140Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const shell = czShellLod(FAR, {
    endWindows: screen(0.16, 1.14, 2.645, 3.25),
    sideWindows: [
      ...sideWindows(PORTHOLES.map((x) => ({ u: [x - 0.29, x + 0.29] as const, y: [2.71, 3.29] as const })), 0),
      ...sideWindows([{ u: [CAB_WINDOW[0], DOOR_WINDOW[1]], y: [2.58, 3.35] }], 0, true),
    ],
  });
  return locoLod({
    palette: PALETTE,
    shells: [shell],
    boxes: [{ name: "equipment box", mat: "boxGrey", x: [-BOX.end, BOX.end], y: [3.9, BOX.top], w: [BOX.half, BOX.half] }],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: HALF_BASE + WHEEL + 0.1, top: FOOT })),
  }, budget);
}
