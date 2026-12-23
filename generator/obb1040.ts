// The OBB 1040, the Floridsdorf Bo'Bo' 15 kV 16.7 Hz mixed-traffic locomotive
// of 1950-1953 (16 built), in the blood orange with the cream line it carried from
// the 1970s until the end in 2003. One look, no parameters. Built from photographs
// (assets/obb-1040/SOURCES.md): the body in obb1040Body.ts, what it stands on in
// obb1040Under.ts; this file holds the paint, the roof's equipment and the distant
// model. vlakosimdb's drawing of it (assets/obb-1040/native), which the first model
// followed, has the side's heights right but sets the axles too far out and the
// windscreens up to the roof; the photographs win (mainlineComparison.ts measures
// what is left of it).

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { KIT_PALETTE, c } from "./czElectricKit.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { CAB_HALF, CROWN, EAVES, HALF, LOUVRE, SCREEN, STRIPE, TIP, obb1040Body } from "./obb1040Body.ts";
import { BUFFERS, FRAME, PIVOT, obb1040Bogies, obb1040Under } from "./obb1040Under.ts";
import { locoLod } from "./lodLocos.ts";

/** The native drawing's stretch to the published length (mainlineComparison.ts). */
export const OBB1040_SCALE = 12.92 / 12.3;

/** 1040 013-3, photographed in this livery with this number from the front and both sides. */
export const OBB1040_NUMBER = "1040 013-3";
export { BUFFERS };

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  red: c("#e2331a", 0.45), redDark: c("#8c1c0f", 0.7), cream: c("#efe3b4", 0.5), white: c("#f2f0e8", 0.5), light: c("#dcdcd4", 0.6), yellow: c("#ecc62a", 0.5),
  roof: c("#4b4d4d", 0.8), plank: c("#655c4e", 0.85), rubber: c("#1b1c1e", 0.8), chrome: { color: "#b9bfc1", metallic: 0.35, roughness: 0.35 }, rail: c("#bfc4c6", 0.4),
  steel: c("#5d5650", 0.55), wheel: c("#35322f", 0.8),
  lampHead: { color: "#7d8887", roughness: 0.2, lamp: { role: "head", lit: "#ffe9a0" } },
  lampTail: { color: "#9c1512", roughness: 0.25, lamp: { role: "tail" } },
  sill: c("#4a4e4c", 0.75), sillLight: c("#666a68", 0.7), sillDark: c("#1d1f20", 0.85), beam: c("#5a5d56", 0.75), beamRust: c("#6e5d4e", 0.8), steelGrey: c("#777b77", 0.65),
  hazard: c("#ecc21c", 0.6), bufferHead: c("#3b3c3c", 0.65), couplingDark: c("#38393a", 0.7),
  bogieGrey: c("#5a5e5c", 0.75), bogieDark: c("#2b2d2e", 0.85), boxLid: c("#757a76", 0.65), leaf: c("#4d463f", 0.8), spring: c("#767b78", 0.65), springCap: c("#7f8480", 0.65),
  pantograph: { color: "#773a32", metallic: 0.15, roughness: 0.6 }, pantoBeam: { color: "#5c322b", metallic: 0.15, roughness: 0.65 }, porcelain: c("#3b2620", 0.35),
};

/** The collectors: centre |x|, their insulators' half spread along and across, the base frame's height. */
export const PANTO = { x: 3.95, dx: 0.77, z: 0.98, y: 4.17 } as const;

/** A two-shed porcelain insulator on the roof, as the 1040's: wide discs on a short post. */
function porcelain(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number): void {
  const h = y1 - y0;
  m.prism("roof", ngon(4, r * 1.1, Math.PI / 4, x, z), y0, y0 + h * 0.2);
  m.prism("porcelain", ngon(6, r * 0.5, 0, x, z), y0 + h * 0.2, y1, false);
  for (const f of [0.3, 0.6]) {
    m.loft("porcelain", ngon(8, r, 0, x, z), y0 + h * f, ngon(8, r * 0.5, 0, x, z), y0 + h * (f + 0.2), false);
    m.cap("porcelain", ngon(8, r, 0, x, z), y0 + h * f, false);
  }
}

