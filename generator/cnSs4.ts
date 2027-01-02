// The China Railways SS4 "Shaoshan 4" in its improved form, the SS4G (Zhuzhou Electric Locomotive Works from
// 1993; Datong, Dalian and Ziyang built it too): China's 6,400 kW eight-axle freight electric, two identical
// single-cab Bo-Bo sections coupled back to back by their blunt inner ends, 100 km/h, 2 x 92 t. Drawn as SS4 1072
// (sections 1072A and 1072B) of the Baotou depot, 2 x 16.416 m over the coupler centres, 3.1 m wide.
// The body is cnSs4Body.ts, the roof cnSs4Roof.ts, the bogies, boxes and pilot cnSs4Gear.ts, all measured through
// cameras solved for the photographs in assets/cr-ss4/ (SOURCES.md). See docs/models/china-locos.md.
//
// Each section is drawn once with its cab at +x and its joint plane at x = 0, and placed twice, the rear one
// turned: two sections of one articulated vehicle hinged at the coupler plane between them, as the HXD1.
// The front section's pantograph is folded, the rear one's raised.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { articulate } from "./tramKit.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { LOD_GLASS, lodBogie, lodSideBox, type LodBand, type LodPart, type LodSections } from "./lodKit.ts";
import { fitUnit, roofPart, shiftBody, turnBody, underPart, type UnitBody } from "./lodUnits.ts";
import { BAND, CAB_X, COUPLER_Y, CREASE, EDGE, FACE, FOOT, FRONT, GRILLE, INNER, LEDGE_Y, RIM, RIM_Z, SCREEN, SILL, SKIRT_X, SS4_NUMBER, W, body } from "./cnSs4Body.ts";
import { BOGIES, HALF_BASE, WHEEL_R, gear } from "./cnSs4Gear.ts";
import { HOODS, roofEquipment } from "./cnSs4Roof.ts";

export { SS4_NUMBER };
/** Half a section's length over its couplers (16.416 m, two of them 32.832 m). */
export const SS4_HALF = FRONT / 2;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  ssBlue: c("#4595c6", 0.5),
  ssRoof: c("#5ea8d2", 0.55),
  ssFrame: c("#2f6a90", 0.65),
  ssCream: c("#e6d9a0", 0.55),
  ssCap: c("#ede2b4", 0.6),
  ssStripe: c("#46494a", 0.65),
  ssRed: c("#b9262f", 0.5),
  ssPlate: c("#96222a", 0.5),
  recess: c("#25506d", 0.75),
  plateRed: c("#8f4a3e", 0.65),
  pilotRed: c("#cb2630", 0.5),
  ssWhite: c("#eef0ea", 0.55),
  silver: c("#c6c8c5", 0.4),
  ledge: c("#8fc3de", 0.5),
  shade: c("#3f3d33", 0.85),
  seam: c("#23333d", 0.75),
  pleat: c("#4f93ba", 0.6),
  pleatDark: c("#4486a8", 0.65),
  railBlue: c("#6cb3dd", 0.45),
  lampHead: { color: "#f6efd8", roughness: 0.2, lamp: { role: "head" } },
  lampDark: c("#1c2230", 0.4),
  housing: c("#a4a9ab", 0.5),
  handrail: c("#c2c5c3", 0.4),
  hornGreen: c("#8fae97", 0.6),
  brass: { color: "#b08d4a", metallic: 0.4, roughness: 0.4 },
  hood: c("#4c5150", 0.75),
  hoodTop: c("#666b69", 0.7),
  hoodPale: c("#8d9391", 0.7),
  roofCover: c("#6d98ad", 0.65),
  louvre: c("#1f2223", 0.85),
  slat: c("#6f7573", 0.65),
  insulator: c("#7c2f28", 0.5),
  breaker: c("#a5322c", 0.5),
  cable: c("#74332e", 0.55),
  copper: { color: "#b0764a", metallic: 0.3, roughness: 0.4 },
  underframe: c("#232528", 0.85),
  gear: c("#3a3b3a", 0.8),
  gearLight: c("#5d5d57", 0.75),
  gearPale: c("#85857b", 0.65),
  pipeGrey: c("#77776f", 0.65),
  boxGrey: c("#7b7c73", 0.7),
  tread: c("#a3a59f", 0.6),
  tyre: { color: "#5f5b57", metallic: 0.3, roughness: 0.5 },
  wheel: c("#35322f", 0.8),
  spring: c("#55564f", 0.7),
  springDark: c("#222326", 0.85),
  knuckle: c("#3b342f", 0.75),
  hose: c("#202123", 0.8),
  cock: c("#c9a935", 0.5),
  bellows: { color: "#262b2f", roughness: 0.9 },
};

