// What stands on the cab roof of the Skoda centre-cab shunters (cd110.ts): the
// one single-arm pantograph, hinged behind the middle with its knee toward the
// front, and round it the equipment that tells the classes apart. Photographs
// (assets/cd-110/PHOTOS.md): the DC engines from above on 111 035-2, the 210's
// from 210 021-2. Everything fixed stays under 4.70 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { singleArm, sweepZ } from "./czElectricKit.ts";
import { ROOF } from "./cd110Body.ts";
import { pipe } from "./cd110Parts.ts";
import type { Cd110Livery } from "./cd110.ts";

const TOP = ROOF + 0.02;

/** An upright ribbed insulator. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, sheds: number): void {
  m.prism("insulator", ngon(6, r * 0.6, 0, x, z), y0, y1, false);
  const pitch = (y1 - y0) / sheds;
  for (let i = 0; i < sheds; i++) {
    const shed = ngon(8, r, 0, x, z);
    m.prism("insulator", shed, y0 + pitch * (i + 0.3), y0 + pitch * (i + 0.7));
    // the tall columns are looked up at: their sheds are closed below
    if (sheds > 2) m.cap("insulator", shed, y0 + pitch * (i + 0.3), false);
  }
  m.prism("steel", ngon(6, r * 0.7, 0, x, z), y1, y1 + 0.025);
}

/** A round bar along x. */
function tubeAlong(m: MeshBuilder, mat: string, n: number, r: number, z: number, y: number, x0: number, x1: number): void {
  const q = ngon(n, r, 0, z, y);
  m.sweep(mat, "x", q, x0, q, x1);
}

/**
 * The DC roof, from above on 111 035-2: behind the pantograph the resistor box
 * and the choke across the rear edge, before it the ribbed air tube, the fan
 * and the two tubes the folded arm rests on.
 */
function dcRoof(m: MeshBuilder): void {
  m.scope("drive cylinder", () => {
    tubeAlong(m, "roofMetal", 12, 0.105, 0.17, 4.44, -0.98, -0.3);
    tubeAlong(m, "steel", 12, 0.12, 0.17, 4.44, -1.02, -0.98);
    for (const x of [-0.86, -0.4]) block(m, "roofDark", x - 0.03, x + 0.03, TOP - 0.01, 4.36, 0.1, 0.24);
  });
  m.scope("arm rests", () => {
    for (const z of [-0.16, 0.16]) {
      m.rod("pantograph", [0.1, 4.33, z * 0.7], [1.12, 4.47, z], 0.05, 8);
      block(m, "roofDark", 0.86, 0.92, TOP - 0.01, 4.4, z - 0.03, z + 0.03);
    }
    m.rod("pantograph", [1.1, 4.47, -0.24], [1.1, 4.47, 0.24], 0.035, 8);
  });
  m.scope("air tube", () => {
    tubeAlong(m, "roofDark", 8, 0.045, -0.5, 4.38, -0.2, 0.9);
    for (let i = 0; i < 6; i++) tubeAlong(m, "coil", 8, 0.075, -0.5, 4.38, -0.14 + i * 0.16, -0.05 + i * 0.16);
  });
  m.scope("resistor box", () => {
    block(m, "roofMetal", -1.0, -0.62, TOP + 0.03, 4.36, -0.62, -0.16);
    for (const x of [-0.96, -0.66]) for (const z of [-0.58, -0.2]) block(m, "roofDark", x - 0.02, x + 0.02, TOP - 0.01, TOP + 0.03, z - 0.02, z + 0.02);
    m.prism("roofDark", ngon(10, 0.13, 0, -0.8, -0.38), 4.36, 4.42);
  });
  m.scope("choke", () => {
    for (const z of [0.36, 0.86]) {
      block(m, "roofDark", -1.12, -0.96, TOP - 0.01, 4.2, z - 0.05, z + 0.05);
      post(m, -1.04, z, 4.2, 4.33, 0.05, 1);
    }
    sweepZ(m, "roofDark", ngon(8, 0.05, 0, -1.04, 4.4), [0.36, 0.86]);
    for (let i = 0; i < 5; i++) sweepZ(m, "choke", ngon(10, 0.09, 0, -1.04, 4.4), [0.44 + i * 0.07, 0.485 + i * 0.07]);
  });
  m.scope("fan", () => {
    m.prism("roof", ngon(12, 0.27, 0, 0.75, -0.82), TOP - 0.01, TOP + 0.04);
    m.prism("roofMetal", ngon(12, 0.22, 0, 0.75, -0.82), TOP + 0.04, TOP + 0.11);
    m.prism("roofMetal", ngon(12, 0.24, 0, 0.75, -0.82), TOP + 0.11, TOP + 0.14);
  });
  m.scope("cables", () => {
    for (const z of [-0.05]) pipe(m, 1, "rubber", 0.018, [[0.5, TOP, z - 0.4], [0.3, 4.44, z - 0.2], [-0.1, 4.58, z], [-0.6, 4.58, z + 0.02], [-0.95, 4.5, z + 0.2], [-1.04, 4.37, z + 0.41]], 4);
  });
}

