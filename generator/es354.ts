// The Renfe 354 (the "4000-T" of Talgo), the eight Krauss-Maffei B'B' diesel-hydraulic locomotives of 1982-84 built to haul
// the Talgo Pendular, every one named after a "Virgen": here 354 001 "Virgen de Covadonga", preserved at Vilanova i la Geltru
// in the Talgo's dark blue and cream. 19.92 m over the buffers, 3.04 m wide, 80 t, 2 x MTU 396 (4,171 CV), 200 km/h from 1986.
//
// The published 3.45 m height is the top of the spine over the roof, not the body's crown: the body is only 3.26 m high, to
// match the Talgo's cars. 354 001 has the spine whole, its upright ends with the headlight standing on the brow of each cab;
// other engines (002, 003, 006) got a tall cooler box behind it later, which this one does not carry.
//
// Its own body: es354Body.ts (skin, paint, windows, lettering) and es354Gear.ts (bumper, apron, bogies, tank, roof), both
// measured through cameras solved together (assets/renfe-354/SOURCES.md). The locomotive is the same turned half round:
// each half is drawn as the +X one. Metres, +X toward cab 1, wheel contact at y = 0. See docs/models/spain-trains.md.

import { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { LOD_GLASS, lodBogie, lodPolygon, type LodBand, type LodPart } from "./lodKit.ts";
import { fitUnit, roofPart, underPart, type UnitBody } from "./lodUnits.ts";
import { BAND_END, BAR, BAR_X, CROWN, DOME, EAVE, NOSE, NUMBER_BAND, PANES, cabHalf, sideHalf, skinHalf } from "./es354Body.ts";
import { HALF, HALF_BASE, PIVOT, SPINE, TANK, WHEEL_R, bogieAt, lowerFront, roof, roofHalf, underframe } from "./es354Gear.ts";

/** Length over the buffers. */
export const R354_LENGTH = 2 * HALF;
/** The running number and the name the model carries: 354 001, restored in the Talgo livery. */
export const R354_NUMBER = "354-001-0";
const NAME = ["VIRGEN", "DE", "COVADONGA"] as const;

const PALETTE = {
  ...KIT_PALETTE,
  // the Talgo Pendular's dark blue and cream, 354 001 in 2019; a shade up and down for its frames and seams
  blue: c("#203d69", 0.5),
  blueLight: c("#2a4c80", 0.5),
  blueDark: c("#152843", 0.65),
  blueRoof: c("#203a61", 0.6),
  cream: c("#ece6d2", 0.5),
  creamSeam: c("#a39c86", 0.65),
  alu: { color: "#dcdedd", metallic: 0.3, roughness: 0.35 },
  ink: c("#15171b", 0.7),
  hollow: { color: "#101827", roughness: 0.9 },
  yellow: c("#f0b81c", 0.5),
  gold: c("#d9a92f", 0.55),
  chrome: { color: "#c6c4bc", metallic: 0.35, roughness: 0.35 },
  lampRim: { color: "#9aa3aa", metallic: 0.3, roughness: 0.4 },
  mirror: c("#1a1c20", 0.6),
  plateBlue: c("#6d8099", 0.55),
  steelDark: { color: "#5f6b78", metallic: 0.25, roughness: 0.55 },
  rust: c("#71503e", 0.8),
  rustDark: c("#4c2d29", 0.85),
  cockRed: c("#c02a3a", 0.5),
  cockBlue: c("#2458b8", 0.5),
  hose: { color: "#3a3430", roughness: 0.9 },
  exhaust: c("#1f1d1d", 0.9),
};

function half(m: MeshBuilder): void {
  m.scope("skin", () => skinHalf(m));
  m.scope("cab", () => { cabHalf(m, R354_NUMBER, NAME); lowerFront(m); });
  m.scope("sides", () => sideHalf(m, R354_NUMBER));
  m.scope("roof equipment", () => roofHalf(m));
  m.scope("bogie", () => bogieAt(m));
}

/** The Renfe 354 in the Talgo livery. */
export function renfe354(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("front half", () => half(m));
  m.scope("rear half", () => m.turned(0, () => half(m)));
  m.scope("underframe", () => underframe(m));
  m.scope("roof", () => roof(m));
  return m;
}

// --- the distant model ---------------------------------------------------------------------------

const Y0 = 0.97;
const bands = (low: number, field: readonly [number, number] | null): LodBand[] => [
  [Y0, low, "cream"], ...(field ? ([[low, field[0], "blue"], [field[0], field[1], "cream"], [field[1], CROWN, "blue"]] as LodBand[]) : ([[low, CROWN, "blue"]] as LodBand[])),
];

function body(): UnitBody {
  const end = (e: number) => ({
    tip: [[Y0, e * NOSE], [EAVE, e * NOSE], [2.97, e * (NOSE - 0.2)], [CROWN, e * (NOSE - 1.6)]] as const,
    setback: [[Y0, 0.72], [CROWN, 0.72]] as const,
    paint: bands(1.44, NUMBER_BAND),
    windows: [{ u: [-1.13, 1.13] as const, y: PANES.y, mat: LOD_GLASS }],
  });
  return {
    y0: Y0, hw: DOME, side: bands(1.38, null), roof: "blue", front: end(1), rear: end(-1),
    // the cabs' bands to the doors, the cream bars between the grilles
    cabs: [
      { x0: -NOSE, x1: -BAND_END, side: bands(1.44, NUMBER_BAND) }, { x0: -BAR_X[1], x1: -BAR_X[0], side: bands(1.475, BAR) },
      { x0: BAR_X[0], x1: BAR_X[1], side: bands(1.475, BAR) }, { x0: BAND_END, x1: NOSE, side: bands(1.44, NUMBER_BAND) },
    ],
  };
}

export function renfe354Lod(): MeshBuilder {
  const parts: LodPart[] = [
    ...[-PIVOT, PIVOT].map((xc): LodPart => ({ draw: (mm) => mm.scope("running gear", () => lodBogie(mm, xc, HALF_BASE + WHEEL_R, 0.96)) })),
    underPart(-TANK[1]![0], TANK[1]![0], TANK[2]![1], Y0, 1.47, 60, undefined, "blue"),
    // the aprons under the bumpers
    ...[-1, 1].map((e): LodPart => ({ optional: 70, draw: (mm) => mm.scope("apron", () => {
      const q = (z: number): Vec3[] => [[e * 7.5, Y0 + 0.02, z], [e * 9.2, Y0 + 0.02, z * 0.8], [e * 9.0, 0.3, z * 0.7], [e * 7.9, 0.3, z * 0.9]];
      const [a, b] = [q(-1.45), q(1.45)];
      lodPolygon(mm, "blue", a, [0, 0, -1]);
      lodPolygon(mm, "blue", b, [0, 0, 1]);
      lodPolygon(mm, "blue", [a[1]!, a[2]!, b[2]!, b[1]!], [e, 0, 0]);
    }) })),
    roofPart("blueRoof", -SPINE.x, SPINE.x, SPINE.foot[0], SPINE.top[0], SPINE.foot[1], SPINE.top[1]),
  ];
  return fitUnit({ palette: PALETTE, bodies: [body()], parts }, 100);
}
