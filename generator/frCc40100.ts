// The SNCF CC 40100 (proc-vehicle-sncf-cc40100): Alsthom's quadri-current C'C' of 1964 - 1970 (CC 40101 -
// 40110), the first of Paul Arzens's "nez casse", built for the TEE trains between Paris, Brussels, Amsterdam
// and Cologne under 1.5 kV and 3 kV DC, 25 kV 50 Hz and 15 kV 16 2/3 Hz. Its livery and its distant model; the
// nose skin is drawn by frNezCasse.ts, what stands on the ends by frCc40100Front.ts, the walls, the roof and its
// four pantographs by frCc40100Body.ts, the running gear by frCc40100Gear.ts, all measured on photographs
// (assets/sncf-cc40100/SOURCES.md; docs/models/france-trains.md).
//
// The modelled unit is 40110, photographed from both sides, its bogie too: metallic grey, red and
// bare fluted stainless steel, the wings of the emblem yellow. 40101 and 40109 confirm the shape.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { KIT_PALETTE, c, rect, surfaceDecal } from "./czElectricKit.ts";
import { wallAt } from "./smallDieselKit.ts";
import { enumParam } from "./emuParts.ts";
import { fitLod, lodBogie, lodRoofBox, windowBands, type LodBand, type LodPart } from "./lodKit.ts";
import { BEAM, BEAM_Y, BELT, CREASE, FIELD, FOOT, HEAD_Y, SCREEN, W, cc40100Front } from "./frCc40100Front.ts";
import { CROWN, DOOR, GRILLE, HOOD, INOX_TOP, RED_TOP, SILL, cc40100Body, cc40100Roof } from "./frCc40100Body.ts";
import { AXLES, BOGIE_X, WHEEL_R, cc40100Gear } from "./frCc40100Gear.ts";

/** The paint read on 40110 in sun and shade; the stainless steel a mid silver, rib and groove together about #8f8c88. */
const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  body: c("#b9b9ad", 0.5), roof: c("#b9b9ad", 0.5), seam: c("#8d8e84", 0.7), red: c("#9b1a26", 0.45), signalRed: c("#a8202a", 0.5),
  inox: { color: "#5c5957", metallic: 0.25, roughness: 0.5 }, inoxRib: { color: "#9f9b97", metallic: 0.3, roughness: 0.4 }, inoxHead: { color: "#b9b6b1", metallic: 0.3, roughness: 0.35 }, bright: { color: "#c3c2bd", metallic: 0.35, roughness: 0.35 },
  grilleRed: c("#8d1f2a", 0.55), louvreRed: c("#2c1b1b", 0.85), slatRed: c("#7b2b30", 0.6),
  wing: c("#e8a11c", 0.4), plateField: c("#1b1c1e", 0.5), white: c("#ecebe5"), chrome: { color: "#c9cbca", metallic: 0.4, roughness: 0.3 }, lampRim: c("#6b6e6f", 0.5), reflector: c("#c9cfd1", 0.3),
  socket: c("#8f918c", 0.5), wiper: c("#a5a9ab", 0.5), rail: c("#b9bcbb", 0.4), groove: c("#3d3e3c", 0.8), pocket: c("#1d1e1f", 0.9), stepPocket: c("#55544f", 0.85), hollow: c("#7f7f76", 0.8), grate: c("#a9a99d", 0.7),
  skylight: c("#3a3e41", 0.35), hoodDark: c("#33302d", 0.85), hoodMesh: c("#2f2c29", 0.9), hoodBar: c("#6f6962", 0.7), hoodRim: c("#5f5a53", 0.75),
  pantograph: c("#35363a", 0.65), pantoArm: c("#3b3c40", 0.6), insulator: c("#4a2c24", 0.5), breaker: c("#45474a", 0.6), bar: c("#4d4a47", 0.55),
  gear: c("#62645f", 0.75), gearLight: c("#7c7e77", 0.7), frame: c("#50524e", 0.8), spring: c("#7d7f79", 0.6), steel: c("#7f8282", 0.5), wheel: c("#3c3835", 0.75), tyre: c("#7a746d", 0.5), underframe: c("#242524", 0.85),
  bufferCase: c("#3f4347", 0.7), bufferHead: c("#4a5156", 0.7), bufferWear: c("#4b3f39", 0.85), coupling: c("#34373a", 0.75), cable: c("#8a8672", 0.8), hose: c("#232426", 0.85), cock: c("#e0b61c", 0.5),
};