/** The type IV collector: a wide diamond of heavy lower and thin upper arms with two strips, `lift` from folded (0) to raised (1). */
function pantographAt(m: MeshBuilder, xc: number, lift: number): void {
  const { dx, z: Z, y: B } = PANTO, A = 0.2, ARM = 1.47;
  const hgt = 0.17 + (RAIL_COLLECTOR_TOP - 0.05 - B - 0.17) * lift;
  const w = A + Math.sqrt(ARM * ARM - (hgt / 2) * (hgt / 2) - 0.01), top = B + hgt;
  m.scope("insulators", () => { for (const d of [-dx, dx]) for (const z of [-Z, Z]) porcelain(m, xc + d, z, 3.76, B - 0.05, 0.13); });
  m.scope("base", () => {
    for (const z of [-Z, Z]) block(m, "pantoBeam", xc - dx - 0.09, xc + dx + 0.09, B - 0.05, B + 0.02, z - 0.03, z + 0.03);
    for (const k of [-1, 1]) m.rod("pantoBeam", [xc + k * A, B, -Z], [xc + k * A, B, Z], 0.045, 6);
    // the raising springs and the drive between the shafts
    m.rod("bogieDark", [xc - 0.6, B - 0.03, 0.3], [xc + 0.05, B - 0.03, 0.3], 0.05, 6);
    m.rod("bogieDark", [xc - 0.6, B - 0.03, -0.3], [xc + 0.05, B - 0.03, -0.3], 0.05, 6);
    block(m, "roof", xc - 0.16, xc + 0.16, CROWN - 0.02, B - 0.06, -0.16, 0.16);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1])
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + k * A, B, s * 0.72], [xc + k * w, B + hgt / 2, s * 0.62], 0.036, 5, false);
        m.rod("pantograph", [xc + k * w, B + hgt / 2, s * 0.62], [xc + k * A, top, s * 0.52], 0.02, 5, false);
      }
  });
  // the tubes joining each pair of arms at the knees and under the strips
  m.scope("cross tubes", () => {
    for (const k of [-1, 1]) {
      m.rod("pantograph", [xc + k * w, B + hgt / 2, -0.66], [xc + k * w, B + hgt / 2, 0.66], 0.02, 5);
      m.rod("pantograph", [xc + k * A, top, -0.56], [xc + k * A, top, 0.56], 0.022, 5);
    }
  });
  m.scope("head", () => {
    for (const d of [-0.2, 0.2]) {
      block(m, "carbon", xc + d - 0.028, xc + d + 0.028, top, top + 0.05, -0.62, 0.62);
      for (const s of [-1, 1]) {
        const P = (y: number, z: number): Vec3 => [xc + d, top + y, s * z];
        m.rod("roof", P(0.025, 0.61), P(0.01, 0.76), 0.018, 4, false);
        m.rod("roof", P(0.01, 0.76), P(-0.05, 0.89), 0.018, 4, false);
        m.rod("roof", P(-0.05, 0.89), P(-0.15, 0.96), 0.018, 4, false);
      }
    }
  });
}

