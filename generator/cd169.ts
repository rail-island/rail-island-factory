// The Skoda 85E "Asynchron": CSD E 499.5 / CD 169 001, the 1987 prototype of a
// 3 kV DC Bo'Bo' locomotive with asynchronous traction motors, in its red
// paint with the white-blue-white stripe. One unit was built, so the design
// has no parameters. Drawn from its type drawing and photographs
// (assets/cd-169/SOURCES.md): the body in cd169Body.ts, the ends and running
// gear in cd169Under.ts, the roof here. The first version came from
// vlakosimdb's cd_169 (assets/cd-169/native), whose boxes are still compared.
//
// 18.00 m over the buffers, 16.70 m body, 2.94 m wide, 8.70 m between the pivots,
// 2.50 m bogie wheelbase, 1.25 m wheels, 4.555 m high with both collectors down.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { block } from "./vehicleParts.ts";
import { runningNumber } from "./cd163.ts";
import { KIT_PALETTE, c, rect, singleArm, surfaceDecal, surfacePanel, type Place, type ShellSpec } from "./czElectricKit.ts";
import { czShellLod, locoLod, screen, sideWindows } from "./lodLocos.ts";
import type { LodShell } from "./lodKit.ts";
import { cd169Body } from "./cd169Body.ts";
import { PIVOT, cd169Under } from "./cd169Under.ts";

/** 169 001-5, the only unit. */
export const CD169_NUMBER = runningNumber("169", "001");

const PALETTE = {
  ...KIT_PALETTE,
  red: c("#cb1f1b"),
  panelShade: c("#7d1210", 0.7),
  seam: c("#8c1512", 0.7),
  eave: c("#5a1a18", 0.7),
  roofRed: c("#a92a25", 0.65),
  roofBox: { color: "#8f8c87", roughness: 0.7 },
  bumper: c("#2f3437", 0.7),
  bumperRib: c("#202426", 0.8),
  stripeWhite: c("#e6e6e2"),
  stripeBlue: c("#2a5c9c"),
  frameWhite: c("#f0f0ec"),
  grille: c("#1f2123", 0.8),
  slatDark: c("#4c5052", 0.7),
  slat: c("#8b8d8c", 0.6),
  lampRim: c("#b9bdbf", 0.4),
  tyre: c("#dcdad2", 0.6),
  wheelDark: c("#1b1c1e", 0.8),
  hoseRed: c("#c8201c"),
  bogie: { color: "#34363a", roughness: 0.75 },
  frame: c("#26292b", 0.7),
  coil: c("#5d6166", 0.6),
  steel: { color: "#6f747a", metallic: 0.3, roughness: 0.5 },
  black: c("#17181a", 0.6),
};

// ---------------------------------------------------------------------------
// The roof (type drawing: elevation, front view and plan)

const ROOF = 4.05;
const PANTO_X = 4.5;

/** The cab's air intake: a louvred box sloping up out of the domed roof. */
function intake(m: MeshBuilder, e: number): void {
  const q: Ring = [[e * 7.66, 3.64], [e * 7.46, 4.1], [e * 6.75, 4.12], [e * 6.4, 4.03], [e * 6.4, 3.64]];
  m.sweep("roofRed", "z", q, -0.62, q, 0.62);
  const face: Place = (z, t, d) => [e * (7.66 - 0.2 * t + 0.9 * d), 3.64 + 0.46 * t + 0.4 * d, z];
  const n: Vec3 = [e, 0.4, 0];
  m.scope("louvre", () => {
    surfacePanel(m, "grille", face, n, rect(-0.43, 0.3, 0.43, 0.9), -0.01, 0.008);
    for (let k = 0; k < 4; k++) surfacePanel(m, "red", face, n, rect(-0.43, 0.36 + k * 0.14, 0.43, 0.41 + k * 0.14), 0.0, 0.022);
    for (const z of [-0.14, 0.14]) surfaceDecal(m, "red", face, n, [rect(z - 0.012, 0.3, z + 0.012, 0.9)], 0.026);
  });
}

/** A post insulator with two sheds. */
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(6, 0.045, 0, x, z), y0, y1);
  const h = y1 - y0;
  for (const f of [0.32, 0.68]) m.prism("insulator", ngon(6, 0.08, 0, x, z), y0 + h * f - 0.018, y0 + h * f + 0.018);
}

function resistorBox(m: MeshBuilder): void {
  // the brake resistors' box between the collectors, louvred on its leaning sides
  const [X0, X1, W0, W1, Y0, Y1] = [1.9, 1.72, 1.0, 0.8, ROOF - 0.02, 4.46];
  const ring = (x: number, w: number): Ring => [[x, w], [x, -w], [-x, -w], [-x, w]];
  m.loft("roofBox", ring(X0, W0), Y0, ring(X1, W1), Y1);
  const f = (y: number) => (y - Y0) / (Y1 - Y0);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      const at: Place = (x, y, d) => [x, y + 0.4 * d, s * (W0 + (W1 - W0) * f(y) + d)];
      const n: Vec3 = [0, 0.4, s];
      for (let k = 0; k < 4; k++) {
        const x = -1.62 + k * 0.84;
        surfacePanel(m, "grille", at, n, rect(x, 4.1, x + 0.72, 4.38), -0.01, 0.01);
        for (const y of [4.16, 4.23, 4.3]) surfaceDecal(m, "slatDark", at, n, [rect(x, y, x + 0.72, y + 0.018)], 0.014);
      }
    });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front louvres" : "rear louvres", () => {
      const at: Place = (z, y, d) => [e * (X0 + (X1 - X0) * f(y) + d), y + 0.4 * d, z];
      for (const z of [-0.36, 0.36]) surfacePanel(m, "grille", at, [e, 0.4, 0], rect(z - 0.3, 4.1, z + 0.3, 4.38), -0.01, 0.01);
    });
  m.scope("seams", () => { for (const x of [-0.6, 0, 0.6]) block(m, "slat", x - 0.02, x + 0.02, Y1 - 0.01, Y1 + 0.012, -W1, W1); });
}