interface Cc40100Livery {
  title: string;
  /** The running number and the photograph the paint and the number are read from (assets/sncf-cc40100). */
  number: string;
  photo: string;
}

export const CC40100_LIVERIES: Record<string, Cc40100Livery> = {
  inox: { title: "Stainless steel", number: "40110", photo: "photo-locomotive-cc-40110-b.jpg" },
};

export const CC40100_PARAMS: ParamSpec[] = [enumParam("livery", "Livery", Object.fromEntries(Object.entries(CC40100_LIVERIES).map(([k, v]) => [k, v.title])))];
const liveryOf = (v?: ParamValues): Cc40100Livery => CC40100_LIVERIES[resolveParams(CC40100_PARAMS, v).livery!]!;

/** The CC 40100 in its livery. */
export function sncfCc40100(v?: ParamValues): MeshBuilder {
  const l = liveryOf(v), m = new MeshBuilder(PALETTE);
  m.scope("body", () => cc40100Body(m));
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => cc40100Front(m, e, l.number));
  m.scope("underframe", () => cc40100Gear(m));
  m.scope("roof equipment", () => cc40100Roof(m));
  return m;
}

const LOD_SIDE: readonly LodBand[] = [[0, INOX_TOP, "inoxRib"], [INOX_TOP, RED_TOP, "red"], [RED_TOP, 5, "body"]];
const LOD_END: readonly LodBand[] = [[0, FOOT, "body"], [FOOT, FIELD.y, "red"], [FIELD.y, 5, "body"]];

/** The distant model: the broken nose from the same tables, the bands, the grille, the hood. */
export function sncfCc40100Lod(v?: ParamValues, budget = 100): MeshBuilder {
  liveryOf(v);
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const x of [-BOGIE_X, BOGIE_X]) lodBogie(m, x, (AXLES[2] - AXLES[0]) / 2 + WHEEL_R + 0.1, SILL); }) },
    { draw: (m) => m.scope("rheostat hood", () => lodRoofBox(m, "hoodRim", HOOD.x[0], HOOD.x[1], HOOD.z, HOOD.zTop, CROWN - 0.05, HOOD.y[1])) },
    { draw: (m) => m.scope("grilles", () => { for (const s of [-1, 1]) surfaceDecal(m, "slatRed", wallAt(s, W), [0, 0, s], [rect(-GRILLE.x, GRILLE.y[0], GRILLE.x, GRILLE.y[1])], 0.012); }) },
  ];
  return fitLod({
    palette: PALETTE,
    shells: [{
      y0: BEAM_Y, tip: [[BEAM_Y, BEAM], [FOOT, 10.3], [CREASE, 10.5], [BELT, 10.24], [HEAD_Y, 10.5], [CROWN, 9.9]],
      hw: [[BEAM_Y, W], [HEAD_Y, W], [CROWN, 0.95]],
      side: LOD_SIDE, end: LOD_END, roof: "roof",
      endWindows: windowBands([-1, 1].map((s) => ({ u: s > 0 ? [SCREEN.z[0], SCREEN.z[1]] as const : [-SCREEN.z[1], -SCREEN.z[0]] as const, y: SCREEN.y })), 0.4),
      sideWindows: [{ u: [DOOR.window[0], DOOR.window[1]], y: [DOOR.window[2], DOOR.window[3]], mat: "lodGlass", mirror: true, optional: 0.3 }],
    }],
    parts,
  }, budget);
}