/** The 25 kV roof: the breaker's ribbed columns before the pantograph, its head and the black air tank. */
function acRoof(m: MeshBuilder): void {
  m.scope("breaker posts", () => {
    for (const [x, z, y1] of [[0.92, 0.5, 4.52], [0.92, 0.12, 4.56], [1.28, 0.22, 4.5], [1.28, -0.24, 4.5]] as const) {
      block(m, "roofDark", x - 0.09, x + 0.09, TOP - 0.01, TOP + 0.05, z - 0.09, z + 0.09);
      post(m, x, z, TOP + 0.05, y1, 0.092, 5);
    }
  });
  m.scope("breaker head", () => {
    block(m, "roofMetal", 0.84, 1.36, 4.525, 4.6, -0.06, 0.28);
    tubeAlong(m, "steel", 10, 0.055, -0.24, 4.58, 1.1, 1.44);
    pipe(m, 1, "copper", 0.016, [[0.92, 4.56, 0.5], [0.9, 4.66, 0.3], [0.7, 4.62, 0.2], [0.35, 4.4, 0.3]], 6);
  });
  m.scope("air tank", () => {
    tubeAlong(m, "tankBlack", 14, 0.13, -0.74, 4.4, 0.45, 1.5);
    for (const x of [0.6, 1.25]) block(m, "roofDark", x - 0.03, x + 0.03, TOP - 0.01, 4.3, -0.84, -0.64);
  });
}

export function roofEquipment(m: MeshBuilder, l: Cd110Livery): void {
  const base = 4.24;
  m.scope("pantographs", () => {
    m.scope("pantograph", () => singleArm(m, { xc: 0.1, roofY: TOP, baseY: base, h: -1, raised: true, lower: 1.3, upper: 1.65, ownInsulators: true }));
    m.scope("insulators", () => {
      for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) {
        block(m, "roofDark", 0.1 + dx - 0.1, 0.1 + dx + 0.1, TOP - 0.01, TOP + 0.05, z - 0.08, z + 0.08);
        post(m, 0.1 + dx, z, TOP + 0.05, base - 0.02, 0.07, 2);
      }
    });
  });
  if (l.acRoof) m.scope("main breaker", () => acRoof(m));
  else m.scope("dc equipment", () => dcRoof(m));
  m.scope("horn", () => {
    const z = l.acRoof ? 0.75 : -0.4, q = ngon(10, 0.025, 0, z, TOP + 0.13), bell = ngon(10, 0.09, 0, z, TOP + 0.13);
    m.sweep("horn", "x", q, 0.7, q, 0.95);
    m.sweep("horn", "x", q, 0.95, bell, 1.16);
    block(m, "roofDark", 0.8, 0.84, TOP - 0.01, TOP + 0.1, z - 0.02, z + 0.02);
  });
  // the lifting eyes at the plate's corners
  for (const x of [-1.18, 1.18]) for (const z of [-1.0, 1.0])
    m.scope("lifting eye", () => {
      const e: Vec3[] = [[x, TOP - 0.01, z - 0.05], [x, TOP + 0.09, z], [x, TOP - 0.01, z + 0.05]];
      pipe(m, 1, "roofDark", 0.014, e, 4);
    });
}
