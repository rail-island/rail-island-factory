// The CKD T 499.0 (CD 759) "Kyklop": the two Bo'Bo' express diesel-electric
// prototypes of 1974, named after the big headlight in the middle of each face.
// Drawn from photographs of T 499.0002 in its restored yellow and blue: the body in
// csdT499Body.ts, what it stands on in csdT499Under.ts; this file holds the paint and
// the distant model. The vlakosimdb drawing the first version came from
// (assets/csd-t499/native) keeps the lengths and paint heights it shares with them.
// 17.84 m over the buffers, 10.0 m between the pivots, 2.6 m bogie wheelbase,
// 1.0 m wheels (published; assets/csd-t499/SOURCES.md).

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { DIESEL_PALETTE, paint } from "./dieselParts.ts";
import type { ParamValues } from "./design.ts";
import { BODY, EAVES, FRAME_Y0, FRAME_Y1, LOD_CAB, t499Body, t499Face, t499Sides } from "./csdT499Body.ts";
import { PIVOT, t499LowerEnd, t499Under } from "./csdT499Under.ts";
import { locoLod, planBodyLod, screen, sideWindows } from "./lodLocos.ts";

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  yellow: paint("#efbf17", 0.45),
  yellowShade: paint("#b98d0c"),
  blue: paint("#1f4f9d", 0.45),
  blueShade: paint("#173a76"),
  blueLight: paint("#5b86c4"),
  roofBlue: paint("#2b558f", 0.6),
  rimNavy: paint("#14233f", 0.6),
  railNavy: paint("#22365a"),
  seam: paint("#1b1c1e", 0.8),
  bead: paint("#c3c7ca", 0.4),
  plate: paint("#c2202a", 0.5),
  frameBlack: paint("#1b1c1e", 0.6),
  frameEdge: paint("#34373a", 0.6),
  gearGrey: paint("#8b9193", 0.65),
  gearShade: paint("#6b7173", 0.7),
  steel: paint("#77736d", 0.55),
  spring: paint("#4b4f52", 0.6),
  wheel: paint("#2f3133", 0.8),
  // the lamps of the photographs: deep red glass, clear ones, the big reflector behind grey glass
  lampRed: { ...paint("#94202a", 0.3), lamp: { role: "tail" } },
  lampHead: { ...paint("#cfd5d6", 0.25), lamp: { role: "head" } },
  lampBig: { ...paint("#868e90", 0.2), lamp: { role: "head" } },
  gearDark: paint("#43484a", 0.75),
  lampDark: paint("#5b6064", 0.4),
};

/** T 499.0002 in its CSD numbering (photographed in this livery); as CD 759 002-9 from 1988. */
export const T499_NUMBER = "T 499.0002";

/** The T 499.0 "Kyklop" in the yellow and blue of T 499.0002. */
export function csdT499(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => t499Body(m));
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => t499Face(m, e));
      m.scope("lower end", () => t499LowerEnd(m, e));
    });
  m.scope("sides", () => t499Sides(m));
  t499Under(m);
  return m;
}

/** The T 499.0 for distant views (docs/models/lod.md, lodLocos.ts): the yellow bays behind the cabs as the cab sections. */
export function csdT499Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const shell = planBodyLod(BODY, {
    // the cab's yellow reaches back over the louvred bays to the paint's point
    cab: { x: 3.2, side: LOD_CAB },
    endWindows: screen(0.08, 1.33, 2.81, 3.57),
    sideWindows: [
      ...sideWindows([{ u: [6.76, 8.12], y: [2.85, 3.46] }], 0.3, true),
      ...sideWindows([-3.365, -1.19, -0.07, 2.11].map((x) => ({ u: [x, x + 0.565] as const, y: [2.9, 3.39] as const })), 0.3),
    ],
  });
  return locoLod({
    palette: PALETTE,
    shells: [shell],
    boxes: [
      { name: "frame", mat: "frameBlack", x: [-8.36, 8.36], y: [FRAME_Y0, FRAME_Y1], w: 1.5 },
      { name: "machine room roof", mat: "blue", x: [-6.3, 6.3], y: [EAVES, 4.36], w: [1.49, 0.75] },
      ...[-1, 1].map((e) => ({ name: "plough", mat: "frameBlack", x: e > 0 ? [7.8, 8.3] as const : [-8.3, -7.8] as const, y: [0.18, FRAME_Y0] as const, w: 1.3, top: false as const, optional: 30 })),
      { name: "fuel tank", mat: "gearGrey", x: [-2.55, 2.6], y: [0.3, FRAME_Y0], w: 1.35, top: false, optional: 35 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.9, top: FRAME_Y0 })),
  }, budget);
}
