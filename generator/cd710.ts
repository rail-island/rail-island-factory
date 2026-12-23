// The CKD T 334.0 / CD 710 "rosnicka" (tree frog): a three-axle shunter with
// hydromechanical transmission, as 710 620-6 in CD's dark red with the yellow band round
// the hood ends and a light grey frame. The shape is measured on photographs
// (assets/cd-710/SOURCES.md): the body in cd710Body.ts, what it stands on in
// cd710Under.ts; this file holds the paint and the distant model. The number
// comes from vlakosimdb's cd_710.620-6 (assets/cd-710/native), whose lengths
// agree with the photographs and whose heights are 0.85 of the real ones.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import { runningNumber, type Band } from "./cd163.ts";
import { DIESEL_PALETTE, c, span } from "./smallDieselKit.ts";
import { BAND, CAB, CAB_HW, DECK, EAVE, END_WINDOW, HEAD, HOOD_END, ROOF_TOP, VISOR, WINDOW_Y, cd710Body, cd710Shells } from "./cd710Body.ts";
import { AXLES, BEAM, BUFFERS, FRAME, cd710Under } from "./cd710Under.ts";
import { czShellLod, locoLod, screen, sideWindows } from "./lodLocos.ts";

export { AXLES, BUFFERS, FRAME };

/** 710 620-6: the vlakosimdb model's name; the check digit by the 1988 scheme. */
export const CD710_NUMBER = runningNumber("710", "620");

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  red: c("#82232c"), latchRed: c("#9a4a4e"), redSeam: c("#4a151b"), louvreDark: c("#1e0b0d", 0.85), roofRed: c("#762530", 0.65), roofUnder: c("#5a1b22", 0.7),
  yellow: c("#e3bd3c"), frameGrey: c("#a3a8a8", 0.65), stepGrey: c("#7b7f80", 0.75), deck: c("#55585a", 0.85),
  underframe: c("#2b2c2e", 0.85), gearGrey: c("#47494b", 0.75), boxGrey: c("#6d6f6d", 0.65), boxCover: c("#8b8c87", 0.6), bolt: c("#a2a39f", 0.5), spring: c("#3a3b3d", 0.8),
  wheel: c("#343536", 0.8), steel: c("#5b5c5e", 0.6), slot: c("#141516", 0.9), tank: c("#8b8e8c", 0.5), latch: c("#a89a92", 0.5),
  rail: c("#232427", 0.6), buffer: c("#2c2d30", 0.7), bufferWear: c("#6a625b", 0.7), hose: c("#1c1c1e", 0.85), cock: c("#a8322c"),
  horn: c("#33353a", 0.5), exhaust: c("#1f1f20", 0.85), lampRim: c("#c9c7be", 0.4), ink: c("#2d2f31"),
  lampHead: { color: "#e2e2d9", roughness: 0.25, lamp: { role: "head" } }, lampRed: { color: "#b3262c", roughness: 0.3, lamp: { role: "tail" } },
  hazardRed: c("#b02a30"), hazardWhite: c("#e6e3da"),
};

/** CD 710 620-6, the "rosnicka", in dark red with yellow hood ends. */
export function cd710(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => cd710Body(m, CD710_NUMBER));
  m.scope("underframe", () => cd710Under(m));
  return m;
}

/** CD 710 620-6 for distant views (docs/models/lod.md, lodLocos.ts): the tall hoods, the glazed cab under its overhanging roof. */
export function cd710Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const { long, short, cab } = cd710Shells();
  const plain: Band[] = [[DECK, 4.4, "red"]];
  const hood = (e: number) => czShellLod({
    ...(e > 0 ? short : long), heights: [DECK, 3.03], xc: 0, tip: () => HOOD_END - 0.03, hw: (y) => (y > 2.9 ? 0.93 : 1), side: plain, end: plain,
  }, { ends: [e], endWindows: [{ u: [-0.99, 0.99], y: BAND, mat: "yellow", ends: [e] }] });
  // both hoods as one box through the cab, the band on each end
  const box = hood(1), other = hood(-1);
  return locoLod({
    palette: PALETTE,
    shells: [
      { ...box, ends: [-1, 1], endWindows: [...(box.endWindows ?? []), ...(other.endWindows ?? [])] },
      czShellLod({ ...cab, side: plain, end: plain }, {
        endWindows: screen(END_WINDOW.z[0], END_WINDOW.z[1] - 0.12, ...END_WINDOW.y),
        sideWindows: sideWindows([{ u: [-0.42, 1.54], y: WINDOW_Y }]).map((w) => ({ ...w, optional: 60 })),
      }),
    ],
    boxes: [
      { name: "frame", mat: "frameGrey", x: [-FRAME, FRAME], y: [0.98, DECK], w: CAB_HW },
      { name: "cab roof", mat: "roofRed", x: [CAB[0] - VISOR, CAB[1] + VISOR], y: [HEAD, ROOF_TOP], w: [EAVE, 0.7] },
      { name: "exhaust casing", mat: "red", x: [-0.98, -0.5], y: [3.0, 3.9], w: 0.34, top: false, optional: 45 },
      ...[-1, 1].map((e) => ({ name: "buffer beam", mat: "hazardRed", x: span(e * (FRAME - 0.1), e * FRAME), y: [BEAM.y[0], 0.98] as const, w: 1.5, top: false as const, optional: 30 })),
    ],
    gear: [{ xc: (AXLES[0] + AXLES[2]) / 2, half: (AXLES[2] - AXLES[0]) / 2 + 0.7, top: 0.98 }],
  }, budget);
}