/** One section, its joint plane at x = 0 and the front coupler's face at 16.416. */
function drawSection(m: MeshBuilder, raised: boolean, letter: string): void {
  body(m, letter);
  roofEquipment(m, raised);
  gear(m);
}

/** The gangway's rubber between the sections (z, y), nearly flush with the walls and the roof over it. */
const BELLOWS: Array<[number, number]> = [[-1.4, 1.5], [1.4, 1.5], [1.4, 3.55], [1.16, 4.0], [-1.16, 4.0], [-1.4, 3.55]];
const MAX_BEND_DEG = 8;

/** The SS4: the front section (A) on x > 0, the rear one (B) turned on x < 0, hinged at the coupler plane x = 0. */
export function crSs4(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  articulate({ m }, [
    { x0: INNER, x1: FRONT, draw: () => m.scope("section 1", () => drawSection(m, false, "A")) },
    { x0: -FRONT, x1: -INNER, draw: () => m.scope("section 2", () => m.turned(0, () => drawSection(m, true, "B"))) },
  ], COUPLER_Y, { profile: BELLOWS, folds: 4, depth: 0.03 }, MAX_BEND_DEG, [0]);
  return m;
}

// --- the distant model ---------------------------------------------------------------------------

const CAB: readonly LodBand[] = [[SILL, LEDGE_Y, "ssBlue"], [LEDGE_Y, EDGE, "ssCream"]];

/** In the section's own frame, centred on its couplers as the kit's bodies are. */
function sectionLod(): UnitBody {
  const X = (x: number): number => x - SS4_HALF;
  return {
    y0: SILL, hw: [[SILL, W], [RIM, RIM_Z], [EDGE, 1.28]],
    side: [[SILL, BAND[0], "ssBlue"], [BAND[0], BAND[1], "ssCream"], [BAND[1], EDGE, "ssRoof"]], roof: "ssRoof",
    front: {
      tip: [[SILL, X(SKIRT_X)], [LEDGE_Y, X(SKIRT_X)], [CREASE, X(FACE[1]![1])], [RIM, X(FACE[2]![1])], [EDGE, X(15.55)]],
      setback: [[SILL, 0.2]], paint: [...CAB], windows: [{ u: [-SCREEN.z[1], SCREEN.z[1]], y: [SCREEN.y[0], SCREEN.y[1]], mat: LOD_GLASS }],
    },
    rear: { tip: [[SILL, X(INNER)]] },
    cabs: [{ x0: X(CAB_X), x1: X(SKIRT_X), side: [...CAB] }],
    windows: [{ u: [X(GRILLE.x[0]), X(GRILLE.x[1])], y: [GRILLE.y[0], GRILLE.y[1]], mat: "pleatDark" }],
  };
}

/** The deep skirt under the cab: bottom rear, bottom front, top front, top rear; the rear section's runs the other way. */
const SKIRT: ReadonlyArray<readonly [number, number]> = [[15.09, FOOT], [SKIRT_X - 0.1, FOOT], [SKIRT_X - 0.1, SILL], [14.88, SILL]];
const SKIRT_REAR = [SKIRT[1]!, SKIRT[0]!, SKIRT[3]!, SKIRT[2]!].map(([x, y]): [number, number] => [-x, y]);

/** The section's parts besides its body, placed by `P` (x from the joint to model x). */
function sectionParts(section: number, P: (x: number) => number): LodPart[] {
  const sec = { section };
  return [
    ...BOGIES.map((xc): LodPart => ({ ...sec, draw: (m) => m.scope("running gear", () => lodBogie(m, P(xc), HALF_BASE + WHEEL_R + 0.1, SILL)) })),
    { ...sec, draw: (m) => m.scope("skirt", () => lodSideBox(m, "ssBlue", section === 0 ? SKIRT : SKIRT_REAR, -W, W)) },
    underPart(P(9.2), P(7.66), 0.42, SILL, 1.42, 30, section, "boxGrey"),
    underPart(P(1.45), P(INNER), FOOT, SILL, W, 25, section, "ssBlue"),
    roofPart("hood", P(HOODS.left[1]), P(HOODS.left[0]), 0.9, 0.9, EDGE - 0.01, HOODS.top, section),
  ];
}

export function crSs4Lod(): MeshBuilder {
  const unit = shiftBody(sectionLod(), SS4_HALF);
  const sections: LodSections = {
    pivots: [[0, 0, 0], [0, COUPLER_Y, 0]],
    joints: [{ sections: [0, 1], front: INNER, rear: -INNER, profile: BELLOWS }],
    maxBendDeg: MAX_BEND_DEG,
  };
  return fitUnit({
    palette: PALETTE,
    bodies: [{ ...unit, section: 0 }, { ...turnBody(unit, 0), section: 1 }],
    parts: [...sectionParts(0, (x) => x), ...sectionParts(1, (x) => -x)],
    sections,
  }, 200);
}