function roofEquipment(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front intake" : "rear intake", () => intake(m, e));
  m.scope("roof cover", () => resistorBox(m));
  m.scope("pantographs", () => {
    // the hinge and the collector stand 4 m from the middle, the knee points out over the cab
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) insulator(m, e * PANTO_X + dx, z, ROOF - 0.01, 4.2);
        singleArm(m, { ownInsulators: true, xc: e * PANTO_X, roofY: ROOF, baseY: 4.2, h: -e, raised: e < 0, lower: 1.98, upper: 1.98 });
      });
  });
  m.scope("high voltage line", () => {
    const rod = (a: Vec3, b: Vec3): void => m.rod("slatDark", a, b, 0.018, 5);
    for (const x of [-1.55, 0, 1.55]) insulator(m, x, 0, 4.45, 4.62);
    rod([-2.08, 4.64, 0], [2.08, 4.64, 0]);
    for (const e of [-1, 1]) {
      rod([e * 2.08, 4.64, 0], [e * 2.12, 4.26, 0]);
      rod([e * 2.12, 4.25, 0], [e * 2.12, 4.25, -e * 0.5]);
      rod([e * 2.12, 4.25, -e * 0.5], [e * 3.9, 4.25, -e * 0.5]);
      for (const z of [0.42, -0.42]) insulator(m, e * 2.12, z, ROOF - 0.01, 4.24);
      insulator(m, e * 2.9, -e * 0.5, ROOF - 0.01, 4.24);
      // the arrester and its box
      m.scope("arrester", () => {
        block(m, "red", e * 3.25 - 0.15, e * 3.25 + 0.15, ROOF - 0.01, 4.16, e * 0.32 - 0.15, e * 0.32 + 0.15);
        insulator(m, e * 3.25, e * 0.32, 4.15, 4.4);
      });
    }
  });
  m.scope("lifting lugs", () => {
    for (const x of [-5.95, -2.12, 2.12, 5.95]) for (const z of [-0.8, 0.8]) block(m, "red", x - 0.09, x + 0.09, ROOF - 0.02, 4.13, z - 0.05, z + 0.05);
  });
  m.scope("roof walk", () => {
    for (const e of [-1, 1]) for (const z of [-0.72, 0.72]) block(m, "slatDark", e > 0 ? 2.5 : -5.75, e > 0 ? 5.75 : -2.5, ROOF - 0.01, ROOF + 0.02, z - 0.1, z + 0.1);
  });
}

/** CD 169 001, the Skoda 85E prototype. */
export function cd169(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  cd169Body(m, CD169_NUMBER);
  cd169Under(m);
  m.scope("roof equipment", () => roofEquipment(m));
  return m;
}

// ---------------------------------------------------------------------------
// The distant model

const FAR: ShellSpec = {
  heights: [0.88, 1.93, 3.58, 4.05],
  tip: (y) => (y <= 1.93 ? 8.2 + ((y - 0.88) / 1.05) * 0.32 : y <= 3.58 ? 8.52 - ((y - 1.93) / 1.65) * 0.84 : 7.68 - ((y - 3.58) / 0.47) * 0.9),
  hw: (y) => (y <= 3.58 ? 1.47 : 1.47 - ((y - 3.58) / 0.47) * 0.4),
  endPlan: () => [[0, 0], [1.47, 0]],
  side: [[0.88, 1.535, "red"], [1.535, 1.65, "stripeWhite"], [1.65, 1.8, "stripeBlue"], [1.8, 1.93, "stripeWhite"], [1.93, 3.6, "red"], [3.6, 4.05, "grille"]],
  end: [[0.88, 1.535, "red"], [1.535, 1.93, "bumper"], [1.93, 3.6, "red"], [3.6, 4.05, "roofRed"]],
  corner: "end", roof: "roofRed",
};

/** CD 169 001 for distant views (docs/models/lod.md, lodLocos.ts): the raked nose with its one screen, the stripe and the dark roof edge. */
export function cd169Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const shell: LodShell = { ...czShellLod(FAR, {
    endWindows: screen(0.03, 1.25, 2.8, 3.5),
    sideWindows: [1, -1].flatMap((s) => sideWindows([
      { u: s > 0 ? [6.94, 7.6] : [-7.6, -6.94], y: [2.62, 3.33] },
      { u: s > 0 ? [-6.8, -6.44] : [6.44, 6.8], y: [2.62, 3.33] },
    ], 0, false, [s])),
  }), setback: undefined };
  return locoLod({
    palette: PALETTE,
    shells: [shell],
    boxes: [
      { name: "roof cover", mat: "roofBox", x: [-1.9, 1.9], y: [4.05, 4.46], w: [1.0, 0.8] },
      { name: "equipment", mat: "underframe", x: [-1.7, 1.7], y: [0.25, 0.88], w: 1.1, top: false, optional: 50 },
    ],
    gear: [-1, 1].map((e) => ({ xc: e * PIVOT, half: 1.25 + 0.625 + 0.2, top: 0.88 })),
  }, budget);
}