function roofEquipment(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    m.scope("rear pantograph", () => liftable(m, "pantograph", (mm, lift) => pantographAt(mm, -PANTO.x, lift)));
    m.scope("front pantograph", () => pantographAt(m, PANTO.x, 0));
  });
  // plank walkways along both edges, and the hatch cover between them
  m.scope("walkways", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[-2.85, -1.45], [-1.4, 0.0], [0.05, 1.4], [1.45, 2.85]] as const) {
      const z0 = s * 0.98;
      block(m, "plank", a, b, 3.83, 3.92, z0 - 0.16, z0 + 0.16);
    }
  });
  m.scope("hatch", () => {
    const ring = (x: number, w: number): Ring => [[x, w], [x, -w], [-x, -w], [-x, w]];
    m.loft("roof", ring(0.82, 0.7), CROWN - 0.01, ring(0.76, 0.64), CROWN + 0.055);
    for (const x of [-1.9, 1.9]) m.prism("roof", [[x + 0.5, 0.5], [x + 0.5, -0.5], [x - 0.5, -0.5], [x - 0.5, 0.5]], CROWN - 0.01, CROWN + 0.035);
  });
  // the air-blast breaker: two tall insulators and a post under a lying red cylinder, the busbar over the roof
  m.scope("breaker", () => {
    const y0 = CROWN + 0.05;
    porcelain(m, -0.42, 0.2, y0, 4.2, 0.1);
    for (const x of [-0.1, 0.34]) {
      m.prism("porcelain", ngon(6, 0.05, 0, x, 0.2), y0, 4.3, false);
      for (let i = 0; i < 3; i++) m.loft("porcelain", ngon(8, 0.09, 0, x, 0.2), y0 + 0.04 + i * 0.09, ngon(8, 0.05, 0, x, 0.2), y0 + 0.1 + i * 0.09, false);
    }
    m.rod("pantograph", [-0.16, 4.34, 0.2], [0.18, 4.34, 0.2], 0.055, 6);
    m.rod("pantograph", [0.18, 4.34, 0.2], [0.5, 4.34, 0.2], 0.09, 8);
    m.rod("pantograph", [-0.42, 4.2, 0.2], [-0.14, 4.33, 0.2], 0.012, 5);
  });
  m.scope("high voltage line", () => {
    m.rod("pantograph", [-PANTO.x + PANTO.dx, 4.16, 0.6], [-0.42, 4.2, 0.2], 0.014, 5);
    m.rod("pantograph", [0.46, 4.32, 0.2], [PANTO.x - PANTO.dx, 4.16, 0.6], 0.014, 5);
    for (const e of [-1, 1]) {
      const x = e * (PANTO.x - PANTO.dx);
      m.rod("pantograph", [x, 4.16, 0.6], [x, 4.16, PANTO.z], 0.014, 5);
    }
  });
  // cab 1's pair of horns, cab 2's stove pipe
  m.scope("horns", () => {
    for (const z of [0.3, 0.46]) {
      const throat = ngon(5, 0.02, 0, z, 3.985), mouth = ngon(7, 0.06, 0, z, 3.985);
      m.sweep("roof", "x", ngon(7, 0.02, 0, z, 3.985), 4.98, mouth, 5.24);
      m.sweep("roof", "x", throat, 4.86, throat, 4.985);
      block(m, "roof", 4.92, 4.98, 3.86, 3.985, z - 0.03, z + 0.03);
    }
  });
  m.scope("stove pipe", () => {
    m.prism("roof", ngon(12, 0.095, 0, -5.0, 0.36), 3.82, 4.2);
    m.prism("roof", ngon(12, 0.11, 0, -5.0, 0.36), 4.16, 4.21);
  });
}

/** OBB 1040 013-3. */
export function obb1040(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    obb1040Body(m, OBB1040_NUMBER);
    obb1040Under(m);
  });
  m.scope("bogies", () => obb1040Bogies(m));
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): red with the cream line under the dark roof, two windscreens a side of the V, the grey frame. */
export function obb1040Lod(): MeshBuilder {
  return locoLod({
    palette: PALETTE,
    shells: [{
      y0: 1.58, hw: [[1.58, HALF - 0.02], [EAVES, CAB_HALF], [CROWN, 0.9]],
      tip: [[1.58, TIP], [SCREEN.y[0], TIP - 0.04], [EAVES, TIP - 0.14], [CROWN, TIP - 0.9]],
      setback: [[1.58, 0.45], [CROWN, 0.35]],
      side: [[1.58, STRIPE[0], "red"], [STRIPE[0], STRIPE[1], "cream"], [STRIPE[1], EAVES, "red"], [EAVES, CROWN, "roof"]],
      end: [[1.58, STRIPE[0], "red"], [STRIPE[0], STRIPE[1], "cream"], [STRIPE[1], EAVES, "red"], [EAVES, CROWN, "roof"]],
      roof: "roof",
      endWindows: [{ u: [-SCREEN.lat[1], SCREEN.lat[1]], y: SCREEN.y, mat: "lodGlass" }],
      sideWindows: [{ u: [-LOUVRE.x[2][1], LOUVRE.x[2][1]], y: LOUVRE.y, mat: "redDark" }],
    }],
    boxes: [
      { name: "frame", mat: "bogieGrey", x: [-FRAME.x[1], FRAME.x[1]], y: [0.45, 1.58], w: 1.3, top: false },
      { name: "headstocks", mat: "beam", x: [-6.05, 6.05], y: [0.3, 1.18], w: 1.0, optional: 20 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 2.1, top: 0.45 })),
  });
}
