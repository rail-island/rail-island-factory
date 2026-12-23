// The OBB 1012, the SGP / Siemens / ELIN / ABB Bo'Bo' 15 kV 16.7 Hz prototype
// of 1996 (three built, sold to Hector Rail in 2007), in its white livery with
// the red machine room and the red sweeps round the cabs. One look, no
// parameters. Built from photographs (assets/obb-1012/SOURCES.md): the body in
// obb1012Body.ts, what it stands on in obb1012Under.ts; this file holds the
// paint, the roof's equipment and the distant model. vlakosimdb's drawing of
// it (assets/obb-1012/native), which the first model followed, has the right
// lengths but a long sloping wedge for a nose; the photographs win
// (mainlineComparison.ts measures what is left of it).

import { MeshBuilder, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";
import { tubeX } from "./cd163.ts";
import { KIT_PALETTE, c, insulator, singleArm } from "./czElectricKit.ts";
import { CAB_WINDOW, FOOT, GRILLE, SCREEN, SECTION, SHOULDER, TIP, obb1012Body, redFoot, redTop } from "./obb1012Body.ts";
import { BUFFERS, CUTOUT, PIVOT, obb1012Bogies, obb1012Under } from "./obb1012Under.ts";
import { locoLod } from "./lodLocos.ts";

/** The native drawing's stretch to the real length (mainlineComparison.ts): its body is 17.2 m, the real one 18.3 m. */
export const OBB1012_SCALE = 18.3 / 17.2;

/** The first of the three, photographed new in Vienna in June 1997 with this number on its nose and sides. */
export const OBB1012_NUMBER = "1012 001-2";
export { BUFFERS };

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  white: c("#e9e8e3", 0.45), whiteDark: c("#8f908d", 0.7), red: c("#ca271c", 0.45), redDark: c("#7d1413", 0.7),
  brow: c("#54575a", 0.6), roofSide: c("#6d7275", 0.65), mesh: c("#34373a", 0.85), meshFrame: c("#a9adae", 0.5), seam: c("#4a4c4e", 0.8),
  skirt: c("#46494b", 0.7), skirtLight: c("#8b8f90", 0.6), skirtDark: c("#26282a", 0.8), black: c("#17181a", 0.75), light: c("#d8d8d2", 0.6),
  reflector: c("#5f666b", 0.35), lampHead: c("#aab0b2", 0.3), lampRed: c("#cf3a22", 0.4), rail: c("#b4b8ba", 0.4), bolt: c("#7c8083", 0.5), plough: c("#a8241d", 0.6),
  buffer: c("#8a8e90", 0.55), bufferHead: c("#2b2d2f", 0.7), bufferWear: c("#4c4f51", 0.6),
  bogie: c("#2b2d2f", 0.8), bogieLight: c("#4a4d4f", 0.75), spring: c("#3c3f41", 0.7), damper: c("#7b8082", 0.6), yellow: c("#d2a51f", 0.6), orange: c("#c9552a", 0.6),
  pantoRed: c("#a93424", 0.55), pantograph: { color: "#7f8487", metallic: 0.2, roughness: 0.55 }, roofBox: c("#a3a8a9", 0.6), roofDark: c("#3f4244", 0.75),
};

const ROOF = SECTION[SECTION.length - 1]![0];

