// The CKD two-axle shunter "Male lego": CSD T 234.0 / CD 704 and its industrial
// sister T 238.0 (later 704.5), one body, so one design with a `livery`
// parameter. First transferred from vlakosimdb's cd_704 and csd_t238_0 (the two
// share every texture; assets/cd-704/native), redrawn from photographs
// (assets/cd-704/*.jpg): the body in cd704Body.ts, the running gear in
// cd704Under.ts, each with its measurements.
//
// The cab and the short hood are at +X. 7.50 m over the buffers, 6.2 m over the
// end plates, 3.20 m wheelbase, 1.00 m wheels.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { DIESEL_PALETTE, c } from "./smallDieselKit.ts";
import { boxLod, cutBox, locoLod, screen, sideWindows } from "./lodLocos.ts";
import { CAB, DECK, HOOD, PANE_Y, ROOF, SIDE_PANES, cd704Body } from "./cd704Body.ts";
import { AXLE, BEAM, cd704Under } from "./cd704Under.ts";

export interface Cd704Livery {
  title: string;
  /** The vlakosimdb directory under db/train/loco/diesel. */
  source: string;
  number: string;
  numberSource: string;
}

export const CD704_LIVERIES = {
  cd704: {
    title: "CD 704",
    source: "cd_704",
    number: runningNumber("704", "014"),
    numberSource: "illustrative, a unit photographed in 2025 (704 014-0); the native plate does not resolve digits",
  },
  t2380: {
    title: "T 238.0",
    source: "csd_t238_0",
    number: runningNumber("704", "518"),
    numberSource: "a T 238.0 renumbered into the 704.5 series (Commons category CZ 704 518 - 0); the native textures are cd_704's",
  },
} as const satisfies Record<string, Cd704Livery>;

export const CD704_PARAMS: readonly ParamSpec[] = [{
  name: "livery",
  title: "Livery",
  default: "cd704",
  values: Object.entries(CD704_LIVERIES).map(([value, l]) => ({ value, title: l.title })),
}];
export const CD704_NUMBER = CD704_LIVERIES.cd704.number;

const PALETTE: Record<string, MaterialSpec> = {
  ...DIESEL_PALETTE,
  // the blue and yellow of A 31 002 and the T 238.0 (assets/cd-704/PHOTOS.md)
  blue: c("#2e6d9f"),
  blueSeam: c("#173f60"),
  blueDark: c("#214f76", 0.65),
  roofBlue: c("#3f7199", 0.65),
  yellow: c("#dfae2a"),
  yellowSeam: c("#7d621d"),
  plateRed: c("#b0272c"),
  slot: c("#1c1a19", 0.9),
  slat: c("#574a42", 0.75),
  slatGrille: c("#524d49", 0.7),
  grilleRim: c("#a5883f", 0.7),
  gasket: c("#25282a", 0.7),
  glass: { color: "#455a68", metallic: 0.2, roughness: 0.15, glass: true },
  handle: c("#c9cbc8", 0.5),
  rail: c("#a3a5a2", 0.55),
  lampBox: c("#5d86a3", 0.6),
  lampPlate: c("#24272a", 0.7),
  lampRim: c("#17191b", 0.6),
  frame: c("#868982", 0.75),
  frameLight: c("#9a9d96", 0.7),
  frameDark: c("#4a4c4b", 0.8),
  deck: c("#565856", 0.85),
  arm: c("#66645f", 0.8),
  armDark: c("#46454a", 0.8),
  spring: c("#4e4a48", 0.7),
  bolt: c("#33342f", 0.7),
  tank: c("#8b9396", 0.6),
  tyre: c("#d9d9d2", 0.7),
  yellowEdge: c("#dcb32a", 0.7),
  bufferDark: c("#2c2d30", 0.7),
  hose: c("#1a1b1c", 0.8),
  cockRed: c("#b82a26"),
  horn: c("#5f87a3", 0.5),
};

/** The CKD shunter in one of its liveries; the default is CD 704 014. */
export function cd704(params?: ParamValues): MeshBuilder {
  const { livery } = resolveParams(CD704_PARAMS, params);
  const l: Cd704Livery = CD704_LIVERIES[livery as keyof typeof CD704_LIVERIES];
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => cd704Body(m, l.number));
  m.scope("underframe", () => cd704Under(m));
  return m;
}

/** The shunter for distant views (docs/models/lod.md, lodLocos.ts): the hood either side of the cab, the cab under its overhanging roof. */
export function cd704Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const cab = boxLod(CAB, {
    endWindows: screen(0.06, 1.34, 2.65, 3.31),
    sideWindows: sideWindows(SIDE_PANES.map(([a, b]) => ({ u: [a, b] as const, y: PANE_Y }))),
  });
  return locoLod({
    palette: PALETTE,
    shells: [boxLod(cutBox(HOOD, HOOD.x0, CAB.x0)), boxLod(cutBox(HOOD, CAB.x1, HOOD.x1)), cab],
    boxes: [
      // the frame as deep as its boxes and steps hang, so the wheels show only under it; a little longer for the buffers
      { name: "frame", mat: "frame", x: [-BEAM - 0.09, BEAM + 0.09], y: [0.5, DECK], w: 1.45 },
      { name: "cab roof", mat: "roofBlue", x: ROOF, y: [3.36, 3.61], w: [1.48, 0.86] },
    ],
    gear: [{ xc: 0, half: AXLE + 0.4, top: 0.5 }],
  }, budget);
}
