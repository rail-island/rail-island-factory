// The OBB 2016 "Hercules" (proc-vehicle-obb-2016), Siemens' ER20 Bo'Bo' diesel-electric locomotive of
// 2002 - 2004 (100 built, 2016 001 - 100): its paint and its distant model. The body is drawn by
// atObb2016Body.ts, the running gear and the roof by atObb2016Under.ts, both measured on photographs
// through fitted cameras (assets/obb-2016/SOURCES.md; docs/models/austria-locos.md).
//
// Published figures (de.wikipedia "OBB 2016"): 19.275 m over the buffers, 2.87 m wide, bogie centres
// 10.362 m, 2.7 m wheelbase, 1,100 mm wheels, 80 t, 2,000 kW, 140 km/h. OBB traffic red over a dark grey
// skirt, the roof's deck light grey; the running number 2016 038-8 is the photographed one.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { ProceduralDesign } from "./design.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { DIESEL_LOCO_CATALOG } from "./cd163.ts";
import { LOD_GLASS, fitLod, lodBogie, lodRoofBox, lodSideBox, type LodPart } from "./lodKit.ts";
import { CAB_WINDOW, CROWN, EAVE, FOOT, SCREEN, SCREEN_W, SKIRT, W, obb2016End, obb2016Footwells, obb2016RoofSeams, obb2016Shell, obb2016Side } from "./atObb2016Body.ts";
import { HALF_BASE, HATCH, PIVOT, WHEEL_R, obb2016Roof, obb2016Under } from "./atObb2016Under.ts";

export const OBB2016_NUMBER = "2016 038-8";

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  red: c("#d8181e"), grey: c("#55585a", 0.65), white: c("#f3f3f0"), yellow: c("#e3c64a", 0.6), field: c("#3c4043", 0.55), mirror: c("#4b4f52", 0.6),
  seam: c("#2a1416", 0.8), groove: c("#8d0d14", 0.7), pocket: c("#131415", 0.9), lampBox: c("#a3131a", 0.6), lampRim: c("#4a0d11", 0.5), chrome: { color: "#c9cdd0", metallic: 0.35, roughness: 0.3 },
  lampRed: { color: "#b01a1a", roughness: 0.3, lamp: { role: "tail" } },
  // the grilles are red slats over the dark of the machine room
  louvre: c("#4a090d", 0.85), slat: c("#c4161c", 0.6), railBlock: c("#a91117", 0.6), rail: { color: "#c5c9cb", metallic: 0.25, roughness: 0.4 }, rubber: c("#202224", 0.8),
  roof: c("#a7abac", 0.7), hatch: c("#3b3e40", 0.8), duct: c("#6d7072", 0.6), exhaust: c("#26282a", 0.9), fanFloor: c("#2b2d2f", 0.9), fanRing: c("#4f5355", 0.7), fanGrid: c("#54585a", 0.7),
  beam: c("#1f2122", 0.85), beamFace: c("#3c3f41", 0.75), bufferCase: c("#7d8082", 0.65), bufferHead: c("#36393c", 0.6),
  coupling: c("#4b4844", 0.75), hose: c("#232a33", 0.8), hoseRed: c("#c0242a", 0.6), step: c("#9da0a0", 0.7), stepBack: c("#5f6263", 0.8), tread: c("#8c8f90", 0.75), grate: c("#85888a", 0.7),
  plough: c("#474b4e", 0.75), underframe: c("#28292a", 0.85), bogie: c("#5a5c5d", 0.8), bogieLight: c("#707273", 0.75), damper: c("#8d8f8f", 0.65), lug: c("#808385", 0.7), spring: c("#56595a", 0.75),
  steel: c("#6f7375", 0.55), tyre: c("#4a4845", 0.6), wheelRing: c("#77797a", 0.5), wheel: c("#3d3c3b", 0.75), pipe: c("#414446", 0.75), socketRim: c("#7c7f80", 0.6), case: c("#4b4e50", 0.75), caseLight: c("#7a7d7e", 0.7),
};

/** The OBB 2016 in OBB traffic red. */
export function obb2016(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    m.scope("shell", () => obb2016Shell(m));
    m.scope("footwells", () => obb2016Footwells(m));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => obb2016Side(m, s, OBB2016_NUMBER));
    m.scope("roof seams", () => obb2016RoofSeams(m));
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front cab" : "rear cab", () => obb2016End(m, e, OBB2016_NUMBER));
  m.scope("underframe", () => obb2016Under(m));
  m.scope("roof equipment", () => obb2016Roof(m));
  return m;
}

/** The distant model: the same rake, slope and swept corners, the dark fans and hatch on the roof, the tank between the bogies. */
export function obb2016Lod(): MeshBuilder {
  const parts: LodPart[] = [
    { draw: (m) => m.scope("running gear", () => { for (const x of [-PIVOT, PIVOT]) lodBogie(m, x, HALF_BASE + WHEEL_R + 0.2, FOOT); }) },
    { draw: (m) => m.scope("tank", () => lodSideBox(m, "underframe", [[-2.75, 0.36], [2.75, 0.36], [2.75, FOOT], [-2.75, FOOT]], -1.3, 1.3)) },
    { draw: (m) => m.scope("roof hatch", () => lodRoofBox(m, "hatch", HATCH.x[0], HATCH.x[1], 0.6, HATCH.w[1], CROWN - 0.06, CROWN + 0.05)) },
  ];
  return fitLod({
    palette: PALETTE,
    shells: [{
      y0: FOOT, tip: [[FOOT, 9.15], [SKIRT, 9.28], [EAVE, 8.76], [CROWN - 0.05, 7.3]], hw: [[FOOT, W], [EAVE, W], [CROWN - 0.05, 0.62]],
      setback: [[FOOT, 0.55], [EAVE, 0.55], [CROWN - 0.05, 0.4]],
      side: [[FOOT, SKIRT, "grey"], [SKIRT, CROWN, "red"]], end: [[FOOT, SKIRT, "grey"], [SKIRT, CROWN, "red"]], roof: "roof",
      endWindows: [{ u: [-SCREEN_W, SCREEN_W], y: [SCREEN[0], EAVE], mat: LOD_GLASS }],
      sideWindows: [{ u: [CAB_WINDOW.x[0], CAB_WINDOW.x[1]], y: [CAB_WINDOW.y[0], CAB_WINDOW.y[1]], mat: LOD_GLASS, mirror: true }],
    }],
    parts,
  }, 100);
}

/** The design (registered in atLocos.ts): 80 t, 2,000 kW, 140 km/h. */
export const OBB2016_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-obb-2016", title: "OBB 2016 Hercules", build: obb2016, buildLod: obb2016Lod,
  game: { weight: 80, power: 2000, maxspeed: 140, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "obb-2016",
};
