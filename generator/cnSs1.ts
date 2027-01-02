// China Railway's SS1 "Shaoshan 1", the Co-Co AC electric locomotive Zhuzhou built from 1958 (as the 6Y1) to 1988
// after the Soviet N60 (VL60), in the green and yellow of the China Railway Museum's SS1 008: 20.368 m over the
// couplers, 3.106 m wide, 138 t, 3,780 kW, 90 km/h. The body is cnSs1Body.ts, the roof cnSs1Roof.ts, the bogies,
// boxes and pilot cnSs1Gear.ts, all measured through cameras solved for the photographs in assets/cr-ss1/
// (SOURCES.md). See docs/models/china-locos.md.
//
// Each end is drawn once at +x and turned for the other. The front pantograph is folded, the rear one raised.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { LOD_GLASS, lodBogie, lodSideBox, type LodBand, type LodPart } from "./lodKit.ts";
import { fitUnit, roofPart, underPart, type UnitBody, type UnitEnd } from "./lodUnits.ts";
import { FOOT, LIP, OUTER, RIM, SCREEN, SILL, SS1_HALF, SS1_NUMBER, W, WAIST, body, faceX } from "./cnSs1Body.ts";
import { AXLE_PITCH, BOGIE_X, WHEEL_R, gear } from "./cnSs1Gear.ts";
import { HOOD, roofEquipment } from "./cnSs1Roof.ts";

export { SS1_HALF, SS1_NUMBER };

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ssDark: c("#1f4a36", 0.5),
  ssDarkDim: c("#163628", 0.6),
  ssLight: c("#8fc48e", 0.5),
  ssLightDim: c("#6f9c70", 0.6),
  ssYellow: c("#f0a828", 0.5),
  ssYellowDim: c("#b57f20", 0.6),
  ssRed: c("#a8282e", 0.45),
  plateRed: c("#8c2a2e", 0.55),
  pilotRed: c("#a8282e", 0.5),
  ssCap: c("#8b918d", 0.6),
  ssEave: c("#7d8281", 0.7),
  ssRoof: c("#6f7273", 0.75),
  gutter: c("#6c7371", 0.6),
  ssRib: c("#265741", 0.5),
  ssSeam: c("#16352a", 0.7),
  ssSlat: c("#86b886", 0.55),
  ssSlot: c("#2f4a36", 0.8),
  ssWhite: c("#efefea", 0.55),
  silver: c("#cfd1cd", 0.4),
  ledge: c("#2c5745", 0.5),
  shade: c("#2c332e", 0.85),
  black: c("#161a18", 0.85),
  rail: c("#b9bdba", 0.4),
  roofRail: c("#565c5b", 0.6),
  bracket: c("#6a716d", 0.5),
  lampHead: { color: "#f6efd8", roughness: 0.2, lamp: { role: "head" } },
  lampBowl: c("#6d7376", 0.3),
  lampDark: c("#20262a", 0.45),
  lampRib: c("#c4c8c6", 0.5),
  headRim: c("#b9bdb9", 0.35),
  headDrum: c("#7d8481", 0.55),
  housing: c("#8f9593", 0.5),
  horn: c("#a7aca8", 0.45),
  hood: c("#5b605f", 0.75),
  hoodTop: c("#7b807e", 0.7),
  hoodFrame: c("#8b908d", 0.65),
  hoodPale: c("#858a88", 0.7),
  louvre: c("#202424", 0.85),
  slat: c("#505655", 0.65),
  insulator: c("#7c2f28", 0.5),
  cable: c("#a5322c", 0.5),
  underframe: c("#232528", 0.85),
  gear: c("#2f3234", 0.8),
  gearLight: c("#4b4f51", 0.75),
  gearPale: c("#6d7172", 0.65),
  boxGrey: c("#62676a", 0.65),
  boxDim: c("#484c4f", 0.75),
  stepGrey: c("#8b9190", 0.6),
  tread: c("#9aa09e", 0.6),
  tyre: { color: "#5f5b57", metallic: 0.3, roughness: 0.5 },
  wheel: c("#2e2d2c", 0.8),
  spring: c("#4e5356", 0.7),
  springDark: c("#1e2022", 0.85),
  knuckle: c("#3b342f", 0.75),
  hose: c("#202123", 0.8),
};

/** The SS1 in the green and yellow livery. */
export function crSs1(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  body(m);
  roofEquipment(m);
  gear(m);
  return m;
}

// --- the distant model ---------------------------------------------------------------------------

const BANDS: readonly LodBand[] = [[SILL, WAIST[0], "ssDark"], [WAIST[0], WAIST[1], "ssYellow"], [WAIST[1], LIP, "ssLight"], [LIP, 4.02, "ssRoof"]];
const FRONT: readonly LodBand[] = [[SILL, WAIST[0], "ssDark"], [WAIST[0], WAIST[1], "ssYellow"], [WAIST[1], 4.02, "ssLight"]];

function lodBody(): UnitBody {
  const face = (e: number): UnitEnd => ({
    tip: [[SILL, e * faceX(SILL)], [RIM, e * faceX(RIM)], [4.02, e * 9.2]] as Array<[number, number]>,
    setback: [[SILL, 0.5]] as Array<[number, number]>, paint: [...FRONT],
    windows: [{ u: [-SCREEN.z[1], SCREEN.z[1]] as [number, number], y: [SCREEN.y[0], SCREEN.y[1]] as [number, number], mat: LOD_GLASS }],
  });
  return { y0: SILL, hw: [[SILL, W], [LIP, OUTER - 0.02], [4.02, 1.05]], side: [...BANDS], roof: "ssRoof", front: face(1), rear: face(-1) };
}

/** The skirt under each cab: bottom rear, bottom front, top front, top rear. */
const SKIRT: ReadonlyArray<readonly [number, number]> = [[9.19, FOOT], [9.55, FOOT], [9.55, SILL], [7.96, SILL]];
const SKIRT_REAR = [SKIRT[1]!, SKIRT[0]!, SKIRT[3]!, SKIRT[2]!].map(([x, y]): [number, number] => [-x, y]);

/** The same locomotive for distant views (docs/models/lod.md). */
export function crSs1Lod(): MeshBuilder {
  const parts: LodPart[] = [
    ...[BOGIE_X, -BOGIE_X].map((xc): LodPart => ({ draw: (m) => m.scope("running gear", () => lodBogie(m, xc, AXLE_PITCH + WHEEL_R, SILL)) })),
    { draw: (m) => m.scope("front skirt", () => lodSideBox(m, "ssDark", SKIRT, -W, W)) },
    { draw: (m) => m.scope("rear skirt", () => lodSideBox(m, "ssDark", SKIRT_REAR, -W, W)) },
    underPart(2.3, -1.5, 0.3, SILL, 1.3, 30, 0, "boxGrey"),
    roofPart("hood", HOOD.x[1], HOOD.x[0], HOOD.foot[0], HOOD.head[0], 3.9, HOOD.head[1], 0),
    roofPart("hood", -HOOD.x[0], -HOOD.x[1], HOOD.foot[0], HOOD.head[0], 3.9, HOOD.head[1], 0),
  ];
  return fitUnit({ palette: PALETTE, bodies: [lodBody()], parts }, 100);
}