function roofEquipment(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * 5.5, roofY: ROOF, baseY: 4.39, h: -e, raised: e < 0, lower: 1.65, upper: 1.4, armMat: "pantoRed", upperMat: "pantograph" });
        // the grey box and the seat plates beside it
        m.scope("drive", () => {
          for (const s of [-1, 1]) block(m, "roofBox", ...ends(e, 5.4, 5.74), 4.15, 4.47, s < 0 ? -0.7 : 0.52, s < 0 ? -0.52 : 0.7);
          block(m, "roofDark", ...ends(e, 6.36, 6.6), ROOF - 0.01, ROOF + 0.09, -0.35, 0.35);
        });
      });
  });
  // the walkway cover between the grilles and the busbar over it, on its posts
  m.scope("cover", () => {
    const ring = (x: number, w: number): Ring => [[x, w], [x, -w], [-x, -w], [-x, w]];
    m.loft("roofDark", ring(4.45, 0.5), ROOF - 0.01, ring(4.4, 0.45), ROOF + 0.06);
  });
  m.scope("high voltage line", () => {
    for (const x of [-3.95, 0, 3.95]) insulator(m, x, 0.34, ROOF + 0.05, 4.5);
    tubeX(m, "pantoRed", 0.02, -4.8, 4.51, 0.34, 4.8, 4.51, 0.34, 6);
  });
  m.scope("main switch", () => {
    block(m, "roofBox", 2.0, 2.5, ROOF + 0.05, 4.44, -0.42, 0.08);
    insulator(m, 2.8, -0.2, ROOF + 0.05, 4.6);
    insulator(m, 3.2, -0.2, ROOF + 0.05, 4.6);
    tubeX(m, "roofDark", 0.075, 2.72, 4.62, -0.2, 3.28, 4.62, -0.2, 10);
  });
  m.scope("aerials", () => { for (const e of [-1, 1]) block(m, "light", ...ends(e, 7.05, 7.13), 4.12, 4.36, -0.03, 0.03); });
}
const ends = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** OBB 1012 001-2. */
export function obb1012(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    obb1012Body(m, OBB1012_NUMBER);
    obb1012Under(m);
  });
  m.scope("bogies", () => obb1012Bogies(m));
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the blunt nose under its dark brow, the red room and its sweeps, the grilles. */
export function obb1012Lod(): MeshBuilder {
  const mid = (a: number, b: number): readonly [number, number] => { const d = TIP - (a + b) / 2; return [redFoot(d), redTop(d)]; };
  const X = CAB_WINDOW.x;
  return locoLod({
    palette: PALETTE,
    shells: [{
      y0: FOOT, hw: [[FOOT, 1.5], [SHOULDER, 1.5], [4.25, 0.8]],
      tip: [[FOOT, TIP], [2.17, TIP], [SHOULDER, TIP - 0.77], [4.25, TIP - 2.4]],
      setback: [[FOOT, 0.55], [2.17, 0.5], [SHOULDER, 0.45], [4.25, 0.2]],
      side: [[FOOT, SHOULDER, "white"], [SHOULDER, 4.25, "roofSide"]],
      end: [[FOOT, 1.42, "white"], [1.42, 1.95, "red"], [1.95, 2.56, "white"], [2.56, 4.25, "brow"]],
      roof: "brow",
      endWindows: [{ u: [-SCREEN.hw, SCREEN.hw], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [
        { u: [-GRILLE.x, GRILLE.x], y: [1.945, SHOULDER - 0.01], mat: "red" },
        ...[[GRILLE.x, 5.3], [5.3, 6.4], [6.4, 7.5], [7.5, 8.6]].map(([a, b]) => ({ u: [a!, b!] as const, y: mid(a!, b!), mat: "red", mirror: true })),
        { u: X, y: CAB_WINDOW.y, mat: "lodGlass", mirror: true, optional: 1 },
      ],
    }],
    boxes: [
      { name: "skirt", mat: "skirt", x: [-9.15, 9.15], y: [0.95, FOOT], w: 1.49 },
      { name: "apron", mat: "skirt", x: [-CUTOUT.foot[0], CUTOUT.foot[0]], y: [0.43, 0.95], w: 1.49, top: false, optional: 30 },
      ...[-1, 1].map((e) => ({ name: "cab apron", mat: "skirt", x: ends(e, 7.4, 9.0), y: [0.43, 0.95] as const, w: 1.45, top: false as const, optional: 60 })),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.05, top: 0.95 })),
  }, 230);
}
